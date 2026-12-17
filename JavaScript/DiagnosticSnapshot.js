"use strict";

// Explicit offline format: raw response bytes, without unused ComBuf[0].
function loadDiagnosticSnapshot(objSnapshot, objIni) {
    const d = objSnapshot;
    if (!d || d.version !== 1) throw new RangeError("Snapshot version");
    function integer(n, max, strName) {
        if (!Number.isInteger(n) || n < 0 || n > max) throw new RangeError(strName);
        return n;
    }
    function bytes(arr, nLength, strName) {
        if (!Array.isArray(arr) || arr.length !== nLength) throw new RangeError(strName);
        return arr.map(n => integer(n, 255, strName));
    }
    const Tip_Block = integer(d.Tip_Block, 255, "Tip_Block");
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
        objConfig, DiagIni: objIni
    };
    if (Tip_Block <= 3) objData.NumBit_ErrByte = bytes(d.NumBit_ErrByte, 41, "NumBit_ErrByte");
    // Validate all categories before exposing the snapshot to the UI.
    for (let Tag = 0; Tag < 27; Tag++) new TFormError({...objData, Tag}).FormShow();
    return objData;
}
