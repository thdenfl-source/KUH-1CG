// ─────────────────────────────────────────────────────────────
// 09b-cdu-screens.js — CDU 화면들(HOME · PERF · AUDIO · XPDR · CHECKLIST · SETTINGS · 조종장치 · Track & Point · Charts …)
// 09-cdu.js 에서 나눈 조각 — 하나의 닫힌 함수(클로저) 그대로 옮겼다. 09-cdu.js(세션 · 위임) 바로 뒤에 읽힌다.
// 밖에서 쓰는 이름은 맨 끝 '밖으로 공개하는 이름'(window.…)으로만 내보낸다.
// 홈 · Waypoint Info · Aircraft Systems · UBIKAIS · PERF 화면은 js/09h-cdu-home-perf.js, 점검표 · 조종장치는 js/09g-cdu-cl-ctl.js,
// 비행장 정보(Airport INFO)는 js/09i-cdu-afld.js(모두 이보다 먼저 읽힌다).
// ─────────────────────────────────────────────────────────────
(function () {
    // --- State Variables ---
    let currentMode = 'HOME';
    let audioTab = 'COM'; 
    let inputTarget = 'com1';
    let currentInput = "";
    let xpdrInput = "";
    
    // SELCAL State
    let selcalCode = "BCAJ";
    let selcalInput = "";
    
    let hasStartedTyping = false; 
    
    let micSelected = 'COM1'; 
    let monStates = { com1: true, com2: true, uvhf: false, vhffm: true, hf: false, selcal: false, nav1: true, nav2: true, speaker: true, ics: true };
    let clicksState = 'Off'; 
    let icStates = { CoPilot: true, Pilot: true, Crew1: true, Pass: true, Crew2: true, wICS: true, Isolate: false, Loop1: false, Loop2: false, Loop5: false, acp: 2 };   // acp — 이 CDU 가 다루는 음향 제어반(ACP1 기장 · ACP2 부기장 · ACP3 승무원)
    
    let voxState = 'Off';
    let volumes = { com1: 100, com2: 75, uvhf: 90, pb: 100, intercom: 100, vhffm: 100, hf: 100, clicks: 100, nav1: 100, nav2: 100, speaker: 100, vox: 50 };
    
    let freqs = { 
        com1: { act: "118.850", stb: "124.600" }, com2: { act: "126.200", stb: "125.300" },
        uvhf: { act: "115.000", stb: "110.000" }, hf: { act: "7.5423", stb: "11.4570" },
        nav1: { act: "117.80", stb: "113.00", id: "TOP" }, nav2: { act: "115.50", stb: "113.25", id: "STJ" }
    };
    
    let xpdrState = { mode: 'Auto', code: '1234', active: 'XPDR1', adsb: true, flightId: 'KUHC 123' };
    let hfState = { tuning: 'Simplex', emission: 'LSB V', sql: 'SQ3', pwr: 'High' };
    // KUH-1CG FLM 7.15 — 최근(Recent: 활성으로 올라간 COM 10개) · 즐겨찾기(Favorite) · Find 창 · 송신 중(TX) · XPDR IDENT · 알림(MSG)
    let comRecent = lsJson('cduComRecent', []), comFav = lsJson('cduComFav', []);
    if (!Array.isArray(comRecent)) comRecent = [];
    if (!Array.isArray(comFav)) comFav = [];
    let findTab = 'Recent', findTarget = 'com1', txCom = null, xpdrIdentUntil = 0, xpdrAutoT = 0, msgBack = 'HOME';
    const cduMsgs = []; let cduMsgUnseen = 0;
    // Utilities(단위 환산기) 상태 · 자료 — js/09e-cdu-util.js 로 옮겼다

    // --- 성능 엔진(PERF) — js/09a-cdu-perf.js 로 옮겼다(CDU_PERF) · 이름은 그대로 이 클로저에서 쓴다 ---
    const { perfData, perfTqForVs, perfVsForTq, perfHoverTq, perfVy, perfMta, perfWeightLb } = CDU_PERF;   // PERF 화면(perfExt 등)은 09h 가 따로 푼다

    // --- 홈 단추 그림(SVG) — js/09a-cdu-perf.js 로 옮겼다(CDU_HOME_BUTTONS) · 그것을 쓰는 홈 화면은 09h ---

    function switchMode(mode, target = '') {
        if (mode !== currentMode) knobCur = -1;
        currentMode = mode;
        if(target) inputTarget = target;
        
        if (mode === 'PERF_INPUT') {
            // target 없이 들어오면 inputTarget이 COM 쪽 값일 수 있으므로 방어
            if (!(inputTarget in perfData)) inputTarget = 'alt';
            currentInput = String(perfData[inputTarget]);
            hasStartedTyping = false; 
        } else if (mode === 'COM_INPUT') {
            if (!freqs[inputTarget]) inputTarget = 'com1';
            currentInput = freqs[inputTarget].stb.replace(/\./g, '');
            hasStartedTyping = false; 
        } else if (mode === 'XPDR_CODE') {
            xpdrInput = xpdrState.code;
            hasStartedTyping = false;
        } else if (mode === 'SELCAL_INPUT') {
            selcalInput = selcalCode;
            hasStartedTyping = false;
        } else if (mode === 'CHARTS') {
            expandedAirport = null;
        }

        renderContent();
    }

    function switchAudioTab(tab) {
        audioTab = tab;
        renderContent();
    }

    function toggleClicks() {
        clicksState = clicksState === 'Off' ? 'On' : 'Off';
        renderContent();
    }

    function setVoxMode(mode) {
        voxState = mode;
        renderContent();
    }

    // --- Modularized Render Functions ---
    // Waypoint Info · 홈 · Weather · Aircraft Systems · UBIKAIS · PERF 화면 — js/09h-cdu-home-perf.js 로 옮겼다(09b 보다 먼저 읽힌다)

    function renderPerfInputScreen(container, footer, title) {
        let titleText = inputTarget === 'alt' ? 'ALTITUDE' : 
                        (inputTarget === 'temp' ? 'TEMPERATURE' : 
                        (inputTarget === 'vs' ? 'VERTICAL SPEED (FPM)' : 'GROSS WEIGHT'));
        title.innerText = `${titleText} ENTRY`;
        
        let displayVal = !hasStartedTyping ? perfData[inputTarget] : currentInput;
        if (displayVal === "") displayVal = "0";

        container.innerHTML = `<div style="display:flex; flex-direction:column; align-items:center; padding-top:20px;">
            <div class="input-row" style="margin-top:0;">
                <div class="freq-box-main" style="width:150px;">${displayVal}</div>
                <div class="item-btn" style="width:45px; height:45px;" data-act="backspaceInput">⬅<br>Bksp</div>
            </div>
            <div class="numpad-grid" style="margin-top:10px;">
                ${[1,2,3,4,5,6,7,8,9].map(n => `<div class="num-circle" data-act="addInput" data-arg='["${n}"]'>${n}</div>`).join('')}
                <div class="num-circle" data-act="addInput" data-arg='["-"]'>-</div>
                <div class="num-circle" data-act="addInput" data-arg='["0"]'>0</div>
                <div></div>
            </div></div>`;
        
        footer.innerHTML = cduFooter("switchMode('PERF')", `<div class="nav-btn enter-btn-blue" data-act="confirmPerfInput"><span>↩</span>Enter</div>`);
    }

    function renderAudioScreen(container, footer, title) {
        title.innerText = "Audio & Radios";
        
        let audioContent = '';

        if (audioTab === 'COM') {
            audioContent = `
                <div style="display:flex; justify-content:space-between; font-size:7px; color:#888; margin-bottom:5px; padding: 0 60px 0 100px;">
                    <span>Volume</span><span>Control</span>
                </div>
                ${renderAudioRow('COM1', 'com1')} 
                ${renderAudioRow('COM2', 'com2')} 
                ${renderAudioRow('U/VHF', 'uvhf')}
                ${renderIcsRow()}
                ${renderPttRow()}
                <div class="volume-row">
                    <div class="item-btn">▶<br>Playback</div>
                    <div class="wedge-slider" style="grid-column: span 2;" data-act="handleVol" data-on="pointerdown" data-arg='["pb","$event","$el"]'>
                        <span class="wedge-text">${volumes.pb}%</span>
                        <div class="wedge-fill" style="width:${volumes.pb}%"></div>
                    </div>
                    <div style="display:flex; gap:3px;">
                        <button class="item-btn" style="width:30px; height:35px;">|◀</button>
                        <button class="item-btn" style="width:30px; height:35px;">▶|</button>
                    </div>
                </div>
            `;
        } 
        else if (audioTab === 'NAV') {
            audioContent = `
                <div style="display:flex; justify-content:space-between; font-size:7px; color:#ccc; margin-bottom:4px; padding: 0 70px 0 80px;">
                    <span>Volume</span><span>Control</span>
                </div>
                <div style="display: grid; grid-template-columns: 60px 1fr 80px; align-items: center; margin-bottom: 7px; gap: 6px;">
                    <div class="item-btn ${monStates.speaker?'on':''}" data-act="toggleMon" data-arg='["speaker"]'>Speaker<div class="status-line"></div></div>
                    <div class="wedge-slider" data-act="handleVol" data-on="pointerdown" data-arg='["speaker","$event","$el"]'>
                        <span class="wedge-text">${volumes.speaker}%</span>
                        <div class="wedge-fill" style="width:${volumes.speaker}%"></div>
                    </div>
                    <div></div>
                </div>
                <div style="display: grid; grid-template-columns: 60px 1fr 80px; align-items: center; margin-bottom: 7px; gap: 6px;">
                    <div class="item-btn">▶<br>Playback</div>
                    <div class="wedge-slider" data-act="handleVol" data-on="pointerdown" data-arg='["pb","$event","$el"]'>
                        <span class="wedge-text">${volumes.pb}%</span>
                        <div class="wedge-fill" style="width:${volumes.pb}%"></div>
                    </div>
                    <div style="display:flex; gap:4px;">
                        <button class="item-btn" style="flex:1; height:35px; font-size:9px;">|◀◀</button>
                        <button class="item-btn" style="flex:1; height:35px; font-size:9px;">▶▶|</button>
                    </div>
                </div>
                ${renderNavRow('NAV1', 'nav1')}
                ${renderNavRow('NAV2', 'nav2')}
            `;
        }
        else if (audioTab === 'Mission') {
            audioContent = `
                <div style="margin-bottom: 6px;">
                    <div style="display:flex; justify-content:space-between; font-size:7px; color:#ccc; margin-bottom:4px; padding: 0 45px 0 130px;">
                        <span>Volume</span><span>Control</span>
                    </div>
                    ${renderMissionRow('VHF-FM', 'vhffm')}
                </div>
                <div style="margin-bottom: 6px;">
                    ${renderMissionRow('HF', 'hf')}
                </div>
                <div class="volume-row">
                    <div class="item-btn ${monStates.selcal?'on':''}" data-act="toggleMon" data-arg='["selcal"]'>SELCAL<div class="status-line"></div></div>
                    <div></div>
                    <div></div>
                    <div class="freq-display-box" style="align-items:center; justify-content:center;" data-act="switchMode" data-arg='["SELCAL_INPUT"]'>
                        <div style="color:white; font-size:7px; margin-bottom:2px;">SELCAL ID</div>
                        <div style="color:var(--text-cyan); font-size:11px; font-weight:bold;">${selcalCode}</div>
                    </div>
                </div>
            `;
        } 
        else if (audioTab === 'Other') {
            audioContent = `
                <div style="display:flex; justify-content:space-between; font-size:7px; color:#ccc; margin-bottom:4px; padding: 0 50px 0 130px;">
                    <span>Volume</span><span>Control</span>
                </div>
                <div style="display: flex; gap: 8px; margin-bottom: 8px; padding-left: 5px;">
                    <div class="item-btn" style="width: 65px; height: 35px;" data-act="toggleClicks">
                        <span style="font-size: 9px; color: white;">Clicks</span>
                        <span style="font-size: 10px; color: var(--text-cyan); font-weight: bold; margin-top: 2px;">${clicksState}</span>
                    </div>
                    <div class="wedge-slider" style="width: 140px; height: 30px; align-self: center;" data-act="handleVol" data-on="pointerdown" data-arg='["clicks","$event","$el"]'>
                        <span class="wedge-text">${volumes.clicks}%</span>
                        <div class="wedge-fill" style="width:${volumes.clicks}%"></div>
                    </div>
                </div>
                <div style="display: flex; gap: 8px; padding-left: 5px;">
                    <div class="item-btn ${micSelected === 'PA' ? 'on' : ''}" style="width: 65px; height: 35px;" data-act="setMic" data-arg='["PA"]'>
                        <span style="font-size: 9px;">PA</span>
                        <div class="status-line"></div>
                    </div>
                    <div class="item-btn cdu-ptt" id="cdu-ptt" data-ptt-kuh="1" title="누르고 있는 동안 고른 MIC(${micSelected || 'OFF'})로 송신 — 조이스틱 PTT · 키 배정도 같다" style="flex: 1; height: 35px; touch-action: none;">
                        <span style="font-size: 10px; font-weight: bold;">🎙 PTT · ${micSelected || 'OFF'}</span>
                        <div class="status-line"></div>
                    </div>
                </div>
            `;
        }

        container.innerHTML = `
            <div class="sub-header">
                <div class="user-3d-btn" style="width:57px;">User<br><span style="color:var(--text-cyan)">Pilot</span></div>
                <div class="tab-container">
                    <div class="tab ${audioTab==='COM'?'active':''}" data-act="switchAudioTab" data-arg='["COM"]'>COM</div>
                    <div class="tab ${audioTab==='NAV'?'active':''}" data-act="switchAudioTab" data-arg='["NAV"]'>NAV</div>
                    <div class="tab ${audioTab==='Mission'?'active':''}" data-act="switchAudioTab" data-arg='["Mission"]'>Mission</div>
                    <div class="tab ${audioTab==='Other'?'active':''}" data-act="switchAudioTab" data-arg='["Other"]'>Other</div>
                </div>
            </div>
            <div class="panel-border">
                ${audioContent}
            </div>`;
        footer.innerHTML = cduFooter("switchMode('HOME')");
    }

    function renderIntercomScreen(container, footer, title) {
        title.innerText = "Intercom";
        container.innerHTML = `
            <div class="sub-header" style="justify-content: space-between; padding-bottom:5px;">
                <div class="user-3d-btn" style="width:60px;">User<br><span style="color:var(--text-cyan)">${IC_ACP_USER[icStates.acp]}</span></div>
                <div class="wedge-slider" style="flex:1; margin:0 8px;" data-act="handleVol" data-on="pointerdown" data-arg='["intercom","$event","$el"]'>
                    <span class="wedge-text">${volumes.intercom}%</span>
                    <div class="wedge-fill" style="width:${volumes.intercom}%"></div>
                </div>
                <div class="item-btn ${icStates.Isolate?'on':''}" style="width:45px; height:37px;" data-act="toggleIsolate">Isolate<div class="status-line"></div></div>
                <div class="item-btn" style="width:40px; height:37px;" data-act="switchMode" data-arg='["VOX_MODE"]'>VOX<br><span style="color:var(--text-cyan)">${voxState.toUpperCase()}</span></div>
            </div>
            <div class="panel-border" style="padding-top:12px;">
                <div class="intercom-grid">
                    <div class="item-btn ${icStates.CoPilot?'on':''}" style="height:60px;" data-act="toggleIC" data-arg='["CoPilot"]'>👨‍✈️<br>CoPilot<div class="status-line"></div></div>
                    <div class="item-btn ${icStates.Pilot?'on':''}" style="height:60px;" data-act="toggleIC" data-arg='["Pilot"]'>Pilot<div class="status-line"></div></div>
                    <div class="item-btn ${icStates.Crew1?'on':''}" style="height:60px;" data-act="toggleIC" data-arg='["Crew1"]'>Crew 1<div class="status-line"></div></div>
                    <div class="item-btn ${icStates.Pass?'on':''}" style="height:60px;" data-act="toggleIC" data-arg='["Pass"]'>Pass<div class="status-line"></div></div>
                    <div class="item-btn ${icStates.Crew2?'on':''}" style="height:60px;" data-act="toggleIC" data-arg='["Crew2"]'>Crew 2<div class="status-line"></div></div>
                    <div class="item-btn ${icStates.wICS?'on':''}" style="height:60px;" data-act="toggleIC" data-arg='["wICS"]'>wICS<div class="status-line"></div></div>
                </div>
                <div class="loop-row">
                    <div class="item-btn ${icStates.Loop1?'on':''}" style="flex:1; height:45px;" data-act="toggleIC" data-arg='["Loop1"]'>Loop 1<br>Mission Crew<div class="status-line"></div></div>
                    <div class="item-btn ${icStates.Loop2?'on':''}" style="flex:1; height:45px;" data-act="toggleIC" data-arg='["Loop2"]'>Loop 2<br>All Pass<div class="status-line"></div></div>
                    <div class="item-btn ${icStates.Loop5?'on':''}" style="flex:1; height:45px;" data-act="toggleIC" data-arg='["Loop5"]'>Loop 5<br>All<div class="status-line"></div></div>
                </div>
                <div class="loop-row" data-ic-acp="1">
                    ${[1, 2, 3].map(n => `<div class="item-btn ${icStates.acp === n ? 'on' : ''}" style="flex:1; height:34px;" data-act="setAcp" data-arg='[${n}]'>ACP${n}<br><span style="font-size:8px;color:#9ab">${IC_ACP_USER[n]}</span><div class="status-line"></div></div>`).join('')}
                </div>
            </div>`;
        footer.innerHTML = cduFooter("switchMode('HOME')");
    }

    function renderSelcalInputScreen(container, footer, title) {
        title.innerText = "COM SELCAL";
        
        let displayVal = !hasStartedTyping ? selcalCode : selcalInput.padEnd(4, '_');

        container.innerHTML = `
            <div style="display:flex; flex-direction:column; align-items:center; padding-top:10px; height:100%;">
                <div style="text-align:center; color:white; font-size:10px; font-weight:bold; margin-bottom:5px;">SELCAL ID</div>
                <div class="input-row" style="margin-top:0; margin-bottom: 15px;">
                    <div class="freq-box-main" style="width:140px; letter-spacing: 8px; font-size: 24px;">${displayVal}</div>
                </div>
                <div class="selcal-grid">
                    ${['A','B','C','D','E', 'F','G','H','J','K', 'L','M','P','Q','R'].map(c => 
                        `<div class="num-circle" style="width:45px; height:45px; font-size:16px;" data-act="addSelcalInput" data-arg='["${c}"]'>${c}</div>`
                    ).join('')}
                    <div class="item-btn" style="width:45px; height:45px;">🔍<br>Find</div>
                    <div style="visibility:hidden"></div>
                    <div class="num-circle" style="width:45px; height:45px; font-size:16px;" data-act="addSelcalInput" data-arg='["S"]'>S</div>
                    <div style="visibility:hidden"></div>
                    <div class="item-btn" style="width:45px; height:45px;" data-act="backspaceSelcal">⬅<br>Bksp</div>
                </div>
            </div>
        `;
        footer.innerHTML = cduFooter(() => { switchMode('AUDIO'); switchAudioTab('Mission'); }, `<div class="nav-btn enter-btn-blue" data-act="confirmSelcal"><span>↩</span>Enter</div>`);
    }

    function renderVoxModeScreen(container, footer, title) {
        title.innerText = "Intercom";

        let isManual = (voxState === 'Manual');
        let sliderOpacity = isManual ? '1' : '0.3';
        let pointerEvents = isManual ? 'auto' : 'none';

        container.innerHTML = `
            <div style="display:flex; flex-direction:column; align-items:center; padding-top:20px; height:100%; width:100%;">
                <div style="color:white; font-size:12px; font-weight:bold; margin-bottom:15px; border-bottom:1px solid #555; width:90%; text-align:center; padding-bottom:5px;">ICS VOX MODE</div>
                
                <div style="display:flex; gap:10px; width:90%; justify-content:center; margin-bottom:25px;">
                    ${['Off', 'Manual', 'Auto'].map(m => 
                        `<div class="item-btn ${voxState === m ? 'on' : ''}" style="flex:1; height:45px; font-size:12px; font-weight:bold;" data-act="setVoxMode" data-arg='["${m}"]'>
                            ${m.toUpperCase()}<div class="status-line"></div>
                        </div>`
                    ).join('')}
                </div>

                <div style="width:90%; opacity:${sliderOpacity}; pointer-events:${pointerEvents}; transition: opacity 0.3s ease;">
                    <div style="font-size:9px; color:#ccc; margin-bottom:5px; text-align:left;">VOX SENSITIVITY (MANUAL)</div>
                    <div class="wedge-slider" style="height:35px; border:1px solid #555; border-radius:4px; margin-bottom:10px;" data-act="handleVol" data-on="pointerdown" data-arg='["vox","$event","$el"]'>
                        <span class="wedge-text" style="font-size:12px; top:11px;">${volumes.vox}%</span>
                        <div class="wedge-fill" style="width:${volumes.vox}%"></div>
                    </div>
                </div>
            </div>
        `;
        footer.innerHTML = cduFooter("switchMode('INTERCOM')");
    }

    function renderHfControlScreen(container, footer, title) {
        title.innerText = "HF";
        container.innerHTML = `
            <div style="display:flex; flex-direction:column; gap:12px; height:100%; padding-top:5px;">
                <div style="border: 1px solid var(--text-cyan); border-radius: 5px; background: #050505; display: flex; flex-direction: column; margin-bottom: 5px; padding: 5px;">
                    <div style="position: relative; height: 45px; display: flex; justify-content: center; align-items: center;">
                        <div style="position: absolute; top: 0; left: 5px; font-size: 9px; color: white;">Active</div>
                        <div style="position: absolute; bottom: 0; left: 20px; font-size: 10px; color: white; font-weight: bold;">${hfState.emission}</div>
                        <div style="font-size: 24px; color: white; font-weight: bold;">${freqs.hf.act}</div>
                    </div>
                    <div style="position: relative; height: 15px; display: flex; justify-content: center; align-items: center;">
                        <div style="width: 100%; height: 1px; background: #555; position: absolute;"></div>
                        <div style="background: #050505; padding: 0 5px; z-index: 1; color: #555; font-size: 10px;">▼</div>
                    </div>
                    <div style="position: relative; height: 50px; display: flex; justify-content: center; align-items: center;">
                        <div style="position: absolute; top: -5px; left: 5px; font-size: 9px; color: white;">Standby</div>
                        <div class="item-btn" style="width: 130px; height: 35px; border: 1px solid var(--text-cyan); background: transparent; color: var(--text-cyan); font-size: 18px; font-weight: bold; cursor: pointer;" data-act="switchMode" data-arg='["COM_INPUT","hf"]'>
                            ${freqs.hf.stb}
                        </div>
                    </div>
                </div>
                <div style="display: flex; gap: 10px; margin-bottom: 2px;">
                    <div class="item-btn" style="flex: 1; height: 45px;" data-act="toggleHfTuning">
                        <div style="font-size: 9px; color: white; margin-bottom: 3px;">Tuning Mode</div>
                        <div style="font-size: 12px; color: var(--text-cyan); font-weight: bold;">${hfState.tuning}</div>
                    </div>
                    <div class="item-btn" style="flex: 1; height: 45px;" data-act="toggleHfEmission">
                        <div style="font-size: 9px; color: white; margin-bottom: 3px;">Emission Mode</div>
                        <div style="font-size: 12px; color: var(--text-cyan); font-weight: bold;">${hfState.emission}</div>
                    </div>
                </div>
                <div style="display: flex; gap: 8px;">
                    <div class="item-btn" style="width: 45px; height: 45px;">
                        <div style="font-size: 16px; margin-bottom: 2px;">🔍</div>
                        <div style="font-size: 8px; color: white;">Find</div>
                    </div>
                    <div class="item-btn" style="flex: 1; height: 45px;" data-act="toggleHfSql">
                        <div style="font-size: 9px; color: white; margin-bottom: 3px;">SQL LVL</div>
                        <div style="font-size: 12px; color: var(--text-cyan); font-weight: bold;">${hfState.sql}</div>
                    </div>
                    <div class="item-btn" style="flex: 1; height: 45px;" data-act="toggleHfPwr">
                        <div style="font-size: 9px; color: white; margin-bottom: 3px;">XMIT PWR</div>
                        <div style="font-size: 12px; color: var(--text-cyan); font-weight: bold;">${hfState.pwr}</div>
                    </div>
                    <div class="item-btn" style="width: 55px; height: 45px;" data-act="swapFreq" data-arg='["hf"]'>
                        <div style="font-size: 12px; color: white; font-weight: bold;">↕ XFER</div>
                    </div>
                </div>
            </div>
        `;
        footer.innerHTML = cduFooter("switchMode('AUDIO')");
    }

    function renderComInputScreen(container, footer, title) {
        title.innerText = `${inputTarget.toUpperCase()} Standby`;
        
        let displayStr = currentInput;
        if (hasStartedTyping) {
            if (inputTarget === 'hf' && displayStr.length > 2 && !displayStr.includes('.')) {
                displayStr = displayStr.slice(0, 2) + '.' + displayStr.slice(2);
            } 
            else if (inputTarget !== 'hf' && displayStr.length > 3 && !displayStr.includes('.')) {
                displayStr = displayStr.slice(0, 3) + '.' + displayStr.slice(3);
            }
        }
        
        let displayVal = !hasStartedTyping ? freqs[inputTarget].stb : displayStr;
        let activeFreqHtml = '';
        
        if (inputTarget.startsWith('nav')) {
            activeFreqHtml = `
                <div style="text-align:center; color:white; font-size:10px; font-weight:bold; margin-bottom:2px;">${inputTarget.toUpperCase()}</div>
                <div style="text-align:center; color:white; font-size:11px; margin-bottom:10px;">
                    Active Freq: <span style="color:var(--text-green); font-weight:bold;">${freqs[inputTarget].act}</span>
                </div>
            `;
        }

        container.innerHTML = `<div style="display:flex; flex-direction:column; align-items:center; padding-top:10px;">
            ${activeFreqHtml}
            <div class="input-row" style="margin-top:0;">
                <div class="item-btn" style="width:45px; height:45px;${inputTarget === 'hf' ? ' opacity:.4;' : ''}" ${inputTarget === 'hf' ? '' : act(inputTarget.startsWith('nav') ? 'openNavSel' : 'openFindCom', ...(inputTarget.startsWith('nav') ? [inputTarget] : []))}>🔍<br>Find</div>
                <div class="freq-box-main">${displayVal}</div>
                <div class="item-btn" style="width:45px; height:45px;" data-act="backspaceInput">⬅<br>Bksp</div>
            </div>
            <div class="numpad-grid">
                ${[1,2,3,4,5,6,7,8,9].map(n => `<div class="num-circle" data-act="addInput" data-arg='["${n}"]'>${n}</div>`).join('')}
                <div></div><div class="num-circle" data-act="addInput" data-arg='["0"]'>0</div>
                <div class="item-btn" style="height:55px; font-size:12px;" data-act="handleInputXfer">↕ XFER</div>
            </div></div>`;
        
        let backMode = inputTarget === 'hf' ? "'HF_CONTROL'" : "'AUDIO'";
        footer.innerHTML = cduFooter(`switchMode(${backMode}, '${inputTarget}')`, `<div class="nav-btn enter-btn-blue" data-act="confirmInput"><span>↩</span>Enter</div>`);
    }

    // ── TCAS(KUH-1CG FLM 3.1 · 3.3 — CDU Home > TCAS) ──
    //   Traffic Settings: XPDR/TCAS MODE(Auto · TA Only · ALT Reporting · On · Standby) · Altitude Display(Relative · Absolute · Altitude Range) ·
    //   ADS-B(Traffic Display · Motion Vector · VECT Duration · Target selection) · 아래 Transponder · System Test
    //   Transponder: XPDR/TCAS MODE · Active XPDR · ADS-B TX · Flight ID · Code
    const TCAS_MODES = [['Auto', 'Auto'], ['TA Only', 'TA Only'], ['Altitude Reporting', 'ALT Reporting'], ['On', 'On'], ['Standby', 'Standby']];
    const _tc = () => (typeof tcasCfg !== 'undefined' ? tcasCfg : { mode: xpdrState.mode, alt: 'Relative', range: 'Normal', adsb: true, motion: false, vect: 60 });
    const _tcBtn = (on, label, act, arg, sub, h = 36) => `<div class="item-btn tcas-btn ${on ? 'on' : ''}" style="height:${h}px;font-size:10px;" ${act ? `data-act="${act}"` : ''} ${arg !== undefined ? `data-arg='${JSON.stringify(arg)}'` : ''}>${label}${sub ? `<span style="color:var(--text-cyan);font-size:9px;">${sub}</span>` : ''}<div class="status-line"></div></div>`;
    function _tcasModeCol() {
        const c = _tc(); xpdrState.mode = c.mode;
        return `<div class="tcas-col"><div class="tcas-hd">XPDR/TCAS MODE</div>` +
            TCAS_MODES.map(([m, l]) => _tcBtn(c.mode === m, l, 'tcasCduMode', [m])).join('') + `</div>`;
    }
    function renderTcasScreen(container, footer, title) {
        title.innerText = "Traffic Settings";
        const c = _tc(), vect = c.vect >= 60 ? (c.vect / 60) + 'MIN' : c.vect + 'SEC';
        const test = typeof tcasTesting === 'function' && tcasTesting(), am = typeof tcasActMode === 'function' ? tcasActMode() : '';
        container.innerHTML = `<div class="tcas-wrap">` +
            _tcasModeCol() +
            `<div class="tcas-col"><div class="tcas-hd">Altitude Display</div>` +
            _tcBtn(c.alt === 'Relative', 'Relative', 'tcasCduSet', ['alt', 'Relative']) +
            _tcBtn(c.alt === 'Absolute', 'Absolute', 'tcasCduSet', ['alt', 'Absolute']) +
            _tcBtn(false, 'Altitude Range', 'tcasCduCycle', ['range'], c.range === 'Normal' ? 'Normal' : c.range, 40) + `</div>` +
            `<div class="tcas-col"><div class="tcas-hd">ADS-B</div>` +
            _tcBtn(c.adsb, 'Traffic Display', 'tcasCduSet', ['adsb', !c.adsb]) +
            _tcBtn(c.motion, 'Motion Vector', 'tcasCduSet', ['motion', !c.motion], c.motion ? 'On' : 'Off', 40) +
            _tcBtn(false, 'VECT Duration', 'tcasCduCycle', ['vect'], vect, 40) +
            `<div class="item-btn tcas-btn dim" style="height:36px;font-size:10px;opacity:.45;">Target<br>selection<div class="status-line"></div></div></div>` +
            `</div>` +
            `<div class="tcas-foot"><div class="item-btn" style="height:34px;font-size:10px;" data-act="switchMode" data-arg='["TCAS_XPDR"]'>Transponder<span style="color:var(--text-cyan);font-size:9px;">${xpdrState.active} · ${xpdrState.code}</span></div>` +
            `<div class="item-btn ${test ? 'on' : ''}" style="height:34px;font-size:10px;" data-act="tcasCduTest">System Test<span style="color:var(--text-cyan);font-size:9px;">${test ? 'TESTING…' : 'TCAS : ' + (am === 'STBY' ? 'STBY' : am === 'TA' ? 'TA ONLY' : 'TA/RA')}</span><div class="status-line"></div></div></div>`;
        footer.innerHTML = cduFooter("switchMode('HOME')");
    }
    function renderTcasXpdrScreen(container, footer, title) {
        title.innerText = "Transponder";
        container.innerHTML = `<div class="tcas-wrap">` + _tcasModeCol() +
            `<div class="tcas-col" style="justify-content:flex-start;padding-top:22px;gap:12px;">` +
            _tcBtn(false, 'Active', 'tcasCduXpdr', [], xpdrState.active.replace('XPDR', 'XPDR '), 44) +
            _tcBtn(xpdrState.adsb, 'ADS-B TX', 'toggleAdsb', undefined, '', 44) +
            _tcBtn(fidEdit, 'Flight ID', 'fidEditToggle', undefined, _fidHtml(), 44) +
            _tcBtn(false, 'Code', 'switchMode', ['XPDR_CODE'], xpdrState.code, 44) + `</div></div>`;
        footer.innerHTML = cduFooter("switchMode('TCAS')");
    }
    // Flight ID — 청록 Datafield: 누르면 오른쪽 노브로 고친다(큰 노브 커서 · 작은 노브 글자 K~Z → 0~9 → A~J · 누름 Enter)
    let fidEdit = false, fidBuf = '', fidCur = 0;
    const FID_LEN = 8, FID_CH = [' ', ...'KLMNOPQRSTUVWXYZ', ...'0123456789', ...'ABCDEFGHIJ'];
    function _fidHtml() {
        if (!fidEdit) return xpdrState.flightId;
        return [...fidBuf].map((c, i) => i === fidCur ? `<span class="knob-cur" style="background:#2fe0e0;color:#000;text-decoration:underline">${c === ' ' ? '_' : c}</span>` : (c === ' ' ? '&nbsp;' : c)).join('');
    }
    function fidEditToggle() {
        fidEdit = !fidEdit;
        if (fidEdit) { fidBuf = (xpdrState.flightId + ' '.repeat(FID_LEN)).slice(0, FID_LEN); fidCur = 0; }
        renderContent();
    }
    function tcasCduMode(m) { setXpdrMode(m); }
    function tcasCduSet(k, v) { try { tcasSet(k, v); } catch (e) { _swallow(e); } renderContent(); }
    function tcasCduCycle(k) { try { tcasCycle(k); } catch (e) { _swallow(e); } renderContent(); }
    function tcasCduXpdr() { xpdrState.active = xpdrState.active === 'XPDR1' ? 'XPDR2' : 'XPDR1'; renderContent(); }
    function tcasCduTest() { try { if (typeof tcasTestStart === 'function') tcasTestStart(); } catch (e) { _swallow(e); } renderContent(); setTimeout(() => { if (currentMode === 'TCAS') renderContent(); }, 8100); }
    function renderXpdrModeScreen(container, footer, title) {
        title.innerText = "Transponder";
        container.innerHTML = `
            <div style="display:flex; height:100%; padding-top:5px;">
                <div style="flex:1; display:flex; flex-direction:column; gap:6px; border-right:1px solid #333; padding-right:10px;">
                    <div style="color:white; font-size:10px; padding-bottom:3px; border-bottom:1px solid #555;">XPDR/TCAS Mode</div>
                    ${['Auto', 'TA Only', 'Altitude Reporting', 'On', 'Standby'].map(m => 
                        `<div class="item-btn ${xpdrState.mode === m ? 'on' : ''}" style="height:35px; font-size:9px;" data-act="setXpdrMode" data-arg='["${m}"]'>
                            ${m.replace(' ', '<br>')}<div class="status-line"></div>
                        </div>`
                    ).join('')}
                </div>
                <div style="flex:1; display:flex; flex-direction:column; gap:15px; padding-left:10px; justify-content:flex-start; padding-top:20px;">
                    <div class="item-btn" style="height:45px; font-size:10px;">Active<br><span style="color:var(--text-cyan); font-size:11px;">${xpdrState.active}</span></div>
                    <div class="item-btn ${xpdrState.adsb ? 'on' : ''}" style="height:45px; font-size:10px;" data-act="toggleAdsb">ADS-B TX<div class="status-line"></div></div>
                    <div class="item-btn" style="height:45px; font-size:10px;">Flight ID<br><span style="color:var(--text-cyan); font-size:11px;">${xpdrState.flightId}</span></div>
                </div>
            </div>
        `;
        footer.innerHTML = cduFooter("switchMode('HOME')");
    }

    function renderXpdrCodeScreen(container, footer, title) {
        title.innerText = "Transponder 2";
        let displayVal = !hasStartedTyping ? xpdrState.code : xpdrInput;
        container.innerHTML = `
            <div style="display:flex; flex-direction:column; align-items:center; padding-top:10px; height:100%;">
                <div style="display:flex; gap:10px; margin-bottom:20px; align-items:center; width:100%; justify-content:center;">
                    <div id="xpdr-code-box" style="background:#0a0a0a; border:1px solid #444; width:120px; height:35px; display:flex; align-items:center; justify-content:center; color:var(--text-cyan); font-size:20px; font-weight:bold; border-radius:4px;">${displayVal}</div>
                    <div class="item-btn" style="width:45px; height:35px;" data-act="backspaceXpdr">←<br>BKSP</div>
                </div>
                <div class="xpdr-numpad-grid">
                    ${[0,1,2,3,4,5,6,7].map(n => `<div class="num-circle" style="width:45px; height:45px;" data-act="addXpdrInput" data-arg='["${n}"]'>${n}</div>`).join('')}
                </div>
                <div style="display:flex; gap:10px; width:100%; justify-content:center; margin-top:10px;">
                    <div class="item-btn" style="flex:1; height:35px; font-size:10px;" data-act="flashIdent">IDENT</div>
                    <div class="item-btn" style="flex:1; height:35px; font-size:10px;" data-act="setXpdrPreset" data-arg='["1200"]'>VFR</div>
                    <div class="item-btn" style="flex:1; height:35px; font-size:10px;" data-act="setXpdrPreset" data-arg='["7700"]'>EMER</div>
                </div>
            </div>
        `;
        footer.innerHTML = cduFooter("switchMode('XPDR_MODE')", `<div class="nav-btn enter-btn-blue" data-act="confirmXpdr"><span>↩</span>Enter</div>`);
    }

    // 설정 — 줄은 33-train4.js SET_ROWS(⚙ 설정과 같은 표) · 그리기는 09g-cdu-cl-ctl.js setRowsCdu
    function renderSettingsScreen(container, footer, title) {
      title.innerText = 'Settings';
      container.innerHTML = `<div data-act="switchMode" data-arg='["HOME"]' style="display:inline-flex;align-items:center;gap:4px;` +
        `padding:5px 10px;margin-bottom:8px;border:1px solid #2a4a5a;border-radius:4px;background:#0a1620;color:#00cfff;` +
        `font-size:10px;font-weight:bold;cursor:pointer;">🏠 홈</div>` + setRowsCdu('cdu');
      footer.innerHTML = cduFooter("switchMode('HOME')");
    }

    // ── KUH-1CG FLM 7.15 — CNS 막대 · Find COM Frequency · 즐겨찾기 · 알림(MSG) · 버튼 막대 Up/Down · Avionics Settings ──
    const _f3 = f => (+f).toFixed(3);
    const _isCom = f => +f >= 118 && +f < 137;
    function comRecentAdd(f) {
        if (!_isCom(f)) return;
        const v = _f3(f);
        comRecent = [v, ...comRecent.filter(x => x !== v)].slice(0, 10);
        lsSetJson('cduComRecent', comRecent);
    }
    function comFavAdd(f, n) {
        if (!_isCom(f)) return false;
        const v = _f3(f);
        if (comFav.some(x => x.f === v)) { cduNotify(`${fmtCom(v)} 는 이미 즐겨찾기에 있습니다`); return false; }
        comFav = [...comFav, { f: v, n: String(n || '').slice(0, 28) }].slice(-30);
        lsSetJson('cduComFav', comFav);
        cduNotify(`즐겨찾기에 ${fmtCom(v)}${n ? ' ' + n : ''} 더함`);
        return true;
    }
    function comFavDel(i) { comFav = comFav.filter((_, k) => k !== i); lsSetJson('cduComFav', comFav); renderContent(); }
    function comFavHere() { comFavAdd(freqs[findTarget].stb, `${findTarget.toUpperCase()} 대기`); renderContent(); }
    // CNS 막대 — MIC(송신 무전기 COM1 ⇄ COM2) · MON(송신하지 않는 COM 듣기) · COM 대기 누르면 COM STBY 창
    function cnsMicToggle() { micSelected = micSelected === 'COM1' ? 'COM2' : 'COM1'; renderContent(); }
    function cnsMonToggle() { const o = micSelected === 'COM2' ? 'com1' : 'com2'; monStates[o] = !monStates[o]; renderContent(); }
    function cnsComStby(id) { switchMode('COM_INPUT', id); }
    // 가운데 노브로 볼륨을 돌리면 CNS 막대 그 COM 칸에 1.5 초
    function _cnsVolShow(id) {
        const el = document.getElementById(`h-${id}-vol`);
        if (!el) return;
        el.textContent = `VOL ${volumes[id]}%`; el.classList.add('on');
        clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 1500);
    }
    // 알림(Notifications) — 버튼 막대 MSG 로 연다 · 안 읽은 것이 있으면 MSG 테가 청록
    function cduNotify(t) {
        cduMsgs.unshift({ t: String(t), at: new Date().toISOString().slice(11, 19) + 'Z' });
        if (cduMsgs.length > 40) cduMsgs.length = 40;
        if (currentMode === 'MSG') { renderContent(); return; }
        cduMsgUnseen++;
        const b = document.querySelector('#footerNav .cdu-msg');
        if (b) b.classList.add('unread');
    }
    // 알림 창 탭 다섯(FLM 7.15 — System Messages · Telephone · SMS Text Inbox · Connext · MPMDS) — System 밖의 탭 몸통은 09j(걸이 'cduMsgTab')가 준다
    const MSG_TABS = [['System', 'System Msgs'], ['Telephone', 'Telephone'], ['SMS', 'SMS Inbox'], ['Connext', 'Connext'], ['MPMDS', 'MPMDS']];
    let msgTab = 'System';
    function cduMsgOpen(tab) {
        if (typeof tab === 'string' && MSG_TABS.some(t => t[0] === tab)) msgTab = tab;
        if (currentMode !== 'MSG') msgBack = currentMode;
        switchMode('MSG');
    }
    function msgTabSet(t) { msgTab = t; renderContent(); }
    function cduMsgClear() { if (msgTab === 'System') cduMsgs.length = 0; else appHookRun('cduMsgClear', msgTab); renderContent(); }
    function renderMsgScreen(container, footer, title) {
        title.innerText = 'Notifications';
        cduMsgUnseen = 0;
        const cas = _casRows();
        const hd = t => `<div style="color:#6a8494;font-size:9px;letter-spacing:1px;margin:6px 2px 4px;">${t}</div>`;
        const row = (t, c, at) => `<div class="msg-row" style="display:flex;justify-content:space-between;gap:6px;padding:6px 8px;margin-bottom:3px;border:1px solid #1e2c38;border-radius:4px;background:#05090d;">` +
            `<span style="color:${c};font-size:11px;font-weight:bold;">${escHtml(t)}</span>${at ? `<span style="color:#567;font-size:9px;white-space:nowrap;">${at}</span>` : ''}</div>`;
        const none = `<div style="color:#567;text-align:center;margin-top:18px;font-size:11px;">알림 없음</div>`;
        const badge = k => appHookPipe('cduMsgBadge', 0, k) ? ' •' : '';   // 그 탭에 새 것(전화 착신 · 새 문자 · 받은 비행계획)
        const body = msgTab === 'System'
            ? (cas.length ? hd('CAS') + cas.map(m => row(m.t, m.c, '')).join('') : '') + hd('SYSTEM') + (cduMsgs.length ? cduMsgs.map(m => row(m.t, '#e6eef6', m.at)).join('') : none)
            : (appHookPipe('cduMsgTab', '', msgTab) || none);
        container.innerHTML = `<div style="padding:4px 6px;overflow-y:auto;height:100%;">` +
            `<div class="cdu-tabs msg-tabs">${MSG_TABS.map(([k, n]) => `<div class="${msgTab === k ? 'on' : ''}" ${act('msgTabSet', k)}>${n}${badge(k)}</div>`).join('')}</div>` +
            `<div class="msg-body" data-tab="${msgTab}">${body}</div></div>`;
        footer.innerHTML = cduFooter(() => switchMode(msgBack === 'MSG' ? 'HOME' : msgBack), `<div class="nav-btn" data-act="cduMsgClear"><span>🗑</span>Clear</div>`);
    }
    // Up · Down — 지금 화면에서 넘길 수 있는 칸을 한 쪽(70%)씩
    function cduScroll(d) {
        const root = document.getElementById('mainContentArea');
        if (!root) return;
        const el = [root, ...root.querySelectorAll('*')].find(e => e.scrollHeight > e.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(e).overflowY));
        if (el) el.scrollTop += d * Math.max(40, el.clientHeight * 0.7);
    }
    // Find COM Frequency(COM STBY 창 🔍 Find) — Recent · Nearest(가까운 비행장 6곳) · Flight Plan(비행계획의 비행장) · Favorite
    function openFindCom() { findTarget = (inputTarget === 'com2') ? 'com2' : 'com1'; switchMode('FIND_COM'); }
    function findTabSet(t) { findTab = t; renderContent(); }
    function findPick(f) {
        freqs[findTarget].stb = _f3(f);
        cduNotify(`${findTarget.toUpperCase()} STBY ← ${fmtCom(freqs[findTarget].stb)}`);
        switchMode('COM_INPUT', findTarget);
    }
    // 비행장 한 곳(AIRFIELD_INFO)의 VHF COM 주파수 — TWR · APP · GND · ATIS(VOR 칸의 괄호)
    function afComList(a) {
        const out = [], seen = new Set();
        [['twr', 'TWR'], ['app', 'APP'], ['gnd', 'GND'], ['vor', 'ATIS']].forEach(([k, n]) => {
            (String(a[k] || '').match(/\d{3}\.\d{1,3}/g) || []).forEach(m => {
                const v = _f3(m);
                if (_isCom(m) && !seen.has(v)) { seen.add(v); out.push({ f: v, n }); }
            });
        });
        return out;
    }
    function _findRows() {
        if (findTab === 'Recent') return comRecent.map(f => ({ f, n: 'Recent' }));
        if (findTab === 'Favorite') return comFav.map((x, i) => ({ f: x.f, n: x.n || 'Favorite', del: i }));
        const AF = (typeof AIRFIELD_INFO !== 'undefined' ? AIRFIELD_INFO : []).filter(a => a.pub || _afldUnlocked);
        const AP = typeof AIRPORTS_KR !== 'undefined' ? AIRPORTS_KR : [];
        if (findTab === 'Nearest') {
            return AF.map(a => ({ a, p: AP.find(x => x.icao === _afldIcao(a)) })).filter(o => o.p)
                .map(o => ({ ...o, d: distance(S.lat, S.lon, o.p.lat, o.p.lon) })).sort((x, y) => x.d - y.d).slice(0, 6)
                .flatMap(o => afComList(o.a).map(c => ({ f: c.f, n: `${_afldIcao(o.a)} ${o.a.name} ${c.n} · ${o.d < 100 ? o.d.toFixed(1) : Math.round(o.d)}NM` })));
        }
        const ids = new Set((S.wps || []).map(w => String(w.ident || '').toUpperCase()));
        return AF.filter(a => ids.has(_afldIcao(a))).flatMap(a => afComList(a).map(c => ({ f: c.f, n: `${_afldIcao(a)} ${a.name} ${c.n}` })));
    }
    const FIND_EMPTY = { Recent: '최근에 쓴 주파수가 없습니다', Nearest: '가까운 비행장 주파수가 없습니다', 'Flight Plan': '비행계획에 비행장이 없습니다', Favorite: '즐겨찾기가 없습니다<br>Airport INFO 에서 주파수를 눌러 Add to Favorites' };
    function renderFindComScreen(container, footer, title) {
        title.innerText = `Find COM Frequency — ${findTarget.toUpperCase()}`;
        const rows = _findRows();
        const tabs = ['Recent', 'Nearest', 'Flight Plan', 'Favorite'];
        container.innerHTML = `<div style="padding:4px;height:100%;display:flex;flex-direction:column;">` +
            `<div class="cdu-tabs">${tabs.map(t => `<div class="${findTab === t ? 'on' : ''}" ${act('findTabSet', t)}>${t}</div>`).join('')}</div>` +
            (findTab === 'Favorite' ? `<div class="item-btn" style="height:26px;font-size:9px;margin-bottom:5px;" ${act('comFavHere')}>☆ ${findTarget.toUpperCase()} 대기 ${fmtCom(freqs[findTarget].stb)} 즐겨찾기에</div>` : '') +
            `<div class="find-list" style="flex:1;overflow-y:auto;">` +
            (rows.map(r => `<div class="find-row" ${act('findPick', r.f)}><b>${fmtCom(r.f)}</b><span>${escHtml(r.n)}</span>${r.del !== undefined ? `<i ${act('comFavDel', r.del)} title="즐겨찾기에서 빼기">✕</i>` : '<i></i>'}</div>`).join('')
                || `<div style="color:#567;text-align:center;margin-top:24px;font-size:11px;line-height:1.6;">${FIND_EMPTY[findTab]}</div>`) +
            `</div></div>`;
        footer.innerHTML = cduFooter(() => switchMode('COM_INPUT', findTarget));
    }
    // Avionics Settings(Utilities > Setup)는 09n-cdu-util2.js 의 화면(AVSET) — COM 간격은 여기(comSpacing · setComSpacing)
    // 뒤 파일(09j-cdu-gtc · 09k-cdu-gtc2 — 실기 홈 · Direct To · Nearest · Connext · Services …)이 더하는 화면 — 이름 → 그리기(container, footer, title)
    const CDU_EXT = {};

    // --- Main Content Renderer Route ---
    function renderContent() {
        window._cduRenderContent = renderContent; // 전역 노출 (Charts 기능에서 참조)
        const container = document.getElementById('mainContentArea');
        const footer = document.getElementById('footerNav');
        const title = document.getElementById('modeTitle');
        container.innerHTML = '';

        switch(currentMode) {
            case 'HOME': renderHomeScreen(container, footer, title); break;
            case 'WEATHER': renderWeatherScreen(container, footer, title); break;
            case 'ACSYS': renderAcSysScreen(container, footer, title); break;
            case 'WPTINFO': renderWptInfoScreen(container, footer, title); break;
            case 'NAVLIST': renderNavList(container, footer, title); break;
            case 'ACSYS_PAGE': renderAcSysPage(container, footer, title); break;
            case 'PERF': renderPerfScreen(container, footer, title); break;
            case 'PERF_INPUT': renderPerfInputScreen(container, footer, title); break;
            case 'AUDIO': renderAudioScreen(container, footer, title); break;
            case 'INTERCOM': renderIntercomScreen(container, footer, title); break;
            case 'SELCAL_INPUT': renderSelcalInputScreen(container, footer, title); break;
            case 'VOX_MODE': renderVoxModeScreen(container, footer, title); break;
            case 'HF_CONTROL': renderHfControlScreen(container, footer, title); break;
            case 'COM_INPUT': renderComInputScreen(container, footer, title); break;
            case 'NAV_SEL': renderNavSelectScreen(container, footer, title); break;
            case 'AIRFIELD': renderAirfieldScreen(container, footer, title); break;
            case 'CCTV': renderCctvScreen(container, footer, title); break;
            case 'AIRFIELD_DETAIL': renderAirfieldDetailScreen(container, footer, title); break;
            case 'XPDR_MODE': renderXpdrModeScreen(container, footer, title); break;
            case 'XPDR_CODE': renderXpdrCodeScreen(container, footer, title); break;
            case 'UTIL': renderUtilScreen(container, footer, title); break;
            case 'CHECKLIST': renderChecklistScreen(container, footer, title); break;
            case 'CAS_LIST': renderCasListScreen(container, footer, title); break;
            case 'CL_OPT': renderClOptScreen(container, footer, title); break;
            case 'TCAS': renderTcasScreen(container, footer, title); break;
            case 'TCAS_XPDR': renderTcasXpdrScreen(container, footer, title); break;
            case 'SETTINGS': renderSettingsScreen(container, footer, title); break;
            case 'CONTROLS': renderControlsScreen(container, footer, title); break;
            case 'JOYSTICK': renderJoystickScreen(container, footer, title); break;
            case 'TRACKPOINT': renderTrackPointScreen(container, footer, title); break;
            case 'CHARTS': renderChartsScreen(container, footer, title); break;
            case 'FIND_COM': renderFindComScreen(container, footer, title); break;
            case 'MSG': renderMsgScreen(container, footer, title); break;
            default: if (CDU_EXT[currentMode]) CDU_EXT[currentMode](container, footer, title);   // 뒤 파일이 더한 화면(09j · 09k — cduScreenAdd)
        }

        updateHeaderUI();
        _knobCursorMark();
        try { if (typeof cduKnobSync === 'function') cduKnobSync(); } catch (e) { _swallow(e); }
    }

    // ── CDU 아래 노브(KUH-1CG FLM 7.15 · SDS 31-42) — 가운데 · 오른쪽 노브가 다루는 무전 · 데이터 입력 ──
    //   가운데: 고른 무전기(MIC) 볼륨 · 누르면 COM 스켈치 / Audio & Radios NAV 탭이면 NAV ID(모르스) 듣기
    //   오른쪽 큰·작은 노브: COM 대기 주파수 1 MHz · 25 kHz, 작은 노브 누름 COM1 ⇄ COM2 · 1.5 초 길게 누름 대기 ⇄ 활성
    //     NAV 탭 — NAV1 · NAV2 대기 주파수 1 MHz · 50 kHz(36-kuhsys.js navStbyStep), 누름 NAV1 ⇄ NAV2 · 길게 누름 대기 ⇄ 활성
    //     데이터 입력 화면(COM 대기 입력 · PERF 입력 · XPDR 코드) — 큰 노브 커서 · 작은 노브 숫자 · 누름 Enter
    let knobTune = 'com1', knobNav = 'nav1', knobCur = -1;
    // COM 채널 간격 — 25 kHz(118.000~136.975 · 760채널 · XXX.XX 로 시현 — .025 → .02) · 8.33 kHz(118.000~136.990 · 2,280채널 · XXX.XXX)
    //   (FLM 7.15 — Utilities > Setup > Avionics Settings > System > COM Channel Spacing · CDU Setting 에 둔다)
    let comSpacing = '25';
    try { if (lsGet('comSpacing', null) === '8.33') comSpacing = '8.33'; } catch (e) { _swallow(e); }
    function setComSpacing(v) { comSpacing = v === '8.33' ? '8.33' : '25'; lsSet('comSpacing', comSpacing); renderContent(); }
    const fmtCom = f => comSpacing === '25' ? String(f).replace(/^(\d+\.\d\d)\d$/, '$1') : String(f);
    window.cduComFmt = fmtCom;
    window.cduComSpacing = v => { if (v) setComSpacing(v); return comSpacing; };   // 설정 줄(33-train4.js SET_ROWS 'com')
    const knobSq = { com1: true, com2: true, uvhf: true }, knobNavId = { nav1: false, nav2: false };
    const _knobMicVol = () => ({ 'COM1': 'com1', 'COM2': 'com2', 'U/VHF': 'uvhf', 'VHF-FM': 'vhffm', 'HF': 'hf' })[micSelected] || 'com1';
    const _knobNavCtx = () => currentMode === 'AUDIO' && audioTab === 'NAV';
    const _knobEntry = () => ['COM_INPUT', 'PERF_INPUT', 'XPDR_CODE'].includes(currentMode) && !(currentMode === 'COM_INPUT' && inputTarget === 'hf');
    // 데이터 입력 칸의 지금 글자(점 없이 숫자만)
    function _knobBuf() {
        if (currentMode === 'XPDR_CODE') return hasStartedTyping ? xpdrInput : xpdrState.code;
        if (currentMode === 'PERF_INPUT') return hasStartedTyping ? currentInput : String(perfData[inputTarget] ?? '0');
        return hasStartedTyping ? currentInput : String((freqs[inputTarget] || {}).stb || '').replace('.', '');
    }
    function _knobBufSet(v) {
        hasStartedTyping = true;
        if (currentMode === 'XPDR_CODE') xpdrInput = v; else currentInput = v;
    }
    const _knobMax = () => currentMode === 'XPDR_CODE' ? 4 : currentMode === 'PERF_INPUT' ? 6 : 6;
    // 커서 자리를 입력 칸에 밑줄 · 청록 바탕으로(COM 은 MHz 뒤 점을 건너 센다)
    function _knobCursorMark() {
        if (!_knobEntry() || knobCur < 0) return;
        const el = currentMode === 'XPDR_CODE' ? document.getElementById('xpdr-code-box') : document.querySelector('#mainContentArea .freq-box-main');
        if (!el) return;
        const buf = _knobBuf(), dot = currentMode === 'COM_INPUT' && buf.length > 3;
        const shown = dot ? buf.slice(0, 3) + '.' + buf.slice(3) : buf;
        const di = dot && knobCur >= 3 ? knobCur + 1 : knobCur;
        const ch = i => (i === di ? `<span class="knob-cur" style="background:#2fe0e0;color:#000;text-decoration:underline">${shown[i] || '_'}</span>` : shown[i]);
        el.innerHTML = [...Array(Math.max(shown.length, di + 1)).keys()].map(ch).join('');
    }
    // 노브 셈은 02b-radio.js radioKnob(겹노브 — 큰 노브 118 ~ 136 MHz · 작은 노브 25 kHz 또는 8.33 kHz 채널 이름이 그 MHz 안에서)
    function _knobComStep(id, big, d) {
        freqs[id].stb = radioKnob(+freqs[id].stb, big, d, RADIO_COM, comSpacing === '8.33').toFixed(3);
        updateHeaderUI();
        const el = document.getElementById(`h-${id}-stb`);
        if (el) { el.classList.add('knob-tuned'); clearTimeout(el._kt); el._kt = setTimeout(() => el.classList.remove('knob-tuned'), 3000); }
    }
    window.cduKnobRadio = {
        // 가운데 노브
        vol(d) {
            const id = _knobNavCtx() ? knobNav : _knobMicVol();
            volumes[id] = clamp((volumes[id] ?? 100) + 5 * d, 0, 100);
            if (id === 'uvhf') { try { if (typeof c5SetVolPct === 'function') c5SetVolPct(volumes[id]); } catch (e) { _swallow(e); } }
            if (currentMode === 'AUDIO') renderContent();
            else if (id === 'com1' || id === 'com2') _cnsVolShow(id);   // CNS 막대에 잠깐(Audio & Radios 창에서는 그 슬라이더로 본다)
            return volumes[id];
        },
        midPush() {
            if (_knobNavCtx()) { knobNavId[knobNav] = !knobNavId[knobNav]; renderContent(); return; }
            const id = _knobMicVol();
            knobSq[id] = !(knobSq[id] ?? true);
            uiToast(`${id.toUpperCase()} 스켈치 ${knobSq[id] ? 'ON' : 'OFF'}`, '', 1400);
            updateHeaderUI();
            if (currentMode === 'AUDIO') renderContent();
        },
        // 오른쪽 노브 — big: 큰 노브, d: ±1
        tune(big, d) {
            if (currentMode === 'TCAS_XPDR' && fidEdit) {
                if (big) fidCur = clamp(fidCur + d, 0, FID_LEN - 1);
                else { const a = fidBuf.split(''), i = FID_CH.indexOf(a[fidCur]); a[fidCur] = FID_CH[((i < 0 ? 0 : i) + d + FID_CH.length) % FID_CH.length]; fidBuf = a.join(''); }
                renderContent(); return;
            }
            if (_knobEntry()) {
                const buf = _knobBuf(); if (knobCur < 0) knobCur = Math.max(0, buf.length - 1);
                if (big) { knobCur = Math.max(0, Math.min(Math.min(buf.length, _knobMax() - 1), knobCur + d)); if (!hasStartedTyping) _knobBufSet(buf); renderContent(); return; }
                const top = currentMode === 'XPDR_CODE' ? 8 : 10;
                const a = buf.split(''); while (a.length <= knobCur) a.push('0');
                const n = /\d/.test(a[knobCur]) ? +a[knobCur] : 0;
                a[knobCur] = String(((n + d) % top + top) % top);
                _knobBufSet(a.join('')); renderContent(); return;
            }
            if (_knobNavCtx()) { navStbyStep(knobNav.toUpperCase(), big, d); renderContent(); return; }
            _knobComStep(knobTune, big, d);
        },
        push() {
            if (currentMode === 'TCAS_XPDR' && fidEdit) { xpdrState.flightId = fidBuf.replace(/\s+$/, '') || xpdrState.flightId; fidEdit = false; renderContent(); return; }
            if (_knobEntry()) {
                knobCur = -1;
                if (currentMode === 'XPDR_CODE') confirmXpdr(); else if (currentMode === 'PERF_INPUT') confirmPerfInput(); else confirmInput();
                return;
            }
            if (_knobNavCtx()) { knobNav = knobNav === 'nav1' ? 'nav2' : 'nav1'; return; }
            knobTune = knobTune === 'com1' ? 'com2' : 'com1';
            updateHeaderUI();
            if (currentMode === 'AUDIO') renderContent();
        },
        hold() {
            if (_knobNavCtx() && typeof navSwap === 'function') { navSwap(knobNav.toUpperCase()); return; }   // NAV 예비 ⇄ 활성
            if (_knobEntry() || _knobNavCtx()) return;
            swapFreq(knobTune);
        },
        // 라벨 바 글자
        labels() {
            const nav = _knobNavCtx(), vid = nav ? knobNav : _knobMicVol();
            const mid = [`${vid.toUpperCase()} Volum`, `<b>${volumes[vid] ?? 100}%</b>`, nav ? `Push:ID ${knobNavId[vid] ? 'ON' : 'OFF'}` : `Push:Squelch ${(knobSq[vid] ?? true) ? 'ON' : 'OFF'}`];
            const right = (_knobEntry() || (currentMode === 'TCAS_XPDR' && fidEdit)) ? ['Data Entry', 'Push:Enter']
                        : nav ? [`${knobNav.toUpperCase()} STBY`, `<b>${typeof navStby !== 'undefined' ? navStby[knobNav.toUpperCase()] : freqs[knobNav].act}</b>`, 'Push:1-2 Hold:↕']
                        : [`${knobTune.toUpperCase()} FREQ`, `<b>${fmtCom(freqs[knobTune].stb)}</b>`, 'Push:1-2 Hold:↕'];
            return { mid, right };
        },
        state: () => ({ fid: xpdrState.flightId, fidBuf, fidEdit, spacing: comSpacing, mode: currentMode, tune: knobTune, nav: knobNav, cur: knobCur, sq: { ...knobSq }, navId: { ...knobNavId }, vol: { ...volumes }, freqs: JSON.parse(JSON.stringify(freqs)), xpdr: xpdrState.code, buf: _knobBuf() }),
    };

    // --- Render Helpers ---
    // 🎙 PTT — 고른 MIC 의 무전기(COM1 · COM2 는 그 주 주파수 · U/VHF 는 C-5000 RT1)로 누르는 동안 송신(32-callout.js kuhPtt)
    function micFreqText() {
        if (micSelected === 'COM1' || micSelected === 'COM2') return freqs[micSelected.toLowerCase()].act;
        if (micSelected === 'U/VHF') { try { const uv = typeof c5UvhfInfo === 'function' ? c5UvhfInfo() : null; return uv && uv.on ? uv.f : 'OFF'; } catch (e) { return ''; } }
        return '';
    }
    function renderPttRow() {
        const f = micFreqText(), on = micSelected && micSelected !== 'OFF';
        return `<div style="display:flex; padding: 4px 5px 6px;">
            <div class="item-btn cdu-ptt" data-ptt-kuh="1" title="누르고 있는 동안 MIC 로 고른 무전기(${micSelected || 'OFF'})의 주파수로 송신 — 사이클릭 PTT · 조이스틱 PTT 도 같다" style="flex:1; height:34px; touch-action:none;">
                <span style="font-size:10px; font-weight:bold;">🎙 PTT · ${on ? micSelected + (f ? ' ' + f : '') : 'MIC OFF'}</span><div class="status-line"></div>
            </div></div>`;
    }
    // ICS(기내 통화) — 감청 · 음량(Intercom 창과 같은 음량) · 누르면 Intercom 창(FLM 7.15 Audio & Radios)
    function renderIcsRow() {
        return `<div class="volume-row" data-aud-ics="1">
            <div class="item-btn ${monStates.ics ? 'on' : ''}" data-act="toggleMon" data-arg='["ics"]'>ICS<div class="status-line"></div></div>
            <div></div>
            <div class="wedge-slider" data-act="handleVol" data-on="pointerdown" data-arg='["intercom","$event","$el"]'>
                <span class="wedge-text">${volumes.intercom}%</span>
                <div class="wedge-fill" style="width:${volumes.intercom}%"></div>
            </div>
            <div class="freq-display-box" data-act="switchMode" data-arg='["INTERCOM"]'>
                <div style="color:white; font-size:9px; font-weight:bold;">Intercom ›</div>
                <div style="color:var(--text-cyan); font-size:8px;">${icStates.Isolate ? 'ISOLATE' : 'VOX ' + voxState.toUpperCase()}</div>
            </div>
        </div>`;
    }
    function renderAudioRow(label, id) {
        let isMicOn = (micSelected === label);
        // U/VHF — 하부 콘솔 C-5000(21-c5000.js) 의 RT1: 채널 · 주파수를 보이고, 음량은 C-5000 VOL 과 같다
        let uv = null;
        if (id === 'uvhf') { try { if (typeof c5UvhfInfo === 'function') { uv = c5UvhfInfo(); volumes.uvhf = uv.vol; } } catch (e) { _swallow(e); } }
        let freqBoxHTML = id === 'uvhf'
            ? (uv ? `<div class="freq-display-box" title="C-5000 — 채널 · 주파수는 하부 콘솔 C-5000 에서 바꾼다">
                <div style="color:white; font-size:10px; font-weight:bold;">${uv.on ? uv.f : '---.---'}</div>
                <div style="color:var(--text-cyan); font-size:8px;">${uv.on ? (uv.ch + (uv.guard ? ' G' : '')) : 'C-5000 OFF'}</div>
               </div>` : `<div></div>`)
            : `<div class="freq-display-box" data-act="switchMode" data-arg='["COM_INPUT","${id}"]'>
                <div style="color:var(--text-green); font-size:10px; font-weight:bold;">${fmtCom(freqs[id].act)}${_rxHtml(id)}</div>
                <div class="aud-stby" style="color:${knobTune === id ? '#9ff3ff' : '#fff'}; font-size:8px;">${fmtCom(freqs[id].stb)}</div>
               </div>`;

        return `<div class="volume-row">
            <div class="item-btn ${monStates[id]?'on':''}" data-act="toggleMon" data-arg='["${id}"]'>${label}<div class="status-line"></div></div>
            <div class="item-btn ${isMicOn?'on':''}" data-act="setMic" data-arg='["${label}"]'>MIC<div class="status-line"></div></div>
            <div class="wedge-slider" data-act="handleVol" data-on="pointerdown" data-arg='["${id}","$event","$el"]'>
                <span class="wedge-text">${volumes[id]}%</span>
                <div class="wedge-fill" style="width:${volumes[id]}%"></div>
            </div>
            ${freqBoxHTML}
        </div>`;
    }

    function renderNavRow(label, id) {
        return `<div style="display: grid; grid-template-columns: 60px 1fr 80px; align-items: center; margin-bottom: 7px; gap: 6px;">
            <div class="item-btn ${monStates[id]?'on':''}" data-act="toggleMon" data-arg='["${id}"]'>${label}<div class="status-line"></div></div>
            <div class="wedge-slider" data-act="handleVol" data-on="pointerdown" data-arg='["${id}","$event","$el"]'>
                <span class="wedge-text">${volumes[id]}%</span>
                <div class="wedge-fill" style="width:${volumes[id]}%"></div>
            </div>
            <div class="freq-display-box" style="align-items:center; padding:0; justify-content:center; cursor:pointer;" data-act="openNavSel" data-arg='["${id}"]'>
                <div style="display:flex; gap:4px; font-size:12px; font-weight:bold; margin-bottom:2px;">
                    <span style="color:var(--text-green);">${_navAct(id)}</span>
                    <span style="color:white;">${_navIdent(id)}</span>
                    ${knobNavId[id] ? '<span class="knob-navid" style="color:#fff;border:1px solid #fff;font-size:9px;padding:0 2px;">ID</span>' : ''}
                </div>
                <div style="color:var(--text-cyan); font-size:9px; font-weight:bold;">▾ 표지 선택</div>
            </div>
        </div>
        <div style="display:flex; gap:5px; margin:-3px 0 8px 66px; align-items:center;">
            <span style="color:#9ab; font-size:9px;">STBY</span><span class="nav-stby" style="color:var(--text-cyan); font-size:12px; font-weight:bold; min-width:44px;">${typeof navStby !== 'undefined' ? navStby[id.toUpperCase()] : freqs[id].stb}</span>
            <div class="item-btn" style="height:24px; flex:0 0 34px; font-size:12px;" data-act="navSwap" data-arg='["${id.toUpperCase()}"]'>↕</div>
            <div class="item-btn ${typeof navDmeHold !== 'undefined' && navDmeHold[id.toUpperCase()] ? 'on' : ''}" style="height:24px; flex:0 0 66px; font-size:9px;" data-act="navDmeHoldToggle" data-arg='["${id.toUpperCase()}"]'>DME HOLD<div class="status-line"></div></div>
        </div>`;
    }
    // NAV 활성은 실제 튜닝(01-state.js navRadios) — CDU 값은 그것을 따른다
    const _navAct = id => { try { const r = navRadios[id.toUpperCase()]; return r && r.freq ? Number(r.freq).toFixed(2) : freqs[id].act; } catch (e) { return freqs[id].act; } };
    const _navIdent = id => { try { const r = navRadios[id.toUpperCase()]; return r ? (r.id || '') : freqs[id].id; } catch (e) { return freqs[id].id; } };

    // ── NAV1/NAV2 VOR 튜닝 화면 ──
    let _navSelTarget = 'nav1';   // 현재 튜닝 대상 무선
    function openNavSel(id) { _navSelTarget = id; switchMode('NAV_SEL'); }
    function renderNavSelectScreen(container, footer, title) {
        title.innerText = (_navSelTarget === 'nav1' ? 'NAV1' : 'NAV2') + ' — 항행표지 선택';
        const cur = freqs[_navSelTarget];
        // 한 줄 = 한 표지소. VOR 은 하늘색, 로컬라이저는 분홍(지도 심볼과 같은 색).
        const row = (id, name, freq, col) => {
            const sel = (id === cur.id) ? 'border-color:#00e5ff;background:#03202a;' : '';
            return `<div data-act="pickNavVor" data-arg='["${id}"]' style="display:grid;grid-template-columns:56px 1fr 64px;align-items:center;gap:8px;
                padding:9px 10px;margin-bottom:6px;border:1px solid #234;border-radius:6px;cursor:pointer;${sel}">
                <span style="color:#fff;font-weight:bold;font-size:13px;">${id}</span>
                <span style="color:#9fb4c8;font-size:11px;">${name}</span>
                <span style="color:${col};font-weight:bold;font-size:12px;text-align:right;">${freq}</span>
            </div>`;
        };
        const grp = t => `<div style="color:#6a8494;font-size:9px;letter-spacing:1px;margin:10px 2px 5px;">${t}</div>`;
        const vorRows = (typeof ENR_VORS !== 'undefined' ? ENR_VORS : []).filter(v => v.freq)
            .map(v => row(v.id, v.name, v.freq, '#00e5ff')).join('');
        // 로컬라이저는 공항끼리 주파수가 겹친다 — 이름으로 고르면 그 국이 확실히 잡힌다.
        const locs = (typeof LOC_STATIONS !== 'undefined' ? LOC_STATIONS : []);
        const locRows = locs.map(v => row(v.id, `${v.name} RWY ${v.rwy} LOC`, v.freq, '#f06292')).join('');
        // 함정 TACAN — 움직이는 함정이 국(로컬라이저 꼴 · 고정 채널 110X)
        const shipRow = row('I-SHP', '함정 TACAN (함정 따라 움직임)', '110X', '#ff5a5a');
        const rows = grp('함정 TACAN') + shipRow + grp('VOR · VORTAC') + vorRows +
                     (locRows ? grp(`로컬라이저(LOC) — ${locs.length}개소`) + locRows : '');
        container.innerHTML = `<div style="padding:8px 6px;overflow-y:auto;height:100%;">
            <div style="color:#9fb4c8;font-size:10px;margin-bottom:8px;">현재: <b style="color:#00e5ff;">${cur.id||'----'} ${cur.act||''}</b>
                &nbsp;·&nbsp;명칭을 선택하거나 아래 버튼으로 주파수를 직접 입력하세요.
                <br><span style="color:#6a8494;">로컬라이저는 여러 공항이 같은 주파수를 씁니다 —
                주파수만 넣으면 <b>가장 가까운 국</b>이 잡힙니다.</span></div>
            <div data-act="switchMode" data-arg='["COM_INPUT","${_navSelTarget}"]' style="text-align:center;padding:9px;margin-bottom:10px;
                border:1px solid #b8860b;border-radius:6px;color:#facc15;font-weight:bold;font-size:12px;cursor:pointer;">⌨ 직접 주파수 입력</div>
            ${rows}
        </div>`;
        footer.innerHTML = cduFooter("switchMode('AUDIO')");
    }
    // 명칭 선택 → 무선 튜닝 + PFD 연동 (VOR · 로컬라이저 공용)
    function pickNavVor(vorId) {
        const v = _resolveVor(null, vorId);
        if (!v) return;
        freqs[_navSelTarget].act = v.freq;
        freqs[_navSelTarget].id  = v.id;
        try { setNavRadio(_navSelTarget === 'nav1' ? 'NAV1' : 'NAV2', v.freq, v.id); } catch(e) { _swallow(e); }
        switchMode('AUDIO');
    }

    function renderMissionRow(label, id) {
        let isMicOn = (micSelected === label);
        let rightBox = '';
        
        if (id === 'vhffm') {
            rightBox = `<div style="background:black; border:0.7px solid #444; border-radius:4px; height:35px;"></div>`;
        } else if (id === 'hf') {
            rightBox = `<div class="freq-display-box" style="align-items:flex-start; justify-content:center; padding:2px 6px; cursor:pointer;" data-act="switchMode" data-arg='["HF_CONTROL"]'>
                            <div style="display:flex; justify-content:space-between; align-items:center; width:100%;">
                                <div style="color:white; font-size:14px; font-weight:bold;">${freqs.hf.act}</div>
                                <div style="color:var(--text-cyan); font-size:8px; font-weight:bold; margin-top:2px;">${hfState.sql}</div>
                            </div>
                            <div style="color:var(--text-cyan); font-size:8px; font-weight:bold; text-align:left; margin-top:2px;">${hfState.emission}</div>
                        </div>`;
        }
        
        return `<div class="volume-row" style="margin-bottom:0;">
            <div class="item-btn ${monStates[id]?'on':''}" data-act="toggleMon" data-arg='["${id}"]'>${label}<div class="status-line"></div></div>
            <div class="item-btn ${isMicOn?'on':''}" data-act="setMic" data-arg='["${label}"]'>MIC<div class="status-line"></div></div>
            <div class="wedge-slider" data-act="handleVol" data-on="pointerdown" data-arg='["${id}","$event","$el"]'>
                <span class="wedge-text">${volumes[id]}%</span>
                <div class="wedge-fill" style="width:${volumes[id]}%"></div>
            </div>
            ${rightBox}
        </div>`;
    }

    // --- Control Logics ---
    function toggleHfTuning() { hfState.tuning = hfState.tuning === 'Simplex' ? 'Duplex' : 'Simplex'; renderContent(); }
    function toggleHfEmission() {
        const modes = ['LSB V', 'USB V', 'AM'];
        hfState.emission = modes[(modes.indexOf(hfState.emission) + 1) % modes.length]; renderContent();
    }
    function toggleHfSql() {
        const sqls = ['SQ0', 'SQ1', 'SQ2', 'SQ3'];
        hfState.sql = sqls[(sqls.indexOf(hfState.sql) + 1) % sqls.length]; renderContent();
    }
    function toggleHfPwr() {
        const pwrs = ['Low', 'Mid', 'High'];
        hfState.pwr = pwrs[(pwrs.indexOf(hfState.pwr) + 1) % pwrs.length]; renderContent();
    }

    function setXpdrMode(m) { xpdrState.mode = m; try { if (typeof tcasSetMode === 'function') tcasSetMode(m); } catch (e) { _swallow(e); } renderContent(); }   // TCAS 모드도 함께(33-train4.js)
    function toggleAdsb() { xpdrState.adsb = !xpdrState.adsb; renderContent(); }
    
    function addXpdrInput(num) {
        if (!hasStartedTyping) { xpdrInput = num; hasStartedTyping = true; }
        else if (xpdrInput.length < 4) { xpdrInput += num; }
        renderContent();
        _xpdrAutoArm();
    }
    // 넷째 숫자를 넣고 1.5 초 지나면 저절로 Enter(FLM 7.15 데이터 입력)
    function _xpdrAutoArm() {
        clearTimeout(xpdrAutoT);
        if (!(hasStartedTyping && xpdrInput.length === 4)) return;
        const v = xpdrInput;
        xpdrAutoT = setTimeout(() => { if (currentMode === 'XPDR_CODE' && hasStartedTyping && xpdrInput === v) confirmXpdr(); }, 1500);
    }
    function backspaceXpdr() {
        if (!hasStartedTyping) { hasStartedTyping = true; }
        xpdrInput = xpdrInput.slice(0, -1); renderContent();
    }
    function setXpdrPreset(code) { xpdrInput = code; hasStartedTyping = true; renderContent(); _xpdrAutoArm(); }
    // IDENT — CNS 막대 XPDR 칸에 18 초 동안 IDENT
    function flashIdent() {
        xpdrIdentUntil = Date.now() + 18000;
        cduNotify(`XPDR IDENT · ${xpdrState.code}`);
        renderContent();
        setTimeout(updateHeaderUI, 18100);
    }
    const xpdrIdentOn = () => Date.now() < xpdrIdentUntil;
    function confirmXpdr() {
        clearTimeout(xpdrAutoT);
        if (hasStartedTyping && xpdrInput.length === 4 && xpdrInput !== xpdrState.code) { xpdrState.code = xpdrInput; cduNotify(`XPDR 코드 ${xpdrState.code}`); }
        switchMode('XPDR_MODE');
    }

    function toggleIsolate() {
        icStates.Isolate = !icStates.Isolate;
        if (icStates.Isolate) {
            icStates.CoPilot = true; icStates.Pilot = true;
            icStates.Crew1 = false; icStates.Pass = false; icStates.Crew2 = false; icStates.wICS = false;
            icStates.Loop1 = false; icStates.Loop2 = false; icStates.Loop5 = false;
        }
        renderContent();
    }

    // 음향 제어반 고르기 — ACP1 기장 · ACP2 부기장 · ACP3 승무원(그 자리의 감청 · 음량을 이 CDU 로)
    const IC_ACP_USER = { 1: 'Pilot', 2: 'CoPilot', 3: 'Crew' };
    function setAcp(n) { n = +n; if (IC_ACP_USER[n]) icStates.acp = n; renderContent(); }
    function toggleIC(name) { 
        icStates[name] = !icStates[name]; 
        if (name === 'Loop1' && icStates.Loop1) { icStates.Crew1 = true; icStates.Crew2 = true; icStates.Isolate = false; } 
        else if (name === 'Loop2' && icStates.Loop2) { icStates.Pass = true; icStates.Isolate = false; } 
        else if (name === 'Loop5' && icStates.Loop5) {
            icStates.CoPilot = true; icStates.Pilot = true; icStates.Crew1 = true;
            icStates.Pass = true; icStates.Crew2 = true; icStates.wICS = true;
            icStates.Isolate = false;
        }
        if (['Crew1', 'Pass', 'Crew2', 'wICS'].includes(name) && icStates[name]) { icStates.Isolate = false; }
        renderContent(); 
    }

    function setMic(label) { 
        if (micSelected === label) { micSelected = 'OFF'; } else { micSelected = label; }
        renderContent(); 
    }
    function toggleMon(id) { monStates[id] = !monStates[id]; renderContent(); }

    function updateHeaderUI() {
        const topMic = document.getElementById('top-mic-val');
        if(topMic) {
            if (micSelected === 'OFF' || !micSelected) { topMic.innerText = ''; } 
            else { topMic.innerText = micSelected; }
        }
        
        let monArr = [];
        if(monStates.com1) monArr.push("1"); 
        if(monStates.com2) monArr.push("2"); 
        if(monStates.uvhf) monArr.push("M");
        let monText = monArr.length ? monArr.join('/') : 'OFF';
        if(monStates.vhffm && audioTab === 'Mission') { monText = "VHF-FM"; }

        const topMon = document.getElementById('top-mon-val');
        if(topMon) topMon.innerText = monText;

        if(document.getElementById('h-com1-act')){
            document.getElementById('h-com1-act').innerText = fmtCom(freqs.com1.act);
            document.getElementById('h-com1-stb').innerText = fmtCom(freqs.com1.stb);
            document.getElementById('h-com2-act').innerText = fmtCom(freqs.com2.act);
            document.getElementById('h-com2-stb').innerText = fmtCom(freqs.com2.stb);
        }

        const xpdrModeElem = document.getElementById('top-xpdr-mode');
        if(xpdrModeElem) {
            let shortMode = xpdrState.mode.toUpperCase();
            if(shortMode === 'ALTITUDE REPORTING') shortMode = 'ALT';
            if(shortMode === 'TA ONLY') shortMode = 'TA';
            xpdrModeElem.innerText = shortMode;
        }
        const xpdrNameElem = document.getElementById('top-xpdr-name');   // 위 막대 — 고른 트랜스폰더(TCAS > Transponder > Active)
        if (xpdrNameElem && xpdrNameElem.innerText !== xpdrState.active) xpdrNameElem.innerText = xpdrState.active;
        const xpdrCodeElem = document.getElementById('top-xpdr-code');
        if(xpdrCodeElem) xpdrCodeElem.innerText = xpdrState.code;
        if (xpdrModeElem && xpdrIdentOn()) xpdrModeElem.innerText = 'IDENT';
        // 대기 — 노브로 맞추는 쪽 연청록 · 다른 쪽 흰색 / 활성 옆 RX(스켈치 꺼짐) · TX(송신 중 — 그 무전기는 듣지 않는다)
        ['com1', 'com2'].forEach(k => {
            const st = document.getElementById(`h-${k}-stb`);
            if (st) st.classList.toggle('tune', knobTune === k && !_knobNavCtx());
            const rx = document.getElementById(`h-${k}-rx`), t = _rxTag(k);
            if (rx && rx.textContent !== t) { rx.textContent = t; rx.classList.toggle('tx', t === 'TX'); }
        });
    }
    const _rxTag = k => txCom === k.toUpperCase() ? 'TX' : (knobSq[k] === false ? 'RX' : '');
    const _rxHtml = k => { const t = _rxTag(k); return t ? `<span class="rx-tag${t === 'TX' ? ' tx' : ''}">${t}</span>` : ''; };
    // 송신(32-callout.js kuhPtt → appHookRun('radioTx'))
    appHook('radioTx', (on, t) => {
        txCom = on && t ? t.name : null;
        updateHeaderUI();
        if (currentMode === 'AUDIO') renderContent();
    });

    function handleVol(id, e, el) {
        const s = el || e.currentTarget;   // 위임에서는 currentTarget이 #cdu-wrap이므로 요소를 직접 받는다
        try { s.setPointerCapture(e.pointerId); } catch (er) { _swallow(er); }   // 📱 기기 분리(71-devscr.js)가 흉내 낸 누름에는 잡을 포인터가 없을 수 있다
        const update = (pe) => {
            const r = s.getBoundingClientRect();
            volumes[id] = Math.round(clamp((pe.clientX - r.left) / r.width * 100, 0, 100));
            if (id === 'uvhf') { try { if (typeof c5SetVolPct === 'function') c5SetVolPct(volumes[id]); } catch (er) { _swallow(er); } }   // C-5000 VOL 과 같다
            s.querySelector('.wedge-fill').style.width = volumes[id] + '%';
            if(s.querySelector('.wedge-text')) s.querySelector('.wedge-text').innerText = volumes[id] + '%';
        };
        update(e); s.onpointermove = update; s.onpointerup = () => s.onpointermove = null;
    }

    function swapFreq(id) { 
        if(!freqs[id]) return;
        [freqs[id].act, freqs[id].stb] = [freqs[id].stb, freqs[id].act];
        if (id === 'com1' || id === 'com2') comRecentAdd(freqs[id].act);
        renderContent();
    }

    // --- Input Handling Logic ---
    function addInput(num) {
        if (!hasStartedTyping) {
            currentInput = num;
            hasStartedTyping = true;
        } else if (currentMode === 'PERF_INPUT') {
            if (num === '-' && currentInput.length > 0) return;
            if (currentInput.length < 6) currentInput += num;
        } else if (currentInput.length < 7) {
            currentInput += num;
        }
        renderContent();
    }

    function backspaceInput() {
        if (!hasStartedTyping) {
            hasStartedTyping = true;
            if(currentMode === 'PERF_INPUT') currentInput = String(perfData[inputTarget] ?? '0');
        }
        currentInput = currentInput.slice(0, -1);
        renderContent();
    }

    function confirmPerfInput() { 
        if (hasStartedTyping && currentInput !== "" && currentInput !== "-") {
            perfData[inputTarget] = currentInput;
        }
        switchMode('PERF');
    }

    // --- SELCAL Input Logic ---
    function addSelcalInput(char) {
        if (!hasStartedTyping) {
            selcalInput = "";
            hasStartedTyping = true;
        }
        if (selcalInput.length >= 4) return;
        if (selcalInput.includes(char)) return; 

        if (selcalInput.length === 1 && char <= selcalInput[0]) return;
        if (selcalInput.length === 3 && char <= selcalInput[2]) return;

        selcalInput += char;
        renderContent();
    }

    function backspaceSelcal() {
        if (!hasStartedTyping) {
            hasStartedTyping = true;
            selcalInput = selcalCode;
        }
        selcalInput = selcalInput.slice(0, -1);
        renderContent();
    }

    function confirmSelcal() {
        if (hasStartedTyping && selcalInput.length === 4) {
            selcalCode = selcalInput;
        }
        switchMode('AUDIO');
        switchAudioTab('Mission');
    }

    function saveInputAndReturn() {
        if (hasStartedTyping && currentInput.length >= 3) {
            let v = currentInput;
            if (inputTarget === 'hf') {
                if (!v.includes('.') && v.length > 2) v = v.slice(0, 2) + "." + v.slice(2);
            } else {
                if (!v.includes('.') && v.length > 3) v = v.slice(0, 3) + "." + v.slice(3);
            }
            // NAV1/NAV2는 입력 주파수를 즉시 활성(ACT)으로 튜닝 + VOR 자동 매칭 + PFD 연동
            if (inputTarget === 'nav1' || inputTarget === 'nav2') {
                freqs[inputTarget].act = v;
                // VOR + 로컬라이저 (_resolveVor) — 같은 주파수를 여러 LOC 이 쓰면 가까운 국
                let match = _resolveVor(v, null);
                freqs[inputTarget].id = match ? match.id : '';
                try { setNavRadio(inputTarget === 'nav1' ? 'NAV1' : 'NAV2', v, match ? match.id : null); } catch(e) { _swallow(e); }
            } else {
                freqs[inputTarget].stb = v;
            }
        }
        let backMode = inputTarget === 'hf' ? 'HF_CONTROL' : 'AUDIO';
        switchMode(backMode, inputTarget);
    }

    // XFER — COM 은 넣은 값을 대기(STBY)에 두고 활성과 맞바꾼다.
    // NAV 는 대기 개념이 없다(무선 행에도 활성 주파수와 명칭만 보인다).
    // 그래서 종전처럼 맞바꾸면 방금 넣은 값이 대기로 밀려나고 옛 주파수가
    // 다시 활성이 됐다 — 넣어도 반영되지 않는 것처럼 보이던 원인이다.
    // NAV 에서는 ENTER 와 같이 그대로 튜닝만 한다.
    function handleInputXfer() {
        const tgt = inputTarget;
        saveInputAndReturn();
        if (!String(tgt).startsWith('nav')) swapFreq(tgt);
    }

    function confirmInput() { 
        saveInputAndReturn();
    }


