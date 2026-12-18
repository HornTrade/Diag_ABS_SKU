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
