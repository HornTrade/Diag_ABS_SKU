"use strict";

// Physical diagnostic session uses the same read-only transport as the bench panel.
// UI, file selection and download are deliberately outside this controller.
class TLiveDiagnostic {
    constructor(objLink, fnState, fnPublish, nInterval = 1000, nKeepAliveInterval = 1000,
        nSensorPeriod=nSensorDefaultPeriod,fnNow=()=>globalThis.performance?.now?.()??Date.now()) {
        if(!arrSensorPeriods.includes(nSensorPeriod)||typeof fnNow!=="function")throw new RangeError("Период опроса датчиков");
        this.nSensorPeriod=nSensorPeriod;
        this.fnNow=fnNow;
        this.objSensorTiming=new TSensorCycleTiming();
        this.objOscRecording=new TOscRecording();
        this.objCANRecording=new TOscRecording();
        this.strMonitorMode="osc";this.nCANMonitorAddress=null;
        this.bCANMonitorChanged=false; // changed or unconfirmed map; retained across reconnect
        this.strOscMonitorSource="current";this.arrOscMonitorPlan=null;
        this.arrOscMonitorApplied=null;this.arrOscRunPlan=null;this.bOscReloadOnStart=false;
        this.strOscRecordMap=null;this.arrOscRecordAddresses=null;this.nCANRecordAddress=null;
        this.strOscState="idle";
        if(!Number.isInteger(nKeepAliveInterval)||nKeepAliveInterval<1)throw new RangeError("KeepAlive interval");
        this.nKeepAliveInterval=nKeepAliveInterval;
        this.nKeepAliveTimer=null;
        this.bKeepAliveBusy=false;
        this.nKeepAliveCount=0;
        this.strKeepAliveAt=null;
        this.objLink = objLink;
        this.fnState = fnState;
        this.fnPublish = fnPublish;
        this.nInterval = nInterval;
        this.strState = "idle";
        this.strError = "";
        this.nGeneration = 0;
        this.objCapture = null;
        this.objIdent = null;
        this.T1 = null;
        this.T2 = null;
        this.bFullBusy = false;
        this.bStartupBusy = false;
        this.arrStartupSkipped = [];
        this.bFullIdentity = false;
        this.bFullBundle = false;
        this.strFullPhase = "";
        this.objMeasurementBase = null;
        this.objCANBase = null;
        this.objVDCBase = null;
        this.objSensorBase = null;
        this.objLampBase = null;
        this.objPcbBase = null;
        this.objMDTBase = null;
        this.objCANRawBase = null;
        this.objFirmwareBase = null;
        this.strSensorState = "idle";
        this.objSensorStream = null;
        this.strPagePollState = "idle";
        this.strPagePollMode = "info";
        this.nPagePollRevision = 0;
        this.objPagePollBase = null;
        this.arrPagePollSkipped = [];
        this.bFullFrozen = false;
        this.nFullDone = 0;
        this.nFullTotal = 0;
    }
    ViewState() {
        // The physical ACK, selected plan and immutable first-frame map
        // are distinct. Unlike OscMonitorConfigured, this physical view
        // may show the last ACK even after a different plan is selected.
        const bConnected=this.strState==="connected"&&this.objLink.View().Com_Connected_F===true;
        const bOscACK=bConnected&&this.strOscState!=="configuring"&&!this.bCANMonitorChanged&&!this.bOscReloadOnStart;
        const bCANACK=bConnected&&this.strOscState!=="configuring"&&
            !(this.strMonitorMode==="osc"&&this.strOscState!=="idle");
        let nCANHeaderAddress=null;
        if(bConnected&&this.objCapture?.Tip_Block===6)
            try{nCANHeaderAddress=CANMonitorAddress(this.objCapture);}catch(_){/* incomplete header */}
        return {strState:this.strState,strError:this.strError,objCapture:this.objCapture,
            objIdent:this.objIdent,strOscState:this.strOscState,strMonitorMode:this.strMonitorMode,
            bCANMonitorChanged:this.bCANMonitorChanged,nCANMonitorAddress:this.nCANMonitorAddress,
            strOscMonitorSource:this.strOscMonitorSource,arrOscMonitorPlan:this.arrOscMonitorPlan?.slice()??null,
            arrOscConfirmedAddresses:bOscACK?this.arrOscMonitorApplied?.slice()??null:null,
            arrOscRecordAddresses:this.objOscRecording.arrFrames.length?this.arrOscRecordAddresses?.slice()??null:null,
            nCANHeaderAddress,nCANConfirmedAddress:bCANACK?this.nCANMonitorAddress:null,
            nCANRecordedAddress:this.objCANRecording.arrFrames.length?this.nCANRecordAddress:null,
            bOscAddressConfigured:this.OscMonitorConfigured(),bCANAddressConfigured:this.CANMonitorConfigured(),
            bOscPlanConflict:this.OscPlanConflict(),strOscMonitorRestriction:this.OscMonitorRestriction(),
            nCANFrames:this.objCANRecording.arrFrames.length,nOscChannels:liveOscNumber(this.objCapture),
            nOscFrames:this.objOscRecording.arrFrames.length,nOscRecordedChannels:this.objOscRecording.NumberOsc,
            nOscDuration:this.objOscRecording.nDuration,nOscSweepStart:this.objOscRecording.nSweepStart,
            bOscLimit:this.objOscRecording.arrFrames.length>=nOscLiveLimit,nSensorPeriod:this.nSensorPeriod,objSensorTiming:this.objSensorTiming.View(),bKeepAliveBusy:this.bKeepAliveBusy,nKeepAliveCount:this.nKeepAliveCount,strKeepAliveAt:this.strKeepAliveAt,strPagePollState:this.strPagePollState,strPagePollMode:this.strPagePollMode,
            arrPagePollSkipped:this.arrPagePollSkipped.slice(),bStartupBusy:this.bStartupBusy,arrStartupSkipped:this.arrStartupSkipped.slice(),nCycle:this.T1?.ThreadCounter??0,bFullBusy:this.bFullBusy,
            bFullFrozen:this.bFullFrozen,bFullIdentity:this.bFullIdentity,bFullBundle:this.bFullBundle,strFullPhase:this.strFullPhase,bMeasurementBusy:Boolean(this.objMeasurementBase),bCANBusy:Boolean(this.objCANBase),bVDCBusy:Boolean(this.objVDCBase),bSensorBusy:Boolean(this.objSensorBase),bLampBusy:Boolean(this.objLampBase),bPcbBusy:Boolean(this.objPcbBase),bMDTBusy:Boolean(this.objMDTBase),bCANRawBusy:Boolean(this.objCANRawBase),bFirmwareBusy:Boolean(this.objFirmwareBase),strSensorState:this.strSensorState,nFullDone:this.nFullDone,nFullTotal:this.nFullTotal};
    }
    Notify() {
        // A broken screen callback must never prevent closure of the serial port.
        try { this.fnState(this.ViewState()); }
        catch (err) { console.error("USB/COM UI:",err); }
    }
    SetSensorPeriod(nPeriod) {
        if(!arrSensorPeriods.includes(nPeriod))return false;
        if(this.strSensorState!=="idle"||(this.strPagePollState!=="idle"&&this.strPagePollMode==="sensors"))return false;
        if(nPeriod===this.nSensorPeriod)return true;
        this.nSensorPeriod=nPeriod;this.objSensorTiming.Reset();this.Notify();return true;
    }
    RecordSensorCycle(nStarted) {
        const nEnd=this.fnNow();
        // In actual browsers performance.now() is monotonic. In a fallback
        // clock environment a rollback must not create a negative delay.
        if(!Number.isFinite(nStarted)||!Number.isFinite(nEnd)||nEnd<nStarted||(this.objSensorTiming.nLastEnd!==null&&nStarted<this.objSensorTiming.nLastEnd)){
            this.objSensorTiming.Reset();this.T1.nIntervalMs=this.nSensorPeriod;return;
        }
        this.T1.nIntervalMs=this.objSensorTiming.Record(nStarted,nEnd,this.nSensorPeriod);
    }
    async SensorStreamCycle(FormISO,active) {
        const nStarted=this.fnNow();
        this.nFullDone=0;this.Notify();
        // One full result is the unit of publication. During fast polling
        // don't repaint all UI controls after each individual RAM command.
        const d=await readECUSensorStreamCapture(FormISO,this.objSensorStream,active,(done,total)=>{
            if(active()){this.nFullDone=done;this.nFullTotal=total;}
        });
        if(active())this.RecordSensorCycle(nStarted);
        return d;
    }
    CanStartMonitorRead() {
        return this.strState==="connected"&&this.objLink.View().Com_Connected_F&&!this.objLink.View().bBusy&&
            this.bFullFrozen&&!this.bFullBusy&&!this.bKeepAliveBusy&&this.strOscState==="idle"&&
            this.strSensorState==="idle"&&this.strPagePollState==="idle"&&Boolean(this.T1?.Terminated)&&!this.T1.objPending;
    }
    SetOscMonitorPlan(strSource,arrAddresses=null) {
        if(this.strOscState!=="idle"||!["current","ini","trace"].includes(strSource))return false;
        const arr=strSource==="current"?null:validateLegacyOscMonitorAddresses(
            strSource==="trace"?arrCOM4OscMonitorAddresses:arrAddresses);
        this.strOscMonitorSource=strSource;
        this.arrOscMonitorPlan=arr?Object.freeze(arr):null;
        this.Notify();return true;
    }
    OscMonitorConfigured(){
        // Do not report the old ACK as confirmation of a newly selected map,
        // of a CAN session, or of a connection that has been closed.
        return this.strState==="connected"&&this.strOscState!=="configuring"&&!this.bCANMonitorChanged&&!this.bOscReloadOnStart&&
            this.arrOscMonitorApplied!==null&&(!this.arrOscMonitorPlan||
                oscMonitorKey(this.arrOscMonitorApplied)===oscMonitorKey(this.arrOscMonitorPlan));
    }
    CANMonitorConfigured(){
        return this.strState==="connected"&&this.nCANMonitorAddress!==null;
    }
    OscMapApplyRestriction(arrAddresses){
        let arr;try{arr=validateLegacyOscMonitorAddresses(arrAddresses);}
        catch(err){return err.message;}
        if(liveOscNumber(this.objCapture)!==20)return "Update OSC Adr: требуется полный снимок Tip_Block=6";
        if(this.objOscRecording.arrFrames.length&&this.strOscRecordMap!==oscMonitorKey(arr))
            return "Карта отличается от записи: сохраните BIN и очистите запись OscBox/RoadTest";
        if(!this.CanStartMonitorRead())return "Update OSC Adr: остановите опрос и дождитесь готовности COM";
        return "";
    }
    ApplyOscMonitorAddresses(arrAddresses){
        if(this.OscMapApplyRestriction(arrAddresses))return false;
        // Button3Click: configure the ordinary monitor only. No record Begin,
        // no 63, no selector writes. Validation and ownership precede mutation.
        const arr=Object.freeze(validateLegacyOscMonitorAddresses(arrAddresses));
        this.strOscMonitorSource="ini";this.arrOscMonitorPlan=arr;this.arrOscRunPlan=arr;
        this.bOscReloadOnStart=false;this.strMonitorMode="osc";this.strOscState="configuring";
        this.bFullFrozen=false;this.T2.Invalidate();this.StartT1();this.Notify();return true;
    }
    async ConfigureOscMonitor(FormISO,active){
        // Until the validated ACK the physical map is unknown. Retain the
        // conservative interlock if communication is lost mid-transaction.
        this.bOscReloadOnStart=false;this.bCANMonitorChanged=true;
        this.arrOscMonitorApplied=null;this.nCANMonitorAddress=null;
        const arr=this.arrOscRunPlan;
        await FormISO.DownLoadOscAddress(arr);
        if(!active())return false;
        this.arrOscMonitorApplied=arr;this.bCANMonitorChanged=false;
        return true;
    }
    OscRecordMap(){
        const n=liveOscNumber(this.objCapture)||this.objOscRecording.NumberOsc;
        return oscMonitorKey(n===20?(this.arrOscMonitorPlan||this.arrOscMonitorApplied):null)??("current:"+n);
    }
    OscPlanConflict(){
        return this.objOscRecording.arrFrames.length>0&&this.strOscRecordMap!==this.OscRecordMap();
    }
    OscMonitorRestriction(){
        const n=liveOscNumber(this.objCapture);
        if(this.arrOscMonitorPlan&&n&&n!==20)return "Карта 62 только для Tip_Block=6; выберите текущий монитор";
        if(this.strOscMonitorSource==="trace"&&n===20&&
            (this.objCapture?.Adress_Ident?.length<77||!this.objCapture?.Adress_Ident||word16(this.objCapture.Adress_Ident,75)!==0x09F6))
            return "Карта COM4: Road_Sel_Adr не совпадает с трассой; используйте INI своего блока";
        if(this.OscPlanConflict())return "Карта отличается от записи: сохраните BIN и очистите запись OscBox/RoadTest";
        if(this.bCANMonitorChanged&&!this.arrOscMonitorPlan)
            return "После CAN выберите карту INI или COM4; текущий монитор не подтверждён";
        return "";
    }
    CanStartOscRead() {
        const n=liveOscNumber(this.objCapture);
        return this.CanStartMonitorRead()&&n!==0&&!this.OscMonitorRestriction()&&
            (!this.bCANMonitorChanged||n===20&&!!this.arrOscMonitorPlan)&&
            (!this.objOscRecording.NumberOsc||this.objOscRecording.NumberOsc===n)&&
            this.objOscRecording.arrFrames.length<nOscLiveLimit;
    }
    StartOscRead(bReloadMap=false) {
        if(!this.CanStartOscRead())return false;
        this.objOscRecording.Begin(liveOscNumber(this.objCapture));
        this.arrOscRunPlan=this.arrOscMonitorPlan;
        // Delphi Button10Click: reload the explicitly selected map on every
        // Paused -> Running transition. No command in passive mode.
        this.bOscReloadOnStart=bReloadMap===true&&this.arrOscRunPlan!==null;
        this.strOscRecordMap=this.OscRecordMap();
        this.strMonitorMode="osc";
        this.bFullFrozen=false;this.strOscState="running";
        this.T2.Invalidate();
        this.StartT1();this.Notify();return true;
    }
    PauseOscRead(){
        return this.strMonitorMode==="osc"&&this.PauseMonitorRead();
    }
    PauseMonitorRead(){
        if(this.strState!=="connected"||this.strOscState!=="running"||!this.T1)return false;
        this.strOscState="pausing";
        if(!this.T1.objPending){this.bOscReloadOnStart=false;this.T1.Terminate();this.T2.Publish(this.objCapture);}
        this.Notify();return true;
    }
    ClearOscSweep(){
        if(!this.objOscRecording.arrFrames.length)return false;
        this.objOscRecording.ClearSweep();this.Notify();return true;
    }
    ClearOscRecording(){
        if(this.strOscState!=="idle"||!this.objOscRecording.NumberOsc)return false;
        this.objOscRecording.Reset();this.strOscRecordMap=null;this.arrOscRecordAddresses=null;this.Notify();return true;
    }
    ExportOscRecording(){
        if(this.strOscState!=="idle"||!this.objOscRecording.arrFrames.length)return null;
        return {strFileName:"osc-usb-"+this.objOscRecording.NumberOsc+"ch-"+
            this.objOscRecording.strStartedAt.replace(/[:.]/g,"-")+".bin",bufData:this.objOscRecording.Export()};
    }
    CanStartCANRead(){
        if(!this.CanStartMonitorRead()||this.objCANRecording.arrFrames.length>=nOscLiveLimit)return false;
        try{
            const n=CANMonitorAddress(this.objCapture);
            return (this.nCANMonitorAddress===null||this.nCANMonitorAddress===n)&&
                (!this.objCANRecording.arrFrames.length||this.nCANRecordAddress===n);
        }catch(_){return false;}
    }
    StartCANRead(){
        if(!this.CanStartCANRead())return false;
        this.objCANRecording.Begin(20);
        this.nCANRecordAddress=CANMonitorAddress(this.objCapture);
        this.strMonitorMode="can";this.bCANMonitorChanged=true;
        this.bFullFrozen=false;this.strOscState="running";
        this.T2.Invalidate();this.StartT1();this.Notify();return true;
    }
    PauseCANRead(){return this.strMonitorMode==="can"&&this.PauseMonitorRead();}
    ExportCANRecording(){
        if(this.strOscState!=="idle"||!this.objCANRecording.arrFrames.length)return null;
        return {strFileName:"can-usb-format20-"+this.objCANRecording.strStartedAt.replace(/[:.]/g,"-")+".bin",
            bufData:exportCANMonitorRecording(this.objCANRecording)};
    }
    ClearCANRecording(){
        if(this.strOscState!=="idle"||!this.objCANRecording.NumberOsc)return false;
        this.objCANRecording.Reset();this.nCANRecordAddress=null;this.Notify();return true;
    }
    AcknowledgeMonitorRestore(){
        // No wire command: user confirms original monitor was restored
        // outside this application, with the physical connection closed.
        if(this.strState!=="idle"||!this.bCANMonitorChanged)return false;
        this.bCANMonitorChanged=false;this.arrOscMonitorApplied=null;this.nCANMonitorAddress=null;this.Notify();return true;
    }
    async OscReadCycle(FormISO,active){
        if(this.strOscState==="configuring"){
            if(!await this.ConfigureOscMonitor(FormISO,active))return null;
            this.objOscRecording.ClearSweep(); // DrawGrid / OscStartPos; keep frames
            return {bMapOnly:true};
        }
        const bCAN=this.strMonitorMode==="can",r=bCAN?this.objCANRecording:this.objOscRecording;
        if(bCAN&&this.nCANMonitorAddress===null){
            const n=CANMonitorAddress(this.objCapture);
            this.arrOscMonitorApplied=null;
            await FormISO.DownLoadCANAddress(n);
            if(!active())return null;
            this.nCANMonitorAddress=n;
        }else if(!bCAN&&this.arrOscRunPlan&&
            (this.bOscReloadOnStart||this.bCANMonitorChanged||oscMonitorKey(this.arrOscMonitorApplied)!==oscMonitorKey(this.arrOscRunPlan))){
            if(!await this.ConfigureOscMonitor(FormISO,active))return null;
        }
        const nStarted=this.fnNow(),Osc=await FormISO.OscRead(r.NumberOsc,bCAN,
            !bCAN&&this.arrOscMonitorApplied!==null);
        if(!active())return null;
        const nEnded=this.fnNow();
        if(!Number.isFinite(nStarted)||!Number.isFinite(nEnded)||nEnded<nStarted)
            throw new RangeError("OscRead: время цикла");
        this.T1.nIntervalMs=Math.max(nOscLiveMinGap,Math.ceil(nOscLivePeriod-(nEnded-nStarted)));
        return {Osc,nStarted,nEnded};
    }
    CancelKeepAliveTimer() {
        clearTimeout(this.nKeepAliveTimer);
        this.nKeepAliveTimer=null;
    }
    // Manual requests and continuous page reads always own this same T1.
    StartT1() {
        this.CancelKeepAliveTimer();
        this.T1.nIntervalMs=this.nInterval;
        return this.T1.Start();
    }
    CanKeepAlive() {
        return this.strState==="connected"&&this.objLink.View().Com_Connected_F&&
            this.bFullFrozen&&!this.bFullBusy&&!this.bKeepAliveBusy&&
            this.strPagePollState==="idle"&&this.strSensorState==="idle"&&this.strOscState==="idle"&&
            isFullDiagnosticSnapshot(this.objCapture)&&this.T1?.Terminated;
    }
    ScheduleKeepAlive() {
        if(!this.CanKeepAlive()||this.nKeepAliveTimer!==null)return;
        const nGeneration=this.nGeneration;
        this.nKeepAliveTimer=setTimeout(()=>{
            this.nKeepAliveTimer=null;
            if(nGeneration!==this.nGeneration||!this.CanKeepAlive())return;
            if(this.T1.objPending){this.ScheduleKeepAlive();return;}
            this.bKeepAliveBusy=true;
            // Never run a second command loop alongside the manual/page reads.
            if(!this.T1.Start()){this.bKeepAliveBusy=false;this.ScheduleKeepAlive();return;}
            this.Notify();
        },this.nKeepAliveInterval);
    }
    RecordKeepAlive(strAt) {
        this.strKeepAliveAt=strAt;this.nKeepAliveCount++;
    }
    async FrozenKeepAliveCycle(FormISO,active) {
        const at=await readDiagnosticKeepAlive(FormISO,active);
        if(!active())return null;
        // This is a control acknowledgment, not a diagnostic snapshot.
        this.T1.Terminate();this.bKeepAliveBusy=false;
        this.RecordKeepAlive(at);this.ScheduleKeepAlive();
        // Refresh controls after the T1 settlement microtasks.
        setTimeout(()=>{if(active())this.Notify();},0);
        return null;
    }
    async Start(nBaudrate, code, objIni, bAllowLegacy, bStartup=false) {
        const s = this.objLink.View();
        if (this.strState !== "idle" || s.strState !== "closed" || s.bBusy || s.bOpening || s.bClosing) return false;
        if (!arrComBaudrates.includes(nBaudrate) || !comByte(code)) throw new RangeError("Параметры USB/COM");
        const nGeneration = ++this.nGeneration;
        const current = () => nGeneration === this.nGeneration;
        this.CancelKeepAliveTimer();this.bKeepAliveBusy=false;this.nKeepAliveCount=0;this.strKeepAliveAt=null;this.objSensorTiming.Reset();
        this.objOscRecording.Reset();this.objCANRecording.Reset();this.strMonitorMode="osc";this.nCANMonitorAddress=null;this.strOscState="idle";
        this.arrOscMonitorApplied=null;this.arrOscRunPlan=null;this.bOscReloadOnStart=false;this.strOscRecordMap=null;this.arrOscRecordAddresses=null;this.nCANRecordAddress=null;
        this.strError = ""; this.objCapture = null; this.objIdent = null;
        this.bFullBusy=false;this.bStartupBusy=false;this.arrStartupSkipped=[];this.bFullFrozen=false;this.bFullIdentity=false;this.bFullBundle=false;this.strFullPhase="";this.objMeasurementBase=null;this.objCANBase=null;this.objVDCBase=null;this.objSensorBase=null;this.objLampBase=null;this.objPcbBase=null;this.objMDTBase=null;this.objCANRawBase=null;this.objFirmwareBase=null;this.strSensorState="idle";this.objSensorStream=null;this.strPagePollState="idle";this.objPagePollBase=null;this.arrPagePollSkipped=[];this.nPagePollRevision++;this.nFullDone=0;this.nFullTotal=0;
        this.strState = "opening"; this.Notify();
        try {
            if (!this.objLink.Baudrate(nBaudrate)) throw new Error("Скорость COM не установлена");
            // Start is invoked directly by a click, preserving requestPort user activation.
            if (!await this.objLink.Open(nBaudrate) || !current()) {
                if (current()) throw new Error(this.objLink.View().strError || "COM не открыт");
                return false;
            }
            this.strState = "initializing"; this.Notify();
            if (!await this.objLink.Init(code,objIni,bAllowLegacy) || !current()) {
                if (current()) throw new Error(this.objLink.View().strError || "ECU не инициализирован");
                return false;
            }
            const objIdent = this.objLink.View().objIdent;
            if (!objIdent || !this.objLink.View().Com_Connected_F) throw new Error("Идентификация отсутствует");
            this.objIdent = {...objIdent};
            if(bStartup===true&&supportsFullDiagnostic(objIdent.Tip_Block)){
                this.bStartupBusy=true;this.bFullBusy=true;
                this.strFullPhase="DefConfigLoad / EEPROM";
            }
            const FormISO = new TFormISO(this.objLink.Command);
            const active = () => current() && this.strState === "connected" && this.objLink.View().Com_Connected_F;
            const fail = err => { if (current()) void this.Stop(err.message); };
            this.T2 = new ScreenRefreshThread(objCapture => {
                if (!active()) return;
                // OscRead never changes the validated diagnostic base. T2
                // only acknowledges the most recent complete recorded frame.
                if(this.strOscState!=="idle"){
                    if((this.strOscState==="pausing"||this.strOscState==="configuring")&&this.T1.Terminated){
                        this.strOscState="idle";this.bFullFrozen=true;
                    }
                    this.ScheduleKeepAlive();this.Notify();return;
                }
                // Suppress an active pair already in flight when full acquisition was requested.
                if(this.bFullBusy&&!isFullDiagnosticSnapshot(objCapture))return;
                this.objCapture = objCapture;
                if(this.strPagePollState!=="idle"){
                    if(this.strPagePollState==="pausing"&&this.T1.Terminated){
                        this.strPagePollState="idle";this.objPagePollBase=null;this.bFullFrozen=true;
                    }
                    this.fnPublish(objCapture);this.ScheduleKeepAlive();this.Notify();return;
                }
                if(this.strSensorState!=="idle"){
                    // Only the final complete frame of a pause can freeze the cycle.
                    if(this.strSensorState==="pausing"&&this.T1.Terminated&&objCapture===this.objSensorStream){
                        this.strSensorState="idle";this.objSensorStream=null;this.bFullFrozen=true;
                    }
                    this.fnPublish(objCapture);this.ScheduleKeepAlive();this.Notify();return;
                }
                // Intermediate validated startup snapshots populate the UI
                // without releasing ownership of the physical transaction.
                if(this.bStartupBusy&&!this.T1.Terminated){
                    this.fnPublish(objCapture);this.ScheduleKeepAlive();this.Notify();return;
                }
                if(isFullDiagnosticSnapshot(objCapture)){this.bStartupBusy=false;this.bFullBusy=false;this.bFullFrozen=true;this.objMeasurementBase=null;this.objCANBase=null;this.objVDCBase=null;this.objSensorBase=null;this.objLampBase=null;this.objPcbBase=null;this.objMDTBase=null;this.objCANRawBase=null;this.objFirmwareBase=null;}
                this.fnPublish(objCapture);
                this.ScheduleKeepAlive();this.Notify();
            },100,fail);
            this.T1 = new ComThread(
                () => {
                    // Every non-sensor cycle keeps the accepted 1000 ms interval.
                    this.T1.nIntervalMs=this.nInterval;
                    const progress=(done,total,strPhase="")=>{if(!active())return;this.nFullDone=done;this.nFullTotal=total;this.strFullPhase=strPhase;this.Notify();};
                    if(this.bKeepAliveBusy)return this.FrozenKeepAliveCycle(FormISO,active);
                    if(this.strOscState!=="idle")return this.OscReadCycle(FormISO,active);
                    if(this.strPagePollState!=="idle")return this.PagePollCycle(FormISO,objIni,active);
                    if(this.strSensorState!=="idle")return this.SensorStreamCycle(FormISO,active);
                    if(this.objMeasurementBase)return readECUMeasurementCapture(FormISO,this.objMeasurementBase,active,progress);
                    if(this.objCANBase)return readECUCANCapture(FormISO,this.objCANBase,active,progress);
                    if(this.objFirmwareBase)return readECUFirmwareCapture(FormISO,this.objFirmwareBase,active,progress);
                    if(this.objCANRawBase)return readECUCANRawCapture(FormISO,this.objCANRawBase,active,progress);
                    if(this.objMDTBase)return readECUMDTCapture(FormISO,this.objMDTBase,active,progress);
                    if(this.objPcbBase)return readECUPcbCapture(FormISO,this.objPcbBase,active,progress);
                    if(this.objLampBase)return readECULampCapture(FormISO,this.objLampBase,active,progress);
                    if(this.objSensorBase)return readECUSensorCapture(FormISO,this.objSensorBase,active,progress);
                    if(this.objVDCBase)return readECUVDCCapture(FormISO,this.objVDCBase,active,progress);
                    if(this.bStartupBusy)return readStartupDiagnosticCapture(FormISO,this.objIdent,active,progress,
                        d=>{if(active()){
                            // A base/section must be decodable before it is
                            // shown or used to plan the next section.
                            loadDiagnosticSnapshot(d,objIni);
                            this.T2.Publish(d);
                        }},
                        (title,error)=>{if(active()){this.arrStartupSkipped.push(title+": "+error);this.Notify();}});
                    if(this.bFullBusy)return (this.bFullBundle?readCompleteDiagnosticCapture:this.bFullIdentity?readExtendedFullDiagnosticCapture:readFullDiagnosticCapture)(FormISO,this.objIdent,active,progress);
                    return readActiveDiagnosticCapture(FormISO,this.objIdent,active);
                },
                objCapture => {
                    if(!active()|| (this.bFullBusy&&!isFullDiagnosticSnapshot(objCapture)))return;
                    if(this.strOscState==="configuring"){
                        if(objCapture?.bMapOnly!==true)throw Error("Update OSC Adr: неверное завершение");
                        this.T1.Terminate();this.T2.Publish(this.objCapture);return;
                    }
                    if(this.strOscState!=="idle"){
                        const r=this.strMonitorMode==="can"?this.objCANRecording:this.objOscRecording;
                        const bFirst=!r.arrFrames.length;
                        r.Append(objCapture.Osc,objCapture.nStarted,objCapture.nEnded);
                        if(bFirst&&r===this.objOscRecording)
                            this.arrOscRecordAddresses=r.NumberOsc===20&&!this.bCANMonitorChanged&&this.arrOscMonitorApplied?
                                Object.freeze(this.arrOscMonitorApplied.slice()):null;
                        if(r.arrFrames.length>=nOscLiveLimit)this.strOscState="pausing";
                        if(this.strOscState==="pausing")this.T1.Terminate();
                        this.T2.Publish(this.objCapture);return;
                    }
                    if(this.strPagePollState!=="idle"){
                        this.objPagePollBase=objCapture;
                        if(this.strPagePollState==="pausing")this.T1.Terminate();
                        this.T2.Publish(objCapture);return;
                    }
                    if(this.strSensorState!=="idle"){
                        // T1 owns the complete history even if T2 drops intermediate screen refreshes.
                        this.objSensorStream=objCapture;
                        if(this.strSensorState==="pausing")this.T1.Terminate();
                        this.T2.Publish(objCapture);return;
                    }
                    if(isFullDiagnosticSnapshot(objCapture))this.T1.Terminate(); // immutable full capture; no mixed timestamps
                    this.T2.Publish(objCapture);
                },fail,this.nInterval);
            this.strState = "connected";
            this.T2.Start(); this.StartT1(); this.Notify();
            return true;
        } catch (err) {
            if (current()) await this.Stop(err.message);
            return false;
        }
    }
    // Start/Pause are deliberately explicit: default full read stays frozen.
    SetPagePollMode(strMode) {
        if(!Object.hasOwn(objPagePollNames,strMode))throw new RangeError("Page poll mode");
        if(strMode===this.strPagePollMode)return false;
        if(this.strPagePollState!=="idle"&&(this.strPagePollMode==="sensors"||strMode==="sensors"))this.objSensorTiming.Reset();
        this.strPagePollMode=strMode;this.nPagePollRevision++;
        this.arrPagePollSkipped=[];
        // Never cancel a native read. Finish its validated batch, discard
        // its obsolete UI publication, then use the newly selected page.
        if(this.strPagePollState==="running")this.T2?.Invalidate();
        if(this.strState==="connected")this.Notify();
        return true;
    }
    async PagePollCycle(FormISO,objIni,active) {
        const nRevision=this.nPagePollRevision,strMode=this.strPagePollMode;
        const nStarted=strMode==="sensors"?this.fnNow():null;
        const arrSkipped=[];
        const d=await readPageDiagnosticCapture(FormISO,this.objPagePollBase,strMode,active,x=>arrSkipped.push(x));
        if(!active())return null;
        // On an offline/unsupported page (or a rejected read plan), preserve
        // the session using a single known error command, not guessed RAM.
        if(d===null){
            const at=await readDiagnosticKeepAlive(FormISO,active);
            if(!active())return null;
            this.RecordKeepAlive(at);
        }
        const bCurrent=nRevision===this.nPagePollRevision;
        if(bCurrent){
            this.arrPagePollSkipped=arrSkipped;
            if(d){
                loadDiagnosticSnapshot(d,objIni);this.objPagePollBase=d;
                if(strMode==="sensors")this.RecordSensorCycle(nStarted);
            }
            this.Notify();
        }else if(d===null)this.Notify();
        // Also complete a pause when there was nothing to poll, or the
        // selected page changed while the old read was in flight.
        if(this.strPagePollState==="pausing")return this.objPagePollBase;
        return bCurrent?d:null;
    }
    StartPagePoll() {
        if(this.strState!=="connected"||!this.objLink.View().Com_Connected_F||
            this.bFullBusy||!this.bFullFrozen||this.strSensorState!=="idle"||this.strPagePollState!=="idle"||
            !isFullDiagnosticSnapshot(this.objCapture)||!this.T1?.Terminated||this.T1.objPending)return false;
        this.objPagePollBase=this.objCapture;
        this.objSensorTiming.Reset();
        this.strPagePollState="running";this.bFullFrozen=false;this.arrPagePollSkipped=[];
        this.nFullDone=0;this.nFullTotal=0;this.strFullPhase="";
        this.T2.Invalidate();this.StartT1();this.Notify();return true;
    }
    PausePagePoll() {
        if(this.strState!=="connected"||this.strPagePollState!=="running"||!this.T1)return false;
        this.strPagePollState="pausing";
        if(!this.T1.objPending){this.T1.Terminate();this.T2.Publish(this.objPagePollBase);}
        this.Notify();return true;
    }
    ReadComplete() {return this.ReadFull(false,true);}
    ReadFull(bIdentity=false,bBundle=false) {
        if(this.strState!=="connected"||!this.objLink.View().Com_Connected_F||
            !supportsFullDiagnostic(this.objIdent?.Tip_Block)||this.bFullBusy||this.bKeepAliveBusy||this.strSensorState!=="idle"||this.strPagePollState!=="idle"||this.strOscState!=="idle"||!this.T1)return false;
        if(this.T1.Terminated&&this.T1.objPending)return false;
        this.objSensorTiming.Reset();
        this.bFullBusy=true;this.bFullFrozen=false;this.bFullIdentity=bIdentity===true;this.bFullBundle=bBundle===true;this.strFullPhase="";
        this.nFullDone=0;this.nFullTotal=this.objIdent.Tip_Block===6?0:
            (objFullProfile.nRAMSize+objFullProfile.nEEPROMSize)/8+2+
            (this.bFullBundle?completeDiagnosticReadCount(this.objIdent.Tip_Block):this.bFullIdentity?identificationReadCount(this.objIdent.Tip_Block):0);
        this.objCapture=null;this.T2.Invalidate();
        if(this.T1.Terminated)this.StartT1();
        this.Notify();return true;
    }
    // A fresh sample from the same paused full capture; no new EEPROM reads.
    ReadMeasurements() {
        if(this.strState!=="connected"||!this.objLink.View().Com_Connected_F||
            this.bFullBusy||!this.bFullFrozen||!isFullDiagnosticSnapshot(this.objCapture)||
            !this.T1?.Terminated||this.T1.objPending)return false;
        this.objMeasurementBase=this.objCapture;
        this.bFullBusy=true;this.bFullFrozen=false;this.bFullIdentity=false;this.bFullBundle=false;this.strFullPhase="";
        this.nFullDone=0;this.nFullTotal=nMeasurementReadCount;
        this.objCapture=null;this.T2.Invalidate();
        this.StartT1();this.Notify();return true;
    }
    ReadCAN() {
        if(this.strState!=="connected"||!this.objLink.View().Com_Connected_F||
            this.bFullBusy||!this.bFullFrozen||!isFullDiagnosticSnapshot(this.objCapture)||
            !this.T1?.Terminated||this.T1.objPending)return false;
        this.objCANBase=this.objCapture;
        this.bFullBusy=true;this.bFullFrozen=false;this.bFullIdentity=false;this.bFullBundle=false;this.strFullPhase="";
        this.nFullDone=0;this.nFullTotal=nCANReadCount;
        this.objCapture=null;this.T2.Invalidate();
        this.StartT1();this.Notify();return true;
    }
    ReadVDC() {
        if(this.strState!=="connected"||!this.objLink.View().Com_Connected_F||
            this.bFullBusy||!this.bFullFrozen||!isFullDiagnosticSnapshot(this.objCapture)||
            !this.T1?.Terminated||this.T1.objPending)return false;
        this.objVDCBase=this.objCapture;
        this.bFullBusy=true;this.bFullFrozen=false;this.bFullIdentity=false;this.bFullBundle=false;this.strFullPhase="";
        this.nFullDone=0;this.nFullTotal=nVDCReadCount;
        this.objCapture=null;this.T2.Invalidate();
        this.StartT1();this.Notify();return true;
    }
    ReadSensors() {
        if(this.strState!=="connected"||!this.objLink.View().Com_Connected_F||
            this.bFullBusy||!this.bFullFrozen||!isFullDiagnosticSnapshot(this.objCapture)||
            !this.T1?.Terminated||this.T1.objPending)return false;
        this.objSensorBase=this.objCapture;
        this.objSensorTiming.Reset();
        this.bFullBusy=true;this.bFullFrozen=false;this.bFullIdentity=false;this.bFullBundle=false;this.strFullPhase="";
        this.nFullDone=0;this.nFullTotal=this.objIdent.Tip_Block===6?6:5;
        this.objCapture=null;this.T2.Invalidate();
        this.StartT1();this.Notify();return true;
    }
    ReadLamps() {
        if(this.strState!=="connected"||!this.objLink.View().Com_Connected_F||
            this.bFullBusy||!this.bFullFrozen||!isFullDiagnosticSnapshot(this.objCapture)||
            !this.T1?.Terminated||this.T1.objPending)return false;
        this.objLampBase=this.objCapture;
        this.bFullBusy=true;this.bFullFrozen=false;this.bFullIdentity=false;this.bFullBundle=false;this.strFullPhase="";
        this.nFullDone=0;this.nFullTotal=nLampReadCount;
        this.objCapture=null;this.T2.Invalidate();
        this.StartT1();this.Notify();return true;
    }
    Read_PcbTest() {
        if(this.strState!=="connected"||!this.objLink.View().Com_Connected_F||
            this.bFullBusy||!this.bFullFrozen||!isFullDiagnosticSnapshot(this.objCapture)||
            !this.T1?.Terminated||this.T1.objPending)return false;
        this.objPcbBase=this.objCapture;
        this.bFullBusy=true;this.bFullFrozen=false;this.bFullIdentity=false;this.bFullBundle=false;this.strFullPhase="";
        this.nFullDone=0;this.nFullTotal=pcbReadCount(this.objIdent.Tip_Block);
        this.objCapture=null;this.T2.Invalidate();
        this.StartT1();this.Notify();return true;
    }
    Read_MDT_Var() {
        if(this.strState!=="connected"||!this.objLink.View().Com_Connected_F||
            this.bFullBusy||!this.bFullFrozen||!isFullDiagnosticSnapshot(this.objCapture)||
            !this.T1?.Terminated||this.T1.objPending)return false;
        this.objMDTBase=this.objCapture;
        this.bFullBusy=true;this.bFullFrozen=false;this.bFullIdentity=false;this.bFullBundle=false;this.strFullPhase="";
        this.nFullDone=0;this.nFullTotal=mdtReadCount(this.objIdent.Tip_Block);
        this.objCapture=null;this.T2.Invalidate();
        this.StartT1();this.Notify();return true;
    }
    CANRead() {
        if(this.strState!=="connected"||!this.objLink.View().Com_Connected_F||
            this.bFullBusy||!this.bFullFrozen||!isFullDiagnosticSnapshot(this.objCapture)||
            !this.T1?.Terminated||this.T1.objPending||!canRawReadAvailable(this.objCapture))return false;
        this.objCANRawBase=this.objCapture;
        this.bFullBusy=true;this.bFullFrozen=false;this.bFullIdentity=false;this.bFullBundle=false;this.strFullPhase="";
        this.nFullDone=0;this.nFullTotal=nCANRawReadCount;
        this.objCapture=null;this.T2.Invalidate();
        this.StartT1();this.Notify();return true;
    }
    ReadFPROT() {
        if(this.strState!=="connected"||!this.objLink.View().Com_Connected_F||
            this.bFullBusy||!this.bFullFrozen||!isFullDiagnosticSnapshot(this.objCapture)||
            !this.T1?.Terminated||this.T1.objPending||!firmwareReadAvailable(this.objCapture))return false;
        this.objFirmwareBase=this.objCapture;
        this.bFullBusy=true;this.bFullFrozen=false;this.bFullIdentity=false;this.bFullBundle=false;this.strFullPhase="";
        this.nFullDone=0;this.nFullTotal=firmwareReadCount(this.objIdent.Tip_Block);
        this.objCapture=null;this.T2.Invalidate();
        this.StartT1();this.Notify();return true;
    }
    StartSensorOsc() {
        if(this.strState!=="connected"||!this.objLink.View().Com_Connected_F||
            this.bFullBusy||!this.bFullFrozen||this.strSensorState!=="idle"||
            !isFullDiagnosticSnapshot(this.objCapture)||!this.T1?.Terminated||this.T1.objPending)return false;
        const base={...this.objCapture};
        // Resume a paused recording; a previous one-shot capture is not part of it.
        if(base.SensorHistory===undefined)delete base.SensorRead;
        this.objSensorStream=base;
        this.objSensorTiming.Reset();
        this.objCapture=base;
        this.bFullFrozen=false;this.bFullIdentity=false;this.bFullBundle=false;this.strFullPhase="";this.strSensorState="running";
        this.nFullDone=0;this.nFullTotal=this.objIdent.Tip_Block===6?6:5;
        this.T2.Invalidate();this.T2.Publish(base);
        this.StartT1();this.Notify();return true;
    }
    PauseSensorOsc() {
        if(this.strState!=="connected"||this.strSensorState!=="running"||!this.T1)return false;
        this.strSensorState="pausing";
        // During a request let exactly this complete sample finish. Between
        // samples stop immediately and publish the last complete snapshot.
        if(!this.T1.objPending){this.T1.Terminate();this.T2.Publish(this.objSensorStream);}
        this.Notify();return true;
    }
    ClearSensorOsc() {
        if(this.strState!=="connected"||!this.objLink.View().Com_Connected_F||!this.bFullFrozen||this.bFullBusy||this.strSensorState!=="idle"||
            !this.T1?.Terminated||this.T1.objPending||!this.objCapture?.SensorRead)return false;
        const base={...this.objCapture};
        delete base.SensorRead;delete base.SensorHistory;
        this.objSensorTiming.Reset();
        this.objCapture=base;this.bFullBundle=false;this.strFullPhase="";this.nFullDone=0;this.nFullTotal=0;
        this.T2.Invalidate();this.T2.Publish(base);this.Notify();return true;
    }
    ResumeActive() {
        if(this.strState!=="connected"||!this.objLink.View().Com_Connected_F||
            !this.bFullFrozen||this.bFullBusy||!this.T1?.Terminated||this.T1.objPending)return false;
        this.objSensorTiming.Reset();
        this.objCapture=null;this.bFullFrozen=false;this.bFullIdentity=false;this.bFullBundle=false;this.strFullPhase="";this.nFullDone=0;this.nFullTotal=0;
        this.T2.Invalidate();this.StartT1();this.Notify();return true;
    }
    LinkState(s) {
        if (this.strState === "connected" && (!s.Com_Connected_F || s.strState !== "connected"))
            void this.Stop(s.strError || "Связь с ECU потеряна");
    }
    async Stop(strError = "") {
        if (this.strState === "idle" || this.strState === "stopping") return false;
        ++this.nGeneration;
        this.strState = "stopping"; this.strError = strError;
        // Keep the last completed recording available for explicit export,
        // including after adapter failure. The next connection resets it.
        this.strOscState="idle";
        this.CancelKeepAliveTimer();
        this.T1?.Terminate(); this.T2?.Terminate();
        this.bKeepAliveBusy=false;this.nKeepAliveCount=0;this.strKeepAliveAt=null;this.objSensorTiming.Reset();
        this.objCapture = null; this.objIdent = null;
        this.bFullBusy=false;this.bStartupBusy=false;this.arrStartupSkipped=[];this.bFullFrozen=false;this.bFullIdentity=false;this.bFullBundle=false;this.strFullPhase="";this.objMeasurementBase=null;this.objCANBase=null;this.objVDCBase=null;this.objSensorBase=null;this.objLampBase=null;this.objPcbBase=null;this.objMDTBase=null;this.objCANRawBase=null;this.objFirmwareBase=null;this.strSensorState="idle";this.objSensorStream=null;this.strPagePollState="idle";this.objPagePollBase=null;this.arrPagePollSkipped=[];this.nPagePollRevision++;this.nFullDone=0;this.nFullTotal=0;
        this.Notify();
        try {
            if (!await this.objLink.Close()) {
                const strClose=this.objLink.View().strError || "Ошибка закрытия COM";
                this.strError=[this.strError,strClose].filter(Boolean).join("; ");
            }
        } catch (err) { this.strError=[this.strError,err.message].filter(Boolean).join("; "); }
        finally {
            this.T1 = null; this.T2 = null;
            this.strState = "idle"; this.Notify();
        }
        return true;
    }
}
