// Офлайн-декодирование CAN.
"use strict";

// Форматирование значения согласно mainABSdiag.pas.
function CAN_SAE(B) {
    if (B < 0) return "0";
    if (B === 102) return "Err";
    if (B === 130) return "Not";
    return String(B);
}

function decodeCanFrame(f,NumberOsc) {
    const p=f.Osc;
    let id=[p[0],p[3],p[6],p[9]];
    if(NumberOsc===20)
        id=[p[0]>>>3,((p[0]<<5)&224)|((p[3]&240)>>>3)|((p[3]&2)>>>1),((p[3]<<7)&128)|((p[6]>>>1)&127),((p[6]<<7)&128)|((p[9]>>>1)&127)];
    return {TimerSynch:f.TimerSynch,key:id.map(ByteToHexStr).join(" "),raw:p.slice(0,12),
        data:[p[1],p[4],p[7],p[10],p[2],p[5],p[8],p[11]]};
}
function decodeCanFrames(bytes, NumberOsc = 24) {
    if (![20, 24].includes(NumberOsc))throw new RangeError("NumberOsc");
    return decodeRoad(bytes,24).map(f=>decodeCanFrame(f,NumberOsc));
}

function decodeCanFile(bytes, NumberOsc = 24) {
    const groups = new Map();
    for (const f of decodeCanFrames(bytes, NumberOsc)) {
        if (!groups.has(f.key)) groups.set(f.key, []);
        groups.get(f.key).push({ TimerSynch: f.TimerSynch, data: f.data });
    }
    return groups;
}

// CANOsc_Read/CANOsc: read-only playback of saved FileFrame records.
// The Delphi writer replaces the FIRST TimerSynch with this format marker.
const nCanTimeMarker=2147483504;
const arrCanDataColors=["#d00000","#007900","#003dd0","#a34c00","#800080","#008287","#76570a","#222222"];

class CANPlayback {
    constructor(fnClock=()=>performance.now()) {
        this.fnClock=fnClock;
        this.nSweepSize=595;
        this.Reset();
    }

    Reset() {
        this.NumberOsc=0;
        this.arrFrames=[];
        this.mapGroups=new Map();
        this.arrIDs=[];
        this.bMarker=false;
        this.bDecoded=false;
        this.strID="*";
        this.arrActive=[];
        this.arrRawSelected=Array(12).fill(true);
        this.arrDataSelected=Array(8).fill(true);
        this.Rewind();
    }

    Load(bufData,NumberOsc) {
        // Invalid replacement never leaves prior file data available.
        this.Reset();
        const arrFrames=decodeCanFrames(bufData,NumberOsc);
        if (!arrFrames.length) throw new RangeError("Пустая запись CAN");
        const bMarker=arrFrames[0].TimerSynch===nCanTimeMarker;
        let nPrevious=-Infinity;
        const mapGroups=new Map();
        for (const [i,f] of arrFrames.entries()) {
            const nTime=bMarker&&i===0?0:f.TimerSynch;
            if (nTime<nPrevious) throw new RangeError("CAN: нарушен порядок TimerSynch");
            nPrevious=nTime;
            f.nTime=nTime;
            if (!mapGroups.has(f.key)) mapGroups.set(f.key,[]);
            mapGroups.get(f.key).push(f);
        }
        this.bMarker=bMarker;
        this.NumberOsc=NumberOsc;
        this.arrFrames=arrFrames;
        this.mapGroups=mapGroups;
        this.arrIDs=[...mapGroups.keys()];
        this.arrActive=arrFrames;
    }

    SelectID(strID) {
        if (!(strID==="*"&&!this.bDecoded)&&!this.mapGroups.has(strID)) throw new RangeError("CAN ID");
        if (strID===this.strID) return;
        this.strID=strID;
        this.arrActive=strID==="*"?this.arrFrames:this.mapGroups.get(strID);
        this.Rewind();
    }

