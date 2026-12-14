'use strict';
// ══════════════════════════════════════════════════════
// 28-debrief.js — 비행 기록(FDR) · 사후 강평(DEBRIEF)
//
// 기록: 비행 중(S.running) 시뮬레이터 시간 1초마다 자리 · 고도 · 속도 · 기수 · 승강률 · 토크 · NR · 자세 · 상위모드를 적는다(최대 3시간).
//       멈춰(PAUSE) 있으면 적지 않고, 배속이면 그만큼 시간이 빨리 흐른다.
//       아래 일들은 '사건'으로 따로 적는다 — 이륙 · 착륙 · AFCS 모드 걸림/풀림 · 엔진 상태 · 토크 한계 넘음 · VNE 넘음 · 낮은 로터 RPM
// 강평 창(지도 창 · 3D 창의 📋 DEBRIEF 단추):
//   왼쪽 항적(고도 색) · 오른쪽 고도 · 속도 · 토크 · 승강률 그래프 · 아래 시간 막대(끌면 그 순간의 값) · ▶ 다시 보기(1 · 2 · 4 · 8 · 10배)
//   요약(비행시간 · 최고 고도 · 최고 속도 · 최고 토크 · 한계 넘은 시간 · 착륙 수 · 모드 풀림) · 사건 목록(누르면 그 순간으로)
//   지도에 항적 겹치기 · CSV · GPX · KML 저장 · 기록 끄기/켜기 · 지우기
// 기록은 이 창(탭)이 열려 있는 동안만 남는다 — 남기려면 비행 저장 · CSV · GPX · KML 로 저장한다.
// 단순화 3 — 비행 기록 · 재생은 이것 하나다(예전 지도 REC 항적 · FDR 파일 재생 · 로그북을 걷었다):
//   GPS 모드(실제 비행)에서도 실제 시간으로 적는다 · 지도의 REC 단추는 이 창을 연다(빨강이면 적는 중) ·
//   FDR 단추는 GPX · KML 파일을 이 창에 연다 · 예전 REC 로그북 · 끊긴 녹화는 처음 한 번 저장 비행으로 옮긴다.
//   GPX · KML 읽기 · 쓰기도 여기 한 곳이다(CDU Track & Point · 지도 파일 겹치기가 함께 쓴다).
// ══════════════════════════════════════════════════════
const FDR_MAX = 3 * 3600;                 // 최대 표본 수(1초마다 — 3시간)
// 엔진 칸(엔진마다) — 비행 기록 · HUMS · GPX(fdr: 같은 이름) · CSV · 3D 다시 보기가 함께 쓴다
//   tq · ng · np(%) · tgt(°C) · ff(연료 흐름 pph — HUMS 만) · coll(컬렉티브 위치 % — HUMS 만) · [이름, 소수 자리]
const FDR_ENG = [['tq1', 1], ['tq2', 1], ['ng1', 1], ['ng2', 1], ['np1', 1], ['np2', 1], ['tgt1', 0], ['tgt2', 0], ['ff1', 0], ['ff2', 0], ['coll', 1]];
const fdr = { on: true, t: 0, nextT: 0, rows: [], ev: [], prev: null, drop0: 0, t0: 0 };   // t0 — t = 0 인 때의 벽시계(ms · GPX/KML 시간)
const _fdrNum = (f, d = 0) => { try { const v = f(); return Number.isFinite(v) ? v : d; } catch (e) { return d; } };
function _fdrModes() {
  const m = [];
  try {
    if (typeof gspdOn !== 'undefined' && gspdOn) m.push('GSPD');
    if (navApOn) m.push('NAV'); else if (hdgSelOn) m.push('HDG');
    // ALT 가 피치 축에 물려 있으면 ALT(P) — 강평의 AFCS 축 띠가 칸을 가린다(14-simmode.js afcsAltPitch)
    if (crhtOn) m.push('CRHT'); else if (altHoldOn) m.push(typeof afcsAltPitch === 'function' && afcsAltPitch() ? 'ALT(P)' : 'ALT');
    if (typeof simIasOn !== 'undefined' && simModeOn && simIasOn) m.push('IAS');
    if (typeof gsOn !== 'undefined' && gsOn) m.push('G/S');
  } catch (e) { _swallow(e); }
  return m.join(' ');
}
function _fdrGround() { try { return typeof sndOnGround === 'function' ? sndOnGround() : S.alt < 2; } catch (e) { return false; } }
function _fdrVne() { try { return (typeof simVne === 'function') ? simVne() : 160; } catch (e) { return 160; } }
function _fdrSample() {
  const tq = _fdrNum(() => tqShown()), nr = _fdrNum(() => engParams().nr, 100);
  let en = {};   // 엔진마다(3D 다시 보기에서 계기 바늘이 기록대로 — OEI · 시동 · 한계 넘음도 그대로 다시 본다)
  try { const { e1, e2 } = engParams(); en = { tq1: e1.tq, tq2: e2.tq, ng1: e1.ng, ng2: e2.ng, np1: e1.np, np2: e2.np, tgt1: e1.tgt, tgt2: e2.tgt }; } catch (e) { _swallow(e); }
  return { ...en,
    t: fdr.t, lat: S.lat, lon: S.lon, alt: _fdrNum(() => S.alt), ias: _fdrNum(() => (simModeOn && typeof simAirspeed === 'function') ? simAirspeed() : S.spd),
    hdg: _fdrNum(() => (typeof toMag === 'function' ? toMag(S.hdg) : S.hdg)), vs: _fdrNum(() => S.vs), tq, nr,
    bnk: _fdrNum(() => S.bnk), pit: _fdrNum(() => S.pit), gnd: _fdrGround(), modes: _fdrModes(),
    eng: (() => { try { return typeof engStateLabel === 'function' ? engStateLabel() : ''; } catch (e) { return ''; } })(),
    tqOver: _fdrNum(() => (tqOver() ? 1 : 0)) === 1, vneOver: _fdrNum(() => S.spd) > _fdrVne() + 0.5, nrLow: simModeOn && nr < 90,
  };
}
function _fdrEvent(r, txt, kind = '') { fdr.ev.push({ t: r.t, i: fdr.rows.length - 1, txt, kind }); }
// 한 표본 — 앞 표본과 견주어 사건을 적는다
function fdrRecord() {
  const r = _fdrSample(), p = fdr.prev;
  if (!fdr.rows.length) fdr.t0 = Date.now() - fdr.t * 1000;
  fdr.rows.push(r);
  if (fdr.rows.length > FDR_MAX) { fdr.rows.shift(); fdr.ev.forEach(e => e.i--); fdr.ev = fdr.ev.filter(e => e.i >= 0); }
  if (p) {
    if (p.gnd && !r.gnd) _fdrEvent(r, '이륙');
    if (!p.gnd && r.gnd) _fdrEvent(r, `착륙 (강하 ${Math.round(-Math.min(0, p.vs))} fpm)`, p.vs < -300 ? 'warn' : '');
    if (p.modes !== r.modes) {
      // ALT ↔ ALT(P) 는 축만 옮긴 것 — 걸림 · 풀림이 아니라 '축 바뀜' 으로 적는다
      const nz = x => x === 'ALT(P)' ? 'ALT' : x;
      const a = p.modes ? p.modes.split(' ').map(nz) : [], b = r.modes ? r.modes.split(' ').map(nz) : [];
      const pa = (p.modes || '').split(' ').includes('ALT(P)'), pb = (r.modes || '').split(' ').includes('ALT(P)');
      if (a.includes('ALT') && b.includes('ALT') && pa !== pb) _fdrEvent(r, `ALT 축 — ${pb ? '피치' : '컬렉티브'} (${r.ias.toFixed(0)} kt)`);
      const on = b.filter(x => !a.includes(x)), off = a.filter(x => !b.includes(x));
      if (on.length) _fdrEvent(r, `AFCS 걸림 — ${on.join(' · ')}`);
      if (off.length) _fdrEvent(r, `AFCS 풀림 — ${off.join(' · ')}`, 'warn');
    }
    if (p.eng !== r.eng && r.eng) _fdrEvent(r, `엔진 — ${r.eng}`, /OFF|IDLE|OEI|OUT/.test(r.eng) ? 'warn' : '');
    if (!p.tqOver && r.tqOver) _fdrEvent(r, `토크 한계 넘음 (${r.tq.toFixed(0)}%)`, 'err');
    if (!p.vneOver && r.vneOver) _fdrEvent(r, `VNE 넘음 (${r.ias.toFixed(0)} kt)`, 'err');
    if (!p.nrLow && r.nrLow) _fdrEvent(r, `낮은 로터 RPM (NR ${r.nr.toFixed(0)}%)`, 'err');
  } else _fdrEvent(r, '기록 시작');
  fdr.prev = r;
}
function fdrStep(dtSim) {
  if (!fdr.on || !(dtSim > 0)) return;
  fdr.t += dtSim;
  if (fdr.t >= fdr.nextT) { fdrRecord(); fdr.nextT = Math.floor(fdr.t) + 1; }
}
// 다른 파일이 사건을 적는다(엔진 한계 넘음 · 스타터 과열 · LTE …) — 기록이 꺼져 있으면 그만
function fdrNote(txt, kind = '') { if (!fdr.on) return; fdr.ev.push({ t: fdr.t, i: Math.max(0, fdr.rows.length - 1), txt, kind }); }
function fdrClear() { fdr.t = 0; fdr.nextT = 0; fdr.rows = []; fdr.ev = []; fdr.prev = null; fdr.drop0 = (typeof afcsDropCount === 'number') ? afcsDropCount : 0; }
let _fdrT = 0;
setInterval(() => {
  const now = performance.now(), dt = _fdrT ? Math.min(2, (now - _fdrT) / 1000) : 0; _fdrT = now;
  const k = _rp.on ? 0 : gpsMode ? 1 : simRate();   // GPS 모드(실제 비행)는 실제 시간으로 — 3D 다시 보기 동안은 적지 않는다
  fdrStep(dt * k);
  const rb = document.getElementById('rec-btn'); if (rb) rb.classList.toggle('active', fdr.on && k > 0);   // 지도 REC 단추 — 빨강이면 적는 중
  if (_dbf.open && _dbf.live) dbfRender();
}, 250);

