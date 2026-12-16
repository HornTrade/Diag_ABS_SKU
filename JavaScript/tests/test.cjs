// Автономные тесты: node tests/test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ctx = vm.createContext({TextDecoder});
for (const strFile of ['Delphi.js', 'Trash_Unit.js', 'Link_Unit.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', strFile), 'utf8'), ctx);
}
for (let nByte = 0; nByte < 256; nByte++) {
    const strHex = nByte.toString(16).toUpperCase().padStart(2, '0');
    assert.equal(vm.runInContext(`ByteToHexStr(${nByte})`, ctx), strHex);
}
for (const strChar of '0123456789ABCDEFabcdef') {
    assert.equal(vm.runInContext(`HexToByte('${strChar}')`, ctx), parseInt(strChar, 16));
}
assert.throws(() => vm.runInContext('HexToByte("GG")', ctx), /HEX/);
assert.equal(vm.runInContext('Com_InitBlock()', ctx), false);
assert.equal(vm.runInContext('Com_Link_Command(0, [], [])', ctx), false);
for (const strFunction of ['LinkRead', 'LinkWrite']) {
    assert.equal(vm.runInContext(`(() => { const Bytes = {value: 9}; const Buffer = [42]; return ${strFunction}(0, Buffer, 1, Bytes) === false && Bytes.value === 0 && Buffer[0] === 42; })()`, ctx), true);
}
console.log('All tests passed');

for (const strFile of ['Queue.js', 'Poly_Unit.js', 'RoadTest.js', 'CAN.js', 'dump.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', strFile), 'utf8'), ctx);
}
vm.runInContext(`
    const objQueue = new TQueue();
    const fnA = () => 1, fnB = () => 2;
    objQueue.Push(fnA);
    objQueue.FirstProc(fnB);
    if (objQueue.Pop() !== fnB || objQueue.Pop() !== fnA || objQueue.Pop() !== null) throw Error('FIFO');
    for (let i = 0; i < 101; i++) if (!objQueue.Push(fnA)) throw Error('Push');
    if (objQueue.Push(fnA) || objQueue.QPointer !== 101) throw Error('limit');
    objQueue.Destroy();
    if (objQueue.QPointer !== 0) throw Error('Destroy');
    for (let i = 0; i < 6; i++) {
        if (MuSl(0, Doroga(i)) !== 0) throw Error('MuSl');
    }
    if (addP(2, 0, 8) !== 2 || subP(2, 0) !== 2) throw Error('pressure');
    for (const nSize of [12, 16, 20, 24]) {
        const Osc = Uint8Array.from({length:nSize}, (_, i) => i);
        const buf = encodeRoad([{TimerSynch:-123, Osc}], nSize);
        const [objFrame] = decodeRoad(buf, nSize);
        if (buf.length !== nSize + 4 || objFrame.TimerSynch !== -123 || objFrame.Osc.some((v,i) => v !== Osc[i])) throw Error('RoadTest');
    }
    const arrCells = ViewDump(Uint8Array.from([0, 255]));
    if (arrCells[1].join(',') !== ' 000,0,255') throw Error('ViewDump');
`, ctx);
console.log('Queue, Poly_Unit, RoadTest and dump tests passed');

vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'mainABSdiag.js'), 'utf8'), ctx);
vm.runInContext(`
    if (Copy('abc', 2, 2) !== 'bc' || Pos('b', 'abc') !== 2 || mod(-5, 3) !== -2) throw Error('Delphi helpers');
    if (new TForm1().ByteToHexStr(255) !== 'FF') throw Error('TForm1');
    for (const nOsc of [12, 16, 20, 24]) {
        OpenRoadFile('test.bin', nOsc, () => 112.5);
        RefreshOutFile(Uint8Array.from({length:257}, (_, i) => i), 100);
        const objFile = CloseRoadFile();
        const [objFrame] = decodeRoad(objFile.bufData);
        if (objFile.bufData.length !== 28 || objFrame.TimerSynch !== 12 || objFrame.Osc[nOsc-1] !== nOsc+2) throw Error('record');
        if (objFrame.Osc.slice(nOsc).some(Boolean)) throw Error('padding');
    }
    const objEditor = new TDumpEditor([1, 2]);
    objEditor.GdumpSetEditText(null, 2, 1, '255');
    objEditor.GdumpSetEditText(null, 1, 1, '1');
    if (objEditor.collectPendingChanges().length !== 2 || objEditor.ViewDump()[1][2] !== '255') throw Error('editor');
`, ctx);
assert.throws(() => vm.runInContext("new TDumpEditor([1]).GdumpSetEditText(null, 1, 1, '256')", ctx), /Byte/);
console.log('0.1.9 tests passed');

