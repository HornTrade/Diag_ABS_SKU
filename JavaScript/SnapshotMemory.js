// Read-only inspection of already accepted diagnostic captures.
// Form1.Button26Click / Motdump: no Flash/RAM/EEPROM requests or writes.
"use strict";

function snapshotMemoryBytes(arr,strName) {
    if(!Array.isArray(arr)||arr.length<1||arr.length>2048||
       !Array.from(arr).every(comByte))throw new RangeError(strName+": неверные байты");
    return Object.freeze(arr.slice());
}
function snapshotMemoryHex(n,nDigits=4){return n.toString(16).toUpperCase().padStart(nDigits,"0");}
function snapshotMemoryTime(v){return typeof v==="string"&&Number.isFinite(Date.parse(v))?v:null;}

// Delphi Button81/Button41 originally read Flash through Form6. The v1
// snapshot has logical sector records, not confirmed absolute addresses.
function snapshotMemorySensorGroup(strSensor) {
    return strSensor==="AGS"||strSensor==="SAS"?strSensor+"Config":"";
}
function snapshotMemoryHasSensorConfig(d,strSensor) {
    if(!snapshotMemorySensorGroup(strSensor)||d?.version!==1||![8,9].includes(d.Tip_Block))return false;
    const a=d.objSensors?.[strSensor+"_CFG_Buff"];
    return Array.isArray(a)&&[200,1024].includes(a.length)&&Array.from(a).every(comByte);
}

