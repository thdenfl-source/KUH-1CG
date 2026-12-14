'use strict';
// ─────────────────────────────────────────────────────────────
// 09j-cdu-gtc.js — CDU(GTC) 실기 메뉴 1 — 사용자 자료 'KUH-1CG 통제시현장치(CDU) 전체 메뉴 및 계층 트리'(FLM 7.15 · SDS 31-42)
//   ① 실기 홈 15(흰수리 기본) — Map · Traffic · Connext Weather · Terrain Proximity / Direct To · Flight Plan · PROC · Charts /
//      Aircraft Systems · Checklist · Services · Utilities / PERF · Waypoint Info · Nearest + 16째 칸 '앱 도구'(실기에 없는 이 앱의 단추 —
//      Weather · NOTAM · Track & Point · VNAV · Airport INFO · 조종장치 · SkyVector · Tide · ER · Wildfire · 블로그 · UBIKAIS)
//      홈 아래 '⇄ 확장 홈' 으로 종전 배열(앱 단추가 홈에 다 나오는 것)로 바꾼다 — localStorage cduHomeLayout('real' · 'ext') · KA-32 등은 확장 홈이 기본
//   ② 버튼 막대 INIT — 초기화(Initialization: Crew Profile · Database Status · Accept)를 기장 · 부기장 둘 다 받아들일 때까지 보인다(켤 때마다)
//   ③ Services — Telephone(Cockpit/Cabin · 번호 · Dial · Find · End Call) · Contacts(만들기 · 즐겨찾기 · 정렬 · 지우기 · 걸기/문자) ·
//      SMS Text(Inbox · Drafts · Outbox · Draft New) — Iridium SATCOM 은 이 앱에서 흉내만 낸다(실제로 걸거나 보내지 않는다)
//   ④ 버튼 막대 TEL — 전화가 오거나 통화 중이면 보이고, 누르면 Notifications > Telephone(Answer · Ignore · End Call)
//   ⑤ 알림 창 탭(09b) — Telephone · SMS Inbox · MPMDS(Flight Plan Edits Received → Accept) 몸통 · Connext 는 09k
//   09b 보다 뒤에 읽힌다 — 화면은 cduScreenAdd 로 더하고 단추는 cduRegister 로 잇는다. Direct To · Nearest · Connext · Terrain 은 09k-cdu-gtc2.js
// ─────────────────────────────────────────────────────────────

