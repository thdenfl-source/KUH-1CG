'use strict';
// ══════════════════════════════════════════════════════
// 69b-obst.js — ⑪ 병원 헬기장 · ⑫ 바다 · 해안 장애물(풍력 단지 · 바다 다리 주탑 · 항만 크레인)
//   자료: js/data/helipads.js · js/data/obstacles.js(공개 지도에서 본 대략 자리 · 높이 — 확인 필요 · AIP ENR 5.4 를 대신하지 않는다)
//   그림: 2D 지도(작은 표지) · 3D 지도(탑 · 풍력 날개 면 · 다리 주탑 · 크레인을 기둥으로 세운다 · 헬기장은 초록 원)
//         밤 · NVG 에는 꼭대기 빨간 항공장애등(풍력은 함께 깜빡 — 29-env.js 'envLights' 걸이)
//   경고: 전파고도 1500ft 아래 · 장애물에서 옆으로 500m 안 · 꼭대기 + 300ft 보다 낮으면 'OBSTACLE'(같은 장애물은 20초에 한 번 · PFD 주황 글)
//   CDU Nearest → Helipad · Obstacle(09k-cdu-gtc2.js) · 켜고 끄기: 🎬 시나리오 → 🚨 비상절차 줄 · 기능 찾기(처음에는 켬 — 인터넷을 쓰지 않는다)
// ══════════════════════════════════════════════════════
const OBST_KEY = 'obstOn';
const OBST_WARN_M = 500, OBST_WARN_RA = 1500, OBST_WARN_FT = 300, OBST_WARN_EVERY = 20000;
const OBST_KINDS = { wind: { col: '#e8eef4', name: '풍력 발전기' }, bridge: { col: '#c9d3dc', name: '다리 주탑' }, crane: { col: '#ff8a3a', name: '항만 크레인' } };
const obst = { on: lsGet(OBST_KEY, '1') !== '0', pts: null, warnT: {}, near: null, warn: null, layer2d: null };

// 자료 → 낱낱의 장애물 { id, kind, name, lat, lon, h(m) }
function obstList() {
  if (obst.pts) return obst.pts;
  const out = [];
  (typeof OBSTACLES !== 'undefined' ? OBSTACLES : []).forEach((o, i) => {
    const pts = [];
    if (Array.isArray(o.pts)) o.pts.forEach(p => pts.push(p));
    else {
      const R = o.rows || 1, C = o.cols || 1, sp = o.sp || 300, b = (o.brg || 0) * D2R;
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        const x = (c - (C - 1) / 2) * sp, y = (r - (R - 1) / 2) * sp;   // x — 줄 방향 · y — 옆
        pts.push(llOffM(o.lat, o.lon, x * Math.cos(b) - y * Math.sin(b), x * Math.sin(b) + y * Math.cos(b)));
      }
    }
    pts.forEach(([lat, lon], j) => out.push({ id: `${o.kind.toUpperCase().slice(0, 3)}${i + 1}-${j + 1}`, kind: o.kind, name: o.name, lat, lon, h: o.h }));
  });
  return (obst.pts = out);
}
function _obstDistM(lat, lon, o) { const [n, e] = llNEm(lat, lon, o.lat, o.lon); return Math.hypot(n, e); }
// 가까운 장애물(옆 거리 m) — 둘레 r 안을 가까운 차례로
function obstNear(lat = S.lat, lon = S.lon, r = 5000) {
  return obstList().map(o => ({ o, m: _obstDistM(lat, lon, o) })).filter(x => x.m <= r).sort((a, b) => a.m - b.m);
}
appHook('nrObst', L => L.concat(obstList()));   // CDU Nearest → Obstacle
// 경고 판정 — 지금 고도(ft · 해면 위)에서 이 장애물 꼭대기보다 OBST_WARN_FT 이내로 낮게 · 옆 OBST_WARN_M 안
function obstCheck(ra) {
  obst.warn = null;
  if (!obst.on) { obst.near = null; return null; }
  if (!Number.isFinite(ra)) { ra = 9999; try { ra = radarAltFt(); } catch (e) { _swallow(e); } }
  const N = obstNear(S.lat, S.lon, 3000); obst.near = N[0] || null;
  if (ra > OBST_WARN_RA) return null;
  const hit = N.find(x => x.m <= OBST_WARN_M && (S.alt || 0) < x.o.h / FT2M + OBST_WARN_FT);
  if (!hit) return null;
  obst.warn = hit;
  const now = Date.now();
  if (now - (obst.warnT[hit.o.id] || 0) < OBST_WARN_EVERY) return hit;
  obst.warnT[hit.o.id] = now;
  uiToast(`🏗 OBSTACLE — ${OBST_KINDS[hit.o.kind].name} ${hit.o.name} · ${Math.round(hit.m)}m · 꼭대기 ${Math.round(hit.o.h / FT2M)}ft(대략)`, 'warn', 4000);
  try { speak('Obstacle, obstacle'); } catch (e) { _swallow(e); }
  try { fdrNote(`OBSTACLE 주의 — ${hit.o.name} ${Math.round(hit.m)}m`, 'warn'); } catch (e) { _swallow(e); }
  return hit;
}
// PFD 위 알림(14d-simaero.js aeroWarns 가 '있으면' 부른다)
function obstWarns() { return obst.warn ? [['OBSTACLE', '#ffb020']] : []; }

