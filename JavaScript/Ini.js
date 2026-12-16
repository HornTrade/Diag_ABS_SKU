// Чтение INI в Windows-1251.
"use strict";

function parseIni(text) {
    const sections = new Map();
    let s = "";
    for (const raw of text.split(/\r?\n/)) {
        const line = raw.trim();
        if (!line || /^(;|#|rem\s)/i.test(line))
            continue;
        const m = line.match(/^\[(.*)\]$/);
        if (m) {
            s = m[1].toLowerCase();
            continue;
        }
        const i = line.indexOf("=");
        if (i < 0)
            continue;
        if (!sections.has(s))
            sections.set(s, new Map());
        sections.get(s).set(line.slice(0, i).trim().toLowerCase(), line.slice(i + 1).trim());
    }
    return { readString: (s, k, d = "") => sections.get(s.toLowerCase())?.get(k.toLowerCase()) ?? d, sections };
}

function decodeIni(bytes) {
    return parseIni(new TextDecoder("windows-1251").decode(bytes));
}
