"use strict";

// Optional read-only companion to the original FileFrame BIN. No commands,
// file conversions, INI changes or trust in addresses supplied by a file.
const nRecordMapMaxJSON=16384;
const arrRecordMapCANOffsets=Object.freeze([0,4,8,1,5,9,2,6,10,3,7,11]);

function RecordMapFrameBytes(strKind,nChannels) {
    if(strKind==="osc"&&[20,24].includes(nChannels))return nChannels+4;
    if(strKind==="can"&&nChannels===20)return 28;
    throw new RangeError("Паспорт: неподдерживаемый тип / формат записи");
}

async function RecordMapSHA256(bufData) {
    if(!(bufData instanceof Uint8Array))throw new TypeError("Паспорт: требуется BIN");
    if(typeof globalThis.crypto?.subtle?.digest!=="function")
        throw Error("SHA-256 недоступен: используйте браузер с Web Crypto (file://)");
    const a=new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256",bufData));
    return Array.from(a,n=>n.toString(16).padStart(2,"0")).join("");
}

function ValidateRecordMapPassport(obj) {
    const fail=s=>{throw new RangeError("Паспорт: "+s);};
    if(!obj||typeof obj!=="object"||Array.isArray(obj)||obj.schema!=="ABS_Diag_RecordMap"||obj.version!==1)
        fail("неизвестная схема/версия");
    const arrKeys=["schema","version","kind","channels","frameBytes","frameCount","byteLength","binName","sha256","addressSource","addresses"];
    if(Object.keys(obj).length!==arrKeys.length||arrKeys.some(k=>!Object.hasOwn(obj,k)))fail("неверные поля");
    const nSize=RecordMapFrameBytes(obj.kind,obj.channels);
    if(obj.frameBytes!==nSize||!Number.isInteger(obj.frameCount)||obj.frameCount<1||obj.frameCount>nOscLiveLimit||
        obj.byteLength!==nSize*obj.frameCount)fail("неверный размер / число кадров");
    if(typeof obj.binName!=="string"||!obj.binName||obj.binName.length>255||/[\\/\x00-\x1f\x7f]/.test(obj.binName)||
        !/\.bin$/i.test(obj.binName))fail("неверное имя BIN");
    if(typeof obj.sha256!=="string"||!(/^[a-f0-9]{64}$/).test(obj.sha256))fail("неверный SHA-256");
    let arr=null;
    if(obj.addressSource==="unknown"){
        if(obj.addresses!==null)fail("неизвестные адреса должны быть null");
    }else if(obj.addressSource==="ack22"){
        const a=obj.addresses;
        if(!Array.isArray(a))fail("нет массива адресов");
        if(obj.kind==="osc"){
            if(obj.channels!==20)fail("для 24 каналов адреса не подтверждены");
            arr=validateLegacyOscMonitorAddresses(a);
        }else{
            const n=a[0];
            if(a.length!==12||!Number.isInteger(n)||n<0x80||n+12>0x1900||
                !arrRecordMapCANOffsets.every((off,i)=>a[i]===n+off))fail("неверный порядок адресов CAN");
            arr=a.slice();
        }
    }else fail("неизвестный источник адресов");
    return Object.freeze({schema:obj.schema,version:1,kind:obj.kind,channels:obj.channels,
        frameBytes:nSize,frameCount:obj.frameCount,byteLength:obj.byteLength,binName:obj.binName,
        sha256:obj.sha256,addressSource:obj.addressSource,addresses:arr?Object.freeze(arr):null});
}

function ParseRecordMapPassport(strJSON) {
    if(typeof strJSON!=="string"||strJSON.length>nRecordMapMaxJSON)throw RangeError("Паспорт: слишком большой JSON");
    return ValidateRecordMapPassport(JSON.parse(strJSON.replace(/^\uFEFF/,"")));
}

async function BuildRecordMapPassport(strKind,objExport,s,fnDigest=RecordMapSHA256) {
    if(!objExport||!(objExport.bufData instanceof Uint8Array))throw Error("Паспорт: нет записи COM");
    const nChannels=strKind==="osc"?s.nOscRecordedChannels:20;
    const nFrames=strKind==="osc"?s.nOscFrames:s.nCANFrames;
    const nSize=RecordMapFrameBytes(strKind,nChannels);
    if(!Number.isInteger(nFrames)||nFrames<1||nFrames>nOscLiveLimit||objExport.bufData.length!==nFrames*nSize)
        throw Error("Паспорт: размер BIN не соответствует записи");
    // Snapshot before the first await, independent of subsequent plans/ACKs.
    const arr=strKind==="osc"?(s.arrOscRecordAddresses?.slice()??null):
        (Number.isInteger(s.nCANRecordedAddress)?arrRecordMapCANOffsets.map(n=>n+s.nCANRecordedAddress):null);
    const obj={schema:"ABS_Diag_RecordMap",version:1,kind:strKind,channels:nChannels,frameBytes:nSize,
        frameCount:nFrames,byteLength:objExport.bufData.length,binName:objExport.strFileName,
        sha256:"0".repeat(64),addressSource:arr?"ack22":"unknown",addresses:arr};
    ValidateRecordMapPassport(obj);
    obj.sha256=await fnDigest(objExport.bufData);
    return ValidateRecordMapPassport(obj);
}

// Format and byte count are checked before hashing. The digest binds the
// passport to the *exact* BIN, not its name. It is NOT a signature of the map.
async function MatchRecordMapPassport(objPassport,strKind,objFile,fnDigest=RecordMapSHA256) {
    const p=ValidateRecordMapPassport(objPassport);
    if(!objFile||!(objFile.bufData instanceof Uint8Array))throw Error("Паспорт: сначала загрузите BIN");
    if(p.kind!==strKind||p.channels!==objFile.NumberOsc||p.frameCount!==objFile.nFrames||
        p.byteLength!==objFile.bufData.length)throw Error("Паспорт не соответствует типу, формату или размеру BIN");
    if(await fnDigest(objFile.bufData)!==p.sha256)throw Error("Паспорт не соответствует BIN: SHA-256 не совпадает");
    return p;
}
