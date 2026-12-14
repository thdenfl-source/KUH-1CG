// ─────────────────────────────────────────────────────────────
// 09h-cdu-home-perf.js — CDU 화면 셋째 조각(09b-cdu-screens.js 가 120KB 에 가까워 미리 덜었다)
//   Waypoint Info(VOR · NDB · Airport · INT · VRP · User 목록) · 홈 · Weather · Aircraft Systems(계통 화면) · UBIKAIS · PERF(Config · Hover · Cruise)
//   09b 의 닫힌 함수(클로저)에서 꺼내 전역으로 둔다 — 09b 가 이 이름들을 그대로 부르고(화면 그리기 · data-act 등록),
//   이것은 09b 가 밖으로 내놓은 것만 쓴다: switchMode · cduRerender(다시 그리기). PERF 엔진은 09a 의 CDU_PERF 를 함수 안에서 풀어 쓴다
//   (perfVsForTq 같은 이름을 전역에 만들면 09b 가 내놓는 window.perf* 감싸기를 가린다).
//   09b 보다 먼저 읽힌다(index.html) — 09b 의 이름은 함수 안에서만 부르므로 읽는 차례에 걸리지 않는다(관리 15).
// ─────────────────────────────────────────────────────────────
function wptOpen(id) {
    // Create Waypoint — Flight Plan 의 Add WPT 와 같은 화면(ADD WAYPOINT)을 연다
    if (id === 'wpt_create') { try { openFlightPlan(); fpGo('ADD'); } catch (e) { _swallow(e); } return; }
    // User WPT — 사용자 지점 자료(LAT/LON · RAD/DIS · RAD/RAD 로 만들기 · 최대 1000 — 09m-cdu-fpl.js)
    if (id === 'wpt_user') { gtUsrOpen(''); return; }
    // VOR · NDB — GPX 에서 만든 목록(20-navaids.js)을 보이고, 고르면 Flight Plan 에 넣는다
    // Airport — ICAO 이름이 있는 비행장(04-map.js AIRPORTS_KR)도 같은 목록으로
    // INT — 교차점(20-navaids.js NAVAID_INT — AIP 항로 픽스 · 항로 VOR · js/data 한 곳)
    // VRP · User Waypoint — Track & Point 폴더의 지점
    const K = { wpt_vor: 'VOR', wpt_ndb: 'NDB', wpt_apt: 'APT', wpt_int: 'INT', wpt_vrp: 'VRP', wpt_user: 'USER' }[id];
    if (K) { _navKind = K; switchMode('NAVLIST'); }
}
// Track & Point 폴더의 지점 — VRP 는 이름에 VRP 가 든 폴더 · USER 는 그 밖의 폴더
function _tpNavPts(vrp) {
    const F = typeof tpFolders === 'function' ? tpFolders() : [];
    return F.filter(f => /VRP/i.test(f.name || '') === vrp).flatMap(f => (f.pts || [])
        .filter(p => Number.isFinite(+p.lat) && Number.isFinite(+p.lon))
        .map(p => ({ id: String(p.name || '?').slice(0, 12), name: f.name, freq: '', lat: +p.lat, lon: +p.lon })));
}
let _navKind = 'VOR', _navSort = 'DIST';
// 목록 자료 — VOR · NDB 는 20-navaids.js, Airport 는 AIRPORTS_KR(ICAO · 이름 · 좌표)
function _navSrc(kind) {
    if (kind === 'APT') return (typeof AIRPORTS_KR !== 'undefined' ? AIRPORTS_KR : []).map(a => ({ id: a.icao, name: a.name, freq: '', lat: a.lat, lon: a.lon }));
    if (kind === 'VOR') return typeof NAVAID_VOR !== 'undefined' ? NAVAID_VOR : [];
    if (kind === 'INT') return typeof NAVAID_INT !== 'undefined' ? NAVAID_INT : [];
    if (kind === 'VRP') return _tpNavPts(true);
    if (kind === 'USER') return _tpNavPts(false);
    return typeof NAVAID_NDB !== 'undefined' ? NAVAID_NDB : [];
}
function _navList() {
    const L = _navSrc(_navKind);
    return L.map((n, i) => ({ n, i, d: distance(S.lat, S.lon, n.lat, n.lon), b: bearing(S.lat, S.lon, n.lat, n.lon) }));
}
function navSortToggle() { _navSort = _navSort === 'DIST' ? 'NAME' : 'DIST'; switchMode('NAVLIST'); }
// 목록에서 고른 시설을 Flight Plan 끝에 넣고 Flight Plan 을 보인다
function navaidAdd(kind, i) {
    const L = _navSrc(kind), n = L && L[i];
    if (!n) return;
    try { pushWP({ ident: n.id, lat: n.lat, lon: n.lon, name: n.name, navaid: kind, freq: n.freq || '' }); } catch (e) { _swallow(e); }
    try { openFlightPlan(); } catch (e) { _swallow(e); }
}
function renderNavList(container, footer, title) {
    title.innerText = { APT: 'Airport', USER: 'User Waypoint' }[_navKind] || _navKind;
    const rows = _navList().sort((a, b) => _navSort === 'DIST' ? a.d - b.d : a.n.id.localeCompare(b.n.id));
    const col = (_navKind === 'VOR' || _navKind === 'INT') ? '#2ab4f0' : _navKind === 'APT' ? '#e040c8' : (_navKind === 'VRP' || _navKind === 'USER') ? '#f08c1e' : '#d23aa8';
    const html = rows.map(r => {
        const sub = r.n.name !== r.n.id ? r.n.name : '';
        return `<div class="nav-row" data-act="navaidAdd" data-arg='["${_navKind}", ${r.i}]' style="display:grid;grid-template-columns:1fr 62px 70px;align-items:center;gap:6px;padding:8px 10px;margin-bottom:5px;border:1px solid #234;border-radius:6px;cursor:pointer;">` +
            `<span><b style="color:${col};font-size:13px;">${r.n.id}</b>${sub ? ` <span style="color:#9fb4c8;font-size:10px;">${sub}</span>` : ''}</span>` +
            `<span style="color:#7fe0c0;font-size:10px;text-align:right;">${r.n.freq || ''}</span>` +
            `<span style="color:#fff;font-size:11px;text-align:right;">${fmtA(toMag(r.b))}° ${r.d < 100 ? r.d.toFixed(1) : Math.round(r.d)}NM</span></div>`;
    }).join('') || ((_navKind === 'VRP' || _navKind === 'USER') ? `<div class="nav-empty" style="color:#9fb4c8;font-size:11px;line-height:1.6;padding:14px 8px;text-align:center;">` +
        (_navKind === 'VRP' ? '넣어 둔 VRP 가 없습니다.<br>Track &amp; Point → POINT 에서 이름에 <b style="color:#f08c1e">VRP</b> 가 든 폴더를 만들고<br>지점을 넣거나 파일로 들여오면 여기에 보입니다.'
                            : '넣어 둔 지점이 없습니다.<br>Track &amp; Point → POINT 에서 지점을 넣거나<br>지도를 길게 눌러 만들면 여기에 보입니다.') +
        `<div data-act="tpSetTab" data-arg='["POINT"]' style="cursor:pointer;margin:12px auto 0;width:max-content;padding:7px 12px;border-radius:6px;border:1px solid #f08c1e;color:#f08c1e;font-weight:bold;">Track &amp; Point 열기</div></div>` : '');
    container.innerHTML = `<div style="padding:8px 6px;overflow-y:auto;height:100%;">` +
        `<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;gap:8px;">` +
        `<div style="color:#9fb4c8;font-size:10px;">${rows.length}곳 · 누르면 Flight Plan 끝에 넣습니다 · 방위/거리는 지금 자리에서</div>` +
        `<div data-act="navSortToggle" style="cursor:pointer;padding:6px 10px;border-radius:6px;font-weight:bold;font-size:11px;border:1px solid #4a90d9;color:#7ab8f5;white-space:nowrap;">${_navSort === 'DIST' ? '거리순' : '이름순'}</div></div>` +
        html + `</div>`;
    footer.innerHTML = cduFooter("switchMode('WPTINFO')");
}
// 홈 배열(사용자 지정) — 4칸씩: MAP·Aircraft Systems·PERF·Charts / Flight Plan·PROC·VNAV·Waypoint Info /
// NOTAM·Track & Point·Services·Utilities / SkyVector·Tide·ER·Wildfire / Weather·Checklist·Airport INFO
const HOME_ORDER = ['map', 'acsys', 'perf', 'charts', 'fpl', 'proc', 'vnav', 'wptinfo',
                    'notam', 'sys', 'serv', 'util', 'skyvector', 'tide', 'eravail', 'wildfire', 'wxgrp', 'tcas', 'afld', 'ctrl'];   // Checklist 자리에 TCAS
