// ═══ 29b-storm.js — 뇌우(번개) · 해상 상태 파도 그림 ═══
// ① 뇌우(🌙 환경 → 뇌우: 고립 셀 · 산재 셀) — 지금 자리 둘레 8~40NM 에 셀을 띄우고 바람을 따라 흘려 보낸다.
//    · 기상 레이더(WX · 37-mission.js _rdrWxCells)에 빨강 · 자홍 핵(TURB 모드)으로 잡힌다 · 낙뢰 자리가 노란 ×로 3초 남는다
//    · 번개 — 셀마다 몇 초에 한 번 · 15NM 안이면 화면이 번쩍(가까울수록 세게) · 10NM 안이면 천둥(거리 × 5.4초 늦게 · 소리를 켰을 때)
//    · 셀 안(반지름 안)에 들면 심한 난기류(14-simmode.js simTurbStep 이 tsTurbKt 를 돌풍처럼 쓴다) · 한 번 알린다
// ② 해상 상태 파도(🌙 환경 → 바다 상태 2~6) — 3D 지도 바다 위에 흰 물결(whitecap)을 바람에 직각인 줄로 그린다.
//    세계에 붙은 격자(60m)라 기체가 움직여도 물결은 제자리 · 해상 상태가 높을수록 많고 길다 · 나타났다 사라진다(4~7초)
//    (착수 한계 — 해상 상태가 TUNE.ditch.seaMax 를 넘으면 플로트가 펴져도 전복: 14-simmode.js simDitchCheck)

