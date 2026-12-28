"use strict";

// The remaining ReadVDCTestVAR records from Delphi. Blocks 2/3/8 are
// deliberately left in MeasurementRead. Test_VAR7 is read freshly here,
// not copied from the earlier identification capture.
const objFixedVDCAddresses=Object.freeze({
    VDCTestVAR1:20,VDCTestVAR4:23,Test_VAR5:24,Test_VAR6:25,Test_VAR7:26,Test_VAR9:28
});
const nVDCReadCount=Object.keys(objFixedVDCAddresses).length;

function ECUVDCReadPlan(d,objPlans={}) {
    if(!isFullDiagnosticSnapshot(d))throw new RangeError("VDC: требуется полный снимок");
    if(d.version===3&&supportsFixedDiagnostic(d.Tip_Block))
        return Object.entries(objFixedVDCAddresses).map(([strName,nAddress])=>({strName,nAddress}));
    if(d.version!==4||d.Tip_Block!==6)throw new RangeError("VDC: профиль снимка");
    parseLegacyHeader(d.ResetVector,d.Adress_Ident,d.ResetVectorAddress);
    parseLegacyEEPROMMap(d.EEPROMMap);
    const h=d.Adress_Ident,VDCTestVAR_Adr=word16(h,93),Test_VAR5_Adr=word16(h,103);
    for(const [strName,nAddress] of Object.entries({VDCTestVAR_Adr,Test_VAR5_Adr}))
        if(nAddress<0x80||nAddress>=nLegacyROMMin)throw new RangeError("VDC: неверный указатель "+strName);
    const arr=[
        {strName:"VDCTestVAR1",nAddress:VDCTestVAR_Adr},
        {strName:"VDCTestVAR4",nAddress:VDCTestVAR_Adr+24},
        {strName:"Test_VAR5",nAddress:Test_VAR5_Adr},
        {strName:"Test_VAR6",nAddress:Test_VAR5_Adr+8},
        {strName:"Test_VAR7",nAddress:Test_VAR5_Adr+16},
        {strName:"Test_VAR9",nAddress:Test_VAR5_Adr+32}
    ];
    const identity=objPlans.arrIdentityPlan??(d.IdentityRead!==undefined?ECUIdentityReadPlan(d):[]);
    const measurements=objPlans.arrMeasurementPlan??(d.MeasurementRead!==undefined?ECUMeasurementReadPlan(d):[]);
    const can=objPlans.arrCANPlan??(d.CANRead!==undefined?ECUCANReadPlan(d):[]);
    const windows=[...arr.map(r=>({...r,strGroup:"VDC"})),...identity.map(r=>({...r,strGroup:"Identity"})),
        ...measurements.map(r=>({...r,strGroup:"AGS/EBS"})),...can.map(r=>({...r,strGroup:"CAN"}))];
    for(const {strName,nAddress} of windows)
        if(nAddress<0x80||nAddress+8>nLegacyROMMin)throw new RangeError("VDC: допустимый диапазон RAM — "+strName);
    for(let i=0;i<windows.length;i++)for(let j=i+1;j<windows.length;j++){
        const a=windows[i],b=windows[j];
        // Source explicitly reuses precisely this record in ReadFPROT/identity
        // and ReadVDCTestVAR. It is allowed only as an exact shared window.
        if(a.strGroup==="VDC"&&b.strGroup==="Identity"&&a.strName==="Test_VAR7"&&b.strName==="Test_VAR7"&&a.nAddress===b.nAddress)continue;
        if(a.nAddress<b.nAddress+8&&b.nAddress<a.nAddress+8)
            throw new RangeError("VDC: пересечение "+a.strName+"/"+b.strName);
    }
    return arr;
}

function vdcReadBytes(a,strName) {
    if(!Array.isArray(a)||a.length!==8||!Array.from(a).every(comByte))
        throw new RangeError("VDCRead."+strName+": требуется 8 байт");
    return a.slice();
}

