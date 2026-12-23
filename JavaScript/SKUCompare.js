// Passive adaptation of Form1.Button39Click and DumpMOT_to_DumpMOTcopy.
// The accepted ECU data and original files are never replaced or written.
"use strict";

function DumpMOT_to_DumpMOTcopy(DumpMOT) {
    if(!(Array.isArray(DumpMOT)||ArrayBuffer.isView(DumpMOT))||
       !Number.isInteger(DumpMOT.length)||DumpMOT.length<1||DumpMOT.length>768)
        throw new RangeError("DumpMOT: требуется 1–768 байт");
    const arr=Array.from(DumpMOT);
    if(!arr.every(n=>Number.isInteger(n)&&n>=0&&n<=255))throw new RangeError("DumpMOT: байт 0–255");
    return Object.freeze(arr);
}

function skuCompareSource(dataArray,strName) {
    return Object.freeze({arrMOT:DumpMOT_to_DumpMOTcopy(dataArray),strName:String(strName)});
}

function skuCompareFile(bufData,strMode,strName) {
    if(!["mot","motText"].includes(strMode))throw new RangeError("Формат DumpMOT");
    if(!Number.isInteger(bufData?.length)||bufData.length>(strMode==="mot"?768:32768))
        throw new RangeError("Недопустимый размер файла");
    const obj=new DumpInspection(bufData,strMode,0,strName);
    return skuCompareSource(obj.dataArray,strName);
}

function skuCompareState(a,b) {
    if(a===undefined)return "onlyB";
    if(b===undefined)return "onlyA";
    return Object.is(a,b)?"same":"different";
}
function skuCompareCounts(arrRows) {
    const obj={same:0,different:0,onlyA:0,onlyB:0};
    for(const r of arrRows)++obj[r.strState];
    return obj;
}

function BuildSKUComparison(objA,objB,DiagIni,Tip_Block,SpeedConst=0,dt=new Date()) {
    const a=DumpMOT_to_DumpMOTcopy(objA.arrMOT),b=DumpMOT_to_DumpMOTcopy(objB.arrMOT);
    const arrBytes=Array.from({length:Math.max(a.length,b.length)},(_,nOffset)=>{
        const ValueA=a[nOffset],ValueB=b[nOffset];
        return {nOffset,ValueA,ValueB,strState:skuCompareState(ValueA,ValueB)};
    });
    const nRequired=365;
    const meta=(src,arr)=>({strName:String(src.strName),nBytes:arr.length,nCovered:Math.min(nRequired,arr.length),
        objChecksum:CheckSUM_DumpMOT(arr),objConfigCheck:checkConfig_Fail(arr)});
    const objResult={strDate:dt.toISOString(),objA:meta(objA,a),objB:meta(objB,b),nRequired,
        arrBytes,objByteCounts:skuCompareCounts(arrBytes),nAbsentBoth:768-arrBytes.length,
        objDecoded:null};
    // Raw comparison is useful without knowing the identification profile.
    // Decode both sources under one explicitly shared profile, never using
    // live form contents or an override from a diagnostic snapshot.
    if(Tip_Block!==undefined){
        const ra=reviewSKU_CFG(a,Tip_Block,DiagIni,SpeedConst),rb=reviewSKU_CFG(b,Tip_Block,DiagIni,SpeedConst);
        const mapA=new Map(ra.arrRows.filter(q=>q.bKnown).map(q=>[q.strName+"."+q.strProp,q]));
        const mapB=new Map(rb.arrRows.filter(q=>q.bKnown).map(q=>[q.strName+"."+q.strProp,q]));
        const arrRows=[...new Set([...mapA.keys(),...mapB.keys()])].sort((x,y)=>x.localeCompare(y,"en",{numeric:true})).map(strKey=>{
            const qa=mapA.get(strKey),qb=mapB.get(strKey),q=qa||qb;
            const ValueA=qa?.Stored,ValueB=qb?.Stored;
            return {strName:q.strName,strProp:q.strProp,ValueA,ValueB,strState:skuCompareState(ValueA,ValueB)};
        });
        objResult.objDecoded={Tip_Block,SpeedConst:ra.SpeedConst,bDefaultSpeedConst:ra.bDefaultSpeedConst,
            objValidationA:ra.objValidation,objValidationB:rb.objValidation,arrRows,objCounts:skuCompareCounts(arrRows)};
    }
    return objResult;
}

