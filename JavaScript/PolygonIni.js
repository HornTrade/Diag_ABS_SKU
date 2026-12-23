// Local Polygon subset of the original LoadABSIniFile / SaveABSIniFile.
// Uses the same case-insensitive sections and keys as Delphi; no DOM or ECU.
"use strict";

const arrPolygonRoadNames = Object.freeze([
    "сухой бетон, µ_max 0,85", "мокрый бетон, µ_max 0,7",
    "мокрый бетон, µ_max 0,5", "снег, µ_max 0,35",
    "сухой лед, µ_max 0,2", "мокрый лед, µ_max 0,08"
]);

function parsePolygonSpeed(v) {
    const strValue = typeof v === "number" || typeof v === "string"
        ? String(v).trim().replace(",", ".") : "";
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(strValue)) return null;
    const fValue = Number(strValue);
    return fValue >= 0 && Number.isFinite(Math.fround(fValue)) ? fValue : null;
}

function isPolygonRoadIndex(nIndex) {
    return Number.isInteger(nIndex) && nIndex >= 0 && nIndex < arrPolygonRoadNames.length;
}

function LoadABSIniFile(objIni) {
    const arrWarnings = [];
    const fnBool = (strSection, strKey, bDefault) => {
        const strValue = objIni.ReadString(strSection, strKey, null);
        if (strValue === null) return bDefault;
        if (/^(true|false)$/i.test(strValue.trim())) return /^true$/i.test(strValue.trim());
        const nValue = objIni.ReadInteger(strSection, strKey, NaN);
        if (Number.isInteger(nValue)) return nValue !== 0;
        arrWarnings.push(strSection + "." + strKey);
        return bDefault;
    };
    const strV0 = objIni.ReadString("Poly", "V0", null);
    const fV0 = strV0 === null ? 36 : parsePolygonSpeed(strV0);
    if (fV0 === null) arrWarnings.push("Poly.V0");
    const fnRoad = strKey => {
        const nIndex = objIni.ReadInteger("Poly", strKey, NaN);
        if (isPolygonRoadIndex(nIndex)) return nIndex;
        if (objIni.ReadString("Poly", strKey, null) !== null) arrWarnings.push("Poly." + strKey);
        return 0;
    };
    // A legacy JS INI can have no Poly_Enable section: keep its all-visible
    // behavior. Once the section is present, unspecified entries use Delphi false.
    const bHasVisibility = objIni.sections.has("poly_enable");
    const arrHiddenSeries = arrChartLegendNames.filter(strName =>
        !fnBool("Poly_Enable", strName, !bHasVisibility));
    return Object.freeze({
        FileCarName: objIni.ReadString("Poly", "FileCar", ""),
        MaxSizeOnRun: fnBool("Poly", "MaxSizeOnRun", false),
        V0: fV0 === null ? 36 : fV0,
        DorogaL: fnRoad("DorogaL"), DorogaR: fnRoad("DorogaR"),
        arrHiddenSeries: Object.freeze(arrHiddenSeries),
        arrWarnings: Object.freeze(arrWarnings)
    });
}

// Create a new INI for download, preserving unrelated sections and keys.
// The source INI is not modified if validation/encoding/export fails.
function SaveABSIniFile(objIni, objSettings) {
    const fV0 = parsePolygonSpeed(objSettings.V0);
    if (fV0 === null) throw Error("Poly.V0 / Edit32: неверная скорость");
    if (!isPolygonRoadIndex(objSettings.DorogaL) || !isPolygonRoadIndex(objSettings.DorogaR))
        throw Error("Poly.DorogaL/DorogaR: неверный индекс покрытия");
    if (typeof objSettings.MaxSizeOnRun !== "boolean") throw Error("Poly.MaxSizeOnRun: неверное значение");
    if (typeof objSettings.FileCarName !== "string") throw Error("Poly.FileCar: неверное имя");
    if (!Array.isArray(objSettings.arrHiddenSeries) ||
        objSettings.arrHiddenSeries.some(strName => !arrChartLegendNames.includes(strName)))
        throw Error("Poly_Enable: неизвестная серия");
    const setHidden = new Set(objSettings.arrHiddenSeries);
    const objCopy = new TIniFile(new Map(Array.from(objIni.sections, ([strSection, mapValues]) =>
        [strSection, new Map(mapValues)])));
    objCopy.WriteString("Poly", "FileCar", objSettings.FileCarName);
    objCopy.WriteString("Poly", "MaxSizeOnRun", objSettings.MaxSizeOnRun ? "1" : "0");
    objCopy.WriteString("Poly", "V0", String(fV0));
    objCopy.WriteString("Poly", "DorogaL", String(objSettings.DorogaL));
    objCopy.WriteString("Poly", "DorogaR", String(objSettings.DorogaR));
    for (const strName of arrChartLegendNames)
        objCopy.WriteString("Poly_Enable", strName, setHidden.has(strName) ? "0" : "1");
    return objCopy;
}
