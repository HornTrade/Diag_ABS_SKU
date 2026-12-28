// Initial functional facade for the original TForm1.
// Existing global helper remains available for compatibility.
"use strict";

const arrMainPages = ["DataSheet", "ErrorSheet", "pol", "RoadTestPage",
    "TabSheet4", "OscPage", "TabSheet1", "TabSheet8", "TabSheet12"];

class TForm1 {
    constructor() {
        this.PageControl1 = {ActivePage: {PageIndex: 0}};
        this.Com_RealTime_F = false;
        this.Pcb_Test_Disable = false;
        this.objData = {};
        this.objOscPlayback = new OscPlayback();
        this.objCANPlayback = new CANPlayback();
        this.objRoadReview = new RoadReview();
    }

    PageControl1Change(strPage) {
        const nIndex = arrMainPages.indexOf(strPage);
        if (nIndex < 0) throw new RangeError("PageControl1");
        this.PageControl1.ActivePage.PageIndex = nIndex;
        this.Com_RealTime_F = false;
        this.Pcb_Test_Disable = false;
        return nIndex;
    }

    // ViewInfo: active source captions from supplied identification records.
    ViewInfo() {
        const d = this.objData;
        const objLabels = {};
        for (const n of [26,27,28,29,30,31,32,33,34,35,38,39,93,44,45,46,47,52,53,54,55,146,148,156,161,163,193,514,520]) {
            objLabels[`Label${n}`] = "Нет информации.";
        }
        for (const n of [569,627,643]) objLabels[`Label${n}`] = "";
        objLabels.GroupBox6 = "Электронный блок";
        if (!d.bOfflineSnapshot && !d.Com_Connected_F) return objLabels;
        const i = d.objIdentification || {};
        const byte = n => Number.isInteger(n) && n >= 0 && n <= 255;
        const pad = n => String(n).padStart(2, "0");
        if (byte(i.Def_Config_3) && i.Def_Config_3 !== 255) objLabels.Label193 = i.Def_Config_3 & 1 ? "12V" : "24V";
        if (byte(i.ADRE_M_M) && byte(i.ADRE_Y_M) && i.ADRE_M_M >= 1 && i.ADRE_M_M <= 12 && i.ADRE_Y_M > 0 && i.ADRE_Y_M <= 99) {
            objLabels.Label28 = pad(i.ADRE_M_M) + ".20" + pad(i.ADRE_Y_M);
            if (byte(i.ADRE_NH) && byte(i.ADRE_NL) && (byte(i.ADRE_Lot_M)||d.bLegacyCaptured)) {
                objLabels.Label26 = pad(i.ADRE_M_M) + "." + pad(i.ADRE_Y_M) + "." +
                    (byte(i.ADRE_Lot_M)&&i.ADRE_Lot_M < 255 ? pad(i.ADRE_Lot_M) + "." : "") +
                    String(i.ADRE_NH * 256 + i.ADRE_NL).padStart(5, "0");
            }
        }
        objLabels.Label27 = d.DiagIni?.ReadString("Производитель", "name", "") || "Нет информации.";
        if (i.NumCh_Block === 4 || i.NumCh_Block === 6) objLabels.GroupBox6 = `Электронный блок ${i.NumCh_Block}S/${i.NumCh_Block}M`;
        if (Array.isArray(i.arrChangeDate) && i.arrChangeDate.length === 3 && i.arrChangeDate.every(byte) && i.arrChangeDate[0] > 0 && i.arrChangeDate[0] <= 31 && i.arrChangeDate[1] >= 1 && i.arrChangeDate[1] <= 12 && i.arrChangeDate[2] <= 99) objLabels.Label31 = pad(i.arrChangeDate[0]) + "." + pad(i.arrChangeDate[1]) + ".20" + pad(i.arrChangeDate[2]);
        if (Number.isInteger(i.nChangeCode) && i.nChangeCode > 0 && i.nChangeCode <= 0xffffff) objLabels.Label30 = String(i.nChangeCode);
        // Firmware: source selects versions and CRC separately by Tip_Block.
        // Missing parts are indicated by a dash rather than a synthesized zero.
        const f = d.objFirmware || {};
        const parts = (arr,strSep,strEmpty) => arr.some(v => v !== undefined) ?
            arr.map(v => v === undefined ? "—" : String(v)).join(strSep) : strEmpty;
        const bOld = d.Tip_Block < 8;
        objLabels.Label29 = parts(bOld ? [f.VER_PO,f.V_PO_DZ,f.V_PO_PA,f.V_PO_STM] :
            [f.ECU_Ver_PO,f.ECU_PO_MC1,f.ECU_PO_MC2],".","Нет информации.");
        objLabels.Label569 = parts(bOld ? [f.CheckSumRom,f.CRC_PA,f.CRC_STM] :
            [f.PGM_CRC_MC1,f.PGM_CRC_MC2],"  ","");
        if (Number.isFinite(d.Runaway) && d.Runaway >= 0) objLabels.Label34 = d.Runaway.toFixed(1);
        if (Number.isFinite(d.Work_Time) && d.Work_Time >= 0) objLabels.Label93 = d.Work_Time.toFixed(1);
        if (d.Decimal_Number) objLabels.Label627 = "Децимальный номер   " + d.Decimal_Number;
        for (const [n,strName] of [[44,"NumSS1"],[45,"NumSS2"],[46,"NumSS3"],[47,"NumSS4"],
            [52,"NumMD1"],[53,"NumMD2"],[54,"NumMD3"],[55,"NumMD4"],[146,"NumPK"],[148,"NumDIF"]]) {
            if (d.objNumbers?.[strName]) objLabels["Label"+n] = d.objNumbers[strName];
        }
        Object.assign(objLabels, this.ViewVIN().objLabels);
        return objLabels;
    }

