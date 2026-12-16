// Poly_Unit.pas — независимые математические функции.
"use strict";

// Параметры расчётного шага из StartPolygon.
let dt = Math.fround(0.005);
let cikl = 100;

function Doroga(IndexTypeD) {
    const DU = [
        [0.881525, 19.793572, 0.101525],
        [0.731104, 42.312075, 0.231104],
        [0.530000, 72.000000, 0.180000],
        [0.349749, 98.963774, 0.149749],
        [0.206897, 110.117789, 0.121897],
        [0.077626, 41.705291, 0.017626]
    ];
    if (!Number.isInteger(IndexTypeD) || IndexTypeD < 0 || IndexTypeD >= DU.length) {
        throw new RangeError("IndexTypeD");
    }
    const [C1, C2, C3] = DU[IndexTypeD].map(Math.fround);
    return { C1, C2, C3 };
}

// Коэффициент сцепления в зависимости от проскальзывания.
function MuSl(S, MS) {
    if (!(S <= 1)) {
        throw new RangeError("S > 1");
    }
    return MS.C1 * (1 - Math.exp(-MS.C2 * S)) - MS.C3 * S;
}

// Вброс давления.
function addP(P, Kp, PIn) {
    return PIn - (PIn - P) / Math.exp(Kp * dt / cikl);
}

// Сброс давления.
function subP(P, Ks) {
    return P / Math.exp(Ks * dt / cikl);
}

// Независимое состояние колёс для будущего переноса Model.
// Нулевые значения не являются параметрами реального автомобиля.
function createModelState() {
    const objState = { i: 0, QueryStop: false, Poly_Abort_F: false };
    for (const strName of ["Sh", "Wkh", "Gh", "Mti", "Mdi", "Mj",
        "Mpo", "FS", "Ph", "dWidt", "Wki", "klap"]) {
        objState[strName] = new Float64Array(4);
    }
    return objState;
}
