"use strict";

// Cooperative offline calculation, with bounded work per browser turn.
async function runPolygonOffline(objCarIni, objOptions, fnContinue = () => true,
    fnYield = () => new Promise(resolve => setTimeout(resolve, 0)), fnClock = () => performance.now()) {
    const {bABS, V0, Weight, Preciv0st, Meng, nRoadL, nRoadR, fGrade, nWheelCorrection, bCheckBox48} = objOptions;
    const objState = startPolygonPhases(initializePolygon(objCarIni, V0, Weight, Preciv0st, Meng, nRoadL, nRoadR), bABS);
    const objInputs = {MKL: 0, bCheckBox48, fGrade, nWheelCorrection, OSS1: 0, OSS2: 225, OSS3: 0, OSS4: 0, OSS5: 0, OSS6: 0};
    let nSteps = 0;
    async function checkpoint() {
        if (!fnContinue()) throw new Error("Расчёт отменён");
        if (++nSteps % 20 === 0) await fnYield();
        if (!fnContinue()) throw new Error("Расчёт отменён");
    }
    for (let n = 0; n < 700 && objState.PolyPhase === 1; n++) {
        await checkpoint();
        PolygonAcceleration(objState, fnClock);
    }
    objState.StartF = fnClock();
    let nResult = 1;
    for (let n = 0; n < 6000 && nResult !== 0; n++) {
        await checkpoint();
        nResult = Model(0, objState, objInputs, fnClock);
        if (!Number.isFinite(objState.Vi)) throw new Error("Некорректная скорость модели");
    }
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
