// ─────────────────────────────────────────────────────────────
// 09g-cdu-cl-ctl.js — CDU 화면 둘째 조각(최적화 26 — 09b-cdu-screens.js 를 120KB 아래로)
//   홈 단추 묶음 자료 · 홈 격자 · CHECK LIST · CAS 목록 · Settings 켬/끔 · 조종장치 · 조이스틱 배정 · CCTV
//   09b 의 닫힌 함수(클로저)에서 꺼내 전역으로 둔다 — 09b 가 이 이름들을 그대로 부르고(화면 그리기 · data-act 등록),
//   이것은 09b 가 밖으로 내놓은 것만 쓴다: switchMode · currentMode(읽기 전용 접근자) · cduRerender(다시 그리기).
//   09b 보다 먼저 읽힌다(index.html) — 그것들은 함수 안에서만 부르므로 읽는 차례에 걸리지 않는다.
// ─────────────────────────────────────────────────────────────
// ── 홈 단추 묶음 자료(Weather · Aircraft Systems · TCAS · Waypoint Info) ──
// ── Weather 묶음 ── 홈 첫 줄의 날씨 버튼 넷(Windy · 저고도 날씨 · CCTV · METAR/TAF)은
// 홈에서 'Weather' 버튼 하나로 묶고, 누르면 Weather 화면에 넷이 나와 종전 그대로 동작한다.
const WX_IDS = ['weather', 'directTo', 'cctv', 'metar'];
const wxGroupBtn = { id: 'wxgrp', text: 'Weather', icon: CDU_HOME_BUTTONS.find(b => b.id === 'weather').icon };
// ── Aircraft Systems 묶음 ── 홈의 'Aircraft Systems' 를 누르면 계통 화면 아홉 개로 가는 버튼이 나온다.
// 각 화면은 아직 비어 있다(기능은 차차 넣는다) — renderAcSysPage 가 제목만 띄우고 Back 은 Aircraft Systems 로.
const acSysGroupBtn = { id: 'acsys', text: 'Aircraft<br>Systems', icon: '<svg viewBox="0 16 100 60"><defs><linearGradient id="ag-acs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f6f8"/><stop offset=".55" stop-color="#aab3bc"/><stop offset="1" stop-color="#5d6772"/></linearGradient></defs><g transform="rotate(-10 50 48)"><path d="M74 40 L84 37 Q92 34 94 26 L99 28 Q97 40 86 46 L86 52 L74 56 Z" fill="url(#ag-acs)" stroke="#3e464e" stroke-width="1.6" stroke-linejoin="round"/><path d="M14 38 Q9 48 14 58 L76 58 L76 38 Z" fill="url(#ag-acs)" stroke="#3e464e" stroke-width="1.8" stroke-linejoin="round"/><ellipse cx="14" cy="48" rx="4" ry="10" fill="#d3d9de" stroke="#3e464e" stroke-width="1.4"/><rect x="19" y="41" width="55" height="15" rx="1.5" fill="#15191e" stroke="#3e464e" stroke-width="1.2"/><rect x="21.0" y="43" width="4" height="11" rx=".8" fill="#2fd23a"/><rect x="26.2" y="43" width="4" height="11" rx=".8" fill="#2fd23a"/><rect x="31.4" y="43" width="4" height="11" rx=".8" fill="#2fd23a"/><rect x="36.6" y="43" width="4" height="11" rx=".8" fill="#2fd23a"/><rect x="41.8" y="43" width="4" height="11" rx=".8" fill="#2fd23a"/><rect x="47.0" y="43" width="4" height="11" rx=".8" fill="#2fd23a"/><rect x="52.2" y="43" width="4" height="11" rx=".8" fill="#2fd23a"/><rect x="57.4" y="43" width="4" height="11" rx=".8" fill="#2fd23a"/><rect x="62.6" y="43" width="4" height="11" rx=".8" fill="#2fd23a"/><rect x="67.8" y="43" width="4" height="11" rx=".8" fill="#2fd23a"/></g></svg>' };
// TCAS — 홈의 Checklist 자리(체크리스트는 Aircraft Systems 안으로). 그림은 실기 CDU 'Traffic' 단추(마름모 · +20 ↑ · 빈 마름모)
const tcasBtn = { id: 'tcas', text: 'TCAS', icon: '<svg viewBox="0 0 100 100"><polygon points="34,30 46,42 34,54 22,42" fill="#fff"/><text x="30" y="72" font-family="Arial" font-size="15" font-weight="bold" fill="#fff" text-anchor="middle">+20</text><line x1="56" y1="52" x2="56" y2="30" stroke="#fff" stroke-width="4"/><polyline points="50,36 56,28 62,36" fill="none" stroke="#fff" stroke-width="4"/><polygon points="68,56 80,68 68,80 56,68" fill="none" stroke="#fff" stroke-width="4"/></svg>' };
// 아이콘은 실기 CDU 사진을 본떴다 — 색 있는 작은 그림(그라데이션 id 는 ag- 로 시작해 겹치지 않게)
const AC_SYS_BTNS = [
    { id: 'asys_check', text: 'Checklist', icon: '<svg viewBox="0 0 100 100"><rect x="22" y="14" width="56" height="72" rx="4" fill="none" stroke="#fff" stroke-width="5"/><rect x="36" y="8" width="28" height="12" rx="4" fill="#555"/><polyline points="30,38 38,48 52,28" fill="none" stroke="#00e5ff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><line x1="57" y1="38" x2="70" y2="38" stroke="#aaa" stroke-width="4" stroke-linecap="round"/><polyline points="30,58 38,68 52,48" fill="none" stroke="#00e5ff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><line x1="57" y1="58" x2="70" y2="58" stroke="#aaa" stroke-width="4" stroke-linecap="round"/></svg>' },
    { id: 'asys_afcs', text: 'AFCS', icon: '<svg viewBox="0 0 100 100"><defs><linearGradient id="ag-afh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8dde3"/><stop offset="1" stop-color="#7d8894"/></linearGradient><linearGradient id="ag-afc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d4f8a"/><stop offset="1" stop-color="#14264a"/></linearGradient></defs><path d="M22 34 Q50 4 78 34 Z" fill="url(#ag-afc)"/><rect x="18" y="32" width="64" height="7" rx="3" fill="#0e1c38"/><circle cx="50" cy="22" r="5" fill="#f2c94c"/><rect x="26" y="38" width="48" height="36" rx="9" fill="url(#ag-afh)" stroke="#4a5562" stroke-width="2"/><rect x="31" y="44" width="38" height="12" rx="6" fill="#1b2633"/><circle cx="41" cy="50" r="4" fill="#3fe3ff"/><circle cx="59" cy="50" r="4" fill="#3fe3ff"/><g stroke="#4a5562" stroke-width="2.5"><line x1="40" y1="63" x2="40" y2="69"/><line x1="46" y1="63" x2="46" y2="69"/><line x1="52" y1="63" x2="52" y2="69"/><line x1="58" y1="63" x2="58" y2="69"/></g><rect x="20" y="48" width="6" height="14" rx="2" fill="#7d8894"/><rect x="74" y="48" width="6" height="14" rx="2" fill="#7d8894"/><path d="M30 74 L70 74 L76 96 L24 96 Z" fill="url(#ag-afc)"/><rect x="44" y="78" width="12" height="8" rx="2" fill="#f2c94c"/></svg>' },
    { id: 'asys_status', text: 'Aircraft<br>Status', icon: '<svg viewBox="0 0 100 100"><g stroke="#b9c2cb" stroke-width="4" stroke-linecap="round"><line x1="18" y1="14" x2="82" y2="62"/><line x1="82" y1="14" x2="18" y2="62"/></g><ellipse cx="50" cy="40" rx="11" ry="17" fill="#c7cfd7" stroke="#6b7682" stroke-width="2"/><ellipse cx="50" cy="34" rx="6" ry="7" fill="#46596b"/><rect x="47" y="56" width="6" height="30" rx="3" fill="#aab3bc"/><rect x="40" y="82" width="20" height="5" rx="2" fill="#aab3bc"/><circle cx="50" cy="38" r="3" fill="#6b7682"/><polyline points="4,52 26,52 32,40 38,64 44,30 50,70 56,46 62,52 96,52" fill="none" stroke="#2bff6a" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/></svg>' },
    { id: 'asys_elec', text: 'Electrical', iconOnly: true, icon: '<svg viewBox="0 0 100 100"><defs><linearGradient id="ag-bat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd3ff"/><stop offset=".55" stop-color="#2b8fd6"/><stop offset="1" stop-color="#155a96"/></linearGradient></defs><rect x="24" y="22" width="12" height="9" rx="2" fill="#c9d1d8"/><rect x="64" y="22" width="12" height="9" rx="2" fill="#c9d1d8"/><rect x="12" y="30" width="76" height="50" rx="6" fill="url(#ag-bat)" stroke="#0c3d66" stroke-width="2"/><rect x="16" y="33" width="68" height="8" rx="3" fill="#ffffff" opacity=".25"/><text x="50" y="66" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="22" fill="#ffffff">+/-</text></svg>' },
    { id: 'asys_eng', text: 'Engines', icon: '<svg viewBox="0 0 100 100"><defs><linearGradient id="ag-eng" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f3f5"/><stop offset=".5" stop-color="#a7b0b9"/><stop offset="1" stop-color="#5d6772"/></linearGradient><radialGradient id="ag-fan" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#6f7882"/><stop offset="1" stop-color="#262c33"/></radialGradient></defs><path d="M30 26 L82 32 Q92 50 82 68 L30 74 Z" fill="url(#ag-eng)" stroke="#4a535c" stroke-width="2"/><rect x="82" y="40" width="10" height="20" rx="3" fill="#7d8790"/><ellipse cx="30" cy="50" rx="16" ry="24" fill="url(#ag-eng)" stroke="#4a535c" stroke-width="2"/><ellipse cx="30" cy="50" rx="11" ry="18" fill="url(#ag-fan)"/><g stroke="#b9c2cb" stroke-width="2"><line x1="30" y1="33" x2="30" y2="67"/><line x1="20" y1="42" x2="40" y2="58"/><line x1="20" y1="58" x2="40" y2="42"/></g><circle cx="30" cy="50" r="3.5" fill="#d7dde3"/><line x1="50" y1="30" x2="50" y2="70" stroke="#6b7480" stroke-width="1.5"/></svg>' },
    { id: 'asys_fuel', text: 'Fuel', icon: '<svg viewBox="0 0 100 100"><defs><linearGradient id="ag-fu" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2f9e3c"/><stop offset=".45" stop-color="#7ee07f"/><stop offset="1" stop-color="#1f7a2b"/></linearGradient></defs><rect x="22" y="16" width="44" height="74" rx="8" fill="url(#ag-fu)" stroke="#145a1e" stroke-width="2"/><rect x="29" y="24" width="30" height="20" rx="3" fill="#e9f7ea" stroke="#145a1e" stroke-width="1.5"/><rect x="18" y="86" width="52" height="8" rx="2" fill="#4f5a64"/><path d="M66 34 Q82 34 82 50 L82 74 Q82 80 76 80" fill="none" stroke="#3d4650" stroke-width="5" stroke-linecap="round"/><path d="M70 26 L82 22 L84 30 L74 34 Z" fill="#c9d1d8" stroke="#3d4650" stroke-width="1.5"/></svg>' },
    { id: 'asys_ratest', text: 'RA Self<br>Test', textIcon: true, sub: () => (typeof raSt !== 'undefined' && raSt.mode === 'INHIBIT') ? 'Inhibit' : 'Allow' },
    { id: 'asys_hocas', text: 'HOCAS', icon: '<svg viewBox="0 0 100 100"><defs><linearGradient id="ag-ho" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5e6770"/><stop offset=".45" stop-color="#d9dee3"/><stop offset="1" stop-color="#4b535b"/></linearGradient></defs><path d="M38 10 Q50 4 64 10 L70 36 Q72 46 62 50 L44 50 Q34 46 36 36 Z" fill="url(#ag-ho)" stroke="#2e353c" stroke-width="2"/><circle cx="46" cy="18" r="4" fill="#2e353c"/><circle cx="58" cy="18" r="3.5" fill="#2e353c"/><rect x="42" y="26" width="7" height="7" rx="1.5" fill="#2e353c"/><rect x="66" y="22" width="8" height="5" rx="2" fill="#2e353c"/><path d="M30 34 L38 32 L40 42 L32 44 Z" fill="#2e353c"/><rect x="45" y="50" width="12" height="26" fill="url(#ag-ho)" stroke="#2e353c" stroke-width="1.5"/><path d="M34 76 L68 76 L74 92 L28 92 Z" fill="#3a4148"/><path d="M26 70 Q16 72 18 84" fill="none" stroke="#2e353c" stroke-width="4" stroke-linecap="round"/></svg>' },
    { id: 'asys_tests', text: 'System<br>Tests', icon: '<svg viewBox="0 0 100 100"><g fill="none" stroke="#25c8ff" stroke-width="5" stroke-linecap="round"><path d="M26 12 L26 36 Q26 56 44 56 Q62 56 62 36 L62 12"/><path d="M44 56 L44 70 Q44 88 62 88 Q78 88 78 72 L78 62"/></g><circle cx="78" cy="56" r="9" fill="#25c8ff" stroke="#0b6f96" stroke-width="2"/><circle cx="78" cy="56" r="4" fill="#bdf0ff"/><rect x="20" y="8" width="12" height="7" rx="3" fill="#0b6f96"/><rect x="56" y="8" width="12" height="7" rx="3" fill="#0b6f96"/></svg>' },
    { id: 'asys_light', text: 'Lighting<br>Config', icon: '<svg viewBox="0 0 100 100"><defs><linearGradient id="ag-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fb3ff"/><stop offset="1" stop-color="#bfe6ff"/></linearGradient></defs><rect x="30" y="24" width="62" height="46" rx="4" fill="#20262c" stroke="#9aa4ae" stroke-width="2"/><rect x="34" y="28" width="54" height="38" fill="url(#ag-sky)"/><path d="M34 66 L50 46 L60 56 L70 44 L88 66 Z" fill="#3fae4f"/><circle cx="78" cy="36" r="5" fill="#ffd84a"/><rect x="56" y="70" width="10" height="8" fill="#6b747d"/><rect x="48" y="78" width="26" height="4" rx="2" fill="#6b747d"/><path d="M8 82 L34 56 A12 12 0 0 1 48 38 L40 48 L44 54 L52 50 A12 12 0 0 1 38 62 L14 88 Q8 90 8 82 Z" fill="#d7dde3" stroke="#4a535c" stroke-width="2" stroke-linejoin="round"/></svg>' },
    { id: 'asys_video', text: 'Video', icon: '<svg viewBox="0 0 100 100"><defs><linearGradient id="ag-cam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1f4"/><stop offset=".55" stop-color="#a5aeb7"/><stop offset="1" stop-color="#5f6973"/></linearGradient></defs><rect x="14" y="30" width="56" height="40" rx="8" fill="url(#ag-cam)" stroke="#3e464e" stroke-width="2"/><path d="M70 42 L90 30 L90 70 L70 58 Z" fill="url(#ag-cam)" stroke="#3e464e" stroke-width="2"/><rect x="22" y="38" width="22" height="14" rx="3" fill="#2b333b"/><circle cx="58" cy="40" r="4" fill="#e53935"/><rect x="24" y="22" width="30" height="8" rx="3" fill="#7d8790"/></svg>' },
    { id: 'asys_maint', text: 'Maintenance', icon: '<svg viewBox="0 0 100 100"><path d="M74 10 A16 16 0 0 0 60 32 L18 74 A7 7 0 0 0 28 84 L70 42 A16 16 0 0 0 92 28 L82 36 L72 32 L70 22 Z" fill="#c4ccd3" stroke="#4a535c" stroke-width="2" stroke-linejoin="round"/><g transform="rotate(45 50 50)"><rect x="46" y="4" width="8" height="46" rx="2" fill="#d7dde3" stroke="#4a535c" stroke-width="1.5"/><rect x="40" y="50" width="20" height="40" rx="7" fill="#35c24a" stroke="#1d6f29" stroke-width="2"/><rect x="44" y="56" width="4" height="28" rx="2" fill="#9ff0a6" opacity=".7"/></g></svg>' }
];
// 사진의 자리 — 위 두 줄(빈칸은 null) · 아래 한 줄은 바닥에 붙인다
const AC_SYS_TOP = ['asys_afcs', 'asys_status', 'asys_elec', 'asys_eng', 'asys_fuel', 'asys_ratest', 'asys_check', 'asys_hocas'];   // 빈칸에 Checklist(홈에서 옮겨 왔다)
const AC_SYS_BOT = ['asys_tests', 'asys_light', 'asys_video', 'asys_maint'];
let _acSysPage = 'asys_afcs';

