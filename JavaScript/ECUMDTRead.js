"use strict";

// TFormISO.Read_MDT_Var / DefConfigLoad: collect one complete sequence of
// the stored RAM values. No test initiation, no writes, no actuator action.
function mdtReadCount(nTip) {
    if(supportsFixedDiagnostic(nTip))return 4;
    if(nTip===6)return 3;
    throw new RangeError("Read_MDT_Var: профиль снимка");
}
function ECUMDTReadPlan(d,objPlans={}) {
    if(!isFullDiagnosticSnapshot(d))throw new RangeError("Read_MDT_Var: требуется полный снимок");
    if(d.version===3&&supportsFixedDiagnostic(d.Tip_Block))
        return [0,1,2,3].map(nPtr=>({strName:"VarMDT_"+nPtr,nAddress:40+nPtr,nPtr}));
    if(d.version!==4||d.Tip_Block!==6)throw new RangeError("Read_MDT_Var: профиль снимка");
    parseLegacyHeader(d.ResetVector,d.Adress_Ident,d.ResetVectorAddress);parseLegacyEEPROMMap(d.EEPROMMap);
    const adrTRIM_PA_ICS_C3=word16(d.Adress_Ident,85);
    if(adrTRIM_PA_ICS_C3<0x80||adrTRIM_PA_ICS_C3>=nLegacyROMMin)
        throw new RangeError("Read_MDT_Var: неверный указатель adrTRIM_PA_ICS_C3");
    // Original VarMDT_Ptr skips 2 for Tip_Block < 8. Do not invent that group.
    const arr=[0,1,3].map(nPtr=>({strName:"VarMDT_"+nPtr,nAddress:adrTRIM_PA_ICS_C3-46+nPtr*8,nPtr}));
    const others=[
        ...(objPlans.arrIdentityPlan??(d.IdentityRead!==undefined?ECUIdentityReadPlan(d):[])),
        ...(objPlans.arrMeasurementPlan??(d.MeasurementRead!==undefined?ECUMeasurementReadPlan(d):[])),
        ...(objPlans.arrCANPlan??(d.CANRead!==undefined?ECUCANReadPlan(d):[])),
        ...(objPlans.arrVDCPlan??(d.VDCRead!==undefined?ECUVDCReadPlan(d):[])),
        ...(objPlans.arrSensorPlan??(d.SensorRead!==undefined?ECUSensorReadPlan(d):[])),
        ...(objPlans.arrLampPlan??(d.LampRead!==undefined?ECULampReadPlan(d):[])),
        ...(objPlans.arrPcbPlan??(d.PcbRead!==undefined?ECUPcbReadPlan(d):[]))
    ];
    for(const {strName,nAddress} of [...arr,...others])
        if(!Number.isInteger(nAddress)||nAddress<0x80||nAddress+8>nLegacyROMMin)
            throw new RangeError("Read_MDT_Var: границы RAM — "+strName);
    for(const a of arr)for(const b of others)
        if(a.nAddress<b.nAddress+8&&b.nAddress<a.nAddress+8)
            throw new RangeError("Read_MDT_Var: пересечение "+a.strName+"/"+b.strName);
    return arr;
}
function mdtReadBytes(a,strName) {
    if(!Array.isArray(a)||a.length!==8||!Array.from(a).every(comByte))
        throw new RangeError("MDTRead."+strName+": требуется 8 байт");
    return a.slice();
}
function validateECUMDTRead(d,objPlans) {
    const x=d.MDTRead,plan=ECUMDTReadPlan(d,objPlans),nBase=Date.parse(d.capturedAt);
    const nIdentity=d.IdentityRead!==undefined?Date.parse(validateECUIdentityRead(d).objRaw.capturedAt):nBase;
    if(!x||typeof x!=="object"||Array.isArray(x)||x.version!==1||
        typeof x.startedAt!=="string"||typeof x.capturedAt!=="string"||
        ![nBase,nIdentity,Date.parse(x.startedAt),Date.parse(x.capturedAt)].every(Number.isFinite)||
        Date.parse(x.startedAt)<Math.max(nBase,nIdentity)||Date.parse(x.capturedAt)<Date.parse(x.startedAt))
        throw new RangeError("MDTRead: формат или время");
    const keys=new Set(["version","startedAt","capturedAt",...plan.map(r=>r.strName)]);
    for(const k of Object.keys(x))if(!keys.has(k))throw new RangeError("MDTRead: лишнее поле "+k);
    const objRaw={version:1,startedAt:x.startedAt,capturedAt:x.capturedAt};
    for(const r of plan)objRaw[r.strName]=mdtReadBytes(x[r.strName],r.strName);
    return {plan,objRaw};
}
function decodeECUMDTRead(d,objData) {
    const {plan,objRaw:x}=validateECUMDTRead(d);
    // JavaScript offset 0 corresponds to Delphi VarMDT[1].
    const VarMDT=Array(32).fill(null);
    for(const {strName,nPtr} of plan)x[strName].forEach((n,i)=>{VarMDT[nPtr*8+i]=n;});
    objData.VarMDT=VarMDT;objData.Fl_VarMDT=true;objData.bCapturedMDT=true;
    objData.mdtStartedAt=x.startedAt;objData.mdtCapturedAt=x.capturedAt;
    return objData;
}
function MDTVarFields(VarMDT) {
    if(!VarMDT)return [];
    if(!Array.isArray(VarMDT)||VarMDT.length!==32)throw new RangeError("VarMDT");
    return Array.from(VarMDT,(nValue,i)=>{
        if(nValue!==null&&!comByte(nValue))throw new RangeError("VarMDT["+ (i+1) +"]");
        return {strName:"VarMDT["+(i+1)+"]",nValue,strHex:nValue===null?null:nValue.toString(16).toUpperCase().padStart(2,"0")};
    });
}
async function readECUMDTCapture(objISO,d,fnContinue=()=>true,fnProgress=()=>{}) {
    const plan=ECUMDTReadPlan(d),check=()=>{if(!fnContinue())throw new Error("Read_MDT_Var отменено");};
    if(d.IdentityRead!==undefined)validateECUIdentityRead(d);
    if(d.MeasurementRead!==undefined)validateECUMeasurementRead(d);
    if(d.CANRead!==undefined)validateECUCANRead(d);
    if(d.VDCRead!==undefined)validateECUVDCRead(d);
    if(d.SensorRead!==undefined)validateECUSensorRead(d);
    if(d.SensorHistory!==undefined)validateECUSensorHistory(d);
    if(d.LampRead!==undefined)validateECULampRead(d);
    if(d.PcbRead!==undefined)validateECUPcbRead(d);
    if(d.CANRawRead!==undefined)validateECUCANRawRead(d,{arrMDTPlan:plan});
    if(d.FirmwareRead!==undefined)validateECUFirmwareRead(d,{arrMDTPlan:plan});
    check();
    const MDTRead={version:1,startedAt:new Date().toISOString()};
    let nDone=0;
    for(const {strName,nAddress} of plan){
        check();const a=Array.from(await objISO.readRAMBlock(nAddress,"MDTRead"));
        check();MDTRead[strName]=mdtReadBytes(a,strName);
        fnProgress(++nDone,plan.length);
    }
    check();MDTRead.capturedAt=new Date().toISOString();
    const result={...d,MDTRead};validateECUMDTRead(result);
    return result;
}
