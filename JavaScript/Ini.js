// Чтение INI в Windows-1251.
"use strict";

function parseIni(text) {
    const sections = new Map();
    let s = "";
    for (const raw of text.split(/\r?\n/)) {
        const line = raw.trim();
        if (!line || /^(;|#|rem\s)/i.test(line))
            continue;
        const m = line.match(/^\[(.*)\]$/);
        if (m) {
            s = m[1].toLowerCase();
            continue;
        }
        const i = line.indexOf("=");
        if (i < 0)
            continue;
        if (!sections.has(s))
            sections.set(s, new Map());
        sections.get(s).set(line.slice(0, i).trim().toLowerCase(), line.slice(i + 1).trim());
    }
    return new TIniFile(sections);
}

function decodeIni(bytes) {
    return parseIni(new TextDecoder("windows-1251").decode(bytes));
}

// Case-insensitive INI access. Export is normalized, not lossless.
class TIniFile {
    constructor(mapSections = new Map()) {
        this.sections = mapSections;
    }

    ReadString(Section, Ident, Default = "") {
        return this.sections.get(Section.toLowerCase())?.get(Ident.toLowerCase()) ?? Default;
    }

    readString(Section, Ident, Default = "") {
        return this.ReadString(Section, Ident, Default);
    }

    ReadInteger(Section, Ident, Default = 0) {
        const strValue = this.ReadString(Section, Ident).trim();
        if (!/^[+-]?\d+$/.test(strValue)) return Default;
        const nValue = Number(strValue);
        return Number.isInteger(nValue) && nValue >= -2147483648 && nValue <= 2147483647 ? nValue : Default;
    }

    ReadFloat(Section, Ident, Default = 0) {
        const strValue = this.ReadString(Section, Ident).trim().replace(",", ".");
        if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(strValue)) return Default;
        const fValue = Number(strValue);
        return Number.isFinite(fValue) ? fValue : Default;
    }

    WriteString(Section, Ident, Value) {
        const strSection = Section.toLowerCase();
        const strIdent = Ident.toLowerCase();
        const strValue = String(Value);
        if (/[\r\n]/.test(strSection + strIdent + strValue) || /[\[\]]/.test(strSection) || /[=]/.test(strIdent)) {
            throw new RangeError("Invalid INI field");
        }
        if (!this.sections.has(strSection)) this.sections.set(strSection, new Map());
        this.sections.get(strSection).set(strIdent, strValue);
    }

    exportText() {
        const arrLines = [];
        for (const [strSection, mapValues] of this.sections) {
            if (strSection) arrLines.push(`[${strSection}]`);
            for (const [strKey, strValue] of mapValues) arrLines.push(`${strKey}=${strValue}`);
            arrLines.push("");
        }
        return arrLines.join("\r\n");
    }
}

// Обратное преобразование Windows-1251 без сторонних библиотек.
function encodeIni(objIni) {
    const objDecoder = new TextDecoder("windows-1251");
    const mapBytes = new Map();
    for (let nByte = 0; nByte < 256; nByte++) {
        const strChar = objDecoder.decode(Uint8Array.of(nByte));
        if (strChar !== "\uFFFD") mapBytes.set(strChar, nByte);
    }
    const arrBytes = [];
    for (const strChar of objIni.exportText()) {
        if (!mapBytes.has(strChar)) {
            throw new RangeError("Символ вне Windows-1251: " + strChar);
        }
        arrBytes.push(mapBytes.get(strChar));
    }
    return Uint8Array.from(arrBytes);
}
