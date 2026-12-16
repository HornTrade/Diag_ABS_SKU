// Trash_Unit.pas: преобразование одного шестнадцатеричного символа.
"use strict";

function HexToByte(HexChar) {
    // В Pascal результат для недопустимого символа не определён.
    // Сохраняем явную проверку из версии 0.1.6.
    if (typeof HexChar !== "string" || !/^[0-9a-f]$/i.test(HexChar)) {
        throw new RangeError("HEX");
    }

    return parseInt(HexChar, 16);
}
