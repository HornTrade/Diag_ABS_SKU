"use strict";

// Link_Processor.pas: ReadAllError / ReadAddError.
// ComBuf uses indices 1..256; index 0 is unused.
class TFormISO {
    constructor() {
        this.Active_Errors_Array = new Uint16Array(27);
    }

    decodeErrorResponse(Link_ProcBufIn, arrLayout) {
        const arrNext = this.Active_Errors_Array.slice();
        const fnByte = nIndex => {
            const nValue = Link_ProcBufIn?.[nIndex];
            if (!Number.isInteger(nValue) || nValue < 0 || nValue > 255) {
                throw new RangeError(`ComBuf[${nIndex}] unavailable or invalid`);
            }
            return nValue;
        };
        for (const [nCategory, nLow, nHigh] of arrLayout) {
            arrNext[nCategory] = fnByte(nLow) + (nHigh === undefined ? 0 : 256 * fnByte(nHigh));
        }
        // Commit only after the entire response has been validated.
        this.Active_Errors_Array.set(arrNext);
        return arrNext;
    }

    // Offline response-processing portion only; no transport or EEPROM read.
    ReadAllError(Link_ProcBufIn) {
        return this.decodeErrorResponse(Link_ProcBufIn, [
            [0, 1, 2], [1, 3, 4], [2, 5, 6], [3, 7, 8], [4, 9, 10],
            [5, 11], [6, 12, 13], [7, 14, 15], [8, 16, 17], [9, 18, 19],
            [10, 20], [11, 21], [12, 26], [13, 22], [14, 23], [15, 24], [16, 25]
        ]);
    }

    ReadAddError(Link_ProcBufIn, Tip_Block) {
        if (!Number.isInteger(Tip_Block) || Tip_Block < 0 || Tip_Block > 255) {
            throw new RangeError("Tip_Block");
        }
        if (Tip_Block <= 3) return this.Active_Errors_Array.slice();
        return this.decodeErrorResponse(Link_ProcBufIn, [
            [17, 1, 2], [18, 3, 4], [24, 5], [19, 6, 7], [20, 8, 9],
            [22, 10], [23, 11], [21, 12, 13], [25, 14], [26, 15]
        ]);
    }
}
