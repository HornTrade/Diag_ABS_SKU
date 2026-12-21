// Представление дампов и поиск изменений.
"use strict";

function dumpRows(bytes, start = 0) {
    return Array.from({ length: Math.ceil(bytes.length / 16) }, (_, i) => ({ address: start + i * 16, bytes: Array.from(bytes.slice(i * 16, i * 16 + 16)) }));
}

function collectChanges(original, edited) {
    if (original.length !== edited.length)
        throw new RangeError("length");
    return Array.from(edited, (value, address) => ({ address, value })).filter(x => original[x.address] !== x.value);
}

// Офлайн-представление таблицы Gdump: адреса HEX, данные DEC.
function ViewDump(DumpEPROM, EEPROMSize = DumpEPROM.length) {
    if (!Number.isInteger(EEPROMSize) || EEPROMSize < 0 || EEPROMSize > DumpEPROM.length) {
        throw new RangeError("EEPROMSize");
    }
    const arrCells = [["", ...Array.from({ length: 16 }, (_, nIndex) =>
        " " + ByteToHexStr(nIndex))]];
    for (const objRow of dumpRows(DumpEPROM.slice(0, EEPROMSize))) {
        arrCells.push([
            " " + objRow.address.toString(16).toUpperCase().padStart(3, "0"),
            ...objRow.bytes.map(String)
        ]);
    }
    return arrCells; // arrCells[Row][Col], Delphi Gdump.Cells[Col, Row].
}

// Offline edit session. Tracks touched cells, even when restored to original.
class TDumpEditor {
    constructor(DumpEPROM) {
        if (DumpEPROM.length > 2048) {
            throw new RangeError("EEPROMSize");
        }
        this.dataArray = Uint8Array.from(DumpEPROM);
        this.changeArray = new Uint8Array(DumpEPROM.length);
    }

    GdumpSetEditText(Sender, ACol, ARow, Value) {
        if (Value === "") {
            return;
        }
        const nAddress = (ACol - 1) + (ARow - 1) * 16;
        if (!Number.isInteger(ACol) || !Number.isInteger(ARow) ||
            ACol < 1 || ACol > 16 || ARow < 1 || nAddress >= this.dataArray.length) {
            throw new RangeError("Gdump cell");
        }
        if (!/^\d+$/.test(Value) || Number(Value) > 255) {
            throw new RangeError("Byte");
        }
        this.dataArray[nAddress] = Number(Value);
        this.changeArray[nAddress] = 1;
    }

    // Prepare a local change list only. No ECU writes or security bypass.
    collectPendingChanges() {
        const arrChanges = [];
        for (let nAddress = 0; nAddress < this.dataArray.length; nAddress++) {
            if (this.changeArray[nAddress]) {
                arrChanges.push({ address: nAddress, value: this.dataArray[nAddress] });
            }
        }
        return arrChanges;
    }

    ViewDump() {
        return ViewDump(this.dataArray);
    }
}

// Offline analysis only. No checksum byte is ever repaired or written.
function CheckSUM_DumpMOT(arrBytes) {
    if (arrBytes.length<128) return {strState:"missing",nRequired:128};
    let nExpected=0;
    for(let i=0;i<126;i++) nExpected+=arrBytes[i];
    const nStored=arrBytes[126]*256+arrBytes[127];
    return {strState:nStored===nExpected?"match":"mismatch",nExpected,nStored,nOffset:126,nWidth:2};
}

// The Motorola Const area (NOT an arbitrary EEPROM): sum all bytes except
// the three trailing checksum bytes, big endian. The preceding three bytes
// contain a stored ROM checksum, not a verification of ROM itself.
function CheckSUM_EEPROM(arrBytes) {
    if (arrBytes.length<6) return {strState:"missing",nRequired:6};
    const n=arrBytes.length;
    let nExpected=0;
    for(let i=0;i<n-3;i++) nExpected+=arrBytes[i];
    const nStored=arrBytes[n-3]*65536+arrBytes[n-2]*256+arrBytes[n-1];
    const nROM=arrBytes[n-6]*65536+arrBytes[n-5]*256+arrBytes[n-4];
    return {strState:nStored===nExpected?"match":"mismatch",nExpected,nStored,nROM,nOffset:n-3,nWidth:3};
}

