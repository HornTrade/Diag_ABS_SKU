"use strict";

// Delphi PrepRep / RepType. The report is made exclusively from a validated,
// captured source. There is no MS Word/OLE, ECU command, or write to INI.
const arrProtocolFields=Object.freeze([
    ["Edit1","Report_Name","Название отчёта"],
    ["Edit6","ECU_DN","Децимальный номер ЭБУ"],["Edit7","ECU_SN","Серийный номер ЭБУ"],
    ["Edit8","ECU_Soft","Версия ПО"],["Edit9","ECU_CRC","Сохранённые CRC"],
    ["Edit10","Vehicle_VIN","VIN"],["Edit11","Vehicle_Modification","Модификация"],
    ["Edit12","Authorized_Surname","Фамилия по INI"],["Edit2","Authorized_Code","Код SetCod"],
    ["Edit13","Commissioning_Date","Дата формирования отчёта"]
]);
const arrProtocolErrorNames=Object.freeze(["SS_1L","SS_1R","SS_2L","SS_2R","CPU","Upit","MD_1L","MD_1R","MD_2L","MD_2R","PK","DIF","GND","CAN","B7","Lamp","DBR","SS_3L","SS_3R","MD_3L","MD_3R","MD_t","SAS","AGS","MC3","Press","CANT"]);
const arrProtocolSections=Object.freeze([
    ["IdentityRead","Данные ЭБУ",["ECUID_Data","RunawayLoad"]],
    ["MeasurementRead","AGS/EBS и лампы",["objMeasurements.ReadAGS_0","objMeasurements.ReadAGS_1","objMeasurements.ReadEBS22","objMeasurements.VDCTestVAR2","objMeasurements.VDCTestVAR3","objMeasurements.Test_VAR8","objMeasurements.AdrStop"]],
    ["CANRead","CAN/TCO",["objMeasurements.ReadCANVAR","objMeasurements.ReadCAN_TCO","objMeasurements.ReadCANVAR2_0","objMeasurements.ReadCANVAR2_1","objMeasurements.ReadCANVAR2_2","objMeasurements.CAN_VAR4","objMeasurements.CAN_VAR5","objMeasurements.CAN_VAR6"]],
    ["VDCRead","VDC/EBL/UTIL",["objMeasurements.VDCTestVAR1","objMeasurements.VDCTestVAR4","objMeasurements.Test_VAR5","objMeasurements.Test_VAR6","objMeasurements.Test_VAR7","objMeasurements.TCO_Gear_Koef"]],
    ["SensorRead","Датчики колёс",["objSensOsc"]],["LampRead","Лампы и флаги СКУ",["objLampOsc"]],
    ["PcbRead","Данные платы",null],["MDTRead","Данные MDT",null],
    ["CANRawRead","Буферы CAN/ADC/Test",null],["FirmwareRead","CRC/PA",["objFirmware.CRC32_MC3","objFirmware.TRIM_PA_ICS_C3","objFirmware.CRC_pgm_MC3","objFirmware.CRC_pgm_MC2","objFirmware.V_PO_PA"]]
]);

