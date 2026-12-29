"use strict";

// CSV is a secondary, read-only representation of the complete native BIN.
// The raw timestamp and all stored bytes are preserved, including a Delphi
// format marker and the unused CAN tail. No inference from the current INI.
const nMonitorCSVMaxFrames=500000,nMonitorCSVChunkFrames=2048;

function MonitorCSVShape(strKind,nChannels) {
    if(strKind==="osc"&&[12,16,20,24].includes(nChannels))return nChannels;
    if(strKind==="can"&&[20,24].includes(nChannels))return 24;
    throw RangeError("CSV: неподдерживаемый формат записи");
}

// Source must be a snapshot of a native COM export or a loaded BIN object.
// Passport addresses are only associated with the already matched local file.
function MonitorCSVMap(strKind,strSource,objBIN,s=null) {
    const nFormat=objBIN.NumberOsc;
    let arr=null,strMapSource="UNKNOWN";
    if(strSource==="COM"){
        if(strKind==="osc"){
            if(s?.arrOscRecordAddresses!=null){
                if(nFormat!==20)throw RangeError("CSV: адреса обычной записи не соответствуют формату");
                arr=validateLegacyOscMonitorAddresses(s.arrOscRecordAddresses);
            }
        }else if(s?.nCANRecordedAddress!=null){
            const n=s.nCANRecordedAddress;
            if(nFormat!==20||!Number.isInteger(n)||n<0x80||n+12>0x1900)
                throw RangeError("CSV: CANAddress вне RAM");
            arr=arrRecordMapCANOffsets.map(off=>n+off);
        }
        if(arr)strMapSource="COM_ACK22";
    }else if(strSource==="FILE"){
        if(objBIN.objPassport){
            const p=ValidateRecordMapPassport(objBIN.objPassport);
            if(p.kind!==strKind||p.channels!==nFormat||p.frameCount!==objBIN.nFrames||
                p.byteLength!==objBIN.bufData.length)throw Error("CSV: паспорт не соответствует BIN");
            arr=p.addresses?.slice()??null;
            if(arr)strMapSource="BIN_PASSPORT";
        }
    }else throw RangeError("CSV: неизвестный источник");
    return {arrAddresses:arr,strMapSource};
}

// Each chunk comprises whole rows. Yield between chunks to keep the UI and
// the existing COM keepalive responsive; no separate transport loop.
async function ExportMonitorRecordingCSV(strKind,strSource,objBIN,s=null,fnYield=()=>new Promise(r=>setTimeout(r,0))) {
    if(!objBIN||!(objBIN.bufData instanceof Uint8Array))throw Error("CSV: нет записи");
    const nFormat=objBIN.NumberOsc,nStored=MonitorCSVShape(strKind,nFormat),nSize=nStored+4,
        a=objBIN.bufData,nFrames=a.length/nSize;
    if(!Number.isInteger(nFrames)||nFrames<1||nFrames!==objBIN.nFrames)
        throw RangeError("CSV: неверный размер / число кадров");
    if(nFrames>nMonitorCSVMaxFrames)throw RangeError("CSV: более "+nMonitorCSVMaxFrames+" кадров; BIN сохранён");
    const {arrAddresses,strMapSource}=MonitorCSVMap(strKind,strSource,objBIN,s);
    const bCAN=strKind==="can",view=new DataView(a.buffer,a.byteOffset,a.byteLength),nFirst=view.getInt32(0,true);
    const bMarker=bCAN?nFirst===nCanTimeMarker:mapRoadMarkers.has(nFirst);
    if(!bCAN&&bMarker&&mapRoadMarkers.get(nFirst)!==nFormat)
        throw RangeError("CSV: маркер дорожной записи не соответствует формату");
    const arrHeader=["Frame","TimerSynch_raw","Time_ms","Delphi_marker","Source","AddressSource","Format"];
    if(bCAN)arrHeader.push("CAN_ID",...Array.from({length:8},(_,i)=>"D"+i));
    for(let i=0;i<nStored;i++){
        const n=arrAddresses?.[i];
        arrHeader.push((bCAN?"Raw":"Ch")+(i+1)+(Number.isInteger(n)?"_0x"+n.toString(16).toUpperCase().padStart(4,"0"):""));
    }
    const arrChunks=["\uFEFF"+arrHeader.join(";")+"\r\n"];
    let arrRows=[],nPrevious=-Infinity;
    for(let i=0;i<nFrames;i++){
        const nOffset=i*nSize,nRaw=view.getInt32(nOffset,true),bFirstMarker=bMarker&&i===0;
        // Marker overwrote the real first timestamp. Keep the original number
        // in TimerSynch_raw but leave Time_ms empty; never invent a measurement.
        if(!bFirstMarker){
            if(nRaw<nPrevious)throw RangeError("CSV: нарушен порядок TimerSynch");
            nPrevious=nRaw;
        }
        const bytes=a.subarray(nOffset+4,nOffset+nSize);
        const row=[i+1,nRaw,bFirstMarker?"":nRaw,bFirstMarker?1:0,strSource,strMapSource,nFormat];
        if(bCAN){
            const f=decodeCanFrame({TimerSynch:nRaw,Osc:bytes},nFormat);
            row.push(f.key,...f.data);
        }
        row.push(...bytes);
        arrRows.push(row.join(";")+"\r\n");
        if(arrRows.length===nMonitorCSVChunkFrames){
            arrChunks.push(arrRows.join(""));arrRows=[];
            if(i+1<nFrames)await fnYield();
        }
    }
    if(arrRows.length)arrChunks.push(arrRows.join(""));
    return {arrChunks,nFrames,nFormat,nStored,strMapSource};
}

function MonitorCSVFileName(strName,strKind,strSource) {
    const name=String(strName??"").replace(/[\\/\x00-\x1f\x7f]/g,"_").replace(/\.[^.]+$/,"")||"record";
    return name+"-"+strKind+"-"+strSource.toLowerCase()+".csv";
}
