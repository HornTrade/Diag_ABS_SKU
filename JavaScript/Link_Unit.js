"use strict";

// Link_Unit.pas — USB/COM only (ComAdapter = 2). Browser I/O is async.
// ComBuf is 1-based. This is a separate bench/read-only session; none of the
// original programming, actuator, security or WiFi/TCP paths are enabled.
// 6.8/6.9: explicit CAN or ordinary monitor address configuration (62), legacy only.
const arrComBaudrates = Object.freeze([38400,57600,100000,115200]);
const nComTxRxDelay=20; // Bench: minimum requested pause before logical LinkRead.
const objReadCommands = Object.freeze({
    0x63:{nSend:0,nReceive:0}, // Moto_OscFrame: profile-specific length and count byte below
    0x6B:{nSend:2,nReceive:8}, // Moto_ReadATEEPROM
    0x6D:{nSend:0,nReceive:26}, // Moto_ReadActiveErrors
    0x6F:{nSend:2,nReceive:8}, // Moto_RD_RAM, primary controller only
    0x75:{nSend:0,nReceive:16} // Read_Additive_Errors: 42 - 26; 15 decoded
});
function comByte(n) { return Number.isInteger(n)&&n>=0&&n<=255; }
// Only the confirmed legacy RAM window. No zero/missing addresses, I/O
// registers, ROM, selectors or arbitrary write commands.
function validateLegacyOscMonitorAddresses(arr) {
    if(!Array.isArray(arr)||arr.length!==20||!Array.from(arr).every(n=>Number.isInteger(n)&&n>=0x80&&n<0x1900))
        throw new RangeError("DownLoadOscAddress: требуется 20 адресов RAM 0080–18FF");
    return arr.slice();
}
function comRequest(Command_Name,ArrayToSend,Tip_Block,strSource) {
    if(Command_Name===0x62){
        if(Tip_Block!==6||!["DownLoadCANAddress","DownLoadOscAddress"].includes(strSource))
            throw new RangeError("62: только монитор Tip_Block=6");
        if(strSource==="DownLoadOscAddress"){
            // 20 explicitly selected RAM addresses, high byte first, final 00.
            const a=ArrayToSend,bufRequest=new Uint8Array(42);bufRequest[0]=0x62;
            const arr=[];
            for(let i=0;i<20;i++){
                const hi=a?.[2+i*2],lo=a?.[3+i*2];
                if(!comByte(hi)||!comByte(lo))throw new RangeError("62: неполная карта Osc");
                arr.push(hi*256+lo);bufRequest[1+i*2]=hi;bufRequest[2+i*2]=lo;
            }
            validateLegacyOscMonitorAddresses(arr);
            if(a?.[42]!==0)throw new RangeError("62: последний байт должен быть 00");
            return {bufRequest,nReceive:0};
        }
        // CAN: twelve permuted adjacent RAM addresses, seventeen zero bytes.
        const a=ArrayToSend,base=a?.[2]*256+a?.[3];
        if(!Number.isInteger(base)||base<0x80||base+12>0x1900)
            throw new RangeError("62: CANAddress вне RAM");
        const bufRequest=new Uint8Array(42);bufRequest[0]=0x62;
        const offsets=[0,4,8,1,5,9,2,6,10,3,7,11];
        for(let i=0;i<offsets.length;i++){
            const n=base+offsets[i],hi=n>>>8,lo=n&255,j=2+i*2;
            if(a[j]!==hi||a[j+1]!==lo)throw new RangeError("62: порядок адресов CAN");
            bufRequest[j-1]=hi;bufRequest[j]=lo;
        }
        for(let i=26;i<=42;i++)if(a?.[i]!==0)throw new RangeError("62: ненулевой хвост");
        return {bufRequest,nReceive:0};
    }
    if(!Number.isInteger(Command_Name)||!Object.hasOwn(objReadCommands,Command_Name))
        throw new RangeError("Команда не разрешена в режиме чтения");
    if(![6,8,9,10].includes(Tip_Block))throw new RangeError("Tip_Block");
    const c=objReadCommands[Command_Name],nSend=Tip_Block>=8?15:c.nSend+2;
    const bufRequest=new Uint8Array(nSend);
    bufRequest[0]=Command_Name;
    if(Command_Name===0x63){
        // Delphi OscRead assigns NumberOsc to ComBuf[2], even for the
        // legacy two-byte request (BytesToSend=0). Never send selectors.
        const nReceive=Tip_Block===6?20:24;
        if(ArrayToSend?.[2]!==nReceive)throw new RangeError("Moto_OscFrame: NumberOsc");
        bufRequest[1]=nReceive;
        return {bufRequest,nReceive};
    }
    for(let n=1;n<=c.nSend;n++) {
        const b=ArrayToSend?.[n+1];
        if(!comByte(b))throw new RangeError("ComBuf["+ (n+1) +"]");
        bufRequest[n]=b;
    }
    const nAddress=bufRequest[1]*256+bufRequest[2];
    // Delphi DefConfigLoad, Tip_Block 6: the exact FFFE vector command.
    // No general relaxation of the RAM/EEPROM eight-byte range.
    if(c.nSend===2&&nAddress>65528&&
        !(Command_Name===0x6F&&Tip_Block===6&&nAddress===0xFFFE))throw new RangeError("Адрес чтения 8 байт");
    // Unused request bytes are deliberately zeroed instead of reusing an old
    // Delphi global buffer. Reply = echoed request + data + trailing byte.
    return {bufRequest,nReceive:c.nReceive};
}
function comResponse(bufRequest,bufResponse,nReceive) {
    if(bufResponse.length!==bufRequest.length+nReceive+1||
        !Array.from(bufResponse).every(comByte)||
        !bufRequest.every((b,n)=>b===bufResponse[n]))
        throw new Error("Ответ: неверная длина или эхо запроса");
    return Uint8Array.from(bufResponse.slice(bufRequest.length));
}

