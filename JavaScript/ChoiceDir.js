// Выбор локального каталога.
"use strict";

async function ChoiceDir() {
    if (!globalThis.showDirectoryPicker)
        throw new Error("Directory picker unavailable");
    try {
        const directoryHandle = await globalThis.showDirectoryPicker();
        return { Tag: 1, ChDir: directoryHandle.name, directoryHandle };
    }
    catch (e) {
        if (e.name === "AbortError")
            return { Tag: 0, ChDir: "", directoryHandle: null };
        throw e;
    }
}
