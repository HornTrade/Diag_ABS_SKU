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
        // Offline telemetry flags may be unknown, not merely false.
        get Indeterminate() { return Boolean(elInput?.indeterminate); },
        set Indeterminate(bValue) { if (!elInput) throw new Error("Indeterminate property unavailable"); elInput.indeterminate = Boolean(bValue); },
        get ItemIndex() { return arrRadio ? arrRadio.findIndex(i => i.checked) : elInput?.selectedIndex ?? -1; },
        set ItemIndex(nValue) { if (arrRadio) { if (!Number.isInteger(nValue) || nValue < -1 || nValue >= arrRadio.length) throw new RangeError("ItemIndex"); arrRadio.forEach((i,n) => i.checked = n === nValue); return; } if (!elInput || elInput.tagName !== "SELECT") throw new Error("ItemIndex unavailable"); elInput.selectedIndex = nValue; },
        get Highlighted() { return el.dataset.vclHighlighted === "true"; },
        set Highlighted(bValue) { el.dataset.vclHighlighted = String(Boolean(bValue)); },
        get Visible() { return !el.hidden; },
        set Visible(bValue) { el.hidden = !bValue; },
        get Enabled() { return !el.inert && !el.disabled; },
        set Enabled(bValue) { el.inert = !bValue; if ("disabled" in el) el.disabled = !bValue; el.style.opacity = bValue ? "" : ".55"; },
        get Color() { return el.dataset.vclColor || "clbtnface"; },
        set Color(strValue) { el.dataset.vclColor = strValue; el.style.backgroundColor = strValue === "claqua" ? "aqua" : strValue === "clred" ? "red" : strValue === "cllime" ? "lime" : strValue === "clmoneygreen" ? "#c0dcc0" : strValue === "clwindow" ? "white" : strValue === "clyellow" ? "yellow" : strValue === "cl3dlight" ? "#e3e3e3" : ""; },
        get Caption() { return el.hasAttribute("data-caption") ? el.getAttribute("data-caption") : elCaption?.textContent ?? el.textContent; },
        set Caption(strValue) {
            if (el.hasAttribute("data-caption")) el.setAttribute("data-caption", String(strValue));
            else if (elCaption) elCaption.textContent = String(strValue);
            else if (!el.children.length) el.textContent = String(strValue);
            else throw new Error("Caption property unavailable");
        }
    };
}

