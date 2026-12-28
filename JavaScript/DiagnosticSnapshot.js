"use strict";

// Explicit offline format: raw response bytes, without unused ComBuf[0].
function loadDiagnosticSnapshot(objSnapshot, objIni) {
    const d = objSnapshot;
    if (d?.version === 2) {
        if(d.IdentityRead!==undefined||d.MeasurementRead!==undefined||d.CANRead!==undefined||d.VDCRead!==undefined||d.SensorRead!==undefined||d.SensorHistory!==undefined||d.LampRead!==undefined||d.PcbRead!==undefined||d.MDTRead!==undefined||d.CANRawRead!==undefined||d.FirmwareRead!==undefined)throw new RangeError("Данные ЭБУ: требуется полный снимок");
        return loadActiveDiagnosticSnapshot(d,objIni);
    }
    if (d?.version === 3) return loadFullDiagnosticSnapshot(d,objIni);
    if (d?.version === 4) return loadLegacyDiagnosticSnapshot(d,objIni);
    if (!d || d.version !== 1) throw new RangeError("Snapshot version");
    if(d.IdentityRead!==undefined||d.MeasurementRead!==undefined||d.CANRead!==undefined||d.VDCRead!==undefined||d.SensorRead!==undefined||d.SensorHistory!==undefined||d.LampRead!==undefined||d.PcbRead!==undefined||d.MDTRead!==undefined||d.CANRawRead!==undefined||d.FirmwareRead!==undefined)throw new RangeError("Данные ЭБУ: требуется полный снимок");
    function integer(n, max, strName) {
        if (!Number.isInteger(n) || n < 0 || n > max) throw new RangeError(strName);
        return n;
    }
    function bytes(arr, nLength, strName) {
        if (!Array.isArray(arr) || arr.length !== nLength) throw new RangeError(strName);
        return Array.from(arr, n => integer(n, 255, strName));
    }
    const Tip_Block = integer(d.Tip_Block, 255, "Tip_Block");
    const objIdent = d.Moto_Ident === undefined ? undefined : decodeMoto_Ident(d.ComAdapter, d.Moto_Ident, objIni);
    if (objIdent?.Tip_Block !== undefined && objIdent.Tip_Block !== Tip_Block) throw new RangeError("Moto_Ident: Tip_Block mismatch");
    const objISO = new TFormISO();
    objISO.ReadAllError([0, ...bytes(d.ReadAllError, 26, "ReadAllError")]);
    if (Tip_Block > 3) objISO.ReadAddError([0, ...bytes(d.ReadAddError, 15, "ReadAddError")], Tip_Block);
    objISO.DumpEPROM.set(bytes(d.DumpEPROM, 2048, "DumpEPROM"));
    const objConfig = {};
    if (!d.objConfig || typeof d.objConfig !== "object" || Array.isArray(d.objConfig)) throw new RangeError("objConfig");
    for (const n of [39,33,32,82,54,85,83,84,38,49]) {
        const strKey = `CheckBox${n}`;
        if (typeof d.objConfig[strKey] !== "boolean") throw new RangeError(strKey);
        objConfig[strKey] = d.objConfig[strKey];
    }
    for (const n of [1,9]) objConfig[`RadioGroup${n}`] = integer(d.objConfig[`RadioGroup${n}`], 255, `RadioGroup${n}`);
    const objData = {
        Tag: 0, Tip_Block, bOfflineSnapshot: true, Com_Connected_F: false,
        DumpEPROM: objISO.DumpEPROM.slice(), Active_Errors_Array: objISO.Active_Errors_Array.slice(),
        Adr_PassEr_H: integer(d.Adr_PassEr_H, 2047, "Adr_PassEr_H"),
        Adr_CntErr_H: integer(d.Adr_CntErr_H, 2047, "Adr_CntErr_H"),
        Adr_TimeErr_H: integer(d.Adr_TimeErr_H, 2047, "Adr_TimeErr_H"),
        Image_Err_Num: integer(d.Image_Err_Num, 65535, "Image_Err_Num"),
        Const_Image_Err_Old: integer(d.Const_Image_Err_Old, 65535, "Const_Image_Err_Old"),
        objConfig, DiagIni: objIni, objIdentification: d.objIdentification ? {...d.objIdentification} : undefined
    };
    if (d.objIdentification !== undefined && (!d.objIdentification ||
        typeof d.objIdentification !== "object" || Array.isArray(d.objIdentification)))
        throw new RangeError("objIdentification");
    if (Array.isArray(objData.objIdentification?.arrChangeDate))
        objData.objIdentification.arrChangeDate = objData.objIdentification.arrChangeDate.slice();
    // The records below are distinct from configuration RAM, not inferred from DumpMOT.
    objData.objFirmware = decodeFirmwareInfo(d.objFirmware,Tip_Block);
    objData.objSensors = decodeSensors(d.objSensors,Tip_Block);
    objData.objMeasurements = decodeMeasurements(d.objMeasurements,Tip_Block);
    objData.objNumbers = ReadNumber(objData.DumpEPROM,objIni);
    if (d.RunawayLoad !== undefined)
        Object.assign(objData,objISO.RunawayLoad([0,...bytes(d.RunawayLoad,8,"RunawayLoad")]));
    if (d.ECUID_Data !== undefined) {
        objData.ECUID_Data = bytes(d.ECUID_Data,16,"ECUID_Data");
        objData.Decimal_Number = decodeDiagnosticText(objData.ECUID_Data.slice(0,15));
    }
    if (objIdent) objData.objIdentification = {...objData.objIdentification, ...objIdent};
    if (Tip_Block <= 3) objData.NumBit_ErrByte = bytes(d.NumBit_ErrByte, 41, "NumBit_ErrByte");
    let arrMOT;
    if (d.DumpMOT !== undefined) {
        if (!Array.isArray(d.DumpMOT) || d.DumpMOT.length < 59 || d.DumpMOT.length > 2048) throw new RangeError("DumpMOT");
        arrMOT = bytes(d.DumpMOT, d.DumpMOT.length, "DumpMOT");
        objData.objMasks = DSCConfigLoad(arrMOT, Tip_Block);
        if (arrMOT.length>222) objData.Vehicle_StateAGS=arrMOT[222];
        if (arrMOT.length>223) objData.Vehicle_StateSAS=arrMOT[223];
        objData.objVehicle = decodeVehicleIdentification(arrMOT);
        objData.objConfigCheck = checkConfig_Fail(arrMOT);
        objData.objIdentification = {...objData.objIdentification, ...objData.objMasks};
    }
    // Distinct captured sensor/indicator records. No implicit raw RAM addressing.
    objData.objSensOsc = decodeSensOsc(d.objSensOsc,objData.objIdentification?.NumCh_Block);
    objData.objLampOsc = decodeLampOsc(d.objLampOsc,Tip_Block);
    objData.nStopConfig = arrMOT?.[7];
    // SpeedConst is optional identification-header data, not a configuration byte.
    const SpeedConst = d.SpeedConst === undefined ? 0 : integer(d.SpeedConst, 0xffffff, "SpeedConst");
    objData.objFormConfig = View_SKU_CFG(arrMOT, Tip_Block, objConfig, objIni, SpeedConst);
    // Runtime calibration flag is optional explicit snapshot data, not DumpMOT[222/223].
    if (d.DSC_Flags4s !== undefined) objData.DSC_Flags4s = integer(d.DSC_Flags4s,255,"DSC_Flags4s");
    if (d.Tip_CPU !== undefined) objData.Tip_CPU = integer(d.Tip_CPU, 255, "Tip_CPU");
    // Validate all categories before exposing the snapshot to the UI.
    for (let Tag = 0; Tag < 27; Tag++) new TFormError({...objData, Tag}).FormShow();
    return objData;
}


