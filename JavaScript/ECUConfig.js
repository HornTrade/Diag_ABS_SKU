"use strict";

// DumpMOT is a separate memory image, never inferred from DumpEPROM.
function DSCConfigLoad(DumpMOT, Tip_Block) {
    if (!Array.isArray(DumpMOT) && !ArrayBuffer.isView(DumpMOT)) throw new TypeError("DumpMOT");
    const byte = n => {
        const v = DumpMOT[n];
        if (!Number.isInteger(v) || v < 0 || v > 255) throw new RangeError("DumpMOT[" + n + "]");
        return v;
    };
    const obj = {Def_Config_3: byte(30), Sens_Config: byte(31), Mod_Config: byte(32),
        DSC_Config_1: byte(35), DSC_Config_2: byte(36), DSC_Config_3: byte(58)};
    if (Tip_Block < 8) {
        if (obj.Sens_Config === 255) obj.Sens_Config = 15;
        if (obj.Mod_Config === 255) obj.Mod_Config = 15;
        if ([obj.DSC_Config_1,obj.DSC_Config_2,obj.DSC_Config_3].every(n => n === 255)) {
            obj.DSC_Config_1 = obj.DSC_Config_2 = obj.DSC_Config_3 = 0;
        }
    }
    obj.NumCh_Block = obj.Sens_Config === 63 ? 6 : 4;
    for (const [strKey,n] of Object.entries({ADRE_Y_M:106,ADRE_M_M:107,ADRE_NH:108,ADRE_NL:109,ADRE_Lot_M:361})) {
        if (n < DumpMOT.length) obj[strKey] = byte(n);
    }
    if (DumpMOT.length > 105) {
        obj.arrChangeDate = [byte(102),byte(101),byte(100)];
        obj.nChangeCode = byte(103)*65536 + byte(104)*256 + byte(105);
    }
    return obj;
}

function applyErrorMasks(ChIm, objMasks, Tip_Block, Tip_CPU) {
    if (!objMasks || !(Tip_Block > 3 || Tip_CPU === 21 || Tip_CPU === 2)) return ChIm;
    for (const [strKey,arrTags] of [["Sens_Config",[0,1,2,3,17,18]],["Mod_Config",[6,7,8,9,19,20]]]) {
        arrTags.forEach((Tag,n) => { if (!(objMasks[strKey] & (1 << n))) ChIm[Tag] = 0; });
    }
    if (!(objMasks.DSC_Config_3 & 2)) ChIm[24] = 0;
    if (!(objMasks.DSC_Config_2 & 128)) ChIm[25] = 0;
    for (const [Tag,nMask] of [[23,16],[22,32],[26,64]]) {
        if (!ChIm[24] || !(objMasks.DSC_Config_2 & nMask)) ChIm[Tag] = 0;
    }
    return ChIm;
}

// Shared availability rules for both diagnostic views.
function errorAvailability(d) {
    const arr = new Uint8Array(27);
    if (!d.bOfflineSnapshot && !d.Com_Connected_F) return arr;
    const c = d.objConfig || {};
    const mapChecks = {10:32,11:33,16:39,22:82,23:54,24:85,25:83,26:84};
    for (let Tag = 0; Tag < 27; Tag++) {
        if (Tag > d.Image_Err_Num || (Tag >= 17 && Tag <= 20 && d.Image_Err_Num === d.Const_Image_Err_Old) ||
            (Tag >= 17 && d.Tip_Block <= 3) || (mapChecks[Tag] && !c[`CheckBox${mapChecks[Tag]}`]) ||
            (Tag === 14 && !c.CheckBox38 && !c.CheckBox49) ||
            (Tag === 13 && c.RadioGroup1 !== 2 && !c.CheckBox49) ||
            (Tag === 21 && c.RadioGroup9 === 2)) continue;
        arr[Tag] = 1;
    }
    return applyErrorMasks(arr, d.objMasks, d.Tip_Block, d.Tip_CPU);
}

// Offline decoding of Moto_Ident ($72), without Delphi's unused buffer index 0.
function decodeMoto_Ident(ComAdapter, arrResponse, DiagIni) {
    if (![1, 2, 3].includes(ComAdapter)) throw new RangeError("Moto_Ident: ComAdapter");
    if (!Array.isArray(arrResponse) || !arrResponse.every(n => Number.isInteger(n) && n >= 0 && n <= 255) || Array.from(arrResponse).includes(undefined)) throw new RangeError("Moto_Ident: bytes");
    if (arrResponse.length !== 5 && !(ComAdapter === 1 && arrResponse.length === 6)) throw new RangeError("Moto_Ident: length");
    const [KeyByte1, KeyByte2, KeyByte3] = arrResponse.slice(-3);
    const objResult = {KeyByte1, KeyByte2, KeyByte3};
    if (ComAdapter === 2) {
        if (!DiagIni || typeof DiagIni.ReadInteger !== "function") throw new TypeError("Moto_Ident: DiagIni");
        if (KeyByte1 === 169 && KeyByte2 === 123) throw new Error("Moto_Ident: Com_Baudrate_Fail");
        objResult.Plata_SKU_DUE = false;
        for (const Tip_Block of [8, 9, 10]) {
            const strSection = `v${Tip_Block}Key`;
            if (KeyByte2 === DiagIni.ReadInteger(strSection, "KeyByte2", 1) && KeyByte3 === DiagIni.ReadInteger(strSection, "KeyByte3", 1)) {
                objResult.Tip_Block = Tip_Block;
                return objResult;
            }
        }
        objResult.Plata_SKU_DUE = KeyByte2 === 70 && KeyByte3 === 24;
        objResult.Tip_Block = objResult.Plata_SKU_DUE ? 8 : 6;
    }
    return objResult;
}

// Read-only compatibility check from Set_Security; never grants write access.
function KeyTest(Tip_Block, objIdentification, DiagIni) {
    const i = objIdentification;
    if (!i || !DiagIni || ![i.KeyByte1,i.KeyByte2,i.KeyByte3].every(n => Number.isInteger(n) && n >= 0 && n <= 255)) return null;
    const match = strSection => [1,2,3].every(n => i[`KeyByte${n}`] === DiagIni.ReadInteger(strSection, `KeyByte${n}`, 1));
    if (Tip_Block < 8) return match("Key") || match("nKey");
    return (i.KeyByte1 === DiagIni.ReadInteger("Key", "KeyByte1", 1) && i.KeyByte2 === 70 && i.KeyByte3 === 24) ||
        ["v8Key","v9Key","v10Key"].some(match);
}

// View_SKU_CFG: contiguous VIN, commissioning code and modification bytes.
// Keep the raw bytes separately; erased/non-printable VIN is not a vehicle identity.
function decodeVehicleIdentification(DumpMOT) {
    const objVehicle = {};
    const byte = n => Number.isInteger(DumpMOT?.[n]) && DumpMOT[n] >= 0 && DumpMOT[n] <= 255;
    const range = (nOffset, nLength) => {
        const arr = Array.from({length:nLength}, (_, n) => nOffset+n);
        return arr.every(byte) ? arr.map(n => DumpMOT[n]) : undefined;
    };
    const arrVIN = range(224, 17);
    if (arrVIN) {
        objVehicle.Vehicle_VIN_Data = arrVIN;
        const strVIN = String.fromCharCode(...arrVIN);
        objVehicle.Vehicle_VIN = /^[A-Z0-9]{17}$/.test(strVIN) ? strVIN : "";
        const str = objVehicle.Vehicle_VIN;
        objVehicle.VIN_Manuf = str.slice(0,3);
        objVehicle.VIN_Model = str.slice(3,7);
        objVehicle.VIN_Engine = str.slice(7,9);
        objVehicle.VIN_Year = str.slice(9,10);
        objVehicle.VIN_Num = str.slice(10,17);
    }
    if (byte(241)) objVehicle.SetCod = DumpMOT[241];
    const arrModif = range(348, 12);
    if (arrModif) {
        objVehicle.Vehicle_Modif_Data = arrModif;
        const arrText = arrModif.slice();
        while (arrText.length && [0,32].includes(arrText.at(-1))) arrText.pop();
        // Delphi 7 source uses ANSI Russian strings. No embedded control bytes; FF is also CP1251 "я".
        objVehicle.Vehicle_Modification = !arrModif.every(n => n === 255) && arrText.every(n => n >= 32 && n !== 127 && n !== 152)
            ? new TextDecoder("windows-1251").decode(Uint8Array.from(arrText)) : "";
    }
    return objVehicle;
}

// Config_Fail: literal source case tables; no inference from normalized DSC masks.
// Unknown case or absent byte is not a successful match.
function checkConfig_Fail(DumpMOT) {
    const arr = [31,32,33].map(n => DumpMOT?.[n]);
    if (!arr.every(n => Number.isInteger(n) && n >= 0 && n <= 255)) return {Config_Fail:null};
    const [Sens_Config, nModByte, nCode] = arr;
    const arrSensors = [null,3,12,15,15,15,15,63,63,63,63,63,63];
    const arrModulators = [null,1,12,12,13,7,15,13,15,29,61,31,63];
    const nExpectedSens = nCode === 255 ? 255 : arrSensors[nCode];
    const nExpectedMod = nCode === 255 ? 255 : arrModulators[nCode];
    const Mod_Config = nModByte & 63;
    if (nExpectedSens == null) return {Config_Fail:null, nCode, Sens_Config, Mod_Config};
    const bSensorMismatch = Sens_Config !== nExpectedSens;
    const bModMismatch = Mod_Config !== nExpectedMod;
    return {Config_Fail:bSensorMismatch || bModMismatch, nCode, Sens_Config, Mod_Config,
        nExpectedSens, nExpectedMod, bSensorMismatch, bModMismatch};
}

// ReadNumber / LoadATEPROMString: fixed-length ANSI fields in the EEPROM image.
// A complete erased or unrepresentable field is not a known serial number.
function decodeDiagnosticText(arrBytes) {
    if (!arrBytes?.length || !Array.from(arrBytes).every(n => Number.isInteger(n) && n >= 0 && n <= 255))
        return "";
    if (Array.from(arrBytes).every(n => n === 255)) return "";
    const arr = Array.from(arrBytes);
    while (arr.length && (arr.at(-1) === 0 || arr.at(-1) === 32)) arr.pop();
    if (arr.some(n => n < 32 || n === 127 || n === 152)) return "";
    return new TextDecoder("windows-1251").decode(Uint8Array.from(arr)).trim();
}

function LoadATEPROMString(DumpEPROM, adrEPROM, nLength = 8) {
    if (!Number.isInteger(adrEPROM) || adrEPROM < 0 ||
        ![8,16].includes(nLength) || adrEPROM + nLength > (DumpEPROM?.length ?? 0)) return "";
    return decodeDiagnosticText(DumpEPROM.slice(adrEPROM,adrEPROM + nLength));
}

// Original Param keys/defaults from TForm1.ReadNumber, no writes to EEPROM.
function ReadNumber(DumpEPROM, DiagIni) {
    const objNumbers = {};
    for (const [strName,nDefault,nLength] of [
        ["Model",0x400,16],["VehNum",0x410,16],["DateSet",0x420,8],["PlaceSet",0x428,8],
        ["NumSS1",0x430,8],["NumSS2",0x438,8],["NumSS3",0x440,8],["NumSS4",0x448,8],
        ["NumMD1",0x450,8],["NumMD2",0x458,8],["NumMD3",0x460,8],["NumMD4",0x468,8],
        ["NumPK",0x470,8],["NumDIF",0x478,8]
    ]) {
        const strAddress = DiagIni?.ReadString("Param",strName,"").trim() || "";
        const nAddress = !strAddress ? nDefault :
            /^\$[0-9a-f]+$/i.test(strAddress) ? Number.parseInt(strAddress.slice(1),16) :
            /^0x[0-9a-f]+$/i.test(strAddress) ? Number.parseInt(strAddress.slice(2),16) :
            /^\d+$/.test(strAddress) ? Number(strAddress) : NaN;
        const strValue = LoadATEPROMString(DumpEPROM,nAddress,nLength);
        if (strValue) objNumbers[strName] = strValue;
    }
    return objNumbers;
}

