'use strict';
// ══════════════════════════════════════════════════════
// 55b-fplx.js — CDU 비행계획 확장(KUH-1CG FLM 7.16 Flight Plan · 7.16.2 Map Pointer · 7.16.15 VNAV)
//   지도 포인터(18-system.js knobPtr — CDU 왼쪽 노브 · 조이스틱 · 지도 누름 · 아래 터치패드가 같은 포인터 하나)
//     Create WPT(USRnn) · Insert in FPL(목적지 앞에) · D→ · Set SAR Ref(넣고 SAR 화면) · Info
//   FPL OPTIONS — Show On Map · Map Pointer · VNAV/VSD · Parallel Track · Hold at P.POS · SAR Pattern · Invert · Standby
//   SAR 패턴 — EXPAND · SECTOR · LADDER(기준 지점 뒤에 끼운다 · 꼭짓점 셈은 55-sar-pattern.js sarPatVerts 하나) ·
//     HOLD(기준 지점의 홀딩 · 06-nav.js 홀딩과 같은 것) · PARALLEL(활성 레그를 옮겨 난다 · 01b-state-nav.js navPtk)
//   VNAV 제약 — 지점마다 AT · ABOVE · BELOW · NONE(05-gps.js vnavCalc) · VSD 는 55c-vsd.js
//   지도: USR 네모(호박색) · SAR 지점(초록) · 칵핏 MFD 지도에도 포인터 · USR · SAR
// ══════════════════════════════════════════════════════
const FPX_MAX = 100;                                   // 비행계획 지점 상한(FLM — 'Flight plan is full')
const FPX_SAR_TYPES = ['EXPAND', 'SECTOR', 'LADDER', 'HOLD', 'PARALLEL'];
const fpx = {
  seq: 1, usr: [], stby: [], ref: -1, vi: -1, num: '', vsdMode: 'AUTO',
  sar: { type: 'EXPAND', R: 5, S: 1.5, W: 5, L: 3, dir: 'R', crs: 360, A: 60, slip: 0, drD: 0, drB: 360,
         hDir: 'R', hCrs: 316, hLeg: 1.8, pDir: 'R', pNm: 3 },
};
try {
  const v = lsJson('fplX', null);
  if (v) {
    ['seq', 'vsdMode'].forEach(k => { if (v[k] != null) fpx[k] = v[k]; });
    if (Array.isArray(v.usr)) fpx.usr = v.usr;
    if (Array.isArray(v.stby)) fpx.stby = v.stby;
    if (v.sar) Object.assign(fpx.sar, v.sar);
    if (v.ptk) { navPtk.dir = v.ptk.dir === 'L' ? 'L' : 'R'; navPtk.nm = clamp(+v.ptk.nm || 3, 1, 50); }
  }
} catch (e) { _swallow(e); }
function _fpxSave() { lsSetJson('fplX', { seq: fpx.seq, usr: fpx.usr, stby: fpx.stby, sar: fpx.sar, vsdMode: fpx.vsdMode, ptk: { dir: navPtk.dir, nm: navPtk.nm } }); }
function _fpxMsg(t, kind = 'info') { try { uiToast(t, kind, 2500); } catch (e) { _swallow(e); } }
// 비행계획을 고치는 동안 활성 · 직전 지점을 '그 지점 그대로' 따라간다(끼우고 빼면 번호가 밀린다)
function _fpxEdit(fn) {
  const a = S.wps[S.awp] || null, f = S.wps[S.fwp] || null, a0 = S.awp;
  fn();
  S.awp = a ? S.wps.indexOf(a) : -1; S.fwp = f ? S.wps.indexOf(f) : -1;
  if (a && S.awp < 0 && S.wps.length) { S.fwp = -1; selectWP(clamp(a0, 0, S.wps.length - 1)); }
  else if (!a && S.wps.length && S.awp < 0) selectWP(0);
  updateWpMarkers(); updateNav(); _fplPersist();
}

// ── 지도 포인터 ──
function fpxPtrLL() { if (!knobPtr.on) return null; const ll = _knobPtrLatLng(); return { lat: ll.lat, lon: ll.lng }; }
function fpxPtrOn() { if (!knobPtr.on) knobPtrToggle(); }
// 조이스틱 · 글쇠 · 화면 화살표 — 꺼져 있으면 켜고 시작한다
function fpxPtrSlew(sx, sy) { if (!knobPtr.on) { knobPtrToggle(); return; } knobPtrMove(sx, sy); try { cduKnobSync(); } catch (e) { _swallow(e); } }
// 지도를 누르면 포인터가 그 자리로(포인터가 켜져 있을 때 · 줄자를 쓰는 동안은 줄자가 받는다)
leafMap.on('click', e => { if (knobPtr.on && !_rulerOn) knobPtrSetLL(e.latlng.lat, e.latlng.lng); });
// 지도를 옮기거나 T-CUT(VSD)으로 크기가 바뀌면 포인터 + 를 다시 놓는다(지점은 그대로)
leafMap.on('move resize', () => { if (knobPtr.on) knobPtrDraw(); });

