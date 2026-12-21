"use strict";

// Индексы исходного DumpEPROM, без преобразования базы массива.
const arrPassiveErrorOffsets = [[0,1],[2,3],[4,5],[6,7],[8,9],[10],[11,12],[13,14],[15,16],[17,18],[19],[20],[25],[21],[22],[23],[24],[26,27],[28,29],[31,32],[33,34],[37,38],[35],[36],[30],[39],[40]];

class TFormError {
    constructor(objData = {}) {
        this.objData = objData;
        this.NumBit = [];
        this.errrow = 0;
        this.numbbit = null;
    }

    readByte(nAddress) {
        const nValue = this.objData.DumpEPROM?.[nAddress];
        if (!Number.isInteger(nAddress) || nAddress < 0 || !Number.isInteger(nValue) || nValue < 0 || nValue > 255) {
            throw new RangeError(`DumpEPROM[${nAddress}] unavailable`);
        }
        return nValue;
    }

    AdrPasErr(BtnPress, Bit_Num) {
        const arrOffsets = arrPassiveErrorOffsets[BtnPress];
        if (!arrOffsets) throw new RangeError("Tag");
        return arrOffsets[Bit_Num > 7 && arrOffsets.length === 2 ? 1 : 0];
    }

    PasErr(BtnPress) {
        const nBase = this.objData.Adr_PassEr_H;
        if (!Number.isInteger(nBase) || nBase < 0) throw new RangeError("Adr_PassEr_H");
        const i = nBase < 2 ? nBase : 0;
        const arrOffsets = arrPassiveErrorOffsets[BtnPress];
        if (!arrOffsets) throw new RangeError("Tag");
        return this.readByte(i + arrOffsets[0]) + (arrOffsets.length === 2 ? 256 * this.readByte(i + arrOffsets[1]) : 0);
    }

    CntPasErr(Byte_Num, Bit_Num) {
        if (this.objData.Tip_Block > 3) return Byte_Num * 8 + Bit_Num + (Bit_Num <= 7 ? 1 : -7);
        const arrCounts = this.objData.NumBit_ErrByte;
        let k = 0;
        for (let i = 0; i <= Byte_Num; i++) {
            if (!Number.isInteger(arrCounts?.[i]) || arrCounts[i] < 0) throw new RangeError("NumBit_ErrByte");
            k += arrCounts[i];
        }
        return k - (Bit_Num <= 7 ? Bit_Num + 1 : Bit_Num - 7);
    }

    FormShow() {
        const d = this.objData;
        const Tag = d.Tag;
        const arrRows = [["Тип неисправности", "Повтор", "Время"]];
        this.NumBit = [];
        this.errrow = 0;
        this.numbbit = null;
        const fnMessage = str => [...arrRows, [str, "", ""]];
        if (!d.Com_Connected_F && !d.bOfflineSnapshot) return fnMessage("Данные отсутствуют. Необходимо установить связь.");
        if (!Number.isInteger(Tag) || !arrPassiveErrorOffsets[Tag]) throw new RangeError("Tag");
        if (d.bActiveOnly) {
            const nActive=d.Active_Errors_Array?.[Tag];
            if (!Number.isInteger(nActive)||nActive<0||nActive>65535) throw new RangeError("Active_Errors_Array");
            if (!nActive) return fnMessage("Активные биты не установлены. История и конфигурация не считаны.");
            const B_str=(d.Tip_Block>=8?({4:"B29",16:"B31",12:"B33",15:"B34"})[Tag]:null)||`B${Tag}`;
            for (let l=0;l<16;l++) if (nActive & (2**l)) {
                // Tag 21 depends on a configuration selector not yet read.
                const strDesc=Tag===21?"":d.DiagIni?.ReadString(B_str,String(l),"");
                this.NumBit[arrRows.length]=l;
                arrRows.push([`Активная: бит ${l}${strDesc?" — "+strDesc:""}`,"—","—"]);
            }
            return arrRows;
        }
        const c = d.objConfig || {};
        const bAvailable=Boolean(errorAvailability(d)[Tag]);
        if (!bAvailable&&!d.bCapturedFull) return fnMessage("Данные отсутствуют. Нет в конфигурации.");
        const nActive = d.Active_Errors_Array?.[Tag];
        if (!Number.isInteger(nActive) || nActive < 0 || nActive > 0xffffffff) throw new RangeError("Active_Errors_Array");
        const nPassive = this.PasErr(Tag);
        if (!nActive && !nPassive) return fnMessage(d.bCapturedFull?
            (!bAvailable?"Биты ошибок не установлены; категория не подтверждена конфигурацией.":
             d.bConfigUncertain?"Биты ошибок не установлены; конфигурация требует проверки.":"Активные и пассивные биты не установлены."):"Неисправности отсутствуют.");
        let B_str = `B${Tag}`;
        if (d.Tip_Block >= 8) {
            B_str = ({4:"B29",16:"B31",12:"B33",15:"B34"})[Tag] || B_str;
            if (Tag === 21 && c.RadioGroup9 === 1) B_str = "B30";
        } else if (Tag === 21 && c.RadioGroup9 === 1) B_str = "B28";
        const strBits = d.bCapturedFull?"15":d.DiagIni.ReadString(B_str, "bit", "16");
        const Bit_Num = Number(strBits);
        if (!/^\d+$/.test(strBits) || !Number.isInteger(Bit_Num) || Bit_Num > 30) throw new RangeError("bit");
        for (let l = 0; l <= Bit_Num; l++) {
            const bActive = (nActive & (2 ** l)) !== 0;
            if (!bActive && !(nPassive & (2 ** l))) continue;
            const nOffset = this.AdrPasErr(Tag, l);
            const nCount = this.readByte(d.Adr_CntErr_H + this.CntPasErr(nOffset, l) - 1);
            const strTime = bActive ? "---" : String(this.readByte(d.Adr_TimeErr_H + nOffset));
            this.NumBit[arrRows.length] = l;
            const strDesc=d.bCapturedFull&&Tag===21&&c.RadioGroup9===null?"Ошибка не описана":
                d.DiagIni.ReadString(B_str, String(l), "Ошибка не описана");
            const strRaw=d.bCapturedFull?` (бит ${l}${!bAvailable?", вне подтверждённой конфигурации":""})`:"";
            arrRows.push([`${bActive ? "Активная" : "Пассивная"} неисправность ${arrRows.length}: ${strDesc}${strRaw}`, String(nCount), strTime]);
        }
        return arrRows.length > 1 ? arrRows : [...arrRows, ["", "", ""]];
    }

    sgErrorSelectCell(Sender, ACol, ARow, CanSelect) {
        if (ARow > 0 && Number.isInteger(this.NumBit[ARow])) {
            this.errrow = ARow;
            this.numbbit = this.NumBit[ARow];
        }
        return false; // btnDelete remains disabled, as in Delphi.
    }

    btnDeleteClick() { return false; } // No ECU or dump writes.
}
