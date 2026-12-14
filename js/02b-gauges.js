'use strict';
// ══════════════════════════════════════════════════════
// 계기 그리기 키트(단순화 13 · 14 · 18) — 여러 기종이 함께 쓰는 계기 그림을 한 파일에(늘 · 일찍 읽는다)
//   ① 원형 아날로그 계기(Bell 206 · R22 · 팬더 · KA-32 · CN-235 · 디자인 C 의 유리 반사) — 예전에는 25-b206panel.js 안에 있어
//      다른 기종도 Bell 206 파일 셋을 늘 읽었다. 이제 Bell 206 · R22 파일(25 · 27)은 그 기종일 때만 읽는다(00-acload.js).
//      이름(b206RoundGauge · _b206Text …)은 그대로 둔다 — 부르는 곳이 많다. 값 읽기는 gaugeVals(비행 계기) · b206Cdi · b206RmiRel
//   ② 일곱 조각 숫자(팬더 무전기 주황 필라멘트 — seg7Draw · seg7Html · seg7Path) — 예전 60-seg7.js · 팬더 · KA-32 · S-92 의 사본을 하나로
//   ③ 팬더 판 조각(pnlPlate · pnlKnob · pnlConc · pnlTag · pnlText · pnlBigKnob — CN-235 가 쓴다)
//   ④ 글래스 원호 계기 · 막대(glassDial · glassBar — SYSTEM 화면 · S-92 PFD · EICAS)
// 모두 그릴 때만 다른 파일의 값(S · engParams · navRadios …)을 읽는다 — 읽는 동안에는 아무것도 부르지 않는다(D2R · clamp · appOnShow 만).
// ══════════════════════════════════════════════════════

// ══ ① 원형 아날로그 계기 ══
// ── 값 읽기 ──
function _b206Num(f, d) { try { const v = f(); return Number.isFinite(v) ? v : d; } catch (e) { return d; } }
// 비행 계기 값(속도 · 고도 · 승강 · 자세 · 헤딩 · 볼 · 기압) — Bell 206 · R22(b206Vals 가 엔진 값을 더한다) · 팬더 · KA-32 가 함께 읽는다
function gaugeVals() {
  return {
    ias: _b206Num(() => S.spd, 0), alt: _b206Num(() => altInd(), 0), vs: _b206Num(() => S.vs, 0),
    pit: _b206Num(() => S.pit, 0), bnk: _b206Num(() => S.bnk, 0),
    hdg: _b206Num(() => (typeof toMag === 'function' ? toMag(S.hdg) : S.hdg), 0),
    hdgBug: _b206Num(() => (typeof toMag === 'function' ? toMag(selHdg) : selHdg), 0),   // selHdg 는 진방위 — 카드(자북)와 같게
    // 방향지시계(DG)가 보이는 계기 헤딩 — SLAVE(MG)면 자기 헤딩 그대로 · FREE(DG)면 자이로만(어긋난 만큼 · 07-sim.js dgAdjust)
    hdgI: _b206Num(() => (typeof toMag === 'function' ? toMag(hdgInd()) : S.hdg), 0),
    slip: _b206Num(() => ((typeof gpsMode !== 'undefined' && gpsMode) ? 0 : slipBall) / (typeof SLIP_BALL_FS !== 'undefined' ? SLIP_BALL_FS : 8), 0),
    baro: _b206Num(() => (typeof window._qnhHpa === 'number' && Number.isFinite(window._qnhHpa) ? window._qnhHpa : 1013.25) / 33.8639, 29.92),
  };
}
// CDI — PFD HSI 와 같은 셈(03-pfd.js drawHSI): FMS 는 구간 옆 거리 / RNP, NAV 는 VOR 15° 가 끝. dev −1…1(+ 는 바늘 오른쪽)
function b206Cdi() {
  try {
    if (navSrc === 'FMS' && S.awp >= 0 && S.awp < S.wps.length) {
      const xtk = courseXtk(activeCourseLine());
      // 눈금 끝 — GNS 430 의 비행 단계 감도(ENR 5 · TERM 1 · APR 0.3NM · 26-b206radio.js gnsCdiScale)
      const fs = (typeof gnsCdiScale === 'function') ? gnsCdiScale().fs : rnp;
      return { ok: true, dev: clamp(-xtk / fs, -1, 1), crs: activeCrs(), to: true, src: 'GPS', fs };
    }
    if (navSrc !== 'FMS' && navLat !== null && navLon !== null) {
      const brgFrom = bearing(navLat, navLon, S.lat, S.lon);
      const d = normAS(brgFrom - normA(vorObsCrs + 180));
      return { ok: true, dev: clamp(Math.sin(d * D2R) / Math.sin(15 * D2R), -1, 1), crs: activeCrs(), to: Math.abs(d) < 90, src: navSrc };
    }
  } catch (e) { _swallow(e); /* 항법이 없으면 깃발 */ }
  return { ok: false, dev: 0, crs: _b206Num(() => S.crs, 0), to: true, src: '' };
}
// RMI 바늘 — 지금 기수에서 잰 상대 방위(°)
//   가는 초록 바늘 = ADF(하부 콘솔 KR-87 의 USE 주파수 NDB — 26-b206radio.js b206AdfStation)
//   굵은 노랑 두 줄 바늘 = NAV 2(하부 콘솔 NAV 수신기가 잡은 VOR — 01-state.js navRadios.NAV2)
//   잡은 국이 없으면 그 바늘은 3시 방향에 눕는다(실기 RMI 처럼)
function b206RmiRel() {
  const rel = (lat, lon) => normAS(bearing(S.lat, S.lon, lat, lon) - S.hdg);
  const o = { adf: null, nav: null, adfId: '', navId: '' };
  try { const st = typeof b206AdfStation === 'function' ? b206AdfStation() : null; if (st) { o.adf = rel(st.lat, st.lon); o.adfId = st.id; } } catch (e) { _swallow(e); }
  try { const r = navRadios.NAV2; if (r && r.lat != null && r.lon != null && !r.loc) { o.nav = rel(r.lat, r.lon); o.navId = r.id || ''; } } catch (e) { _swallow(e); }
  return o;
}