    ViewIdentityStatus() {
        const d=this.objData;
        if(!d.bExtendedIdentity)return "";
        const l=this.ViewInfo(),strNumber=d.Decimal_Number||"Нет информации.";
        return ["Версия ПО: "+l.Label29,"Сохранённые контрольные суммы: "+(l.Label569||"Нет информации."),
            "Децимальный номер: "+strNumber,"Пробег: "+l.Label34+" км","Моточасы: "+l.Label93+" ч",
            "Время чтения: "+d.identityCapturedAt].join("\n");
    }

    ViewInfoVisibility() {
        const d = this.objData;
        const bAvailable = Boolean(d.bOfflineSnapshot || d.Com_Connected_F);
        const n = bAvailable ? d.objNumbers || {} : {};
        return {
            Label627:bAvailable && Boolean(d.Decimal_Number),
            GroupBox7:["NumSS1","NumSS2","NumSS3","NumSS4"].some(k=>Boolean(n[k])),
            GroupBox8:["NumMD1","NumMD2","NumMD3","NumMD4"].some(k=>Boolean(n[k])),
            GroupBox33:["NumPK","NumDIF"].some(k=>Boolean(n[k]))
        };
    }

    // ViewAGS/ViewSAS are presentation only. The physical Com_Connected_F remains false.
    ViewAGS() {
        const a=sensorViewFields("AGS",this.objData.objSensors,this.objData.Active_Errors_Array);
        if(this.objData.bCapturedVDC)a.Label640={Caption:"Снимок RAM",Color:"clbtnface"};
        return a;
    }
    ViewSAS() {
        const a=sensorViewFields("SAS",this.objData.objSensors,this.objData.Active_Errors_Array);
        if(this.objData.bCapturedVDC)a.Label686={Caption:"Снимок RAM",Color:"clbtnface"};
        return a;
    }

