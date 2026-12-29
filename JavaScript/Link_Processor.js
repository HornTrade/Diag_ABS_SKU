"use strict";

// Link_Processor.pas: ReadAllError / ReadAddError.
// ComBuf uses indices 1..256; index 0 is unused.
// Real USB/COM transport is injected explicitly by the bench or live session.
class TFormISO {
    constructor(fnCommand = () => false, nTimeoutMs = 5000) {
        if (!Number.isInteger(nTimeoutMs) || nTimeoutMs < 1 || nTimeoutMs > 2147483647) throw new RangeError("Timeout");
        this.nTimeoutMs = nTimeoutMs;
        this.comqueue = new TQueue();
        this.Com_Busy_F = false;
        this.bTransportBusy = false;
        this.bDumpBusy = false;
        this.objTransportPending = null;
        this.fnCommand = fnCommand;
        // Old v4 captures lack a vector address and store an FFF8 response.
        // Real USB/COM and new replay transports explicitly declare FFFE.
        this.nResetVectorAddress = fnCommand.nResetVectorAddress ?? 0xFFF8;
        this.DumpEPROM = new Uint8Array(2048);
        this.Fl_ATTime = false;
        this.bErrorLoadBusy = false;
        this.Active_Errors_Array = new Uint16Array(27);
    }

    decodeErrorResponse(Link_ProcBufIn, arrLayout) {
        const arrNext = this.Active_Errors_Array.slice();
        const fnByte = nIndex => {
            const nValue = Link_ProcBufIn?.[nIndex];
            if (!Number.isInteger(nValue) || nValue < 0 || nValue > 255) {
                throw new RangeError(`ComBuf[${nIndex}] unavailable or invalid`);
            }
            return nValue;
        };
        for (const [nCategory, nLow, nHigh] of arrLayout) {
            arrNext[nCategory] = fnByte(nLow) + (nHigh === undefined ? 0 : 256 * fnByte(nHigh));
        }
        // Commit only after the entire response has been validated.
        this.Active_Errors_Array.set(arrNext);
        return arrNext;
    }

    // Offline response-processing portion only; no transport or EEPROM read.
    ReadAllError(Link_ProcBufIn) {
        return this.decodeErrorResponse(Link_ProcBufIn, [
            [0, 1, 2], [1, 3, 4], [2, 5, 6], [3, 7, 8], [4, 9, 10],
            [5, 11], [6, 12, 13], [7, 14, 15], [8, 16, 17], [9, 18, 19],
            [10, 20], [11, 21], [12, 26], [13, 22], [14, 23], [15, 24], [16, 25]
        ]);
    }

    ReadAddError(Link_ProcBufIn, Tip_Block) {
        if (!Number.isInteger(Tip_Block) || Tip_Block < 0 || Tip_Block > 255) {
            throw new RangeError("Tip_Block");
        }
        if (Tip_Block <= 3) return this.Active_Errors_Array.slice();
        return this.decodeErrorResponse(Link_ProcBufIn, [
            [17, 1, 2], [18, 3, 4], [24, 5], [19, 6, 7], [20, 8, 9],
            [22, 10], [23, 11], [21, 12, 13], [25, 14], [26, 15]
        ]);
    }

    // TFormISO.RunawayLoad: read-only processing of the separate eight-byte RAM response.
    // One-based ComBuf; distance in km, work time in hours.
    RunawayLoad(Link_ProcBufIn) {
        const arr = Array.from({length:8},(_,n)=>Link_ProcBufIn?.[n+1]);
        if (!arr.every(n => Number.isInteger(n) && n >= 0 && n <= 255))
            throw new RangeError("RunawayLoad");
        const word24 = n => arr[n]*65536 + arr[n+1]*256 + arr[n+2];
        return {Runaway:word24(0)/10, Work_Time:word24(3)/128};
    }