// ── 요약 ──
function fdrSummary(rows = fdr.rows) {
  const s = { dur: 0, maxAlt: 0, maxIas: 0, maxTq: 0, maxTot: 0, tqOverS: 0, tqContS: 0, vneS: 0, nrLowS: 0, landings: 0, hardLdg: 0, airS: 0, drops: 0, exceed: 0, rbOk: 0, rbBad: 0 };
  if (!rows.length) return s;
  s.dur = rows[rows.length - 1].t - rows[0].t;
  let cont = 100; try { cont = tqLimitCont(); } catch (e) { _swallow(e); }
  rows.forEach((r, i) => {
    s.maxAlt = Math.max(s.maxAlt, r.alt); s.maxIas = Math.max(s.maxIas, r.ias); s.maxTq = Math.max(s.maxTq, r.tq, r.tq1 || 0, r.tq2 || 0);
    s.maxTot = Math.max(s.maxTot, r.tgt1 || 0, r.tgt2 || 0);
    if (r.tqOver) s.tqOverS++; else if (r.tq > cont) s.tqContS++;
    if (r.vneOver) s.vneS++; if (r.nrLow) s.nrLowS++; if (!r.gnd) s.airS++;
    if (i && !rows[i - 1].gnd && r.gnd) { s.landings++; if (rows[i - 1].vs < -300) s.hardLdg++; }
  });
  s.drops = fdr.ev.filter(e => /AFCS 풀림/.test(e.txt)).length;
  s.rbOk = fdr.ev.filter(e => /리드백 정확/.test(e.txt)).length; s.rbBad = fdr.ev.filter(e => /리드백 틀림/.test(e.txt)).length;   // KUH PTT · Bell 무전 리드백(32-callout.js)
  s.exceed = fdr.ev.filter(e => /한계 넘음|과열/.test(e.txt)).length;
  return s;
}
// ── CSV ──
function fdrCsv() {
  const H = ['t_s', 'lat', 'lon', 'alt_ft', 'ias_kt', 'hdg_mag', 'vs_fpm', 'tq_pct', 'nr_pct', 'bank_deg', 'pitch_deg', 'ground', 'afcs', 'engine', ...FDR_ENG.map(([k]) => k)];
  const L = [H.join(',')];
  fdr.rows.forEach(r => L.push([r.t.toFixed(0), r.lat.toFixed(6), r.lon.toFixed(6), r.alt.toFixed(0), r.ias.toFixed(1), r.hdg.toFixed(0), r.vs.toFixed(0),
    r.tq.toFixed(1), r.nr.toFixed(1), r.bnk.toFixed(1), r.pit.toFixed(1), r.gnd ? 1 : 0, `"${r.modes}"`, `"${r.eng}"`,
    ...FDR_ENG.map(([k, d]) => Number.isFinite(r[k]) ? r[k].toFixed(d) : '')].join(',')));
  L.push(''); L.push('t_s,event');
  fdr.ev.forEach(e => L.push(`${e.t.toFixed(0)},"${e.txt.replace(/"/g, "'")}"`));
  return L.join('\n');
}
const _fdrStamp = (t = Date.now()) => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `flight-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`; };
function fdrSaveCsv() {
  if (!fdr.rows.length) { uiToast('기록이 없습니다'); return; }
  appDownload(_fdrStamp() + '.csv', '﻿' + fdrCsv(), 'text/csv');
}
// ── GPX · KML 저장 — 자리 · 고도 · 시간(t0 + t) · GPX 는 점마다 IAS · 승강률 · 자세 · 기수도(fdr: 확장 — 다시 열면 그대로) ──
function fdrGpxKml(fmt) {
  const rows = fdr.rows; if (rows.length < 2) { uiToast('기록이 없습니다'); return null; }
  const t0 = fdr.t0 || Date.now() - rows[rows.length - 1].t * 1000;
  const o = { name: _dbf.loaded || 'Flight Track', track: rows.map(r => ({ lat: r.lat, lon: r.lon, altM: r.alt * FT2M, t: t0 + r.t * 1000,
    x: { ias: r.ias, vs: r.vs, pit: r.pit, bnk: r.bnk, hdg: toTrue(r.hdg), tq: r.tq, nr: r.nr, ...Object.fromEntries(FDR_ENG.filter(([k]) => Number.isFinite(r[k])).map(([k]) => [k, r[k]])) } })) };
  gpxKmlSave(_fdrStamp(t0), fmt, o); return o;
}
// ── 파일 열기(지도 FDR 단추 · 강평 '📂 열기') — GPX · KML 항적을 강평에 올린다 ──
//   기록은 멈추고(● REC 로 다시 켠다) 지도에 항적을 그린다 — ▶ · 3D 다시 보기 · 비행 저장 · 보고서는 그대로 쓴다
function dbfImport() { dbfOpen(); dbfPickAny(); }   // GPX · KML · HUMS(zip · HSD — 28b-hums.js)
function dbfImportText(text, fname = 'file') {
  const pts = gpxKmlTrack(gpxKmlParse(text)), rows = _fdrFromPts(pts), nm = String(fname).replace(/[<>&"]/g, '');
  if (!rows) { uiAlert('파일에서 항적을 찾지 못했습니다.\n(GPX trk · rte · wpt / KML gx:Track · LineString)'); return false; }
  _fdrShow(rows, [{ t: 0, i: 0, txt: `파일 — ${nm} (${pts.length}점)`, kind: '' }], nm, null, Number.isFinite(pts[0].t) ? pts[0].t : Date.now());
  uiToast(`"${nm}" ${_hms(rows[rows.length - 1].t)} — 기록은 멈췄습니다(● REC 로 다시 켭니다)`);
  if (!_dbf.open) dbfOpen();
  _dbfMap(true); return true;
}
// 항적 점(lat · lon · altM · t ms) → 강평 줄 — 1초에 한 줄(점 사이를 이어 채운다 · 시간이 2분 넘게 빈 곳은 그대로) · 3시간이 넘으면 솎는다
//   시간이 없으면(경로 · LineString) 90kt 로 날았다고 친다. 속도 · 기수 · 승강률은 점 사이로 셈한다
//   점에 확장 값(p.x — gpxKmlParse: IAS · 승강률 · 피치 · 롤 · 기수 · 진로 · 대지속도 · 토크 · NR · 엔진 칸 FDR_ENG)이 있으면 그 값을 쓴다
//   (HUMS 를 바꾼 GPX · 이 앱이 저장한 GPX — 3D 다시 보기 · PFD 에 실제 자세가 나온다). 기수는 5kt 아래(제자리)면 앞 값을 둔다
function _fdrFromPts(pts) {
  pts = (pts || []).filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lon));
  if (pts.length < 2) return null;
  const hasT = pts.every(p => Number.isFinite(p.t)) && pts[pts.length - 1].t > pts[0].t, T = [0];
  for (let i = 1; i < pts.length; i++) T.push(hasT ? Math.max(T[i - 1], (pts[i].t - pts[0].t) / 1000) : T[i - 1] + Math.max(1, distance(pts[i - 1].lat, pts[i - 1].lon, pts[i].lat, pts[i].lon) / 90 * 3600));
  const ft = p => Number.isFinite(p.altM) ? p.altM / FT2M : 0, rows = [], num = Number.isFinite;
  let ias = 0, hdg = 0, vs = 0, bnk = 0, pit = 0, tq = 0, nr = 0, en = {};
  const row = (t, lat, lon, alt) => rows.push({ ...en, t, lat, lon, alt, ias, hdg, vs, tq, nr, bnk, pit, gnd: false, modes: '', eng: '', tqOver: false, vneOver: false, nrLow: false });
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], g = b ? T[i + 1] - T[i] : 0, x = a.x || {}, bx = (b && b.x) || {};
    const d = g > 0 ? distance(a.lat, a.lon, b.lat, b.lon) : 0;
    if (g > 0) { ias = d * 3600 / g; vs = (ft(b) - ft(a)) * 60 / g; }
    const gs = num(x.gsMs) ? x.gsMs * 3600 / NM2M : ias;
    if (num(x.hdg)) hdg = toMag(x.hdg);
    else if (gs >= 5) { if (num(x.crs)) hdg = toMag(x.crs); else if (d > 1e-4) hdg = toMag(bearing(a.lat, a.lon, b.lat, b.lon)); }
    ias = num(x.ias) ? x.ias : gs; if (num(x.vs)) vs = x.vs;
    pit = num(x.pit) ? x.pit : 0; bnk = num(x.bnk) ? x.bnk : 0; tq = num(x.tq) ? x.tq : 0; nr = num(x.nr) ? x.nr : 0;
    en = {}; for (const [k] of FDR_ENG) if (num(x[k])) en[k] = x[k];
    row(T[i], a.lat, a.lon, ft(a));
    const p0 = pit, b0 = bnk, lerp = (k, v, f) => num(bx[k]) && num(x[k]) ? v + (bx[k] - v) * f : v;
    for (let k = 1, n = !hasT || g <= 120 ? Math.round(g) : 1; k < n; k++) { const f = k / n; pit = lerp('pit', p0, f); bnk = lerp('bnk', b0, f); row(T[i] + g * f, a.lat + (b.lat - a.lat) * f, a.lon + (b.lon - a.lon) * f, ft(a) + (ft(b) - ft(a)) * f); }
    pit = p0; bnk = b0;
  }
  if (rows.length <= FDR_MAX) return rows;
  const k = Math.ceil(rows.length / FDR_MAX);
  return rows.filter((r, i) => i % k === 0 || i === rows.length - 1);
}

// ══ GPX · KML 한 곳(단순화 3) — 읽기 · 쓰기 · 파일 고르기 ══
// 강평(항적 내보내기 · 들여오기) · CDU Track & Point(포인트 · 트랙) · 지도 파일 겹치기(NOTAM KML/GPX)가 함께 쓴다
// (예전에는 09d · 10-tools · 10b 에 읽기 세 벌 · 쓰기 두 벌이 따로 있었다)
// 읽기 → { wpts: [{ name, desc, lat, lon }], lines: [{ kind: 'trk'|'rte'|'gx'|'ls', name, desc, pts: [{ lat, lon, altM?, t?, name?, x? }] }],
//          polys: [{ name, desc, coords: [[lat, lon]] }] }
//   네임스페이스 접두사(gpx: · gx:)와 무관하게 로컬 이름으로 찾는다(기기 · 도구마다 내보내는 꼴이 다르다)
// GPX 점 확장(있으면 p.x) — 로컬 이름 → 강평 칸. fdr:(urn:shinesong:fdr:1 — 이 앱 · HUMS 변환) ias kt · vs fpm · pitch · roll(오른쪽 +) ·
//   heading(진북) · tq % · nr % · 엔진 칸(FDR_ENG — tq1 · ng2 · tgt1 …) / Garmin gpxtpx: · GPX 1.0 의 course(진북) · speed(m/s)
const GPX_X = { __proto__: null, ias: 'ias', vs: 'vs', pitch: 'pit', roll: 'bnk', heading: 'hdg', course: 'crs', speed: 'gsMs', tq: 'tq', nr: 'nr',
  ...Object.fromEntries(FDR_ENG.map(([k]) => [k, k])) };
const GPX_X_OUT = [['ias', 'ias', 1], ['vs', 'vs', 0], ['pit', 'pitch', 1], ['bnk', 'roll', 1], ['hdg', 'heading', 1], ['crs', 'course', 1], ['gsMs', 'speed', 2], ['tq', 'tq', 1], ['nr', 'nr', 1],
  ...FDR_ENG.map(([k, d]) => [k, k, d])];