    SetMode(bDecoded) {
        if (!this.arrFrames.length||!!bDecoded===this.bDecoded) return;
        this.bDecoded=!!bDecoded;
        if (this.bDecoded&&this.strID==="*") this.SelectID(this.arrIDs[0]);
        this.Rewind();
    }

    SetChannel(nChannel,bEnabled) {
        const a=this.bDecoded?this.arrDataSelected:this.arrRawSelected;
        if (!Number.isInteger(nChannel)||nChannel<0||nChannel>=a.length) throw new RangeError("CAN channel");
        a[nChannel]=!!bEnabled;
    }

    Clear() {
        this.nSweepStart=this.nIndex;
    }

    Rewind() {
        this.bRunning=false;
        this.nIndex=0;
        this.fElapsed=0;
        this.fStart=0;
        this.Clear();
    }

    CANOsc_Read() {
        if (this.bRunning) return this.Pause();
        if (!this.arrActive.length) return false;
        if (this.nIndex===this.arrActive.length) this.Rewind();
        this.fStart=this.fnClock()-this.fElapsed;
        this.bRunning=true;
        this.CANOsc();
        return true;
    }

    Pause() {
        if (!this.bRunning) return false;
        this.CANOsc();
        this.bRunning=false;
        return true;
    }

    CANOsc() {
        if (!this.bRunning) return false;
        const a=this.arrActive;
        this.fElapsed=Math.max(this.fElapsed,this.fnClock()-this.fStart);
        const nTime=a[0].nTime+this.fElapsed;
        let lo=this.nIndex,hi=a.length;
        while (lo<hi) {
            const mid=lo+Math.floor((hi-lo)/2);
            if (a[mid].nTime<=nTime) lo=mid+1; else hi=mid;
        }
        const bChanged=lo!==this.nIndex;
        this.nIndex=lo;
        const nCount=lo-this.nSweepStart;
        if (nCount>this.nSweepSize)
            this.nSweepStart+=Math.floor((nCount-1)/this.nSweepSize)*this.nSweepSize;
        if (lo===a.length) {
            this.fElapsed=a.at(-1).nTime-a[0].nTime;
            this.bRunning=false;
        }
        return bChanged;
    }

    View() {
        const a=this.bDecoded?this.arrDataSelected:this.arrRawSelected;
        const strField=this.bDecoded?"data":"raw";
        const arrSweep=this.arrActive.slice(this.nSweepStart,this.nIndex).map(f=>f[strField]);
        const f=this.arrActive[this.nIndex-1];
        const arrValues=arrSweep.at(-1);
        return {
            NumberOsc:this.NumberOsc,bMarker:this.bMarker,bDecoded:this.bDecoded,
            arrIDs:this.arrIDs,strID:this.strID,nFileTotal:this.arrFrames.length,
            nTotal:this.arrActive.length,nIndex:this.nIndex,bRunning:this.bRunning,
            nTimestamp:f?.nTime,strFrameID:f?.key,arrSweep,
            arrChannels:a.map((Enabled,i)=>({
                Caption:this.bDecoded?"D"+i:"Ch"+(i+1),
                Color:(this.bDecoded?arrCanDataColors:arrOscColors)[i],
                Enabled,Value:Enabled&&arrValues?String(arrValues[i]):""
            }))
        };
    }
}


// Only the validated legacy header may provide the CAN monitor pointer.
// The twelve bytes are mapped in Delphi's xDownLoadCANAddress order by
// TFormISO; the transport validates the same order and exact zero tail.
function CANMonitorAddress(d) {
    if(!isFullDiagnosticSnapshot(d)||d.version!==4||d.Tip_Block!==6||d.objIdentification?.Tip_Block!==6||d.capture!=="full")
        throw new RangeError("CAN-монитор: только полный снимок Tip_Block=6 / CPU21");
    parseLegacyHeader(d.ResetVector,d.Adress_Ident,d.ResetVectorAddress);
    const n=word16(d.Adress_Ident,59);
    if(!Number.isInteger(n)||n<0x80||n+12>nLegacyROMMin)throw new RangeError("CAN-монитор: CANAddress вне RAM");
    return n;
}
function canMonitorAvailable(d) {
    try{CANMonitorAddress(d);return true;}catch(_){return false;}
}
function exportCANMonitorRecording(r) {
    if(r.NumberOsc!==20||!r.arrFrames.length)throw new RangeError("CAN: нет записи");
    // FileFrame is 28 bytes in Graph001 for both CAN profiles: 4 timestamp
    // + 24 bytes. Keep all twenty received bytes and pad the unused four.
    // Do not overwrite the first timestamp with a marker.
    return encodeRoad(r.arrFrames.map(f=>{
        const a=new Uint8Array(24);a.set(f.Osc);
        return {TimerSynch:f.TimerSynch,Osc:a};
    }),24);
}