// Version 2 contains only actually acquired identification and active error bytes.
// Byte 16 of the additional response is retained but Delphi decodes bytes 1–15.
function loadActiveDiagnosticSnapshot(d,objIni) {
    if (!d || d.version!==2 || d.source!=="USB/COM" || d.capture!=="active" ||
        ![6,8,9,10].includes(d.Tip_Block) || typeof d.capturedAt!=="string" ||
        !Number.isFinite(Date.parse(d.capturedAt))) throw new RangeError("Активный снимок: формат");
    if(d.activeErrorsCapturedAt!==undefined&&
        (typeof d.activeErrorsCapturedAt!=="string"||!Number.isFinite(Date.parse(d.activeErrorsCapturedAt))||
         Date.parse(d.activeErrorsCapturedAt)<Date.parse(d.capturedAt)))throw new RangeError("Время активных ошибок");
    const i=d.objIdentification;
    if (!i || i.Tip_Block!==d.Tip_Block || ![i.KeyByte1,i.KeyByte2,i.KeyByte3].every(comByte) ||
        (i.Plata_SKU_DUE!==undefined && typeof i.Plata_SKU_DUE!=="boolean") ||
        (i.bFallbackProfile!==undefined && typeof i.bFallbackProfile!=="boolean") ||
        (i.bFallbackProfile && i.Tip_Block!==6)) throw new RangeError("Активный снимок: идентификация");
    function bytes(arr,n,str) {
        if (!Array.isArray(arr)||arr.length!==n||!Array.from(arr).every(comByte)) throw new RangeError(str);
        return arr.slice();
    }
    const objISO=new TFormISO();
    objISO.ReadAllError([0,...bytes(d.ReadAllError,26,"ReadAllError")]);
    objISO.ReadAddError([0,...bytes(d.ReadAddError,16,"ReadAddError")],d.Tip_Block);
    const objIdentification={KeyByte1:i.KeyByte1,KeyByte2:i.KeyByte2,KeyByte3:i.KeyByte3,Tip_Block:i.Tip_Block,
        bFallbackProfile:i.bFallbackProfile===true,Plata_SKU_DUE:i.Plata_SKU_DUE===true};
    return {Tag:0,Tip_Block:d.Tip_Block,bOfflineSnapshot:true,bActiveOnly:true,Com_Connected_F:false,
        capturedAt:d.capturedAt,activeErrorsCapturedAt:d.activeErrorsCapturedAt??d.capturedAt,objIdentification,DiagIni:objIni,objFormConfig:{},
        Active_Errors_Array:objISO.Active_Errors_Array.slice()};
}

// Exact reply parser shared by the ordinary active-error read and the
// passive diagnostic-session keepalive. Link_Unit still checks the wire frame.
async function readDiagnosticErrorReply(objISO,nCommand,nLength,fnContinue) {
    const check=()=>{if (!fnContinue()) throw new Error("Чтение USB/COM отменено");};
    check();
    const arrIn=new Array(257);
    if(await objISO.executeTransport(nCommand,new Uint8Array(257),arrIn)!==true)
        throw new Error("Ошибка чтения: "+nCommand.toString(16).toUpperCase());
    check();
    const arr=arrIn.slice(1,nLength+1);
    if(!Array.from(arr).every(comByte))throw new RangeError("Неполный ответ ECU");
    return arr;
}

// No new protocol command: Moto_ReadActiveErrors (0x6D) is already accepted.
// Keep the reply private; the frozen capture and its timestamps must not change.
async function readDiagnosticKeepAlive(objISO,fnContinue=()=>true) {
    await readDiagnosticErrorReply(objISO,0x6D,26,fnContinue);
    return new Date().toISOString();
}

