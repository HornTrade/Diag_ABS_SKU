"use strict";

// Read-only names from the explicitly chosen Motorola INC. Use exact byte
// addresses (including LoadMotoRAM's multi-byte suffixes), never nearest
// symbols, guessed offsets, a firmware identification or current INI values.
function MonitorRAMSymbol(objMap,nAddress) {
    if(!objMap||!Number.isInteger(nAddress)||nAddress<0||nAddress>0xffff||
        !Number.isInteger(objMap.RamStart)||!Array.isArray(objMap.arrRows))return null;
    const i=nAddress-objMap.RamStart;
    if(i<0||i>=objMap.arrRows.length)return null;
    const r=objMap.arrRows[i];
    return r?.nAddress===nAddress&&typeof r.strName==="string"&&r.strName?r.strName:null;
}

function FormatMonitorSymbolAddress(objMap,nAddress) {
    const str=FormatMonitorAddress(nAddress);
    if(!objMap||!Number.isInteger(nAddress))return str;
    return str+"\n"+(MonitorRAMSymbol(objMap,nAddress)??"нет в INC");
}

// Map the view's actual recording only. For Graph D0-D7, use exactly
// the Raw indexes from decodeCanFrame, not the channel ordinal.
function BuildMonitorRecordingDetails(strKind,objView,s,objFile,objMap) {
    const nFormat=objView?.NumberOsc,bLive=objView?.bLive===true;
    if(strKind!=="osc"&&strKind!=="can")return [];
    let arr=null,strSource="";
    if(bLive){
        if(strKind==="osc"&&nFormat===20&&s?.nOscFrames>0&&s.nOscRecordedChannels===20&&
            s.arrOscRecordAddresses?.length===20){
            arr=s.arrOscRecordAddresses;strSource="COM · карта записи";
        }else if(strKind==="can"&&nFormat===20&&s?.nCANFrames>0&&
            Number.isInteger(s.nCANRecordedAddress)&&s.nCANRecordedAddress>=0x80&&s.nCANRecordedAddress+12<=0x1900){
            arr=arrRecordMapCANOffsets.map(off=>s.nCANRecordedAddress+off);strSource="COM · карта записи";
        }
    }else{
        const p=objFile?.objPassport;
        // The UI attaches p only after a successful SHA-256 match.
        if(p?.kind===strKind&&p.channels===nFormat&&p.channels===objFile.NumberOsc&&
            p.frameCount===objFile.nFrames&&p.byteLength===objFile.bufData?.length&&p.addressSource==="ack22"&&
            p.channels===20&&p.addresses?.length===(strKind==="osc"?20:12)){
            arr=p.addresses;strSource="BIN · паспорт";
        }
    }
    if(!arr)return [];
    const offsets=strKind==="can"&&objView.bDecoded?[1,4,7,10,2,5,8,11]:
        Array.from({length:strKind==="can"?12:24},(_,i)=>i);
    return offsets.map((n,i)=>{
        const nAddress=arr[n];
        if(!Number.isInteger(nAddress)||nAddress<0x80||nAddress>=0x1900)return "";
        const strAddr=FormatMonitorSymbolAddress(objMap,nAddress).replaceAll("\n"," · ");
        return strSource+" · "+(strKind==="can"&&objView.bDecoded?"Raw"+(n+1)+" · ":"")+strAddr+
            (objMap?" (имя из локального INC)":"");
    });
}
