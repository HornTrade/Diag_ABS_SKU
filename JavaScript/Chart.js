"use strict";

const modelChartColors = ["#17212b", "#1565c0", "#c62828", "#008577", "#8e44ad", "#b26a00"];

// Цвет привязан к номеру серии, а не к порядку видимых линий.
function modelSeriesColor(strName) {
    const nSeries = Number(strName.replace(/^Series/, ""));
    return modelChartColors[(Number.isInteger(nSeries) && nSeries >= 0 ? nSeries : 0) % modelChartColors.length];
}

// TForm1.Chart1ClickLegend: indexes in the original TeeChart legend,
// not the positions in a filtered group or the numeric Series suffix.
const arrChartLegendNames = Object.freeze([
    0, 1, 2, 3, 4, 5, 6, 7, 8, 13, 14, 15, 16, 17, 18, 19, 20, 21, 24, 25, 26, 27, 28, 29
].map(n => "Series" + n));

function setChartSeriesVisible(setHidden, strName, bVisible) {
    if (!arrChartLegendNames.includes(strName)) return false;
    if (bVisible) setHidden.delete(strName);
    else setHidden.add(strName);
    return true;
}

function Chart1ClickLegend(setHidden, nLegendIndex) {
    if (!Number.isInteger(nLegendIndex) || nLegendIndex < 0 || nLegendIndex >= arrChartLegendNames.length)
        return false;
    const strName = arrChartLegendNames[nLegendIndex];
    return setChartSeriesVisible(setHidden, strName, setHidden.has(strName));
}

function groupModelSeries(arrSeries, strGroup) {
    return arrSeries.filter(objSeries => strGroup === "all" ||
        (strGroup === "time" ? objSeries.field === "J" :
            objSeries.field.startsWith(strGroup) && objSeries.field !== "J"));
}

function selectModelSeries(arrSeries, setHidden, strGroup) {
    return groupModelSeries(arrSeries, strGroup).filter(objSeries => !setHidden.has(objSeries.name));
}

// Like LinePen.Visible in Delphi: hiding a line does not remove its data
// from the scale. Keep the domain of the complete group, even when all are hidden.
function modelChartDomain(arrSeries) {
    let fXmax = 0.001, fYmin = 0, fYmax = -Infinity, bHasData = false;
    for (const objSeries of arrSeries) for (const p of objSeries.points) {
        if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
        bHasData = true;
        fXmax = Math.max(fXmax, p.x);
        fYmin = Math.min(fYmin, p.y);
        fYmax = Math.max(fYmax, p.y);
    }
    return bHasData ? {xMin: 0, xMax: fXmax, yMin: fYmin, yMax: Math.max(fYmax, fYmin + 0.001)} : null;
}

