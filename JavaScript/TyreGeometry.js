"use strict";

// Literal rg1Click lookup from Delphi. These nominal values are not calculated
// from the size labels and are not measured tyre rolling diameters.
const arrTyrePreset = Object.freeze([
    "0.75", "0.78", "0.83", "0.94", "1.03", "1.00", "1.06", "0.99", "1.07"
]);

function GetTyrePreset(nIndex) {
    return Number.isInteger(nIndex) && nIndex >= 0 && nIndex < arrTyrePreset.length ?
        arrTyrePreset[nIndex] : null;
}

// Accept decimal text only; comma and point are both valid for fractional
// dimensions. Empty, zero, negative, exponential and hex input are not sizes.
function ParseTyreNumber(strValue, bInteger = false) {
    if (typeof strValue !== "string") return null;
    const s = strValue.trim();
    if (!(bInteger ? /^\d+$/ : /^\d+(?:[.,]\d+)?$/).test(s)) return null;
    const n = Number(s.replace(",", "."));
    if (!Number.isFinite(n) || n <= 0 ||
        (bInteger && (!Number.isInteger(n) || n > 2147483647))) return null;
    return n;
}

// Edit343Click: width (mm), aspect ratio (%), rim diameter (inches).
// Delphi ffFixed with 2 fractional digits; no ECU limits are inferred.
function CalcTyreDiameter(strWidth, strRatio, strRim) {
    const nWidth = ParseTyreNumber(strWidth, true), nRatio = ParseTyreNumber(strRatio, true),
        nRim = ParseTyreNumber(strRim);
    if (nWidth === null || nRatio === null || nRim === null ||
        !Number.isSafeInteger(nWidth * nRatio)) return null;
    const nDiameter = (nWidth * nRatio / 50 + nRim * 25.4) / 1000;
    if (!Number.isFinite(nDiameter) || nDiameter >= 1e21) return null;
    const s = nDiameter.toFixed(2);
    return Number(s) > 0 ? s : null;
}