function gpxKmlParse(text) {
  const doc = new DOMParser().parseFromString(String(text || ''), 'application/xml');
  const all = (p, tag) => Array.from(p.getElementsByTagNameNS('*', tag));
  const kid = (p, tag) => { for (const c of p.children) if (c.localName === tag) return c.textContent.trim(); return ''; };
  const ok = p => Number.isFinite(p.lat) && Number.isFinite(p.lon), g = { wpts: [], lines: [], polys: [] };
  const pt = (lat, lon, alt, t, name) => { const p = { lat, lon }; if (Number.isFinite(alt)) p.altM = alt; if (Number.isFinite(t)) p.t = t; if (name) p.name = name; return p; };
  const line = (kind, pts, name, desc) => { pts = pts.filter(ok); if (pts.length) g.lines.push({ kind, name, desc, pts }); };
  // GPX — <wpt|trkpt|rtept lat lon><ele><time><name> (+ 점 확장 → p.x — 아래 GPX_X)
  const gx = (el, p) => { for (const c of el.getElementsByTagName('*')) { const k = GPX_X[c.localName], v = k && parseFloat(c.textContent); if (k && Number.isFinite(v)) (p.x || (p.x = {}))[k] = v; } return p; };
  const gpt = el => gx(el, pt(parseFloat(el.getAttribute('lat')), parseFloat(el.getAttribute('lon')), parseFloat(kid(el, 'ele')), Date.parse(kid(el, 'time')), kid(el, 'name')));
  all(doc, 'wpt').forEach(w => { const p = gpt(w); if (ok(p)) g.wpts.push({ name: p.name || '', desc: kid(w, 'desc'), lat: p.lat, lon: p.lon }); });
  all(doc, 'trk').forEach(el => all(el, 'trkseg').forEach(seg => line('trk', all(seg, 'trkpt').map(gpt), kid(el, 'name'), kid(el, 'desc'))));
  all(doc, 'rte').forEach(el => line('rte', all(el, 'rtept').map(gpt), kid(el, 'name'), kid(el, 'desc')));
  // KML — Placemark 마다 이름 · 설명(+ ExtendedData) · 도형(Point · LineString · LinearRing(Polygon) · gx:Track — MultiGeometry 안도)
  const cs = el => { const c = all(el, 'coordinates')[0]; return c ? c.textContent.trim().split(/\s+/).map(v => { const [lon, lat, alt] = v.split(',').map(Number); return pt(lat, lon, alt); }).filter(ok) : []; };
  all(doc, 'Placemark').forEach(pm => {
    const name = kid(pm, 'name'), desc = [kid(pm, 'description'), ...all(pm, 'Data').map(d => `${d.getAttribute('name')}: ${kid(d, 'value')}`)].filter(Boolean).join('\n');
    all(pm, 'Point').forEach(el => { const p = cs(el)[0]; if (p) g.wpts.push({ name, desc, lat: p.lat, lon: p.lon }); });
    all(pm, 'LineString').forEach(el => line('ls', cs(el), name, desc));
    all(pm, 'LinearRing').forEach(el => { const c = cs(el); if (c.length > 2) g.polys.push({ name, desc, coords: c.map(p => [p.lat, p.lon]) }); });
    all(pm, 'Track').forEach(el => { const W = all(el, 'when');
      line('gx', all(el, 'coord').map((c, i) => { const [lon, lat, alt] = c.textContent.trim().split(/\s+/).map(Number); return pt(lat, lon, alt, W[i] ? Date.parse(W[i].textContent) : NaN); }), name, desc); });
  });
  return g;
}
// 항적 하나 — GPX trk(조각을 잇는다) → rte → KML gx:Track → LineString(첫째) → 점(2개 이상)
function gpxKmlTrack(g) {
  for (const k of ['trk', 'rte', 'gx', 'ls']) { const L = g.lines.filter(l => l.kind === k && l.pts.length > 1); if (L.length) return k === 'ls' ? L[0].pts : [].concat(...L.map(l => l.pts)); }
  return g.wpts.length > 1 ? g.wpts : [];
}
// 쓰기 — o: { name, wpts: [{ name, lat, lon }], route: [{ ident, lat, lon }], track: [{ lat, lon, altM, t, x? }] }
//   GPX: wpt · rte/rtept(이름) · trk/trkseg/trkpt(ele · time · x 가 있으면 fdr: 확장) / KML: Point · LineString · gx:Track(when · gx:coord — 앱에서 그대로 다시 연다)
function gpxKmlWrite(fmt, o) {
  const e = escHtml, nm = e(o.name || 'Track'), f6 = v => (+v).toFixed(6), W = o.wpts || [], R = o.route || [], T = o.track || [];
  const ext = p => { const v = p.x ? GPX_X_OUT.filter(([k]) => Number.isFinite(p.x[k])).map(([k, n, d]) => `<fdr:${n}>${p.x[k].toFixed(d)}</fdr:${n}>`).join('') : ''; return v ? `<extensions>${v}</extensions>` : ''; };
  const iso = t => Number.isFinite(t) ? new Date(t).toISOString() : '', al = p => Number.isFinite(p.altM) ? p.altM.toFixed(2) : '0', X = '<?xml version="1.0" encoding="UTF-8"?>\n';
  if (fmt === 'kml') return X + `<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2">\n<Document><name>${nm}</name>\n` +
    W.map(p => `<Placemark><name>${e(p.name)}</name><Point><coordinates>${f6(p.lon)},${f6(p.lat)},0</coordinates></Point></Placemark>\n`).join('') +
    (R.length ? `<Placemark><name>${nm}</name><LineString><coordinates>\n${R.map(p => `${f6(p.lon)},${f6(p.lat)},0`).join(' ')}\n</coordinates></LineString></Placemark>\n` : '') +
    (T.length ? `<Placemark><name>${nm}</name>\n<gx:Track>\n${T.map(p => `<when>${iso(p.t)}</when>`).join('\n')}\n${T.map(p => `<gx:coord>${f6(p.lon)} ${f6(p.lat)} ${al(p)}</gx:coord>`).join('\n')}\n</gx:Track>\n</Placemark>\n` : '') +
    '</Document></kml>';
  return X + '<gpx version="1.1" creator="FlightSimulator" xmlns="http://www.topografix.com/GPX/1/1" xmlns:fdr="urn:shinesong:fdr:1">\n' +
    W.map(p => `<wpt lat="${f6(p.lat)}" lon="${f6(p.lon)}"><name>${e(p.name)}</name></wpt>\n`).join('') +
    (R.length ? `<rte><name>${nm}</name>\n${R.map(p => `<rtept lat="${f6(p.lat)}" lon="${f6(p.lon)}"><name>${e(p.ident || p.name || '')}</name></rtept>`).join('\n')}\n</rte>\n` : '') +
    (T.length ? `<trk><name>${nm}</name><trkseg>\n${T.map(p => `<trkpt lat="${f6(p.lat)}" lon="${f6(p.lon)}"><ele>${al(p)}</ele><time>${iso(p.t)}</time>${ext(p)}</trkpt>`).join('\n')}\n</trkseg></trk>\n` : '') + '</gpx>';
}
function gpxKmlSave(base, fmt, o) {
  const kml = fmt === 'kml';
  appDownload(base + (kml ? '.kml' : '.gpx'), gpxKmlWrite(fmt, o), kml ? 'application/vnd.google-earth.kml+xml' : 'application/gpx+xml', 2000);
}
// 파일 고르기 — iOS 파일 앱은 accept 의 UTI 가 안 맞으면 GPX/KML 을 고를 수 없게(회색) 한다 → 거르지 않고, 읽은 뒤 가린다
function gpxKmlPick(cb) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.style.display = 'none'; document.body.appendChild(inp);
  inp.onchange = () => { const f = inp.files[0]; if (f) { const r = new FileReader(); r.onload = e => cb(e.target.result, f.name); r.readAsText(f); } inp.remove(); };
  inp.addEventListener('cancel', () => inp.remove());
  inp.click();
}