    // Transport contract: boolean or Promise<boolean>; fill one-based response.
    // Read-only RAM configuration region; explicit addresses supplied by caller.
    DumpMOTLoad(Adr_Start, Adr_Stop, Tip_Block, CFG_OffSet_Dump = 0) {
        return this.enqueueCommand(async () => {
            if (![Adr_Start, Adr_Stop, Tip_Block, CFG_OffSet_Dump].every(Number.isInteger) ||
                Adr_Start < 0 || Adr_Stop <= Adr_Start || Tip_Block < 0 || Tip_Block > 255 ||
                CFG_OffSet_Dump < 0 || (Adr_Stop - Adr_Start) % 8 !== 0 ||
                CFG_OffSet_Dump + Adr_Stop - Adr_Start > 2048 ||
                Adr_Stop + (Tip_Block >= 8 ? 0x8000 : 0) > 65536) throw new RangeError("DumpMOTLoad");
            const arrMOT = new Array(CFG_OffSet_Dump + Adr_Stop - Adr_Start).fill(null);
            for (let n = Adr_Start; n < Adr_Stop; n += 8) {
                const nAddress = n + (Tip_Block >= 8 ? 0x8000 : 0);
                const arrOut = new Uint8Array(257);
                const arrIn = new Array(257);
                arrOut[2] = nAddress >>> 8;
                arrOut[3] = nAddress & 255;
                if (await this.executeTransport(0x6F, arrOut, arrIn) !== true) throw new Error("DumpMOTLoad: transport failure");
                for (let i = 0; i < 8; i++) {
                    const nByte = arrIn[i + 1];
                    if (!Number.isInteger(nByte) || nByte < 0 || nByte > 255) throw new RangeError("DumpMOTLoad: byte");
                    arrMOT[CFG_OffSet_Dump + n - Adr_Start + i] = nByte;
                }
            }
            return arrMOT;
        });
    }

    // RAMMOTLoad: original address, no DumpMOTLoad bank offset.
    RAMMOTLoad(Adr_Start, Adr_Stop) {
        return this.enqueueCommand(async () => {
            if (![Adr_Start, Adr_Stop].every(Number.isInteger) || Adr_Start < 0 ||
                Adr_Stop <= Adr_Start || Adr_Stop > 65536 || (Adr_Stop - Adr_Start) % 8 !== 0) {
                throw new RangeError("RAMMOTLoad: range");
            }
            const arrRAMMOT = new Uint8Array(Adr_Stop - Adr_Start);
            for (let Bl_num = Adr_Start; Bl_num < Adr_Stop; Bl_num += 8) {
                arrRAMMOT.set(await this.readRAMBlock(Bl_num), Bl_num - Adr_Start);
            }
            return arrRAMMOT;
        });
    }

    async readRAMBlock(nAddress,strSource) {
        if (!Number.isInteger(nAddress) || nAddress < 0 ||
            (nAddress > 65528 && !(nAddress === 0xFFFE && strSource === "ResetVector" &&
                this.nResetVectorAddress === 0xFFFE))) throw new RangeError("RAM address");
        const arrOut = new Uint8Array(257);
        const arrIn = new Array(257);
        arrOut[2] = nAddress >>> 8;
        arrOut[3] = nAddress & 255;
        if (await this.executeTransport(0x6F, arrOut, arrIn,strSource) !== true) throw new Error("RAM: transport failure");
        const arrBlock = new Uint8Array(8);
        for (let i = 0; i < 8; i++) {
            const nByte = arrIn[i + 1];
            if (!Number.isInteger(nByte) || nByte < 0 || nByte > 255) throw new RangeError("RAM: byte");
            arrBlock[i] = nByte;
        }
        return arrBlock;
    }