function skuCompareStateText(s) {
    return ({same:"Совпадает",different:"Различается",onlyA:"Нет данных B",onlyB:"Нет данных A"})[s];
}
function skuCompareHex(n,nDigits=2){return n===undefined?"—":n.toString(16).toUpperCase().padStart(nDigits,"0");}
function skuCompareValue(v){return v===undefined?"—":typeof v==="boolean"?(v?"True":"False"):String(v);}
function skuCompareByte(v){return v===undefined?"—":skuCompareHex(v)+" / "+v;}
function skuCompareChecksum(c){
    return c.strState==="missing"?"Нет данных (нужно 128 байт)":
        (c.strState==="match"?"Совпадает":"Не совпадает")+" · записано "+c.nStored+", расчёт "+c.nExpected;
}
function skuCompareConfig(k){return k.Config_Fail===null?"Нет данных":k.Config_Fail?"Несоответствие":"Совпадает";}
function skuCompareCountText(c){return "Совпадают: "+c.same+" · различаются: "+c.different+" · только A: "+c.onlyA+" · только B: "+c.onlyB;}
function skuCompareMetaRows(r){
    const a=r.objA,b=r.objB;
    const v=x=>x.nCovered+" / "+r.nRequired+" байт";
    const rows=[["Источник",a.strName,b.strName],["Сохранено байт",a.nBytes,b.nBytes],
        ["Область 0000–016C",v(a),v(b)],
        ["Контрольная сумма (0–127)",skuCompareChecksum(a.objChecksum),skuCompareChecksum(b.objChecksum)],
        ["Config_Fail",skuCompareConfig(a.objConfigCheck),skuCompareConfig(b.objConfigCheck)]];
    if(r.objDecoded){
        const f=x=>x.nInvalid+" ошибок; "+x.nMissing+" без данных (из 6)";
        rows.push(["Проверка роторов и колёс",f(r.objDecoded.objValidationA),f(r.objDecoded.objValidationB)]);
    }
    return rows;
}
function skuCompareProfile(r){
    const d=r.objDecoded;
    return d?"Общий профиль декодирования: Tip_Block="+d.Tip_Block+", SpeedConst="+d.SpeedConst+
        (d.bDefaultSpeedConst?" (по умолчанию Delphi, не подтверждено)":""):"Декодирование не выполнено: требуется общий профиль Tip_Block / SpeedConst.";
}
function skuCompareByteCells(q){return [skuCompareHex(q.nOffset,4),skuCompareByte(q.ValueA),skuCompareByte(q.ValueB),skuCompareStateText(q.strState)];}
function skuCompareParamCells(q){return [q.strName,q.strProp,skuCompareValue(q.ValueA),skuCompareValue(q.ValueB),skuCompareStateText(q.strState)];}
const arrSKUCompareByteHead=["Смещение HEX","A (HEX / DEC)","B (HEX / DEC)","Результат"];
const arrSKUCompareParamHead=["Компонент Delphi","Свойство","A","B","Результат"];

function skuCompareDocument(r){
    const d=r.objDecoded;
    const onlyDiff=q=>q.strState!=="same";
    const body='<article class="protocol-report"><h1>Сравнение DumpMOT (СКУ)</h1>'+
        "<p>Время формирования (UTC): "+protocolEscape(r.strDate)+
        "</p><p>Сравниваются только предоставленные байты. Отсутствие данных не означает 00 или FF. Декодирование View_SKU_CFG использует один профиль и текущий INI для обеих сторон; явные overrides снимка не учитываются. Отчёт не является проверкой исправности ECU. Содержатся только отличающиеся и односторонние строки, числа совпадений приведены отдельно.</p>"+
        protocolTable(["Параметр","A — исходный","B — новый"],skuCompareMetaRows(r))+
        "<p>"+protocolEscape(skuCompareProfile(r))+"</p><h2>Байты</h2><p>"+
        protocolEscape(skuCompareCountText(r.objByteCounts)+" · отсутствуют у обеих сторон до 768 байт: "+r.nAbsentBoth)+"</p>"+
        protocolTable(arrSKUCompareByteHead,r.arrBytes.filter(onlyDiff).map(skuCompareByteCells))+
        (d?"<h2>Параметры View_SKU_CFG</h2><p>"+protocolEscape(skuCompareCountText(d.objCounts))+"</p>"+
        protocolTable(arrSKUCompareParamHead,d.arrRows.filter(onlyDiff).map(skuCompareParamCells)):"")+"</article>";
    return '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><title>Сравнение конфигурации СКУ</title><style>'+
        strProtocolCSS+'</style><body>'+body+'</body></html>';
}
function skuCompareFileName(r){return "ABS_Diag-SKU-Compare-"+r.strDate.replace(/[:.]/g,"-")+".html";}