// 조종장치 — 조이스틱 · 게임패드 · 키보드(설정에 있던 조종 장치 항목을 모았다)
const ctrlBtn = { id: 'ctrl', text: '조종장치', icon: '<svg viewBox="0 0 100 100"><rect x="20" y="70" width="60" height="16" rx="5" fill="#9e9e9e"/><rect x="45" y="36" width="10" height="36" rx="3" fill="#cfd8dc"/><ellipse cx="50" cy="30" rx="15" ry="17" fill="#00e5ff"/><circle cx="44" cy="22" r="3.5" fill="#ff5252"/><circle cx="31" cy="78" r="4" fill="#ff5252"/><circle cx="69" cy="78" r="4" fill="#ffca28"/></svg>' };
function renderHomeScreen(container, footer, title) {
    title.innerText = "Home";
    if (appHookPipe('cduHome', false, container, footer)) return;   // 실기 홈 15(흰수리 — 09j-cdu-gtc.js · 확장 홈으로 바꾸면 아래 종전 배열)
    const all = [wxGroupBtn, acSysGroupBtn, wptInfoBtn, ctrlBtn, tcasBtn].concat(CDU_HOME_BUTTONS);
    container.innerHTML = homeGridHtml(HOME_ORDER.map(id => all.find(b => b.id === id)).filter(Boolean));
    footer.innerHTML = cduFooter('', `<div class="nav-btn" data-act="openUbikais"><span>🛰</span>UBIKAIS</div>` + appHookPipe('cduHomeFoot', ''));
}
function renderWeatherScreen(container, footer, title) {
    title.innerText = "Weather";
    container.innerHTML = homeGridHtml(WX_IDS.map(id => CDU_HOME_BUTTONS.find(b => b.id === id)));
    footer.innerHTML = cduFooter("switchMode('HOME')");
}