    CalibrState(DumpMOTStart, DumpMOT) {
        return this.enqueueCommand(async () => {
            if (!Number.isInteger(DumpMOTStart) || DumpMOTStart < 0 ||
                !(Array.isArray(DumpMOT) || DumpMOT instanceof Uint8Array) || DumpMOT.length < 224) {
                throw new RangeError("CalibrState: arguments");
            }
            const arrBlock = await this.readRAMBlock(DumpMOTStart + 222);
            const Vehicle_StateAGS = arrBlock[0], Vehicle_StateSAS = arrBlock[1];
            DumpMOT[222] = Vehicle_StateAGS;
            DumpMOT[223] = Vehicle_StateSAS;
            return {Vehicle_StateAGS, Vehicle_StateSAS};
        });
    }

    async ReadATEPROM(addr) {
        if (!Number.isInteger(addr) || addr < 0 || addr > 65535) {
            throw new RangeError("addr");
        }
        const arrOut = new Uint8Array(257);
        const arrIn = new Array(257);
        arrOut[2] = addr >>> 8;
        arrOut[3] = addr & 255;
        if (await this.executeTransport(0x6B, arrOut, arrIn) !== true) {
            throw new Error("ReadATEPROM: transport failure at " + addr);
        }
        const arrBlock = new Uint8Array(8);
        for (let n = 0; n < 8; n++) {
            const nByte = arrIn[n + 1];
            if (!Number.isInteger(nByte) || nByte < 0 || nByte > 255) {
                throw new RangeError("ReadATEPROM: invalid response byte " + (n + 1));
            }
            arrBlock[n] = nByte;
        }
        return arrBlock;
    }

    // Preserve the original eight-byte block reads and exclusive stop address.
    async DumpATLoad(Adr_Start, Adr_Stop, fnProgress = () => {}) {
        if (!Number.isInteger(Adr_Start) || !Number.isInteger(Adr_Stop) ||
            Adr_Start < 0 || Adr_Stop <= Adr_Start ||
            Adr_Start + Math.ceil((Adr_Stop - Adr_Start) / 8) * 8 > this.DumpEPROM.length) {
            throw new RangeError("DumpATLoad: invalid range");
        }
        if (this.bDumpBusy) throw new Error("DumpATLoad: busy");
        this.bDumpBusy = true;
        try {
            const arrNext = this.DumpEPROM.slice();
            for (let Bl_num = Adr_Start; Bl_num < Adr_Stop; Bl_num += 8) {
                arrNext.set(await this.ReadATEPROM(Bl_num), Bl_num);
                if ((Bl_num + 8) % 64 === 0) {
                    fnProgress(Round(100 * (Bl_num + 8) / 2048));
                }
            }
            this.DumpEPROM.set(arrNext);
            return arrNext;
        } finally {
            this.bDumpBusy = false;
        }
    }

    async xErrorATLoad(Adr_TimeErr_H, Adr_CorrKdec_H, fnProgress) {
        if (this.bErrorLoadBusy) throw new Error("ErrorATLoad: busy");
        this.bErrorLoadBusy = true;
        this.Fl_ATTime = false;
        try {
            const arrDump = await this.DumpATLoad(Adr_TimeErr_H, Adr_CorrKdec_H, fnProgress);
            this.Fl_ATTime = true;
            return arrDump;
        } finally {
            this.bErrorLoadBusy = false;
        }
    }

    // Queue the entire diagnostic transaction.
    ErrorATLoad(Adr_TimeErr_H, Adr_CorrKdec_H, fnProgress) {
        return this.enqueueCommand(() => this.xErrorATLoad(Adr_TimeErr_H, Adr_CorrKdec_H, fnProgress));
    }

