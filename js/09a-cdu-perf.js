// ─────────────────────────────────────────────────────────────
// 09a-cdu-perf.js — CDU 의 자료 조각(09b-cdu-screens.js 에서 떼어 냈다 · 그 클로저 바깥에 기대지 않는 것만)
//   ① 성능 엔진(PERF — AS-565 성능표 · 보간 · SIM 이 쓰는 토크 ↔ 상승률 · 호버 토크 · Vy · MTA · 무게 · Bell 206 대체)
//   ② 홈 화면 단추 그림(SVG)
// 09b 는 CDU_PERF · CDU_HOME_BUTTONS 를 받아 제 클로저 이름으로 쓴다(밖으로 내보내는 window.perf* 는 그대로 09b 가).
// ─────────────────────────────────────────────────────────────
const CDU_PERF = (function () {
    // --- EXACT EXCEL PERF DATA ENGINE ---
    // 무게 — 흰수리(KUH-1CG)는 통상 최초 이륙중량 18,300lb(운용 · 사용자). 넣은 무게는 그때 실은 연료의 무게이고
    //   지금 총중량은 그 뒤 탄 연료만큼 준다(걸이 'perfGw' — 18-system.js). S-92 · KA-32 · 팬더는 이 무게를 16,000lb 기준 눈금으로만 쓴다
    //   (제 W&B 의 총중량 비율을 그 위에 얹는다 — 09a perfModAdd)
    const PERF_WT0 = acExact('aw189') ? 18300 : 16000;
    let perfData = { alt: "0", temp: "20", weight: String(PERF_WT0), vs: "0" };
    let perfResults = { oge: "0.0", ige: "0.0", oge_gonogo: "0.0", ige_gonogo: "0.0", mta30: "0.0", mta10: "0.0", mta25: "0.0", vy: "0.0", vsTq: "0.0", outOfLimits: false };

    // ── AS-565 성능 데이터·보간 (내부 전용) ─────────────────────────────
    // 성능표 11종과 보간 함수 3종은 calculatePerformance()만 쓰는데 전역에 노출돼
    // 있었다. IIFE로 감싸 밖으로 내보내는 이름을 calculatePerformance 하나로 줄인다.
    // (perfData·perfResults는 화면 렌더에서 읽고 쓰므로 바깥에 남긴다)
    let calculatePerformance;
    // SIM 모드(14-simmode.js)가 쓰는 성능 접근자 — 아래 IIFE 안에서 채운다
    let perfTqForVs, perfVsForTq, perfHoverTq, perfVy, perfMta, perfWeightLb, perfMtaAt, perfHovAt, perfHovAtCond, perfGwNow;
    (function () {
    // Vy Tables
    const vyTemps = [-32, -20, -10, 0, 10, 20, 30, 40];
    const vyWeights = [16000, 18000, 19200];
    const vyData = [
        [72.0, 71.8, 71.0, 70.8, 70.7, 70.3, 70.1, 70.0],
        [75.8, 75.3, 74.9, 74.3, 74.0, 73.5, 73.2, 72.8],
        [77.2, 77.0, 76.8, 76.0, 75.8, 75.0, 74.6, 74.0]
    ];

    // Climb/Descent TQ Tables
    const vsRates = [0, 500, 1000, 1500, 2000, 2500, 3000];
    const vsWeights = [16000, 18000, 20000];
    const climbData = [
        [0, 12.2, 24.8, 36.9, 49.2, 61.3, 73.9],
        [0, 13.8, 28.0, 41.5, 55.3, 69.2, 83.4],
        [0, 15.2, 30.8, 46.1, 61.3, 76.6, 93.6]
    ];
    const descentData = [
        [0, 11.0, 22.0, 33.0, 43.8, 54.9, 65.8],
        [0, 12.2, 24.0, 37.0, 49.2, 61.6, 74.0],   // 18,000lb · 1,000fpm 강하 24%(교범 4.4 예제 — 예전 22.4 는 옮겨 적다 틀린 값)
        [0, 13.8, 27.2, 41.0, 54.8, 68.5, 82.2]
    ];

    const igeOgeMap = [
        [70, 64.5], [71, 65.5], [72, 66], [73, 67], [74, 68], [75, 68.5], [76, 69.5], [77, 70], [78, 71], [79, 72],
        [80, 73], [81, 73.5], [82, 74.5], [83, 75], [84, 76], [85, 77], [86, 78], [87, 78.5], [88, 79.5], [89, 80],
        [90, 81], [91, 82], [92, 82.5], [93, 83.5], [94, 84.5], [95, 85], [96, 86], [97, 86.5], [98, 87.5], [99, 88.5],
        [100, 89], [101, 90], [102, 91], [103, 92], [104, 92.5], [105, 93.5], [106, 94], [107, 95], [108, 96],
        [109, 96.5], [110, 97.5], [111, 98], [112, 99], [113, 100], [114, 101]
    ];

    const oge19200_data = [
        [94, 94, 95, 95.5, 96, 97, 97.5, 98.5, 99, 100],          
        [95, 95.5, 96, 97, 97.5, 98.5, 99, 100, 101, 102],        
        [96, 97, 97.5, 98.5, 99, 100, 101, 102, 103, 104],        
        [97.5, 98.5, 99, 100, 101, 102, 103, 104, 105, 106],      
        [99, 100, 101, 102, 103, 104, 105, 106, 107, 108],        
        [101, 102, 103, 104, 105, 106, 107, 108, 110, 111.5],     
        [103, 104, 105, 106, 107, 108, 110, 111.5, 112.5, 114.5]  
    ];

    const oge16000_data = [
        [75.5, 75.5, 76, 76, 76.5, 76.5, 77, 77.5, 77.5, 78],     
        [76, 76.5, 76.5, 77, 77, 77.5, 77.5, 78.5, 78.5, 79],     
        [77, 77, 77.5, 78, 78.5, 78.5, 78.5, 79, 79.5, 80],       
        [78, 78.5, 78.5, 79, 79.5, 80, 80, 80.5, 81, 81.5],       
        [79, 79.5, 80, 80.5, 80.5, 81, 81.5, 82, 82.5, 83],       
        [80, 80.5, 81, 81.5, 82, 82.5, 83, 83.5, 84, 84.5],       
        [81.5, 82, 82.5, 83, 83.5, 84, 84.5, 85, 85.5, 86]        
    ];

    const mta30_data = [
        [129,129,130,131,131,131,132,132,133,133,134,134,135,135,136,136,137,137,136,135,133,132,131,129,128,127,125,123,121,120,118,115,114,112,110,107,105,103],
        [125,125,126,126,127,127,127,128,128,129,129,130,130,131,131,131,132,132,131,131,129,128,127,126,124,123,121,118,117,115,115,112,110,109,106,104,102,100],
        [120,120,121,121,122,122,123,123,124,124,124,125,125,126,126,126,127,127,127,125,124,123,121,120,119,117,116,114,113,111,110,107,105,104,102,100,97,96],
        [116,116,117,117,118,118,119,119,119,120,120,121,121,121,122,122,123,123,122,121,120,119,117,116,114,113,112,110,109,107,105,103,102,100,99,96,94,92],
        [111,112,112,113,113,113,114,114,115,115,115,116,117,117,117,118,118,119,117,116,115,114,112,111,111,109,108,106,105,103,101,99,97,96,94,92,90,88],
        [108,108,109,109,109,110,110,111,111,111,112,112,112,113,113,113,114,114,113,112,111,110,109,108,106,105,103,102,101,99,97,95,94,92,90,88,86,85],
        [103,104,104,105,105,105,106,106,107,107,107,108,108,109,109,109,109,110,109,108,107,105,104,103,102,101,99,97,96,95,93,91,90,89,87,84,81,81],
        [100,100,100,101,101,102,102,102,103,103,103,104,104,104,105,105,105,105,105,103,103,101,100,99,98,97,95,93,93,91,89,88,86,85,83,81,79,78],
        [96,97,97,97,97,98,98,99,99,99,100,100,100,101,101,101,102,102,101,99,98,97,96,95,94,93,91,90,89,87,87,84,83,81,79,77,76,75],
        [92,93,93,93,94,94,95,95,95,95,96,96,96,96,97,97,97,97,97,95,95,93,92,91,90,89,88,86,85,84,82,81,79,78,76,75,74],
        [89,89,90,90,90,91,91,91,91,92,92,92,93,93,93,93,94,93,92,91,91,89,89,88,86,85,84,83,81,80,78,77,75,74,73,72],
        [86,86,86,87,87,87,87,88,88,88,89,89,89,89,89,90,90,89,89,87,86,85,85,84,83,82,80,79,77,76,75,74,72,71,70],
        [82,83,83,83,83,84,84,84,84,85,85,85,85,85,86,86,87,86,85,84,83,82,81,80,79,78,77,75,74,73,71,71,69,68],
        [79,79,80,80,80,80,81,81,81,81,81,82,82,82,83,83,83,82,81,80,79,79,78,77,76,75,74,72,71,70,69,67,66],
        [76,76,76,76,77,77,77,77,78,78,78,78,79,79,79,79,79,79,78,77,76,75,74,73,72,71,70,69,68,66,66,65]
    ];

    function interpolate1D(x, x0, x1, y0, y1) {
        if (x1 === x0) return y0;
        return y0 + (x - x0) * (y1 - y0) / (x1 - x0);
    }

    function interpolate2D(xArr, yArr, data2D, xVal, yVal) {
        let x0 = 0, x1 = 1;
        for (let i = 0; i < xArr.length - 1; i++) {
            if (xVal >= xArr[i] && xVal <= xArr[i+1]) { x0 = i; x1 = i+1; break; }
        }
        if (xVal < xArr[0]) { x0 = 0; x1 = 1; }
        if (xVal > xArr[xArr.length-1]) { x0 = xArr.length-2; x1 = xArr.length-1; }

        let y0 = 0, y1 = 1;
        for (let j = 0; j < yArr.length - 1; j++) {
            if (yVal >= yArr[j] && yVal <= yArr[j+1]) { y0 = j; y1 = j+1; break; }
        }
        if (yVal < yArr[0]) { y0 = 0; y1 = 1; }
        if (yVal > yArr[yArr.length-1]) { y0 = yArr.length-2; y1 = yArr.length-1; }

        let valY0 = interpolate1D(xVal, xArr[x0], xArr[x1], data2D[y0][x0], data2D[y0][x1]);
        let valY1 = interpolate1D(xVal, xArr[x0], xArr[x1], data2D[y1][x0], data2D[y1][x1]);
        return interpolate1D(yVal, yArr[y0], yArr[y1], valY0, valY1);
    }

    function getOgeVal(dataArray, altIdx, tempIdx) {
        let a0 = Math.floor(altIdx); let a1 = Math.ceil(altIdx);
        let t0 = Math.floor(tempIdx); let t1 = Math.ceil(tempIdx);
        let aFrac = altIdx - a0; let tFrac = tempIdx - t0;

        let val00 = dataArray[a0][t0]; let val01 = dataArray[a0][t1];
        let val10 = dataArray[a1][t0]; let val11 = dataArray[a1][t1];

        let val0 = interpolate1D(tFrac, 0, 1, val00, val01);
        let val1 = interpolate1D(tFrac, 0, 1, val10, val11);
        return interpolate1D(aFrac, 0, 1, val0, val1);
    }

    // MTA(30) 표 — 고도(ft)·온도(°C) 에서 쓸 수 있는 최대 토크(%).
    // strict 이면 표 밖(고고도·고온)은 null — PERF 화면은 N/A 로 적는다.
    // 아니면 그 줄의 마지막 칸(표가 끝나는 온도)으로 붙든다 — 비행 모델용.
    function mta30At(alt, temp, strict) {
        const cAlt = clamp(alt, 0, 14000);
        const cTemp = clamp(temp, -34, 40);
        const altIdx = cAlt / 1000, a0 = Math.floor(altIdx), a1 = Math.ceil(altIdx);
        const tempIdx = (cTemp + 34) / 2, t0 = Math.floor(tempIdx), t1 = Math.ceil(tempIdx);
        const cell = (r, c) => {
            const row = mta30_data[r];
            if (!row) return null;
            if (c < row.length) return row[c];
            return strict ? null : row[row.length - 1];
        };
        const v00 = cell(a0, t0), v01 = cell(a0, t1), v10 = cell(a1, t0), v11 = cell(a1, t1);
        if (v00 == null || v01 == null || v10 == null || v11 == null) return null;
        const r0 = interpolate1D(tempIdx - t0, 0, 1, v00, v01);
        const r1 = interpolate1D(tempIdx - t0, 0, 1, v10, v11);
        return interpolate1D(altIdx - a0, 0, 1, r0, r1);
    }

    // 지금 총중량(lb) — PERF 에 넣은 무게에서 걸이 'perfGw'(18-system.js — 흰수리만 탄 연료를 뺀다)
    const _gw = () => appHookPipe('perfGw', parseFloat(perfData.weight) || PERF_WT0);
    // IGE 호버 토크 — OGE 에서 표로(표 밖은 1:1 로 늘인다)
    function getIGEfromOGE(targetOGE) {
        let ige = 0;
        for (let i = 0; i < igeOgeMap.length - 1; i++) {
            if (targetOGE >= igeOgeMap[i][0] && targetOGE <= igeOgeMap[i+1][0]) {
                ige = interpolate1D(targetOGE, igeOgeMap[i][0], igeOgeMap[i+1][0], igeOgeMap[i][1], igeOgeMap[i+1][1]);
                break;
            }
        }
        if (targetOGE < igeOgeMap[0][0]) ige = igeOgeMap[0][1] - (igeOgeMap[0][0] - targetOGE);
        if (targetOGE > igeOgeMap[igeOgeMap.length-1][0]) ige = igeOgeMap[igeOgeMap.length-1][1] + (targetOGE - igeOgeMap[igeOgeMap.length-1][0]);
        return ige;
    }
    // 호버 토크(%) — 고도 · 온도 · 무게(PERF 화면 · SIM · MAX GW 되짚기가 같은 셈을 쓴다 · perfData 를 건드리지 않는다)
    //   oge · ige — 그 무게 · ogeGo · igeGo — 19,200lb(Go/No-Go)
    function _hovAt(alt, temp, wt) {
        const cAlt = clamp(alt, 0, 14000), cTemp = clamp(temp, -34, 40);
        const oAltIdx = clamp(cAlt / 1000, 0, 6), oTempIdx = clamp((cTemp - (-10)) / 5, 0, 9);
        const oge16k = getOgeVal(oge16000_data, oAltIdx, oTempIdx), oge19k = getOgeVal(oge19200_data, oAltIdx, oTempIdx);
        const oge = interpolate1D((wt - 16000) / (19200 - 16000), 0, 1, oge16k, oge19k);
        return { oge, ige: getIGEfromOGE(oge), ogeGo: oge19k, igeGo: getIGEfromOGE(oge19k) };
    }
    const _vyAt = (temp, wt) => interpolate2D(vyTemps, vyWeights, vyData, clamp(temp, -34, 40), wt);

    calculatePerformance = function() {
        let alt = parseFloat(perfData.alt) || 0;
        let temp = parseFloat(perfData.temp) || 0;
        let wt = _gw();
        let vs = parseFloat(perfData.vs) || 0;

        // 경고 검증 로직 추가
        perfResults.outOfLimits = (alt > 14000 || temp > 40 || temp < -34);

        let cAlt = clamp(alt, 0, 14000);
        let cTemp = clamp(temp, -34, 40);

        // 1. MTA
        const mta30 = mta30At(cAlt, cTemp, true);
        if (mta30 != null) {
            perfResults.mta30 = mta30.toFixed(1);
            // 한 엔진 10분 · 2.5분 — 걸이 'perfMtaK'(흰수리 — 교범 표의 30분 대비 비 · 36e-kuhflm.js) · 없으면 +7 · +11
            const k = appHookPipe('perfMtaK', null, cAlt, cTemp);
            perfResults.mta10 = (k ? mta30 * k.k10 : mta30 + 7).toFixed(1);
            perfResults.mta25 = (k ? mta30 * k.k25 : mta30 + 11).toFixed(1);
        } else {
            perfResults.mta30 = "N/A"; perfResults.mta10 = "N/A"; perfResults.mta25 = "N/A";
        }

        // 2. OGE · 3. IGE(지금 총중량) · Go/No-Go(19,200lb)
        const H = _hovAt(cAlt, cTemp, wt);
        perfResults.oge = H.oge.toFixed(1);
        perfResults.oge_gonogo = H.ogeGo.toFixed(1);
        perfResults.ige = H.ige.toFixed(1);
        perfResults.ige_gonogo = H.igeGo.toFixed(1);

        // 4. Vy
        perfResults.vy = _vyAt(cTemp, wt).toFixed(1);

        // 5. VS Torque Margin
        let absVs = Math.abs(vs);
        let vsTqCalc = 0;
        if (vs > 0) {
            vsTqCalc = interpolate2D(vsRates, vsWeights, climbData, absVs, wt);
            perfResults.vsTq = "+" + vsTqCalc.toFixed(1);
        } else if (vs < 0) {
            vsTqCalc = interpolate2D(vsRates, vsWeights, descentData, absVs, wt);
            perfResults.vsTq = "-" + vsTqCalc.toFixed(1);
        } else {
            perfResults.vsTq = "0.0";
        }
    };

    // ── SIM 모드용: 성능표를 그대로 쓰는 토크 ↔ 상승률 변환 ──
    // PERF 화면이 보여 주는 바로 그 표(상승·강하 토크 증분)를 비행 모델이 쓴다.
    // 그래야 계기에 뜨는 기준 토크와 실제 오르내림이 어긋나지 않는다.
    const _awTqVs = function (vsFpm, wt = _gw()) {
        const a = Math.abs(vsFpm);
        if (!(a > 0)) return 0;
        const d = interpolate2D(vsRates, vsWeights, vsFpm > 0 ? climbData : descentData, a, wt);
        return vsFpm > 0 ? d : -d;
    };
    // 위의 역 — 남는 토크가 얼마면 몇 fpm 인가(표가 단조라 이분법으로 되짚는다)
    const _awVsTq = function (dTq) {
        if (!(Math.abs(dTq) > 0.01)) return 0;
        let lo = 0, hi = Math.sign(dTq) * 3000;
        const wt = _gw();
        for (let i = 0; i < 40; i++) {
            const mid = (lo + hi) / 2;
            if (Math.abs(_awTqVs(mid, wt)) < Math.abs(dTq)) lo = mid; else hi = mid;
        }
        return (lo + hi) / 2;
    };
    // 최대상승속도 Vy(kt) — 같은 토크로 가장 잘 오르는 속도
    // (계기·비행 모델이 매 프레임 부르므로 입력이 그대로면 다시 셈하지 않는다)
    let _vyKey = '', _vyVal = null;
    const _awVy = function () {
        const wt = _gw(), key = perfData.temp + '/' + Math.round(wt);
        if (key === _vyKey) return _vyVal;
        const v = _vyAt(parseFloat(perfData.temp) || 0, wt);
        _vyKey = key;
        _vyVal = Number.isFinite(v) ? Math.round(v * 10) / 10 : null;
        return _vyVal;
    };
    // 그날의 MTA(%) — PERF 의 MTA(30) 표. PERF 에 넣은 고도·온도가 그날의 기준이고,
    // 다른 고도에서는 그 온도에서 표준 기온감률(2°C/1000ft)로 셈한 온도를 쓴다.
    // 그래서 PERF 고도에서는 PERF 화면의 MTA(30) 와 같고, 올라갈수록 줄어든다.
    // 고도를 주지 않으면 PERF 고도에서의 값이다.
    const MTA_LAPSE = 2;          // °C / 1000ft
    let _mtaKey = '', _mtaVal = null;
    const _awMta = function (altFt) {
        const a0 = parseFloat(perfData.alt) || 0;
        const t0 = parseFloat(perfData.temp);
        const tRef = Number.isFinite(t0) ? t0 : 15;
        const alt = Number.isFinite(altFt) ? Math.max(0, altFt) : a0;
        const key = a0 + '/' + tRef + '/' + Math.round(alt / 10);
        if (key === _mtaKey) return _mtaVal;
        _mtaKey = key;
        _mtaVal = mta30At(alt, tRef - MTA_LAPSE * (alt - a0) / 1000, false);
        return _mtaVal;
    };
    // 지금 총중량(lb) — SIM 의 상승·강하율이 무게에 반비례한다(남는 동력 ÷ 무게)
    const _awWt = _gw;
    perfMtaAt = (a, t) => mta30At(a, t, false);   // 아무 고도 · 온도의 MTA(30) — PERF OEI 근사(perfExt)
    // 제자리 호버에 필요한 토크(%) — 지면효과 안(IGE)·밖(OGE)
    // 매 프레임 불리므로(계기·비행 모델) 입력이 그대로면 셈을 다시 하지 않는다.
    let _hovCache = null, _hovKey = '';
    //   (무게는 1lb 단위로 다시 셈한다 — 연료가 타며 천천히 준다)
    const _awHov = function () {
        const wt = Math.round(_gw()), key = perfData.alt + '/' + perfData.temp + '/' + wt;
        if (_hovCache && key === _hovKey) return _hovCache;
        const H = _hovAt(parseFloat(perfData.alt) || 0, parseFloat(perfData.temp) || 0, wt);
        const r1 = v => Math.round(v * 10) / 10;   // PERF 화면(소수 한 자리)과 같은 값
        _hovKey = key;
        _hovCache = { oge: Number.isFinite(H.oge) ? r1(H.oge) : null,
                      ige: Number.isFinite(H.ige) ? r1(H.ige) : null,
                      wt };
        return _hovCache;
    };
    // 아무 무게의 호버 토크(지금 PERF 고도 · 온도) — PERF MAX GW 되짚기(09h)
    perfHovAt = wt => _hovAt(parseFloat(perfData.alt) || 0, parseFloat(perfData.temp) || 0, wt);
    perfHovAtCond = (alt, temp, wt) => _hovAt(alt, temp, wt);   // 아무 고도 · 온도 · 무게(교범 3.2 오토 강하율의 기준 조건 — 01-state.js kuhAutoRod)
    perfGwNow = _gw;
    // ── Bell 206B-3 — 흰수리 성능표 대신 01-state.js B206P 의 단발 성능 ──
    // 기온은 PERF 의 기온(그 고도 기준)에서 표준 감률로 지금 고도까지 옮긴다. 무게는 3,000lb.
    // (CDU 가 없는 기체라 PERF 화면 없이 지금 고도에서 바로 셈한다)
    const _b2 = () => acB206();
    const _b2Oat = alt => { const t0 = parseFloat(perfData.temp), a0 = parseFloat(perfData.alt) || 0;
                            return (Number.isFinite(t0) ? t0 : 15) - 2 * (alt - a0) / 1000; };
    const _b2Da = altFt => { const a = Number.isFinite(altFt) ? Math.max(0, altFt) : Math.max(0, S.alt || 0); return densityAltFt(a, _b2Oat(a)); };
    // 총중량(lb) — Bell W&B(25-b206panel.js b206GrossWt · 연료가 타면 준다), 없으면 3,000lb
    const _b2Wt = () => { try { const w = typeof b206GrossWt === 'function' ? b206GrossWt() : NaN; return Number.isFinite(w) && w > 1000 ? w : B206P.wt; } catch (e) { return B206P.wt; } };
    // 기종마다 고르는 것은 여기 한 곳에서 — 흰수리(AW) 성능표가 기본, Bell 206 은 B206P, 팬더 · KA-32 · S-92 의 Vy 는 TUNE 표(최적화 2 —
    //   예전에는 흰수리 함수를 덮어쓰고 그 위에 다시 덮어썼다). 총중량 · 하중 보정은 아래 perfModAdd(기종 · 임무 파일이 등록).
    const _vyTune = { as565: 'as565Perf', ka32: 'ka32Perf', s92: 's92Perf' };   // 팬더 — 비행교범 Vy 75kt · KA-32 65kt · S-92 80kt
    perfHoverTq = function () {
        if (!_b2()) return _awHov();
        const k = Math.pow(_b2Wt() / 3000, 1.5) * (1 + 0.015 * Math.max(-3000, _b2Da()) / 1000);   // 무게^1.5 · 밀도고도
        return { oge: B206P.hovOge * k, ige: B206P.hovIge * k, wt: 16000 * _b2Wt() / 3000 };
    };
    perfVy = function () {
        if (_b2()) return B206P.vy;
        for (const k in _vyTune) if (acIs(k)) return TUNE[_vyTune[k]].vy;
        return _awVy();
    };
    perfMta = function (altFt) {
        if (!_b2()) return _awMta(altFt);
        const da = _b2Da(altFt);
        return Math.max(0, B206P.mtaMax - B206P.mtaPerKft * Math.max(0, da - B206P.mtaFlatDa) / 1000);
    };
    perfTqForVs = function (vs) { return _b2() ? (vs > 0 ? vs / B206P.fpmUp : vs / B206P.fpmDn) : _awTqVs(vs); };
    perfVsForTq = function (d) { return _b2() ? (d > 0 ? d * B206P.fpmUp : d * B206P.fpmDn) : _awVsTq(d); };
    // SIM 의 무게 보정 · 자동회전 NR 표는 흰수리 무게(lb) 눈금이라, 같은 비율의 흰수리 무게로 넘긴다
    perfWeightLb = function () { return _b2() ? 16000 * _b2Wt() / 3000 : _awWt(); };
    })();
    return { perfData, perfResults, calculatePerformance, perfTqForVs, perfVsForTq, perfHoverTq, perfVy, perfMta, perfWeightLb, perfMtaAt, perfHovAt, perfHovAtCond, perfGwNow, PERF_WT0 };
})();
// ── 성능 보정 등록(최적화 2) — 기종 · 임무 파일은 perfHoverTq · perfWeightLb 를 덮어쓰지 않고 보정만 넣는다(등록한 차례대로).
//   perfModAdd(이름, { wt: w => 새 무게(lb), hov: (p, w) => 새 호버 토크 { oge, ige, wt } })
//   hov 의 w 는 그 보정 앞까지의 무게(호이스트 하중이 팬더 총중량 위에 얹힌다). 같은 이름이면 바꿔 낀다.
//   (예전에는 48c 팬더 → 68-wb → 56-mission 이 차례로 window.perf* 를 감쌌다 — 파일 순서가 바뀌면 값이 조용히 달라졌다)
const _perfMods = [];
function perfModAdd(key, m) {
  const i = _perfMods.findIndex(x => x.key === key), v = Object.assign({ key }, m);
  if (i >= 0) _perfMods[i] = v; else _perfMods.push(v);
}
function _perfWtMod(w) { for (const m of _perfMods) if (m.wt) w = m.wt(w); return w; }
function _perfHovMod(p, w) { for (const m of _perfMods) { if (p && m.hov) p = m.hov(p, w); if (m.wt) w = m.wt(w); } return p; }
// ── 무게 · 무게중심(W&B) 셈 하나(단순화 19) — 팬더(48c panWb) · S-92 · KA-32(68-wb acWb)가 저마다의 표로 부른다(예전에는 팬더가 사본을 따로 두었다)
//   W — { empty · person · mtow(kg) · arm: { empty, crew, pax, cargo, fuel }(팔 길이 m) · cgFwd · cgAft } · L — { crew · pax(사람 수) · cargo(kg) } · fuel(kg)
//   G — 총중량을 따로 셌으면(S-92 MFD AGW) { gw, mtow } — 빈 무게는 그 나머지
function wbCalc(W, L, fuel, G) {
  const crew = L.crew * W.person, pax = L.pax * W.person, cargo = L.cargo, A = W.arm;
  const gw = G ? G.gw : W.empty + crew + pax + cargo + fuel, empty = G ? gw - crew - pax - cargo - fuel : W.empty, mtow = G ? G.mtow : W.mtow;
  const cg = (empty * A.empty + crew * A.crew + pax * A.pax + cargo * A.cargo + fuel * A.fuel) / gw;
  return { gw, cg, fuel, crew, pax, cargo, empty, mtow, over: gw > mtow, cgOk: cg >= W.cgFwd && cg <= W.cgAft };
}
const CDU_HOME_BUTTONS = (function () {
    // --- High-fidelity SVG Icons ---
    const homeButtons = [
        /* Row 1 */
        /* Weather — sun + cloud + rain */
        { id: 'weather', text: 'Windy', icon: '<svg viewBox="0 0 100 100"><circle cx="38" cy="38" r="16" fill="#ffcc00"/><ellipse cx="55" cy="54" rx="22" ry="14" fill="#bdbdbd"/><ellipse cx="38" cy="54" rx="16" ry="13" fill="#e0e0e0"/><line x1="44" y1="70" x2="40" y2="82" stroke="#42a5f5" stroke-width="3" stroke-linecap="round"/><line x1="55" y1="70" x2="51" y2="82" stroke="#42a5f5" stroke-width="3" stroke-linecap="round"/><line x1="66" y1="70" x2="62" y2="82" stroke="#42a5f5" stroke-width="3" stroke-linecap="round"/></svg>' },
        /* 저고도 날씨 — helicopter */
        { id: 'directTo', text: '저고도<br>날씨', icon: '<svg viewBox="0 0 100 100"><line x1="14" y1="24" x2="86" y2="24" stroke="#00e5ff" stroke-width="5" stroke-linecap="round"/><line x1="50" y1="24" x2="50" y2="36" stroke="#00e5ff" stroke-width="4"/><ellipse cx="46" cy="52" rx="26" ry="14" fill="none" stroke="#00e5ff" stroke-width="5"/><path d="M72 50 L90 54 L90 62 L58 62" fill="none" stroke="#00e5ff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><line x1="88" y1="46" x2="88" y2="60" stroke="#00e5ff" stroke-width="4" stroke-linecap="round"/><line x1="32" y1="66" x2="32" y2="74" stroke="#00e5ff" stroke-width="4"/><line x1="60" y1="66" x2="60" y2="74" stroke="#00e5ff" stroke-width="4"/><line x1="24" y1="74" x2="68" y2="74" stroke="#00e5ff" stroke-width="4" stroke-linecap="round"/></svg>' },
        /* CCTV — BADA/Park 선택 (video camera) */
        { id: 'cctv', text: 'CCTV', icon: '<svg viewBox="0 0 100 100"><rect x="10" y="30" width="55" height="40" rx="5" fill="none" stroke="#00e5ff" stroke-width="5"/><polygon points="65,40 88,28 88,72 65,60" fill="#00e5ff"/><circle cx="35" cy="50" r="10" fill="none" stroke="#00e5ff" stroke-width="4"/><circle cx="35" cy="50" r="4" fill="#00e5ff"/><path d="M10 78 Q50 90 90 78" fill="none" stroke="#00e5ff" stroke-width="3" stroke-dasharray="4,3"/></svg>' },
        /* PERF — colored bar chart */
        { id: 'metar', text: 'METAR/<br>TAF', icon: '<svg viewBox="0 0 100 100"><line x1="15" y1="35" x2="65" y2="35" stroke="#29b6f6" stroke-width="6" stroke-linecap="round"/><polygon points="60,25 78,35 60,45" fill="#29b6f6"/><line x1="15" y1="55" x2="55" y2="55" stroke="#29b6f6" stroke-width="6" stroke-linecap="round"/><polygon points="50,45 68,55 50,65" fill="#29b6f6"/><rect x="78" y="18" width="8" height="42" rx="4" fill="none" stroke="#ef5350" stroke-width="3"/><rect x="79.5" y="40" width="5" height="22" rx="2.5" fill="#ef5350"/><circle cx="82" cy="66" r="7" fill="#ef5350"/></svg>' },
        /* Row 2 */
        /* METAR/TAF — wind arrows + thermometer */
        { id: 'perf', text: 'PERF', icon: '<svg viewBox="0 0 100 100"><line x1="18" y1="15" x2="18" y2="82" stroke="#fff" stroke-width="4"/><line x1="18" y1="82" x2="88" y2="82" stroke="#fff" stroke-width="4"/><rect x="26" y="48" width="15" height="34" rx="2" fill="#e91e63"/><rect x="48" y="28" width="15" height="54" rx="2" fill="#00e5ff"/><rect x="70" y="38" width="15" height="44" rx="2" fill="#e91e63"/></svg>' },
        /* Charts — bar chart with colored bars */
        { id: 'charts', text: 'Charts', icon: '<svg viewBox="0 0 100 100"><rect x="20" y="10" width="60" height="80" rx="4" fill="#0a0a0a" stroke="#00e5ff" stroke-width="4"/><circle cx="50" cy="50" r="19" fill="none" stroke="#00e5ff" stroke-width="2.5"/><line x1="50" y1="28" x2="50" y2="72" stroke="#00e5ff" stroke-width="1.5"/><line x1="28" y1="50" x2="72" y2="50" stroke="#00e5ff" stroke-width="1.5"/><rect x="45" y="40" width="10" height="26" rx="1.5" transform="rotate(35 50 53)" fill="#fff" stroke="#fff" stroke-width="1"/><path d="M30 82 L50 53 L74 22" fill="none" stroke="#ff1744" stroke-width="2.5" stroke-dasharray="5,3"/><polygon points="74,22 66,26 71,31" fill="#ff1744"/></svg>' },
        /* NOTAM — yellow warning triangle + NOTAM text */
        { id: 'notam', text: 'NOTAM', icon: '<svg viewBox="0 0 100 100"><polygon points="50,10 95,88 5,88" fill="none" stroke="#f5c518" stroke-width="6"/><polygon points="50,10 95,88 5,88" fill="#1a1500"/><text x="50" y="66" font-size="22" font-weight="bold" text-anchor="middle" fill="#f5c518" font-family="monospace">!</text><text x="50" y="84" font-size="12" font-weight="bold" text-anchor="middle" fill="#f5c518" font-family="monospace">NOTAM</text></svg>' },
        /* Services — headphone */
        { id: 'serv', text: 'Services', icon: '<svg viewBox="0 0 100 100"><path d="M22 52 C22 28, 78 28, 78 52" fill="none" stroke="#00e5ff" stroke-width="6"/><rect x="14" y="50" width="14" height="24" rx="6" fill="#00e5ff"/><rect x="72" y="50" width="14" height="24" rx="6" fill="#00e5ff"/><path d="M78 68 C78 80, 62 85, 50 85" fill="none" stroke="#00e5ff" stroke-width="4"/></svg>' },
        /* Row 3 */
        /* Aircraft Systems — monitor screen */
        { id: 'sys', text: 'Track &<br>Point', icon: '<svg viewBox="0 0 100 100"><polyline points="18,80 42,52 60,64 84,26" fill="none" stroke="#00e5ff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="7,5"/><circle cx="18" cy="80" r="6" fill="#00e5ff"/><circle cx="42" cy="52" r="6" fill="#00e5ff"/><circle cx="60" cy="64" r="6" fill="#00e5ff"/><path d="M84 12 C74 12 70 20 70 26 C70 34 84 44 84 44 C84 44 98 34 98 26 C98 20 94 12 84 12 Z" fill="#ff5252" transform="translate(-8,0)"/><circle cx="76" cy="25" r="4" fill="#fff"/></svg>' },
        /* Flight Plan — dashed waypoint path */
        { id: 'fpl', text: 'Flight Plan', icon: '<svg viewBox="0 0 100 100"><circle cx="18" cy="78" r="6" fill="#00e5ff"/><circle cx="45" cy="45" r="6" fill="#00e5ff"/><circle cx="82" cy="22" r="6" fill="#00e5ff"/><line x1="18" y1="78" x2="45" y2="45" stroke="#00e5ff" stroke-width="4" stroke-dasharray="6,4"/><line x1="45" y1="45" x2="82" y2="22" stroke="#00e5ff" stroke-width="4" stroke-dasharray="6,4"/></svg>' },
        /* PROC — Y-fork cyan */
        { id: 'proc', text: 'PROC', icon: '<svg viewBox="0 0 100 100"><line x1="50" y1="85" x2="50" y2="50" stroke="#00e5ff" stroke-width="6" stroke-linecap="round"/><line x1="50" y1="50" x2="20" y2="20" stroke="#00e5ff" stroke-width="6" stroke-linecap="round"/><line x1="50" y1="50" x2="80" y2="20" stroke="#00e5ff" stroke-width="6" stroke-linecap="round"/><rect x="43" y="70" width="14" height="10" rx="3" fill="#00e5ff"/></svg>' },
        /* VNAV — 강하 경로 */
        { id: 'vnav', text: 'VNAV', icon: '<svg viewBox="0 0 100 100"><line x1="12" y1="18" x2="12" y2="84" stroke="#888" stroke-width="3"/><line x1="12" y1="84" x2="92" y2="84" stroke="#888" stroke-width="3"/><line x1="20" y1="28" x2="82" y2="74" stroke="#ff4dd2" stroke-width="5" stroke-linecap="round"/><circle cx="20" cy="28" r="5" fill="#ff4dd2"/><polygon points="82,74 73,71 77,81" fill="#ff4dd2"/></svg>' },
        /* Row 4 */
        /* Map Settings — green map + red pin */
        { id: 'map', text: 'MAP', icon: '<svg viewBox="0 0 100 100"><rect x="12" y="22" width="76" height="56" rx="4" fill="#2e7d32"/><path d="M12 42 L30 32 L55 48 L76 34 L88 42 L88 78 L12 78Z" fill="#388e3c"/><circle cx="30" cy="35" r="10" fill="#e53935"/><circle cx="30" cy="35" r="5" fill="#fff"/><line x1="30" y1="45" x2="30" y2="56" stroke="#e53935" stroke-width="3"/></svg>' },
        /* Checklist — clipboard + checkmarks */
        { id: 'check', text: 'Checklist', icon: '<svg viewBox="0 0 100 100"><rect x="22" y="14" width="56" height="72" rx="4" fill="none" stroke="#fff" stroke-width="5"/><rect x="36" y="8" width="28" height="12" rx="4" fill="#555"/><polyline points="30,38 38,48 52,28" fill="none" stroke="#00e5ff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><line x1="57" y1="38" x2="70" y2="38" stroke="#aaa" stroke-width="4" stroke-linecap="round"/><polyline points="30,58 38,68 52,48" fill="none" stroke="#00e5ff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><line x1="57" y1="58" x2="70" y2="58" stroke="#aaa" stroke-width="4" stroke-linecap="round"/></svg>' },
        /* Utilities — wrench */
        { id: 'util', text: 'Utilities', icon: '<svg viewBox="0 0 100 100"><path d="M62 22 C75 22, 84 32, 80 44 L48 76 C44 88, 28 88, 22 78 C16 68, 22 54, 34 52 L66 20" fill="none" stroke="#9e9e9e" stroke-width="8" stroke-linecap="round"/><circle cx="34" cy="66" r="8" fill="none" stroke="#9e9e9e" stroke-width="5"/><line x1="72" y1="22" x2="82" y2="12" stroke="#9e9e9e" stroke-width="6" stroke-linecap="round"/></svg>' },
        /* AS-565 Performance — orange trend line */
        /* INFO — 비행장 정보 (control tower + freq) */
        { id: 'afld', text: 'Airport<br>INFO', icon: '<svg viewBox="0 0 100 100"><rect x="42" y="30" width="16" height="52" fill="#00e5ff"/><polygon points="34,30 66,30 58,18 42,18" fill="#00e5ff"/><circle cx="50" cy="12" r="4" fill="#ff5252"/><path d="M62 20 a14 14 0 0 1 10 10" fill="none" stroke="#ffca28" stroke-width="4"/><path d="M38 20 a14 14 0 0 0 -10 10" fill="none" stroke="#ffca28" stroke-width="4"/><rect x="30" y="82" width="40" height="6" fill="#00e5ff"/></svg>' },
        /* Row 5 */
        /* SkyVector — 항공 차트 (지구+경위선) */
        { id: 'skyvector', text: 'SkyVector', icon: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="34" fill="none" stroke="#00e5ff" stroke-width="4"/><ellipse cx="50" cy="50" rx="14" ry="34" fill="none" stroke="#00e5ff" stroke-width="3"/><line x1="16" y1="50" x2="84" y2="50" stroke="#00e5ff" stroke-width="3"/><line x1="50" y1="16" x2="50" y2="84" stroke="#00e5ff" stroke-width="3"/></svg>' },
        /* Tide forecast — 파도 */
        { id: 'tide', text: 'Tide<br>forecast', icon: '<svg viewBox="0 0 100 100"><path d="M8 46 q11 -14 22 0 t22 0 t22 0 t22 0" fill="none" stroke="#29b6f6" stroke-width="5"/><path d="M8 62 q11 -14 22 0 t22 0 t22 0 t22 0" fill="none" stroke="#29b6f6" stroke-width="5"/><path d="M8 78 q11 -14 22 0 t22 0 t22 0 t22 0" fill="none" stroke="#4fc3f7" stroke-width="5"/></svg>' },
        /* ER availability — 응급실 십자 */
        { id: 'eravail', text: 'ER<br>availability', icon: '<svg viewBox="0 0 100 100"><rect x="18" y="18" width="64" height="64" rx="10" fill="none" stroke="#ff5252" stroke-width="5"/><rect x="44" y="30" width="12" height="40" fill="#ff5252"/><rect x="30" y="44" width="40" height="12" fill="#ff5252"/></svg>' },
        /* Wildfire status — 불꽃 */
        { id: 'wildfire', text: 'Wildfire<br>status', icon: '<svg viewBox="0 0 100 100"><path d="M50 12 C58 34 78 40 72 62 C68 82 50 88 40 80 C28 70 34 58 40 52 C40 62 48 64 50 60 C54 52 42 46 50 12 Z" fill="#ff7043" stroke="#ff5722" stroke-width="3"/></svg>' }
    ];
    return homeButtons;
})();