    ViewSensorSummary() {
        const s=this.objData.objSensors;
        const objLabels={};
        for (const [strSensor,arrLabel] of [["AGS",[692,693,694]],["SAS",[695,696,697]]]) {
            const f=s?.[strSensor]?.objFields, n=objSensorNames[strSensor];
            const value=k=>f?.["Edit"+n[k]]?.Text||"Нет информации";
            const b=Boolean(s?.[strSensor]?.bConfig);
            objLabels["Label"+arrLabel[0]]=b?"Децимальный номер "+value("adui"):"";
            objLabels["Label"+arrLabel[1]]=b?"Серийный Номер "+value("date")+"."+value("num"):"";
            objLabels["Label"+arrLabel[2]]=b?"Версия ПО "+value("ver")+"  CRC "+value("pgm"):"";
        }
        const bAGS=Boolean(s?.AGS.bConfig), bSAS=Boolean(s?.SAS.bConfig);
        return {objLabels,objVisibility:{GroupBox1117:bAGS||bSAS,GroupBox1118:bAGS,GroupBox1119:bSAS}};
    }

    ViewSensorStatus() {
        const d=this.objData,s=d.objSensors;
        if (!d.bOfflineSnapshot||!s) return "";
        const v=s.DSC_Flags6;
        const state=n=>Number.isInteger(v)?(v&n?"выполнена":"не выполнена"):"нет данных";
        const raw=n=>Number.isInteger(n)?String(n):"нет данных";
        return "AGS: калибровка "+state(8)+"; SAS: калибровка "+state(4)+
            ". Vehicle_StateAGS/SAS: "+raw(d.Vehicle_StateAGS)+"/"+raw(d.Vehicle_StateSAS)+
            (d.bCapturedLamp?". DSC_Flags6: "+d.lampCapturedAt:"")+". Данные снимка, не физическая связь.";
    }

    ViewDSCFlags() {
        const d=this.objData;
        if(!d.bCapturedLamp)return "";
        return ["Снимок: "+d.lampCapturedAt,
            ...DSCFlagFields(d.objDSCFlags).map(r=>r.strName+" = 0x"+r.strHex+
                (r.arrBits.length?"\n"+r.arrBits.map(b=>(b.bSet?"1 ":"0 ")+b.strBit).join("\n"):" (биты не описаны)"))].join("\n\n");
    }

    ViewPcbTest() {
        const d=this.objData;
        if(!d.bCapturedPcb||!d.Pcb_Test_Read_Cmpl)return "";
        return ["Снимок: "+d.pcbCapturedAt,"Считанные значения; оценка исправности не выполняется.",
            ...PcbTestFields(d.objPcbTest).map(r=>r.strName+" = "+r.nValue+" (0x"+r.strHex+")")].join("\n");
    }

    ViewMDTVar() {
        const d=this.objData;
        if(!d.bCapturedMDT||!d.Fl_VarMDT)return "";
        return ["Снимок: "+d.mdtCapturedAt,"Сохранённые значения; тест модуляторов не запускается.",
            ...MDTVarFields(d.VarMDT).map(r=>r.strName+" = "+(r.nValue===null?"нет данных":r.nValue+" (0x"+r.strHex+")"))].join("\n");
    }

    ViewCANRawRead() {
        const d=this.objData;
        if(!d.bCapturedCANRaw)return "";
        return ["Снимок: "+d.canRawCapturedAt,"Сохранённые буферы RAM; не запись кадров CAN и не запуск теста.",
            ...CANRawFields(d).map(g=>g.strName+"\n"+g.arrValues.map(r=>r.strName+" = "+(r.nValue===null?"нет данных":r.nValue+" (0x"+r.strHex+")")).join("\n"))].join("\n\n");
    }

    PGM_Osc() { return PGM_OscFields(this.objData); }
    ViewFirmwareRead() { return firmwareReviewText(this.objData); }

