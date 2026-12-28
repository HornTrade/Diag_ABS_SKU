"use strict";

// Passive ECU-RAM reads from Delphi ReadCANVAR, ReadCAN_TCO, ReadCANVAR2.
// This is not a new CAN transport, transmission, or bus recording mode.
const objFixedCANAddresses=Object.freeze({
    ReadCANVAR:35,ReadCAN_TCO:36,ReadCANVAR2_0:14,ReadCANVAR2_1:15,
    ReadCANVAR2_2:16,CAN_VAR4:17,CAN_VAR5:18,CAN_VAR6:19
});
const nCANReadCount=Object.keys(objFixedCANAddresses).length;

function ECUCANReadPlan(d,arrMeasurementPlan,arrIdentityPlan) {
    if(!isFullDiagnosticSnapshot(d))throw new RangeError("CAN: требуется полный снимок");
    if(d.version===3&&supportsFixedDiagnostic(d.Tip_Block))
        return Object.entries(objFixedCANAddresses).map(([strName,nAddress])=>({strName,nAddress}));
    if(d.version!==4||d.Tip_Block!==6)throw new RangeError("CAN: профиль снимка");
    parseLegacyHeader(d.ResetVector,d.Adress_Ident,d.ResetVectorAddress);
    parseLegacyEEPROMMap(d.EEPROMMap);
    const h=d.Adress_Ident,CAN_Buff_Adr=word16(h,95),TCO_Koef_Adr=word16(h,97),
        CAN_HDRH_Adr=word16(h,99),CAN_VAR4_Adr=word16(h,105);
    for(const [strName,nAddress] of Object.entries({CAN_Buff_Adr,TCO_Koef_Adr,CAN_HDRH_Adr,CAN_VAR4_Adr}))
        if(nAddress<0x80||nAddress>=nLegacyROMMin)throw new RangeError("CAN: неверный указатель "+strName);
    const arr=[
        {strName:"ReadCANVAR",nAddress:CAN_Buff_Adr},
        {strName:"ReadCAN_TCO",nAddress:TCO_Koef_Adr},
        {strName:"ReadCANVAR2_0",nAddress:CAN_HDRH_Adr},
        {strName:"ReadCANVAR2_1",nAddress:CAN_HDRH_Adr+8},
        {strName:"ReadCANVAR2_2",nAddress:CAN_HDRH_Adr+16},
        {strName:"CAN_VAR4",nAddress:CAN_VAR4_Adr},
        {strName:"CAN_VAR5",nAddress:CAN_VAR4_Adr+8},
        {strName:"CAN_VAR6",nAddress:CAN_VAR4_Adr+16}
    ];
    // With either acquisition order, reject intersecting legacy windows before
    // any additional requests. Other captured raw records remain independent.
    const windows=[...arr,...(arrIdentityPlan??(d.IdentityRead!==undefined?ECUIdentityReadPlan(d):[])),
        ...(arrMeasurementPlan??(d.MeasurementRead!==undefined?ECUMeasurementReadPlan(d):[]))];
    for(const {strName,nAddress} of windows)
        if(nAddress<0x80||nAddress+8>nLegacyROMMin)throw new RangeError("CAN: допустимый диапазон RAM — "+strName);
    for(let i=0;i<windows.length;i++)for(let j=i+1;j<windows.length;j++)
        if(windows[i].nAddress<windows[j].nAddress+8&&windows[j].nAddress<windows[i].nAddress+8)
            throw new RangeError("CAN: пересечение "+windows[i].strName+"/"+windows[j].strName);
    return arr;
}

function canReadBytes(a,strName) {
    if(!Array.isArray(a)||a.length!==8||!Array.from(a).every(comByte))
        throw new RangeError("CANRead."+strName+": требуется 8 байт");
    return a.slice();
}

