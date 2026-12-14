'use strict';
// ══════════════════════════════════════════════════════
// 휴대폰 · 태블릿(손가락) — ⑬ 세로 화면 최적화
//   ① 계기판(PFD 창 — 흰수리 PFD · 팬더 · Bell · R22 · CN-235 아날로그 판)을 두 손가락으로 벌려 크게(최대 4배) ·
//      크게 본 채 한 손가락으로 끌어 옮긴다 · 두 번 톡 치면 원래대로. 단추 누르기는 확대한 채로도 그대로 된다
//      (누른 자리를 화면 좌표로 셈하므로 — 48-panther.js pantherPanelHit 등).
//   ② 손가락으로 쓰는 기기는 콘솔 · 무전기 · 오버헤드 단추를 크게(00-style.js @media (pointer: coarse)).
//   ③ 좁은 세로 화면(폭 600px 아래)을 처음 열면 2분할(위 PFD · 아래 지도)로 — 3분할은 창마다 너무 좁다.
// ══════════════════════════════════════════════════════
//   옮김 · 키움 · 손놀림은 하나(00-console.js zoomXf · zoomPinch) — 판 밖으로 나가지 않게 가둔다
function _tzEl() { return document.getElementById('pfd'); }
const TZ = zoomXf({
  el: _tzEl, size: c => [c.clientWidth, c.clientHeight], max: 4,
  local: (cx, cy) => { const r = _tzEl().parentElement.getBoundingClientRect(); return [cx - r.left, cy - r.top]; },
  after: (X, c) => { if (c.parentElement) c.parentElement.classList.toggle('tz-on', X.k > 1); },
});
function tzReset() { TZ.reset(); }
function _tzMount() {
  const c = _tzEl(); if (!c || c._tz) return;
  c._tz = true;
  const host = c.parentElement; if (host) host.style.overflow = 'hidden';
  // 두 손가락 벌리기(함께 끌면 옮긴다) · 크게 본 채 한 손가락 끌기 · 두 번 톡이면 원래대로 — 누름 신호는 판이 그대로 받는다(pass)
  zoomPinch(c, { X: TZ, one: 'zoomed', dbl: true, pass: true, root: window });   // 팬더 판 누르기(document 붙잡기)가 둘째 손가락을 먹어도
  // 창 크기가 바뀌면(돌리기 · 분할) 원래대로
  window.addEventListener('resize', () => { if (TZ.k > 1.001) tzReset(); });
}
// 좁은 세로 화면 — 처음이면 2분할
function _tzPhoneLayout() {
  try {
    if (layoutStore.saved()) return false;   // 고른 배치가 있으면 그대로(07a-panels.js)
    if (!(window.innerWidth < 600 && window.innerHeight > window.innerWidth)) return false;
    setSplitMode(2); return true;
  } catch (e) { _swallow(e); }
  return false;
}
try { appRegister({ tzReset }); } catch (e) { _swallow(e); }
(function tzInit() {
  try { _tzPhoneLayout(); } catch (e) { _swallow(e); }
  const go = () => { try { _tzMount(); } catch (e) { _swallow(e); } };
  appReady(go);
})();