    // Offline oscilloscope. These original method names delegate to a
    // standalone recorded-data model; no ECU addresses or commands.
    Osc_Deffinition(arrSelected) { return this.objOscPlayback.Osc_Deffinition(arrSelected); }
    OscStartPos() { this.objOscPlayback.OscStartPos(); }
    Osc() { return this.objOscPlayback.Osc(); }
    Button10Click() { return this.objOscPlayback.Button10Click(); }

    // Offline review of the loaded recording, separate from timed playback.
    StartRT_View() { this.objRoadReview.StartRT_View(); }
    DrawRoadTest() { return this.objRoadReview.DrawRoadTest(); }
    DrawRoadTimer() { return this.objRoadReview.DrawRoadTimer(); }
    ScrollBar1Change(nOffset) { this.objRoadReview.ScrollBar1Change(nOffset); }
    RoadTestBoxMouseMove(x,y) { return this.objRoadReview.RoadTestBoxMouseMove(x,y); }
    RoadTestBoxMouseDown(x,y) { return this.objRoadReview.RoadTestBoxMouseDown(x,y); }

    CANOsc_Read() { return this.objCANPlayback.CANOsc_Read(); }
    CANOsc() { return this.objCANPlayback.CANOsc(); }

    // AGSOsc/TrailerOsc: snapshot presentation only; no progress, actuation or CAN commands.
    AGSOsc() { return AGSOscFields(this.objData.objMeasurements); }
    TrailerOsc() {
        // Use the immutable snapshot configuration, not uncommitted edits in the settings form.
        return TrailerOscFields(this.objData.objMeasurements,
            this.objData.bOfflineSnapshot && this.objData.objConfig?.CheckBox84);
    }
    CANfindOsc() { return CANfindOscFields(this.objData.objMeasurements); }
    CANVAROsc() { return CANVAROscFields(this.objData.objMeasurements); }
    CAN_TCO_Osc() { return CAN_TCO_OscFields(this.objData.objMeasurements); }
    VDCTestVAROsc() {
        const d=this.objData;
        return VDCTestVAROscFields(d.objMeasurements,d.Tip_Block,d.objFormConfig);
    }
    ConfigOsc(strLocalAddress) { return ConfigOscFields(this.objData.objMeasurements,strLocalAddress); }
    SensOsc_Check(bChecked) {
        const d=this.objData;
        return SensOsc_CheckFields(d.objSensOsc,d.Tip_Block,d.DiagIni,bChecked);
    }
    SensOsc_CheckReview() { return CreateSensOscCheckReview(this.objData); }
    SensOsc(arrSelected=[true,true,true,true,true,true]) {
        const d=this.objData;
        const objOsc=SensOscFields(d.objSensOsc,d.Tip_Block,d.objIdentification?.NumCh_Block,arrSelected);
        if(d.bLiveSensorSweep&&d.bCapturedSensorHistory)
            objOsc.objSweep=BuildSensorLiveSweep(objOsc,d.nSensorDropped);
        return objOsc;
    }
    LampOsc() {
        const d=this.objData;
        return LampOscFields(d.objLampOsc,d.Tip_Block,d.nStopConfig,d.objMeasurements,d.DiagIni);
    }
    ViewMeasurementStatus() {
        const d=this.objData,m=d.objMeasurements;
        if (!d.bOfflineSnapshot||!(m||d.objSensOsc||d.objLampOsc||d.objPcbTest||d.VarMDT||d.bCapturedCANRaw)) return "";
        const a=m||{};
        const strReadTimes=[
            d.bCapturedMeasurements?"AGS/EBS и лампы: отдельный снимок "+d.measurementCapturedAt:"",
            d.bCapturedCAN?"CAN/TCO: отдельный снимок "+d.canCapturedAt:"",
            d.bCapturedVDC?"VDC/EBL/UTIL: отдельный снимок "+d.vdcCapturedAt:"",
            d.bCapturedPcb?"Данные платы: "+d.pcbCapturedAt:"",
            d.bCapturedMDT?"MDT: "+d.mdtCapturedAt:"",
            d.bCapturedCANRaw?"Буферы CAN/ADC/Test: "+d.canRawCapturedAt:"",
            d.bCapturedLamp?"Флаги СКУ: "+d.lampCapturedAt+"; лампы/торможение: "+d.lampValuesCapturedAt:"",
            d.bCapturedSensors?(d.bCapturedSensorHistory?"Датчики колёс: последний отсчёт ":"Датчики колёс: отдельный снимок ")+d.sensorCapturedAt:""
        ].filter(Boolean).join("; ");
        return (strReadTimes?strReadTimes+(d.bCapturedSensorHistory?". Отсчёты датчиков в порядке чтения; другие секции не обновляются. ":". Не непрерывный опрос. "):"Офлайн-измерения из снимка. ")+
            (["Omega_X","Accel_Y"].some(k=>Object.hasOwn(a,k))?"AGS/SAS: данные; ":"AGS/SAS: нет данных; ")+
            (!d.objConfig?.CheckBox84?"CAN прицепа отключён в снимке.":Object.hasOwn(a,"Trailer_Num")||
                ["EBS25_Status5","Trailer_Speed","EBS21_Status1","TrailerPress"].some(k=>Object.hasOwn(a,k))?
                    "EBS: данные.":"EBS: нет данных.")+
            (["CAN_CCVS_Speed","CAN_TCO1_Status","CAN_PGN_Find","Engine_Torque_Nm","PGN_FF23_Ubat","PGN_FF20_Status1"]
                .some(k=>Object.hasOwn(a,k))?" CAN: данные.":" CAN: нет данных.")+
            (["Gear_Num","TCO_KoefRear","TCO_KoefFront","BrakeDemand","FrontInPress","TrainMass","Brake_Deccel1",
                "Mass_Break_Est","SAS_Zero_Angle","DSC_Flags1s","CAN_Gear_State","BellowPress","EC1_RefTorque","FrontAxle_Load","CAN_Flags7"]
                .some(k=>Object.hasOwn(a,k))?" VDC: данные.":" VDC: нет данных.")+
            (d.objSensOsc?" Датчики: "+(d.objSensOsc.arrHistory.length+1)+" отсч."+(d.nSensorDropped?" (вытеснено "+d.nSensorDropped+")":""):"")+
            (d.objLampOsc?" Лампы: снимок.":"");
    }

