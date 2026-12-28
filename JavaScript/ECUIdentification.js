"use strict";

// Read-only response plan from Delphi DefConfigLoad / RunawayLoad /
// ReadAllLamp (ECUID_Data), Test_VAR7 and ReadFPROT.
// Fixed new-controller addresses select registers, not byte-offset windows.
const objFixedIdentityAddresses=Object.freeze({
    RunawayLoad:8,ECUID_Dat0:4,ECUID_Dat8:5,Test_VAR7:26,CRC32_MC3:7
});

function identificationReadCount(nTip) {
    if(supportsFixedDiagnostic(nTip))return 5;
    if(nTip===6)return 6;
    throw new RangeError("Данные ЭБУ: неподдерживаемый профиль");
}

function ECUIdentityReadPlan(d) {
    if(!isFullDiagnosticSnapshot(d))throw new RangeError("Данные ЭБУ: требуется полный снимок");
    if(d.version===3&&supportsFixedDiagnostic(d.Tip_Block)){
        return Object.entries(objFixedIdentityAddresses).map(([strName,nAddress])=>({strName,nAddress}));
    }
    if(d.version!==4||d.Tip_Block!==6)throw new RangeError("Данные ЭБУ: профиль снимка");
    const l=parseLegacyHeader(d.ResetVector,d.Adress_Ident,d.ResetVectorAddress);
    parseLegacyEEPROMMap(d.EEPROMMap);
    const h=d.Adress_Ident;
    // Source offsets in Adress_Ident, before the explicit Delphi corrections.
    const AdrRunaway_0=word16(h,49),AdrECUID_Dat0=word16(h,111),
        Test_VAR5_Adr=word16(h,103),AdrCRC32_MC3=word16(h,89),
        adrTRIM_PA_ICS_C3=word16(h,85);
    const arr=[
        {strName:"RunawayLoad",nAddress:AdrRunaway_0},
        {strName:"ECUID_Dat0",nAddress:AdrECUID_Dat0},
        {strName:"ECUID_Dat8",nAddress:AdrECUID_Dat0+8},
        {strName:"Test_VAR7",nAddress:Test_VAR5_Adr+16},
        {strName:"CRC32_MC3",nAddress:AdrCRC32_MC3},
        {strName:"TRIM_PA_ICS_C3",nAddress:adrTRIM_PA_ICS_C3-4}
    ];
    // Restrict this milestone to distinct eight-byte dynamic RAM windows below
    // the validated candidate ROM area. A zero/erased header pointer is never
    // "corrected" into an apparently valid read.
    for(const [strName,nAddress] of Object.entries({AdrRunaway_0,AdrECUID_Dat0,Test_VAR5_Adr,AdrCRC32_MC3,adrTRIM_PA_ICS_C3})){
        if(!Number.isInteger(nAddress)||nAddress<0x80||nAddress>=nLegacyROMMin)
            throw new RangeError("Данные ЭБУ: неверный указатель "+strName);
    }
    for(const {strName,nAddress} of arr)
        if(!Number.isInteger(nAddress)||nAddress<0x80||nAddress+8>nLegacyROMMin)
            throw new RangeError("Данные ЭБУ: допустимый диапазон RAM — "+strName);
    for(let i=0;i<arr.length;i++)for(let j=i+1;j<arr.length;j++)
        if(arr[i].nAddress<arr[j].nAddress+8&&arr[j].nAddress<arr[i].nAddress+8)
            throw new RangeError("Данные ЭБУ: пересечение "+arr[i].strName+"/"+arr[j].strName);
    // l confirms CPU=21, type=6 and the source-derived ROM map.
    if(l.Tip_Block!==6)throw new RangeError("Данные ЭБУ: тип");
    return arr;
}

function identityReadBytes(a,strName) {
    if(!Array.isArray(a)||a.length!==8||!Array.from(a).every(comByte))
        throw new RangeError("IdentityRead."+strName+": требуется 8 байт");
    return a.slice();
}

