"use strict";

// Passive subset of ReadAGS, ReadEBS22, ReadVDCTestVAR and LampOscRead.
// Eight original RAM responses; no command to initialize sensors, trigger a
// test, change configuration, or directly send CAN.
const objFixedMeasurementAddresses=Object.freeze({
    ReadAGS_0:32,ReadAGS_1:33,ReadEBS22:34,VDCTestVAR2:21,VDCTestVAR3:22,
    Test_VAR8:27,AdrStop:2,AdrLamp:1
});
const nMeasurementReadCount=Object.keys(objFixedMeasurementAddresses).length;

function ECUMeasurementReadPlan(d,arrIdentityPlan) {
    if(!isFullDiagnosticSnapshot(d))throw new RangeError("AGS/EBS: требуется полный снимок");
    if(d.version===3&&supportsFixedDiagnostic(d.Tip_Block))
        return Object.entries(objFixedMeasurementAddresses).map(([strName,nAddress])=>({strName,nAddress}));
    if(d.version!==4||d.Tip_Block!==6)throw new RangeError("AGS/EBS: профиль снимка");
    parseLegacyHeader(d.ResetVector,d.Adress_Ident,d.ResetVectorAddress);
    parseLegacyEEPROMMap(d.EEPROMMap);
    const h=d.Adress_Ident,AGS_Buf_Adr=word16(h,73),EBS22_Buf_Adr=word16(h,91),
        VDCTestVAR_Adr=word16(h,93),Test_VAR5_Adr=word16(h,103),AdrStop=word16(h,51),AdrLamp=word16(h,43);
    const arr=[
        {strName:"ReadAGS_0",nAddress:AGS_Buf_Adr},
        {strName:"ReadAGS_1",nAddress:AGS_Buf_Adr+8},
        {strName:"ReadEBS22",nAddress:EBS22_Buf_Adr},
        {strName:"VDCTestVAR2",nAddress:VDCTestVAR_Adr+8},
        {strName:"VDCTestVAR3",nAddress:VDCTestVAR_Adr+16},
        {strName:"Test_VAR8",nAddress:Test_VAR5_Adr+24},
        {strName:"AdrStop",nAddress:AdrStop},
        {strName:"AdrLamp",nAddress:AdrLamp}
    ];
    // Reject bad base pointers before corrections, and reject overlapping
    // candidate RAM windows, including the separate identification records.
    for(const [strName,nAddress] of Object.entries({AGS_Buf_Adr,EBS22_Buf_Adr,VDCTestVAR_Adr,Test_VAR5_Adr,AdrStop,AdrLamp}))
        if(nAddress<0x80||nAddress>=nLegacyROMMin)throw new RangeError("AGS/EBS: неверный указатель "+strName);
    const windows=[...arr,...(arrIdentityPlan??(d.IdentityRead!==undefined?ECUIdentityReadPlan(d):[]))];
    for(const {strName,nAddress} of windows)
        if(nAddress<0x80||nAddress+8>nLegacyROMMin)throw new RangeError("AGS/EBS: допустимый диапазон RAM — "+strName);
    for(let i=0;i<windows.length;i++)for(let j=i+1;j<windows.length;j++)
        if(windows[i].nAddress<windows[j].nAddress+8&&windows[j].nAddress<windows[i].nAddress+8)
            throw new RangeError("AGS/EBS: пересечение "+windows[i].strName+"/"+windows[j].strName);
    return arr;
}

function measurementReadBytes(a,strName) {
    if(!Array.isArray(a)||a.length!==8||!Array.from(a).every(comByte))
        throw new RangeError("MeasurementRead."+strName+": требуется 8 байт");
    return a.slice();
}

// A distinct acquisition time: previously captured history, configuration,
// identification and this sample are not simultaneous measurements.
function validateECUMeasurementRead(d) {
    const x=d.MeasurementRead,plan=ECUMeasurementReadPlan(d);
    const nBase=Date.parse(d.capturedAt);
    const nIdentity=d.IdentityRead!==undefined?Date.parse(validateECUIdentityRead(d).objRaw.capturedAt):nBase;
    if(!x||typeof x!=="object"||Array.isArray(x)||x.version!==1||
        typeof x.startedAt!=="string"||typeof x.capturedAt!=="string"||
        ![nBase,nIdentity,Date.parse(x.startedAt),Date.parse(x.capturedAt)].every(Number.isFinite)||
        Date.parse(x.startedAt)<Math.max(nBase,nIdentity)||Date.parse(x.capturedAt)<Date.parse(x.startedAt))
        throw new RangeError("MeasurementRead: формат или время");
    const keys=new Set(["version","startedAt","capturedAt",...plan.map(r=>r.strName)]);
    for(const k of Object.keys(x))if(!keys.has(k))throw new RangeError("MeasurementRead: лишнее поле "+k);
    const objRaw={version:1,startedAt:x.startedAt,capturedAt:x.capturedAt};
    for(const r of plan)objRaw[r.strName]=measurementReadBytes(x[r.strName],r.strName);
    return {plan,objRaw};
}

function decodeECUMeasurementRead(d,objData) {
    const {objRaw:x}=validateECUMeasurementRead(d);
    // Reuse the already accepted Delphi-format calculations and original
    // AGSOsc/TrailerOsc/LampOsc presentation. Unread fields stay absent.
    objData.objMeasurements=decodeMeasurements(x,d.Tip_Block);
    objData.objLampOsc=decodeLampOsc({BufLampOsc:x.AdrLamp},d.Tip_Block);
    objData.bCapturedMeasurements=true;
    objData.measurementStartedAt=x.startedAt;
    objData.measurementCapturedAt=x.capturedAt;
    return objData;
}

async function readECUMeasurementCapture(objISO,d,fnContinue=()=>true,fnProgress=()=>{}) {
    const plan=ECUMeasurementReadPlan(d),check=()=>{if(!fnContinue())throw new Error("Чтение AGS/EBS отменено");};
    if(d.IdentityRead!==undefined)validateECUIdentityRead(d);
    if(d.CANRead!==undefined)validateECUCANRead(d,plan);
    if(d.VDCRead!==undefined)validateECUVDCRead(d,{arrMeasurementPlan:plan});
    if(d.SensorRead!==undefined)validateECUSensorRead(d,{arrMeasurementPlan:plan});
    if(d.LampRead!==undefined)validateECULampRead(d,{arrMeasurementPlan:plan});
    if(d.PcbRead!==undefined)validateECUPcbRead(d,{arrMeasurementPlan:plan});
    if(d.MDTRead!==undefined)validateECUMDTRead(d,{arrMeasurementPlan:plan});
    if(d.CANRawRead!==undefined)validateECUCANRawRead(d,{arrMeasurementPlan:plan});
    if(d.FirmwareRead!==undefined)validateECUFirmwareRead(d,{arrMeasurementPlan:plan});
    check();
    const MeasurementRead={version:1,startedAt:new Date().toISOString()};
    let nDone=0;
    for(const {strName,nAddress} of plan){
        check();
        const a=Array.from(await objISO.readRAMBlock(nAddress));
        check();
        MeasurementRead[strName]=measurementReadBytes(a,strName);
        fnProgress(++nDone,plan.length);
    }
    check();
    MeasurementRead.capturedAt=new Date().toISOString();
    const result={...d,MeasurementRead};
    validateECUMeasurementRead(result);
    return result;
}