// ── 사용자 지점(USRnn — 최대 20 · 6자) ──
function fpxUsrCreate() {
  const p = fpxPtrLL(); if (!p) { _fpxMsg('MAP POINTER OFF — 포인터를 먼저 켜세요', 'warn'); return null; }
  const u = { ident: 'USR' + String(fpx.seq).padStart(2, '0'), lat: +p.lat.toFixed(6), lon: +p.lon.toFixed(6), usr: true };
  fpx.seq = fpx.seq % 99 + 1;
  fpx.usr = fpx.usr.filter(x => x.ident !== u.ident); fpx.usr.push(u);
  if (fpx.usr.length > 20) fpx.usr.shift();
  _fpxSave(); updateWpMarkers();
  _fpxMsg(`${u.ident} 만듦 — ${decToDMS(u.lat, true)} ${decToDMS(u.lon, false)}`, 'ok');
  if (fpMode === 'PTR') fpRender();
  return u;
}
// 포인터 자리의 사용자 지점 — 마지막 것이 0.2 NM 안이면 그것을 다시 쓴다(같은 자리에 여럿 만들지 않게)
function _fpxPtrUsr() {
  const p = fpxPtrLL(); if (!p) { _fpxMsg('MAP POINTER OFF — 포인터를 먼저 켜세요', 'warn'); return null; }
  const last = fpx.usr[fpx.usr.length - 1];
  return last && distance(last.lat, last.lon, p.lat, p.lon) < 0.2 ? last : fpxUsrCreate();
}
// 비행계획에 넣는다 — 이미 있으면 그 줄을 고르고, 없으면 목적지 앞(FLM: 마지막 지점 바로 앞)에. 활성 지점 자리에 들어가면 그것이 활성이 된다
function fpxUsrToFpl(u, sarAfter) {
  if (!u) return -1;
  let i = S.wps.findIndex(w => w.usr && w.ident === u.ident);
  if (i < 0) {
    if (S.wps.length >= FPX_MAX) { _fpxMsg('Flight plan is full. Remove unnecessary Waypoints', 'warn'); return -1; }
    i = Math.min(S.wps.length, Math.max(1, S.wps.length - 1));
    const a0 = S.awp, w = { ident: u.ident, lat: u.lat, lon: u.lon, usr: true };
    _fpxEdit(() => S.wps.splice(i, 0, w));
    if (i === a0) {   // 활성 레그 안에 끼웠다 — 새 지점으로 간다
      S.awp = i; S.fwp = i > 0 ? i - 1 : -1; S.dtoLive = false;
      if (!obsOn) S.crs = bearing(S.lat, S.lon, w.lat, w.lon);
      updateWpMarkers(); updateNav(); _fplPersist();
    }
  }
  fpWptIdx = i;
  if (sarAfter) { fpx.ref = i; fpx.sar.crs = fpxDefCrs(i); fpGo('FSAR'); }
  else fpGo('LIST');
  return i;
}
function fpxUsrInsert(sarAfter) { return fpxUsrToFpl(_fpxPtrUsr(), sarAfter); }
function fpxPtrDirect() { const i = fpxUsrInsert(false); if (i >= 0) { fpWptIdx = i; fpWptDirect(); } }
function fpxPtrInfo() {
  const i = knobPtr.on ? knobPtrInfo() : null;
  if (!i) { _fpxMsg('MAP POINTER OFF', 'warn'); return; }
  _fpxMsg(`POINTER ${i.id ? i.id + ' · ' : ''}BRG ${String(Math.round(toMag(i.brg)) || 360).padStart(3, '0')}°M / ${i.dis.toFixed(1)} NM`);
}
function fpxUsrPick(k) { const u = fpx.usr.find(x => x.ident === k); if (u) fpxUsrToFpl(u, false); }
function fpxUsrDel(k) { fpx.usr = fpx.usr.filter(x => x.ident !== k); _fpxSave(); updateWpMarkers(); fpRender(); }
// 기본 FIX COURSE(°M) — 기준 지점으로 들어오는 레그의 DTK(첫 지점이면 첫 레그)
function fpxDefCrs(i) {
  const w = S.wps;
  if (w.length > 1 && i >= 0 && i < w.length) {
    const a = w[i > 0 ? i - 1 : 0], b = w[i > 0 ? i : 1];
    if (distance(a.lat, a.lon, b.lat, b.lon) > 0.05) return Math.round(toMag(bearing(a.lat, a.lon, b.lat, b.lon))) || 360;
  }
  return Math.round(toMag(S.hdg || 0)) || 360;
}

