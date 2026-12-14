'use strict';
// ══════════════════════════════════════════════════════
// 디자인 A — ② 창 위 탭 줄 · ③ 단추(꾸밈은 00-style.js '디자인 A' · 색 · 글꼴은 :root 디자인 토큰)
//   ② 탭이 다 들어가지 않아 옆으로 밀리는 줄(07a-panels.js tabsFitRow 의 .tabs-scroll)은
//      - 끝을 흐리게 해 더 있음을 보인다(.sc-l · .sc-r — 밀린 쪽)
//      - 마우스 휠(세로)로도 옆으로 민다
//      - 고른 화면 탭(.active)이 가려져 있으면 보이는 자리로 옮긴다
// ══════════════════════════════════════════════════════
const DZ_ROWS = ['left-tabs', 'mid-tabs', 'page-tabs', 'bot-tabs'];
function dzTabEdges(row) {
  if (!row) return;
  const sc = row.classList.contains('tabs-scroll') && row.scrollWidth > row.clientWidth + 1;
  row.classList.toggle('sc-l', sc && row.scrollLeft > 2);
  row.classList.toggle('sc-r', sc && row.scrollLeft < row.scrollWidth - row.clientWidth - 2);
}
function dzTabShowActive(row) {
  if (!row || !row.classList.contains('tabs-scroll')) return;
  const a = row.querySelector('.page-tab.active'); if (!a) return;
  const l = a.offsetLeft - row.offsetLeft, r = l + a.offsetWidth;
  if (l < row.scrollLeft + 8) row.scrollLeft = Math.max(0, l - 24);
  else if (r > row.scrollLeft + row.clientWidth - 8) row.scrollLeft = r - row.clientWidth + 24;
}
function dzTabsSync() { DZ_ROWS.forEach(id => { const r = document.getElementById(id); if (r) { dzTabShowActive(r); dzTabEdges(r); } }); }
function _dzMount() {
  DZ_ROWS.forEach(id => {
    const row = document.getElementById(id); if (!row || row._dz) return; row._dz = true;
    row.addEventListener('scroll', () => dzTabEdges(row), { passive: true });
    row.addEventListener('wheel', e => {
      if (!row.classList.contains('tabs-scroll') || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      row.scrollLeft += e.deltaY; e.preventDefault();
    }, { passive: false });
    // 줄 모양이 바뀌면(줄임말 · 촘촘 · 밀기 — 07a-panels.js) · 고른 탭이 바뀌면 다시 본다
    try { new MutationObserver(() => { dzTabShowActive(row); dzTabEdges(row); }).observe(row, { attributes: true, subtree: true, attributeFilter: ['class'] }); } catch (e) { _swallow(e); }
  });
  dzTabsSync();
}
(function dzInit() {
  const go = () => { try { _dzMount(); } catch (e) { _swallow(e); } };
  appReady(go);
  window.addEventListener('resize', () => { try { dzTabsSync(); } catch (e) { _swallow(e); } });
})();
