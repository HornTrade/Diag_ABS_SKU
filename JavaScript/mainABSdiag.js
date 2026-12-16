// Initial functional facade for the original TForm1.
// Existing global helper remains available for compatibility.
"use strict";

class TForm1 {
    ByteToHexStr(Bt) {
        return ByteToHexStr(Bt);
    }
}

// CAN_SAE — форматирование значения согласно mainABSdiag.pas.
function CAN_SAE(B) {
    if (B < 0) return "0";
    if (B === 102) return "Err";
    if (B === 130) return "Not";
    return String(B);
}