// ── SAR 패턴 ──
// 꼭짓점(기준 지점 · 표류 포함) — { tag, pts:[{lat,lon,ident}], len } · 화면 미리보기와 만들기가 같이 쓴다
function fpxSarBuild(o = fpx.sar, ref = S.wps[fpx.ref]) {
  if (!ref || o.type === 'HOLD' || o.type === 'PARALLEL') return null;
  const T = toTrue(o.crs), c = o.drD > 0 ? _spatAt(ref, toTrue(o.drB), o.drD) : { lat: ref.lat, lon: ref.lon };
  const mir = (Tm, m) => m ? (p, b, nm) => _spatAt(p, 2 * Tm - b, nm) : _spatAt;   // 왼쪽 선회 = 첫 침로 축으로 뒤집기
  let tag, v;
  if (o.type === 'EXPAND') {
    tag = 'EXP';   // 다리 S · S · 2S · 2S … 2R 까지(최대 24)
    v = sarPatVerts('ES', c, T, { S: o.S, n: clamp(2 * Math.floor(2 * o.R / o.S + 1e-9), 2, 24) }, mir(T, o.dir === 'L'));
  } else if (o.type === 'LADDER') {
    tag = 'LAD';   // 폭(W) 다리를 FIX COURSE 의 오른쪽(왼쪽)으로 · 간격 S 씩 FIX COURSE 로 나아가며 LENGTH 까지(최대 12 줄)
    const Tt = normA(T + (o.dir === 'L' ? -90 : 90));
    v = sarPatVerts('PS', c, Tt, { L: o.W, S: o.S, n: clamp(Math.floor(o.L / o.S + 1e-9) + 1, 1, 12) }, mir(Tt, o.dir !== 'L'));
  } else {
    tag = 'SEC';   // 120° 마다 R 나가 ANGLE 만큼 돌고 가운데로 · 세 번
    const Tb = normA(T + o.slip);
    v = sarPatVerts('SEC', c, Tb, { R: o.R, A: o.A }, mir(Tb, o.dir === 'L'));
  }
  const drift = o.drD > 0, pts = (drift ? v : v.slice(1)).map((p, k) => ({ lat: +p.lat.toFixed(6), lon: +p.lon.toFixed(6), ident: tag + String(drift ? k : k + 1).padStart(2, '0') }));
  let len = 0, q = ref; pts.forEach(p => { len += distance(q.lat, q.lon, p.lat, p.lon); q = p; });
  return { tag, pts, len };
}
function fpxSarGen() {
  const ref = S.wps[fpx.ref], o = fpx.sar;
  if (!ref) { _fpxMsg('SAR REF 없음 — 기준 지점을 고르세요', 'warn'); return 0; }
  if (o.type === 'HOLD') {
    ref.hold = { dir: o.hDir, crs: toTrue(o.hCrs), legType: 'DIST', legVal: o.hLeg, sar: true };
    holdExit(); updateHoldLine(); updateNav(); _fplPersist(); updateWpMarkers();
    _fpxMsg(`HOLD AT ${ref.ident} — INBD ${String(o.hCrs).padStart(3, '0')}°M ${o.hDir === 'L' ? 'LEFT' : 'RIGHT'} · ${o.hLeg} NM`, 'ok');
    return 1;
  }
  if (o.type === 'PARALLEL') { fpxPtkSet(true); return 1; }
  const b = fpxSarBuild(); if (!b || !b.pts.length) { _fpxMsg('패턴을 만들 수 없습니다 — 값을 확인하세요', 'warn'); return 0; }
  const old = S.wps.filter(w => w.sarGen).length;
  if (S.wps.length - old + b.pts.length > FPX_MAX) { _fpxMsg('Flight plan is full. Remove unnecessary Waypoints', 'warn'); return 0; }
  _fpxEdit(() => {
    for (let k = S.wps.length - 1; k >= 0; k--) if (S.wps[k].sarGen) S.wps.splice(k, 1);
    S.wps.splice(S.wps.indexOf(ref) + 1, 0, ...b.pts.map(p => ({ ident: p.ident, lat: p.lat, lon: p.lon, phase: 'SAR', sarGen: true })));
  });
  fpx.ref = S.wps.indexOf(ref);
  _fpxMsg(`${o.type} PATTERN GENERATED (${b.pts.length} WPTs) AT ${ref.ident} — ${b.len.toFixed(1)} NM`, 'ok');
  try { fdrNote(`CDU SAR ${o.type} — ${ref.ident} · ${b.pts.length} 지점 · ${b.len.toFixed(1)}NM`); } catch (e) { _swallow(e); }
  return b.pts.length;
}
// 평행 항로 켜기 · 끄기
function fpxPtkSet(on) {
  navPtk.on = !!on; navPtk.dir = fpx.sar.pDir; navPtk.nm = fpx.sar.pNm; _fpxSave();
  updateNav(); updateWpMarkers();
  _fpxMsg(on ? `PARALLEL TRACK ACTIVE: ${navPtk.dir === 'L' ? 'LEFT' : 'RIGHT'} ${navPtk.nm} NM` : 'PARALLEL TRACK OFF', on ? 'ok' : 'info');
}
function fpxPtkToggle() { if (navPtk.on) fpxPtkSet(false); else { fpx.sar.type = 'PARALLEL'; fpxSarOpen(); } }
function fpxSarOpen(i) {
  if (Number.isFinite(i)) fpx.ref = i;
  if (!(fpx.ref >= 0 && fpx.ref < S.wps.length)) fpx.ref = S.awp >= 0 ? S.awp : S.wps.length - 1;
  if (fpx.ref >= 0) fpx.sar.crs = fpxDefCrs(fpx.ref);
  fpx.num = ''; fpGo('FSAR');
}
// SAR · VNAV 화면의 값 — −/+ 단추 · 값을 누르면 아래 숫자판으로 친다
const FPX_F = {
  R: ['RADIUS', 'NM', 0.1, 99.9, 0.5], S: ['TRK SPACE', 'NM', 0.1, 9.9, 0.5], W: ['WIDTH', 'NM', 0.1, 99.9, 0.5],
  L: ['LENGTH', 'NM', 0.1, 99.9, 0.5], crs: ['FIX COURSE', '°M', 1, 360, 15, 1], A: ['SECTOR ANGLE', '°', 30, 150, 10],
  slip: ['SLIP ANGLE', '°', -180, 180, 10, 2], drD: ['DRIFT DIST', 'NM', 0, 9.9, 0.5], drB: ['DRIFT DIR (SET)', '°M', 1, 360, 15, 1],
  hCrs: ['INBD COURSE', '°M', 1, 360, 15, 1], hLeg: ['LEG DIST', 'NM', 0.5, 20, 0.5], pNm: ['OFFSET DIST', 'NM', 1, 50, 1],
};
function _fpxVal(k, v) {
  const f = FPX_F[k];
  if (f[5] === 1) return ((Math.round(v) % 360) + 360) % 360 || 360;   // 방위 1~360
  if (f[5] === 2) return normAS(Math.round(v));                           // 미끄럼 ±180
  return clamp(Math.round(v * 10) / 10, f[2], f[3]);
}
function fpxSarAdj(k, d) { const f = FPX_F[k]; fpx.sar[k] = _fpxVal(k, (+fpx.sar[k] || 0) + d * f[4]); _fpxSave(); fpRender(); }
function fpxSarSet(k, v) {
  if (k === 'type' && FPX_SAR_TYPES.includes(v)) fpx.sar.type = v;
  else if (['dir', 'hDir', 'pDir'].includes(k)) fpx.sar[k] = fpx.sar[k] === 'L' ? 'R' : 'L';
  else if (k === 'ref') { const n = S.wps.length; if (n) { fpx.ref = ((fpx.ref + v) % n + n) % n; fpx.sar.crs = fpxDefCrs(fpx.ref); } }
  fpx.num = ''; _fpxSave(); fpRender();
}
function fpxNum(k) { fpx.num = fpx.num === k ? '' : k; fpInputBuf = ''; fpRender(); }
function fpxNumEnt() {
  const k = fpx.num, v = parseFloat(fpInputBuf);
  if (!k) return;
  if (k === 'valt') {
    const wp = S.wps[fpx.vi];
    if (wp) { if (fpInputBuf.trim() === '') delete wp.vnavAlt; else if (isNaN(v) || v < -1000 || v > 45000) { uiAlert('고도 범위: -1000 ~ 45000 ft'); return; } else { wp.vnavAlt = Math.round(v); vnavActive = true; } }
    _fplPersist();
  } else {
    const f = FPX_F[k];
    if (isNaN(v) || v < f[2] || v > f[3]) { uiAlert(`${f[0]} 범위: ${f[2]} ~ ${f[3]}${f[1]}`); return; }
    fpx.sar[k] = _fpxVal(k, v); _fpxSave();
  }
  fpx.num = ''; fpInputBuf = ''; fpRender();
}
// FSAR 화면이 열려 있는 동안 지도에 패턴을 미리 그린다(초록 점선 · 기준 지점에서)
let _fpxPrev = null;
function _fpxPreview(on) {
  try {
    if (_fpxPrev) { leafMap.removeLayer(_fpxPrev); _fpxPrev = null; }
    const b = on ? fpxSarBuild() : null, ref = S.wps[fpx.ref];
    if (!b || !ref) return;
    _fpxPrev = L.polyline([[ref.lat, ref.lon]].concat(b.pts.map(p => [p.lat, p.lon])), { color: '#2fbf5a', weight: 2, dashArray: '5 5', interactive: false }).addTo(leafMap);
  } catch (e) { _swallow(e); }
}

