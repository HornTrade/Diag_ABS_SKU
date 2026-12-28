"use strict";

// Passive page-dependent polling. Only previously validated read plans are
// reused; no test, actuator, CAN transmission or configuration commands.
// Main page names and PageControl3/5 child names come from the Delphi DFM.
function diagnosticPagePollMode(strPage,strSubPage="") {
    if(strPage==="DataSheet")return "info";
    if(strPage==="ErrorSheet"||strPage==="FormError")return "errors";
    if(strPage==="TabSheet4"){
        if(strSubPage==="TabSheet5")return "lamps";
        if(strSubPage==="TabSheet6")return "sensors";
        if(["TabSheet7","TabSheet11"].includes(strSubPage))return "can";
        if(strSubPage==="PropKl")return "measurements";
        if(["TabSheet16","TabSheet17","TabSheet23"].includes(strSubPage))return "vdc";
    }
    if(strPage==="TabSheet8"&&strSubPage==="TabSheet30")return "vdc";
    return "idle";
}
const objPagePollNames=Object.freeze({
    idle:"ожидание вкладки / поддержание связи",info:"Данные ABS / ошибки и лампы",
    errors:"Активные ошибки",lamps:"Лампы и флаги СКУ",sensors:"Датчики колёс",
    can:"CAN / TCO / Body Controller",measurements:"AGS / EBS",vdc:"VDC / EBL / UTIL"
});

// A held value from another page is not a new sample of this page.
function pagePollCaptureAt(d,strMode) {
    if(!d)return null;
    const objTimes={info:[d.activeErrorsCapturedAt??d.capturedAt,d.LampRead?.capturedAt],
        errors:[d.activeErrorsCapturedAt??d.capturedAt],lamps:[d.LampRead?.capturedAt],
        sensors:[d.SensorRead?.capturedAt],can:[d.CANRead?.capturedAt],
        measurements:[d.MeasurementRead?.capturedAt],vdc:[d.VDCRead?.capturedAt]};
    const a=(objTimes[strMode]??[]).filter(t=>typeof t==="string"&&Number.isFinite(Date.parse(t)));
    return a.length?a.reduce((x,y)=>Date.parse(y)>Date.parse(x)?y:x):null;
}

async function readPageDiagnosticCapture(objISO,d,strMode,fnContinue=()=>true,fnSkip=()=>{}) {
    if(!isFullDiagnosticSnapshot(d)||!Object.hasOwn(objPagePollNames,strMode))
        throw new RangeError("Циклический опрос: профиль или режим");
    const check=()=>{if(!fnContinue())throw new Error("Циклический опрос отменён");};
    const objGroups={
        lamps:[ECULampReadPlan,readECULampCapture],
        sensors:[ECUSensorReadPlan,readECUSensorStreamCapture],
        can:[ECUCANReadPlan,readECUCANCapture],
        measurements:[ECUMeasurementReadPlan,readECUMeasurementCapture],
        vdc:[ECUVDCReadPlan,readECUVDCCapture]
    };
    const arrModes=strMode==="info"?["errors","lamps"]:strMode==="idle"?[]:[strMode];
    let objResult=d;
    // Check each selected plan before transmitting a frame for it.
    for(const strGroup of arrModes){
        check();
        if(strGroup==="errors"){
            const x=await readActiveDiagnosticCapture(objISO,d.objIdentification,fnContinue);
            // Retain the time of the original configuration/EEPROM capture.
            // Only the current active-error replies have a new timestamp.
            objResult={...objResult,ReadAllError:x.ReadAllError,ReadAddError:x.ReadAddError,
                activeErrorsCapturedAt:x.capturedAt};
            continue;
        }
        const [fnPlan,fnRead]=objGroups[strGroup];
        try{fnPlan(objResult);}
        catch(err){
            if(!(err instanceof RangeError))throw err;
            fnSkip(objPagePollNames[strGroup]+": "+err.message);
            continue;
        }
        let objBase=objResult;
        if(strGroup==="sensors"&&objBase.SensorHistory===undefined){
            // A startup single shot is not a frame of the new recording.
            objBase={...objBase};delete objBase.SensorRead;
        }
        objResult=await fnRead(objISO,objBase,fnContinue);
        check();
    }
    check();
    return objResult===d?null:objResult;
}
