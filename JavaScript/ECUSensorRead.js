"use strict";

// TFormISO.SenOscRead: raw RAM replies, in Delphi request order.
// The legacy amplitude / pass-test / runout records have a six-byte stride
// even though each RAM reply contains eight bytes. Only the first six are used.
const objFixedSensorAddresses=Object.freeze({Wheel0_Speed:29,W0_Gap_Value:30,W0_Gap_Value1:31,Wheel5_Speed:51,Wheel5_Speed1:52});

function ECUSensorReadPlan(d,objPlans={}) {
    if(!isFullDiagnosticSnapshot(d))throw new RangeError("SenOscRead: требуется полный снимок");
    if(d.version===3&&supportsFixedDiagnostic(d.Tip_Block))
        return Object.entries(objFixedSensorAddresses).map(([strName,nAddress])=>({strName,nAddress}));
    if(d.version!==4||d.Tip_Block!==6)throw new RangeError("SenOscRead: профиль снимка");
    parseLegacyHeader(d.ResetVector,d.Adress_Ident);
    parseLegacyEEPROMMap(d.EEPROMMap);
    const h=d.Adress_Ident,Wheel0_Speed=word16(h,63),W0_Gap_Value=word16(h,61);
    const arr=[
        {strName:"Wheel0_Speed",nAddress:Wheel0_Speed},
        {strName:"Wheel5_Speed",nAddress:Wheel0_Speed+8},
        ...[0,6,12,18].map((n,i)=>({strName:"W0_Gap_Value"+(i||""),nAddress:W0_Gap_Value+n}))
    ];
    const others=[
        ...(d.IdentityRead!==undefined?ECUIdentityReadPlan(d):[]),
        ...(objPlans.arrMeasurementPlan??(d.MeasurementRead!==undefined?ECUMeasurementReadPlan(d):[])),
        ...(objPlans.arrCANPlan??(d.CANRead!==undefined?ECUCANReadPlan(d):[])),
        ...(objPlans.arrVDCPlan??(d.VDCRead!==undefined?ECUVDCReadPlan(d):[]))
    ];
    for(const {strName,nAddress} of [...arr,...others])
        if(nAddress<0x80||nAddress+8>nLegacyROMMin)throw new RangeError("SenOscRead: границы RAM — "+strName);
    const overlaps=(a,b)=>a.nAddress<b.nAddress+8&&b.nAddress<a.nAddress+8;
    for(let i=0;i<arr.length;i++){
        for(let j=i+1;j<arr.length;j++){
            // Exactly the three source-defined adjacent six-byte-stride windows.
            if(i>=2&&j===i+1)continue;
            if(overlaps(arr[i],arr[j]))throw new RangeError("SenOscRead: пересечение "+arr[i].strName+"/"+arr[j].strName);
        }
        for(const b of others)if(overlaps(arr[i],b))
            throw new RangeError("SenOscRead: пересечение "+arr[i].strName+"/"+b.strName);
    }
    return arr;
}

function sensorReadBytes(a,strName) {
    if(!Array.isArray(a)||a.length!==8||!Array.from(a).every(comByte))
        throw new RangeError("SensorRead."+strName+": требуется 8 байт");
    return a.slice();
}

function validateECUSensorRead(d,objPlans) {
    const x=d.SensorRead,plan=ECUSensorReadPlan(d,objPlans),nBase=Date.parse(d.capturedAt);
    const nIdentity=d.IdentityRead!==undefined?Date.parse(validateECUIdentityRead(d).objRaw.capturedAt):nBase;
    if(!x||typeof x!=="object"||Array.isArray(x)||x.version!==1||
        typeof x.startedAt!=="string"||typeof x.capturedAt!=="string"||
        ![nBase,nIdentity,Date.parse(x.startedAt),Date.parse(x.capturedAt)].every(Number.isFinite)||
        Date.parse(x.startedAt)<Math.max(nBase,nIdentity)||Date.parse(x.capturedAt)<Date.parse(x.startedAt))
        throw new RangeError("SensorRead: формат или время");
    const keys=new Set(["version","startedAt","capturedAt",...plan.map(r=>r.strName)]);
    for(const k of Object.keys(x))if(!keys.has(k))throw new RangeError("SensorRead: лишнее поле "+k);
    const objRaw={version:1,startedAt:x.startedAt,capturedAt:x.capturedAt};
    for(const r of plan)objRaw[r.strName]=sensorReadBytes(x[r.strName],r.strName);
    return {plan,objRaw};
}

function decodeECUSensorRead(d,objData) {
    const {objRaw:x}=validateECUSensorRead(d),a=new Array(30);
    const nChannels=objData.objIdentification.NumCh_Block;
    const copy=(nIndex,b,nStart,nCount)=>{for(let i=0;i<nCount;i++)a[nIndex+i-1]=b[nStart+i];};
    for(let i=0;i<4;i++)a[4+i]=word16(x.Wheel0_Speed,i*2)>>>7;
    for(let i=0;i<2;i++)a[20+i]=word16(x.Wheel5_Speed,i*2)>>>7;
    copy(1,x.W0_Gap_Value,0,4);
    if(d.Tip_Block>=8){
        copy(9,x.W0_Gap_Value,4,4);
        copy(17,x.W0_Gap_Value1,0,4);
        copy(13,x.W0_Gap_Value1,4,4);
        copy(23,x.Wheel5_Speed,4,2);
        copy(25,x.Wheel5_Speed1,0,6);
    }else{
        copy(23,x.W0_Gap_Value,4,2);
        copy(9,x.W0_Gap_Value1,0,4);copy(25,x.W0_Gap_Value1,4,2);
        copy(17,x.W0_Gap_Value2,0,4);copy(27,x.W0_Gap_Value2,4,2);
        copy(13,x.W0_Gap_Value3,0,4);copy(29,x.W0_Gap_Value3,4,2);
    }
    // A one-shot capture has no preceding samples. Four-channel ECU
    // configuration does not expose data for unconfigured wheels 5 and 6.
    objData.objSensOsc=decodeSensOsc({SenOscData:a.slice(0,nChannels*5),arrHistory:[]},nChannels);
    objData.bCapturedSensors=true;objData.sensorStartedAt=x.startedAt;objData.sensorCapturedAt=x.capturedAt;
    return objData;
}

async function readECUSensorCapture(objISO,d,fnContinue=()=>true,fnProgress=()=>{}) {
    const plan=ECUSensorReadPlan(d),check=()=>{if(!fnContinue())throw new Error("SenOscRead отменено");};
    if(d.IdentityRead!==undefined)validateECUIdentityRead(d);
    if(d.MeasurementRead!==undefined)validateECUMeasurementRead(d);
    if(d.CANRead!==undefined)validateECUCANRead(d);
    if(d.VDCRead!==undefined)validateECUVDCRead(d);
    check();
    const SensorRead={version:1,startedAt:new Date().toISOString()};
    let nDone=0;
    for(const {strName,nAddress} of plan){
        check();
        const a=Array.from(await objISO.readRAMBlock(nAddress,"SensorRead"));
        check();
        SensorRead[strName]=sensorReadBytes(a,strName);
        fnProgress(++nDone,plan.length);
    }
    check();
    SensorRead.capturedAt=new Date().toISOString();
    const result={...d,SensorRead};
    validateECUSensorRead(result);
    return result;
}
