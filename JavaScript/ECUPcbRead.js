"use strict";

// TFormISO.Read_PcbTest reads values already stored in RAM. It does not
// run a PCB test, switch lamps, change actuator state, or judge pass/fail.
const objFixedPcbAddresses=Object.freeze({AdrPcb_Test_1:6,AdrRunaway_0:8});
function pcbReadCount(nTip) {
    if(supportsFixedDiagnostic(nTip))return 2;
    if(nTip===6)return 3;
    throw new RangeError("Read_PcbTest: профиль снимка");
}
function ECUPcbReadPlan(d,objPlans={}) {
    if(!isFullDiagnosticSnapshot(d))throw new RangeError("Read_PcbTest: требуется полный снимок");
    if(d.version===3&&supportsFixedDiagnostic(d.Tip_Block))
        return Object.entries(objFixedPcbAddresses).map(([strName,nAddress])=>({strName,nAddress}));
    if(d.version!==4||d.Tip_Block!==6)throw new RangeError("Read_PcbTest: профиль снимка");
    parseLegacyHeader(d.ResetVector,d.Adress_Ident,d.ResetVectorAddress);parseLegacyEEPROMMap(d.EEPROMMap);
    const h=d.Adress_Ident,W0_Gap_Value=word16(h,61),AdrPcb_Test_1=word16(h,115);
    for(const [strName,nAddress] of Object.entries({W0_Gap_Value,AdrPcb_Test_1}))
        if(nAddress<0x80||nAddress>=nLegacyROMMin)throw new RangeError("Read_PcbTest: неверный указатель "+strName);
    const arr=[
        {strName:"AdrPcb_Test_1",nAddress:AdrPcb_Test_1},
        {strName:"WL_Off_Val",nAddress:W0_Gap_Value-74},
        {strName:"LASR_On_Val",nAddress:W0_Gap_Value-66}
    ];
    const others=[
        ...(objPlans.arrIdentityPlan??(d.IdentityRead!==undefined?ECUIdentityReadPlan(d):[])),
        ...(objPlans.arrMeasurementPlan??(d.MeasurementRead!==undefined?ECUMeasurementReadPlan(d):[])),
        ...(objPlans.arrCANPlan??(d.CANRead!==undefined?ECUCANReadPlan(d):[])),
        ...(objPlans.arrVDCPlan??(d.VDCRead!==undefined?ECUVDCReadPlan(d):[])),
        ...(objPlans.arrSensorPlan??(d.SensorRead!==undefined?ECUSensorReadPlan(d):[])),
        ...(objPlans.arrLampPlan??(d.LampRead!==undefined?ECULampReadPlan(d):[]))
    ];
    for(const {strName,nAddress} of [...arr,...others])
        if(nAddress<0x80||nAddress+8>nLegacyROMMin)throw new RangeError("Read_PcbTest: границы RAM — "+strName);
    const overlap=(a,b)=>a.nAddress<b.nAddress+8&&b.nAddress<a.nAddress+8;
    for(let i=0;i<arr.length;i++){
        for(let j=i+1;j<arr.length;j++)if(overlap(arr[i],arr[j]))
            throw new RangeError("Read_PcbTest: пересечение "+arr[i].strName+"/"+arr[j].strName);
        for(const b of others)if(overlap(arr[i],b))
            throw new RangeError("Read_PcbTest: пересечение "+arr[i].strName+"/"+b.strName);
    }
    return arr;
}
function pcbReadBytes(a,strName) {
    if(!Array.isArray(a)||a.length!==8||!Array.from(a).every(comByte))
        throw new RangeError("PcbRead."+strName+": требуется 8 байт");
    return a.slice();
}
function validateECUPcbRead(d,objPlans) {
    const x=d.PcbRead,plan=ECUPcbReadPlan(d,objPlans),nBase=Date.parse(d.capturedAt);
    const nIdentity=d.IdentityRead!==undefined?Date.parse(validateECUIdentityRead(d).objRaw.capturedAt):nBase;
    if(!x||typeof x!=="object"||Array.isArray(x)||x.version!==1||
        typeof x.startedAt!=="string"||typeof x.capturedAt!=="string"||
        ![nBase,nIdentity,Date.parse(x.startedAt),Date.parse(x.capturedAt)].every(Number.isFinite)||
        Date.parse(x.startedAt)<Math.max(nBase,nIdentity)||Date.parse(x.capturedAt)<Date.parse(x.startedAt))
        throw new RangeError("PcbRead: формат или время");
    const keys=new Set(["version","startedAt","capturedAt",...plan.map(r=>r.strName)]);
    for(const k of Object.keys(x))if(!keys.has(k))throw new RangeError("PcbRead: лишнее поле "+k);
    const objRaw={version:1,startedAt:x.startedAt,capturedAt:x.capturedAt};
    for(const r of plan)objRaw[r.strName]=pcbReadBytes(x[r.strName],r.strName);
    return {plan,objRaw};
}