// ── 그리기 도구 ──
const B206_FONT = 'Arial Narrow, Helvetica Neue, Arial, sans-serif';
const B206_COL = { panel: '#7f8a93', panelEdge: '#5d666e', face: '#0b0b0c', mark: '#f2f2ee', green: '#18c23a', yellow: '#f2c418', red: '#e8231c', needle: '#f6f6f0' };
const _rad = a => (a - 90) * D2R;           // 12시가 0°, 시계 방향
function _pt(cx, cy, r, a) { return [cx + Math.cos(_rad(a)) * r, cy + Math.sin(_rad(a)) * r]; }
function _b206Case(g, cx, cy, R, square) {
  g.save();
  // 판에 박힌 나사 넷
  g.fillStyle = '#3a3f44';
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.arc(cx + dx * R * 0.93, cy + dy * R * 0.93, R * 0.045, 0, 7); g.fill(); }
  if (square) { g.fillStyle = '#111'; g.fillRect(cx - R * 1.05, cy - R * 1.05, R * 2.1, R * 2.1); }
  const gr = g.createRadialGradient(cx, cy - R * 0.2, R * 0.6, cx, cy, R * 1.08);
  gr.addColorStop(0, '#2a2d30'); gr.addColorStop(1, '#050505');
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R * 1.04, 0, 7); g.fill();
  g.fillStyle = B206_COL.face; g.beginPath(); g.arc(cx, cy, R * 0.94, 0, 7); g.fill();
  g.restore();
}
function _b206Arc(g, cx, cy, r, a0, a1, col, w) {
  g.save(); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'butt';
  g.beginPath(); g.arc(cx, cy, r, _rad(Math.min(a0, a1)), _rad(Math.max(a0, a1))); g.stroke(); g.restore();
}
function _b206Radial(g, cx, cy, r0, r1, a, col, w) {
  const [x0, y0] = _pt(cx, cy, r0, a), [x1, y1] = _pt(cx, cy, r1, a);
  g.save(); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore();
}
function _b206Text(g, s, x, y, size, col, bold = true, align = 'center') {
  g.save(); g.fillStyle = col || B206_COL.mark; g.font = `${bold ? 'bold ' : ''}${size}px ${B206_FONT}`;
  g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); g.restore();
}
function _b206Needle(g, cx, cy, len, a, w = 4, col = B206_COL.needle, tail = 0.18) {
  g.save(); g.translate(cx, cy); g.rotate(a * D2R);
  g.fillStyle = col;
  g.beginPath(); g.moveTo(-w / 2, len * tail); g.lineTo(-w / 2, -len * 0.82); g.lineTo(0, -len); g.lineTo(w / 2, -len * 0.82); g.lineTo(w / 2, len * tail); g.closePath(); g.fill();
  g.restore();
}
function _b206Hub(g, cx, cy, r) { g.save(); g.fillStyle = '#222'; g.strokeStyle = '#888'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.stroke(); g.restore(); }
// 눈금 — 값 → 각 셈(map), 큰 눈금 간격(maj) · 작은 눈금(min) · 숫자(lab: 값 → 글자 | null)
function _b206Scale(g, cx, cy, R, map, lo, hi, maj, min, lab, fs) {
  for (let v = lo; v <= hi + 1e-6; v += min) {
    const big = Math.abs(v / maj - Math.round(v / maj)) < 1e-6;
    _b206Radial(g, cx, cy, R * (big ? 0.72 : 0.80), R * 0.90, map(v), B206_COL.mark, big ? 2.4 : 1.2);
    if (big && lab) { const s = lab(v); if (s != null) { const [x, y] = _pt(cx, cy, R * 0.56, map(v)); _b206Text(g, s, x, y, fs || R * 0.2, B206_COL.mark); } }
  }
}
const _lin = (v0, v1, a0, a1) => v => a0 + (clamp(v, Math.min(v0, v1), Math.max(v0, v1)) - v0) / (v1 - v0) * (a1 - a0);