function dumpAddress(strValue) {
    const s=String(strValue).trim();
    if (!/^(?:0x|\$)?[0-9a-f]{1,4}$/i.test(s)) throw new RangeError("Адрес: HEX 0000–FFFF");
    return parseInt(s.replace(/^(?:0x|\$)/i,""),16);
}

function dumpLiteral(strToken,nMax=255) {
    const s=strToken.trim();
    const n=/^\$[0-9a-f]+$/i.test(s)?parseInt(s.slice(1),16):/^\d+T?$/i.test(s)?Number(s.replace(/T$/i,"")):NaN;
    if (!Number.isSafeInteger(n)||n<0||n>nMax) throw new RangeError("Недопустимое число: "+s);
    return n;
}

// Button39Click in Delphi reads exactly 768 lines of decimal integers.
function decodeDumpMOTText(strText) {
    const a=strText.replace(/^\uFEFF/,"").split(/\r\n|\n|\r/);
    if (a.at(-1)==="") a.pop();
    if (a.length!==768) throw new RangeError("DumpMOT: требуется 768 строк");
    return Uint8Array.from(a.map((s,i)=>{
        if (!/^\s*\d+\s*$/.test(s)) throw new RangeError("DumpMOT: строка "+(i+1));
        try {return dumpLiteral(s);} catch {throw new RangeError("DumpMOT: строка "+(i+1)+" (байт 0–255)");}
    }));
}

// Literal assembly subset used by Delphi LoadMotoRAM. No evaluation,
// include expansion, macros, symbolic expressions or guessing of addresses.
function LoadMotoRAM(strText) {
    const a=strText.replace(/^\uFEFF/,"").split(/\r\n|\n|\r/);
    let RamStart, bOrg=false;
    const arrRows=[],setNames=new Set();
    for(const [i,line] of a.entries()) {
        const strCode=line.split(";")[0].trim();
        if (!strCode) continue;
        const fail=()=>{throw new RangeError("Abs_Regs.inc: строка "+(i+1));};
        if (!bOrg) {
            const m=strCode.match(/^RamStart\s+(?:equ\s+|=\s*)(\$[0-9a-f]{1,4})$/i);
            if (m) {
                if(RamStart!==undefined) fail();
                RamStart=dumpAddress(m[1]);
            } else if (/^org\s+RamStart$/i.test(strCode)) {
                if(RamStart===undefined) fail();
                bOrg=true;
            }
            continue;
        }
        if (/^(?:RamEnd:?|end)$/i.test(strCode)) break;
        const m=strCode.match(/^([A-Za-z_][\w]*)\s+ds\s+(\d+T?|\$[0-9a-f]+)$/i);
        if(!m) fail();
        let n;
        try {n=dumpLiteral(m[2],65536);} catch {fail();}
        if(n<1||RamStart+arrRows.length+n>65536) fail();
        for(let j=0;j<n;j++) {
            const strName=m[1]+(n>1?"_"+(j+1):"");
            if(setNames.has(strName.toLowerCase())) fail();
            setNames.add(strName.toLowerCase());
            arrRows.push({strName,nAddress:RamStart+arrRows.length});
        }
    }
    if(!bOrg||!arrRows.length) throw new RangeError("Abs_Regs.inc: нужны RamStart, org RamStart и ds");
    return {RamStart,arrRows};
}