// Accept the optional extension only with all its raw fields, not inferred
// numbers or caller-supplied addresses. The base capture's timestamp remains.
function validateECUIdentityRead(d) {
    const x=d.IdentityRead,plan=ECUIdentityReadPlan(d);
    if(!x||typeof x!=="object"||Array.isArray(x)||x.version!==1||
        typeof x.startedAt!=="string"||typeof x.capturedAt!=="string"||
        !Number.isFinite(Date.parse(d.capturedAt))||
        !Number.isFinite(Date.parse(x.startedAt))||!Number.isFinite(Date.parse(x.capturedAt))||
        Date.parse(x.startedAt)<Date.parse(d.capturedAt)||Date.parse(x.capturedAt)<Date.parse(x.startedAt))
        throw new RangeError("IdentityRead: формат или время");
    const keys=new Set(["version","startedAt","capturedAt",...plan.map(r=>r.strName)]);
    for(const k of Object.keys(x))if(!keys.has(k))throw new RangeError("IdentityRead: лишнее поле "+k);
    const objRaw={version:1,startedAt:x.startedAt,capturedAt:x.capturedAt};
    for(const r of plan)objRaw[r.strName]=identityReadBytes(x[r.strName],r.strName);
    return {plan,objRaw};
}

function decodeECUIdentityRead(d,objData) {
    const {objRaw:x}=validateECUIdentityRead(d);
    const objISO=new TFormISO();
    Object.assign(objData,objISO.RunawayLoad([0,...x.RunawayLoad]));
    objData.ECUID_Data=[...x.ECUID_Dat0,...x.ECUID_Dat8];
    objData.Decimal_Number=decodeDiagnosticText(objData.ECUID_Data.slice(0,15));
    const rawFirmware={Test_VAR7:x.Test_VAR7,CRC32_MC3:x.CRC32_MC3};
    if(d.Tip_Block===6)rawFirmware.TRIM_PA_ICS_C3=x.TRIM_PA_ICS_C3;
    // For legacy, the previously captured header and stored ROM/Const sums
    // remain authoritative; add only the separately acquired PA/STM records.
    objData.objFirmware={...objData.objFirmware,...decodeFirmwareInfo(rawFirmware,d.Tip_Block)};
    objData.objFirmwareStored=decodeFirmwareRAM(x,d.Tip_Block);
    objData.bExtendedIdentity=true;
    objData.identityStartedAt=x.startedAt;objData.identityCapturedAt=x.capturedAt;
    return objData;
}

async function readECUIdentityCapture(objISO,d,fnContinue=()=>true,fnProgress=()=>{}) {
    if(d.PcbRead!==undefined||d.MDTRead!==undefined||d.CANRawRead!==undefined||d.FirmwareRead!==undefined)throw new Error("Данные ЭБУ: начните новый полный снимок");
    const plan=ECUIdentityReadPlan(d),check=()=>{if(!fnContinue())throw new Error("Чтение данных ЭБУ отменено");};
    check();
    const IdentityRead={version:1,startedAt:new Date().toISOString()};
    let nDone=0;
    for(const {strName,nAddress} of plan){
        check();
        const a=Array.from(await objISO.readRAMBlock(nAddress));
        check();IdentityRead[strName]=identityReadBytes(a,strName);
        fnProgress(++nDone,plan.length);
    }
    check();
    IdentityRead.capturedAt=new Date().toISOString();
    const result={...d,IdentityRead};
    validateECUIdentityRead(result);
    return result;
}

// Same exclusive read transaction. Only publish after both the complete
// original full snapshot and all requested additional ECU records succeed.
async function readExtendedFullDiagnosticCapture(objISO,objIdent,fnContinue=()=>true,fnProgress=()=>{}) {
    const nExtra=identificationReadCount(objIdent?.Tip_Block);
    let nBaseTotal=0;
    const d=await readFullDiagnosticCapture(objISO,objIdent,fnContinue,(done,total)=>{
        if(total)nBaseTotal=total;
        fnProgress(done,total?total+nExtra:0);
    });
    return readECUIdentityCapture(objISO,d,fnContinue,(done,total)=>fnProgress(nBaseTotal+done,nBaseTotal+total));
}
