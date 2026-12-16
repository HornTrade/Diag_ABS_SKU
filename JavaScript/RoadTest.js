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

// Offline recording. StartTime and clock are in milliseconds, not QPC ticks.
// ComBuf retains Delphi indices 1..256; Osc retains indices 0..23.
let RoadFile = null;

function OpenRoadFile(FileToOpen, NumberOsc = 24, fnClock = () => performance.now()) {
    if (RoadFile !== null) {
        throw new Error("RoadFile already open");
    }
    if (![12, 16, 20, 24].includes(NumberOsc)) {
        throw new RangeError("NumberOsc");
    }
    RoadFile = { FileToOpen, NumberOsc, fnClock, arrFrames: [] };
}

function RefreshOutFile(Buf, StartTime) {
    if (RoadFile === null) {
        throw new Error("RoadFile not open");
    }
    const Osc = new Uint8Array(24);
    for (let Loop = 0; Loop < RoadFile.NumberOsc; Loop++) {
        const nByte = Buf[Loop + 3];
        if (!Number.isInteger(nByte) || nByte < 0 || nByte > 255) {
            throw new RangeError("ComBuf");
        }
        Osc[Loop] = nByte;
    }
    const TimerSynch = Round(RoadFile.fnClock() - StartTime);
    if (!Number.isInteger(TimerSynch) || TimerSynch < -2147483648 || TimerSynch > 2147483647) {
        throw new RangeError("TimerSynch");
    }
    RoadFile.arrFrames.push({ TimerSynch, Osc });
}

// Returns file bytes to the caller; browser cannot silently write arbitrary paths.
function CloseRoadFile() {
    if (RoadFile === null) {
        throw new Error("RoadFile not open");
    }
    const bufData = encodeRoad(RoadFile.arrFrames, 24);
    const strFileName = RoadFile.FileToOpen;
    RoadFile = null;
    return { strFileName, bufData };
}