// LoadMotoEEPROM (read-only): collect literal db bytes up to EEPROM_End.
// Both boundary labels are required; comments and labels are retained.
// Never call the Delphi routine's checksum-update path.
function LoadMotoEEPROM(strText) {
    const a=strText.replace(/^\uFEFF/,"").split(/\r\n|\n|\r/);
    const arrRows=[],arrBytes=[];
    let bMassEnd=false,bEEPROMEnd=false;
    for(const [i,line] of a.entries()) {
        const nComment=line.indexOf(";");
        const code=(nComment<0?line:line.slice(0,nComment)).trim();
        const strComment=nComment<0?"":line.slice(nComment+1).trim();
        if (!code) continue;
        const fail=()=>{throw new RangeError("Abs_Const.asm: строка "+(i+1));};
        const m=code.match(/^(?:([A-Za-z_][\w]*):?\s+)?db\s+(.+)$/i);
        const strLabel=m?.[1]??code.match(/^([A-Za-z_][\w]*):?(?:\s+equ\s+\*)?$/i)?.[1];
        if(m) {
            const strName=m[1]||"";
            const aTokens=m[2].split(",");
            for(const [j,token] of aTokens.entries()) {
                let n;
                try {n=dumpLiteral(token);} catch {fail();}
                if(arrBytes.length>=2048) throw new RangeError("Abs_Const.asm: более 2048 байт");
                arrRows.push({strName:strName+(strName&&aTokens.length>1?"_"+(j+1):""),nOffset:arrBytes.length,nValue:n,strComment});
                arrBytes.push(n);
            }
        } else {
            // Reject anything with an unknown data/layout effect.
            const bPreamble=!arrBytes.length&&!bMassEnd&&
                (/^org\s+(?:\$[0-9a-f]+|[A-Za-z_][\w]*)$/i.test(code)||
                 /^[A-Za-z_][\w]*\s+equ\s+(?:\$[0-9a-f]+|\d+T?)$/i.test(code));
            if(!strLabel&&!bPreamble)fail();
        }
        if(strLabel?.toLowerCase()==="mass_end") {
            if(bMassEnd) fail();
            bMassEnd=true;
        }
        if(strLabel?.toLowerCase()==="eeprom_end") {
            if(!bMassEnd) fail();
            bEEPROMEnd=true;break;
        }
    }
    if(!bMassEnd||!bEEPROMEnd||!arrBytes.length) throw new RangeError("Abs_Const.asm: нужны db, Mass_End и EEPROM_End");
    const dataArray=Uint8Array.from(arrBytes);
    return {dataArray,arrRows,objChecksum:CheckSUM_EEPROM(dataArray)};
}

const arrDumpModes=["raw","ram","eeprom","mot","motText"];
class DumpInspection {
    constructor(bufData,strMode,nBase=0,strFileName="") {
        if(!arrDumpModes.includes(strMode)||strMode==="raw") throw new RangeError("Тип просмотра");
        this.strMode=strMode;
        this.strFileName=strFileName;
        if (!(Array.isArray(bufData)||ArrayBuffer.isView(bufData))||!Array.from(bufData).every(n=>Number.isInteger(n)&&n>=0&&n<=255))
            throw new RangeError("Содержимое дампа: байты 0–255");
        this.bufOriginal=Uint8Array.from(bufData);
        this.dataArray=strMode==="motText"?decodeDumpMOTText(new TextDecoder("windows-1251").decode(this.bufOriginal)):this.bufOriginal.slice();
        if(!this.dataArray.length||this.dataArray.length>(strMode==="mot"||strMode==="motText"?768:2048))
            throw new RangeError("Недопустимый размер дампа");
        this.mapNames=new Map();
        this.SetBase(nBase);
    }
    SetBase(nBase) {
        if(!Number.isInteger(nBase)||nBase<0||nBase+this.dataArray.length>65536) throw new RangeError("Дамп выходит за пределы адресов 0000–FFFF");
        this.nBase=nBase;
    }
    SetRAMMap(objMap) {
        if(this.strMode!=="ram") throw new RangeError("Карта доступна только для RAM");
        // The origin of a capture remains explicit. A map may cover only part of it.
        this.mapNames=new Map(objMap.arrRows.map(r=>[r.nAddress,r.strName]));
    }
    ViewDump() {
        return [["",...Array.from({length:16},(_,i)=>" "+ByteToHexStr(i))],...dumpRows(this.dataArray,this.nBase).map(r=>[
            " "+r.address.toString(16).toUpperCase().padStart(4,"0"),...r.bytes.map(String)])];
    }
    ViewByte(nOffset) {
        if(!Number.isInteger(nOffset)||nOffset<0||nOffset>=this.dataArray.length) return null;
        const nAddress=this.nBase+nOffset,nValue=this.dataArray[nOffset];
        return {nOffset,nAddress,nValue,strHex:ByteToHexStr(nValue),strName:this.mapNames.get(nAddress)||""};
    }
    ViewChecksum() {
        if(this.strMode==="mot"||this.strMode==="motText") return CheckSUM_DumpMOT(this.dataArray);
        if(this.strMode==="eeprom") return CheckSUM_EEPROM(this.dataArray);
        return {strState:"none"};
    }
}