// ReadFPROT / Test_VAR7 / PGM_Osc: only supplied, separate response records.
// ReadFPROT uses the new CRC branch from block 7; ViewInfo uses it from block 8.
// Do not silently reinterpret MC1/MC2 as PA/STM on block 7.
function decodeFirmwareInfo(objFirmware, Tip_Block) {
    if (objFirmware === undefined) return {};
    if (!objFirmware || typeof objFirmware !== "object" || Array.isArray(objFirmware))
        throw new RangeError("objFirmware");
    const arr = (strName,nLength) => {
        const a = objFirmware[strName];
        if (a === undefined) return undefined;
        if (!Array.isArray(a) || a.length !== nLength ||
            !Array.from(a).every(n => Number.isInteger(n) && n >= 0 && n <= 255))
            throw new RangeError("objFirmware." + strName);
        return a.slice();
    };
    const arrHeader = arr("Adress_Ident",128);
    const arrSum = arr("CheckSumRomBlock",8);
    const arrVAR7 = arr("Test_VAR7",8);
    const arrCRC = arr("CRC32_MC3",8);
    const arrPA = arr("TRIM_PA_ICS_C3",8);
    const arrSTM = arr("CRC_pgm_MC3",4);
    const arrLegacyPA = arr("CRC_pgm_MC2",4);
    const V_PO_PA = objFirmware.V_PO_PA;
    if (V_PO_PA !== undefined && (!Number.isInteger(V_PO_PA) || V_PO_PA < 0 || V_PO_PA > 255))
        throw new RangeError("objFirmware.V_PO_PA");
    const obj = {};
    const hex = a => a.map(ByteToHexStr).join("");
    if (Tip_Block < 8) {
        if (arrHeader) {
            obj.VER_PO = arrHeader[33];
            obj.V_PO_DZ = arrHeader[38];
        }
        if (arrSum) obj.CheckSumRom = arrSum[0]*65536+arrSum[1]*256+arrSum[2];
        if (arrVAR7) obj.V_PO_STM = arrVAR7[5];
        // Direct legacy values are optional, needed where source reads are ambiguous (block 7).
        if (arrPA && Tip_Block < 7) {
            obj.V_PO_PA = arrPA[5];
            obj.CRC_PA = hex(arrPA.slice(0,4));
        } else {
            if (V_PO_PA !== undefined) obj.V_PO_PA = V_PO_PA;
            if (arrLegacyPA) obj.CRC_PA = hex(arrLegacyPA);
        }
        if (arrCRC && Tip_Block < 7) obj.CRC_STM = hex(arrCRC.slice(0,4));
        else if (arrSTM) obj.CRC_STM = hex(arrSTM);
    } else {
        if (arrVAR7) {
            obj.ECU_PO_MC1 = arrVAR7[5];
            obj.ECU_PO_MC2 = arrVAR7[6];
            obj.ECU_Ver_PO = arrVAR7[7];
        }
        if (arrCRC) {
            obj.PGM_CRC_MC1 = hex(arrCRC.slice(0,4));
            obj.PGM_CRC_MC2 = hex(arrCRC.slice(4,8));
        }
    }
    return obj;
}

// View_AGS_CFG / View_SAS_CFG: first 200 bytes plus the separate sector tail.
// All fields refer to the sensor's memory, never to DumpMOT or DumpEPROM.
const objSensorNames = {
    AGS:{crc:386,waf:387,lot:392,rev:390,dev:388,flash:389,page:391,
        adui:393,icm:417,writeCnt:618,ver:394,pgm:395,num:397,date:396,liveCRC:383,
        config:424,checks:[320,321,322,323,324,325,326],offsets:[407,408,409,410,411,412]},
    SAS:{crc:442,waf:435,lot:436,rev:434,dev:433,flash:443,page:444,
        adui:432,writeCnt:683,ver:437,pgm:438,num:440,date:439,liveCRC:430,
        config:454,checks:[338,339],offsets:[447,448]}
};

function decodeSensorConfig(strSensor, objRaw) {
    const n = objSensorNames[strSensor];
    const arrRecord = (strKey, arrLengths) => {
        const a = objRaw[strSensor+"_"+strKey];
        if (a === undefined) return undefined;
        if (!Array.isArray(a) || !arrLengths.includes(a.length) ||
            !Array.from(a).every(v=>Number.isInteger(v) && v>=0 && v<=255))
            throw new RangeError(strSensor+"_"+strKey);
        return a.slice();
    };
    const arrCFG = arrRecord("CFG_Buff",[200,1024]);
    const arrTail = arrRecord("CFG_Tail",[8]);
    const arrLive = arrRecord("PGM_CRC",[4]);
    if (arrTail && (!arrCFG || arrCFG.length !== 200)) throw new RangeError(strSensor+"_CFG_Tail without 200-byte head");
    const bConfig = Boolean(arrCFG && ![0,255].some(v=>arrCFG.slice(0,200).every(x=>x===v)));
    const objFields = {};
    const edit = (i,v) => {objFields["Edit"+i]={Text:String(v)};};
    const hex = a => "0x"+a.map(ByteToHexStr).join("");
    const obj = {bConfig, bPresent:Boolean(arrCFG||arrLive),objFields};
    if (arrLive) edit(n.liveCRC,hex(arrLive));
    if (!bConfig) return obj;
    const word = a => arrCFG[a]+arrCFG[a+1]*256;
    const signed = a => word(a)>=32768 ? word(a)-65536 : word(a);
    const textAt = (a,len) => decodeDiagnosticText(arrCFG.slice(a,a+len));
    const tail = arrCFG.length===1024 ? arrCFG.slice(1016,1024) : arrTail;
    if (tail) {
        edit(n.crc,hex(tail.slice(4)));
        objFields["Label"+n.writeCnt]={Caption:String(tail[0]+tail[1]*256+tail[2]*65536+tail[3]*16777216)};
    }
    edit(n.waf,hex(arrCFG.slice(0x20,0x25)));
    // Source skips bytes <32 in lot number, then renders printable CP1251.
    edit(n.lot,decodeDiagnosticText(arrCFG.slice(0x25,0x2c).filter(v=>v>31)));
    edit(n.rev,ByteToHexStr(arrCFG[0x41]>>>4)+"."+ByteToHexStr(arrCFG[0x40]>>>4));
    edit(n.dev,"0x"+ByteToHexStr(arrCFG[0x43])+ByteToHexStr(arrCFG[0x42]));
    edit(n.flash,word(0x44)); edit(n.page,word(0x46));
    edit(n.adui,textAt(0x60,15));
    if (n.icm) edit(n.icm,textAt(0x90,8));
    const strYear = a => "20"+String(arrCFG[a+2]*10+arrCFG[a+3]);
    edit(n.ver,arrCFG[0x14]+"."+arrCFG[0x10]+"."+strYear(0x10));
    // In Delphi reading the live CRC overwrites the stored program CRC at 0x18.
    edit(n.pgm,hex(arrLive || arrCFG.slice(0x18,0x1c)));
    edit(n.num,arrCFG[7]+"."+(arrCFG[4]+arrCFG[5]*256+arrCFG[6]*65536));
    edit(n.date,arrCFG[0]+"."+strYear(0));
    const B = arrCFG[0x50];
    edit(n.config,B);
    n.checks.forEach((i,j)=>{objFields["CheckBox"+i]={Checked:Boolean(B&(1<<(strSensor==="AGS"?j:j+1)))};});
    const arrOffset = strSensor==="AGS" ? [0x70,0x74,0x78,0x80,0x84,0x88] : [0x70,0x74];
    arrOffset.forEach((a,j)=>edit(n.offsets[j],strSensor==="SAS" ? word(a) :
        (j<3 ? signed(a)/Math.PI*180/8192 : signed(a)/2048).toFixed(2)));
    return obj;
}

function View_AGS_CFG(objRaw) { return decodeSensorConfig("AGS",objRaw); }
function View_SAS_CFG(objRaw) { return decodeSensorConfig("SAS",objRaw); }

function decodeSensors(objRaw, Tip_Block) {
    if (objRaw === undefined) return undefined;
    if (!objRaw || typeof objRaw!=="object" || Array.isArray(objRaw)) throw new RangeError("objSensors");
    if (![8,9].includes(Tip_Block)) throw new RangeError("objSensors: Tip_Block 8/9");
    const obj = {AGS:View_AGS_CFG(objRaw),SAS:View_SAS_CFG(objRaw)};
    if (objRaw.Test_VAR9 !== undefined) {
        const a = objRaw.Test_VAR9;
        if (!Array.isArray(a) || a.length!==8 || !Array.from(a).every(v=>Number.isInteger(v)&&v>=0&&v<=255))
            throw new RangeError("Test_VAR9");
        const [AGS_Err_Hi,AGS_Err_Lo,AGS_CFG1_B0,SAS_Err_Hi,SAS_Err_Lo,AGS_STM_TEMP,AGS_IAM_TEMP] = a;
        obj.objRuntime = {AGS_Err_Hi,AGS_Err_Lo,AGS_CFG1_B0,SAS_Err_Hi,SAS_Err_Lo,AGS_STM_TEMP,AGS_IAM_TEMP};
    }
    if (objRaw.DSC_Flags6 !== undefined) {
        const v=objRaw.DSC_Flags6;
        if (!Number.isInteger(v)||v<0||v>255) throw new RangeError("DSC_Flags6");
        obj.DSC_Flags6=v;
    }
    return obj;
}

// All displayed sensor values are snapshot values, not editable configuration.
function sensorViewFields(strSensor,objSensors,arrErrors) {
    const n=objSensorNames[strSensor], s=objSensors?.[strSensor], r=objSensors?.objRuntime;
    const objFields={};
    for (const k of ["crc","waf","lot","rev","dev","flash","page","adui","icm","ver","pgm","num","date","liveCRC","config"]) {
        if (n[k]) objFields["Edit"+n[k]]={Text:""};
    }
    for (const i of n.offsets) objFields["Edit"+i]={Text:""};
    for (const i of n.checks) objFields["CheckBox"+i]={Checked:false};
    objFields["Label"+n.writeCnt]={Caption:"------"};
    Object.assign(objFields,s?.objFields);
    const arrRuntime = strSensor==="AGS" ? [[406,"AGS_Err_Lo"],[413,"AGS_Err_Hi"],[414,"AGS_CFG1_B0"],
        [416,"AGS_STM_TEMP"],[415,"AGS_IAM_TEMP"]] : [[445,"SAS_Err_Lo"],[446,"SAS_Err_Hi"]];
    for (const [i,k] of arrRuntime) {
        objFields["Edit"+i]={Text:r ? String(r[k]) : ""};
        if (k.includes("_Err_")) objFields["Edit"+i].Color=r && r[k] ? "clred" : "clwindow";
    }
    const bPresent=Boolean(s?.bPresent||r);
    const nError=arrErrors?.[strSensor==="AGS"?23:22];
    const bError=bPresent && Number.isInteger(nError) && Boolean(nError&1);
    objFields[strSensor==="AGS"?"Label640":"Label686"]={
        Caption:!bPresent||!Number.isInteger(nError)?"Нет данных":bError?"Снимок: ошибка связи":"Снимок: связь",
        Color:!bPresent||!Number.isInteger(nError)?"clbtnface":bError?"clred":"cllime"
    };
    return objFields;
}

