// Офлайн-декодирование CAN.
"use strict";

// Форматирование значения согласно mainABSdiag.pas.
function CAN_SAE(B) {
    if (B < 0) return "0";
    if (B === 102) return "Err";
    if (B === 130) return "Not";
    return String(B);
}

function decodeCanFile(bytes, NumberOsc = 24) {
    if (![20, 24].includes(NumberOsc))
        throw new RangeError("NumberOsc");
    const groups = new Map();
    for (const f of decodeRoad(bytes, 24)) {
        const p = f.Osc;
        let id = [p[0], p[3], p[6], p[9]];
        if (NumberOsc === 20)
            id = [p[0] >>> 3, ((p[0] << 5) & 224) | ((p[3] & 240) >>> 3) | ((p[3] & 2) >>> 1), ((p[3] << 7) & 128) | ((p[6] >>> 1) & 127), ((p[6] << 7) & 128) | ((p[9] >>> 1) & 127)];
        const key = id.map(ByteToHexStr).join(" ");
        if (!groups.has(key))
            groups.set(key, []);
        groups.get(key).push({ TimerSynch: f.TimerSynch, data: [p[1], p[4], p[7], p[10], p[2], p[5], p[8], p[11]] });
    }
    return groups;
}