// ── ① 실기 홈 ──
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const GT_ICON = {
    connext: '<svg viewBox="0 0 100 100"><path d="M26 60 Q12 60 12 48 Q12 36 26 36 Q30 20 48 20 Q64 20 68 34 Q86 32 88 48 Q88 60 74 60 Z" fill="#e8edf2" stroke="#7d8894" stroke-width="2"/><polygon points="52,52 40,76 50,76 44,94 66,66 55,66 62,52" fill="#ffd400" stroke="#8a6d00" stroke-width="1.5"/><rect x="16" y="66" width="9" height="6" fill="#2fd23a"/><rect x="27" y="66" width="9" height="6" fill="#ffd400"/><rect x="70" y="66" width="9" height="6" fill="#e83a3a"/></svg>',
    terrain: '<svg viewBox="0 0 100 100"><rect x="8" y="12" width="84" height="76" rx="4" fill="#061a33"/><polygon points="8,88 30,48 44,64 62,28 92,88" fill="#2a8a3c"/><polygon points="51,50 62,28 73,50" fill="#e8c82a"/><polygon points="57,40 62,28 67,40" fill="#e83a3a"/><polygon points="50,84 56,72 62,84" fill="#fff"/></svg>',
    dto: '<svg viewBox="0 0 100 100"><text x="32" y="66" font-family="Arial" font-weight="bold" font-size="42" fill="#e020d0" text-anchor="middle">D</text><line x1="50" y1="51" x2="84" y2="51" stroke="#e020d0" stroke-width="7"/><polyline points="72,39 86,51 72,63" fill="none" stroke="#e020d0" stroke-width="7" stroke-linejoin="round"/></svg>',
    services: '<svg viewBox="0 0 100 100"><path d="M22 22 L36 22 L42 38 L34 44 Q40 58 54 64 L60 56 L76 62 L76 76 Q76 84 66 84 Q28 80 16 36 Q16 22 22 22 Z" fill="#2fd23a" stroke="#1d6f29" stroke-width="2"/><rect x="52" y="12" width="36" height="25" rx="3" fill="#e8edf2" stroke="#7d8894" stroke-width="2"/><polyline points="53,14 70,27 87,14" fill="none" stroke="#7d8894" stroke-width="2"/></svg>',
    nearest: '<svg viewBox="0 0 100 100"><circle cx="50" cy="42" r="30" fill="none" stroke="#2ab4f0" stroke-width="3" stroke-dasharray="6 5"/><circle cx="50" cy="42" r="16" fill="none" stroke="#2ab4f0" stroke-width="3"/><circle cx="50" cy="42" r="7" fill="#c0158f"/><text x="50" y="94" font-family="Arial" font-size="17" font-weight="bold" fill="#fff" text-anchor="middle">NRST</text></svg>',
    tools: '<svg viewBox="0 0 100 100"><rect x="12" y="12" width="32" height="32" rx="6" fill="#00cfff"/><rect x="56" y="12" width="32" height="32" rx="6" fill="#ffca28"/><rect x="12" y="56" width="32" height="32" rx="6" fill="#2fd23a"/><rect x="56" y="56" width="32" height="32" rx="6" fill="#e020d0"/></svg>',
    ubi: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="12" fill="#00cfff"/><g fill="none" stroke="#00cfff" stroke-width="5"><path d="M30 30 A28 28 0 0 0 30 70"/><path d="M70 30 A28 28 0 0 1 70 70"/><path d="M18 18 A45 45 0 0 0 18 82"/><path d="M82 18 A45 45 0 0 1 82 82"/></g></svg>',
  };
  function _gtHb(id) { return CDU_HOME_BUTTONS.find(b => b.id === id) || { id, text: id, icon: '' }; }
  // 실기 사진의 자리(4칸 × 4줄) — 마지막 칸은 이 앱의 단추 묶음
  function _gtHomeBtns() {
    return [
      { ..._gtHb('map'), text: 'Map', act: 'gtMapSelOpen' },   // Map / Map Selection(09l-cdu-map.js)
      { id: 'gt_traffic', text: 'Traffic', icon: tcasBtn.icon, act: 'gtTrafficOpen' },
      { id: 'gt_connext', text: 'Connext<br>Weather', icon: GT_ICON.connext, act: 'gtConnextOpen' },
      { id: 'gt_terrain', text: 'Terrain<br>Proximity', icon: GT_ICON.terrain, act: 'gtTerrainOpen' },
      { id: 'gt_dto', text: 'Direct To', icon: GT_ICON.dto, act: 'gtDtoOpen' },
      _gtHb('fpl'), _gtHb('proc'), _gtHb('charts'),
      acSysGroupBtn,
      { ..._gtHb('check'), id: 'gt_check', act: 'clOpen', arg: ['HOME'] },
      { id: 'gt_services', text: 'Services', icon: GT_ICON.services, act: 'switchMode', arg: ['GT_SERVICES'] },
      _gtHb('util'), _gtHb('perf'), wptInfoBtn,
      { id: 'gt_nearest', text: 'Nearest', icon: GT_ICON.nearest, act: 'gtNearestOpen' },
      { id: 'gt_tools', text: '앱 도구', icon: GT_ICON.tools, act: 'switchMode', arg: ['GT_TOOLS'] },
    ];
  }
  // 앱 도구 — 실기 홈에 없는 이 앱의 단추(확장 홈에서는 홈에 그대로 있다)
  const GT_TOOL_IDS = ['wxgrp', 'notam', 'sys', 'vnav', 'afld', 'ctrl', 'skyvector', 'tide', 'eravail', 'wildfire', 'serv'];
  function gtHomeLayout() {
    const v = lsGet('cduHomeLayout', '');
    return v === 'real' || v === 'ext' ? v : (acExact('aw189') ? 'real' : 'ext');
  }
  function gtHomeLay(v) { lsSet('cduHomeLayout', v === 'ext' ? 'ext' : 'real'); switchMode('HOME'); }
  function _gtGrid(list, cls) { return homeGridHtml(list).replace('class="home-grid"', `class="home-grid ${cls}"`); }
  appHook('cduHome', (done, container, footer) => {
    if (done || gtHomeLayout() !== 'real') return done;
    container.innerHTML = _gtGrid(_gtHomeBtns(), 'gtc-home');
    footer.innerHTML = cduFooter('', `<div class="nav-btn" data-act="gtHomeLay" data-arg='["ext"]' title="앱 단추를 모두 홈에(종전 배열)"><span>⇄</span>확장 홈</div>`);
    return true;
  });
  appHook('cduHomeFoot', v => v + `<div class="nav-btn" data-act="gtHomeLay" data-arg='["real"]' title="실기 CDU 홈 15(+ 앱 도구)"><span>⇄</span>실기 홈</div>`);
  function _gtToolsScreen(container, footer, title) {
    title.innerText = '앱 도구';
    const all = [wxGroupBtn, ctrlBtn].concat(CDU_HOME_BUTTONS);
    const list = GT_TOOL_IDS.map(id => all.find(b => b.id === id)).filter(Boolean).map(b => b.id === 'serv' ? { ...b, text: '블로그' } : b);
    list.push({ id: 'gt_ubi', text: 'UBIKAIS', icon: GT_ICON.ubi, act: 'openUbikais' });
    container.innerHTML = _gtGrid(list, 'gtc-home');
    footer.innerHTML = cduFooter("switchMode('HOME')");
  }
  function gtTrafficOpen() { try { sysPageSet('tcas'); } catch (e) { _swallow(e); } switchMode('TCAS'); }   // MFD 에 교통 · CDU 는 Traffic Settings

  // ── 공용 — 칸 · 단추 · 글쇠판 ──
  const gtB = (label, a, cls = '') => `<div class="gt-b ${cls}" ${a}>${label}</div>`;
  const gtNowZ = () => appHookPipe('gtNow', '') || new Date().toISOString().slice(11, 16) + 'Z';   // 시간 형식 — 09n Avionics Settings(UTC · Local)
  const _gtRe = (...modes) => { if (!modes.includes(currentMode)) return false; cduRerender(); return true; };
  // 입력 칸 하나 — 누르면 그 칸에 글쇠판이 붙는다
  const _gtForm = { dial: '', cName: '', cNum: '', cFav: false, cIdx: -1, sTo: '', sNum: '', sMsg: '', sIdx: -1 };
  const GT_MAX = { dial: 20, cName: 20, cNum: 20, sNum: 20, sMsg: 160 };
  let _gtFld = 'dial';
  function _gtFldHtml(k, label, ph = '') {
    const v = String(_gtForm[k] || '');
    return `<div class="gt-fld${_gtFld === k ? ' on' : ''}" ${act('gtFld', k)}><span>${label}</span><b>${v ? escHtml(v) : `<i style="color:#567;font-style:normal;font-weight:normal;font-size:10px">${ph}</i>`}${_gtFld === k ? '<span class="fp-disp-cursor">|</span>' : ''}</b></div>`;
  }
  function gtFld(k) { _gtFld = k; cduRerender(); }
  // 숫자만(전화번호) · 글자(이름 · 문자)
  //   gtKbHtml(num, 글쇠 단추 이름) — 09k(Direct To · 숫자 칸)도 같은 판을 쓴다
  function gtKbHtml(num, an = 'gtKey') {
    const keys = num ? ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '+', '*', '#']
      : [...'1234567890QWERTYUIOPASDFGHJKL', '-', ...'ZXCVBNM', '.', ',', '?'];
    return `<div class="gt-kb">${keys.map(k => `<div ${act(an, k)}>${k}</div>`).join('')}` +
      (num ? '' : `<div class="w4" ${act(an, ' ')}>SPACE</div>`) + `<div class="w2" ${act(an, '⌫')}>⌫</div><div class="w2" ${act(an, 'CLR')}>CLR</div></div>`;
  }
  const _gtKbHtml = num => gtKbHtml(num);
  function gtKey(k) {
    const f = _gtFld, v = String(_gtForm[f] || '');
    if (k === '⌫') _gtForm[f] = v.slice(0, -1);
    else if (k === 'CLR') _gtForm[f] = '';
    else if (v.length < (GT_MAX[f] || 20)) _gtForm[f] = v + k;
    cduRerender();
  }

  // ── ② INIT(초기화) — 켤 때마다 기장 · 부기장이 모두 Accept 하면 버튼 막대에서 사라진다(흰수리만) ──
  const _gtInit = { PLT: false, CPLT: false };
  function gtInitNeed() { return acExact('aw189') && !(_gtInit.PLT && _gtInit.CPLT); }
  function gtInitAccept(seat) {
    if (seat !== 'PLT' && seat !== 'CPLT') return;
    _gtInit[seat] = true;
    if (!gtInitNeed()) { cduNotify('INITIALIZATION ACCEPTED — PLT · CPLT'); switchMode('HOME'); return; }
    cduRerender();
  }
  function _gtInitScreen(container, footer, title) {
    title.innerText = 'Initialization';
    const ac = airacAt(), d = t => new Date(t).toISOString().slice(0, 10), seat = mfdSys.seat;
    const rows = AIP_META.map(m => `<tr><td>${escHtml(m.name.split('(')[0].trim())}</td><td>${escHtml(m.amdt || '—')}${m.checked ? ' · ' + m.checked : ''}</td></tr>`).join('');
    const acc = s => _gtInit[s] ? gtB(`✔ ${s} Accepted`, '', 'go dim') : gtB(`Accept — ${s}${s === seat ? ' (이 자리)' : ''}`, act('gtInitAccept', s), s === seat ? 'on' : '');
    container.innerHTML = `<div class="gt-pg">` +
      `<div class="gt-fld"><span>Crew Profile</span><b>${escHtml(appHookPipe('gtCrewName', 'Default'))}</b></div>` +
      `<div class="gt-fld"><span>Time / Date</span><b>${gtNowZ()} · ${new Date().toISOString().slice(0, 10)}</b></div>` +
      `<div class="gt-h">DATABASE STATUS — AIRAC ${ac.id} · 유효 ${d(ac.eff)} ~ ${d(ac.next)}</div>` +
      `<table class="gt-tbl">${rows}</table>` +
      `<div class="gt-h">ACCEPT INITIALIZATION — 기장(CDU2) · 부기장(CDU1)</div><div class="gt-btns">${acc('PLT')}${acc('CPLT')}</div>` +
      `<div class="gt-note">두 사람이 모두 받아들이면 버튼 막대의 INIT 가 사라집니다. 자료의 개정판 · 확인일은 ⚙ 설정 → 항공 자료와 같습니다(모르면 —).</div></div>`;
    footer.innerHTML = cduFooter("switchMode('HOME')");
  }

  // ── ③ ④ Services · TEL — Iridium SATCOM 전화 · 연락처 · 문자(흉내) ──
  const _gtTel = { st: 'IDLE', who: '', num: '', t0: 0, hs: 'Cockpit', tm: 0, inc: false };
  const _gtCalls = [];   // { at, who, dir: 'OUT' | 'IN' | 'MISSED', dur }
  let _gtContacts = lsJson('gtcContacts', []); if (!Array.isArray(_gtContacts)) _gtContacts = [];
  let _gtSms = lsJson('gtcSms', null); if (!_gtSms || !Array.isArray(_gtSms.inbox)) _gtSms = { inbox: [], drafts: [], outbox: [] };
  let _gtCSort = 'NAME', _gtPick = null, _gtSmsTab = 'Inbox', _gtSmsView = -1;
  const _gtSave = () => { lsSetJson('gtcContacts', _gtContacts); lsSetJson('gtcSms', _gtSms); };
  const _gtName = num => { const c = _gtContacts.find(x => x.num === num); return c ? c.n : num; };
  const _gtDur = () => { const s = Math.max(0, Math.round((Date.now() - _gtTel.t0) / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  function _gtTelSet(st) { _gtTel.st = st; clearTimeout(_gtTel.tm); cduRerender(); }
  function gtTelDial(num) {
    num = String(num || _gtForm.dial || '').trim();
    if (!num) { uiToast('번호를 넣거나 Find 로 연락처를 고르세요', 'warn', 2000); return; }
    if (_gtTel.st !== 'IDLE') { uiToast('통화 중입니다 — End Call 뒤에', 'warn', 2000); return; }
    Object.assign(_gtTel, { who: _gtName(num), num, t0: 0, inc: false });
    _gtTelSet('DIAL');
    _gtTel.tm = setTimeout(() => { if (_gtTel.st !== 'DIAL') return; _gtTel.t0 = Date.now(); _gtTelSet('ACTIVE'); cduNotify(`SATCOM — ${_gtTel.who} 연결(${_gtTel.hs})`); }, 2500);
  }
  function gtTelEnd() {
    if (_gtTel.st === 'IDLE') return;
    if (_gtTel.st === 'ACTIVE') _gtCalls.unshift({ at: gtNowZ(), who: _gtTel.who, dir: _gtTel.inc ? 'IN' : 'OUT', dur: _gtDur() });
    else if (_gtTel.st === 'DIAL') _gtCalls.unshift({ at: gtNowZ(), who: _gtTel.who, dir: 'OUT', dur: '—' });
    _gtCalls.length = Math.min(_gtCalls.length, 20); _gtTel.inc = false;
    _gtTelSet('IDLE');
  }
  // 착신 — 교관 · 검사가 부른다(30초 안 받으면 부재중)
  function gtTelRing(who = 'OPS CENTER', num = '+881600000000') {
    if (_gtTel.st !== 'IDLE') return false;
    Object.assign(_gtTel, { who: who || _gtName(num), num, inc: true });
    _gtTelSet('RING');
    cduNotify(`SATCOM 착신 — ${_gtTel.who}`);
    _gtTel.tm = setTimeout(() => { if (_gtTel.st === 'RING') gtTelIgnore(); }, 30000);
    return true;
  }
  function gtTelAnswer() { if (_gtTel.st !== 'RING') return; _gtTel.t0 = Date.now(); _gtTelSet('ACTIVE'); }
  function gtTelIgnore() {
    if (_gtTel.st !== 'RING') return;
    _gtCalls.unshift({ at: gtNowZ(), who: _gtTel.who, dir: 'MISSED', dur: '—' }); _gtCalls.length = Math.min(_gtCalls.length, 20);
    _gtTel.inc = false; _gtTelSet('IDLE');
  }
  function gtTelHs() { _gtTel.hs = _gtTel.hs === 'Cockpit' ? 'Cabin' : 'Cockpit'; cduRerender(); }
  function gtTelBtn() { cduMsgOpen('Telephone'); }
  appHook('cduFooter', v => v + (gtInitNeed() ? `<div class="nav-btn cdu-init" data-act="switchMode" data-arg='["GT_INIT"]' title="Initialization — 기장 · 부기장 Accept"><span>☑</span>INIT</div>` : '') +
    (_gtTel.st !== 'IDLE' ? `<div class="nav-btn cdu-tel${_gtTel.st === 'RING' ? ' ring' : ''}" data-act="gtTelBtn" title="Notifications > Telephone"><span>☎</span>TEL</div>` : ''));
  // 통화 상태 한 칸(Telephone 화면 · 알림 창 같이 쓴다)
  function _gtTelStat() {
    const t = _gtTel;
    if (t.st === 'RING') return `<div class="gt-stat ring">☎ 착신 — ${escHtml(t.who)}<br><span style="font-size:10px;color:#9fb4c8">${escHtml(t.num)}</span></div>` +
      `<div class="gt-btns">${gtB('Answer', act('gtTelAnswer'), 'go')}${gtB('Ignore', act('gtTelIgnore'), 'warn')}</div>`;
    if (t.st === 'DIAL') return `<div class="gt-stat">발신 중 — ${escHtml(t.who)} …</div><div class="gt-btns">${gtB('End Call', act('gtTelEnd'), 'warn')}</div>`;
    if (t.st === 'ACTIVE') return `<div class="gt-stat act">통화 중 — ${escHtml(t.who)} · ${_gtDur()} · ${t.hs}</div><div class="gt-btns">${gtB('End Call', act('gtTelEnd'), 'warn')}</div>`;
    return `<div class="gt-stat" style="color:#9fb4c8">Idle — Iridium SATCOM</div>`;
  }
  const _gtCallRows = () => _gtCalls.map(c => `<div class="gt-row"><div><b style="color:${c.dir === 'MISSED' ? '#ff8a80' : '#2fe0e0'}">${escHtml(c.who)}</b><br><span>${c.dir === 'IN' ? '받음' : c.dir === 'OUT' ? '걸음' : '부재중'} · ${c.at}</span></div><em>${c.dur}</em></div>`).join('');
  function _gtServicesScreen(container, footer, title) {
    title.innerText = 'Services';
    const unread = _gtSms.inbox.filter(m => !m.read).length;
    container.innerHTML = `<div class="gt-pg"><div class="gt-big">` +
      gtB('<i>☎</i>Telephone', act('switchMode', 'GT_TEL')) + gtB('<i>👤</i>Contacts', act('gtContactsOpen', '')) +
      gtB(`<i>✉</i>SMS Text${unread ? ` (${unread})` : ''}`, act('switchMode', 'GT_SMS')) + `</div>` +
      `<div style="margin-top:10px">${_gtTelStat()}</div>` +
      `<div class="gt-note">Iridium SATCOM 전화 · 문자는 이 시뮬레이터에서 흉내만 냅니다(실제로 걸거나 보내지 않습니다).<br>교관 연습 — 아래 단추로 전화 · 문자가 들어온 것처럼 할 수 있습니다.</div>` +
      `<div class="gt-btns">${gtB('📞 연습 착신', act('gtPracticeCall'))}${gtB('✉ 연습 문자', act('gtPracticeSms'))}</div></div>`;
    footer.innerHTML = cduFooter("switchMode('HOME')");
  }
  function gtPracticeCall() { setTimeout(() => gtTelRing('OPS CENTER', '+881600000000'), 1500); uiToast('1.5초 뒤 착신', 'info', 1500); }
  function gtPracticeSms() { gtSmsIn('OPS CENTER', '+881600000000', 'RTB AT 1500Z. CONFIRM FUEL STATE.'); }
  function _gtTelScreen(container, footer, title) {
    title.innerText = 'Telephone';
    if (_gtFld !== 'dial') _gtFld = 'dial';
    container.innerHTML = `<div class="gt-pg">` +
      `<div class="gt-btns" style="margin-top:0">${['Cockpit', 'Cabin'].map(h => gtB(h, act('gtTelHs'), _gtTel.hs === h ? 'on' : '')).join('')}</div>` +
      _gtFldHtml('dial', 'Number', '번호 · Find') + _gtKbHtml(true) +
      `<div class="gt-btns">${gtB('Dial', act('gtTelDial', ''), 'go')}${gtB('Find', act('gtContactsOpen', 'tel'))}${gtB('End Call', act('gtTelEnd'), _gtTel.st === 'IDLE' ? 'dim' : 'warn')}</div>` +
      `<div style="margin-top:6px">${_gtTelStat()}</div>` +
      (_gtCalls.length ? `<div class="gt-h">RECENT CALLS</div>${_gtCallRows()}` : '') + `</div>`;
    footer.innerHTML = cduFooter("switchMode('GT_SERVICES')");
  }
  // Contacts — 정렬(이름 · 즐겨찾기 먼저) · 고르기(Find — 전화 · 문자 받는 이)
  function gtContactsOpen(pick) { _gtPick = pick || null; switchMode('GT_CONTACTS'); }
  function gtCSort() { _gtCSort = _gtCSort === 'NAME' ? 'FAV' : 'NAME'; cduRerender(); }
  function _gtCList() {
    const L = _gtContacts.map((c, i) => ({ c, i }));
    return L.sort((a, b) => (_gtCSort === 'FAV' ? (b.c.fav ? 1 : 0) - (a.c.fav ? 1 : 0) : 0) || a.c.n.localeCompare(b.c.n));
  }
  function gtContactPick(i) {
    const c = _gtContacts[i]; if (!c) return;
    if (_gtPick === 'tel') { _gtForm.dial = c.num; _gtPick = null; switchMode('GT_TEL'); return; }
    if (_gtPick === 'sms') { _gtForm.sTo = c.n; _gtForm.sNum = c.num; _gtPick = null; switchMode('GT_SEDIT'); return; }
    Object.assign(_gtForm, { cName: c.n, cNum: c.num, cFav: !!c.fav, cIdx: i }); _gtFld = 'cName'; switchMode('GT_CEDIT');
  }
  function gtContactNew() { Object.assign(_gtForm, { cName: '', cNum: '', cFav: false, cIdx: -1 }); _gtFld = 'cName'; switchMode('GT_CEDIT'); }
  function _gtContactsScreen(container, footer, title) {
    title.innerText = _gtPick ? 'Contacts — 고르기' : 'Contacts';
    const rows = _gtCList().map(({ c, i }) => `<div class="gt-row" ${act('gtContactPick', i)}><div><b>${c.fav ? '★ ' : ''}${escHtml(c.n)}</b><br><span>${escHtml(c.num)}</span></div><em>${_gtPick ? '고르기' : '›'}</em></div>`).join('');
    container.innerHTML = `<div class="gt-pg"><div class="gt-btns" style="margin-top:0">${gtB('＋ Create New', act('gtContactNew'), 'go')}${gtB(`정렬: ${_gtCSort === 'NAME' ? '이름' : '즐겨찾기'}`, act('gtCSort'))}</div>` +
      (rows || `<div class="gt-note" style="text-align:center;margin-top:20px">연락처가 없습니다 — Create New 로 만드세요</div>`) + `</div>`;
    footer.innerHTML = cduFooter(_gtPick === 'tel' ? "switchMode('GT_TEL')" : _gtPick === 'sms' ? "switchMode('GT_SEDIT')" : "switchMode('GT_SERVICES')");
  }
  function gtCFav() { _gtForm.cFav = !_gtForm.cFav; cduRerender(); }
  function gtContactSave() {
    const n = _gtForm.cName.trim(), num = _gtForm.cNum.trim();
    if (!n || !num) { uiToast('이름과 번호를 넣으세요', 'warn', 2000); return; }
    const c = { n, num, fav: _gtForm.cFav };
    if (_gtForm.cIdx >= 0 && _gtContacts[_gtForm.cIdx]) _gtContacts[_gtForm.cIdx] = c; else _gtContacts.push(c);
    _gtSave(); switchMode('GT_CONTACTS');
  }
  function gtContactDel() { if (_gtForm.cIdx >= 0) { _gtContacts.splice(_gtForm.cIdx, 1); _gtSave(); } switchMode('GT_CONTACTS'); }
  function gtContactCall() { _gtForm.dial = _gtForm.cNum; switchMode('GT_TEL'); }
  function gtContactText() { Object.assign(_gtForm, { sTo: _gtForm.cName, sNum: _gtForm.cNum, sMsg: '', sIdx: -1 }); _gtFld = 'sMsg'; switchMode('GT_SEDIT'); }
  function _gtCEditScreen(container, footer, title) {
    title.innerText = _gtForm.cIdx >= 0 ? 'Contact' : 'Create New Contact';
    const old = _gtForm.cIdx >= 0;
    container.innerHTML = `<div class="gt-pg">` + _gtFldHtml('cName', 'Name', '이름') + _gtFldHtml('cNum', 'Number', '전화번호') +
      `<div class="gt-btns" style="margin-top:4px">${gtB(_gtForm.cFav ? '★ Favorite' : '☆ Favorite', act('gtCFav'), _gtForm.cFav ? 'on' : '')}` +
      `${gtB('Save', act('gtContactSave'), 'go')}${old ? gtB('Delete', act('gtContactDel'), 'warn') : ''}</div>` +
      (old ? `<div class="gt-btns">${gtB('☎ Call', act('gtContactCall'))}${gtB('✉ Send Text', act('gtContactText'))}</div>` : '') +
      _gtKbHtml(_gtFld === 'cNum') + `</div>`;
    footer.innerHTML = cduFooter("switchMode('GT_CONTACTS')");
  }
  // SMS Text — Inbox · Drafts · Outbox · Draft New(받는 이 · 160자)
  function gtSmsTab(t) { _gtSmsTab = t; _gtSmsView = -1; cduRerender(); }
  function gtSmsView(i) {
    _gtSmsView = _gtSmsView === i ? -1 : i;
    const m = _gtSmsTab === 'Inbox' && _gtSms.inbox[i]; if (m && !m.read) { m.read = true; _gtSave(); }
    cduRerender();
  }
  function gtSmsNew() { Object.assign(_gtForm, { sTo: '', sNum: '', sMsg: '', sIdx: -1 }); _gtFld = 'sNum'; switchMode('GT_SEDIT'); }
  function gtSmsReply(i) { const m = _gtSms.inbox[i]; if (!m) return; Object.assign(_gtForm, { sTo: m.who, sNum: m.num, sMsg: '', sIdx: -1 }); _gtFld = 'sMsg'; switchMode('GT_SEDIT'); }
  function gtSmsDraftOpen(i) { const m = _gtSms.drafts[i]; if (!m) return; Object.assign(_gtForm, { sTo: m.who, sNum: m.num, sMsg: m.t, sIdx: i }); _gtFld = 'sMsg'; switchMode('GT_SEDIT'); }
  function gtSmsDel(box, i) { if (_gtSms[box] && _gtSms[box][i]) { _gtSms[box].splice(i, 1); _gtSave(); } _gtSmsView = -1; cduRerender(); }
  function gtSmsSend() {
    const num = _gtForm.sNum.trim(), t = _gtForm.sMsg.trim();
    if (!num || !t) { uiToast('받는 번호와 글을 넣으세요', 'warn', 2000); return; }
    const m = { who: _gtForm.sTo || _gtName(num), num, t, at: gtNowZ(), st: 'SENDING' };
    _gtSms.outbox.unshift(m); if (_gtForm.sIdx >= 0) _gtSms.drafts.splice(_gtForm.sIdx, 1);
    _gtSms.outbox.length = Math.min(_gtSms.outbox.length, 30); _gtSave();
    setTimeout(() => { m.st = 'SENT'; _gtSave(); cduNotify(`SMS 보냄 — ${m.who}`); _gtRe('GT_SMS'); }, 2000);
    _gtSmsTab = 'Outbox'; switchMode('GT_SMS');
  }
  function gtSmsDraft() {
    const m = { who: _gtForm.sTo || _gtName(_gtForm.sNum), num: _gtForm.sNum, t: _gtForm.sMsg, at: gtNowZ() };
    if (_gtForm.sIdx >= 0 && _gtSms.drafts[_gtForm.sIdx]) _gtSms.drafts[_gtForm.sIdx] = m; else _gtSms.drafts.unshift(m);
    _gtSave(); _gtSmsTab = 'Drafts'; switchMode('GT_SMS');
  }
  // 문자 받기 — 교관 · 검사가 부른다
  function gtSmsIn(who, num, t) {
    _gtSms.inbox.unshift({ who: who || _gtName(num), num: num || '', t: String(t || ''), at: gtNowZ(), read: false });
    _gtSms.inbox.length = Math.min(_gtSms.inbox.length, 30); _gtSave();
    cduNotify(`SMS 받음 — ${who || num}`);
    _gtRe('GT_SMS', 'GT_SERVICES');
  }
  function _gtSmsRows(box) {
    const L = _gtSms[box.toLowerCase()] || [];
    return L.map((m, i) => {
      const open = _gtSmsView === i, st = box === 'Outbox' ? (m.st === 'SENT' ? '보냄' : '보내는 중') : m.at;
      const tools = box === 'Inbox' ? gtB('↩ Reply', act('gtSmsReply', i)) : box === 'Drafts' ? gtB('✎ Edit', act('gtSmsDraftOpen', i)) : '';
      return `<div class="gt-row${box === 'Inbox' && !m.read ? ' unread' : ''}" ${act('gtSmsView', i)}><div><b>${box === 'Inbox' && !m.read ? '● ' : ''}${escHtml(m.who)}</b><br>` +
        `<span>${escHtml(open ? m.t : m.t.slice(0, 34) + (m.t.length > 34 ? '…' : ''))}</span></div><em>${st}</em></div>` +
        (open ? `<div class="gt-btns" style="margin:-1px 0 5px">${tools}${gtB('🗑 Delete', act('gtSmsDel', box.toLowerCase(), i), 'warn')}</div>` : '');
    }).join('') || `<div class="gt-note" style="text-align:center;margin-top:18px">${box} — 없음</div>`;
  }
  function _gtSmsScreen(container, footer, title) {
    title.innerText = 'SMS Text';
    container.innerHTML = `<div class="gt-pg"><div class="cdu-tabs">${['Inbox', 'Drafts', 'Outbox'].map(t => `<div class="${_gtSmsTab === t ? 'on' : ''}" ${act('gtSmsTab', t)}>${t}</div>`).join('')}` +
      `<div ${act('gtSmsNew')} style="color:#7dff8a">＋ Draft New</div></div>` + _gtSmsRows(_gtSmsTab) + `</div>`;
    footer.innerHTML = cduFooter("switchMode('GT_SERVICES')");
  }
  function _gtSEditScreen(container, footer, title) {
    title.innerText = 'Draft New';
    container.innerHTML = `<div class="gt-pg">` +
      `<div class="gt-fld"><span>To</span><b>${escHtml(_gtForm.sTo || '')}</b></div>` + _gtFldHtml('sNum', 'Number', '번호 · Find') +
      _gtFldHtml('sMsg', `Message ${_gtForm.sMsg.length}/160`, '글') +
      `<div class="gt-btns">${gtB('Send', act('gtSmsSend'), 'go')}${gtB('Save Draft', act('gtSmsDraft'))}${gtB('Find', act('gtContactsOpen', 'sms'))}</div>` +
      _gtKbHtml(_gtFld === 'sNum') + `</div>`;
    footer.innerHTML = cduFooter("switchMode('GT_SMS')");
  }

  // ── ⑤ MPMDS — 지상(임무 계획)에서 보낸 비행계획 편집을 받아 Accept 로 Flight Plan 에(교관 · 검사가 gtMpmdsIn 을 부른다) ──
  const _gtMp = [];
  function gtMpmdsIn(name, wps) {
    const L = (wps || []).filter(w => Number.isFinite(+w.lat) && Number.isFinite(+w.lon)).map(w => ({ ident: String(w.ident || w.id || 'WPT').slice(0, 8), lat: +w.lat, lon: +w.lon, name: w.name || '' }));
    if (!L.length) return false;
    _gtMp.unshift({ name: String(name || 'MPMDS FPL'), wps: L, at: gtNowZ() }); _gtMp.length = Math.min(_gtMp.length, 5);
    cduNotify(`MPMDS — Flight Plan Edits Received(${L.length} WPT)`);
    return true;
  }
  function gtMpAccept(i) {
    const p = _gtMp[i]; if (!p) return;
    try { clearFP(); p.wps.forEach(w => pushWP({ ...w })); _fplPersist(); } catch (e) { _swallow(e); }
    _gtMp.splice(i, 1);
    cduNotify(`MPMDS — ${p.name} Flight Plan 에 넣음`);
    cduRerender();
  }
  function gtMpReject(i) { _gtMp.splice(i, 1); cduRerender(); }
  // 교관 연습 — 가까운 비행장 둘을 잇는 계획을 지상에서 보낸 것처럼
  function gtMpPractice() {
    const A = (typeof AIRPORTS_KR !== 'undefined' ? AIRPORTS_KR : []).map(a => ({ a, d: distance(S.lat, S.lon, a.lat, a.lon) })).sort((x, y) => x.d - y.d).slice(0, 2);
    gtMpmdsIn('PRACTICE', A.map(o => ({ ident: o.a.icao, lat: o.a.lat, lon: o.a.lon, name: o.a.name })));
    cduRerender();
  }
  // 알림 창 탭 몸통(09b renderMsgScreen) · 새 것 표시 · Clear
  appHook('cduMsgTab', (v, tab) => {
    if (tab === 'Telephone') return _gtTelStat() + (_gtCalls.length ? `<div class="gt-h">RECENT CALLS</div>${_gtCallRows()}` : '');
    if (tab === 'SMS') return _gtSms.inbox.length ? _gtSms.inbox.map((m, i) => `<div class="gt-row${m.read ? '' : ' unread'}" ${act('gtSmsOpenIn', i)}><div><b>${m.read ? '' : '● '}${escHtml(m.who)}</b><br><span>${escHtml(m.t)}</span></div><em>${m.at}</em></div>`).join('') : '';
    if (tab === 'MPMDS') return `<div class="gt-h">FLIGHT PLAN EDITS RECEIVED</div>` + (_gtMp.length ? _gtMp.map((p, i) => `<div class="gt-row" style="cursor:default"><div><b>${escHtml(p.name)}</b><br><span>${p.wps.map(w => escHtml(w.ident)).join(' → ')}</span></div><em>${p.at}</em></div>` +
      `<div class="gt-btns" style="margin:-1px 0 6px">${gtB('Accept', act('gtMpAccept', i), 'go')}${gtB('Reject', act('gtMpReject', i), 'warn')}</div>`).join('') : `<div class="gt-note" style="text-align:center">받은 비행계획 편집이 없습니다</div>`) +
      `<div class="gt-btns">${gtB('교관 연습 — 가까운 비행장 둘 보내기', act('gtMpPractice'))}</div>`;
    return v;
  });
  appHook('cduMsgBadge', (v, tab) => v || (tab === 'Telephone' && _gtTel.st === 'RING') || (tab === 'SMS' && _gtSms.inbox.some(m => !m.read)) || (tab === 'MPMDS' && _gtMp.length > 0));
  appHook('cduMsgClear', tab => {
    if (tab === 'Telephone') _gtCalls.length = 0;
    else if (tab === 'SMS') { _gtSms.inbox.length = 0; _gtSave(); }
    else if (tab === 'MPMDS') _gtMp.length = 0;
  });
  function gtSmsOpenIn(i) { _gtSmsTab = 'Inbox'; switchMode('GT_SMS'); gtSmsView(i); }
  // 통화 중이면 알림 창 · Telephone 화면의 시간을 1초마다
  frameOn('gtTel', () => { if (_gtTel.st === 'ACTIVE' && !_gtRe('GT_TEL', 'GT_SERVICES') && currentMode === 'MSG' && cduMsgTabNow() === 'Telephone') cduRerender(); }, 1);

  cduScreenAdd('GT_TOOLS', _gtToolsScreen);
  cduScreenAdd('GT_INIT', _gtInitScreen);
  cduScreenAdd('GT_SERVICES', _gtServicesScreen);
  cduScreenAdd('GT_TEL', _gtTelScreen);
  cduScreenAdd('GT_CONTACTS', _gtContactsScreen);
  cduScreenAdd('GT_CEDIT', _gtCEditScreen);
  cduScreenAdd('GT_SMS', _gtSmsScreen);
  cduScreenAdd('GT_SEDIT', _gtSEditScreen);
  cduRegister({
    gtHomeLay, gtTrafficOpen, gtFld, gtKey, gtInitAccept,
    gtTelDial, gtTelEnd, gtTelAnswer, gtTelIgnore, gtTelHs, gtTelBtn, gtPracticeCall, gtPracticeSms,
    gtContactsOpen, gtCSort, gtContactPick, gtContactNew, gtCFav, gtContactSave, gtContactDel, gtContactCall, gtContactText,
    gtSmsTab, gtSmsView, gtSmsNew, gtSmsReply, gtSmsDraftOpen, gtSmsDel, gtSmsSend, gtSmsDraft, gtSmsOpenIn,
    gtMpAccept, gtMpReject, gtMpPractice,
  });
  Object.assign(self, { gtHomeLay, gtTrafficOpen, gtB, gtNowZ, gtKbHtml, gtInitAccept, gtTelEnd, gtTelRing, gtTelAnswer, gtSmsIn, gtMpmdsIn, gtMpAccept });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
