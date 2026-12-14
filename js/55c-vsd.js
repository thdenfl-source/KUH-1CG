'use strict';
// ══════════════════════════════════════════════════════
// 55c-vsd.js — VSD(Vertical Situation Display · KUH-1CG FLM 7.16.15 그림 89 · 표 14)
//   지도 아래 T-CUT 칸(05-gps.js updateTerrainCut 의 'tcutDraw' 걸이) · 칵핏 MFD 지도 아래 30%(15b-ckpit.js 'ckMap' 걸이)
//   모드: AUTO(비행계획을 따라 날고 있으면 FPL · 코스에서 1 NM 넘게 벗어나면 TRK) · FPL(남은 비행계획을 따라) · TRK(지금 대지 트랙을 따라)
//   그림: 절대 고도 눈금 · 지형 단면(여유 100ft 아래 빨강 · 500ft 아래 호박) · 지점 이름 · VNAV 고도 · 제약 기호(AT 모래시계 · ABOVE ▲ · BELOW ▼) ·
//         VNAV 경로(마젠타 · TOD) · 기체 고도 · FPA
//   켜고 끄기 = T-CUT 단추(#map-wrap.tcut-off 하나가 기준) · 모드는 CDU VNAV 화면 · 조이스틱 'VSD 모드'(55b-fplx.js fpx.vsdMode)
// ══════════════════════════════════════════════════════
// 지금 대지 트랙(참) — 바람을 받은 진행 방향(groundSpdKt 와 같은 셈)
function _vsdTrk() {
  const w = effectiveWindSpd(), v = tasKt(S.spd);
  if (w <= 0 || v < 1) return S.hdg || 0;
  const wt = normA(windDir + 180) * D2R;
  return normA(Math.atan2(v * Math.sin(S.hdg * D2R) + w * Math.sin(wt), v * Math.cos(S.hdg * D2R) + w * Math.cos(wt)) / D2R);
}
function vsdModeNow() {
  const m = fpx.vsdMode, fplOk = navSrc === 'FMS' && S.awp >= 0 && S.awp < S.wps.length;
  if (m === 'FPL') return { fpl: fplOk, lbl: 'FPL' };
  if (m === 'TRK') return { fpl: false, lbl: 'TRK' };
  const f = fplOk && Math.abs(S.xtk || 0) <= 1;
  return { fpl: f, lbl: 'AUTO ' + (f ? 'FPL' : 'TRK') };
}
// 단면 — 기체에서 R NM 까지 N 칸. 지형 받기가 무거워 1초에 한 번만 다시 잰다(칵핏 지도는 더 자주 그린다)
const _vsdC = { t: 0, key: '', p: null };
function vsdProfile(R) {
  const md = vsdModeNow();
  const key = `${md.lbl}|${R}|${S.awp}|${S.wps.length}|${navPtk.on}`;
  const now = performance.now();
  if (_vsdC.p && _vsdC.key === key && now - _vsdC.t < 1000) return _vsdC.p;
  // 경로 꺾은선 — FPL: 기체 → 활성 지점 → 그 뒤 지점들 · TRK: 기체에서 대지 트랙으로 곧게
  const line = [{ lat: S.lat, lon: S.lon, d: 0 }], wps = [];
  if (md.fpl) {
    let q = line[0], d = 0;
    for (let i = S.awp; i < S.wps.length && d < R; i++) {
      const w = S.wps[i]; d += distance(q.lat, q.lon, w.lat, w.lon);
      line.push({ lat: w.lat, lon: w.lon, d }); wps.push({ i, d, wp: w }); q = w;
    }
  }
  const last = line[line.length - 1];
  if (last.d < R) {   // 비행계획이 R 보다 짧거나 TRK — 마지막 방향(없으면 트랙)으로 늘린다
    const prev = line.length > 1 ? line[line.length - 2] : null;
    const b = prev && last.d - prev.d > 0.05 ? bearing(prev.lat, prev.lon, last.lat, last.lon) : _vsdTrk();
    const [la, lo] = destPoint(last.lat, last.lon, b, R - last.d);
    line.push({ lat: la, lon: lo, d: R });
  }
  const N = 60, el = []; let miss = 0, k = 1, maxFt = 0;
  for (let n = 0; n <= N; n++) {
    const s = R * n / N;
    while (k < line.length - 1 && line[k].d < s) k++;
    const a = line[k - 1], b = line[k], f = b.d > a.d ? clamp((s - a.d) / (b.d - a.d), 0, 1) : 0;
    const e = _tcElev(a.lat + (b.lat - a.lat) * f, a.lon + (b.lon - a.lon) * f);
    if (e == null) miss++;
    const ft = e == null ? 0 : Math.max(0, e) * 3.28084; el.push(ft); if (ft > maxFt) maxFt = ft;
  }
  _vsdC.p = { md, R, N, el, miss, maxFt, wps: wps.filter(o => o.d <= R) };
  _vsdC.key = key; _vsdC.t = now;
  return _vsdC.p;
}
// 표 14 고도 제약 기호
function _vsdCon(g, x, y, con) {
  g.beginPath();
  if (con === 'ABOVE') { g.moveTo(x, y - 8); g.lineTo(x - 5, y); g.lineTo(x + 5, y); g.closePath(); }
  else if (con === 'BELOW') { g.moveTo(x, y + 8); g.lineTo(x - 5, y); g.lineTo(x + 5, y); g.closePath(); }
  else { g.moveTo(x - 5, y - 6); g.lineTo(x + 5, y - 6); g.lineTo(x, y); g.closePath(); g.moveTo(x - 5, y + 6); g.lineTo(x + 5, y + 6); g.lineTo(x, y); g.closePath(); }
  g.stroke();
}
function vsdDraw(g, x, y, w, h, opt = {}) {
  if (!(w > 40 && h > 40)) return;
  const R = opt.R || 20, P = vsdProfile(R), acFt = S.alt || 0;
  let vn = null; try { vn = vnavCalc(); } catch (e) { _swallow(e); }
  if (vn && vn.err) vn = null;
  // 고도 눈금 — 0 부터 기체 · 지형 · 지점 고도를 넉넉히 덮는 둥근 천 ft
  let top = Math.max(acFt, P.maxFt, vn ? vn.tgtAlt : 0);
  P.wps.forEach(o => { if (Number.isFinite(o.wp.vnavAlt)) top = Math.max(top, o.wp.vnavAlt); });
  const step = top * 1.15 > 6000 ? 2000 : top * 1.15 > 3000 ? 1000 : 500;
  top = Math.max(2000, Math.ceil(top * 1.15 / step) * step);
  const fs = clamp(h * 0.075, 8, 11), lx = x + Math.max(30, fs * 3.4), px = lx + 8, pw = x + w - 6 - px;
  const py = y + fs * 2.6 + 4, ph = y + h - fs * 1.4 - 2 - py;
  const X = d => px + clamp(d / R, 0, 1) * pw, Y = a => py + ph - clamp(a / top, -0.05, 1.05) * ph;
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = '#05080c'; g.fillRect(x, y, w, h);
  if (opt.frame) { g.strokeStyle = '#00b8d4'; g.lineWidth = 1.5; g.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5); }
  g.font = `bold ${fs}px Arial`; g.textBaseline = 'alphabetic';
  // 눈금
  g.lineWidth = 1;
  for (let a = 0; a <= top; a += step) {
    const yy = Math.round(Y(a)) + 0.5;
    g.strokeStyle = '#1e2a36'; g.beginPath(); g.moveTo(px, yy); g.lineTo(px + pw, yy); g.stroke();
    g.fillStyle = '#6f8494'; g.textAlign = 'right'; g.fillText(String(a), lx, yy + fs * 0.35);
  }
  // 지형 — 칸마다 여유 고도로 색
  for (let n = 0; n < P.N; n++) {
    const e = Math.max(P.el[n], P.el[n + 1]), cl = acFt - e;
    g.fillStyle = cl < 100 && e > 0 ? '#c62828' : cl < 500 && e > 0 ? '#b8901f' : '#5b4a2c';
    const x0 = px + pw * n / P.N, x1 = px + pw * (n + 1) / P.N;
    g.beginPath(); g.moveTo(x0, py + ph); g.lineTo(x0, Y(P.el[n])); g.lineTo(x1, Y(P.el[n + 1])); g.lineTo(x1, py + ph); g.closePath(); g.fill();
  }
  g.strokeStyle = '#8b7350'; g.lineWidth = 1.2; g.beginPath();
  P.el.forEach((e, n) => { const xx = px + pw * n / P.N; if (n) g.lineTo(xx, Y(e)); else g.moveTo(xx, Y(e)); }); g.stroke();
  if (P.miss > P.N / 2) { g.fillStyle = '#889'; g.textAlign = 'center'; g.fillText('지형 자료 받는 중…', px + pw / 2, py + ph - 4); }
  // 지점 — 이름(활성은 마젠타) · VNAV 고도 · 제약 기호. 이름은 겹치지 않게(활성 지점은 늘 보인다)
  let lastX = -1e9;
  P.wps.forEach(o => {
    const xx = X(o.d), act = o.i === S.awp, hasAlt = Number.isFinite(o.wp.vnavAlt) && o.wp.vnavCon !== 'NONE';
    if (xx - lastX >= fs * 4.6 || act) {
      g.strokeStyle = '#3a4a5c'; g.lineWidth = 1; g.setLineDash([2, 3]);
      g.beginPath(); g.moveTo(Math.round(xx) + 0.5, py); g.lineTo(Math.round(xx) + 0.5, py + ph); g.stroke(); g.setLineDash([]);
      g.textAlign = 'center'; g.fillStyle = act ? '#ff40ff' : o.wp.usr ? '#ffb000' : o.wp.sarGen ? '#4ade80' : '#2fe0e0';
      g.fillText(String(o.wp.ident || '').slice(0, 6), xx, y + fs * 1.15);
      if (hasAlt) { g.fillStyle = '#fff'; g.fillText(String(Math.round(o.wp.vnavAlt)), xx, y + fs * 2.3); }
      lastX = xx;
    }
    if (hasAlt) { g.strokeStyle = o.wp.vnavCon === 'ABOVE' || o.wp.vnavCon === 'BELOW' ? '#fff' : '#2fe0e0'; g.lineWidth = 1.4; _vsdCon(g, xx, Y(o.wp.vnavAlt), o.wp.vnavCon || 'AT'); }
  });
  // VNAV 경로 — TOD 까지 지금 고도로 · 그 뒤 FPA 로 타깃까지(제약을 채웠으면 그대로 수평)
  if (vn) {
    const xt = X(vn.d), yt = Y(vn.tgtAlt), ya = Y(acFt);
    g.strokeStyle = '#ff40ff'; g.lineWidth = 2; g.beginPath();
    if (vn.sat) { g.moveTo(px, ya); g.lineTo(xt, ya); }
    else if (vn.todDist > 0) {
      const xd = X(vn.todDist); g.moveTo(px, ya); g.lineTo(xd, ya); g.lineTo(xt, yt);
      g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(xd, ya, 3.5, 0, Math.PI * 2); g.fill();
      g.textAlign = 'center'; g.fillText('TOD', xd, ya - 6); g.beginPath();
    } else { g.moveTo(px, Y(vn.reqAlt)); g.lineTo(xt, yt); }
    g.stroke();
  }
  // 기체 — 왼쪽 축에 고도로
  const ya = Y(acFt);
  g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(px + 4, ya); g.lineTo(px - 9, ya - 5); g.lineTo(px - 9, ya + 5); g.closePath(); g.fill(); g.stroke();
  // 모드 · FPA · 거리
  g.textAlign = 'left'; g.fillStyle = '#2fe0e0'; g.fillText(P.md.lbl, x + 4, y + fs * 1.15);
  g.fillStyle = '#ff40ff'; g.fillText(`FPA ${vnavAngle >= 0 ? '+' : ''}${vnavAngle.toFixed(1)}°${vnavActive ? '' : ' (VNAV OFF)'}`, x + 4, y + fs * 2.3);
  g.fillStyle = '#6f8494'; g.fillText('0', px, y + h - 3);
  g.textAlign = 'center'; g.fillText(String(R / 2), px + pw / 2, y + h - 3);
  g.textAlign = 'right'; g.fillText(`${R}NM`, px + pw, y + h - 3);
  g.restore();
}
// 지도 아래 T-CUT 칸
appHook('tcutDraw', (done, g, W, H) => {
  vsdDraw(g, 0, 0, W, H, { R: 20 });
  const t = document.getElementById('tcut-title'); if (t && t.textContent) t.textContent = '';   // 모드는 그림 안 왼쪽 위에
  return true;
});
// 칵핏 MFD 지도 아래 30% — T-CUT(VSD)을 켰을 때 · 창이 낮으면 넣지 않는다
appHook('ckMap', (g, c) => {
  if (!vsdOn() || c.h < 160) return;
  const ih = Math.round(c.h * 0.3);
  vsdDraw(g, c.x + 2, c.y + c.h - ih - 2, c.w - 4, ih, { R: clamp(Math.round((c.cy - c.y) / c.pxNm / 5) * 5 || 5, 5, 40), frame: true });
});