// ATMEL INC: inspect the two sections that LoadATMELInc reads in Delphi.
// The expressions in the parameter section are displayed verbatim, never run.
function LoadATMELInc(strText) {
    if(strText.length>524288) throw new RangeError("ATMEL INC: файл слишком велик");
    const a=strText.replace(/^\uFEFF/,"").split(/\r\n|\n|\r/);
    const arrMarkers=[";ADR EEPROM",";BEGIN_RAM",";END_RAM"];
    const arrPos=arrMarkers.map(s=>{
        const pos=a.reduce((r,line,i)=>{if(line.trim().toUpperCase()===s)r.push(i);return r;},[]);
        if(pos.length!==1)throw new RangeError("ATMEL INC: требуется одна метка "+s);
        return pos[0];
    });
    if(!(arrPos[1]<arrPos[2])) throw new RangeError("ATMEL INC: нарушен порядок меток");
    const arrParams=[],arrRAM=[];
    function parseEqu(line,i) {
        const nComment=line.indexOf(";");
        const strCode=(nComment<0?line:line.slice(0,nComment)).trim();
        const strComment=nComment<0?"":line.slice(nComment);
        if(!strCode)return {strComment};
        const m=strCode.match(/^([A-Za-z_][\w]*):?\s+equ\s+(.+)$/i);
        if(!m) {
            if(/\bequ\b/i.test(strCode))throw new RangeError("ATMEL INC: строка "+(i+1)+" (EQU)");
            return {strComment};
        }
        return {strName:m[1],strValue:m[2].trim(),strComment};
    }
    for(let i=0;i<arrPos[0];i++) {
        const r=parseEqu(a[i],i);
        if(r.strName)arrParams.push({...r,nLine:i+1});
        else if(r.strComment)arrParams.push({strName:a[i].trim(),strValue:"",strComment:"",nLine:i+1,bComment:true});
    }
    for(let i=arrPos[1]+1;i<arrPos[2];i++) {
        const r=parseEqu(a[i],i);
        if(!r.strName)continue;
        // The original RAM reader interprets even a bare token as HEX.
        const m=r.strValue.match(/^(?:(?:\$|0x)([0-9a-f]{1,4})|([0-9a-f]{1,4})h?)$/i);
        if(!m)throw new RangeError("ATMEL INC: строка "+(i+1)+" (адрес RAM HEX 0000–FFFF)");
        arrRAM.push({...r,nLine:i+1,nAddress:parseInt(m[1]||m[2],16)});
    }
    if(!arrParams.some(r=>!r.bComment)||!arrRAM.length)throw new RangeError("ATMEL INC: отсутствуют EQU-параметры или адреса RAM");
    return {arrParams,arrRAM,nEEPROM:arrParams.filter(r=>!r.bComment).length};
}

