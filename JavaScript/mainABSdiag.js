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