// ── OPTIONS ──
function fpxShowMap() {
  const ll = S.wps.map(w => [w.lat, w.lon]).concat(fpx.usr.map(u => [u.lat, u.lon]));
  if (!ll.length) { _fpxMsg('비행계획이 비어 있습니다', 'warn'); return; }
  try {
    if (followMode) toggleFollow();
    if (ll.length === 1) leafMap.setView(ll[0], Math.max(11, leafMap.getZoom()), { animate: false });
    else leafMap.fitBounds(L.latLngBounds(ll), { padding: [30, 30], animate: false });
  } catch (e) { _swallow(e); }
}
// 지금 자리에 홀딩(PPn) — 활성 지점 자리에 끼워 D→ · 인바운드는 지금 기수 · 다리 길이 · 선회 방향은 SAR HOLD 값 · 이어서 홀딩 화면에서 고친다
function fpxHoldPpos() {
  if (S.wps.length >= FPX_MAX) { _fpxMsg('Flight plan is full. Remove unnecessary Waypoints', 'warn'); return; }
  const n = S.wps.filter(w => /^PP\d*$/.test(w.ident)).length + 1, i = S.awp >= 0 ? S.awp : S.wps.length;
  const w = { ident: 'PP' + n, lat: +S.lat.toFixed(6), lon: +S.lon.toFixed(6),
              hold: { dir: fpx.sar.hDir, crs: S.hdg || 0, legType: 'DIST', legVal: fpx.sar.hLeg } };
  _fpxEdit(() => S.wps.splice(i, 0, w));
  fpWptIdx = i; fpWptDirect();
  fpHoldOpen(i);
}
// 비행계획 뒤집기 — 활성 지점은 그대로 두고 지금 자리에서 그리로(D→) · DME 아크는 다음 지점으로 옮기고 돌아가는 방향을 바꾼다
function fpxInvert() {
  const n = S.wps.length; if (n < 2) return;
  const a = S.wps[S.awp] || null, arcs = S.wps.map(w => w.arc);
  S.wps.reverse();
  S.wps.forEach((w, j) => { const r = j > 0 ? arcs[n - j] : null; delete w.inCrs; if (r) w.arc = Object.assign({}, r, { dir: r.dir === 'L' ? 'R' : 'L' }); else delete w.arc; });
  if (a) { fpWptIdx = S.wps.indexOf(a); fpWptDirect(); } else { updateWpMarkers(); updateNav(); fpGo('LIST'); }
  _fpxMsg('ACTIVE FLIGHT PLAN INVERTED', 'ok');
}
function fpxStbyCopy() { fpx.stby = JSON.parse(JSON.stringify(S.wps)); _fpxSave(); _fpxMsg(`COPIED ACTIVE FPL TO STANDBY (${fpx.stby.length})`, 'ok'); fpRender(); }
function fpxStbyActivate() {
  if (!fpx.stby.length) { _fpxMsg('STANDBY FLIGHT PLAN EMPTY', 'warn'); return; }
  const cur = JSON.parse(JSON.stringify(S.wps));
  S.wps = fpx.stby; fpx.stby = cur; S.awp = -1; S.fwp = -1; S.dtoLive = false; _fpxSave();
  selectWP(Math.min(1, S.wps.length - 1));
  fpGo('LIST'); _fpxMsg('STANDBY FLIGHT PLAN ACTIVATED', 'ok');
}
// SAR 로 만든 지점 · SAR 홀딩 · 평행 항로를 모두 지운다
function fpxPatDel() {
  _fpxEdit(() => { for (let k = S.wps.length - 1; k >= 0; k--) if (S.wps[k].sarGen) S.wps.splice(k, 1); });
  let h = false; S.wps.forEach(w => { if (w.hold && w.hold.sar) { delete w.hold; h = true; } });
  if (h) { holdExit(); updateHoldLine(); }
  if (navPtk.on) { navPtk.on = false; updateNav(); }
  updateWpMarkers(); fpRender(); _fpxMsg('CLEARED SAR/HOLD PATTERNS', 'ok');
}