async function readActiveDiagnosticCapture(objISO,objIdent,fnContinue=()=>true) {
    const ReadAllError=await readDiagnosticErrorReply(objISO,0x6D,26,fnContinue);
    const ReadAddError=await readDiagnosticErrorReply(objISO,0x75,16,fnContinue);
    return {version:2,source:"USB/COM",capture:"active",capturedAt:new Date().toISOString(),
        Tip_Block:objIdent.Tip_Block,objIdentification:{KeyByte1:objIdent.KeyByte1,KeyByte2:objIdent.KeyByte2,
            KeyByte3:objIdent.KeyByte3,Tip_Block:objIdent.Tip_Block,bFallbackProfile:objIdent.bFallbackProfile===true,Plata_SKU_DUE:objIdent.Plata_SKU_DUE===true},
        ReadAllError,ReadAddError};
}

// DefConfigLoad / DumpMOTLoad (Delphi): only the fixed-address profiles 8–10.
// The 400 wire bytes occupy 8000..818F; CFG_OffSet_Dump=-1 drops wire byte 0.
// EEPROMSize=1024, not the size of Delphi's 2048-byte local backing array.
const objFullProfile=Object.freeze({nRAMBase:0x8000,nRAMSize:400,nEEPROMSize:1024,
    Adr_PassEr_H:0,Adr_TimeErr_H:48,Adr_Last_Er_H:96,Adr_CntErr_H:112,Adr_CorrKdec_H:448,
    Image_Err_Num:26,Const_Image_Err_Old:16});
function supportsFixedDiagnostic(nTip) {return [8,9,10].includes(nTip);}
function supportsFullDiagnostic(nTip) {return nTip===6||supportsFixedDiagnostic(nTip);}
function isFullDiagnosticSnapshot(d) {return d?.version===3||d?.version===4;}
function snapshotConfigWire(d) {return isFullDiagnosticSnapshot(d)?d.RAMConfig:d?.DumpMOT;}
function snapshotConfigLogical(d) {return d?.version===3?d.RAMConfig.slice(1):d?.version===4?d.RAMConfig:d?.DumpMOT;}
function snapshotConfigBase(d) {
    return d?.version===4?parseLegacyHeader(d.ResetVector,d.Adress_Ident,d.ResetVectorAddress).DumpMOTStart:d?.Tip_Block>=8?0x8000:0;
}
function snapshotSpeedConst(d) {return d?.version===4?parseLegacyHeader(d.ResetVector,d.Adress_Ident,d.ResetVectorAddress).SpeedConst:d?.SpeedConst??0;}
function canReadSnapshotConfig(d) {const a=snapshotConfigWire(d);return Boolean(a&&a.length%8===0);}

function loadFullDiagnosticSnapshot(d,objIni) {
    if(!d||d.version!==3||d.capture!=="full"||!supportsFixedDiagnostic(d.Tip_Block)||
        typeof d.captureStartedAt!=="string"||!Number.isFinite(Date.parse(d.captureStartedAt))||
        Date.parse(d.captureStartedAt)>Date.parse(d.capturedAt))throw new RangeError("Полный снимок: формат или профиль");
    const active=loadActiveDiagnosticSnapshot({...d,version:2,capture:"active"},objIni);
    const bytes=(a,n,name)=>{
        if(!Array.isArray(a)||a.length!==n||!Array.from(a).every(comByte))throw new RangeError(name);
        return a.slice();
    };
    const arrEEPROM=bytes(d.DumpEPROM,objFullProfile.nEEPROMSize,"DumpEPROM (1024)");
    const arrRAM=bytes(d.RAMConfig,objFullProfile.nRAMSize,"RAMConfig (400)");
    // Any config/offset overrides in JSON are ignored; only source bytes are authoritative.
    return decodeFullDiagnosticData(d,active,arrEEPROM,arrRAM.slice(1),objFullProfile,objIni);
}

