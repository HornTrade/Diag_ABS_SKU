// Link_Unit.pas — только заглушки публичного интерфейса.
// var-параметры: скалярные значения передаются через { value }.
// Буферы ComBuf: индексы 1..256, индекс 0 не используется.
"use strict";

function Com_Init() {
    throw new Error("Com_Init: not implemented");
}

function Com2_Init() {
    throw new Error("Com2_Init: not implemented");
}

function Com_InitBlock() {
    return false;
}

function Com_Link_Command(Command_Name, ArrayToSend, ArrayToReceive) {
    return false;
}

function Com_Baudrate(Com_Baudrate) {
    throw new Error("Com_Baudrate: not implemented");
}

function LinkWrite(hfile, Buffer, buffBytes, Bytes) {
    Bytes.value = 0;
    return false;
}

function LinkRead(hfile, Buffer, buffBytes, Bytes) {
    Bytes.value = 0;
    return false;
}

function Com_Close() {
    // Нет открытого соединения.
}

function Com_Baudrate_Fail() {
    throw new Error("Com_Baudrate_Fail: not implemented");
}

function SendBinaryWinsock(AData, Len) {
    return 0;
}

function ReadBinaryWinsock(AData, Len) {
    return 0;
}

function OpenBinaryWinsock() {
    throw new Error("OpenBinaryWinsock: not implemented");
}
