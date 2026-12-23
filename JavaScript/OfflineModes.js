"use strict";

// Shared validation of user-entered offline inputs; never accesses ECU or DOM.
function preparePolygonOptions(objRaw) {
    const fnNumber = (strKey, strComponent) => {
        const v = objRaw[strKey];
        const strValue = (typeof v === "number" || typeof v === "string")
            ? String(v).trim().replace(",", ".") : "";
        if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(strValue) ||
            !Number.isFinite(Number(strValue))) throw Error(strComponent + ": неверное число");
        return Number(strValue);
    };
    const objOptions = {
        bABS: objRaw.strMode === "ABS",
        V0: fnNumber("V0", "Edit32 / скорость"),
        Weight: fnNumber("Weight", "Edit45 / нагрузка"),
        Preciv0st: fnNumber("Preciv0st", "Edit44 / давление"),
        Meng: fnNumber("Meng", "Meng"),
        nRoadL: objRaw.nRoadL, nRoadR: objRaw.nRoadR,
        fGrade: fnNumber("fGrade", "Edit46"),
        nWheelCorrection: fnNumber("nWheelCorrection", "Edit47"),
        bCheckBox48: objRaw.bCheckBox48
    };
    if (!["ABS", "ASR"].includes(objRaw.strMode)) throw Error("Выберите ABS или ASR");
    if (objOptions.V0 < 0 || objOptions.Weight < 0 || objOptions.Preciv0st < 0)
        throw Error("Скорость, нагрузка и давление не могут быть отрицательными");
    for (const [strName, nRoad] of [["ComboBox1", objOptions.nRoadL], ["ComboBox2", objOptions.nRoadR]])
        if (!Number.isInteger(nRoad) || nRoad < 0 || nRoad > 5)
            throw Error("Выберите дорожное покрытие: " + strName);
    if (typeof objOptions.bCheckBox48 !== "boolean") throw Error("CheckBox48: неверное значение");
    return Object.freeze(objOptions);
}

// Cooperative offline calculation, with bounded work per browser turn.
async function runPolygonOffline(objCarIni, objOptions, fnContinue = () => true,
    fnYield = () => new Promise(resolve => setTimeout(resolve, 0)), fnClock = () => performance.now(),
    fnProgress = () => {}) {
    const {bABS, V0, Weight, Preciv0st, Meng, nRoadL, nRoadR, fGrade, nWheelCorrection, bCheckBox48} = objOptions;
    const objState = startPolygonPhases(initializePolygon(objCarIni, V0, Weight, Preciv0st, Meng, nRoadL, nRoadR), bABS);
    const objInputs = {MKL: 0, bCheckBox48, fGrade, nWheelCorrection, OSS1: 0, OSS2: 225, OSS3: 0, OSS4: 0, OSS5: 0, OSS6: 0};
    let nSteps = 0;
    async function checkpoint() {
        if (!fnContinue()) throw new Error("Расчёт отменён");
        if (++nSteps % 20 === 0) await fnYield();
        if (!fnContinue()) throw new Error("Расчёт отменён");
    }
    const fnReport = (nPhase, nDone, nLimit) => {
        if (!fnContinue()) throw new Error("Расчёт отменён");
        // Immutable scalar progress only. The model state stays private until completion.
        fnProgress(Object.freeze({nPhase, nDone, nLimit, bABS: Boolean(bABS)}));
    };
    fnReport(1, 0, 700);
    for (let n = 0; n < 700 && objState.PolyPhase === 1; n++) {
        await checkpoint();
        PolygonAcceleration(objState, fnClock);
        if ((n + 1) % 100 === 0 || objState.PolyPhase !== 1) fnReport(1, n + 1, 700);
    }
    objState.StartF = fnClock();
    let nResult = 1;
    fnReport(2, 0, 6000);
    for (let n = 0; n < 6000 && nResult !== 0; n++) {
        await checkpoint();
        nResult = Model(0, objState, objInputs, fnClock);
        if (!Number.isFinite(objState.Vi)) throw new Error("Некорректная скорость модели");
        if ((n + 1) % 100 === 0 || nResult === 0 || n === 5999) fnReport(2, n + 1, 6000);
    }
    if (!fnContinue()) throw new Error("Расчёт отменён");
    objState.It = objState.i;
    objState.PolyProgress = false;
    objState.PolyPhase = 0;
    return {objState, nResult};
}

// Playback uses recorded relative timestamps; no ECU commands.
class RoadPlayback {
    constructor(arrFrames, fnView, fnClock = () => performance.now()) {
        if (!arrFrames.length || arrFrames.some((f, i) => !Number.isInteger(f.TimerSynch) || (i && f.TimerSynch < arrFrames[i-1].TimerSynch))) throw new RangeError("Road timestamps");
        this.arrFrames = arrFrames;
        this.fnView = fnView;
        this.fnClock = fnClock;
        this.RoadEmul_Flag = false;
        this.nIndex = 0;
    }
    Start() {
        this.nIndex = 0;
        this.fStart = this.fnClock();
        this.RoadEmul_Flag = true;
    }
    Execute() {
        if (!this.RoadEmul_Flag) return;
        const fTime = this.fnClock() - this.fStart + this.arrFrames[0].TimerSynch;
        const nPrevious = this.nIndex;
        while (this.nIndex < this.arrFrames.length && this.arrFrames[this.nIndex].TimerSynch <= fTime) this.nIndex++;
        if (this.nIndex > nPrevious) this.fnView(this.arrFrames[this.nIndex-1], this.nIndex, this.arrFrames.length);
        if (this.nIndex === this.arrFrames.length) this.Terminate();
    }
    Terminate() { this.RoadEmul_Flag = false; }
}