// Shared calculation for both checked memory maps. No UI or transport.
function decodeFullDiagnosticData(d,active,arrEEPROM,DumpMOT,profile,objIni,legacy=null) {
    const objMasks=DSCConfigLoad(DumpMOT,d.Tip_Block);
    const objFormConfig=View_SKU_CFG(DumpMOT,d.Tip_Block,undefined,objIni,legacy?.SpeedConst??0);
    const objConfig={};
    for(const n of [39,33,32,82,54,85,83,84,38,49]){
        const k="CheckBox"+n;
        if(typeof objFormConfig[k]?.Checked!=="boolean")throw new RangeError("DumpMOT: "+k);
        objConfig[k]=objFormConfig[k].Checked;
    }
    for(const n of [1,9]){
        const k="RadioGroup"+n,i=objFormConfig[k]?.ItemIndex;
        objConfig[k]=[0,1,2].includes(i)?i:null;
    }
    const objConfigCheck=checkConfig_Fail(DumpMOT),objChecksum=CheckSUM_DumpMOT(DumpMOT);
    const objData={...active,bActiveOnly:false,bCapturedFull:true,
        captureStartedAt:d.captureStartedAt,
        DumpEPROM:Uint8Array.from(arrEEPROM),DumpMOT,objFormConfig,objConfig,objMasks,objConfigCheck,objChecksum,
        bConfigUncertain:objChecksum.strState!=="match"||objConfigCheck.Config_Fail!==false||objConfig.RadioGroup1===null||objConfig.RadioGroup9===null,
        Adr_PassEr_H:profile.Adr_PassEr_H,Adr_TimeErr_H:profile.Adr_TimeErr_H,
        Adr_Last_Er_H:profile.Adr_Last_Er_H,Adr_CntErr_H:profile.Adr_CntErr_H,
        Adr_CorrKdec_H:profile.Adr_CorrKdec_H,Image_Err_Num:26,Const_Image_Err_Old:16,
        objIdentification:{...active.objIdentification,...objMasks},
        objVehicle:decodeVehicleIdentification(DumpMOT),objNumbers:ReadNumber(arrEEPROM,objIni),
        Vehicle_StateAGS:DumpMOT[222],Vehicle_StateSAS:DumpMOT[223],nStopConfig:DumpMOT[7]};
    if(legacy){
        objData.bLegacyCaptured=true;
        objData.objLegacyMap={...legacy,...profile};
        objData.Tip_CPU=legacy.Tip_CPU;
        objData.objIdentification.NumCh_Block=legacy.NumCh_Block;
        // Legacy DefConfigLoad does not assign the new-block lot byte.
        delete objData.objIdentification.ADRE_Lot_M;
        objData.objFirmware={VER_PO:legacy.VER_PO,V_PO_DZ:legacy.V_PO_DZ,
            CheckSumRom:word24(d.ROMChecksum,0),CheckSumConst:word24(d.ROMChecksum,3)};
        if(legacy.NumCh_Block!==objMasks.NumCh_Block)objData.bConfigUncertain=true;
    }
    if(d.IdentityRead!==undefined)decodeECUIdentityRead(d,objData);
    if(d.MeasurementRead!==undefined)decodeECUMeasurementRead(d,objData);
    if(d.CANRead!==undefined)decodeECUCANRead(d,objData);
    if(d.VDCRead!==undefined)decodeECUVDCRead(d,objData);
    if(d.SensorHistory!==undefined&&d.SensorRead===undefined)throw new RangeError("SensorHistory: отсутствует SensorRead");
    if(d.SensorRead!==undefined)decodeECUSensorRead(d,objData);
    if(d.LampRead!==undefined)decodeECULampRead(d,objData);
    if(d.PcbRead!==undefined)decodeECUPcbRead(d,objData);
    if(d.MDTRead!==undefined)decodeECUMDTRead(d,objData);
    if(d.CANRawRead!==undefined)decodeECUCANRawRead(d,objData);
    if(d.FirmwareRead!==undefined)decodeECUFirmwareRead(d,objData);
    // No invented measurements / firmware records / bytes beyond the captured EEPROM.
    for(let Tag=0;Tag<27;Tag++)new TFormError({...objData,Tag}).FormShow();
    return objData;
}

async function readFullDiagnosticCapture(objISO,objIdent,fnContinue=()=>true,fnProgress=()=>{}) {
    if(objIdent?.Tip_Block===6)return readLegacyDiagnosticCapture(objISO,objIdent,fnContinue,fnProgress);
    if(!supportsFixedDiagnostic(objIdent?.Tip_Block))throw new RangeError("Полный снимок: только Tip_Block 6/8/9/10");
    const captureStartedAt=new Date().toISOString(),p=objFullProfile;
    const check=()=>{if(!fnContinue())throw new Error("Чтение USB/COM отменено");};
    const RAMConfig=[],DumpEPROM=[];
    const nTotal=(p.nRAMSize+p.nEEPROMSize)/8+2;
    let nDone=0;
    const progress=()=>{check();fnProgress(++nDone,nTotal);};
    // All blocks are acquired into private arrays. Never publish a partial image.
    for(let i=0;i<p.nRAMSize;i+=8){
        check();RAMConfig.push(...await objISO.readRAMBlock(p.nRAMBase+i));progress();
    }
    for(let i=0;i<p.nEEPROMSize;i+=8){
        check();DumpEPROM.push(...await objISO.ReadATEPROM(i));progress();
    }
    const objActive=await readActiveDiagnosticCapture(objISO,objIdent,fnContinue);
    check();fnProgress(nTotal,nTotal);
    return {...objActive,version:3,capture:"full",captureStartedAt,RAMConfig,DumpEPROM};
}