    // ViewVIN: offline presentation of the Delphi identity/commissioning fields.
    // Never sets Com_Connected_F, triggers authorization or calls SaveVIN.
    ViewVIN() {
        const d = this.objData;
        const objLabels = {};
        const objColors = {Label514:"clbtnface", Label520:"clbtnface"};
        if (!d.bOfflineSnapshot && !d.Com_Connected_F) return {objLabels,objColors};
        const v = d.objVehicle || {};
        const objManuf = {
            NAE:["MazIran Co (IR) Иран","MazIran "],
            XTM:["МАЗ АО (BLR)","МАЗ "], Y3M:["МАЗ АО (BLR)","МАЗ "],
            Y6D:["ЗАЗ ЗАО Украина","МАЗ ЗАЗ "],
            Y3F:["ОАО МЗКТ (BLR)","МЗКТ "], Y3K:["ОАО МЗКТ (BLR)","МЗКТ "],
            Y3J:["BKM HOLDING (BLR) ","BKM "], Y3N:["СП ЗАО МАЗ-МАН (BLR) ","МАЗ-МАН "]
        };
        const arrManuf = Object.hasOwn(objManuf,v.VIN_Manuf) ? objManuf[v.VIN_Manuf] : undefined;
        if (v.Vehicle_VIN && v.Vehicle_VIN !== "00000000000000000") {
            objLabels.Label33 = v.Vehicle_VIN;
            if (arrManuf) {
                objLabels.Label38 = arrManuf[0];
                objLabels.Label32 = arrManuf[1] + v.VIN_Model + "-" + v.VIN_Engine;
            }
            const nYear = "HJKLMNPRSTVWXY123456789ABCDEFG".indexOf(v.VIN_Year);
            if (v.VIN_Year?.length === 1 && nYear >= 0) objLabels.Label39 = String(2017+nYear);
            if (v.VIN_Model && v.Vehicle_Modification?.includes("-"))
                objLabels.Label643 = v.Vehicle_Modification;
        }
        if (v.Vehicle_VIN_Data && Number.isInteger(v.SetCod)) {
            const bDone = Boolean(v.Vehicle_VIN && v.SetCod !== 0 && v.SetCod !== 255 &&
                v.VIN_Manuf !== "000" && v.VIN_Model !== "0000" &&
                v.VIN_Year !== "0" && v.VIN_Num !== "0000000");
            objLabels.Label514 = bDone ? "Выполнен код " + String(v.SetCod).padStart(3,"0") : "Не выполнен";
            if (!bDone) objColors.Label514 = "clred";
        }
        if (Number.isInteger(d.DSC_Flags4s)) {
            const bDone = (d.DSC_Flags4s & 3) === 3;
            objLabels.Label520 = bDone ? "Выполнена" : "Не выполнена";
            if (!bDone) objColors.Label520 = "clred";
        }
        return {objLabels,objColors};
    }