// ── 계기마다(번호는 Bell 206 판의 차례 — 3 속도계 · 6 회전계 · 7 N1 · 10 선회경사계 · 12 CDI 는 Bell 206 전용이라 25-b206panel.js) ──
// 1) 원형 한 바늘(TORQUE · TOT · FUEL 등) — 270° 쓸기
// ── 눈금판은 한 번만 그려 두고 바늘만 매번 그린다(효율 9) ──
//   판(테 · 띠 · 눈금 · 숫자 · 제목)은 값이 바뀌지 않는 한 같으므로 화면 크기(배율) · 그 자리의 픽셀 끝수까지 같은 그림을
//   작은 캔버스에 담아 두고 그대로 찍는다(눈금 글자는 lab() 이 낸 글자까지 열쇠에 넣어 — 바뀌면 다시 그린다).
//   기울거나 돌린 판(회전 · 비틀림)은 그냥 그린다. gFaceStats() — 담은 수 · 맞음/새로 그림
const _GF = new Map(), _gfN = { hit: 0, miss: 0 }, GF_MAX = 120;
let gFaceOff = false;   // 진단 — true 면 늘 새로 그린다
function _gFace(g, cx, cy, R, key, draw) {
  let m = null; try { m = g.getTransform(); } catch (e) { m = null; }
  if (gFaceOff || !m || typeof document === 'undefined' || Math.abs(m.b) > 1e-9 || Math.abs(m.c) > 1e-9 || !(m.a > 0) || Math.abs(m.a - m.d) > 1e-9) { draw(g); return; }
  const s = m.a, dx = s * cx + m.e, dy = s * cy + m.f, ix = Math.floor(dx), iy = Math.floor(dy);
  const fx = Math.round((dx - ix) * 4) / 4, fy = Math.round((dy - iy) * 4) / 4, half = Math.ceil(R * 1.12 * s) + 3;
  const k = `${key}|${R}|${s.toFixed(4)}|${fx},${fy}`;
  let c = _GF.get(k);
  if (c) _gfN.hit++;
  else {
    _gfN.miss++;
    c = document.createElement('canvas'); c.width = c.height = half * 2;
    const h = c.getContext('2d'); h.setTransform(s, 0, 0, s, half + fx - s * cx, half + fy - s * cy);
    draw(h);
    if (_GF.size >= GF_MAX) _GF.delete(_GF.keys().next().value);
    _GF.set(k, c);
  }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, ix - half, iy - half); g.restore();
}
function gFaceStats() { return { n: _GF.size, hit: _gfN.hit, miss: _gfN.miss }; }
// 눈금 글자(lab) — 함수는 열쇠가 될 수 없으니 큰 눈금마다 낸 글자를 모은다
function _gLabKey(lo, hi, maj, min, lab) {
  if (!lab) return '';
  const a = []; for (let v = lo; v <= hi + 1e-6; v += min) { if (Math.abs(v / maj - Math.round(v / maj)) < 1e-6) a.push(lab(v)); }
  return a.join(',');
}
function b206RoundGauge(g, cx, cy, R, o) {
  const map = _lin(o.lo, o.hi, o.a0 != null ? o.a0 : -135, o.a1 != null ? o.a1 : 135);
  const key = 'RG|' + JSON.stringify([o.lo, o.hi, o.a0, o.a1, o.bands, o.redline, o.maj, o.min, o.fs, o.title, o.ty]) + '|' + _gLabKey(o.lo, o.hi, o.maj, o.min, o.lab);
  _gFace(g, cx, cy, R, key, h => {
    _b206Case(h, cx, cy, R);
    for (const b of (o.bands || [])) _b206Arc(h, cx, cy, R * 0.86, map(b[0]), map(b[1]), b[2], R * 0.09);
    for (const v of (o.redline || [])) _b206Radial(h, cx, cy, R * 0.70, R * 0.92, map(v), B206_COL.red, R * 0.06);
    _b206Scale(h, cx, cy, R, map, o.lo, o.hi, o.maj, o.min, o.lab, o.fs);
    (o.title || []).forEach((t, i) => _b206Text(h, t, cx, cy + R * (o.ty != null ? o.ty : 0.36) + i * R * 0.15, R * 0.13, B206_COL.mark));
  });
  if (o.under) { try { o.under(g); } catch (e) { _swallow(e); } }   // 판 위 · 바늘 아래에 그릴 것(팬더 속도계의 선택 속도 창 등)
  _b206Needle(g, cx, cy, R * 0.84, map(o.val), R * 0.07);
  _b206Hub(g, cx, cy, R * 0.08);
}
// 2) 겹 계기(ENG OIL · XMSN OIL · LOAD/FUEL PSI) — 왼쪽 반은 압력, 오른쪽 반은 온도. 두 바늘이 가운데서 갈라진다
function b206DualGauge(g, cx, cy, R, L, Rr, title) {
  const mL = _lin(L.lo, L.hi, 225, 315), mR = _lin(Rr.lo, Rr.hi, 135, 45);
  const sk = s => JSON.stringify([s.lo, s.hi, s.bands, s.redline, s.maj, s.min, s.unit]) + _gLabKey(s.lo, s.hi, s.maj, s.min, s.lab);
  _gFace(g, cx, cy, R, 'DG|' + sk(L) + '|' + sk(Rr) + '|' + JSON.stringify(title || []), h => {
    _b206Case(h, cx, cy, R);
    const side = (s, map) => {
      for (const b of (s.bands || [])) _b206Arc(h, cx, cy, R * 0.86, map(b[0]), map(b[1]), b[2], R * 0.09);
      for (const v of (s.redline || [])) _b206Radial(h, cx, cy, R * 0.70, R * 0.92, map(v), B206_COL.red, R * 0.06);
      _b206Scale(h, cx, cy, R, map, s.lo, s.hi, s.maj, s.min, s.lab, R * 0.16);
    };
    side(L, mL); side(Rr, mR);
    (title || []).forEach((t, i) => _b206Text(h, t, cx, cy - R * 0.30 + i * R * 0.15, R * 0.13, B206_COL.mark));
    _b206Text(h, L.unit || '', cx - R * 0.2, cy + R * 0.62, R * 0.12, B206_COL.mark);
    _b206Text(h, Rr.unit || '', cx + R * 0.2, cy + R * 0.62, R * 0.12, B206_COL.mark);
  });
  _b206Needle(g, cx, cy, R * 0.82, mL(L.val), R * 0.065, B206_COL.needle, 0);
  _b206Needle(g, cx, cy, R * 0.82, mR(Rr.val), R * 0.065, B206_COL.needle, 0);
  _b206Hub(g, cx, cy, R * 0.09);
}
// 4) 자세계 — 하늘(밝은 청록) · 땅(적갈) 공이 피치 · 뱅크로 움직이고, 주황 비행기 표지는 고정
function b206Attitude(g, cx, cy, R, pit, bnk) {
  _b206Case(g, cx, cy, R);
  const r = R * 0.9;
  g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip();
  g.translate(cx, cy); g.rotate(-bnk * D2R);
  const pp = r / 30;                                   // 피치 1° 의 픽셀
  const hy = clamp(pit, -28, 28) * pp;
  g.fillStyle = '#5fc4d8'; g.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 1.6 + hy);
  g.fillStyle = '#b8401f'; g.fillRect(-r * 1.6, hy, r * 3.2, r * 1.6);
  g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(-r * 1.6, hy); g.lineTo(r * 1.6, hy); g.stroke();
  g.lineWidth = 1.2;
  for (const p of [-20, -10, 10, 20]) {
    const y = hy - p * pp, w = r * (Math.abs(p) === 10 ? 0.22 : 0.32);
    g.beginPath(); g.moveTo(-w, y); g.lineTo(w, y); g.stroke();
  }
  g.restore();
  // 뱅크 눈금(고정 · 위쪽) + 뱅크 지표(공과 함께 돈다)
  for (const a of [-60, -30, -20, -10, 0, 10, 20, 30, 60]) _b206Radial(g, cx, cy, r * 0.84, r * (a % 30 === 0 ? 1.0 : 0.95), a, '#fff', a === 0 ? 3 : 1.8);
  g.save(); g.translate(cx, cy); g.rotate(-bnk * D2R);
  g.fillStyle = '#ff8a1c'; g.beginPath(); g.moveTo(0, -r * 0.83); g.lineTo(-r * 0.07, -r * 0.70); g.lineTo(r * 0.07, -r * 0.70); g.closePath(); g.fill();
  g.restore();
  // 비행기 표지(주황) — 날개 · 가운데 점 · 아래 받침
  g.save(); g.strokeStyle = '#ff8a1c'; g.fillStyle = '#ff8a1c'; g.lineWidth = R * 0.06; g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx - r * 0.55, cy); g.lineTo(cx - r * 0.18, cy); g.lineTo(cx - r * 0.08, cy + r * 0.1); g.moveTo(cx + r * 0.55, cy); g.lineTo(cx + r * 0.18, cy); g.lineTo(cx + r * 0.08, cy + r * 0.1); g.stroke();
  g.beginPath(); g.arc(cx, cy, R * 0.05, 0, 7); g.fill();
  g.fillRect(cx - R * 0.03, cy + r * 0.12, R * 0.06, r * 0.65);
  g.restore();
}
// 5) 고도계 — 세 바늘(100 · 1,000 · 10,000ft) + 콜스만 창(inHg)
function b206Altimeter(g, cx, cy, R, alt, baro) {
  _b206Case(g, cx, cy, R);
  const map = v => v * 36;
  for (let v = 0; v < 10; v += 0.2) {
    const big = Math.abs(v - Math.round(v)) < 1e-6;
    _b206Radial(g, cx, cy, R * (big ? 0.72 : 0.82), R * 0.90, map(v), B206_COL.mark, big ? 2.6 : 1.2);
    if (big) { const [x, y] = _pt(cx, cy, R * 0.58, map(v)); _b206Text(g, String(Math.round(v)), x, y, R * 0.22); }
  }
  _b206Text(g, 'ALT', cx - R * 0.02, cy - R * 0.26, R * 0.14);
  // 콜스만 창
  g.save(); g.fillStyle = '#000'; g.strokeStyle = '#666'; g.fillRect(cx - R * 0.2, cy + R * 0.24, R * 0.4, R * 0.18); g.strokeRect(cx - R * 0.2, cy + R * 0.24, R * 0.4, R * 0.18); g.restore();
  _b206Text(g, baro.toFixed(2), cx, cy + R * 0.335, R * 0.13, '#fff');
  const a = Math.max(0, alt);
  // 10,000ft 바늘(가는 바늘 + 끝 삼각)
  g.save(); g.translate(cx, cy); g.rotate(map((a / 10000) % 10) * D2R);
  g.fillStyle = B206_COL.needle; g.fillRect(-1, -R * 0.86, 2, R * 0.86);
  g.beginPath(); g.moveTo(0, -R * 0.9); g.lineTo(-R * 0.07, -R * 0.74); g.lineTo(R * 0.07, -R * 0.74); g.closePath(); g.fill(); g.restore();
  // 1,000ft 바늘(짧고 넓다)
  g.save(); g.translate(cx, cy); g.rotate(map((a / 1000) % 10) * D2R);
  g.fillStyle = B206_COL.needle; g.beginPath(); g.moveTo(-R * 0.07, 0); g.lineTo(-R * 0.06, -R * 0.42); g.lineTo(0, -R * 0.52); g.lineTo(R * 0.06, -R * 0.42); g.lineTo(R * 0.07, 0); g.closePath(); g.fill(); g.restore();
  // 100ft 바늘(길다)
  _b206Needle(g, cx, cy, R * 0.86, map((a / 100) % 10), R * 0.06);
  _b206Hub(g, cx, cy, R * 0.08);
}
// 8) 시계
function b206Clock(g, cx, cy, R) {
  _b206Case(g, cx, cy, R);
  const map = v => v * 30;
  for (let i = 0; i < 60; i++) _b206Radial(g, cx, cy, R * (i % 5 ? 0.82 : 0.72), R * 0.9, i * 6, B206_COL.mark, i % 5 ? 1 : 2.2);
  for (let h = 1; h <= 12; h++) { const [x, y] = _pt(cx, cy, R * 0.58, map(h)); _b206Text(g, String(h), x, y, R * 0.18); }
  const d = new Date(), s = d.getSeconds(), m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
  _b206Needle(g, cx, cy, R * 0.5, map(h), R * 0.08);
  _b206Needle(g, cx, cy, R * 0.8, m * 6, R * 0.06);
  _b206Needle(g, cx, cy, R * 0.86, s * 6, R * 0.02, '#ff5a3a', 0.2);
  _b206Hub(g, cx, cy, R * 0.07);
}
// 크로노(초시계) 상태 하나 — 시계마다 { st: 'reset' | 'run' | 'stop', t0, acc }(팬더 태엽시계 · 흰수리 조종석 시계가 함께 쓴다)
function chronoNew() { return { st: 'reset', t0: 0, acc: 0 }; }
function chronoSec(c) { return (c.acc + (c.st === 'run' ? performance.now() - c.t0 : 0)) / 1000; }
function chronoToggle(c) {                 // 서 있으면 가고 · 가면 선다(멈춘 뒤 다시 가면 이어 센다)
  const now = performance.now();
  if (c.st === 'run') { c.acc += now - c.t0; c.st = 'stop'; } else { c.st = 'run'; c.t0 = now; }
  return c.st;
}
function chronoReset(c) { c.st = 'reset'; c.acc = 0; c.t0 = 0; return c.st; }
// 9) 승강계 — 0 이 9시, 위로 오르면 시계 방향(+2,000 ft/min 까지), 내리면 반대
function b206Vsi(g, cx, cy, R, vs) {
  _b206Case(g, cx, cy, R);
  const map = v => -90 + clamp(v, -2000, 2000) / 2000 * 170;
  for (let v = -2000; v <= 2000; v += 100) {
    const big = v % 500 === 0;
    _b206Radial(g, cx, cy, R * (big ? 0.72 : 0.82), R * 0.9, map(v), B206_COL.mark, big ? 2.2 : 1);
    if (v % 1000 === 0 || v === 500 || v === -500) { const [x, y] = _pt(cx, cy, R * 0.55, map(v)); _b206Text(g, String(Math.abs(v) / 1000 === 0.5 ? '.5' : Math.abs(v) / 1000), x, y, R * 0.19); }
  }
  _b206Text(g, 'UP', cx - R * 0.3, cy - R * 0.14, R * 0.11);
  _b206Text(g, 'DN', cx - R * 0.3, cy + R * 0.16, R * 0.11);
  _b206Text(g, 'CLIMB', cx + R * 0.15, cy - R * 0.2, R * 0.13);
  _b206Text(g, '1000 FT/MIN', cx + R * 0.15, cy + R * 0.22, R * 0.1);
  _b206Needle(g, cx, cy, R * 0.86, map(vs), R * 0.07);
  _b206Hub(g, cx, cy, R * 0.08);
}
// 나침반 카드 — 지금 헤딩이 위(카드가 돈다)
function _b206Card(g, cx, cy, r, hdg, fs) {
  g.save(); g.translate(cx, cy); g.rotate(-hdg * D2R);
  for (let a = 0; a < 360; a += 5) {
    const big = a % 10 === 0;
    _b206Radial(g, 0, 0, r * (big ? 0.84 : 0.9), r, a, '#fff', big ? 2 : 1);
    if (a % 30 === 0) {
      const t = a === 0 ? 'N' : a === 90 ? 'E' : a === 180 ? 'S' : a === 270 ? 'W' : String(a / 10);
      g.save(); g.rotate(a * D2R); _b206Text(g, t, 0, -r * 0.68, fs, a % 90 === 0 ? '#ffd23a' : '#fff'); g.restore();
    }
  }
  g.restore();
}
// 11) 방향지시계(DG) — 카드 · 위 기준선 · 비행기 · HDG 벅(주황)
function b206Dg(g, cx, cy, R, hdg, bug) {
  _b206Case(g, cx, cy, R);
  _b206Card(g, cx, cy, R * 0.88, hdg, R * 0.17);
  g.save(); g.translate(cx, cy); g.rotate((bug - hdg) * D2R);
  g.fillStyle = '#ff8a1c'; g.fillRect(-R * 0.07, -R * 0.92, R * 0.14, R * 0.09); g.restore();
  g.save(); g.fillStyle = '#ff8a1c';
  g.beginPath(); g.moveTo(cx, cy - R * 0.9); g.lineTo(cx - R * 0.06, cy - R * 1.0); g.lineTo(cx + R * 0.06, cy - R * 1.0); g.closePath(); g.fill(); g.restore();
  g.save(); g.strokeStyle = '#fff'; g.lineWidth = R * 0.05; g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx, cy - R * 0.36); g.lineTo(cx, cy + R * 0.32); g.moveTo(cx - R * 0.3, cy - R * 0.02); g.lineTo(cx + R * 0.3, cy - R * 0.02); g.moveTo(cx - R * 0.12, cy + R * 0.28); g.lineTo(cx + R * 0.12, cy + R * 0.28); g.stroke(); g.restore();
}
// 13) RMI — 카드(기수 위) · 가는 초록 바늘 ADF · 굵은 노랑 두 줄 바늘 NAV 2. 잡은 국이 없으면 3시에 눕는다
function b206Rmi(g, cx, cy, R, hdg, rel) {
  _b206Case(g, cx, cy, R);
  _b206Card(g, cx, cy, R * 0.88, hdg, R * 0.16);
  rel = (rel && typeof rel === 'object') ? rel : { adf: rel, nav: null };
  _b206Text(g, 'ADF', cx - R * 0.3, cy + R * 0.42, R * 0.11, '#7dff3a');
  _b206Text(g, 'NAV2', cx + R * 0.3, cy + R * 0.42, R * 0.11, '#ffd23a');
  if (rel.adfId) _b206Text(g, rel.adfId.slice(0, 7), cx - R * 0.3, cy + R * 0.56, R * 0.09, '#7dff3a');
  if (rel.navId) _b206Text(g, rel.navId.slice(0, 5), cx + R * 0.3, cy + R * 0.56, R * 0.09, '#ffd23a');
  // NAV 2 — 굵은 두 줄(아래에)
  g.save(); g.translate(cx, cy); g.rotate((rel.nav != null ? rel.nav : 90) * D2R);
  g.strokeStyle = '#ffd23a'; g.fillStyle = '#ffd23a'; g.lineWidth = R * 0.035;
  for (const dx of [-R * 0.045, R * 0.045]) { g.beginPath(); g.moveTo(dx, R * 0.8); g.lineTo(dx, -R * 0.58); g.stroke(); }
  g.beginPath(); g.moveTo(0, -R * 0.82); g.lineTo(-R * 0.12, -R * 0.56); g.lineTo(R * 0.12, -R * 0.56); g.closePath(); g.fill();
  g.restore();
  // ADF — 가는 한 줄(위에)
  g.save(); g.translate(cx, cy); g.rotate((rel.adf != null ? rel.adf : 90) * D2R);
  g.strokeStyle = '#7dff3a'; g.fillStyle = '#7dff3a'; g.lineWidth = R * 0.045;
  g.beginPath(); g.moveTo(0, R * 0.78); g.lineTo(0, -R * 0.6); g.stroke();
  g.beginPath(); g.moveTo(0, -R * 0.8); g.lineTo(-R * 0.09, -R * 0.58); g.lineTo(R * 0.09, -R * 0.58); g.closePath(); g.fill();
  g.restore();
  _b206Hub(g, cx, cy, R * 0.07);
}
// PFD 창에서 판이 쓸 높이(캔버스 px) — 소프트키 줄(#pfd-sk) · FCP(.ctrl-bar)가 캔버스 위로 실제로 시작하는 자리를 재서 그 위까지만.
// FCP 높이(CTRL_H) 한 값으로만 빼면 기기 · 배율에 따라 판 아래쪽이 FCP 에 가려졌다(태블릿 1920 폭 화면)
function b206RoomH(canvas, H, ctrlH) {
  let room = H - (ctrlH || 0);
  try {
    const cr = canvas.getBoundingClientRect();
    if (cr.height > 0) {
      const k = canvas.height / cr.height;
      let top = cr.bottom;
      canvas.ownerDocument.querySelectorAll('#pfd-sk, .ctrl-bar').forEach(e => {
        const r = e.getBoundingClientRect();
        if (r.height > 0 && r.top > cr.top + 20 && r.top < top && r.left < cr.right - 1 && r.right > cr.left + 1) top = r.top;
      });
      room = Math.min(room, (top - cr.top) * k);
    }
  } catch (e) { _swallow(e); /* 재지 못하면 FCP 높이로 */ }
  return Math.max(40, room);
}
// 오래(10분 넘게) 숨어 있다 돌아오면 눈금판 캐시를 비운다(효율 14 — 그 사이 창 크기 · 배율이 바뀌었을 수 있고, 다시 그리면 곧 채워진다)
appOnShow(ms => { if (ms > 600000) _GF.clear(); });

