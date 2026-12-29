// Local oscilloscope subset of Delphi LoadABSIniFile / SaveABSIniFile.
// Addresses are local metadata unless explicitly selected for legacy monitor 62.
"use strict";

const arrOscIniAddresses = Object.freeze([
    ...arrOscAddressEdits.map((n,i)=>["Edit"+n,"OSC_Address","Osc_Adr_"+(i+1)]),
    ["Edit100","Sel_OSC","Sel_OSC_1"],
    ["Edit427","Sel_OSC","Sel_TestPoint"],
    ["Edit418","Sel_OSC","Sel_RoadVAR"],
    ["Edit18","OSC_Address_AT1","Osc_Adr_5"],
    ["Edit19","OSC_Address_AT1","Osc_Adr_6"]
].map(a=>Object.freeze(a)));

function oscColorToDelphi(strCSS) {
    if (!/^#[0-9a-f]{6}$/i.test(strCSS)) throw Error("OSC_Color: неверный RGB");
    return parseInt(strCSS.slice(1,3),16)+parseInt(strCSS.slice(3,5),16)*256+parseInt(strCSS.slice(5,7),16)*65536;
}
function oscDelphiToColor(nColor, nIndex) {
    if (!Number.isInteger(nColor) || nColor<0 || nColor>0xffffff) return arrOscColors[nIndex];
    const hex=n=>n.toString(16).padStart(2,"0");
    return "#"+hex(nColor&255)+hex((nColor>>>8)&255)+hex((nColor>>>16)&255);
}

function LoadOscIniSettings(objIni) {
    const arrWarnings=[];
    const fnInt=(strSection,strKey,nDefault)=>{
        if(objIni.ReadString(strSection,strKey,null)===null)return nDefault;
        const n=objIni.ReadInteger(strSection,strKey,NaN);
        if(Number.isInteger(n))return n;
        arrWarnings.push(strSection+"."+strKey);return nDefault;
    };
    const fnFlags=(strSection,nCount)=>Array.from({length:nCount},(_,i)=>{
        const strKey="Enable"+(i+1),s=objIni.ReadString(strSection,strKey,null);
        if(s===null)return true;
        if(/^(true|false)$/i.test(s.trim()))return /^true$/i.test(s.trim());
        const n=objIni.ReadInteger(strSection,strKey,NaN);
        if(Number.isInteger(n))return n!==0;
        arrWarnings.push(strSection+"."+strKey);return true;
    });
    const arrAddressValues=arrOscIniAddresses.map(([,s,k])=>fnInt(s,k,null));
    const arrRawColors=arrOscColors.map((s,i)=>fnInt("OSC_Color","Color_"+(i+1),oscColorToDelphi(s)));
    const arrColors=arrRawColors.map((n,i)=>{
        if(n<0||n>0xffffff)arrWarnings.push("OSC_Color.Color_"+(i+1)+" (TColor без прямого RGB)");
        return oscDelphiToColor(n,i);
    });
    return Object.freeze({
        arrAddressValues:Object.freeze(arrAddressValues),
        objSelectorCatalogs:LoadOscSelectorCatalogs(objIni),
        arrRawColors:Object.freeze(arrRawColors),
        arrColors:Object.freeze(arrColors),
        arrOscEnabled:Object.freeze(fnFlags("OSC_Enable",24)),
        arrRoadEnabled:Object.freeze(fnFlags("ROAD_Enable",24)),
        arrSensEnabled:Object.freeze(fnFlags("SEN_OSC_Enable",6)),
        arrWarnings:Object.freeze(arrWarnings)
    });
}

function SaveOscIniSettings(objIni,objSettings) {
    const fnInt=n=>Number.isInteger(n)&&n>=-2147483648&&n<=2147483647;
    const fnArray=(a,n,f)=>Array.isArray(a)&&a.length===n&&Array.from(a).every(f);
    if(!fnArray(objSettings.arrAddressValues,arrOscIniAddresses.length,n=>n===null||fnInt(n)))
        throw Error("OSC_Address / Sel_OSC: неверная настройка");
    if(!fnArray(objSettings.arrRawColors,24,fnInt))throw Error("OSC_Color: неверная настройка");
    for(const [s,a,n] of [["OSC_Enable",objSettings.arrOscEnabled,24],["ROAD_Enable",objSettings.arrRoadEnabled,24],
        ["SEN_OSC_Enable",objSettings.arrSensEnabled,6]])
        if(!fnArray(a,n,v=>typeof v==="boolean"))throw Error(s+": неверная настройка");
    const copy=new TIniFile(new Map(Array.from(objIni.sections,([s,m])=>[s,new Map(m)])));
    arrOscIniAddresses.forEach(([,s,k],i)=>copy.WriteString(s,k,String(objSettings.arrAddressValues[i]??0)));
    objSettings.arrRawColors.forEach((n,i)=>copy.WriteString("OSC_Color","Color_"+(i+1),String(n)));
    for(const [s,a] of [["OSC_Enable",objSettings.arrOscEnabled],["ROAD_Enable",objSettings.arrRoadEnabled],
        ["SEN_OSC_Enable",objSettings.arrSensEnabled]])
        a.forEach((b,i)=>copy.WriteString(s,"Enable"+(i+1),b?"1":"0"));
    return copy;
}

// Label56Click: replace exactly one local Delphi TColor without touching
// other imported values (including system colors with no direct CSS RGB).
function SetOscChannelColor(objSettings,nChannel,strCSS) {
    if (!Number.isInteger(nChannel)||nChannel<0||nChannel>=24)
        throw new RangeError("OSC_Color: неверный канал");
    if (typeof strCSS!=="string"||strCSS.length!==7||!/^#[0-9a-f]{6}$/i.test(strCSS))
        throw Error("Введите цвет в формате #RRGGBB");
    const arrColors=objSettings.arrColors.slice(),arrRawColors=objSettings.arrRawColors.slice();
    arrColors[nChannel]=strCSS.toLowerCase();
    arrRawColors[nChannel]=oscColorToDelphi(arrColors[nChannel]);
    const strKey="OSC_Color.Color_"+(nChannel+1);
    return Object.freeze({...objSettings,
        arrColors:Object.freeze(arrColors),
        arrRawColors:Object.freeze(arrRawColors),
        arrWarnings:Object.freeze(objSettings.arrWarnings.filter(s=>s!==strKey&&!s.startsWith(strKey+" (")))
    });
}

// Delphi fills Cells[0, Loop] and Cells[1, Loop] for Loop=0..Rows.
// N is treated as the inclusive last index; the VCL RowCount off-by-one
// is not reproduced. Bounds are local and prevent unbounded DOM allocation.
function LoadOscSelectorCatalogs(objIni) {
    function LoadCatalog(strSection,nDefault) {
        const bPresent=objIni.sections.has(strSection.toLowerCase());
        const strN=objIni.ReadString(strSection,"N",null);
        const nRead=objIni.ReadInteger(strSection,"N",NaN);
        const bInvalid=strN!==null&&(!Number.isInteger(nRead)||nRead<0||nRead>255);
        const nLastIndex=strN===null||bInvalid?nDefault:nRead;
        const arrRows=Object.freeze(Array.from({length:nLastIndex+1},(_,nIndex)=>
            Object.freeze({nIndex,strName:objIni.ReadString(strSection,String(nIndex),"")})));
        return Object.freeze({strSection,bPresent,nLastIndex,arrRows,
            strWarning:bInvalid?strSection+".N: неверное значение, используется "+nDefault:""});
    }
    return Object.freeze({
        modern:LoadCatalog("Selector_Oss",15),
        legacy:LoadCatalog("Selector_Oss_Old",35),
        road:LoadCatalog("RoadTest_VAR",15)
    });
}

function ViewOscSelectors(objSettings,nTipBlock,strMode="auto") {
    if(!["auto","modern","legacy"].includes(strMode))throw Error("Неизвестный профиль селектора");
    const bKnown=Number.isInteger(nTipBlock)&&nTipBlock>=0&&nTipBlock<=255;
    const strProfile=strMode==="auto"?(bKnown&&nTipBlock<8?"legacy":"modern"):strMode;
    const nOscIndex=arrOscIniAddresses.findIndex(a=>a[0]==="Edit100");
    const nRoadIndex=arrOscIniAddresses.findIndex(a=>a[0]==="Edit418");
    const nOscRaw=objSettings.arrAddressValues[nOscIndex];
    const nRoadRaw=objSettings.arrAddressValues[nRoadIndex];
    const nOscSelected=nOscRaw??0,nRoadSelected=nRoadRaw??0;
    const objOscCatalog=objSettings.objSelectorCatalogs[strProfile],objRoadCatalog=objSettings.objSelectorCatalogs.road;
    const bRoadVisible=strProfile==="modern"&&nOscSelected===0;
    const arrWarnings=[];
    for(const [objCatalog,nSelected,strKey] of [[objOscCatalog,nOscSelected,"Sel_OSC_1"],
        ...(bRoadVisible?[[objRoadCatalog,nRoadSelected,"Sel_RoadVAR"]]:[])]) {
        if(objCatalog.strWarning)arrWarnings.push(objCatalog.strWarning);
        if(nSelected<0||nSelected>objCatalog.nLastIndex)
            arrWarnings.push("Sel_OSC."+strKey+": индекс "+nSelected+" вне списка");
    }
    return {strProfile,strMode,bKnown,nTipBlock: bKnown?nTipBlock:null,
        objOscCatalog,objRoadCatalog,nOscSelected,nRoadSelected,nOscRaw,nRoadRaw,
        bRoadVisible,arrWarnings};
}

// _SelOss_GridSelectCell / _SelRoad_GridSelectCell: update only the
// corresponding Sel_OSC entry. These rows never address or reconfigure the ECU.
function SetOscSelector(objSettings,nTipBlock,strMode,strGrid,nRow) {
    const v=ViewOscSelectors(objSettings,nTipBlock,strMode);
    const bRoad=strGrid==="_SelRoad_Grid";
    if(!bRoad&&strGrid!=="_SelOss_Grid")throw Error("Неизвестный селектор");
    if(bRoad&&!v.bRoadVisible)throw Error("Селектор Road недоступен для текущего сценария");
    const objCatalog=bRoad?v.objRoadCatalog:v.objOscCatalog;
    if(!objCatalog.bPresent||!Number.isInteger(nRow)||nRow<0||nRow>objCatalog.nLastIndex)
        throw new RangeError(objCatalog.strSection+": неверный или недоступный индекс");
    const strName=bRoad?"Edit418":"Edit100",strKey=bRoad?"Sel_OSC.Sel_RoadVAR":"Sel_OSC.Sel_OSC_1";
    const nIndex=arrOscIniAddresses.findIndex(a=>a[0]===strName);
    const arrAddressValues=objSettings.arrAddressValues.slice();
    arrAddressValues[nIndex]=nRow;
    return Object.freeze({...objSettings,arrAddressValues:Object.freeze(arrAddressValues),
        arrWarnings:Object.freeze(objSettings.arrWarnings.filter(s=>s!==strKey))});
}

// View a bounded page of the original LoadMotoRAM row indices. The map is
// local metadata only and has no relationship to stored road byte offsets.
const nOscRAMPageSize=64;
function ViewOscRAMMap(objMap,strFilter="",nPage=0) {
    const strQuery=strFilter.trim().toLowerCase(),arrIndices=[];
    if(objMap) {
        for(let nRow=0;nRow<objMap.arrRows.length;nRow++) {
            const r=objMap.arrRows[nRow],strHex=r.nAddress.toString(16).padStart(4,"0");
            if(!strQuery||r.strName.toLowerCase().includes(strQuery)||
                String(r.nAddress).includes(strQuery)||("$"+strHex).includes(strQuery)||
                ("0x"+strHex).includes(strQuery))
                arrIndices.push(nRow);
        }
    }
    const nPages=Math.max(1,Math.ceil(arrIndices.length/nOscRAMPageSize));
    const nCurrent=Math.max(0,Math.min(nPages-1,Number.isInteger(nPage)?nPage:0));
    const arrRows=arrIndices.slice(nCurrent*nOscRAMPageSize,(nCurrent+1)*nOscRAMPageSize).map(nRow=>{
        const r=objMap.arrRows[nRow];
        return {nRow,strName:r.strName,nAddress:r.nAddress,strHex:r.nAddress.toString(16).toUpperCase().padStart(4,"0")};
    });
    return {nPage:nCurrent,nPages,nMatches:arrIndices.length,arrRows};
}

// MotoGridOssClick: replace only the target channel address in OSC_Address.
// Other selectors, ATMEL addresses, colors and mask preferences are unchanged.
function SetOscRAMAddress(objSettings,objMap,strEdit,nRow) {
    const nChannel=arrOscAddressEdits.findIndex(n=>"Edit"+n===strEdit);
    if(nChannel<0)throw Error("Неизвестное поле адреса осциллографа");
    if(!Number.isInteger(nRow)||nRow<0||!objMap||nRow>=objMap.arrRows.length)
        throw new RangeError("Неверная строка карты RAM");
    const nAddress=objMap.arrRows[nRow].nAddress;
    if(!Number.isInteger(nAddress)||nAddress<0||nAddress>0xffff||nAddress!==objMap.RamStart+nRow)
        throw new RangeError("Неверный адрес карты RAM");
    const arrAddressValues=objSettings.arrAddressValues.slice();
    arrAddressValues[nChannel]=nAddress;
    const strKey="OSC_Address.Osc_Adr_"+(nChannel+1);
    return Object.freeze({...objSettings,arrAddressValues:Object.freeze(arrAddressValues),
        arrWarnings:Object.freeze(objSettings.arrWarnings.filter(s=>s!==strKey))});
}

// Select: only the two original ATMEL address fields are local settings.
// ATMEL EQU RAM addresses may be non-contiguous or aliased; never derive one
// from an index or from the separate Motorola map.
function SetOscATMELAddress(objSettings,objData,strEdit,nRow) {
    if(!["Edit18","Edit19"].includes(strEdit))throw Error("Неизвестное поле адреса ATMEL");
    if(!Number.isInteger(nRow)||nRow<0||!Array.isArray(objData?.arrRAM)||nRow>=objData.arrRAM.length)
        throw new RangeError("Неверная строка карты ATMEL RAM");
    const nAddress=objData.arrRAM[nRow]?.nAddress;
    if(!Number.isInteger(nAddress)||nAddress<0||nAddress>0xffff)
        throw new RangeError("Неверный адрес ATMEL RAM");
    const nIndex=arrOscIniAddresses.findIndex(a=>a[0]===strEdit);
    const [,strSection,strKey]=arrOscIniAddresses[nIndex];
    const arrAddressValues=objSettings.arrAddressValues.slice();
    arrAddressValues[nIndex]=nAddress;
    return Object.freeze({...objSettings,arrAddressValues:Object.freeze(arrAddressValues),
        arrWarnings:Object.freeze(objSettings.arrWarnings.filter(s=>s!==strSection+"."+strKey))});
}


// The user's exact COM4 capture, not a default or detected map.
// Select only explicitly for the matching bench ECU. No selector (70).
const arrCOM4OscMonitorAddresses=Object.freeze([
    0x0968,0x0403,0x0974,0x0969,0x0994,0x0975,0x096A,0x098F,0x0976,0x096B,
    0x098E,0x0977,0x0960,0x0961,0x0962,0x0963,0x0964,0x0965,0x0966,0x0967
]);
function OscIniMonitorAddresses(objSettings) {
    if(!Array.isArray(objSettings?.arrAddressValues))
        throw new RangeError("OSC_Address: загрузите INI");
    // arrOscIniAddresses begins with the Delphi 24 channel address fields;
    // only 1..20 are authorized here. No selector/ATMEL/padding fields.
    return validateLegacyOscMonitorAddresses(objSettings.arrAddressValues.slice(0,20));
}
function oscMonitorKey(arr) {return arr?arr.join(","):null;}


// Read-only channel map: never infer addresses from byte values or a BIN.
// The ordinary monitor has only 20 confirmed address slots; the local
// Delphi settings have 24. CAN offsets follow DownLoadCANAddress exactly.
function BuildMonitorChannelMap(s,objSettings) {
    const nAddress=n=>Number.isInteger(n)?n:null;
    const fnCAN=(n,i)=>Number.isInteger(n)&&i<12?n+[0,4,8,1,5,9,2,6,10,3,7,11][i]:null;
    const arrOsc=arrOscAddressEdits.map((n,i)=>({
        strChannel:"Ch"+(i+1),strEdit:"Edit"+n,
        nLocal:nAddress(objSettings?.arrAddressValues?.[i]),
        nPlanned:nAddress(s.arrOscMonitorPlan?.[i]),
        nConfirmed:nAddress(s.arrOscConfirmedAddresses?.[i]),
        nRecorded:s.nOscFrames>0?nAddress(s.arrOscRecordAddresses?.[i]):null
    }));
    const arrCAN=Array.from({length:20},(_,i)=>({
        strChannel:"Ch"+(i+1),
        nHeader:fnCAN(s.nCANHeaderAddress,i),
        nConfirmed:fnCAN(s.nCANConfirmedAddress,i),
        nRecorded:s.nCANFrames>0?fnCAN(s.nCANRecordedAddress,i):null,
        bAssigned:i<12
    }));
    return {arrOsc,arrCAN,strOscSource:s.strOscMonitorSource??"current",
        bOscConfirmed:!!s.arrOscConfirmedAddresses,bCANConfirmed:Number.isInteger(s.nCANConfirmedAddress),
        bOscRecorded:!!s.arrOscRecordAddresses&&s.nOscFrames>0,
        bCANRecorded:Number.isInteger(s.nCANRecordedAddress)&&s.nCANFrames>0,
        nOscChannels:s.nOscRecordedChannels||0,nOscFrames:s.nOscFrames||0,nCANFrames:s.nCANFrames||0};
}
function FormatMonitorAddress(n) {
    if(!Number.isInteger(n))return "—";
    const strHex=n>=0&&n<=0xffff?n.toString(16).toUpperCase().padStart(4,"0"):"вне 16 бит";
    return strHex+" / "+n;
}