// Runtime read records, independent of configuration and stored sensor offsets.
// The explicit snapshot fields contain eight-byte responses without ComBuf[0].
function decodeMeasurements(objRaw, Tip_Block) {
    if (objRaw === undefined) return undefined;
    if (!objRaw || typeof objRaw !== "object" || Array.isArray(objRaw)) throw new RangeError("objMeasurements");
    if (Tip_Block <= 3) throw new RangeError("objMeasurements: Tip_Block > 3");
    const arr = strName => {
        const a=objRaw[strName];
        if (a===undefined) return undefined;
        if (!Array.isArray(a)||a.length!==8||!Array.from(a).every(v=>Number.isInteger(v)&&v>=0&&v<=255))
            throw new RangeError("objMeasurements."+strName);
        return a.slice();
    };
    const obj={};
    const word=(a,n)=>a[n]*256+a[n+1];
    const signed=(a,n)=>word(a,n)>=32768?word(a,n)-65536:word(a,n);
    // TFormISO.ReadAGS: two independent RAM responses.
    const a0=arr("ReadAGS_0"), a1=arr("ReadAGS_1");
    if (a0) ["Omega_X","Omega_Y","Omega_Z","Accel_X"].forEach((k,n)=>obj[k]=signed(a0,n*2));
    if (a1) {
        ["Accel_Y","Accel_Z","Steering_Angle"].forEach((k,n)=>obj[k]=signed(a1,n*2));
        obj.STM_AGS_Status=a1[6];
    }
    // TFormISO.ReadEBS22.
    const b=arr("ReadEBS22");
    if (b) {
        ["EBS22_Status1","EBS22_Status2","EBS22_Status3","EBS22_Status4"].forEach((k,n)=>obj[k]=b[n]);
        obj.EBS22_AxleLoadSum=word(b,4);
        obj.Trailer_Num=b[6];obj.EBS22_Cnt=b[7];
    }
    // VDCTestVAR block 2: EBS25; block 3: speed, CAN wiring and demanded pressure.
    const c=arr("VDCTestVAR2"),d=arr("VDCTestVAR3"),e=arr("Test_VAR8"),f=arr("AdrStop");
    if (c) ["Trailer_Press_1L","Trailer_Press_1R","Trailer_Press_2L","Trailer_Press_2R",
        "Trailer_Press_3L","Trailer_Press_3R","EBS25_Status5","EBS25_Cnt"].forEach((k,n)=>obj[k]=c[n]);
    if (d) {
        obj.TrainMass=word(d,0);obj.FrontInPress=d[2];obj.RearInPress=d[3];
        obj.Trailer_Speed=word(d,4);obj.CANT_Mode=d[6];obj.Trailer_Press=d[7];
    }
    if (e) {
        obj.SelfTun_Engine_Loss_K1=e[0];obj.SelfTun_Engine_Loss_K2=e[1];
        if (Tip_Block>=8) obj.SelfTun_Engine_PTxx=e[2];
        obj.TCO_KoefRear=word(e,3);obj.Pcb_Test_BrPS_Val=e[5];
        obj.EBS21_Status1=e[6];obj.EBS21_Status2=e[7];
    }
    // LampOscRead, AdrStop response. TrailerPress and Trailer_Press are distinct.
    if (f) {obj.StopPress=f[0];obj.BrakeDemand=f[2];obj.TrailerPress=f[3];}

    // ReadCANVAR, ReadCAN_TCO and independent ReadCANVAR2 RAM responses.
    const aCAN=arr("ReadCANVAR"), aTCO=arr("ReadCAN_TCO"), aHDRH=arr("ReadCANVAR2_0");
    const aTorque=arr("ReadCANVAR2_2"), aVar4=arr("CAN_VAR4"), aVar5=arr("CAN_VAR5");
    if (aCAN) ["CAN_AirPress_1","CAN_AirPress_2","CAN_Driver","CAN_Torque","CAN_Taxo",
        "CAN_Accelerator","CAN_CruCon_Status","CAN_CCVS_Speed"].forEach((k,n)=>obj[k]=aCAN[n]);
    if (aTCO) {
        obj.CAN_TCO1_Taxo=word(aTCO,0);obj.CAN_TCO1_Speed=word(aTCO,2);
        obj.CAN_TCO1_Status=aTCO[4];obj.CAN_ASC1_Status=aTCO[5];obj.EC1_RefTorque=word(aTCO,6);
    }
    if (aHDRH) {
        // DWORD unsigned: arithmetic, not signed JavaScript bitwise operations.
        obj.CAN_HDRH_Distance=aHDRH[0]*16777216+aHDRH[1]*65536+word(aHDRH,2);
        obj.CAN_AmbientAir=word(aHDRH,4);
        obj.CAN_PGN_Find=aHDRH[6];obj.CAN_PGN_Tout=aHDRH[7];
        ["ASC4","TCO1","CCVS","EEC2","EEC1","AMB","VDHR","AIR1"].forEach((k,n)=>{
            obj["Find_"+k]=Boolean(aHDRH[6]&(1<<n));
            obj["Tout_"+k]=Boolean(aHDRH[7]&(1<<n));
        });
    }
    if (aTorque) {
        obj.Validity_Flags=aTorque[1];obj.FrontAxle_Load=word(aTorque,2);
        obj.Engine_Torque_Nm=word(aTorque,4);obj.Truck_Mass_ECAS=word(aTorque,6);
    }
    if (aVar4) ["CAN_EBC1_B3","CAN_EBC1_B6","CAN_EBC1_B7","CAN_EBC1_Adr","CAN_Flags7",
        "PGN_FF23_Ubat","PGN_FF22_Fuel","DSC_Flags5"].forEach((k,n)=>obj[k]=aVar4[n]);
    if (aVar5) {
        ["PGN_FF20_Status1","PGN_FF20_Status2","PGN_FF21_Status1","PGN_FF22_AIR1",
            "PGN_FF22_AIR2","PGN_FF22_Temp"].forEach((k,n)=>obj[k]=aVar5[n]);
        obj.PGN_FF22_Taxo=word(aVar5,6);
    }
    // ReadVDCTestVAR blocks 1, 4, 5, 6, 7 and the remaining ReadCANVAR2 replies.
    const aVDC1=arr("VDCTestVAR1"),aVDC4=arr("VDCTestVAR4"),aVDC5=arr("Test_VAR5"),
        aVDC6=arr("Test_VAR6"),aVDC7=arr("Test_VAR7"),aHDRH1=arr("ReadCANVAR2_1"),aVar6=arr("CAN_VAR6");
    if (aVDC1) {
        obj.TCO_Koef=word(aVDC1,0);obj.CAN_CCVS_Status=aVDC1[2];obj.Config_Cnt=word(aVDC1,3);
        obj.RearAxle_Load=word(aVDC1,5);obj.Gear_Num=aVDC1[7];
    }
    if (aVDC4) {
        obj.Mass_Break_Est=word(aVDC4,0);obj.EBL_REG_Koef=aVDC4[2];obj.Hitch_Fz=word(aVDC4,3);
        obj.Mass_Engine_Est=word(aVDC4,5);obj.Load_Koef=aVDC4[7];
    }
    if (aVDC5) {
        obj.SelfTun_PeakTorque=word(aVDC5,0);obj.SelfTun_Break_KP=aVDC5[2];obj.Brake_Time1=aVDC5[3];
        if (Tip_Block<8) {obj.Brake_Deccel1=aVDC5[4];obj.SelfTun_Engine_PTxx=aVDC5[5];}
        else obj.Brake_Deccel1=word(aVDC5,4);
        obj.Engine_TorqueLoss=word(aVDC5,6);
    }
    if (aVDC6) {
        const n=word(aVDC6,0);
        obj.Below_SensPress=n<32768?n:0;
        obj.DSC_Flags4s=aVDC6[2];obj.Engine_PercentLoss=aVDC6[3];
        obj.SAS_Zero_Angle=signed(aVDC6,4);obj.EC1_PeakTorque=word(aVDC6,6);
    }
    if (aVDC7) {
        obj.TCO_KoefFront=word(aVDC7,0);obj.PS_CAN_SA=aVDC7[2];
        obj.DSC_Flags1s=aVDC7[3];obj.ECAS_PS_Offset=aVDC7[4];
    }
    if (aHDRH1) {
        obj.BellowPress=word(aHDRH1,0);obj.EC1_TaxoPoint1=word(aHDRH1,2);
        obj.EC1_TorquePoint1=aHDRH1[4];obj.EC1_TorquePoint5=aHDRH1[5];obj.EC1_TaxoPoint2=word(aHDRH1,6);
    }
    if (aVar6) {
        obj.CAN_Gear_State=aVar6[0];obj.CAN_Gear_Num=aVar6[1];obj.CAN_Gear_OutTaxo=word(aVar6,2);
        obj.Door_Status=aVar6[4];obj.CAN_DC1_Adr=aVar6[5];
        obj.Load_Brake_Num=aVar6[6];obj.Load_Engine_Num=aVar6[7];
    }
    // Delphi writes TCO_Koef in ReadVDCTestVAR but reads a different word
    // TCO_Gear_Koef in VDCTestVAROsc. Do not invent an alias with an unknown source.
    if (objRaw.TCO_Gear_Koef!==undefined) {
        const n=objRaw.TCO_Gear_Koef;
        if (!Number.isInteger(n)||n<0||n>65535) throw new RangeError("objMeasurements.TCO_Gear_Koef");
        obj.TCO_Gear_Koef=n;
    }
    return obj;
}

const arrAGSOscEdits=[35,81,82,83,84,85,86,87];
const arrTrailerOscEdits=[133,134,135,136,137,138,145,179,180,181,182,183,184,185,186,187,205,422,423];
const arrTrailerOscLabels=[354,356,357,358,359,360,370,436,439,442,657,658,659];

function AGSOscFields(objMeasurements) {
    const m=objMeasurements||{},objFields={};
    const fnOmega=n=>n/Math.PI*180/8192, fnAccel=n=>n/2048;
    const arr=[["Omega_X",fnOmega,2],["Omega_Y",fnOmega,2],["Omega_Z",fnOmega,2],
        ["Accel_X",fnAccel,2],["Accel_Y",fnAccel,2],["Accel_Z",fnAccel,2],
        ["Steering_Angle",n=>n/Math.PI*180/1024,1],["STM_AGS_Status",n=>n,0]];
    arr.forEach(([k,fnConvert,nDigits],i)=>{
        objFields["Edit"+arrAGSOscEdits[i]]={Text:Number.isInteger(m[k])?fnConvert(m[k]).toFixed(nDigits):""};
    });
    return objFields;
}

