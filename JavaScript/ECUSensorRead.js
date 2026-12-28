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
    parseLegacyHeader(d.ResetVector,d.Adress_Ident,d.ResetVectorAddress);
    parseLegacyEEPROMMap(d.EEPROMMap);
    const h=d.Adress_Ident,Wheel0_Speed=word16(h,63),W0_Gap_Value=word16(h,61);
    const arr=[
        {strName:"Wheel0_Speed",nAddress:Wheel0_Speed},
        {strName:"Wheel5_Speed",nAddress:Wheel0_Speed+8},
        ...[0,6,12,18].map((n,i)=>({strName:"W0_Gap_Value"+(i||""),nAddress:W0_Gap_Value+n}))
    ];
    const others=[
        ...(objPlans.arrIdentityPlan??(d.IdentityRead!==undefined?ECUIdentityReadPlan(d):[])),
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

// Bounded rolling window includes the current SensorRead frame.
const nSensorHistoryLimit=256;

function sensorReadMinTime(d) {
    const nBase=Date.parse(d.capturedAt);
    const nIdentity=d.IdentityRead!==undefined?Date.parse(validateECUIdentityRead(d).objRaw.capturedAt):nBase;
    return Math.max(nBase,nIdentity);
}
function validateSensorFrame(x,plan,nMinTime) {
    if(!x||typeof x!=="object"||Array.isArray(x)||x.version!==1||
        typeof x.startedAt!=="string"||typeof x.capturedAt!=="string"||
        ![nMinTime,Date.parse(x.startedAt),Date.parse(x.capturedAt)].every(Number.isFinite)||
        Date.parse(x.startedAt)<nMinTime||Date.parse(x.capturedAt)<Date.parse(x.startedAt))
        throw new RangeError("SensorRead: формат или время");
    const keys=new Set(["version","startedAt","capturedAt",...plan.map(r=>r.strName)]);
    for(const k of Object.keys(x))if(!keys.has(k))throw new RangeError("SensorRead: лишнее поле "+k);
    const objRaw={version:1,startedAt:x.startedAt,capturedAt:x.capturedAt};
    for(const r of plan)objRaw[r.strName]=sensorReadBytes(x[r.strName],r.strName);
    return objRaw;
}
function validateECUSensorRead(d,objPlans) {
    const plan=ECUSensorReadPlan(d,objPlans);
    return {plan,objRaw:validateSensorFrame(d.SensorRead,plan,sensorReadMinTime(d))};
}

// SensorHistory contains only preceding complete raw frames. The latest
// frame stays in the backward-compatible single-shot SensorRead record.
function validateECUSensorHistory(d,validated=validateECUSensorRead(d)) {
    const h=d.SensorHistory;
    if(!h||typeof h!=="object"||Array.isArray(h)||h.version!==1||
        !Array.isArray(h.arrFrames)||h.arrFrames.length>=nSensorHistoryLimit||
        !Number.isSafeInteger(h.nDropped)||h.nDropped<0||
        (h.nDropped>0&&h.arrFrames.length!==nSensorHistoryLimit-1)||
        Object.keys(h).some(k=>!["version","arrFrames","nDropped"].includes(k)))
        throw new RangeError("SensorHistory: формат или размер");
    let nMinTime=sensorReadMinTime(d);
    const arrFrames=Array.from(h.arrFrames,x=>{
        const frame=validateSensorFrame(x,validated.plan,nMinTime);
        nMinTime=Date.parse(frame.capturedAt);
        return frame;
    });
    if(Date.parse(validated.objRaw.startedAt)<nMinTime)throw new RangeError("SensorHistory: порядок времени");
    return {version:1,nDropped:h.nDropped,arrFrames};
}

function decodeSensorFrame(x,Tip_Block,nChannels) {
    const a=new Array(30);
    const copy=(nIndex,b,nStart,nCount)=>{for(let i=0;i<nCount;i++)a[nIndex+i-1]=b[nStart+i];};
    for(let i=0;i<4;i++)a[4+i]=word16(x.Wheel0_Speed,i*2)>>>7;
    for(let i=0;i<2;i++)a[20+i]=word16(x.Wheel5_Speed,i*2)>>>7;
    copy(1,x.W0_Gap_Value,0,4);
    if(Tip_Block>=8){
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
    return a.slice(0,nChannels*5);
}
function decodeECUSensorRead(d,objData) {
    const validated=validateECUSensorRead(d),x=validated.objRaw,nChannels=objData.objIdentification.NumCh_Block;
    const history=d.SensorHistory!==undefined?validateECUSensorHistory(d,validated):null;
    const arrHistory=history?history.arrFrames.map(frame=>decodeSensorFrame(frame,d.Tip_Block,nChannels)):[];
    objData.objSensOsc=decodeSensOsc({SenOscData:decodeSensorFrame(x,d.Tip_Block,nChannels),arrHistory},nChannels);
    // Preserve exact timestamps of the already validated retained frames for
    // local review only. The acquisition plan and snapshot format are unchanged.
    objData.arrSensorFrameCapturedAt=Object.freeze([...(history?history.arrFrames.map(f=>f.capturedAt):[]),x.capturedAt]);
    if(history){
        objData.bCapturedSensorHistory=true;
        objData.nSensorDropped=history.nDropped;
        objData.sensorHistoryStartedAt=history.arrFrames[0]?.startedAt??x.startedAt;
    }
    objData.bCapturedSensors=true;objData.sensorStartedAt=x.startedAt;objData.sensorCapturedAt=x.capturedAt;
    return objData;
}

async function readECUSensorCapture(objISO,d,fnContinue=()=>true,fnProgress=()=>{}) {
    const plan=ECUSensorReadPlan(d),check=()=>{if(!fnContinue())throw new Error("SenOscRead отменено");};
    if(d.IdentityRead!==undefined)validateECUIdentityRead(d);
    if(d.MeasurementRead!==undefined)validateECUMeasurementRead(d);
    if(d.CANRead!==undefined)validateECUCANRead(d);
    if(d.VDCRead!==undefined)validateECUVDCRead(d);
    if(d.LampRead!==undefined)validateECULampRead(d,{arrSensorPlan:plan});
    if(d.PcbRead!==undefined)validateECUPcbRead(d,{arrSensorPlan:plan});
    if(d.MDTRead!==undefined)validateECUMDTRead(d,{arrSensorPlan:plan});
    if(d.CANRawRead!==undefined)validateECUCANRawRead(d,{arrSensorPlan:plan});
    if(d.FirmwareRead!==undefined)validateECUFirmwareRead(d,{arrSensorPlan:plan});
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
    delete result.SensorHistory; // an explicit single-shot read starts no history
    validateECUSensorRead(result);
    return result;
}

// Capture one complete SenOscRead while retaining a bounded history. Never
// use the screen refresh queue as the source of preceding frames.
async function readECUSensorStreamCapture(objISO,d,fnContinue=()=>true,fnProgress=()=>{}) {
    const previous=d.SensorHistory!==undefined?validateECUSensorHistory(d):null;
    const result=await readECUSensorCapture(objISO,d,fnContinue,fnProgress);
    const arrFrames=previous?[...previous.arrFrames,validateECUSensorRead(d).objRaw]:[];
    const nDiscarded=Math.max(0,arrFrames.length-(nSensorHistoryLimit-1));
    result.SensorHistory={version:1,nDropped:(previous?.nDropped??0)+nDiscarded,
        arrFrames:arrFrames.slice(nDiscarded)};
    validateECUSensorHistory(result);
    return result;
}

// Target start-to-start period for a complete SenOscRead, not a UART rate.
// A minimum inter-batch pause still applies after a slow/overrunning cycle.
const arrSensorPeriods=Object.freeze([200,250,500,1000]);
const nSensorDefaultPeriod=250,nSensorMinGap=20;
function sensorCycleDelay(nTarget,nDuration) {
    if(!arrSensorPeriods.includes(nTarget)||!Number.isFinite(nDuration)||nDuration<0)
        throw new RangeError("Период опроса датчиков");
    return Math.max(nSensorMinGap,Math.ceil(nTarget-nDuration));
}

// Monotonic run-local metrics; the raw snapshot keeps its existing UTC
// timestamps. A pause, mode change or restart resets the rate baseline.
class TSensorCycleTiming {
    constructor(){this.Reset();}
    Reset(){
        this.nLastEnd=null;this.arrPeriods=[];this.nFrames=0;this.nOverruns=0;
        this.nDuration=null;this.nMaxDuration=null;this.nActualPeriod=null;this.nHz=null;this.nNextDelay=null;
    }
    Record(nStart,nEnd,nTarget){
        if(!Number.isFinite(nStart)||!Number.isFinite(nEnd)||nEnd<nStart)throw new RangeError("Время цикла датчиков");
        const nDuration=nEnd-nStart,nDelay=sensorCycleDelay(nTarget,nDuration);
        if(this.nLastEnd!==null&&nEnd>this.nLastEnd){
            this.arrPeriods.push(nEnd-this.nLastEnd);
            if(this.arrPeriods.length>8)this.arrPeriods.shift();
            this.nActualPeriod=this.arrPeriods.reduce((a,b)=>a+b,0)/this.arrPeriods.length;
            this.nHz=1000/this.nActualPeriod;
        }
        this.nLastEnd=nEnd;this.nFrames++;
        this.nDuration=nDuration;this.nMaxDuration=Math.max(this.nMaxDuration??0,nDuration);this.nNextDelay=nDelay;
        if(nDuration+nSensorMinGap>nTarget)this.nOverruns++;
        return nDelay;
    }
    View(){
        return {nFrames:this.nFrames,nDuration:this.nDuration,nMaxDuration:this.nMaxDuration,
            nActualPeriod:this.nActualPeriod,nHz:this.nHz,nOverruns:this.nOverruns,nNextDelay:this.nNextDelay};
    }
}
