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
