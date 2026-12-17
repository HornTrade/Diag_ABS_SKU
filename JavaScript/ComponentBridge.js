"use strict";

// Explicit VCL property mapping; no synthetic events on programmatic writes.
function componentProperties(el) {
    if (!el) throw new Error("Component not mounted");
    const elInput = el.matches("input,select,textarea") ? el : el.querySelector(":scope > input");
    const arrRadio = el.dataset?.radioGroup === "true" ? Array.from(el.querySelectorAll("input[type=radio]")) : null;
    const elCaption = el.querySelector(":scope > .control-caption");
    return {
        get Text() { return elInput?.value ?? el.textContent; },
        set Text(strValue) {
            if (!elInput) throw new Error("Text property unavailable");
            elInput.value = String(strValue);
        },
        get Checked() { return Boolean(elInput?.checked); },
        set Checked(bValue) { if (!elInput) throw new Error("Checked property unavailable"); elInput.checked = Boolean(bValue); },
        get ItemIndex() { return arrRadio ? arrRadio.findIndex(i => i.checked) : elInput?.selectedIndex ?? -1; },
        set ItemIndex(nValue) { if (arrRadio) { if (!Number.isInteger(nValue) || nValue < -1 || nValue >= arrRadio.length) throw new RangeError("ItemIndex"); arrRadio.forEach((i,n) => i.checked = n === nValue); return; } if (!elInput || elInput.tagName !== "SELECT") throw new Error("ItemIndex unavailable"); elInput.selectedIndex = nValue; },
        get Visible() { return !el.hidden; },
        set Visible(bValue) { el.hidden = !bValue; },
        get Enabled() { return !el.inert && !el.disabled; },
        set Enabled(bValue) { el.inert = !bValue; if ("disabled" in el) el.disabled = !bValue; el.style.opacity = bValue ? "" : ".55"; },
        get Caption() { return el.hasAttribute("data-caption") ? el.getAttribute("data-caption") : elCaption?.textContent ?? el.textContent; },
        set Caption(strValue) {
            if (el.hasAttribute("data-caption")) el.setAttribute("data-caption", String(strValue));
            else if (elCaption) elCaption.textContent = String(strValue);
            else if (!el.children.length) el.textContent = String(strValue);
            else throw new Error("Caption property unavailable");
        }
    };
}

