"use strict";

// Latest completed snapshot only; no transport calls from the screen cycle.
class ScreenRefreshThread {
    constructor(fnView, nIntervalMs = 100, fnError = null) {
        if (!Number.isInteger(nIntervalMs) || nIntervalMs < 1) throw new RangeError("Interval");
        this.fnView = fnView;
        this.fnError = fnError;
        this.nIntervalMs = nIntervalMs;
        this.Terminated = true;
        this.objLatest = null;
        this.nTimer = null;
    }

    Publish(objData) {
        if (!this.Terminated) this.objLatest = objData;
    }

    Invalidate() {
        this.objLatest = null;
    }

    Start() {
        if (!this.Terminated) return false;
        this.Terminated = false;
        this.Execute();
        return true;
    }

    Execute() {
        if (this.Terminated) return;
        clearTimeout(this.nTimer);
        this.nTimer = null;
        try {
            const objData = this.objLatest;
            this.objLatest = null;
            if (objData !== null) this.fnView(objData);
        } catch (objError) {
            this.Terminate();
            if (this.fnError) this.fnError(objError);
            else throw objError;
        } finally {
            if (!this.Terminated && this.nTimer === null) this.nTimer = setTimeout(() => this.Execute(), this.nIntervalMs);
        }
    }

    Terminate() {
        this.Terminated = true;
        clearTimeout(this.nTimer);
        this.nTimer = null;
        this.objLatest = null;
    }
}
