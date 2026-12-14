'use strict';
// ══════════════════════════════════════════════════════
// Garmin GNS 430 — 페이지 체계(26-b206radio.js 의 GNS 430 화면을 넓힌다 · Bell 206 · R22 의 LOWER CONSOLE 항공전자 스택)
//   오른쪽 큰 노브 = 페이지 그룹(NAV → WPT → AUX → NRST) · 작은 노브 = 그룹 안 페이지 · PUSH CRSR = 화면 커서
//   커서가 켜지면 큰 노브 = 커서 옮기기 · 작은 노브 = 값 바꾸기(목록이면 줄 옮기기)
//   NAV  — DEFAULT NAV(CDI · DIS · DTK · BRG · TRK · GS · ETE · XTK) · MAP(무빙맵 · RNG ▲▼ · CLR 디클러터 · MENU 북쪽/트랙 위)
//          NAV/COM(목적지 비행장 주파수 → ENT 로 COM/VLOC 예비) · POSITION · SATELLITE STATUS · VERTICAL NAV
//   WPT  — AIRPORT · INTERSECTION · NDB · VOR 정보(커서 + 작은 노브로 가까운 순서대로 넘긴다 · ENT/D→ 로 곧장)
//   AUX  — TRIP PLANNING · UTILITY(비행시간 · 누적거리) · SETUP(CDI 감도 AUTO · 5.0 · 1.0 · 0.3 · 지도 방향)
//   NRST — 가까운 비행장 · 교차점 · NDB · VOR 아홉 곳(방위 · 거리) — 커서로 고르고 D→
//   D→ — DIRECT TO(식별부호: 작은 노브 = 글자 · 큰 노브 = 자리 · 자판도 듣는다 · 앞글자로 찾아 채운다) → ENT 'Activate?'
//   FPL — 비행계획(DTK · 구간 거리) · 커서 줄에서 D→ · MENU(Activate Leg · Invert · Delete)
//   PROC — Activate Vector-To-Final · Activate Approach · Select Approach · Arrival · Departure(08-ifrdb.js IFR_DB)
//   OBS — 자동 순서 ⇄ OBS(수동 코스) · SUSP 이 걸려 있으면 풀고 다음 지점으로
//   MSG — 알림 목록(새 알림이 있으면 아래 줄 MSG 가 깜박인다) · C↔ 2초 누르기 = 121.500 · CLR 1초 누르기 = DEFAULT NAV
// 대권 방위 · 거리는 02-math.js(bearing · distance) · 항로 편차는 01-state.js(activeCourseLine · courseXtk) — 계기판 CDI 와 같은 값
// ══════════════════════════════════════════════════════
const GNS_GRP = ['NAV', 'WPT', 'AUX', 'NRST'];
const GNS_PAGES = {
  NAV: ['DEFAULT NAV', 'MAP', 'NAV/COM', 'POSITION', 'SATELLITE STATUS', 'VERTICAL NAV'],
  WPT: ['AIRPORT', 'INTERSECTION', 'NDB', 'VOR'],
  AUX: ['TRIP PLANNING', 'UTILITY', 'SETUP'],
  NRST: ['NEAREST AIRPORT', 'NEAREST INTERSECTION', 'NEAREST NDB', 'NEAREST VOR'],
};
const GNS_CAT = { AIRPORT: 'APT', INTERSECTION: 'INT', NDB: 'NDB', VOR: 'VOR' };
const GNS_RNG = [0.5, 1, 2, 3, 5, 10, 15, 20, 35, 50, 100];
const GNS_CDI_SEL = ['AUTO', '5.0', '1.0', '0.3'];
const GNS_CHARS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const GNS_KEY = 'gns430';
const gns4 = { g: 0, p: 0, crsr: false, row: 0, ovl: null, sub: null, mrow: 0, dto: null, msgs: [], msgNew: false,
  wsel: {}, rng: 4, cdiSel: 'AUTO', mapUp: 'NORTH', dclr: 0, odo: 0, vmax: 0 };
try {
  const v = lsJson(GNS_KEY, null);
  if (v) { if (GNS_RNG[v.rng] !== undefined) gns4.rng = v.rng; if (GNS_CDI_SEL.includes(v.cdiSel)) gns4.cdiSel = v.cdiSel; if (v.mapUp === 'TRACK') gns4.mapUp = 'TRACK'; }
} catch (e) { _swallow(e); }
function _gnsSave() { consoleSave(GNS_KEY, () => ({ rng: gns4.rng, cdiSel: gns4.cdiSel, mapUp: gns4.mapUp })); }
function gnsMsg(t) {
  if (gns4.msgs.length && gns4.msgs[0].t === t) return;
  gns4.msgs.unshift({ t, at: Date.now() }); gns4.msgs = gns4.msgs.slice(0, 10); gns4.msgNew = true;
}

