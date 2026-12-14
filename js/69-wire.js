'use strict';
// ══════════════════════════════════════════════════════
// 69-wire.js — 송전선 · 케이블 장애물(2D 지도 · 3D 지도 · 낮게 다가가면 WIRE 경고)
//   자료: OpenStreetMap 공개 자료(© OpenStreetMap contributors · ODbL)를 Overpass API 로 지금 자리 둘레만 받는다
//     power=line(송전선) · power=minor_line(배전선) · aerialway(케이블카 · 삭도) · bridge:structure=suspension|cable-stayed(현수 · 사장교)
//   좌표를 만들어 넣지 않는다 — 받은 것만 그린다(빠진 선이 있을 수 있다 · 높이는 대부분 없다). 항공 장애물 자료(AIP ENR 5.4)를 대신하지 않는다
//   켜기: 🎬 시나리오 → 🚨 비상절차(교관) → ⚡ 송전선 · 케이블 · 기능 찾기(켠 상태는 이 기기에 남는다 · 처음에는 꺼짐 — 인터넷을 쓴다)
//   경고: 전파고도 500ft 아래에서 선까지 150m 안이면 'WIRE' 주의(같은 선은 20초에 한 번)
// ══════════════════════════════════════════════════════
const WIRE_KEY = 'wireOn';
const WIRE_URL = 'https://overpass-api.de/api/interpreter';
const WIRE_CELL = 0.2;               // 받는 칸(°) — 지금 자리가 든 칸과 둘레 여덟 칸
const WIRE_WARN_M = 150, WIRE_WARN_RA = 500, WIRE_WARN_EVERY = 20000;
const WIRE_KINDS = {                 // 종류 → 색 · 이름
  power: { col: '#ff9a1f', name: '송전선' }, minor: { col: '#ffd24a', name: '배전선' },
  aerial: { col: '#ff4fd8', name: '케이블카 · 삭도' }, bridge: { col: '#4fd8ff', name: '현수 · 사장교' },
};
const wire = { on: false, cells: new Map(), lines: [], busy: false, err: '', layer2d: null, warnT: {}, near: null, n: 0 };
wire.on = lsGet(WIRE_KEY, null) === '1';