// ── 2D 지도(Leaflet) ──
function _obstDraw2d() {
  if (typeof L === 'undefined' || typeof leafMap === 'undefined' || !leafMap) return;
  if (obst.layer2d) { try { leafMap.removeLayer(obst.layer2d); } catch (e) { _swallow(e); } obst.layer2d = null; }
  if (!obst.on) return;
  const g = [];
  obstList().forEach(o => g.push(L.circleMarker([o.lat, o.lon], { radius: 3, color: '#ff5a5a', weight: 1, fillColor: OBST_KINDS[o.kind].col, fillOpacity: 0.9, interactive: true })
    .bindTooltip(`${OBST_KINDS[o.kind].name} — ${escHtml(o.name)} · ${Math.round(o.h / FT2M)}ft(대략)`)));
  (typeof HELIPADS !== 'undefined' ? HELIPADS : []).forEach(h => g.push(L.circleMarker([h.lat, h.lon], { radius: 6, color: '#fff', weight: 2, fillColor: '#1aa34a', fillOpacity: 0.9 })
    .bindTooltip(`🏥 H ${escHtml(h.name)}${h.trauma ? ' · 권역외상센터' : ''} · ${h.roof ? '옥상' : '지상'}(대략 자리 · 확인 필요)`)));
  obst.layer2d = L.layerGroup(g).addTo(leafMap);
}
// ── 3D 지도(MapLibre) — 땅 위에 세운 기둥(fill-extrusion) ──
function _obstSq(lat, lon, w, d, brg = 0) {   // 가운데 · 너비 w(동서 → 방향 brg) · 두께 d(m) 의 네모 고리
  const b = brg * D2R, ux = Math.sin(b), uy = Math.cos(b), vx = uy, vy = -ux;   // u — 너비 방향 · v — 두께 방향(동 · 북)
  const P = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([s, t]) => {
    const e = ux * w / 2 * s + vx * d / 2 * t, n = uy * w / 2 * s + vy * d / 2 * t, [la, lo] = llOffM(lat, lon, n, e);
    return [lo, la];
  });
  return [P];
}
function obstGeo() {
  const F = [], wdir = ((typeof windDir === 'number' ? windDir : 270) + 90) % 360;   // 풍력 날개 면 — 바람을 마주 본다(바람 방향에 직각)
  const add = (poly, base, top, col, kind) => F.push({ type: 'Feature', properties: { base, top, col, kind }, geometry: { type: 'Polygon', coordinates: poly } });
  obstList().forEach(o => {
    if (o.kind === 'wind') {
      const hub = o.h * 0.58, R = o.h - hub;
      add(_obstSq(o.lat, o.lon, 5, 5), 0, hub, '#eef2f5', 'tower');
      add(_obstSq(o.lat, o.lon, 4, 12, wdir), hub - 2, hub + 3, '#f6f8fa', 'tower');
      add(_obstSq(o.lat, o.lon, R * 2, 1.5, wdir), hub - R, o.h, '#ffffff', 'blade');   // 날개가 도는 면
    } else if (o.kind === 'bridge') {
      add(_obstSq(o.lat, o.lon, 14, 10), 0, o.h, '#c9d3dc', 'tower');
    } else {
      add(_obstSq(o.lat, o.lon, 18, 18), 0, o.h * 0.45, '#e07a2c', 'tower');        // 다리(기둥 틀)
      add(_obstSq(o.lat, o.lon, 6, 6), o.h * 0.45, o.h, '#ff8a3a', 'tower');           // 올린 붐
    }
  });
  (typeof HELIPADS !== 'undefined' ? HELIPADS : []).forEach(h => add(_obstSq(h.lat, h.lon, 22, 22), 0, 2, '#1aa34a', 'pad'));
  return { type: 'FeatureCollection', features: F };
}
function _obstDraw3d(fresh) {
  gl3dMaps().forEach(m => {
    const map = m.map; if (!map || !map.isStyleLoaded || !map.isStyleLoaded()) return;
    try {
      const has = !!map.getSource('obst-src');
      if (!obst.on) { if (has) { ['obst-blade', 'obst-tower'].forEach(id => { if (map.getLayer(id)) map.removeLayer(id); }); map.removeSource('obst-src'); } return; }
      if (!has) {
        map.addSource('obst-src', { type: 'geojson', data: obstGeo() });
        const ex = { 'fill-extrusion-color': ['get', 'col'], 'fill-extrusion-base': ['get', 'base'], 'fill-extrusion-height': ['get', 'top'] };
        map.addLayer({ id: 'obst-tower', type: 'fill-extrusion', source: 'obst-src', filter: ['!=', ['get', 'kind'], 'blade'], paint: Object.assign({ 'fill-extrusion-opacity': 0.95 }, ex) });
        map.addLayer({ id: 'obst-blade', type: 'fill-extrusion', source: 'obst-src', filter: ['==', ['get', 'kind'], 'blade'], paint: Object.assign({ 'fill-extrusion-opacity': 0.35 }, ex) });
      } else if (fresh) map.getSource('obst-src').setData(obstGeo());
    } catch (e) { _swallow(e); }
  });
}
// 밤 — 꼭대기 빨간 항공장애등(풍력 단지는 1초에 한 번 함께 깜빡 · 다리 · 크레인은 늘 켬) · 헬기장 초록 둘레등
appHook('envLights', (P, t) => {
  if (!obst.on || typeof S === 'undefined') return P;
  const out = P, on = (t % 1.5) < 0.75;
  for (const { o } of obstNear(S.lat, S.lon, 25000)) if (o.kind !== 'wind' || on) out.push([o.lat, o.lon, '#ff2a2a', o.kind === 'wind' ? 1.3 : 1.1]);
  (typeof HELIPADS !== 'undefined' ? HELIPADS : []).forEach(h => {
    if (_obstDistM(S.lat, S.lon, h) > 15000) return;
    for (let a = 0; a < 360; a += 45) { const [la, lo] = llOffM(h.lat, h.lon, 11 * Math.cos(a * D2R), 11 * Math.sin(a * D2R)); out.push([la, lo, '#3dff6a', 0.7]); }
  });
  return out;
});
function obstToggle(force) {
  obst.on = force === undefined ? !obst.on : !!force;
  lsSet(OBST_KEY, obst.on ? '1' : '0');
  uiToast(obst.on ? '🏗 장애물 · 🏥 병원 헬기장 — 켬(대략 자리 · 확인 필요)' : '🏗 장애물 · 🏥 병원 헬기장 — 끔', obst.on ? 'ok' : '');
  _obstDraw2d(); _obstDraw3d(true);
  return obst.on;
}
// 1초에 한 번 — 3D 지도가 새로 생기거나 스타일을 다시 읽으면 다시 얹고 · 가까우면 알린다
frameOn('obst', () => { try { _obstDraw3d(); obstCheck(); } catch (e) { _swallow(e); } }, 1);
setTimeout(() => { try { _obstDraw2d(); } catch (e) { _swallow(e); } }, 1500);
try { appRegister({ obstToggle }); } catch (e) { _swallow(e); }
SCN_EMG.push(['🏗 장애물(풍력 · 다리 · 크레인) · 🏥 병원 헬기장', 'obstToggle', () => obst.on ? 'ON' : 'OFF']);
