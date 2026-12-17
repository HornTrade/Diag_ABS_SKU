// Initial functional facade for the original TForm1.
// Existing global helper remains available for compatibility.
"use strict";

class TForm1 {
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
function createDiagnosticSession(objSnapshot, fnIni, fnView, fnError) {
    const FormISO = new TFormISO(createDiagnosticSimulator(objSnapshot));
    const T2 = new ScreenRefreshThread(fnView);
    const T1 = new ComThread(
        () => acquireDiagnosticSnapshot(FormISO, objSnapshot, fnIni()),
        objData => T2.Publish(objData),
        objError => { T2.Terminate(); fnError(objError); }
    );
    return {
        T1, T2, FormISO,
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
