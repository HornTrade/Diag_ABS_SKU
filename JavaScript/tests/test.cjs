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