function TrailerOscFields(objMeasurements,bCAN) {
    const m=objMeasurements||{},objFields={GroupBox94:{Visible:Boolean(bCAN)}};
    const strUnknown="нет информации";
    for (const n of arrTrailerOscEdits) objFields["Edit"+n]={Text:""};
    for (const n of arrTrailerOscLabels) objFields["Label"+n]={Caption:n===370?"":strUnknown,Color:"clbtnface"};
    if (!bCAN) return objFields;
    const has=k=>Number.isInteger(m[k]);
    const edit=(n,k,fn=String)=>{if(has(k))objFields["Edit"+n].Text=fn(m[k]);};
    const label=(n,str,color="clbtnface")=>{objFields["Label"+n]={Caption:str,Color:color};};
    const bits=(n,k,nShift,arrCaptions,nColor,strColor)=>{
        if (!has(k)) return;
        const v=(m[k]>>>nShift)&3;
        label(n,arrCaptions[v],v===nColor?strColor:"clbtnface");
    };
    const arrActive=["не активно","активно","не исправно",strUnknown];
    const arrSwitch=["OFF","ON","Error","недоступно"];
    const arrEnabled=["Disabled","Enabled","Error","недоступно"];
    const arrTrailers=["не определен","Определен прицеп 1","Определены прицепы 1 и 2",
        "Определены прицепы 1 и 2 и 3","Определены прицепы 1 и 2 и 3 и 4",
        "Определены прицепы 1 и 2 и 3 и 4 и 5"];
    if (has("Trailer_Num")) label(354,arrTrailers[m.Trailer_Num]??strUnknown);
    for (const [n,k] of [[133,"EBS22_Status1"],[134,"EBS22_Status2"],[135,"EBS22_Status3"],[136,"EBS22_Status4"],
        [138,"EBS22_Cnt"],[185,"EBS25_Cnt"],[186,"EBS25_Status5"],[422,"EBS21_Status1"],[423,"EBS21_Status2"]]) edit(n,k);
    edit(137,"EBS22_AxleLoadSum",v=>v<0xfe00?String(v):"недоступно");
    edit(187,"Trailer_Speed",v=>v<0xfe00?(v/256).toFixed(1):"недоступно");
    bits(356,"EBS22_Status1",0,arrActive,2,"clred");
    bits(357,"EBS22_Status1",4,arrActive);
    // The source intentionally reads the same 0x0C mask for Label358 and Label359.
    bits(358,"EBS22_Status2",2,["исправно","исправно","не исправно",strUnknown],2,"clred");
    bits(359,"EBS22_Status2",2,arrSwitch,1,"clred");
    bits(360,"EBS22_Status2",4,arrSwitch,1,"clyellow");
    bits(657,"EBS21_Status1",0,arrActive,2,"clred");
    bits(658,"EBS21_Status1",4,arrActive);
    bits(659,"EBS21_Status2",0,arrActive,2,"clred");
    // Missing/unknown Trailer_Num is not a detected trailer.
    if (has("Trailer_Num")&&m.Trailer_Num>=1&&m.Trailer_Num<=5) {
        bits(436,"EBS25_Status5",0,arrEnabled,0,"clred");
        bits(439,"EBS25_Status5",2,arrEnabled,0,"clred");
    }
    for (const [n,k] of [[145,"TrailerPress"],[205,"Trailer_Press"],[179,"Trailer_Press_1L"],[180,"Trailer_Press_1R"],
        [181,"Trailer_Press_2L"],[182,"Trailer_Press_2R"],[183,"Trailer_Press_3L"],[184,"Trailer_Press_3R"]])
        edit(n,k,v=>(v/20).toFixed(1));
    if (has("CANT_Mode")) label(442,["ДВУХпроводный","ОДНОпроводный CAN_H","ОДНОпроводный CAN_L"][m.CANT_Mode]??strUnknown);
    // Label370 is a physical actuator command in Delphi, never synthesized offline.
    return objFields;
}

// CANVAROsc uses the existing original CAN_SAE helper from CAN.js.
const arrCANfindEdits=[166,167];
const arrCANVAREdits=[148,149,150,151,156,157];
const arrCANTCOEdits=[152,158,159,160,173,203,305,306,307,308,309,310,311,312,313];
const arrCANTCOChecks=Array.from({length:23},(_,n)=>185+n);

function CANfindOscFields(objMeasurements) {
    const m=objMeasurements||{},objFields={};
    const bKnown=Number.isInteger(m.CAN_PGN_Find)&&Number.isInteger(m.CAN_PGN_Tout);
    objFields.Edit166={Text:bKnown?String(m.CAN_PGN_Find):""};
    objFields.Edit167={Text:bKnown?String(m.CAN_PGN_Tout):""};
    for (const [nGroup,nLabel,nMask] of [[105,411,4],[106,412,16],[71,413,128],
        [118,414,1],[111,415,2],[112,416,64],[114,417,32]]) {
        const bActive=bKnown&&Boolean(m.CAN_PGN_Find&nMask)&&!(m.CAN_PGN_Tout&nMask);
        objFields["GroupBox"+nGroup]={Color:bActive?"cl3dlight":"clbtnface"};
        // The source says Tout for both missing and timed out messages. No packet is different.
        objFields["Label"+nLabel]={Visible:!bActive,Caption:bKnown?"Tout":"—"};
    }
    return objFields;
}

function CANVAROscFields(objMeasurements) {
    const m=objMeasurements||{},objFields={};
    const arr=[[148,"CAN_CCVS_Speed",String],[149,"CAN_Torque",n=>CAN_SAE(n-125)],
        [150,"CAN_Driver",n=>CAN_SAE(n-125)],[151,"CAN_Taxo",n=>CAN_SAE(n*10)],
        [156,"CAN_AirPress_1",n=>(n*8/100).toFixed(1)],[157,"CAN_AirPress_2",n=>(n*8/100).toFixed(1)]];
    for (const [n,k,fn] of arr) objFields["Edit"+n]={Text:Number.isInteger(m[k])?fn(m[k]):""};
    return objFields;
}

function CAN_TCO_OscFields(objMeasurements) {
    const m=objMeasurements||{},objFields={};
    const arr=[[152,"CAN_TCO1_Speed",n=>(n/256).toFixed(1)],
        [158,"CAN_TCO1_Taxo",n=>n<0xfe00?(n*0.125).toFixed(1):"недоступно"],
        [159,"CAN_HDRH_Distance",n=>(n/200).toFixed(2)],
        [160,"CAN_AmbientAir",n=>((n-8736)*0.03125).toFixed(1)],
        [173,"CAN_ASC1_Status",String],[203,"Engine_Torque_Nm",n=>String(Round(n/25))],
        [305,"PGN_FF20_Status1",String],[306,"PGN_FF20_Status2",String],[307,"PGN_FF21_Status1",String],
        [308,"PGN_FF22_AIR1",String],[309,"PGN_FF22_AIR2",String],[310,"PGN_FF22_Temp",String],
        [311,"PGN_FF22_Taxo",String],[312,"PGN_FF23_Ubat",n=>(n/5).toFixed(1)],[313,"PGN_FF22_Fuel",String]];
    for (const [n,k,fn] of arr) objFields["Edit"+n]={Text:Number.isInteger(m[k])?fn(m[k]):""};
    const bKnown=Number.isInteger(m.CAN_TCO1_Status);
    for (const [n,nShift,arrCaption,strColor] of [
        [393,0,["Not","Yes","Error","недоступно"],"clred"],
        [394,4,["Stands","Motion","Error","недоступно"],"claqua"],
        [395,6,["Forward","Reverse","Error","недоступно"],"clred"]]) {
        const nState=bKnown?(m.CAN_TCO1_Status>>>nShift)&3:-1;
        objFields["Label"+n]={Caption:bKnown?arrCaption[nState]:"нет информации",
            Color:nState===1?strColor:"clbtnface"};
    }
    for (const n of arrCANTCOChecks) {
        // CheckBox197 really reads FF20_Status1 bit 4, not Status2.
        const k=n<=192||n===197?"PGN_FF20_Status1":n<=199?"PGN_FF20_Status2":"PGN_FF21_Status1";
        const nBit=n<=192?n-185:n<=199?n-193:n-200;
        const bKnown=Number.isInteger(m[k]);
        objFields["CheckBox"+n]={Checked:bKnown&&Boolean(m[k]&(1<<nBit)),Indeterminate:!bKnown};
    }
    return objFields;
}

const arrVDCTestEdits=[146,404,147,153,329,161,162,206,207,204,217,208,331,209,210,212,213,225,
    459,460,236,240,244,421,271,243,237,419,238,420,230,231,232,234,233,235,239,268,242,241,
    249,250,251,252,287,398,371,372];
const arrVDCTestChecks=[313,314,315,316,317];
const arrConfigOscEdits=[272,368,369];

function VDCTestVAROscFields(objMeasurements,Tip_Block,objFormConfig) {
    const m=objMeasurements||{}, c=objFormConfig||{},objFields={};
    const has=k=>Number.isInteger(m[k]);
    const edit=(n,k,fn=String)=>{if(has(k)) objFields["Edit"+n].Text=fn(m[k]);};
    const label=(n,str,color="clbtnface")=>{objFields["Label"+n]={Caption:str,Color:color};};
    for(const n of arrVDCTestEdits) objFields["Edit"+n]={Text:""};
    for(const n of [378,374,376,401,404,511,501,502,503,504,507,606,128,605]) label(n,"Нет информации");
    for(const [n,nMask] of [[313,16],[314,8],[315,4],[316,32],[317,64]])
        objFields["CheckBox"+n]={Checked:has("DSC_Flags1s")&&Boolean(m.DSC_Flags1s&nMask),Indeterminate:!has("DSC_Flags1s")};
    const fixed=(nDiv,nDigits)=>n=>(n/nDiv).toFixed(nDigits);
    const arr=[
        [146,"TCO_KoefRear",fixed(32767,2)],[404,"TCO_KoefFront",fixed(32767,2)],
        [147,"BrakeDemand",fixed(20,1)],
        [153,"BellowPress",n=>n<0xfe00?(n/1000).toFixed(2):"недоступно"],
        [329,"Below_SensPress",n=>n>0?(n/1000).toFixed(2):"----"],
        [206,"FrontInPress",fixed(20,1)],[207,"RearInPress",fixed(20,1)],
        [209,"EBL_REG_Koef",fixed(256,2)],[213,"Load_Koef",fixed(32,2)],
        [459,"Load_Brake_Num"],[460,"Load_Engine_Num"],[240,"SelfTun_PeakTorque"],
        [244,"Engine_TorqueLoss",n=>String(Round(n/25))],[421,"Engine_PercentLoss"],
        [243,"SelfTun_Engine_PTxx"],[419,"SelfTun_Engine_Loss_K1"],[420,"SelfTun_Engine_Loss_K2"],
        [231,"SelfTun_Break_KP"],[232,"EC1_RefTorque"],[233,"EC1_PeakTorque"],
        [234,"EC1_TorquePoint5",n=>n>=125&&n<=250?String(n-125):"----"],
        [235,"EC1_TorquePoint1",n=>n>=125&&n<=250?String(n-125):"----"],
        [239,"EC1_TaxoPoint1",n=>String(Round(n/8))],[268,"EC1_TaxoPoint2",n=>String(Round(n/8))],
        [241,"Brake_Time1",fixed(20,2)],[242,"Brake_Deccel1",fixed(Tip_Block<8?20:51200,2)],
        [398,"CAN_DC1_Adr"],[371,"CAN_Gear_State"],[372,"CAN_Gear_Num"]];
    for(const [n,k,fn] of arr) edit(n,k,fn);
    for(const [n,k] of [[204,"RearAxle_Load"],[217,"FrontAxle_Load"],[208,"Mass_Engine_Est"],
        [331,"Truck_Mass_ECAS"],[210,"Hitch_Fz"],[212,"Mass_Break_Est"],[225,"TrainMass"]])
        edit(n,k,n=>String(n*10));

    // Configuration references: display the loaded configuration, not the uncommitted UI edits.
    for(const [n,nSrc] of [[236,125],[271,245],[237,215],[238,216],[230,219]])
        objFields["Edit"+n].Text=c["Edit"+nSrc]?.Text??"";

    if(has("CAN_CCVS_Status")){
        for(const [n,nShift,arrText] of [
            [378,2,["OFF","ON","Error","недоступно"]],[374,4,["OFF","ON","Error","недоступно"]],
            [376,6,["ON","OFF","Error","недоступно"]]]){
            const v=(m.CAN_CCVS_Status>>>nShift)&3;
            label(n,arrText[v],v===1?"clred":"clbtnface");
        }
    }
    if(has("Gear_Num")){
        const v=m.Gear_Num;
        if(v&128){
            objFields.Edit161.Text=objFields.Edit162.Text="недоступно";
            label(401,"нет информации");label(404,"нет информации");
        } else {
            edit(161,"TCO_Gear_Koef",fixed(256,2));
            objFields.Edit162.Text=v===126?"Parking":(v&31)===0?"Нейтраль":String(v&31);
            label(401,v&32?"Включена":"Выключена",v&32?"clbtnface":"clyellow");
            label(404,v&64?"включен":"Нет",v&64?"claqua":"clbtnface");
        }
    }
    // CAN_Flags7 gates EBC1 and DC1; no record is different from a known not-found bit.
    if(has("CAN_Flags7")){
        if(m.CAN_Flags7&4){
            label(511,"EBC1 Find");
            for(const [n,k] of [[249,"CAN_EBC1_Adr"],[250,"CAN_EBC1_B3"],[251,"CAN_EBC1_B6"],[252,"CAN_EBC1_B7"]])
                edit(n,k);
            for(const [n,k,nShift] of [[501,"CAN_EBC1_B3",0],[502,"CAN_EBC1_B3",2],[503,"CAN_EBC1_B6",6],
                [504,"CAN_EBC1_B6",4],[507,"CAN_EBC1_B7",6]])
                if(has(k)) label(n,["Off","On","Error","недоступно"][(m[k]>>>nShift)&3]);
        }else label(511,"EBC1 not Find");
        if(m.CAN_Flags7&16){
            edit(287,"Door_Status");
            if(has("Door_Status")){
                const v=m.Door_Status, b=v&15;
                label(606,v===255?"Нет информации":b===1||b===2?"Двери закрыты":b===0?"Двери открыты":"недоступно");
            }
        }else label(606,"Нет сообщений DC1");
    }
    if(has("CAN_Gear_State")){
        const v=m.CAN_Gear_State;
        label(128,v===255?"Нет информации":(v&48)===16?"Передача переключается":(v&48)===0?"Передача включена":"недоступно");
    }
    if(has("CAN_Gear_Num")){
        const v=m.CAN_Gear_Num,bMode=c.CheckBox293?.Checked;
        if(bMode===true) label(605,v===125?"нейтраль":v<125?"задняя передача":"передняя передача");
        else if(bMode===false) label(605,({124:"задняя передача ",125:"нейтраль ",126:"передняя передача "})[v]??"Нет информации");
        // Without the configuration bit we cannot claim which interpretation applies.
    }
    return objFields;
}