    ViewConfig_Fail() {
        const d = this.objData;
        if (!d.bOfflineSnapshot) return "";
        const c = d.objConfigCheck;
        if (c?.Config_Fail == null) return "Сверка масок ABS: нет данных / неизвестный код.";
        const strResult = c.Config_Fail ? "не совпадают" : "совпадают";
        return "Сверка масок ABS: " + strResult + " с таблицей Delphi." +
            (c.nCode === 255 ? " Особый случай 255 оригинала." : "") +
            (d.bCapturedFull?" Контрольная сумма DumpMOT: "+(d.objChecksum?.strState==="match"?"совпадает":"требует проверки")+".":"");
    }

    // Separate offline identification display; do not invent Delphi label mappings.
    ViewMoto_Ident() {
        const i = this.objData.objIdentification;
        if (!this.objData.bOfflineSnapshot || !i || ![i.KeyByte1, i.KeyByte2, i.KeyByte3].every(n => Number.isInteger(n) && n >= 0 && n <= 255)) return "";
        const bMatch = KeyTest(this.objData.Tip_Block, i, this.objData.DiagIni);
        const l=this.objData.objLegacyMap;
        const hex=n=>n.toString(16).toUpperCase().padStart(4,"0");
        const strLegacy=l?`; Tip_CPU: ${l.Tip_CPU}; Program_Start: ${hex(l.Program_Start)}; DumpMOT: ${hex(l.DumpMOTStart)}–${hex(l.DumpMOTEnd-1)}; Суммы ROM/Const (считанные): ${this.objData.objFirmware.CheckSumRom}/${this.objData.objFirmware.CheckSumConst}`:"";
        return `Moto_Ident: ${[i.KeyByte1, i.KeyByte2, i.KeyByte3].map(ByteToHexStr).join(" ")}; Tip_Block: ${this.objData.Tip_Block}` +strLegacy+
            (i.bFallbackProfile ? " (подтверждённый fallback)" : "") +
            (bMatch === null ? "" : bMatch ? "; KeyTest: совпадение" : "; KeyTest: несовпадение");
    }

