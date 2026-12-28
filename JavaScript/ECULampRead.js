"use strict";

// Runtime-only records of TFormISO.LampOscRead. Identity/CRC are kept
// in the independent IdentityRead section, not reclassified as lamp data.
const objFixedLampAddresses=Object.freeze({AdrStop:2,AdrLamp:1,AdrDSC_Flags:3});
const nLampReadCount=Object.keys(objFixedLampAddresses).length;
function ECULampReadPlan(d,objPlans={}) {
    if(!isFullDiagnosticSnapshot(d))throw new RangeError("LampOscRead: требуется полный снимок");
    if(d.version===3&&supportsFixedDiagnostic(d.Tip_Block))
        return Object.entries(objFixedLampAddresses).map(([strName,nAddress])=>({strName,nAddress}));
    if(d.version!==4||d.Tip_Block!==6)throw new RangeError("LampOscRead: профиль снимка");
    parseLegacyHeader(d.ResetVector,d.Adress_Ident,d.ResetVectorAddress);parseLegacyEEPROMMap(d.EEPROMMap);
    const h=d.Adress_Ident;
    const arr=Object.entries({AdrStop:word16(h,51),AdrLamp:word16(h,43),AdrDSC_Flags:word16(h,113)})
        .map(([strName,nAddress])=>({strName,nAddress}));
    const others=[
        ...(objPlans.arrIdentityPlan??(d.IdentityRead!==undefined?ECUIdentityReadPlan(d):[])),
        ...(objPlans.arrMeasurementPlan??(d.MeasurementRead!==undefined?ECUMeasurementReadPlan(d):[])),
        ...(objPlans.arrCANPlan??(d.CANRead!==undefined?ECUCANReadPlan(d):[])),
        ...(objPlans.arrVDCPlan??(d.VDCRead!==undefined?ECUVDCReadPlan(d):[])),
        ...(objPlans.arrSensorPlan??(d.SensorRead!==undefined?ECUSensorReadPlan(d):[]))
    ];
    for(const {strName,nAddress} of [...arr,...others])
        if(nAddress<0x80||nAddress+8>nLegacyROMMin)throw new RangeError("LampOscRead: границы RAM — "+strName);
    const overlap=(a,b)=>a.nAddress<b.nAddress+8&&b.nAddress<a.nAddress+8;
    for(let i=0;i<arr.length;i++){
        for(let j=i+1;j<arr.length;j++)if(overlap(arr[i],arr[j]))
            throw new RangeError("LampOscRead: пересечение "+arr[i].strName+"/"+arr[j].strName);
        for(const b of others){
            const a=arr[i];
            // LampOscRead explicitly reuses these two exact measurement windows.
            // Other collisions are not a supported legacy memory map.
            if((a.strName==="AdrStop"||a.strName==="AdrLamp")&&a.strName===b.strName&&a.nAddress===b.nAddress)continue;
            if(overlap(a,b))throw new RangeError("LampOscRead: пересечение "+a.strName+"/"+b.strName);
        }
    }
    return arr;
}
function lampReadBytes(a,strName) {
    if(!Array.isArray(a)||a.length!==8||!Array.from(a).every(comByte))
        throw new RangeError("LampRead."+strName+": требуется 8 байт");
    return a.slice();
}
function validateECULampRead(d,objPlans) {
    const x=d.LampRead,plan=ECULampReadPlan(d,objPlans),nBase=Date.parse(d.capturedAt);
    const nIdentity=d.IdentityRead!==undefined?Date.parse(validateECUIdentityRead(d).objRaw.capturedAt):nBase;
    if(!x||typeof x!=="object"||Array.isArray(x)||x.version!==1||
        typeof x.startedAt!=="string"||typeof x.capturedAt!=="string"||
        ![nBase,nIdentity,Date.parse(x.startedAt),Date.parse(x.capturedAt)].every(Number.isFinite)||
        Date.parse(x.startedAt)<Math.max(nBase,nIdentity)||Date.parse(x.capturedAt)<Date.parse(x.startedAt))
        throw new RangeError("LampRead: формат или время");
    const keys=new Set(["version","startedAt","capturedAt",...plan.map(r=>r.strName)]);
    for(const k of Object.keys(x))if(!keys.has(k))throw new RangeError("LampRead: лишнее поле "+k);
    const objRaw={version:1,startedAt:x.startedAt,capturedAt:x.capturedAt};
    for(const r of plan)objRaw[r.strName]=lampReadBytes(x[r.strName],r.strName);
    return {plan,objRaw};
}
function decodeECULampRead(d,objData) {
    const {objRaw:x}=validateECULampRead(d);
    // Two independent raw samples may contain the same fields. Select the
    // newest timestamp as a whole for the lamp/stop pair, not individual bytes.
    const bLampNewest=d.MeasurementRead===undefined||Date.parse(x.capturedAt)>=Date.parse(d.MeasurementRead.capturedAt);
    if(bLampNewest){
        objData.objMeasurements={...objData.objMeasurements,...decodeMeasurements({AdrStop:x.AdrStop},d.Tip_Block)};
        objData.objLampOsc=decodeLampOsc({BufLampOsc:x.AdrLamp},d.Tip_Block);
        objData.lampValuesCapturedAt=x.capturedAt;
    }else objData.lampValuesCapturedAt=d.MeasurementRead.capturedAt;
    // DSC_Flags5 from this source is separate from the CAN_VAR4 capture.
    const objDSCFlags={};
    x.AdrDSC_Flags.forEach((v,i)=>objDSCFlags["DSC_Flags"+(i+1)]=v);
    objData.objDSCFlags=objDSCFlags;
    objData.objSensors={AGS:{bPresent:false,bConfig:false},SAS:{bPresent:false,bConfig:false},
        ...objData.objSensors,DSC_Flags6:objDSCFlags.DSC_Flags6};
    objData.bCapturedLamp=true;objData.lampStartedAt=x.startedAt;objData.lampCapturedAt=x.capturedAt;
    return objData;
}
// Named bits are exactly those documented in LampOscRead source comments.
// Undocumented positions, especially bytes 7/8, remain raw only.
const arrDSCFlagNames=[
    ["RetarderActive","DYC_Active","ROP_Active","DYC_BrakeActive","ROP_BrakeActive","DYC_EngineActive","ROP_EngineActive","ABS_Active"],
    ["DSC_Emul_Fl","DSC_Disable","VDC_Lamp_MC1","DYC_Front_Break","ROP_Front_Break","ABS_TAI_Flag_FL","ABS_TAI_Flag_FR","ABS_Front_Active"],
    ["ABS_Fail_MC2","VDC_Lamp_MC2","Trailer_Break","DYC_Rear_Break","ROP_Rear_Break","ASR_Brake_Active","ASR_EngineActive","ABS_Rear_Active"],
    ["Truck_VDC_Active","Control_Active","EBL_Active","XBR_System_Active","HillHolder_Active","HaltBrake_Active","Emergency_Brake","Brake_Asist_Active"],
    ["Torque_Lim","Torque_Drag","Retarder_Brake","Retarder_Off","EngineLim_Request","EngineDrag_Request",null,"EngineTrailer_Request"],
    ["SAS_Ok","AGS_Ok","SAS_Calibr_Cmpl","AGS_Calibr_Cmpl","Model_Instal","VDC_Instal_Cmpl","DSC_Break_Abort","Fatal_Failure"],
    [],[]
];
function DSCFlagFields(objDSCFlags) {
    if(!objDSCFlags)return [];
    return arrDSCFlagNames.map((names,i)=>{
        const strName="DSC_Flags"+(i+1),nValue=objDSCFlags[strName];
        if(!comByte(nValue))throw new RangeError(strName);
        return {strName,nValue,strHex:nValue.toString(16).toUpperCase().padStart(2,"0"),
            arrBits:names.flatMap((strBit,nBit)=>strBit?[{strBit,nBit,bSet:Boolean(nValue&(1<<nBit))}]:[])};
    });
}
async function readECULampCapture(objISO,d,fnContinue=()=>true,fnProgress=()=>{}) {
    const plan=ECULampReadPlan(d),check=()=>{if(!fnContinue())throw new Error("LampOscRead отменено");};
    if(d.IdentityRead!==undefined)validateECUIdentityRead(d);
    if(d.MeasurementRead!==undefined)validateECUMeasurementRead(d);
    if(d.CANRead!==undefined)validateECUCANRead(d);
    if(d.VDCRead!==undefined)validateECUVDCRead(d);
    if(d.SensorRead!==undefined)validateECUSensorRead(d);
    if(d.SensorHistory!==undefined)validateECUSensorHistory(d);
    if(d.PcbRead!==undefined)validateECUPcbRead(d,{arrLampPlan:plan});
    if(d.MDTRead!==undefined)validateECUMDTRead(d,{arrLampPlan:plan});
    if(d.CANRawRead!==undefined)validateECUCANRawRead(d,{arrLampPlan:plan});
    if(d.FirmwareRead!==undefined)validateECUFirmwareRead(d,{arrLampPlan:plan});
    check();
    const LampRead={version:1,startedAt:new Date().toISOString()};
    let nDone=0;
    for(const {strName,nAddress} of plan){
        check();
        const a=Array.from(await objISO.readRAMBlock(nAddress,"LampRead"));
        check();LampRead[strName]=lampReadBytes(a,strName);
        fnProgress(++nDone,plan.length);
    }
    check();LampRead.capturedAt=new Date().toISOString();
    const result={...d,LampRead};
    validateECULampRead(result);
    return result;
}
