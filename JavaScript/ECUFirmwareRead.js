"use strict";

// ReadFPROT: only source-confirmed CRC/PA RAM replies. Legacy FPROT and
// MCGTRM peripheral registers are NOT read; the legacy result is partial.
function firmwareReadCount(nTip) {
    if(supportsFixedDiagnostic(nTip))return 1;
    if(nTip===6)return 2;
    throw new RangeError("ReadFPROT: профиль снимка");
}
function ECUFirmwareReadPlan(d,objPlans={}) {
    if(!isFullDiagnosticSnapshot(d))throw new RangeError("ReadFPROT: требуется полный снимок");
    if(d.version===3&&supportsFixedDiagnostic(d.Tip_Block))return [{strName:"CRC32_MC3",nAddress:7}];
    if(d.version!==4||d.Tip_Block!==6)throw new RangeError("ReadFPROT: профиль снимка");
    parseLegacyHeader(d.ResetVector,d.Adress_Ident,d.ResetVectorAddress);parseLegacyEEPROMMap(d.EEPROMMap);
    const h=d.Adress_Ident,AdrCRC32_MC3=word16(h,89),adrTRIM_PA_ICS_C3=word16(h,85);
    for(const [strName,nAddress] of Object.entries({AdrCRC32_MC3,adrTRIM_PA_ICS_C3}))
        if(!Number.isInteger(nAddress)||nAddress<0x80||nAddress>=nLegacyROMMin)
            throw new RangeError("ReadFPROT: неверный указатель "+strName);
    const arr=[{strName:"CRC32_MC3",nAddress:AdrCRC32_MC3},{strName:"TRIM_PA_ICS_C3",nAddress:adrTRIM_PA_ICS_C3-4}];
    const identity=objPlans.arrIdentityPlan??(d.IdentityRead!==undefined?ECUIdentityReadPlan(d):[]);
    const others=[
        ...(objPlans.arrMeasurementPlan??(d.MeasurementRead!==undefined?ECUMeasurementReadPlan(d):[])),
        ...(objPlans.arrCANPlan??(d.CANRead!==undefined?ECUCANReadPlan(d):[])),
        ...(objPlans.arrVDCPlan??(d.VDCRead!==undefined?ECUVDCReadPlan(d):[])),
        ...(objPlans.arrSensorPlan??(d.SensorRead!==undefined?ECUSensorReadPlan(d):[])),
        ...(objPlans.arrLampPlan??(d.LampRead!==undefined?ECULampReadPlan(d):[])),
        ...(objPlans.arrPcbPlan??(d.PcbRead!==undefined?ECUPcbReadPlan(d):[])),
        ...(objPlans.arrMDTPlan??(d.MDTRead!==undefined?ECUMDTReadPlan(d):[])),
        ...(objPlans.arrCANRawPlan??(d.CANRawRead!==undefined?ECUCANRawReadPlan(d):[]))
    ];
    for(const {strName,nAddress} of [...arr,...identity,...others])
        if(!Number.isInteger(nAddress)||nAddress<0x80||nAddress+8>nLegacyROMMin)
            throw new RangeError("ReadFPROT: границы RAM — "+strName);
    const overlap=(a,b)=>a.nAddress<b.nAddress+8&&b.nAddress<a.nAddress+8;
    if(overlap(arr[0],arr[1]))throw new RangeError("ReadFPROT: пересечение CRC/PA");
    for(const a of arr){
        for(const b of others)if(overlap(a,b))throw new RangeError("ReadFPROT: пересечение "+a.strName+"/"+b.strName);
        // IdentityRead contains exactly the same fields, with a separate time.
        for(const b of identity)if(overlap(a,b)&&!(a.nAddress===b.nAddress&&a.strName===b.strName))
            throw new RangeError("ReadFPROT: пересечение "+a.strName+"/"+b.strName);
    }
    return arr;
}
function firmwareReadAvailable(d) {
    try{ECUFirmwareReadPlan(d);return true;}catch(_){return false;}
}
function firmwareReadBytes(a,strName) {
    if(!Array.isArray(a)||a.length!==8||!Array.from(a).every(comByte))
        throw new RangeError("FirmwareRead."+strName+": требуется 8 байт");
    return a.slice();
}
function validateECUFirmwareRead(d,objPlans) {
    const x=d.FirmwareRead,plan=ECUFirmwareReadPlan(d,objPlans),nBase=Date.parse(d.capturedAt);
    const nIdentity=d.IdentityRead!==undefined?Date.parse(validateECUIdentityRead(d).objRaw.capturedAt):nBase;
    if(!x||typeof x!=="object"||Array.isArray(x)||x.version!==1||
        typeof x.startedAt!=="string"||typeof x.capturedAt!=="string"||
        ![nBase,nIdentity,Date.parse(x.startedAt),Date.parse(x.capturedAt)].every(Number.isFinite)||
        Date.parse(x.startedAt)<Math.max(nBase,nIdentity)||Date.parse(x.capturedAt)<Date.parse(x.startedAt))
        throw new RangeError("FirmwareRead: формат или время");
    const keys=new Set(["version","startedAt","capturedAt",...plan.map(r=>r.strName)]);
    for(const k of Object.keys(x))if(!keys.has(k))throw new RangeError("FirmwareRead: лишнее поле "+k);
    const objRaw={version:1,startedAt:x.startedAt,capturedAt:x.capturedAt};
    for(const r of plan)objRaw[r.strName]=firmwareReadBytes(x[r.strName],r.strName);
    return {plan,objRaw};
}
function decodeFirmwareRAM(x,nTip) {
    const a=firmwareReadBytes(x.CRC32_MC3,"CRC32_MC3"),hex=b=>b.map(ByteToHexStr).join("");
    if(supportsFixedDiagnostic(nTip))
        return {abPGM_CRC_MC1:a.slice(0,4),abPGM_CRC_MC2:a.slice(4,8),
            PGM_CRC_MC1:hex(a.slice(0,4)),PGM_CRC_MC2:hex(a.slice(4,8))};
    if(nTip!==6)throw new RangeError("ReadFPROT: профиль");
    const b=firmwareReadBytes(x.TRIM_PA_ICS_C3,"TRIM_PA_ICS_C3");
    return {CRC_pgm_MC3:a.slice(0,4),CRC_pgm_MC2:b.slice(0,4),CRC_STM:hex(a.slice(0,4)),CRC_PA:hex(b.slice(0,4)),
        TRIM_PA:b[4],V_PO_PA:b[5],PA_ADC_PWR:b[6]};
}
function decodeECUFirmwareRead(d,objData) {
    const {objRaw:x}=validateECUFirmwareRead(d);
    objData.objFirmwareRead=decodeFirmwareRAM(x,d.Tip_Block);
    objData.bCapturedFirmware=true;
    // Not the complete Delphi ReadFPROT for legacy: FPROT and DZ TRIM omitted.
    objData.Fl_ReadFPROT=supportsFixedDiagnostic(d.Tip_Block);
    objData.firmwareStartedAt=x.startedAt;objData.firmwareCapturedAt=x.capturedAt;
    return objData;
}
function firmwareDisplayData(d) {
    if(d.bCapturedFirmware)return {objValues:d.objFirmwareRead,strTime:d.firmwareCapturedAt,strSource:"ReadFPROT (CRC/PA)"};
    if(d.objFirmwareStored)return {objValues:d.objFirmwareStored,strTime:d.identityCapturedAt,strSource:"IdentityRead"};
    return {objValues:d.objFirmware||{},strTime:null,strSource:"Диагностический снимок"};
}
function PGM_OscFields(d) {
    const {objValues:f}=firmwareDisplayData(d);
    const bOld=Number.isInteger(d.Tip_Block)&&d.Tip_Block<8,bNew=Number.isInteger(d.Tip_Block)&&d.Tip_Block>=8;
    const crc=k=>typeof f[k]==="string"&&/^[A-Fa-f0-9]{8}$/.test(f[k])?"0x"+f[k].toUpperCase():"—";
    const bPA=comByte(f.TRIM_PA);
    return {
        Edit129:{Text:bOld?crc("CRC_STM"):bNew?crc("PGM_CRC_MC1"):"—"},
        Edit130:{Text:bOld?crc("CRC_PA"):"—"},
        Edit426:{Text:bNew?crc("PGM_CRC_MC2"):"—"},
        Label341:{Caption:"CRC32 ="},Label332:{Caption:"CRC32 ="},Label668:{Caption:"CRC32 ="},
        Label329:{Caption:"TRIM = "+(bOld&&bPA?"0x"+ByteToHexStr(f.TRIM_PA):"—")},
        Label334:{Caption:"TRIM = —"},Label338:{Caption:"Защита FLASH = —"},
        GroupBox90:{Visible:!bNew},GroupBox92:{Visible:!bNew},GroupBox1110:{Visible:!bOld},
        CheckBox332:{Visible:!bOld},CheckBox335:{Visible:!bOld}
    };
}
function firmwareReviewText(d) {
    const {objValues:f,strTime,strSource}=firmwareDisplayData(d);
    const bOld=Number.isInteger(d.Tip_Block)&&d.Tip_Block<8,bNew=Number.isInteger(d.Tip_Block)&&d.Tip_Block>=8;
    const hex=k=>typeof f[k]==="string"&&/^[A-Fa-f0-9]{8}$/.test(f[k])?"0x"+f[k].toUpperCase():"нет данных";
    const dec=k=>comByte(f[k])?String(f[k]):"нет данных";
    if(!bOld&&!bNew||!(d.bCapturedFirmware||d.objFirmwareStored||f.CRC_PA||f.CRC_STM||f.PGM_CRC_MC1||f.PGM_CRC_MC2))return "";
    return ["Источник: "+strSource,...(strTime?["Снимок: "+strTime]:[]),
        "Сохранённые CRC; не проверка образа ROM.",
        ...(bOld?["CRC_STM = "+hex("CRC_STM"),"CRC_PA = "+hex("CRC_PA"),
            "TRIM_PA = "+(comByte(f.TRIM_PA)?"0x"+ByteToHexStr(f.TRIM_PA):"нет данных"),
            "V_PO_PA = "+dec("V_PO_PA"),"PA_ADC_PWR = "+dec("PA_ADC_PWR"),
            "FPROT = нет данных","TRIM (DZ) = нет данных"]:["PGM_CRC_MC1 = "+hex("PGM_CRC_MC1"),"PGM_CRC_MC2 = "+hex("PGM_CRC_MC2")])].join("\n");
}
async function readECUFirmwareCapture(objISO,d,fnContinue=()=>true,fnProgress=()=>{}) {
    const plan=ECUFirmwareReadPlan(d),check=()=>{if(!fnContinue())throw new Error("ReadFPROT отменено");};
    if(d.IdentityRead!==undefined)validateECUIdentityRead(d);
    if(d.MeasurementRead!==undefined)validateECUMeasurementRead(d);
    if(d.CANRead!==undefined)validateECUCANRead(d);
    if(d.VDCRead!==undefined)validateECUVDCRead(d);
    if(d.SensorRead!==undefined)validateECUSensorRead(d);
    if(d.SensorHistory!==undefined)validateECUSensorHistory(d);
    if(d.LampRead!==undefined)validateECULampRead(d);
    if(d.PcbRead!==undefined)validateECUPcbRead(d);
    if(d.MDTRead!==undefined)validateECUMDTRead(d);
    if(d.CANRawRead!==undefined)validateECUCANRawRead(d);
    check();
    const FirmwareRead={version:1,startedAt:new Date().toISOString()};
    let nDone=0;
    for(const {strName,nAddress} of plan){
        check();const a=Array.from(await objISO.readRAMBlock(nAddress,"FirmwareRead"));
        check();FirmwareRead[strName]=firmwareReadBytes(a,strName);
        fnProgress(++nDone,plan.length);
    }
    check();FirmwareRead.capturedAt=new Date().toISOString();
    const result={...d,FirmwareRead};validateECUFirmwareRead(result);
    return result;
}