function decodeECUPcbRead(d,objData) {
    const {objRaw:x}=validateECUPcbRead(d),objPcbTest={};
    x.AdrPcb_Test_1.forEach((v,i)=>objPcbTest["Pcb_Test_"+(i+1)]=v);
    if(d.Tip_Block>=8){
        // Byte 8 of a new, independent reply; never replace RunawayLoad.
        objPcbTest.Pcb_Test_9=x.AdrRunaway_0[7];
    }else{
        const a=x.WL_Off_Val,b=x.LASR_On_Val;
        Object.assign(objPcbTest,{WL_Off_Val:a[0],WL_On_Val:a[1],
            DBR_On_Val:a[5],DBR_Off_Val:a[6],LASR_On_Val:b[0],LASR_Off_Val:b[1]});
    }
    objData.objPcbTest=objPcbTest;
    // Original completion flag means successful read, not successful test.
    objData.Pcb_Test_Read_Cmpl=true;
    objData.bCapturedPcb=true;objData.pcbStartedAt=x.startedAt;objData.pcbCapturedAt=x.capturedAt;
    return objData;
}
function PcbTestFields(objPcbTest) {
    if(!objPcbTest)return [];
    return Object.entries(objPcbTest).map(([strName,nValue])=>{
        if(!comByte(nValue))throw new RangeError(strName);
        return {strName,nValue,strHex:nValue.toString(16).toUpperCase().padStart(2,"0")};
    });
}
async function readECUPcbCapture(objISO,d,fnContinue=()=>true,fnProgress=()=>{}) {
    const plan=ECUPcbReadPlan(d),check=()=>{if(!fnContinue())throw new Error("Read_PcbTest отменено");};
    if(d.IdentityRead!==undefined)validateECUIdentityRead(d);
    if(d.MeasurementRead!==undefined)validateECUMeasurementRead(d);
    if(d.CANRead!==undefined)validateECUCANRead(d);
    if(d.VDCRead!==undefined)validateECUVDCRead(d);
    if(d.SensorRead!==undefined)validateECUSensorRead(d);
    if(d.SensorHistory!==undefined)validateECUSensorHistory(d);
    if(d.LampRead!==undefined)validateECULampRead(d);
    if(d.MDTRead!==undefined)validateECUMDTRead(d,{arrPcbPlan:plan});
    if(d.CANRawRead!==undefined)validateECUCANRawRead(d,{arrPcbPlan:plan});
    if(d.FirmwareRead!==undefined)validateECUFirmwareRead(d,{arrPcbPlan:plan});
    check();
    const PcbRead={version:1,startedAt:new Date().toISOString()};
    let nDone=0;
    for(const {strName,nAddress} of plan){
        check();
        const a=Array.from(await objISO.readRAMBlock(nAddress,"PcbRead"));
        check();PcbRead[strName]=pcbReadBytes(a,strName);
        fnProgress(++nDone,plan.length);
    }
    check();PcbRead.capturedAt=new Date().toISOString();
    const result={...d,PcbRead};
    validateECUPcbRead(result);
    return result;
}