function _wireKind(tags) {
  tags = tags || {};
  if (tags.power === 'line') return 'power';
  if (tags.power === 'minor_line') return 'minor';
  if (tags.aerialway) return 'aerial';
  if (/suspension|cable-stayed/.test(tags['bridge:structure'] || '')) return 'bridge';
  return null;
}
// Overpass 응답(out geom) → [{ id, kind, name, pts:[[lat, lon]…] }]
function wireParse(j) {
  const out = [];
  ((j && j.elements) || []).forEach(el => {
    if (el.type !== 'way' || !Array.isArray(el.geometry) || el.geometry.length < 2) return;
    const kind = _wireKind(el.tags); if (!kind) return;
    out.push({ id: el.id, kind, name: (el.tags && (el.tags.name || el.tags.ref)) || '', h: parseFloat(el.tags && el.tags.height) || null,
      pts: el.geometry.map(g => [+g.lat, +g.lon]).filter(p => Number.isFinite(p[0]) && Number.isFinite(p[1])) });
  });
  return out;
}
function _wireCellKey(lat, lon) { return `${Math.floor(lat / WIRE_CELL)}:${Math.floor(lon / WIRE_CELL)}`; }
async function _wireFetchCell(key) {
  const [a, b] = key.split(':').map(Number), s = a * WIRE_CELL, w = b * WIRE_CELL, n = s + WIRE_CELL, e = w + WIRE_CELL;
  const bb = `${s.toFixed(3)},${w.toFixed(3)},${n.toFixed(3)},${e.toFixed(3)}`;
  const q = `[out:json][timeout:25];(way["power"~"^(line|minor_line)$"](${bb});way["aerialway"](${bb});way["bridge:structure"~"suspension|cable-stayed"](${bb}););out geom;`;
  const r = await fetch(WIRE_URL, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
  if (!r.ok) throw new Error('Overpass ' + r.status);
  return wireParse(await r.json());
}
// 지금 자리 둘레 칸을 받는다(받은 칸은 다시 받지 않는다)
async function wireLoad(lat = S.lat, lon = S.lon) {
  if (wire.busy) return wire.lines.length;
  const keys = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) keys.push(_wireCellKey(lat + i * WIRE_CELL, lon + j * WIRE_CELL));
  const need = keys.filter(k => !wire.cells.has(k));
  if (!need.length) return wire.lines.length;
  wire.busy = true; wire.err = '';
  try {
    for (const k of need) {
      try { wire.cells.set(k, await _wireFetchCell(k)); }
      catch (e) { wire.err = String(e.message || e); break; }
    }
    const seen = new Set(); wire.lines = [];
    for (const L of wire.cells.values()) for (const w of L) if (!seen.has(w.id)) { seen.add(w.id); wire.lines.push(w); }
    wire.n++;
    _wireDraw2d(); _wireDraw3d(true);
  } finally { wire.busy = false; }
  return wire.lines.length;
}
// ── 2D 지도(Leaflet) ──
function _wireDraw2d() {
  if (typeof L === 'undefined' || typeof leafMap === 'undefined' || !leafMap) return;
  if (wire.layer2d) { try { leafMap.removeLayer(wire.layer2d); } catch (e) { _swallow(e); } wire.layer2d = null; }
  if (!wire.on || !wire.lines.length) return;
  wire.layer2d = L.layerGroup(wire.lines.map(w => L.polyline(w.pts, { color: WIRE_KINDS[w.kind].col, weight: w.kind === 'power' ? 3 : 2, opacity: 0.9, dashArray: w.kind === 'minor' ? '4 4' : null, interactive: false })));
  wire.layer2d.addTo(leafMap);
}
// ── 3D 지도(MapLibre) — 본 화면과 다른 3D 지도에도 같은 선 ──
function _wireGeo() {
  return { type: 'FeatureCollection', features: wire.lines.map(w => ({ type: 'Feature', properties: { col: WIRE_KINDS[w.kind].col },
    geometry: { type: 'LineString', coordinates: w.pts.map(p => [p[1], p[0]]) } })) };
}
function _wireDraw3d(fresh) {
  const maps = gl3dMaps();
  maps.forEach(m => {
    const map = m.map; if (!map || !map.isStyleLoaded || !map.isStyleLoaded()) return;
    try {
      const has = !!map.getSource('wire-src');
      if (!wire.on || !wire.lines.length) { if (has) { if (map.getLayer('wire-line')) map.removeLayer('wire-line'); map.removeSource('wire-src'); } return; }
      if (!has) {
        map.addSource('wire-src', { type: 'geojson', data: _wireGeo() });
        map.addLayer({ id: 'wire-line', type: 'line', source: 'wire-src', layout: { 'line-cap': 'round' }, paint: { 'line-color': ['get', 'col'], 'line-width': 2.5, 'line-opacity': 0.95 } });
      } else if (fresh) map.getSource('wire-src').setData(_wireGeo());
    } catch (e) { _swallow(e); }
  });
}
// ── 가까움 · 경고 ──
function _wireSegM(lat, lon, a, b) {   // 점에서 선분까지(m) — 좁은 곳이라 평면으로
  const k = Math.cos(lat * D2R), M = M_PER_DEG;
  const ax = (a[1] - lon) * k * M, ay = (a[0] - lat) * M, bx = (b[1] - lon) * k * M, by = (b[0] - lat) * M;
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy, t = L2 ? clamp(-(ax * dx + ay * dy) / L2, 0, 1) : 0;
  return Math.hypot(ax + t * dx, ay + t * dy);
}
function wireNearest(lat = S.lat, lon = S.lon) {
  let best = null;
  for (const w of wire.lines) for (let i = 1; i < w.pts.length; i++) {
    const d = _wireSegM(lat, lon, w.pts[i - 1], w.pts[i]);
    if (!best || d < best.m) best = { m: d, id: w.id, kind: w.kind, name: w.name };
  }
  return best;
}
function wireCheck(ra) {
  if (!wire.on || !wire.lines.length) { wire.near = null; return null; }
  if (!Number.isFinite(ra)) { ra = 9999; try { ra = radarAltFt(); } catch (e) { _swallow(e); } }
  const n = wireNearest(); wire.near = n;
  if (!n || n.m > WIRE_WARN_M || ra > WIRE_WARN_RA) return null;
  const now = Date.now();
  if (now - (wire.warnT[n.id] || 0) < WIRE_WARN_EVERY) return n;
  wire.warnT[n.id] = now;
  uiToast(`⚡ WIRE — ${WIRE_KINDS[n.kind].name}${n.name ? ' ' + n.name : ''} ${Math.round(n.m)}m · 전파고도 ${Math.round(ra)}ft`, 'warn', 4000);
  try { speak('Wire'); } catch (e) { _swallow(e); }
  try { fdrNote(`WIRE 주의 — ${WIRE_KINDS[n.kind].name} ${Math.round(n.m)}m`, 'warn'); } catch (e) { _swallow(e); }
  return n;
}
function toggleWires(force) {
  wire.on = force === undefined ? !wire.on : !!force;
  lsSet(WIRE_KEY, wire.on ? '1' : '0');
  uiToast(wire.on ? '⚡ 송전선 · 케이블 — 켬(OpenStreetMap 자료 · 빠진 선이 있을 수 있습니다)' : '⚡ 송전선 · 케이블 — 끔', wire.on ? 'ok' : '');
  if (wire.on) wireLoad().catch(e => _swallow(e)); else { _wireDraw2d(); _wireDraw3d(); }
  return wire.on;
}
// 1초마다 — 3D 지도가 새로 생기거나 스타일을 다시 읽으면 다시 얹고 · 자리를 옮기면 둘레를 더 받고 · 가까우면 알린다
setInterval(() => {
  if (!wire.on) return;
  try { _wireDraw3d(); wireCheck(); } catch (e) { _swallow(e); }
  try { if (!wire.busy && !wire.err && navigator.onLine !== false) { const k = _wireCellKey(S.lat, S.lon); if (!wire.cells.has(k)) wireLoad().catch(e => _swallow(e)); } } catch (e) { _swallow(e); }
}, 1000);
if (wire.on) setTimeout(() => { try { wireLoad().catch(e => _swallow(e)); } catch (e) { _swallow(e); } }, 3000);
try { appRegister({ toggleWires }); } catch (e) { _swallow(e); }
// 🎬 시나리오 창 🚨 비상절차(교관) 줄 — 조종석 🧰 도구 메뉴에서 옮겼다 · 찾기는 그 창을 열고 누른다
SCN_EMG.push(['⚡ 송전선 · 케이블', 'toggleWires', () => wire.on ? 'ON' : 'OFF']);
try { if (typeof FIND_ITEMS !== 'undefined') FIND_ITEMS.push(['⚡ 송전선 · 케이블 장애물(🎬 시나리오 · 🚨 비상절차)', 'scnEmgOpen', '송전선 전선 케이블 와이어 wire 장애물 철탑 케이블카 삭도 현수교 사장교 비상절차 교관', ['toggleWires']]); } catch (e) { _swallow(e); }
try { if (typeof OFFN_NEED_NET !== 'undefined') OFFN_NEED_NET.push(['⚡ 송전선 · 케이블', '받아 둔 곳만 보입니다']); } catch (e) { _swallow(e); }
