// Автономные тесты: node tests/test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ctx = vm.createContext({TextDecoder, setTimeout, clearTimeout});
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

vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'ECUConfig.js'), 'utf8'), ctx);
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

vm.runInContext(`
    if(nextPolygonMode("ABS")!=="ASR" || nextPolygonMode("ASR")!=="ABS") throw Error("Button33 mode");
    const strCSV20 = exportPolygonCSV({i:2,mas_gt:[{i:0,V:36},, {i:0.01,V:35}]});
    const arrCSV20 = strCSV20.trim().split("\\r\\n");
    if(arrCSV20.length!==3 || arrCSV20[0].split(";").length!==25 || !arrCSV20[2].startsWith("0.01;35;")) throw Error("CSV export");
`,ctx);
console.log('0.2.0 mode and CSV passed');
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'Chart.js'), 'utf8'), ctx);
vm.runInContext(`
    const setHidden021 = new Set(['Series1']);
    const arrVisible021 = selectModelSeries(arrChart20, setHidden021, 'V');
    if(arrVisible021.length !== 4 || arrVisible021.some(s => s.name === 'Series1')) throw Error('visibility');
    if(selectModelSeries(arrChart20, new Set(), 'time')[0].name !== 'Series21') throw Error('time group');
    if(selectModelSeries(arrChart20, new Set(arrChart20.map(s=>s.name)), 'V').length) throw Error('hide all');
    if(modelSeriesColor('Series2') !== modelChartColors[2]) throw Error('stable color');
`,ctx);
console.log('0.2.1 series selection passed');

vm.runInContext(`
    const objView22 = {xMin:0,xMax:10,yMin:-10,yMax:10};
    const objZoom22 = zoomChartView(objView22,0.5,0.5,0.5,'X');
    if(objZoom22.xMin!==2.5 || objZoom22.xMax!==7.5 || objZoom22.yMin!==-10) throw Error('X zoom');
    if(zoomChartView(objView22,0,0.5,0.5,'Y').yMax!==5) throw Error('Y zoom');
    if(panChartView(objView22,0.2).xMin!==2) throw Error('pan');
    const objSelection22 = selectChartView(objView22,{x:0.8,y:0.75},{x:0.2,y:0.25});
    if(objSelection22.xMin!==2 || objSelection22.xMax!==8 || objSelection22.yMin!==-5 || objSelection22.yMax!==5) throw Error('selection');
    if(selectChartView(objView22,{x:0,y:0},{x:0,y:0})!==objView22) throw Error('empty selection');
`,ctx);
console.log('0.2.2 chart navigation geometry passed');

vm.runInContext(`
    const arr23 = [{x:0,y:2},{x:1,y:4},{x:2,y:null},{x:3,y:8}];
    if(chartValueAt(arr23,0.5)!==3 || chartValueAt(arr23,1)!==4) throw Error('interpolation');
    if(chartValueAt(arr23,1.5)!==null || chartValueAt(arr23,-1)!==null || chartValueAt(arr23,4)!==null) throw Error('missing data');
    const obj23 = chartMeasurements([{name:'Series0',field:'V',points:arr23}],{cursor:0,A:0,B:1})[0];
    if(obj23.cursor!==2 || obj23.delta!==2) throw Error('markers');
    if(chartMeasurements([{points:arr23}],{A:0,B:2})[0].delta!==null) throw Error('missing delta');
`,ctx);
console.log('0.2.3 chart measurements passed');

vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'UnitViewError.js'), 'utf8'), ctx);
vm.runInContext(`{
    const d = {Tag:0, bOfflineSnapshot:true, Tip_Block:8, Adr_PassEr_H:1,
        Adr_CntErr_H:100, Adr_TimeErr_H:200, DumpEPROM:new Uint8Array(512),
        Active_Errors_Array:[1], DiagIni:parseIni('[B0]\\nbit=15\\n0=Active\\n8=Passive')};
    d.DumpEPROM[1]=1; d.DumpEPROM[2]=1; d.DumpEPROM[100]=3;
    d.DumpEPROM[108]=4; d.DumpEPROM[201]=9;
    const e = new TFormError(d);
    if (e.PasErr(0)!==257 || e.AdrPasErr(21,8)!==38 || e.CntPasErr(1,8)!==9) throw Error('addresses');
    const rows=e.FormShow();
    if(rows.length!==3 || rows[1][1]!=='3' || rows[1][2]!=='---' || rows[2][1]!=='4' || rows[2][2]!=='9') throw Error('fault rows');
    if(e.btnDeleteClick()!==false || d.DumpEPROM[1]!==1) throw Error('read only');
    d.Tag=22; if(!e.FormShow()[1][0].includes('конфигурации')) throw Error('config');
    d.Tip_Block=3; d.NumBit_ErrByte=[4,5]; if(e.CntPasErr(1,1)!==7) throw Error('old count');
    if(!new TFormError().FormShow()[1][0].includes('связь')) throw Error('offline');
}` ,ctx);
console.log('UnitViewError tests passed');

vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'Link_Processor.js'), 'utf8'), ctx);
vm.runInContext(`(() => {
    const objISO = new TFormISO();
    const buf = Array.from({length: 27}, (_, i) => i);
    const arrExpected = [513,1027,1541,2055,2569,11,3340,3854,4368,4882,20,21,26,22,23,24,25];
    const arrBase = objISO.ReadAllError(buf);
    if (arrExpected.some((n,i) => arrBase[i] !== n)) throw Error('ReadAllError mapping');
    const arrAdd = objISO.ReadAddError(buf, 4);
    const arrExpectedAdd = [513,1027,1798,2312,3340,10,11,5,14,15];
    if (arrExpectedAdd.some((n,i) => arrAdd[i+17] !== n)) throw Error('ReadAddError mapping');
    if (arrExpected.some((n,i) => arrAdd[i] !== n)) throw Error('base preservation');
    if (objISO.ReadAddError(null, 3)[26] !== 15) throw Error('old block');
    const strBefore = String(objISO.Active_Errors_Array);
    for (const arrBad of [buf.slice(0,26), [...buf.slice(0,26),256], [...buf.slice(0,26),NaN]]) {
        let bRejected = false;
        try { objISO.ReadAllError(arrBad); } catch (e) { bRejected = e instanceof RangeError; }
        if (!bRejected || String(objISO.Active_Errors_Array) !== strBefore) throw Error('atomic validation');
    }
    arrAdd[0] = 0;
    if (objISO.Active_Errors_Array[0] !== 513) throw Error('snapshot isolation');
})()`, ctx);
console.log('Link_Processor response decoding tests passed');

(async () => {
    await vm.runInContext(`(async () => {
        const arrCalls = [];
        let bFail = false;
        const objISO = new TFormISO(async (cmd, out, input) => {
            if (cmd !== 0x6B || out.length !== 257) throw Error('command');
            const addr = out[2]*256+out[3];
            arrCalls.push(addr);
            if (bFail && addr === 264) return false;
            for (let n=1;n<=8;n++) input[n]=(addr+n)&255;
            return true;
        });
        const arr = await objISO.ErrorATLoad(256, 265);
        if (String(arrCalls)!=='256,264' || arr[256]!==1 || arr[271]!==16 || !objISO.Fl_ATTime) throw Error('load');
        arr[256]=99;
        if(objISO.DumpEPROM[256]!==1) throw Error('copy');
        bFail=true;
        const before=String(objISO.DumpEPROM);
        let rejected=false;
        try { await objISO.ErrorATLoad(256,265); } catch(e) { rejected=true; }
        if(!rejected || objISO.Fl_ATTime || objISO.bErrorLoadBusy || String(objISO.DumpEPROM)!==before) throw Error('failure');
        for(const args of [[0,0],[2047,2048],[-1,8]]) {
            let bad=false; try { await objISO.DumpATLoad(...args); } catch(e) { bad=e instanceof RangeError; }
            if(!bad) throw Error('range');
        }
        const short=new TFormISO(()=>true);
        let bad=false; try { await short.ReadATEPROM(0); } catch(e) { bad=e instanceof RangeError; }
        if(!bad) throw Error('short response');
    })()`, ctx);
    console.log('Link_Processor EEPROM read tests passed');
    await vm.runInContext(`(async () => {
        let release;
        const calls = [];
        const iso = new TFormISO(async (cmd, out, input) => {
            calls.push(out[3]);
            if (out[3] === 0) await new Promise(r => { release = r; });
            for (let i=1;i<=8;i++) input[i]=i;
            return true;
        }, 15);
        const first = iso.ErrorATLoad(0,8).then(()=>false,e=>e.message.includes('timeout'));
        const second = iso.ErrorATLoad(8,16).then(()=>false,()=>true);
        const third = iso.ErrorATLoad(16,24).then(()=>false,e=>e.message.includes('cancelled'));
        if (!await first || !iso.Com_Busy_F || String(calls)!=='0') throw Error('timeout lock');
        if (iso.cancelPendingCommands()!==2 || !await third) throw Error('cancel');
        if (!await second) throw Error('cancel second');
        const next = iso.ErrorATLoad(24,32);
        release();
        await next;
        if (String(calls)!=='0,24' || !iso.Fl_ATTime) throw Error('resume');
        const order=[];
        await Promise.all([iso.enqueueCommand(async()=>{order.push(1);}),iso.enqueueCommand(()=>{order.push(2);})]);
        if(String(order)!=='1,2') throw Error('FIFO');
    })()`, ctx);
    console.log('Command queue tests passed');
})().catch(err => { console.error(err); process.exitCode=1; });

vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'DiagnosticSnapshot.js'), 'utf8'), ctx);
ctx.objDemo = JSON.parse(fs.readFileSync(path.join(__dirname, '../examples/diagnostic-demo.json'), 'utf8'));
vm.runInContext(`{
    const d = loadDiagnosticSnapshot(objDemo, parseIni('[B0]\\nbit=15\\n0=Active\\n8=Passive'));
    const rows = new TFormError(d).FormShow();
    if (rows.length !== 3 || rows[1][1] !== '3' || rows[2][2] !== '9' || d.Com_Connected_F) throw Error('snapshot integration');
    for (const bad of [{...objDemo,version:2},{...objDemo,DumpEPROM:[0]},{...objDemo,ReadAllError:[256,...objDemo.ReadAllError.slice(1)]}]) {
        let rejected=false; try { loadDiagnosticSnapshot(bad,parseIni('')); } catch(e) { rejected=true; }
        if(!rejected) throw Error('snapshot validation');
    }
}`,ctx);
console.log('Diagnostic snapshot integration passed');

vm.runInContext(`(async () => {
    const calls = [];
    const mock = createDiagnosticSimulator(objDemo);
    let bFail = false;
    const iso = new TFormISO(async (cmd, out, input) => {
        calls.push(cmd);
        if (bFail && cmd === 0x6B && out[3] === 8) return false;
        return mock(cmd, out, input);
    });
    const ini = parseIni('[B0]\\nbit=15\\n0=Active\\n8=Passive');
    const data = await acquireDiagnosticSnapshot(iso, objDemo, ini);
    if (calls.length !== 258 || calls[0] !== 0x6D || calls[1] !== 0x75 || calls.slice(2).some(n=>n!==0x6B)) throw Error('command order');
    if (!iso.Fl_ATTime || data.Com_Connected_F || new TFormError(data).FormShow()[2][2] !== '9') throw Error('transport integration');
    const before = String(iso.DumpEPROM);
    const beforeErrors = String(iso.Active_Errors_Array);
    bFail = true;
    let rejected = false;
    try { await acquireDiagnosticSnapshot(iso, objDemo, ini); } catch (e) { rejected = true; }
    if (!rejected || iso.Fl_ATTime || String(iso.DumpEPROM) !== before || String(iso.Active_Errors_Array) !== beforeErrors) throw Error('atomic failure');
    bFail = false;
    calls.length = 0;
    await Promise.all([acquireDiagnosticSnapshot(iso, objDemo, ini), iso.enqueueCommand(()=>calls.push(999))]);
    if (calls.length !== 259 || calls[258] !== 999) throw Error('transaction FIFO');
})()`, ctx).then(()=>console.log('Diagnostic transport integration passed'), err=>{console.error(err);process.exitCode=1;});

for (const strFile of ['Com_Thread.js', 'Screen_Thread.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', strFile), 'utf8'), ctx);
}
vm.runInContext(`(async () => {
    const delay = n => new Promise(r => setTimeout(r,n));
    let release, published=0, errors=0;
    const t = new ComThread(() => new Promise(r => {release=r;}), ()=>published++, ()=>errors++, 5);
    if (!t.Start() || t.Start()) throw Error('duplicate start');
    await delay(1);
    t.Terminate();
    if(t.Start()) throw Error('restart while pending');
    release(1);
    await delay(10);
    if(published || errors || t.objPending) throw Error('late result');
    const seen=[];
    const screen=new ScreenRefreshThread(d=>seen.push(d),5);
    screen.Start(); screen.Publish(1); screen.Publish(2);
    for(let i=0;i<200&&!seen.length;i++)await delay(5);
    screen.Terminate();
    if(String(seen)!=='2') throw Error('screen coalescing');
    const session=createDiagnosticSession(objDemo,()=>parseIni('[B0]\\nbit=15'),d=>seen.push(d),e=>{errors++;});
    session.Start();
    for(let i=0;i<200&&seen.length<2&&!errors;i++)await delay(5);
    session.Terminate();
    if(errors || !session.FormISO.Fl_ATTime || session.T1.ThreadCounter!==1 || seen.length!==2) throw Error('session');
})()`,ctx).then(()=>console.log('Communication and screen cycle tests passed'),e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`{
    const form = new TForm1();
    if (form.PageControl1Change('ErrorSheet') !== 1 || form.ViewError().some(Boolean)) throw Error('initial mode');
    form.objData = loadDiagnosticSnapshot(objDemo, parseIni('[B0]\\nbit=15'));
    if (form.ViewError()[0] !== 1) throw Error('active glyph');
    form.objData.Active_Errors_Array[0] = 0;
    if (form.ViewError()[0] !== 3) throw Error('passive glyph');
    form.objData.objIdentification = {Def_Config_3:1, ADRE_M_M:3, ADRE_Y_M:24, ADRE_NH:0, ADRE_NL:42, ADRE_Lot_M:255};
    const labels = form.ViewInfo();
    if (labels.Label193 !== '12V' || labels.Label28 !== '03.2024' || labels.Label26 !== '03.24.00042') throw Error('identification');
    form.objData = {};
    if (form.ViewInfo().Label26 !== 'Нет информации.') throw Error('reset');
}`, ctx);
console.log('Main form mode, error glyph and identification tests passed');

vm.runInContext(`{
    const mot = Array(362).fill(0);
    mot[31]=255; mot[32]=255; mot[35]=255; mot[36]=255; mot[58]=255;
    const old = DSCConfigLoad(mot, 4);
    if(old.Sens_Config!==15 || old.Mod_Config!==15 || old.DSC_Config_3!==0) throw Error('legacy defaults');
    mot[31]=1; mot[32]=2; mot[36]=240; mot[58]=2;
    const masks=DSCConfigLoad(mot,8);
    const arr=applyErrorMasks(new Uint8Array(27).fill(2),masks,8);
    if(arr[0]!==2 || arr[1]!==0 || arr[6]!==0 || arr[7]!==2 || arr[24]!==2 || arr[26]!==2) throw Error('mask mapping');
    masks.DSC_Config_3=0;
    applyErrorMasks(arr,masks,8);
    if(arr[22] || arr[23] || arr[24] || arr[26] || !arr[25]) throw Error('MC3 dependency');
    const data=loadDiagnosticSnapshot({...objDemo,DumpMOT:mot},parseIni(''));
    const form=new TForm1(); form.objData=data;
    if(form.ViewError()[0]!==1 || form.ViewError()[1]!==0) throw Error('snapshot masks');
}`,ctx);
console.log('ECU configuration and mask tests passed');

vm.runInContext(`(async () => {
    const mot = Array(368).fill(0); mot[31]=1; mot[32]=1;
    const data = loadDiagnosticSnapshot({...objDemo, DumpMOT:mot}, parseIni(''));
    const form = new TForm1(); form.objData=data;
    for(let Tag=0;Tag<27;Tag++) {
        const rows=new TFormError({...data,Tag}).FormShow();
        if ((form.ViewError()[Tag]===0) !== rows[1][0].includes('Нет в конфигурации')) throw Error('availability mismatch '+Tag);
    }
    const addresses=[];
    const iso=new TFormISO((cmd,out,input)=>{
        if(cmd!==0x6F) throw Error('RAM command');
        addresses.push(out[2]*256+out[3]);
        for(let i=1;i<=8;i++) input[i]=i;
        return true;
    });
    const arr=await iso.DumpMOTLoad(16,32,8);
    if(String(addresses)!=='32784,32792' || arr.length!==16 || arr[8]!==1) throw Error('RAM read');
    if(diagnosticPageMode(0)!=='diagnostic'||diagnosticPageMode(1)!=='diagnostic'||diagnosticPageMode(2)!=='idle') throw Error('mode');
    let page=2, count=0;
    const session=createDiagnosticSession(objDemo,()=>parseIni(''),()=>count++,e=>{throw e;},()=>page);
    session.T1.nIntervalMs=10;
    session.Start(); await new Promise(r=>setTimeout(r,30));
    if(session.T1.ThreadCounter!==0) throw Error('idle read');
    page=1; await new Promise(r=>setTimeout(r,180)); session.Terminate();
    if(!count || !session.T1.ThreadCounter) throw Error('resume');
})()`,ctx).then(()=>console.log('0.6.7 availability, RAM and page mode tests passed'),e=>{console.error(e);process.exitCode=1;});

vm.runInContext(fs.readFileSync(path.join(__dirname,'..','OfflineModes.js'),'utf8'),ctx);
vm.runInContext(`(async () => {
    let now=0; const seen=[];
    const road=new RoadPlayback([{TimerSynch:10,Osc:[1]},{TimerSynch:30,Osc:[2]}],f=>seen.push(f.Osc[0]),()=>now);
    road.Start(); road.Execute(); now=19; road.Execute(); now=20; road.Execute();
    if(String(seen)!=='1,2'||road.RoadEmul_Flag) throw Error('road playback');
    const options={bABS:true,V0:36,Weight:0,Preciv0st:5,Meng:0,nRoadL:0,nRoadR:0,fGrade:0,nWheelCorrection:0,bCheckBox48:true};
    let yields=0;
    const result=await runPolygonOffline(objCar14,options,()=>true,async()=>{yields++;},()=>0);
    if(!yields||result.objState.PolyProgress||!Number.isFinite(result.objState.Vi)) throw Error('polygon');
    let cancelled=false;
    try {await runPolygonOffline(objCar14,options,()=>false,async()=>{},()=>0);} catch(e){cancelled=true;}
    if(!cancelled) throw Error('cancel');
    const mot=Array(368).fill(0); mot[31]=15; mot[32]=15;
    const iso=new TFormISO(createDiagnosticSimulator({...objDemo,DumpMOT:mot}));
    const arr=await iso.DumpMOTLoad(0,368,objDemo.Tip_Block);
    if(String(arr)!==String(mot)) throw Error('simulated config');
})()`,ctx).then(()=>console.log('0.7.7 offline modes and configuration tests passed'),e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`
    const map87 = new Map();
    function mock87(strName, bChecked = false) {
        const input = {value:"", checked:bChecked, selectedIndex:1, tagName:"SELECT"};
        const el = {hidden:false, inert:false, style:{}, children:[], textContent:"", matches:()=>true, querySelector:()=>null, hasAttribute:()=>false, ...input};
        map87.set(strName, el);
        return el;
    }
    const check87 = mock87("CheckBox135", true);
    const target87 = mock87("CheckBox134");
    for (const n of ["ComboBox4","Edit33","Edit34","Edit36","Edit37"]) mock87(n);
    registerMainLocalEvents((s,n)=>map87.get(n), ()=>parseIni("[TipPnevmo1]\\nKUI=42"));
    EventRegistry.dispatch("Form1","CheckBox135Click",check87);
    if (!target87.checked || !target87.hidden) throw Error("checkbox dependency");
    check87.checked=false;
    EventRegistry.dispatch("Form1","CheckBox135Click",check87);
    if (target87.hidden || !target87.checked) throw Error("checkbox restore");
    EventRegistry.dispatch("Form1","ComboBox4Change",map87.get("ComboBox4"));
    if (map87.get("Edit33").value!=="42" || map87.get("Edit34").value!=="7941") throw Error("INI defaults");
`, objBrowserContext);
console.log('0.8.7 component bridge passed');

vm.runInContext(`
    const store99 = new ComponentState(forms);
    const memo99 = store99.properties("Form1", "Memo3");
    memo99.Visible = false;
    const el99 = {hidden:false, isConnected:true, matches:()=>false, querySelector:()=>null};
    store99.mount("Form1", "Memo3", el99);
    if (!el99.hidden || memo99.Visible) throw Error("deferred state");
    memo99.Visible = true;
    if (el99.hidden) throw Error("mounted state");
    const state99 = {Com_Connected_F:true};
    const get99 = n => store99.properties("Form1", n);
    get99("Edit169").Text = "120";
    get99("Edit170").Text = "230";
    get99("RadioGroup1").ItemIndex = 0;
    if (!ParamChange(null,state99,get99) || get99("Edit154").Text !== "350" || get99("ComboBox5").Visible) throw Error("ParamChange mode 0");
    get99("RadioGroup1").ItemIndex = 2;
    ParamChange(null,state99,get99);
    if (!get99("ComboBox5").Visible || get99("Label137").Enabled) throw Error("ParamChange mode 2");
    state99.Com_Connected_F=false;
    if (ParamChange(null,state99,get99)) throw Error("connection guard");
`, objBrowserContext);
console.log('0.9.9 deferred component state and ParamChange passed');

// Release regression: bundled road recording and restart/stop/end behavior.
{
    const bufDemo = fs.readFileSync(path.join(__dirname, '..', 'examples', 'road-demo-24.bin'));
    ctx.bufDemo = new Uint8Array(bufDemo);
    vm.runInContext(`(() => {
        const arrFrames = decodeRoad(bufDemo, 24);
        if (arrFrames.length !== 51) throw Error('Demo frame count');
        let nNow = 0, nSeen = 0;
        const objPlayback = new RoadPlayback(arrFrames, (f, n) => { nSeen = n; }, () => nNow);
        objPlayback.Start(); objPlayback.Execute();
        if (nSeen !== 1) throw Error('First frame');
        objPlayback.Terminate(); nNow = 100000; objPlayback.Execute();
        if (nSeen !== 1) throw Error('Stopped playback');
        objPlayback.Start(); objPlayback.Execute();
        if (nSeen !== 1) throw Error('Restart');
        nNow += arrFrames.at(-1).TimerSynch - arrFrames[0].TimerSynch;
        objPlayback.Execute();
        if (nSeen !== 51 || objPlayback.RoadEmul_Flag) throw Error('Playback completion');
    })()`, ctx);
    console.log('1.0.0 road demo regression passed');
}

// Regression: shared model status updates both UI entry points.
{
    const strUI = fs.readFileSync(path.join(__dirname, '..', 'UI.js'), 'utf8');
    const strSetter = strUI.match(/function setModelResult\(strResult\) \{[\s\S]*?\n        \}/)[0];
    const elMain = {}, elPolygon = {};
    const objContext = vm.createContext({$: () => elMain, pageOverlays: new Map(), objLastModel: null});
    vm.runInContext(strSetter, objContext);
    vm.runInContext('setModelResult("loaded")', objContext);
    assert.equal(elMain.textContent, 'loaded');
    objContext.pageOverlays.set('pol', {querySelector: () => elPolygon});
    for (const strStatus of ['running', 'completed', 'error', 'cancelled']) {
        vm.runInContext(`setModelResult(${JSON.stringify(strStatus)})`, objContext);
        assert.equal(elMain.textContent, strStatus);
        assert.equal(elPolygon.textContent, strStatus);
    }
    assert.doesNotMatch(strUI, /runOfflineModel\(\{ bABS:[\s\S]*?bCheckBox48: fnFind[^\n]*\n\s*elDialog\.querySelector\("\.overlay-status"\)/);
    console.log('1.0.1 shared model status regression passed');
}

vm.runInContext(`{
    const ini = parseIni('[v8Key]\\nKeyByte2=70\\nKeyByte3=25\\n[v9Key]\\nKeyByte2=71\\nKeyByte3=26\\n[v10Key]\\nKeyByte2=72\\nKeyByte3=27');
    for (const [b,c,t,sku] of [[70,25,8,false],[71,26,9,false],[72,27,10,false],[70,24,8,true],[99,99,6,false]]) {
        const r = decodeMoto_Ident(2,[0,0,85,b,c],ini);
        if (r.Tip_Block !== t || r.Plata_SKU_DUE !== sku || r.KeyByte1 !== 85) throw Error('Moto_Ident type');
    }
    for (const [a,arr] of [[1,[0,0,0,85,70,24]],[1,[0,0,85,70,24]],[3,[0,0,85,70,24]]]) {
        const r = decodeMoto_Ident(a,arr);
        if (r.KeyByte1 !== 85 || r.KeyByte2 !== 70 || r.KeyByte3 !== 24 || r.Tip_Block !== undefined) throw Error('Moto_Ident adapter');
    }
    for (const [a,arr] of [[4,[0,0,85,70,24]],[2,[0,0,169,123,0]],[3,[0]],[1,[0,0,85,70,256]]]) {
        let rejected=false; try { decodeMoto_Ident(a,arr,ini); } catch(e) { rejected=true; }
        if (!rejected) throw Error('Moto_Ident validation');
    }
    const d = loadDiagnosticSnapshot({...objDemo,ComAdapter:1,Moto_Ident:[0,0,85,70,24]},ini);
    if (d.objIdentification.KeyByte1 !== 85 || d.Com_Connected_F) throw Error('Moto_Ident snapshot');
    let rejected=false; try { loadDiagnosticSnapshot({...objDemo,Tip_Block:9,ComAdapter:2,Moto_Ident:[0,0,85,70,24]},ini); } catch(e) { rejected=true; }
    if (!rejected) throw Error('Moto_Ident mismatch');
}`,ctx);
console.log('Moto_Ident offline tests passed');

vm.runInContext(`(async () => {
    const arrAddresses = [];
    let bFail = false;
    const iso = new TFormISO((cmd, out, input) => {
        if (cmd !== 0x6F) throw Error('RAM command');
        arrAddresses.push(out[2]*256+out[3]);
        for (let i=1;i<=8;i++) input[i]=i;
        if (bFail) input[8]=undefined;
        return true;
    });
    const arr = await iso.RAMMOTLoad(0x1234,0x1244);
    if (arr.length !== 16 || arr[7] !== 8 || arr[8] !== 1 || arrAddresses.join(',') !== '4660,4668') throw Error('RAMMOTLoad');
    const dump = new Uint8Array(224);
    const r = await iso.CalibrState(0x1000,dump);
    if (r.Vehicle_StateAGS !== 1 || r.Vehicle_StateSAS !== 2 || dump[222] !== 1 || dump[223] !== 2 || arrAddresses.at(-1) !== 4318) throw Error('CalibrState');
    bFail=true; dump[222]=99;
    let rejected=false; try { await iso.CalibrState(0x1000,dump); } catch(e) { rejected=true; }
    if (!rejected || dump[222] !== 99 || dump[223] !== 2) throw Error('CalibrState atomicity');
    rejected=false; try { await iso.RAMMOTLoad(0,7); } catch(e) { rejected=true; }
    if (!rejected) throw Error('RAM range');
})()`,ctx).then(()=>console.log('RAMMOTLoad and CalibrState tests passed')).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async () => {
    let resolveCycle, rejectCycle, nPublished = 0, nErrors = 0;
    const t = new ComThread(() => new Promise((resolve,reject) => {resolveCycle=resolve; rejectCycle=reject;}), () => nPublished++, () => nErrors++, 5);
    const delay = n => new Promise(r => setTimeout(r,n));
    t.Start(); await delay(1); t.Invalidate(); resolveCycle(1);
    await delay(1);
    if(nPublished || t.ThreadCounter) throw Error('stale page result');
    await delay(10); t.Invalidate(); rejectCycle(Error('old page'));
    await delay(1);
    if(nErrors || t.Terminated) throw Error('stale page error');
    await delay(10); resolveCycle(2); await delay(1); t.Terminate();
    if(nPublished !== 1 || t.ThreadCounter !== 1) throw Error('new page result');
    const session = createDiagnosticSession(objDemo,()=>parseIni(''),()=>{},()=>{});
    session.T2.objLatest = {}; session.PageControl1Change();
    if(session.T2.objLatest !== null || session.T1.nGeneration !== 1) throw Error('page invalidation');
})()`,ctx).then(()=>console.log('ComThread page invalidation tests passed')).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`{
    const seen = [];
    const t = new ScreenRefreshThread(d => seen.push(d), 1000);
    t.Start(); t.Publish(1); t.Invalidate(); t.Execute();
    t.Publish(2); t.Execute(); t.Terminate();
    if (String(seen) !== '2' || t.nTimer !== null) throw Error('screen invalidate');
    let nErrors = 0;
    const bad = new ScreenRefreshThread(() => {throw Error('view');}, 1000, () => nErrors++);
    bad.Start(); bad.Publish(1); bad.Execute();
    if (!bad.Terminated || nErrors !== 1 || bad.nTimer !== null) throw Error('screen failure');
    const f = new TForm1();
    f.objData = loadDiagnosticSnapshot({...objDemo, ComAdapter:1, Moto_Ident:[0,0,85,70,24]}, parseIni(''));
    if (!f.ViewMoto_Ident().includes('55 46 18') || f.objData.Com_Connected_F) throw Error('ident display');
    f.objData = {}; if (f.ViewMoto_Ident()) throw Error('ident reset');
}`, ctx);
console.log('1.1.0 screen and identification display passed');
vm.runInContext(`{
    const store = new ComponentState(forms), get = n => store.properties('Form1',n);
    const state = {Com_Connected_F:false};
    get('Edit169').Text='120'; get('Edit170').Text='230'; get('RadioGroup1').ItemIndex=2;
    if (!ParamChange(null,state,get,true) || get('Edit154').Text !== '350' || get('Button1').Enabled || state.Com_Connected_F) throw Error('offline ParamChange');
    const radios = [{checked:false},{checked:true},{checked:false}];
    const el = {dataset:{radioGroup:'true'},matches:()=>false,querySelector:()=>null,querySelectorAll:()=>radios,isConnected:true};
    const props = componentProperties(el);
    if (props.ItemIndex !== 1) throw Error('radio read');
    props.ItemIndex=2; if (props.ItemIndex !== 2 || radios[1].checked) throw Error('radio write');
    store.mount('Form1','RadioGroup1',el); radios[0].checked=true; radios[2].checked=false;
    store.capture('Form1','RadioGroup1',el); el.isConnected=false;
    if (get('RadioGroup1').ItemIndex !== 0) throw Error('radio capture');
}`, objBrowserContext);
console.log('1.1.0 radio and local ParamChange passed');

// Regression: standalone VCL radio buttons use parent-scoped native groups.
{
    const strUI = fs.readFileSync(path.join(__dirname, '..', 'UI.js'), 'utf8');
    assert.match(strUI, /i\.name = strParentRadio/);
    assert.match(strUI, /render\(c, false, doc, strForm, strChildRadio\)/);
    assert.match(strUI, /objComponentState\.capture\(strForm, elPeer\.dataset\.component, elPeer\)/);
    console.log('1.1.1 standalone radio wiring passed');
}
vm.runInContext(`(async()=>{
 const ini=parseIni('[Key]\\nKeyByte1=85\\nKeyByte2=70\\nKeyByte3=24');
 const d={...objDemo,ComAdapter:1,Moto_Ident:[0,0,85,70,24],DumpMOT:Array(368).fill(0)};
 d.DumpMOT[222]=3; d.DumpMOT[223]=5;
 const iso=new TFormISO(createDiagnosticSimulator(d));
 const data=await acquireDiagnosticSnapshot(iso,d,ini);
 if(KeyTest(8,data.objIdentification,ini)!==true || KeyTest(6,data.objIdentification,parseIni(''))!==false || KeyTest(8,{},ini)!==null) throw Error('KeyTest');
 const ram=await iso.RAMMOTLoad(0x8000,0x8000+368);
 const c=await iso.CalibrState(0x8000,ram);
 if(c.Vehicle_StateAGS!==3 || c.Vehicle_StateSAS!==5 || ram[223]!==5) throw Error('RAM calibration');
 const f=new TForm1(); f.objData=data; if(!f.ViewMoto_Ident().includes('KeyTest: совпадение')) throw Error('view');
})()`,ctx).then(()=>console.log('1.2.0 identification and RAM integration passed')).catch(e=>{console.error(e);process.exitCode=1;});

// Polygon road selectors: actual UI initializer with mock DOM controls.
{
    const strUI = fs.readFileSync(path.join(__dirname, '..', 'UI.js'), 'utf8');
    const strInit = strUI.match(/function initializePolygonRoads\(elDialog\) \{[\s\S]*?\n        \}/)[0];
    const arrRoads = [{selectedIndex:-1}, {selectedIndex:-1}], elSpeed={value:""};
    const main={modelRoadL:{selectedIndex:0}, modelRoadR:{selectedIndex:0}, modelSpeed:{value:"36"}};
    const arrCaptured = [];
    const objContext = vm.createContext({$: id=>main[id], objComponentState:{capture:(...args)=>arrCaptured.push(args)},
        elDialog:{querySelector:s=>s.includes("Edit32")?elSpeed:arrRoads[s.includes("ComboBox1")?0:1]}});
    vm.runInContext(strInit+';initializePolygonRoads(elDialog)',objContext);
    assert.deepEqual(arrRoads.map(r=>r.selectedIndex),[0,0]);
    arrRoads[0].selectedIndex=4;arrRoads[0].onchange();
    vm.runInContext('initializePolygonRoads(elDialog)',objContext);
    assert.equal(arrRoads[0].selectedIndex,4);
    main.modelRoadL.selectedIndex=2;main.modelRoadR.selectedIndex=0;
    vm.runInContext('initializePolygonRoads(elDialog)',objContext);
    assert.deepEqual(arrRoads.map(r=>r.selectedIndex),[2,0]);
    assert.equal(arrCaptured.length,9);
    assert.match(strUI,/fnConnectPolygon = elDialog => \{\s*initializePolygonRoads\(elDialog\)/);
    console.log('1.2.1 polygon road initialization regression passed');
}

vm.runInContext(`{
 const store = new ComponentState(forms), get = n => store.properties('Form1',n);
 registerMainLocalEvents((s,n)=>get(n), ()=>parseIni(''));
 for (const [i,v] of [[0,'33'],[1,'39'],[2,'33']]) {
  get('rg5').ItemIndex=i; EventRegistry.dispatch('Form1','rg5Click',null);
  if(get('Edit142').Text!==v) throw Error('rg5 mapping');
 }
 get('Edit344').Text='315'; get('Edit345').Text='80'; get('Edit346').Text='22,5';
 EventRegistry.dispatch('Form1','Edit343Click',null);
 if(get('Edit343').Text!=='1.08') throw Error('tyre diameter');
 get('Edit344').Text=''; EventRegistry.dispatch('Form1','Edit343Click',null);
 if(get('Edit343').Text!=='1.08') throw Error('invalid diameter input');
}`, objBrowserContext);
console.log('1.3.0 local VCL handlers passed');

vm.runInContext(`{
 const store = new ComponentState(forms), get = n => store.properties('Form1',n);
 registerMainLocalEvents((s,n)=>get(n), ()=>parseIni(''));
 let nCalls=0;
 EventRegistry.register('Form1','ParamChange',()=>{nCalls++; if(get('Edit192').Enabled!==get('CheckBox267').Checked) throw Error('cascade order');});
 for(const b of [true,false]) {
  for(const n of ['CheckBox136','CheckBox267','CheckBox269','CheckBox212','CheckBox263','CheckBox299','CheckBox357','CheckBox131']) get(n).Checked=b;
  get('CheckBox208').Checked=false; get('CheckBox209').Checked=false;
  EventRegistry.dispatch('Form1','CheckBox140Click',null);
  for(const n of ['Edit192','Edit193','Edit69','Edit63','Edit105','Edit298','Edit97','Edit164','Edit335']) if(get(n).Enabled!==b) throw Error(n);
  if(get('Edit190').Enabled===b || get('Edit191').Enabled===b || get('Edit405').Visible!==b || get('Label364').Visible!==b) throw Error('dependencies');
  for(const n of ['CheckBox73','CheckBox81','CheckBox80']) if(get(n).Checked!==b) throw Error(n);
  if(!get('CheckBox209').Checked || get('CheckBox299').Color!==(b?'clbtnface':'claqua')) throw Error('sensor/orientation');
 }
 if(nCalls!==2) throw Error('ParamChange count');
}`, objBrowserContext);
console.log('1.4.0 CheckBox_140 dependencies passed');

// 1.5.0: independently chosen fixture values from View_SKU_CFG (not generated
// by the decoder). Validate decoded data before mounting the real component state.
objBrowserContext.objDependencyDemo = JSON.parse(fs.readFileSync(path.join(__dirname, '../examples/diagnostic-dependencies-demo.json'), 'utf8'));
vm.runInContext(`{
    const d = loadDiagnosticSnapshot(objDependencyDemo, parseIni(''));
    const v = d.objFormConfig;
    const store = new ComponentState(forms), get = n => store.properties('Form1', n);
    const state = {Com_Connected_F:false};
    const before = JSON.stringify(objDependencyDemo);
    applyDiagnosticConfiguration(v, state, get);
    for (const n of ['CheckBox39','CheckBox33','CheckBox32','CheckBox82','CheckBox54','CheckBox85','CheckBox83','CheckBox84','CheckBox38','CheckBox49',
        'CheckBox115','CheckBox131','CheckBox136','CheckBox140','CheckBox208','CheckBox212','CheckBox218','CheckBox232','CheckBox233','CheckBox263',
        'CheckBox267','CheckBox274','CheckBox293','CheckBox299','CheckBox357','CheckBox73','CheckBox80','CheckBox81'])
        if (!get(n).Checked) throw Error(n + ' true');
    for (const n of ['CheckBox209','CheckBox269','CheckBox294','CheckBox302','CheckBox328'])
        if (get(n).Checked) throw Error(n + ' false');
    for (const [n,s] of Object.entries({Edit405:'3',Edit69:'20',Edit63:'12',Edit97:'0.40',Edit99:'0.5',Edit105:'15',
        Edit164:'0.25',Edit169:'4200',Edit170:'1800',Edit154:'6000',Edit190:'30',Edit191:'40',Edit192:'25',Edit193:'2.00',Edit298:'35',Edit335:'60'}))
        if (get(n).Text !== s) throw Error(n + ' text: ' + get(n).Text);
    if (get('RadioGroup1').ItemIndex !== 2 || get('RadioGroup9').ItemIndex !== 0 || !get('ComboBox5').Visible ||
        get('Button1').Enabled || state.Com_Connected_F || d.Com_Connected_F) throw Error('offline configuration mode');
    if (!get('Edit405').Visible || !get('Label364').Visible || get('Edit190').Enabled || !get('Edit192').Enabled ||
        get('Edit298').Enabled || !get('Edit335').Enabled || get('CheckBox218').Caption !== 'OFF dAy 0.5m/c2') throw Error('loaded dependencies');
    // Deferred mounting uses the same component state and patch mechanism as UI.js.
    const el = {value:'old',matches:()=>true,querySelector:()=>null,isConnected:true};
    store.mount('Form1','Edit169',el);
    if (el.value !== '4200') throw Error('deferred load');
    get('Edit169').Text='4300';
    if (el.value !== '4300' || d.objFormConfig.Edit169.Text !== '4200') throw Error('snapshot/local isolation');
    if (JSON.stringify(objDependencyDemo) !== before) throw Error('raw snapshot mutated');
}`, objBrowserContext);
console.log('1.5.0 full configuration and dependencies passed');

vm.runInContext(`{
    const ini = parseIni('');
    const raw = {...objDependencyDemo,DumpMOT:objDependencyDemo.DumpMOT.slice(0,59)};
    const store = new ComponentState(forms), get = n => store.properties('Form1',n);
    const state={Com_Connected_F:false};
    get('CheckBox267').Checked=true; get('CheckBox267').Caption='local PWM';
    get('CheckBox131').Checked=true; get('Edit405').Text='local';
    get('Edit169').Text='456'; get('Edit170').Text='123'; get('Edit154').Text='579';
    // Explicit objConfig is authoritative even when diagnostic memory bits disagree.
    raw.DumpMOT[0]=0; raw.DumpMOT[11]=0; raw.DumpMOT[36]=0; raw.DumpMOT[58]=16;
    const d=loadDiagnosticSnapshot(raw,ini);
    applyDiagnosticConfiguration(d.objFormConfig,state,get);
    if (!get('CheckBox39').Checked || get('RadioGroup1').ItemIndex!==2 || get('RadioGroup9').ItemIndex!==0) throw Error('explicit priority');
    if (get('CheckBox267').Caption!=='local PWM' || get('Edit405').Text!=='local' || get('Edit154').Text!=='579') throw Error('absent values overwritten');
    if (get('CheckBox299').Checked || get('CheckBox73').Checked || get('CheckBox81').Checked ||
        !get('CheckBox357').Checked || get('CheckBox299').Color!=='claqua') throw Error('partial orientation');
    const noDump = {...raw}; delete noDump.DumpMOT;
    const legacy=loadDiagnosticSnapshot(noDump,ini);
    if (Object.keys(legacy.objFormConfig).length!==12) throw Error('legacy form config');
    applyDiagnosticConfiguration(legacy.objFormConfig,state,get);
    if (get('Edit154').Text!=='579' || get('CheckBox267').Caption!=='local PWM') throw Error('legacy overwrite');
    const invalidRadio=loadDiagnosticSnapshot({...noDump,objConfig:{...noDump.objConfig,RadioGroup9:255}},ini);
    if (invalidRadio.objConfig.RadioGroup9!==255 || invalidRadio.objFormConfig.RadioGroup9.ItemIndex!==-1) throw Error('legacy radio');
    const a=View_SKU_CFG(objDependencyDemo.DumpMOT.slice(0,176),8,raw.objConfig);
    if (a.Edit169.Text!=='4200' || a.Edit170!==undefined) throw Error('truncated word');
    applyDiagnosticConfiguration(a,state,get);
    if (get('Edit170').Text!=='123' || get('Edit154').Text!=='') throw Error('mixed total');
    const old=View_SKU_CFG(objDependencyDemo.DumpMOT,3,raw.objConfig);
    for (const n of ['CheckBox299','CheckBox357','Edit69','Edit63','Edit97','Edit99'])
        if (Object.hasOwn(old,n)) throw Error('Tip_Block 3 DSC guard: ' + n);
}`, objBrowserContext);
console.log('1.5.0 partial, legacy and old-block configuration passed');

// Every bit in the selected View_SKU_CFG switch groups is checked individually.
// Other bits must not accidentally enable the target component.
vm.runInContext(`{
    const arr = [
        [151,2,115],[161,128,131],[179,1,136],[179,16,140],[242,8,158],[252,4,166],[266,4,174],
        [275,32,208],[275,64,209],[288,2,212],[288,32,216],[288,128,218],[290,64,225],
        [303,2,228],[303,16,232],[303,32,233],[309,8,239],[309,32,241],[317,64,257],
        [323,8,263],[323,16,264],[323,32,265],[323,128,269],[329,1,267],[329,128,274],
        [335,16,288],[339,4,293],[339,8,294],[340,16,302],[342,32,328]
    ];
    for (const [nOffset,nMask,nCheck] of arr) {
        const b=new Uint8Array(368), strName='CheckBox'+nCheck;
        b[nOffset]=255^nMask;
        if (View_SKU_CFG(b,8,{})[strName].Checked) throw Error(strName + ' mask off');
        b[nOffset]=nMask;
        if (!View_SKU_CFG(b,8,{})[strName].Checked) throw Error(strName + ' mask on');
        if (Object.hasOwn(View_SKU_CFG(b.slice(0,nOffset),8,{}),strName)) throw Error(strName + ' missing byte');
    }
}`, objBrowserContext);
console.log('1.5.0 configuration address and bit-mask tests passed');

vm.runInContext(`{
    const store = new ComponentState(forms), get = n => store.properties('Form1',n);
    registerMainLocalEvents((_,n)=>get(n),()=>parseIni(''));
    const button = {dataset:{},matches:()=>true,querySelector:()=>null};
    store.mountTabButton('Form1','TabSheet8',button);
    const fire = (s,active) => EventRegistry.dispatch('Form1',s,null,{strActivePage:active});
    fire('TabSheet8Enter');
    if (!get('TabSheet8').Highlighted || button.dataset.vclHighlighted!=='true') throw Error('tab enter');
    fire('PageControl2Change','TabSheet18'); fire('PageControl4Change','TabSheet20');
    if (!get('TabSheet18').Highlighted || !get('TabSheet20').Highlighted || get('TabSheet19').Highlighted) throw Error('nested ESP');
    fire('PageControl4Change','TabSheet19');
    if (!get('TabSheet19').Highlighted || get('TabSheet20').Highlighted) throw Error('nested change');
    fire('PageControl2Change','TabSheet22'); fire('PageControl5Change','TabSheet32');
    if (get('TabSheet18').Highlighted || !get('TabSheet22').Highlighted || !get('TabSheet32').Highlighted) throw Error('nested Expert');
    get('ts1').Enabled=false; fire('PageControl5Change','ts1');
    if (get('ts1').Highlighted || get('TabSheet32').Highlighted) throw Error('disabled highlight');
    fire('TabSheet8Exit');
    for(const n of ['TabSheet8','TabSheet18','TabSheet19','TabSheet20','TabSheet22','TabSheet32','ts1'])
        if(get(n).Highlighted) throw Error(n+' exit');
    if (button.dataset.vclHighlighted!=='false') throw Error('tab button exit');
    get('Button64').Enabled=false;
    if (!fire('Edit264Enter') || get('Button64').Enabled) throw Error('commented focus handler');
}`, objBrowserContext);
console.log('1.5.0 tab lifecycle and local focus handlers passed');

// A simulated read decodes and publishes the same configuration as JSON import.
// Later error polling must never implicitly call the form application routine.
objBrowserContext.setTimeout = setTimeout;
objBrowserContext.clearTimeout = clearTimeout;
vm.runInContext(`(async () => {
    const d = objDependencyDemo, ini=parseIni('');
    const iso = new TFormISO(createDiagnosticSimulator(d));
    const ram = await iso.RAMMOTLoad(0x8000,0x8000+d.DumpMOT.length);
    const r = loadDiagnosticSnapshot({...d,DumpMOT:Array.from(ram)},ini);
    const initial = loadDiagnosticSnapshot(d,ini);
    if (JSON.stringify(r.objFormConfig)!==JSON.stringify(initial.objFormConfig)) throw Error('read form configuration');
    const store=new ComponentState(forms), get=n=>store.properties('Form1',n), state={Com_Connected_F:false};
    applyDiagnosticConfiguration(initial.objFormConfig,state,get);
    get('Edit169').Text='77';
    const later=await acquireDiagnosticSnapshot(iso,d,ini);
    if(get('Edit169').Text!=='77' || later.objFormConfig.Edit169.Text!=='4200') throw Error('poll isolation');
    applyDiagnosticConfiguration(r.objFormConfig,state,get);
    if(get('Edit169').Text!=='4200' || get('Edit154').Text!=='6000') throw Error('explicit reread');
})()`, objBrowserContext).then(()=>console.log('1.5.0 simulated configuration reread and polling isolation passed')).catch(e=>{console.error(e);process.exitCode=1;});

// Exercise the actual navigation dispatcher from UI.js on a minimal mounted tree
// (the DOM rendering itself still requires browser acceptance).
{
    const strUI = fs.readFileSync(path.join(__dirname, '..', 'UI.js'), 'utf8');
    const strTree = strUI.match(/    function dispatchPageTree\(elPage\) \{[\s\S]*?\n    \}/)[0];
    const calls = [];
    const c = vm.createContext({EventRegistry:{dispatch:(_f,n,s)=>calls.push([n,s.dataset.activePage])}});
    vm.runInContext(strTree,c);
    const page = (name,children=[])=>({dataset:{component:name},children});
    const control = (n,a,children)=>({dataset:{pageControl:'true',pageChange:n,activePage:a},children});
    const root=page('TabSheet8',[control('PageControl2Change','TabSheet18',[
        page('TabSheet18',[control('PageControl4Change','TabSheet20',[page('TabSheet20')])]),
        page('TabSheet22',[control('PageControl5Change','TabSheet27',[page('TabSheet27')])])
    ])]);
    c.root=root;
    vm.runInContext('dispatchPageTree(root)',c);
    assert.deepEqual(calls,[['PageControl2Change','TabSheet18'],['PageControl4Change','TabSheet20']]);
    calls.length=0;
    root.children[0].dataset.activePage='TabSheet22';
    vm.runInContext('dispatchPageTree(root)',c);
    assert.deepEqual(calls,[['PageControl2Change','TabSheet22'],['PageControl5Change','TabSheet27']]);
    assert.equal((strUI.match(/synchronizeConfiguration\(objData\);/g)||[]).length,2);
    assert.match(strUI,/if \(n\.props\.OnExit\) EventRegistry\.dispatch\("Form1", n\.props\.OnExit, dialog\)/);
    assert.match(strUI,/if \(p\.OnChange\) EventRegistry\.dispatch\(strForm, p\.OnChange, e\);/);
    console.log('1.5.0 UI configuration and navigation wiring passed');
}

// 1.6.0: reference cases extracted from the active Pascal statements, with
// expected arithmetic computed independently. Test each flag at its source byte
// and each direct numeric expression across two different complete memory images.
objBrowserContext.objSkuReference = JSON.parse(fs.readFileSync(path.join(__dirname,'sku-direct-reference.json'),'utf8'));
vm.runInContext(`{
    const {bits,cases}=objSkuReference;
    for (const {offset,mask,component,guard} of bits) {
        const b=new Uint8Array(offset+1);
        b[offset]=mask;
        if (View_SKU_CFG(b,8,{})[component]?.Checked!==true)
            throw Error(component+' on at '+offset);
        b[offset]=255^mask;
        if (View_SKU_CFG(b,8,{})[component]?.Checked!==false)
            throw Error(component+' off at '+offset);
        if (guard && Object.hasOwn(View_SKU_CFG(b,3,{}),component))
            throw Error(component+' forbidden DSC branch');
        // CheckBox163 has an older assignment at 252 and another one at 342.
        if (!(offset===342 && component==='CheckBox163') &&
            Object.hasOwn(View_SKU_CFG(b.slice(0,offset),8,{}),component))
            throw Error(component+' read from absent byte');
    }
    const b=new Uint8Array(368); b[252]=2; b[342]=0;
    if (!View_SKU_CFG(b.slice(0,342),8,{}).CheckBox163.Checked ||
        View_SKU_CFG(b,8,{}).CheckBox163.Checked) throw Error('last CheckBox163 assignment');
    for (const {DumpMOT,expected} of cases) {
        const v=View_SKU_CFG(DumpMOT,8,{});
        const old=View_SKU_CFG(DumpMOT,3,{});
        for(const [n,{Text,offsets,guard}] of Object.entries(expected)) {
            if(v[n]?.Text!==Text) throw Error(n+' expected '+Text+', got '+v[n]?.Text);
            if(guard ? Object.hasOwn(old,n) : old[n]?.Text!==Text) throw Error(n+' old block scope');
            const partial=View_SKU_CFG(DumpMOT.slice(0,Math.max(...offsets)),8,{});
            if(Object.hasOwn(partial,n)) throw Error(n+' missing byte');
        }
    }
}`,objBrowserContext);
console.log('1.6.0 Delphi direct reference: 231 bit assignments and 215 numeric fields passed');

// Full synthetic snapshot (test data only) and independent expected values.
objBrowserContext.objFullSkuDemo=JSON.parse(fs.readFileSync(path.join(__dirname,'../examples/diagnostic-full-config-demo.json'),'utf8'));
vm.runInContext(`{
    const raw=objFullSkuDemo, ini=parseIni('');
    const data=loadDiagnosticSnapshot(raw,ini), v=data.objFormConfig;
    const added=['Edit259','Edit260','Edit261','Edit262','Edit263','Edit265'];
    if(Object.keys(v).filter(n=>!added.includes(n)).length!==491 || Object.keys(v).length!==497)
        throw Error('full form component count: '+Object.keys(v).length);
    for (const n of added) if(v[n]?.Text!==(n==='Edit265'?'0':'')) throw Error('erased VIN '+n);
    const store=new ComponentState(forms), get=n=>store.properties('Form1',n);
    const local={Com_Connected_F:false};
    applyDiagnosticConfiguration(v,local,get);
    for(const [n,t] of Object.entries({
        Edit26:'100',Edit27:'1.05',Edit21:'96',Edit22:'1.00',Edit174:'80',Edit175:'0.95',
        SpinEdit1:'85',SpinEdit2:'45',Edit23:'12',Edit24:'17',Edit25:'13',Edit28:'19',
        Edit33:'38',Edit34:'7941',Edit36:'1',Edit37:'13',Edit39:'211',
        Edit48:'128.00',Edit49:'4.00',Edit53:'2.00',Edit54:'-0.50',Edit59:'0.25',
        Edit52:'3.5',Edit60:'2511.0',Edit79:'140',Edit75:'11',Edit280:'4.0',Edit282:'3.0',
        Edit125:'2400',Edit295:'44',Edit296:'9',Edit297:'17',Edit163:'4.0',Edit164:'0.25',Edit165:'7',
        Edit195:'42',Edit351:'6.0',Edit463:'2.5',Edit142:'42',
        Edit169:'4200',Edit170:'1800',Edit154:'6000'
    }))if(get(n).Text!==t)throw Error(n+' expected '+t+', got '+get(n).Text);
    for(const [n,i] of Object.entries({RadioGroup1:2,RadioGroup2:1,RadioGroup3:0,RadioGroup4:1,RadioGroup5:0,
        RadioGroup6:1,RadioGroup7:5,RadioGroup8:0,RadioGroup9:0,ComboBox5:2,ComboBox6:1,ComboBox7:2,rg5:1,RadioGroup11:4}))
        if(get(n).ItemIndex!==i) throw Error(n+' expected index '+i+', got '+get(n).ItemIndex);
    if(!get('CheckBox168').Checked || get('CheckBox168').Caption!=='Emul  Ax Ay' || get('Button1').Enabled ||
        local.Com_Connected_F || data.Com_Connected_F) throw Error('caption or write guard');
    // Every mapped property matches a real DFM type; deferred mounts and mounted
    // setters must not throw (radios additionally check their actual item count).
    const map=new Map();
    const walk=n=>{map.set(n.name,n);n.children.forEach(walk);}; walk(forms.Form1);
    const mock=(n,p)=>{
        const t=n.type, opt=(n.props['Items.Strings']||'').split('\\n').filter(s=>s.includes("'")||s.includes('#'));
        const radios=opt.map(()=>({checked:false}));
        const input={checked:false,value:'',selectedIndex:-1,tagName:t==='TComboBox'?'SELECT':'INPUT'};
        const caption={textContent:''};
        const el={isConnected:true,dataset:{radioGroup:t==='TRadioGroup'?'true':''},style:{},children:[],
            hasAttribute:()=>false,querySelector:s=>s.includes('caption')?caption:t==='TCheckBox'?input:null,
            querySelectorAll:()=>radios,matches:()=>['TEdit','TMaskEdit','TSpinEdit','TComboBox'].includes(t),
            value:'',selectedIndex:-1,tagName:input.tagName,hidden:false,inert:false};
        if(t==='TComboBox') el.selectedIndex=-1;
        return el;
    };
    for(const [n,p] of Object.entries(v)) {
        const obj=map.get(n); if(!obj)throw Error('unknown mapped component '+n);
        const t=obj.type;
        for(const k of Object.keys(p)){
            if(k==='Text'&&!['TEdit','TMaskEdit','TSpinEdit'].includes(t))throw Error(n+' Text');
            if((k==='Checked'||k==='Caption')&&t!=='TCheckBox')throw Error(n+' '+k);
            if(k==='ItemIndex'&&!['TRadioGroup','TComboBox'].includes(t))throw Error(n+' ItemIndex');
        }
        store.mount('Form1',n,mock(obj,p));
    }
    applyDiagnosticConfiguration(v,local,get);
    if(get('Edit154').Text!=='6000'||get('CheckBox168').Caption!=='Emul  Ax Ay')throw Error('mounted reload');
}`,objBrowserContext);
console.log('1.6.0 baseline 491 + 1.7.0 six VIN/SetCod components and deferred mount passed');

// Source's case tables, erased-byte branch, and invalid radio values.
vm.runInContext(`{
    const a=new Uint8Array(368), view=()=>View_SKU_CFG(a,8,{});
    for(let i=1;i<=12;i++){a[33]=i;if(view().RadioGroup7.ItemIndex!==i-1)throw Error('ABS config '+i);}
    a[33]=255;if(view().RadioGroup7.ItemIndex!==5)throw Error('legacy ABS 255');
    a[33]=0;if(Object.hasOwn(view(),'RadioGroup7'))throw Error('undefined ABS code');
    a[30]=255;let v=view();
    if(v.RadioGroup5.ItemIndex!==0||v.CheckBox95.Checked||Object.hasOwn(v,'CheckBox79'))throw Error('erased Def_Config_3');
    a[30]=127;v=view();
    for(const n of [95,126,127,79,94,133])if(!v['CheckBox'+n].Checked)throw Error('Def_Config_3 '+n);
    a[340]=3;a[341]=7;v=view();
    if(v.rg5.ItemIndex!==-1||v.RadioGroup11.ItemIndex!==-1)throw Error('out of range radio');
    for(const [b,i] of [[0,2],[4,0],[8,1],[12,-1]]){a[36]=b;if(view().RadioGroup9.ItemIndex!==i)throw Error('trailer index');}
    for(const [b,i] of [[0,1],[128,0],[64,2]]){a[0]=b;if(view().RadioGroup1.ItemIndex!==i)throw Error('motor index');}
    a[0]=192;if(Object.hasOwn(view(),'RadioGroup1'))throw Error('undefined motor mode');
    v=View_SKU_CFG(a,8,{RadioGroup1:2,RadioGroup9:0,CheckBox49:true});
    if(v.RadioGroup1.ItemIndex!==2||v.RadioGroup9.ItemIndex!==0||!v.CheckBox49.Checked)throw Error('explicit config priority');
}`,objBrowserContext);
console.log('1.6.0 ABS, motor, trailer and legacy case tables passed');

// Zero denominators, signed words, isolated clock and partial words.
vm.runInContext(`{
    const a=objFullSkuDemo.DumpMOT.slice();
    const v=View_SKU_CFG(a,8,{},parseIni(''),1000000);
    const w=View_SKU_CFG(a,8,{},parseIni(''),500000);
    if(v.Edit27.Text!=='1.05'||w.Edit27.Text!=='2.10'||v.Edit22.Text!=='1.00'||w.Edit22.Text!=='2.00')throw Error('clock scale');
    if(View_SKU_CFG(a,8,{}).Edit27.Text!==v.Edit27.Text)throw Error('Delphi default clock');
    for(const n of [37,38,41,42,77,78])a[n]=0;
    const zero=View_SKU_CFG(a,8,{});
    for(const n of ['Edit48','Edit50','Edit73'])if(Object.hasOwn(zero,n))throw Error(n+' zero denominator');
    if(Object.hasOwn(View_SKU_CFG(a.slice(0,5),8,{}),'Edit27'))throw Error('partial wheel word');
    if(Object.hasOwn(View_SKU_CFG(a.slice(0,213),8,{}),'Edit54'))throw Error('partial signed word');
    const p=View_SKU_CFG(a,3,{});
    if(Object.hasOwn(p,'Edit48')||Object.hasOwn(p,'Edit60')||Object.hasOwn(p,'CheckBox55')||p.Edit125.Text!=='2400')throw Error('DSC block guard');
    for(const SpeedConst of [-1,1.5,0x1000000,'1000000']) {
        let rejected=false;
        try{loadDiagnosticSnapshot({...objFullSkuDemo,SpeedConst},parseIni(''));}catch(e){rejected=true;}
        if(!rejected)throw Error('invalid SpeedConst accepted');
    }
}`,objBrowserContext);
console.log('1.6.0 wheel clock, signed geometry, missing words and numeric guards passed');

// INI profile identification must never replace the raw loaded pneumatic
// coefficients. Only a user-triggered ComboBox6Change applies INI defaults.
vm.runInContext(`{
    const ini=parseIni('[TipPnevmo1]\\nKUI=38\\nU0HI=31\\n[TipPnevmo2]\\nKUI=38\\nU0HI=31\\n[Kpress1]\\nK_Exhaust_Front=12\\nK_Inject_Front=8\\n[Kpress2]\\nK_Exhaust_Rear=13\\nK_Inject_Rear=9');
    const s=new ComponentState(forms),get=n=>s.properties('Form1',n),state={Com_Connected_F:false};
    registerMainLocalEvents((_,n)=>get(n),()=>ini);
    if(get('SpinEdit1').Text!=='40'||get('SpinEdit2').Text!=='35')throw Error('DFM SpinEdit.Value defaults');
    const d=loadDiagnosticSnapshot(objFullSkuDemo,ini);
    applyDiagnosticConfiguration(d.objFormConfig,state,get);
    if(get('ComboBox4').ItemIndex!==2||get('ComboBox6').ItemIndex!==1||get('ComboBox7').ItemIndex!==2||
        get('Edit24').Text!=='17'||get('Edit28').Text!=='19')throw Error('profile detection changed dump coefficients');
    EventRegistry.dispatch('Form1','ComboBox6Change',null);
    if(get('Edit24').Text!=='8'||get('Edit28').Text!=='9'||d.objFormConfig.Edit24.Text!=='17')throw Error('manual profile');
    get('ComboBox6').ItemIndex=0;get('Edit23').Text='99';EventRegistry.dispatch('Form1','ComboBox6Change',null);
    if(get('Edit23').Text!=='99'||get('Button1').Enabled)throw Error('undefined profile');
}`,objBrowserContext);
console.log('1.6.0 pneumatic profile detection, manual handler and SpinEdit defaults passed');

// Explicit simulator reread uses exactly the same decoder and profile INI;
// the returned data must not mutate a locally edited form or the source JSON.
vm.runInContext(`(async()=>{
    const raw=objFullSkuDemo, before=JSON.stringify(raw);
    const ini=parseIni('[TipPnevmo1]\\nKUI=38\\nU0HI=31');
    const first=loadDiagnosticSnapshot(raw,ini);
    const s=new ComponentState(forms),get=n=>s.properties('Form1',n),state={Com_Connected_F:false};
    applyDiagnosticConfiguration(first.objFormConfig,state,get);
    get('Edit24').Text='99';get('Edit295').Text='88';
    const iso=new TFormISO(createDiagnosticSimulator(raw));
    const poll=await acquireDiagnosticSnapshot(iso,raw,ini);
    if(get('Edit24').Text!=='99'||get('Edit295').Text!=='88'||poll.objFormConfig.Edit24.Text!=='17')
        throw Error('diagnostic polling altered form');
    const bytes=await iso.RAMMOTLoad(0x8000,0x8000+raw.DumpMOT.length);
    await iso.CalibrState(0x8000,bytes);
    const second=loadDiagnosticSnapshot({...raw,DumpMOT:Array.from(bytes)},ini);
    if(JSON.stringify(first.objFormConfig)!==JSON.stringify(second.objFormConfig))
        throw Error('RAM configuration differs from JSON');
    applyDiagnosticConfiguration(second.objFormConfig,state,get);
    if(get('Edit24').Text!=='17'||get('Edit295').Text!=='44'||get('ComboBox4').ItemIndex!==1||
        get('Button1').Enabled||JSON.stringify(raw)!==before)throw Error('reread or snapshot isolation');
})()`, objBrowserContext).then(()=>console.log('1.6.0 full simulator reread and snapshot isolation passed')).catch(e=>{console.error(e);process.exitCode=1;});

// 1.7.0: source offsets/segments and genuinely incomplete memory images.
objBrowserContext.objVinDemo=JSON.parse(fs.readFileSync(path.join(__dirname,'../examples/diagnostic-vin-demo.json'),'utf8'));
objBrowserContext.objVinFail=JSON.parse(fs.readFileSync(path.join(__dirname,'../examples/diagnostic-vin-fail-demo.json'),'utf8'));
vm.runInContext(`{
    const raw=objVinDemo, before=JSON.stringify(raw);
    const d=loadDiagnosticSnapshot(raw,parseIni('')), v=d.objVehicle, c=d.objFormConfig;
    for(const [n,t] of Object.entries({Vehicle_VIN:'Y3M1234ABT0000001',VIN_Manuf:'Y3M',VIN_Model:'1234',
        VIN_Engine:'AB',VIN_Year:'T',VIN_Num:'0000001',Vehicle_Modification:'-TEST170',SetCod:7}))
        if(v[n]!==t)throw Error(n+' '+v[n]);
    for(const [n,t] of Object.entries({Edit262:'Y3M',Edit259:'1234',Edit260:'AB',Edit263:'T',Edit261:'0000001',Edit265:'7'}))
        if(c[n]?.Text!==t)throw Error(n);
    for(const n of [0,59,224,225,239,240]){
        const partial=raw.DumpMOT.slice(0,n);
        const z=View_SKU_CFG(partial,8,{});
        for(const e of [259,260,261,262,263,265])if(Object.hasOwn(z,'Edit'+e))throw Error('partial VIN '+n+' '+e);
    }
    const p=View_SKU_CFG(raw.DumpMOT.slice(0,241),3,{});
    if(p.Edit262.Text!=='Y3M'||Object.hasOwn(p,'Edit265'))throw Error('complete VIN without code');
    if(decodeVehicleIdentification(raw.DumpMOT.slice(0,359)).Vehicle_Modification!==undefined)throw Error('partial modification');
    if(decodeVehicleIdentification(raw.DumpMOT.slice(0,360)).Vehicle_Modification!=='-TEST170')throw Error('complete modification');
    for(const n of [0,255,31,97]){
        const b=raw.DumpMOT.slice(); b.fill(n,224,241);
        const x=decodeVehicleIdentification(b);
        if(x.Vehicle_VIN!==''||x.Vehicle_VIN_Data.length!==17)throw Error('bad VIN '+n);
    }
    const b=raw.DumpMOT.slice(); b.splice(348,12,45,204,238,228,255,0,0,0,0,0,0,0);
    if(decodeVehicleIdentification(b).Vehicle_Modification!=='-Модя')throw Error('CP1251 modification');
    b.fill(255,348,360);
    if(decodeVehicleIdentification(b).Vehicle_Modification!=='')throw Error('erased modification');
    v.Vehicle_VIN_Data[0]=0;
    if(JSON.stringify(raw)!==before||d.Com_Connected_F||!d.bOfflineSnapshot)throw Error('snapshot mutation');
}`,objBrowserContext);
console.log('1.7.0 VIN/SetCod offsets, missing bytes, CP1251 and isolation passed');

vm.runInContext(`{
    const raw=objVinDemo, form=new TForm1();
    const load=(arr,flag=3)=>{form.objData={bOfflineSnapshot:true,objVehicle:decodeVehicleIdentification(arr),DSC_Flags4s:flag};return form.ViewInfo();};
    const b=raw.DumpMOT.slice();
    const objCases={NAE:['MazIran Co (IR) Иран','MazIran '],XTM:['МАЗ АО (BLR)','МАЗ '],Y3M:['МАЗ АО (BLR)','МАЗ '],
        Y6D:['ЗАЗ ЗАО Украина','МАЗ ЗАЗ '],Y3F:['ОАО МЗКТ (BLR)','МЗКТ '],Y3K:['ОАО МЗКТ (BLR)','МЗКТ '],
        Y3J:['BKM HOLDING (BLR) ','BKM '],Y3N:['СП ЗАО МАЗ-МАН (BLR) ','МАЗ-МАН ']};
    for(const [wmi,[name,prefix]] of Object.entries(objCases)){
        b.splice(224,3,...Array.from(wmi,c=>c.charCodeAt(0)));
        const l=load(b);
        if(l.Label38!==name||l.Label32!==prefix+'1234-AB')throw Error(wmi);
    }
    for(const [year,char] of Array.from('HJKLMNPRSTVWXY123456789ABCDEFG').entries()){
        b[233]=char.charCodeAt(0);
        if(load(b).Label39!==String(2017+year))throw Error('year '+char);
    }
    b[233]=73; b.splice(224,3,65,66,67);
    let l=load(b);
    if(l.Label38!=='Нет информации.'||l.Label39!=='Нет информации.'||l.Label32!=='Нет информации.')throw Error('unknown values stale');
    b.fill(65,348,360);if(load(b).Label643!=='')throw Error('modification without dash');
    for(const [code,t] of [[0,'Не выполнен'],[1,'Выполнен код 001'],[7,'Выполнен код 007'],[99,'Выполнен код 099'],[100,'Выполнен код 100'],[254,'Выполнен код 254'],[255,'Не выполнен']]){
        b[241]=code;l=load(b);
        if(l.Label514!==t||form.ViewVIN().objColors.Label514!==([0,255].includes(code)?'clred':'clbtnface'))throw Error('SetCod '+code);
    }
    b[241]=7;
    for(const [i,n] of [[224,3],[227,4],[233,1],[234,7]]){
        const x=b.slice();x.fill(48,i,i+n);
        if(load(x).Label514!=='Не выполнен')throw Error('zero segment '+i);
    }
    b[231]=b[232]=48;if(load(b).Label514!=='Выполнен код 007')throw Error('Delphi engine zero allowed');
    for(const [n,t] of [[0,'Не выполнена'],[1,'Не выполнена'],[2,'Не выполнена'],[3,'Выполнена'],[255,'Выполнена']]){
        if(load(b,n).Label520!==t)throw Error('flag '+n);
    }
    form.objData={bOfflineSnapshot:true,objVehicle:decodeVehicleIdentification(b)};
    if(form.ViewInfo().Label520!=='Нет информации.'||form.ViewVIN().objColors.Label520!=='clbtnface')throw Error('flag absent');
    form.objData={};
    l=form.ViewInfo();
    if(l.Label33!=='Нет информации.'||l.Label643!==''||form.ViewVIN().objColors.Label514!=='clbtnface')throw Error('close reset');
}`,objBrowserContext);
console.log('1.7.0 ViewVIN manufacturer/year/code/calibration and reset passed');

vm.runInContext(`{
    const cases=[[1,3,1],[2,12,12],[3,15,12],[4,15,13],[5,15,7],[6,15,15],
        [7,63,13],[8,63,15],[9,63,29],[10,63,61],[11,63,31],[12,63,63]];
    const b=Array(59).fill(0);
    for(const [code,s,m] of cases){
        b[33]=code;b[31]=s;b[32]=m|192;
        const c=checkConfig_Fail(b);
        if(c.Config_Fail!==false||c.Sens_Config!==s||c.Mod_Config!==m)throw Error('matching case '+code);
        b[31]=s^1;if(!checkConfig_Fail(b).bSensorMismatch)throw Error('sensor '+code);
        b[31]=s;b[32]=m^1;if(!checkConfig_Fail(b).bModMismatch)throw Error('modulator '+code);
    }
    b[31]=b[32]=b[33]=255;
    if(!checkConfig_Fail(b).Config_Fail||!checkConfig_Fail(b).bModMismatch)throw Error('Delphi 255');
    b[33]=0;if(checkConfig_Fail(b).Config_Fail!==null||checkConfig_Fail(b.slice(0,33)).Config_Fail!==null||
        checkConfig_Fail(undefined).Config_Fail!==null)throw Error('unknown config');
    const f=new TForm1();f.objData=loadDiagnosticSnapshot(objVinFail,parseIni(''));
    if(f.objData.objConfigCheck.Config_Fail!==true||!f.ViewConfig_Fail().includes('не совпадают')||
        f.ViewInfo().Label514!=='Не выполнен'||f.ViewInfo().Label520!=='Не выполнена'||
        f.ViewInfo().Label33!=='Нет информации.'||f.ViewInfo().Label643!=='')throw Error('fail fixture');
    f.objData=loadDiagnosticSnapshot(objVinDemo,parseIni(''));
    if(f.objData.objConfigCheck.Config_Fail!==false||!f.ViewConfig_Fail().includes('совпадают')||f.ViewInfo().Label514!=='Выполнен код 007')throw Error('new snapshot did not reset');
    f.objData={};if(f.ViewConfig_Fail()!=='')throw Error('config cleared');
    for(const n of [-1,256,1.5,'3',null]){
        let ok=false;try{loadDiagnosticSnapshot({...objVinDemo,DSC_Flags4s:n},parseIni(''));}catch(e){ok=e.message==='DSC_Flags4s';}
        if(!ok)throw Error('flag validation '+n);
    }
}`,objBrowserContext);
console.log('1.7.0 Config_Fail all Delphi cases, flags and fixtures passed');

vm.runInContext(`{
    const s=new ComponentState(forms),get=n=>s.properties('Form1',n);
    registerMainLocalEvents((_,n)=>get(n),()=>parseIni(''));
    if(get('GroupBox153').Visible||get('Button64').Enabled)throw Error('initial VIN panel');
    for(const name of ['Label21Click','Label513Click']){
        if(!EventRegistry.dispatch('Form1',name,null)||!get('GroupBox153').Visible||!get('GroupBox152').Visible||
           get('Button64').Enabled||get('Edit264').Enabled)throw Error('read-only access '+name);
        if(EventRegistry.dispatch('Form1','Button64Click',null))throw Error('physical save registered');
        EventRegistry.dispatch('Form1','Button73Click',null);
        if(get('GroupBox153').Visible)throw Error('close');
    }
    const el={dataset:{},style:{},matches:()=>false,querySelector:()=>null};
    const p=componentProperties(el);p.Color='clred';
    if(el.style.backgroundColor!=='red')throw Error('red color');
    p.Color='clbtnface';if(el.style.backgroundColor!=='')throw Error('reset color');
    p.Color='claqua';if(el.style.backgroundColor!=='aqua')throw Error('previous aqua color');
}`,objBrowserContext);
console.log('1.7.0 VIN panel event, disabled write and status colors passed');

vm.runInContext(`(async()=>{
    const ini=parseIni(''), raw=objVinDemo, before=JSON.stringify(raw);
    const a=loadDiagnosticSnapshot(raw,ini);
    const s=new ComponentState(forms),get=n=>s.properties('Form1',n),state={Com_Connected_F:false};
    applyDiagnosticConfiguration(a.objFormConfig,state,get);
    get('Edit259').Text='9999';get('Edit265').Text='42';
    const iso=new TFormISO(createDiagnosticSimulator(raw));
    const b=await acquireDiagnosticSnapshot(iso,raw,ini);
    if(get('Edit259').Text!=='9999'||get('Edit265').Text!=='42'||b.objFormConfig.Edit259.Text!=='1234'||
        b.DSC_Flags4s!==3||b.Com_Connected_F)throw Error('poll changes local values');
    const arr=await iso.RAMMOTLoad(0x8000,0x8000+raw.DumpMOT.length);
    const c=loadDiagnosticSnapshot({...raw,DumpMOT:Array.from(arr)},ini);
    applyDiagnosticConfiguration(c.objFormConfig,state,get);
    if(get('Edit259').Text!=='1234'||get('Edit265').Text!=='7'||get('Button64').Enabled||
        JSON.stringify(raw)!==before)throw Error('reload restores');
})()`,objBrowserContext).then(()=>console.log('1.7.0 VIN simulator poll/reread isolation passed')).catch(e=>{console.error(e);process.exitCode=1;});

// Actual refreshMainDiagnostic wiring with absent and mounted DataSheet.
{
    const source=fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8');
    const start=source.indexOf('function refreshMainDiagnostic()');
    const end=source.indexOf('        let objSession = null;',start);
    if(start<0||end<0)throw Error('refreshMainDiagnostic missing');
    objBrowserContext.strRefreshVIN=source.slice(start,end);
    objBrowserContext.arrSensOscSelected=Array(6).fill(true);
    objBrowserContext.fnRefreshOscSelectors=()=>{};
    vm.runInContext(`{
        const Form1=new TForm1(),objErrorForm={objData:{}};
        const pageOverlays=new Map(),mapLabels=new Map(),mapStatus=new Map();
        const $=n=>{if(!mapStatus.has(n))mapStatus.set(n,{textContent:''});return mapStatus.get(n);};
        const fn=Function('Form1','objErrorForm','pageOverlays','$',strRefreshVIN+'; return refreshMainDiagnostic;')(Form1,objErrorForm,pageOverlays,$);
        objErrorForm.objData=loadDiagnosticSnapshot(objVinDemo,parseIni(''));
        fn();
        if(!$('configCheckStatus').textContent.includes('совпадают'))throw Error('deferred config status');
        pageOverlays.set('DataSheet',{querySelector(s){
            const n=s.slice(17,-2);
            if(!mapLabels.has(n))mapLabels.set(n,{children:[],dataset:{},style:{},matches:()=>false,querySelector:()=>null,hasAttribute:()=>false,textContent:''});
            return mapLabels.get(n);
        }});
        fn();
        const label=n=>mapLabels.get(n);
        if(label('Label33').textContent!=='Y3M1234ABT0000001'||label('Label643').textContent!=='-TEST170'||
           label('Label32').style.width!=='119px'||label('Label643').style.left!=='249px'||
           label('Label514').style.backgroundColor!=='')throw Error('mounted VIN');
        objErrorForm.objData=loadDiagnosticSnapshot(objVinFail,parseIni(''));fn();
        if(label('Label514').style.backgroundColor!=='red'||label('Label520').style.backgroundColor!=='red'||
           label('Label643').textContent!==''||label('Label32').style.width!=='216px'||
           !$('configCheckStatus').textContent.includes('не совпадают'))throw Error('mounted fail');
        objErrorForm.objData={};fn();
        if(label('Label514').textContent!=='Нет информации.'||label('Label514').style.backgroundColor!==''||
           $('configCheckStatus').textContent!=='')throw Error('mounted reset');
    }`,objBrowserContext);
    if(!fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').includes('id="configCheckStatus"'))throw Error('missing HTML status');
    console.log('1.7.0 actual UI refresh, deferred mount and reset wiring passed');
}

// 1.8.0: independent raw fixtures for both active ViewInfo firmware branches.
objBrowserContext.objInfoDemo=JSON.parse(fs.readFileSync(path.join(__dirname,'../examples/diagnostic-viewinfo-demo.json'),'utf8'));
objBrowserContext.objInfoLegacy=JSON.parse(fs.readFileSync(path.join(__dirname,'../examples/diagnostic-viewinfo-legacy-demo.json'),'utf8'));
vm.runInContext(`{
    const f=new TForm1(),ini=parseIni('');
    f.objData=loadDiagnosticSnapshot(objInfoDemo,ini);
    let l=f.ViewInfo();
    for(const [n,t] of Object.entries({Label29:'3.12.7',Label569:'1234ABCD  89ABCDEF',Label34:'12345.6',
        Label93:'789.5',Label627:'Децимальный номер   ABS-TEST-000180',
        Label44:'SS01-180',Label45:'SS02-180',Label46:'SS03-180',Label47:'SS04-180',
        Label52:'MD01-180',Label53:'MD02-180',Label54:'MD03-180',Label55:'MD04-180',Label146:'PK01-180',Label148:'DF01-180',
        Label33:'Y3M1234ABT0000001',Label514:'Выполнен код 007'}))
        if(l[n]!==t)throw Error(n+' expected '+t+', got '+l[n]);
    if(Object.keys(f.objData.objFormConfig).length!==497||f.objData.Com_Connected_F||
       f.objData.objNumbers.Model!=='MODEL-TEST-180'||f.objData.objNumbers.VehNum!=='VEHICLE-TEST180')throw Error('scope / model');
    f.objData=loadDiagnosticSnapshot(objInfoLegacy,ini);l=f.ViewInfo();
    if(l.Label29!=='5.10.8.9'||l.Label569!=='4660  AABBCCDD  10203040')throw Error('legacy '+l.Label29+' '+l.Label569);
    // 7: original ReadFPROT uses new CRC block, ViewInfo still uses legacy fields.
    f.objData=loadDiagnosticSnapshot({...objInfoLegacy,Tip_Block:7},ini);l=f.ViewInfo();
    if(l.Label29!=='5.10.—.9'||l.Label569!=='4660  —  —')throw Error('block 7 branch');
    const g={...objInfoLegacy.objFirmware,V_PO_PA:6,CRC_pgm_MC2:[0,0,0,1],CRC_pgm_MC3:[0,0,0,2]};
    f.objData=loadDiagnosticSnapshot({...objInfoLegacy,Tip_Block:7,objFirmware:g},ini);l=f.ViewInfo();
    if(l.Label29!=='5.10.6.9'||l.Label569!=='4660  00000001  00000002')throw Error('explicit legacy 7');
    // Firmware does not use the bytes 29/33/38 in the configuration memory.
    const b={...objInfoDemo};delete b.objFirmware;
    f.objData=loadDiagnosticSnapshot(b,ini);l=f.ViewInfo();
    if(l.Label29!=='Нет информации.'||l.Label569!=='')throw Error('configuration used as firmware');
    f.objData=loadDiagnosticSnapshot({...objInfoDemo,objFirmware:{CRC32_MC3:[0,1,2,3,4,5,6,7]}},ini);
    l=f.ViewInfo();
    if(l.Label29!=='Нет информации.'||l.Label569!=='00010203  04050607')throw Error('partial firmware');
}`,objBrowserContext);
console.log('1.8.0 ViewInfo modern/legacy firmware and block 7 isolation passed');

vm.runInContext(`{
    const iso=new TFormISO(), f=new TForm1();
    for(const [arr,km,h] of [
        [[0,0,0,0,0,0,0,0],0,0],
        [[0,0,1,0,0,128,0,0],0.1,1],
        [[1,226,64,1,138,192,0,0],12345.6,789.5],
        [[255,255,255,255,255,255,0,0],1677721.5,16777215/128]
    ]){
        const v=iso.RunawayLoad([0,...arr]);
        if(v.Runaway!==km||v.Work_Time!==h)throw Error('RunawayLoad '+arr);
    }
    for(const a of [[0,0,0],[0,256,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,1.5]]){
        let ok=false;try{iso.RunawayLoad(a);}catch(e){ok=e.message==='RunawayLoad';}if(!ok)throw Error('invalid RunawayLoad');
    }
    const b={...objInfoDemo,RunawayLoad:Array(8).fill(0)};
    f.objData=loadDiagnosticSnapshot(b,parseIni(''));
    if(f.ViewInfo().Label34!=='0.0'||f.ViewInfo().Label93!=='0.0')throw Error('explicit zero');
    delete b.RunawayLoad;
    f.objData=loadDiagnosticSnapshot(b,parseIni(''));
    if(f.ViewInfo().Label34!=='Нет информации.'||f.ViewInfo().Label93!=='Нет информации.')throw Error('absent vs zero');
    const e=objInfoDemo.ECUID_Data.slice();e[15]=88;
    f.objData=loadDiagnosticSnapshot({...objInfoDemo,ECUID_Data:e},parseIni(''));
    if(f.objData.Decimal_Number!=='ABS-TEST-000180'||f.objData.ECUID_Data[15]!==88)throw Error('15 of 16');
    for(const v of [0,255]) {
        f.objData=loadDiagnosticSnapshot({...objInfoDemo,ECUID_Data:Array(16).fill(v)},parseIni(''));
        if(f.ViewInfo().Label627!==''||f.ViewInfoVisibility().Label627)throw Error('erased ECUID');
    }
}`,objBrowserContext);
console.log('1.8.0 RunawayLoad big-endian counters and ECUID boundaries passed');

vm.runInContext(`{
    const b=objInfoDemo.DumpEPROM.slice(),ini=parseIni('');
    const n=ReadNumber(b,ini);
    if(Object.keys(n).length!==14||n.NumSS1!=='SS01-180'||n.NumDIF!=='DF01-180'||n.DateSet!=='18122026')throw Error('ReadNumber');
    b.splice(0x480,8,45,204,238,228,255,0,0,0);
    for(const addr of ['1152','$480','0x480']){
        const v=ReadNumber(b,parseIni('[Param]\\nNumSS1='+addr));
        if(v.NumSS1!=='-Модя'||v.NumSS2!=='SS02-180')throw Error('override '+addr);
    }
    for(const addr of ['-1','2041','65535','no','1.5','$ZZ']){
        const v=ReadNumber(b,parseIni('[Param]\\nNumSS1='+addr));
        if(Object.hasOwn(v,'NumSS1'))throw Error('invalid address '+addr);
    }
    if(LoadATEPROMString(b.slice(0,0x437),0x430)!==''||
       LoadATEPROMString(Array(8).fill(255),0)!==''||LoadATEPROMString(Array(8).fill(0),0)!==''||
        decodeDiagnosticText([65,0,66])!=='')throw Error('partial/erased/control');
    const before=JSON.stringify(b);
    ReadNumber(b,ini);
    if(JSON.stringify(b)!==before)throw Error('EEPROM mutated');
}`,objBrowserContext);
console.log('1.8.0 ReadNumber default/INI address, CP1251 and erased bytes passed');

vm.runInContext(`{
    const raw=objInfoDemo,f=new TForm1(),ini=parseIni('');
    const bad=[
        {objFirmware:[]},{objFirmware:null},{objFirmware:{Test_VAR7:[1]}},
        {objFirmware:{CRC32_MC3:[0,0,0,0,0,0,0,256]}},
        {objFirmware:{Adress_Ident:Array(128)}},{objFirmware:{CheckSumRomBlock:Array(8).fill(-1)}},
        {objFirmware:{V_PO_PA:'4'}},{objFirmware:{CRC_pgm_MC2:[0,0,0,NaN]}},
        {RunawayLoad:Array(7).fill(0)},{RunawayLoad:Array(8).fill(1.1)},
        {ECUID_Data:Array(15).fill(65)},{ECUID_Data:Array(16)},{objIdentification:[]}
    ];
    for(const v of bad){
        let ok=false;try{loadDiagnosticSnapshot({...raw,...v},ini);}catch(e){ok=e instanceof RangeError;}
        if(!ok)throw Error('accepted bad '+JSON.stringify(v));
    }
    f.objData=loadDiagnosticSnapshot(raw,ini);
    if(!Object.values(f.ViewInfoVisibility()).every(Boolean))throw Error('populated groups hidden');
    const blank=loadDiagnosticSnapshot(objVinDemo,ini);f.objData=blank;
    const l=f.ViewInfo();
    if(l.Label29!=='Нет информации.'||l.Label569!==''||l.Label627!==''||l.Label44!=='Нет информации.'||
       l.Label93!=='Нет информации.'||Object.values(f.ViewInfoVisibility()).some(Boolean))throw Error('snapshot stale');
    f.objData={bOfflineSnapshot:true,objIdentification:{arrChangeDate:'123'}};
    if(f.ViewInfo().Label31!=='Нет информации.')throw Error('malformed old field');
    f.objData={};
    if(f.ViewInfo().GroupBox6!=='Электронный блок'||Object.values(f.ViewInfoVisibility()).some(Boolean))throw Error('reset group');
}`,objBrowserContext);
console.log('1.8.0 optional record validation, missing values and full display reset passed');

vm.runInContext(`(async()=>{
    const raw=objInfoDemo,before=JSON.stringify(raw),ini=parseIni('');
    const a=loadDiagnosticSnapshot(raw,ini),iso=new TFormISO(createDiagnosticSimulator(raw));
    const b=await acquireDiagnosticSnapshot(iso,raw,ini);
    if(JSON.stringify(a.objFirmware)!==JSON.stringify(b.objFirmware)||JSON.stringify(a.objNumbers)!==JSON.stringify(b.objNumbers)||
        a.Decimal_Number!==b.Decimal_Number||a.Runaway!==b.Runaway||a.Work_Time!==b.Work_Time||b.Com_Connected_F)throw Error('poll changed data');
    const arr=await iso.RAMMOTLoad(0x8000,0x8000+raw.DumpMOT.length);
    const c=loadDiagnosticSnapshot({...raw,DumpMOT:Array.from(arr)},ini);
    if(JSON.stringify(c.objFirmware)!==JSON.stringify(a.objFirmware)||JSON.stringify(c.objNumbers)!==JSON.stringify(a.objNumbers)||
        JSON.stringify(raw)!==before)throw Error('config reread');
    b.ECUID_Data[0]=0;
    if(JSON.stringify(raw)!==before)throw Error('raw ECUID mutation');
})()`,objBrowserContext).then(()=>console.log('1.8.0 simulator reread and snapshot isolation passed')).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`{
    const Form1=new TForm1(),objErrorForm={objData:loadDiagnosticSnapshot(objInfoDemo,parseIni(''))};
    const pageOverlays=new Map(),mapLabels=new Map(),mapStatus=new Map();
    const $=n=>{if(!mapStatus.has(n))mapStatus.set(n,{textContent:''});return mapStatus.get(n);};
    const fn=Function('Form1','objErrorForm','pageOverlays','$',strRefreshVIN+'; return refreshMainDiagnostic;')(Form1,objErrorForm,pageOverlays,$);
    fn();
    pageOverlays.set('DataSheet',{querySelector(s){
        const n=s.slice(17,-2);
        if(!mapLabels.has(n))mapLabels.set(n,{hidden:true,children:[],dataset:{},style:{},matches:()=>false,querySelector:()=>null,hasAttribute:()=>false,textContent:''});
        return mapLabels.get(n);
    }});
    fn();
    const el=n=>mapLabels.get(n);
    if(el('Label29').textContent!=='3.12.7'||el('Label569').style.width!=='188px'||el('Label627').hidden||
       el('GroupBox7').hidden||el('GroupBox8').hidden||el('GroupBox33').hidden||
       el('GroupBox7').style.top!=='140px'||el('GroupBox8').style.top!=='304px'||el('GroupBox33').style.top!=='397px')throw Error('mounted info');
    objErrorForm.objData=loadDiagnosticSnapshot(objVinDemo,parseIni(''));fn();
    if(!el('Label627').hidden||!el('GroupBox7').hidden||!el('GroupBox8').hidden||!el('GroupBox33').hidden||
        el('Label569').textContent!==''||el('Label44').textContent!=='Нет информации.')throw Error('old snapshot');
    objErrorForm.objData={};fn();
    if(el('GroupBox6').textContent!=='Электронный блок'||el('Label34').textContent!=='Нет информации.')throw Error('close');
}`,objBrowserContext);
console.log('1.8.0 actual ViewInfo UI visibility, positions and reset passed');

// 1.9.0: original View_AGS_CFG/View_SAS_CFG offsets from independent synthetic records.
objBrowserContext.objSensorsDemo=JSON.parse(fs.readFileSync(path.join(__dirname,'../examples/diagnostic-ags-sas-demo.json'),'utf8'));
objBrowserContext.objSensorsPartial=JSON.parse(fs.readFileSync(path.join(__dirname,'../examples/diagnostic-sas-partial-demo.json'),'utf8'));
vm.runInContext(`{
    const d=loadDiagnosticSnapshot(objSensorsDemo,parseIni('')),f=new TForm1();f.objData=d;
    const a=f.ViewAGS(),s=f.ViewSAS();
    for(const [n,t] of Object.entries({
        Edit386:'0xDEADBEEF',Edit387:'0x1680120004',Edit392:'W2F184',Edit390:'03.02',Edit388:'0x1234',
        Edit389:'128',Edit391:'1024',Edit393:'AGS-TEST-000190',Edit417:'ICM-TEST',Edit394:'2.4.2026',
        Edit395:'0x1234ABCD',Edit397:'3.12345',Edit396:'12.2026',Edit383:'0x1234ABCD',
        Edit424:'85',Edit407:'1.00',Edit408:'-2.00',Edit409:'0.00',Edit410:'0.50',Edit411:'-1.00',Edit412:'1.50',
        Edit406:'0',Edit413:'1',Edit414:'85',Edit416:'35',Edit415:'42'}))
        if(a[n]?.Text!==t)throw Error('AGS '+n+' expected '+t+' got '+a[n]?.Text);
    for(const [n,t] of Object.entries({
        Edit442:'0x11223344',Edit435:'0x1680120004',Edit436:'W2F184',Edit434:'03.02',Edit433:'0x1234',
        Edit443:'128',Edit444:'1024',Edit432:'SAS-TEST-000190',Edit437:'3.5.2026',Edit438:'0x89ABCDEF',
        Edit440:'4.54321',Edit439:'11.2026',Edit430:'0x89ABCDEF',
        Edit454:'6',Edit447:'65535',Edit448:'321',Edit445:'2',Edit446:'0'}))
        if(s[n]?.Text!==t)throw Error('SAS '+n+' expected '+t+' got '+s[n]?.Text);
    if(a.Label618.Caption!=='42'||s.Label683.Caption!=='9'||d.Com_Connected_F||Object.keys(d.objFormConfig).length!==497)
        throw Error('counter or sign/old config');
    for(let i=0;i<7;i++)if(a['CheckBox'+(320+i)].Checked!==Boolean(85&(1<<i)))throw Error('AGS bit '+i);
    if(!s.CheckBox338.Checked||!s.CheckBox339.Checked)throw Error('SAS bits');
    if(a.Edit413.Color!=='clred'||a.Edit406.Color!=='clwindow'||s.Edit445.Color!=='clred'||
        a.Label640.Color!=='cllime'||s.Label686.Color!=='cllime')throw Error('error colors');
    const q=f.ViewSensorSummary();
    if(!Object.values(q.objVisibility).every(Boolean)||q.objLabels.Label692!=='Децимальный номер AGS-TEST-000190'||
        q.objLabels.Label696!=='Серийный Номер 11.2026.4.54321'||q.objLabels.Label694!=='Версия ПО 2.4.2026  CRC 0x1234ABCD')throw Error('summary');
    if(!f.ViewSensorStatus().includes('AGS: калибровка выполнена; SAS: калибровка не выполнена')||
        !f.ViewSensorStatus().includes('17/34')||f.ViewInfo().Label29!=='3.12.7')throw Error('flags or previous info');
}`,objBrowserContext);
console.log('1.9.0 AGS/SAS source offsets, signed/unsigned words, CRC and summary passed');

vm.runInContext(`{
    const i=parseIni(''),f=new TForm1();
    f.objData=loadDiagnosticSnapshot(objSensorsPartial,i);
    const a=f.ViewAGS(),s=f.ViewSAS(),q=f.ViewSensorSummary();
    if(q.objVisibility.GroupBox1118||!q.objVisibility.GroupBox1119||!q.objVisibility.GroupBox1117||
        q.objLabels.Label692!==''||s.Edit438.Text!=='0xA1A2A3A4'||s.Edit442.Text!==''||
        s.Edit430.Text!==''||s.Label683.Caption!=='------'||a.Edit386.Text!==''||a.Edit424.Text!=='')throw Error('partial record');
    if(s.Label686.Color!=='clred'||s.Label686.Caption!=='Снимок: ошибка связи'||
        !f.ViewSensorStatus().includes('AGS: калибровка нет данных; SAS: калибровка нет данных'))throw Error('missing runtime flags');
    // Flags are independent of DSC_Flags4s and of raw Vehicle_StateAGS/SAS.
    for(let v=0;v<16;v++){
        f.objData=loadDiagnosticSnapshot({...objSensorsDemo,objSensors:{DSC_Flags6:v}},i);
        const expect='AGS: калибровка '+(v&8?'выполнена':'не выполнена')+'; SAS: калибровка '+(v&4?'выполнена':'не выполнена');
        if(!f.ViewSensorStatus().startsWith(expect)||f.ViewInfo().Label520!=='Выполнена')throw Error('flags '+v);
    }
    for(const n of [0,255]){
        const s=decodeSensors({AGS_CFG_Buff:Array(200).fill(n)},8);
        if(s.AGS.bConfig||Object.keys(s.AGS.objFields).length)throw Error('erased '+n);
    }
    for(const d of [{},loadDiagnosticSnapshot(objInfoDemo,i)]){
        f.objData=d;
        if(f.ViewSensorStatus()!==''||f.ViewSensorSummary().objVisibility.GroupBox1117||
            f.ViewAGS().Edit407.Text!==''||f.ViewSAS().Edit447.Text!==''||
            f.ViewAGS().CheckBox320.Checked||f.ViewSAS().Label686.Color!=='clbtnface')throw Error('stale values');
    }
}`,objBrowserContext);
console.log('1.9.0 SAS-only, missing CRC/flags, CAN fault and old snapshot reset passed');

vm.runInContext(`{
    const raw=objSensorsDemo,ini=parseIni('');
    const bad=[
        null,[],{AGS_CFG_Buff:[0]},{AGS_CFG_Buff:Array(201).fill(0)},
        {AGS_CFG_Buff:Array(200)},{SAS_CFG_Buff:Array(1024).fill(256)},
        {AGS_CFG_Tail:Array(8).fill(0)},{SAS_CFG_Buff:Array(1024).fill(0),SAS_CFG_Tail:Array(8).fill(0)},
        {AGS_CFG_Buff:Array(200).fill(0),AGS_CFG_Tail:Array(7).fill(0)},
        {AGS_PGM_CRC:[1,2,3]},{SAS_PGM_CRC:[0,0,0,1.5]},
        {Test_VAR9:Array(7).fill(0)},{Test_VAR9:Array(8).fill(-1)},{DSC_Flags6:'4'},{DSC_Flags6:256}
    ];
    for(const objSensors of bad){
        let ok=false;try{loadDiagnosticSnapshot({...raw,objSensors},ini);}catch(e){ok=e instanceof RangeError;}
        if(!ok)throw Error('unexpected optional record '+JSON.stringify(objSensors).slice(0,60));
    }
    let ok=false;try{loadDiagnosticSnapshot({...raw,Tip_Block:6},ini);}catch(e){ok=e.message.includes('Tip_Block 8/9');}
    if(!ok)throw Error('unsupported block');
    if(!loadDiagnosticSnapshot({...raw,Tip_Block:9},ini).objSensors.AGS.bConfig)throw Error('block 9');
    const b=raw.objSensors.AGS_CFG_Buff.slice();
    for(const [at,v] of [[0x70,32768],[0x74,32767],[0x78,65535],[0x80,32768],[0x84,32767],[0x88,65535]]){
        b[at]=v&255;b[at+1]=v>>>8;
    }
    const a=View_AGS_CFG({AGS_CFG_Buff:b,AGS_CFG_Tail:[255,255,255,255,0,1,2,3]}).objFields;
    for(const [n,v] of [[407,-32768],[408,32767],[409,-1]])if(a['Edit'+n].Text!==(v/Math.PI*180/8192).toFixed(2))throw Error('gyro limit');
    for(const [n,v] of [[410,-32768],[411,32767],[412,-1]])if(a['Edit'+n].Text!==(v/2048).toFixed(2))throw Error('accel limit');
    if(a.Label618.Caption!=='4294967295'||a.Edit386.Text!=='0x00010203'||a.Edit395.Text!=='0x01020304')throw Error('unsigned counter and stored CRC');
}`,objBrowserContext);
console.log('1.9.0 sensor record validation, boundaries, old/new block scope passed');

vm.runInContext(`(async()=>{
    const raw=objSensorsDemo,ini=parseIni(''),before=JSON.stringify(raw),a=loadDiagnosticSnapshot(raw,ini);
    const iso=new TFormISO(createDiagnosticSimulator(raw));
    const b=await acquireDiagnosticSnapshot(iso,raw,ini);
    if(JSON.stringify(a.objSensors)!==JSON.stringify(b.objSensors)||b.Vehicle_StateAGS!==17||b.Vehicle_StateSAS!==34||b.Com_Connected_F)
        throw Error('simulator reread');
    const arr=await iso.RAMMOTLoad(0x8000,0x8000+raw.DumpMOT.length);
    await iso.CalibrState(0x8000,arr);
    const c=loadDiagnosticSnapshot({...raw,DumpMOT:Array.from(arr)},ini);
    if(JSON.stringify(c.objSensors)!==JSON.stringify(a.objSensors)||JSON.stringify(raw)!==before)throw Error('read config isolation');
    b.objSensors.AGS.objFields.Edit395.Text='changed';
    if(JSON.stringify(raw)!==before||a.objSensors.AGS.objFields.Edit395.Text!=='0x1234ABCD')throw Error('mutation');
})()`,objBrowserContext).then(()=>console.log('1.9.0 sensor simulator and config reread isolation passed')).catch(e=>{console.error(e);process.exitCode=1;});

{
 const source=fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8');
 const st=source.indexOf('const setSensorInputs'), en=source.indexOf('    let nRadioGroupId',st);
 objBrowserContext.strSensorGuards=source.slice(st,en);
 vm.runInContext(`{
    const sets=Function(strSensorGuards+'; return {setSensorInputs,setSensorActions};')();
    for(const n of ['Edit407','Edit454','Edit383','Edit399','Memo4','Edit456','Memo5'])
        if(!sets.setSensorInputs.has(n))throw Error('editable sensor '+n);
    for(const n of ['WrCFG','WrNum','Button78','btnWrCFGSAS','Button41','Button80','SpeedButton4','SpeedButton5','Button47','Button48','CheckBox320','CheckBox339'])
        if(!sets.setSensorActions.has(n))throw Error('unsafe active control '+n);
    for(const n of ['RdCFG','RdCFGSAS','Button1','CheckBox39'])if(sets.setSensorActions.has(n))throw Error('wrong guard '+n);
 }`,objBrowserContext);
 const start=source.indexOf('for (const [strHandler,strSensor] of [["RdCFGClick"'),end=source.indexOf('        fnMainPage = strPage',start);
 objBrowserContext.strSensorHandlers=source.slice(start,end);
 vm.runInContext(`{
    const Form1=new TForm1();let msg='',count=0;
    const status=s=>msg=s,refreshMainDiagnostic=()=>count++;
    Function('Form1','status','refreshMainDiagnostic',strSensorHandlers)(Form1,status,refreshMainDiagnostic);
    Form1.objData=loadDiagnosticSnapshot(objSensorsDemo,parseIni(''));
    const elMessage={textContent:''};
    const Sender={closest:()=>({querySelector:()=>elMessage})};
    if(!EventRegistry.dispatch('Form1','RdCFGClick',Sender)||!msg.includes('AGS прочитана из снимка')||!elMessage.textContent.includes('AGS прочитана из снимка')||
       !EventRegistry.dispatch('Form1','RdCFGSASClick',null)||!msg.includes('SAS прочитана из снимка')||count!==2)throw Error('READ handlers');
    Form1.objData={};EventRegistry.dispatch('Form1','RdCFGClick',null);
    if(!msg.includes('нет данных'))throw Error('READ without data');
    for(const n of ['WrCFGClick','btnWrCFGSASClick','CalibrovkaDSCsenClick'])
        if(EventRegistry.dispatch('Form1',n,null))throw Error('physical handler '+n);
 }`,objBrowserContext);
 if(!source.includes('setSensorInputs.has(n.name)) e.readOnly=true')||!source.includes('setSensorActions.has(n.name)')||
    !fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').includes('id="sensorStatus"'))throw Error('missing guard/status wiring');
 console.log('1.9.0 READ local handlers and sensor write/calibration guards passed');
}

vm.runInContext(`{
    const Form1=new TForm1(),objErrorForm={objData:loadDiagnosticSnapshot(objSensorsDemo,parseIni(''))};
    const pageOverlays=new Map(),mapLabels=new Map(),mapStatus=new Map();
    const $=n=>{if(!mapStatus.has(n))mapStatus.set(n,{textContent:''});return mapStatus.get(n);};
    const fn=Function('Form1','objErrorForm','pageOverlays','$',strRefreshVIN+'; return refreshMainDiagnostic;')(Form1,objErrorForm,pageOverlays,$);
    fn();
    const dialog={querySelector(s){
        const n=s.slice(17,-2);
        if(!mapLabels.has(n)){
            const input={value:'',checked:false};
            mapLabels.set(n,{hidden:true,children:[],dataset:{},style:{},matches:()=>n.startsWith('Edit'),
                querySelector:q=>n.startsWith('CheckBox')&&q.includes('input')?input:null,
                hasAttribute:()=>false,textContent:'',value:'',input});
        }
        return mapLabels.get(n);
    }};
    pageOverlays.set('DataSheet',dialog);pageOverlays.set('TabSheet8',dialog);
    fn();
    const el=n=>mapLabels.get(n);
    if(el('GroupBox1117').hidden||el('GroupBox7').style.top!=='470px'||el('Label692').textContent!=='Децимальный номер AGS-TEST-000190'||
        el('Edit407').value!=='1.00'||!el('CheckBox320').input.checked||el('Edit448').value!=='321'||
        el('Label640').style.backgroundColor!=='lime'||el('Edit413').style.backgroundColor!=='red')throw Error('mount data');
    objErrorForm.objData=loadDiagnosticSnapshot(objSensorsPartial,parseIni(''));fn();
    if(!el('GroupBox1118').hidden||el('GroupBox1119').hidden||el('Edit407').value!==''||
        el('Label686').style.backgroundColor!=='red'||el('Edit442').value!=='')throw Error('partial reset');
    objErrorForm.objData=loadDiagnosticSnapshot(objInfoDemo,parseIni(''));fn();
    if(!el('GroupBox1117').hidden||el('GroupBox7').style.top!=='140px'||el('Edit448').value!==''||
        el('Label640').style.backgroundColor!==''||$('sensorStatus').textContent!=='')throw Error('old snapshot reset');
}`,objBrowserContext);
console.log('1.9.0 actual sensor UI deferred mount, status colors and reset passed');

vm.runInContext(`{
    const Form1=new TForm1(),objErrorForm={objData:loadDiagnosticSnapshot(objSensorsDemo,parseIni(''))};
    const pageOverlays=new Map(),mapLabels=new Map(),mapStatus=new Map();
    const $=n=>{if(!mapStatus.has(n))mapStatus.set(n,{textContent:''});return mapStatus.get(n);};
    let scaled=0;
    const elRoot={dataset:{},style:{height:'514px'}},elStat={dataset:{},style:{top:'461px'}},elHost={},elMsg={textContent:''};
    const updateScale=h=>{if(h!==elHost)throw Error('host');scaled++;};
    pageOverlays.set('DataSheet',{dataset:{page:'DataSheet'},querySelector(s){
        if(s==='.overlay-body')return elHost;if(s==='.overlay-status')return elMsg;
        const n=s.slice(17,-2);
        if(n==='DataSheet')return elRoot;if(n==='stat1')return elStat;
        if(!mapLabels.has(n))mapLabels.set(n,{dataset:{},style:{},children:[],matches:()=>false,querySelector:()=>null,hasAttribute:()=>false,textContent:''});
        return mapLabels.get(n);
    }});
    const fn=Function('Form1','objErrorForm','pageOverlays','$','updateScale',strRefreshVIN+'; return refreshMainDiagnostic;')(Form1,objErrorForm,pageOverlays,$,updateScale);
    fn();
    if(elRoot.style.height!=='614px'||elStat.style.top!=='561px'||scaled!==1||
       !elMsg.textContent.includes('AGS: калибровка выполнена')||
       mapLabels.get('GroupBox7').style.top!=='470px')throw Error('extend');
    fn();if(scaled!==1)throw Error('repeated scaling');
    objErrorForm.objData=loadDiagnosticSnapshot(objInfoDemo,parseIni(''));fn();
    if(elRoot.style.height!=='514px'||elStat.style.top!=='461px'||scaled!==2||
       mapLabels.get('GroupBox7').style.top!=='140px'||elMsg.textContent!=='')throw Error('restore');
}`,objBrowserContext);
console.log('1.9.0 DataSheet expanded layout and calibration message restoration passed');

// 2.0.0 — AGSOsc/TrailerOsc: recorded measurements, not configuration or actuation.
for(const [strVar,strFile] of [
    ['objMeasurementsDemo','diagnostic-measurements-demo.json'],
    ['objMeasurementsPartial','diagnostic-measurements-partial-demo.json'],
    ['objMeasurementsCANoff','diagnostic-measurements-can-off-demo.json']])
    objBrowserContext[strVar]=JSON.parse(fs.readFileSync(path.join(__dirname,'../examples',strFile),'utf8'));

vm.runInContext(`{
    const d=loadDiagnosticSnapshot(objMeasurementsDemo,parseIni('')), f=new TForm1();f.objData=d;
    const a=f.AGSOsc(),t=f.TrailerOsc();
    const o={Edit35:'1.00',Edit81:'-2.00',Edit82:'57.30',Edit83:'0.50',Edit84:'-1.00',Edit85:'1.50',Edit86:'57.3',Edit87:'14',
        Edit133:'18',Edit134:'20',Edit135:'171',Edit136:'205',Edit137:'12345',Edit138:'37',
        Edit145:'4.5',Edit179:'1.0',Edit180:'2.0',Edit181:'3.0',Edit182:'4.0',Edit183:'5.0',Edit184:'6.0',
        Edit185:'41',Edit186:'4',Edit187:'48.5',Edit205:'7.0',Edit422:'33',Edit423:'2'};
    for(const [k,v] of Object.entries(o))if((a[k]??t[k])?.Text!==v)throw Error(k+' '+(a[k]??t[k])?.Text+' != '+v);
    const labels={354:['Определены прицепы 1 и 2','clbtnface'],356:['не исправно','clred'],357:['активно','clbtnface'],
        358:['исправно','clbtnface'],359:['ON','clred'],360:['ON','clyellow'],370:['','clbtnface'],
        436:['Disabled','clred'],439:['Enabled','clbtnface'],442:['ОДНОпроводный CAN_H','clbtnface'],
        657:['активно','clbtnface'],658:['не исправно','clbtnface'],659:['не исправно','clred']};
    for(const [n,[s,c]] of Object.entries(labels))if(t['Label'+n].Caption!==s||t['Label'+n].Color!==c)throw Error('Label'+n);
    if(Object.keys(d.objFormConfig).length!==497||d.Com_Connected_F||!t.GroupBox94.Visible||
        Object.keys(o).some(k=>Object.hasOwn(d.objFormConfig,k))||
        !f.ViewMeasurementStatus().includes('EBS: данные'))throw Error('measurement/config isolation');
}`,objBrowserContext);
console.log('2.0.0 full AGSOsc/TrailerOsc values, source units and configuration isolation passed');

vm.runInContext(`{
    const active=['не активно','активно','не исправно','нет информации'],sw=['OFF','ON','Error','недоступно'],
        enabled=['Disabled','Enabled','Error','недоступно'],health=['исправно','исправно','не исправно','нет информации'];
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
        const t=TrailerOscFields({Trailer_Num:1,EBS22_Status1:i+j*16,EBS22_Status2:i*4+j*16,
            EBS25_Status5:i+j*4,EBS21_Status1:i+j*16,EBS21_Status2:j},true);
        for(const [n,caption,color] of [
            [356,active[i],i===2?'clred':'clbtnface'],[357,active[j],'clbtnface'],
            [358,health[i],i===2?'clred':'clbtnface'],[359,sw[i],i===1?'clred':'clbtnface'],
            [360,sw[j],j===1?'clyellow':'clbtnface'],[436,enabled[i],i===0?'clred':'clbtnface'],
            [439,enabled[j],j===0?'clred':'clbtnface'],[657,active[i],i===2?'clred':'clbtnface'],
            [658,active[j],'clbtnface'],[659,active[j],j===2?'clred':'clbtnface']])
            if(t['Label'+n].Caption!==caption||t['Label'+n].Color!==color)throw Error('mask '+n+' '+i+' '+j);
    }
    for(let n=0;n<6;n++){
        const t=TrailerOscFields({Trailer_Num:n,EBS25_Status5:0},true);
        if(!t.Label354.Caption.includes(n>0?String(n):'не определен')||
            t.Label436.Caption!==(n?'Disabled':'нет информации'))throw Error('trailer count '+n);
    }
    const modes=['ДВУХпроводный','ОДНОпроводный CAN_H','ОДНОпроводный CAN_L','нет информации'];
    for(let n=0;n<4;n++){
        const t=TrailerOscFields({CANT_Mode:n,Trailer_Num:6,EBS25_Status5:0},true);
        if(t.Label442.Caption!==modes[n]||t.Label354.Caption!=='нет информации'||t.Label436.Color!=='clbtnface')throw Error('CAN mode '+n);
    }
    for(const n of [0,0xfdff,0xfe00,0xffff]){
        const t=TrailerOscFields({EBS22_AxleLoadSum:n,Trailer_Speed:n},true);
        if(t.Edit137.Text!==(n<0xfe00?String(n):'недоступно')||
            t.Edit187.Text!==(n<0xfe00?(n/256).toFixed(1):'недоступно'))throw Error('sentinel');
    }
}`,objBrowserContext);
console.log('2.0.0 exhaustive EBS masks, colors, trailer counts, CAN modes and sentinels passed');

vm.runInContext(`{
    const f=new TForm1(),ini=parseIni('');
    f.objData=loadDiagnosticSnapshot(objMeasurementsPartial,ini);
    const a=f.AGSOsc(),t=f.TrailerOsc();
    if(a.Edit35.Text!==''||a.Edit84.Text!=='0.00'||a.Edit86.Text!=='0.0'||a.Edit87.Text!=='0'||
        t.Edit137.Text!=='недоступно'||t.Edit187.Text!=='недоступно'||t.Edit205.Text!=='0.0'||
        t.Edit145.Text!==''||t.Edit179.Text!==''||t.Edit422.Text!==''||
        t.Label356.Color!=='clbtnface'||t.Label360.Color!=='clbtnface'||t.Label436.Caption!=='нет информации'||
        t.Label442.Caption!=='нет информации')throw Error('partial, missing vs explicit zero');
    f.objData=loadDiagnosticSnapshot(objMeasurementsCANoff,ini);
    const off=f.TrailerOsc();
    if(off.GroupBox94.Visible||off.Edit137.Text!==''||off.Label356.Color!=='clbtnface'||
        f.AGSOsc().Edit35.Text!=='1.00'||!f.ViewMeasurementStatus().includes('отключён'))throw Error('CAN off');
    f.objData=loadDiagnosticSnapshot(objSensorsDemo,ini);
    if(f.ViewMeasurementStatus()||f.AGSOsc().Edit35.Text!==''||f.TrailerOsc().Edit145.Text!==''||
        f.TrailerOsc().Label359.Color!=='clbtnface')throw Error('previous snapshot');
    f.objData={};
    if(f.TrailerOsc().GroupBox94.Visible||f.ViewMeasurementStatus()||f.AGSOsc().Edit87.Text!=='')throw Error('clear');
}`,objBrowserContext);
console.log('2.0.0 partial measurements, CAN off, legacy and closed snapshot reset passed');

vm.runInContext(`{
    const raw=objMeasurementsDemo,ini=parseIni('');
    const fail=fn=>{let ok=false;try{fn();}catch(e){ok=e instanceof RangeError;}if(!ok)throw Error('validation');};
    for(const x of [null,[],1,'x'])fail(()=>loadDiagnosticSnapshot({...raw,objMeasurements:x},ini));
    for(const k of Object.keys(raw.objMeasurements))for(const v of [null,[0],Array(9).fill(0),[0,0,0,0,0,0,0,-1],
        [0,0,0,0,0,0,0,256],[0,0,0,0,0,0,0,1.5],Array(8)])
        fail(()=>loadDiagnosticSnapshot({...raw,objMeasurements:{[k]:v}},ini));
    fail(()=>decodeMeasurements(raw.objMeasurements,3));
    const m=decodeMeasurements({ReadAGS_0:[128,0,127,255,255,255,0,0]},4);
    if(m.Omega_X!==-32768||m.Omega_Y!==32767||m.Omega_Z!==-1||m.Accel_X!==0||
        Object.hasOwn(m,'Accel_Y'))throw Error('signed boundaries');
    const x=decodeMeasurements({ReadAGS_1:[0,0,0,0,128,0,255,77]},9);
    if(x.Steering_Angle!==-32768||x.STM_AGS_Status!==255||Object.hasOwn(x,'Omega_X'))throw Error('second packet');
    const y=decodeMeasurements({AdrStop:Array(8).fill(0)},8);
    if(y.TrailerPress!==0||Object.hasOwn(y,'Trailer_Press'))throw Error('separate recording');
}`,objBrowserContext);
console.log('2.0.0 optional packet validation, block scope and signed boundaries passed');

vm.runInContext(`(async()=>{
    const raw=objMeasurementsDemo,ini=parseIni(''),strBefore=JSON.stringify(raw),a=loadDiagnosticSnapshot(raw,ini);
    const iso=new TFormISO(createDiagnosticSimulator(raw)),b=await acquireDiagnosticSnapshot(iso,raw,ini);
    if(b.Com_Connected_F||JSON.stringify(a.objMeasurements)!==JSON.stringify(b.objMeasurements))throw Error('read repeat');
    b.objMeasurements.Omega_X=999;
    const ram=await iso.RAMMOTLoad(0x8000,0x8000+raw.DumpMOT.length);
    const c=loadDiagnosticSnapshot({...raw,DumpMOT:Array.from(ram)},ini);
    if(c.objMeasurements.Omega_X!==143||a.objMeasurements.Omega_X!==143||JSON.stringify(raw)!==strBefore||
        JSON.stringify(a.objFormConfig)!==JSON.stringify(c.objFormConfig))throw Error('config reread/raw mutation');
})()`,objBrowserContext).then(()=>console.log('2.0.0 measurement repeated read and configuration isolation passed')).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    let page=4;
    for(let n=0;n<=8;n++){
        if(diagnosticPageMode(n,false)!==(n<2?'diagnostic':'idle')||
            diagnosticPageMode(n,true)!==(n<2?'diagnostic':n===4?'measurements':'idle'))throw Error('mode '+n);
    }
    const make=raw=>createDiagnosticSession(raw,()=>parseIni(''),()=>{},e=>{throw e;},()=>page);
    const a=make(objMeasurementsDemo),b=make(objSensorsDemo);
    if((await a.T1.fnCycle()).objMeasurements.Trailer_Speed!==0x3080||await b.T1.fnCycle()!==null)throw Error('measurements gate');
    page=2;if(await a.T1.fnCycle()!==null)throw Error('polygon idle');
    page=1;if((await a.T1.fnCycle()).objMeasurements.Omega_X!==143)throw Error('diagnostic resume');
    a.Terminate();b.Terminate();
})()`,objBrowserContext).then(()=>console.log('2.0.0 measurements cycle and unsupported page isolation passed')).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`{
    const sets=Function(strSensorGuards+'; return {setMeasurementInputs,setMeasurementActions};')();
    const edits=new Set([...arrAGSOscEdits,...arrTrailerOscEdits].map(n=>'Edit'+n));
    for(const n of edits)if(!sets.setMeasurementInputs.has(n))throw Error('editable measurement '+n);
    if(sets.setMeasurementInputs.size!==27||sets.setMeasurementActions.size!==17)throw Error('guard count');
    for(const n of ['Button40','Button42','Button43','Button47','Button48','Button59','Emergency','StopLight','HaltBrake'])
        if(!sets.setMeasurementActions.has(n))throw Error('physical button '+n);
    for(const n of ['Edit407','Edit169'])if(sets.setMeasurementInputs.has(n))throw Error('wrong readonly '+n);
    for(const n of ['TestPulsClick','LampVDCClick','Button40Click','CalibrovkaDSCsenClick'])
        if(EventRegistry.dispatch('Form1',n,null))throw Error('physical event '+n);
}`,objBrowserContext);
if(!fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8').includes('setMeasurementInputs.has(n.name)) e.readOnly=true')||
    !fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').includes('id="measurementStatus"'))throw Error('UI guard/status');
console.log('2.0.0 measurement UI readonly and VDC physical actions disabled passed');

vm.runInContext(`{
    const Form1=new TForm1(),objErrorForm={objData:loadDiagnosticSnapshot(objMeasurementsDemo,parseIni(''))};
    const pageOverlays=new Map(),mapLabels=new Map(),mapStatus=new Map(),elMsg={textContent:''};
    const $=n=>{if(!mapStatus.has(n))mapStatus.set(n,{textContent:''});return mapStatus.get(n);};
    const fn=Function('Form1','objErrorForm','pageOverlays','$',strRefreshVIN+'; return refreshMainDiagnostic;')(Form1,objErrorForm,pageOverlays,$);
    fn();
    if(!$('measurementStatus').textContent.includes('Офлайн-измерения'))throw Error('deferred mount');
    pageOverlays.set('TabSheet4',{dataset:{page:'TabSheet4'},querySelector(s){
        if(s==='.overlay-status')return elMsg;
        const n=s.slice(17,-2);
        if(!mapLabels.has(n)){
            const input={checked:false,indeterminate:false};
            mapLabels.set(n,{hidden:true,dataset:{},style:{},children:[],value:'',
                matches:()=>n.startsWith('Edit'),querySelector:q=>n.startsWith('CheckBox')&&q.includes('input')?input:null,
                hasAttribute:()=>false,textContent:'',input});
        }
        return mapLabels.get(n);
    }});
    fn();
    const el=n=>mapLabels.get(n);
    if(el('Edit35').value!=='1.00'||el('Edit205').value!=='7.0'||el('GroupBox94').hidden||
        el('Label356').style.backgroundColor!=='red'||el('Label360').style.backgroundColor!=='yellow'||
        el('Label442').textContent!=='ОДНОпроводный CAN_H'||!elMsg.textContent.includes('EBS: данные'))throw Error('mount measurements');
    objErrorForm.objData=loadDiagnosticSnapshot(objMeasurementsPartial,parseIni(''));fn();
    if(el('Edit35').value!==''||el('Edit86').value!=='0.0'||el('Edit187').value!=='недоступно'||
        el('Label360').style.backgroundColor!==''||el('Label356').style.backgroundColor!=='')throw Error('partial UI reset');
    objErrorForm.objData=loadDiagnosticSnapshot(objMeasurementsCANoff,parseIni(''));fn();
    if(!el('GroupBox94').hidden||el('Edit205').value!==''||el('Edit35').value!=='1.00')throw Error('CAN off UI');
    objErrorForm.objData=loadDiagnosticSnapshot(objSensorsDemo,parseIni(''));fn();
    if(el('GroupBox94').hidden||el('Edit35').value!==''||el('Edit145').value!==''||elMsg.textContent!=='')throw Error('old UI reset');
    objErrorForm.objData={};fn();
    if(!el('GroupBox94').hidden||$('measurementStatus').textContent!=='')throw Error('close UI reset');
}`,objBrowserContext);
console.log('2.0.0 actual refresh deferred mount, labels, colors and reset passed');

// 2.0.1 — active navigation is independent of the Delphi Highlighted flag.
{
    const strUI=fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8');
    const strCSS=fs.readFileSync(path.join(__dirname,'../styles.css'),'utf8');
    const strHelper=strUI.match(/    function selectTabButton\(elTabs, strPage\) \{[\s\S]*?\n    \}/)[0];
    const st=strUI.indexOf('        if (t === "TPageControl") {');
    const en=strUI.indexOf('        else {\n            const strChildRadio',st);
    const strRender=strUI.slice(st,en);
    const strMain=strUI.match(/        fnMainPage = strPage => \{[\s\S]*?\n        \};/)[0];
    const strClose=strUI.match(/if \(!\[\.\.\.pageOverlays.values\(\)\]\.some\(el => el.open\)\) fnMainPage\("DataSheet"\);/)[0];
    objBrowserContext.strTabNavigation={strHelper,strRender,strMain,strClose};
    // Source-derived helper and styling. Other VCL highlights must be untouched.
    vm.runInContext(`{
        const select=Function(strTabNavigation.strHelper+';return selectTabButton')();
        const button=(page,flag=false)=>({dataset:{page,vclHighlighted:String(flag)},attrs:{},
            setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];}});
        const tabs={children:[button('a',true),button('b'),button('c')].slice()};
        select(tabs,'b');
        if(tabs.children.map(x=>x.dataset.tabActive).join()!=='false,true,false'||
            tabs.children[1].attrs['aria-current']!=='true'||!tabs.children[0].dataset.vclHighlighted||
            tabs.children[0].dataset.vclHighlighted!=='true')throw Error('independent highlight');
        select(tabs,'c');
        if(tabs.children[1].attrs['aria-current']!==undefined||tabs.children[2].attrs['aria-current']!=='true'||
            tabs.children.map(x=>x.dataset.tabActive).join()!=='false,false,true')throw Error('old tab');
        select(null,'a');
        select(tabs,'missing');
        if(tabs.children.some(x=>x.dataset.tabActive==='true'||Object.hasOwn(x.attrs,'aria-current')))throw Error('no selected page');
    }`,objBrowserContext);
    assert.match(strCSS,/\.tabs > button\[data-tab-active="true"\]\s*\{[^}]*background:\s*#[a-f0-9]{6}[^}]*box-shadow:/i);
    console.log('2.0.1 active tab marker, accessible current state and independent VCL highlight passed');

    // The actual TPageControl rendering branch, with lightweight DOM test objects.
    vm.runInContext(`{
        function Element(tag){this.tag=tag;this.children=[];this.dataset={};this.style={};this.attrs={};}
        Element.prototype.append=function(...children){this.children.push(...children);};
        Element.prototype.setAttribute=function(k,v){this.attrs[k]=v;};
        Element.prototype.removeAttribute=function(k){delete this.attrs[k];};
        const document={createElement:tag=>new Element(tag)}, doc=document;
        const make=tag=>document.createElement(tag), disabled=new Set(), calls=[];
        const objComponentState={mountTabButton(_f,n,button){button.dataset.vclHighlighted='false';},
            properties(_f,n){return {Enabled:!disabled.has(n)};}};
        const EventRegistry={dispatch(f,h,s){calls.push([f,h,s.dataset.activePage]);}};
        const dispatchPageTree=e=>calls.push(['tree',e.dataset.component]);
        const canCalls=[];
        const actual=Function('document','forms','objComponentState','EventRegistry','dispatchPageTree','text','fnRefreshCan','fnPauseCan',strTabNavigation.strHelper+
            ';let elMainTabs=null,strMainPage="DataSheet",fnMainPage=n=>{},fnUpdateLivePage=()=>{};'+
            'function openPage(n,p){fnMainPage(n.name);}'+
            'function render(n,root=false,doc=document,strForm="Form1"){const p=n.props,t=n.type,e=doc.createElement("div"),make=tag=>doc.createElement(tag);e.dataset.component=n.name;'+
            strTabNavigation.strRender+
            ';return e;}'+
            'return {render,selectTabButton,mainTabs:()=>elMainTabs};')(document,forms,objComponentState,EventRegistry,dispatchPageTree,text,()=>canCalls.push('refresh'),()=>canCalls.push('pause'));
        const node=(name,type,props={},children=[])=>({name,type,props,children});
        const pc=node('PageControl3','TPageControl',{ActivePage:'TabSheet17',OnChange:'PageControl3Change'},[
            node('TabSheet16','TTabSheet'),node('TabSheet17','TTabSheet'),node('hidden','TTabSheet',{TabVisible:'False'}),
            node('disabled','TTabSheet',{Enabled:'False'}),node('TabSheet11','TTabSheet')]);
        const page=actual.render(pc),tabs=page.children[0],b=tabs.children;
        const check=(expect)=>{const selected=b.filter(n=>n.dataset.tabActive==='true');
            if(selected.length!==1||selected[0].dataset.page!==expect||
                page.dataset.activePage!==expect||!b.every(n=>(n.attrs['aria-current']==='true')===(n.dataset.page===expect)))throw Error('selected '+expect);};
        check('TabSheet17');
        if(b.length!==4||page.children[1].hidden!==true||page.children[2].hidden!==false)throw Error('initial visibility');
        b[0].onclick();check('TabSheet16');
        if(page.children[1].hidden||!page.children[2].hidden||
            JSON.stringify(calls)!==JSON.stringify([['Form1','PageControl3Change','TabSheet16'],['tree','TabSheet16']]))throw Error('page switch');
        disabled.add('disabled');b[2].onclick();check('TabSheet16');
        b[0].onclick();if(calls.length!==2)throw Error('noop or disabled');
        const other=actual.render(node('Other','TPageControl',{ActivePage:'missing'},[node('A','TTabSheet'),node('B','TTabSheet')]),false,document,'Form4');
        other.children[0].children[1].onclick();
        if(other.children[0].children[1].dataset.tabActive!=='true'||other.children[0].children[0].dataset.tabActive!=='false')throw Error('generic non-Form1 pages');
        check('TabSheet16');
        if(canCalls.length)throw Error('unrelated navigation affects CAN');
        b[3].onclick();check('TabSheet11');b[1].onclick();check('TabSheet17');
        if(canCalls.join()!=='refresh,pause')throw Error('CAN tab lifecycle');
    }`,objBrowserContext);
    console.log('2.0.1 actual nested tab rendering, switch, initial selection and disabled tab passed');

    vm.runInContext(`{
        function Element(){this.children=[];this.dataset={};this.style={};this.attrs={};}
        Element.prototype.append=function(...a){this.children.push(...a);};
        Element.prototype.setAttribute=function(k,v){this.attrs[k]=v;};
        Element.prototype.removeAttribute=function(k){delete this.attrs[k];};
        const document={createElement:()=>new Element()},objComponentState={mountTabButton(){}};
        const Form1=new TForm1(),objSession={PageControl1Change(){this.n++;},n:0},pageOverlays=new Map();
        let nRefreshed=0;
        const refreshMainDiagnostic=()=>nRefreshed++;
        const pc=forms.Form1.children.find(c=>c.name==='PageControl1');
        const fn=Function('document','forms','objComponentState','Form1','objSession','refreshMainDiagnostic','pageOverlays','text',
            strTabNavigation.strHelper+
            ';let elMainTabs=null,strMainPage="DataSheet",fnMainPage=()=>{},fnUpdateLivePage=()=>{};'+strTabNavigation.strMain+
            'function openPage(n){fnMainPage(n.name);} function render(n,doc=document,strForm="Form1"){const p=n.props,t=n.type,e=doc.createElement("div"),make=tag=>doc.createElement(tag);'+
            strTabNavigation.strRender+';return e;} function close(){'+strTabNavigation.strClose+'}return {render,close,mainTabs:()=>elMainTabs};')
            (document,forms,objComponentState,Form1,objSession,refreshMainDiagnostic,pageOverlays,text);
        const selected=()=>fn.mainTabs().children.filter(n=>n.dataset.tabActive==='true').map(n=>n.dataset.page).join();
        fn.render(pc);if(selected()!=='DataSheet')throw Error('main default');
        const b=fn.mainTabs().children.find(n=>n.dataset.page==='TabSheet4');b.onclick();
        if(selected()!=='TabSheet4'||Form1.PageControl1.ActivePage.PageIndex!==4)throw Error('main open');
        fn.render(pc);if(selected()!=='TabSheet4')throw Error('main remount');
        pageOverlays.set('TabSheet4',{open:true});fn.close();if(selected()!=='TabSheet4')throw Error('still open');
        pageOverlays.get('TabSheet4').open=false;fn.close();
        if(selected()!=='DataSheet'||objSession.n!==2||nRefreshed!==2||Form1.PageControl1.ActivePage.PageIndex!==0)throw Error('main closed');
    }`,objBrowserContext);
    console.log('2.0.1 main tab selection, remount and close lifecycle passed');
}

// 2.1.0: the three read-only CAN presentation procedures on the recorded RAM replies.
for(const [strVar,strFile] of [['objCANDemo','diagnostic-can-tco-demo.json'],['objCANPartial','diagnostic-can-tco-partial-demo.json']])
    objBrowserContext[strVar]=JSON.parse(fs.readFileSync(path.join(__dirname,'../examples',strFile),'utf8'));
vm.runInContext(`{
    const d=loadDiagnosticSnapshot(objCANDemo,parseIni('')),f=new TForm1();f.objData=d;
    const m=d.objMeasurements,a={...f.CANfindOsc(),...f.CANVAROsc(),...f.CAN_TCO_Osc()};
    const expected={148:'72',149:'85',150:'75',151:'850',156:'8.0',157:'10.0',166:'255',167:'144',
        152:'53.5',158:'1000.0',159:'12345.00',160:'25.0',173:'18',203:'800',
        305:'149',306:'98',307:'165',308:'90',309:'110',310:'76',311:'1200',312:'25.2',313:'64'};
    for(const [n,v] of Object.entries(expected))if(a['Edit'+n].Text!==v)throw Error('Edit'+n);
    for(const [n,s,c] of [[393,'Yes','clred'],[394,'Motion','claqua'],[395,'Reverse','clred']])
        if(a['Label'+n].Caption!==s||a['Label'+n].Color!==c)throw Error('Label'+n);
    if(m.CAN_HDRH_Distance!==2469000||m.CAN_TCO1_Taxo!==8000||m.CAN_Accelerator!==12||m.CAN_CruCon_Status!==4||
        m.EC1_RefTorque!==1500||m.Validity_Flags!==3||m.FrontAxle_Load!==500||m.Truck_Mass_ECAS!==1000)throw Error('decoded source offsets');
    if(!m.Find_EEC2||m.Tout_EEC2||a.GroupBox106.Color!=='clbtnface'||!a.Label412.Visible||
        a.GroupBox105.Color!=='cl3dlight'||a.Label411.Visible||a.GroupBox71.Color!=='clbtnface'||
        !a.Label413.Visible||a.GroupBox114.Color!=='cl3dlight')throw Error('CAN groups');
    if(!a.CheckBox197.Checked||a.CheckBox197.Indeterminate||a.CheckBox186.Checked||!a.CheckBox207.Checked||
        Object.keys(d.objFormConfig).length!==497||Object.keys(a).some(k=>Object.hasOwn(d.objFormConfig,k))||
        f.AGSOsc().Edit35.Text!=='1.00'||f.TrailerOsc().Edit187.Text!=='48.5'||d.Com_Connected_F||
        !f.ViewMeasurementStatus().includes('CAN: данные.'))throw Error('integration and isolation');
}`,objBrowserContext);
console.log('2.1.0 complete CANfind, CANVAR and TCO snapshot values and prior configuration isolation passed');

vm.runInContext(`{
    for(const [n,s] of [[-125,'0'],[0,'0'],[101,'101'],[102,'Err'],[103,'103'],[129,'129'],[130,'Not'],[131,'131']])
        if(CAN_SAE(n)!==s)throw Error('CAN_SAE '+n);
    for(const n of [0,124,125,226,227,228,254,255]){
        const s=n<125?'0':n===227?'Err':n===255?'Not':String(n-125);
        const a=CANVAROscFields({CAN_Torque:n,CAN_Driver:n});
        if(a.Edit149.Text!==s||a.Edit150.Text!==s)throw Error('torque '+n);
    }
    for(const n of [0,12,13,14,255]){
        const a=CANVAROscFields({CAN_Taxo:n,CAN_AirPress_1:n,CAN_AirPress_2:n});
        if(a.Edit151.Text!==(n===13?'Not':String(n*10))||
            a.Edit156.Text!==(n*8/100).toFixed(1)||a.Edit157.Text!==a.Edit156.Text)throw Error('rpm or air');
    }
    for(const n of [0,1,0xfdff,0xfe00,0xffff]){
        const a=CAN_TCO_OscFields({CAN_TCO1_Taxo:n,CAN_TCO1_Speed:n,Engine_Torque_Nm:n});
        if(a.Edit158.Text!==(n<0xfe00?(n*0.125).toFixed(1):'недоступно')||
            a.Edit152.Text!==(n/256).toFixed(1)||a.Edit203.Text!==String(Round(n/25)))throw Error('TCO boundary');
    }
    const a=CAN_TCO_OscFields({CAN_HDRH_Distance:4294967295,CAN_AmbientAir:0,PGN_FF23_Ubat:255});
    if(a.Edit159.Text!=='21474836.48'||a.Edit160.Text!=='-273.0'||a.Edit312.Text!=='51.0')throw Error('unsigned distance or temperature');
}`,objBrowserContext);
console.log('2.1.0 CAN_SAE special values, source-specific sentinels, unsigned distance and scaling passed');

vm.runInContext(`{
    const arr=[[1,118,414,'ASC4'],[2,111,415,'TCO1'],[4,105,411,'CCVS'],[8,null,null,'EEC2'],
        [16,106,412,'EEC1'],[32,114,417,'AMB'],[64,112,416,'VDHR'],[128,71,413,'AIR1']];
    // Every mask in the source Find and Tout byte, all four combinations.
    for(const [mask,group,label,k] of arr)for(let f=0;f<2;f++)for(let t=0;t<2;t++){
        const m=decodeMeasurements({ReadCANVAR2_0:[0,0,0,0,0,0,f*mask,t*mask]},8),a=CANfindOscFields(m);
        if(m['Find_'+k]!==Boolean(f)||m['Tout_'+k]!==Boolean(t))throw Error('raw PGN flag');
        if(group!==null){
            const active=f&&!t;
            if(a['GroupBox'+group].Color!==(active?'cl3dlight':'clbtnface')||
                a['Label'+label].Visible!==!active||a['Label'+label].Caption!=='Tout')throw Error('mask '+k);
        }
    }
    const a=CANfindOscFields({});
    if(a.Edit166.Text!==''||a.Edit167.Text!==''||a.Label411.Caption!=='—'||!a.Label411.Visible||
        a.GroupBox105.Color!=='clbtnface')throw Error('missing vs explicit timeout');
}`,objBrowserContext);
console.log('2.1.0 all eight Find/Tout bit masks and seven indicator groups passed');

vm.runInContext(`{
    const sys=['Not','Yes','Error','недоступно'],motion=['Stands','Motion','Error','недоступно'],dir=['Forward','Reverse','Error','недоступно'];
    for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++){
        const a=CAN_TCO_OscFields({CAN_TCO1_Status:i+j*16+k*64});
        for(const [n,v,caption,color] of [[393,i,sys[i],'clred'],[394,j,motion[j],'claqua'],[395,k,dir[k],'clred']])
            if(a['Label'+n].Caption!==caption||a['Label'+n].Color!==(v===1?color:'clbtnface'))throw Error('TCO bit field');
    }
    const keys=['PGN_FF20_Status1','PGN_FF20_Status2','PGN_FF21_Status1'];
    for(let p=0;p<3;p++)for(let bit=0;bit<8;bit++){
        const raw=Object.fromEntries(keys.map((k,i)=>[k,i===p?1<<bit:0]));
        const a=CAN_TCO_OscFields(raw);
        for(let n=185;n<=207;n++){
            const src=n<=192||n===197?0:n<=199?1:2;
            const b=n<=192?n-185:n<=199?n-193:n-200;
            if(a['CheckBox'+n].Checked!==(src===p&&b===bit)||a['CheckBox'+n].Indeterminate)throw Error('dashboard '+n+' '+p+' '+bit);
        }
    }
    const a=CAN_TCO_OscFields({PGN_FF20_Status1:16});
    if(!a.CheckBox197.Checked||a.CheckBox197.Indeterminate||!a.CheckBox193.Indeterminate||
        a.CheckBox193.Checked||!a.CheckBox200.Indeterminate)throw Error('unknown flags');
}`,objBrowserContext);
console.log('2.1.0 exhaustive TCO states and dashboard masks including original CheckBox197 passed');

vm.runInContext(`{
    const f=new TForm1(),ini=parseIni('');
    f.objData=loadDiagnosticSnapshot(objCANPartial,ini);
    let a={...f.CANVAROsc(),...f.CAN_TCO_Osc(),...f.CANfindOsc()};
    for(const [n,v] of [[148,'0'],[149,'Err'],[150,'Not'],[151,'Not'],[156,'0.0'],[157,'0.0'],
        [152,'0.0'],[158,'недоступно'],[159,''],[160,''],[166,''],[167,''],[173,'255'],[203,''],
        [305,''],[311,''],[312,'0.0'],[313,'0']])
        if(a['Edit'+n].Text!==v)throw Error('partial '+n);
    if(a.Label393.Caption!=='недоступно'||a.Label394.Color!=='clbtnface'||a.Label395.Color!=='clbtnface'||
        a.GroupBox105.Color!=='clbtnface'||a.Label411.Caption!=='—'||!a.CheckBox197.Indeterminate)throw Error('partial indicators');
    f.objData=loadDiagnosticSnapshot(objMeasurementsDemo,ini);
    if(f.CANVAROsc().Edit148.Text!==''||f.CAN_TCO_Osc().Edit312.Text!==''||
        !f.CAN_TCO_Osc().CheckBox185.Indeterminate||f.CAN_TCO_Osc().Label393.Caption!=='нет информации'||
        !f.ViewMeasurementStatus().includes('CAN: нет данных.')||f.AGSOsc().Edit35.Text!=='1.00')throw Error('2.0.1 snapshot');
    f.objData={};if(f.ViewMeasurementStatus()||f.CANfindOsc().Edit166.Text!==''||f.CAN_TCO_Osc().CheckBox207.Checked)throw Error('closed');
}`,objBrowserContext);
console.log('2.1.0 partial records, distinct zero vs missing, old snapshot and close reset passed');

vm.runInContext(`{
    const keys=['ReadCANVAR','ReadCAN_TCO','ReadCANVAR2_0','ReadCANVAR2_2','CAN_VAR4','CAN_VAR5'];
    const fail=fn=>{let ok=false;try{fn();}catch(e){ok=e instanceof RangeError;}if(!ok)throw Error('expected RangeError');};
    for(const k of keys)for(const a of [null,[],Array(7).fill(0),Array(9).fill(0),[0,0,0,0,0,0,0,-1],
        [0,0,0,0,0,0,0,256],[0,0,0,0,0,0,0,'0'],Array(8)])
        fail(()=>decodeMeasurements({[k]:a},8));
    fail(()=>decodeMeasurements({ReadCANVAR:Array(8).fill(0)},3));
    const a=decodeMeasurements({ReadCANVAR2_0:Array(8).fill(255)},4);
    if(a.CAN_HDRH_Distance!==4294967295||a.CAN_AmbientAir!==65535||a.CAN_PGN_Find!==255||
        Object.hasOwn(a,'CAN_TCO1_Taxo'))throw Error('DWORD boundary');
    const b=decodeMeasurements({ReadCAN_TCO:[255,255,255,255,255,255,255,255]},7);
    if(b.CAN_TCO1_Taxo!==65535||b.CAN_TCO1_Speed!==65535||b.EC1_RefTorque!==65535)throw Error('word boundary');
}`,objBrowserContext);
console.log('2.1.0 packet validation, independent records, legacy scope and unsigned boundaries passed');

vm.runInContext(`(async()=>{
    const raw=objCANDemo,ini=parseIni(''),before=JSON.stringify(raw),a=loadDiagnosticSnapshot(raw,ini);
    const iso=new TFormISO(createDiagnosticSimulator(raw)),b=await acquireDiagnosticSnapshot(iso,raw,ini);
    if(b.Com_Connected_F||JSON.stringify(a.objMeasurements)!==JSON.stringify(b.objMeasurements))throw Error('reread');
    b.objMeasurements.CAN_Torque=0;
    const ram=await iso.RAMMOTLoad(0x8000,0x8000+raw.DumpMOT.length);
    const c=loadDiagnosticSnapshot({...raw,DumpMOT:Array.from(ram)},ini);
    if(c.objMeasurements.CAN_Torque!==210||a.objMeasurements.CAN_Torque!==210||JSON.stringify(raw)!==before||
        JSON.stringify(c.objFormConfig)!==JSON.stringify(a.objFormConfig))throw Error('mutable or overwritten config');
    let page=4;
    const ses=createDiagnosticSession(objCANPartial,()=>ini,()=>{},e=>{throw e;},()=>page);
    if((await ses.T1.fnCycle()).objMeasurements.CAN_Torque!==227)throw Error('CAN-only measurement');
    page=2;if(await ses.T1.fnCycle()!==null)throw Error('polygon idle');
    ses.Terminate();
})()`,objBrowserContext).then(()=>console.log('2.1.0 simulator reread, explicit config reread, CAN-only cycle and isolation passed')).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`{
    const sets=Function(strSensorGuards+'; return {setCANInputs,setCANChecks};')();
    const f=new TForm1();f.objData=loadDiagnosticSnapshot(objCANDemo,parseIni(''));
    const fields={...f.CANfindOsc(),...f.CANVAROsc(),...f.CAN_TCO_Osc()};
    if(sets.setCANInputs.size!==23||sets.setCANChecks.size!==23)throw Error('guard counts');
    const mapNodes=new Map();
    function walk(n){mapNodes.set(n.name,n);n.children.forEach(walk);}
    walk(forms.Form1);
    for(const [k,p] of Object.entries(fields)){
        if(!mapNodes.has(k))throw Error('missing original component '+k);
        if(Object.hasOwn(p,'Text')&&(!sets.setCANInputs.has(k)||mapNodes.get(k).type!=='TEdit'&&mapNodes.get(k).type!=='TMaskEdit'))throw Error('editable '+k);
        if(Object.hasOwn(p,'Checked')&&(!sets.setCANChecks.has(k)||mapNodes.get(k).type!=='TCheckBox'))throw Error('indicator '+k);
    }
    if(sets.setCANInputs.has('Edit169')||sets.setCANChecks.has('CheckBox84'))throw Error('configuration guard');
}`,objBrowserContext);
{
    const source=fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8');
    assert.match(source,/setCANInputs\.has\(n.name\)\) e.readOnly=true/);
    assert.match(source,/setCANChecks\.has\(n.name\)\)[\s\S]{0,160}querySelector\(":scope > input"\)\.disabled=true/);
}
vm.runInContext(`{
    const Form1=new TForm1(),objErrorForm={objData:loadDiagnosticSnapshot(objCANDemo,parseIni(''))};
    const pageOverlays=new Map(),mapLabels=new Map(),mapStatus=new Map(),elMsg={textContent:''};
    const $=n=>{if(!mapStatus.has(n))mapStatus.set(n,{textContent:''});return mapStatus.get(n);};
    const fn=Function('Form1','objErrorForm','pageOverlays','$',strRefreshVIN+'; return refreshMainDiagnostic;')(Form1,objErrorForm,pageOverlays,$);
    fn();
    if(!$('measurementStatus').textContent.includes('CAN: данные.'))throw Error('deferred mount');
    pageOverlays.set('TabSheet4',{dataset:{page:'TabSheet4'},querySelector(s){
        if(s==='.overlay-status')return elMsg;
        const n=s.slice(17,-2);
        if(!mapLabels.has(n)){
            const input={checked:false,indeterminate:false,disabled:true};
            mapLabels.set(n,{hidden:false,dataset:{},style:{},children:[],value:'',input,
                matches:()=>n.startsWith('Edit'),querySelector:q=>n.startsWith('CheckBox')&&q.includes('input')?input:null,
                hasAttribute:()=>false,textContent:''});
        }
        return mapLabels.get(n);
    }});
    fn();const el=n=>mapLabels.get(n);
    if(el('Edit149').value!=='85'||el('Edit312').value!=='25.2'||!el('Label411').hidden||
        el('Label412').hidden||el('GroupBox105').style.backgroundColor!=='#e3e3e3'||
        el('Label394').style.backgroundColor!=='aqua'||!el('CheckBox197').input.checked||
        el('CheckBox197').input.indeterminate||!elMsg.textContent.includes('CAN: данные.'))throw Error('UI full');
    objErrorForm.objData=loadDiagnosticSnapshot(objCANPartial,parseIni(''));fn();
    if(el('Edit149').value!=='Err'||el('Edit159').value!==''||el('Label411').hidden||
        el('Label411').textContent!=='—'||el('Label394').style.backgroundColor!==''||
        el('CheckBox197').input.checked||!el('CheckBox197').input.indeterminate||
        !el('CheckBox197').input.disabled||el('Edit312').value!=='0.0')throw Error('UI partial');
    objErrorForm.objData=loadDiagnosticSnapshot(objMeasurementsDemo,parseIni(''));fn();
    if(el('Edit149').value!==''||el('Edit312').value!==''||el('Edit35').value!=='1.00'||
        el('Label393').textContent!=='нет информации'||!elMsg.textContent.includes('CAN: нет данных.'))throw Error('UI old snapshot');
    objErrorForm.objData={};fn();
    if(elMsg.textContent!==''||$('measurementStatus').textContent!=='')throw Error('UI closed');
}`,objBrowserContext);
console.log('2.1.0 actual UI refresh, read-only indicators, background and reset passed');

// 2.2.0 — VDCTestVAROsc and ConfigOsc, with explicit old/new block differences.
for(const [strVar,strFile] of [['objVDCDemo','diagnostic-vdc-demo.json'],['objVDCPartial','diagnostic-vdc-partial-demo.json'],
    ['objVDCLegacy','diagnostic-vdc-legacy-demo.json']])
    objBrowserContext[strVar]=JSON.parse(fs.readFileSync(path.join(__dirname,'../examples',strFile),'utf8'));

vm.runInContext(`{
    const d=loadDiagnosticSnapshot(objVDCDemo,parseIni('')),f=new TForm1();f.objData=d;
    const a=f.VDCTestVAROsc(),m=d.objMeasurements,b=f.ConfigOsc('214');
    const expected={146:'0.50',404:'0.75',147:'3.5',153:'4.20',329:'3.50',161:'1.50',162:'5',
        206:'6.0',207:'5.0',204:'4400',217:'5000',208:'18000',331:'10000',209:'0.75',210:'2500',212:'16000',
        213:'1.50',225:'21000',459:'7',460:'9',236:'2400',240:'1900',244:'80',421:'12',271:'15',
        243:'36',237:'7',419:'17',238:'11',420:'19',230:'13',231:'24',232:'1500',234:'100',233:'2200',235:'50',
        239:'1000',268:'2000',242:'0.50',241:'1.50',249:'11',250:'9',251:'80',252:'192',287:'2',398:'33',371:'16',372:'123'};
    for(const [n,str] of Object.entries(expected))if(a['Edit'+n].Text!==str)throw Error('Edit'+n+' '+a['Edit'+n].Text);
    const labels={378:['ON','clred'],374:['ON','clred'],376:['OFF','clred'],401:['Включена','clbtnface'],
        404:['включен','claqua'],511:['EBC1 Find','clbtnface'],501:['On','clbtnface'],502:['Error','clbtnface'],
        503:['On','clbtnface'],504:['On','clbtnface'],507:['недоступно','clbtnface'],606:['Двери закрыты','clbtnface'],
        128:['Передача переключается','clbtnface'],605:['задняя передача','clbtnface']};
    for(const [n,[str,color]] of Object.entries(labels))if(a['Label'+n].Caption!==str||a['Label'+n].Color!==color)throw Error('Label'+n);
    for(const n of arrVDCTestChecks)if(a['CheckBox'+n].Checked!==(n!==314)||a['CheckBox'+n].Indeterminate)throw Error('CheckBox'+n);
    if(b.Label380.Caption!=='291'||b.Edit272.Text!=='-57.3'||b.Edit368.Text!=='0.270'||b.Edit369.Text!=='215'||
        b.Label570.Caption!=='PS2'||b.Label583.Caption!=='PS1')throw Error('ConfigOsc');
    if(m.TCO_Koef!==512||m.TCO_Gear_Koef!==384||m.CAN_Gear_OutTaxo!==3200||m.DSC_Flags4s!==3||
        Object.keys(d.objFormConfig).length!==497||Object.keys({...a,...b}).some(k=>Object.hasOwn(d.objFormConfig,k))||
        f.AGSOsc().Edit35.Text!=='1.00'||f.TrailerOsc().Edit145.Text!=='4.5'||f.CANVAROsc().Edit149.Text!=='85'||
        !f.ViewMeasurementStatus().includes('VDC: данные.')||d.Com_Connected_F)throw Error('prior/new integration');
}`,objBrowserContext);
console.log('2.2.0 full VDC/ConfigOsc fields, original component mappings and configuration isolation passed');

vm.runInContext(`{
    for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++){
        const a=VDCTestVAROscFields({CAN_CCVS_Status:i*4+j*16+k*64},8,{});
        for(const [n,v,arr] of [[378,i,['OFF','ON','Error','недоступно']],[374,j,['OFF','ON','Error','недоступно']],
            [376,k,['ON','OFF','Error','недоступно']]]){
            if(a['Label'+n].Caption!==arr[v]||a['Label'+n].Color!==(v===1?'clred':'clbtnface'))throw Error('CCVS masks');
        }
    }
    for(let n=0;n<=255;n++){
        const a=VDCTestVAROscFields({DSC_Flags1s:n,Gear_Num:n,TCO_Gear_Koef:384},8,{});
        for(const [i,mask] of [[313,16],[314,8],[315,4],[316,32],[317,64]])
            if(a['CheckBox'+i].Checked!==Boolean(n&mask)||a['CheckBox'+i].Indeterminate)throw Error('DSC_Flags1s');
        if(n&128){
            if(a.Edit161.Text!=='недоступно'||a.Edit162.Text!=='недоступно'||a.Label401.Caption!=='нет информации'||
                a.Label401.Color!=='clbtnface'||a.Label404.Color!=='clbtnface')throw Error('unavailable gear');
        }else {
            if(a.Edit162.Text!==(n===126?'Parking':(n&31)===0?'Нейтраль':String(n&31))||a.Edit161.Text!=='1.50'||
                a.Label401.Caption!==(n&32?'Включена':'Выключена')||a.Label401.Color!==(n&32?'clbtnface':'clyellow')||
                a.Label404.Caption!==(n&64?'включен':'Нет')||a.Label404.Color!==(n&64?'claqua':'clbtnface'))throw Error('gear '+n);
        }
    }
    const a=VDCTestVAROscFields({Gear_Num:1,TCO_Koef:512},8,{});
    if(a.Edit161.Text!==''||a.Edit162.Text!=='1'||!a.CheckBox313.Indeterminate)throw Error('do not alias TCO_Koef');
}`,objBrowserContext);
console.log('2.2.0 exhaustive CCVS, DSC_Flags1s and Gear_Num masks, colors and separate TCO coefficient passed');

vm.runInContext(`{
    const arr=['Off','On','Error','недоступно'];
    for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++){
        const a=VDCTestVAROscFields({CAN_Flags7:4,CAN_EBC1_B3:i+j*4,CAN_EBC1_B6:j*16+k*64,CAN_EBC1_B7:i*64,CAN_EBC1_Adr:22},8,{});
        for(const [n,v] of [[501,i],[502,j],[503,k],[504,j],[507,i]])
            if(a['Label'+n].Caption!==arr[v])throw Error('EBC1 bit');
        if(a.Label511.Caption!=='EBC1 Find'||a.Edit249.Text!=='22')throw Error('found');
    }
    for(let n=0;n<=255;n++){
        const m={CAN_Flags7:16,Door_Status:n,CAN_Gear_State:n,CAN_Gear_Num:n,CAN_DC1_Adr:12},
            a=VDCTestVAROscFields(m,8,{CheckBox293:{Checked:true}}),
            b=VDCTestVAROscFields(m,8,{CheckBox293:{Checked:false}}),u=VDCTestVAROscFields(m,8,{});
        const d=n===255?'Нет информации':(n&15)===0?'Двери открыты':(n&15)<=2?'Двери закрыты':'недоступно';
        const g=n===255?'Нет информации':(n&48)===16?'Передача переключается':(n&48)===0?'Передача включена':'недоступно';
        const strStrict=({124:'задняя передача ',125:'нейтраль ',126:'передняя передача '})[n]??'Нет информации';
        if(a.Label606.Caption!==d||a.Edit287.Text!==String(n)||a.Label128.Caption!==g||
            a.Label605.Caption!==(n<125?'задняя передача':n===125?'нейтраль':'передняя передача')||
            b.Label605.Caption!==strStrict||u.Label605.Caption!=='Нет информации')
            throw Error('DC1/gear '+n);
    }
    const a=VDCTestVAROscFields({CAN_Flags7:0,CAN_EBC1_Adr:20,CAN_EBC1_B3:255,Door_Status:2,CAN_DC1_Adr:33},8,{});
    if(a.Label511.Caption!=='EBC1 not Find'||a.Edit249.Text!==''||a.Label501.Caption!=='Нет информации'||
        a.Label606.Caption!=='Нет сообщений DC1'||a.Edit287.Text!==''||a.Edit398.Text!=='33')throw Error('not found');
    const u=VDCTestVAROscFields({Door_Status:0},8,{});
    if(u.Label511.Caption!=='Нет информации'||u.Label606.Caption!=='Нет информации'||u.Edit287.Text!=='')throw Error('no CAN_Flags7');
}`,objBrowserContext);
console.log('2.2.0 EBC1/DC1 gating, all door/gear values and both CheckBox293 interpretations passed');

vm.runInContext(`{
    const raw={Test_VAR5:[0,1,2,20,40,77,0,250],Test_VAR8:[1,2,99,32,0,3,4,5]};
    for(const tip of [4,6,7,8,9]){
        const m=decodeMeasurements(raw,tip),a=VDCTestVAROscFields(m,tip,{});
        if(m.Brake_Deccel1!==(tip<8?40:10317)||m.SelfTun_Engine_PTxx!==(tip<8?77:99)||
            a.Edit242.Text!==(tip<8?'2.00':'0.20')||a.Edit241.Text!=='1.00'||a.Edit243.Text!==(tip<8?'77':'99')||
            a.Edit244.Text!=='10'||m.EBS21_Status1!==4||m.EBS21_Status2!==5)throw Error('block type '+tip);
    }
    const f=new TForm1();f.objData=loadDiagnosticSnapshot(objVDCLegacy,parseIni(''));
    const a=f.VDCTestVAROsc();
    if(a.Edit242.Text!=='2.00'||a.Edit241.Text!=='1.00'||a.Edit243.Text!=='77'||
        a.Edit162.Text!=='Parking'||a.Edit161.Text!==''||a.Edit146.Text!=='0.25')throw Error('legacy example');
    for(const n of [0,124,125,126,250,251,255]){
        const a=VDCTestVAROscFields({EC1_TorquePoint1:n,EC1_TorquePoint5:n},8,{});
        const str=n>=125&&n<=250?String(n-125):'----';
        if(a.Edit234.Text!==str||a.Edit235.Text!==str)throw Error('torque point');
    }
    for(const n of [0,1,32767,32768,0xfdff,0xfe00,65535]){
        const m=decodeMeasurements({Test_VAR6:[n>>>8,n&255,0,0,0,0,0,0],
            ReadCANVAR2_1:[n>>>8,n&255,0,0,0,0,0,0]},8),a=VDCTestVAROscFields(m,8,{});
        if(m.Below_SensPress!==(n<32768?n:0)||a.Edit329.Text!==(n>0&&n<32768?(n/1000).toFixed(2):'----')||
            a.Edit153.Text!==(n<0xfe00?(n/1000).toFixed(2):'недоступно'))throw Error('pressure sentinel');
    }
}`,objBrowserContext);
console.log('2.2.0 legacy/new deceleration formats, torque bounds and pressure sentinels passed');

vm.runInContext(`{
    const names={208:'PSB',214:'PS1',215:'PS2',216:'PS3',217:'PS4'};
    for(let n=0;n<=255;n++){
        const a=ConfigOscFields({PS_CAN_SA:n,ECAS_PS_Offset:n,Config_Cnt:n},String(n));
        if(a.Label570.Caption!==(names[n]??'---')||a.Label583.Caption!==a.Label570.Caption||
            a.Edit368.Text!==(n*0.0027).toFixed(3)||a.Edit369.Text!==String(n)||a.Label380.Caption!==String(n))throw Error('address '+n);
    }
    for(const str of ['',null,'---','214.5','0xD6','abc','256','-1','1e2'])
        if(ConfigOscFields({},str).Label583.Caption!=='---')throw Error('invalid local address '+str);
    for(const n of [-32768,-1024,-1,0,1,32767]){
        const m=decodeMeasurements({Test_VAR6:[0,0,0,0,(n&65535)>>>8,n&255,0,0]},8);
        const a=ConfigOscFields(m,' 214 ');
        if(m.SAS_Zero_Angle!==n||a.Edit272.Text!==(n?(n/Math.PI*180/1024).toFixed(1):'')||a.Label583.Caption!=='PS1')
            throw Error('signed SAS');
    }
    const a=ConfigOscFields({},'217');
    if(a.Edit369.Text!==''||a.Label570.Caption!=='---'||a.Label583.Caption!=='PS4'||a.Label380.Caption!=='')
        throw Error('local independent');
}`,objBrowserContext);
console.log('2.2.0 ConfigOsc all addresses, signed angles, offset, missing data and local input validation passed');

vm.runInContext(`{
    const f=new TForm1(),ini=parseIni('');
    f.objData=loadDiagnosticSnapshot(objVDCPartial,ini);let a=f.VDCTestVAROsc(),b=f.ConfigOsc('215');
    if(a.Edit161.Text!=='недоступно'||a.Edit162.Text!=='недоступно'||a.Edit153.Text!=='недоступно'||
        a.Edit329.Text!=='----'||a.Edit146.Text!==''||a.Edit147.Text!==''||!a.CheckBox313.Indeterminate||
        a.Label511.Caption!=='EBC1 not Find'||a.Label606.Caption!=='Нет сообщений DC1'||a.Edit287.Text!==''||
        a.Edit398.Text!=='0'||a.Label605.Caption!=='Нет информации'||a.Edit204.Text!=='0'||
        a.Edit236.Text!=='2400'||b.Label380.Caption!=='0'||b.Edit272.Text!==''||b.Edit368.Text!==''||
        b.Edit369.Text!==''||b.Label570.Caption!=='---'||b.Label583.Caption!=='PS2')throw Error('partial reset');
    f.objData=loadDiagnosticSnapshot(objCANDemo,ini);a=f.VDCTestVAROsc();b=f.ConfigOsc('214');
    // Earlier packets have some additional source bytes; only unavailable records clear.
    if(a.Edit161.Text!==''||a.Edit242.Text!==''||a.Edit146.Text!=='0.00'||a.Edit232.Text!=='1500'||
        a.Edit217.Text!=='5000'||a.Edit331.Text!=='10000'||a.Edit240.Text!==''||!a.CheckBox313.Indeterminate||
        b.Edit369.Text!==''||b.Label380.Caption!=='')throw Error('shared prior response vs missing record');
    f.objData={};a=f.VDCTestVAROsc();
    if(a.Edit236.Text!==''||a.Edit217.Text!==''||a.Label511.Caption!=='Нет информации'||
        f.ConfigOsc('214').Label583.Caption!=='PS1'||f.ViewMeasurementStatus())throw Error('closed');
}`,objBrowserContext);
console.log('2.2.0 partial, old and closed snapshot reset with independent existing packet/config fields passed');

vm.runInContext(`{
    const keys=['VDCTestVAR1','VDCTestVAR4','Test_VAR5','Test_VAR6','Test_VAR7','ReadCANVAR2_1','CAN_VAR6'];
    const fail=fn=>{let ok=false;try{fn();}catch(e){ok=e instanceof RangeError;}if(!ok)throw Error('expected RangeError');};
    for(const k of keys)for(const a of [null,[],Array(7).fill(0),Array(9).fill(0),[0,0,0,0,0,0,0,-1],
        [0,0,0,0,0,0,0,256],[0,0,0,0,0,0,0,1.5],Array(8)])
        fail(()=>decodeMeasurements({[k]:a},8));
    for(const n of [null,'0',65536,-1,1.1])fail(()=>decodeMeasurements({TCO_Gear_Koef:n},8));
    fail(()=>decodeMeasurements({VDCTestVAR1:Array(8).fill(0)},3));
    const a=decodeMeasurements({VDCTestVAR1:Array(8).fill(255),TCO_Gear_Koef:65535},4);
    if(a.TCO_Koef!==65535||a.TCO_Gear_Koef!==65535||a.Config_Cnt!==65535||a.RearAxle_Load!==65535||
        Object.hasOwn(a,'FrontAxle_Load'))throw Error('word boundary or isolation');
    const raw=objVDCDemo,ini=parseIni(''),copy=loadDiagnosticSnapshot({...raw,objMeasurements:{Test_VAR7:[0,0,0,0,0,99,99,99]}},ini);
    if(copy.objFirmware.ECU_PO_MC1!==12||copy.objMeasurements.PS_CAN_SA!==0||copy.DSC_Flags4s!==raw.DSC_Flags4s)throw Error('independent firmware/flags');
}`,objBrowserContext);
console.log('2.2.0 seven packet and explicit word validation, legacy scope and firmware separation passed');

vm.runInContext(`(async()=>{
    const raw=objVDCDemo,ini=parseIni(''),before=JSON.stringify(raw),a=loadDiagnosticSnapshot(raw,ini);
    const iso=new TFormISO(createDiagnosticSimulator(raw)),b=await acquireDiagnosticSnapshot(iso,raw,ini);
    if(b.Com_Connected_F||JSON.stringify(a.objMeasurements)!==JSON.stringify(b.objMeasurements))throw Error('reread');
    b.objMeasurements.Brake_Deccel1=0;
    const ram=await iso.RAMMOTLoad(0x8000,0x8000+raw.DumpMOT.length);
    const c=loadDiagnosticSnapshot({...raw,DumpMOT:Array.from(ram)},ini);
    if(c.objMeasurements.Brake_Deccel1!==25600||a.objMeasurements.Brake_Deccel1!==25600||
        JSON.stringify(raw)!==before||JSON.stringify(c.objFormConfig)!==JSON.stringify(a.objFormConfig))throw Error('configuration/raw isolation');
    let page=7;
    const s=createDiagnosticSession(raw,()=>ini,()=>{},e=>{throw e;},()=>page);
    const old=createDiagnosticSession(objCANDemo,()=>ini,()=>{},e=>{throw e;},()=>page);
    if(diagnosticPageMode(7,true,true)!=='config-measurements'||diagnosticPageMode(7,true,false)!=='idle'||
        (await s.T1.fnCycle()).objMeasurements.Config_Cnt!==291||await old.T1.fnCycle()!==null)throw Error('settings cycle');
    for(let n of [2,3,5,6,8]){page=n;if(await s.T1.fnCycle()!==null)throw Error('unsupported page');}
    page=4;if((await s.T1.fnCycle()).objMeasurements.Gear_Num!==101)throw Error('tests cycle');
    s.Terminate();old.Terminate();
})()`,objBrowserContext).then(()=>console.log('2.2.0 simulator, explicit configuration reread, settings cycle and prior idle modes passed')).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`{
    const sets=Function(strSensorGuards+'; return {setVDCInputs,setVDCChecks,setConfigOscActions};')();
    const f=new TForm1();f.objData=loadDiagnosticSnapshot(objVDCDemo,parseIni(''));
    const a={...f.VDCTestVAROsc(),...f.ConfigOsc('214')},nodes=new Map();
    function visit(n){nodes.set(n.name,n);n.children.forEach(visit);}
    visit(forms.Form1);
    for(const [k,p] of Object.entries(a)){
        if(!nodes.has(k))throw Error('missing original component '+k);
        if(Object.hasOwn(p,'Text')&&(!sets.setVDCInputs.has(k)||nodes.get(k).type!=='TEdit'))throw Error('editable telemetry '+k);
        if(Object.hasOwn(p,'Checked')&&(!sets.setVDCChecks.has(k)||nodes.get(k).type!=='TCheckBox'))throw Error('editable flag '+k);
    }
    if(sets.setVDCInputs.size!==51||sets.setVDCChecks.size!==5||sets.setConfigOscActions.size!==6||
        sets.setVDCInputs.has('Edit229')||sets.setVDCInputs.has('Edit125')||sets.setVDCChecks.has('CheckBox293'))throw Error('guard scope');
    for(const n of sets.setConfigOscActions)if(EventRegistry.dispatch('Form1',n+'Click',null))throw Error('physical handler '+n);
}`,objBrowserContext);
{
    const source=fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8');
    assert.match(source,/setVDCInputs\.has\(n.name\)\) e.readOnly=true/);
    assert.match(source,/setVDCChecks\.has\(n.name\)\) e.querySelector\(":scope > input"\)\.disabled=true/);
    assert.match(source,/setConfigOscActions\.has\(n.name\)\) componentProperties\(e\)\.Enabled=false/);
    const s=source.match(/EventRegistry\.register\("Form1","Edit229Change",\(\)=>refreshMainDiagnostic\(\)\);/)[0];
    objBrowserContext.strEdit229=s;
    vm.runInContext(`{let n=0;Function('refreshMainDiagnostic',strEdit229)(()=>n++);
        EventRegistry.dispatch('Form1','Edit229Change',null);
        if(n!==1)throw Error('local address event');}`,objBrowserContext);
}
console.log('2.2.0 original field coverage, readonly guards, physical commands blocked and local address handler passed');

vm.runInContext(`{
    const Form1=new TForm1(),objErrorForm={objData:loadDiagnosticSnapshot(objVDCDemo,parseIni(''))};
    const pageOverlays=new Map(),testFields=new Map(),configFields=new Map(),rootFields=new Map(),mapStatus=new Map();
    function field(map,n){
        if(!map.has(n)){
            const input={checked:false,indeterminate:false,disabled:true};
            map.set(n,{hidden:false,dataset:{},style:{},children:[],value:n==='Edit229'?'214':'',input,
                matches:()=>n.startsWith('Edit'),querySelector:q=>n.startsWith('CheckBox')&&q.includes('input')?input:null,
                hasAttribute:()=>false,textContent:''});
        }
        return map.get(n);
    }
    const overlay=(p,map)=>({dataset:{page:p},msg:{textContent:''},querySelector(s){return s==='.overlay-status'?this.msg:field(map,s.slice(17,-2));}});
    const elRoot=overlay('Form1',rootFields);
    const $=n=>{
        if(n==='view')return {querySelector:s=>s==='[data-component="Form1"]'?elRoot:null};
        if(!mapStatus.has(n))mapStatus.set(n,{textContent:''});
        return mapStatus.get(n);
    };
    const fn=Function('Form1','objErrorForm','pageOverlays','$',strRefreshVIN+'; return refreshMainDiagnostic;')(Form1,objErrorForm,pageOverlays,$);
    fn();
    if(rootFields.get('Edit241').value!=='1.50'||rootFields.get('Edit242').value!=='0.50')throw Error('root group');
    pageOverlays.set('TabSheet4',overlay('TabSheet4',testFields));
    pageOverlays.set('TabSheet8',overlay('TabSheet8',configFields));
    fn();
    const a=n=>testFields.get(n),b=n=>configFields.get(n);
    if(a('Edit217').value!=='5000'||a('Edit236').value!=='2400'||a('Label378').style.backgroundColor!=='red'||
        a('Label404').style.backgroundColor!=='aqua'||!a('CheckBox313').input.checked||
        a('CheckBox313').input.indeterminate||a('Label511').textContent!=='EBC1 Find'||testFields.has('Edit241')||
        b('Edit272').value!=='-57.3'||b('Edit368').value!=='0.270'||b('Label570').textContent!=='PS2'||
        b('Label583').textContent!=='PS1'||b('Label583').title!=='PS1'||b('Label380').textContent!=='291')throw Error('full display');
    b('Edit229').value='217';fn();
    if(b('Label583').textContent!=='PS4'||b('Label583').title!=='PS4'||b('Edit369').value!=='215'||b('Edit229').value!=='217')throw Error('local address preview');
    b('Edit229').value='';fn();if(b('Label583').textContent!=='---'||b('Label583').title!=='---')throw Error('empty address');
    objErrorForm.objData=loadDiagnosticSnapshot(objVDCPartial,parseIni(''));fn();
    if(a('Edit153').value!=='недоступно'||a('Edit161').value!=='недоступно'||a('Label378').style.backgroundColor!==''||
        !a('CheckBox313').input.indeterminate||a('Label511').textContent!=='EBC1 not Find'||
        b('Edit272').value!==''||b('Edit369').value!==''||b('Label380').textContent!=='0'||
        rootFields.get('Edit242').value!=='')throw Error('partial reset');
    objErrorForm.objData={};fn();
    if(a('Edit236').value!==''||b('Label380').textContent!==''||$('measurementStatus').textContent!=='')throw Error('close');
}`,objBrowserContext);
console.log('2.2.0 actual UI refresh of Test/UTIL/root panels, deferred mount, address preview and reset passed');

// 2.3.0: sensor and lamp display (captured values, no ECU transport).
for (const [k,n] of [["objSensLampDemo","diagnostic-sens-lamp-demo.json"],["objSensLampPartial","diagnostic-sens-lamp-partial-demo.json"]])
    objBrowserContext[k]=JSON.parse(fs.readFileSync(path.join(__dirname,"../examples",n),"utf8"));
objBrowserContext.strSensLampIni=fs.readFileSync(path.join(__dirname,"../examples/diagnostic-sens-lamp-demo.ini"),"utf8");
vm.runInContext(`{
    const a=objSensLampDemo.objSensOsc,d=decodeSensOsc(a,6);
    if(d.NumCh_Block!==6||d.arrHistory.length!==36||d.SenOscData[0]!==100||d.arrHistory[10][0]!==null)throw Error('decoded samples');
    d.SenOscData[0]=0;d.arrHistory[0][0]=0;
    if(a.SenOscData[0]!==100||a.arrHistory[0][0]===0)throw Error('aliased sensor data');
    const bad=[null,{}, {SenOscData:Array(19).fill(1)}, {SenOscData:Array(20).fill(-1)},
        {SenOscData:Array(20).fill('1')},{SenOscData:Array(20).fill(65536)},
        {SenOscData:Array(20).fill(0),arrHistory:[[0]]},
        {SenOscData:Array(20).fill(0),arrHistory:Array(2049).fill(Array(20).fill(0))}];
    for(const q of bad){let ok=false;try{decodeSensOsc(q);}catch(e){ok=true;}if(!ok)throw Error('invalid sensor');}
    let ok=false;try{decodeSensOsc(a,4);}catch(e){ok=true;}if(!ok)throw Error('mismatch');
    const p=decodeSensOsc({SenOscData:Array(20).fill(null)},4);
    if(p.SenOscData[0]!==null||decodeSensOsc(undefined,4)!==undefined)throw Error('unknown');
    const l=decodeLampOsc(objSensLampDemo.objLampOsc,8);l.BufLampOsc[0]=0;
    if(objSensLampDemo.objLampOsc.BufLampOsc[0]!==16||decodeLampOsc(objSensLampDemo.objLampOsc,3).BufLampOsc[7]!==null)throw Error('lamp copies/legacy');
    for(const a of [[1],Array(8).fill(256),Array(8).fill(-1),Array(8).fill('0')]){
        let ok=false;try{decodeLampOsc({BufLampOsc:a},8);}catch(e){ok=true;}if(!ok)throw Error('invalid lamp');
    }
}`,objBrowserContext);
console.log('2.3.0 snapshot validation, null/zero, 4/6 channels and isolation passed');

vm.runInContext(`{
    const a=decodeSensOsc(objSensLampDemo.objSensOsc,6);
    const f=SensOscFields(a,8,6,[true,true,true,true,true,true]),p=f.objFields;
    const expected={Label71:'1.96',Label75:'2.94',Label76:'3.92',Label77:'4.90',Label78:'10',Label79:'10',
        Label80:'11',Label102:'12',Label110:'1.94',Label111:'2.13',Label112:'2.33',Label170:'2.52',
        Label183:'2.28',Label184:'1.64',Label185:'1.32',Label186:'1.16',Label175:'0.97',Label176:'1.16',
        Label177:'1.36',Label178:'1.55',Label215:'12',Label216:'12',Label217:'5.88',Label218:'6.86',
        Label219:'2.72',Label220:'2.91',Label221:'1.75',Label222:'1.94',Label223:'2.00',Label224:'3.00'};
    for(const [k,v] of Object.entries(expected))if(p[k].Caption!==v)throw Error(k+': '+p[k].Caption);
    if(p.GroupBox40.Caption!=='Тест биения'||p.Label179.Visible||f.nFrames!==37||f.arrSeries.length!==12||
        f.arrSeries[0].arrValues[10]!==null||f.arrSeries[0].arrValues[36]!==100)throw Error('graph/units');
    const off=SensOscFields(a,8,6,[false,true,true,true,true,false]);
    if(off.objFields.Label71.Caption!==''||off.objFields.Label218.Caption!==''||off.objFields.Label101.Visible||
        off.arrSeries.some(s=>[1,5,22,24].includes(s.nChannel)))throw Error('selection');
    const four=SensOscFields(decodeSensOsc(objSensLampPartial.objSensOsc,4),6,4,[true,true,true,true,true,true]);
    if(four.objFields.Label217.Visible||four.objFields.Label71.Caption!=='1.96'||four.objFields.Label75.Caption!==''||
       four.objFields.Label79.Caption!==''||four.arrSeries.length!==8)throw Error('four');
    if(SenOscValue(1,100,7)!==1.06||Math.abs(SenOscValue(9,100,7)-1.31)>1e-10||
        SenOscValue(13,100,7)!==1||SenOscValue(13,128,8,true)!==2||SenOscValue(13,0,8)!==1||
        SenOscValue(13,0,6)!==undefined||SenOscValue(9,100,3)!==100)throw Error('type formula');
    const old=SensOscFields(a,3,6,Array(6).fill(true)).objFields;
    if(old.GroupBox40.Caption!=='Act Test'||!old.Label179.Visible||old.Label183.Caption!=='2.00')throw Error('legacy label');
}`,objBrowserContext);
console.log('2.3.0 all 30 source captions, 3 type branches, plot history and channel selection passed');

vm.runInContext(`{
    const a=decodeSensOsc(objSensLampDemo.objSensOsc,6),ini=parseIni(strSensLampIni);
    const ok=SensOsc_CheckFields(a,8,ini,true);
    if(ok.objFields.Edit425.Text!=='Ok'||ok.objFields.Edit425.Color!=='clmoneygreen'||!ok.SenOscTest_Result.every(v=>v===1))throw Error('threshold complete');
    if(SensOsc_CheckFields(a,8,ini,false).objFields.Edit425.Visible)throw Error('disabled check');
    if(SensOsc_CheckFields(a,8,parseIni(''),true).objFields.Edit425.Text!=='Нет данных')throw Error('no thresholds');
    if(SensOsc_CheckFields(decodeSensOsc(objSensLampPartial.objSensOsc,4),6,ini,true).objFields.Edit425.Text!=='Нет данных')throw Error('partial');
    const raw={SenOscData:Array(20).fill(null)};raw.SenOscData[4]=3; raw.SenOscData[5]=5;
    const b=decodeSensOsc(raw,4),r=SensOsc_CheckFields(b,3,parseIni('[PcbSS_Test_Result]\\n5=2\\n6=2'),true);
    if(r.SenOscTest_Result[4]!==1||r.SenOscTest_Result[5]!==1)throw Error('Delphi Round half even');
    for(const [n,word,thr] of [[9,80,100],[9,120,100],[13,0,1],[5,20,11],[1,1250,19.6]]){
        const b={SenOscData:Array(20).fill(null)};b.SenOscData[n-1]=word;
        const r=SensOsc_CheckFields(decodeSensOsc(b,4),3,parseIni('[PcbSS_Test_Result]\\n'+n+'='+thr),true);
        if(r.SenOscTest_Result[n-1]!== (n===13?null:0))throw Error('strict boundary '+n);
    }
    const bad=SensOsc_CheckFields(a,8,parseIni('[PcbSS_Test_Result]\\n5=999'),true);
    if(bad.objFields.Edit425.Text!=='False'||bad.objFields.Edit425.Color!=='clred')throw Error('known fail');
}`,objBrowserContext);
console.log('2.3.0 SS_Check strict tolerances, Delphi rounding, runout difference and missing thresholds passed');

vm.runInContext(`{
    const a=decodeLampOsc(objSensLampDemo.objLampOsc,8),fields=LampOscFields(a,8,12,{BrakeDemand:70},parseIni(''));
    if(fields.Label97.Caption!=='включен'||fields.Label125.Caption!=='включен'||fields.Label124.Caption!=='включен'||
        fields.Label191.Caption!=='включен'||fields.Label125.FontColor!=='aqua'||fields.LampABS.LampState!=='on'||
        fields.LampASR.LampState!=='off'||fields.LampVDC.LampState!=='on'||fields.Edit13.Text!=='3.50'||
        fields.Label143.Caption!=='Нет информации')throw Error('new lamp');
    const p=LampOscFields(decodeLampOsc(objSensLampPartial.objLampOsc,6),6,4,{},parseIni(''));
    if(p.Label143.Caption!=='включен'||p.Label125.Caption!=='Нет информации'||p.Label191.Caption!=='Нет информации'||
       p.LampABS.LampState!=='off'||p.LampVDC.LampState!=='unknown'||p.Edit13.Text!=='')throw Error('partial lamps');
    const z=decodeLampOsc({BufLampOsc:Array(8).fill(0)},8);
    for (const k of ['Label97','Label125','Label124','Label191','Label143'])
        if(LampOscFields(z,8,4,{},parseIni(''))[k].Caption!=='выключен')throw Error('zero '+k);
    const old=decodeLampOsc({BufLampOsc:[20,0,8,16,0,0,0,8]},3);
    if(LampOscFields(old,3,12,{},parseIni('[SenPress]\\nK_u=0.25')).Edit13.Text!=='5.00'||
       LampOscFields(old,3,12,{},parseIni('')).Edit13.Text!=='2.00'||
       LampOscFields(old,3,4,{},parseIni('')).LampVDC.LampState!=='unknown')throw Error('old pressure');
    if(LampOscFields(a,8,0,{BrakeDemand:70}).Edit13.Text!==''||
       LampOscFields(a,8,undefined,{BrakeDemand:70}).Label143.Caption!=='Нет информации'||
       LampOscFields(a,8,12,{}).Edit13.Text!=='')throw Error('missing config/pressure');
    if(LampOscFields(undefined,8,12,{BrakeDemand:0}).Edit13.Text!=='0.00')throw Error('known zero pressure');
    for(const [n,mask,key] of [[3,16,'Label97'],[1,16,'Label125'],[3,4,'Label124'],[6,8,'Label191'],
        [3,8,'Label143'],[4,8,'LampABS'],[4,16,'LampASR'],[8,8,'LampVDC']]){
        for(let b=0;b<=255;b++){
            const a=Array(8).fill(0);a[n-1]=b;
            const f=LampOscFields(decodeLampOsc({BufLampOsc:a},8),8,4,{})[key];
            if(key.startsWith('Lamp')?f.LampState!==((b&mask)?'on':'off'):f.Caption!==((b&mask)?'включен':'выключен'))
                throw Error('lamp mask '+key+' '+b);
        }
    }
}`,objBrowserContext);
console.log('2.3.0 exhaustive LampOsc masks, analog/digital stop, legacy coefficient and partial state passed');

vm.runInContext(`{
    const Form1=new TForm1(),ini=parseIni(strSensLampIni);
    const raw=objSensLampDemo,before=JSON.stringify(raw);
    Form1.objData=loadDiagnosticSnapshot(raw,ini);
    const c=Object.keys(Form1.objData.objFormConfig).length;
    if(Form1.SensOsc_Check(true).objFields.Edit425.Text!=='Ok'||Form1.LampOsc().Edit13.Text!=='3.50'||
        !Form1.ViewMeasurementStatus().includes('Датчики: 37')||Form1.objData.Com_Connected_F||
        JSON.stringify(raw)!==before)throw Error('integration');
    Form1.objData.DiagIni=parseIni('');
    if(Form1.SensOsc_Check(true).objFields.Edit425.Text!=='Нет данных')throw Error('INI refresh');
    Form1.objData=loadDiagnosticSnapshot(objSensLampPartial,ini);
    if(Form1.SensOsc().nChannels!==4||Form1.SensOsc_Check(true).objFields.Edit425.Text!=='Нет данных'||
        !Form1.ViewMeasurementStatus().includes('Датчики: 1'))throw Error('sensor only');
    Form1.objData=loadDiagnosticSnapshot(objVDCDemo,ini);
    if(Form1.SensOsc().nFrames!==0||Form1.LampOsc().LampABS.LampState!=='unknown')throw Error('older reset');
    Form1.objData={};
    if(Form1.SensOsc().objFields.Label71.Caption!==''||Form1.LampOsc().Edit13.Text!==''||
        Form1.LampOsc().LampVDC.LampState!=='unknown'||Form1.ViewMeasurementStatus()!=='')throw Error('closed');
}`,objBrowserContext);
console.log('2.3.0 full, partial, prior and closed snapshot view integration passed');

vm.runInContext(`{
    const Form1=new TForm1(),objErrorForm={objData:loadDiagnosticSnapshot(objSensLampDemo,parseIni(strSensLampIni))};
    const arrSensOscSelected=Array(6).fill(true);
    const pageOverlays=new Map(),testFields=new Map(),sensorFields=new Map(),rootFields=new Map(),mapStatus=new Map();
    const calls=[];
    const ctx={fillRect(){},fillText(t){calls.push(t);},beginPath(){},moveTo(){},lineTo(){},stroke(){}};
    function field(map,n){
        if(!map.has(n)){
            const input={checked:true,disabled:false};
            map.set(n,{hidden:false,dataset:{component:n},style:{},children:[],value:'',input,
                matches:()=>n.startsWith('Edit'),querySelector:q=>n.startsWith('CheckBox')&&q.includes('input')?input:null,
                hasAttribute:()=>n==='GroupBox40',setAttribute(k,v){this[k]=v;},textContent:'',
                ...(n==='PaintBox2'?{width:652,height:220,getContext:()=>ctx}:{})});
        }
        return map.get(n);
    }
    let objLatestSSCheck,objLatestSSReview;
    const sensor={dataset:{component:'TabSheet6'},querySelector:q=>field(sensorFields,q.slice(17,-2)),
        fnRefreshSSCheckDetail(obj,review){objLatestSSCheck=obj;objLatestSSReview=review;}};
    const overlay=(p,map)=>({dataset:{page:p},msg:{textContent:''},querySelector(s){
        if(s==='.overlay-status')return this.msg;
        if(s==='[data-component="TabSheet6"]')return sensor;
        return field(map,s.slice(17,-2));
    }});
    const elRoot=overlay('Form1',rootFields);
    const $=n=>{if(n==='view')return {querySelector:()=>elRoot};
        if(!mapStatus.has(n))mapStatus.set(n,{textContent:''});return mapStatus.get(n);};
    const fn=Function('Form1','objErrorForm','pageOverlays','$','arrSensOscSelected',strRefreshVIN+'; return refreshMainDiagnostic;')(Form1,objErrorForm,pageOverlays,$,arrSensOscSelected);
    fn();
    if(rootFields.get('LampABS').dataset.lampState!=='on')throw Error('root lamp before open');
    pageOverlays.set('TabSheet4',overlay('TabSheet4',testFields));
    fn();
    const q=n=>sensorFields.get(n),t=n=>testFields.get(n);
    if(q('Edit425').value!=='Ok'||q('Edit425').style.backgroundColor!=='#c0dcc0'||q('Label71').textContent!=='1.96'||
        t('Label97').textContent!=='включен'||t('Edit13').value!=='3.50'||!calls.some(t=>t.includes('37'))||
        objLatestSSCheck?.objSummary.nPass!==30||objLatestSSReview?.nFrames!==37||
        objLatestSSReview.objSource!==Form1.objData.objSensOsc)throw Error('full DOM');
    // Verify the live-only drawing branch using the same known valid points.
    objErrorForm.objData.bLiveSensorSweep=true;objErrorForm.objData.bCapturedSensorHistory=true;objErrorForm.objData.nSensorDropped=0;
    fn();
    if(!calls.includes("Развёртка 1: 37/256 · всего 37")||!q('PaintBox2').title.includes("0–512"))throw Error("live canvas sweep");
    delete objErrorForm.objData.bLiveSensorSweep;delete objErrorForm.objData.bCapturedSensorHistory;delete objErrorForm.objData.nSensorDropped;
    fn();if(q('PaintBox2').title.includes("0–512"))throw Error("offline canvas scale");
    q('CheckBox27').input.checked=false;arrSensOscSelected[0]=false;fn();
    if(q('Label71').textContent!==''||!q('Label101').hidden||q('Edit425').value!=='Ok')throw Error('local selection');
    objErrorForm.objData=loadDiagnosticSnapshot(objSensLampPartial,parseIni(strSensLampIni));fn();
    if(!q('CheckBox46').input.disabled||!q('Label217').hidden||q('Edit425').value!=='Нет данных'||
        t('Label143').textContent!=='включен'||t('Edit13').value!==''||rootFields.get('LampVDC').dataset.lampState!=='unknown'||
        objLatestSSCheck?.objSummary.nUnknown!==18||objLatestSSCheck.objSummary.nTotal!==20||
        objLatestSSReview?.nFrames!==1)throw Error('partial DOM');
    objErrorForm.objData=loadDiagnosticSnapshot(objSensLampDemo,parseIni(strSensLampIni));fn();
    if(q('CheckBox46').input.disabled||!q('CheckBox46').input.checked||!q('CheckBox47').input.checked||q('CheckBox27').input.checked)
        throw Error('six channel preferences after short capture');
    q('CheckBox331').input.checked=false;fn();if(!q('Edit425').hidden||objLatestSSCheck.objFields.Edit425.Visible||
        objLatestSSReview!==null)throw Error('SS_Check visibility');
    objErrorForm.objData={};fn();
    if(q('Label75').textContent!==''||t('Label143').textContent!=='Нет информации'||
        rootFields.get('LampABS').dataset.lampState!=='unknown'||!calls.includes('Нет данных датчиков')||
        objLatestSSCheck.arrRows.length!==0||objLatestSSReview!==null)throw Error('DOM reset');
}`,objBrowserContext);
console.log('2.3.0 actual refreshMainDiagnostic: root lamps, SS_Check, canvas, selection and partial/closed resets passed');

{
    const source=fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8');
    assert.match(source,/setSensOscInputs\.has\(n.name\)\) e.readOnly=true/);
    assert.match(source,/setLampOscActions\.has\(n.name\)\) \{\s*e.disabled=true;\s*e.onclick=null;/);
    assert.match(source,/n.name==="CheckBox331"\) e.addEventListener\("change",\(\)=>fnRefreshSensOsc\(\)\)/);
    const s=source.match(/EventRegistry.register\("Form1","CheckBox1Click",Sender=>\{[\s\S]*?\n        \}\);/)[0];
    objBrowserContext.strSSClick=s;
    vm.runInContext(`{let n=0;Function('fnRefreshSensOsc','pageOverlays',strSSClick)(()=>n++,new Map());
        for(const i of [27,28,29,30,46,47])EventRegistry.dispatch('Form1','CheckBox1Click',{dataset:{component:'CheckBox'+i}});
        EventRegistry.dispatch('Form1','CheckBox1Click',{dataset:{component:'CheckBox1'}});
        if(n!==6)throw Error('selection event scope');
        for(const k of ['LampABSClick','LampASRClick','LampVDCClick'])if(EventRegistry.dispatch('Form1',k,null))throw Error('hardware handler');
    }`,objBrowserContext);
}
console.log('2.3.0 local checkbox event scope and read-only/lamp guards passed');

vm.runInContext(`(async()=>{
    const raw=objSensLampPartial,ini=parseIni(strSensLampIni),before=JSON.stringify(raw);
    const iso=new TFormISO(createDiagnosticSimulator(raw));
    const d=await acquireDiagnosticSnapshot(iso,raw,ini);
    if(d.objSensOsc.NumCh_Block!==4||d.objLampOsc.BufLampOsc[2]!==24||
        d.objMeasurements!==undefined||JSON.stringify(raw)!==before||d.Com_Connected_F)throw Error('reread');
    let nPage=4,nView=0,err;
    const session=createDiagnosticSession(raw,()=>ini,()=>nView++,e=>{err=e;},()=>nPage);
    session.Start();
    await new Promise(r=>setTimeout(r,260));
    session.Terminate();
    if(err||!nView)throw Error('page 4 sensor-only cycle '+err);
})()`,objBrowserContext).then(()=>console.log('2.3.0 sensor-only simulator reread and page 4 cycle passed')).catch(e=>{console.error(e);process.exitCode=1;});

// 2.4.0 — Osc_Deffinition and source DFM identities.
vm.runInContext(`{
    const root=forms.Form1.children.find(n=>n.name==='PageControl1').children.find(n=>n.name==='OscPage');
    const map=new Map();(function visit(n){map.set(n.name,n);n.children.forEach(visit);})(root);
    const m=new OscPlayback(()=>0);
    const a=m.Osc_Deffinition();
    const colors={clRed:'#ff0000',clLime:'#00ff00',clGreen:'#008000',clMaroon:'#800000'};
    if(a.length!==24||a.some(c=>c.Available||c.Enabled))throw Error('empty definitions');
    for(let i=0;i<24;i++){
        const {CheckBox,OscLabel,AddressEdit,Color}=a[i],l=map.get(OscLabel),c=map.get(CheckBox),e=map.get(AddressEdit);
        if(!l||!c||!e||text(c.props.Caption)!=='Ch'+(i+1)||c.props.OnClick!=='CheckBox1Click'||
            Color!==(colors[l.props['Font.Color']]||'#000000')||e.props.OnClick!=='EditAdrOssClick')throw Error('DFM mapping '+i);
    }
    const expectedChecks=[1,2,3,4,5,6,7,8,9,10,11,12,86,87,88,89,100,101,102,103,341,342,343,346];
    const expectedLabels=[56,57,58,59,60,61,62,63,64,65,66,67,259,260,261,262,279,280,281,282,687,689,690,691];
    if(JSON.stringify(arrOscChecks)!==JSON.stringify(expectedChecks)||JSON.stringify(arrOscLabels)!==JSON.stringify(expectedLabels))throw Error('source mapping');
    for(const n of [12,16,20,24]){
        m.Load([{TimerSynch:0,Osc:Array(n).fill(0)}],n);
        if(m.View().arrChannels.filter(c=>c.Available).length!==n)throw Error('format '+n);
        m.Start();
        if(m.View().arrCaptions.filter(s=>s==='0').length!==n)throw Error('zero is known');
    }
    const sel=Array(24).fill(true);sel[0]=false;sel[23]=false;
    m.Osc_Deffinition(sel);sel[0]=true;
    if(m.View().arrChannels[0].Enabled||m.View().arrCaptions[0]!==''||m.View().arrChannels[23].Enabled)throw Error('selection copied');
    m.Load([{TimerSynch:0,Osc:Array(12).fill(0)}],12);
    m.Load([{TimerSynch:0,Osc:Array(24).fill(0)}],24);
    if(m.View().arrChannels[23].Enabled||!m.View().arrChannels[22].Enabled)throw Error('selection retained');
}`,objBrowserContext);
console.log('2.4.0 all 24 Delphi component/color assignments, selection and 12/16/20/24 formats passed');

vm.runInContext(`{
    let now=100;
    const m=new OscPlayback(()=>now),a=[10,110,210,310].map((t,i)=>({TimerSynch:t,Osc:Array(12).fill(i)}));
    const before=JSON.stringify(a);
    m.Load(a,12);
    if(m.View().arrSweep.length||m.View().arrCaptions.some(Boolean)||m.bRunning)throw Error('initial');
    m.Button10Click();
    if(!m.bRunning||m.nIndex!==1||m.View().arrCaptions[0]!=='0')throw Error('first sample');
    now=250;m.Osc();
    if(m.nIndex!==2||m.View().nTimestamp!==110||m.View().arrSweep.length!==2)throw Error('relative clock');
    now=260;m.Button10Click();
    if(m.bRunning||m.fElapsed!==160)throw Error('pause selected time');
    now=1260;m.Osc();
    if(m.nIndex!==2||m.fElapsed!==160)throw Error('paused time must freeze');
    m.Button10Click();now=1299;m.Osc();
    if(m.nIndex!==2)throw Error('resume early');
    now=1300;m.Osc();
    if(m.nIndex!==3||m.View().arrSweep.length!==3)throw Error('resume proper');
    now=1400;m.Osc();
    if(m.bRunning||m.nIndex!==4||m.View().arrCaptions[0]!=='3'||JSON.stringify(a)!==before)throw Error('completion');
    m.Button10Click();if(!m.bRunning||m.nIndex!==1||m.View().arrCaptions[0]!=='0')throw Error('restart after completion');
    m.Rewind();if(m.bRunning||m.nIndex||m.View().arrSweep.length||m.OscPos!==1)throw Error('rewind');
}`,objBrowserContext);
console.log('2.4.0 timestamp playback, pause duration, resume, completion, restart and unchanged source passed');

vm.runInContext(`{
    let now=0;
    const m=new OscPlayback(()=>now),a=Array.from({length:1500},(_,i)=>({TimerSynch:i,Osc:Array(24).fill(i%256)}));
    m.Load(a,24);m.Start();
    now=598;m.Osc();if(m.View().arrSweep.length!==599||m.OscPos!==599)throw Error('full sweep');
    now=599;m.Osc();if(m.View().arrSweep.length!==1||m.OscPos!==1||m.View().arrSweep[0]!==a[599])throw Error('wrap');
    now=1240;m.Osc();
    if(m.nIndex!==1241||m.nSweepStart!==1198||m.View().arrSweep.length!==43||m.OscPos!==43)throw Error('multiple due sweeps');
    m.OscStartPos();
    if(m.nIndex!==1241||m.OscPos!==1||!m.bRunning||m.View().arrCaptions.some(Boolean)||m.View().arrSweep.length)throw Error('clear without rewind');
    now=1241;m.Osc();if(m.View().arrSweep.length!==1||m.View().arrSweep[0]!==a[1241])throw Error('clear resumes');
    m.Pause();m.OscStartPos();if(m.bRunning||m.nIndex!==1242||m.View().arrSweep.length)throw Error('paused clear');
    m.Rewind();m.Load(Array.from({length:1200},(_,i)=>({TimerSynch:0,Osc:Array(12).fill(i%256)})),12);m.Start();
    if(m.bRunning||m.nIndex!==1200||m.View().arrSweep.length!==2||m.View().arrSweep[0].Osc[0]!==1198%256)throw Error('equal timestamp multi-wrap');
}`,objBrowserContext);
console.log('2.4.0 599-sample sweep, wrap, batched due frames and clear/rewind isolation passed');

vm.runInContext(`{
    const m=new OscPlayback(()=>0),good={TimerSynch:0,Osc:Array(12).fill(2)};
    for(const [a,n] of [[null,12],[[good],10],[[{TimerSynch:NaN,Osc:good.Osc}],12],
        [[{TimerSynch:0.5,Osc:good.Osc}],12],[[{...good,TimerSynch:2},good],12],[[{...good,Osc:[0]}],12],
        [[{...good,Osc:Array(12).fill(256)}],12],[[{...good,Osc:Array(12).fill(-1)}],12],
        [[{...good,Osc:Array(12).fill('1')}],12],[[{...good,Osc:Array(12).fill(null)}],12],
        [[{...good,Osc:Array(12)}],12]]) {
        m.Load([good],12);m.Start();
        let b=false;try{m.Load(a,n);}catch(e){b=true;}
        if(!b||m.bRunning||m.NumberOsc||m.View().arrSweep.length||m.View().nTotal||m.View().arrCaptions.some(Boolean))throw Error('invalid replacement retained prior data');
    }
    m.Load([],16);if(m.Start()||m.View().nTotal)throw Error('empty format');
    m.Load([],0);if(m.View().arrChannels.some(c=>c.Available))throw Error('clear format');
    for(const a of [null,Array(23).fill(true),Array(24).fill(1),Array(24)]){
        let ok=false;try{m.Osc_Deffinition(a);}catch(e){ok=true;}if(!ok)throw Error('bad selection');
    }
}`,objBrowserContext);
console.log('2.4.0 malformed or empty records, invalid timestamps and stale-state clearing passed');

for(const [name,n,count] of [['road-demo-24.bin',24,51],['osc-demo-12.bin',12,240],['osc-demo-24-sweep.bin',24,650]]){
    const b=fs.readFileSync(path.join(__dirname,'../examples',name));
    objBrowserContext.bufOscDemo=new Uint8Array(b);
    objBrowserContext.nOscDemo=n;objBrowserContext.nFrameDemo=count;
    vm.runInContext(`{
        const frames=decodeRoad(bufOscDemo,nOscDemo);
        if(frames.length!==nFrameDemo)throw Error('demo frame count');
        let now=0;
        const f=new TForm1();
        f.objOscPlayback=new OscPlayback(()=>now);f.objOscPlayback.Load(frames,nOscDemo);
        f.Button10Click();now=frames.at(-1).TimerSynch-frames[0].TimerSynch;f.Osc();
        if(f.objOscPlayback.nIndex!==nFrameDemo||f.objOscPlayback.bRunning||
            +f.objOscPlayback.View().arrCaptions[nOscDemo-1]!==frames.at(-1).Osc[nOscDemo-1])throw Error('actual demo');
        const encoded=encodeRoad(frames,nOscDemo);
        if(encoded.length!==bufOscDemo.length||encoded.some((b,i)=>b!==bufOscDemo[i]))throw Error('record modified');
        if(nFrameDemo===51&&(f.objOscPlayback.View().arrCaptions[0]!=='50'||f.objOscPlayback.View().arrCaptions[23]!=='73'))throw Error('existing expected values');
        f.OscStartPos();if(f.objOscPlayback.View().arrSweep.length)throw Error('facade clear');
        f.Osc_Deffinition(Array(24).fill(false));if(f.objOscPlayback.View().arrCaptions.some(Boolean))throw Error('facade select');
    }`,objBrowserContext);
}
console.log('2.4.0 real demo files and TForm1 facade preserve byte-for-byte road format passed');

{
    const source=fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8');
    objBrowserContext.strOscRender=source.slice(source.indexOf('    function renderOscilloscope('),source.indexOf('    function openPage('));
    vm.runInContext(`{
        const draw=Function(strOscRender+';return renderOscilloscope;')();
        const map=new Map(),lines=[],texts=[];
        const ctx={fillRect(){},beginPath(){},moveTo(x,y){lines.push([x,y]);},lineTo(x,y){lines.push([x,y]);},stroke(){},setLineDash(){},fillText(s){texts.push(s);}};
        const canvas={width:601,height:256,getContext:()=>ctx};
        const msg={textContent:''},btnClear={},btnRewind={};
        function field(n) {
            if(!map.has(n)) {
                const input={checked:true,disabled:false};
                map.set(n,{style:{},textContent:'',input,querySelector:()=>input});
            }
            return map.get(n);
        }
        const dialog={querySelector(s){
            if(s==='.overlay-status')return msg;
            if(s==="[data-osc-action='clear']")return btnClear;
            if(s==="[data-osc-action='rewind']")return btnRewind;
            const n=s.slice(17,-2);if(n==='OscBox')return canvas;
            return field(n);
        }};
        let now=0;const m=new OscPlayback(()=>now);
        draw(dialog,m.View());if(!field('Button10').disabled||!field('CheckBox1').input.disabled||!msg.textContent.includes('Загрузите'))throw Error('no record DOM');
        m.Load([{TimerSynch:0,Osc:Array.from({length:12},(_,i)=>i)},{TimerSynch:10,Osc:Array.from({length:12},(_,i)=>255-i)}],12);
        draw(dialog,m.View());
        if(field('Button10').disabled||field('CheckBox12').input.disabled||!field('CheckBox86').input.disabled||field('Label56').textContent!=='')throw Error('12-channel initial');
        m.Start();now=10;m.Osc();draw(dialog,m.View());
        if(field('Label56').textContent!=='255'||field('Label67').textContent!=='244'||field('Label259').textContent!==''||
            !lines.some(([x,y])=>x===1&&y===255)||!lines.some(([x,y])=>x===2&&y===0)||
            btnClear.disabled||!msg.textContent.includes('завершено'))throw Error('trace pixel/captions');
        draw(dialog,{...m.View(),arrMonitorAddressDetails:["BIN · паспорт · TEST"]});
        if(!field('Label56').title.includes('BIN · паспорт · TEST')||field('Label56').textContent!=='255')throw Error('osc symbol tooltip');
        draw(dialog,m.View());if(field('Label56').title.includes('TEST'))throw Error('osc symbol reset');
        const selected=Array(24).fill(false);selected[1]=true;
        m.Osc_Deffinition(selected);draw(dialog,m.View());
        if(field('Label56').textContent!==''||field('Label57').textContent!=='254'||field('CheckBox1').input.checked)throw Error('hidden');
        m.OscStartPos();draw(dialog,m.View());
        if(field('Label57').textContent!==''||!btnClear.disabled||btnRewind.disabled)throw Error('clear display');
        m.Load([],0);draw(dialog,m.View());if(!btnRewind.disabled||!field('Button10').disabled||!field('CheckBox1').input.disabled)throw Error('unload');
    }`,objBrowserContext);
}
console.log('2.4.0 actual OscBox DOM/canvas path, labels, controls, selection and reset passed');

{
    const source=fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8');
    const start=source.indexOf('        let nOscTimer=null;'),end=source.indexOf('        // Edit229Change',start);
    objBrowserContext.strOscEvents=source.slice(start,end);
    vm.runInContext(`{
        let now=0,renderCount=0,nId=0,timers=new Map(),sens=0;
        const Form1=new TForm1();Form1.objOscPlayback=new OscPlayback(()=>now);
        const checks=Array(24).fill(true);
        const pageOverlays=new Map([['OscPage',{querySelector(q){
            const n=Number(q.slice(25,-2)),i=arrOscChecks.indexOf(n);
            if(i<0)throw Error('checkbox '+q);
            return {querySelector:()=>({checked:checks[i]})};
        }}]]);
        const f=Function('Form1','pageOverlays','renderOscilloscope','setInterval','clearInterval','fnRefreshSensOsc',
            'let fnRefreshOsc,fnPauseOsc,fnClearOsc,fnRewindOsc;'+strOscEvents+
            ';return {loadOscRecording,fnPauseOsc,fnClearOsc,fnRewindOsc};')
            (Form1,pageOverlays,()=>renderCount++,cb=>{timers.set(++nId,cb);return nId;},id=>timers.delete(id),()=>sens++);
        const a=Array.from({length:5},(_,i)=>({TimerSynch:i*100,Osc:Array(12).fill(i)}));
        f.loadOscRecording(a,12);
        EventRegistry.dispatch('Form1','Button10Click',null);
        if(timers.size!==1||Form1.objOscPlayback.nIndex!==1)throw Error('start timer');
        checks[0]=false;
        EventRegistry.dispatch('Form1','CheckBox1Click',{dataset:{component:'CheckBox1'}});
        if(Form1.objOscPlayback.View().arrChannels[0].Enabled||sens)throw Error('osc event');
        EventRegistry.dispatch('Form1','CheckBox1Click',{dataset:{component:'CheckBox27'}});if(sens!==1)throw Error('sensor regression');
        now=100;for(const cb of timers.values())cb();
        f.fnPauseOsc();if(timers.size||Form1.objOscPlayback.bRunning||Form1.objOscPlayback.nIndex!==2)throw Error('close pause');
        now=500;f.fnClearOsc();if(Form1.objOscPlayback.View().arrSweep.length||Form1.objOscPlayback.nIndex!==2)throw Error('clear paused');
        EventRegistry.dispatch('Form1','Button10Click',null);
        now=800;for(const cb of timers.values())cb();
        if(timers.size||Form1.objOscPlayback.nIndex!==5||Form1.objOscPlayback.bRunning)throw Error('timer completion');
        EventRegistry.dispatch('Form1','Button10Click',null);
        f.fnRewindOsc();if(timers.size||Form1.objOscPlayback.nIndex)throw Error('rewind clears timer');
        f.loadOscRecording();if(Form1.objOscPlayback.NumberOsc||Form1.objOscPlayback.View().nTotal||renderCount<7)throw Error('format reset');
    }`,objBrowserContext);
    assert.match(source,/if \(n.name==="OscPage"\) \{fnCloseOscRAMPicker\(false\);fnPauseOsc\(\);\}/);
    assert.match(source,/if \(n.name==="OscPage"\) fnRefreshOsc\(\)/);
    assert.match(source,/setOscAddressFields.has\(n.name\)\) \{\s*e.readOnly=true;\s*e.disabled=true;/);
    assert.match(source,/setOscHardwareControls.has\(n.name\)\) componentProperties\(e\).Enabled=false/);
    assert.match(source,/\$\("roadOsc"\).onchange = \(\) => \{\s*\+\+nRoadLoadGeneration;\s*resetRoadRecording\(\)/);
    assert.match(source,/\$\("road"\).onchange=\(\)=>fnLoadRoadFile\(\$\("road"\).files\[0\]\)/);
    assert.match(source,/function resetRoadRecording\(\) \{\s*loadOscRecording\(\)/);
    assert.match(source,/decodeRoadRecording\(bufData,nFallback\);[\s\S]*?loadOscRecording\(arrFrames,NumberOsc\)/);
}
console.log('2.4.0 real UI event/timer integration, close pause, sensor selection and format reset passed');

// 2.5.0 — CAN: 28-byte FileFrame, independent local playback.
objBrowserContext.arrCanDemo24=Array.from(fs.readFileSync(path.join(__dirname,'../examples/can-demo-24.bin')));
objBrowserContext.arrCanDemo20=Array.from(fs.readFileSync(path.join(__dirname,'../examples/can-demo-20.bin')));
vm.runInContext(`{
    const buf=new Uint8Array(arrCanDemo24), frames=decodeCanFrames(buf,24), groups=decodeCanFile(buf,24);
    const check=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify(a)+' != '+JSON.stringify(b));};
    check([...groups.keys()],['18 FE F1 21','0C F0 04 33']);
    check(frames[0].data,[0,11,22,33,44,55,66,77]);
    check([...frames[0].raw],[24,0,44,254,11,55,241,22,66,33,33,77]);
    check([...groups.values()].map(a=>a.length),[31,30]);
    check(groups.get('18 FE F1 21')[0],{TimerSynch:0,data:[0,11,22,33,44,55,66,77]});
    check(groups.get('18 FE F1 21').at(-1),{TimerSynch:6000,data:[30,41,52,63,74,85,96,107]});
    if(frames.length!==61||buf.length!==61*28||Object.keys(groups.get('18 FE F1 21')[0]).join()!=='TimerSynch,data')throw Error('format/API');
}`,objBrowserContext);
console.log('2.5.0 format 24, source interleaving, original grouping API and first frame retention passed');

vm.runInContext(`{
    const buf=new Uint8Array(arrCanDemo20), groups=decodeCanFile(buf,20);
    if([...groups.keys()].join('|')!=='18 F3 2A D5|08 54 1A 2B'||groups.get('18 F3 2A D5')[0].TimerSynch!==2147483504)throw Error('20-bit mapping/marker');
    let now=0;const m=new CANPlayback(()=>now);
    m.Load(buf,20);m.CANOsc_Read();
    if(!m.bMarker||m.nIndex!==1||m.View().nTimestamp!==0||m.View().strFrameID!=='18 F3 2A D5')throw Error('marker start');
    now=100;m.CANOsc();
    if(m.nIndex!==2||m.View().nTimestamp!==100)throw Error('marker timing');
    now=6000;m.CANOsc();
    if(m.bRunning||m.nIndex!==61||buf.some((v,i)=>v!==arrCanDemo20[i]))throw Error('marker completion/source bytes');
    // Exercise every possible ID byte independently against Delphi bit operations.
    for(let n=0;n<256;n++) {
        const b=new Uint8Array(28);b[4]=b[7]=b[10]=b[13]=n;
        const f=decodeCanFrames(b,20)[0];
        const a=[Math.floor(n/8), (n%8)*32+Math.floor((n&240)/8)+((n&2)/2), (n%2)*128+Math.floor(n/2), (n%2)*128+Math.floor(n/2)];
        if(f.key!==a.map(ByteToHexStr).join(' '))throw Error('20 mapping '+n);
    }
}`,objBrowserContext);
console.log('2.5.0 format 20 ID conversion, 28-byte records and first timestamp marker passed');

vm.runInContext(`{
    let now=100;const m=new CANPlayback(()=>now);
    m.Load(new Uint8Array(arrCanDemo24),24);
    m.CANOsc_Read();if(m.nIndex!==1||m.View().arrChannels[0].Value!=='24')throw Error('first frame');
    now=250;m.CANOsc();if(m.nIndex!==2)throw Error('elapsed');
    m.Pause();now=5000;m.CANOsc();if(m.nIndex!==2||m.bRunning)throw Error('paused');
    m.CANOsc_Read();now=5050;m.CANOsc();if(m.nIndex!==3)throw Error('resume elapsed');
    m.SetMode(true);if(m.bRunning||m.nIndex||m.strID!=='18 FE F1 21'||m.View().arrChannels.length!==8)throw Error('mode reset');
    m.CANOsc_Read();if(m.View().arrChannels[4].Value!=='44')throw Error('D4');
    now+=200;m.CANOsc();if(m.nIndex!==2||m.View().nTimestamp!==200||m.View().arrChannels[0].Value!=='1')throw Error('filtered timing');
    m.SelectID('0C F0 04 33');if(m.bRunning||m.nIndex||m.View().nTotal!==30)throw Error('ID reset');
    m.CANOsc_Read();if(m.View().arrChannels[0].Value!=='100'||m.View().nTimestamp!==100)throw Error('ID first sample');
    now+=7000;m.CANOsc();if(m.nIndex!==30||m.bRunning||m.View().arrChannels[7].Value!=='206')throw Error('finish');
    m.CANOsc_Read();if(m.nIndex!==1||!m.bRunning)throw Error('replay');
    m.SetMode(false);m.SelectID('*');if(m.View().nTotal!==61||m.View().arrChannels.length!==12)throw Error('raw all');
}`,objBrowserContext);
console.log('2.5.0 CAN clock, immediate first sample, pause/resume, mode, ID filtering and replay passed');

vm.runInContext(`{
    let now=0;const m=new CANPlayback(()=>now);
    const a=Array.from({length:1300},(_,i)=>({TimerSynch:i,Osc:Array(24).fill(i%256)}));
    // ID varies per sample; raw mode always includes all messages.
    m.Load(encodeRoad(a,24),24);m.CANOsc_Read();
    now=594;m.CANOsc();if(m.View().arrSweep.length!==595)throw Error('sweep max');
    now=595;m.CANOsc();if(m.View().arrSweep.length!==1)throw Error('wrap');
    m.SetChannel(0,false);if(m.View().arrChannels[0].Value!==''||m.View().arrSweep.length!==1)throw Error('hide only');
    now=1200;m.CANOsc();if(m.View().arrSweep.length!==11||m.nIndex!==1201)throw Error('multi sweep batch');
    m.Clear();if(m.View().arrSweep.length||m.nIndex!==1201||!m.bRunning)throw Error('clear');
    now=1201;m.CANOsc();if(m.View().arrSweep.length!==1)throw Error('continue after clear');
    m.SetChannel(0,true);if(m.View().arrChannels[0].Value!==String(1201%256))throw Error('restore channel');
    m.Rewind();if(m.nIndex||m.bRunning||m.View().arrSweep.length)throw Error('rewind');
}`,objBrowserContext);
console.log('2.5.0 595-sample CAN sweep, batched wrap, channel visibility, clear and rewind passed');

vm.runInContext(`{
    const m=new CANPlayback(()=>0),good=new Uint8Array(arrCanDemo24);
    const fail=(b,n)=>{m.Load(good,24);m.CANOsc_Read();let threw=false;try{m.Load(b,n);}catch(e){threw=true;}
        if(!threw||m.bRunning||m.View().nTotal||m.View().nFileTotal||m.View().arrSweep.length||m.NumberOsc)throw Error('invalid data reset');};
    fail(new Uint8Array(0),24);fail(new Uint8Array(27),24);fail(good,12);
    const a=good.slice();new DataView(a.buffer).setInt32(28, -1,true);fail(a,24);
    const b=new Uint8Array(arrCanDemo20);new DataView(b.buffer).setInt32(28,-1,true);fail(b,20);
    const equal=encodeRoad([0,0,1].map(TimerSynch=>({TimerSynch,Osc:Array(24).fill(0)})),24);
    m.Load(equal,24);m.CANOsc_Read();if(m.nIndex!==2)throw Error('equal timestamps');
    m.Reset();if(m.arrIDs.length||m.nIndex||m.View().arrChannels.some(c=>!c.Enabled))throw Error('reset');
}`,objBrowserContext);
console.log('2.5.0 invalid, empty, incomplete, nonmonotonic CAN and format/state reset passed');

{
    const source=fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8');
    objBrowserContext.strCanDraw=source.slice(source.indexOf('    function renderCanOscilloscope'),source.indexOf('    function openPage'));
    vm.runInContext(`{
        const lines=[],texts=[],options=[];
        const context={fillRect(){},beginPath(){},moveTo(x,y){lines.push([x,y]);},lineTo(x,y){lines.push([x,y]);},stroke(){},setLineDash(){},fillText(s){texts.push(s);}};
        const canvas={width:596,height:256,getContext:()=>context};
        const map=new Map(),controls=Array.from({length:12},()=>{
            const input={},caption={},val={style:{}};
            return {input,caption,val,querySelector(s){return s==='input'?input:s==='span'?caption:val;}};
        });
        const elSelect={replaceChildren(a){options.push(a.children.map(x=>x.value));}};
        const dialog={querySelector(s){
            if(s==='[data-component="CANOssBox"]')return canvas;
            if(s==='[data-can-id]')return elSelect;
            if(s==='[data-can-channels]')return {children:controls};
            if(!map.has(s))map.set(s,{});
            return map.get(s);
        }};
        const document={createElement:()=>({}),createDocumentFragment:()=>({children:[],append(e){this.children.push(e);}})};
        const draw=Function('document',strCanDraw+';return renderCanOscilloscope')(document);
        const m=new CANPlayback(()=>0);draw(dialog,m.View());
        if(!map.get('[data-component="Button28"]').disabled||!controls[0].input.disabled)throw Error('empty DOM');
        m.Load(new Uint8Array(arrCanDemo24),24);m.CANOsc_Read();draw(dialog,m.View());
        if(map.get('[data-component="Button28"]').textContent!=='Stop Test'||controls[0].val.textContent!=='24'||
            !lines.some(([x,y])=>x===1&&y===231)||options.at(-1).join('|')!=='*|18 FE F1 21|0C F0 04 33')throw Error('raw DOM');
        const nOptions=options.length;draw(dialog,m.View());if(options.length!==nOptions)throw Error('option focus');
        m.SetMode(true);m.CANOsc_Read();draw(dialog,m.View());
        if(controls[0].caption.textContent!=='D0'||controls[4].val.textContent!=='44'||!controls[8].hidden||
            map.get('[data-component="Button27"]').textContent!=='Raw'||options.at(-1).includes('*'))throw Error('decoded DOM');
        draw(dialog,{...m.View(),arrMonitorAddressDetails:["COM · Raw2 · TEST"]});
        if(!controls[0].title.includes('COM · Raw2 · TEST')||controls[0].caption.textContent!=='D0')throw Error('CAN symbol tooltip');
        draw(dialog,m.View());if(controls[0].title.includes('TEST'))throw Error('CAN symbol reset');
        m.SetChannel(0,false);draw(dialog,m.View());
        if(controls[0].input.checked||controls[0].val.textContent!=='—')throw Error('hidden DOM');
        m.Reset();draw(dialog,m.View());if(!map.get('[data-component="Button29"]').disabled||!controls[0].input.disabled)throw Error('reset DOM');
    }`,objBrowserContext);
    assert.match(source,/n.name==="CANOssBox" && strForm==="Form1"/);
    assert.match(source,/if \(n.name==="TabSheet4"\) fnPauseCan\(\)/);
    assert.match(source,/else if \(bLeavingCan\) fnPauseCan\(\)/);
    assert.match(source,/elHardware.inert=true;elHardware.hidden=true/);
}
console.log('2.5.0 actual CANOssBox DOM/canvas, original buttons, channel values, mode and hardware guard passed');

{
    const source=fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8');
    objBrowserContext.strCanEvents=source.slice(source.indexOf('        // Local CAN recording'),source.indexOf('        for (const id of ["ini"])'));
    vm.runInContext(`(async()=>{
        let now=0,nId=0,draws=0,saved,resolveFile;const timers=new Map(),map=new Map();
        const $=id=>{if(!map.has(id))map.set(id,{files:[],value:'',textContent:''});return map.get(id);};
        const Form1=new TForm1();Form1.objCANPlayback=new CANPlayback(()=>now);
        const f=Function('Form1','pageOverlays','renderCanOscilloscope','setInterval','clearInterval','$','downloadBinary','status',
            'let fnRefreshCan,fnPauseCan,fnCanClear,fnCanRewind,fnCanSelect,fnCanChannel;'+strCanEvents+
            ';return {fnPauseCan,fnCanClear,fnCanRewind,fnCanSelect,fnCanChannel};')
            (Form1,new Map(),()=>draws++,cb=>{timers.set(++nId,cb);return nId;},id=>timers.delete(id),$,(n,b)=>saved={n,b},()=>{});
        $('osc').value='24';$('can').files=[{name:'demo.bin',arrayBuffer:async()=>new Uint8Array(arrCanDemo24).buffer}];
        await $('can').onchange();if(!$('canSummary').textContent.includes('18 FE F1 21: 31'))throw Error('summary');
        EventRegistry.dispatch('Form1','Button28Click',null);if(timers.size!==1||Form1.objCANPlayback.nIndex!==1)throw Error('start');
        now=100;for(const cb of timers.values())cb();f.fnPauseCan();if(timers.size||Form1.objCANPlayback.nIndex!==2)throw Error('pause');
        EventRegistry.dispatch('Form1','Button27Click',null);if(!Form1.objCANPlayback.bDecoded||Form1.objCANPlayback.nIndex)throw Error('mode');
        f.fnCanSelect('0C F0 04 33');f.fnCanChannel(0,false);
        EventRegistry.dispatch('Form1','Button28Click',null);if(timers.size!==1||Form1.objCANPlayback.nIndex!==1)throw Error('filtered start');
        f.fnCanClear();if(Form1.objCANPlayback.View().arrSweep.length)throw Error('clear');
        EventRegistry.dispatch('Form1','Button29Click',null);
        if(saved.n!=='demo.bin'||saved.b.some((v,i)=>v!==arrCanDemo24[i])||saved.b.length!==arrCanDemo24.length)throw Error('original download');
        f.fnCanRewind();if(timers.size||Form1.objCANPlayback.nIndex)throw Error('rewind');
        $('can').files=[{name:'old.bin',arrayBuffer:()=>new Promise(r=>resolveFile=r)}];
        const p=$('can').onchange();$('osc').value='20';$('osc').onchange();
        resolveFile(new Uint8Array(arrCanDemo24).buffer);await p;
        if(Form1.objCANPlayback.View().nFileTotal||$('canSummary').textContent||timers.size)throw Error('stale read');
        saved=null;EventRegistry.dispatch('Form1','Button29Click',null);if(saved)throw Error('stale save');
        $('can').files=[{name:'bad.bin',arrayBuffer:async()=>new Uint8Array(3).buffer}];await $('can').onchange();
        if(!$('canState').textContent.includes('Ошибка')||Form1.objCANPlayback.View().nFileTotal||draws<10)throw Error('invalid loader');
        $('can').files=[{name:'legacy.bin',arrayBuffer:async()=>new Uint8Array(arrCanDemo20).buffer}];await $('can').onchange();
        if(!Form1.objCANPlayback.bMarker||!$('canSummary').textContent.includes('18 F3 2A D5'))throw Error('20 loader');
    })()`,objBrowserContext).then(()=>console.log('2.5.0 actual CAN UI events, file summary, timer, exact save and asynchronous format reset passed')).catch(e=>{console.error(e);process.exitCode=1;});
}

// 2.6.0 — Delphi RoadTestPage static review and format markers.
for(const n of [24,20,16])
    objBrowserContext["arrRoadMarked"+n]=Array.from(fs.readFileSync(path.join(__dirname,`../examples/road-marked-${n}.road`)));
objBrowserContext.arrRoadUnmarked12=Array.from(fs.readFileSync(path.join(__dirname,'../examples/osc-demo-12.bin')));
vm.runInContext(`{
    const check=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify(a)+' != '+JSON.stringify(b));};
    const fixtures=[[24,2147483007,721,arrRoadMarked24],[20,2147483504,41,arrRoadMarked20],[16,2147483647,41,arrRoadMarked16]];
    for (const [n,marker,count,a] of fixtures) {
        const b=new Uint8Array(a),raw=decodeRoad(b,n),r=decodeRoadRecording(b,12);
        check([r.NumberOsc,r.nMarker,r.arrFrames.length,r.arrFrames[0].TimerSynch,r.arrFrames.at(-1).TimerSynch],[n,marker,count,20,(count-1)*20]);
        check([...r.arrFrames[0].Osc],Array.from({length:n},(_,j)=>j*7));
        check(raw[0].TimerSynch,marker);
        check([...b],a);
        check([...encodeRoad(raw,n)],a);
        const single=decodeRoadRecording(b.slice(0,n+4),12);
        if(single.arrFrames.length!==1||single.arrFrames[0].TimerSynch!==0)throw Error('single marker');
    }
    const u=new Uint8Array(arrRoadUnmarked12),r=decodeRoadRecording(u,12);
    check(r.NumberOsc,12);check(r.nMarker,undefined);
    check([...encodeRoad(r.arrFrames,12)],arrRoadUnmarked12);
    for (const n of [12,16,20,24]) {
        const b=encodeRoad([{TimerSynch:100,Osc:Array(n).fill(3)},{TimerSynch:150,Osc:Array(n).fill(5)}],n);
        const d=decodeRoadRecording(b,n);
        if(d.NumberOsc!==n||d.arrFrames[0].TimerSynch!==100||d.arrFrames[1].Osc[n-1]!==5)throw Error('unmarked '+n);
    }
}`,objBrowserContext);
console.log('2.6.0 all four unmarked formats, Delphi markers, single frame, immutable original bytes and raw decoder compatibility passed');

vm.runInContext(`{
    const f=new TForm1(),m=f.objRoadReview,d=decodeRoadRecording(new Uint8Array(arrRoadMarked24),24);
    m.Load(d.arrFrames,d.NumberOsc,'marked.road',d.nMarker);let v=f.DrawRoadTest();
    const a=[13,14,15,18,17,16,21,20,19,24,23,22,90,91,92,93,96,97,98,99,347,348,349,350];
    const pc=forms.Form1.children.find(n=>n.name==='PageControl1'),p=pc.children.find(n=>n.name==='RoadTestPage');
    const controls=p.children.find(n=>n.name==='GroupBox16').children;
    if(v.arrChannels.map(c=>c.CheckBox).join()!==a.map(n=>'CheckBox'+n).join()||
       v.arrChannels.some((c,i)=>controls.find(n=>n.name===c.CheckBox).props.Caption!=="'R"+(i+1)+"'"||c.Color!==arrOscColors[i]))throw Error('DFM mapping');
    if(v.arrSweep.length!==600||v.nTotal!==721||v.nMaxOffset!==121||f.DrawRoadTimer()!==14380||v.nOffset)throw Error('window');
    f.ScrollBar1Change(999);v=f.DrawRoadTest();if(v.nOffset!==121||v.arrSweep.length!==600||v.arrSweep[0].Osc[0]!==121||v.arrSweep[599].Osc[0]!==208)throw Error('last window');
    f.RoadTestBoxMouseMove(599,100);v=f.DrawRoadTest();if(v.nTimestamp!==14400||v.arrChannels[23].Value!=='113')throw Error('last frame cursor');
    f.ScrollBar1Change(-1);if(f.DrawRoadTest().objCursor||m.nOffset)throw Error('scroll clamp and cursor reset');
    const short=decodeRoadRecording(new Uint8Array(arrRoadMarked16),24);
    m.Load(short.arrFrames,short.NumberOsc);v=f.DrawRoadTest();
    if(v.arrSweep.length!==41||v.nMaxOffset||v.arrChannels.filter(c=>c.Available).length!==16||v.arrChannels[16].Enabled)throw Error('short no padding');
    if(f.RoadTestBoxMouseMove(41,100)||f.DrawRoadTest().nTimestamp!==undefined)throw Error('blank canvas not a frame');
    m.Load([],0);if(f.DrawRoadTest().arrChannels.some(c=>c.Available)||f.DrawRoadTest().nTotal||f.DrawRoadTimer()!==undefined)throw Error('empty review');
}`,objBrowserContext);
console.log('2.6.0 source 24 Road CheckBox mappings, 600-frame window, last sample, short recording and empty view passed');

vm.runInContext(`{
    const m=new RoadReview(),d=decodeRoadRecording(new Uint8Array(arrRoadMarked24),24);
    m.Load(d.arrFrames,d.NumberOsc,'demo',d.nMarker);
    if(m.DrawRoadTest().arrMarkers[0].nX!==25||m.DrawRoadTest().arrMarkers[0].nTime!==500)throw Error('default time markers');
    m.SetTimeStep(100);if(m.DrawRoadTest().arrMarkers[0].nX!==5)throw Error('interval update');
    for(const bad of [0,-1,1.5,Infinity,2147483648]){let ok=false;try{m.SetTimeStep(bad);}catch(e){ok=true;}if(!ok||m.nTimeStep!==100)throw Error('bad interval');}
    m.RoadTestBoxMouseMove(0,100);if(!m.DrawRoadTest().bFirstEstimated||m.DrawRoadTest().arrChannels[0].Value!=='0')throw Error('estimated first timestamp');
    m.RoadTestBoxMouseDown(5,100);m.RoadTestBoxMouseMove(15,200);
    let v=m.DrawRoadTest();if(v.nDelta!==200||v.nTimestamp!==300||v.arrChannels[1].Value!=='22'||v.fSlope!==undefined)throw Error('time delta');
    m.RoadTestBoxMouseMove(1,999);v=m.DrawRoadTest();if(v.nDelta!==-80||v.objCursor.nY!==260)throw Error('negative delta/clamp');
    m.SetChannel(1,false);v=m.DrawRoadTest();if(v.arrChannels[1].Enabled||v.arrChannels[1].Value!=='8'||!v.objAnchor)throw Error('toggle preserves cursor');
    m.SetMode('slope');if(m.DrawRoadTest().objAnchor)throw Error('mode clear');
    m.RoadTestBoxMouseDown(1,200);m.RoadTestBoxMouseMove(1,160);
    if(m.DrawRoadTest().fSlope!==undefined)throw Error('zero delta');
    m.RoadTestBoxMouseMove(6,160);v=m.DrawRoadTest();
    if(Math.abs(v.fSlope-100/3.6)>1e-10||Math.abs(v.fG-(100/3.6/9.81))>1e-10)throw Error('Delphi slope formula');
    m.RoadTestBoxMouseDown(6,160);if(m.DrawRoadTest().objAnchor||m.DrawRoadTest().fSlope!==undefined)throw Error('slope second click clear');
    m.ScrollBar1Change(1);if(m.DrawRoadTest().objCursor)throw Error('scroll resets ruler');
    m.StartRT_View();if(m.nOffset||m.strMode!=='time')throw Error('start review');
}`,objBrowserContext);
console.log('2.6.0 time bucket crossings, cursor values, signed delta, conditional slope ruler and channel isolation passed');

vm.runInContext(`{
    const m=new RoadReview(),d=decodeRoadRecording(new Uint8Array(arrRoadMarked20),20);
    const reject=(b,n)=>{let ok=false;try{decodeRoadRecording(b,n);}catch(e){ok=true;}if(!ok)throw Error('invalid accepted');};
    reject(new Uint8Array(0),24);reject(new Uint8Array(27),24);reject(new Uint8Array(arrRoadMarked24).slice(0,-1),24);
    reject(new Uint8Array(arrRoadMarked24),10);
    const b=new Uint8Array(arrRoadMarked24);new DataView(b.buffer).setInt32(56,10,true);
    reject(b,24);
    m.Load(d.arrFrames,20);
    let bad=false;try{m.Load([{TimerSynch:1,Osc:[0]}],20);}catch(e){bad=true;}
    if(!bad||m.DrawRoadTest().nTotal||m.NumberOsc)throw Error('review invalid replacement');
    m.Load(d.arrFrames,20);const osc=new OscPlayback(()=>0);osc.Load(d.arrFrames,20);
    osc.Start();m.RoadTestBoxMouseMove(10,20);m.SetChannel(0,false);
    if(osc.View().nTotal!==41||osc.View().arrSweep.length!==2||!osc.View().arrChannels[0].Enabled)throw Error('independent osc and review');
}`,objBrowserContext);
console.log('2.6.0 invalid records and timestamp order, atomic reset, independent read-only review and OscPlayback passed');

{
    const source=fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8');
    objBrowserContext.strRoadDraw=source.slice(source.indexOf('    function renderRoadReview'),source.indexOf('    function openPage'));
    vm.runInContext(`{
        const lines=[],texts=[];
        const context={fillRect(){},beginPath(){},moveTo(x,y){lines.push([x,y]);},lineTo(x,y){lines.push([x,y]);},stroke(){},setLineDash(){},fillText(s){texts.push(s);}};
        const canvas={width:600,height:278,getContext:()=>context};
        const map=new Map();
        const dialog={querySelector(s){
            if(s==='[data-component="RoadTestBox"]')return canvas;
            if(!map.has(s)){
                const label={style:{}},input={};
                map.set(s,{label,input,attrs:{},value:'',textContent:'',querySelector:q=>q==='.control-caption'?label:input,setAttribute(k,v){this.attrs[k]=v;}});
            }
            return map.get(s);
        }};
        const get=n=>dialog.querySelector('[data-component="'+n+'"]');
        const draw=Function(strRoadDraw+';return renderRoadReview')();
        const m=new RoadReview();draw(dialog,m.DrawRoadTest(),24,'нет файла');
        if(!get('Button7').disabled||!get('ScrollBar1').disabled||!get('CheckBox13').input.disabled||dialog.querySelector('.overlay-status').textContent!=='нет файла')throw Error('empty DOM');
        const d=decodeRoadRecording(new Uint8Array(arrRoadMarked24),24);
        m.Load(d.arrFrames,24,'demo.road',d.nMarker);m.RoadTestBoxMouseMove(0,100);draw(dialog,m.DrawRoadTest(),24);
        if(get('Button7').disabled||get('ScrollBar1').max!=='121'||get('Label85').textContent!=='demo.road'||
            get('Label100').textContent!=='X: 20 ms*'||get('CheckBox13').label.textContent!=='0'||!lines.some(([x,y])=>x===0&&y===260))throw Error('marker/trace DOM');
        draw(dialog,{...m.DrawRoadTest(),arrMonitorAddressDetails:["BIN · паспорт · TEST"]},24);
        if(!get('CheckBox13').title.includes('BIN · паспорт · TEST')||get('CheckBox13').label.textContent!=='0')throw Error('road symbol tooltip');
        draw(dialog,m.DrawRoadTest(),24);if(get('CheckBox13').title.includes('TEST'))throw Error('road symbol reset');
        m.RoadTestBoxMouseDown(10,100);m.RoadTestBoxMouseMove(20,100);draw(dialog,m.DrawRoadTest(),24);
        if(get('Label70').textContent!=='deltaX: 200 ms'||get('Label70').attrs['aria-pressed']!=='true')throw Error('cursor DOM');
        m.SetChannel(1,false);draw(dialog,m.DrawRoadTest(),24);
        if(get('CheckBox14').input.checked||!get('CheckBox14').label.textContent)throw Error('channel DOM');
        m.ScrollBar1Change(121);draw(dialog,m.DrawRoadTest(),24);
        if(get('ScrollBar1').value!=='121'||get('Label100').textContent!=='X: —')throw Error('scroll DOM');
        m.Load([],0);draw(dialog,m.DrawRoadTest(),12,'ошибка');if(!get('Button7').disabled||get('CheckBox13').label.textContent!=='R1')throw Error('reset DOM');
    }`,objBrowserContext);
    assert.match(source,/n.name==="RoadTestBox" && strForm==="Form1"/);
    assert.match(source,/n.name==="ScrollBar1" && strForm==="Form1"/);
    assert.match(source,/if \(n.name==="RoadTestPage"\) fnRefreshRoadReview\(\)/);
    assert.match(source,/\["Button6","Button9","Button31"\]/);
}
console.log('2.6.0 actual RoadTestBox DOM/canvas path, cursor captions, marker display, scrollbar and disabled hardware buttons passed');

{
    const source=fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8');
    objBrowserContext.strRoadEvents=source.slice(source.indexOf('        $("saveRoad").onclick ='),source.indexOf('        // Local CAN recording'));
    vm.runInContext(`(async()=>{
        const map=new Map();let draws=0,stops=0,saved=null,nPicker=0,resolveFile,rejectFile;
        const $=id=>{if(!map.has(id))map.set(id,{files:[],value:'',textContent:''});return map.get(id);};
        const Form1=new TForm1(),pageOverlays=new Map();
        const f=Function('Form1','pageOverlays','renderRoadReview','$','downloadBinary','status','loadOscRecording','stopRoadPlayback',
            'let fnRefreshRoadReview,fnLoadRoadFile,fnRoadFormat,fnRoadTimeStep,fnRoadLeave,nRoadLoadGeneration=0,objRoadFile=null;'+
            strRoadEvents+';return {fnLoadRoadFile,fnRoadFormat,fnRoadTimeStep,fnRoadLeave};')
            (Form1,pageOverlays,()=>draws++,$,(n,b)=>saved={n,b},()=>{},
             (a=[],n=0)=>Form1.objOscPlayback.Load(a,n),()=>stops++);
        $('roadOsc').value='12';$('road').files=[{name:'marked.road',arrayBuffer:async()=>new Uint8Array(arrRoadMarked24).buffer}];
        await $('road').onchange();
        if($('roadOsc').value!=='24'||$('saveRoad').disabled||$('playRoad').disabled||Form1.objRoadReview.NumberOsc!==24||Form1.objOscPlayback.NumberOsc!==24)throw Error('load marker');
        EventRegistry.dispatch('Form1','Button8Click',{closest:()=>({querySelector:()=>({click(){nPicker++;}})})});
        if(nPicker!==1)throw Error('local picker');
        EventRegistry.dispatch('Form1','Button7Click',null);
        if(saved.n!=='marked.road'||saved.b.length!==arrRoadMarked24.length||saved.b.some((v,i)=>v!==arrRoadMarked24[i]))throw Error('byte-identical save');
        EventRegistry.dispatch('Form1','ScrollBar1Change',{value:'121'});
        const sender={width:600,height:278,getBoundingClientRect:()=>({left:100,top:200,width:1200,height:556})};
        EventRegistry.dispatch('Form1','RoadTestBoxMouseDown',sender,{clientX:120,clientY:400});
        EventRegistry.dispatch('Form1','RoadTestBoxMouseMove',sender,{clientX:140,clientY:440});
        let v=Form1.DrawRoadTest();if(v.objAnchor.nX!==10||v.objCursor.nX!==20||v.objCursor.nY!==120||v.nDelta!==200)throw Error('scaled pointer');
        EventRegistry.dispatch('Form1','CheckBox22Click',{dataset:{component:'CheckBox14'},querySelector:()=>({checked:false})});
        if(Form1.DrawRoadTest().arrChannels[1].Enabled||!Form1.objOscPlayback.View().arrChannels[1].Enabled)throw Error('review checkbox');
        f.fnRoadLeave();if(Form1.DrawRoadTest().objCursor)throw Error('leave');
        const step={value:'0'};f.fnRoadTimeStep(step);if(step.value!=='500')throw Error('invalid step');step.value='100';f.fnRoadTimeStep(step);if(Form1.objRoadReview.nTimeStep!==100)throw Error('step handler');
        const p=f.fnLoadRoadFile({name:'old.road',arrayBuffer:()=>new Promise((resolve,reject)=>{resolveFile=resolve;rejectFile=reject;})});
        f.fnRoadFormat('20');resolveFile(new Uint8Array(arrRoadMarked24).buffer);await p;
        if(Form1.DrawRoadTest().nTotal||Form1.objOscPlayback.View().nTotal||!$('saveRoad').disabled||!$('playRoad').disabled)throw Error('stale format read');
        const p2=f.fnLoadRoadFile({name:'old2.road',arrayBuffer:()=>new Promise((_r,reject)=>{rejectFile=reject;})});
        await f.fnLoadRoadFile({name:'new.road',arrayBuffer:async()=>new Uint8Array(arrRoadMarked20).buffer});
        rejectFile(Error('stale'));await p2;
        if(Form1.DrawRoadTest().NumberOsc!==20||$('saveRoad').disabled||!$('roadState').textContent.includes('41'))throw Error('stale rejection/new load');
        await f.fnLoadRoadFile({name:'bad.road',arrayBuffer:async()=>new Uint8Array(27).buffer});
        saved=null;EventRegistry.dispatch('Form1','Button7Click',null);
        if(saved||Form1.DrawRoadTest().nTotal||Form1.objOscPlayback.View().nTotal||!$('roadState').textContent.includes('Ошибка')||draws<10||stops<4)throw Error('invalid replacement and save guard');
    })()`,objBrowserContext).then(()=>console.log('2.6.0 real UI handlers, local picker and original save, 200% pointer mapping, format/file races, independent selection and reset passed')).catch(e=>{console.error(e);process.exitCode=1;});
}

// 2.7.0 — passive RAM/EEPROM inspection; raw Gdump editing is retained.
for(const [k,n] of Object.entries({ram:'dump-ram-demo.bin',mot:'dump-mot-demo.bin',bad:'dump-mot-bad-demo.bin',
    eeprom:'dump-eeprom-demo.bin',text:'dump-mot-demo.asm',map:'Abs_Regs-demo.inc',const:'Abs_Const-demo.asm'}))
    objBrowserContext['dump270_'+k]=Array.from(fs.readFileSync(path.join(__dirname,'../examples',n)));
vm.runInContext(`{
    const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify(a)+' != '+JSON.stringify(b));};
    const a=new Uint8Array(dump270_mot),b=new Uint8Array(dump270_bad),e=new Uint8Array(dump270_eeprom);
    eq(CheckSUM_DumpMOT(a),{strState:'match',nExpected:7875,nStored:7875,nOffset:126,nWidth:2});
    eq(CheckSUM_DumpMOT(b),{strState:'mismatch',nExpected:7875,nStored:7876,nOffset:126,nWidth:2});
    eq(CheckSUM_DumpMOT(a.slice(0,127)),{strState:'missing',nRequired:128});
    eq(CheckSUM_EEPROM(e),{strState:'match',nExpected:24,nStored:24,nROM:258,nOffset:9,nWidth:3});
    const bad=e.slice();bad[11]=25;if(CheckSUM_EEPROM(bad).strState!=='mismatch')throw Error('24-bit mismatch');
    eq(CheckSUM_EEPROM(e.slice(0,5)),{strState:'missing',nRequired:6});
    eq([...a],dump270_mot);eq([...b],dump270_bad);eq([...e],dump270_eeprom);
    const ff=new Uint8Array(1024).fill(255),c=CheckSUM_EEPROM(ff);
    if(c.nExpected!==1021*255||c.nStored!==0xFFFFFF||c.nROM!==0xFFFFFF)throw Error('24 bit boundary');
}`,objBrowserContext);
console.log('2.7.0 source DumpMOT 16-bit and Const 24-bit sums, incomplete data, ROM metadata and immutable bytes passed');

vm.runInContext(`{
    const a=new Uint8Array(dump270_ram),m=new DumpInspection(a,'ram',0x2000,'RAM.bin');
    if(m.ViewDump()[1][0]!==' 2000'||m.ViewDump()[2][0]!==' 2010'||m.ViewDump()[2][16]!=='31')throw Error('grid addresses');
    const b=m.ViewByte(31);
    if(b.nAddress!==0x201F||b.nValue!==31||b.strHex!=='1F'||m.ViewByte(32)!==null||m.ViewChecksum().strState!=='none')throw Error('byte detail');
    m.SetBase(0xFFE0);if(m.ViewByte(31).nAddress!==0xFFFF)throw Error('end address');
    const reject=fn=>{let ok=false;try{fn();}catch(e){ok=true;}if(!ok)throw Error('accepted invalid');};
    reject(()=>m.SetBase(0xFFE1));reject(()=>m.SetBase(-1));reject(()=>m.SetBase(1.5));
    if(m.nBase!==0xFFE0)throw Error('invalid base mutated');
    reject(()=>new DumpInspection(new Uint8Array(0),'ram'));reject(()=>new DumpInspection(new Uint8Array(2049),'ram'));
    reject(()=>new DumpInspection(new Uint8Array(769),'mot'));reject(()=>new DumpInspection([256],'ram'));
    reject(()=>new DumpInspection(a,'raw'));reject(()=>dumpAddress('10000'));reject(()=>dumpAddress('-1'));
    if(dumpAddress(' $ABcd ')!==0xABCD||dumpAddress('0x1234')!==0x1234||dumpAddress('10')!==16)throw Error('HEX');
    a[0]=255;if(m.ViewByte(0).nValue!==0||m.bufOriginal[0]!==0)throw Error('copy isolation');
    const p=new DumpInspection(new Uint8Array(dump270_ram).slice(0,17),'ram',0x100);
    if(p.ViewDump()[2].length!==2||p.ViewByte(17)!==null)throw Error('partial row');
    const ed=new TDumpEditor([1,2]);ed.GdumpSetEditText(null,1,1,'255');
    if(ed.dataArray[0]!==255||ed.collectPendingChanges().length!==1)throw Error('raw editor regression');
}`,objBrowserContext);
console.log('2.7.0 addressed raw RAM grid, byte detail, bounds, partial rows, immutable source and original editor passed');

vm.runInContext(`{
    const b=new Uint8Array(dump270_text),s=new TextDecoder('windows-1251').decode(b);
    const m=new DumpInspection(b,'motText',0);
    if(m.dataArray.length!==768||m.ViewChecksum().strState!=='match'||m.ViewByte(127).nValue!==195||
        m.bufOriginal.length!==b.length||m.bufOriginal.some((x,i)=>x!==b[i]))throw Error('text dump');
    const a=s.trimEnd().split(/\\r?\\n/);if(a.length!==768)throw Error('demo');
    for(const bad of [a.slice(0,767).join('\\n'),a.concat('0').join('\\n'),a.map((v,i)=>i===5?'256':v).join('\\n'),a.map((v,i)=>i===5?'1T':v).join('\\n')]){
        let rejected=false;try{decodeDumpMOTText(bad);}catch(e){rejected=true;}if(!rejected)throw Error('text rejection');
    }
}`,objBrowserContext);
console.log('2.7.0 original 768-line DumpMOT text format, exact original export and malformed line rejection passed');

vm.runInContext(`{
    const t=new TextDecoder('windows-1251').decode(new Uint8Array(dump270_map));
    const r=LoadMotoRAM(t);
    if(r.RamStart!==0x2000||r.arrRows.length!==32||r.arrRows[0].strName!=='TestWord_1'||r.arrRows[2].strName!=='TestFlag'||r.arrRows.at(-1).strName!=='TestBuffer_29')throw Error('ds map');
    const m=new DumpInspection(new Uint8Array(dump270_ram),'ram',0);
    m.SetRAMMap(r);if(m.ViewByte(0).strName!=='')throw Error('map must not infer capture base');
    m.SetBase(0x2000);if(m.ViewByte(0).strName!=='TestWord_1'||m.ViewByte(31).strName!=='TestBuffer_29')throw Error('names');
    for(const bad of ['org RamStart\\nX ds 1','RamStart equ $FFFF\\norg RamStart\\nX ds 2','RamStart equ $100\\norg RamStart\\nX ds undef','RamStart equ $100\\norg RamStart\\nX ds 0','RamStart equ $100\\norg RamStart\\nX ds 1\\nx ds 1']){
        let rejected=false;try{LoadMotoRAM(bad);}catch(e){rejected=true;}if(!rejected)throw Error('map rejection '+bad);
    }
}`,objBrowserContext);
console.log('2.7.0 Delphi RamStart/org/ds register map, expanded names, explicit base and invalid map handling passed');

vm.runInContext(`{
    const t=new TextDecoder('windows-1251').decode(new Uint8Array(dump270_const));
    const c=LoadMotoEEPROM(t);
    if(c.dataArray.length!==12||c.dataArray.some((v,i)=>v!==dump270_eeprom[i])||c.objChecksum.strState!=='match'||
       c.arrRows[3].strName!=='TestBytes_1'||c.arrRows[3].strComment!=='Тестовые байты'||c.arrRows[11].nOffset!==11)throw Error('db parse');
    const b=LoadMotoEEPROM(t.replace('24T','25T'));if(b.objChecksum.strState!=='mismatch'||b.dataArray[11]!==25)throw Error('no repair');
    for(const bad of [t.replace('Mass_End','X'),t.replace('EEPROM_End','X'),t.replace('5T','256T'),t.replace('5T','ABC'),t.replace('TestBytes db','TestBytes ds'),t.replace('db 1T','dw 1T')]){
        let rejected=false;try{LoadMotoEEPROM(bad);}catch(e){rejected=true;}if(!rejected)throw Error('Const rejection');
    }
}`,objBrowserContext);
console.log('2.7.0 Motorola Const literal db, markers, CP1251 comments, checksum comparison and rejected unsupported layout passed');

{
    const source=fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8');
    objBrowserContext.strDumpDraw=source.slice(source.indexOf('    function renderGdump'),source.indexOf('    function updateScale'));
    vm.runInContext(`{
        const make=tag=>{
            const e={tag,children:[],style:{},attrs:{},textContent:'',value:'',classList:{add(){}},
                setAttribute(k,v){this.attrs[k]=v;},append(...a){this.children.push(...a);},replaceChildren(...a){this.children=a;},
                insertRow(){const r=make('tr');this.append(r);return r;},insertCell(){const c=make('td');this.append(c);return c;}};
            return e;
        };
        const document={createElement:make},grid=make('grid'),info=make('pre'),map=new Map();
        const dialog={querySelector(q){if(q==='[data-dump-info]')return info;
            if(!map.has(q))map.set(q,make(q));return map.get(q);}};
        const f=Function('document','status',
            'let objDumpInspection=null,objDumpEditor=null,nDumpSelected=-1,strDumpName="demo.bin",fnRefreshDumpInfo=()=>{},objConstFile=null,nConstBase=0,strConstState="Нет файла";'+
            strDumpDraw+';return {renderGdump,renderDumpInfo,renderConstReview,inspect:m=>{objDumpInspection=m;objDumpEditor=null;},edit:m=>{objDumpEditor=m;objDumpInspection=null;},constFile:m=>{objConstFile=m;nConstBase=4096;}};')(document,()=>{});
        const m=new DumpInspection(new Uint8Array(dump270_ram),'ram',0x2000);
        m.SetRAMMap(LoadMotoRAM(new TextDecoder('windows-1251').decode(new Uint8Array(dump270_map))));
        f.inspect(m);f.renderGdump(grid);
        const cell=grid.children[0].children[1].children[1].children[0];
        if(!cell.readOnly||cell.onchange||!cell.title.includes('TestWord_1')||cell.value!=='0')throw Error('passive cell');
        cell.onfocus();f.renderDumpInfo(dialog);if(!info.textContent.includes('Адрес: 2000')||!info.textContent.includes('HEX: 00'))throw Error('selected details');
        const ed=new TDumpEditor([1,2]);f.edit(ed);f.renderGdump(grid);
        const edit=grid.children[0].children[1].children[1].children[0];edit.value='255';edit.onchange();
        if(edit.readOnly||ed.dataArray[0]!==255)throw Error('raw input regression');
        const c=LoadMotoEEPROM(new TextDecoder('windows-1251').decode(new Uint8Array(dump270_const)));
        f.constFile({strFileName:'Abs_Const.asm',objData:c});f.renderConstReview(dialog);
        const get=n=>dialog.querySelector('[data-component="'+n+'"]');
        if(get('Label116').textContent!=='0  0  24'||get('Label293').textContent!=='0  1  2'||get('Label114').textContent!=='—'||
            get('Label289').textContent!=='—'||!get('Memo1').value.includes('Сумма совпадает')||get('Button15').disabled||
            get('MotoGrid').children[0].children[1].children[1].textContent!=='1000')throw Error('const DOM');
        f.constFile(null);f.renderConstReview(dialog);if(!get('Button15').disabled||get('Label116').textContent!=='—')throw Error('const reset');
    }`,objBrowserContext);
    assert.match(source,/\["Button5","Button32","Button11","Button57","Button58"\]/);
    assert.match(source,/componentProperties\(get\("Button26"\)\)\.Enabled=true/);
    assert.match(source,/\["Button12","Button16"\]/);
    assert.match(source,/if \(n.name==="TabSheet1"\) \{renderConstReview\(dialog,fnROMView\(\)\);renderATMELReview\(dialog\)/);
}
console.log('2.7.0 actual Gdump readonly/edit paths, selected address, MotoGrid/labels and hardware guards passed');

{
    const source=fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8');
    objBrowserContext.strDumpEvents=source.slice(source.indexOf('        // Separate passive memory viewer'),source.indexOf('        $("saveRoad").onclick ='));
    vm.runInContext(`(async()=>{
        const map=new Map(),pageOverlays=new Map();let saved=null,shows=0,draws=0,resolveFile,resolveMap,resolveConst,rejectFile;
        const $=id=>{if(!map.has(id))map.set(id,{value:'',textContent:'',files:[],disabled:false});return map.get(id);};
        const file=(name,a)=>({name,size:a.length,arrayBuffer:async()=>new Uint8Array(a).buffer});
        const f=Function('$','pageOverlays','downloadBinary','status','renderGdump','renderDumpInfo','renderConstReview','view',
            'let objDumpEditor=null,objDumpInspection=null,nDumpSelected=-1,strDumpName="dump.bin",objConstFile=null,nConstBase=0,strConstState="",strCurrent="Form1",elCurrent={querySelector:()=>({})},fnRefreshDumpInfo,fnLoadConstFile,fnConstBase,fnClearConstFile,fnROMView=()=>null;'+
            'function show(){strCurrent=$("forms").value;view();}'+strDumpEvents+
            ';return {dump:()=>objDumpInspection,editor:()=>objDumpEditor,constFile:()=>objConstFile,fnLoadConstFile,fnConstBase,fnClearConstFile};')
            ($,pageOverlays,(n,b)=>saved={n,b},()=>{},()=>draws++,()=>{},()=>draws++,()=>shows++);
        $('dumpKind').value='ram';$('dumpKind').onchange();$('dumpBase').value='2000';
        $('dump').files=[file('ram.bin',dump270_ram)];await $('dump').onchange();
        if(!f.dump()||f.dump().nBase!==0x2000||$('saveDump').disabled||$('dumpMap').disabled||shows!==1)throw Error('ram load');
        $('dumpMap').files=[file('map.inc',dump270_map)];await $('dumpMap').onchange();
        if(f.dump().ViewByte(0).strName!=='TestWord_1')throw Error('map event');
        $('dumpBase').value='FFFF';$('dumpBase').onchange();if($('dumpBase').value!=='2000')throw Error('invalid base reset');
        $('saveDump').onclick();if(saved.n!=='ram.bin'||saved.b.some((v,i)=>v!==dump270_ram[i]))throw Error('ram original');
        $('dumpMap').files=[{name:'old.inc',arrayBuffer:()=>new Promise(r=>resolveMap=r)}];const pMap=$('dumpMap').onchange();
        $('dumpKind').value='mot';$('dumpKind').onchange();resolveMap(new Uint8Array(dump270_map).buffer);await pMap;
        if(f.dump()||!$('saveDump').disabled||!$('dumpMap').disabled||$('dumpMapState').textContent)throw Error('stale map');
        $('dump').files=[{name:'old.bin',arrayBuffer:()=>new Promise(r=>resolveFile=r)}];const p=$('dump').onchange();
        $('dumpKind').value='eeprom';$('dumpKind').onchange();resolveFile(new Uint8Array(dump270_mot).buffer);await p;
        if(f.dump()||!$('saveDump').disabled)throw Error('stale dump');
        $('dump').files=[file('new.bin',dump270_eeprom)];await $('dump').onchange();
        if(f.dump().ViewChecksum().strState!=='match')throw Error('new eeprom');
        $('dump').files=[{name:'old2.bin',arrayBuffer:()=>new Promise((_r,reject)=>rejectFile=reject)}];const p2=$('dump').onchange();
        $('dump').files=[file('new2.bin',dump270_eeprom)];await $('dump').onchange();rejectFile(Error('old'));await p2;
        if(f.dump().strFileName!=='new2.bin')throw Error('stale rejection');
        $('dumpKind').value='raw';$('dumpKind').onchange();$('dump').files=[file('raw.bin',[1,2])];await $('dump').onchange();
        f.editor().GdumpSetEditText(null,1,1,'3');$('saveDump').onclick();if(saved.b[0]!==3||f.dump())throw Error('raw save');
        $('dump').files=[file('bad.bin',[])];await $('dump').onchange();if(f.editor()||!$('saveDump').disabled||!$('dumpState').textContent.includes('Ошибка'))throw Error('invalid reset');
        await f.fnLoadConstFile(file('const.asm',dump270_const));if(!f.constFile()||f.constFile().objData.objChecksum.strState!=='match')throw Error('const load');
        EventRegistry.dispatch('Form1','Button15Click',null);
        if(saved.n!=='const.asm'||saved.b.some((v,i)=>v!==dump270_const[i]))throw Error('const source download');
        const p3=f.fnLoadConstFile({name:'old.asm',arrayBuffer:()=>new Promise(r=>resolveConst=r)});
        await f.fnLoadConstFile(file('bad.asm',[1,2,3]));resolveConst(new Uint8Array(dump270_const).buffer);await p3;
        saved=null;EventRegistry.dispatch('Form1','Button15Click',null);if(f.constFile()||saved||draws<10)throw Error('const stale/read rejection');
        const p4=f.fnLoadConstFile({name:'old3.asm',arrayBuffer:()=>new Promise(r=>resolveConst=r)});
        f.fnClearConstFile();resolveConst(new Uint8Array(dump270_const).buffer);await p4;if(f.constFile())throw Error('const clear race');
        $('clearDump').onclick();if(f.dump()||f.editor())throw Error('clear');
    })()`,objBrowserContext).then(()=>console.log('2.7.0 real UI load/save, typed isolation, stale dump/map/Const races, invalid reset and original editor export passed')).catch(e=>{console.error(e);process.exitCode=1;});
}

// 2.8.0 — read-only ATMEL symbols and local S19 checksum.
for(const [k,n] of Object.entries({inc:'BASAT_08-demo.inc',badInc:'BASAT_08-bad-demo.inc',rom:'ABS_Main-demo.s19',badRom:'ABS_Main-bad-demo.s19',partialRom:'ABS_Main-partial-demo.s19'})) {
    objBrowserContext['dump280_'+k]=Array.from(fs.readFileSync(path.join(__dirname,'../examples',n)));
}
vm.runInContext(`{
    const t=new TextDecoder('windows-1251').decode(new Uint8Array(dump280_inc)),m=LoadATMELInc(t);
    if(m.nEEPROM!==3||m.arrParams.length!==4||m.arrParams[0].strName!=='; Тестовые параметры ATMEL'||
        m.arrParams[3].strValue!=='(TestValue + 1)'||m.arrParams.some(r=>r.strName==='UnusedAddress')||
        m.arrRAM.map(r=>r.nAddress).join(',')!=='16,255,32'||m.arrRAM[0].strComment!=='; адрес')throw Error('ATMEL parse');
    const independent=LoadATMELInc('P EQU 1\\n;begin_ram\\nR equ $0020\\n;end_ram\\n;adr eeprom');
    if(independent.arrRAM[0].nAddress!==32||independent.nEEPROM!==2)throw Error('independent RAM markers');
}`,objBrowserContext);
console.log('2.8.0 Delphi ATMEL sections, CP1251, literal EQU, case and RAM hex addresses passed');
vm.runInContext(`{
    const t=new TextDecoder('windows-1251').decode(new Uint8Array(dump280_inc));
    for(const bad of [new TextDecoder().decode(new Uint8Array(dump280_badInc)),t.replace(';ADR EEPROM',';missing'),t+'\\n;BEGIN_RAM',
        t.replace(';BEGIN_RAM',';END_RAM').replace(/;END_RAM(?=\\r?\\n$)/,';BEGIN_RAM'),t.replace('10h','10000h'),t.replace('10h','(A+1)'),
        t.replace('TestValue EQU 25','TestValue EQU'),';ADR EEPROM\\n;BEGIN_RAM\\n;END_RAM','x'.repeat(524289)]) {
        let caught=false;try{LoadATMELInc(bad);}catch(e){caught=e instanceof RangeError;}if(!caught)throw Error('bad INC accepted');
    }
}`,objBrowserContext);
console.log('2.8.0 missing and duplicate INC markers, malformed EQU, literal RAM bounds and file size passed');
vm.runInContext(`{
    const t=new TextDecoder().decode(new Uint8Array(dump280_rom)),m=parseMotorolaS19(t);
    if(m.nRecords!==3||m.nBytes!==5||m.nMin!==0xff0||m.nMax!==0x1002||m.nGapBytes!==14||m.nEndAddress!==4096||
        m.nCount!==3||!m.bHeader)throw Error('S19 fields');
    const a=GetMotoRomCheckSum(m,0x1000),b=GetMotoRomCheckSum(m,0x1001),c=GetMotoRomCheckSum(m,0);
    if(a.nSum!==258||a.nRecords!==2||a.nBytes!==3||b.nSum!==255||b.nRecords!==1||c.nSum!==273||
        GetMotoRomCheckSum(m,0xffff).nSum!==undefined)throw Error('whole S1 filtering');
    const noHeader=parseMotorolaS19(t.split('\\n').filter(s=>!s.startsWith('S0')&&!s.startsWith('S5')).join('\\n').toLowerCase());
    if(noHeader.bHeader||noHeader.nCount!==undefined||GetMotoRomCheckSum(noHeader,4096).nSum!==258)throw Error('optional header/count');
    const s6=parseMotorolaS19(t.replace('S5030003F9','S604000003F8'));
    if(s6.nCount!==3)throw Error('S6 count');
    for(const n of [-1,65536,1.5,NaN,undefined,'1000']){let bad=false;try{GetMotoRomCheckSum(m,n);}catch(e){bad=true;}if(!bad)throw Error('address bound');}
}`,objBrowserContext);
console.log('2.8.0 S19 metadata, S0/S5/S6/S9, exact record-start checksum, gaps and address bounds passed');
vm.runInContext(`{
    const t=new TextDecoder().decode(new Uint8Array(dump280_rom)),lines=t.trim().split('\\n');
    const record=(type,addr,bytes=[])=>{
        const a=[(addr>>>8)&255,addr&255,...bytes];a.unshift(a.length+1);a.push((~a.reduce((v,b)=>v+b,0))&255);
        return 'S'+type+a.map(b=>b.toString(16).padStart(2,'0')).join('');
    };
    const wrong=[new TextDecoder().decode(new Uint8Array(dump280_badRom)),new TextDecoder().decode(new Uint8Array(dump280_partialRom)),
        t.replace('S10510000102E7','S10610000102E7'),t.replace('S10510000102E7','S10510000102EG'),t.replace('S10510000102E7','S10510000102E'),
        t.replace('S10510000102E7','S20510000102E7'),t+lines[1],t.replace(lines[4],record('5',2)),t.replace(lines[2],lines[1]),
        [record('1',65535,[1,2]),record('9',0)].join('\\n'),[record('1',1),record('9',0)].join('\\n'),
        [record('1',1,[1]),record('0',0),record('9',0)].join('\\n'),[record('1',1,[1]),record('5',1),record('1',4,[2]),record('9',0)].join('\\n'),
        [record('1',1,[1]),record('9',0,[1])].join('\\n'),record('9',0),'','x'.repeat(1048577)];
    for(const bad of wrong){let caught=false;try{parseMotorolaS19(bad);}catch(e){caught=e instanceof RangeError;}if(!caught)throw Error('bad S19 accepted: '+bad.slice(0,40));}
    const edge=parseMotorolaS19([record('1',65535,[255]),record('1',0,[1]),record('9',0)].join('\\r\\n'));
    if(edge.nMin!==0||edge.nMax!==65535||GetMotoRomCheckSum(edge,65535).nSum!==255)throw Error('boundary S1');
}`,objBrowserContext);
console.log('2.8.0 S19 strict checksum, length/type, overlap, ordering, terminal record and file bounds passed');

{
    const source=fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8');
    objBrowserContext.strReview280=source.slice(source.indexOf('    function dumpChecksumText'),source.indexOf('    function updateScale'));
    vm.runInContext(`{
        const make=tag=>({tag,children:[],textContent:'',value:'',append(...a){this.children.push(...a);},replaceChildren(...a){this.children=a;},
            insertRow(){const r=make('tr');this.append(r);return r;},insertCell(){const c=make('td');this.append(c);return c;}});
        const map=new Map(),document={createElement:make};
        const dialog={querySelector(q){if(!map.has(q))map.set(q,make(q));return map.get(q);}};
        const get=n=>dialog.querySelector('[data-component="'+n+'"]');
        const f=Function('document','let objConstFile=null,nConstBase=0,strConstState="Нет Const",objATMELFile=null,strATMELState="Нет INC";'+
            strReview280+';return {renderConstReview,renderATMELReview,setConst:c=>objConstFile=c,setATMEL:c=>objATMELFile=c};')(document);
        f.setConst({strFileName:'const.asm',objData:LoadMotoEEPROM(new TextDecoder('windows-1251').decode(new Uint8Array(dump270_const)))});
        const objS19=parseMotorolaS19(new TextDecoder().decode(new Uint8Array(dump280_rom)));
        const view={objS19,strFileName:'demo.s19',strProgramStart:'1000',objSum:GetMotoRomCheckSum(objS19,4096)};
        f.renderConstReview(dialog,view);
        if(get('Label292').textContent!=='Из S19:'||get('Label114').textContent!=='0  1  2'||get('Label293').textContent!=='0  1  2'||
            !get('Memo1').value.includes('ROM совпадает с Const')||!dialog.querySelector('[data-rom-status]').textContent.includes('258'))throw Error('ROM UI match');
        const oldGrid=get('MotoGrid').children[0];
        f.renderConstReview(dialog,{...view,strProgramStart:'1001',objSum:GetMotoRomCheckSum(objS19,4097)},false);
        if(get('Label114').textContent!=='0  0  255'||!get('Memo1').value.includes('ROM не совпадает')||get('MotoGrid').children[0]!==oldGrid)throw Error('ROM UI mismatch');
        f.setConst(null);f.renderConstReview(dialog,view);
        if(get('Label293').textContent!=='—'||!get('Memo1').value.includes('Нет сохранённой суммы ROM'))throw Error('ROM independent');
        f.renderConstReview(dialog,{strState:'Ошибка S19',strProgramStart:'1000'});
        if(get('Label114').textContent!=='—'||!get('Memo1').value.includes('Ошибка S19'))throw Error('ROM error reset');
        f.setATMEL({strFileName:'example.inc',objData:LoadATMELInc(new TextDecoder('windows-1251').decode(new Uint8Array(dump280_inc)))});
        f.renderATMELReview(dialog);
        const el=get('ATMEL_EPROM'),ram=dialog.querySelector('[data-atmel-ram]');
        if(el.hidden||get('Label69').textContent!=='example.inc'||el.children[0].children[4].children[1].textContent!=='(TestValue + 1)'||
            ram.children[0].children[2].children[1].textContent!=='00FF'||ram.children[0].children[2].children[2].textContent!=='255'||
            dialog.querySelector('[data-atmel-save]').disabled||el.children[0].children.some(r=>r.children.some(c=>c.tag==='input'||c.children.length)))throw Error('ATMEL UI');
        f.setATMEL(null);f.renderATMELReview(dialog);
        if(!dialog.querySelector('[data-atmel-save]').disabled||el.textContent!=='Нет загруженного файла INC'||ram.textContent!=='RAM — нет карты')throw Error('ATMEL reset');
    }`,objBrowserContext);
    assert.match(source,/elStart\.oninput=\(\)=>fnROMStart/);
    assert.match(source,/EventRegistry\.register\("Form1","Label69DblClick"/);
}
console.log('2.8.0 actual read-only ATMEL table, RAM HEX/DEC, S19 label/Const comparison and view reset passed');

{
    const source=fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8');
    objBrowserContext.strEvents280=source.slice(source.indexOf('        // Local ATMEL and S19 review'),source.indexOf('        // Local diagnostic report — PrepRep.'));
    objBrowserContext.fnRefreshOscATMELPicker=()=>{};
    vm.runInContext(`(async()=>{
        let saved,latest,atm,clicked=0,resolveROM,resolveINC,rejectOld;
        const pageOverlays=new Map([['TabSheet1',{}]]);
        const file=(name,a)=>({name,size:a.length,arrayBuffer:async()=>new Uint8Array(a).buffer});
        const f=Function('pageOverlays','renderConstReview','renderATMELReview','downloadBinary',
            'let objATMELFile=null,strATMELState="Выберите INC",objROMFile=null,strROMState="Выберите S19",strProgramStart="",nProgramStart,strROMInputError="",fnROMView,fnROMStart,fnLoadROMFile,fnClearROMFile,fnLoadATMELFile,fnSaveATMELFile,fnClearATMELFile;'+
            strEvents280+';return {fnROMView,fnROMStart,fnLoadROMFile,fnClearROMFile,fnLoadATMELFile,fnSaveATMELFile,fnClearATMELFile,atm:()=>objATMELFile,atmState:()=>strATMELState};')
            (pageOverlays,(_d,v)=>latest=v,()=>atm=true,(n,b)=>saved={n,b});
        EventRegistry.dispatch('Form1','Label69DblClick',{closest:()=>({querySelector:()=>({click:()=>clicked++})})});
        await f.fnLoadATMELFile(file('demo.inc',dump280_inc));f.fnSaveATMELFile();
        if(clicked!==1||!atm||!f.atm()||saved.n!=='demo.inc'||saved.b.some((v,i)=>v!==dump280_inc[i]))throw Error('INC open/export');
        await f.fnLoadROMFile(file('demo.s19',dump280_rom));
        if(!latest.objS19||latest.objSum||!f.atm())throw Error('explicit start and separation');
        f.fnROMStart('1000');if(latest.objSum.nSum!==258)throw Error('ROM start');
        f.fnROMStart('G123');if(latest.objSum||!latest.strInputError)throw Error('bad start');
        f.fnROMStart('1001');if(latest.objSum.nSum!==255)throw Error('corrected start');
        const p=f.fnLoadROMFile({name:'old.s19',arrayBuffer:()=>new Promise(r=>resolveROM=r)});
        if(latest.objS19||latest.objSum)throw Error('clear at load');
        await f.fnLoadROMFile(file('bad.s19',dump280_badRom));resolveROM(new Uint8Array(dump280_rom).buffer);await p;
        if(latest.objS19||!latest.strState.includes('Ошибка')||!f.atm())throw Error('ROM stale replacement');
        const p2=f.fnLoadROMFile({name:'old2.s19',arrayBuffer:()=>new Promise(r=>resolveROM=r)});
        f.fnClearROMFile();resolveROM(new Uint8Array(dump280_rom).buffer);await p2;
        if(latest.objS19||latest.strProgramStart||latest.objSum)throw Error('ROM clear race');
        const p3=f.fnLoadATMELFile({name:'old.inc',arrayBuffer:()=>new Promise(r=>resolveINC=r)});
        await f.fnLoadATMELFile(file('bad.inc',dump280_badInc));resolveINC(new Uint8Array(dump280_inc).buffer);await p3;
        saved=null;f.fnSaveATMELFile();if(f.atm()||saved||!f.atmState().includes('Ошибка'))throw Error('INC stale');
        const p4=f.fnLoadATMELFile({name:'old2.inc',arrayBuffer:()=>new Promise((_r,reject)=>rejectOld=reject)});
        await f.fnLoadATMELFile(file('new.inc',dump280_inc));rejectOld(Error('old'));await p4;
        if(f.atm()?.strFileName!=='new.inc')throw Error('INC old error');
        const p5=f.fnLoadATMELFile({name:'old3.inc',arrayBuffer:()=>new Promise(r=>resolveINC=r)});
        f.fnClearATMELFile();resolveINC(new Uint8Array(dump280_inc).buffer);await p5;
        if(f.atm()||f.atmState()!=='Файл закрыт')throw Error('INC clear race');
        await f.fnLoadROMFile(file('partial.s19',dump280_partialRom));if(latest.objS19||!latest.strState.includes('неполный'))throw Error('partial');
    })()`,objBrowserContext).then(()=>console.log('2.8.0 actual load/clear/start events, explicit address, exact original INC and separate stale-load guards passed')).catch(e=>{console.error(e);process.exitCode=1;});
}

// 2.9.0 — independent read-only SKU report and validation-only Dump_SKU_CFG.
for (const [k,n] of Object.entries({full:'sku-config-demo.bin',text:'sku-config-demo.asm',partial:'sku-config-partial-demo.bin',bad:'sku-config-bad-demo.bin'})) {
    objBrowserContext['sku290_'+k]=Array.from(fs.readFileSync(path.join(__dirname,'../examples',n)));
}
objBrowserContext.sku290_snap=JSON.parse(fs.readFileSync(path.join(__dirname,'../examples/diagnostic-full-config-demo.json'),'utf8'));

vm.runInContext(`{
    const values=(a)=>Object.fromEntries(["Edit26","Edit21","Edit174","Edit27","Edit22","Edit175"].map((k,i)=>[k,{Text:a[i]}]));
    let p=Dump_SKU_CFG(values(["60","120","100","0,60","1.50","0.95"]));
    if(p.Fl_Dump_Fail!==false||p.nInvalid||p.nMissing||p.arrChecks.length!==6)throw Error("valid boundaries");
    p=Dump_SKU_CFG(values(["59","121","99.5","0.59","1.51","0.50"]));
    if(p.nInvalid!==6||p.Fl_Dump_Fail!==true)throw Error("invalid rotor and wheel ranges");
    p=Dump_SKU_CFG(values(["100","100","100","1.05","1.00","0.50"]));
    if(p.nInvalid!==1||p.arrChecks.find(r=>r.strName==="Edit175").strState!=="mismatch")throw Error("third axle must check Edit175");
    p=Dump_SKU_CFG(values(["100","","80","1,05","1e0",undefined]));
    if(p.nMissing!==2||p.nInvalid!==1||p.Fl_Dump_Fail!==true)throw Error("missing vs invalid");
    if(Dump_SKU_CFG({}).Fl_Dump_Fail!==null)throw Error("missing not success");
    for(const val of ["0x64","100x","Infinity","1 00",NaN]) {
        if(Dump_SKU_CFG(values([val,"100","80","1.05","1.00","0.95"])).nInvalid!==1)throw Error("strict literal syntax");
    }
}`,objBrowserContext);
console.log('2.9.0 source rotor and wheel validation, exact boundaries, missing/malformed values and independent third axle passed');

vm.runInContext(`{
    const a=new Uint8Array(sku290_full),before=Array.from(a).join(",");
    const r=reviewSKU_CFG(a,8,parseIni(""),1000000),find=(n,p="Text")=>r.arrRows.find(x=>x.strName===n&&x.strProp===p);
    if(r.nBytes!==368||r.nRequired!==365||r.nCovered!==365||r.nMissing!==0||r.bDefaultSpeedConst||
       r.objChecksum.strState!=="match"||r.objChecksum.nStored!==3551||r.objConfigCheck.Config_Fail!==false||
       r.objValidation.Fl_Dump_Fail!==false||r.nComponents<480||r.nOverrides!==0)throw Error("full report");
    if(find("Edit26").Value!=="100"||find("Edit27").Value!=="1.05"||find("Edit21").Value!=="96"||
       find("Edit22").Value!=="1.00"||find("Edit174").Value!=="80"||find("Edit175").Value!=="0.95"||
       find("RadioGroup7","ItemIndex").Value!==5||find("RadioGroup1","ItemIndex").Value!==2)throw Error("source decode");
    if(Array.from(a).join(",")!==before||"arrMOT" in r||"dataArray" in r)throw Error("source not immutable");
    const t=reviewSKU_CFG(a,3,parseIni(""),0);
    if(t.arrRows.some(q=>q.strName==="Edit49")||!t.bDefaultSpeedConst||t.SpeedConst!==1000000)throw Error("block branch/default");
    const high=reviewSKU_CFG(a,8,parseIni(""),2000000);
    if(high.arrRows.find(q=>q.strName==="Edit27").Value!=="0.53")throw Error("explicit SpeedConst");
}`,objBrowserContext);
console.log('2.9.0 complete saved configuration, source component values, Tip_Block branch, explicit/default SpeedConst and immutable bytes passed');

vm.runInContext(`{
    const raw=sku290_snap.DumpMOT,prior=JSON.stringify(sku290_snap);
    const r=reviewSKU_CFG(raw,8,parseIni(""),1000000,{...sku290_snap.objConfig,RadioGroup1:0,CheckBox49:false,CheckBox999:true});
    const engine=r.arrRows.find(q=>q.strName==="RadioGroup1"&&q.strProp==="ItemIndex");
    const box=r.arrRows.find(q=>q.strName==="CheckBox49"&&q.strProp==="Checked");
    if(!engine.bOverride||!engine.bDifferent||engine.Stored!==2||engine.Value!==0||
       !box.bOverride||!box.bDifferent||box.Stored!==true||box.Value!==false||
       r.arrRows.some(q=>q.strName==="CheckBox999")||JSON.stringify(sku290_snap)!==prior||r.nOverrides<2)
        throw Error("explicit overrides and provenance");
    const partial=reviewSKU_CFG(new Uint8Array(sku290_partial),8,parseIni(""));
    if(partial.nCovered!==59||partial.nMissing!==306||partial.objChecksum.strState!=="missing"||
       partial.objValidation.nMissing!==4||partial.objValidation.Fl_Dump_Fail!==null||
       partial.arrRows.some(q=>q.strName==="Edit175")||partial.objConfigCheck.Config_Fail!==false)throw Error("partial unknown");
    const unknown=reviewSKU_CFG([0],8,parseIni(""));
    if(unknown.objConfigCheck.Config_Fail!==null||unknown.objValidation.nMissing!==6)throw Error("unknown");
    const bad=reviewSKU_CFG(new Uint8Array(sku290_bad),8,parseIni(""));
    if(bad.objChecksum.strState!=="mismatch"||bad.objValidation.nInvalid<1||bad.objValidation.Fl_Dump_Fail!==true)throw Error("bad source");
    const badMasks=Array.from(raw);badMasks[31]=3;
    if(reviewSKU_CFG(badMasks,8,parseIni("")).objConfigCheck.Config_Fail!==true)throw Error("mask mismatch");
}`,objBrowserContext);
console.log('2.9.0 source vs explicit snapshot values, absent fields, partial coverage, damaged checksum and Config_Fail passed');

vm.runInContext(`{
    const text=decodeDumpMOTText(new TextDecoder("windows-1251").decode(new Uint8Array(sku290_text)));
    const a=reviewSKU_CFG(text,8,parseIni(""),1000000),b=reviewSKU_CFG(sku290_full,8,parseIni(""),1000000);
    if(a.nBytes!==768||a.nCovered!==365||JSON.stringify(a.arrRows)!==JSON.stringify(b.arrRows)||a.objChecksum.nStored!==b.objChecksum.nStored)throw Error("768 parity");
    for(const args of [[[],8,0],[[256],8,0],[[null],8,0],[[1.5],8,0],[new Array(3),8,0],[new Uint8Array(2049),8,0],[[1],-1,0],[[1],256,0],[[1],8,0x1000000]]) {
        let caught=false;try{reviewSKU_CFG(args[0],args[1],null,args[2]);}catch(e){caught=e instanceof RangeError;}if(!caught)throw Error("invalid source/metadata");
    }
    let caught=false;try{reviewSKU_CFG([1],8,null,0,{CheckBox49:"false"});}catch(e){caught=true;}if(!caught)throw Error("invalid explicit flag");
}`,objBrowserContext);
console.log('2.9.0 768-line parity, byte-array and metadata validation, invalid override rejection passed');

{
    const source=fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8');
    objBrowserContext.strSKUEvents=source.slice(source.indexOf('        // Local SKU configuration review'),source.indexOf('        // Original Form1 configuration report entry'));
    objBrowserContext.strSKUChecksum=source.slice(source.indexOf('    function dumpChecksumText'),source.indexOf('    function renderDumpInfo'));
    const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
    for(const n of ['skuOpen','skuReview','skuSource','skuFile','skuTip','skuSpeed','skuChecks','skuRows','skuFilter','skuSummary'])assert.match(html,new RegExp('id="'+n+'"'));
    vm.runInContext(`(async()=>{
        const make=()=>({value:"",textContent:"",children:[],files:[],open:false,hidden:false,
            replaceChildren(){this.children=[];},insertRow(){const r=make();this.children.push(r);return r;},
            insertCell(){const c=make();this.children.push(c);return c;},addEventListener(k,f){this[k+"Event"]=f;},
            showModal(){this.open=true;},close(){this.open=false;this.closeEvent?.();}});
        const map=new Map(),$=id=>{if(!map.has(id))map.set(id,make());return map.get(id);};
        const f=Function('$','let objRawSnapshot=null,objLiveCaptureForReview=null,objIni=parseIni(""),fnRefreshSKUReview,fnRefreshProtocol=()=>{};'+strSKUChecksum+strSKUEvents+
            ';return {setSnapshot:s=>{objRawSnapshot=s;fnRefreshSKUReview();},report:()=>objSKUReport,file:()=>objSKUFile};')($);
        $("skuSource").value="snapshot";$("skuOpen").onclick();
        if(!$("skuReview").open||!$("skuDetails").hidden||!$("skuStatus").textContent.includes("не содержит"))throw Error("empty snapshot");
        f.setSnapshot(sku290_snap);
        if($("skuDetails").hidden||$("skuChecks").children.length!==6||f.report().nComponents<480||
            !$("skuSummary").textContent.includes("Config_Fail: совпадает")||!$("skuSummary").textContent.includes("Сумма не совпадает"))throw Error("active snapshot render");
        $("skuFilter").value="Edit26";$("skuFilter").oninput();
        if(!$("skuRows").children.length||$("skuRows").children.some(q=>!q.children[0].textContent.startsWith("Edit26")))throw Error("search");
        f.setSnapshot(null);
        if(!$("skuDetails").hidden||$("skuRows").children.length||f.report())throw Error("snapshot reset");
        $("skuSource").value="mot";$("skuSource").onchange();
        const file=(name,a)=>({name,size:a.length,arrayBuffer:async()=>new Uint8Array(a).buffer});
        $("skuFile").files=[file("cfg.bin",sku290_full)];await $("skuFile").onchange();
        if(!$("skuDetails").hidden||!$("skuStatus").textContent.includes("Tip_Block")||!f.file())throw Error("require explicit profile");
        $("skuTip").value="8";$("skuTip").oninput();
        if($("skuDetails").hidden||f.report().objChecksum.strState!=="match"||!f.report().bDefaultSpeedConst)throw Error("raw report");
        $("skuSpeed").value="abc";$("skuSpeed").oninput();
        if(!$("skuDetails").hidden||!$("skuStatus").textContent.includes("SpeedConst"))throw Error("bad metadata reset");
        $("skuSpeed").value="1000000";$("skuSpeed").oninput();
        if(f.report().bDefaultSpeedConst||f.report().objValidation.Fl_Dump_Fail!==false)throw Error("recovery");
        $("skuFile").files=[file("partial.bin",sku290_partial)];await $("skuFile").onchange();
        if(f.report().nMissing!==306||$("skuChecks").children.filter(row=>row.className==="sku-missing").length!==4)throw Error("partial display");
        $("skuFile").files=[file("bad.bin",sku290_bad)];await $("skuFile").onchange();
        if(f.report().objChecksum.strState!=="mismatch"||!$("skuValidation").textContent.includes("ошибок"))throw Error("bad display");
        $("skuSource").value="motText";$("skuSource").onchange();
        if(f.file()||f.report()||$("skuTip").value||$("skuSpeed").value)throw Error("type reset");
        $("skuTip").value="8";
        $("skuFile").files=[file("cfg.asm",sku290_text)];await $("skuFile").onchange();
        if(f.report().nBytes!==768)throw Error("text load");
        $("skuClear").onclick();if(f.file()||f.report()||$("skuRows").children.length)throw Error("clear");
        $("skuSource").value="mot";$("skuSource").onchange();
        let resolveOld,rejectOld;
        $("skuFile").files=[{name:"old.bin",size:368,arrayBuffer:()=>new Promise(r=>resolveOld=r)}];const old=$("skuFile").onchange();
        $("skuSource").value="motText";$("skuSource").onchange();resolveOld(new Uint8Array(sku290_full).buffer);await old;
        if(f.file()||f.report())throw Error("format race");
        $("skuFile").files=[{name:"old.asm",size:100,arrayBuffer:()=>new Promise((_r,j)=>rejectOld=j)}];const old2=$("skuFile").onchange();
        $("skuTip").value="8";$("skuFile").files=[file("new.asm",sku290_text)];await $("skuFile").onchange();rejectOld(Error("old"));await old2;
        if(f.file()?.strFileName!=="new.asm"||f.report().nBytes!==768)throw Error("stale error");
        $("skuFile").files=[{name:"old2.asm",size:100,arrayBuffer:()=>new Promise(r=>resolveOld=r)}];const old3=$("skuFile").onchange();
        $("skuClose").onclick();resolveOld(new Uint8Array(sku290_text).buffer);await old3;
        if(f.file()||f.report()||$("skuReview").open)throw Error("close race");
        $("skuOpen").onclick();$("skuFile").files=[file("bad.asm",[49,10])];await $("skuFile").onchange();
        if(f.file()||f.report()||!$("skuStatus").textContent.includes("Ошибка"))throw Error("invalid text");
    })()`,objBrowserContext).then(()=>console.log('2.9.0 actual modal render, current snapshot/source search, file metadata, independent resets and stale-load guards passed')).catch(e=>{console.error(e);process.exitCode=1;});
}

// 3.0.0 — USB/COM serial protocol and real stream semantics with a fake port.
// No actual serial device, ECU, write command or physical timing is tested.
objBrowserContext.ReadableStream=require('node:stream/web').ReadableStream;
objBrowserContext.WritableStream=require('node:stream/web').WritableStream;
objBrowserContext.strUSBMock=`
    function mockPort(fnReply,opts={}) {
        let ctl,stream,closed=false,opened=false,bDead=true,arrPending=[],nBreakErrors=opts.nBreakErrors??0,
            bStarted=false;
        const errBreak=()=>Object.assign(Error("Break received"),{name:"BreakError"});
        const p={writes:[],signals:[],signalCalls:[],events:[],nClose:0,nReadStreams:0,nCancels:0,handlers:{},
            addEventListener(k,f){this.handlers[k]=f;},removeEventListener(k,f){if(this.handlers[k]===f)delete this.handlers[k];},
            get closed(){return closed;},get opened(){return opened;},get lastReadStream(){return stream;},
            get readable(){
                if(!opened||closed)return null;
                if(!stream||bDead){
                    bDead=false;this.events.push("readable");this.nReadStreams++;
                    stream=new ReadableStream({start(c){
                        ctl=c;
                        if(bStarted&&nBreakErrors>0){nBreakErrors--;bDead=true;ctl.error(errBreak());}
                        else if(arrPending.length){ctl.enqueue(Uint8Array.from(arrPending));arrPending=[];}
                    },cancel(){
                        p.nCancels++;p.events.push("cancelRX");bDead=true;arrPending=[];
                        if(opts.fnCancel)return opts.fnCancel(p);
                    }});
                }
                return stream;
            },
            async open(arg){if(opts.failOpen)throw Error("open failed");this.arg=arg;opened=true;this.events.push("open");},
            async setSignals(x){
                this.signalCalls.push({...x});this.events.push("signals");
                if(opts.failSignals===this.signalCalls.length)throw Error("setSignals failed");
                if(Object.hasOwn(x,"break")){
                    this.signals.push(x.break);
                    if(x.break){bStarted=true;if(opts.bInitEcho){
                        if(stream&&!bDead){ctl.enqueue(Uint8Array.of(0));this.fail(errBreak());}
                        else arrPending.push(0);
                    }}
                }
            },
            async close(){if(stream?.locked||this.writable.locked)throw Error("streams locked");closed=true;this.nClose++;this.events.push("close");},
            emit(a){ctl.enqueue(Uint8Array.from(a));},
            fail(err=Error("disconnect")){bDead=true;ctl.error(err);}
        };
        p.writable=new WritableStream({write(v){const a=Array.from(v);p.events.push("write");p.writes.push(a);return fnReply?.(a,p);}});
        return p;
    }
    function makeLink(p,opts={}) {
        let time=0;
        return new TUSBComLink({requestPort:async()=>p},38400,{nTimeout:100,fnNow:()=>time,fnDelay:async n=>{time+=n;},...opts});
    }
    function reply(keys=[85,70,24]) {
        return (a,p)=>{
            if(a[0]===0x72){p.emit([...a,...keys].slice(0,2));p.emit(keys);return;}
            const n=({107:8,109:26,111:8,117:16})[a[0]];
            if(!n)throw Error("unapproved request");
            const all=[...a,...Array.from({length:n},(_,i)=>i+1),0x55];
            // Simulate USB/COM splitting response over several read chunks.
            p.emit(all.slice(0,1));p.emit(all.slice(1,4));p.emit(all.slice(4));
        };
    }
`;

vm.runInContext(`{
    const b=new Uint8Array(257);b[2]=0x12;b[3]=0x34;b[4]=0xfa;
    const old=comRequest(0x6F,b,6),fresh=comRequest(0x6F,b,8);
    if(old.bufRequest.join(",")!=="111,18,52,0"||fresh.bufRequest.length!==15||fresh.bufRequest.slice(3).some(Boolean)||fresh.nReceive!==8)
        throw Error("frame length and zero padding");
    if(comRequest(0x6D,b,6).bufRequest.length!==2||comRequest(0x75,b,8).nReceive!==16)throw Error("error read lengths");
    if(comResponse(old.bufRequest,Uint8Array.from([...old.bufRequest,1,2,3,4,5,6,7,8,85]),8).join(",")!=="1,2,3,4,5,6,7,8,85")throw Error("response offset");
    for(const n of [0x60,0x61,0x62,0x64,0x65,0x66,0x67,0x68,0x69,0x6A,0x6C,0x6E,0x70,0x71,0x73,0x74,0x76,0x77,0xF1,0xEF,256,"107"]){
        let bad=false;try{comRequest(n,b,8);}catch(e){bad=true;}if(!bad)throw Error("non-read allowed");
    }
    let bad=false;try{comResponse(old.bufRequest,[0],8);}catch(e){bad=true;}if(!bad)throw Error("short response");
    bad=false;try{comRequest(0x6B,[0,0,255,255],6);}catch(e){bad=true;}if(!bad)throw Error("end address");
    if(Com2_Init()!==false||OpenBinaryWinsock()!==false||SendBinaryWinsock()!==0||ReadBinaryWinsock()!==0)throw Error("forbidden transport");
}`,objBrowserContext);
console.log('3.0.0 source request/response framing, old/new lengths and allowlisted read-only commands passed');

vm.runInContext(`(async()=>{
    ${objBrowserContext.strUSBMock}
    const p=mockPort(reply()),l=makeLink(p);
    if(!await l.open()||l.ViewState().Com_Connected_F||p.writes.length||p.arg.baudRate!==38400||p.arg.parity!=="none"||p.arg.dataBits!==8||p.arg.stopBits!==1)throw Error("physical open must not transmit");
    if(!await l.initBlock(42,parseIni(""))||!l.ViewState().Com_Connected_F||l.ViewState().objIdent.Tip_Block!==8)throw Error("ident");
    if(p.signals.join(",")!=="false,true,true,false,true,false,true,false,true,true,false"||p.writes[0].join(",")!=="114,2")throw Error("5 baud LSB/start/stop");
    const b=new Uint8Array(257),a=new Uint8Array(257).fill(77);
    b[2]=0x12;b[3]=0x34;
    if(!await l.command(0x6B,b,a)||a[0]!==77||a.slice(1,10).join(",")!=="1,2,3,4,5,6,7,8,85"||a[10]!==77||p.writes[1].length!==15)throw Error("one-based data");
    if(!await l.command(0x6D,b,a)||a[26]!==26||a[27]!==85)throw Error("errors 26");
    if(!await l.command(0x75,b,a)||a[16]!==16||a[17]!==85)throw Error("additive 16");
    const before=p.writes.length;
    if(await l.command(0x70,b,a)||p.writes.length!==before||await l.LinkWrite(0,b,3,{value:1})||!l.ViewState().Com_Connected_F)throw Error("write guards");
    if(!await l.close()||!p.closed||p.lastReadStream?.locked||p.writable.locked||l.ViewState().Com_Connected_F||p.handlers.disconnect)throw Error("close locks");
})()`,objBrowserContext).then(()=>console.log('3.0.0 Web Serial open/8N1, 5-baud signal order, identification, fragmented reads and locked-stream cleanup passed')).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    ${objBrowserContext.strUSBMock}
    const ini=parseIni("[v9Key]\\nKeyByte2=150\\nKeyByte3=17\\n[Key]\\nKeyByte1=85\\nKeyByte2=22\\nKeyByte3=33");
    let p=mockPort(reply([85,150,17])),l=makeLink(p);
    await l.open();if(!await l.initBlock(0,ini)||l.ViewState().objIdent.Tip_Block!==9)throw Error("explicit key v9");await l.close();
    p=mockPort(reply([85,22,33]));l=makeLink(p);await l.open();if(!await l.initBlock(0,ini)||l.ViewState().objIdent.Tip_Block!==6)throw Error("legacy key");
    const a=new Uint8Array(257),b=new Uint8Array(257);
    if(!await l.command(0x6F,a,b)||p.writes.at(-1).length!==4||!await l.command(0x6D,a,b)||p.writes.at(-1).length!==2)throw Error("legacy framing");
    await l.close();
    p=mockPort(reply([85,12,34]));l=makeLink(p);await l.open();if(await l.initBlock(0,ini)||!p.closed||!l.ViewState().strError.includes("неизвестный ключ"))throw Error("unknown fallback must not connect");
    p=mockPort(reply([85,12,34]));l=makeLink(p);await l.open();if(!await l.initBlock(0,ini,true)||!l.ViewState().objIdent.bFallbackProfile||l.ViewState().objIdent.Tip_Block!==6)throw Error("explicit fallback");
    await l.close();
    p=mockPort(reply([169,123,0]));l=makeLink(p);await l.open();if(await l.initBlock(0,ini,true)||!p.closed)throw Error("baud fail");
})()`,objBrowserContext).then(()=>console.log('3.0.0 original key classification, explicit legacy acceptance, legacy frame sizes and wrong baud rejection passed')).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    ${objBrowserContext.strUSBMock}
    for(const kind of ["short","echo","extra","unplug"]){
        const p=mockPort((a,p)=>{
            if(a[0]===0x72){reply()(a,p);return;}
            if(kind==="unplug"){p.fail();return;}
            const all=[...a,1,2,3,4,5,6,7,8,85];
            if(kind==="short")all.pop();
            if(kind==="echo")all[0]=0;
            if(kind==="extra")all.push(0);
            p.emit(all);
        });
        const l=makeLink(p,{nTimeout:60});await l.open();if(!await l.initBlock(0,parseIni("")))throw Error("init");
        const a=new Uint8Array(257).fill(77),b=new Uint8Array(257);
        if(await l.command(0x6F,b,a)||a.some(n=>n!==77))throw Error("invalid reply modified buffer: "+kind);
        // Stream failure cleanup may be in progress at the time command returns.
        await l.close();
        if(l.ViewState().Com_Connected_F||!p.closed||p.lastReadStream?.locked||p.writable.locked)throw Error("fault cleanup "+kind);
    }
    let p=mockPort(reply()),l=makeLink(p,{fnDelay:async()=>{},fnNow:()=>0});
    await l.open();if(await l.initBlock(0,parseIni(""))||!p.closed||p.writes.length||p.signals.at(-1)!==false)throw Error("timing failure");
    p=mockPort(reply(),{failOpen:true});l=makeLink(p);if(await l.open()||l.ViewState().Com_Connected_F||l.ViewState().strState!=="closed")throw Error("open error");
    p=mockPort(reply());l=makeLink(p);await l.open();p.handlers.disconnect();await l.close();if(!p.closed||p.handlers.disconnect||!l.ViewState().strError.includes("отключён"))throw Error("disconnect event");
})()`,objBrowserContext).then(()=>console.log('3.0.0 short/extra/bad-echo responses, timeout, physical disconnect, BREAK timing rejection and no stale data passed')).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    ${objBrowserContext.strUSBMock}
    let selectedResolve;
    let p=mockPort(reply());
    const l=new TUSBComLink({requestPort:()=>new Promise(r=>selectedResolve=r)},38400);
    const opening=l.open();const closing=l.close();selectedResolve(p);
    if(await opening||!await closing||p.opened||l.ViewState().strState!=="closed")throw Error("choose/close race");
    p=mockPort((a,p)=>{if(a[0]===0x72)reply()(a,p);});const x=makeLink(p);await x.open();await x.initBlock(0,parseIni(""));
    const a=new Uint8Array(257).fill(77),b=new Uint8Array(257);
    const pending=x.command(0x6D,b,a);
    if(await x.command(0x6F,b,a))throw Error("concurrent command");
    await x.close();if(await pending||a.some(n=>n!==77)||!p.closed||x.ViewState().Com_Connected_F)throw Error("close/read race");
    if(!Com_Baudrate(57600)||Com_Baudrate(9600)||
        !await Com_Init({objSerial:{requestPort:async()=>mockPort(reply())},nBaudrate:57600,fnNow:()=>0,fnDelay:async()=>{}}))throw Error("procedure wrappers");
    if(Com_Baudrate(38400)||await Com_Link_Command(0x6D,b,a)||!await Com_Close())throw Error("open not connected or mid-session baud");
    const status=ViewUSBComLink();if(status.strState!=="closed"||status.Com_Connected_F)throw Error("wrapper close");
})()`,objBrowserContext).then(()=>console.log('3.0.0 exclusive transaction, late chooser, close during pending I/O and original procedure wrappers passed')).catch(e=>{console.error(e);process.exitCode=1;});

{
    const source=fs.readFileSync(path.join(__dirname,"../UI.js"),"utf8"),html=fs.readFileSync(path.join(__dirname,"../index.html"),"utf8");
    const link=fs.readFileSync(path.join(__dirname,"../Link_Processor.js"),"utf8");
    for(const k of ['usbOpen','usbInit','usbClose','usbErrors','usbRead','usbBaud','usbCode','usbLegacy','usbStatus'])assert.ok(html.includes('id="'+k+'"'));
    assert.match(source,/new TFormISO\(Com_Link_Command\)/);
    assert.match(source,/globalThis\.isSecureContext&&globalThis\.navigator\?\.serial\?\.requestPort/);
    assert.match(link,/constructor\(fnCommand = \(\) => false/);
    assert.match(source,/document\.addEventListener\("visibilitychange"/);
    assert.match(source,/new TFormISO\(createDiagnosticSimulator/);
}
console.log('3.0.0 bench controls separated from default/injected simulator and safe-context feature detection passed');

{
    const source=fs.readFileSync(path.join(__dirname,"../UI.js"),"utf8");
    objBrowserContext.strUSBUI=source.slice(source.indexOf('        // USB/COM bench session'),source.indexOf('        // Live USB/COM session'));
    vm.runInContext(`(async()=>{
        let events={},map=new Map(),stateFn,openCalls=0,initCalls=0,cmds=[],resolveRead;
        let state={strState:"closed",Com_Connected_F:false,bBusy:false,strError:""};
        const $=id=>{if(!map.has(id))map.set(id,{value:"",textContent:"",checked:false,disabled:false});return map.get(id);};
        const doc={hidden:false,addEventListener(k,f){events[k]=f;}};
        const glob={isSecureContext:true,navigator:{serial:{requestPort(){}}},addEventListener(k,f){events[k]=f;}};
        const set=s=>{state={...state,...s};stateFn?.(state);};
        const cmd=async(n,a,b)=>{
            cmds.push(n);
            const count=({107:8,109:26,111:8,117:16})[n];
            if(n===111&&a[3]===0x10)await new Promise(r=>resolveRead=r);
            for(let i=1;i<=count;i++)b[i]=i;
            return true;
        };
        const setup=Function("$","document","globalThis","objIni","arrErrorNames","ViewUSBComLink","Com_Baudrate","Com_Init","Com_InitBlock","Com_Close","Com_Link_Command",strUSBUI);
        const open=async opts=>{openCalls++;stateFn=opts.fnState;set({strState:"open"});return true;};
        const init=async code=>{initCalls++;set({strState:"connected",Com_Connected_F:true,objIdent:{KeyByte1:85,KeyByte2:70,KeyByte3:24,Tip_Block:8}});return code===42;};
        const close=async()=>{set({strState:"closed",Com_Connected_F:false,objIdent:null});return true;};
        const args=[$,doc,glob,parseIni("[Serial]\\nBaudrate=115200\\n[Init]\\ncodinit=42"),Array.from({length:27},(_,i)=>"E"+i),()=>state,()=>true,open,init,close,cmd];
        setup(...args);
        if($("usbOpen").disabled||!$("usbInit").disabled||!$("usbErrors").disabled||!$("usbRead").disabled)throw Error("closed UI guard");
        $("usbIni").onclick();if($("usbCode").value!=="42"||$("usbBaud").value!=="115200")throw Error("INI source");
        await $("usbOpen").onclick();
        if(openCalls!==1||initCalls||cmds.length||$("usbInit").disabled||!$("usbErrors").disabled)throw Error("port open must not init or read");
        $("usbCode").value="999";await $("usbInit").onclick();if(initCalls)throw Error("bad code accepted");
        $("usbCode").value="42";await $("usbInit").onclick();
        if(initCalls!==1||$("usbErrors").disabled||$("usbRead").disabled||!$("usbIdent").textContent.includes("Tip_Block: 8"))throw Error("init UI");
        await $("usbErrors").onclick();if(cmds.join(",")!=="109,117"||!$("usbResult").textContent.includes("ReadAddError (16)"))throw Error("read errors path");
        $("usbMemKind").value="eeprom";$("usbAddress").value="0000";await $("usbRead").onclick();
        if(cmds.at(-1)!==107||!$("usbResult").textContent.includes("01 02 03 04 05 06 07 08"))throw Error("RAM/EEPROM output");
        $("usbAddress").value="FFFF";const count=cmds.length;await $("usbRead").onclick();
        if(cmds.length!==count||!$("usbResult").textContent.includes("FFF8"))throw Error("address guard");
        $("usbMemKind").value="ram";$("usbAddress").value="0010";
        const pending=$("usbRead").onclick();await Promise.resolve();
        while(!resolveRead)await new Promise(r=>setTimeout(r,1));
        await $("usbClose").onclick();resolveRead();await pending;
        if($("usbResult").textContent||$("usbIdent").textContent||!$("usbRead").disabled||$("usbOpen").disabled)throw Error("late UI reply");
        await $("usbOpen").onclick();await $("usbInit").onclick();
        doc.hidden=true;events.visibilitychange();await Promise.resolve();if(state.Com_Connected_F)throw Error("background cleanup");
        // Missing keys retain the displayed settings, explicit zero is
        // accepted, and malformed keys cannot silently turn into code zero.
        for(const [ini,expected] of [["", "10"],["[Init]\\ncodinit=0","0"],["[Init]\\ncodinit=invalid","10"]]){
            map=new Map();setup(...args.map((x,i)=>i===3?parseIni(ini):x));
            $("usbBaud").value="100000";$("usbCode").value="10";$("usbIni").onclick();
            if($("usbCode").value!==expected||$("usbBaud").value!=="100000"||
                (ini.includes("invalid")!==$("usbStatus").textContent.includes("неверная")))throw Error("explicit/missing/invalid INI codinit");
        }
        // Unsupported context exposes offline app but not a physical open button.
        map=new Map();setup(...args.map((x,i)=>i===2?{isSecureContext:false,navigator:{}}:x));
        if(!$("usbOpen").disabled||!$("usbStatus").textContent.includes("недоступен"))throw Error("unsupported API UI");
    })()`,objBrowserContext).then(()=>console.log('3.0.0 real bench UI handlers: explicit open/init/read, INI, invalid address, close/background and unsupported API passed')).catch(e=>{console.error(e);process.exitCode=1;});
}

// 3.1.0 — active-only snapshots and the physical diagnostic session.
objBrowserContext.TextEncoder=TextEncoder;
vm.runInContext(`(() => {
    const ident={KeyByte1:85,KeyByte2:70,KeyByte3:24,Tip_Block:8};
    const ini=parseIni("[B0]\\n0=Test error");
    const raw={version:2,source:"USB/COM",capture:"active",capturedAt:"2026-12-21T10:00:00.000Z",
        Tip_Block:8,objIdentification:ident,ReadAllError:Array(26).fill(0),ReadAddError:Array(16).fill(0)};
    raw.ReadAllError[0]=1;raw.ReadAddError[14]=128;raw.ReadAddError[15]=255;
    const d=loadDiagnosticSnapshot(raw,ini);
    if(!d.bActiveOnly||d.DumpEPROM||d.objConfig||d.Active_Errors_Array[0]!==1||d.Active_Errors_Array[26]!==128)
        throw Error("active-only decoding / fabricated data");
    const f=new TForm1();f.objData=d;
    if(f.ViewError()[0]!==1||f.ViewError()[1]!==0||f.ViewError()[26]!==1||!f.ViewMoto_Ident().includes("Tip_Block: 8"))
        throw Error("glyph mask/identification");
    f.ViewInfo();f.ViewSensorSummary();f.ViewMeasurementStatus();f.ViewConfig_Fail();
    const e=new TFormError(d),row=e.FormShow()[1];
    if(!row[0].includes("Test error")||row[1]!=="—"||row[2]!=="—")throw Error("error text/history");
    d.Tag=1;if(!e.FormShow()[1][0].includes("История"))throw Error("zero-error ambiguity");
    for(const bad of [{...raw,ReadAddError:raw.ReadAddError.slice(0,15)},
        {...raw,ReadAllError:Array(26).fill(256)},{...raw,Tip_Block:9},{...raw,capturedAt:"?"}]){
        let rejected=false;try{loadDiagnosticSnapshot(bad,ini);}catch(_){rejected=true;}
        if(!rejected)throw Error("bad snapshot accepted");
    }
    globalThis.objActiveDemo=raw;
})()`,objBrowserContext);
console.log("3.1.0 active snapshot strict validation, 27 error categories, unavailable history and identification passed");

vm.runInContext(`(async()=>{
    const ini=parseIni(""),raw=objActiveDemo,cmd=createDiagnosticSimulator(raw);
    const a=await acquireDiagnosticSnapshot(new TFormISO(cmd),raw,ini);
    if(a.capturedAt!==raw.capturedAt||a.Active_Errors_Array[0]!==1||!a.bActiveOnly||a.DumpEPROM)throw Error("offline round trip");
    if(await cmd(0x6B,new Uint8Array(257),new Uint8Array(257)))throw Error("fabricated EEPROM");
    if(await cmd(0x6F,new Uint8Array(257),new Uint8Array(257)))throw Error("fabricated RAM");
    let calls=[];
    const iso=new TFormISO(async(n,o,a)=>{calls.push(n);return cmd(n,o,a);});
    const capture=await readActiveDiagnosticCapture(iso,raw.objIdentification);
    if(calls.join(",")!=="109,117"||capture.ReadAddError.length!==16||capture.ReadAddError[15]!==255)throw Error("wire response");
    let rejected=false;
    try{await readActiveDiagnosticCapture(new TFormISO(async(n,o,a)=>{a[1]=1;return true;}),raw.objIdentification);}
    catch(_){rejected=true;}if(!rejected)throw Error("partial response accepted");
    let bContinue=true;calls=[];
    rejected=false;try{await readActiveDiagnosticCapture(new TFormISO(async(n,o,a)=>{
        calls.push(n);const ok=await cmd(n,o,a);bContinue=false;return ok;
    }),raw.objIdentification,()=>bContinue);}catch(_){rejected=true;}
    if(!rejected||calls.length!==1)throw Error("cancel between replies");
})()`,objBrowserContext).then(()=>console.log("3.1.0 JSON round trip, simulator isolation, exact two-command capture, partial reply and cancellation passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    const ini=parseIni(""),raw=objActiveDemo,cmd=createDiagnosticSimulator(raw);
    let state={strState:"closed",Com_Connected_F:false},calls=[],captures=[],pending=null,delay=false,failAdd=false,openPending=null;
    let openGate=false,closeCount=0,stateFn=()=>{};
    const set=s=>{state={...state,...s};stateFn(state);};
    const link={View:()=>state,Baudrate:()=>true,
        Open:async()=>{calls.push("open");if(openGate){set({strState:"opening"});await new Promise(r=>openPending=r);if(state.strState==="closed")return false;}set({strState:"open"});return true;},
        Init:async()=>{calls.push("init");set({strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification});return true;},
        Command:async(n,o,a)=>{calls.push(n);if(delay)await new Promise(r=>pending=r);if(failAdd&&n===0x75)return false;return cmd(n,o,a);},
        Close:async()=>{closeCount++;set({strState:"closed",Com_Connected_F:false,objIdent:null});return true;}};
    const live=new TLiveDiagnostic(link,()=>{},a=>captures.push(a),20);
    stateFn=s=>live.LinkState(s);
    const until=async fn=>{for(let i=0;i<1000;i++){if(fn())return;await new Promise(r=>setTimeout(r,2));}throw Error("wait timeout");};
    if(!await live.Start(38400,42,ini,false))throw Error("start failed");
    await until(()=>captures.length>=1);
    if(!live.objCapture||live.strState!=="connected"||calls[0]!=="open"||calls[1]!=="init"||
        calls.slice(2).some((n,i)=>n!==(i%2===0?109:117)))throw Error("session cycle");
    if(await live.Start(38400,42,ini,false))throw Error("second start");
    await live.Stop();if(live.objCapture||live.objIdent||live.strState!=="idle"||closeCount!==1)throw Error("stop reset");
    const count=captures.length;delay=true;
    await live.Start(38400,42,ini,false);await until(()=>pending);await live.Stop();pending();pending=null;
    await new Promise(r=>setTimeout(r,150));
    if(captures.length!==count)throw Error("late reply published");
    delay=false;failAdd=true;
    await live.Start(38400,42,ini,false);await until(()=>live.strState==="idle");
    if(live.objCapture||!live.strError)throw Error("incomplete pair not rejected");
    failAdd=false;await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
    set({strState:"error",Com_Connected_F:false,strError:"disconnect"});await until(()=>live.strState==="idle");
    if(live.objCapture||live.objIdent||live.strError!=="disconnect")throw Error("disconnect reset");
    openGate=true;const p=live.Start(38400,42,ini,false);
    await until(()=>openPending);await live.Stop();openPending();if(await p)throw Error("late open accepted");
    if(live.objCapture||live.strState!=="idle")throw Error("open cancellation");
})()`,objBrowserContext).then(()=>console.log("3.1.0 live T1/T2: start, serialized polling, second-start rejection, stop, late response, failure, disconnect and cancelled opening passed")).catch(e=>{console.error(e);process.exitCode=1;});

{
    const src=fs.readFileSync(path.join(__dirname,"../UI.js"),"utf8");
    objBrowserContext.strLiveUI='let fnUpdateLivePage=()=>{},fnPagePollToggle=()=>{},strMainPage="DataSheet";const pageOverlays=new Map();'+src.slice(src.indexOf("        // Live USB/COM session"),src.indexOf("        // Local SKU configuration review"));
    vm.runInContext(`(async()=>{
        const map=new Map(),handlers=new Map();
        const $=id=>{if(!map.has(id))map.set(id,{value:"",disabled:false,textContent:"",checked:false,style:{}});return map.get(id);};
        const nodes=new Map();
        const elCurrent={querySelector:q=>{const id=q.match(/data-component="([^"]+)"/)[1];
            if(!nodes.has(id)){const input={checked:false,disabled:false};nodes.set(id,{querySelector:()=>input,style:{},disabled:false});}
            return nodes.get(id);}};
        const document={hidden:false,addEventListener(){}};
        const EventRegistry={register:(form,name,fn)=>handlers.set(form+"."+name,fn)};
        let state={strState:"closed",Com_Connected_F:false},stateFn=()=>{},opened=0,download,refreshes=0;
        const api=Function("$","elCurrent","document","EventRegistry","ViewUSBComLink","Com_Baudrate","Com_Init","Com_InitBlock","Com_Close","Com_Link_Command","downloadBinary","recordRefresh", 
            'let strCurrent="Form1",objIni=parseIni(""),objRawSnapshot={},objLiveCaptureForReview=null,nSnapshotGeneration=0,objErrorForm={objData:{}},bSerialAvailable=true,bUSBReadBusy=false,fnRefreshLiveUI=()=>{},fnChoicePortShow=()=>{},fnLiveUSBState=()=>{};'+
            'const usbState=s=>fnLiveUSBState(s),usbClear=()=>{},status=()=>{},fnRefreshSKUReview=()=>{},stopDiagnosticCycle=()=>{},refreshMainDiagnostic=()=>recordRefresh(),lifecycle=()=>{};'+
            'function synchronizeConfiguration(){return ()=>{}} function show(){strCurrent=$("forms").value;if(strCurrent==="ChoicePort")fnChoicePortShow();fnRefreshLiveUI();}'+strLiveUI+
            ';return {objLive,show,getData:()=>objErrorForm.objData};');
        const set=s=>{state={...state,...s};stateFn(state);};
        $("usbBaud").value="38400";$("usbCode").value="42";$("errorTag").value="0";$("liveActiveOnly").checked=true;
        const ret=api($,elCurrent,document,EventRegistry,()=>state,()=>true,
            async opts=>{opened++;stateFn=opts.fnState;set({strState:"open"});return true;},
            async()=>{set({strState:"connected",Com_Connected_F:true,objIdent:objActiveDemo.objIdentification});return true;},
            async()=>{set({strState:"closed",Com_Connected_F:false,objIdent:null});return true;},
            createDiagnosticSimulator(objActiveDemo),(name,b)=>{download={name,raw:JSON.parse(new TextDecoder().decode(b))};},()=>refreshes++);
        handlers.get("Form1.BtnStartClick")();if(opened||$("forms").value!=="ChoicePort")throw Error("start must first show ChoicePort");
        if(!nodes.get("RB_A2").querySelector().checked||!nodes.get("RB_A4").querySelector().disabled)throw Error("ChoicePort adapter");
        nodes.get("RB_S1").querySelector().checked=false;nodes.get("RB_S3").querySelector().checked=true;
        handlers.get("ChoicePort.Button1Click")();if($("usbBaud").value!=="100000"||$("forms").value!=="Form1")throw Error("ChoicePort speed");
        handlers.get("Form1.BtnStartClick")();if(opened!==1||!$("errorSnapshot").disabled||!$("usbOpen").disabled)throw Error("physical start / exclusivity");
        for(let n=0;n<500&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.objCapture||$("liveSave").disabled||$("liveErrors").disabled||!ret.getData().bActiveOnly)throw Error("present capture");
        $("liveSave").onclick();if(download?.raw.version!==2||!download.name.endsWith(".json"))throw Error("export");
        $("liveErrors").onclick();if($("forms").value!=="FormError")throw Error("FormError navigation");
        handlers.get("Form1.BtnStopClick")();for(let n=0;n<100&&ret.objLive.strState!=="idle";n++)await new Promise(r=>setTimeout(r,2));
        if($("errorSnapshot").disabled||!$("liveSave").disabled||ret.getData().bActiveOnly||!refreshes)throw Error("reset / offline reenabled");
    })()`,objBrowserContext).then(()=>console.log("3.1.0 actual ChoicePort and BtnStart/BtnStop UI handlers, bench exclusivity, FormError, export and reset passed")).catch(e=>{console.error(e);process.exitCode=1;});
}

// 3.2.0 — source-derived fixed profile snapshot, no padded EEPROM.
objBrowserContext.objFullUSB=JSON.parse(fs.readFileSync(path.join(__dirname,"../examples/diagnostic-usb-full-demo.json"),"utf8"));
vm.runInContext(`(()=>{
    const raw=objFullUSB,ini=parseIni(""),d=loadDiagnosticSnapshot(raw,ini);
    if(!d.bCapturedFull||d.bActiveOnly||d.DumpEPROM.length!==1024||d.DumpMOT.length!==399||
        d.DumpMOT[0]!==64||d.DumpMOT[222]!==11||d.Vehicle_StateSAS!==22||
        d.objConfig.RadioGroup1!==2||d.objConfig.RadioGroup9!==0||d.objChecksum.strState!=="match"||
        d.bConfigUncertain||d.Adr_TimeErr_H!==48||d.Adr_CntErr_H!==112)throw Error("source offset/profile/config");
    const f=new TForm1();f.objData=d;
    const e=new TFormError(d);
    let r=e.FormShow()[1];if(!r[0].includes("Активная")||r[1]!=="7"||r[2]!=="---")throw Error("active count");
    d.Tag=1;r=e.FormShow()[1];
    if(!r[0].includes("Пассивная")||r[1]!=="9"||r[2]!=="37"||f.ViewError()[1]!==3)throw Error("passive count/time");
    f.ViewInfo();f.ViewSensorSummary();f.ViewMeasurementStatus();f.ViewConfig_Fail();
    if(d.objNumbers.Model||d.objMeasurements||d.objFirmware)throw Error("unread information");
    const bad=structuredCloneFallback(raw);
    bad.RAMConfig[1]=255;bad.RAMConfig[37]=255;
    const unknown=loadDiagnosticSnapshot({...bad,objConfig:{RadioGroup1:2,RadioGroup9:0}},ini);
    if(!unknown.bConfigUncertain||unknown.objConfig.RadioGroup1!==null||unknown.objConfig.RadioGroup9!==null)throw Error("invalid config overridden");
    f.objData=unknown;if(f.ViewError()[2]===2)throw Error("unknown configuration false green");
    for(const b of [{...raw,DumpEPROM:raw.DumpEPROM.slice(0,1023)},
        {...raw,RAMConfig:raw.RAMConfig.slice(0,399)},{...raw,RAMConfig:[256,...raw.RAMConfig.slice(1)]},
        {...raw,Tip_Block:6,objIdentification:{...raw.objIdentification,Tip_Block:6}},
        {...raw,captureStartedAt:"2001-01-01T00:00:00Z"}]){
        let rejected=false;try{loadDiagnosticSnapshot(b,ini);}catch(_){rejected=true;}if(!rejected)throw Error("invalid capture accepted");
    }
    function structuredCloneFallback(x){return JSON.parse(JSON.stringify(x));}
})()`,objBrowserContext);
console.log("3.2.0 source offset -1, exact EEPROM, config masks/checksum, active/passive counters and strict v3 validation passed");

vm.runInContext(`(async()=>{
    const raw=objFullUSB,cmd=createDiagnosticSimulator(raw),ini=parseIni("");
    const calls=[],progress=[];
    const x=await readFullDiagnosticCapture(new TFormISO(async(n,o,a)=>{
        calls.push([n,o[2]*256+o[3]]);return cmd(n,o,a);
    }),raw.objIdentification,()=>true,(a,b)=>progress.push([a,b]));
    if(calls.length!==180||calls[0].join(",")!=="111,32768"||calls[49].join(",")!=="111,33160"||
        calls[50].join(",")!=="107,0"||calls[177].join(",")!=="107,1016"||
        calls[178][0]!==109||calls[179][0]!==117||progress.at(-1).join(",")!=="180,180"||
        JSON.stringify(x.RAMConfig)!==JSON.stringify(raw.RAMConfig)||JSON.stringify(x.DumpEPROM)!==JSON.stringify(raw.DumpEPROM))
        throw Error("full request plan or wire content");
    const d=await acquireDiagnosticSnapshot(new TFormISO(cmd),raw,ini);
    if(!d.bCapturedFull||d.capturedAt!==raw.capturedAt||d.captureStartedAt!==raw.captureStartedAt||d.DumpEPROM.length!==1024)
        throw Error("full snapshot simulator round trip");
    if(await cmd(0x6B,Uint8Array.of(0,0,4,0),new Uint8Array(257))||await cmd(0x6F,Uint8Array.of(0,0,0x81,0x90),new Uint8Array(257)))
        throw Error("unread data exposed");
    let n=0,rejected=false;
    try{await readFullDiagnosticCapture(new TFormISO(async(c,o,a)=>{n++;return cmd(c,o,a);}),raw.objIdentification,()=>n<3);}
    catch(_){rejected=true;}if(!rejected||n!==3)throw Error("full cancellation");
    rejected=false;n=0;
    try{await readFullDiagnosticCapture(new TFormISO(async(c,o,a)=>{n++;if(n===51){a[1]=1;return true;}return cmd(c,o,a);}),raw.objIdentification);}
    catch(_){rejected=true;}if(!rejected||n!==51)throw Error("incomplete EEPROM");
    rejected=false;n=0;
    try{await readFullDiagnosticCapture(new TFormISO(async()=>{n++;return false;}),{...raw.objIdentification,Tip_Block:7});}
    catch(_){rejected=true;}if(!rejected||n!==0)throw Error("unknown address profile");
})()`,objBrowserContext).then(()=>console.log("3.2.0 complete wire plan (180), round trip, unread address guard, cancellation, short reply and legacy restriction passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    const raw=objFullUSB,cmd=createDiagnosticSimulator(raw),ini=parseIni("");
    let state={strState:"closed",Com_Connected_F:false},calls=[],captures=[],busy=0,gate=null,hold=false;
    let fail=false;
    const link={View:()=>state,Baudrate:()=>true,Open:async()=>{state={strState:"open",Com_Connected_F:false};return true;},
        Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
        Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
        Command:async(n,o,a)=>{if(++busy!==1)throw Error("overlapping transport");calls.push(n);
            try{if(hold&&n===0x6F){await new Promise(r=>gate=r);}
                if(fail&&n===0x6B)return false;return await cmd(n,o,a);}finally{busy--;}}};
    const live=new TLiveDiagnostic(link,()=>{},a=>captures.push(a),10);
    const until=async f=>{for(let n=0;n<1500;n++){if(f())return;await new Promise(r=>setTimeout(r,2));}throw Error("wait timeout");};
    await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
    if(!live.ReadFull()||live.ReadFull()||live.objCapture)throw Error("full request reservation");
    await until(()=>live.bFullFrozen);
    if(live.objCapture.version!==3||!live.T1.Terminated||live.nFullDone!==180)throw Error("full published");
    let count=calls.length;await new Promise(r=>setTimeout(r,150));
    if(calls.length!==count||live.objCapture.version!==3)throw Error("full snapshot overwritten");
    if(!live.ResumeActive()||live.objCapture)throw Error("resume");
    await until(()=>live.objCapture?.version===2);
    hold=true;live.ReadFull();await until(()=>gate);count=captures.length;
    await live.Stop();gate();gate=null;
    await new Promise(r=>setTimeout(r,120));
    if(live.objCapture||live.bFullBusy||live.bFullFrozen||captures.length!==count)throw Error("late full response");
    hold=false;fail=true;await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
    live.ReadFull();await until(()=>live.strState==="idle");
    if(live.objCapture||!live.strError)throw Error("failure did not clear");
})()`,objBrowserContext).then(()=>console.log("3.2.0 full capture reservation, exclusive transport, immutable pause/resume, stop during RAM, failed EEPROM passed")).catch(e=>{console.error(e);process.exitCode=1;});

{
    vm.runInContext(`(async()=>{
        const map=new Map(),handlers=new Map();
        const $=id=>{if(!map.has(id))map.set(id,{value:"",disabled:false,textContent:"",checked:false,style:{}});return map.get(id);};
        const nodes=new Map();
        const elCurrent={querySelector:q=>{const id=q.match(/data-component="([^"]+)"/)[1];
            if(!nodes.has(id)){const input={checked:false,disabled:false};nodes.set(id,{querySelector:()=>input,style:{},disabled:false});}
            return nodes.get(id);}};
        const document={hidden:false,addEventListener(){}};
        const EventRegistry={register:(form,name,fn)=>handlers.set(form+"."+name,fn)};
        let state={strState:"closed",Com_Connected_F:false},stateFn=()=>{},opened=0,download,refreshes=0;
        const api=Function("$","elCurrent","document","EventRegistry","ViewUSBComLink","Com_Baudrate","Com_Init","Com_InitBlock","Com_Close","Com_Link_Command","downloadBinary","recordRefresh", 
            'let strCurrent="Form1",objIni=parseIni(""),objRawSnapshot={},objLiveCaptureForReview=null,nSnapshotGeneration=0,objErrorForm={objData:{}},bSerialAvailable=true,bUSBReadBusy=false,fnRefreshLiveUI=()=>{},fnChoicePortShow=()=>{},fnLiveUSBState=()=>{};'+
            'const usbState=s=>fnLiveUSBState(s),usbClear=()=>{},status=()=>{},fnRefreshSKUReview=()=>{},stopDiagnosticCycle=()=>{},refreshMainDiagnostic=()=>recordRefresh(),lifecycle=()=>{};'+
            'function synchronizeConfiguration(){return ()=>{}} function show(){strCurrent=$("forms").value;if(strCurrent==="ChoicePort")fnChoicePortShow();fnRefreshLiveUI();}'+strLiveUI+
            ';return {objLive,show,getData:()=>objErrorForm.objData};');
        const set=s=>{state={...state,...s};stateFn(state);};
        $("usbBaud").value="38400";$("usbCode").value="42";$("errorTag").value="0";$("liveActiveOnly").checked=true;
        const ret=api($,elCurrent,document,EventRegistry,()=>state,()=>true,
            async opts=>{opened++;stateFn=opts.fnState;set({strState:"open"});return true;},
            async()=>{set({strState:"connected",Com_Connected_F:true,objIdent:objFullUSB.objIdentification});return true;},
            async()=>{set({strState:"closed",Com_Connected_F:false,objIdent:null});return true;},
            createDiagnosticSimulator(objFullUSB),(name,b)=>{download={name,raw:JSON.parse(new TextDecoder().decode(b))};},()=>refreshes++);
        handlers.get("Form1.BtnStartClick")();if(opened||$("forms").value!=="ChoicePort")throw Error("start must first show ChoicePort");
        if(!nodes.get("RB_A2").querySelector().checked||!nodes.get("RB_A4").querySelector().disabled)throw Error("ChoicePort adapter");
        nodes.get("RB_S1").querySelector().checked=false;nodes.get("RB_S3").querySelector().checked=true;
        handlers.get("ChoicePort.Button1Click")();if($("usbBaud").value!=="100000"||$("forms").value!=="Form1")throw Error("ChoicePort speed");
        handlers.get("Form1.BtnStartClick")();if(opened!==1||!$("errorSnapshot").disabled||!$("usbOpen").disabled)throw Error("physical start / exclusivity");
        for(let n=0;n<500&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.objCapture||$("liveSave").disabled||$("liveErrors").disabled||!ret.getData().bActiveOnly)throw Error("present capture");
        $("liveSave").onclick();if(download?.raw.version!==2||!download.name.endsWith(".json"))throw Error("export");
        if($("liveFull").disabled||!$("liveResume").disabled)throw Error("full button initial state");
        $("liveFull").onclick();
        if(!$("liveSave").disabled||!$("liveFull").disabled||$("liveProgress").hidden||ret.getData().bActiveOnly)throw Error("capture UI reservation");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSave").disabled||$("liveResume").disabled||!$("liveProgress").hidden||
            !$("liveErrors").textContent.includes("пассивные")||!ret.getData().bCapturedFull)throw Error("full UI result");
        $("liveSave").onclick();if(download.raw.version!==3||download.raw.DumpEPROM.length!==1024||download.raw.RAMConfig.length!==400)throw Error("full UI export");
        $("liveErrors").onclick();if($("forms").value!=="FormError")throw Error("FormError navigation");
        $("liveResume").onclick();if(!$("liveSave").disabled||ret.getData().bCapturedFull)throw Error("resume reset");
        for(let n=0;n<1000&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.objLive.objCapture?.version!==2||!ret.getData().bActiveOnly)throw Error("active resume");
        handlers.get("Form1.BtnStopClick")();for(let n=0;n<100&&ret.objLive.strState!=="idle";n++)await new Promise(r=>setTimeout(r,2));
        if($("errorSnapshot").disabled||!$("liveSave").disabled||ret.getData().bActiveOnly||!refreshes)throw Error("reset / offline reenabled");
    })()`,objBrowserContext).then(()=>console.log("3.2.0 actual UI full button, progress, full export, FormError, resume and reset passed")).catch(e=>{console.error(e);process.exitCode=1;});
}

// 3.3.0 — legacy dynamic memory map from the source's reset vector.
objBrowserContext.objLegacyUSB=JSON.parse(fs.readFileSync(path.join(__dirname,"../examples/diagnostic-usb-legacy6-demo.json"),"utf8"));
vm.runInContext(`(()=>{
    const raw=objLegacyUSB,ini=parseIni(""),d=loadDiagnosticSnapshot(raw,ini),l=d.objLegacyMap;
    if(!d.bCapturedFull||!d.bLegacyCaptured||d.bActiveOnly||d.Tip_CPU!==21||
        l.Program_Start!==0x2800||l.DumpMOTStart!==0x1900||l.DumpMOTEnd!==0x1c00||
        l.adrEEPROM_ATMEGA!==0x2900||l.adrCheckSumRom!==0x2924||l.SpeedConst!==1234567||
        d.DumpMOT.length!==768||d.DumpMOT[0]!==raw.RAMConfig[0]||d.DumpEPROM.length!==1024||
        d.Adr_PassEr_H!==1||d.Adr_TimeErr_H!==64||d.Adr_CntErr_H!==192||d.bConfigUncertain||
        d.objFirmware.VER_PO!==26||d.objFirmware.V_PO_DZ!==29||d.objFirmware.CheckSumRom!==66051||
        d.objFirmware.CheckSumConst!==263430)throw Error("dynamic map / exact decoding");
    const f=new TForm1(),e=new TFormError(d);f.objData=d;
    let row=e.FormShow()[1];if(!row[0].includes("Активная")||row[1]!=="7"||row[2]!=="---")throw Error("active count");
    d.Tag=1;row=e.FormShow()[1];if(!row[0].includes("бит 9")||!row[0].includes("Пассивная")||
        row[1]!=="9"||row[2]!=="37"||f.ViewError()[1]!==3)throw Error("legacy passive high bit");
    if(!f.ViewMoto_Ident().includes("Program_Start: 2800")||!f.ViewInfo().Label29.includes("26.29"))throw Error("identity display");
    if(d.objIdentification.ADRE_Lot_M!==undefined||d.objMeasurements)throw Error("unread metadata");
    if(snapshotConfigBase(raw)!==0x1900||snapshotSpeedConst(raw)!==1234567||snapshotConfigLogical(raw).length!==768)
        throw Error("configuration UI helpers");
    const altered={...raw,Program_Start:1,Adr_CntErr_H:2,objConfig:{CheckBox39:false}};
    if(loadDiagnosticSnapshot(altered,ini).Adr_CntErr_H!==192)throw Error("external offset override");
    const clone=()=>JSON.parse(JSON.stringify(raw)),reject=r=>{let ok=false;try{loadDiagnosticSnapshot(r,ini);}catch(_){ok=true;}if(!ok)throw Error("invalid legacy accepted");};
    let x=clone();x.ResetVector[6]=0;reject(x);
    x=clone();x.Adress_Ident[4]=1;reject(x);
    x=clone();x.Adress_Ident[35]=2;reject(x);
    x=clone();x.Adress_Ident[36]=7;reject(x);
    x=clone();x.Adress_Ident[13]=0x29;reject(x);
    x=clone();x.Adress_Ident[9]=0;x.Adress_Ident[10]=0;reject(x);
    x=clone();x.Adress_Ident[15]=0xff;x.Adress_Ident[16]=0xfe;reject(x);
    x=clone();x.EEPROMMap[32]=0xff;reject(x);
    x=clone();x.RAMConfig.pop();reject(x);
    x=clone();x.DumpEPROM.pop();reject(x);
    x=clone();x.ROMChecksum[7]=256;reject(x);
    x=clone();x.Adress_Ident[19]=0x28;x.Adress_Ident[20]=0;reject(x);
})()`,objBrowserContext);
console.log("3.3.0 legacy v4 dynamic pointers, CPU/header validation, stored sums, source history offsets and malicious overrides passed");

vm.runInContext(`(async()=>{
    const raw=objLegacyUSB,ini=parseIni(""),cmd=createDiagnosticSimulator(raw),calls=[],progress=[];
    const x=await readFullDiagnosticCapture(new TFormISO(async(n,o,a)=>{
        calls.push([n,o[2]*256+o[3]]);return cmd(n,o,a);
    }),raw.objIdentification,()=>true,(a,b)=>progress.push([a,b]));
    if(x.version!==4||calls.length!==249||calls[0].join(",")!=="111,65528"||calls[1].join(",")!=="111,10240"||
        calls[16].join(",")!=="111,10360"||calls[17].join(",")!=="111,10496"||
        calls[21].join(",")!=="111,10524"||calls[22].join(",")!=="111,10532"||
        calls[23].join(",")!=="111,6400"||calls[118].join(",")!=="111,7160"||
        calls[119].join(",")!=="107,0"||calls[246].join(",")!=="107,1016"||
        calls[247][0]!==109||calls[248][0]!==117||progress[0].join(",")!=="1,0"||
        progress.at(-1).join(",")!=="249,249")throw Error("dynamic request plan");
    for(const key of ["ResetVector","Adress_Ident","EEPROMMap","ROMChecksum","RAMConfig","DumpEPROM","ReadAllError","ReadAddError"])
        if(JSON.stringify(x[key])!==JSON.stringify(raw[key]))throw Error("wire array mismatch "+key);
    const iso=new TFormISO(cmd),d=await acquireDiagnosticSnapshot(iso,raw,ini);
    if(!d.bLegacyCaptured||d.capturedAt!==raw.capturedAt||iso.DumpEPROM.length!==1024)throw Error("offline replay");
    const req=(n,a)=>cmd(n,Uint8Array.of(0,0,a>>8,a&255),new Uint8Array(257));
    if(await req(0x6F,0xFFFE)||await req(0x6F,0x1C00)||await req(0x6F,0x2900+32)||await req(0x6B,1024))
        throw Error("unread bytes exposed");
    if(!await req(0x6F,0x2900+28))throw Error("overlapping tail not replayable");
    // The configuration-only offline path uses actual dynamic address and raw logical length.
    const a=Array.from(await new TFormISO(cmd).RAMMOTLoad(snapshotConfigBase(raw),snapshotConfigBase(raw)+snapshotConfigWire(raw).length));
    if(JSON.stringify(a)!==JSON.stringify(raw.RAMConfig))throw Error("configuration reread");
})()`,objBrowserContext).then(()=>console.log("3.3.0 legacy exact wire plan (249), FFF8 vector, map tail, dynamic config-only replay and offline bounds passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    const raw=objLegacyUSB,cmd=createDiagnosticSimulator(raw);
    async function rejectAt(nExpected,mutate,continueFn=()=>true){
        let n=0,rejected=false;
        try{await readLegacyDiagnosticCapture(new TFormISO(async(c,o,a)=>{
            n++;const ok=await cmd(c,o,a);return mutate(n,a,ok);
        }),raw.objIdentification,()=>continueFn(n));}
        catch(_){rejected=true;}if(!rejected||n!==nExpected)throw Error("unsafe followup read after "+n+" expected "+nExpected);
    }
    await rejectAt(1,(n,a,ok)=>{a[7]=0;a[8]=0;return ok;});
    await rejectAt(3,(n,a,ok)=>{if(n===2)a[4]^=1;return ok;});
    await rejectAt(17,(n,a,ok)=>{if(n===6)a[4]=2;return ok;}); // header[35] CPU mismatch
    await rejectAt(17,(n,a,ok)=>{if(n===6)a[5]=7;return ok;}); // header[36] type mismatch
    await rejectAt(22,(n,a,ok)=>{if(n===22)a[1]^=1;return ok;}); // inconsistent overlap
    await rejectAt(22,(n,a,ok)=>{if(n===22)a[5]=255;return ok;}); // invalid count pointer
    await rejectAt(24,(n,a,ok)=>{if(n===24){for(let i=2;i<=8;i++)delete a[i];}return ok;});
    await rejectAt(4,(n,a,ok)=>ok,n=>n<4);
})()`,objBrowserContext).then(()=>console.log("3.3.0 invalid vector/signature/CPU/type/table, changed overlap, partial RAM and cancellation stop before further requests passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    const raw=objLegacyUSB,cmd=createDiagnosticSimulator(raw),ini=parseIni("");
    let state={strState:"closed",Com_Connected_F:false},calls=[],captures=[],busy=0,gate=null,hold=false,fail=false;
    const link={View:()=>state,Baudrate:()=>true,Open:async()=>{state={strState:"open",Com_Connected_F:false};return true;},
        Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
        Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
        Command:async(n,o,a)=>{if(++busy!==1)throw Error("overlap");calls.push(n);
            try{if(hold&&n===0x6F)await new Promise(r=>gate=r);
                if(fail&&n===0x6F){a[1]=255;return true;}
                return await cmd(n,o,a);}finally{busy--;}}};
    const live=new TLiveDiagnostic(link,()=>{},a=>captures.push(a),10);
    const until=async f=>{for(let n=0;n<1500;n++){if(f())return;await new Promise(r=>setTimeout(r,2));}throw Error("wait timeout");};
    await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
    if(!live.ReadFull()||live.nFullTotal!==0||live.objCapture)throw Error("dynamic start");
    await until(()=>live.bFullFrozen);
    if(live.objCapture.version!==4||!live.T1.Terminated||live.nFullDone!==249||live.nFullTotal!==249)throw Error("legacy freeze");
    const n=calls.length;await new Promise(r=>setTimeout(r,120));if(calls.length!==n)throw Error("freeze");
    live.ResumeActive();await until(()=>live.objCapture?.version===2);
    hold=true;live.ReadFull();await until(()=>gate);const len=captures.length;
    await live.Stop();gate();gate=null;await new Promise(r=>setTimeout(r,120));
    if(live.objCapture||live.bFullBusy||captures.length!==len)throw Error("late legacy reply");
    hold=false;fail=true;await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
    live.ReadFull();await until(()=>live.strState==="idle");if(live.objCapture||!live.strError)throw Error("failure result");
})()`,objBrowserContext).then(()=>console.log("3.3.0 live legacy progress, immutable pause/resume, cancel during vector, fail closed and no stale data passed")).catch(e=>{console.error(e);process.exitCode=1;});

{
    vm.runInContext(`(async()=>{
        const map=new Map(),handlers=new Map();
        const $=id=>{if(!map.has(id))map.set(id,{value:"",disabled:false,textContent:"",checked:false,style:{}});return map.get(id);};
        const nodes=new Map();
        const elCurrent={querySelector:q=>{const id=q.match(/data-component="([^"]+)"/)[1];
            if(!nodes.has(id)){const input={checked:false,disabled:false};nodes.set(id,{querySelector:()=>input,style:{},disabled:false});}
            return nodes.get(id);}};
        const document={hidden:false,addEventListener(){}};
        const EventRegistry={register:(form,name,fn)=>handlers.set(form+"."+name,fn)};
        let state={strState:"closed",Com_Connected_F:false},stateFn=()=>{},opened=0,download,refreshes=0;
        const api=Function("$","elCurrent","document","EventRegistry","ViewUSBComLink","Com_Baudrate","Com_Init","Com_InitBlock","Com_Close","Com_Link_Command","downloadBinary","recordRefresh", 
            'let strCurrent="Form1",objIni=parseIni(""),objRawSnapshot={},objLiveCaptureForReview=null,nSnapshotGeneration=0,objErrorForm={objData:{}},bSerialAvailable=true,bUSBReadBusy=false,fnRefreshLiveUI=()=>{},fnChoicePortShow=()=>{},fnLiveUSBState=()=>{};'+
            'const usbState=s=>fnLiveUSBState(s),usbClear=()=>{},status=()=>{},fnRefreshSKUReview=()=>{},stopDiagnosticCycle=()=>{},refreshMainDiagnostic=()=>recordRefresh(),lifecycle=()=>{};'+
            'function synchronizeConfiguration(){return ()=>{}} function show(){strCurrent=$("forms").value;if(strCurrent==="ChoicePort")fnChoicePortShow();fnRefreshLiveUI();}'+strLiveUI+
            ';return {objLive,show,getData:()=>objErrorForm.objData};');
        const set=s=>{state={...state,...s};stateFn(state);};
        $("usbBaud").value="38400";$("usbCode").value="42";$("errorTag").value="0";$("liveActiveOnly").checked=true;
        const ret=api($,elCurrent,document,EventRegistry,()=>state,()=>true,
            async opts=>{opened++;stateFn=opts.fnState;set({strState:"open"});return true;},
            async()=>{set({strState:"connected",Com_Connected_F:true,objIdent:objLegacyUSB.objIdentification});return true;},
            async()=>{set({strState:"closed",Com_Connected_F:false,objIdent:null});return true;},
            createDiagnosticSimulator(objLegacyUSB),(name,b)=>{download={name,raw:JSON.parse(new TextDecoder().decode(b))};},()=>refreshes++);
        handlers.get("Form1.BtnStartClick")();if(opened||$("forms").value!=="ChoicePort")throw Error("start must first show ChoicePort");
        if(!nodes.get("RB_A2").querySelector().checked||!nodes.get("RB_A4").querySelector().disabled)throw Error("ChoicePort adapter");
        nodes.get("RB_S1").querySelector().checked=false;nodes.get("RB_S3").querySelector().checked=true;
        handlers.get("ChoicePort.Button1Click")();if($("usbBaud").value!=="100000"||$("forms").value!=="Form1")throw Error("ChoicePort speed");
        handlers.get("Form1.BtnStartClick")();if(opened!==1||!$("errorSnapshot").disabled||!$("usbOpen").disabled)throw Error("physical start / exclusivity");
        for(let n=0;n<500&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.objCapture||$("liveSave").disabled||$("liveErrors").disabled||!ret.getData().bActiveOnly)throw Error("present capture");
        $("liveSave").onclick();if(download?.raw.version!==2||!download.name.endsWith(".json"))throw Error("export");
        if($("liveFull").disabled||!$("liveResume").disabled)throw Error("full button initial state");
        $("liveFull").onclick();
        if(!$("liveSave").disabled||!$("liveFull").disabled||$("liveProgress").hidden||ret.getData().bActiveOnly)throw Error("capture UI reservation");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSave").disabled||$("liveResume").disabled||!$("liveProgress").hidden||
            !$("liveErrors").textContent.includes("пассивные")||!ret.getData().bCapturedFull||!ret.getData().bLegacyCaptured||ret.objLive.nFullTotal!==249)throw Error("full UI result");
        $("liveSave").onclick();if(download.raw.version!==4||download.raw.DumpEPROM.length!==1024||download.raw.RAMConfig.length!==768||download.raw.Adress_Ident.length!==128||download.raw.ResetVector.length!==8)throw Error("full UI export");
        $("liveErrors").onclick();if($("forms").value!=="FormError")throw Error("FormError navigation");
        $("liveResume").onclick();if(!$("liveSave").disabled||ret.getData().bCapturedFull)throw Error("resume reset");
        for(let n=0;n<1000&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.objLive.objCapture?.version!==2||!ret.getData().bActiveOnly)throw Error("active resume");
        handlers.get("Form1.BtnStopClick")();for(let n=0;n<100&&ret.objLive.strState!=="idle";n++)await new Promise(r=>setTimeout(r,2));
        if($("errorSnapshot").disabled||!$("liveSave").disabled||ret.getData().bActiveOnly||!refreshes)throw Error("reset / offline reenabled");
    })()`,objBrowserContext).then(()=>console.log("3.3.0 actual legacy UI dynamic progress, v4 export, FormError, resume and reset passed")).catch(e=>{console.error(e);process.exitCode=1;});
}

vm.runInContext(`(()=>{
    const make=()=>({value:"",textContent:"",hidden:false,children:[],open:false,className:"",
        replaceChildren(){this.children=[];},insertRow(){const r=make();this.children.push(r);return r;},
        insertCell(){const c=make();this.children.push(c);return c;},addEventListener(k,f){this[k+"Event"]=f;},
        showModal(){this.open=true;},close(){this.open=false;this.closeEvent?.();}});
    const map=new Map(),$=id=>{if(!map.has(id))map.set(id,make());return map.get(id);};
    const f=Function('$','let objRawSnapshot=null,objLiveCaptureForReview=null,objIni=parseIni(""),fnRefreshSKUReview,fnRefreshProtocol=()=>{};'+strSKUChecksum+strSKUEvents+
        ';return {setSnapshot:s=>{objRawSnapshot=s;fnRefreshSKUReview();},setLive:s=>{objLiveCaptureForReview=s;fnRefreshSKUReview();},report:()=>objSKUReport};')($);
    $("skuSource").value="snapshot";$("skuOpen").onclick();
    f.setLive(objLegacyUSB);
    if(!f.report()||f.report().nBytes!==768||f.report().SpeedConst!==1234567||f.report().bDefaultSpeedConst||
        f.report().objChecksum.strState!=="match"||$("skuDetails").hidden)throw Error("legacy live SKU");
    f.setLive(null);if(f.report()||!$("skuDetails").hidden)throw Error("legacy clear");
    f.setSnapshot(objLegacyUSB);if(f.report().nBytes!==768||f.report().SpeedConst!==1234567)throw Error("legacy offline SKU");
})()`,objBrowserContext);
console.log("3.3.0 actual SKU review uses dynamic legacy SpeedConst, logical RAM, checksum and source reset passed");

// 3.4.0 — explicit read-only ECU identification extension.
for(const [key,file] of [["objFullInfo","diagnostic-usb-full-info-demo.json"],["objLegacyInfo","diagnostic-usb-legacy6-info-demo.json"]])
    objBrowserContext[key]=JSON.parse(fs.readFileSync(path.join(__dirname,"../examples",file),"utf8"));
vm.runInContext(`(()=>{
    const ini=parseIni("");
    const copy=d=>JSON.parse(JSON.stringify(d));
    const reject=d=>{let ok=false;try{loadDiagnosticSnapshot(d,ini);}catch(_){ok=true;}if(!ok)throw Error("invalid IdentityRead accepted");};
    for(const [raw,base] of [[objFullInfo,objFullUSB],[objLegacyInfo,objLegacyUSB]]){
        const d=loadDiagnosticSnapshot(raw,ini),b=loadDiagnosticSnapshot(base,ini);
        const f=new TForm1();f.objData=d;const l=f.ViewInfo();
        if(!d.bExtendedIdentity||d.Runaway!==12345.6||d.Work_Time!==100||d.Decimal_Number!=="ABS123456789012"||
            d.ECUID_Data.length!==16||d.capturedAt!==raw.capturedAt||d.identityCapturedAt!==raw.IdentityRead.capturedAt||
            l.Label34!=="12345.6"||l.Label93!=="100.0"||!l.Label627.includes(d.Decimal_Number)||
            !f.ViewIdentityStatus().includes("12345.6 км")||
            JSON.stringify(d.DumpMOT)!==JSON.stringify(b.DumpMOT)||JSON.stringify(d.Active_Errors_Array)!==JSON.stringify(b.Active_Errors_Array))
            throw Error("decoded identity / base preservation");
        if(raw.version===3&&(l.Label29!=="33.11.22"||l.Label569!=="12345678  9ABCDEF0"))throw Error("fixed firmware");
        if(raw.version===4&&(l.Label29!=="26.29.6.11"||l.Label569!=="66051  01020304  12345678"||d.objFirmware.CheckSumConst!==263430))throw Error("legacy firmware");
        f.objData=b;if(f.ViewIdentityStatus()||b.bExtendedIdentity||b.Runaway!==undefined)throw Error("old snapshot reset");
        for(const modify of [x=>delete x.IdentityRead.Test_VAR7,x=>x.IdentityRead.CRC32_MC3.pop(),x=>x.IdentityRead.RunawayLoad[1]=256,
            x=>x.IdentityRead.addr=8,x=>x.IdentityRead.version=2,x=>x.IdentityRead.startedAt="1999-01-01",
            x=>x.IdentityRead.capturedAt="2000-01-01",x=>x.IdentityRead=null]){const x=copy(raw);modify(x);reject(x);}
    }
    for(const [n,a] of [[49,0],[49,0x1900],[111,0x240],[85,4],[103,0x18ff]]){const x=copy(objLegacyInfo);x.Adress_Ident[n]=a>>8;x.Adress_Ident[n+1]=a&255;reject(x);}
    reject({...objFullInfo,version:2,capture:"active"});
    reject({...objFullInfo,version:1});
})()`,objBrowserContext);
console.log("3.4.0 extended v3/v4 decoding, source labels, stored CRC, preserved base data, strict raw validation and reset passed");

vm.runInContext(`(async()=>{
    for(const [raw,total,extra] of [[objFullInfo,185,[8,4,5,26,7]],[objLegacyInfo,255,[0x240,0x280,0x288,0x310,0x340,0x350]]]){
        const cmd=createDiagnosticSimulator(raw),calls=[],progress=[];
        const iso=new TFormISO(async(n,o,a)=>{calls.push([n,o[2]*256+o[3]]);return cmd(n,o,a);});
        const x=await readExtendedFullDiagnosticCapture(iso,raw.objIdentification,()=>true,(a,b)=>progress.push([a,b]));
        if(calls.length!==total||JSON.stringify(calls.slice(-extra.length))!==JSON.stringify(extra.map(a=>[0x6f,a]))||
            progress.at(-1).join(",")!==total+","+total)throw Error("extended wire plan");
        for(const k of Object.keys(raw.IdentityRead).filter(k=>Array.isArray(raw.IdentityRead[k])))
            if(JSON.stringify(raw.IdentityRead[k])!==JSON.stringify(x.IdentityRead[k]))throw Error("raw identity "+k);
        if(Date.parse(x.IdentityRead.startedAt)<Date.parse(x.capturedAt)||Date.parse(x.IdentityRead.capturedAt)<Date.parse(x.IdentityRead.startedAt))throw Error("timestamps");
        const d=await acquireDiagnosticSnapshot(new TFormISO(cmd),raw,parseIni(""));
        if(!d.bExtendedIdentity||d.identityCapturedAt!==raw.IdentityRead.capturedAt||d.capturedAt!==raw.capturedAt||d.Runaway!==12345.6)throw Error("extended replay");
        const a=raw.version===3?6:0x0241;
        if(await cmd(0x6f,Uint8Array.of(0,0,a>>8,a&255),new Uint8Array(257)))throw Error("unread register");
        calls.length=0;const b=await readFullDiagnosticCapture(iso,raw.objIdentification);
        if(calls.length!==total-extra.length||b.IdentityRead!==undefined)throw Error("ordinary read changed");
    }
})()`,objBrowserContext).then(()=>console.log("3.4.0 exact fixed 185 / legacy 255 requests, isolated extra RAM registers, timestamps and ordinary full replay passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    for(const raw of [objFullInfo,objLegacyInfo]){
        const cmd=createDiagnosticSimulator(raw);
        for(const bCancel of [false,true]){
            let n=0,reject=false;
            const iso=new TFormISO(async(c,o,a)=>{n++;if(n===2&&!bCancel){a[1]=1;return true;}return cmd(c,o,a);});
            try{await readECUIdentityCapture(iso,{...raw,capturedAt:new Date().toISOString()},()=>!bCancel||n<2);}catch(_){reject=true;}
            if(!reject||n!==2)throw Error("identity partial/cancel accepted");
        }
    }
    let n=0,fail=false;
    try{await acquireDiagnosticSnapshot(new TFormISO(async()=>{n++;return false;}),{...objFullInfo,IdentityRead:null},parseIni(""));}catch(_){fail=true;}
    if(!fail||n)throw Error("invalid extension issued replay read");
    fail=false;
    try{await readECUIdentityCapture(new TFormISO(async()=>{n++;return false;}),objLegacyUSB);}catch(_){fail=true;}
    if(!fail||n)throw Error("invalid legacy pointers issued RAM read");
})()`,objBrowserContext).then(()=>console.log("3.4.0 partial identity response, cancellation and invalid legacy pointer guard passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    for(const [raw,total,base] of [[objFullInfo,185,180],[objLegacyInfo,255,249]]){
        const cmd=createDiagnosticSimulator(raw),ini=parseIni("");
        let state={strState:"closed",Com_Connected_F:false},captures=[],n=0,gate=null,hold=false,fail=false;
        const addresses=new Set(ECUIdentityReadPlan(raw).map(r=>r.nAddress));
        const link={View:()=>state,Baudrate:()=>true,Open:async()=>{state={strState:"open",Com_Connected_F:false};return true;},
            Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
            Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
            Command:async(c,o,a)=>{n++;if(c===0x6f&&addresses.has(o[2]*256+o[3])){
                if(hold)await new Promise(r=>gate=r);if(fail){a[1]=1;return true;}}return cmd(c,o,a);}};
        const live=new TLiveDiagnostic(link,()=>{},a=>captures.push(a),10);
        const until=async f=>{for(let i=0;i<1500;i++){if(f())return;await new Promise(r=>setTimeout(r,2));}throw Error("wait timeout");};
        try{
            await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            if(!live.ReadFull(true)||live.objCapture||!live.bFullIdentity)throw Error("reservation");
            await until(()=>live.bFullFrozen);
            if(!live.objCapture?.IdentityRead||live.nFullTotal!==total||live.nFullDone!==total||!live.T1.Terminated)throw Error("extended freeze");
            const prev=n;await new Promise(r=>setTimeout(r,120));if(n!==prev)throw Error("polling while frozen");
            if(!live.ReadFull())throw Error("normal full restart");await until(()=>live.bFullFrozen);
            if(live.objCapture.IdentityRead||live.nFullTotal!==base||live.bFullIdentity)throw Error("normal capture stale");
            if(!live.ResumeActive())throw Error("resume");await until(()=>live.objCapture?.version===2);
            hold=true;live.ReadFull(true);await until(()=>gate);const len=captures.length;
            await live.Stop();gate();gate=null;await new Promise(r=>setTimeout(r,120));
            if(live.objCapture||live.bFullBusy||live.bFullIdentity||captures.length!==len)throw Error("late identity result");
            hold=false;fail=true;await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            live.ReadFull(true);await until(()=>live.strState==="idle");
            if(live.objCapture||!live.strError)throw Error("failed identity result");
        }finally{if(gate)gate();await live.Stop();}
    }
})()`,objBrowserContext).then(()=>console.log("3.4.0 live full/extended freeze, resume, late cancellation, failed identity and reset passed")).catch(e=>{console.error(e);process.exitCode=1;});

{
    vm.runInContext(`(async()=>{
        const map=new Map(),handlers=new Map();
        const $=id=>{if(!map.has(id))map.set(id,{value:"",disabled:false,textContent:"",checked:false,style:{}});return map.get(id);};
        const nodes=new Map();
        const elCurrent={querySelector:q=>{const id=q.match(/data-component="([^"]+)"/)[1];
            if(!nodes.has(id)){const input={checked:false,disabled:false};nodes.set(id,{querySelector:()=>input,style:{},disabled:false});}
            return nodes.get(id);}};
        const document={hidden:false,addEventListener(){}};
        const EventRegistry={register:(form,name,fn)=>handlers.set(form+"."+name,fn)};
        let state={strState:"closed",Com_Connected_F:false},stateFn=()=>{},opened=0,download,refreshes=0;
        const api=Function("$","elCurrent","document","EventRegistry","ViewUSBComLink","Com_Baudrate","Com_Init","Com_InitBlock","Com_Close","Com_Link_Command","downloadBinary","recordRefresh", 
            'let strCurrent="Form1",objIni=parseIni(""),objRawSnapshot={},objLiveCaptureForReview=null,nSnapshotGeneration=0,objErrorForm={objData:{}},bSerialAvailable=true,bUSBReadBusy=false,fnRefreshLiveUI=()=>{},fnChoicePortShow=()=>{},fnLiveUSBState=()=>{};'+
            'const usbState=s=>fnLiveUSBState(s),usbClear=()=>{},status=()=>{},fnRefreshSKUReview=()=>{},stopDiagnosticCycle=()=>{},refreshMainDiagnostic=()=>recordRefresh(),lifecycle=()=>{};'+
            'function synchronizeConfiguration(){return ()=>{}} function show(){strCurrent=$("forms").value;if(strCurrent==="ChoicePort")fnChoicePortShow();fnRefreshLiveUI();}'+strLiveUI+
            ';return {objLive,show,getData:()=>objErrorForm.objData};');
        const set=s=>{state={...state,...s};stateFn(state);};
        $("usbBaud").value="38400";$("usbCode").value="42";$("errorTag").value="0";$("liveActiveOnly").checked=true;
        const ret=api($,elCurrent,document,EventRegistry,()=>state,()=>true,
            async opts=>{opened++;stateFn=opts.fnState;set({strState:"open"});return true;},
            async()=>{set({strState:"connected",Com_Connected_F:true,objIdent:objLegacyInfo.objIdentification});return true;},
            async()=>{set({strState:"closed",Com_Connected_F:false,objIdent:null});return true;},
            createDiagnosticSimulator(objLegacyInfo),(name,b)=>{download={name,raw:JSON.parse(new TextDecoder().decode(b))};},()=>refreshes++);
        handlers.get("Form1.BtnStartClick")();if(opened||$("forms").value!=="ChoicePort")throw Error("start must first show ChoicePort");
        if(!nodes.get("RB_A2").querySelector().checked||!nodes.get("RB_A4").querySelector().disabled)throw Error("ChoicePort adapter");
        nodes.get("RB_S1").querySelector().checked=false;nodes.get("RB_S3").querySelector().checked=true;
        handlers.get("ChoicePort.Button1Click")();if($("usbBaud").value!=="100000"||$("forms").value!=="Form1")throw Error("ChoicePort speed");
        handlers.get("Form1.BtnStartClick")();if(opened!==1||!$("errorSnapshot").disabled||!$("usbOpen").disabled)throw Error("physical start / exclusivity");
        for(let n=0;n<500&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.objCapture||$("liveSave").disabled||$("liveErrors").disabled||!ret.getData().bActiveOnly)throw Error("present capture");
        $("liveSave").onclick();if(download?.raw.version!==2||!download.name.endsWith(".json"))throw Error("export");
        if($("liveFullIdentity").disabled||$("liveFull").disabled||!$("liveResume").disabled)throw Error("full button initial state");
        $("liveFullIdentity").onclick();
        if(!$("liveSave").disabled||!$("liveFullIdentity").disabled||!$("liveFull").disabled||$("liveProgress").hidden||ret.getData().bActiveOnly)throw Error("capture UI reservation");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSave").disabled||$("liveResume").disabled||!$("liveProgress").hidden||
            !$("liveErrors").textContent.includes("пассивные")||!ret.getData().bCapturedFull||!ret.getData().bLegacyCaptured||ret.objLive.nFullTotal!==255||!ret.getData().bExtendedIdentity)throw Error("full UI result");
        $("liveSave").onclick();if(download.raw.version!==4||!download.raw.IdentityRead||download.raw.DumpEPROM.length!==1024||download.raw.RAMConfig.length!==768||download.raw.Adress_Ident.length!==128||download.raw.ResetVector.length!==8)throw Error("full UI export");
        $("liveErrors").onclick();if($("forms").value!=="FormError")throw Error("FormError navigation");
        $("liveResume").onclick();if(!$("liveSave").disabled||(ret.getData().bCapturedFull||ret.getData().bExtendedIdentity))throw Error("resume reset");
        for(let n=0;n<1000&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.objLive.objCapture?.version!==2||!ret.getData().bActiveOnly)throw Error("active resume");
        handlers.get("Form1.BtnStopClick")();for(let n=0;n<100&&ret.objLive.strState!=="idle";n++)await new Promise(r=>setTimeout(r,2));
        if($("errorSnapshot").disabled||!$("liveSave").disabled||ret.getData().bActiveOnly||!refreshes)throw Error("reset / offline reenabled");
    })()`,objBrowserContext).then(()=>console.log("3.4.0 actual extended UI button, progress, v4 IdentityRead JSON export, resume and reset passed")).catch(e=>{console.error(e);process.exitCode=1;});
}

// 3.5.0 — passive AGS/EBS and lamp sample on a paused full capture.
for(const [key,file] of [["objFullMeasurements","diagnostic-usb-full-measurements-demo.json"],["objLegacyMeasurements","diagnostic-usb-legacy6-measurements-demo.json"]])
    objBrowserContext[key]=JSON.parse(fs.readFileSync(path.join(__dirname,"../examples",file),"utf8"));

vm.runInContext(`(()=>{
    const ini=parseIni(""),copy=d=>JSON.parse(JSON.stringify(d));
    const reject=d=>{let ok=false;try{loadDiagnosticSnapshot(d,ini);}catch(_){ok=true;}if(!ok)throw Error("invalid MeasurementRead accepted");};
    for(const raw of [objFullMeasurements,objLegacyMeasurements]){
        const d=loadDiagnosticSnapshot(raw,ini),f=new TForm1();f.objData=d;
        const m=d.objMeasurements,a=f.AGSOsc(),t=f.TrailerOsc(),l=f.LampOsc();
        if(!d.bCapturedMeasurements||!d.bExtendedIdentity||d.measurementCapturedAt!==raw.MeasurementRead.capturedAt||
            d.identityCapturedAt!==raw.IdentityRead.capturedAt||d.capturedAt!==raw.capturedAt||
            m.Omega_X!==143||m.Omega_Y!==-286||m.Accel_Y!==-2048||m.Trailer_Speed!==0x3080||
            m.EBS21_Status1!==33||m.BrakeDemand!==70||m.TrailerPress!==90||
            m.Trailer_Press!==140||m.CAN_TCO1_Status!==undefined||d.objSensOsc!==undefined||
            a.Edit35.Text!=="1.00"||a.Edit81.Text!=="-2.00"||a.Edit84.Text!=="-1.00"||a.Edit87.Text!=="14"||
            l.LampABS.LampState!=="on"||l.LampASR.LampState!=="off"||l.LampVDC.LampState!=="on"||
            !f.ViewMeasurementStatus().includes(raw.MeasurementRead.capturedAt))throw Error("measurement source decoding");
        // Trailer panel must obey captured CheckBox84, never local edits.
        if(t.GroupBox94.Visible!==Boolean(d.objConfig.CheckBox84))throw Error("CAN trailer visibility");
        if(t.GroupBox94.Visible&&(t.Edit187.Text!=="48.5"||t.Edit137.Text!=="12345"||t.Edit179.Text!=="1.0"||t.Edit205.Text!=="7.0"||
            t.Label356.Color!=="clred"||t.Edit422.Text!=="33"))throw Error("trailer fields");
        const b=copy(raw);delete b.MeasurementRead;
        f.objData=loadDiagnosticSnapshot(b,ini);if(f.AGSOsc().Edit35.Text||f.LampOsc().LampABS.LampState!=="unknown"||
            f.objData.bCapturedMeasurements||!f.objData.bExtendedIdentity||f.ViewMeasurementStatus())throw Error("old format reset");
        // Explicitly reproduce captured CAN-disabled configuration without inventing data.
        const off=copy(raw);off.RAMConfig[(raw.version===3?1:0)+36]&=~64;
        f.objData=loadDiagnosticSnapshot(off,ini);
        if(f.TrailerOsc().GroupBox94.Visible||f.TrailerOsc().Edit187.Text||f.AGSOsc().Edit35.Text!=="1.00")throw Error("CAN-disabled snapshot");
        for(const mutate of [x=>delete x.MeasurementRead.ReadAGS_1,x=>x.MeasurementRead.AdrLamp.pop(),x=>x.MeasurementRead.AdrStop[2]=-1,
            x=>x.MeasurementRead.address=32,x=>x.MeasurementRead.version=3,x=>x.MeasurementRead.startedAt="2000-01-01T00:00:11Z",
            x=>x.MeasurementRead.capturedAt="2000-01-01T00:00:12Z",x=>x.MeasurementRead=null]){
            const z=copy(raw);mutate(z);reject(z);
        }
        const standalone=copy(raw);delete standalone.IdentityRead;
        if(!loadDiagnosticSnapshot(standalone,ini).bCapturedMeasurements)throw Error("identity not optional");
    }
    for(const [offset,addr] of [[73,0],[73,0x18f8],[91,0x400],[93,0],[103,0x18f0],[51,0x240],[43,0x0448]]){
        const x=copy(objLegacyMeasurements);x.Adress_Ident[offset]=addr>>8;x.Adress_Ident[offset+1]=addr&255;reject(x);
    }
    reject({...objFullMeasurements,version:2,capture:"active"});
    reject({...objFullMeasurements,version:1});
})()`,objBrowserContext);
console.log("3.5.0 AGS/EBS/lamp source data, original fields, timestamps, CAN-disabled gating, strict extension and legacy address bounds passed");

vm.runInContext(`(async()=>{
    for(const [raw,addresses,total] of [[objFullMeasurements,[32,33,34,21,22,27,2,1],193],
        [objLegacyMeasurements,[0x400,0x408,0x420,0x448,0x450,0x318,0x480,0x490],263]]){
        const calls=[],progress=[],cmd=createDiagnosticSimulator(raw),ini=parseIni("");
        const iso=new TFormISO(async(n,o,a)=>{calls.push([n,o[2]*256+o[3]]);return cmd(n,o,a);});
        const b={...raw};delete b.MeasurementRead;
        const x=await readECUMeasurementCapture(iso,b,()=>true,(a,z)=>progress.push([a,z]));
        if(JSON.stringify(calls)!==JSON.stringify(addresses.map(a=>[0x6f,a]))||progress.at(-1).join(",")!=="8,8"||
            x.capturedAt!==b.capturedAt||x.IdentityRead!==b.IdentityRead)throw Error("independent sample request plan");
        for(const k of Object.keys(raw.MeasurementRead).filter(k=>Array.isArray(raw.MeasurementRead[k])))
            if(JSON.stringify(x.MeasurementRead[k])!==JSON.stringify(raw.MeasurementRead[k]))throw Error("measurement raw "+k);
        calls.length=0;
        const d=await acquireDiagnosticSnapshot(iso,raw,ini);
        if(calls.length!==total||d.measurementCapturedAt!==raw.MeasurementRead.capturedAt||
            d.identityCapturedAt!==raw.IdentityRead.capturedAt||d.capturedAt!==raw.capturedAt||
            JSON.stringify(d.objMeasurements)!==JSON.stringify(decodeMeasurements(raw.MeasurementRead,raw.Tip_Block)))throw Error("simulator round trip");
        let page=4;
        const session=createDiagnosticSession(raw,()=>ini,()=>{},()=>{},()=>page);
        const sample=await session.T1.fnCycle();
        if(sample?.objMeasurements?.Omega_X!==143||sample.measurementCapturedAt!==raw.MeasurementRead.capturedAt)throw Error("measurement page replay");
        page=7;if(await session.T1.fnCycle()!==null)throw Error("unread ConfigOsc page");
        const unused=raw.version===3?31:0x0401;
        if(await cmd(0x6f,Uint8Array.of(0,0,unused>>8,unused&255),new Uint8Array(257)))throw Error("unread RAM exposed");
        calls.length=0;const y=await readExtendedFullDiagnosticCapture(iso,raw.objIdentification);
        if(calls.length!==total-8||y.MeasurementRead!==undefined)throw Error("original full+identity changed");
    }
})()`,objBrowserContext).then(()=>console.log("3.5.0 exact eight distinct read-only RAM requests, no EEPROM reread, extended simulator replay and original full isolation passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    for(const raw of [objFullMeasurements,objLegacyMeasurements]){
        const cmd=createDiagnosticSimulator(raw);
        for(const cancel of [false,true]){
            let n=0,ok=false;
            const iso=new TFormISO(async(c,o,a)=>{n++;if(n===4&&!cancel){a[1]=1;return true;}return cmd(c,o,a);});
            try{await readECUMeasurementCapture(iso,raw,()=>!cancel||n<4);}catch(_){ok=true;}
            if(!ok||n!==4)throw Error("partial sample or cancel accepted");
        }
    }
    let n=0,ok=false;
    try{await readECUMeasurementCapture(new TFormISO(async()=>{n++;return false;}),objLegacyInfo);}catch(_){ok=true;}
    if(!ok||n)throw Error("invalid legacy measurement pointers resulted in request");
    ok=false;
    try{await acquireDiagnosticSnapshot(new TFormISO(async()=>{n++;return false;}),{...objFullMeasurements,MeasurementRead:null},parseIni(""));}catch(_){ok=true;}
    if(!ok||n)throw Error("bad offline sample resulted in request");
})()`,objBrowserContext).then(()=>console.log("3.5.0 partial sample, cancel and malformed legacy/import guard before dependent reads passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    for(const raw of [objFullMeasurements,objLegacyMeasurements]){
        const cmd=createDiagnosticSimulator(raw),ini=parseIni("");
        let state={strState:"closed",Com_Connected_F:false},captures=[],calls=[],gate=null,hold=false,fail=false,changed=false,nBusy=0;
        const addresses=new Set(ECUMeasurementReadPlan(raw).map(r=>r.nAddress));
        const first=ECUMeasurementReadPlan(raw)[0].nAddress;
        const link={View:()=>state,Baudrate:()=>true,Open:async()=>{state={strState:"open",Com_Connected_F:false};return true;},
            Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
            Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
            Command:async(c,o,a)=>{
                if(++nBusy!==1)throw Error("overlapped transport");const adr=o[2]*256+o[3];calls.push([c,adr]);
                try{if(c===0x6f&&addresses.has(adr)){if(hold)await new Promise(r=>gate=r);if(fail){a[1]=1;return true;}}
                    const ok=await cmd(c,o,a);if(changed&&c===0x6f&&adr===first)a[2]=144;return ok;
                }finally{nBusy--;}
            }};
        const live=new TLiveDiagnostic(link,()=>{},a=>captures.push(a),10);
        const until=async f=>{for(let i=0;i<1500;i++){if(f())return;await new Promise(r=>setTimeout(r,2));}throw Error("wait timeout");};
        try{
            await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            if(live.ReadMeasurements())throw Error("sample without full");
            if(!live.ReadFull(true))throw Error("full start");await until(()=>live.bFullFrozen);
            const b=live.objCapture;calls=[];
            if(!live.ReadMeasurements()||live.objCapture||!live.ViewState().bMeasurementBusy||live.ReadMeasurements()||
                live.ReadFull()||live.ResumeActive())throw Error("sample reservation");
            await until(()=>live.bFullFrozen);
            if(!live.objCapture.MeasurementRead||live.nFullTotal!==8||live.nFullDone!==8||calls.length!==8||
                live.objCapture.capturedAt!==b.capturedAt||live.objCapture.IdentityRead!==b.IdentityRead||!live.T1.Terminated)
                throw Error("frozen sample result");
            const prev=live.objCapture;await new Promise(r=>setTimeout(r,120));if(calls.length!==8)throw Error("unexpected polling");
            changed=true;calls=[];if(!live.ReadMeasurements())throw Error("repeat");await until(()=>live.bFullFrozen);
            if(live.objCapture.MeasurementRead.ReadAGS_0[1]!==144||prev.MeasurementRead.ReadAGS_0[1]!==143||calls.length!==8)
                throw Error("fresh independent measurement");
            if(!live.ResumeActive())throw Error("resume");await until(()=>live.objCapture?.version===2);
            if(live.ReadMeasurements()||live.objCapture.MeasurementRead)throw Error("resume stale");
            live.ReadFull();await until(()=>live.bFullFrozen);hold=true;live.ReadMeasurements();await until(()=>gate);
            const len=captures.length;await live.Stop();gate();gate=null;await new Promise(r=>setTimeout(r,120));
            if(live.objCapture||live.objMeasurementBase||live.bFullBusy||captures.length!==len)throw Error("late sample");
            hold=false;fail=true;await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            live.ReadFull();await until(()=>live.bFullFrozen);live.ReadMeasurements();await until(()=>live.strState==="idle");
            if(live.objCapture||live.objMeasurementBase||!live.strError)throw Error("failed sample published");
        }finally{if(gate)gate();await live.Stop();}
    }
})()`,objBrowserContext).then(()=>console.log("3.5.0 live frozen-base sampling, repeat with fresh readings, pause/resume, exclusive transport and late/failure resets passed")).catch(e=>{console.error(e);process.exitCode=1;});

{
    vm.runInContext(`(async()=>{
        const map=new Map(),handlers=new Map();
        const $=id=>{if(!map.has(id))map.set(id,{value:"",disabled:false,textContent:"",checked:false,style:{}});return map.get(id);};
        const nodes=new Map();
        const elCurrent={querySelector:q=>{const id=q.match(/data-component="([^"]+)"/)[1];
            if(!nodes.has(id)){const input={checked:false,disabled:false};nodes.set(id,{querySelector:()=>input,style:{},disabled:false});}
            return nodes.get(id);}};
        const document={hidden:false,addEventListener(){}};
        const EventRegistry={register:(form,name,fn)=>handlers.set(form+"."+name,fn)};
        let state={strState:"closed",Com_Connected_F:false},stateFn=()=>{},opened=0,download,refreshes=0;
        const api=Function("$","elCurrent","document","EventRegistry","ViewUSBComLink","Com_Baudrate","Com_Init","Com_InitBlock","Com_Close","Com_Link_Command","downloadBinary","recordRefresh", 
            'let strCurrent="Form1",objIni=parseIni(""),objRawSnapshot={},objLiveCaptureForReview=null,nSnapshotGeneration=0,objErrorForm={objData:{}},bSerialAvailable=true,bUSBReadBusy=false,fnRefreshLiveUI=()=>{},fnChoicePortShow=()=>{},fnLiveUSBState=()=>{};'+
            'const usbState=s=>fnLiveUSBState(s),usbClear=()=>{},status=()=>{},fnRefreshSKUReview=()=>{},stopDiagnosticCycle=()=>{},refreshMainDiagnostic=()=>recordRefresh(),lifecycle=()=>{};'+
            'function synchronizeConfiguration(){return ()=>{}} function show(){strCurrent=$("forms").value;if(strCurrent==="ChoicePort")fnChoicePortShow();fnRefreshLiveUI();}'+strLiveUI+
            ';return {objLive,show,getData:()=>objErrorForm.objData};');
        const set=s=>{state={...state,...s};stateFn(state);};
        $("usbBaud").value="38400";$("usbCode").value="42";$("errorTag").value="0";$("liveActiveOnly").checked=true;
        const ret=api($,elCurrent,document,EventRegistry,()=>state,()=>true,
            async opts=>{opened++;stateFn=opts.fnState;set({strState:"open"});return true;},
            async()=>{set({strState:"connected",Com_Connected_F:true,objIdent:objLegacyMeasurements.objIdentification});return true;},
            async()=>{set({strState:"closed",Com_Connected_F:false,objIdent:null});return true;},
            createDiagnosticSimulator(objLegacyMeasurements),(name,b)=>{download={name,raw:JSON.parse(new TextDecoder().decode(b))};},()=>refreshes++);
        handlers.get("Form1.BtnStartClick")();if(opened||$("forms").value!=="ChoicePort")throw Error("start must first show ChoicePort");
        if(!nodes.get("RB_A2").querySelector().checked||!nodes.get("RB_A4").querySelector().disabled)throw Error("ChoicePort adapter");
        nodes.get("RB_S1").querySelector().checked=false;nodes.get("RB_S3").querySelector().checked=true;
        handlers.get("ChoicePort.Button1Click")();if($("usbBaud").value!=="100000"||$("forms").value!=="Form1")throw Error("ChoicePort speed");
        handlers.get("Form1.BtnStartClick")();if(opened!==1||!$("errorSnapshot").disabled||!$("usbOpen").disabled)throw Error("physical start / exclusivity");
        for(let n=0;n<500&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.objCapture||$("liveSave").disabled||$("liveErrors").disabled||!ret.getData().bActiveOnly)throw Error("present capture");
        $("liveSave").onclick();if(download?.raw.version!==2||!download.name.endsWith(".json"))throw Error("export");
        if($("liveFullIdentity").disabled||$("liveFull").disabled||!$("liveResume").disabled||!$("liveMeasurements").disabled)throw Error("full button initial state");
        $("liveFullIdentity").onclick();
        if(!$("liveSave").disabled||!$("liveFullIdentity").disabled||!$("liveFull").disabled||$("liveProgress").hidden||ret.getData().bActiveOnly)throw Error("capture UI reservation");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSave").disabled||$("liveResume").disabled||!$("liveProgress").hidden||
            !$("liveErrors").textContent.includes("пассивные")||!ret.getData().bCapturedFull||!ret.getData().bLegacyCaptured||ret.objLive.nFullTotal!==255||!ret.getData().bExtendedIdentity)throw Error("full UI result");
        $("liveSave").onclick();if(download.raw.version!==4||!download.raw.IdentityRead||download.raw.DumpEPROM.length!==1024||download.raw.RAMConfig.length!==768||download.raw.Adress_Ident.length!==128||download.raw.ResetVector.length!==8)throw Error("full UI export");
        if($("liveMeasurements").disabled||ret.getData().bCapturedMeasurements)throw Error("measurement button after full capture");
        const base=ret.objLive.objCapture;
        $("liveMeasurements").onclick();
        if(!$("liveMeasurements").disabled||!$("liveSave").disabled||!$("liveFull").disabled||!$("liveResume").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==8||ret.objLive.objCapture||ret.getData().bCapturedFull)throw Error("sample pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveMeasurements").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==8||!ret.getData().bCapturedMeasurements||!ret.getData().bExtendedIdentity||
            ret.objLive.objCapture.capturedAt!==base.capturedAt||ret.objLive.objCapture.IdentityRead!==base.IdentityRead)throw Error("sample UI result");
        $("liveSave").onclick();
        if(!download.raw.MeasurementRead||!download.raw.IdentityRead||download.raw.version!==4||
            !download.name.includes(download.raw.MeasurementRead.capturedAt.replace(/[:.]/g,"-")))throw Error("sample JSON export");
        $("liveErrors").onclick();if($("forms").value!=="FormError")throw Error("FormError navigation");
        $("liveResume").onclick();if(!$("liveSave").disabled||(ret.getData().bCapturedFull||ret.getData().bExtendedIdentity||ret.getData().bCapturedMeasurements)||!$("liveMeasurements").disabled)throw Error("resume reset");
        for(let n=0;n<1000&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.objLive.objCapture?.version!==2||!ret.getData().bActiveOnly)throw Error("active resume");
        handlers.get("Form1.BtnStopClick")();for(let n=0;n<100&&ret.objLive.strState!=="idle";n++)await new Promise(r=>setTimeout(r,2));
        if($("errorSnapshot").disabled||!$("liveSave").disabled||ret.getData().bActiveOnly||!refreshes)throw Error("reset / offline reenabled");
    })()`,objBrowserContext).then(()=>console.log("3.5.0 actual UI measurement button, progress reservation, extended JSON export, resume and clearing passed")).catch(e=>{console.error(e);process.exitCode=1;});
}

// 3.6.0 — independent passive CAN / TCO / Body Controller RAM sample.
for(const [key,file] of [["objFullCAN","diagnostic-usb-full-can-demo.json"],["objLegacyCAN","diagnostic-usb-legacy6-can-demo.json"]])
    objBrowserContext[key]=JSON.parse(fs.readFileSync(path.join(__dirname,"../examples",file),"utf8"));
vm.runInContext(`(()=>{
    const ini=parseIni(""),copy=d=>JSON.parse(JSON.stringify(d));
    const reject=d=>{let ok=false;try{loadDiagnosticSnapshot(d,ini);}catch(_){ok=true;}if(!ok)throw Error("invalid CANRead accepted");};
    for(const raw of [objFullCAN,objLegacyCAN]){
        const f=new TForm1(),d=loadDiagnosticSnapshot(raw,ini);f.objData=d;
        const a=f.CANfindOsc(),c=f.CANVAROsc(),t=f.CAN_TCO_Osc(),v=f.VDCTestVAROsc(),m=d.objMeasurements;
        if(!d.bCapturedCAN||!d.bCapturedMeasurements||!d.bExtendedIdentity||d.canCapturedAt!==raw.CANRead.capturedAt||
            d.capturedAt!==raw.capturedAt||d.identityCapturedAt!==raw.IdentityRead.capturedAt||
            d.measurementCapturedAt!==raw.MeasurementRead.capturedAt||!f.ViewMeasurementStatus().includes(raw.CANRead.capturedAt)||
            !f.ViewMeasurementStatus().includes(raw.MeasurementRead.capturedAt)||m.Omega_X!==143||
            f.LampOsc().LampABS.LampState!=="on"||m.CAN_HDRH_Distance!==2469000||m.CAN_Gear_State!==16||
            m.FrontAxle_Load!==500||m.CAN_Flags7!==20||m.DSC_Flags5!==0||m.TCO_Gear_Koef!==undefined||m.Test_VAR7!==undefined)
            throw Error("combined source data");
        for(const [k,value] of Object.entries({Edit166:"255",Edit167:"144",Edit148:"72",Edit149:"85",Edit150:"75",
            Edit151:"850",Edit156:"8.0",Edit157:"10.0",Edit152:"53.5",Edit158:"1000.0",Edit159:"12345.00",
            Edit160:"25.0",Edit173:"18",Edit203:"800",Edit305:"149",Edit306:"98",Edit307:"165",Edit308:"90",Edit309:"110",
            Edit310:"76",Edit311:"1200",Edit312:"25.2",Edit313:"64"}))
            if((a[k]??c[k]??t[k]).Text!==value)throw Error("source CAN field "+k);
        if(a.Label412.Caption!=="Tout"||!a.Label412.Visible||a.Label411.Visible||
            t.Label393.Caption!=="Yes"||t.Label393.Color!=="clred"||t.Label394.Caption!=="Motion"||
            !t.CheckBox185.Checked||!t.CheckBox197.Checked||t.CheckBox186.Checked||
            v.Edit287.Text!=="2"||v.Label606.Caption!=="Двери закрыты"||v.Edit371.Text!=="16")throw Error("source indicators");
        const old=copy(raw);delete old.CANRead;f.objData=loadDiagnosticSnapshot(old,ini);
        if(f.CANVAROsc().Edit148.Text||f.CAN_TCO_Osc().CheckBox185.Indeterminate!==true||
            f.objData.bCapturedCAN||!f.objData.bCapturedMeasurements||f.AGSOsc().Edit35.Text!=="1.00")throw Error("older snapshot");
        const only=copy(raw);delete only.MeasurementRead;delete only.IdentityRead;
        f.objData=loadDiagnosticSnapshot(only,ini);
        if(!f.objData.bCapturedCAN||f.objData.bCapturedMeasurements||f.AGSOsc().Edit35.Text||
            f.LampOsc().LampABS.LampState!=="unknown"||f.CANVAROsc().Edit148.Text!=="72")throw Error("independent CAN capture");
        const reverse=copy(raw);reverse.MeasurementRead.startedAt="2000-01-01T00:00:17Z";reverse.MeasurementRead.capturedAt="2000-01-01T00:00:18Z";
        if(!loadDiagnosticSnapshot(reverse,ini).bCapturedCAN||latestDiagnosticCaptureAt(reverse)!==reverse.MeasurementRead.capturedAt)throw Error("reverse timestamp ordering");
        if(latestDiagnosticCaptureAt(raw)!==raw.CANRead.capturedAt)throw Error("latest time");
        for(const mutate of [x=>delete x.CANRead.CAN_VAR6,x=>x.CANRead.ReadCANVAR.pop(),x=>x.CANRead.CAN_VAR5[7]=256,
            x=>x.CANRead.address=35,x=>x.CANRead.version=2,x=>x.CANRead.startedAt="2000-01-01T00:00:11Z",
            x=>x.CANRead.capturedAt="2000-01-01T00:00:14Z",x=>x.CANRead=null]){
            const z=copy(raw);mutate(z);reject(z);
        }
    }
    for(const [offset,addr] of [[95,0],[95,0x1900],[97,0x0500],[99,0x18f0],[105,0x240],[105,0x400]]){
        const x=copy(objLegacyCAN);x.Adress_Ident[offset]=addr>>8;x.Adress_Ident[offset+1]=addr&255;reject(x);
    }
    reject({...objFullCAN,version:2,capture:"active"});reject({...objFullCAN,version:1});
})()`,objBrowserContext);
console.log("3.6.0 combined/independent CAN decode, Delphi fields and flags, distinct timestamps, old format reset and strict legacy bounds passed");

vm.runInContext(`(async()=>{
    for(const [raw,addresses,total] of [[objFullCAN,[35,36,14,15,16,17,18,19],201],
        [objLegacyCAN,[0x500,0x510,0x540,0x548,0x550,0x580,0x588,0x590],271]]){
        const calls=[],progress=[],cmd=createDiagnosticSimulator(raw),ini=parseIni("");
        const iso=new TFormISO(async(n,o,a)=>{calls.push([n,o[2]*256+o[3]]);return cmd(n,o,a);});
        const b={...raw};delete b.CANRead;
        const x=await readECUCANCapture(iso,b,()=>true,(a,z)=>progress.push([a,z]));
        if(JSON.stringify(calls)!==JSON.stringify(addresses.map(a=>[0x6f,a]))||progress.at(-1).join(",")!=="8,8"||
            x.capturedAt!==b.capturedAt||x.IdentityRead!==b.IdentityRead||x.MeasurementRead!==b.MeasurementRead)throw Error("independent CAN wire plan");
        for(const k of Object.keys(raw.CANRead).filter(k=>Array.isArray(raw.CANRead[k])))
            if(JSON.stringify(x.CANRead[k])!==JSON.stringify(raw.CANRead[k]))throw Error("CAN raw "+k);
        calls.length=0;
        const d=await acquireDiagnosticSnapshot(iso,raw,ini);
        if(calls.length!==total||d.canCapturedAt!==raw.CANRead.capturedAt||d.measurementCapturedAt!==raw.MeasurementRead.capturedAt||
            d.identityCapturedAt!==raw.IdentityRead.capturedAt||d.capturedAt!==raw.capturedAt||
            JSON.stringify(d.objMeasurements)!==JSON.stringify({...decodeMeasurements(raw.MeasurementRead,raw.Tip_Block),...decodeMeasurements(raw.CANRead,raw.Tip_Block)}))throw Error("combined simulator round trip");
        const reverse={...raw,MeasurementRead:{...raw.MeasurementRead,startedAt:"2000-01-01T00:00:17Z",capturedAt:"2000-01-01T00:00:18Z"}};
        if((await acquireDiagnosticSnapshot(new TFormISO(cmd),reverse,ini)).measurementCapturedAt!==reverse.MeasurementRead.capturedAt)throw Error("reverse-order replay");
        const only={...raw};delete only.MeasurementRead;
        let page=4;const session=createDiagnosticSession(only,()=>ini,()=>{},()=>{},()=>page);
        const replay=await session.T1.fnCycle();
        if(!replay?.bCapturedCAN||replay.bCapturedMeasurements||replay.objMeasurements.CAN_CCVS_Speed!==72)throw Error("CAN-only measurement page");
        page=7;if(await session.T1.fnCycle()!==null)throw Error("unread ConfigOsc");
        const unused=raw.version===3?13:0x0501;
        if(await cmd(0x6f,Uint8Array.of(0,0,unused>>8,unused&255),new Uint8Array(257)))throw Error("unread RAM exposed");
        calls.length=0;const y=await readECUMeasurementCapture(iso,b);
        if(calls.length!==8||y.CANRead!==undefined)throw Error("original measurement read changed");
    }
})()`,objBrowserContext).then(()=>console.log("3.6.0 exact eight CAN RAM requests, no EEPROM reread, combined and reverse-order replay, CAN-only measurement page passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    for(const raw of [objFullCAN,objLegacyCAN]){
        const cmd=createDiagnosticSimulator(raw);
        for(const cancel of [false,true]){
            let n=0,ok=false;
            const iso=new TFormISO(async(c,o,a)=>{n++;if(n===4&&!cancel){a[1]=1;return true;}return cmd(c,o,a);});
            try{await readECUCANCapture(iso,raw,()=>!cancel||n<4);}catch(_){ok=true;}
            if(!ok||n!==4)throw Error("CAN partial/cancel published");
        }
    }
    let n=0,ok=false;
    const iso=new TFormISO(async()=>{n++;return false;});
    try{await readECUCANCapture(iso,objLegacyMeasurements);}catch(_){ok=true;}
    if(!ok||n)throw Error("invalid CAN pointer requested");
    ok=false;
    try{await acquireDiagnosticSnapshot(iso,{...objFullCAN,CANRead:null},parseIni(""));}catch(_){ok=true;}
    if(!ok||n)throw Error("invalid CAN replay requested");
    // CAN acquired first; an AGS window overlapping it must be refused before
    // the first AGS request even though MeasurementRead is not present yet.
    const reverse=JSON.parse(JSON.stringify(objLegacyCAN));delete reverse.MeasurementRead;
    reverse.Adress_Ident[73]=5;reverse.Adress_Ident[74]=0;
    validateECUCANRead(reverse);ok=false;
    try{await readECUMeasurementCapture(iso,reverse);}catch(_){ok=true;}
    if(!ok||n)throw Error("reverse-order overlap requested");
})()`,objBrowserContext).then(()=>console.log("3.6.0 CAN cancellation/partial response, invalid import/legacy pointer and reverse-order overlap guard passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    for(const raw of [objFullCAN,objLegacyCAN]){
        const cmd=createDiagnosticSimulator(raw),ini=parseIni("");
        let state={strState:"closed",Com_Connected_F:false},captures=[],calls=[],gate=null,hold=false,fail=false,changed=false,nBusy=0;
        const addresses=new Set(ECUCANReadPlan(raw).map(r=>r.nAddress)),first=ECUCANReadPlan(raw)[0].nAddress;
        const link={View:()=>state,Baudrate:()=>true,Open:async()=>{state={strState:"open",Com_Connected_F:false};return true;},
            Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
            Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
            Command:async(c,o,a)=>{
                if(++nBusy!==1)throw Error("overlapped transport");const adr=o[2]*256+o[3];calls.push([c,adr]);
                try{if(c===0x6f&&addresses.has(adr)){if(hold)await new Promise(r=>gate=r);if(fail){a[1]=1;return true;}}
                    const ok=await cmd(c,o,a);if(changed&&c===0x6f&&adr===first)a[8]=73;return ok;
                }finally{nBusy--;}
            }};
        const live=new TLiveDiagnostic(link,()=>{},a=>captures.push(a),10);
        const until=async f=>{for(let i=0;i<1500;i++){if(f())return;await new Promise(r=>setTimeout(r,2));}throw Error("wait timeout");};
        try{
            await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            if(live.ReadCAN())throw Error("CAN without full");
            if(!live.ReadFull(true))throw Error("full start");await until(()=>live.bFullFrozen);
            const base=live.objCapture;calls=[];
            if(!live.ReadCAN()||live.objCapture||!live.ViewState().bCANBusy||live.ReadCAN()||
                live.ReadMeasurements()||live.ReadFull()||live.ResumeActive())throw Error("CAN reservation");
            await until(()=>live.bFullFrozen);
            if(!live.objCapture.CANRead||live.nFullTotal!==8||live.nFullDone!==8||calls.length!==8||
                live.objCapture.capturedAt!==base.capturedAt||live.objCapture.IdentityRead!==base.IdentityRead||!live.T1.Terminated)
                throw Error("CAN frozen");
            const firstCAN=live.objCapture.CANRead;await new Promise(r=>setTimeout(r,120));if(calls.length!==8)throw Error("polling while frozen");
            calls=[];if(!live.ReadMeasurements())throw Error("AGS after CAN");await until(()=>live.bFullFrozen);
            if(calls.length!==8||live.objCapture.CANRead!==firstCAN||!live.objCapture.MeasurementRead)throw Error("reverse preservation");
            const firstMeasurement=live.objCapture.MeasurementRead;changed=true;calls=[];
            if(!live.ReadCAN())throw Error("repeat CAN");await until(()=>live.bFullFrozen);
            if(calls.length!==8||live.objCapture.CANRead.ReadCANVAR[7]!==73||firstCAN.ReadCANVAR[7]!==72||
                live.objCapture.MeasurementRead!==firstMeasurement)throw Error("independent CAN update");
            if(!live.ResumeActive())throw Error("resume");await until(()=>live.objCapture?.version===2);
            if(live.ReadCAN()||live.objCapture.CANRead||live.objCapture.MeasurementRead)throw Error("resume stale");
            live.ReadFull();await until(()=>live.bFullFrozen);hold=true;live.ReadCAN();await until(()=>gate);
            const len=captures.length;await live.Stop();gate();gate=null;await new Promise(r=>setTimeout(r,120));
            if(live.objCapture||live.objCANBase||live.bFullBusy||captures.length!==len)throw Error("late CAN");
            hold=false;fail=true;await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            live.ReadFull();await until(()=>live.bFullFrozen);live.ReadCAN();await until(()=>live.strState==="idle");
            if(live.objCapture||live.objCANBase||!live.strError)throw Error("failed CAN published");
        }finally{if(gate)gate();await live.Stop();}
    }
})()`,objBrowserContext).then(()=>console.log("3.6.0 CAN live exclusive reservation, CAN-before-AGS, repeated independent samples, pause/resume and stop/failure reset passed")).catch(e=>{console.error(e);process.exitCode=1;});

{
    vm.runInContext(`(async()=>{
        const map=new Map(),handlers=new Map();
        const $=id=>{if(!map.has(id))map.set(id,{value:"",disabled:false,textContent:"",checked:false,style:{}});return map.get(id);};
        const nodes=new Map();
        const elCurrent={querySelector:q=>{const id=q.match(/data-component="([^"]+)"/)[1];
            if(!nodes.has(id)){const input={checked:false,disabled:false};nodes.set(id,{querySelector:()=>input,style:{},disabled:false});}
            return nodes.get(id);}};
        const document={hidden:false,addEventListener(){}};
        const EventRegistry={register:(form,name,fn)=>handlers.set(form+"."+name,fn)};
        let state={strState:"closed",Com_Connected_F:false},stateFn=()=>{},opened=0,download,refreshes=0;
        const api=Function("$","elCurrent","document","EventRegistry","ViewUSBComLink","Com_Baudrate","Com_Init","Com_InitBlock","Com_Close","Com_Link_Command","downloadBinary","recordRefresh", 
            'let strCurrent="Form1",objIni=parseIni(""),objRawSnapshot={},objLiveCaptureForReview=null,nSnapshotGeneration=0,objErrorForm={objData:{}},bSerialAvailable=true,bUSBReadBusy=false,fnRefreshLiveUI=()=>{},fnChoicePortShow=()=>{},fnLiveUSBState=()=>{};'+
            'const usbState=s=>fnLiveUSBState(s),usbClear=()=>{},status=()=>{},fnRefreshSKUReview=()=>{},stopDiagnosticCycle=()=>{},refreshMainDiagnostic=()=>recordRefresh(),lifecycle=()=>{};'+
            'function synchronizeConfiguration(){return ()=>{}} function show(){strCurrent=$("forms").value;if(strCurrent==="ChoicePort")fnChoicePortShow();fnRefreshLiveUI();}'+strLiveUI+
            ';return {objLive,show,getData:()=>objErrorForm.objData};');
        const set=s=>{state={...state,...s};stateFn(state);};
        $("usbBaud").value="38400";$("usbCode").value="42";$("errorTag").value="0";$("liveActiveOnly").checked=true;
        const ret=api($,elCurrent,document,EventRegistry,()=>state,()=>true,
            async opts=>{opened++;stateFn=opts.fnState;set({strState:"open"});return true;},
            async()=>{set({strState:"connected",Com_Connected_F:true,objIdent:objLegacyCAN.objIdentification});return true;},
            async()=>{set({strState:"closed",Com_Connected_F:false,objIdent:null});return true;},
            createDiagnosticSimulator(objLegacyCAN),(name,b)=>{download={name,raw:JSON.parse(new TextDecoder().decode(b))};},()=>refreshes++);
        handlers.get("Form1.BtnStartClick")();if(opened||$("forms").value!=="ChoicePort")throw Error("start must first show ChoicePort");
        if(!nodes.get("RB_A2").querySelector().checked||!nodes.get("RB_A4").querySelector().disabled)throw Error("ChoicePort adapter");
        nodes.get("RB_S1").querySelector().checked=false;nodes.get("RB_S3").querySelector().checked=true;
        handlers.get("ChoicePort.Button1Click")();if($("usbBaud").value!=="100000"||$("forms").value!=="Form1")throw Error("ChoicePort speed");
        handlers.get("Form1.BtnStartClick")();if(opened!==1||!$("errorSnapshot").disabled||!$("usbOpen").disabled)throw Error("physical start / exclusivity");
        for(let n=0;n<500&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.objCapture||$("liveSave").disabled||$("liveErrors").disabled||!ret.getData().bActiveOnly)throw Error("present capture");
        $("liveSave").onclick();if(download?.raw.version!==2||!download.name.endsWith(".json"))throw Error("export");
        if($("liveFullIdentity").disabled||$("liveFull").disabled||!$("liveResume").disabled||!$("liveMeasurements").disabled||!$("liveCAN").disabled)throw Error("full button initial state");
        $("liveFullIdentity").onclick();
        if(!$("liveSave").disabled||!$("liveFullIdentity").disabled||!$("liveFull").disabled||$("liveProgress").hidden||ret.getData().bActiveOnly)throw Error("capture UI reservation");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSave").disabled||$("liveResume").disabled||!$("liveProgress").hidden||
            !$("liveErrors").textContent.includes("пассивные")||!ret.getData().bCapturedFull||!ret.getData().bLegacyCaptured||ret.objLive.nFullTotal!==255||!ret.getData().bExtendedIdentity)throw Error("full UI result");
        $("liveSave").onclick();if(download.raw.version!==4||!download.raw.IdentityRead||download.raw.DumpEPROM.length!==1024||download.raw.RAMConfig.length!==768||download.raw.Adress_Ident.length!==128||download.raw.ResetVector.length!==8)throw Error("full UI export");
        if($("liveMeasurements").disabled||ret.getData().bCapturedMeasurements)throw Error("measurement button after full capture");
        const base=ret.objLive.objCapture;
        $("liveMeasurements").onclick();
        if(!$("liveMeasurements").disabled||!$("liveSave").disabled||!$("liveFull").disabled||!$("liveResume").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==8||ret.objLive.objCapture||ret.getData().bCapturedFull)throw Error("sample pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveMeasurements").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==8||!ret.getData().bCapturedMeasurements||!ret.getData().bExtendedIdentity||
            ret.objLive.objCapture.capturedAt!==base.capturedAt||ret.objLive.objCapture.IdentityRead!==base.IdentityRead)throw Error("sample UI result");
        $("liveSave").onclick();
        if(!download.raw.MeasurementRead||!download.raw.IdentityRead||download.raw.version!==4||
            !download.name.includes(download.raw.MeasurementRead.capturedAt.replace(/[:.]/g,"-")))throw Error("sample JSON export");
        if($("liveCAN").disabled||ret.getData().bCapturedCAN)throw Error("CAN button after full and AGS");
        const measured=ret.objLive.objCapture;
        $("liveCAN").onclick();
        if(!$("liveCAN").disabled||!$("liveMeasurements").disabled||!$("liveSave").disabled||!$("liveResume").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==8||ret.objLive.objCapture)throw Error("CAN pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveCAN").disabled||$("liveMeasurements").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==8||!ret.getData().bCapturedCAN||!ret.getData().bCapturedMeasurements||
            ret.objLive.objCapture.MeasurementRead!==measured.MeasurementRead)throw Error("CAN UI result");
        $("liveSave").onclick();
        if(!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("CAN JSON export");
        $("liveErrors").onclick();if($("forms").value!=="FormError")throw Error("FormError navigation");
        $("liveResume").onclick();if(!$("liveSave").disabled||(ret.getData().bCapturedFull||ret.getData().bExtendedIdentity||ret.getData().bCapturedMeasurements||ret.getData().bCapturedCAN)||!$("liveMeasurements").disabled||!$("liveCAN").disabled)throw Error("resume reset");
        for(let n=0;n<1000&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.objLive.objCapture?.version!==2||!ret.getData().bActiveOnly)throw Error("active resume");
        handlers.get("Form1.BtnStopClick")();for(let n=0;n<100&&ret.objLive.strState!=="idle";n++)await new Promise(r=>setTimeout(r,2));
        if($("errorSnapshot").disabled||!$("liveSave").disabled||ret.getData().bActiveOnly||!refreshes)throw Error("reset / offline reenabled");
    })()`,objBrowserContext).then(()=>console.log("3.6.0 actual CAN UI button, reservation, combined JSON export, resume and clearing passed")).catch(e=>{console.error(e);process.exitCode=1;});
}

// 3.7.0 — remaining VDC / EBL / UTIL records.
for(const [key,file] of [["objFullVDC","diagnostic-usb-full-vdc-demo.json"],["objLegacyVDC","diagnostic-usb-legacy6-vdc-demo.json"]])
    objBrowserContext[key]=JSON.parse(fs.readFileSync(path.join(__dirname,"../examples",file),"utf8"));
vm.runInContext(`(()=>{
    const ini=parseIni(""),copy=d=>JSON.parse(JSON.stringify(d));
    const reject=d=>{let ok=false;try{loadDiagnosticSnapshot(d,ini);}catch(_){ok=true;}if(!ok)throw Error("invalid VDCRead accepted");};
    for(const raw of [objFullVDC,objLegacyVDC]){
        const d=loadDiagnosticSnapshot(raw,ini),f=new TForm1();f.objData=d;
        const v=f.VDCTestVAROsc(),c=f.ConfigOsc("217"),ags=f.ViewAGS(),sas=f.ViewSAS(),r=d.objSensors.objRuntime;
        if(!d.bCapturedVDC||!d.bCapturedCAN||!d.bCapturedMeasurements||!d.bExtendedIdentity||
            d.vdcCapturedAt!==raw.VDCRead.capturedAt||d.canCapturedAt!==raw.CANRead.capturedAt||
            d.measurementCapturedAt!==raw.MeasurementRead.capturedAt||d.identityCapturedAt!==raw.IdentityRead.capturedAt||
            d.capturedAt!==raw.capturedAt||!f.ViewMeasurementStatus().includes(raw.VDCRead.capturedAt)||
            f.AGSOsc().Edit35.Text!=="1.00"||f.CANVAROsc().Edit148.Text!=="72"||f.LampOsc().LampABS.LampState!=="on"||
            d.objFirmware.ECU_Ver_PO!==(raw.version===3?33:undefined)||d.objMeasurements.PS_CAN_SA!==215||
            d.objMeasurements.TCO_Gear_Koef!==undefined||v.Edit404.Text!=="0.75"||v.Edit329.Text!=="3.50"||
            v.Edit209.Text!=="0.75"||v.Edit213.Text!=="1.50"||v.Edit212.Text!=="16000"||v.Edit208.Text!=="18000"||
            c.Edit272.Text!=="-57.3"||c.Edit368.Text!=="0.270"||c.Edit369.Text!=="215"||c.Label570.Caption!=="PS2"||
            c.Label583.Caption!=="PS4"||v.Edit161.Text||!v.CheckBox313.Checked||v.CheckBox314.Checked||
            r.AGS_Err_Hi!==1||r.SAS_Err_Lo!==2||ags.Edit413.Text!=="1"||ags.Edit413.Color!=="clred"||
            ags.Edit414.Text!=="85"||ags.Edit415.Text!=="42"||ags.Edit416.Text!=="35"||sas.Edit445.Text!=="2"||
            sas.Edit446.Color!=="clwindow"||ags.Label640.Caption!=="Снимок RAM"||sas.Label686.Caption!=="Снимок RAM"||
            f.ViewSensorSummary().objVisibility.GroupBox1117)throw Error("VDC source decoding and separate identity");
        if(raw.version===3&&(v.Edit241.Text!=="1.50"||v.Edit242.Text!=="0.50"||v.Edit243.Text!=="36"||c.Label380.Caption!=="291"))
            throw Error("fixed VDC");
        if(raw.version===4&&(v.Edit241.Text!=="1.00"||v.Edit242.Text!=="2.00"||v.Edit243.Text!=="77"||v.Edit162.Text!=="Parking"||d.objFirmware.V_PO_STM!==11))
            throw Error("legacy VDC");
        const old=copy(raw);delete old.VDCRead;f.objData=loadDiagnosticSnapshot(old,ini);
        if(f.ConfigOsc("217").Edit369.Text||f.ViewAGS().Edit413.Text||f.objData.bCapturedVDC||
            !f.objData.bCapturedCAN||!f.objData.bCapturedMeasurements||f.CANVAROsc().Edit148.Text!=="72")
            throw Error("older snapshot reset");
        const only=copy(raw);delete only.MeasurementRead;delete only.CANRead;delete only.IdentityRead;f.objData=loadDiagnosticSnapshot(only,ini);
        if(!f.objData.bCapturedVDC||f.objData.bCapturedCAN||f.objData.bCapturedMeasurements||f.AGSOsc().Edit35.Text||
            f.CANVAROsc().Edit148.Text||f.ConfigOsc("217").Edit369.Text!=="215"||f.LampOsc().LampABS.LampState!=="unknown")
            throw Error("VDC-only snapshot");
        const reverse=copy(raw);reverse.CANRead.startedAt="2000-01-01T00:00:19Z";reverse.CANRead.capturedAt="2000-01-01T00:00:20Z";
        if(!loadDiagnosticSnapshot(reverse,ini).bCapturedVDC||latestDiagnosticCaptureAt(reverse)!==reverse.CANRead.capturedAt)throw Error("reverse ordering");
        for(const mutate of [x=>delete x.VDCRead.Test_VAR9,x=>x.VDCRead.Test_VAR7.pop(),x=>x.VDCRead.Test_VAR6[7]=256,
            x=>x.VDCRead.address=26,x=>x.VDCRead.version=2,x=>x.VDCRead.startedAt="2000-01-01T00:00:11Z",
            x=>x.VDCRead.capturedAt="2000-01-01T00:00:16Z",x=>x.VDCRead=null]){
            const z=copy(raw);mutate(z);reject(z);
        }
    }
    for(const [offset,addr] of [[93,0],[93,0x18f8],[93,0x400],[103,0x18e0],[103,0x500],[103,0x240]]){
        const x=copy(objLegacyVDC);x.Adress_Ident[offset]=addr>>8;x.Adress_Ident[offset+1]=addr&255;reject(x);
    }
    reject({...objFullVDC,version:2,capture:"active"});reject({...objFullVDC,version:1});
})()`,objBrowserContext);
console.log("3.7.0 VDC/EBL/UTIL and sensor-runtime source fields, fixed/legacy formulas, independent identity, timestamps, old format reset and strict bounds passed");

vm.runInContext(`(async()=>{
    for(const [raw,addresses,total] of [[objFullVDC,[20,23,24,25,26,28],207],
        [objLegacyVDC,[0x440,0x458,0x300,0x308,0x310,0x320],277]]){
        const calls=[],progress=[],cmd=createDiagnosticSimulator(raw),ini=parseIni("");
        const iso=new TFormISO(async(n,o,a,source)=>{calls.push([n,o[2]*256+o[3],source]);return cmd(n,o,a,source);});
        const b={...raw};delete b.VDCRead;
        const x=await readECUVDCCapture(iso,b,()=>true,(a,z)=>progress.push([a,z]));
        if(JSON.stringify(calls)!==JSON.stringify(addresses.map(a=>[0x6f,a,"VDCRead"]))||progress.at(-1).join(",")!=="6,6"||
            x.capturedAt!==b.capturedAt||x.IdentityRead!==b.IdentityRead||x.MeasurementRead!==b.MeasurementRead||x.CANRead!==b.CANRead)
            throw Error("independent VDC wire plan");
        for(const k of Object.keys(raw.VDCRead).filter(k=>Array.isArray(raw.VDCRead[k])))
            if(JSON.stringify(x.VDCRead[k])!==JSON.stringify(raw.VDCRead[k]))throw Error("VDC raw "+k);
        const a=addresses[4],out=Uint8Array.of(0,0,a>>8,a&255),r1=new Array(257),r2=new Array(257);
        if(!await cmd(0x6f,out,r1)||!await cmd(0x6f,out,r2,"VDCRead")||
            JSON.stringify(r1.slice(1,9))!==JSON.stringify(raw.IdentityRead.Test_VAR7)||
            JSON.stringify(r2.slice(1,9))!==JSON.stringify(raw.VDCRead.Test_VAR7))throw Error("shared register phase");
        if(await cmd(0x6f,Uint8Array.of(0,0,0,7),new Array(257),"VDCRead"))throw Error("VDC tag outside stored window");
        calls.length=0;const d=await acquireDiagnosticSnapshot(iso,raw,ini);
        if(calls.length!==total||d.vdcCapturedAt!==raw.VDCRead.capturedAt||d.canCapturedAt!==raw.CANRead.capturedAt||
            d.measurementCapturedAt!==raw.MeasurementRead.capturedAt||d.identityCapturedAt!==raw.IdentityRead.capturedAt||
            d.capturedAt!==raw.capturedAt||d.objMeasurements.PS_CAN_SA!==215||
            (raw.version===3?d.objFirmware.ECU_Ver_PO!==33:d.objFirmware.V_PO_STM!==11))throw Error("combined round trip");
        const only={...raw};delete only.CANRead;delete only.MeasurementRead;delete only.IdentityRead;
        let page=7;const session=createDiagnosticSession(only,()=>ini,()=>{},()=>{},()=>page);
        const p1=await session.T1.fnCycle();page=4;const p2=await session.T1.fnCycle();
        if(!p1?.bCapturedVDC||!p2?.bCapturedVDC||p1.objMeasurements.PS_CAN_SA!==215||p2.objSensors.objRuntime.AGS_Err_Hi!==1)
            throw Error("VDC-only ConfigOsc and measurement-page replay");
        page=5;if(await session.T1.fnCycle()!==null)throw Error("unread page");
        calls.length=0;const y=await readECUCANCapture(iso,b);
        if(calls.length!==8||y.VDCRead!==undefined)throw Error("previous CAN read changed");
    }
})()`,objBrowserContext).then(()=>console.log("3.7.0 exact six passive RAM requests, separate shared-register simulator responses, combined and VDC-only replay, config-page gating passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    for(const raw of [objFullVDC,objLegacyVDC]){
        const cmd=createDiagnosticSimulator(raw);
        for(const cancel of [false,true]){
            let n=0,ok=false;
            const iso=new TFormISO(async(c,o,a,source)=>{n++;if(n===4&&!cancel){a[1]=1;return true;}return cmd(c,o,a,source);});
            try{await readECUVDCCapture(iso,raw,()=>!cancel||n<4);}catch(_){ok=true;}
            if(!ok||n!==4)throw Error("partial/cancel VDC published");
        }
    }
    let n=0,ok=false;const iso=new TFormISO(async()=>{n++;return false;});
    const invalid=JSON.parse(JSON.stringify(objLegacyCAN));invalid.Adress_Ident[93]=0;invalid.Adress_Ident[94]=0;
    try{await readECUVDCCapture(iso,invalid);}catch(_){ok=true;}
    if(!ok||n)throw Error("invalid VDC pointer requested");
    ok=false;try{await acquireDiagnosticSnapshot(iso,{...objFullVDC,VDCRead:null},parseIni(""));}catch(_){ok=true;}
    if(!ok||n)throw Error("invalid imported VDC requested");
    // Reverse order: adding an extension which intersects an already stored
    // VDC window must stop before even its first request.
    const v1=JSON.parse(JSON.stringify(objLegacyVDC));delete v1.MeasurementRead;delete v1.CANRead;
    v1.Adress_Ident[73]=4;v1.Adress_Ident[74]=0x40;validateECUVDCRead(v1);ok=false;
    try{await readECUMeasurementCapture(iso,v1);}catch(_){ok=true;}
    if(!ok||n)throw Error("VDC-before-AGS overlap");
    const v2=JSON.parse(JSON.stringify(objLegacyVDC));delete v2.MeasurementRead;delete v2.CANRead;
    v2.Adress_Ident[95]=4;v2.Adress_Ident[96]=0x40;validateECUVDCRead(v2);ok=false;
    try{await readECUCANCapture(iso,v2);}catch(_){ok=true;}
    if(!ok||n)throw Error("VDC-before-CAN overlap");
})()`,objBrowserContext).then(()=>console.log("3.7.0 VDC partial/cancel, invalid import/pointers and pre-request reverse-order overlap rejection passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    for(const raw of [objFullVDC,objLegacyVDC]){
        const cmd=createDiagnosticSimulator(raw),ini=parseIni("");
        let state={strState:"closed",Com_Connected_F:false},captures=[],calls=[],gate=null,hold=false,fail=false,changed=false,nBusy=0;
        const first=ECUVDCReadPlan(raw)[0].nAddress;
        const link={View:()=>state,Baudrate:()=>true,Open:async()=>{state={strState:"open",Com_Connected_F:false};return true;},
            Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
            Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
            Command:async(c,o,a,source)=>{
                if(++nBusy!==1)throw Error("overlapped transport");const adr=o[2]*256+o[3];calls.push([c,adr,source]);
                try{if(source==="VDCRead"){if(hold)await new Promise(r=>gate=r);if(fail){a[1]=1;return true;}}
                    const ok=await cmd(c,o,a,source);if(changed&&source==="VDCRead"&&adr===first)a[3]=85;return ok;
                }finally{nBusy--;}
            }};
        const live=new TLiveDiagnostic(link,()=>{},a=>captures.push(a),10);
        const until=async f=>{for(let i=0;i<1500;i++){if(f())return;await new Promise(r=>setTimeout(r,2));}throw Error("wait timeout");};
        try{
            await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            if(live.ReadVDC())throw Error("VDC without full");
            if(!live.ReadFull(true))throw Error("full start");await until(()=>live.bFullFrozen);
            const base=live.objCapture;calls=[];
            if(!live.ReadVDC()||live.objCapture||!live.ViewState().bVDCBusy||live.ReadVDC()||
                live.ReadMeasurements()||live.ReadCAN()||live.ReadFull()||live.ResumeActive())throw Error("VDC reservation");
            await until(()=>live.bFullFrozen);
            if(!live.objCapture.VDCRead||live.nFullTotal!==6||live.nFullDone!==6||calls.length!==6||
                live.objCapture.capturedAt!==base.capturedAt||live.objCapture.IdentityRead!==base.IdentityRead||!live.T1.Terminated)
                throw Error("VDC frozen");
            const firstVDC=live.objCapture.VDCRead;await new Promise(r=>setTimeout(r,120));if(calls.length!==6)throw Error("polling frozen");
            calls=[];if(!live.ReadCAN())throw Error("CAN after VDC");await until(()=>live.bFullFrozen);
            if(calls.length!==8||live.objCapture.VDCRead!==firstVDC||!live.objCapture.CANRead)throw Error("CAN after VDC preservation");
            calls=[];if(!live.ReadMeasurements())throw Error("AGS after VDC");await until(()=>live.bFullFrozen);
            if(calls.length!==8||live.objCapture.VDCRead!==firstVDC||!live.objCapture.MeasurementRead)throw Error("AGS after VDC preservation");
            const firstMeasurement=live.objCapture.MeasurementRead,firstCAN=live.objCapture.CANRead;changed=true;calls=[];
            if(!live.ReadVDC())throw Error("repeat VDC");await until(()=>live.bFullFrozen);
            if(calls.length!==6||live.objCapture.VDCRead.VDCTestVAR1[2]!==85||
                firstVDC.VDCTestVAR1[2]!==raw.VDCRead.VDCTestVAR1[2]||live.objCapture.MeasurementRead!==firstMeasurement||
                live.objCapture.CANRead!==firstCAN)throw Error("independent VDC update");
            if(!live.ResumeActive())throw Error("resume");await until(()=>live.objCapture?.version===2);
            if(live.ReadVDC()||live.objCapture.VDCRead||live.objCapture.CANRead||live.objCapture.MeasurementRead)throw Error("stale after resume");
            live.ReadFull();await until(()=>live.bFullFrozen);hold=true;live.ReadVDC();await until(()=>gate);
            const len=captures.length;await live.Stop();gate();gate=null;await new Promise(r=>setTimeout(r,120));
            if(live.objCapture||live.objVDCBase||live.bFullBusy||captures.length!==len)throw Error("late VDC publish");
            hold=false;fail=true;await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            live.ReadFull();await until(()=>live.bFullFrozen);live.ReadVDC();await until(()=>live.strState==="idle");
            if(live.objCapture||live.objVDCBase||!live.strError)throw Error("failed VDC published");
        }finally{if(gate)gate();await live.Stop();}
    }
})()`,objBrowserContext).then(()=>console.log("3.7.0 live VDC reservation, independent sequence and shared identity, repeated measurement, pause/resume and stop/failure reset passed")).catch(e=>{console.error(e);process.exitCode=1;});

{
    vm.runInContext(`(async()=>{
        const map=new Map(),handlers=new Map();
        const $=id=>{if(!map.has(id))map.set(id,{value:"",disabled:false,textContent:"",checked:false,style:{}});return map.get(id);};
        const nodes=new Map();
        const elCurrent={querySelector:q=>{const id=q.match(/data-component="([^"]+)"/)[1];
            if(!nodes.has(id)){const input={checked:false,disabled:false};nodes.set(id,{querySelector:()=>input,style:{},disabled:false});}
            return nodes.get(id);}};
        const document={hidden:false,addEventListener(){}};
        const EventRegistry={register:(form,name,fn)=>handlers.set(form+"."+name,fn)};
        let state={strState:"closed",Com_Connected_F:false},stateFn=()=>{},opened=0,download,refreshes=0;
        const api=Function("$","elCurrent","document","EventRegistry","ViewUSBComLink","Com_Baudrate","Com_Init","Com_InitBlock","Com_Close","Com_Link_Command","downloadBinary","recordRefresh", 
            'let strCurrent="Form1",objIni=parseIni(""),objRawSnapshot={},objLiveCaptureForReview=null,nSnapshotGeneration=0,objErrorForm={objData:{}},bSerialAvailable=true,bUSBReadBusy=false,fnRefreshLiveUI=()=>{},fnChoicePortShow=()=>{},fnLiveUSBState=()=>{};'+
            'const usbState=s=>fnLiveUSBState(s),usbClear=()=>{},status=()=>{},fnRefreshSKUReview=()=>{},stopDiagnosticCycle=()=>{},refreshMainDiagnostic=()=>recordRefresh(),lifecycle=()=>{};'+
            'function synchronizeConfiguration(){return ()=>{}} function show(){strCurrent=$("forms").value;if(strCurrent==="ChoicePort")fnChoicePortShow();fnRefreshLiveUI();}'+strLiveUI+
            ';return {objLive,show,getData:()=>objErrorForm.objData};');
        const set=s=>{state={...state,...s};stateFn(state);};
        $("usbBaud").value="38400";$("usbCode").value="42";$("errorTag").value="0";$("liveActiveOnly").checked=true;
        const ret=api($,elCurrent,document,EventRegistry,()=>state,()=>true,
            async opts=>{opened++;stateFn=opts.fnState;set({strState:"open"});return true;},
            async()=>{set({strState:"connected",Com_Connected_F:true,objIdent:objLegacyVDC.objIdentification});return true;},
            async()=>{set({strState:"closed",Com_Connected_F:false,objIdent:null});return true;},
            createDiagnosticSimulator(objLegacyVDC),(name,b)=>{download={name,raw:JSON.parse(new TextDecoder().decode(b))};},()=>refreshes++);
        handlers.get("Form1.BtnStartClick")();if(opened||$("forms").value!=="ChoicePort")throw Error("start must first show ChoicePort");
        if(!nodes.get("RB_A2").querySelector().checked||!nodes.get("RB_A4").querySelector().disabled)throw Error("ChoicePort adapter");
        nodes.get("RB_S1").querySelector().checked=false;nodes.get("RB_S3").querySelector().checked=true;
        handlers.get("ChoicePort.Button1Click")();if($("usbBaud").value!=="100000"||$("forms").value!=="Form1")throw Error("ChoicePort speed");
        handlers.get("Form1.BtnStartClick")();if(opened!==1||!$("errorSnapshot").disabled||!$("usbOpen").disabled)throw Error("physical start / exclusivity");
        for(let n=0;n<500&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.objCapture||$("liveSave").disabled||$("liveErrors").disabled||!ret.getData().bActiveOnly)throw Error("present capture");
        $("liveSave").onclick();if(download?.raw.version!==2||!download.name.endsWith(".json"))throw Error("export");
        if($("liveFullIdentity").disabled||$("liveFull").disabled||!$("liveResume").disabled||!$("liveMeasurements").disabled||!$("liveCAN").disabled||!$("liveVDC").disabled)throw Error("full button initial state");
        $("liveFullIdentity").onclick();
        if(!$("liveSave").disabled||!$("liveFullIdentity").disabled||!$("liveFull").disabled||$("liveProgress").hidden||ret.getData().bActiveOnly)throw Error("capture UI reservation");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSave").disabled||$("liveResume").disabled||!$("liveProgress").hidden||
            !$("liveErrors").textContent.includes("пассивные")||!ret.getData().bCapturedFull||!ret.getData().bLegacyCaptured||ret.objLive.nFullTotal!==255||!ret.getData().bExtendedIdentity)throw Error("full UI result");
        $("liveSave").onclick();if(download.raw.version!==4||!download.raw.IdentityRead||download.raw.DumpEPROM.length!==1024||download.raw.RAMConfig.length!==768||download.raw.Adress_Ident.length!==128||download.raw.ResetVector.length!==8)throw Error("full UI export");
        if($("liveMeasurements").disabled||ret.getData().bCapturedMeasurements)throw Error("measurement button after full capture");
        const base=ret.objLive.objCapture;
        $("liveMeasurements").onclick();
        if(!$("liveMeasurements").disabled||!$("liveSave").disabled||!$("liveFull").disabled||!$("liveResume").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==8||ret.objLive.objCapture||ret.getData().bCapturedFull)throw Error("sample pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveMeasurements").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==8||!ret.getData().bCapturedMeasurements||!ret.getData().bExtendedIdentity||
            ret.objLive.objCapture.capturedAt!==base.capturedAt||ret.objLive.objCapture.IdentityRead!==base.IdentityRead)throw Error("sample UI result");
        $("liveSave").onclick();
        if(!download.raw.MeasurementRead||!download.raw.IdentityRead||download.raw.version!==4||
            !download.name.includes(download.raw.MeasurementRead.capturedAt.replace(/[:.]/g,"-")))throw Error("sample JSON export");
        if($("liveCAN").disabled||ret.getData().bCapturedCAN)throw Error("CAN button after full and AGS");
        const measured=ret.objLive.objCapture;
        $("liveCAN").onclick();
        if(!$("liveCAN").disabled||!$("liveMeasurements").disabled||!$("liveSave").disabled||!$("liveResume").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==8||ret.objLive.objCapture)throw Error("CAN pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveCAN").disabled||$("liveMeasurements").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==8||!ret.getData().bCapturedCAN||!ret.getData().bCapturedMeasurements||
            ret.objLive.objCapture.MeasurementRead!==measured.MeasurementRead)throw Error("CAN UI result");
        $("liveSave").onclick();
        if(!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("CAN JSON export");
        if($("liveVDC").disabled||ret.getData().bCapturedVDC)throw Error("VDC button after other reads");
        const recorded=ret.objLive.objCapture;
        $("liveVDC").onclick();
        if(!$("liveVDC").disabled||!$("liveCAN").disabled||!$("liveMeasurements").disabled||!$("liveSave").disabled||
            !$("liveResume").disabled||$("liveProgress").hidden||$("liveProgress").max!==6||ret.objLive.objCapture)throw Error("VDC pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveVDC").disabled||$("liveCAN").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==6||!ret.getData().bCapturedVDC||!ret.getData().bCapturedCAN||!ret.getData().bCapturedMeasurements||
            ret.objLive.objCapture.CANRead!==recorded.CANRead||ret.objLive.objCapture.MeasurementRead!==recorded.MeasurementRead||
            ret.getData().objMeasurements.PS_CAN_SA!==215||ret.getData().objFirmware.V_PO_STM!==11)throw Error("VDC UI result");
        $("liveSave").onclick();
        if(!download.raw.VDCRead||!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("VDC JSON export");
        $("liveErrors").onclick();if($("forms").value!=="FormError")throw Error("FormError navigation");
        $("liveResume").onclick();if(!$("liveSave").disabled||(ret.getData().bCapturedFull||ret.getData().bExtendedIdentity||ret.getData().bCapturedMeasurements||ret.getData().bCapturedCAN||ret.getData().bCapturedVDC)||!$("liveMeasurements").disabled||!$("liveCAN").disabled||!$("liveVDC").disabled)throw Error("resume reset");
        for(let n=0;n<1000&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.objLive.objCapture?.version!==2||!ret.getData().bActiveOnly)throw Error("active resume");
        handlers.get("Form1.BtnStopClick")();for(let n=0;n<100&&ret.objLive.strState!=="idle";n++)await new Promise(r=>setTimeout(r,2));
        if($("errorSnapshot").disabled||!$("liveSave").disabled||ret.getData().bActiveOnly||!refreshes)throw Error("reset / offline reenabled");
    })()`,objBrowserContext).then(()=>console.log("3.7.0 actual VDC UI button, reservation, four-section export, resume and clearing passed")).catch(e=>{console.error(e);process.exitCode=1;});
}

// 3.8.0 — original SenOscRead in fixed and dynamic memory maps.
for(const [key,file] of [["objFullSensors","diagnostic-usb-full-sensors-demo.json"],["objLegacySensors","diagnostic-usb-legacy6-sensors-demo.json"]])
    objBrowserContext[key]=JSON.parse(fs.readFileSync(path.join(__dirname,"../examples",file),"utf8"));
vm.runInContext(`(()=>{
    const ini=parseIni(""),copy=d=>JSON.parse(JSON.stringify(d));
    const expected=[10,20,30,40,20,40,60,80,11,21,31,41,50,60,70,80,12,22,32,42,100,120,90,100,51,61,52,62,53,63];
    const reject=d=>{let ok=false;try{loadDiagnosticSnapshot(d,ini);}catch(_){ok=true;}if(!ok)throw Error("invalid SensorRead");};
    for(const raw of [objFullSensors,objLegacySensors]){
        const d=loadDiagnosticSnapshot(raw,ini),f=new TForm1();f.objData=d;
        const n=raw.version===3?6:4,osc=f.SensOsc();
        if(!d.bCapturedSensors||!d.bCapturedVDC||!d.bCapturedCAN||!d.bCapturedMeasurements||!d.bExtendedIdentity||
            d.sensorCapturedAt!==raw.SensorRead.capturedAt||d.capturedAt!==raw.capturedAt||
            !f.ViewMeasurementStatus().includes(raw.SensorRead.capturedAt)||latestDiagnosticCaptureAt(raw)!==raw.SensorRead.capturedAt||
            d.objSensOsc.SenOscData.join(",")!==expected.slice(0,n*5).join(",")||
            d.objSensOsc.arrHistory.length||osc.nFrames!==1||osc.nChannels!==n||
            osc.objFields.Label71.Caption!=="0.20"||osc.objFields.Label78.Caption!=="10"||
            osc.objFields.Label215.Visible!==(n===6)||f.SensOsc([false,true,true,true,true,true]).objFields.Label71.Caption)
            throw Error("SenOscRead decode / visible fields "+raw.version);
        if(d.objConfigCheck.Config_Fail!==false||d.objChecksum.strState!=="match")throw Error("synthetic config");
        const thresholds=parseIni("[PcbSS_Test_Result]\\n"+d.objSensOsc.SenOscData.map((v,i)=>(i+1)+"="+SenOscValue(i+1,v,d.Tip_Block,true)).join("\\n"));
        const check=SensOsc_CheckFields(d.objSensOsc,d.Tip_Block,thresholds,true);
        if(check.objFields.Edit425.Text!=="Ok"||!check.SenOscTest_Result.every(v=>v===1)||
            SensOsc_CheckFields(d.objSensOsc,d.Tip_Block,ini,true).objFields.Edit425.Text!=="Нет данных")
            throw Error("SS_Check sample / missing thresholds");
        const x=copy(raw);delete x.SensorRead;
        f.objData=loadDiagnosticSnapshot(x,ini);
        if(f.objData.objSensOsc||f.SensOsc().nFrames||f.SensOsc().objFields.Label71.Caption)throw Error("sensor reset");
        const z=copy(raw);
        if(z.version===4)z.Adress_Ident[37]=6;else z.RAMConfig[32]=15;
        const altered=loadDiagnosticSnapshot(z,ini).objSensOsc;
        if(altered.SenOscData.join(",")!==expected.slice(0,z.version===4?30:20).join(","))throw Error("channel variations");
        for(const mutate of [x=>delete x.SensorRead.Wheel0_Speed,x=>x.SensorRead.Wheel0_Speed.pop(),
            x=>x.SensorRead.Wheel0_Speed[0]=256,x=>x.SensorRead.Wheel0_Speed[0]=null,x=>x.SensorRead.extra=[],
            x=>x.SensorRead.startedAt=x.capturedAt.replace("2000","1999"),x=>x.SensorRead.capturedAt="invalid",
            x=>x.SensorRead.version=2,x=>x.SensorRead=null]){
            const z=copy(raw);mutate(z);reject(z);
        }
    }
    for(const [offset,addr] of [[61,0],[63,0x18f8],[61,0x600],[61,0x440],[63,0x500],[63,0x240],[63,0x400]]){
        const x=copy(objLegacySensors);x.Adress_Ident[offset]=addr>>8;x.Adress_Ident[offset+1]=addr&255;reject(x);
    }
    const x=copy(objFullSensors);delete x.IdentityRead;delete x.MeasurementRead;delete x.CANRead;delete x.VDCRead;
    reject({...x,version:1});reject({...x,version:2,capture:"active"});
})()`,objBrowserContext);
console.log("3.8.0 SenOscRead fixed/legacy byte mapping, six/four channels, one genuine sample, reset, timestamps and strict bounds passed");

vm.runInContext(`(async()=>{
    for(const [raw,addresses,total] of [[objFullSensors,[29,30,31,51,52],212],
        [objLegacySensors,[0x600,0x608,0x640,0x646,0x64c,0x652],283]]){
        const calls=[],progress=[],cmd=createDiagnosticSimulator(raw),ini=parseIni("");
        const iso=new TFormISO(async(n,o,a,source)=>{calls.push([n,o[2]*256+o[3],source]);return cmd(n,o,a,source);});
        const b={...raw};delete b.SensorRead;
        const x=await readECUSensorCapture(iso,b,()=>true,(a,z)=>progress.push([a,z]));
        if(JSON.stringify(calls)!==JSON.stringify(addresses.map(a=>[0x6f,a,"SensorRead"]))||
            progress.at(-1).join(",")!==addresses.length+","+addresses.length||
            x.capturedAt!==b.capturedAt||x.IdentityRead!==b.IdentityRead||x.MeasurementRead!==b.MeasurementRead||x.CANRead!==b.CANRead||x.VDCRead!==b.VDCRead)
            throw Error("SenOscRead exact wire plan");
        for(const k of Object.keys(raw.SensorRead).filter(k=>Array.isArray(raw.SensorRead[k])))
            if(JSON.stringify(x.SensorRead[k])!==JSON.stringify(raw.SensorRead[k]))throw Error("SensorRead raw "+k);
        if(await cmd(0x6f,Uint8Array.of(0,0,0,7),new Array(257),"SensorRead"))throw Error("unread address");
        calls.length=0;const d=await acquireDiagnosticSnapshot(iso,raw,ini);
        if(calls.length!==total||d.sensorCapturedAt!==raw.SensorRead.capturedAt||d.vdcCapturedAt!==raw.VDCRead.capturedAt||
            d.capturedAt!==raw.capturedAt||d.objSensOsc.SenOscData[4]!==20)throw Error("combined replay");
        const only={...raw};delete only.VDCRead;delete only.CANRead;delete only.MeasurementRead;delete only.IdentityRead;
        let page=4;const session=createDiagnosticSession(only,()=>ini,()=>{},()=>{},()=>page);
        const p=await session.T1.fnCycle();if(!p?.bCapturedSensors||p.objSensOsc.SenOscData[4]!==20)throw Error("sensor-only replay");
        page=7;if(await session.T1.fnCycle()!==null)throw Error("sensor-only ConfigOsc must not run");
    }
})()`,objBrowserContext).then(()=>console.log("3.8.0 exact passive 5/6 RAM requests, simulator raw replies, combined replay, measurement-page gating passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    for(const raw of [objFullSensors,objLegacySensors]){
        const b={...raw};delete b.SensorRead;
        let n=0,ok=true;
        const iso={readRAMBlock:async()=>{n++;return n===2?[1]:new Array(8).fill(0);}};
        try{await readECUSensorCapture(iso,b);}catch(_){ok=false;}
        if(ok||n!==2||b.SensorRead)throw Error("partial sensor read");
        n=0;ok=true;
        try{await readECUSensorCapture({readRAMBlock:async()=>{n++;return new Array(8).fill(0);}},b,()=>n<1);}catch(_){ok=false;}
        if(ok||n!==1||b.SensorRead)throw Error("cancel sensor read");
    }
    for(const [read,section,adr] of [[readECUMeasurementCapture,"MeasurementRead",0x400],
        [readECUCANCapture,"CANRead",0x500],[readECUVDCCapture,"VDCRead",0x440]]){
        const b=JSON.parse(JSON.stringify(objLegacySensors));delete b.MeasurementRead;delete b.CANRead;delete b.VDCRead;
        b.Adress_Ident[63]=adr>>8;b.Adress_Ident[64]=adr&255;
        let n=0,ok=true;try{await read({readRAMBlock:async()=>{n++;return new Array(8).fill(0);}},b);}catch(_){ok=false;}
        if(ok||n||b[section])throw Error("reverse-order overlap "+section);
    }
})()`,objBrowserContext).then(()=>console.log("3.8.0 partial/cancel, immutable base and reverse-order overlap guards passed")).catch(e=>{console.error(e);process.exitCode=1;});


vm.runInContext(`(async()=>{
    for(const raw of [objFullSensors,objLegacySensors]){
        const cmd=createDiagnosticSimulator(raw),ini=parseIni("");
        let state={strState:"closed",Com_Connected_F:false},captures=[],calls=[],gate=null,hold=false,fail=false,changed=false,nBusy=0;
        const first=ECUSensorReadPlan(raw)[0].nAddress;
        const link={View:()=>state,Baudrate:()=>true,Open:async()=>{state={strState:"open",Com_Connected_F:false};return true;},
            Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
            Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
            Command:async(c,o,a,source)=>{
                if(++nBusy!==1)throw Error("overlapped transport");const adr=o[2]*256+o[3];calls.push([c,adr,source]);
                try{if(source==="SensorRead"){if(hold)await new Promise(r=>gate=r);if(fail){a[1]=1;return true;}}
                    const ok=await cmd(c,o,a,source);if(changed&&source==="SensorRead"&&adr===first)a[3]=85;return ok;
                }finally{nBusy--;}
            }};
        const live=new TLiveDiagnostic(link,()=>{},a=>captures.push(a),10);
        const until=async f=>{for(let i=0;i<1500;i++){if(f())return;await new Promise(r=>setTimeout(r,2));}throw Error("wait timeout");};
        try{
            await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            if(live.ReadSensors())throw Error("VDC without full");
            if(!live.ReadFull(true))throw Error("full start");await until(()=>live.bFullFrozen);
            const base=live.objCapture;calls=[];
            if(!live.ReadSensors()||live.objCapture||!live.ViewState().bSensorBusy||live.ReadSensors()||
                live.ReadVDC()||live.ReadMeasurements()||live.ReadCAN()||live.ReadFull()||live.ResumeActive())throw Error("VDC reservation");
            await until(()=>live.bFullFrozen);
            if(!live.objCapture.SensorRead||live.nFullTotal!==ECUSensorReadPlan(raw).length||live.nFullDone!==ECUSensorReadPlan(raw).length||calls.length!==ECUSensorReadPlan(raw).length||
                live.objCapture.capturedAt!==base.capturedAt||live.objCapture.IdentityRead!==base.IdentityRead||!live.T1.Terminated)
                throw Error("VDC frozen");
            const firstSensor=live.objCapture.SensorRead;await new Promise(r=>setTimeout(r,120));if(calls.length!==ECUSensorReadPlan(raw).length)throw Error("polling frozen");
            calls=[];if(!live.ReadCAN())throw Error("CAN after VDC");await until(()=>live.bFullFrozen);
            if(calls.length!==8||live.objCapture.SensorRead!==firstSensor||!live.objCapture.CANRead)throw Error("CAN after VDC preservation");
            calls=[];if(!live.ReadMeasurements())throw Error("AGS after VDC");await until(()=>live.bFullFrozen);
            if(calls.length!==8||live.objCapture.SensorRead!==firstSensor||!live.objCapture.MeasurementRead)throw Error("AGS after VDC preservation");
            calls=[];if(!live.ReadVDC())throw Error("VDC after sensors");await until(()=>live.bFullFrozen);
            if(calls.length!==6||live.objCapture.SensorRead!==firstSensor||!live.objCapture.VDCRead)throw Error("VDC after sensors preservation");
            const firstVDC=live.objCapture.VDCRead;
            const firstMeasurement=live.objCapture.MeasurementRead,firstCAN=live.objCapture.CANRead;changed=true;calls=[];
            if(!live.ReadSensors())throw Error("repeat VDC");await until(()=>live.bFullFrozen);
            if(calls.length!==ECUSensorReadPlan(raw).length||live.objCapture.SensorRead.Wheel0_Speed[2]!==85||
                firstSensor.Wheel0_Speed[2]!==raw.SensorRead.Wheel0_Speed[2]||live.objCapture.MeasurementRead!==firstMeasurement||
                live.objCapture.CANRead!==firstCAN||live.objCapture.VDCRead!==firstVDC)throw Error("independent VDC update");
            if(!live.ResumeActive())throw Error("resume");await until(()=>live.objCapture?.version===2);
            if(live.ReadSensors()||live.objCapture.SensorRead||live.objCapture.CANRead||live.objCapture.MeasurementRead)throw Error("stale after resume");
            live.ReadFull();await until(()=>live.bFullFrozen);hold=true;live.ReadSensors();await until(()=>gate);
            const len=captures.length;await live.Stop();gate();gate=null;await new Promise(r=>setTimeout(r,120));
            if(live.objCapture||live.objSensorBase||live.bFullBusy||captures.length!==len)throw Error("late VDC publish");
            hold=false;fail=true;await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            live.ReadFull();await until(()=>live.bFullFrozen);live.ReadSensors();await until(()=>live.strState==="idle");
            if(live.objCapture||live.objSensorBase||!live.strError)throw Error("failed VDC published");
        }finally{if(gate)gate();await live.Stop();}
    }
})()`,objBrowserContext).then(()=>console.log("3.8.0 live SensorRead reservation, independent sequence and shared identity, repeated measurement, pause/resume and stop/failure reset passed")).catch(e=>{console.error(e);process.exitCode=1;});

{
    vm.runInContext(`(async()=>{
        const map=new Map(),handlers=new Map();
        const $=id=>{if(!map.has(id))map.set(id,{value:"",disabled:false,textContent:"",checked:false,style:{}});return map.get(id);};
        const nodes=new Map();
        const elCurrent={querySelector:q=>{const id=q.match(/data-component="([^"]+)"/)[1];
            if(!nodes.has(id)){const input={checked:false,disabled:false};nodes.set(id,{querySelector:()=>input,style:{},disabled:false});}
            return nodes.get(id);}};
        const document={hidden:false,addEventListener(){}};
        const EventRegistry={register:(form,name,fn)=>handlers.set(form+"."+name,fn)};
        let state={strState:"closed",Com_Connected_F:false},stateFn=()=>{},opened=0,download,refreshes=0;
        const api=Function("$","elCurrent","document","EventRegistry","ViewUSBComLink","Com_Baudrate","Com_Init","Com_InitBlock","Com_Close","Com_Link_Command","downloadBinary","recordRefresh", 
            'let strCurrent="Form1",objIni=parseIni(""),objRawSnapshot={},objLiveCaptureForReview=null,nSnapshotGeneration=0,objErrorForm={objData:{}},bSerialAvailable=true,bUSBReadBusy=false,fnRefreshLiveUI=()=>{},fnChoicePortShow=()=>{},fnLiveUSBState=()=>{};'+
            'const usbState=s=>fnLiveUSBState(s),usbClear=()=>{},status=()=>{},fnRefreshSKUReview=()=>{},stopDiagnosticCycle=()=>{},refreshMainDiagnostic=()=>recordRefresh(),lifecycle=()=>{};'+
            'function synchronizeConfiguration(){return ()=>{}} function show(){strCurrent=$("forms").value;if(strCurrent==="ChoicePort")fnChoicePortShow();fnRefreshLiveUI();}'+strLiveUI+
            ';return {objLive,show,getData:()=>objErrorForm.objData};');
        const set=s=>{state={...state,...s};stateFn(state);};
        $("usbBaud").value="38400";$("usbCode").value="42";$("errorTag").value="0";$("liveActiveOnly").checked=true;
        const ret=api($,elCurrent,document,EventRegistry,()=>state,()=>true,
            async opts=>{opened++;stateFn=opts.fnState;set({strState:"open"});return true;},
            async()=>{set({strState:"connected",Com_Connected_F:true,objIdent:objLegacySensors.objIdentification});return true;},
            async()=>{set({strState:"closed",Com_Connected_F:false,objIdent:null});return true;},
            createDiagnosticSimulator(objLegacySensors),(name,b)=>{download={name,raw:JSON.parse(new TextDecoder().decode(b))};},()=>refreshes++);
        handlers.get("Form1.BtnStartClick")();if(opened||$("forms").value!=="ChoicePort")throw Error("start must first show ChoicePort");
        if(!nodes.get("RB_A2").querySelector().checked||!nodes.get("RB_A4").querySelector().disabled)throw Error("ChoicePort adapter");
        nodes.get("RB_S1").querySelector().checked=false;nodes.get("RB_S3").querySelector().checked=true;
        handlers.get("ChoicePort.Button1Click")();if($("usbBaud").value!=="100000"||$("forms").value!=="Form1")throw Error("ChoicePort speed");
        handlers.get("Form1.BtnStartClick")();if(opened!==1||!$("errorSnapshot").disabled||!$("usbOpen").disabled)throw Error("physical start / exclusivity");
        for(let n=0;n<500&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.objCapture||$("liveSave").disabled||$("liveErrors").disabled||!ret.getData().bActiveOnly)throw Error("present capture");
        $("liveSave").onclick();if(download?.raw.version!==2||!download.name.endsWith(".json"))throw Error("export");
        if($("liveFullIdentity").disabled||$("liveFull").disabled||!$("liveResume").disabled||!$("liveMeasurements").disabled||!$("liveCAN").disabled||!$("liveVDC").disabled)throw Error("full button initial state");
        $("liveFullIdentity").onclick();
        if(!$("liveSave").disabled||!$("liveFullIdentity").disabled||!$("liveFull").disabled||$("liveProgress").hidden||ret.getData().bActiveOnly)throw Error("capture UI reservation");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSave").disabled||$("liveResume").disabled||!$("liveProgress").hidden||
            !$("liveErrors").textContent.includes("пассивные")||!ret.getData().bCapturedFull||!ret.getData().bLegacyCaptured||ret.objLive.nFullTotal!==255||!ret.getData().bExtendedIdentity)throw Error("full UI result");
        $("liveSave").onclick();if(download.raw.version!==4||!download.raw.IdentityRead||download.raw.DumpEPROM.length!==1024||download.raw.RAMConfig.length!==768||download.raw.Adress_Ident.length!==128||download.raw.ResetVector.length!==8)throw Error("full UI export");
        if($("liveMeasurements").disabled||ret.getData().bCapturedMeasurements)throw Error("measurement button after full capture");
        const base=ret.objLive.objCapture;
        $("liveMeasurements").onclick();
        if(!$("liveMeasurements").disabled||!$("liveSave").disabled||!$("liveFull").disabled||!$("liveResume").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==8||ret.objLive.objCapture||ret.getData().bCapturedFull)throw Error("sample pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveMeasurements").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==8||!ret.getData().bCapturedMeasurements||!ret.getData().bExtendedIdentity||
            ret.objLive.objCapture.capturedAt!==base.capturedAt||ret.objLive.objCapture.IdentityRead!==base.IdentityRead)throw Error("sample UI result");
        $("liveSave").onclick();
        if(!download.raw.MeasurementRead||!download.raw.IdentityRead||download.raw.version!==4||
            !download.name.includes(download.raw.MeasurementRead.capturedAt.replace(/[:.]/g,"-")))throw Error("sample JSON export");
        if($("liveCAN").disabled||ret.getData().bCapturedCAN)throw Error("CAN button after full and AGS");
        const measured=ret.objLive.objCapture;
        $("liveCAN").onclick();
        if(!$("liveCAN").disabled||!$("liveMeasurements").disabled||!$("liveSave").disabled||!$("liveResume").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==8||ret.objLive.objCapture)throw Error("CAN pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveCAN").disabled||$("liveMeasurements").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==8||!ret.getData().bCapturedCAN||!ret.getData().bCapturedMeasurements||
            ret.objLive.objCapture.MeasurementRead!==measured.MeasurementRead)throw Error("CAN UI result");
        $("liveSave").onclick();
        if(!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("CAN JSON export");
        if($("liveSensors").disabled||$("liveVDC").disabled||ret.getData().bCapturedVDC)throw Error("VDC button after other reads");
        const recorded=ret.objLive.objCapture;
        $("liveVDC").onclick();
        if(!$("liveVDC").disabled||!$("liveCAN").disabled||!$("liveMeasurements").disabled||!$("liveSave").disabled||
            !$("liveResume").disabled||$("liveProgress").hidden||$("liveProgress").max!==6||ret.objLive.objCapture)throw Error("VDC pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveVDC").disabled||$("liveCAN").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==6||!ret.getData().bCapturedVDC||!ret.getData().bCapturedCAN||!ret.getData().bCapturedMeasurements||
            ret.objLive.objCapture.CANRead!==recorded.CANRead||ret.objLive.objCapture.MeasurementRead!==recorded.MeasurementRead||
            ret.getData().objMeasurements.PS_CAN_SA!==215||ret.getData().objFirmware.V_PO_STM!==11)throw Error("VDC UI result");
        $("liveSave").onclick();
        if(!download.raw.VDCRead||!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("VDC JSON export");
        const vdc=ret.objLive.objCapture;
        $("liveSensors").onclick();
        if(!$("liveSensors").disabled||!$("liveVDC").disabled||!$("liveSave").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==6)throw Error("sensor pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSensors").disabled||$("liveSave").disabled||
            !ret.getData().bCapturedSensors||ret.getData().objSensOsc.SenOscData[4]!==20||
            ret.objLive.objCapture.VDCRead!==vdc.VDCRead)throw Error("sensor UI result");
        $("liveSave").onclick();
        if(!download.raw.SensorRead||!download.raw.VDCRead||!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead)
            throw Error("sensor JSON export");
        $("liveErrors").onclick();if($("forms").value!=="FormError")throw Error("FormError navigation");
        $("liveResume").onclick();if(!$("liveSave").disabled||(ret.getData().bCapturedFull||ret.getData().bExtendedIdentity||ret.getData().bCapturedMeasurements||ret.getData().bCapturedCAN||ret.getData().bCapturedVDC||ret.getData().bCapturedSensors)||!$("liveSensors").disabled||!$("liveMeasurements").disabled||!$("liveCAN").disabled||!$("liveVDC").disabled)throw Error("resume reset");
        for(let n=0;n<1000&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.objLive.objCapture?.version!==2||!ret.getData().bActiveOnly)throw Error("active resume");
        handlers.get("Form1.BtnStopClick")();for(let n=0;n<100&&ret.objLive.strState!=="idle";n++)await new Promise(r=>setTimeout(r,2));
        if($("errorSnapshot").disabled||!$("liveSave").disabled||ret.getData().bActiveOnly||!refreshes)throw Error("reset / offline reenabled");
    })()`,objBrowserContext).then(()=>console.log("3.8.0 actual sensor UI button, reservation, five-section export, resume and clearing passed")).catch(e=>{console.error(e);process.exitCode=1;});
}

// 3.9.0 — bounded cyclic SenOscRead (T1 owns history; T2 only presents).
for(const [key,file] of [["objFullSensorOsc","diagnostic-usb-full-sensor-osc-demo.json"],["objLegacySensorOsc","diagnostic-usb-legacy6-sensor-osc-demo.json"]])
    objBrowserContext[key]=JSON.parse(fs.readFileSync(path.join(__dirname,"../examples",file),"utf8"));
vm.runInContext(`(()=>{
    const ini=parseIni(""),copy=d=>JSON.parse(JSON.stringify(d));
    const reject=d=>{let ok=false;try{loadDiagnosticSnapshot(d,ini);}catch(_){ok=true;}if(!ok)throw Error("invalid SensorHistory accepted");};
    for(const raw of [objFullSensorOsc,objLegacySensorOsc]){
        const d=loadDiagnosticSnapshot(raw,ini),f=new TForm1();f.objData=d;
        const n=raw.version===3?6:4,osc=f.SensOsc();
        if(!d.bCapturedSensorHistory||!d.bCapturedSensors||d.nSensorDropped!==0||
            d.sensorHistoryStartedAt!==raw.SensorHistory.arrFrames[0].startedAt||d.sensorCapturedAt!==raw.SensorRead.capturedAt||
            d.vdcCapturedAt!==raw.VDCRead.capturedAt||d.canCapturedAt!==raw.CANRead.capturedAt||d.measurementCapturedAt!==raw.MeasurementRead.capturedAt||
            !d.bExtendedIdentity||osc.nFrames!==12||osc.nChannels!==n||
            osc.objFields.Label78.Caption!=="21"||osc.objFields.Label71.Caption!=="0.41"||
            osc.arrSeries.find(s=>s.nChannel===5).arrValues.join(",")!==Array.from({length:12},(_,i)=>20+2*i).join(",")||
            osc.arrSeries.find(s=>s.nChannel===1).arrValues.join(",")!==Array.from({length:12},(_,i)=>10+i).join(",")||
            f.SensOsc([false,true,true,true,true,true]).arrSeries.some(s=>s.nChannel===1||s.nChannel===5)||
            !f.ViewMeasurementStatus().includes("12 отсч.")||!f.ViewMeasurementStatus().includes(raw.SensorRead.capturedAt))
            throw Error("recorded SenOscRead history");
        const x=copy(raw);delete x.SensorHistory;f.objData=loadDiagnosticSnapshot(x,ini);
        if(f.SensOsc().nFrames!==1||f.objData.bCapturedSensorHistory)throw Error("3.8.0 compatibility");
        delete x.SensorRead;f.objData=loadDiagnosticSnapshot(x,ini);
        if(f.SensOsc().nFrames||f.objData.bCapturedSensors)throw Error("old snapshot reset");
        for(const mutate of [x=>delete x.SensorRead,x=>x.SensorHistory.arrFrames[0].Wheel0_Speed.pop(),
            x=>x.SensorHistory.arrFrames[0].Wheel0_Speed[0]=256,x=>x.SensorHistory.arrFrames[0].extra=[],
            x=>x.SensorHistory.arrFrames[1]=null,x=>x.SensorHistory.arrFrames.reverse(),
            x=>x.SensorHistory.arrFrames[0].startedAt="1999-01-01T00:00:00Z",x=>x.SensorHistory.arrFrames[0].capturedAt="2000-01-01T00:00:32Z",
            x=>x.SensorRead.startedAt="2000-01-01T00:00:19Z",x=>x.SensorHistory.version=2,x=>x.SensorHistory.nDropped=-1,
            x=>x.SensorHistory.nDropped=1,x=>x.SensorHistory.arrFrames=Array(256).fill(x.SensorRead),x=>x.SensorHistory.unknown=true,
            x=>x.SensorHistory.arrFrames={},x=>x.SensorHistory=null]){
            const z=copy(raw);mutate(z);reject(z);
        }
        const y=copy(raw);delete y.SensorRead;delete y.IdentityRead;delete y.MeasurementRead;delete y.CANRead;delete y.VDCRead;
        reject({...y,version:2,capture:"active"});reject({...y,version:1});
    }
})()`,objBrowserContext);
console.log("3.9.0 raw timestamped history, actual 4/6 channel arrays and fields, old snapshots, strict history bounds/order passed");

vm.runInContext(`(async()=>{
    for(const raw of [objFullSensorOsc,objLegacySensorOsc]){
        const cmd=createDiagnosticSimulator(raw),calls=[],ini=parseIni("");
        const iso=new TFormISO(async(n,o,a,source)=>{calls.push([n,o[2]*256+o[3],source]);return cmd(n,o,a,source);});
        const expected=ECUSensorReadPlan(raw).map(r=>[0x6f,r.nAddress,"SensorRead"]);
        const b=await readECUSensorStreamCapture(iso,raw);
        if(JSON.stringify(calls)!==JSON.stringify(expected)||b.SensorHistory.arrFrames.length!==12||
            b.SensorHistory.arrFrames[11].capturedAt!==raw.SensorRead.capturedAt||
            b.VDCRead!==raw.VDCRead||b.IdentityRead!==raw.IdentityRead||b.MeasurementRead!==raw.MeasurementRead||b.CANRead!==raw.CANRead||
            raw.SensorHistory.arrFrames.length!==11)throw Error("append complete sample");
        // 255 prior frames, each with an ordered timestamp, plus the current frame.
        const copy=x=>JSON.parse(JSON.stringify(x)),first=copy(raw.SensorHistory.arrFrames[0]);
        const full={...raw,SensorHistory:{version:1,nDropped:0,arrFrames:Array.from({length:255},(_,i)=>{
            const f=copy(first);f.capturedAt=f.startedAt;f.W0_Gap_Value[0]=i;return f;
        })}};
        calls.length=0;const next=await readECUSensorStreamCapture(iso,full);
        if(calls.length!==expected.length||next.SensorHistory.nDropped!==1||next.SensorHistory.arrFrames.length!==255||
            next.SensorHistory.arrFrames[0].W0_Gap_Value[0]!==1||full.SensorHistory.nDropped!==0||full.SensorHistory.arrFrames[0].W0_Gap_Value[0]!==0||
            loadDiagnosticSnapshot(next,ini).objSensOsc.arrHistory.length!==255)throw Error("rolling retention");
        calls.length=0;const again=await readECUSensorStreamCapture(iso,next);
        if(again.SensorHistory.nDropped!==2||again.SensorHistory.arrFrames[0].W0_Gap_Value[0]!==2)throw Error("second rollover");
        const shot=await readECUSensorCapture(iso,again);
        if(shot.SensorHistory!==undefined||loadDiagnosticSnapshot(shot,ini).objSensOsc.arrHistory.length)throw Error("one-shot clears history");
        const newStream=await readECUSensorStreamCapture(iso,shot);
        if(newStream.SensorHistory.arrFrames.length||newStream.SensorHistory.nDropped)throw Error("one-shot not counted as stream");
        const before=JSON.stringify(next);let n=0,ok=true;
        try{await readECUSensorStreamCapture({readRAMBlock:async()=>{n++;return n===2?[1]:new Array(8).fill(0);}},next);}catch(_){ok=false;}
        if(ok||n!==2||JSON.stringify(next)!==before)throw Error("partial sample appended");
        n=0;ok=true;try{await readECUSensorStreamCapture({readRAMBlock:async()=>{n++;return new Array(8).fill(0);}},next,()=>n<1);}catch(_){ok=false;}
        if(ok||n!==1||JSON.stringify(next)!==before)throw Error("cancelled sample appended");
    }
})()`,objBrowserContext).then(()=>console.log("3.9.0 complete-sample append, exact 5/6 read requests, 256-frame rolling limit, one-shot isolation, short reply/cancel passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    for(const [raw,total] of [[objFullSensorOsc,212],[objLegacySensorOsc,283]]){
        const cmd=createDiagnosticSimulator(raw),calls=[],ini=parseIni("");
        const iso=new TFormISO(async(n,o,a,source)=>{calls.push([n,o[2]*256+o[3],source]);return cmd(n,o,a,source);});
        const d=await acquireDiagnosticSnapshot(iso,raw,ini);
        if(calls.length!==total||d.objSensOsc.arrHistory.length!==11||d.sensorCapturedAt!==raw.SensorRead.capturedAt||
            d.sensorHistoryStartedAt!==raw.SensorHistory.arrFrames[0].startedAt||
            d.objSensOsc.arrHistory[0][4]!==20||d.objSensOsc.SenOscData[4]!==42)throw Error("history replay");
        calls.length=0;let page=4;
        const session=createDiagnosticSession(raw,()=>ini,()=>{},()=>{},()=>page);
        const a=await session.T1.fnCycle(),b=await session.T1.fnCycle();
        if(a.objSensOsc.arrHistory.length!==11||JSON.stringify(a.objSensOsc)!==JSON.stringify(b.objSensOsc))throw Error("offline repeat synthesized frames");
        page=5;if(await session.T1.fnCycle()!==null)throw Error("page gate");
        const bad=JSON.parse(JSON.stringify(raw));bad.SensorHistory.arrFrames[0].Wheel0_Speed.pop();
        let ok=true;try{await acquireDiagnosticSnapshot(iso,bad,ini);}catch(_){ok=false;}
        if(ok||calls.length)throw Error("invalid history must fail before any replay request");
        ok=true;try{createDiagnosticSimulator(bad);}catch(_){ok=false;}
        if(ok)throw Error("invalid history simulator");
    }
})()`,objBrowserContext).then(()=>console.log("3.9.0 stored history offline replay without fake frames or additional historical requests, pre-request validation passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    for(const raw of [objFullSensorOsc,objLegacySensorOsc]){
        const cmd=createDiagnosticSimulator(raw),ini=parseIni(""),plan=ECUSensorReadPlan(raw);
        let state={strState:"closed",Com_Connected_F:false},captures=[],calls=[],gate=null,nFrames=0,holdAt=0,fail=false,nBusy=0;
        const link={View:()=>state,Baudrate:()=>true,Open:async()=>{state={strState:"open",Com_Connected_F:false};return true;},
            Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
            Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
            Command:async(c,o,a,source)=>{
                if(++nBusy!==1)throw Error("overlapped transport");const adr=o[2]*256+o[3];calls.push([c,adr,source]);
                try{
                    if(source==="SensorRead"){
                        if(adr===plan[0].nAddress){
                            nFrames++;
                            if(holdAt===nFrames)await new Promise(r=>gate=r);
                        }
                        if(fail){a[1]=1;return true;}
                    }
                    const ok=await cmd(c,o,a,source);
                    if(source==="SensorRead"&&adr===plan[0].nAddress)a[1]=nFrames&255;
                    return ok;
                }finally{nBusy--;}
            }};
        const live=new TLiveDiagnostic(link,()=>{},a=>captures.push(a),10);
        const until=async f=>{for(let i=0;i<1800;i++){if(f())return;await new Promise(r=>setTimeout(r,2));}throw Error("wait timeout");};
        try{
            await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            if(live.StartSensorOsc())throw Error("stream before full");
            live.ReadFull(true);await until(()=>live.bFullFrozen);live.ReadVDC();await until(()=>live.bFullFrozen);
            live.ReadSensors();await until(()=>live.bFullFrozen);
            const base=live.objCapture;nFrames=0;calls=[];holdAt=4;
            if(!live.StartSensorOsc()||live.objCapture.SensorRead||live.ViewState().strSensorState!=="running"||
                live.StartSensorOsc()||live.ReadFull()||live.ReadCAN()||live.ReadMeasurements()||live.ReadVDC()||live.ReadSensors()||live.ResumeActive()||live.ClearSensorOsc())
                throw Error("stream reservation");
            await until(()=>gate);
            if(!live.PauseSensorOsc()||live.ViewState().strSensorState!=="pausing"||live.bFullFrozen||live.PauseSensorOsc()||live.ReadFull())throw Error("pause pending");
            gate();gate=null;await until(()=>live.bFullFrozen);
            const paused=live.objCapture;
            if(calls.length!==4*plan.length||paused.SensorHistory.arrFrames.length!==3||
                paused.SensorHistory.arrFrames.map(x=>x.Wheel0_Speed[0]).join(",")!=="1,2,3"||
                paused.SensorRead.Wheel0_Speed[0]!==4||paused.VDCRead!==base.VDCRead||paused.IdentityRead!==base.IdentityRead||
                live.strSensorState!=="idle"||live.objSensorStream||!live.T1.Terminated)throw Error("pause retained every T1 frame");
            await new Promise(r=>setTimeout(r,120));if(calls.length!==4*plan.length)throw Error("paused wire activity");
            holdAt=0;calls=[];
            if(!live.StartSensorOsc())throw Error("resume stream");
            await until(()=>nFrames>=6&&!live.T1.objPending&&live.T1.nTimer!==null);
            const completed=nFrames;
            if(!live.PauseSensorOsc())throw Error("pause between frames");
            await until(()=>live.bFullFrozen);
            if(calls.length!==(completed-4)*plan.length||live.objCapture.SensorHistory.arrFrames.length!==completed-1||
                paused.SensorHistory.arrFrames.length!==3)throw Error("resume append / between-frame pause");
            const history=live.objCapture.SensorHistory;calls=[];
            if(!live.ReadCAN())throw Error("CAN after paused stream");await until(()=>live.bFullFrozen);
            if(live.objCapture.SensorHistory!==history||calls.length!==8)throw Error("CAN preserved history");
            if(!live.ClearSensorOsc()||live.objCapture.SensorHistory||live.objCapture.SensorRead||!live.objCapture.CANRead)throw Error("clear only sensor");
            calls=[];holdAt=nFrames+1;
            if(!live.StartSensorOsc())throw Error("restart clear");await until(()=>gate);
            if(live.objCapture.SensorHistory||live.objCapture.SensorRead)throw Error("stale frame after clear");
            const len=captures.length;await live.Stop();gate();gate=null;await new Promise(r=>setTimeout(r,120));
            if(live.objCapture||live.objSensorStream||live.strSensorState!=="idle"||captures.length!==len||calls.length!==1)throw Error("late publish after stop");
            holdAt=0;fail=false;await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            live.ReadFull();await until(()=>live.bFullFrozen);fail=true;
            live.StartSensorOsc();await until(()=>live.strState==="idle");
            if(live.objCapture||live.objSensorStream||live.strSensorState!=="idle"||!live.strError)throw Error("failure reset");
        }finally{if(gate)gate();await live.Stop();}
    }
})()`,objBrowserContext).then(()=>console.log("3.9.0 live continuous T1 history despite coalesced T2, exclusive operations, in-flight and between-frame pause, resume, clear, stop/failure passed")).catch(e=>{console.error(e);process.exitCode=1;});


{
    vm.runInContext(`(async()=>{
        const map=new Map(),handlers=new Map();
        const $=id=>{if(!map.has(id))map.set(id,{value:"",disabled:false,textContent:"",checked:false,style:{}});return map.get(id);};
        const nodes=new Map();
        const elCurrent={querySelector:q=>{const id=q.match(/data-component="([^"]+)"/)[1];
            if(!nodes.has(id)){const input={checked:false,disabled:false};nodes.set(id,{querySelector:()=>input,style:{},disabled:false});}
            return nodes.get(id);}};
        const document={hidden:false,addEventListener(){}};
        const EventRegistry={register:(form,name,fn)=>handlers.set(form+"."+name,fn)};
        let state={strState:"closed",Com_Connected_F:false},stateFn=()=>{},opened=0,download,refreshes=0;
        const api=Function("$","elCurrent","document","EventRegistry","ViewUSBComLink","Com_Baudrate","Com_Init","Com_InitBlock","Com_Close","Com_Link_Command","downloadBinary","recordRefresh", 
            'let strCurrent="Form1",objIni=parseIni(""),objRawSnapshot={},objLiveCaptureForReview=null,nSnapshotGeneration=0,objErrorForm={objData:{}},bSerialAvailable=true,bUSBReadBusy=false,fnRefreshLiveUI=()=>{},fnChoicePortShow=()=>{},fnLiveUSBState=()=>{};'+
            'const usbState=s=>fnLiveUSBState(s),usbClear=()=>{},status=()=>{},fnRefreshSKUReview=()=>{},stopDiagnosticCycle=()=>{},refreshMainDiagnostic=()=>recordRefresh(),lifecycle=()=>{};'+
            'function synchronizeConfiguration(){return ()=>{}} function show(){strCurrent=$("forms").value;if(strCurrent==="ChoicePort")fnChoicePortShow();fnRefreshLiveUI();}'+strLiveUI+
            ';return {objLive,show,getData:()=>objErrorForm.objData};');
        const set=s=>{state={...state,...s};stateFn(state);};
        $("usbBaud").value="38400";$("usbCode").value="42";$("errorTag").value="0";$("liveActiveOnly").checked=true;
        const ret=api($,elCurrent,document,EventRegistry,()=>state,()=>true,
            async opts=>{opened++;stateFn=opts.fnState;set({strState:"open"});return true;},
            async()=>{set({strState:"connected",Com_Connected_F:true,objIdent:objLegacySensorOsc.objIdentification});return true;},
            async()=>{set({strState:"closed",Com_Connected_F:false,objIdent:null});return true;},
            createDiagnosticSimulator(objLegacySensorOsc),(name,b)=>{download={name,raw:JSON.parse(new TextDecoder().decode(b))};},()=>refreshes++);
        ret.objLive.nInterval=10;
        handlers.get("Form1.BtnStartClick")();if(opened||$("forms").value!=="ChoicePort")throw Error("start must first show ChoicePort");
        if(!nodes.get("RB_A2").querySelector().checked||!nodes.get("RB_A4").querySelector().disabled)throw Error("ChoicePort adapter");
        nodes.get("RB_S1").querySelector().checked=false;nodes.get("RB_S3").querySelector().checked=true;
        handlers.get("ChoicePort.Button1Click")();if($("usbBaud").value!=="100000"||$("forms").value!=="Form1")throw Error("ChoicePort speed");
        handlers.get("Form1.BtnStartClick")();if(opened!==1||!$("errorSnapshot").disabled||!$("usbOpen").disabled)throw Error("physical start / exclusivity");
        for(let n=0;n<500&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.objCapture||$("liveSave").disabled||$("liveErrors").disabled||!ret.getData().bActiveOnly)throw Error("present capture");
        $("liveSave").onclick();if(download?.raw.version!==2||!download.name.endsWith(".json"))throw Error("export");
        if($("liveFullIdentity").disabled||$("liveFull").disabled||!$("liveResume").disabled||!$("liveMeasurements").disabled||!$("liveCAN").disabled||!$("liveVDC").disabled)throw Error("full button initial state");
        $("liveFullIdentity").onclick();
        if(!$("liveSave").disabled||!$("liveFullIdentity").disabled||!$("liveFull").disabled||$("liveProgress").hidden||ret.getData().bActiveOnly)throw Error("capture UI reservation");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSave").disabled||$("liveResume").disabled||!$("liveProgress").hidden||
            !$("liveErrors").textContent.includes("пассивные")||!ret.getData().bCapturedFull||!ret.getData().bLegacyCaptured||ret.objLive.nFullTotal!==255||!ret.getData().bExtendedIdentity)throw Error("full UI result");
        $("liveSave").onclick();if(download.raw.version!==4||!download.raw.IdentityRead||download.raw.DumpEPROM.length!==1024||download.raw.RAMConfig.length!==768||download.raw.Adress_Ident.length!==128||download.raw.ResetVector.length!==8)throw Error("full UI export");
        if($("liveMeasurements").disabled||ret.getData().bCapturedMeasurements)throw Error("measurement button after full capture");
        const base=ret.objLive.objCapture;
        $("liveMeasurements").onclick();
        if(!$("liveMeasurements").disabled||!$("liveSave").disabled||!$("liveFull").disabled||!$("liveResume").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==8||ret.objLive.objCapture||ret.getData().bCapturedFull)throw Error("sample pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveMeasurements").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==8||!ret.getData().bCapturedMeasurements||!ret.getData().bExtendedIdentity||
            ret.objLive.objCapture.capturedAt!==base.capturedAt||ret.objLive.objCapture.IdentityRead!==base.IdentityRead)throw Error("sample UI result");
        $("liveSave").onclick();
        if(!download.raw.MeasurementRead||!download.raw.IdentityRead||download.raw.version!==4||
            !download.name.includes(download.raw.MeasurementRead.capturedAt.replace(/[:.]/g,"-")))throw Error("sample JSON export");
        if($("liveCAN").disabled||ret.getData().bCapturedCAN)throw Error("CAN button after full and AGS");
        const measured=ret.objLive.objCapture;
        $("liveCAN").onclick();
        if(!$("liveCAN").disabled||!$("liveMeasurements").disabled||!$("liveSave").disabled||!$("liveResume").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==8||ret.objLive.objCapture)throw Error("CAN pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveCAN").disabled||$("liveMeasurements").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==8||!ret.getData().bCapturedCAN||!ret.getData().bCapturedMeasurements||
            ret.objLive.objCapture.MeasurementRead!==measured.MeasurementRead)throw Error("CAN UI result");
        $("liveSave").onclick();
        if(!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("CAN JSON export");
        if($("liveSensors").disabled||$("liveVDC").disabled||ret.getData().bCapturedVDC)throw Error("VDC button after other reads");
        const recorded=ret.objLive.objCapture;
        $("liveVDC").onclick();
        if(!$("liveVDC").disabled||!$("liveCAN").disabled||!$("liveMeasurements").disabled||!$("liveSave").disabled||
            !$("liveResume").disabled||$("liveProgress").hidden||$("liveProgress").max!==6||ret.objLive.objCapture)throw Error("VDC pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveVDC").disabled||$("liveCAN").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==6||!ret.getData().bCapturedVDC||!ret.getData().bCapturedCAN||!ret.getData().bCapturedMeasurements||
            ret.objLive.objCapture.CANRead!==recorded.CANRead||ret.objLive.objCapture.MeasurementRead!==recorded.MeasurementRead||
            ret.getData().objMeasurements.PS_CAN_SA!==215||ret.getData().objFirmware.V_PO_STM!==11)throw Error("VDC UI result");
        $("liveSave").onclick();
        if(!download.raw.VDCRead||!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("VDC JSON export");
        const vdc=ret.objLive.objCapture;
        $("liveSensors").onclick();
        if(!$("liveSensors").disabled||!$("liveVDC").disabled||!$("liveSave").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==6)throw Error("sensor pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSensors").disabled||$("liveSave").disabled||
            !ret.getData().bCapturedSensors||ret.getData().objSensOsc.SenOscData[4]!==42||
            ret.objLive.objCapture.VDCRead!==vdc.VDCRead)throw Error("sensor UI result");
        $("liveSave").onclick();
        if(!download.raw.SensorRead||!download.raw.VDCRead||!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead)
            throw Error("sensor JSON export");
        if($("liveSensorStart").disabled||!$("liveSensorPause").disabled||$("liveSensorClear").disabled)throw Error("stream initial controls");
        if($("liveSensorPeriod").value!=="250"||$("liveSensorPeriod").disabled)throw Error("default period UI");
        $("liveSensorPeriod").value="500";$("liveSensorPeriod").onchange();
        if(ret.objLive.nSensorPeriod!==500)throw Error("period UI selection");
        $("liveSensorPeriod").value="250";$("liveSensorPeriod").onchange();
        $("liveSensorStart").onclick();
        if(!$("liveSensorPeriod").disabled)throw Error("active period UI lock");
        if(!$("liveSensorStart").disabled||$("liveSensorPause").disabled||!$("liveSensorClear").disabled||
            !$("liveSave").disabled||!$("liveFull").disabled||!$("liveFullIdentity").disabled||!$("liveResume").disabled||
            !$("liveCAN").disabled||!$("liveVDC").disabled||!$("liveSensors").disabled||$("liveProgress").hidden)
            throw Error("running controls");
        const oldDownload=download;
        $("liveSave").onclick();if(download!==oldDownload)throw Error("export during stream");
        for(let n=0;n<1000&&(ret.getData().objSensOsc?.arrHistory.length??0)<2;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.getData().bCapturedSensorHistory||ret.getData().objSensOsc.arrHistory.length<2||!ret.getData().bLiveSensorSweep||
            $("liveSensorTiming").hidden||!$("liveSensorTiming").textContent.includes("Гц"))throw Error("screen history and timing");
        $("liveSensorPause").onclick();
        if(!$("liveSensorPause").disabled||!$("liveSave").disabled||!$("liveSensorStart").disabled)throw Error("pause pending controls");
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSensorStart").disabled||$("liveSensorClear").disabled||$("liveSave").disabled||
            !$("liveProgress").hidden||!$("liveSensorStart").textContent.includes("Продолжить"))throw Error("paused controls");
        $("liveSave").onclick();
        const count=download.raw.SensorHistory.arrFrames.length;
        if(Object.hasOwn(download.raw,"bLiveSensorSweep")||count<2||!download.raw.VDCRead||!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("history JSON export");
        $("liveSensorStart").onclick();
        for(let n=0;n<1000&&(ret.getData().objSensOsc?.arrHistory.length??0)<=count;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.getData().objSensOsc.arrHistory.length<=count)throw Error("resume history");
        $("liveSensorPause").onclick();
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        $("liveSensorClear").onclick();
        for(let n=0;n<200&&ret.getData().objSensOsc;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.getData().objSensOsc||ret.getData().bCapturedSensorHistory||!ret.getData().bCapturedVDC||!$("liveSensorClear").disabled||
            $("liveSensorStart").textContent.includes("Продолжить")||$("liveSensorStart").disabled)throw Error("clear only sensor UI");
        $("liveSensorStart").onclick();
        for(let n=0;n<1000&&!ret.getData().bCapturedSensorHistory;n++)await new Promise(r=>setTimeout(r,2));
        $("liveSensorPause").onclick();
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        $("liveErrors").onclick();if($("forms").value!=="FormError")throw Error("FormError navigation");
        $("liveResume").onclick();if(!$("liveSave").disabled||(ret.getData().bCapturedFull||ret.getData().bExtendedIdentity||ret.getData().bCapturedMeasurements||ret.getData().bCapturedCAN||ret.getData().bCapturedVDC||ret.getData().bCapturedSensors||ret.getData().bCapturedSensorHistory)||!$("liveSensorStart").disabled||!$("liveSensorPause").disabled||!$("liveSensorClear").disabled||!$("liveSensors").disabled||!$("liveMeasurements").disabled||!$("liveCAN").disabled||!$("liveVDC").disabled)throw Error("resume reset");
        for(let n=0;n<1000&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.objLive.objCapture?.version!==2||!ret.getData().bActiveOnly)throw Error("active resume");
        handlers.get("Form1.BtnStopClick")();for(let n=0;n<100&&ret.objLive.strState!=="idle";n++)await new Promise(r=>setTimeout(r,2));
        if($("errorSnapshot").disabled||!$("liveSave").disabled||ret.getData().bActiveOnly||!refreshes)throw Error("reset / offline reenabled");
    })()`,objBrowserContext).then(()=>console.log("3.9.0 actual cyclic sensor UI buttons, reservation, pause/export, resume, clearing and active-cycle reset passed")).catch(e=>{console.error(e);process.exitCode=1;});
}

// 4.0.0 — independent LampOscRead runtime flags, read-only, no actuator test.
for(const [key,file] of [["objFullLampFlags","diagnostic-usb-full-lamp-flags-demo.json"],["objLegacyLampFlags","diagnostic-usb-legacy6-lamp-flags-demo.json"]])
    objBrowserContext[key]=JSON.parse(fs.readFileSync(path.join(__dirname,"../examples",file),"utf8"));
vm.runInContext(`(()=>{
    const ini=parseIni(""),copy=d=>JSON.parse(JSON.stringify(d));
    const reject=d=>{let ok=false;try{loadDiagnosticSnapshot(d,ini);}catch(_){ok=true;}if(!ok)throw Error("invalid LampRead accepted");};
    for(const raw of [objFullLampFlags,objLegacyLampFlags]){
        const d=loadDiagnosticSnapshot(raw,ini),f=new TForm1();f.objData=d;
        const flags=DSCFlagFields(d.objDSCFlags),lamp=f.LampOsc();
        if(!d.bCapturedLamp||!d.bCapturedSensorHistory||!d.bCapturedVDC||!d.bCapturedCAN||!d.bCapturedMeasurements||!d.bExtendedIdentity||
            d.lampCapturedAt!==raw.LampRead.capturedAt||d.lampValuesCapturedAt!==raw.LampRead.capturedAt||
            d.objMeasurements.StopPress!==50||d.objMeasurements.BrakeDemand!==100||d.objMeasurements.TrailerPress!==80||
            d.objMeasurements.DSC_Flags5!==raw.CANRead.CAN_VAR4[7]||d.objDSCFlags.DSC_Flags5!==18||
            d.objSensors.DSC_Flags6!==11||d.objSensors.objRuntime.AGS_Err_Hi!==1||d.objSensOsc.arrHistory.length!==11||
            lamp.LampABS.LampState!=="off"||lamp.LampASR.LampState!=="on"||lamp.LampVDC.LampState!=="on"||
            !f.ViewSensorStatus().includes("AGS: калибровка выполнена; SAS: калибровка не выполнена")||
            !f.ViewMeasurementStatus().includes(raw.LampRead.capturedAt)||!f.ViewDSCFlags().includes("DSC_Flags6 = 0x0B")||
            !f.ViewDSCFlags().includes("1 AGS_Calibr_Cmpl")||!f.ViewDSCFlags().includes("0 SAS_Calibr_Cmpl")||
            flags.length!==8||flags[4].arrBits.length!==7||flags[6].arrBits.length||flags[7].arrBits.length||
            flags[0].arrBits.filter(b=>b.bSet).map(b=>b.strBit).join(",")!=="RetarderActive,ABS_Active"||
            flags[6].strHex!=="A5"||flags[7].strHex!=="5A"||latestDiagnosticCaptureAt(raw)!==raw.LampRead.capturedAt)
            throw Error("LampRead source decode and independent flags");
        const later=copy(raw);later.MeasurementRead.startedAt="2000-01-01T00:00:32Z";later.MeasurementRead.capturedAt="2000-01-01T00:00:33Z";
        f.objData=loadDiagnosticSnapshot(later,ini);
        if(f.LampOsc().LampABS.LampState!=="on"||f.LampOsc().LampASR.LampState!=="off"||
            f.objData.objMeasurements.BrakeDemand!==70||f.objData.objSensors.DSC_Flags6!==11||
            f.objData.lampValuesCapturedAt!==later.MeasurementRead.capturedAt||f.objData.lampCapturedAt!==raw.LampRead.capturedAt)
            throw Error("latest lamp/stop pair and independent flag timestamp");
        const old=copy(raw);delete old.LampRead;f.objData=loadDiagnosticSnapshot(old,ini);
        if(f.objData.bCapturedLamp||f.objData.objDSCFlags||f.ViewDSCFlags()||f.objData.objSensors.DSC_Flags6!==undefined||
            f.LampOsc().LampABS.LampState!=="on")throw Error("prior snapshot reset");
        const only=copy(raw);for(const k of ["IdentityRead","MeasurementRead","CANRead","VDCRead","SensorRead","SensorHistory"])delete only[k];
        f.objData=loadDiagnosticSnapshot(only,ini);
        if(!f.objData.bCapturedLamp||f.objData.objSensors.AGS.bConfig||f.objData.objSensors.SAS.bConfig||
            f.objData.objSensors.DSC_Flags6!==11||f.objData.objSensors.objRuntime||f.objData.objMeasurements.DSC_Flags5!==undefined||
            f.LampOsc().LampASR.LampState!=="on")throw Error("lamp-only snapshot");
        for(const mutate of [x=>delete x.LampRead.AdrDSC_Flags,x=>x.LampRead.AdrLamp.pop(),x=>x.LampRead.AdrStop[0]=256,
            x=>x.LampRead.AdrDSC_Flags[0]=null,x=>x.LampRead.extra=1,x=>x.LampRead.startedAt="1999-01-01T00:00:00Z",
            x=>x.LampRead.capturedAt="invalid",x=>x.LampRead.version=2,x=>x.LampRead=null]){
            const x=copy(raw);mutate(x);reject(x);
        }
        reject({...only,version:1});reject({...only,version:2,capture:"active"});
    }
    for(const [offset,addr] of [[113,0],[113,0x18fc],[113,0x480],[113,0x500],[113,0x440],[113,0x600],[113,0x240],
        [43,0x682],[51,0x490]]){
        const x=copy(objLegacyLampFlags);x.Adress_Ident[offset]=addr>>8;x.Adress_Ident[offset+1]=addr&255;reject(x);
    }
})()`,objBrowserContext);
console.log("4.0.0 lamp/stop and 8 raw DSC flag bytes, named bits, independent CAN/runtime/identity, newer sample precedence, strict import and legacy bounds passed");

vm.runInContext(`(async()=>{
    for(const [raw,addresses,total] of [[objFullLampFlags,[2,1,3],215],[objLegacyLampFlags,[0x480,0x490,0x680],286]]){
        const cmd=createDiagnosticSimulator(raw),calls=[],progress=[],ini=parseIni("");
        const iso=new TFormISO(async(n,o,a,source)=>{calls.push([n,o[2]*256+o[3],source]);return cmd(n,o,a,source);});
        const b={...raw};delete b.LampRead;
        const x=await readECULampCapture(iso,b,()=>true,(a,z)=>progress.push([a,z]));
        if(JSON.stringify(calls)!==JSON.stringify(addresses.map(a=>[0x6f,a,"LampRead"]))||progress.at(-1).join(",")!=="3,3"||
            x.SensorHistory!==b.SensorHistory||x.SensorRead!==b.SensorRead||x.MeasurementRead!==b.MeasurementRead||
            x.IdentityRead!==b.IdentityRead||x.CANRead!==b.CANRead||x.VDCRead!==b.VDCRead)throw Error("exact runtime wire plan");
        for(const [key,adr] of [["AdrStop",addresses[0]],["AdrLamp",addresses[1]]]){
            const out=Uint8Array.of(0,0,adr>>8,adr&255),older=new Array(257),newer=new Array(257);
            if(!await cmd(0x6f,out,older)||!await cmd(0x6f,out,newer,"LampRead")||
                older.slice(1,9).join(",")!==raw.MeasurementRead[key].join(",")||
                newer.slice(1,9).join(",")!==raw.LampRead[key].join(","))throw Error("shared register independent samples");
        }
        if(await cmd(0x6f,Uint8Array.of(0,0,0,7),new Array(257),"LampRead"))throw Error("unread source address");
        calls.length=0;const d=await acquireDiagnosticSnapshot(iso,raw,ini);
        if(calls.length!==total||d.lampCapturedAt!==raw.LampRead.capturedAt||d.objMeasurements.BrakeDemand!==100||
            d.objSensOsc.arrHistory.length!==11||d.objSensors.DSC_Flags6!==11||d.measurementCapturedAt!==raw.MeasurementRead.capturedAt)
            throw Error("combined replay "+raw.version);
        const only={...raw};for(const k of ["IdentityRead","MeasurementRead","CANRead","VDCRead","SensorRead","SensorHistory"])delete only[k];
        let page=4;const session=createDiagnosticSession(only,()=>ini,()=>{},()=>{},()=>page);
        const p=await session.T1.fnCycle();
        if(!p?.bCapturedLamp||p.objSensors.DSC_Flags6!==11||p.objMeasurements.BrakeDemand!==100)throw Error("lamp-only page");
        page=7;if(await session.T1.fnCycle()!==null)throw Error("lamp-only ConfigOsc gate");
        // A subsequent measurement reads its own replies; its timestamp is newer.
        calls.length=0;const y=await readECUMeasurementCapture(iso,raw);
        const dq=loadDiagnosticSnapshot(y,ini);
        if(calls.length!==8||y.LampRead!==raw.LampRead||dq.objMeasurements.BrakeDemand!==70||
            dq.objSensors.DSC_Flags6!==11||dq.lampValuesCapturedAt!==y.MeasurementRead.capturedAt)throw Error("measurement after flags");
    }
})()`,objBrowserContext).then(()=>console.log("4.0.0 exact 3 RAM requests, shared source records independent, combined replay, lamp-only gate and reverse read order passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    for(const raw of [objFullLampFlags,objLegacyLampFlags]){
        const b={...raw};delete b.LampRead;
        let n=0,ok=true;
        const iso={readRAMBlock:async()=>{n++;return n===2?[1]:new Array(8).fill(0);}};
        try{await readECULampCapture(iso,b);}catch(_){ok=false;}
        if(ok||n!==2||b.LampRead)throw Error("partial lamp read");
        n=0;ok=true;try{await readECULampCapture({readRAMBlock:async()=>{n++;return new Array(8).fill(0);}},b,()=>n<1);}catch(_){ok=false;}
        if(ok||n!==1||b.LampRead)throw Error("cancel lamp read");
    }
    for(const [read,section,adr] of [[readECUMeasurementCapture,"MeasurementRead",0x400],
        [readECUCANCapture,"CANRead",0x500],[readECUVDCCapture,"VDCRead",0x440],[readECUSensorCapture,"SensorRead",0x600]]){
        const b=JSON.parse(JSON.stringify(objLegacyLampFlags));for(const k of ["MeasurementRead","CANRead","VDCRead","SensorRead","SensorHistory"])delete b[k];
        b.Adress_Ident[113]=adr>>8;b.Adress_Ident[114]=adr&255;
        let n=0,ok=true;try{await read({readRAMBlock:async()=>{n++;return new Array(8).fill(0);}},b);}catch(_){ok=false;}
        if(ok||n||b[section])throw Error("reverse overlap "+section);
    }
})()`,objBrowserContext).then(()=>console.log("4.0.0 incomplete response, cancellation and reverse-order memory overlap rejection before requests passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    for(const raw of [objFullLampFlags,objLegacyLampFlags]){
        const cmd=createDiagnosticSimulator(raw),ini=parseIni(""),plan=ECULampReadPlan(raw);
        let state={strState:"closed",Com_Connected_F:false},captures=[],calls=[],gate=null,hold=false,fail=false,changed=false,nBusy=0;
        const link={View:()=>state,Baudrate:()=>true,Open:async()=>{state={strState:"open",Com_Connected_F:false};return true;},
            Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
            Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
            Command:async(c,o,a,source)=>{
                if(++nBusy!==1)throw Error("overlapped transport");const adr=o[2]*256+o[3];calls.push([c,adr,source]);
                try{
                    if(source==="LampRead"){if(hold)await new Promise(r=>gate=r);if(fail){a[1]=1;return true;}}
                    const ok=await cmd(c,o,a,source);
                    if(changed&&source==="LampRead"&&adr===plan[2].nAddress)a[6]=15;
                    return ok;
                }finally{nBusy--;}
            }};
        const live=new TLiveDiagnostic(link,()=>{},a=>captures.push(a),10);
        const until=async f=>{for(let i=0;i<1800;i++){if(f())return;await new Promise(r=>setTimeout(r,2));}throw Error("wait timeout");};
        try{
            await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            if(live.ReadLamps())throw Error("lamps before full");
            live.ReadFull(true);await until(()=>live.bFullFrozen);
            const base=live.objCapture;calls=[];
            if(!live.ReadLamps()||live.objCapture||!live.ViewState().bLampBusy||
                live.ReadLamps()||live.ReadSensors()||live.ReadCAN()||live.ReadMeasurements()||live.ReadVDC()||live.StartSensorOsc()||live.ReadFull())
                throw Error("lamp reservation");
            await until(()=>live.bFullFrozen);const first=live.objCapture;
            if(calls.length!==3||live.nFullTotal!==3||live.nFullDone!==3||first.IdentityRead!==base.IdentityRead||
                first.LampRead.AdrDSC_Flags[5]!==11||!live.T1.Terminated)throw Error("lamp freeze");
            await new Promise(r=>setTimeout(r,120));if(calls.length!==3)throw Error("paused wire activity");
            live.ReadMeasurements();await until(()=>live.bFullFrozen);
            if(live.objCapture.LampRead!==first.LampRead||loadDiagnosticSnapshot(live.objCapture,ini).objMeasurements.BrakeDemand!==70)
                throw Error("measurement after lamp");
            live.StartSensorOsc();await until(()=>live.objCapture?.SensorHistory);
            if(live.ReadLamps())throw Error("lamp read during sensor stream");
            live.PauseSensorOsc();await until(()=>live.bFullFrozen);
            const recorded=live.objCapture;changed=true;calls=[];
            live.ReadLamps();await until(()=>live.bFullFrozen);
            const d=loadDiagnosticSnapshot(live.objCapture,ini);
            if(calls.length!==3||d.objSensors.DSC_Flags6!==15||d.objMeasurements.BrakeDemand!==100||
                first.LampRead.AdrDSC_Flags[5]!==11||live.objCapture.SensorHistory!==recorded.SensorHistory||
                live.objCapture.MeasurementRead!==recorded.MeasurementRead)throw Error("independent repeated lamp read");
            hold=true;live.ReadLamps();await until(()=>gate);
            const len=captures.length;await live.Stop();gate();gate=null;await new Promise(r=>setTimeout(r,120));
            if(live.objCapture||live.objLampBase||live.bFullBusy||captures.length!==len)throw Error("late lamp response");
            hold=false;fail=true;await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            live.ReadFull();await until(()=>live.bFullFrozen);live.ReadLamps();await until(()=>live.strState==="idle");
            if(live.objCapture||live.objLampBase||!live.strError)throw Error("failed lamp read");
        }finally{if(gate)gate();await live.Stop();}
    }
})()`,objBrowserContext).then(()=>console.log("4.0.0 live lamp reservation, isolated samples, measurement after lamp, sensor stream exclusion, preserved history, repeat, late/failure reset passed")).catch(e=>{console.error(e);process.exitCode=1;});


vm.runInContext(`{
    const Form1=new TForm1(),objErrorForm={objData:loadDiagnosticSnapshot(objFullLampFlags,parseIni(""))};
    const pageOverlays=new Map(),testFields=new Map(),sensorFields=new Map(),rootFields=new Map(),mapStatus=new Map();
    const calls=[];
    const ctx={fillRect(){},fillText(t){calls.push(t);},beginPath(){},moveTo(){},lineTo(){},stroke(){}};
    function field(map,n){
        if(!map.has(n)){
            const input={checked:true,disabled:false};
            map.set(n,{hidden:false,dataset:{component:n},style:{},children:[],value:'',input,
                matches:()=>n.startsWith('Edit'),querySelector:q=>n.startsWith('CheckBox')&&q.includes('input')?input:null,
                hasAttribute:()=>n==='GroupBox40',setAttribute(k,v){this[k]=v;},textContent:'',
                ...(n==='PaintBox2'?{width:652,height:220,getContext:()=>ctx}:{})});
        }
        return map.get(n);
    }
    const sensor={dataset:{component:'TabSheet6'},querySelector:q=>field(sensorFields,q.slice(17,-2))};
    const overlay=(p,map)=>({dataset:{page:p},msg:{textContent:''},querySelector(s){
        if(s==='.overlay-status')return this.msg;
        if(s==='[data-component="TabSheet6"]')return sensor;
        return field(map,s.slice(17,-2));
    }});
    const elRoot=overlay('Form1',rootFields);
    const $=n=>{if(n==='view')return {querySelector:()=>elRoot};
        if(!mapStatus.has(n))mapStatus.set(n,{textContent:''});return mapStatus.get(n);};
    const fn=Function('Form1','objErrorForm','pageOverlays','$',strRefreshVIN+'; return refreshMainDiagnostic;')(Form1,objErrorForm,pageOverlays,$);
    fn();
    if(rootFields.get('LampABS').dataset.lampState!=='off'||rootFields.get('LampASR').dataset.lampState!=='on'||
        $('dscFlagsPanel').hidden||!$('dscFlagsStatus').textContent.includes('DSC_Flags6 = 0x0B')||
        !$('sensorStatus').textContent.includes('AGS: калибровка выполнена'))throw Error('flag DOM');
    pageOverlays.set('TabSheet4',overlay('TabSheet4',testFields));fn();
    if(!calls.some(t=>t.includes('12'))||sensorFields.get('Label78').textContent!=='21')throw Error('history preserved DOM');
    objErrorForm.objData=loadDiagnosticSnapshot(objLegacyLampFlags,parseIni(""));fn();
    if(!sensorFields.get('CheckBox46').input.disabled||$('dscFlagsPanel').hidden||!$('dscFlagsStatus').textContent.includes('DSC_Flags8 = 0x5A'))throw Error('legacy flag DOM');
    objErrorForm.objData=loadDiagnosticSnapshot(objFullSensorOsc,parseIni(""));fn();
    if(!$('dscFlagsPanel').hidden||$('dscFlagsStatus').textContent||rootFields.get('LampABS').dataset.lampState!=='on')throw Error('prior DOM reset');
    objErrorForm.objData={};fn();
    if(!$('dscFlagsPanel').hidden||$('dscFlagsStatus').textContent||rootFields.get('LampABS').dataset.lampState!=='unknown')throw Error('closed DOM reset');
}`,objBrowserContext);
console.log('4.0.0 actual Form1 flags panel, lamps, sensor history, legacy and cleared states passed');

{
    vm.runInContext(`(async()=>{
        const map=new Map(),handlers=new Map();
        const $=id=>{if(!map.has(id))map.set(id,{value:"",disabled:false,textContent:"",checked:false,style:{}});return map.get(id);};
        const nodes=new Map();
        const elCurrent={querySelector:q=>{const id=q.match(/data-component="([^"]+)"/)[1];
            if(!nodes.has(id)){const input={checked:false,disabled:false};nodes.set(id,{querySelector:()=>input,style:{},disabled:false});}
            return nodes.get(id);}};
        const document={hidden:false,addEventListener(){}};
        const EventRegistry={register:(form,name,fn)=>handlers.set(form+"."+name,fn)};
        let state={strState:"closed",Com_Connected_F:false},stateFn=()=>{},opened=0,download,refreshes=0;
        const api=Function("$","elCurrent","document","EventRegistry","ViewUSBComLink","Com_Baudrate","Com_Init","Com_InitBlock","Com_Close","Com_Link_Command","downloadBinary","recordRefresh", 
            'let strCurrent="Form1",objIni=parseIni(""),objRawSnapshot={},objLiveCaptureForReview=null,nSnapshotGeneration=0,objErrorForm={objData:{}},bSerialAvailable=true,bUSBReadBusy=false,fnRefreshLiveUI=()=>{},fnChoicePortShow=()=>{},fnLiveUSBState=()=>{};'+
            'const usbState=s=>fnLiveUSBState(s),usbClear=()=>{},status=()=>{},fnRefreshSKUReview=()=>{},stopDiagnosticCycle=()=>{},refreshMainDiagnostic=()=>recordRefresh(),lifecycle=()=>{};'+
            'function synchronizeConfiguration(){return ()=>{}} function show(){strCurrent=$("forms").value;if(strCurrent==="ChoicePort")fnChoicePortShow();fnRefreshLiveUI();}'+strLiveUI+
            ';return {objLive,show,getData:()=>objErrorForm.objData};');
        const set=s=>{state={...state,...s};stateFn(state);};
        $("usbBaud").value="38400";$("usbCode").value="42";$("errorTag").value="0";$("liveActiveOnly").checked=true;
        const ret=api($,elCurrent,document,EventRegistry,()=>state,()=>true,
            async opts=>{opened++;stateFn=opts.fnState;set({strState:"open"});return true;},
            async()=>{set({strState:"connected",Com_Connected_F:true,objIdent:objLegacyLampFlags.objIdentification});return true;},
            async()=>{set({strState:"closed",Com_Connected_F:false,objIdent:null});return true;},
            createDiagnosticSimulator(objLegacyLampFlags),(name,b)=>{download={name,raw:JSON.parse(new TextDecoder().decode(b))};},()=>refreshes++);
        ret.objLive.nInterval=10;
        handlers.get("Form1.BtnStartClick")();if(opened||$("forms").value!=="ChoicePort")throw Error("start must first show ChoicePort");
        if(!nodes.get("RB_A2").querySelector().checked||!nodes.get("RB_A4").querySelector().disabled)throw Error("ChoicePort adapter");
        nodes.get("RB_S1").querySelector().checked=false;nodes.get("RB_S3").querySelector().checked=true;
        handlers.get("ChoicePort.Button1Click")();if($("usbBaud").value!=="100000"||$("forms").value!=="Form1")throw Error("ChoicePort speed");
        handlers.get("Form1.BtnStartClick")();if(opened!==1||!$("errorSnapshot").disabled||!$("usbOpen").disabled)throw Error("physical start / exclusivity");
        for(let n=0;n<500&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.objCapture||$("liveSave").disabled||$("liveErrors").disabled||!ret.getData().bActiveOnly)throw Error("present capture");
        $("liveSave").onclick();if(download?.raw.version!==2||!download.name.endsWith(".json"))throw Error("export");
        if($("liveFullIdentity").disabled||$("liveFull").disabled||!$("liveResume").disabled||!$("liveMeasurements").disabled||!$("liveCAN").disabled||!$("liveVDC").disabled)throw Error("full button initial state");
        $("liveFullIdentity").onclick();
        if(!$("liveSave").disabled||!$("liveFullIdentity").disabled||!$("liveFull").disabled||$("liveProgress").hidden||ret.getData().bActiveOnly)throw Error("capture UI reservation");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSave").disabled||$("liveResume").disabled||!$("liveProgress").hidden||
            !$("liveErrors").textContent.includes("пассивные")||!ret.getData().bCapturedFull||!ret.getData().bLegacyCaptured||ret.objLive.nFullTotal!==255||!ret.getData().bExtendedIdentity)throw Error("full UI result");
        $("liveSave").onclick();if(download.raw.version!==4||!download.raw.IdentityRead||download.raw.DumpEPROM.length!==1024||download.raw.RAMConfig.length!==768||download.raw.Adress_Ident.length!==128||download.raw.ResetVector.length!==8)throw Error("full UI export");
        if($("liveMeasurements").disabled||ret.getData().bCapturedMeasurements)throw Error("measurement button after full capture");
        const base=ret.objLive.objCapture;
        $("liveMeasurements").onclick();
        if(!$("liveMeasurements").disabled||!$("liveSave").disabled||!$("liveFull").disabled||!$("liveResume").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==8||ret.objLive.objCapture||ret.getData().bCapturedFull)throw Error("sample pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveMeasurements").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==8||!ret.getData().bCapturedMeasurements||!ret.getData().bExtendedIdentity||
            ret.objLive.objCapture.capturedAt!==base.capturedAt||ret.objLive.objCapture.IdentityRead!==base.IdentityRead)throw Error("sample UI result");
        $("liveSave").onclick();
        if(!download.raw.MeasurementRead||!download.raw.IdentityRead||download.raw.version!==4||
            !download.name.includes(download.raw.MeasurementRead.capturedAt.replace(/[:.]/g,"-")))throw Error("sample JSON export");
        if($("liveCAN").disabled||ret.getData().bCapturedCAN)throw Error("CAN button after full and AGS");
        const measured=ret.objLive.objCapture;
        $("liveCAN").onclick();
        if(!$("liveCAN").disabled||!$("liveMeasurements").disabled||!$("liveSave").disabled||!$("liveResume").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==8||ret.objLive.objCapture)throw Error("CAN pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveCAN").disabled||$("liveMeasurements").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==8||!ret.getData().bCapturedCAN||!ret.getData().bCapturedMeasurements||
            ret.objLive.objCapture.MeasurementRead!==measured.MeasurementRead)throw Error("CAN UI result");
        $("liveSave").onclick();
        if(!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("CAN JSON export");
        if($("liveSensors").disabled||$("liveVDC").disabled||ret.getData().bCapturedVDC)throw Error("VDC button after other reads");
        const recorded=ret.objLive.objCapture;
        $("liveVDC").onclick();
        if(!$("liveVDC").disabled||!$("liveCAN").disabled||!$("liveMeasurements").disabled||!$("liveSave").disabled||
            !$("liveResume").disabled||$("liveProgress").hidden||$("liveProgress").max!==6||ret.objLive.objCapture)throw Error("VDC pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveVDC").disabled||$("liveCAN").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==6||!ret.getData().bCapturedVDC||!ret.getData().bCapturedCAN||!ret.getData().bCapturedMeasurements||
            ret.objLive.objCapture.CANRead!==recorded.CANRead||ret.objLive.objCapture.MeasurementRead!==recorded.MeasurementRead||
            ret.getData().objMeasurements.PS_CAN_SA!==215||ret.getData().objFirmware.V_PO_STM!==11)throw Error("VDC UI result");
        $("liveSave").onclick();
        if(!download.raw.VDCRead||!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("VDC JSON export");
        const vdc=ret.objLive.objCapture;
        $("liveSensors").onclick();
        if(!$("liveSensors").disabled||!$("liveVDC").disabled||!$("liveSave").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==6)throw Error("sensor pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSensors").disabled||$("liveSave").disabled||
            !ret.getData().bCapturedSensors||ret.getData().objSensOsc.SenOscData[4]!==42||
            ret.objLive.objCapture.VDCRead!==vdc.VDCRead)throw Error("sensor UI result");
        $("liveSave").onclick();
        if(!download.raw.SensorRead||!download.raw.VDCRead||!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead)
            throw Error("sensor JSON export");
        if($("liveSensorStart").disabled||!$("liveSensorPause").disabled||$("liveSensorClear").disabled)throw Error("stream initial controls");
        $("liveSensorStart").onclick();
        if(!$("liveSensorStart").disabled||$("liveSensorPause").disabled||!$("liveSensorClear").disabled||
            !$("liveSave").disabled||!$("liveFull").disabled||!$("liveFullIdentity").disabled||!$("liveResume").disabled||
            !$("liveLamps").disabled||!$("liveCAN").disabled||!$("liveVDC").disabled||!$("liveSensors").disabled||$("liveProgress").hidden)
            throw Error("running controls");
        const oldDownload=download;
        $("liveSave").onclick();if(download!==oldDownload)throw Error("export during stream");
        for(let n=0;n<1000&&(ret.getData().objSensOsc?.arrHistory.length??0)<2;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.getData().bCapturedSensorHistory||ret.getData().objSensOsc.arrHistory.length<2)throw Error("screen history");
        $("liveSensorPause").onclick();
        if(!$("liveSensorPause").disabled||!$("liveSave").disabled||!$("liveSensorStart").disabled)throw Error("pause pending controls");
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSensorStart").disabled||$("liveSensorClear").disabled||$("liveSave").disabled||
            !$("liveProgress").hidden||!$("liveSensorStart").textContent.includes("Продолжить"))throw Error("paused controls");
        if($("liveLamps").disabled)throw Error("lamp button paused");
        const beforeLamp=ret.objLive.objCapture;
        $("liveLamps").onclick();
        if(!$("liveLamps").disabled||!$("liveSave").disabled||!$("liveSensorStart").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==3)throw Error("lamp pending UI");
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveLamps").disabled||$("liveSave").disabled||$("liveProgress").hidden===false||
            !ret.getData().bCapturedLamp||ret.getData().objSensors.DSC_Flags6!==11||
            ret.objLive.objCapture.SensorHistory!==beforeLamp.SensorHistory)throw Error("lamp UI result");
        $("liveSave").onclick();
        const count=download.raw.SensorHistory.arrFrames.length;
        if(count<2||!download.raw.LampRead||!download.raw.VDCRead||!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("history JSON export");
        $("liveSensorStart").onclick();
        for(let n=0;n<1000&&(ret.getData().objSensOsc?.arrHistory.length??0)<=count;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.getData().objSensOsc.arrHistory.length<=count)throw Error("resume history");
        $("liveSensorPause").onclick();
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        $("liveSensorClear").onclick();
        for(let n=0;n<200&&ret.getData().objSensOsc;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.getData().objSensOsc||ret.getData().bCapturedSensorHistory||!ret.getData().bCapturedVDC||!$("liveSensorClear").disabled||
            $("liveSensorStart").textContent.includes("Продолжить")||$("liveSensorStart").disabled)throw Error("clear only sensor UI");
        $("liveSensorStart").onclick();
        for(let n=0;n<1000&&!ret.getData().bCapturedSensorHistory;n++)await new Promise(r=>setTimeout(r,2));
        $("liveSensorPause").onclick();
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        $("liveErrors").onclick();if($("forms").value!=="FormError")throw Error("FormError navigation");
        $("liveResume").onclick();if(!$("liveSave").disabled||(ret.getData().bCapturedFull||ret.getData().bExtendedIdentity||ret.getData().bCapturedMeasurements||ret.getData().bCapturedCAN||ret.getData().bCapturedVDC||ret.getData().bCapturedSensors||ret.getData().bCapturedSensorHistory||ret.getData().bCapturedLamp)||!$("liveLamps").disabled||!$("liveSensorStart").disabled||!$("liveSensorPause").disabled||!$("liveSensorClear").disabled||!$("liveSensors").disabled||!$("liveMeasurements").disabled||!$("liveCAN").disabled||!$("liveVDC").disabled)throw Error("resume reset");
        for(let n=0;n<1000&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.objLive.objCapture?.version!==2||!ret.getData().bActiveOnly)throw Error("active resume");
        handlers.get("Form1.BtnStopClick")();for(let n=0;n<100&&ret.objLive.strState!=="idle";n++)await new Promise(r=>setTimeout(r,2));
        if($("errorSnapshot").disabled||!$("liveSave").disabled||ret.getData().bActiveOnly||!refreshes)throw Error("reset / offline reenabled");
    })()`,objBrowserContext).then(()=>console.log("4.0.0 actual lamp UI action, reserve, export, history and reset passed")).catch(e=>{console.error(e);process.exitCode=1;});
}

// 4.1.0 — stored PCB values, independent of the physical test.
for(const [key,file] of [["objFullPcb","diagnostic-usb-full-pcb-demo.json"],["objLegacyPcb","diagnostic-usb-legacy6-pcb-demo.json"]])
    objBrowserContext[key]=JSON.parse(fs.readFileSync(path.join(__dirname,"../examples",file),"utf8"));
vm.runInContext(`(()=>{
    const ini=parseIni(""),copy=d=>JSON.parse(JSON.stringify(d));
    const reject=d=>{let ok=false;try{loadDiagnosticSnapshot(d,ini);}catch(_){ok=true;}if(!ok)throw Error("invalid PcbRead accepted");};
    for(const raw of [objFullPcb,objLegacyPcb]){
        const d=loadDiagnosticSnapshot(raw,ini),f=new TForm1();f.objData=d;
        const pcb=d.objPcbTest,rows=PcbTestFields(pcb);
        if(!d.bCapturedPcb||!d.Pcb_Test_Read_Cmpl||!d.bCapturedLamp||!d.bCapturedSensorHistory||!d.bCapturedVDC||
            !d.bCapturedCAN||!d.bCapturedMeasurements||!d.bExtendedIdentity||d.pcbCapturedAt!==raw.PcbRead.capturedAt||
            d.Runaway!==12345.6||d.Work_Time!==100||d.objSensors.DSC_Flags6!==11||d.objSensOsc.arrHistory.length!==11||
            Object.values(pcb).slice(0,8).join(",")!=="0,16,32,64,128,255,170,85"||
            rows[0].strHex!=="00"||rows[5].strHex!=="FF"||rows[6].strHex!=="AA"||
            !f.ViewPcbTest().includes("Pcb_Test_6 = 255 (0xFF)")||!f.ViewPcbTest().includes("оценка исправности не выполняется")||
            !f.ViewMeasurementStatus().includes(raw.PcbRead.capturedAt)||latestDiagnosticCaptureAt(raw)!==raw.PcbRead.capturedAt)
            throw Error("PCB raw values and independent prior data");
        if(raw.version===3){
            if(rows.length!==9||pcb.Pcb_Test_9!==57||pcb.WL_On_Val!==undefined)throw Error("fixed Pcb_Test_9");
        }else if(rows.length!==14||pcb.Pcb_Test_9!==undefined||pcb.WL_Off_Val!==12||pcb.WL_On_Val!==34||
            pcb.DBR_On_Val!==123||pcb.DBR_Off_Val!==234||pcb.LASR_On_Val!==45||pcb.LASR_Off_Val!==67)throw Error("legacy mapping");
        const old=copy(raw);delete old.PcbRead;f.objData=loadDiagnosticSnapshot(old,ini);
        if(f.objData.bCapturedPcb||f.objData.Pcb_Test_Read_Cmpl||f.objData.objPcbTest||f.ViewPcbTest()||
            !f.objData.bCapturedLamp||!f.objData.bCapturedSensorHistory)throw Error("prior snapshot reset");
        const only=copy(raw);for(const k of ["IdentityRead","MeasurementRead","CANRead","VDCRead","SensorRead","SensorHistory","LampRead"])delete only[k];
        f.objData=loadDiagnosticSnapshot(only,ini);
        if(!f.objData.bCapturedPcb||!f.objData.Pcb_Test_Read_Cmpl||f.objData.Runaway!==undefined||f.objData.Work_Time!==undefined||
            f.objData.objMeasurements||f.objData.objSensors||!f.ViewPcbTest()||!f.ViewMeasurementStatus().includes(only.PcbRead.capturedAt))
            throw Error("PCB-only snapshot");
        for(const mutate of [x=>delete x.PcbRead.AdrPcb_Test_1,x=>x.PcbRead.AdrPcb_Test_1.pop(),x=>x.PcbRead.AdrPcb_Test_1[0]=256,
            x=>x.PcbRead.AdrPcb_Test_1[1]=null,x=>x.PcbRead.extra=1,x=>x.PcbRead.startedAt="1999-01-01T00:00:00Z",
            x=>x.PcbRead.capturedAt="invalid",x=>x.PcbRead.version=2,x=>x.PcbRead=null,
            x=>x.PcbRead[raw.version===3?"WL_Off_Val":"AdrRunaway_0"]=Array(8).fill(0)]){
            const x=copy(raw);mutate(x);reject(x);
        }
        reject({...only,version:1});reject({...only,version:2,capture:"active"});
    }
    for(const [offset,addr] of [[115,0],[115,0x18fc],[115,0x480],[115,0x680],[115,0x600],[115,0x240],
        [115,0x500],[115,0x440],[115,0x6f8],[61,0],[61,0x80],[61,0x1900],[61,0x640]]){
        const x=copy(objLegacyPcb);x.Adress_Ident[offset]=addr>>8;x.Adress_Ident[offset+1]=addr&255;reject(x);
    }
    for(const Tip_Block of [8,9,10])if(ECUPcbReadPlan({...objFullPcb,Tip_Block}).map(r=>r.nAddress).join(",")!=="6,8"||pcbReadCount(Tip_Block)!==2)throw Error("fixed profiles");
})()`,objBrowserContext);
console.log("4.1.0 PCB raw byte mapping, fixed/legacy profile separation, independent mileage and flags, strict import and reset passed");

vm.runInContext(`(async()=>{
    for(const [raw,addresses,total] of [[objFullPcb,[6,8],217],[objLegacyPcb,[0x6c0,0x6f6,0x6fe],289]]){
        const cmd=createDiagnosticSimulator(raw),calls=[],progress=[],ini=parseIni("");
        const iso=new TFormISO(async(n,o,a,source)=>{calls.push([n,o[2]*256+o[3],source]);return cmd(n,o,a,source);});
        const b={...raw};delete b.PcbRead;
        const x=await readECUPcbCapture(iso,b,()=>true,(a,z)=>progress.push([a,z]));
        if(JSON.stringify(calls)!==JSON.stringify(addresses.map(a=>[0x6f,a,"PcbRead"]))||
            progress.at(-1).join(",")!==addresses.length+","+addresses.length||
            x.SensorHistory!==b.SensorHistory||x.SensorRead!==b.SensorRead||x.MeasurementRead!==b.MeasurementRead||
            x.IdentityRead!==b.IdentityRead||x.CANRead!==b.CANRead||x.VDCRead!==b.VDCRead||x.LampRead!==b.LampRead)
            throw Error("exact PCB wire plan");
        for(const {strName} of ECUPcbReadPlan(raw))if(x.PcbRead[strName].join(",")!==raw.PcbRead[strName].join(","))throw Error("PCB raw reply");
        if(raw.version===3){
            const out=Uint8Array.of(0,0,0,8),identity=new Array(257),pcb=new Array(257);
            if(!await cmd(0x6f,out,identity)||!await cmd(0x6f,out,pcb,"PcbRead")||
                identity.slice(1,9).join(",")!==raw.IdentityRead.RunawayLoad.join(",")||
                pcb.slice(1,9).join(",")!==raw.PcbRead.AdrRunaway_0.join(","))throw Error("shared register distinct capture");
        }
        if(await cmd(0x6f,Uint8Array.of(0,0,0,5),new Array(257),"PcbRead"))throw Error("unread PCB address");
        calls.length=0;const d=await acquireDiagnosticSnapshot(iso,raw,ini);
        if(calls.length!==total||d.pcbCapturedAt!==raw.PcbRead.capturedAt||d.objPcbTest.Pcb_Test_6!==255||
            d.Runaway!==12345.6||d.objSensOsc.arrHistory.length!==11||d.objSensors.DSC_Flags6!==11||
            d.lampCapturedAt!==raw.LampRead.capturedAt)throw Error("combined replay");
        const only={...raw};for(const k of ["IdentityRead","MeasurementRead","CANRead","VDCRead","SensorRead","SensorHistory","LampRead"])delete only[k];
        let page=4;const session=createDiagnosticSession(only,()=>ini,()=>{},()=>{},()=>page);
        const p=await session.T1.fnCycle();
        if(!p?.bCapturedPcb||!p.Pcb_Test_Read_Cmpl||p.Runaway!==undefined||p.objPcbTest.Pcb_Test_6!==255)
            throw Error("PCB-only page");
        page=7;if(await session.T1.fnCycle()!==null)throw Error("PCB-only ConfigOsc gate");
    }
})()`,objBrowserContext).then(()=>console.log("4.1.0 exact two/three read requests, shared fixed identity register, independent raw replay, PCB-only page gate passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    for(const raw of [objFullPcb,objLegacyPcb]){
        const b={...raw};delete b.PcbRead;
        let n=0,ok=true;
        const iso={readRAMBlock:async()=>{n++;return n===2?[1]:new Array(8).fill(0);}};
        try{await readECUPcbCapture(iso,b);}catch(_){ok=false;}
        if(ok||n!==2||b.PcbRead)throw Error("partial PCB read");
        n=0;ok=true;try{await readECUPcbCapture({readRAMBlock:async()=>{n++;return new Array(8).fill(0);}},b,()=>n<1);}catch(_){ok=false;}
        if(ok||n!==1||b.PcbRead)throw Error("cancel PCB read");
        const invalid=JSON.parse(JSON.stringify(raw));invalid.PcbRead.AdrPcb_Test_1.pop();
        n=0;ok=true;try{await acquireDiagnosticSnapshot(new TFormISO(async()=>{n++;return false;}),invalid,parseIni(""));}catch(_){ok=false;}
        if(ok||n)throw Error("invalid PCB import requested data");
    }
    for(const [read,section,adr] of [[readECUMeasurementCapture,"MeasurementRead",0x400],
        [readECUCANCapture,"CANRead",0x500],[readECUVDCCapture,"VDCRead",0x440],[readECUSensorCapture,"SensorRead",0x600],
        [readECULampCapture,"LampRead",0x680]]){
        const b=JSON.parse(JSON.stringify(objLegacyPcb));for(const k of ["MeasurementRead","CANRead","VDCRead","SensorRead","SensorHistory","LampRead"])delete b[k];
        b.Adress_Ident[115]=adr>>8;b.Adress_Ident[116]=adr&255;
        let n=0,ok=true;try{await read({readRAMBlock:async()=>{n++;return new Array(8).fill(0);}},b);}catch(_){ok=false;}
        if(ok||n||b[section])throw Error("reverse overlap "+section);
    }
})()`,objBrowserContext).then(()=>console.log("4.1.0 partial/cancel, invalid import and all reverse legacy overlap guards before requests passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    for(const raw of [objFullPcb,objLegacyPcb]){
        const cmd=createDiagnosticSimulator(raw),ini=parseIni(""),plan=ECUPcbReadPlan(raw);
        let state={strState:"closed",Com_Connected_F:false},captures=[],calls=[],gate=null,hold=false,fail=false,changed=false,nBusy=0;
        const link={View:()=>state,Baudrate:()=>true,Open:async()=>{state={strState:"open",Com_Connected_F:false};return true;},
            Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
            Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
            Command:async(c,o,a,source)=>{
                if(++nBusy!==1)throw Error("overlapped transport");const adr=o[2]*256+o[3];calls.push([c,adr,source]);
                try{
                    if(source==="PcbRead"){if(hold)await new Promise(r=>gate=r);if(fail){a[1]=1;return true;}}
                    const ok=await cmd(c,o,a,source);
                    if(changed&&source==="PcbRead"&&adr===plan[0].nAddress)a[1]=99;
                    return ok;
                }finally{nBusy--;}
            }};
        const live=new TLiveDiagnostic(link,()=>{},a=>captures.push(a),10);
        const until=async f=>{for(let i=0;i<1800;i++){if(f())return;await new Promise(r=>setTimeout(r,2));}throw Error("wait timeout");};
        try{
            await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            if(live.Read_PcbTest())throw Error("PCB before full");
            live.ReadFull(true);await until(()=>live.bFullFrozen);
            const base=live.objCapture;calls=[];
            if(!live.Read_PcbTest()||live.objCapture||!live.ViewState().bPcbBusy||
                live.Read_PcbTest()||live.ReadLamps()||live.ReadSensors()||live.ReadCAN()||live.ReadMeasurements()||
                live.ReadVDC()||live.StartSensorOsc()||live.ReadFull()||live.ResumeActive())
                throw Error("PCB reservation");
            await until(()=>live.bFullFrozen);const first=live.objCapture;
            if(calls.length!==plan.length||live.nFullTotal!==plan.length||live.nFullDone!==plan.length||
                first.IdentityRead!==base.IdentityRead||first.PcbRead.AdrPcb_Test_1[0]!==0||!live.T1.Terminated)
                throw Error("PCB freeze");
            await new Promise(r=>setTimeout(r,120));if(calls.length!==plan.length)throw Error("paused wire activity");
            live.ReadLamps();await until(()=>live.bFullFrozen);
            if(live.objCapture.PcbRead!==first.PcbRead||!loadDiagnosticSnapshot(live.objCapture,ini).bCapturedLamp)
                throw Error("lamp after PCB");
            live.StartSensorOsc();await until(()=>live.objCapture?.SensorHistory);
            if(live.Read_PcbTest())throw Error("PCB read during sensor stream");
            live.PauseSensorOsc();await until(()=>live.bFullFrozen);
            const recorded=live.objCapture;changed=true;calls=[];
            live.Read_PcbTest();await until(()=>live.bFullFrozen);
            const d=loadDiagnosticSnapshot(live.objCapture,ini);
            if(calls.length!==plan.length||d.objPcbTest.Pcb_Test_1!==99||d.Runaway!==12345.6||
                first.PcbRead.AdrPcb_Test_1[0]!==0||live.objCapture.SensorHistory!==recorded.SensorHistory||
                live.objCapture.LampRead!==recorded.LampRead||!d.Pcb_Test_Read_Cmpl)throw Error("independent repeated PCB read");
            hold=true;live.Read_PcbTest();await until(()=>gate);
            const len=captures.length;await live.Stop();gate();gate=null;await new Promise(r=>setTimeout(r,120));
            if(live.objCapture||live.objPcbBase||live.bFullBusy||captures.length!==len)throw Error("late PCB response");
            hold=false;fail=true;await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            live.ReadFull();await until(()=>live.bFullFrozen);live.Read_PcbTest();await until(()=>live.strState==="idle");
            if(live.objCapture||live.objPcbBase||!live.strError)throw Error("failed PCB read");
        }finally{if(gate)gate();await live.Stop();}
    }
})()`,objBrowserContext).then(()=>console.log("4.1.0 live PCB exclusive read, two/three counts, prior and repeated data, sensor stream exclusion, late/failure reset passed")).catch(e=>{console.error(e);process.exitCode=1;});


vm.runInContext(`{
    const Form1=new TForm1(),objErrorForm={objData:loadDiagnosticSnapshot(objFullPcb,parseIni(""))};
    const pageOverlays=new Map(),testFields=new Map(),sensorFields=new Map(),rootFields=new Map(),mapStatus=new Map();
    const calls=[];
    const ctx={fillRect(){},fillText(t){calls.push(t);},beginPath(){},moveTo(){},lineTo(){},stroke(){}};
    function field(map,n){
        if(!map.has(n)){
            const input={checked:true,disabled:false};
            map.set(n,{hidden:false,dataset:{component:n},style:{},children:[],value:'',input,
                matches:()=>n.startsWith('Edit'),querySelector:q=>n.startsWith('CheckBox')&&q.includes('input')?input:null,
                hasAttribute:()=>n==='GroupBox40',setAttribute(k,v){this[k]=v;},textContent:'',
                ...(n==='PaintBox2'?{width:652,height:220,getContext:()=>ctx}:{})});
        }
        return map.get(n);
    }
    const sensor={dataset:{component:'TabSheet6'},querySelector:q=>field(sensorFields,q.slice(17,-2))};
    const overlay=(p,map)=>({dataset:{page:p},msg:{textContent:''},querySelector(s){
        if(s==='.overlay-status')return this.msg;
        if(s==='[data-component="TabSheet6"]')return sensor;
        return field(map,s.slice(17,-2));
    }});
    const elRoot=overlay('Form1',rootFields);
    const $=n=>{if(n==='view')return {querySelector:()=>elRoot};
        if(!mapStatus.has(n))mapStatus.set(n,{textContent:''});return mapStatus.get(n);};
    const fn=Function('Form1','objErrorForm','pageOverlays','$',strRefreshVIN+'; return refreshMainDiagnostic;')(Form1,objErrorForm,pageOverlays,$);
    fn();
    if($('pcbTestPanel').hidden||!$('pcbTestStatus').textContent.includes('Pcb_Test_9 = 57 (0x39)')||
        $('dscFlagsPanel').hidden||rootFields.get('LampABS').dataset.lampState!=='off')throw Error('PCB fixed DOM');
    pageOverlays.set('TabSheet4',overlay('TabSheet4',testFields));fn();
    if(!calls.some(t=>t.includes('12'))||sensorFields.get('Label78').textContent!=='21')throw Error('history preserved DOM');
    objErrorForm.objData=loadDiagnosticSnapshot(objLegacyPcb,parseIni(""));fn();
    if(!sensorFields.get('CheckBox46').input.disabled||$('pcbTestPanel').hidden||
        $('pcbTestStatus').textContent.includes('Pcb_Test_9')||!$('pcbTestStatus').textContent.includes('DBR_Off_Val = 234 (0xEA)'))
        throw Error('legacy PCB DOM');
    objErrorForm.objData=loadDiagnosticSnapshot(objFullLampFlags,parseIni(""));fn();
    if(!$('pcbTestPanel').hidden||$('pcbTestStatus').textContent||$('dscFlagsPanel').hidden)throw Error('prior PCB reset');
    objErrorForm.objData={};fn();
    if(!$('pcbTestPanel').hidden||$('pcbTestStatus').textContent||!$('dscFlagsPanel').hidden||
        rootFields.get('LampABS').dataset.lampState!=='unknown')throw Error('closed PCB reset');
}`,objBrowserContext);
console.log('4.1.0 actual Form1 PCB panel, profile-specific values, previous flags/history, reset passed');

{
    vm.runInContext(`(async()=>{
        const map=new Map(),handlers=new Map();
        const $=id=>{if(!map.has(id))map.set(id,{value:"",disabled:false,textContent:"",checked:false,style:{}});return map.get(id);};
        const nodes=new Map();
        const elCurrent={querySelector:q=>{const id=q.match(/data-component="([^"]+)"/)[1];
            if(!nodes.has(id)){const input={checked:false,disabled:false};nodes.set(id,{querySelector:()=>input,style:{},disabled:false});}
            return nodes.get(id);}};
        const document={hidden:false,addEventListener(){}};
        const EventRegistry={register:(form,name,fn)=>handlers.set(form+"."+name,fn)};
        let state={strState:"closed",Com_Connected_F:false},stateFn=()=>{},opened=0,download,refreshes=0;
        const api=Function("$","elCurrent","document","EventRegistry","ViewUSBComLink","Com_Baudrate","Com_Init","Com_InitBlock","Com_Close","Com_Link_Command","downloadBinary","recordRefresh", 
            'let strCurrent="Form1",objIni=parseIni(""),objRawSnapshot={},objLiveCaptureForReview=null,nSnapshotGeneration=0,objErrorForm={objData:{}},bSerialAvailable=true,bUSBReadBusy=false,fnRefreshLiveUI=()=>{},fnChoicePortShow=()=>{},fnLiveUSBState=()=>{};'+
            'const usbState=s=>fnLiveUSBState(s),usbClear=()=>{},status=()=>{},fnRefreshSKUReview=()=>{},stopDiagnosticCycle=()=>{},refreshMainDiagnostic=()=>recordRefresh(),lifecycle=()=>{};'+
            'function synchronizeConfiguration(){return ()=>{}} function show(){strCurrent=$("forms").value;if(strCurrent==="ChoicePort")fnChoicePortShow();fnRefreshLiveUI();}'+strLiveUI+
            ';return {objLive,show,getData:()=>objErrorForm.objData};');
        const set=s=>{state={...state,...s};stateFn(state);};
        $("usbBaud").value="38400";$("usbCode").value="42";$("errorTag").value="0";$("liveActiveOnly").checked=true;
        const ret=api($,elCurrent,document,EventRegistry,()=>state,()=>true,
            async opts=>{opened++;stateFn=opts.fnState;set({strState:"open"});return true;},
            async()=>{set({strState:"connected",Com_Connected_F:true,objIdent:objLegacyPcb.objIdentification});return true;},
            async()=>{set({strState:"closed",Com_Connected_F:false,objIdent:null});return true;},
            createDiagnosticSimulator(objLegacyPcb),(name,b)=>{download={name,raw:JSON.parse(new TextDecoder().decode(b))};},()=>refreshes++);
        ret.objLive.nInterval=10;
        handlers.get("Form1.BtnStartClick")();if(opened||$("forms").value!=="ChoicePort")throw Error("start must first show ChoicePort");
        if(!nodes.get("RB_A2").querySelector().checked||!nodes.get("RB_A4").querySelector().disabled)throw Error("ChoicePort adapter");
        nodes.get("RB_S1").querySelector().checked=false;nodes.get("RB_S3").querySelector().checked=true;
        handlers.get("ChoicePort.Button1Click")();if($("usbBaud").value!=="100000"||$("forms").value!=="Form1")throw Error("ChoicePort speed");
        handlers.get("Form1.BtnStartClick")();if(opened!==1||!$("errorSnapshot").disabled||!$("usbOpen").disabled)throw Error("physical start / exclusivity");
        for(let n=0;n<500&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.objCapture||$("liveSave").disabled||$("liveErrors").disabled||!ret.getData().bActiveOnly)throw Error("present capture");
        $("liveSave").onclick();if(download?.raw.version!==2||!download.name.endsWith(".json"))throw Error("export");
        if($("liveFullIdentity").disabled||$("liveFull").disabled||!$("liveResume").disabled||!$("liveMeasurements").disabled||!$("liveCAN").disabled||!$("liveVDC").disabled)throw Error("full button initial state");
        $("liveFullIdentity").onclick();
        if(!$("liveSave").disabled||!$("liveFullIdentity").disabled||!$("liveFull").disabled||$("liveProgress").hidden||ret.getData().bActiveOnly)throw Error("capture UI reservation");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSave").disabled||$("liveResume").disabled||!$("liveProgress").hidden||
            !$("liveErrors").textContent.includes("пассивные")||!ret.getData().bCapturedFull||!ret.getData().bLegacyCaptured||ret.objLive.nFullTotal!==255||!ret.getData().bExtendedIdentity)throw Error("full UI result");
        $("liveSave").onclick();if(download.raw.version!==4||!download.raw.IdentityRead||download.raw.DumpEPROM.length!==1024||download.raw.RAMConfig.length!==768||download.raw.Adress_Ident.length!==128||download.raw.ResetVector.length!==8)throw Error("full UI export");
        if($("liveMeasurements").disabled||ret.getData().bCapturedMeasurements)throw Error("measurement button after full capture");
        const base=ret.objLive.objCapture;
        $("liveMeasurements").onclick();
        if(!$("liveMeasurements").disabled||!$("liveSave").disabled||!$("liveFull").disabled||!$("liveResume").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==8||ret.objLive.objCapture||ret.getData().bCapturedFull)throw Error("sample pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveMeasurements").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==8||!ret.getData().bCapturedMeasurements||!ret.getData().bExtendedIdentity||
            ret.objLive.objCapture.capturedAt!==base.capturedAt||ret.objLive.objCapture.IdentityRead!==base.IdentityRead)throw Error("sample UI result");
        $("liveSave").onclick();
        if(!download.raw.MeasurementRead||!download.raw.IdentityRead||download.raw.version!==4||
            !download.name.includes(download.raw.MeasurementRead.capturedAt.replace(/[:.]/g,"-")))throw Error("sample JSON export");
        if($("liveCAN").disabled||ret.getData().bCapturedCAN)throw Error("CAN button after full and AGS");
        const measured=ret.objLive.objCapture;
        $("liveCAN").onclick();
        if(!$("liveCAN").disabled||!$("liveMeasurements").disabled||!$("liveSave").disabled||!$("liveResume").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==8||ret.objLive.objCapture)throw Error("CAN pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveCAN").disabled||$("liveMeasurements").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==8||!ret.getData().bCapturedCAN||!ret.getData().bCapturedMeasurements||
            ret.objLive.objCapture.MeasurementRead!==measured.MeasurementRead)throw Error("CAN UI result");
        $("liveSave").onclick();
        if(!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("CAN JSON export");
        if($("liveSensors").disabled||$("liveVDC").disabled||ret.getData().bCapturedVDC)throw Error("VDC button after other reads");
        const recorded=ret.objLive.objCapture;
        $("liveVDC").onclick();
        if(!$("liveVDC").disabled||!$("liveCAN").disabled||!$("liveMeasurements").disabled||!$("liveSave").disabled||
            !$("liveResume").disabled||$("liveProgress").hidden||$("liveProgress").max!==6||ret.objLive.objCapture)throw Error("VDC pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveVDC").disabled||$("liveCAN").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==6||!ret.getData().bCapturedVDC||!ret.getData().bCapturedCAN||!ret.getData().bCapturedMeasurements||
            ret.objLive.objCapture.CANRead!==recorded.CANRead||ret.objLive.objCapture.MeasurementRead!==recorded.MeasurementRead||
            ret.getData().objMeasurements.PS_CAN_SA!==215||ret.getData().objFirmware.V_PO_STM!==11)throw Error("VDC UI result");
        $("liveSave").onclick();
        if(!download.raw.VDCRead||!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("VDC JSON export");
        const vdc=ret.objLive.objCapture;
        $("liveSensors").onclick();
        if(!$("liveSensors").disabled||!$("liveVDC").disabled||!$("liveSave").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==6)throw Error("sensor pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSensors").disabled||$("liveSave").disabled||
            !ret.getData().bCapturedSensors||ret.getData().objSensOsc.SenOscData[4]!==42||
            ret.objLive.objCapture.VDCRead!==vdc.VDCRead)throw Error("sensor UI result");
        $("liveSave").onclick();
        if(!download.raw.SensorRead||!download.raw.VDCRead||!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead)
            throw Error("sensor JSON export");
        if($("liveSensorStart").disabled||!$("liveSensorPause").disabled||$("liveSensorClear").disabled)throw Error("stream initial controls");
        $("liveSensorStart").onclick();
        if(!$("liveSensorStart").disabled||$("liveSensorPause").disabled||!$("liveSensorClear").disabled||
            !$("liveSave").disabled||!$("liveFull").disabled||!$("liveFullIdentity").disabled||!$("liveResume").disabled||
            !$("livePcb").disabled||!$("liveLamps").disabled||!$("liveCAN").disabled||!$("liveVDC").disabled||!$("liveSensors").disabled||$("liveProgress").hidden)
            throw Error("running controls");
        const oldDownload=download;
        $("liveSave").onclick();if(download!==oldDownload)throw Error("export during stream");
        for(let n=0;n<1000&&(ret.getData().objSensOsc?.arrHistory.length??0)<2;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.getData().bCapturedSensorHistory||ret.getData().objSensOsc.arrHistory.length<2)throw Error("screen history");
        $("liveSensorPause").onclick();
        if(!$("liveSensorPause").disabled||!$("liveSave").disabled||!$("liveSensorStart").disabled)throw Error("pause pending controls");
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSensorStart").disabled||$("liveSensorClear").disabled||$("liveSave").disabled||
            !$("liveProgress").hidden||!$("liveSensorStart").textContent.includes("Продолжить"))throw Error("paused controls");
        if($("liveLamps").disabled)throw Error("lamp button paused");
        const beforeLamp=ret.objLive.objCapture;
        $("liveLamps").onclick();
        if(!$("liveLamps").disabled||!$("liveSave").disabled||!$("liveSensorStart").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==3)throw Error("lamp pending UI");
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveLamps").disabled||$("liveSave").disabled||$("liveProgress").hidden===false||
            !ret.getData().bCapturedLamp||ret.getData().objSensors.DSC_Flags6!==11||
            ret.objLive.objCapture.SensorHistory!==beforeLamp.SensorHistory)throw Error("lamp UI result");
        if($("livePcb").disabled)throw Error("PCB button paused");
        const beforePcb=ret.objLive.objCapture;
        $("livePcb").onclick();
        if(!$("livePcb").disabled||!$("liveSave").disabled||!$("liveSensorStart").disabled||
            !$("liveLamps").disabled||$("liveProgress").hidden||$("liveProgress").max!==3)
            throw Error("PCB pending UI");
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("livePcb").disabled||$("liveSave").disabled||$("liveProgress").hidden===false||
            !ret.getData().bCapturedPcb||ret.getData().objPcbTest.DBR_Off_Val!==234||
            ret.objLive.objCapture.SensorHistory!==beforePcb.SensorHistory||ret.objLive.objCapture.LampRead!==beforePcb.LampRead)
            throw Error("PCB UI result");
        $("liveSave").onclick();
        const count=download.raw.SensorHistory.arrFrames.length;
        if(count<2||!download.raw.PcbRead||!download.raw.LampRead||!download.raw.VDCRead||!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("history JSON export");
        $("liveSensorStart").onclick();
        for(let n=0;n<1000&&(ret.getData().objSensOsc?.arrHistory.length??0)<=count;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.getData().objSensOsc.arrHistory.length<=count)throw Error("resume history");
        $("liveSensorPause").onclick();
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        $("liveSensorClear").onclick();
        for(let n=0;n<200&&ret.getData().objSensOsc;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.getData().objSensOsc||ret.getData().bCapturedSensorHistory||!ret.getData().bCapturedVDC||!$("liveSensorClear").disabled||
            $("liveSensorStart").textContent.includes("Продолжить")||$("liveSensorStart").disabled)throw Error("clear only sensor UI");
        $("liveSensorStart").onclick();
        for(let n=0;n<1000&&!ret.getData().bCapturedSensorHistory;n++)await new Promise(r=>setTimeout(r,2));
        $("liveSensorPause").onclick();
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        $("liveErrors").onclick();if($("forms").value!=="FormError")throw Error("FormError navigation");
        $("liveResume").onclick();if(!$("liveSave").disabled||(ret.getData().bCapturedFull||ret.getData().bExtendedIdentity||ret.getData().bCapturedMeasurements||ret.getData().bCapturedCAN||ret.getData().bCapturedVDC||ret.getData().bCapturedSensors||ret.getData().bCapturedSensorHistory||ret.getData().bCapturedLamp||ret.getData().bCapturedPcb)||!$("livePcb").disabled||!$("liveLamps").disabled||!$("liveSensorStart").disabled||!$("liveSensorPause").disabled||!$("liveSensorClear").disabled||!$("liveSensors").disabled||!$("liveMeasurements").disabled||!$("liveCAN").disabled||!$("liveVDC").disabled)throw Error("resume reset");
        for(let n=0;n<1000&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.objLive.objCapture?.version!==2||!ret.getData().bActiveOnly)throw Error("active resume");
        handlers.get("Form1.BtnStopClick")();for(let n=0;n<100&&ret.objLive.strState!=="idle";n++)await new Promise(r=>setTimeout(r,2));
        if($("errorSnapshot").disabled||!$("liveSave").disabled||ret.getData().bActiveOnly||!refreshes)throw Error("reset / offline reenabled");
    })()`,objBrowserContext).then(()=>console.log("4.1.0 actual PCB UI action, progress, export, prior history/lamps, reset passed")).catch(e=>{console.error(e);process.exitCode=1;});
}

// 4.2.0 — Read_MDT_Var: complete independent RAM sequence.
for(const [key,file] of [["objFullMDT","diagnostic-usb-full-mdt-demo.json"],["objLegacyMDT","diagnostic-usb-legacy6-mdt-demo.json"]])
    objBrowserContext[key]=JSON.parse(fs.readFileSync(path.join(__dirname,"../examples",file),"utf8"));
vm.runInContext(`(()=>{
    const ini=parseIni(""),copy=d=>JSON.parse(JSON.stringify(d));
    const reject=d=>{let ok=false;try{loadDiagnosticSnapshot(d,ini);}catch(_){ok=true;}if(!ok)throw Error("invalid MDTRead accepted");};
    for(const raw of [objFullMDT,objLegacyMDT]){
        const d=loadDiagnosticSnapshot(raw,ini),f=new TForm1();f.objData=d;
        const expected=Array.from({length:32},(_,i)=>i===0?255:raw.version===4&&i>=16&&i<24?null:i);
        const rows=MDTVarFields(d.VarMDT);
        if(!d.bCapturedMDT||!d.Fl_VarMDT||!d.bCapturedPcb||!d.bCapturedLamp||!d.bCapturedSensorHistory||
            !d.bCapturedVDC||!d.bCapturedCAN||!d.bCapturedMeasurements||!d.bExtendedIdentity||d.Runaway!==12345.6||
            d.mdtCapturedAt!==raw.MDTRead.capturedAt||latestDiagnosticCaptureAt(raw)!==raw.MDTRead.capturedAt||
            JSON.stringify(d.VarMDT)!==JSON.stringify(expected)||rows[0].strHex!=="FF"||rows[31].strHex!=="1F"||
            rows[16].strHex!==(raw.version===4?null:"10")||rows[16].strName!=="VarMDT[17]"||
            !f.ViewMDTVar().includes("VarMDT[1] = 255 (0xFF)")||
            !f.ViewMDTVar().includes(raw.version===4?"VarMDT[17] = нет данных":"VarMDT[17] = 16 (0x10)")||
            !f.ViewMeasurementStatus().includes(raw.MDTRead.capturedAt))throw Error("MDT byte/index mapping");
        const old=copy(raw);delete old.MDTRead;f.objData=loadDiagnosticSnapshot(old,ini);
        if(f.objData.bCapturedMDT||f.objData.Fl_VarMDT||f.objData.VarMDT||f.ViewMDTVar()||
            !f.objData.bCapturedPcb||!f.objData.bCapturedSensorHistory)throw Error("MDT reset");
        const only=copy(raw);for(const k of ["IdentityRead","MeasurementRead","CANRead","VDCRead","SensorRead","SensorHistory","LampRead","PcbRead"])delete only[k];
        f.objData=loadDiagnosticSnapshot(only,ini);
        if(!f.objData.bCapturedMDT||!f.ViewMDTVar()||!f.ViewMeasurementStatus().includes(only.MDTRead.capturedAt)||f.objData.objPcbTest)
            throw Error("MDT only capture");
        for(const mutate of [x=>delete x.MDTRead.VarMDT_0,x=>x.MDTRead.VarMDT_1.pop(),x=>x.MDTRead.VarMDT_3[0]=256,
            x=>x.MDTRead.VarMDT_0[0]=null,x=>delete x.MDTRead.VarMDT_3[1],x=>x.MDTRead.extra=1,
            x=>x.MDTRead.startedAt="1999-01-01T00:00:00Z",x=>x.MDTRead.capturedAt="invalid",x=>x.MDTRead.version=2,
            x=>x.MDTRead=null,x=>raw.version===4?x.MDTRead.VarMDT_2=Array(8).fill(0):delete x.MDTRead.VarMDT_2]){
            const x=copy(raw);mutate(x);reject(x);
        }
        reject({...only,version:1});reject({...only,version:2,capture:"active"});
    }
    for(const addr of [0,0x80,0x1900,0x354,0x42e,0x52e,0x46e,0x62e,0x4ae,0x6ee]){
        const x=copy(objLegacyMDT);x.Adress_Ident[85]=addr>>8;x.Adress_Ident[86]=addr&255;reject(x);
    }
    for(const Tip_Block of [8,9,10])if(ECUMDTReadPlan({...objFullMDT,Tip_Block}).map(r=>r.nAddress).join(",")!=="40,41,42,43"||
        mdtReadCount(Tip_Block)!==4)throw Error("fixed MDT profiles");
})()`,objBrowserContext);
console.log("4.2.0 MDT raw 32 positions, legacy missing 17–24, strict import, isolation and reset passed");

vm.runInContext(`(async()=>{
    for(const [raw,addresses,total] of [[objFullMDT,[40,41,42,43],221],[objLegacyMDT,[0x7a2,0x7aa,0x7ba],292]]){
        const cmd=createDiagnosticSimulator(raw),calls=[],progress=[],ini=parseIni("");
        const iso=new TFormISO(async(n,o,a,source)=>{calls.push([n,o[2]*256+o[3],source]);return cmd(n,o,a,source);});
        const b={...raw};delete b.MDTRead;
        const x=await readECUMDTCapture(iso,b,()=>true,(a,z)=>progress.push([a,z]));
        if(JSON.stringify(calls)!==JSON.stringify(addresses.map(a=>[0x6f,a,"MDTRead"]))||
            progress.at(-1).join(",")!==addresses.length+","+addresses.length)throw Error("exact MDT wire plan");
        for(const k of Object.keys(b))if(x[k]!==b[k])throw Error("prior data altered "+k);
        for(const {strName} of ECUMDTReadPlan(raw))if(x.MDTRead[strName].join(",")!==raw.MDTRead[strName].join(","))throw Error("MDT raw reply");
        const missing=raw.version===3?44:0x7b2;
        if(await cmd(0x6f,Uint8Array.of(0,0,missing>>8,missing&255),new Array(257),"MDTRead"))throw Error("unread MDT address");
        calls.length=0;const d=await acquireDiagnosticSnapshot(iso,raw,ini);
        if(calls.length!==total||d.mdtCapturedAt!==raw.MDTRead.capturedAt||d.VarMDT[0]!==255||
            d.Runaway!==12345.6||d.objSensOsc.arrHistory.length!==11||!d.bCapturedPcb||!d.bCapturedLamp||
            d.VarMDT[16]!==(raw.version===4?null:16))throw Error("combined MDT replay");
        const only={...raw};for(const k of ["IdentityRead","MeasurementRead","CANRead","VDCRead","SensorRead","SensorHistory","LampRead","PcbRead"])delete only[k];
        let page=4;const session=createDiagnosticSession(only,()=>ini,()=>{},()=>{},()=>page);
        const p=await session.T1.fnCycle();
        if(!p?.bCapturedMDT||!p.Fl_VarMDT||p.VarMDT[0]!==255||p.objPcbTest)throw Error("MDT-only page");
        page=7;if(await session.T1.fnCycle()!==null)throw Error("MDT-only ConfigOsc gate");
    }
})()`,objBrowserContext).then(()=>console.log("4.2.0 exact four/three RAM reads, skipped group and combined replay passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    for(const raw of [objFullMDT,objLegacyMDT]){
        const b={...raw};delete b.MDTRead;
        let n=0,ok=true;
        try{await readECUMDTCapture({readRAMBlock:async()=>{n++;return n===2?[1]:Array(8).fill(0);}},b);}catch(_){ok=false;}
        if(ok||n!==2||b.MDTRead)throw Error("partial MDT read");
        n=0;ok=true;try{await readECUMDTCapture({readRAMBlock:async()=>{n++;return Array(8).fill(0);}},b,()=>n<1);}catch(_){ok=false;}
        if(ok||n!==1||b.MDTRead)throw Error("cancel MDT read");
        const invalid=JSON.parse(JSON.stringify(raw));invalid.MDTRead.VarMDT_0.pop();
        n=0;ok=true;try{await acquireDiagnosticSnapshot(new TFormISO(async()=>{n++;return false;}),invalid,parseIni(""));}catch(_){ok=false;}
        if(ok||n)throw Error("invalid MDT import requested data");
    }
    // Create just MDT first; each forthcoming section would overlap it.
    for(const [read,section,adr] of [[readECUMeasurementCapture,"MeasurementRead",0x400],
        [readECUCANCapture,"CANRead",0x500],[readECUVDCCapture,"VDCRead",0x440],[readECUSensorCapture,"SensorRead",0x600],
        [readECULampCapture,"LampRead",0x680],[readECUPcbCapture,"PcbRead",0x6c0]]){
        const b=JSON.parse(JSON.stringify(objLegacyMDT));
        for(const k of ["IdentityRead","MeasurementRead","CANRead","VDCRead","SensorRead","SensorHistory","LampRead","PcbRead"])delete b[k];
        const ptr=adr+46;b.Adress_Ident[85]=ptr>>8;b.Adress_Ident[86]=ptr&255;
        validateECUMDTRead(b);
        let n=0,ok=true;try{await read({readRAMBlock:async()=>{n++;return Array(8).fill(0);}},b);}catch(_){ok=false;}
        if(ok||n||b[section])throw Error("reverse MDT overlap "+section);
    }
})()`,objBrowserContext).then(()=>console.log("4.2.0 partial/cancel, invalid MDT import and reverse legacy overlap guards passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    for(const raw of [objFullMDT,objLegacyMDT]){
        const cmd=createDiagnosticSimulator(raw),ini=parseIni(""),plan=ECUMDTReadPlan(raw);
        let state={strState:"closed",Com_Connected_F:false},captures=[],calls=[],gate=null,hold=false,fail=false,changed=false,nBusy=0;
        const link={View:()=>state,Baudrate:()=>true,Open:async()=>{state={strState:"open",Com_Connected_F:false};return true;},
            Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
            Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
            Command:async(c,o,a,source)=>{
                if(++nBusy!==1)throw Error("overlapped transport");const adr=o[2]*256+o[3];calls.push([c,adr,source]);
                try{
                    if(source==="MDTRead"){if(hold)await new Promise(r=>gate=r);if(fail){a[1]=1;return true;}}
                    const ok=await cmd(c,o,a,source);
                    if(changed&&source==="MDTRead"&&adr===plan[0].nAddress)a[1]=99;
                    return ok;
                }finally{nBusy--;}
            }};
        const live=new TLiveDiagnostic(link,()=>{},a=>captures.push(a),10);
        const until=async f=>{for(let i=0;i<1800;i++){if(f())return;await new Promise(r=>setTimeout(r,2));}throw Error("wait timeout");};
        try{
            await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            if(live.Read_MDT_Var())throw Error("MDT before full");
            live.ReadFull(true);await until(()=>live.bFullFrozen);
            const base=live.objCapture;calls=[];
            if(!live.Read_MDT_Var()||live.objCapture||!live.ViewState().bMDTBusy||
                live.Read_MDT_Var()||live.Read_PcbTest()||live.ReadLamps()||live.ReadSensors()||live.ReadCAN()||live.ReadMeasurements()||
                live.ReadVDC()||live.StartSensorOsc()||live.ReadFull()||live.ResumeActive())
                throw Error("MDT reservation");
            await until(()=>live.bFullFrozen);const first=live.objCapture;
            if(calls.length!==plan.length||live.nFullTotal!==plan.length||live.nFullDone!==plan.length||
                first.IdentityRead!==base.IdentityRead||first.MDTRead.VarMDT_0[0]!==255||!live.T1.Terminated)
                throw Error("MDT freeze");
            await new Promise(r=>setTimeout(r,120));if(calls.length!==plan.length)throw Error("paused wire activity");
            live.ReadLamps();await until(()=>live.bFullFrozen);
            live.Read_PcbTest();await until(()=>live.bFullFrozen);
            if(live.objCapture.MDTRead!==first.MDTRead||!loadDiagnosticSnapshot(live.objCapture,ini).bCapturedLamp||!live.objCapture.PcbRead)
                throw Error("lamp after MDT");
            live.StartSensorOsc();await until(()=>live.objCapture?.SensorHistory);
            if(live.Read_MDT_Var())throw Error("MDT read during sensor stream");
            live.PauseSensorOsc();await until(()=>live.bFullFrozen);
            const recorded=live.objCapture;changed=true;calls=[];
            live.Read_MDT_Var();await until(()=>live.bFullFrozen);
            const d=loadDiagnosticSnapshot(live.objCapture,ini);
            if(calls.length!==plan.length||d.VarMDT[0]!==99||d.Runaway!==12345.6||
                first.MDTRead.VarMDT_0[0]!==255||live.objCapture.SensorHistory!==recorded.SensorHistory||
                live.objCapture.LampRead!==recorded.LampRead||live.objCapture.PcbRead!==recorded.PcbRead||!d.Fl_VarMDT)throw Error("independent repeated MDT read");
            hold=true;live.Read_MDT_Var();await until(()=>gate);
            const len=captures.length;await live.Stop();gate();gate=null;await new Promise(r=>setTimeout(r,120));
            if(live.objCapture||live.objMDTBase||live.bFullBusy||captures.length!==len)throw Error("late MDT response");
            hold=false;fail=true;await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            live.ReadFull();await until(()=>live.bFullFrozen);live.Read_MDT_Var();await until(()=>live.strState==="idle");
            if(live.objCapture||live.objMDTBase||!live.strError)throw Error("failed MDT read");
        }finally{if(gate)gate();await live.Stop();}
    }
})()`,objBrowserContext).then(()=>console.log("4.2.0 live MDT exclusive read, four/three counts, prior and repeated data, sensor stream exclusion, late/failure reset passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`{
    const Form1=new TForm1(),objErrorForm={objData:loadDiagnosticSnapshot(objFullMDT,parseIni(""))};
    const pageOverlays=new Map(),testFields=new Map(),sensorFields=new Map(),rootFields=new Map(),mapStatus=new Map();
    const calls=[];
    const ctx={fillRect(){},fillText(t){calls.push(t);},beginPath(){},moveTo(){},lineTo(){},stroke(){}};
    function field(map,n){
        if(!map.has(n)){
            const input={checked:true,disabled:false};
            map.set(n,{hidden:false,dataset:{component:n},style:{},children:[],value:'',input,
                matches:()=>n.startsWith('Edit'),querySelector:q=>n.startsWith('CheckBox')&&q.includes('input')?input:null,
                hasAttribute:()=>n==='GroupBox40',setAttribute(k,v){this[k]=v;},textContent:'',
                ...(n==='PaintBox2'?{width:652,height:220,getContext:()=>ctx}:{})});
        }
        return map.get(n);
    }
    const sensor={dataset:{component:'TabSheet6'},querySelector:q=>field(sensorFields,q.slice(17,-2))};
    const overlay=(p,map)=>({dataset:{page:p},msg:{textContent:''},querySelector(s){
        if(s==='.overlay-status')return this.msg;
        if(s==='[data-component="TabSheet6"]')return sensor;
        return field(map,s.slice(17,-2));
    }});
    const elRoot=overlay('Form1',rootFields);
    const $=n=>{if(n==='view')return {querySelector:()=>elRoot};
        if(!mapStatus.has(n))mapStatus.set(n,{textContent:''});return mapStatus.get(n);};
    const fn=Function('Form1','objErrorForm','pageOverlays','$',strRefreshVIN+'; return refreshMainDiagnostic;')(Form1,objErrorForm,pageOverlays,$);
    fn();
    if($('mdtVarPanel').hidden||!$('mdtVarStatus').textContent.includes('VarMDT[17] = 16 (0x10)')||
        $('dscFlagsPanel').hidden||$('pcbTestPanel').hidden||rootFields.get('LampABS').dataset.lampState!=='off')throw Error('MDT fixed DOM');
    pageOverlays.set('TabSheet4',overlay('TabSheet4',testFields));fn();
    if(!calls.some(t=>t.includes('12'))||sensorFields.get('Label78').textContent!=='21')throw Error('history preserved DOM');
    objErrorForm.objData=loadDiagnosticSnapshot(objLegacyMDT,parseIni(""));fn();
    if(!sensorFields.get('CheckBox46').input.disabled||$('mdtVarPanel').hidden||
        $('mdtVarStatus').textContent.includes('VarMDT[17] = 16 (0x10)')||!$('mdtVarStatus').textContent.includes('VarMDT[17] = нет данных'))
        throw Error('legacy MDT DOM');
    objErrorForm.objData=loadDiagnosticSnapshot(objFullPcb,parseIni(""));fn();
    if(!$('mdtVarPanel').hidden||$('mdtVarStatus').textContent||$('dscFlagsPanel').hidden)throw Error('prior MDT reset');
    objErrorForm.objData={};fn();
    if(!$('mdtVarPanel').hidden||$('mdtVarStatus').textContent||!$('dscFlagsPanel').hidden||
        rootFields.get('LampABS').dataset.lampState!=='unknown')throw Error('closed MDT reset');
}`,objBrowserContext);
console.log('4.2.0 actual Form1 MDT panel, profile-specific values, previous flags/history, reset passed');

{
    vm.runInContext(`(async()=>{
        const map=new Map(),handlers=new Map();
        const $=id=>{if(!map.has(id))map.set(id,{value:"",disabled:false,textContent:"",checked:false,style:{}});return map.get(id);};
        const nodes=new Map();
        const elCurrent={querySelector:q=>{const id=q.match(/data-component="([^"]+)"/)[1];
            if(!nodes.has(id)){const input={checked:false,disabled:false};nodes.set(id,{querySelector:()=>input,style:{},disabled:false});}
            return nodes.get(id);}};
        const document={hidden:false,addEventListener(){}};
        const EventRegistry={register:(form,name,fn)=>handlers.set(form+"."+name,fn)};
        let state={strState:"closed",Com_Connected_F:false},stateFn=()=>{},opened=0,download,refreshes=0;
        const api=Function("$","elCurrent","document","EventRegistry","ViewUSBComLink","Com_Baudrate","Com_Init","Com_InitBlock","Com_Close","Com_Link_Command","downloadBinary","recordRefresh", 
            'let strCurrent="Form1",objIni=parseIni(""),objRawSnapshot={},objLiveCaptureForReview=null,nSnapshotGeneration=0,objErrorForm={objData:{}},bSerialAvailable=true,bUSBReadBusy=false,fnRefreshLiveUI=()=>{},fnChoicePortShow=()=>{},fnLiveUSBState=()=>{};'+
            'const usbState=s=>fnLiveUSBState(s),usbClear=()=>{},status=()=>{},fnRefreshSKUReview=()=>{},stopDiagnosticCycle=()=>{},refreshMainDiagnostic=()=>recordRefresh(),lifecycle=()=>{};'+
            'function synchronizeConfiguration(){return ()=>{}} function show(){strCurrent=$("forms").value;if(strCurrent==="ChoicePort")fnChoicePortShow();fnRefreshLiveUI();}'+strLiveUI+
            ';return {objLive,show,getData:()=>objErrorForm.objData};');
        const set=s=>{state={...state,...s};stateFn(state);};
        $("usbBaud").value="38400";$("usbCode").value="42";$("errorTag").value="0";$("liveActiveOnly").checked=true;
        const ret=api($,elCurrent,document,EventRegistry,()=>state,()=>true,
            async opts=>{opened++;stateFn=opts.fnState;set({strState:"open"});return true;},
            async()=>{set({strState:"connected",Com_Connected_F:true,objIdent:objLegacyMDT.objIdentification});return true;},
            async()=>{set({strState:"closed",Com_Connected_F:false,objIdent:null});return true;},
            createDiagnosticSimulator(objLegacyMDT),(name,b)=>{download={name,raw:JSON.parse(new TextDecoder().decode(b))};},()=>refreshes++);
        ret.objLive.nInterval=10;
        handlers.get("Form1.BtnStartClick")();if(opened||$("forms").value!=="ChoicePort")throw Error("start must first show ChoicePort");
        if(!nodes.get("RB_A2").querySelector().checked||!nodes.get("RB_A4").querySelector().disabled)throw Error("ChoicePort adapter");
        nodes.get("RB_S1").querySelector().checked=false;nodes.get("RB_S3").querySelector().checked=true;
        handlers.get("ChoicePort.Button1Click")();if($("usbBaud").value!=="100000"||$("forms").value!=="Form1")throw Error("ChoicePort speed");
        handlers.get("Form1.BtnStartClick")();if(opened!==1||!$("errorSnapshot").disabled||!$("usbOpen").disabled)throw Error("physical start / exclusivity");
        for(let n=0;n<500&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.objCapture||$("liveSave").disabled||$("liveErrors").disabled||!ret.getData().bActiveOnly)throw Error("present capture");
        $("liveSave").onclick();if(download?.raw.version!==2||!download.name.endsWith(".json"))throw Error("export");
        if($("liveFullIdentity").disabled||$("liveFull").disabled||!$("liveResume").disabled||!$("liveMeasurements").disabled||!$("liveCAN").disabled||!$("liveVDC").disabled)throw Error("full button initial state");
        $("liveFullIdentity").onclick();
        if(!$("liveSave").disabled||!$("liveFullIdentity").disabled||!$("liveFull").disabled||$("liveProgress").hidden||ret.getData().bActiveOnly)throw Error("capture UI reservation");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSave").disabled||$("liveResume").disabled||!$("liveProgress").hidden||
            !$("liveErrors").textContent.includes("пассивные")||!ret.getData().bCapturedFull||!ret.getData().bLegacyCaptured||ret.objLive.nFullTotal!==255||!ret.getData().bExtendedIdentity)throw Error("full UI result");
        $("liveSave").onclick();if(download.raw.version!==4||!download.raw.IdentityRead||download.raw.DumpEPROM.length!==1024||download.raw.RAMConfig.length!==768||download.raw.Adress_Ident.length!==128||download.raw.ResetVector.length!==8)throw Error("full UI export");
        if($("liveMeasurements").disabled||ret.getData().bCapturedMeasurements)throw Error("measurement button after full capture");
        const base=ret.objLive.objCapture;
        $("liveMeasurements").onclick();
        if(!$("liveMeasurements").disabled||!$("liveSave").disabled||!$("liveFull").disabled||!$("liveResume").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==8||ret.objLive.objCapture||ret.getData().bCapturedFull)throw Error("sample pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveMeasurements").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==8||!ret.getData().bCapturedMeasurements||!ret.getData().bExtendedIdentity||
            ret.objLive.objCapture.capturedAt!==base.capturedAt||ret.objLive.objCapture.IdentityRead!==base.IdentityRead)throw Error("sample UI result");
        $("liveSave").onclick();
        if(!download.raw.MeasurementRead||!download.raw.IdentityRead||download.raw.version!==4||
            !download.name.includes(download.raw.MeasurementRead.capturedAt.replace(/[:.]/g,"-")))throw Error("sample JSON export");
        if($("liveCAN").disabled||ret.getData().bCapturedCAN)throw Error("CAN button after full and AGS");
        const measured=ret.objLive.objCapture;
        $("liveCAN").onclick();
        if(!$("liveCAN").disabled||!$("liveMeasurements").disabled||!$("liveSave").disabled||!$("liveResume").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==8||ret.objLive.objCapture)throw Error("CAN pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveCAN").disabled||$("liveMeasurements").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==8||!ret.getData().bCapturedCAN||!ret.getData().bCapturedMeasurements||
            ret.objLive.objCapture.MeasurementRead!==measured.MeasurementRead)throw Error("CAN UI result");
        $("liveSave").onclick();
        if(!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("CAN JSON export");
        if($("liveSensors").disabled||$("liveVDC").disabled||ret.getData().bCapturedVDC)throw Error("VDC button after other reads");
        const recorded=ret.objLive.objCapture;
        $("liveVDC").onclick();
        if(!$("liveVDC").disabled||!$("liveCAN").disabled||!$("liveMeasurements").disabled||!$("liveSave").disabled||
            !$("liveResume").disabled||$("liveProgress").hidden||$("liveProgress").max!==6||ret.objLive.objCapture)throw Error("VDC pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveVDC").disabled||$("liveCAN").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==6||!ret.getData().bCapturedVDC||!ret.getData().bCapturedCAN||!ret.getData().bCapturedMeasurements||
            ret.objLive.objCapture.CANRead!==recorded.CANRead||ret.objLive.objCapture.MeasurementRead!==recorded.MeasurementRead||
            ret.getData().objMeasurements.PS_CAN_SA!==215||ret.getData().objFirmware.V_PO_STM!==11)throw Error("VDC UI result");
        $("liveSave").onclick();
        if(!download.raw.VDCRead||!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("VDC JSON export");
        const vdc=ret.objLive.objCapture;
        $("liveSensors").onclick();
        if(!$("liveSensors").disabled||!$("liveVDC").disabled||!$("liveSave").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==6)throw Error("sensor pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSensors").disabled||$("liveSave").disabled||
            !ret.getData().bCapturedSensors||ret.getData().objSensOsc.SenOscData[4]!==42||
            ret.objLive.objCapture.VDCRead!==vdc.VDCRead)throw Error("sensor UI result");
        $("liveSave").onclick();
        if(!download.raw.SensorRead||!download.raw.VDCRead||!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead)
            throw Error("sensor JSON export");
        if($("liveSensorStart").disabled||!$("liveSensorPause").disabled||$("liveSensorClear").disabled)throw Error("stream initial controls");
        $("liveSensorStart").onclick();
        if(!$("liveSensorStart").disabled||$("liveSensorPause").disabled||!$("liveSensorClear").disabled||
            !$("liveSave").disabled||!$("liveFull").disabled||!$("liveFullIdentity").disabled||!$("liveResume").disabled||
            !$("liveMDT").disabled||!$("livePcb").disabled||!$("liveLamps").disabled||!$("liveCAN").disabled||!$("liveVDC").disabled||!$("liveSensors").disabled||$("liveProgress").hidden)
            throw Error("running controls");
        const oldDownload=download;
        $("liveSave").onclick();if(download!==oldDownload)throw Error("export during stream");
        for(let n=0;n<1000&&(ret.getData().objSensOsc?.arrHistory.length??0)<2;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.getData().bCapturedSensorHistory||ret.getData().objSensOsc.arrHistory.length<2)throw Error("screen history");
        $("liveSensorPause").onclick();
        if(!$("liveSensorPause").disabled||!$("liveSave").disabled||!$("liveSensorStart").disabled)throw Error("pause pending controls");
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSensorStart").disabled||$("liveSensorClear").disabled||$("liveSave").disabled||
            !$("liveProgress").hidden||!$("liveSensorStart").textContent.includes("Продолжить"))throw Error("paused controls");
        if($("liveLamps").disabled)throw Error("lamp button paused");
        const beforeLamp=ret.objLive.objCapture;
        $("liveLamps").onclick();
        if(!$("liveLamps").disabled||!$("liveSave").disabled||!$("liveSensorStart").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==3)throw Error("lamp pending UI");
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveLamps").disabled||$("liveSave").disabled||$("liveProgress").hidden===false||
            !ret.getData().bCapturedLamp||ret.getData().objSensors.DSC_Flags6!==11||
            ret.objLive.objCapture.SensorHistory!==beforeLamp.SensorHistory)throw Error("lamp UI result");
        if($("livePcb").disabled)throw Error("PCB button paused");
        const beforePcb=ret.objLive.objCapture;
        $("livePcb").onclick();
        if(!$("livePcb").disabled||!$("liveSave").disabled||!$("liveSensorStart").disabled||
            !$("liveLamps").disabled||$("liveProgress").hidden||$("liveProgress").max!==3)
            throw Error("PCB pending UI");
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("livePcb").disabled||$("liveSave").disabled||$("liveProgress").hidden===false||
            !ret.getData().bCapturedPcb||ret.getData().objPcbTest.DBR_Off_Val!==234||
            ret.objLive.objCapture.SensorHistory!==beforePcb.SensorHistory||ret.objLive.objCapture.LampRead!==beforePcb.LampRead)
            throw Error("PCB UI result");
        if($("liveMDT").disabled)throw Error("MDT button paused");
        const beforeMDT=ret.objLive.objCapture;
        $("liveMDT").onclick();
        if(!$("liveMDT").disabled||!$("livePcb").disabled||!$("liveSave").disabled||!$("liveSensorStart").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==3)throw Error("MDT pending UI");
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveMDT").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            !ret.getData().bCapturedMDT||ret.getData().VarMDT[0]!==255||ret.getData().VarMDT[16]!==null||
            ret.objLive.objCapture.SensorHistory!==beforeMDT.SensorHistory||ret.objLive.objCapture.PcbRead!==beforeMDT.PcbRead||
            ret.objLive.objCapture.LampRead!==beforeMDT.LampRead)throw Error("MDT UI result");
        $("liveSave").onclick();
        const count=download.raw.SensorHistory.arrFrames.length;
        if(count<2||!download.raw.MDTRead||!download.raw.PcbRead||!download.raw.LampRead||!download.raw.VDCRead||!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("history JSON export");
        $("liveSensorStart").onclick();
        for(let n=0;n<1000&&(ret.getData().objSensOsc?.arrHistory.length??0)<=count;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.getData().objSensOsc.arrHistory.length<=count)throw Error("resume history");
        $("liveSensorPause").onclick();
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        $("liveSensorClear").onclick();
        for(let n=0;n<200&&ret.getData().objSensOsc;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.getData().objSensOsc||ret.getData().bCapturedSensorHistory||!ret.getData().bCapturedVDC||!$("liveSensorClear").disabled||
            $("liveSensorStart").textContent.includes("Продолжить")||$("liveSensorStart").disabled)throw Error("clear only sensor UI");
        $("liveSensorStart").onclick();
        for(let n=0;n<1000&&!ret.getData().bCapturedSensorHistory;n++)await new Promise(r=>setTimeout(r,2));
        $("liveSensorPause").onclick();
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        $("liveErrors").onclick();if($("forms").value!=="FormError")throw Error("FormError navigation");
        $("liveResume").onclick();if(!$("liveSave").disabled||(ret.getData().bCapturedFull||ret.getData().bExtendedIdentity||ret.getData().bCapturedMeasurements||ret.getData().bCapturedCAN||ret.getData().bCapturedVDC||ret.getData().bCapturedSensors||ret.getData().bCapturedSensorHistory||ret.getData().bCapturedLamp||ret.getData().bCapturedPcb||ret.getData().bCapturedMDT)||!$("liveMDT").disabled||!$("livePcb").disabled||!$("liveLamps").disabled||!$("liveSensorStart").disabled||!$("liveSensorPause").disabled||!$("liveSensorClear").disabled||!$("liveSensors").disabled||!$("liveMeasurements").disabled||!$("liveCAN").disabled||!$("liveVDC").disabled)throw Error("resume reset");
        for(let n=0;n<1000&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.objLive.objCapture?.version!==2||!ret.getData().bActiveOnly)throw Error("active resume");
        handlers.get("Form1.BtnStopClick")();for(let n=0;n<100&&ret.objLive.strState!=="idle";n++)await new Promise(r=>setTimeout(r,2));
        if($("errorSnapshot").disabled||!$("liveSave").disabled||ret.getData().bActiveOnly||!refreshes)throw Error("reset / offline reenabled");
    })()`,objBrowserContext).then(()=>console.log("4.2.0 actual MDT UI action, progress, export, prior history/PCB/lamps, reset passed")).catch(e=>{console.error(e);process.exitCode=1;});
}


// 4.3.0 — original CANRead RAM buffers, distinct from CANRead (CAN/TCO).
objBrowserContext.objLegacyCANRaw=JSON.parse(fs.readFileSync(path.join(__dirname,"../examples/diagnostic-usb-legacy6-can-raw-demo.json"),"utf8"));
vm.runInContext(`(()=>{
    const ini=parseIni(""),copy=d=>JSON.parse(JSON.stringify(d)),raw=objLegacyCANRaw;
    const reject=d=>{let ok=false;try{loadDiagnosticSnapshot(d,ini);}catch(_){ok=true;}if(!ok)throw Error("invalid CANRawRead accepted");};
    const d=loadDiagnosticSnapshot(raw,ini),f=new TForm1();f.objData=d;
    if(!d.bCapturedCANRaw||!d.bCapturedMDT||!d.bCapturedPcb||!d.bCapturedLamp||!d.bCapturedSensorHistory||!d.bCapturedVDC||
        !d.bCapturedCAN||!d.bCapturedMeasurements||!d.bExtendedIdentity||d.Runaway!==12345.6||
        d.canRawCapturedAt!==raw.CANRawRead.capturedAt||latestDiagnosticCaptureAt(raw)!==raw.CANRawRead.capturedAt||
        d.CANData.join(",")!=="0,1,2,3,4,5,6,255,,,,"||d.ADCData.length!==24||d.ADCData[0]!==32||d.ADCData[23]!==55||
        d.TestData.length!==48||d.TestData[0]!==64||d.TestData[31]!==95||d.TestData.slice(32).some(n=>n!==null)||
        d.CANData.slice(8).some(n=>n!==null)||d.objMeasurements.PS_CAN_SA!==215||!canRawReadAvailable(raw))
        throw Error("CANRaw buffer data and independent CAN/TCO");
    const groups=CANRawFields(d);
    if(groups.length!==3||groups[0].arrValues[7].strHex!=="FF"||groups[0].arrValues[8].nValue!==null||
        groups[2].arrValues[32].strHex!==null||!f.ViewCANRawRead().includes("CANData[9] = нет данных")||
        !f.ViewCANRawRead().includes("TestData[32] = 95 (0x5F)")||!f.ViewMeasurementStatus().includes(raw.CANRawRead.capturedAt))
        throw Error("CANRaw indices/HEX");
    const old=copy(raw);delete old.CANRawRead;f.objData=loadDiagnosticSnapshot(old,ini);
    if(f.objData.bCapturedCANRaw||f.objData.CANData||f.objData.ADCData||f.objData.TestData||f.ViewCANRawRead()||
        !f.objData.bCapturedCAN||!f.objData.bCapturedMDT)throw Error("old snapshot reset");
    if(canRawReadAvailable(objFullMDT)||canRawReadAvailable(objLegacyMDT))throw Error("unsupported/zero pointers available");
    const only=copy(raw);for(const k of ["IdentityRead","MeasurementRead","CANRead","VDCRead","SensorRead","SensorHistory","LampRead","PcbRead","MDTRead"])delete only[k];
    f.objData=loadDiagnosticSnapshot(only,ini);
    if(!f.objData.bCapturedCANRaw||!f.ViewCANRawRead()||f.objData.objMeasurements||f.objData.bCapturedCAN)throw Error("raw-only capture");
    for(const mutate of [x=>delete x.CANRawRead.CANData_0,x=>x.CANRawRead.ADCData_1.pop(),x=>x.CANRawRead.TestData_3[0]=256,
        x=>x.CANRawRead.CANData_0[0]=null,x=>delete x.CANRawRead.TestData_3[1],x=>x.CANRawRead.TestData_4=Array(8).fill(0),
        x=>x.CANRawRead.startedAt="1999-01-01T00:00:00Z",x=>x.CANRawRead.capturedAt="invalid",x=>x.CANRawRead.version=2,
        x=>x.CANRawRead=null]){
        const x=copy(raw);mutate(x);reject(x);
    }
    reject({...only,version:1});reject({...only,version:2,capture:"active"});
    reject({...objFullMDT,CANRawRead:raw.CANRawRead});
    for(const [offset,addr] of [[59,0],[59,0x7c],[59,0x18f8],[65,0x18f0],[67,0x18e8],
        [65,0x824],[67,0x868],[65,0x240],[65,0x400],[65,0x500],[65,0x440],[65,0x600],[65,0x680],[65,0x6c0],[65,0x7a2]]){
        const x=copy(raw);x.Adress_Ident[offset]=addr>>8;x.Adress_Ident[offset+1]=addr&255;reject(x);
        if(canRawReadAvailable(x))throw Error("invalid plan available");
    }
})()`,objBrowserContext);
console.log("4.3.0 original CANData/ADCData/TestData indexes, unread positions, strict import and profile gating passed");

vm.runInContext(`(async()=>{
    const raw=objLegacyCANRaw,addresses=[0x824,0x860,0x868,0x870,0x8a0,0x8a8,0x8b0,0x8b8];
    const cmd=createDiagnosticSimulator(raw),calls=[],progress=[],ini=parseIni("");
    const iso=new TFormISO(async(n,o,a,source)=>{calls.push([n,o[2]*256+o[3],source]);return cmd(n,o,a,source);});
    const b={...raw};delete b.CANRawRead;
    const x=await readECUCANRawCapture(iso,b,()=>true,(a,z)=>progress.push([a,z]));
    if(JSON.stringify(calls)!==JSON.stringify(addresses.map(a=>[0x6f,a,"CANRawRead"]))||
        progress.at(-1).join(",")!=="8,8"||progress.length!==8)throw Error("exact CANRaw wire plan");
    for(const k of Object.keys(b))if(x[k]!==b[k])throw Error("prior data altered "+k);
    for(const {strName} of ECUCANRawReadPlan(raw))if(x.CANRawRead[strName].join(",")!==raw.CANRawRead[strName].join(","))throw Error("raw reply");
    for(const missing of [0x820,0x82c,0x878,0x8c0,0x500]){
        if(await cmd(0x6f,Uint8Array.of(0,0,missing>>8,missing&255),new Array(257),"CANRawRead"))throw Error("unread CANRaw address");
    }
    calls.length=0;const d=await acquireDiagnosticSnapshot(iso,raw,ini);
    if(calls.length!==300||d.canRawCapturedAt!==raw.CANRawRead.capturedAt||d.CANData[7]!==255||d.TestData[32]!==null||
        d.objSensOsc.arrHistory.length!==11||!d.bCapturedMDT||!d.bCapturedPcb||!d.bCapturedCAN)throw Error("combined CANRaw replay");
    const only={...raw};for(const k of ["IdentityRead","MeasurementRead","CANRead","VDCRead","SensorRead","SensorHistory","LampRead","PcbRead","MDTRead"])delete only[k];
    let page=4;const session=createDiagnosticSession(only,()=>ini,()=>{},()=>{},()=>page);
    const p=await session.T1.fnCycle();
    if(!p?.bCapturedCANRaw||p.CANData[7]!==255||p.bCapturedCAN)throw Error("CANRaw-only page");
    page=7;if(await session.T1.fnCycle()!==null)throw Error("CANRaw-only ConfigOsc gate");
})()`,objBrowserContext).then(()=>console.log("4.3.0 exact eight 0x6F RAM reads, distinct CAN/TCO and combined replay passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    const raw=objLegacyCANRaw,b={...raw};delete b.CANRawRead;
    let n=0,ok=true;
    try{await readECUCANRawCapture({readRAMBlock:async()=>{n++;return n===8?[1]:Array(8).fill(0);}},b);}catch(_){ok=false;}
    if(ok||n!==8||b.CANRawRead)throw Error("partial CANRaw read");
    n=0;ok=true;try{await readECUCANRawCapture({readRAMBlock:async()=>{n++;return Array(8).fill(0);}},b,()=>n<3);}catch(_){ok=false;}
    if(ok||n!==3||b.CANRawRead)throw Error("cancel CANRaw read");
    for(const invalid of [{...objFullMDT,CANRawRead:raw.CANRawRead},objLegacyMDT]){
        n=0;ok=true;try{await readECUCANRawCapture({readRAMBlock:async()=>{n++;return Array(8).fill(0);}},invalid);}catch(_){ok=false;}
        if(ok||n)throw Error("unsupported raw read requested data");
    }
    const invalid=JSON.parse(JSON.stringify(raw));invalid.CANRawRead.TestData_3.pop();
    n=0;ok=true;try{await acquireDiagnosticSnapshot(new TFormISO(async()=>{n++;return false;}),invalid,parseIni(""));}catch(_){ok=false;}
    if(ok||n)throw Error("invalid CANRaw import requested data");
    for(const [read,section,adr] of [[readECUMeasurementCapture,"MeasurementRead",0x400],
        [readECUCANCapture,"CANRead",0x500],[readECUVDCCapture,"VDCRead",0x440],[readECUSensorCapture,"SensorRead",0x600],
        [readECULampCapture,"LampRead",0x680],[readECUPcbCapture,"PcbRead",0x6c0],[readECUMDTCapture,"MDTRead",0x7a2]]){
        const x=JSON.parse(JSON.stringify(raw));
        for(const k of ["IdentityRead","MeasurementRead","CANRead","VDCRead","SensorRead","SensorHistory","LampRead","PcbRead","MDTRead"])delete x[k];
        x.Adress_Ident[65]=adr>>8;x.Adress_Ident[66]=adr&255;validateECUCANRawRead(x);
        n=0;ok=true;try{await read({readRAMBlock:async()=>{n++;return Array(8).fill(0);}},x);}catch(_){ok=false;}
        if(ok||n||x[section])throw Error("reverse CANRaw overlap "+section);
    }
})()`,objBrowserContext).then(()=>console.log("4.3.0 late partial reply, cancellation, invalid import and reverse overlap guards passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    for(const raw of [objLegacyCANRaw]){
        const cmd=createDiagnosticSimulator(raw),ini=parseIni(""),plan=ECUCANRawReadPlan(raw);
        let state={strState:"closed",Com_Connected_F:false},captures=[],calls=[],gate=null,hold=false,fail=false,changed=false,nBusy=0;
        const link={View:()=>state,Baudrate:()=>true,Open:async()=>{state={strState:"open",Com_Connected_F:false};return true;},
            Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
            Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
            Command:async(c,o,a,source)=>{
                if(++nBusy!==1)throw Error("overlapped transport");const adr=o[2]*256+o[3];calls.push([c,adr,source]);
                try{
                    if(source==="CANRawRead"){if(hold)await new Promise(r=>gate=r);if(fail){a[1]=1;return true;}}
                    const ok=await cmd(c,o,a,source);
                    if(changed&&source==="CANRawRead"&&adr===plan[0].nAddress)a[1]=99;
                    return ok;
                }finally{nBusy--;}
            }};
        const live=new TLiveDiagnostic(link,()=>{},a=>captures.push(a),10);
        const until=async f=>{for(let i=0;i<1800;i++){if(f())return;await new Promise(r=>setTimeout(r,2));}throw Error("wait timeout");};
        try{
            await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            if(live.CANRead())throw Error("CANRaw before full");
            live.ReadFull(true);await until(()=>live.bFullFrozen);
            const base=live.objCapture;calls=[];
            live.objCapture=objFullMDT;if(live.CANRead()||live.objCapture!==objFullMDT||live.bFullBusy||calls.length)throw Error("fixed raw live gate");
            live.objCapture=objLegacyMDT;if(live.CANRead()||!live.bFullFrozen||calls.length)throw Error("zero pointer live gate");
            live.objCapture=base;
            if(!live.CANRead()||live.objCapture||!live.ViewState().bCANRawBusy||
                live.CANRead()||live.Read_MDT_Var()||live.Read_PcbTest()||live.ReadLamps()||live.ReadSensors()||live.ReadCAN()||live.ReadMeasurements()||
                live.ReadVDC()||live.StartSensorOsc()||live.ReadFull()||live.ResumeActive())
                throw Error("CANRaw reservation");
            await until(()=>live.bFullFrozen);const first=live.objCapture;
            if(calls.length!==plan.length||live.nFullTotal!==plan.length||live.nFullDone!==plan.length||
                first.IdentityRead!==base.IdentityRead||first.CANRawRead.CANData_0[0]!==0||!live.T1.Terminated)
                throw Error("CANRaw freeze");
            await new Promise(r=>setTimeout(r,120));if(calls.length!==plan.length)throw Error("paused wire activity");
            live.ReadLamps();await until(()=>live.bFullFrozen);
            live.Read_PcbTest();await until(()=>live.bFullFrozen);
            live.Read_MDT_Var();await until(()=>live.bFullFrozen);
            if(live.objCapture.CANRawRead!==first.CANRawRead||!loadDiagnosticSnapshot(live.objCapture,ini).bCapturedLamp||!live.objCapture.PcbRead||!live.objCapture.MDTRead)
                throw Error("lamp after CANRaw");
            live.StartSensorOsc();await until(()=>live.objCapture?.SensorHistory);
            if(live.CANRead())throw Error("CANRaw read during sensor stream");
            live.PauseSensorOsc();await until(()=>live.bFullFrozen);
            const recorded=live.objCapture;changed=true;calls=[];
            live.CANRead();await until(()=>live.bFullFrozen);
            const d=loadDiagnosticSnapshot(live.objCapture,ini);
            if(calls.length!==plan.length||d.CANData[0]!==99||d.Runaway!==12345.6||
                first.CANRawRead.CANData_0[0]!==0||live.objCapture.SensorHistory!==recorded.SensorHistory||
                live.objCapture.LampRead!==recorded.LampRead||live.objCapture.PcbRead!==recorded.PcbRead||live.objCapture.MDTRead!==recorded.MDTRead||!d.bCapturedCANRaw)throw Error("independent repeated CANRaw read");
            hold=true;live.CANRead();await until(()=>gate);
            const len=captures.length;await live.Stop();gate();gate=null;await new Promise(r=>setTimeout(r,120));
            if(live.objCapture||live.objCANRawBase||live.bFullBusy||captures.length!==len)throw Error("late CANRaw response");
            hold=false;fail=true;await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            live.ReadFull();await until(()=>live.bFullFrozen);live.CANRead();await until(()=>live.strState==="idle");
            if(live.objCapture||live.objCANRawBase||!live.strError)throw Error("failed CANRaw read");
        }finally{if(gate)gate();await live.Stop();}
    }
})()`,objBrowserContext).then(()=>console.log("4.3.0 live CANRaw exclusive read, eight reads, prior and repeated data, sensor stream exclusion, late/failure reset passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`{
    const Form1=new TForm1(),objErrorForm={objData:loadDiagnosticSnapshot(objLegacyCANRaw,parseIni(""))};
    const pageOverlays=new Map(),testFields=new Map(),sensorFields=new Map(),rootFields=new Map(),mapStatus=new Map();
    const calls=[];
    const ctx={fillRect(){},fillText(t){calls.push(t);},beginPath(){},moveTo(){},lineTo(){},stroke(){}};
    function field(map,n){
        if(!map.has(n)){
            const input={checked:true,disabled:false};
            map.set(n,{hidden:false,dataset:{component:n},style:{},children:[],value:'',input,
                matches:()=>n.startsWith('Edit'),querySelector:q=>n.startsWith('CheckBox')&&q.includes('input')?input:null,
                hasAttribute:()=>n==='GroupBox40',setAttribute(k,v){this[k]=v;},textContent:'',
                ...(n==='PaintBox2'?{width:652,height:220,getContext:()=>ctx}:{})});
        }
        return map.get(n);
    }
    const sensor={dataset:{component:'TabSheet6'},querySelector:q=>field(sensorFields,q.slice(17,-2))};
    const overlay=(p,map)=>({dataset:{page:p},msg:{textContent:''},querySelector(s){
        if(s==='.overlay-status')return this.msg;
        if(s==='[data-component="TabSheet6"]')return sensor;
        return field(map,s.slice(17,-2));
    }});
    const elRoot=overlay('Form1',rootFields);
    const $=n=>{if(n==='view')return {querySelector:()=>elRoot};
        if(!mapStatus.has(n))mapStatus.set(n,{textContent:''});return mapStatus.get(n);};
    const fn=Function('Form1','objErrorForm','pageOverlays','$',strRefreshVIN+'; return refreshMainDiagnostic;')(Form1,objErrorForm,pageOverlays,$);
    fn();
    if($('canRawPanel').hidden||!$('canRawStatus').textContent.includes('CANData[8] = 255 (0xFF)')||
        $('dscFlagsPanel').hidden||$('pcbTestPanel').hidden||$('mdtVarPanel').hidden||rootFields.get('LampABS').dataset.lampState!=='off')throw Error('CANRaw legacy DOM');
    pageOverlays.set('TabSheet4',overlay('TabSheet4',testFields));fn();
    if(!calls.some(t=>t.includes('12'))||sensorFields.get('Label78').textContent!=='21')throw Error('history preserved DOM');
    objErrorForm.objData=loadDiagnosticSnapshot(objFullMDT,parseIni(""));fn();
    if(!$('canRawPanel').hidden||$('canRawStatus').textContent||$('mdtVarPanel').hidden)
        throw Error('fixed CANRaw panel reset');
    objErrorForm.objData=loadDiagnosticSnapshot(objFullPcb,parseIni(""));fn();
    if(!$('canRawPanel').hidden||$('canRawStatus').textContent||$('dscFlagsPanel').hidden)throw Error('prior MDT reset');
    objErrorForm.objData={};fn();
    if(!$('canRawPanel').hidden||$('canRawStatus').textContent||!$('dscFlagsPanel').hidden||
        rootFields.get('LampABS').dataset.lampState!=='unknown')throw Error('closed MDT reset');
}`,objBrowserContext);
console.log('4.3.0 actual Form1 CANRaw panel, profile-specific values, previous flags/history, reset passed');

{
    vm.runInContext(`(async()=>{
        const map=new Map(),handlers=new Map();
        const $=id=>{if(!map.has(id))map.set(id,{value:"",disabled:false,textContent:"",checked:false,style:{}});return map.get(id);};
        const nodes=new Map();
        const elCurrent={querySelector:q=>{const id=q.match(/data-component="([^"]+)"/)[1];
            if(!nodes.has(id)){const input={checked:false,disabled:false};nodes.set(id,{querySelector:()=>input,style:{},disabled:false});}
            return nodes.get(id);}};
        const document={hidden:false,addEventListener(){}};
        const EventRegistry={register:(form,name,fn)=>handlers.set(form+"."+name,fn)};
        let state={strState:"closed",Com_Connected_F:false},stateFn=()=>{},opened=0,download,refreshes=0;
        const api=Function("$","elCurrent","document","EventRegistry","ViewUSBComLink","Com_Baudrate","Com_Init","Com_InitBlock","Com_Close","Com_Link_Command","downloadBinary","recordRefresh", 
            'let strCurrent="Form1",objIni=parseIni(""),objRawSnapshot={},objLiveCaptureForReview=null,nSnapshotGeneration=0,objErrorForm={objData:{}},bSerialAvailable=true,bUSBReadBusy=false,fnRefreshLiveUI=()=>{},fnChoicePortShow=()=>{},fnLiveUSBState=()=>{};'+
            'const usbState=s=>fnLiveUSBState(s),usbClear=()=>{},status=()=>{},fnRefreshSKUReview=()=>{},stopDiagnosticCycle=()=>{},refreshMainDiagnostic=()=>recordRefresh(),lifecycle=()=>{};'+
            'function synchronizeConfiguration(){return ()=>{}} function show(){strCurrent=$("forms").value;if(strCurrent==="ChoicePort")fnChoicePortShow();fnRefreshLiveUI();}'+strLiveUI+
            ';return {objLive,show,getData:()=>objErrorForm.objData};');
        const set=s=>{state={...state,...s};stateFn(state);};
        $("usbBaud").value="38400";$("usbCode").value="42";$("errorTag").value="0";$("liveActiveOnly").checked=true;
        const ret=api($,elCurrent,document,EventRegistry,()=>state,()=>true,
            async opts=>{opened++;stateFn=opts.fnState;set({strState:"open"});return true;},
            async()=>{set({strState:"connected",Com_Connected_F:true,objIdent:objLegacyCANRaw.objIdentification});return true;},
            async()=>{set({strState:"closed",Com_Connected_F:false,objIdent:null});return true;},
            createDiagnosticSimulator(objLegacyCANRaw),(name,b)=>{download={name,raw:JSON.parse(new TextDecoder().decode(b))};},()=>refreshes++);
        ret.objLive.nInterval=10;
        handlers.get("Form1.BtnStartClick")();if(opened||$("forms").value!=="ChoicePort")throw Error("start must first show ChoicePort");
        if(!nodes.get("RB_A2").querySelector().checked||!nodes.get("RB_A4").querySelector().disabled)throw Error("ChoicePort adapter");
        nodes.get("RB_S1").querySelector().checked=false;nodes.get("RB_S3").querySelector().checked=true;
        handlers.get("ChoicePort.Button1Click")();if($("usbBaud").value!=="100000"||$("forms").value!=="Form1")throw Error("ChoicePort speed");
        handlers.get("Form1.BtnStartClick")();if(opened!==1||!$("errorSnapshot").disabled||!$("usbOpen").disabled)throw Error("physical start / exclusivity");
        for(let n=0;n<500&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.objCapture||$("liveSave").disabled||$("liveErrors").disabled||!ret.getData().bActiveOnly)throw Error("present capture");
        $("liveSave").onclick();if(download?.raw.version!==2||!download.name.endsWith(".json"))throw Error("export");
        if($("liveFullIdentity").disabled||$("liveFull").disabled||!$("liveResume").disabled||!$("liveMeasurements").disabled||!$("liveCAN").disabled||!$("liveVDC").disabled)throw Error("full button initial state");
        $("liveFullIdentity").onclick();
        if(!$("liveSave").disabled||!$("liveFullIdentity").disabled||!$("liveFull").disabled||$("liveProgress").hidden||ret.getData().bActiveOnly)throw Error("capture UI reservation");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSave").disabled||$("liveResume").disabled||!$("liveProgress").hidden||
            !$("liveErrors").textContent.includes("пассивные")||!ret.getData().bCapturedFull||!ret.getData().bLegacyCaptured||ret.objLive.nFullTotal!==255||!ret.getData().bExtendedIdentity)throw Error("full UI result");
        $("liveSave").onclick();if(download.raw.version!==4||!download.raw.IdentityRead||download.raw.DumpEPROM.length!==1024||download.raw.RAMConfig.length!==768||download.raw.Adress_Ident.length!==128||download.raw.ResetVector.length!==8)throw Error("full UI export");
        if($("liveMeasurements").disabled||ret.getData().bCapturedMeasurements)throw Error("measurement button after full capture");
        const base=ret.objLive.objCapture;
        $("liveMeasurements").onclick();
        if(!$("liveMeasurements").disabled||!$("liveSave").disabled||!$("liveFull").disabled||!$("liveResume").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==8||ret.objLive.objCapture||ret.getData().bCapturedFull)throw Error("sample pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveMeasurements").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==8||!ret.getData().bCapturedMeasurements||!ret.getData().bExtendedIdentity||
            ret.objLive.objCapture.capturedAt!==base.capturedAt||ret.objLive.objCapture.IdentityRead!==base.IdentityRead)throw Error("sample UI result");
        $("liveSave").onclick();
        if(!download.raw.MeasurementRead||!download.raw.IdentityRead||download.raw.version!==4||
            !download.name.includes(download.raw.MeasurementRead.capturedAt.replace(/[:.]/g,"-")))throw Error("sample JSON export");
        if($("liveCAN").disabled||ret.getData().bCapturedCAN)throw Error("CAN button after full and AGS");
        const measured=ret.objLive.objCapture;
        $("liveCAN").onclick();
        if(!$("liveCAN").disabled||!$("liveMeasurements").disabled||!$("liveSave").disabled||!$("liveResume").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==8||ret.objLive.objCapture)throw Error("CAN pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveCAN").disabled||$("liveMeasurements").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==8||!ret.getData().bCapturedCAN||!ret.getData().bCapturedMeasurements||
            ret.objLive.objCapture.MeasurementRead!==measured.MeasurementRead)throw Error("CAN UI result");
        $("liveSave").onclick();
        if(!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("CAN JSON export");
        if($("liveSensors").disabled||$("liveVDC").disabled||ret.getData().bCapturedVDC)throw Error("VDC button after other reads");
        const recorded=ret.objLive.objCapture;
        $("liveVDC").onclick();
        if(!$("liveVDC").disabled||!$("liveCAN").disabled||!$("liveMeasurements").disabled||!$("liveSave").disabled||
            !$("liveResume").disabled||$("liveProgress").hidden||$("liveProgress").max!==6||ret.objLive.objCapture)throw Error("VDC pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveVDC").disabled||$("liveCAN").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==6||!ret.getData().bCapturedVDC||!ret.getData().bCapturedCAN||!ret.getData().bCapturedMeasurements||
            ret.objLive.objCapture.CANRead!==recorded.CANRead||ret.objLive.objCapture.MeasurementRead!==recorded.MeasurementRead||
            ret.getData().objMeasurements.PS_CAN_SA!==215||ret.getData().objFirmware.V_PO_STM!==11)throw Error("VDC UI result");
        $("liveSave").onclick();
        if(!download.raw.VDCRead||!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("VDC JSON export");
        const vdc=ret.objLive.objCapture;
        $("liveSensors").onclick();
        if(!$("liveSensors").disabled||!$("liveVDC").disabled||!$("liveSave").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==6)throw Error("sensor pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSensors").disabled||$("liveSave").disabled||
            !ret.getData().bCapturedSensors||ret.getData().objSensOsc.SenOscData[4]!==42||
            ret.objLive.objCapture.VDCRead!==vdc.VDCRead)throw Error("sensor UI result");
        $("liveSave").onclick();
        if(!download.raw.SensorRead||!download.raw.VDCRead||!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead)
            throw Error("sensor JSON export");
        if($("liveSensorStart").disabled||!$("liveSensorPause").disabled||$("liveSensorClear").disabled)throw Error("stream initial controls");
        $("liveSensorStart").onclick();
        if(!$("liveSensorStart").disabled||$("liveSensorPause").disabled||!$("liveSensorClear").disabled||
            !$("liveSave").disabled||!$("liveFull").disabled||!$("liveFullIdentity").disabled||!$("liveResume").disabled||
            !$("liveCANRaw").disabled||!$("liveMDT").disabled||!$("livePcb").disabled||!$("liveLamps").disabled||!$("liveCAN").disabled||!$("liveVDC").disabled||!$("liveSensors").disabled||$("liveProgress").hidden)
            throw Error("running controls");
        const oldDownload=download;
        $("liveSave").onclick();if(download!==oldDownload)throw Error("export during stream");
        for(let n=0;n<1000&&(ret.getData().objSensOsc?.arrHistory.length??0)<2;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.getData().bCapturedSensorHistory||ret.getData().objSensOsc.arrHistory.length<2)throw Error("screen history");
        $("liveSensorPause").onclick();
        if(!$("liveSensorPause").disabled||!$("liveSave").disabled||!$("liveSensorStart").disabled)throw Error("pause pending controls");
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSensorStart").disabled||$("liveSensorClear").disabled||$("liveSave").disabled||
            !$("liveProgress").hidden||!$("liveSensorStart").textContent.includes("Продолжить"))throw Error("paused controls");
        if($("liveLamps").disabled)throw Error("lamp button paused");
        const beforeLamp=ret.objLive.objCapture;
        $("liveLamps").onclick();
        if(!$("liveLamps").disabled||!$("liveSave").disabled||!$("liveSensorStart").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==3)throw Error("lamp pending UI");
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveLamps").disabled||$("liveSave").disabled||$("liveProgress").hidden===false||
            !ret.getData().bCapturedLamp||ret.getData().objSensors.DSC_Flags6!==11||
            ret.objLive.objCapture.SensorHistory!==beforeLamp.SensorHistory)throw Error("lamp UI result");
        if($("livePcb").disabled)throw Error("PCB button paused");
        const beforePcb=ret.objLive.objCapture;
        $("livePcb").onclick();
        if(!$("livePcb").disabled||!$("liveSave").disabled||!$("liveSensorStart").disabled||
            !$("liveLamps").disabled||$("liveProgress").hidden||$("liveProgress").max!==3)
            throw Error("PCB pending UI");
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("livePcb").disabled||$("liveSave").disabled||$("liveProgress").hidden===false||
            !ret.getData().bCapturedPcb||ret.getData().objPcbTest.DBR_Off_Val!==234||
            ret.objLive.objCapture.SensorHistory!==beforePcb.SensorHistory||ret.objLive.objCapture.LampRead!==beforePcb.LampRead)
            throw Error("PCB UI result");
        if($("liveMDT").disabled)throw Error("MDT button paused");
        const beforeMDT=ret.objLive.objCapture;
        $("liveMDT").onclick();
        if(!$("liveMDT").disabled||!$("livePcb").disabled||!$("liveSave").disabled||!$("liveSensorStart").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==3)throw Error("MDT pending UI");
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveMDT").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            !ret.getData().bCapturedMDT||ret.getData().VarMDT[0]!==255||ret.getData().VarMDT[16]!==null||
            ret.objLive.objCapture.SensorHistory!==beforeMDT.SensorHistory||ret.objLive.objCapture.PcbRead!==beforeMDT.PcbRead||
            ret.objLive.objCapture.LampRead!==beforeMDT.LampRead)throw Error("MDT UI result");
        if($("liveCANRaw").disabled)throw Error("CANRaw button paused");
        const beforeRaw=ret.objLive.objCapture;
        $("liveCANRaw").onclick();
        if(!$("liveCANRaw").disabled||!$("liveMDT").disabled||!$("liveCAN").disabled||!$("liveSave").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==8)throw Error("CANRaw pending UI");
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveCANRaw").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            !ret.getData().bCapturedCANRaw||ret.getData().CANData[7]!==255||ret.getData().CANData[8]!==null||
            ret.objLive.objCapture.SensorHistory!==beforeRaw.SensorHistory||ret.objLive.objCapture.MDTRead!==beforeRaw.MDTRead||
            ret.objLive.objCapture.CANRead!==beforeRaw.CANRead)throw Error("CANRaw UI result");
        $("liveSave").onclick();
        const count=download.raw.SensorHistory.arrFrames.length;
        if(count<2||!download.raw.CANRawRead||!download.raw.MDTRead||!download.raw.PcbRead||!download.raw.LampRead||!download.raw.VDCRead||!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("history JSON export");
        $("liveSensorStart").onclick();
        for(let n=0;n<1000&&(ret.getData().objSensOsc?.arrHistory.length??0)<=count;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.getData().objSensOsc.arrHistory.length<=count)throw Error("resume history");
        $("liveSensorPause").onclick();
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        $("liveSensorClear").onclick();
        for(let n=0;n<200&&ret.getData().objSensOsc;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.getData().objSensOsc||ret.getData().bCapturedSensorHistory||!ret.getData().bCapturedVDC||!$("liveSensorClear").disabled||
            $("liveSensorStart").textContent.includes("Продолжить")||$("liveSensorStart").disabled)throw Error("clear only sensor UI");
        $("liveSensorStart").onclick();
        for(let n=0;n<1000&&!ret.getData().bCapturedSensorHistory;n++)await new Promise(r=>setTimeout(r,2));
        $("liveSensorPause").onclick();
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        $("liveErrors").onclick();if($("forms").value!=="FormError")throw Error("FormError navigation");
        $("liveResume").onclick();if(!$("liveSave").disabled||(ret.getData().bCapturedFull||ret.getData().bExtendedIdentity||ret.getData().bCapturedMeasurements||ret.getData().bCapturedCAN||ret.getData().bCapturedVDC||ret.getData().bCapturedSensors||ret.getData().bCapturedSensorHistory||ret.getData().bCapturedLamp||ret.getData().bCapturedPcb||ret.getData().bCapturedMDT||ret.getData().bCapturedCANRaw)||!$("liveCANRaw").disabled||!$("liveMDT").disabled||!$("livePcb").disabled||!$("liveLamps").disabled||!$("liveSensorStart").disabled||!$("liveSensorPause").disabled||!$("liveSensorClear").disabled||!$("liveSensors").disabled||!$("liveMeasurements").disabled||!$("liveCAN").disabled||!$("liveVDC").disabled)throw Error("resume reset");
        for(let n=0;n<1000&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.objLive.objCapture?.version!==2||!ret.getData().bActiveOnly)throw Error("active resume");
        handlers.get("Form1.BtnStopClick")();for(let n=0;n<100&&ret.objLive.strState!=="idle";n++)await new Promise(r=>setTimeout(r,2));
        if($("errorSnapshot").disabled||!$("liveSave").disabled||ret.getData().bActiveOnly||!refreshes)throw Error("reset / offline reenabled");
    })()`,objBrowserContext).then(()=>console.log("4.3.0 actual CANRaw UI action, progress, export, prior CAN/TCO/MDT/history, reset passed")).catch(e=>{console.error(e);process.exitCode=1;});
}


// 4.4.0 — independent stored firmware CRC/PA; no peripheral or write commands.
for(const [key,file] of [["objFullFirmware","diagnostic-usb-full-firmware-demo.json"],["objLegacyFirmware","diagnostic-usb-legacy6-firmware-demo.json"]])
    objBrowserContext[key]=JSON.parse(fs.readFileSync(path.join(__dirname,"../examples",file),"utf8"));
vm.runInContext(`(()=>{
    const ini=parseIni(""),copy=d=>JSON.parse(JSON.stringify(d));
    const reject=d=>{let ok=false;try{loadDiagnosticSnapshot(d,ini);}catch(_){ok=true;}if(!ok)throw Error("invalid FirmwareRead accepted");};
    for(const raw of [objFullFirmware,objLegacyFirmware]){
        const d=loadDiagnosticSnapshot(raw,ini),f=new TForm1();f.objData=d;
        const p=f.PGM_Osc(),v=d.objFirmwareRead;
        if(!d.bCapturedFirmware||!d.bCapturedMDT||!d.bCapturedPcb||!d.bCapturedLamp||!d.bCapturedSensorHistory||
            !d.bCapturedVDC||!d.bCapturedCAN||!d.bCapturedMeasurements||!d.bExtendedIdentity||
            d.firmwareCapturedAt!==raw.FirmwareRead.capturedAt||latestDiagnosticCaptureAt(raw)!==raw.FirmwareRead.capturedAt||
            d.Runaway!==12345.6||p.Edit129.Text!=="0xABCD1234"||!f.ViewFirmwareRead().includes("не проверка образа ROM")||
            !f.ViewFirmwareRead().includes(raw.FirmwareRead.capturedAt)||f.ViewIdentityStatus().includes("ABCD1234")||
            !f.ViewIdentityStatus().includes("12345678"))throw Error("firmware independent data");
        if(raw.version===3){
            if(!d.Fl_ReadFPROT||v.abPGM_CRC_MC1.join(",")!=="171,205,18,52"||v.PGM_CRC_MC2!=="FEDC5678"||
                p.Edit426.Text!=="0xFEDC5678"||p.Edit130.Text!=="—"||p.GroupBox90.Visible||p.GroupBox92.Visible||!p.GroupBox1110.Visible)
                throw Error("new firmware mapping");
        }else if(d.Fl_ReadFPROT||v.CRC_STM!=="ABCD1234"||v.CRC_PA!=="11223344"||v.TRIM_PA!==165||v.V_PO_PA!==17||
            v.PA_ADC_PWR!==29||Object.hasOwn(v,"FPROT")||Object.hasOwn(v,"TRIM")||p.Edit130.Text!=="0x11223344"||
            p.Label329.Caption!=="TRIM = 0xA5"||p.Label338.Caption!=="Защита FLASH = —"||p.Label334.Caption!=="TRIM = —"||
            p.GroupBox1110.Visible||!p.GroupBox90.Visible||!p.GroupBox92.Visible||p.CheckBox332.Visible||
            !d.bCapturedCANRaw||!f.ViewFirmwareRead().includes("FPROT = нет данных"))throw Error("legacy partial firmware mapping");
        const old=copy(raw);delete old.FirmwareRead;f.objData=loadDiagnosticSnapshot(old,ini);
        if(f.objData.bCapturedFirmware||f.objData.objFirmwareRead||f.PGM_Osc().Edit129.Text!=="0x12345678"||
            !f.ViewFirmwareRead().includes("IdentityRead")||!f.objData.bCapturedMDT)throw Error("identity fallback");
        const only=copy(raw);for(const k of ["IdentityRead","MeasurementRead","CANRead","VDCRead","SensorRead","SensorHistory","LampRead","PcbRead","MDTRead","CANRawRead"])delete only[k];
        f.objData=loadDiagnosticSnapshot(only,ini);
        if(!f.objData.bCapturedFirmware||f.objData.bExtendedIdentity||f.PGM_Osc().Edit129.Text!=="0xABCD1234"||!f.ViewFirmwareRead())
            throw Error("firmware-only capture");
        f.objData={};if(f.ViewFirmwareRead()||f.PGM_Osc().Edit129.Text!=="—"||f.PGM_Osc().Edit130.Text!=="—"||f.PGM_Osc().Edit426.Text!=="—")throw Error("clear firmware");
        for(const mutate of [x=>delete x.FirmwareRead.CRC32_MC3,x=>x.FirmwareRead.CRC32_MC3.pop(),x=>x.FirmwareRead.CRC32_MC3[1]=256,
            x=>x.FirmwareRead.CRC32_MC3[1]=null,x=>delete x.FirmwareRead.CRC32_MC3[1],x=>x.FirmwareRead.FPROT=216,
            x=>x.FirmwareRead.startedAt="1999-01-01T00:00:00Z",x=>x.FirmwareRead.startedAt="2000-01-01T00:00:11.500Z",
            x=>x.FirmwareRead.capturedAt="invalid",x=>x.FirmwareRead.version=2,x=>x.FirmwareRead=null,
            x=>raw.version===3?x.FirmwareRead.TRIM_PA_ICS_C3=Array(8).fill(0):delete x.FirmwareRead.TRIM_PA_ICS_C3]){
            const x=copy(raw);mutate(x);reject(x);
        }
        reject({...only,version:1});reject({...only,version:2,capture:"active"});
    }
    for(const [offset,addr] of [[89,0],[89,0x4a],[89,0x18ff],[85,0x80],[85,0x1900],[89,0x7cc],[89,0x280],
        [89,0x400],[89,0x500],[89,0x440],[89,0x600],[89,0x680],[89,0x6c0],[89,0x7a2],[89,0x824]]){
        const x=copy(objLegacyFirmware);x.Adress_Ident[offset]=addr>>8;x.Adress_Ident[offset+1]=addr&255;reject(x);
        if(firmwareReadAvailable(x))throw Error("invalid firmware plan available");
    }
    for(const Tip_Block of [8,9,10])if(ECUFirmwareReadPlan({...objFullFirmware,Tip_Block})[0].nAddress!==7||firmwareReadCount(Tip_Block)!==1)
        throw Error("fixed firmware plan");
    if(firmwareReadAvailable({...objFullFirmware,Tip_Block:7}))throw Error("type 7 not supported");
})()`,objBrowserContext);
console.log("4.4.0 firmware byte mapping, distinct identity, partial legacy, original fields, reset and strict import passed");

vm.runInContext(`(async()=>{
    for(const [raw,addresses,total] of [[objFullFirmware,[7],222],[objLegacyFirmware,[0x340,0x7cc],302]]){
        const cmd=createDiagnosticSimulator(raw),calls=[],progress=[],ini=parseIni("");
        const iso=new TFormISO(async(n,o,a,source)=>{calls.push([n,o[2]*256+o[3],source]);return cmd(n,o,a,source);});
        const b={...raw};delete b.FirmwareRead;
        const x=await readECUFirmwareCapture(iso,b,()=>true,(a,z)=>progress.push([a,z]));
        if(JSON.stringify(calls)!==JSON.stringify(addresses.map(a=>[0x6f,a,"FirmwareRead"]))||
            progress.at(-1).join(",")!==addresses.length+","+addresses.length)throw Error("exact firmware wire plan");
        for(const k of Object.keys(b))if(x[k]!==b[k])throw Error("prior data altered "+k);
        for(const {strName,nAddress} of ECUFirmwareReadPlan(raw)){
            if(x.FirmwareRead[strName].join(",")!==raw.FirmwareRead[strName].join(","))throw Error("firmware raw reply");
            const out=Uint8Array.of(0,0,nAddress>>8,nAddress&255),id=new Array(257),fresh=new Array(257);
            if(!await cmd(0x6f,out,id)||!await cmd(0x6f,out,fresh,"FirmwareRead")||
                id.slice(1,9).join(",")!==raw.IdentityRead[strName].join(",")||
                fresh.slice(1,9).join(",")!==raw.FirmwareRead[strName].join(","))throw Error("independent shared register");
        }
        for(const missing of [0x004a,0x1824,9])if(await cmd(0x6f,Uint8Array.of(0,0,missing>>8,missing&255),new Array(257),"FirmwareRead"))
            throw Error("unread firmware address");
        calls.length=0;const d=await acquireDiagnosticSnapshot(iso,raw,ini);
        if(calls.length!==total||d.firmwareCapturedAt!==raw.FirmwareRead.capturedAt||!d.bCapturedFirmware||
            d.Runaway!==12345.6||d.objSensOsc.arrHistory.length!==11||!d.bCapturedMDT||!d.bCapturedPcb)throw Error("combined firmware replay");
        const only={...raw};for(const k of ["IdentityRead","MeasurementRead","CANRead","VDCRead","SensorRead","SensorHistory","LampRead","PcbRead","MDTRead","CANRawRead"])delete only[k];
        let page=0;const session=createDiagnosticSession(only,()=>ini,()=>{},()=>{},()=>page);
        if(!(await session.T1.fnCycle())?.bCapturedFirmware)throw Error("firmware-only snapshot");
        page=8;if(await session.T1.fnCycle()!==null)throw Error("Programmer must remain idle");
    }
})()`,objBrowserContext).then(()=>console.log("4.4.0 exact 1/2 reads, independent shared CRC replies, no peripheral access, combined replay passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    for(const raw of [objFullFirmware,objLegacyFirmware]){
        const b={...raw};delete b.FirmwareRead;
        let n=0,ok=true;
        try{await readECUFirmwareCapture({readRAMBlock:async()=>{n++;return [1];}},b);}catch(_){ok=false;}
        if(ok||n!==1||b.FirmwareRead)throw Error("partial firmware read");
        n=0;ok=true;try{await readECUFirmwareCapture({readRAMBlock:async()=>{n++;return Array(8).fill(0);}},b,()=>n<1);}catch(_){ok=false;}
        if(ok||n!==1||b.FirmwareRead)throw Error("cancel firmware read");
        const invalid=JSON.parse(JSON.stringify(raw));invalid.FirmwareRead.CRC32_MC3.pop();
        n=0;ok=true;try{await acquireDiagnosticSnapshot(new TFormISO(async()=>{n++;return false;}),invalid,parseIni(""));}catch(_){ok=false;}
        if(ok||n)throw Error("invalid firmware import requested data");
    }
    for(const [read,section,adr] of [[readECUMeasurementCapture,"MeasurementRead",0x400],
        [readECUCANCapture,"CANRead",0x500],[readECUVDCCapture,"VDCRead",0x440],[readECUSensorCapture,"SensorRead",0x600],
        [readECULampCapture,"LampRead",0x680],[readECUPcbCapture,"PcbRead",0x6c0],[readECUMDTCapture,"MDTRead",0x7a2],
        [readECUCANRawCapture,"CANRawRead",0x824]]){
        const x=JSON.parse(JSON.stringify(objLegacyFirmware));
        for(const k of ["IdentityRead","MeasurementRead","CANRead","VDCRead","SensorRead","SensorHistory","LampRead","PcbRead","MDTRead","CANRawRead"])delete x[k];
        x.Adress_Ident[89]=adr>>8;x.Adress_Ident[90]=adr&255;validateECUFirmwareRead(x);
        let n=0,ok=true;try{await read({readRAMBlock:async()=>{n++;return Array(8).fill(0);}},x);}catch(_){ok=false;}
        if(ok||n||x[section])throw Error("reverse firmware overlap "+section);
    }
})()`,objBrowserContext).then(()=>console.log("4.4.0 partial/cancel, invalid import and reverse-order firmware overlaps passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`{
    const Form1=new TForm1(),objErrorForm={objData:loadDiagnosticSnapshot(objFullFirmware,parseIni(""))};
    const fields=new Map(),side=new Map(),msg={textContent:""};
    function field(name){
        if(!fields.has(name))fields.set(name,{dataset:{component:name},hidden:false,disabled:false,readOnly:false,
            value:"",textContent:"",style:{},children:[],matches:()=>name.startsWith("Edit"),
            querySelector:()=>null,hasAttribute:()=>false});
        return fields.get(name);
    }
    const controls=["ProgStart","SpeedButton1","Button54","CheckBox332","Edit129","Edit130","Edit426"].map(field);
    const root={querySelectorAll:()=>controls};
    const program={dataset:{page:"TabSheet12"},querySelector(q){
        if(q===".overlay-status")return msg;
        if(q==='[data-component="TabSheet12"]')return root;
        return field(q.slice(17,-2));
    }};
    const pageOverlays=new Map([["TabSheet12",program]]);
    const $=name=>{if(!side.has(name))side.set(name,{textContent:""});return side.get(name);};
    const fn=Function("Form1","objErrorForm","pageOverlays","$",strRefreshVIN+"; return refreshMainDiagnostic;")(Form1,objErrorForm,pageOverlays,$);
    fn();
    if($("firmwareReadPanel").hidden||!$("firmwareReadStatus").textContent.includes("FEDC5678")||
        field("Edit129").value!=="0xABCD1234"||field("Edit426").value!=="0xFEDC5678"||!field("Edit129").readOnly||
        !field("GroupBox90").hidden||field("GroupBox1110").hidden||!field("ProgStart").disabled||
        !field("SpeedButton1").disabled||!field("Button54").disabled||!field("CheckBox332").disabled||!msg.textContent.includes("Программирование отключено"))
        throw Error("fixed programmer read-only DOM");
    objErrorForm.objData=loadDiagnosticSnapshot(objLegacyFirmware,parseIni(""));fn();
    if(field("Edit130").value!=="0x11223344"||field("Edit426").value!=="—"||!field("GroupBox1110").hidden||
        field("GroupBox90").hidden||field("GroupBox92").hidden||field("Label329").textContent!=="TRIM = 0xA5"||
        field("Label334").textContent!=="TRIM = —"||!field("ProgStart").disabled||!$("firmwareReadStatus").textContent.includes("FPROT = нет данных"))
        throw Error("legacy programmer read-only DOM");
    objErrorForm.objData=loadDiagnosticSnapshot(objFullMDT,parseIni(""));fn();
    if(field("Edit129").value!=="0x12345678"||!$("firmwareReadStatus").textContent.includes("IdentityRead"))throw Error("identity fallback DOM");
    objErrorForm.objData={};fn();
    if(!$("firmwareReadPanel").hidden||$("firmwareReadStatus").textContent||field("Edit129").value!=="—"||
        field("Edit130").value!=="—"||field("Edit426").value!=="—"||!field("ProgStart").disabled)throw Error("firmware reset DOM");
}`,objBrowserContext);
console.log("4.4.0 actual Programmer fields, disabled controls, identity fallback and clear passed");

vm.runInContext(`(async()=>{
    for(const raw of [objFullFirmware,objLegacyFirmware]){
        const cmd=createDiagnosticSimulator(raw),ini=parseIni(""),plan=ECUFirmwareReadPlan(raw);
        let state={strState:"closed",Com_Connected_F:false},captures=[],calls=[],gate=null,hold=false,fail=false,changed=false,nBusy=0;
        const link={View:()=>state,Baudrate:()=>true,Open:async()=>{state={strState:"open",Com_Connected_F:false};return true;},
            Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
            Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
            Command:async(c,o,a,source)=>{
                if(++nBusy!==1)throw Error("overlapped transport");const adr=o[2]*256+o[3];calls.push([c,adr,source]);
                try{
                    if(source==="FirmwareRead"){if(hold)await new Promise(r=>gate=r);if(fail){a[1]=1;return true;}}
                    const ok=await cmd(c,o,a,source);
                    if(changed&&source==="FirmwareRead"&&adr===plan[0].nAddress)a[1]=99;
                    return ok;
                }finally{nBusy--;}
            }};
        const live=new TLiveDiagnostic(link,()=>{},a=>captures.push(a),10);
        const until=async f=>{for(let i=0;i<1800;i++){if(f())return;await new Promise(r=>setTimeout(r,2));}throw Error("wait timeout");};
        try{
            await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            if(live.ReadFPROT())throw Error("firmware before full");
            live.ReadFull(true);await until(()=>live.bFullFrozen);
            const base=live.objCapture;calls=[];
            if(!live.ReadFPROT()||live.objCapture||!live.ViewState().bFirmwareBusy||
                live.ReadFPROT()||live.Read_MDT_Var()||live.Read_PcbTest()||live.ReadLamps()||live.ReadSensors()||live.ReadCAN()||live.ReadMeasurements()||
                live.ReadVDC()||live.StartSensorOsc()||live.ReadFull()||live.ResumeActive())
                throw Error("firmware reservation");
            await until(()=>live.bFullFrozen);const first=live.objCapture;
            if(calls.length!==plan.length||live.nFullTotal!==plan.length||live.nFullDone!==plan.length||
                first.IdentityRead!==base.IdentityRead||first.FirmwareRead.CRC32_MC3[0]!==171||!live.T1.Terminated)
                throw Error("firmware freeze");
            await new Promise(r=>setTimeout(r,120));if(calls.length!==plan.length)throw Error("paused wire activity");
            live.ReadLamps();await until(()=>live.bFullFrozen);
            live.Read_PcbTest();await until(()=>live.bFullFrozen);
            live.Read_MDT_Var();await until(()=>live.bFullFrozen);
            if(raw.version===4){live.CANRead();await until(()=>live.bFullFrozen);}
            if(live.objCapture.FirmwareRead!==first.FirmwareRead||!loadDiagnosticSnapshot(live.objCapture,ini).bCapturedLamp||!live.objCapture.PcbRead)
                throw Error("lamp after firmware");
            live.StartSensorOsc();await until(()=>live.objCapture?.SensorHistory);
            if(live.ReadFPROT())throw Error("firmware read during sensor stream");
            live.PauseSensorOsc();await until(()=>live.bFullFrozen);
            const recorded=live.objCapture;changed=true;calls=[];
            live.ReadFPROT();await until(()=>live.bFullFrozen);
            const d=loadDiagnosticSnapshot(live.objCapture,ini);
            if(calls.length!==plan.length||(d.objFirmwareRead.abPGM_CRC_MC1??d.objFirmwareRead.CRC_pgm_MC3)[0]!==99||d.Runaway!==12345.6||
                first.FirmwareRead.CRC32_MC3[0]!==171||live.objCapture.SensorHistory!==recorded.SensorHistory||
                live.objCapture.LampRead!==recorded.LampRead||live.objCapture.PcbRead!==recorded.PcbRead||live.objCapture.MDTRead!==recorded.MDTRead||live.objCapture.CANRawRead!==recorded.CANRawRead||!d.bCapturedFirmware)throw Error("independent repeated firmware read");
            hold=true;live.ReadFPROT();await until(()=>gate);
            const len=captures.length;await live.Stop();gate();gate=null;await new Promise(r=>setTimeout(r,120));
            if(live.objCapture||live.objFirmwareBase||live.bFullBusy||captures.length!==len)throw Error("late firmware response");
            hold=false;fail=true;await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            live.ReadFull();await until(()=>live.bFullFrozen);live.ReadFPROT();await until(()=>live.strState==="idle");
            if(live.objCapture||live.objFirmwareBase||!live.strError)throw Error("failed firmware read");
        }finally{if(gate)gate();await live.Stop();}
    }
})()`,objBrowserContext).then(()=>console.log("4.4.0 live firmware exclusive read, one/two reads, prior and repeated data, sensor stream exclusion, late/failure reset passed")).catch(e=>{console.error(e);process.exitCode=1;});

{
    vm.runInContext(`(async()=>{
        const map=new Map(),handlers=new Map();
        const $=id=>{if(!map.has(id))map.set(id,{value:"",disabled:false,textContent:"",checked:false,style:{}});return map.get(id);};
        const nodes=new Map();
        const elCurrent={querySelector:q=>{const id=q.match(/data-component="([^"]+)"/)[1];
            if(!nodes.has(id)){const input={checked:false,disabled:false};nodes.set(id,{querySelector:()=>input,style:{},disabled:false});}
            return nodes.get(id);}};
        const document={hidden:false,addEventListener(){}};
        const EventRegistry={register:(form,name,fn)=>handlers.set(form+"."+name,fn)};
        let state={strState:"closed",Com_Connected_F:false},stateFn=()=>{},opened=0,download,refreshes=0;
        const api=Function("$","elCurrent","document","EventRegistry","ViewUSBComLink","Com_Baudrate","Com_Init","Com_InitBlock","Com_Close","Com_Link_Command","downloadBinary","recordRefresh", 
            'let strCurrent="Form1",objIni=parseIni(""),objRawSnapshot={},objLiveCaptureForReview=null,nSnapshotGeneration=0,objErrorForm={objData:{}},bSerialAvailable=true,bUSBReadBusy=false,fnRefreshLiveUI=()=>{},fnChoicePortShow=()=>{},fnLiveUSBState=()=>{};'+
            'const usbState=s=>fnLiveUSBState(s),usbClear=()=>{},status=()=>{},fnRefreshSKUReview=()=>{},stopDiagnosticCycle=()=>{},refreshMainDiagnostic=()=>recordRefresh(),lifecycle=()=>{};'+
            'function synchronizeConfiguration(){return ()=>{}} function show(){strCurrent=$("forms").value;if(strCurrent==="ChoicePort")fnChoicePortShow();fnRefreshLiveUI();}'+strLiveUI+
            ';return {objLive,show,getData:()=>objErrorForm.objData};');
        const set=s=>{state={...state,...s};stateFn(state);};
        $("usbBaud").value="38400";$("usbCode").value="42";$("errorTag").value="0";$("liveActiveOnly").checked=true;
        const ret=api($,elCurrent,document,EventRegistry,()=>state,()=>true,
            async opts=>{opened++;stateFn=opts.fnState;set({strState:"open"});return true;},
            async()=>{set({strState:"connected",Com_Connected_F:true,objIdent:objLegacyFirmware.objIdentification});return true;},
            async()=>{set({strState:"closed",Com_Connected_F:false,objIdent:null});return true;},
            createDiagnosticSimulator(objLegacyFirmware),(name,b)=>{download={name,raw:JSON.parse(new TextDecoder().decode(b))};},()=>refreshes++);
        ret.objLive.nInterval=10;
        handlers.get("Form1.BtnStartClick")();if(opened||$("forms").value!=="ChoicePort")throw Error("start must first show ChoicePort");
        if(!nodes.get("RB_A2").querySelector().checked||!nodes.get("RB_A4").querySelector().disabled)throw Error("ChoicePort adapter");
        nodes.get("RB_S1").querySelector().checked=false;nodes.get("RB_S3").querySelector().checked=true;
        handlers.get("ChoicePort.Button1Click")();if($("usbBaud").value!=="100000"||$("forms").value!=="Form1")throw Error("ChoicePort speed");
        handlers.get("Form1.BtnStartClick")();if(opened!==1||!$("errorSnapshot").disabled||!$("usbOpen").disabled)throw Error("physical start / exclusivity");
        for(let n=0;n<500&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.objCapture||$("liveSave").disabled||$("liveErrors").disabled||!ret.getData().bActiveOnly)throw Error("present capture");
        $("liveSave").onclick();if(download?.raw.version!==2||!download.name.endsWith(".json"))throw Error("export");
        if($("liveFullIdentity").disabled||$("liveFull").disabled||!$("liveResume").disabled||!$("liveMeasurements").disabled||!$("liveCAN").disabled||!$("liveVDC").disabled)throw Error("full button initial state");
        $("liveFullIdentity").onclick();
        if(!$("liveSave").disabled||!$("liveFullIdentity").disabled||!$("liveFull").disabled||$("liveProgress").hidden||ret.getData().bActiveOnly)throw Error("capture UI reservation");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSave").disabled||$("liveResume").disabled||!$("liveProgress").hidden||
            !$("liveErrors").textContent.includes("пассивные")||!ret.getData().bCapturedFull||!ret.getData().bLegacyCaptured||ret.objLive.nFullTotal!==255||!ret.getData().bExtendedIdentity)throw Error("full UI result");
        $("liveSave").onclick();if(download.raw.version!==4||!download.raw.IdentityRead||download.raw.DumpEPROM.length!==1024||download.raw.RAMConfig.length!==768||download.raw.Adress_Ident.length!==128||download.raw.ResetVector.length!==8)throw Error("full UI export");
        if($("liveMeasurements").disabled||ret.getData().bCapturedMeasurements)throw Error("measurement button after full capture");
        const base=ret.objLive.objCapture;
        $("liveMeasurements").onclick();
        if(!$("liveMeasurements").disabled||!$("liveSave").disabled||!$("liveFull").disabled||!$("liveResume").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==8||ret.objLive.objCapture||ret.getData().bCapturedFull)throw Error("sample pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveMeasurements").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==8||!ret.getData().bCapturedMeasurements||!ret.getData().bExtendedIdentity||
            ret.objLive.objCapture.capturedAt!==base.capturedAt||ret.objLive.objCapture.IdentityRead!==base.IdentityRead)throw Error("sample UI result");
        $("liveSave").onclick();
        if(!download.raw.MeasurementRead||!download.raw.IdentityRead||download.raw.version!==4||
            !download.name.includes(download.raw.MeasurementRead.capturedAt.replace(/[:.]/g,"-")))throw Error("sample JSON export");
        if($("liveCAN").disabled||ret.getData().bCapturedCAN)throw Error("CAN button after full and AGS");
        const measured=ret.objLive.objCapture;
        $("liveCAN").onclick();
        if(!$("liveCAN").disabled||!$("liveMeasurements").disabled||!$("liveSave").disabled||!$("liveResume").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==8||ret.objLive.objCapture)throw Error("CAN pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveCAN").disabled||$("liveMeasurements").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==8||!ret.getData().bCapturedCAN||!ret.getData().bCapturedMeasurements||
            ret.objLive.objCapture.MeasurementRead!==measured.MeasurementRead)throw Error("CAN UI result");
        $("liveSave").onclick();
        if(!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("CAN JSON export");
        if($("liveSensors").disabled||$("liveVDC").disabled||ret.getData().bCapturedVDC)throw Error("VDC button after other reads");
        const recorded=ret.objLive.objCapture;
        $("liveVDC").onclick();
        if(!$("liveVDC").disabled||!$("liveCAN").disabled||!$("liveMeasurements").disabled||!$("liveSave").disabled||
            !$("liveResume").disabled||$("liveProgress").hidden||$("liveProgress").max!==6||ret.objLive.objCapture)throw Error("VDC pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveVDC").disabled||$("liveCAN").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            ret.objLive.nFullTotal!==6||!ret.getData().bCapturedVDC||!ret.getData().bCapturedCAN||!ret.getData().bCapturedMeasurements||
            ret.objLive.objCapture.CANRead!==recorded.CANRead||ret.objLive.objCapture.MeasurementRead!==recorded.MeasurementRead||
            ret.getData().objMeasurements.PS_CAN_SA!==215||ret.getData().objFirmware.V_PO_STM!==11)throw Error("VDC UI result");
        $("liveSave").onclick();
        if(!download.raw.VDCRead||!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("VDC JSON export");
        const vdc=ret.objLive.objCapture;
        $("liveSensors").onclick();
        if(!$("liveSensors").disabled||!$("liveVDC").disabled||!$("liveSave").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==6)throw Error("sensor pending UI");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSensors").disabled||$("liveSave").disabled||
            !ret.getData().bCapturedSensors||ret.getData().objSensOsc.SenOscData[4]!==42||
            ret.objLive.objCapture.VDCRead!==vdc.VDCRead)throw Error("sensor UI result");
        $("liveSave").onclick();
        if(!download.raw.SensorRead||!download.raw.VDCRead||!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead)
            throw Error("sensor JSON export");
        if($("liveSensorStart").disabled||!$("liveSensorPause").disabled||$("liveSensorClear").disabled)throw Error("stream initial controls");
        $("liveSensorStart").onclick();
        if(!$("liveSensorStart").disabled||$("liveSensorPause").disabled||!$("liveSensorClear").disabled||
            !$("liveSave").disabled||!$("liveFull").disabled||!$("liveFullIdentity").disabled||!$("liveResume").disabled||
            !$("liveFirmware").disabled||!$("liveCANRaw").disabled||!$("liveMDT").disabled||!$("livePcb").disabled||!$("liveLamps").disabled||!$("liveCAN").disabled||!$("liveVDC").disabled||!$("liveSensors").disabled||$("liveProgress").hidden)
            throw Error("running controls");
        const oldDownload=download;
        $("liveSave").onclick();if(download!==oldDownload)throw Error("export during stream");
        for(let n=0;n<1000&&(ret.getData().objSensOsc?.arrHistory.length??0)<2;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.getData().bCapturedSensorHistory||ret.getData().objSensOsc.arrHistory.length<2)throw Error("screen history");
        $("liveSensorPause").onclick();
        if(!$("liveSensorPause").disabled||!$("liveSave").disabled||!$("liveSensorStart").disabled)throw Error("pause pending controls");
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveSensorStart").disabled||$("liveSensorClear").disabled||$("liveSave").disabled||
            !$("liveProgress").hidden||!$("liveSensorStart").textContent.includes("Продолжить"))throw Error("paused controls");
        if($("liveLamps").disabled)throw Error("lamp button paused");
        const beforeLamp=ret.objLive.objCapture;
        $("liveLamps").onclick();
        if(!$("liveLamps").disabled||!$("liveSave").disabled||!$("liveSensorStart").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==3)throw Error("lamp pending UI");
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveLamps").disabled||$("liveSave").disabled||$("liveProgress").hidden===false||
            !ret.getData().bCapturedLamp||ret.getData().objSensors.DSC_Flags6!==11||
            ret.objLive.objCapture.SensorHistory!==beforeLamp.SensorHistory)throw Error("lamp UI result");
        if($("livePcb").disabled)throw Error("PCB button paused");
        const beforePcb=ret.objLive.objCapture;
        $("livePcb").onclick();
        if(!$("livePcb").disabled||!$("liveSave").disabled||!$("liveSensorStart").disabled||
            !$("liveLamps").disabled||$("liveProgress").hidden||$("liveProgress").max!==3)
            throw Error("PCB pending UI");
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("livePcb").disabled||$("liveSave").disabled||$("liveProgress").hidden===false||
            !ret.getData().bCapturedPcb||ret.getData().objPcbTest.DBR_Off_Val!==234||
            ret.objLive.objCapture.SensorHistory!==beforePcb.SensorHistory||ret.objLive.objCapture.LampRead!==beforePcb.LampRead)
            throw Error("PCB UI result");
        if($("liveMDT").disabled)throw Error("MDT button paused");
        const beforeMDT=ret.objLive.objCapture;
        $("liveMDT").onclick();
        if(!$("liveMDT").disabled||!$("livePcb").disabled||!$("liveSave").disabled||!$("liveSensorStart").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==3)throw Error("MDT pending UI");
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveMDT").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            !ret.getData().bCapturedMDT||ret.getData().VarMDT[0]!==255||ret.getData().VarMDT[16]!==null||
            ret.objLive.objCapture.SensorHistory!==beforeMDT.SensorHistory||ret.objLive.objCapture.PcbRead!==beforeMDT.PcbRead||
            ret.objLive.objCapture.LampRead!==beforeMDT.LampRead)throw Error("MDT UI result");
        if($("liveCANRaw").disabled)throw Error("CANRaw button paused");
        const beforeRaw=ret.objLive.objCapture;
        $("liveCANRaw").onclick();
        if(!$("liveCANRaw").disabled||!$("liveMDT").disabled||!$("liveCAN").disabled||!$("liveSave").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==8)throw Error("CANRaw pending UI");
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveCANRaw").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            !ret.getData().bCapturedCANRaw||ret.getData().CANData[7]!==255||ret.getData().CANData[8]!==null||
            ret.objLive.objCapture.SensorHistory!==beforeRaw.SensorHistory||ret.objLive.objCapture.MDTRead!==beforeRaw.MDTRead||
            ret.objLive.objCapture.CANRead!==beforeRaw.CANRead)throw Error("CANRaw UI result");
        if($("liveFirmware").disabled)throw Error("firmware button paused");
        const beforeFirmware=ret.objLive.objCapture;
        $("liveFirmware").onclick();
        if(!$("liveFirmware").disabled||!$("liveCANRaw").disabled||!$("liveMDT").disabled||!$("liveSave").disabled||
            $("liveProgress").hidden||$("liveProgress").max!==2)throw Error("firmware pending UI");
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveFirmware").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            !ret.getData().bCapturedFirmware||ret.getData().Fl_ReadFPROT||ret.getData().objFirmwareRead.CRC_PA!=="11223344"||
            ret.objLive.objCapture.SensorHistory!==beforeFirmware.SensorHistory||ret.objLive.objCapture.CANRawRead!==beforeFirmware.CANRawRead||
            ret.objLive.objCapture.IdentityRead!==beforeFirmware.IdentityRead)throw Error("firmware UI result");
        $("liveSave").onclick();
        const count=download.raw.SensorHistory.arrFrames.length;
        if(count<2||!download.raw.FirmwareRead||!download.raw.CANRawRead||!download.raw.MDTRead||!download.raw.PcbRead||!download.raw.LampRead||!download.raw.VDCRead||!download.raw.CANRead||!download.raw.MeasurementRead||!download.raw.IdentityRead||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("history JSON export");
        $("liveSensorStart").onclick();
        for(let n=0;n<1000&&(ret.getData().objSensOsc?.arrHistory.length??0)<=count;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.getData().objSensOsc.arrHistory.length<=count)throw Error("resume history");
        $("liveSensorPause").onclick();
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        $("liveSensorClear").onclick();
        for(let n=0;n<200&&ret.getData().objSensOsc;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.getData().objSensOsc||ret.getData().bCapturedSensorHistory||!ret.getData().bCapturedVDC||!$("liveSensorClear").disabled||
            $("liveSensorStart").textContent.includes("Продолжить")||$("liveSensorStart").disabled)throw Error("clear only sensor UI");
        $("liveSensorStart").onclick();
        for(let n=0;n<1000&&!ret.getData().bCapturedSensorHistory;n++)await new Promise(r=>setTimeout(r,2));
        $("liveSensorPause").onclick();
        for(let n=0;n<1000&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        $("liveErrors").onclick();if($("forms").value!=="FormError")throw Error("FormError navigation");
        $("liveResume").onclick();if(!$("liveSave").disabled||(ret.getData().bCapturedFull||ret.getData().bExtendedIdentity||ret.getData().bCapturedMeasurements||ret.getData().bCapturedCAN||ret.getData().bCapturedVDC||ret.getData().bCapturedSensors||ret.getData().bCapturedSensorHistory||ret.getData().bCapturedLamp||ret.getData().bCapturedPcb||ret.getData().bCapturedMDT||ret.getData().bCapturedCANRaw||ret.getData().bCapturedFirmware)||!$("liveFirmware").disabled||!$("liveFirmware").disabled||!$("liveCANRaw").disabled||!$("liveMDT").disabled||!$("livePcb").disabled||!$("liveLamps").disabled||!$("liveSensorStart").disabled||!$("liveSensorPause").disabled||!$("liveSensorClear").disabled||!$("liveSensors").disabled||!$("liveMeasurements").disabled||!$("liveCAN").disabled||!$("liveVDC").disabled)throw Error("resume reset");
        for(let n=0;n<1000&&!ret.objLive.objCapture;n++)await new Promise(r=>setTimeout(r,2));
        if(ret.objLive.objCapture?.version!==2||!ret.getData().bActiveOnly)throw Error("active resume");
        if($("liveComplete").disabled)throw Error("complete UI disabled");
        $("liveComplete").onclick();
        if(!$("liveComplete").disabled||!$("liveFull").disabled||!$("liveSave").disabled||!$("liveResume").disabled||
            $("liveProgress").hidden||ret.objLive.objCapture)throw Error("complete UI reservation");
        for(let n=0;n<1500&&!ret.objLive.bFullFrozen;n++)await new Promise(r=>setTimeout(r,2));
        if(!ret.objLive.bFullFrozen||$("liveComplete").disabled||$("liveSave").disabled||!$("liveProgress").hidden||
            !$("liveStatus").textContent.includes("Расширенный снимок готов")||ret.objLive.nFullTotal!==302||
            !ret.getData().bCapturedFirmware||!ret.getData().bCapturedCANRaw||ret.getData().bCapturedSensorHistory)throw Error("complete UI result");
        $("liveSave").onclick();
        if(!download.raw.FirmwareRead||!download.raw.CANRawRead||!download.raw.IdentityRead||download.raw.SensorHistory||
            !download.name.includes(latestDiagnosticCaptureAt(download.raw).replace(/[:.]/g,"-")))throw Error("complete UI export");
        handlers.get("Form1.BtnStopClick")();for(let n=0;n<100&&ret.objLive.strState!=="idle";n++)await new Promise(r=>setTimeout(r,2));
        if($("errorSnapshot").disabled||!$("liveSave").disabled||ret.getData().bActiveOnly||!refreshes)throw Error("reset / offline reenabled");
    })()`,objBrowserContext).then(()=>console.log("4.4.0/4.5.0 actual firmware and complete UI actions, progress, export, prior identity/CANRaw/history, reset passed")).catch(e=>{console.error(e);process.exitCode=1;});
}


vm.runInContext(`(async()=>{
    for(const [raw,nBase,nExpected,nGroups] of [[objFullFirmware,180,222,9],[objLegacyFirmware,249,302,10]]){
        const cmd=createDiagnosticSimulator(raw),calls=[],progress=[],ini=parseIni("");
        const iso=new TFormISO(async(c,o,a,s)=>{calls.push([c,o[2]*256+o[3],s]);return cmd(c,o,a,s);});
        const x=await readCompleteDiagnosticCapture(iso,raw.objIdentification,()=>true,(a,b,s)=>progress.push([a,b,s]));
        const arrGroups=ECUCompleteReadPlan(x);
        if(arrGroups.length!==nGroups||calls.length!==nExpected||progress.at(-1)[0]!==nExpected||progress.at(-1)[1]!==nExpected||
            x.version!==raw.version||x.SensorHistory!==undefined||Boolean(x.CANRawRead)!==(raw.version===4))throw Error("complete profile result");
        if(!calls.every(([c])=>[0x6f,0x6b,0x6d,0x75].includes(c)))throw Error("non-read command");
        const expected=arrGroups.flatMap(g=>g.plan.map(r=>r.nAddress));
        if(calls.slice(nBase).map(([c,a])=>c===0x6f?a:-1).join(",")!==expected.join(","))throw Error("combined wire order");
        for(const k of ["DumpEPROM","RAMConfig","ReadAllError","ReadAddError"])
            if(JSON.stringify(x[k])!==JSON.stringify(raw[k]))throw Error("base bytes "+k);
        let prev=Date.parse(x.capturedAt);
        for(const {strSection,plan} of arrGroups){
            const g=x[strSection];if(Date.parse(g.startedAt)<prev||Date.parse(g.capturedAt)<Date.parse(g.startedAt))throw Error("section times "+strSection);
            prev=Date.parse(g.capturedAt);
            for(const r of plan)if(g[r.strName].join(",")!==raw[strSection][r.strName].join(","))throw Error("fresh bytes "+strSection+"/"+r.strName);
        }
        for(let i=1;i<progress.length;i++)if(progress[i][0]<progress[i-1][0]||
            (progress[i-1][1]&&progress[i][1]!==progress[i-1][1])||(progress[i][1]&&progress[i][0]>progress[i][1]))throw Error("nonmonotonic progress");
        if(!progress.some(([a,b,s])=>a===nBase&&b===nExpected&&s==="Проверка плана RAM"))throw Error("preflight progress");
        const d=loadDiagnosticSnapshot(JSON.parse(JSON.stringify(x)),ini);
        for(const k of ["bCapturedFull","bExtendedIdentity","bCapturedMeasurements","bCapturedCAN","bCapturedVDC","bCapturedSensors","bCapturedLamp","bCapturedPcb","bCapturedMDT","bCapturedFirmware"])
            if(!d[k])throw Error("combined decoder "+k);
        if(Boolean(d.bCapturedCANRaw)!==(raw.version===4)||d.bCapturedSensorHistory)throw Error("wrong conditional group");
        const reloaded=await acquireDiagnosticSnapshot(new TFormISO(createDiagnosticSimulator(x)),x,ini);
        if(!reloaded.bCapturedFirmware||reloaded.firmwareCapturedAt!==x.FirmwareRead.capturedAt)throw Error("combined offline replay");
        for(const tip of raw.version===3?[8,9,10]:[6])if(completeDiagnosticReadCount(tip)!==nExpected-nBase)throw Error("profile count");
    }
})()`,objBrowserContext).then(()=>console.log("4.5.0 complete fresh 222/302 read order, monotonic phase progress, raw bytes, timestamp sequence and offline replay passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    const raw=objLegacyFirmware,cmd=createDiagnosticSimulator(raw);
    // Alter only the on-wire header pointer in the simulator response, not
    // the source fixture. The latest optional plan must fail before even the
    // first optional RAM request is sent.
    const start=parseLegacyHeader(raw.ResetVector,raw.Adress_Ident).Program_Start;
    for(const [offset,addr] of [[59,0],[59,0x3fc],[73,0],[115,0x600],[89,0x400],[85,0x1900]]){
        let nCalls=0,err;
        const iso=new TFormISO(async(c,o,a,s)=>{
            nCalls++;const ok=await cmd(c,o,a,s);const n=o[2]*256+o[3];
            if(c===0x6f&&n>=start&&n<start+128){
                for(const [i,b] of [[offset,addr>>8],[offset+1,addr&255]])if(i>=n-start&&i<n-start+8)a[i-(n-start)+1]=b;
            }return ok;
        });
        try{await readCompleteDiagnosticCapture(iso,raw.objIdentification);}catch(e){err=e;}
        if(!err||nCalls!==249)throw Error("preflight sent extra calls "+offset+"/"+addr+": "+nCalls+" "+err);
    }
    for(const [nStop,bCancel] of [[1,true],[180,true],[181,true],[222,true],[181,false],[222,false]]){
        const raw=objFullFirmware,cmd=createDiagnosticSimulator(raw);let n=0,result,err;
        const iso=new TFormISO(async(c,o,a,s)=>{
            n++;if(!bCancel&&n===nStop)return false;return cmd(c,o,a,s);
        });
        try{result=await readCompleteDiagnosticCapture(iso,raw.objIdentification,()=>!bCancel||n<nStop);}catch(e){err=e;}
        if(result||!err||n!==nStop)throw Error("combined cancel / fail at "+nStop);
    }
})()`,objBrowserContext).then(()=>console.log("4.5.0 legacy preflight before extra RAM, first/mid/last cancellation and failure passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    for(const raw of [objFullFirmware,objLegacyFirmware]){
        const cmd=createDiagnosticSimulator(raw),ini=parseIni("");
        let state={strState:"closed",Com_Connected_F:false},captures=[],nCalls=0,nBusy=0,gate,hold=false,fail=false;
        const link={View:()=>state,Baudrate:()=>true,Open:async()=>{state={strState:"open"};return true;},
            Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
            Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
            Command:async(c,o,a,s)=>{
                if(++nBusy!==1)throw Error("overlap");nCalls++;
                try{
                    if(s==="FirmwareRead"&&hold)await new Promise(r=>gate=r);
                    if(s==="FirmwareRead"&&fail)return false;
                    return await cmd(c,o,a,s);
                }finally{nBusy--;}
            }};
        const live=new TLiveDiagnostic(link,()=>{},a=>captures.push(a),10);
        const until=async f=>{for(let i=0;i<1800;i++){if(f())return;await new Promise(r=>setTimeout(r,2));}throw Error("complete timeout");};
        try{
            if(live.ReadComplete())throw Error("idle bundle");
            await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            const nBefore=captures.length;
            nCalls=0;hold=true;
            if(!live.ReadComplete()||!live.ViewState().bFullBundle||live.ReadComplete()||live.ReadFull()||live.ReadMeasurements()||live.ReadCAN()||
                live.ReadVDC()||live.ReadSensors()||live.ReadLamps()||live.Read_PcbTest()||live.Read_MDT_Var()||live.CANRead()||live.ReadFPROT()||
                live.StartSensorOsc()||live.ResumeActive()||live.objCapture)throw Error("complete reservation");
            await until(()=>gate);
            if(captures.length!==nBefore||live.objCapture||live.ViewState().strFullPhase!=="CRC/PA")throw Error("partial publication");
            hold=false;gate();gate=null;
            await until(()=>live.bFullFrozen);
            if(captures.length!==nBefore+1||!live.objCapture.FirmwareRead||!live.T1.Terminated||!live.ViewState().bFullBundle||
                live.nFullDone!==live.nFullTotal||live.nFullTotal!==(raw.version===4?302:222)||nCalls<live.nFullDone)throw Error("complete freeze");
            const nPaused=nCalls;await new Promise(r=>setTimeout(r,120));if(nCalls!==nPaused)throw Error("paused traffic");
            live.StartSensorOsc();if(live.ReadComplete())throw Error("bundle during sensor stream");
            await until(()=>live.objCapture?.SensorHistory);live.PauseSensorOsc();await until(()=>live.bFullFrozen);
            live.ReadComplete();await until(()=>live.bFullFrozen);
            if(live.objCapture.SensorHistory||!live.objCapture.FirmwareRead)throw Error("fresh bundle");
            hold=true;live.ReadComplete();await until(()=>gate);
            const nStop=captures.length;await live.Stop();gate();gate=null;await new Promise(r=>setTimeout(r,120));
            if(live.objCapture||live.bFullBundle||live.nFullDone||captures.length!==nStop)throw Error("late bundle");
            hold=false;fail=true;await live.Start(38400,42,ini,false);await until(()=>live.objCapture);
            live.ReadComplete();await until(()=>live.strState==="idle");
            if(live.objCapture||live.bFullBundle||live.bFullBusy||!live.strError)throw Error("failed bundle reset");
        }finally{if(gate)gate();await live.Stop();}
    }
})()`,objBrowserContext).then(()=>console.log("4.5.0 live exclusive bundle, single publication, freeze, fresh read, sensor exclusion and late/failure reset passed")).catch(e=>{console.error(e);process.exitCode=1;});

// PrepRep: the actual Delphi form component names and handlers are retained.
{
    const files=fs.readdirSync(path.join(__dirname,'../examples')).filter(n=>/^diagnostic.*\.json$/.test(n));
    objBrowserContext.arrReportFixtures=files.map(n=>[n,JSON.parse(fs.readFileSync(path.join(__dirname,'../examples',n),'utf8'))]);
    vm.runInContext(`{
        const ini=parseIni("[Report]\\nNumber=42\\n[Authorized]\\n7=Test <Name>");
        const dt=new Date("2026-01-02T03:04:05.000Z");
        const p=new TFormProtocol();let nAccepted=0;
        for(const [name,raw] of arrReportFixtures){
            const before=JSON.stringify(raw),strIni=ini.exportText();
            // Only fixtures accepted by the existing decoder are reportable.
            try{loadDiagnosticSnapshot(raw,ini);}catch(_){continue;}nAccepted++;
            const r=p.FormShow(raw,ini,name,dt),html=p.Make_DocFile("Отчёт "+name);
            if(r.arrErrors.length!==27||r.arrMeta[1][1]!==raw.version||r.Report.Commissioning_Date!=="2026-01-02"||
                !html.startsWith("<!doctype html>")||!html.includes("Диагностический отчёт ABS Diag")||
                !html.includes("Не протокол проверки исправности")||!html.includes("Предпроверочные условия")||
                JSON.stringify(raw)!==before||ini.exportText()!==strIni)throw Error("report fixture "+name);
            if(raw.version===2){
                if(!r.bActiveOnly||r.arrErrors.some(e=>e[2]!=="—")||r.Report.Vehicle_VIN!==undefined||
                    r.arrConfig[0][1]!==undefined||!html.includes("Только активные ошибки"))throw Error("active-only report");
            }
            if(raw.version===3||raw.version===4){
                if(r.arrMeta[5][1]!==raw.capturedAt||r.arrConfig[1][1]!==1024||
                    (raw.FirmwareRead&&!r.arrReadings.some(([s])=>s==="CRC/PA")))throw Error("full report");
                if(raw.SensorHistory&&!r.arrSections.some(a=>a[0]==="История датчиков"))throw Error("history report");
            }
        }
        if(nAccepted<35)throw Error("insufficient fixture coverage "+nAccepted);
        const d=p.FormShow(objFullFirmware,ini,"full",dt),legacy=new TFormProtocol().FormShow(objLegacyFirmware,ini,"legacy",dt);
        if(d.Report.ECU_DN!==loadDiagnosticSnapshot(objFullFirmware,ini).Decimal_Number||
            d.Report.ECU_CRC!=="12345678  9ABCDEF0"||d.arrErrors[0][1]!=="0x0001"||d.arrErrors[1][2]!=="0x0004"||!d.arrReadings.find(a=>a[0]==="CRC/PA")[1].includes("ABCD1234")||
            !legacy.arrSections.find(a=>a[0]==="Буферы CAN/ADC/Test")[2]||
            d.arrSections.find(a=>a[0]==="Буферы CAN/ADC/Test")[1]!=="Не предусмотрено для профиля")
            throw Error("identity/fresh CRC separation");
        const form=forms.FormProtocol,flatten=n=>[n,...n.children.flatMap(flatten)];
        const names=new Set(flatten(form).map(n=>n.name));
        for(const [n] of arrProtocolFields)if(!names.has(n))throw Error("original report field "+n);
        for(const n of ["Print","Exp","PrnSetup","CB0","CB7","CheckBox4","CheckBox5"])if(!names.has(n))throw Error("original component "+n);
        p.FormClose();let failed=false;try{p.Make_DocFile();}catch(_){failed=true;}
        if(!failed||p.objReport)throw Error("report close");
    }`,objBrowserContext);
    console.log("4.6.0 original PrepRep fields, all accepted snapshot fixtures, active-only/full/legacy, CRC/source timestamps and immutable state passed");
}

vm.runInContext(`{
    const p=new TFormProtocol(),raw=JSON.parse(JSON.stringify(objFullFirmware)),ini=parseIni("[B0]\\n0=<img src=x onerror=alert(1)>\\n[Report]\\nNumber=9");
    const r=p.FormShow(raw,ini,'<script>bad</script>',new Date("2026-01-02T03:04:05.000Z"));
    const html=p.Make_DocFile('x</title><script>alert("x")</script>&../\\\\');
    if(/<script|<img/.test(html)||!html.includes("&lt;script&gt;")||
        !html.includes("Content-Security-Policy")||!html.includes("&amp;")||!html.includes("&lt;img src=x onerror=alert(1)&gt;"))throw Error("unsafe report markup");
    const f=protocolFileName(p.Make_Report("..\\\\evil:/file?"));
    if(/[\\\\/:?]/.test(f)||!f.endsWith(".html"))throw Error("unsafe filename "+f);
    for(const name of ["","  ","x\\nY","x".repeat(181)]){let failed=false;try{p.Make_DocFile(name);}catch(_){failed=true;}if(!failed)throw Error("invalid name");}
    const initial=p.objReport.Report.Report_Name;
    p.Make_DocFile("Local");if(p.objReport.Report.Report_Name!==initial)throw Error("report name changes captured data");
    const invalid={...raw,DumpEPROM:[1]};
    let failed=false;try{p.FormShow(invalid,ini,"bad");}catch(_){failed=true;}
    if(!failed||p.objReport)throw Error("stale invalid report");
}`,objBrowserContext);
console.log("4.6.0 escaped standalone HTML, safe download filename, local name and invalid source reset passed");

// Test the real UI wiring independently of browser serial or DOM rendering.
{
    const src=fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8');
    objBrowserContext.strProtocolUI=src.slice(src.indexOf('        // Local diagnostic report — PrepRep.'),src.indexOf('        // Local configuration comparison — original Form1.Button39Click.'));
    vm.runInContext(`{
        const nodes=new Map(),controls=new Map(),handlers=new Map(),events=new Map();
        const make=()=>({value:"",textContent:"",innerHTML:"",disabled:false,style:{},dataset:{},hidden:false,checked:true,
            querySelector(){return this.input??=make();},setAttribute(k,v){this[k]=v;}});
        const $=n=>{if(!nodes.has(n))nodes.set(n,make());return nodes.get(n);};
        const root={querySelector(q){const n=q.match(/data-component="([^"]+)"/)[1];if(!controls.has(n)){const e=make();e.dataset.component=n;controls.set(n,e);}return controls.get(n);}};
        const EventRegistry={register:(f,h,fn)=>handlers.set(f+"."+h,fn)};
        const doc={body:{classList:{add(){this.active=true;},remove(){this.active=false;}}}};
        let download=null,printed=0,lastPrint="";
        globalThis.print=()=>{printed++;lastPrint=$("protocolPrintHost").innerHTML;};
        globalThis.addEventListener=(k,f)=>events.set(k,f);
        const api=Function("$","root","EventRegistry","document","downloadBinary","status",
            'let elCurrent=root,strCurrent="Form1",objRawSnapshot=null,objLiveCaptureForReview=null,strSnapshotFileName="",objIni=parseIni(""),nProtocolLoadGeneration=-1,nSnapshotGeneration=0,fnRefreshProtocol=()=>{},fnRefreshLiveUI=()=>{};'+
            'let state={strState:"idle"},objLive={get strState(){return state.strState},ViewState:()=>state};'+
            'function show(){handlersBridge("FormProtocol.FormClose");strCurrent=$("forms").value; if(strCurrent==="FormProtocol")handlersBridge("FormProtocol.FormShow");fnRefreshProtocol();}'+
            'function handlersBridge(k){const [f,h]=k.split(".");return EventRegistry.run(f,h);}'+strProtocolUI+
            ';return {setOffline:(raw,name)=>{objRawSnapshot=raw;strSnapshotFileName=name;fnRefreshProtocol();},setLive:(s,raw)=>{state=s;objLiveCaptureForReview=raw;fnRefreshLiveUI();},setLoading:b=>{nProtocolLoadGeneration=b?nSnapshotGeneration:-1;fnRefreshProtocol();},report:()=>objProtocol.objReport};');
        EventRegistry.run=(f,h)=>handlers.get(f+"."+h)?.();
        const ret=api($,root,EventRegistry,doc,(name,b)=>{download={name,text:new TextDecoder().decode(b)};},()=>{});
        if(!$("reportOpen").disabled)throw Error("report initially available");
        ret.setOffline(objFullFirmware,"current.json");
        if($("reportOpen").disabled)throw Error("valid report not enabled");
        handlers.get("Form1.BtnOtchetClick")();
        if($("forms").value!=="FormProtocol"||$("protocolPanel").hidden||$("reportExport").disabled||
            !controls.get("Edit6").readOnly||!controls.get("CB0").input.disabled||controls.get("CB0").input.checked||
            controls.get("Edit9").value!=="12345678  9ABCDEF0"||!$("protocolPreview").innerHTML.includes("current.json"))throw Error("form render");
        controls.get("Edit1").value="Custom <Report>";controls.get("Edit1").oninput();
        $("reportExport").onclick();
        if(!download?.text.includes("Custom &lt;Report&gt;")||!download.name.endsWith(".html"))throw Error("report export");
        $("reportPrint").onclick();
        if(printed!==1||!lastPrint.includes("Custom &lt;Report&gt;")||!doc.body.classList.active)throw Error("print");
        events.get("afterprint")();
        if(doc.body.classList.active||$("protocolPrintHost").innerHTML)throw Error("afterprint reset");
        const old=download;ret.setLoading(true);$("reportExport").onclick();
        if(download!==old||!$("reportExport").disabled||$("protocolPreview").innerHTML||controls.get("Edit9").value)throw Error("pending load report reset");
        ret.setLoading(false);ret.setOffline(objLegacyFirmware,"legacy.json");
        if($("reportExport").disabled||!$("protocolPreview").innerHTML.includes("legacy.json")||controls.get("Edit1").value==="Custom <Report>")throw Error("new source");
        ret.setLive({strState:"connected",bFullBusy:true,bFullFrozen:false,strSensorState:"idle",objCapture:null},null);
        if(!$("reportExport").disabled||!$("reportOpen").disabled||$("protocolPreview").innerHTML)throw Error("partial live report");
        ret.setLive({strState:"connected",bFullFrozen:true,bFullBusy:false,strSensorState:"idle",objCapture:objFullFirmware},objFullFirmware);
        if($("reportExport").disabled||!$("protocolPreview").innerHTML.includes("USB/COM")||$("protocolPreview").innerHTML.includes("legacy.json"))throw Error("frozen report");
        ret.setLive({strState:"connected",bFullFrozen:false,bFullBusy:false,strSensorState:"running",objCapture:objFullFirmware},objFullFirmware);
        if(!$("reportExport").disabled||$("protocolPreview").innerHTML)throw Error("stream report suppression");
        ret.setOffline(null,"");ret.setLive({strState:"idle"},null);
        if(!$("reportOpen").disabled||ret.report()||controls.get("Edit6").value)throw Error("close report");
        $("reportBack").onclick();if($("forms").value!=="Form1"||!$("protocolPanel").hidden)throw Error("back");
        delete globalThis.print;delete globalThis.addEventListener;
    }`,objBrowserContext);
    console.log("4.6.0 actual FormProtocol handlers, original fields and checkboxes, HTML export, print, pending/live/closed source gating passed");
}

// 4.7.0 — read-only Form1.ButtonXBR1Click / 320 Word_Row calls.
vm.runInContext(`(()=>{
    const ini=parseIni(""),raw=Array.from(sku290_full);
    const review=reviewSKU_CFG(raw,8,ini,1000000,{RadioGroup1:0,CheckBox49:false});
    const before=JSON.stringify(review),r=BuildSKUReport(review,"cfg.bin",new Date(0));
    const row=n=>r.arrRows.find(q=>q.nRow===n);
    if(r.arrRows.length!==320||r.arrRows.filter(q=>q.nRow===232).length!==2||
        row(4).strValue!=="2400"||row(4).strUnit!=="Nm"||row(5).strValue!=="Канал CAN"||
        !row(13).strLabel.includes("4S/4M")||row(44).strValue!=="6000"||
        row(9).strValue!=="Диск"||row(219).strValue!==undefined||r.nOverrides!==2||
        r.nMissing!==1||JSON.stringify(review)!==before)throw Error("Word_Row data/provenance");
    const bin=BuildSKUReport(reviewSKU_CFG(raw,8,ini,1000000),"same",new Date(0));
    const asm=new DumpInspection(new Uint8Array(sku290_text),"motText",0,"cfg.asm");
    const txt=BuildSKUReport(reviewSKU_CFG(asm.dataArray,8,ini,1000000),"same",new Date(0));
    if(JSON.stringify(bin.arrRows)!==JSON.stringify(txt.arrRows))throw Error("BIN/ASM parity");
    const partial=BuildSKUReport(reviewSKU_CFG(sku290_partial,8,ini),"partial",new Date(0));
    const missing=BuildSKUReport(reviewSKU_CFG([0],8,ini),"empty",new Date(0));
    if(partial.nMissing<=r.nMissing||missing.nMissing<=partial.nMissing||missing.arrRows.find(q=>q.nRow===44).strValue!==undefined||
       missing.arrRows.find(q=>q.nRow===13).bLabelMissing!==true||
       !missing.arrMeta.find(q=>q[0].includes("Контрольная сумма"))[1].includes("Нет данных"))throw Error("Unknown not default");
    const bad=BuildSKUReport(reviewSKU_CFG(sku290_bad,8,ini),"bad",new Date(0));
    if(!bad.arrMeta.find(q=>q[0].includes("Контрольная сумма"))[1].includes("Не совпадает"))throw Error("bad checksum");
    const invalid=JSON.parse(JSON.stringify(review));invalid.arrRows.find(q=>q.strName==="RadioGroup7"&&q.strProp==="ItemIndex").Stored=999;
    if(!BuildSKUReport(invalid,"bad index").arrRows.find(q=>q.nRow===13).bMissing)throw Error("out of range list");
})()`,objBrowserContext);
console.log("4.7.0 320 source rows, duplicate 232, raw values, derived captions and mass, BIN/ASM parity, partial/missing/bad checksum passed");
vm.runInContext(`(()=>{
    const r=BuildSKUReport(reviewSKU_CFG(sku290_full,8,parseIni("")),"<img src=x onerror=alert(1)> & '",new Date(0));
    const s=skuWordDocument(r);
    if(!s.startsWith("<!doctype html>")||!s.includes("&lt;img")||s.includes("<img")||
       s.includes("<script")||!s.includes("Content-Security-Policy")||
       !s.includes("Нет данных")||!s.includes("не подтверждено")||
       !skuWordFileName(r).endsWith(".html")||skuWordFileName(r).includes("img"))throw Error("HTML export safety");
})()`,objBrowserContext);
console.log("4.7.0 standalone escaped HTML, metadata, missing state and safe filename passed");
{
    const source=fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8');
    objBrowserContext.strSKUWordEvent=source.slice(source.indexOf('        // Original Form1 configuration report entry'),source.indexOf('        // Local ATMEL and S19 review'));
    vm.runInContext(`(async()=>{
        const make=()=>({value:"",textContent:"",innerHTML:"",children:[],files:[],open:false,hidden:false,disabled:false,
            replaceChildren(){this.children=[];},insertRow(){const r=make();this.children.push(r);return r;},
            insertCell(){const c=make();this.children.push(c);return c;},addEventListener(k,f){this[k+"Event"]=f;},
            showModal(){this.open=true;},close(){this.open=false;this.closeEvent?.();}});
        const map=new Map(),$=id=>{if(!map.has(id))map.set(id,make());return map.get(id);};
        const saves=[];
        const f=Function('$','downloadBinary','let objRawSnapshot=null,objLiveCaptureForReview=null,objIni=parseIni(""),fnRefreshSKUReview,fnRefreshProtocol=()=>{};'+strSKUChecksum+strSKUEvents+strSKUWordEvent+
            ';return {setSnapshot:s=>{objRawSnapshot=s;fnRefreshSKUReview();},report:()=>objSKUWordReport};')($,(name,buf)=>saves.push([name,new TextDecoder().decode(buf)]));
        let closed=false;
        if(!EventRegistry.dispatch("Form1","ButtonXBR1Click",{closest:()=>({close(){closed=true;}})})||
            !closed||!$("skuReview").open||$("skuSource").value!=="motText"||!$("skuWordExport").disabled)throw Error("original handler");
        if(EventRegistry.dispatch("MakeCFG","ButtonXBR1Click",null))throw Error("other form unexpectedly bound");
        $("skuTip").value="8";$("skuFile").files=[{name:"cfg.asm",size:sku290_text.length,arrayBuffer:async()=>new Uint8Array(sku290_text).buffer}];
        await $("skuFile").onchange();
        $("skuWordPanel").open=true;$("skuWordPanel").ontoggle();
        if(!f.report()||f.report().arrRows.length!==320||$("skuWordExport").disabled||!$("skuWordPreview").innerHTML.includes("2400"))throw Error("preview");
        $("skuWordExport").onclick();
        if(saves.length!==1||!saves[0][0].endsWith(".html")||!saves[0][1].includes("cfg.asm"))throw Error("export");
        $("skuTip").value="bad";$("skuTip").oninput();$("skuWordExport").onclick();
        if(f.report()||$("skuWordPreview").innerHTML||!$("skuWordExport").disabled||saves.length!==1)throw Error("stale on invalid metadata");
        $("skuSource").value="snapshot";$("skuSource").onchange();f.setSnapshot(sku290_snap);
        $("skuWordPanel").open=true;$("skuWordPanel").ontoggle();
        if(!f.report()||!f.report().strSource.includes("снимок"))throw Error("snapshot preview");
        f.setSnapshot(null);$("skuWordExport").onclick();
        if(f.report()||!$("skuWordExport").disabled||$("skuWordPreview").innerHTML||saves.length!==1)throw Error("snapshot reset");
        $("skuClose").onclick();
        if($("skuReview").open||f.report())throw Error("close");
    })()`,objBrowserContext).then(()=>console.log("4.7.0 original Form1 button and actual report preview/export, source switch, invalid metadata and close reset passed")).catch(e=>{console.error(e);process.exitCode=1;});
}

// 4.8.0 — passive Button39Click / DumpMOT_to_DumpMOTcopy comparison.
vm.runInContext(`(()=>{
    const data=[0,255,42],copy=DumpMOT_to_DumpMOTcopy(data);
    data[0]=99;if(copy[0]!==0||!Object.isFrozen(copy))throw Error("independent copy");
    const reject=f=>{let b=false;try{f();}catch(e){b=true;}if(!b)throw Error("invalid data accepted");};
    for(const a of [[],[256],[-1],[null],[1.5],new Array(3),new Uint8Array(769),new DataView(new ArrayBuffer(1))])
        reject(()=>DumpMOT_to_DumpMOTcopy(a));
    const a=skuCompareSource(sku290_full,"A"),b=skuCompareFile(sku290_text,"motText","B");
    if(a.arrMOT.length!==368||b.arrMOT.length!==768)throw Error("strict import");
    reject(()=>skuCompareFile([49],"motText","bad.asm"));
    reject(()=>skuCompareFile([0],"ram","bad"));
    reject(()=>skuCompareFile(new Uint8Array(32769),"motText","large"));
    const prior=JSON.stringify([a,b]);
    const raw=BuildSKUComparison(a,b,parseIni(""));
    if(raw.objDecoded||raw.objByteCounts.same!==368||raw.objByteCounts.onlyB!==400||raw.objByteCounts.different||
       raw.arrBytes[368].ValueA!==undefined||raw.arrBytes[368].ValueB!==0||raw.nAbsentBoth||JSON.stringify([a,b])!==prior)
        throw Error("raw byte parity / absent not zero");
    const same=BuildSKUComparison(a,a,parseIni(""),8,1000000);
    if(same.objByteCounts.same!==368||same.objDecoded.objCounts.same!==498||same.nAbsentBoth!==400||
       same.objA.nCovered!==365||same.objB.objChecksum.strState!=="match")throw Error("same actual bytes and parameters");
    const full=BuildSKUComparison(a,b,parseIni(""),8,1000000);
    if(full.objDecoded.objCounts.same!==498||full.objDecoded.objCounts.different||full.objDecoded.objCounts.onlyB||
       full.objDecoded.objCounts.onlyA)throw Error("BIN 368 / ASM 768 decoded parity");
    const bad=BuildSKUComparison(a,skuCompareSource(sku290_bad,"bad"),parseIni(""),8,1000000);
    if(bad.objByteCounts.different!==1||bad.objDecoded.objCounts.different!==2||bad.objB.objChecksum.strState!=="mismatch"||
       bad.objA.objChecksum.strState!=="match"||bad.objDecoded.objValidationB.nInvalid<1)throw Error("bad config");
    const partial=skuCompareSource(sku290_partial,"partial"),p=BuildSKUComparison(a,partial,parseIni(""),8);
    if(p.objByteCounts.same!==59||p.objByteCounts.onlyA!==309||p.objDecoded.objCounts.onlyA!==390||
       p.objB.objChecksum.strState!=="missing"||p.objB.nCovered!==59||!p.objDecoded.bDefaultSpeedConst||
       p.objDecoded.arrRows.find(q=>q.strName==="Edit175").ValueB!==undefined)throw Error("partial not default");
    const reverse=BuildSKUComparison(partial,a,parseIni(""),8);
    if(reverse.objByteCounts.onlyB!==309||reverse.objDecoded.objCounts.onlyB!==390)throw Error("symmetric missing");
    const invalid=skuCompareSource([0],"short");
    if(BuildSKUComparison(invalid,invalid,parseIni(""),8).objA.objConfigCheck.Config_Fail!==null)throw Error("unknown Config_Fail");
    for(const [tip,speed] of [[-1,0],[256,0],[8,-1],[8,0x1000000]])reject(()=>BuildSKUComparison(a,b,parseIni(""),tip,speed));
    if(BuildSKUComparison(a,b,parseIni(""),3,2000000).objDecoded.arrRows.some(q=>q.strName==="Edit49"))throw Error("Tip_Block branch");
})()`,objBrowserContext);
console.log("4.8.0 independent immutable DumpMOT copy, strict files, raw / decoded parity, changes, partial both ways, profile and checksum passed");

vm.runInContext(`(()=>{
    const a=skuCompareSource([0,255],"<img src=x onerror=alert(1)>"),b=skuCompareSource([255,255,0],"&<script>bad</script>");
    const r=BuildSKUComparison(a,b,parseIni(""),undefined,0,new Date(0));
    const before=JSON.stringify(r),s=skuCompareDocument(r);
    if(!s.startsWith("<!doctype html>")||!s.includes("&lt;img")||!s.includes("&lt;script&gt;")||s.includes("<img")||s.includes("<script")||
       !s.includes("Content-Security-Policy")||!s.includes("0002")||!s.includes("Нет данных A")||
       !s.includes("Декодирование не выполнено")||!s.includes("Сравниваются только предоставленные байты")||
       skuCompareFileName(r)!=="ABS_Diag-SKU-Compare-1970-01-01T00-00-00-000Z.html"||JSON.stringify(r)!==before)throw Error("secure compare export");
})()`,objBrowserContext);
console.log("4.8.0 safe standalone comparison HTML, missing byte notation, source escaping and filename passed");

{
    const src=fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8');
    objBrowserContext.strCompareUI=src.slice(src.indexOf('        // Local configuration comparison — original Form1.Button39Click.'),src.indexOf('        // Passive Motdump: original Form1.Button26Click opens captured bytes.'));
    objBrowserContext.strCompareNumber=src.slice(src.indexOf('        const skuNumber='),src.indexOf('        const skuRefresh='));
    const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
    for(const id of ["cmpOpen","cmpReview","cmpModeA","cmpModeB","cmpFileA","cmpFileB","cmpExport","cmpBytes","cmpParams"])
        assert.match(html,new RegExp('id="'+id+'"'));
    vm.runInContext(`(async()=>{
        const make=()=>({value:"",textContent:"",children:[],files:[],open:false,hidden:false,disabled:false,checked:false,
            replaceChildren(){this.children=[];},insertRow(){const r=make();this.children.push(r);return r;},
            insertCell(){const c=make();this.children.push(c);return c;},addEventListener(k,f){this[k+"Event"]=f;},
            showModal(){this.open=true;},close(){this.open=false;this.closeEvent?.();}});
        const map=new Map(),$=id=>{if(!map.has(id))map.set(id,make());return map.get(id);},saved=[];
        const f=Function('$','downloadBinary','let objIni=parseIni(""),source=null,fnRefreshProtocol=()=>{};const protocolSource=()=>source;'+strCompareNumber+strCompareUI+
            ';return {source:(raw,name)=>{source=raw?{raw,strSource:name}:null;fnRefreshProtocol();},setIni:()=>{objIni=parseIni("[x]");fnRefreshProtocol();},result:()=>objCmpResult,getSource:side=>objCmpSources[side]};')($,(n,b)=>saved.push([n,new TextDecoder().decode(b)]));
        const file=(name,data)=>({name,size:data.length,arrayBuffer:async()=>new Uint8Array(data).buffer});
        const before=JSON.stringify(sku290_snap);
        f.source(sku290_snap,"accepted.json");
        let closed=false;
        if(!EventRegistry.dispatch("Form1","Button39Click",{closest:()=>({close(){closed=true;}})})||
            !closed||!$("cmpReview").open||$("cmpModeA").value!=="snapshot"||$("cmpModeB").value!=="motText"||
            !$("cmpTip").readOnly||$("cmpTip").value!=="8"||!$("cmpFileLabelA").hidden||
            !f.getSource("A").strName.includes("accepted.json")||!$("cmpExport").disabled)throw Error("original Button39 entry");
        $("cmpFileB").files=[file("compare.asm",sku290_text)];await $("cmpFileB").onchange();
        if(!f.result()||$("cmpDetails").hidden||$("cmpExport").disabled||$("cmpParamsPanel").hidden||
           !$("cmpStatusB").textContent.includes("compare.asm")||JSON.stringify(sku290_snap)!==before)throw Error("snapshot vs CFG compare");
        $("cmpExport").onclick();
        if(saved.length!==1||!saved[0][1].includes("accepted.json")||!saved[0][1].includes("compare.asm"))throw Error("HTML export");
        f.source(null,"");$("cmpExport").onclick();
        if(f.result()||!$("cmpDetails").hidden||!$("cmpExport").disabled||$("cmpBytes").children.length||saved.length!==1)throw Error("snapshot removed / pending");
        f.source(sku290_snap,"new.json");
        if(!f.result()||!f.result().objA.strName.includes("new.json"))throw Error("new snapshot refresh");
        f.setIni();if(!f.result())throw Error("INI refresh");
        for(const raw of [objFullUSB,objLegacyUSB]){
            f.source(raw,"USB/COM frozen");
            const logical=snapshotConfigLogical(raw);
            if(!f.result()||f.result().objA.nBytes!==logical.length||
                JSON.stringify(f.getSource("A").arrMOT)!==JSON.stringify(logical)||
                f.result().objDecoded.Tip_Block!==raw.Tip_Block||
                f.result().objDecoded.SpeedConst!==(snapshotSpeedConst(raw)||1000000))throw Error("v3/v4 logical snapshot profile");
        }
        f.source({version:2,capture:"active",Tip_Block:8},"active-only");
        if(f.result()||!$("cmpExport").disabled||f.getSource("A"))throw Error("active-only missing config");
        $("cmpModeA").value="mot";$("cmpModeA").onchange();
        if(f.result()||$("cmpTip").readOnly||$("cmpTip").value||$("cmpFileLabelA").hidden)throw Error("file mode");
        $("cmpFileA").files=[file("base.bin",sku290_full)];await $("cmpFileA").onchange();
        if(!f.result()||f.result().objDecoded||!$("cmpParamsPanel").hidden||$("cmpExport").disabled||$("cmpBytes").children.length!==400)throw Error("raw without profile");
        $("cmpTip").value="8";$("cmpSpeed").value="1000000";$("cmpSpeed").oninput();
        if(!f.result().objDecoded||$("cmpParamsPanel").hidden||$("cmpParams").children.length)throw Error("decode and equal hidden");
        $("cmpShowEqual").checked=true;$("cmpShowEqual").onchange();
        if($("cmpBytes").children.length!==768||$("cmpParams").children.length!==498)throw Error("show equal");
        $("cmpFilter").value="Edit26";$("cmpFilter").oninput();
        if(!$("cmpParams").children.length||$("cmpParams").children.some(r=>!r.children[0].textContent.startsWith("Edit26")))throw Error("filter");
        $("cmpTip").value="bad";$("cmpTip").oninput();
        if(!f.result()||f.result().objDecoded||!$("cmpParamsPanel").hidden||!$("cmpProfileStatus").textContent.includes("Tip_Block"))throw Error("invalid profile clears decoded only");
        // Late completion of an old file read cannot resurrect a comparison.
        let resolve;
        $("cmpFileB").files=[{name:"old.asm",size:sku290_text.length,arrayBuffer:()=>new Promise(r=>resolve=r)}];
        const pending=$("cmpFileB").onchange();
        if(f.result()||!$("cmpExport").disabled)throw Error("old comparison during load");
        $("cmpModeB").value="mot";$("cmpModeB").onchange();
        $("cmpFileB").files=[file("bad.bin",sku290_bad)];await $("cmpFileB").onchange();
        resolve(new Uint8Array(sku290_text).buffer);await pending;
        if(f.result().objB.strName!=="bad.bin"||f.result().objByteCounts.different!==1)throw Error("late file overwrite");
        $("cmpModeB").value="motText";$("cmpModeB").onchange();$("cmpFileB").files=[file("broken.asm",[49])];await $("cmpFileB").onchange();
        if(f.result()||!$("cmpStatusB").textContent.includes("768")||!$("cmpExport").disabled)throw Error("malformed file");
        $("cmpClear").onclick();if(f.result()||f.getSource("A")||f.getSource("B"))throw Error("clear");
        $("cmpClose").onclick();if($("cmpReview").open||f.result())throw Error("close");
        $("cmpOpen").onclick();if(!$("cmpReview").open||$("cmpModeA").value!=="snapshot"||f.result())throw Error("reopen reset");
        $("cmpReview").cancelEvent();if($("cmpReview").open||f.result())throw Error("cancel");
    })()`,objBrowserContext).then(()=>console.log("4.8.0 original Button39 UI, accepted snapshot gating, file modes, raw / profile, filter, export, malformed/late files and reset passed")).catch(e=>{console.error(e);process.exitCode=1;});
}

// 4.9.0 — captured memory catalog / local Motdump, not a new read command.
{
    const names=fs.readdirSync(path.join(__dirname,'../examples')).filter(n=>n.startsWith("diagnostic-")&&n.endsWith(".json"));
    objBrowserContext.arrMemoryFixtures=names.map(n=>[n,JSON.parse(fs.readFileSync(path.join(__dirname,"../examples",n),"utf8"))]);
    vm.runInContext(`(()=>{
        const ini=parseIni("");
        for(const [name,d] of arrMemoryFixtures){
            const before=JSON.stringify(d),c=BuildSnapshotMemory(d,ini,name);
            if(c.nSnapshotVersion!==d.version||c.Tip_Block!==d.Tip_Block||c.strSource!==name||
                c.nStoredBytes!==c.arrRegions.filter(r=>!r.bDerived).reduce((n,r)=>n+r.arrBytes.length,0)||
                !Object.isFrozen(c)||!Object.isFrozen(c.arrRegions)||JSON.stringify(d)!==before)throw Error("catalog provenance "+name);
            const row=id=>c.arrRegions.find(r=>r.strId===id);
            const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
            for(const r of c.arrRegions){
                if(!Object.isFrozen(r)||!Object.isFrozen(r.arrBytes))throw Error("mutable window");
                if(r.strGroup==="SensorHistory"){
                    const m=r.strName.match(/^Frame(\\d+)\\.(.+)$/);
                    if(!m||!equal(r.arrBytes,d.SensorHistory.arrFrames[Number(m[1])-1][m[2]]))throw Error("history byte mismatch");
                }else if(r.strGroup.endsWith("Read")){
                    if(!equal(r.arrBytes,d[r.strGroup][r.strName]))throw Error("response bytes "+r.strId);
                }
                if(r.strKind==="selector"&&r.arrBytes.length!==8)throw Error("selector size");
            }
            if(!equal(row("ReadAllError").arrBytes,d.ReadAllError)||row("ReadAllError").strKind!=="offset")throw Error("active reply");
            if(d.version===2){
                if(c.arrRegions.length!==2||row("DumpEPROM")||row("RAMConfig"))throw Error("active-only invented memory");
            }else{
                if(!equal(row("DumpEPROM").arrBytes,d.DumpEPROM))throw Error("EEPROM parity");
                if(d.version===1){
                    if(row("DumpEPROM").strKind!=="offset"||row("DumpEPROM").nBase!==null||row("RAMConfig")||
                      (d.DumpMOT!==undefined&&(!equal(row("DumpMOT").arrBytes,d.DumpMOT)||row("DumpMOT").nBase!==null)))throw Error("v1 offset");
                }else{
                    if(!equal(row("RAMConfig").arrBytes,d.RAMConfig)||row("DumpEPROM").nBase!==0||row("DumpEPROM").arrBytes.length!==1024)throw Error("full source");
                    if(d.version===3){
                        if(row("RAMConfig").nBase!==0x8000||!row("DumpMOT").bDerived||row("DumpMOT").strKind!=="offset"||
                           !equal(row("DumpMOT").arrBytes,d.RAMConfig.slice(1))||
                           c.arrRegions.some(r=>r.strGroup.endsWith("Read")&&r.strKind!=="selector"))throw Error("v3 wire vs logical");
                    }else{
                        const l=parseLegacyHeader(d.ResetVector,d.Adress_Ident);
                        if(row("RAMConfig").nBase!==l.DumpMOTStart||row("DumpMOT")||row("ResetVector").nBase!==0xFFF8||
                           row("Adress_Ident").nBase!==l.Program_Start||row("EEPROMMap").nBase!==l.adrEEPROM_ATMEGA||
                           row("ROMChecksum").nBase!==l.adrCheckSumRom||!equal(row("EEPROMMap").arrBytes,d.EEPROMMap)||
                           c.arrRegions.some(r=>r.strGroup.endsWith("Read")&&r.strKind!=="address"))throw Error("legacy header");
                    }
                }
            }
            if(c.nHistory!==(d.SensorHistory?.arrFrames.length??0)||c.nDropped!==(d.SensorHistory?.nDropped??0))throw Error("history count");
        }
        if(arrMemoryFixtures.length<45)throw Error("missing demo fixtures");
    })()`,objBrowserContext);
    console.log("4.9.0 all "+names.length+" accepted snapshot fixtures, v1/v2/v3/v4, exact raw bytes, wire/logical offsets, selector/address and history passed");
}

vm.runInContext(`(()=>{
    const d=JSON.parse(JSON.stringify(objFullFirmware));
    d.VDCRead.Test_VAR7[0]^=1;
    const c=BuildSnapshotMemory(d,parseIni(""),"<source>");
    const at=id=>c.arrRegions.find(q=>q.strId===id);
    const i=at("IdentityRead.Test_VAR7"),v=at("VDCRead.Test_VAR7");
    if(i===v||i.nBase!==v.nBase||i.strKind!=="selector"||v.strKind!=="selector"||
        snapshotMemoryByteLocation(i,7)!=="0007"||!snapshotMemoryLocation(i).includes("Селектор")||
        JSON.stringify(i.arrBytes)!==JSON.stringify(d.IdentityRead.Test_VAR7)||JSON.stringify(v.arrBytes)!==JSON.stringify(d.VDCRead.Test_VAR7))
        throw Error("independent overlapping records");
    const a=at("RAMConfig"),p=snapshotMemoryPage(a,1);
    if(p.nStart!==256||p.nEnd!==400||p.nPages!==2||p.arrRows.length!==9||p.arrRows[0].strLocation!=="8100"||
        p.arrRows.at(-1).arrCells.at(-1).strLocation!=="818F")throw Error("page grid");
    const q=snapshotMemoryPage(at("DumpMOT"),1);
    if(q.arrRows.at(-1).arrCells.at(-1)!==null||q.arrRows.at(-1).arrCells.at(-2).nOffset!==398)throw Error("incomplete row must not fill");
    const bin=snapshotMemoryBinary(i);bin[0]^=255;
    if(i.arrBytes[0]!==d.IdentityRead.Test_VAR7[0]||snapshotMemoryBinary(i).length!==8||!snapshotMemoryFileName(i,c).includes("selector_"))throw Error("immutable export");
    const j=JSON.parse(snapshotMemoryJSON(c));
    if(j.strFormat!=="ABS-Diag-SnapshotMemory-v1"||j.version!==undefined||j.strSource!=="<source>"||
        JSON.stringify(j.arrRegions)!==JSON.stringify(c.arrRegions)||snapshotMemoryFind(c,"Configuration","RAMConfig").length!==2||
        snapshotMemoryFind(c,"","nonexistent").length!==0)throw Error("catalog export/filter");
    const reject=f=>{let b=false;try{f();}catch(_){b=true;}if(!b)throw Error("invalid source accepted");};
    reject(()=>snapshotMemoryPage(a,2));reject(()=>snapshotMemoryPage(a,-1));reject(()=>snapshotMemoryByteLocation(a,400));
    reject(()=>BuildSnapshotMemory({...d,ReadAllError:new Array(26)},parseIni("")));
    reject(()=>BuildSnapshotMemory({...d,FirmwareRead:{...d.FirmwareRead,CRC32_MC3:[0]}},parseIni("")));
    reject(()=>BuildSnapshotMemory({...d,SensorHistory:{...d.SensorHistory,nDropped:-1}},parseIni("")));
    const v4=BuildSnapshotMemory(objLegacyFirmware,parseIni(""));
    const h=v4.arrRegions.find(r=>r.strId==="SensorHistory.Frame001.Wheel0_Speed");
    if(!h||h.strKind!=="address"||h.strCapturedAt!==objLegacyFirmware.SensorHistory.arrFrames[0].capturedAt||
        snapshotMemoryByteLocation(h,7)!==snapshotMemoryHex(h.nBase+7))throw Error("history address and time");
})()`,objBrowserContext);
console.log("4.9.0 independent overlapping response records, page and partial cells, BIN exact copy, catalog JSON/filter, invalid source and history passed");

{
    const src=fs.readFileSync(path.join(__dirname,'../UI.js'),'utf8');
    objBrowserContext.strMemUI=src.slice(src.indexOf('        // Passive Motdump: original Form1.Button26Click opens captured bytes.'),src.lastIndexOf('\n    }\n\n    return { initialize };'));
    const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
    for(const id of ["memOpen","memReview","memGroup","memFilter","memRegion","memRows","memSaveBin","memSaveJSON"])
        assert.match(html,new RegExp('id="'+id+'"'));
    vm.runInContext(`(()=>{
        const make=()=>({value:"",textContent:"",children:[],open:false,hidden:false,disabled:false,checked:false,
            classList:{s:new Set(),add(x){this.s.add(x);},remove(x){this.s.delete(x);}},
            replaceChildren(){this.children=[];this.value="";},append(x){this.children.push(x);if(this.children.length===1)this.value=x.value;},
            insertRow(){const r=make();this.children.push(r);return r;},insertCell(){const c=make();this.children.push(c);return c;},
            addEventListener(k,f){this[k+"Event"]=f;},showModal(){this.open=true;},close(){this.open=false;this.closeEvent?.();}});
        const map=new Map(),$=id=>{if(!map.has(id))map.set(id,make());return map.get(id);},saved=[];
        const doc={createElement:()=>make()};
        const f=Function('$','document','downloadBinary','let objIni=parseIni(""),src=null,fnRefreshProtocol=()=>{},fnRefreshSensorMemoryButtons=()=>{};const pageOverlays=new Map(),protocolSource=()=>src;'+strMemUI+
            ';return {source:(raw,name,notify=true)=>{src=raw?{raw,strSource:name}:null;if(notify)fnRefreshProtocol();},catalog:()=>objMemory,region:()=>objMemRegion,page:()=>nMemPage,selected:()=>nMemSelected};')($,doc,(n,b)=>saved.push([n,Array.from(b)]));
        let closed=false;
        if(!EventRegistry.dispatch("Form1","Button26Click",{closest:()=>({close(){closed=true;}})})||
            !closed||!$("memReview").open||!$("memData").hidden||!$("memSaveJSON").disabled)throw Error("original Button26 without source");
        f.source(objFullFirmware,"accepted.json");
        if(!f.catalog()||$("memData").hidden||$("memGroup").value!=="Configuration"||f.region().strId!=="RAMConfig"||
            $("memRows").children.length!==16||$("memAxisHead").textContent!=="Адрес HEX")throw Error("snapshot preview");
        $("memNext").onclick();if(f.page()!==1||$("memRows").children.length!==9||!$("memNext").disabled||f.selected()!==256)throw Error("next page");
        $("memOffset").value="018F";$("memGo").onclick();if(f.selected()!==399||!$("memByteInfo").textContent.includes("818F"))throw Error("goto");
        $("memOffset").value="0190";$("memGo").onclick();if(!$("memOffsetStatus").textContent||f.selected()!==399)throw Error("outside region");
        $("memRadix").value="dec";$("memRadix").onchange();if($("memRows").children[0].children[1].textContent!==String(objFullFirmware.RAMConfig[256]))throw Error("DEC display");
        $("memRows").children[0].children[2].onclick();if(f.selected()!==257)throw Error("byte select");
        $("memSaveBin").onclick();$("memSaveJSON").onclick();
        if(saved.length!==2||JSON.stringify(saved[0][1])!==JSON.stringify(objFullFirmware.RAMConfig)||
            JSON.parse(new TextDecoder().decode(new Uint8Array(saved[1][1]))).strFormat!=="ABS-Diag-SnapshotMemory-v1")throw Error("exact exports");
        $("memGroup").value="IdentityRead";$("memGroup").onchange();
        $("memFilter").value="Test_VAR7";$("memFilter").oninput();
        if(f.region().strId!=="IdentityRead.Test_VAR7"||$("memAxisHead").textContent!=="Смещение HEX"||
            !$("memRegionInfo").textContent.includes("Селектор")||$("memRows").children.length!==1||
            $("memRows").children[0].children[9].textContent!=="—")throw Error("selector and filter");
        $("memFilter").value="NOTFOUND";$("memFilter").oninput();
        if(f.region()||!$("memSaveBin").disabled||$("memRows").children.length)throw Error("no results reset");
        f.source(objLegacyFirmware,"legacy.json");
        if(f.region().strId!=="RAMConfig"||f.region().nBase!==parseLegacyHeader(objLegacyFirmware.ResetVector,objLegacyFirmware.Adress_Ident).DumpMOTStart||
            $("memFilter").value!=="")throw Error("switch source");
        f.source(null,"",false);$("memSaveBin").onclick();$("memSaveJSON").onclick();
        if(saved.length!==2||f.catalog()||!$("memData").hidden||$("memRows").children.length)throw Error("stale export guarded");
        f.source({...objFullFirmware,DumpEPROM:[0]},"bad");
        if(f.catalog()||!$("memData").hidden||!$("memStatus").textContent.includes("Ошибка"))throw Error("invalid source reset");
        f.source(objFullFirmware,"new");$("memClose").onclick();
        if($("memReview").open||f.catalog()||$("memRows").children.length||!$("memSaveBin").disabled)throw Error("close reset");
        $("memOpen").onclick();if(!$("memReview").open||!f.catalog())throw Error("reopen current");
        $("memReview").cancelEvent();if($("memReview").open||f.catalog())throw Error("cancel reset");
    })()`,objBrowserContext);
    console.log("4.9.0 original Button26 UI, Motdump paging/goto/DEC/cell selection, exact exports, filtering, source refresh and stale export/reset passed");
}

// 5.0.0: actual files, original LoadFileCar name, parsing and UI generations.
{
    const objCarContext = vm.createContext({TextDecoder, TextEncoder, setTimeout, clearTimeout});
    for (const strFile of ["Delphi.js", "Ini.js", "Poly_Unit.js", "OfflineModes.js", "CarProfiles.js", "Chart.js", "PolygonIni.js", "RoadTest.js", "OscIni.js"])
        vm.runInContext(fs.readFileSync(path.join(__dirname,"..",strFile),"utf8"),objCarContext);
    const names = ["car-model-demo-a.car","car-model-demo-b.car","car-model-invalid-demo.car"];
    objCarContext.arrFixture = names.map(name=>({name,bytes:Array.from(fs.readFileSync(path.join(__dirname,"..","examples",name)))}));
    const strUI = fs.readFileSync(path.join(__dirname,"..","UI.js"),"utf8");
    const strUIBlock = strUI.slice(strUI.indexOf("        function syncModelRunControls()"),strUI.indexOf("        function cancelOfflineModel()")) +
        strUI.slice(strUI.indexOf("        function syncCarSelectors()"),strUI.indexOf('        // Separate passive memory viewer'));
    vm.runInContext(`globalThis.makeCarFile=(n, name=arrFixture[n].name)=>({
        name, size:arrFixture[n].bytes.length, arrayBuffer:async ()=>Uint8Array.from(arrFixture[n].bytes).buffer
    });`,objCarContext);
    vm.runInContext(`(async()=>{
        const a=makeCarFile(0), b=makeCarFile(1);
        const result=await LoadFileCar([a,b],"CAR-MODEL-DEMO-B");
        const p=result.arrProfiles;
        if (p.length!==2 || result.nSelected!==1 || p[0].objParameters.Ma!==1000 || p[1].objParameters.Ma!==1200 ||
            p.some(q=>q.arrMissing.length!==0) || !Object.isFrozen(p) || !Object.isFrozen(p[0].objParameters))
            throw Error("CP1251 / UTF-8 BOM / preference");
        if (findCarProfile(p,"car-model-demo-a.CAR")!==0 || findCarProfile(p,"none")!==-1 ||
            (await LoadFileCar([b,a],"none")).nSelected!==0 || (await LoadFileCar([])).nSelected!==-1)
            throw Error("filename matching/fallback");
        // Existing formula; no change to model calculations.
        const options={bABS:true,V0:36,Weight:0,Preciv0st:5,Meng:2,nRoadL:0,nRoadR:0,fGrade:0,nWheelCorrection:0,bCheckBox48:true};
        for (const q of p) {
            let tick=0;
            const {objState}=await runPolygonOffline(q.objIni,options,()=>true,async()=>{},()=>++tick);
            if (objState.Ma!==q.objParameters.Ma || !Number.isFinite(objState.Vi) || !ChartRedraw(objState).length)
                throw Error("model integration");
        }
        const a2=await a.arrayBuffer();
        if (JSON.stringify(Array.from(new Uint8Array(a2)))!==JSON.stringify(arrFixture[0].bytes)) throw Error("source mutation");
    })()`,objCarContext).then(()=>console.log("5.0.0 LoadFileCar CP1251/UTF8, selection, two actual offline runs, original file bytes passed")).catch(e=>{console.error(e);process.exitCode=1;});

    vm.runInContext(`(async()=>{
        const a=makeCarFile(0), b=makeCarFile(1), bad=makeCarFile(2);
        async function reject(files,re) {
            try { await LoadFileCar(files); } catch(e) { if(re.test(e.message))return; throw e; }
            throw Error("accepted invalid input");
        }
        await reject([a,bad],/Колесная база/);
        await reject([a,makeCarFile(0,a.name.toUpperCase())],/Повторяющееся/);
        await reject([makeCarFile(0,"test.bin")],/\.car/);
        await reject([{...a,size:0}],/размер/);
        await reject([{...a,size:1048577}],/размер/);
        await reject([{...a,size:1}],/Размер файла изменился/);
        await reject(Array(129).fill(a),/128/);
        const raw=(s)=>Uint8Array.from(new TextEncoder().encode(s));
        const full=new TextDecoder("windows-1251").decode(Uint8Array.from(arrFixture[0].bytes));
        const optional=parseCarProfile("partial.car",raw(full.replace(/Коэффициент сброса давления задней оси=1/, "")));
        if(optional.objParameters.dM_R1!==0 || optional.arrMissing.length!==1)throw Error("missing optional");
        for (const [s,re] of [[full.replace("Колесная база автомобиля,м=4","Колесная база автомобиля,м=0"),/StartPolygon/],
            [full.replace("Коэффициент сброса давления задней оси=1","Коэффициент сброса давления задней оси=bad"),/Некорректное число/],
            ["[Автомобиль]\\nМасса автомобиля,кг=1000",/StartPolygon/],
            ["\\0",/Бинарные/]]) {
            try {parseCarProfile("bad.car",raw(s));throw Error("accepted bad profile");}
            catch(e){if(!re.test(e.message))throw e;}
        }
    })()`,objCarContext).then(()=>console.log("5.0.0 malformed, duplicate, oversize, missing and atomic profile import passed")).catch(e=>{console.error(e);process.exitCode=1;});

    vm.runInContext(`(async()=>{
        const elMap=new Map();
        function $(id) {
            if(!elMap.has(id)) elMap.set(id,{value:"",files:[],disabled:false,textContent:"",selectedIndex:0,
                setAttribute(){}, querySelector(){return null;},
                replaceChildren(...items){this.options=items;this.selectedIndex=items.length?0:-1;}});
            return elMap.get(id);
        }
        function Option(text,value) {this.text=text;this.value=value;}
        const elPolyCar=$("polyCombo"), elPolyStart=$("polyStart"), elOverlayStatus=$("overlayStatus");
        const pageOverlays=new Map([["pol",{querySelector(s){return s.includes("ComboBox3")?elPolyCar:s.includes("PolyBtn")?elPolyStart:elOverlayStatus;}}]]);
        let objIni=parseIni("[Poly]\\nFileCar=car-model-demo-b");
        let objPolygonIni=LoadABSIniFile(objIni),objOscIniSettings=LoadOscIniSettings(objIni);
        const arrSensOscSelected=objOscIniSettings.arrSensEnabled.slice();
        const Form1={objOscPlayback:new OscPlayback(),objRoadReview:new RoadReview()};
        const setHiddenSeries=new Set(objPolygonIni.arrHiddenSeries);
        $("modelSpeed").value=String(objPolygonIni.V0);
        $("modelRoadL").selectedIndex=objPolygonIni.DorogaL;
        $("modelRoadR").selectedIndex=objPolygonIni.DorogaR;
        let objCarIni=null,FileCarName="",arrCarProfiles=[],nCarSelected=-1,nCarGeneration=0,bCarLoading=false;
        let nModelGeneration=0,bModelRunning=false,objLastModel={old:true},arrModelSeries=[1];
        const mapChartViews=new Map([[1,2]]),mapChartBounds=new Map([[1,2]]);
        let nReset=0,nDraw=0,nCaptured=0,strStatus="",savedIni=null;
        const objComponentState={capture(f,c,e){if(f!=="Form1"||c!=="ComboBox3"||e!==elPolyCar)throw Error("component identity");nCaptured++;}};
        function resetMeasurements(){nReset++;}
        function renderSeriesChoices(){$("exportModelCSV").disabled=!objLastModel;}
        function redrawModelChart(){nDraw++;}
        function status(s){strStatus=s;}
        function setModelResult(s){$("modelResult").textContent=s;elOverlayStatus.textContent=s;}
        function downloadBinary(n,b){savedIni=decodeIni(b);}
        ${strUIBlock}
        const a=makeCarFile(0),b=makeCarFile(1),bad=makeCarFile(2);
        $("car").files=[a,b];await $("car").onchange();
        if(nCarSelected!==1||FileCarName!=="car-model-demo-b"||objCarIni===null||$("modelCar").selectedIndex!==1||
           elPolyCar.selectedIndex!==1||elPolyStart.disabled||$("runModel").disabled||nCaptured===0)
           throw Error("initial selection/sync");
        objLastModel={old:true};arrModelSeries=[1];mapChartBounds.set("old",1);mapChartViews.set("old",1);
        const before=nModelGeneration;
        elPolyCar.selectedIndex=0;elPolyCar.onchange();
        if(nModelGeneration<=before||nReset===0||nDraw===0||objLastModel!==null||arrModelSeries.length||
           mapChartBounds.size||mapChartViews.size||$("modelCar").selectedIndex!==0||!$("exportModelCSV").disabled||
           !$("carParameters").textContent.includes("Ma: 1000"))throw Error("switch stale model");
        $("saveIni").onclick();
        if(savedIni.ReadString("Poly","FileCar")!=="car-model-demo-a")throw Error("INI preference");
        $("modelCar").selectedIndex=1;$("modelCar").onchange();
        if(elPolyCar.selectedIndex!==1||FileCarName!=="car-model-demo-b")throw Error("reverse sync");
        let resume;
        const pending={...a,arrayBuffer:()=>new Promise(r=>{resume=r;})};
        $("car").files=[pending];const p=$("car").onchange();
        if(!bCarLoading||!elPolyStart.disabled||!$("runModel").disabled||objCarIni!==null)throw Error("pending gating");
        $("car").files=[b];await $("car").onchange();resume(await a.arrayBuffer());await p;
        if(arrCarProfiles.length!==1||FileCarName!=="car-model-demo-b")throw Error("stale async selection");
        $("car").files=[a,bad];await $("car").onchange();
        if(arrCarProfiles.length||objCarIni!==null||!$("runModel").disabled||!elPolyStart.disabled||
           !$("carState").textContent.includes("Ошибка")||$("carParameters").textContent)throw Error("atomic batch reset");
        $("car").files=[pending];const p2=$("car").onchange();
        $("car").files=[];$("clearCar").onclick();
        resume(await a.arrayBuffer());await p2;
        if(arrCarProfiles.length||objCarIni!==null||bCarLoading||!$("runModel").disabled||!$("clearCar").disabled)
           throw Error("clear cancels import");
    })()`,objCarContext).then(()=>console.log("5.0.0 actual UI handlers ComboBox3/Chart1 sync, INI, stale calculation, atomic errors and async cancellation passed")).catch(e=>{console.error(e);process.exitCode=1;});
}

// 5.1.0 Delphi Chart1ClickLegend and shared, group-aware legend.
vm.runInContext(`(()=>{
    const objState={i:1,mas_gt:[
        {i:0,V:36,V0:34,V1:33,V2:32,V3:31,P0:1,P1:2,P2:3,P3:4,J0:-1,J1:-2,J2:-3,J3:-4,
            M0:5,M1:6,M2:7,M3:8,J:9,OSS1:10,OSS2:11,OSS3:12,OSS4:13,OSS5:14,OSS6:15},
        {i:1,V:30,V0:28,V1:27,V2:26,V3:25,P0:2,P1:3,P2:4,P3:5,J0:-2,J1:-3,J2:-4,J3:-5,
            M0:6,M1:7,M2:8,M3:9,J:10,OSS1:11,OSS2:12,OSS3:13,OSS4:14,OSS5:15,OSS6:16}
    ]};
    const a=ChartRedraw(objState), h=new Set();
    const names=[0,1,2,3,4,5,6,7,8,13,14,15,16,17,18,19,20,21,24,25,26,27,28,29].map(n=>"Series"+n);
    if(a.map(q=>q.name).join()!==names.join()||arrChartLegendNames.join()!==names.join()||
       !Object.isFrozen(arrChartLegendNames))throw Error("original mapping");
    const before=exportPolygonCSV(objState);
    for(let n=0;n<names.length;n++){
        if(!Chart1ClickLegend(h,n)||h.size!==1||!h.has(names[n]))throw Error("toggle off "+n);
        if(!Chart1ClickLegend(h,n)||h.size!==0)throw Error("toggle on "+n);
    }
    for (const invalid of [-1,24,3.5,NaN,Infinity,"9",null,undefined])
        if(Chart1ClickLegend(h,invalid)||h.size)throw Error("invalid index "+invalid);
    if(setChartSeriesVisible(h,"Series9",false)||h.size)throw Error("inactive series");
    for (const [g,count] of [["V",5],["P",4],["J",4],["M",4],["time",1],["OSS",6],["all",24]]) {
        if(groupModelSeries(a,g).length!==count||selectModelSeries(a,h,g).length!==count)
            throw Error("group "+g);
    }
    for(let n=0;n<24;n++)Chart1ClickLegend(h,n);
    if(h.size!==24||selectModelSeries(a,h,"all").length||groupModelSeries(a,"all").length!==24||
       before!==exportPolygonCSV(objState)||JSON.stringify(a)!==JSON.stringify(ChartRedraw(objState)))
        throw Error("LinePen only, no data or CSV mutation");
})()`,ctx);
console.log("5.1.0 Chart1ClickLegend exact 24 Delphi positions, gaps, reversible toggle, all groups, no sample/CSV mutation passed");

{
    const objChartContext=vm.createContext({window:{devicePixelRatio:2}});
    vm.runInContext(fs.readFileSync(path.join(__dirname,"..","Chart.js"),"utf8"),objChartContext);
    vm.runInContext(`(()=>{
        const a=[{name:"Series0",field:"V",points:[{x:0,y:3},{x:2,y:5}]},
                 {name:"Series1",field:"V0",points:[{x:0,y:-10},{x:3,y:20}]}];
        const lines=[],labels=[];
        const c={getBoundingClientRect:()=>({width:600,height:320}),
            getContext:()=>({
                scale(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},save(){},restore(){},rect(){},clip(){},strokeRect(){},
                fillText(s){labels.push(s);},stroke(){lines.push({color:this.strokeStyle,width:this.lineWidth});}
            })};
        const all=drawModelChart(c,a,null,{A:1,B:2},null,a);
        if(all.xMax!==3||all.yMin!==-10||all.yMax!==20||c.width!==1200||c.height!==640||
           lines.filter(q=>q.width===1.5).length!==2)throw Error("full render/domain");
        lines.length=0;labels.length=0;
        const one=drawModelChart(c,[a[0]],null,{A:1,B:2},null,a);
        if(JSON.stringify(one)!==JSON.stringify(all)||lines.filter(q=>q.width===1.5).length!==1||
           !labels.includes("A")||!labels.includes("B"))throw Error("hide one retains domain and markers");
        lines.length=0;labels.length=0;
        const none=drawModelChart(c,[],null,{A:1,B:2},null,a);
        if(JSON.stringify(none)!==JSON.stringify(all)||lines.some(q=>q.width===1.5)||lines.length!==8||
           !labels.includes("A")||!labels.includes("B"))throw Error("all hidden retains grid/markers");
        const v={xMin:1,xMax:2,yMin:-2,yMax:2};
        if(JSON.stringify(drawModelChart(c,[],v,{},null,a))!==JSON.stringify(v))throw Error("zoom retained");
        if(drawModelChart(c,[],null,{},null,[])!==undefined||
           modelChartDomain([{points:[{x:NaN,y:1},{x:2,y:null}]}])!==null)
            throw Error("no data domain");
        const h=new Set(["Series1"]), m={A:0,B:2};
        if(chartMeasurements(selectModelSeries(a,h,"V"),m).length!==1||
           chartMeasurements(selectModelSeries(a,h,"V"),m)[0].delta!==2||
           chartMeasurements(selectModelSeries(a,new Set(["Series0","Series1"]),"V"),m).length)
            throw Error("measurements of visible lines only");
    })()`,objChartContext);
    console.log("5.1.0 Canvas hidden line domain, hide all grid, zoom/markers and visible-only measurements passed");
}

{
    const c=vm.createContext({});
    for(const strFile of ["Chart.js","Poly_Unit.js","EventRegistry.js"])
        vm.runInContext(fs.readFileSync(path.join(__dirname,"..",strFile),"utf8"),c);
    const ui=fs.readFileSync(path.join(__dirname,"..","UI.js"),"utf8");
    const slice=(start,end)=>ui.slice(ui.indexOf(start),ui.indexOf(end,ui.indexOf(start)));
    const block=slice("        function drawNavigationChart(","        function initializePolygonRoads(")+
        slice("        function redrawModelChart()","        $(\"clearMarkers\").onclick")+
        slice("        function renderSeriesChoices()","        $(\"runModel\").onclick")+
        slice('        for (const elButton of document.querySelectorAll("#modelPanel [data-model-all]"))','        $("modelGroup").onchange');
    assert.match(ui,/\.after\(elLegendBar, elTools\)/);
    assert.match(ui,/elLegendBar\.append\(elGroup, elLegend\)/);
    vm.runInContext(`(()=>{
        function make(tag="div"){
            return {tag,dataset:{},children:[],attrs:{},style:{setProperty(k,v){this[k]=v;}},
                textContent:"",hidden:false,disabled:false,value:"",
                setAttribute(k,v){this.attrs[k]=v;},append(...children){this.children.push(...children);},
                replaceChildren(...children){this.children=children;}};
        }
        const ids=new Map(), poly=new Map();
        const $=id=>{if(!ids.has(id))ids.set(id,make());return ids.get(id);};
        const dialog={open:true,querySelector(s){if(!poly.has(s))poly.set(s,make());return poly.get(s);}};
        const pageOverlays=new Map([["pol",dialog]]);
        const show=make("button"),hide=make("button"),polyShow=make("button"),polyHide=make("button");
        show.dataset.modelAll=polyShow.dataset.modelAll="show";
        hide.dataset.modelAll=polyHide.dataset.modelAll="hide";
        const document={createElement:make,querySelectorAll(s){
            if(s==="[data-model-series]")return [$("modelSeries"),dialog.querySelector(".polygon-series-choices")]
                .flatMap(el=>el.children.map(q=>q.children[0]));
            if(s==="[data-model-all]")return [show,hide,polyShow,polyHide];
            if(s==="#modelPanel [data-model-all]")return [show,hide];
            return [];
        }};
        $("modelGroup").value="V";
        let arrModelSeries=ChartRedraw({i:0,mas_gt:[{i:0,V:36,V0:35,V1:34,V2:33,V3:32,P0:1}]});
        let objLastModel={old:true},nMeasure=0;
        const setHiddenSeries=new Set(),objMeasure={A:0,B:1},mapSelections=new Map();
        const originalView={xMin:0,xMax:2,yMin:0,yMax:40};
        const mapChartViews=new Map([["V",originalView]]),mapChartBounds=new Map();
        const draws=[];
        function drawModelChart(el,a,v,m,sel,domain){draws.push({el,a,v,m,domain});return originalView;}
        function PolySBRedraw(){return ["status"];}
        function renderMeasurements(){nMeasure++;}
        ${block}
        polyShow.onclick=()=>setAllSeriesVisible(true);
        polyHide.onclick=()=>setAllSeriesVisible(false);
        renderSeriesChoices();redrawModelChart();
        const legend=$("modelLegend"),pLegend=dialog.querySelector(".polygon-legend");
        if(legend.children.length!==5||pLegend.children.length!==5||show.disabled||hide.disabled||
           legend.children[1].attrs["aria-pressed"]!=="true")throw Error("initial legends");
        const btn=legend.children[1];
        btn.onclick();
        if(!setHiddenSeries.has("Series1")||legend.children[1]!==btn||btn.attrs["aria-pressed"]!=="false"||
           pLegend.children[1].attrs["aria-pressed"]!=="false"||$("modelSeries").children[1].children[0].checked||
           draws.slice(-2).some(q=>q.a.length!==4||q.domain.length!==5||q.v!==originalView||q.m!==objMeasure)||
           objMeasure.A!==0||objMeasure.B!==1||$("exportModelCSV").disabled)throw Error("legend click preserved focus and state");
        pLegend.children[1].onclick();
        if(setHiddenSeries.size||btn.attrs["aria-pressed"]!=="true")throw Error("polygon to main");
        $("modelGroup").value="J";redrawModelChart();
        if(legend.children[0].dataset.legendSeries!=="Series13"||legend.children[0].dataset.legendIndex!=="9"||
            dialog.querySelector(".polygon-series-group").value!=="J")throw Error("noncontiguous J mapping");
        btn.onclick();
        if(setHiddenSeries.size)throw Error("stale group button");
        legend.children[0].onclick();
        if(!setHiddenSeries.has("Series13")||setHiddenSeries.size!==1)throw Error("group index");
        const check=$("modelSeries").children[9].children[0];
        check.checked=true;check.onchange();
        if(setHiddenSeries.size||pLegend.children[0].attrs["aria-pressed"]!=="true")throw Error("checkbox sync");
        $("modelGroup").value="all";redrawModelChart();
        if(legend.children.length!==24||pLegend.children.length!==24)throw Error("all 24 slots");
        hide.onclick();
        if(setHiddenSeries.size!==24||legend.children.some(e=>e.attrs["aria-pressed"]!=="false")||
           draws.slice(-2).some(q=>q.a.length||q.domain.length!==24))throw Error("all hidden but available");
        polyShow.onclick();
        if(setHiddenSeries.size||legend.children.some(e=>e.attrs["aria-pressed"]!=="true"))throw Error("all shown");
        dialog.open=false;
        let count=draws.length;
        legend.children[23].onclick();
        if(!setHiddenSeries.has("Series29")||draws.length!==count+1||
            pLegend.children[23].attrs["aria-pressed"]!=="false")throw Error("closed overlay");
        dialog.open=true;redrawModelChart();
        if(draws.slice(-2).some(q=>q.a.some(s=>s.name==="Series29")))throw Error("reopen retains visibility");
        arrModelSeries=[];objLastModel=null;renderSeriesChoices();redrawModelChart();
        if(!legend.hidden||!pLegend.hidden||legend.children.length||pLegend.children.length||
            !show.disabled||!hide.disabled||!$("exportModelCSV").disabled||draws.slice(-2).some(q=>q.domain.length))
            throw Error("profile reset");
        if(nMeasure<8)throw Error("measurement refresh");
    })()`,c);
    console.log("5.1.0 actual Chart1 legend event registry, two-way polygon/Chart1/checkbox sync, all, stable focus, group and reset passed");
}

// 5.2.0: local PolyBtnClick lifecycle, captured input and cooperative phase reporting.
vm.runInContext(`(()=>{
    const raw={strMode:"ABS",V0:"36,5",Weight:"1.25",Preciv0st:"8",Meng:"-2",
        nRoadL:3,nRoadR:5,fGrade:"-1,5",nWheelCorrection:"0",bCheckBox48:true};
    const o=preparePolygonOptions(raw);
    if(!Object.isFrozen(o)||!o.bABS||o.V0!==36.5||o.Weight!==1.25||o.Preciv0st!==8||
       o.Meng!==-2||o.fGrade!==-1.5||o.nRoadL!==3||o.nRoadR!==5)throw Error("input conversion");
    raw.V0="80";if(o.V0!==36.5)throw Error("captured snapshot");
    if(preparePolygonOptions({...raw,strMode:"ASR"}).bABS)throw Error("ASR selection");
    for(const [key,value] of [["V0",""],["V0","0x20"],["V0","  "],["Weight","2x"],
        ["Preciv0st","Infinity"],["V0",-1],["Preciv0st",-1],["Weight",-1],["fGrade",NaN],
        ["nWheelCorrection",null],["nRoadL",6],["nRoadR",-1],["nRoadR",1.5],
        ["nRoadL","1"],["strMode","AUTO"],["bCheckBox48","false"]]) {
        let caught=false;try{preparePolygonOptions({...raw,[key]:value});}catch{caught=true;}
        if(!caught)throw Error("accepted malformed input "+key+":"+value);
    }
})()`,ctx);
console.log("5.2.0 shared immutable ABS/ASR options, decimal comma, invalid input and road validation passed");

vm.runInContext(`(async()=>{
    const options=preparePolygonOptions({strMode:"ABS",V0:36,Weight:0,Preciv0st:5,Meng:0,
        nRoadL:0,nRoadR:0,fGrade:0,nWheelCorrection:0,bCheckBox48:true});
    const progress=[];
    const result=await runPolygonOffline(objCar14,options,()=>true,async()=>{},()=>0,p=>progress.push(p));
    if(!progress.length||progress[0].nPhase!==1||progress[0].nDone!==0||
        progress.some(p=>!Object.isFrozen(p)||p.nDone<0||p.nDone>p.nLimit||
            Object.keys(p).sort().join()!=="bABS,nDone,nLimit,nPhase")||
        !progress.some(p=>p.nPhase===1&&p.nDone===700)||
        !progress.some(p=>p.nPhase===2&&p.nDone===0)||
        progress.at(-1).nPhase!==2||progress.at(-1).nDone===0||result.objState.PolyPhase!==0)
        throw Error("progress phases");
    for(let i=1;i<progress.length;i++){
        const a=progress[i-1],b=progress[i];
        if(b.nPhase<a.nPhase||(b.nPhase===a.nPhase&&b.nDone<a.nDone))throw Error("nonmonotone phase");
    }
    const baseline=await runPolygonOffline(objCar14,options,()=>true,async()=>{},()=>0);
    if(result.nResult!==baseline.nResult||JSON.stringify(ChartRedraw(result.objState))!==JSON.stringify(ChartRedraw(baseline.objState)))
        throw Error("progress changed calculation");
    for(const nPhase of [1,2]){
        let bContinue=true,caught=false,reported=0;
        try{await runPolygonOffline(objCar14,options,()=>bContinue,async()=>{},()=>0,p=>{
            if(!bContinue)throw Error("late progress");
            reported++;
            if(p.nPhase===nPhase&&p.nDone>0)bContinue=false;
        });}catch(e){if(!e.message.includes("отменён"))throw e;caught=true;}
        if(!caught||reported<2)throw Error("cancel phase "+nPhase);
    }
    const asrProgress=[];
    await runPolygonOffline(objCar14,{...options,bABS:false},()=>true,async()=>{},()=>0,p=>asrProgress.push(p));
    if(asrProgress.some(p=>p.bABS)||!asrProgress.some(p=>p.nPhase===2))
        throw Error("ASR phase");
})()`,ctx).then(()=>console.log("5.2.0 real ABS/ASR progress, unchanged samples, cancellation in acceleration and model cycle passed")).catch(e=>{console.error(e);process.exitCode=1;});

{
    const c=vm.createContext({});
    for(const f of ["EventRegistry.js","Poly_Unit.js","OfflineModes.js"])
        vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),c);
    const ui=fs.readFileSync(path.join(__dirname,"..","UI.js"),"utf8");
    const slice=(start,end)=>ui.slice(ui.indexOf(start),ui.indexOf(end,ui.indexOf(start)));
    const block=slice("        function setModelResult(","        function renderSeriesChoices()")+
        slice('        $("runModel").onclick','        initializePolygonIniControls();')+
        slice("        function resetCarModel()","        function selectCarProfile(");
    // The renderer uses the registered original events, not a second ad-hoc onclick.
    assert.match(ui,/EventRegistry\.register\("Form1", "PolyBtnClick"/);
    assert.match(ui,/EventRegistry\.register\("Form1", "Button33Click"/);
    assert.match(ui,/\$\("modelMode"\)\.onchange = syncModelRunControls/);
    vm.runInContext(`(async()=>{
        function make(){return {attrs:{},value:"",disabled:false,textContent:"",selectedIndex:0,
            setAttribute(k,v){this.attrs[k]=v;},querySelector(){return null;}};}
        const ids=new Map(), poly=new Map();
        const $=id=>{if(!ids.has(id))ids.set(id,make());return ids.get(id);};
        const byName=n=>{if(!poly.has(n))poly.set(n,make());return poly.get(n);};
        const check=make();check.checked=true;byName("CheckBox48").querySelector=()=>check;
        const elStatus=make();
        const dialog={open:true,querySelector(s){
            if(s===".overlay-status")return elStatus;
            return byName(s.match(/data-component="([^"]+)"/)[1]);}};
        const pageOverlays=new Map([["pol",dialog]]);
        const btn=byName("PolyBtn"),mode=byName("Button33"),status=byName("StatusBar1");
        $("modelMode").value="ABS";$("modelSpeed").value="36";$("modelPressure").value="5";$("modelMeng").value="2";$("modelRoadL").selectedIndex=0;$("modelRoadR").selectedIndex=0;
        byName("Edit32").value="40,5";byName("Edit44").value="8";byName("Edit45").value="1";
        byName("Edit46").value="-1,5";byName("Edit47").value="2";byName("ComboBox1").selectedIndex=2;byName("ComboBox2").selectedIndex=3;
        const old=new Map(),objMeasure={A:1},mapChartViews=new Map([["V",1]]),mapChartBounds=new Map([["V",1]]);
        let objCarIni={car:1},arrCarProfiles=[{car:1},{car:2}],nCarSelected=0,bCarLoading=false;
        let bModelRunning=false,nModelGeneration=0,objLastModel={old:true},arrModelSeries=[1],nRedraw=0;
        function resetMeasurements(){delete objMeasure.A;}
        function renderSeriesChoices(){$("exportModelCSV").disabled=!objLastModel;}
        function redrawModelChart(){nRedraw++;}
        const pending=[];
        function runPolygonOffline(ini,options,fnContinue,fnYield,fnClock,fnProgress){
            return new Promise((resolve,reject)=>pending.push({ini,options,fnContinue,fnProgress,resolve,reject}));
        }
        const done=()=>({objState:{i:0,Vi:1,mas_gt:[{i:0,V:5}],Poly_Abort_F:false},nResult:0});
        const click=(name,el)=>EventRegistry.dispatch("Form1",name,el);
        const flush=async()=>{await Promise.resolve();await Promise.resolve();};
        ${block}
        syncModelRunControls();
        if(btn.textContent!=="Офлайн"||btn.disabled||!$("cancelModel").disabled||mode.textContent!=="ABS")
            throw Error("initial idle");
        click("Button33Click",mode);
        if($("modelMode").value!=="ASR"||mode.textContent!=="ASR")throw Error("original mode");
        click("Button33Click",mode);
        click("PolyBtnClick",make());
        if(pending.length)throw Error("wrong sender");
        click("PolyBtnClick",btn);
        if(!bModelRunning||btn.textContent!=="Стоп"||btn.attrs["aria-pressed"]!=="true"||btn.disabled||
           !$("runModel").disabled||$("cancelModel").disabled||!mode.disabled||!check.disabled||
           !byName("Edit32").disabled||!$("modelSpeed").disabled||objLastModel||arrModelSeries.length||
           mapChartViews.size||mapChartBounds.size||"A" in objMeasure||!$("exportModelCSV").disabled)
            throw Error("start/reset/locked controls");
        if(pending.length!==1||pending[0].options.V0!==40.5||pending[0].options.nRoadL!==2||
           pending[0].options.nRoadR!==3||pending[0].options.Weight!==1||pending[0].options.fGrade!==-1.5)
            throw Error("original component inputs");
        $("runModel").onclick();
        click("Button33Click",mode);
        if(pending.length!==1||$("modelMode").value!=="ABS")throw Error("parallel run/mode change");
        pending[0].fnProgress({nPhase:1,nDone:100,nLimit:700,bABS:true});
        if(!elStatus.textContent.includes("Разгон")||status.textContent!==elStatus.textContent||
            $("modelResult").textContent!==elStatus.textContent)throw Error("phase sync");
        click("PolyBtnClick",btn);
        if(bModelRunning||pending[0].fnContinue()||btn.textContent!=="Офлайн"||btn.attrs["aria-pressed"]!=="false"||
           !$("cancelModel").disabled||$("runModel").disabled||check.disabled||mode.disabled||
           !$("modelResult").textContent.includes("отменён"))throw Error("stop");
        $("modelMode").value="ASR";syncModelRunControls();
        $("runModel").onclick();
        if(pending.length!==2||pending[1].options.bABS||!bModelRunning||mode.textContent!=="ASR")
            throw Error("restart main");
        pending[0].fnProgress({nPhase:2,nDone:300,nLimit:6000,bABS:true});
        pending[0].resolve(done());await flush();
        if(!bModelRunning||objLastModel||!$("exportModelCSV").disabled||$("modelResult").textContent.includes("300"))
            throw Error("late old result/progress");
        pending[1].fnProgress({nPhase:2,nDone:100,nLimit:6000,bABS:false});
        if(!$("modelResult").textContent.includes("Пробуксовка"))throw Error("ASR status");
        pending[1].resolve(done());await flush();
        if(bModelRunning||!objLastModel||arrModelSeries.length!==24||$("exportModelCSV").disabled||
            btn.textContent!=="Офлайн"||$("cancelModel").disabled!==true||!$("modelResult").textContent.includes("завершён"))
            throw Error("completion");
        $("modelSpeed").value="";await $("runModel").onclick();
        if(pending.length!==2||bModelRunning||objLastModel||arrModelSeries.length||
           !$("exportModelCSV").disabled||!$("modelResult").textContent.includes("Ошибка расчёта")||$("runModel").disabled)
            throw Error("invalid input clears stale result");
        $("modelSpeed").value="36";$("runModel").onclick();
        $("cancelModel").onclick();
        pending[2].reject(Error("old error"));await flush();
        if(bModelRunning||!$("modelResult").textContent.includes("отменён"))throw Error("late rejected old");
        click("PolyBtnClick",btn);dialog.open=false;
        click("PolyBtnClick",btn);
        if(!bModelRunning||pending.length!==4)throw Error("closed overlay should not start/stop");
        resetCarModel();objCarIni={car:2};nCarSelected=1;syncModelRunControls();
        pending[3].resolve(done());await flush();
        if(bModelRunning||objLastModel||arrModelSeries.length||pending[3].fnContinue()||btn.textContent!=="Офлайн")
            throw Error("profile reset");
        dialog.open=true;click("PolyBtnClick",btn);
        pending[4].reject(Error("broken model"));await flush();
        if(bModelRunning||!$("modelResult").textContent.includes("broken model")||$("runModel").disabled||
           !("false"===btn.attrs["aria-pressed"])||!$("exportModelCSV").disabled)throw Error("current failure cleanup");
        if(nRedraw<9)throw Error("redraw/reset");
    })()`,c).then(()=>console.log("5.2.0 actual PolyBtnClick/Button33Click, synchronized controls, progress, cancellation, restart, stale callbacks and failure reset passed")).catch(e=>{console.error(e);process.exitCode=1;});
}

// 5.3.0: original Delphi [Poly] and [Poly_Enable] subset.
{
    const c=vm.createContext({TextDecoder,TextEncoder});
    for(const f of ["Ini.js","Chart.js","PolygonIni.js","RoadTest.js","OscIni.js"])
        vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),c);
    c.arrFixture=Array.from(fs.readFileSync(path.join(__dirname,"..","examples","polygon-settings-demo.ini")));
    vm.runInContext(`(()=>{
        const source=decodeIni(Uint8Array.from(arrFixture));
        const before=source.exportText();
        const p=LoadABSIniFile(source), visible=[0,2,5,8,13,17,21,24,29].map(n=>"Series"+n);
        if(p.FileCarName!=="car-model-demo-b"||p.V0!==36.5||p.DorogaL!==2||p.DorogaR!==4||
            p.MaxSizeOnRun!==true||p.arrWarnings.length||p.arrHiddenSeries.length!==15||
            arrChartLegendNames.filter(s=>!p.arrHiddenSeries.includes(s)).join()!==visible.join())
            throw Error("original INI fields");
        if(!Object.isFrozen(p)||!Object.isFrozen(p.arrHiddenSeries)||!Object.isFrozen(p.arrWarnings))throw Error("immutable settings");
        const q={...p,V0:"42,25",DorogaL:5,DorogaR:1,FileCarName:"Демо",arrHiddenSeries:["Series13","Series29"]};
        const saved=SaveABSIniFile(source,q), again=decodeIni(encodeIni(saved)), r=LoadABSIniFile(again);
        if(saved===source||before!==source.exportText()||r.V0!==42.25||r.DorogaL!==5||r.DorogaR!==1||
            r.FileCarName!=="Демо"||r.MaxSizeOnRun!==true||r.arrHiddenSeries.join()!=="Series13,Series29"||
            again.ReadString("Проверка","Пример")!=="Сохранить"||
            again.sections.get("poly_enable").size!==24)throw Error("round trip / source independence");
        for(const name of arrChartLegendNames)
            if(again.ReadString("Poly_Enable",name)!==(q.arrHiddenSeries.includes(name)?"0":"1"))throw Error("bool "+name);
        const extra=parseIni("[Poly]\\nUnknown=YES\\n[Poly_Enable]\\nSeries9=42\\n[Other]\\nX=1");
        const updated=SaveABSIniFile(extra,q);
        if(updated.ReadString("Poly","Unknown")!=="YES"||updated.ReadString("Poly_Enable","Series9")!=="42"||
            updated.ReadString("Other","X")!=="1")throw Error("unknown keys preserved");
    })()`,c);
    console.log("5.3.0 original Poly and exact 24 Poly_Enable keys, CP1251, decimal comma and immutable round-trip preservation passed");

    vm.runInContext(`(()=>{
        const def=LoadABSIniFile(parseIni("[Other]\\nX=1"));
        if(def.V0!==36||def.DorogaL!==0||def.DorogaR!==0||def.MaxSizeOnRun||def.arrHiddenSeries.length||def.arrWarnings.length)
            throw Error("legacy JS defaults");
        const partial=LoadABSIniFile(parseIni("[poly]\\nV0=0\\nMaxSizeOnRun=false\\n[POLY_ENABLE]\\nSeries13=true\\nSeries29=-1"));
        if(partial.V0!==0||partial.MaxSizeOnRun||partial.arrHiddenSeries.length!==22||
            partial.arrHiddenSeries.includes("Series13")||partial.arrHiddenSeries.includes("Series29"))throw Error("partial Delphi visibility");
        const bad=LoadABSIniFile(parseIni("[Poly]\\nV0=-1\\nDorogaL=6\\nDorogaR=abc\\nMaxSizeOnRun=bad\\n[Poly_Enable]\\nSeries0=wrong"));
        if(bad.V0!==36||bad.DorogaL||bad.DorogaR||bad.MaxSizeOnRun||bad.arrHiddenSeries.length!==24||
            bad.arrWarnings.length!==5)throw Error("invalid fallback warnings");
        const input=parseIni("[Other]\\na=b"),before=input.exportText();
        for(const [key,val] of [["V0",""],["V0","0x22"],["V0",1e100],["V0",-1],["DorogaL",6],["DorogaR","2"],
            ["MaxSizeOnRun",1],["arrHiddenSeries",["Series9"]],["FileCarName","line\\nbreak"]]){
            let caught=false;try{SaveABSIniFile(input,{...def,[key]:val});}catch{caught=true;}
            if(!caught||input.exportText()!==before)throw Error("invalid save "+key);
        }
        const copy=SaveABSIniFile(input,{...def,FileCarName:"😀"});
        let caught=false;try{encodeIni(copy);}catch{caught=true;}
        if(!caught||input.exportText()!==before)throw Error("encoding failure leaves original");
    })()`,c);
    console.log("5.3.0 missing/partial/invalid INI, warnings, default visibility, strict save and failed-encoding source preservation passed");

    const ui=fs.readFileSync(path.join(__dirname,"..","UI.js"),"utf8");
    const slice=(a,b)=>ui.slice(ui.indexOf(a),ui.indexOf(b,ui.indexOf(a)));
    const block=slice("        function initializePolygonRoads(","        fnConnectPolygon =")+
        slice('        $("saveIni").onclick','        // Separate passive memory viewer')+
        slice('        $("runModel").onclick','        initializePolygonIniControls();')+
        slice("        function readPolygonOptions(","        EventRegistry.register(\"Form1\", \"PolyBtnClick\"")+
        slice('        for (const id of ["ini"])','        // USB/COM bench session.');
    // The original form's opening and INI loading share this state.
    assert.match(ui,/fnConnectPolygon = elDialog => \{\s*initializePolygonRoads\(elDialog\)/);
    vm.runInContext(`(async()=>{
        const values=new Map(),poly=new Map();
        function make(){return {value:"",selectedIndex:-1,files:[],hidden:false,disabled:false,textContent:"",
            replaceChildren(...options){this.options=options;this.selectedIndex=options.length?0:-1;}};}
        function $(id){if(!values.has(id))values.set(id,make());return values.get(id);}
        function byName(id){if(!poly.has(id))poly.set(id,make());return poly.get(id);}
        const dialog={querySelector:s=>byName(s.match(/data-component="([^"]+)"/)[1])};
        const pageOverlays=new Map();
        function Option(text,value){this.text=text;this.value=value;}
        const captured=[];
        const objComponentState={capture(f,n,e){captured.push([f,n,e.value,e.selectedIndex]);}};
        let objIni=parseIni("[Other]\\nKey=Original"),objPolygonIni=LoadABSIniFile(objIni);
        let objOscIniSettings=LoadOscIniSettings(objIni),arrSensOscSelected=objOscIniSettings.arrSensEnabled.slice();
        const Form1={objOscPlayback:new OscPlayback(),objRoadReview:new RoadReview()};
        function applyOscIniSettings(s){objOscIniSettings=s;arrSensOscSelected=s.arrSensEnabled.slice();}

        const setHiddenSeries=new Set();
        let objCarIni={car:1},FileCarName="car-model-demo-a",objLastModel=null,bModelRunning=false;
        let nReset=0,nRedraw=0,nSync=0,output=null,strStatus="",strResult="",runInput=null;
        let objPath=null,strCurrent="Form1";
        const objErrorForm={objData:{bOfflineSnapshot:false}};
        function TFormPath(ini){this.ini=ini;}
        function fnRefreshSKUReview(){}function refreshMainDiagnostic(){}function lifecycle(){}
        function resetCarModel(){nReset++;bModelRunning=false;objLastModel=null;}
        function redrawModelChart(){nRedraw++;}
        function syncModelRunControls(){nSync++;}
        function setModelResult(s){strResult=s;}
        function runOfflineModel(fn){runInput=fn();}
        function downloadBinary(n,b){output=decodeIni(b);}
        function status(s){strStatus=s;}
        const arrCarProfiles=[{strName:"car-model-demo-a"},{strName:"car-model-demo-b"}];
        function findCarProfile(arr,n){return arr.findIndex(p=>p.strName===n);}
        function selectCarProfile(n){FileCarName=arrCarProfiles[n].strName;}
        ${block}
        initializePolygonIniControls();
        if($("modelSpeed").value!=="36"||$("modelRoadL").options.length!==6||$("modelRoadL").selectedIndex!==0||
           $("modelRoadR").selectedIndex!==0)throw Error("startup defaults");
        const f={arrayBuffer:async()=>Uint8Array.from(arrFixture).buffer};
        $("ini").files=[f];await $("ini").onchange();
        if(FileCarName!=="car-model-demo-b"||$("modelSpeed").value!=="36.5"||
           $("modelRoadL").selectedIndex!==2||$("modelRoadR").selectedIndex!==4||
           !setHiddenSeries.has("Series1")||setHiddenSeries.has("Series0")||
           $("polygonIniState").hidden||nReset!==0)throw Error("load before overlay");
        pageOverlays.set("pol",dialog);
        initializePolygonRoads(dialog);
        if(byName("Edit32").value!=="36.5"||byName("ComboBox1").selectedIndex!==2||byName("ComboBox2").selectedIndex!==4)
            throw Error("late overlay creation");
        byName("Edit32").value="40,5";byName("Edit32").oninput();
        byName("ComboBox1").selectedIndex=5;byName("ComboBox1").onchange();
        if($("modelSpeed").value!=="40,5"||$("modelRoadL").selectedIndex!==5)throw Error("overlay to Chart1");
        $("modelRoadR").selectedIndex=1;$("modelRoadR").onchange();
        $("modelSpeed").value="42,25";$("modelSpeed").oninput();
        if(byName("Edit32").value!=="42,25"||byName("ComboBox2").selectedIndex!==1)throw Error("Chart1 to overlay");
        setHiddenSeries.add("Series0");setHiddenSeries.delete("Series1");
        $("modelMode").value="ABS";$("modelPressure").value="5";$("modelMeng").value="2";
        $("runModel").onclick();
        if(runInput.V0!=="42,25"||runInput.nRoadL!==5||runInput.nRoadR!==1)throw Error("Chart1 is using road settings");
        for(const n of ["Edit44","Edit45","Edit46","Edit47"])byName(n).value="0";
        byName("CheckBox48").querySelector=()=>({checked:true});
        const po=readPolygonOptions(dialog);
        if(po.V0!==runInput.V0||po.nRoadL!==runInput.nRoadL||po.nRoadR!==runInput.nRoadR)
            throw Error("same actual Polygon inputs");
        const srcBefore=objIni.exportText();
        $("saveIni").onclick();
        if(!output||objIni.exportText()!==srcBefore||output.ReadFloat("Poly","V0")!==42.25||
           output.ReadInteger("Poly","DorogaL")!==5||output.ReadInteger("Poly","DorogaR")!==1||
           output.ReadString("Poly","MaxSizeOnRun")!=="1"||
           output.ReadString("Poly_Enable","Series0")!=="0"||output.ReadString("Poly_Enable","Series1")!=="1"||
           output.ReadString("Проверка","Пример")!=="Сохранить")throw Error("save");
        const previous=output;
        $("modelSpeed").value="";$("saveIni").onclick();
        if(output!==previous||!$("polygonIniState").textContent.includes("Ошибка")||objIni.exportText()!==srcBefore)
            throw Error("invalid save guarded");
        $("modelSpeed").value="42.25";
        objLastModel={old:true};
        applyPolygonIniSettings({...LoadABSIniFile(previous),arrHiddenSeries:[]});
        if(nReset!==0||!objLastModel||setHiddenSeries.size)throw Error("visibility-only preserves result");
        bModelRunning=true;
        $("ini").files=[f];await $("ini").onchange();
        if(nReset!==1||bModelRunning||objLastModel||!strResult.includes("новый расчёт")||
           $("modelRoadL").selectedIndex!==2||byName("ComboBox2").selectedIndex!==4)throw Error("INI change invalidates old model");
        const bad={arrayBuffer:async()=>encodeIni(parseIni("[Poly]\\nV0=bad\\nDorogaL=99")).buffer};
        $("ini").files=[bad];await $("ini").onchange();
        if(!$("polygonIniState").textContent.includes("Poly.V0")||!$("polygonIniState").textContent.includes("Poly.DorogaL")||
            $("modelSpeed").value!=="36"||$("modelRoadL").selectedIndex!==0||setHiddenSeries.size)
            throw Error("warning status/reset defaults");
        let release;
        const pending={arrayBuffer:()=>new Promise(r=>{release=r;})};
        $("ini").files=[pending];const p=$("ini").onchange();
        $("ini").files=[f];await $("ini").onchange();
        release(await bad.arrayBuffer());await p;
        if($("modelSpeed").value!=="36.5"||$("modelRoadL").selectedIndex!==2||$("polygonIniState").textContent.includes("по умолчанию"))
            throw Error("late INI ignored");
        if(captured.length<9||nRedraw<3||nSync<3)throw Error("sync coverage");
    })()`,c).then(()=>console.log("5.3.0 actual INI load/save, unopened/open Polygon synchronization, common road inputs, visibility, invalid/racing loads and model reset passed")).catch(e=>{console.error(e);process.exitCode=1;});
}

// 5.4.0: independent local oscillator, RoadTest and sensor preferences.
{
    const c=vm.createContext({TextDecoder,TextEncoder});
    for(const f of ["Ini.js","RoadTest.js","OscIni.js","Chart.js","PolygonIni.js","EventRegistry.js"])
        vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),c);
    c.arrOscIniFixture=Array.from(fs.readFileSync(path.join(__dirname,"..","examples","osc-settings-demo.ini")));
    c.arrRoadFixture=Array.from(fs.readFileSync(path.join(__dirname,"..","examples","road-demo-24.bin")));
    vm.runInContext(`(()=>{
        const ini=decodeIni(Uint8Array.from(arrOscIniFixture)),before=ini.exportText(),p=LoadOscIniSettings(ini);
        if(arrOscIniAddresses.length!==29||p.arrAddressValues.slice(0,24).join()!==Array.from({length:24},(_,i)=>101+i).join()||
            p.arrAddressValues.slice(24).join()!=="7,8,9,201,202"||
            p.arrColors[0]!=="#0000ff"||p.arrColors[1]!=="#ff0000"||p.arrColors[12]!=="#800080"||
            p.arrOscEnabled[1]||p.arrOscEnabled[12]||p.arrOscEnabled[23]||
            p.arrRoadEnabled[3]||p.arrRoadEnabled[5]||p.arrRoadEnabled[20]||
            p.arrSensEnabled[1]||p.arrSensEnabled[4]||p.arrWarnings.length)throw Error("exact original keys");
        if(!Object.isFrozen(p)||!Object.isFrozen(p.arrRawColors)||!Object.isFrozen(p.arrOscEnabled))throw Error("frozen settings");
        const a=p.arrOscEnabled.slice(),r=p.arrRoadEnabled.slice(),sens=p.arrSensEnabled.slice();
        a[23]=true;r[20]=true;sens[4]=true;
        const copy=SaveOscIniSettings(ini,{...p,arrOscEnabled:a,arrRoadEnabled:r,arrSensEnabled:sens});
        const round=decodeIni(encodeIni(copy)),q=LoadOscIniSettings(round);
        if(copy===ini||ini.exportText()!==before||round.ReadString("Проверка","Пример")!=="Сохранить"||
           q.arrRawColors.join()!==p.arrRawColors.join()||q.arrAddressValues.join()!==p.arrAddressValues.join()||
           q.arrOscEnabled.join()!==a.join()||q.arrRoadEnabled.join()!==r.join()||q.arrSensEnabled.join()!==sens.join()||
           round.sections.get("osc_enable").size!==24||round.sections.get("road_enable").size!==24||
           round.sections.get("sen_osc_enable").size!==6||round.sections.get("osc_color").size!==24||
           round.sections.get("osc_address").size!==24)throw Error("CP1251 round trip");
        const empty=LoadOscIniSettings(parseIni(""));
        if(empty.arrAddressValues.some(n=>n!==null)||empty.arrColors.join()!==arrOscColors.join()||
           [...empty.arrOscEnabled,...empty.arrRoadEnabled,...empty.arrSensEnabled].some(v=>!v))
            throw Error("previous JS defaults");
        const bad=LoadOscIniSettings(parseIni("[OSC_Address]\\nOsc_Adr_1=x\\n[OSC_Enable]\\nEnable1=bad\\nEnable2=False\\n[OSC_Color]\\nColor_1=-2147483640\\nColor_2=xyz"));
        if(bad.arrAddressValues[0]!==null||!bad.arrOscEnabled[0]||bad.arrOscEnabled[1]||
           bad.arrRawColors[0]!==-2147483640||bad.arrColors[0]!==arrOscColors[0]||bad.arrWarnings.length!==4)
            throw Error("invalid/system color fallback");
        const out=SaveOscIniSettings(parseIni("[other]\\nkey=x"),bad);
        if(out.ReadInteger("OSC_Color","Color_1")!==-2147483640||out.ReadString("OSC_Address","Osc_Adr_1")!=="0"||
            out.ReadString("other","key")!=="x")throw Error("raw system TColor preserved");
        if(oscColorToDelphi("#123456")!==0x563412||oscDelphiToColor(0x563412,0)!=="#123456")throw Error("BGR conversion");
        for(const [k,v] of [["arrRawColors",[NaN]],["arrAddressValues",[]],["arrOscEnabled",Array(24).fill(1)],
            ["arrRoadEnabled",Array(24).fill("false")],["arrSensEnabled",[]]]){
            let caught=false;try{SaveOscIniSettings(ini,{...p,[k]:v});}catch{caught=true;}
            if(!caught||ini.exportText()!==before)throw Error("invalid save "+k);
        }
    })()`,c);
    console.log("5.4.0 seven original INI sections, 107 values, exact BGR, defaults/system colors, CP1251 independent round trip passed");

    vm.runInContext(`(()=>{
        const src=Uint8Array.from(arrRoadFixture),a=decodeRoad(src,24),before=JSON.stringify(a);
        const p=LoadOscIniSettings(decodeIni(Uint8Array.from(arrOscIniFixture)));
        let now=0;
        const osc=new OscPlayback(()=>now),road=new RoadReview();
        osc.Load(a,24);road.Load(a,24,"demo");
        osc.Start();now=100;osc.Osc();
        const n=osc.nIndex,pos=osc.OscPos,ref=road.arrFrames;
        osc.SetColors(p.arrColors);osc.Osc_Deffinition(p.arrOscEnabled);
        road.SetColors(p.arrColors);p.arrRoadEnabled.forEach((v,i)=>road.SetChannel(i,v));
        const ov=osc.View(),rv=road.DrawRoadTest();
        if(ov.nIndex!==n||ov.OscPos!==pos||!osc.bRunning||road.arrFrames!==ref||
            ov.arrChannels[0].Color!=="#0000ff"||rv.arrChannels[0].Color!=="#0000ff"||
            ov.arrChannels[1].Enabled||!rv.arrChannels[1].Enabled||rv.arrChannels[3].Enabled||!ov.arrChannels[3].Enabled)
            throw Error("independent selection, no reset");
        const short=a.map(f=>({TimerSynch:f.TimerSynch,Osc:f.Osc.slice(0,12)}));
        osc.Load(short,12);road.Load(short,12,"short");
        if(osc.View().arrChannels[12].Available||road.DrawRoadTest().arrChannels[20].Available||
            osc.arrSelected[12]||road.arrSelected[20])throw Error("unavailable preference retained");
        osc.Load(a,24);road.Load(a,24,"full");
        if(osc.View().arrChannels[12].Enabled||road.DrawRoadTest().arrChannels[20].Enabled||
           osc.View().arrChannels[12].Color!=="#800080"||road.DrawRoadTest().arrChannels[12].Color!=="#800080"||
           JSON.stringify(a)!==before||encodeRoad(a,24).some((v,i)=>v!==src[i]))
            throw Error("24->12->24 and original bytes");
        osc.Osc_Deffinition(Array(24).fill(false));
        if(osc.View().arrChannels.some(c=>c.Enabled)||!road.DrawRoadTest().arrChannels[0].Enabled)
            throw Error("all hidden independent");
        let failed=false;try{road.SetColors(["red"]);}catch{failed=true;}
        if(!failed||road.arrColors.length!==24)throw Error("atomic colors");
    })()`,c);
    console.log("5.4.0 actual road-demo frames, independent masks/colors, no reset, 24/12/24 retention and exact record bytes passed");

    const ui=fs.readFileSync(path.join(__dirname,"..","UI.js"),"utf8");
    const slice=(a,b)=>ui.slice(ui.indexOf(a),ui.indexOf(b,ui.indexOf(a)));
    const block=slice("        fnRefreshOscIniAddresses=()=>{","        fnRefreshRoadReview=()=>{")+
        slice('        $("saveIni").onclick','        // Separate passive memory viewer')+
        ui.match(/EventRegistry.register\("Form1","CheckBox1Click",Sender=>\{[\s\S]*?\n        \}\);/)[0]+
        ui.match(/EventRegistry.register\("Form1","CheckBox22Click",Sender=>\{[\s\S]*?\n        \}\);/)[0];
    assert.match(ui,/applyOscIniSettings\(objOscSettings\)/);
    assert.match(ui,/if \(n.name==="OscPage"\) fnRefreshOscIniAddresses\(\)/);
    assert.match(ui,/setOscAddressFields.has\(n.name\)\) \{\s*e.readOnly=true;\s*e.disabled=true;/);
    vm.runInContext(`(()=>{
        const objIni=decodeIni(Uint8Array.from(arrOscIniFixture)),before=objIni.exportText();
        let objOscIniSettings=LoadOscIniSettings(parseIni("")),arrSensOscSelected=Array(6).fill(true);
        let objPolygonIni=LoadABSIniFile(objIni),objCarIni=null,FileCarName="";
        const setHiddenSeries=new Set(objPolygonIni.arrHiddenSeries);
        const arrSenOscChecks=[27,28,29,30,46,47],mapStates=new Map(),elMap=new Map(),vals=new Map();
        const pageOverlays=new Map();
        const $=id=>{if(!vals.has(id))vals.set(id,{hidden:true,value:"",textContent:"",selectedIndex:0});return vals.get(id);};
        $("modelSpeed").value="36";
        function getEl(n){if(!elMap.has(n))elMap.set(n,{value:"",disabled:false,readOnly:false,title:"",
            input:{checked:true,disabled:false},querySelector(){return this.input;}});return elMap.get(n);}
        const objComponentState={properties(f,n){if(!mapStates.has(n))mapStates.set(n,{});return mapStates.get(n);}};
        const objOscPlayback=new OscPlayback(()=>0),objRoadReview=new RoadReview();
        const Form1={objOscPlayback,objRoadReview,Osc_Deffinition:a=>objOscPlayback.Osc_Deffinition(a)};
        const road=decodeRoad(Uint8Array.from(arrRoadFixture),24);
        objOscPlayback.Load(road,24);objRoadReview.Load(road,24);
        let fnRefreshOscIniAddresses, nOsc=0,nRoad=0,nSens=0,output=null,strStatus="";
        const fnRefreshOscSelectors=()=>{},fnCloseOscRAMPicker=()=>false;
        function fnRefreshOsc(){nOsc++;}
        function fnRefreshRoadReview(){nRoad++;}
        function fnRefreshSensOsc(){nSens++;}
        function status(s){strStatus=s;}
        function downloadBinary(n,b){output=decodeIni(b);}
        ${block}
        applyOscIniSettings(LoadOscIniSettings(objIni));
        if(nOsc!==1||nRoad!==1||nSens!==1||!$("oscIniState").textContent.includes("загружены")||
           arrSensOscSelected[1]||arrSensOscSelected[4]||mapStates.get("CheckBox46").Checked)
            throw Error("deferred import");
        pageOverlays.set("OscPage",{querySelector(s){return getEl(s.match(/data-component="([^"]+)"/)[1]);}});
        fnRefreshOscIniAddresses();
        if(getEl("Edit1").value!=="101"||getEl("Edit14").value!=="113"||getEl("Edit458").value!=="124"||
           getEl("Edit100").value!=="7"||getEl("Edit427").value!=="8"||getEl("Edit18").value!=="201"||
           !getEl("Edit1").readOnly||!getEl("Edit1").disabled||!getEl("Edit1").title.includes("справочно"))
            throw Error("read-only original address components");
        // Reproduce actual rendered checkboxes before clicking a single one.
        arrOscChecks.forEach((n,i)=>getEl("CheckBox"+n).input.checked=objOscPlayback.arrSelected[i]);
        getEl("CheckBox1").input.checked=false;
        EventRegistry.dispatch("Form1","CheckBox1Click",{dataset:{component:"CheckBox1"}});
        if(objOscPlayback.arrSelected[0]||!objRoadReview.arrSelected[0])throw Error("osc local selection");
        const roadSender={dataset:{component:"CheckBox18"},querySelector:()=>({checked:true})};
        EventRegistry.dispatch("Form1","CheckBox22Click",roadSender);
        if(!objRoadReview.arrSelected[3]||!objOscPlayback.arrSelected[3])throw Error("road selection");
        const sensorSender={dataset:{component:"CheckBox46"},querySelector:()=>({checked:true,disabled:false})};
        EventRegistry.dispatch("Form1","CheckBox1Click",sensorSender);
        if(!arrSensOscSelected[4]||arrSensOscSelected[1])throw Error("sensor selection");
        EventRegistry.dispatch("Form1","CheckBox1Click",{dataset:{component:"CheckBox46"},querySelector:()=>({checked:false,disabled:true})});
        if(!arrSensOscSelected[4])throw Error("disabled channel retains preference");
        $("saveIni").onclick();
        if(!output||output.ReadString("OSC_Enable","Enable1")!=="0"||
           output.ReadString("ROAD_Enable","Enable4")!=="1"||output.ReadString("SEN_OSC_Enable","Enable5")!=="1"||
           output.ReadString("OSC_Address","Osc_Adr_13")!=="113"||output.ReadString("OSC_Color","Color_1")!=="16711680"||
           output.ReadString("Проверка","Пример")!=="Сохранить"||objIni.exportText()!==before)
            throw Error("actual combined save");
        applyOscIniSettings(LoadOscIniSettings(parseIni("")));
        if(getEl("Edit1").value!=="—"||objOscPlayback.arrSelected.some(v=>!v)||objRoadReview.arrSelected.some(v=>!v)||
           arrSensOscSelected.some(v=>!v)||objOscPlayback.arrColors[0]!==arrOscColors[0]||
           objOscPlayback.arrFrames!==road||objRoadReview.arrFrames!==road)
            throw Error("missing settings reset preferences, not data");
    })()`,c);
    console.log("5.4.0 actual UI handlers lazy preview, separate flags, disabled sensor preference, combined INI save and reload passed");
}

// 5.5.0: original double-click color dialog, scoped to OscPage.
{
    const c=vm.createContext({TextDecoder,TextEncoder});
    for(const f of ["Ini.js","RoadTest.js","OscIni.js","Chart.js","PolygonIni.js","EventRegistry.js","Forms.js"])
        vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),c);
    c.arrOscIniFixture=Array.from(fs.readFileSync(path.join(__dirname,"..","examples","osc-settings-demo.ini")));
    c.arrRoadFixture=Array.from(fs.readFileSync(path.join(__dirname,"..","examples","road-demo-24.bin")));
    vm.runInContext(`(()=>{
        const els=[],visit=n=>{if(n.props.OnDblClick==="Label56Click")els.push(n);n.children.forEach(visit);};
        const page=forms.Form1.children.find(n=>n.name==="PageControl1").children.find(n=>n.name==="OscPage");
        visit(page);
        if(els.length!==24||els.map(n=>n.name).join()!==arrOscLabels.map(n=>"Label"+n).join())
            throw Error("original DFM Label56Click mapping");
        const src=decodeIni(Uint8Array.from(arrOscIniFixture)),before=src.exportText();
        src.WriteString("OSC_Color","Color_1","-2147483640");
        src.WriteString("OSC_Color","Color_10","-2147483641");
        src.WriteString("OSC_Color","Color_24","invalid");
        src.WriteString("OSC_Address","Osc_Adr_1","invalid");
        const p=LoadOscIniSettings(src),orig=JSON.stringify(p);
        for(let i=0;i<24;i++){
            const s="#"+(0x123400+i).toString(16).toUpperCase(),q=SetOscChannelColor(p,i,s);
            if(q===p||q.arrColors[i]!==s.toLowerCase()||q.arrRawColors[i]!==oscColorToDelphi(s)||
                !Object.isFrozen(q)||!Object.isFrozen(q.arrColors)||!Object.isFrozen(q.arrRawColors)||
                q.arrAddressValues!==p.arrAddressValues||q.arrOscEnabled!==p.arrOscEnabled||
                q.arrRoadEnabled!==p.arrRoadEnabled||q.arrSensEnabled!==p.arrSensEnabled||
                q.arrRawColors.some((v,j)=>j!==i&&v!==p.arrRawColors[j])||
                q.arrColors.some((v,j)=>j!==i&&v!==p.arrColors[j])||JSON.stringify(p)!==orig)
                throw Error("immutable single channel "+i);
            if(q.arrWarnings.some(w=>w==="OSC_Color.Color_"+(i+1)||w.startsWith("OSC_Color.Color_"+(i+1)+" ("))||
               !q.arrWarnings.includes("OSC_Address.Osc_Adr_1")||
               (i===0&&!q.arrWarnings.some(w=>w.startsWith("OSC_Color.Color_10 ("))))
                throw Error("exact warning removal "+i);
            const round=LoadOscIniSettings(decodeIni(encodeIni(SaveOscIniSettings(src,q))));
            if(round.arrRawColors.join()!==q.arrRawColors.join()||round.arrColors.join()!==q.arrColors.join())
                throw Error("round trip "+i);
        }
        for(const [i,s] of [[-1,"#000000"],[24,"#ffffff"],[1.5,"#123456"],[0,"red"],[0,"#123"],[0,"#abcdef0"],[0,"#ff00zz"],[0,"#aabbcc\\n"],[0,null],[0,123]]){
            let failed=false;try{SetOscChannelColor(p,i,s);}catch{failed=true;}
            if(!failed||JSON.stringify(p)!==orig)throw Error("invalid color accepted");
        }
        if(src.ReadString("OSC_Color","Color_1")!=="-2147483640"||
           src.ReadString("Проверка","Пример")!=="Сохранить"||before.length===0)throw Error("source INI modified");
    })()`,c);
    console.log("5.5.0 all 24 original Label56Click identities, immutable one-color BGR update, exact warning removal and invalid input passed");

    const ui=fs.readFileSync(path.join(__dirname,"..","UI.js"),"utf8");
    const slice=(a,b)=>ui.slice(ui.indexOf(a),ui.indexOf(b,ui.indexOf(a)));
    // These are the exact production renderers, not replacements.
    c.drawCode= slice("    function renderOscilloscope(","    function openPage(");
    vm.runInContext(`(()=>{
        const draw=Function(drawCode+";return {renderOscilloscope,renderRoadReview};")();
        const src=Uint8Array.from(arrRoadFixture),frames=decodeRoad(src,24),before=JSON.stringify(frames);
        let now=0;
        const osc=new OscPlayback(()=>now),road=new RoadReview();
        osc.Load(frames,24);road.Load(frames,24,"demo");
        osc.Start();now=100;osc.Osc();
        road.RoadTestBoxMouseDown(2,80);road.RoadTestBoxMouseMove(4,90);
        const a=osc.nIndex,b=osc.OscPos,t=osc.nSweepStart,anchor=road.objAnchor,cursor=road.objCursor;
        const arrOsc=osc.arrSelected.slice(),arrRoad=road.arrSelected.slice();
        arrOsc[1]=false;arrRoad[3]=false;osc.Osc_Deffinition(arrOsc);road.SetChannel(3,false);
        const p=SetOscChannelColor(LoadOscIniSettings(parseIni("")),0,"#17a5c3");
        osc.SetColors(p.arrColors);road.SetColors(p.arrColors);
        function fake(){
            const map=new Map(),colors=[];
            const ctx={fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){colors.push(this.strokeStyle);},setLineDash(){},fillText(){}};
            function field(n) {
                if(!map.has(n)){
                    const input={checked:true,disabled:false},label={style:{}};
                    map.set(n,{style:{},value:"",textContent:"",input,label,setAttribute(){},
                        width:601,height:278,getContext:()=>ctx,
                        querySelector:s=>s===".control-caption"?label:input});
                }
                return map.get(n);
            }
            return {colors,field,querySelector(s){const match=s.match(/data-component="([^"]+)"/);return field(match?match[1]:s);}};
        }
        const o=fake(),r=fake();
        draw.renderOscilloscope(o,osc.View());draw.renderRoadReview(r,road.DrawRoadTest(),24);
        if(o.field("Label56").style.color!=="#17a5c3"||!o.field("Label56").title.includes("двойной щелчок")||
           !o.field("Label56").title.includes("#17A5C3")||!o.colors.includes("#17a5c3")||
           r.field("CheckBox13").label.style.borderBottomColor!=="#17a5c3"||!r.colors.includes("#17a5c3"))
            throw Error("real graph color redraw");
        if(!osc.bRunning||osc.nIndex!==a||osc.OscPos!==b||osc.nSweepStart!==t||
           road.objAnchor!==anchor||road.objCursor!==cursor||osc.arrSelected.join()!==arrOsc.join()||
           road.arrSelected.join()!==arrRoad.join()||JSON.stringify(frames)!==before||
           encodeRoad(frames,24).some((v,i)=>v!==src[i]))throw Error("color edit reset original state");
        const short=frames.map(f=>({TimerSynch:f.TimerSynch,Osc:f.Osc.slice(0,12)}));
        osc.Load(short,12);road.Load(short,12);
        const q=SetOscChannelColor(p,23,"#abcdef");osc.SetColors(q.arrColors);road.SetColors(q.arrColors);
        if(osc.View().arrChannels[23].Available||road.DrawRoadTest().arrChannels[23].Available)throw Error("short format");
        osc.Load(frames,24);road.Load(frames,24);
        if(osc.View().arrChannels[23].Color!=="#abcdef"||road.DrawRoadTest().arrChannels[23].Color!=="#abcdef"||
           osc.arrSelected[1]||road.arrSelected[3])throw Error("unavailable channel saved");
    })()`,c);
    console.log("5.5.0 actual OscBox/RoadTestBox render color, trace/cursor/selection preservation and short-format color retention passed");

    const block=slice("        // Local equivalent of Delphi ColorDialog1.Execute","        function resetRoadRecording()")+
        slice("        fnRefreshOscIniAddresses=()=>{","        fnRefreshRoadReview=()=>{")+
        slice('        $("saveIni").onclick','        // Separate passive memory viewer');
    const wire=slice("        if (p.OnDblClick) e.addEventListener","        if (p.OnClick && e.tagName");
    c.wire=wire;
    vm.runInContext(`(()=>{
        const vals=new Map(),pageOverlays=new Map(),mapStates=new Map(),arrSenOscChecks=[27,28,29,30,46,47];
        const src=decodeIni(Uint8Array.from(arrOscIniFixture)),before=src.exportText();
        const objIni=src;
        let objOscIniSettings=LoadOscIniSettings(src),arrSensOscSelected=objOscIniSettings.arrSensEnabled.slice();
        let objPolygonIni=LoadABSIniFile(src),objCarIni=null,FileCarName="";
        const setHiddenSeries=new Set(objPolygonIni.arrHiddenSeries);
        const $=id=>{
            if(!vals.has(id))vals.set(id,{value:"",textContent:"",style:{},hidden:true,
                selectedIndex:0,open:false,showModal(){this.open=true;},close(){this.open=false;},focus(){this.focused=true;}});
            return vals.get(id);
        };
        $("modelSpeed").value="36";
        const objComponentState={properties(f,n){if(!mapStates.has(n))mapStates.set(n,{});return mapStates.get(n);}};
        const objOscPlayback=new OscPlayback(()=>0),objRoadReview=new RoadReview();
        const Form1={objOscPlayback,objRoadReview,Osc_Deffinition:a=>objOscPlayback.Osc_Deffinition(a)};
        const frames=decodeRoad(Uint8Array.from(arrRoadFixture),24);
        objOscPlayback.Load(frames,24);objRoadReview.Load(frames,24);
        let nOsc=0,nRoad=0,nSens=0,output,fnRefreshOscIniAddresses;
        const fnRefreshOscSelectors=()=>{},fnCloseOscRAMPicker=()=>false;
        const fnRefreshOsc=()=>nOsc++,fnRefreshRoadReview=()=>nRoad++,fnRefreshSensOsc=()=>nSens++;
        const status=()=>{},downloadBinary=(n,b)=>{output=decodeIni(b);};
        ${block}
        applyOscIniSettings(objOscIniSettings);
        const page={open:true,querySelector:()=>null};pageOverlays.set("OscPage",page);
        const sender=(strName,owner=page)=>{
            const m=new Map(),e={dataset:{component:strName},closest:()=>owner,addEventListener:(k,fn)=>m.set(k,fn),setAttribute(k,v){this[k]=v;}};
            const n={name:strName},t="TLabel",strForm="Form1",p={OnDblClick:"Label56Click"},ownsEvent=v=>v.target===e;
            Function("e","n","t","strForm","p","ownsEvent",wire)(e,n,t,strForm,p,ownsEvent);
            return {e,m};
        };
        const one=sender("Label56");
        const dbl=(s)=>s.m.get("dblclick")({target:s.e});
        const key=(s,k,repeat=false)=>s.m.get("keydown")({target:s.e,key:k,repeat,preventDefault(){}});
        const apply=()=>$("oscColorForm").onsubmit({preventDefault(){}});
        if(one.e.tabIndex!==0||one.e.role!=="button"||one.e.dataset.oscColorLabel!=="true")
            throw Error("keyboard affordance");
        dbl(sender("Label56",{}));dbl(sender("Label999"));
        if(ColorDialog1.open)throw Error("wrong form or component accepted");
        key(one,"Enter",true);if(ColorDialog1.open)throw Error("repeat opens modal");
        dbl(one);
        if(!ColorDialog1.open||$("oscColorTitle").textContent!=="Цвет канала 1 (Label56)"||
           $("oscColorHex").value!=="#0000FF"||$("oscColorPicker").value!=="#0000ff")throw Error("dialog initial color");
        const p=objOscIniSettings,x=nOsc,y=nRoad;
        $("oscColorHex").value="#123456";$("oscColorHex").oninput();
        if($("oscColorPicker").value!=="#123456"||objOscIniSettings!==p)throw Error("draft color");
        $("oscColorCancel").onclick();
        if(ColorDialog1.open||objOscIniSettings!==p||nOsc!==x||nRoad!==y)throw Error("cancel");
        key(one," ");
        if(!ColorDialog1.open)throw Error("keyboard not opens");
        $("oscColorPicker").value="#fedcba";$("oscColorPicker").oninput();
        if($("oscColorHex").value!=="#FEDCBA")throw Error("picker synchronization");
        $("oscColorHex").value="#xyz";apply();
        if(!ColorDialog1.open||!$("oscColorError").textContent||!$("oscColorHex").focused||objOscIniSettings!==p)
            throw Error("invalid HEX");
        // Native Escape dismisses the modal without executing any submit handler.
        ColorDialog1.close();apply();
        if(objOscIniSettings!==p||nOsc!==x||nRoad!==y)throw Error("Escape / stale submit");
        dbl(one);$("oscColorHex").value="#17A5C3";apply();
        if(ColorDialog1.open||objOscPlayback.arrColors[0]!=="#17a5c3"||objRoadReview.arrColors[0]!=="#17a5c3"||
           objOscIniSettings.arrRawColors[0]!==0xc3a517||nOsc!==x+1||nRoad!==y+1||nSens!==1||
           ! $("oscIniState").textContent.includes("изменён локально"))throw Error("confirm and redraw");
        for(let i=1;i<24;i++){
            const a=sender("Label"+arrOscLabels[i]);dbl(a);
            if(!ColorDialog1.open||!$("oscColorTitle").textContent.includes("канала "+(i+1)+" ("))throw Error("sender index "+i);
            $("oscColorCancel").onclick();
        }
        $("saveIni").onclick();
        if(output.ReadInteger("OSC_Color","Color_1")!==0xc3a517||output.ReadString("Проверка","Пример")!=="Сохранить"||
           src.exportText()!==before||LoadOscIniSettings(output).arrColors[0]!=="#17a5c3"||
           output.ReadString("OSC_Enable","Enable2")!=="0"||output.ReadString("ROAD_Enable","Enable4")!=="0")
            throw Error("actual save/reload with flags");
        dbl(one);$("oscColorHex").value="#ffffff";
        applyOscIniSettings(p);apply();
        if(ColorDialog1.open||objOscIniSettings!==p||objOscPlayback.arrColors[0]!=="#0000ff"||
           objRoadReview.arrColors[0]!=="#0000ff")throw Error("INI supersedes draft");
        page.open=false;dbl(one);if(ColorDialog1.open)throw Error("closed page");
    })()`,c);
    console.log("5.5.0 actual label double-click and keyboard wiring, modal draft/cancel/invalid/confirm, all labels, INI save and supersession passed");
}

// 5.6.0: Delphi scenario selectors. Names are only local INI metadata.
{
    const c=vm.createContext({TextDecoder,TextEncoder});
    for(const f of ["Ini.js","RoadTest.js","OscIni.js","Chart.js","PolygonIni.js","EventRegistry.js","Forms.js"])
        vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),c);
    c.arrFixture=Array.from(fs.readFileSync(path.join(__dirname,"..","examples","osc-selectors-demo.ini")));
    c.arrRoadFixture=Array.from(fs.readFileSync(path.join(__dirname,"..","examples","road-demo-24.bin")));
    vm.runInContext(`(()=>{
        const ini=decodeIni(Uint8Array.from(arrFixture)),p=LoadOscIniSettings(ini);
        const {modern,legacy,road}=p.objSelectorCatalogs;
        if(!Object.isFrozen(p.objSelectorCatalogs)||!Object.isFrozen(modern.arrRows)||!Object.isFrozen(modern.arrRows[0])||
           modern.strSection!=="Selector_Oss"||modern.nLastIndex!==5||modern.arrRows.length!==6||
           modern.arrRows[0].strName!=="Дорожная запись"||modern.arrRows[2].strName!==""||
           modern.arrRows[5].strName!=="Последний сценарий"||legacy.nLastIndex!==35||legacy.arrRows.length!==36||
           legacy.arrRows[35].strName!=="Последний старый сценарий"||road.arrRows[2].strName!=="Набор R2")
            throw Error("exact inclusive Delphi N and names");
        for(const [tip,mode,profile,show] of [[6,"auto","legacy",false],[7,"auto","legacy",false],[8,"auto","modern",true],
            [9,"auto","modern",true],[10,"auto","modern",true],[undefined,"auto","modern",true],
            [6,"modern","modern",true],[8,"legacy","legacy",false]]){
            const v=ViewOscSelectors(p,tip,mode);
            if(v.strProfile!==profile||v.bRoadVisible!==show||v.nOscSelected!==0||v.nRoadSelected!==2||
               v.objOscCatalog!==p.objSelectorCatalogs[profile]||v.arrWarnings.length)
                throw Error("profile or road gate "+tip+" "+mode);
        }
        const empty=LoadOscIniSettings(parseIni(""));
        const v=ViewOscSelectors(empty,undefined);
        if(v.bKnown||!v.bRoadVisible||v.nOscRaw!==null||v.nRoadRaw!==null||v.nOscSelected!==0||
           v.objOscCatalog.bPresent||v.objOscCatalog.arrRows.length!==16||
           empty.objSelectorCatalogs.legacy.arrRows.length!==36||v.objRoadCatalog.arrRows.length!==16)
            throw Error("empty INI defaults are not fabricated names");
        for(const n of ["-1","256","9999999999999","bad","1.5",""]){
            const q=LoadOscIniSettings(parseIni("[Selector_Oss]\\nN="+n+"\\n0=x\\n[Sel_OSC]\\nSel_OSC_1=99"));
            const w=ViewOscSelectors(q,8);
            if(w.objOscCatalog.nLastIndex!==15||w.objOscCatalog.arrRows.length!==16||
               !w.arrWarnings.some(s=>s.includes(".N"))||!w.arrWarnings.some(s=>s.includes("99"))||
               w.bRoadVisible||w.nOscSelected!==99)throw Error("invalid N or out-of-range selector "+n);
        }
        const one=LoadOscIniSettings(parseIni("[Selector_Oss]\\nN=0\\n0=<текст>\\n[RoadTest_VAR]\\nN=255\\n255=Конец"));
        if(one.objSelectorCatalogs.modern.arrRows.length!==1||one.objSelectorCatalogs.modern.arrRows[0].strName!=="<текст>"||
           one.objSelectorCatalogs.road.arrRows.length!==256||one.objSelectorCatalogs.road.arrRows[255].strName!=="Конец")
            throw Error("zero and byte bounds");
        const missing=LoadOscIniSettings(parseIni("[Selector_Oss]\\n1=частичный"));
        if(missing.objSelectorCatalogs.modern.arrRows.length!==16||missing.objSelectorCatalogs.modern.arrRows[1].strName!=="частичный")
            throw Error("missing N uses Delphi page default");
    })()`,c);
    console.log("5.6.0 exact three catalogs, inclusive N, legacy/modern auto/manual profiles, road visibility and bounded incomplete INI passed");

    vm.runInContext(`(()=>{
        const ini=decodeIni(Uint8Array.from(arrFixture)),before=ini.exportText(),p=LoadOscIniSettings(ini);
        const ix=arrOscIniAddresses.findIndex(a=>a[0]==="Edit100"),ir=arrOscIniAddresses.findIndex(a=>a[0]==="Edit418");
        let q=SetOscSelector(p,8,"auto","_SelRoad_Grid",3);
        if(q.arrAddressValues[ir]!==3||q.arrAddressValues[ix]!==0||q.arrColors!==p.arrColors||
           q.objSelectorCatalogs!==p.objSelectorCatalogs||q.arrOscEnabled!==p.arrOscEnabled||
           q.arrRoadEnabled!==p.arrRoadEnabled||q.arrSensEnabled!==p.arrSensEnabled||p.arrAddressValues[ir]!==2)
            throw Error("only road selector changed");
        q=SetOscSelector(q,8,"auto","_SelOss_Grid",5);
        if(q.arrAddressValues[ix]!==5||ViewOscSelectors(q,8).bRoadVisible||q.arrAddressValues[ir]!==3)
            throw Error("road preference retained when hidden");
        const unchanged=JSON.stringify(q);
        for(const [tip,mode,g,row] of [[8,"auto","_SelRoad_Grid",1],[8,"auto","_SelOss_Grid",6],
             [8,"auto","_SelOss_Grid",-1],[8,"auto","_SelOss_Grid",1.5],[8,"auto","_SelOss_Grid","1"],
             [8,"auto","_SelOss_Grid",NaN],[8,"auto","bad",0],[6,"bad","_SelOss_Grid",1]]){
            let failed=false;try{SetOscSelector(q,tip,mode,g,row);}catch{failed=true;}
            if(!failed||JSON.stringify(q)!==unchanged)throw Error("invalid select "+g+" "+row);
        }
        q=SetOscSelector(q,6,"auto","_SelOss_Grid",35);
        if(ViewOscSelectors(q,6).nOscSelected!==35||ViewOscSelectors(q,8).nOscSelected!==35||
           !ViewOscSelectors(q,8).arrWarnings.some(s=>s.includes("35")))throw Error("no clamping on profile switch");
        q=SetOscSelector(q,8,"auto","_SelOss_Grid",0);
        if(!ViewOscSelectors(q,8).bRoadVisible||ViewOscSelectors(q,8).nRoadSelected!==3)throw Error("restore road");
        const out=decodeIni(encodeIni(SaveOscIniSettings(ini,q))),r=LoadOscIniSettings(out);
        if(out.ReadInteger("Sel_OSC","Sel_OSC_1")!==0||out.ReadInteger("Sel_OSC","Sel_RoadVAR")!==3||
           out.ReadString("Selector_Oss","Примечание")!=="Синтетические названия"||
           out.ReadString("Selector_Oss_Old","35")!=="Последний старый сценарий"||
           out.ReadString("RoadTest_VAR","2")!=="Набор R2"||out.ReadString("Проверка","Пример")!=="Сохранить"||
           JSON.stringify(r.objSelectorCatalogs)!==JSON.stringify(p.objSelectorCatalogs)||ini.exportText()!==before||
           q.arrAddressValues.some((v,i)=>i!==ix&&i!==ir&&v!==p.arrAddressValues[i]))
            throw Error("save original catalog and independent metadata");
        const invalid=LoadOscIniSettings(parseIni("[Selector_Oss]\\nN=4\\n0=x\\n[Sel_OSC]\\nSel_OSC_1=bad"));
        if(!invalid.arrWarnings.includes("Sel_OSC.Sel_OSC_1"))throw Error("invalid imported selector");
        const repaired=SetOscSelector(invalid,8,"auto","_SelOss_Grid",2);
        if(repaired.arrWarnings.includes("Sel_OSC.Sel_OSC_1")||repaired.arrAddressValues[ix]!==2)
            throw Error("local repair selects unnamed row as Delphi");
        let failed=false;try{SetOscSelector(LoadOscIniSettings(parseIni("")),8,"auto","_SelOss_Grid",0);}catch{failed=true;}
        if(!failed)throw Error("missing catalog selectable");
        const col=SetOscChannelColor(q,0,"#123456");
        if(col.objSelectorCatalogs!==q.objSelectorCatalogs||col.arrAddressValues!==q.arrAddressValues)throw Error("color edit lost selector");
    })()`,c);
    console.log("5.6.0 atomic selection, independent masks/colors, road retention, invalid index rejection and exact CP1251 catalog round trip passed");

    const ui=fs.readFileSync(path.join(__dirname,"..","UI.js"),"utf8");
    const slice=(a,b)=>ui.slice(ui.indexOf(a),ui.indexOf(b,ui.indexOf(a)));
    const block=slice("    function renderOscSelectorGrid(","    function openPage(")+
        slice("        fnRefreshOscIniAddresses=()=>{","        fnRefreshRoadReview=()=>{")+
        slice("        // Delphi uses Tip_Block<8 for the old selector.","        // Local equivalent of Delphi ColorDialog1.Execute")+
        slice('        $("saveIni").onclick','        // Separate passive memory viewer');
    assert.match(ui,/if \(n.name==="OscPage"\) fnRefreshOscSelectors\(\)/);
    assert.match(ui,/if\(pageOverlays.get\("OscPage"\)\?\.open\)fnRefreshOscSelectors\(\)/);
    assert.match(ui,/setOscHardwareControls=new Set\(\["Button3","rg3"\]\)/);
    vm.runInContext(`(()=>{
        const vals=new Map(),els=new Map(),pageOverlays=new Map(),states=new Map();
        const doc={createElement(tag){
            const e={tagName:tag.toUpperCase(),children:[],dataset:{},style:{},attrs:{},textContent:"",value:"",
              hidden:false,disabled:false,readOnly:false,selectedIndex:0,ownerDocument:doc,offsetTop:0,
              append(...a){for(const x of a){x.parentElement=this;x.offsetTop=this.children.length*16;this.children.push(x);}},
              replaceChildren(...a){this.children.forEach(x=>x.parentElement=null);this.children=[];this.append(...a);},
              setAttribute(k,v){this.attrs[k]=v;},focus(){this.focused=true;},click(){this.onclick?.();}};
            return e;
        }};
        function $(id){if(!vals.has(id))vals.set(id,doc.createElement("div"));return vals.get(id);}
        function field(n){if(!els.has(n)){let e=doc.createElement("div");e.dataset.component=n;els.set(n,e);}return els.get(n);}
        const page={open:true,querySelector(s){const m=s.match(/data-component="([^"]+)"/);return field(m?m[1]:s);}};
        const objComponentState={properties(f,n){if(!states.has(n))states.set(n,{});return states.get(n);}};
        let objIni=decodeIni(Uint8Array.from(arrFixture)),objOscIniSettings=LoadOscIniSettings(objIni);
        let arrSensOscSelected=objOscIniSettings.arrSensEnabled.slice(),objPolygonIni=LoadABSIniFile(objIni),objCarIni=null,FileCarName="";
        const setHiddenSeries=new Set(objPolygonIni.arrHiddenSeries),arrSenOscChecks=[27,28,29,30,46,47];
        const objOscPlayback=new OscPlayback(()=>0),objRoadReview=new RoadReview();
        const Form1={objData:{Tip_Block:8},objOscPlayback,objRoadReview,Osc_Deffinition:a=>objOscPlayback.Osc_Deffinition(a)};
        const frames=decodeRoad(Uint8Array.from(arrRoadFixture),24);
        objOscPlayback.Load(frames,24);objRoadReview.Load(frames,24);objOscPlayback.Start();
        let fnRefreshOscIniAddresses,fnRefreshOscSelectors,fnSelectOscProfile,nOsc=0,nRoad=0,nSens=0,output=null;
        const fnRefreshOscRAMAccess=()=>{},fnCloseOscRAMPicker=()=>false;
        const fnRefreshOsc=()=>nOsc++,fnRefreshRoadReview=()=>nRoad++,fnRefreshSensOsc=()=>nSens++;
        function status(s){}function downloadBinary(n,b){output=decodeIni(b);}
        $("modelSpeed").value="36";
        ${block}
        applyOscIniSettings(objOscIniSettings); // overlay not mounted yet
        pageOverlays.set("OscPage",page);
        fnRefreshOscIniAddresses();fnRefreshOscSelectors();
        const o=field("_SelOss_Grid"),r=field("_SelRoad_Grid"),info=field("[data-osc-selector-info]");
        if(o.children.length!==6||r.children.length!==4||o.children[0].attrs["aria-pressed"]!=="true"||
           r.children[2].attrs["aria-pressed"]!=="true"||field("GroupBox1107").hidden||field("Edit418").hidden||
           field("Edit100").value!=="0"||!field("Edit100").readOnly||!field("Edit100").disabled||
           field("Edit418").value!=="2"||!info.textContent.includes("Набор R2"))throw Error("actual lazy mount");
        const p=objOscIniSettings,idx=objOscPlayback.nIndex,pos=objOscPlayback.OscPos;
        const oldRow=r.children[3];
        r.children[3].click();
        if(field("Edit418").value!=="3"||r.children[3]!==oldRow||r.children[3].attrs["aria-pressed"]!=="true")
            throw Error("actual road click and no remount");
        o.children[1].click();
        if(field("Edit100").value!=="1"||!field("GroupBox1107").hidden||!field("Edit418").hidden||
           r.children[3].attrs["aria-pressed"]!=="true")throw Error("actual road hide");
        oldRow.click(); // hidden row attempt does not change state
        if(field("Edit418").value!=="3")throw Error("hidden road row");
        o.children[1].onkeydown({key:"Home",preventDefault(){}});
        if(field("Edit100").value!=="0"||!o.children[0].focused||o.children[0].tabIndex!==0||
           field("GroupBox1107").hidden||r.children[3].attrs["aria-pressed"]!=="true")
            throw Error("keyboard and road restore");
        const modernRow=o.children[1];
        Form1.objData={Tip_Block:6};fnRefreshOscSelectors();
        if(o.children.length!==36||!field("GroupBox1107").hidden||!info.textContent.includes("Selector_Oss_Old")||
           !info.textContent.includes("Tip_Block=6"))throw Error("auto legacy");
        const saved=objOscIniSettings;
        modernRow.click();if(objOscIniSettings!==saved)throw Error("detached old profile row");
        o.children[35].click();
        if(field("Edit100").value!=="35"||o.children[35].attrs["aria-pressed"]!=="true")
            throw Error("legacy final index");
        fnSelectOscProfile("modern");
        if(o.children.length!==6||!info.textContent.includes("вне списка")||field("Edit100").value!=="35"||
           o.children.some(e=>e.attrs["aria-pressed"]==="true")||Form1.objData.Tip_Block!==6)
            throw Error("manual preview does not clamp or change Tip_Block");
        const frem=o.children[0];o.children[0].click();
        if(field("GroupBox1107").hidden||field("Edit100").value!=="0"||field("Edit418").value!=="3")
            throw Error("manual modern road");
        fnSelectOscProfile("auto");
        if(o.children.length!==36||!field("GroupBox1107").hidden)throw Error("return to auto");
        Form1.objData={};fnRefreshOscSelectors();
        if(o.children.length!==6||!info.textContent.includes("Tip_Block неизвестен")||field("GroupBox1107").hidden)
            throw Error("unknown profile defaults modern");
        if(nOsc!==1||nRoad!==1||nSens!==1||!objOscPlayback.bRunning||objOscPlayback.nIndex!==idx||
           objOscPlayback.OscPos!==pos||objOscPlayback.arrFrames!==frames||objRoadReview.arrFrames!==frames||
           objOscIniSettings.arrColors!==p.arrColors||objOscIniSettings.arrOscEnabled!==p.arrOscEnabled)
            throw Error("selector changed measurements or masks");
        $("saveIni").onclick();
        if(!output||output.ReadString("Sel_OSC","Sel_OSC_1")!=="0"||output.ReadString("Sel_OSC","Sel_RoadVAR")!=="3"||
           output.ReadString("Selector_Oss_Old","35")!=="Последний старый сценарий"||
           output.ReadString("OSC_Color","Color_1")!=="16711680")throw Error("actual save selectors with other settings");
        objIni=parseIni("[Selector_Oss]\\nN=bad\\n1=частичный");
        applyOscIniSettings(LoadOscIniSettings(objIni));
        if(o.children.length!==16||r.children[0].textContent!=="Нет INI"||field("Edit100").value!=="—"||
           field("Edit418").value!=="—"||!info.textContent.includes("неверное значение"))throw Error("replace INI no stale names");
        const stable=objOscIniSettings;frem.click();
        EventRegistry.dispatch("Form1","_SelOss_GridSelectCell",{}, {nRow:1});
        if(objOscIniSettings!==stable)throw Error("stale grid or foreign sender");
        page.open=false;o.children[1].click();if(objOscIniSettings!==stable)throw Error("closed page selection");
    })()`,c);
    console.log("5.6.0 actual selector grid handlers, keyboard, automatic/manual profiles, stale row guards, no playback reset and combined INI save passed");
}

// 5.7.0: local RAM address selection with the original Motorola map grammar.
{
    const c=vm.createContext({TextDecoder,TextEncoder});
    for(const f of ["Ini.js","RoadTest.js","OscIni.js","dump.js","Chart.js","PolygonIni.js","EventRegistry.js","Forms.js"])
        vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),c);
    c.arrFixture=Array.from(fs.readFileSync(path.join(__dirname,"..","examples","osc-selectors-demo.ini")));
    c.arrMapFixture=Array.from(fs.readFileSync(path.join(__dirname,"..","examples","Abs_Regs-demo.inc")));
    c.arrRoadFixture=Array.from(fs.readFileSync(path.join(__dirname,"..","examples","road-demo-24.bin")));
    c.arrATMELFixture=Array.from(fs.readFileSync(path.join(__dirname,"..","examples","BASAT_08-demo.inc")));
    c.arrBadATMELFixture=Array.from(fs.readFileSync(path.join(__dirname,"..","examples","BASAT_08-bad-demo.inc")));
    vm.runInContext(`(()=>{
        const m=LoadMotoRAM(new TextDecoder("windows-1251").decode(Uint8Array.from(arrMapFixture)));
        const a=ViewOscRAMMap(m);
        if(m.RamStart!==0x2000||a.nMatches!==32||a.nPages!==1||a.arrRows[0].strName!=="TestWord_1"||
           a.arrRows[2].strName!=="TestFlag"||a.arrRows[2].nAddress!==8194||a.arrRows[2].strHex!=="2002"||
           a.arrRows.at(-1).strName!=="TestBuffer_29")throw Error("actual original INC map");
        for(const s of ["TestFLAG","$2002","0x2002","8194"]){
            const v=ViewOscRAMMap(m,s);
            if(v.nMatches!==1||v.arrRows[0].nRow!==2||v.arrRows[0].nAddress!==8194)throw Error("search "+s);
        }
        if(ViewOscRAMMap(null).nMatches!==0||ViewOscRAMMap(m,"not found").nMatches!==0||
           ViewOscRAMMap(m,"",99).nPage!==0)throw Error("empty or out of page");
        const big=LoadMotoRAM("RamStart equ $3000\\norg RamStart\\nVar ds 130T");
        const b=ViewOscRAMMap(big,"",0),d=ViewOscRAMMap(big,"",1),e=ViewOscRAMMap(big,"",99);
        if(b.nPages!==3||b.arrRows.length!==64||d.arrRows[0].nRow!==64||
           e.nPage!==2||e.arrRows.length!==2||e.arrRows[1].nRow!==129||e.arrRows[1].strName!=="Var_130")
            throw Error("bounded pagination preserves source indices");
        const end=LoadMotoRAM("RamStart equ $fffe\\norg RamStart\\nLast ds 2");
        if(ViewOscRAMMap(end).arrRows[1].nAddress!==65535)throw Error("16 bit end");
        const before=JSON.stringify(m);
        ViewOscRAMMap(m,"buffer",1);
        if(JSON.stringify(m)!==before)throw Error("map view mutated source");
    })()`,c);
    console.log("5.7.0 existing LoadMotoRAM fixture, expanded symbols, HEX/DEC/name search, source indices and bounded pages passed");

    vm.runInContext(`(()=>{
        const page=forms.Form1.children.find(x=>x.name==="PageControl1").children.find(x=>x.name==="OscPage");
        const list=[],visit=n=>{if(n.props.OnClick==="EditAdrOssClick")list.push(n);n.children.forEach(visit);};visit(page);
        if(list.length!==24||arrOscAddressEdits.some(n=>!list.some(e=>e.name==="Edit"+n&&e.props.OnKeyPress==="Edit1KeyPress")))
            throw Error("DFM all 24 original address fields");
        const src=decodeIni(Uint8Array.from(arrFixture)),before=src.exportText(),p=LoadOscIniSettings(src);
        const map=LoadMotoRAM(new TextDecoder("windows-1251").decode(Uint8Array.from(arrMapFixture)));
        for(let i=0;i<24;i++){
            const q=SetOscRAMAddress(p,map,"Edit"+arrOscAddressEdits[i],i);
            if(q===p||!Object.isFrozen(q.arrAddressValues)||q.arrAddressValues[i]!==8192+i||
               q.arrAddressValues.some((v,j)=>i!==j&&v!==p.arrAddressValues[j])||
               q.arrColors!==p.arrColors||q.arrRawColors!==p.arrRawColors||q.arrOscEnabled!==p.arrOscEnabled||
               q.arrRoadEnabled!==p.arrRoadEnabled||q.arrSensEnabled!==p.arrSensEnabled||q.objSelectorCatalogs!==p.objSelectorCatalogs)
                throw Error("single channel edit "+i);
            const out=decodeIni(encodeIni(SaveOscIniSettings(src,q)));
            if(out.ReadInteger("OSC_Address","Osc_Adr_"+(i+1))!==8192+i||
               out.ReadInteger("Sel_OSC","Sel_OSC_1")!==0||out.ReadInteger("OSC_Address_AT1","Osc_Adr_5")!==201||
               out.ReadString("Selector_Oss","0")!=="Дорожная запись"||out.ReadString("Проверка","Пример")!=="Сохранить"||
               src.exportText()!==before)throw Error("round trip "+i);
        }
        for(const [m,edit,n] of [[map,"Edit18",0],[map,"Edit100",0],[map,"Edit999",0],[map,"Edit1",-1],
             [map,"Edit1",32],[map,"Edit1",0.5],[map,"Edit1","0"],[null,"Edit1",0],
             [{RamStart:65536,arrRows:[{nAddress:65536}]},"Edit1",0],
             [{RamStart:8192,arrRows:[{nAddress:8193}]},"Edit1",0]]){
            let rejected=false;try{SetOscRAMAddress(p,m,edit,n);}catch{rejected=true;}
            if(!rejected||src.exportText()!==before)throw Error("invalid address selection "+edit);
        }
        const bad=LoadOscIniSettings(parseIni("[OSC_Address]\\nOsc_Adr_1=bad\\nOsc_Adr_10=bad"));
        const q=SetOscRAMAddress(bad,map,"Edit1",1);
        if(q.arrWarnings.includes("OSC_Address.Osc_Adr_1")||!q.arrWarnings.includes("OSC_Address.Osc_Adr_10"))
            throw Error("exact warning repair");
    })()`,c);
    console.log("5.7.0 all 24 Delphi address fields, isolated OSC_Address edits, 16-bit validation, unrelated settings and CP1251 round trip passed");

    const ui=fs.readFileSync(path.join(__dirname,"..","UI.js"),"utf8");
    const slice=(a,b)=>ui.slice(ui.indexOf(a),ui.indexOf(b,ui.indexOf(a)));
    const block=slice("    function renderOscSelectorGrid(","    function openPage(")+
        slice("        fnRefreshOscIniAddresses=()=>{","        fnRefreshRoadReview=()=>{")+
        slice("        // Local RAM map chooser.","        // Local equivalent of Delphi ColorDialog1.Execute")+
        slice('        $("saveIni").onclick','        // Separate passive memory viewer')+
        slice("        // Local ATMEL and S19 review:","        // Local diagnostic report — PrepRep.");
    c.wire=slice('        if(strForm==="Form1"&&t==="TEdit"&&p.OnClick==="EditAdrOssClick"','        for (const [strDom, strVcl]');
    assert.match(ui,/setOscHardwareControls=new Set\(\["Button3","rg3"\]\)/);
    assert.match(ui,/componentProperties\(elATMEL\).Enabled=false;elATMEL.hidden=true/);
    assert.match(ui,/componentProperties\(elUpdate\).Enabled=false/);
    assert.match(ui,/if\(fnCloseOscRAMPicker\(\)\)objEvent.preventDefault\(\)/);
    vm.runInContext(`(async()=>{
        const vals=new Map(),pageOverlays=new Map(),states=new Map();
        const doc={createElement(tag){
            const e={tagName:tag.toUpperCase(),children:[],dataset:{},style:{},attrs:{},textContent:"",value:"",
              hidden:false,disabled:false,readOnly:false,selectedIndex:0,ownerDocument:doc,offsetTop:0,files:[],
              listeners:new Map(),classList:{add(){}},
              addEventListener(k,fn){this.listeners.set(k,fn);},
              append(...a){for(const x of a){x.parentElement=this;x.offsetTop=this.children.length*18;this.children.push(x);}},
              replaceChildren(...a){this.children.forEach(x=>x.parentElement=null);this.children=[];this.append(...a);},
              setAttribute(k,v){this.attrs[k]=v;},focus(){this.focused=true;},click(){this.onclick?.();this.listeners.get("click")?.({target:this});},
              querySelector(s){
                const match=x=>{
                    if(s==="button")return x.tagName==="BUTTON";
                    if(s==='button[aria-pressed="true"]')return x.tagName==="BUTTON"&&x.attrs["aria-pressed"]==="true";
                    const m=s.match(/^\\[data-([a-z-]+)(?:="([^"]*)")?\\]$/);
                    if(!m)return false;
                    const k=m[1].replace(/-([a-z])/g,(_,a)=>a.toUpperCase());
                    return m[2]===undefined?x.dataset[k]!==undefined:x.dataset[k]===m[2];
                };
                for(const x of this.children){if(match(x))return x;const r=x.querySelector(s);if(r)return r;}
                return null;
              }};
            return e;
        }};
        const $=id=>{if(!vals.has(id))vals.set(id,doc.createElement("div"));return vals.get(id);};
        const objComponentState={properties(f,n){if(!states.has(n))states.set(n,{});return states.get(n);}};
        const componentProperties=e=>({set Enabled(v){e.inert=!v;e.disabled=!v;}});
        let objIni=decodeIni(Uint8Array.from(arrFixture)),objOscIniSettings=LoadOscIniSettings(objIni);
        let arrSensOscSelected=objOscIniSettings.arrSensEnabled.slice(),objPolygonIni=LoadABSIniFile(objIni),objCarIni=null,FileCarName="";
        const setHiddenSeries=new Set(objPolygonIni.arrHiddenSeries),arrSenOscChecks=[27,28,29,30,46,47];
        const objOscPlayback=new OscPlayback(()=>0),objRoadReview=new RoadReview();
        const Form1={objData:{Tip_Block:8},objOscPlayback,objRoadReview,Osc_Deffinition:a=>objOscPlayback.Osc_Deffinition(a)};
        const frames=decodeRoad(Uint8Array.from(arrRoadFixture),24);
        objOscPlayback.Load(frames,24);objRoadReview.Load(frames,24);objOscPlayback.Start();
        objRoadReview.RoadTestBoxMouseDown(1,100);objRoadReview.RoadTestBoxMouseMove(3,90);
        const page=doc.createElement("dialog");page.open=true;
        const field=(n,parent=page,tag="div")=>{const e=doc.createElement(tag);e.dataset.component=n;parent.append(e);return e;};
        const panel=field("Panel8");panel.hidden=true;
        const group=field("GroupBox4",panel),inner=field("GroupBox14",group),grid=field("MotoGridOss",inner);
        const atmel=field("GroupBox17",panel),update=field("Button3",panel,"button");
        field("Edit18",atmel,"input");field("Edit19",atmel,"input");
        const atmelInner=field("GroupBox18",atmel),atmelGrid=field("RAM_adr",atmelInner);
        const openATMEL=doc.createElement("button");openATMEL.dataset.oscAtmelOpen="";page.append(openATMEL);
        field("GroupBox1107");field("_SelOss_Grid");field("_SelRoad_Grid");
        for(const [n] of arrOscIniAddresses)if(!page.querySelector('[data-component="'+n+'"]'))field(n,page,"input");
        for(const k of ["oscSelectorProfile","oscSelectorInfo"]){const e=doc.createElement("span");e.dataset[k]="";page.append(e);}
        let fnRefreshOscIniAddresses,fnRefreshOscSelectors,fnSelectOscProfile,fnRefreshOscRAMAccess,fnCloseOscRAMPicker,
            fnLoadOscRAMFile,fnFilterOscRAM,fnPageOscRAM,fnOpenOscATMELPicker,fnRefreshOscATMELPicker,
            fnFilterOscATMEL,fnPageOscATMEL,nOsc=0,nRoad=0,nSens=0,output;
        const fnRefreshOsc=()=>nOsc++,fnRefreshRoadReview=()=>nRoad++,fnRefreshSensOsc=()=>nSens++;
        let objATMELFile=null,strATMELState="Выберите INC",objROMFile=null,strROMState="Выберите S19",
            strProgramStart="",nProgramStart,strROMInputError="",fnROMView,fnROMStart,fnLoadROMFile,fnClearROMFile,
            fnLoadATMELFile,fnSaveATMELFile,fnClearATMELFile,latestATMEL=null,savedBytes;
        function renderATMELReview(){latestATMEL=objATMELFile;}function renderConstReview(){}
        function status(s){}function downloadBinary(n,b){output=decodeIni(b);savedBytes=b;}
        $("modelSpeed").value="36";
        ${block}
        mountOscRAMTools(panel);
        pageOverlays.set("OscPage",page);
        const get=n=>page.querySelector('[data-component="'+n+'"]'),ram=s=>panel.querySelector("[data-osc-ram-"+s+"]");
        for(const no of arrOscAddressEdits){
            const e=get("Edit"+no),n={name:"Edit"+no},t="TEdit",strForm="Form1",
                p={OnClick:"EditAdrOssClick",OnKeyPress:"Edit1KeyPress"},ownsEvent=evt=>evt.target===e;
            Function("e","n","t","strForm","p","ownsEvent",wire)(e,n,t,strForm,p,ownsEvent);
        }
        openATMEL.onclick=()=>fnOpenOscATMELPicker();
        for(const strEdit of ["Edit18","Edit19"]){
            const e=get(strEdit),n={name:strEdit},t="TEdit",strForm="Form1",
                p={OnClick:"Edit14Click"},ownsEvent=evt=>evt.target===e;
            Function("e","n","t","strForm","p","ownsEvent",wire)(e,n,t,strForm,p,ownsEvent);
        }
        const original=objOscIniSettings;applyOscIniSettings(original);
        const one=get("Edit1"),two=get("Edit2"),thirteen=get("Edit14");
        one.click();
        if(!panel.hidden||!one.disabled||!atmel.hidden||!atmel.inert||!update.disabled)
            throw Error("modern profile and hardware gate");
        fnSelectOscProfile("legacy");
        if(one.disabled||!one.readOnly||two.disabled||!thirteen.readOnly||!get("Edit18").disabled||
           !get("Edit100").disabled||!get("Edit427").disabled)throw Error("only 24 local fields interactive");
        const idx=objOscPlayback.nIndex,pos=objOscPlayback.OscPos,anchor=objRoadReview.objAnchor,cursor=objRoadReview.objCursor;
        one.click();
        if(panel.hidden||!ram("target").textContent.includes("Edit1 (Ch1)")||!ram("file").focused)
            throw Error("actual EditAdrOssClick opens panel");
        const file={name:"Abs_Regs-demo.inc",size:arrMapFixture.length,arrayBuffer:async()=>Uint8Array.from(arrMapFixture).buffer};
        ram("file").files=[file];await ram("file").onchange();
        if(grid.children.length!==32||!ram("state").textContent.includes("32 адресов")||one.value!=="101"||
            objOscIniSettings!==original)throw Error("load does not assign");
        ram("filter").value="TestFlag";ram("filter").oninput();
        if(grid.children.length!==1||grid.children[0].dataset.ramRow!=="2"||
           !grid.children[0].title.includes("HEX $2002 · DEC 8194"))throw Error("actual searchable map");
        const stale=grid.children[0];stale.click();
        if(one.value!=="8194"||grid.children[0]!==stale||stale.attrs["aria-pressed"]!=="true"||
           !ram("target").textContent.includes("TestFlag")||panel.hidden)throw Error("actual MotoGridOssClick");
        thirteen.listeners.get("keydown")({target:thirteen,key:"Enter",preventDefault(){}});
        if(!ram("target").textContent.includes("Edit14 (Ch13)")||grid.children.length!==32)throw Error("actual Edit1KeyPress");
        ram("filter").value="$2001";ram("filter").oninput();
        grid.children[0].onkeydown({key:"Enter",preventDefault(){}});
        if(thirteen.value!=="8193"||!panel.hidden||!thirteen.focused)throw Error("actual MotoGridOssKeyPress");
        stale.click();if(one.value!=="8194"||thirteen.value!=="8193")throw Error("stale row changed target");
        two.click();
        const bigText="RamStart equ $3000\\norg RamStart\\nVar ds 130T";
        const big={name:"big.inc",size:bigText.length,arrayBuffer:async()=>new TextEncoder().encode(bigText).buffer};
        await fnLoadOscRAMFile(big);
        if(grid.children.length!==64||ram("next").disabled||!ram("prev").disabled)throw Error("page 1");
        ram("next").click();if(grid.children[0].dataset.ramRow!=="64")throw Error("page 2");
        ram("next").click();if(grid.children.length!==2||!ram("next").disabled)throw Error("page 3");
        grid.children[1].click();
        if(two.value!=="12417"||!ram("target").textContent.includes("Var_130"))throw Error("original row from page 3");
        const selected=objOscIniSettings,oldButton=grid.children[1];
        let releaseFirst;
        const pending=fnLoadOscRAMFile({name:"late.inc",size:1,arrayBuffer:()=>new Promise(r=>releaseFirst=r)});
        if(objOscRAMMap!==null||grid.children[0].textContent!=="Загрузите карту RAM")throw Error("old map not cleared");
        oldButton.click();if(objOscIniSettings!==selected)throw Error("stale map selected");
        await fnLoadOscRAMFile(file);releaseFirst(new TextEncoder().encode(bigText).buffer);await pending;
        if(objOscRAMMap.arrRows.length!==32||!ram("state").textContent.includes("Abs_Regs-demo.inc"))throw Error("late file wins");
        const malformed="RamStart equ $FFFF\\norg RamStart\\nX ds 2";
        await fnLoadOscRAMFile({name:"bad.inc",size:malformed.length,arrayBuffer:async()=>new TextEncoder().encode(malformed).buffer});
        if(objOscRAMMap!==null||!ram("state").textContent.includes("Ошибка карты")||objOscIniSettings!==selected)
            throw Error("malformed map preserved stale rows or changed settings");
        await fnLoadOscRAMFile({name:"huge.inc",size:4*1024*1024+1,arrayBuffer:()=>{throw Error("should not read");}});
        if(!ram("state").textContent.includes("4 МиБ"))throw Error("file size guard");
        ram("clear").click();
        if(objOscRAMMap!==null||!ram("filter").disabled||ram("state").textContent!=="Выберите локальную карту RAM")
            throw Error("clear map");
        await fnLoadOscRAMFile(file);
        const foreign=grid.children[0];
        fnSelectOscProfile("modern");
        if(!panel.hidden||!one.disabled||objOscIniSettings!==selected)throw Error("profile closes picker without resetting selection");
        foreign.click();one.click();if(!panel.hidden||objOscIniSettings!==selected)throw Error("modern stale choice");
        fnSelectOscProfile("legacy");one.click();if(panel.hidden||objOscRAMMap.arrRows.length!==32)throw Error("independent map retained");
        fnCloseOscRAMPicker();
        if(!one.focused||!panel.hidden||nOsc!==1||nRoad!==1||nSens!==1||!objOscPlayback.bRunning||
           objOscPlayback.nIndex!==idx||objOscPlayback.OscPos!==pos||objOscPlayback.arrFrames!==frames||
           objRoadReview.objAnchor!==anchor||objRoadReview.objCursor!==cursor||objOscIniSettings.arrColors!==original.arrColors||
           objOscIniSettings.arrOscEnabled!==original.arrOscEnabled)
            throw Error("address editing changed playback or masks");
        $("saveIni").onclick();
        if(output.ReadInteger("OSC_Address","Osc_Adr_1")!==8194||output.ReadInteger("OSC_Address","Osc_Adr_2")!==12417||
           output.ReadInteger("OSC_Address","Osc_Adr_13")!==8193||output.ReadInteger("OSC_Address_AT1","Osc_Adr_5")!==201||
           output.ReadString("Selector_Oss","0")!=="Дорожная запись")throw Error("actual combined INI export");
        one.click();objIni=parseIni("");applyOscIniSettings(LoadOscIniSettings(objIni));
        if(!panel.hidden||one.value!=="—"||objOscRAMMap.arrRows.length!==32||
           objOscIniSettings.arrAddressValues[0]!==null)throw Error("INI replacement closes picker, not map");
        page.open=false;fnCloseOscRAMPicker(false);one.click();if(!panel.hidden)throw Error("closed page");

        // 5.8.0 uses the same actual Panel8 and the pre-existing ATMEL loader.
        page.open=true;objIni=decodeIni(Uint8Array.from(arrFixture));applyOscIniSettings(LoadOscIniSettings(objIni));
        fnSelectOscProfile("modern");openATMEL.click();
        if(!openATMEL.disabled||!panel.hidden)throw Error("modern blocks local ATMEL");
        fnSelectOscProfile("legacy");openATMEL.click();
        const ar=s=>panel.querySelector("[data-osc-atmel-"+s+"]"),a18=get("Edit18"),a19=get("Edit19");
        if(panel.hidden||atmel.hidden||atmel.inert||!group.hidden||!ram("tools").hidden||ar("tools").hidden||
           !update.disabled||a18.disabled||a19.disabled||!a18.readOnly||!a18.focused||
           !ar("target").textContent.includes("Сначала выберите"))throw Error("ATMEL local mode / hardware guard");
        const pAT=objOscIniSettings,motoMap=objOscRAMMap,
            nOscAT=nOsc,nRoadAT=nRoad,nSensAT=nSens,cursorAT=objRoadReview.objCursor,idxAT=objOscPlayback.nIndex;
        const inc={name:"BASAT_08-demo.inc",size:arrATMELFixture.length,arrayBuffer:async()=>Uint8Array.from(arrATMELFixture).buffer};
        ar("file").files=[inc];await ar("file").onchange();
        if(atmelGrid.children.length!==3||atmelGrid.children.some(r=>!r.disabled)||
           !ar("state").textContent.includes("3 адресов")||latestATMEL!==objATMELFile||
           objOscIniSettings!==pAT||objOscRAMMap!==motoMap)throw Error("shared INC and explicit target");
        atmelGrid.children[0].click();if(objOscIniSettings!==pAT)throw Error("row without target");
        a18.click();
        if(!ar("target").textContent.includes("Edit18: 201")||a18.dataset.oscAtmelSelected!=="true"||
           atmelGrid.children.some(r=>r.disabled))throw Error("original Edit14Click");
        ar("filter").value="$00FF";ar("filter").oninput();
        if(atmelGrid.children.length!==1||!atmelGrid.children[0].title.includes("TEST_RAM_B · HEX $00FF · DEC 255"))
            throw Error("noncontiguous ATMEL address search");
        const oldAT=atmelGrid.children[0];oldAT.click();
        if(a18.value!=="255"||a19.value!=="202"||oldAT.attrs["aria-pressed"]!=="true"||panel.hidden)
            throw Error("original Select only Edit18");
        a19.listeners.get("keydown")({target:a19,key:"Enter",preventDefault(){}});
        if(a19.dataset.oscAtmelSelected!=="true"||atmelGrid.children.length!==3)throw Error("Edit19 keyboard target");
        ar("filter").value="TEST_RAM_C";ar("filter").oninput();
        atmelGrid.children[0].onkeydown({key:"Enter",preventDefault(){}});
        if(a18.value!=="255"||a19.value!=="32"||objOscIniSettings.arrAddressValues[0]!==pAT.arrAddressValues[0]||
           objOscRAMMap!==motoMap)throw Error("bare HEX selects 32, Motorola unchanged");
        const qAT=objOscIniSettings;
        oldAT.click();
        EventRegistry.dispatch("Form1","Select",grid,{nRow:0,objMap:objOscATMELMap});
        if(objOscIniSettings!==qAT)throw Error("wrong map or old row");
        one.click();
        if(!atmel.hidden||!atmel.inert||group.hidden||!a18.disabled||panel.hidden||
           objOscRAMMap!==motoMap||objOscIniSettings!==qAT)throw Error("switch to Motorola");
        openATMEL.click();
        if(atmelGrid.children.length!==3||!atmelGrid.children.every(r=>r.disabled)||objOscIniSettings!==qAT)
            throw Error("reopen ATMEL target reset");
        a18.click();
        const staleAT=atmelGrid.children[0];let releaseINC;
        const late=fnLoadATMELFile({name:"late.inc",size:1,arrayBuffer:()=>new Promise(r=>releaseINC=r)});
        if(objATMELFile!==null||objOscATMELMap!==null||latestATMEL!==null)throw Error("shared map cleared during load");
        staleAT.click();if(objOscIniSettings!==qAT)throw Error("stale ATMEL during load");
        await fnLoadATMELFile(inc);releaseINC(Uint8Array.from(arrBadATMELFixture).buffer);await late;
        if(objATMELFile?.strFileName!=="BASAT_08-demo.inc"||objOscATMELMap.arrRows.length!==3)throw Error("late INC rejection");
        await fnLoadATMELFile({name:"bad.inc",size:arrBadATMELFixture.length,arrayBuffer:async()=>Uint8Array.from(arrBadATMELFixture).buffer});
        if(objATMELFile||objOscATMELMap||!ar("state").textContent.includes("Ошибка")||objOscIniSettings!==qAT)
            throw Error("invalid INC no stale rows");
        await fnLoadATMELFile(inc);ar("clear").click();
        if(objATMELFile||objOscATMELMap||objOscIniSettings!==qAT||!ar("filter").disabled)throw Error("shared clear keeps settings");
        await fnLoadATMELFile(inc);
        fnSaveATMELFile();if(savedBytes.length!==arrATMELFixture.length||savedBytes.some((v,i)=>v!==arrATMELFixture[i]))
            throw Error("INC original bytes retained");
        fnCloseOscRAMPicker();
        if(!panel.hidden||!openATMEL.focused||!a18.disabled||!a19.disabled||nOsc!==nOscAT||nRoad!==nRoadAT||nSens!==nSensAT||
           objOscPlayback.nIndex!==idxAT||!objOscPlayback.bRunning||objRoadReview.objCursor!==cursorAT||
           objOscIniSettings.arrColors!==pAT.arrColors||objOscIniSettings.arrOscEnabled!==pAT.arrOscEnabled)
            throw Error("close and graph isolation");
        $("saveIni").onclick();
        if(output.ReadInteger("OSC_Address_AT1","Osc_Adr_5")!==255||output.ReadInteger("OSC_Address_AT1","Osc_Adr_6")!==32||
           output.ReadInteger("OSC_Address","Osc_Adr_1")!==101||output.ReadString("Selector_Oss","0")!=="Дорожная запись")
            throw Error("actual combined ATMEL INI export");
        openATMEL.click();a19.click();fnSelectOscProfile("modern");
        if(!panel.hidden||!a19.disabled||!openATMEL.disabled||objOscIniSettings!==qAT)throw Error("profile closes ATMEL");
        fnSelectOscProfile("legacy");openATMEL.click();applyOscIniSettings(LoadOscIniSettings(output));
        if(!panel.hidden||a18.value!=="255"||a19.value!=="32"||objATMELFile.strFileName!=="BASAT_08-demo.inc")
            throw Error("INI reload restores addresses, keeps source");
    })()`,c).then(()=>{
        console.log("5.7.0 actual Panel8, four original handlers, map load/search/page, stale and invalid load guards, profile gate, graph isolation and INI save passed");
        console.log("5.8.0 actual Edit14Click/Select, shared INC loader, explicit target, stale map/late load, Motorola isolation, profile gate, original bytes and combined INI save passed");
    }).catch(e=>{console.error(e);process.exitCode=1;});
}

// 5.8.0: ATMEL RAM addresses from the existing literal EQU parser.
{
    const c=vm.createContext({TextDecoder,TextEncoder});
    for(const f of ["Ini.js","RoadTest.js","OscIni.js","dump.js"])
        vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),c);
    c.arrFixture=Array.from(fs.readFileSync(path.join(__dirname,"..","examples","osc-selectors-demo.ini")));
    c.arrATMELFixture=Array.from(fs.readFileSync(path.join(__dirname,"..","examples","BASAT_08-demo.inc")));
    vm.runInContext(`(()=>{
        const data=LoadATMELInc(new TextDecoder("windows-1251").decode(Uint8Array.from(arrATMELFixture)));
        const map={arrRows:data.arrRAM},v=ViewOscRAMMap(map);
        if(v.nMatches!==3||v.arrRows.map(r=>r.nAddress).join()!=="16,255,32"||
            v.arrRows.map(r=>r.strName).join()!=="TEST_RAM_A,TEST_RAM_B,TEST_RAM_C")
            throw Error("original noncontiguous HEX EQU map");
        for(const [s,index] of [["TEST_RAM_B",1],["$00FF",1],["255",1],["$0020",2]]){
            const q=ViewOscRAMMap(map,s);
            if(q.nMatches!==1||q.arrRows[0].nRow!==index)throw Error("ATMEL search "+s);
        }
        const x=LoadATMELInc("Param EQU 1\\n;ADR EEPROM\\n;BEGIN_RAM\\nA EQU FFFFh\\nB EQU $FFFF\\nC EQU 0000\\n;END_RAM");
        if(ViewOscRAMMap({arrRows:x.arrRAM},"$FFFF").nMatches!==2||x.arrRAM[2].nAddress!==0)
            throw Error("aliases and full word range");
        if(data.arrParams.find(r=>r.strName==="TestExpr").strValue!=="(TestValue + 1)")
            throw Error("parameter expression not evaluated");
    })()`,c);
    console.log("5.8.0 existing ATMEL INC parser, noncontiguous literal HEX, aliases and name/HEX/DEC search passed");
    vm.runInContext(`(()=>{
        const src=decodeIni(Uint8Array.from(arrFixture)),before=src.exportText(),p=LoadOscIniSettings(src);
        const data=LoadATMELInc(new TextDecoder("windows-1251").decode(Uint8Array.from(arrATMELFixture)));
        const i18=arrOscIniAddresses.findIndex(a=>a[0]==="Edit18"),i19=arrOscIniAddresses.findIndex(a=>a[0]==="Edit19");
        const q=SetOscATMELAddress(p,data,"Edit18",1),r=SetOscATMELAddress(q,data,"Edit19",2);
        if(q.arrAddressValues[i18]!==255||q.arrAddressValues[i19]!==202||r.arrAddressValues[i19]!==32||
           p.arrAddressValues[i18]!==201||r.arrAddressValues.some((v,i)=>i!==i18&&i!==i19&&v!==p.arrAddressValues[i])||
           r.arrColors!==p.arrColors||r.arrOscEnabled!==p.arrOscEnabled||r.arrRoadEnabled!==p.arrRoadEnabled||
           r.arrSensEnabled!==p.arrSensEnabled||r.objSelectorCatalogs!==p.objSelectorCatalogs||!Object.isFrozen(r.arrAddressValues))
            throw Error("only local AT1 addresses");
        const out=decodeIni(encodeIni(SaveOscIniSettings(src,r)));
        if(out.ReadInteger("OSC_Address_AT1","Osc_Adr_5")!==255||out.ReadInteger("OSC_Address_AT1","Osc_Adr_6")!==32||
           out.ReadInteger("OSC_Address","Osc_Adr_1")!==101||out.ReadString("Selector_Oss","0")!=="Дорожная запись"||
           out.ReadString("Проверка","Пример")!=="Сохранить"||src.exportText()!==before)
            throw Error("decimal INI round trip");
        for(const [m,n,i] of [[data,"Edit1",0],[data,"Edit100",0],[data,"Edit18",-1],[data,"Edit18",3],
            [data,"Edit18",0.5],[data,"Edit18","0"],[null,"Edit18",0],
            [{arrRAM:[{nAddress:65536}]},"Edit18",0],[{arrRAM:[{nAddress:-1}]},"Edit19",0]]){
            let fail=false;try{SetOscATMELAddress(p,m,n,i);}catch{fail=true;}if(!fail)throw Error("invalid Select");
        }
        const bad=LoadOscIniSettings(parseIni("[OSC_Address_AT1]\\nOsc_Adr_5=bad\\nOsc_Adr_6=bad"));
        const fixed=SetOscATMELAddress(bad,data,"Edit18",0);
        if(fixed.arrWarnings.includes("OSC_Address_AT1.Osc_Adr_5")||!fixed.arrWarnings.includes("OSC_Address_AT1.Osc_Adr_6"))
            throw Error("exact AT1 warning repair");
    })()`,c);
    console.log("5.8.0 immutable selection of Edit18/Edit19 only, address validation and CP1251 INI round trip passed");
}

// 5.9.0: nominal tyre sizes and geometric diameter, independent of form state.
{
    const c=vm.createContext({});
    vm.runInContext(fs.readFileSync(path.join(__dirname,"..","TyreGeometry.js"),"utf8"),c);
    vm.runInContext(`(()=>{
        const expected=["0.75","0.78","0.83","0.94","1.03","1.00","1.06","0.99","1.07"];
        if(!Object.isFrozen(arrTyrePreset)||expected.some((v,i)=>GetTyrePreset(i)!==v))
            throw Error("original rg1Click array");
        for(const i of [-1,9,1.5,"0",NaN,null])if(GetTyrePreset(i)!==null)throw Error("invalid preset "+i);
        for(const [w,h,r,v] of [["315","80","22,5","1.08"],["315","80","22.5","1.08"],
            ["215","75","17.5","0.77"],[" 385 ","55","22,5","0.99"],["275","70","22.5","0.96"]])
            if(CalcTyreDiameter(w,h,r)!==v)throw Error("Delphi formula "+[w,h,r,v]);
        for(const [w,h,r] of [["","80","22.5"],["315","0","22.5"],["-315","80","22.5"],
            ["315.1","80","22.5"],["315","80.5","22.5"],["0x13B","80","22.5"],
            ["315","8e1","22.5"],["315","80","Infinity"],["315","80","22,5.3"],
            ["315","80","0"],["2147483647","2147483647","22.5"],["2147483648","80","22.5"]])
            if(CalcTyreDiameter(w,h,r)!==null)throw Error("invalid size accepted "+[w,h,r]);
        if(ParseTyreNumber("1,08")!==1.08||ParseTyreNumber("1.08")!==1.08||
           ParseTyreNumber("0")!==null||ParseTyreNumber("0x1")!==null||ParseTyreNumber("1e0")!==null)
            throw Error("diameter parsing");
    })()`,c);
    console.log("5.9.0 exact nine Delphi tyre presets, nominal diameter, strict numeric inputs and overflow passed");
}

// Actual original handlers against the real session ComponentState; loading
// a snapshot patches local axle fields but never changes its decoded values.
{
    const c=vm.createContext({TextDecoder});
    for(const f of ["Delphi.js","Forms.js","EventRegistry.js","ComponentBridge.js","TyreGeometry.js"])
        vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),c);
    vm.runInContext(`(()=>{
        const store=new ComponentState(forms),get=n=>store.properties("Form1",n),states=[];
        registerMainLocalEvents((s,n)=>get(n),()=>null,(s,b)=>states.push([s,b]));
        const click=n=>EventRegistry.dispatch("Form1",n,null);
        const initial=Object.freeze({Edit27:Object.freeze({Text:"1.05"}),Edit22:Object.freeze({Text:"1.04"}),
            Edit175:Object.freeze({Text:"1.02"})}),s={Com_Connected_F:false};
        applyDiagnosticConfiguration(initial,s,get);
        click("Edit27Click");
        if(get("Edit27").Text!=="1.05"||!states.at(-1)[1])throw Error("unprepared copy");
        const expected=["0.75","0.78","0.83","0.94","1.03","1.00","1.06","0.99","1.07"];
        for(let i=0;i<expected.length;i++){
            get("rg1").ItemIndex=i;click("rg1Click");
            if(get("Edit343").Text!==expected[i]||get("rg1").ItemIndex!==i||states.at(-1)[1]||
                get("Edit27").Text!=="1.05"||get("Edit22").Text!=="1.04"||get("Edit175").Text!=="1.02")
                throw Error("only local calculated value "+i);
        }
        click("Edit27Click");
        if(get("Edit27").Text!=="1.07"||get("Edit22").Text!=="1.04"||get("Edit175").Text!=="1.02")
            throw Error("front axle isolation");
        get("Edit344").Text="315";get("Edit345").Text="80";get("Edit346").Text="22,5";
        click("TyreDimensionsChange");click("Edit22Click");
        if(get("Edit22").Text!=="1.04"||get("rg1").ItemIndex!==-1)throw Error("stale preset invalidation");
        click("Edit343Click");click("Edit22Click");
        if(get("Edit343").Text!=="1.08"||get("Edit22").Text!=="1.08")throw Error("formula/rear axle");
        get("Edit346").Text="bad";click("TyreDimensionsChange");click("Edit343Click");click("Edit175Click");
        if(get("Edit343").Text!=="1.08"||get("Edit175").Text!=="1.02"||!states.at(-1)[1])
            throw Error("invalid calculate must keep result but block copy");
        get("Edit343").Text="1,11";click("TyreResultChange");get("Edit175").Enabled=false;click("Edit175Click");
        if(get("Edit175").Text!=="1.02")throw Error("disabled axle");
        get("Edit175").Enabled=true;click("Edit175Click");
        if(get("Edit175").Text!=="1.11"||get("Edit27").Text!=="1.07"||get("Edit22").Text!=="1.08"||s.Com_Connected_F||get("Button1").Enabled)
            throw Error("manual local result isolation");
        get("Edit343").Text="0";click("TyreResultChange");click("Edit27Click");
        if(get("Edit27").Text!=="1.07")throw Error("zero copy");
        get("rg1").ItemIndex=2;click("rg1Click");get("Edit343").Text="9.99";click("Edit175Click");
        if(get("Edit175").Text!=="1.11")throw Error("unprepared programmatic replacement");
        applyDiagnosticConfiguration(initial,s,get);
        if(get("Edit27").Text!=="1.05"||get("Edit22").Text!=="1.04"||get("Edit175").Text!=="1.02"||
           initial.Edit27.Text!=="1.05"||initial.Edit22.Text!=="1.04"||initial.Edit175.Text!=="1.02")
            throw Error("snapshot reread restores original local values");
    })()`,c);
    console.log("5.9.0 original rg1Click/Edit343Click and per-axle clicks, stale/invalid guard, manual result and snapshot isolation passed");
}

// Exercise real event binding and local calculator button with the production
// VCL property bridge, in a small deterministic DOM.
{
    const c=vm.createContext({});
    for(const f of ["Delphi.js","Forms.js","EventRegistry.js","ComponentBridge.js","TyreGeometry.js"])
        vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),c);
    const ui=fs.readFileSync(path.join(__dirname,"..","UI.js"),"utf8");
    const block=ui.slice(ui.indexOf("    let strTyreStatus"),ui.indexOf("    const pageOverlays"));
    c.wire=ui.slice(ui.indexOf("        const ownsEvent ="),ui.indexOf("        for (const [strDom, strVcl]"));
    assert.match(ui,/registerMainLocalEvents\([^\n]+updateTyreStatus\);/);
    assert.match(ui,/n\.name==="GroupBox" && n\.children\.some\(c=>c\.name==="GroupBox193"\)\)\s*mountTyreCalculator\(e\)/);
    vm.runInContext(`(()=>{
        const all=[];
        const document={createElement(tag){
            const e={tagName:tag.toUpperCase(),children:[],dataset:{},style:{},attrs:{},value:"",textContent:"",
                disabled:false,inert:false,hidden:false,isConnected:true,listeners:new Map(),ownerDocument:document,
                matches(s){return s.split(",").includes(tag);},
                querySelector(s){if(s===":scope > input")return this.children.find(x=>x.tagName==="INPUT")||null;return null;},
                querySelectorAll(s){return this.children.flatMap(x=>[...(s==="input[type=radio]"&&x.type==="radio"?[x]:[]),...x.querySelectorAll(s)]);},
                closest(s){return this.dataset.component?this:this.parentElement?.closest(s);},
                append(...a){for(const x of a){x.parentElement=this;this.children.push(x);}},
                setAttribute(k,v){this.attrs[k]=v;},hasAttribute(k){return k in this.attrs;},getAttribute(k){return this.attrs[k];},
                addEventListener(k,f){if(!this.listeners.has(k))this.listeners.set(k,[]);this.listeners.get(k).push(f);},
                emit(k,o={}){for(const f of this.listeners.get(k)||[])f({target:this,preventDefault(){},...o});},
                click(){this.onclick?.();this.emit("click");}
            };all.push(e);return e;
        },querySelectorAll(s){return all.filter(e=>e.isConnected&&s==="[data-tyre-status]"&&"tyreStatus" in e.dataset);}};
        const objComponentState=new ComponentState(forms),get=n=>objComponentState.properties("Form1",n);
        const elementMap=new Map(),find=(n,name)=>n.name===name?n:n.children.map(x=>find(x,name)).find(Boolean);
        const mount=n=>{
            const node=find(forms.Form1,n),t=node.type,p=node.props,strForm="Form1";
            const e=document.createElement(t==="TRadioGroup"?"div":"input");e.dataset.component=n;
            if(t==="TRadioGroup"){
                e.dataset.radioGroup="true";
                for(let i=0;i<9;i++){const x=document.createElement("input");x.type="radio";x.checked=false;e.append(x);}
            }else e.value=text(p.Text||"");
            objComponentState.mount(strForm,n,e);
            Function("e","n","t","p","strForm","objComponentState","EventRegistry",wire)(e,node,t,p,strForm,objComponentState,EventRegistry);
            elementMap.set(n,e);return e;
        };
        ${block}
        registerMainLocalEvents((s,n)=>get(n),()=>null,updateTyreStatus);
        let nParam=0;EventRegistry.register("Form1","ParamChange",()=>{nParam++;});
        const group=document.createElement("div");mountTyreCalculator(group);
        const btn=group.children[0],note=group.children[1];
        for(const n of ["Edit343","Edit344","Edit345","Edit346","Edit27","Edit22","Edit175","rg1"])mount(n);
        const el=n=>elementMap.get(n);
        const set=(n,v)=>{el(n).value=v;el(n).emit("input");};
        const pick=i=>{el("rg1").children.forEach((x,j)=>x.checked=j===i);el("rg1").emit("change",{target:el("rg1").children[i]});};
        pick(6);
        if(el("Edit343").value!=="1.06"||!note.textContent.includes("1.06")||note.dataset.tyreError!=="false")throw Error("actual radio change");
        el("Edit27").click();
        if(el("Edit27").value!=="1.06"||!note.textContent.includes("Ось 1"))throw Error("actual axle click");
        set("Edit344","315");set("Edit345","80");set("Edit346","22,5");
        if(note.dataset.tyreError!=="true"||el("rg1").children.some(x=>x.checked))throw Error("actual input invalidates");
        btn.click();
        if(el("Edit343").value!=="1.08"||note.dataset.tyreError!=="false")throw Error("actual button");
        el("Edit22").click();if(el("Edit22").value!=="1.08")throw Error("actual rear");
        set("Edit346","17.5");let prevented=false;
        el("Edit346").emit("keydown",{key:"Enter",preventDefault(){prevented=true;}});
        if(!prevented||el("Edit343").value!=="0.95")throw Error("actual keyboard");
        set("Edit346","wrong");btn.click();el("Edit175").click();
        if(el("Edit175").value==="0.95"||note.dataset.tyreError!=="true")throw Error("actual stale result");
        set("Edit343","1,09");el("Edit175").click();
        if(el("Edit175").value!=="1.09"||nParam!==1)throw Error("actual manual event");
        // Reopen calculator: local result, status, and selected axle persist.
        el("Edit343").isConnected=false;note.isConnected=false;
        mount("Edit343");const group2=document.createElement("div");mountTyreCalculator(group2);
        if(el("Edit343").value!=="1,09"||!group2.children[1].textContent.includes("Ось 3"))throw Error("remount persistence");
    })()`,c);
    console.log("5.9.0 actual radio/input/keyboard/button and per-axle UI handlers, local status and remount passed");
}

// 6.0.0: explain every original SS_Check word without a separate pass/fail rule.
{
    const c=vm.createContext({TextDecoder});
    for(const f of ["Delphi.js","Ini.js","ECUConfig.js"])
        vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),c);
    c.full=JSON.parse(fs.readFileSync(path.join(__dirname,"..","examples","diagnostic-sens-lamp-demo.json"),"utf8")).objSensOsc;
    c.partial=JSON.parse(fs.readFileSync(path.join(__dirname,"..","examples","diagnostic-sens-lamp-partial-demo.json"),"utf8")).objSensOsc;
    c.iniBytes=Array.from(fs.readFileSync(path.join(__dirname,"..","examples","diagnostic-sens-lamp-demo.ini")));
    vm.runInContext(`(()=>{
        const ini=decodeIni(Uint8Array.from(iniBytes)),a=decodeSensOsc(full,6),strBefore=JSON.stringify(a);
        const check=SensOsc_CheckFields(a,8,ini,true),q=check.objSummary;
        if(q.nTotal!==30||q.nPass!==30||q.nFail!==0||q.nUnknown!==0||q.strResult!=="Ok"||check.objFields.Edit425.Text!=="Ok")
            throw Error("six sensor complete");
        const expectedLabels=[71,75,76,77,78,79,80,102,110,111,112,170,183,184,185,186,175,176,177,178,
            215,216,217,218,219,220,221,222,223,224];
        const expectedSensors=[1,2,3,4,1,2,3,4,1,2,3,4,1,2,3,4,1,2,3,4,5,6,5,6,5,6,5,6,5,6];
        const expectedParams=["Амплитуда","Скорость","Напряжение 1","Тест биения","Напряжение 2"];
        const p=[0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,1,1,0,0,2,2,4,4,3,3];
        for(let i=0;i<30;i++){
            const r=check.arrRows[i],n=i+1,f=ini.ReadFloat("PcbSS_Test_Result",String(n),NaN);
            if(r.nIndex!==n||r.nSensor!==expectedSensors[i]||r.strLabel!=="Label"+expectedLabels[i]||
               r.strParam!==expectedParams[p[i]]||r.nRaw!==a.SenOscData[i]||r.nValue!==check.SenOscTest_Data[i]||
               r.nThreshold!==f||r.nResult!==check.SenOscTest_Result[i]||r.nResult!==1||
               r.strRule!==(p[i]===1?"exact":"open")||r.nTolerance!==(p[i]===1?0:p[i]===0?25:20))
               throw Error("source map "+n);
        }
        if(check.arrRows[12].nValue!==2||SenOscValue(13,128,8).toFixed(2)!=="2.28"||
           check.arrRows[0].nLow!==1.96*0.75||check.arrRows[0].nHigh!==1.96*1.25||
           check.arrRows[4].nLow!==10||check.arrRows[4].nHigh!==10)
            throw Error("strict bounds and distinct display formula");
        const four=SensOsc_CheckFields(decodeSensOsc(partial,4),6,ini,true);
        if(four.arrRows.length!==20||four.objSummary.nPass!==2||four.objSummary.nUnknown!==18||
           four.objSummary.strResult!=="Нет данных"||four.arrRows[1].nRaw!==null||four.arrRows[1].nValue!==null||
           !four.arrRows[1].strReason.includes("Нет отсчёта")||four.arrRows.some(r=>r.nSensor>4))
            throw Error("partial not fabricated");
        if(JSON.stringify(a)!==strBefore||SensOsc_CheckFields(undefined,8,ini,true).objSummary.nTotal!==0)
            throw Error("source unchanged or absent");
    })()`,c);
    console.log("6.0.0 30 original mapped SS_Check rows, 20-row partial, exact thresholds, conversion and summary isolation passed");
}

// Missing/invalid/zero data are separate from known failures. Preserve strict
// comparison boundaries and the previous Edit425, including profile 7 and old blocks.
{
    const c=vm.createContext({});
    for(const f of ["Delphi.js","Ini.js","ECUConfig.js"])
        vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),c);
    vm.runInContext(`(()=>{
        const raw=Array(20).fill(null);
        raw[0]=1250;raw[4]=0;raw[5]=5;raw[8]=80;raw[9]=120;raw[10]=100;raw[11]=100;raw[12]=0;
        const a=decodeSensOsc({SenOscData:raw},4);
        const ini=parseIni("[PcbSS_Test_Result]\\n1=19,6\\n5=0\\n6=2\\n9=100\\n10=100\\n12=bad\\n13=1");
        const check=SensOsc_CheckFields(a,3,ini,true),r=check.arrRows,q=check.objSummary;
        if(q.nTotal!==20||q.nPass!==2||q.nFail!==3||q.nUnknown!==15||q.strResult!=="False"||
           r[0].nResult!==0||r[8].nResult!==0||r[9].nResult!==0||r[0].nValue!==r[0].nHigh||
           r[4].nRaw!==0||r[4].nThreshold!==0||r[4].nResult!==1||r[5].nValue!==2||
           r[10].nThreshold!==null||!r[10].strReason.includes("Нет порога INI")||
           r[11].nThreshold!==null||!r[11].strReason.includes("Некорректный порог INI")||
           r[12].strParam!=="Act Test"||r[12].nValue!==null||!r[12].strReason.includes("Нулевой делитель"))
            throw Error("unknown/boundary/old profile");
        const raw7=Array(20).fill(null);raw7[0]=100;raw7[8]=100;raw7[12]=100;
        const seven=SensOsc_CheckFields(decodeSensOsc({SenOscData:raw7}),7,
            parseIni("[PcbSS_Test_Result]\\n1=1.06\\n9=1.31\\n13=1"),true);
        if(seven.objSummary.nPass!==3||seven.arrRows[12].nValue!==1||
           Math.abs(seven.arrRows[8].nValue-1.31)>1e-10||seven.arrRows[0].nValue!==1.06)
            throw Error("profile seven");
        const csv=ExportSensOscCheckCSV(check),lines=csv.slice(1).trimEnd().split("\\r\\n");
        if(csv.charCodeAt(0)!==0xfeff||lines.length!==21||!lines[0].includes('"SenOscData"')||
           !lines[5].includes('"0";"0";"0";"0";"0";"=";"Ok"')||
           !lines[11].includes('"Нет данных";"Нет порога INI"')||
           !lines[12].includes('"Нет данных";"Некорректный порог INI"')||
           !lines[13].includes('"Нет данных";"Нулевой делитель"')||
           ExportSensOscCheckCSV(SensOsc_CheckFields(a,3,ini,false))!==""||
           ExportSensOscCheckCSV(SensOsc_CheckFields(undefined,3,ini,true))!=="")
            throw Error("CSV rows, exact text, zero/missing and disabled export");
    })()`,c);
    console.log("6.0.0 old/7 profile, strict boundary, numeric zero, missing/invalid INI, division by zero and CSV passed");
}

// Production UI detail with deterministic DOM, including updates while open,
// filter-independent CSV and immediate reset on unchecked/no data.
{
    const c=vm.createContext({TextDecoder,TextEncoder});
    for(const f of ["Delphi.js","Ini.js","ECUConfig.js"])
        vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),c);
    c.full=JSON.parse(fs.readFileSync(path.join(__dirname,"..","examples","diagnostic-sens-lamp-demo.json"),"utf8")).objSensOsc;
    c.partial=JSON.parse(fs.readFileSync(path.join(__dirname,"..","examples","diagnostic-sens-lamp-partial-demo.json"),"utf8")).objSensOsc;
    c.iniBytes=Array.from(fs.readFileSync(path.join(__dirname,"..","examples","diagnostic-sens-lamp-demo.ini")));
    const ui=fs.readFileSync(path.join(__dirname,"..","UI.js"),"utf8");
    const block=ui.slice(ui.indexOf("    function mountSensOscCheckDetail("),ui.indexOf("    function openPage("));
    assert.match(ui,/n\.name==="TabSheet6"\)mountSensOscCheckDetail\(e\)/);
    assert.match(ui,/elSensOsc\.fnRefreshSSCheckDetail\?\.\(objCheck,/);
    assert.match(ui,/dialog\.querySelector\('\[data-component="TabSheet6"\]'\)\?\.fnCloseSSCheckDetail\?\.\(\)/);
    vm.runInContext(`(()=>{
        const doc={createElement(tag){
            return {tagName:tag.toUpperCase(),ownerDocument:doc,children:[],dataset:{},attrs:{},textContent:"",
                value:"",hidden:false,disabled:false,open:false,
                append(...a){this.children.push(...a);},replaceChildren(...a){this.children=[...a];},
                setAttribute(k,v){this.attrs[k]=v;},showModal(){this.open=true;},close(){this.open=false;},
                click(){if(!this.disabled)this.onclick?.();}
            };
        }};
        let downloads=[];
        const downloadBinary=(n,b)=>downloads.push([n,new TextDecoder("utf-8",{ignoreBOM:true}).decode(b)]);
        ${block}
        const page=doc.createElement("div");mountSensOscCheckDetail(page);
        const section=page.children[0],[btn,summary,detail]=section.children;
        const [bar,controls,info,note,scroll]=detail.children,filter=controls.children[0].children[0],
            save=controls.children[1],body=scroll.children[0].children[1],close=bar.children[1];
        const ini=decodeIni(Uint8Array.from(iniBytes)),a=decodeSensOsc(full,6),b=decodeSensOsc(partial,4);
        const fullCheck=SensOsc_CheckFields(a,8,ini,true);
        if(!section.hidden||!btn.disabled)throw Error("initial disabled");
        page.fnRefreshSSCheckDetail(SensOsc_CheckFields(a,8,ini,false));
        btn.click();if(detail.open||!section.hidden||!save.disabled)throw Error("unchecked");
        page.fnRefreshSSCheckDetail(fullCheck);btn.click();
        if(section.hidden||btn.disabled||!detail.open||body.children.length!==30||
            !summary.textContent.includes("Ok 30")||!note.textContent.includes("256/слово")||
            body.children[12].children[4].textContent!=="2"||body.children[12].dataset.ssCheckResult!=="pass")
            throw Error("complete details");
        filter.value="fail";filter.onchange();
        if(body.children.length!==1||body.children[0].children[0].colSpan!==8)throw Error("empty filter");
        save.click();
        if(downloads.length!==1||downloads[0][0]!=="ss-check.csv"||
           downloads[0][1]!==ExportSensOscCheckCSV(fullCheck))throw Error("full CSV regardless of filter");
        const bad=decodeIni(Uint8Array.from(iniBytes));bad.WriteString("PcbSS_Test_Result","5","999");
        const failed=SensOsc_CheckFields(a,8,bad,true);
        page.fnRefreshSSCheckDetail(failed);
        if(body.children.length!==1||body.children[0].dataset.ssCheckResult!=="fail"||
           body.children[0].children[0].textContent!=="5"||body.children[0].children[5].textContent!=="999"||
           !info.textContent.includes("False 1")||!summary.textContent.includes("False 1"))
            throw Error("live INI refresh and exact filter");
        page.fnRefreshSSCheckDetail(SensOsc_CheckFields(b,6,ini,true));filter.value="unknown";filter.onchange();
        if(body.children.length!==18||!body.children.every(x=>x.dataset.ssCheckResult==="unknown")||
           !info.textContent.includes("нет данных 18 / 20")||note.textContent.includes("256/слово"))
            throw Error("partial replacement");
        close.click();if(detail.open)throw Error("close");
        save.click();if(downloads.length!==1)throw Error("no export after close");
        btn.click();if(!detail.open||body.children.length!==18)throw Error("reopen");
        page.fnCloseSSCheckDetail();if(detail.open)throw Error("parent closes child");
        btn.click();page.fnRefreshSSCheckDetail(SensOsc_CheckFields(undefined,8,ini,true));
        if(detail.open||!btn.disabled||!save.disabled||body.children.length||info.textContent||!summary.textContent.includes("Нет данных датчиков"))
            throw Error("source closed resets visible, cache and buttons");
        save.click();if(downloads.length!==1)throw Error("stale export");
        page.fnRefreshSSCheckDetail(fullCheck);btn.click();page.fnRefreshSSCheckDetail(SensOsc_CheckFields(a,8,ini,false));
        if(detail.open||!section.hidden||!btn.disabled||body.children.length)throw Error("unchecked reset");
    })()`,c);
    console.log("6.0.0 actual SS_Check detail mounting, filters, full CSV, INI/partial updates, close and stale export reset passed");
}

// 6.1.0: a frame review is pure, order-preserving, and never reassigns the
// snapshot's current SenOscData or its original SS_Check result.
{
    const c=vm.createContext({TextDecoder});
    for(const f of ["Delphi.js","Ini.js","ECUConfig.js"])
        vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),c);
    c.full=JSON.parse(fs.readFileSync(path.join(__dirname,"..","examples","diagnostic-sens-lamp-demo.json"),"utf8")).objSensOsc;
    c.partial=JSON.parse(fs.readFileSync(path.join(__dirname,"..","examples","diagnostic-sens-lamp-partial-demo.json"),"utf8")).objSensOsc;
    c.iniBytes=Array.from(fs.readFileSync(path.join(__dirname,"..","examples","diagnostic-sens-lamp-demo.ini")));
    vm.runInContext(`(()=>{
        const ini=decodeIni(Uint8Array.from(iniBytes)),source=decodeSensOsc(full,6),d={objSensOsc:source,Tip_Block:8,DiagIni:ini},
            before=JSON.stringify(source),review=CreateSensOscCheckReview(d);
        if(!Object.isFrozen(review)||review.nFrames!==37||review.nDropped!==null||review.objSource!==source)
            throw Error("v1 retained sequence");
        const first=SensOscCheckAt(review,0),gap=SensOscCheckAt(review,10),latest=SensOscCheckAt(review,36);
        if(first.objFrameInfo.nRetainedIndex!==1||first.objFrameInfo.nOrdinal!==null||
            first.objFrameInfo.strCapturedAt!==""||first.objFrameInfo.bLatest||first.objCheck.arrRows[0].nRaw!==91||
            gap.objFrameInfo.nRetainedIndex!==11||gap.objCheck.arrRows[0].nRaw!==null||
            gap.objCheck.arrRows[0].nResult!==null||latest.objFrameInfo.nRetainedIndex!==37||
            !latest.objFrameInfo.bLatest||latest.objCheck.arrRows[0].nRaw!==100||
            latest.objCheck.objSummary.nPass!==30)throw Error("exact first, missing and last");
        for(let i=0;i<37;i++){
            const f=i===36?source.SenOscData:source.arrHistory[i],r=SensOscCheckAt(review,i);
            if(JSON.stringify(r.objCheck)!==JSON.stringify(SensOsc_CheckFields({SenOscData:f},8,ini,true))||
                r.objCheck.arrRows.some((x,j)=>x.nRaw!==f[j]))throw Error("same rule and exact frame "+i);
        }
        for(const n of [-1,37,1.5,NaN,"0",null])
            if(SensOscCheckAt(review,n)!==null||SensOscCheckFrameInfo(review,n)!==null)throw Error("invalid index");
        if(JSON.stringify(source)!==before||SensOsc_CheckFields(source,8,ini,true).objSummary.nPass!==30||
            CreateSensOscCheckReview({})!==null)throw Error("snapshot remains latest");
        const csv=ExportSensOscCheckCSV(gap.objCheck,gap.objFrameInfo),lines=csv.slice(1).trimEnd().split("\\r\\n");
        if(lines.length!==31||!lines[0].includes('"№ сохранённого отсчёта"')||
           !lines[1].endsWith(';"11";"37";"";"";"Нет";""')||
           !lines[1].includes('"Нет данных";"Нет отсчёта"'))
            throw Error("history CSV metadata and unknown");
        const p=CreateSensOscCheckReview({objSensOsc:decodeSensOsc(partial,4),Tip_Block:6,DiagIni:ini});
        if(p.nFrames!==1||SensOscCheckAt(p,0).objCheck.arrRows.length!==20||
            !SensOscCheckAt(p,0).objFrameInfo.bLatest||SensOscCheckAt(p,1)!==null)throw Error("partial/single frame");
        const large=decodeSensOsc({SenOscData:Array(20).fill(0),arrHistory:Array.from({length:2048},(_,i)=>Array(20).fill(i))});
        const big=CreateSensOscCheckReview({objSensOsc:large,Tip_Block:6,DiagIni:ini});
        if(big.nFrames!==2049||SensOscCheckAt(big,2047).objCheck.arrRows[0].nRaw!==2047||
            SensOscCheckAt(big,2048).objCheck.arrRows[0].nRaw!==0)
            throw Error("bounded 2049 frames");
    })()`,c);
    console.log("6.1.0 exact 37 historical/last samples, v1 unknown time and words, frame CSV, partial and 2049-frame bounds passed");
}

// Exercise the production v3/v4 decoder, retained timestamps and dropped
// count. SensorRead and its wire plan are not modified by local review.
vm.runInContext(`(()=>{
    const ini=parseIni(strSensLampIni);
    for(const raw of [objFullSensorOsc,objLegacySensorOsc]){
        const original=JSON.stringify(raw),d=loadDiagnosticSnapshot(raw,ini),f=new TForm1();
        f.objData=d;
        const r=f.SensOsc_CheckReview(),expected=raw.SensorHistory.arrFrames.map(x=>x.capturedAt).concat(raw.SensorRead.capturedAt);
        if(r.nFrames!==12||r.nDropped!==0||!Object.isFrozen(d.arrSensorFrameCapturedAt)||
            JSON.stringify(d.arrSensorFrameCapturedAt)!==JSON.stringify(expected))throw Error("decoded source timestamps");
        for(let i=0;i<12;i++){
            const sample=SensOscCheckAt(r,i),meta=sample.objFrameInfo;
            if(meta.strCapturedAt!==expected[i]||meta.nOrdinal!==i+1||meta.nDropped!==0||
                meta.bLatest!==(i===11))throw Error("actual retained timestamp "+raw.version+"/"+i);
        }
        const latest=SensOscCheckAt(r,11).objCheck;
        if(JSON.stringify(latest)!==JSON.stringify(f.SensOsc_Check(true))||JSON.stringify(raw)!==original)
            throw Error("latest original unchanged");
        const single=JSON.parse(original);delete single.SensorHistory;
        const one=loadDiagnosticSnapshot(single,ini),review=CreateSensOscCheckReview(one);
        if(review.nFrames!==1||review.nDropped!==null||SensOscCheckAt(review,0).objFrameInfo.strCapturedAt!==single.SensorRead.capturedAt)
            throw Error("single shot exact time");
    }
    const raw=JSON.parse(JSON.stringify(objFullSensorOsc)),src=raw.SensorHistory.arrFrames[0],t=Date.parse(src.startedAt);
    raw.SensorHistory.arrFrames=Array.from({length:255},(_,i)=>({...src,
        startedAt:new Date(t+i*1000).toISOString(),capturedAt:new Date(t+i*1000+150).toISOString()}));
    raw.SensorHistory.nDropped=23;
    raw.SensorRead.startedAt=new Date(t+255000).toISOString();raw.SensorRead.capturedAt=new Date(t+255150).toISOString();
    const d=loadDiagnosticSnapshot(raw,ini),r=CreateSensOscCheckReview(d);
    const first=SensOscCheckAt(r,0).objFrameInfo,last=SensOscCheckAt(r,255).objFrameInfo;
    if(r.nFrames!==256||r.nDropped!==23||first.nOrdinal!==24||last.nOrdinal!==279||
        first.strCapturedAt!==raw.SensorHistory.arrFrames[0].capturedAt||last.strCapturedAt!==raw.SensorRead.capturedAt)
        throw Error("rolling window exact ordinals, no reconstruction");
    const csv=ExportSensOscCheckCSV(SensOscCheckAt(r,0).objCheck,first);
    if(!csv.split("\\r\\n")[1].endsWith(';"1";"256";"24";"23";"Нет";"'+first.strCapturedAt+'"'))
        throw Error("rolling provenance CSV");
    const edge=CreateSensOscCheckReview({...d,nSensorDropped:Number.MAX_SAFE_INTEGER});
    if(edge.nDropped!==null||SensOscCheckAt(edge,0).objFrameInfo.nOrdinal!==null)throw Error("ordinal overflow guard");
})()`,objBrowserContext);
console.log("6.1.0 production v3/v4 exact per-frame capture times, single-shot, rolling window ordinals and CSV provenance passed");

// Actual detail UI: navigation changes only the selected local comparison;
// the outside aggregate remains the latest and incoming data resets review.
{
    const c=vm.createContext({TextDecoder,TextEncoder});
    for(const f of ["Delphi.js","Ini.js","ECUConfig.js"])
        vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),c);
    c.full=JSON.parse(fs.readFileSync(path.join(__dirname,"..","examples","diagnostic-sens-lamp-demo.json"),"utf8")).objSensOsc;
    c.partial=JSON.parse(fs.readFileSync(path.join(__dirname,"..","examples","diagnostic-sens-lamp-partial-demo.json"),"utf8")).objSensOsc;
    c.iniBytes=Array.from(fs.readFileSync(path.join(__dirname,"..","examples","diagnostic-sens-lamp-demo.ini")));
    const ui=fs.readFileSync(path.join(__dirname,"..","UI.js"),"utf8");
    const block=ui.slice(ui.indexOf("    function mountSensOscCheckDetail("),ui.indexOf("    function openPage("));
    assert.match(ui,/objCheck\.objFields\.Edit425\.Visible\?Form1\.SensOsc_CheckReview\(\):null/);
    vm.runInContext(`(()=>{
        const doc={createElement(tag){
            return {tagName:tag.toUpperCase(),ownerDocument:doc,children:[],dataset:{},attrs:{},textContent:"",
                value:"",hidden:false,disabled:false,open:false,
                append(...a){this.children.push(...a);},replaceChildren(...a){this.children=[...a];},
                setAttribute(k,v){this.attrs[k]=v;},showModal(){this.open=true;},close(){this.open=false;},
                click(){if(!this.disabled)this.onclick?.();}
            };
        }};
        let downloads=[];
        const downloadBinary=(n,b)=>downloads.push([n,new TextDecoder("utf-8",{ignoreBOM:true}).decode(b)]);
        ${block}
        const page=doc.createElement("div");mountSensOscCheckDetail(page);
        const section=page.children[0],[btn,summary,detail]=section.children;
        const [bar,controls,info,note,scroll]=detail.children,filter=controls.children[0].children[0],
            save=controls.children[1],history=controls.children[2],body=scroll.children[0].children[1],close=bar.children[1];
        const [first,prev,slider,next,last,frameStatus]=history.children;
        const ini=decodeIni(Uint8Array.from(iniBytes)),a=decodeSensOsc(full,6),d={objSensOsc:a,Tip_Block:8,DiagIni:ini};
        const publish=(d,b=true)=>page.fnRefreshSSCheckDetail(SensOsc_CheckFields(d.objSensOsc,d.Tip_Block,d.DiagIni,b),
            b?CreateSensOscCheckReview(d):null);
        const review=CreateSensOscCheckReview(d);
        publish(d);btn.click();
        if(history.hidden||slider.max!=="37"||slider.value!=="37"||slider.disabled||
            !next.disabled||!last.disabled||first.disabled||!frameStatus.textContent.includes("37/37 — последний")||
            !frameStatus.textContent.includes("время не указано")||body.children[0].children[3].textContent!=="100"||
            !summary.textContent.includes("Ok 30"))throw Error("latest navigation");
        save.click();
        const latest=SensOscCheckAt(review,36);
        if(downloads[0][0]!=="ss-check.csv"||downloads[0][1]!==ExportSensOscCheckCSV(latest.objCheck,latest.objFrameInfo))
            throw Error("latest metadata export");
        first.click();
        if(slider.value!=="1"||!prev.disabled||!first.disabled||next.disabled||
            body.children[0].children[3].textContent!=="91"||!summary.textContent.includes("Ok 30")||
            info.textContent===summary.textContent||!frameStatus.textContent.includes("1/37 — сохранённый"))
            throw Error("historical frame without main aggregate changes");
        next.click();if(slider.value!=="2")throw Error("next");
        prev.click();if(slider.value!=="1")throw Error("prev");
        slider.value="11";slider.oninput();
        if(body.children[0].children[3].textContent!=="—"||body.children[0].dataset.ssCheckResult!=="unknown")
            throw Error("slider missing raw");
        slider.value="99";slider.oninput();if(slider.value!=="11")throw Error("invalid slider rejected");
        filter.value="unknown";filter.onchange();
        const gap=SensOscCheckAt(review,10);save.click();
        if(downloads[1][0]!=="ss-check-frame-0011.csv"||
           downloads[1][1]!==ExportSensOscCheckCSV(gap.objCheck,gap.objFrameInfo)||
           downloads[1][1].split("\\r\\n").length!==32)
            throw Error("all 30 selected frame rows regardless of filter");
        const ini2=decodeIni(Uint8Array.from(iniBytes));ini2.WriteString("PcbSS_Test_Result","5","999");
        publish({...d,DiagIni:ini2});filter.value="all";filter.onchange();
        if(slider.value!=="11"||body.children[4].children[5].textContent!=="999"||
            !summary.textContent.includes("False 1"))throw Error("same source new INI stays on selected frame");
        close.click();btn.click();if(!detail.open||slider.value!=="11")throw Error("reopen same source");
        publish({...d,objSensOsc:decodeSensOsc(full,6)});
        if(slider.value!=="37"||body.children[0].children[3].textContent!=="100"||
            !frameStatus.textContent.includes("последний"))throw Error("new source while open resets");
        const arrTimes=Array.from({length:37},(_,i)=>new Date(Date.UTC(2000,0,1,0,0,i)).toISOString());
        const timed={...d,bCapturedSensorHistory:true,nSensorDropped:10,arrSensorFrameCapturedAt:arrTimes};
        publish(timed);first.click();
        if(!frameStatus.textContent.includes("№ 11")||!frameStatus.textContent.includes(arrTimes[0]))throw Error("time/ordinal UI");
        save.click();if(downloads[2][0]!=="ss-check-frame-0011.csv"||!downloads[2][1].includes(arrTimes[0]))
            throw Error("actual ordinal filename and timestamp");
        last.click();if(slider.value!=="37"||!frameStatus.textContent.includes(arrTimes[36]))throw Error("last");
        publish({objSensOsc:decodeSensOsc(partial,4),Tip_Block:6,DiagIni:ini});
        if(slider.value!=="1"||slider.max!=="1"||!slider.disabled||!first.disabled||!prev.disabled||
            !next.disabled||!last.disabled||body.children.length!==20||!frameStatus.textContent.includes("1/1"))
            throw Error("partial one frame");
        publish({Tip_Block:6,DiagIni:ini});
        if(detail.open||!history.hidden||!btn.disabled||body.children.length||frameStatus.textContent)throw Error("source reset");
        save.click();if(downloads.length!==3)throw Error("stale export blocked");
        publish(d);btn.click();first.click();publish(d,false);
        if(detail.open||!history.hidden||!section.hidden||!btn.disabled)throw Error("uncheck reset");
        publish(d);btn.click();if(slider.value!=="37")throw Error("reenable latest");
    })()`,c);
    console.log("6.1.0 actual SS_Check history controls, chosen frame export, source/INI/partial reset, latest isolation and stale export guard passed");
}

// 6.2.0 summary: all retained frames, exclusive frame classification, each
// independent word count, exact indices and no fabricated history.
{
    const c=vm.createContext({TextDecoder});
    for(const f of ["Delphi.js","Ini.js","ECUConfig.js"])
        vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),c);
    c.full=JSON.parse(fs.readFileSync(path.join(__dirname,"..","examples","diagnostic-sens-lamp-demo.json"),"utf8")).objSensOsc;
    c.partial=JSON.parse(fs.readFileSync(path.join(__dirname,"..","examples","diagnostic-sens-lamp-partial-demo.json"),"utf8")).objSensOsc;
    c.iniBytes=Array.from(fs.readFileSync(path.join(__dirname,"..","examples","diagnostic-sens-lamp-demo.ini")));
    vm.runInContext(`(()=>{
        const ini=decodeIni(Uint8Array.from(iniBytes)),source=decodeSensOsc(full,6),
            d={objSensOsc:source,Tip_Block:8,DiagIni:ini},before=JSON.stringify(source),iniBefore=ini.exportText(),
            review=CreateSensOscCheckReview(d),x=SummarizeSensOscCheckHistory(review),q=x.objFrames;
        if(x.nFrames!==37||x.nDropped!==null||q.nTotal!==37||q.nPass!==1||q.nFail!==36||q.nUnknown!==0||
            x.arrRows.length!==30||x.objFirstFrame.nRetainedIndex!==1||x.objLastFrame.nRetainedIndex!==37)
            throw Error("full demo frame classes");
        const a=x.arrRows[0],b=x.arrRows[4],last=x.arrRows[7];
        if(a.nPass!==35||a.nFail!==0||a.nUnknown!==2||a.objFirstUnknown.nRetainedIndex!==11||
            a.objFirstFail!==null||b.nPass!==8||b.nFail!==29||b.nUnknown!==0||b.objFirstFail.nRetainedIndex!==1||
            b.objLastFail.nRetainedIndex!==29||last.nFail!==36||last.objLastFail.nRetainedIndex!==36)
            throw Error("word reference counts");
        const expected=x.arrRows.map(()=>[0,0,0]);
        for(let i=0;i<review.nFrames;i++){
            const r=SensOscCheckAt(review,i).objCheck;
            r.arrRows.forEach((row,j)=>expected[j][row.nResult===1?0:row.nResult===0?1:2]++);
        }
        if(x.arrRows.some((row,j)=>row.nPass+row.nFail+row.nUnknown!==37||
            JSON.stringify([row.nPass,row.nFail,row.nUnknown])!==JSON.stringify(expected[j])))
            throw Error("each word denominator/reused check");
        const p=SummarizeSensOscCheckHistory(CreateSensOscCheckReview({objSensOsc:decodeSensOsc(partial,4),Tip_Block:6,DiagIni:ini}));
        if(p.nFrames!==1||p.objFrames.nUnknown!==1||p.arrRows.length!==20||p.arrRows.filter(r=>r.nPass===1).length!==2||
            p.arrRows.filter(r=>r.nUnknown===1).length!==18||p.arrRows.some(r=>r.nFail))throw Error("partial independent unknowns");
        const missing=SummarizeSensOscCheckHistory(CreateSensOscCheckReview({...d,DiagIni:parseIni("")}));
        if(missing.objFrames.nUnknown!==37||missing.arrRows.some(r=>r.nUnknown!==37||r.nThreshold!==null||r.objFirstUnknown.nRetainedIndex!==1))
            throw Error("absent thresholds are all unknown");
        const csv=ExportSensOscCheckHistoryCSV(x),lines=csv.slice(1).trimEnd().split("\\r\\n");
        if(csv.charCodeAt(0)!==65279||lines.length!==31||lines.some(line=>line.split(";").length!==30)||
            !lines[0].includes('"Первое False — время"')||!lines[1].includes(';"35";"0";"2";"37";"";"1";"36";"0";')||
            !lines[1].endsWith(';"11";"";""')||!lines[5].endsWith(';"1";"";"";"29";"";"";"";"";""'))
            throw Error("lossless history summary CSV and blank provenance");
        if(JSON.stringify(source)!==before||ini.exportText()!==iniBefore||ExportSensOscCheckHistoryCSV(null)!=="")
            throw Error("read-only model");
        const malformed={...review,objSource:{...source,arrHistory:[...source.arrHistory]}};
        malformed.objSource.arrHistory[1]=[null];
        if(SummarizeSensOscCheckHistory(malformed)!==null||SummarizeSensOscCheckHistory(null)!==null||
            SummarizeSensOscCheckHistory({...review,nFrames:2049})!==null)throw Error("invalid frame cannot disappear");
        const base=source.SenOscData.slice(),unknown=base.slice(),failed=base.slice();
        unknown[0]=null;failed[0]=null;failed[4]=0;
        const mixed=SummarizeSensOscCheckHistory(CreateSensOscCheckReview({...d,
            objSensOsc:decodeSensOsc({SenOscData:base,arrHistory:[unknown,failed]},6)}));
        if(mixed.objFrames.nFail!==1||mixed.objFrames.nUnknown!==1||mixed.objFrames.nPass!==1||
           mixed.arrRows[0].nUnknown!==2||mixed.arrRows[4].nFail!==1)
            throw Error("known failure precedes unknown across frame, not word");
        const large=decodeSensOsc({SenOscData:Array(20).fill(0),arrHistory:Array.from({length:2048},()=>Array(20).fill(0))},4);
        const big=SummarizeSensOscCheckHistory(CreateSensOscCheckReview({objSensOsc:large,Tip_Block:6,DiagIni:ini}));
        if(big.nFrames!==2049||big.arrRows.some(r=>r.nPass+r.nFail+r.nUnknown!==2049))throw Error("bounded large history");
    })()`,c);
    console.log("6.2.0 complete/partial/missing-threshold and 2049-frame summary counts, failure priority, indices and CSV passed");
}

// 6.2.0 production decoded v3/v4 and a rolled window: references, not
// reconstructed times; the total is the retained frame count.
vm.runInContext(`(()=>{
    const ini=parseIni(strSensLampIni);
    for(const raw of [objFullSensorOsc,objLegacySensorOsc]){
        const before=JSON.stringify(raw),d=loadDiagnosticSnapshot(raw,ini),r=CreateSensOscCheckReview(d),q=SummarizeSensOscCheckHistory(r),
            times=raw.SensorHistory.arrFrames.map(x=>x.capturedAt).concat(raw.SensorRead.capturedAt);
        if(q.nFrames!==12||q.nDropped!==0||q.objFirstFrame.strCapturedAt!==times[0]||
            q.objLastFrame.strCapturedAt!==times[11]||q.objLastFrame.nOrdinal!==12||
            q.objFrames.nPass+q.objFrames.nFail+q.objFrames.nUnknown!==12)throw Error("retained window metadata");
        for(const row of q.arrRows){
            for(const f of [row.objFirstFail,row.objLastFail,row.objFirstUnknown])if(f&&
                (f.nOrdinal!==f.nRetainedIndex||f.strCapturedAt!==times[f.nIndex]))throw Error("exact reference timestamp");
        }
        const csv=ExportSensOscCheckHistoryCSV(q);
        if(!csv.includes(times[0])||!csv.includes(times[11])||JSON.stringify(raw)!==before)throw Error("provenance export/no mutation");
    }
    const raw=JSON.parse(JSON.stringify(objFullSensorOsc)),src=raw.SensorHistory.arrFrames[0],t=Date.parse(src.startedAt);
    raw.SensorHistory.arrFrames=Array.from({length:255},(_,i)=>({...src,
        startedAt:new Date(t+i*1000).toISOString(),capturedAt:new Date(t+i*1000+150).toISOString()}));
    raw.SensorHistory.nDropped=23;
    raw.SensorRead.startedAt=new Date(t+255000).toISOString();raw.SensorRead.capturedAt=new Date(t+255150).toISOString();
    const d=loadDiagnosticSnapshot(raw,ini),q=SummarizeSensOscCheckHistory(CreateSensOscCheckReview(d));
    if(q.nFrames!==256||q.nDropped!==23||q.objFirstFrame.nOrdinal!==24||q.objLastFrame.nOrdinal!==279||
        q.arrRows.some(r=>r.nPass+r.nFail+r.nUnknown!==256))throw Error("dropped not counted as tested");
    for(const row of q.arrRows)for(const f of [row.objFirstFail,row.objLastFail,row.objFirstUnknown])
        if(f&&(f.nOrdinal!==f.nRetainedIndex+23||f.nOrdinal<24||f.nOrdinal>279))throw Error("rolling references");
    const csv=ExportSensOscCheckHistoryCSV(q);
    if(!csv.includes(';"256";"23";')||!csv.includes(';"24";"'+src.capturedAt+'";"279";"'+raw.SensorRead.capturedAt+'"'))
        throw Error("rolling provenance CSV");
})()`,objBrowserContext);
console.log("6.2.0 production v3/v4 retained timestamps and 256-frame window with dropped-count provenance passed");

// 6.2.0 actual UI: explicit summary, jumps, export, recalculation and
// disabled/detached controls after source changes.
{
    const c=vm.createContext({TextDecoder,TextEncoder});
    for(const f of ["Delphi.js","Ini.js","ECUConfig.js"])
        vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),c);
    c.full=JSON.parse(fs.readFileSync(path.join(__dirname,"..","examples","diagnostic-sens-lamp-demo.json"),"utf8")).objSensOsc;
    c.partial=JSON.parse(fs.readFileSync(path.join(__dirname,"..","examples","diagnostic-sens-lamp-partial-demo.json"),"utf8")).objSensOsc;
    c.iniBytes=Array.from(fs.readFileSync(path.join(__dirname,"..","examples","diagnostic-sens-lamp-demo.ini")));
    const ui=fs.readFileSync(path.join(__dirname,"..","UI.js"),"utf8");
    const block=ui.slice(ui.indexOf("    function mountSensOscCheckDetail("),ui.indexOf("    function openPage("));
    vm.runInContext(`(()=>{
        const doc={createElement(tag){return {tagName:tag.toUpperCase(),ownerDocument:doc,children:[],dataset:{},attrs:{},
            textContent:"",value:"",hidden:false,disabled:false,open:false,
            append(...a){this.children.push(...a);},replaceChildren(...a){this.children=[...a];},
            setAttribute(k,v){this.attrs[k]=v;},showModal(){this.open=true;},close(){this.open=false;},
            click(){if(!this.disabled)this.onclick?.();}
        };}};
        let downloads=[],nCalls=0;const orig=SummarizeSensOscCheckHistory;
        SummarizeSensOscCheckHistory=r=>{nCalls++;return orig(r);};
        const downloadBinary=(n,b)=>downloads.push([n,new TextDecoder("utf-8",{ignoreBOM:true}).decode(b)]);
        ${block}
        const page=doc.createElement("div");mountSensOscCheckDetail(page);
        const section=page.children[0],[btn,mainSummary,detail]=section.children;
        const [bar,controls,info,note,scroll,panel]=detail.children,[label,save,history,toggle]=controls.children;
        const filter=label.children[0],[first,prev,slider,next,last]=history.children,
            historyInfo=panel.children[0].children[0],historySave=panel.children[0].children[1],
            tableBody=panel.children[2].children[0].children[1],body=scroll.children[0].children[1];
        const ini=decodeIni(Uint8Array.from(iniBytes)),d={objSensOsc:decodeSensOsc(full,6),Tip_Block:8,DiagIni:ini};
        const publish=(d,b=true)=>page.fnRefreshSSCheckDetail(SensOsc_CheckFields(d.objSensOsc,d.Tip_Block,d.DiagIni,b),
            b?CreateSensOscCheckReview(d):null);
        publish(d);btn.click();
        if(nCalls||!panel.hidden||toggle.disabled)throw Error("summary must be explicit");
        slider.value="15";slider.oninput();toggle.click();
        if(nCalls!==1||panel.hidden||!history.hidden||!scroll.hidden||!save.hidden||historySave.disabled||
            tableBody.children.length!==30||!historyInfo.textContent.includes("Ok 1 · False 36 · нет данных 0")||
            !mainSummary.textContent.includes("Ok 30")||slider.value!=="15")throw Error("summary view and isolation");
        const expected=orig(CreateSensOscCheckReview(d));
        if(tableBody.children[0].children[4].textContent!=="35"||tableBody.children[0].children[6].textContent!=="2"||
            tableBody.children[4].children[5].textContent!=="29")throw Error("summary table counts");
        const firstFail=tableBody.children[4].children[7].children[0],lastFail=tableBody.children[4].children[8].children[0],
            unknown=tableBody.children[0].children[9].children[0];
        if(firstFail.textContent!=="1"||lastFail.textContent!=="29"||unknown.textContent!=="11")throw Error("jump indices");
        save.click();historySave.click();
        if(downloads.length!==1||downloads[0][0]!=="ss-check-history.csv"||
            downloads[0][1]!==ExportSensOscCheckHistoryCSV(expected))throw Error("separate summary export");
        publish(d);if(nCalls!==1||panel.hidden)throw Error("same-source refresh does not rescan history");
        unknown.click();
        if(!panel.hidden||history.hidden||slider.value!=="11"||filter.value!=="unknown"||
            body.children[0].children[3].textContent!=="—")throw Error("unknown jump");
        toggle.click();firstFail.click();
        if(panel.hidden||slider.value!=="11")throw Error("stale detached reference");
        tableBody.children[4].children[7].children[0].click();
        if(!panel.hidden||slider.value!=="1"||filter.value!=="fail")throw Error("first failure jump");
        toggle.click();tableBody.children[4].children[8].children[0].click();
        if(slider.value!=="29"||!panel.hidden||filter.value!=="fail")throw Error("last failure jump");
        toggle.click();const before=nCalls;
        ini.WriteString("PcbSS_Test_Result","5","999");publish(d);
        if(nCalls!==before+1||panel.hidden||tableBody.children[4].children[3].textContent!=="999"||
            tableBody.children[4].children[5].textContent!=="37")throw Error("INI in-place change recalculates");
        toggle.click();if(slider.value!=="29")throw Error("return selected frame");
        toggle.click();const stale=tableBody.children[4].children[7].children[0];
        publish({...d,objSensOsc:decodeSensOsc(full,6)});
        if(!panel.hidden||slider.value!=="37"||!historySave.disabled||tableBody.children.length||toggle.disabled)
            throw Error("new publication closes aggregate");
        stale.click();historySave.click();if(slider.value!=="37"||downloads.length!==1)throw Error("stale summary export/jump");
        publish({objSensOsc:decodeSensOsc(partial,4),Tip_Block:6,DiagIni:ini});toggle.click();
        if(panel.hidden||tableBody.children.length!==20||!historyInfo.textContent.includes("Отсчётов: 1"))throw Error("partial summary");
        publish(d,false);if(detail.open||!panel.hidden||!toggle.disabled||!historySave.disabled||tableBody.children.length)
            throw Error("uncheck full reset");
        historySave.click();if(downloads.length!==1)throw Error("no old export");
    })()`,c);
    console.log("6.2.0 production SS_Check history summary mode, jumps, lazy scan, INI refresh, source reset and CSV passed");
}

// 6.3.0 — original AGS/SAS Dump buttons use the accepted saved CFG records.
// The separate tail begins at 03F8 in the logical 1024-byte sector, not at
// 00C8, and no physical Flash address is inferred from the UI's 7C00 default.
{
    objBrowserContext.objSensorMemoryFull=JSON.parse(fs.readFileSync(path.join(__dirname,"../examples/diagnostic-ags-sas-demo.json"),"utf8"));
    objBrowserContext.objSensorMemoryPartial=JSON.parse(fs.readFileSync(path.join(__dirname,"../examples/diagnostic-sas-partial-demo.json"),"utf8"));
    vm.runInContext(`(()=>{
        const d=objSensorMemoryFull,raw=d.objSensors,before=JSON.stringify(d),ini=parseIni(""),c=BuildSnapshotMemory(d,ini,"ags-sas.json"),
            at=n=>c.arrRegions.find(r=>r.strId===n),a=at("AGS_CFG_Buff"),t=at("AGS_CFG_Tail"),s=at("SAS_CFG_Buff"),
            crc=at("AGS_PGM_CRC"),scrc=at("SAS_PGM_CRC"),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
        if(!snapshotMemoryHasSensorConfig(d,"AGS")||!snapshotMemoryHasSensorConfig(d,"SAS")||
            snapshotMemoryHasSensorConfig(d,"unknown")||snapshotMemorySensorGroup("SAS")!=="SASConfig")
            throw Error("accepted raw configuration gating");
        for(const r of [a,t,s,crc,scrc]){
            if(!r||!eq(r.arrBytes,raw[r.strId])||!Object.isFrozen(r.arrBytes)||!Object.isFrozen(r)||
                r.bDerived||r.strCapturedAt!==null||r.strKind==="address")
                throw Error("exact separate saved bytes: "+r?.strId);
        }
        if(a.strGroup!=="AGSConfig"||t.strGroup!=="AGSConfig"||s.strGroup!=="SASConfig"||
            a.strKind!=="sector"||a.nBase!==0||a.arrBytes.length!==200||t.strKind!=="sector"||
            t.nBase!==1016||t.arrBytes.length!==8||s.nBase!==0||s.arrBytes.length!==1024||
            crc.strKind!=="offset"||crc.nBase!==null||at("SAS_CFG_Tail")||
            snapshotMemoryFind(c,"AGSConfig").length!==3||snapshotMemoryFind(c,"SASConfig").length!==2||
            snapshotMemoryFind(c,"AGSConfig","03F8").map(r=>r.strId).join()!=="AGS_CFG_Tail")
            throw Error("region identity / no gap reconstruction");
        if(snapshotMemoryLocation(a)!=="Смещения сектора 0000–00C7 HEX"||
            snapshotMemoryLocation(t)!=="Смещения сектора 03F8–03FF HEX"||
            snapshotMemoryByteLocation(t,0)!=="03F8"||snapshotMemoryByteLocation(t,7)!=="03FF"||
            snapshotMemoryByteLocation(s,1023)!=="03FF")throw Error("logical, not physical addresses");
        const head=snapshotMemoryPage(a,0),tail=snapshotMemoryPage(t,0),last=snapshotMemoryPage(s,3);
        if(head.nPages!==1||head.arrRows.length!==13||head.arrRows.at(-1).arrCells.slice(8).some(x=>x!==null)||
            tail.nPages!==1||tail.arrRows.length!==1||tail.arrRows[0].strLocation!=="03F0"||
            tail.arrRows[0].arrCells.slice(0,8).some(x=>x!==null)||
            tail.arrRows[0].arrCells[8].strHex!=="2A"||tail.arrRows[0].arrCells[15].strHex!=="EF"||
            last.nPages!==4||last.arrRows[15].arrCells[15].strLocation!=="03FF"||
            last.arrRows[15].arrCells[15].nValue!==68)
            throw Error("aligned tail grid, missing cells and whole sector pages");
        const bin=snapshotMemoryBinary(t);bin[0]=0;
        if(t.arrBytes[0]!==42||snapshotMemoryFileName(t,c)!=="ABS_Diag_Snapshot_v1_AGS_CFG_Tail_sector_03F8.bin"||
            !eq(Array.from(snapshotMemoryBinary(t)),raw.AGS_CFG_Tail)||JSON.stringify(d)!==before)
            throw Error("exact export and immutable source");
        const json=JSON.parse(snapshotMemoryJSON(c));
        if(!eq(json.arrRegions,c.arrRegions)||json.arrRegions.find(r=>r.strId===t.strId).nBase!==1016)
            throw Error("JSON keeps separate offsets");
        const reject=f=>{let caught=false;try{f();}catch(_){caught=true;}if(!caught)throw Error("accepted invalid offset or record");};
        reject(()=>snapshotMemoryByteLocation(t,-1));reject(()=>snapshotMemoryByteLocation(t,8));
        reject(()=>snapshotMemoryPage(t,1));reject(()=>BuildSnapshotMemory({...d,objSensors:{...raw,AGS_CFG_Tail:[0]}},ini));
        reject(()=>BuildSnapshotMemory({...d,objSensors:{...raw,AGS_CFG_Buff:Array(1024).fill(0)}},ini));
    })()`,objBrowserContext);
    console.log("6.3.0 AGS/SAS exact CFG head/full/tail/CRC regions, aligned sparse grid, logical offsets and BIN/JSON export passed");
    vm.runInContext(`(()=>{
        const d=objSensorMemoryPartial,ini=parseIni(""),c=BuildSnapshotMemory(d,ini),regions=c.arrRegions.filter(r=>["AGSConfig","SASConfig"].includes(r.strGroup));
        if(snapshotMemoryHasSensorConfig(d,"AGS")||!snapshotMemoryHasSensorConfig(d,"SAS")||
            regions.length!==1||regions[0].strId!=="SAS_CFG_Buff"||regions[0].arrBytes.length!==200)
            throw Error("partial SAS only and no invented tail");
        const onlyCRC={...d,objSensors:{AGS_PGM_CRC:[1,2,3,4]}},only=BuildSnapshotMemory(onlyCRC,ini);
        if(snapshotMemoryHasSensorConfig(onlyCRC,"AGS")||!only.arrRegions.some(r=>r.strId==="AGS_PGM_CRC")||
            only.arrRegions.some(r=>r.strId==="AGS_CFG_Buff"))throw Error("CRC-only not sector");
        const zero={...d,objSensors:{AGS_CFG_Buff:Array(200).fill(0)}},z=BuildSnapshotMemory(zero,ini);
        if(!snapshotMemoryHasSensorConfig(zero,"AGS")||loadDiagnosticSnapshot(zero,ini).objSensors.AGS.bConfig||
            z.arrRegions.find(r=>r.strId==="AGS_CFG_Buff").arrBytes.some(v=>v!==0))
            throw Error("captured zeros remain genuine bytes, not usable decoded CFG");
        for(const r of [objFullFirmware,objLegacyFirmware]){
            if(snapshotMemoryHasSensorConfig(r,"AGS")||snapshotMemoryHasSensorConfig(r,"SAS")||
                BuildSnapshotMemory(r,ini).arrRegions.some(r=>["AGSConfig","SASConfig"].includes(r.strGroup)||r.strKind==="sector"))
                throw Error("runtime v3/v4 cannot imply actual sectors");
        }
        const invalid={...d,objSensors:{SAS_CFG_Buff:Array(200).fill(256)}};
        if(snapshotMemoryHasSensorConfig(invalid,"SAS"))throw Error("malformed raw gating");
    })()`,objBrowserContext);
    console.log("6.3.0 partial SAS, CRC-only, zero-filled captured data, missing/invalid CFG and v3/v4 runtime isolation passed");
}

// Actual Motdump UI extended through original Button81Click / Button41Click.
// The parent setup overlay remains open; source loss cannot fall back to
// unrelated ECU memory or export an older AGS/SAS sector.
{
    const src=fs.readFileSync(path.join(__dirname,"../UI.js"),"utf8");
    const block=src.slice(src.indexOf('        // Passive Motdump: original Form1.Button26Click opens captured bytes.'),src.lastIndexOf('\n    }\n\n    return { initialize };'));
    assert.match(src,/if \(n.name==="TabSheet8"\) fnRefreshSensorMemoryButtons\(\)/);
    vm.runInContext(`(()=>{
        const make=()=>({value:"",textContent:"",children:[],open:false,hidden:false,disabled:false,checked:false,inert:false,style:{},
            classList:{s:new Set(),add(x){this.s.add(x);},remove(x){this.s.delete(x);}},replaceChildren(){this.children=[];this.value="";},
            append(x){this.children.push(x);if(this.children.length===1)this.value=x.value;},
            insertRow(){const r=make();this.children.push(r);return r;},insertCell(){const c=make();this.children.push(c);return c;},
            addEventListener(k,f){this[k+"Event"]=f;},showModal(){this.open=true;},close(){this.open=false;this.closeEvent?.();}});
        const map=new Map(),$=id=>{if(!map.has(id))map.set(id,make());return map.get(id);},saved=[];
        const doc={createElement:()=>make()},buttons={Button81:make(),Button41:make(),WrCFG:make(),btnWrCFGSAS:make()},
            setup={open:true,querySelector(s){return buttons[s.match(/"([^"]+)"/)?.[1]];}};
        buttons.WrCFG.disabled=buttons.btnWrCFGSAS.disabled=true;
        const props=e=>({set Enabled(b){e.disabled=e.inert=!b;}});
        const f=Function('$','document','downloadBinary','setup','componentProperties',
            'let objIni=parseIni(""),src=null,fnRefreshProtocol=()=>{},fnRefreshSensorMemoryButtons=()=>{};'+
            'const pageOverlays=new Map([["TabSheet8",setup]]),protocolSource=()=>src;'+
            ${JSON.stringify(block)}+
            ';return {source:(raw,name,notify=true)=>{src=raw?{raw,strSource:name}:null;if(notify)fnRefreshProtocol();},catalog:()=>objMemory,region:()=>objMemRegion,page:()=>nMemPage,selected:()=>nMemSelected};')(
                $,doc,(n,b)=>saved.push([n,Array.from(b)]),setup,props);
        const dispatch=id=>EventRegistry.dispatch("Form1",id,{closest:()=>({close(){setup.open=false;}})});
        if(!buttons.Button81.disabled||!buttons.Button41.disabled||!dispatch("Button81Click")||$("memReview").open)
            throw Error("absent source gate");
        f.source(objSensorMemoryFull,"ags-sas.json");
        if(buttons.Button81.disabled||buttons.Button41.disabled||buttons.Button81.inert||
            !buttons.WrCFG.disabled||!buttons.btnWrCFGSAS.disabled)throw Error("only local Dump actions enabled");
        dispatch("Button81Click");
        if(!$("memReview").open||!setup.open||$("memGroup").value!=="AGSConfig"||f.region().strId!=="AGS_CFG_Buff"||
            $("memRows").children.length!==13||$("memAxisHead").textContent!=="Смещение сектора HEX"||
            !$("memRegionInfo").textContent.includes("записано только начало"))throw Error("AGS button and stored head");
        $("memOffset").value="0050";$("memGo").onclick();
        if(f.selected()!==80||!$("memByteInfo").textContent.includes("DEC 85"))throw Error("AGS sector offset and DEC");
        $("memRegion").value="AGS_CFG_Tail";$("memRegion").onchange();
        const row=$("memRows").children[0];
        if(row.children[0].textContent!=="03F0"||row.children.slice(1,9).some(x=>x.textContent!=="—")||
            row.children[9].textContent!=="2A"||row.children[16].textContent!=="EF"||
            $("memOffset").value!=="03F8"||!$("memPage").textContent.includes("03F8–03FF"))throw Error("tail sparse grid");
        $("memOffset").value="03FF";$("memGo").onclick();if(f.selected()!==7||!$("memByteInfo").textContent.includes("03FF"))throw Error("tail exact position");
        $("memOffset").value="03F7";$("memGo").onclick();if(f.selected()!==7||!$("memOffsetStatus").textContent)throw Error("unsaved gap rejected");
        $("memRadix").value="dec";$("memRadix").onchange();if($("memRows").children[0].children[9].textContent!=="42")throw Error("tail DEC");
        $("memSaveBin").onclick();if(saved.length!==1||saved[0][0]!=="ABS_Diag_Snapshot_v1_AGS_CFG_Tail_sector_03F8.bin"||
            JSON.stringify(saved[0][1])!==JSON.stringify(objSensorMemoryFull.objSensors.AGS_CFG_Tail))throw Error("exact tail export");
        f.source(objSensorMemoryPartial,"sas-only.json",false);
        $("memSaveBin").onclick();if(saved.length!==1||!$("memData").hidden||f.region()||$("memRows").children.length||
            !$("memStatus").textContent.includes("нет сохранённых байтов CFG AGS"))throw Error("stale source guard; no unrelated fallback");
        f.source(objSensorMemoryPartial,"sas-only.json");
        if(!buttons.Button81.disabled||buttons.Button41.disabled)throw Error("independent AGS/SAS enable");
        $("memClose").onclick();dispatch("Button81Click");if($("memReview").open)throw Error("unavailable AGS");
        dispatch("Button41Click");if(!$("memReview").open||$("memGroup").value!=="SASConfig"||
            f.region().arrBytes.length!==200||!$("memNext").disabled||!setup.open)throw Error("SAS partial");
        f.source(objSensorMemoryFull,"full.json");
        if(f.region().strId!=="SAS_CFG_Buff"||f.region().arrBytes.length!==1024||$("memNext").disabled)throw Error("same sensor new source");
        $("memOffset").value="03FF";$("memGo").onclick();if(f.page()!==3||f.selected()!==1023||
            !$("memByteInfo").textContent.includes("DEC 68"))throw Error("complete SAS sector goto");
        $("memSaveBin").onclick();if(saved.length!==2||saved[1][1].length!==1024||saved[1][1][1023]!==68)throw Error("whole sector export");
        f.source(null,"pending");if(f.catalog()||!$("memSaveBin").disabled||!buttons.Button41.disabled)throw Error("pending/cleared source");
        $("memReview").cancelEvent();if($("memReview").open||f.catalog()||!setup.open)throw Error("close top dialog only");
        f.source(objFullFirmware,"runtime.json");
        if(!buttons.Button81.disabled||!buttons.Button41.disabled)throw Error("runtime data is not CFG");
        $("memOpen").onclick();if(f.region().strId!=="RAMConfig"||$("memGroup").value!=="Configuration")throw Error("generic Motdump independent");
    })()`,objBrowserContext);
    console.log("6.3.0 original sensor Dump buttons, parent overlay, grouped Motdump, exact tail/cell navigation, guarded export and source reset passed");
}

// 6.3.2 — trace parity with Delphi's USB/COM initialization.
// No temporary cancel() before TX; keep a reader open across drain and reply.
vm.runInContext(`(async()=>{
    ${objBrowserContext.strUSBMock}
    const p=mockPort(reply([85,151,17]),{bInitEcho:true,fnCancel(p){if(!p.writes.length)throw Error("cancel during init");}}),arrDelay=[],phases=[];
    let time=0;
    const l=new TUSBComLink({requestPort:async()=>p},100000,{
        nTimeout:150,fnNow:()=>time,fnState:s=>{if(s.strInitPhase)phases.push(s.strInitPhase);},fnDelay:async n=>{arrDelay.push(n);time+=n;if(arrDelay.length===11)await new Promise(r=>setTimeout(r,1));}
    });
    if(!await l.open()||p.arg.baudRate!==100000||p.arg.flowControl!=="none"||
        p.signalCalls.length!==2||JSON.stringify(p.signalCalls[0])!==JSON.stringify({requestToSend:false})||
        JSON.stringify(p.signalCalls[1])!==JSON.stringify({dataTerminalReady:false,break:false})||
        p.nReadStreams!==0||p.writes.length)throw Error("open: CLR_RTS, CLR_DTR, idle TX, no read");
    const ini=parseIni("[v8Key]\\nKeyByte2=151\\nKeyByte3=17");
    // Captured Delphi bit pattern corresponds to code 0x0A, LSB first.
    if(!await l.initBlock(10,ini)||!l.Com_Connected_F||l.ViewState().objIdent.Tip_Block!==8||
        l.objIdent.KeyByte1!==85||l.objIdent.KeyByte2!==151||l.objIdent.KeyByte3!==17||
        p.signals.slice(1).join(",")!=="true,true,false,true,false,true,true,true,true,false"||
        p.signalCalls.slice(2).some(s=>Object.keys(s).length!==1||!Object.hasOwn(s,"break"))||
        arrDelay.length!==12||arrDelay.slice(0,11).some(n=>n!==200)||arrDelay.at(-1)!==20||time!==2220||
        p.writes.length!==1||p.writes[0].join(",")!=="114,2")
        throw Error("5 baud, 200ms stop/guard, exact Moto_Ident");
    const required=["open",...Array(12).fill("signals"),"readable","write"];
    if(JSON.stringify(p.events)!==JSON.stringify(required)||p.nReadStreams!==1||p.nCancels!==0||
        !phases.some(x=>x.includes("codinit=10 (0x0A), BREAK ON ON OFF ON OFF ON ON ON ON OFF"))||
        !phases.some(x=>x.includes("стоп-бит завершён"))||
        !phases.some(x=>x==="RX: получение port.readable")||
        !phases.some(x=>x==="RX: getReader()")||
        !phases.some(x=>x.includes("отброшено RX байт: 7"))||
        !phases.some(x=>x==="Moto_Ident: TX завершён, пауза 20 мс перед LinkRead")||
        !phases.some(x=>x.startsWith("Moto_Ident: LinkRead 5 байт"))||
        !phases.some(x=>x==="Moto_Ident: RX 72 02 55 97 11"))
        throw Error("one reader after final BREAK; no init cancel; logged phases: "+p.events+" / "+phases);
    const a=new Uint8Array(257).fill(77),b=new Uint8Array(257);
    if(!await l.command(0x6D,b,a)||a[1]!==1||a[26]!==26||a[27]!==85||p.nReadStreams!==1||arrDelay.at(-1)!==20||time!==2240)
        throw Error("strict read flow after initialization, 20 ms for commands");
    if(!await l.close()||!p.closed||p.lastReadStream?.locked||p.writable.locked)
        throw Error("close fresh stream");
})()`,objBrowserContext).then(()=>console.log("6.3.2 capture-order RTS/DTR clear, exact code 10, no RX during BREAK, drain without cancel and 72 02/55 97 11 passed")).catch(e=>{console.error(e);process.exitCode=1;});

// A pending or delayed BreakError is recoverable only during the bounded
// pre-TX drain, without cancelling healthy streams.
vm.runInContext(`(async()=>{
    ${objBrowserContext.strUSBMock}
    const makeQuiet=(p,fn)=>{let t=0,n=0;return makeLink(p,{fnNow:()=>t,fnDelay:async ms=>{
        t+=ms;if(++n===11){await fn?.();await new Promise(r=>setTimeout(r,1));}
    }});};
    let p=mockPort(reply(),{bInitEcho:true,nBreakErrors:1}),l=makeQuiet(p);
    if(!await l.open()||!await l.initBlock(42,parseIni(""))||
        p.nReadStreams!==2||p.nCancels!==0||p.writes.length!==1||!l.Com_Connected_F)
        throw Error("pending BreakError then new reader/drain, no lost response");
    await l.close();
    p=mockPort(reply());l=makeQuiet(p,()=>p.fail(Object.assign(Error("Break received"),{name:"BreakError"})));
    if(!await l.open()||!await l.initBlock(42,parseIni(""))||p.nReadStreams!==2||
        p.nCancels!==0||p.writes.length!==1||!l.Com_Connected_F)
        throw Error("late BreakError during guard window");
    await l.close();
    p=mockPort(reply(),{nBreakErrors:3});l=makeQuiet(p);await l.open();
    if(await l.initBlock(42,parseIni(""))||p.writes.length||p.nReadStreams!==3||
        !p.closed||!l.ViewState().strError.includes("Break received")||p.signals.at(-1)!==false)
        throw Error("persistent break must fail closed, no identification");
    p=mockPort(reply());l=makeQuiet(p,()=>p.fail(Object.assign(Error("device gone"),{name:"NetworkError"})));
    await l.open();
    if(await l.initBlock(0,parseIni(""))||p.writes.length||p.nReadStreams!==1||!p.closed||
        !l.ViewState().strError.includes("device gone"))throw Error("non-break read error is fatal");
    p=mockPort(reply());l=makeQuiet(p,()=>p.emit(new Uint8Array(4097)));
    await l.open();
    if(await l.initBlock(0,parseIni(""))||p.writes.length||!p.closed||
        !l.ViewState().strError.includes("Избыточные данные"))throw Error("RX drain overflow");
    p=mockPort((a,p)=>{
        if(a[0]===0x72)reply()(a,p);
        else p.fail(Object.assign(Error("Break received"),{name:"BreakError"}));
    });l=makeLink(p);
    await l.open();if(!await l.initBlock(0,parseIni("")))throw Error("init");
    const a=new Uint8Array(257).fill(77),b=new Uint8Array(257);
    if(await l.command(0x6D,b,a)||a.some(x=>x!==77))throw Error("post-identification BREAK not ignored");
    await l.close();
    if(!p.closed||p.writes.length!==2||p.nReadStreams!==1||!l.ViewState().strError.includes("Break received"))
        throw Error("strict connected receiver stops on BREAK");
})()`,objBrowserContext).then(()=>console.log("6.3.2 bounded pending/late BreakError during drain only, fatal/overflow and strict post-init errors passed")).catch(e=>{console.error(e);process.exitCode=1;});

// Signal setup and cancellation of the deliberate BREAK or RX drain must
// never cause a late 72 02 or leave the port/read-write locks open.
vm.runInContext(`(async()=>{
    ${objBrowserContext.strUSBMock}
    for(const n of [1,2]){
        const p=mockPort(reply(),{failSignals:n}),l=makeLink(p);
        if(await l.open()||!p.closed||p.writes.length||p.nReadStreams||
            !l.ViewState().strError.includes("RTS/DTR")||l.ViewState().strState!=="closed"||p.handlers.disconnect)
            throw Error("control signal failed: "+n);
    }
    let startDelay,releaseDelay,time=0;
    let p=mockPort(reply()),l=makeLink(p,{fnNow:()=>time,fnDelay:n=>new Promise(r=>{
        releaseDelay=()=>{time+=n;r();};startDelay?.();
    })});
    await l.open();
    const delayed=new Promise(r=>startDelay=r),init=l.initBlock(10,parseIni(""));
    await delayed;
    if(p.nReadStreams||p.signals.at(-1)!==true)throw Error("break interval");
    const closed=l.close();releaseDelay();
    if(!await closed||await init||!p.closed||p.writes.length||p.nReadStreams||
       p.signals.at(-1)!==false||p.writable.locked)throw Error("close while BREAK asserted");
    let drainStarted,finishDrain,n=0;time=0;
    const waiting=new Promise(r=>drainStarted=r);
    p=mockPort(reply());l=makeLink(p,{fnNow:()=>time,fnDelay:async ms=>{
        time+=ms;if(++n===11){await new Promise(r=>{finishDrain=r;drainStarted();});}
    }});
    await l.open();const pending=l.initBlock(10,parseIni(""));
    await waiting;if(p.nCancels||p.writes.length||p.nReadStreams!==1)throw Error("no cancel during drain");
    const stop=l.close();finishDrain();
    if(!await stop||await pending||!p.closed||p.nReadStreams!==1||p.writes.length||p.writable.locked||
       p.lastReadStream?.locked)throw Error("close while drain pending");
    // Disconnect between open and initialization does not need a read pump.
    p=mockPort(reply());l=makeLink(p);await l.open();p.handlers.disconnect();
    await l.close();if(!p.closed||p.nReadStreams||p.writes.length||l.Com_Connected_F)throw Error("idle unplug");
})()`,objBrowserContext).then(()=>console.log("6.3.2 RTS/DTR setup failure, stop during active BREAK/RX drain and idle disconnect passed")).catch(e=>{console.error(e);process.exitCode=1;});

{
    const html=fs.readFileSync(path.join(__dirname,"../index.html"),"utf8");
    const src=fs.readFileSync(path.join(__dirname,"../Link_Unit.js"),"utf8");
    assert.match(html,/id="usbCode"[^>]*value="10"/);
    assert.doesNotMatch(src,/purgeInitRX|stream\.cancel\(\)/);
}
console.log("6.3.2 bench codinit default 10, no temporary stream.cancel initialization passed");


// 6.3.3 — Delphi absolute deadlines, with simulated Windows timer overshoot.
vm.runInContext(`(async()=>{
    ${objBrowserContext.strUSBMock}
    let time=0,n=0,arrTimes=[],arrPhases=[],arrDelays=[];
    let p=mockPort(reply([85,151,17])),l=makeLink(p,{
        fnNow:()=>time,fnState:s=>{if(s.strInitPhase)arrPhases.push(s.strInitPhase);},
        fnDelay:async ms=>{arrDelays.push(ms);time+=ms+(++n<=10?8:0);}
    });
    await l.open();
    const set=p.setSignals.bind(p);
    p.setSignals=async x=>{if(Object.hasOwn(x,"break"))arrTimes.push(time);await set(x);time+=3;};
    if(!await l.initBlock(10,parseIni("[v8Key]\\nKeyByte2=151\\nKeyByte3=17")))
        throw Error("absolute timing init: "+l.ViewState().strError);
    if(arrTimes.join(",")!=="0,208,408,608,808,1008,1208,1408,1608,1808"||
        arrDelays[0]!==197||arrDelays.slice(1,10).some(x=>x!==189)||
        time!==2228||!arrPhases.some(x=>x==="Send5Baud: интервалы 208/200/200/200/200/200/200/200/200/200 мс; всего 2008 мс"))
        throw Error("absolute timing accumulated drift: "+arrTimes+" / "+arrDelays+" / "+time+" / "+arrPhases);
    await l.close();
    time=0;n=0;p=mockPort(reply());l=makeLink(p,{fnNow:()=>time,fnDelay:async ms=>{time+=ms+(++n===1?35:0);}});
    await l.open();
    if(await l.initBlock(10,parseIni(""))||p.writes.length||p.nReadStreams||!p.closed||
       p.signals.at(-1)!==false||!l.ViewState().strError.includes("отклонение от цели 35 мс"))
        throw Error("absolute deadline overrun must fail closed");
})()`,objBrowserContext).then(()=>console.log("6.3.3 absolute 5-baud timing compensates drift, reports intervals and rejects missed deadline passed")).catch(e=>{console.error(e);process.exitCode=1;});

// Test 20 ms between logical TX/RX without losing immediate echo, while
// keeping the native RX pump and strict frame validation.
vm.runInContext(`(async()=>{
    ${objBrowserContext.strUSBMock}
    let time=0,arrWrites=[],arrReads=[],arrWait=[];
    const p=mockPort((a,p)=>{arrWrites.push(time);p.emit(a);});
    const l=makeLink(p,{fnNow:()=>time,fnDelay:async ms=>{
        time+=ms;
        if(ms===20&&p.writes.length){
            arrWait.push(time);
            if(p.writes.at(-1)[0]===0x72)p.emit([85,70,24]);
            else p.emit([...Array.from({length:8},(_,i)=>i+1),85]);
        }
    }});
    const read=l.LinkRead.bind(l);
    l.LinkRead=(...args)=>{arrReads.push(time);return read(...args);};
    await l.open();
    if(!await l.initBlock(10,parseIni(""))||p.nCancels||p.nReadStreams!==1)throw Error("early echo retained");
    const a=new Uint8Array(257),b=new Uint8Array(257);
    if(!await l.command(0x6F,a,b)||b[1]!==1||b[9]!==85||arrWrites.length!==2||
        arrReads.some((t,i)=>t-arrWrites[i]!==20)||arrReads.join(",")!==arrWait.join(",")||p.nCancels)
        throw Error("20 ms per exchange, valid early/late response: "+arrWrites+" / "+arrReads);
    await l.close();
})()`,objBrowserContext).then(()=>console.log("6.3.3 20 ms logical TX/RX pause for identification and commands, immediate echo and response retained passed")).catch(e=>{console.error(e);process.exitCode=1;});

// Reproduce the real capture: only echo 72 02, missing the 3 key bytes.
vm.runInContext(`(async()=>{
    ${objBrowserContext.strUSBMock}
    for(const n of [0,2]){
        const p=mockPort((a,p)=>{if(n){p.emit([a[0]]);p.emit([a[1]]);}}),l=makeLink(p,{nTimeout:60});
        await l.open();
        if(await l.initBlock(10,parseIni(""))||!p.closed||p.writes.length!==1||
            l.ViewState().objIdent||l.Com_Connected_F||
            !l.ViewState().strError.includes("LinkRead: тайм-аут (получено "+n+"/5 байт"+(n?": 72 02":"")+")"))
            throw Error("partial timeout diagnostics: "+l.ViewState().strError);
    }
    for(const bInit of [true,false]){
        let time=0,started,release,arm=bInit,nRead=0;
        const waiting=new Promise(r=>started=r);
        const p=mockPort(reply()),l=makeLink(p,{fnNow:()=>time,fnDelay:async ms=>{
            time+=ms;
            if(ms===20&&arm)await new Promise(r=>{release=r;started();});
        }});
        const read=l.LinkRead.bind(l);l.LinkRead=(...args)=>{nRead++;return read(...args);};
        await l.open();
        const a=new Uint8Array(257).fill(77),b=new Uint8Array(257);
        let pending;
        if(bInit)pending=l.initBlock(10,parseIni(""));
        else{if(!await l.initBlock(10,parseIni("")))throw Error("initialization");arm=true;pending=l.command(0x6F,b,a);}
        await waiting;const count=nRead;
        const close=l.close();release();
        if(!await close||await pending||nRead!==count||!p.closed||p.writes.length!==(bInit?1:2)||
            a.some(x=>x!==77)||l.Com_Connected_F)throw Error("stop during post-TX pause");
    }
})()`,objBrowserContext).then(()=>console.log("6.3.3 echo-only and absent reply report exact partial timeout; close during TX/RX pause prevents stale read passed")).catch(e=>{console.error(e);process.exitCode=1;});


// 6.3.4 — simulate the confirmed legacy capture prefix. The remaining
// memory is the existing synthetic fixture, not data inferred from the ECU.
vm.runInContext(`(async()=>{
    const raw=JSON.parse(JSON.stringify(objLegacyFirmware));
    raw.ResetVector.splice(6,2,0x2b,0);
    raw.Adress_Ident.splice(0,40,...("CC 2B 75 2B 00 2B 03 FB FE 19 00 19 7E 1C 00 25 92 25 95 25 4B 00 01 00 02 00 03 00 04 0F 42 40 2A 07 12 15 06 04 07 06".split(" ").map(x=>parseInt(x,16))));
    raw.objIdentification.KeyByte1=85;raw.objIdentification.KeyByte2=151;raw.objIdentification.KeyByte3=17;
    const map=parseLegacyHeader(raw.ResetVector,raw.Adress_Ident);
    if(map.Program_Start!==0x2b00||map.DumpMOTStart!==0x1900||map.DumpMOTEnd!==0x1c00||
        map.adrEEPROM_ATMEGA!==0x254b||map.adrCheckSumRom!==0x2592||map.Tip_CPU!==21||map.NumCh_Block!==4||map.SpeedConst!==1000000)
        throw Error("real capture header parity");
    const cmd=createDiagnosticSimulator(raw),calls=[],stages=[],skipped=[],progress=[];
    const iso=new TFormISO(async(c,o,a,s)=>{calls.push([c,o[2]*256+o[3],s]);return cmd(c,o,a,s);});
    const d=await readStartupDiagnosticCapture(iso,raw.objIdentification,()=>true,(...p)=>progress.push(p),
        x=>stages.push(x),(a,b)=>skipped.push([a,b]));
    if(calls.slice(0,4).map(x=>x.slice(0,2).join(":")).join(",")!=="111:65528,111:11008,111:11016,111:11024"||
        calls.findIndex(x=>x[0]===0x6D)!==247||stages[0].RAMConfig.length!==768||
        stages[0].DumpEPROM.length!==1024||stages[0].IdentityRead||skipped.length||
        !d.IdentityRead||!d.MeasurementRead||!d.CANRead||!d.VDCRead||!d.SensorRead||!d.LampRead||
        d.PcbRead||d.MDTRead||d.FirmwareRead||d.CANRawRead||
        stages.some(x=>x.RAMConfig!==d.RAMConfig)||progress.at(-1)[0]!==calls.length||
        progress.at(-1)[1]!==calls.length)throw Error("startup order/staged display: "+JSON.stringify(skipped));
    const decoded=loadDiagnosticSnapshot(d,parseIni(""));
    if(!decoded.bCapturedFull||!decoded.bExtendedIdentity||!decoded.bCapturedSensors||
        !decoded.bCapturedCAN||!decoded.bCapturedVDC||!decoded.bCapturedLamp||
        decoded.objLegacyMap.Program_Start!==0x2b00)throw Error("startup decode");
})()`,objBrowserContext).then(()=>console.log("6.3.4 actual legacy header fragment, safe reset vector first, config/EEPROM before errors and startup measurement sections passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    const raw=objLegacyFirmware,cmd=createDiagnosticSimulator(raw),start=parseLegacyHeader(raw.ResetVector,raw.Adress_Ident).Program_Start;
    let calls=[],skipped=[],stages=[];
    const iso=new TFormISO(async(c,o,a,s)=>{
        const n=o[2]*256+o[3];calls.push([c,n,s]);const ok=await cmd(c,o,a,s);
        // CAN pointer at 95/96 deliberately invalid; other groups should
        // still be read, and no guessed request from the CAN plan is sent.
        if(c===0x6f&&n>=start&&n<start+128)for(const i of [95,96])
            if(i>=n-start&&i<n-start+8)a[i-(n-start)+1]=0;
        return ok;
    });
    const d=await readStartupDiagnosticCapture(iso,raw.objIdentification,()=>true,()=>{},x=>stages.push(x),(a,b)=>skipped.push([a,b]));
    if(!skipped.some(x=>x[0]==="CAN / TCO")||calls.slice(249).some(x=>ECUCANReadPlan(raw).some(r=>r.nAddress===x[1]))||d.CANRead||
        !d.SensorRead||!d.LampRead||!d.RAMConfig||!stages[0].RAMConfig)throw Error("skip invalid optional plan without losing base");
    for(const nStop of [1,249,250]){
        let n=0,failed=false;
        try{await readStartupDiagnosticCapture(new TFormISO(async(c,o,a,s)=>{if(++n===nStop)return false;return cmd(c,o,a,s);}),raw.objIdentification);}
        catch(_){failed=true;}
        if(!failed||n!==nStop)throw Error("transport failure must stop "+nStop);
    }
})()`,objBrowserContext).then(()=>console.log("6.3.4 unsupported optional address skipped without guessed read, valid base retained and transport failures stop passed")).catch(e=>{console.error(e);process.exitCode=1;});

// Exercise actual VCL component state (mounted or unmounted) and rollback.
vm.runInContext(`{
    const cs=new ComponentState(forms),get=n=>cs.properties("Form1",n),local={Com_Connected_F:false,FrontAxis_EmptyLoad:123};
    get("Edit26").Text="987";get("Edit169").Text="321";get("Button1").Enabled=true;
    const d=loadDiagnosticSnapshot(objLegacyFirmware,parseIni(""));
    const v=d.objFormConfig,orig=[get("Edit26").Text,get("Edit169").Text,get("Button1").Enabled,local.FrontAxis_EmptyLoad];
    const rollback=applyLiveDiagnosticConfiguration(v,local,get);
    if(get("Edit26").Text!==String(v.Edit26.Text)||get("Edit169").Text!==String(v.Edit169.Text)||
        get("Button1").Enabled||!cs.mapPatches.has("Form1.Edit26"))throw Error("live components not populated");
    rollback();rollback();
    if(JSON.stringify([get("Edit26").Text,get("Edit169").Text,get("Button1").Enabled,local.FrontAxis_EmptyLoad])!==JSON.stringify(orig))
        throw Error("live config rollback");
}`,objBrowserContext);
console.log("6.3.4 actual Delphi component values and unmounted patches populated, local configuration restored passed");

vm.runInContext(`(async()=>{
    const raw=objLegacyFirmware,cmd=createDiagnosticSimulator(raw),ini=parseIni("");
    let state={strState:"closed"},calls=[],caps=[],gate,hold=true,notifyEntered,entered;
    const prepare=()=>{entered=new Promise(r=>notifyEntered=r);};prepare();
    const link={View:()=>state,Baudrate:()=>true,Open:async()=>{state={strState:"open"};return true;},
        Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
        Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
        Command:async(c,o,a,s)=>{calls.push([c,o[2]*256+o[3],s]);if(hold&&calls.length===250){await new Promise(r=>{gate=r;notifyEntered();});}return cmd(c,o,a,s);}};
    const live=new TLiveDiagnostic(link,()=>{},d=>caps.push(d),10);
    try{
        if(!await live.Start(100000,10,ini,false,true))throw Error("start");
        await entered;
        // Drive the coalescing screen thread deterministically: other
        // full-suite tests share the VM event loop and can delay timers.
        live.T2.Execute();
        if(calls[0][0]!==0x6f||calls[0][1]!==0xfff8||!live.bStartupBusy||!live.bFullBusy||
            live.bFullFrozen||!live.objCapture||live.objCapture.IdentityRead||live.ReadFull()||live.ReadSensors()||live.ResumeActive())
            throw Error("base displayed while optional read reserved");
        const pending=live.T1.objPending;
        hold=false;gate();gate=null;await pending;await Promise.resolve();live.T2.Execute();
        if(live.bStartupBusy||live.bFullBusy||!live.bFullFrozen||!live.objCapture.SensorRead||!live.objCapture.LampRead||!live.T1.Terminated||
            caps.length<2||caps.some(d=>d.RAMConfig!==live.objCapture.RAMConfig))throw Error("final startup freeze");
        await live.Stop();if(live.objCapture||live.bStartupBusy||live.arrStartupSkipped.length)throw Error("reset");
        hold=true;calls=[];prepare();await live.Start(100000,10,ini,false,true);await entered;live.T2.Execute();
        const n=caps.length,late=live.T1.objPending;await live.Stop();gate();gate=null;await late.catch(()=>{});await Promise.resolve();
        if(live.objCapture||caps.length!==n||live.bStartupBusy)throw Error("late startup publication");
    }finally{if(gate)gate();await live.Stop();}
})()`,objBrowserContext).then(()=>console.log("6.3.4 live startup publishes base before optional sections, exclusive progress, frozen final result and stop cancellation passed")).catch(e=>{console.error(e);process.exitCode=1;});

// The actual Start button must default to the new path and apply config exactly once.
vm.runInContext(`(async()=>{
    const raw=objLegacyFirmware,cmd=createDiagnosticSimulator(raw),map=new Map(),handlers=new Map();
    const $=id=>{if(!map.has(id))map.set(id,{value:"",disabled:false,textContent:"",checked:false,style:{}});return map.get(id);};
    const nodes=new Map(),elCurrent={querySelector:q=>{const id=q.match(/data-component="([^"]+)"/)[1];if(!nodes.has(id)){const input={checked:false,disabled:false};nodes.set(id,{querySelector:()=>input,style:{},disabled:false});}return nodes.get(id);}};
    const doc={hidden:false,addEventListener(){}},registry={register:(f,n,fn)=>handlers.set(f+"."+n,fn)};
    let state={strState:"closed",Com_Connected_F:false},stateFn=()=>{},nApply=0,nRestore=0,calls=[];
    const api=Function("$","elCurrent","document","EventRegistry","ViewUSBComLink","Com_Baudrate","Com_Init","Com_InitBlock","Com_Close","Com_Link_Command","onApply","onRestore",
        'let strCurrent="Form1",objIni=parseIni(""),objRawSnapshot=null,objLiveCaptureForReview=null,nSnapshotGeneration=0,objErrorForm={objData:{}},bSerialAvailable=true,bUSBReadBusy=false,fnRefreshLiveUI=()=>{},fnChoicePortShow=()=>{},fnLiveUSBState=()=>{};'+
        'const usbState=s=>fnLiveUSBState(s),usbClear=()=>{},status=()=>{},fnRefreshSKUReview=()=>{},stopDiagnosticCycle=()=>{},refreshMainDiagnostic=()=>{},lifecycle=()=>{};'+
        'function synchronizeConfiguration(d,b){onApply(d,b);return onRestore;}function show(){strCurrent=$("forms").value;if(strCurrent==="ChoicePort")fnChoicePortShow();fnRefreshLiveUI();}'+strLiveUI+
        ';return {objLive,getData:()=>objErrorForm.objData};');
    const set=s=>{state={...state,...s};stateFn(state);};
    $("usbBaud").value="100000";$("usbCode").value="10";$("errorTag").value="0";
    const ret=api($,elCurrent,doc,registry,()=>state,()=>true,
        async o=>{stateFn=o.fnState;set({strState:"open"});return true;},
        async()=>{set({strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification});return true;},
        async()=>{set({strState:"closed",Com_Connected_F:false,objIdent:null});return true;},
        async(c,o,a,s)=>{calls.push([c,o[2]*256+o[3]]);return cmd(c,o,a,s);},
        (d,b)=>{if(!d.bCapturedFull||!b)throw Error("config callback");nApply++;},()=>nRestore++);
    handlers.get("Form1.BtnStartClick")();
    handlers.get("ChoicePort.Button1Click")();
    handlers.get("Form1.BtnStartClick")();
    const wait=async f=>{for(let i=0;i<1500;i++){if(f())return;await new Promise(r=>setTimeout(r,2));}throw Error("UI startup "+ret.objLive.strError);};
    await wait(()=>ret.objLive.bFullFrozen);
    if(calls[0].join(":")!=="111:65528"||nApply!==1||nRestore||!ret.getData().bCapturedFull||!ret.getData().bCapturedSensors||
        $("liveSave").disabled||$("liveMeasurements").disabled||!$("configStatus").textContent.includes("конфигурация применена"))
        throw Error("default Start did not populate live tabs");
    handlers.get("Form1.BtnStopClick")();await wait(()=>ret.objLive.strState==="idle");
    if(nRestore!==1||ret.getData().bCapturedFull||$("liveActiveOnly").disabled)throw Error("config restore on stop");
})()`,objBrowserContext).then(()=>console.log("6.3.4 actual BtnStart default configuration route, one-time tab apply, measurement availability and stop restore passed")).catch(e=>{console.error(e);process.exitCode=1;});

// 6.3.5: real Delphi FFFE frame (from the bench). The rest of the
// response map is synthetic and reused solely for regression.
vm.runInContext(`(async()=>{
    ${objBrowserContext.strUSBMock}
    const raw=JSON.parse(JSON.stringify(objLegacyFirmware));
    raw.ResetVectorAddress=0xFFFE;
    raw.ResetVector=[0x2b,0,0x50,0,0xc0,0,0xe0,0];
    raw.Adress_Ident.splice(0,40,...("CC 2B 75 2B 00 2B 03 FB FE 19 00 19 7E 1C 00 25 92 25 95 25 4B 00 01 00 02 00 03 00 04 0F 42 40 2A 07 12 15 06 04 07 06".split(" ").map(x=>parseInt(x,16))));
    raw.objIdentification.KeyByte1=85;raw.objIdentification.KeyByte2=151;raw.objIdentification.KeyByte3=17;
    const sim=createDiagnosticSimulator(raw);
    const frame=(c,address,t)=>comRequest(c,[0,0,address>>>8,address&255],t);
    if(frame(0x6F,0xFFFE,6).bufRequest.join(",")!=="111,255,254,0"||
        new TFormISO(Com_Link_Command).nResetVectorAddress!==0xFFFE||
        sim.nResetVectorAddress!==0xFFFE)throw Error("exact transport frame");
    for(const [c,a,t] of [[0x6F,0xFFF9,6],[0x6F,0xFFFF,6],[0x6B,0xFFFE,6],[0x6F,0xFFFE,8],[0x6F,0xFFFE,9],[0x6F,0xFFFE,10]]){
        let failed=false;try{frame(c,a,t);}catch(_){failed=true;}if(!failed)throw Error("unexpected range exception");
    }
    const p=mockPort(async(a,p)=>{
        if(a[0]===0x72){p.emit([0x72,2]);p.emit([0x55,0x97,0x11]);return;}
        const b=[],o=[0,0,a[1],a[2]];
        if(!await sim(a[0],o,b))throw Error("unrecorded address "+a);
        const payload=b.slice(1);if(a[0]===0x75&&payload.length===15)payload.push(0);
        const all=[...a,...payload,0x80];
        p.emit(all.slice(0,1));p.emit(all.slice(1));
    });
    const l=makeLink(p);
    await l.open();
    try{
        if(!await l.initBlock(10,parseIni(""),true)||l.ViewState().objIdent.Tip_Block!==6)
            throw Error("init "+l.ViewState().strError);
        const fn=(...a)=>l.command(...a);
        Object.defineProperty(fn,"nResetVectorAddress",{value:Com_Link_Command.nResetVectorAddress});
        const iso=new TFormISO(fn);
        let denied=false;try{await iso.readRAMBlock(0xFFFE);}catch(_){denied=true;}
        if(!denied||p.writes.length!==1)throw Error("manual RAM boundary");
        const d=await readFullDiagnosticCapture(iso,l.ViewState().objIdent);
        if(p.writes.slice(0,5).map(a=>a.map(x=>x.toString(16).padStart(2,"0")).join(" ")).join(";")!==
            "72 02;6f ff fe 00;6f 2b 00 00;6f 2b 08 00;6f 2b 10 00"||
            p.writes.length!==250||d.ResetVectorAddress!==0xFFFE||
            d.ResetVector.join(",")!==raw.ResetVector.join(",")||
            d.Adress_Ident.join(",")!==raw.Adress_Ident.join(",")||
            loadDiagnosticSnapshot(d,parseIni("")).objLegacyMap.Program_Start!==0x2b00)
            throw Error("exact real-frame full capture");
    }finally{await l.close();}
})()`,objBrowserContext).then(()=>console.log("6.3.5 USB/COM exact Delphi FFFE wire frame and 249-read acquisition, narrow address exception passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    const raw=JSON.parse(JSON.stringify(objLegacyFirmware));
    const old=raw.ResetVector.slice();
    raw.ResetVectorAddress=0xFFFE;raw.ResetVector=[old[6],old[7],0x50,0,0xc0,0,0xe0,0];
    const decoded=loadDiagnosticSnapshot(raw,parseIni(""));
    const sim=createDiagnosticSimulator(raw),iso=new TFormISO(sim);
    const capture=await readStartupDiagnosticCapture(iso,raw.objIdentification);
    if(capture.ResetVectorAddress!==0xFFFE||capture.ResetVector.join(",")!==raw.ResetVector.join(",")||
        !capture.IdentityRead||!capture.MeasurementRead||!capture.CANRead||!capture.VDCRead||!capture.SensorRead||!capture.LampRead)
        throw Error("new snapshot optional sections");
    const replay=await acquireDiagnosticSnapshot(new TFormISO(createDiagnosticSimulator(capture)),capture,parseIni(""));
    if(replay.objLegacyMap.Program_Start!==decoded.objLegacyMap.Program_Start||!replay.bCapturedFull||!replay.bCapturedSensors)
        throw Error("new snapshot replay");
    const catalog=BuildSnapshotMemory(capture,parseIni(""));
    const r=catalog.arrRegions.find(x=>x.strId==="ResetVector"),tail=catalog.arrRegions.find(x=>x.strId==="ResetVectorTail");
    if(r.nBase!==0xFFFE||r.arrBytes.length!==2||tail.strKind!=="offset"||tail.arrBytes.join(",")!==raw.ResetVector.slice(2).join(","))
        throw Error("no invented addresses for tail");
    const out=[],a=[0,0,0xff,0xf8];
    if(await sim(0x6f,a,out))throw Error("old FFF8 must not be invented");
    for(const n of [null,0xFFF9,"65534",0x10000]){
        let rejected=false;try{loadDiagnosticSnapshot({...raw,ResetVectorAddress:n},parseIni(""));}catch(_){rejected=true;}
        if(!rejected)throw Error("invalid address marker");
    }
    const calls=[];
    const bad=async(c,o,i,s)=>{calls.push(o[2]*256+o[3]);const b=await sim(c,o,i,s);
        if(c===0x6F&&o[2]*256+o[3]===decoded.objLegacyMap.Program_Start)i[4]^=1;
        return b;};
    Object.defineProperty(bad,"nResetVectorAddress",{value:0xFFFE});
    let error="";
    try{await readFullDiagnosticCapture(new TFormISO(bad),raw.objIdentification);}catch(e){error=e.message;}
    if(!error.includes("сигнатура Adress_Ident")||calls.length!==3)throw Error("invalid header must stop immediately");
    const oldCapture=await readFullDiagnosticCapture(new TFormISO(createDiagnosticSimulator(objLegacyFirmware)),objLegacyFirmware.objIdentification);
    if(oldCapture.ResetVectorAddress!==undefined||oldCapture.ResetVector.join(",")!==old.join(","))
        throw Error("old FFF8 replay");
})()`,objBrowserContext).then(()=>console.log("6.3.5 new raw v4 vector metadata, replay, optional measurements, memory map, signature rejection and old snapshot compatibility passed")).catch(e=>{console.error(e);process.exitCode=1;});

// 6.4.0 — passive mode mapping and exact request plans. These are the
// already accepted readers, not Delphi actuator/test commands.
vm.runInContext(`(async()=>{
    const pairs=[
        ["DataSheet","","info"],["ErrorSheet","","errors"],["FormError","","errors"],
        ["TabSheet4","TabSheet5","lamps"],["TabSheet4","TabSheet6","sensors"],
        ["TabSheet4","TabSheet7","can"],["TabSheet4","TabSheet11","can"],
        ["TabSheet4","PropKl","measurements"],["TabSheet4","TabSheet16","vdc"],
        ["TabSheet4","TabSheet17","vdc"],["TabSheet4","TabSheet23","vdc"],
        ["TabSheet8","TabSheet30","vdc"],["TabSheet8","TabSheet29","idle"],
        ["RoadTestPage","","idle"],["OscPage","","idle"],["TabSheet1","","idle"],["TabSheet12","","idle"],["pol","","idle"]
    ];
    for(const [p,s,m] of pairs)if(diagnosticPagePollMode(p,s)!==m)throw Error("mode "+p+"/"+s);
    for(const src of [objLegacyFirmware,objFullFirmware]){
        const sim=createDiagnosticSimulator(src),calls=[],iso=new TFormISO(async(c,o,a,s)=>{
            calls.push([c,o[2]*256+o[3],s]);return sim(c,o,a,s);
        });
        let d=src;
        const expected=[
            ["idle",[],null],["errors",[[0x6d,0],[0x75,0]],"ReadAllError"],
            ["lamps",ECULampReadPlan(d).map(x=>[0x6f,x.nAddress]),"LampRead"],
            ["measurements",ECUMeasurementReadPlan(d).map(x=>[0x6f,x.nAddress]),"MeasurementRead"],
            ["can",ECUCANReadPlan(d).map(x=>[0x6f,x.nAddress]),"CANRead"],
            ["vdc",ECUVDCReadPlan(d).map(x=>[0x6f,x.nAddress]),"VDCRead"],
            ["sensors",ECUSensorReadPlan(d).map(x=>[0x6f,x.nAddress]),"SensorRead"],
            ["sensors",ECUSensorReadPlan(d).map(x=>[0x6f,x.nAddress]),"SensorRead"],
            ["info",[[0x6d,0],[0x75,0],...ECULampReadPlan(d).map(x=>[0x6f,x.nAddress])],"LampRead"]
        ];
        for(const [m,plan,key] of expected){
            calls.length=0;const old=d,next=await readPageDiagnosticCapture(iso,d,m);
            if(JSON.stringify(calls.map(x=>x.slice(0,2)))!==JSON.stringify(plan))throw Error("wrong plan "+m+" "+calls);
            if(!key){if(next!==null)throw Error("idle returned a capture");continue;}
            if(!next||next[key]===old[key]||next.RAMConfig!==src.RAMConfig||next.DumpEPROM!==src.DumpEPROM||
                next.capturedAt!==src.capturedAt||next.IdentityRead!==src.IdentityRead)throw Error("base or section changed "+m);
            d=next;
        }
        if(d.SensorHistory.arrFrames.length!==src.SensorHistory.arrFrames.length+2||!d.activeErrorsCapturedAt||
            !loadDiagnosticSnapshot(d,parseIni("")).bCapturedSensors)throw Error("sensor history / new active timestamp");
        const memory=BuildSnapshotMemory(d,parseIni(""));
        if(memory.arrRegions.find(x=>x.strId==="ReadAllError").strCapturedAt!==d.activeErrorsCapturedAt)
            throw Error("error time distinct from base");
        const decoded=await acquireDiagnosticSnapshot(new TFormISO(createDiagnosticSimulator(d)),d,parseIni(""));
        if(decoded.activeErrorsCapturedAt!==d.activeErrorsCapturedAt||decoded.capturedAt!==src.capturedAt||
            latestDiagnosticCaptureAt(d)!==[d.activeErrorsCapturedAt,d.LampRead.capturedAt].sort().at(-1))
            throw Error("replay timestamps");
        let bad=false;try{loadDiagnosticSnapshot({...d,activeErrorsCapturedAt:"bad"},parseIni(""));}catch(_){bad=true;}
        if(!bad)throw Error("invalid timestamp accepted");
    }
    // An invalid legacy pointer must not produce any guessed RAM request.
    const raw=JSON.parse(JSON.stringify(objLegacyFirmware));
    for(const k of ["IdentityRead","MeasurementRead","CANRead","VDCRead","SensorRead","SensorHistory","LampRead","PcbRead","MDTRead","CANRawRead","FirmwareRead"])delete raw[k];
    raw.Adress_Ident[95]=raw.Adress_Ident[96]=0;
    let n=0,notice=[];
    const bad=await readPageDiagnosticCapture(new TFormISO(()=>{n++;return false;}),raw,"can",()=>true,x=>notice.push(x));
    if(bad!==null||n||notice.length!==1||!notice[0].includes("CAN"))throw Error("unsafe preflight");
})()`,objBrowserContext).then(()=>console.log("6.4.0 passive exact page plans, idle tabs, per-section timestamps and bounded sensor history, old/new replay and invalid pointer guard passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    const raw=objLegacyFirmware,sim=createDiagnosticSimulator(raw),ini=parseIni("");
    let state={strState:"closed"},calls=[],caps=[],gate=null,signal=null,hold=false,fail=false,nBusy=0,nMax=0;
    const prepare=()=>{hold=true;return new Promise(r=>signal=r);};
    const link={View:()=>state,Baudrate:()=>true,
        Open:async()=>{state={strState:"open"};return true;},
        Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
        Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
        Command:async(c,o,a,s)=>{
            nMax=Math.max(nMax,++nBusy);calls.push([c,o[2]*256+o[3],s]);
            try{if(hold){hold=false;await new Promise(r=>{gate=r;signal();});gate=null;}if(fail)return false;return await sim(c,o,a,s);}
            finally{nBusy--;}
        }};
    const live=new TLiveDiagnostic(link,()=>{},d=>caps.push(d),100000),settle=async p=>{await p;await Promise.resolve();await Promise.resolve();};
    async function execute(){const t=live.T1;clearTimeout(t.nTimer);t.nTimer=null;t.Execute();await settle(t.objPending);}
    try{
        await live.Start(100000,10,ini,false,true);await settle(live.T1.objPending);live.T2.Execute();
        if(!live.bFullFrozen||!live.objCapture.SensorRead||!live.T1.Terminated)throw Error("startup");
        const base=live.objCapture,nBase=calls.length,ready=prepare();
        live.SetPagePollMode("sensors");
        if(!live.StartPagePoll()||live.StartPagePoll()||live.ReadFull()||live.ReadSensors()||live.StartSensorOsc()||live.ResumeActive())throw Error("exclusivity");
        await ready;
        const pending=live.T1.objPending;
        live.SetPagePollMode("can");gate();await settle(pending);live.T2.Execute();
        if(live.objCapture!==base||live.objPagePollBase!==base||calls.length!==nBase+ECUSensorReadPlan(base).length)
            throw Error("obsolete page published");
        const count=calls.length;
        await execute();live.T2.Execute();
        if(live.objCapture.CANRead===base.CANRead||live.objCapture.SensorRead!==base.SensorRead||
            live.objCapture.RAMConfig!==base.RAMConfig||calls.length!==count+ECUCANReadPlan(base).length)
            throw Error("fresh CAN publication");
        live.SetPagePollMode("idle");const idleCount=calls.length;await execute();live.T2.Execute();
        if(calls.length!==idleCount+1||calls.at(-1)[0]!==0x6d||!live.strKeepAliveAt||!live.PausePagePoll())throw Error("idle page keepalive / pause");
        live.T2.Execute();
        if(!live.bFullFrozen||live.strPagePollState!=="idle"||!live.T1.Terminated)throw Error("paused idle");
        live.SetPagePollMode("errors");const awaited=prepare();if(!live.StartPagePoll())throw Error("restart");
        await awaited;const inFlight=live.T1.objPending;
        if(!live.PausePagePoll()||live.ReadFull())throw Error("pause in flight reservation");
        gate();await settle(inFlight);live.T2.Execute();
        if(live.strPagePollState!=="idle"||!live.bFullFrozen||!live.objCapture.activeErrorsCapturedAt||
            live.objCapture.RAMConfig!==base.RAMConfig||nMax!==1)throw Error("pause commit or concurrency");
        // Stop while a serial read is pending: no later group or screen publish.
        const lateReady=prepare();live.SetPagePollMode("sensors");live.StartPagePoll();await lateReady;
        const late=live.T1.objPending,n=caps.length,k=calls.length;
        await live.Stop();gate();await late.catch(()=>{});await Promise.resolve();
        if(live.objCapture||live.strPagePollState!=="idle"||calls.length!==k||caps.length!==n||nMax!==1)
            throw Error("late stop");
        await live.Start(100000,10,ini,false,true);await settle(live.T1.objPending);live.T2.Execute();
        live.SetPagePollMode("errors");fail=true;live.StartPagePoll();
        await live.T1.objPending.catch(()=>{});for(let i=0;i<100&&live.strState!=="idle";i++)await Promise.resolve();
        if(live.strState!=="idle"||live.objCapture||!live.strError||nMax!==1)throw Error("failure did not close");
    }finally{if(gate)gate();await live.Stop();}
})()`,objBrowserContext).then(()=>console.log("6.4.0 physical T1/T2 page switch discards obsolete batch, exclusive serial reads, pause/resume, idle pages, stop and failure passed")).catch(e=>{console.error(e);process.exitCode=1;});

// Actual UI wiring, extracted from UI.js as in the preceding live UI tests.
vm.runInContext(`(async()=>{
    const raw=objLegacyFirmware,cmd=createDiagnosticSimulator(raw),map=new Map(),handlers=new Map();
    const $=id=>{if(!map.has(id))map.set(id,{value:"",disabled:false,textContent:"",checked:false,style:{}});return map.get(id);};
    const nodes=new Map(),elCurrent={querySelector:q=>{const id=q.match(/data-component="([^"]+)"/)[1];if(!nodes.has(id)){const input={checked:false,disabled:false};nodes.set(id,{querySelector:()=>input,style:{},disabled:false});}return nodes.get(id);}};
    const doc={hidden:false,addEventListener(){}},registry={register:(f,n,fn)=>handlers.set(f+"."+n,fn)};
    let state={strState:"closed",Com_Connected_F:false},stateFn=()=>{},nApply=0,nRestore=0,calls=[];
    const api=Function("$","elCurrent","document","EventRegistry","ViewUSBComLink","Com_Baudrate","Com_Init","Com_InitBlock","Com_Close","Com_Link_Command","onApply","onRestore",
        'let strCurrent="Form1",objIni=parseIni(""),objRawSnapshot=null,objLiveCaptureForReview=null,nSnapshotGeneration=0,objErrorForm={objData:{}},bSerialAvailable=true,bUSBReadBusy=false,fnRefreshLiveUI=()=>{},fnChoicePortShow=()=>{},fnLiveUSBState=()=>{};'+
        'const usbState=s=>fnLiveUSBState(s),usbClear=()=>{},status=()=>{},fnRefreshSKUReview=()=>{},stopDiagnosticCycle=()=>{},refreshMainDiagnostic=()=>{},lifecycle=()=>{};'+
        'function synchronizeConfiguration(d,b){onApply(d,b);return onRestore;}function show(){strCurrent=$("forms").value;if(strCurrent==="ChoicePort")fnChoicePortShow();fnUpdateLivePage();fnRefreshLiveUI();}'+strLiveUI+
        ';return {objLive,getData:()=>objErrorForm.objData,select:(page,el)=>{strMainPage=page;if(el)pageOverlays.set(page,el);fnUpdateLivePage();}};');
    const set=s=>{state={...state,...s};stateFn(state);};
    $("usbBaud").value="100000";$("usbCode").value="10";$("errorTag").value="0";
    const ret=api($,elCurrent,doc,registry,()=>state,()=>true,
        async o=>{stateFn=o.fnState;set({strState:"open"});return true;},
        async()=>{set({strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification});return true;},
        async()=>{set({strState:"closed",Com_Connected_F:false,objIdent:null});return true;},
        async(c,o,a,s)=>{calls.push([c,o[2]*256+o[3]]);return cmd(c,o,a,s);},
        ()=>nApply++,()=>nRestore++);
    const wait=async f=>{for(let i=0;i<1500;i++){if(f())return;await new Promise(r=>setTimeout(r,2));}throw Error("page UI "+ret.objLive.strError);};
    const live=ret.objLive;
    try{
        handlers.get("Form1.BtnStartClick")();
        handlers.get("ChoicePort.Button1Click")();
        handlers.get("Form1.BtnStartClick")();
        await wait(()=>live.bFullFrozen&&!live.T1.objPending);
        if($("livePageStart").disabled||!$("livePagePause").disabled||nApply!==1)throw Error("start gate");
        const btn={},msg={},nested={dataset:{activePage:"TabSheet6"}};
        const overlay={querySelector:q=>q.includes("PageControl3")?nested:q==="[data-live-page-poll]"?btn:q===".overlay-status"?msg:null};
        ret.select("TabSheet4",overlay);
        if(live.strPagePollMode!=="sensors"||btn.disabled||btn.textContent!=="Опрос вкладки")throw Error("sensor mode on overlay");
        $("livePageStart").onclick();const p=live.T1.objPending;await p;await Promise.resolve();live.T2.Execute();
        if(live.strPagePollState!=="running"||$("livePagePause").disabled||!$("liveFull").disabled||!$("liveSave").disabled||
            !ret.getData().bCapturedSensors||btn.textContent!=="Пауза опроса"||!msg.textContent.includes("Датчики колёс")||nApply!==1)
            throw Error("running UI state");
        nested.dataset.activePage="TabSheet7";ret.select("TabSheet4",overlay);
        if(live.strPagePollMode!=="can"||!$("liveStatus").textContent.includes("Body Controller"))throw Error("nested page changed");
        $("livePagePause").onclick();await wait(()=>live.bFullFrozen);
        if($("liveSave").disabled||$("liveMeasurements").disabled||!$("livePagePause").disabled||nRestore)throw Error("pause enables manual");
        ret.select("OscPage");if(live.strPagePollMode!=="idle")throw Error("offline page idle");
        handlers.get("Form1.BtnStopClick")();await wait(()=>live.strState==="idle");
        if(nRestore!==1||!$("livePageStart").disabled||!$("livePagePause").disabled||ret.getData().bCapturedFull)throw Error("stop reset");
    }finally{await live.Stop();}
})()`,objBrowserContext).then(()=>console.log("6.4.0 actual live UI start/pause buttons, overlay nested modes, passive status, manual gate and configuration restore passed")).catch(e=>{console.error(e);process.exitCode=1;});

// 6.4.1 — a frozen capture remains immutable while T1 periodically sends
// the existing Moto_ReadActiveErrors command. No independent serial worker.
vm.runInContext(`(async()=>{
    const raw=objLegacyFirmware,sim=createDiagnosticSimulator(raw),ini=parseIni("");
    let state={strState:"closed"},calls=[],caps=[],gate=null,signal=null,hold=false,fail=false,nBusy=0,nMax=0;
    const prepare=()=>{hold=true;return new Promise(r=>signal=r);};
    const link={View:()=>state,Baudrate:()=>true,
        Open:async()=>{state={strState:"open"};return true;},
        Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
        Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
        Command:async(c,o,a,s)=>{
            nMax=Math.max(nMax,++nBusy);calls.push([c,o[2]*256+o[3],s]);
            try{if(hold){hold=false;await new Promise(r=>{gate=r;signal();});gate=null;}
                if(fail)return false;return await sim(c,o,a,s);}
            finally{nBusy--;}
        }};
    const live=new TLiveDiagnostic(link,()=>{},d=>caps.push(d),100000,12);
    const wait=async(fn,n=3000)=>{for(let i=0;i<n;i++){if(fn())return;await new Promise(r=>setTimeout(r,2));}throw Error("keepalive wait "+live.strError);};
    const settle=async p=>{await p;await Promise.resolve();await Promise.resolve();};
    const first=(await (async()=>{await live.Start(100000,10,ini,false,true);await settle(live.T1.objPending);live.T2.Execute();return live.objCapture;})());
    try{
        if(!live.bFullFrozen||!live.T1.Terminated||live.nKeepAliveTimer===null||!first)throw Error("keepalive not scheduled");
        const n=calls.length,nCaps=caps.length,nCycle=live.T1.ThreadCounter;
        await wait(()=>live.nKeepAliveCount>=3&&!live.T1.objPending);
        if(calls.length!==n+live.nKeepAliveCount||calls.slice(n).some(x=>x[0]!==0x6d)||
            live.objCapture!==first||caps.length!==nCaps||live.T1.ThreadCounter!==nCycle||
            !live.T1.Terminated||!live.strKeepAliveAt||nMax!==1)throw Error("frozen capture or keepalive framing");
        // Hold a keepalive read in flight: all manual transfer actions are gated.
        const ready=prepare();await ready;
        const pending=live.T1.objPending;
        if(!live.bKeepAliveBusy||live.ReadFull()||live.ReadComplete()||live.ReadSensors()||live.StartSensorOsc()||live.ResumeActive()||live.StartPagePoll())
            throw Error("manual read overlapped keepalive");
        gate();await settle(pending);
        if(!live.ReadSensors()||live.nKeepAliveTimer!==null)throw Error("manual acquisition did not own timer");
        const m=calls.length;await settle(live.T1.objPending);live.T2.Execute();
        const fresh=live.objCapture;
        if(calls.length!==m+ECUSensorReadPlan(first).length||fresh.SensorRead===first.SensorRead||
            fresh.RAMConfig!==first.RAMConfig||!live.bFullFrozen||live.nKeepAliveTimer===null)throw Error("manual read / reschedule");
        // Page polling on an offline tab maintains link via T1, not timer.
        live.SetPagePollMode("idle");if(!live.StartPagePoll()||live.nKeepAliveTimer!==null)throw Error("page ownership");
        const p=calls.length;await settle(live.T1.objPending);
        if(calls.length!==p+1||calls.at(-1)[0]!==0x6d||live.objCapture!==fresh||live.bKeepAliveBusy)
            throw Error("idle page keepalive");
        if(!live.PausePagePoll())throw Error("pause");live.T2.Execute();
        if(!live.bFullFrozen||live.nKeepAliveTimer===null||live.objCapture!==fresh)throw Error("pause reschedule");
        // Stopping during keepalive cancels timer, forbids any later publish.
        const lateReady=prepare();await lateReady;const late=live.T1.objPending,k=calls.length,j=caps.length;
        await live.Stop();gate();await late.catch(()=>{});await Promise.resolve();
        await new Promise(r=>setTimeout(r,30));
        if(live.objCapture||live.nKeepAliveTimer!==null||live.nKeepAliveCount||calls.length!==k||caps.length!==j||nMax!==1)
            throw Error("late keepalive after stop");
        // Reconnect: a failed keepalive closes the link, no automatic retry.
        await live.Start(100000,10,ini,false,true);await settle(live.T1.objPending);live.T2.Execute();
        const nFail=calls.length;fail=true;
        await wait(()=>live.strState==="idle");
        if(live.objCapture||live.nKeepAliveTimer!==null||calls.length!==nFail+1||!live.strError||
            state.strState!=="closed"||nMax!==1)throw Error("failed keepalive did not close");
    }finally{if(gate)gate();await live.Stop();}
})()`,objBrowserContext).then(()=>console.log("6.4.1 frozen keepalive preserves JSON and cycle count, serialized manual/page reads, pause and disconnect/failure passed")).catch(e=>{console.error(e);process.exitCode=1;});

// Verify the exact physical frame for both the ordinary reply and echo-only
// failure. Link_Unit's original timeout and no-retry semantics stay intact.
vm.runInContext(`(async()=>{
    ${objBrowserContext.strUSBMock}
    for(const bEchoOnly of [false,true]){
        const p=mockPort((a,p)=>{
            if(a[0]===0x72){p.emit(a);p.emit([0x55,0x97,0x11]);return;}
            if(a.join(",")!=="109,0")throw Error("unexpected keepalive write "+a);
            p.emit(a);
            if(!bEchoOnly)p.emit([...Array(26).fill(0x12),0x80]);
        });
        const l=makeLink(p,{nTimeout:60});
        await l.open();
        try{
            if(!await l.initBlock(10,parseIni(""),true)||l.ViewState().objIdent.Tip_Block!==6)throw Error("initial identification");
            // Give the outer test wrapper extra time: the full suite runs many
            // concurrent synthetic reads on one event loop; the native mock's
            // 60 ms LinkRead deadline remains unchanged.
            const iso=new TFormISO((...a)=>l.command(...a),30000);
            let err="",at;
            try{at=await readDiagnosticKeepAlive(iso);}catch(e){err=e.message;}
            if(p.writes.length!==2||p.writes[0].join(",")!=="114,2"||p.writes[1].join(",")!=="109,0")
                throw Error("exact keepalive frame");
            if(bEchoOnly){
                if(!err||!p.closed||l.Com_Connected_F||
                    !l.ViewState().strError.includes("LinkRead: тайм-аут (получено 2/29 байт: 6D 00)"))
                    throw Error("echo-only expected fail-closed: "+err+" / "+JSON.stringify(l.ViewState())+" / "+p.closed);
            }else if(err||!Number.isFinite(Date.parse(at))||!l.Com_Connected_F)throw Error("ordinary keepalive reply "+err);
        }finally{await l.close();}
    }
})()`,objBrowserContext).then(()=>console.log("6.4.1 exact 6D 00 keepalive wire exchange, echo-only timeout and no automatic retry passed")).catch(e=>{console.error(e);process.exitCode=1;});

// 6.5.0 — sensor scheduling is based on duration, not an additional fixed delay.
vm.runInContext(`{
    const t=new TSensorCycleTiming(),check=(b,s)=>{if(!b)throw Error(s);};
    check(sensorCycleDelay(250,120)===130&&sensorCycleDelay(250,300)===20&&sensorCycleDelay(200,181)===20,"sensor gap");
    check(t.Record(0,130,250)===120&&t.View().nHz===null,"first timing");
    check(t.Record(250,370,250)===130&&t.View().nActualPeriod===240&&Math.abs(t.View().nHz-1000/240)<1e-9,"measured rate");
    check(t.Record(500,800,250)===20&&t.View().nOverruns===1&&t.View().nMaxDuration===300,"overrun");
    for(let i=0;i<9;i++)t.Record(1000+i*250,1120+i*250,250);
    check(t.View().nActualPeriod===250&&t.View().nHz===4&&t.View().nFrames===12,"rolling 8 periods");
    t.Reset();check(t.View().nFrames===0&&t.View().nHz===null&&t.View().nOverruns===0,"timing reset");
    let rejected=0;for(const [p,d] of [[249,100],[250,-1],[250,NaN]])try{sensorCycleDelay(p,d);}catch(_){rejected++;}
    check(rejected===3,"invalid periods");
}`,objBrowserContext);
console.log("6.5.0 target period, minimum gap, rolling measured rate, overruns and reset passed");

vm.runInContext(`{
    const Form1=new TForm1();
    const d=loadDiagnosticSnapshot(objLegacySensorOsc,parseIni(""));
    Form1.objData=d;
    const offline=Form1.SensOsc();
    if(offline.objSweep||offline.nFrames!==12)throw Error("offline sweep");
    d.bLiveSensorSweep=true;
    const live=Form1.SensOsc();
    if(live.objSweep.nCapacity!==256||live.objSweep.nFrames!==12||live.objSweep.nMax!==512||
        JSON.stringify(live.arrSeries)!==JSON.stringify(offline.arrSeries))throw Error("live fixed scale and unchanged history");
    const osc={nFrames:256,arrSeries:[{nChannel:1,arrValues:Array.from({length:256},(_,i)=>i)}]};
    for(const [dropped,sweep,nVisible] of [[0,1,256],[1,2,1],[255,2,255],[256,2,256],[257,3,1]]){
        const v=BuildSensorLiveSweep(osc,dropped);
        if(v.nSweep!==sweep||v.nFrames!==nVisible||v.arrSeries[0].arrValues.length!==nVisible||
            v.arrSeries[0].arrValues[0]!==256-nVisible||v.arrSeries[0].arrValues.at(-1)!==255||osc.arrSeries[0].arrValues.length!==256)
            throw Error("fixed sweep boundary "+dropped);
    }
    const selected=Form1.SensOsc([false,true,true,true,true,true]);
    if(selected.objSweep.arrSeries.length>=live.objSweep.arrSeries.length)throw Error("channel selection");
    if(BuildSensorLiveSweep(osc,-1)!==null||BuildSensorLiveSweep({nFrames:0,arrSeries:[]},0)!==null)throw Error("invalid sweep input");
}`,objBrowserContext);
console.log("6.5.0 live fixed sweep, wrap, selection, offline compatibility and full history passed");

vm.runInContext(`(async()=>{
    const raw=objLegacySensorOsc,sim=createDiagnosticSimulator(raw),ini=parseIni(""),plan=ECUSensorReadPlan(raw);
    let state={strState:"closed"},nClock=0,nLatency=25,calls=[],nBusy=0,nMax=0;
    const link={View:()=>state,Baudrate:()=>true,
        Open:async()=>{state={strState:"open"};return true;},
        Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
        Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
        Command:async(c,o,a,s)=>{
            nMax=Math.max(nMax,++nBusy);calls.push([c,o[2]*256+o[3],s]);
            try{if(s==="SensorRead")nClock+=nLatency;return await sim(c,o,a,s);}finally{nBusy--;}
        }};
    const live=new TLiveDiagnostic(link,()=>{},()=>{},100000,100000,250,()=>nClock);
    const settle=async()=>{await live.T1.objPending;await Promise.resolve();await Promise.resolve();live.T2.Execute();};
    const next=async(nWait)=>{clearTimeout(live.T1.nTimer);live.T1.nTimer=null;nClock+=nWait;live.T1.Execute();await settle();};
    const timing=()=>live.ViewState().objSensorTiming,check=(b,s)=>{if(!b)throw Error(s+" "+live.strError);};
    try{
        await live.Start(100000,10,ini,false,true);await settle();
        check(live.bFullFrozen,"frozen");const base=live.objCapture;calls=[];
        check(live.StartSensorOsc()&&!live.SetSensorPeriod(500),"start sensor / locked period");
        await settle();
        check(timing().nDuration===150&&timing().nFrames===1&&timing().nNextDelay===100&&timing().nHz===null&&live.T1.nIntervalMs===100,"first sensor cycle");
        live.SetPagePollMode("sensors");live.SetPagePollMode("can");
        check(timing().nFrames===1,"dedicated stream unaffected by tab navigation");
        await next(100);
        check(timing().nFrames===2&&timing().nActualPeriod===250&&timing().nHz===4&&calls.length===2*plan.length,"second cycle");
        nLatency=50;await next(100);
        check(timing().nOverruns===1&&timing().nDuration===300&&live.T1.nIntervalMs===20&&nMax===1&&
            calls.length===3*plan.length&&calls.every(x=>x[0]===0x6f&&x[2]==="SensorRead")&&live.objCapture.RAMConfig===base.RAMConfig,"overrun and sequential complete batches");
        check(live.PauseSensorOsc(),"pause");live.T2.Execute();
        check(live.bFullFrozen&&live.nKeepAliveTimer!==null&&timing().nFrames===3,"paused retained rate");
        check(live.SetSensorPeriod(500)&&timing().nFrames===0,"select period");
        nLatency=25;check(live.StartSensorOsc(),"resume");await settle();
        check(timing().nFrames===1&&timing().nDuration===150&&timing().nHz===null&&live.T1.nIntervalMs===350&&live.objCapture.SensorHistory.arrFrames.length===3,"resume history");
        check(live.PauseSensorOsc(),"pause again");live.T2.Execute();
        live.SetPagePollMode("sensors");
        check(live.StartPagePoll()&&!live.SetSensorPeriod(200),"page sensor period lock");await settle();
        check(timing().nFrames===1&&live.T1.nIntervalMs===350,"page sensor timing");
        live.SetPagePollMode("idle");check(timing().nFrames===0,"mode reset");
        const n=calls.length;await next(350);
        check(calls.length===n+1&&calls.at(-1)[0]===0x6d&&live.T1.nIntervalMs===100000,"idle keepalive unchanged");
        check(live.PausePagePoll(),"page pause");live.T2.Execute();
        check(live.bFullFrozen&&live.ClearSensorOsc(),"clear");live.T2.Execute();
        check(!live.objCapture.SensorHistory&&timing().nFrames===0,"clear reset");
    }finally{await live.Stop();}
    check(timing().nFrames===0&&live.nKeepAliveTimer===null,"stop reset");
})()`,objBrowserContext).then(()=>console.log("6.5.0 simulated T1 sensor period, sequential batches, overrun, pause, resume, page modes and keepalive passed")).catch(e=>{console.error(e);process.exitCode=1;});

// 6.6.0 — original Moto_OscFrame: count byte on both profiles,
// fixed response sizes, no new arbitrary selectors or secondary CPU.
vm.runInContext(`{
    for(const [tip,n,tx,rx] of [[6,20,2,23],[8,24,15,40],[9,24,15,40],[10,24,15,40]]){
        const a=Array(257).fill(255);a[2]=n;
        const p=comRequest(0x63,a,tip),r=Array.from({length:n},(_,i)=>i+1);
        if(p.bufRequest.length!==tx||p.bufRequest[0]!==0x63||p.bufRequest[1]!==n||
            p.bufRequest.slice(2).some(Boolean)||p.nReceive!==n||p.bufRequest.length+n+1!==rx||
            comResponse(p.bufRequest,[...p.bufRequest,...r,0x80],n).join(",")!==[...r,0x80].join(","))
            throw Error("OscRead exact frame "+tip);
        for(const [c,b,t] of [[0x63,[0,0,n-1],tip],[0x63,[0,0,n===20?24:20],tip],
            [0x62,a,tip],[0xe3,a,tip],[0x63,a,7],[0x63,[],tip]]){
            let bad=false;try{comRequest(c,b,t);}catch(_){bad=true;}if(!bad)throw Error("OscRead unsafe request");
        }
    }
}`,objBrowserContext);
console.log("6.6.0 Delphi 63 14 / 63 18 frame lengths, exact payload and narrow command allowlist passed");

vm.runInContext(`(async()=>{
    ${objBrowserContext.strUSBMock}
    for(const [keys,ini,n] of [[[85,151,17],parseIni(""),20],[[85,70,24],parseIni(""),24]]){
        for(const kind of ["ok","short","echo","extra"]){
            const p=mockPort((a,p)=>{
                if(a[0]===0x72){p.emit(a);p.emit(keys);return;}
                if(a[0]!==0x63||a.length!==(n===20?2:15)||a[1]!==n||a.slice(2).some(Boolean))
                    throw Error("incorrect monitor TX");
                const all=[...a,...Array.from({length:n},(_,i)=>i+20),0x80];
                if(kind==="short")all.pop();if(kind==="echo")all[1]=0;if(kind==="extra")all.push(0);
                p.emit(all.slice(0,1));p.emit(all.slice(1,7));p.emit(all.slice(7));
            });
            const l=makeLink(p,{nTimeout:1000});await l.open();
            try{
                if(!await l.initBlock(10,ini,true))throw Error("OscRead init "+l.ViewState().strError);
                const a=new Uint8Array(257).fill(77),o=new Uint8Array(257);
                o[2]=n===20?24:20;
                if(await l.command(0x63,o,a)||p.writes.length!==1||!l.ViewState().Com_Connected_F)
                    throw Error("wrong count reached COM");
                o[2]=n;
                if(kind==="ok"){
                    const iso=new TFormISO((...a)=>l.command(...a));
                    const x=await iso.OscRead(n);
                    if(x.length!==n||x[0]!==20||x[n-1]!==19+n||p.writes.length!==2)
                        throw Error("decoded monitor bytes");
                    if(await l.command(0x62,o,a)||p.writes.length!==2)throw Error("monitor write transmitted");
                }else if(await l.command(0x63,o,a)||a.some(v=>v!==77)||l.ViewState().Com_Connected_F)
                    throw Error("invalid monitor reply committed "+kind);
            }finally{await l.close();}
            if(!p.closed||p.lastReadStream?.locked||p.writable.locked)throw Error("monitor port not closed");
        }
    }
})()`,objBrowserContext).then(()=>console.log("6.6.0 real Web Serial adapter mock: both monitor profiles, fragmented frame, invalid replies, write guard and cleanup passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`{
    const p=new TOscRecording(),sel=Array(24).fill(true),colors=arrOscColors;
    for(const n of [20,24]){
        p.Reset();p.Begin(n);
        for(let i=0;i<600;i++){
            p.Append(Array(n).fill(i%256),i*100,i*100+20);
            if(i===598&&p.View(sel,colors,"running",false).arrSweep.length!==599)throw Error("last sweep sample");
        }
        let v=p.View(sel,colors,"running",false);
        if(v.arrSweep.length!==1||v.nTotal!==600||v.arrChannels.filter(c=>c.Available).length!==n||
            v.arrCaptions[n-1]!==String(599%256)||p.arrFrames[0].TimerSynch!==0)throw Error("osc sweep wrap");
        p.ClearSweep();if(p.View(sel,colors,"running",false).arrSweep.length||p.arrFrames.length!==600)
            throw Error("scope clear altered recording");
        p.Append(Array(n).fill(7),62000,62020);sel[0]=false;
        v=p.View(sel,colors,"idle",true);
        if(v.arrSweep.length!==1||v.arrCaptions[0]||v.arrCaptions[1]!=="7"||v.nTimestamp!==62000)
            throw Error("selection or actual pause time");
        const buf=p.Export(),d=decodeRoadRecording(buf,n),off=new OscPlayback(()=>0);
        off.Load(d.arrFrames,d.NumberOsc);
        if(d.nMarker!==undefined||d.NumberOsc!==n||d.arrFrames.length!==601||
            d.arrFrames[0].TimerSynch!==0||d.arrFrames.at(-1).TimerSynch!==62000||d.arrFrames.at(-1).Osc[n-1]!==7)
            throw Error("native export round-trip");
        let failed=0;
        for(const [a,b,c] of [[Array(n-1).fill(1),62100,62120],[Array(n).fill(256),62100,62120],[Array(n).fill(0),1,2]])
            try{p.Append(a,b,c);}catch(_){failed++;}
        if(failed!==3||p.arrFrames.length!==601)throw Error("invalid frame changed recording");
        p.arrFrames.length=nOscLiveLimit;
        try{p.Append(Array(n).fill(0),62100,62120);throw Error("capacity not enforced");}catch(e){if(e.message==="capacity not enforced")throw e;}
        sel[0]=true;
    }
    p.Reset();if(p.NumberOsc||p.arrFrames.length||p.strStartedAt!==null)throw Error("record reset");
    if(liveOscNumber(objLegacySensorOsc)!==20||liveOscNumber(objFullSensorOsc)!==24||
        liveOscNumber({version:2,objIdentification:{Tip_Block:6}})!==0)throw Error("profile gate");
}`,objBrowserContext);
console.log("6.6.0 OscBox 599-frame wrap, independent trace clear, byte selection, recording limit and native 20/24-channel BIN round-trip passed");

vm.runInContext(`(async()=>{
    for(const raw of [objLegacyFirmware,objFullFirmware]){
        const sim=createDiagnosticSimulator(raw),ini=parseIni(""),n=liveOscNumber(raw);
        let state={strState:"closed"},nClock=0,nPackets=0,nBusy=0,nMax=0,calls=[],caps=[],gate=null,enter=null,fail=false;
        const link={View:()=>state,Baudrate:()=>true,
            Open:async()=>{state={strState:"open"};return true;},
            Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
            Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
            Command:async(c,o,a,s)=>{
                nMax=Math.max(nMax,++nBusy);calls.push([c,o[2],s]);
                try{
                    if(c!==0x63)return await sim(c,o,a,s);
                    if(s!=="OscRead"||o[2]!==n)throw Error("wrong monitor request");
                    if(enter){const cb=enter;enter=null;await new Promise(r=>{gate=r;cb();});gate=null;}
                    nPackets++;nClock+=30;
                    if(fail)return false;
                    for(let i=1;i<=n;i++)a[i]=(i+nPackets)&255;
                    return true;
                }finally{nBusy--;}
            }};
        const live=new TLiveDiagnostic(link,()=>{},d=>caps.push(d),100000,100000,250,()=>nClock);
        const settle=async()=>{await live.T1.objPending;await Promise.resolve();await Promise.resolve();live.T2.Execute();};
        const next=()=>{clearTimeout(live.T1.nTimer);live.T1.nTimer=null;nClock+=70;live.T1.Execute();};
        const until=async f=>{for(let i=0;i<3000;i++){if(f())return;await new Promise(r=>setTimeout(r,2));}throw Error("OscRead wait "+live.strError);};
        const check=(x,s)=>{if(!x)throw Error(s+" "+live.strError);};
        try{
            await live.Start(100000,10,ini,false,true);await settle();
            check(live.bFullFrozen&&live.CanStartOscRead(),"full base");
            const base=live.objCapture,nCaps=caps.length;calls=[];
            check(live.StartOscRead()&&!live.StartOscRead()&&!live.ReadFull()&&!live.StartSensorOsc()&&!live.StartPagePoll()&&
                !live.ReadSensors()&&!live.ResumeActive()&&!live.ExportOscRecording()&&!live.ClearOscRecording(),"exclusive monitor");
            await settle();
            check(live.T1.nIntervalMs===70&&live.objOscRecording.arrFrames.length===1&&calls.length===1&&
                live.objCapture===base&&caps.length===nCaps&&live.nKeepAliveTimer===null,"first monitor frame");
            const entered=new Promise(r=>enter=r);next();await entered;
            check(live.PauseOscRead()&&live.strOscState==="pausing"&&!live.bFullFrozen&&!live.ExportOscRecording(),"in-flight pause");
            live.nKeepAliveInterval=15;gate();await settle();
            check(live.bFullFrozen&&live.strOscState==="idle"&&live.objOscRecording.arrFrames.length===2&&
                live.objOscRecording.arrFrames[1].TimerSynch===100&&live.nKeepAliveTimer!==null&&caps.length===nCaps,"complete final frame");
            await until(()=>live.nKeepAliveCount>=1&&!live.T1.objPending);
            check(calls.at(-1)[0]===0x6d&&live.objCapture===base&&nMax===1,"pause keepalive");
            live.nKeepAliveInterval=100000;nClock+=120000;
            check(live.StartOscRead(),"resume");await settle();
            check(live.objOscRecording.arrFrames.length===3&&live.objOscRecording.arrFrames[2].TimerSynch>120000,
                "resume actual gap");
            check(live.ClearOscSweep()&&live.objOscRecording.arrFrames.length===3&&live.objOscRecording.nSweepStart===3,"clear graph only");
            check(live.PauseOscRead(),"between-frame pause");live.T2.Execute();
            const r=live.ExportOscRecording();
            check(r.strFileName.includes(n+"ch")&&decodeRoadRecording(r.bufData,n).arrFrames.length===3,"paused export");
            // Late response after Stop is never appended, but the completed
            // record is retained for explicit export.
            const entered2=new Promise(r=>enter=r);check(live.StartOscRead(),"last start");await entered2;
            const pending=live.T1.objPending;await live.Stop();gate();await pending;await Promise.resolve();
            check(live.objOscRecording.arrFrames.length===3&&live.ExportOscRecording()&&!live.objCapture&&nMax===1,"stop retention");
            await live.Start(100000,10,ini,false,true);await settle();
            check(live.objOscRecording.arrFrames.length===0&&live.CanStartOscRead(),"new-session reset");
            fail=true;check(live.StartOscRead(),"failed frame start");await until(()=>live.strState==="idle");
            check(live.objOscRecording.arrFrames.length===0&&!live.ExportOscRecording()&&live.strError.includes("OscRead"),"failed frame stop");
        }finally{if(gate)gate();await live.Stop();}
    }
})()`,objBrowserContext).then(()=>console.log("6.6.0 T1/T2 monitor exclusivity, immutable JSON, final-frame pause, keepalive, resume, export, late stop and failure passed")).catch(e=>{console.error(e);process.exitCode=1;});

// Exercise production live-panel and OscPage event handlers together, using
// the same canvas/DOM mock that covers the previous local-file renderer.
vm.runInContext(`(async()=>{
    const raw=objLegacyFirmware,sim=createDiagnosticSimulator(raw),Form1=new TForm1();
    const map=new Map(),handlers=new Map(),fields=new Map(),lines=[];
    const $=id=>{if(!map.has(id))map.set(id,{value:"",disabled:false,textContent:"",checked:false,style:{}});return map.get(id);};
    const field=n=>{
        if(!fields.has(n)){
            const input={checked:true,disabled:false};
            fields.set(n,{style:{},textContent:"",input,dataset:{component:n},querySelector:()=>input});
        }
        return fields.get(n);
    };
    const ctx={fillRect(){},beginPath(){},moveTo(x,y){lines.push([x,y]);},lineTo(x,y){lines.push([x,y]);},stroke(){},setLineDash(){},fillText(){}};
    const canvas={width:601,height:256,getContext:()=>ctx},msg={textContent:""},clear={},rewind={};
    const overlay={querySelector(q){
        if(q===".overlay-status")return msg;
        if(q==="[data-live-page-poll]")return null;
        if(q==="[data-osc-action='clear']")return clear;
        if(q==="[data-osc-action='rewind']")return rewind;
        const m=q.match(/data-component="([^"]+)"/);if(!m)return null;
        return m[1]==="OscBox"?canvas:field(m[1]);
    }};
    const elCurrent={querySelector:q=>overlay.querySelector(q)},doc={hidden:false,addEventListener(){}};
    const registry={register:(f,n,fn)=>handlers.set(f+"."+n,fn)};
    let state={strState:"closed",Com_Connected_F:false},stateFn=()=>{},download=null,nOsc=0,nClock=0;
    const draw=Function(strOscRender+";return renderOscilloscope;")();
    const api=Function("Form1","$","elCurrent","document","EventRegistry","ViewUSBComLink","Com_Baudrate","Com_Init","Com_InitBlock","Com_Close","Com_Link_Command","downloadBinary","renderOscilloscope","setInterval","clearInterval",
        'let strCurrent="Form1",objIni=parseIni(""),objRawSnapshot=null,objLiveCaptureForReview=null,nSnapshotGeneration=0,objErrorForm={objData:{}},bSerialAvailable=true,bUSBReadBusy=false,fnRefreshLiveUI=()=>{},fnChoicePortShow=()=>{},fnLiveUSBState=()=>{};'+
        'let fnRefreshOsc,fnPauseOsc,fnClearOsc,fnRewindOsc,fnRefreshSensOsc=()=>{},fnLiveOscView=()=>null,fnLiveOscAction=()=>false;'+
        'const usbState=s=>fnLiveUSBState(s),usbClear=()=>{},status=()=>{},fnRefreshSKUReview=()=>{},stopDiagnosticCycle=()=>{},refreshMainDiagnostic=()=>{},lifecycle=()=>{};'+
        'function synchronizeConfiguration(){return ()=>{}}function show(){strCurrent=$("forms").value;fnRefreshLiveUI();}'+strOscEvents+strLiveUI+
        ';return {objLive,loadOscRecording,fnRefreshOsc,fnPauseOsc,fnClearOsc,fnLiveOscView,pageOverlays};');
    const set=s=>{state={...state,...s};stateFn(state);};
    const ret=api(Form1,$,elCurrent,doc,registry,()=>state,()=>true,
        async opts=>{stateFn=opts.fnState;set({strState:"open"});return true;},
        async()=>{set({strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification});return true;},
        async()=>{set({strState:"closed",Com_Connected_F:false,objIdent:null});return true;},
        async(c,o,a,s)=>{if(c!==0x63)return await sim(c,o,a,s);nOsc++;nClock+=30;for(let i=1;i<=o[2];i++)a[i]=i+nOsc;return true;},
        (name,buf)=>{download={name,buf};},draw,()=>1,()=>{});
    const live=ret.objLive;
    live.nInterval=100000;live.nKeepAliveInterval=100000;live.fnNow=()=>nClock;
    const settle=async()=>{await live.T1.objPending;await Promise.resolve();await Promise.resolve();live.T2.Execute();};
    const check=(x,s)=>{if(!x)throw Error(s+" "+live.strError);};
    try{
        ret.pageOverlays.set("OscPage",overlay);
        const fileFrames=[{TimerSynch:0,Osc:Array(12).fill(42)}];
        ret.loadOscRecording(fileFrames,12);
        check($("liveOscStart").disabled&&!field("Button10").disabled&&!canvas.title.includes("COM"),"offline existing view");
        await live.Start(100000,10,parseIni(""),false,true);await settle();
        check(!$("liveOscStart").disabled&&$("liveOscPause").disabled,"ready control");
        $("liveOscStart").onclick();await settle();
        check($("liveOscStart").disabled&&!$("liveOscPause").disabled&&$("liveOscSave").disabled&&$("liveFull").disabled&&
            $("livePageStart").disabled&&$("liveSensorStart").disabled&&ret.fnLiveOscView()?.NumberOsc===20&&canvas.title.includes("COM")&&
            msg.textContent.includes("20 каналов")&&field("Label56").textContent==="2"&&field("CheckBox341").input.disabled&&
            !field("CheckBox103").input.disabled&&rewind.disabled&&lines.some(([x,y])=>x===1&&y===253),"live controls/canvas");
        field("CheckBox1").input.checked=false;
        handlers.get("Form1.CheckBox1Click")(field("CheckBox1"));
        check(!field("Label56").textContent&&field("Label57").textContent==="3"&&Form1.objOscPlayback.arrFrames===fileFrames,"selection preserves file");
        ret.fnClearOsc();
        check(clear.disabled&&live.objOscRecording.arrFrames.length===1,"graph clear");
        handlers.get("Form1.Button10Click")();live.T2.Execute();
        check(live.bFullFrozen&&!$("liveOscSave").disabled&&field("Button10").textContent==="Paused","Button10 pause");
        $("liveOscSave").onclick();check(download.name.includes("20ch")&&decodeRoadRecording(download.buf,20).arrFrames.length===1,"BIN button");
        $("liveOscOffline").onclick();check(!ret.fnLiveOscView()&&!canvas.title.includes("COM")&&Form1.objOscPlayback.arrFrames===fileFrames,"return to file");
        $("liveOscShow").onclick();check(ret.fnLiveOscView()?.NumberOsc===20,"show recorded COM");
        nClock+=70;handlers.get("Form1.Button10Click")();await settle();
        check(live.objOscRecording.arrFrames.length===2&&!$("liveOscPause").disabled,"Button10 resume");
        ret.fnPauseOsc();live.T2.Execute();
        check(live.bFullFrozen&&live.strOscState==="idle","close overlay pause");
        await live.Stop();check(!$("liveOscSave").disabled&&$("liveOscStart").disabled,"save retained after disconnect");
        $("liveOscSave").onclick();check(decodeRoadRecording(download.buf,20).arrFrames.length===2,"stored COM after disconnect");
        $("liveOscClear").onclick();check($("liveOscSave").disabled&&live.objOscRecording.arrFrames.length===0,"clear recording");
    }finally{await live.Stop();}
})()`,objBrowserContext).then(()=>console.log("6.6.0 actual live panel and OscPage DOM/canvas buttons, selection, file isolation, pause, export and reset passed")).catch(e=>{console.error(e);process.exitCode=1;});

// 6.7.0 — RoadTestBox views the one existing COM recording, keeping local
// review and transport independent. No marker or synthetic frames are added.
vm.runInContext(`{
    const r=new TOscRecording(),v=new TRoadLiveReview();
    for(const n of [20,24]){
        r.Reset();r.Begin(n);
        for(let i=0;i<721;i++)r.Append(Array.from({length:n},(_,j)=>(i+j)%256),i*100,i*100+20);
        v.Update(r,"running");
        let d=v.DrawRoadTest();
        if(v.arrFrames!==r.arrFrames||d.nOffset!==121||d.arrSweep.length!==600||
            d.arrSweep[0]!==r.arrFrames[121]||d.arrSweep.at(-1)!==r.arrFrames.at(-1)||
            d.arrChannels[n-1].Value!==String((720+n-1)%256)||d.arrChannels.filter(c=>c.Available).length!==n)
            throw Error("rolling RoadTest window");
        v.ScrollBar1Change(0);v.RoadTestBoxMouseDown(1,100);v.SetMode("slope");
        if(v.nOffset!==121||v.objCursor||v.objAnchor||v.strMode!=="time")throw Error("running ruler guard");
        v.Update(r,"pausing");if(!v.DrawRoadTest().bAcquiring)throw Error("pending final frame");
        r.Append(Array(n).fill(251),72200,72220);v.Update(r,"idle");
        d=v.DrawRoadTest();
        if(d.nOffset!==0||d.nTotal!==722||d.bAcquiring||d.nMaxOffset!==122||d.nDuration!==72200)throw Error("stop review");
        v.ScrollBar1Change(122);v.RoadTestBoxMouseDown(598,160);v.RoadTestBoxMouseMove(599,120);
        d=v.DrawRoadTest();
        if(d.nDelta!==200||d.arrChannels[0].Value!=="251")throw Error("actual paused timestamp/cursor");
        v.SetMode("slope");v.RoadTestBoxMouseDown(598,160);v.RoadTestBoxMouseMove(599,120);
        if(!Number.isFinite(v.DrawRoadTest().fSlope))throw Error("conditional ruler");
        v.SetTimeStep(100);if(!v.DrawRoadTest().arrMarkers.length)throw Error("markers");
        const f=decodeRoadRecording(r.Export(),n);
        if(f.arrFrames.length!==722||f.arrFrames.at(-1).TimerSynch!==72200||f.arrFrames.at(-1).Osc[0]!==251)throw Error("binary roundtrip");
        v.Update(r,"idle");if(v.nOffset!==122||!v.objAnchor)throw Error("idle refresh preserves ruler");
        v.Update(r,"running");if(v.objAnchor||v.objCursor)throw Error("resume clears cursor");
        r.ClearSweep();v.Update(r,"running");if(v.DrawRoadTest().nTotal!==722)throw Error("Osc sweep does not clear RoadTest");
        r.Reset();v.Update(r,"idle");if(v.DrawRoadTest().nTotal||v.nOffset||v.NumberOsc||v.objAnchor)throw Error("new capture clears old RoadTest");
    }
}`,objBrowserContext);
console.log("6.7.0 COM RoadTest 20/24-channel rolling window, pause/scroll/rulers, time gaps, BIN and capture reset passed");

{
    const src=fs.readFileSync(path.join(__dirname,"../UI.js"),"utf8");
    objBrowserContext.strRoadLiveBridge=src.slice(src.indexOf("        // One transport and one capture"),src.indexOf("        const liveOwned=()=>objLive.strState"));
    vm.runInContext(`(async()=>{
        const Form1=new TForm1(),map=new Map(),handlers=new Map(),fields=new Map(),lines=[];
        const $=id=>{if(!map.has(id))map.set(id,{files:[],value:"",disabled:false,textContent:""});return map.get(id);};
        const field=n=>{
            if(!fields.has(n)){
                const input={checked:true,disabled:false},label={style:{}};
                fields.set(n,{style:{},textContent:"",input,label,dataset:{component:n},
                    querySelector:q=>q===".control-caption"?label:input,setAttribute(k,v){this[k]=v;}});
            }
            return fields.get(n);
        };
        const ctx={fillRect(){},beginPath(){},moveTo(x,y){lines.push([x,y]);},lineTo(x,y){lines.push([x,y]);},stroke(){},setLineDash(){},fillText(){}};
        const canvas={width:600,height:278,getContext:()=>ctx,getBoundingClientRect:()=>({left:100,top:200,width:1200,height:556})};
        const msg={textContent:""},format={},source={options:[{},{}]};
        const overlay={open:true,querySelector(q){
            if(q===".overlay-status")return msg;
            if(q==="[data-road-format]")return format;
            if(q==="[data-road-source]")return source;
            const m=q.match(/data-component="([^"]+)"/);if(!m)return null;
            return m[1]==="RoadTestBox"?canvas:field(m[1]);
        }};
        const pageOverlays=new Map([["RoadTestPage",overlay]]),EventRegistry={register:(f,n,fn)=>handlers.set(f+"."+n,fn)};
        let download=null,nStarts=0,nPauses=0,nClock=0;
        const objLive={
            objOscRecording:new TOscRecording(),objCapture:objLegacyFirmware,strOscState:"idle",bReady:false,
            CanStartOscRead(){return this.bReady&&this.strOscState==="idle";},
            StartOscRead(){if(!this.CanStartOscRead())return false;nStarts++;this.objOscRecording.Begin(20);this.strOscState="running";return true;},
            PauseOscRead(){if(this.strOscState!=="running")return false;nPauses++;this.strOscState="pausing";return true;},
            ExportOscRecording(){return this.strOscState==="idle"&&this.objOscRecording.arrFrames.length?
                {strFileName:"osc-usb-20ch-test.bin",bufData:this.objOscRecording.Export()}:null;}
        };
        const draw=Function(strRoadDraw+";return renderRoadReview")();
        const api=Function("Form1","pageOverlays","renderRoadReview","$","downloadBinary","status","loadOscRecording","stopRoadPlayback","EventRegistry","objLive",
            'let fnRefreshRoadReview,fnLoadRoadFile,fnRoadFormat,fnRoadTimeStep,fnRoadLeave,nRoadLoadGeneration=0,objRoadFile=null;'+
            'let fnRoadLiveModel=()=>null,fnRoadLiveAction=()=>false,fnRoadLiveStatus=()=>null,fnRefreshRoadLive=()=>{};'+
            strRoadEvents+strRoadLiveBridge+
            ';return {fnLoadRoadFile,fnRoadLiveModel,fnRoadLiveAction,fnRefreshRoadReview,fnRefreshRoadLive,fnRoadTimeStep};')
            (Form1,pageOverlays,draw,$,(n,b)=>download={n,b},()=>{},(a=[],n=0)=>Form1.objOscPlayback.Load(a,n),()=>{},EventRegistry,objLive);
        const event=(n,s,e)=>handlers.get("Form1."+n)(s,e);
        const check=(x,s)=>{if(!x)throw Error(s);};
        $("roadOsc").value="12";
        await api.fnLoadRoadFile({name:"local.road",arrayBuffer:async()=>new Uint8Array(arrRoadMarked24).buffer});
        const local=Form1.objRoadReview.arrFrames;
        check(field("Button6").disabled&&!field("Button7").disabled&&source.value==="file","offline controls");
        objLive.bReady=true;api.fnRefreshRoadLive();
        check(!field("Button6").disabled&&field("Button6").textContent==="Start Test","COM ready");
        event("Button6Click");
        check(nStarts===1&&source.value==="com"&&field("Button6").textContent==="Stop Test"&&field("Button7").disabled&&format.disabled,"start controls");
        for(let i=0;i<605;i++){objLive.objOscRecording.Append(Array(20).fill(i%256),nClock,nClock+20);nClock+=100;}
        api.fnRefreshRoadLive();
        check(field("ScrollBar1").disabled&&field("ScrollBar1").value==="5"&&field("CheckBox13").label.textContent==="92"&&
            msg.textContent.includes("605")&&canvas.title.includes("COM")&&lines.some(([x,y])=>x===599&&y===168),"rolling draw");
        event("RoadTestBoxMouseDown",canvas,{clientX:120,clientY:400});
        check(!api.fnRoadLiveModel().objAnchor,"acquisition ruler guard");
        event("Button7Click");check(!download,"save guarded");
        event("Button6Click");check(nPauses===1&&field("Button6").disabled&&field("Button7").disabled,"pause pending");
        objLive.strOscState="idle";api.fnRefreshRoadLive();
        check(!field("Button7").disabled&&!field("ScrollBar1").disabled&&field("ScrollBar1").value==="0","completed review");
        event("ScrollBar1Change",{value:"5"});
        event("RoadTestBoxMouseDown",canvas,{clientX:120,clientY:400});
        event("RoadTestBoxMouseMove",canvas,{clientX:140,clientY:440});
        check(field("Label70").textContent==="deltaX: 1000 ms"&&field("Label100").textContent==="X: 2500 ms","scaled cursor/time");
        event("Label126Click");check(field("Label126")["aria-pressed"]==="true","ruler mode");
        const step={value:"250"};api.fnRoadTimeStep(step);check(api.fnRoadLiveModel().nTimeStep===250,"step");
        field("CheckBox14").input.checked=false;event("CheckBox22Click",field("CheckBox14"));
        check(!api.fnRoadLiveModel().DrawRoadTest().arrChannels[1].Enabled,"channel");
        event("Button7Click");check(download.n.includes("20ch")&&decodeRoadRecording(download.b,20).arrFrames.length===605,"COM export");
        api.fnRoadLiveAction("source","file");
        check(Form1.objRoadReview.arrFrames===local&&source.value==="file"&&!format.disabled&&field("Label85").textContent==="local.road","file isolation");
        event("Button7Click");check(download.n==="local.road","original file save");
        api.fnRoadLiveAction("source","com");check(api.fnRoadLiveModel().nOffset===5,"COM cursor retained");
        event("Button6Click");api.fnRoadLiveAction("pause");
        check(nStarts===2&&nPauses===2,"resume and overlay close");
        objLive.strOscState="idle";objLive.bReady=false;objLive.objCapture=null;api.fnRefreshRoadLive();
        check(!field("Button7").disabled&&field("Button6").disabled,"post-disconnect export");
        event("Button7Click");check(decodeRoadRecording(download.b,20).arrFrames.length===605,"retained export");
        objLive.objOscRecording.Reset();api.fnRefreshRoadLive();check(field("Button7").disabled&&field("CheckBox13").input.disabled,"reset");
        api.fnRoadLiveAction("source","file");check(Form1.objRoadReview.arrFrames===local&&source.options[1].disabled,"no stale COM and local retained");
    })()`,objBrowserContext).then(()=>console.log("6.7.0 actual RoadTest DOM/canvas and event handlers, source switching, pause/save guards, file isolation and disconnect passed")).catch(e=>{console.error(e);process.exitCode=1;});
}

// 6.8.0 — Delphi COM4 capture: 62 with twelve permuted addresses,
// seventeen zero bytes, echoed 42 bytes + 22, then 63 14 with 20 + 80.
vm.runInContext(`(async()=>{
    const tx=[0x62,0x02,0xeb,0x02,0xef,0x02,0xf3,0x02,0xec,0x02,0xf0,0x02,0xf4,0x02,0xed,0x02,0xf1,0x02,0xf5,0x02,0xee,0x02,0xf2,0x02,0xf6,...Array(17).fill(0)];
    let req;
    const iso=new TFormISO(async(c,o,a,s)=>{
        const p=comRequest(c,o,6,s);req=o.slice();
        if(p.bufRequest.join(",")!==tx.join(",")||p.nReceive!==0||p.bufRequest.length!==42)throw Error("62 exact trace");
        a[1]=0x22;return true;
    });
    await iso.DownLoadCANAddress(0x2eb);
    const reject=(fn)=>{let bad=false;try{fn();}catch(_){bad=true;}if(!bad)throw Error("62 guard");};
    reject(()=>comRequest(0x62,req,8,"DownLoadCANAddress"));
    reject(()=>comRequest(0x62,req,6,"OscRead"));
    reject(()=>comRequest(0x62,req,6));
    for(const i of [4,11,25,26,42]){
        const a=req.slice();a[i]^=1;reject(()=>comRequest(0x62,a,6,"DownLoadCANAddress"));
    }
    const bad=JSON.parse(JSON.stringify(objLegacyFirmware));
    bad.Adress_Ident[59]=0x19;bad.Adress_Ident[60]=0;
    if(canMonitorAvailable(bad)||canMonitorAvailable(objFullFirmware)||!canMonitorAvailable(objLegacyFirmware))throw Error("legacy profile/pointer");
    const exact=JSON.parse(JSON.stringify(objLegacyFirmware));
    exact.Adress_Ident[59]=2;exact.Adress_Ident[60]=0xeb;
    if(CANMonitorAddress(exact)!==0x2eb)throw Error("dynamic pointer");
})()`,objBrowserContext).then(()=>console.log("6.8.0 captured 42-byte 62, dynamic legacy pointer, zero tail and narrow profile/source guards passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    ${objBrowserContext.strUSBMock}
    const sample=[0xc7,1,255,0xfe,0,255,1,255,0x1a,0xd0,255,0x2b,...Array(8).fill(0x50)];
    for(const kind of ["ok","ack","short","echo","extra","frameStatus"]){
        const p=mockPort((a,p)=>{
            if(a[0]===0x72){p.emit(a);p.emit([85,151,17]);return;}
            if(a[0]===0x62){
                if(a.length!==42||a[1]!==2||a[2]!==0xeb||a.slice(25).some(Boolean))throw Error("62 wrong TX");
                const r=[...a,kind==="ack"?0x80:0x22];
                if(kind==="short")r.pop();if(kind==="echo")r[3]^=1;if(kind==="extra")r.push(0);
                p.emit(r.slice(0,14));p.emit(r.slice(14));return;
            }
            if(a.join(",")!=="99,20")throw Error("63 wrong TX");
            p.emit([...a,...sample,kind==="frameStatus"?0x22:0x80]);
        });
        const l=makeLink(p,{nTimeout:1000});await l.open();
        try{
            if(!await l.initBlock(10,parseIni(""),true))throw Error("init "+l.ViewState().strError);
            const iso=new TFormISO((...args)=>l.command(...args),30000);
            let bad=false;
            if(kind==="ok"||kind==="frameStatus"){
                try{await iso.DownLoadCANAddress(0x2eb);}catch(_){bad=true;}
            }else{
                // Test the transport close itself, not the independent outer
                // ISO timeout (which may fire early under parallel test load).
                const o=new Uint8Array(257),a=new Uint8Array(257).fill(77);
                [0,4,8,1,5,9,2,6,10,3,7,11].forEach((n,i)=>{const x=0x2eb+n;o[2+i*2]=x>>>8;o[3+i*2]=x&255;});
                bad=!await l.command(0x62,o,a,"DownLoadCANAddress");
                if(a.some(v=>v!==77))throw Error("bad 62 committed");
            }
            if(kind==="ok"||kind==="frameStatus"){
                if(bad)throw Error("62 ack unexpectedly rejected");
                let bytes;try{bytes=await iso.OscRead(20,true);}catch(_){bad=true;}
                if(kind==="ok"&&(bad||bytes.join(",")!==sample.join(",")||p.writes.length!==3))throw Error("CAN packet");
                if(kind==="frameStatus"&&!bad)throw Error("CAN status accepted");
            }else if(!bad||l.ViewState().Com_Connected_F||p.writes.length!==2)throw Error("bad 62 response not closed "+kind);
        }finally{await l.close();}
        if(!p.closed||p.writable.locked)throw Error("port cleanup");
    }
})()`,objBrowserContext).then(()=>console.log("6.8.0 Web Serial mock: exact captured sequence, fragmented 62 ACK, bad ACK/echo/length, 63 status and closure passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`{
    const r=new TOscRecording(),view=new TCANMonitorView(),sample=[0xc7,1,255,0xfe,0,255,1,255,0x1a,0xd0,255,0x2b,...Array(8).fill(0x50)],
        second=[0x67,0xf1,0,0x98,0xfa,0,8,0x7d,0,0,0,0xfa,...Array(8).fill(0x50)];
    r.Begin(20);r.Append(sample,0,20);r.Append(second,100,120);view.Update(r,"running");
    let d=view.View(false,true,true);
    if(d.nFileTotal!==2||d.arrIDs.length!==2||d.arrSweep[0].join(",")!==sample.slice(0,12).join(",")||d.arrChannels[1].Value!=="241")
        throw Error("raw sample");
    view.SetMode(true);d=view.View(false,true,true);
    if(d.arrChannels.length!==8||d.arrChannels.map(c=>c.Value).join(",")!=="1,0,255,255,255,255,26,43")throw Error("legacy graph mapping");
    view.SelectID(d.arrIDs[1]);d=view.View(false,true,true);
    if(d.arrChannels.map(c=>c.Value).join(",")!=="241,250,125,0,0,0,0,250")throw Error("second ID data");
    view.SetChannel(0,false);if(view.View(false,true,true).arrChannels[0].Value!=="")throw Error("selection");
    view.SetMode(false);
    for(let i=2;i<600;i++)r.Append(sample,i*100,i*100+20);
    view.Update(r,"running");d=view.View(false,true,true);
    if(d.arrSweep.length!==5||d.nFileTotal!==600||d.arrIDs.length!==2)throw Error("595 wrap");
    view.Clear();if(view.View(false,true,true).arrSweep.length||r.arrFrames.length!==600)throw Error("sweep clear");
    r.Append(second,70000,70020);view.Update(r,"idle");
    const bin=exportCANMonitorRecording(r),m=new CANPlayback(()=>0);
    const native=decodeRoad(bin,24);
    m.Load(bin,20);m.CANOsc_Read();
    if(bin.length!==601*28||native[600].TimerSynch!==70000||native[0].TimerSynch!==0||
        native[0].Osc.slice(0,20).join(",")!==sample.join(",")||native[0].Osc.slice(20).some(Boolean)||
        m.arrIDs.join(",")!==view.arrIDs.join(",")||m.View().arrSweep[0].join(",")!==sample.slice(0,12).join(","))
        throw Error("28-byte CAN native round-trip");
    r.Reset();view.Update(r,"idle");if(view.View(false,false,false).nFileTotal||view.arrIDs.length)throw Error("reset");
}`,objBrowserContext);
console.log("6.8.0 captured raw values, Graph D0–D7 and ID filtering, 595 wrap, 20-byte capture / 28-byte file round-trip passed");

vm.runInContext(`(async()=>{
    const raw=objLegacyFirmware,sim=createDiagnosticSimulator(raw);
    let state={strState:"closed"},clock=0,calls=[],nBusy=0,nMax=0,entered=null,release=null,failAck=false,failFrame=false;
    const link={View:()=>state,Baudrate:()=>true,Open:async()=>{state={strState:"open"};return true;},
        Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
        Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
        Command:async(c,o,a,s)=>{
            nMax=Math.max(nMax,++nBusy);calls.push([c,s]);
            try{
                if(c===0x62){
                    comRequest(c,o,6,s);
                    if(o[2]*256+o[3]!==CANMonitorAddress(raw))throw Error("wrong pointer");
                    a[1]=failAck?0x80:0x22;return true;
                }
                if(c!==0x63)return await sim(c,o,a,s);
                if(entered){const f=entered;entered=null;await new Promise(r=>{release=r;f();});release=null;}
                if(failFrame)return false;
                clock+=30;for(let i=1;i<=20;i++)a[i]=s==="CANOsc_Read"?i:42;
                a[21]=0x80;return true;
            }finally{nBusy--;}
        }};
    const live=new TLiveDiagnostic(link,()=>{},()=>{},100000,100000,250,()=>clock);
    const settle=async()=>{await live.T1.objPending;await Promise.resolve();await Promise.resolve();live.T2.Execute();};
    const next=()=>{clearTimeout(live.T1.nTimer);live.T1.nTimer=null;clock+=70;live.T1.Execute();};
    const until=async f=>{for(let i=0;i<3000;i++){if(f())return;await new Promise(r=>setTimeout(r,2));}throw Error("CAN wait "+live.strError);};
    const check=(x,s)=>{if(!x)throw Error(s+" "+live.strError);};
    try{
        await live.Start(100000,10,parseIni(""),false,true);await settle();
        check(live.CanStartCANRead()&&live.CanStartOscRead(),"ready");
        const base=live.objCapture;
        check(live.StartOscRead(),"ordinary start");await settle();
        check(!live.StartCANRead(),"exclusive before CAN");
        live.PauseOscRead();live.T2.Execute();calls=[];
        check(live.StartCANRead()&&!live.StartOscRead()&&!live.PauseOscRead()&&!live.ReadFull()&&!live.StartSensorOsc()&&!live.ExportCANRecording(),"exclusive CAN start");
        await settle();
        check(calls.map(a=>a[0]).join(",")==="98,99"&&live.objCANRecording.arrFrames.length===1&&live.objOscRecording.arrFrames[0].Osc[0]===42&&
            live.objCapture===base&&live.nCANMonitorAddress===CANMonitorAddress(base),"configure then frame");
        const e=new Promise(r=>entered=r);next();await e;
        check(live.PauseCANRead()&&!live.ExportCANRecording(),"in-flight pause");
        live.nKeepAliveInterval=15;release();await settle();
        check(live.bFullFrozen&&live.objCANRecording.arrFrames.length===2&&!live.CanStartOscRead()&&live.ExportCANRecording(),"complete pause lock");
        await until(()=>live.nKeepAliveCount>=1&&!live.T1.objPending);check(calls.at(-1)[0]===0x6d,"keepalive");
        live.nKeepAliveInterval=100000;clock+=120000;
        check(live.StartCANRead(),"resume");await settle();
        check(calls.filter(a=>a[0]===0x62).length===1&&live.objCANRecording.arrFrames.length===3&&live.objCANRecording.arrFrames[2].TimerSynch>120000,"no reconfigure, pause gap");
        check(live.PauseCANRead(),"pause");live.T2.Execute();
        check(live.ExportCANRecording().bufData.length===84&&live.ExportOscRecording().bufData.length===24,"two separate exports");
        check(!live.AcknowledgeMonitorRestore(),"connected restore denied");
        await live.Stop();
        check(live.ExportCANRecording()&&live.bCANMonitorChanged,"retained CAN and restore guard");
        await live.Start(100000,10,parseIni(""),false,true);await settle();
        check(!live.CanStartOscRead()&&live.CanStartCANRead()&&!live.objCANRecording.arrFrames.length&&live.nCANMonitorAddress===null,"reconnect lock and reset");
        failAck=true;calls=[];check(live.StartCANRead(),"ack failure start");await until(()=>live.strState==="idle");
        check(calls.length===1&&calls[0][0]===0x62&&!live.ExportCANRecording()&&live.bCANMonitorChanged,"no 63 after bad ACK");
        check(live.AcknowledgeMonitorRestore(),"explicit external restore");
        await live.Start(100000,10,parseIni(""),false,true);await settle();
        check(live.CanStartOscRead()&&live.CanStartCANRead(),"restored ordinary start");
        failAck=false;failFrame=true;check(live.StartCANRead(),"failed frame start");await until(()=>live.strState==="idle");
        check(!live.ExportCANRecording()&&live.bCANMonitorChanged&&nMax===1,"failed frame and exclusivity");
    }finally{if(release)release();await live.Stop();}
})()`,objBrowserContext).then(()=>console.log("6.8.0 actual T1/T2 CAN transport: configure once, independent recording, pause/keepalive/resume, failure, reconnect and explicit restore passed")).catch(e=>{console.error(e);process.exitCode=1;});

{
    const src=fs.readFileSync(path.join(__dirname,"../UI.js"),"utf8");
    objBrowserContext.strCANLiveBridge=src.slice(src.indexOf("        // Explicit CAN source:"),src.indexOf("        // One transport and one capture"));
    vm.runInContext(`(async()=>{
        const Form1=new TForm1(),map=new Map(),fields=new Map(),handlers=new Map(),lines=[],options=[];
        const $=id=>{if(!map.has(id))map.set(id,{files:[],value:"",textContent:""});return map.get(id);};
        const controls=Array.from({length:12},()=>{
            const input={},caption={},val={style:{}};
            return {input,caption,val,querySelector(s){return s==="input"?input:s==="span"?caption:val;}};
        });
        const canvas={width:596,height:256,getContext:()=>({fillRect(){},beginPath(){},moveTo(x,y){lines.push([x,y]);},lineTo(x,y){lines.push([x,y]);},stroke(){},setLineDash(){},fillText(){}})};
        const id={replaceChildren(a){options.push(a.children.map(x=>x.value));}},source={options:[{},{}]};
        const overlay={open:true,querySelector(q){
            if(q==='[data-component="CANOssBox"]')return canvas;
            if(q==="[data-can-id]")return id;
            if(q==="[data-can-source]")return source;
            if(q==="[data-can-channels]")return {children:controls};
            if(!fields.has(q))fields.set(q,{});
            return fields.get(q);
        }};
        const pageOverlays=new Map([["TabSheet4",overlay]]),EventRegistry={register:(f,n,fn)=>handlers.set(f+"."+n,fn)};
        const document={createElement:()=>({}),createDocumentFragment:()=>({children:[],append(e){this.children.push(e);}})};
        const draw=Function("document",strCanDraw+";return renderCanOscilloscope")(document);
        let download=null,nStarts=0,nPauses=0;
        const objLive={objCANRecording:new TOscRecording(),objCapture:null,strMonitorMode:"osc",strOscState:"idle",nCANMonitorAddress:null,
            CanStartCANRead(){return !!this.objCapture&&this.strOscState==="idle";},
            StartCANRead(){if(!this.CanStartCANRead())return false;nStarts++;this.strMonitorMode="can";this.strOscState="running";this.objCANRecording.Begin(20);return true;},
            PauseCANRead(){if(this.strMonitorMode!=="can"||this.strOscState!=="running")return false;nPauses++;this.strOscState="pausing";return true;},
            ExportCANRecording(){return this.strOscState==="idle"&&this.objCANRecording.arrFrames.length?{strFileName:"can-usb-format20-test.bin",bufData:exportCANMonitorRecording(this.objCANRecording)}:null;}
        };
        const api=Function("Form1","pageOverlays","renderCanOscilloscope","setInterval","clearInterval","$","downloadBinary","status","EventRegistry","objLive",
            'let fnRefreshCan,fnPauseCan,fnCanClear,fnCanRewind,fnCanSelect,fnCanChannel;let fnLiveCanView=()=>null,fnLiveCanAction=()=>false,fnLiveCanStatus=()=>null,fnRefreshLiveCan=()=>{};'+
            strCanEvents+strCANLiveBridge+';return {fnRefreshCan,fnPauseCan,fnCanClear,fnCanRewind,fnCanSelect,fnCanChannel,fnLiveCanAction,fnLiveCanView,fnRefreshLiveCan};')
            (Form1,pageOverlays,draw,()=>1,()=>{},$,(n,b)=>download={n,b},()=>{},EventRegistry,objLive);
        const btn=n=>fields.get('[data-component="'+n+'"]'),event=n=>handlers.get("Form1."+n)(),check=(x,s)=>{if(!x)throw Error(s);};
        $("osc").value="24";$("can").files=[{name:"local.bin",arrayBuffer:async()=>new Uint8Array(arrCanDemo24).buffer}];
        await $("can").onchange();
        const old=Form1.objCANPlayback.arrFrames;
        check(source.value==="file"&&source.options[1].disabled&&!btn("Button28").disabled,"offline source");
        objLive.objCapture=objLegacyFirmware;api.fnRefreshLiveCan();
        check(!source.options[1].disabled,"available COM source");
        api.fnLiveCanAction("source","com");
        check(source.value==="com"&&!btn("Button28").disabled&&btn("Button29").disabled&&nStarts===0,"source never sends 62");
        event("Button28Click");objLive.nCANMonitorAddress=0x2eb;
        objLive.objCANRecording.Append([0xc7,1,255,0xfe,0,255,1,255,0x1a,0xd0,255,0x2b,...Array(8).fill(0x50)],0,20);
        objLive.objCANRecording.Append([0x67,0xf1,0,0x98,0xfa,0,8,0x7d,0,0,0,0xfa,...Array(8).fill(0x50)],100,120);
        api.fnRefreshLiveCan();
        check(nStarts===1&&btn("Button28").textContent==="Stop Test"&&btn("Button29").disabled&&controls[1].val.textContent==="241"&&canvas.title.includes("COM")&&
            lines.some(([x,y])=>x===1&&y===56)&&options.at(-1).length===3,"actual live raw draw");
        event("Button29Click");check(!download,"running save guard");
        event("Button27Click");check(btn("Button27").textContent==="Raw"&&controls[0].caption.textContent==="D0"&&controls[8].hidden&&controls[0].val.textContent==="1","graph");
        api.fnCanSelect(api.fnLiveCanView().arrIDs[1]);check(controls[0].val.textContent==="241","ID");
        api.fnCanChannel(0,false);check(controls[0].val.textContent==="—","channel");
        event("Button28Click");check(nPauses===1&&btn("Button28").disabled&&btn("Button29").disabled,"pending pause");
        objLive.strOscState="idle";api.fnRefreshLiveCan();event("Button29Click");
        check(download.n.includes("format20")&&download.b.length===56&&!btn("Button29").disabled,"export");
        api.fnLiveCanAction("source","file");check(source.value==="file"&&Form1.objCANPlayback.arrFrames===old&&!canvas.title.includes("COM"),"file isolation");
        event("Button29Click");check(download.n==="local.bin","original export");
        api.fnLiveCanAction("source","com");event("Button28Click");api.fnPauseCan();
        check(nStarts===2&&nPauses===2,"resume and leave");
        objLive.strOscState="idle";objLive.objCapture=null;objLive.nCANMonitorAddress=null;api.fnRefreshLiveCan();
        check(!btn("Button29").disabled&&btn("Button28").disabled,"disconnect retention");
        api.fnCanClear();check(!api.fnLiveCanView().arrSweep.length&&objLive.objCANRecording.arrFrames.length===2,"clear display only");
        objLive.objCANRecording.Reset();api.fnRefreshLiveCan();check(btn("Button29").disabled&&!api.fnLiveCanView().arrIDs.length,"clear record");
        api.fnLiveCanAction("source","file");check(source.options[1].disabled&&Form1.objCANPlayback.arrFrames===old,"reset and preserved local");
    })()`,objBrowserContext).then(()=>console.log("6.8.0 actual CANOssBox DOM/canvas and event handlers, explicit COM source, Graph/ID, pause, export and local isolation passed")).catch(e=>{console.error(e);process.exitCode=1;});
}

vm.runInContext(`(async()=>{
    const check=(v,s)=>{if(!v)throw Error(s);},reject=(fn)=>{let bad=false;try{fn();}catch(_){bad=true;}check(bad,"62 guard");};
    const tx=[0x62,0x09,0x68,0x04,0x03,0x09,0x74,0x09,0x69,0x09,0x94,0x09,0x75,0x09,0x6a,0x09,0x8f,0x09,0x76,0x09,0x6b,0x09,0x8e,0x09,0x77,0x09,0x60,0x09,0x61,0x09,0x62,0x09,0x63,0x09,0x64,0x09,0x65,0x09,0x66,0x09,0x67,0];
    let req;
    const iso=new TFormISO(async(c,o,a,s)=>{
        const p=comRequest(c,o,6,s);req=o.slice();
        check(c===0x62&&s==="DownLoadOscAddress"&&p.bufRequest.join(",")===tx.join(",")&&p.nReceive===0,"exact ordinary trace");
        a[1]=0x22;return true;
    });
    await iso.DownLoadOscAddress(arrCOM4OscMonitorAddresses);
    for(const t of [8,9,10])reject(()=>comRequest(0x62,req,t,"DownLoadOscAddress"));
    reject(()=>comRequest(0x62,req,6));reject(()=>comRequest(0x62,req,6,"DownLoadCANAddress"));
    reject(()=>comRequest(0x70,req,6,"DownLoadOscAddress"));
    for(const [i,v] of [[2,0],[3,0],[42,1],[2,0x19]]){const a=req.slice();a[i]=v;if(i===2&&v===0)a[3]=0; if(i===3&&v===0) a[2]=0;reject(()=>comRequest(0x62,a,6,"DownLoadOscAddress"));}
    for(const a of [[],Array(20),Array(20).fill(0),Array(20).fill(0x1900),Array(20).fill(128.5),Array(21).fill(128)])reject(()=>validateLegacyOscMonitorAddresses(a));
    const a=[...arrCOM4OscMonitorAddresses,0,0,0,0];
    check(OscIniMonitorAddresses({arrAddressValues:a}).join(",")===arrCOM4OscMonitorAddresses.join(","),"INI first 20");
    reject(()=>OscIniMonitorAddresses({arrAddressValues:[...a.slice(0,19),0]}));
    const l=new TLiveDiagnostic({View:()=>({})},()=>{},()=>{});
    l.SetOscMonitorPlan("ini",a.slice(0,20));
    check(l.arrOscMonitorPlan!==a&&Object.isFrozen(l.arrOscMonitorPlan),"frozen plan");
    reject(()=>l.SetOscMonitorPlan("ini",[]));check(l.strOscMonitorSource==="ini","invalid preserves plan");
    l.SetOscMonitorPlan("trace");l.objCapture=objLegacyFirmware;
    check(Boolean(l.OscMonitorRestriction()),"trace mismatch guard");
    const raw=JSON.parse(JSON.stringify(objLegacyFirmware));raw.Adress_Ident[75]=9;raw.Adress_Ident[76]=246;l.objCapture=raw;
    check(!l.OscMonitorRestriction(),"trace match");
    l.objCapture=objFullFirmware;check(Boolean(l.OscMonitorRestriction()),"modern restriction");
})()`,objBrowserContext).then(()=>console.log("6.9.0 exact COM4 ordinary 62 bytes, legacy/length/RAM/selector guard, INI and profile validation passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    ${objBrowserContext.strUSBMock}
    const sample=[0,0x6c,0,0,0xfa,1,0,0xcb,0xc9,0,0xc6,0xc9,0,0,0,3,0x8b,0x8b,0x8b,0x8b];
    const tx=[0x62,...arrCOM4OscMonitorAddresses.flatMap(n=>[n>>>8,n&255]),0];
    for(const kind of ["ok","ack","short","echo","extra","frameStatus"]){
        const p=mockPort((a,p)=>{
            if(a[0]===0x72){p.emit(a);p.emit([85,151,17]);return;}
            if(a[0]===0x62){
                if(a.join(",")!==tx.join(","))throw Error("ordinary 62 TX");
                const r=[...a,kind==="ack"?0x80:0x22];
                if(kind==="short")r.pop();if(kind==="echo")r[3]^=1;if(kind==="extra")r.push(0);
                p.emit(r.slice(0,14));p.emit(r.slice(14));return;
            }
            if(a.join(",")!=="99,20")throw Error("unexpected TX");
            p.emit([...a,...sample,kind==="frameStatus"?0x22:0x80]);
        });
        const l=makeLink(p,{nTimeout:1000});await l.open();
        try{
            if(!await l.initBlock(10,parseIni(""),true))throw Error("init "+l.ViewState().strError);
            const iso=new TFormISO((...args)=>l.command(...args),30000);
            if(kind==="ok"||kind==="frameStatus"){
                await iso.DownLoadOscAddress(arrCOM4OscMonitorAddresses);
                let bytes,bad=false;try{bytes=await iso.OscRead(20,false,true);}catch(_){bad=true;}
                if(kind==="ok"&&(bad||bytes.join(",")!==sample.join(",")||p.writes.length!==3))throw Error("ordinary packet");
                if(kind==="frameStatus"&&!bad)throw Error("bad status accepted");
            }else{
                const o=new Uint8Array(257),a=new Uint8Array(257).fill(77);
                o.set(tx.slice(1),2);
                if(await l.command(0x62,o,a,"DownLoadOscAddress")||a.some(v=>v!==77)||l.ViewState().Com_Connected_F||p.writes.length!==2)
                    throw Error("bad ACK/echo/length accepted "+kind);
            }
        }finally{await l.close();}
        if(!p.closed||p.writable.locked)throw Error("port cleanup");
    }
})()`,objBrowserContext).then(()=>console.log("6.9.0 Web Serial mock: ordinary capture 42/43 and 2/23, fragmented ACK, rejection of invalid responses passed")).catch(e=>{console.error(e);process.exitCode=1;});

vm.runInContext(`(async()=>{
    const raw=JSON.parse(JSON.stringify(objLegacyFirmware));raw.Adress_Ident[75]=9;raw.Adress_Ident[76]=246;
    const sim=createDiagnosticSimulator(raw);
    let state={strState:"closed",Com_Connected_F:false},calls=[],clock=0,nBusy=0,nMax=0,failAck=false;
    const link={View:()=>state,Baudrate:()=>true,Open:async()=>{state={strState:"open"};return true;},
        Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
        Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
        Command:async(c,o,a,s)=>{
            calls.push([c,s]);nMax=Math.max(nMax,++nBusy);
            try{
                if(c===0x62){comRequest(c,o,6,s);a[1]=failAck?0x80:0x22;return true;}
                if(c!==0x63)return await sim(c,o,a,s);
                clock+=30;for(let i=1;i<=20;i++)a[i]=s==="CANOsc_Read"?i:42;
                a[21]=0x80;return true;
            }finally{nBusy--;}
        }};
    const live=new TLiveDiagnostic(link,()=>{},()=>{},100000,100000,250,()=>clock);
    const settle=async()=>{await live.T1.objPending;await Promise.resolve();await Promise.resolve();live.T2.Execute();};
    const check=(x,s)=>{if(!x)throw Error(s+" "+live.strError);};
    const pause=(bCAN=false)=>{check(bCAN?live.PauseCANRead():live.PauseOscRead(),"pause");live.T2.Execute();};
    const last=()=>calls.slice(-2).map(a=>a.join(":")).join(",");
    try{
        check(live.SetOscMonitorPlan("trace")&&calls.length===0,"local selection");
        await live.Start(100000,10,parseIni(""),false,true);await settle();
        check(live.CanStartOscRead()&&live.CanStartCANRead()&&!calls.some(a=>a[0]===0x62),"no startup 62");
        calls=[];check(live.StartOscRead(),"first ordinary start");await settle();
        check(last()==="98:DownLoadOscAddress,99:OscRead"&&live.objOscRecording.arrFrames.length===1,"ordinary configured");
        pause();calls=[];check(live.StartOscRead(),"ordinary resume");await settle();
        check(calls.length===1&&calls[0][0]===0x63,"no repeated 62");pause();
        calls=[];check(live.StartCANRead(),"CAN start");await settle();
        check(last()==="98:DownLoadCANAddress,99:CANOsc_Read"&&live.bCANMonitorChanged&&live.objCANRecording.arrFrames.length===1,"CAN configured");
        pause(true);clock+=120000;calls=[];check(live.StartOscRead(),"ordinary return");await settle();
        check(last()==="98:DownLoadOscAddress,99:OscRead"&&!live.bCANMonitorChanged&&live.nCANMonitorAddress===null&&live.objOscRecording.arrFrames.length===3&&live.objOscRecording.arrFrames[2].TimerSynch>120000,"restored and pause gap");
        pause();check(live.ExportCANRecording().bufData.length===28&&live.ExportOscRecording().bufData.length===72,"independent exports");
        calls=[];check(live.StartCANRead(),"CAN again");await settle();check(last()==="98:DownLoadCANAddress,99:CANOsc_Read","CAN reconfigured");pause(true);
        check(live.SetOscMonitorPlan("ini",[...arrCOM4OscMonitorAddresses])&&!live.OscPlanConflict(),"same map");
        const diff=[...arrCOM4OscMonitorAddresses];diff[0]++;
        check(live.SetOscMonitorPlan("ini",diff)&&live.OscPlanConflict()&&!live.CanStartOscRead(),"map cannot append different channels");
        check(live.ClearOscRecording()&&live.CanStartOscRead(),"clear permits new map");
        calls=[];failAck=true;check(live.StartOscRead(),"bad ACK start");
        for(let i=0;i<3000&&live.strState!=="idle";i++)await new Promise(r=>setTimeout(r,2));
        check(live.strState==="idle"&&calls.length===1&&calls[0][0]===0x62&&!live.ExportOscRecording()&&live.bCANMonitorChanged,"no 63 after failed ACK");
        failAck=false;await live.Start(100000,10,parseIni(""),false,true);await settle();
        calls=[];check(live.StartOscRead(),"reconnect with chosen map");await settle();
        check(last()==="98:DownLoadOscAddress,99:OscRead"&&nMax===1&&!calls.some(a=>a[0]===0x70),"reapply, no selector");
    }finally{await live.Stop();}
})()`,objBrowserContext).then(()=>console.log("6.9.0 shared T1/T2 ordinary-CAN-ordinary-CAN, map identity, pause gap, exports, bad ACK and reconnect passed")).catch(e=>{console.error(e);process.exitCode=1;});

{
    const src=fs.readFileSync(path.join(__dirname,"../UI.js"),"utf8");
    objBrowserContext.strMonitorChoice=src.slice(src.indexOf("        // Local map choice is explicit;"),src.indexOf('        $("liveOscStart").onclick='));
    vm.runInContext(`{
        const map=new Map(),lines=[],objLive=new TLiveDiagnostic({View:()=>({})},()=>{},()=>{});
        const $=id=>{if(!map.has(id))map.set(id,{value:"",textContent:""});return map.get(id);};
        const settings={arrAddressValues:[...arrCOM4OscMonitorAddresses,0,0,0,0]};
        Function("$","objLive","objOscIniSettings","status",strMonitorChoice)($,objLive,settings,s=>lines.push(s));
        const select=$("liveOscMonitorSource"),refresh=$("liveOscMonitorRefresh");
        select.value="ini";select.onchange();
        if(objLive.strOscMonitorSource!=="ini"||objLive.arrOscMonitorPlan[0]!==0x968)throw Error("INI selection");
        settings.arrAddressValues[0]=0x969;refresh.onclick();
        if(objLive.arrOscMonitorPlan[0]!==0x969)throw Error("refresh");
        settings.arrAddressValues[0]=0;refresh.onclick();
        if(objLive.arrOscMonitorPlan[0]!==0x969||!$("liveOscAddressStatus").textContent.includes("20"))throw Error("invalid INI");
        select.value="trace";select.onchange();
        if(objLive.strOscMonitorSource!=="trace"||objLive.arrOscMonitorPlan[0]!==0x968)throw Error("trace selection");
        objLive.strOscState="running";select.value="current";select.onchange();
        if(select.value!=="trace"||objLive.strOscMonitorSource!=="trace")throw Error("busy guard");
        objLive.strOscState="idle";select.value="current";select.onchange();
        if(objLive.arrOscMonitorPlan!==null)throw Error("passive");
    }`,objBrowserContext);
    console.log("6.9.0 actual UI local selection, INI refresh, invalid map and running guard passed");
}

// 6.9.1 original Button10Click semantics with the explicitly selected map.
vm.runInContext(`(async()=>{
    const raw=JSON.parse(JSON.stringify(objLegacyFirmware));raw.Adress_Ident[75]=9;raw.Adress_Ident[76]=246;
    const sim=createDiagnosticSimulator(raw),Form1=new TForm1();
    const map=new Map(),handlers=new Map(),fields=new Map(),lines=[];
    const $=id=>{if(!map.has(id))map.set(id,{value:"",disabled:false,textContent:"",checked:false,style:{}});return map.get(id);};
    const field=n=>{
        if(!fields.has(n)){
            const input={checked:true,disabled:false};
            fields.set(n,{style:{},textContent:"",input,dataset:{component:n},querySelector:()=>input});
        }
        return fields.get(n);
    };
    const ctx={fillRect(){},beginPath(){},moveTo(x,y){lines.push([x,y]);},lineTo(x,y){lines.push([x,y]);},stroke(){},setLineDash(){},fillText(){}};
    const canvas={width:601,height:256,getContext:()=>ctx},msg={textContent:""},clear={},rewind={};
    const source={options:[{},{}]},mapSource={},refresh={},mapStatus={},
        overlay={querySelector(q){
        if(q==="[data-osc-live-source]")return source;
        if(q==="[data-osc-live-map]")return mapSource;
        if(q==="[data-osc-live-refresh]")return refresh;
        if(q==="[data-osc-live-status]")return mapStatus;
        if(q===".overlay-status")return msg;
        if(q==="[data-live-page-poll]")return null;
        if(q==="[data-osc-action='clear']")return clear;
        if(q==="[data-osc-action='rewind']")return rewind;
        const m=q.match(/data-component="([^"]+)"/);if(!m)return null;
        return m[1]==="OscBox"?canvas:field(m[1]);
    }};
    const elCurrent={querySelector:q=>overlay.querySelector(q)},doc={hidden:false,addEventListener(){}};
    const registry={register:(f,n,fn)=>handlers.set(f+"."+n,fn)};
    let state={strState:"closed",Com_Connected_F:false},stateFn=()=>{},download=null,nOsc=0,nClock=0,calls=[],failAck=false;
    const draw=Function(strOscRender+";return renderOscilloscope;")();
    const api=Function("Form1","$","elCurrent","document","EventRegistry","ViewUSBComLink","Com_Baudrate","Com_Init","Com_InitBlock","Com_Close","Com_Link_Command","downloadBinary","renderOscilloscope","setInterval","clearInterval",
        'let strCurrent="Form1",objIni=parseIni(""),objRawSnapshot=null,objLiveCaptureForReview=null,nSnapshotGeneration=0,objErrorForm={objData:{}},bSerialAvailable=true,bUSBReadBusy=false,fnRefreshLiveUI=()=>{},fnChoicePortShow=()=>{},fnLiveUSBState=()=>{};'+
        'let fnRefreshOsc,fnPauseOsc,fnClearOsc,fnRewindOsc,fnRefreshSensOsc=()=>{},fnLiveOscView=()=>null,fnLiveOscAction=()=>false;'+
        'const usbState=s=>fnLiveUSBState(s),usbClear=()=>{},status=()=>{},fnRefreshSKUReview=()=>{},stopDiagnosticCycle=()=>{},refreshMainDiagnostic=()=>{},lifecycle=()=>{};'+
        'function synchronizeConfiguration(){return ()=>{}}function show(){strCurrent=$("forms").value;fnRefreshLiveUI();}'+strOscEvents+strLiveUI+
        ';return {objLive,loadOscRecording,fnRefreshOsc,fnPauseOsc,fnClearOsc,fnLiveOscView,fnLiveOscAction,pageOverlays};');
    const set=s=>{state={...state,...s};stateFn(state);};
    const ret=api(Form1,$,elCurrent,doc,registry,()=>state,()=>true,
        async opts=>{stateFn=opts.fnState;set({strState:"open"});return true;},
        async()=>{set({strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification});return true;},
        async()=>{set({strState:"closed",Com_Connected_F:false,objIdent:null});return true;},
        async(c,o,a,s)=>{
            calls.push(c);
            if(c===0x62){
                const req=comRequest(c,o,6,s).bufRequest;
                const want=[0x62,...arrCOM4OscMonitorAddresses.flatMap(n=>[n>>>8,n&255]),0];
                if(req.join(",")!==want.join(","))throw Error("Button10 wrong 62");
                a[1]=failAck?0x80:0x22;return true;
            }
            if(c!==0x63)return await sim(c,o,a,s);
            nOsc++;nClock+=30;for(let i=1;i<=o[2];i++)a[i]=i+nOsc;
            a[o[2]+1]=0x80;return true;
        },
        (name,buf)=>{download={name,buf};},draw,()=>1,()=>{});
    const live=ret.objLive;
    live.nInterval=100000;live.nKeepAliveInterval=100000;live.fnNow=()=>nClock;
    const settle=async()=>{await live.T1.objPending;await Promise.resolve();await Promise.resolve();live.T2.Execute();};
    const check=(x,s)=>{if(!x)throw Error(s+" "+live.strError);};
    try{
        ret.pageOverlays.set("OscPage",overlay);
        ret.fnLiveOscAction("refresh");
        check(source.value==="file"&&source.options[1].disabled&&mapSource.disabled,"offline toolbar");
        ret.fnRefreshOsc();check(field("Button10").disabled,"no file");
        await live.Start(100000,10,parseIni(""),false,true);await settle();
        check(!source.options[1].disabled&&source.value==="file"&&field("Button10").disabled,"connected explicit source");
        calls=[];
        ret.fnLiveOscAction("source","com");
        check(source.value==="com"&&!mapSource.disabled&&!field("Button10").disabled&&mapStatus.textContent.includes("без 62"),"COM passive selection");
        ret.fnLiveOscAction("map","trace");
        check(calls.length===0&&mapSource.value==="trace"&&mapStatus.textContent.includes("62 → 22")&&!field("Button10").disabled,"explicit configured choice local only");
        check(mapStatus.title.includes("0968 0403"),"preview map");
        handlers.get("Form1.Button10Click")();await settle();
        check(calls.join(",")==="98,99"&&live.objOscRecording.arrFrames.length===1&&mapSource.disabled&&
            mapStatus.textContent.includes("подтверждена")&&field("Button10").textContent==="Running","Button10 first 62 then 63");
        // Subsequent continuous frame sends only 63.
        clearTimeout(live.T1.nTimer);live.T1.nTimer=null;nClock+=70;live.T1.Execute();await settle();
        check(calls.join(",")==="98,99,99"&&live.objOscRecording.arrFrames.length===2,"no 62 per frame");
        handlers.get("Form1.Button10Click")();live.T2.Execute();
        check(!mapSource.disabled&&field("Button10").textContent==="Paused"&&mapStatus.textContent.includes("62 → 22"),"Button10 pause");
        nClock+=70;handlers.get("Form1.Button10Click")();await settle();
        check(calls.join(",")==="98,99,99,98,99"&&live.objOscRecording.arrFrames.length===3,"Button10 repeats 62 once on resume");
        handlers.get("Form1.Button10Click")();live.T2.Execute();
        ret.fnLiveOscAction("source","file");check(source.value==="file"&&mapSource.disabled&&!ret.fnLiveOscView(),"switch file");
        ret.fnLiveOscAction("source","com");check(source.value==="com"&&mapSource.value==="trace","same plan");
        calls=[];failAck=true;handlers.get("Form1.Button10Click")();
        for(let i=0;i<3000&&live.strState!=="idle";i++)await new Promise(r=>setTimeout(r,2));
        check(calls.join(",")==="98"&&live.strState==="idle"&&live.objOscRecording.arrFrames.length===3&&live.bCANMonitorChanged,
            "bad ACK prevents 63, preserves recording");
    }finally{await live.Stop();}
})()`,objBrowserContext).then(()=>console.log("6.9.1 actual OscPage COM source/map, Button10 62 on first/resume, single setup per run, failure and record retention passed")).catch(e=>{console.error(e);process.exitCode=1;});

// 6.9.2 actual production handlers for all three monitor windows, using
// one session and independently exported CAN and ordinary recordings.
vm.runInContext(`(async()=>{
    const raw=JSON.parse(JSON.stringify(objLegacyFirmware));raw.Adress_Ident[75]=9;raw.Adress_Ident[76]=246;
    const sim=createDiagnosticSimulator(raw),Form1=new TForm1(),map=new Map(),handlers=new Map();
    const $=id=>{if(!map.has(id))map.set(id,{files:[],value:"",disabled:false,textContent:"",checked:false,style:{}});return map.get(id);};
    const registry={register:(f,n,fn)=>handlers.set(f+"."+n,fn)};
    const makeOverlay=(kind)=>{
        const fields=new Map(),controls=new Map(),ctx={fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},setLineDash(){},fillText(){}};
        const field=n=>{
            if(!fields.has(n)){
                const input={checked:true,disabled:false},label={style:{}};
                fields.set(n,{style:{},textContent:"",input,label,dataset:{component:n},
                    querySelector:q=>q===".control-caption"?label:input,setAttribute(k,v){this[k]=v;}});
            }
            return fields.get(n);
        };
        for(const key of [".overlay-status","[data-osc-action='clear']","[data-osc-action='rewind']","[data-osc-live-source]",
            "[data-osc-live-map]","[data-osc-live-refresh]","[data-osc-live-status]","[data-road-format]",
            "[data-road-source]","[data-road-live-map]","[data-road-live-refresh]","[data-road-live-status]"])controls.set(key,{options:[{},{}],textContent:""});
        const canvas={width:601,height:278,getContext:()=>ctx};
        return {open:true,fields,controls,field,querySelector(q){
            if(controls.has(q))return controls.get(q);
            const m=q.match(/data-component="([^"]+)"/);if(!m)return null;
            return ["OscBox","RoadTestBox"].includes(m[1])?canvas:field(m[1]);
        }};
    };
    const osc=makeOverlay("osc"),road=makeOverlay("road"),can={open:true,querySelector:()=>null};
    const elCurrent={querySelector:q=>osc.querySelector(q)},doc={hidden:false,addEventListener(){}};
    let state={strState:"closed",Com_Connected_F:false},stateFn=()=>{},downloads=[],clock=0,calls=[],nActive=0,nMax=0,
        release=null,entered=null,failAck=false,canView=null,canState=null;
    const drawOsc=Function(strOscRender+";return renderOscilloscope;")(),drawRoad=Function(strRoadDraw+";return renderRoadReview;")();
    const api=Function("Form1","$","elCurrent","document","EventRegistry","ViewUSBComLink","Com_Baudrate","Com_Init","Com_InitBlock","Com_Close","Com_Link_Command","downloadBinary","renderOscilloscope","renderRoadReview","renderCanOscilloscope","setInterval","clearInterval",
        'let strCurrent="Form1",objIni=parseIni(""),objRawSnapshot=null,objLiveCaptureForReview=null,nSnapshotGeneration=0,objErrorForm={objData:{}},bSerialAvailable=true,bUSBReadBusy=false,fnRefreshLiveUI=()=>{},fnChoicePortShow=()=>{},fnLiveUSBState=()=>{};'+
        'let fnRefreshOsc,fnPauseOsc,fnClearOsc,fnRewindOsc,fnRefreshSensOsc=()=>{},fnLiveOscView=()=>null,fnLiveOscAction=()=>false;'+
        'let fnRefreshRoadReview,fnLoadRoadFile,fnRoadFormat,fnRoadTimeStep,fnRoadLeave,nRoadLoadGeneration=0,objRoadFile=null,fnRoadLiveModel=()=>null,fnRoadLiveAction=()=>false,fnRoadLiveStatus=()=>null,fnRefreshRoadLive=()=>{};'+
        'let fnRefreshCan,fnPauseCan,fnCanClear,fnCanRewind,fnCanSelect,fnCanChannel,fnLiveCanView=()=>null,fnLiveCanAction=()=>false,fnLiveCanStatus=()=>null,fnRefreshLiveCan=()=>{};'+
        'const usbState=s=>fnLiveUSBState(s),usbClear=()=>{},status=()=>{},fnRefreshSKUReview=()=>{},stopDiagnosticCycle=()=>{},stopRoadPlayback=()=>{},refreshMainDiagnostic=()=>{},lifecycle=()=>{};'+
        'function synchronizeConfiguration(){return ()=>{}}function show(){strCurrent=$("forms").value;fnRefreshLiveUI();}'+strOscEvents+strRoadEvents+strCanEvents+strLiveUI+
        ';return {objLive,fnLiveOscAction,fnLiveCanAction,fnLiveCanStatus,fnRoadLiveAction,fnRoadLiveStatus,fnRoadLiveModel,fnLoadRoadFile,fnRefreshOsc,fnPauseOsc,fnPauseCan,pageOverlays};');
    const set=s=>{state={...state,...s};stateFn(state);};
    const ret=api(Form1,$,elCurrent,doc,registry,()=>state,()=>true,
        async opts=>{stateFn=opts.fnState;set({strState:"open"});return true;},
        async()=>{set({strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification});return true;},
        async()=>{set({strState:"closed",Com_Connected_F:false,objIdent:null});return true;},
        async(c,o,a,s)=>{
            nMax=Math.max(nMax,++nActive);
            try{
                calls.push([c,s]);
                if(c===0x62){
                    const req=comRequest(c,o,6,s).bufRequest;
                    if(s==="DownLoadOscAddress"&&req.join(",")!==[0x62,...arrCOM4OscMonitorAddresses.flatMap(n=>[n>>>8,n&255]),0].join(","))throw Error("ordinary map");
                    if(s==="DownLoadCANAddress"&&req[1]*256+req[2]!==CANMonitorAddress(raw))throw Error("CAN map");
                    if(entered){const f=entered;entered=null;await new Promise(r=>{release=r;f();});release=null;}
                    a[1]=failAck?0x80:0x22;return true;
                }
                if(c!==0x63)return await sim(c,o,a,s);
                clock+=30;for(let i=1;i<=20;i++)a[i]=s==="CANOsc_Read"?i:42;
                a[21]=0x80;return true;
            }finally{nActive--;}
        },(n,b)=>downloads.push({n,b}),drawOsc,drawRoad,(_el,v,s)=>{canView=v;canState=s;},()=>1,()=>{});
    const live=ret.objLive;live.nInterval=100000;live.nKeepAliveInterval=100000;live.fnNow=()=>clock;
    const settle=async()=>{await live.T1.objPending;await Promise.resolve();await Promise.resolve();live.T2.Execute();};
    const check=(x,s)=>{if(!x)throw Error(s+" "+live.strError);},click=n=>handlers.get("Form1."+n)();
    const last=()=>calls.slice(-2).map(a=>a.join(":")).join(",");
    try{
        ret.pageOverlays.set("OscPage",osc);ret.pageOverlays.set("RoadTestPage",road);ret.pageOverlays.set("TabSheet4",can);
        $("roadOsc").value="24";await ret.fnLoadRoadFile({name:"local.road",arrayBuffer:async()=>new Uint8Array(arrRoadMarked24).buffer});
        $("osc").value="24";$("can").files=[{name:"local-can.bin",arrayBuffer:async()=>new Uint8Array(arrCanDemo24).buffer}];await $("can").onchange();
        const localRoad=Form1.objRoadReview.arrFrames,localCAN=Form1.objCANPlayback.arrFrames;
        await live.Start(100000,10,parseIni(""),false,true);await settle();calls=[];
        ret.fnRoadLiveAction("source","com");ret.fnRoadLiveAction("map","trace");
        ret.fnLiveOscAction("source","com");
        const mapRoad=road.controls.get("[data-road-live-map]"),mapOsc=osc.controls.get("[data-osc-live-map]");
        check(mapRoad.value==="trace"&&mapOsc.value==="trace"&&!mapRoad.disabled&&!mapOsc.disabled&&calls.length===0,"local shared plan");
        click("Button10Click");await settle();
        check(last()==="98:DownLoadOscAddress,99:OscRead"&&live.objOscRecording.arrFrames.length===1&&
            live.ViewState().bOscAddressConfigured&&mapRoad.disabled&&mapOsc.disabled,"ordinary start");
        ret.fnPauseOsc();live.T2.Execute();
        ret.fnLiveCanAction("source","com");clock+=70;
        const e=new Promise(r=>entered=r);click("Button28Click");await e;
        check(!live.ViewState().bOscAddressConfigured&&!live.ViewState().bCANAddressConfigured&&
            !live.CanStartOscRead()&&road.field("Button7").disabled&&osc.field("Button10").disabled,"CAN setup reserves monitor and disables ordinary save/start");
        // Attempt to start another view before the pending ACK: no extra command.
        click("Button6Click");check(live.strMonitorMode==="can"&&calls.at(-1)[0]===0x62,"no overlap");
        release();await settle();
        check(last()==="98:DownLoadCANAddress,99:CANOsc_Read"&&live.ViewState().bCANAddressConfigured&&
            live.objCANRecording.arrFrames.length===1&&canView.bLive,"CAN capture");
        ret.fnPauseCan();live.T2.Execute();
        check(!road.field("Button7").disabled&&live.CanStartOscRead(),"save restored after CAN pause");
        clock+=70;click("Button6Click");await settle();
        check(last()==="98:DownLoadOscAddress,99:OscRead"&&live.objOscRecording.arrFrames.length===2&&
            !live.ViewState().bCANAddressConfigured&&live.ViewState().bOscAddressConfigured,"RoadTest restores ordinary map");
        click("Button6Click");live.T2.Execute();
        clock+=70;click("Button6Click");await settle();
        check(last()==="98:DownLoadOscAddress,99:OscRead"&&live.objOscRecording.arrFrames.length===3,"Button6 repeats once like Delphi");
        click("Button6Click");live.T2.Execute();
        click("Button7Click");click("Button29Click");
        check(downloads.length===2&&decodeRoadRecording(downloads[0].b,20).arrFrames.length===3&&downloads[1].b.length===28,"independent BIN formats");
        check(live.objCANRecording.arrFrames[0].Osc[0]===1&&live.objOscRecording.arrFrames.every(f=>f.Osc[0]===42),"no mixing");
        check(Form1.objRoadReview.arrFrames===localRoad&&Form1.objCANPlayback.arrFrames===localCAN,"local records preserved");
        // A different planned map must not inherit the previous ACK.
        const diff=[...arrCOM4OscMonitorAddresses];diff[0]++;
        check(live.SetOscMonitorPlan("ini",diff)&&!live.ViewState().bOscAddressConfigured&&!live.CanStartOscRead(),"stale ACK and map conflict");
        check(live.SetOscMonitorPlan("trace")&&live.ViewState().bOscAddressConfigured,"matching map");
        await live.Stop();
        check(!live.ViewState().bOscAddressConfigured&&!live.ViewState().bCANAddressConfigured&&live.ExportOscRecording()&&live.ExportCANRecording()&&nMax===1&&!calls.some(a=>a[0]===0x70),"disconnect status, exports and exclusivity");
    }finally{if(release)release();await live.Stop();}
})()`,objBrowserContext).then(()=>console.log("6.9.2 all three actual monitor handlers: shared map, pending CAN ACK exclusion, Button6 restore/reload, independent exports, local isolation and confirmation status passed")).catch(e=>{console.error(e);process.exitCode=1;});

// 7.0.0 original Button3Click: one explicit map-only operation on T1,
// no frames or selector writes. Exercise real controller and error paths.
vm.runInContext(`(async()=>{
    const raw=JSON.parse(JSON.stringify(objLegacyFirmware));raw.Adress_Ident[75]=9;raw.Adress_Ident[76]=246;
    const sim=createDiagnosticSimulator(raw);
    let state={strState:"closed",Com_Connected_F:false},calls=[],clock=0,nBusy=0,nMax=0,
        entered=null,release=null,failAck=false;
    const link={View:()=>state,Baudrate:()=>true,Open:async()=>{state={strState:"open"};return true;},
        Init:async()=>{state={strState:"connected",Com_Connected_F:true,objIdent:raw.objIdentification};return true;},
        Close:async()=>{state={strState:"closed",Com_Connected_F:false};return true;},
        Command:async(c,o,a,s)=>{
            calls.push([c,s]);nMax=Math.max(nMax,++nBusy);
            try{
                if(c===0x62){
                    const req=comRequest(c,o,6,s).bufRequest;
                    if(s==="DownLoadOscAddress"&&req.join(",")!==[0x62,...arrCOM4OscMonitorAddresses.flatMap(n=>[n>>>8,n&255]),0].join(","))
                        throw Error("Button3 wrong map");
                    if(entered){const f=entered;entered=null;await new Promise(r=>{release=r;f();});release=null;}
                    a[1]=failAck?0x80:0x22;return true;
                }
                if(c!==0x63)return await sim(c,o,a,s);
                clock+=30;for(let i=1;i<=20;i++)a[i]=s==="CANOsc_Read"?i:42;
                a[21]=0x80;return true;
            }finally{nBusy--;}
        }};
    const live=new TLiveDiagnostic(link,()=>{},()=>{},100000,100000,250,()=>clock);
    const settle=async()=>{await live.T1.objPending;await Promise.resolve();await Promise.resolve();live.T2.Execute();};
    const check=(x,s)=>{if(!x)throw Error(s+" "+live.strError);};
    const pause=(can=false)=>{check(can?live.PauseCANRead():live.PauseOscRead(),"pause");live.T2.Execute();};
    const wait=async f=>{for(let i=0;i<3000;i++){if(f())return;await new Promise(r=>setTimeout(r,2));}throw Error("wait "+live.strError);};
    const arr=[...arrCOM4OscMonitorAddresses],diff=[...arr];diff[0]++;
    try{
        check(!live.ApplyOscMonitorAddresses(arr)&&!calls.length,"offline no TX");
        await live.Start(100000,10,parseIni(""),false,true);await settle();calls=[];
        check(!live.ApplyOscMonitorAddresses([0])&&live.strOscMonitorSource==="current"&&!calls.length,"invalid no state change");
        // Passive 20 bytes do not imply that any addresses are known.
        check(live.StartOscRead(),"passive start");await settle();pause();
        check(calls.map(x=>x[0]).join(",")==="99"&&live.ViewState().nOscFrames===1&&
            live.ViewState().arrOscRecordAddresses===null&&live.ViewState().arrOscConfirmedAddresses===null,"passive map unknown");
        check(live.ClearOscRecording()&&!live.ViewState().nOscFrames,"clear passive");calls=[];
        const orig=live.objCapture,first=new Promise(r=>entered=r);
        check(live.ApplyOscMonitorAddresses(arr),"Button3 apply");await first;
        check(live.strOscState==="configuring"&&!live.ViewState().bOscAddressConfigured&&!live.CanStartCANRead()&&!live.CanStartOscRead()&&
            !live.StartSensorOsc()&&!live.ReadFull()&&!live.ApplyOscMonitorAddresses(arr)&&!live.SetOscMonitorPlan("trace")&&
            !live.ExportOscRecording()&&calls.length===1,"exclusive ACK pending");
        check(live.ViewState().arrOscConfirmedAddresses===null&&live.ViewState().arrOscRecordAddresses===null,"pending map unknown");
        release();await settle();
        check(live.ViewState().arrOscConfirmedAddresses.join(",")===arr.join(",")&&live.ViewState().arrOscRecordAddresses===null,
            "ACK without record");
        check(live.strOscState==="idle"&&live.bFullFrozen&&live.ViewState().bOscAddressConfigured&&live.objCapture===orig&&
            live.strOscMonitorSource==="ini"&&calls.map(x=>x[0]).join(",")==="98"&&!live.objOscRecording.NumberOsc&&!live.objCANRecording.NumberOsc,"map only, no 63");
        live.nKeepAliveInterval=15;live.CancelKeepAliveTimer();live.ScheduleKeepAlive();
        await wait(()=>live.nKeepAliveCount>=1&&!live.T1.objPending);
        check(calls.at(-1)[0]===0x6d,"keepalive after apply");live.nKeepAliveInterval=100000;live.CancelKeepAliveTimer();
        calls=[];check(live.StartOscRead(),"normal sidebar start");await settle();
        check(calls.map(x=>x[0]).join(",")==="99"&&live.objOscRecording.arrFrames.length===1,"confirmed map reused");pause();
        const firstView=live.ViewState();check(firstView.arrOscRecordAddresses.join(",")===arr.join(","),"first frame map");
        firstView.arrOscRecordAddresses[0]=0;
        check(live.ViewState().arrOscRecordAddresses[0]===arr[0],"defensive view");
        check(live.SetOscMonitorPlan("ini",diff),"select different plan");
        const diffView=live.ViewState();
        check(diffView.arrOscMonitorPlan[0]===diff[0]&&diffView.arrOscConfirmedAddresses[0]===arr[0]&&
            diffView.arrOscRecordAddresses[0]===arr[0]&&!diffView.bOscAddressConfigured,"distinct planned/ACK/record");
        check(live.SetOscMonitorPlan("ini",arr),"restore selected plan");
        calls=[];check(!live.ApplyOscMonitorAddresses(diff)&&calls.length===0&&live.ViewState().bOscAddressConfigured,"different map must not replace record");
        check(live.ApplyOscMonitorAddresses(arr),"same map update");await settle();
        check(calls.map(x=>x[0]).join(",")==="98"&&live.objOscRecording.arrFrames.length===1&&live.objOscRecording.nSweepStart===1&&live.ExportOscRecording(),"clears sweep only");
        check(live.StartCANRead(),"CAN");await settle();pause(true);
        const cv=live.ViewState();
        check(cv.arrOscConfirmedAddresses===null&&cv.arrOscRecordAddresses[0]===arr[0]&&
            cv.nCANHeaderAddress===CANMonitorAddress(live.objCapture)&&cv.nCANConfirmedAddress===cv.nCANHeaderAddress&&
            cv.nCANRecordedAddress===cv.nCANHeaderAddress,"CAN map and ordinary record independent");
        calls=[];check(live.ApplyOscMonitorAddresses(arr),"restore from CAN without recording");await settle();
        check(calls.map(x=>x[0]).join(",")==="98"&&live.ViewState().bOscAddressConfigured&&!live.ViewState().bCANAddressConfigured&&
            live.objCANRecording.arrFrames.length===1&&live.objOscRecording.arrFrames.length===1,"independent records after restore");
        check(live.ViewState().nCANConfirmedAddress===null&&live.ViewState().nCANRecordedAddress===cv.nCANHeaderAddress,
            "CAN record retained after ordinary ACK");
        calls=[];failAck=true;check(live.ApplyOscMonitorAddresses(arr),"bad ACK start");await wait(()=>live.strState==="idle");
        check(calls.map(x=>x[0]).join(",")==="98"&&live.bCANMonitorChanged&&!live.ViewState().bOscAddressConfigured&&
            live.ExportOscRecording()&&live.ExportCANRecording(),"bad ACK disconnect and retention");
        check(live.ViewState().arrOscConfirmedAddresses===null&&live.ViewState().nCANConfirmedAddress===null&&
            live.ViewState().arrOscRecordAddresses[0]===arr[0]&&live.ViewState().nCANRecordedAddress===cv.nCANHeaderAddress,
            "record provenance retained after close");
        check(live.ClearOscRecording()&&live.ClearCANRecording()&&live.ViewState().arrOscRecordAddresses===null&&
            live.ViewState().nCANRecordedAddress===null,"clear provenance");
        failAck=false;await live.Start(100000,10,parseIni(""),false,true);await settle();calls=[];
        const late=new Promise(r=>entered=r);check(live.ApplyOscMonitorAddresses(arr),"cancel setup");await late;
        const pending=live.T1.objPending;await live.Stop();release();await pending;await Promise.resolve();
        check(live.bCANMonitorChanged&&!live.ViewState().bOscAddressConfigured&&calls.map(x=>x[0]).join(",")==="98"&&
            !live.objOscRecording.arrFrames.length&&nMax===1,"late ACK not published");
    }finally{if(release)release();await live.Stop();}
})()`,objBrowserContext).then(()=>console.log("7.0.0 Button3 T1 map-only 62, exclusivity, keepalive, same-map sweep, conflict, CAN restore, bad/late ACK and no 63 passed")).catch(e=>{console.error(e);process.exitCode=1;});

{
    const src=fs.readFileSync(path.join(__dirname,"../UI.js"),"utf8");
    objBrowserContext.strButton3=src.slice(src.indexOf("        function fnRefreshOscRAMApply(){"),src.indexOf("        function fnRenderOscRAMPicker()"));
    vm.runInContext(`{
        const update={dataset:{component:"Button3"},style:{},disabled:true},panel={dataset:{component:"Panel8"},hidden:false},
            page={open:true},foreign={dataset:{component:"Button3"}},map={arrAddressValues:[...arrCOM4OscMonitorAddresses,0,0,0,0]};
        let calls=[],err="",allowed=false,closed=0,registered;
        const scope=Function("objOscIniSettings","fnOscRAMPage","fnOscRAMPanel","fnOscRAMGet","componentProperties","fnLiveOscAction",
            "fnCloseOscRAMPicker","status","EventRegistry",
            'let strOscRAMMode="moto";'+strButton3+';return {refresh:fnRefreshOscRAMApply,click:Button3Click,mode:m=>{strOscRAMMode=m;}};')
            (map,()=>page,()=>panel,(_el,n)=>n==="Button3"?update:null,e=>({set Enabled(v){e.disabled=!v;}}),
            (s,arr)=>{calls.push([s,arr]);return s==="applyStatus"?{strReason:allowed?"":"not ready"}:allowed;},
            ()=>{closed++;panel.hidden=true;},s=>err=s,{register:(f,n,fn)=>registered=fn});
        scope.refresh();if(!update.disabled||update.title!=="not ready"||closed)throw Error("offline control");
        allowed=true;scope.refresh();if(update.disabled||!update.title.includes("62")||calls.some(x=>x[0]==="apply"))throw Error("ready and local only");
        if(registered(foreign)||closed||calls.some(x=>x[0]==="apply"))throw Error("foreign Button3");
        scope.mode("atmel");scope.refresh();if(!update.disabled||registered(update))throw Error("ATMEL guard");
        scope.mode("moto");map.arrAddressValues[0]=0;scope.refresh();if(!update.disabled||registered(update))throw Error("invalid map");
        map.arrAddressValues[0]=0x968;scope.refresh();if(!registered(update)||closed!==1||calls.filter(x=>x[0]==="apply").length!==1||
            calls.find(x=>x[0]==="apply")[1].join(",")!==arrCOM4OscMonitorAddresses.join(",")||!err.includes("22"))throw Error("explicit Button3");
    }`,objBrowserContext);
    console.log("7.0.0 actual scoped Button3 handler: offline/ATMEL/foreign/invalid guards, local map and explicit apply passed");
}

// 7.1.0: pure channel projection and the actual dialog renderer.
{
    const src=fs.readFileSync(path.join(__dirname,"../UI.js"),"utf8");
    objBrowserContext.strMonitorMapUI=src.slice(src.indexOf("    function renderMonitorChannelMap("),src.indexOf("    function renderOscilloscope("));
    vm.runInContext(`{
        const a=[...arrCOM4OscMonitorAddresses],local=[...a,500,501,502,503];local[0]=0;local[1]=65536;
        const s={strOscMonitorSource:"trace",arrOscMonitorPlan:a,arrOscConfirmedAddresses:null,arrOscRecordAddresses:a,
            nOscFrames:2,nOscRecordedChannels:20,nCANFrames:1,nCANHeaderAddress:0x900,nCANConfirmedAddress:0x900,nCANRecordedAddress:0x900};
        const m=BuildMonitorChannelMap(s,{arrAddressValues:local});
        if(m.arrOsc.length!==24||m.arrOsc[0].nLocal!==0||m.arrOsc[0].nPlanned!==0x968||m.arrOsc[0].nRecorded!==0x968||
            m.arrOsc[0].nConfirmed!==null||m.arrOsc[20].nPlanned!==null||m.arrOsc[23].strEdit!=="Edit458"||
            m.arrOsc[23].nRecorded!==null||m.bOscConfirmed||!m.bOscRecorded)throw Error("ordinary projection");
        if(m.arrCAN.slice(0,12).map(x=>x.nRecorded-0x900).join(",")!=="0,4,8,1,5,9,2,6,10,3,7,11"||
            m.arrCAN.slice(12).some(x=>x.bAssigned||x.nRecorded!==null)||!m.bCANConfirmed)throw Error("CAN projection");
        const empty=BuildMonitorChannelMap({...s,nOscFrames:0,nCANFrames:0},null);
        if(empty.arrOsc.some(x=>x.nRecorded!==null||x.nLocal!==null)||empty.arrCAN.some(x=>x.nRecorded!==null))throw Error("empty record");
        if(FormatMonitorAddress(0)!=="0000 / 0"||FormatMonitorAddress(0x968)!=="0968 / 2408"||
            FormatMonitorAddress(null)!=="—"||!FormatMonitorAddress(65536).includes("65536"))throw Error("format");
        const d={createElement:()=>({children:[],textContent:"",append(x){this.children.push(x)}})};
        const nodes=new Map(),dialog={querySelector(k){if(!nodes.has(k))nodes.set(k,{ownerDocument:d,dataset:{},children:[],
            replaceChildren(...a){this.children=a;}});return nodes.get(k);}};
        const render=Function("FormatMonitorSymbolAddress",strMonitorMapUI+";return renderMonitorChannelMap;")(FormatMonitorSymbolAddress);
        render(dialog,m);const el=nodes.get("#monitorOscRows"),prev=el.children;
        if(prev.length!==24||prev[0].children.map(x=>x.textContent).join("|")!=="Ch1|Edit1|0000 / 0|0968 / 2408|—|0968 / 2408|—"||
            nodes.get("#monitorCANRows").children[12].children[2].textContent!=="не назначен"||
            !nodes.get("#monitorMapStatus").textContent.includes("не подтверждена"))throw Error("DOM");
        render(dialog,{...m,nOscFrames:3});if(el.children!==prev||!nodes.get("#monitorOscRecordStatus").textContent.includes("3 кадров"))throw Error("no table rebuild");
        render(dialog,BuildMonitorChannelMap({...s,arrOscConfirmedAddresses:a},{arrAddressValues:local}));
        if(el.children===prev||el.children[0].children[4].textContent!=="0968 / 2408")throw Error("ACK update");
        render(dialog,m,{osc:{objPassport:{addresses:[...a]}},can:{objPassport:{addresses:[0x900]}}});
        if(el.children[0].children[6].textContent!=="0968 / 2408"||el.children[0].children[4].textContent!=="—"||
            nodes.get("#monitorCANRows").children[0].children[4].textContent!=="0900 / 2304"||
            nodes.get("#monitorCANRows").children[12].children[4].textContent!=="не назначен")throw Error("separate passport column");
        const inc=LoadMotoRAM("RamStart equ $0960"+String.fromCharCode(10)+"org RamStart"+String.fromCharCode(10)+"X ds 9T");
        render(dialog,m,{osc:{objPassport:{addresses:[...a]}}},inc);
        const row=el.children[0].children;
        if(row[2].textContent!=="0000 / 0"+String.fromCharCode(10)+"нет в INC"||
            row[3].textContent!=="0968 / 2408"+String.fromCharCode(10)+"X_9"||row[3].title!==row[3].textContent||
            row[4].textContent!=="—"||row[5].textContent!==row[6].textContent)throw Error("names follow each address");
        render(dialog,m);if(el.children[0].children[3].textContent!=="0968 / 2408")throw Error("name reset");
        const passive=BuildMonitorChannelMap({nOscFrames:1,nOscRecordedChannels:24,nCANFrames:0},{arrAddressValues:local});
        if(passive.bOscRecorded||passive.arrOsc.some(x=>x.nRecorded!==null||x.nConfirmed!==null))throw Error("unknown 24ch");
    }`,objBrowserContext);
    console.log("7.1.0 read-only monitor map: separate local/plan/ACK/first frame, CAN permutation, unknown 24ch, table updates and address format passed");
}


// 7.2.0 — exact SHA-256 binding to the existing BIN format, no address inference.
objBrowserContext.crypto=require("node:crypto").webcrypto;
objBrowserContext.TextEncoder=TextEncoder;
vm.runInContext(`(async()=>{
    const a=[...arrCOM4OscMonitorAddresses],r=new TOscRecording(),can=new TOscRecording();
    r.Begin(20);can.Begin(20);
    for(const x of [0,50]){r.Append(Uint8Array.from({length:20},(_,i)=>i),x,x+20);
        can.Append(Uint8Array.from({length:20},(_,i)=>255-i),x,x+20);}
    const o={strFileName:"osc.bin",bufData:r.Export()},c={strFileName:"can.bin",bufData:exportCANMonitorRecording(can)};
    const state={nOscRecordedChannels:20,nOscFrames:2,arrOscRecordAddresses:a,nCANFrames:2,nCANRecordedAddress:0x900};
    const check=(b,s)=>{if(!b)throw Error(s);},fail=async(fn,s)=>{try{await fn();}catch(_){return;}throw Error("expected "+s);};
    check(await RecordMapSHA256(new Uint8Array([97,98,99]))==="ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad","SHA-256 vector");
    const p=await BuildRecordMapPassport("osc",o,state),q=await BuildRecordMapPassport("can",c,state);
    check(p.frameBytes===24&&p.byteLength===48&&p.frameCount===2&&p.addresses.join(",")===a.join(",")&&
        p.addressSource==="ack22"&&q.frameBytes===28&&q.byteLength===56&&q.addresses.map(n=>n-0x900).join(",")==="0,4,8,1,5,9,2,6,10,3,7,11","shapes");
    const f={strFileName:"renamed.bin",NumberOsc:20,nFrames:2,bufData:o.bufData};
    const parsed=ParseRecordMapPassport(JSON.stringify(p));
    check(Object.isFrozen(parsed)&&Object.isFrozen(parsed.addresses)&&
        (await MatchRecordMapPassport(parsed,"osc",f)).sha256===p.sha256,"roundtrip renamed");
    const cf={strFileName:"can.bin",NumberOsc:20,nFrames:2,bufData:c.bufData};
    check((await MatchRecordMapPassport(q,"can",cf)).addresses.length===12,"CAN match");
    const altered=f.bufData.slice();altered[5]^=1;
    await fail(()=>MatchRecordMapPassport(parsed,"osc",{...f,bufData:altered}),"different bytes");
    await fail(()=>MatchRecordMapPassport(parsed,"can",cf),"kind");
    await fail(()=>MatchRecordMapPassport(parsed,"osc",{...f,NumberOsc:24}),"format");
    await fail(()=>MatchRecordMapPassport(parsed,"osc",{...f,nFrames:3}),"frame count");
    await fail(()=>MatchRecordMapPassport(parsed,"osc",null),"missing BIN");
    for(const x of [{...p,version:2},{...p,frameCount:100001},{...p,sha256:"x"},{...p,channels:24},
        {...p,addresses:[0,...a.slice(1)]},{...p,addressSource:"unknown"},{...q,addresses:q.addresses.slice().reverse()},
        {...q,addresses:[...q.addresses,0]},{...p,evil:true},{...p,binName:"../else.bin"}])
        await fail(()=>ValidateRecordMapPassport(x),"invalid metadata");
    await fail(()=>ParseRecordMapPassport(" ".repeat(nRecordMapMaxJSON+1)),"large JSON");
    await fail(()=>ParseRecordMapPassport("{"),"malformed JSON");
    const unknown=await BuildRecordMapPassport("osc",o,{...state,arrOscRecordAddresses:null});
    check(unknown.addresses===null&&unknown.addressSource==="unknown","no invented map");
    const r24=new TOscRecording();r24.Begin(24);r24.Append(new Uint8Array(24),0,10);
    const p24=await BuildRecordMapPassport("osc",{strFileName:"24.bin",bufData:r24.Export()},
        {...state,nOscRecordedChannels:24,nOscFrames:1,arrOscRecordAddresses:null});
    check(p24.frameBytes===28&&p24.addressSource==="unknown","24 ch unknown");
    // Mutating the local plan or source copy while a digest is running cannot change its snapshot.
    let finish;const pending=BuildRecordMapPassport("osc",o,state,()=>new Promise(resolve=>finish=resolve));
    a[0]=0x1234;finish(p.sha256);const captured=await pending;
    check(captured.addresses[0]===0x968,"immutable snapshot");
    check(o.bufData.join(",")===r.Export().join(",")&&c.bufData.join(",")===exportCANMonitorRecording(can).join(","),"BIN unchanged");
})()`,objBrowserContext).then(()=>console.log("7.2.0 passport SHA-256 vector, exact ordinary/CAN BIN, format, malformed metadata, passive and immutable snapshot passed"))
.catch(e=>{console.error(e);process.exitCode=1;});

{
    const src=fs.readFileSync(path.join(__dirname,"../UI.js"),"utf8");
    objBrowserContext.strPassportUI=src.slice(src.indexOf("        const objPassportUI="),src.indexOf("        const fnOpenMonitorMap="));
    vm.runInContext(`(async()=>{
        const map=new Map(),$=id=>{if(!map.has(id))map.set(id,{value:"",files:[],disabled:false,textContent:""});return map.get(id);};
        const dialog=$("monitorMapReview");dialog.open=true;dialog.querySelector=s=>$(s.slice(1));
        const bufData=new Uint8Array(24),strFileName="osc.bin",s={strOscState:"idle",nOscFrames:1,nCANFrames:0,
            nOscRecordedChannels:20,arrOscRecordAddresses:[...arrCOM4OscMonitorAddresses]};
        const base=()=>({strFileName,bufData:bufData.slice(),NumberOsc:20,nFrames:1});
        let output=[],rendered=null,commands=0;
        const live={ViewState:()=>s,ExportOscRecording:()=>s.strOscState==="idle"?{strFileName,bufData}:null,
            ExportCANRecording:()=>null,Command:()=>{commands++;}};
        const api=Function("$","objLive","objOscIniSettings","objRoadFile","objCanFile","downloadBinary","renderMonitorChannelMap",
            "let fnRefreshRecordMapUI=()=>{};"+strPassportUI+
            ";return {refresh:fnRefreshMonitorMap,replace:(k,f)=>{if(k==='osc')objRoadFile=f;else objCanFile=f;fnRefreshRecordMapUI();},get:()=>objRoadFile};")
            ($,live,{arrAddressValues:[]},base(),null,(n,b)=>output.push({n,b}),(_e,m,files)=>rendered=files);
        const load=$("monitorOscPassportLoad"),save=$("monitorOscPassportSave"),clear=$("monitorOscPassportClear"),status=$("monitorOscPassportStatus");
        const check=(x,msg)=>{if(!x)throw Error(msg+': '+status.textContent);};
        api.refresh();check(!save.disabled&&!load.disabled&&clear.disabled&&$("monitorCANPassportLoad").disabled,"availability");
        s.strOscState="running";api.refresh();check(save.disabled,"active guard");await save.onclick();check(!output.length,"no export while running");
        s.strOscState="idle";await save.onclick();check(output.length===1&&output[0].n==="osc.map.json","save JSON only");
        const json=new TextDecoder().decode(output[0].b);
        const loadJSON=t=>{load.files=[{size:t.length,text:async()=>t}];return load.onchange();};
        await loadJSON(json);check(rendered.osc.objPassport.addresses[0]===0x968&&status.textContent.includes("SHA-256 совпадает")&&!clear.disabled,"load");
        await loadJSON("{");check(!api.get().objPassport&&status.textContent.includes("отклонён"),"invalid replacement clears");
        await loadJSON(json);clear.onclick();check(!api.get().objPassport&&clear.disabled,"clear only passport");
        let release;load.files=[{size:json.length,text:()=>new Promise(r=>release=r)}];
        const pending=load.onchange();check(load.disabled&&!clear.disabled,"pending");
        api.replace("osc",base());release(json);await pending;check(!api.get().objPassport&&!load.disabled,"stale file import rejected");
        await loadJSON(json);api.replace("osc",null);check(load.disabled&&clear.disabled&&!rendered.osc,"file reset");
        check(commands===0&&output.length===1,"no transport");
    })()`,objBrowserContext).then(()=>console.log("7.2.0 real passport handlers: pause-only JSON, matched import, malformed replacement, clear, stale generation, source reset and no COM passed"))
    .catch(e=>{console.error(e);process.exitCode=1;});
}


// 7.3.0 — exact native bytes, original timestamp markers and provenance.
vm.runInContext(String.raw`(async()=>{
    const check=(x,m)=>{if(!x)throw Error(m);},fail=async(f,m)=>{try{await f();}catch(_){return;}throw Error("expected "+m);};
    const a=Array.from({length:24},(_,i)=>i),arr=[...arrCOM4OscMonitorAddresses];
    const make=(n,times)=>encodeRoad(times.map(t=>({TimerSynch:t,Osc:Uint8Array.from(a.slice(0,n))})),n);
    const file=(buf,n)=>({strFileName:"test.bin",NumberOsc:n,nFrames:buf.length/(n+4),bufData:buf});
    const csvRows=r=>r.arrChunks.join("").replace(/^\uFEFF/,"").trimEnd().split("\r\n").map(x=>x.split(";"));
    const o=file(make(20,[0,100,5000]),20),s={arrOscRecordAddresses:arr,nCANRecordedAddress:0x900};
    const res=await ExportMonitorRecordingCSV("osc","COM",o,s),r=csvRows(res);
    check(res.arrChunks[0].charCodeAt(0)===0xFEFF&&res.nFrames===3&&r[0][7]==="Ch1_0x0968"&&r[0][26]==="Ch20_0x0967","headers");
    check(r[1].join(";")===[1,0,0,0,"COM","COM_ACK22",20,...a.slice(0,20)].join(";")&&r[3][2]==="5000","values and pauses");
    const orig=o.bufData.slice();
    const unknown=csvRows(await ExportMonitorRecordingCSV("osc","FILE",o,s));
    check(unknown[0][7]==="Ch1"&&unknown[1][5]==="UNKNOWN"&&unknown[1][4]==="FILE","no INI/live inference");
    const p=await BuildRecordMapPassport("osc",{strFileName:o.strFileName,bufData:o.bufData},
        {...s,nOscRecordedChannels:20,nOscFrames:3});
    o.objPassport=await MatchRecordMapPassport(p,"osc",o);
    const imported=csvRows(await ExportMonitorRecordingCSV("osc","FILE",o));
    check(imported[1][5]==="BIN_PASSPORT"&&imported[0][7]==="Ch1_0x0968"&&imported[1].slice(7).join(",")===a.slice(0,20).join(","),"passport provenance");
    for(const [n,marker] of [[12,null],[16,2147483647],[20,2147483504],[24,2147483007]]){
        const f=file(make(n,[marker??0,200]),n),rows=csvRows(await ExportMonitorRecordingCSV("osc","FILE",f));
        check(rows[0].length===n+7&&rows[1][1]===String(marker??0)&&rows[1][2]===(marker?"":"0")&&
            rows[1][3]===(marker?"1":"0")&&rows[2][2]==="200"&&rows[1].slice(7).join(",")===a.slice(0,n).join(","),"road "+n);
    }
    const canBytes=make(24,[2147483504,10,40]),can={strFileName:"can.bin",NumberOsc:20,nFrames:3,bufData:canBytes};
    const c=csvRows(await ExportMonitorRecordingCSV("can","FILE",can));
    check(c[0].length===40&&c[0][16]==="Raw1"&&c[0][39]==="Raw24"&&c[1][1]==="2147483504"&&c[1][2]===""&&
        c[1][7]==="00 01 83 04"&&c[1].slice(8,16).join(",")==="1,4,7,10,2,5,8,11"&&
        c[1].slice(16).join(",")===a.join(","),"CAN20 exact raw and decoded");
    const c24=csvRows(await ExportMonitorRecordingCSV("can","FILE",{...can,NumberOsc:24}));
    check(c24[1][7]==="00 03 06 09"&&c24[1][6]==="24","CAN24 ID");
    const cLive={...can,bufData:make(24,[0,10,40])};
    const mapped=csvRows(await ExportMonitorRecordingCSV("can","COM",cLive,s));
    check(mapped[0][16]==="Raw1_0x0900"&&mapped[0][17]==="Raw2_0x0904"&&mapped[0][27]==="Raw12_0x090B"&&
        mapped[0][28]==="Raw13"&&mapped[1][5]==="COM_ACK22","CAN address order");
    const cp=await BuildRecordMapPassport("can",{strFileName:cLive.strFileName,bufData:cLive.bufData},{...s,nCANFrames:3});
    cLive.objPassport=await MatchRecordMapPassport(cp,"can",cLive);
    check(csvRows(await ExportMonitorRecordingCSV("can","FILE",cLive))[1][5]==="BIN_PASSPORT","CAN local provenance");
    await fail(()=>ExportMonitorRecordingCSV("osc","FILE",{...o,nFrames:4}),"count");
    await fail(()=>ExportMonitorRecordingCSV("osc","FILE",{...o,NumberOsc:24}),"format/length");
    await fail(()=>ExportMonitorRecordingCSV("osc","FILE",file(make(20,[10,0]),20)),"time order");
    await fail(()=>ExportMonitorRecordingCSV("osc","FILE",file(make(20,[2147483007]),20)),"wrong marker");
    const many=file(make(12,Array.from({length:nMonitorCSVChunkFrames+2},(_,i)=>i)),12);let yielded=0;
    const chunks=await ExportMonitorRecordingCSV("osc","FILE",many,null,async()=>{yielded++;});
    check(yielded===1&&chunks.arrChunks.length===3&&csvRows(chunks).length===many.nFrames+1,"chunk yielding");
    check(MonitorCSVFileName("test.road","osc","FILE")==="test-osc-file.csv"&&o.bufData.join(",")===orig.join(","),"name and original bytes");
})()`,objBrowserContext).then(()=>console.log("7.3.0 full CSV ordinary 12/16/20/24, CAN20/24, marker/time, exact raw bytes, decoded ID/data, addresses, bounded chunks and source unchanged passed"))
.catch(e=>{console.error(e);process.exitCode=1;});

// Execute the actual new buttons using the already tested passport dialog scope.
objBrowserContext.Blob=Blob;
vm.runInContext(`(async()=>{
    const map=new Map(),$=id=>{if(!map.has(id))map.set(id,{value:"",files:[],disabled:false,textContent:""});return map.get(id);};
    const dialog=$("monitorMapReview");dialog.open=true;dialog.querySelector=s=>$(s.slice(1));
    const state={strOscState:"idle",nOscFrames:1,nCANFrames:1,nOscRecordedChannels:20,
        arrOscRecordAddresses:[...arrCOM4OscMonitorAddresses],nCANRecordedAddress:0x900};
    const bufData=encodeRoad([{TimerSynch:0,Osc:new Uint8Array(20).fill(42)}],20),
        canData=encodeRoad([{TimerSynch:0,Osc:Uint8Array.from({length:24},(_,i)=>i)}],24);
    const base=()=>({strFileName:"local.bin",bufData:bufData.slice(),NumberOsc:20,nFrames:1}),
        can=()=>({strFileName:"local-can.bin",bufData:canData.slice(),NumberOsc:20,nFrames:1});
    let output=[],commands=0;
    const link={ViewState:()=>state,ExportOscRecording:()=>({strFileName:"live.bin",bufData}),
        ExportCANRecording:()=>({strFileName:"live-can.bin",bufData:canData}),Command:()=>{commands++;}};
    const api=Function("$","objLive","objOscIniSettings","objRoadFile","objCanFile","downloadBinary","renderMonitorChannelMap",
        "let fnRefreshRecordMapUI=()=>{};"+strPassportUI+
        ";return {refresh:fnRefreshMonitorMap,replace:(k,f)=>{if(k==='osc')objRoadFile=f;else objCanFile=f;fnRefreshRecordMapUI();},get:()=>objRoadFile};")
        ($,link,{arrAddressValues:[]},base(),can(),(n,b)=>output.push({n,b}),()=>{});
    const oscCOM=$("monitorOscCSVCOM"),oscFile=$("monitorOscCSVFile"),canCOM=$("monitorCANCSVCOM"),canFile=$("monitorCANCSVFile");
    const check=(x,msg)=>{if(!x)throw Error(msg);};
    api.refresh();check(![oscCOM,oscFile,canCOM,canFile].some(x=>x.disabled),"enabled separately");
    state.strOscState="running";api.refresh();check(oscCOM.disabled&&canCOM.disabled&&!oscFile.disabled&&!canFile.disabled,"active COM guards");
    await oscCOM.onclick();check(!output.length,"no active COM export");
    await oscFile.onclick();check(output[0].n==="local-osc-file.csv"&&(await output[0].b.text()).includes("FILE;UNKNOWN;20"),"local CSV during COM");
    state.strOscState="idle";api.refresh();
    await oscCOM.onclick();await canCOM.onclick();await canFile.onclick();
    check(output.length===4&&output[1].n==="live-osc-com.csv"&&(await output[1].b.text()).includes("Ch1_0x0968")&&
        output[2].n==="live-can-can-com.csv"&&(await output[2].b.text()).includes("Raw2_0x0904")&&
        output[3].n==="local-can-can-file.csv"&&(await output[3].b.text()).includes("CAN_ID;D0;D1"),"four sources");
    const f=api.get(),p=await BuildRecordMapPassport("osc",{strFileName:f.strFileName,bufData:f.bufData},state);
    f.objPassport=await MatchRecordMapPassport(p,"osc",f);await oscFile.onclick();
    check((await output[4].b.text()).includes("BIN_PASSPORT")&&(await output[4].b.text()).includes("Ch1_0x0968"),"file passport CSV");
    api.replace("osc",null);check(oscFile.disabled&&!canFile.disabled,"independent reset");
    await oscFile.onclick();check(output.length===5&&commands===0,"no stale export/COM");
})()`,objBrowserContext).then(()=>console.log("7.3.0 actual CSV controls: four sources, pause guard, file/passport, independent reset and no COM passed"))
.catch(e=>{console.error(e);process.exitCode=1;});

// 7.4.0 — local INC names are tied to exact recorded byte addresses.
objBrowserContext.strMonitorINC=fs.readFileSync(path.join(__dirname,"../examples/Abs_Regs-monitor-demo.inc"),"utf8");
vm.runInContext(String.raw`{
    const m=LoadMotoRAM(strMonitorINC),a=[...arrCOM4OscMonitorAddresses],check=(b,s)=>{if(!b)throw Error(s);};
    check(MonitorRAMSymbol(m,0x968)==="TEST_BYTE_0968"&&MonitorRAMSymbol(m,0x967)==="TEST_BUFFER_8"&&
        MonitorRAMSymbol(m,0x960)==="TEST_BUFFER_1"&&MonitorRAMSymbol(m,0x403)===null&&MonitorRAMSymbol(m,null)===null,"exact symbols");
    check(FormatMonitorSymbolAddress(m,0x403)==="0403 / 1027\nнет в INC"&&
        FormatMonitorSymbolAddress(m,null)==="—"&&FormatMonitorSymbolAddress(null,0x968)==="0968 / 2408","format");
    const s={nOscFrames:1,nOscRecordedChannels:20,arrOscRecordAddresses:a,arrOscMonitorPlan:a.map(x=>x+1),
        arrOscConfirmedAddresses:a.map(x=>x+2),nCANFrames:1,nCANRecordedAddress:0x960};
    const v={bLive:true,NumberOsc:20},get=(kind,view,state,file=null,map=m)=>BuildMonitorRecordingDetails(kind,view,state,file,map);
    const d=get("osc",v,s);
    check(d[0].includes("COM · карта записи · 0968 / 2408 · TEST_BYTE_0968")&&d[1].includes("нет в INC")&&
        d[19].includes("TEST_BUFFER_8")&&d.slice(20).every(x=>!x),"ordinary actual map");
    check(get("osc",v,{...s,nOscFrames:0}).length===0&&get("osc",{...v,NumberOsc:24},s).length===0&&
        get("osc",v,{...s,arrOscRecordAddresses:null}).length===0,"no speculative address");
    const f={NumberOsc:20,nFrames:1,bufData:new Uint8Array(24)},vf={NumberOsc:20};
    check(!get("osc",vf,s,f).length,"file without passport");
    const p={kind:"osc",channels:20,frameCount:1,byteLength:24,addressSource:"ack22",addresses:a};
    f.objPassport=p;
    check(get("osc",vf,s,f)[0].includes("BIN · паспорт · 0968 / 2408 · TEST_BYTE_0968"),"matched passport only");
    check(!get("osc",vf,s,{...f,nFrames:2}).length&&!get("osc",vf,s,{...f,objPassport:{...p,addressSource:"unknown"}}).length,"reject mismatch/unknown");
    const c=get("can",v,s),g=get("can",{...v,bDecoded:true},s);
    check(c[1].includes("0964 / 2404 · TEST_BUFFER_5")&&g[0].includes("Raw2 · 0964 / 2404 · TEST_BUFFER_5")&&
        g[4].includes("Raw3 · 0968 / 2408 · TEST_BYTE_0968")&&g.length===8,"CAN raw/decoded permutation");
    check(get("can",{...v,NumberOsc:24},s).length===0&&get("osc",v,s,null,null)[0]==="COM · карта записи · 0968 / 2408","unknown CAN and no map");
}`,objBrowserContext);
console.log("7.4.0 exact RAM symbols, multi-byte suffix, independent provenance, passive unknown, CAN Graph raw mapping and reset passed");

{
    const src=fs.readFileSync(path.join(__dirname,"../UI.js"),"utf8");
    objBrowserContext.strMonitorRAMLoader=src.slice(src.indexOf("        fnLoadOscRAMFile=async objFile=>{"),src.indexOf("        fnFilterOscRAM=strFilter=>"));
    vm.runInContext(String.raw`(async()=>{
        const map=new Map(),$=id=>{if(!map.has(id))map.set(id,{value:"",files:[],disabled:false,textContent:""});return map.get(id);};
        const dialog=$("monitorMapReview");dialog.open=true;dialog.querySelector=s=>$(s.slice(1));
        const state={strOscState:"idle",nOscFrames:1,nCANFrames:0,nOscRecordedChannels:20,
            arrOscRecordAddresses:[...arrCOM4OscMonitorAddresses]};
        const settings={arrAddressValues:[...arrCOM4OscMonitorAddresses]},before=JSON.stringify(settings);
        let rendered=null,picker=0,commands=0;
        const live={ViewState:()=>state,Command:()=>{commands++;}};
        const api=Function("$","objLive","objOscIniSettings","objRoadFile","objCanFile","downloadBinary","renderMonitorChannelMap",
            "fnOscRAMPanel","fnRenderOscRAMPicker",
            'let objOscRAMMap=null,strOscRAMState="Выберите локальную карту RAM",strOscRAMFilter="",nOscRAMPage=0,nOscRAMGeneration=0,'+
            'strOscRAMTarget="",bOscRAMLoading=false,nOscRAMPageSize=64,fnLoadOscRAMFile,fnNotifyMonitorRAMMap=()=>{},'+
            'fnAttachMonitorSymbols=(_k,v)=>v,fnRefreshRecordMapUI=()=>{};'+strMonitorRAMLoader+strPassportUI+
            ';return {refresh:fnRefreshMonitorMap,load:fnLoadOscRAMFile,attach:v=>fnAttachMonitorSymbols("osc",v),get:()=>objOscRAMMap};')
            ($,live,settings,null,null,()=>{},(_e,_m,_f,m)=>rendered=m,()=>({querySelector:()=>$("picker")}),()=>{picker++;});
        const check=(b,s)=>{if(!b)throw Error(s+": "+$("monitorRAMStatus").textContent);};
        const bytes=Uint8Array.from(strMonitorINC,c=>c.charCodeAt(0)),file={name:"demo.inc",size:bytes.length,arrayBuffer:async()=>bytes.buffer};
        const input=$("monitorRAMFile"),clear=$("monitorRAMClear");
        api.refresh();check(clear.disabled,"empty");
        input.files=[file];input.value="selected";$("picker").value="selected";await input.onchange();
        check(rendered===api.get()&&MonitorRAMSymbol(rendered,0x968)==="TEST_BYTE_0968"&&!clear.disabled&&
            input.value===""&&$("picker").value===""&&$("monitorRAMStatus").textContent.includes("demo.inc"),"shared upload");
        check(api.attach({bLive:true,NumberOsc:20}).arrMonitorAddressDetails[0].includes("TEST_BYTE_0968"),"graph attach");
        await clear.onclick();check(!rendered&&!api.get()&&clear.disabled&&
            !api.attach({bLive:true,NumberOsc:20}).arrMonitorAddressDetails[0].includes("TEST"),"clear all");
        await api.load(file);check(rendered===api.get()&&!clear.disabled,"original picker updates review");
        let release;input.files=[{name:"slow.inc",size:bytes.length,arrayBuffer:()=>new Promise(r=>release=r)}];
        const pending=input.onchange();check(!rendered&&!clear.disabled,"loading clears old");
        await clear.onclick();release(bytes.buffer);await pending;check(!rendered&&clear.disabled,"late load ignored");
        input.files=[{name:"bad.inc",size:1,arrayBuffer:async()=>new Uint8Array([65]).buffer}];await input.onchange();
        check(!rendered&&$("monitorRAMStatus").textContent.includes("Ошибка")&&!clear.disabled,"invalid INC");
        await api.load(file);check(rendered===api.get()&&picker>4&&commands===0&&JSON.stringify(settings)===before,"recovery, no INI/COM");
    })()`,objBrowserContext).then(()=>console.log("7.4.0 real shared INC upload/clear, stale file, error/recovery, tooltip attach, independent INI and no COM passed"))
    .catch(e=>{console.error(e);process.exitCode=1;});
}
