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

// Read-only subset of TForm1.View_SKU_CFG used by CheckBox_140 and ParamChange.
// The explicitly supplied version-1 objConfig remains authoritative for its
// diagnostic fields. Other values are decoded only when the required bytes exist.
function View_SKU_CFG(DumpMOT, Tip_Block, objConfig) {
    const objValues = {};
    const set = (strName, strProp, value) => { objValues[strName] = {[strProp]: value}; };
    const has = (...arrOffsets) => arrOffsets.every(n => Number.isInteger(DumpMOT?.[n]) &&
        DumpMOT[n] >= 0 && DumpMOT[n] <= 255);
    const bit = (strName, nOffset, nMask) => {
        if (has(nOffset)) set(strName, "Checked", Boolean(DumpMOT[nOffset] & nMask));
    };
    const value = (strName, nOffset, fnFormat = String) => {
        if (has(nOffset)) set(strName, "Text", fnFormat(DumpMOT[nOffset]));
    };
    // DSC_Config_3, including the original orientation flags and derived switches.
    if (Tip_Block !== 3 && has(58)) {
        for (const [n, nMask] of [[80,16], [73,64], [81,128]]) bit("CheckBox" + n, 58, nMask);
        set("CheckBox299", "Checked", (DumpMOT[58] & 192) === 192);
        set("CheckBox357", "Checked", Boolean(DumpMOT[58] & 16));
    }
    // All direct CheckBox_140 input switches, in source-address order.
    for (const [nOffset, arrBits] of [
        [151, [[115,2]]], [161, [[131,128]]],
        [179, [[136,1],[140,16]]], [242, [[158,8]]],
        [252, [[166,4]]], [266, [[174,4]]],
        [275, [[208,32],[209,64]]],
        [288, [[212,2],[216,32],[218,128]]], [290, [[225,64]]],
        [303, [[228,2],[232,16],[233,32]]], [309, [[239,8],[241,32]]],
        [317, [[257,64]]], [323, [[263,8],[264,16],[265,32],[269,128]]],
        [329, [[267,1],[274,128]]], [335, [[288,16]]],
        [339, [[293,4],[294,8]]], [340, [[302,16]]], [342, [[328,32]]]
    ]) for (const [nCheck, nMask] of arrBits) bit("CheckBox" + nCheck, nOffset, nMask);

    // Dependent edit fields; retain the formats in View_SKU_CFG.
    if (Tip_Block !== 3) {
        value("Edit69", 69); value("Edit63", 71);
        value("Edit97", 92, n => (n / 100).toFixed(2));
        value("Edit99", 94, n => (n / 32).toFixed(1));
    }
    for (const [strName, nOffset] of [
        ["Edit405",63], ["Edit105",131], ["Edit190",188],
        ["Edit191",189], ["Edit192",190], ["Edit298",279], ["Edit335",308]
    ]) value(strName, nOffset);
    value("Edit164", 168, n => (n / 100).toFixed(2));
    value("Edit193", 191, n => (n / 20).toFixed(2));
    for (const [strName, nOffset] of [["Edit169",174],["Edit170",176]]) {
        if (has(nOffset, nOffset + 1))
            set(strName, "Text", String(DumpMOT[nOffset] * 256 + DumpMOT[nOffset + 1]));
    }
    // Compatibility: snapshot v1 historically allows unsigned byte radio indices.
    // Unrepresentable indices remain in the diagnostic data, but display as no selection.
    for (const [strName, value] of Object.entries(objConfig || {})) {
        if (/^CheckBox\d+$/.test(strName)) set(strName, "Checked", value);
        else if (strName === "RadioGroup1" || strName === "RadioGroup9")
            set(strName, "ItemIndex", value >= 0 && value <= 2 ? value : -1);
    }
    return objValues;
}