function renderWptInfoScreen(container, footer, title) {
    title.innerText = "Waypoint Info";
    const all = WPT_SUB_BTNS.concat(CDU_HOME_BUTTONS);
    container.innerHTML = homeGridHtml(WPT_INFO_IDS.map(id => all.find(b => b.id === id)).filter(Boolean)).replace('class="home-grid"', 'class="home-grid wpt-grid"');
    footer.innerHTML = cduFooter("switchMode('HOME')");
}
function renderAcSysScreen(container, footer, title) {
    title.innerText = "Aircraft Systems";
    const cell = id => {
        const b = id && AC_SYS_BTNS.find(x => x.id === id);
        if (!b) return '<div class="acsys-empty"></div>';
        const act = `data-act="acSysOpen" data-arg='["${b.id}"]'`;
        if (b.textIcon) return `<div class="home-icon-wrapper acsys-txtbtn" ${act}><div class="acsys-txt">${b.text}</div><div class="icon-label acsys-sub">${(typeof b.sub === 'function' ? b.sub() : b.sub) || ''}</div></div>`;
        return `<div class="home-icon-wrapper${b.iconOnly ? ' acsys-iconly' : ''}" ${act}><div class="icon-box func-active">${b.icon}</div><div class="icon-label">${b.text}</div></div>`;
    };
    container.innerHTML = `<div class="home-grid acsys-grid">${AC_SYS_TOP.map(cell).join('')}</div>` +
        `<div class="home-grid acsys-grid acsys-bot">${AC_SYS_BOT.map(cell).join('')}</div>`;
    footer.innerHTML = cduFooter("switchMode('HOME')");
}
// 계통 버튼은 SYSTEM 창(18-system.js)의 화면도 고른다
function acSysOpen(id) {
    if (id === 'asys_check') { clOpen(); return; }           // Checklist — 체크리스트 화면(Back 은 Aircraft Systems 로)
    _acSysPage = id;
    try { if (typeof sysPageSet === 'function') sysPageSet(id); } catch (e) { _swallow(e); }
    switchMode('ACSYS_PAGE');
}
// 계통 화면 — sysCduHtml(18b) · kuhSysCdu(36) 가 제 칸을 준다. 없으면 제목·아이콘만(acSysFallback 에 남긴다 — 지금은 없다)
const _acSysFallback = new Set();
window.acSysFallback = () => [..._acSysFallback];   // 제 칸 없이 이름만 보인 계통 화면(검사 — 있으면 안 된다)
function renderAcSysPage(container, footer, title) {
    const b = AC_SYS_BTNS.find(x => x.id === _acSysPage) || AC_SYS_BTNS[0];
    const name = b.text.replace(/<br>/g, ' ');
    const pic = b.icon || `<div style="color:#00cfff;font:bold 18px Arial;text-align:center;padding-top:22px">${b.text}</div>`;
    title.innerText = name;
    const own = (typeof sysCduHtml === 'function') ? sysCduHtml(b.id) : '';
    if (own) {
        container.innerHTML = `<div class="acsys-page" data-page="${b.id}">${own}</div>`;
        footer.innerHTML = cduFooter("switchMode('ACSYS')");
        try { _fuelCduRefresh(); } catch (e) { _swallow(e); }
        return;
    }
    container.innerHTML = `<div class="acsys-page" data-page="${b.id}" style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:14px;color:#567;">` +
        `<div style="width:84px;height:84px;opacity:.55">${pic}</div>` +
        `<div style="color:#00cfff;font-size:16px;font-weight:bold;letter-spacing:1px;">${name.toUpperCase()}</div>` +
        `<div style="font-size:12px;">이 기종에서는 이 계통 화면이 없습니다</div></div>`;
    _acSysFallback.add(b.id);
    footer.innerHTML = cduFooter("switchMode('ACSYS')");
}


const UBIKAIS_URL = 'https://ubikais.fois.go.kr:8030/common/login?systemId=sysUbikais';

