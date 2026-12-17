// Initial functional facade for the original TForm1.
// Existing global helper remains available for compatibility.
"use strict";

const arrMainPages = ["DataSheet", "ErrorSheet", "pol", "RoadTestPage",
    "TabSheet4", "OscPage", "TabSheet1", "TabSheet8", "TabSheet12"];

class TForm1 {
    constructor() {
        this.PageControl1 = {ActivePage: {PageIndex: 0}};
        this.Com_RealTime_F = false;
        this.Pcb_Test_Disable = false;
        this.objData = {};
    }

    PageControl1Change(strPage) {
        const nIndex = arrMainPages.indexOf(strPage);
        if (nIndex < 0) throw new RangeError("PageControl1");
        this.PageControl1.ActivePage.PageIndex = nIndex;
        this.Com_RealTime_F = false;
        this.Pcb_Test_Disable = false;
        return nIndex;
    }

    // Partial ViewInfo: only explicitly supplied identification fields.
    ViewInfo() {
        const d = this.objData;
        const objLabels = {};
        for (const n of [26,27,28,29,30,31,32,33,34,35,38,39,93,44,45,46,47,52,53,54,55,146,148,156,161,163,193,514,520]) {
            objLabels[`Label${n}`] = "Нет информации.";
        }
        for (const n of [569,627,643]) objLabels[`Label${n}`] = "";
        if (!d.bOfflineSnapshot && !d.Com_Connected_F) return objLabels;
        const i = d.objIdentification || {};
        const byte = n => Number.isInteger(n) && n >= 0 && n <= 255;
        const pad = n => String(n).padStart(2, "0");
        if (byte(i.Def_Config_3) && i.Def_Config_3 !== 255) objLabels.Label193 = i.Def_Config_3 & 1 ? "12V" : "24V";
        if (byte(i.ADRE_M_M) && byte(i.ADRE_Y_M) && i.ADRE_M_M >= 1 && i.ADRE_M_M <= 12 && i.ADRE_Y_M > 0 && i.ADRE_Y_M <= 99) {
            objLabels.Label28 = pad(i.ADRE_M_M) + ".20" + pad(i.ADRE_Y_M);
            if (byte(i.ADRE_NH) && byte(i.ADRE_NL) && byte(i.ADRE_Lot_M)) {
                objLabels.Label26 = pad(i.ADRE_M_M) + "." + pad(i.ADRE_Y_M) + "." +
                    (i.ADRE_Lot_M < 255 ? pad(i.ADRE_Lot_M) + "." : "") +
                    String(i.ADRE_NH * 256 + i.ADRE_NL).padStart(5, "0");
            }
        }
        objLabels.Label27 = d.DiagIni?.ReadString("Производитель", "name", "") || "Нет информации.";
        if (i.NumCh_Block === 4 || i.NumCh_Block === 6) objLabels.GroupBox6 = `Электронный блок ${i.NumCh_Block}S/${i.NumCh_Block}M`;
        if (i.arrChangeDate?.length === 3 && i.arrChangeDate.every(byte) && i.arrChangeDate[0] > 0 && i.arrChangeDate[0] <= 31 && i.arrChangeDate[1] >= 1 && i.arrChangeDate[1] <= 12 && i.arrChangeDate[2] <= 99) objLabels.Label31 = pad(i.arrChangeDate[0]) + "." + pad(i.arrChangeDate[1]) + ".20" + pad(i.arrChangeDate[2]);
        if (Number.isInteger(i.nChangeCode) && i.nChangeCode > 0 && i.nChangeCode <= 0xffffff) objLabels.Label30 = String(i.nChangeCode);
        return objLabels;
    }

    // Separate offline identification display; do not invent Delphi label mappings.
    ViewMoto_Ident() {
        const i = this.objData.objIdentification;
        if (!this.objData.bOfflineSnapshot || !i || ![i.KeyByte1, i.KeyByte2, i.KeyByte3].every(n => Number.isInteger(n) && n >= 0 && n <= 255)) return "";
        const bMatch = KeyTest(this.objData.Tip_Block, i, this.objData.DiagIni);
        return `Moto_Ident: ${[i.KeyByte1, i.KeyByte2, i.KeyByte3].map(ByteToHexStr).join(" ")}; Tip_Block: ${this.objData.Tip_Block}` +
            (bMatch === null ? "" : bMatch ? "; KeyTest: совпадение" : "; KeyTest: несовпадение");
    }

    // Original glyph codes: 0 unavailable, 1 active, 2 clear, 3 passive.
    ViewError() {
        const d = this.objData;
        const arr = new Uint8Array(27);
        if (!d.bOfflineSnapshot && !d.Com_Connected_F) return arr;
        const objError = new TFormError(d);
        const arrAvailable = errorAvailability(d);
        for (let Tag = 0; Tag < 27; Tag++) {
            if (arrAvailable[Tag]) arr[Tag] = d.Active_Errors_Array[Tag] ? 1 : objError.PasErr(Tag) ? 3 : 2;
        }
        return arr;
    }

    ByteToHexStr(Bt) {
        return ByteToHexStr(Bt);
    }
}

// ATMEL_EPROM: строки таблицы, включая заголовок в строке 0.
// constnotfound — изменяемый флаг вызывающего кода.
function DATAE(ConstName, ATMEL_EPROM, objState) {
    let nResult = 0;
    let flfound = false;
    for (let loop = 1; loop < ATMEL_EPROM.length; loop++) {
        if (ATMEL_EPROM[loop][0] !== ConstName) continue;
        const strValue = String(ATMEL_EPROM[loop][1]).trim();
        if (!/^[+-]?\d+$/.test(strValue)) throw new RangeError("DATAE: Integer");
        nResult = Number(strValue);
        if (nResult < -2147483648 || nResult > 2147483647) {
            throw new RangeError("DATAE: Integer");
        }
        flfound = true;
    }
    if (!flfound) objState.constnotfound = true;
    return nResult;
}

// Simulator-only session; T1 and T2 retain the original thread names.
function createDiagnosticSession(objSnapshot, fnIni, fnView, fnError, fnPage = () => 1, fnCommand = createDiagnosticSimulator(objSnapshot)) {
    const FormISO = new TFormISO(fnCommand);
    const T2 = new ScreenRefreshThread(fnView, 100, objError => { T1.Terminate(); fnError(objError); });
    const T1 = new ComThread(
        () => diagnosticPageMode(fnPage()) === "diagnostic"
            ? acquireDiagnosticSnapshot(FormISO, objSnapshot, fnIni()) : null,
        objData => { if (objData !== null && diagnosticPageMode(fnPage()) === "diagnostic") T2.Publish(objData); },
        objError => { T2.Terminate(); fnError(objError); }
    );
    return {
        T1, T2, FormISO,
        PageControl1Change() {
            T1.Invalidate();
            T2.Invalidate();
        },
        Start() {
            if (!T1.Start()) return false;
            T2.Start();
            return true;
        },
        Terminate() {
            T1.Terminate();
            T2.Terminate();
        }
    };
}

// Only implemented read-only modes are enabled. No hardware commands for other pages.
function diagnosticPageMode(nPage) {
    if (!Number.isInteger(nPage) || nPage < 0 || nPage > 8) throw new RangeError("PageIndex");
    return nPage === 0 || nPage === 1 ? "diagnostic" : "idle";
}