    // Original glyph codes: 0 unavailable, 1 active, 2 clear, 3 passive.
    ViewError() {
        const d = this.objData;
        const arr = new Uint8Array(27);
        if (!d.bOfflineSnapshot && !d.Com_Connected_F) return arr;
        if (d.bActiveOnly) {
            for (let Tag=0;Tag<27;Tag++) if (d.Active_Errors_Array?.[Tag]) arr[Tag]=1;
            return arr;
        }
        const objError = new TFormError(d);
        const arrAvailable = errorAvailability(d);
        for (let Tag = 0; Tag < 27; Tag++) {
            if (d.bCapturedFull&&d.bConfigUncertain)
                arr[Tag]=d.Active_Errors_Array[Tag]?1:objError.PasErr(Tag)?3:0;
            else if (arrAvailable[Tag]) arr[Tag] = d.Active_Errors_Array[Tag] ? 1 : objError.PasErr(Tag) ? 3 : 2;
        }
        return arr;
    }

    ByteToHexStr(Bt) {
        return ByteToHexStr(Bt);
    }
}

// ATMEL_EPROM: строки таблицы, включая заголовок в строке 0.
// constnotfound — изменяемый флаг вызывающего кода.
function DATAE(ConstName, ATMEL_EPROM, objState) {
    let nResult = 0;
    let flfound = false;
    for (let loop = 1; loop < ATMEL_EPROM.length; loop++) {
        if (ATMEL_EPROM[loop][0] !== ConstName) continue;
        const strValue = String(ATMEL_EPROM[loop][1]).trim();
        if (!/^[+-]?\d+$/.test(strValue)) throw new RangeError("DATAE: Integer");
        nResult = Number(strValue);
        if (nResult < -2147483648 || nResult > 2147483647) {
            throw new RangeError("DATAE: Integer");
        }
        flfound = true;
    }
    if (!flfound) objState.constnotfound = true;
    return nResult;
}

// Simulator-only session; T1 and T2 retain the original thread names.
function createDiagnosticSession(objSnapshot, fnIni, fnView, fnError, fnPage = () => 1, fnCommand = createDiagnosticSimulator(objSnapshot)) {
    const FormISO = new TFormISO(fnCommand);
    const T2 = new ScreenRefreshThread(fnView, 100, objError => { T1.Terminate(); fnError(objError); });
    const fnActive = () => diagnosticPageMode(fnPage(),Boolean(objSnapshot.CANRawRead||objSnapshot.MDTRead||objSnapshot.PcbRead||objSnapshot.LampRead||objSnapshot.SensorRead||objSnapshot.VDCRead||objSnapshot.CANRead||objSnapshot.MeasurementRead||objSnapshot.objMeasurements||objSnapshot.objSensOsc||objSnapshot.objLampOsc),hasConfigOscReply(objSnapshot.VDCRead||objSnapshot.objMeasurements)) !== "idle";
    const T1 = new ComThread(
        () => fnActive()
            ? acquireDiagnosticSnapshot(FormISO, objSnapshot, fnIni()) : null,
        objData => { if (objData !== null && fnActive()) T2.Publish(objData); },
        objError => { T2.Terminate(); fnError(objError); }
    );
    return {
        T1, T2, FormISO,
        PageControl1Change() {
            T1.Invalidate();
            T2.Invalidate();
        },
        Start() {
            if (!T1.Start()) return false;
            T2.Start();
            return true;
        },
        Terminate() {
            T1.Terminate();
            T2.Terminate();
        }
    };
}

// Only implemented read-only modes are enabled. No hardware commands for other pages.
function hasConfigOscReply(objRaw) {
    return Boolean(objRaw&&["VDCTestVAR1","Test_VAR6","Test_VAR7"].some(k=>Object.hasOwn(objRaw,k)));
}

function diagnosticPageMode(nPage,bMeasurements=false,bConfigMeasurements=false) {
    if (!Number.isInteger(nPage) || nPage < 0 || nPage > 8) throw new RangeError("PageIndex");
    return nPage === 0 || nPage === 1 ? "diagnostic" : nPage===4&&bMeasurements?"measurements":nPage===7&&bConfigMeasurements?"config-measurements":"idle";
}
