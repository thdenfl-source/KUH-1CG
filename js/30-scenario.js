'use strict';
// ══════════════════════════════════════════════════════
// 30-scenario.js — 시나리오 저장 · 불러오기(SCN)
//
// 지금 상태를 이름 붙여 이 기기(localStorage 'scnList')에 저장하고, 교육생마다 같은 조건으로 다시 시작한다.
// 담는 것: 기종 · 자리 · 고도 · 기수 · 속도 · 땅 위인가 · 바람 · 환경(29-env.js 시간대 · 시정 · 비 · NVG · 바다 상태)
//          연료(흰수리 lbs · Bell 갤런과 W&B) · 비행계획(지점 · 활성 지점) · SAR 요구조자 · 배속
// JSON 파일로 내보내고 들여올 수 있다(다른 기기 · 교관끼리 나누기). 지도 창 · 3D 창의 🎬 SCN 단추로 연다.
// 창 아래 '🚨 비상절차(교관)' — 교관이 비행 중에 거는 것(🔥 화재 · 소화 · ⚡ 송전선 · 케이블). 조종석 🧰 도구 메뉴에서 이리로 옮겼다.
//   뒤 파일이 SCN_EMG 에 줄을 더한다([이름, 함수 이름, () => 지금 상태 글]) — 이 파일은 그 파일들을 모른다.
// ══════════════════════════════════════════════════════
const SCN_KEY = 'scnList';
// 목록은 메모리(_scnMem)에 두고 IndexedDB(28-debrief.js 의 'shinesong' 데이터베이스 · 비행 저장과 같은 곳)에 적는다 —
// localStorage 5MB 한계를 벗어난다. IndexedDB 를 못 쓰면 localStorage 로 돌아간다. 옛 localStorage 목록은 처음 열 때 옮기고 지운다.
let _scnMem = null;
function _scnLs() { try { const a = lsJson(SCN_KEY, []); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function scnList() { return (_scnMem || _scnLs()).slice(); }
function _scnIdbPut(a) {
  return new Promise(ok => {
    try { const tx = _fdrIdb.transaction('flights', 'readwrite'); tx.objectStore('flights').put(a, SCN_KEY); tx.oncomplete = () => ok(true); tx.onerror = tx.onabort = () => ok(false); }
    catch (e) { _swallow(e); ok(false); }
  });
}
function _scnSaveList(a) {
  _scnMem = a.slice();
  if (typeof _fdrIdb !== 'undefined' && _fdrIdb) { _scnIdbPut(a).then(ok => { if (!ok) { uiToast('저장 공간이 모자랍니다', 'err'); } }); return; }
  if (!lsSetJson(SCN_KEY, a)) uiToast('저장 공간이 모자랍니다', 'err');
}
const scnStoreReady = (async () => {
  try { if (typeof fdrStoreReady !== 'undefined') await fdrStoreReady; } catch (e) { _swallow(e); }
  if (!(typeof _fdrIdb !== 'undefined' && _fdrIdb)) return;
  const got = await new Promise(ok => { try { const r = _fdrIdb.transaction('flights').objectStore('flights').get(SCN_KEY); r.onsuccess = () => ok(Array.isArray(r.result) ? r.result : null); r.onerror = () => ok(null); } catch (e) { ok(null); } });
  const ls = _scnLs(), mem = _scnMem || [];
  const seen = new Set(), all = [];
  [...mem, ...(got || []), ...ls].forEach(x => { if (x && x.name && !seen.has(x.name)) { seen.add(x.name); all.push(x); } });
  _scnMem = all;
  if (ls.length || (mem.length && !got)) { if (await _scnIdbPut(all)) lsDel(SCN_KEY); }
})();
const _scnNum = (f, d = null) => { try { const v = f(); return Number.isFinite(v) ? v : d; } catch (e) { return d; } };
// 지금 상태 → 시나리오
function scnCapture(name) {
  const b2 = acB206();
  let gnd = false; try { gnd = typeof sndOnGround === 'function' ? sndOnGround() : false; } catch (e) { _swallow(e); }
  return {
    v: 1, name: String(name || '').trim() || '시나리오', at: Date.now(), ac: (typeof AC_TYPE !== 'undefined') ? AC_TYPE : 'aw189',
    pos: { lat: S.lat, lon: S.lon, alt: S.alt, hdg: S.hdg, spd: S.spd, vs: S.vs }, gnd,
    wind: { dir: _scnNum(() => windDir, 270), spd: _scnNum(() => windSpd, 0) },
    env: (typeof env !== 'undefined') ? { tod: env.tod, vis: env.vis, rain: env.rain, snow: env.snow || 0, nvg: env.nvg, sea: env.sea, ceil: env.ceil || 0, ctop: env.ctop || 0 } : null,
    fuel: b2 ? { gal: _scnNum(() => b206FuelGal()), wb: (typeof b206Wb !== 'undefined') ? Object.assign({}, b206Wb) : null }
             : { lbs: _scnNum(() => fuelLeft() + fuelRight()) },
    wps: (S.wps || []).map(w => Object.assign({}, w)), awp: S.awp,
    sar: (typeof sar !== 'undefined' && sar.on && sar.lat !== null) ? { type: sar.type, lvl: sar.lvl, lat: sar.lat, lon: sar.lon } : null,
    speed: _scnNum(() => simSpeed, 1),
    lay: scnLayoutCapture(),
  };
}
// ── 훈련 세트(효율 20) — 시나리오에 창 배치까지 담아, 한 번 누르면 기종 · 창 배치 · 자리 · 기상 · 연료가 모두 같은 채로 시작한다.
//   창 배치는 불러올 때(페이지를 새로 열 때) 잡히므로, 적어 둔 배치를 저장소에 넣고 시나리오는 'scnPending'(sessionStorage · localStorage 둘 다) 에
//   맡긴 뒤 새로 불러온다(기종이 다르면 기종을 바꿔서). 다시 뜨면 첫 화면이 선 뒤(load) 그 시나리오를 얹는다.
function scnLayoutCapture() { return layoutStore.capture(); }   // 창 배치 키 목록은 07a-panels.js layoutStore 한 곳(단순화 9)
// 이 페이지의 표시 — 세트를 맡긴 페이지(곧 떠난다)는 그것을 꺼내 쓰지 않는다
//   (부하가 크면 떠나는 옛 페이지의 load 가 늦게 돌아 맡긴 세트를 먼저 꺼내 버려, 새 페이지가 출발 공항 그대로 뜨던 일)
const _scnPageId = Math.random().toString(36).slice(2, 10);
function scnStartSet(sc) {
  if (!sc || !sc.pos) return false;
  const cur = (typeof AC_TYPE !== 'undefined') ? AC_TYPE : 'aw189', ac = sc.ac || cur;
  try {
    const lay = sc.lay || {};
    layoutStore.put(ac, lay);
    const txt = JSON.stringify(Object.assign({}, sc, { _from: _scnPageId, _t: Date.now() }));
    sessionStorage.setItem('scnPending', txt);
    lsSet('scnPending', txt);   // 새로고침 바로 앞에 쓴 sessionStorage 는 브라우저가 미처 적지 못하고 사라질 때가 있다 — 2분 안이면 이것으로
    // 주소 꼬리(#scnset=…)에도 싣는다 — 부하가 크면 새로 뜬 페이지가 방금 쓴 저장소(localStorage 까지)를 못 보고 빈 채로 뜰 때가 있다
    //   (CI: 창 배치 null · 출발 공항 기수 그대로). 주소는 브라우저가 다시 부를 때 그대로 들고 간다(기종을 바꾸는 location.replace 도)
    history.replaceState(history.state, '', '#scnset=' + encodeURIComponent(txt));
  } catch (e) { _swallow(e); return scnApply(sc); }   // 저장소를 못 쓰면 지금 기종 · 배치로만
  if (ac !== cur) setAircraftType(ac);
  else setTimeout(() => location.reload(), 200);                     // 저장소가 적힐 틈을 조금 두고 다시 부른다
  return true;
}
// 새로 뜬 뒤 — 맡겨 둔 훈련 세트가 있으면 얹는다(출발 공항 자리 잡기(09a-start.js · load) 다음)
function _scnHashSet() { const m = /^#scnset=(.+)$/.exec(location.hash || ''); return m ? decodeURIComponent(m[1]) : null; }
function scnPendingApply() {
  let sc = null;
  try {
    let t = _scnHashSet() || sessionStorage.getItem('scnPending');   // 주소 꼬리가 먼저 — 저장소는 새 페이지에 늦게 보일 때가 있다
    if (!t) { const l = lsGet('scnPending', null); const v = l && JSON.parse(l); if (v && Date.now() - (v._t || 0) < 120000) t = l; }
    if (t) {
      const v = JSON.parse(t); if (v && v._from === _scnPageId) return false;
      sessionStorage.removeItem('scnPending'); lsDel('scnPending'); sc = v;
      if (_scnHashSet() !== null) history.replaceState(history.state, '', location.pathname + location.search);
    }
  } catch (e) { sc = null; }
  if (!sc) return false;
  delete sc._from; delete sc._t;
  // 창 배치 — 맡긴 쪽이 저장소에 적었지만 새 페이지가 그것을 못 보고 떴으면(위) 여기서 다시 적고 맞춘다
  const lay = sc.lay || {};
  if (lay.splitMode && lsGet('splitMode', null) !== lay.splitMode) {
    try { layoutStore.put(AC_TYPE, lay); setSplitMode(+lay.splitMode); } catch (e) { _swallow(e); }
  }
  window._scnSetApplied = true;                                     // 출발 공항 자리 잡기 · 고르기 창이 세트를 덮어쓰지 않게(09a-start.js)
  try { if (typeof _startPicked !== 'undefined') _startPicked = true; } catch (e) { _swallow(e); }
  const ok = scnApply(sc);
  try { if (ok) uiToast(`훈련 세트 "${sc.name}" — 기종 · 창 배치 · 상태를 맞췄습니다(▶ 로 시작)`); } catch (e) { _swallow(e); }
  return ok;
}
(() => {
  const go = () => setTimeout(() => { try { scnPendingApply(); } catch (e) { _swallow(e); } }, 300);
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
})();
// 시나리오 → 지금 상태(멈춘 채로 둔다 — ▶ 로 시작)
function scnApply(sc) {
  if (!sc || !sc.pos) return false;
  const cur = (typeof AC_TYPE !== 'undefined') ? AC_TYPE : 'aw189';
  if (sc.ac && sc.ac !== cur) { uiToast(`이 시나리오는 ${sc.ac === 'b206' ? 'Bell 206' : sc.ac === 'r22' ? 'R22' : sc.ac === 'md500' ? '500MD' : 'KUH-1CG'} 기종입니다 — 기종이 달라 연료 · 무게는 건너뜁니다`, 'warn', 4000); }
  try { S.running = false; updateFlyBtns(); } catch (e) { _swallow(e); }
  Object.assign(S, { lat: sc.pos.lat, lon: sc.pos.lon, alt: sc.pos.alt, hdg: sc.pos.hdg, spd: sc.pos.spd || 0, vs: sc.pos.vs || 0, bnk: 0, pit: 0 });
  S.trail = []; S.lastT = null;
  try { selHdg = ((Math.round(hdgInd()) + 359) % 360) + 1; } catch (e) { _swallow(e); }
  if (sc.wind) { try { windDir = sc.wind.dir; windSpd = sc.wind.spd; } catch (e) { _swallow(e); } }
  if (sc.env) envSet(sc.env);
  if (sc.fuel && sc.ac === cur) {
    try {
      if (sc.fuel.gal != null) { b206FuelSet(sc.fuel.gal); if (sc.fuel.wb) b206WbSet(sc.fuel.wb); }
      if (sc.fuel.lbs != null) fuelSetTotal(sc.fuel.lbs);
    } catch (e) { _swallow(e); }
  }
  try {
    S.wps = (sc.wps || []).map(w => Object.assign({}, w)); S.awp = -1;
    if (S.wps.length) selectWP(clamp(sc.awp >= 0 ? sc.awp : 0, 0, S.wps.length - 1));
    else { updateWpMarkers(); fpRender(); updateNav(); }
  } catch (e) { _swallow(e); }
  try {
    if (typeof sar !== 'undefined') {
      if (sc.sar) { sar.type = sc.sar.type; sar.lvl = sc.sar.lvl; sarPlaceAt(sc.sar.lat, sc.sar.lon); }
      else if (sar.on) sarToggleOn();
    }
  } catch (e) { _swallow(e); }
  try { if (sc.gnd && typeof acPlaceOnGround === 'function') acPlaceOnGround(); } catch (e) { _swallow(e); }
  try { setSimSpeed(sc.speed || 1); } catch (e) { _swallow(e); }
  try { leafMap.setView([S.lat, S.lon], leafMap.getZoom(), { animate: false }); updateAcOnMap(); updateTrail(); updateNav(); } catch (e) { _swallow(e); }
  try { fdrClear(); fdrNote(`시나리오 — ${sc.name}`); } catch (e) { _swallow(e); }
  uiToast(`시나리오 "${sc.name}" — 준비되었습니다(▶ 로 시작)`);
  return true;
}
function scnSave(name) {
  const a = scnList(), sc = scnCapture(name), i = a.findIndex(x => x.name === sc.name);
  if (i >= 0) a[i] = sc; else a.push(sc);
  _scnSaveList(a); scnRender(); return sc;
}
function scnDelete(i) { const a = scnList(); a.splice(i, 1); _scnSaveList(a); scnRender(); }
function scnExport() {
  appDownload('scenarios.json', JSON.stringify(scnList(), null, 1), 'application/json');
}
function scnImport(text) {
  let n = 0;
  try {
    const inc = JSON.parse(text), arr = Array.isArray(inc) ? inc : [inc], a = scnList();
    arr.forEach(sc => { if (sc && sc.pos && Number.isFinite(sc.pos.lat)) { const i = a.findIndex(x => x.name === sc.name); if (i >= 0) a[i] = sc; else a.push(sc); n++; } });
    _scnSaveList(a);
  } catch (e) { _swallow(e); }
  scnRender();
  uiToast(n ? `시나리오 ${n}개를 들여왔습니다` : '시나리오 파일을 읽지 못했습니다', n ? '' : 'err');
  return n;
}
// ── 🚨 비상절차(교관) ──
const SCN_EMG = [];
SCN_EMG.push(['🌪 윈드시어(마이크로버스트) — 앞 1.5NM 에 하나', 'wsSpawnAhead', () => { const n = (typeof wxSim !== 'undefined') ? wxSim.mb.length : 0; return n ? `${n}개` : ''; }]);
function _scnEmgHtml() {
  return SCN_EMG.map(([t, , st], i) => { let s = ''; try { s = st ? st() : ''; } catch (e) { _swallow(e); } return `<button class="sim-btn${/ON|불/.test(s) ? ' on' : ''}" data-scn="emg:${i}">${t}${s ? ' — ' + s : ''}</button>`; }).join('');
}
function _scnEmgRun(i) {
  const it = SCN_EMG[i]; if (!it) return;
  try { const fn = window[it[1]]; if (typeof fn === 'function') fn(); } catch (e) { _swallow(e); }
  scnRender();
}
// 🔍 기능 찾기에서 — 시나리오 창을 비상절차 묶음에 맞춰 열고 그 줄을 누른다(fn — 함수 이름)
function scnEmgOpen(fn) {
  if (!_scnWin.isOpen()) _scnWin.open();
  const e = document.querySelector('#scn-wrap .scn-emg'); if (e && e.scrollIntoView) e.scrollIntoView({ block: 'nearest' });
  if (fn) _scnEmgRun(SCN_EMG.findIndex(x => x[1] === fn));
}
// ── 창 ──
function scnRender() {
  const w = document.getElementById('scn-wrap'); if (!w) return;
  const em = w.querySelector('[data-scnv="emg"]'); if (em) em.innerHTML = _scnEmgHtml();
  const a = scnList(), fmt = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`; };
  w.querySelector('[data-scnv="list"]').innerHTML = a.length ? a.map((sc, i) => `<div class="scn-item"><div><b>${sc.name.replace(/</g, '&lt;')}</b>` +
    `<small>${(typeof AC_TYPES !== 'undefined' && AC_TYPES[sc.ac]) ? AC_TYPES[sc.ac].name : 'KUH-1CG'}${sc.lay && Object.keys(sc.lay).length ? ' · 창 배치' : ''} · ${Math.round(sc.pos.alt)}ft · ${Math.round(sc.pos.spd)}kt · 바람 ${Math.round(sc.wind ? sc.wind.dir : 0)}°/${Math.round(sc.wind ? sc.wind.spd : 0)}kt · 지점 ${(sc.wps || []).length}${sc.sar ? ' · SAR' : ''} · ${fmt(sc.at)}</small></div>` +
    `<button class="sim-btn on" data-scn="set:${i}" title="기종 · 창 배치까지 맞춰 새로 엽니다">▶ 세트로 시작</button><button class="sim-btn" data-scn="load:${i}">불러오기</button><button class="sim-btn" data-scn="del:${i}">✕</button></div>`).join('')
    : '<div class="scn-empty">저장한 시나리오가 없습니다 — 이름을 넣고 "지금 상태 저장"을 누르십시오.</div>';
}
const _scnWin = appModal('scn-wrap', {
  attr: 'scn',
  init(w) {
    w.innerHTML = `<div class="scn-box"><div class="scn-bar"><b>🎬 시나리오 (SCN)</b><button class="sim-btn" data-scn="close">✕</button></div>` +
      `<div class="scn-new"><input type="text" maxlength="40" placeholder="이름 (예: 착함 · 야간 · 해상 4)" data-scnv="name"><button class="sim-btn on" data-scn="save">지금 상태 저장</button></div>` +
      `<div class="scn-list" data-scnv="list"></div>` +
      `<div class="scn-io"><button class="sim-btn" data-scn="export">파일로 내보내기</button><label class="sim-btn">파일 들여오기<input type="file" accept=".json,application/json" data-scnv="file" hidden></label></div>` +
      `<div class="scn-emg"><b>🚨 비상절차 (교관)</b><div data-scnv="emg"></div></div></div>`;
    w.querySelector('[data-scnv="file"]').addEventListener('change', e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      f.text().then(scnImport); e.target.value = '';
    });
  },
  onClick(v, b, e, w) {
    const [k, i] = v.split(':');
    if (k === 'close') _scnWin.close();
    else if (k === 'save') { const inp = w.querySelector('[data-scnv="name"]'); const sc = scnSave(inp.value); inp.value = ''; uiToast(`"${sc.name}" 저장`); }
    else if (k === 'load') { if (scnApply(scnList()[+i])) _scnWin.close(); }
    else if (k === 'set') scnStartSet(scnList()[+i]);
    else if (k === 'del') Promise.resolve(uiConfirm(`"${scnList()[+i].name}" 를 지울까요?`)).then(ok => { if (ok) scnDelete(+i); });
    else if (k === 'export') scnExport();
    else if (k === 'emg') _scnEmgRun(+i);
  },
  onOpen: () => scnRender(),
});
function toggleScenario() { _scnWin.toggle(); }
try { appRegister({ toggleScenario, scnEmgOpen }); } catch (e) { _swallow(e); }
// 관리 20 — 시작 화면에서 '🎓 교관'으로 들어오면 시나리오 창(🚨 비상절차)을 한 번 연다(00-gate.js 가 남긴 vfrRole · 읽으면 지운다)
//   앱이 뜬 뒤에(잠금 풀림 · 고른 화면이 자리 잡음 — 14b-simgnd.js vfrStartDone) — 28b-hums.js 강평 넘겨주기와 같은 길
frameOn('scnRole', () => {
  if (window.gateLocked || !window.vfrStartDone) return;
  frameOff('scnRole');
  let r = null; try { r = sessionStorage.getItem('vfrRole'); sessionStorage.removeItem('vfrRole'); } catch (e) { _swallow(e); }
  if (r === 'instr') scnEmgOpen();
}, 4);
