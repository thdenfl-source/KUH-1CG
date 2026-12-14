'use strict';
// ══════════════════════════════════════════════════════
// 15d-outview.js — ㉗ 바깥 창(다중 모니터) — 왼쪽 · 오른쪽 · 발밑(CHIN) 창을 따로 띄워 다른 모니터에 둔다
//   창마다 제 3D 지도(04-map.js mapAux — 지형 · 하늘 · 함정 · 요구조자 · 교통)를 갖고, 카메라는 기체 자세(방위 · 피치 · 뱅크) 위에
//   그 창의 고개 돌림을 곱으로 얹는다(05-gps.js _ml3dCamRot) — 왼쪽 −80° · 오른쪽 +80° · 발밑은 앞 아래 −55°
//   본 3D 화면(1인칭)은 그대로 — 본 창 박자(00-sched.js frameOn)가 모든 창의 카메라를 함께 옮긴다(본 창을 최소화하면 멈춘다)
//   열기: ⚙ 설정 → 화면 '바깥 창(다중 모니터)' ◀ 왼쪽 · 오른쪽 ▶ · ▼ 발밑 — 다시 누르면 닫는다 · 창을 닫아도 거둔다
//   팝업을 막아 두었으면 열리지 않는다(주소창의 팝업 허용)
// ══════════════════════════════════════════════════════
const OUTVIEW_DIRS = {
  left:  { name: '왼쪽 창', yaw: -80, pit: -8 },
  right: { name: '오른쪽 창', yaw: 80, pit: -8 },
  chin:  { name: '발밑 창(CHIN)', yaw: 0, pit: -55 },
};
const outViews = {};   // dir → { win, map, el }

function outViewCam(dir) {
  const D = OUTVIEW_DIRS[dir];
  return _ml3dCamRot(S.hdg || 0, S.pit || 0, S.bnk || 0, D.yaw, D.pit);
}
function _outViewDoc(win, dir) {
  const doc = win.document;
  doc.open();
  doc.write('<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    `<base href="${String(location.href).replace(/"/g, '&quot;')}"><title>${OUTVIEW_DIRS[dir].name} — Flight Simulator</title></head>` +
    '<body style="margin:0;background:#000;overflow:hidden"><div id="ov-map" style="position:absolute;inset:0"></div>' +
    `<div style="position:absolute;left:8px;top:6px;color:#9fe0ff;font:12px sans-serif;opacity:.7;pointer-events:none">${OUTVIEW_DIRS[dir].name}</div></body></html>`);
  doc.close();
  Array.from(document.head.querySelectorAll('link[rel="stylesheet"], style')).forEach(n => doc.head.appendChild(doc.importNode(n, true)));
  return doc.getElementById('ov-map');
}
function outViewClose(dir) {
  const v = outViews[dir]; if (!v) return;
  delete outViews[dir];
  try { if (v.map) v.map.remove(); } catch (e) { _swallow(e); }
  try { if (!v.win.closed) v.win.close(); } catch (e) { _swallow(e); }
  if (!Object.keys(outViews).length) frameOff('outView');
}
function outViewOpen(dir) {
  if (!OUTVIEW_DIRS[dir]) return false;
  if (outViews[dir]) { outViewClose(dir); return false; }
  // 빈 새 창(바깥 주소로 나가지 않는다) — 00-popout.js 의 창 띄우기와 같은 꼴(바깥 사이트는 uiOpenExternal)
  const w = self.open('', 'outview-' + dir, 'popup=yes,width=960,height=600');
  if (!w) { uiToast('새 창이 막혔습니다 — 주소창에서 이 사이트의 팝업을 허용해 주십시오.', 'warn', 4000); return false; }
  const el = _outViewDoc(w, dir);
  const map = mapAux(el, 'outview-' + dir, { layers: 2, terrain: true, sky: true, zoom: 14, pitch: 80 }, () => outViewClose(dir));
  if (!map) { try { w.close(); } catch (e) { _swallow(e); } return false; }
  outViews[dir] = { win: w, map, el };
  w.addEventListener('beforeunload', () => outViewClose(dir));
  frameOn('outView', outViewFrame);
  uiToast(`🖥 ${OUTVIEW_DIRS[dir].name} — 새 창을 다른 모니터로 옮겨 전체 화면(F11)으로 쓰십시오.`, 'ok', 3500);
  return true;
}
// 한 박자 — 창마다 카메라를 기체 자리 · 눈높이에 놓는다
function outViewFrame() {
  for (const dir of Object.keys(outViews)) {
    const v = outViews[dir];
    if (!v.win || v.win.closed) { outViewClose(dir); continue; }
    const map = v.map; if (!map || !map.transform || !map.loaded || !map.loaded()) continue;
    try {
      if (map.getCenterClampedToGround && map.getCenterClampedToGround()) map.setCenterClampedToGround(false);
      const drawn = map3dGroundM(map, S.lat, S.lon) || 0;
      let agl = 0; try { agl = radarAltFt() * FT2M; } catch (e) { _swallow(e); }
      const eye = typeof simEyeM === 'function' ? simEyeM() : SIM_EYE_MIN_M;
      const alt = drawn + Math.max(0, agl) + eye, r = outViewCam(dir);
      const pitch = clamp(90 + r.pitch, 0, 180), dist = clamp((agl + eye) * 20, 150, 8000);
      map.jumpTo(_ml3dCamOptions(S.lon, S.lat, alt, r.yaw, pitch, r.roll, dist, map));
    } catch (e) { _swallow(e); }
  }
}
function outViewList() { return Object.keys(outViews); }
try { appRegister({ outViewOpen }); } catch (e) { _swallow(e); }
appReady(() => setRowAdd({ id: 'outView', t: '바깥 창(다중 모니터)', cat: 'view', b: [['left', '◀ 왼쪽'], ['right', '오른쪽 ▶'], ['chin', '▼ 발밑']],
  sub: () => { const L = outViewList(); return L.length ? `열림 — ${L.map(d => OUTVIEW_DIRS[d].name).join(' · ')}(다시 누르면 닫힘)` : '왼쪽 · 오른쪽 · 발밑 3D 창을 따로 띄워 다른 모니터에 둔다'; },
  do: v => outViewOpen(v) }, 'q3d'));   // 33-train4.js 가 뒤에 읽힌다