function validateECUVDCRead(d,objPlans) {
    const x=d.VDCRead,plan=ECUVDCReadPlan(d,objPlans),nBase=Date.parse(d.capturedAt);
    const nIdentity=d.IdentityRead!==undefined?Date.parse(validateECUIdentityRead(d).objRaw.capturedAt):nBase;
    if(!x||typeof x!=="object"||Array.isArray(x)||x.version!==1||
        typeof x.startedAt!=="string"||typeof x.capturedAt!=="string"||
        ![nBase,nIdentity,Date.parse(x.startedAt),Date.parse(x.capturedAt)].every(Number.isFinite)||
        Date.parse(x.startedAt)<Math.max(nBase,nIdentity)||Date.parse(x.capturedAt)<Date.parse(x.startedAt))
        throw new RangeError("VDCRead: формат или время");
    const keys=new Set(["version","startedAt","capturedAt",...plan.map(r=>r.strName)]);
    for(const k of Object.keys(x))if(!keys.has(k))throw new RangeError("VDCRead: лишнее поле "+k);
    const objRaw={version:1,startedAt:x.startedAt,capturedAt:x.capturedAt};
    for(const r of plan)objRaw[r.strName]=vdcReadBytes(x[r.strName],r.strName);
    return {plan,objRaw};
}

function decodeECUVDCRead(d,objData) {
    const {objRaw:x}=validateECUVDCRead(d);
    objData.objMeasurements={...objData.objMeasurements,...decodeMeasurements(x,d.Tip_Block)};
    // Test_VAR9 is runtime only; do not synthesize a sensor firmware/config
    // record or make a live connection claim from the earlier active errors.
    const [AGS_Err_Hi,AGS_Err_Lo,AGS_CFG1_B0,SAS_Err_Hi,SAS_Err_Lo,AGS_STM_TEMP,AGS_IAM_TEMP]=x.Test_VAR9;
    objData.objSensors={AGS:{bPresent:false,bConfig:false},SAS:{bPresent:false,bConfig:false},
        ...objData.objSensors,objRuntime:{AGS_Err_Hi,AGS_Err_Lo,AGS_CFG1_B0,SAS_Err_Hi,SAS_Err_Lo,AGS_STM_TEMP,AGS_IAM_TEMP}};
    objData.bCapturedVDC=true;objData.vdcStartedAt=x.startedAt;objData.vdcCapturedAt=x.capturedAt;
    return objData;
}

async function readECUVDCCapture(objISO,d,fnContinue=()=>true,fnProgress=()=>{}) {
    const plan=ECUVDCReadPlan(d),check=()=>{if(!fnContinue())throw new Error("Чтение VDC отменено");};
    if(d.IdentityRead!==undefined)validateECUIdentityRead(d);
    if(d.MeasurementRead!==undefined)validateECUMeasurementRead(d);
    if(d.CANRead!==undefined)validateECUCANRead(d);
    if(d.SensorRead!==undefined)validateECUSensorRead(d,{arrVDCPlan:plan});
    if(d.LampRead!==undefined)validateECULampRead(d,{arrVDCPlan:plan});
    if(d.PcbRead!==undefined)validateECUPcbRead(d,{arrVDCPlan:plan});
    if(d.MDTRead!==undefined)validateECUMDTRead(d,{arrVDCPlan:plan});
    if(d.CANRawRead!==undefined)validateECUCANRawRead(d,{arrVDCPlan:plan});
    if(d.FirmwareRead!==undefined)validateECUFirmwareRead(d,{arrVDCPlan:plan});
    check();
    const VDCRead={version:1,startedAt:new Date().toISOString()};
    let nDone=0;
    for(const {strName,nAddress} of plan){
        check();
        // The optional source is local simulator metadata only; it is not a
        // wire byte. It distinguishes the two stored Test_VAR7 responses.
        const a=Array.from(await objISO.readRAMBlock(nAddress,"VDCRead"));
        check();
        VDCRead[strName]=vdcReadBytes(a,strName);
        fnProgress(++nDone,plan.length);
    }
    check();
    VDCRead.capturedAt=new Date().toISOString();
    const result={...d,VDCRead};
    validateECUVDCRead(result);
    return result;
}