// Legacy DefConfigLoad: source documents config flash at 1900, constants at 1C00,
// program at 2800 (examples, NOT fixed pointers). Restrict reads to validated
// candidate ROM ranges >=1900, never wrap a read over FFFF or guess a pointer.
const nLegacyROMMin=0x1900,nLegacyROMEnd=0xFFF8;
function legacyBytes(a,n,name) {
    if(!Array.isArray(a)||a.length!==n||!Array.from(a).every(comByte))
        throw new RangeError("Tip_Block 6: "+name);
    return a.slice();
}
function word16(a,i){return a[i]*256+a[i+1];}
function word24(a,i){return a[i]*65536+a[i+1]*256+a[i+2];}
function legacyROMRange(start,length,name) {
    if(!Number.isInteger(start)||!Number.isInteger(length)||length<1||start<nLegacyROMMin||
        start+length>nLegacyROMEnd)throw new RangeError("Tip_Block 6: границы "+name);
    return {start,end:start+length,name};
}
function legacyVectorAddress(nAddress=0xFFF8) {
    if(nAddress!==0xFFF8&&nAddress!==0xFFFE)throw new RangeError("Tip_Block 6: ResetVectorAddress");
    return nAddress;
}
function legacyProgramStart(a,nAddress=0xFFF8) {
    const vec=legacyBytes(a,8,"ResetVector (8)"),start=word16(vec,legacyVectorAddress(nAddress)===0xFFFE?0:6);
    legacyROMRange(start,128,"Adress_Ident");
    return start;
}
function legacySignature(start,a) {
    if(word16(a,3)!==start||word16(a,5)!==start+3)
        throw new RangeError("Tip_Block 6: сигнатура Adress_Ident не совпадает");
}
function parseLegacyHeader(vec,a,nVectorAddress=0xFFF8) {
    const Program_Start=legacyProgramStart(vec,nVectorAddress),h=legacyBytes(a,128,"Adress_Ident (128)");
    legacySignature(Program_Start,h);
    const Tip_CPU=h[35],Tip_Block=h[36],NumCh_Block=h[37];
    if(Tip_Block!==6)throw new RangeError("Tip_Block 6: несоответствие типа в Adress_Ident");
    // The 256-byte CPU branch is intentionally excluded here: the complete
    // 27-category history layout would require further hardware validation.
    if(Tip_CPU!==21)throw new RangeError("Tip_Block 6: полный снимок только Tip_CPU=21");
    if(![4,6].includes(NumCh_Block))throw new RangeError("Tip_Block 6: NumCh_Block");
    const DumpMOTStart=word16(h,9),DumpMOTEnd=word16(h,13),nRAMSize=DumpMOTEnd-DumpMOTStart;
    const adrCheckSumRom=word16(h,15),adrEEPROM_ATMEGA=word16(h,19);
    if(nRAMSize<128||nRAMSize>768||nRAMSize%8!==0||DumpMOTEnd>Program_Start)
        throw new RangeError("Tip_Block 6: длина/границы DumpMOT");
    // The original DumpMOT backing store is only 768 bytes.
    if(adrCheckSumRom-adrEEPROM_ATMEGA<36||adrCheckSumRom+8-adrEEPROM_ATMEGA>768)
        throw new RangeError("Tip_Block 6: длина таблицы EEPROM");
    const ranges=[legacyROMRange(Program_Start,128,"Adress_Ident"),
        legacyROMRange(DumpMOTStart,nRAMSize,"DumpMOT"),
        legacyROMRange(adrEEPROM_ATMEGA,36,"EEPROMMap"),
        legacyROMRange(adrCheckSumRom,8,"ROMChecksum")];
    for(let i=0;i<ranges.length;i++)for(let j=i+1;j<ranges.length;j++)
        if(ranges[i].start<ranges[j].end&&ranges[j].start<ranges[i].end)
            throw new RangeError("Tip_Block 6: пересечение "+ranges[i].name+"/"+ranges[j].name);
    return {Program_Start,DumpMOTStart,DumpMOTEnd,nRAMSize,adrCheckSumRom,adrEEPROM_ATMEGA,
        Tip_CPU,Tip_Block,NumCh_Block,SpeedConst:word24(h,29),W_Errors_Num:h[32],VER_PO:h[33],V_PO_DZ:h[38]};
}
function parseLegacyEEPROMMap(a) {
    const m=legacyBytes(a,36,"EEPROMMap (36)");
    const p={nEEPROMSize:1024,Adr_PassEr_H:word16(m,26),Adr_TimeErr_H:word16(m,28),
        Adr_Last_Er_H:word16(m,30),Adr_CntErr_H:word16(m,32),Adr_CorrKdec_H:word16(m,34)};
    // PasErr uses base 0 when Adr_PassEr_H>=2 (exact original UnitViewError).
    const nPassiveBase=p.Adr_PassEr_H<2?p.Adr_PassEr_H:0;
    // Largest source category has byte offset 40 (41 time bytes / 328 counters).
    // All decoded bytes must be contained in the real EEPROM and history ranges.
    if(p.Adr_PassEr_H>=1024||p.Adr_Last_Er_H>=1024||p.Adr_TimeErr_H<nPassiveBase+41||
        p.Adr_TimeErr_H+41>p.Adr_CntErr_H||p.Adr_CntErr_H+328>p.Adr_CorrKdec_H||p.Adr_CorrKdec_H>1024)
        throw new RangeError("Tip_Block 6: неверная/неподдерживаемая карта истории EEPROM");
    return p;
}
function loadLegacyDiagnosticSnapshot(d,objIni) {
    if(!d||d.version!==4||d.capture!=="full"||d.Tip_Block!==6||
        typeof d.captureStartedAt!=="string"||!Number.isFinite(Date.parse(d.captureStartedAt))||
        Date.parse(d.captureStartedAt)>Date.parse(d.capturedAt))throw new RangeError("Legacy снимок: формат или профиль");
    const active=loadActiveDiagnosticSnapshot({...d,version:2,capture:"active"},objIni);
    const legacy=parseLegacyHeader(d.ResetVector,d.Adress_Ident,d.ResetVectorAddress),p=parseLegacyEEPROMMap(d.EEPROMMap);
    const arrEEPROM=legacyBytes(d.DumpEPROM,p.nEEPROMSize,"DumpEPROM (1024)");
    const DumpMOT=legacyBytes(d.RAMConfig,legacy.nRAMSize,"RAMConfig");
    legacyBytes(d.ROMChecksum,8,"ROMChecksum (8)");
    // Ignore any externally supplied decoded pointers, offsets or flags.
    return decodeFullDiagnosticData(d,active,arrEEPROM,DumpMOT,p,objIni,legacy);
}

