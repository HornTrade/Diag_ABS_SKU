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

// Osc_Deffinition: component identities, channel ordering and inherited VCL colors
// from TForm1. All data is sourced from the selected local road record.
const arrOscChecks=[1,2,3,4,5,6,7,8,9,10,11,12,86,87,88,89,100,101,102,103,341,342,343,346];
const arrOscLabels=[56,57,58,59,60,61,62,63,64,65,66,67,259,260,261,262,279,280,281,282,687,689,690,691];
const arrOscAddressEdits=[1,2,3,4,5,6,7,8,9,10,11,12,14,15,16,17,88,89,90,91,452,453,457,458];
const arrOscColors=[...Array.from({length:4},()=>["#ff0000","#00ff00","#000000"]).flat(),
    ...Array.from({length:3},()=>["#ff0000","#008000","#800000","#000000"]).flat()];

// Independent local oscilloscope playback. Original circular sweep occupies
// x=1..599; y is the stored byte, not a physical unit or decoded CAN value.
class OscPlayback {
    constructor(fnClock=()=>performance.now()) {
        this.fnClock=fnClock;
        this.arrSelected=Array(24).fill(true);
        this.nSweepSize=599;
        this.Load([],0);
    }

    Load(arrFrames,NumberOsc) {
        // Atomic validation: an invalid replacement must not retain a prior trace.
        this.arrFrames=[];
        this.NumberOsc=0;
        this.Rewind();
        if (!Array.isArray(arrFrames)||(![12,16,20,24].includes(NumberOsc)&&
                !(NumberOsc===0&&!arrFrames.length))) throw new RangeError("Osc NumberOsc");
        let nPrevious=-Infinity;
        for (const f of arrFrames) {
            if (!Number.isInteger(f?.TimerSynch)||f.TimerSynch<nPrevious||
                f.Osc?.length!==NumberOsc||
                !(Array.isArray(f.Osc)||ArrayBuffer.isView(f.Osc))||
                !Array.from(f.Osc).every(n=>Number.isInteger(n)&&n>=0&&n<=255))
                throw new RangeError("Osc frame");
            nPrevious=f.TimerSynch;
        }
        // The loader owns these decoded, read-only frames; we never write to them.
        this.arrFrames=arrFrames;
        this.NumberOsc=NumberOsc;
    }

    Osc_Deffinition(arrSelected=this.arrSelected) {
        if (!Array.isArray(arrSelected)||arrSelected.length!==24||
            !Array.from(arrSelected).every(v=>typeof v==="boolean")) throw new RangeError("Osc channel selection");
        this.arrSelected=arrSelected.slice();
        return arrOscChecks.map((n,i)=>({
            CheckBox:"CheckBox"+n,OscLabel:"Label"+arrOscLabels[i],AddressEdit:"Edit"+arrOscAddressEdits[i],
            Color:arrOscColors[i],Available:i<this.NumberOsc,Enabled:i<this.NumberOsc&&this.arrSelected[i]
        }));
    }

    OscStartPos() {
        this.nSweepStart=this.nIndex;
        this.OscPos=1;
    }

    Rewind() {
        this.bRunning=false;
        this.nIndex=0;
        this.fElapsed=0;
        this.fStart=0;
        this.OscStartPos();
    }

    Start() {
        if (this.bRunning||!this.arrFrames.length) return false;
        if (this.nIndex===this.arrFrames.length) this.Rewind();
        this.fStart=this.fnClock()-this.fElapsed;
        this.bRunning=true;
        this.Osc();
        return true;
    }

    Pause() {
        if (!this.bRunning) return false;
        this.Osc();
        this.bRunning=false;
        return true;
    }

    Button10Click() {
        return this.bRunning?this.Pause():this.Start();
    }

    Osc() {
        if (!this.bRunning) return false;
        const a=this.arrFrames;
        this.fElapsed=Math.max(this.fElapsed,this.fnClock()-this.fStart);
        const nTime=a[0].TimerSynch+this.fElapsed;
        // Locate all due frames, not only the most recent one. Skip overwritten
        // complete sweeps in O(log n), including recordings with equal timestamps.
        let lo=this.nIndex,hi=a.length;
        while (lo<hi) {
            const mid=lo+Math.floor((hi-lo)/2);
            if (a[mid].TimerSynch<=nTime) lo=mid+1; else hi=mid;
        }
        const bChanged=lo!==this.nIndex;
        this.nIndex=lo;
        if (bChanged) {
            const nCount=this.nIndex-this.nSweepStart;
            if (nCount>this.nSweepSize)
                this.nSweepStart+=Math.floor((nCount-1)/this.nSweepSize)*this.nSweepSize;
            this.OscPos=this.nIndex-this.nSweepStart;
        }
        if (this.nIndex===a.length) {
            this.fElapsed=a[a.length-1].TimerSynch-a[0].TimerSynch;
            this.bRunning=false;
        }
        return bChanged;
    }

    View() {
        const arrChannels=this.Osc_Deffinition();
        const arrSweep=this.arrFrames.slice(this.nSweepStart,this.nIndex);
        const f=arrSweep.at(-1);
        return {
            NumberOsc:this.NumberOsc,arrChannels,arrSweep,OscPos:this.OscPos,
            nIndex:this.nIndex,nTotal:this.arrFrames.length,bRunning:this.bRunning,
            nTimestamp:this.nIndex?this.arrFrames[this.nIndex-1].TimerSynch:undefined,
            arrCaptions:arrChannels.map((c,i)=>c.Enabled&&f?String(f.Osc[i]):"")
        };
    }
}