// ══ ② 일곱 조각 숫자(팬더 무전기 숫자창 · Collins CTL 주황 필라멘트 — 예전 60-seg7.js) ══
//   팬더 하부 콘솔과 같은 조각 꼴(12×20 칸 · 한 자 16) · 주황 #ff7a33 · 꺼진 조각이 엷게 비친다 · 5° 기울임
//   seg7Draw — 캔버스(CN-235 판 · RTU · 페데스탈 · 팬더 계기판 창) · seg7Html — HTML 안(Bell 206 · R22 무전 · 항법 스택 — 숨은 글자도 함께)
//   seg7Path — SVG 조각 길(팬더 하부 콘솔 · KA-32 · S-92 콘솔)
const SEG7_COL = '#ff7a33';
const SEG7 = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg',
  A: 'abcefg', F: 'aefg', L: 'def', b: 'cdefg', t: 'defg', n: 'ceg', o: 'cdeg', P: 'abefg', d: 'bcdeg', E: 'adefg', C: 'adef', H: 'bcefg', U: 'bcdef', r: 'eg',
  S: 'afgcd', c: 'deg', '°': 'abfg', '-': 'g', '_': 'd', ' ': '' };
const SEG7S = { a: [[2, 0], [10, 0]], b: [[11, 1], [11, 9]], c: [[11, 11], [11, 19]], d: [[2, 20], [10, 20]], e: [[1, 11], [1, 19]], f: [[1, 1], [1, 9]], g: [[2, 10], [10, 10]] };
// 글자 하나의 꼴 — 아는 글자가 아니면 대문자로 · 그래도 없으면 빈칸
function _seg7Of(ch) { return SEG7[ch] !== undefined ? SEG7[ch] : SEG7[String(ch).toUpperCase()] !== undefined ? SEG7[String(ch).toUpperCase()] : ''; }
// 글의 너비(칸 단위) — 점 · 쌍점은 좁게
function _seg7Units(s) { let u = 0; for (const ch of s) u += (ch === '.' || ch === ':') ? 7 : 16; return Math.max(12, u - 4); }
// 캔버스 — (x, y, w, h) 상자 안에 검은 유리 창과 숫자. o: { col, align('center'|'right'|'left'), glass(false 면 바탕 · 유리 빛 없이), bg(false 면 바탕 없이 유리 빛만), glare(false 면 유리 빛 없이), pad }
function seg7Draw(g, x, y, w, h, txt, o = {}) {
  const s = String(txt == null ? '' : txt), col = o.col || SEG7_COL;
  g.save();
  if (o.glass !== false && o.bg !== false) {
    g.fillStyle = '#0a0304'; g.fillRect(x, y, w, h);
    const gl = g.createLinearGradient(x, y, x + w, y + h); gl.addColorStop(0, 'rgba(255,255,255,0.09)'); gl.addColorStop(0.4, 'rgba(255,255,255,0.02)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gl; g.fillRect(x, y, w, h);
    g.strokeStyle = '#2a2e32'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }
  // 덮개 유리의 빛 — 숫자 위에 얹는다(팬더 lc-acr: 비스듬한 두 줄기 · 위쪽 번쩍임)
  const glare = () => {
    if (o.glass === false || o.glare === false) return;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const ac = g.createLinearGradient(x, y, x + w, y + h);
    ac.addColorStop(0, 'rgba(233,236,255,0.16)'); ac.addColorStop(0.38, 'rgba(233,236,255,0.03)'); ac.addColorStop(0.6, 'rgba(233,236,255,0.11)'); ac.addColorStop(0.7, 'rgba(233,236,255,0.02)'); ac.addColorStop(1, 'rgba(233,236,255,0.04)');
    g.fillStyle = ac; g.fillRect(x, y, w, h);
    const tp = g.createLinearGradient(0, y, 0, y + h * 0.42); tp.addColorStop(0, 'rgba(255,255,255,0.13)'); tp.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = tp; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h * 0.18); g.quadraticCurveTo(x + w * 0.5, y + h * 0.42, x, y + h * 0.3); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 1, y + 1.5); g.lineTo(x + w - 1, y + 1.5); g.stroke();
    g.restore();
  };
  const pad = o.pad != null ? o.pad : Math.min(h * 0.18, w * 0.06), U = _seg7Units(s);
  const k = clamp((w - pad * 2) / (U + 2), 0.05, (h - pad * 2) / 21);      // 칸 → 화소
  const tw = U * k, sk = Math.tan(5 * D2R);
  let px = o.align === 'right' ? x + w - pad - tw : o.align === 'left' ? x + pad : x + (w - tw) / 2;
  const py = y + (h - 20 * k) / 2;
  g.lineCap = 'round'; g.lineWidth = Math.max(1, 2.3 * k); g.strokeStyle = col; g.fillStyle = col;
  const P = (ax, ay) => [px + ax * k + (20 - ay) * k * sk, py + ay * k];
  for (const ch of s) {
    if (ch === '.' || ch === ':') {
      g.globalAlpha = 1;
      if (ch === '.') { const [dx, dy] = P(1.2, 18.6); g.fillRect(dx, dy, 2.6 * k, 2.6 * k); }
      else [6, 14].forEach(yy => { const [dx, dy] = P(1.2, yy); g.fillRect(dx, dy, 2.4 * k, 2.4 * k); });
      px += 7 * k; continue;
    }
    const on = _seg7Of(ch);
    for (const [key, [[ax, ay], [bx, by]]] of Object.entries(SEG7S)) {
      g.globalAlpha = on.includes(key) ? 1 : 0.07;
      const a = P(ax, ay), b = P(bx, by);
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    }
    px += 16 * k;
  }
  g.restore();
  glare();
}
// SVG — 한 글자의 일곱 조각 길('M x y L x y' 이음) — [꺼진 조각, 켜진 조각]. P(ax, ay) 는 칸 좌표(한 자 12×20)를 그릴 자리 글로(기본 그대로)
//   SVG 로 그리는 숫자창(seg7Html · 팬더 하부 콘솔 _lc7 · KA-32 _kcSeg · S-92 _s9Seg7)이 모두 이것으로 조각을 고른다(단순화 13 — 예전 사본 넷)
function seg7Path(ch, P = (x, y) => `${x} ${y}`) {
  const lit = _seg7Of(ch); let off = '', on = '';
  for (const q in SEG7S) { const [[ax, ay], [bx, by]] = SEG7S[q], d = `M${P(ax, ay)}L${P(bx, by)}`; if (lit.includes(q)) on += d; else off += d; }
  return [off, on];
}
// HTML — 높이 h(px) 의 SVG(바탕 없음 — 창은 부르는 쪽 CSS 가 그린다)
function seg7Html(txt, h = 48, o = {}) {
  const s = String(txt == null ? '' : txt), col = o.col || SEG7_COL, U = _seg7Units(s), k = h / 22;
  let x = 0, body = '';
  for (const ch of s) {
    if (ch === '.') { body += `<rect x="${x + 1.2}" y="18.6" width="2.6" height="2.6" fill="${col}"/>`; x += 7; continue; }
    if (ch === ':') { body += `<rect x="${x + 1.2}" y="6" width="2.4" height="2.4" fill="${col}"/><rect x="${x + 1.2}" y="14" width="2.4" height="2.4" fill="${col}"/>`; x += 7; continue; }
    const [off, on] = seg7Path(ch, (a, b) => `${a + x} ${b}`);
    body += `<path d="${off + on}" stroke-opacity=".07"/>` + (on ? `<path d="${on}"/>` : '');
    x += 16;
  }
  const W = (U + 4) * k;
  return `<span class="seg7"><svg width="${W.toFixed(1)}" height="${h}" viewBox="-2 -1 ${U + 4} 22" aria-hidden="true"><g transform="skewX(-5)" fill="none" stroke="${col}" stroke-width="2.3" stroke-linecap="round" style="filter:drop-shadow(0 0 1.2px ${col})">${body}</g></svg><span class="seg7-txt">${s.replace(/[&<>]/g, '')}</span></span>`;
}
// ══ ③ 팬더 판 조각(캔버스 — 회색 판 · 나사 · 검은 노브 · 흰 테 이름표) ══
// 회색 판 — 위가 밝은 결 · 검은 테 · 네 귀 나사
function pnlPlate(g, x, y, w, h, o = {}) {
  g.save();
  g.fillStyle = '#0b0b0c'; g.fillRect(x - 2, y - 2, w + 4, h + 4);
  const gr = g.createLinearGradient(x, y, x, y + h);
  if (o.dark) { gr.addColorStop(0, '#26262a'); gr.addColorStop(0.5, '#1c1c1f'); gr.addColorStop(1, '#151517'); }
  else { gr.addColorStop(0, '#57555a'); gr.addColorStop(0.5, '#4b4a4e'); gr.addColorStop(1, '#424145'); }
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(255,255,255,0.10)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 1, y + 1.5); g.lineTo(x + w - 1, y + 1.5); g.stroke();
  if (o.screws !== false) { const r = o.sr || clamp(Math.min(w, h) * 0.04, 3, 6), m = r + 4; [[x + m, y + m], [x + w - m, y + m], [x + m, y + h - m], [x + w - m, y + h - m]].forEach(([sx, sy]) => pnlScrew(g, sx, sy, r)); }
  g.restore();
}
function pnlScrew(g, cx, cy, r) {
  g.save();
  const gr = g.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r);
  gr.addColorStop(0, '#c9c5c2'); gr.addColorStop(0.6, '#827e7c'); gr.addColorStop(1, '#484543');
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.strokeStyle = '#2a2827'; g.lineWidth = Math.max(1, r * 0.28); g.beginPath(); g.moveTo(cx - r * 0.65, cy - r * 0.25); g.lineTo(cx + r * 0.65, cy + r * 0.25); g.stroke();
  g.restore();
}
// 검은 노브(흰 금) — ang: 금의 각도(도 · 12시 = 0)
function pnlKnob(g, cx, cy, r, ang = 0, o = {}) {
  g.save();
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.arc(cx + r * 0.08, cy + r * 0.14, r * 1.02, 0, 7); g.fill();
  if (o.ring !== false) { g.fillStyle = '#1a1a1b'; g.beginPath(); g.arc(cx, cy, r * 1.18, 0, 7); g.fill(); g.strokeStyle = '#aaa6a6'; g.lineWidth = Math.max(1, r * 0.08); g.stroke(); }
  const gr = g.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r);
  if (o.grey) { gr.addColorStop(0, '#a7a3a4'); gr.addColorStop(0.6, '#757173'); gr.addColorStop(1, '#4a4749'); }
  else { gr.addColorStop(0, '#58585d'); gr.addColorStop(0.5, '#222225'); gr.addColorStop(1, '#0a0a0b'); }
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.strokeStyle = '#3c3c40'; g.lineWidth = 1; g.stroke();
  const a = ang * D2R;
  g.strokeStyle = '#f4f2f0'; g.lineWidth = Math.max(1.4, r * 0.14); g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx + Math.sin(a) * r * 0.25, cy - Math.cos(a) * r * 0.25); g.lineTo(cx + Math.sin(a) * r * 0.88, cy - Math.cos(a) * r * 0.88); g.stroke();
  g.restore();
}
// 겹노브(바깥 MHz 회색 · 안 kHz 검정)
function pnlConc(g, cx, cy, r) {
  pnlKnob(g, cx, cy, r, 0, { grey: true });
  pnlKnob(g, cx, cy, r * 0.58, 30, { ring: false });
}
// 흰 테 이름표(VHF · NAV) — vert 면 세로 글
function pnlTag(g, x, y, w, h, txt, vert) {
  g.save();
  g.fillStyle = '#0c0c0d'; g.fillRect(x, y, w, h); g.strokeStyle = '#e6e2e2'; g.lineWidth = 1.5; g.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5);
  g.fillStyle = '#f2efed'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const fs = Math.min(vert ? w * 0.72 : h * 0.62, 14); g.font = `bold ${fs}px Arial, sans-serif`;
  g.translate(x + w / 2, y + h / 2); if (vert) g.rotate(-Math.PI / 2); g.fillText(txt, 0, 0.5);
  g.restore();
}
// 판 위 흰 글자
function pnlText(g, txt, x, y, fs, o = {}) {
  g.save(); g.fillStyle = o.col || '#f2efed'; g.font = `bold ${fs}px Arial, sans-serif`; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y); g.restore();
}
// 큰 겹노브(팬더 ADF · CTL — 톱니 바깥 고리 · 흰 테 · 검은 안 노브)
function pnlBigKnob(g, cx, cy, R) {
  g.save();
  g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.arc(cx + R * 0.05, cy + R * 0.1, R * 1.02, 0, 7); g.fill();
  const o = g.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R);
  o.addColorStop(0, '#3a3a3e'); o.addColorStop(0.7, '#1a1a1c'); o.addColorStop(1, '#0a0a0b');
  g.fillStyle = o; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  g.strokeStyle = '#4a4a4f'; g.lineWidth = Math.max(1, R * 0.05);                      // 톱니
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.8, cy + Math.sin(a) * R * 0.8); g.lineTo(cx + Math.cos(a) * R * 0.97, cy + Math.sin(a) * R * 0.97); g.stroke(); }
  g.strokeStyle = '#f2efed'; g.lineWidth = Math.max(1.5, R * 0.07); g.beginPath(); g.arc(cx, cy, R * 0.64, 0, 7); g.stroke();   // 흰 테
  const n = g.createRadialGradient(cx - R * 0.15, cy - R * 0.2, R * 0.05, cx, cy, R * 0.56);
  n.addColorStop(0, '#2c2c30'); n.addColorStop(0.7, '#121214'); n.addColorStop(1, '#060607');
  g.fillStyle = n; g.beginPath(); g.arc(cx, cy, R * 0.56, 0, 7); g.fill();
  const c = g.createRadialGradient(cx - R * 0.08, cy - R * 0.1, R * 0.02, cx, cy, R * 0.3);
  c.addColorStop(0, '#8a8582'); c.addColorStop(0.6, '#55504e'); c.addColorStop(1, '#2a2827');
  g.fillStyle = c; g.beginPath(); g.arc(cx, cy, R * 0.3, 0, 7); g.fill();
  g.restore();
}

