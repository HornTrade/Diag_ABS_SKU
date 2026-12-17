"use strict";

// Cooperative equivalent of TThread for the implemented read-only path.
class ComThread {
    constructor(fnCycle, fnPublish, fnError, nIntervalMs = 1000) {
        if (!Number.isInteger(nIntervalMs) || nIntervalMs < 1) throw new RangeError("Interval");
        this.fnCycle = fnCycle;
        this.fnPublish = fnPublish;
        this.fnError = fnError;
        this.nIntervalMs = nIntervalMs;
        this.Terminated = true;
        this.ThreadCounter = 0;
        this.objPending = null;
        this.nTimer = null;
        this.nGeneration = 0;
    }

    Start() {
        if (!this.Terminated || this.objPending) return false;
        this.Terminated = false;
        this.Execute();
        return true;
    }

    Execute() {
        if (this.Terminated || this.objPending) return;
        const nGeneration = this.nGeneration;
        this.objPending = Promise.resolve().then(() =>
            this.Terminated || nGeneration !== this.nGeneration ? null : this.fnCycle());
        this.objPending.then(objData => {
            if (!this.Terminated && nGeneration === this.nGeneration && objData !== null) {
                this.ThreadCounter++;
                this.fnPublish(objData);
            }
        }).catch(objError => {
            if (!this.Terminated && nGeneration === this.nGeneration) {
                this.Terminate();
                this.fnError(objError);
            }
        }).finally(() => {
            this.objPending = null;
            if (!this.Terminated) this.nTimer = setTimeout(() => {
                this.nTimer = null;
                this.Execute();
            }, this.nIntervalMs);
        });
    }

    Invalidate() {
        this.nGeneration++;
    }

    Terminate() {
        this.Invalidate();
        this.Terminated = true;
        clearTimeout(this.nTimer);
        this.nTimer = null;
    }
}
