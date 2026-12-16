// Совместимость с Delphi 7: арифметика и преобразования.
"use strict";

function div(a, b) {
    if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || !b)
        throw new RangeError("div");
    return Math.trunc(a / b);
}

function Round(x) {
    const f = Math.floor(x), d = x - f;
    return d === 0.5 ? (f % 2 === 0 ? f : f + 1) : Math.round(x);
}

const ByteToHexStr = b => {
    if (!Number.isInteger(b) || b < 0 || b > 255)
        throw new RangeError("Byte");
    return b.toString(16).toUpperCase().padStart(2, "0");
};

const DecBin = n => (n & 255).toString(2).padStart(8, "0");

function text(s = "") {
    return [...s.matchAll(/'((?:''|[^'])*)'|#(\d+)/g)].map(m => m[2] ? String.fromCharCode(+m[2]) : m[1].replaceAll("''", "'")).join("") || s;
}

// Pascal strings use one-based positions.
function Copy(strValue, nIndex, nCount) {
    if (nCount <= 0) {
        return "";
    }
    return strValue.slice(Math.max(1, nIndex) - 1,
        Math.max(1, nIndex) - 1 + nCount);
}

function Pos(strNeedle, strValue) {
    return strNeedle === "" ? 0 : strValue.indexOf(strNeedle) + 1;
}

function mod(nLeft, nRight) {
    div(nLeft, nRight);
    return nLeft % nRight || 0;
}