for (const strFile of ['EventRegistry.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', strFile), 'utf8'), ctx);
}
vm.runInContext(`
    for (const [B, strExpected] of [[-1,"0"],[0,"0"],[102,"Err"],[130,"Not"],[255,"255"]]) {
        if (CAN_SAE(B) !== strExpected) throw Error("CAN_SAE");
    }
    const objA = createModelState(), objB = createModelState();
    objA.Ph[0] = 3;
    if (objB.Ph[0] !== 0 || objA.Ph.length !== 4) throw Error("Model state");
    let nCalls = 0;
    EventRegistry.register("Form1", "TestClick", (Sender, objEvent) => {
        if (Sender !== 1 || objEvent !== 2) throw Error("arguments");
        nCalls++;
    });
    if (!EventRegistry.dispatch("Form1", "TestClick", 1, 2)) throw Error("dispatch");
    if (EventRegistry.dispatch("Form2", "TestClick", 1, 2) || nCalls !== 1) throw Error("scope");
` , ctx);
console.log('0.1.11 tests passed');

vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'Ini.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'UnitPath.js'), 'utf8'), ctx);
vm.runInContext(`
    const objPathTest = new TFormPath(parseIni(''), 'default');
    if (objPathTest.FormShow() !== 'default') throw Error('default path');
    objPathTest.btnOkClick('reports');
    if (objPathTest.FormShow() !== 'reports') throw Error('saved path');
`, ctx);
console.log('0.1.12 path tests passed');
vm.runInContext(`
    const objIni13 = parseIni('[Path]\\nDirPath=reports\\nN=42\\nF=1,25\\nBad=12x');
    if (objIni13.ReadInteger('PATH','n') !== 42 || objIni13.ReadFloat('path','f') !== 1.25) throw Error('INI numeric');
    if (objIni13.ReadInteger('path','bad',7) !== 7) throw Error('INI default');
    objIni13.WriteString('Path','DirPath','new');
    if (parseIni(objIni13.exportText()).ReadString('path','dirpath') !== 'new') throw Error('INI roundtrip');
    const objCar13 = readCarParameters(parseIni('[Автомобиль]\\nМасса автомобиля,кг=1234'));
    if (objCar13.Ma !== 1234 || objCar13.L !== 0) throw Error('car parameters');
`, ctx);
console.log('0.1.13 INI and car parameters tests passed');
vm.runInContext(`
    const objIni14 = parseIni('[Путь]\\nИмя=Отчёты');
    if (decodeIni(encodeIni(objIni14)).ReadString('Путь','Имя') !== 'Отчёты') throw Error('CP1251');
    const objFlag14 = {constnotfound:false};
    const arrCells14 = [['',''],['X','12'],['X','34']];
    if (DATAE('X',arrCells14,objFlag14) !== 34 || objFlag14.constnotfound) throw Error('DATAE last');
    if (DATAE('Y',arrCells14,objFlag14) !== 0 || !objFlag14.constnotfound) throw Error('DATAE missing');
    const objCar14 = {ReadFloat(s,k,d) { return ({
        'Масса автомобиля,кг':1000, 'Колесная база автомобиля,м':4,
        'Х-координата центра тяжести относительно оси передних колес,м':1,
        'Высота центра тяжести,м':1, 'Динамический радиус колеса,м':0.5,
        'Момент инерции переднего колеса,кг·м·м':1,
        'Момент инерции заднего колеса,кг·м·м':1,
        'Масса задней оси в тяжелой точке':1000,
        'Масса задней оси в легкой точке,кг':500,
        'Передаточный коэффициент в тяжелой точке':2,
        'Передаточный коэффициент в легкой точке':1
    })[k] ?? d; }};
    const objModel14 = initializePolygon(objCar14,36,0,5,0,0,0);
    if (objModel14.V0 !== 10 || objModel14.b !== 3 || Math.abs(objModel14.KG0F-1226.25)>0.01 || Math.abs(objModel14.KG0R-3678.75)>0.01 || objModel14.KG1R !== -objModel14.KG1F) throw Error('StartPolygon');
`, ctx);
assert.throws(() => vm.runInContext("encodeIni(parseIni('x=😀'))",ctx), /Windows-1251/);
assert.throws(() => vm.runInContext("initializePolygon(parseIni(''),36,0,5,0,0,0)",ctx), /StartPolygon/);
console.log('0.1.14 tests passed');
vm.runInContext(`
    const objPhase15 = startPolygonPhases(initializePolygon(objCar14,36,0,5,0,0,0),true);
    for(let n=0;n<480;n++) PolygonAcceleration(objPhase15,()=>123);
    if(objPhase15.PolyPhase!==1 || objPhase15.Ncikl!==480) throw Error('acceleration');
    PolygonAcceleration(objPhase15,()=>123);
    if(objPhase15.Vi!==10 || objPhase15.W1!==2304) throw Error('speed');
    for(let n=481;n<700;n++) PolygonAcceleration(objPhase15,()=>123);
    if(objPhase15.PolyPhase!==2 || objPhase15.StartF!==123 || objPhase15.i!==-1) throw Error('braking transition');
    PolygonBreak(objPhase15,()=>0);
    if(objPhase15.PolyPhase!==3) throw Error('stop transition');
    for(let n=0;n<50;n++) PolygonStop(objPhase15,()=>0);
    if(objPhase15.PolyPhase!==4 || objPhase15.PolyProgress) throw Error('finish');
    startPolygonPhases(objPhase15,false);
    PolygonAcceleration(objPhase15,()=>456);
    if(objPhase15.PolyPhase!==2 || objPhase15.W1!==0) throw Error('slip');
    objPhase15.Vi=0.12; objPhase15.Ph.fill(5); objPhase15.Poly_Abort_F=true;
    PolygonAbort(objPhase15,()=>0);
    if(objPhase15.PolyPhase!==0 || objPhase15.Ph.some(Boolean) || objPhase15.Poly_Abort_F) throw Error('abort');
`,ctx);
console.log('0.1.15 phase tests passed');
vm.runInContext(`
    const obj16 = initializePolygon(objCar14,36,0,5,0,0,0);
    Object.assign(obj16,{i:25,Ja:0,Vi:10,dM_F0:100,dM_F1:100,dM_R0:100,dM_R1:100,kPMF_L:100,kPMF_R:100,kPMR:100,Tstart2:30});
    obj16.Wkh.fill(20);
    const air16=prepareBrakeCycle(obj16);
    if(obj16.Preciv0!==2.5 || obj16.Gh[0]!==obj16.KG0F || obj16.Wki[0]!==20) throw Error('prepare');
    obj16.Ph.fill(1);
    updateBrakeWheel(obj16,0,3,true,air16);
    if(!(obj16.Ph[0]<1)) throw Error('release');
    updateBrakeWheel(obj16,1,4,true,air16);
    if(obj16.Ph[1]!==1) throw Error('hold');
    updateBrakeWheel(obj16,2,0,true,air16);
    if(obj16.Ph[2]!==0) throw Error('rear delay');
    updateBrakeWheel(obj16,0,0,true,air16);
    if(!(air16.dPV0>0)) throw Error('fill');
    updateWheelDynamics(obj16,0);
    if(!(obj16.Sh[0]>0 && obj16.Mdi[0]>0)) throw Error('slip');
    obj16.Mti[1]=0; obj16.Sh[1]=0; updateWheelDynamics(obj16,1);
    if(obj16.Wkh[1]!==20) throw Error('free wheel');
`,ctx);
console.log('0.1.16 brake blocks passed');