// ── VNAV ──
function fpxVnavOpen(i) { fpx.vi = Number.isFinite(i) ? i : (fpWptIdx >= 0 ? fpWptIdx : S.awp); fpx.num = ''; fpGo('VNAV'); }
function fpxVnavSet(k, d) {
  const wp = S.wps[fpx.vi];
  if (k === 'wp') { const n = S.wps.length; if (n) fpx.vi = ((fpx.vi + d) % n + n) % n; }
  else if (k === 'alt' && wp) { wp.vnavAlt = clamp((Number.isFinite(wp.vnavAlt) ? Math.round(wp.vnavAlt / 500) * 500 : 3000) + (Number.isFinite(wp.vnavAlt) ? d * 500 : 0), 500, 15000); vnavActive = true; }
  else if (k === 'con' && wp) { const C = ['AT', 'ABOVE', 'BELOW', 'NONE']; wp.vnavCon = C[(C.indexOf(wp.vnavCon || 'AT') + 1) % 4]; if (wp.vnavCon === 'AT') delete wp.vnavCon; }
  else if (k === 'fpa') vnavAngle = clamp(Math.round((vnavAngle + d * 0.5) * 10) / 10, -6, -1);
  else if (k === 'on') vnavActive = !vnavActive;
  else if (k === 'vsd') toggleTcut();
  else if (k === 'mode') vsdModeCycle();
  fpx.num = ''; _fplPersist(); updateWpMarkers(); fpRender();
}
function vsdModeCycle() { const M = ['AUTO', 'FPL', 'TRK']; fpx.vsdMode = M[(M.indexOf(fpx.vsdMode) + 1) % 3]; _fpxSave(); try { updateTerrainCut(); } catch (e) { _swallow(e); } if (fpMode === 'VNAV') fpRender(); }
function vsdOn() { const w = document.getElementById('map-wrap'); return !!w && !w.classList.contains('tcut-off'); }

// ── 화면(06-nav.js fpRender 의 'fpMode' 걸이) ──
const _fpxB = (lbl, act, arg, on, sub, wide) =>
  `<div data-act="${act}"${arg !== undefined ? ` data-arg='${arg}'` : ''} style="padding:6px 4px;border-radius:5px;cursor:pointer;text-align:center;` +
  `border:1px solid ${on ? '#00e5ff' : '#2a5a7a'};background:${on ? '#00303a' : '#0a1620'};${wide ? 'grid-column:1 / -1;' : ''}">` +
  `<div style="color:${on ? '#00e5ff' : '#cfe6f5'};font-size:11px;font-weight:bold;letter-spacing:0.3px;white-space:pre-line;">${lbl}</div>` +
  (sub ? `<div style="color:#5a7484;font-size:8px;margin-top:1px;">${sub}</div>` : '') + `</div>`;
// −/+ 가 붙은 값 줄(값을 누르면 숫자판)
const _fpxRow = (lbl, val, dec, inc, numK, edit) =>
  `<div style="display:flex;align-items:center;gap:4px;padding:4px 6px;margin-top:3px;border:1px solid ${edit ? '#00e5ff' : '#1d2f3c'};border-radius:5px;background:#0b141b;">` +
  `<div ${numK ? `data-act="fpxNum" data-arg='["${numK}"]' ` : ''}style="flex:1;cursor:${numK ? 'pointer' : 'default'};">` +
  `<div style="color:#8aa;font-size:8px;letter-spacing:0.4px;">${lbl}</div>` +
  `<div style="color:#00e5ff;font-size:13px;font-weight:bold;">${edit ? fpInputBuf + '<span class="fp-disp-cursor">|</span>' : val}</div></div>` +
  (dec ? `<div class="fp-pad-key" style="width:34px;" ${dec}>−</div><div class="fp-pad-key" style="width:34px;" ${inc}>+</div>` : '') + `</div>`;
const _fpxFoot = extra =>
  `<div class="fp-nav-btn" data-act="fpGo" data-arg='["LIST"]'><span>📋</span>FP List</div>` + (extra || '') +
  `<div class="fp-nav-btn" data-act="fpGo" data-arg='["OPT"]'><span>⚙</span>Opt</div>`;
const _fpxDeg = v => String(Math.round(v) || 360).padStart(3, '0');