async function readLegacyDiagnosticCapture(objISO,objIdent,fnContinue=()=>true,fnProgress=()=>{}) {
    if(objIdent?.Tip_Block!==6)throw new RangeError("Legacy снимок: Tip_Block");
    const captureStartedAt=new Date().toISOString();
    const check=()=>{if(!fnContinue())throw new Error("Чтение USB/COM отменено");};
    let nDone=0,nTotal=0;
    const progress=()=>{check();fnProgress(++nDone,nTotal);};
    async function ram(n,strSource){check();const a=Array.from(await objISO.readRAMBlock(n,strSource));progress();return a;}
    const nVectorAddress=legacyVectorAddress(objISO.nResetVectorAddress);
    const ResetVector=await ram(nVectorAddress,"ResetVector"),start=legacyProgramStart(ResetVector,nVectorAddress);
    // FFFE response: first two payload bytes are Program_Start. The following
    // six bytes are retained verbatim, without inventing addresses beyond FFFF.
    const Adress_Ident=[...await ram(start),...await ram(start+8)];
    legacySignature(start,Adress_Ident);
    for(let i=16;i<128;i+=8)Adress_Ident.push(...await ram(start+i));
    const l=parseLegacyHeader(ResetVector,Adress_Ident,nVectorAddress);
    nTotal=1+16+5+1+l.nRAMSize/8+128+2;check();fnProgress(nDone,nTotal);
    const EEPROMMap=[];
    for(let i=0;i<32;i+=8)EEPROMMap.push(...await ram(l.adrEEPROM_ATMEGA+i));
    // Last four bytes: overlapping read at +28, verify the common 4 bytes.
    // Do not assume the bytes beyond the 36-byte table are part of the map.
    const tail=await ram(l.adrEEPROM_ATMEGA+28);
    if(!tail.slice(0,4).every((b,i)=>b===EEPROMMap[28+i]))
        throw new Error("Tip_Block 6: таблица EEPROM изменилась");
    EEPROMMap.push(...tail.slice(4));
    const p=parseLegacyEEPROMMap(EEPROMMap);
    const ROMChecksum=await ram(l.adrCheckSumRom);
    const RAMConfig=[],DumpEPROM=[];
    for(let i=0;i<l.nRAMSize;i+=8)RAMConfig.push(...await ram(l.DumpMOTStart+i));
    for(let i=0;i<p.nEEPROMSize;i+=8){check();DumpEPROM.push(...await objISO.ReadATEPROM(i));progress();}
    const active=await readActiveDiagnosticCapture(objISO,objIdent,fnContinue);
    check();fnProgress(nTotal,nTotal);
    return {...active,version:4,capture:"full",captureStartedAt,ResetVector,Adress_Ident,
        ...(nVectorAddress===0xFFFE?{ResetVectorAddress:nVectorAddress}:{}),
        EEPROMMap,ROMChecksum,RAMConfig,DumpEPROM};
}

// One queued read-only transaction. Full dump avoids presenting unread bytes as zero.
function acquireDiagnosticSnapshot(objISO, objConfig, objIni) {
    return objISO.enqueueCommand(async () => {
        if (isFullDiagnosticSnapshot(objConfig)) {
            if(objConfig.IdentityRead!==undefined)validateECUIdentityRead(objConfig);
            if(objConfig.MeasurementRead!==undefined)validateECUMeasurementRead(objConfig);
            if(objConfig.CANRead!==undefined)validateECUCANRead(objConfig);
            if(objConfig.VDCRead!==undefined)validateECUVDCRead(objConfig);
            if(objConfig.SensorRead!==undefined)validateECUSensorRead(objConfig);
            if(objConfig.LampRead!==undefined)validateECULampRead(objConfig);
            if(objConfig.PcbRead!==undefined)validateECUPcbRead(objConfig);
            if(objConfig.MDTRead!==undefined)validateECUMDTRead(objConfig);
            if(objConfig.CANRawRead!==undefined)validateECUCANRawRead(objConfig);
            if(objConfig.FirmwareRead!==undefined)validateECUFirmwareRead(objConfig);
            const sensorHistory=objConfig.SensorHistory!==undefined?validateECUSensorHistory(objConfig):null;
            objISO.Fl_ATTime=false;
            let raw=objConfig.IdentityRead!==undefined
                ?await readExtendedFullDiagnosticCapture(objISO,objConfig.objIdentification)
                :await readFullDiagnosticCapture(objISO,objConfig.objIdentification);
            if(objConfig.MeasurementRead!==undefined)raw=await readECUMeasurementCapture(objISO,raw);
            if(objConfig.CANRead!==undefined)raw=await readECUCANCapture(objISO,raw);
            if(objConfig.VDCRead!==undefined)raw=await readECUVDCCapture(objISO,raw);
            if(objConfig.SensorRead!==undefined)raw=await readECUSensorCapture(objISO,raw);
            if(objConfig.LampRead!==undefined)raw=await readECULampCapture(objISO,raw);
            if(objConfig.PcbRead!==undefined)raw=await readECUPcbCapture(objISO,raw);
            if(objConfig.MDTRead!==undefined)raw=await readECUMDTCapture(objISO,raw);
            if(objConfig.CANRawRead!==undefined)raw=await readECUCANRawCapture(objISO,raw);
            if(objConfig.FirmwareRead!==undefined)raw=await readECUFirmwareCapture(objISO,raw);
            const objReplay={...raw,capturedAt:objConfig.capturedAt,captureStartedAt:objConfig.captureStartedAt};
            if(objConfig.activeErrorsCapturedAt!==undefined)objReplay.activeErrorsCapturedAt=objConfig.activeErrorsCapturedAt;
            if(raw.IdentityRead)objReplay.IdentityRead={...raw.IdentityRead,
                startedAt:objConfig.IdentityRead.startedAt,capturedAt:objConfig.IdentityRead.capturedAt};
            if(raw.MeasurementRead)objReplay.MeasurementRead={...raw.MeasurementRead,
                startedAt:objConfig.MeasurementRead.startedAt,capturedAt:objConfig.MeasurementRead.capturedAt};
            if(raw.CANRead)objReplay.CANRead={...raw.CANRead,startedAt:objConfig.CANRead.startedAt,capturedAt:objConfig.CANRead.capturedAt};
            if(raw.VDCRead)objReplay.VDCRead={...raw.VDCRead,startedAt:objConfig.VDCRead.startedAt,capturedAt:objConfig.VDCRead.capturedAt};
            if(raw.SensorRead)objReplay.SensorRead={...raw.SensorRead,startedAt:objConfig.SensorRead.startedAt,capturedAt:objConfig.SensorRead.capturedAt};
            // Historical frames were already captured; replay re-reads only the latest frame.
            if(sensorHistory)objReplay.SensorHistory=sensorHistory;
            if(raw.LampRead)objReplay.LampRead={...raw.LampRead,startedAt:objConfig.LampRead.startedAt,capturedAt:objConfig.LampRead.capturedAt};
            if(raw.PcbRead)objReplay.PcbRead={...raw.PcbRead,startedAt:objConfig.PcbRead.startedAt,capturedAt:objConfig.PcbRead.capturedAt};
            if(raw.MDTRead)objReplay.MDTRead={...raw.MDTRead,startedAt:objConfig.MDTRead.startedAt,capturedAt:objConfig.MDTRead.capturedAt};
            if(raw.CANRawRead)objReplay.CANRawRead={...raw.CANRawRead,startedAt:objConfig.CANRawRead.startedAt,capturedAt:objConfig.CANRawRead.capturedAt};
            if(raw.FirmwareRead)objReplay.FirmwareRead={...raw.FirmwareRead,startedAt:objConfig.FirmwareRead.startedAt,capturedAt:objConfig.FirmwareRead.capturedAt};
            const objData=loadDiagnosticSnapshot(objReplay,objIni);
            objISO.Active_Errors_Array.set(objData.Active_Errors_Array);
            objISO.DumpEPROM=objData.DumpEPROM.slice();
            objISO.Fl_ATTime=true;
            return objData;
        }
        if (objConfig.version===2) {
            const objCapture=await readActiveDiagnosticCapture(objISO,objConfig.objIdentification);
            const objData=loadDiagnosticSnapshot({...objCapture,capturedAt:objConfig.capturedAt},objIni);
            objISO.Active_Errors_Array.set(objData.Active_Errors_Array);
            return objData;
        }
        const d = {...objConfig, objConfig: {...objConfig.objConfig},
            NumBit_ErrByte: objConfig.NumBit_ErrByte?.slice()};
        if (!Number.isInteger(d.Tip_Block) || d.Tip_Block < 0 || d.Tip_Block > 255) {
            throw new RangeError("Tip_Block");
        }
        async function readResponse(nCommand, nLength) {
            const arrIn = new Array(257);
            if (await objISO.executeTransport(nCommand, new Uint8Array(257), arrIn) !== true) {
                throw new Error("Diagnostic transport failure: " + nCommand.toString(16));
            }
            const arrBytes = [];
            for (let n = 1; n <= nLength; n++) {
                if (!Number.isInteger(arrIn[n]) || arrIn[n] < 0 || arrIn[n] > 255) {
                    throw new RangeError("Diagnostic response byte " + n);
                }
                arrBytes.push(arrIn[n]);
            }
            return arrBytes;
        }
        objISO.Fl_ATTime = false;
        if (d.Moto_Ident !== undefined) d.Moto_Ident = await readResponse(0x72, d.Moto_Ident.length);
        const arrMain = await readResponse(0x6D, 26);
        const arrAdd = d.Tip_Block > 3 ? await readResponse(0x75, 15) : [];
        const arrDump = new Uint8Array(2048);
        for (let nAddress = 0; nAddress < arrDump.length; nAddress += 8) {
            arrDump.set(await objISO.ReadATEPROM(nAddress), nAddress);
        }
        const objData = loadDiagnosticSnapshot({...d, version: 1,
            ReadAllError: arrMain, ReadAddError: arrAdd, DumpEPROM: Array.from(arrDump)}, objIni);
        objISO.Active_Errors_Array.set(objData.Active_Errors_Array);
        objISO.DumpEPROM.set(arrDump);
        objISO.Fl_ATTime = true;
        return objData;
    });
}