// Проверка совместной загрузки классических скриптов в порядке index.html.
const objBrowserContext = vm.createContext({TextDecoder, ResizeObserver: class {}});
const strHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
for (const objMatch of strHtml.matchAll(/<script\s+src="([^"]+)"[^>]*>/g)) {
    const strFile = objMatch[1];
    if (strFile === 'app.js') continue; // Запуск DOM требует браузера.
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', strFile), 'utf8'), objBrowserContext, {filename: strFile});
}
assert.equal(vm.runInContext('CAN_SAE(102)', objBrowserContext), 'Err');
console.log('Classic script loading passed');

vm.runInContext(`
    const obj18 = initializePolygon(objCar14,36,0,5,0,0,0);
    Object.assign(obj18,{ABS_Poly:true,PolyPhase:2,i:-1,Vi:10,StartF:100});
    const inputs18 = {MKL:0,bCheckBox48:true,fGrade:0,nWheelCorrection:0,OSS1:1};
    if(Model(0,obj18,inputs18,()=>105)!==11 || obj18.i!==0 || Math.abs(obj18.Vi-10-dt)>1e-9) throw Error('first cycle');
    if(obj18.SumI!==100 || obj18.SumJ!==100 || obj18.qt.OSS1!==1 || obj18.TimeF!==5) throw Error('outputs');
    const qt18=obj18.qt;
    obj18.QueryStop=true;
    if(Model(0,obj18,inputs18,()=>110)!==0 || !Number.isFinite(obj18.Re) || obj18.qt===qt18) throw Error('stop');
    obj18.i=5999;
    if(Model(0,obj18,inputs18,()=>115)!==0 || !obj18.Poly_Abort_F) throw Error('limit');
    obj18.ABS_Poly=false;
    try { Model(0,obj18,inputs18); throw Error('missing rejection'); } catch(e) { if(!e.message.includes('ASR inputs')) throw e; }
`,ctx);
console.log('0.1.18 connected ABS cycle passed');