// Собственный Canvas-рендерер, без внешних библиотек.
function drawModelChart(elCanvas, arrSeries, objView = null, objMeasure = {}, objSelection = null, arrDomainSeries = arrSeries) {
    const objRect = elCanvas.getBoundingClientRect();
    const nWidth = Math.max(1, Math.round(objRect.width));
    const nHeight = Math.max(1, Math.round(objRect.height));
    const fRatio = window.devicePixelRatio || 1;
    elCanvas.width = Math.round(nWidth * fRatio);
    elCanvas.height = Math.round(nHeight * fRatio);
    const objCtx = elCanvas.getContext("2d");
    if (!objCtx) return;
    objCtx.scale(fRatio, fRatio);
    objCtx.fillStyle = "#ffffff";
    objCtx.fillRect(0, 0, nWidth, nHeight);
    if (nWidth < 100 || nHeight < 100) return;
    const objDomain = modelChartDomain(arrDomainSeries);
    if (!objDomain) return;
    const { xMin: fXmin, xMax: fXmax, yMin: fYmin, yMax: fYmax } = objView || objDomain;
    const nLeft = 58, nTop = 20, nPlotW = nWidth - 75, nPlotH = nHeight - 65;
    const fnX = x => nLeft + (x - fXmin) / (fXmax - fXmin) * nPlotW;
    const fnY = y => nTop + (fYmax - y) / (fYmax - fYmin) * nPlotH;
    objCtx.font = "11px sans-serif";
    for (let n = 0; n <= 5; n++) {
        const y = nTop + nPlotH * n / 5;
        objCtx.strokeStyle = "#dce2e8";
        objCtx.beginPath(); objCtx.moveTo(nLeft, y); objCtx.lineTo(nLeft + nPlotW, y); objCtx.stroke();
        objCtx.fillStyle = "#263b50";
        objCtx.fillText((fYmax - (fYmax - fYmin) * n / 5).toFixed(2), 3, y + 4);
        objCtx.fillText((fXmin + (fXmax - fXmin) * n / 5).toFixed(2), nLeft + nPlotW * n / 5 - 10, nTop + nPlotH + 16);
    }
    objCtx.fillText("t, с", nWidth - 35, nHeight - 5);
    objCtx.save();
    objCtx.beginPath();
    objCtx.rect(nLeft, nTop, nPlotW, nPlotH);
    objCtx.clip();
    arrSeries.forEach(objSeries => {
        objCtx.strokeStyle = modelSeriesColor(objSeries.name);
        objCtx.lineWidth = 1.5;
        objCtx.beginPath();
        let bStarted = false;
        for (const objPoint of objSeries.points) {
            if (!Number.isFinite(objPoint.x) || !Number.isFinite(objPoint.y)) { bStarted = false; continue; }
            if (bStarted) objCtx.lineTo(fnX(objPoint.x), fnY(objPoint.y));
            else objCtx.moveTo(fnX(objPoint.x), fnY(objPoint.y));
            bStarted = true;
        }
        objCtx.stroke();
    });
    for (const [strKey, strColor] of [["cursor", "#64748b"], ["A", "#1565c0"], ["B", "#c62828"]]) {
        const fTime = objMeasure[strKey];
        if (!Number.isFinite(fTime) || fTime < fXmin || fTime > fXmax) continue;
        const fPixel = fnX(fTime);
        objCtx.strokeStyle = strColor;
        objCtx.fillStyle = strColor;
        objCtx.lineWidth = 1;
        objCtx.beginPath();
        objCtx.moveTo(fPixel, nTop);
        objCtx.lineTo(fPixel, nTop + nPlotH);
        objCtx.stroke();
        if (strKey !== "cursor") objCtx.fillText(strKey, fPixel + 3, nTop + 12);
    }
    if (objSelection) {
        const {point: objA, end: objB} = objSelection;
        objCtx.fillStyle = "rgba(21,101,192,0.15)";
        objCtx.strokeStyle = "#1565c0";
        const x = nLeft + Math.min(objA.x, objB.x) * nPlotW;
        const y = nTop + (1 - Math.max(objA.y, objB.y)) * nPlotH;
        const w = Math.abs(objA.x - objB.x) * nPlotW;
        const h = Math.abs(objA.y - objB.y) * nPlotH;
        objCtx.fillRect(x, y, w, h);
        objCtx.strokeRect(x, y, w, h);
    }
    objCtx.restore();
    return {xMin: fXmin, xMax: fXmax, yMin: fYmin, yMax: fYmax};
}

// Нормированные координаты: X слева направо, Y снизу вверх.
function zoomChartView(objView, fX, fY, fFactor, strAxis = "XY") {
    const objNext = {...objView};
    for (const [strKey, fAnchor] of [["x", fX], ["y", fY]]) {
        if (!strAxis.includes(strKey.toUpperCase())) continue;
        const fMin = objView[strKey + "Min"];
        const fMax = objView[strKey + "Max"];
        const fSpan = (fMax - fMin) * fFactor;
        if (!Number.isFinite(fSpan) || fSpan < 1e-9 || fSpan > 1e12) continue;
        const fCenter = fMin + (fMax - fMin) * fAnchor;
        objNext[strKey + "Min"] = fCenter - fSpan * fAnchor;
        objNext[strKey + "Max"] = fCenter + fSpan * (1 - fAnchor);
    }
    return objNext;
}

function panChartView(objView, fDelta) {
    const fShift = (objView.xMax - objView.xMin) * fDelta;
    return {...objView, xMin: objView.xMin + fShift, xMax: objView.xMax + fShift};
}

function selectChartView(objView, objA, objB) {
    if (Math.abs(objA.x - objB.x) < 0.01 || Math.abs(objA.y - objB.y) < 0.01) return objView;
    const fX = objView.xMax - objView.xMin;
    const fY = objView.yMax - objView.yMin;
    return {xMin: objView.xMin + fX * Math.min(objA.x, objB.x),
        xMax: objView.xMin + fX * Math.max(objA.x, objB.x),
        yMin: objView.yMin + fY * Math.min(objA.y, objB.y),
        yMax: objView.yMin + fY * Math.max(objA.y, objB.y)};
}