function ConfigOscFields(objMeasurements,strLocalAddress) {
    const m=objMeasurements||{},has=k=>Number.isInteger(m[k]);
    const PSName=n=>({208:"PSB",214:"PS1",215:"PS2",216:"PS3",217:"PS4"})[n]??"---";
    const str=String(strLocalAddress??"").trim(),nSA=/^[+-]?\d+$/.test(str)?Number(str):NaN;
    return {
        Label380:{Caption:has("Config_Cnt")?String(m.Config_Cnt):""},
        // Original code skips the SAS zero value. Clear rather than leave stale text offline.
        Edit272:{Text:has("SAS_Zero_Angle")&&m.SAS_Zero_Angle!==0?(m.SAS_Zero_Angle/Math.PI*180/1024).toFixed(1):""},
        Edit368:{Text:has("ECAS_PS_Offset")?(m.ECAS_PS_Offset*0.0027).toFixed(3):""},
        Edit369:{Text:has("PS_CAN_SA")?String(m.PS_CAN_SA):""},
        Label570:{Caption:has("PS_CAN_SA")?PSName(m.PS_CAN_SA):"---"},
        Label583:{Caption:PSName(Number.isInteger(nSA)&&nSA>=0&&nSA<=255?nSA:NaN)}
    };
}

// Read-only component decoder of TForm1.View_SKU_CFG (mainABSdiag.pas).
// The maps correspond to source-byte offsets and Delphi component names.
// A missing byte/word never becomes a zero. V1 objConfig retains priority.
function View_SKU_CFG(DumpMOT, Tip_Block, objConfig, DiagIni, SpeedConst = 0) {
    if (!Number.isInteger(SpeedConst) || SpeedConst < 0 || SpeedConst > 0xffffff)
        throw new RangeError("SpeedConst");
    const objValues = {};
    const set = (strName, strProp, value) => {
        (objValues[strName] ??= {})[strProp] = value;
    };
    const has = (...arrOffsets) => arrOffsets.every(n => Number.isInteger(DumpMOT?.[n]) &&
        DumpMOT[n] >= 0 && DumpMOT[n] <= 255);
    const bit = (strName, nOffset, nMask) => {
        if (has(nOffset)) set(strName, "Checked", Boolean(DumpMOT[nOffset] & nMask));
    };
    const bits = arr => {
        for (const [nOffset, arrBits] of arr)
            for (const [nMask, nCheck] of arrBits) bit("CheckBox" + nCheck, nOffset, nMask);
    };
    const field = (strName, arrOffsets, fnFormat = String) => {
        if (!has(...arrOffsets)) return;
        const strValue = fnFormat(...arrOffsets.map(n => DumpMOT[n]));
        if (strValue !== null) set(strName, "Text", strValue);
    };
    const fields = (fnFormat, arr) => {
        for (const [nEdit, ...arrOffsets] of arr) field("Edit" + nEdit, arrOffsets, fnFormat);
    };
    const index = (strName, nIndex) => set(strName, "ItemIndex", nIndex);
    const read = (strSection, strKey, nDefault) =>
        DiagIni?.ReadInteger(strSection, strKey, nDefault) ?? nDefault;
    const word = (x, y) => x * 256 + y;
    const signedWord = (x, y) => word(x, y) < 32768 ? word(x, y) : word(x, y) - 65536;

    // Core ABS switches and later unguarded DSC_Config extensions.
    bits([
        [7, [[16,26], [32,35], [64,36], [128,37]]],
        [11, [[1,39], [2,31], [4,32], [8,33], [16,38], [32,"LIM"]]],
        [28, [[1,41], [2,40], [4,34], [32,43], [64,42]]],
        [34, [[2,53]]],
        [151, [[1,114], [2,115], [4,116], [8,117], [16,118], [32,119], [64,120], [128,121]]],
        [161, [[1,123], [2,124], [4,125], [8,128], [16,129], [32,130], [64,113]]],
        [179, [[1,136], [2,137], [4,138], [8,139], [16,140], [32,141], [64,142], [128,147]]],
        [184, [[1,143], [2,144], [4,25], [8,44], [16,51], [32,52], [64,145], [128,146]]],
        [194, [[1,148], [2,149], [4,150], [8,151], [16,152], [32,153], [64,154], [128,159]]],
        [242, [[1,155], [2,156], [4,157], [8,158], [16,160], [32,161], [64,164], [128,165]]],
        [252, [[1,162], [2,163], [4,166], [8,167], [32,169], [64,170], [128,171]]],
        [266, [[1,173], [2,172], [4,174], [8,175], [16,176], [32,177], [64,178], [128,180]]],
        [275, [[1,179], [2,181], [4,182], [8,183], [16,184], [32,208], [64,209], [128,210]]],
        [286, [[1,247], [2,248], [4,249], [8,250], [16,251], [32,252], [64,255], [128,275]]],
        [288, [[1,211], [2,212], [4,213], [8,214], [16,215], [32,216], [64,217], [128,218]]],
        [290, [[1,219], [2,220], [4,221], [8,222], [16,223], [32,224], [64,225], [128,226]]],
        [303, [[1,229], [2,228], [4,230], [8,231], [16,232], [32,233], [64,234], [128,235]]],
        [309, [[1,236], [2,237], [4,238], [8,239], [16,240], [32,241], [64,242], [128,243]]],
        [317, [[1,244], [2,245], [4,246], [8,253], [16,254], [32,256], [64,257], [128,260]]],
        [323, [[1,258], [2,259], [4,262], [8,263], [16,264], [32,265], [64,266], [128,269]]],
        [329, [[1,267], [2,268], [4,261], [8,270], [16,271], [32,272], [64,273], [128,274]]],
        [333, [[1,276], [2,277], [4,278], [8,279], [16,280], [32,281], [64,282], [128,283]]],
        [335, [[1,284], [2,285], [4,286], [8,287], [16,288], [32,289], [64,290]]],
        [339, [[1,291], [2,292], [4,293], [8,294], [16,295], [32,296], [64,297], [128,298]]],
        [340, [[8,300], [16,302], [32,306], [64,304], [128,305]]],
        [341, [[8,301], [16,307], [32,303], [64,308], [128,309]]],
        [342, [[1,310], [2,311], [4,312], [8,330], [16,329], [32,328], [64,333], [128,163]]],
    ]);
    // Def_Config_3 uses 255 as a special case, not "all flags on".
    if (has(30)) {
        if (DumpMOT[30] === 255) {
            index("RadioGroup5", 0);
            set("CheckBox95", "Checked", false);
        } else {
            index("RadioGroup5", DumpMOT[30] & 1);
            bits([[30, [[2,95],[4,126],[8,127],[16,79],[32,94],[64,133]]]]);
        }
    }
    if (has(0)) {
        const nMode = ({0:1,128:0,64:2})[DumpMOT[0] & 192];
        if (nMode !== undefined) index("RadioGroup1", nMode);
        set("CheckBox49", "Checked", !(DumpMOT[0] & 16));
    }
    if (has(7)) index("RadioGroup4", !(DumpMOT[7] & 4) ? 2 : (DumpMOT[7] & 8) ? 1 : 0);
    if (has(7,11)) {
        index("RadioGroup2", !(DumpMOT[11] & 64) ? 2 : (DumpMOT[7] & 1) ? 1 : 0);
        index("RadioGroup3", !(DumpMOT[11] & 128) ? 2 : (DumpMOT[7] & 2) ? 1 : 0);
    }
    if (has(28)) {
        index("RadioGroup6", !(DumpMOT[28] & 16) ? 2 : (DumpMOT[28] & 8) ? 1 : 0);
        index("RadioGroup8", (DumpMOT[28] & 128) ? 0 : 1);
    }
    if (has(33)) {
        const nConfig = DumpMOT[33];
        if (nConfig >= 1 && nConfig <= 12) index("RadioGroup7", nConfig - 1);
        else if (nConfig === 255) index("RadioGroup7", 5);
    }
    if (has(8)) index("ComboBox5", (DumpMOT[8] & 48) >> 4);
    if (has(22,23)) {
        let nType = 0;
        for (const n of [1,2]) {
            if (DumpMOT[22] === read("TipPnevmo" + n, "KUI", 0) &&
                DumpMOT[23] === read("TipPnevmo" + n, "U0HI", 0)) nType = n;
        }
        index("ComboBox4", nType);
    }
    for (const [strName,nOffset,strKey,nDefault1,nDefault2] of [
        ["ComboBox6",12,"K_Exhaust_Front",12,16],
        ["ComboBox7",14,"K_Exhaust_Rear",10,13]
    ]) if (has(nOffset)) index(strName,
        DumpMOT[nOffset] === read("Kpress1",strKey,nDefault1) ? 1 :
        DumpMOT[nOffset] === read("Kpress2",strKey,nDefault2) ? 2 : 0);

    // SpinEdit.Value is displayed as Text in this static VCL renderer.
    field("SpinEdit1", [19]); field("SpinEdit2", [29]);
    bit("CheckBox131",161,128); // dependent visibility handled by CheckBox_140
    if (has(252)) {
        bit("CheckBox168",252,16);
        set("CheckBox168","Caption",(DumpMOT[252] & 16) ? "Emul  Ax Ay" : "Emul  Ay Ax");
    }
    // The DFM has 3 dashboard and 5 orientation items. Invalid raw indices
    // are represented as no selection rather than throwing in the HTML control.
    if (has(340)) index("rg5", (DumpMOT[340] & 3) < 3 ? DumpMOT[340] & 3 : -1);
    if (has(341)) index("RadioGroup11", (DumpMOT[341] & 7) < 5 ? DumpMOT[341] & 7 : -1);

    // Integer and fixed-point parameter assignments outside the guarded DSC block.
    fields(String, [
        [26,1], [21,113], [174,119], [31,21], [33,22], [36,25],
        [37,26], [39,27], [23,12], [24,13], [25,14], [28,15],
        [30,18], [102,128], [104,130], [105,131], [107,133], [108,134],
        [110,136], [118,144], [119,145], [122,148], [131,157], [132,158],
        [405,63], [142,163], [165,169], [178,183], [188,185], [190,188],
        [191,189], [192,190], [194,192], [195,193], [198,197], [199,198],
        [221,199], [215,204], [216,205], [218,206], [219,207], [245,216],
        [248,218], [247,219], [253,220], [254,221], [266,247], [267,248],
        [269,249], [270,250], [273,251], [274,253], [275,254], [276,255],
        [277,256], [278,257], [279,258], [283,262], [285,265], [246,274],
        [295,276], [297,277], [296,278], [298,279], [301,282], [302,283],
        [303,284], [316,289], [319,293], [323,297], [324,298], [325,299],
        [332,305], [333,306], [335,308], [337,311], [338,312], [341,315],
        [362,331], [363,332], [364,334], [366,337], [367,338], [403,345],
        [450,346], [451,347],
    ]);
    fields((x, y) => String(x*256+y), [
        [34,23,24], [189,186,187],
    ]);
    fields(x => String(Round(x/255*100)), [
        [20,16],
    ]);
    fields(x => String(125-x), [
        [29,17], [402,344],
    ]);
    fields(x => (x/20).toFixed(1), [
        [103,129], [114,140], [115,141], [140,160], [141,162], [163,167],
        [176,181], [177,182], [280,259], [281,260], [334,307], [336,310],
        [347,318], [351,326], [462,362],
    ]);
    fields(x => (x/32).toFixed(1), [
        [106,132], [111,137], [121,147], [124,150], [126,154], [127,155],
        [222,209], [326,300],
    ]);
    fields(x => (x*100/256).toFixed(0), [
        [109,135],
    ]);
    fields(x => (x*8/143).toFixed(1), [
        [112,138],
    ]);
    fields(x => (x/128).toFixed(2), [
        [113,139], [211,202], [354,327],
    ]);
    fields(x => (x/16).toFixed(1), [
        [116,142], [120,146], [365,336],
    ]);
    fields(x => String(Round(x/256*100)), [
        [117,143], [123,149], [172,180], [315,287],
    ]);
    fields(x => (x/200).toFixed(3), [
        [128,156], [202,201], [220,208],
    ]);
    fields(x => String(Round(x*100/255)), [
        [139,159],
    ]);
    fields(x => (x/20).toFixed(2), [
        [144,165], [193,191], [214,203],
    ]);
    fields(x => (x/32).toFixed(2), [
        [155,166], [318,291], [314,319], [348,320], [349,321], [350,322],
    ]);
    fields(x => (x/100).toFixed(2), [
        [164,168], [197,195], [196,196], [286,263], [284,264], [291,268],
        [292,269], [299,280], [300,281], [327,301], [330,304], [342,316],
    ]);
    fields(x => (x*0.0027).toFixed(2), [
        [200,170],
    ]);
    fields(x => (x*0.0027).toFixed(3), [
        [201,171],
    ]);
    fields(x => (x/256*100/4).toFixed(1), [
        [171,178], [226,200],
    ]);
    fields(x => (x/20/4).toFixed(2), [
        [224,210], [223,211],
    ]);
    fields(x => (x/10).toFixed(1), [
        [294,217], [289,272], [290,273], [304,285], [321,295], [322,296],
        [339,313], [340,314], [463,363], [464,364],
    ]);
    fields(x => (x/5).toFixed(1), [
        [282,261], [288,267],
    ]);
    fields((x, y) => ((x*256+y)/1024).toFixed(2), [
        [293,270,271],
    ]);
    fields(x => (x/9.81/16).toFixed(2), [
        [317,292],
    ]);
    fields(x => (x/16).toFixed(2), [
        [320,294],
    ]);
    fields(x => String(x*10), [
        [328,302],
    ]);
    fields(x => (x/8).toFixed(1), [
        [352,324],
    ]);
    fields(x => (x/2).toFixed(0), [
        [353,325],
    ]);
    fields(x => (x/Math.PI*180/1024).toFixed(1), [
        [355,328],
    ]);
    fields(x => String(x*5), [
        [356,330],
    ]);
    fields(x => (x/64).toFixed(1), [
        [401,343],
    ]);
    fields((x,y) => String(word(x,y)), [[125,152,153],[168,172,173],[169,174,175],[170,176,177]]);
    fields((x,y) => (signedWord(x,y)/2048).toFixed(2), [[54,212,213],[59,214,215]]);

    // SpeedConst comes from the separate identification header, not these
    // configuration bytes. Delphi uses 1000000 if no clock value is known.
    const nSpeedConst = SpeedConst || 1000000;
    for (const [nEdit,nTeeth,nStart] of [[27,1,2],[22,113,114],[175,119,120]]) {
        field("Edit" + nEdit, [nTeeth,nStart,nStart+1,nStart+2,nStart+3],
            (t,a,b,c,d) => ((a*16777216+b*65536+c*256+d)/
                (2*nSpeedConst/1000*256*3600*Math.PI)*t).toFixed(2));
    }

    // Original "if Tip_Block <> 3" branch. The remaining extensions above
    // are outside that guard in Delphi and are not artificially disabled.
    if (Tip_Block !== 3) {
        bits([
            [35, [[1,55], [2,56], [4,57], [8,66], [16,59], [32,60], [64,61], [128,62]]],
            [36, [[1,63], [2,58], [16,54], [32,82], [64,84], [128,83]]],
            [53, [[1,106], [2,107], [4,108], [8,109], [16,110], [32,111], [64,112], [128,122]]],
            [57, [[1,68], [2,70], [4,71], [8,105], [16,75], [32,76], [64,77], [128,78]]],
            [58, [[1,74], [2,85], [4,67], [8,69], [16,80], [32,72], [64,73], [128,81]]],
            [98, [[128,64], [64,65]]],
        ]);
        if (has(36)) index("RadioGroup9", ({4:0,8:1,0:2})[DumpMOT[36] & 12] ?? -1);
        if (has(58)) {
            set("CheckBox299","Checked",(DumpMOT[58] & 192) === 192);
            set("CheckBox357","Checked",Boolean(DumpMOT[58] & 16));
            set("Edit60","Text","2511.0"); // explicit constant in Delphi
        }
        fields(String, [
            [228,49], [227,50], [357,51], [358,52], [51,45], [359,61],
            [360,62], [66,68], [69,69], [63,71], [67,73], [68,74],
            [71,75], [72,76], [79,81], [75,83], [76,84], [78,85],
            [77,86], [92,87], [93,88], [94,89], [95,90], [96,91],
        ]);
        fields(x => (x/20).toFixed(1), [
            [52,46], [55,47], [61,65], [62,66],
        ]);
        fields(x => (x/100).toFixed(2), [
            [70,70], [64,72], [101,48], [57,55], [97,92],
        ]);
        fields((x, y) => String(x*256+y), [
            [74,79,80],
        ]);
        fields(x => (x/32).toFixed(1), [
            [98,93], [99,94], [80,82],
        ]);
        fields((x,y) => (word(x,y)/1024).toFixed(2), [[49,43,44],[53,59,60]]);
        // If the two-byte denominator is zero the original division is
        // undefined; keep the existing local field instead of Infinity/NaN.
        field("Edit48",[37,38],(x,y) => word(x,y) ? (8*65536/word(x,y)).toFixed(2) : null);
        field("Edit50",[41,42],(x,y) => word(x,y) ? (3.6/word(x,y)/Math.PI*180).toFixed(2) : null);
        field("Edit73",[77,78],(x,y) => word(x,y) ? (2048*256/3.6/3.6/word(x,y)).toFixed(2) : null);
        fields(x => (x/256*100/4).toFixed(1), [[56,54],[58,56],[143,164]]);
    }
    // VIN fields are read as one complete 17-byte value; SetCod is independent.
    const objVehicle = decodeVehicleIdentification(DumpMOT);
    for (const [strName,strField] of Object.entries({
        Edit262:"VIN_Manuf", Edit259:"VIN_Model", Edit260:"VIN_Engine",
        Edit263:"VIN_Year", Edit261:"VIN_Num", Edit265:"SetCod"
    })) if (Object.hasOwn(objVehicle,strField)) set(strName,"Text",String(objVehicle[strField]));
    // Explicit diagnostic fields in existing snapshots override memory values.
    for (const [strName, value] of Object.entries(objConfig || {})) {
        if (/^CheckBox\d+$/.test(strName)) set(strName, "Checked", value);
        else if (strName === "RadioGroup1" || strName === "RadioGroup9")
            index(strName, value >= 0 && value <= 2 ? value : -1);
    }
    return objValues;
}