// CAN and AGS/EBS can be read in either order and repeated independently;
// neither sample is simultaneous with the earlier full capture.
function validateECUCANRead(d,arrMeasurementPlan) {
    const x=d.CANRead,plan=ECUCANReadPlan(d,arrMeasurementPlan),nBase=Date.parse(d.capturedAt);
    const nIdentity=d.IdentityRead!==undefined?Date.parse(validateECUIdentityRead(d).objRaw.capturedAt):nBase;
    if(!x||typeof x!=="object"||Array.isArray(x)||x.version!==1||
        typeof x.startedAt!=="string"||typeof x.capturedAt!=="string"||
        ![nBase,nIdentity,Date.parse(x.startedAt),Date.parse(x.capturedAt)].every(Number.isFinite)||
        Date.parse(x.startedAt)<Math.max(nBase,nIdentity)||Date.parse(x.capturedAt)<Date.parse(x.startedAt))
        throw new RangeError("CANRead: формат или время");
    const keys=new Set(["version","startedAt","capturedAt",...plan.map(r=>r.strName)]);
    for(const k of Object.keys(x))if(!keys.has(k))throw new RangeError("CANRead: лишнее поле "+k);
    const objRaw={version:1,startedAt:x.startedAt,capturedAt:x.capturedAt};
    for(const r of plan)objRaw[r.strName]=canReadBytes(x[r.strName],r.strName);
    return {plan,objRaw};
}

function decodeECUCANRead(d,objData) {
    const {objRaw:x}=validateECUCANRead(d);
    objData.objMeasurements={...objData.objMeasurements,...decodeMeasurements(x,d.Tip_Block)};
    objData.bCapturedCAN=true;
    objData.canStartedAt=x.startedAt;objData.canCapturedAt=x.capturedAt;
    return objData;
}

async function readECUCANCapture(objISO,d,fnContinue=()=>true,fnProgress=()=>{}) {
    const plan=ECUCANReadPlan(d),check=()=>{if(!fnContinue())throw new Error("Чтение CAN отменено");};
    if(d.IdentityRead!==undefined)validateECUIdentityRead(d);
    if(d.MeasurementRead!==undefined)validateECUMeasurementRead(d);
    if(d.VDCRead!==undefined)validateECUVDCRead(d,{arrCANPlan:plan});
    if(d.SensorRead!==undefined)validateECUSensorRead(d,{arrCANPlan:plan});
    if(d.LampRead!==undefined)validateECULampRead(d,{arrCANPlan:plan});
    if(d.PcbRead!==undefined)validateECUPcbRead(d,{arrCANPlan:plan});
    if(d.MDTRead!==undefined)validateECUMDTRead(d,{arrCANPlan:plan});
    if(d.CANRawRead!==undefined)validateECUCANRawRead(d,{arrCANPlan:plan});
    if(d.FirmwareRead!==undefined)validateECUFirmwareRead(d,{arrCANPlan:plan});
    check();
    const CANRead={version:1,startedAt:new Date().toISOString()};
    let nDone=0;
    for(const {strName,nAddress} of plan){
        check();
        const a=Array.from(await objISO.readRAMBlock(nAddress));
        check();
        CANRead[strName]=canReadBytes(a,strName);
        fnProgress(++nDone,plan.length);
    }
    check();
    CANRead.capturedAt=new Date().toISOString();
    const result={...d,CANRead};
    validateECUCANRead(result);
    return result;
}

function latestDiagnosticCaptureAt(d) {
    return [d.capturedAt,d.activeErrorsCapturedAt,d.IdentityRead?.capturedAt,d.MeasurementRead?.capturedAt,d.CANRead?.capturedAt,d.VDCRead?.capturedAt,d.SensorRead?.capturedAt,d.LampRead?.capturedAt,d.PcbRead?.capturedAt,d.MDTRead?.capturedAt,d.CANRawRead?.capturedAt,d.FirmwareRead?.capturedAt]
        .filter(t=>typeof t==="string"&&Number.isFinite(Date.parse(t)))
        .reduce((a,b)=>Date.parse(b)>Date.parse(a)?b:a,d.capturedAt);
}