// ══ ④ 글래스 원호 계기 · 막대(SYSTEM 화면 · S-92 PFD · EICAS — 단순화 18: 예전에는 SYSTEM 에 두 벌 · S-92 에 세 벌) ══
// 원호 계기 — 각은 캔버스 기준(라디안 · 3시가 0 · 시계 방향) a0 에서 span 만큼 · 값 lo~hi 를 그 호에 놓는다
//   그리는 차례: 테 → 색 띠 → 눈금(· 숫자) → 바늘 → 가운데 원. 돌려주는 것은 값 → 각 셈(부르는 쪽이 글을 더 얹을 때)
//   o: { a0, span, lo = 0, hi = 1,
//        ring: [색, 굵기, 온 원?]                 — 반지름 r 의 테(온 원이 아니면 계기 호만)
//        bands: [[v0, v1, 색]] · bandR(r) · bandW — 색 띠
//        ticks: [값] · tick: [안 반지름, 바깥 반지름, 색, 굵기] · lab(v) · labR · labDy · font · labCol — 눈금 · 숫자
//        needles: [{ v, r0 = 0, r1, w, col, cap, tri: [끝 반지름, 밑 반지름, 벌림(라디안)], after(a, i) }] — 막대 바늘 또는 세모 표지
//        hub: [반지름, 색] }
function glassDial(g, cx, cy, r, o) {
  const lo = o.lo || 0, hi = o.hi != null ? o.hi : 1, A = v => o.a0 + o.span * (clamp(v, lo, hi) - lo) / (hi - lo);
  const P = (a, rr) => [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
  if (o.ring) { g.strokeStyle = o.ring[0]; g.lineWidth = o.ring[1]; g.beginPath(); if (o.ring[2]) g.arc(cx, cy, r, 0, Math.PI * 2); else g.arc(cx, cy, r, o.a0, o.a0 + o.span); g.stroke(); }
  (o.bands || []).forEach(([v0, v1, col]) => { g.strokeStyle = col; g.lineWidth = o.bandW; g.beginPath(); g.arc(cx, cy, o.bandR != null ? o.bandR : r, A(v0), A(v1)); g.stroke(); });
  (o.ticks || []).forEach(v => {
    const a = A(v), [r0, r1, col, w] = o.tick;
    g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...P(a, r0)); g.lineTo(...P(a, r1)); g.stroke();
    if (o.lab) { const [x, y] = P(a, o.labR); g.fillStyle = o.labCol; g.textAlign = 'center'; g.font = o.font; g.fillText(o.lab(v), x, y + (o.labDy || 0)); }
  });
  (o.needles || []).forEach((n, i) => {
    const a = A(n.v);
    if (n.tri) { const [t, b, s] = n.tri; g.fillStyle = n.col; g.beginPath(); g.moveTo(...P(a, t)); g.lineTo(...P(a + s, b)); g.lineTo(...P(a - s, b)); g.closePath(); g.fill(); }
    else { g.strokeStyle = n.col; g.lineWidth = n.w; if (n.cap) g.lineCap = n.cap; g.beginPath(); g.moveTo(...P(a, n.r0 || 0)); g.lineTo(...P(a, n.r1)); g.stroke(); if (n.cap) g.lineCap = 'butt'; }
    if (n.after) n.after(a, i);
  });
  if (o.hub) { g.fillStyle = o.hub[1]; g.beginPath(); g.arc(cx, cy, o.hub[0], 0, Math.PI * 2); g.fill(); }
  return A;
}
// 막대 — (x, y) 왼쪽 위 · w × h 테 안을 아래부터 f(0~1)만큼 채운다 · 가로 줄(lines: [비율, 색])은 테 양옆으로 2px 나온다
//   o: { edge: [색, 굵기], col(채움 색), pad(채움 안쪽 여백), lw(줄 굵기), lines, empty(0 이어도 채움 칸을 그린다 — SYSTEM 막대) }
function glassBar(g, x, y, w, h, f, o) {
  g.strokeStyle = o.edge[0]; g.lineWidth = o.edge[1]; g.strokeRect(x, y, w, h);
  if (f > 0 || o.empty) { g.fillStyle = o.col; g.fillRect(x + o.pad, y + h * (1 - f), w - o.pad * 2, h * f - o.pad); }
  (o.lines || []).forEach(([fr, col]) => { g.strokeStyle = col; g.lineWidth = o.lw; g.beginPath(); g.moveTo(x - 2, y + h * (1 - fr)); g.lineTo(x + w + 2, y + h * (1 - fr)); g.stroke(); });
}