// Captured post-SenOscRead words (Delphi SenOscData[1..20/30]) and
// optional preceding samples. Never synthesize readings from configuration RAM.
function decodeSensOsc(objRaw, nConfiguredChannels) {
    if (objRaw===undefined) return undefined;
    if (!objRaw||typeof objRaw!=="object"||Array.isArray(objRaw)) throw new RangeError("objSensOsc");
    const nLength=objRaw.SenOscData?.length;
    if (![20,30].includes(nLength)) throw new RangeError("objSensOsc.SenOscData: 20/30 words");
    const NumCh_Block=nLength===30?6:4;
    if ([4,6].includes(nConfiguredChannels)&&NumCh_Block!==nConfiguredChannels)
        throw new RangeError("objSensOsc: NumCh_Block mismatch");
    const frame=(a,k)=>{
        if (!Array.isArray(a)||a.length!==nLength||!Array.from(a).every(v=>v===null||
                (Number.isInteger(v)&&v>=0&&v<=65535))) throw new RangeError("objSensOsc."+k);
        return a.slice();
    };
    const SenOscData=frame(objRaw.SenOscData,"SenOscData");
    const a=objRaw.arrHistory;
    if (a!==undefined&&(!Array.isArray(a)||a.length>2048)) throw new RangeError("objSensOsc.arrHistory");
    const arrHistory=a===undefined?[]:Array.from(a,(f,n)=>frame(f,"arrHistory["+n+"]"));
    return {NumCh_Block,SenOscData,arrHistory};
}

// BufLampOsc is the normalized post-LampOscRead buffer (index 0 = Delphi [1]).
// null distinguishes an unrecorded byte; older blocks do not supply [8].
function decodeLampOsc(objRaw,Tip_Block) {
    if (objRaw===undefined) return undefined;
    const a=objRaw?.BufLampOsc;
    if (!objRaw||typeof objRaw!=="object"||Array.isArray(objRaw)||!Array.isArray(a)||a.length!==8||
        !Array.from(a).every(v=>v===null||(Number.isInteger(v)&&v>=0&&v<=255)))
        throw new RangeError("objLampOsc.BufLampOsc");
    const BufLampOsc=a.slice();
    if (Tip_Block<=3) BufLampOsc[7]=null;
    return {BufLampOsc};
}

const arrSenOscLabels=[71,75,76,77,78,79,80,102,110,111,112,170,183,184,185,186,175,176,177,178,
    215,216,217,218,219,220,221,222,223,224];
