"use strict";

// Explicit VCL property mapping; no synthetic events on programmatic writes.
function componentProperties(el) {
    if (!el) throw new Error("Component not mounted");
    const elInput = el.matches("input,select,textarea") ? el : el.querySelector(":scope > input");
    const elCaption = el.querySelector(":scope > .control-caption");
    return {
        get Text() { return elInput?.value ?? el.textContent; },
        set Text(strValue) {
            if (!elInput) throw new Error("Text property unavailable");
            elInput.value = String(strValue);
        },
        get Checked() { return Boolean(elInput?.checked); },
        set Checked(bValue) { if (!elInput) throw new Error("Checked property unavailable"); elInput.checked = Boolean(bValue); },
        get ItemIndex() { return elInput?.selectedIndex ?? -1; },
        set ItemIndex(nValue) { if (!elInput || elInput.tagName !== "SELECT") throw new Error("ItemIndex unavailable"); elInput.selectedIndex = nValue; },
        get Visible() { return !el.hidden; },
        set Visible(bValue) { el.hidden = !bValue; },
        get Enabled() { return !el.inert && !el.disabled; },
        set Enabled(bValue) { el.inert = !bValue; if ("disabled" in el) el.disabled = !bValue; el.style.opacity = bValue ? "" : ".55"; },
        set Caption(strValue) {
            if (el.hasAttribute("data-caption")) el.setAttribute("data-caption", String(strValue));
            else if (elCaption) elCaption.textContent = String(strValue);
            else if (!el.children.length) el.textContent = String(strValue);
            else throw new Error("Caption property unavailable");
        }
    };
}

function registerMainLocalEvents(fnFind, fnIni) {
    const get = (Sender, strName) => componentProperties(fnFind(Sender, strName));
    const register = (strName, fnHandler) => EventRegistry.register("Form1", strName, fnHandler);
    register("CheckBox45Click", Sender => { get(Sender, "Memo3").Visible = get(Sender, "CheckBox45").Checked; });
    register("CheckBox135Click", Sender => {
        const bChecked = get(Sender, "CheckBox135").Checked;
        const objTarget = get(Sender, "CheckBox134");
        if (bChecked) objTarget.Checked = true;
        objTarget.Visible = !bChecked;
    });
    register("CheckBox227Click", Sender => { get(Sender, "GroupBox187").Visible = get(Sender, "CheckBox227").Checked; });
    register("Label156DblClick", Sender => { get(Sender, "Memo2").Visible = true; });
    register("Button73Click", Sender => { get(Sender, "GroupBox153").Visible = false; });
    register("ButtonXBR2Click", Sender => { get(Sender, "GroupBox151").Visible = false; });
    for (const strName of ["Edit27", "Edit22", "Edit175"]) {
        register(strName + "Click", Sender => { get(Sender, strName).Text = get(Sender, "Edit343").Text; });
    }
    register("ComboBox4Change", Sender => {
        const nIndex = get(Sender, "ComboBox4").ItemIndex;
        if (nIndex !== 1 && nIndex !== 2) return;
        const strSection = "TipPnevmo" + nIndex;
        const objIni = fnIni();
        const read = (strKey, nDefault) => objIni.ReadInteger(strSection, strKey, nDefault);
        get(Sender, "Edit33").Text = read("KUI", 38);
        get(Sender, "Edit34").Text = read("U0HI", 31) * 256 + read("U0LI", 5);
        get(Sender, "Edit36").Text = read("KUD", 1);
        get(Sender, "Edit37").Text = read("U0HD", 13);
    });
}