function _fpxRenderPtr(area, title, footer) {
  title.textContent = 'MAP POINTER';
  const i = knobPtr.on ? knobPtrInfo() : null;
  const top = [['D→', 'fpxPtrDirect'], ['Info', 'fpxPtrInfo'], ['Insert\nin FPL', 'fpxUsrInsert', '[false]'], ['Create\nWPT', 'fpxUsrCreate'], ['Set SAR\nRef', 'fpxUsrInsert', '[true]']];
  const chips = fpx.usr.slice(-8).reverse().map(u =>
    `<span style="display:inline-flex;gap:2px;margin:2px;"><span data-act="fpxUsrPick" data-arg='["${u.ident}"]' style="padding:3px 6px;border:1px solid #b08000;border-radius:3px;color:#ffb000;cursor:pointer;font-size:10px;">◆ ${u.ident}</span>` +
    `<span data-act="fpxUsrDel" data-arg='["${u.ident}"]' style="padding:3px 4px;color:#a66;cursor:pointer;font-size:10px;">✕</span></span>`).join('');
  const arrow = (t, x, y) => `<div class="fp-pad-key" data-act="fpxPtrSlew" data-arg='[${x},${y}]'>${t}</div>`;
  area.innerHTML =
    `<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px;">${top.map(([l, a, g]) => _fpxB(l, a, g, a === 'fpxUsrCreate' || g === '[true]')).join('')}</div>` +
    `<div id="fpx-ptr-info" style="margin-top:6px;padding:5px 8px;border:1px solid #1d2f3c;border-radius:5px;background:#0b141b;font-size:10px;line-height:1.5;">${_fpxPtrInfoHtml(i)}</div>` +
    `<div style="display:grid;grid-template-columns:1fr 92px;gap:6px;margin-top:6px;">` +
      `<div id="fpx-tp" style="height:92px;border:1.5px solid #00b8d4;border-radius:7px;touch-action:none;cursor:crosshair;` +
        `background:repeating-linear-gradient(0deg,#0a0e12 0 22px,#1c2630 22px 23px),repeating-linear-gradient(90deg,transparent 0 22px,#1c2630 22px 23px);` +
        `display:flex;align-items:center;justify-content:center;color:#456;font-size:9px;text-align:center;">TOUCHPAD<br>끌어서 포인터 이동</div>` +
      `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:2px;">` +
        arrow('◤', -1, -1) + arrow('▲', 0, -1) + arrow('◥', 1, -1) + arrow('◀', -1, 0) +
        `<div class="fp-pad-key ${knobPtr.on ? 'ent' : ''}" data-act="knobPtrToggle" style="font-size:9px;">${knobPtr.on ? 'OFF' : 'ON'}</div>` +
        arrow('▶', 1, 0) + arrow('◣', -1, 1) + arrow('▼', 0, 1) + arrow('◢', 1, 1) + `</div></div>` +
    `<div style="margin-top:6px;color:#87ceeb;font-size:9px;font-weight:bold;letter-spacing:1px;">USER WPTs <span style="color:#567;font-weight:normal;">— 누르면 비행계획에</span></div>` +
    `<div>${chips || '<span style="color:#567;font-size:10px;">없음</span>'}</div>` +
    `<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:6px;">` +
      _fpxB('Create & SAR Setup', 'fpxUsrInsert', '[true]', true) + _fpxB(knobPtr.on ? 'Close Pointer' : 'Pointer ON', 'knobPtrToggle') + `</div>`;
  footer.innerHTML = _fpxFoot(`<div class="fp-nav-btn" data-act="fpGo" data-arg='["ADD"]'><span>＋</span>Add WPT</div>`);
}
function _fpxPtrInfoHtml(i) {
  if (!i) return `<span style="color:#ffb000;">MAP POINTER OFF</span> <span style="color:#567;">— ON 을 누르거나 CDU 왼쪽 노브를 누르세요</span>`;
  return `<span style="color:#ffb000;">POINTER</span> ${i.id ? `<b style="color:#2fe0e0;">${i.id}</b> <span style="color:#789;">${i.cat}</span> · ` : ''}` +
    `<span style="color:#cfe;">${decToDMS(i.lat, true)} ${decToDMS(i.lon, false)}</span><br>` +
    `<span style="color:#00e5ff;">BRG / DIS ${_fpxDeg(toMag(i.brg))}°M / ${i.dis.toFixed(1)} NM</span>` +
    ` <span style="color:#567;">(LAST ${fpx.usr.length ? fpx.usr[fpx.usr.length - 1].ident : 'NONE'})</span>`;
}
function _fpxRenderOpt(area, title, footer) {
  title.textContent = 'FPL OPTIONS';
  area.innerHTML = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">` +
    _fpxB('Show On Map', 'fpxShowMap', undefined, false, '비행계획 전체를 지도에') +
    _fpxB('Map Pointer', 'fpGo', '["PTR"]', knobPtr.on, knobPtr.on ? '포인터 켜짐' : 'USR · SAR 기준점') +
    _fpxB('VNAV / VSD', 'fpxVnavOpen', undefined, vnavActive || vsdOn(), `VNAV ${vnavActive ? 'ON' : 'OFF'} · VSD ${vsdOn() ? 'ON' : 'OFF'}`) +
    _fpxB('Parallel Track', 'fpxPtkToggle', undefined, navPtk.on, navPtk.on ? `${navPtk.dir === 'L' ? 'LEFT' : 'RIGHT'} ${navPtk.nm} NM — 끄기` : '활성 레그 옮겨 날기') +
    _fpxB('Hold at P.POS', 'fpxHoldPpos', undefined, false, '지금 자리에 홀딩') +
    _fpxB('SAR Pattern Setup', 'fpxSarOpen', undefined, S.wps.some(w => w.sarGen), 'EXPAND · SECTOR · LADDER …') +
    _fpxB('Invert Flight Plan', 'fpxInvert', undefined, false, '거꾸로 · 활성 지점으로 D→') +
    _fpxB('Copy to Standby', 'fpxStbyCopy', undefined, false, `STBY ${fpx.stby.length} 지점`) +
    _fpxB('Activate Standby', 'fpxStbyActivate', undefined, false, '활성 ↔ 대기 바꾸기') +
    _fpxB('Delete Patterns', 'fpxPatDel', undefined, false, 'SAR 지점 · SAR 홀딩 · 평행 항로') +
    appHookPipe('fpxOptBtns', '', _fpxB) + `</div>`;   // Rename · Store · Catalog · Insert Closest · TEMP COMP · Standby(09m-cdu-fpl.js)
  footer.innerHTML = _fpxFoot(`<div class="fp-nav-btn" data-act="fpGo" data-arg='["PTR"]'><span>⌖</span>Ptr</div>`);
}
function _fpxRenderSar(area, title, footer) {
  const o = fpx.sar, ref = S.wps[fpx.ref];
  title.textContent = 'SAR PATTERN SETUP';
  const rowK = {
    EXPAND: ['R', 'S', 'dir', 'crs', 'drD', 'drB'], SECTOR: ['R', 'A', 'slip', 'dir', 'crs', 'drD', 'drB'],
    LADDER: ['W', 'S', 'L', 'dir', 'crs', 'drD', 'drB'], HOLD: ['hDir', 'hCrs', 'hLeg'], PARALLEL: ['pDir', 'pNm'],
  }[o.type];
  const fmt = (k, v) => FPX_F[k][5] === 1 ? _fpxDeg(v) + '°M' : FPX_F[k][5] === 2 ? (v >= 0 ? '+' : '') + v + '°' : (+v).toFixed(FPX_F[k][4] < 1 ? 1 : 0) + ' ' + FPX_F[k][1];
  const rows = rowK.map(k => {
    if (k === 'dir' || k === 'hDir' || k === 'pDir') {
      const t = o[k] === 'L' ? 'LEFT' : 'RIGHT', lbl = k === 'pDir' ? 'OFFSET DIR' : k === 'hDir' ? 'HOLD DIR (Turn)' : 'DIR (Turn)';
      return _fpxRow(lbl, t, `data-act="fpxSarSet" data-arg='["${k}"]'`, `data-act="fpxSarSet" data-arg='["${k}"]'`);
    }
    return _fpxRow(`${FPX_F[k][0]} (${FPX_F[k][2]}~${FPX_F[k][3]})`, fmt(k, o[k]),
      `data-act="fpxSarAdj" data-arg='["${k}",-1]'`, `data-act="fpxSarAdj" data-arg='["${k}",1]'`, k, fpx.num === k);
  }).join('');
  const b = fpxSarBuild(), gs = Math.max(20, groundSpdKt());
  const sum = o.type === 'HOLD' ? `기준 지점에 홀딩 — 인바운드 ${_fpxDeg(o.hCrs)}°M · ${o.hDir === 'L' ? '좌' : '우'}선회 · ${o.hLeg} NM`
    : o.type === 'PARALLEL' ? `활성 레그를 ${o.pDir === 'L' ? '왼쪽' : '오른쪽'}으로 ${o.pNm} NM 옮겨 난다${navPtk.on ? ' · 지금 켜짐' : ''}`
    : b ? `${b.pts.length} WPTs (${b.pts[0].ident}~${b.pts[b.pts.length - 1].ident}) · ${b.len.toFixed(1)} NM · ${Math.round(b.len / gs * 60)}분 @${Math.round(gs)}kt` : '';
  area.innerHTML =
    `<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:3px;">${FPX_SAR_TYPES.map(t => _fpxB(t.slice(0, 6), 'fpxSarSet', `["type","${t}"]`, o.type === t)).join('')}</div>` +
    `<div style="display:flex;align-items:center;gap:4px;margin-top:5px;">` +
      `<div class="fp-pad-key" style="width:30px;" data-act="fpxSarSet" data-arg='["ref",-1]'>◀</div>` +
      `<div style="flex:1;text-align:center;color:#ffb000;font-size:11px;font-weight:bold;">REF WPT: ${ref ? ref.ident : '— 없음 —'}` +
        (ref ? `<div style="color:#789;font-size:8px;font-weight:normal;">${decToDMS(ref.lat, true)} ${decToDMS(ref.lon, false)}</div>` : '') + `</div>` +
      `<div class="fp-pad-key" style="width:30px;" data-act="fpxSarSet" data-arg='["ref",1]'>▶</div></div>` +
    rows +
    `<div style="color:#4ade80;font-size:9px;margin-top:5px;">${sum}</div>` +
    (fpx.num ? _padHtml('fpxNumEnt') : '') +
    `<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:6px;">` +
      _fpxB('ACCEPT (Generate)', 'fpxSarAccept', undefined, true) + _fpxB('RETURN', 'fpGo', '["OPT"]') + `</div>`;
  footer.innerHTML = _fpxFoot();
  _fpxPreview(true);
}
function fpxSarAccept() { if (fpxSarGen()) fpGo('LIST'); }
function _fpxRenderVnav(area, title, footer) {
  if (!(fpx.vi >= 0 && fpx.vi < S.wps.length)) fpx.vi = S.awp >= 0 ? S.awp : 0;
  const wp = S.wps[fpx.vi];
  title.textContent = 'VNAV / VSD';
  const con = wp ? (wp.vnavCon || 'AT') : 'NONE';
  area.innerHTML =
    `<div style="display:flex;align-items:center;gap:4px;">` +
      `<div class="fp-pad-key" style="width:30px;" data-act="fpxVnavSet" data-arg='["wp",-1]'>◀</div>` +
      `<div style="flex:1;text-align:center;color:#ffb000;font-size:11px;font-weight:bold;">SELECTED WPT: ${wp ? wp.ident : '— 없음 —'}${fpx.vi === S.awp ? ' <span style="color:#ff40ff;">(ACTIVE)</span>' : ''}</div>` +
      `<div class="fp-pad-key" style="width:30px;" data-act="fpxVnavSet" data-arg='["wp",1]'>▶</div></div>` +
    (wp ? _fpxRow('TARGET ALT (500~15000)', Number.isFinite(wp.vnavAlt) ? uAlt(wp.vnavAlt) : '— — —', `data-act="fpxVnavSet" data-arg='["alt",-1]'`, `data-act="fpxVnavSet" data-arg='["alt",1]'`, 'valt', fpx.num === 'valt') +
          _fpxRow('ALT CONSTRAINT', { AT: 'AT ⧗', ABOVE: 'ABOVE △', BELOW: 'BELOW ▽', NONE: 'NONE' }[con], `data-act="fpxVnavSet" data-arg='["con",1]'`, `data-act="fpxVnavSet" data-arg='["con",1]'`) : '') +
    _fpxRow('DESCENT FPA', (vnavAngle >= 0 ? '+' : '') + vnavAngle.toFixed(1) + '°', `data-act="fpxVnavSet" data-arg='["fpa",-1]'`, `data-act="fpxVnavSet" data-arg='["fpa",1]'`) +
    `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;margin-top:4px;">` +
      _fpxB('VNAV ' + (vnavActive ? 'ON' : 'OFF'), 'fpxVnavSet', '["on"]', vnavActive) +
      _fpxB('VSD ' + (vsdOn() ? 'ON' : 'OFF'), 'fpxVnavSet', '["vsd"]', vsdOn()) +
      _fpxB('VSD ' + fpx.vsdMode, 'fpxVnavSet', '["mode"]', false, 'AUTO · FPL · TRK') + `</div>` +
    (fpx.num ? _padHtml('fpxNumEnt') : `<div id="fpx-vnav-ro" style="margin-top:6px;">${_vnavReadoutHtml()}</div>`);
  footer.innerHTML = _fpxFoot();
}
appHook('fpMode', (m, area, title, footer) => {
  if (m === 'PTR') _fpxRenderPtr(area, title, footer);
  else if (m === 'OPT') _fpxRenderOpt(area, title, footer);
  else if (m === 'FSAR') _fpxRenderSar(area, title, footer);
  else if (m === 'VNAV') _fpxRenderVnav(area, title, footer);
});
// 목록 줄 — USR 호박색 · SAR 초록 · VNAV 고도/제약 꼬리표
appHook('fpRowId', (h, wp) => {
  const c = wp.usr ? '#ffb000' : wp.sarGen ? '#4ade80' : '';
  const v = Number.isFinite(wp.vnavAlt) && wp.vnavCon !== 'NONE'
    ? ` <small style="color:#00cfff;font-size:8px;">${Math.round(wp.vnavAlt)}${{ ABOVE: 'A', BELOW: 'B' }[wp.vnavCon] || ''}</small>` : '';
  return (c ? `<span style="color:${c};">${h}</span>` : h) + v;
});
// 지점 카드 — VNAV 제약 · SAR 기준점
appHook('fpWptCards', (h, i, CARD) => {
  const wp = S.wps[i]; if (!wp) return h;
  return h + CARD('VNAV 제약', Number.isFinite(wp.vnavAlt) ? (wp.vnavCon || 'AT') : '— — —', 'fpxVnavOpen', `[${i}]`, Number.isFinite(wp.vnavAlt)) +
    CARD('SAR 기준점', fpx.ref === i && S.wps.some(w => w.sarGen) ? '◉ REF' : 'SAR ▸', 'fpxSarOpen', `[${i}]`, fpx.ref === i && S.wps.some(w => w.sarGen));
});
// 입력 방법(ADD) — 지도 포인터 자리
FP_ADD_MODES.push({ id: 'PTR', act: 'fpGo', arg: '["PTR"]', icon: '⊕', name: 'MAP PTR', sub: '지도 포인터 · USR 지점' });

