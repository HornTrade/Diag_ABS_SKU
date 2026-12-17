"use strict";

// Latest completed snapshot only; no transport calls from the screen cycle.
class ScreenRefreshThread {
    constructor(fnView, nIntervalMs = 100) {
        this.fnView = fnView;
        this.nIntervalMs = nIntervalMs;
        this.Terminated = true;
        this.objLatest = null;
        this.nTimer = null;
    }

    Publish(objData) {
        if (!this.Terminated) this.objLatest = objData;
    }

    Start() {
        if (!this.Terminated) return false;
        this.Terminated = false;
        this.Execute();
        return true;
    }

    Execute() {
        if (this.Terminated) return;
        try {
            const objData = this.objLatest;
            this.objLatest = null;
            if (objData !== null) this.fnView(objData);
        } finally {
            if (!this.Terminated) this.nTimer = setTimeout(() => this.Execute(), this.nIntervalMs);
        }
    }

    Terminate() {
        this.Terminated = true;
        clearTimeout(this.nTimer);
        this.nTimer = null;
        this.objLatest = null;
    }
}
