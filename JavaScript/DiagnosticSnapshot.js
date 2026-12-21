"use strict";

// Explicit offline format: raw response bytes, without unused ComBuf[0].
function loadDiagnosticSnapshot(objSnapshot, objIni) {
    const d = objSnapshot;
    if (d?.version === 2) return loadActiveDiagnosticSnapshot(d,objIni);
    if (d?.version === 3) return loadFullDiagnosticSnapshot(d,objIni);
    if (!d || d.version !== 1) throw new RangeError("Snapshot version");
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
        capturedAt:d.capturedAt,objIdentification,DiagIni:objIni,objFormConfig:{},
        Active_Errors_Array:objISO.Active_Errors_Array.slice()};
}

async function readActiveDiagnosticCapture(objISO,objIdent,fnContinue=()=>true) {
    const check=()=>{if (!fnContinue()) throw new Error("Чтение USB/COM отменено");};
    async function read(nCommand,nLength) {
        check();
        const arrIn=new Array(257);
        if (await objISO.executeTransport(nCommand,new Uint8Array(257),arrIn)!==true)
            throw new Error("Ошибка чтения: "+nCommand.toString(16).toUpperCase());
        check();
        const arr=arrIn.slice(1,nLength+1);
        if (!Array.from(arr).every(comByte)) throw new RangeError("Неполный ответ ECU");
        return arr;
    }
    const ReadAllError=await read(0x6D,26);
    const ReadAddError=await read(0x75,16);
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
function supportsFullDiagnostic(nTip) {return [8,9,10].includes(nTip);}
function snapshotConfigWire(d) {return d?.version===3?d.RAMConfig:d?.DumpMOT;}
function snapshotConfigLogical(d) {return d?.version===3?d.RAMConfig.slice(1):d?.DumpMOT;}
function canReadSnapshotConfig(d) {const a=snapshotConfigWire(d);return Boolean(a&&a.length%8===0);}

function loadFullDiagnosticSnapshot(d,objIni) {
    if(!d||d.version!==3||d.capture!=="full"||!supportsFullDiagnostic(d.Tip_Block)||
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
    const DumpMOT=arrRAM.slice(1);
    const objMasks=DSCConfigLoad(DumpMOT,d.Tip_Block);
    const objFormConfig=View_SKU_CFG(DumpMOT,d.Tip_Block,undefined,objIni,0);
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
        Adr_PassEr_H:objFullProfile.Adr_PassEr_H,Adr_TimeErr_H:objFullProfile.Adr_TimeErr_H,
        Adr_Last_Er_H:objFullProfile.Adr_Last_Er_H,Adr_CntErr_H:objFullProfile.Adr_CntErr_H,
        Adr_CorrKdec_H:objFullProfile.Adr_CorrKdec_H,Image_Err_Num:26,Const_Image_Err_Old:16,
        objIdentification:{...active.objIdentification,...objMasks},
        objVehicle:decodeVehicleIdentification(DumpMOT),objNumbers:ReadNumber(arrEEPROM,objIni),
        Vehicle_StateAGS:DumpMOT[222],Vehicle_StateSAS:DumpMOT[223],nStopConfig:DumpMOT[7]};
    // No invented measurements / firmware records / bytes beyond the captured EEPROM.
    for(let Tag=0;Tag<27;Tag++)new TFormError({...objData,Tag}).FormShow();
    return objData;
}

async function readFullDiagnosticCapture(objISO,objIdent,fnContinue=()=>true,fnProgress=()=>{}) {
    if(!supportsFullDiagnostic(objIdent?.Tip_Block))throw new RangeError("Полный снимок: только Tip_Block 8/9/10");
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

// One queued read-only transaction. Full dump avoids presenting unread bytes as zero.
function acquireDiagnosticSnapshot(objISO, objConfig, objIni) {
    return objISO.enqueueCommand(async () => {
        if (objConfig.version===3) {
            objISO.Fl_ATTime=false;
            const raw=await readFullDiagnosticCapture(objISO,objConfig.objIdentification);
            const objData=loadDiagnosticSnapshot({...raw,capturedAt:objConfig.capturedAt,captureStartedAt:objConfig.captureStartedAt},objIni);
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
    return async (Command_Name, ArrayToSend, ArrayToReceive) => {
        let arrBytes;
        switch (Command_Name) {
            case 0x72: if (!Array.isArray(objSnapshot.Moto_Ident)) return false; arrBytes = objSnapshot.Moto_Ident.slice(); break;
            case 0x6D: arrBytes = arrMain; break;
            case 0x75: arrBytes = arrAdd; break;
            case 0x6F: {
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
}