// 화면이 열려 있는 동안 포인터 · VNAV 값을 살아 있게(4Hz · 입력 중에는 건드리지 않는다)
let _fpxVsdWas = null;
frameOn('fpxLive', () => {
  if (fpMode !== 'FSAR' && _fpxPrev) _fpxPreview(false);
  const vo = vsdOn(); if (_fpxVsdWas !== null && vo !== _fpxVsdWas && (fpMode === 'VNAV' || fpMode === 'OPT') && !fpx.num) fpRender(); _fpxVsdWas = vo;
  if (fpMode === 'PTR') { const el = document.getElementById('fpx-ptr-info'); if (el) { const h = _fpxPtrInfoHtml(knobPtr.on ? knobPtrInfo() : null); if (el.innerHTML !== h) el.innerHTML = h; } }
  else if (fpMode === 'VNAV' && !fpx.num) { const el = document.getElementById('fpx-vnav-ro'); if (el) el.innerHTML = _vnavReadoutHtml(); }
}, 4);
// 터치패드 — 끈 만큼 포인터를 옮긴다(knobPtrMove 는 한 칸 12px)
document.addEventListener('pointerdown', e => {
  const tp = e.target.closest && e.target.closest('#fpx-tp'); if (!tp) return;
  e.preventDefault(); fpxPtrOn();
  let x = e.clientX, y = e.clientY;
  const mv = ev => { const dx = ev.clientX - x, dy = ev.clientY - y; if (Math.abs(dx) + Math.abs(dy) < 2) return; x = ev.clientX; y = ev.clientY; knobPtrMove(dx / 12, dy / 12); };
  const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); };
  document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
});