    // Delphi OscRead: one complete monitor frame, read only. The buffer
    // count is validated again at the transport boundary.
    async DownLoadCANAddress(nAddress) {
        if(!Number.isInteger(nAddress)||nAddress<0x80||nAddress+12>0x1900)
            throw new RangeError("DownLoadCANAddress: CANAddress");
        const arrOut=new Uint8Array(257),arrIn=new Array(257);
        [0,4,8,1,5,9,2,6,10,3,7,11].forEach((n,i)=>{
            const a=nAddress+n;arrOut[2+i*2]=a>>>8;arrOut[3+i*2]=a&255;
        });
        if(await this.executeTransport(0x62,arrOut,arrIn,"DownLoadCANAddress")!==true||arrIn[1]!==0x22)
            throw new Error("DownLoadCANAddress: нет подтверждения 22");
        return true;
    }
    async DownLoadOscAddress(arrAddresses) {
        const arr=validateLegacyOscMonitorAddresses(arrAddresses);
        const arrOut=new Uint8Array(257),arrIn=new Array(257);
        arr.forEach((n,i)=>{arrOut[2+i*2]=n>>>8;arrOut[3+i*2]=n&255;});
        if(await this.executeTransport(0x62,arrOut,arrIn,"DownLoadOscAddress")!==true||arrIn[1]!==0x22)
            throw new Error("DownLoadOscAddress: нет подтверждения 22");
        // Deliberately no Moto_WR_RAM / Road_Sel_Adr (70).
        return true;
    }
    async OscRead(NumberOsc,bCAN=false,bConfigured=false) {
        if(![20,24].includes(NumberOsc)||(bCAN||bConfigured)&&NumberOsc!==20)throw new RangeError("OscRead: NumberOsc");
        const arrOut=new Uint8Array(257),arrIn=new Array(257);
        arrOut[2]=NumberOsc;
        if(await this.executeTransport(0x63,arrOut,arrIn,bCAN?"CANOsc_Read":"OscRead")!==true)
            throw new Error("OscRead: обмен не завершён");
        const Osc=Array.from({length:NumberOsc},(_,i)=>arrIn[i+1]);
        if(!Osc.every(comByte)||(bCAN||bConfigured)&&arrIn[NumberOsc+1]!==0x80)throw new RangeError("OscRead: неполный кадр или неверный статус монитора");
        return Uint8Array.from(Osc);
    }

    // Timeout rejects the caller, but retains the transport lock until settlement.
    async executeTransport(Command_Name, ArrayToSend, ArrayToReceive,strSource) {
        if (this.bTransportBusy) throw new Error("Transport busy");
        this.bTransportBusy = true;
        const objPending = Promise.resolve().then(() =>
            strSource===undefined?this.fnCommand(Command_Name, ArrayToSend, ArrayToReceive):
                this.fnCommand(Command_Name, ArrayToSend, ArrayToReceive,strSource));
        this.objTransportPending = objPending.then(() => {}, () => {}).finally(() => {
            this.bTransportBusy = false;
            this.objTransportPending = null;
        });
        let nTimer;
        try {
            return await Promise.race([objPending, new Promise((resolve, reject) => {
                nTimer = setTimeout(() => reject(new Error("Transport timeout")), this.nTimeoutMs);
            })]);
        } finally {
            clearTimeout(nTimer);
        }
    }

    enqueueCommand(fnProc) {
        if (typeof fnProc !== "function") return Promise.reject(new TypeError("Command"));
        return new Promise((resolve, reject) => {
            const objTask = {fnProc, resolve, reject};
            if (!this.comqueue.Push(objTask)) {
                reject(new Error("Command queue full"));
                return;
            }
            void this.processQueue();
        });
    }

    async processQueue() {
        if (this.Com_Busy_F) return;
        this.Com_Busy_F = true;
        try {
            while (this.comqueue.QPointer > 0) {
                if (this.objTransportPending) await this.objTransportPending;
                const objTask = this.comqueue.Pop();
                if (!objTask) continue;
                try {
                    objTask.resolve(await objTask.fnProc());
                } catch (err) {
                    objTask.reject(err);
                }
            }
            if (this.objTransportPending) await this.objTransportPending;
        } finally {
            this.Com_Busy_F = false;
            if (this.comqueue.QPointer > 0) void this.processQueue();
        }
    }

    cancelPendingCommands() {
        let nCancelled = 0;
        while (this.comqueue.QPointer > 0) {
            this.comqueue.Pop().reject(new Error("Command cancelled"));
            nCancelled++;
        }
        return nCancelled;
    }
}