class TUSBComLink {
    #port=null; #reader=null; #writer=null; #rx=[]; #pump=null; #wake=null;
    #generation=0; #opening=null; #closing=null; #token=Symbol("ComBuf");
    #busy=false; #breakActive=false; #disconnectHandler=null; #initRXQuiet=false;
    #nInitDiscarded=0; #strInitPhase="";
    constructor(objSerial,nBaudrate,opts={}) {
        if(!objSerial||typeof objSerial.requestPort!=="function")throw new Error("Web Serial API недоступен");
        if(!arrComBaudrates.includes(nBaudrate))throw new RangeError("Com_Baudrate");
        this.objSerial=objSerial;this.nBaudrate=nBaudrate;
        this.nTimeout=opts.nTimeout??1500;
        if(!Number.isInteger(this.nTimeout)||this.nTimeout<1||this.nTimeout>10000)throw new RangeError("Timeout");
        this.fnState=opts.fnState??(()=>{});
        this.fnDelay=opts.fnDelay??(n=>new Promise(resolve=>setTimeout(resolve,n)));
        this.fnNow=opts.fnNow??(()=>globalThis.performance?.now()??Date.now());
        this.strState="closed";this.strError="";this.objIdent=null;this.Com_Connected_F=false;
    }
    ViewState() {
        return {strState:this.strState,strError:this.strError,bBusy:this.#busy,
            Com_Connected_F:this.Com_Connected_F,objIdent:this.objIdent?{...this.objIdent}:null,
            nBaudrate:this.nBaudrate,strInitPhase:this.#strInitPhase,bOpening:Boolean(this.#opening),bClosing:Boolean(this.#closing)};
    }
    #notify(){try{this.fnState(this.ViewState());}catch(_err){}}
    #trace(str) {
        this.#strInitPhase=str;
        try{globalThis.console?.info?.("[ABS Diag USB/COM] "+str);}catch(_err){}
        this.#notify();
    }
    #check(nGeneration) {
        if(nGeneration!==this.#generation||!this.#port||this.strState==="closing"||this.strState==="error")
            throw new Error("Соединение закрыто");
    }
    #signal(){const fn=this.#wake;this.#wake=null;if(fn)fn();}
    async #limit(p,str) {
        let timer;
        try{return await Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(str+": тайм-аут")),this.nTimeout);})]);}
        finally{clearTimeout(timer);}
    }
    open() {
        if(this.strState!=="closed"||this.#opening||this.#closing)return Promise.resolve(false);
        const nGeneration=++this.#generation;
        this.strState="opening";this.strError="";this.objIdent=null;
        // requestPort must be invoked in the original user-gesture call stack.
        const p=(async()=>{
            let port,bPortOpened=false;
            try {
                port=await this.objSerial.requestPort();
                if(nGeneration!==this.#generation)return false;
                this.#port=port;
                await port.open({baudRate:this.nBaudrate,dataBits:8,stopBits:1,parity:"none",flowControl:"none",bufferSize:4096});
                bPortOpened=true;
                if(nGeneration!==this.#generation) {
                    await port.close();this.#port=null;return false;
                }
                this.#disconnectHandler=()=>{
                    if(nGeneration===this.#generation)void this.close("USB/COM адаптер отключён");
                };
                port.addEventListener?.("disconnect",this.#disconnectHandler);
                // Delphi DCB leaves both host control lines deasserted. Web
                // Serial may assert them internally during open(); explicitly
                // clear them before any BREAK or access to the receive stream.
                if(typeof port.setSignals!=="function")throw new Error("Драйвер не поддерживает сигналы COM");
                try {
                    await this.#limit(port.setSignals({requestToSend:false}),"CLR_RTS");
                    this.#check(nGeneration);
                    await this.#limit(port.setSignals({dataTerminalReady:false,break:false}),"CLR_DTR / BREAK off");
                    this.#check(nGeneration);
                }catch(err){throw new Error("Настройка RTS/DTR: "+(err.message||String(err)));}
                this.#breakActive=false;
                this.#writer=port.writable.getWriter();
                // Do not even access port.readable yet: Chromium can start
                // a driver read when creating that stream. The 5-baud BREAK
                // pulses can be echoed by the adapter as receive errors.
                this.#rx=[];this.strState="open";
                this.#notify();return true;
            } catch(err) {
                if(this.#reader){try{await this.#reader.cancel();}catch(_e){}try{this.#reader.releaseLock();}catch(_e){}}
                if(this.#writer){try{this.#writer.releaseLock();}catch(_e){}}
                if(port&&this.#disconnectHandler)port.removeEventListener?.("disconnect",this.#disconnectHandler);
                this.#disconnectHandler=null;
                let bCloseFailed=false;
                if(port&&bPortOpened){try{await port.close();}catch(e){bCloseFailed=true;this.strError="Не удалось закрыть COM: "+e.message;}}
                this.#reader=null;this.#writer=null;this.#port=bCloseFailed?port:null;
                if(nGeneration===this.#generation){
                    this.strState=bCloseFailed?"error":"closed";
                    if(!bCloseFailed)this.strError=err.message||String(err);
                }
                return false;
            }
        })();
        this.#opening=p;
        this.#notify();
        return p.finally(()=>{if(this.#opening===p)this.#opening=null;this.#notify();});
    }
    async #readLoop(nGeneration,reader,stream) {
        let nQuietBreaks=0;
        try {
            while(nGeneration===this.#generation) {
                let value,done;
                try{({value,done}=await reader.read());}
                catch(err){
                    // Some drivers report a pending CE_BREAK only when the
                    // next IRP_READ starts. During the post-init 200 ms quiet
                    // window only, renew a nonfatal BREAK stream (at most twice).
                    // Once 72 02 is about to be sent, every RX error is fatal.
                    if(nGeneration!==this.#generation||!this.#initRXQuiet||
                        err?.name!=="BreakError"||nQuietBreaks>=2)throw err;
                    nQuietBreaks++;
                    const previous=stream;
                    reader.releaseLock();
                    this.#reader=null;
                    this.#trace("RX: остаточный BreakError ("+nQuietBreaks+"/2), новый reader");
                    this.#check(nGeneration);
                    stream=this.#port.readable;
                    if(!stream||stream===previous||stream.locked)throw new Error("LinkRead: поток после BREAK недоступен");
                    reader=stream.getReader();this.#reader=reader;
                    continue;
                }
                if(nGeneration!==this.#generation)break;
                if(done)throw new Error("Порт отключён / поток закрыт");
                if(!value)continue;
                if(this.#initRXQuiet){
                    this.#nInitDiscarded+=value.length;
                    if(this.#nInitDiscarded>4096)throw new Error("Избыточные данные RX при инициализации");
                    continue;
                }
                if(this.#rx.length+value.length>4096)throw new Error("Переполнение входного буфера");
                for(const n of value){if(!comByte(n))throw new Error("Неверные данные порта");this.#rx.push(n);}
                this.#signal();
            }
        } catch(err) {
            if(nGeneration===this.#generation) {
                this.strError=err.message;this.strState="error";this.Com_Connected_F=false;this.objIdent=null;
                this.#signal();this.#notify();
                // Defer cleanup so the read loop can release its own lock.
                Promise.resolve().then(()=>this.close(this.strError));
            }
        } finally {try{reader.releaseLock();}catch(_e){}}
    }
    #readTimeout(nCount) {
        const strHex=this.#rx.slice(0,32).map(b=>b.toString(16).toUpperCase().padStart(2,"0")).join(" ");
        return new Error("LinkRead: тайм-аут (получено "+this.#rx.length+"/"+nCount+
            " байт"+(strHex?": "+strHex+(this.#rx.length>32?" …":""):"")+")");
    }
    async #readExact(nCount,nGeneration) {
        const end=Date.now()+this.nTimeout;
        while(this.#rx.length<nCount) {
            this.#check(nGeneration);
            const left=end-Date.now();
            if(left<=0)throw this.#readTimeout(nCount);
            let t;
            try{
                await new Promise((resolve,reject)=>{
                    this.#wake=resolve;
                    t=setTimeout(()=>reject(this.#readTimeout(nCount)),left);
                });
            }finally{clearTimeout(t);this.#wake=null;}
        }
        this.#check(nGeneration);
        return Uint8Array.from(this.#rx.splice(0,nCount));
    }
    async #write(buf,nGeneration) {
        this.#check(nGeneration);
        await this.#limit(this.#writer.write(buf),"LinkWrite");
        this.#check(nGeneration);
    }
    // Low-level compatibility methods operate only inside an authorized
    // read transaction (private handle). No externally supplied raw TX path.
    async LinkWrite(hfile,Buffer,buffBytes,Bytes) {
        Bytes.value=0;
        if(hfile!==this.#token||!this.#busy||!Number.isInteger(buffBytes)||buffBytes<1||buffBytes>256)return false;
        const a=Array.from({length:buffBytes},(_,n)=>Buffer[n+1]);
        if(!a.every(comByte))throw new RangeError("ComBuf");
        await this.#write(Uint8Array.from(a),this.#generation);Bytes.value=buffBytes;return true;
    }
    async LinkRead(hfile,Buffer,buffBytes,Bytes) {
        Bytes.value=0;
        if(hfile!==this.#token||!this.#busy||!Number.isInteger(buffBytes)||buffBytes<1||buffBytes>256||Buffer.length<buffBytes+1)return false;
        const a=await this.#readExact(buffBytes,this.#generation);
        for(let n=0;n<a.length;n++)Buffer[n+1]=a[n];
        Bytes.value=a.length;return true;
    }
    async #exchange(bufRequest,nReply,nGeneration) {
        this.#check(nGeneration);
        if(this.#rx.length)throw new Error("Посторонние данные до запроса");
        const Bytes={value:0},bufIn=new Uint8Array(nReply+1);
        if(!await this.LinkWrite(this.#token,[0,...bufRequest],bufRequest.length,Bytes))throw new Error("LinkWrite");
        this.#check(nGeneration);
        // The RX pump remains active to buffer all bytes, including an
        // immediate echo. Delay logical LinkRead, not the native driver read.
        const bIdent=bufRequest[0]===0x72;
        if(bIdent)this.#trace("Moto_Ident: TX завершён, пауза "+nComTxRxDelay+" мс перед LinkRead");
        this.#check(nGeneration);
        await this.fnDelay(nComTxRxDelay);
        this.#check(nGeneration);
        if(bIdent)this.#trace("Moto_Ident: LinkRead "+nReply+" байт; в RX уже "+this.#rx.length);
        this.#check(nGeneration);
        if(!await this.LinkRead(this.#token,bufIn,nReply,Bytes)||Bytes.value!==nReply)throw new Error("LinkRead");
        this.#check(nGeneration);
        if(this.#rx.length)throw new Error("Лишние байты ответа");
        return bufIn.slice(1);
    }
    async #Send5Baud(code,nGeneration) {
        // Browser timing is best-effort, not Delphi's performance-counter
        // loop. Abort rather than continuing after a badly delayed bit.
        const arrBits=[true,...Array.from({length:8},(_,n)=>!(code&(1<<n))),false];
        this.#trace("Send5Baud: "+this.nBaudrate+" бод, codinit="+code+
            " (0x"+code.toString(16).toUpperCase().padStart(2,"0")+
            "), BREAK "+arrBits.map(b=>b?"ON":"OFF").join(" "));
        // Delphi PreciseDelay(StartTime, NextTime - StartTime): all ten
        // deadlines are measured from the same origin rather than adding
        // event-loop overshoot to the next 200 ms bit.
        const nStart=this.fnNow(),arrElapsed=[];
        for(let i=0;i<arrBits.length;i++) {
            this.#check(nGeneration);
            const bBreak=arrBits[i],nBitStart=this.fnNow(),nNext=nStart+(i+1)*200;
            this.#breakActive=bBreak||this.#breakActive;
            await this.#limit(this.#port.setSignals({break:bBreak}),"BREAK");
            this.#breakActive=bBreak;
            this.#check(nGeneration);
            await this.fnDelay(Math.max(0,nNext-this.fnNow()));
            this.#check(nGeneration);
            const nNow=this.fnNow(),elapsed=nNow-nBitStart;
            if(elapsed<180||elapsed>250||Math.abs(nNow-nNext)>30)
                throw new Error("Нарушен интервал 5 бод (бит "+i+": "+Math.round(elapsed)+
                    " мс, отклонение от цели "+Math.round(nNow-nNext)+" мс)");
            arrElapsed.push(Math.round(elapsed));
        }
        this.#trace("Send5Baud: интервалы "+arrElapsed.join("/")+" мс; всего "+
            Math.round(this.fnNow()-nStart)+" мс");
    }
    // After Send5Baud, drain residual RX bytes by ordinary reads, without
    // cancelling a newly created, unlocked stream. A native renderer crash
    // was observed at this point in 6.3.1; the exact cause is not proven.
    // This is not a Win32 hardware PurgeComm. Keep the same reader for
    // the identification request; renew only on a bounded pre-TX BreakError.
    #startReader(nGeneration) {
        this.#check(nGeneration);
        this.#trace("RX: получение port.readable");
        this.#check(nGeneration);
        const stream=this.#port.readable;
        if(!stream||stream.locked)
            throw new Error("LinkRead: поток RX недоступен");
        this.#trace("RX: getReader()");
        this.#check(nGeneration);
        this.#reader=stream.getReader();
        this.#trace("RX: reader.read(); окно очистки 200 мс");
        this.#check(nGeneration);
        this.#pump=this.#readLoop(nGeneration,this.#reader,stream);
    }
    async #run(fn) {
        if(this.#busy||!["open","connected"].includes(this.strState))return false;
        this.#busy=true;this.strError="";this.#notify();
        const nGeneration=this.#generation;
        try{await fn(nGeneration);this.#check(nGeneration);return true;}
        catch(err){
            if(nGeneration===this.#generation){
                const strError=err.message||String(err);
                try{globalThis.console?.info?.("[ABS Diag USB/COM] "+strError);}catch(_err){}
                await this.close(strError);
            }
            return false;
        }finally{this.#busy=false;this.#strInitPhase="";this.#notify();}
    }
    initBlock(code,DiagIni,bAllowLegacy=false) {
        if(this.strState!=="open"||!comByte(code))return Promise.resolve(false);
        return this.#run(async nGeneration=>{
            if(typeof this.#port.setSignals!=="function")throw new Error("Драйвер не поддерживает BREAK");
            this.objIdent=null;this.Com_Connected_F=false;
            await this.#Send5Baud(code,nGeneration);
            this.#trace("Send5Baud: стоп-бит завершён");
            this.#initRXQuiet=true;
            this.#nInitDiscarded=0;
            this.#startReader(nGeneration);
            await this.fnDelay(200);
            this.#check(nGeneration);
            this.#initRXQuiet=false;
            this.#rx=[];
            this.#trace("Moto_Ident: TX 72 02; отброшено RX байт: "+this.#nInitDiscarded);
            const req=Uint8Array.of(0x72,2),raw=await this.#exchange(req,5,nGeneration);
            this.#trace("Moto_Ident: RX "+Array.from(raw,b=>b.toString(16).toUpperCase().padStart(2,"0")).join(" "));
            if(raw[0]!==req[0]||raw[1]!==req[1])throw new Error("Moto_Ident: неверное эхо");
            const keys=Array.from(raw.slice(2));
            if(keys.every(n=>n===0)||keys.every(n=>n===255))throw new Error("Moto_Ident: неверные ключи");
            const obj=decodeMoto_Ident(2,Array.from(raw),DiagIni);
            const nKnown=[8,9,10].find(n=>keys[1]===DiagIni.ReadInteger("v"+n+"Key","KeyByte2",-1)&&
                keys[2]===DiagIni.ReadInteger("v"+n+"Key","KeyByte3",-1));
            const bDUE=keys[1]===70&&keys[2]===24;
            const legacy=["Key","nKey"].some(k=>keys.every((b,n)=>b===DiagIni.ReadInteger(k,"KeyByte"+(n+1),-1)));
            obj.Tip_Block=nKnown??(bDUE?8:6);
            obj.Plata_SKU_DUE=Boolean(!nKnown&&bDUE);
            if(!nKnown&&!bDUE&&!legacy) {
                // The source falls back to type 6 even for unknown keys;
                // do not silently accept that profile on a physical link.
                if(!bAllowLegacy)throw new Error("Moto_Ident: неизвестный ключ; профиль 6 требует явного подтверждения ("+keys.join(" ")+")");
                obj.Tip_Block=6;obj.bFallbackProfile=true;
            }
            this.#check(nGeneration);
            this.objIdent=obj;this.Com_Connected_F=true;this.strState="connected";this.#notify();
        });
    }
    command(Command_Name,ArrayToSend,ArrayToReceive,strSource) {
        if(!this.Com_Connected_F||this.strState!=="connected"||this.#busy)return Promise.resolve(false);
        let plan;
        try{
            plan=comRequest(Command_Name,ArrayToSend,this.objIdent.Tip_Block,strSource);
            if(!(Array.isArray(ArrayToReceive)||ArrayBuffer.isView(ArrayToReceive))||ArrayToReceive.length<plan.nReceive+2)
                throw new RangeError("ArrayToReceive: недостаточный буфер");
        }catch(err){this.strError=err.message;this.#notify();return Promise.resolve(false);}
        return this.#run(async nGeneration=>{
            const buf=await this.#exchange(plan.bufRequest,plan.bufRequest.length+plan.nReceive+1,nGeneration);
            const a=comResponse(plan.bufRequest,buf,plan.nReceive);
            if(Command_Name===0x62&&a[0]!==0x22)throw new Error("62: не получено подтверждение 22");
            this.#check(nGeneration);
            // Commit only a complete validated response incl. trailing byte.
            for(let n=0;n<a.length;n++)ArrayToReceive[n+1]=a[n];
        });
    }
    close(strError="") {
        if(this.#closing)return this.#closing;
        if(strError)this.strError=strError;
        ++this.#generation;this.Com_Connected_F=false;this.objIdent=null;this.#initRXQuiet=false;this.#strInitPhase="";
        this.strState="closing";this.#signal();
        const p=(async()=>{
            if(this.#opening)await this.#opening.catch(()=>{});
            const port=this.#port,reader=this.#reader,writer=this.#writer;
            if(port&&this.#disconnectHandler)port.removeEventListener?.("disconnect",this.#disconnectHandler);
            this.#disconnectHandler=null;
            if(port&&this.#breakActive){try{await this.#limit(port.setSignals({break:false}),"BREAK clear");this.#breakActive=false;}catch(err){this.strError||=err.message;}}
            const tasks=[];
            if(reader){try{tasks.push(Promise.resolve(reader.cancel()));}catch(_e){}}
            if(writer){try{tasks.push(Promise.resolve(writer.abort()));}catch(_e){}}
            try{
                await this.#limit(Promise.allSettled(tasks),"Закрытие потоков");
                if(this.#pump)await this.#limit(this.#pump.catch(()=>{}),"Чтение при закрытии");
                if(reader){try{reader.releaseLock();}catch(_e){}}
                if(writer){try{writer.releaseLock();}catch(_e){}}
                if(port)await this.#limit(port.close(),"Закрытие порта");
            }catch(err){this.strError=(this.strError?this.strError+"; ":"")+err.message;this.strState="error";return false;}
            this.#port=null;this.#reader=null;this.#writer=null;this.#pump=null;this.#rx=[];
            this.strState="closed";return true;
        })();
        this.#closing=p;this.#notify();
        return p.finally(()=>{if(this.#closing===p)this.#closing=null;this.#notify();});
    }
}

let objUSBComLink=null,nUSBComBaudrate=38400;
function ViewUSBComLink(){return objUSBComLink?.ViewState()||{strState:"closed",strError:"",bBusy:false,Com_Connected_F:false,objIdent:null,nBaudrate:nUSBComBaudrate};}
function Com_Init(opts={}) {
    const state=ViewUSBComLink();
    if(state.strState!=="closed"||state.bBusy||state.bOpening||state.bClosing)return Promise.resolve(false);
    const objSerial=opts.objSerial??globalThis.navigator?.serial;
    objUSBComLink=new TUSBComLink(objSerial,opts.nBaudrate??nUSBComBaudrate,opts);
    return objUSBComLink.open();
}
function Com_InitBlock(code,DiagIni,bAllowLegacy=false){return objUSBComLink?objUSBComLink.initBlock(code,DiagIni,bAllowLegacy):false;}
function Com_Link_Command(Command_Name,ArrayToSend,ArrayToReceive,strSource){
    return objUSBComLink?.Com_Connected_F?objUSBComLink.command(Command_Name,ArrayToSend,ArrayToReceive,strSource):false;
}
// Physical USB/COM uses the command address observed in Delphi.
Object.defineProperty(Com_Link_Command,"nResetVectorAddress",{value:0xFFFE});
// Set next open rate. Web Serial cannot change an open port's settings
// in place; this release requires explicit close + open before changing it.
function Com_Baudrate(Com_Baudrate){
    const s=ViewUSBComLink();
    if(!arrComBaudrates.includes(Com_Baudrate)||s.strState!=="closed"||s.bOpening||s.bClosing||s.bBusy)return false;
    nUSBComBaudrate=Com_Baudrate;return true;
}
function LinkWrite(hfile,Buffer,buffBytes,Bytes){
    Bytes.value=0;return objUSBComLink?.LinkWrite(hfile,Buffer,buffBytes,Bytes)??false;
}
function LinkRead(hfile,Buffer,buffBytes,Bytes){
    Bytes.value=0;return objUSBComLink?.LinkRead(hfile,Buffer,buffBytes,Bytes)??false;
}
function Com_Close(){return objUSBComLink?.close()??true;}
function Com_Baudrate_Fail(){return objUSBComLink?.close("Проверьте Com Baud Rate")??false;}
function Com2_Init(){return false;} // second/upgrade port not implemented
function SendBinaryWinsock(){return 0;} // ComAdapter=4 excluded
function ReadBinaryWinsock(){return 0;}
function OpenBinaryWinsock(){return false;}