// Explicit simulator: never invokes Link_Unit or a physical device.
function createDiagnosticSimulator(objSnapshot) {
    const arrMain = objSnapshot.ReadAllError.slice();
    const arrAdd = objSnapshot.ReadAddError?.slice() || [];
    const arrDump = objSnapshot.DumpEPROM?.slice();
    const arrMOT = snapshotConfigWire(objSnapshot)?.slice();
    let identityRecords=null;
    if(objSnapshot.IdentityRead!==undefined){
        const {plan,objRaw}=validateECUIdentityRead(objSnapshot);
        identityRecords=new Map(plan.map(r=>[r.nAddress,objRaw[r.strName]]));
    }
    let measurementRecords=null;
    if(objSnapshot.MeasurementRead!==undefined){
        const {plan,objRaw}=validateECUMeasurementRead(objSnapshot);
        measurementRecords=new Map(plan.map(r=>[r.nAddress,objRaw[r.strName]]));
    }
    let canRecords=null;
    if(objSnapshot.CANRead!==undefined){
        const {plan,objRaw}=validateECUCANRead(objSnapshot);
        canRecords=new Map(plan.map(r=>[r.nAddress,objRaw[r.strName]]));
    }
    let vdcRecords=null;
    if(objSnapshot.VDCRead!==undefined){
        const {plan,objRaw}=validateECUVDCRead(objSnapshot);
        vdcRecords=new Map(plan.map(r=>[r.nAddress,objRaw[r.strName]]));
    }
    if(objSnapshot.SensorHistory!==undefined)validateECUSensorHistory(objSnapshot);
    let sensorRecords=null;
    if(objSnapshot.SensorRead!==undefined){
        const {plan,objRaw}=validateECUSensorRead(objSnapshot);
        sensorRecords=new Map(plan.map(r=>[r.nAddress,objRaw[r.strName]]));
    }
    let lampRecords=null;
    if(objSnapshot.LampRead!==undefined){
        const {plan,objRaw}=validateECULampRead(objSnapshot);
        lampRecords=new Map(plan.map(r=>[r.nAddress,objRaw[r.strName]]));
    }
    let pcbRecords=null;
    if(objSnapshot.PcbRead!==undefined){
        const {plan,objRaw}=validateECUPcbRead(objSnapshot);
        pcbRecords=new Map(plan.map(r=>[r.nAddress,objRaw[r.strName]]));
    }
    let mdtRecords=null;
    if(objSnapshot.MDTRead!==undefined){
        const {plan,objRaw}=validateECUMDTRead(objSnapshot);
        mdtRecords=new Map(plan.map(r=>[r.nAddress,objRaw[r.strName]]));
    }
    let canRawRecords=null;
    if(objSnapshot.CANRawRead!==undefined){
        const {plan,objRaw}=validateECUCANRawRead(objSnapshot);
        canRawRecords=new Map(plan.map(r=>[r.nAddress,objRaw[r.strName]]));
    }
    let firmwareRecords=null;
    if(objSnapshot.FirmwareRead!==undefined){
        const {plan,objRaw}=validateECUFirmwareRead(objSnapshot);
        firmwareRecords=new Map(plan.map(r=>[r.nAddress,objRaw[r.strName]]));
    }
    let legacyRegions=null,nVectorAddress=0xFFF8,arrVector=null;
    if(objSnapshot.version===4){
        const l=parseLegacyHeader(objSnapshot.ResetVector,objSnapshot.Adress_Ident,objSnapshot.ResetVectorAddress);
        parseLegacyEEPROMMap(objSnapshot.EEPROMMap);
        nVectorAddress=legacyVectorAddress(objSnapshot.ResetVectorAddress);
        arrVector=legacyBytes(objSnapshot.ResetVector,8,"ResetVector");
        legacyRegions=[
            [l.Program_Start,legacyBytes(objSnapshot.Adress_Ident,128,"Adress_Ident")],
            [l.adrEEPROM_ATMEGA,legacyBytes(objSnapshot.EEPROMMap,36,"EEPROMMap")],
            [l.adrCheckSumRom,legacyBytes(objSnapshot.ROMChecksum,8,"ROMChecksum")],
            [l.DumpMOTStart,legacyBytes(objSnapshot.RAMConfig,l.nRAMSize,"RAMConfig")]
        ];
        legacyBytes(objSnapshot.DumpEPROM,1024,"DumpEPROM");
    }
    const fnSimulator=async (Command_Name, ArrayToSend, ArrayToReceive,strSource) => {
        let arrBytes;
        switch (Command_Name) {
            case 0x72: if (!Array.isArray(objSnapshot.Moto_Ident)) return false; arrBytes = objSnapshot.Moto_Ident.slice(); break;
            case 0x6D: arrBytes = arrMain; break;
            case 0x75: arrBytes = arrAdd; break;
            case 0x6F: {
                const addr=ArrayToSend[2]*256+ArrayToSend[3];
                if(legacyRegions&&addr===nVectorAddress&&(strSource===undefined||strSource==="ResetVector")){
                    arrBytes=arrVector;break;
                }
                if(strSource==="ResetVector"||(legacyRegions&&addr>0xFFF8))return false;
                if(strSource==="FirmwareRead"){if(!firmwareRecords?.has(addr))return false;arrBytes=firmwareRecords.get(addr);break;}
                if(strSource==="CANRawRead"){if(!canRawRecords?.has(addr))return false;arrBytes=canRawRecords.get(addr);break;}
                if(strSource==="MDTRead"){if(!mdtRecords?.has(addr))return false;arrBytes=mdtRecords.get(addr);break;}
                if(strSource==="PcbRead"){if(!pcbRecords?.has(addr))return false;arrBytes=pcbRecords.get(addr);break;}
                if(strSource==="LampRead"){if(!lampRecords?.has(addr))return false;arrBytes=lampRecords.get(addr);break;}
                if(strSource==="SensorRead"){if(!sensorRecords?.has(addr))return false;arrBytes=sensorRecords.get(addr);break;}
                if(strSource==="VDCRead"){if(!vdcRecords?.has(addr))return false;arrBytes=vdcRecords.get(addr);break;}
                if(identityRecords?.has(addr)){arrBytes=identityRecords.get(addr);break;}
                if(measurementRecords?.has(addr)){arrBytes=measurementRecords.get(addr);break;}
                if(canRecords?.has(addr)){arrBytes=canRecords.get(addr);break;}
                if(vdcRecords?.has(addr)){arrBytes=vdcRecords.get(addr);break;}
                if(sensorRecords?.has(addr)){arrBytes=sensorRecords.get(addr);break;}
                if(lampRecords?.has(addr)){arrBytes=lampRecords.get(addr);break;}
                if(pcbRecords?.has(addr)){arrBytes=pcbRecords.get(addr);break;}
                if(mdtRecords?.has(addr)){arrBytes=mdtRecords.get(addr);break;}
                if(canRawRecords?.has(addr)){arrBytes=canRawRecords.get(addr);break;}
                if(firmwareRecords?.has(addr)){arrBytes=firmwareRecords.get(addr);break;}
                if(legacyRegions){
                    const r=legacyRegions.find(([base,a])=>addr>=base&&addr+8<=base+a.length);
                    if(!r)return false;
                    arrBytes=r[1].slice(addr-r[0],addr-r[0]+8);break;
                }
                const nAddress = ArrayToSend[2] * 256 + ArrayToSend[3] - (objSnapshot.Tip_Block >= 8 ? 0x8000 : 0);
                if (!arrMOT || nAddress < 0 || nAddress + 8 > arrMOT.length) return false;
                arrBytes = arrMOT.slice(nAddress, nAddress + 8);
                break;
            }
            case 0x6B: {
                const nAddress = ArrayToSend[2] * 256 + ArrayToSend[3];
                if (!arrDump || nAddress + 8 > arrDump.length) return false;
                arrBytes = arrDump.slice(nAddress, nAddress + 8);
                break;
            }
            default: return false;
        }
        arrBytes.forEach((nByte, nIndex) => { ArrayToReceive[nIndex + 1] = nByte; });
        return true;
    };
    Object.defineProperty(fnSimulator,"nResetVectorAddress",{value:nVectorAddress});
    return fnSimulator;
}