function protocolText(v) {return v===undefined||v===null||v===""?"—":String(v);}
function protocolEscape(v) {
    return protocolText(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
}
function protocolCapturedAt(v) {return typeof v==="string"&&Number.isFinite(Date.parse(v))?v:undefined;}
function protocolMask(n) {return Number.isInteger(n)&&n>=0?"0x"+n.toString(16).toUpperCase().padStart(4,"0"):"—";}

class TFormProtocol {
    constructor(){this.objReport=null;}
    FormClose(){this.objReport=null;}
    // Re-decode independent of editable Delphi-style components and of the
    // current visible error category. Report time is not commissioning time.
    FormShow(raw,DiagIni,strSource,dt=new Date()){
        this.FormClose();
        const d=loadDiagnosticSnapshot(raw,DiagIni),Form1=new TForm1();
        Form1.objData=d;
        const l=Form1.ViewInfo(),v=d.objVehicle||{},strDate=dt.toISOString();
        const strNoInfo=s=>s==="Нет информации."||!s?undefined:s;
        const nSetCod=v.SetCod, bSetCod=Number.isInteger(nSetCod)&&nSetCod>0&&nSetCod<255;
        const nReport=DiagIni.ReadInteger("Report","Number",-1);
        const strModel=l.Label33&&l.Label33!=="Нет информации."?v.VIN_Model+v.VIN_Engine:"";
        const Report={
            Report_Name:(strModel?strModel+" — ":"")+"Report"+(nReport>=0?" № "+nReport+"-"+strDate.slice(2,4):" "+strDate.slice(0,10)),
            ECU_DN:d.Decimal_Number||undefined,ECU_SN:strNoInfo(l.Label26),ECU_Soft:strNoInfo(l.Label29),ECU_CRC:strNoInfo(l.Label569),
            Vehicle_VIN:strNoInfo(l.Label33),Vehicle_Modification:strNoInfo(l.Label643),
            Authorized_Code:bSetCod?String(nSetCod):undefined,
            Authorized_Surname:bSetCod?DiagIni.ReadString("Authorized",String(nSetCod),"")||undefined:undefined,
            Commissioning_Date:strDate.slice(0,10)
        };
        const arrMeta=[
            ["Источник",strSource],["Формат JSON",raw.version],["Tip_Block",d.Tip_Block],["Tip_CPU",d.Tip_CPU],
            ["Начало базового чтения",protocolCapturedAt(raw.captureStartedAt)],["Время базового снимка",protocolCapturedAt(raw.capturedAt)],
            ["Время формирования отчёта (UTC)",strDate],
            ["Пробег, км",Number.isFinite(d.Runaway)?l.Label34:undefined],
            ["Моточасы, ч",Number.isFinite(d.Work_Time)?l.Label93:undefined]
        ];
        const arrMOT=snapshotConfigLogical(raw);
        const objChecksum=arrMOT?CheckSUM_DumpMOT(arrMOT):null,k=d.objConfigCheck;
        const arrConfig=[
            ["RAM конфигурации, байт",snapshotConfigWire(raw)?.length],
            ["EEPROM, байт",raw.DumpEPROM?.length],
            ["Контрольная сумма DumpMOT (0–127)",objChecksum?.strState==="match"?"Совпадает":objChecksum?.strState==="mismatch"?"Не совпадает":"Нет данных"],
            ["Сохранённая / расчётная сумма",objChecksum?.nStored!==undefined?objChecksum.nStored+" / "+objChecksum.nExpected:undefined],
            ["Config_Fail",k?.Config_Fail===true?"Несоответствие":k?.Config_Fail===false?"Соответствие таблице":"Не определён"],
            ["Конфигурация при чтении",d.bCapturedFull?(d.bConfigUncertain?"Требует проверки":"Данные конфигурации прочитаны"):"Не оценивается в этом формате"]
        ];
        const arrSections=arrProtocolSections.map(([strKey,strTitle,strOld])=>{
            const x=raw[strKey],bOld=raw.version===1&&strOld?.some(path=>path.split(".").reduce((o,k)=>o?.[k],raw)!==undefined);
            return [strTitle,x?"Считано":bOld?"Есть данные старого формата":strKey==="CANRawRead"&&raw.version===3?"Не предусмотрено для профиля":"Нет данных",
                protocolCapturedAt(x?.startedAt),protocolCapturedAt(x?.capturedAt)];
        });
        if(raw.SensorHistory)arrSections.push(["История датчиков",String(raw.SensorHistory.arrFrames.length+1)+" отсч.",protocolCapturedAt(raw.SensorHistory.arrFrames[0]?.startedAt),protocolCapturedAt(raw.SensorRead?.capturedAt)]);
        const arrAvailable=errorAvailability(d),arrErrors=[];
        for(let Tag=0;Tag<arrProtocolErrorNames.length;Tag++){
            const E=new TFormError({...d,Tag});
            const nActive=d.Active_Errors_Array[Tag];
            // Full captures show raw bits even when the category is not
            // confirmed by config. Older unavailable categories lack a
            // meaningful passive result; active-only never uses EEPROM.
            const bPassive=!d.bActiveOnly&&(d.bCapturedFull||Boolean(arrAvailable[Tag]));
            const nPassive=bPassive?E.PasErr(Tag):undefined;
            const arrRows=E.FormShow(),arrDetails=[];
            for(let i=1;i<arrRows.length;i++)if(Number.isInteger(E.NumBit[i])){
                const [msg,c,t]=arrRows[i];
                arrDetails.push(msg+(c&&c!=="—"?"; повтор: "+c:"")+(t&&t!=="—"&&t!=="---"?"; время (исх.): "+t:""));
            }
            const strState=d.bActiveOnly?(nActive?"Активные биты":"Активные биты не установлены; история не считана"):
                !arrAvailable[Tag]?"Категория не подтверждена конфигурацией":
                d.bConfigUncertain?"Конфигурация требует проверки":
                nActive||nPassive?"Установлены биты ошибок":"Биты ошибок не установлены";
            const bActiveKnown=raw.version!==1||Tag<=d.Image_Err_Num&&!(Tag>=17&&d.Tip_Block<=3);
            arrErrors.push([Tag+" · "+arrProtocolErrorNames[Tag],protocolMask(bActiveKnown?nActive:undefined),protocolMask(nPassive),strState,arrDetails.join("\n")]);
        }
        const arrReadings=[
            ["Данные диагностики",Form1.ViewIdentityStatus()],
            ["СКУ / калибровка",Form1.ViewSensorStatus()],
            ["Измерения",Form1.ViewMeasurementStatus()],
            ["CRC/PA",Form1.ViewFirmwareRead()],
            ["Флаги СКУ",Form1.ViewDSCFlags()],
            ["Данные платы",Form1.ViewPcbTest()],
            ["MDT",Form1.ViewMDTVar()],
            ["Буферы CAN/ADC/Test",Form1.ViewCANRawRead()]
        ].filter(([,s])=>s);
        this.objReport={Report,arrMeta,arrConfig,arrSections,arrErrors,arrReadings,
            strDate,bActiveOnly:Boolean(d.bActiveOnly)};
        return this.objReport;
    }
    // Optional local report name only. No authorization or source field edits.
    Make_Report(strName){
        if(!this.objReport)throw new Error("Нет диагностического снимка");
        const name=String(strName??this.objReport.Report.Report_Name).trim();
        if(!name||name.length>180||/[\x00-\x1f\x7f]/.test(name))throw new RangeError("Название отчёта: 1–180 символов");
        return {...this.objReport,Report:{...this.objReport.Report,Report_Name:name}};
    }
    Make_DocFile(strName){return protocolDocument(this.Make_Report(strName));}
}

// HTML is inert and escaped, including text from INI, file names and user
// report name. No links, images, external fonts, scripts or network requests.
function protocolTable(arrHead,arrRows){
    const cell=v=>"<td>"+protocolEscape(v)+"</td>";
    return "<table><thead><tr>"+arrHead.map(v=>"<th>"+protocolEscape(v)+"</th>").join("")+
        "</tr></thead><tbody>"+arrRows.map(r=>"<tr>"+r.map(cell).join("")+"</tr>").join("")+"</tbody></table>";
}
function protocolBody(r){
    return '<article class="protocol-report"><h1>Диагностический отчёт ABS Diag</h1>'+
        "<p><strong>"+protocolEscape(r.Report.Report_Name)+"</strong></p>"+
        "<p>Данные принятого снимка. Не протокол проверки исправности, не подтверждение ввода в эксплуатацию. Контрольные суммы ПО сохранены, но не сверены с образом ROM. Секции считаны последовательно; отсутствующие значения обозначены тире.</p>"+
        (r.bActiveOnly?"<p><strong>Только активные ошибки: EEPROM, конфигурация и история не считаны.</strong></p>":"")+
        "<h2>Источник и идентификация</h2>"+protocolTable(["Параметр","Значение"],[...r.arrMeta,...arrProtocolFields.filter(([,,label])=>label!=="Название отчёта").map(([,k,label])=>[label,r.Report[k]])])+
        "<h2>Конфигурация</h2>"+protocolTable(["Параметр","Значение"],r.arrConfig)+
        "<h2>Разделы снимка</h2>"+protocolTable(["Раздел","Наличие","Начало","Окончание"],r.arrSections)+
        "<h2>Ошибки — исходные маски и расшифровка</h2>"+protocolTable(["Категория","Активная маска","Пассивная маска","Состояние данных","Описание"],r.arrErrors)+
        (r.arrReadings.length?"<h2>Дополнительные сведения</h2>"+r.arrReadings.map(([k,v])=>"<h3>"+protocolEscape(k)+"</h3><pre>"+protocolEscape(v)+"</pre>").join(""):"")+
        "<p>Предпроверочные условия и окончательная проверка в движении не оценивались. Фамилия и SetCod — сведения из INI и снимка, не подпись оператора.</p></article>";
}
const strProtocolCSS=".protocol-report{font:14px/1.4 system-ui,sans-serif;color:#17212b;background:white;padding:20px;overflow-wrap:anywhere}.protocol-report h1{font-size:22px;margin:0 0 10px}.protocol-report h2{font-size:17px;margin:18px 0 8px}.protocol-report h3{font-size:14px;margin:12px 0 4px}.protocol-report table{width:100%;border-collapse:collapse;table-layout:auto;margin:0 0 14px}.protocol-report th,.protocol-report td{border:1px solid #b7c3ce;vertical-align:top;text-align:left;padding:5px;white-space:pre-wrap}.protocol-report th{background:#e7edf2}.protocol-report pre{font:12px/1.35 ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere}.protocol-report tr{break-inside:avoid}.protocol-report thead{display:table-header-group}@media print{.protocol-report{font-size:10pt;padding:0}.protocol-report h2,.protocol-report h3{break-after:avoid}.protocol-report th,.protocol-report td{padding:3px}}";
function protocolDocument(r){
    return '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><title>'+
        protocolEscape(r.Report.Report_Name)+'</title><style>'+strProtocolCSS+'</style><body>'+protocolBody(r)+'</body></html>';
}
function protocolFileName(r){
    const s=r.Report.Report_Name.replace(/[<>:"/\\|?*\x00-\x1f\x7f]/g,"_").replace(/[. ]+$/,"").slice(0,100)||"Report";
    return "ABS_Diag-"+s+"-"+r.strDate.replace(/[:.]/g,"-")+".html";
}
