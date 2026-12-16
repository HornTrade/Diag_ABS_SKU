// Очередь процедур TQueue.
"use strict";

class TQueue {
    #q = [];
    get QPointer() {
        return this.#q.length;
    }
    Pop() {
        return this.#q.shift() ?? null;
    }
    Push(Proc) {
        if (this.QPointer > 100)
            return false;
        this.#q.push(Proc);
        return true;
    }
    FirstProc(Proc) {
        if (this.QPointer >= 255)
            throw new RangeError("Queue overflow");
        this.#q.unshift(Proc);
    }
    Clear() {
        this.#q = [];
    }
}