const arrSenOscChannels=[0,1,2,3,0,1,2,3,0,1,2,3,0,1,2,3,0,1,2,3,4,5,4,5,4,5,4,5,4,5];
const arrSenOscChecks=[27,28,29,30,46,47];
const arrSenOscColors=["#ff0000","#008000","#800000","#0000ff","#000000","#008080"];
const arrSenOscUnits=[101,103,104,105,106,107,108,109,171,172,173,174,179,180,181,182,198,204,206,208,
    632,633,634,635,636,638,637,639,null,null];

function SenOscValue(nIndex,nRaw,Tip_Block,bCheck=false) {
    if (!Number.isInteger(nRaw)) return undefined;
    const between=(a,b)=>nIndex>=a&&nIndex<=b;
    if (between(1,4)||between(23,24)) return nRaw*(Tip_Block===7?10.6:19.6)/1000;
    if (between(5,8)||between(21,22)) return Round(nRaw/2);
    if (between(13,16)||between(29,30)) {
        if (Tip_Block===7) return nRaw/100;
        if (Tip_Block>=8&&!bCheck) return 1+nRaw/100;
        return nRaw>0?1/(nRaw/256):undefined;
    }
    return nRaw*(Tip_Block===7?0.0131:Tip_Block>3?0.0194:1);
}

// The per-word breakdown and Edit425 use one comparison, with Delphi's
// original one-based indices, strict open intervals, and the check-specific
// runout conversion (which can differ from the oscilloscope captions).
function SensOsc_CheckFields(objSensOsc,Tip_Block,DiagIni,bChecked) {
    const arrResults=[], arrValues=[], arrRows=[];
    const a=objSensOsc?.SenOscData||[];
    for (let i=0;i<a.length;i++) {
        const n=i+1,nRaw=Number.isInteger(a[i])?a[i]:null,v=SenOscValue(n,a[i],Tip_Block,true);
        const fThresh=DiagIni?.ReadFloat("PcbSS_Test_Result",String(n),NaN);
        arrValues.push(v);
        const bSpeed=n>=5&&n<=8||n===21||n===22;
        const bAmplitude=n<=4||n===23||n===24;
        const bRunout=n>=13&&n<=16||n===29||n===30;
        const fFactor=bAmplitude?0.25:0.20;
        const nValue=Number.isFinite(v)?v:null,nThreshold=Number.isFinite(fThresh)?fThresh:null;
        const nLow=nThreshold===null?null:bSpeed?nThreshold:nThreshold*(1-fFactor);
        const nHigh=nThreshold===null?null:bSpeed?nThreshold:nThreshold*(1+fFactor);
        const nResult=nValue===null||nThreshold===null?null:
            bSpeed?(nValue===nThreshold?1:0):(nValue<nHigh&&nValue>nLow?1:0);
        arrResults.push(nResult);
        const arrReason=[];
        if (nValue===null)
            arrReason.push(nRaw===null?"Нет отсчёта":bRunout&&nRaw===0?"Нулевой делитель":"Нет расчётного значения");
        if (nThreshold===null)
            arrReason.push(DiagIni?.ReadString?.("PcbSS_Test_Result",String(n),"").trim()?
                "Некорректный порог INI":"Нет порога INI");
        if (nResult===0) arrReason.push(bSpeed?"Не равно порогу":"Вне открытого интервала");
        if (nResult===1) arrReason.push("В пределах правила");
        const strParam=bAmplitude?"Амплитуда":bSpeed?"Скорость":bRunout?
            (Tip_Block>3?"Тест биения":"Act Test"):n>=17&&n<=20||n===27||n===28?"Напряжение 2":"Напряжение 1";
        arrRows.push({nIndex:n,nSensor:arrSenOscChannels[i]+1,strLabel:"Label"+arrSenOscLabels[i],
            strParam,nRaw,nValue,nThreshold,nLow,nHigh,nTolerance:bSpeed?0:fFactor*100,
            strRule:bSpeed?"exact":"open",nResult,strReason:arrReason.join("; ")});
    }
    // Missing input remains unknown. A known failing comparison is still a failure.
    const nPass=arrResults.filter(v=>v===1).length,nFail=arrResults.filter(v=>v===0).length;
    const nTotal=arrResults.length,nUnknown=nTotal-nPass-nFail;
    const strResult=nFail?"False":nTotal&&nPass===nTotal?"Ok":"Нет данных";
    return {SenOscTest_Data:arrValues,SenOscTest_Result:arrResults,arrRows,nTipBlock:Tip_Block,
        objSummary:{nPass,nFail,nUnknown,nTotal,strResult},
        objFields:{Edit425:{Visible:Boolean(bChecked),Text:bChecked?strResult:"",
            Color:bChecked&&strResult==="Ok"?"clmoneygreen":bChecked&&strResult==="False"?"clred":"clwindow"}}};
}

// Passive history view: retain a reference to the already validated snapshot,
// not a second mutable recording. Versions 1 and 3/4 share the same
// normalized sequence: arrHistory, then SenOscData. No interpolation.
function CreateSensOscCheckReview(objData) {
    const s=objData?.objSensOsc;
    if (!s||![4,6].includes(s.NumCh_Block)||!Array.isArray(s.arrHistory)||
        s.arrHistory.length>2048||!Array.isArray(s.SenOscData)||s.SenOscData.length!==s.NumCh_Block*5) return null;
    const nFrames=s.arrHistory.length+1;
    const nDropped=objData.bCapturedSensorHistory&&Number.isSafeInteger(objData.nSensorDropped)&&
        objData.nSensorDropped>=0&&Number.isSafeInteger(objData.nSensorDropped+nFrames)?objData.nSensorDropped:null;
    const arrTimes=Array.isArray(objData.arrSensorFrameCapturedAt)&&objData.arrSensorFrameCapturedAt.length===nFrames?
        objData.arrSensorFrameCapturedAt:null;
    return Object.freeze({objSource:s,objIni:objData.DiagIni,nTipBlock:objData.Tip_Block,nFrames,nDropped,
        arrTimes,strLatestCapturedAt:objData.sensorCapturedAt??""});
}

function SensOscCheckFrameInfo(objReview,nIndex) {
    if (!objReview||!Number.isInteger(nIndex)||nIndex<0||nIndex>=objReview.nFrames) return null;
    const nRetainedIndex=nIndex+1,bLatest=nRetainedIndex===objReview.nFrames;
    const s=objReview.arrTimes?.[nIndex]??(bLatest?objReview.strLatestCapturedAt:"");
    const strCapturedAt=typeof s==="string"&&Number.isFinite(Date.parse(s))?s:"";
    return Object.freeze({nIndex,nRetainedIndex,nRetainedCount:objReview.nFrames,
        nOrdinal:objReview.nDropped===null?null:objReview.nDropped+nRetainedIndex,
        nDropped:objReview.nDropped,bLatest,strCapturedAt});
}

function SensOscCheckAt(objReview,nIndex,bChecked=true) {
    const objFrameInfo=SensOscCheckFrameInfo(objReview,nIndex);
    if (!objFrameInfo) return null;
    const s=objReview.objSource,a=objFrameInfo.bLatest?s.SenOscData:s.arrHistory[nIndex];
    if (!Array.isArray(a)||a.length!==s.NumCh_Block*5||!Array.from(a).every(v=>v===null||
        Number.isInteger(v)&&v>=0&&v<=65535)) return null;
    return {objCheck:SensOsc_CheckFields({SenOscData:a},objReview.nTipBlock,objReview.objIni,bChecked),objFrameInfo};
}

// Review all retained frames with the existing Delphi comparison. Frame
// classes are exclusive (False before unknown); row classes are independent.
// No extrapolation to dropped frames, no assumption about missing thresholds.
function SummarizeSensOscCheckHistory(objReview) {
    if (!objReview||!Number.isInteger(objReview.nFrames)||objReview.nFrames<1||objReview.nFrames>2049||
        objReview.objSource?.arrHistory?.length!==objReview.nFrames-1) return null;
    const objFrames={nPass:0,nFail:0,nUnknown:0,nTotal:objReview.nFrames};
    let arrRows=null;
    for(let nIndex=0;nIndex<objReview.nFrames;nIndex++) {
        const r=SensOscCheckAt(objReview,nIndex);
        // An invalid frame must not silently disappear from a denominator.
        if(!r) return null;
        const {objCheck,objFrameInfo}=r;
        const a=objCheck.arrRows;
        if(!arrRows) arrRows=a.map(x=>({nIndex:x.nIndex,nSensor:x.nSensor,strParam:x.strParam,strLabel:x.strLabel,
            nThreshold:x.nThreshold,nLow:x.nLow,nHigh:x.nHigh,strRule:x.strRule,
            nPass:0,nFail:0,nUnknown:0,objFirstFail:null,objLastFail:null,objFirstUnknown:null}));
        if(a.length!==arrRows.length||!a.length) return null;
        const q=objCheck.objSummary;
        if(q.nFail) objFrames.nFail++;
        else if(q.nUnknown) objFrames.nUnknown++;
        else objFrames.nPass++;
        for(let i=0;i<a.length;i++) {
            const row=arrRows[i],v=a[i].nResult;
            if(v===1) row.nPass++;
            else if(v===0) {
                row.nFail++;
                row.objFirstFail??=objFrameInfo;
                row.objLastFail=objFrameInfo;
            } else {
                row.nUnknown++;
                row.objFirstUnknown??=objFrameInfo;
            }
        }
    }
    return {nTipBlock:objReview.nTipBlock,nFrames:objReview.nFrames,nDropped:objReview.nDropped,
        objFirstFrame:SensOscCheckFrameInfo(objReview,0),objLastFrame:SensOscCheckFrameInfo(objReview,objReview.nFrames-1),
        objFrames,arrRows};
}

// One CSV row per actual checked word. Frame references use the retained
// position as well as the exact ordinal/time when present in the snapshot.
function ExportSensOscCheckHistoryCSV(objSummary) {
    if(!objSummary?.arrRows?.length) return "";
    const cell=v=>'"'+(v===null||v===undefined?"":String(v)).replaceAll('"','""')+'"';
    const meta=f=>[f?.nRetainedIndex??null,f?.nOrdinal??null,f?.strCapturedAt??""];
    const arr=[["Tip_Block","SenOscData","Датчик","Параметр","Label","Порог INI",
        "Нижняя граница","Верхняя граница","Правило","Ok","False","Нет данных","Всего сохранено","Вытеснено",
        "Отсчётов Ok","Отсчётов False","Отсчётов без данных",
        "Первый отсчёт — номер","Первый отсчёт — время","Последний отсчёт — номер","Последний отсчёт — время",
        "Первое False — отсчёт","Первое False — номер с учётом вытеснения","Первое False — время",
        "Последнее False — отсчёт","Последнее False — номер с учётом вытеснения","Последнее False — время",
        "Первое нет данных — отсчёт","Первое нет данных — номер с учётом вытеснения","Первое нет данных — время"]];
    const q=objSummary.objFrames,f=objSummary.objFirstFrame,l=objSummary.objLastFrame;
    for(const r of objSummary.arrRows) arr.push([objSummary.nTipBlock,r.nIndex,r.nSensor,r.strParam,r.strLabel,
        r.nThreshold,r.nLow,r.nHigh,r.strRule==="exact"?"=":"< x <",r.nPass,r.nFail,r.nUnknown,
        objSummary.nFrames,objSummary.nDropped,q.nPass,q.nFail,q.nUnknown,
        f?.nOrdinal,f?.strCapturedAt,l?.nOrdinal,l?.strCapturedAt,
        ...meta(r.objFirstFail),...meta(r.objLastFail),...meta(r.objFirstUnknown)]);
    return "\uFEFF"+arr.map(row=>row.map(cell).join(";")).join("\r\n")+"\r\n";
}