// ── 숫자 꼴 ──
const _gM3 = t => { let v = Math.round(normA(typeof toMag === 'function' ? toMag(t) : t)); if (v === 0) v = 360; return String(v).padStart(3, '0'); };
const _gDis = d => !Number.isFinite(d) ? '__._' : d < 10 ? d.toFixed(2) : d < 100 ? d.toFixed(1) : String(Math.round(d));
const _gHm = min => { if (!Number.isFinite(min) || min < 0) return '__:__'; const m = Math.round(min); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
const _gTrk = () => Number.isFinite(S.trk) ? S.trk : S.hdg;
const _gGs = () => Math.max(0, S.spd || 0);

// ── 데이터베이스(비행장 · 교차점 · NDB · VOR) ──
const _gDbC = {};
function _gnsDb(cat) {
  if (_gDbC[cat]) return _gDbC[cat];
  const out = [];
  try {
    if (cat === 'APT') AIRPORTS.forEach(a => out.push({ id: a.ident, name: a.name, lat: a.lat, lon: a.lon, cat }));
    else if (cat === 'VOR') (typeof ENR_VORS !== 'undefined' ? ENR_VORS : []).forEach(v => out.push({ id: v.id, name: v.name, freq: v.freq, lat: v.lat, lon: v.lon, cat }));
    else if (cat === 'NDB') (typeof NAVAID_NDB !== 'undefined' ? NAVAID_NDB : []).forEach(v => out.push({ id: v.id, name: v.name, freq: v.freq, lat: v.lat, lon: v.lon, cat }));
    else if (cat === 'INT') {
      const seen = new Set();
      (typeof NAVAID_INT !== 'undefined' ? NAVAID_INT : []).forEach(v => { if (!seen.has(v.id)) { seen.add(v.id); out.push({ id: v.id, name: v.name, lat: v.lat, lon: v.lon, cat }); } });
      const vor = new Set((typeof ENR_VORS !== 'undefined' ? ENR_VORS : []).map(v => v.id));
      Object.entries(typeof IFR_FIXES !== 'undefined' ? IFR_FIXES : {}).forEach(([k, v]) => { if (!seen.has(k) && !vor.has(k) && v && Number.isFinite(v.lat)) { seen.add(k); out.push({ id: k, name: k, lat: v.lat, lon: v.lon, cat }); } });
    }
  } catch (e) { _swallow(e); }
  return (_gDbC[cat] = out.filter(x => x.id && Number.isFinite(x.lat) && Number.isFinite(x.lon)));
}
function gnsNearest(cat, n = 9) {
  return _gnsDb(cat).map(x => Object.assign({}, x, { d: distance(S.lat, S.lon, x.lat, x.lon) })).sort((a, b) => a.d - b.d).slice(0, n);
}
// 식별부호로 찾는다 — 비행계획 · 비행장 · VOR · NDB · 교차점 순서
function gnsFind(id) {
  id = String(id || '').trim().toUpperCase(); if (!id) return null;
  const w = (S.wps || []).find(x => x && x.ident === id);
  if (w) return { id, name: 'FPL', lat: w.lat, lon: w.lon, cat: 'FPL' };
  for (const c of ['APT', 'VOR', 'NDB', 'INT']) { const x = _gnsDb(c).find(o => o.id === id); if (x) return x; }
  return null;
}
// 앞글자로 채운다(실기처럼 첫 글자부터 알파벳 순으로)
let _gAll = null;
function gnsMatch(pre) {
  pre = String(pre || '').trim().toUpperCase(); if (!pre) return null;
  const ex = gnsFind(pre); if (ex) return ex;
  if (!_gAll) _gAll = ['APT', 'VOR', 'NDB', 'INT'].flatMap(c => _gnsDb(c)).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  return _gAll.find(x => x.id.startsWith(pre)) || null;
}

// ── 비행계획 손질 ──
function _gnsFplRefresh() { try { updateWpMarkers(); fpRender(); updateNav(); _fplPersist(); } catch (e) { _swallow(e); } }
function _gnsActivate(i, fromIdx) {
  const wp = S.wps[i]; if (!wp) return false;
  S.awp = i; S.fwp = Number.isInteger(fromIdx) && fromIdx >= 0 ? fromIdx : -1; S.dtoLive = S.fwp < 0;
  if (S.fwp < 0) delete wp.inCrs;
  try {
    if (!obsOn) S.crs = S.fwp >= 0 ? bearing(S.wps[S.fwp].lat, S.wps[S.fwp].lon, wp.lat, wp.lon) : bearing(S.lat, S.lon, wp.lat, wp.lon);
    if (holdOn) holdExit();
    if (suspOn) { suspOn = false; updateSuspBtn(); }
  } catch (e) { _swallow(e); }
  _gnsFplRefresh(); return true;
}
// Direct To — 비행계획에 있으면 그 지점으로, 없으면 지금 활성 지점 앞에 넣고 곧장
function gnsDirectTo(c) {
  if (!c || !Number.isFinite(c.lat)) return false;
  let i = (S.wps || []).findIndex(w => w && w.ident === c.id && distance(w.lat, w.lon, c.lat, c.lon) < 1);
  if (i < 0) { i = Math.max(0, S.awp); S.wps.splice(i, 0, { ident: c.id, lat: c.lat, lon: c.lon }); }
  _gnsActivate(i, -1);
  gnsMsg(`DIRECT TO ${c.id} — CRS ${_gM3(bearing(S.lat, S.lon, c.lat, c.lon))}°`);
  return true;
}
// 목적지 · 출발 비행장(절차를 고를 곳)
function _gnsProcApt(kind) {
  const W = S.wps || [], has = id => typeof IFR_DB !== 'undefined' && IFR_DB[id];
  const order = kind === 'SID' ? W : W.slice().reverse();
  const w = order.find(x => x && has(x.ident)); if (w) return w.ident;
  const n = gnsNearest('APT', 40).find(a => has(a.id)); return n ? n.id : '';
}
function _gnsLoadProc(kind, apt, proc) {
  const pts = []; (proc.wps || []).forEach(wp => { try { const r = _resolveWp(wp); if (Number.isFinite(r.lat)) pts.push({ ...procWpFpl(r), gnsProc: kind }); } catch (e) { _swallow(e); } });
  if (!pts.length) { gnsMsg(`${proc.name} — NO WAYPOINTS`); return false; }
  // 같은 종류로 불렀던 절차는 바꾼다(실기처럼 한 번에 하나)
  for (let i = S.wps.length - 1; i >= 0; i--) if (S.wps[i].gnsProc === kind) { S.wps.splice(i, 1); if (S.awp > i) S.awp--; else if (S.awp === i) S.awp = -1; if (S.fwp >= i) S.fwp = -1; }
  const phase = kind === 'SID' ? 'DEP' : 'APP';
  pts.forEach(p => { p.phase = phase; });
  let at = S.wps.length;
  if (kind === 'SID') {
    const ap = AIRPORTS.find(a => a.ident === apt);
    if (!S.wps.length && ap) S.wps.push({ ident: ap.ident, lat: ap.lat, lon: ap.lon, phase: 'DEP' });
    at = S.wps[0] && S.wps[0].ident === apt ? 1 : 0;
  } else if (kind === 'STAR') {
    const ai = S.wps.findIndex(w => w.gnsProc === 'APP'); if (ai >= 0) at = ai;
  }
  S.wps.splice(at, 0, ...pts);
  if (S.awp >= at) S.awp += pts.length;
  if (S.fwp >= at) S.fwp += pts.length;
  if (S.awp < 0 || S.awp >= S.wps.length) { _gnsActivate(Math.min(at, S.wps.length - 1), -1); } else _gnsFplRefresh();
  if (kind === 'APP') { try { appAutoTune(apt, proc); } catch (e) { _swallow(e); } }
  gnsMsg(`${kind === 'APP' ? 'APPROACH' : kind === 'STAR' ? 'ARRIVAL' : 'DEPARTURE'} LOADED — ${apt} ${proc.name}`);
  return true;
}
function _gnsAppIdx() { return (S.wps || []).map((w, i) => (w.phase === 'APP' && w.gnsProc !== 'STAR') ? i : -1).filter(i => i >= 0); }
function gnsActivateApproach() {
  const a = _gnsAppIdx(); if (!a.length) { gnsMsg('NO APPROACH LOADED'); return false; }
  _gnsActivate(a[0], -1); gnsMsg(`APPROACH ACTIVE — ${S.wps[a[0]].ident}`); return true;
}
// Vector-To-Final — FAF(접근 구간 끝에서 둘째)를 최종 접근 코스 연장선으로 활성
function gnsVtf() {
  const a = _gnsAppIdx(); if (a.length < 2) { gnsMsg('NO APPROACH LOADED'); return false; }
  const faf = a[a.length - 2], f = S.wps[faf], m = S.wps[a[a.length - 1]];
  if (faf > 0) _gnsActivate(faf, faf - 1);
  else { f.inCrs = Math.round(normA(toMag(bearing(f.lat, f.lon, m.lat, m.lon)))); _gnsActivate(faf, -1); S.dtoLive = false; }
  gnsMsg(`VECTORS TO FINAL — ${f.ident} CRS ${_gM3(bearing(f.lat, f.lon, m.lat, m.lon))}°`);
  return true;
}

// ── 지금 보고 있는 것 ──
function _gnsGrp() { return GNS_GRP[gns4.g]; }
function _gnsPage() { return GNS_PAGES[_gnsGrp()][gns4.p]; }
function gnsView() { return gns4.ovl || `${_gnsGrp()}:${_gnsPage()}`; }
function _gnsWptSel(cat) {
  const near = gnsNearest(cat, 60); if (!near.length) return null;
  const id = gns4.wsel[cat], i = Math.max(0, near.findIndex(x => x.id === id));
  return Object.assign({ i, n: near.length }, near[i]);
}
// 지금 화면에서 고른 지점(D→ 가 미리 채운다)
function _gnsPicked() {
  const v = gnsView();
  if (v === 'FPL' && gns4.crsr) { const w = S.wps[gns4.row]; return w ? { id: w.ident, lat: w.lat, lon: w.lon, cat: 'FPL', name: 'FPL' } : null; }
  if (/^NRST:/.test(v)) { const cat = GNS_CAT[_gnsPage().replace('NEAREST ', '')]; if (gns4.crsr) return gnsNearest(cat)[gns4.row] || null; }
  if (/^WPT:/.test(v)) return _gnsWptSel(GNS_CAT[_gnsPage()]);
  const w = S.wps && S.wps[S.awp]; return w ? { id: w.ident, lat: w.lat, lon: w.lon, cat: 'FPL', name: 'FPL' } : null;
}
function _gnsDtoOpen(c) {
  const id = c ? String(c.id || '').toUpperCase().slice(0, 6) : '';
  gns4.dto = { buf: id, pos: 0, edit: false, pick: c && Number.isFinite(c.lat) ? c : null };
  gns4.ovl = 'DTO'; gns4.mrow = 0;
}
function _gnsDtoCand() { const d = gns4.dto; if (!d) return null; if (!d.edit && d.pick) return d.pick; return gnsMatch(d.buf); }
function _gnsDtoType(ch) {
  const d = gns4.dto; if (!d) return;
  if (!d.edit) { d.edit = true; d.buf = ''; d.pos = 0; }
  const b = d.buf.padEnd(6, ' ').split(''); b[d.pos] = ch; d.buf = b.join('').replace(/\s+$/, '');
  d.pos = Math.min(5, d.pos + 1);
}
// 목록 줄 수 — 커서가 넘지 않게
function _gnsRows() {
  const v = gnsView();
  if (v === 'FPL') return (S.wps || []).length;
  if (/^NRST:/.test(v)) return gnsNearest(GNS_CAT[_gnsPage().replace('NEAREST ', '')]).length;
  if (v === 'NAV:NAV/COM') return _gnsNavCom().rows.length;
  if (v === 'AUX:SETUP') return 2;
  return 0;
}
// 메뉴 — 지금 화면에 맞는 것
function _gnsMenu() {
  const v = gns4.menuFor;
  if (v === 'FPL') return { title: 'ACTIVE FLIGHT PLAN MENU', items: [
    { t: 'Activate Leg?', f: () => { const i = gns4.row; if (S.wps[i]) _gnsActivate(i, i > 0 ? i - 1 : -1); } },
    { t: 'Invert Flight Plan?', f: () => { if (S.wps.length > 1) { S.wps.reverse(); _gnsActivate(Math.min(1, S.wps.length - 1), 0); gnsMsg('FLIGHT PLAN INVERTED'); } } },
    { t: 'Delete Flight Plan?', f: () => { try { clearFP(); } catch (e) { _swallow(e); } gnsMsg('FLIGHT PLAN DELETED'); } }] };
  if (v === 'NAV:MAP') return { title: 'PAGE MENU', items: [
    { t: `Map Orientation: ${gns4.mapUp === 'NORTH' ? 'TRACK UP' : 'NORTH UP'}?`, f: () => { gns4.mapUp = gns4.mapUp === 'NORTH' ? 'TRACK' : 'NORTH'; _gnsSave(); } },
    { t: 'Declutter?', f: () => { gns4.dclr = (gns4.dclr + 1) % 4; } }] };
  if (v === 'AUX:SETUP') return { title: 'PAGE MENU', items: [{ t: 'Restore Defaults?', f: () => { gns4.cdiSel = 'AUTO'; gns4.mapUp = 'NORTH'; _gnsSave(); } }] };
  if (v === 'MSG') return { title: 'PAGE MENU', items: [{ t: 'Clear Messages?', f: () => { gns4.msgs = []; gns4.msgNew = false; } }] };
  return { title: 'PAGE MENU', items: [{ t: 'No Options Available', f: null }] };
}
function _gnsProcItems() {
  if (gns4.sub) return gns4.sub.items;
  return [
    { t: 'Activate Vector-To-Final?', f: () => { gnsVtf(); gns4.ovl = null; } },
    { t: 'Activate Approach?', f: () => { gnsActivateApproach(); gns4.ovl = null; } },
    { t: 'Select Approach?', f: () => _gnsProcSub('APP') },
    { t: 'Select Arrival?', f: () => _gnsProcSub('STAR') },
    { t: 'Select Departure?', f: () => _gnsProcSub('SID') }];
}
function _gnsProcSub(kind) {
  const apt = _gnsProcApt(kind); let list = [];
  try { const db = IFR_DB[apt] || {}; list = kind === 'APP' ? (db.approaches || []) : kind === 'STAR' ? (db.stars || []) : allSids(apt); } catch (e) { _swallow(e); }
  const items = list.map(p => ({ t: p.name + (p.rwy && kind !== 'APP' ? ` (${p.rwy})` : ''), f: () => { _gnsLoadProc(kind, apt, p); gns4.sub = null; gns4.ovl = null; } }));
  gns4.sub = { kind, apt, items: items.length ? items : [{ t: 'NONE AVAILABLE', f: null }] }; gns4.mrow = 0;
}

// ── 키 · 노브(26-b206radio.js 가 부른다 — 처리했으면 true) ──
let _gnsDown = null;
function _gnsHeld(a) { return _gnsDown && _gnsDown.a === a ? performance.now() - _gnsDown.t : 0; }
function gnsKey(a) {
  const g = b206r.gns, v = gnsView();
  if (a === 'gns:cflip') { if (_gnsHeld(a) >= 2000) { g.com[0] = 121.5; gnsMsg('EMERGENCY 121.500 ACTIVE'); return true; } return false; }
  if (a === 'gns:crsr') {
    if (gns4.ovl === 'DTO' || gns4.ovl === 'MENU' || gns4.ovl === 'PROC') return true;
    gns4.crsr = !gns4.crsr; gns4.row = 0; return true;
  }
  if (a === 'gns:rngup' || a === 'gns:rngdn') { gns4.rng = clamp(gns4.rng + (a === 'gns:rngup' ? 1 : -1), 0, GNS_RNG.length - 1); _gnsSave(); return true; }
  if (a === 'gns:dto') { if (gns4.ovl === 'DTO') { gns4.ovl = null; gns4.dto = null; } else _gnsDtoOpen(_gnsPicked()); return true; }
  if (a === 'gns:menu' || a === 'gns:nav') {
    if (gns4.ovl === 'MENU') { gns4.ovl = gns4.menuBack || null; return true; }
    if (gns4.ovl === 'DTO' || gns4.ovl === 'PROC') return true;
    gns4.menuFor = gns4.ovl || v; gns4.menuBack = gns4.ovl; gns4.ovl = 'MENU'; gns4.mrow = 0; return true;
  }
  if (a === 'gns:fpl') { gns4.ovl = gns4.ovl === 'FPL' ? null : 'FPL'; gns4.crsr = false; gns4.row = Math.max(0, S.awp); return true; }
  if (a === 'gns:proc') { gns4.ovl = gns4.ovl === 'PROC' ? null : 'PROC'; gns4.sub = null; gns4.mrow = 0; return true; }
  if (a === 'gns:msg') { if (gns4.ovl === 'MSG') gns4.ovl = gns4.msgBack || null; else { gns4.msgBack = gns4.ovl; gns4.ovl = 'MSG'; } gns4.msgNew = false; return true; }
  if (a === 'gns:obs') {
    try { if (navSuspended()) { toggleSusp(); gnsMsg('SUSP CLEARED — AUTO SEQUENCING'); } else { toggleObs(); gnsMsg(obsOn ? 'OBS MODE — SELECT COURSE' : 'AUTO SEQUENCING'); } } catch (e) { _swallow(e); }
    return true;
  }
  if (a === 'gns:clr') {
    if (_gnsHeld(a) >= 1000) { gns4.ovl = null; gns4.sub = null; gns4.crsr = false; gns4.g = 0; gns4.p = 0; return true; }
    if (gns4.ovl === 'MENU') gns4.ovl = gns4.menuBack || null;
    else if (gns4.ovl === 'PROC' && gns4.sub) { gns4.sub = null; gns4.mrow = 0; }
    else if (gns4.ovl) { gns4.ovl = null; gns4.dto = null; }
    else if (gns4.crsr) gns4.crsr = false;
    else if (v === 'NAV:MAP') gns4.dclr = (gns4.dclr + 1) % 4;   // 지도 디클러터 — 교차점 → NDB · VOR → 비행장
    return true;
  }
  if (a === 'gns:ent') {
    if (gns4.ovl === 'DTO') { const c = _gnsDtoCand(); if (c) { gnsDirectTo(c); gns4.ovl = null; gns4.dto = null; } return true; }
    if (gns4.ovl === 'MENU') { const it = _gnsMenu().items[gns4.mrow]; gns4.ovl = gns4.menuBack || null; if (it && it.f) it.f(); return true; }
    if (gns4.ovl === 'PROC') { const it = _gnsProcItems()[gns4.mrow]; if (it && it.f) it.f(); return true; }
    if (gns4.ovl === 'MSG') { gns4.ovl = gns4.msgBack || null; return true; }
    if (v === 'NAV:NAV/COM' && gns4.crsr) {
      const r = _gnsNavCom().rows[gns4.row];
      if (r) { if (r.com) g.com[1] = r.f; else g.vloc[1] = r.f; gnsMsg(`${r.k} ${r.f.toFixed(r.com ? 3 : 2)} → ${r.com ? 'COM' : 'VLOC'} STBY`); }
      return true;
    }
    if ((/^NRST:/.test(v) && gns4.crsr) || /^WPT:/.test(v)) { _gnsDtoOpen(_gnsPicked()); return true; }
    return true;
  }
  return false;
}
function gnsRightKnob(outer, d) {
  const o = gns4.ovl;
  if (o === 'MENU' || o === 'PROC') { const n = (o === 'MENU' ? _gnsMenu().items : _gnsProcItems()).length; gns4.mrow = clamp(gns4.mrow + d, 0, n - 1); return; }
  if (o === 'DTO') {
    const t = gns4.dto; if (!t) return;
    if (outer) { if (!t.edit) { t.edit = true; t.buf = t.pick ? t.pick.id : t.buf; } t.pos = clamp(t.pos + d, 0, 5); return; }
    if (!t.edit) { t.edit = true; t.buf = ''; t.pos = 0; }
    const b = t.buf.padEnd(6, ' ').split(''), ci = GNS_CHARS.indexOf(b[t.pos]);
    b[t.pos] = GNS_CHARS[((ci < 0 ? 0 : ci) + d + GNS_CHARS.length) % GNS_CHARS.length];
    t.buf = b.join('').replace(/\s+$/, ''); return;
  }
  if (o === 'MSG') return;
  if (o === 'FPL') { gns4.crsr = true; gns4.row = Math.max(0, Math.min(_gnsRows() - 1, gns4.row + d)); return; }
  if (!gns4.crsr) {
    if (outer) { gns4.g = (gns4.g + d + GNS_GRP.length) % GNS_GRP.length; gns4.p = 0; }
    else { const n = GNS_PAGES[_gnsGrp()].length; gns4.p = (gns4.p + d + n) % n; }
    gns4.row = 0; return;
  }
  const v = gnsView();
  if (/^WPT:/.test(v)) {   // 가까운 순서대로 넘긴다
    const cat = GNS_CAT[_gnsPage()], near = gnsNearest(cat, 60), s = _gnsWptSel(cat);
    if (s) { const j = clamp(s.i + d, 0, near.length - 1); gns4.wsel[cat] = near[j].id; }
    return;
  }
  if (v === 'AUX:SETUP' && !outer) {
    if (gns4.row === 0) gns4.cdiSel = GNS_CDI_SEL[(GNS_CDI_SEL.indexOf(gns4.cdiSel) + d + GNS_CDI_SEL.length) % GNS_CDI_SEL.length];
    else gns4.mapUp = gns4.mapUp === 'NORTH' ? 'TRACK' : 'NORTH';
    _gnsSave(); return;
  }
  const n = _gnsRows(); if (n) gns4.row = clamp(gns4.row + d, 0, n - 1);
}

// ── 화면 조각 ──
function _gnsNavCom() {
  const W = S.wps || [], last = W.slice().reverse().find(w => w && /^RK/.test(w.ident || ''));
  const id = last ? last.ident : ((gnsNearest('APT', 1)[0] || {}).id || '');
  const out = { id, name: '', rows: [], locked: false };
  try {
    const a = (typeof AIRFIELD_INFO !== 'undefined' ? AIRFIELD_INFO : []).find(x => 'RK' + x.code === id);
    if (!a) return out;
    out.name = a.name;
    const ok = _aptInfoAvailable(id);
    if (!ok) { out.locked = true; return out; }
    const fr = (s, lo, hi) => (String(s || '').match(/\b1[01-3]\d\.\d{1,3}\b/g) || []).map(Number).filter(f => f >= lo && f <= hi);
    [['TWR', a.twr], ['GND', a.gnd], ['APP', String(a.app || '').replace(/^[^\d]*/, '')]].forEach(([k, s]) => fr(s, 118, 136.99).forEach(f => out.rows.push({ k, f, com: true })));
    [['VOR', a.vor], ['ILS', a.ils]].forEach(([k, s]) => fr(s, 108, 117.95).forEach(f => out.rows.push({ k, f, com: false })));
    out.rows = out.rows.filter((r, i, A) => A.findIndex(x => x.k === r.k && x.f === r.f) === i).slice(0, 8);
  } catch (e) { _swallow(e); }
  return out;
}
const _gRow = (k, val, cls = '') => `<div class="g4-r ${cls}"><em>${k}</em><b>${val}</b></div>`;
function _gnsStatus() {
  const grp = _gnsGrp(), n = GNS_PAGES[grp].length;
  let ann = '';
  try { if (navSuspended()) ann = 'SUSP'; else if (obsOn) ann = 'OBS'; } catch (e) { _swallow(e); }
  const sq = gns4.ovl ? `<span class="g4-ov">${gns4.ovl === 'DTO' ? 'D→' : gns4.ovl === 'MENU' ? 'MENU' : gns4.ovl}</span>`
    : `${grp} ${Array.from({ length: n }, (_, i) => `<i class="${i === gns4.p ? 'on' : ''}"></i>`).join('')}`;
  return `<div class="g4-st"><span class="g4-msg${gns4.msgNew ? ' new' : gns4.msgs.length ? '' : ' off'}">MSG</span><span class="g4-ann">${ann}</span>` +
    `${gns4.crsr ? '<span class="g4-crs">CRSR</span>' : ''}<span class="g4-pg">${sq}</span></div>`;
}
function _gnsDefNav(n) {
  let xtk = '__._', brg = '___';
  try {
    const w = S.wps[S.awp];
    if (w) { brg = _gM3(bearing(S.lat, S.lon, w.lat, w.lon)); const L = activeCourseLine(); if (L && navSrc === 'FMS') { const x = courseXtk(L); xtk = `${_gDis(Math.abs(x))}nm${Math.abs(x) < 0.005 ? '' : x > 0 ? ' R' : ' L'}`; } }
  } catch (e) { _swallow(e); }
  const from = (S.wps && S.fwp >= 0 && S.wps[S.fwp]) ? (S.wps[S.fwp].ident || '').slice(0, 6) : (S.awp >= 0 ? 'D→' : '');
  const cdi = n.dev === null ? '<div class="b2r-cdi g4-cdi off">CDI</div>' : `<div class="b2r-cdi g4-cdi"><i style="left:${(50 + n.dev * 45).toFixed(1)}%"></i></div>`;
  return `<div class="b2r-gnav g4-nav"><div class="b2r-gwpt">GPS&nbsp; ${from === 'D→' ? 'D→ ' : from ? escHtml(from) + ' → ' : ''}<b>${escHtml(n.wpt)}</b></div>${cdi}` +
    `<div class="g4-2c">${_gRow('DIS', n.dis + 'nm')}${_gRow('GS', n.gs + 'kt')}${_gRow('DTK', n.dtk + '°')}${_gRow('TRK', n.trk + '°')}` +
    `${_gRow('BRG', brg + '°')}${_gRow('ETE', n.ete)}</div>${_gRow('XTK', xtk, 'g4-xtk')}</div>`;
}
function _gnsList(title, rows, hdr) {
  const sel = gns4.crsr;
  let top = 0; const MAX = 8; if (rows.length > MAX) top = clamp((sel ? gns4.row : 0) - 3, 0, rows.length - MAX);
  const body = rows.slice(top, top + MAX).map((r, j) => `<div class="g4-li${sel && top + j === gns4.row ? ' cur' : ''}${r.cls ? ' ' + r.cls : ''}">${r.h}</div>`).join('');
  return `<div class="g4-list"><em class="g4-t">${title}</em>${hdr ? `<div class="g4-li g4-hd">${hdr}</div>` : ''}${body || '<div class="g4-li">NONE WITHIN RANGE</div>'}</div>`;
}
function _gnsPop(title, items, row) {
  return `<div class="g4-pop"><em class="g4-t">${title}</em>${items.map((it, i) => `<div class="g4-li${i === row ? ' cur' : ''}${it.f ? '' : ' dim'}">${escHtml(it.t)}</div>`).join('')}</div>`;
}
function _gnsBody(n) {
  const o = gns4.ovl;
  if (o === 'MENU') { const m = _gnsMenu(); const back = gns4.ovl; gns4.ovl = gns4.menuBack || null; const under = _gnsBody(n); gns4.ovl = back; return under + _gnsPop(m.title, m.items, gns4.mrow); }
  if (o === 'DTO') {
    const t = gns4.dto || { buf: '', pos: 0 }, c = _gnsDtoCand(), shown = (t.edit ? (c && c.id.startsWith(t.buf.trim()) ? c.id : t.buf) : (c ? c.id : t.buf)).padEnd(6, '_').slice(0, 6);
    const cells = shown.split('').map((ch, i) => `<span class="${t.edit && i === t.pos ? 'cur' : ''}${t.edit && i >= t.buf.length ? ' fill' : ''}">${ch === ' ' ? '_' : escHtml(ch)}</span>`).join('');
    const d = c ? distance(S.lat, S.lon, c.lat, c.lon) : NaN, b = c ? bearing(S.lat, S.lon, c.lat, c.lon) : NaN;
    const kind = c ? ({ APT: 'AIRPORT', VOR: 'VOR', NDB: 'NDB', INT: 'INTERSECTION', FPL: 'FLIGHT PLAN' }[c.cat] || c.cat) : '';
    return `<div class="g4-dto"><em class="g4-t">DIRECT TO</em><div class="g4-id">${cells}</div>` +
      `${_gRow('TYPE', c ? kind : '— —')}${_gRow('NAME', c ? escHtml(String(c.name || c.id).slice(0, 14)) + (c.freq ? ' ' + escHtml(c.freq) : '') : 'NOT IN DATABASE')}` +
      `<div class="g4-2c">${_gRow('BRG', c ? _gM3(b) + '°' : '___')}${_gRow('DIS', c ? _gDis(d) + 'nm' : '__._')}</div>` +
      `${_gRow('CRS', c ? _gM3(b) + '°' : '___')}<div class="g4-act${c ? '' : ' off'}">Activate?</div></div>`;
  }
  if (o === 'FPL') {
    const W = S.wps || [];
    const rows = W.map((w, i) => {
      const p = i > 0 ? W[i - 1] : null, dtk = p ? _gM3(bearing(p.lat, p.lon, w.lat, w.lon)) + '°' : '___', dis = p ? _gDis(distance(p.lat, p.lon, w.lat, w.lon)) : '';
      return { h: `<span>${i === S.awp ? '→' : '&nbsp;'}${escHtml((w.ident || 'WPT').slice(0, 7))}</span><span>${dtk}</span><span>${dis}</span>`, cls: i === S.awp ? 'act' : '' };
    });
    return _gnsList('ACTIVE FLIGHT PLAN', rows, '<span>WAYPOINT</span><span>DTK</span><span>DIS</span>');
  }
  if (o === 'PROC') {
    const s = gns4.sub;
    return _gnsPop(s ? `${s.apt} — ${s.kind === 'APP' ? 'APPROACH' : s.kind === 'STAR' ? 'ARRIVAL' : 'DEPARTURE'}` : 'PROCEDURES', _gnsProcItems(), gns4.mrow);
  }
  if (o === 'MSG') {
    const m = gns4.msgs.map(x => `<div class="g4-li">${escHtml(x.t)}</div>`).join('') || '<div class="g4-li">NO MESSAGES</div>';
    return `<div class="g4-list"><em class="g4-t">MESSAGES</em>${m}</div>`;
  }
  const v = gnsView();
  if (v === 'NAV:DEFAULT NAV') return _gnsDefNav(n);
  if (v === 'NAV:MAP') return '<canvas class="g4-map" data-gmap="1"></canvas>';
  if (v === 'NAV:NAV/COM') {
    const nc = _gnsNavCom();
    if (nc.locked) return `<div class="g4-list"><em class="g4-t">NAV/COM ${escHtml(nc.id)}</em><div class="g4-li">${escHtml(nc.name)} — 군 비행장 · 주파수 잠김</div></div>`;
    return _gnsList(`NAV/COM ${escHtml(nc.id)} ${escHtml(nc.name)}`, nc.rows.map(r => ({ h: `<span>${r.k}</span><span>${r.f.toFixed(r.com ? 3 : 2)}</span><span>${r.com ? 'COM' : 'VLOC'}</span>` })),
      gns4.crsr ? '<span>ENT → STBY</span>' : '');
  }
  if (v === 'NAV:POSITION') {
    let ll = ''; try { ll = sarFmtDdm(S.lat, S.lon); } catch (e) { _swallow(e); }
    const vr = gnsNearest('VOR', 1)[0], t = new Date();
    return `<div class="g4-pos"><em class="g4-t">PRESENT POSITION</em><div class="g4-ll">${escHtml(ll)}</div>` +
      `<div class="g4-2c">${_gRow('ALT', Math.round(S.alt || 0) + 'ft')}${_gRow('TRK', _gM3(_gTrk()) + '°')}${_gRow('GS', Math.round(_gGs()) + 'kt')}` +
      `${_gRow('UTC', `${String(t.getUTCHours()).padStart(2, '0')}:${String(t.getUTCMinutes()).padStart(2, '0')}:${String(t.getUTCSeconds()).padStart(2, '0')}`)}</div>` +
      (vr ? _gRow('REF VOR', `${escHtml(vr.id)} ${_gM3(bearing(vr.lat, vr.lon, S.lat, S.lon))}° FR ${_gDis(vr.d)}nm`) : '') + '</div>';
  }
  if (v === 'NAV:SATELLITE STATUS') {
    const m = Math.floor(Date.now() / 60000), prn = [2, 5, 7, 9, 12, 15, 17, 20, 24, 26, 29, 31];
    const bars = prn.map((p, i) => { const h = 35 + ((p * 37 + m * 11 + i * 7) % 60); return `<div class="g4-sb"><i style="height:${h}%"></i><span>${String(p).padStart(2, '0')}</span></div>`; }).join('');
    return `<div class="g4-sat"><em class="g4-t">SATELLITE STATUS</em><div class="g4-2c">${_gRow('STATE', '3D NAV')}${_gRow('EPE', '25ft')}${_gRow('HDOP', '0.9')}${_gRow('SATS', '12')}</div><div class="g4-bars">${bars}</div></div>`;
  }
  if (v === 'NAV:VERTICAL NAV') {
    const w = S.wps && S.wps[S.awp], tgt = w && Number.isFinite(w.vnavAlt) ? w.vnavAlt : null;
    let req = '____', ttd = '__:__';
    if (w && tgt !== null) {
      const d = distance(S.lat, S.lon, w.lat, w.lon), gs = _gGs();
      if (gs > 5 && d > 0.05) { const min = d / gs * 60, vs = (tgt - (S.alt || 0)) / min; req = `${vs >= 0 ? '+' : '−'}${Math.abs(Math.round(vs / 10) * 10)}`; const need = Math.abs((S.alt || 0) - tgt) / 500; ttd = _gHm(Math.max(0, min - need)); }
    }
    return `<div class="g4-pos"><em class="g4-t">VERTICAL NAV</em>${_gRow('TGT ALT', tgt !== null ? Math.round(tgt) + 'ft' : '_____ft')}${_gRow('AT WPT', w ? escHtml(w.ident || 'WPT') : '_____')}` +
      `${_gRow('VS TGT', '−500fpm')}${_gRow('VS REQ', req + 'fpm')}${_gRow('TIME TO VNAV', ttd)}<div class="g4-hint">VNAV 고도는 비행계획 지점 카드에서 넣는다</div></div>`;
  }
  if (/^WPT:/.test(v)) {
    const cat = GNS_CAT[_gnsPage()], s = _gnsWptSel(cat);
    if (!s) return `<div class="g4-pos"><em class="g4-t">${_gnsPage()}</em><div class="g4-li">NO DATA</div></div>`;
    let ll = ''; try { ll = sarFmtDdm(s.lat, s.lon); } catch (e) { ll = `${s.lat.toFixed(4)} ${s.lon.toFixed(4)}`; }
    return `<div class="g4-pos"><em class="g4-t">${_gnsPage()} ${s.i + 1}/${s.n}</em><div class="g4-wid${gns4.crsr ? ' cur' : ''}">${escHtml(s.id)}</div>` +
      `${_gRow('NAME', escHtml(String(s.name || s.id).slice(0, 16)))}${s.freq ? _gRow('FREQ', escHtml(s.freq)) : ''}<div class="g4-ll">${escHtml(ll)}</div>` +
      `<div class="g4-2c">${_gRow('BRG', _gM3(bearing(S.lat, S.lon, s.lat, s.lon)) + '°')}${_gRow('DIS', _gDis(s.d) + 'nm')}</div></div>`;
  }
  if (v === 'AUX:TRIP PLANNING') {
    const W = S.wps || [], last = W[W.length - 1];
    let dis = NaN; if (last && S.awp >= 0) { dis = distance(S.lat, S.lon, W[S.awp].lat, W[S.awp].lon); for (let i = S.awp + 1; i < W.length; i++) dis += distance(W[i - 1].lat, W[i - 1].lon, W[i].lat, W[i].lon); }
    const gs = _gGs(), ete = gs > 5 ? dis / gs * 60 : NaN, eta = Number.isFinite(ete) ? new Date(Date.now() + ete * 60000) : null;
    return `<div class="g4-pos"><em class="g4-t">TRIP PLANNING — P.POS → ${escHtml(last ? last.ident : '____')}</em>` +
      `${_gRow('DTK', last ? _gM3(bearing(S.lat, S.lon, last.lat, last.lon)) + '°' : '___')}${_gRow('DIS (FPL)', _gDis(dis) + 'nm')}${_gRow('GS', Math.round(gs) + 'kt')}` +
      `${_gRow('ETE', _gHm(ete))}${_gRow('ETA (UTC)', eta ? `${String(eta.getUTCHours()).padStart(2, '0')}:${String(eta.getUTCMinutes()).padStart(2, '0')}` : '__:__')}</div>`;
  }
  if (v === 'AUX:UTILITY') {
    let flt = 0; try { flt = _b206rFlt; } catch (e) { _swallow(e); }
    return `<div class="g4-pos"><em class="g4-t">UTILITY</em>${_gRow('FLIGHT TIMER', _gHm(flt / 60).replace(':', 'h') + 'm')}${_gRow('TRIP ODOM', gns4.odo.toFixed(1) + 'nm')}` +
      `${_gRow('MAX SPEED', Math.round(gns4.vmax) + 'kt')}</div>`;
  }
  if (v === 'AUX:SETUP') {
    const sc = gnsCdiScale(), cur = i => gns4.crsr && gns4.row === i ? ' cur' : '';
    return `<div class="g4-pos"><em class="g4-t">SETUP — CDI / MAP</em>${_gRow('SELECTED CDI', gns4.cdiSel === 'AUTO' ? 'AUTO' : gns4.cdiSel + 'nm', cur(0))}` +
      `${_gRow('SYSTEM CDI', sc.fs.toFixed(2) + 'nm ' + sc.mode)}${_gRow('MAP ORIENT', gns4.mapUp === 'NORTH' ? 'NORTH UP' : 'TRACK UP', cur(1))}` +
      `<div class="g4-hint">AUTO = ENR 5.0 · TERM 1.0 · APR 0.3NM (고른 값보다 넓어지지 않는다)</div></div>`;
  }
  if (/^NRST:/.test(v)) {
    const cat = GNS_CAT[_gnsPage().replace('NEAREST ', '')];
    const rows = gnsNearest(cat).map(x => ({ h: `<span>${escHtml(x.id)}</span><span>${_gM3(bearing(S.lat, S.lon, x.lat, x.lon))}°</span><span>${_gDis(x.d)}</span><span>${escHtml(cat === 'APT' ? String(x.name || '').slice(0, 4) : x.freq || '')}</span>` }));
    return _gnsList(_gnsPage(), rows, `<span>IDENT</span><span>BRG</span><span>DIS</span><span>${cat === 'APT' ? '' : 'FREQ'}</span>`);
  }
  return '';
}
// 26-b206radio.js 가 오른쪽 GPS 창에 넣는다
function gnsRightHtml(n) {
  let b = ''; try { b = _gnsBody(n); } catch (e) { _swallow(e); }
  // 지도는 GPS 창 끝까지(여백 없이) — 메뉴가 그 위에 뜰 수 있다
  const map = b.startsWith('<canvas class="g4-map"'), canvas = map ? b.slice(0, b.indexOf('</canvas>') + 9) : '';
  return `${canvas}<div class="g4-body">${map ? b.slice(canvas.length) : b}</div>${_gnsStatus()}`;
}

// ── 무빙맵 ──
function _gnsMapPaint(c) {
  const g = c.getContext('2d'), W = c.width, H = c.height, k = W / Math.max(1, c.clientWidth);
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.scale(k, k);
  const w = W / k, h = H / k, rng = GNS_RNG[gns4.rng], tu = gns4.mapUp === 'TRACK', trk = _gTrk();
  const cx = w * 0.42, cy = tu ? h * 0.7 : h * 0.5, R = tu ? h * 0.6 : Math.min(w * 0.8, h) * 0.42, ppn = R / rng, rot = tu ? -trk * D2R : 0;
  const cl = Math.cos(S.lat * D2R);
  const P = (la, lo) => { const x = (lo - S.lon) * 60 * cl * ppn, y = -(la - S.lat) * 60 * ppn; return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]; };
  const inView = ([x, y]) => x > -20 && x < w + 20 && y > -20 && y < h + 20;
  g.font = 'bold 11px Arial, sans-serif'; g.textBaseline = 'middle';
  // 거리 고리
  g.strokeStyle = '#1d4d1d'; g.lineWidth = 1; g.setLineDash([4, 4]); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke(); g.setLineDash([]);
  // 주변 표지 — 디클러터 단계: 0 모두 · 1 교차점 빼고 · 2 NDB · VOR 도 빼고 · 3 비행계획만
  const lim = rng * 1.6;
  const draw = (cat, fn) => _gnsDb(cat).forEach(x => { if (Math.abs(x.lat - S.lat) * 60 > lim || Math.abs(x.lon - S.lon) * 60 * cl > lim * 1.6) return; const p = P(x.lat, x.lon); if (inView(p)) fn(p, x); });
  if (gns4.dclr < 1 && rng <= 20) draw('INT', ([x, y], o) => { g.strokeStyle = '#8fd'; g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x + 4, y + 3); g.lineTo(x - 4, y + 3); g.closePath(); g.stroke(); if (rng <= 10) { g.fillStyle = '#8fd'; g.fillText(o.id, x + 6, y); } });
  if (gns4.dclr < 2) {
    draw('NDB', ([x, y], o) => { g.fillStyle = '#c9a'; for (let a = 0; a < 6.28; a += 0.8) g.fillRect(x + Math.cos(a) * 5 - 1, y + Math.sin(a) * 5 - 1, 2, 2); g.fillText(o.id, x + 7, y); });
    draw('VOR', ([x, y], o) => { g.strokeStyle = '#4cf'; g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * 6, y + Math.sin(a) * 6); } g.stroke(); g.fillStyle = '#4cf'; g.fillText(o.id, x + 8, y); });
  }
  if (gns4.dclr < 3) draw('APT', ([x, y], o) => { g.strokeStyle = '#ccc'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 5, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x + 7, y); g.stroke(); g.lineWidth = 1; g.fillStyle = '#ddd'; g.fillText(o.id, x + 8, y - 7); });
  // 비행계획 — 지난 구간 흰색 · 활성 구간 자홍색
  const Wp = S.wps || [];
  const leg = i => { g.beginPath(); fplLegPts(Wp, i).forEach(([la, lo], j) => { const [x, y] = P(la, lo); j ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };   // 아크 다리는 원호로
  for (let i = 1; i < Wp.length; i++) {
    if (i === S.awp) continue;
    g.strokeStyle = '#e8e8e8'; g.lineWidth = 1.5; leg(i);
  }
  const aw = Wp[S.awp];
  if (aw && aw.arc && S.awp > 0 && S.fwp === S.awp - 1) { g.strokeStyle = '#f0f'; g.lineWidth = 3; leg(S.awp); g.lineWidth = 1; }
  else if (aw) {
    let a;
    if (S.fwp >= 0 && Wp[S.fwp]) a = P(Wp[S.fwp].lat, Wp[S.fwp].lon);
    else { const d = distance(S.lat, S.lon, aw.lat, aw.lon), crs = Number.isFinite(aw.inCrs) && !obsOn ? toTrue(aw.inCrs) : S.crs; const q = destPoint(aw.lat, aw.lon, normA(crs + 180), Math.max(d, 0.2)); a = P(q[0], q[1]); }
    const b = P(aw.lat, aw.lon);
    g.strokeStyle = '#f0f'; g.lineWidth = 3; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.lineWidth = 1;
  }
  Wp.forEach((x, i) => {
    const [px, py] = P(x.lat, x.lon); if (!inView([px, py])) return;
    g.fillStyle = i === S.awp ? '#f0f' : '#fff'; g.fillRect(px - 3, py - 3, 6, 6);
    const t = (x.ident || 'WPT').slice(0, 7), tw = g.measureText(t).width;
    g.fillStyle = '#000'; g.fillRect(px + 6, py - 16, tw + 6, 13); g.strokeStyle = i === S.awp ? '#f0f' : '#fff'; g.strokeRect(px + 6, py - 16, tw + 6, 13);
    g.fillStyle = i === S.awp ? '#f0f' : '#fff'; g.fillText(t, px + 9, py - 9);
  });
  // 자기 항공기 — 기수 방향으로
  g.save(); g.translate(cx, cy); g.rotate(tu ? 0 : trk * D2R);
  g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(0, -10); g.lineTo(2, -3); g.lineTo(9, 2); g.lineTo(9, 4); g.lineTo(2, 2); g.lineTo(1.5, 7); g.lineTo(4, 9); g.lineTo(4, 10.5); g.lineTo(0, 9.5);
  g.lineTo(-4, 10.5); g.lineTo(-4, 9); g.lineTo(-1.5, 7); g.lineTo(-2, 2); g.lineTo(-9, 4); g.lineTo(-9, 2); g.lineTo(-2, -3); g.closePath(); g.fill(); g.stroke();
  g.restore();
  // 북쪽 표시(트랙 위일 때) · 방향 · 거리 · 디클러터
  g.fillStyle = '#3ef'; g.textAlign = 'left';
  g.fillText(tu ? 'TRK UP' : 'NORTH UP', 6, 10);
  if (tu) { const a = -trk * D2R; g.fillText('N', cx + Math.sin(a) * (R + 12) - 4, cy - Math.cos(a) * (R + 12)); }
  g.fillText(`${rng < 1 ? rng.toFixed(1) : rng}nm`, 6, h - 10);
  if (gns4.dclr) g.fillText(`DCLTR ${gns4.dclr}`, 6, 24);
  // 오른쪽 자료 칸 — 실기처럼 넷
  const n = _gnsNav(), fx = w - 78;
  g.fillStyle = 'rgba(0,0,0,0.8)'; g.fillRect(fx - 4, 0, 82, h); g.strokeStyle = '#333'; g.beginPath(); g.moveTo(fx - 4, 0); g.lineTo(fx - 4, h); g.stroke();
  [['DIS', n.dis + 'nm'], ['DTK', n.dtk + '°'], ['GS', n.gs + 'kt'], ['ETE', n.ete]].forEach(([k2, v], i) => {
    g.fillStyle = '#9aa'; g.font = '10px Arial, sans-serif'; g.fillText(k2, fx, 12 + i * 34);
    g.fillStyle = '#f6f'; g.font = 'bold 14px Arial, sans-serif'; g.fillText(v, fx, 27 + i * 34);
  });
}
function gnsMapDraw() {
  document.querySelectorAll('#b206rad canvas[data-gmap]').forEach(c => {
    if (!canvasFit(c, { min: 20 })) return;
    try { _gnsMapPaint(c); } catch (e) { _swallow(e); }
  });
}
// 26-b206radio.js 가 화면을 새로 넣은 뒤 부른다 — 지도를 바로 그리고 누름 시간을 재는 손잡이를 단다
function gnsAfterRender(scr) {
  const host = document.getElementById('b206rad');
  if (host && !host.dataset.g4) {
    host.dataset.g4 = '1';
    host.addEventListener('pointerdown', e => { const b = e.target.closest('[data-act2]'); _gnsDown = b ? { a: b.dataset.act2, t: performance.now() } : null; }, true);
  }
  if (scr && scr.querySelector('canvas[data-gmap]')) gnsMapDraw();
}
// 지도 · 누적 거리 · 알림
let _gnsT = 0, _gnsPrev = { mode: '', susp: false, vnav: false };
setInterval(() => {
  if (!acIs('b206')) return;
  const now = performance.now(), dt = _gnsT ? (now - _gnsT) / 1000 : 0; _gnsT = now;
  try {
    if (S.running && dt > 0 && dt < 2) { gns4.odo += _gGs() * dt * (simSpeed || 1) / 3600; gns4.vmax = Math.max(gns4.vmax, _gGs()); }
    const sc = gnsCdiScale();
    if (_gnsPrev.mode && sc.mode !== _gnsPrev.mode) gnsMsg(`CDI SCALE ${sc.mode} ${sc.mode === 'ENR' ? '5.0' : sc.mode === 'TERM' ? '1.0' : '0.3'}NM`);
    _gnsPrev.mode = sc.mode;
    const su = navSuspended(); if (su && !_gnsPrev.susp) gnsMsg('WAYPOINT SEQUENCING SUSPENDED (SUSP)'); _gnsPrev.susp = su;
    const w = S.wps && S.wps[S.awp]; let vn = false;
    if (w && Number.isFinite(w.vnavAlt) && _gGs() > 5) { const min = distance(S.lat, S.lon, w.lat, w.lon) / _gGs() * 60, need = ((S.alt || 0) - w.vnavAlt) / 500; vn = need > 0 && min - need < 1 && min - need > 0; }
    if (vn && !_gnsPrev.vnav) gnsMsg('APPROACHING VNAV PROFILE'); _gnsPrev.vnav = vn;
  } catch (e) { _swallow(e); }
  if (gnsView() === 'NAV:MAP' && b206r.gns.on && b206r.gns.page !== 'BOOT') gnsMapDraw();
}, 250);
// D→ 식별부호 — 자판으로도 친다(하부 콘솔이 보일 때만)
appKeyOn('win', e => {
  if (gns4.ovl !== 'DTO' || !gns4.dto) return;
  const host = document.getElementById('b206rad'); if (!host || !host.offsetParent) return;
  if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '')) return;
  const k = e.key || '';
  if (/^[a-z0-9]$/i.test(k)) _gnsDtoType(k.toUpperCase());
  else if (k === 'Backspace') { const d = gns4.dto; if (!d.edit) { d.edit = true; d.buf = ''; } d.buf = d.buf.slice(0, -1); d.pos = Math.max(0, d.buf.length); }
  else if (k === 'Enter') { gnsKey('gns:ent'); }
  else if (k === 'Escape') { gns4.ovl = null; gns4.dto = null; }
  else return;
  e.preventDefault(); e.stopImmediatePropagation();
  try { b206rRender(); } catch (er) { _swallow(er); }
});