// UBIKAIS 는 모바일 브라우저를 서버에서 걸러 낸다. 브라우저가 보내는
// User-Agent 를 웹 페이지가 바꿀 방법은 없으므로 앱이 대신 통과시켜 줄 수는 없다.
// 다만 브라우저의 '데스크톱 사이트' 설정을 켜면 UA 가 PC 것으로 바뀌어 열린다.
// 그래서 모바일에서는 링크만 던지지 않고 그 한 단계를 함께 안내한다.
// (PC 는 곧장 새 탭으로 연다 — 안내가 필요 없다)
function openUbikais() {
    if (!uiIsMobile()) { uiOpenExternal(UBIKAIS_URL); return; }
    const ios = /iP(ad|hone|od)/.test(navigator.userAgent || '') ||
                (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const how = ios
        ? '사파리 주소창 왼쪽 [ㅏA] → "데스크탑 웹사이트 요청"'
        : '크롬 우측 상단 [⋮] → "데스크톱 사이트" 체크';
    uiConfirm(
        'UBIKAIS 는 모바일 브라우저로는 접속이 막혀 있습니다.\n' +
        '브라우저를 PC 모드로 바꾸면 그대로 열립니다.\n\n' +
        `① 아래 [새 탭에서 열기] 를 누릅니다\n` +
        `② ${how}\n` +
        '③ 새로고침하면 로그인 화면이 나옵니다\n\n' +
        '(한 번 켜 두면 그 브라우저는 다음부터 기억합니다)',
        { okText: '새 탭에서 열기', cancelText: '취소', linkHref: UBIKAIS_URL });
}

// ── PERF(FLM 4.9) — Config · Hover · Cruise 세 탭 · MFD 'Helicopter Performance'(SYSTEM 창) ──
//   Config: Gross WT(12,240 ~ 19,200 lb 밖이면 황색) · ENG ANTI ICE(−14%) · ECS-H(−4% · 둘 다 −18%) · TQ-L(D30M · S10M · S2.5M) · Drag(E-AUX · 서치라이트 · EFS · 호이스트)
//     흰수리: ATF/ETF 토크 계수(가용 토크 비 — 36e-kuhflm.js kuhTqRatio) · 7-18 속도 수정(PFD) · E-AUX 는 CDU Fuel Configuration 의 장착과 같은 것
//   Hover: 가용(MTA — 엔진 표 × 토크 계수 − 방빙 · 흰수리는 MGB 한계 D30M 114 · S10M 144 · S2.5M 165% 를 넘지 않는다) · IGE/OGE 요구 토크(넘으면 적) ·
//     Go/No-Go · MAX Gross WT IGE/OGE(AEO · OEI — 지금 무게 이하면 황)
//   Cruise: VNE(E-AUX 130) · MAX END(최소동력 속도 ≈ Vy) · MAX Range(예비 340 lb 빼고) · OEI MAX(120kt 까지) · OEI MIN · MAX ROC ·
//     흰수리: 자동회전 최소 강하율(75kt) · 최대 활공(100kt — 교범 3.2) · 블레이드 실속 시작 속도(경사 30 · 45 · 60°)
//   W/B(흰수리): 종횡 무게중심 · 한계 도표 · PERF 총중량에 넣기(36e-kuhflm.js kuhWbTab)
//   흰수리 PERF 보완(36e-kuhflm.js ⑥ — 올린 교범 도표 정리 자료): MTA 10 · 2.5분 표 비 · S10M · S2.5M 은 한 엔진 정격(호버 요구 ×2) ·
//     바퀴 높이 IGE · 최대 호버 높이 · ICING(호버 +4% · 순항 ×1.16) · 외부 장착물 항력 ΔF · 맞바람 · 외부 하중 MAX GW 19,700 ·
//     순항 훑기(MAX END · RANGE · Vh(MCP 100%) · OEI 속도 구간 — ETF 0.85) · VNE 동력/무동력 · ROC AEO/OEI · 순항 · 호버 토크 도표
//   (다른 기종의 OEI · 순항 값은 PERF 표 · SIM 모형에서 근사 — 바꾸기 쉬운 셈)
let perfTab = 'Hover';
// wh — 바퀴 높이(ft · IGE) · hw — 맞바람(kt · 항속) · ice — 착빙(호버 +4% · 순항 ×1.16) · efsX · flirX · cmdsX — 떼어 낸 장비(항력 ΔF −)
const perfCfg = { ai: false, ecs: false, tql: 'D30M', eaux: false, srch: false, efs: false, hoist: false, ice: false, efsX: false, flirX: false, cmdsX: false, wh: 10, hw: 0 };
const PERF_GW = { min: 12240, max: 19200, reserve: 340 };
function perfSetTab(t) { perfTab = t; cduRerender(); }
function perfCfgSet(k, v) {
    if (k === 'eaux' && KUH_HUMS) fuelEauxToggle();   // 흰수리 E-AUX — 장착(CDU Fuel Configuration)과 하나(연료 · 무게 · VNE 130)
    else perfCfg[k] = v === undefined ? !perfCfg[k] : v;
    cduRerender(); try { if (typeof sysDraw === 'function') sysDraw(); } catch (e) { _swallow(e); }
}
function perfUseDefaults() {
    const { perfData } = CDU_PERF;
    try { perfData.alt = String(Math.round(S.alt || 0)); perfData.temp = String(Math.round(typeof oatNowC === 'function' ? oatNowC() : 15)); } catch (e) { _swallow(e); }
    perfCfg.ai = (typeof ovhdGet === 'function') && (ovhdGet('engAi1') === 'ON' || ovhdGet('engAi2') === 'ON');
    cduRerender();
}
// 그 무게의 호버 토크(PERF 고도 · 온도) — PERF 무게(perfData.weight)를 바꿔 끼우지 않는다(흰수리 총중량의 기준이 흔들린다 — 18-system.js)
//   흰수리는 착빙 뒤 +4% · 바퀴 높이(Config)의 IGE(36e kuhHovAdj)
function _perfHoverAt(wt) {
    let r = CDU_PERF.perfHovAt(wt);
    if (KUH_HUMS) r = kuhHovAdj(r.ige, r.oge);
    return { ige: Math.round(r.ige * 10) / 10, oge: Math.round(r.oge * 10) / 10 };
}
function _perfGwCap() { return KUH_HUMS ? kuhGwMax() : PERF_GW.max; }   // 흰수리 외부 하중 · 호이스트 하중이면 19,700(W/B)
function _perfMaxGw(kind, avail) {
    let lo = 8000, hi = 22000;
    if (_perfHoverAt(lo)[kind] > avail) return lo;
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (_perfHoverAt(m)[kind] <= avail) lo = m; else hi = m; }
    return Math.min(_perfGwCap(), Math.round(lo / 10) * 10);
}
function perfExt() {
    const { perfData, perfResults, calculatePerformance, perfMtaAt, perfVsForTq, perfGwNow, PERF_WT0 } = CDU_PERF;
    calculatePerformance();
    // wt — 지금 총중량(흰수리는 이륙중량에서 탄 연료를 뺀 값) · tow — PERF 에 넣은 무게
    const wt = perfGwNow(), tow = parseFloat(perfData.weight) || PERF_WT0, alt = parseFloat(perfData.alt) || 0, temp = parseFloat(perfData.temp);
    const oat = Number.isFinite(temp) ? temp : 15, K = KUH_HUMS, MG = TUNE.kuhFlm.mgb;
    if (K) perfCfg.eaux = kuhEaftOn();
    // TQ-L — D30M · D10M · MCP 는 두 엔진(AEO) · S10M · S2.5M 은 한 엔진(OEI). D10M 은 따로 받은 교범 도표가 없어 D30M 엔진 표 ·
    //   MCP 는 D30M 엔진 표를 MGB 연속 한계(aeoCont)로 묶는다(사용자 자료 CDU 메뉴 트리 PERF > Config > TQ-L)
    const base = { D30M: +perfResults.mta30, D10M: +perfResults.mta30, MCP: +perfResults.mta30, S10M: +perfResults.mta10, 'S2.5M': +perfResults.mta25 }[perfCfg.tql];
    const pen = -((perfCfg.ai ? 14 : 0) + (perfCfg.ecs ? 4 : 0));   // 방빙 −14 · 히터 −4(둘 다 −18 — 교범 4.2)
    const tr = K ? kuhTqRatio(oat) : 1;   // ATF/ETF 토크 계수
    const eng = (Number.isFinite(base) ? base : 0) * tr + pen;
    const mgb = K ? MG[{ D30M: 'aeo5', D10M: 'aeo5', MCP: 'aeoCont', S10M: 'oeiCont', 'S2.5M': 'oei25' }[perfCfg.tql]] : Infinity;
    const mta = Math.min(eng, mgb), mgbCap = eng > mgb;   // 엔진이 더 낼 수 있어도 주 기어박스 한계까지(교범 4.9 MFD 예 — 엔진 117% · MTA 114%)
    // 흰수리 S10M · S2.5M — 한 엔진 정격(남은 엔진 하나의 토크 %) · 호버 요구 토크는 두 배(oeiX)로 견준다
    const oeiX = K && /^S/.test(perfCfg.tql) ? 2 : 1;
    const ige10 = +perfResults.ige, oge10 = +perfResults.oge;
    const KH = K ? kuhHovAdj(ige10, oge10) : null;   // 흰수리 — 착빙 뒤 +4% · 바퀴 높이의 IGE
    const ige = (KH ? KH.ige : ige10) * oeiX, oge = (KH ? KH.oge : oge10) * oeiX;
    const single = r => Math.max(0, Math.min(MG[r === 'mta10' ? 'oeiCont' : 'oei25'], (+perfResults[r] || 0) * tr + pen));   // 흰수리 한 엔진 가용
    // OEI MAX GW — 두 엔진 몫으로 견준다: 흰수리는 한 엔진 정격(S10M 고르면 10분 · 아니면 2.5분)의 반 · 다른 기종은 165% 의 반(82.5%)을 그날 대기 비로 줄인 근사
    let oei;
    if (K) oei = single(perfCfg.tql === 'S10M' ? 'mta10' : 'mta25') / 2;
    else { const m25sl = (typeof perfMtaAt === 'function' ? perfMtaAt(0, 15) : 120) + 11; oei = Math.max(0, 82.5 * Math.min(1, (+perfResults.mta25 || 0) * tr / m25sl) + pen / 2); }
    const mtaAeo = K ? Math.max(0, Math.min((+perfResults.mta30 || 0) * tr + pen, MG.aeo5)) : mta;   // 흰수리 AEO MAX GW 는 언제나 D30M
    const aeoIge = _perfMaxGw('ige', mtaAeo), aeoOge = _perfMaxGw('oge', mtaAeo), oeiIge = _perfMaxGw('ige', oei), oeiOge = _perfMaxGw('oge', oei);
    const gwCap = _perfGwCap(), da = densityAltFt(alt, oat);
    const maxHovHt = KH ? kuhMaxHovHt(mta / oeiX, KH.ige10, KH.oge) : null;   // 최대 호버 높이(ft · 999 = OGE)
    // 순항
    const vy = +perfResults.vy || 70;
    const usable = Math.max(0, fuelTotal() - PERF_GW.reserve);
    const drag = K ? kuhDragDf() : (perfCfg.eaux ? 0.25 : 0) + (perfCfg.srch ? 0.08 : 0) + (perfCfg.efs ? 0.12 : 0) + (perfCfg.hoist ? 0.07 : 0);
    const H = hovOgeReal(oge10);   // 실기 OGE 호버(HUMS 비) — SIM 수평 비행 토크의 기준
    let vne, vneOff = null, endHr, endSpd, rngNm, rngSpd, ffEnd, ffRng, oeiMax, oeiMin, roc, rocOei = null, vh = null, mcp = null, oei1 = null, C = null;
    if (K) {
        // 흰수리 — 교범 VNE · 20kt ~ VNE 순항 훑기(36e kuhCruise)
        const V = kuhVne(da, wt); vne = V.on; vneOff = V.off;
        mcp = Math.max(0, Math.min((+perfResults.mta30 || 0) * tr + pen, MG.aeoCont));   // 두 엔진 연속(70kt 위 MGB 100%)
        oei1 = Math.max(0, Math.min((+perfResults.mta25 || 0) * kuhTqRatio(oat, Math.min(kuhFlm.atf, 0.85)) + pen, MG.oei25));   // OEI 순항 — ETF 0.85 엔진(교범 보수)
        C = kuhCruise({ pa: alt, oat, H, df: drag, ice: perfCfg.ice, hw: perfCfg.hw, ai: perfCfg.ai, ecs: perfCfg.ecs, vne, mcp, oei1 });
        const R = C.rng || Object.assign({ gs: Math.max(10, kuhTas(C.end.v, alt, oat) - perfCfg.hw) }, C.end);
        ffEnd = C.end.ff; ffRng = R.ff; endSpd = C.end.v; rngSpd = R.v; vh = C.vh;
        endHr = usable / Math.max(1, ffEnd); rngNm = usable / Math.max(1, ffRng) * R.gs;
        oeiMax = C.oeiMax || 0; oeiMin = C.oeiMin;
        const rqVy = C.rq(Math.round(vy));
        roc = Math.round(perfVsForTq(mcp - rqVy) / 10) * 10;                                  // AEO — 두 엔진 연속 − Vy 수평 토크
        rocOei = kuhOeiRoc(single('mta10') - 2 * rqVy, wt);                                 // OEI — 한 엔진 가용 − Vy 수평에 한 엔진이 내야 할 토크(두 배) → FLM 4.4.3 그림 1(36k)
    } else {
        vne = Math.min(typeof simVne === 'function' ? simVne(alt) : 160 - 2 * alt / 1000, kuhEaftOn() ? TUNE.kuhFlm.eaft.vne : Infinity);
        rngSpd = Math.min(vne - 5, Math.round(vy * 1.55 * (1 - drag * 0.3)));
        // 연료 흐름(두 엔진 pph) — 종전 어림(순항 1,100 · 체공 그 85%)
        const ffAt = (v, k) => { const f = fuelFlowAtTq(tqRequiredAt(v, 0, H)); return f ? 2 * f : 1100 * k; };
        ffEnd = ffAt(vy, 0.85); ffRng = ffAt(rngSpd, 1); endSpd = Math.round(vy);
        endHr = usable / ffEnd; rngNm = usable / ffRng * rngSpd;
        oeiMax = Math.min(120, vne); oeiMin = oei >= oge ? 0 : Math.min(vy, Math.round(20 + 3 * (oge - oei)));
        roc = typeof perfVsForTq === 'function' ? Math.max(0, Math.round(perfVsForTq(mta - 0.62 * oge) / 10) * 10) : 0;
    }
    // 흰수리 — 자동회전(교범 3.2 · 그 무게 · 대기로 옮김 — 01-state.js kuhAutoRod) · 블레이드 실속 시작 속도(36e kuhStallIas)
    const a75 = kuhAutoRod(75, tqRequiredAt(75, 0, H), wt), a100 = kuhAutoRod(100, tqRequiredAt(100, 0, H), wt);
    const stall = K ? [30, 45, 60].map(b => Math.round(kuhStallIas(b, wt, da, vne))) : null;
    return { wt, tow, burn: tow - wt, ffEnd, ffRng, alt, temp, da, mta, base, pen, tr, eng, mgb, mgbCap, oeiX, ige, oge, oei, mtaAeo, aeoIge, aeoOge, oeiIge, oeiOge, gwCap, maxHovHt,
             vne, vneOff, vy, endHr, endSpd, rngNm, rngSpd, oeiMax, oeiMin, roc, rocOei, vh, mcp, oei1, curve: C ? C.curve : null, H,
             autoRod: a75 ? Math.round(a75.rod / 10) * 10 : null, glide: a100 && a100.glide ? Math.round(a100.glide * 100) / 100 : null, stall, eaft: kuhEaftOn(),
             gwWarn: wt >= gwCap || wt <= PERF_GW.min, igeRed: ige > mta, ogeRed: oge > mta, cfg: Object.assign({}, perfCfg), usable, drag };
}
window.perfSnap = perfExt;
function _perfTabs() {
    return `<div style="display:flex;gap:4px;margin-bottom:8px">` + ['Config', 'Hover', 'Cruise'].concat(KUH_HUMS ? ['W/B'] : []).map(t => `<div class="item-btn ${perfTab === t ? 'on' : ''}" data-act="perfSetTab" data-arg='["${t}"]' style="flex:1;height:28px;font-size:11px">${t}<div class="status-line"></div></div>`).join('') +
        `</div>`;   // (MFD 보기 탭은 없앴다 — PERF 를 열면 SYSTEM 창에 Helicopter Performance 가 저절로 뜬다)
}
function renderPerfScreen(container, footer, title) {
    const { perfData, perfResults, calculatePerformance } = CDU_PERF;
    calculatePerformance(); 
    // PERF 를 열면 MFD(SYSTEM 창 · Aircraft Systems)에 Helicopter Performance — HALF 면 고른 쪽에(이미 떠 있으면 그대로)
    try {
        if (typeof sysPageSet === 'function' && typeof sysPage !== 'undefined') {
            const shown = sysLayout === 'HALF' ? (sysHalf.L === 'perf' || sysHalf.R === 'perf') : sysPage === 'perf';
            if (!shown) sysPageSet('perf');
        }
    } catch (e) { _swallow(e); }
    title.innerText = "Helicopter PERF";
    if (perfTab === 'W/B' && KUH_HUMS) {   // 흰수리 W/B CALC(36e-kuhflm.js)
        container.innerHTML = _perfTabs() + kuhWbTab();
        footer.innerHTML = cduFooter("switchMode('HOME')");
        return;
    }
    if (perfTab !== 'Hover') {
        const P = perfExt(), row = (k, v, c) => `<div style="display:flex;justify-content:space-between;padding:6px 4px;border-bottom:1px solid #1d252c;font-size:12px"><span style="color:#9ab">${k}</span><b style="color:${c || '#fff'}">${v}</b></div>`;
        const tog = (k, l) => `<div class="item-btn ${perfCfg[k] ? 'on' : ''}" data-act="perfCfgSet" data-arg='["${k}"]' style="flex:1;height:32px;font-size:10px">${l}<div class="status-line"></div></div>`;
        const K = KUH_HUMS, sq = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}`;
        // 흰수리 — 외부 장착물 항력 ΔF(sq ft · 36e KUH_PF.dF) 단추 · 바퀴 높이 · 맞바람
        const togF = (k, l) => `<div class="item-btn ${perfCfg[k] ? 'on' : ''}" data-act="perfCfgSet" data-arg='["${k}"]' style="flex:1;height:32px;font-size:9px;line-height:1.15">${l}<br><span style="color:#9ab;font-size:8px">${sq(KUH_PF.dF[k])}</span><div class="status-line"></div></div>`;
        const stp = (k, l, u, d) => `<div style="flex:1;display:flex;align-items:center;gap:3px;font-size:10px;white-space:nowrap"><span style="flex:1;color:#9ab">${l}</span>` +
            `<div class="item-btn" data-act="perfStep" data-arg='["${k}",${-d}]' style="width:26px;height:24px">−</div><b id="perf-${k}" style="min-width:38px;text-align:center">${perfCfg[k]} ${u}</b>` +
            `<div class="item-btn" data-act="perfStep" data-arg='["${k}",${d}]' style="width:26px;height:24px">+</div></div>`;
        if (perfTab === 'Config') container.innerHTML = _perfTabs() +
            row('Gross WT', `${Math.round(P.wt)} lb${K ? ` (MAX ${P.gwCap.toLocaleString()})` : ''}`, P.gwWarn ? '#ffb000' : '#fff') + (Math.abs(P.burn) >= 1 ? row('T/O WT · Fuel', `${Math.round(P.tow)} ${P.burn > 0 ? '−' : '+'} ${Math.round(Math.abs(P.burn))} lb`, '#9ab') : '') +
            row('PRESS ALT · OAT', `${Math.round(P.alt)} ft · ${P.temp}°C${K ? ` · DA ${Math.round(P.da)}` : ''}`) +
            `<div style="color:#567;font-size:9px;margin:8px 0 4px">Anti-Ice · ECS-H(가용 토크 −14% · −4% · 둘 다 −18%)${K ? ' · ICING(호버 +4% · 순항 ×1.16)' : ''}</div><div style="display:flex;gap:5px">${tog('ai', 'ENG ANTI ICE')}${tog('ecs', 'ECS-H')}${K ? tog('ice', 'ICING') : ''}</div>` +
            (K ? `<div style="display:flex;align-items:center;gap:5px;margin-top:6px;font-size:10px"><span style="flex:1;color:#9ab">ATF/ETF ${kuhFlm.atf.toFixed(2)} → TQ RATIO <b style="color:var(--text-cyan)">${P.tr.toFixed(3)}</b></span>` +
                `<div class="item-btn" data-act="kuhAtfStep" data-arg='[-0.01]' style="width:30px;height:26px">−</div><div class="item-btn" data-act="kuhAtfStep" data-arg='[0.01]' style="width:30px;height:26px">+</div>` +
                `<div class="item-btn ${kuhFlm.ias ? 'on' : ''}" data-act="kuhIasToggle" style="width:74px;height:26px;font-size:9px">IAS CORR 7-18<div class="status-line"></div></div></div>` : '') +
            `<div style="color:#567;font-size:9px;margin:8px 0 4px">TQ-L${K ? '(S10M · S2.5M — 한 엔진 정격 · 호버 요구 ×2 · MCP — MGB 연속 · D10M — D30M 엔진 표)' : ''}</div><div style="display:flex;gap:4px">${(K ? ['D30M', 'D10M', 'MCP', 'S10M', 'S2.5M'] : ['D30M', 'S10M', 'S2.5M']).map(m => `<div class="item-btn ${perfCfg.tql === m ? 'on' : ''}" data-act="perfCfgSet" data-arg='["tql","${m}"]' style="flex:1;height:30px;font-size:${K ? 9 : 10}px">${m}<div class="status-line"></div></div>`).join('')}</div>` +
            (K ? `<div style="color:#567;font-size:9px;margin:8px 0 4px">Exterior · Drag ΔF <b id="perf-df" style="color:var(--text-cyan)">${sq(P.drag)}</b> sq ft</div>` +
                `<div style="display:flex;gap:5px">${togF('eaux', 'E-AUX')}${togF('srch', 'SRCH LT')}${togF('hoist', 'E.HOIST')}</div>` +
                `<div style="display:flex;gap:5px;margin-top:4px">${togF('efsX', 'EFS OFF')}${togF('flirX', 'FLIR OFF')}${togF('cmdsX', 'CMDS OFF')}</div>` +
                `<div style="display:flex;gap:8px;margin-top:6px">${stp('wh', 'WHEEL HT', 'ft', 2)}${stp('hw', 'HEADWIND', 'kt', 5)}</div>`
              : `<div style="color:#567;font-size:9px;margin:8px 0 4px">Exterior · Drag Factor ${P.drag.toFixed(2)}</div><div style="display:flex;gap:5px">${tog('eaux', 'E-AUX')}${tog('srch', 'SRCH LT')}${tog('efs', 'EFS')}${tog('hoist', 'E.HOIST')}</div>`) +
            (P.eaft ? `<div style="color:#ffb000;font-size:9px;margin-top:4px">E-AUX(EAFT) 장착 — HW ${TUNE.kuhFlm.eaft.hw} lb · 가용 연료 ${(2 * fuelAuxUsableCap()).toLocaleString()} lb(${fuelAuxFill() === 'GRAV' ? '중력식' : '압력식'} · 불가용 ${2 * FUEL_AUX_UNUSABLE}) · VNE ${TUNE.kuhFlm.eaft.vne} / 무동력 ${TUNE.kuhFlm.eaft.vneOff} KIAS · 착빙 조건 비행 금지${perfCfg.ice ? ' — <b style="color:#ff3030">ICING</b>' : ''}</div>` : '') +
            `<div style="display:flex;gap:5px;margin-top:10px"><div class="item-btn" data-act="perfUseDefaults" style="flex:1;height:32px;font-size:11px">Use Defaults(지금 고도 · 외기)</div></div>`;
        else if (K) {   // 흰수리 Cruise — 순항 토크 도표 · 교범 셈(36e kuhCruise)
            const vhTq = (P.curve.find(c => c[0] === P.vh) || [0, 0])[1];
            container.innerHTML = _perfTabs() + `<div style="flex-shrink:0">${kuhCrzSvg(P)}</div>` +
                row('VNE ON / OFF', `${Math.round(P.vne)} / ${Math.round(P.vneOff)} KIAS${P.eaft ? ' (E-AUX)' : ''}`, P.eaft ? '#ffb000' : '#fff') +
                row('MAX END Time / SPD', `${P.endHr.toFixed(1)} h / ${P.endSpd} kt · ${Math.round(P.ffEnd)} pph`) +
                row(`MAX Range / SPD${perfCfg.hw ? ` (HW ${perfCfg.hw})` : ''}`, `${Math.round(P.rngNm)} NM / ${P.rngSpd} kt · ${Math.round(P.ffRng)} pph`) +
                row('Vh / REQ TQ', `${P.vh} kt / ${vhTq.toFixed(1)}% (MCP ${P.mcp.toFixed(0)})`) +
                row('OEI SPD MIN – MAX', P.oeiMin == null ? 'NO OEI LEVEL FLT' : `${P.oeiMin} – ${P.oeiMax} kt`, P.oeiMin == null ? '#ff3030' : P.oeiMin > 0 ? '#ffb000' : '#fff') +
                row('MAX ROC AEO / OEI', `${P.roc} / ${P.rocOei} fpm`, P.rocOei < 0 ? '#ffb000' : '#fff') +
                (P.autoRod ? row('AUTO MIN ROD / SPD', `${P.autoRod.toLocaleString()} fpm / 75 kt`) + row('AUTO MAX GLIDE / SPD', `${P.glide} NM/1,000ft / 100 kt`) : '') +
                (P.stall ? row('BLADE STALL 30° · 45° · 60°', `${P.stall.join(' · ')} kt`) : '') +
                `<div style="color:#567;font-size:9px;margin-top:8px">가용 연료 ${Math.round(P.usable + PERF_GW.reserve)} lb(불가용 뺌) — 예비 ${PERF_GW.reserve} lb 를 빼고 셈합니다 · ΔF ${sq(P.drag)} sq ft${perfCfg.ice ? ' · 착빙 ×1.16' : ''} · OEI 는 ETF 0.85 엔진(교범 보수)</div>`;
        }
        else container.innerHTML = _perfTabs() +
            row('VNE', `${Math.round(P.vne)} KIAS${P.eaft ? ' (E-AUX)' : ''}`, P.eaft ? '#ffb000' : '#fff') + row('MAX END Time / SPD', `${P.endHr.toFixed(1)} h / ${P.endSpd} kt`) +
            row('MAX Range / SPD', `${Math.round(P.rngNm)} NM / ${P.rngSpd} kt`) + row('OEI MAX SPD', `${Math.round(P.oeiMax)} kt`) +
            row('OEI MIN SPD', `${P.oeiMin} kt`, P.oeiMin > 0 ? '#ffb000' : '#fff') + row('MAX ROC', `${P.roc} fpm`) +
            `<div style="color:#567;font-size:9px;margin-top:8px">연료 ${Math.round(P.usable + PERF_GW.reserve)} lb — 예비 ${PERF_GW.reserve} lb 를 빼고 셈합니다(순항 · OEI 는 근사)</div>`;
        footer.innerHTML = cduFooter("switchMode('HOME')");
        return;
    }
    const PX = perfExt();
    
    let warningHtml = perfResults.outOfLimits ? 
        `<div style="background-color:#3a0000; border:1px solid #f44336; color:#f44336; font-size:9px; font-weight:bold; text-align:center; padding:3px; border-radius:3px; margin-bottom:8px; animation: blink 1.5s infinite;">⚠️ CAUTION: OUT OF CHART LIMITS (Data Capped)</div>` : '';

    container.innerHTML = _perfTabs() + `
        ${warningHtml}
        <div style="display:flex; justify-content:space-between; font-size:10px; padding:0 5px 4px; color:#9ab">
            <span>MTA(${perfCfg.tql}${PX.pen ? ' ' + String(PX.pen).replace('-', '−') : ''}${PX.mgbCap ? ' · MGB' : ''}) <b style="color:var(--text-cyan)">${PX.mta.toFixed(1)}%</b></span>
            <span>MAX GW AEO <b style="color:${PX.aeoIge <= PX.wt ? '#ffb000' : '#fff'}">${PX.aeoIge}</b>/<b style="color:${PX.aeoOge <= PX.wt ? '#ffb000' : '#fff'}">${PX.aeoOge}</b> · OEI <b style="color:${PX.oeiIge <= PX.wt ? '#ffb000' : '#fff'}">${PX.oeiIge}</b>/<b style="color:${PX.oeiOge <= PX.wt ? '#ffb000' : '#fff'}">${PX.oeiOge}</b></span>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:flex-end; padding:0 5px 5px 5px; border-bottom:1px solid #333; margin-bottom:10px;">
            <span style="color:white; font-size:10px; font-weight:bold;">CONDITIONS</span>
            <span style="color:white; font-size:10px; font-weight:bold;">RESULTS</span>
        </div>
        
        <div style="display:flex; gap:8px; flex-shrink:0;">
            <div style="flex:1; display:flex; flex-direction:column; gap:8px; justify-content:flex-start;">
                <div>
                    <div class="perf-label">ALTITUDE (FT)</div>
                    <div class="perf-val-box" data-act="switchMode" data-arg='["PERF_INPUT","alt"]'>${perfData.alt}</div>
                </div>
                <div>
                    <div class="perf-label">TEMP (OAT °C)</div>
                    <div class="perf-val-box" data-act="switchMode" data-arg='["PERF_INPUT","temp"]'>${perfData.temp}</div>
                </div>
                <div>
                    <div class="perf-label">GROSS WT (LBS)</div>
                    <div class="perf-val-box" data-act="switchMode" data-arg='["PERF_INPUT","weight"]' style="${PX.gwWarn ? 'color:#ffb000' : ''}">${perfData.weight}</div>
                    ${Math.abs(PX.burn) >= 1 ? `<div class="perf-label" id="perf-gw-now" style="margin-top:2px;color:var(--text-cyan)">NOW ${Math.round(PX.wt)} (FUEL ${PX.burn > 0 ? '−' : '+'}${Math.round(Math.abs(PX.burn))})</div>` : ''}
                </div>
                <div>
                    <div class="perf-label">V/S (FPM)</div>
                    <div class="perf-val-box" data-act="switchMode" data-arg='["PERF_INPUT","vs"]'>${perfData.vs}</div>
                </div>
            </div>
            
            <div style="width:1px; background:#333;"></div>

            <div style="flex:1.4; display:flex; flex-direction:column; justify-content:flex-start; gap: 6px;">
                <div style="display:flex; gap:5px;">
                    <div style="flex:1;">
                        <div class="perf-result-title">IGE TQ${KUH_HUMS ? ` ${perfCfg.wh}FT` : ''}${PX.oeiX > 1 ? ' ×2' : ''}</div>
                        <div class="perf-result-box" id="perf-ige" style="color:${PX.igeRed ? '#ff3030' : '#0f0'};">${PX.ige.toFixed(1)}%</div>
                    </div>
                    <div style="flex:1;">
                        <div class="perf-result-title">OGE TQ${PX.oeiX > 1 ? ' ×2' : ''}</div>
                        <div class="perf-result-box" id="perf-oge" style="color:${PX.ogeRed ? '#ff3030' : '#0f0'};">${PX.oge.toFixed(1)}%</div>
                    </div>
                </div>
                <div style="display:flex; gap:5px;">
                    <div style="flex:1;">
                        <div class="perf-result-title">IGE GO/NO-GO</div>
                        <div class="perf-result-box" style="color:#ff9800;">${perfResults.ige_gonogo}%</div>
                    </div>
                    <div style="flex:1;">
                        <div class="perf-result-title">OGE GO/NO-GO</div>
                        <div class="perf-result-box" style="color:#ff9800;">${perfResults.oge_gonogo}%</div>
                    </div>
                </div>
                <div style="display:flex; gap:5px;">
                    <div style="flex:1;">
                        <div class="perf-result-title">Vy (IAS)</div>
                        <div class="perf-result-box" style="color:#fff;">${perfResults.vy} KT</div>
                    </div>
                    <div style="flex:1;">
                        <div class="perf-result-title">V/S ∆TQ</div>
                        <div class="perf-result-box" style="color:#fff;">${perfResults.vsTq}%</div>
                    </div>
                </div>
                <div style="display:flex; gap:5px;">
                    <div style="flex:1;">
                        <div class="perf-result-title">MTA(30)</div>
                        <div class="perf-result-box" style="color:var(--text-cyan); font-size:10.5px;">${perfResults.mta30}%</div>
                    </div>
                    <div style="flex:1;">
                        <div class="perf-result-title">MTA(10)</div>
                        <div class="perf-result-box" style="color:yellow; font-size:10.5px;">${perfResults.mta10}%</div>
                    </div>
                    <div style="flex:1;">
                        <div class="perf-result-title">MTA(2.5)</div>
                        <div class="perf-result-box" style="color:#f44336; font-size:10.5px;">${perfResults.mta25}%</div>
                    </div>
                </div>
            </div>
        </div>
        ${KUH_HUMS ? kuhHovPanel(PX) : ''}
    `;
    footer.innerHTML = cduFooter("switchMode('HOME')");
}