function registerMainLocalEvents(fnFind, fnIni) {
    const get = (Sender, strName) => {
        const objTarget = fnFind(Sender, strName);
        return objTarget?.matches ? componentProperties(objTarget) : objTarget;
    };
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
    register("rg5Click", Sender => {
        const nIndex = get(Sender, "rg5").ItemIndex;
        if (nIndex >= 0 && nIndex <= 2) get(Sender, "Edit142").Text = ["33", "39", "33"][nIndex];
    });
    register("Edit343Click", Sender => {
        const read = strName => {
            const strValue = get(Sender, strName).Text.trim().replace(",", ".");
            return strValue === "" ? NaN : Number(strValue);
        };
        const nWidth = read("Edit344"), nRatio = read("Edit345"), nRim = read("Edit346");
        if (!Number.isInteger(nWidth) || !Number.isInteger(nRatio) || !Number.isFinite(nRim)) return;
        get(Sender, "Edit343").Text = ((nWidth * nRatio / 50 + nRim * 25.4) / 1000).toFixed(2);
    });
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

// Session-local VCL state for components that have not been rendered yet.
class ComponentState {
    constructor(objForms) {
        this.mapState = new Map();
        this.mapMounted = new Map();
        this.mapPatches = new Map();
        const visit = (strForm, objNode) => {
            const p = objNode.props;
            this.mapState.set(strForm + "." + objNode.name, {
                Text: text(p.Text || p["Lines.Strings"] || ""),
                Caption: text(p.Caption || ""),
                Checked: p.Checked === "True",
                ItemIndex: Number(p.ItemIndex ?? -1),
                Visible: p.Visible !== "False",
                Enabled: p.Enabled !== "False"
            });
            for (const objChild of objNode.children) visit(strForm, objChild);
        };
        for (const [strForm, objNode] of Object.entries(objForms)) visit(strForm, objNode);
    }

    get(strForm, strName) {
        const strKey = strForm + "." + strName;
        const objState = this.mapState.get(strKey);
        if (!objState) throw new Error("Unknown component: " + strKey);
        const objResult = {};
        for (const strProp of Object.keys(objState)) {
            Object.defineProperty(objResult, strProp, {
                get: () => {
                    const el = this.mapMounted.get(strKey);
                    return el && el.isConnected ? componentProperties(el)[strProp] : objState[strProp];
                },
                set: value => {
                    const el = this.mapMounted.get(strKey);
                    if (el && el.isConnected) componentProperties(el)[strProp] = value;
                    objState[strProp] = typeof objState[strProp] === "string" ? String(value) : value;
                }
            });
        }
        return objResult;
    }

    capture(strForm, strName, el) {
        const strKey = strForm + "." + strName;
        const objState = this.mapState.get(strKey);
        if (!objState) return;
        const objProps = componentProperties(el);
        const arrProps = el.dataset?.radioGroup === "true" || el.matches("select") ? ["ItemIndex"] : el.matches("input,textarea") ? ["Text"] : el.querySelector(":scope > input") ? ["Checked"] : [];
        for (const strProp of arrProps) {
            objState[strProp] = objProps[strProp];
            if (!this.mapPatches.has(strKey)) this.mapPatches.set(strKey, {});
            this.mapPatches.get(strKey)[strProp] = objState[strProp];
        }
    }

    // Apply only explicit changes, not defaults, to avoid replacing tab visibility.
    mount(strForm, strName, el) {
        const strKey = strForm + "." + strName;
        this.mapMounted.set(strKey, el);
        const objPatch = this.mapPatches?.get(strKey);
        if (objPatch) for (const [strProp, value] of Object.entries(objPatch)) componentProperties(el)[strProp] = value;
    }

    properties(strForm, strName) {
        const strKey = strForm + "." + strName;
        const objTarget = this.get(strForm, strName);
        return new Proxy(objTarget, {
            set: (obj, strProp, value) => {
                if (!(strProp in obj)) throw new Error("Unknown property: " + strProp);
                obj[strProp] = value;
                if (!this.mapPatches.has(strKey)) this.mapPatches.set(strKey, {});
                this.mapPatches.get(strKey)[strProp] = obj[strProp];
                return true;
            }
        });
    }
}

// Local calculation only. Enabling a VCL button does not implement an ECU write.
function ParamChange(Sender, objState, fnGet, bLocalEdit = false) {
    if (!objState.Com_Connected_F && !bLocalEdit) return false;
    const read = strName => {
        const strValue = fnGet(strName).Text.trim();
        const nValue = Number(strValue);
        if (!/^[+-]?\d+$/.test(strValue) || !Number.isInteger(nValue) || nValue < -2147483648 || nValue > 2147483647) throw new RangeError(strName);
        return nValue;
    };
    const nFront = read("Edit169"), nRear = read("Edit170");
    const nMode = fnGet("RadioGroup1").ItemIndex;
    const set = (arrNames, strProp, value) => {
        for (const strName of arrNames) fnGet(strName)[strProp] = value;
    };
    if (nMode === 0) {
        set("Label135 CheckBox38 SpinEdit1 SpinEdit2 Label136 Label137 Label199 Label192 Edit31 CheckBox32 CheckBox35 CheckBox33 CheckBox26 CheckBox43".split(" "), "Enabled", true);
        set("Label159 Label187 Label188 Label189 CheckBox42".split(" "), "Enabled", false);
        set("ComboBox5 Edit20 Edit29 Edit30".split(" "), "Visible", false);
        set("Edit33 Edit34 Edit36 Edit37 Edit39 Label196 Label197 Label265 Label194 Label195".split(" "), "Visible", true);
    } else if (nMode === 2) {
        set("Label137 Label199 Label192".split(" "), "Enabled", false);
        set("Label159 Label187 Label188 CheckBox33 CheckBox26 Label189 CheckBox42 CheckBox35".split(" "), "Enabled", true);
        set("ComboBox5 Edit20 Edit29 Edit30".split(" "), "Visible", true);
    }
    objState.FrontAxis_EmptyLoad = nFront;
    objState.RearAxis_EmptyLoad = nRear;
    fnGet("Edit154").Text = String(nFront + nRear);
    fnGet("Button1").Enabled = Boolean(objState.Com_Connected_F);
    return true;
}
