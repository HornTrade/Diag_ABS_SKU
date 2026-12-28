"use strict";

// TFormISO.CANRead (not ReadCANVAR): the old controller's stored CAN/ADC/test
// buffers. No CAN frame transmission, test initiation or new wire commands.
const nCANRawReadCount=8;
function ECUCANRawReadPlan(d,objPlans={}) {
    if(!isFullDiagnosticSnapshot(d)||d.version!==4||d.Tip_Block!==6)
        throw new RangeError("CANRead (буферы): только полный снимок Tip_Block=6 / CPU21");
    parseLegacyHeader(d.ResetVector,d.Adress_Ident,d.ResetVectorAddress);parseLegacyEEPROMMap(d.EEPROMMap);
    const h=d.Adress_Ident,CANAddress=word16(h,59),ADCDataBuffer=word16(h,65),GndD_On_Val=word16(h,67);
    for(const [strName,nAddress] of Object.entries({CANAddress,ADCDataBuffer,GndD_On_Val}))
        if(!Number.isInteger(nAddress)||nAddress<0x80||nAddress>=nLegacyROMMin)
            throw new RangeError("CANRead: неверный указатель "+strName);
    const arr=[
        {strName:"CANData_0",nAddress:CANAddress+4},
        ...[0,1,2].map(i=>({strName:"ADCData_"+i,nAddress:ADCDataBuffer+i*8})),
        ...[0,1,2,3].map(i=>({strName:"TestData_"+i,nAddress:GndD_On_Val+i*8}))
    ];
    const others=[
        ...(objPlans.arrIdentityPlan??(d.IdentityRead!==undefined?ECUIdentityReadPlan(d):[])),
        ...(objPlans.arrMeasurementPlan??(d.MeasurementRead!==undefined?ECUMeasurementReadPlan(d):[])),
        ...(objPlans.arrCANPlan??(d.CANRead!==undefined?ECUCANReadPlan(d):[])),
        ...(objPlans.arrVDCPlan??(d.VDCRead!==undefined?ECUVDCReadPlan(d):[])),
        ...(objPlans.arrSensorPlan??(d.SensorRead!==undefined?ECUSensorReadPlan(d):[])),
        ...(objPlans.arrLampPlan??(d.LampRead!==undefined?ECULampReadPlan(d):[])),
        ...(objPlans.arrPcbPlan??(d.PcbRead!==undefined?ECUPcbReadPlan(d):[])),
        ...(objPlans.arrMDTPlan??(d.MDTRead!==undefined?ECUMDTReadPlan(d):[]))
    ];
    for(const {strName,nAddress} of [...arr,...others])
        if(!Number.isInteger(nAddress)||nAddress<0x80||nAddress+8>nLegacyROMMin)
            throw new RangeError("CANRead: границы RAM — "+strName);
    const overlap=(a,b)=>a.nAddress<b.nAddress+8&&b.nAddress<a.nAddress+8;
    for(let i=0;i<arr.length;i++){
        for(let j=i+1;j<arr.length;j++)if(overlap(arr[i],arr[j]))
            throw new RangeError("CANRead: пересечение "+arr[i].strName+"/"+arr[j].strName);
        for(const b of others)if(overlap(arr[i],b))
            throw new RangeError("CANRead: пересечение "+arr[i].strName+"/"+b.strName);
    }
    return arr;
}
function canRawReadAvailable(d) {
    try{ECUCANRawReadPlan(d);return true;}catch(_){return false;}
}
function canRawReadBytes(a,strName) {
    if(!Array.isArray(a)||a.length!==8||!Array.from(a).every(comByte))
        throw new RangeError("CANRawRead."+strName+": требуется 8 байт");
    return a.slice();
}
function validateECUCANRawRead(d,objPlans) {
    const x=d.CANRawRead,plan=ECUCANRawReadPlan(d,objPlans),nBase=Date.parse(d.capturedAt);
    const nIdentity=d.IdentityRead!==undefined?Date.parse(validateECUIdentityRead(d).objRaw.capturedAt):nBase;
    if(!x||typeof x!=="object"||Array.isArray(x)||x.version!==1||
        typeof x.startedAt!=="string"||typeof x.capturedAt!=="string"||
        ![nBase,nIdentity,Date.parse(x.startedAt),Date.parse(x.capturedAt)].every(Number.isFinite)||
        Date.parse(x.startedAt)<Math.max(nBase,nIdentity)||Date.parse(x.capturedAt)<Date.parse(x.startedAt))
        throw new RangeError("CANRawRead: формат или время");
    const keys=new Set(["version","startedAt","capturedAt",...plan.map(r=>r.strName)]);
    for(const k of Object.keys(x))if(!keys.has(k))throw new RangeError("CANRawRead: лишнее поле "+k);
    const objRaw={version:1,startedAt:x.startedAt,capturedAt:x.capturedAt};
    for(const r of plan)objRaw[r.strName]=canRawReadBytes(x[r.strName],r.strName);
    return {plan,objRaw};
}
function decodeECUCANRawRead(d,objData) {
    const {objRaw:x}=validateECUCANRawRead(d);
    // Pascal arrays: CANData[1..12], ADCData[1..24], TestData[1..48].
    // Link_ProcBufIn[0] is outside the CANData range and isn't a payload byte.
    objData.CANData=[...x.CANData_0,...Array(4).fill(null)];
    objData.ADCData=[...x.ADCData_0,...x.ADCData_1,...x.ADCData_2];
    objData.TestData=[...x.TestData_0,...x.TestData_1,...x.TestData_2,...x.TestData_3,...Array(16).fill(null)];
    objData.bCapturedCANRaw=true;
    objData.canRawStartedAt=x.startedAt;objData.canRawCapturedAt=x.capturedAt;
    return objData;
}
function CANRawFields(objData) {
    if(!objData.bCapturedCANRaw)return [];
    return [["CANData",12],["ADCData",24],["TestData",48]].map(([strName,nLength])=>{
        const a=objData[strName];
        if(!Array.isArray(a)||a.length!==nLength)throw new RangeError(strName);
        return {strName,arrValues:Array.from(a,(nValue,i)=>{
            if(nValue!==null&&!comByte(nValue))throw new RangeError(strName+"["+(i+1)+"]");
            return {strName:strName+"["+(i+1)+"]",nValue,strHex:nValue===null?null:nValue.toString(16).toUpperCase().padStart(2,"0")};
        })};
    });
}
async function readECUCANRawCapture(objISO,d,fnContinue=()=>true,fnProgress=()=>{}) {
    const plan=ECUCANRawReadPlan(d),check=()=>{if(!fnContinue())throw new Error("CANRead отменено");};
    if(d.IdentityRead!==undefined)validateECUIdentityRead(d);
    if(d.MeasurementRead!==undefined)validateECUMeasurementRead(d);
    if(d.CANRead!==undefined)validateECUCANRead(d);
    if(d.VDCRead!==undefined)validateECUVDCRead(d);
    if(d.SensorRead!==undefined)validateECUSensorRead(d);
    if(d.SensorHistory!==undefined)validateECUSensorHistory(d);
    if(d.LampRead!==undefined)validateECULampRead(d);
    if(d.PcbRead!==undefined)validateECUPcbRead(d);
    if(d.MDTRead!==undefined)validateECUMDTRead(d);
    if(d.FirmwareRead!==undefined)validateECUFirmwareRead(d,{arrCANRawPlan:plan});
    check();
    const CANRawRead={version:1,startedAt:new Date().toISOString()};
    let nDone=0;
    for(const {strName,nAddress} of plan){
        check();const a=Array.from(await objISO.readRAMBlock(nAddress,"CANRawRead"));
        check();CANRawRead[strName]=canRawReadBytes(a,strName);
        fnProgress(++nDone,plan.length);
    }
    check();CANRawRead.capturedAt=new Date().toISOString();
    const result={...d,CANRawRead};validateECUCANRawRead(result);
    return result;
}
