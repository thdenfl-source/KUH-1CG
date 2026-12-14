// ═══ 64-gl3d.js — 3D 지도(WebGL) 동시 사용 관리(29) ═══
// 3D 지도는 한 장마다 그래픽 문맥(WebGL) 하나 · 타일 · 그리기를 따로 쓴다. 본 3D 화면에 EO/IR 영상 · 전탐석 NAVI 지도 ·
// 호이스트 카메라가 함께 떠 있으면 GPU 가 바빠 본 화면(조종)이 끊긴다. 숨은 지도는 이미 저마다 버린다(37b-msnview.js · 24-sar.js)
// — 여기서는 '함께 보이는' 장수를 본다:
//   · 기기 몫(GL3D_BUDGET — 3D 화질 상 4 · 중 3 · 하 2)을 넘으면 우선순위가 낮은 보조 화면부터 초당 4번으로 줄인다
//     (본 3D 화면은 줄이지 않는다 · 37-mission.js _mJump 가 gl3dSlowSkip 을 본다)
//   · 몫 안으로 돌아오면 다시 제 빠르기 · 처음 넘을 때 한 번 알린다 · 🩺 진단 기록에 지금 상태(gl3dStatus)
const GL3D_BUDGET = { high: 4, mid: 3, low: 2 };
const GL3D_SLOW_MS = 250;                                 // 줄인 보조 화면 — 초당 4번
const gl3d = { slow: new Set(), warned: false, last: null };
// 지금 있는 3D 지도 — pri 가 작을수록 먼저(본 화면 0)
function gl3dMaps() {
  const out = [];
  const add = (id, name, pri, map) => { if (map) out.push({ id, name, pri, map }); };
  try { add('main', '3D 본 화면', 0, typeof _ml3d !== 'undefined' ? _ml3d : null); } catch (e) { _swallow(e); }
  try { add('sar', '호이스트 카메라', 1, typeof _sarCam !== 'undefined' ? _sarCam.map : null); } catch (e) { _swallow(e); }
  try { add('eo', 'EO/IR 영상', 2, typeof _eoMap !== 'undefined' ? _eoMap : null); } catch (e) { _swallow(e); }
  try { add('nv', '전탐석 NAVI 지도', 3, typeof _nvMap !== 'undefined' ? _nvMap : null); } catch (e) { _swallow(e); }
  return out;
}
function _gl3dVis(map) {
  try { const c = map.getContainer(); if (!c || !c.isConnected) return false; const r = c.getBoundingClientRect(); return r.width > 20 && r.height > 20 && c.getClientRects().length > 0; }
  catch (e) { return false; }
}
function gl3dBudget() {
  const q = typeof map3dQuality !== 'undefined' ? map3dQuality : 'mid';
  return GL3D_BUDGET[q] || 3;
}
// 한 번 살핀다 — 보이는 지도 · 몫 · 줄일 지도
function gl3dStep() {
  const all = gl3dMaps(), vis = all.filter(m => _gl3dVis(m.map)).sort((a, b) => a.pri - b.pri), B = gl3dBudget();
  const slowIds = new Set(vis.slice(B).map(m => m.id));      // 몫을 넘는 만큼 — 우선순위가 낮은 것부터
  gl3d.slow = new Set(vis.filter(m => slowIds.has(m.id)).map(m => m.map));
  all.forEach(m => { m.map._gl3dSlow = gl3d.slow.has(m.map); });
  if (slowIds.size && !gl3d.warned) {
    gl3d.warned = true;
    const names = vis.filter(m => slowIds.has(m.id)).map(m => m.name).join(' · ');
    uiToast(`3D 화면 ${vis.length}장이 함께 떠 있습니다(이 기기 몫 ${B}) — ${names} 을(를) 초당 4번으로 줄여 본 화면을 지킵니다`, 'warn', 5000);
  }
  if (!slowIds.size) gl3d.warned = false;
  gl3d.last = { all: all.map(m => m.id), vis: vis.map(m => m.id), budget: B, slow: [...slowIds] };
  return gl3d.last;
}
// 줄인 보조 화면이면 이번 시점 옮기기를 건너뛰나(37-mission.js _mJump)
function gl3dSlowSkip(map, now) {
  if (!map || !map._gl3dSlow) return false;
  if (now - (map._gl3dT || 0) < GL3D_SLOW_MS) return true;
  map._gl3dT = now; return false;
}
function gl3dStatus() {
  const s = gl3d.last || gl3dStep();
  return `3D 지도 ${s.all.length}장(보임 ${s.vis.length} · 몫 ${s.budget})` + (s.slow.length ? ` · 줄임: ${s.slow.join(', ')}` : '');
}
// 언제 다시 보나(최적화 23 — 예전에는 1초마다) — 3D 지도가 새로 생기면(map3dNew) · 그 지도 칸의 크기나 보임이 바뀌면(ResizeObserver) ·
//   3D 화질을 바꾸면(settingsChanged) · 창이 다시 보이면. 몰려 오면 한 번만(0.1초 뒤).
let _gl3dQ = 0;
function _gl3dSoon() { if (_gl3dQ) return; _gl3dQ = setTimeout(() => { _gl3dQ = 0; try { if (!document.hidden) gl3dStep(); } catch (e) { _swallow(e); } }, 100); }
const _gl3dRO = typeof ResizeObserver === 'function' ? new ResizeObserver(_gl3dSoon) : null;
function _gl3dWatch(map) { try { if (_gl3dRO && map) _gl3dRO.observe(map.getContainer()); } catch (e) { _swallow(e); } _gl3dSoon(); }
appHook('map3dNew', _gl3dWatch);
appHook('settingsChanged', _gl3dSoon);
appOnShow(_gl3dSoon);
gl3dMaps().forEach(m => _gl3dWatch(m.map));   // 이 파일보다 먼저 생긴 지도