function CheckBox_140(fnGet, fnHas = () => true) {
    const get = fnGet;
    if (fnHas("CheckBox140")) {
        if (get("CheckBox140").Checked) { get("CheckBox140").Caption = "Знак поправки +"; } else { get("CheckBox140").Caption = "Знак поправки --"; }
    }
    if (fnHas("CheckBox228")) {
        if (get("CheckBox228").Checked) { get("CheckBox228").Caption = "Deccel  50 - 15 km/h"; } else { get("CheckBox228").Caption = "Deccel  45 - 15 km/h"; }
    }
    if (fnHas("CheckBox232")) {
        if (get("CheckBox232").Checked) { get("CheckBox232").Caption = "Диск"; } else { get("CheckBox232").Caption = "Барабан"; }
    }
    if (fnHas("CheckBox233")) {
        if (get("CheckBox233").Checked) { get("CheckBox233").Caption = "Диск"; } else { get("CheckBox233").Caption = "Барабан"; }
    }
    if (fnHas("CheckBox241")) {
        if (get("CheckBox241").Checked) { get("CheckBox241").Caption = "Знак  +  Koef  dP(P)"; } else { get("CheckBox241").Caption = "Знак  --  Koef  dP(P)"; }
    }
    if (fnHas("CheckBox257")) {
        if (get("CheckBox257").Checked) { get("CheckBox257").Caption = "6 m/c2"; } else { get("CheckBox257").Caption = "4 m/c2"; }
    }
    if (fnHas("CheckBox136")) {
        if (get("CheckBox136").Checked) {
            get("CheckBox136").Caption = "Press (Load_Fz)";
            get("Edit190").Enabled = false;
            get("Edit191").Enabled = false;
        } else {
            get("CheckBox136").Caption = "Press (Load_K1)";
            get("Edit190").Enabled = true;
            get("Edit191").Enabled = true;
        }
    }
    if (fnHas("CheckBox264")) {
        if (get("CheckBox264").Checked) { get("CheckBox264").Caption = "Brake Tout Ограничение Plim"; } else { get("CheckBox264").Caption = "Brake Tout Выключение  Poff"; }
    }
    if (fnHas("CheckBox158")) {
        if (get("CheckBox158").Checked) { get("CheckBox158").Caption = "TSC контроль оборотов"; } else { get("CheckBox158").Caption = "TSC контроль момента"; }
    }
    if (fnHas("CheckBox265")) {
        if (get("CheckBox265").Checked) { get("CheckBox265").Caption = "TCO Stop Disable ASR"; } else { get("CheckBox265").Caption = "TCO Stop Enable ASR"; }
    }
    if (fnHas("CheckBox267")) {
        if (get("CheckBox267").Checked) {
            get("CheckBox267").Caption = "PWM on";
            get("Edit192").Enabled = true;
            get("Edit193").Enabled = true;
            get("Edit69").Enabled = true;
            get("Edit63").Enabled = true;
            get("Edit105").Enabled = true;
        } else {
            get("CheckBox267").Caption = "PWM off";
            get("Edit192").Enabled = false;
            get("Edit193").Enabled = false;
            get("Edit69").Enabled = false;
            get("Edit63").Enabled = false;
            get("Edit105").Enabled = false;
        }
    }
    if (fnHas("CheckBox218")) {
        if (get("CheckBox218").Checked) { get("CheckBox218").Caption = "OFF dAy " + get("Edit99").Text + "m/c2"; } else { get("CheckBox218").Caption = "OFF dAy 0.25m/c2"; }
    }
    if (fnHas("CheckBox269")) {
        if (get("CheckBox269").Checked) {
            get("CheckBox269").Caption = "Давление от загрузки  К";
            get("Edit298").Enabled = true;
        } else {
            get("CheckBox269").Caption = "Загрузка не учитывается";
            get("Edit298").Enabled = false;
        }
    }
    if (fnHas("CheckBox212")) {
        if (get("CheckBox212").Checked) {
            get("CheckBox212").Caption = "Заданная подкачка";
            get("Edit97").Enabled = true;
            get("Edit164").Enabled = true;
        } else {
            get("CheckBox212").Caption = "Подкачка от загрузки";
            get("Edit97").Enabled = false;
            get("Edit164").Enabled = false;
        }
    }
    if (fnHas("CheckBox263")) {
        if (get("CheckBox263").Checked) {
            get("CheckBox263").Caption = "           Давления  K";
            get("Edit335").Enabled = true;
        } else {
            get("CheckBox263").Caption = "Момент от давления";
            get("Edit335").Enabled = false;
        }
    }
    if (fnHas("CheckBox166")) {
        if (get("CheckBox166").Checked) { get("CheckBox166").Caption = "Model StatusPA"; } else { get("CheckBox166").Caption = "Model StatusKL"; }
    }
    if (fnHas("CheckBox115")) {
        if (get("CheckBox115").Checked) { get("CheckBox115").Caption = "Vx Фильтр 1Hz"; } else { get("CheckBox115").Caption = "Vx Фильтр 2Hz"; }
    }
    if (fnHas("CheckBox216")) {
        if (get("CheckBox216").Checked) { get("CheckBox216").Caption = "MIR always"; } else { get("CheckBox216").Caption = "MIR Low Mu"; }
    }
    if (fnHas("CheckBox225")) {
        if (get("CheckBox225").Checked) { get("CheckBox225").Caption = "ExhM Ph3 only"; } else { get("CheckBox225").Caption = "ExhM Clasic"; }
    }
    if (fnHas("CheckBox274")) {
        if (get("CheckBox274").Checked) { get("CheckBox274").Caption = "TP2  My_Main"; } else { get("CheckBox274").Caption = "TP2  My_Tick"; }
    }
    if (fnHas("CheckBox174")) {
        if (get("CheckBox174").Checked) { get("CheckBox174").Caption = "Kонтроль оборотов"; } else { get("CheckBox174").Caption = "Kонтроль момента"; }
    }
    if (fnHas("CheckBox239")) {
        if (get("CheckBox239").Checked) { get("CheckBox239").Caption = "Модель"; } else { get("CheckBox239").Caption = "Константа"; }
    }
    if (fnHas("CheckBox288")) {
        if (get("CheckBox288").Checked) { get("CheckBox288").Caption = "Always"; } else { get("CheckBox288").Caption = "Only Brake"; }
    }
    if (fnHas("CheckBox293")) {
        if (get("CheckBox293").Checked) { get("CheckBox293").Caption = "GearBox Automatic"; } else { get("CheckBox293").Caption = "GearBox Mechanical"; }
    }
    if (fnHas("CheckBox294")) {
        if (get("CheckBox294").Checked) { get("CheckBox294").Caption = "Задание TSC Torque"; } else { get("CheckBox294").Caption = "Ограничение TSC Torque"; }
    }
    if (fnHas("CheckBox208") && fnHas("CheckBox209")) {
        if (get("CheckBox208").Checked) { get("CheckBox208").Caption = "Trailer Press Sens AUX2"; } else {
            get("CheckBox208").Caption = "Trailer Press Sens Stop";
            get("CheckBox209").Caption = "Break Press Sens CAN";
            get("CheckBox209").Checked = true;
        }
    }
    if (fnHas("CheckBox208") && fnHas("CheckBox209")) {
        if (get("CheckBox209").Checked) { get("CheckBox209").Caption = "Break Press Sens CAN"; } else {
            get("CheckBox209").Caption = "Break Press Sens Stop";
            get("CheckBox208").Caption = "Trailer Press Sens AUX2";
            get("CheckBox208").Checked = true;
        }
    }
    if (fnHas("CheckBox299")) {
        if (get("CheckBox299").Checked) {
            get("CheckBox299").Caption = "Разъем назад";
            get("CheckBox299").Color = "clbtnface";
            get("CheckBox73").Checked = true;
            get("CheckBox81").Checked = true;
        } else {
            get("CheckBox299").Caption = "Разъем вперед";
            get("CheckBox299").Color = "claqua";
            get("CheckBox73").Checked = false;
            get("CheckBox81").Checked = false;
        }
    }
    if (fnHas("CheckBox357")) {
        if (get("CheckBox357").Checked) {
            get("CheckBox357").Caption = "Разъем Вверх";
            get("CheckBox357").Color = "clbtnface";
            get("CheckBox80").Checked = true;
        } else {
            get("CheckBox357").Caption = "Разъем Вниз";
            get("CheckBox357").Color = "claqua";
            get("CheckBox80").Checked = false;
        }
    }
    if (fnHas("CheckBox302")) {
        if (get("CheckBox302").Checked) { get("CheckBox302").Caption = "BPS на Ускорительном клапане"; } else { get("CheckBox302").Caption = "BPS на Тормозном кране"; }
    }
    if (fnHas("CheckBox131")) {
        if (get("CheckBox131").Checked) {
            get("CheckBox131").Caption = "Пневмо подвеска";
            get("Label364").Visible = true;
            get("Edit405").Visible = true;
        } else {
            get("CheckBox131").Caption = "Рессорная";
            get("Label364").Visible = false;
            get("Edit405").Visible = false;
        }
    }
    if (fnHas("CheckBox328")) {
        if (get("CheckBox328").Checked) { get("CheckBox328").Caption = "по датчику"; } else { get("CheckBox328").Caption = "по модели"; }
    }
}

