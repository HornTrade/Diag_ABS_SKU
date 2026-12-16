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
function addP(P, Kp, PIn, objStep = { dt, cikl }) {
    const fStep = objStep.dt / objStep.cikl;
    return PIn - (PIn - P) / Math.exp(Kp * fStep);
}

// Сброс давления.
function subP(P, Ks, objStep = { dt, cikl }) {
    const fStep = objStep.dt / objStep.cikl;
    return P / Math.exp(Ks * fStep);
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

// Extract only active INI assignments from StartPolygon.
function readCarParameters(CarIni) {
    return {
        Ma: Math.fround(CarIni.ReadFloat("Автомобиль", "Масса автомобиля,кг", 0)),
        L: Math.fround(CarIni.ReadFloat("Автомобиль", "Колесная база автомобиля,м", 0)),
        a: Math.fround(CarIni.ReadFloat("Автомобиль", "Х-координата центра тяжести относительно оси передних колес,м", 0)),
        hg: Math.fround(CarIni.ReadFloat("Автомобиль", "Высота центра тяжести,м", 0)),
        rd: Math.fround(CarIni.ReadFloat("Автомобиль", "Динамический радиус колеса,м", 0)),
        IkF: Math.fround(CarIni.ReadFloat("Автомобиль", "Момент инерции переднего колеса,кг·м·м", 0)),
        IkR: Math.fround(CarIni.ReadFloat("Автомобиль", "Момент инерции заднего колеса,кг·м·м", 0)),
        delR: Math.fround(CarIni.ReadFloat("Тормоз", "Запаздывание тормоза задней оси,c", 0)),
        kPMF_L: Math.fround(CarIni.ReadFloat("Тормоз", "Коэффициент эффективности передней оси левый,(н·м)/атм", 0)),
        kPMF_R: Math.fround(CarIni.ReadFloat("Тормоз", "Коэффициент эффективности передней оси правый,(н·м)/атм", 0)),
        kPMR: Math.fround(CarIni.ReadFloat("Тормоз", "Коэффициент эффективности задней оси,(н·м)/атм", 0)),
        dM_F0: Math.fround(CarIni.ReadFloat("Тормоз", "Коэффициент подъема давления передней оси", 0)),
        dM_F1: Math.fround(CarIni.ReadFloat("Тормоз", "Коэффициент подъема давления задней оси", 0)),
        dM_R0: Math.fround(CarIni.ReadFloat("Тормоз", "Коэффициент сброса давления передней оси", 0)),
        dM_R1: Math.fround(CarIni.ReadFloat("Тормоз", "Коэффициент сброса давления задней оси", 0)),
        RMmax: Math.fround(CarIni.ReadFloat("Регулятор тормозных сил", "Масса задней оси в тяжелой точке", 0)),
        RMmin: Math.fround(CarIni.ReadFloat("Регулятор тормозных сил", "Масса задней оси в легкой точке,кг", 0)),
        RTmax: Math.fround(CarIni.ReadFloat("Регулятор тормозных сил", "Передаточный коэффициент в тяжелой точке", 0)),
        RTmin: Math.fround(CarIni.ReadFloat("Регулятор тормозных сил", "Передаточный коэффициент в легкой точке", 0)),
    };
}

// Начальные вычисления StartPolygon, без таймеров, ECU и DOM.
// V0 задаётся в км/ч, Weight — в тоннах (как Edit45).
function initializePolygon(CarIni, V0, Weight, Preciv0st, Meng, nRoadL, nRoadR) {
    const objState = Object.assign(createModelState(), readCarParameters(CarIni));
    const { L, a, hg, rd, IkF, IkR, RMmax, RMmin, RTmax, RTmin } = objState;
    if (!Object.values(readCarParameters(CarIni)).every(Number.isFinite) ||
        ![V0, Weight, Preciv0st, Meng].every(Number.isFinite) ||
        !(objState.Ma > 0 && L > 0 && a >= 0 && a < L && hg >= 0 && rd > 0 && IkF > 0 && IkR > 0) ||
        V0 < 0 || Weight < 0 || Preciv0st < 0 || RMmax === RMmin) {
        throw new RangeError("Некорректные параметры StartPolygon");
    }
    const arrWarnings = [];
    if (RTmax <= RTmin) arrWarnings.push("RTmax <= RTmin");
    if (RMmax <= RMmin) arrWarnings.push("RMmax <= RMmin");
    const g = Math.fround(9.81);
    const b = Math.fround(L - a);
    Weight *= 1000;
    // Активные формулы оригинала; распределение a/b не переставляется.
    const KG0F = Math.fround(0.5 * (objState.Ma * a + Weight * L * 0.3) * g / L);
    const KG0R = Math.fround(0.5 * (objState.Ma * b + Weight * L * 0.7) * g / L);
    const Ma = Math.fround(objState.Ma + Weight);
    const Ga = Math.fround(Ma * g);
    const KG1F = Math.fround(-0.5 * Ga * hg / (g * L));
    Object.assign(objState, {
        Ma, g, b, Ga, KG0F, KG0R, KG1F, KG1R: -KG1F,
        RdTdM: Math.fround((RTmax - RTmin) / (RMmax - RMmin)),
        V0: Math.fround(V0 / 3.6), Weight, Preciv0st: Math.fround(Preciv0st),
        Preciv1st: Math.fround(Preciv0st), Meng,
        MSparL: Doroga(nRoadL), MSparR: Doroga(nRoadR),
        Vend: Math.fround(0.3), dt: Math.fround(0.005), cikl: 100,
        Ja: 0, Kreciv0: 0.025, Kreciv1: 0.025, SumJ: 0, SumI: 0, SumVMed: 0, mas_gt: [],
        Pprug: 0.3, Tstart2: 0, Preciv0: 0, Preciv1: 0,
        brakeP: 0, PrBr: 0, TimeF: 0, Ncikl: 0, arrWarnings
    });
    return objState;
}

// Фазы оригинального полигона. Часы передаются в миллисекундах.
function startPolygonPhases(objState, bAbsPoly) {
    Object.assign(objState, {
        ABS_Poly: Boolean(bAbsPoly), PolyPhase: 1, PolyProgress: true,
        Ncikl: 0, Vi: 0, W1: 0, W2: 0, W3: 0, W4: 0,
        strStatus: "разгон", bTimer1Enabled: true
    });
    return objState;
}

function PolygonAcceleration(objState, fnClock = () => performance.now()) {
    objState.SinxrPoly = false;
    objState.brakeP = 0;
    objState.PrBr = 0;
    if (objState.ABS_Poly) {
        if (objState.Ncikl <= 480) {
            objState.Vi = Math.fround(objState.V0 * objState.Ncikl / 480);
        }
        objState.Ncikl++;
    } else {
        objState.Vi = 0;
    }
    objState.W1 = Round(64 * objState.Vi * 3.6);
    objState.W2 = objState.W3 = objState.W4 = objState.W1;
    if (!objState.ABS_Poly || objState.Ncikl === 700) {
        if (objState.ABS_Poly) {
            objState.SumVMed = objState.SumJ = objState.SumI = 0;
        }
        objState.i = -1;
        objState.PolyPhase = 2;
        objState.StartF = fnClock();
        objState.strStatus = objState.ABS_Poly ? "торможение" : "пробуксовка";
        objState.bTimer1Enabled = false;
    }
    return objState.PolyPhase;
}

// Model ещё не перенесена: вызывающий обязан предоставить расчётную функцию.
function PolygonBreak(objState, fnModel) {
    objState.SinxrPoly = false;
    objState.ModelResult = fnModel(0, objState);
    if (objState.ModelResult === 0 || objState.Poly_Abort_F) {
        objState.It = objState.i;
        objState.PolyPhase = 3;
        objState.strStatus = objState.Poly_Abort_F ? "прерван" : "остановка";
        objState.Ncikl = 0;
        objState.bTimer1Enabled = true;
    }
    return objState.PolyPhase;
}

function releasePolygonPressure(objState) {
    objState.Preciv0 = objState.Preciv1 = 0;
    objState.Ph.fill(0);
    objState.brakeP = objState.PrBr = 0;
}

function PolygonStop(objState, fnModel) {
    objState.SinxrPoly = false;
    if (objState.Poly_Abort_F) releasePolygonPressure(objState);
    objState.ModelResult = fnModel(0, objState);
    if (++objState.Ncikl === 50) {
        objState.PolyPhase = 4;
        objState.PolyProgress = false;
    }
    return objState.PolyPhase;
}

function PolygonAbort(objState, fnModel) {
    objState.SinxrPoly = false;
    objState.PolyProgress = true;
    releasePolygonPressure(objState);
    objState.ModelResult = fnModel(0, objState);
    objState.Vi = Math.fround(objState.Vi - 0.04);
    if (objState.Vi < 0.1) {
        objState.PolyPhase = 0;
        objState.PolyProgress = false;
        objState.Poly_Abort_F = false;
    }
    return objState.PolyPhase;
}

// Активная ветвь ABS_Poly: подготовка одного внешнего цикла Model.
// Номер i увеличивается вызывающим кодом; предел 6000 пока не обработан.
function prepareBrakeCycle(objState) {
    const { i, KG0F, KG1F, KG0R, KG1R, Ja } = objState;
    if (i <= 50) {
        objState.Preciv0 = objState.Preciv0st * i / 50;
        objState.Preciv1 = objState.Preciv0;
    }
    objState.Wki.set(objState.Wkh);
    objState.Gh[0] = objState.Gh[1] = KG0F + KG1F * Ja;
    objState.Gh[2] = objState.Gh[3] = KG0R + KG1R * Ja;
    objState.PRegOut = objState.Preciv1;
    return { dPV0: 0, dPV1: 0 };
}

// Один шаг давления и тормозного момента для колеса iw (0..3).
// dPV0/dPV1 намеренно перезаписываются, а не суммируются, как в Pascal.
function updateBrakeWheel(objState, iw, MKL, bCheckBox48, objAir) {
    if (!Number.isInteger(iw) || iw < 0 || iw > 3) {
        throw new RangeError("iw");
    }
    const bFront = iw < 2;
    const nMask = 3 << (2 * iw);
    const nCommand = MKL & nMask;
    const bDelay = !bFront && objState.i < objState.Tstart2 + 1;
    const fOld = objState.Ph[iw];
    if (nCommand === nMask) {
        objState.Ph[iw] = bDelay ? 0 : subP(fOld, bFront ? objState.dM_R0 : objState.dM_R1, objState);
    } else if (nCommand === 0) {
        if (bDelay) {
            objState.Ph[iw] = 0;
        } else {
            const newP = addP(fOld, bFront ? objState.dM_F0 : objState.dM_F1,
                bFront ? (bCheckBox48 ? objState.Preciv0 : 0) : objState.PRegOut, objState);
            objAir[bFront ? "dPV0" : "dPV1"] = newP - fOld;
            objState.Ph[iw] = newP;
        }
    }
    const fK = [objState.kPMF_L, objState.kPMF_R, objState.kPMR, objState.kPMR][iw];
    objState.Mti[iw] = Math.max(0, (objState.Ph[iw] - objState.Pprug) * fK);
}

// Скорость колеса, проскальзывание и момент дороги.
// При Vi=0 исходная формула делит на ноль; этот блок требует Vi>0.
function updateWheelDynamics(objState, iw) {
    const { Vi, rd, IkF, IkR, Wkh, Sh, Mti, Mdi, FS, Gh, dt, cikl } = objState;
    if (!(Vi > 0)) throw new RangeError("Vi must be positive");
    if (Mti[iw] === 0 && Sh[iw] === 0) {
        Wkh[iw] = Vi / rd;
        return;
    }
    Wkh[iw] = Math.max(0, Wkh[iw] + (Mdi[iw] - Mti[iw]) /
        (iw < 2 ? IkF : IkR) * dt / cikl);
    if (Wkh[iw] > Vi / rd) {
        Sh[iw] = 0;
        Wkh[iw] = Vi / rd;
        Mdi[iw] = 0;
    } else {
        Sh[iw] = 1 - Wkh[iw] * rd / Vi;
        FS[iw] = MuSl(Sh[iw], iw % 2 === 0 ? objState.MSparL : objState.MSparR);
        Mdi[iw] = FS[iw] * Gh[iw] * rd;
    }
}

// Интегрирование одного подшага активной ветви ABS.
function integrateBrakeStep(objState, objAir, fGrade) {
    const { Mdi, rd, Ma, g, dt, cikl } = objState;
    const fRoad = (Mdi[0] + Mdi[1] + Mdi[2] + Mdi[3]) / rd / Ma;
    objState.Ja = objState.i < 1 ? 1 - fRoad : -fRoad + 0.01 * fGrade * g;
    objState.Vi += objState.Ja * dt / cikl;
    objState.Preciv0 -= objAir.dPV0 * objState.Kreciv0;
    objState.Preciv1 -= objAir.dPV1 * objState.Kreciv1;
    if (objState.Vi <= 40 / 3.6 && objState.Vi > 20 / 3.6) {
        objState.SumJ += objState.Ja;
        objState.SumI++;
    }
    objState.SumVMed += objState.Vi * dt / cikl;
}

// Один внешний цикл Model. Входы ECU и интерфейса передаются явно.
// При нулевой скорости ABS прекращает интегрирование.
function Model(data, objState, objInputs, fnClock = () => performance.now()) {
    const { MKL, bCheckBox48, fGrade, nWheelCorrection, OSS1, OSS2, OSS3, OSS4, OSS5, OSS6 } = objInputs;
    if (!Number.isInteger(MKL) || MKL < 0 || MKL > 255 ||
        typeof bCheckBox48 !== "boolean" || !Number.isFinite(fGrade) ||
        !Number.isInteger(nWheelCorrection) || !(objState.V0 > 0)) {
        throw new RangeError("Model inputs");
    }
    if (!objState.ABS_Poly && (!Number.isInteger(OSS1) || OSS1 < 0 || OSS1 > 255 ||
        !Number.isInteger(OSS2) || OSS2 < 0 || OSS2 > 255)) {
        throw new RangeError("ASR inputs");
    }
    const { dt, cikl } = objState;
    if (!Number.isFinite(dt) || dt <= 0 || !Number.isSafeInteger(cikl) || cikl <= 0) {
        throw new RangeError("Model step");
    }
    objState.i++;
    if (objState.i >= 6000) {
        objState.Poly_Abort_F = true;
        objState.strStatus = "Превышено время";
        return 0;
    }
    if (!objState.ABS_Poly) return modelASR(objState, objInputs, fnClock);
    if (objState.Vi <= 0) return 0;
    const objAir = prepareBrakeCycle(objState);
    for (let q = 0; q < cikl; q++) {
        objState.brakeP = addP(objState.brakeP, objState.dM_F0, objState.Preciv0, objState);
        for (let iw = 0; iw < 4; iw++) {
            updateBrakeWheel(objState, iw, MKL, bCheckBox48, objAir);
            updateWheelDynamics(objState, iw);
        }
        integrateBrakeStep(objState, objAir, fGrade);
        if (objState.Vi <= 0) {
            objState.Vi = 0;
            break;
        }
    }
    const { Wkh, Wki, dWidt, rd, V0, g, Vi, FS, Ph } = objState;
    for (let iw = 0; iw < 4; iw++) dWidt[iw] = Wkh[iw] - Wki[iw];
    objState.W1 = Round(64 * Wkh[0] * 3.6 * rd);
    objState.W2 = Round(64 * Wkh[1] * 3.6 * rd + nWheelCorrection * Wkh[1] / V0);
    objState.W3 = Round(64 * Wkh[2] * 3.6 * rd);
    objState.W4 = Round(64 * Wkh[3] * 3.6 * rd);
    objState.PrBr = Round(objState.brakeP * 25) + 25;
    if (Vi <= 35 / 3.6 && Vi > 20 / 3.6) objState.Preciv1 = objState.Preciv0;
    if (!objState.Poly_Abort_F && (objState.PolyPhase === 2 || objState.PolyPhase === 3)) {
        const qt = { V: Vi * 3.6, J: objState.TimeF, i: objState.i * dt,
            OSS1, OSS2, OSS3, OSS4, OSS5, OSS6 };
        for (let iw = 0; iw < 4; iw++) {
            qt["M" + iw] = FS[iw] * 100;
            qt["V" + iw] = Wkh[iw] * rd * 3.6;
            qt["P" + iw] = Ph[iw] * 10 * 1.124;
            qt["J" + iw] = dWidt[iw] * rd / dt / g;
        }
        objState.qt = qt;
        objState.mas_gt[objState.i] = qt;
    }
    const StopF = fnClock();
    objState.TimeF = StopF - objState.StartF;
    objState.StartF = StopF;
    if (Vi <= objState.Vend || objState.QueryStop) {
        if (objState.SumI !== 0) {
            objState.Re = -objState.SumJ / objState.SumI / ((objState.MSparL.C1 + objState.MSparR.C1) / 2 * g) * 100;
        }
        return 0;
    }
    return Math.ceil(Vi);
}

// Активная ветвь ASR из Poly_Unit.pas: ведущая задняя ось.
// i уже увеличен в Model. Давление ресиверов обновляется один раз за цикл.
function modelASR(objState, objInputs, fnClock) {
    const { MKL, OSS1, OSS2, OSS3, OSS4, OSS5, OSS6, fGrade, nWheelCorrection } = objInputs;
    const { Gh, Ph, Wki, Wkh, Mti, Mdi, Mpo, Mj, Sh, FS, dWidt, rd, g, Ma, IkR } = objState;
    const { dt, cikl } = objState;
    let dPV1 = 0;
    Gh[2] = Gh[3] = objState.KG0R;
    objState.PRegOut = (OSS1 & 4) ? objState.Preciv0st : 0;
    if (!(OSS1 & 16)) Ph.fill(0);
    Wki.set(Wkh);
    for (let q = 0; q < cikl; q++) {
        for (let iw = 2; iw < 4; iw++) {
            const nCommand = (MKL >> (2 * iw)) & 3;
            if (nCommand === 3) {
                Ph[iw] /= Math.exp(objState.dM_R1 * dt / cikl);
            } else if (nCommand === 0) {
                const newP = objState.PRegOut - (objState.PRegOut - Ph[iw]) /
                    Math.exp(objState.dM_F1 * dt / cikl);
                dPV1 = newP - Ph[iw];
                Ph[iw] = newP;
            }
            Mti[iw] = Math.max(0, (Ph[iw] - objState.Pprug) * objState.kPMR);
        }
        objState.Mdl = objState.i < 20 ? objState.Meng * 100 : (OSS2 - 125) * objState.Meng;
        if (Mdi[2] + Mti[2] < Mdi[3] + Mti[3]) {
            Mpo[3] = Mdi[2] + Mti[2];
            Mpo[2] = objState.Mdl - Mpo[3];
        } else {
            Mpo[2] = Mdi[3] + Mti[3];
            Mpo[3] = objState.Mdl - Mpo[2];
        }
        for (let iw = 2; iw < 4; iw++) {
            Mj[iw] = Mpo[iw] - Mdi[iw] - Mti[iw];
            Wkh[iw] = Math.max(0, Wkh[iw] + Mj[iw] / IkR * dt / cikl);
            const Vi = objState.Vi;
            Sh[iw] = Math.min(1, Wkh[iw] > Vi / rd
                ? (Wkh[iw] > 0 ? 1 - Vi / (Wkh[iw] * rd) : 0)
                : (Vi > 0 ? 1 - Wkh[iw] * rd / Vi : 0));
            FS[iw] = MuSl(Sh[iw], iw === 2 ? objState.MSparL :
                (objState.i > 100 ? objState.MSparR : Doroga(4)));
            Mdi[iw] = FS[iw] * Gh[iw] * rd;
            if (Wkh[iw] < Vi / rd) Mdi[iw] = -Mdi[iw];
        }
    }
    objState.Ja = (Mdi[2] + Mdi[3]) / rd / Ma + 0.01 * fGrade * g;
    objState.Vi += objState.Ja * dt;
    objState.Preciv1 -= dPV1 * objState.Kreciv1;
    Wkh[0] = Wkh[1] = objState.Vi / rd;
    for (let iw = 0; iw < 4; iw++) dWidt[iw] = Wkh[iw] - Wki[iw];
    objState.W1 = 0;
    objState.W2 = Round(64 * Wkh[1] * 3.6 * rd) + nWheelCorrection;
    objState.W3 = Round(64 * Wkh[2] * 3.6 * rd);
    objState.W4 = Round(64 * Wkh[3] * 3.6 * rd);
    objState.PrBr = Round(objState.brakeP * 25) + 25;
    if (!objState.Poly_Abort_F && (objState.PolyPhase === 2 || objState.PolyPhase === 3)) {
        const qt = { V: objState.Vi * 3.6, J: objState.TimeF, i: objState.i * dt,
            OSS1, OSS2, OSS3, OSS4, OSS5, OSS6,
            M0: Mpo[2] / 100, M1: Mpo[3] / 100, M2: objState.Mdl / 100,
            M3: FS[3] * 100, P0: Mti[2] / 100, P1: Mti[3] / 100 };
        for (let iw = 0; iw < 4; iw++) {
            qt["V" + iw] = Wkh[iw] * rd * 3.6;
            if (iw >= 2) qt["P" + iw] = Ph[iw] * 10 * 1.124;
            qt["J" + iw] = dWidt[iw] * rd / dt / g;
        }
        objState.qt = qt;
        objState.mas_gt[objState.i] = qt;
    }
    const StopF = fnClock();
    objState.TimeF = StopF - objState.StartF;
    objState.StartF = StopF;
    if (objState.Vi > objState.V0 || objState.QueryStop) {
        if (objState.SumI !== 0) {
            objState.Re = -objState.SumJ / objState.SumI / ((objState.MSparL.C1 + objState.MSparR.C1) / 2 * g) * 100;
        }
        return 0;
    }
    return Math.ceil(objState.V0);
}

// Соответствие активным Series оригинальной процедуры ChartRedraw.
function ChartRedraw(objState) {
    const arrFields = ["V", "V0", "V1", "V2", "V3", "P0", "P1", "P2", "P3",
        "J0", "J1", "J2", "J3", "M0", "M1", "M2", "M3", "J",
        "OSS1", "OSS2", "OSS3", "OSS4", "OSS5", "OSS6"];
    const arrNumbers = [0, 1, 2, 3, 4, 5, 6, 7, 8, 13, 14, 15, 16, 17, 18, 19, 20, 21, 24, 25, 26, 27, 28, 29];
    return arrFields.map((strField, nIndex) => {
        const arrPoints = [];
        for (let Loop = 0; Loop <= objState.i && Loop < objState.mas_gt.length; Loop++) {
            const qt = objState.mas_gt[Loop];
            if (qt && Number.isFinite(qt.i)) {
                arrPoints.push({ x: qt.i, y: Number.isFinite(qt[strField]) ? qt[strField] : null });
            }
        }
        return { name: "Series" + arrNumbers[nIndex], field: strField, points: arrPoints };
    });
}

// Текст пяти панелей StatusBar1; без обращения к DOM.
function PolySBRedraw(objState) {
    const fnFixed = (fValue, nDigits) => Number.isFinite(fValue)
        ? fValue.toFixed(nDigits) : "—";
    return [
        "t: " + fnFixed(objState.It * objState.dt, 3) + " с",
        "S: " + fnFixed(objState.SumVMed, 3) + " м",
        "Z: " + fnFixed(objState.SumI ? -objState.SumJ / objState.SumI : NaN, 3) + " м/с2",
        "Rµ_max: " + fnFixed(objState.Re, 1) + "%",
        "dP: " + fnFixed(objState.Preciv1st - objState.Preciv1 + objState.Preciv0st - objState.Preciv0, 3) + " атм."
    ];
}

// Button33Click: переключение режима без зависимости от DOM.
function nextPolygonMode(strMode) {
    return strMode === "ASR" ? "ABS" : "ASR";
}

// Экспорт всех активных серий, независимо от видимости на графике.
function exportPolygonCSV(objState) {
    const arrSeries = ChartRedraw(objState);
    const arrRows = [["t_s", ...arrSeries.map(objSeries => objSeries.field)].join(";")];
    for (let n = 0; n < arrSeries[0].points.length; n++) {
        arrRows.push([arrSeries[0].points[n].x,
            ...arrSeries.map(objSeries => objSeries.points[n].y ?? "")].join(";"));
    }
    return arrRows.join("\r\n") + "\r\n";
}
