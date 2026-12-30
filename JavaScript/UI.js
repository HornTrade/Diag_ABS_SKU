// Построение форм, overlay, масштабирование и обработчики интерфейса.
"use strict";

const UI = (() => {
    const $ = id => document.getElementById(id);

    const status = s => $("status").textContent = s;
    let strTyreStatus = "Выберите типоразмер или введите размер. Только локальный расчёт.",
        bTyreStatusError = false;
    function updateTyreStatus(strMessage,bError) {
        strTyreStatus=strMessage;bTyreStatusError=Boolean(bError);
        for(const el of document.querySelectorAll("[data-tyre-status]")) {
            el.textContent=strMessage;el.dataset.tyreError=String(bTyreStatusError);
        }
    }
    function mountTyreCalculator(elGroup) {
        const doc=elGroup.ownerDocument,button=doc.createElement("button"),note=doc.createElement("p");
        button.type="button";button.textContent="Рассчитать";button.className="tyre-calc-button";
        button.title="Edit343Click: расчёт номинального диаметра";
        button.onclick=()=>EventRegistry.dispatch("Form1","Edit343Click",button);
        note.className="tyre-calc-note";note.dataset.tyreStatus="";note.dataset.tyreError=String(bTyreStatusError);
        note.textContent=strTyreStatus;note.setAttribute("role","status");
        elGroup.append(button,note);
    }


    const pageOverlays = new Map();
    const objComponentState = new ComponentState(forms);

    const stages = new Map();
    const setSensorInputs = new Set(), setSensorActions = new Set();
    const visitSensorControls = (n,bSensor=false) => {
        const b=bSensor||["TabSheet29","TabSheet32"].includes(n.name);
        if (b && /^(TEdit|TMaskEdit|TSpinEdit|TMemo)$/.test(n.type)) setSensorInputs.add(n.name);
        if (b && /^(TButton|TSpeedButton|TBitBtn|TCheckBox|TRadioButton)$/.test(n.type) &&
            !["RdCFG","RdCFGSAS"].includes(n.name)) setSensorActions.add(n.name);
        n.children.forEach(c=>visitSensorControls(c,b));
    };
    visitSensorControls(forms.Form1);
    setSensorActions.add("Button47"); setSensorActions.add("Button48");
    const setMeasurementInputs=new Set([...arrAGSOscEdits,...arrTrailerOscEdits].map(n=>"Edit"+n));
    const setCANInputs=new Set([...arrCANfindEdits,...arrCANVAREdits,...arrCANTCOEdits].map(n=>"Edit"+n));
    const setCANChecks=new Set(arrCANTCOChecks.map(n=>"CheckBox"+n));
    const setVDCInputs=new Set([...arrVDCTestEdits,...arrConfigOscEdits].map(n=>"Edit"+n));
    const setVDCChecks=new Set(arrVDCTestChecks.map(n=>"CheckBox"+n));
    const setConfigOscActions=new Set(["Button60","Button61","Button62","Button65","Button69","Button72"]);
    // The original VDC test controls drive hardware. None is available in static mode.
    const setMeasurementActions=new Set();
    const visitMeasurementControls=(n,bVDC=false)=>{
        const b=bVDC||n.name==="TabSheet16"||n.name==="TabSheet17";
        if (b&&["TestPulsClick","LampVDCClick","Button40Click","CalibrovkaDSCsenClick"].includes(n.props.OnClick))
            setMeasurementActions.add(n.name);
        n.children.forEach(c=>visitMeasurementControls(c,b));
    };
    visitMeasurementControls(forms.Form1);
    const setSensOscInputs=new Set(["Edit425","Edit13"]);
    const setLampOscActions=new Set(["LampABS","LampASR","LampVDC"]);
    let fnRefreshSensOsc=()=>{},fnRefreshSensorMemoryButtons=()=>{};
    let fnRefreshOsc=()=>{},fnPauseOsc=()=>{},fnClearOsc=()=>{},fnRewindOsc=()=>{};
    let fnAttachMonitorSymbols=(_kind,v)=>v,fnNotifyMonitorRAMMap=()=>{};
    let fnLiveOscView=()=>null,fnLiveOscAction=()=>false;
    let fnRefreshCan=()=>{},fnPauseCan=()=>{},fnCanSelect=()=>{},fnCanChannel=()=>{},fnCanClear=()=>{},fnCanRewind=()=>{};
    let fnLiveCanView=()=>null,fnLiveCanAction=()=>false,fnLiveCanStatus=()=>null,fnRefreshLiveCan=()=>{};
    let fnRefreshRoadReview=()=>{},fnLoadRoadFile=()=>{},fnRoadFormat=()=>{},fnRoadTimeStep=()=>{},fnRoadLeave=()=>{};
    let fnRoadLiveModel=()=>null,fnRoadLiveAction=()=>false,fnRoadLiveStatus=()=>null,fnRefreshRoadLive=()=>{};
    const setOscAddressFields=new Set(arrOscIniAddresses.map(a=>a[0]));
    let fnRefreshOscIniAddresses=()=>{},fnRefreshOscSelectors=()=>{},fnSelectOscProfile=()=>{};
    // Panel8 contains only two explicitly selected local RAM maps.
    // The hardware update button and MCU selector remain inert.
    const setOscHardwareControls=new Set(["Button3","rg3"]);
    let fnRefreshOscRAMAccess=()=>{},fnCloseOscRAMPicker=()=>false,fnLoadOscRAMFile=()=>{},
        fnFilterOscRAM=()=>{},fnPageOscRAM=()=>{},fnOpenOscATMELPicker=()=>{},
        fnRefreshOscATMELPicker=()=>{},fnFilterOscATMEL=()=>{},fnPageOscATMEL=()=>{};
    let nRadioGroupId = 0;

    let objDumpEditor = null, objDumpInspection=null, nDumpSelected=-1;
    let objConstFile=null,nConstBase=0,strConstState="Выберите Abs_Const.asm";
    let fnLoadConstFile=()=>{},fnConstBase=()=>{},fnClearConstFile=()=>{},fnRefreshDumpInfo=()=>{};
    let objATMELFile=null,strATMELState="Выберите INC",objROMFile=null,strROMState="Выберите S19";
    let strProgramStart="",nProgramStart,strROMInputError="";
    let fnLoadATMELFile=()=>{},fnClearATMELFile=()=>{},fnSaveATMELFile=()=>{};
    let fnLoadROMFile=()=>{},fnClearROMFile=()=>{},fnROMStart=()=>{},fnROMView=()=>null;
    let strDumpName = "dump.bin";
    let objRoadFile = null,fnRefreshRecordMapUI=()=>{};
    let fnConnectPolygon = () => {};
    let fnMainPage = () => {},fnUpdateLivePage=()=>{},fnPagePollToggle=()=>{};
    let strMainPage = "DataSheet";
    let elMainTabs = null;

    // Browser download is explicit and never writes to the ECU.
    function downloadBinary(strFileName, bufData) {
        const strUrl = URL.createObjectURL(new Blob([bufData], {
            type: "application/octet-stream"
        }));
        const elLink = document.createElement("a");
        elLink.href = strUrl;
        elLink.download = strFileName;
        document.body.append(elLink);
        elLink.click();
        elLink.remove();
        setTimeout(() => URL.revokeObjectURL(strUrl), 1000);
    }

    function renderGdump(elGrid) {
        const objDump=objDumpInspection||objDumpEditor;
        if (!objDump) {elGrid.textContent="Нет загруженного дампа";return;}
        const elTable = document.createElement("table");
        const arrCells = objDump.ViewDump();
        arrCells.forEach((arrRow, nRow) => {
            const elRow = elTable.insertRow();
            arrRow.forEach((strValue, nCol) => {
                const elCell = elRow.insertCell();
                if (nRow === 0 || nCol === 0) {
                    elCell.textContent = strValue;
                    return;
                }
                const elInput = document.createElement("input");
                elInput.type = "text";
                elInput.inputMode = "numeric";
                elInput.value = strValue;
                const nOffset=(nRow-1)*16+nCol-1;
                const nAddress=(objDumpInspection?.nBase??0)+nOffset;
                elInput.setAttribute("aria-label","Byte "+nAddress.toString(16).toUpperCase().padStart(4,"0"));
                elInput.title="HEX "+ByteToHexStr(Number(strValue))+" · DEC "+strValue;
                elInput.onfocus=()=>{nDumpSelected=nOffset;fnRefreshDumpInfo();};
                if(objDumpInspection) {
                    elInput.readOnly=true;
                    const b=objDumpInspection.ViewByte(nOffset);
                    elInput.title="Адрес "+nAddress.toString(16).toUpperCase().padStart(4,"0")+" · HEX "+b.strHex+" · DEC "+strValue+(b.strName?" · "+b.strName:"");
                    elCell.append(elInput);
                    return;
                }
                const objEditor=objDumpEditor;
                elInput.onchange = () => {
                    if(objDumpEditor!==objEditor) return;
                    try {
                        if (elInput.value === "") throw new RangeError("Byte");
                        objEditor.GdumpSetEditText(null, nCol, nRow, elInput.value);
                        elInput.value = String(objDumpEditor.dataArray[(nRow - 1) * 16 + nCol - 1]);
                        elInput.classList.add("dump-edited");
                        elInput.title="HEX "+ByteToHexStr(Number(elInput.value))+" · DEC "+elInput.value;
                        status("Изменено байтов: " + objDumpEditor.collectPendingChanges().length);
                        fnRefreshDumpInfo();
                    } catch (objError) {
                        elInput.value = String(objDumpEditor.dataArray[(nRow - 1) * 16 + nCol - 1]);
                        status("Допустимы целые числа 0–255");
                    }
                };
                if (objDumpEditor.changeArray[(nRow - 1) * 16 + nCol - 1]) {
                    elInput.classList.add("dump-edited");
                }
                elCell.append(elInput);
            });
        });
        elGrid.replaceChildren(elTable);
    }

    function dumpChecksumText(c) {
        if(c.strState==="none") return "Контрольная сумма не задана";
        if(c.strState==="missing") return "Недостаточно данных (нужно "+c.nRequired+" байт)";
        return (c.strState==="match"?"Сумма совпадает":"Сумма не совпадает")+
            "\nВ файле: "+c.nStored+"\nРасчёт: "+c.nExpected;
    }

    function renderDumpInfo(elForm) {
        const elInfo=elForm?.querySelector("[data-dump-info]");
        if(!elInfo) return;
        const obj=objDumpInspection||objDumpEditor;
        if(!obj){elInfo.textContent="Нет файла";return;}
        const a=obj.dataArray;
        const b=objDumpInspection?.ViewByte(nDumpSelected)||
            (objDumpEditor&&nDumpSelected>=0&&nDumpSelected<a.length?{nAddress:nDumpSelected,nValue:a[nDumpSelected],strHex:ByteToHexStr(a[nDumpSelected]),strName:""}:null);
        const strAddr=n=>n.toString(16).toUpperCase().padStart(4,"0");
        elInfo.textContent=strDumpName+"\n"+a.length+" байт · "+(objDumpInspection?"просмотр":"редактор")+
            (b?"\nАдрес: "+strAddr(b.nAddress)+"\nDEC: "+b.nValue+" · HEX: "+b.strHex+(b.strName?"\n"+b.strName:""):"\nВыберите байт")+
            (objDumpInspection?"\n"+dumpChecksumText(objDumpInspection.ViewChecksum()):"\nИзменено: "+objDumpEditor.collectPendingChanges().length);
        elInfo.title=elInfo.textContent;
    }

    function renderConstReview(elDialog,objROMView=null,bUpdateGrid=true) {
        if(!elDialog) return;
        const get=n=>elDialog.querySelector(`[data-component="${n}"]`);
        const set=(n,str)=>{const el=get(n);el.textContent=str;el.title=str;};
        const obj=objConstFile?.objData, c=obj?.objChecksum;
        const triplet=n=>[Math.floor(n/65536),(n>>>8)&255,n&255].join("  ");
        set("Label4",objConstFile?.strFileName||"Нет файла");
        set("Label68","Размер EEPROM области: "+(obj?obj.dataArray.length:"—"));
        set("Label116",c?.nStored===undefined?"—":triplet(c.nStored));
        set("Label293",c?.nROM===undefined?"—":triplet(c.nROM));
        const objS19=objROMView?.objS19,objSum=objROMView?.objSum;
        const bSum=objSum?.nSum!==undefined;
        set("Label289","—");set("Label292","Из S19:");set("Label114",bSum?triplet(objSum.nSum):"—");
        let strROM="ROM: только сохранённая сумма.";
        let strLocal=objROMView?.strState||"Выберите S19";
        if(objS19) {
            const hex=n=>n.toString(16).toUpperCase().padStart(4,"0");
            strLocal=objROMView.strFileName+" · "+objS19.nRecords+" S1 · "+objS19.nBytes+" байт · "+hex(objS19.nMin)+"–"+hex(objS19.nMax);
            strROM="S19: "+strLocal+"\nСуммы строк и структура корректны.\nПропущено адресов: "+objS19.nGapBytes;
            if(objROMView.strInputError)strROM+="\n"+objROMView.strInputError;
            else if(!objSum)strROM+="\nУкажите Program_Start (HEX).";
            else if(!bSum)strROM+="\nНет S1 с адресом начала ≥ Program_Start.";
            else {
                strROM+="\nProgram_Start: "+hex(objSum.Program_Start)+"\nВ расчёте: "+objSum.nRecords+" S1 / "+objSum.nBytes+" байт.\nСумма ROM: "+objSum.nSum;
                strROM+="\n"+(c?.nROM===undefined?"Нет сохранённой суммы ROM.":(c.nROM===objSum.nSum?"ROM совпадает с Const.":"ROM не совпадает с Const."));
            }
        }
        else if(objROMView)strROM+="\n"+strLocal;
        if(objROMView?.strInputError)strLocal+=" · "+objROMView.strInputError;
        else if(objS19&&!objSum)strLocal+=" · Укажите Program_Start";
        else if(objSum&&!bSum)strLocal+=" · Нет подходящих S1";
        else if(bSum)strLocal+=" · Сумма: "+objSum.nSum+(c?.nROM===undefined?"":(c.nROM===objSum.nSum?" (совпадает)":" (не совпадает)"));
        const elROMStatus=elDialog.querySelector("[data-rom-status]");
        if(elROMStatus){elROMStatus.textContent=strLocal;elROMStatus.title=strROM;}
        const elStart=elDialog.querySelector("[data-rom-start]");
        if(elStart&&objROMView&&elStart.value!==objROMView.strProgramStart)elStart.value=objROMView.strProgramStart;
        get("Memo1").value=(obj?dumpChecksumText(c):strConstState)+"\n\n"+strROM+"\nДанные блока не читаются.";
        get("Button15").disabled=!obj;
        const elBase=elDialog.querySelector("[data-const-base]");
        if(elBase) elBase.value=nConstBase.toString(16).toUpperCase().padStart(4,"0");
        if(!bUpdateGrid)return;
        const elGrid=get("MotoGrid");
        if(!obj){elGrid.textContent="Нет загруженного файла констант";return;}
        const elTable=document.createElement("table");
        const add=(a,bHeader=false)=>{
            const row=elTable.insertRow();
            for (const s of a) {
                const cell=bHeader?document.createElement("th"):row.insertCell();
                if(bHeader) row.append(cell);
                cell.textContent=String(s);
            }
        };
        add(["Настройки","Adr (HEX)","Data (DEC)","Пояснение"],true);
        obj.arrRows.forEach(r=>add([r.strName,(nConstBase+r.nOffset).toString(16).toUpperCase().padStart(4,"0"),r.nValue,r.strComment]));
        elGrid.replaceChildren(elTable);
    }

    function renderATMELReview(elDialog) {
        if(!elDialog)return;
        const get=n=>elDialog.querySelector(`[data-component="${n}"]`);
        const obj=objATMELFile?.objData,elGrid=get("ATMEL_EPROM");
        const elLabel=get("Label69"),elStatus=elDialog.querySelector("[data-atmel-status]");
        const elRAM=elDialog.querySelector("[data-atmel-ram]");
        elLabel.textContent=objATMELFile?.strFileName||"Файл настроек ATMEL";
        elLabel.title=elLabel.textContent+" — двойной щелчок: открыть INC";
        elGrid.hidden=false;
        elDialog.querySelector("[data-atmel-save]").disabled=!obj;
        elStatus.textContent=obj?obj.nEEPROM+" EQU · "+obj.arrRAM.length+" адресов RAM · только просмотр":strATMELState;
        elStatus.title=elStatus.textContent;
        if(!obj){elGrid.textContent="Нет загруженного файла INC";elRAM.textContent="RAM — нет карты";return;}
        const table=(arrHead,arrRows)=>{
            const elTable=document.createElement("table");
            const head=elTable.insertRow();
            for(const s of arrHead){const th=document.createElement("th");th.textContent=s;head.append(th);}
            for(const a of arrRows) {
                const row=elTable.insertRow();
                for(const s of a){const cell=row.insertCell();cell.textContent=String(s);}
                if(a.length===1)row.children[0].colSpan=arrHead.length;
            }
            return elTable;
        };
        elGrid.replaceChildren(table(["Имя","EQU","Пояснение"],obj.arrParams.map(r=>r.bComment?[r.strName]:[r.strName,r.strValue,r.strComment])));
        elRAM.replaceChildren(table(["RAM: имя","Adr (HEX)","Adr (DEC)","Пояснение"],obj.arrRAM.map(r=>[r.strName,r.nAddress.toString(16).toUpperCase().padStart(4,"0"),r.nAddress,r.strComment])));
    }

    function updateScale(host) {
        const stage = stages.get(host);
        if (!stage)
            return;
        const form = stage.firstElementChild, w = parseFloat(form.style.width), h = parseFloat(form.style.height);
        const mode = $("zoom").value, available = host.clientWidth - parseFloat(getComputedStyle(host).paddingLeft) - parseFloat(getComputedStyle(host).paddingRight);
        const scale = mode === "auto" ? Math.max(0.25, Math.min(2, available / w)) : Number(mode);
        if (!Number.isFinite(scale) || available <= 0)
            return;
        form.style.transform = `scale(${scale})`;
        stage.style.width = Math.ceil(w * scale) + "px";
        stage.style.height = Math.ceil(h * scale) + "px";
    }

    const resizeObserver = new ResizeObserver(entries => entries.forEach(({ target }) => updateScale(target)));

    function mountForm(host, form) {
        const stage = document.createElement("div");
        stage.className = "scale-stage";
        stage.append(form);
        host.replaceChildren(stage);
        stages.set(host, stage);
        resizeObserver.observe(host);
        updateScale(host);
    }

    // The selected page is a navigation property, independent of VCL Highlighted.
    // Each nav owns only its own direct buttons (nested PageControls keep their selection).
    function selectTabButton(elTabs, strPage) {
        if (!elTabs) return;
        for (const elButton of elTabs.children) {
            const bActive = elButton.dataset.page === strPage;
            elButton.dataset.tabActive = String(bActive);
            if (bActive) elButton.setAttribute("aria-current", "true");
            else elButton.removeAttribute("aria-current");
        }
    }

    // Explicit tab navigation, rather than focus events bubbling from child edits.
    function dispatchPageTree(elPage) {
        for (const elChild of elPage.children) {
            if (elChild.dataset.pageControl !== "true") continue;
            const strHandler = elChild.dataset.pageChange;
            if (strHandler) EventRegistry.dispatch("Form1", strHandler, elChild);
            const elActive = Array.from(elChild.children).find(el => el.dataset.component === elChild.dataset.activePage);
            if (elActive) dispatchPageTree(elActive);
        }
    }

    // Draw the original 25-by-25 grid and stored byte traces. The view model
    // owns timing, trace reset, selection and the 599-sample sweep.
    // Presentation only; no writes to the selected map, INI, ECU or files.
    function renderMonitorChannelMap(elDialog,m,objFiles={},objRAMMap=null) {
        const q=s=>elDialog.querySelector(s);
        const strSource={current:"Текущий монитор (без 62)",ini:"20 адресов из INI",trace:"COM4 — карта из трассы"}[m.strOscSource];
        q("#monitorMapStatus").textContent="Выбрана: "+strSource+
            " · Обычная карта: "+(m.bOscConfirmed?"ACK 22 получен":"не подтверждена")+
            " · CAN: "+(m.bCANConfirmed?"ACK 22 получен":"не подтверждён");
        q("#monitorOscRecordStatus").textContent=m.nOscFrames?
            "Запись COM в памяти: "+m.nOscChannels+" каналов, "+m.nOscFrames+" кадров · "+
                (m.bOscRecorded?"адреса первого принятого кадра":"адреса неизвестны"):
            "Записи COM в памяти нет.";
        q("#monitorCANRecordStatus").textContent=m.nCANFrames?
            "Запись CAN COM в памяти: "+m.nCANFrames+" кадров · "+
                (m.bCANRecorded?"адреса первого принятого кадра":"адреса неизвестны"):
            "Записи CAN COM в памяти нет.";
        const addr=n=>FormatMonitorSymbolAddress(objRAMMap,n);
        const rows=[
            [q("#monitorOscRows"),m.arrOsc.map((r,i)=>[r.strChannel,r.strEdit,addr(r.nLocal),addr(r.nPlanned),addr(r.nConfirmed),addr(r.nRecorded),addr(objFiles.osc?.objPassport?.addresses?.[i])])],
            [q("#monitorCANRows"),m.arrCAN.map((r,i)=>[r.strChannel,r.bAssigned?addr(r.nHeader):"не назначен",
                r.bAssigned?addr(r.nConfirmed):"не назначен",r.bAssigned?addr(r.nRecorded):"не назначен",
                !r.bAssigned&&objFiles.can?.objPassport?"не назначен":addr(objFiles.can?.objPassport?.addresses?.[i])])]
        ];
        // Refresh changing counters without rebuilding the table each frame.
        for(const [el,arr] of rows) {
            const strKey=JSON.stringify(arr);
            if(el.dataset.mapKey===strKey)continue;
            const d=el.ownerDocument;
            el.replaceChildren(...arr.map(a=>{
                const tr=d.createElement("tr");
                for(const str of a){const td=d.createElement("td");td.textContent=str;td.title=str;tr.append(td);}
                return tr;
            }));
            el.dataset.mapKey=strKey;
        }
    }

    function renderOscilloscope(elDialog,objView) {
        if (!elDialog) return;
        const get=n=>elDialog.querySelector(`[data-component="${n}"]`);
        objView.arrChannels.forEach((c,i)=>{
            const elLabel=get(c.OscLabel),elCheck=get(c.CheckBox)?.querySelector(":scope > input");
            if (elCheck) {
                elCheck.disabled=!c.Available;
                elCheck.checked=c.Enabled;
            }
            if (elLabel) {
                elLabel.textContent=objView.arrCaptions[i];
                elLabel.style.width="24px";
                elLabel.style.color=c.Color;
                elLabel.title=c.Available?(c.Enabled?"Ch"+(i+1)+": "+(objView.arrCaptions[i]||"нет данных"):"Ch"+(i+1)+": скрыт"):
                    "Ch"+(i+1)+": отсутствует в формате записи";
                elLabel.title+=" · "+c.Color.toUpperCase()+" · двойной щелчок или Enter: цвет";
                const strDetail=objView.arrMonitorAddressDetails?.[i];
                if(c.Available&&strDetail)elLabel.title+=" · "+strDetail;
                elLabel.ariaLabel=elLabel.title;
            }
        });
        const elButton=get("Button10"),bReady=objView.nTotal>0,bLive=objView.bLive===true;
        if (elButton) {
            elButton.textContent=objView.bConfiguring?"Настройка…":objView.bPausing?"Пауза…":objView.bRunning?"Running":"Paused";
            elButton.title=bLive?(objView.bRunning?"Пауза после полного кадра COM":"Начать / продолжить чтение COM"):
                objView.bRunning?"Пауза":objView.nIndex===objView.nTotal&&bReady?"Воспроизвести сначала":"Воспроизвести / продолжить";
            elButton.disabled=bLive?(objView.bConfiguring||objView.bPausing||!objView.bRunning&&!objView.bCanStart):!bReady;
            if(bLive&&objView.strMonitorHint)elButton.title=objView.strMonitorHint;
            else if(bLive&&!objView.bRunning&&objView.bReloadMap)elButton.title="Настроить карту 62 и начать / продолжить COM";
        }
        const elClear=elDialog.querySelector("[data-osc-action='clear']"),elRewind=elDialog.querySelector("[data-osc-action='rewind']");
        if (elClear) elClear.disabled=!bReady||!objView.arrSweep.length;
        if (elRewind) elRewind.disabled=bLive||!bReady;
        const elMessage=elDialog.querySelector(".overlay-status");
        if (elMessage&&bLive) elMessage.textContent="COM · "+(objView.bConfiguring?"настройка 62":objView.bPausing?"завершение кадра":objView.bRunning?"чтение":"запись на паузе")+
            " · "+objView.NumberOsc+" каналов · "+objView.nTotal+"/"+objView.nLimit+" кадров"+
            (objView.nTimestamp===undefined?"":" · TimerSynch "+objView.nTimestamp+" ms")+
            " · X: отсчёты · Y: 0–255 · назначение каналов по настройке ЭБУ"+(objView.strMonitorHint?" · "+objView.strMonitorHint:"");
        else if (elMessage) elMessage.textContent=(!bReady?"Загрузите дорожную запись в боковой панели (12/16/20/24 канала).":
            "Кадр "+objView.nIndex+"/"+objView.nTotal+
            (objView.nTimestamp===undefined?"":" · TimerSynch "+objView.nTimestamp+" ms")+
            " · "+(objView.bRunning?"воспроизведение":objView.nIndex===objView.nTotal?"завершено":"пауза")+
            " · X: отсчёты, Y: 0–255")+" · Двойной щелчок по подписи канала: цвет";
        const elCanvas=get("OscBox"),ctx=elCanvas?.getContext?.("2d");
        if (!ctx) return;
        const w=elCanvas.width,h=elCanvas.height;
        ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);
        ctx.lineWidth=1;ctx.strokeStyle="#c5c5c5";
        ctx.setLineDash?.([1,2]);
        ctx.beginPath();
        for(let x=0;x<w;x+=25) {ctx.moveTo(x+0.5,0);ctx.lineTo(x+0.5,h);}
        for(let y=h-1;y>=0;y-=25) {ctx.moveTo(0,y+0.5);ctx.lineTo(w,y+0.5);}
        ctx.moveTo(0,0.5);ctx.lineTo(w,0.5);ctx.stroke();
        ctx.setLineDash?.([]);
        objView.arrChannels.forEach((c,i)=>{
            if (!c.Enabled||!objView.arrSweep.length) return;
            ctx.strokeStyle=c.Color;ctx.lineWidth=1;
            ctx.beginPath();
            objView.arrSweep.forEach((f,j)=>{
                const x=j+1,y=h-1-f.Osc[i];
                if(j===0){ctx.moveTo(x,y);ctx.lineTo(x+0.5,y);} else ctx.lineTo(x,y);
            });
            ctx.stroke();
        });
        if (!objView.arrSweep.length) {
            ctx.font="12px Arial";ctx.fillStyle="#555";
            ctx.fillText(bLive?(bReady?"Развёртка очищена":"Ожидание полного кадра COM"):bReady?(objView.bRunning?"Развёртка очищена":objView.nIndex?"Развёртка очищена · пауза":"Нажмите Paused для запуска"):"Нет загруженной записи",12,18);
        }
        elCanvas.title=bLive?"OscBox: COM · исходные байты · 599 отсчётов на развёртку":
            "OscBox: сохранённые байты · 599 отсчётов на развёртку";
    }

    // CANOssBox: original raw byte view; Graph switches to local D0–D7.
    function renderCanOscilloscope(elDialog,objView,objCOMState=null) {
        if (!elDialog) return;
        const get=n=>elDialog.querySelector(`[data-component="${n}"]`);
        const q=s=>elDialog.querySelector(s);
        const bReady=objView.nFileTotal>0;
        const elPlay=get("Button28"),elGraph=get("Button27"),elSave=get("Button29");
        elPlay.disabled=objView.bLive?!!objView.bPausing||!objView.bRunning&&!objView.bCanStart:!bReady;
        elPlay.textContent=objView.bPausing?"Пауза…":objView.bRunning?"Stop Test":"Start Test";
        elPlay.title=objView.bLive?"COM: начать / остановить запись CAN с настройкой монитора 62":
            objView.bRunning?"Пауза локального воспроизведения":"Воспроизвести / продолжить запись CAN";
        elGraph.disabled=!bReady;
        elGraph.textContent=objView.bDecoded?"Raw":"Graph";
        elGraph.title=objView.bDecoded?"Исходные Ch1–Ch12":"Декодированные байты D0–D7";
        elSave.disabled=!bReady||!!objView.bLive&&(objView.bRunning||objView.bPausing||objCOMState?.bMonitorBusy);
        elSave.title=objView.bLive?"Сохранить CAN BIN (28 байт, формат 20)":"Сохранить исходную запись CAN без изменений";
        q("[data-can-action=clear]").disabled=!objView.arrSweep.length;
        q("[data-can-action=rewind]").disabled=!bReady||!!objView.bLive;
        if(objCOMState){
            const elSource=q("[data-can-source]");
            if(elSource){
                elSource.value=objView.bLive?"com":"file";
                if(elSource.options?.[1])elSource.options[1].disabled=!objCOMState.bAvailable&&!objView.bLive;
            }
        }
        const elSelect=q("[data-can-id]");
        // Do not recreate options on every timer tick (keyboard focus stays stable).
        if (elSelect.arrIDs!==objView.arrIDs||elSelect.bDecoded!==objView.bDecoded) {
            const a=objView.bDecoded?objView.arrIDs:["*",...objView.arrIDs];
            const elOptions=document.createDocumentFragment();
            for (const strID of a) {
                const el=document.createElement("option");
                el.value=strID;
                el.textContent=strID==="*"?"Все сообщения":strID;
                elOptions.append(el);
            }
            elSelect.replaceChildren(elOptions);
            elSelect.arrIDs=objView.arrIDs;
            elSelect.bDecoded=objView.bDecoded;
        }
        elSelect.disabled=!bReady;
        elSelect.value=objView.strID;
        q("[data-can-mode]").textContent=objView.bDecoded?"Graph · D0–D7":"Raw · Ch1–Ch12";
        q("[data-can-progress]").textContent=(objView.bLive?"COM · "+(objView.bConfigured?"монитор настроен":objView.nFileTotal?"запись в памяти":"ожидание 62")+" · ":"")+
            (!bReady?(objView.bLive?"Нажмите Start Test после начального чтения.":"Загрузите запись CAN в боковой панели.") :
            "Кадр "+objView.nIndex+"/"+objView.nTotal+" · формат "+objView.NumberOsc+
            (objView.strFrameID?" · ID "+objView.strFrameID+" · "+objView.nTimestamp+" ms":"")+
            " · "+(objView.bPausing?"завершение кадра":objView.bRunning?(objView.bLive?"регистрация":"воспроизведение"):objView.bLive?"пауза":objView.nIndex===objView.nTotal?"завершено":"пауза")+
            (objView.bMarker?" · служебная метка":"")+(objView.bLimit?" · предел записи":""));
        const arrLabels=Array.from(q("[data-can-channels]").children);
        arrLabels.forEach((el,i)=>{
            const c=objView.arrChannels[i];
            el.hidden=!c;
            if (!c) return;
            const input=el.querySelector("input");
            input.disabled=!bReady;
            input.checked=c.Enabled;
            el.querySelector("span").textContent=c.Caption;
            const val=el.querySelector("output");
            val.textContent=c.Value||"—";
            val.style.borderBottomColor=c.Color;
            el.title=c.Caption+": "+(c.Enabled?(c.Value||"нет данных"):"скрыт");
            const strDetail=objView.arrMonitorAddressDetails?.[i];
            if(strDetail)el.title+=" · "+strDetail;
        });
        const elCanvas=get("CANOssBox"),ctx=elCanvas?.getContext?.("2d");
        if (!ctx) return;
        const w=elCanvas.width,h=elCanvas.height;
        ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);
        ctx.lineWidth=1;ctx.strokeStyle="#c5c5c5";
        ctx.setLineDash?.([1,2]);ctx.beginPath();
        for(let x=0;x<w;x+=25){ctx.moveTo(x+0.5,0);ctx.lineTo(x+0.5,h);}
        for(let y=h-1;y>=0;y-=25){ctx.moveTo(0,y+0.5);ctx.lineTo(w,y+0.5);}
        ctx.stroke();ctx.setLineDash?.([]);
        objView.arrChannels.forEach((c,i)=>{
            if (!c.Enabled||!objView.arrSweep.length) return;
            ctx.strokeStyle=c.Color;ctx.beginPath();
            objView.arrSweep.forEach((a,j)=>{
                const x=j+1,y=h-1-a[i];
                if(j===0){ctx.moveTo(x,y);ctx.lineTo(x+0.5,y);} else ctx.lineTo(x,y);
            });
            ctx.stroke();
        });
        if (!objView.arrSweep.length) {
            ctx.font="12px Arial";ctx.fillStyle="#555";
            ctx.fillText(bReady?(objView.nIndex?"Развёртка очищена":"Нажмите Start Test"):"Нет загруженной записи CAN",12,18);
        }
        elCanvas.title="CANOssBox: "+(objView.bLive?"COM · ":"")+"X — отсчёты (595), Y — байты (0–255)";
    }

    // Static RoadTestBox: the original component identities and raw byte coordinates.
    function renderRoadReview(elDialog,objView,nFallback,strLoadState="",objLiveState=null) {
        if (!elDialog) return;
        const get=n=>elDialog.querySelector(`[data-component="${n}"]`);
        const bReady=objView.nTotal>0;
        const set=(n,str,strTitle=str)=>{
            const el=get(n);
            if (el) {el.textContent=str;el.title=strTitle;}
        };
        objView.arrChannels.forEach((c,i)=>{
            const el=get(c.CheckBox),input=el?.querySelector(":scope > input"),label=el?.querySelector(".control-caption");
            if (!el||!input||!label) return;
            input.disabled=!c.Available;
            input.checked=c.Enabled;
            label.textContent=c.Value||c.Caption;
            label.style.borderBottomColor=c.Color;
            el.title=c.Caption+": "+(c.Available?(c.Value||"нет отсчёта"):"нет в формате");
            const strDetail=objView.arrMonitorAddressDetails?.[i];
            if(c.Available&&strDetail)el.title+=" · "+strDetail;
        });
        const elScroll=get("ScrollBar1");
        elScroll.min="0";elScroll.max=String(objView.nMaxOffset);
        elScroll.value=String(objView.nOffset);
        elScroll.disabled=!bReady||!objView.nMaxOffset||!!objView.bAcquiring;
        elScroll.title="ScrollBar1: смещение "+objView.nOffset+" / "+objView.nMaxOffset;
        const elStep=get("Edit38");
        if (elStep.value!==String(objView.nTimeStep)&&elStep!==elStep.ownerDocument?.activeElement)
            elStep.value=String(objView.nTimeStep);
        get("Button7").disabled=!bReady||!!objView.bAcquiring||!!objView.bLive&&!!objLiveState?.bMonitorBusy;
        const elFormat=elDialog.querySelector("[data-road-format]");
        if (elFormat) {elFormat.value=String(nFallback);elFormat.disabled=!!objView.bLive;}
        const elSource=elDialog.querySelector("[data-road-source]");
        if(elSource){
            elSource.value=objView.bLive?"com":"file";
            if(elSource.options?.[1])elSource.options[1].disabled=!objLiveState?.bAvailable&&!objView.bLive;
        }
        if(objLiveState){
            const elStart=get("Button6"),bRunning=objLiveState.strOscState==="running",
                bPausing=objLiveState.strOscState==="pausing";
            const bEnabled=bRunning||objLiveState.bCanStart;
            elStart.disabled=!bEnabled;elStart.inert=!bEnabled;
            elStart.style.opacity=bEnabled?"":".55";
            elStart.textContent=objLiveState.strOscState==="configuring"?"Настройка…":bPausing?"Пауза…":bRunning?"Stop Test":"Start Test";
            elStart.title=bPausing?"Завершение полного кадра":bRunning?"Приостановить запись COM":
                objLiveState.strMonitorHint||(objLiveState.bReloadMap?"Настроить карту 62 и начать / продолжить COM":"Начать / продолжить чтение настроенного монитора ЭБУ через COM");
        }
        set("Label81",bReady?String(objView.nDuration):"—","Длительность записи (мс)");
        set("Label85",objView.strFileName||"—",objView.strFileName||"Нет записи");
        set("Label263",bReady?objView.NumberOsc+" кан.":"—",objView.strFormat+(objView.nMarker?" · маркер Delphi":""));
        const c=objView.objCursor;
        set("Label99",c?"Y: "+(objView.nPlotBottom-c.nY):"Y: —");
        set("Label100",c?"X: "+objView.nTimestamp+" ms"+(objView.bFirstEstimated?"*":""):"X: —",c?"TimerSynch: "+objView.nTimestamp+" мс"+(objView.bFirstEstimated?" (первое время заменено маркером Delphi)":""):"TimerSynch: нет отсчёта");
        set("Label70","deltaX: "+(objView.nDelta===undefined?"—":objView.nDelta+" ms"),"Режим временного интервала: щёлкните график, затем переместите указатель");
        set("Label126",objView.fSlope===undefined?"A: —":"A: "+objView.fSlope.toFixed(2)+" m/s² · "+objView.fG.toFixed(2)+" g",
            "Условная линейка Delphi (4 единицы байта = 1 км/ч), не измерение ускорения");
        get("Label70").setAttribute("aria-pressed",String(objView.strMode==="time"));
        get("Label126").setAttribute("aria-pressed",String(objView.strMode==="slope"));
        for(const n of ["Label70","Label126"])get(n).setAttribute("aria-disabled",String(!!objView.bAcquiring));
        const elStatus=elDialog.querySelector(".overlay-status");
        const strStatus=(objView.bLive?("COM · "+(objView.strOscState==="running"?"Запись":objView.strOscState==="pausing"?"Завершение кадра": "Просмотр")+(objLiveState?.bLimit?" · предел записи":"")+" · "):"")+(bReady?("Кадры "+(objView.nOffset+1)+"–"+(objView.nOffset+objView.arrSweep.length)+
            " / "+objView.nTotal+" · "+objView.NumberOsc+" кан. · "+(objView.strMode==="time"?"Интервал времени":"Условная линейка A")+
            (objView.nMarker?" · маркер Delphi (* первое время условное)":"")):(objView.bLive?"Нет кадров COM":strLoadState||"Загрузите дорожную запись"));
        const strMessage=strStatus+(objLiveState?.strMonitorHint?" · "+objLiveState.strMonitorHint:"");
        if (elStatus&&elStatus.textContent!==strMessage) elStatus.textContent=strMessage;
        const elCanvas=get("RoadTestBox"),ctx=elCanvas?.getContext?.("2d");
        if (!ctx) return;
        const w=elCanvas.width,h=elCanvas.height,y0=objView.nPlotBottom;
        ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);
        ctx.strokeStyle="#ccc";ctx.lineWidth=1;ctx.setLineDash?.([1,2]);ctx.beginPath();
        for (let y=y0;y>=0;y-=20) {ctx.moveTo(0,y+0.5);ctx.lineTo(w,y+0.5);}
        ctx.stroke();ctx.setLineDash?.([]);
        ctx.strokeStyle="#bbb";ctx.beginPath();ctx.moveTo(0,132.5);ctx.lineTo(w,132.5);ctx.stroke();
        ctx.strokeStyle="#aaa";ctx.setLineDash?.([3,3]);ctx.beginPath();
        for (const m of objView.arrMarkers) {ctx.moveTo(m.nX+0.5,0);ctx.lineTo(m.nX+0.5,y0);}
        ctx.stroke();ctx.setLineDash?.([]);
        ctx.fillStyle="#555";ctx.font="10px Arial";
        let nLast=-100;
        for (const m of objView.arrMarkers) {
            const nX=Math.max(0,Math.min(w-62,m.nX));
            if (nX-nLast>=64) {ctx.fillText(String(m.nTime),nX,h-4);nLast=nX;}
        }
        objView.arrChannels.forEach((ch,i)=>{
            if (!ch.Enabled||!objView.arrSweep.length) return;
            ctx.strokeStyle=ch.Color;ctx.beginPath();
            objView.arrSweep.forEach((f,j)=>{
                const y=y0-f.Osc[i];
                if(j===0){ctx.moveTo(j,y);ctx.lineTo(j+0.5,y);}else ctx.lineTo(j,y);
            });
            ctx.stroke();
        });
        const a=objView.objAnchor;
        if (a||c) {
            ctx.strokeStyle="#1260a4";ctx.lineWidth=1;ctx.setLineDash?.([4,3]);ctx.beginPath();
            if (objView.strMode==="time") {
                for (const p of [a,c]) if (p){ctx.moveTo(p.nX+0.5,0);ctx.lineTo(p.nX+0.5,y0);}
            } else if (a) {
                ctx.moveTo(a.nX-5,a.nY);ctx.lineTo(a.nX+5,a.nY);
                ctx.moveTo(a.nX,a.nY-5);ctx.lineTo(a.nX,a.nY+5);
                if (c) {ctx.moveTo(a.nX,a.nY);ctx.lineTo(c.nX,c.nY);}
            }
            ctx.stroke();ctx.setLineDash?.([]);
        }
        if (!bReady) {
            ctx.font="12px Arial";ctx.fillStyle="#555";
            ctx.fillText(objView.bLive?"Нет кадров COM":"Нет загруженной дорожной записи",12,18);
        }
        elCanvas.title="RoadTestBox: "+(objView.bLive?"COM · ":"")+"X — кадры, Y — байты 0–255"+(objView.bAcquiring?"; последние 600 кадров":"; щелчок ставит метку");
    }

    // Two local columns with original row indices. Keep row elements when only
    // selection changes so focus and the list's scroll position are preserved.
    function renderOscSelectorGrid(elGrid,objCatalog,nSelected,strHandler) {
        if(!elGrid)return;
        const bRebuild=elGrid.objSelectorCatalog!==objCatalog;
        if(bRebuild) {
            const doc=elGrid.ownerDocument;
            elGrid.objSelectorCatalog=objCatalog;
            elGrid.dataset.oscSelectorGrid="true";
            elGrid.setAttribute("role","group");
            elGrid.setAttribute("aria-label",objCatalog.strSection);
            if(!objCatalog.bPresent) {
                const elEmpty=doc.createElement("span");
                elEmpty.textContent="Нет INI";
                elEmpty.title="Нет раздела "+objCatalog.strSection;
                elGrid.replaceChildren(elEmpty);
            } else {
                const arrButtons=objCatalog.arrRows.map(r=>{
                    const elRow=doc.createElement("button"),elIndex=doc.createElement("span"),elName=doc.createElement("span");
                    elRow.type="button";
                    elRow.dataset.selectorRow=String(r.nIndex);
                    elIndex.textContent=String(r.nIndex);
                    elName.textContent=r.strName||"—";
                    elRow.title=r.nIndex+": "+(r.strName||"нет названия в INI");
                    elRow.append(elIndex,elName);
                    elRow.onclick=()=>{
                        if(elGrid.objSelectorCatalog===objCatalog&&elRow.parentElement===elGrid)
                            EventRegistry.dispatch("Form1",strHandler,elGrid,{nRow:r.nIndex});
                    };
                    elRow.onkeydown=objEvent=>{
                        const nLast=objCatalog.nLastIndex;
                        const nNext={ArrowUp:Math.max(0,r.nIndex-1),ArrowDown:Math.min(nLast,r.nIndex+1),
                            Home:0,End:nLast}[objEvent.key];
                        if(!Number.isInteger(nNext)||elGrid.objSelectorCatalog!==objCatalog)return;
                        objEvent.preventDefault();
                        const elNext=elGrid.children[nNext];
                        elNext?.focus();elNext?.click();
                    };
                    return elRow;
                });
                elGrid.replaceChildren(...arrButtons);
                const elSelected=arrButtons[nSelected];
                if(elSelected)elGrid.scrollTop=elSelected.offsetTop;
            }
        }
        if(!bRebuild&&elGrid.nSelectedSelector===nSelected)return;
        elGrid.nSelectedSelector=nSelected;
        for(const elRow of elGrid.children)
            if(elRow.dataset.selectorRow!==undefined) {
                const nIndex=Number(elRow.dataset.selectorRow),bSelected=nIndex===nSelected;
                elRow.setAttribute("aria-pressed",String(bSelected));
                elRow.tabIndex=(bSelected||(nIndex===0&&(nSelected<0||nSelected>objCatalog.nLastIndex)))?0:-1;
            }
    }

    // The original Panel8 and MotoGridOss retain their component identities.
    // Rearrange the two columns to show the full symbol name and numeric address.
    function mountOscRAMTools(elPanel) {
        const get=n=>elPanel.querySelector(`[data-component="${n}"]`);
        const elGrid=get("MotoGridOss"),elGroup=get("GroupBox4"),elInner=get("GroupBox14"),
            elATMEL=get("GroupBox17"),elUpdate=get("Button3");
        if(!elGrid||!elGroup||!elInner||!elATMEL||!elUpdate)return;
        elPanel.classList.add("osc-ram-panel");
        elPanel.setAttribute("data-caption","Карта RAM — локальный выбор");
        elGroup.style.left="10px";elGroup.style.width="325px";
        elInner.style.width="307px";elGrid.style.width="287px";
        elGrid.dataset.oscRamGrid="";
        elGrid.setAttribute("role","group");elGrid.setAttribute("aria-label","MotoGridOss: переменные RAM");
        componentProperties(elATMEL).Enabled=false;elATMEL.hidden=true;
        componentProperties(elUpdate).Enabled=false;elUpdate.style.left="486px";elUpdate.style.top="253px";
        elUpdate.title="Update OSC Adr: требуется COM, полный снимок и 20 адресов RAM";
        const doc=elPanel.ownerDocument,make=tag=>doc.createElement(tag);
        const elTools=make("div");elTools.className="osc-ram-tools";elTools.dataset.oscRamTools="";
        const elTarget=make("p");elTarget.dataset.oscRamTarget="";elTarget.setAttribute("role","status");
        const elFileLabel=make("label"),elFile=make("input");
        elFileLabel.textContent="Карта Abs_Regs.inc";elFile.type="file";elFile.accept=".inc";
        elFile.dataset.oscRamFile="";elFile.onchange=()=>fnLoadOscRAMFile(elFile.files[0]||null);
        elFileLabel.append(elFile);
        const elClear=make("button");elClear.type="button";elClear.textContent="Очистить карту";
        elClear.dataset.oscRamClear="";elClear.onclick=()=>{elFile.value="";fnLoadOscRAMFile(null);};
        const elSearchLabel=make("label"),elSearch=make("input");
        elSearchLabel.textContent="Поиск имени, HEX или DEC";
        elSearch.type="search";elSearch.maxLength=80;elSearch.dataset.oscRamFilter="";
        elSearch.oninput=()=>fnFilterOscRAM(elSearch.value);elSearchLabel.append(elSearch);
        const elState=make("p");elState.dataset.oscRamState="";elState.setAttribute("role","status");
        const elNav=make("div");elNav.className="osc-ram-nav";
        const prev=make("button"),next=make("button"),elCount=make("span");
        prev.type=next.type="button";prev.textContent="‹";next.textContent="›";
        prev.setAttribute("aria-label","Предыдущая страница карты");next.setAttribute("aria-label","Следующая страница карты");
        prev.dataset.oscRamPrev="";next.dataset.oscRamNext="";elCount.dataset.oscRamCount="";
        prev.onclick=()=>fnPageOscRAM(-1);next.onclick=()=>fnPageOscRAM(1);
        elNav.append(prev,elCount,next);
        const elClose=make("button");elClose.type="button";elClose.textContent="Закрыть";
        elClose.dataset.oscRamClose="";elClose.onclick=()=>fnCloseOscRAMPicker();
        elTools.append(elTarget,elFileLabel,elClear,elSearchLabel,elState,elNav,elClose);
        elPanel.append(elTools);
        mountOscATMELTools(elPanel);
    }

    // Keep the original GroupBox17, Edit18/Edit19 and RAM_adr; rearrange
    // them for local address choice without enabling any other ATMEL controls.
    function mountOscATMELTools(elPanel) {
        const get=n=>elPanel.querySelector(`[data-component="${n}"]`);
        const elGroup=get("GroupBox17"),elInner=get("GroupBox18"),elGrid=get("RAM_adr"),
            el18=get("Edit18"),el19=get("Edit19");
        if(!elGroup||!elInner||!elGrid||!el18||!el19)return;
        elGroup.style.left="10px";elGroup.style.width="325px";elGroup.style.height="267px";
        elInner.style.left="8px";elInner.style.top="76px";elInner.style.width="307px";elInner.style.height="181px";
        elGrid.style.width="287px";elGrid.style.height="155px";elGrid.dataset.oscRamGrid="";
        elGrid.setAttribute("role","group");elGrid.setAttribute("aria-label","RAM_adr: переменные ATMEL RAM");
        for(const n of [86,87,88,89,90]){const el=get("Label"+n);if(el)el.hidden=true;}
        const doc=elPanel.ownerDocument,make=tag=>doc.createElement(tag);
        for(const [el,strName,nLeft] of [[el18,"Edit18 · AT1/5",12],[el19,"Edit19 · AT1/6",165]]) {
            const elCaption=make("span");elCaption.textContent=strName;elCaption.className="osc-atmel-caption";
            elCaption.style.left=nLeft+"px";elGroup.append(elCaption);
            el.style.left=nLeft+"px";el.style.top="36px";el.style.width="75px";el.style.height="24px";
            el.readOnly=true;el.disabled=true;
            el.setAttribute("aria-label",strName+": выбрать поле адреса");
        }
        const tools=make("div");tools.className="osc-ram-tools";tools.dataset.oscAtmelTools="";tools.hidden=true;
        const target=make("p");target.dataset.oscAtmelTarget="";target.setAttribute("role","status");
        const lab=make("label"),file=make("input");lab.textContent="INC ATMEL (BASAT)";file.type="file";file.accept=".inc";
        file.dataset.oscAtmelFile="";
        file.onchange=()=>{const f=file.files[0];file.value="";if(f)return fnLoadATMELFile(f);};lab.append(file);
        const clear=make("button");clear.type="button";clear.textContent="Очистить INC";clear.dataset.oscAtmelClear="";
        clear.onclick=()=>{file.value="";fnClearATMELFile();};
        const sl=make("label"),search=make("input");sl.textContent="Поиск имени, HEX или DEC";search.type="search";
        search.maxLength=80;search.dataset.oscAtmelFilter="";search.oninput=()=>fnFilterOscATMEL(search.value);sl.append(search);
        const state=make("p");state.dataset.oscAtmelState="";state.setAttribute("role","status");
        const nav=make("div");nav.className="osc-ram-nav";
        const prev=make("button"),next=make("button"),count=make("span");
        prev.type=next.type="button";prev.textContent="‹";next.textContent="›";
        prev.setAttribute("aria-label","Предыдущая страница ATMEL");next.setAttribute("aria-label","Следующая страница ATMEL");
        prev.dataset.oscAtmelPrev="";next.dataset.oscAtmelNext="";count.dataset.oscAtmelCount="";
        prev.onclick=()=>fnPageOscATMEL(-1);next.onclick=()=>fnPageOscATMEL(1);nav.append(prev,count,next);
        const close=make("button");close.type="button";close.textContent="Закрыть";close.onclick=()=>fnCloseOscRAMPicker();
        close.dataset.oscAtmelClose="";
        tools.append(target,lab,clear,sl,state,nav,close);elPanel.append(tools);
    }

    function renderOscRAMGrid(elGrid,objMap,v,strFilter,nAddress,
        strClick="MotoGridOssClick",strKey="MotoGridOssKeyPress",bSelect=true) {
        if(!elGrid)return;
        const bRebuild=elGrid.objOscRAMMap!==objMap||elGrid.strOscRAMFilter!==strFilter||elGrid.nOscRAMPage!==v.nPage;
        if(bRebuild) {
            elGrid.objOscRAMMap=objMap;elGrid.strOscRAMFilter=strFilter;elGrid.nOscRAMPage=v.nPage;
            const doc=elGrid.ownerDocument;
            const arrButtons=v.arrRows.map(r=>{
                const elRow=doc.createElement("button"),elName=doc.createElement("span"),elHex=doc.createElement("span"),elDec=doc.createElement("span");
                elRow.type="button";elRow.dataset.ramRow=String(r.nRow);elRow.dataset.ramAddress=String(r.nAddress);
                elName.textContent=r.strName;elHex.textContent="$"+r.strHex;elDec.textContent=String(r.nAddress);
                elRow.title=r.strName+" · HEX $"+r.strHex+" · DEC "+r.nAddress;
                elRow.append(elName,elHex,elDec);
                const fnIsCurrent=()=>elGrid.objOscRAMMap===objMap&&elRow.parentElement===elGrid;
                elRow.onclick=()=>{if(fnIsCurrent())EventRegistry.dispatch("Form1",strClick,elGrid,{nRow:r.nRow,objMap});};
                elRow.onkeydown=objEvent=>{
                    if(!fnIsCurrent())return;
                    if(objEvent.key==="Enter") {
                        objEvent.preventDefault();
                        EventRegistry.dispatch("Form1",strKey,elGrid,{key:"Enter",nRow:r.nRow,objMap});
                    } else if(["ArrowUp","ArrowDown","Home","End"].includes(objEvent.key)) {
                        objEvent.preventDefault();
                        const i=Array.from(elGrid.children).indexOf(elRow),
                            j=objEvent.key==="Home"?0:objEvent.key==="End"?elGrid.children.length-1:
                                Math.max(0,Math.min(elGrid.children.length-1,i+(objEvent.key==="ArrowUp"?-1:1)));
                        elGrid.children[j]?.focus();
                    }
                };
                return elRow;
            });
            if(!arrButtons.length) {
                const elEmpty=doc.createElement("span");
                elEmpty.textContent=objMap?"Нет совпадений":"Загрузите карту RAM";
                elGrid.replaceChildren(elEmpty);
            } else elGrid.replaceChildren(...arrButtons);
        }
        const arrButtons=Array.from(elGrid.children).filter(e=>e.dataset.ramRow!==undefined);
        const elSelected=arrButtons.find(e=>Number(e.dataset.ramAddress)===nAddress&&nAddress!==null);
        for(const elRow of arrButtons) {
            elRow.disabled=!bSelect;
            elRow.setAttribute("aria-pressed",String(elRow===elSelected));
            elRow.tabIndex=bSelect&&elRow===(elSelected||arrButtons[0])?0:-1;
        }
    }

    // A passive explanation of the current SS_Check comparison. The receiver
    // is the original TabSheet6, so older refresh paths remain independent.
    function mountSensOscCheckDetail(elPage) {
        const doc=elPage.ownerDocument,make=tag=>doc.createElement(tag);
        const section=make("section"),btn=make("button"),summary=make("span");
        section.className="ss-check-local";section.hidden=true;
        btn.type="button";btn.textContent="Подробности SS_Check";btn.disabled=true;btn.dataset.ssCheckOpen="";
        summary.setAttribute("role","status");summary.dataset.ssCheckSummary="";
        section.append(btn,summary);
        const detail=make("dialog");detail.className="ss-check-dialog";
        detail.setAttribute("aria-label","Подробности SS_Check");
        const bar=make("div"),heading=make("h2"),close=make("button");
        bar.className="overlay-bar";heading.textContent="SS_Check — сравнение с INI";
        close.type="button";close.textContent="Закрыть ×";close.onclick=()=>detail.close();bar.append(heading,close);
        const controls=make("div"),label=make("label"),filter=make("select"),save=make("button"),info=make("p"),note=make("p");
        controls.className="ss-check-controls";label.textContent="Строки ";
        for(const [v,s] of [["all","Все"],["fail","False"],["unknown","Нет данных"],["pass","Ok"]]) {
            const o=make("option");o.value=v;o.textContent=s;filter.append(o);
        }
        filter.value="all";filter.dataset.ssCheckFilter="";label.append(filter);
        save.type="button";save.textContent="CSV — все строки";save.disabled=true;save.dataset.ssCheckSave="";
        info.className="ss-check-info";info.setAttribute("role","status");info.dataset.ssCheckInfo="";
        controls.append(label,save);note.className="ss-check-note";
        const history=make("div"),prev=make("button"),next=make("button"),first=make("button"),last=make("button"),
            slider=make("input"),frameStatus=make("p");
        history.className="ss-check-history";history.hidden=true;history.dataset.ssCheckHistory="";
        first.type=prev.type=next.type=last.type="button";
        first.textContent="Первый";prev.textContent="◀";next.textContent="▶";last.textContent="Последний";
        prev.setAttribute("aria-label","Предыдущий отсчёт");next.setAttribute("aria-label","Следующий отсчёт");
        slider.type="range";slider.min="1";slider.max="1";slider.step="1";slider.value="1";slider.dataset.ssCheckFrame="";
        slider.setAttribute("aria-label","Номер сохранённого отсчёта");
        frameStatus.className="ss-check-frame-status";frameStatus.setAttribute("role","status");frameStatus.dataset.ssCheckFrameStatus="";
        for(const el of [first,prev,slider,next,last])el.disabled=true;
        history.append(first,prev,slider,next,last,frameStatus);controls.append(history);
        const summaryToggle=make("button");
        summaryToggle.type="button";summaryToggle.textContent="Итоги истории";summaryToggle.disabled=true;
        summaryToggle.dataset.ssCheckHistoryToggle="";summaryToggle.setAttribute("aria-pressed","false");controls.append(summaryToggle);
        const scroll=make("div");scroll.className="ss-check-scroll";
        const table=make("table");table.className="ss-check-table";
        const head=make("thead"),hr=make("tr"),body=make("tbody");
        for(const s of ["№","Датчик","Параметр / Label","Слово","Расчёт","Порог INI","Правило","Результат"]) {
            const th=make("th");th.scope="col";th.textContent=s;hr.append(th);
        }
        head.append(hr);table.append(head,body);scroll.append(table);
        const historyPanel=make("section"),historyBar=make("div"),historyInfo=make("p"),historyNote=make("p"),
            historySave=make("button"),historyScroll=make("div"),historyTable=make("table"),historyHead=make("thead"),
            headerRow=make("tr"),historyBody=make("tbody");
        historyPanel.className="ss-check-history-panel";historyPanel.hidden=true;historyPanel.dataset.ssCheckHistoryPanel="";
        historyBar.className="ss-check-history-bar";
        historyInfo.className="ss-check-info";historyInfo.setAttribute("role","status");historyInfo.dataset.ssCheckHistoryInfo="";
        historyNote.className="ss-check-note";historyNote.textContent="Для каждого сохранённого отсчёта применяется текущий INI. Отсчёт с хотя бы одним False относится к False; неизвестные слова учитываются отдельно. Нажмите номер отсчёта для просмотра. Вытесненные данные не оцениваются.";
        historySave.type="button";historySave.textContent="CSV — итоги истории";historySave.disabled=true;historySave.dataset.ssCheckHistorySave="";
        historyBar.append(historyInfo,historySave);
        historyScroll.className="ss-check-scroll";historyTable.className="ss-check-table ss-check-history-table";
        for(const text of ["№","Датчик","Параметр / Label","Порог INI","Ok","False","Нет данных","Первое False","Последнее False","Первое нет данных"]) {
            const th=make("th");th.scope="col";th.textContent=text;headerRow.append(th);
        }
        historyHead.append(headerRow);historyTable.append(historyHead,historyBody);historyScroll.append(historyTable);
        historyPanel.append(historyBar,historyNote,historyScroll);
        detail.append(bar,controls,info,note,scroll,historyPanel);section.append(detail);elPage.append(section);
        let objCurrent=null,objLatest=null,objReview=null,objFrameInfo=null,nSelected=-1,strRendered="";
        let bSummaryMode=false,objHistorySummary=null,strSummaryThresholds="";
        const resetHistory=()=>{
            objReview=null;objFrameInfo=null;nSelected=-1;history.hidden=true;
            strSummaryThresholds="";setSummaryMode(false);summaryToggle.disabled=true;
            slider.max="1";slider.value="1";frameStatus.textContent="";
            for(const el of [first,prev,slider,next,last])el.disabled=true;
        };
        const fmt=v=>v===null||v===undefined?"—":Number.isFinite(v)?String(Number(v.toPrecision(10))):String(v);
        const update=(el,s)=>{if(el.textContent!==s)el.textContent=s;};
        const strSummary=v=>"Ok "+v.nPass+" · False "+v.nFail+" · нет данных "+v.nUnknown+" / "+v.nTotal;
        function renderDetail() {
            if(!objCurrent||!detail.open||bSummaryMode)return;
            const strFilter=filter.value,objSummary=objCurrent.objSummary;
            const rows=objCurrent.arrRows.filter(r=>strFilter==="all"||
                strFilter==="fail"&&r.nResult===0||strFilter==="unknown"&&r.nResult===null||strFilter==="pass"&&r.nResult===1);
            update(info,"Tip_Block "+objCurrent.nTipBlock+" · "+strSummary(objSummary)+" · показано "+rows.length);
            update(note,"Пороги: [PcbSS_Test_Result]. Только сохранённые/прочитанные отсчёты; не оценка исправности тормозной системы."+
                (objReview?" Edit425 и PaintBox2 на основной вкладке не меняются. Новый набор данных возвращает выбор к последнему отсчёту.":"")+
                (objCurrent.nTipBlock>=8?" Для теста биения SS_Check использует 256/слово, а индикация на вкладке — 1+слово/100.":""));
            const signature=JSON.stringify([strFilter,rows]);
            if(strRendered===signature)return;
            strRendered=signature;
            const trList=rows.map(r=>{
                const tr=make("tr"),state=r.nResult===1?"pass":r.nResult===0?"fail":"unknown";
                tr.dataset.ssCheckResult=state;
                const append=(s,strTitle="")=>{const td=make("td");td.textContent=String(s);if(strTitle)td.title=strTitle;tr.append(td);};
                append(r.nIndex,"SenOscData["+r.nIndex+"]");
                append(r.nSensor);
                append(r.strParam+" · "+r.strLabel);
                append(fmt(r.nRaw));
                append(fmt(r.nValue),r.nValue===null?"":String(r.nValue));
                append(fmt(r.nThreshold),r.nThreshold===null?"":String(r.nThreshold));
                const rule=r.strRule==="exact"?"= "+fmt(r.nThreshold):
                    fmt(r.nLow)+" < x < "+fmt(r.nHigh)+" (±"+r.nTolerance+"%)";
                append(rule,r.nThreshold===null?"Порог INI отсутствует или некорректен":r.strRule==="exact"?"Точное равенство":
                    "Строгие границы: "+String(r.nLow)+" < x < "+String(r.nHigh));
                append((state==="pass"?"Ok":state==="fail"?"False":"Нет данных")+
                    (state==="pass"?"":" — "+r.strReason),r.strReason);
                return tr;
            });
            if(!trList.length){const tr=make("tr"),td=make("td");td.colSpan=8;td.textContent="Нет строк для выбранного фильтра";tr.append(td);trList.push(tr);}
            body.replaceChildren(...trList);
        }
        function setFrame(nIndex) {
            const f=SensOscCheckFrameInfo(objReview,nIndex);
            if(!f||!objLatest)return false;
            const r=f.bLatest?{objCheck:objLatest,objFrameInfo:f}:SensOscCheckAt(objReview,nIndex);
            if(!r)return false;
            nSelected=nIndex;objCurrent=r.objCheck;objFrameInfo=r.objFrameInfo;
            history.hidden=bSummaryMode;slider.max=String(f.nRetainedCount);slider.value=String(f.nRetainedIndex);
            first.disabled=prev.disabled=nIndex===0;next.disabled=last.disabled=f.bLatest;
            slider.disabled=f.nRetainedCount<=1;
            update(frameStatus,"Отсчёт "+f.nRetainedIndex+"/"+f.nRetainedCount+(f.bLatest?" — последний":" — сохранённый")+
                (f.nOrdinal!==null?" · № "+f.nOrdinal+" с учётом вытеснения ("+f.nDropped+")":"")+
                (f.strCapturedAt?" · "+f.strCapturedAt:" · время не указано"));
            slider.setAttribute("aria-valuetext",frameStatus.textContent);
            // Full selected frame export, independent of the row filter.
            save.textContent="CSV — все строки отсчёта";
            renderDetail();return true;
        }
        function renderHistorySummary() {
            objHistorySummary=SummarizeSensOscCheckHistory(objReview);
            historyBody.replaceChildren();historySave.disabled=!objHistorySummary;
            if(!objHistorySummary) {
                update(historyInfo,"Не удалось рассчитать сводку сохранённых отсчётов.");return;
            }
            const q=objHistorySummary.objFrames,nDropped=objHistorySummary.nDropped;
            update(historyInfo,"Отсчётов: "+q.nTotal+" · Ok "+q.nPass+" · False "+q.nFail+" · нет данных "+q.nUnknown+
                " · вытеснено: "+(nDropped===null?"не указано":nDropped));
            const objRenderedSummary=objHistorySummary;
            const trList=objRenderedSummary.arrRows.map(r=>{
                const tr=make("tr");
                const append=(v,cls="")=>{const td=make("td");td.textContent=String(v);if(cls)td.className=cls;tr.append(td);return td;};
                const jump=(f,strFilter)=>{
                    const td=append(f?"":"—");
                    if(!f)return;
                    const link=make("button");link.type="button";link.className="ss-check-frame-jump";link.textContent=String(f.nRetainedIndex);
                    link.title="Отсчёт "+f.nRetainedIndex+"/"+f.nRetainedCount+
                        (f.nOrdinal!==null?" · № "+f.nOrdinal+" с учётом вытеснения":"")+
                        (f.strCapturedAt?" · "+f.strCapturedAt:"");
                    link.setAttribute("aria-label",link.title+" · "+r.strLabel);
                    link.onclick=()=>{
                        if(!detail.open||!bSummaryMode||objHistorySummary!==objRenderedSummary||!objReview)return;
                        setSummaryMode(false);filter.value=strFilter;setFrame(f.nIndex);
                    };
                    td.append(link);
                };
                append(r.nIndex);append(r.nSensor);append(r.strParam+" · "+r.strLabel);
                const td=append(fmt(r.nThreshold));if(r.nThreshold!==null)td.title=String(r.nThreshold);
                append(r.nPass,r.nPass?"ss-check-count-pass":"");
                append(r.nFail,r.nFail?"ss-check-count-fail":"");
                append(r.nUnknown,r.nUnknown?"ss-check-count-unknown":"");
                jump(r.objFirstFail,"fail");jump(r.objLastFail,"fail");jump(r.objFirstUnknown,"unknown");
                return tr;
            });
            historyBody.replaceChildren(...trList);
        }
        function setSummaryMode(bEnabled) {
            bSummaryMode=Boolean(bEnabled&&objReview);
            historyPanel.hidden=!bSummaryMode;label.hidden=save.hidden=info.hidden=note.hidden=scroll.hidden=bSummaryMode;
            history.hidden=bSummaryMode||!objReview;
            summaryToggle.textContent=bSummaryMode?"К отсчёту":"Итоги истории";
            summaryToggle.setAttribute("aria-pressed",String(bSummaryMode));
            if(bSummaryMode)renderHistorySummary();
            else {
                objHistorySummary=null;historySave.disabled=true;historyBody.replaceChildren();historyInfo.textContent="";
                renderDetail();
            }
        }
        summaryToggle.onclick=()=>{if(detail.open&&objReview&&!summaryToggle.disabled)setSummaryMode(!bSummaryMode);};
        historySave.onclick=()=>{
            if(!detail.open||!bSummaryMode||!objHistorySummary||historySave.disabled)return;
            const s=ExportSensOscCheckHistoryCSV(objHistorySummary);
            if(s)downloadBinary("ss-check-history.csv",new TextEncoder().encode(s));
        };
        first.onclick=()=>{if(detail.open&&!bSummaryMode)setFrame(0);};
        prev.onclick=()=>{if(detail.open&&!bSummaryMode)setFrame(nSelected-1);};
        next.onclick=()=>{if(detail.open&&!bSummaryMode)setFrame(nSelected+1);};
        last.onclick=()=>{if(detail.open&&!bSummaryMode&&objReview)setFrame(objReview.nFrames-1);};
        slider.oninput=()=>{if(detail.open&&!bSummaryMode&&!setFrame(Number(slider.value)-1)&&nSelected>=0)slider.value=String(nSelected+1);};
        btn.onclick=()=>{
            if(!objCurrent||section.hidden||btn.disabled||detail.open)return;
            detail.showModal();strRendered="";renderDetail();
        };
        filter.onchange=()=>renderDetail();
        save.onclick=()=>{
            if(!detail.open||bSummaryMode||!objCurrent||save.disabled)return;
            const s=ExportSensOscCheckCSV(objCurrent,objFrameInfo);
            const strName=objFrameInfo&&!objFrameInfo.bLatest?
                "ss-check-frame-"+String(objFrameInfo.nOrdinal??objFrameInfo.nRetainedIndex).padStart(4,"0")+".csv":"ss-check.csv";
            if(s)downloadBinary(strName,new TextEncoder().encode(s));
        };
        elPage.fnCloseSSCheckDetail=()=>{if(detail.open)detail.close();};
        elPage.fnRefreshSSCheckDetail=(objCheck,objNewReview=null)=>{
            const bChecked=Boolean(objCheck?.objFields?.Edit425?.Visible);
            const bData=bChecked&&Boolean(objCheck?.arrRows?.length);
            section.hidden=!bChecked;btn.disabled=!bData;save.disabled=!bData;
            if(!bData){
                objCurrent=objLatest=null;strRendered="";resetHistory();elPage.fnCloseSSCheckDetail();body.replaceChildren();
                filter.value="all";info.textContent="";note.textContent="";
                update(summary,bChecked?"Нет данных датчиков":"");return;
            }
            objLatest=objCheck;
            update(summary,strSummary(objCheck.objSummary)); // the original Edit425 always shows the latest
            if(objNewReview) {
                const bChanged=!objReview||objReview.objSource!==objNewReview.objSource||
                    objReview.nFrames!==objNewReview.nFrames||objReview.nTipBlock!==objNewReview.nTipBlock;
                const bMetaChanged=bChanged||objReview.nDropped!==objNewReview.nDropped||
                    objReview.arrTimes!==objNewReview.arrTimes||objReview.strLatestCapturedAt!==objNewReview.strLatestCapturedAt;
                const strThresholds=JSON.stringify(objCheck.arrRows.map(r=>r.nThreshold));
                const bThresholdChanged=strSummaryThresholds!==strThresholds;
                objReview=objNewReview;strSummaryThresholds=strThresholds;summaryToggle.disabled=false;
                // Explicitly close a previous summary on new data. Do not
                // recompute the complete stream on every live publication.
                if(bMetaChanged&&bSummaryMode)setSummaryMode(false);
                else if(bThresholdChanged&&bSummaryMode) {
                    if(detail.open)renderHistorySummary();else setSummaryMode(false);
                }
                if(setFrame(bChanged||nSelected<0?objReview.nFrames-1:nSelected))return;
                if(setFrame(objReview.nFrames-1))return;
            }
            resetHistory();save.textContent="CSV — все строки";objCurrent=objLatest;renderDetail();
        };
    }

    function openPage(n, parent) {
        let dialog = pageOverlays.get(n.name);
        if (!dialog) {
            const width = +(parent.props.Width || 666), height = +(parent.props.Height || 514);
            dialog = document.createElement("dialog");
            dialog.className = "page-overlay";
            dialog.addEventListener("close", () => {
                if (dialog.open) return;
                if (n.name==="OscPage") {fnCloseOscRAMPicker(false);fnPauseOsc();}
                if (n.name==="TabSheet4") fnPauseCan();
                if (n.name==="RoadTestPage") fnRoadLiveAction("pause");
                if (n.name==="TabSheet4")
                    dialog.querySelector('[data-component="TabSheet6"]')?.fnCloseSSCheckDetail?.();
                if (n.props.OnExit) EventRegistry.dispatch("Form1", n.props.OnExit, dialog);
                if (![...pageOverlays.values()].some(el => el.open)) fnMainPage("DataSheet");
            });
            if(n.name==="OscPage")dialog.addEventListener("cancel",objEvent=>{
                if(fnCloseOscRAMPicker())objEvent.preventDefault();
            });
            dialog.dataset.page = n.name;
            const title = document.createElement("h2");
            title.id = "overlay-title-" + n.name;
            title.textContent = text(n.props.Caption || n.name);
            dialog.setAttribute("aria-labelledby", title.id);
            const bar = document.createElement("div");
            bar.className = "overlay-bar";
            const close = document.createElement("button");
            close.type = "button";
            close.textContent = "Закрыть \u00D7";
            close.onclick = () => dialog.close();
            const zoom = document.createElement("select");
            zoom.setAttribute("aria-label", "Масштаб окна");
            zoom.innerHTML = $("zoom").innerHTML;
            zoom.value = $("zoom").value;
            zoom.className = "overlay-zoom";
            zoom.onchange = () => {
                $("zoom").value = zoom.value;
                $("zoom").onchange();
            };
            bar.append(title, zoom);
            if(["DataSheet","ErrorSheet","TabSheet4","TabSheet8"].includes(n.name)){
                const poll=document.createElement("button");poll.type="button";poll.dataset.livePagePoll="true";
                poll.textContent="Опрос вкладки";poll.disabled=true;poll.onclick=()=>fnPagePollToggle();
                bar.append(poll);
            }
            if(["OscPage","RoadTestPage","TabSheet4"].includes(n.name)){
                const elMapReview=document.createElement("button");elMapReview.type="button";
                elMapReview.textContent="Карта каналов COM";elMapReview.onclick=()=>fnLiveOscAction("mapReview");
                bar.append(elMapReview);
            }
            bar.append(close);
            const body = document.createElement("div");
            body.className = "overlay-body";
            mountForm(body, render({ ...n, props: { ...n.props, ClientWidth: String(width), ClientHeight: String(height) } }, true, document, "Form1"));
            const message = document.createElement("p");
            message.className = "overlay-status";
            message.setAttribute("role", "status");
            dialog.append(bar);
            if(n.name==="OscPage") {
                // Choose source and monitor map in the same overlay as Button10.
                const elMonitor=document.createElement("div"),elSourceLabel=document.createElement("label"),
                    elSource=document.createElement("select"),elMapLabel=document.createElement("label"),
                    elMap=document.createElement("select"),elRefresh=document.createElement("button"),
                    elMapStatus=document.createElement("span");
                elMonitor.className="osc-selector-toolbar osc-monitor-toolbar";
                elSourceLabel.textContent="Источник ";elSource.dataset.oscLiveSource="";
                elMapLabel.textContent="Карта ";elMap.dataset.oscLiveMap="";
                for(const [el,arr] of [[elSource,[["file","Файл"],["com","COM"]]],
                    [elMap,[["current","Текущая (без 62)"],["ini","20 адресов из INI"],["trace","COM4 — карта из трассы"]]]]){
                    for(const [strValue,strCaption] of arr){
                        const opt=document.createElement("option");opt.value=strValue;opt.textContent=strCaption;el.append(opt);
                    }
                }
                elSource.options[1].disabled=true;elMap.disabled=true;
                elSource.onchange=()=>fnLiveOscAction("source",elSource.value);
                elMap.onchange=()=>fnLiveOscAction("map",elMap.value);
                elRefresh.type="button";elRefresh.textContent="Обновить из INI";elRefresh.dataset.oscLiveRefresh="";
                elRefresh.disabled=true;elRefresh.onclick=()=>fnLiveOscAction("map","ini");
                elMapStatus.dataset.oscLiveStatus="";elMapStatus.setAttribute("role","status");
                elSourceLabel.append(elSource);elMapLabel.append(elMap);
                elMonitor.append(elSourceLabel,elMapLabel,elRefresh,elMapStatus);dialog.append(elMonitor);
                const elSelector=document.createElement("div"),elLabel=document.createElement("label"),
                    elSelect=document.createElement("select"),elInfo=document.createElement("span");
                elSelector.className="osc-selector-toolbar";
                elLabel.textContent="Профиль селектора ";
                elSelect.dataset.oscSelectorProfile="";
                for(const [strValue,strCaption] of [["auto","Авто (Tip_Block)"],["modern","Новый (Selector_Oss)"],
                    ["legacy","Старый (Selector_Oss_Old)"]]) {
                    const elOption=document.createElement("option");
                    elOption.value=strValue;elOption.textContent=strCaption;elSelect.append(elOption);
                }
                elSelect.onchange=()=>fnSelectOscProfile(elSelect.value);
                elLabel.append(elSelect);
                elInfo.dataset.oscSelectorInfo="";
                elInfo.setAttribute("role","status");
                const elATMEL=document.createElement("button");
                elATMEL.type="button";elATMEL.textContent="Адреса ATMEL";elATMEL.dataset.oscAtmelOpen="";
                elATMEL.onclick=()=>fnOpenOscATMELPicker();elATMEL.disabled=true;
                elSelector.append(elLabel,elATMEL,elInfo);dialog.append(elSelector);
            }
            if(n.name==="RoadTestPage"){
                const elToolbar=document.createElement("div"),elLabel=document.createElement("label"),
                    elMap=document.createElement("select"),elRefresh=document.createElement("button"),
                    elStatus=document.createElement("span");
                elToolbar.className="osc-selector-toolbar osc-monitor-toolbar";
                elLabel.textContent="Карта монитора ";elMap.dataset.roadLiveMap="";
                for(const [strValue,strCaption] of [["current","Текущая (без 62)"],["ini","20 адресов из INI"],["trace","COM4 — карта из трассы"]]){
                    const opt=document.createElement("option");opt.value=strValue;opt.textContent=strCaption;elMap.append(opt);
                }
                elMap.disabled=true;elMap.onchange=()=>fnRoadLiveAction("map",elMap.value);
                elRefresh.type="button";elRefresh.textContent="Обновить из INI";elRefresh.dataset.roadLiveRefresh="";
                elRefresh.disabled=true;elRefresh.onclick=()=>fnRoadLiveAction("map","ini");
                elStatus.dataset.roadLiveStatus="";elStatus.setAttribute("role","status");
                elLabel.append(elMap);elToolbar.append(elLabel,elRefresh,elStatus);dialog.append(elToolbar);
            }
            dialog.append(body, message);
            document.body.append(dialog);
            pageOverlays.set(n.name, dialog);
        }
        if (!dialog.open) {
            dialog.showModal();
            if (n.props.OnEnter) EventRegistry.dispatch("Form1", n.props.OnEnter, dialog);
            const elPage = dialog.querySelector(".scale-stage > .form");
            if (elPage) dispatchPageTree(elPage);
        }
        dialog.querySelector(".overlay-zoom").value = $("zoom").value;
        updateScale(dialog.querySelector(".overlay-body"));
        if (n.name === "pol") fnConnectPolygon(dialog);
        fnMainPage(n.name);
        if (n.name==="OscPage") fnLiveOscAction("refresh");
        if (n.name==="OscPage") fnRefreshOsc();
        if (n.name==="OscPage") fnRefreshOscIniAddresses();
        if (n.name==="OscPage") fnRefreshOscSelectors();
        if (n.name==="RoadTestPage") fnRoadLiveAction("refresh");
        if (n.name==="RoadTestPage") fnRefreshRoadReview();
        if (n.name==="TabSheet1") {renderConstReview(dialog,fnROMView());renderATMELReview(dialog);}
        if (n.name==="TabSheet4") fnRefreshCan();
        if (n.name==="TabSheet8") fnRefreshSensorMemoryButtons();
    }

    function render(n, root = false, doc = document, strForm = root ? n.name : "Form1", strParentRadio = "") {
        const p = n.props, t = n.type;
        let e;
        const make = tag => doc.createElement(tag);
        if (/^(TButton|TBitBtn|TSpeedButton|TToolButton)$/.test(t)) {
            e = make("button");
            e.textContent = strForm==="Form1"&&n.name==="BtnOtchet"?"Отчёт":strForm==="Form1"&&n.name==="ButtonXBR1"?"Отчёт HTML":text(p.Caption) || n.name;
            e.onclick = objEvent => {
                if (EventRegistry.dispatch(strForm, p.OnClick, e, objEvent)) return;
                const msg = `${n.name}: ${p.OnClick || "нет обработчика"} — не перенесён`;
                status(msg);
                const local = e.closest("dialog")?.querySelector(".overlay-status");
                if (local)
                    local.textContent = msg;
            };
        }
        else if (/^(TEdit|TMaskEdit|TSpinEdit)$/.test(t)) {
            e = make("input");
            e.value = text(p.Text || (t === "TSpinEdit" ? p.Value : "") || "");
            if (n.name === "ePSW")
                e.type = "password";
        }
        else if (/^(TCheckBox|TRadioButton)$/.test(t)) {
            e = make("label");
            const i = make("input");
            i.type = t === "TCheckBox" ? "checkbox" : "radio";
            if (t === "TRadioButton") i.name = strParentRadio || "vcl-radio-" + (++nRadioGroupId);
            i.checked = p.Checked === "True";
            const caption = make("span");
            caption.className = "control-caption";
            caption.textContent = text(p.Caption || "");
            e.append(i, caption);
        }
        else if (t === "TRadioGroup") {
            e = make("div");
            e.className = "panel radio-group";
            e.dataset.radioGroup = "true";
            e.setAttribute("data-caption", text(p.Caption || ""));
            e.setAttribute("role", "radiogroup");
            e.setAttribute("aria-label", text(p.Caption || n.name));
            const strGroup = "vcl-radio-" + (++nRadioGroupId);
            const elItems = make("div");
            elItems.className = "radio-items";
            elItems.style.gridTemplateColumns = `repeat(${Math.max(1, Number(p.Columns) || 1)}, minmax(0, 1fr))`;
            for (const strLine of (p["Items.Strings"] || "").split("\n")) {
                if (!strLine.includes("'") && !strLine.includes("#")) continue;
                const elLabel = make("label"), elRadio = make("input");
                elRadio.type = "radio";
                elRadio.name = strGroup;
                elRadio.checked = elItems.children.length === Number(p.ItemIndex ?? -1);
                elLabel.append(elRadio, doc.createTextNode(text(strLine)));
                elItems.append(elLabel);
            }
            e.append(elItems);
        }
        else if (t === "TLabel") {
            e = make("span");
            e.textContent = text(p.Caption);
        }
        else if (t === "TMemo") {
            e = make("textarea");
            e.value = text(p["Lines.Strings"] || "");
        }
        else if (t === "TProgressBar") {
            e = make("progress");
            e.max = +(p.Max || 100);
            e.value = +(p.Position || 0);
        }
        else if (t === "TComboBox" || t === "TListBox") {
            e = make("select");
            for (const l of (p["Items.Strings"] || "").split("\n")) {
                if (!l.includes("'") && !l.includes("#"))
                    continue;
                const o = make("option");
                o.textContent = text(l);
                e.append(o);
            }
        }
        else if (t==="TScrollBar" && n.name==="ScrollBar1" && strForm==="Form1") {
            e=make("input");
            e.type="range";e.min="0";e.max="0";e.step="1";e.value="0";
            e.setAttribute("aria-label","Смещение дорожной записи");
            e.oninput=()=>EventRegistry.dispatch(strForm,"ScrollBar1Change",e);
        }
        else if (t==="TPaintBox" && n.name==="RoadTestBox" && strForm==="Form1") {
            e=make("canvas");
            e.width=Number(p.Width)||600;e.height=Number(p.Height)||278;
            e.className="road-osc-canvas road-review-canvas";
            e.setAttribute("aria-label","Дорожная запись; щелчок ставит метку времени");
            e.onpointermove=objEvent=>EventRegistry.dispatch(strForm,"RoadTestBoxMouseMove",e,objEvent);
            e.onpointerdown=objEvent=>{if(objEvent.button===0)EventRegistry.dispatch(strForm,"RoadTestBoxMouseDown",e,objEvent);};
            e.onpointerleave=()=>fnRoadLeave();
        }
        else if (t==="TPaintBox" && n.name==="OscBox" && strForm==="Form1") {
            e=make("canvas");
            e.width=Number(p.Width)||601;
            e.height=Number(p.Height)||256;
            e.className="road-osc-canvas";
            e.setAttribute("aria-label","Осциллограф сохранённых дорожных сигналов");
        }
        else if (t==="TPaintBox" && n.name==="CANOssBox" && strForm==="Form1") {
            e=make("canvas");
            e.width=Number(p.Width)||596;
            e.height=Number(p.Height)||256;
            e.className="road-osc-canvas";
            e.setAttribute("aria-label","Осциллограмма сохранённой записи CAN");
        }
        else if (t==="TPaintBox" && n.name==="PaintBox2" && strForm==="Form1") {
            e=make("canvas");
            e.width=Number(p.Width)||652;
            e.height=Number(p.Height)||220;
            e.className="sensor-osc-canvas";
            e.setAttribute("aria-label","Осциллограмма датчиков по сохранённым отсчётам");
        }
        else if (t === "TChart" && n === forms.Form1.children.find(c => c.name === "PageControl1")?.children.find(c => c.name === "pol")?.children.find(c => c.name === "Chart1")) {
            e = make("div");
            const elCanvas = make("canvas");
            elCanvas.className = "polygon-canvas";
            e.append(elCanvas);
        }
        else if (t === "TStringGrid") {
            e = make("div");
            e.className = "grid";
            const table = make("table");
            for (let r = 0; r < Math.min(+(p.RowCount || 5), 30); r++) {
                const tr = table.insertRow();
                for (let c = 0; c < Math.min(+(p.ColCount || 5), 40); c++)
                    tr.insertCell().textContent = "\u00A0";
            }
            e.append(table);
            if (n.name === "Gdump" && strForm==="DumpForm") renderGdump(e);
        }
        else {
            e = make("div");
            if (/GroupBox|TabSheet|Panel/.test(t)) {
                e.className = "panel";
                e.setAttribute("data-caption", text(p.Caption || ""));
            }
            else if (!n.children.length) {
                e.className = "placeholder";
                e.textContent = text(p.Caption || "") || t;
            }
        }
        e.dataset.component = n.name;
        if (t === "TComboBox" || t === "TListBox") {
            e.selectedIndex = Number(p.ItemIndex ?? -1);
        }
        const ownsEvent = objEvent => objEvent.target === e ||
            (/^(TCheckBox|TRadioButton|TRadioGroup)$/.test(t) && objEvent.target.closest?.('[data-component]') === e);
        const strChangeEvent = /^(TEdit|TMaskEdit|TSpinEdit|TMemo)$/.test(t) ? "input" : "change";
        e.addEventListener(strChangeEvent, objEvent => {
            if (!ownsEvent(objEvent)) return;
            objComponentState.capture(strForm, n.name, e);
            if (p.OnChange) EventRegistry.dispatch(strForm, p.OnChange, e, objEvent);
            if(strForm==="Form1" && ["Edit344","Edit345","Edit346"].includes(n.name))
                EventRegistry.dispatch(strForm,"TyreDimensionsChange",e,objEvent);
            if(strForm==="Form1" && n.name==="Edit343")
                EventRegistry.dispatch(strForm,"TyreResultChange",e,objEvent);
        });
        if (p.OnDblClick) e.addEventListener("dblclick", objEvent => {
            if (ownsEvent(objEvent)) EventRegistry.dispatch(strForm, p.OnDblClick, e, objEvent);
        });
        if (strForm==="Form1" && t==="TLabel" && p.OnDblClick==="Label56Click" &&
            arrOscLabels.some(nLabel=>n.name==="Label"+nLabel)) {
            e.dataset.oscColorLabel="true";
            e.tabIndex=0;
            e.setAttribute("role","button");
            e.addEventListener("keydown", objEvent=>{
                if (ownsEvent(objEvent)&&["Enter"," "].includes(objEvent.key)) {
                    objEvent.preventDefault();
                    if(!objEvent.repeat) EventRegistry.dispatch(strForm,p.OnDblClick,e,objEvent);
                }
            });
        }
        if(strForm==="Form1"&&t==="TEdit"&&p.OnClick==="EditAdrOssClick"&&p.OnKeyPress==="Edit1KeyPress") {
            e.addEventListener("keydown",objEvent=>{
                if(ownsEvent(objEvent)&&objEvent.key==="Enter"&&!e.disabled) {
                    objEvent.preventDefault();
                    if(!objEvent.repeat)EventRegistry.dispatch(strForm,"Edit1KeyPress",e,objEvent);
                }
            });
        }
        if(strForm==="Form1"&&t==="TEdit"&&p.OnClick==="Edit14Click"&&["Edit18","Edit19"].includes(n.name)) {
            e.addEventListener("keydown",objEvent=>{
                if(ownsEvent(objEvent)&&objEvent.key==="Enter"&&!e.disabled) {
                    objEvent.preventDefault();
                    if(!objEvent.repeat)EventRegistry.dispatch(strForm,"Edit14Click",e,objEvent);
                }
            });
        }
        if(strForm==="Form1" && t==="TEdit" && ["Edit344","Edit345","Edit346"].includes(n.name)) {
            e.addEventListener("keydown", objEvent=>{
                if(ownsEvent(objEvent) && objEvent.key==="Enter" && !e.disabled) {
                    objEvent.preventDefault();
                    if(!objEvent.repeat)EventRegistry.dispatch(strForm,"Edit343Click",e,objEvent);
                }
            });
        }
        if (p.OnClick && e.tagName !== "BUTTON") {
            e.addEventListener(/^(TCheckBox|TRadioButton|TRadioGroup)$/.test(t) ? "change" : "click", objEvent => {
                if (ownsEvent(objEvent)) EventRegistry.dispatch(strForm, p.OnClick, e, objEvent);
            });
        }
        for (const [strDom, strVcl] of [["focusin", "OnEnter"], ["focusout", "OnExit"]]) {
            if (p[strVcl] && !/^(TTabSheet|TPageControl)$/.test(t)) e.addEventListener(strDom, objEvent => {
                if (ownsEvent(objEvent) && !e.contains(objEvent.relatedTarget))
                    EventRegistry.dispatch(strForm, p[strVcl], e, objEvent);
            });
        }
        if (p["Font.Height"]) {
            const size = Math.abs(Number(p["Font.Height"]));
            if (size > 0)
                e.style.fontSize = size + "px";
        }
        e.title = n.name + " : " + t;
        if(strForm==="Form1"&&n.name==="Button39")e.title="Button39: загрузить и сравнить CFG (только просмотр)";
        if(strForm==="Form1"&&n.name==="Button26")e.title="Button26: просмотр памяти принятого снимка (не чтение Flash)";
        e.style.position = root ? "relative" : "absolute";
        if (!root) {
            e.style.left = (+p.Left || 0) + "px";
            e.style.top = (+p.Top || 0) + "px";
        }
        e.style.width = (+(p.ClientWidth || p.Width) || 100) + "px";
        e.style.height = (+(p.ClientHeight || p.Height) || 22) + "px";
        if(strForm==="Form1"&&t==="TToolButton"){e.style.width="39px";e.style.height="38px";e.style.padding="1px";e.style.fontSize="10px";e.style.overflow="hidden";e.style.textOverflow="ellipsis";e.title=n.name+": "+text(p.Hint||p.Caption||"");if(n.name==="btnParametr")e.textContent="Настр.";if(n.name==="KeyButton")e.textContent="Ключ";}
        if (p.Visible === "False")
            e.hidden = true;
        if (p.Enabled === "False") {
            e.inert = true;
            e.style.opacity = ".55";
        }
        if (root)
            e.className = "form";
        if (t === "TPageControl") {
            const tabs = make("nav");
            tabs.className = "tabs";
            if (n === forms.Form1.children.find(c => c.name === "PageControl1") && doc === document) {
                tabs.style.flexWrap = "wrap";
                for (const c of n.children) {
                    if (c.props.TabVisible === "False" || c.props.Visible === "False")
                        continue;
                    const button = make("button");
                    button.textContent = text(c.props.Caption || c.name);
                    button.dataset.page = c.name;
                    button.onclick = () => openPage(c, n);
                    objComponentState.mountTabButton(strForm, c.name, button);
                    tabs.append(button);
                }
                elMainTabs = tabs;
                selectTabButton(tabs, strMainPage);
                e.append(tabs);
            }
            else {
                e.dataset.pageControl = "true";
                if (p.OnChange) e.dataset.pageChange = p.OnChange;
                const children = n.children.map(c => render(c, false, doc, strForm));
                const visible = n.children.map((c, i) => c.props.TabVisible !== "False" && c.props.Visible !== "False" ? i : -1).filter(i => i >= 0);
                let active = visible.find(i => n.children[i].name === p.ActivePage) ?? visible[0];
                if (active !== undefined) e.dataset.activePage = n.children[active].name;
                children.forEach((c, i) => {
                    c.style.top = "28px";
                    c.style.left = "0";
                    c.style.width = (+(n.children[i].props.Width || p.Width) || 100) + "px";
                    c.style.height = Math.max(0, (+(n.children[i].props.Height || p.Height) || 22) - 28) + "px";
                    c.hidden = i !== active;
                    if (!visible.includes(i))
                        return;
                    const button = make("button");
                    button.textContent = text(n.children[i].props.Caption || n.children[i].name);
                    button.dataset.page = n.children[i].name;
                    objComponentState.mountTabButton(strForm, n.children[i].name, button);
                    button.onclick = () => {
                        if (active === i || !objComponentState.properties(strForm, n.children[i].name).Enabled) return;
                        const bLeavingCan=strForm==="Form1"&&n.name==="PageControl3"&&e.dataset.activePage==="TabSheet11";
                        active = i;
                        e.dataset.activePage = n.children[i].name;
                        children.forEach((x, j) => x.hidden = j !== i);
                        selectTabButton(tabs, e.dataset.activePage);
                        if (p.OnChange) EventRegistry.dispatch(strForm, p.OnChange, e);
                        if (strForm === "Form1") {
                            dispatchPageTree(children[i]);
                            if(["PageControl3","PageControl2","PageControl5"].includes(n.name))fnUpdateLivePage();
                        }
                        if (strForm==="Form1"&&n.name==="PageControl3") {
                            if (e.dataset.activePage==="TabSheet11") fnRefreshCan();
                            else if (bLeavingCan) fnPauseCan();
                        }
                    };
                    tabs.append(button);
                });
                selectTabButton(tabs, e.dataset.activePage);
                e.append(tabs, ...children);
            }
        }
        else {
            const strChildRadio = "vcl-radio-" + (++nRadioGroupId);
            for (const c of n.children)
                if (!(t === "TChart" && e.querySelector("canvas") && /^Series\d+$/.test(c.name)))
                    e.append(render(c, false, doc, strForm, strChildRadio));
        }
        if (t === "TRadioButton") {
            e.addEventListener("change", () => {
                for (const elPeer of e.parentElement.children) {
                    const elRadio = elPeer.querySelector(":scope > input[type=radio]");
                    if (elRadio?.name === strParentRadio) objComponentState.capture(strForm, elPeer.dataset.component, elPeer);
                }
            });
        }
        objComponentState.mount(strForm, n.name, e);
        if(strForm==="Form1" && n.name==="TabSheet6")mountSensOscCheckDetail(e);
        if(strForm==="Form1" && n.name==="GroupBox" && n.children.some(c=>c.name==="GroupBox193"))
            mountTyreCalculator(e);
        if(strForm==="Form1" && t==="TEdit") {
            const strTyreLabel={
                Edit344:"Ширина шины, мм (Enter — расчёт)",
                Edit345:"Профиль шины, % (Enter — расчёт)",
                Edit346:"Диаметр обода, дюймы (Enter — расчёт)",
                Edit343:"Номинальный диаметр, м; щелчок — расчёт",
                Edit27:"Диаметр передней оси; щелчок переносит подготовленный локальный результат",
                Edit22:"Диаметр задней оси; щелчок переносит подготовленный локальный результат",
                Edit175:"Диаметр третьей оси; щелчок переносит подготовленный локальный результат"
            }[n.name];
            if(strTyreLabel) {e.title=n.name+": "+strTyreLabel;e.setAttribute("aria-label",strTyreLabel);}
            if(["Edit344","Edit345"].includes(n.name))e.inputMode="numeric";
            if(["Edit346","Edit343"].includes(n.name))e.inputMode="decimal";
        }
        if (strForm==="Form1" && n.name==="OscBox") {
            // DFM Enabled=False prevents input; the canvas itself is passive.
            e.style.opacity="";
            e.inert=false;
        }
        if (strForm==="Form1" && setOscAddressFields.has(n.name)) {
            e.readOnly=true;
            e.disabled=true;
            e.value="—";
            e.title=n.name+": справочное поле INI; аппаратный параметр недоступен офлайн";
        }
        if (strForm==="Form1" && n.name==="GroupBox1111"){e.style.width="110px";e.setAttribute("data-caption","Сценарии");}
        if (strForm==="Form1" && n.name==="_SelOss_Grid"){e.style.left="5px";e.style.width="72px";}
        if (strForm==="Form1" && n.name==="Edit100"){e.style.left="79px";e.style.width="29px";}
        if (strForm==="Form1" && n.name==="Edit418")e.style.width="30px";
        if (strForm==="Form1" && setOscHardwareControls.has(n.name)) componentProperties(e).Enabled=false;
        if(strForm==="Form1"&&n.name==="Panel8"&&e.querySelector('[data-component="MotoGridOss"]'))mountOscRAMTools(e);
        if (strForm==="Form1" && n.name==="Panel6") {
            for (const [strAction,strCaption,nLeft,fnAction] of [
                ["clear","Очистить",304,()=>fnClearOsc()],
                ["rewind","Сначала",390,()=>fnRewindOsc()]
            ]) {
                const elButton=make("button");
                elButton.type="button";
                elButton.textContent=strCaption;
                elButton.dataset.oscAction=strAction;
                elButton.className="osc-local-action";
                elButton.style.left=nLeft+"px";
                elButton.onclick=fnAction;
                elButton.disabled=true;
                e.append(elButton);
            }
        }
        if (strForm==="DumpForm" && n.name==="DumpForm") {
            const elInfo=make("pre");elInfo.dataset.dumpInfo="";elInfo.className="dump-local-info";
            e.append(elInfo);renderDumpInfo(e);
        }
        if (strForm==="Form1" && n.name==="TabSheet2") {
            const get=n=>e.querySelector(`[data-component="${n}"]`);
            // No connection, programming or protection actions in this mode.
            for(const strName of ["Button5","Button32","Button11","Button57","Button58"]) {
                const el=get(strName);
                if(el){componentProperties(el).Enabled=false;el.title="Аппаратная функция недоступна офлайн";}
            }
            // Button26 is now a local, read-only dialog, not a hardware action.
            componentProperties(get("Button26")).Enabled=true;
            get("Button26").title="Button26: просмотр памяти принятого снимка (не чтение Flash)";
            get("Memo1").readOnly=true;
            get("Button14").title="Открыть локальный Abs_Const.asm для просмотра";
            get("Button15").title="Скачать исходный файл без изменений";
            get("Label4").style.width="580px";
            get("Label68").style.width="181px";
            get("Label292").style.width="60px";
            get("MotoGrid").style.height="300px";
            for(const n of ["Label116","Label293","Label289","Label114"]) get(n).style.width="80px";
            const elFile=make("input");elFile.type="file";elFile.accept=".asm";elFile.hidden=true;elFile.dataset.constFile="";
            elFile.onchange=()=>{if(elFile.files[0])fnLoadConstFile(elFile.files[0]);elFile.value="";};
            const elBaseLabel=make("label");
            elBaseLabel.className="const-base-control";elBaseLabel.textContent="База ConstStart (HEX) ";
            const elBase=make("input");elBase.type="text";elBase.maxLength=6;elBase.dataset.constBase="";
            elBase.value="0000";elBase.onchange=()=>fnConstBase(elBase.value);
            elBaseLabel.append(elBase);
            const elClear=make("button");elClear.type="button";elClear.className="const-clear-action";
            elClear.textContent="Очистить Const";elClear.onclick=()=>fnClearConstFile();
            const elROMFile=make("input");elROMFile.type="file";elROMFile.accept=".s19,.srec,.mot";elROMFile.hidden=true;
            elROMFile.onchange=()=>{if(elROMFile.files[0])fnLoadROMFile(elROMFile.files[0]);elROMFile.value="";};
            const elPanel=make("section");elPanel.className="rom-local-panel";
            const elRow=make("div");elRow.className="rom-local-row";
            const elOpen=make("button");elOpen.type="button";elOpen.textContent="Открыть S19";elOpen.onclick=()=>elROMFile.click();
            const elStartLabel=make("label");elStartLabel.textContent="Program_Start ";
            const elStart=make("input");elStart.type="text";elStart.dataset.romStart="";elStart.maxLength=6;elStart.placeholder="HEX";
            elStart.title="Начальный адрес Program_Start (HEX 0000–FFFF)";
            elStart.oninput=()=>fnROMStart(elStart.value);
            elStartLabel.append(elStart);
            const elReset=make("button");elReset.type="button";elReset.textContent="Очистить S19";elReset.onclick=()=>fnClearROMFile();
            const elStatus=make("div");elStatus.dataset.romStatus="";elStatus.className="rom-local-status";
            elRow.append(elOpen,elStartLabel,elReset);elPanel.append(elRow,elStatus);
            e.append(elFile,elBaseLabel,elClear,elROMFile,elPanel);
        }
        if (strForm==="Form1" && n.name==="TabSheet3") {
            for(const strName of ["Button12","Button16"]) {
                const el=e.querySelector(`[data-component="${strName}"]`);
                if(el){componentProperties(el).Enabled=false;el.title="Аппаратная функция недоступна офлайн";}
            }
        }
        if (strForm==="Form1" && n.name==="TabSheet3") {
            const elLabel=e.querySelector('[data-component="Label69"]');
            elLabel.style.width="385px";elLabel.classList.add("atmel-file-label");
            const elFile=make("input");elFile.type="file";elFile.accept=".inc";elFile.hidden=true;elFile.dataset.atmelFile="";
            elFile.onchange=()=>{if(elFile.files[0])fnLoadATMELFile(elFile.files[0]);elFile.value="";};
            const button=(str,cls,fn)=>{const b=make("button");b.type="button";b.className=cls;b.textContent=str;b.onclick=fn;return b;};
            const elOpen=button("Открыть INC","atmel-open",()=>elFile.click());
            const elSave=button("Скачать INC","atmel-save",()=>fnSaveATMELFile());elSave.dataset.atmelSave="";elSave.disabled=true;
            const elClear=button("Очистить INC","atmel-clear",()=>fnClearATMELFile());
            const elStatus=make("div");elStatus.dataset.atmelStatus="";elStatus.className="atmel-local-status";
            const elRAM=make("div");elRAM.dataset.atmelRam="";elRAM.className="grid atmel-ram-grid";
            e.append(elFile,elOpen,elSave,elClear,elStatus,elRAM);
        }
        if (strForm==="Form1" && n.name==="RoadTestPage") {
            const get=n=>e.querySelector(`[data-component="${n}"]`);
            for (const strName of ["Button6","Button9","Button31"]) {
                const el=get(strName);
                componentProperties(el).Enabled=false;
                el.title=strName+": физический тест недоступен офлайн";
            }
            const elFile=make("input");
            elFile.type="file";elFile.hidden=true;elFile.dataset.roadFile="";
            elFile.onchange=()=>{
                const f=elFile.files[0];
                if (f) {$("road").value="";fnLoadRoadFile(f);}
                elFile.value="";
            };
            const elFormatLabel=make("label");
            elFormatLabel.className="road-format-control";elFormatLabel.textContent="Каналов в файле ";
            const elFormat=make("select");
            elFormat.dataset.roadFormat="";
            for (const n of [12,16,20,24]) {
                const el=make("option");el.value=String(n);el.textContent=String(n);elFormat.append(el);
            }
            elFormat.onchange=()=>fnRoadFormat(elFormat.value);
            elFormatLabel.append(elFormat);
            const elHint=make("span");
            elHint.className="road-review-note";
            elHint.textContent="Метка Delphi определяет формат файла автоматически";
            const elSourceLabel=make("label");
            elSourceLabel.className="road-source-control";elSourceLabel.textContent="Источник ";
            const elSource=make("select");elSource.dataset.roadSource="";
            for(const [strValue,strCaption] of [["file","Файл"],["com","COM (монитор)"]]){
                const el=make("option");el.value=strValue;el.textContent=strCaption;
                el.disabled=strValue==="com";elSource.append(el);
            }
            elSource.onchange=()=>fnRoadLiveAction("source",elSource.value);
            elSourceLabel.append(elSource);
            e.append(elFile,elFormatLabel,elSourceLabel,elHint);
            for (const strName of ["Label99","Label100","Label70","Label126"]) {
                const el=get(strName);
                el.style.width="94px";el.style.fontSize="10px";
                if (["Label70","Label126"].includes(strName)) {
                    el.tabIndex=0;el.setAttribute("role","button");
                    el.dataset.roadRuler="";
                    el.onkeydown=objEvent=>{
                        if (objEvent.key==="Enter"||objEvent.key===" ") {objEvent.preventDefault();el.click();}
                    };
                }
            }
            get("Label126").style.height="31px";
            get("Label126").style.whiteSpace="normal";
            get("Label81").style.left="99px";
            get("Label81").style.width="76px";
            get("Label85").style.width="183px";
            get("Label263").style.width="80px";
            const elStep=get("Edit38");
            elStep.inputMode="numeric";
            elStep.onchange=()=>fnRoadTimeStep(elStep);
            for (const n of arrRoadChecks) {
                const el=get("CheckBox"+n);
                el.classList.add("road-review-channel");
            }
        }
        if (strForm==="Form1" && n.name==="TabSheet11") {
            const elHardware=e.querySelector('[data-component="grp1"]');
            if (elHardware) {elHardware.inert=true;elHardware.hidden=true;}
            const elStop=e.querySelector('[data-component="Button76"]');
            if (elStop) {elStop.disabled=true;elStop.title="CANUSB недоступен офлайн";}
            for (const [strAction,strCaption,nLeft,fnAction] of [
                ["clear","Очистить",224,()=>fnCanClear()],
                ["rewind","Сначала",312,()=>fnCanRewind()]
            ]) {
                const elButton=make("button");
                elButton.type="button";elButton.textContent=strCaption;
                elButton.dataset.canAction=strAction;elButton.className="can-local-action";
                elButton.style.left=nLeft+"px";
                elButton.onclick=fnAction;elButton.disabled=true;
                e.append(elButton);
            }
            const elPanel=make("section");
            elPanel.className="can-local-panel";
            const elControls=make("div");
            elControls.className="can-local-controls";
            const elMode=make("strong");elMode.dataset.canMode="";
            const elLabel=make("label");elLabel.textContent="ID сообщения ";
            const elSelect=make("select");elSelect.dataset.canId="";
            elSelect.onchange=()=>fnCanSelect(elSelect.value);
            elLabel.append(elSelect);
            const elSourceLabel=make("label");elSourceLabel.textContent="Источник ";
            const elSource=make("select");elSource.dataset.canSource="";
            for(const [v,t] of [["file","Файл"],["com","COM"]]){
                const opt=make("option");opt.value=v;opt.textContent=t;opt.disabled=v==="com";elSource.append(opt);
            }
            elSource.onchange=()=>fnLiveCanAction("source",elSource.value);
            elSourceLabel.append(elSource);elControls.append(elMode,elLabel,elSourceLabel);
            const elChannels=make("div");elChannels.dataset.canChannels="";
            for(let i=0;i<12;i++) {
                const el=make("label"),input=make("input"),caption=make("span"),val=make("output");
                input.type="checkbox";input.onchange=()=>fnCanChannel(i,input.checked);
                el.append(input,caption,val);elChannels.append(el);
            }
            const elProgress=make("div");elProgress.dataset.canProgress="";
            elProgress.setAttribute("role","status");
            const elNote=make("div");elNote.className="can-local-note";
            elNote.textContent="X: отсчёты · Y: байты 0–255 · COM: legacy Tip_Block=6; CANUSB недоступен";
            elPanel.append(elControls,elChannels,elProgress,elNote);e.append(elPanel);
        }
        if (strForm==="Form1" && setSensOscInputs.has(n.name)) e.readOnly=true;
        if (strForm==="Form1" && setLampOscActions.has(n.name)) {
            e.disabled=true;
            e.onclick=null;
            e.textContent=n.name.slice(4);
            e.dataset.lampState="unknown";
        }
        if (strForm==="Form1" && n.name==="CheckBox331") e.addEventListener("change",()=>fnRefreshSensOsc());
        if (strForm==="Form1" && setSensorInputs.has(n.name)) e.readOnly=true;
        if (strForm==="Form1" && setMeasurementInputs.has(n.name)) e.readOnly=true;
        if (strForm==="Form1" && setCANInputs.has(n.name)) e.readOnly=true;
        if (strForm==="Form1" && setVDCInputs.has(n.name)) e.readOnly=true;
        if (strForm==="Form1" && setVDCChecks.has(n.name)) e.querySelector(":scope > input").disabled=true;
        if (strForm==="Form1" && setConfigOscActions.has(n.name)) componentProperties(e).Enabled=false;
        if (strForm==="Form1" && setCANChecks.has(n.name)) {
            // Status lamps, not user-configurable flags.
            e.querySelector(":scope > input").disabled=true;
        }
        if (strForm==="Form1" && (setSensorActions.has(n.name)||setMeasurementActions.has(n.name))) {
            componentProperties(e).Enabled=false;
            const elInput=e.querySelector(":scope > input");
            if (elInput) elInput.disabled=true;
        }
        return e;
    }

    function initialize() {
        $("zoom").onchange = () => {
            document.querySelectorAll(".overlay-zoom").forEach(z => z.value = $("zoom").value);
            stages.forEach((_, host) => updateScale(host));
        };

        for (const [name, n] of Object.entries(forms)) {
            const o = document.createElement("option");
            o.value = name;
            o.textContent = name + " \u2014 " + text(n.props.Caption || "");
            $("forms").append(o);
        }

        $("forms").value = "Form1";

        let objIni = parseIni("");
        let objOscIniSettings = LoadOscIniSettings(objIni);
        let arrSensOscSelected = objOscIniSettings.arrSensEnabled.slice();
        let objPath = new TFormPath(objIni);
        registerMainLocalEvents((Sender, strName) => objComponentState.properties("Form1", strName), () => objIni, updateTyreStatus);
        let elCurrent = null;
        let strCurrent = "";
        const setCreated = new Set();
        let fnRefreshLiveUI=()=>{}, fnChoicePortShow=()=>{}, fnLiveUSBState=()=>{}, fnRefreshProtocol=()=>{};

        function lifecycle(strEvent) {
            if (elCurrent) {
                const strHandler = forms[strCurrent].props[strEvent];
                if (strHandler) EventRegistry.dispatch(strCurrent, strHandler, elCurrent);
            }
        }

        function show() {
            lifecycle("OnClose");
            strCurrent = $("forms").value;
            elCurrent = render(forms[strCurrent], true);
            mountForm($("view"), elCurrent);
            if (!setCreated.has(strCurrent)) {
                setCreated.add(strCurrent);
                lifecycle("OnCreate");
            }
            lifecycle("OnShow");
            if (strCurrent==="Form1") refreshMainDiagnostic();
            if (strCurrent==="ChoicePort") fnChoicePortShow();
            fnUpdateLivePage();
            fnRefreshLiveUI();
        }

        function pathInput(Sender) {
            return Sender.closest(".form").querySelector('[data-component="cbPath"]');
        }

        EventRegistry.register("FormPath", "FormShow", Sender => {
            pathInput(Sender).value = objPath.FormShow();
        });
        EventRegistry.register("FormPath", "btnOkClick", Sender => {
            objPath.btnOkClick(pathInput(Sender).value);
            $("forms").value = "Form1";
            show();
            status("Путь сохранён в памяти сеанса");
        });
        EventRegistry.register("FormPath", "btnCloseClick", () => {
            $("forms").value = "Form1";
            show();
        });
        EventRegistry.register("FormPath", "btnViewClick", async Sender => {
            const elInput = pathInput(Sender);
            try {
                const strPath = await objPath.btnViewClick(elInput.value);
                if (elInput.isConnected) elInput.value = strPath;
            } catch (objError) {
                status("Выбор папки недоступен: " + objError.message);
            }
        });

        const objErrorForm = new TFormError();
        const Form1 = new TForm1();
        const objLocalParams = {Com_Connected_F: false};
        EventRegistry.register("Form1", "ParamChange", Sender => {
            try {
                ParamChange(Sender, objLocalParams, strName => objComponentState.properties("Form1", strName), true);
            } catch (objError) { status("Локальные параметры: " + objError.message); }
        });
        function synchronizeConfiguration(objData,bLive=false) {
            const objValues = objData.objFormConfig;
            if(bLive)return applyLiveDiagnosticConfiguration(objValues,objLocalParams,
                strName => objComponentState.properties("Form1", strName));
            applyDiagnosticConfiguration(objValues, objLocalParams,
                strName => objComponentState.properties("Form1", strName));
            $("configStatus").textContent = "При загрузке применено компонентов: " + Object.keys(objValues).length +
                ". Остальные значения локальные; правки формы не меняют снимок.";
        }
        function refreshMainDiagnostic() {
            Form1.objData = objErrorForm.objData;
            if(pageOverlays.get("OscPage")?.open)fnRefreshOscSelectors();
            $("motoIdentStatus").textContent = Form1.ViewMoto_Ident();
            const strIdentity=Form1.ViewIdentityStatus();
            $("identityDetails").textContent=strIdentity;
            $("identityDetails").hidden=!strIdentity;
            $("configCheckStatus").textContent = Form1.ViewConfig_Fail();
            $("sensorStatus").textContent = Form1.ViewSensorStatus();
            $("measurementStatus").textContent = Form1.ViewMeasurementStatus();
            const strDSC=Form1.ViewDSCFlags();
            $("dscFlagsStatus").textContent=strDSC;
            $("dscFlagsPanel").hidden=!strDSC;
            const strPcb=Form1.ViewPcbTest();
            $("pcbTestStatus").textContent=strPcb;
            $("pcbTestPanel").hidden=!strPcb;
            const strMDT=Form1.ViewMDTVar();
            $("mdtVarStatus").textContent=strMDT;
            $("mdtVarPanel").hidden=!strMDT;
            const strCANRaw=Form1.ViewCANRawRead();
            $("canRawStatus").textContent=strCANRaw;
            $("canRawPanel").hidden=!strCANRaw;
            const strFirmware=Form1.ViewFirmwareRead();
            $("firmwareReadStatus").textContent=strFirmware;
            $("firmwareReadPanel").hidden=!strFirmware;
            const elProgram=pageOverlays.get("TabSheet12");
            if(elProgram?.dataset?.page==="TabSheet12"){
                const msg=elProgram.querySelector(".overlay-status");
                if(msg)msg.textContent=(strFirmware?"Только просмотр сохранённых данных ПО. CRC не проверены по образу ROM.":"Нет считанных данных ПО.")+" Программирование отключено.";
                const root=elProgram.querySelector('[data-component="TabSheet12"]');
                if(root?.querySelectorAll)for(const el of root.querySelectorAll("button,input,select,textarea")){
                    if(["Edit129","Edit130","Edit426"].includes(el.dataset?.component)){el.readOnly=true;continue;}
                    el.disabled=true;
                }
                for(const [name,props] of Object.entries(Form1.PGM_Osc())){
                    const el=elProgram.querySelector(`[data-component="${name}"]`);
                    if(!el)continue;
                    const p=componentProperties(el);
                    for(const [k,v] of Object.entries(props))p[k]=v;
                    if(Object.hasOwn(props,"Text")){el.readOnly=true;el.title=name+": "+props.Text;el.style.width="110px";}
                    if(["Label329","Label334","Label338"].includes(name))el.style.width=name==="Label338"?"150px":"95px";
                }
            }
            const elInfo = pageOverlays.get("DataSheet");
            const objSummary=Form1.ViewSensorSummary();
            const objLabels={...Form1.ViewInfo(),...objSummary.objLabels};
            const objVisible={...Form1.ViewInfoVisibility(),...objSummary.objVisibility};
            const bExtend=Boolean(objVisible.GroupBox1117 && objVisible.GroupBox7);
            // A serial-number panel and the source AGS/SAS panel share coordinates.
            // Only when both are visible, extend the scrollable overlay below GroupBox5.
            if (elInfo?.dataset?.page==="DataSheet") {
                const elRoot=elInfo.querySelector('[data-component="DataSheet"]');
                const elHost=elInfo.querySelector(".overlay-body");
                const elStat=elInfo.querySelector('[data-component="stat1"]');
                const elMessage=elInfo.querySelector(".overlay-status");
                if (elMessage) elMessage.textContent=Form1.ViewSensorStatus();
                if (elRoot && elHost && elStat) {
                    elRoot.dataset.baseHeight ||= elRoot.style.height;
                    elStat.dataset.baseTop ||= elStat.style.top;
                    const strHeight=(parseFloat(elRoot.dataset.baseHeight)+(bExtend?100:0))+"px";
                    elStat.style.top=(parseFloat(elStat.dataset.baseTop)+(bExtend?100:0))+"px";
                    if (elRoot.style.height!==strHeight) {elRoot.style.height=strHeight;updateScale(elHost);}
                }
            }
            const {objColors} = Form1.ViewVIN();
            // The three normally hidden serial-number groups overlap in DFM.
            // Place them in otherwise unused areas of the offline DataSheet.
            for (const [strName,bVisible] of Object.entries(objVisible)) {
                const el = elInfo?.querySelector(`[data-component="${strName}"]`);
                if (!el) continue;
                componentProperties(el).Visible = bVisible;
                const objPositions = {GroupBox7:[8,bExtend?470:140],GroupBox8:[432,304],GroupBox33:[432,397]};
                if (Object.hasOwn(objPositions,strName)) {
                    const [nLeft,nTop] = objPositions[strName];
                    el.style.left = nLeft+"px";
                    el.style.top = nTop+"px";
                }
            }
            for (const [strName, strValue] of Object.entries(objLabels)) {
                const el = elInfo?.querySelector(`[data-component="${strName}"]`);
                if (el) {
                    const objProps = componentProperties(el);
                    objProps.Caption = strValue;
                    if (Object.hasOwn(objColors,strName)) objProps.Color = objColors[strName];
                    // DFM labels have AutoSize in VCL; the static renderer uses
                    // fixed dimensions. Reserve the available GroupBox3 width.
                    if (["Label32","Label33","Label38","Label39","Label514","Label520","Label643"].includes(strName)) {
                        el.title = strName + ": " + strValue;
                        el.style.textOverflow = "ellipsis";
                        el.style.width = strName === "Label643" ? "98px" :
                            strName === "Label32" && objLabels.Label643 ? "119px" : "216px";
                        if (strName === "Label643") el.style.left = "249px";
                    }
                    const objInfoWidths = {Label26:108,Label27:108,Label28:108,Label29:108,
                        Label569:188,Label627:221,Label692:200,Label693:200,Label694:200,Label695:200,Label696:200,Label697:200};
                    if (Object.hasOwn(objInfoWidths,strName) ||
                        ["Label34","Label93","Label44","Label45","Label46","Label47","Label52","Label53",
                         "Label54","Label55","Label146","Label148"].includes(strName)) {
                        el.title = strName + ": " + strValue;
                        el.style.textOverflow = "ellipsis";
                        if (Object.hasOwn(objInfoWidths,strName)) el.style.width = objInfoWidths[strName]+"px";
                    }
                }
            }
            const elSensor=pageOverlays.get("TabSheet8");
            if (elSensor?.dataset?.page==="TabSheet8") {
                const elMessage=elSensor.querySelector(".overlay-status");
                if (elMessage) elMessage.textContent=Form1.ViewSensorStatus();
            }
            const strLocalAddress=elSensor?.querySelector('[data-component="Edit229"]')?.value;
            for (const [strName,objProps] of Object.entries({...Form1.ViewAGS(),...Form1.ViewSAS(),...Form1.ConfigOsc(strLocalAddress)})) {
                const el=elSensor?.querySelector(`[data-component="${strName}"]`);
                if (!el) continue;
                const p=componentProperties(el);
                for (const [k,v] of Object.entries(objProps)) p[k]=v;
                if (strName === "Label583") {
                    el.style.width = "35px";
                    el.title = p.Caption;
                    continue;
                }
                if (["Label640","Label686"].includes(strName)) el.style.width="145px";
                if (["Label618","Label683"].includes(strName)) el.style.width="70px";
                if (Object.hasOwn(objProps,"Text")||Object.hasOwn(objProps,"Caption"))
                    el.title=strName+": "+(objProps.Text??objProps.Caption);
            }
            const elTests=pageOverlays.get("TabSheet4");
            if (elTests?.dataset?.page==="TabSheet4") {
                const elMessage=elTests.querySelector(".overlay-status");
                if (elMessage) elMessage.textContent=Form1.ViewMeasurementStatus();
            }
            const elMain=$("view")?.querySelector?.('[data-component="Form1"]');
            for (const [strName,objProps] of Object.entries({...Form1.AGSOsc(),...Form1.TrailerOsc(),
                ...Form1.CANfindOsc(),...Form1.CANVAROsc(),...Form1.CAN_TCO_Osc(),...Form1.VDCTestVAROsc()})) {
                // Edit241/242 are children of the original root GroupBox187, not TabSheet4.
                const el=(strName==="Edit241"||strName==="Edit242"?elMain:elTests)?.querySelector(`[data-component="${strName}"]`);
                if (!el) continue;
                const p=componentProperties(el);
                for (const [k,v] of Object.entries(objProps)) p[k]=v;
                if (strName==="Label354") el.style.width="214px";
                if (strName==="Label442") el.style.width="224px";
                if (strName==="Edit311") el.style.width="44px";
                if (strName==="Label128"||strName==="Label605") el.style.width="120px";
                if (strName==="Label606") el.style.width="124px";
                if (strName==="Label511") el.style.width="116px";
                if (Object.hasOwn(objProps,"Indeterminate"))
                    el.title=strName+": "+(objProps.Indeterminate?"нет данных":objProps.Checked?"1":"0");
                if (Object.hasOwn(objProps,"Text")||Object.hasOwn(objProps,"Caption"))
                    el.title=strName+": "+(objProps.Text??objProps.Caption);
            }
            // Lamps are snapshot indicators. Never call hardware Lamp*Click handlers.
            for (const [strName,objProps] of Object.entries(Form1.LampOsc())) {
                const bLamp=Object.hasOwn(objProps,"LampState");
                const el=(bLamp?elMain:elTests)?.querySelector(`[data-component="${strName}"]`);
                if (!el) continue;
                if (bLamp) {
                    el.dataset.lampState=objProps.LampState;
                    const strState={on:"включена",off:"выключена",unknown:"нет данных"}[objProps.LampState];
                    el.title=strName.slice(4)+": "+strState;
                    el.setAttribute?.("aria-label",el.title);
                    continue;
                }
                const p=componentProperties(el);
                for (const [k,v] of Object.entries(objProps)) {
                    if (k==="FontColor") el.style.color=v; else p[k]=v;
                }
                if (Object.hasOwn(objProps,"Text")||Object.hasOwn(objProps,"Caption"))
                    el.title=strName+": "+(objProps.Text??objProps.Caption);
            }
            const elSensOsc=elTests?.querySelector('[data-component="TabSheet6"]');
            if (elSensOsc?.dataset?.component==="TabSheet6") {
                const get=n=>elSensOsc.querySelector(`[data-component="${n}"]`);
                const input=n=>get("CheckBox"+n)?.querySelector(":scope > input");
                const objOsc=Form1.SensOsc(arrSensOscSelected);
                arrSenOscChecks.forEach((n,i)=>{
                    const elInput=input(n);
                    if (elInput) {
                        elInput.disabled=i>=4&&objOsc.nChannels===4;
                        elInput.checked=!elInput.disabled&&arrSensOscSelected[i];
                    }
                });
                const objCheck=Form1.SensOsc_Check(Boolean(input(331)?.checked));
                elSensOsc.fnRefreshSSCheckDetail?.(objCheck,objCheck.objFields.Edit425.Visible?Form1.SensOsc_CheckReview():null);
                for (const [strName,objProps] of Object.entries({...objOsc.objFields,...objCheck.objFields})) {
                    const el=get(strName);
                    if (!el) continue;
                    const p=componentProperties(el);
                    for (const [k,v] of Object.entries(objProps)) {
                        if (k==="FontColor") el.style.color=v; else p[k]=v;
                    }
                    const nIndex=arrSenOscLabels.indexOf(Number(strName.slice(5)));
                    if (strName.startsWith("Label")&&nIndex>=0) {
                        el.dataset.senValue="true";
                        const n=nIndex+1;
                        const bSpeed=n>=5&&n<=8||n===21||n===22;
                        const bRight=n>=17&&n<=20||n===27||n===28;
                        el.style.left=bRight?"83px":"4px";
                        el.style.width=bSpeed?"38px":"56px";
                    }
                    const nUnit=arrSenOscUnits.indexOf(Number(strName.slice(5)));
                    if (strName.startsWith("Label")&&nUnit>=0) {
                        const n=nUnit+1;
                        el.style.left=n>=5&&n<=8||n===21||n===22?"43px":n>=17&&n<=20||n===27||n===28?"145px":"64px";
                    }
                    if (strName==="Edit425") el.style.width="90px";
                    if (Object.hasOwn(objProps,"Caption")||Object.hasOwn(objProps,"Text"))
                        el.title=strName+": "+(objProps.Caption??objProps.Text);
                }
                const elCanvas=get("PaintBox2"),ctx=elCanvas?.getContext?.("2d");
                if (ctx) {
                    const w=elCanvas.width,h=elCanvas.height,x0=36,y0=12,x1=w-12,y1=h-26;
                    const sweep=objOsc.objSweep,arrSeries=sweep?.arrSeries??objOsc.arrSeries;
                    const nSlots=sweep?.nCapacity??objOsc.nFrames;
                    // A fixed raw range covers speed words (0..511) as well
                    // as the amplitude bytes. No changing Y scale in live mode.
                    const nMax=sweep?.nMax??Math.max(220,...arrSeries.map(s=>s.arrValues.reduce((m,v)=>Number.isInteger(v)?Math.max(m,v):m,0)));
                    ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);
                    ctx.font="11px Arial";ctx.textAlign="right";
                    for (let i=0;i<=4;i++) {
                        const y=y1-(y1-y0)*i/4;
                        ctx.strokeStyle="#d9d9d9";ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(x1,y);ctx.stroke();
                        ctx.fillStyle="#444";ctx.fillText(String(Math.round(nMax*i/4)),x0-3,y+3);
                    }
                    for (let i=0;i<=8;i++) {
                        const x=x0+(x1-x0)*i/8;
                        ctx.strokeStyle="#e5e5e5";ctx.beginPath();ctx.moveTo(x,y0);ctx.lineTo(x,y1);ctx.stroke();
                    }
                    let bAny=false;
                    for (const s of arrSeries) {
                        let bConnected=false;
                        ctx.strokeStyle=s.strColor;ctx.fillStyle=s.strColor;ctx.lineWidth=1.5;
                        ctx.beginPath();
                        s.arrValues.forEach((v,j)=>{
                            if (!Number.isInteger(v)) {bConnected=false;return;}
                            bAny=true;
                            const x=nSlots<=1?x0:(x0+(x1-x0)*j/(nSlots-1));
                            const y=y1-(y1-y0)*v/nMax;
                            if (bConnected) ctx.lineTo(x,y); else {ctx.moveTo(x,y);ctx.lineTo(x+1,y);}
                            bConnected=true;
                        });
                        ctx.stroke();
                    }
                    ctx.lineWidth=1;ctx.textAlign="left";ctx.fillStyle="#444";
                    ctx.fillText(sweep?"Развёртка "+sweep.nSweep+": "+sweep.nFrames+"/"+sweep.nCapacity+" · всего "+sweep.nTotal:
                        objOsc.nFrames?"Отсчёты: "+objOsc.nFrames+" · исходные значения":"Нет данных датчиков",x0,h-7);
                    if (!bAny) ctx.fillText("Нет отображаемых отсчётов",x0+12,h/2);
                    elCanvas.title=sweep?"PaintBox2: фиксированная шкала 0–512; 256 позиций развёртки; номер отсчёта, не время":
                        "PaintBox2: исходные отсчёты в порядке чтения; горизонталь — номер отсчёта, не шкала времени";
                }
            }
            const elErrors = pageOverlays.get("ErrorSheet");
            const arr = Form1.ViewError();
            const arrStatus = [objErrorForm.objData.bCapturedFull&&objErrorForm.objData.bConfigUncertain?"Не подтверждено конфигурацией":objErrorForm.objData.bActiveOnly?"Активные биты не установлены; история не считана":"Нет данных / не в конфигурации", "Активная", "Нет неисправностей", "Пассивная"];
            arr.forEach((n, Tag) => {
                const el = elErrors?.querySelector(`[data-component="sb${Tag + 1}"]`);
                if (!el) return;
                el.dataset.errorState = String(n);
                el.title = arrStatus[n];
                el.onclick = () => {
                    if (!objErrorForm.objData.bOfflineSnapshot || (!n && !objErrorForm.objData.bActiveOnly && !objErrorForm.objData.bCapturedFull)) return;
                    elErrors.close();
                    $("errorTag").value = String(Tag);
                    $("errorTag").onchange();
                };
            });
        }
        let objSession = null;
        fnRefreshSensOsc=()=>refreshMainDiagnostic();
        // Local playback is separate from the accepted text-only road replay.
        let nOscTimer=null;
        const objOscPlayback=Form1.objOscPlayback;
        function stopOscTimer() {
            clearInterval(nOscTimer);
            nOscTimer=null;
        }
        const liveOscView=()=>typeof fnLiveOscView==="function"?fnLiveOscView():null;
        const liveOscAction=str=>typeof fnLiveOscAction==="function"&&fnLiveOscAction(str);
        fnRefreshOsc=()=>{
            const v=liveOscView()??objOscPlayback.View();
            renderOscilloscope(pageOverlays.get("OscPage"),typeof fnAttachMonitorSymbols==="function"?fnAttachMonitorSymbols("osc",v):v);
        };
        fnPauseOsc=()=>{
            if(liveOscAction("pause"))return;
            objOscPlayback.Pause();
            stopOscTimer();
            fnRefreshOsc();
        };
        fnClearOsc=()=>{
            if(liveOscAction("clear"))return;
            Form1.Osc();
            if (!objOscPlayback.bRunning) stopOscTimer();
            Form1.OscStartPos();
            fnRefreshOsc();
        };
        fnRewindOsc=()=>{
            if(liveOscAction("rewind"))return;
            stopOscTimer();
            objOscPlayback.Rewind();
            fnRefreshOsc();
        };
        EventRegistry.register("Form1","Button10Click",()=>{
            if(liveOscAction("toggle"))return;
            Form1.Button10Click();
            stopOscTimer();
            fnRefreshOsc();
            if (objOscPlayback.bRunning) nOscTimer=setInterval(()=>{
                if (Form1.Osc()) fnRefreshOsc();
                if (!objOscPlayback.bRunning) stopOscTimer();
            },20);
        });
        function loadOscRecording(arrFrames=[],NumberOsc=0) {
            liveOscAction("offline");
            stopOscTimer();
            try {
                objOscPlayback.Load(arrFrames,NumberOsc);
            } finally {
                fnRefreshOsc();
            }
        }
        // Osc_Deffinition: local selection of oscilloscope or sensor channels.
        EventRegistry.register("Form1","CheckBox1Click",Sender=>{
            if (arrSenOscChecks.some(n=>Sender?.dataset?.component==="CheckBox"+n)) {
                const i=arrSenOscChecks.indexOf(Number(Sender.dataset.component.slice(8)));
                const elInput=Sender.querySelector?.(":scope > input");
                if (elInput&&!elInput.disabled) arrSensOscSelected[i]=Boolean(elInput.checked);
                fnRefreshSensOsc();
            }
            else if (arrOscChecks.some(n=>Sender?.dataset?.component==="CheckBox"+n)) {
                const elDialog=pageOverlays.get("OscPage");
                if (!elDialog) return;
                const nChannels=(typeof fnLiveOscView==="function"?fnLiveOscView()?.NumberOsc:undefined)??objOscPlayback.NumberOsc;
                const arrSelected=arrOscChecks.map((n,i)=>i<nChannels?
                    Boolean(elDialog.querySelector(`[data-component="CheckBox${n}"]`)?.querySelector(":scope > input")?.checked):
                    objOscPlayback.arrSelected[i]);
                Form1.Osc_Deffinition(arrSelected);
                fnRefreshOsc();
            }
        });
        // Edit229Change calls ConfigOsc in Delphi. Offline this is a local address preview only.
        EventRegistry.register("Form1","Edit229Change",()=>refreshMainDiagnostic());
        for (const [strHandler,strSensor] of [["RdCFGClick","AGS"],["RdCFGSASClick","SAS"]]) {
            EventRegistry.register("Form1",strHandler,Sender=>{
                refreshMainDiagnostic();
                const s=Form1.objData.objSensors?.[strSensor];
                const strMessage=s?.bConfig ? "Офлайн: CFG "+strSensor+" прочитана из снимка" :
                    "Офлайн: нет данных CFG "+strSensor;
                status(strMessage);
                const elMessage=Sender?.closest?.("dialog")?.querySelector(".overlay-status");
                if (elMessage) elMessage.textContent=strMessage+"; "+Form1.ViewSensorStatus();
            });
        }
        fnMainPage = strPage => {
            Form1.PageControl1Change(strPage);
            strMainPage = strPage;
            selectTabButton(elMainTabs, strMainPage);
            objSession?.PageControl1Change();
            fnUpdateLivePage();
            refreshMainDiagnostic();
        };
        let objRawSnapshot = null;
        let strSnapshotFileName="",nProtocolLoadGeneration=-1;
        let objLiveCaptureForReview=null;
        let fnRefreshSKUReview=()=>{};
        let nSnapshotGeneration = 0;
        let objRoadPlayback = null;
        let nRoadTimer = null;
        let nRoadLoadGeneration = 0;
        let nModelGeneration = 0;
        let bModelRunning = false;
        function stopRoadPlayback(strMessage = "Воспроизведение остановлено") {
            objRoadPlayback?.Terminate();
            clearInterval(nRoadTimer);
            nRoadTimer = null;
            $("stopRoad").disabled = true;
            $("roadState").textContent = strMessage;
        }
        $("stopRoad").onclick = () => stopRoadPlayback();
        $("playRoad").onclick = () => {
            stopRoadPlayback("Запуск…");
            try {
                if (!objRoadFile) throw new Error("Выберите дорожную запись");
                objRoadPlayback = new RoadPlayback(objRoadFile.arrFrames, (f, n, total) => {
                    $("roadPlayback").textContent = `${n}/${total}; ${f.TimerSynch} ms\n${Array.from(f.Osc).join(" ")}`;
                });
                objRoadPlayback.Start();
                $("roadState").textContent = "Воспроизведение…";
                $("stopRoad").disabled = false;
                function tick() {
                    try {
                        objRoadPlayback.Execute();
                        if (!objRoadPlayback.RoadEmul_Flag) stopRoadPlayback("Воспроизведение завершено");
                    } catch (e) {
                        stopRoadPlayback("Ошибка: " + e.message);
                    }
                }
                tick();
                if (objRoadPlayback.RoadEmul_Flag) nRoadTimer = setInterval(tick, 20);
            } catch (e) {
                stopRoadPlayback("Ошибка: " + e.message);
            }
        };
        $("readConfig").onclick = async () => {
            if (!canReadSnapshotConfig(objRawSnapshot) || objSession) return;
            const nGeneration = ++nSnapshotGeneration;
            $("readConfig").disabled = $("startDiagnosticCycle").disabled = $("simulateErrorSnapshot").disabled = true;
            try {
                const objISO = new TFormISO(createDiagnosticSimulator(objRawSnapshot));
                const nBase = snapshotConfigBase(objRawSnapshot);
                const arrMOT = Array.from(await objISO.RAMMOTLoad(nBase, nBase + snapshotConfigWire(objRawSnapshot).length));
                const objCalibr = !isFullDiagnosticSnapshot(objRawSnapshot)&&arrMOT.length >= 230 ? await objISO.CalibrState(nBase, arrMOT) : null;
                if (nGeneration !== nSnapshotGeneration) return;
                const objNext = isFullDiagnosticSnapshot(objRawSnapshot)?{...objRawSnapshot,RAMConfig:arrMOT}:{...objRawSnapshot,DumpMOT:arrMOT};
                const objData = loadDiagnosticSnapshot(objNext, objIni);
                synchronizeConfiguration(objData);
                objErrorForm.objData = objData;
                objErrorForm.objData.Tag = Number($("errorTag").value);
                objRawSnapshot = objNext;
                fnRefreshSKUReview();
                refreshMainDiagnostic();
                if (strCurrent === "FormError") lifecycle("OnShow");
                status("Имитатор: конфигурация прочитана" + (objCalibr ? `; AGS: ${objCalibr.Vehicle_StateAGS}; SAS: ${objCalibr.Vehicle_StateSAS}` : ""));
            } catch (e) { if (nGeneration === nSnapshotGeneration) status(e.message); }
            finally { if (nGeneration === nSnapshotGeneration) stopDiagnosticCycle(); }
        };
        function stopDiagnosticCycle() {
            objSession?.Terminate();
            objSession = null;
            $("startDiagnosticCycle").disabled = !objRawSnapshot;
            $("stopDiagnosticCycle").disabled = true;
            $("readConfig").disabled = !canReadSnapshotConfig(objRawSnapshot);
            $("simulateErrorSnapshot").disabled = !objRawSnapshot;
        }
        $("stopDiagnosticCycle").onclick = stopDiagnosticCycle;
        $("startDiagnosticCycle").onclick = () => {
            if (!objRawSnapshot || objSession) return;
            const nGeneration = ++nSnapshotGeneration;
            objSession = createDiagnosticSession(objRawSnapshot, () => objIni, objData => {
                if (nGeneration !== nSnapshotGeneration || diagnosticPageMode(Form1.PageControl1.ActivePage.PageIndex,Boolean(objRawSnapshot?.CANRawRead||objRawSnapshot?.MDTRead||objRawSnapshot?.PcbRead||objRawSnapshot?.LampRead||objRawSnapshot?.SensorRead||objRawSnapshot?.VDCRead||objRawSnapshot?.CANRead||objRawSnapshot?.MeasurementRead||objRawSnapshot?.objMeasurements||objRawSnapshot?.objSensOsc||objRawSnapshot?.objLampOsc),
                    hasConfigOscReply(objRawSnapshot?.VDCRead||objRawSnapshot?.objMeasurements)) === "idle") return;
                objData.DiagIni = objIni;
                objData.Tag = Number($("errorTag").value);
                objErrorForm.objData = objData;
                refreshMainDiagnostic();
                if (strCurrent === "FormError") lifecycle("OnShow");
                status("Имитатор: цикл " + objSession.T1.ThreadCounter);
            }, objError => {
                stopDiagnosticCycle();
                $("simulateErrorSnapshot").disabled = !objRawSnapshot;
                status(objError.message);
            }, () => Form1.PageControl1.ActivePage.PageIndex);
            objSession.Start();
            $("readConfig").disabled = true;
            $("startDiagnosticCycle").disabled = true;
            $("stopDiagnosticCycle").disabled = false;
            $("simulateErrorSnapshot").disabled = true;
        };
        const arrErrorNames = ["SS_1L","SS_1R","SS_2L","SS_2R","CPU","Upit","MD_1L","MD_1R","MD_2L","MD_2R","PK","DIF","GND","CAN","B7","Lamp","DBR","SS_3L","SS_3R","MD_3L","MD_3R","MD_t","SAS","AGS","MC3","Press","CANT"];
        arrErrorNames.forEach((strName, Tag) => $("errorTag").add(new Option(`${Tag}: ${strName}`, Tag)));
        $("errorSnapshot").onchange = async () => {
            const f = $("errorSnapshot").files[0];
            if (!f) return;
            stopDiagnosticCycle();
            const nGeneration = ++nSnapshotGeneration;
            nProtocolLoadGeneration=nGeneration;fnRefreshProtocol();
            try {
                if (f.size > 1000000) throw new RangeError("Снимок слишком большой");
                const strJSON = await f.text();
                if ($("errorSnapshot").files[0] !== f || nGeneration !== nSnapshotGeneration) return;
                const objRaw = JSON.parse(strJSON);
                const objData = loadDiagnosticSnapshot(objRaw, objIni);
                if (objData.bActiveOnly)
                    $("configStatus").textContent="Только активные ошибки. Конфигурация и история не считаны.";
                else synchronizeConfiguration(objData);
                if(objData.bCapturedFull)$("configStatus").textContent+=" Снимок USB/COM: "+objData.capturedAt;
                objErrorForm.objData = objData;
                objRawSnapshot = objRaw;strSnapshotFileName=f.name;nProtocolLoadGeneration=-1;
                fnRefreshSKUReview();
                $("readConfig").disabled = !canReadSnapshotConfig(objRaw);
                refreshMainDiagnostic();
                $("startDiagnosticCycle").disabled = false;
                $("simulateErrorSnapshot").disabled = false;
                $("errorTag").value = "0";
                $("errorTag").disabled = false;
                $("clearErrorSnapshot").disabled = false;
                $("forms").value = "FormError";
                show();
                status("Офлайн-снимок: " + f.name + (objData.bActiveOnly?" (активные ошибки USB/COM)":""));
            } catch (e) {
                if (nGeneration === nSnapshotGeneration) {
                    $("simulateErrorSnapshot").disabled = !objRawSnapshot;
                    status(e.message);
                }
            } finally {if(nProtocolLoadGeneration===nGeneration){nProtocolLoadGeneration=-1;fnRefreshProtocol();}}
        };
        $("simulateErrorSnapshot").onclick = async () => {
            if (!objRawSnapshot || objSession) return;
            $("startDiagnosticCycle").disabled = true;
            const nGeneration = ++nSnapshotGeneration;
            $("simulateErrorSnapshot").disabled = true;
            $("readConfig").disabled = true;
            try {
                const objISO = new TFormISO(createDiagnosticSimulator(objRawSnapshot));
                const objData = await acquireDiagnosticSnapshot(objISO, objRawSnapshot, objIni);
                if (nGeneration !== nSnapshotGeneration) return;
                objData.DiagIni = objIni;
                objData.Tag = Number($("errorTag").value);
                objErrorForm.objData = objData;
                refreshMainDiagnostic();
                $("forms").value = "FormError";
                show();
                status("Имитатор: диагностическое чтение завершено");
            } catch (objError) {
                if (nGeneration === nSnapshotGeneration) status(objError.message);
            } finally {
                if (nGeneration === nSnapshotGeneration) {
                    $("simulateErrorSnapshot").disabled = false;
                    $("startDiagnosticCycle").disabled = false;
                    $("readConfig").disabled = !canReadSnapshotConfig(objRawSnapshot);
                }
            }
        };
        $("errorTag").onchange = () => {
            objErrorForm.objData.Tag = Number($("errorTag").value);
            $("forms").value = "FormError";
            show();
        };
        $("clearErrorSnapshot").onclick = () => {
            ++nSnapshotGeneration;
            objRawSnapshot = null;strSnapshotFileName="";nProtocolLoadGeneration=-1;
            fnRefreshSKUReview();
            stopDiagnosticCycle();
            $("simulateErrorSnapshot").disabled = true;
            objErrorForm.objData = {};
            $("configStatus").textContent = "Снимок закрыт. Локальные значения формы сохранены.";
            refreshMainDiagnostic();
            $("errorSnapshot").value = "";
            $("errorTag").disabled = true;
            $("clearErrorSnapshot").disabled = true;
            if (strCurrent === "FormError") lifecycle("OnShow");
            status("Снимок закрыт");
        };
        EventRegistry.register("FormError", "FormShow", Sender => {
            const elGrid = Sender.querySelector('[data-component="sgError"]');
            const elTable = elGrid.querySelector("table");
            elTable.replaceChildren();
            let arrRows;
            try { arrRows = objErrorForm.FormShow(); }
            catch (e) { arrRows = [["Тип неисправности", "Повтор", "Время"], [e.message, "", ""]]; }
            for (const [nRow, arrCells] of arrRows.entries()) {
                const elRow = elTable.insertRow();
                for (const strCell of arrCells) elRow.insertCell().textContent = strCell;
                elRow.onclick = () => objErrorForm.sgErrorSelectCell(elGrid, 0, nRow);
            }
            Sender.querySelector('[data-component="btnDelete"]').disabled = true;
        });
        EventRegistry.register("FormError", "btnDeleteClick", () => objErrorForm.btnDeleteClick());
        EventRegistry.register("FormError", "btnQuitClick", () => {
            $("forms").value = "Form1";
            show();
        });

        $("forms").onchange = show;

        show();

        let objCarIni = null;
        let arrModelSeries = [];
        let objLastModel = null;
        let FileCarName = "";
        let arrCarProfiles = [];
        let nCarSelected = -1;
        let nCarGeneration = 0;
        let bCarLoading = false;
        let objPolygonIni = LoadABSIniFile(objIni);
        const setHiddenSeries = new Set(objPolygonIni.arrHiddenSeries);
        const mapChartViews = new Map();
        const mapChartBounds = new Map();
        const objMeasure = {};
        const mapSelections = new Map();
        function renderMeasurements() {
            const fnFormat = f => Number.isFinite(f) ? f.toFixed(4) : "—";
            const arrRows = chartMeasurements(selectSeries($("modelGroup").value), objMeasure);
            const strHeader = `t: ${fnFormat(objMeasure.cursor)} | A: ${fnFormat(objMeasure.A)} | B: ${fnFormat(objMeasure.B)} | Δt: ${fnFormat(objMeasure.B - objMeasure.A)} с`;
            for (const elHost of document.querySelectorAll(".chart-measurements")) {
                elHost.textContent = [strHeader, "Серия | Курсор | A | B | ΔY", ...arrRows.map(r =>
                    [r.name + " " + r.field, r.cursor, r.A, r.B, r.delta].map((v, i) => i === 0 ? v : fnFormat(v)).join(" | "))].join("\n");
            }
        }
        function resetMeasurements() {
            for (const strKey of ["cursor", "A", "B"]) delete objMeasure[strKey];
            mapSelections.clear();
        }
        function connectNavigation(elCanvas) {
            connectChartNavigation(elCanvas, () => mapChartBounds.get($("modelGroup").value), objView => {
                const strGroup = $("modelGroup").value;
                if (objView) mapChartViews.set(strGroup, objView);
                else mapChartViews.delete(strGroup);
                redrawModelChart();
            }, (strKey, fTime) => {
                if (fTime === null) delete objMeasure[strKey];
                else objMeasure[strKey] = fTime;
                redrawModelChart();
            }, objSelection => {
                if (objSelection) mapSelections.set(elCanvas, objSelection);
                else mapSelections.delete(elCanvas);
                redrawModelChart();
            });
        }
        function drawNavigationChart(elCanvas, arrSeries) {
            const strGroup = $("modelGroup").value;
            const objBounds = drawModelChart(elCanvas, arrSeries, mapChartViews.get(strGroup), objMeasure,
                mapSelections.get(elCanvas), groupModelSeries(arrModelSeries, strGroup));
            if (objBounds) mapChartBounds.set(strGroup, objBounds);
        }
        function selectSeries(strGroup) {
            return selectModelSeries(arrModelSeries, setHiddenSeries, strGroup);
        }
        function syncModelLegend(elHost, arrGroup) {
            if (!elHost) return;
            const strKey = arrGroup.map(s => s.name).join(",");
            // Do not rebuild buttons on pointermove, zoom or toggle. Preserve focus.
            if (elHost.dataset.legendKey !== strKey) {
                elHost.replaceChildren(...arrGroup.map(objSeries => {
                    const elButton = document.createElement("button");
                    elButton.type = "button";
                    elButton.className = "model-legend-button";
                    elButton.dataset.legendSeries = objSeries.name;
                    elButton.dataset.legendIndex = String(arrChartLegendNames.indexOf(objSeries.name));
                    elButton.style.setProperty("--series-color", modelSeriesColor(objSeries.name));
                    elButton.textContent = objSeries.name + " = " + objSeries.field;
                    elButton.onclick = () => EventRegistry.dispatch("Form1", "Chart1ClickLegend", elButton);
                    return elButton;
                }));
                elHost.dataset.legendKey = strKey;
            }
            for (const elButton of elHost.children) {
                const bVisible = !setHiddenSeries.has(elButton.dataset.legendSeries);
                elButton.setAttribute("aria-pressed", String(bVisible));
                elButton.title = (bVisible ? "Скрыть линию " : "Показать линию ") + elButton.textContent;
            }
            elHost.hidden = !arrGroup.length;
        }
        function setAllSeriesVisible(bVisible) {
            for (const objSeries of arrModelSeries)
                setChartSeriesVisible(setHiddenSeries, objSeries.name, bVisible);
            redrawModelChart();
        }
        EventRegistry.register("Form1", "Chart1ClickLegend", Sender => {
            const strName = Sender?.dataset?.legendSeries;
            const nIndex = Number(Sender?.dataset?.legendIndex);
            if (arrChartLegendNames[nIndex] !== strName ||
                !groupModelSeries(arrModelSeries, $("modelGroup").value).some(s => s.name === strName)) return;
            if (Chart1ClickLegend(setHiddenSeries, nIndex)) redrawModelChart();
        });
        function syncSeriesControls() {
            const elDialog = pageOverlays.get("pol");
            const strGroup = $("modelGroup").value;
            const elGroup = elDialog?.querySelector(".polygon-series-group");
            if (elGroup) elGroup.value = strGroup;
            const arrGroup = groupModelSeries(arrModelSeries, strGroup);
            syncModelLegend($("modelLegend"), arrGroup);
            syncModelLegend(elDialog?.querySelector(".polygon-legend"), arrGroup);
            for (const elCheck of document.querySelectorAll("[data-model-series]")) {
                elCheck.checked = !setHiddenSeries.has(elCheck.dataset.modelSeries);
            }
            for (const elButton of document.querySelectorAll("[data-model-all]"))
                elButton.disabled = !arrModelSeries.length;
        }
        function redrawPolygon() {
            const elDialog = pageOverlays.get("pol");
            if (!elDialog?.open) return;
            const elCanvas = elDialog.querySelector(".polygon-canvas");
            if (elCanvas) drawNavigationChart(elCanvas, selectSeries($("modelGroup").value));
            const elStatus = elDialog.querySelector('[data-component="StatusBar1"]');
            if (elStatus) elStatus.textContent = objLastModel ? PolySBRedraw(objLastModel).join(" | ") : $("modelResult").textContent;
        }
        function initializePolygonRoads(elDialog) {
            // Chart1 stores the current draft whether or not the Polygon is open.
            if (!elDialog) return;
            const elSpeed = elDialog.querySelector('[data-component="Edit32"]');
            if (elSpeed) {
                elSpeed.value = $("modelSpeed").value;
                objComponentState.capture("Form1", "Edit32", elSpeed);
                elSpeed.oninput = () => { $("modelSpeed").value = elSpeed.value; };
            }
            for (const [strName, strId] of [["ComboBox1", "modelRoadL"], ["ComboBox2", "modelRoadR"]]) {
                const elRoad = elDialog.querySelector(`[data-component="${strName}"]`);
                if (!elRoad) continue;
                elRoad.selectedIndex = $(strId).selectedIndex;
                objComponentState.capture("Form1", strName, elRoad);
                elRoad.onchange = () => { $(strId).selectedIndex = elRoad.selectedIndex; };
            }
        }
        function initializePolygonIniControls() {
            for (const [strId, nIndex] of [["modelRoadL", objPolygonIni.DorogaL], ["modelRoadR", objPolygonIni.DorogaR]]) {
                const elRoad = $(strId);
                elRoad.replaceChildren(...arrPolygonRoadNames.map((s, n) => new Option(s, String(n))));
                elRoad.selectedIndex = nIndex;
                elRoad.onchange = () => initializePolygonRoads(pageOverlays.get("pol"));
            }
            $("modelSpeed").value = String(objPolygonIni.V0);
            $("modelSpeed").oninput = () => initializePolygonRoads(pageOverlays.get("pol"));
            initializePolygonRoads(pageOverlays.get("pol"));
        }
        function applyPolygonIniSettings(objSettings) {
            const bInputsChanged = parsePolygonSpeed($("modelSpeed").value) !== objSettings.V0 ||
                $("modelRoadL").selectedIndex !== objSettings.DorogaL ||
                $("modelRoadR").selectedIndex !== objSettings.DorogaR;
            objPolygonIni = objSettings;
            $("modelSpeed").value = String(objSettings.V0);
            $("modelRoadL").selectedIndex = objSettings.DorogaL;
            $("modelRoadR").selectedIndex = objSettings.DorogaR;
            setHiddenSeries.clear();
            for (const strName of objSettings.arrHiddenSeries) setHiddenSeries.add(strName);
            initializePolygonRoads(pageOverlays.get("pol"));
            if (bInputsChanged && (bModelRunning || objLastModel)) {
                resetCarModel();
                setModelResult("Настройки Полигона загружены; выполните новый расчёт");
            } else redrawModelChart();
            syncModelRunControls();
            const elStatus = $("polygonIniState");
            elStatus.hidden = false;
            elStatus.textContent = objSettings.arrWarnings.length
                ? "INI Полигона: значения по умолчанию вместо " + objSettings.arrWarnings.join(", ")
                : "Настройки Полигона загружены из INI";
        }
        fnConnectPolygon = elDialog => {
            initializePolygonRoads(elDialog);
            if (!elDialog.dataset.modelConnected) {
                elDialog.dataset.modelConnected = "true";
                const elTools = document.createElement("details");
                elTools.className = "polygon-series-tools";
                const elSummary = document.createElement("summary");
                elSummary.textContent = "Chart1 — серии";
                const elGroup = $("modelGroup").cloneNode(true);
                elGroup.removeAttribute("id");
                elGroup.className = "polygon-series-group";
                elGroup.setAttribute("aria-label", "Группа графиков Chart1");
                elGroup.onchange = () => {
                    $("modelGroup").value = elGroup.value;
                    redrawModelChart();
                };
                const elChoices = document.createElement("div");
                elChoices.className = "polygon-series-choices";
                const elLegendBar = document.createElement("div");
                elLegendBar.className = "polygon-legend-bar";
                const elLegend = document.createElement("div");
                elLegend.className = "model-legend polygon-legend";
                elLegend.setAttribute("role", "group");
                elLegend.setAttribute("aria-label", "Легенда Chart1 — видимость линий");
                elLegendBar.append(elGroup, elLegend);
                elTools.append(elSummary);
                for (const bVisible of [true, false]) {
                    const elButton = document.createElement("button");
                    elButton.type = "button";
                    elButton.dataset.modelAll = bVisible ? "show" : "hide";
                    elButton.textContent = bVisible ? "Показать все серии" : "Скрыть все серии";
                    elButton.onclick = () => setAllSeriesVisible(bVisible);
                    elTools.append(elButton);
                }
                elTools.append(elChoices);
                const elMeasure = document.createElement("pre");
                elMeasure.className = "chart-measurements";
                const elClear = document.createElement("button");
                elClear.textContent = "Сброс маркеров";
                elClear.onclick = () => { resetMeasurements(); redrawModelChart(); };
                const elHelp = document.createElement("p");
                elHelp.textContent = "Ctrl + щелчок: A; Ctrl + Alt + щелчок: B.";
                elTools.append(elHelp, elClear, elMeasure);
                elDialog.querySelector(".overlay-bar").after(elLegendBar, elTools);
                renderSeriesChoices();
                connectNavigation(elDialog.querySelector(".polygon-canvas"));
                new ResizeObserver(redrawPolygon).observe(elDialog.querySelector(".polygon-canvas"));
                // PolyBtn and Button33 use the original Delphi event names.
                // The generic renderer dispatches their clicks via EventRegistry.
            }
            syncCarSelectors();
            syncSeriesControls();
            elDialog.querySelector(".overlay-status").textContent = $("modelResult").textContent;
            redrawPolygon();
        };
        function redrawModelChart() {
            syncSeriesControls();
            const strGroup = $("modelGroup").value;
            const arrSelected = selectSeries(strGroup);
            mapChartBounds.delete(strGroup);

            drawNavigationChart($("Chart1"), arrSelected);
            redrawPolygon();
            renderMeasurements();
        }
        $("clearMarkers").onclick = () => { resetMeasurements(); redrawModelChart(); };
        $("modelMode").onchange = syncModelRunControls;
        $("exportModelCSV").onclick = () => {
            if (objLastModel) downloadBinary("polygon.csv", new TextEncoder().encode(exportPolygonCSV(objLastModel)));
        };
        for (const elButton of document.querySelectorAll("#modelPanel [data-model-all]"))
            elButton.onclick = () => setAllSeriesVisible(elButton.dataset.modelAll === "show");
        $("modelGroup").onchange = redrawModelChart;
        $("modelPanel").ontoggle = redrawModelChart;
        connectNavigation($("Chart1"));
        new ResizeObserver(redrawModelChart).observe($("Chart1"));
        function setModelResult(strResult) {
            $("modelResult").textContent = strResult;
            const elDialog = pageOverlays.get("pol");
            const elStatus = elDialog?.querySelector(".overlay-status");
            if (elStatus) elStatus.textContent = strResult;
            const elStatusBar = elDialog?.querySelector('[data-component="StatusBar1"]');
            if (elStatusBar && !objLastModel) elStatusBar.textContent = strResult;
        }
        function syncModelRunControls() {
            const elDialog = pageOverlays.get("pol");
            const fnFind = strName => elDialog?.querySelector(`[data-component="${strName}"]`);
            const bReady = !bCarLoading && Boolean(arrCarProfiles[nCarSelected] && objCarIni);
            const elStart = fnFind("PolyBtn");
            if (elStart) {
                elStart.textContent = bModelRunning ? "Стоп" : "Офлайн";
                elStart.disabled = !bModelRunning && !bReady;
                elStart.title = bModelRunning ? "PolyBtn: остановить офлайн-расчёт" : "PolyBtn: запустить офлайн-расчёт";
                elStart.setAttribute("aria-pressed", String(bModelRunning));
            }
            const elMode = fnFind("Button33");
            if (elMode) {
                elMode.textContent = $("modelMode").value;
                elMode.disabled = bModelRunning;
            }
            for (const strName of ["Edit32", "Edit44", "Edit45", "Edit46", "Edit47", "ComboBox1", "ComboBox2"]) {
                const el = fnFind(strName);
                if (el) el.disabled = bModelRunning;
            }
            const elCheck = fnFind("CheckBox48")?.querySelector("input");
            if (elCheck) elCheck.disabled = bModelRunning;
            for (const strId of ["modelMode", "modelSpeed", "modelRoadL", "modelRoadR", "modelPressure", "modelMeng"])
                $(strId).disabled = bModelRunning;
            $("runModel").disabled = bModelRunning || !bReady;
            $("cancelModel").disabled = !bModelRunning;
        }
        function clearModelResult() {
            objLastModel = null;
            resetMeasurements();
            mapChartViews.clear();
            mapChartBounds.clear();
            arrModelSeries = [];
            renderSeriesChoices();
            redrawModelChart();
        }
        function cancelOfflineModel() {
            if (!bModelRunning) return false;
            ++nModelGeneration;
            bModelRunning = false;
            clearModelResult();
            setModelResult("Расчёт отменён");
            syncModelRunControls();
            return true;
        }
        $("cancelModel").onclick = cancelOfflineModel;
        async function runOfflineModel(fnReadOptions) {
            if (bModelRunning || bCarLoading || !objCarIni) return false;
            const nGeneration = ++nModelGeneration;
            try {
                const objOptions = preparePolygonOptions(fnReadOptions());
                bModelRunning = true;
                clearModelResult();
                syncModelRunControls();
                setModelResult("Выполняется расчёт…");
                const {objState, nResult} = await runPolygonOffline(objCarIni, objOptions,
                    () => nGeneration === nModelGeneration, undefined, undefined, objProgress => {
                        if (nGeneration !== nModelGeneration) return;
                        const strPhase = objProgress.nPhase === 1 ? "Разгон" : objProgress.bABS ? "Торможение" : "Пробуксовка";
                        setModelResult((objProgress.bABS ? "ABS" : "ASR") + " · " + strPhase + ": " +
                            objProgress.nDone + " (предел " + objProgress.nLimit + ") · офлайн");
                    });
                if (nGeneration !== nModelGeneration) return false;
                objLastModel = objState;
                resetMeasurements();
                mapChartViews.clear();
                mapChartBounds.clear();
                arrModelSeries = ChartRedraw(objState);
                renderSeriesChoices();
                const strResult = objState.Poly_Abort_F ? (objState.strStatus || "Прервано") :
                    nResult === 0 ? "Расчёт завершён" : "Лимит циклов";
                setModelResult(strResult +
                    "; i=" + objState.i + "; Vi=" + (objState.Vi * 3.6).toFixed(2) + " км/ч. Фиксированные команды, без ECU.");
                redrawModelChart();
                return true;
            } catch (objError) {
                if (nGeneration !== nModelGeneration) return false;
                clearModelResult();
                setModelResult("Ошибка расчёта: " + objError.message);
                return false;
            } finally {
                if (nGeneration === nModelGeneration) {
                    bModelRunning = false;
                    syncModelRunControls();
                }
            }
        }
        function readPolygonOptions(elDialog) {
            const fnFind = strName => elDialog.querySelector(`[data-component="${strName}"]`);
            return { strMode: $("modelMode").value,
                V0: fnFind("Edit32").value, Weight: fnFind("Edit45").value,
                Preciv0st: fnFind("Edit44").value, Meng: fnFind("Edit47").value,
                nRoadL: fnFind("ComboBox1").selectedIndex, nRoadR: fnFind("ComboBox2").selectedIndex,
                fGrade: fnFind("Edit46").value, nWheelCorrection: fnFind("Edit47").value,
                bCheckBox48: fnFind("CheckBox48").querySelector("input").checked };
        }
        EventRegistry.register("Form1", "PolyBtnClick", Sender => {
            const elDialog = pageOverlays.get("pol");
            if (!elDialog?.open || Sender !== elDialog.querySelector('[data-component="PolyBtn"]')) return;
            if (bModelRunning) cancelOfflineModel();
            else runOfflineModel(() => readPolygonOptions(elDialog));
        });
        EventRegistry.register("Form1", "Button33Click", Sender => {
            const elDialog = pageOverlays.get("pol");
            if (bModelRunning || !elDialog?.open || Sender !== elDialog.querySelector('[data-component="Button33"]')) return;
            $("modelMode").value = nextPolygonMode($("modelMode").value);
            syncModelRunControls();
        });
        function renderSeriesChoices() {
            $("exportModelCSV").disabled = !objLastModel;
            const arrHosts = [$("modelSeries"), pageOverlays.get("pol")?.querySelector(".polygon-series-choices")];
            for (const elHost of arrHosts.filter(Boolean)) elHost.replaceChildren(...arrModelSeries.map(objSeries => {
                const elLabel = document.createElement("label");
                const elCheck = document.createElement("input");
                elCheck.type = "checkbox";
                elCheck.dataset.modelSeries = objSeries.name;
                elCheck.checked = !setHiddenSeries.has(objSeries.name);
                elCheck.onchange = () => {
                    if (!arrModelSeries.some(s => s.name === objSeries.name)) return;
                    setChartSeriesVisible(setHiddenSeries, objSeries.name, elCheck.checked);
                    redrawModelChart();
                };
                elLabel.append(elCheck, objSeries.name + " — " + objSeries.field);
                elLabel.style.color = modelSeriesColor(objSeries.name);
                return elLabel;
            }));
        }
        $("runModel").onclick = () => runOfflineModel(() => ({ strMode: $("modelMode").value,
            V0: $("modelSpeed").value, Weight: 0, Preciv0st: $("modelPressure").value,
            Meng: $("modelMeng").value, nRoadL: $("modelRoadL").selectedIndex, nRoadR: $("modelRoadR").selectedIndex,
            fGrade: 0, nWheelCorrection: 0, bCheckBox48: true }));
        initializePolygonIniControls();
        function syncCarSelectors() {
            const elDialog = pageOverlays.get("pol");
            const elPolyCar = elDialog?.querySelector('[data-component="ComboBox3"]');
            const objProfile = arrCarProfiles[nCarSelected];
            const bReady = !bCarLoading && Boolean(objProfile && objCarIni);
            for (const elCar of [$("modelCar"), elPolyCar].filter(Boolean)) {
                elCar.replaceChildren(...(arrCarProfiles.length
                    ? arrCarProfiles.map(p => new Option(p.strName, p.strName))
                    : [new Option(bCarLoading ? "Загрузка…" : "Загрузите .car", "")]));
                if (nCarSelected >= 0) elCar.selectedIndex = nCarSelected;
                elCar.disabled = !bReady;
                elCar.title = objProfile?.strFileName || "Выберите локальный файл .car";
                elCar.onchange = () => selectCarProfile(elCar.selectedIndex);
            }
            if (elPolyCar) objComponentState.capture("Form1", "ComboBox3", elPolyCar);
            syncModelRunControls();
            $("clearCar").disabled = !bCarLoading && !arrCarProfiles.length && !$("car").files.length;
        }
        function resetCarModel() {
            ++nModelGeneration;
            bModelRunning = false;
            clearModelResult();
        }
        function selectCarProfile(nIndex) {
            if (bCarLoading) return;
            const objProfile = arrCarProfiles[nIndex];
            if (!objProfile || nIndex !== nCarSelected || objCarIni !== objProfile.objIni) resetCarModel();
            else { syncCarSelectors(); return; }
            nCarSelected = objProfile ? nIndex : -1;
            objCarIni = objProfile?.objIni || null;
            FileCarName = objProfile?.strName || "";
            $("carParameters").textContent = objProfile ? [
                objProfile.strFileName,
                ...Object.entries(objProfile.objParameters).map(([strName, fValue]) => strName + ": " + fValue),
                ...(objProfile.arrMissing.length ? ["", "Не указаны (значения по умолчанию StartPolygon):", ...objProfile.arrMissing] : [])
            ].join("\n") : "";
            const strResult = objProfile
                ? "Профиль " + objProfile.strFileName + " выбран; модель не запущена"
                : "Загрузите параметры автомобиля";
            $("carState").textContent = objProfile
                ? arrCarProfiles.length + " .car; выбран: " + objProfile.strFileName
                : "Загрузите один или несколько файлов .car.";
            setModelResult(strResult);
            syncCarSelectors();
        }
        function clearCarProfiles() {
            ++nCarGeneration;
            bCarLoading = false;
            arrCarProfiles = [];
            selectCarProfile(-1);
        }
        $("clearCar").onclick = () => {
            $("car").value = "";
            clearCarProfiles();
        };
        $("car").onchange = async () => {
            const objIniAtLoad = objIni;
            const strPreferred = FileCarName || objPolygonIni.FileCarName;
            const arrFiles = Array.from($("car").files);
            clearCarProfiles();
            if (!arrFiles.length) return;
            const nGeneration = nCarGeneration;
            bCarLoading = true;
            $("carState").textContent = "Чтение профилей .car…";
            setModelResult("Чтение профилей .car…");
            syncCarSelectors();
            try {
                const objCatalog = await LoadFileCar(arrFiles, strPreferred, () => nGeneration === nCarGeneration);
                if (nGeneration !== nCarGeneration) return;
                bCarLoading = false;
                arrCarProfiles = objCatalog.arrProfiles;
                // INI may have been loaded while the files were being read.
                const nPreferred = objIni !== objIniAtLoad
                    ? findCarProfile(arrCarProfiles, objPolygonIni.FileCarName) : -1;
                selectCarProfile(nPreferred >= 0 ? nPreferred : objCatalog.nSelected);
                status("Параметры автомобиля прочитаны; модель не запущена");
            } catch (objError) {
                if (nGeneration !== nCarGeneration) return;
                bCarLoading = false;
                $("carState").textContent = "Ошибка загрузки: " + objError.message;
                setModelResult("Ошибка загрузки: " + objError.message);
                syncCarSelectors();
                status(objError.message);
            }
        };
        $("modelCar").onchange = () => selectCarProfile($("modelCar").selectedIndex);
        $("saveIni").onclick = () => {
            const elStatus = $("polygonIniState");
            try {
                const objSaved = SaveABSIniFile(objIni, {
                    FileCarName: objCarIni && FileCarName ? FileCarName : objPolygonIni.FileCarName,
                    MaxSizeOnRun: objPolygonIni.MaxSizeOnRun,
                    V0: $("modelSpeed").value,
                    DorogaL: $("modelRoadL").selectedIndex, DorogaR: $("modelRoadR").selectedIndex,
                    arrHiddenSeries: [...setHiddenSeries]
                });
                const objComplete = SaveOscIniSettings(objSaved, {
                    ...objOscIniSettings,
                    arrOscEnabled: Form1.objOscPlayback.arrSelected,
                    arrRoadEnabled: Form1.objRoadReview.arrSelected,
                    arrSensEnabled: arrSensOscSelected
                });
                const bufData = encodeIni(objComplete);
                downloadBinary("settings.ini", bufData);
                objPolygonIni = LoadABSIniFile(objSaved);
                elStatus.hidden = false;
                elStatus.textContent = "Настройки Полигона сохранены в INI";
                $("oscIniState").hidden=false;
                $("oscIniState").textContent="Настройки осциллографов и RoadTest сохранены в INI";
            } catch (objError) {
                elStatus.hidden = false;
                elStatus.textContent = "Ошибка сохранения INI: " + objError.message;
                status(objError.message);
            }
        };
        // Separate passive memory viewer; the default raw editor is unchanged.
        let nDumpGeneration=0,nMapGeneration=0,nConstGeneration=0;
        fnRefreshDumpInfo=()=>{if(strCurrent==="DumpForm")renderDumpInfo(elCurrent);};
        const dumpStatus=str=>{$("dumpState").textContent=str;};
        function refreshDumpForm() {
            if(strCurrent==="DumpForm") {
                const grid=elCurrent.querySelector('[data-component="Gdump"]');
                renderGdump(grid);fnRefreshDumpInfo();
            }
        }
        function resetDump() {
            ++nMapGeneration;objDumpEditor=null;objDumpInspection=null;nDumpSelected=-1;
            strDumpName="dump.bin";$("saveDump").disabled=true;
            $("dumpMap").value="";$("dumpMap").disabled=true;
            $("dumpMapState").textContent="";refreshDumpForm();
        }
        $("dumpKind").onchange=()=>{
            ++nDumpGeneration;resetDump();$("dump").value="";
            $("dumpBase").value="0000";$("dumpBase").disabled=$("dumpKind").value==="raw";
            dumpStatus("Выберите файл для выбранного режима");
        };
        $("clearDump").onclick=()=>{
            ++nDumpGeneration;resetDump();$("dump").value="";dumpStatus("Дамп закрыт");
        };
        $("dumpBase").onchange=()=>{
            const obj=objDumpInspection;
            try {
                const n=dumpAddress($("dumpBase").value);
                if(obj)obj.SetBase(n);
                $("dumpBase").value=n.toString(16).toUpperCase().padStart(4,"0");
                refreshDumpForm();
                if(obj)dumpStatus(strDumpName+": "+obj.dataArray.length+" байт · база "+$("dumpBase").value);
            } catch(err) {
                $("dumpBase").value=(obj?.nBase??0).toString(16).toUpperCase().padStart(4,"0");
                dumpStatus(err.message);
            }
        };
        $("dump").onchange=async()=>{
            const nGeneration=++nDumpGeneration;
            resetDump();
            try {
                const f=$("dump").files[0];
                if(!f){dumpStatus("Выберите дамп");return;}
                const strMode=$("dumpKind").value;
                if(f.size>(strMode==="motText"?65536:2048))throw new RangeError("Файл превышает допустимый размер");
                dumpStatus("Загрузка…");
                const b=new Uint8Array(await f.arrayBuffer());
                if(nGeneration!==nDumpGeneration)return;
                if(strMode==="raw") {
                    if(!b.length||b.length>2048)throw new RangeError("Дамп: 1–2048 байт");
                    objDumpEditor=new TDumpEditor(b);
                } else objDumpInspection=new DumpInspection(b,strMode,dumpAddress($("dumpBase").value),f.name);
                strDumpName=f.name;$("saveDump").disabled=false;
                $("dumpMap").disabled=strMode!=="ram";
                $("forms").value="DumpForm";show();
                const obj=objDumpInspection||objDumpEditor;
                dumpStatus(strDumpName+": "+obj.dataArray.length+" байт · "+(objDumpInspection?"только просмотр":"редактирование"));
                status("Дамп обработан локально");
            } catch(err) {
                if(nGeneration!==nDumpGeneration)return;
                resetDump();dumpStatus("Ошибка загрузки: "+err.message);status(err.message);
            }
        };
        $("dumpMap").onchange=async()=>{
            const obj=objDumpInspection,nGeneration=++nMapGeneration;
            if(obj?.strMode!=="ram")return;
            obj.SetRAMMap({arrRows:[]});refreshDumpForm();
            try {
                const f=$("dumpMap").files[0];
                if(!f){$("dumpMapState").textContent="Карта очищена";return;}
                if(f.size>524288)throw new RangeError("Карта превышает 512 КиБ");
                $("dumpMapState").textContent="Загрузка карты…";
                const b=await f.arrayBuffer();
                if(nGeneration!==nMapGeneration||obj!==objDumpInspection)return;
                const objMap=LoadMotoRAM(new TextDecoder("windows-1251").decode(b));
                obj.SetRAMMap(objMap);
                $("dumpMapState").textContent="RamStart: "+objMap.RamStart.toString(16).toUpperCase().padStart(4,"0")+" · "+objMap.arrRows.length+" адресов. Укажите базу дампа.";
                refreshDumpForm();
            } catch(err) {
                if(nGeneration!==nMapGeneration||obj!==objDumpInspection)return;
                obj.SetRAMMap({arrRows:[]});$("dumpMapState").textContent="Ошибка карты: "+err.message;refreshDumpForm();
            }
        };
        $("saveDump").onclick=()=>{
            if(objDumpInspection)downloadBinary(strDumpName,objDumpInspection.bufOriginal);
            else if(objDumpEditor)downloadBinary(strDumpName,objDumpEditor.dataArray);
        };
        EventRegistry.register("DumpForm","bQuitClick",()=>{$("forms").value="Form1";show();});
        EventRegistry.register("Form1","Button13Click",Sender=>{
            Sender.closest("dialog")?.close();$("forms").value="DumpForm";show();
        });
        const refreshConst=()=>renderConstReview(pageOverlays.get("TabSheet1"),fnROMView());
        fnClearConstFile=()=>{
            ++nConstGeneration;objConstFile=null;strConstState="Файл закрыт";refreshConst();
        };
        fnConstBase=str=>{
            try {
                const n=dumpAddress(str);
                if(objConstFile&&n+objConstFile.objData.dataArray.length>65536)throw new RangeError("Область выходит за пределы FFFF");
                nConstBase=n;refreshConst();
            } catch(err) {
                refreshConst();status(err.message);
                const el=pageOverlays.get("TabSheet1")?.querySelector('[data-component="Memo1"]');
                if(el)el.value=err.message;
            }
        };
        fnLoadConstFile=async f=>{
            const nGeneration=++nConstGeneration;
            objConstFile=null;strConstState="Загрузка…";refreshConst();
            try {
                if(f.size>524288)throw new RangeError("Файл констант превышает 512 КиБ");
                const bufData=new Uint8Array(await f.arrayBuffer());
                if(nGeneration!==nConstGeneration)return;
                const objData=LoadMotoEEPROM(new TextDecoder("windows-1251").decode(bufData));
                if(nConstBase+objData.dataArray.length>65536)throw new RangeError("Область выходит за пределы FFFF");
                objConstFile={strFileName:f.name,bufData,objData};strConstState="";refreshConst();
            } catch(err) {
                if(nGeneration!==nConstGeneration)return;
                objConstFile=null;strConstState="Ошибка: "+err.message;refreshConst();
            }
        };
        EventRegistry.register("Form1","Button14Click",Sender=>Sender.closest("dialog")?.querySelector("[data-const-file]")?.click());
        EventRegistry.register("Form1","Button15Click",()=>{
            if(objConstFile)downloadBinary(objConstFile.strFileName,objConstFile.bufData);
        });
        $("saveRoad").onclick = () => {
            if (objRoadFile) downloadBinary(objRoadFile.strFileName, objRoadFile.bufData);
        };
        const objRoadReview=Form1.objRoadReview;
        fnRefreshOscIniAddresses=()=>{
            const elDialog=pageOverlays.get("OscPage");
            if(!elDialog) return;
            arrOscIniAddresses.forEach(([strName,strSection,strKey],i)=>{
                const el=elDialog.querySelector(`[data-component="${strName}"]`);
                if(!el)return;
                const nValue=objOscIniSettings.arrAddressValues[i];
                el.value=nValue===null?"—":String(nValue);
                el.title=strName+": "+strSection+"/"+strKey+(nValue===null?" — нет в INI":" = "+nValue)+
                    "; справочно, не адрес из записи и не команда ECU";
                el.readOnly=true;
                el.disabled=true;
            });
        };
        function applyOscIniSettings(objSettings) {
            // An asynchronous INI load supersedes an unconfirmed color edit.
            if($("ColorDialog1")?.open) $("ColorDialog1").close();
            fnCloseOscRAMPicker(false);
            objOscIniSettings=objSettings;
            objOscPlayback.SetColors(objSettings.arrColors);
            Form1.Osc_Deffinition(objSettings.arrOscEnabled);
            objRoadReview.SetColors(objSettings.arrColors);
            objSettings.arrRoadEnabled.forEach((b,i)=>objRoadReview.SetChannel(i,b));
            arrSensOscSelected=objSettings.arrSensEnabled.slice();
            // Stored preference is independent of disabled channels in four-sensor data.
            arrSenOscChecks.forEach((n,i)=>{
                objComponentState.properties("Form1","CheckBox"+n).Checked=arrSensOscSelected[i];
            });
            fnRefreshOscIniAddresses();
            fnRefreshOscSelectors();
            fnRefreshOsc();
            fnRefreshRoadReview();
            fnRefreshSensOsc();
            const elStatus=$("oscIniState");
            elStatus.hidden=false;
            elStatus.textContent=objSettings.arrWarnings.length
                ?"INI осциллографов: значения по умолчанию / RGB: "+objSettings.arrWarnings.join(", ")
                :"Настройки осциллографа, датчиков и RoadTest загружены из INI";
        }
        fnRefreshRoadReview=()=>{
            const v=(typeof fnRoadLiveModel==="function"&&fnRoadLiveModel()||objRoadReview).DrawRoadTest();
            renderRoadReview(pageOverlays.get("RoadTestPage"),typeof fnAttachMonitorSymbols==="function"?fnAttachMonitorSymbols("osc",v):v,
                Number($("roadOsc").value),$("roadState").textContent,typeof fnRoadLiveStatus==="function"?fnRoadLiveStatus():null);
        };
        // Local RAM map chooser. The file is explicitly selected and is
        // independent of the Gdump map, road bytes and diagnostic snapshots.
        let objOscRAMMap=null,strOscRAMState="Выберите локальную карту RAM",strOscRAMFilter="",
            nOscRAMPage=0,nOscRAMGeneration=0,strOscRAMTarget="",bOscRAMLoading=false,strOscRAMMode="";
        let objOscATMELSource=null,objOscATMELMap=null,strOscATMELFilter="",nOscATMELPage=0;
        const fnOscRAMPage=()=>pageOverlays.get("OscPage");
        const fnOscRAMGet=(elPage,strName)=>elPage?.querySelector(`[data-component="${strName}"]`);
        const fnOscRAMPanel=()=>fnOscRAMGet(fnOscRAMPage(),"Panel8");
        function fnRefreshOscRAMApply(){
            const elPanel=fnOscRAMPanel(),elUpdate=fnOscRAMGet(elPanel,"Button3");
            if(elPanel?.dataset?.component!=="Panel8"||elUpdate?.dataset?.component!=="Button3")return;
            const bMoto=!elPanel.hidden&&strOscRAMMode==="moto";
            let strReason="Update OSC Adr: только карта Motorola и подключённый COM";
            if(bMoto&&typeof fnLiveOscAction==="function"){
                try{
                    const arr=OscIniMonitorAddresses(objOscIniSettings);
                    const r=fnLiveOscAction("applyStatus",arr);
                    if(r&&typeof r.strReason==="string")strReason=r.strReason;
                }catch(err){strReason=err.message;}
            }
            componentProperties(elUpdate).Enabled=bMoto&&!strReason;
            elUpdate.title=strReason||"Update OSC Adr: применить 20 адресов (62), без 63 и 70";
        }
        function Button3Click(Sender){
            const elPage=fnOscRAMPage(),elPanel=fnOscRAMPanel();
            if(!elPage?.open||elPanel?.dataset?.component!=="Panel8"||elPanel.hidden||strOscRAMMode!=="moto"||
                Sender?.dataset?.component!=="Button3"||Sender!==fnOscRAMGet(elPanel,"Button3")||Sender.disabled||typeof fnLiveOscAction!=="function")return false;
            try{
                const arr=OscIniMonitorAddresses(objOscIniSettings);
                if(!fnLiveOscAction("apply",arr))throw Error("Update OSC Adr: карта или COM не готовы");
                fnCloseOscRAMPicker();status("Update OSC Adr: ожидание подтверждения 22");
                return true;
            }catch(err){status(err.message);fnRefreshOscRAMApply();return false;}
        }
        EventRegistry.register("Form1","Button3Click",Button3Click);
        function fnRenderOscRAMPicker() {
            const elPanel=fnOscRAMPanel();
            if(!elPanel||elPanel.hidden||strOscRAMMode!=="moto"||!strOscRAMTarget)return;
            const get=s=>elPanel.querySelector(s),nChannel=arrOscAddressEdits.findIndex(n=>"Edit"+n===strOscRAMTarget);
            const nAddress=objOscIniSettings.arrAddressValues[nChannel];
            const elTarget=get("[data-osc-ram-target]"),elState=get("[data-osc-ram-state]"),elSearch=get("[data-osc-ram-filter]");
            const v=ViewOscRAMMap(objOscRAMMap,strOscRAMFilter,nOscRAMPage);
            nOscRAMPage=v.nPage;fnRefreshOscRAMApply();
            const elGrid=fnOscRAMGet(elPanel,"MotoGridOss");
            renderOscRAMGrid(elGrid,objOscRAMMap,v,strOscRAMFilter,nAddress);
            const r=objOscRAMMap?.arrRows[nAddress-objOscRAMMap.RamStart];
            elTarget.textContent=strOscRAMTarget+" (Ch"+(nChannel+1)+"): "+
                (nAddress===null?"—":nAddress+(r?.nAddress===nAddress?" · "+r.strName:""));
            elTarget.title=elTarget.textContent;
            elState.textContent=strOscRAMState;
            if(elSearch.value!==strOscRAMFilter)elSearch.value=strOscRAMFilter;
            elSearch.disabled=!objOscRAMMap;
            get("[data-osc-ram-clear]").disabled=!objOscRAMMap&&!bOscRAMLoading&&strOscRAMState==="Выберите локальную карту RAM";
            get("[data-osc-ram-prev]").disabled=nOscRAMPage===0;
            get("[data-osc-ram-next]").disabled=nOscRAMPage>=v.nPages-1;
            get("[data-osc-ram-count]").textContent=v.nMatches+" · "+(v.nPage+1)+"/"+v.nPages;
        }
        function fnSetOscRAMMode(strMode) {
            strOscRAMMode=strMode;
            const panel=fnOscRAMPanel();
            if(!panel)return;
            const bATMEL=strMode==="atmel",bMoto=strMode==="moto";
            const moto=fnOscRAMGet(panel,"GroupBox4"),atmel=fnOscRAMGet(panel,"GroupBox17");
            const mt=panel.querySelector("[data-osc-ram-tools]"),at=panel.querySelector("[data-osc-atmel-tools]");
            if(moto)moto.hidden=!bMoto;
            if(mt)mt.hidden=!bMoto;
            if(atmel){componentProperties(atmel).Enabled=bATMEL;atmel.hidden=!bATMEL;}
            if(at)at.hidden=!bATMEL;
            if(!bATMEL)for(const strEdit of ["Edit18","Edit19"]){
                const el=fnOscRAMGet(panel,strEdit);
                if(el){el.readOnly=true;el.disabled=true;el.dataset.oscRamField="false";el.dataset.oscAtmelSelected="false";}
            }
        }
        fnCloseOscRAMPicker=(bFocus=true)=>{
            const elPage=fnOscRAMPage(),elPanel=fnOscRAMPanel();
            const bOpen=!!elPanel&&!elPanel.hidden&&!!strOscRAMMode;
            const elTarget=strOscRAMMode==="atmel"?elPage?.querySelector("[data-osc-atmel-open]"):fnOscRAMGet(elPage,strOscRAMTarget);
            strOscRAMTarget="";fnSetOscRAMMode("");
            if(elPanel)elPanel.hidden=true;
            fnRefreshOscRAMApply();
            if(bOpen&&bFocus&&elPage?.open&&!elTarget?.disabled)elTarget?.focus();
            return bOpen;
        };
        fnRefreshOscRAMAccess=bLegacy=>{
            const elPage=fnOscRAMPage();
            if(!elPage?.open)return;
            for(const [i,n] of arrOscAddressEdits.entries()) {
                const el=fnOscRAMGet(elPage,"Edit"+n);
                if(!el)continue;
                const nAddress=objOscIniSettings.arrAddressValues[i];
                el.readOnly=true;el.disabled=!bLegacy;el.dataset.oscRamField=String(bLegacy);
                el.title="Edit"+n+": OSC_Address/Osc_Adr_"+(i+1)+(nAddress===null?" — нет в INI":" = "+nAddress)+
                    (bLegacy?"; щелчок или Enter — локальная карта RAM, без команд ECU":"; выбор RAM доступен в старом профиле");
            }
            const elOpen=elPage.querySelector("[data-osc-atmel-open]");
            if(elOpen)elOpen.disabled=!bLegacy;
            for(const strEdit of ["Edit18","Edit19"]) {
                const el=fnOscRAMGet(elPage,strEdit);
                if(!el)continue;
                const bActive=bLegacy&&strOscRAMMode==="atmel";
                el.readOnly=true;el.disabled=!bActive;el.dataset.oscRamField=String(bActive);
                el.dataset.oscAtmelSelected=String(bActive&&strOscRAMTarget===strEdit);
                const [,section,key]=arrOscIniAddresses.find(a=>a[0]===strEdit);
                el.title=strEdit+": "+section+"/"+key+" — локальный выбор; без команд ECU";
            }
            if(!bLegacy)fnCloseOscRAMPicker(false);
            fnRefreshOscRAMApply();
        };
        function EditAdrOssClick(Sender) {
            const elPage=fnOscRAMPage(),elPanel=fnOscRAMPanel(),strName=Sender?.dataset?.component;
            if(!elPage?.open||!elPanel||!Sender||!arrOscAddressEdits.some(n=>"Edit"+n===strName)||
                Sender!==fnOscRAMGet(elPage,strName)||Sender.disabled||
                ViewOscSelectors(objOscIniSettings,Form1.objData?.Tip_Block,strOscSelectorMode).strProfile!=="legacy")return;
            fnSetOscRAMMode("moto");
            strOscRAMTarget=strName;strOscRAMFilter="";nOscRAMPage=0;
            fnRefreshOscRAMAccess(true);
            const nAddress=objOscIniSettings.arrAddressValues[arrOscAddressEdits.findIndex(n=>"Edit"+n===strName)];
            if(objOscRAMMap&&nAddress!==null) {
                const i=nAddress-objOscRAMMap.RamStart;
                if(i>=0&&i<objOscRAMMap.arrRows.length)nOscRAMPage=Math.floor(i/nOscRAMPageSize);
            }
            elPanel.hidden=false;fnRenderOscRAMPicker();
            const elGrid=fnOscRAMGet(elPanel,"MotoGridOss");
            const elFocus=elGrid?.querySelector('button[aria-pressed="true"]')||elGrid?.querySelector("button")||
                elPanel.querySelector("[data-osc-ram-file]");
            elFocus?.focus();
        }
        function Edit1KeyPress(Sender,objEvent) {
            if(objEvent?.key==="Enter")EditAdrOssClick(Sender);
        }
        fnLoadOscRAMFile=async objFile=>{
            const nGeneration=++nOscRAMGeneration;
            objOscRAMMap=null;strOscRAMFilter="";nOscRAMPage=0;
            bOscRAMLoading=!!objFile;
            strOscRAMState=objFile?"Чтение карты RAM…":"Выберите локальную карту RAM";
            const elPickerFile=fnOscRAMPanel()?.querySelector("[data-osc-ram-file]"),elReviewFile=$("monitorRAMFile");
            if(elPickerFile)elPickerFile.value="";
            if(elReviewFile)elReviewFile.value="";
            fnRenderOscRAMPicker();
            if(typeof fnNotifyMonitorRAMMap==="function")fnNotifyMonitorRAMMap();
            if(!objFile)return;
            try {
                if(objFile.size>4*1024*1024)throw Error("Размер файла превышает 4 МиБ");
                const bufData=new Uint8Array(await objFile.arrayBuffer());
                if(nGeneration!==nOscRAMGeneration)return;
                if(bufData.length>4*1024*1024)throw Error("Размер файла превышает 4 МиБ");
                const objMap=LoadMotoRAM(new TextDecoder("windows-1251").decode(bufData));
                objOscRAMMap=objMap;
                strOscRAMState=objFile.name+" · RamStart $"+objMap.RamStart.toString(16).toUpperCase().padStart(4,"0")+
                    " · "+objMap.arrRows.length+" адресов";
                const nChannel=arrOscAddressEdits.findIndex(n=>"Edit"+n===strOscRAMTarget);
                const nAddress=objOscIniSettings.arrAddressValues[nChannel];
                const i=nAddress===null?-1:nAddress-objMap.RamStart;
                if(Number.isInteger(i)&&i>=0&&i<objMap.arrRows.length)nOscRAMPage=Math.floor(i/nOscRAMPageSize);
            } catch(objError) {
                if(nGeneration!==nOscRAMGeneration)return;
                objOscRAMMap=null;strOscRAMState="Ошибка карты: "+objError.message;
            }
            if(nGeneration!==nOscRAMGeneration)return;
            bOscRAMLoading=false;fnRenderOscRAMPicker();
            if(typeof fnNotifyMonitorRAMMap==="function")fnNotifyMonitorRAMMap();
        };
        fnFilterOscRAM=strFilter=>{strOscRAMFilter=strFilter;nOscRAMPage=0;fnRenderOscRAMPicker();};
        fnPageOscRAM=nDelta=>{nOscRAMPage+=nDelta;fnRenderOscRAMPicker();};
        function MotoGridOssClick(Sender,objEvent) {
            const elPage=fnOscRAMPage(),elPanel=fnOscRAMPanel();
            if(!elPage?.open||!elPanel||elPanel.hidden||strOscRAMMode!=="moto"||!strOscRAMTarget||Sender!==fnOscRAMGet(elPanel,"MotoGridOss")||
               !objOscRAMMap||objEvent?.objMap!==objOscRAMMap||
               ViewOscSelectors(objOscIniSettings,Form1.objData?.Tip_Block,strOscSelectorMode).strProfile!=="legacy")return false;
            try {
                objOscIniSettings=SetOscRAMAddress(objOscIniSettings,objOscRAMMap,strOscRAMTarget,objEvent.nRow);
            } catch(objError) {
                const elState=elPanel.querySelector("[data-osc-ram-state]");
                elState.textContent=objError.message;return false;
            }
            fnRefreshOscIniAddresses();fnRefreshOscSelectors();fnRenderOscRAMPicker();
            const elStatus=$("oscIniState");
            elStatus.hidden=false;
            elStatus.textContent=strOscRAMTarget+": адрес выбран локально. Для сохранения нажмите «Сохранить INI»."+
                (objOscIniSettings.arrWarnings.length?" Предупреждения INI: "+objOscIniSettings.arrWarnings.join(", "):"");
            return true;
        }
        function MotoGridOssKeyPress(Sender,objEvent) {
            if(objEvent?.key==="Enter"&&MotoGridOssClick(Sender,objEvent))fnCloseOscRAMPicker();
        }
        EventRegistry.register("Form1","EditAdrOssClick",EditAdrOssClick);
        EventRegistry.register("Form1","Edit1KeyPress",Edit1KeyPress);
        EventRegistry.register("Form1","MotoGridOssClick",MotoGridOssClick);
        EventRegistry.register("Form1","MotoGridOssKeyPress",MotoGridOssKeyPress);
        // ATMEL uses the same parsed INC as the passive ATMEL_EPROM review.
        // A separate map identity prevents a Motorola row or replaced INC
        // from writing either of these local selector values.
        fnRefreshOscATMELPicker=()=>{
            const elPanel=fnOscRAMPanel();
            if(!elPanel||elPanel.hidden||strOscRAMMode!=="atmel")return;
            const get=s=>elPanel.querySelector(s),source=objATMELFile?.objData||null;
            if(objOscATMELSource!==source) {
                objOscATMELSource=source;
                objOscATMELMap=source?Object.freeze({arrRows:source.arrRAM}):null;
                strOscATMELFilter="";nOscATMELPage=0;
            }
            const nIndex=arrOscIniAddresses.findIndex(a=>a[0]===strOscRAMTarget&&["Edit18","Edit19"].includes(a[0]));
            const bTarget=nIndex>=0,nAddress=bTarget?objOscIniSettings.arrAddressValues[nIndex]:null;
            const v=ViewOscRAMMap(objOscATMELMap,strOscATMELFilter,nOscATMELPage);
            nOscATMELPage=v.nPage;
            renderOscRAMGrid(fnOscRAMGet(elPanel,"RAM_adr"),objOscATMELMap,v,strOscATMELFilter,nAddress,
                "Select","Select",bTarget);
            const r=bTarget&&objOscATMELMap?.arrRows.find(x=>x.nAddress===nAddress);
            const elTarget=get("[data-osc-atmel-target]");
            elTarget.textContent=bTarget?strOscRAMTarget+": "+(nAddress===null?"—":nAddress+(r?" · "+r.strName:"")):
                "Сначала выберите Edit18 или Edit19";
            elTarget.title=elTarget.textContent;
            get("[data-osc-atmel-state]").textContent=source?objATMELFile.strFileName+" · "+source.arrRAM.length+" адресов RAM":strATMELState;
            const search=get("[data-osc-atmel-filter]");
            if(search.value!==strOscATMELFilter)search.value=strOscATMELFilter;
            search.disabled=!source;
            get("[data-osc-atmel-clear]").disabled=!source&&strATMELState==="Выберите INC";
            get("[data-osc-atmel-prev]").disabled=nOscATMELPage===0;
            get("[data-osc-atmel-next]").disabled=nOscATMELPage>=v.nPages-1;
            get("[data-osc-atmel-count]").textContent=v.nMatches+" · "+(v.nPage+1)+"/"+v.nPages;
        };
        fnOpenOscATMELPicker=()=>{
            const elPage=fnOscRAMPage(),panel=fnOscRAMPanel();
            if(!elPage?.open||!panel?.querySelector("[data-osc-atmel-tools]")||
                ViewOscSelectors(objOscIniSettings,Form1.objData?.Tip_Block,strOscSelectorMode).strProfile!=="legacy")return;
            strOscRAMTarget="";strOscATMELFilter="";nOscATMELPage=0;fnSetOscRAMMode("atmel");
            panel.hidden=false;fnRefreshOscIniAddresses();fnRefreshOscRAMAccess(true);fnRefreshOscATMELPicker();
            fnOscRAMGet(panel,"Edit18")?.focus();
        };
        function Edit14Click(Sender) {
            const page=fnOscRAMPage(),panel=fnOscRAMPanel(),strEdit=Sender?.dataset?.component;
            if(!page?.open||!panel||panel.hidden||strOscRAMMode!=="atmel"||!["Edit18","Edit19"].includes(strEdit)||
                Sender!==fnOscRAMGet(panel,strEdit)||Sender.disabled||
                ViewOscSelectors(objOscIniSettings,Form1.objData?.Tip_Block,strOscSelectorMode).strProfile!=="legacy")return;
            strOscRAMTarget=strEdit;strOscATMELFilter="";nOscATMELPage=0;
            const nIndex=arrOscIniAddresses.findIndex(a=>a[0]===strEdit),nAddress=objOscIniSettings.arrAddressValues[nIndex];
            const i=objOscATMELMap?.arrRows.findIndex(r=>r.nAddress===nAddress);
            if(Number.isInteger(i)&&i>=0)nOscATMELPage=Math.floor(i/nOscRAMPageSize);
            fnRefreshOscRAMAccess(true);fnRefreshOscATMELPicker();
        }
        fnFilterOscATMEL=strFilter=>{strOscATMELFilter=strFilter;nOscATMELPage=0;fnRefreshOscATMELPicker();};
        fnPageOscATMEL=nDelta=>{nOscATMELPage+=nDelta;fnRefreshOscATMELPicker();};
        function Select(Sender,objEvent) {
            const page=fnOscRAMPage(),panel=fnOscRAMPanel();
            if(!page?.open||!panel||panel.hidden||strOscRAMMode!=="atmel"||!["Edit18","Edit19"].includes(strOscRAMTarget)||
                Sender!==fnOscRAMGet(panel,"RAM_adr")||!objOscATMELMap||objEvent?.objMap!==objOscATMELMap||
                objOscATMELSource!==objATMELFile?.objData||
                ViewOscSelectors(objOscIniSettings,Form1.objData?.Tip_Block,strOscSelectorMode).strProfile!=="legacy")return false;
            try {
                objOscIniSettings=SetOscATMELAddress(objOscIniSettings,objOscATMELSource,strOscRAMTarget,objEvent.nRow);
            } catch(err) {
                panel.querySelector("[data-osc-atmel-state]").textContent=err.message;return false;
            }
            fnRefreshOscIniAddresses();fnRefreshOscSelectors();fnRefreshOscATMELPicker();
            const elStatus=$("oscIniState");
            elStatus.hidden=false;elStatus.textContent=strOscRAMTarget+": адрес ATMEL выбран локально. Для сохранения нажмите «Сохранить INI»."+
                (objOscIniSettings.arrWarnings.length?" Предупреждения INI: "+objOscIniSettings.arrWarnings.join(", "):"");
            return true;
        }
        EventRegistry.register("Form1","Edit14Click",Edit14Click);
        EventRegistry.register("Form1","Select",Select);
        // Delphi uses Tip_Block<8 for the old selector. A manual profile
        // override is only a preview; it does not change Tip_Block or recording format.
        let strOscSelectorMode="auto";
        fnRefreshOscSelectors=()=>{
            const elPage=pageOverlays.get("OscPage");
            if(!elPage?.open)return;
            const get=n=>elPage.querySelector(`[data-component="${n}"]`);
            const v=ViewOscSelectors(objOscIniSettings,Form1.objData?.Tip_Block,strOscSelectorMode);
            fnRefreshOscRAMAccess(v.strProfile==="legacy");
            const elProfile=elPage.querySelector("[data-osc-selector-profile]");
            if(elProfile)elProfile.value=strOscSelectorMode;
            const elRoad=get("GroupBox1107"),elEdit418=get("Edit418");
            if(elRoad)elRoad.hidden=!v.bRoadVisible;
            if(elEdit418)elEdit418.hidden=!v.bRoadVisible;
            renderOscSelectorGrid(get("_SelOss_Grid"),v.objOscCatalog,v.nOscSelected,"_SelOss_GridSelectCell");
            renderOscSelectorGrid(get("_SelRoad_Grid"),v.objRoadCatalog,v.nRoadSelected,"_SelRoad_GridSelectCell");
            const elInfo=elPage.querySelector("[data-osc-selector-info]");
            if(elInfo) {
                const fnCaption=(c,n,raw)=>c.strSection+": "+n+
                    (raw===null?" (по умолч.)":"")+" — "+
                    (!c.bPresent?"нет раздела INI":c.arrRows[n]?.strName||"нет названия");
                const strType=v.bKnown?"Tip_Block="+v.nTipBlock:"Tip_Block неизвестен";
                const strInfo=(v.strMode==="auto"?"Авто, ":"Просмотр, ")+strType+" · "+
                    fnCaption(v.objOscCatalog,v.nOscSelected,v.nOscRaw)+
                    (v.bRoadVisible?" · "+fnCaption(v.objRoadCatalog,v.nRoadSelected,v.nRoadRaw):"")+
                    (v.arrWarnings.length?" · "+v.arrWarnings.join("; "):"")+
                    (v.strProfile==="legacy"?" · Адреса: щелчок/Enter — карта RAM":" · Карта RAM: старый профиль");
                if(elInfo.textContent!==strInfo)elInfo.textContent=strInfo;
            }
        };
        fnSelectOscProfile=strMode=>{
            if(!["auto","modern","legacy"].includes(strMode))return;
            strOscSelectorMode=strMode;
            fnRefreshOscSelectors();
        };
        function selectLocalOscSelector(strGrid,Sender,objEvent) {
            const elPage=pageOverlays.get("OscPage");
            if(!elPage?.open||Sender!==elPage.querySelector(`[data-component="${strGrid}"]`))return;
            try {
                objOscIniSettings=SetOscSelector(objOscIniSettings,Form1.objData?.Tip_Block,
                    strOscSelectorMode,strGrid,objEvent?.nRow);
            } catch(objError) {
                const elStatus=$("oscIniState");
                elStatus.hidden=false;elStatus.textContent=objError.message;
                return;
            }
            fnRefreshOscIniAddresses();
            fnRefreshOscSelectors();
            const elStatus=$("oscIniState");
            elStatus.hidden=false;
            elStatus.textContent="Сценарий выбран локально. Для сохранения нажмите «Сохранить INI»."+
                (objOscIniSettings.arrWarnings.length?" Предупреждения INI: "+objOscIniSettings.arrWarnings.join(", "):"");
        }
        function _SelOss_GridSelectCell(Sender,objEvent) {
            selectLocalOscSelector("_SelOss_Grid",Sender,objEvent);
        }
        function _SelRoad_GridSelectCell(Sender,objEvent) {
            selectLocalOscSelector("_SelRoad_Grid",Sender,objEvent);
        }
        EventRegistry.register("Form1","_SelOss_GridSelectCell",_SelOss_GridSelectCell);
        EventRegistry.register("Form1","_SelRoad_GridSelectCell",_SelRoad_GridSelectCell);
        // Local equivalent of Delphi ColorDialog1.Execute / Label56Click.
        // Only an explicit confirmation updates the shared palette; never reload
        // frames or change playback, measurements, channel masks or ECU state.
        const ColorDialog1=$("ColorDialog1");
        const elOscColorPicker=$("oscColorPicker"),elOscColorHex=$("oscColorHex");
        const elOscColorError=$("oscColorError");
        let nOscColorChannel=-1;
        function Label56Click(Sender) {
            const elPage=pageOverlays.get("OscPage");
            if(!elPage?.open||Sender?.closest?.("dialog")!==elPage||ColorDialog1.open)return;
            const nChannel=arrOscLabels.findIndex(n=>"Label"+n===Sender.dataset?.component);
            if(nChannel<0)return;
            nOscColorChannel=nChannel;
            const strColor=objOscIniSettings.arrColors[nChannel];
            $("oscColorTitle").textContent="Цвет канала "+(nChannel+1)+" ("+Sender.dataset.component+")";
            $("oscColorCurrent").textContent=strColor.toUpperCase();
            $("oscColorCurrent").style.borderLeftColor=strColor;
            elOscColorPicker.value=strColor;
            elOscColorHex.value=strColor.toUpperCase();
            elOscColorError.textContent="";
            ColorDialog1.showModal();
        }
        EventRegistry.register("Form1","Label56Click",Label56Click);
        elOscColorPicker.oninput=elOscColorPicker.onchange=()=>{
            elOscColorHex.value=elOscColorPicker.value.toUpperCase();
            elOscColorError.textContent="";
        };
        elOscColorHex.oninput=()=>{
            const s=elOscColorHex.value.trim();
            if(/^#[0-9a-f]{6}$/i.test(s))elOscColorPicker.value=s.toLowerCase();
            elOscColorError.textContent="";
        };
        $("oscColorCancel").onclick=()=>{
            if(ColorDialog1.open)ColorDialog1.close();
        };
        $("oscColorForm").onsubmit=objEvent=>{
            objEvent.preventDefault();
            if(!ColorDialog1.open||nOscColorChannel<0)return;
            let objNext;
            try {
                objNext=SetOscChannelColor(objOscIniSettings,nOscColorChannel,elOscColorHex.value.trim());
            } catch(objError) {
                elOscColorError.textContent=objError.message;
                elOscColorHex.focus();
                return;
            }
            objOscIniSettings=objNext;
            objOscPlayback.SetColors(objNext.arrColors);
            objRoadReview.SetColors(objNext.arrColors);
            ColorDialog1.close();
            fnRefreshOsc();
            fnRefreshRoadReview();
            const elStatus=$("oscIniState");
            elStatus.hidden=false;
            elStatus.textContent="Цвет канала "+(nOscColorChannel+1)+" изменён локально. Для сохранения нажмите «Сохранить INI»."+
                (objNext.arrWarnings.length?" Предупреждения INI: "+objNext.arrWarnings.join(", "):"");
        };
        function resetRoadRecording() {
            loadOscRecording();
            if(typeof fnRoadLiveAction==="function")fnRoadLiveAction("source","file");
            objRoadReview.Load([],0);
            stopRoadPlayback();
            $("roadPlayback").textContent="";
            $("playRoad").disabled=true;
            objRoadFile=null;
            if(typeof fnRefreshRecordMapUI==="function")fnRefreshRecordMapUI();
            $("saveRoad").disabled=true;
        }
        $("roadOsc").onchange = () => {
            ++nRoadLoadGeneration;
            resetRoadRecording();
            $("road").value="";
            $("roadState").textContent="Выберите файл заново после изменения числа каналов";
            fnRefreshRoadReview();
        };
        fnRoadFormat=strValue=>{
            if ($("roadOsc").value!==strValue) {
                $("roadOsc").value=strValue;
                $("roadOsc").onchange();
            }
        };
        fnLoadRoadFile=async objFile=>{
            const nGeneration=++nRoadLoadGeneration;
            resetRoadRecording();
            try {
                if (!objFile) {
                    $("roadState").textContent="Выберите дорожную запись";fnRefreshRoadReview();return;
                }
                $("roadState").textContent="Загрузка…";fnRefreshRoadReview();
                const nFallback=Number($("roadOsc").value);
                const bufData=new Uint8Array(await objFile.arrayBuffer());
                if (nGeneration!==nRoadLoadGeneration) return;
                const {arrFrames,NumberOsc,nMarker}=decodeRoadRecording(bufData,nFallback);
                // One immutable recording is shared; each view has independent state.
                loadOscRecording(arrFrames,NumberOsc);
                objRoadReview.Load(arrFrames,NumberOsc,objFile.name,nMarker);
                objRoadFile={strFileName:objFile.name,bufData,arrFrames,NumberOsc,nFrames:arrFrames.length};
                if(typeof fnRefreshRecordMapUI==="function")fnRefreshRecordMapUI();
                $("roadOsc").value=String(NumberOsc);
                $("saveRoad").disabled=false;
                $("playRoad").disabled=false;
                $("roadState").textContent="Загружено кадров: "+arrFrames.length+" · "+NumberOsc+" кан."+(nMarker?" · маркер Delphi":"");
                status("Дорожная запись: "+arrFrames.length+" кадров");
                fnRefreshRoadReview();
            } catch (objError) {
                if (nGeneration!==nRoadLoadGeneration) return;
                resetRoadRecording();
                $("roadState").textContent="Ошибка загрузки: "+objError.message;
                status(objError.message);
                fnRefreshRoadReview();
            }
        };
        $("road").onchange=()=>fnLoadRoadFile($("road").files[0]);
        EventRegistry.register("Form1","Button8Click",Sender=>{
            Sender?.closest("dialog")?.querySelector("[data-road-file]")?.click();
        });
        const roadActiveModel=()=>typeof fnRoadLiveModel==="function"&&fnRoadLiveModel()||objRoadReview;
        EventRegistry.register("Form1","Button6Click",()=>{
            if(typeof fnRoadLiveAction==="function")fnRoadLiveAction("toggle");
        });
        EventRegistry.register("Form1","Button7Click",()=>{
            if(typeof fnRoadLiveAction!=="function"||!fnRoadLiveAction("save"))$("saveRoad").onclick();
        });
        EventRegistry.register("Form1","ScrollBar1Change",Sender=>{
            roadActiveModel().ScrollBar1Change(Number(Sender.value));fnRefreshRoadReview();
        });
        EventRegistry.register("Form1","CheckBox22Click",Sender=>{
            const n=arrRoadChecks.indexOf(Number(Sender.dataset.component.slice(8)));
            if (n<0) return;
            objRoadReview.SetChannel(n,Sender.querySelector(":scope > input").checked);
            fnRefreshRoadReview();
        });
        EventRegistry.register("Form1","Label263Click",()=>fnRefreshRoadReview());
        EventRegistry.register("Form1","Label70Click",()=>{roadActiveModel().SetMode("time");fnRefreshRoadReview();});
        EventRegistry.register("Form1","Label126Click",()=>{roadActiveModel().SetMode("slope");fnRefreshRoadReview();});
        // DOM client coordinates must be converted back from the chosen overlay zoom.
        function roadPointer(Sender,objEvent) {
            const r=Sender.getBoundingClientRect();
            if (!r.width||!r.height) return null;
            return [(objEvent.clientX-r.left)*Sender.width/r.width,(objEvent.clientY-r.top)*Sender.height/r.height];
        }
        EventRegistry.register("Form1","RoadTestBoxMouseMove",(Sender,objEvent)=>{
            const a=roadPointer(Sender,objEvent);
            if(a){roadActiveModel().RoadTestBoxMouseMove(...a);fnRefreshRoadReview();}
        });
        EventRegistry.register("Form1","RoadTestBoxMouseDown",(Sender,objEvent)=>{
            const a=roadPointer(Sender,objEvent);
            if(a){roadActiveModel().RoadTestBoxMouseDown(...a);fnRefreshRoadReview();}
        });
        fnRoadLeave=()=>{roadActiveModel().objCursor=null;fnRefreshRoadReview();};
        fnRoadTimeStep=el=>{
            try {
                if (!/^\d+$/.test(el.value.trim())) throw new RangeError("Интервал меток: положительное целое число");
                objRoadReview.SetTimeStep(Number(el.value));
                el.value=String(objRoadReview.nTimeStep);fnRefreshRoadReview();
            } catch (err) {
                el.value=String(objRoadReview.nTimeStep);
                status(err.message);
                const elStatus=pageOverlays.get("RoadTestPage")?.querySelector(".overlay-status");
                if(elStatus) elStatus.textContent=err.message;
            }
        };

        // Local CAN recording, independent of road and diagnostic playback.
        const objCANPlayback=Form1.objCANPlayback;
        let nCanTimer=null,nCanGeneration=0,objCanFile=null;
        function stopCanTimer() {clearInterval(nCanTimer);nCanTimer=null;}
        fnRefreshCan=()=>{
            const v=(typeof fnLiveCanView==="function"&&fnLiveCanView())||objCANPlayback.View();
            renderCanOscilloscope(pageOverlays.get("TabSheet4"),typeof fnAttachMonitorSymbols==="function"?fnAttachMonitorSymbols("can",v):v,
                typeof fnLiveCanStatus==="function"?fnLiveCanStatus():null);
        };
        fnPauseCan=()=>{
            if(typeof fnLiveCanAction==="function")fnLiveCanAction("pause");
            objCANPlayback.Pause();stopCanTimer();fnRefreshCan();
        };
        fnCanClear=()=>{
            if(typeof fnLiveCanAction==="function"&&fnLiveCanAction("clear"))return;
            Form1.CANOsc();objCANPlayback.Clear();
            if (!objCANPlayback.bRunning) stopCanTimer();
            fnRefreshCan();
        };
        fnCanRewind=()=>{
            if(typeof fnLiveCanAction==="function"&&fnLiveCanAction("rewind"))return;
            stopCanTimer();objCANPlayback.Rewind();fnRefreshCan();
        };
        fnCanSelect=strID=>{
            if(typeof fnLiveCanAction==="function"&&fnLiveCanAction("id",strID))return;
            if (strID!==objCANPlayback.strID) {
                stopCanTimer();objCANPlayback.SelectID(strID);fnRefreshCan();
            }
        };
        fnCanChannel=(n,b)=>{if(typeof fnLiveCanAction==="function"&&fnLiveCanAction("channel",[n,b]))return;objCANPlayback.SetChannel(n,b);fnRefreshCan();};
        EventRegistry.register("Form1","Button28Click",()=>{
            if(typeof fnLiveCanAction==="function"&&fnLiveCanAction("toggle"))return;
            Form1.CANOsc_Read();stopCanTimer();fnRefreshCan();
            if (objCANPlayback.bRunning) nCanTimer=setInterval(()=>{
                if (Form1.CANOsc()) fnRefreshCan();
                if (!objCANPlayback.bRunning) stopCanTimer();
            },20);
        });
        EventRegistry.register("Form1","Button27Click",()=>{
            if(typeof fnLiveCanAction==="function"&&fnLiveCanAction("mode"))return;
            stopCanTimer();objCANPlayback.SetMode(!objCANPlayback.bDecoded);fnRefreshCan();
        });
        EventRegistry.register("Form1","Button29Click",()=>{
            if(typeof fnLiveCanAction==="function"&&fnLiveCanAction("save"))return;
            if (objCanFile) downloadBinary(objCanFile.strFileName,objCanFile.bufData);
        });
        function resetCanRecording() {
            stopCanTimer();
            if(typeof fnLiveCanAction==="function")fnLiveCanAction("source","file");objCanFile=null;objCANPlayback.Reset();fnRefreshCan();
            if(typeof fnRefreshRecordMapUI==="function")fnRefreshRecordMapUI();
            $("canSummary").textContent="";
        }
        $("osc").onchange=()=>{
            ++nCanGeneration;resetCanRecording();$("can").value="";
            $("canState").textContent="Выберите файл заново после изменения формата CAN";
        };
        $("can").onchange=async()=>{
            const nGeneration=++nCanGeneration;
            resetCanRecording();
            try {
                const objFile=$("can").files[0];
                if (!objFile) {$("canState").textContent="Выберите запись CAN";return;}
                const NumberOsc=Number($("osc").value);
                $("canState").textContent="Загрузка…";
                const bufData=new Uint8Array(await objFile.arrayBuffer());
                if (nGeneration!==nCanGeneration) return;
                objCANPlayback.Load(bufData,NumberOsc);
                objCanFile={strFileName:objFile.name,bufData,NumberOsc,nFrames:objCANPlayback.arrFrames.length};
                if(typeof fnRefreshRecordMapUI==="function")fnRefreshRecordMapUI();
                $("canSummary").textContent=[...objCANPlayback.mapGroups].map(([k,v])=>k+": "+v.length+" кадров").join("\n");
                $("canState").textContent="CAN: "+objCANPlayback.arrFrames.length+" кадров · ID: "+objCANPlayback.arrIDs.length;
                fnRefreshCan();status("Запись CAN обработана локально");
            } catch (objError) {
                if (nGeneration!==nCanGeneration) return;
                resetCanRecording();
                $("canState").textContent="Ошибка загрузки: "+objError.message;
                status(objError.message);
            }
        };

        for (const id of ["ini"])
            $(id).onchange = async () => {
                try {
                    const f = $(id).files[0];
                    if (!f)
                        return;
                    const b = new Uint8Array(await f.arrayBuffer());
                    if ($(id).disabled || $(id).files[0]!==f) return;
                    let result;
                    if (id === "ini") {
                        const ini = decodeIni(b);
                        const objSettings = LoadABSIniFile(ini);
                        const objOscSettings = LoadOscIniSettings(ini);
                        objIni = ini;
                        fnRefreshSKUReview();
                        applyPolygonIniSettings(objSettings);
                        applyOscIniSettings(objOscSettings);
                        const nPreferred = findCarProfile(arrCarProfiles, objSettings.FileCarName);
                        if (nPreferred >= 0) selectCarProfile(nPreferred);
                        objPath = new TFormPath(objIni);
                        if (objErrorForm.objData.bOfflineSnapshot) {
                            objErrorForm.objData.DiagIni = objIni;
                            refreshMainDiagnostic();
                            if (strCurrent === "FormError") lifecycle("OnShow");
                        }
                        if (strCurrent === "FormPath") lifecycle("OnShow");
                        result = [...ini.sections.keys()].join("\n");
                    }
                    $("output").textContent = result;
                    status("Файл обработан локально");
                }
                catch (e) {
                    status(e.message);
                }
            };
        // USB/COM bench session. Manual reader shares the port with the live session;
        // no hardware write commands.
        let nUSBViewGeneration=0,bUSBReadBusy=false;
        const bSerialAvailable=Boolean(globalThis.isSecureContext&&globalThis.navigator?.serial?.requestPort);
        const usbState=s=>{
            const closed=s.strState==="closed"&&!s.bBusy&&!s.bOpening&&!s.bClosing;
            const connected=s.Com_Connected_F&&s.strState==="connected";
            $("usbOpen").disabled=!bSerialAvailable||!closed||bUSBReadBusy;
            $("usbInit").disabled=s.strState!=="open"||s.bBusy||s.bOpening||s.bClosing||bUSBReadBusy;
            $("usbClose").disabled=closed||s.bClosing;
            $("usbBaud").disabled=!closed;$("usbIni").disabled=!closed;
            $("usbCode").disabled=connected||s.bBusy||s.bOpening||s.bClosing;
            $("usbLegacy").disabled=connected||s.bBusy||s.bOpening||s.bClosing;
            $("usbErrors").disabled=!connected||s.bBusy||bUSBReadBusy;
            $("usbRead").disabled=!connected||s.bBusy||bUSBReadBusy;
            $("usbAddress").disabled=!connected||bUSBReadBusy;
            $("usbMemKind").disabled=!connected||bUSBReadBusy;
            const names={closed:"Порт закрыт",opening:"Выбор / открытие COM…",open:"COM открыт; ECU не инициализирован",connected:"Диагностическая связь (только чтение)",closing:"Закрытие COM…",error:"Ошибка порта"};
            $("usbStatus").textContent=!bSerialAvailable?"Web Serial API недоступен — используйте поддерживаемый Chrome/Edge и проверьте разрешения":
                (names[s.strState]||s.strState)+(s.bBusy?" · "+(s.strInitPhase||"обмен…"):"")+(s.strError?" · "+s.strError:"");
            const i=s.objIdent;
            $("usbIdent").textContent=i?
                "KeyByte1: "+i.KeyByte1+" · KeyByte2: "+i.KeyByte2+" · KeyByte3: "+i.KeyByte3+
                "\nTip_Block: "+i.Tip_Block+(i.bFallbackProfile?" (явно подтверждённый fallback Delphi)":""):"";
            if(!connected&&s.strState!=="open")$("usbResult").textContent="";
            if(typeof fnLiveUSBState==="function")fnLiveUSBState(s);
        };
        const usbClear=()=>{++nUSBViewGeneration;$("usbResult").textContent="";};
        $("usbIni").onclick=()=>{
            const bBaud=objIni.ReadString("Serial","Baudrate",null)!==null,
                bCode=objIni.ReadString("Init","codinit",null)!==null;
            const baud=bBaud?objIni.ReadInteger("Serial","Baudrate",NaN):Number($("usbBaud").value),
                code=bCode?objIni.ReadInteger("Init","codinit",NaN):Number($("usbCode").value);
            if(!arrComBaudrates.includes(baud)||!comByte(code)||(!bCode&&!/^\d{1,3}$/.test($("usbCode").value.trim()))){
                $("usbStatus").textContent="INI: неверная скорость или codinit";return;
            }
            $("usbBaud").value=String(baud);$("usbCode").value=String(code);
            $("usbStatus").textContent="INI: "+baud+" бод, codinit="+code+
                (!bBaud||!bCode?" (отсутствующие параметры сохранены из панели)":"");
        };
        $("usbOpen").onclick=async()=>{
            usbClear();
            try{
                if(!bSerialAvailable)return;
                const nBaudrate=Number($("usbBaud").value);
                if(!Com_Baudrate(nBaudrate))throw new Error("Неверная скорость или порт уже открыт");
                await Com_Init({nBaudrate,fnState:usbState});
                usbState(ViewUSBComLink());
            }catch(err){usbState(ViewUSBComLink());$("usbStatus").textContent="Ошибка: "+err.message;}
        };
        $("usbInit").onclick=async()=>{
            usbClear();
            const s=$("usbCode").value.trim(),code=Number(s);
            if(!/^\d{1,3}$/.test(s)||!comByte(code)){$("usbStatus").textContent="codinit: целое 0–255";return;}
            await Com_InitBlock(code,objIni,$("usbLegacy").checked);
            usbState(ViewUSBComLink());
        };
        $("usbClose").onclick=async()=>{usbClear();await Com_Close();usbState(ViewUSBComLink());};
        const usbRead=async fn=>{
            if(bUSBReadBusy||!ViewUSBComLink().Com_Connected_F)return;
            const now=++nUSBViewGeneration;
            bUSBReadBusy=true;$("usbResult").textContent="";usbState(ViewUSBComLink());
            try{
                const text=await fn();
                if(now===nUSBViewGeneration&&ViewUSBComLink().Com_Connected_F)$("usbResult").textContent=text;
            }catch(err){
                if(now===nUSBViewGeneration&&ViewUSBComLink().Com_Connected_F)$("usbResult").textContent="Ошибка: "+err.message;
            }finally{bUSBReadBusy=false;usbState(ViewUSBComLink());}
        };
        const usbHex=a=>Array.from(a,b=>ByteToHexStr(b)).join(" ");
        $("usbErrors").onclick=()=>usbRead(async()=>{
            const objISO=new TFormISO(Com_Link_Command);
            const b=new Uint8Array(257),a=new Uint8Array(257),extra=new Uint8Array(257);
            if(!await objISO.executeTransport(0x6D,b,a))throw new Error("ReadAllError: обмен не завершён");
            objISO.ReadAllError(a);
            if(!ViewUSBComLink().Com_Connected_F||!await objISO.executeTransport(0x75,b,extra))throw new Error("ReadAddError: обмен не завершён");
            objISO.ReadAddError(extra,ViewUSBComLink().objIdent.Tip_Block);
            return "ReadAllError (26): "+usbHex(a.slice(1,27))+"\nReadAddError (16): "+usbHex(extra.slice(1,17))+
                "\n\n"+Array.from(objISO.Active_Errors_Array,(n,i)=>arrErrorNames[i]+": "+n).join("\n");
        });
        $("usbRead").onclick=()=>usbRead(async()=>{
            const n=dumpAddress($("usbAddress").value);
            if(n>65528)throw new RangeError("Последний адрес блока из 8 байт: FFF8");
            const objISO=new TFormISO(Com_Link_Command);
            const a=$("usbMemKind").value==="ram"?await objISO.readRAMBlock(n):await objISO.ReadATEPROM(n);
            return n.toString(16).toUpperCase().padStart(4,"0")+": "+usbHex(a)+"\nDEC: "+Array.from(a).join(" ");
        });
        // Do not keep a running physical session in a background/closed tab.
        document.addEventListener("visibilitychange",()=>{if(document.hidden&&["open","connected"].includes(ViewUSBComLink().strState)){
            usbClear();void Com_Close();
        }});
        globalThis.addEventListener?.("pagehide",()=>{void Com_Close();});
        usbState(ViewUSBComLink());


        // Live USB/COM session — original ChoicePort, BtnStart, BtnStop.
        let bChoiceConfirmed=false,objLastPresentedLive=null,objLiveConfigRAM=null,fnRestoreLiveConfig=null;
        const objLive=new TLiveDiagnostic({
            View:ViewUSBComLink,Baudrate:Com_Baudrate,
            Open:nBaudrate=>Com_Init({nBaudrate,fnState:usbState}),
            Init:Com_InitBlock,Command:Com_Link_Command,Close:Com_Close
        },s=>{
            if(s.strState==="stopping"||(!s.objCapture&&objLastPresentedLive)) clearLiveView(s.strState==="stopping"||!s.bFullBusy);
            fnRefreshLiveUI();
            usbState(ViewUSBComLink());
        },objCapture=>{
            const d=loadDiagnosticSnapshot(objCapture,objIni);
            // Presentation-only: JSON exports and offline replay stay unchanged.
            d.bLiveSensorSweep=Boolean(objCapture.SensorHistory);
            d.Tag=Number($("errorTag").value);
            // RAMConfig is shared by subsequent measurement snapshots.
            // Apply a new base once; do not overwrite the form on every sample.
            if(d.bCapturedFull&&objCapture.RAMConfig!==objLiveConfigRAM){
                restoreLiveConfig();
                fnRestoreLiveConfig=synchronizeConfiguration(d,true);
                objLiveConfigRAM=objCapture.RAMConfig;
            }else if(!d.bCapturedFull)restoreLiveConfig();
            objLastPresentedLive=objCapture;objLiveCaptureForReview=objCapture;
            objErrorForm.objData=d;
            $("errorTag").disabled=false;
            $("configStatus").textContent=d.bCapturedFull?
                "USB/COM: конфигурация применена к вкладкам ("+Object.keys(d.objFormConfig).length+" компонентов); EEPROM "+d.DumpEPROM.length+", RAM "+snapshotConfigWire(objCapture).length+". Исходные локальные параметры восстановятся при остановке.":
                "USB/COM: только активные ошибки. Конфигурация и история не считаны.";
            fnRefreshSKUReview();
            refreshMainDiagnostic();
            if(strCurrent==="FormError")lifecycle("OnShow");
        });
        let bShowLiveOsc=false,strLastLiveOscView="";
        const oscViewState=()=>objLive.strMonitorMode==="can"?"idle":objLive.strOscState;
        function selectLiveOsc(bLive){
            if(!bLive&&oscViewState()==="running")objLive.PauseOscRead();
            if(bLive&&typeof objOscPlayback!=="undefined"){
                objOscPlayback.Pause();stopOscTimer();
            }
            bShowLiveOsc=bLive;strLastLiveOscView="";
            if(typeof fnRefreshOsc==="function")fnRefreshOsc();
            fnRefreshLiveUI();
        }
        function refreshOscMonitorToolbar(s=objLive.ViewState(),strOverride=""){
            const el=pageOverlays.get("OscPage");
            const elSource=el?.querySelector("[data-osc-live-source]");
            if(!elSource?.options?.[1])return;
            const elMap=el.querySelector("[data-osc-live-map]"),elRefresh=el.querySelector("[data-osc-live-refresh]"),
                elStatus=el.querySelector("[data-osc-live-status]");
            elSource.options[1].disabled=!s.nOscChannels&&!s.nOscRecordedChannels;
            elSource.value=bShowLiveOsc?"com":"file";
            if(!elMap||!elRefresh||!elStatus)return;
            elMap.value=s.strOscMonitorSource;
            elMap.disabled=!bShowLiveOsc||s.strOscState!=="idle";
            elRefresh.disabled=elMap.disabled||s.strOscMonitorSource!=="ini";
            const strMap=s.strOscMonitorSource==="current"?"Пассивный опрос: без 62":
                (s.strOscState==="idle"?(s.bOscAddressConfigured?"Карта подтверждена (22) · ":"")+"Button10: 62 → 22 → 63 14":
                    s.bOscAddressConfigured?"Карта подтверждена (22)":"Ожидание подтверждения 22");
            elStatus.textContent=strOverride||(!bShowLiveOsc?"Воспроизведение файла":
                [strMap,s.strMonitorMode==="can"&&s.strOscState!=="idle"?"Остановите CAN и дождитесь завершения кадра":s.strOscMonitorRestriction].filter(Boolean).join(" · "));
            elStatus.title=s.arrOscMonitorPlan?.map(n=>n.toString(16).toUpperCase().padStart(4,"0")).join(" ")||"";
        }
        if(typeof fnLiveOscView!=="undefined")fnLiveOscView=()=>bShowLiveOsc?
            ({...objLive.objOscRecording.View(objOscPlayback.arrSelected,objOscPlayback.arrColors,oscViewState(),objLive.CanStartOscRead()),
                bConfiguring:oscViewState()==="configuring",strMonitorHint:objLive.strMonitorMode==="can"&&objLive.strOscState!=="idle"?
                    "Остановите CAN и дождитесь завершения кадра":objLive.OscMonitorRestriction(),bReloadMap:!!objLive.arrOscMonitorPlan}):null;
        // Passports are attached only to the exact currently loaded local
        // file, never to the COM controller, the INI or a selected 62 plan.
        const objPassportUI={osc:{nRevision:0,objFile:null,strStatus:""},can:{nRevision:0,objFile:null,strStatus:""}};
        const fnPassportFile=strKind=>strKind==="osc"?
            (typeof objRoadFile==="undefined"?null:objRoadFile):(typeof objCanFile==="undefined"?null:objCanFile);
        const fnPassportPrefix=strKind=>strKind==="osc"?"monitorOscPassport":"monitorCANPassport";
        const fnMonitorRAMMap=()=>typeof objOscRAMMap==="undefined"?null:objOscRAMMap;
        if(typeof fnAttachMonitorSymbols!=="undefined")fnAttachMonitorSymbols=(strKind,v)=>{
            const arr=BuildMonitorRecordingDetails(strKind,v,v.bLive?objLive.ViewState():null,
                v.bLive?null:fnPassportFile(strKind),fnMonitorRAMMap());
            return arr.length?{...v,arrMonitorAddressDetails:arr}:v;
        };
        const fnRefreshSymbolViews=()=>{
            if(typeof pageOverlays==="undefined")return;
            if(pageOverlays.get("OscPage")?.open&&typeof fnRefreshOsc==="function")fnRefreshOsc();
            if(pageOverlays.get("RoadTestPage")?.open&&typeof fnRefreshRoadReview==="function")fnRefreshRoadReview();
            if(pageOverlays.get("TabSheet4")?.open&&typeof fnRefreshCan==="function")fnRefreshCan();
        };
        const fnPassportSync=(strKind,el=null)=>{
            const u=objPassportUI[strKind],f=fnPassportFile(strKind);
            if(u.objFile!==f){
                u.objFile=f;u.nRevision++;u.strStatus="";u.bLoading=false;
                const input=el?.querySelector("#"+fnPassportPrefix(strKind)+"Load");
                if(input)input.value="";
            }
            return u;
        };
        const fnRefreshMonitorMap=(s=objLive.ViewState())=>{
            const el=$("monitorMapReview");
            if(el?.open!==true||typeof el.querySelector!=="function"||typeof objOscIniSettings==="undefined")return;
            const objFiles={osc:fnPassportFile("osc"),can:fnPassportFile("can")};
            for(const strKind of ["osc","can"]){
                const u=fnPassportSync(strKind,el),f=objFiles[strKind],p=f?.objPassport,prefix=fnPassportPrefix(strKind);
                const q=s=>el.querySelector("#"+prefix+s);
                q("Save").disabled=s.strOscState!=="idle"||!(strKind==="osc"?s.nOscFrames:s.nCANFrames)||!!u.bSaving;
                q("Load").disabled=!f||!!u.bLoading;
                q("Clear").disabled=!p&&!u.bLoading;
                const csvPrefix=strKind==="osc"?"monitorOscCSV":"monitorCANCSV";
                el.querySelector("#"+csvPrefix+"COM").disabled=s.strOscState!=="idle"||
                    !(strKind==="osc"?s.nOscFrames:s.nCANFrames)||!!u.bCSV;
                el.querySelector("#"+csvPrefix+"File").disabled=!f||!!u.bLoading||!!u.bCSV;
                q("Status").textContent=(f?"BIN: "+f.strFileName+" · "+f.NumberOsc+" кан. · "+f.nFrames+" кадров":"Локальный BIN не загружен")+
                    (p?" · SHA-256 совпадает; "+(p.addressSource==="ack22"?"адреса из паспорта (не ACK текущего ЭБУ)":"адреса неизвестны"):
                        " · паспорт не привязан")+(u.strStatus?" · "+u.strStatus:"");
            }
            const objMap=fnMonitorRAMMap(),strState=typeof strOscRAMState==="undefined"?"Выберите локальную карту RAM":strOscRAMState;
            el.querySelector("#monitorRAMStatus").textContent=strState;
            el.querySelector("#monitorRAMClear").disabled=!objMap&&!(typeof bOscRAMLoading!=="undefined"&&bOscRAMLoading)&&
                strState==="Выберите локальную карту RAM";
            renderMonitorChannelMap(el,BuildMonitorChannelMap(s,objOscIniSettings),objFiles,objMap);
        };
        if(typeof fnRefreshRecordMapUI!=="undefined")fnRefreshRecordMapUI=()=>{fnRefreshMonitorMap();fnRefreshSymbolViews();};
        if(typeof fnNotifyMonitorRAMMap!=="undefined")fnNotifyMonitorRAMMap=()=>{fnRefreshMonitorMap();fnRefreshSymbolViews();};
        const elMonitorRAM=$("monitorRAMFile"),elMonitorRAMClear=$("monitorRAMClear");
        if(elMonitorRAM)elMonitorRAM.onchange=()=>{
            const f=elMonitorRAM.files[0];
            if(f&&typeof fnLoadOscRAMFile==="function")return fnLoadOscRAMFile(f);
        };
        if(elMonitorRAMClear)elMonitorRAMClear.onclick=()=>{
            if(typeof fnLoadOscRAMFile==="function")return fnLoadOscRAMFile(null);
        };
        for(const strKind of ["osc","can"]){
            const prefix=fnPassportPrefix(strKind),elSave=$(prefix+"Save"),elLoad=$(prefix+"Load"),elClear=$(prefix+"Clear");
            if(elSave)elSave.onclick=async()=>{
                const u=fnPassportSync(strKind);
                if(u.bSaving)return;
                const r=strKind==="osc"?objLive.ExportOscRecording():objLive.ExportCANRecording();
                if(!r)return;
                const s=objLive.ViewState();
                u.bSaving=true;u.strStatus="Вычисление SHA-256…";fnRefreshMonitorMap(s);
                try{
                    const p=await BuildRecordMapPassport(strKind,r,s);
                    downloadBinary(r.strFileName.replace(/\.bin$/i,".map.json"),new TextEncoder().encode(JSON.stringify(p,null,2)+"\n"));
                    u.strStatus="Паспорт сохранён для "+p.frameCount+" кадров; используйте BIN той же паузы";
                }catch(e){u.strStatus="Ошибка сохранения: "+e.message;}
                finally{u.bSaving=false;fnRefreshMonitorMap();}
            };
            if(elLoad)elLoad.onchange=async()=>{
                const file=elLoad.files[0],u=fnPassportSync(strKind),f=u.objFile;
                if(!file||!f)return;
                const rev=++u.nRevision;
                const current=()=>u.nRevision===rev&&fnPassportFile(strKind)===f;
                delete f.objPassport;u.bLoading=true;u.strStatus="Проверка SHA-256…";fnRefreshMonitorMap();fnRefreshSymbolViews();
                try{
                    if(file.size>nRecordMapMaxJSON)throw Error("Паспорт: слишком большой JSON");
                    const p=ParseRecordMapPassport(await file.text());
                    if(!current())return;
                    const matched=await MatchRecordMapPassport(p,strKind,f);
                    if(current()){
                        f.objPassport=matched;
                        u.strStatus=matched.binName===f.strFileName?"Паспорт принят":"Имя BIN изменено; байты совпадают";
                    }
                }catch(e){if(current())u.strStatus="Паспорт отклонён: "+e.message;}
                finally{if(current()){u.bLoading=false;elLoad.value="";fnRefreshMonitorMap();fnRefreshSymbolViews();}}
            };
            if(elClear)elClear.onclick=()=>{
                const u=fnPassportSync(strKind);
                u.nRevision++;u.bLoading=false;u.strStatus="Паспорт удалён";
                if(u.objFile)delete u.objFile.objPassport;
                if(elLoad)elLoad.value="";
                fnRefreshMonitorMap();fnRefreshSymbolViews();
            };
            // Export the complete chosen recording, not the current sweep,
            // visible channels or CAN ID filter. No changes to either view.
            const csvPrefix=strKind==="osc"?"monitorOscCSV":"monitorCANCSV";
            for(const strSource of ["COM","FILE"]){
                const button=$(csvPrefix+(strSource==="COM"?"COM":"File"));
                if(!button)continue;
                button.onclick=async()=>{
                    const u=fnPassportSync(strKind);
                    if(u.bCSV)return;
                    const s=objLive.ViewState(),f=u.objFile,rev=u.nRevision;
                    let bin;
                    if(strSource==="COM"){
                        if(s.strOscState!=="idle")return;
                        const r=strKind==="osc"?objLive.ExportOscRecording():objLive.ExportCANRecording();
                        if(!r)return;
                        bin={...r,NumberOsc:strKind==="osc"?s.nOscRecordedChannels:20,
                            nFrames:strKind==="osc"?s.nOscFrames:s.nCANFrames};
                    }else{
                        if(!f||u.bLoading)return;
                        bin=f;
                    }
                    const current=()=>strSource==="COM"||fnPassportFile(strKind)===f&&u.nRevision===rev;
                    u.bCSV=true;u.strStatus="Подготовка CSV…";fnRefreshMonitorMap(s);
                    try{
                        const r=await ExportMonitorRecordingCSV(strKind,strSource,bin,s);
                        if(!current())return;
                        downloadBinary(MonitorCSVFileName(bin.strFileName,strKind,strSource),
                            new Blob(r.arrChunks,{type:"text/csv;charset=utf-8"}));
                        u.strStatus="CSV сохранён: "+r.nFrames+" кадров ("+(strSource==="COM"?"COM":"BIN")+")";
                    }catch(e){if(current())u.strStatus="Ошибка CSV: "+e.message;}
                    finally{u.bCSV=false;fnRefreshMonitorMap();}
                };
            }
        }
        const fnOpenMonitorMap=()=>{
            const el=$("monitorMapReview");
            if(!el||typeof el.showModal!=="function")return false;
            if(!el.open)el.showModal();
            fnRefreshMonitorMap();return true;
        };
        if($("liveMonitorMapOpen"))$("liveMonitorMapOpen").onclick=fnOpenMonitorMap;
        if($("monitorMapClose"))$("monitorMapClose").onclick=()=>$("monitorMapReview").close();
        if(typeof fnLiveOscAction!=="undefined")fnLiveOscAction=(str,v)=>{
            if(str==="mapReview")return fnOpenMonitorMap();
            if(str==="applyStatus")return {strReason:objLive.OscMapApplyRestriction(v)};
            if(str==="apply"){
                if(!objLive.ApplyOscMonitorAddresses(v))return false;
                selectLiveOsc(true);return true;
            }
            if(str==="refresh"){refreshOscMonitorToolbar();return true;}
            if(str==="source"){
                const s=objLive.ViewState();
                if(v==="com"&&!s.nOscChannels&&!s.nOscRecordedChannels){refreshOscMonitorToolbar();return false;}
                selectLiveOsc(v==="com");return true;
            }
            if(str==="map"){
                if(!bShowLiveOsc)return false;
                return selectOscMonitorPlan(v);
            }
            if(!bShowLiveOsc)return false;
            if(str==="offline"){selectLiveOsc(false);return true;}
            if(str==="pause")objLive.PauseOscRead();
            if(str==="clear")objLive.ClearOscSweep();
            if(str==="toggle"){
                if(oscViewState()==="running")objLive.PauseOscRead();
                else if(oscViewState()==="idle")objLive.StartOscRead(true);
            }
            return true;
        };
        // Explicit CAN source: another recording, never another COM loop.
        if(typeof fnLiveCanView!=="undefined"){
            const objCANView=new TCANMonitorView();
            let bShowCAN=false,strLastCANView="";
            const canState=()=>objLive.strMonitorMode==="can"?objLive.strOscState:"idle";
            fnLiveCanStatus=()=>({
                bAvailable:!!objLive.objCANRecording.NumberOsc||canMonitorAvailable(objLive.objCapture),
                bMonitorBusy:objLive.strOscState!=="idle",bCanStart:objLive.CanStartCANRead(),
                bConfigured:objLive.CANMonitorConfigured?.()??objLive.nCANMonitorAddress!==null,
                bLimit:objLive.objCANRecording.arrFrames.length>=nOscLiveLimit
            });
            fnLiveCanView=()=>{
                objCANView.Update(objLive.objCANRecording,canState());
                if(!bShowCAN)return null;
                const s=fnLiveCanStatus();
                return objCANView.View(s.bCanStart,s.bAvailable,s.bConfigured,s.bLimit);
            };
            fnLiveCanAction=(strAction,v)=>{
                if(strAction==="source"){
                    if(v==="com"&&!fnLiveCanStatus().bAvailable){fnRefreshCan();return false;}
                    if(v==="file"&&bShowCAN)objLive.PauseCANRead();
                    if(v==="com"){objCANPlayback.Pause();stopCanTimer();}
                    bShowCAN=v==="com";fnRefreshCan();return true;
                }
                if(!bShowCAN)return false;
                if(strAction==="toggle"){
                    if(canState()==="running")objLive.PauseCANRead();
                    else if(canState()==="idle")objLive.StartCANRead();
                }else if(strAction==="pause")objLive.PauseCANRead();
                else if(strAction==="clear")objCANView.Clear();
                else if(strAction==="mode")objCANView.SetMode(!objCANView.bDecoded);
                else if(strAction==="id")objCANView.SelectID(v);
                else if(strAction==="channel")objCANView.SetChannel(...v);
                else if(strAction==="save"){
                    const r=objLive.ExportCANRecording();if(r)downloadBinary(r.strFileName,r.bufData);
                }
                fnRefreshCan();return true;
            };
            fnRefreshLiveCan=()=>{
                fnLiveCanView();
                const s=fnLiveCanStatus(),r=objLive.objCANRecording;
                const key=[canState(),s.bCanStart,s.bMonitorBusy,s.bAvailable,s.bConfigured,bShowCAN,bShowCAN?r.arrFrames.length:0].join("/");
                if(strLastCANView!==key){
                    strLastCANView=key;
                    if(pageOverlays.get("TabSheet4")?.open)fnRefreshCan();
                }
            };
        }
        // One transport and one capture for OscBox and RoadTestBox.
        if(typeof fnRoadLiveModel!=="undefined"){
            const objRoadCOM=new TRoadLiveReview();
            let bRoadCOM=false,strLastRoadView="";
            fnRoadLiveModel=()=>{
                objRoadCOM.Update(objLive.objOscRecording,objLive.strMonitorMode==="can"?"idle":objLive.strOscState);
                if(!bRoadCOM)return null;
                objRoadCOM.arrSelected=objRoadReview.arrSelected;
                objRoadCOM.arrColors=objRoadReview.arrColors;
                objRoadCOM.nTimeStep=objRoadReview.nTimeStep;
                return objRoadCOM;
            };
            function refreshRoadMonitorToolbar(strOverride=""){
                const el=pageOverlays.get("RoadTestPage"),elMap=el?.querySelector("[data-road-live-map]");
                if(!elMap)return;
                const s=objLive.ViewState?.(),elRefresh=el.querySelector("[data-road-live-refresh]"),
                    elStatus=el.querySelector("[data-road-live-status]");
                if(!s||!elRefresh||!elStatus)return;
                elMap.value=s.strOscMonitorSource;
                elMap.disabled=!bRoadCOM||s.strOscState!=="idle";
                elRefresh.disabled=elMap.disabled||s.strOscMonitorSource!=="ini";
                const strMap=s.strOscMonitorSource==="current"?"Пассивный опрос: без 62":
                    (s.strOscState==="idle"?(s.bOscAddressConfigured?"Карта подтверждена (22) · ":"")+"Button6: 62 → 22 → 63 14":
                        s.bOscAddressConfigured?"Карта подтверждена (22)":"Ожидание подтверждения 22");
                elStatus.textContent=strOverride||(!bRoadCOM?"Воспроизведение файла":
                    [strMap,fnRoadLiveStatus().strMonitorHint].filter(Boolean).join(" · "));
                elStatus.title=s.arrOscMonitorPlan?.map(n=>n.toString(16).toUpperCase().padStart(4,"0")).join(" ")||"";
            }
            fnRoadLiveStatus=()=>({
                bAvailable:!!(objLive.objOscRecording.NumberOsc||liveOscNumber(objLive.objCapture)),
                strOscState:objLive.strMonitorMode==="can"?"idle":objLive.strOscState,bCanStart:objLive.CanStartOscRead(),
                bLimit:objLive.objOscRecording.arrFrames.length>=nOscLiveLimit,
                bMonitorBusy:objLive.strOscState!=="idle",bReloadMap:!!objLive.arrOscMonitorPlan,
                strMonitorHint:objLive.strMonitorMode==="can"&&objLive.strOscState!=="idle"?
                    "Остановите CAN и дождитесь завершения кадра":objLive.OscMonitorRestriction?.()??""
            });
            fnRoadLiveAction=(strAction,strSource)=>{
                if(strAction==="refresh"){refreshRoadMonitorToolbar();return true;}
                if(strAction==="map"){
                    if(!bRoadCOM)return false;
                    const b=selectOscMonitorPlan(strSource);
                    refreshRoadMonitorToolbar(b?"":$("liveOscAddressStatus").textContent);
                    return b;
                }
                if(strAction==="source"){
                    if(strSource==="com"&&!fnRoadLiveStatus().bAvailable){
                        fnRefreshRoadReview();return false;
                    }
                    if(strSource==="file"&&bRoadCOM)objLive.PauseOscRead();
                    bRoadCOM=strSource==="com";
                    refreshRoadMonitorToolbar();fnRefreshRoadReview();return true;
                }
                if(strAction==="toggle"){
                    if(objLive.strMonitorMode!=="can"&&objLive.strOscState==="running"){
                        bRoadCOM=true;
                        objLive.PauseOscRead();
                    }else if(objLive.CanStartOscRead()){
                        bRoadCOM=true;
                        objLive.StartOscRead(true);
                    }
                    refreshRoadMonitorToolbar();fnRefreshRoadReview();return true;
                }
                if(!bRoadCOM)return false;
                if(strAction==="pause")objLive.PauseOscRead();
                if(strAction==="save"){
                    const r=objLive.ExportOscRecording();
                    if(r)downloadBinary(r.strFileName,r.bufData);
                }
                return true;
            };
            // Update on new frames and transitions even while the other source
            // is displayed, so stopping/clearing never leaves stale COM cursors.
            fnRefreshRoadLive=()=>{
                fnRoadLiveModel();refreshRoadMonitorToolbar();
                const s=fnRoadLiveStatus(),r=objLive.objOscRecording;
                const key=[s.strOscState,s.bCanStart,s.bAvailable,r.NumberOsc,r.arrFrames.length,bRoadCOM,s.strMonitorHint,s.bMonitorBusy,s.bReloadMap].join("/");
                if(key!==strLastRoadView){
                    strLastRoadView=key;
                    if(pageOverlays.get("RoadTestPage")?.open)fnRefreshRoadReview();
                }
            };
        }
        const liveOwned=()=>objLive.strState!=="idle";
        fnUpdateLivePage=()=>{
            let strPage=strCurrent==="FormError"?"FormError":strCurrent==="Form1"?strMainPage:"",strSub="";
            const el=pageOverlays.get(strPage);
            if(strPage==="TabSheet4")
                strSub=el?.querySelector('[data-component="PageControl3"]')?.dataset.activePage||"";
            if(strPage==="TabSheet8"&&el?.querySelector('[data-component="PageControl2"]')?.dataset.activePage==="TabSheet22")
                strSub=el.querySelector('[data-component="PageControl5"]')?.dataset.activePage||"";
            objLive.SetPagePollMode(diagnosticPagePollMode(strPage,strSub));
            fnRefreshLiveUI();
        };
        function restoreLiveConfig(){
            if(fnRestoreLiveConfig)fnRestoreLiveConfig();
            fnRestoreLiveConfig=null;objLiveConfigRAM=null;
        }
        function clearLiveView(bRestoreConfig=true){
            if(bRestoreConfig)restoreLiveConfig();
            objLastPresentedLive=null;objLiveCaptureForReview=null;
            ++nSnapshotGeneration;
            objRawSnapshot=null;
            stopDiagnosticCycle();
            objErrorForm.objData={};
            $("errorSnapshot").value="";
            $("clearErrorSnapshot").disabled=true;
            $("errorTag").disabled=true;
            $("configStatus").textContent="Данные связи сброшены. Локальные параметры формы сохранены.";
            fnRefreshSKUReview();
            refreshMainDiagnostic();
            if(strCurrent==="FormError")lifecycle("OnShow");
        }
        const elComponent=strName=>elCurrent?.querySelector(`[data-component="${strName}"]`);
        const choiceRadio=strName=>elComponent(strName)?.querySelector("input");
        fnChoicePortShow=()=>{
            for(const n of [1,2,3,4]){
                const a=choiceRadio("RB_A"+n),s=choiceRadio("RB_S"+n),p=choiceRadio("RB"+n);
                if(a){a.checked=n===2;a.disabled=n!==2;}
                if(s)s.checked=Number($("usbBaud").value)===arrComBaudrates[n-1];
                if(p){p.disabled=true;p.checked=false;}
            }
            const e=elComponent("Edit1");if(e){e.disabled=true;e.value="";e.title="Физический порт выбирается в системном диалоге браузера";}
            const ok=elComponent("Button1");if(ok)ok.disabled=liveOwned()||ViewUSBComLink().strState!=="closed";
        };
        function openChoicePort(){
            if(liveOwned()||ViewUSBComLink().strState!=="closed")return;
            $("forms").value="ChoicePort";show();
            status("ChoicePort: USB/COM; выберите скорость. Физический порт выбирается браузером при старте.");
        }
        EventRegistry.register("Form1","N3Click",openChoicePort);
        EventRegistry.register("ChoicePort","Button1Click",()=>{
            if(liveOwned()||ViewUSBComLink().strState!=="closed")return;
            const n=[1,2,3,4].find(n=>choiceRadio("RB_S"+n)?.checked);
            if(!choiceRadio("RB_A2")?.checked||!n){status("Выберите USB/COM и скорость");return;}
            if(!Com_Baudrate(arrComBaudrates[n-1])){status("COM: скорость не установлена");return;}
            $("usbBaud").value=String(arrComBaudrates[n-1]);bChoiceConfirmed=true;
            $("forms").value="Form1";show();
            status("ChoicePort: USB/COM, "+$("usbBaud").value+"; готово к старту на стенде.");
        });
        EventRegistry.register("ChoicePort","Button2Click",()=>{$("forms").value="Form1";show();});
        function BtnStartClick(){
            if(!bSerialAvailable||liveOwned()||bUSBReadBusy||ViewUSBComLink().strState!=="closed"||ViewUSBComLink().bBusy)return;
            if(!bChoiceConfirmed){openChoicePort();return;}
            const strCode=$("usbCode").value.trim(),code=Number(strCode),baud=Number($("usbBaud").value);
            if(!/^\d{1,3}$/.test(strCode)||!comByte(code)||!arrComBaudrates.includes(baud)){
                status("USB/COM: проверьте codinit (0–255) и скорость.");return;
            }
            clearLiveView();usbClear();
            fnUpdateLivePage();
            $("usbPanel").open=true;
            void objLive.Start(baud,code,objIni,$("usbLegacy").checked,!$("liveActiveOnly").checked);
        }
        function BtnStopClick(){if(liveOwned())void objLive.Stop();}
        EventRegistry.register("Form1","BtnStartClick",BtnStartClick);
        EventRegistry.register("Form1","BtnStopClick",BtnStopClick);
        $("liveChoice").onclick=openChoicePort;
        $("liveStart").onclick=BtnStartClick;
        $("liveStop").onclick=BtnStopClick;
        $("liveErrors").onclick=()=>{if(objLive.objCapture){$("forms").value="FormError";show();}};
        $("liveFull").onclick=()=>{if(objLive.ReadFull())status("Чтение полного снимка…");};
        $("liveFullIdentity").onclick=()=>{if(objLive.ReadFull(true))status("Чтение полного снимка и данных ЭБУ…");};
        $("liveComplete").onclick=()=>{if(objLive.ReadComplete())status("Чтение расширенного диагностического снимка…");};
        $("liveMeasurements").onclick=()=>{if(objLive.ReadMeasurements())status("Чтение AGS/EBS и ламп…");};
        $("liveCAN").onclick=()=>{if(objLive.ReadCAN())status("Чтение CAN / TCO / Body Controller…");};
        $("liveSensors").onclick=()=>{if(objLive.ReadSensors())status("Чтение датчиков колёс…");};
        $("liveSensorPeriod").onchange=()=>{objLive.SetSensorPeriod(Number($("liveSensorPeriod").value));fnRefreshLiveUI();};
        $("liveSensorStart").onclick=()=>{if(objLive.StartSensorOsc())status("Опрос датчиков колёс…");};
        $("liveSensorPause").onclick=()=>{if(objLive.PauseSensorOsc())status("Пауза после завершения текущего отсчёта…");};
        $("liveSensorClear").onclick=()=>{if(objLive.ClearSensorOsc())status("История датчиков очищена");};
        // Local map choice is explicit; selecting it never sends 62.
        function selectOscMonitorPlan(strSource){
            try{
                const arr=strSource==="ini"?OscIniMonitorAddresses(objOscIniSettings):null;
                if(!objLive.SetOscMonitorPlan(strSource,arr))throw new Error("Карта: сначала остановите опрос");
                status("Карта монитора подготовлена локально; 62 только при запуске");
                return true;
            }catch(err){
                $("liveOscMonitorSource").value=objLive.strOscMonitorSource;
                $("liveOscAddressStatus").textContent=err.message;
                if(typeof refreshOscMonitorToolbar==="function")refreshOscMonitorToolbar(objLive.ViewState(),err.message);
                status(err.message);return false;
            }
        }
        $("liveOscMonitorSource").onchange=()=>selectOscMonitorPlan($("liveOscMonitorSource").value);
        $("liveOscMonitorRefresh").onclick=()=>selectOscMonitorPlan("ini");
        $("liveOscStart").onclick=()=>{
            if(objLive.StartOscRead()){selectLiveOsc(true);status("OscRead: откройте вкладку Осциллограф");}
        };
        $("liveOscPause").onclick=()=>{if(objLive.PauseOscRead())status("OscRead: пауза после полного кадра");};
        $("liveOscSave").onclick=()=>{
            const r=objLive.ExportOscRecording();if(r)downloadBinary(r.strFileName,r.bufData);
        };
        $("liveOscClear").onclick=()=>{if(objLive.ClearOscRecording())status("Запись OscRead очищена");};
        $("liveOscShow").onclick=()=>selectLiveOsc(true);
        $("liveOscOffline").onclick=()=>selectLiveOsc(false);
        $("liveCANMonitorClear").onclick=()=>{if(objLive.ClearCANRecording())status("Запись CAN очищена");};
        $("liveCANRestore").onclick=()=>{if(objLive.AcknowledgeMonitorRestore())status("Подтверждено восстановление обычного монитора вне программы");};
        $("livePcb").onclick=()=>{if(objLive.Read_PcbTest())status("Чтение сохранённых значений платы…");};
        $("liveMDT").onclick=()=>{if(objLive.Read_MDT_Var())status("Чтение сохранённых данных MDT…");};
        $("liveCANRaw").onclick=()=>{if(objLive.CANRead())status("Чтение исходных буферов CAN/ADC/Test…");};
        $("liveFirmware").onclick=()=>{if(objLive.ReadFPROT())status("Чтение сохранённых CRC/PA…");};
        $("liveLamps").onclick=()=>{if(objLive.ReadLamps())status("Чтение ламп и флагов СКУ…");};
        $("liveVDC").onclick=()=>{if(objLive.ReadVDC())status("Чтение VDC / EBL / UTIL…");};
        $("liveResume").onclick=()=>{if(objLive.ResumeActive())status("Возобновлён цикл активных ошибок");};
        fnPagePollToggle=()=>{
            if(objLive.strPagePollState==="running"){
                if(objLive.PausePagePoll())status("Пауза после текущего чтения вкладки…");
            }else if(objLive.strPagePollState==="idle"){
                fnUpdateLivePage();
                if(objLive.StartPagePoll())status("Включён циклический опрос активной вкладки");
            }
        };
        $("livePageStart").onclick=()=>{if(objLive.strPagePollState==="idle")fnPagePollToggle();};
        $("livePagePause").onclick=()=>{if(objLive.strPagePollState==="running")fnPagePollToggle();};
        $("liveSave").onclick=()=>{
            if(!objLive.objCapture||objLive.strState!=="connected"||objLive.bFullBusy||objLive.strSensorState!=="idle"||objLive.strPagePollState!=="idle"||objLive.strOscState!=="idle")return;
            downloadBinary("diagnostic-usb-"+latestDiagnosticCaptureAt(objLive.objCapture).replace(/[:.]/g,"-")+".json",
                new TextEncoder().encode(JSON.stringify(objLive.objCapture,null,2)+"\n"));
        };
        fnRefreshLiveUI=()=>{
            const s=objLive.ViewState(),l=ViewUSBComLink(),bOwn=liveOwned();
            fnRefreshMonitorMap(s);
            const bReady=bSerialAvailable&&!bOwn&&!bUSBReadBusy&&l.strState==="closed"&&!l.bBusy&&!l.bOpening&&!l.bClosing;
            $("liveChoice").disabled=bOwn||l.strState!=="closed";
            $("liveStart").disabled=!bReady;
            $("liveActiveOnly").disabled=bOwn||l.strState!=="closed";
            $("liveStop").disabled=!bOwn||s.strState==="stopping";
            const bSensorCycle=s.strSensorState!=="idle",bPageCycle=s.strPagePollState!=="idle",bKeepAlive=s.bKeepAliveBusy,bOscCycle=s.strOscState!=="idle";
            const bOscStart=objLive.CanStartOscRead();
            $("liveOscStart").disabled=!bOscStart;
            $("liveOscStart").title=s.strOscMonitorRestriction||"Начать / продолжить OscBox";
            $("liveOscMonitorSource").disabled=bOscCycle;
            $("liveOscMonitorSource").value=s.strOscMonitorSource;
            $("liveOscMonitorRefresh").disabled=bOscCycle||s.strOscMonitorSource!=="ini";
            const strMapSource={current:"Текущий монитор (без 62)",ini:"Карта INI",trace:"Карта COM4"}[s.strOscMonitorSource];
            $("liveOscAddressStatus").textContent=strMapSource+
                (s.arrOscMonitorPlan?" · 20 адресов: "+s.arrOscMonitorPlan.map(n=>n.toString(16).toUpperCase().padStart(4,"0")).join(" "):"")+
                (s.bOscAddressConfigured?" · обычная карта подтверждена 22":"")+
                (s.strOscMonitorRestriction?" · "+s.strOscMonitorRestriction:"");
            refreshOscMonitorToolbar(s);
            if(typeof fnRefreshOscRAMApply==="function")fnRefreshOscRAMApply();
            $("liveOscStart").textContent=s.nOscFrames?"Продолжить OscBox (COM)":"Начать OscBox (COM)";
            $("liveOscPause").disabled=oscViewState()!=="running";
            $("liveOscSave").disabled=bOscCycle||!s.nOscFrames;
            $("liveOscClear").disabled=bOscCycle||!s.nOscRecordedChannels;
            $("liveOscShow").disabled=bShowLiveOsc||!s.nOscChannels&&!s.nOscRecordedChannels;
            $("liveOscOffline").disabled=!bShowLiveOsc;
            $("liveOscStatus").textContent=(bShowLiveOsc?"OscBox: COM":"OscBox: файл")+
                (s.nOscRecordedChannels?" · "+s.nOscRecordedChannels+" кан. · "+s.nOscFrames+" кадров":"")+
                (oscViewState()==="configuring"?" · настройка 62, ожидание 22":oscViewState()==="pausing"?" · завершение кадра":oscViewState()==="running"?" · чтение":s.bOscLimit?" · предел записи, сохраните BIN и очистите":s.nOscFrames?" · запись на паузе":"")+
                (s.nOscDuration===null?"":" · пакет "+Math.round(s.nOscDuration)+" мс");
            if(bShowLiveOsc&&typeof fnRefreshOsc==="function"){
                const key=[oscViewState(),s.strState,s.nOscFrames,s.nOscRecordedChannels,s.nOscSweepStart,bOscStart,s.strOscMonitorRestriction,s.strOscMonitorSource,s.strMonitorMode,s.strOscState].join("/");
                if(strLastLiveOscView!==key){strLastLiveOscView=key;fnRefreshOsc();}
            }
            if(typeof fnRefreshRoadLive==="function")fnRefreshRoadLive();
            if(typeof fnRefreshLiveCan==="function")fnRefreshLiveCan();
            $("liveCANMonitorClear").disabled=bOscCycle||!objLive.objCANRecording.NumberOsc;
            $("liveCANRestore").disabled=s.strState!=="idle"||!s.bCANMonitorChanged;
            $("liveCANMonitorStatus").textContent="CAN-монитор: "+(s.bCANAddressConfigured?"настроен 62":"не настроен в этой сессии")+
                " · "+s.nCANFrames+" кадров"+(s.bCANMonitorChanged?" · для обычного OscBox/RoadTest выберите карту INI или COM4; 62 при запуске":" · Тесты → CAN → источник COM");
            $("livePageStart").disabled=s.strState!=="connected"||!s.bFullFrozen||s.bFullBusy||bSensorCycle||bPageCycle||bOscCycle||bKeepAlive||
                !isFullDiagnosticSnapshot(s.objCapture)||Boolean(objLive.T1?.objPending);
            $("livePagePause").disabled=s.strPagePollState!=="running";
            for(const el of pageOverlays.values()){
                const b=el.querySelector('[data-live-page-poll]');
                if(!b)continue;
                b.textContent=bPageCycle?(s.strPagePollState==="pausing"?"Пауза…":"Пауза опроса"):"Опрос вкладки";
                b.disabled=bPageCycle?$("livePagePause").disabled:$("livePageStart").disabled;
                b.title=bPageCycle?objPagePollNames[s.strPagePollMode]:"Пассивное чтение активной вкладки";
            }
            $("liveErrors").disabled=s.strState!=="connected"||!s.objCapture||s.bFullBusy||bSensorCycle||bOscCycle;
            $("liveSave").disabled=$("liveErrors").disabled||bPageCycle;
            $("liveErrors").textContent=isFullDiagnosticSnapshot(s.objCapture)?"Активные и пассивные ошибки (FormError)":"Активные ошибки (FormError)";
            $("liveFull").disabled=s.strState!=="connected"||s.bFullBusy||bSensorCycle||bPageCycle||bOscCycle||bKeepAlive||!supportsFullDiagnostic(s.objIdent?.Tip_Block);
            $("liveFull").title=s.objIdent?.Tip_Block===6?"Tip_Block 6: сначала проверка Adress_Ident (Tip_CPU=21) и указателей памяти":"Считать EEPROM и конфигурацию; активный цикл будет приостановлен после снимка";
            $("liveFullIdentity").disabled=$("liveFull").disabled;
            $("liveComplete").disabled=$("liveFull").disabled;
            $("liveComplete").title="Новый полный снимок и все поддерживаемые дополнительные разделы последовательно; только чтение, один отсчёт датчиков";
            $("liveFullIdentity").title="Полный снимок и дополнительные записи ЭБУ; для Tip_Block 6 — только после проверки указателей RAM";
            $("liveMeasurements").disabled=s.strState!=="connected"||!s.bFullFrozen||s.bFullBusy||bKeepAlive||!isFullDiagnosticSnapshot(s.objCapture);
            $("liveMeasurements").title="Однократное чтение показаний из текущего ЭБУ после полного снимка, без повторного чтения EEPROM";
            $("liveCAN").disabled=$("liveMeasurements").disabled;
            $("liveCAN").title="Считать сохранённые ЭБУ CAN-параметры, без передачи кадров CAN и повторного чтения EEPROM";
            $("liveSensors").disabled=$("liveMeasurements").disabled;
            $("liveSensors").title="Один снимок датчиков колёс из RAM ЭБУ; предыдущая история очищается";
            $("liveSensorStart").disabled=$("liveMeasurements").disabled;
            $("liveSensorStart").textContent=s.objCapture?.SensorHistory?"Продолжить опрос датчиков":"Начать опрос датчиков";
            $("liveSensorPause").disabled=s.strSensorState!=="running";
            $("liveSensorClear").disabled=$("liveMeasurements").disabled||!s.objCapture?.SensorRead;
            const bSensorTiming=bSensorCycle||(bPageCycle&&s.strPagePollMode==="sensors");
            $("liveSensorPeriod").value=String(s.nSensorPeriod);
            $("liveSensorPeriod").disabled=bSensorTiming||s.bFullBusy||["opening","initializing","stopping"].includes(s.strState);
            const t=s.objSensorTiming;
            const strSensorTiming=t.nFrames?
                "Пакет "+Math.round(t.nDuration)+" мс · "+(t.nHz===null?"частота —":t.nHz.toFixed(2)+" Гц · период "+Math.round(t.nActualPeriod)+" мс")+
                " · макс. "+Math.round(t.nMaxDuration)+" мс · превышения "+t.nOverruns+"/"+t.nFrames:
                "Целевой период "+s.nSensorPeriod+" мс · ожидание полного отсчёта";
            $("liveSensorTiming").hidden=!bSensorTiming&&!t.nFrames;
            $("liveSensorTiming").textContent=strSensorTiming;
            $("liveSensorStart").title="Циклическое чтение датчиков, целевой период "+s.nSensorPeriod+" мс; без аппаратного теста";
            $("liveSensorClear").title="Удалить только данные датчиков из текущего снимка";
            $("liveFirmware").disabled=$("liveMeasurements").disabled||!firmwareReadAvailable(s.objCapture);
            $("liveFirmware").title="ReadFPROT: только RAM CRC/PA, без чтения периферийных FPROT/MCGTRM, без программирования";
            $("liveCANRaw").disabled=$("liveMeasurements").disabled||!canRawReadAvailable(s.objCapture);
            $("liveCANRaw").title="CANRead: только Tip_Block=6 / CPU21 и корректные непересекающиеся RAM-указатели; без передачи CAN";
            $("liveMDT").disabled=$("liveMeasurements").disabled;
            $("liveMDT").title="Read_MDT_Var: только чтение сохранённых значений RAM, без запуска теста модуляторов";
            $("livePcb").disabled=$("liveMeasurements").disabled;
            $("livePcb").title="Read_PcbTest: только чтение сохранённых значений RAM, без запуска теста платы";
            $("liveLamps").disabled=$("liveMeasurements").disabled;
            $("liveLamps").title="Пассивное чтение AdrStop, AdrLamp и AdrDSC_Flags; без запуска тестов";
            $("liveVDC").disabled=$("liveMeasurements").disabled;
            $("liveVDC").title="Чтение параметров VDC, EBL, UTIL из RAM ЭБУ, без изменения настроек";
            $("liveResume").disabled=s.strState!=="connected"||!s.bFullFrozen||s.bFullBusy||bKeepAlive;
            $("liveProgress").hidden=!s.bFullBusy&&!bSensorCycle;
            $("liveProgress").max=s.nFullTotal||1;
            if(s.bFullBusy&&!s.nFullTotal)$("liveProgress").removeAttribute?.("value");else $("liveProgress").value=s.nFullDone;
            $("errorSnapshot").disabled=bOwn;
            $("ini").disabled=bOwn;
            const names={idle:"Диагностический цикл остановлен",opening:"Выбор / открытие COM…",initializing:"5-бодовая инициализация…",connected:"Связь: чтение активных ошибок",stopping:"Остановка и закрытие COM…"};
            const str=(bOscCycle?(s.strOscState==="pausing"?"Пауза после кадра":s.strMonitorMode==="can"?"CANOsc_Read: COM":"OscRead: COM")+" · "+(s.strMonitorMode==="can"?s.nCANFrames:s.nOscFrames)+" кадров":bPageCycle?(s.strPagePollState==="pausing"?"Пауза после текущего чтения":"Опрос вкладки")+": "+objPagePollNames[s.strPagePollMode]:bSensorCycle?(s.strSensorState==="pausing"?"Пауза после текущего отсчёта":"Опрос датчиков колёс")+": "+s.nFullDone+"/"+s.nFullTotal+" запросов · отсчёты "+(s.objCapture?.SensorRead?(s.objCapture.SensorHistory?.arrFrames.length??0)+1:0)+"/"+nSensorHistoryLimit:s.bFullBusy?(s.nFullTotal?(s.bStartupBusy?"Старт — "+(s.strFullPhase||"Конфигурация")+": ":s.bFullBundle?"Расширенный снимок — "+(s.strFullPhase||"Полный снимок")+": ":s.bFirmwareBusy?"CRC/PA: ":s.bCANRawBusy?"Буферы CAN/ADC/Test: ":s.bMDTBusy?"Данные MDT: ":s.bPcbBusy?"Данные платы: ":s.bLampBusy?"Лампы и флаги СКУ: ":s.bSensorBusy?"Датчики колёс: ":s.bVDCBusy?"VDC / EBL / UTIL: ":s.bCANBusy?"CAN / TCO / Body Controller: ":s.bMeasurementBusy?"AGS/EBS и лампы: ":s.bFullIdentity?"Снимок + данные ЭБУ: ":"Полный снимок: ")+s.nFullDone+"/"+s.nFullTotal+" запросов":"Проверка Adress_Ident: "+s.nFullDone+" запросов"):
                s.bFullFrozen?(s.bFullBundle?"Расширенный снимок готов; цикл на паузе":s.objCapture?.SensorHistory?"Опрос датчиков на паузе · отсчёты "+(s.objCapture.SensorHistory.arrFrames.length+1)+"/"+nSensorHistoryLimit:s.objCapture?.FirmwareRead?"CRC/PA и сохранённые снимки: цикл на паузе":s.objCapture?.CANRawRead?"Буферы CAN/ADC/Test и сохранённые снимки: цикл на паузе":s.objCapture?.MDTRead?"Данные MDT и сохранённые снимки: цикл на паузе":s.objCapture?.PcbRead?"Данные платы и сохранённые снимки: цикл на паузе":s.objCapture?.LampRead?"Лампы/флаги СКУ и сохранённые снимки: цикл на паузе":s.objCapture?.SensorRead?"Датчики колёс и сохранённые снимки: цикл на паузе":s.objCapture?.VDCRead?"VDC и дополнительные снимки: цикл на паузе":s.objCapture?.CANRead?(s.objCapture.MeasurementRead?"CAN и AGS/EBS: снимки; цикл на паузе":"CAN / TCO: снимок; цикл на паузе"):s.objCapture?.MeasurementRead?"AGS/EBS и лампы: снимок; цикл на паузе":s.objCapture?.IdentityRead?"Полный снимок + данные ЭБУ готов; цикл на паузе":"Полный снимок готов; цикл на паузе"):(names[s.strState]||s.strState))+(s.objIdent?" · Tip_Block "+s.objIdent.Tip_Block:"")+
                (s.objCapture?" · цикл "+s.nCycle+(bPageCycle?
                    (pagePollCaptureAt(s.objCapture,s.strPagePollMode)?" · последний отсчёт "+new Date(pagePollCaptureAt(s.objCapture,s.strPagePollMode)).toLocaleTimeString():""):
                    " · "+new Date(latestDiagnosticCaptureAt(s.objCapture)).toLocaleTimeString()):"")+
                (s.objCapture?.SensorHistory?.nDropped?" · вытеснено "+s.objCapture.SensorHistory.nDropped+" отсч.":"")+
                (bKeepAlive?" · поддержание связи (6D)…":s.strKeepAliveAt?" · связь "+new Date(s.strKeepAliveAt).toLocaleTimeString()+" ("+s.nKeepAliveCount+")":"")+
                (s.strError?" · "+s.strError:"");
            $("liveStatus").textContent=str;
            $("liveStartupNotice").textContent=[
                s.arrStartupSkipped?.length?"Не считаны разделы: "+s.arrStartupSkipped.join("; "):"",
                s.arrPagePollSkipped?.length?"Недоступно при опросе: "+s.arrPagePollSkipped.join("; "):""
            ].filter(Boolean).join(" · ");
            if((bPageCycle||bSensorCycle)&&!(strMainPage==="OscPage"&&bShowLiveOsc)){
                const el=pageOverlays.get(strMainPage),msg=el?.querySelector(".overlay-status");
                if(msg)msg.textContent=str+(bSensorTiming?" · "+strSensorTiming:"")+
                    (s.arrPagePollSkipped?.length?" · "+s.arrPagePollSkipped.join("; "):"");
            }
            if(strCurrent==="Form1"){
                for(const [name,disable] of [["BtnStart",!bReady],["BtnStop",!bOwn||s.strState==="stopping"]]){
                    const e=elComponent(name);if(e){e.disabled=disable;e.inert=disable;e.style.opacity=disable?".55":"1";}
                }
                const e=elComponent("MainStatBar");if(e){e.textContent=str;e.title=str;e.style.whiteSpace="nowrap";e.style.overflow="hidden";e.style.textOverflow="ellipsis";}
            }
            if(strCurrent==="ChoicePort"){const e=elComponent("Button1");if(e)e.disabled=bOwn||l.strState!=="closed";}
        };
        fnLiveUSBState=s=>{
            objLive.LinkState(s);
            if(liveOwned()){
                for(const id of ["usbOpen","usbInit","usbClose","usbBaud","usbIni","usbCode","usbLegacy","usbErrors","usbRead","usbAddress","usbMemKind"])
                    $(id).disabled=true;
            }
            fnRefreshLiveUI();
        };
        document.addEventListener("visibilitychange",()=>{if(document.hidden&&liveOwned())void objLive.Stop("Вкладка скрыта");});
        globalThis.addEventListener?.("pagehide",()=>{if(liveOwned())void objLive.Stop();});
        fnRefreshLiveUI();

        // Local SKU configuration review — independent, passive source.
        let objSKUFile=null,objSKUReport=null,objSKUWordReport=null,nSKUGeneration=0;
        let strSKUState="Выберите файл DumpMOT";
        const elSKU=$("skuReview");
        const skuFormat=v=>v===undefined?"—":typeof v==="boolean"?(v?"True":"False"):String(v);
        const skuRow=(elBody,arrCells,strClass="")=>{
            const row=elBody.insertRow();
            if(strClass)row.className=strClass;
            for(const v of arrCells)row.insertCell().textContent=skuFormat(v);
        };
        const skuRows=()=>{
            const elRows=$("skuRows");elRows.replaceChildren();
            if(!objSKUReport){$("skuCount").textContent="";return;}
            const q=$("skuFilter").value.trim().toLowerCase();
            const a=objSKUReport.arrRows.filter(r=>(r.strName+" "+r.strProp).toLowerCase().includes(q));
            for(const r of a)skuRow(elRows,[r.strName,r.strProp,r.bKnown?r.Stored:undefined,r.bOverride?r.Value:undefined],
                r.bOverride&&r.bDifferent?"sku-different":"");
            $("skuCount").textContent=a.length+" / "+objSKUReport.arrRows.length;
        };
        const skuRender=(objReport,strState)=>{
            objSKUReport=objReport;
            objSKUWordReport=null;
            $("skuWordExport").disabled=true;
            $("skuWordPreview").innerHTML="";
            if(!objReport)$("skuWordPanel").open=false;
            $("skuStatus").textContent=strState;
            $("skuDetails").hidden=!objReport;
            $("skuChecks").replaceChildren();
            $("skuSummary").textContent="";$("skuValidation").textContent="";
            skuRows();
            if(!objReport)return;
            const r=objReport,c=r.objChecksum,k=r.objConfigCheck,v=r.objValidation;
            $("skuSummary").textContent=
                "Tip_Block: "+r.Tip_Block+" · SpeedConst: "+r.SpeedConst+(r.bDefaultSpeedConst?" (по умолчанию Delphi, не подтверждено)":"")+
                "\nОбласть 0000–016C: "+r.nCovered+" / "+r.nRequired+" байт"+(r.nMissing?" · отсутствует "+r.nMissing+" байт":" · все смещения присутствуют")+
                "\nDumpMOT: "+r.nBytes+" байт · отображено компонентов: "+r.nComponents+" · явных отличий снимка: "+r.nOverrides+
                "\n"+dumpChecksumText(c)+" (область 0–127)"+
                "\nConfig_Fail: "+(k.Config_Fail===null?"нет данных":k.Config_Fail?"несоответствие":"совпадает");
            for(const q of v.arrChecks)skuRow($("skuChecks"),[q.strName,q.strLabel,q.strState==="missing"?undefined:q.strValue,q.nMin+"–"+q.nMax,
                q.strState==="missing"?"Нет данных":q.strState==="match"?"В диапазоне":"Ошибка"],"sku-"+q.strState);
            $("skuValidation").textContent="Проверено 6 исходных параметров: "+(6-v.nMissing-v.nInvalid)+" в диапазоне, "+v.nInvalid+" ошибок, "+v.nMissing+" без данных. Не полная проверка конфигурации.";
            if($("skuWordPanel").open)skuWordPrepare();
        };
        const skuWordPrepare=()=>{
            if(!objSKUReport)return null;
            if(!objSKUWordReport){
                objSKUWordReport=BuildSKUReport(objSKUReport,$("skuStatus").textContent);
                $("skuWordPreview").innerHTML=skuWordBody(objSKUWordReport);
                $("skuWordExport").disabled=false;
            }
            return objSKUWordReport;
        };
        $("skuWordPanel").ontoggle=()=>{if($("skuWordPanel").open)skuWordPrepare();};
        $("skuWordExport").onclick=()=>{
            if(!elSKU.open||!$("skuWordPanel").open)return;
            const r=skuWordPrepare();
            if(r)downloadBinary(skuWordFileName(r),new TextEncoder().encode(skuWordDocument(r)));
        };
        const skuNumber=(str,nMax,strName,bOptional=false)=>{
            const s=str.trim();
            if(!s&&bOptional)return 0;
            if(!/^\d+$/.test(s)||Number(s)>nMax)throw new RangeError(strName+": требуется целое 0–"+nMax);
            return Number(s);
        };
        const skuRefresh=()=>{
            const strSource=$("skuSource").value;
            const bSnapshot=strSource==="snapshot";
            $("skuFileControls").hidden=bSnapshot;
            if(bSnapshot) {
                const raw=objLiveCaptureForReview||objRawSnapshot,arrMOT=snapshotConfigLogical(raw);
                if(!arrMOT){skuRender(null,"Текущий снимок не содержит DumpMOT");return;}
                try {
                    skuRender(reviewSKU_CFG(arrMOT,raw.Tip_Block,objIni,snapshotSpeedConst(raw),isFullDiagnosticSnapshot(raw)?undefined:raw.objConfig),
                        objLiveCaptureForReview?"Снимок USB/COM — "+raw.capturedAt:"Текущий принятый диагностический снимок");
                } catch(err){skuRender(null,"Ошибка: "+err.message);}
            } else {
                if(!objSKUFile){skuRender(null,strSKUState);return;}
                try {
                    const tip=skuNumber($("skuTip").value,255,"Tip_Block");
                    const speed=skuNumber($("skuSpeed").value,0xffffff,"SpeedConst",true);
                    skuRender(reviewSKU_CFG(objSKUFile.dataArray,tip,objIni,speed),objSKUFile.strFileName);
                } catch(err){skuRender(null,objSKUFile.strFileName+" · "+err.message);}
            }
        };
        const skuReset=(bRefresh=true)=>{
            ++nSKUGeneration;objSKUFile=null;strSKUState="Выберите файл DumpMOT";
            $("skuFile").value="";$("skuTip").value="";$("skuSpeed").value="";$("skuFilter").value="";
            if(bRefresh)skuRefresh();else skuRender(null,"Нет данных");
        };
        fnRefreshSKUReview=()=>{if(elSKU.open)skuRefresh();fnRefreshProtocol();};
        $("skuOpen").onclick=()=>{
            if(!elSKU.open){skuRefresh();elSKU.showModal();}
        };
        $("skuClose").onclick=()=>{skuReset(false);elSKU.close();};
        elSKU.addEventListener("cancel",()=>skuReset(false));
        elSKU.addEventListener("close",()=>{if(!elSKU.open)skuReset(false);});
        $("skuSource").onchange=()=>skuReset();
        $("skuClear").onclick=()=>skuReset();
        $("skuTip").oninput=skuRefresh;$("skuSpeed").oninput=skuRefresh;
        $("skuFilter").oninput=skuRows;
        $("skuFile").onchange=async()=>{
            const f=$("skuFile").files[0],strMode=$("skuSource").value;
            if(!f||!["mot","motText"].includes(strMode))return;
            const nGeneration=++nSKUGeneration;
            objSKUFile=null;strSKUState="Загрузка…";skuRefresh();
            try {
                if(f.size>(strMode==="mot"?768:32768))throw new RangeError("Недопустимый размер DumpMOT");
                const b=new Uint8Array(await f.arrayBuffer());
                if(nGeneration!==nSKUGeneration)return;
                const obj=new DumpInspection(b,strMode,0,f.name);
                objSKUFile={strFileName:f.name,dataArray:obj.dataArray};strSKUState="";
                skuRefresh();
            } catch(err){
                if(nGeneration!==nSKUGeneration)return;
                objSKUFile=null;strSKUState="Ошибка: "+err.message;skuRefresh();
            } finally{
                if(nGeneration===nSKUGeneration)$("skuFile").value="";
            }
        };

        // Original Form1 configuration report entry.
        function ButtonXBR1Click(Sender){
            if(elSKU.open)return;
            Sender?.closest?.("dialog")?.close();
            $("skuSource").value="motText";skuReset();
            elSKU.showModal();
        }
        EventRegistry.register("Form1","ButtonXBR1Click",ButtonXBR1Click);

        // Local ATMEL and S19 review: no device access and no generated firmware.
        let nATMELGeneration=0,nROMGeneration=0;
        const refreshATMEL=()=>{
            renderATMELReview(pageOverlays.get("TabSheet1"));fnRefreshOscATMELPicker();
        };
        const refreshROM=()=>renderConstReview(pageOverlays.get("TabSheet1"),fnROMView(),false);
        fnROMView=()=>({strFileName:objROMFile?.strFileName,strState:strROMState,strProgramStart,
            strInputError:strROMInputError,objS19:objROMFile?.objData,
            objSum:objROMFile&&nProgramStart!==undefined?GetMotoRomCheckSum(objROMFile.objData,nProgramStart):null});
        fnROMStart=str=>{
            strProgramStart=String(str);nProgramStart=undefined;strROMInputError="";
            if(strProgramStart.trim()) {
                try{nProgramStart=dumpAddress(strProgramStart);}
                catch(err){strROMInputError=err.message;}
            }
            refreshROM();
        };
        fnLoadROMFile=async f=>{
            const nGeneration=++nROMGeneration;
            objROMFile=null;strROMState="Загрузка…";refreshROM();
            try {
                if(f.size>1048576)throw new RangeError("Файл S19 превышает 1 МиБ");
                const bufData=new Uint8Array(await f.arrayBuffer());
                if(nGeneration!==nROMGeneration)return;
                const objData=parseMotorolaS19(new TextDecoder("utf-8",{fatal:true}).decode(bufData));
                objROMFile={strFileName:f.name,objData};strROMState="";refreshROM();
            } catch(err) {
                if(nGeneration!==nROMGeneration)return;
                objROMFile=null;strROMState="Ошибка: "+err.message;refreshROM();
            }
        };
        fnClearROMFile=()=>{
            ++nROMGeneration;objROMFile=null;strROMState="Файл закрыт";
            strProgramStart="";nProgramStart=undefined;strROMInputError="";refreshROM();
        };
        fnLoadATMELFile=async f=>{
            const nGeneration=++nATMELGeneration;
            objATMELFile=null;strATMELState="Загрузка…";refreshATMEL();
            try {
                if(f.size>524288)throw new RangeError("Файл INC превышает 512 КиБ");
                const bufData=new Uint8Array(await f.arrayBuffer());
                if(nGeneration!==nATMELGeneration)return;
                const objData=LoadATMELInc(new TextDecoder("windows-1251").decode(bufData));
                objATMELFile={strFileName:f.name,bufData,objData};strATMELState="";refreshATMEL();
            } catch(err) {
                if(nGeneration!==nATMELGeneration)return;
                objATMELFile=null;strATMELState="Ошибка: "+err.message;refreshATMEL();
            }
        };
        fnSaveATMELFile=()=>{if(objATMELFile)downloadBinary(objATMELFile.strFileName,objATMELFile.bufData);};
        fnClearATMELFile=()=>{++nATMELGeneration;objATMELFile=null;strATMELState="Файл закрыт";refreshATMEL();};
        EventRegistry.register("Form1","Label69DblClick",Sender=>Sender.closest("dialog")?.querySelector("[data-atmel-file]")?.click());


        // Local diagnostic report — PrepRep. The existing FormProtocol
        // components remain original; report content is rebuilt from a raw
        // accepted source, never local edits or a partially active acquisition.
        const objProtocol=new TFormProtocol();
        let objProtocolRaw=null,objProtocolIni=null,strProtocolSource="";
        const protocolSource=()=>{
            if(objLive.strState!=="idle"){
                const s=objLive.ViewState();
                return s.strState==="connected"&&s.bFullFrozen&&!s.bFullBusy&&s.strSensorState==="idle"&&
                    s.objCapture===objLiveCaptureForReview&&isFullDiagnosticSnapshot(s.objCapture)?
                    {raw:s.objCapture,strSource:"USB/COM — завершённый снимок на паузе"}:null;
            }
            return nProtocolLoadGeneration!==nSnapshotGeneration&&objRawSnapshot?{raw:objRawSnapshot,
                strSource:"Офлайн — принятый файл "+(strSnapshotFileName||"JSON")}:null;
        };
        const protocolField=(root,n)=>root?.querySelector('[data-component="'+n+'"]');
        const protocolButton=(el,b)=>{if(el){el.disabled=b;el.inert=b;el.style.opacity=b?".55":"1";}};
        const protocolInvalidate=()=>{
            objProtocol.FormClose();objProtocolRaw=null;objProtocolIni=null;strProtocolSource="";
            $("protocolPreview").innerHTML="";
            $("reportExport").disabled=$("reportPrint").disabled=true;
        };
        const protocolPreview=()=>{
            try{
                const objSource=protocolSource();
                if(!objSource||objSource.raw!==objProtocolRaw||objProtocolIni!==objIni||!objProtocol.objReport)throw new Error("Нет актуального принятого снимка");
                const r=objProtocol.Make_Report(protocolField(elCurrent,"Edit1")?.value);
                $("protocolPreview").innerHTML=protocolBody(r);
                $("protocolStatus").textContent="Предварительный просмотр · "+objSource.strSource;
                $("reportExport").disabled=$("reportPrint").disabled=false;
                for(const n of ["Print","Exp","PrnSetup"])protocolButton(protocolField(elCurrent,n),false);
                return r;
            }catch(e){
                $("protocolPreview").innerHTML="";$("protocolStatus").textContent=e.message;
                $("reportExport").disabled=$("reportPrint").disabled=true;
                for(const n of ["Print","Exp","PrnSetup"])protocolButton(protocolField(elCurrent,n),true);
                return null;
            }
        };
        fnRefreshProtocol=()=>{
            const objSource=protocolSource();
            $("reportOpen").disabled=!objSource;
            if(strCurrent==="Form1"){
                for(const n of ["BtnOtchet","mOtchet"])protocolButton(protocolField(elCurrent,n),!objSource);
            }
            $("protocolPanel").hidden=strCurrent!=="FormProtocol";
            if(strCurrent!=="FormProtocol"){
                if(objProtocolRaw)protocolInvalidate();
                return;
            }
            const root=elCurrent;
            for(const [n,k] of arrProtocolFields){
                const e=protocolField(root,n);
                if(e){e.readOnly=n!=="Edit1";e.maxLength=n==="Edit1"?180:1024;
                    if(n==="Edit1"){e.oninput=protocolPreview;e.disabled=!objSource;}
                    e.title=n+" — "+arrProtocolFields.find(a=>a[0]===n)[2];}
            }
            const label=protocolField(root,"Label23");
            if(label){label.textContent="Дата отчёта";label.title="Дата формирования отчёта, не дата ввода в эксплуатацию";}
            for(const n of ["CB0","CB1","CB2","CB3","CB5","CB6","CB7","CheckBox4","CheckBox5"]){
                const e=protocolField(root,n),i=e?.querySelector("input");
                if(i){i.checked=false;i.disabled=true;}
                if(e)e.title="Не оценивалось: пассивный диагностический отчёт";
            }
            for(const n of ["GroupBox4","GroupBox5"]){
                const e=protocolField(root,n);
                if(e)e.setAttribute("data-caption","Не оценивалось — "+(n==="GroupBox4"?"предпроверочные условия":"проверка ABS SKU"));
            }
            if(!objSource){
                protocolInvalidate();
                for(const [n] of arrProtocolFields){const e=protocolField(root,n);if(e)e.value="";}
                $("protocolStatus").textContent="Нет принятого снимка. Загрузите JSON или завершите полный сеанс чтения и поставьте цикл на паузу.";
                for(const n of ["Print","Exp","PrnSetup"])protocolButton(protocolField(root,n),true);
                return;
            }
            if(objSource.raw!==objProtocolRaw||objProtocolIni!==objIni||objSource.strSource!==strProtocolSource){
                protocolInvalidate();
                try{
                    const r=objProtocol.FormShow(objSource.raw,objIni,objSource.strSource);
                    objProtocolRaw=objSource.raw;objProtocolIni=objIni;strProtocolSource=objSource.strSource;
                    for(const [n,k] of arrProtocolFields){const e=protocolField(root,n);if(e)e.value=r.Report[k]??"";}
                }catch(e){
                    for(const [n] of arrProtocolFields){const input=protocolField(root,n);if(input)input.value="";}
                    $("protocolStatus").textContent="Ошибка отчёта: "+e.message;
                    for(const n of ["Print","Exp","PrnSetup"])protocolButton(protocolField(root,n),true);
                    return;
                }
            }
            protocolPreview();
        };
        function Wr1Click(Sender){
            if(!protocolSource()){status("Для отчёта требуется принятый JSON или полный снимок USB/COM на паузе.");return;}
            Sender?.closest?.("dialog")?.close();
            $("forms").value="FormProtocol";show();
        }
        const protocolPrintClear=()=>{document.body.classList.remove("protocol-printing");$("protocolPrintHost").innerHTML="";};
        globalThis.addEventListener?.("afterprint",protocolPrintClear);
        function PrintClick(Sender){
            const r=protocolPreview();if(!r)return;
            if(Sender?.dataset?.component==="Exp"||Sender===$("reportExport")){
                downloadBinary(protocolFileName(r),new TextEncoder().encode(objProtocol.Make_DocFile(r.Report.Report_Name)));
                status("HTML-отчёт сформирован из принятого снимка.");
            }else{
                // The original separate printer setup maps to the browser
                // print dialog. The print host is independent of live reset.
                $("protocolPrintHost").innerHTML=protocolBody(r);
                document.body.classList.add("protocol-printing");
                try{globalThis.print();}
                catch(e){protocolPrintClear();status("Печать: "+e.message);}
            }
        }
        EventRegistry.register("Form1","BtnOtchetClick",Wr1Click);
        EventRegistry.register("Form1","mOtchetClick",Wr1Click);
        EventRegistry.register("Form1","Wr1Click",Wr1Click);
        EventRegistry.register("FormProtocol","FormShow",()=>{protocolInvalidate();fnRefreshProtocol();});
        EventRegistry.register("FormProtocol","FormClose",()=>{protocolInvalidate();$("protocolPanel").hidden=true;});
        EventRegistry.register("FormProtocol","PrintClick",PrintClick);
        EventRegistry.register("FormProtocol","PrnSetupClick",PrintClick);
        $("reportOpen").onclick=Wr1Click;
        $("reportBack").onclick=()=>{$("forms").value="Form1";show();};
        $("reportExport").onclick=()=>PrintClick($("reportExport"));
        $("reportPrint").onclick=()=>PrintClick($("reportPrint"));
        const fnPreviousLiveUI=fnRefreshLiveUI;
        fnRefreshLiveUI=()=>{fnPreviousLiveUI();fnRefreshProtocol();};
        fnRefreshProtocol();

        // Local configuration comparison — original Form1.Button39Click.
        // A is an independent saved copy, B is a second local file. No writes.
        const elCmp=$("cmpReview"),objCmpSources={A:null,B:null},objCmpGeneration={A:0,B:0};
        let objCmpResult=null,objCmpRaw=undefined,strCmpSnapshotSource="",objCmpIni;
        const cmpRow=(id,cells,strClass="")=>{
            const row=$(id).insertRow();
            if(strClass)row.className=strClass;
            for(const v of cells)row.insertCell().textContent=String(v);
        };
        const cmpClearRows=()=>{
            objCmpResult=null;$("cmpDetails").hidden=true;$("cmpParamsPanel").hidden=true;$("cmpExport").disabled=true;
            for(const id of ["cmpMeta","cmpBytes","cmpParams"])$(id).replaceChildren();
            for(const id of ["cmpByteCount","cmpParamCount","cmpProfileStatus"])$(id).textContent="";
        };
        const cmpRows=()=>{
            $("cmpBytes").replaceChildren();$("cmpParams").replaceChildren();
            if(!objCmpResult)return;
            const r=objCmpResult,bEqual=$("cmpShowEqual").checked;
            const match=q=>bEqual||q.strState!=="same";
            const a=r.arrBytes.filter(match);
            for(const q of a)cmpRow("cmpBytes",skuCompareByteCells(q),"cmp-row-"+q.strState);
            $("cmpByteCount").textContent=skuCompareCountText(r.objByteCounts)+" · отображено "+a.length+" · отсутствуют у обеих сторон до 768 байт: "+r.nAbsentBoth;
            const d=r.objDecoded;
            $("cmpParamsPanel").hidden=!d;
            if(!d){$("cmpParamCount").textContent="";return;}
            const strSearch=$("cmpFilter").value.trim().toLowerCase();
            const p=d.arrRows.filter(q=>match(q)&&(q.strName+" "+q.strProp).toLowerCase().includes(strSearch));
            for(const q of p)cmpRow("cmpParams",skuCompareParamCells(q),"cmp-row-"+q.strState);
            $("cmpParamCount").textContent=skuCompareCountText(d.objCounts)+" · отображено "+p.length;
        };
        const cmpSetSource=(side,obj,strStatus)=>{
            objCmpSources[side]=obj;
            $("cmpStatus"+side).textContent=obj?obj.strName+" · "+obj.arrMOT.length+" байт":strStatus;
        };
        // Only a current accepted source, with the same gating as PrepRep.
        // New, cleared, in-progress or resumed captures invalidate old baseline.
        const cmpSyncSnapshot=()=>{
            if($("cmpModeA").value!=="snapshot")return false;
            const src=protocolSource(),raw=src?.raw??null,str=src?.strSource??"";
            if(objCmpRaw===raw&&strCmpSnapshotSource===str)return false;
            objCmpRaw=raw;strCmpSnapshotSource=str;
            $("cmpTip").value="";$("cmpSpeed").value="";
            try{
                const arrMOT=snapshotConfigLogical(raw);
                if(!arrMOT)throw new Error("Нет принятого снимка с DumpMOT");
                const tip=raw.Tip_Block,speed=snapshotSpeedConst(raw);
                if(!Number.isInteger(tip)||tip<0||tip>255||!Number.isInteger(speed)||speed<0||speed>0xffffff)
                    throw new Error("Некорректный профиль снимка");
                $("cmpTip").value=String(tip);$("cmpSpeed").value=speed?String(speed):"";
                cmpSetSource("A",skuCompareSource(arrMOT,str+(raw.capturedAt?" · "+raw.capturedAt:"")),"");
            }catch(e){cmpSetSource("A",null,e.message);}
            return true;
        };
        const cmpRefresh=()=>{
            cmpSyncSnapshot();objCmpIni=objIni;cmpClearRows();
            if(!objCmpSources.A||!objCmpSources.B){$("cmpStatus").textContent="Выберите две конфигурации.";return;}
            let tip,speed=0,strProfileError="";
            try {
                tip=skuNumber($("cmpTip").value,255,"Tip_Block");
                speed=skuNumber($("cmpSpeed").value,0xffffff,"SpeedConst",true);
            }catch(e){tip=undefined;strProfileError=e.message;}
            try{
                const r=BuildSKUComparison(objCmpSources.A,objCmpSources.B,objIni,tip,speed);
                objCmpResult=r;$("cmpDetails").hidden=false;$("cmpExport").disabled=false;
                $("cmpStatus").textContent="Сравнение сохранённых данных A и B. Не запись конфигурации.";
                for(const a of skuCompareMetaRows(r))cmpRow("cmpMeta",a);
                $("cmpProfileStatus").textContent=(strProfileError?strProfileError+" · ":"")+skuCompareProfile(r);
                cmpRows();
            } catch(e){cmpClearRows();$("cmpStatus").textContent="Ошибка: "+e.message;}
        };
        const cmpMode=side=>{
            ++objCmpGeneration[side];
            $("cmpFile"+side).value="";
            cmpSetSource(side,null,"Выберите файл DumpMOT.");
            if(side==="A"){
                const bSnapshot=$("cmpModeA").value==="snapshot";
                $("cmpFileLabelA").hidden=bSnapshot;
                $("cmpTip").readOnly=$("cmpSpeed").readOnly=bSnapshot;
                $("cmpTip").value="";$("cmpSpeed").value="";
                objCmpRaw=undefined;strCmpSnapshotSource="";
            }
            cmpRefresh();
        };
        const cmpReset=(bOpening=false)=>{
            ++objCmpGeneration.A;++objCmpGeneration.B;
            objCmpRaw=undefined;strCmpSnapshotSource="";
            for(const side of ["A","B"]){
                $("cmpFile"+side).value="";cmpSetSource(side,null,"");
            }
            $("cmpTip").value="";$("cmpSpeed").value="";$("cmpFilter").value="";
            $("cmpShowEqual").checked=false;
            cmpClearRows();$("cmpStatus").textContent="Выберите две конфигурации.";
            if(bOpening){$("cmpModeA").value="snapshot";$("cmpModeB").value="motText";}
            if(elCmp.open){
                $("cmpFileLabelA").hidden=$("cmpModeA").value==="snapshot";
                $("cmpTip").readOnly=$("cmpSpeed").readOnly=$("cmpModeA").value==="snapshot";
                cmpSetSource("A",null,"Выберите файл DumpMOT.");cmpSetSource("B",null,"Выберите файл DumpMOT.");
                cmpRefresh();
            }
        };
        const cmpReadFile=async side=>{
            const e=$("cmpFile"+side),f=e.files?.[0],strMode=$("cmpMode"+side).value;
            if(!elCmp.open||!f||!["mot","motText"].includes(strMode))return;
            const nGeneration=++objCmpGeneration[side];
            cmpSetSource(side,null,"Загрузка…");cmpRefresh();
            try{
                if(f.size>(strMode==="mot"?768:32768))throw new RangeError("Недопустимый размер DumpMOT");
                const b=new Uint8Array(await f.arrayBuffer());
                if(nGeneration!==objCmpGeneration[side]||!elCmp.open)return;
                cmpSetSource(side,skuCompareFile(b,strMode,f.name),"");cmpRefresh();
            } catch(e){
                if(nGeneration!==objCmpGeneration[side]||!elCmp.open)return;
                cmpSetSource(side,null,"Ошибка: "+e.message);cmpRefresh();
            } finally{if(nGeneration===objCmpGeneration[side])e.value="";}
        };
        function Button39Click(Sender){
            if(elCmp.open)return;
            Sender?.closest?.("dialog")?.close();
            elCmp.showModal();cmpReset(true);
        }
        EventRegistry.register("Form1","Button39Click",Button39Click);
        $("cmpOpen").onclick=Button39Click;
        $("cmpClose").onclick=()=>{elCmp.close();cmpReset();};
        elCmp.addEventListener("cancel",e=>{e?.preventDefault?.();elCmp.close();cmpReset();});
        elCmp.addEventListener("close",()=>{if(!elCmp.open)cmpReset();});
        $("cmpClear").onclick=()=>cmpReset();
        for(const side of ["A","B"]){
            $("cmpMode"+side).onchange=()=>cmpMode(side);
            $("cmpFile"+side).onchange=()=>cmpReadFile(side);
        }
        $("cmpTip").oninput=$("cmpSpeed").oninput=cmpRefresh;
        $("cmpFilter").oninput=$("cmpShowEqual").onchange=cmpRows;
        $("cmpExport").onclick=()=>{
            if(!elCmp.open)return;
            cmpRefresh();
            if(objCmpResult)downloadBinary(skuCompareFileName(objCmpResult),new TextEncoder().encode(skuCompareDocument(objCmpResult)));
        };
        // Refresh on accepted snapshot or INI changes, including pending loads
        // and live connection state. Do not rebuild tables on unrelated ticks.
        const fnProtocolBeforeCompare=fnRefreshProtocol;
        fnRefreshProtocol=()=>{
            fnProtocolBeforeCompare();
            if(elCmp.open&&(cmpSyncSnapshot()||objCmpIni!==objIni))cmpRefresh();
        };

        // Passive Motdump: original Form1.Button26Click opens captured bytes.
        // It deliberately does not invoke the original Form6 live Flash read.
        const elMem=$("memReview");
        let objMemory=null,objMemRaw=undefined,objMemIni,strMemSource="",objMemRegion=null,nMemPage=0,nMemSelected=-1;
        let strMemSensor="";
        const mapMemCells=new Map();
        const memOption=(el,value,caption)=>{
            const o=document.createElement("option");o.value=value;o.textContent=caption;el.append(o);
        };
        const memClearPage=()=>{
            mapMemCells.clear();$("memRows").replaceChildren();
            $("memPage").textContent="";$("memByteInfo").textContent="";$("memOffsetStatus").textContent="";
            $("memOffset").value="";$("memPrev").disabled=$("memNext").disabled=true;
        };
        const memClearRegion=()=>{
            objMemRegion=null;nMemPage=0;nMemSelected=-1;
            $("memRegionPanel").hidden=true;$("memSaveBin").disabled=true;
            $("memRegionInfo").textContent="";memClearPage();
        };
        const memClear=()=>{
            objMemory=null;objMemRaw=undefined;objMemIni=undefined;strMemSource="";
            $("memData").hidden=true;$("memSaveJSON").disabled=true;
            $("memStatus").textContent="Нет принятого снимка.";
            $("memGroup").replaceChildren();$("memRegion").replaceChildren();
            $("memFilter").value="";$("memRadix").value="hex";$("memCount").textContent="";
            memClearRegion();
        };
        const memSelect=nOffset=>{
            if(!objMemRegion||nOffset<0||nOffset>=objMemRegion.arrBytes.length)return;
            mapMemCells.get(nMemSelected)?.classList.remove("mem-selected");
            nMemSelected=nOffset;
            mapMemCells.get(nOffset)?.classList.add("mem-selected");
            const r=objMemRegion,b=r.arrBytes[nOffset];
            const strOffset=r.strKind==="sector"?snapshotMemoryByteLocation(r,nOffset):snapshotMemoryHex(nOffset);
            $("memOffset").value=strOffset;$("memOffsetStatus").textContent="";
            $("memByteInfo").textContent=(r.strKind==="sector"?"Смещение сектора ":"Смещение ")+strOffset+
                (r.strKind==="address"?" · адрес "+snapshotMemoryByteLocation(r,nOffset):
                r.strKind==="selector"?" · селектор "+snapshotMemoryHex(r.nBase):"")+
                " · HEX "+ByteToHexStr(b)+" · DEC "+b;
        };
        const memDraw=()=>{
            memClearPage();if(!objMemRegion)return;
            const r=objMemRegion,p=snapshotMemoryPage(r,nMemPage),bDec=$("memRadix").value==="dec";
            $("memAxisHead").textContent=r.strKind==="address"?"Адрес HEX":r.strKind==="sector"?"Смещение сектора HEX":"Смещение HEX";
            for(const a of p.arrRows){
                const row=$("memRows").insertRow();row.insertCell().textContent=a.strLocation;
                for(const x of a.arrCells){
                    const cell=row.insertCell();
                    if(!x){cell.textContent="—";cell.className="mem-empty";continue;}
                    cell.textContent=bDec?String(x.nValue):x.strHex;
                    cell.className="mem-byte";cell.tabIndex=0;
                    cell.title=(r.strKind==="address"?"Адрес ":r.strKind==="sector"?"Смещение сектора ":"Смещение ")+x.strLocation+" · HEX "+x.strHex+" · DEC "+x.nValue;
                    cell.onclick=()=>memSelect(x.nOffset);
                    cell.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();memSelect(x.nOffset);}};
                    mapMemCells.set(x.nOffset,cell);
                }
            }
            const location=n=>r.strKind==="sector"?snapshotMemoryByteLocation(r,n):snapshotMemoryHex(n);
            $("memPage").textContent=(p.nPage+1)+" / "+p.nPages+(r.strKind==="sector"?" · смещения сектора ":" · смещения ")+location(p.nStart)+"–"+location(p.nEnd-1);
            $("memPrev").disabled=p.nPage===0;$("memNext").disabled=p.nPage+1>=p.nPages;
            memSelect(nMemSelected>=p.nStart&&nMemSelected<p.nEnd?nMemSelected:p.nStart);
        };
        const memChoose=()=>{
            memClearRegion();
            if(!objMemory)return;
            const r=objMemory.arrRegions.find(q=>q.strId===$("memRegion").value);
            if(!r)return;
            objMemRegion=r;$("memRegionPanel").hidden=false;$("memSaveBin").disabled=false;
            $("memRegionInfo").textContent=r.strId+" · "+r.arrBytes.length+" байт\n"+
                r.strSpace+" · "+snapshotMemoryLocation(r)+(r.bDerived?" · производное представление (не отдельное чтение)":"")+
                "\nНачало группы: "+(r.strStartedAt??"не указано")+" · окончание: "+(r.strCapturedAt??"не указано");
            memDraw();
        };
        const memRegions=()=>{
            const el=$("memRegion"),old=el.value;
            el.replaceChildren();
            if(!objMemory){memClearRegion();return;}
            const a=snapshotMemoryFind(objMemory,$("memGroup").value,$("memFilter").value);
            for(const r of a)memOption(el,r.strId,r.strId+" · "+snapshotMemoryLocation(r)+" · "+r.arrBytes.length+" Б"+(r.bDerived?" (логический)":""));
            $("memCount").textContent="Областей: "+a.length+" из "+objMemory.arrRegions.length;
            if(a.length)el.value=a.some(r=>r.strId===old)?old:a[0].strId;
            else el.value="";
            memChoose();
        };
        // Rebuild only for a different accepted capture or INI. A lost source,
        // pending file import or resumed live cycle clears all old bytes.
        const memSync=()=>{
            const src=protocolSource(),raw=src?.raw??null,str=src?.strSource??"";
            if(objMemRaw===raw&&strMemSource===str&&objMemIni===objIni)return false;
            memClear();objMemRaw=raw;strMemSource=str;objMemIni=objIni;
            if(!raw){$("memStatus").textContent="Нет актуального принятого снимка. Загрузите JSON или завершите полный сеанс чтения и поставьте цикл на паузу.";return true;}
            if(strMemSensor&&!snapshotMemoryHasSensorConfig(raw,strMemSensor)){
                $("memStatus").textContent="В актуальном снимке нет сохранённых байтов CFG "+strMemSensor+".";
                return true;
            }
            try{
                const c=BuildSnapshotMemory(raw,objIni,str);objMemory=c;
                $("memData").hidden=false;$("memSaveJSON").disabled=false;
                $("memStatus").textContent=c.strSource+" · JSON v"+c.nSnapshotVersion+" · Tip_Block="+c.Tip_Block+
                    " · "+c.arrRegions.length+" областей · сохранено "+c.nStoredBytes+" байт (без производных)"+
                    (c.nHistory||c.nDropped?" · предшествующих кадров: "+c.nHistory+", вытеснено: "+c.nDropped:"");
                const groups=[...new Set(c.arrRegions.map(r=>r.strGroup))],el=$("memGroup");
                memOption(el,"","Все группы");for(const g of groups)memOption(el,g,g);
                el.value=strMemSensor?snapshotMemorySensorGroup(strMemSensor):
                    groups.includes("Configuration")?"Configuration":groups[0]||"";
                memRegions();
            }catch(e){memClear();objMemRaw=raw;strMemSource=str;objMemIni=objIni;$("memStatus").textContent="Ошибка: "+e.message;}
            return true;
        };
        function Button26Click(Sender){
            if(elMem.open)return;
            strMemSensor="";
            Sender?.closest?.("dialog")?.close();
            elMem.showModal();memClear();memSync();
        }
        // These original Dump buttons now inspect only the accepted capture;
        // no Form6 read, no use of the address/length fields as a read command.
        function openSensorMemory(strSensor){
            if(elMem.open||!snapshotMemoryHasSensorConfig(protocolSource()?.raw,strSensor))return;
            strMemSensor=strSensor;elMem.showModal();memClear();memSync();
        }
        function Button81Click(){openSensorMemory("AGS");}
        function Button41Click(){openSensorMemory("SAS");}
        EventRegistry.register("Form1","Button26Click",Button26Click);
        EventRegistry.register("Form1","Button81Click",Button81Click);
        EventRegistry.register("Form1","Button41Click",Button41Click);
        fnRefreshSensorMemoryButtons=()=>{
            const root=pageOverlays.get("TabSheet8"),raw=protocolSource()?.raw;
            if(!root)return;
            for(const [id,strSensor] of [["Button81","AGS"],["Button41","SAS"]]){
                const e=root.querySelector('[data-component="'+id+'"]');
                if(!e)continue;
                const b=snapshotMemoryHasSensorConfig(raw,strSensor);
                componentProperties(e).Enabled=b;
                e.title=id+": "+(b?"просмотр сохранённых байтов CFG "+strSensor+"; не чтение Flash":
                    "нет сохранённых байтов CFG "+strSensor);
            }
        };
        $("memOpen").onclick=Button26Click;
        const memClose=()=>{elMem.close();strMemSensor="";memClear();};
        $("memClose").onclick=memClose;
        elMem.addEventListener("cancel",e=>{e?.preventDefault?.();memClose();});
        elMem.addEventListener("close",()=>{if(!elMem.open){strMemSensor="";memClear();}});
        $("memGroup").onchange=$("memFilter").oninput=memRegions;
        $("memRegion").onchange=memChoose;
        $("memRadix").onchange=memDraw;
        $("memPrev").onclick=()=>{if(objMemRegion&&nMemPage>0){--nMemPage;nMemSelected=-1;memDraw();}};
        $("memNext").onclick=()=>{if(objMemRegion&&(nMemPage+1)*256<objMemRegion.arrBytes.length){++nMemPage;nMemSelected=-1;memDraw();}};
        const memGo=()=>{
            if(!objMemRegion)return;
            const s=$("memOffset").value.trim();
            const nOffset=/^[0-9a-fA-F]{1,4}$/.test(s)?parseInt(s,16)-(objMemRegion.strKind==="sector"?objMemRegion.nBase:0):-1;
            if(nOffset<0||nOffset>=objMemRegion.arrBytes.length){
                $("memOffsetStatus").textContent="Смещение вне сохранённой области.";return;
            }
            nMemSelected=nOffset;nMemPage=Math.floor(nMemSelected/256);memDraw();
        };
        $("memGo").onclick=memGo;
        $("memOffset").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();memGo();}};
        $("memSaveBin").onclick=()=>{
            if(!elMem.open||memSync()||!objMemRegion||!objMemory)return;
            downloadBinary(snapshotMemoryFileName(objMemRegion,objMemory),snapshotMemoryBinary(objMemRegion));
        };
        $("memSaveJSON").onclick=()=>{
            if(!elMem.open||memSync()||!objMemory)return;
            downloadBinary("ABS_Diag_SnapshotMemory_v"+objMemory.nSnapshotVersion+".json",new TextEncoder().encode(snapshotMemoryJSON(objMemory)));
        };
        const fnProtocolBeforeMemory=fnRefreshProtocol;
        fnRefreshProtocol=()=>{fnProtocolBeforeMemory();fnRefreshSensorMemoryButtons();if(elMem.open)memSync();};
        fnRefreshSensorMemoryButtons();
    }

    return { initialize };
})();
