// Queue.pas — очередь процедур с индексацией 1..255.
"use strict";

class TQueue {
    #QList = new Array(256).fill(null);

    constructor(AOwner = null) {
        this.QPointer = 0;
    }

    Pop() {
        if (this.QPointer === 0) {
            return null;
        }
        const fnProc = this.#QList[1];
        for (let i = 1; i < this.QPointer; i++) {
            this.#QList[i] = this.#QList[i + 1];
        }
        this.#QList[this.QPointer--] = null;
        return fnProc;
    }

    Push(Proc) {
        if (this.QPointer > 100) {
            return false;
        }
        this.#QList[++this.QPointer] = Proc;
        return true;
    }

    FirstProc(Proc) {
        if (this.QPointer >= 255) {
            throw new RangeError("Queue overflow");
        }
        for (let i = this.QPointer; i >= 1; i--) {
            this.#QList[i + 1] = this.#QList[i];
        }
        this.#QList[1] = Proc;
        this.QPointer++;
    }

    Clear() {
        this.#QList.fill(null);
        this.QPointer = 0;
    }

    Destroy() {
        this.Clear();
    }
}