vm.runInContext(`
    const obj19 = startPolygonPhases(initializePolygon(objCar14,36,0,5,2,0,0),false);
    PolygonAcceleration(obj19,()=>0);
    const inputs19 = {MKL:0,bCheckBox48:true,fGrade:0,nWheelCorrection:3,OSS1:20,OSS2:130};
    if(Model(0,obj19,inputs19,()=>5)!==10 || obj19.Mdl!==200 || obj19.W1!==0 || obj19.qt.M2!==2) throw Error('ASR initial');
    obj19.i=19;
    Model(0,obj19,inputs19,()=>10);
    if(obj19.Mdl!==10 || Math.abs(obj19.Mpo[2]+obj19.Mpo[3]-10)>1e-8) throw Error('ASR torque');
    obj19.QueryStop=true;
    if(Model(0,obj19,inputs19,()=>15)!==0) throw Error('ASR stop');
    const objFull19 = startPolygonPhases(initializePolygon(objCar14,36,0,5,0,0,0),true);
    Object.assign(objFull19,{dM_F0:100,dM_F1:100,dM_R0:100,dM_R1:100,kPMF_L:300,kPMF_R:300,kPMR:300});
    for(let n=0;n<700;n++) PolygonAcceleration(objFull19,()=>0);
    let nResult19=1;
    for(let n=0;n<6000 && nResult19!==0;n++) {
        nResult19=Model(0,objFull19,inputs19,()=>n*5);
        if(!Number.isFinite(objFull19.Vi)) throw Error('nonfinite speed');
    }
    if(nResult19!==0 || objFull19.Poly_Abort_F || objFull19.Vi>objFull19.Vend) throw Error('full braking');
`,ctx);
console.log('0.1.19 ASR and full ABS braking passed');

