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

// Offline edit session. Tracks touched cells, even when restored to original.
class TDumpEditor {
    constructor(DumpEPROM) {
        if (DumpEPROM.length > 2048) {
            throw new RangeError("EEPROMSize");
        }
        this.dataArray = Uint8Array.from(DumpEPROM);
        this.changeArray = new Uint8Array(DumpEPROM.length);
    }

    GdumpSetEditText(Sender, ACol, ARow, Value) {
        if (Value === "") {
            return;
        }
        const nAddress = (ACol - 1) + (ARow - 1) * 16;
        if (!Number.isInteger(ACol) || !Number.isInteger(ARow) ||
            ACol < 1 || ACol > 16 || ARow < 1 || nAddress >= this.dataArray.length) {
            throw new RangeError("Gdump cell");
        }
        if (!/^\d+$/.test(Value) || Number(Value) > 255) {
            throw new RangeError("Byte");
        }
        this.dataArray[nAddress] = Number(Value);
        this.changeArray[nAddress] = 1;
    }

    // Prepare a local change list only. No ECU writes or security bypass.
    collectPendingChanges() {
        const arrChanges = [];
        for (let nAddress = 0; nAddress < this.dataArray.length; nAddress++) {
            if (this.changeArray[nAddress]) {
                arrChanges.push({ address: nAddress, value: this.dataArray[nAddress] });
            }
        }
        return arrChanges;
    }

    ViewDump() {
        return ViewDump(this.dataArray);
    }
}
