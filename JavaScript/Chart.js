"use strict";

const modelChartColors = ["#17212b", "#1565c0", "#c62828", "#008577", "#8e44ad", "#b26a00"];

// Цвет привязан к номеру серии, а не к порядку видимых линий.
function modelSeriesColor(strName) {
    const nSeries = Number(strName.replace(/^Series/, ""));
    return modelChartColors[(Number.isInteger(nSeries) && nSeries >= 0 ? nSeries : 0) % modelChartColors.length];
}

function selectModelSeries(arrSeries, setHidden, strGroup) {
    return arrSeries.filter(objSeries => !setHidden.has(objSeries.name) &&
        (strGroup === "time" ? objSeries.field === "J" :
            objSeries.field.startsWith(strGroup) && objSeries.field !== "J"));
}

// Собственный Canvas-рендерер, без внешних библиотек.
function drawModelChart(elCanvas, arrSeries) {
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
    const arrPoints = arrSeries.flatMap(objSeries => objSeries.points).filter(p => Number.isFinite(p.y));
    if (!arrPoints.length || nWidth < 100 || nHeight < 100) return;
    const fXmax = arrPoints.reduce((fMax, p) => Math.max(fMax, p.x), 0.001);
    const fYmin = arrPoints.reduce((fMin, p) => Math.min(fMin, p.y), 0);
    const fYmax = arrPoints.reduce((fMax, p) => Math.max(fMax, p.y), fYmin + 0.001);
    const nLeft = 58, nTop = 20, nPlotW = nWidth - 75, nPlotH = nHeight - 65;
    const fnX = x => nLeft + x / fXmax * nPlotW;
    const fnY = y => nTop + (fYmax - y) / (fYmax - fYmin) * nPlotH;
    objCtx.font = "11px sans-serif";
    for (let n = 0; n <= 5; n++) {
        const y = nTop + nPlotH * n / 5;
        objCtx.strokeStyle = "#dce2e8";
        objCtx.beginPath(); objCtx.moveTo(nLeft, y); objCtx.lineTo(nLeft + nPlotW, y); objCtx.stroke();
        objCtx.fillStyle = "#263b50";
        objCtx.fillText((fYmax - (fYmax - fYmin) * n / 5).toFixed(2), 3, y + 4);
        objCtx.fillText((fXmax * n / 5).toFixed(2), nLeft + nPlotW * n / 5 - 10, nTop + nPlotH + 16);
    }
    objCtx.fillText("t, с", nWidth - 35, nHeight - 5);
    arrSeries.forEach(objSeries => {
        objCtx.strokeStyle = modelSeriesColor(objSeries.name);
        objCtx.lineWidth = 1.5;
        objCtx.beginPath();
        let bStarted = false;
        for (const objPoint of objSeries.points) {
            if (!Number.isFinite(objPoint.y)) { bStarted = false; continue; }
            if (bStarted) objCtx.lineTo(fnX(objPoint.x), fnY(objPoint.y));
            else objCtx.moveTo(fnX(objPoint.x), fnY(objPoint.y));
            bStarted = true;
        }
        objCtx.stroke();
    });
}
