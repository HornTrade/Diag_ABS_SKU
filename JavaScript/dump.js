// Представление дампов и поиск изменений.
"use strict";

function dumpRows(bytes, start = 0) {
    return Array.from({ length: Math.ceil(bytes.length / 16) }, (_, i) => ({ address: start + i * 16, bytes: Array.from(bytes.slice(i * 16, i * 16 + 16)) }));
}

function collectChanges(original, edited) {
    if (original.length !== edited.length)
        throw new RangeError("length");
    return Array.from(edited, (value, address) => ({ address, value })).filter(x => original[x.address] !== x.value);
}

// Офлайн-представление таблицы Gdump: адреса HEX, данные DEC.
function ViewDump(DumpEPROM, EEPROMSize = DumpEPROM.length) {
    if (!Number.isInteger(EEPROMSize) || EEPROMSize < 0 || EEPROMSize > DumpEPROM.length) {
        throw new RangeError("EEPROMSize");
    }
    const arrCells = [["", ...Array.from({ length: 16 }, (_, nIndex) =>
        " " + ByteToHexStr(nIndex))]];
    for (const objRow of dumpRows(DumpEPROM.slice(0, EEPROMSize))) {
        arrCells.push([
            " " + objRow.address.toString(16).toUpperCase().padStart(3, "0"),
            ...objRow.bytes.map(String)
        ]);
    }
    return arrCells; // arrCells[Row][Col], Delphi Gdump.Cells[Col, Row].
}
