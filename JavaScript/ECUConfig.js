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