// Report only the evaluated snapshot, never raw INI strings or new samples.
// Semicolon-delimited UTF-8 text; numeric values retain their JS precision.
function ExportSensOscCheckCSV(objCheck,objFrameInfo=null) {
    if (!objCheck?.objFields?.Edit425?.Visible || !objCheck.arrRows?.length) return "";
    const s=v=>v===null||v===undefined?"":String(v);
    const cell=v=>'"'+s(v).replaceAll('"','""')+'"';
    const arr=[["Tip_Block","SenOscData","Датчик","Параметр","Label","Исходное слово","Расчёт",
        "Порог INI","Нижняя граница","Верхняя граница","Правило","Результат","Пояснение"]];
    for(const r of objCheck.arrRows) arr.push([objCheck.nTipBlock,r.nIndex,r.nSensor,r.strParam,r.strLabel,r.nRaw,r.nValue,
        r.nThreshold,r.nLow,r.nHigh,r.strRule==="exact"?"=":"< x <",r.nResult===1?"Ok":r.nResult===0?"False":"Нет данных",r.strReason]);
    if(objFrameInfo) {
        arr[0].push("№ сохранённого отсчёта","Всего сохранено","№ с учётом вытеснения","Вытеснено","Последний","Время получения");
        for(const row of arr.slice(1))row.push(objFrameInfo.nRetainedIndex,objFrameInfo.nRetainedCount,
            objFrameInfo.nOrdinal,objFrameInfo.nDropped,objFrameInfo.bLatest?"Да":"Нет",objFrameInfo.strCapturedAt);
    }
    return "\uFEFF"+arr.map(row=>row.map(cell).join(";")).join("\r\n")+"\r\n";
}

function SensOscFields(objSensOsc,Tip_Block,nConfiguredChannels,arrSelected=[true,true,true,true,true,true]) {
    const nChannels=objSensOsc?.NumCh_Block||nConfiguredChannels;
    const bNew=Number.isInteger(Tip_Block)&&Tip_Block>3;
    const a=objSensOsc?.SenOscData||[],objFields={GroupBox40:{Caption:bNew?"Тест биения":"Act Test"}};
    const selected=nChannel=>!(nChannels===4&&nChannel>=4)&&arrSelected[nChannel]!==false;
    for (let i=0;i<arrSenOscLabels.length;i++) {
        const n=i+1,b=selected(arrSenOscChannels[i]),v=SenOscValue(n,a[i],Tip_Block);
        const bSpeed=n>=5&&n<=8||n===21||n===22;
        objFields["Label"+arrSenOscLabels[i]]={Caption:b&&Number.isFinite(v)?bSpeed?String(v):v.toFixed(2):"",
            Visible:!(nChannels===4&&arrSenOscChannels[i]>=4),FontColor:arrSenOscColors[arrSenOscChannels[i]]};
        const u=arrSenOscUnits[i];
        if (u!==null) objFields["Label"+u]={Visible:b&&!(bNew&&n>=13&&n<=16)};
    }
    // Only genuine captured samples, in order, no extrapolation.
    const arrFrames=objSensOsc?[...objSensOsc.arrHistory,objSensOsc.SenOscData]:[];
    const arrSeries=[1,2,3,4,5,6,7,8,21,22,23,24].filter(n=>n<=a.length&&selected(arrSenOscChannels[n-1]))
        .map(n=>({nChannel:n,strColor:arrSenOscColors[arrSenOscChannels[n-1]],
            arrValues:arrFrames.map(f=>f[n-1])}));
    return {objFields,arrSeries,nFrames:arrFrames.length,nChannels};
}

function LampOscFields(objLampOsc,Tip_Block,nStopConfig,objMeasurements,DiagIni) {
    const a=objLampOsc?.BufLampOsc||[],objFields={};
    const get=(n,b)=>Number.isInteger(a[n-1])?Boolean(a[n-1]&b):null;
    const label=(n,v,strColor="red")=>{
        objFields["Label"+n]={Caption:v===null?"Нет информации":v?"включен":"выключен",
            FontColor:v===true?strColor:""};
    };
    label(97,get(3,0x10)); label(125,get(1,0x10),"aqua");
    label(124,get(3,0x04)); label(191,get(6,0x08));
    for (const [k,state] of [["LampABS",get(4,0x08)],["LampASR",get(4,0x10)],["LampVDC",get(8,0x08)]])
        objFields[k]={LampState:state===null?"unknown":state?"on":"off"};
    label(143,null);
    objFields.Label155={Caption:"Нет информации"}; // source counter commented out
    objFields.Edit13={Text:""};
    if (Number.isInteger(nStopConfig)&&(nStopConfig&4)) {
        if (!(nStopConfig&8)) label(143,get(3,0x08));
        else {
            const v=Tip_Block>3?(Number.isInteger(objMeasurements?.BrakeDemand)?objMeasurements.BrakeDemand/20:undefined):
                Number.isInteger(a[0])?a[0]*(DiagIni?.ReadFloat("SenPress","K_u",0.1)??0.1):undefined;
            if (Number.isFinite(v)) objFields.Edit13.Text=v.toFixed(2);
        }
    }
    return objFields;
}

// Offline CHECKING part of TForm1.Dump_SKU_CFG only. The original procedure
// writes configuration bytes, dates, codes and checksum; this function does
// not produce any programming image. Missing inputs are distinct from zero.
function Dump_SKU_CFG(objValues) {
    const arrFields=[
        ["Edit26","Число зубьев — передняя ось",60,120,true],
        ["Edit21","Число зубьев — задняя ось",60,120,true],
        ["Edit174","Число зубьев — третья ось",60,120,true],
        ["Edit27","Диаметр колеса — передняя ось",0.6,1.5,false],
        ["Edit22","Диаметр колеса — задняя ось",0.6,1.5,false],
        // Delphi mistakenly rechecks Edit22 before using Edit175. Check the
        // actual third-axle input here; never silently reuse the rear value.
        ["Edit175","Диаметр колеса — третья ось",0.6,1.5,false]
    ];
    const arrChecks=arrFields.map(([strName,strLabel,nMin,nMax,bInteger])=>{
        const value=objValues?.[strName]?.Text;
        const strValue=value===undefined||value===null?"":String(value);
        const s=strValue.trim();
        const nValue=(bInteger?/^[+-]?\d+$/:/^[+-]?\d+(?:[.,]\d+)?$/).test(s)?Number(s.replace(",",".")):NaN;
        const strState=!s?"missing":Number.isFinite(nValue)&&(!bInteger||Number.isInteger(nValue))&&nValue>=nMin&&nValue<=nMax?"match":"mismatch";
        return {strName,strLabel,strValue,nMin,nMax,strState};
    });
    const nMissing=arrChecks.filter(r=>r.strState==="missing").length;
    const nInvalid=arrChecks.filter(r=>r.strState==="mismatch").length;
    return {arrChecks,nMissing,nInvalid,Fl_Dump_Fail:nInvalid?true:nMissing?null:false};
}

// Examine a contiguous saved DumpMOT without changing the source, the live
// diagnostic component state, or any checksum. The original assignments
// extend through offset 364; byte coverage is not a claim of valid firmware.
function reviewSKU_CFG(DumpMOT,Tip_Block,DiagIni,SpeedConst=0,objConfig) {
    if(!Number.isInteger(Tip_Block)||Tip_Block<0||Tip_Block>255)throw new RangeError("Tip_Block: 0–255");
    if(!Number.isInteger(SpeedConst)||SpeedConst<0||SpeedConst>0xffffff)throw new RangeError("SpeedConst: 0–16777215");
    if(!(Array.isArray(DumpMOT)||ArrayBuffer.isView(DumpMOT))||!Number.isInteger(DumpMOT.length)||
        DumpMOT.length<1||DumpMOT.length>2048||!Array.from(DumpMOT).every(n=>Number.isInteger(n)&&n>=0&&n<=255))
        throw new RangeError("DumpMOT: 1–2048 байт 0–255");
    const arrMOT=Array.from(DumpMOT),nRequired=365,nCovered=Math.min(nRequired,arrMOT.length);
    const objStored=View_SKU_CFG(arrMOT,Tip_Block,undefined,DiagIni,SpeedConst);
    // Only explicit diagnostic overrides, never values from the editable form.
    const objOverrides={};
    // Match the normalized diagnostic snapshot contract, not arbitrary
    // extra properties supplied in a JSON capture.
    if(objConfig!==undefined) {
        if(!objConfig||typeof objConfig!=="object"||Array.isArray(objConfig))throw new RangeError("objConfig");
        for(const n of [39,33,32,82,54,85,83,84,38,49]) {
            const k="CheckBox"+n;if(!Object.hasOwn(objConfig,k))continue;
            if(typeof objConfig[k]!=="boolean")throw new RangeError(k);
            objOverrides[k]=objConfig[k];
        }
        for(const n of [1,9]) {
            const k="RadioGroup"+n;if(!Object.hasOwn(objConfig,k))continue;
            if(!Number.isInteger(objConfig[k])||objConfig[k]<0||objConfig[k]>255)throw new RangeError(k);
            objOverrides[k]=objConfig[k];
        }
    }
    const objEffective=Object.keys(objOverrides).length?View_SKU_CFG(arrMOT,Tip_Block,objOverrides,DiagIni,SpeedConst):objStored;
    const arrRows=[];
    for(const strName of Object.keys(objEffective).sort((a,b)=>a.localeCompare(b,"en",{numeric:true}))) {
        for(const [strProp,Value] of Object.entries(objEffective[strName])) {
            const bKnown=Object.hasOwn(objStored[strName]||{},strProp),Stored=objStored[strName]?.[strProp];
            const bOverride=Object.hasOwn(objOverrides,strName)&&
                ((strProp==="Checked"&&/^CheckBox\d+$/.test(strName))||(strProp==="ItemIndex"&&["RadioGroup1","RadioGroup9"].includes(strName)));
            arrRows.push({strName,strProp,Stored,Value,bKnown,bOverride:Boolean(bOverride),bDifferent:!bKnown||Stored!==Value});
        }
    }
    return {Tip_Block,SpeedConst:SpeedConst||1000000,bDefaultSpeedConst:!SpeedConst,
        nBytes:arrMOT.length,nRequired,nCovered,nMissing:nRequired-nCovered,
        nComponents:Object.keys(objEffective).length,nOverrides:arrRows.filter(r=>r.bOverride&&r.bDifferent).length,
        objChecksum:CheckSUM_DumpMOT(arrMOT),objConfigCheck:checkConfig_Fail(arrMOT),
        objValidation:Dump_SKU_CFG(objStored),arrRows};
}

// Fixed-capacity live sweep. Keep the retained history untouched; the
// ordinal (dropped + retained) determines the sweep boundary. Only the
// current sweep is displayed, even when T2 has skipped screen refreshes.
function BuildSensorLiveSweep(objOsc,nDropped,nCapacity=256) {
    const nFrames=objOsc.nFrames,nTotal=nDropped+nFrames;
    if(!Number.isSafeInteger(nDropped)||nDropped<0||!Number.isInteger(nCapacity)||nCapacity<2||
        !Number.isInteger(nFrames)||nFrames<1||nFrames>nCapacity||!Number.isSafeInteger(nTotal))return null;
    const nSweep=Math.floor((nTotal-1)/nCapacity)+1;
    const nVisible=Math.min(nFrames,(nTotal-1)%nCapacity+1);
    return {nSweep,nTotal,nFrames:nVisible,nCapacity,nMax:512,
        arrSeries:objOsc.arrSeries.map(s=>({...s,arrValues:s.arrValues.slice(-nVisible)}))};
}