vm.runInContext(`
    const objStep19 = initializePolygon(objCar14,36,0,5,0,0,0);
    Object.assign(objStep19,{ABS_Poly:true,PolyPhase:2,i:-1,Vi:10,StartF:0,dt:0.01,cikl:20});
    Model(0,objStep19,inputs18,()=>10);
    if(Math.abs(objStep19.Vi-10.01)>1e-9 || objStep19.SumI!==20) throw Error('state step');
    objStep19.cikl=0;
    try { Model(0,objStep19,inputs18); throw Error('missing step rejection'); } catch(e) { if(!e.message.includes('Model step')) throw e; }
    const objRunASR19 = startPolygonPhases(initializePolygon(objCar14,36,0,5,2,0,0),false);
    PolygonAcceleration(objRunASR19,()=>0);
    let nASR19=1;
    for(let n=0;n<6000 && nASR19!==0;n++) {
        nASR19=Model(0,objRunASR19,{...inputs19,OSS1:0,OSS2:225},()=>n*5);
        if(!Number.isFinite(objRunASR19.Vi)) throw Error('ASR nonfinite');
    }
    if(nASR19!==0 || objRunASR19.Poly_Abort_F || objRunASR19.Vi<=objRunASR19.V0) throw Error('ASR full run: '+objRunASR19.Vi);
`,ctx);
console.log('0.1.19 state step and full ASR run passed');

vm.runInContext(`
    const arrChart20 = ChartRedraw({i:2,mas_gt:[{i:0,V:36,P0:1},, {i:0.01,V:35,P0:NaN}]});
    if(arrChart20.length!==24 || arrChart20[0].name!=="Series0" || arrChart20[23].name!=="Series29") throw Error('series mapping');
    if(arrChart20[0].points.length!==2 || arrChart20[0].points[1].y!==35 || arrChart20[5].points[1].y!==null) throw Error('chart points');
    if(ChartRedraw(objFull19)[0].points.length===0) throw Error('full model chart');
`,ctx);
console.log('0.1.20 chart preparation passed');

vm.runInContext(`
    const arrStatus21 = PolySBRedraw({It:200,dt:0.005,SumVMed:12.5,SumJ:-10,SumI:2,Re:80,Preciv0st:8,Preciv1st:8,Preciv0:7,Preciv1:6});
    if(arrStatus21.join('|') !== 't: 1.000 с|S: 12.500 м|Z: 5.000 м/с2|Rµ_max: 80.0%|dP: 3.000 атм.') throw Error('status panels');
    if(!PolySBRedraw({SumI:0})[2].includes('—')) throw Error('missing average');
`,ctx);
console.log('0.1.21 status panels passed');

// Friendly component names must be unique within each Delphi form.
const objNameContext = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'Forms.js'), 'utf8'), objNameContext);
const objForms = vm.runInContext('forms', objNameContext);
let nRenamed = 0;
for (const objForm of Object.values(objForms)) {
    const setNames = new Set();
    const setLegacyNames = new Set();
    function visit(objComponent) {
        const strName = objComponent.name.toLowerCase();
        assert(!setNames.has(strName), objForm.name + ': ' + strName);
        setNames.add(strName);
        if (objComponent.legacyName) {
            assert.notEqual(objComponent.name, objComponent.legacyName);
            assert(!setLegacyNames.has(objComponent.legacyName));
            setLegacyNames.add(objComponent.legacyName);
            nRenamed++;
        }
        objComponent.children.forEach(visit);
    }
    visit(objForm);
}
assert.equal(nRenamed, 2782);
const objPolygon = objForms.Form1.children.find(c => c.name === 'pgcDiagnostics').children.find(c => c.name === 'tabPolygon');
const arrPolygonNames = ['edtInitialSpeed', 'edtReceiverPressure', 'edtAdditionalMass', 'edtRoadGrade', 'edtEngineTorqueWheelCorrection', 'cmbLeftRoadSurface', 'cmbRightRoadSurface', 'cmbVehicleFile', 'chkPressureControl'];
function findComponent(objComponent, strName) {
    return objComponent.name === strName || objComponent.children.some(c => findComponent(c, strName));
}
for (const strName of arrPolygonNames) assert(findComponent(objPolygon, strName), strName);
console.log('0.1.22 friendly component names passed');

