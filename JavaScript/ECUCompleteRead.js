"use strict";

// Orchestration of the previously implemented passive reads. No new protocol
// command, address formula or snapshot version; each section keeps its own time.
function completeDiagnosticReadCount(nTip) {
    if(!supportsFullDiagnostic(nTip))throw new RangeError("Расширенный снимок: профиль");
    return identificationReadCount(nTip)+nMeasurementReadCount+nCANReadCount+nVDCReadCount+
        (nTip===6?6:Object.keys(objFixedSensorAddresses).length)+nLampReadCount+
        pcbReadCount(nTip)+mdtReadCount(nTip)+(nTip===6?nCANRawReadCount:0)+firmwareReadCount(nTip);
}

// Preflight against the complete, newly acquired base. Planned windows are
// passed explicitly, not represented by fabricated raw responses.
function ECUCompleteReadPlan(d) {
    if(!isFullDiagnosticSnapshot(d))throw new RangeError("Расширенный снимок: требуется полный снимок");
    const objPlans={},arrGroups=[];
    const add=(strSection,strTitle,strPlan,fnPlan,fnRead)=>{
        const plan=fnPlan();
        objPlans[strPlan]=plan;
        arrGroups.push({strSection,strTitle,plan,fnRead});
    };
    add("IdentityRead","Данные ЭБУ","arrIdentityPlan",()=>ECUIdentityReadPlan(d),readECUIdentityCapture);
    add("MeasurementRead","AGS/EBS","arrMeasurementPlan",()=>ECUMeasurementReadPlan(d,objPlans.arrIdentityPlan),readECUMeasurementCapture);
    add("CANRead","CAN / TCO","arrCANPlan",()=>ECUCANReadPlan(d,objPlans.arrMeasurementPlan,objPlans.arrIdentityPlan),readECUCANCapture);
    add("VDCRead","VDC / EBL / UTIL","arrVDCPlan",()=>ECUVDCReadPlan(d,objPlans),readECUVDCCapture);
    add("SensorRead","Датчики колёс","arrSensorPlan",()=>ECUSensorReadPlan(d,objPlans),readECUSensorCapture);
    add("LampRead","Лампы и флаги СКУ","arrLampPlan",()=>ECULampReadPlan(d,objPlans),readECULampCapture);
    add("PcbRead","Данные платы","arrPcbPlan",()=>ECUPcbReadPlan(d,objPlans),readECUPcbCapture);
    add("MDTRead","Данные MDT","arrMDTPlan",()=>ECUMDTReadPlan(d,objPlans),readECUMDTCapture);
    if(d.Tip_Block===6)add("CANRawRead","Буферы CAN/ADC/Test","arrCANRawPlan",()=>ECUCANRawReadPlan(d,objPlans),readECUCANRawCapture);
    add("FirmwareRead","CRC/PA","arrFirmwarePlan",()=>ECUFirmwareReadPlan(d,objPlans),readECUFirmwareCapture);
    if(arrGroups.reduce((n,g)=>n+g.plan.length,0)!==completeDiagnosticReadCount(d.Tip_Block))
        throw new Error("Расширенный снимок: несогласованный план чтения");
    return arrGroups;
}

async function readCompleteDiagnosticCapture(objISO,objIdent,fnContinue=()=>true,fnProgress=()=>{}) {
    const nExtra=completeDiagnosticReadCount(objIdent?.Tip_Block);
    const check=()=>{if(!fnContinue())throw new Error("Расширенный снимок отменён");};
    let nBaseTotal=0;
    let d=await readFullDiagnosticCapture(objISO,objIdent,fnContinue,(done,total)=>{
        if(total)nBaseTotal=total;
        fnProgress(done,total?total+nExtra:0,"Полный снимок");
    });
    check();
    const nTotal=nBaseTotal+nExtra;
    let nDone=nBaseTotal;
    fnProgress(nDone,nTotal,"Проверка плана RAM");
    check();
    const arrGroups=ECUCompleteReadPlan(d);
    for(const g of arrGroups){
        check();
        fnProgress(nDone,nTotal,g.strTitle);
        check();
        d=await g.fnRead(objISO,d,fnContinue,(done,total)=>{
            if(total!==g.plan.length)throw new Error("Расширенный снимок: изменился план "+g.strSection);
            fnProgress(nDone+done,nTotal,g.strTitle);
        });
        check();
        nDone+=g.plan.length;
    }
    // One immutable result to the caller; a failure above never yields a
    // partially enhanced base. Acquisition times are sequential, not simultaneous.
    if(nDone!==nTotal)throw new Error("Расширенный снимок: неполный результат");
    return d;
}


// Delphi BtnStartClick first performs DefConfigLoad/DumpATLoad. Start with
// the same checked full base, then take one passive sample of the ordinary
// information and measurement tabs. Keep a valid base available while
// reading; unsupported address plans are skipped, never guessed.
// This is not Delphi's continuous, page-dependent hardware polling.
async function readStartupDiagnosticCapture(objISO,objIdent,fnContinue=()=>true,fnProgress=()=>{},fnStage=()=>{},fnSkip=()=>{}) {
    const tip=objIdent?.Tip_Block;
    if(!supportsFullDiagnostic(tip))throw new RangeError("Старт: профиль не поддерживается");
    const arrGroups=[
        ["Данные ЭБУ",identificationReadCount(tip),ECUIdentityReadPlan,readECUIdentityCapture],
        ["AGS/EBS",nMeasurementReadCount,ECUMeasurementReadPlan,readECUMeasurementCapture],
        ["CAN / TCO",nCANReadCount,ECUCANReadPlan,readECUCANCapture],
        ["VDC / EBL / UTIL",nVDCReadCount,ECUVDCReadPlan,readECUVDCCapture],
        ["Датчики колёс",tip===6?6:Object.keys(objFixedSensorAddresses).length,ECUSensorReadPlan,readECUSensorCapture],
        ["Лампы и флаги СКУ",nLampReadCount,ECULampReadPlan,readECULampCapture]
    ];
    const nExtra=arrGroups.reduce((n,g)=>n+g[1],0);
    let nBaseTotal=0;
    const check=()=>{if(!fnContinue())throw new Error("Начальное чтение отменено");};
    let d=await readFullDiagnosticCapture(objISO,objIdent,fnContinue,(done,total)=>{
        if(total)nBaseTotal=total;
        fnProgress(done,total?total+nExtra:0,"DefConfigLoad / EEPROM");
    });
    check();
    let nDone=nBaseTotal,nTotal=nBaseTotal+nExtra;
    if(!nBaseTotal)throw new Error("Старт: неполный базовый снимок");
    fnStage(d);
    for(const [title,count,fnPlan,fnRead] of arrGroups){
        check();
        let plan;
        try{plan=fnPlan(d);}
        catch(err){
            if(!(err instanceof RangeError))throw err;
            // Only a preflight failure may be skipped. No frame has been sent.
            nTotal-=count;fnSkip(title,err.message);fnProgress(nDone,nTotal,title+" — недоступно");
            continue;
        }
        if(plan.length!==count)throw new Error("Старт: изменился план "+title);
        fnProgress(nDone,nTotal,title);
        check();
        d=await fnRead(objISO,d,fnContinue,(done,total)=>{
            if(total!==count)throw new Error("Старт: изменился план "+title);
            fnProgress(nDone+done,nTotal,title);
        });
        check();
        nDone+=count;fnStage(d);
    }
    if(nDone!==nTotal)throw new Error("Старт: неполный результат");
    fnProgress(nDone,nTotal,"Начальное чтение завершено");
    return d;
}