// Address kinds are distinct. In fixed 8/9/10 profiles, a small 0x6F selector
// selects an 8-byte response, NOT eight consecutive physical RAM addresses.
function BuildSnapshotMemory(d,DiagIni,strSource="Принятый снимок") {
    loadDiagnosticSnapshot(d,DiagIni); // Same validation as accepted snapshot import.
    const arrRegions=[],v=d.version;
    const time={strStartedAt:snapshotMemoryTime(d.captureStartedAt),strCapturedAt:snapshotMemoryTime(d.capturedAt)};
    const add=(strId,strGroup,strName,arr,strKind="offset",nBase=null,strSpace="Запись снимка",objTime=time,bDerived=false)=>{
        const arrBytes=snapshotMemoryBytes(arr,strId);
        if(!["offset","address","selector","sector"].includes(strKind)||
            (strKind!=="offset"&&(!Number.isInteger(nBase)||nBase<0||nBase>65535))||
            (strKind==="address"&&nBase+arrBytes.length>65536)||
            (strKind==="sector"&&nBase+arrBytes.length>1024)||
            (strKind==="selector"&&arrBytes.length!==8))throw new RangeError(strId+": адресация");
        const r={strId,strGroup,strName,strKind,nBase,strSpace,bDerived,
            strStartedAt:objTime.strStartedAt??null,strCapturedAt:objTime.strCapturedAt??null,arrBytes};
        arrRegions.push(Object.freeze(r));return r;
    };
    const errors=(name,arr)=>add(name,"Errors",name,arr,"offset",null,"Ответ команды",
        d.activeErrorsCapturedAt!==undefined&&["ReadAllError","ReadAddError"].includes(name)?
            {strStartedAt:null,strCapturedAt:d.activeErrorsCapturedAt}:time);
    // Keep command replies distinct from memory regions; no address inferred.
    errors("ReadAllError",d.ReadAllError);
    if(v!==1||d.Tip_Block>3)errors("ReadAddError",d.ReadAddError);
    if(v===1){
        if(d.Moto_Ident!==undefined)errors("Moto_Ident",d.Moto_Ident);
        if(d.RunawayLoad!==undefined)errors("RunawayLoad",d.RunawayLoad);
        if(d.ECUID_Data!==undefined)add("ECUID_Data","Errors","ECUID_Data",d.ECUID_Data,"offset",null,"Сохранённые данные идентификации");
        if(d.Tip_Block<=3)add("NumBit_ErrByte","Errors","NumBit_ErrByte",d.NumBit_ErrByte,"offset",null,"Сохранённая таблица битов ошибок");
        if(d.DumpMOT!==undefined)add("DumpMOT","Configuration","DumpMOT",d.DumpMOT,"offset",null,"Логические смещения DumpMOT (база не подтверждена)");
        // v1 stores the backing image, not proof of a physical 2048-byte read.
        add("DumpEPROM","EEPROM","DumpEPROM",d.DumpEPROM,"offset",null,"Сохранённый образ EEPROM v1 (физическая ёмкость не подтверждена)");
        for(const strSensor of ["AGS","SAS"]) {
            const strGroup=snapshotMemorySensorGroup(strSensor),s=d.objSensors;
            const a=s?.[strSensor+"_CFG_Buff"],t=s?.[strSensor+"_CFG_Tail"],p=s?.[strSensor+"_PGM_CRC"];
            const strSpace=strSensor+": смещения сектора CFG (физическая база снимком не подтверждена)";
            if(a!==undefined) {
                const id=strSensor+"_CFG_Buff";
                add(id,strGroup,id,a,"sector",0,strSpace+(a.length===200?
                    "; записано только начало, "+(t?"хвост в отдельной области":"хвост отсутствует"):"; сохранены все 1024 байта"));
            }
            if(t!==undefined) {
                const id=strSensor+"_CFG_Tail";
                add(id,strGroup,id,t,"sector",1016,strSpace+"; отдельные последние 8 байт");
            }
            if(p!==undefined) {
                const id=strSensor+"_PGM_CRC";
                add(id,strGroup,id,p,"offset",null,strSensor+": отдельная сохранённая CRC программы (не байты сектора CFG)");
            }
        }
    }
    if(isFullDiagnosticSnapshot(d)){
        if(v===3){
            add("RAMConfig","Configuration","RAMConfig",d.RAMConfig,"address",objFullProfile.nRAMBase,"RAM-конфигурация (исходные 400 байт)");
            add("DumpMOT","Configuration","DumpMOT",snapshotConfigLogical(d),"offset",null,"Логическая конфигурация: RAMConfig[1..399]",time,true);
        }else{
            const l=parseLegacyHeader(d.ResetVector,d.Adress_Ident,d.ResetVectorAddress);
            add("RAMConfig","Configuration","RAMConfig / DumpMOT",d.RAMConfig,"address",l.DumpMOTStart,"Область конфигурации из Adress_Ident");
            if(d.ResetVectorAddress===0xFFFE){
                add("ResetVector","LegacyHeader","ResetVector",d.ResetVector.slice(0,2),"address",0xFFFE,"Вектор запуска FFFE–FFFF");
                add("ResetVectorTail","LegacyHeader","ResetVector (хвост ответа)",d.ResetVector.slice(2),"offset",null,"Остальные 6 байт ответа FFFE; физические адреса не подтверждены");
            }else add("ResetVector","LegacyHeader","ResetVector",d.ResetVector,"address",0xFFF8,"Вектор (сохранённый блок)");
            add("Adress_Ident","LegacyHeader","Adress_Ident",d.Adress_Ident,"address",l.Program_Start,"Заголовок идентификации");
            add("EEPROMMap","LegacyHeader","EEPROMMap",d.EEPROMMap,"address",l.adrEEPROM_ATMEGA,"Таблица адресов EEPROM (не данные EEPROM)");
            add("ROMChecksum","LegacyHeader","ROMChecksum",d.ROMChecksum,"address",l.adrCheckSumRom,"Сохранённые контрольные суммы (не образ ROM)");
        }
        add("DumpEPROM","EEPROM","DumpEPROM",d.DumpEPROM,"address",0,"EEPROM (собственное адресное пространство)");
        // Use only existing validated plans and records, never synthesize
        // missing optional sections or merge two reads of the same location.
        const a=[
            ["IdentityRead",validateECUIdentityRead],["MeasurementRead",validateECUMeasurementRead],
            ["CANRead",validateECUCANRead],["VDCRead",validateECUVDCRead],
            ["SensorRead",validateECUSensorRead],["LampRead",validateECULampRead],
            ["PcbRead",validateECUPcbRead],["MDTRead",validateECUMDTRead],
            ["CANRawRead",validateECUCANRawRead],["FirmwareRead",validateECUFirmwareRead]
        ];
        let nHistory=0,nDropped=0;
        const addFrame=(strGroup,strPrefix,plan,objRaw)=>{
            const objTime={strStartedAt:objRaw.startedAt,strCapturedAt:objRaw.capturedAt};
            for(const p of plan){
                const strName=strPrefix+p.strName;
                add(strGroup+"."+strName,strGroup,strName,objRaw[p.strName],v===3?"selector":"address",p.nAddress,
                    v===3?"Селектор ответа 0x6F (не физический адрес)":"Сохранённое RAM-окно",objTime);
            }
        };
        for(const [strGroup,validate] of a){
            if(d[strGroup]===undefined)continue;
            const checked=validate(d);
            if(strGroup==="SensorRead"&&d.SensorHistory!==undefined){
                const h=validateECUSensorHistory(d,checked);nHistory=h.arrFrames.length;nDropped=h.nDropped;
                h.arrFrames.forEach((f,i)=>addFrame("SensorHistory","Frame"+String(i+1).padStart(3,"0")+".",checked.plan,f));
            }
            addFrame(strGroup,"",checked.plan,checked.objRaw);
        }
        return snapshotMemoryCatalog(d,strSource,arrRegions,nHistory,nDropped,time);
    }
    return snapshotMemoryCatalog(d,strSource,arrRegions,0,0,time);
}
function snapshotMemoryCatalog(d,strSource,arrRegions,nHistory,nDropped,time){
    const ids=new Set(arrRegions.map(r=>r.strId));
    if(ids.size!==arrRegions.length)throw new Error("Повтор идентификатора области");
    return Object.freeze({strFormat:"ABS-Diag-SnapshotMemory-v1",nSnapshotVersion:d.version,Tip_Block:d.Tip_Block,
        strSource:String(strSource),...time,nHistory,nDropped,
        nStoredBytes:arrRegions.filter(r=>!r.bDerived).reduce((n,r)=>n+r.arrBytes.length,0),
        arrRegions:Object.freeze(arrRegions)});
}
function snapshotMemoryLocation(r){
    if(r.strKind==="selector")return "Селектор "+snapshotMemoryHex(r.nBase)+" (DEC "+r.nBase+")";
    if(r.strKind==="address")return snapshotMemoryHex(r.nBase)+"–"+snapshotMemoryHex(r.nBase+r.arrBytes.length-1)+" HEX";
    if(r.strKind==="sector")return "Смещения сектора "+snapshotMemoryHex(r.nBase)+"–"+snapshotMemoryHex(r.nBase+r.arrBytes.length-1)+" HEX";
    return "Смещения 0000–"+snapshotMemoryHex(r.arrBytes.length-1)+" HEX";
}
function snapshotMemoryByteLocation(r,nOffset){
    if(!Number.isInteger(nOffset)||nOffset<0||nOffset>=r.arrBytes.length)throw new RangeError("Смещение");
    return r.strKind==="address"||r.strKind==="sector"?snapshotMemoryHex(r.nBase+nOffset):snapshotMemoryHex(nOffset);
}
function snapshotMemoryPage(r,nPage,nPageSize=256){
    if(nPageSize!==256||!Number.isInteger(nPage)||nPage<0||nPage*256>=r.arrBytes.length)throw new RangeError("Страница Motdump");
    const nStart=nPage*256,nEnd=Math.min(r.arrBytes.length,nStart+256),arrRows=[];
    // The separate eight-byte tail begins at sector offset 03F8, not
    // 03F0. Align its row and leave the eight unsaved positions empty.
    const nStartRow=r.strKind==="sector"?nStart-((r.nBase+nStart)%16):nStart;
    for(let i=nStartRow;i<nEnd;i+=16){
        const arrCells=Array.from({length:16},(_,j)=>{
            const nOffset=i+j;
            if(nOffset<nStart||nOffset>=nEnd)return null;
            const nValue=r.arrBytes[nOffset];
            return {nOffset,nValue,strHex:ByteToHexStr(nValue),strLocation:snapshotMemoryByteLocation(r,nOffset)};
        });
        arrRows.push({strLocation:r.strKind==="sector"?snapshotMemoryHex(r.nBase+i):snapshotMemoryByteLocation(r,i),arrCells});
    }
    return {nPage,nPages:Math.ceil(r.arrBytes.length/256),nStart,nEnd,arrRows};
}
function snapshotMemoryFind(c,strGroup,strFilter=""){
    const q=String(strFilter).trim().toLowerCase();
    return c.arrRegions.filter(r=>(strGroup===""||r.strGroup===strGroup)&&
        (!q||(r.strId+" "+r.strName+" "+r.strSpace+" "+snapshotMemoryLocation(r)).toLowerCase().includes(q)));
}
function snapshotMemoryBinary(r){return Uint8Array.from(r.arrBytes);}
function snapshotMemoryFileName(r,c){
    const s=r.strId.replace(/[^A-Za-z0-9_.-]/g,"_");
    const k=r.strKind==="offset"?"offset":r.strKind==="selector"?"selector_"+snapshotMemoryHex(r.nBase):
        r.strKind==="sector"?"sector_"+snapshotMemoryHex(r.nBase):"base_"+snapshotMemoryHex(r.nBase);
    return "ABS_Diag_Snapshot_v"+c.nSnapshotVersion+"_"+s+"_"+k+".bin";
}
function snapshotMemoryJSON(c){return JSON.stringify(c,null,2)+"\n";}