switchMode('HOME');

    // ── CDU 액션 등록 ───────────────────────────────────────────────
    // data-act 이름 → 실제 함수. 여기 없는 이름을 쓰면 콘솔에 경고가 찍히므로,
    // 예전처럼 버튼이 조용히 죽지 않는다. 복합 동작은 아래에서 합성 액션으로 만든다.
    cduRegister({
      perfSetTab,
      perfCfgSet,
      perfUseDefaults,
      fidEditToggle,
      joyPick,
      joyUnbind,
      joyHidPick,
      joyHidDrop,
      joyAxPick,
      joyAxUnbind,
      joyAxFlip, joyAxTuneAct, joyAxTuneResetAct,
      joyDevTog,
      joyAxAbs,
      joyResetBinds, joyCenterNow,
      addInput,
      addSelcalInput,
      addXpdrInput,
      afldCancelPick,
      afldPick,
      afldPutCom,
      afldPutNav,
      afldFav,
      afldToggleAll,
      backspaceInput,
      backspaceSelcal,
      backspaceXpdr,
      cduOpenMap,
      cnsMicToggle, cnsMonToggle, cnsComStby, cduMsgOpen, cduMsgClear, msgTabSet, cduScroll,
      openFindCom, findTabSet, findPick, comFavDel, comFavHere, setComSpacing,
      clInto,
      clOpen,
      clResetLeaf,
      clSibling,
      clToggle,
      clTab,
      clNext,
      clOptOpen,
      clOptSet,
      confirmInput,
      confirmPerfInput,
      confirmSelcal,
      confirmXpdr,
      flashIdent,
      handleInputXfer,
      handleVol,
      openAirfield,
      openAudioCom: () => { switchMode('AUDIO'); switchAudioTab('COM'); },
      openFlightPlan,
      openNavSel,
      openProc: () => { cduGo('plan'); fpGo('IFR'); },
      openUbikais,
      acSysOpen, wptOpen, navaidAdd, navSortToggle,
      pickNavVor,
      setMic,
      setVoxMode,
      setXpdrMode,
      setXpdrPreset,
      tcasCduMode, tcasCduSet, tcasCduCycle, tcasCduXpdr, tcasCduTest,
      swapFreq,
      switchAudioTab,
      switchMode,
      toggleAdsb,
      toggleClicks,
      toggleHfEmission,
      toggleHfPwr,
      toggleHfSql,
      toggleHfTuning,
      toggleIC,
      setAcp,
      toggleIsolate,
      toggleMon,
      tpAddPoint,
      tpApplyIcon,
      tpDelPoint,
      tpDelTrack,
      tpExportPoints,
      tpExportTrack,
      tpFolderAdd,
      tpFolderBack,
      tpFolderDel,
      tpFolderOpen,
      tpFolderRename,
      tpHideTrackAndBack: () => { tpHideTrack(); switchMode('TRACKPOINT'); },
      tpIconCancel,
      tpImportPoints,
      tpImportTrack,
      tpLoadTrack,
      tpNavPoint,
      tpPickIcon,
      tpRepoBack,
      tpRepoImport,
      tpRepoOpen,
      tpSaveTrackFromFP,
      tpSelAll,
      tpSelNone,
      tpSelToggle,
      tpSetColor,
      tpSetTab,
      tpShowTrack,
      utilFocus,
      utilFuelDensity,
      utilNumKey,
      utilOpen,
      utilTasHere,
      utilSunHere,
    });

    // ── 밖으로 공개하는 이름 ───────────────────────────────────────
    // 함수: CDU 밖 JS 또는 위임이 닿지 않는 인라인 핸들러(지도 팝업)에서 호출
    window.switchMode        = switchMode;         // 앱 각처 + cduFooter의 인라인 문자열
    // 지금 CDU 화면 이름 · 다시 그리기(18-system.js SYSTEM FULL/HALF 단추가 푸터를 고쳐 그릴 때)
    window.cduMode           = () => currentMode;
    // 체크리스트 전체(정상 · 특수 · 비상) — 가상 부조종사(40-crew.js)가 읽어 준다
    window.cduChecklistRoot  = () => _clRoot();
    window.cduRerender       = () => { try { renderContent(); } catch (e) { _swallow(e); } };
    // C-5000 VOL 노브(21-c5000.js) → CDU U/VHF 음량
    window.cduSetUvhfVol     = v => { volumes.uvhf = clamp(Math.round(v), 0, 100); if (currentMode === 'AUDIO') { try { renderContent(); } catch (e) { _swallow(e); } } };
    // 하부 콘솔 MPP 의 COM2(19-lower.js) — COM2 주 · 예비 채널을 둘 다 121.500(GUARD)으로 맞춘다
    window.cduCom2Guard      = () => { freqs.com2.act = '121.500'; freqs.com2.stb = '121.500'; monStates.com2 = true; try { renderContent(); } catch (e) { _swallow(e); } };
    window.cduCom2Freqs      = () => ({ act: freqs.com2.act, stb: freqs.com2.stb });
    // Bell 206 항공전자 스택(26-b206radio.js) — COM1 · COM2 · NAV1 · NAV2 의 주 · 예비 주파수를 그 무전기대로(문자열 · 소수 셋 / 둘)
    window.cduSetRadio       = (k, act, stb) => {
        if (!freqs[k]) return null;
        const d = k.startsWith('nav') ? 2 : 3;
        if (Number.isFinite(+act)) freqs[k].act = (+act).toFixed(d);
        if (Number.isFinite(+stb)) freqs[k].stb = (+stb).toFixed(d);
        try { if (currentMode === 'AUDIO') renderContent(); } catch (e) { _swallow(e); }
        return { act: freqs[k].act, stb: freqs[k].stb };
    };
    window.cduRadio          = k => freqs[k] ? { act: freqs[k].act, stb: freqs[k].stb } : null;
    // FLM 7.15 — 알림(MSG) · 즐겨찾기 · 최근(Airport INFO 의 Load Frequency 가 쓴다) · PFD 활성 COM 칸(03-pfd.js)
    window.cduNotify         = t => cduNotify(t);
    window.cduMsgUnread      = () => cduMsgUnseen > 0;
    window.cduMsgOpen        = tab => cduMsgOpen(tab);       // 알림 창 그 탭으로(09j TEL 단추 → Telephone)
    window.cduMsgTabNow      = () => msgTab;
    window.cduScreenAdd      = (mode, fn) => { CDU_EXT[mode] = fn; };   // 뒤 파일이 CDU 화면을 더한다(09j · 09k)
    window.cduComFavAdd      = (f, n) => comFavAdd(f, n);
    window.cduComRecentAdd   = f => comRecentAdd(f);
    window.cduComList        = () => ({ recent: [...comRecent], fav: comFav.map(x => ({ ...x })) });
    window.cduPfdCom         = () => {
        const k = micSelected === 'COM1' ? 'com1' : micSelected === 'COM2' ? 'com2' : null;
        if (!k) return { name: micSelected && micSelected !== 'OFF' ? micSelected : 'MIC OFF', f: '', tag: '' };
        return { name: micSelected, f: fmtCom(freqs[k].act), tag: _rxTag(k) };
    };
    window.cduFreqs          = () => freqs;   // 무전기 주파수 그 자체(09i-cdu-afld.js 비행장 정보가 COM · NAV 에 넣는다)
    window.cduMonOn          = k => !!monStates[k];   // 감시(MON)를 켰는가 — 72-radio 가 듣는 무전기를 고른다
    // 흰수리 PTT(32-callout.js kuhPtt) — 지금 고른 MIC(COM1 · COM2 · U/VHF · VHF-FM · PA · OFF)
    window.cduMic            = () => micSelected;
    window.cduMicFreq        = () => micFreqText();
    // Bell 206 트랜스폰더(26-b206radio.js) — 코드를 CDU XPDR 과 같게(넣으면 바꾸고 · 돌려준다)
    window.cduXpdrCode       = c => { if (/^[0-7]{4}$/.test(String(c || ''))) { xpdrState.code = String(c); try { const e = document.getElementById('top-xpdr-code'); if (e) e.innerText = xpdrState.code; if (currentMode === 'XPDR') renderContent(); } catch (e) { _swallow(e); } } return xpdrState.code; };
    window._tpRenderMapPoints= _tpRenderMapPoints; // 시작 시 저장된 지도 포인트 복원
    window.tpMapHide         = tpMapHide;          // 지도 포인트 팝업(#cdu-wrap 밖)
    window.tpMapAddFpl       = tpMapAddFpl;
    window.tpMapDirect       = tpMapDirect;
    // SIM 모드가 PERF 자료를 그대로 쓰도록 내보낸다(기준 토크·상승률 변환)
    window.perfHoverTq       = (...a) => _perfHovMod(perfHoverTq(...a), perfWeightLb());   // 보정(09a perfModAdd — 팬더 · W&B · 호이스트)을 얹어
    window.perfTqForVs       = (...a) => perfTqForVs(...a);
    window.perfVsForTq       = (...a) => perfVsForTq(...a);
    window.perfVy            = (...a) => perfVy(...a);
    window.perfMta           = (...a) => perfMta(...a);
    window.perfWeightLb      = (...a) => _perfWtMod(perfWeightLb(...a));
    // 상태 변수: 밖에서 '현재 값'을 읽으므로 접근자로 공개(스냅샷이면 갱신이 안 됨)
    Object.defineProperties(window, {
      currentMode:    { get: () => currentMode,    configurable: true },
    });
})();