// ══ 강평 창 ══
const _dbf = { open: false, cur: -1, frac: 0, live: true, play: 0, playT: null, track: null, tab: 'ev' };
// 재생 배속 — 누를 때마다 ×1 → ×2 → ×4 → ×8 → ×10. 기록은 1초에 한 줄이라 ×1 · ×2 처럼 느릴 때는
// 줄 사이를 이어(보간) 3D · 계기가 1초마다 뚝뚝 끊기지 않게 한다(_rpApply)
const DBF_SPEEDS = [1, 2, 4, 8, 10, 0.5], DBF_TICK_MS = 50;   // (0.5 — 3D 다시 보기에서 착함 · 호버를 천천히)
function _dbfSpdNext() { const i = DBF_SPEEDS.indexOf(_dbf.play); _dbf.play = DBF_SPEEDS[(i + 1) % DBF_SPEEDS.length]; }
function _dbfSpd() { return DBF_SPEEDS.includes(_dbf.play) ? _dbf.play : DBF_SPEEDS[0]; }
const _hms = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const _dbfWin = appModal('dbf-wrap', {
  attr: 'dbf', backdrop: false,   // 거의 온 화면 — 그래프 · 시간 막대를 끌다 밖에서 떼어도 닫히지 않게(예전처럼 ✕ 로 · 이제 Esc 도)
  init: w => _dbfBuild(w),
  onClick(k) {
    if (k === 'close') dbfClose();
    else if (k === 'rec') { fdr.on = !fdr.on; dbfRender(); }
    else if (k === 'csv') fdrSaveCsv();
    else if (k === 'gpx' || k === 'kml') fdrGpxKml(k);
    else if (k === 'imp') dbfPickAny();
    else if (k === 'hums') humsPick();
    else if (k === 'clr') Promise.resolve(uiConfirm('비행 기록을 모두 지울까요?')).then(ok => { if (ok) { fdrClear(); _dbf.cur = -1; _dbf.live = true; _dbfMap(false); dbfRender(); } });
    else if (k === 'map') _dbfMap(!_dbf.track);
    else if (k === 'play') _dbfPlay(!_dbf.playT);
    else if (k === 'spd') { _dbfSpdNext(); dbfRender(); }
    else if (k === 'live') { _dbf.live = true; _dbf.cur = -1; _dbfPlay(false); dbfRender(); }
    else if (k === 'ga' || k === 'gb') { const ci = _dbf.live || _dbf.cur < 0 ? fdr.rows.length - 1 : _dbf.cur; _grade[k === 'ga' ? 'a' : 'b'] = ci; if (k === 'ga') _grade.tgt = { alt: null, ias: null, hdg: null }; _dbfTab('gr'); dbfRender(); }
    else if (k === 'r3d') dbfReplay(true);
    else if (k === 'save') Promise.resolve(uiPrompt('저장할 비행 이름', `비행 ${new Date().toLocaleString()}`)).then(n => { if (n) fdrSaveFlight(n); });
    else if (k === 'list') _dbfListOpen();
    else if (k === 'report') fdrReport();
    else if (k.startsWith('tab:')) _dbfTab(k.slice(4));
  },
  onClose: () => _dbfStop(),
});
function _dbfBuild(w) {
  w.innerHTML = `<div class="dbf-box">
    <div class="dbf-bar"><b>📋 비행 강평 (DEBRIEF)</b>
      <button class="sim-btn" data-dbf="rec"></button><button class="sim-btn" data-dbf="map">지도에 항적</button>
      <button class="sim-btn" data-dbf="csv">CSV 저장</button><button class="sim-btn" data-dbf="gpx" title="항적을 GPX 로 저장(자리 · 고도 · 시간)">GPX</button><button class="sim-btn" data-dbf="kml" title="항적을 KML 로 저장(Google Earth — gx:Track)">KML</button>
      <button class="sim-btn" data-dbf="imp" title="GPX · KML · HUMS 파일을 열어 강평 · 다시 보기">📂 열기</button><button class="sim-btn" data-dbf="hums" title="흰수리 HUMS(zip · MFLIT.HSD)를 GPX · KML 로 바꾸고 강평에 올린다">🛩 HUMS</button><button class="sim-btn" data-dbf="save" title="이 기기에 비행을 저장(최대 30개)">비행 저장</button>
      <button class="sim-btn" data-dbf="list" title="저장한 비행 열기">저장 목록</button><button class="sim-btn" data-dbf="report" title="한 장짜리 강평 보고서(인쇄 · PDF)">보고서</button>
      <button class="sim-btn" data-dbf="clr">지우기</button>
      <button class="sim-btn dbf-x" data-dbf="close" title="닫기">✕</button></div>
    <div class="dbf-sum" data-dbf-v="sum"></div>
    <div class="dbf-main"><canvas class="dbf-trk" data-dbf-c="trk"></canvas><canvas class="dbf-chart" data-dbf-c="chart"></canvas></div>
    <div class="dbf-ctl"><button class="sim-btn" data-dbf="play">▶</button><button class="sim-btn" data-dbf="spd">×1</button>
      <input type="range" class="dbf-rng" min="0" max="0" value="0" data-dbf-v="rng"><button class="sim-btn" data-dbf="live">LIVE</button>
      <button class="sim-btn" data-dbf="ga" title="채점 구간 시작 = 지금 시각">A</button><button class="sim-btn" data-dbf="gb" title="채점 구간 끝 = 지금 시각">B</button>
      <button class="sim-btn" data-dbf="r3d" title="기록한 비행을 3D 화면에서 다시 본다">3D 다시 보기</button></div>
    <div class="dbf-bot"><div class="dbf-read" data-dbf-v="read"></div>
      <div class="dbf-side"><div class="dbf-tabs"><button class="sim-btn on" data-dbf="tab:ev">사건</button><button class="sim-btn" data-dbf="tab:gr">채점</button></div>
        <div class="dbf-ev" data-dbf-v="ev"></div><div class="dbf-gr" data-dbf-v="gr" style="display:none"></div></div></div></div>`;
  // 사건 줄을 누르면 그 순간으로(단추는 위 onClick)
  w.addEventListener('click', e => { if (e.target.closest('[data-dbf]')) return; const ev = e.target.closest('[data-ev]'); if (ev) _dbfSeek(+ev.dataset.ev); });
  // 채점 — 목표 · 허용 · 쓰기
  w.addEventListener('change', e => {
    const i = e.target.closest('[data-gr]'); if (!i) return;
    const [f, key] = i.dataset.gr.split(':');
    if (f === 'use') _grade.use[key] = i.checked; else { const v = parseFloat(i.value); _grade[f][key] = Number.isFinite(v) ? v : null; }
    dbfRender();
  });
  w.querySelector('[data-dbf-v="rng"]').addEventListener('input', e => _dbfSeek(+e.target.value));
  // 그래프 · 항적을 눌러(끌어) 그 순간으로
  const chart = w.querySelector('[data-dbf-c="chart"]');
  const seekChart = e => { if (!(e.buttons & 1) && e.type !== 'pointerdown') return; const r = chart.getBoundingClientRect(), n = fdr.rows.length; if (n < 2) return;
    const L0 = 46, f = clamp((e.clientX - r.left - L0) / (r.width - L0 - 8), 0, 1); _dbfSeek(Math.round(f * (n - 1))); };
  chart.addEventListener('pointerdown', seekChart); chart.addEventListener('pointermove', seekChart);
}
function _dbfSeek(i) { _dbf.live = false; _dbf.frac = 0; _dbf.cur = clamp(i | 0, 0, fdr.rows.length - 1); dbfRender(); _rpApply(); }
function _dbfTab(t) {
  const w = document.getElementById('dbf-wrap'); if (!w) return; _dbf.tab = t;
  w.querySelector('[data-dbf-v="ev"]').style.display = t === 'ev' ? '' : 'none';
  w.querySelector('[data-dbf-v="gr"]').style.display = t === 'gr' ? '' : 'none';
  w.querySelectorAll('[data-dbf^="tab:"]').forEach(b => b.classList.toggle('on', b.dataset.dbf === 'tab:' + t));
  dbfRender();
}
// ── 채점(평가 구간 A ~ B) ──
// 고도 · 속도 · 기수를 목표 ± 허용 안에 지킨 시간의 몫(%)을 본다. 목표를 비우면 구간 시작 값이 목표다.
// 점수 = 고른 항목의 '허용 안' 몫의 평균 · 등급 — 90 우수 · 75 만족 · 60 보통 · 그 밑 미흡
const _grade = { a: -1, b: -1, tgt: { alt: null, ias: null, hdg: null }, tol: { alt: 100, ias: 10, hdg: 10 }, use: { alt: true, ias: true, hdg: true } };
const _GR = { alt: ['고도', 'ft', r => r.alt], ias: ['속도', 'kt', r => r.ias], hdg: ['기수', '°', r => r.hdg] };
function fdrGrade(a = _grade.a, b = _grade.b, opt = _grade) {
  const rows = fdr.rows; if (!(a >= 0 && b > a && b < rows.length)) return null;
  const seg = rows.slice(a, b + 1), out = { a, b, dur: seg[seg.length - 1].t - seg[0].t, items: [], score: 0, grade: '' };
  for (const k of Object.keys(_GR)) {
    if (!opt.use[k]) continue;
    const f = _GR[k][2], tgt = Number.isFinite(opt.tgt[k]) ? opt.tgt[k] : f(seg[0]), tol = opt.tol[k];
    let inN = 0, max = 0, sq = 0;
    seg.forEach(r => { let d = f(r) - tgt; if (k === 'hdg') d = ((d + 540) % 360) - 180; const ad = Math.abs(d); if (ad <= tol) inN++; max = Math.max(max, ad); sq += d * d; });
    out.items.push({ k, name: _GR[k][0], unit: _GR[k][1], tgt, tol, inPct: 100 * inN / seg.length, maxDev: max, rms: Math.sqrt(sq / seg.length) });
  }
  if (out.items.length) out.score = out.items.reduce((s0, x) => s0 + x.inPct, 0) / out.items.length;
  out.grade = out.score >= 90 ? '우수' : out.score >= 75 ? '만족' : out.score >= 60 ? '보통' : '미흡';
  return out;
}
function _dbfGradeHtml() {
  const rows = fdr.rows, a = _grade.a, b = _grade.b;
  const seg = a >= 0 && b > a && b < rows.length;
  let h = `<div class="gr-seg">구간 <b>A ${a >= 0 && rows[a] ? _hms(rows[a].t) : '—'}</b> ~ <b>B ${b >= 0 && rows[b] ? _hms(rows[b].t) : '—'}</b>` +
    (seg ? '' : ' <span class="dbf-m">— 시간 막대를 옮겨 A · B 를 누르십시오</span>') + '</div><table class="gr-t"><tr><th></th><th>목표</th><th>±허용</th><th>안(%)</th><th>최대</th><th>RMS</th></tr>';
  const R = seg ? fdrGrade() : null;
  for (const k of Object.keys(_GR)) {
    const it = R && R.items.find(x => x.k === k), dflt = seg ? _GR[k][2](rows[a]).toFixed(0) : '';
    h += `<tr><td><label><input type="checkbox" data-gr="use:${k}" ${_grade.use[k] ? 'checked' : ''}> ${_GR[k][0]}</label></td>` +
      `<td><input type="number" data-gr="tgt:${k}" value="${_grade.tgt[k] ?? ''}" placeholder="${dflt}"></td><td><input type="number" data-gr="tol:${k}" value="${_grade.tol[k]}"></td>` +
      (it ? `<td class="${it.inPct >= 90 ? 'ok' : it.inPct >= 60 ? '' : 'bad'}">${it.inPct.toFixed(0)}</td><td>${it.maxDev.toFixed(0)}</td><td>${it.rms.toFixed(0)}</td>` : '<td>—</td><td>—</td><td>—</td>') + '</tr>';
  }
  h += '</table>' + (R ? `<div class="gr-sum">점수 <b>${R.score.toFixed(0)}</b> · <b class="gr-${R.grade}">${R.grade}</b> · ${_hms(R.dur)}</div>` : '');
  return h;
}
// 기록 시간으로 sec 초만큼 나아간다 — 줄 사이 간격(r.t)을 따라(보통 1초)
function _dbfStep(sec) {
  const rows = fdr.rows, n = rows.length; if (n < 2) return;
  const c0 = _dbf.cur;
  let left = sec;
  while (left > 0 && _dbf.cur < n - 1) {
    const gap = Math.max(0.05, (rows[_dbf.cur + 1].t - rows[_dbf.cur].t) || 1), need = (1 - _dbf.frac) * gap;
    if (left < need) { _dbf.frac += left / gap; left = 0; }
    else { left -= need; _dbf.cur++; _dbf.frac = 0; }
  }
  // 3D 다시 보기의 A ~ B 구간 반복 — B 를 지나면 A 로 돌아간다
  if (_rp.on && _rp.loop && _grade.a >= 0 && _grade.b > _grade.a && _dbf.cur >= _grade.b) { _dbf.cur = _grade.a; _dbf.frac = 0; }
  else if (_dbf.cur >= n - 1) { _dbf.cur = n - 1; _dbf.frac = 0; _dbfPlay(false); }
  if (_rp.on && _dbf.cur > c0) _rpEvents(c0, _dbf.cur);
  if (_dbf.cur !== c0) dbfRender();      // 그래프 · 표는 줄이 바뀔 때만 다시 그린다
  _rpApply();
}
function _dbfPlay(on) {
  clearInterval(_dbf.playT); _dbf.playT = null;
  if (on && fdr.rows.length > 1) {
    _dbf.live = false; if (_dbf.cur < 0 || _dbf.cur >= fdr.rows.length - 1) { _dbf.cur = 0; _dbf.frac = 0; }
    let last = performance.now();
    _dbf.playT = setInterval(() => {
      const now = performance.now(), dt = Math.min(0.25, (now - last) / 1000); last = now;
      _dbfStep(dt * _dbfSpd());
    }, DBF_TICK_MS);
  }
  dbfRender();
}
// 지도(leaflet)에 항적을 겹친다 — 고도에 따라 색
function _dbfMap(on) {
  try {
    if (_dbf.track) { leafMap.removeLayer(_dbf.track); _dbf.track = null; }
    if (on && fdr.rows.length > 1 && typeof L !== 'undefined' && typeof leafMap !== 'undefined') {
      const ll = fdr.rows.map(r => [r.lat, r.lon]);
      _dbf.track = L.polyline(ll, { color: '#ff40ff', weight: 3, opacity: 0.9, dashArray: '6 4' }).addTo(leafMap);
      leafMap.fitBounds(_dbf.track.getBounds(), { padding: [30, 30] });
    }
  } catch (e) { _swallow(e); }
  dbfRender();
}
function dbfOpen() { _dbfWin.open(); _dbf.open = true; if (!DBF_SPEEDS.includes(_dbf.play)) _dbf.play = DBF_SPEEDS[0]; dbfRender(); }
function _dbfStop() { _dbf.open = false; _dbfPlay(false); }
function dbfClose() { if (_dbfWin.isOpen()) _dbfWin.close(); else _dbfStop(); }   // 닫혀 있어도 재생은 멈춘다(예전처럼)
function toggleDebrief() { if (_dbf.open) dbfClose(); else dbfOpen(); }
const _altCol = a => { const f = clamp(a / 5000, 0, 1); return `hsl(${Math.round(200 - f * 200)},90%,55%)`; };   // 0ft 청록 → 5,000ft 빨강
function _cvs(c) {
  const r = c.getBoundingClientRect(), f = canvasFit(c, { w: Math.max(10, r.width), h: Math.max(10, r.height) });
  const g = c.getContext('2d'); g.setTransform(f.d, 0, 0, f.d, 0, 0); return { g, w: r.width, h: r.height };
}
function dbfRender() {
  const w = document.getElementById('dbf-wrap'); if (!w || !_dbf.open) return;
  const rows = fdr.rows, n = rows.length, ci = _dbf.live || _dbf.cur < 0 ? n - 1 : _dbf.cur, cur = rows[ci];
  const q = k => w.querySelector(`[data-dbf-v="${k}"]`), btn = k => w.querySelector(`[data-dbf="${k}"]`);
  btn('rec').textContent = fdr.on ? '● REC' : '○ REC 꺼짐'; btn('rec').classList.toggle('on', fdr.on);
  btn('map').classList.toggle('on', !!_dbf.track); btn('play').textContent = _dbf.playT ? '❚❚' : '▶'; btn('spd').textContent = '×' + _dbfSpd();
  btn('live').classList.toggle('on', _dbf.live);
  const rng = q('rng'); rng.max = String(Math.max(0, n - 1)); rng.value = String(Math.max(0, ci));
  // 요약
  const s = fdrSummary(), kv = (k, v, warn) => `<span class="${warn ? 'warn' : ''}"><em>${k}</em>${v}</span>`;
  q('sum').innerHTML = n ? kv('기록', _hms(s.dur)) + kv('비행', _hms(s.airS)) + kv('최고 고도', s.maxAlt.toFixed(0) + ' ft') + kv('최고 속도', s.maxIas.toFixed(0) + ' kt') +
    kv('최고 TQ', s.maxTq.toFixed(0) + '%', s.tqOverS > 0) + (s.maxTot > 0 ? kv('최고 TOT', s.maxTot.toFixed(0) + '°C') : '') + kv('TQ 연속한계↑', _hms(s.tqContS), s.tqContS > 0) + kv('TQ 최대한계↑', _hms(s.tqOverS), s.tqOverS > 0) +
    kv('VNE↑', _hms(s.vneS), s.vneS > 0) + kv('낮은 NR', _hms(s.nrLowS), s.nrLowS > 0) + kv('착륙', `${s.landings}${s.hardLdg ? ` (거친 ${s.hardLdg})` : ''}`, s.hardLdg > 0) + kv('AFCS 풀림', String(s.drops), s.drops > 0) + (s.rbOk + s.rbBad ? kv('리드백', `정확 ${s.rbOk} · 틀림 ${s.rbBad}`, s.rbBad > 0) : '') + (s.exceed ? kv('점검 필요', s.exceed + '건', true) : '')
    : '<span>아직 기록이 없습니다 — 비행(▶)을 시작하면 1초마다 적습니다.</span>';
  // 읽기
  q('read').innerHTML = cur ? `<b>${_hms(cur.t)}</b> · ALT ${cur.alt.toFixed(0)} ft · IAS ${cur.ias.toFixed(0)} kt · HDG ${String(Math.round(cur.hdg) % 360).padStart(3, '0')}° · VS ${cur.vs.toFixed(0)} fpm · TQ ${cur.tq.toFixed(0)}% · NR ${cur.nr.toFixed(0)}% · BANK ${cur.bnk.toFixed(0)}° · PITCH ${cur.pit.toFixed(1)}°<br>` +
    (_fdrEngTxt(cur) ? `<span class="dbf-m">${_fdrEngTxt(cur)}</span><br>` : '') +
    `<span class="dbf-m">AFCS ${cur.modes || '—'} · ${cur.eng || ''} · ${cur.gnd ? '지상' : '공중'}</span>` : '';
  // 사건
  const evh = fdr.ev.slice(-200).map(e => `<div data-ev="${e.i}" class="${e.kind} ${e.i <= ci && (!fdr.ev[fdr.ev.indexOf(e) + 1] || fdr.ev[fdr.ev.indexOf(e) + 1].i > ci) ? 'cur' : ''}"><b>${_hms(e.t)}</b> ${e.txt}</div>`).join('');
  domSet(q('ev'), 'html', evh || '<div>사건 없음</div>');
  if (_dbf.tab === 'gr') { const gEl = q('gr'), gh = _dbfGradeHtml(); if (gEl.dataset.h !== gh && !gEl.contains(document.activeElement)) { gEl.dataset.h = gh; gEl.innerHTML = gh; } }
  _dbfTrack(w.querySelector('[data-dbf-c="trk"]'), rows, ci);
  _dbfChart(w.querySelector('[data-dbf-c="chart"]'), rows, ci);
}
// 엔진 한 줄 — 엔진마다 TQ · NG · TOT(· NP · 연료 흐름 · 컬렉티브) — 엔진 칸이 없는 기록이면 ''
function _fdrEngTxt(r) {
  if (!r || !Number.isFinite(r.tq1)) return '';
  const p = (k, d = 0) => Number.isFinite(r[k]) ? r[k].toFixed(d) : '—', two = (k, d) => `${p(k + 1, d)}/${p(k + 2, d)}`;
  return `ENG 1/2 · TQ ${two('tq', 0)}% · NG ${two('ng', 1)}% · NP ${two('np', 0)}% · TOT ${two('tgt', 0)}°C` +
    (Number.isFinite(r.ff1) ? ` · FF ${two('ff', 0)} pph` : '') + (Number.isFinite(r.coll) ? ` · COLL ${p('coll')}%` : '');
}
function _dbfTrack(c, rows, ci) {
  const { g, w, h } = _cvs(c);
  g.fillStyle = '#0b1218'; g.fillRect(0, 0, w, h);
  if (rows.length < 2) { g.fillStyle = '#567'; g.font = '13px Arial'; g.textAlign = 'center'; g.fillText('항적', w / 2, h / 2); return; }
  let la0 = 90, la1 = -90, lo0 = 180, lo1 = -180;
  rows.forEach(r => { la0 = Math.min(la0, r.lat); la1 = Math.max(la1, r.lat); lo0 = Math.min(lo0, r.lon); lo1 = Math.max(lo1, r.lon); });
  const kx = Math.cos(((la0 + la1) / 2) * D2R), sx = Math.max(1e-5, (lo1 - lo0) * kx), sy = Math.max(1e-5, la1 - la0);
  const pad = 22, sc = Math.min((w - 2 * pad) / sx, (h - 2 * pad) / sy);
  const X = r => w / 2 + ((r.lon - (lo0 + lo1) / 2) * kx) * sc, Y = r => h / 2 - (r.lat - (la0 + la1) / 2) * sc;
  // 축척 막대(NM)
  const nmPx = sc / 60; let nm = 1; while (nm * nmPx < 40) nm *= nm === 1 ? 2 : nm === 2 ? 2.5 : 2; while (nm * nmPx > 140 && nm > 0.1) nm /= 2;
  g.strokeStyle = '#8aa'; g.lineWidth = 1; g.beginPath(); g.moveTo(10, h - 12); g.lineTo(10 + nm * nmPx, h - 12); g.stroke();
  g.fillStyle = '#8aa'; g.font = '11px Arial'; g.textAlign = 'left'; g.fillText(`${nm} NM`, 12 + nm * nmPx, h - 8);
  g.lineWidth = 2.5; g.lineCap = 'round';
  for (let i = 1; i < rows.length; i++) {
    g.strokeStyle = _altCol(rows[i].alt); g.globalAlpha = i <= ci ? 1 : 0.25;
    g.beginPath(); g.moveTo(X(rows[i - 1]), Y(rows[i - 1])); g.lineTo(X(rows[i]), Y(rows[i])); g.stroke();
  }
  g.globalAlpha = 1;
  // 사건 점
  fdr.ev.forEach(e => { const r = rows[e.i]; if (!r || !e.kind) return; g.fillStyle = e.kind === 'err' ? '#ff5252' : '#ffb000'; g.beginPath(); g.arc(X(r), Y(r), 3.5, 0, 7); g.fill(); });
  // 시작(S) · 지금(기체)
  g.fillStyle = '#fff'; g.font = 'bold 11px Arial'; g.textAlign = 'center'; g.fillText('S', X(rows[0]), Y(rows[0]) - 6);
  const r = rows[ci]; if (r) {
    g.save(); g.translate(X(r), Y(r)); g.rotate(((typeof toTrue === 'function' ? toTrue(r.hdg) : r.hdg) || 0) * D2R);
    g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 7); g.lineTo(0, 4); g.lineTo(-6, 7); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  // 고도 색 띠
  for (let i = 0; i < 50; i++) { g.fillStyle = _altCol(i * 100); g.fillRect(w - 18, h - 20 - i * 2, 10, 2); }
  g.fillStyle = '#8aa'; g.font = '10px Arial'; g.textAlign = 'right'; g.fillText('5000', w - 20, h - 116); g.fillText('0 ft', w - 20, h - 18);
}
function _dbfChart(c, rows, ci) {
  const { g, w, h } = _cvs(c);
  g.fillStyle = '#0b1218'; g.fillRect(0, 0, w, h);
  // 칸마다 [이름, 값, 색(, 둘째 값, 색)] — 엔진 칸이 있는 기록(HUMS · 비행 기록)이면 TQ 는 엔진마다 두 줄 · TOT 칸을 더한다
  const eng = rows.some(r => Number.isFinite(r.tq1)), tg = eng && rows.some(r => r.tgt1 > 0);
  const S4 = [['ALT ft', r => r.alt, '#4fc3f7'], ['IAS kt', r => r.ias, '#81c784'],
    eng ? ['TQ1 · TQ2 %', r => r.tq1, '#ffb74d', r => r.tq2, '#fff176'] : ['TQ %', r => r.tq, '#ffb74d'],
    ...(tg ? [['TOT1 · TOT2 °C', r => r.tgt1, '#ff8a65', r => r.tgt2, '#f48fb1']] : []), ['VS fpm', r => r.vs, '#ce93d8']];
  const AF = 42;                                              // 맨 아래 AFCS 축 띠(컬렉티브 · 피치 · 롤)
  const L0 = 46, R0 = 8, n = rows.length, bh = (h - AF) / S4.length;
  let cont = 100, red = 113; try { cont = tqLimitCont(); red = tqLimitRed(); } catch (e) { _swallow(e); }
  S4.forEach(([name, f, col, f2, col2], k) => {
    const y0 = k * bh + 4, y1 = (k + 1) * bh - 6, FS = f2 ? [[f, col], [f2, col2]] : [[f, col]];
    g.strokeStyle = '#1e2b36'; g.strokeRect(L0, y0, w - L0 - R0, y1 - y0);
    g.fillStyle = col; g.font = 'bold 11px Arial'; g.textAlign = 'left'; g.fillText(name, L0 + 6, y0 + 13);
    if (n < 2) return;
    let lo = Infinity, hi = -Infinity; rows.forEach(r => FS.forEach(([ff]) => { const v = ff(r); if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }));
    if (!Number.isFinite(lo)) { lo = 0; hi = 10; }
    if (name.startsWith('TQ')) { lo = 0; hi = Math.max(hi, red + 5); } else if (name.startsWith('VS')) { const m = Math.max(500, Math.abs(lo), Math.abs(hi)); lo = -m; hi = m; } else { lo = Math.min(0, lo); hi = Math.max(hi, lo + 10); }
    const Y = v => y1 - (v - lo) / (hi - lo) * (y1 - y0), X = i => L0 + i / (n - 1) * (w - L0 - R0);
    g.fillStyle = '#7d8a96'; g.font = '10px Arial'; g.textAlign = 'right'; g.fillText(hi.toFixed(0), L0 - 3, y0 + 9); g.fillText(lo.toFixed(0), L0 - 3, y1);
    if (name.startsWith('TQ')) [[cont, '#ffcc00'], [red, '#ff4444']].forEach(([v, cc]) => { g.strokeStyle = cc; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(L0, Y(v)); g.lineTo(w - R0, Y(v)); g.stroke(); g.setLineDash([]); });
    if (name.startsWith('VS')) { g.strokeStyle = '#33424f'; g.beginPath(); g.moveTo(L0, Y(0)); g.lineTo(w - R0, Y(0)); g.stroke(); }
    const step = Math.max(1, Math.floor(n / (w - L0)));
    FS.forEach(([ff, cc]) => {
      g.strokeStyle = cc; g.lineWidth = 1.5; g.beginPath(); let pen = false;
      for (let i = 0; i < n; i += step) { const v = ff(rows[i]); if (!Number.isFinite(v)) { pen = false; continue; } const x = X(i), y = Y(v); if (pen) g.lineTo(x, y); else g.moveTo(x, y); pen = true; }
      g.stroke(); g.lineWidth = 1;
    });
  });
  // AFCS 축 띠 — 그 순간 각 축을 잡은 모드(COLL: ALT · CRHT · G/S · PITCH: IAS · ALT(P) · GSPD · ROLL: HDG · NAV · GSPD)
  {
    const y0 = h - AF + 2, lh = (AF - 6) / 3, X = i => L0 + (n > 1 ? i / (n - 1) : 0) * (w - L0 - R0);
    const AX = [['COLL', ms => ms.includes('CRHT') ? 'CRHT' : ms.includes('G/S') ? 'G/S' : ms.includes('ALT') ? 'ALT' : ''],
                ['PITCH', ms => ms.includes('GSPD') ? 'GSPD' : ms.includes('ALT(P)') ? 'ALT' : ms.includes('IAS') ? 'IAS' : ''],
                ['ROLL', ms => ms.includes('GSPD') ? 'GSPD' : ms.includes('NAV') ? 'NAV' : ms.includes('HDG') ? 'HDG' : '']];
    const COL = { ALT: '#4fc3f7', CRHT: '#26a69a', 'G/S': '#ff66ff', IAS: '#81c784', GSPD: '#ffb74d', NAV: '#ce93d8', HDG: '#90caf9' };
    AX.forEach(([nm, f], k) => {
      const yy = y0 + k * lh;
      g.fillStyle = '#7d8a96'; g.font = '9px Arial'; g.textAlign = 'right'; g.fillText(nm, L0 - 3, yy + lh - 2);
      g.strokeStyle = '#1e2b36'; g.strokeRect(L0, yy, w - L0 - R0, lh - 1);
      let run = null;
      const flush = (iEnd) => { if (run && run.m) { const xa = X(run.i), xb = X(iEnd); g.fillStyle = COL[run.m] || '#999'; g.globalAlpha = 0.75; g.fillRect(xa, yy + 1, Math.max(1, xb - xa), lh - 3); g.globalAlpha = 1;
        if (xb - xa > 26) { g.fillStyle = '#0b1218'; g.font = 'bold 9px Arial'; g.textAlign = 'left'; g.fillText(run.m, xa + 3, yy + lh - 3); } } };
      for (let i = 0; i < n; i++) { const ms = (rows[i].modes || '').split(' '), m = f(ms); if (!run || run.m !== m) { if (run) flush(i); run = { i, m }; } }
      if (run) flush(n - 1);
    });
  }
  // 채점 구간(A ~ B) 그늘
  if (n >= 2 && _grade.a >= 0) {
    const xa = L0 + _grade.a / (n - 1) * (w - L0 - R0), xb = _grade.b > _grade.a ? L0 + Math.min(n - 1, _grade.b) / (n - 1) * (w - L0 - R0) : xa + 2;
    g.fillStyle = 'rgba(0,229,255,0.10)'; g.fillRect(xa, 0, Math.max(2, xb - xa), h);
    g.fillStyle = '#00e5ff'; g.font = 'bold 10px Arial'; g.textAlign = 'center'; g.fillText('A', xa, 10); if (_grade.b > _grade.a) g.fillText('B', xb, 10);
  }
  if (n >= 2 && ci >= 0) {
    const x = L0 + ci / (n - 1) * (w - L0 - R0);
    g.strokeStyle = '#fff'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#fff'; g.font = '10px Arial'; g.textAlign = 'center'; g.fillText(_hms(rows[ci].t), Math.min(w - 20, Math.max(L0 + 14, x)), h - 1);
  }
}
// ── 비행 저장(이 기기 IndexedDB 'shinesong' · 'flights' · 최대 30개) · 불러오기 · 보고서 ──
// 표본은 칸 배열로 줄여 담는다. 불러오면 기록은 멈추고(REC 꺼짐) 그 비행을 강평 창에서 본다.
// 목록은 메모리(_fdrStore)에 두고 바뀔 때마다 IndexedDB 에 적는다(localStorage 5MB 한계를 벗어난다).
// 예전 localStorage 'fdrSaved' 는 처음 열 때 옮기고 지운다. IndexedDB 를 못 쓰면 localStorage 로 돌아간다.
const FDR_SAVE_KEY = 'fdrSaved', FDR_SAVE_MAX = 30, FDR_LS_MAX = 8;
const _FDR_F = ['t', 'lat', 'lon', 'alt', 'ias', 'hdg', 'vs', 'tq', 'nr', 'bnk', 'pit', 'gnd', 'modes', 'eng', 'tqOver', 'vneOver', 'nrLow'];
let _fdrStore = null, _fdrIdb = null;      // _fdrIdb: IDBDatabase · false(못 씀) · null(여는 중)
function _fdrLsList() { try { const a = lsJson(FDR_SAVE_KEY, []); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function _fdrIdbOpen() {
  return new Promise(ok => {
    try {
      const q = indexedDB.open('shinesong', 1);
      q.onupgradeneeded = () => { const db = q.result; if (!db.objectStoreNames.contains('flights')) db.createObjectStore('flights'); };
      q.onsuccess = () => ok(q.result); q.onerror = () => ok(false); q.onblocked = () => ok(false);
    } catch (e) { ok(false); }
  });
}
// 처음 한 번 — IndexedDB 에서 읽어 메모리에 올리고, 옛 localStorage 목록이 있으면 합쳐 옮긴다
const fdrStoreReady = (async () => {
  const ls = _fdrLsList();
  if (typeof indexedDB === 'undefined') { _fdrIdb = false; _fdrStore = _fdrStore || ls; return; }
  const db = await _fdrIdbOpen();
  if (!db) { _fdrIdb = false; _fdrStore = _fdrStore || ls; return; }
  const got = await new Promise(ok => { try { const r = db.transaction('flights').objectStore('flights').get('list'); r.onsuccess = () => ok(Array.isArray(r.result) ? r.result : []); r.onerror = () => ok([]); } catch (e) { ok([]); } });
  _fdrIdb = db;
  const mem = _fdrStore || [];                                  // 여는 사이에 저장한 것
  const seen = new Set(), all = [];
  [...mem, ...got, ...ls].forEach(r => { const k = r && (r.at + '|' + r.name); if (r && !seen.has(k)) { seen.add(k); all.push(r); } });
  all.sort((x, y) => (y.at || 0) - (x.at || 0)); all.length = Math.min(all.length, FDR_SAVE_MAX);
  _fdrStore = all;
  if (ls.length || mem.length) { await _fdrPersist(); try { if (ls.length) lsDel(FDR_SAVE_KEY); } catch (e) { _swallow(e); } }
})();
fdrStoreReady.then(() => fdrMigrateRec()).catch(_swallow);
// 예전 지도 REC 항적(단순화 3) — 로그북(IndexedDB 'TrackLog')과 끊긴 녹화(localStorage 'trkRecBackup')를 저장 비행으로 옮기고 지운다.
//   다 담기지 않으면(30개 넘침 · 저장 실패) 옛 자료를 남겨 두고 다음에 다시 본다. 옮긴 수를 돌려준다.
async function fdrMigrateRec() {
  if (!_fdrIdb) return 0;
  const out = [], add = (pts, at) => {
    const rows = _fdrFromPts(pts); if (!rows) return;
    const d = new Date(pts[0].t), p = n => String(n).padStart(2, '0');
    out.push(_fdrPack(`REC 항적 ${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`, rows, { at, ac: 'rec', t0: pts[0].t, ev: [{ t: 0, i: 0, txt: `지도 REC 항적 (${pts.length}점)`, kind: '' }] }));
  };
  const bak = lsJson('trkRecBackup', null);
  if (Array.isArray(bak) && bak.length > 1) { const pts = bak.map(a => ({ lat: a[0], lon: a[1], altM: a[2], t: a[3] })); add(pts, pts[pts.length - 1].t); }
  const db = await new Promise(ok => {
    try {
      const q = indexedDB.open('TrackLog');
      q.onupgradeneeded = () => q.transaction.abort();           // 없던 것 — 만들지 않는다
      q.onerror = q.onblocked = () => ok(false);
      q.onsuccess = () => {
        const done = recs => { q.result.close(); (recs || []).forEach(r => add(r.pts || [], r.id)); ok(!!recs); };
        try { const r = q.result.transaction('tracks').objectStore('tracks').getAll(); r.onsuccess = () => done(r.result); r.onerror = () => done(null); } catch (e) { done(null); }
      };
    } catch (e) { ok(false); }
  });
  if (!bak && !db) return 0;
  if (out.length) {
    const key = r => r.at + '|' + r.name, have = new Set(_fdrStore.map(key));
    _fdrStore = _fdrStore.concat(out.filter(r => !have.has(key(r)))).sort((x, y) => (y.at || 0) - (x.at || 0)).slice(0, FDR_SAVE_MAX);
    const kept = new Set(_fdrStore.map(key));
    if (!(await _fdrPersist()) || !out.every(r => kept.has(key(r)))) return 0;
  }
  lsDel('trkRecBackup');
  if (db) await new Promise(ok => { try { const d = indexedDB.deleteDatabase('TrackLog'); d.onsuccess = d.onerror = d.onblocked = () => ok(); } catch (e) { _swallow(e); ok(); } });
  return out.length;
}
function _fdrPersist() {
  const a = _fdrStore || [];
  if (_fdrIdb) return new Promise(ok => {
    try { const tx = _fdrIdb.transaction('flights', 'readwrite'); tx.objectStore('flights').put(a, 'list'); tx.oncomplete = () => ok(true); tx.onerror = tx.onabort = () => { uiToast('비행 저장 실패 — 저장 공간을 확인하십시오(도구 → 진단 기록)', 'err'); ok(false); }; }
    catch (e) { _swallow(e); ok(false); }
  });
  if (_fdrIdb === false) {                                      // localStorage — 8개 · 넘치면 오래된 것부터 버린다
    const b = a.slice(0, FDR_LS_MAX);
    for (;;) {
      if (lsSetJson(FDR_SAVE_KEY, b)) return Promise.resolve(true);
      if (b.length > 1) { b.pop(); continue; }
      uiToast('저장 공간이 모자랍니다 — CSV 로 저장하십시오', 'err'); return Promise.resolve(false);
    }
  }
  return fdrStoreReady.then(() => _fdrPersist());               // 아직 여는 중이면 열린 뒤에
}
function fdrSavedList() { return (_fdrStore || []).slice(); }
// 저장 비행 한 개 — 표본은 칸 배열로 줄인다(o: at · ac · ev · grade · t0 · f — 칸 이름(없으면 _FDR_F · HUMS 는 엔진 칸 FDR_ENG 를 더한다))
function _fdrPack(name, rows, o = {}) {
  const f = o.f || _FDR_F;
  return Object.assign({ name: String(name).slice(0, 60), at: Date.now(), ac: (typeof AC_TYPE !== 'undefined') ? AC_TYPE : '',
    rows: rows.map(r => f.map(k => typeof r[k] === 'number' ? +r[k].toFixed(k === 'lat' || k === 'lon' ? 6 : 1) : r[k])), ev: [], grade: { a: -1, b: -1 } }, o, { f });
}
function fdrSaveFlight(name) {
  if (!fdr.rows.length) { uiToast('저장할 기록이 없습니다'); return false; }
  const rec = _fdrPack(name, fdr.rows, { ev: fdr.ev, grade: { a: _grade.a, b: _grade.b }, t0: fdr.t0 });
  _fdrStore = _fdrStore || [];
  _fdrStore.unshift(rec); while (_fdrStore.length > FDR_SAVE_MAX) _fdrStore.pop();
  _fdrPersist();
  uiToast(`비행 "${rec.name}" 저장 (${fdr.rows.length}초)`);
  return true;
}
// 강평에 올린다(저장 비행 · 파일) — 기록은 멈춘다
function _fdrShow(rows, ev, name, grade, t0) {
  fdr.on = false; fdr.rows = rows; fdr.ev = ev || []; fdr.prev = rows[rows.length - 1] || null; fdr.t = fdr.prev ? fdr.prev.t : 0; fdr.nextT = fdr.t + 1; fdr.t0 = t0;
  _grade.a = grade ? grade.a : -1; _grade.b = grade ? grade.b : -1;
  _dbf.live = false; _dbf.cur = 0; _dbf.frac = 0; _dbf.loaded = name;
}
function fdrLoadFlight(i) {
  const r = fdrSavedList()[i]; if (!r) return false;
  const rows = r.rows.map(v => { const o = {}; r.f.forEach((k, j) => { o[k] = v[j]; }); return o; });
  _fdrShow(rows, r.ev, r.name, r.grade, r.t0 || (r.at || Date.now()) - (rows.length ? rows[rows.length - 1].t : 0) * 1000);
  uiToast(`저장한 비행 "${r.name}" — 기록은 멈췄습니다(● REC 로 다시 켭니다)`);
  dbfRender(); return true;
}
function fdrDeleteFlight(i) { if (!_fdrStore) return; _fdrStore.splice(i, 1); _fdrPersist(); }
// 들여오기(설정 파일) — 목록을 통째로 바꾼다
function fdrSavedReplace(a) { if (!Array.isArray(a)) return false; _fdrStore = a.slice(0, FDR_SAVE_MAX); _fdrPersist(); return true; }
const _dbfListWin = appModal('dbf-list', {   // 강평 위에 뜨는 저장 목록 — Esc 가 이것부터 닫게 같은 틀로
  attr: 'fl',
  onClick(v) {
    const [k, i] = v.split(':');
    if (k === 'open') { fdrLoadFlight(+i); _dbfListWin.close(); }
    else if (k === 'del') { fdrDeleteFlight(+i); _dbfListOpen(); }
  },
});
function _dbfListOpen() {
  const a = fdrSavedList();
  const w = _dbfListWin.el();
  const fmt = t => new Date(t).toLocaleString();
  w.innerHTML = `<div class="dbf-lbox"><div class="dbf-bar"><b>저장한 비행</b><button class="sim-btn" data-fl="x">✕</button></div>` +
    (a.length ? a.map((r, i) => `<div class="dbf-litem"><div><b>${String(r.name).replace(/</g, '&lt;')}</b><small>${{ b206: 'Bell 206', r22: 'R22', md500: '500MD', rec: '지도 REC' }[r.ac] || 'KUH-1CG'} · ${_hms(r.rows.length ? r.rows[r.rows.length - 1][0] - r.rows[0][0] : 0)} · ${fmt(r.at)}</small></div>` +
      `<button class="sim-btn" data-fl="open:${i}">열기</button><button class="sim-btn" data-fl="del:${i}">✕</button></div>`).join('') : '<div class="dbf-litem">저장한 비행이 없습니다.</div>') + '</div>';
  _dbfListWin.open();
}
// 보고서 — 새 창에 요약 · 항적 · 그래프 · 채점 · 사건을 한 장으로(인쇄 → PDF 로 저장)
function fdrReport() {
  if (!fdr.rows.length) { uiToast('기록이 없습니다'); return null; }
  const w = document.getElementById('dbf-wrap'); if (!w || !_dbf.open) dbfOpen();
  dbfRender();
  const box = document.getElementById('dbf-wrap');
  const trk = box.querySelector('[data-dbf-c="trk"]').toDataURL('image/png'), ch = box.querySelector('[data-dbf-c="chart"]').toDataURL('image/png');
  const s = fdrSummary(), G = fdrGrade(), esc = escHtml;
  const row = (k, v) => `<tr><th>${k}</th><td>${v}</td></tr>`;
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>비행 강평 보고서</title><style>
    body{font:13px -apple-system,'Segoe UI','Malgun Gothic',Arial,sans-serif;color:#111;margin:18px;} h1{font-size:20px;margin:0 0 4px} .sub{color:#555;margin-bottom:10px}
    table{border-collapse:collapse;margin:6px 0 12px} th,td{border:1px solid #bbb;padding:3px 8px;text-align:left} th{background:#eef2f5}
    .imgs{display:flex;gap:8px} .imgs img{width:49%;border:1px solid #bbb;background:#0b1218} .ev div{padding:1px 0} .err{color:#c00} .warn{color:#b60}
    @media print{.noprint{display:none}}</style></head><body>
    <div class="noprint" style="text-align:right"><button onclick="print()">🖨 인쇄 / PDF 저장</button></div>
    <h1>비행 강평 보고서</h1><div class="sub">${esc(_dbf.loaded || '이번 비행')} · ${acInfo().name} · 작성 ${new Date().toLocaleString()}</div>
    <table>${row('기록 · 비행', `${_hms(s.dur)} · ${_hms(s.airS)}`)}${row('최고 고도 · 속도 · 토크', `${s.maxAlt.toFixed(0)} ft · ${s.maxIas.toFixed(0)} kt · ${s.maxTq.toFixed(0)}%`)}
      ${row('토크 연속/최대 한계 넘음', `${_hms(s.tqContS)} / ${_hms(s.tqOverS)}`)}${row('VNE 넘음 · 낮은 NR', `${_hms(s.vneS)} · ${_hms(s.nrLowS)}`)}
      ${row('착륙(거친)', `${s.landings} (${s.hardLdg})`)}${row('AFCS 풀림 · 점검 필요', `${s.drops} · ${s.exceed || 0}건`)}</table>
    ${G ? `<h3>채점 — 구간 ${_hms(fdr.rows[G.a].t)} ~ ${_hms(fdr.rows[G.b].t)} · 점수 ${G.score.toFixed(0)} (${G.grade})</h3><table><tr><th>항목</th><th>목표</th><th>±허용</th><th>안(%)</th><th>최대</th><th>RMS</th></tr>` +
      G.items.map(x => `<tr><td>${x.name}</td><td>${x.tgt.toFixed(0)}${x.unit}</td><td>${x.tol}</td><td>${x.inPct.toFixed(0)}</td><td>${x.maxDev.toFixed(0)}</td><td>${x.rms.toFixed(0)}</td></tr>`).join('') + '</table>' : ''}
    <div class="imgs"><img src="${trk}" alt="항적"><img src="${ch}" alt="그래프"></div>
    <h3>사건</h3><div class="ev">${fdr.ev.map(e => `<div class="${e.kind}">${_hms(e.t)} — ${esc(e.txt)}</div>`).join('') || '없음'}</div>
    <p style="color:#777;margin-top:14px">서명(교관) ______________________ &nbsp; 서명(교육생) ______________________</p></body></html>`;
  // 새 탭에 연다 — 홈 화면 앱(PWA)에서도 앱 창을 덮지 않게 앵커로(00-ui.js uiOpenExternal)
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  uiOpenExternal(url); setTimeout(() => URL.revokeObjectURL(url), 60000);
  return html;
}

// ── 3D 다시 보기 — 기록한 자리 · 고도 · 자세를 비행 상태(S)에 얹어 3D 화면(조종석 · 외부)이 그대로 따라 그린다 ──
// 비행은 멈추고(PAUSE), 강평 창은 화면 아래 작은 막대로 줄어든다. 끝내면 다시 보기 전 상태로 돌아간다.
const _rp = { on: false, snap: null, loop: false, evTxt: '', evT: 0 };
// 다시 보는 동안 지나간 사건(이륙 · 착륙 · 모드 풀림 · 한계 넘음)을 막대 위에 잠깐 띄운다
function _rpEvents(i0, i1) {
  const e = fdr.ev.filter(x => x.i > i0 && x.i <= i1).pop();
  if (e) { _rp.evTxt = `${_hms(e.t)} ${e.txt}`; _rp.evKind = e.kind || ''; _rp.evT = performance.now(); }
}
// 사건 사이 건너뛰기(dir −1 · +1) — 지금 줄 앞 · 뒤의 가장 가까운 사건으로
function _rpJumpEv(dir) {
  const ci = Math.max(0, _dbf.cur), L = fdr.ev.map(x => x.i).filter(i => i >= 0 && i < fdr.rows.length).sort((a, b) => a - b);
  const to = dir > 0 ? L.find(i => i > ci) : L.filter(i => i < ci).pop();
  if (to === undefined) return false;
  _dbf.cur = to; _dbf.frac = 0; _rpEvents(to - 1, to); _rpApply(); dbfRender(); return true;
}
// 시간으로 앞뒤(초)
function _rpSkip(sec) {
  const rows = fdr.rows; if (rows.length < 2) return;
  const t = (rows[Math.max(0, _dbf.cur)] || rows[0]).t + sec;
  let i = rows.findIndex(r => r.t >= t); if (i < 0) i = rows.length - 1;
  _dbf.cur = Math.max(0, i); _dbf.frac = 0; _rpApply(); dbfRender();
}
function _rpApply() {
  if (!_rp.on) return;
  const i = _dbf.cur < 0 ? fdr.rows.length - 1 : _dbf.cur, r0 = fdr.rows[i]; if (!r0) return;
  // 다음 줄과 사이를 잇는다(느린 배속에서 매끄럽게) — 기수는 짧은 쪽으로 돈다
  const r1 = fdr.rows[i + 1], f = (r1 && _dbf.frac > 0) ? Math.min(1, _dbf.frac) : 0;
  const L = k => r1 && f ? r0[k] + (r1[k] - r0[k]) * f : r0[k];
  const hdg = r1 && f ? (r0.hdg + ((((r1.hdg - r0.hdg) % 360) + 540) % 360 - 180) * f + 360) % 360 : r0.hdg;
  S.lat = L('lat'); S.lon = L('lon'); S.alt = L('alt'); S.hdg = (typeof toTrue === 'function') ? toTrue(hdg) : hdg;
  S.pit = L('pit'); S.bnk = L('bnk'); S.spd = L('ias'); S.vs = L('vs'); bankTarget = S.bnk;
  _rpEngSet(r0, r1, f);
  try { updateAcOnMap(); } catch (e) { _swallow(e); }
  try { drawPFD(); } catch (e) { _swallow(e); }
  _rpMini();
}
// 엔진 값도 기록대로 — 엔진마다 TQ · NG · NP · TOT(· 연료 흐름) · NR 을 engParams() · tqShown() 이 내놓게 한다(아래 걸이)
//   PFD 엔진 칸 · SYSTEM · FADEC 화면 · 3D 로터 회전 · 엔진 소리가 모두 이 둘을 읽는다. 기록에 없는 값(그냥 GPX 의 NR 등)은 건드리지 않는다
function _rpEngSet(r0, r1, f) {
  const has = _rp.has || {}, V = k => { const a = r0[k], b = r1 && r1[k]; return Number.isFinite(a) ? (f && Number.isFinite(b) ? a + (b - a) * f : a) : null; };
  _rp.tq = has.tq ? V('tq') : null; _rp.nr = has.nr ? V('nr') : null;
  const e = n => ({ tq: V(`tq${n}`) ?? 0, ng: V(`ng${n}`) ?? 0, tgt: Math.round(V(`tgt${n}`) ?? 0), np: V(`np${n}`) ?? (_rp.nr ?? 0), ...(Number.isFinite(V(`ff${n}`)) ? { ff: V(`ff${n}`) } : {}) });
  _rp.eng = has.eng ? { e1: e(1), e2: e(2) } : null;
}
appHook('engParams', v => {
  if (!_rp.on) return v;
  const o = { ...v };
  if (_rp.eng) { o.e1 = _rp.eng.e1; o.e2 = _rp.eng.e2; }
  if (Number.isFinite(_rp.nr)) o.nr = _rp.nr;
  return o;
});
appHook('tqShown', v => (_rp.on && Number.isFinite(_rp.tq) ? _rp.tq : v));
function dbfReplay(on) {
  if (on && fdr.rows.length < 2) { uiToast('다시 볼 기록이 없습니다'); return; }
  if (on && !_rp.on) {
    _rp.snap = { lat: S.lat, lon: S.lon, alt: S.alt, hdg: S.hdg, pit: S.pit, bnk: S.bnk, spd: S.spd, vs: S.vs, running: S.running, trail: S.trail.slice() };
    S.running = false; try { updateFlyBtns(); } catch (e) { _swallow(e); }
    const R = fdr.rows;   // 이 기록에 든 값 — 없는 값(0 으로 채운 칸)은 다시 보기에서 덮지 않는다
    _rp.has = { tq: R.some(r => r.tq > 0), nr: R.some(r => r.nr > 0), eng: R.some(r => Number.isFinite(r.tq1) || Number.isFinite(r.ng1)) };
    _rp.on = true; _dbf.live = false; if (_dbf.cur < 0) _dbf.cur = 0;
    _dbfWin.close(); _dbf.open = false;
    _rp.solo = false;
    try { if (typeof _soloActive !== 'undefined' && !_soloActive) { enterSolo('m3d'); _rp.solo = true; } } catch (e) { _swallow(e); }
    _rpApply(); _dbfPlay(true);
  } else if (!on && _rp.on) {
    _dbfPlay(false); _rp.on = false; _rp.loop = false; _rp.evTxt = ''; _rp.eng = null; _rp.tq = _rp.nr = null;
    const sn = _rp.snap; if (sn) { Object.assign(S, { lat: sn.lat, lon: sn.lon, alt: sn.alt, hdg: sn.hdg, pit: sn.pit, bnk: sn.bnk, spd: sn.spd, vs: sn.vs }); S.trail = sn.trail; bankTarget = sn.bnk; S.lastT = null; }
    try { updateAcOnMap(); drawPFD(); } catch (e) { _swallow(e); }
    const m = document.getElementById('dbf-mini'); if (m) m.style.display = 'none';
    try { if (_rp.solo && _soloActive) exitSolo(); } catch (e) { _swallow(e); }
    _rp.solo = false;
    dbfOpen();
  }
}
function _rpMini() {
  let m = document.getElementById('dbf-mini');
  if (!m) {
    m = document.createElement('div'); m.id = 'dbf-mini';
    m.innerHTML = `<div class="rp-ev" data-rp="ev"></div><b>3D 다시 보기</b><button class="sim-btn" data-rp="evp" title="앞 사건">⏮</button><button class="sim-btn" data-rp="b10" title="10초 뒤로">⏪</button>` +
      `<button class="sim-btn" data-rp="play">❚❚</button><button class="sim-btn" data-rp="f10" title="10초 앞으로">⏩</button><button class="sim-btn" data-rp="evn" title="다음 사건">⏭</button><button class="sim-btn" data-rp="spd">×1</button>` +
      `<div class="rp-bar"><input type="range" min="0" max="0" value="0" data-rp="rng"><div class="rp-marks" data-rp="marks"></div></div><span data-rp="t"></span>` +
      `<button class="sim-btn" data-rp="loop" title="A ~ B 구간 반복(강평 창 채점의 A · B, 없으면 지금 자리에서 A → 다시 누르면 B)">⟲ A~B</button>` +
      `<button class="sim-btn" data-rp="ext" title="외부 시점 — 뒤에서 따라가며 내 헬기를 봅니다(3D 화면의 외부화면 버튼과 같다)">외부화면</button><button class="sim-btn" data-rp="end">✕ 끝내기</button>`;
    document.body.appendChild(m);
    m.addEventListener('click', e => {
      const b = e.target.closest('button[data-rp]'); if (!b) return;
      const k = b.dataset.rp;
      if (k === 'play') _dbfPlay(!_dbf.playT);
      else if (k === 'spd') _dbfSpdNext();
      else if (k === 'ext') { try { if (typeof toggleExtView === 'function') toggleExtView(); else if (typeof simExtView !== 'undefined') simExtView = !simExtView; } catch (er) { _swallow(er); } }
      else if (k === 'end') { dbfReplay(false); return; }
      else if (k === 'b10') _rpSkip(-10);
      else if (k === 'f10') _rpSkip(10);
      else if (k === 'evp') _rpJumpEv(-1);
      else if (k === 'evn') _rpJumpEv(1);
      else if (k === 'loop') {
        const ci = Math.max(0, _dbf.cur);
        if (_rp.loop) _rp.loop = false;
        else if (_grade.a >= 0 && _grade.b > _grade.a) { _rp.loop = true; if (ci < _grade.a || ci > _grade.b) { _dbf.cur = _grade.a; _dbf.frac = 0; _rpApply(); } }
        else if (_grade.a < 0 || _grade.b >= 0) { _grade.a = ci; _grade.b = -1; uiToast('구간 A 를 정했습니다 — B 자리에서 한 번 더 누르십시오'); }
        else if (ci > _grade.a) { _grade.b = ci; _rp.loop = true; _dbf.cur = _grade.a; _dbf.frac = 0; _rpApply(); }
      }
      _rpMini();
    });
    m.querySelector('[data-rp="rng"]').addEventListener('input', e => { _dbf.cur = +e.target.value; _dbf.frac = 0; _rpApply(); });
  }
  if (!_rp.on) { m.style.display = 'none'; return; }
  m.style.display = 'flex';
  const n = fdr.rows.length, ci = Math.max(0, _dbf.cur), r = fdr.rows[ci];
  const rng = m.querySelector('[data-rp="rng"]'); rng.max = String(Math.max(0, n - 1)); rng.value = String(ci);
  m.querySelector('[data-rp="play"]').textContent = _dbf.playT ? '❚❚' : '▶';
  m.querySelector('[data-rp="spd"]').textContent = '×' + _dbfSpd();
  m.querySelector('[data-rp="t"]').textContent = r ? `${_hms(r.t)} · ${r.alt.toFixed(0)}ft · ${r.ias.toFixed(0)}kt · TQ ${Number.isFinite(r.tq1) ? `${r.tq1.toFixed(0)}/${r.tq2.toFixed(0)}` : (+r.tq || 0).toFixed(0)}%` +
    (Number.isFinite(r.tgt1) ? ` · TOT ${Math.round(r.tgt1)}/${Math.round(r.tgt2)}°` : '') : '';
  const lp = m.querySelector('[data-rp="loop"]'); lp.classList.toggle('on', !!_rp.loop);
  lp.textContent = _rp.loop ? `⟲ ${_hms(fdr.rows[_grade.a].t)}~${_hms(fdr.rows[_grade.b].t)}` : (_grade.a >= 0 && _grade.b < 0 ? '⟲ B?' : '⟲ A~B');
  // 사건 눈금(막대 위) · 구간 · 지나간 사건 글
  const mk = m.querySelector('[data-rp="marks"]'), key = n + ':' + fdr.ev.length + ':' + _grade.a + ':' + _grade.b;
  if (mk.dataset.k !== key) {
    mk.dataset.k = key; const pc = i => (100 * i / Math.max(1, n - 1)).toFixed(2) + '%';
    mk.innerHTML = (_grade.a >= 0 && _grade.b > _grade.a ? `<i class="rp-seg" style="left:${pc(_grade.a)};width:calc(${pc(_grade.b)} - ${pc(_grade.a)})"></i>` : '') +
      fdr.ev.filter(e => e.i >= 0 && e.i < n).map(e => `<i class="rp-mk ${e.kind || ''}" style="left:${pc(e.i)}" title="${_hms(e.t)} ${String(e.txt).replace(/"/g, '&quot;')}"></i>`).join('');
  }
  const ev = m.querySelector('[data-rp="ev"]'), show = _rp.evTxt && performance.now() - _rp.evT < 3500;
  ev.textContent = show ? _rp.evTxt : ''; ev.className = 'rp-ev ' + (show ? 'show ' + (_rp.evKind || '') : '');
}
try { appRegister({ toggleDebrief, dbfOpen, dbfClose, fdrSaveCsv, dbfReplay, dbfImport }); } catch (e) { _swallow(e); }
