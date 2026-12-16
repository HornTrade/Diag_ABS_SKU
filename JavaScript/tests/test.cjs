// Автономные тесты: node tests/test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ctx = vm.createContext({});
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

for (const strFile of ['Queue.js', 'Poly_Unit.js', 'RoadTest.js', 'dump.js']) {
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
