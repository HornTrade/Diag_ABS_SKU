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
function validateOscColors(arrColors) {
    if (!Array.isArray(arrColors)||arrColors.length!==24||
        !Array.from(arrColors).every(s=>typeof s==="string"&&/^#[0-9a-f]{6}$/i.test(s)))
        throw Error("Osc channel colors");
    return arrColors.slice();
}

// Independent local oscilloscope playback. Original circular sweep occupies
// x=1..599; y is the stored byte, not a physical unit or decoded CAN value.
class OscPlayback {
    constructor(fnClock=()=>performance.now()) {
        this.fnClock=fnClock;
        this.arrSelected=Array(24).fill(true);
        this.arrColors=arrOscColors.slice();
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

    SetColors(arrColors) { this.arrColors=validateOscColors(arrColors); }

    Osc_Deffinition(arrSelected=this.arrSelected) {
        if (!Array.isArray(arrSelected)||arrSelected.length!==24||
            !Array.from(arrSelected).every(v=>typeof v==="boolean")) throw new RangeError("Osc channel selection");
        this.arrSelected=arrSelected.slice();
        return arrOscChecks.map((n,i)=>({
            CheckBox:"CheckBox"+n,OscLabel:"Label"+arrOscLabels[i],AddressEdit:"Edit"+arrOscAddressEdits[i],
            Color:this.arrColors[i],Available:i<this.NumberOsc,Enabled:i<this.NumberOsc&&this.arrSelected[i]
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

// Real OscRead recording. Separate from the diagnostic JSON and from local
// file playback. Every complete frame is retained until the explicit limit;
// a sweep reset changes only the visible window, not the recorded bytes.
const nOscLiveLimit=100000,nOscLivePeriod=100,nOscLiveMinGap=20;
function liveOscNumber(objCapture) {
    if(!isFullDiagnosticSnapshot(objCapture))return 0;
    const nTip=objCapture.objIdentification?.Tip_Block;
    // v4 legacy full capture has already validated Tip_CPU=21 / Adress_Ident.
    if(nTip===6&&objCapture.version===4)return 20;
    return [8,9,10].includes(nTip)&&objCapture.version===3?24:0;
}
class TOscRecording {
    constructor(){this.Reset();}
    Reset(){
        this.NumberOsc=0;this.arrFrames=[];this.nSweepStart=0;this.nStart=null;this.nLastEnd=null;
        this.strStartedAt=null;this.nDuration=null;
    }
    Begin(NumberOsc){
        if(![20,24].includes(NumberOsc))throw new RangeError("OscRead: NumberOsc");
        if(this.NumberOsc&&this.NumberOsc!==NumberOsc)throw new RangeError("OscRead: профиль изменён");
        this.NumberOsc=NumberOsc;
    }
    Append(Osc,nStarted,nEnded){
        if(![20,24].includes(this.NumberOsc)||Osc?.length!==this.NumberOsc||
            !Array.from(Osc).every(n=>Number.isInteger(n)&&n>=0&&n<=255)||
            !Number.isFinite(nStarted)||!Number.isFinite(nEnded)||nEnded<nStarted||
            (this.nLastEnd!==null&&nStarted<this.nLastEnd)||this.arrFrames.length>=nOscLiveLimit)
            throw new RangeError("OscRead: кадр, время или предел записи");
        const nStart=this.nStart??nEnded,TimerSynch=Math.round(nEnded-nStart);
        if(TimerSynch<0||TimerSynch>2147483647)throw new RangeError("OscRead: TimerSynch");
        if(this.nStart===null){this.nStart=nStart;this.strStartedAt=new Date().toISOString();}
        this.arrFrames.push({TimerSynch,Osc:Uint8Array.from(Osc)});
        this.nDuration=nEnded-nStarted;this.nLastEnd=nEnded;
        const nCount=this.arrFrames.length-this.nSweepStart;
        if(nCount>599)this.nSweepStart+=Math.floor((nCount-1)/599)*599;
    }
    ClearSweep(){this.nSweepStart=this.arrFrames.length;}
    Export(){
        if(!this.arrFrames.length)throw new RangeError("OscRead: нет записи");
        // Unmarked native format: preserve every TimerSynch, including the
        // first sample and actual pauses. Select 20/24 on offline import.
        return encodeRoad(this.arrFrames,this.NumberOsc);
    }
    View(arrSelected,arrColors,strState,bCanStart){
        const arrChannels=arrOscChecks.map((n,i)=>({
            CheckBox:"CheckBox"+n,OscLabel:"Label"+arrOscLabels[i],AddressEdit:"Edit"+arrOscAddressEdits[i],
            Color:arrColors[i],Available:i<this.NumberOsc,Enabled:i<this.NumberOsc&&arrSelected[i]
        }));
        const arrSweep=this.arrFrames.slice(this.nSweepStart),f=this.arrFrames.at(-1);
        return {bLive:true,NumberOsc:this.NumberOsc,arrChannels,arrSweep,OscPos:arrSweep.length||1,
            nIndex:this.arrFrames.length,nTotal:this.arrFrames.length,bRunning:strState==="running",
            bPausing:strState==="pausing",bCanStart,nTimestamp:f?.TimerSynch,nLimit:nOscLiveLimit,
            arrCaptions:arrChannels.map((c,i)=>c.Enabled&&f?String(f.Osc[i]):"")};
    }
}

// RoadTestPage: the three Delphi writers store a format marker in the first
// TimerSynch, not an actual timestamp. The unmarked file format is explicit.
// decodeRoad remains the exact low-level decoder (also used by CAN.js).
const mapRoadMarkers=new Map([[2147483007,24],[2147483504,20],[2147483647,16]]);
function decodeRoadRecording(bufData,nFallback=24) {
    if (![12,16,20,24].includes(nFallback)) throw new RangeError("NumberOsc");
    const nMarker=bufData.byteLength>=4?new DataView(bufData.buffer,bufData.byteOffset,bufData.byteLength).getInt32(0,true):undefined;
    const nMarked=mapRoadMarkers.get(nMarker),NumberOsc=nMarked??nFallback;
    const arrFrames=decodeRoad(bufData,NumberOsc);
    if (!arrFrames.length) throw new RangeError("Пустая дорожная запись");
    // As in the 24-channel Delphi reader, use the next available timestamp
    // for the overwritten first one. No original bytes are modified.
    if (nMarked) arrFrames[0].TimerSynch=arrFrames[1]?.TimerSynch??0;
    let nPrevious=-Infinity;
    for (const f of arrFrames) {
        if (f.TimerSynch<nPrevious) throw new RangeError("Road: нарушен порядок TimerSynch");
        nPrevious=f.TimerSynch;
    }
    return {arrFrames,NumberOsc,nMarker:nMarked?nMarker:undefined};
}

const arrRoadChecks=[13,14,15,18,17,16,21,20,19,24,23,22,90,91,92,93,96,97,98,99,347,348,349,350];
const arrRoadFormatNames={12:"Old road File",16:"Old16 road File",20:"New road File",24:"New24 road File"};

// Static inspection, independent of the accepted playback timers.
// DFM RoadTestBox width is 600, not the 660 entries of Delphi's work array.
class RoadReview {
    constructor() {
        this.nWindow=600;
        this.nPlotBottom=260;
        this.nTimeStep=500;
        this.arrSelected=Array(24).fill(true);
        this.arrColors=arrOscColors.slice();
        this.Load([],0);
    }

    Load(arrFrames,NumberOsc,strFileName="",nMarker=undefined) {
        this.arrFrames=[];
        this.NumberOsc=0;
        this.strFileName="";
        this.nMarker=undefined;
        this.StartRT_View();
        if (!Array.isArray(arrFrames)||(![12,16,20,24].includes(NumberOsc)&&!(NumberOsc===0&&!arrFrames.length)))
            throw new RangeError("Road NumberOsc");
        let nPrevious=-Infinity;
        for (const f of arrFrames) {
            if (!Number.isInteger(f?.TimerSynch)||f.TimerSynch<nPrevious||f.Osc?.length!==NumberOsc||
                !(Array.isArray(f.Osc)||ArrayBuffer.isView(f.Osc))||
                !Array.from(f.Osc).every(n=>Number.isInteger(n)&&n>=0&&n<=255)) throw new RangeError("Road frame");
            nPrevious=f.TimerSynch;
        }
        this.arrFrames=arrFrames;
        this.NumberOsc=NumberOsc;
        this.strFileName=strFileName;
        this.nMarker=nMarker;
        this.StartRT_View();
    }

    StartRT_View() {
        this.nOffset=0;
        this.strMode="time";
        this.ClearCursor();
    }

    ClearCursor() {
        this.objAnchor=null;
        this.objCursor=null;
    }

    ScrollBar1Change(nOffset) {
        if (!Number.isFinite(nOffset)) throw new RangeError("Road offset");
        this.nOffset=Math.min(this.nMaxOffset,Math.max(0,Math.trunc(nOffset)));
        this.ClearCursor();
    }

    get nMaxOffset() {return Math.max(0,this.arrFrames.length-this.nWindow);}

    SetColors(arrColors) { this.arrColors=validateOscColors(arrColors); }

    SetChannel(nChannel,bEnabled) {
        if (!Number.isInteger(nChannel)||nChannel<0||nChannel>=24) throw new RangeError("Road channel");
        this.arrSelected[nChannel]=!!bEnabled;
    }

    SetTimeStep(nTimeStep) {
        if (!Number.isInteger(nTimeStep)||nTimeStep<1||nTimeStep>2147483647) throw new RangeError("Интервал меток: целое число от 1 до 2147483647 мс");
        this.nTimeStep=nTimeStep;
    }

    SetMode(strMode) {
        if (!["time","slope"].includes(strMode)) throw new RangeError("Road mode");
        this.strMode=strMode;
        this.ClearCursor();
    }

    RoadTestBoxMouseMove(x,y) {
        if (!Number.isFinite(x)||!Number.isFinite(y)) return false;
        const nX=Math.floor(x);
        if (nX<0||nX>=this.nWindow||!this.arrFrames[this.nOffset+nX]) {
            this.objCursor=null;
            return false;
        }
        this.objCursor={nX,nY:Math.max(this.nPlotBottom-255,Math.min(this.nPlotBottom,Math.floor(y)))};
        return true;
    }

    RoadTestBoxMouseDown(x,y) {
        if (!this.RoadTestBoxMouseMove(x,y)) return false;
        if (this.strMode==="slope"&&this.objAnchor) this.objAnchor=null;
        else this.objAnchor={...this.objCursor};
        return true;
    }

    DrawRoadTimer() {
        return this.arrFrames.length?this.arrFrames.at(-1).TimerSynch-this.arrFrames[0].TimerSynch:undefined;
    }

    DrawRoadTest() {
        const arrSweep=this.arrFrames.slice(this.nOffset,this.nOffset+this.nWindow);
        const f=this.objCursor?arrSweep[this.objCursor.nX]:undefined;
        const fAnchor=this.objAnchor?arrSweep[this.objAnchor.nX]:undefined;
        const arrMarkers=[];
        // Bucket crossings at actual captured samples; no invented intermediate frames.
        for (let i=1;i<arrSweep.length;i++) {
            if (Math.trunc(arrSweep[i].TimerSynch/this.nTimeStep)!==Math.trunc(arrSweep[i-1].TimerSynch/this.nTimeStep))
                arrMarkers.push({nX:i,nTime:arrSweep[i].TimerSynch});
        }
        const nDelta=f&&fAnchor?f.TimerSynch-fAnchor.TimerSynch:undefined;
        // Delphi ruler: only a geometric estimate assuming four byte units per km/h.
        // Undefined for zero time or absent marker. It never asserts real acceleration.
        const fSlope=this.strMode==="slope"&&nDelta?
            (this.objAnchor.nY-this.objCursor.nY)/4/nDelta*1000/3.6:undefined;
        return {
            NumberOsc:this.NumberOsc,strFileName:this.strFileName,nMarker:this.nMarker,
            strFormat:arrRoadFormatNames[this.NumberOsc]??"",nTotal:this.arrFrames.length,
            nOffset:this.nOffset,nMaxOffset:this.nMaxOffset,nTimeStep:this.nTimeStep,
            nDuration:this.DrawRoadTimer(),arrSweep,arrMarkers,nPlotBottom:this.nPlotBottom,
            strMode:this.strMode,objCursor:this.objCursor,objAnchor:this.objAnchor,
            nTimestamp:f?.TimerSynch,bFirstEstimated:!!(f&&this.nMarker&&this.nOffset+this.objCursor.nX===0),nDelta,fSlope,fG:fSlope===undefined?undefined:Math.abs(fSlope/9.81),
            arrChannels:arrRoadChecks.map((n,i)=>({
                CheckBox:"CheckBox"+n,Caption:"R"+(i+1),Color:this.arrColors[i],
                Available:i<this.NumberOsc,Enabled:i<this.NumberOsc&&this.arrSelected[i],
                Value:f&&i<this.NumberOsc?String(f.Osc[i]):""
            }))
        };
    }
}


// RoadTestBox consumes complete frames from the existing COM monitor.
// Never copy the whole capture or restart the transport on view changes.
class TRoadLiveReview extends RoadReview {
    constructor(){
        super();
        this.bAcquiring=false;
        this.strOscState="idle";
    }
    Update(objRecording,strOscState){
        const bAcquiring=strOscState!=="idle";
        if(this.arrFrames!==objRecording.arrFrames||this.NumberOsc!==objRecording.NumberOsc){
            this.arrFrames=objRecording.arrFrames;
            this.NumberOsc=objRecording.NumberOsc;
            this.strFileName=this.NumberOsc?"COM · "+this.NumberOsc+" кан.":"COM";
            this.nMarker=undefined;
            this.StartRT_View();
        }else if(this.bAcquiring&&!bAcquiring){
            // Delphi Stop Test returns to the start of the completed recording.
            this.StartRT_View();
        }
        this.bAcquiring=bAcquiring;
        this.strOscState=strOscState;
        if(bAcquiring){
            this.nOffset=this.nMaxOffset;
            this.ClearCursor();
        }
    }
    ScrollBar1Change(nOffset){
        if(!this.bAcquiring)super.ScrollBar1Change(nOffset);
    }
    SetMode(strMode){
        if(!this.bAcquiring)super.SetMode(strMode);
    }
    RoadTestBoxMouseMove(x,y){
        return !this.bAcquiring&&super.RoadTestBoxMouseMove(x,y);
    }
    DrawRoadTest(){
        const v=super.DrawRoadTest();
        if(this.bAcquiring&&this.arrFrames.length){
            const f=this.arrFrames.at(-1);
            v.arrChannels.forEach((c,i)=>{if(c.Available)c.Value=String(f.Osc[i]);});
        }
        return {...v,bLive:true,bAcquiring:this.bAcquiring,strOscState:this.strOscState};
    }
}
