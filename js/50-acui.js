'use strict';
// ══════════════════════════════════════════════════════
// 기종별 화면 — ㉙ 창 배치 기억 · ㉜ 로그인 기종 그림
//   ㉙ 분할(2 · 3 · 4) · 창마다 고른 화면 · 비율을 기종마다 따로 적어 둔다(localStorage 'layout:<기종>') —
//      팬더로 바꿔 꾸민 배치가 흰수리로 돌아와도 섞이지 않는다. 처음 타는 기종은 지금 배치 그대로.
//   ㉜ 로그인 화면의 기종 단추에 지도 기호(04-map.js AC_ICON_*)를 단다.
//   (㉛ 기종마다 처음 안내는 ❓ 도움말 창의 🧭 처음 안내 탭으로 옮겼다 — 31-help.js · 단순화 1)
// ══════════════════════════════════════════════════════
const ACUI_AC = typeof AC_TYPE !== 'undefined' ? AC_TYPE : 'aw189';

// ── ㉜ 로그인 기종 그림 ──
const ACUI_ICONS = () => ({ aw189: typeof AC_ICON_SVG !== 'undefined' ? AC_ICON_SVG : '', b206: typeof AC_ICON_B206 !== 'undefined' ? AC_ICON_B206 : '',
  r22: typeof AC_ICON_R22 !== 'undefined' ? AC_ICON_R22 : '', md500: typeof AC_ICON_MD500 !== 'undefined' ? AC_ICON_MD500 : '', as565: typeof AC_ICON_AS565 !== 'undefined' ? AC_ICON_AS565 : '', ka32: typeof AC_ICON_KA32 !== 'undefined' ? AC_ICON_KA32 : '', s92: typeof AC_ICON_S92 !== 'undefined' ? AC_ICON_S92 : '', cn235: typeof AC_ICON_CN235 !== 'undefined' ? AC_ICON_CN235 : '' });
function acuiGateIcons() {
  const I = ACUI_ICONS();
  document.querySelectorAll('.gate-ac-btn').forEach(b => {
    if (b.querySelector('.gate-ac-ico') || !I[b.dataset.ac]) return;
    const d = document.createElement('i'); d.className = 'gate-ac-ico'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = I[b.dataset.ac];
    b.insertBefore(d, b.firstChild);
  });
}

// ── ㉙ 기종별 창 배치 ──
const ACUI_LAYOUT_KEY = layoutStore.acKey(ACUI_AC);   // 저장 목록은 07a-panels.js layoutStore 한 곳
function acuiLayoutNow() {
  try {
    return { n: quadMode ? 4 : tripleMode ? 3 : 2, sel: [leftSel, midSel, rightSel, botSel],
      tri: typeof triRatio !== 'undefined' ? triRatio : null, quad: typeof quadRatio !== 'undefined' ? quadRatio : null,
      split: parseFloat(lsGet('splitRatio', null)) || null };
  } catch (e) { return null; }
}
function acuiLayoutSave() {
  if (_acuiRestoring) return;
  const L = acuiLayoutNow(); if (!L) return;
  lsSetJson(ACUI_LAYOUT_KEY, L);
}
let _acuiRestoring = false;
function acuiLayoutRestore() {
  let L = null; L = lsJson(ACUI_LAYOUT_KEY, null);
  if (!L || ![2, 3, 4].includes(L.n) || !Array.isArray(L.sel)) return false;
  _acuiRestoring = true;
  try {
    if ((quadMode ? 4 : tripleMode ? 3 : 2) !== L.n) setSplitMode(L.n);
    ['left', 'mid', 'right', 'bot'].forEach((k, i) => { if (typeof L.sel[i] === 'string' && L.sel[i]) panelSet(k, L.sel[i]); });
    if (Array.isArray(L.tri) && L.tri.length === 2) { triRatio = L.tri; try { saveTriRatio(); applyTriRatio(); } catch (e) { _swallow(e); } }
    if (Array.isArray(L.quad) && L.quad.length === 3) { quadRatio = L.quad; lsSetJson('quadSplit', quadRatio); }
    if (Number.isFinite(L.split)) lsSet('splitRatio', String(L.split));
    applyPanels();
  } catch (e) { _swallow(e); } finally { _acuiRestoring = false; }
  return true;
}
// 배치를 바꾸는 길(분할 · 창 고르기 · 비율 끌기)이 끝나면 적어 둔다 — 함수를 감싸 둔다
function _acuiWrap(name) {
  const f = window[name]; if (typeof f !== 'function' || f._acui) return;
  const w = function () { const r = f.apply(this, arguments); try { acuiLayoutSave(); } catch (e) { _swallow(e); } return r; };
  w._acui = true; window[name] = w;
  try { if (typeof APP_ACT !== 'undefined' && APP_ACT[name] === f) APP_ACT[name] = w; } catch (e) { _swallow(e); }   // data-act 단추도 감싼 것을 부르게
}

(function acuiInit() {
  try { acuiGateIcons(); } catch (e) { _swallow(e); }
  const go = () => {
    try { acuiGateIcons(); } catch (e) { _swallow(e); }
    try { acuiLayoutRestore(); } catch (e) { _swallow(e); }
    ['setSplitMode', 'selectPanel', 'saveTriRatio'].forEach(_acuiWrap);
    // 4분할 · 2분할 경계를 끌어 놓으면(07a-panels.js 가 그 자리에서 적는다) — 손을 뗄 때 함께 적는다
    window.addEventListener('pointerup', () => setTimeout(() => { try { acuiLayoutSave(); } catch (e) { _swallow(e); } }, 50), true);
  };
  appReady(() => setTimeout(go, 0));
})();