// Local verification of the 16-bit Motorola S19 format used in Delphi.
// No output image, programming commands or writes are generated.
function parseMotorolaS19(strText) {
    if(strText.length>1048576)throw new RangeError("S19: файл слишком велик");
    const a=strText.replace(/^\uFEFF/,"").split(/\r\n|\n|\r/);
    const arrRecords=[],bufSeen=new Uint8Array(65536);
    let nMin=65536,nMax=-1,nBytes=0,nEndAddress,bHeader=false,bCount=false,nCount;
    for(const [i,line] of a.entries()) {
        const s=line.trim().toUpperCase();
        if(!s)continue;
        const fail=msg=>{throw new RangeError("S19: строка "+(i+1)+" — "+msg);};
        if(nEndAddress!==undefined)fail("данные после S9");
        if(!/^S[01569](?:[0-9A-F]{2})+$/.test(s))fail("ожидается S0/S1/S5/S6/S9 в HEX");
        const strType=s.slice(0,2),nAddressBytes=strType==="S6"?3:2;
        const b=Uint8Array.from(s.slice(2).match(/../g),v=>parseInt(v,16));
        if(b[0]!==b.length-1||b[0]<nAddressBytes+1)fail("неверное число байтов");
        if((b.reduce((n,v)=>n+v,0)&255)!==255)fail("неверная контрольная сумма строки");
        let nAddress=0;
        for(let j=1;j<=nAddressBytes;j++)nAddress=nAddress*256+b[j];
        const bufData=b.slice(1+nAddressBytes,-1);
        switch(strType) {
            case "S0":
                if(bHeader||arrRecords.length||bCount)fail("S0 допускается один раз перед S1");
                bHeader=true;
                break;
            case "S1":
                if(bCount)fail("S1 после счётчика записей");
                if(!bufData.length)fail("пустая S1");
                if(nAddress+bufData.length>65536)fail("адрес вне 16-битной области");
                for(let j=0;j<bufData.length;j++) {
                    if(bufSeen[nAddress+j])fail("перекрытие адресов");
                    bufSeen[nAddress+j]=1;
                }
                arrRecords.push({nAddress,bufData,nLine:i+1});
                nBytes+=bufData.length;nMin=Math.min(nMin,nAddress);nMax=Math.max(nMax,nAddress+bufData.length-1);
                break;
            case "S5": case "S6":
                if(bCount||bufData.length||!arrRecords.length)fail("неверный счётчик записей");
                if(nAddress!==arrRecords.length)fail("счётчик не совпадает с числом S1");
                nCount=nAddress;bCount=true;
                break;
            case "S9":
                if(bufData.length||!arrRecords.length)fail("неверная завершающая запись");
                nEndAddress=nAddress;
                break;
        }
    }
    if(nEndAddress===undefined||!arrRecords.length)throw new RangeError("S19: неполный файл (нужны S1 и S9)");
    return {arrRecords,nRecords:arrRecords.length,nBytes,nMin,nMax,nEndAddress,nCount,bHeader,
        nGapBytes:nMax-nMin+1-nBytes};
}

// Match the original GetMotoRomCheckSum: include entire S1 records when
// the record's START address >= Program_Start; no synthetic gap bytes.
function GetMotoRomCheckSum(objS19,Program_Start) {
    if(!Number.isInteger(Program_Start)||Program_Start<0||Program_Start>65535)throw new RangeError("Program_Start: HEX 0000–FFFF");
    let nSum=0,nRecords=0,nBytes=0;
    for(const r of objS19.arrRecords) {
        if(r.nAddress<Program_Start)continue;
        nRecords++;nBytes+=r.bufData.length;
        for(const b of r.bufData)nSum+=b;
    }
    return {nSum:nRecords?nSum:undefined,nRecords,nBytes,Program_Start};
}
