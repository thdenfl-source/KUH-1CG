'use strict';
// ══════════════════════════════════════════════════════
// 해상 수색 패턴(헬기 · IAMSAR) — 도구 메뉴 '🔎 수색 패턴'
//   ES 확대 사각형 — 기준점에서 첫 침로로 S, 오른쪽 90° 돌며 S · S · 2S · 2S · 3S · 3S … (기준점이 정확할 때)
//   PS 평행 탐색   — 기준점(구역 모서리)에서 주축 침로로 L, 오른쪽으로 S 옮겨 반대로 L … (넓은 구역 · 기준점이 흐릴 때)
//   VS 섹터        — 기준점에서 R 나가 120° 오른쪽으로 돌기를 되풀이(R · R · 2R · R · 2R · R · R — 기준점을 세 번 지난다)
//   기준점: 현재 위치 · 활성 지점 · 요구조자(24-sar.js) · 함정(09-cdu.js)
//   탐색 조건(간격 · 고도 추천): 주간 육안 · 야간 탐조등 · 야간 NVG · FLIR — 야간은 간격을 좁히고 낮게
//   계산: 총 길이(NM) · 걸리는 시간(수색 속도) · 덮는 면적(길이 × 간격) · 지도에 미리 그리고 '비행계획에 깔기'
// ══════════════════════════════════════════════════════
const SPAT_COND = {
  day:   { name: '주간 육안', S: 1.0, alt: 500, spd: 90 },
  light: { name: '야간 탐조등', S: 0.3, alt: 300, spd: 60 },
  nvg:   { name: '야간 NVG', S: 0.6, alt: 500, spd: 70 },
  flir:  { name: 'FLIR(EO/IR)', S: 0.8, alt: 700, spd: 80 },
};
const SPAT_TYPES = { ES: '확대 사각형(ES)', PS: '평행 탐색(PS)', VS: '섹터(VS)' };
const spat = { type: 'ES', datum: 'ppos', trk: null, cond: 'day', S: 1.0, n: 8, L: 6, R: 2, spd: 90, alt: 500 };
try { const v = lsJson('sarPat', null); if (v) Object.assign(spat, v, { trk: null }); } catch (e) { _swallow(e); }
function _spatSave() { lsSetJson('sarPat', spat); }
const _spatAt = (p, brg, nm) => { const [la, lo] = destPoint(p.lat, p.lon, normA(brg), nm); return { lat: la, lon: lo }; };
// 기준점
function spatDatum(k = spat.datum) {
  try {
    if (k === 'wpt' && S.awp >= 0 && S.wps[S.awp]) return { lat: S.wps[S.awp].lat, lon: S.wps[S.awp].lon, name: S.wps[S.awp].ident || '활성 지점' };
    if (k === 'sar' && typeof sar !== 'undefined' && sar.on && Number.isFinite(sar.lat)) return { lat: sar.lat, lon: sar.lon, name: '요구조자' };
    if (k === 'ship' && typeof shipVisible !== 'undefined' && shipVisible && Number.isFinite(shipLat)) return { lat: shipLat, lon: shipLon, name: '함정' };
  } catch (e) { _swallow(e); }
  return { lat: S.lat, lon: S.lon, name: '현재 위치' };
}
// 첫 침로(참) — 따로 정하지 않으면 지금 기수(자북 입력이면 참으로 바꾼다)
function _spatTrk() { if (Number.isFinite(spat.trk)) { try { return typeof toTrue === 'function' ? toTrue(spat.trk) : spat.trk; } catch (e) { return spat.trk; } } return S.hdg || 0; }
// 패턴 꼭짓점(기준점 포함 · 단순화 10) — 이 창과 CN-235 FMS(45-cn235fms.js — EXP SQUARE = ES · RISING LADDER = PS 에서 기준점 뺌)가 함께 쓴다
//   T 첫 침로(참) · o: S 간격 · L 다리(PS) · R 반지름(VS · SEC) · A 호 각도(SEC) · n 다리 수 · CDU SAR 패턴(55b-fplx.js)도 이것으로 · at(점, 방위, NM) 한 걸음(기본 대권 · CN FMS 는 제 평면 근사)
function sarPatVerts(type, d0, T, o, at = _spatAt) {
  let p = { lat: d0.lat, lon: d0.lon }; const pts = [p];
  if (type === 'ES') for (let i = 0; i < o.n; i++) pts.push(p = at(p, T + 90 * i, o.S * (Math.floor(i / 2) + 1)));
  else if (type === 'PS') for (let i = 0; i < o.n; i++) { pts.push(p = at(p, i % 2 ? T + 180 : T, o.L)); if (i < o.n - 1) pts.push(p = at(p, T + 90, o.S)); }
  else if (type === 'SEC') for (let s = 0; s < 3; s++) pts.push(at(d0, T + 120 * s, o.R), at(d0, T + 120 * s + o.A, o.R), { lat: d0.lat, lon: d0.lon });   // CDU SECTOR(FLM 7.16) — 120° 마다 R 나가 A° 호를 따라 돌고 가운데로 · 세 번
  else [1, 1, 2, 1, 2, 1, 1].forEach((k, i) => pts.push(p = at(p, T + 120 * i, o.R * k)));   // VS — 120° 오른쪽으로 R · R · 2R …
  return pts;
}
// 패턴 지점들(기준점 포함) · 다리 길이 합
function spatBuild(o = spat) {
  const d0 = spatDatum(o.datum), T = _spatTrk(), Sp = Math.max(0.1, +o.S || 1);
  const pts = sarPatVerts(o.type === 'ES' || o.type === 'PS' ? o.type : 'VS', d0, T, { S: Sp, L: Math.max(0.5, +o.L || 6), R: Math.max(0.2, +o.R || 2),
    n: o.type === 'ES' ? Math.max(4, Math.round(+o.n || 8)) : Math.max(2, Math.round(+o.n || 6)) });
  let len = 0; for (let i = 1; i < pts.length; i++) len += distance(pts[i - 1].lat, pts[i - 1].lon, pts[i].lat, pts[i].lon);
  const spd = Math.max(20, +o.spd || 90), min = len / spd * 60;
  // 덮는 면적 — ES · PS 는 길이 × 간격, VS 는 반지름 R 의 원(기준점 둘레를 촘촘히)
  const area = o.type === 'VS' ? Math.PI * Math.pow(+o.R || 2, 2) : len * Sp;
  return { pts, len, min, area, datum: d0, trkT: T };
}
// 지도 미리보기
let _spatLayer = null;
function spatPreview(on = true) {
  try {
    if (_spatLayer) { leafMap.removeLayer(_spatLayer); _spatLayer = null; }
    if (!on || typeof L === 'undefined' || !leafMap) return;
    const b = spatBuild(), ll = b.pts.map(p => [p.lat, p.lon]);
    _spatLayer = L.layerGroup([L.polyline(ll, { color: '#ff9a3c', weight: 2, dashArray: '6 5' }),
      L.circleMarker(ll[0], { radius: 6, color: '#ff3a2a', weight: 2, fillOpacity: 0.6 }).bindTooltip('기준점 · ' + b.datum.name)]).addTo(leafMap);
  } catch (e) { _swallow(e); }
}
// 비행계획에 깔기 — 지금 비행계획을 이 패턴으로 바꾼다(기준점부터)
function spatApply() {
  const b = spatBuild(), tag = spat.type;
  try { clearFP(); } catch (e) { _swallow(e); }
  b.pts.forEach((p, i) => pushWP({ ident: `${tag}${String(i).padStart(2, '0')}`, lat: p.lat, lon: p.lon, phase: 'SAR' }));
  try { _fplPersist(); } catch (e) { _swallow(e); }
  try { selAlt = spat.alt; selSpd = spat.spd; } catch (e) { _swallow(e); }
  uiToast(`${SPAT_TYPES[tag]} ${b.pts.length}개 지점 — ${b.len.toFixed(1)}NM · ${Math.round(b.min)}분 · 고도 ${spat.alt}ft · ${spat.spd}kt`, 'ok', 4000);
  try { fdrNote(`수색 패턴 ${tag} — 기준점 ${b.datum.name} · 간격 ${spat.S}NM · ${b.len.toFixed(1)}NM`); } catch (e) { _swallow(e); }
  spatPreview(false);
  return b.pts.length;
}
function spatSet(k, v) {
  if (k === 'cond' && SPAT_COND[v]) { const c = SPAT_COND[v]; Object.assign(spat, { cond: v, S: c.S, alt: c.alt, spd: c.spd }); }
  else if (k === 'type' && SPAT_TYPES[v]) spat.type = v;
  else if (k === 'datum') spat.datum = v;
  else if (k === 'trk') spat.trk = v === '' || v == null ? null : normA(+v);
  else if (['S', 'n', 'L', 'R', 'spd', 'alt'].includes(k)) spat[k] = +v;
  _spatSave(); spatRender(); spatPreview(true);
}
function spatRender() {
  const w = document.getElementById('spat-wrap'); if (!w || w.style.display === 'none') return;
  const b = spatBuild(), sel = (k, cur, opts) => `<select data-spat="${k}">${opts.map(([v, t]) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  const num = (k, v, step, unit) => `<label class="spat-n"><input type="number" data-spat="${k}" value="${v}" step="${step}"><small>${unit}</small></label>`;
  const trkM = Number.isFinite(spat.trk) ? spat.trk : '';
  w.innerHTML = `<div class="spat-box"><div class="set-bar"><b>🔎 해상 수색 패턴</b><button class="sim-btn" data-spatb="x">✕</button></div>
    <div class="set-row"><span>패턴</span><div>${Object.entries(SPAT_TYPES).map(([k, t]) => `<button class="sim-btn ${spat.type === k ? 'on' : ''}" data-spatb="type:${k}">${t}</button>`).join('')}</div></div>
    <div class="set-row"><span>탐색 조건</span><div>${Object.entries(SPAT_COND).map(([k, c]) => `<button class="sim-btn ${spat.cond === k ? 'on' : ''}" data-spatb="cond:${k}">${c.name}</button>`).join('')}</div></div>
    <div class="set-row"><span>기준점</span><div>${sel('datum', spat.datum, [['ppos', '현재 위치'], ['wpt', '활성 지점'], ['sar', '요구조자'], ['ship', '함정']])}<span class="set-sum">${b.datum.lat.toFixed(4)} · ${b.datum.lon.toFixed(4)}</span></div></div>
    <div class="set-row"><span>첫 침로 °M</span><div>${num('trk', trkM, 1, '비우면 지금 기수')}</div></div>
    <div class="set-row"><span>${spat.type === 'VS' ? '반지름' : '탐색 간격 S'}</span><div>${spat.type === 'VS' ? num('R', spat.R, 0.1, 'NM') : num('S', spat.S, 0.1, 'NM')}${spat.type === 'PS' ? num('L', spat.L, 0.5, 'NM 다리') : ''}${spat.type !== 'VS' ? num('n', spat.n, 1, '다리 수') : ''}</div></div>
    <div class="set-row"><span>수색 속도 · 고도</span><div>${num('spd', spat.spd, 5, 'kt')}${num('alt', spat.alt, 50, 'ft')}</div></div>
    <div class="spat-sum"><b>${b.len.toFixed(1)}</b> NM · <b>${Math.floor(b.min / 60)}:${String(Math.round(b.min % 60)).padStart(2, '0')}</b> 시간 · 면적 <b>${b.area.toFixed(1)}</b> NM² · 지점 <b>${b.pts.length}</b></div>
    <div class="set-row"><span></span><div><button class="sim-btn on" data-spatb="apply">✈ 비행계획에 깔기</button><button class="sim-btn" data-spatb="prev">🗺 지도에 보기</button></div></div>
    <div class="set-note">야간은 IAMSAR 권고처럼 간격을 좁히고 낮게 · 느리게 — 탐조등 0.3NM · 300ft · 60kt / NVG 0.6NM · 500ft. ES 는 기준점이 정확할 때, PS 는 넓은 구역, VS 는 작은 구역을 여러 번.</div></div>`;
  appHookRun('spatRender');   // 31-help — 제목 줄 ❓ · 새 기능 카드
}
const _spatWin = appModal('spat-wrap', {
  attr: 'spatb',
  onClick(val) {
    const [k, v] = val.split(':');
    if (k === 'apply') { spatApply(); _spatWin.close(); }
    else if (k === 'prev') { spatPreview(true); try { const ll = spatBuild().pts.map(p => [p.lat, p.lon]); leafMap.fitBounds(ll, { padding: [30, 30] }); } catch (er) { _swallow(er); } }
    else spatSet(k, v);
  },
  init(w) { w.addEventListener('change', e => { const k = e.target.dataset.spat; if (k) spatSet(k, e.target.value); }); },
  onOpen: () => { spatRender(); spatPreview(true); },
  onClose: () => spatPreview(false),   // 지도 미리 보기를 걷는다(깔기는 spatApply 가 이미 걷었다)
});
function toggleSarPattern() { _spatWin.toggle(); }
try { appRegister({ toggleSarPattern }); } catch (e) { _swallow(e); }
// 도구 메뉴(33-train4.js TOOLS)에 넣는다 — 있으면
try { if (typeof TOOLS !== 'undefined' && Array.isArray(TOOLS) && !TOOLS.some(t => t[1] === 'toggleSarPattern')) TOOLS.splice(Math.max(0, TOOLS.findIndex(t => t[1] === 'toggleBingo') + 1), 0, ['🔎 수색 패턴', 'toggleSarPattern']); } catch (e) { _swallow(e); }