// Check tab references and legacy event aliases after renaming.
for (const objForm of Object.values(objForms)) {
    function checkTabs(n) {
        if (n.type === 'TPageControl' && n.props.ActivePage) {
            assert(n.children.some(c => c.name === n.props.ActivePage), n.name + ': ' + n.props.ActivePage);
        }
        n.children.forEach(checkTabs);
    }
    checkTabs(objForm);
}
const objEventContext = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'EventRegistry.js'), 'utf8'), objEventContext);
const arrEventRows = fs.readFileSync(path.join(__dirname, '..', 'EVENT_NAMES.csv'), 'utf8').trim().split(/\r?\n/).slice(1);
for (const strRow of arrEventRows) {
    const [strForm, strOld, strNew] = strRow.split(';');
    vm.runInContext(`EventRegistry.register(${JSON.stringify(strForm)}, ${JSON.stringify(strOld)}, () => {});`, objEventContext);
    assert(vm.runInContext(`EventRegistry.dispatch(${JSON.stringify(strForm)}, ${JSON.stringify(strNew)})`, objEventContext));
}
console.log('0.1.23 tab references and event aliases passed');

for (const strName of ['btnStartPolygon', 'chtPolygon', 'stbPolygonResults']) assert(findComponent(objPolygon, strName), strName);
assert(Object.values(objForms).some(f => findComponent(f, 'grdMemoryDump')));
console.log('0.1.24 semantic names passed');

// Functional names reviewed in 0.1.25.
for (const strName of ["grpSensors", "grpModulators", "grpActiveFaults", "lblFrontRightModulator", "lblFrontLeftWheelSensor", "lblFrontRightWheelSensor", "lblRearRightWheelSensor", "lblRearLeftWheelSensor", "lblFrontLeftModulator", "lblRearRightModulator", "lblRearLeftModulator", "lblThirdAxleLeftWheelSensor", "lblThirdAxleRightWheelSensor", "lblThirdAxleLeftModulator", "lblThirdAxleRightModulator", "lblSteeringAngleSensorSAS", "lblAccelerationSensorAGS", "lblPressureSensors", "lblTrailerModulator", "grpFaultLegend", "grpSpeed", "chkCircuit2Fault", "chkCircuit1Fault", "chkCriticalEDCFault", "chkNonCriticalEDCFault", "grpSteeringAngleSensor", "edtSteeringAngleDeg", "grpAccelerationSensorAndGyroscope", "grpAcceleration", "edtAccelerationX", "edtAccelerationY", "edtAccelerationZ", "edtTCORearSpeedFactor", "edtTCOFrontSpeedFactor", "btnWriteEEPROM", "grpEngineBrake", "grpCANChannel", "edtCANASRGainPercent", "edtCANEngineBrakeGain", "rgModulatorConfiguration", "chkSkipConfigurationWrite", "chkProgramAreaOnly"]) assert(findComponent(objForms.Form1, strName), strName);
console.log("0.1.25 functional names passed");