// ── 지도 ──
let _fpxUsrLayer = null;
appHook('wpMarkers', () => {
  try {
    if (_fpxUsrLayer) { leafMap.removeLayer(_fpxUsrLayer); _fpxUsrLayer = null; }
    const inFpl = new Set(S.wps.filter(w => w.usr).map(w => w.ident));
    const ms = fpx.usr.filter(u => !inFpl.has(u.ident)).map(u => L.marker([u.lat, u.lon], { interactive: false, icon: L.divIcon({ className: '', iconSize: [10, 10], iconAnchor: [5, 5],
      html: `<div style="position:relative;"><div style="width:8px;height:8px;border:2px solid #ffb000;background:rgba(0,0,0,0.4);"></div>` +
            `<div style="position:absolute;left:12px;top:-2px;color:#ffb000;font-size:8px;white-space:nowrap;text-shadow:1px 1px 2px #000;">${u.ident}</div></div>` }) }));
    if (ms.length) _fpxUsrLayer = L.layerGroup(ms).addTo(leafMap);
  } catch (e) { _swallow(e); }
});
// 칵핏 MFD 지도 — 사용자 지점 · 평행 항로 · 포인터
appHook('ckMap', (g, c) => {
  const { P, fs } = c;
  g.font = `bold ${fs * 0.8}px Arial`; g.textAlign = 'left';
  const inFpl = new Set(S.wps.filter(w => w.usr).map(w => w.ident));
  fpx.usr.forEach(u => { if (inFpl.has(u.ident)) return; const [px, py] = P(u.lat, u.lon); g.strokeStyle = g.fillStyle = '#ffb000'; g.lineWidth = 1.5; g.strokeRect(px - 4, py - 4, 8, 8); g.fillText(u.ident, px + 7, py - 5); });
  if (navPtk.on) {
    const Lc = activeCourseLine();
    if (Lc && Lc.ptk) { const a = P(Lc.from[0], Lc.from[1]), b = P(Lc.to[0], Lc.to[1]); g.save(); g.strokeStyle = '#ff40ff'; g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.restore(); }
  }
  if (knobPtr.on) {
    const p = fpxPtrLL(), [px, py] = P(p.lat, p.lon), i = knobPtrInfo();
    g.strokeStyle = '#ffb000'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(px - 10, py); g.lineTo(px - 3, py); g.moveTo(px + 3, py); g.lineTo(px + 10, py); g.moveTo(px, py - 10); g.lineTo(px, py - 3); g.moveTo(px, py + 3); g.lineTo(px, py + 10); g.stroke();
    if (i) { g.fillStyle = '#ffb000'; g.fillText(`${i.id ? i.id + ' ' : ''}${_fpxDeg(toMag(i.brg))}° ${i.dis.toFixed(1)}NM`, px + 12, py + 4); }
  }
});

try {
  appRegister({ fpxPtrSlew, fpxPtrDirect, fpxPtrInfo, fpxUsrCreate, fpxUsrInsert, fpxUsrPick, fpxUsrDel, knobPtrToggle,
    fpxShowMap, fpxPtkToggle, fpxHoldPpos, fpxSarOpen, fpxInvert, fpxStbyCopy, fpxStbyActivate, fpxPatDel,
    fpxSarSet, fpxSarAdj, fpxSarAccept, fpxNum, fpxNumEnt, fpxVnavOpen, fpxVnavSet });
} catch (e) { _swallow(e); }