// Waypoint Info — 하위 화면 묶음(지금은 INFO · 차차 더한다). 그림은 실기 CDU 사진(자홍 마름모 · 하늘색 육각 · 삼각)
const wptInfoBtn = { id: 'wptinfo', text: 'Waypoint<br>Info', icon: '<svg viewBox="2 26 96 48"><g transform="rotate(-30 22 50)"><rect x="8" y="36" width="28" height="28" rx="6" fill="#e020d0"/><rect x="19" y="40" width="6" height="20" rx="2" fill="#fff"/></g><polygon points="50,36 62,36 68,50 62,64 50,64 44,50" fill="#00d8ff"/><circle cx="56" cy="50" r="6" fill="#000"/><polygon points="80,36 94,62 66,62" fill="#00d8ff"/></svg>' };
// Waypoint Info 하위 — 실기 CDU 사진의 자리(3칸씩): Airport · INT · VOR / NDB · VRP · User Waypoint / Create Waypoint
// VRP · User Waypoint — Track & Point(09d) 에 넣어 둔 지점(VRP 는 이름에 'VRP' 가 든 폴더 · User 는 나머지 모두)
//   실제 VRP 좌표는 AIP 자료가 아직 없어 만들어 넣지 않는다 — 사용자가 파일로 들여온 것만 보인다
const WPT_SUB_BTNS = [
    { id: 'wpt_apt', text: 'Airport', icon: '<svg viewBox="0 0 100 100"><g fill="#c0158f"><rect x="45" y="10" width="10" height="16"/><rect x="45" y="74" width="10" height="16"/><rect x="10" y="45" width="16" height="10"/><rect x="74" y="45" width="16" height="10"/></g><circle cx="50" cy="50" r="28" fill="#c0158f"/><g stroke="#fff" stroke-width="5" stroke-linecap="round"><line x1="32" y1="56" x2="68" y2="44"/><line x1="40" y1="44" x2="44" y2="54"/></g></svg>' },
    { id: 'wpt_int', text: 'INT', icon: '<svg viewBox="0 0 100 100"><polygon points="50,14 88,84 12,84" fill="#2ab4f0"/></svg>' },
    { id: 'wpt_vor', text: 'VOR', icon: '<svg viewBox="0 0 100 100"><polygon points="30,16 70,16 82,38 62,72 38,72 18,38" fill="#2ab4f0"/><polygon points="40,36 60,36 64,48 56,60 44,60 36,48" fill="#000"/><circle cx="50" cy="48" r="4" fill="#2ab4f0"/></svg>' },
    { id: 'wpt_ndb', text: 'NDB', icon: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="12" fill="none" stroke="#c0158f" stroke-width="6"/><circle cx="50" cy="50" r="4" fill="#c0158f"/><g fill="#c0158f">' + Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<circle cx="${(50 + 30 * Math.cos(a)).toFixed(1)}" cy="${(50 + 30 * Math.sin(a)).toFixed(1)}" r="4.5"/>`; }).join('') + '</g></svg>' },
    { id: 'wpt_vrp', text: 'VRP', icon: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="34" fill="none" stroke="#f08c1e" stroke-width="7" stroke-dasharray="14 9"/><polygon points="50,30 68,64 32,64" fill="#f08c1e"/></svg>' },
    { id: 'wpt_user', text: 'User<br>Waypoint', icon: '<svg viewBox="0 0 100 100"><rect x="26" y="20" width="48" height="48" fill="#f08c1e"/></svg>' },
    { id: 'wpt_create', text: 'Create<br>Waypoint', icon: '<svg viewBox="0 0 100 100"><rect x="24" y="16" width="46" height="46" fill="#f08c1e"/><g stroke="#ffe000" stroke-width="3"><path d="M20 24 V12 H32"/><path d="M62 12 H74 V24"/><path d="M20 54 V66 H32"/></g><polygon points="52,26 56,36 67,37 59,44 61,55 52,49 43,55 45,44 37,37 48,36" fill="#fff" stroke="#333" stroke-width="1.5"/><line x1="58" y1="46" x2="86" y2="72" stroke="#111" stroke-width="4" stroke-linecap="round"/><line x1="58" y1="46" x2="86" y2="72" stroke="#888" stroke-width="1.5"/></svg>' }
];
const WPT_INFO_IDS = ['wpt_apt', 'wpt_int', 'wpt_vor', 'wpt_ndb', 'wpt_vrp', 'wpt_user', 'wpt_create'];   // Airport INFO 는 홈 맨 아랫줄로 옮겼다

// ── 홈 단추 격자(HOME · Weather · Waypoint Info 가 함께 쓴다) ──
function homeGridHtml(list) {
    let gridHtml = `<div class="home-grid">`;
    list.forEach(btn => {
        const links = {
            'weather': "https://www.windy.com",
            'notam': "https://aim.koca.go.kr/xNotam/index.do?type=search2&language=ko_KR",
            'serv': "https://thdenfl.tistory.com",
            'metar': "https://global.amo.go.kr/observation/metar.do",
            'directTo': "https://global.amo.go.kr/aami/lamis/main",
            'skyvector': "https://skyvector.com",
            'tide': "https://www.khoa.go.kr/swtc/mobile.do",
            'eravail': "https://mediboard.nemc.or.kr/emergency_room_in_hand",
            'wildfire': "https://fd.forest.go.kr/ffas/"
        };

        let isActiveBtn = !!btn.act || btn.id.startsWith('asys_') || btn.id.startsWith('wpt_') || ['wxgrp', 'acsys', 'wptinfo', 'weather', 'charts', 'notam', 'metar', 'directTo', 'map', 'fpl', 'serv', 'sys', 'perf', 'util', 'proc', 'cctv', 'vnav', 'check', 'tcas', 'afld', 'ctrl', 'skyvector', 'tide', 'eravail', 'wildfire'].includes(btn.id);
        let boxClass = isActiveBtn ? 'icon-box func-active' : 'icon-box';

        if (links[btn.id]) {
            gridHtml += `
                <a href="${links[btn.id]}" target="_blank" class="home-icon-wrapper" style="text-decoration:none; color:inherit;">
                    <div class="${boxClass}">${btn.icon}</div>
                    <div class="icon-label">${btn.text}</div>
                </a>`;
        } else {
            let clickAction = btn.act ? act(btn.act, ...(btn.arg || [])) :   // 실기 홈 · 앱 도구(09j-cdu-gtc.js)가 단추마다 적은 동작
                              btn.id === 'wxgrp' ? `data-act="switchMode" data-arg='["WEATHER"]'` :
                              btn.id === 'acsys' ? `data-act="switchMode" data-arg='["ACSYS"]'` :
                              btn.id === 'wptinfo' ? `data-act="switchMode" data-arg='["WPTINFO"]'` :
                              btn.id.startsWith('wpt_') ? `data-act="wptOpen" data-arg='["${btn.id}"]'` :
                              btn.id.startsWith('asys_') ? `data-act="acSysOpen" data-arg='["${btn.id}"]'` :
                              btn.id === 'sys' ? `data-act="switchMode" data-arg='["TRACKPOINT"]'` :
                              btn.id === 'perf' ? `data-act="switchMode" data-arg='["PERF"]'` :
                              btn.id === 'fpl'  ? `data-act="openFlightPlan"` :
                              btn.id === 'proc' ? `data-act="openProc"` :
                              btn.id === 'util' ? `data-act="utilOpen" data-arg='["MENU"]'` :
                              btn.id === 'map'  ? `data-act="cduOpenMap"` :
                              btn.id === 'check' ? `data-act="clOpen"` :
                              btn.id === 'tcas' ? `data-act="switchMode" data-arg='["TCAS"]'` :
                              btn.id === 'afld' ? `data-act="switchMode" data-arg='["AIRFIELD"]'` :
                              btn.id === 'ctrl' ? `data-act="switchMode" data-arg='["CONTROLS"]'` :
                              btn.id === 'cctv' ? `data-act="switchMode" data-arg='["CCTV"]'` :
                              btn.id === 'vnav' ? `data-act="utilOpen" data-arg='["VNAV"]'` :
                              btn.id === 'charts' ? `data-act="switchMode" data-arg='["CHARTS"]'` : '';
            gridHtml += `
                <div class="home-icon-wrapper" ${clickAction} data-hid="${btn.id}">
                    <div class="${boxClass}">${btn.icon}</div>
                    <div class="icon-label">${btn.text}</div>
                </div>`;
        }
    });
    gridHtml += `</div>`;
    return gridHtml;
}

// ══════════════════════════════════════════════════════════════
//  CHECK LIST — KUH-1CG 조종사 점검표 (정상/특수/비상)
//  '› ' 로 시작하는 항목은 조건 안내(체크 없음)
// ══════════════════════════════════════════════════════════════
// 점검표 자료는 09c-cdu-checklist.js(cduClSet — 기종별)

let clPath = [];              // 현재 경로(인덱스 배열)
const clChecked = {};         // 완료 체크 상태(경로+인덱스 키)
function _clRoot() { const C = cduClSet(); return { name:'CHECK LIST', children:[C.normal, C.special, C.emerg] }; }   // 기종별(09c cduClSet — S-92 · KA-32 는 그 기종 것)
function _clNode() { let n = _clRoot(); for (const i of clPath) n = (n.children||[])[i]; return n || _clRoot(); }
function _clColor() { return clPath.length ? (_clRoot().children[clPath[0]].color || '#00e5ff') : '#00e5ff'; }
let _clFrom = 'ACSYS';        // 체크리스트를 연 자리 — Aircraft Systems(확장 홈) · 홈(실기 홈 15 — 09j-cdu-gtc.js)
function clOpen(from)  { _clFrom = from === 'HOME' ? 'HOME' : 'ACSYS'; clPath = []; clCur = 0; switchMode('CHECKLIST'); }
function clInto(i) { clPath.push(i); clCur = 0; switchMode('CHECKLIST'); }
// ── 실기 점검표(FLM 7.15 · 사용자 자료 CDU 메뉴 트리) — 탭 CAS · EMER · NORMAL(+ 앱의 SPECIAL) · Checklist Options ·
//    오른쪽 큰 노브로 항목 이동 · 누름으로 체크 · 다 끝나면 하늘색 'Go to Next Checklist?' — 교범이 우선
let clCur = 0;                // 노브 커서(체크할 항목 순번 · 끝 = Go to Next)
const clOpt = { next: true }; // Options — 다 끝나면 다음 점검표를 묻기
const CL_TABS = [['CAS', null], ['EMER', 2], ['NORMAL', 0], ['SPECIAL', 1]];   // _clRoot().children = [normal, special, emerg]
function clTab(t) {
  const T = CL_TABS.find(x => x[0] === t); if (!T) return;
  if (T[1] == null) { switchMode('CAS_LIST'); return; }
  clPath = [T[1]]; clCur = 0; switchMode('CHECKLIST');
}
function _clTabsHtml(active) {
  return `<div class="cdu-tabs gt-nr-tabs" data-cl-tabs="1" style="margin-bottom:6px">${CL_TABS.map(([t, i]) =>
    `<div class="cdu-tab${t === active ? ' active' : ''}" data-act="clTab" data-arg='["${t}"]'>${t}</div>`).join('')}</div>`;
}
function _clTabNow() { if (!clPath.length) return ''; const T = CL_TABS.find(x => x[1] === clPath[0]); return T ? T[0] : ''; }
function _clDoneLeaf(node) {     // 체크할 항목 순번 · 다 끝났나
  const idx = []; (node.items || []).forEach((it, i) => { if (!it.startsWith('› ')) idx.push(i); });
  const done = idx.every(i => clChecked[clPath.join('.') + '#' + i] || (typeof clAutoState === 'function' && (clAutoState(node.items[i]) || {}).ok));
  return { idx, done };
}
function clNext() { clCur = 0; clSibling(1); }
function clOptOpen() { switchMode('CL_OPT'); }
function clOptSet(k) { if (k === 'next') clOpt.next = !clOpt.next; else if (k === 'resetAll') { Object.keys(clChecked).forEach(x => delete clChecked[x]); clCur = 0; cduNotify('모든 점검표 체크를 지웠습니다'); } switchMode('CL_OPT'); }
function renderClOptScreen(container, footer, title) {
  title.innerText = 'Checklist Options';
  const n = Object.values(clChecked).filter(Boolean).length;
  const b = (lbl, a, on, sub) => `<div class="item-btn ${on ? 'on' : ''}" ${a} style="height:44px;font-size:11px;margin-bottom:6px">${lbl}${sub ? `<span style="font-size:9px;color:#9ab">${sub}</span>` : ''}<div class="status-line"></div></div>`;
  container.innerHTML = `<div style="padding:6px 4px">` +
    b('Go to Next Checklist?', `data-act="clOptSet" data-arg='["next"]'`, clOpt.next, clOpt.next ? '다 끝나면 다음 점검표를 묻는다' : '묻지 않는다') +
    b('Reset All Checklists', `data-act="clOptSet" data-arg='["resetAll"]'`, false, `체크 ${n}개`) +
    `<div style="color:#789;font-size:10px;line-height:1.5;margin-top:8px">오른쪽 <b>큰 노브</b>를 돌려 항목을 옮기고 <b>작은 노브를 누르면</b> 체크합니다. CAS 탭은 승인하지 않은 경고 · 주의를 청색 테두리로 보입니다. <b style="color:#ffb000">교범(FLM)이 우선합니다.</b></div></div>`;
  footer.innerHTML = cduFooter("switchMode('CHECKLIST')");
}
// 오른쪽 노브 — 18-system.js cduKnobOp 걸이 'cduKnob'
appHook('cduKnob', (done, k, op, a) => {
  if (done || k !== 'R' || currentMode !== 'CHECKLIST') return done;
  const node = _clNode(); if (!node || node.children) return done;
  const { idx, done: all } = _clDoneLeaf(node), nx = clOpt.next && all && _clHasNext();
  const max = idx.length - (nx ? 0 : 1);
  if (op === 'rot' || op === 'rotIn') { clCur = Math.max(0, Math.min(max, clCur + (a > 0 ? 1 : -1))); switchMode('CHECKLIST'); return true; }
  if (op === 'push') { if (clCur >= idx.length) { if (nx) clNext(); } else clToggle(idx[clCur]); return true; }
  return done;
});
// 기능 찾기(65-find → gtFind) — CDU 를 보이고 그 화면으로(09k gtFind 가 cduGo('cdu') 를 먼저 부른다)
appHook('gtFind', (f, what) => f || {
  CL: () => clTab('NORMAL'), CLOPT: () => { clOpen('HOME'); clOptOpen(); }, AUDIO: () => switchMode('AUDIO'), INTERCOM: () => switchMode('INTERCOM'),
  ACSTAT: () => acSysOpen('asys_status'), ENG: () => acSysOpen('asys_eng'), WB: () => { switchMode('PERF'); perfSetTab(KUH_HUMS ? 'W/B' : 'Config'); },
}[what]);
function _clHasNext() { if (!clPath.length) return false; const p = _clParent(); return !!(p.children && clPath[clPath.length - 1] < p.children.length - 1); }
function clBack()  { if (clPath.length) { clPath.pop(); switchMode('CHECKLIST'); } else { switchMode(_clFrom); } }   // 맨 위에서 Back — 연 자리로
function clToggle(i) {
  const k = clPath.join('.') + '#' + i; clChecked[k] = !clChecked[k];
  const node = _clNode();
  if (node && !node.children) {   // 체크하면 커서는 다음 항목으로(다 끝나면 Go to Next 로)
    const { idx } = _clDoneLeaf(node), at = idx.indexOf(+i);
    if (at >= 0) clCur = clChecked[k] ? Math.min(idx.length, at + 1) : at;
  }
  switchMode('CHECKLIST');
}
function clResetLeaf() { const p = clPath.join('.'); Object.keys(clChecked).forEach(k => { if (k.startsWith(p + '#')) delete clChecked[k]; }); switchMode('CHECKLIST'); }
function _clParent() { let n = _clRoot(); for (let i = 0; i < clPath.length - 1; i++) n = n.children[clPath[i]]; return n; }
// 같은 단계의 이전/다음 형제 항목으로 이동
function clSibling(dir) {
  if (!clPath.length) return;
  const parent = _clParent();
  const cur = clPath[clPath.length - 1];
  const nx = cur + dir;
  if (parent.children && nx >= 0 && nx < parent.children.length) {
    clPath[clPath.length - 1] = nx; clCur = 0;
    switchMode('CHECKLIST');
  }
}

// 체크리스트 항목 화면이 떠 있으면 — 스위치 상태가 바뀐 때만 다시 그린다(스크롤은 그대로)
let _clSig = '';
function clAutoRefresh() {
  if (currentMode !== 'CHECKLIST') return;
  const node = _clNode(); if (!node || node.children || typeof clAutoState !== 'function') return;
  const sig = clPath.join('.') + '|' + (node.items || []).map(it => { const a = clAutoState(it); return a ? (a.ok ? 1 : a.now) : '-'; }).join(',');
  if (sig === _clSig) return;
  _clSig = sig;
  const sc = document.querySelector('#cdu-screen, .cdu-screen'); const top = sc ? sc.scrollTop : 0;
  switchMode('CHECKLIST');
  if (sc) sc.scrollTop = top;
}
// ── Checklist > CAS — 지금 켜진 CAS 메시지 전부(20줄 제한 없음 · 경고 > 주의 > 조언 · 최근 것 위)
//    검은 바탕에 등급 색 글자, 승인하지 않은 경고 · 주의는 청색 테두리. 아래 ACK 로 승인
let _casSig = '';
function _casRows() { try { return casSorted(); } catch (e) { return []; } }
function renderCasListScreen(container, footer, title) {
    title.innerText = 'CAS';
    const rows = _casRows();
    _casSig = rows.map(m => m.t + (m.ack ? 1 : 0)).join('|');
    const lv = ['', 'WARNING', 'CAUTION', 'ADVISORY'];
    container.innerHTML = _clTabsHtml('CAS') + (rows.length ? rows.map(m => {
        const un = !m.ack && m.lvl < 3;
        return `<div class="cas-row" data-lvl="${m.lvl}" data-un="${un ? 1 : 0}" style="display:flex;justify-content:space-between;align-items:center;padding:6px 9px;margin-bottom:4px;background:#000;` +
            `border:${un ? '2px solid #2a8cff' : '1px solid #222'};border-radius:3px;">` +
            `<span style="color:${m.c};font-size:13px;font-weight:bold;font-family:Helvetica Neue,Arial,sans-serif;">${m.t}</span>` +
            `<span style="color:#567;font-size:8px;">${lv[m.lvl]}</span></div>`;
    }).join('') : `<div style="color:#567;text-align:center;margin-top:30px;font-size:12px;">CAS 메시지 없음</div>`);
    footer.innerHTML = cduFooter("switchMode('CHECKLIST')", `<div class="nav-btn" data-act="casAckAll" data-arg='["CDU"]'><span>✔</span>ACK</div>`);
}
// 03-pfd.js 가 0.25 초마다 부른다 — 목록이 바뀌었을 때만 다시 그린다
window.cduCasSync = () => { if (currentMode !== 'CAS_LIST') return; const sig = _casRows().map(m => m.t + (m.ack ? 1 : 0)).join('|'); if (sig !== _casSig) cduRerender(); };

function renderChecklistScreen(container, footer, title) {
  const node = _clNode();
  const col = _clColor();
  // 브레드크럼 제목
  const crumbs = []; let n = _clRoot(); crumbs.push(n.name);
  for (const i of clPath) { n = n.children[i]; crumbs.push(n.name); }
  title.innerText = clPath.length ? node.name : 'CHECK LIST';

  const crumbBar = `<div style="color:#667;font-size:8px;letter-spacing:0.5px;margin-bottom:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${crumbs.join(' › ')}</div>`;

  // 이전/다음 형제 이동 바 (2단계 이상에서 표시)
  let sibBar = '';
  if (clPath.length) {
    const parent = _clParent();
    const cur = clPath[clPath.length - 1];
    const total = parent.children ? parent.children.length : 1;
    const prevN = cur > 0 ? parent.children[cur - 1].name : null;
    const nextN = cur < total - 1 ? parent.children[cur + 1].name : null;
    const cell = (dir, label, name) => {
      const on = !!name;
      const arrow = dir < 0 ? '◀' : '▶';
      const txt = on ? (dir < 0 ? `${arrow} ${label}` : `${label} ${arrow}`) : `${dir < 0 ? arrow + ' 처음' : '마지막 ' + arrow}`;
      return `<div ${on ? `data-act="clSibling" data-arg='[${dir}]'` : ''} style="flex:1;min-width:0;text-align:${dir<0?'left':'right'};` +
        `padding:6px 9px;border:1px solid ${on ? col+'66' : '#1b222a'};border-radius:4px;` +
        `background:${on ? '#0a1620' : '#0a0e12'};cursor:${on?'pointer':'default'};overflow:hidden;">` +
        `<div style="color:${on ? col : '#3a4653'};font-size:11px;font-weight:bold;">${dir<0?arrow+' 이전':'다음 '+arrow}</div>` +
        (on ? `<div style="color:#778;font-size:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${name}</div>` : '') +
        `</div>`;
    };
    sibBar = `<div style="display:flex;gap:5px;align-items:stretch;margin-bottom:7px;">` +
      cell(-1, '이전', prevN) +
      `<div style="flex:0 0 auto;display:flex;align-items:center;color:#667;font-size:9px;padding:0 2px;">${cur+1}/${total}</div>` +
      cell(1, '다음', nextN) + `</div>`;
  }

  if (node.children) {
    // 목록 화면
    const listHtml = node.children.map((c, i) => {
      const c2 = c.color || col;
      const cnt = c.children ? `${c.children.length}개 절차` : (c.items ? `${c.items.filter(x=>!x.startsWith('› ')).length}개 항목` : '');
      return `<div data-act="clInto" data-arg='[${i}]' style="display:flex;align-items:center;justify-content:space-between;` +
        `padding:9px 10px;margin-bottom:5px;border:1px solid ${c2}44;border-radius:5px;background:#0a1116;cursor:pointer;">` +
        `<div><div style="color:${c2};font-size:12px;font-weight:bold;">${c.name}</div>` +
        (cnt ? `<div style="color:#567;font-size:9px;margin-top:1px;">${cnt}</div>` : '') + `</div>` +
        `<div style="color:${c2}aa;font-size:14px;">›</div></div>`;
    }).join('');
    // 맨 위 — CAS(Checklist > CAS · 승무원 경고 목록 — 03-pfd.js casSorted)
    let casBtn = '';
    if (!clPath.length) {
      let n = 0, un = 0; try { n = casSorted().length; un = casSorted().filter(m => !m.ack && m.lvl < 3).length; } catch (e) { _swallow(e); }
      casBtn = `<div data-act="switchMode" data-arg='["CAS_LIST"]' style="display:flex;align-items:center;justify-content:space-between;` +
        `padding:9px 10px;margin-bottom:7px;border:${un ? '2px solid #2a8cff' : '1px solid #2a8cff66'};border-radius:5px;background:#000;cursor:pointer;">` +
        `<div><div style="color:#fff;font-size:12px;font-weight:bold;">CAS</div><div style="color:#567;font-size:9px;margin-top:1px;">메시지 ${n}개${un ? ` · 승인 대기 ${un}` : ''}</div></div>` +
        `<div style="color:#2a8cff;font-size:14px;">›</div></div>`;
    }
    container.innerHTML = (clPath.length <= 1 ? _clTabsHtml(_clTabNow()) : '') + crumbBar + sibBar + casBtn + listHtml;
  } else {
    // 체크리스트 항목 화면
    let idx = 0;
    const L = _clDoneLeaf(node); if (clCur > L.idx.length) clCur = L.idx.length;
    const curI = L.idx[clCur];
    const rows = (node.items || []).map((it, i) => {
      if (it.startsWith('› ')) {
        return `<div style="color:#ffcc44;font-size:10px;font-style:italic;margin:6px 2px 2px;letter-spacing:0.3px;">${it.slice(2)}</div>`;
      }
      const k = clPath.join('.') + '#' + i;
      // 콘솔 스위치로 확인할 수 있는 항목은 지금 상태로 ✓(32-callout.js clAutoState) · 다르면 지금 값을 곁에 적는다
      const au = (typeof clAutoState === 'function') ? clAutoState(it) : null;
      const done = !!clChecked[k] || !!(au && au.ok);
      idx++;
      const auTag = au ? `<span style="margin-left:6px;font-size:9px;padding:1px 4px;border-radius:3px;border:1px solid ${au.ok ? '#2e7d32' : '#8a5a00'};color:${au.ok ? '#7dff3a' : '#ffb000'};">${au.ok ? 'AUTO ✓' : '지금 ' + au.now}</span>` : '';
      // Memory Items(교범 3.1.2 밑줄 항목 · 교범 보완 ⑤) — 밑줄 + MEM 표 · 🎯 EP 채점의 즉시 조치
      const mem = Array.isArray(node.mem) && node.mem.includes(i);
      const memTag = mem ? `<span data-cl-mem="1" style="margin-right:5px;font-size:8px;font-weight:bold;padding:0 3px;border-radius:2px;background:#ff5555;color:#000;vertical-align:1px;">MEM</span>` : '';
      const cur = i === curI;
      return `<div data-act="clToggle" data-arg='[${i}]' ${cur ? 'data-cl-cur="1" ' : ''}style="display:flex;align-items:center;gap:8px;` +
        `padding:7px 8px;margin-bottom:3px;border:${cur ? '2px solid #2fe0e0' : '1px solid ' + (done ? col : '#1e2630')};border-radius:4px;` +
        `background:${done ? col+'18' : '#0a1116'};cursor:pointer;">` +
        `<div style="flex:0 0 18px;width:18px;height:18px;border-radius:3px;border:1.5px solid ${done ? col : '#3a4653'};` +
        `display:flex;align-items:center;justify-content:center;color:${col};font-size:12px;font-weight:bold;">${done ? '✓' : ''}</div>` +
        `<div style="flex:1;color:${done ? '#8fb8bf' : '#cdd6df'};font-size:11px;line-height:1.35;` +
        `text-decoration:${done ? 'line-through' : mem ? 'underline' : 'none'};">${memTag}${it}${auTag}</div></div>`;
    }).join('');
    const resetBtn = `<div data-act="clResetLeaf" style="text-align:right;margin-bottom:6px;">` +
      `<span style="display:inline-block;color:#ff8877;font-size:9px;border:1px solid #5a2a2a;border-radius:3px;padding:3px 9px;cursor:pointer;">전체 해제</span></div>`;
    // 다 끝나면 — 하늘색 'Go to Next Checklist?'(Options 에서 끌 수 있다) · 마지막이면 완료
    let nextBtn = '';
    if (L.done && L.idx.length) {
      const p = _clParent(), c = clPath[clPath.length - 1], nn = p.children && p.children[c + 1];
      nextBtn = clOpt.next && nn
        ? `<div data-act="clNext" data-cl-next="1" style="margin-top:8px;padding:9px;border:${clCur >= L.idx.length ? '2px solid #fff' : '1px solid #2fe0e0'};border-radius:5px;background:#0b3a44;color:#9ff3ff;text-align:center;cursor:pointer;font-weight:bold;font-size:12px">Go to Next Checklist?<div style="font-size:9px;color:#cfe;font-weight:normal">${nn.name}</div></div>`
        : `<div style="margin-top:8px;padding:7px;border:1px solid #2e7d32;border-radius:5px;color:#7dff3a;text-align:center;font-size:11px">CHECKLIST COMPLETE</div>`;
    }
    container.innerHTML = (clPath.length === 1 ? _clTabsHtml(_clTabNow()) : '') + crumbBar + sibBar + resetBtn + rows + nextBtn;
    setTimeout(() => { const el = document.querySelector('#mainContentArea [data-cl-cur="1"], #mainContentArea [data-cl-next="1"]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); }, 0);
  }

  footer.innerHTML = cduFooter(clBack, `<div class="nav-btn" data-act="clOptOpen" title="Checklist Options"><span>☰</span>Options</div>`);
}


// ⚙ 설정의 🎮(33-train4.js SET_ROWS 'joyMap') — CDU 를 띄우고 버튼 · 축 배정 화면으로
function joyScreenOpen() { cduGo('cdu'); switchMode('JOYSTICK'); }

// ── 조종 장치(조이스틱 · 게임패드) 배정 화면 ──
// 동작 행을 누르면 '입력 대기' 가 되고, 그때 누른 버튼이 그 자리에서 잡힌다.
// 대기 중에는 화면을 주기적으로 다시 그려 잡힌 결과가 바로 보이게 한다.
let _joyTick = null, _joyCapWas = false;
function joyPick(actId) {
  if (joyCapture === actId) { joyCancelCapture(); }
  else joyBeginCapture(actId);
  switchMode('JOYSTICK');
}
function joyUnbind(actId) { joyClearBind(actId); switchMode('JOYSTICK'); }
// 브라우저가 장치를 게임패드로 안 보여 줄 때(맥에서 흔하다) 직접 연다
function joyHidPick() {
  const st = joyHidStatus();
  if (!st.supported) { uiAlert(st.msg.replace(/<\/?b>/g, '')); return; }
  joyHidConnect().then(ok => { if (currentMode === 'JOYSTICK') switchMode('JOYSTICK'); });
}
function joyHidDrop() { joyHidDisconnect(); switchMode('JOYSTICK'); }
// 아날로그 축(SIM 모드 조종간) 배정
function joyAxPick(role) {
  if (joyAxCapture === role) joyAxCancelCapture();
  else joyAxBeginCapture(role);
  switchMode('JOYSTICK');
}
function joyAxUnbind(role) { joyAxClear(role); switchMode('JOYSTICK'); }
function joyAxFlip(role) { joyAxInvert(role); switchMode('JOYSTICK'); }
function joyAxTuneAct(role, k, d) { joyAxTune(role, k, +d); switchMode('JOYSTICK'); }
function joyAxTuneResetAct(role) { joyAxTuneReset(role); switchMode('JOYSTICK'); }
function joyDevTog(k) { joyDevToggle(k); switchMode('JOYSTICK'); }
function joyAxAbs(role) { joyAxToggleAbs(role); switchMode('JOYSTICK'); }
function joyCenterNow() { joyRecenter(); switchMode('JOYSTICK'); }
function joyResetBinds() {
  joyResetToDefault(); joyCancelCapture(); switchMode('JOYSTICK');
}
function renderJoystickScreen(container, footer, title) {
  title.innerText = 'Joystick';
  if (_joyTick) { clearInterval(_joyTick); _joyTick = null; }
  const back = `<div data-act="switchMode" data-arg='["CONTROLS"]' style="display:inline-flex;align-items:center;gap:4px;` +
    `padding:5px 10px;margin-bottom:8px;border:1px solid #2a4a5a;border-radius:4px;background:#0a1620;color:#00cfff;` +
    `font-size:10px;font-weight:bold;cursor:pointer;">‹ 조종장치</div>`;
  const devs = (typeof joyDevList === 'function') ? joyDevList() : [];
  const conn = joyPadName
    ? `<span style="color:#00ff88;">연결됨</span> · <span style="color:#8a97a5;">${devs.length > 1 ? `장치 ${devs.length}대 — 함께 씁니다` : joyPadName}</span>`
    : `<span style="color:#ff8877;">장치 없음</span> — 연결 후 <b>아무 버튼이나 한 번</b> 누르십시오`;
  // 게임패드로 안 잡히는 장치를 직접 여는 길(WebHID)
  const h = joyHidStatus();
  // 쓸 수 없는 기기(아이패드 등)에서는 눌러 볼 것도 없이 사정을 적어 둔다
  const hidRow = `<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;">` +
    `<div data-act="joyHidPick" style="flex:1;padding:7px 9px;border:1px solid ${h.supported ? '#2a4a5a' : '#232a33'};` +
    `border-radius:5px;background:${h.supported ? '#0a1620' : '#0c1014'};color:${h.supported ? '#00cfff' : '#5a6673'};` +
    `font-size:11px;font-weight:bold;cursor:pointer;">` +
    `🔌 장치 직접 연결 (WebHID)${h.supported ? '' : ' — 이 기기에서는 못 씀'}</div>` +
    (h.open ? `<div data-act="joyHidDrop" style="flex:0 0 auto;color:#ff8877;font-size:9px;border:1px solid #5a2a2a;` +
              `border-radius:3px;padding:5px 9px;cursor:pointer;">해제</div>` : '') + `</div>` +
    `<div style="color:${h.open ? (h.data ? '#00ff88' : '#ffcc44') : '#4a5563'};font-size:9px;margin:-2px 2px 8px;line-height:1.4;">` +
    (h.open ? (h.data ? `직접 연결됨 — ${h.name}` : `${h.name} 을(를) 열었습니다. 버튼을 눌러 보십시오.`)
            : (h.supported ? '게임패드로 잡히지 않는 장치(맥에서 흔합니다)는 이 버튼으로 직접 열 수 있습니다.'
                           : h.msg)) + `</div>`;
  const head = `<div style="padding:8px 10px;margin-bottom:6px;border:1px solid #1e2630;border-radius:5px;background:#0a1116;` +
    `font-size:10px;line-height:1.5;color:#cdd6df;">${conn}<br>` +
    `<span style="color:#567;">동작을 누른 뒤 원하는 버튼을 누르면 그 버튼으로 잡힙니다. ` +
    `햇(HAT)처럼 축으로 올라오는 입력도 방향별로 잡을 수 있습니다. 글쇠(키보드 · 안드로이드에서 키로 올라오는 버튼)는 ` +
    `<span ${act('keysOpen', true)} style="color:#00cfff;text-decoration:underline;cursor:pointer;">⌨ 단축키 바꾸기</span>에서 배정합니다.</span></div>`;
  // ── 연결된 장치 — 여럿을 함께 쓴다 · 장치마다 켜고 끈다 ──
  const devRows = devs.length ? (`<div style="color:#556;font-size:9px;letter-spacing:1px;margin:2px 0 4px;">연결된 장치 (${devs.length})</div>` +
    devs.map(d => `<div style="display:flex;align-items:center;gap:6px;padding:7px 8px;margin-bottom:3px;` +
      `border:1px solid ${d.off ? '#1e2630' : (d.act ? '#00e5ff88' : '#1e3a2a')};border-radius:5px;background:#0a1116;">` +
      `<div style="flex:1;min-width:0;"><div style="color:${d.off ? '#5a6673' : '#cdd6df'};font-size:11px;font-weight:bold;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">` +
      `${d.act && !d.off ? '● ' : ''}${joyDevName(d.key)}</div>` +
      `<div style="color:#567;font-size:9px;margin-top:1px;">버튼 ${d.btns} · 축 ${d.axes}${d.off ? ' · 꺼짐 — 이 장치 입력은 듣지 않습니다' : ''}</div></div>` +
      `<div data-act="joyDevTog" data-arg='["${d.key}"]' class="joy-dev-tog" style="flex:0 0 auto;color:${d.off ? '#6a7784' : '#00ff88'};font-size:9px;` +
      `border:1px solid ${d.off ? '#2a3a4a' : '#1f5a3a'};border-radius:3px;padding:4px 10px;cursor:pointer;">${d.off ? '꺼짐' : '사용'}</div></div>`).join('') +
    (devs.length > 1 ? `<div style="color:#4a5563;font-size:9px;margin:2px 2px 8px;line-height:1.45;">장치가 여럿이면 새로 잡는 버튼 · 축은 <b>그 장치의 것</b>으로 적힙니다` +
      `(예: 사이클릭은 조이스틱, 컬렉티브는 스로틀, 요는 페달). 장치 하나일 때 잡아 둔 배정은 어느 장치에서든 듣습니다.</div>` : '')) : '';
  const rows = [devRows];
  let grp = '';
  JOY_ACTIONS.forEach(a => {
    if (a.grp !== grp) {
      grp = a.grp;
      rows.push(`<div style="color:#556;font-size:9px;letter-spacing:1px;margin:8px 0 4px;">${grp}</div>`);
    }
    const code = joyBindOf(a.id);
    const wait = (joyCapture === a.id);
    const val = wait ? '버튼을 누르십시오…' : (code ? joyCodeLabel(code) : '없음');
    const vc   = wait ? '#ffcc44' : (code ? '#00e5ff' : '#4a5563');
    rows.push(
      `<div style="display:flex;align-items:center;gap:6px;padding:7px 8px;margin-bottom:3px;` +
      `border:1px solid ${wait ? '#ffcc4488' : '#1e2630'};border-radius:5px;background:#0a1116;">` +
      `<div data-act="joyPick" data-arg='["${a.id}"]' style="flex:1;cursor:pointer;">` +
      `<div style="color:#cdd6df;font-size:11px;font-weight:bold;">${a.label}</div>` +
      `<div style="color:${vc};font-size:9px;margin-top:1px;">${val}</div></div>` +
      (code ? `<div data-act="joyUnbind" data-arg='["${a.id}"]' style="flex:0 0 auto;color:#ff8877;font-size:9px;` +
              `border:1px solid #5a2a2a;border-radius:3px;padding:3px 8px;cursor:pointer;">해제</div>` : '') +
      `</div>`);
  });
  // ── SIM 모드 조종간(아날로그 축) ──
  rows.push(`<div style="color:#556;font-size:9px;letter-spacing:1px;margin:10px 0 4px;">` +
    `SIM 모드 조종간 (아날로그 축)</div>`);
  JOY_AX_ROLES.forEach(r => {
    const wait = (joyAxCapture === r.id);
    const has = !!joyAxes[r.id];
    const val = wait ? '그 축을 끝까지 밀었다 놓으십시오…' : joyAxLabel(r.id);
    const vc  = wait ? '#ffcc44' : (has ? '#ffb74d' : '#4a5563');
    rows.push(
      `<div style="display:flex;align-items:center;gap:6px;padding:7px 8px;margin-bottom:3px;` +
      `border:1px solid ${wait ? '#ffcc4488' : '#1e2630'};border-radius:5px;background:#0a1116;">` +
      `<div data-act="joyAxPick" data-arg='["${r.id}"]' style="flex:1;cursor:pointer;">` +
      `<div style="color:#cdd6df;font-size:11px;font-weight:bold;">${r.label}</div>` +
      `<div style="color:${vc};font-size:9px;margin-top:1px;">${val}</div></div>` +
      (has && r.id === 'coll' ? `<div data-act="joyAxAbs" data-arg='["${r.id}"]' style="flex:0 0 auto;` +
             `color:${joyAxes[r.id].abs ? '#00e5ff' : '#6a7784'};font-size:9px;` +
             `border:1px solid ${joyAxes[r.id].abs ? '#2a5a7a' : '#2a3a4a'};border-radius:3px;` +
             `padding:3px 8px;cursor:pointer;" title="스로틀처럼 세워 두는 레버면 켜십시오">레버식</div>` : '') +
      (has ? `<div data-act="joyAxFlip" data-arg='["${r.id}"]' style="flex:0 0 auto;color:#ffb74d;font-size:9px;` +
             `border:1px solid #5a4420;border-radius:3px;padding:3px 8px;cursor:pointer;">반전</div>` +
             `<div data-act="joyAxUnbind" data-arg='["${r.id}"]' style="flex:0 0 auto;color:#ff8877;font-size:9px;` +
             `border:1px solid #5a2a2a;border-radius:3px;padding:3px 8px;cursor:pointer;">해제</div>` : '') +
      `</div>`);
    // 데드존 · 감도 곡선(가운데로 돌아오는 축만 — 레버식은 자리 그대로) · 곡선 그림에 지금 조종간 자리(점)
    if (has && !joyAxes[r.id].abs) {
      const ax = joyAxes[r.id], btn = (k, d, t) => `<span data-act="joyAxTuneAct" data-arg='["${r.id}","${k}",${d}]' class="joy-tune-b">${t}</span>`;
      rows.push(`<div class="joy-tune" data-joyt="${r.id}">` +
        `<svg viewBox="0 0 64 40" width="64" height="40"><path d="M2 20H62M32 2V38" stroke="#24313d" stroke-width="1"/>` +
        `<path d="${joyAxCurvePath(r.id)}" fill="none" stroke="#ffb74d" stroke-width="1.6"/><circle data-joyd="${r.id}" cx="32" cy="20" r="2.6" fill="#00e5ff"/></svg>` +
        `<div class="joy-tune-c"><div>데드존 ${btn('dz', -1, '−')}<b>${Math.round(joyAxDz(ax) * 100)}%</b>${btn('dz', 1, '+')}</div>` +
        `<div>곡선 ${btn('ex', -1, '−')}<b>${joyAxEx(ax).toFixed(1)}</b>${btn('ex', 1, '+')}</div></div>` +
        `<div class="joy-tune-n">곡선 0 = 곧게 · 1 = 가운데 둔하게(호버를 곱게 — 끝은 그대로 100%)` +
        `<span data-act="joyAxTuneResetAct" data-arg='["${r.id}"]' class="joy-tune-b">기본값</span></div></div>`);
    }
  });
  rows.push(`<div style="color:#4a5563;font-size:9px;margin:2px 2px 0;line-height:1.45;">` +
    `PFD 의 <b>SIM</b> 버튼을 켜면 이 축으로 직접 조종합니다. 켜는 동안 AFCS` +
    `(NAV·HDG·ALT·CRHT·GSPD)는 풀립니다.<br>` +
    `스로틀처럼 <b>세워 두는 레버</b>를 컬렉티브로 쓰면 <b>레버식</b>을 켜십시오 — 레버 자리가 ` +
    `그대로 토크(0…110%)가 됩니다. 가운데로 돌아오는 축이면 끄십시오(호버 토크 기준 ±45%).<br>` +
    `<b>4방향 햇</b>을 트림 ▲▼◀▶ 에 배정해 두면 SIM 모드에서 <b>사이클릭 비퍼 트림</b>이 됩니다 — ` +
    `좌우는 롤, 전후는 피치를 조금씩 옮겨 둡니다.</div>`);
  const foot = `<div data-act="joyCenterNow" style="text-align:right;margin:8px 0 4px;">` +
    `<span style="display:inline-block;color:#7fffb0;font-size:9px;border:1px solid #1f5a3a;border-radius:3px;` +
    `padding:3px 9px;cursor:pointer;" title="조종간·페달에서 손을 뗀 채 누르면 지금 자리가 가운데가 됩니다">조종간 중립 맞추기</span></div>` +
    `<div data-act="joyResetBinds" style="text-align:right;margin:8px 0 4px;">` +
    `<span style="display:inline-block;color:#ff8877;font-size:9px;border:1px solid #5a2a2a;border-radius:3px;` +
    `padding:3px 9px;cursor:pointer;">기본 배정으로 되돌리기</span></div>`;
  // 입력 진단 — 지금 들어오는 버튼/축 값을 그대로 보여 준다.
  // 배정이 안 되는 입력이 무엇으로 올라오는지 눈으로 확인할 수 있다.
  const mon = `<div style="color:#556;font-size:9px;letter-spacing:1px;margin:10px 0 4px;">입력 진단</div>` +
    `<div id="joy-mon" style="padding:8px 10px;border:1px solid #1e2630;border-radius:5px;background:#080d12;` +
    `font-family:monospace;font-size:10px;line-height:1.5;color:#8a97a5;">…</div>` +
    `<div style="color:#4a5563;font-size:9px;margin:4px 2px 0;line-height:1.4;">` +
    `버튼·축을 움직이면 값이 바뀝니다. <b>HAT</b> 로 표시된 축은 8방향 햇으로 풀어 씁니다.</div>`;
  container.innerHTML = back + head + hidRow + rows.join('') + mon + foot;
  footer.innerHTML = cduFooter("switchMode('CONTROLS')");
  // 화면에 있는 동안 진단을 갱신한다(배정이 잡히면 목록도 다시 그린다)
  _joyTick = setInterval(() => {
    if (currentMode !== 'JOYSTICK') { clearInterval(_joyTick); _joyTick = null; return; }
    const box = document.getElementById('joy-mon');
    if (!box) return;
    const m = joyMonitor();
    if (!m || m.none) {
      // 연결했는데도 안 보일 때 어디를 봐야 하는지까지 적는다
      const why = m ? m.why : 'API_NONE';
      const msg = {
        API_NONE: '이 브라우저는 Gamepad API 를 지원하지 않습니다. Chrome · Edge · Safari 최신판을 쓰십시오.',
        INSECURE: 'https 로 열어야 장치가 보입니다(주소를 확인하십시오).',
        BLUR: '창이 뒤에 있습니다. 이 창을 클릭해 앞으로 가져오십시오.',
        NO_INPUT: '브라우저는 <b>장치의 버튼을 한 번 누르기 전까지</b> 장치를 알려 주지 않습니다. ' +
                  '이 창을 클릭한 뒤 조이스틱 버튼을 눌러 보십시오.',
      }[why] || '';
      box.innerHTML = '<span style="color:#ff8877;">장치 없음</span><br>' +
        `<span style="color:#8a97a5;">${msg}</span>` +
        `<br><span style="color:#4a5563;">API ${m && m.api ? 'O' : 'X'} · https ${m && m.secure ? 'O' : 'X'} · ` +
        `창 포커스 ${m && m.focus ? 'O' : 'X'}</span>`;
    }
    else {
      const b = m.btns.length
        ? m.btns.map(x => `<span style="color:#00ff88;">B${x.i}</span>`).join(' ')
        : '<span style="color:#4a5563;">없음</span>';
      const a = m.axes.map(x => {
        const on = Math.abs(x.v) > 0.2;
        return `<span style="color:${x.hat ? '#ffcc44' : (on ? '#00e5ff' : '#4a5563')};">` +
               `A${x.i}${x.hat ? '(HAT)' : ''} ${x.v.toFixed(2)}</span>`;
      }).join('&nbsp; ');
      // 여러 대로 올라오는 장치가 있어 어느 것을 쓰고 있는지도 적는다
      // 장치가 여럿이면 장치마다 지금 들어오는 값을 따로 보인다
      const list = (m.pads || []).length > 1
        ? '<br>' + m.pads.map(q => {
            const qb = q.btns.length ? q.btns.map(x => `B${x.i}`).join(' ') : '—';
            const qa = q.axes.filter(x => Math.abs(x.v) > 0.2 || x.hat).map(x => `A${x.i}${x.hat ? '(HAT)' : ''} ${x.v.toFixed(2)}`).join(' ') || '—';
            return `<span style="color:${q.off ? '#3a4450' : (q.act ? '#00e5ff' : '#6a7784')};">#${q.index} ${q.id.slice(0, 22)}${q.off ? ' (꺼짐)' : ''}</span>` +
              `<br><span style="color:#4a5563;">&nbsp; 버튼 ${qb} · 축 ${qa}</span>`; }).join('<br>')
        : '';
      box.innerHTML = `눌린 버튼: ${b}<br>${a || '축 없음'}` +
        `<br><span style="color:#4a5563;">#${m.index} ${m.id.slice(0, 28)}` +
        (m.mapping ? ` · mapping: ${m.mapping}` : ' · mapping: (없음)') + `</span>` + list;
    }
    // 곡선 그림의 점 — 들어온 값(가로) · 나간 값(세로)
    document.querySelectorAll('[data-joyd]').forEach(c => {
      const r = c.dataset.joyd, x = joyAxIn(r), y = joyAxVal(r);
      c.setAttribute('cx', (32 + x * 30).toFixed(1)); c.setAttribute('cy', (20 - y * 18).toFixed(1));
    });
    const cap = !!(joyCapture || joyAxCapture);
    if (_joyCapWas && !cap) { clearInterval(_joyTick); _joyTick = null; cduRerender(); }
    _joyCapWas = cap;
  }, 120);
  _joyCapWas = !!(joyCapture || joyAxCapture);
}
// 설정 줄(33-train4.js SET_ROWS — ⚙ 설정과 같은 표) — CDU Settings('cdu') · 조종장치('ctl') 가 줄마다 적힌 묶음 제목 아래 그린다
//   tog — 밀어 켜는 단추 · go — 들어가기(›) · b — 고르는 칩 · note — 작은 안내 글
function setRowsCdu(at) {
  let sec = '';
  const box = (bd, x) => `display:flex;align-items:center;justify-content:space-between;padding:9px 10px;margin-bottom:5px;border:1px solid ${bd};border-radius:5px;background:#0a1116;${x || ''}`;
  return SET_ROWS.filter(r => r[at]).map(r => { try {
    const head = r[at] === sec ? '' : `<div style="color:#556;font-size:9px;letter-spacing:1px;margin:${sec ? 10 : 2}px 0 5px;">${sec = r[at]}</div>`;
    if (r.note) return head + `<div style="color:#4a5563;font-size:9px;margin:-1px 0 8px 2px;line-height:1.4;">${setRowVal(r, 't')}</div>`;
    const cur = r.get && r.get(), sub = setRowVal(r, 'sub');
    const lbl = c => `<div><div style="color:${c};font-size:12px;font-weight:bold;">${r.t}</div>${sub ? `<div style="color:#567;font-size:9px;margin-top:1px;">${sub}</div>` : ''}</div>`;
    if (r.tog) return head + `<div ${act('setRowDo', r.id, !cur)} style="${box(cur ? '#00e5ff66' : '#1e2630', 'cursor:pointer;')}">${lbl('#cdd6df')}` +
      `<div style="flex:0 0 auto;width:46px;height:22px;border-radius:11px;background:${cur ? '#00485a' : '#20262e'};border:1px solid ${cur ? '#00e5ff' : '#3a4653'};position:relative;">` +
      `<div style="position:absolute;top:1px;${cur ? 'right' : 'left'}:1px;width:18px;height:18px;border-radius:50%;background:${cur ? '#00e5ff' : '#6b7683'};"></div></div></div>`;
    if (r.go) return head + `<div ${act('setRowDo', r.id, 0)} style="${box('#2a3a4a', 'background:#0a1420;cursor:pointer;')}">${lbl('#8ac6ff')}<div style="color:#4a7aaa;font-size:14px;">›</div></div>`;
    return head + `<div style="${box('#1e2630')}">${lbl('#cdd6df')}<div style="display:flex;gap:4px;">` + setRowBtns(r).map(([v, l]) => { const on = cur === v;
      return `<div ${act('setRowDo', r.id, v)} style="cursor:pointer;padding:4px 10px;border-radius:4px;font-size:11px;font-weight:bold;border:1px solid ${on ? '#00e5ff' : '#3a4653'};` +
        `background:${on ? '#00303c' : '#161c23'};color:${on ? '#00e5ff' : '#8a97a5'};">${l}</div>`; }).join('') + '</div></div>';
  } catch (e) { _swallow(e); return ''; } }).join('');
}
// ── 조종장치(CDU 홈) — 조이스틱 · 게임패드 사용 · 버튼/축 배정 · 키보드 단축키(설정 줄) · FCP 패널 ──
function renderControlsScreen(container, footer, title) {
  title.innerText = '조종장치';
  container.innerHTML = setRowsCdu('ctl') +
    // 직접 만든 FCP 패널(아두이노 · USB 시리얼) — 13b-fcpser.js
    `<div style="color:#556;font-size:9px;letter-spacing:1px;margin:10px 0 5px;">FCP 패널 (직접 만든 하드웨어)</div>` +
    fcpSerRow() +
    `<div style="color:#4a5563;font-size:9px;margin:8px 2px 0;line-height:1.5;">조이스틱을 꽂은 뒤 아무 버튼이나 한 번 누르면 연결됩니다. ` +
    `게임패드로 잡히지 않는 장치는 '버튼 · 축 배정' 화면에서 직접 엽니다. 글쇠(키보드 · 키로 올라오는 버튼)는 '단축키 바꾸기'에서 배정합니다. ` +
    `FCP 패널 코드는 '패널 코드 올리기'로 바로 올립니다. 아두이노 IDE 로 올릴 때는 먼저 <b>해제</b>를 누르십시오(포트는 한 프로그램만 씁니다).</div>`;
  footer.innerHTML = cduFooter("switchMode('HOME')");
}

// ── CCTV 선택 화면 (BADA / Park → 외부 사이트) ──
function renderCctvScreen(container, footer, title) {
    title.innerText = 'CCTV';
    const item = (label, url, desc) => `<a href="${url}" target="_blank" style="text-decoration:none;display:block;">` +
        `<div style="display:flex;align-items:center;justify-content:space-between;padding:14px 12px;margin-bottom:9px;border:1px solid #1e3a4a;border-radius:6px;background:#0a1620;">` +
        `<div><div style="color:#00cfff;font-size:14px;font-weight:bold;">${label}</div>` +
        `<div style="color:#567;font-size:10px;margin-top:2px;">${desc}</div></div>` +
        `<div style="color:#0090b0;font-size:16px;">↗</div></div></a>`;
    container.innerHTML = `<div style="padding:10px 6px;">` +
        `<div style="color:#556;font-size:10px;letter-spacing:1px;margin-bottom:8px;">CCTV를 선택하세요 (외부 사이트)</div>` +
        item('BADA CCTV', 'https://www.badatime.com/cctv', '연안·해상 CCTV') +
        item('Park CCTV', 'https://m.knps.or.kr/main/menuctrl.do?menuNo=10', '국립공원 CCTV') +
        item('독도/울릉도', 'https://www.ulleung.go.kr/live/index.do', '울릉군 실시간 CCTV') +
        item('한라산', 'https://www.jeju.go.kr/tool/halla/cctv.html', '한라산 실시간 CCTV') +
        `</div>`;
    footer.innerHTML = cduFooter("switchMode('WEATHER')");
}
