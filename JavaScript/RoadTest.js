// Офлайн-обработка записей дорожных испытаний.
"use strict";

function decodeRoad(bytes, NumberOsc = 24) {
    if (![12, 16, 20, 24].includes(NumberOsc))
        throw new RangeError("NumberOsc");
    const size = 4 + NumberOsc;
    if (bytes.length % size)
        throw new Error("Incomplete record");
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const frames = [];
    for (let i = 0; i < bytes.length; i += size)
        frames.push({ TimerSynch: view.getInt32(i, true), Osc: bytes.slice(i + 4, i + size) });
    return frames;
}

function encodeRoad(frames) {
    const bytes = new Uint8Array(frames.length * 28), v = new DataView(bytes.buffer);
    frames.forEach((f, i) => {
        if (f.Osc.length !== 24)
            throw new RangeError("FileFrame.Osc");
        v.setInt32(i * 28, f.TimerSynch, true);
        bytes.set(f.Osc, i * 28 + 4);
    });
    return bytes;
}
