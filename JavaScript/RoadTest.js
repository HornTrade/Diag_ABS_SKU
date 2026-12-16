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

// Запись любого из четырёх форматов; по умолчанию FileFrame.
function encodeRoad(frames, NumberOsc = 24) {
    if (![12, 16, 20, 24].includes(NumberOsc)) {
        throw new RangeError("NumberOsc");
    }
    const nSize = 4 + NumberOsc;
    const bufData = new Uint8Array(frames.length * nSize);
    const objView = new DataView(bufData.buffer);
    frames.forEach((objFrame, nIndex) => {
        if (objFrame.Osc.length !== NumberOsc) {
            throw new RangeError("FileFrame.Osc");
        }
        if (!Number.isInteger(objFrame.TimerSynch) ||
            objFrame.TimerSynch < -2147483648 || objFrame.TimerSynch > 2147483647) {
            throw new RangeError("TimerSynch");
        }
        objView.setInt32(nIndex * nSize, objFrame.TimerSynch, true);
        bufData.set(objFrame.Osc, nIndex * nSize + 4);
    });
    return bufData;
}