const TS_N = [0, 2, 5];                     // 세기마다 셀 수
const TS_FLASH_NM = 15, TS_THUNDER_NM = 10, TS_SOUND_S_PER_NM = 5.4;   // 소리는 1NM 에 약 5.4초
const tsSt = { cells: [], strikes: [], t: 0, inCell: null, warned: false, flashT: 0 };
function _tsRnd(i) { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }
function tsReset() {
  tsSt.cells = []; tsSt.strikes = []; tsSt.inCell = null; tsSt.warned = false;
  const n = TS_N[(typeof env !== 'undefined' && env.ts) || 0] || 0;
  if (!n || typeof S === 'undefined') return;
  const seed = Math.floor(Date.now() / 1000);
  for (let i = 0; i < n; i++) {
    const brg = (_tsRnd(seed + i * 7) * 360 + i * 137) % 360, nm = 8 + _tsRnd(seed + i * 11) * 32;
    const [lat, lon] = destPoint(S.lat, S.lon, brg, nm);
    tsSt.cells.push({ lat, lon, r: 2 + _tsRnd(seed + i * 13) * 3, k: 0.85 + _tsRnd(seed + i * 17) * 0.15, next: 2 + _tsRnd(seed + i * 19) * 8 });
  }
}
// 기상 레이더가 보는 셀 — { lat, lon, r(NM), k(0~1) }
function tsCellsWx() { return tsSt.cells; }
// 최근 낙뢰 자리(ms 안)
function tsStrikesRecent(ms) { const now = performance.now(); return tsSt.strikes.filter(k => now - k.t < ms); }
// 셀 안 난기류(kt — 돌풍 몫처럼) · 셀 밖 0
function tsTurbKt() {
  if (!tsSt.inCell) return 0;
  const c = tsSt.inCell, d = distance(S.lat, S.lon, c.lat, c.lon);
  return 25 * Math.max(0.3, 1 - d / c.r);
}
function tsNote() {
  const n = tsSt.cells.length;
  if (!n) return '뇌우 없음';
  let near = null, nd = 1e9;
  tsSt.cells.forEach(c => { const d = distance(S.lat, S.lon, c.lat, c.lon); if (d < nd) { nd = d; near = c; } });
  const b = Math.round(bearing(S.lat, S.lon, near.lat, near.lon)) % 360;
  return `셀 ${n}개 — 가장 가까운 셀 ${String(b).padStart(3, '0')}° ${nd.toFixed(0)}NM(반지름 ${near.r.toFixed(1)}NM) · 기상 레이더(WX)로 보고 20NM 띄워 돌아가십시오`;
}
// 번쩍 — 3D · 조종석 위에 흰 막(누름은 지나간다)
function _tsFlash(k) {
  try {
    let f = document.getElementById('ts-flash');
    if (!f) { f = document.createElement('div'); f.id = 'ts-flash'; f.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9000;background:#eef2ff;opacity:0;transition:opacity .35s ease-out'; document.body.appendChild(f); }
    f.style.transition = 'none'; f.style.opacity = String(Math.min(0.75, k).toFixed(2));
    requestAnimationFrame(() => { f.style.transition = 'opacity .35s ease-out'; f.style.opacity = '0'; });
    tsSt.flashT = performance.now();
  } catch (e) { _swallow(e); }
}
// 천둥 — 낮게 걸러 낸 잡음(소리를 켰을 때만 · 16-sound.js 의 소리 장치)
function _tsThunder(k) {
  try {
    if (typeof _snd === 'undefined' || !_snd || !_snd.ctx || typeof sndOn === 'undefined' || !sndOn) return;
    const ctx = _snd.ctx, len = Math.floor(ctx.sampleRate * 2.5), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let v = 0; for (let i = 0; i < len; i++) { v = v * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = v * 6 * Math.exp(-i / (ctx.sampleRate * 0.8)) * (i < ctx.sampleRate * 0.05 ? i / (ctx.sampleRate * 0.05) : 1); }
    const src = ctx.createBufferSource(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 180; g.gain.value = Math.min(1, k) * 0.9 * (typeof sndVolGain === 'function' ? sndVolGain() : 1);
    src.buffer = buf; src.connect(lp); lp.connect(g); g.connect(ctx.destination); src.start();
  } catch (e) { _swallow(e); }
}
function tsStrike(c) {
  const [la, lo] = destPoint(c.lat, c.lon, Math.random() * 360, Math.random() * c.r * 0.8);
  tsSt.strikes.push({ lat: la, lon: lo, t: performance.now() }); if (tsSt.strikes.length > 30) tsSt.strikes.shift();
  const d = distance(S.lat, S.lon, la, lo);
  if (d < TS_FLASH_NM) _tsFlash(0.25 + 0.5 * (1 - d / TS_FLASH_NM));
  if (d < TS_THUNDER_NM) setTimeout(() => _tsThunder(1 - d / TS_THUNDER_NM), Math.round(d * TS_SOUND_S_PER_NM * 1000));
  return d;
}
function tsStep(dt) {
  if (!((typeof env !== 'undefined' && env.ts) > 0)) { if (tsSt.cells.length) tsReset(); return; }
  if (!tsSt.cells.length) tsReset();
  tsSt.t += dt;
  // 바람을 따라 흐른다(바람이 불어 가는 쪽)
  const wk = (typeof windSpd !== 'undefined' ? windSpd : 0) * dt / 3600, wto = normA((typeof windDir !== 'undefined' ? windDir : 0) + 180);
  let inC = null, inF = 1;   // 셀이 겹치면 가장 깊이 들어간 셀(가운데에 가까운 몫 d/r 이 가장 작은 것) — 난기류가 가장 세다
  tsSt.cells.forEach(c => {
    if (wk > 0) { const p = destPoint(c.lat, c.lon, wto, wk); c.lat = p[0]; c.lon = p[1]; }
    c.next -= dt; if (c.next <= 0) { c.next = 3 + Math.random() * 9; tsStrike(c); }
    const f = distance(S.lat, S.lon, c.lat, c.lon) / c.r; if (f < inF) { inF = f; inC = c; }
  });
  tsSt.inCell = inC;
  if (inC && !tsSt.warned) {
    tsSt.warned = true;
    uiToast('뇌우 셀 안 — 심한 난기류 · 번개: 속도를 줄이고(난기류 통과 속도) 자세를 지키며 가장 짧게 빠져나가십시오', 'err', 5000);
    try { fdrNote('뇌우 셀 진입', 'err'); } catch (e) { _swallow(e); }
  }
  if (!inC) tsSt.warned = false;
}
setInterval(() => { try { tsStep(0.25); } catch (e) { _swallow(e); } }, 250);

// ── ② 해상 상태 파도 — 3D 지도에 흰 물결 ──
const WAVE_CELL_M = 60;
const WAVE_FRAC = [0, 0, 0.015, 0.05, 0.11, 0.2, 0.32];      // 흰 물결이 서는 칸의 몫
const WAVE_LEN_M = [0, 0, 8, 14, 22, 32, 45];                 // 물결 길이(m · 바람에 직각)
let _waveReady = false, _waveT = 0;
function _waveHash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
// 그 시각 · 그 자리의 흰 물결(GeoJSON) — 바다(_mWater)에만 · 고도가 높으면 넓게(최대 2.5km) · 1,500m 위에서는 없다
function waveGeo(now) {
  const feats = [], sea = (typeof env !== 'undefined' && env.sea) || 0, frac = WAVE_FRAC[sea] || 0;
  const altM = Math.max(0, (Number(S.alt) || 0) * FT2M);
  if (!frac || altM > 1500) return { type: 'FeatureCollection', features: feats };
  const R = Math.min(2500, 700 + altM * 1.5), mLat = M_PER_DEG, mLon = mPerDegLon(S.lat);
  const cx = Math.floor(S.lon * mLon / WAVE_CELL_M), cy = Math.floor(S.lat * mLat / WAVE_CELL_M), n = Math.ceil(R / WAVE_CELL_M);
  const wd = ((typeof windDir !== 'undefined' ? windDir : 0) + 90) * D2R;   // 물결 마루 — 바람에 직각
  const ux = Math.sin(wd), uy = Math.cos(wd), L = WAVE_LEN_M[sea], W = 2 + sea * 0.8, t = now / 1000;
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
    if (i * i + j * j > n * n) continue;
    const gx = cx + i, gy = cy + j, h = _waveHash(gx, gy);
    if (h > frac) continue;
    const per = 4 + _waveHash(gy, gx) * 3, ph = (t / per + h * 37) % 1;   // 4~7초마다 섰다 스러진다
    if (ph > 0.45) continue;
    const op = Math.sin(Math.PI * ph / 0.45) * (0.45 + sea * 0.07);
    const x0 = (gx + 0.5) * WAVE_CELL_M, y0 = (gy + 0.5) * WAVE_CELL_M;
    const lat = y0 / mLat, lon = x0 / mLon;
    if (typeof _mWater === 'function' && !_mWater(lat, lon)) continue;
    const pt = (a, b) => [(x0 + ux * a + uy * b) / mLon, (y0 + uy * a - ux * b) / mLat];
    feats.push({ type: 'Feature', properties: { o: +op.toFixed(2) }, geometry: { type: 'Polygon', coordinates: [[pt(-L / 2, 0), pt(-L / 4, W / 2), pt(L / 4, W / 2), pt(L / 2, 0), pt(L / 4, -W / 2), pt(-L / 4, -W / 2), pt(-L / 2, 0)]] } });
  }
  return { type: 'FeatureCollection', features: feats };
}
function waveEnsure() {
  try {
    if (_waveReady || typeof _ml3d === 'undefined' || !_ml3d || !_ml3d.isStyleLoaded || !_ml3d.isStyleLoaded()) return;
    _ml3d.addSource('sea-waves', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    const below = ['ship-trail-3d', 'ship-3d'].find(id => _ml3d.getLayer && _ml3d.getLayer(id));   // 함정 아래에 깐다
    _ml3d.addLayer({ id: 'sea-waves', type: 'fill', source: 'sea-waves', paint: { 'fill-color': '#f4f8fb', 'fill-opacity': ['get', 'o'], 'fill-antialias': true } }, below);
    _waveReady = true;
  } catch (e) { _swallow(e); }
}
let _waveLastN = -1;
function waveStep() {
  const sea = (typeof env !== 'undefined' && env.sea) || 0;
  if (!_waveReady) { if (sea >= 2) waveEnsure(); if (!_waveReady) return; }
  try {
    const src = _ml3d.getSource('sea-waves'); if (!src) { _waveReady = false; return; }
    const g = sea >= 2 ? waveGeo(performance.now()) : { type: 'FeatureCollection', features: [] };
    if (!g.features.length && _waveLastN === 0) return;      // 비어 있으면 한 번만 비운다
    src.setData(g); _waveLastN = g.features.length;
  } catch (e) { _swallow(e); }
}
setInterval(() => { try { if (!document.hidden) waveStep(); } catch (e) { _swallow(e); } }, 400);
try { appRegister({ tsReset }); } catch (e) { _swallow(e); }
