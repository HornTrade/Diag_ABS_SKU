// LoadFileCar: explicit local file selection in place of Delphi FindFirst/FindNext.
// No DOM, ECU access, filesystem scanning or modification of source files.
"use strict";

const nCarProfileLimit = 128;
const nCarProfileByteLimit = 1024 * 1024;

function parseCarProfile(strFileName, bufData) {
    if (!/^[^/\\]+\.car$/i.test(strFileName)) throw Error("Ожидается файл .car");
    if (!(bufData instanceof Uint8Array) || !bufData.length || bufData.length > nCarProfileByteLimit)
        throw Error("Недопустимый размер .car");
    if (bufData.includes(0)) throw Error("Бинарные данные вместо .car");
    let objIni;
    try {
        objIni = parseIni(new TextDecoder("utf-8", {fatal: true}).decode(bufData));
    } catch {
        objIni = decodeIni(bufData);
    }
    // Keep StartPolygon defaults for absent optional values, but do not turn a
    // malformed explicit parameter into zero (TIniFile.ReadFloat default).
    const arrMissing = [];
    const objStrictIni = {
        ReadFloat(strSection, strKey, fDefault) {
            const strValue = objIni.ReadString(strSection, strKey, null);
            if (strValue === null) {
                arrMissing.push(strSection + " / " + strKey);
                return fDefault;
            }
            const fValue = objIni.ReadFloat(strSection, strKey, NaN);
            if (!Number.isFinite(Math.fround(fValue))) throw Error("Некорректное число: " + strKey);
            return fValue;
        }
    };
    const objParameters = readCarParameters(objStrictIni);
    // Delegate admissibility of the geometry and regulator to the existing model.
    initializePolygon(objIni, 36, 0, 5, 0, 0, 0);
    return Object.freeze({
        strFileName, strName: strFileName.slice(0, -4), objIni,
        objParameters: Object.freeze(objParameters), arrMissing: Object.freeze(arrMissing)
    });
}

function findCarProfile(arrProfiles, FileCarName) {
    const strName = String(FileCarName || "").trim().toLowerCase();
    if (!strName) return -1;
    const nStem = arrProfiles.findIndex(p => p.strName.toLowerCase() === strName);
    return nStem >= 0 ? nStem : arrProfiles.findIndex(p => p.strFileName.toLowerCase() === strName);
}

async function LoadFileCar(arrFiles, FileCarName = "", fnContinue = () => true) {
    const arrSource = Array.from(arrFiles);
    if (arrSource.length > nCarProfileLimit) throw Error("Не более " + nCarProfileLimit + " файлов .car");
    const arrProfiles = [];
    const setNames = new Set();
    for (const objFile of arrSource) {
        if (!fnContinue()) throw Error("Загрузка отменена");
        const strFileName = objFile.name;
        try {
            if (typeof strFileName !== "string" || !/^[^/\\]+\.car$/i.test(strFileName)) throw Error("Ожидается файл .car");
            if (!Number.isSafeInteger(objFile.size) || objFile.size <= 0 || objFile.size > nCarProfileByteLimit)
                throw Error("Недопустимый размер .car");
            const strKey = strFileName.toLowerCase();
            if (setNames.has(strKey)) throw Error("Повторяющееся имя файла");
            setNames.add(strKey);
            const bufData = new Uint8Array(await objFile.arrayBuffer());
            if (!fnContinue()) throw Error("Загрузка отменена");
            if (bufData.length !== objFile.size) throw Error("Размер файла изменился");
            arrProfiles.push(parseCarProfile(strFileName, bufData));
        } catch (objError) {
            throw Error(strFileName + ": " + objError.message);
        }
    }
    const nFound = findCarProfile(arrProfiles, FileCarName);
    return Object.freeze({
        arrProfiles: Object.freeze(arrProfiles),
        nSelected: nFound >= 0 ? nFound : arrProfiles.length ? 0 : -1
    });
}