// Линейная интерполяция между соседними отсчётами; пропуски не соединяются.
function chartValueAt(arrPoints, fTime) {
    if (!Number.isFinite(fTime)) return null;
    for (let n = 0; n < arrPoints.length; n++) {
        const objB = arrPoints[n];
        if (objB.x === fTime) return Number.isFinite(objB.y) ? objB.y : null;
        if (n === 0) continue;
        const objA = arrPoints[n - 1];
        if (objA.x < fTime && fTime < objB.x) {
            if (!Number.isFinite(objA.y) || !Number.isFinite(objB.y)) return null;
            return objA.y + (objB.y - objA.y) * (fTime - objA.x) / (objB.x - objA.x);
        }
    }
    return null;
}

function chartMeasurements(arrSeries, objMeasure) {
    return arrSeries.map(objSeries => {
        const cursor = chartValueAt(objSeries.points, objMeasure.cursor);
        const A = chartValueAt(objSeries.points, objMeasure.A);
        const B = chartValueAt(objSeries.points, objMeasure.B);
        return {name: objSeries.name, field: objSeries.field, cursor, A, B,
            delta: A === null || B === null ? null : B - A};
    });
}

function connectChartNavigation(elCanvas, fnView, fnSetView, fnMeasure = () => {}, fnPreview = () => {}) {
    let objStart = null;
    const fnPoint = objEvent => {
        const objRect = elCanvas.getBoundingClientRect();
        const nWidth = Math.round(objRect.width), nHeight = Math.round(objRect.height);
        if (nWidth < 100 || nHeight < 100) return null;
        const fnClamp = f => Math.max(0, Math.min(1, f));
        return {x: fnClamp((objEvent.clientX - objRect.left - 58) / (nWidth - 75)),
            y: fnClamp(1 - (objEvent.clientY - objRect.top - 20) / (nHeight - 65))};
    };
    elCanvas.addEventListener("wheel", objEvent => {
        const objView = fnView(), objPoint = fnPoint(objEvent);
        if (!objView || !objPoint) return;
        objEvent.preventDefault();
        fnSetView(zoomChartView(objView, objPoint.x, objPoint.y,
            objEvent.deltaY < 0 ? 0.8 : 1.25, objEvent.shiftKey ? "X" : objEvent.altKey ? "Y" : "XY"));
    }, {passive: false});
    elCanvas.addEventListener("pointerdown", objEvent => {
        if (objEvent.button !== 0 || !fnView()) return;
        const objPoint = fnPoint(objEvent);
        if (!objPoint) return;
        if (objEvent.ctrlKey || objEvent.metaKey) {
            fnMeasure(objEvent.altKey ? "B" : "A", fnView().xMin + objPoint.x * (fnView().xMax - fnView().xMin));
            return;
        }
        objStart = {point: objPoint, view: fnView(), pan: objEvent.shiftKey, id: objEvent.pointerId};
        elCanvas.setPointerCapture(objEvent.pointerId);
    });
    elCanvas.addEventListener("pointermove", objEvent => {
        const objPoint = fnPoint(objEvent), objView = fnView();
        if (!objPoint || !objView) return;
        if (objStart && objStart.id === objEvent.pointerId) {
            if (objStart.pan) fnSetView(panChartView(objStart.view, objStart.point.x - objPoint.x));
            else fnPreview({point: objStart.point, end: objPoint});
        } else if (!objStart) {
            fnMeasure("cursor", objView.xMin + objPoint.x * (objView.xMax - objView.xMin));
        }
    });
    elCanvas.addEventListener("pointerleave", () => { if (!objStart) fnMeasure("cursor", null); });
    elCanvas.addEventListener("pointerup", objEvent => {
        if (!objStart || objStart.id !== objEvent.pointerId) return;
        const objPoint = fnPoint(objEvent);
        if (objPoint) fnSetView(objStart.pan ? panChartView(objStart.view, objStart.point.x - objPoint.x) :
            selectChartView(objStart.view, objStart.point, objPoint));
        objStart = null;
        fnPreview(null);
    });
    const fnCancel = () => { objStart = null; fnPreview(null); };
    elCanvas.addEventListener("pointercancel", fnCancel);
    elCanvas.addEventListener("lostpointercapture", fnCancel);
    elCanvas.addEventListener("dblclick", () => fnSetView(null));
}