function registerMainLocalEvents(fnFind, fnIni, fnTyreStatus = () => {}) {
    const get = (Sender, strName) => {
        const objTarget = fnFind(Sender, strName);
        return objTarget?.matches ? componentProperties(objTarget) : objTarget;
    };
    const register = (strName, fnHandler) => EventRegistry.register("Form1", strName, fnHandler);
    const arrPage2 = ["TabSheet9","TabSheet10","TabSheet13","TabSheet18","TabSheet14","TabSheet26","TabSheet22"];
    const arrPage4 = ["TabSheet19","TabSheet20","TabSheet21","TabSheet15"];
    const arrPage5 = ["TabSheet25","TabSheet27","TabSheet24","TabSheet31","TabSheet30","TabSheet28","TabSheet29","TabSheet32","ts1"];
    const Highlight = (Sender, strName) => {
        const objTab = get(Sender, strName);
        objTab.Highlighted = objTab.Enabled;
    };
    const clear = (Sender, arrNames) => arrNames.forEach(n => { get(Sender, n).Highlighted = false; });
    register("Edit264Enter", () => {}); // Body commented out in Delphi.
    register("TabSheet8Enter", Sender => { get(Sender, "TabSheet8").Highlighted = true; });
    register("TabSheet8Exit", Sender => clear(Sender, ["TabSheet8", ...arrPage2, ...arrPage4, ...arrPage5]));
    for (const [strName, arrTabs, arrParents] of [
        ["PageControl2Change", arrPage2, []],
        ["PageControl4Change", arrPage4, ["TabSheet8","TabSheet18"]],
        ["PageControl5Change", arrPage5, ["TabSheet8","TabSheet22"]]
    ]) register(strName, (Sender, objEvent) => {
        const strActive = objEvent?.strActivePage || Sender?.dataset?.activePage;
        if (!arrTabs.includes(strActive)) return;
        for (const n of arrParents) get(Sender, n).Highlighted = true;
        clear(Sender, arrTabs);
        Highlight(Sender, strActive);
    });
    register("CheckBox140Click", Sender => {
        CheckBox_140(strName => get(Sender, strName));
        EventRegistry.dispatch("Form1", "ParamChange", null);
    });
    register("CheckBox45Click", Sender => { get(Sender, "Memo3").Visible = get(Sender, "CheckBox45").Checked; });
    register("CheckBox135Click", Sender => {
        const bChecked = get(Sender, "CheckBox135").Checked;
        const objTarget = get(Sender, "CheckBox134");
        if (bChecked) objTarget.Checked = true;
        objTarget.Visible = !bChecked;
    });
    register("CheckBox227Click", Sender => { get(Sender, "GroupBox187").Visible = get(Sender, "CheckBox227").Checked; });
    register("Label156DblClick", Sender => { get(Sender, "Memo2").Visible = true; });
    // Local viewing only: Delphi Label21Click exits immediately; Label513Click
    // requests authorization. Neither physical operation is available offline.
    const ViewVIN = Sender => {
        get(Sender,"GroupBox153").Caption = "VIN / код — локальный просмотр";
        get(Sender,"GroupBox152").Visible = true;
        get(Sender,"GroupBox153").Visible = true;
        get(Sender,"Button64").Enabled = false;
        get(Sender,"Edit264").Enabled = false;
    };
    register("Label21Click", ViewVIN);
    register("Label513Click", ViewVIN);
    register("Button73Click", Sender => { get(Sender, "GroupBox153").Visible = false; });
    register("ButtonXBR2Click", Sender => { get(Sender, "GroupBox151").Visible = false; });
    // Only an explicit valid calculation, preset or manual result authorizes
    // a local copy. Invalid or changed inputs cannot propagate an old value.
    let strReadyTyre = null;
    const invalidateTyre = (Sender, strMessage) => {
        strReadyTyre = null;
        get(Sender,"rg1").ItemIndex = -1;
        fnTyreStatus(strMessage, true);
    };
    function PrepareTyre(Sender, strValue) {
        strReadyTyre = strValue;
        get(Sender,"Edit343").Text = strValue;
        fnTyreStatus("Диаметр " + strValue + " м. Щёлкните поле диаметра нужной оси.", false);
    }
    function rg1Click(Sender) {
        const strValue = GetTyrePreset(get(Sender,"rg1").ItemIndex);
        if (strValue === null) {
            invalidateTyre(Sender,"Выберите типоразмер.");
            return;
        }
        PrepareTyre(Sender,strValue);
    }
    register("rg1Click",rg1Click);
    function Edit343Click(Sender) {
        const strValue = CalcTyreDiameter(get(Sender,"Edit344").Text,
            get(Sender,"Edit345").Text,get(Sender,"Edit346").Text);
        if (strValue === null) {
            invalidateTyre(Sender,"Некорректный размер. Результат не обновлён.");
            return;
        }
        get(Sender,"rg1").ItemIndex = -1;
        PrepareTyre(Sender,strValue);
    }
    register("Edit343Click",Edit343Click);
    register("TyreDimensionsChange",Sender => {
        invalidateTyre(Sender,"Размер изменён. Рассчитайте диаметр или выберите типоразмер.");
    });
    register("TyreResultChange",Sender => {
        const strValue = get(Sender,"Edit343").Text.trim().replace(",",".");
        get(Sender,"rg1").ItemIndex = -1;
        if (ParseTyreNumber(strValue) === null) {
            invalidateTyre(Sender,"Введите положительный диаметр.");
            return;
        }
        strReadyTyre = strValue;
        fnTyreStatus("Диаметр " + strValue + " м (ввод). Щёлкните поле нужной оси.",false);
    });
    for (const [strName,nAxle] of [["Edit27",1],["Edit22",2],["Edit175",3]]) {
        register(strName + "Click", Sender => {
            const s = get(Sender,"Edit343").Text.trim().replace(",",".");
            if (strReadyTyre === null || s !== strReadyTyre || ParseTyreNumber(s) === null) {
                fnTyreStatus("Сначала выберите типоразмер или рассчитайте диаметр.",true);
                return;
            }
            const objTarget = get(Sender,strName);
            if (!objTarget.Enabled || !objTarget.Visible) return;
            objTarget.Text = s;
            fnTyreStatus("Ось " + nAxle + ": " + s + " м. Изменено локально.",false);
        });
    }
    register("rg5Click", Sender => {
        const nIndex = get(Sender, "rg5").ItemIndex;
        if (nIndex >= 0 && nIndex <= 2) get(Sender, "Edit142").Text = ["33", "39", "33"][nIndex];
    });
    // Original ComboBox6Change handles both axle profiles on a user selection.
    // Applying a dump does not dispatch this event (otherwise INI values could
    // overwrite the loaded coefficients).
    register("ComboBox6Change", Sender => {
        const objIni = fnIni();
        for (const [strCombo,strExh,strInj,strAxle,arrExh,arrInj] of [
            ["ComboBox6","Edit23","Edit24","Front",[12,16],[7,9]],
            ["ComboBox7","Edit25","Edit28","Rear",[10,13],[5,6]]
        ]) {
            const nIndex = get(Sender,strCombo).ItemIndex;
            if (nIndex !== 1 && nIndex !== 2) continue;
            const strSection = "Kpress" + nIndex;
            get(Sender,strExh).Text = objIni.ReadInteger(strSection,"K_Exhaust_" + strAxle,arrExh[nIndex-1]);
            get(Sender,strInj).Text = objIni.ReadInteger(strSection,"K_Inject_" + strAxle,arrInj[nIndex-1]);
        }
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
        this.mapTabButtons = new Map();
        this.mapPatches = new Map();
        const visit = (strForm, objNode) => {
            const p = objNode.props;
            this.mapState.set(strForm + "." + objNode.name, {
                Highlighted: p.Highlighted === "True",
                Color: (p.Color || "clBtnFace").toLowerCase(),
                Text: text(p.Text || (objNode.type === "TSpinEdit" ? p.Value : "") || p["Lines.Strings"] || ""),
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
                    if (strProp === "Highlighted") {
                        const elButton = this.mapTabButtons.get(strKey);
                        if (elButton) componentProperties(elButton).Highlighted = value;
                    }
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

    mountTabButton(strForm, strName, el) {
        const strKey = strForm + "." + strName;
        this.mapTabButtons.set(strKey, el);
        const objState = this.mapState.get(strKey);
        if (objState) componentProperties(el).Highlighted = objState.Highlighted;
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
    applyParamMode(fnGet);
    objState.FrontAxis_EmptyLoad = nFront;
    objState.RearAxis_EmptyLoad = nRear;
    fnGet("Edit154").Text = String(nFront + nRear);
    fnGet("Button1").Enabled = Boolean(objState.Com_Connected_F);
    return true;
}

// Mode-dependent presentation from ParamChange, without changing numeric loads.
function applyParamMode(fnGet) {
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
}


// Apply only the decoded subset. No config is reapplied during periodic error reads.
function applyDiagnosticConfiguration(objValues, objLocalParams, fnGet) {
    for (const [strName, objProps] of Object.entries(objValues))
        for (const [strProp, value] of Object.entries(objProps)) fnGet(strName)[strProp] = value;
    const has = strName => Object.hasOwn(objValues, strName);
    CheckBox_140(fnGet, has);
    if (has("RadioGroup1")) applyParamMode(fnGet);
    // Calculate from the imported values only when both words are present.
    // A single complete word may be available in a truncated dump.
    if (has("Edit169") && has("Edit170")) {
        objLocalParams.FrontAxis_EmptyLoad = Number(fnGet("Edit169").Text);
        objLocalParams.RearAxis_EmptyLoad = Number(fnGet("Edit170").Text);
        fnGet("Edit154").Text = String(objLocalParams.FrontAxis_EmptyLoad + objLocalParams.RearAxis_EmptyLoad);
    } else if (has("Edit169") || has("Edit170")) {
        // No mixed total from two different sources.
        fnGet("Edit154").Text = "";
    }
    fnGet("Button1").Enabled = false;
}


// Apply live configuration to the same VCL state as local snapshots,
// including unmounted pages. Record every actual write by the dependency
// cascade so that the former local state can be restored on disconnect.
function applyLiveDiagnosticConfiguration(objValues,objLocalParams,fnGet) {
    const mapUndo=new Map(),objLocalBefore={...objLocalParams};
    let bRestored=false;
    const restore=()=>{
        if(bRestored)return;
        bRestored=true;
        for(const [name,props] of mapUndo)for(const [prop,value] of props)
            fnGet(name)[prop]=value;
        for(const key of Object.keys(objLocalParams))if(!Object.hasOwn(objLocalBefore,key))delete objLocalParams[key];
        Object.assign(objLocalParams,objLocalBefore);
    };
    const get=name=>new Proxy(fnGet(name),{
        set(target,prop,value){
            if(!mapUndo.has(name))mapUndo.set(name,new Map());
            if(!mapUndo.get(name).has(prop))mapUndo.get(name).set(prop,target[prop]);
            target[prop]=value;
            return true;
        }
    });
    try{applyDiagnosticConfiguration(objValues,objLocalParams,get);}
    catch(err){restore();throw err;}
    return restore;
}