class TCANMonitorView {
    constructor(){this.Reset();}
    Reset(){
        this.arrSource=null;this.arrFrames=[];this.mapGroups=new Map();this.arrIDs=[];
        this.bDecoded=false;this.strID="*";this.nClearIndex=0;this.strState="idle";
        this.arrRawSelected=Array(12).fill(true);this.arrDataSelected=Array(8).fill(true);
    }
    Update(r,strState) {
        if(this.arrSource!==r.arrFrames){this.Reset();this.arrSource=r.arrFrames;}
        this.strState=strState;
        let bNewID=false;
        for(let i=this.arrFrames.length;i<r.arrFrames.length;i++){
            const f=decodeCanFrame(r.arrFrames[i],20);f.nTime=f.TimerSynch;
            this.arrFrames.push(f);
            if(!this.mapGroups.has(f.key)){this.mapGroups.set(f.key,[]);bNewID=true;}
            this.mapGroups.get(f.key).push(f);
        }
        if(bNewID)this.arrIDs=[...this.mapGroups.keys()];
    }
    get arrActive(){return this.strID==="*"?this.arrFrames:this.mapGroups.get(this.strID)||[];}
    SelectID(strID){
        if(!(strID==="*"&&!this.bDecoded)&&!this.mapGroups.has(strID))return false;
        if(strID!==this.strID){this.strID=strID;this.nClearIndex=0;}
        return true;
    }
    SetMode(bDecoded){
        if(!this.arrFrames.length||!!bDecoded===this.bDecoded)return;
        this.bDecoded=!!bDecoded;
        if(this.bDecoded&&this.strID==="*")this.strID=this.arrIDs[0];
        if(!this.bDecoded)this.strID="*";
        this.nClearIndex=0;
    }
    SetChannel(n,b){
        const a=this.bDecoded?this.arrDataSelected:this.arrRawSelected;
        if(!Number.isInteger(n)||n<0||n>=a.length)throw new RangeError("CAN channel");
        a[n]=!!b;
    }
    Clear(){this.nClearIndex=this.arrActive.length;}
    View(bCanStart,bAvailable,bConfigured,bLimit=false){
        const a=this.arrActive,f=a.at(-1),strField=this.bDecoded?"data":"raw",
            sel=this.bDecoded?this.arrDataSelected:this.arrRawSelected;
        const nCount=a.length-this.nClearIndex,nStart=this.nClearIndex+(nCount?Math.floor((nCount-1)/595)*595:0);
        const arrSweep=a.slice(nStart).map(f=>f[strField]),arrValues=arrSweep.at(-1);
        return {bLive:true,bCanStart,bAvailable,bConfigured,bLimit,bPausing:this.strState==="pausing",bRunning:this.strState==="running",
            NumberOsc:20,bMarker:false,bDecoded:this.bDecoded,arrIDs:this.arrIDs,strID:this.strID,
            nFileTotal:this.arrFrames.length,nTotal:a.length,nIndex:a.length,nTimestamp:f?.nTime,strFrameID:f?.key,arrSweep,
            arrChannels:sel.map((Enabled,i)=>({Caption:this.bDecoded?"D"+i:"Ch"+(i+1),
                Color:(this.bDecoded?arrCanDataColors:arrOscColors)[i],Enabled,Value:Enabled&&arrValues?String(arrValues[i]):""}))};
    }
}
