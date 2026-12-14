// ─────────────────────────────────────────────────────────────
// 09i-cdu-afld.js — CDU 비행장 정보 화면(Airport INFO 목록 · 상세 · 주파수 → COM/NAV 넣기 · ALL 접근 코드)
//   09b-cdu-screens.js 의 닫힌 함수(클로저)에서 꺼내 전역으로 둔다(26 — 09b 를 120KB 아래로 넉넉히).
//   09b 가 밖으로 내놓은 것만 함수 안에서 쓴다: switchMode · cduFreqs(무전기 주파수 — 그 자리에서 고친다).
//   09b 보다 먼저 읽힌다(index.html) — 09b 가 화면 그리기 · data-act 등록(cduRegister)에서 이 이름들을 그대로 부른다.
//   지도 공항 팝업(10-tools.js)은 openAirfield · _afldIcao · _afldUnlocked 를 그대로 쓴다.
// ─────────────────────────────────────────────────────────────
// ── 비행장 정보 화면 ──
let _afldIdx = null;
let _afldUnlocked = false;   // 군공항 포함 전체 공개 여부(보안)
// 2자리 표준 코드는 ICAO(RK__)로 표기, 그 외(G515 등)는 원본 유지
// icao 필드가 있으면 그것을 쓰고, 없으면 2자리 코드에서 'RK'+code로 파생한다.
// (군 비행장 일부는 파생 규칙이 실제 ICAO와 다를 수 있어 데이터로 덮어쓸 수 있게 둔다)
function _afldIcao(a) { return a.icao || ((a.code && a.code.length === 2) ? 'RK' + a.code : a.code); }
let _afldMsg = '';   // 튜닝 결과 안내(상세 화면 상단)
function openAirfield(i) { _afldIdx = i; _afldMsg = ''; _afldPending = null; switchMode('AIRFIELD_DETAIL'); }
let _afldPending = null;   // 튜닝 대상 선택 대기: { freq, type:'COM'|'NAV' }
// 주파수 문자열에서 VHF(COM)·NAV(VOR/LLZ) 주파수를 탭 가능한 링크로 변환(UHF/기타는 평문)
function _afldFreqHtml(str) {
    if (!str) return '-';
    return String(str).replace(/\d{2,3}\.\d{1,3}/g, (m) => {
        const f = parseFloat(m);
        if (f >= 108 && f < 118)  return `<span data-act="afldPick" data-arg='["${m}","NAV"]' style="color:#9fd0ff;text-decoration:underline;cursor:pointer;">${m}</span>`;
        if (f >= 118 && f < 137)  return `<span data-act="afldPick" data-arg='["${m}","COM"]' style="color:#8fe6c8;text-decoration:underline;cursor:pointer;">${m}</span>`;
        return m;   // UHF(225~400)·기타(HF/CH)는 평문
    });
}
// 주파수 탭 → 어느 라디오에 넣을지 선택 대기
function afldPick(freq, type) { _afldPending = { freq, type }; _afldMsg = ''; switchMode('AIRFIELD_DETAIL'); }
function afldCancelPick() { _afldPending = null; switchMode('AIRFIELD_DETAIL'); }
// VHF/ATIS → Load Frequency(FLM 7.15 그림 — Active · Standby · Add to Favorites) — slot: 'act' | 'stb'(기본)
function afldPutCom(freq, id, slot) {   // id: 'com1' | 'com2'
    const f = cduFreqs()[id], v = (+freq).toFixed(3);
    if (slot === 'act') { f.act = v; cduComRecentAdd(v); } else f.stb = v;
    _afldMsg = `${id.toUpperCase()} ${slot === 'act' ? 'ACTIVE' : 'STBY'} ← ${freq}`;
    cduNotify(_afldMsg);
    _afldPending = null;
    switchMode('AIRFIELD_DETAIL');
}
function afldFav(freq) {
    const a = (typeof AIRFIELD_INFO !== 'undefined' ? AIRFIELD_INFO : [])[_afldIdx];
    const ok = cduComFavAdd(freq, a ? `${_afldIcao(a)} ${a.name}` : '');
    _afldMsg = ok ? `★ ${freq} 즐겨찾기` : '';
    _afldPending = null;
    switchMode('AIRFIELD_DETAIL');
}
// NAV/LLZ → 선택한 NAV + VOR 매칭 + PFD 연동
function afldPutNav(freq, id) {    // id: 'nav1' | 'nav2'
    cduFreqs()[id].act = freq;
    // VOR 뿐 아니라 로컬라이저까지 찾는다(_resolveVor) — 종전에는 ILS 주파수를
    // 넣으면 명칭 칸이 빈 채로 남았다.
    const m = _resolveVor(freq, null);
    cduFreqs()[id].id = m ? m.id : '';
    try { setNavRadio(id === 'nav1' ? 'NAV1' : 'NAV2', freq, m ? m.id : null); } catch(e) { _swallow(e); }
    _afldMsg = `${id.toUpperCase()} ← ${freq}${m ? ' (' + m.id + ')' : ''}`;
    _afldPending = null;
    switchMode('AIRFIELD_DETAIL');
}
// 상단 ALL 버튼 — 코드 입력 시 전체(군공항 포함) 공개, 실패 시 AIP 공개 공항만
async function afldToggleAll() {
    if (_afldUnlocked) { _afldUnlocked = false; switchMode('AIRFIELD'); return; }
    const p = await uiPrompt('전체 비행장 보기\n접근 코드를 입력하세요:', '', { password: true });
    // 코드는 평문으로 두지 않는다 — SHA-256 해시로만 견준다(00-gate.js vfrSha256)
    const AFLD_ALL_HASH = 'fe5f103afb59882d3b0f38d61152a835729626559128e397cff9d09bfc25d92e';
    if (p !== null && typeof window.vfrSha256 === 'function' && window.vfrSha256(p) === AFLD_ALL_HASH) { _afldUnlocked = true; }
    else { _afldUnlocked = false; if (p !== null) uiAlert('코드가 올바르지 않습니다.\nAIP 공개 공항만 표시됩니다.'); }
    switchMode('AIRFIELD');
}
function renderAirfieldScreen(container, footer, title) {
    title.innerText = '비행장 정보';
    const list = (typeof AIRFIELD_INFO !== 'undefined' ? AIRFIELD_INFO : []);
    // 원래 인덱스를 유지한 채 이름 가나다순 정렬
    const rows = list
      .map((a, i) => ({ a, i }))
      .filter(o => _afldUnlocked || o.a.pub)      // 잠금 시 군공항 숨김
      .sort((x, y) => x.a.name.localeCompare(y.a.name, 'ko'))
      .map(({ a, i }) => {
        const mil = a.pub ? '' : ` <span style="color:#ff8a65;font-size:9px;">군</span>`;
        return `
        <div data-act="openAirfield" data-arg='[${i}]' style="display:grid;grid-template-columns:1fr 52px 64px;align-items:center;gap:6px;
            padding:9px 10px;margin-bottom:5px;border:1px solid #234;border-radius:6px;cursor:pointer;">
          <span style="color:#fff;font-weight:bold;font-size:13px;">${a.name}${a.code ? ` <span style="color:#7fe0c0;font-size:10px;">(${_afldIcao(a)})</span>` : ''}${mil}</span>
          <span style="color:#00e5ff;font-size:11px;text-align:right;">${a.elev != null ? uAlt(a.elev) : '-'}</span>
          <span style="color:#9fb4c8;font-size:10px;text-align:right;">${(a.rwy || '').split(' ')[0]}</span>
        </div>`;
    }).join('');
    const allBtn = `<div data-act="afldToggleAll" style="cursor:pointer;padding:6px 14px;border-radius:6px;font-weight:bold;font-size:12px;
        border:1px solid ${_afldUnlocked ? '#ff8a65' : '#4a90d9'};color:${_afldUnlocked ? '#ff8a65' : '#7ab8f5'};">${_afldUnlocked ? 'ALL ✓' : 'ALL'}</div>`;
    container.innerHTML = `<div style="padding:8px 6px;overflow-y:auto;height:100%;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;gap:8px;">
          <div style="color:#9fb4c8;font-size:10px;">국내 비행장 주파수 · VOR · ILS · RWY · 표고 (2022.1)${_afldUnlocked ? '' : ' · <span style="color:#ffab91;">AIP 공개 공항만</span>'}</div>
          ${allBtn}
        </div>
        ${rows}</div>`;
    footer.innerHTML = cduFooter("switchMode('HOME')");              // Airport INFO 는 홈 맨 아랫줄에서 연다
}
function renderAirfieldDetailScreen(container, footer, title) {
    const list = (typeof AIRFIELD_INFO !== 'undefined' ? AIRFIELD_INFO : []);
    const a = list[_afldIdx];
    if (!a || (!_afldUnlocked && !a.pub)) { switchMode('AIRFIELD'); return; }
    title.innerText = a.name + (a.code ? ` (${_afldIcao(a)})` : '');
    // 하위 탭(Info · Weather · Charts · Proc · NOTAMs — 09m-cdu-fpl.js) — Info 가 아니면 그쪽이 그린다
    const tabs = appHookPipe('afldTabs', '', a);
    if (appHookPipe('afldTab', false, a, container, footer, tabs)) return;
    const row = (lbl, val, color) => `<div style="display:grid;grid-template-columns:74px 1fr;gap:8px;padding:7px 4px;border-bottom:1px solid #1a2a38;">
        <span style="color:#7a90a4;font-size:11px;font-weight:bold;">${lbl}</span>
        <span style="color:${color || '#e6eef6'};font-size:12px;line-height:1.45;word-break:break-all;">${val || '-'}</span></div>`;
    // 주파수 필드는 탭 튜닝 링크로 변환
    const frow = (lbl, val, color) => row(lbl, _afldFreqHtml(val), color);
    // 라디오 선택 대기 배너(COM1/COM2 또는 NAV1/NAV2)
    let msg;
    if (_afldPending) {
        const f = _afldPending.freq, isCom = _afldPending.type === 'COM';
        const btn = (id, label, col, slot) => `<span ${isCom ? act('afldPutCom', f, id, slot) : act('afldPutNav', f, id)} style="cursor:pointer;padding:6px 10px;border-radius:5px;font-weight:bold;font-size:11px;border:1px solid ${col};color:${col};white-space:nowrap;">${label}</span>`;
        const cancel = `<span data-act="afldCancelPick" style="cursor:pointer;padding:6px 10px;border-radius:5px;font-size:11px;border:1px solid #555;color:#aaa;">취소</span>`;
        msg = isCom
            ? `<div class="afld-load" style="background:#0a1626;border:1px solid #2a4a7a;border-radius:6px;padding:8px;margin-bottom:8px;">
            <div style="color:#cfe0f0;font-size:11px;margin-bottom:7px;"><b>Load Frequency</b> — <b style="color:#8fe6c8;">${f}</b></div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                ${btn('com1', 'COM1 Active', '#4ade80', 'act')}${btn('com1', 'COM1 Standby', '#8fe6c8', 'stb')}
                ${btn('com2', 'COM2 Active', '#4ade80', 'act')}${btn('com2', 'COM2 Standby', '#8fe6c8', 'stb')}
                <span ${act('afldFav', f)} style="cursor:pointer;padding:6px 10px;border-radius:5px;font-size:11px;font-weight:bold;border:1px solid #facc15;color:#facc15;text-align:center;">☆ Add to Favorites</span>${cancel}
            </div></div>`
            : `<div style="background:#0a1626;border:1px solid #2a4a7a;border-radius:6px;padding:8px;margin-bottom:8px;">
            <div style="color:#cfe0f0;font-size:11px;margin-bottom:7px;"><b style="color:#9fd0ff;">${f}</b> — 어느 라디오에 넣을까요?</div>
            <div style="display:flex;gap:8px;align-items:center;">${btn('nav1','NAV1','#9fd0ff')}${btn('nav2','NAV2','#9fd0ff')}${cancel}</div></div>`;
    } else if (_afldMsg) {
        msg = `<div style="background:#062a1c;border:1px solid #0a6;border-radius:5px;color:#4ade80;font-size:11px;font-weight:bold;padding:6px 8px;margin-bottom:8px;">✓ ${_afldMsg}${/^★/.test(_afldMsg) ? '' : ' 튜닝됨'}</div>`;
    } else {
        msg = `<div style="color:#7a90a4;font-size:10px;margin-bottom:8px;">초록(COM) 주파수를 누르면 Load Frequency(Active · Standby · Add to Favorites) · 파란(NAV)은 NAV1/2 를 고릅니다 (UHF 제외).</div>`;
    }
    container.innerHTML = `${tabs}<div style="padding:8px 8px;overflow-y:auto;height:100%;">
        ${msg}
        ${row('표고', a.elev != null ? uAlt(a.elev) : '-', '#00e5ff')}
        ${row('RWY', a.rwy)}
        ${frow('TWR', a.twr, '#8fe6c8')}
        ${frow('APP', a.app)}
        ${frow('GND', a.gnd)}
        ${frow('VOR/ATIS', a.vor, '#ffd54f')}
        ${frow('ILS(LLZ)', a.ils, '#9fd0ff')}
        ${a.note ? row('비고', a.note, '#c8b0ff') : ''}
    </div>`;
    footer.innerHTML = cduFooter("switchMode('AIRFIELD')");
}