// 0.1.26: reviewed component names and unchanged legacy identifiers.
for (const [strForm, strName] of [["ChoicePort", "rdoBaud38400"], ["ChoicePort", "rdoBaud57600"], ["ChoicePort", "rdoBaud100000"], ["ChoicePort", "rdoBaud115200"], ["ChoicePort", "rdoUSBTestBench"], ["Form1", "lblTestDuration"], ["Form1", "lblTimeMarkers"], ["Form1", "edtTimeMarkers"], ["Form1", "grpRoadTrace"], ["Form1", "lblRoadCursorTime"], ["Form1", "scrRoadTracePosition"], ["Form1", "chkRoadChannel1"], ["Form1", "chkRoadChannel2"], ["Form1", "chkRoadChannel3"], ["Form1", "chkRoadChannel6"], ["Form1", "chkRoadChannel5"], ["Form1", "chkRoadChannel4"], ["Form1", "chkRoadChannel9"], ["Form1", "chkRoadChannel8"], ["Form1", "chkRoadChannel7"], ["Form1", "chkRoadChannel12"], ["Form1", "chkRoadChannel11"], ["Form1", "chkRoadChannel10"], ["Form1", "chkRoadChannel13"], ["Form1", "chkRoadChannel14"], ["Form1", "chkRoadChannel15"], ["Form1", "chkRoadChannel16"], ["Form1", "chkRoadChannel17"], ["Form1", "chkRoadChannel18"], ["Form1", "chkRoadChannel19"], ["Form1", "chkRoadChannel20"], ["Form1", "chkRoadChannel21"], ["Form1", "chkRoadChannel22"], ["Form1", "chkRoadChannel23"], ["Form1", "chkRoadChannel24"], ["Form1", "lblRoadFileName"], ["Form1", "lblRoadFileType"], ["Form1", "chkScopeChannel1"], ["Form1", "chkScopeChannel2"], ["Form1", "chkScopeChannel3"], ["Form1", "chkScopeChannel4"], ["Form1", "chkScopeChannel5"], ["Form1", "chkScopeChannel6"], ["Form1", "chkScopeChannel7"], ["Form1", "chkScopeChannel8"], ["Form1", "chkScopeChannel9"], ["Form1", "chkScopeChannel10"], ["Form1", "chkScopeChannel11"], ["Form1", "chkScopeChannel12"], ["Form1", "chkScopeChannel13"], ["Form1", "chkScopeChannel14"], ["Form1", "chkScopeChannel15"], ["Form1", "chkScopeChannel16"], ["Form1", "chkScopeChannel17"], ["Form1", "chkScopeChannel18"], ["Form1", "chkScopeChannel19"], ["Form1", "chkScopeChannel20"], ["Form1", "grpScenarioSelector"], ["Form1", "chkScopeChannel21"], ["Form1", "chkScopeChannel22"], ["Form1", "chkScopeChannel23"], ["Form1", "chkScopeChannel24"], ["Form1", "grpRoadScenarioSelector"], ["Form1", "btnUpdateScopeAddresses"], ["Form1", "grpMotorolaVariable"], ["Form1", "grpAtmelVariable"]]) assert(findComponent(objForms[strForm], strName), strName);
console.log("0.1.26 functional names passed");

// 0.1.27: verify exact Delphi-to-friendly mapping.
for (const [strLegacy, strFriendly] of [["Label247", "lblTrailerCAN"], ["Label367", "lblEBC1SourceAddress"], ["Edit249", "edtEBC1SourceAddress"], ["Edit250", "edtEBC1Byte3"], ["Edit251", "edtEBC1Byte6"], ["Edit252", "edtEBC1Byte7"], ["Label626", "lblDC1SourceAddress"], ["Edit398", "edtDC1SourceAddress"], ["grp7", "grpCANUSBAdapterUpgrade"], ["Edit149", "edtEEC1ActualTorquePercent"], ["Edit150", "edtEEC1DriverDemandTorquePercent"], ["GroupBox145", "grpCANEC1EngineConfiguration"], ["Label68", "lblEEPROMRegionSize"], ["Label189", "lblPreferredSourceAddress"], ["Edit30", "edtPreferredSourceAddress"], ["CheckBox49", "chkCANTachograph"], ["CheckBox94", "chkWabcoVDCCANAddress"], ["CheckBox126", "chkContinuousCANDM1"], ["Label246", "lblDashboardSourceAddress"], ["Edit142", "edtDashboardSourceAddress"], ["GroupBox154", "grpCANDiagnostics"], ["GroupBox146", "grpCANAddressChange"]]) {
    function findLegacy(n) {
        if (n.legacyName === strLegacy) return n;
        for (const child of n.children) {
            const found = findLegacy(child);
            if (found) return found;
        }
    }
    assert.equal(findLegacy(objForms.Form1).name, strFriendly);
}
console.log("0.1.27 CAN and EEPROM naming passed");
