// 00-style.js — 앱 화면 꾸밈(CSS). index.html 이 너무 커서 따로 뺐다 — <head> 에서 곧바로 <style> 로 넣는다
//   (<link rel=stylesheet> 로 따로 읽으면 새 창 · 늘 위 창(Document PiP)으로 꾸밈을 옮겨 붙일 때 파일로 연 앱(file://)이 멈추기도 했다 —
//    <style> 이면 예전 index.html 안의 꾸밈과 똑같이 돈다)
// 고칠 때: 아래 CSS 안에 역따옴표(`) · 역빗금(\) · '${' 를 쓰지 않는다(글 묶음이 깨진다 — 필요하면 \5C 같은 CSS 이스케이프로)
(function () {
  const st = document.createElement('style'); st.id = 'app-style';
  st.textContent = String.raw`
/* ── 디자인 토큰(색 · 글꼴 · 모서리 · 움직임) — 화면들이 같은 값을 이름으로 쓴다. 바꾸려면 여기 한 곳만 ──
   --c-accent 하늘(선택 · 강조) · --c-ok 녹색(켜짐 · 정상) · --c-caution 황색(주의) · --c-warn 빨강(경고) ·
   --c-text 글자 · --c-muted 흐린 글자 · --c-line 선 · --c-panel 판 바탕 · --c-link 동작 단추 */
:root {
  --c-accent: #00e5ff; --c-ok: #00ff88; --c-ok2: #00e07a; --c-caution: #ffb000; --c-warn: #ff5252; --c-alert: #ff3a2a;
  --c-text: #dfe6ec; --c-muted: #8aa0b0; --c-line: #3a4a58; --c-panel: #121a21; --c-link: #7ab8f5;
  --f-ui: 'Helvetica Neue', Arial, sans-serif; --f-mono: 'Courier New', monospace;
  --fs-xs: 10px; --fs-sm: 11px; --fs-md: 13px; --fs-lg: 15px;
  --r-sm: 4px; --r-md: 6px; --r-lg: 10px;
  --ease: 0.15s ease; --focus: 0 0 0 2px rgba(0, 229, 255, 0.6);
}
* { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
html, body {
  width: 100%; height: 100%;
  overflow: hidden;
  background: #000;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  -webkit-user-select: none; user-select: none;
  touch-action: none;
  position: relative;
}
#app {
  position: absolute;
  inset: 0;
  display: grid;
  overflow: hidden;
}
/* Divider between the two panels — 가운데 그립을 드래그해 분할 비율 조절 */
#panel-divider {
  background: #2a2a2a;
  z-index: 2000;
  flex-shrink: 0;
  position: relative;
}
#divider-grip, #divider-grip-2 {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%,-50%);
  z-index: 2001; cursor: col-resize; touch-action: none; user-select: none;
  background: rgba(15,20,28,0.92); border: 1px solid #4a90d9; border-radius: 6px;
  color: var(--c-link); font-size: 12px; font-weight: bold; line-height: 1;
  display: flex; align-items: center; justify-content: center;
  font-family: var(--f-ui);
}
#divider-grip:active, #divider-grip-2:active { background: #1a3a5a; color: #fff; }
@media (orientation: landscape) {
  #divider-grip, #divider-grip-2 { width: 26px; height: 56px; }
  #divider-grip::before, #divider-grip-2::before { content: '◀▶'; letter-spacing: -2px; }
}
@media (orientation: portrait) {
  #divider-grip, #divider-grip-2 { width: 56px; height: 26px; cursor: row-resize; }
  #divider-grip::before, #divider-grip-2::before { content: '▲▼'; }
}
@media (orientation: landscape) {
  #app { display: flex; flex-direction: row; }
  #left-panel  { flex: 1 1 0; min-width: 100px; overflow: hidden; }
  #right-panel { flex: 1 1 0; min-width: 80px; overflow: hidden; }
  /* PFD를 표시하는 패널은 FCP 버튼이 전부 보이도록 넓은 쪽(55%)을 차지 */
  #left-panel.pfd-host, #right-panel.pfd-host { flex: 0 0 55%; }
  #panel-divider { width: 2px; height: 100%; }
}
@media (orientation: portrait) {
  #app { display: flex; flex-direction: column; }
  #left-panel  { flex: 1 1 0; min-height: 100px; overflow: hidden; }
  #right-panel { flex: 1 1 0; min-height: 80px; overflow: hidden; }
  #left-panel.pfd-host, #right-panel.pfd-host { flex: 0 0 55%; }
  #panel-divider { height: 2px; width: 100%; }
}
/* 사용자가 분할 비율을 지정하면 좌측만 고정폭이 되고 우측은 남은 공간을 채운다.
   (PFD 호스트의 flex:0 0 55%가 함께 걸리면 합이 100%를 넘어 우측이 잘리므로 무효화) */
#app.split-custom #right-panel { flex: 1 1 0; }

/* ── 3분할(PFD·MAP·CDU) ─────────────────────────────────────────── */
#mid-panel { display: none; flex-direction: column; overflow: hidden; }
#divider-2 { display: none; background: #2a2a2a; z-index: 2000; flex-shrink: 0; position: relative; }
#divider-grip-2 { display: none; }
#app.triple #mid-panel { display: flex; }
#app.triple #divider-2 { display: block; }
#app.triple #divider-grip-2 { display: flex; }
/* 3분할 배분 — 좌·중은 --tri-l/--tri-m 로 고정하고 우측이 남은 공간을 채운다.
   기본값은 PFD 호스트가 1.4배 넓은 배분으로 JS가 계산해 넣고,
   그립을 드래그하면 그 값만 바뀐다(2분할의 splitRatio 와 같은 방식). */
#app.triple #left-panel  { flex: 0 0 var(--tri-l, 33.333%) !important; }
#app.triple #mid-panel   { flex: 0 0 var(--tri-m, 33.333%) !important; }
#app.triple #right-panel { flex: 1 1 0 !important; }
@media (orientation: landscape) { #divider-2 { width: 2px; height: 100%; } }
@media (orientation: portrait)  { #divider-2 { height: 2px; width: 100%; } }
/* ── 패널 새 창(00-popout.js) — 새 창으로 옮긴 패널 자리의 구분선을 감추고 남은 패널이 나눠 갖는다 ── */
#app.po-left #panel-divider { display: none; }
#app.po-mid #divider-2, #app.po-right #divider-2 { display: none; }
#app.po-right:not(.triple) #panel-divider, #app.po-mid.po-right #panel-divider { display: none; }
#app.po-any > #left-panel, #app.po-any > #mid-panel, #app.po-any > #right-panel { flex: 1 1 0 !important; }
#app.po-any > #left-panel.po-a, #app.po-any > #mid-panel.po-a, #app.po-any > #right-panel.po-a { flex: 0 0 var(--po-a, 50%) !important; }   /* 둘 남으면 경계를 끌어 비율을 고른다 */
/* 화면 배치 — 단독 화면 버튼은 탭에서 뺀다(기능은 남김) */
#pfd-solo-btn, #m3d-solo-btn, #map-solo-btn, #cdu-solo-btn { display: none; }
/* 3D Only 는 우측 창 탭에 — 2분할·3분할 어느 쪽이든 보인다 */
/* Top(늘 위 창) 버튼 — 본 창에서 누르면 그 패널을 곧바로 늘 위 창으로, 새 창에서 누르면 새 창의 패널을 늘 위 창으로 */
/* ── 4분할 — 왼쪽 두 창(PFD · 3D)은 높이를 다 쓰고, 오른쪽 열을 위(MAP)·아래(CDU)로 나눈다 ──
   비율은 --q1(1열 폭) · --q2(2열 폭) · --q3(3열 위 창 높이) — 경계 그립(.qgrip)을 끌어 바꾼다 */
#bot-panel { display: none; flex-direction: column; overflow: hidden; }
#app.quad { display: grid !important; grid-template-columns: var(--q1, 36%) var(--q2, 32%) minmax(0, 1fr);
            grid-template-rows: var(--q3, 55%) minmax(0, 1fr); gap: 2px; background: #2a2a2a; }
#app.quad > #panel-divider, #app.quad > #divider-2 { display: none !important; }
#app.quad > #left-panel  { grid-area: 1 / 1 / 3 / 2; min-width: 0; min-height: 0; }
#app.quad > #mid-panel   { grid-area: 1 / 2 / 3 / 3; min-width: 0; min-height: 0; display: flex; }
#app.quad > #right-panel { grid-area: 1 / 3 / 2 / 4; min-width: 0; min-height: 0; }
#app.quad > #bot-panel   { grid-area: 2 / 3 / 3 / 4; display: flex; min-width: 0; min-height: 0; }
.qgrip { display: none; position: absolute; z-index: 2001; touch-action: none; user-select: none;
         background: rgba(15,20,28,0.92); border: 1px solid #4a90d9; border-radius: 6px; color: var(--c-link);
         font: bold 12px 'Helvetica Neue', Arial, sans-serif; align-items: center; justify-content: center; }
#app.quad > .qgrip { display: flex; }
.qgrip.v { width: 22px; height: 56px; transform: translate(-50%, -50%); top: 50%; cursor: col-resize; }
.qgrip.v::before { content: '◀▶'; letter-spacing: -2px; }
.qgrip.h { width: 56px; height: 22px; transform: translate(-50%, -50%); cursor: row-resize; }
.qgrip.h::before { content: '▲▼'; }
#qgrip-1 { left: var(--q1, 36%); }
#qgrip-2 { left: calc(var(--q1, 36%) + var(--q2, 32%)); }
#qgrip-3 { top: var(--q3, 55%); left: calc((var(--q1, 36%) + var(--q2, 32%) + 100%) / 2); }
#left-panel {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
#left-tabs, #mid-tabs {
  display: flex;
  background: #080808;
  border-bottom: 1px solid #1e1e1e;
  flex-shrink: 0;
}
#pfd-wrap {
  position: relative; background: #000; overflow: hidden;
  flex: 1;
}
#pfd { display: block; }
#right-panel {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
#page-tabs {
  display: flex;
  background: #080808;
  border-bottom: 1px solid #1e1e1e;
  flex-shrink: 0;
}
/* 탭 바(좌·중·우 공통): 버튼 동일 크기 + 흰 테두리 */
/* iOS 상태바(시계·배터리)와 겹치지 않도록 상단 safe-area 여백 추가 */

#left-tabs { padding-left: calc(4px + env(safe-area-inset-left)); }
#page-tabs { padding-right: calc(4px + env(safe-area-inset-right)); }
.page-tab {
  flex: 1;
  min-width: 0;
  background: transparent;
  border: 1px solid rgba(255,255,255,0.75);
  border-radius: 0;
  color: #ccc;
  font-family: var(--f-ui);
  font-size: 11px;
  font-weight: bold;
  letter-spacing: 1px;
  cursor: pointer;
  touch-action: manipulation;
  white-space: nowrap; overflow: hidden;
  transition: color 0.15s, background 0.15s;
}
/* 탭 버튼 높이 고정 — 라벨에 한글·기호가 섞이면 줄 상자 높이가 달라져
   패널마다 탭 바 높이가 어긋나고, 3분할에서 상단선이 안 맞는다 */
.page-tab, #reload-btn, #home-btn {
  height: 28px; padding: 0 2px; line-height: 1; box-sizing: border-box;
  display: flex; align-items: center; justify-content: center;
}
#reload-btn {
  flex: 1;
  min-width: 0;
  background: transparent;
  border: 1px solid rgba(255,255,255,0.75);
  border-radius: 0;
  color: #5aaefd;
  font-size: 14px;
  font-weight: bold;
  cursor: pointer;
  touch-action: manipulation;
  transition: color 0.15s, background 0.15s;
}
#reload-btn:hover { color: #fff; background: #06141f; }
#home-btn { flex: 1; min-width: 0; background: transparent; border: 1px solid rgba(255,255,255,0.75); border-radius: 0;
            color: #ffd23a; font-size: 14px; font-weight: bold; cursor: pointer; touch-action: manipulation; }
#home-btn:hover { color: #fff; background: #06141f; }
#ctl3d #reload3d-btn { color: #5aaefd; }
#reload-btn:active { transform: rotate(180deg); }
.page-tab.active {
  color: var(--c-ok);
  background: #081808;
  box-shadow: inset 0 -2px 0 var(--c-ok);
}
/* ── 창 위 탭 줄 — 왼쪽 · 가운데 · 오른쪽 · 아래 넷이 모두 같은 모양 · 같은 차례 ──
   ① 화면 탭(누르면 이 창에 그 화면): CDU · MAP · UPPER · LOWER · SYSTEM · CONTROL(왼쪽 창은 PFD · SYSTEM)
      화면마다 제 색 — 어느 줄에서나 같다. 고른 화면은 그 색 바탕 + 밑줄
   ② 동작 단추(오른쪽 끝에 모아): ⛶ Cockpit · 분할 · 창 배치 · ⧉ POP UP · 📌 Top · ⌂ · ⟳ — 둥근 작은 단추로 화면 탭과 구분
   ③ 그 줄에 이름이 다 안 들어가면 화면 탭은 줄임말(UPR · LWR · SYS · CTRL), 동작 단추는 기호만(이름은 마우스를 올리면) */
#left-tabs, #mid-tabs, #page-tabs, #bot-tabs {
  display: flex; align-items: center; gap: 4px; padding: 4px; padding-top: calc(4px + env(safe-area-inset-top));
  background: #080808; border-bottom: 1px solid #1e1e1e; flex-shrink: 0;
}
.page-tab[data-sel] { --tc: #ccc; color: var(--tc); flex: 1 1 0; letter-spacing: 1px; }
.page-tab[data-sel="pfd"]  { --tc: #5aaefd; }
.page-tab[data-sel="map"]  { --tc: var(--c-ok2); }
.page-tab[data-sel="cdu"]  { --tc: #c084fc; }
.page-tab[data-sel="ovhd"] { --tc: #f5b942; }
.page-tab[data-sel="lcon"] { --tc: #2fd3c3; }
.page-tab[data-sel="sysp"] { --tc: #d5dde6; }
.page-tab[data-sel="grip"] { --tc: #ff8a50; }
.page-tab[data-sel].active { color: var(--tc); background: #111; background: color-mix(in srgb, var(--tc) 16%, #000); box-shadow: inset 0 -2px 0 var(--tc); }
.page-tab[data-sel]:hover:not(.active) { background: color-mix(in srgb, var(--tc) 8%, #000); }
.page-tab.tab-act, #home-btn.tab-act, #reload-btn.tab-act {
  flex: 0 0 auto; min-width: 28px; padding: 0 8px; border: 1px solid #2c4a66; border-radius: 5px;
  background: #0a1520; color: var(--c-link); letter-spacing: 0.5px; font-size: 11px;
}
.page-tab.tab-act:hover, #home-btn.tab-act:hover, #reload-btn.tab-act:hover { background: #12263a; color: #fff; }
.page-tab.tab-act.active { background: #12263a; box-shadow: inset 0 -2px 0 var(--c-link); }
.po-top-btn.on { background: #3a3000 !important; }
#home-btn.tab-act { color: #ffd23a; font-size: 14px; }
#reload-btn.tab-act { color: #5aaefd; font-size: 14px; }
/* 첫 동작 단추 앞에 사이를 조금 더 — 화면 탭 묶음과 동작 단추 묶음을 눈으로 가른다 */
.page-tab[data-sel] ~ .tab-act { margin-left: 2px; }
/* 줄마다 제 폭에 다 들어가는지 재어(07-sim.js tabsFit) 넘치면 .tabs-compact → 그래도 넘치면 .tabs-tight */
.tabs-measure > * { flex: 0 0 auto !important; }
.tabs-compact > .page-tab[data-short] { font-size: 0; letter-spacing: 0; }
.tabs-compact > .page-tab[data-short]::after { content: attr(data-short); font-size: 11px; letter-spacing: 0.5px; }
.tabs-compact > .page-tab.tab-act { padding: 0 6px; }
.tabs-compact > .page-tab.tab-act[data-short]::after { font-size: 13px; }
.tabs-tight > .page-tab[data-sel] { padding: 0 1px; }
.tabs-tight > .page-tab[data-short]::after { font-size: 10px; letter-spacing: 0; }
.tabs-tight > .page-tab.tab-act { padding: 0 4px; min-width: 24px; }
#left-tabs.tabs-tight, #mid-tabs.tabs-tight, #page-tabs.tabs-tight, #bot-tabs.tabs-tight { gap: 2px; }
.tabs-tight > #home-btn.tab-act, .tabs-tight > #reload-btn.tab-act { min-width: 22px; padding: 0 3px; font-size: 12px; }
/* 촘촘하게 해도 넘치면(아주 좁은 창) 이름을 자르지 않고 줄을 옆으로 밀어 본다(스크롤 막대는 감춤) */
.tabs-scroll { overflow-x: auto; scrollbar-width: none; }
.tabs-scroll::-webkit-scrollbar { display: none; }
.tabs-scroll > * { flex: 0 0 auto !important; }
.tabs-scroll > .page-tab[data-sel] { min-width: 30px; }
.page-content {
  flex: 1;
  overflow: hidden;
  position: relative;
  min-height: 0;
}
.page-hidden { display: none !important; }
#cdu-wrap {
  background: #111;
  overflow: hidden;
}

.ctrl-bar {
  position: absolute;
  bottom: 0; left: 0; right: 0;
  display: flex;
  flex-direction: column;
  background: rgba(0,0,0,0.88);
  border-top: 1px solid #2a2a2a;
  z-index: 20;
}
/* ── PFD 소프트키(터치바, 07-sim.js) — 실기 PFD 아래 12칸 · 켜진 칸은 아래 녹색 바 ── */
#pfd-sk { display: grid; grid-template-columns: repeat(12, 1fr); gap: 2px; padding: 3px 4px; background: #111418; border-bottom: 1px solid #2a2f35; }
.pfd-sk { position: relative; min-width: 0; height: 34px; display: flex; flex-direction: column; align-items: center; justify-content: center;
  background: linear-gradient(#5b6168, #33383e 55%, #262a2f); border: 1px solid #0b0c0e; border-radius: 3px; cursor: pointer;
  color: #fff; font: bold 9px/1.05 'Helvetica Neue', Arial, sans-serif; text-align: center; user-select: none; -webkit-user-select: none; overflow: hidden; }
.pfd-sk span { pointer-events: none; }
.pfd-sk em { font-style: normal; color: var(--c-accent); font-size: 9px; pointer-events: none; }
.pfd-sk i { position: absolute; left: 22%; right: 22%; bottom: 2px; height: 3px; border-radius: 1px; background: transparent; pointer-events: none; }
.pfd-sk.on i { background: #22e022; }
.pfd-sk.ackw { animation: skAckW 1s steps(1) infinite; } .pfd-sk.ackc { animation: skAckC 1s steps(1) infinite; }
@keyframes skAckW { 0% { background: #c01010; color: #fff; } 50% { background: #222; color: #ff5050; } }
@keyframes skAckC { 0% { background: var(--c-caution); color: #000; } 50% { background: #222; color: var(--c-caution); } }
.pfd-sk:active { background: linear-gradient(#2a6a8a, #1a3a52); }
.pfd-sk.none { cursor: default; }
.pfd-sk.none:active { background: linear-gradient(#5b6168, #33383e 55%, #262a2f); }
.pfd-sk.dim, .pfd-sk.off { color: #7d848b; }
.pfd-sk.off { pointer-events: none; }
/* ── FCP(07-sim.js) — 실기 AFCS 조작 패널 모양 + 오른쪽 사용자 기능 영역. 옛 FCP 줄은 모두 없앴다 ──
   폭이 모자라면 오른쪽 영역(fks-x)이 아래 줄로 내려간다 */
#fcp-simple { display: flex; flex-wrap: wrap; align-items: stretch; justify-content: center; gap: 8px; padding: 6px 10px 6px;
  background: linear-gradient(#1a1d21, #0e1013); border-top: 1px solid #3a3f46; }
.fks-l { display: grid; grid-template-columns: repeat(6, minmax(44px, 62px)); row-gap: 4px; column-gap: 4px; }
.fks-r { display: grid; grid-template-columns: repeat(2, minmax(44px, 62px)); row-gap: 4px; column-gap: 4px; }
.fks-div { width: 2px; background: #9aa3ad; margin: 4px 2px; border-radius: 1px; }
.fks-main { display: flex; gap: 8px; align-items: stretch; }
.fks-x { display: flex; gap: 8px; align-items: stretch; }
.fks-xw { display: flex; flex-direction: column; justify-content: space-between; gap: 4px; }
.fks-xr { display: flex; flex-direction: column; justify-content: space-between; gap: 6px; }
.fks-xr1, .fks-xr2 { display: flex; align-items: center; justify-content: center; gap: 10px; }
.fks-cell { display: flex; flex-direction: column; align-items: center; gap: 2px; user-select: none; -webkit-user-select: none; }
.fks-lbl { color: #e8edf2; font: bold 10px 'Helvetica Neue', Arial, sans-serif; letter-spacing: .3px; white-space: nowrap; height: 12px; }
.fks-knob { position: relative; width: 38px; height: 38px; border-radius: 50%; touch-action: none;
  background: radial-gradient(circle at 40% 35%, #4a5058, #1c1f23 70%); border: 2px solid #8d969f; box-shadow: 0 0 0 3px #22262b, 0 2px 4px #000; }
.fks-cell.on .fks-knob { border-color: #22e022; box-shadow: 0 0 0 3px #123a12, 0 0 6px #22e022; }
.fks-dn, .fks-up { position: absolute; top: 0; bottom: 0; width: 50%; display: flex; align-items: center; color: #cfd6dc; font-size: 15px; cursor: pointer; }
.fks-dn { left: 0; justify-content: flex-start; padding-left: 3px; border-radius: 19px 0 0 19px; }
.fks-up { right: 0; justify-content: flex-end; padding-right: 3px; border-radius: 0 19px 19px 0; }
.fks-dn:active, .fks-up:active { background: rgba(0, 200, 255, 0.22); }
.fks-push { position: absolute; left: 50%; top: 50%; width: 16px; height: 16px; margin: -8px 0 0 -8px; border-radius: 50%; z-index: 1;
  background: radial-gradient(circle at 40% 35%, #8b939b, #3a3f45); border: 1px solid #0a0a0a; cursor: pointer; }
.fks-push:active { background: #00b4e6; }
.fks-sq { width: 40px; height: 30px; margin-top: 4px; border: 2px solid #8d969f; border-radius: 3px; background: linear-gradient(#26292d, #121417); cursor: pointer; }
.fks-sq.framed { box-shadow: 0 0 0 3px #1a1d21, 0 0 0 4px #6b737b; }
.fks-sq:active { background: #00b4e6; }
.fks-sq.on { border-color: #22e022; background: linear-gradient(#1d4a1d, #0f2a0f); box-shadow: 0 0 6px #22e022; }
.fks-sq.arm { border-color: #ffffff; box-shadow: 0 0 5px #ffffffaa; }   /* NAVD CPL 무장(흰) — 조건에 들면 녹색으로 */
.fks-none { opacity: .45; cursor: default; pointer-events: none; }
.fks-val { color: var(--c-accent); font: bold 9px 'Helvetica Neue', Arial, sans-serif; height: 11px; }
.ctrl-sub-row {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 6px;
  padding: 3px 8px;
}
.ctrl-lbl { color: #bbb; font-size: 10px; letter-spacing: 0.5px; font-family: var(--f-ui); }

/* ── SIM 모드 버튼 ── 켜짐은 AFCS 계열과 구분되게 호박색. */
.sim-mode-btn {
  background: #111; border: 1px solid #333; color: #555;
  font-size: 11px; font-weight: bold; letter-spacing: 1px;
  min-width: 44px; padding: 5px 10px; cursor: pointer; border-radius: 3px;
  touch-action: manipulation; font-family: var(--f-ui);
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}
.sim-mode-btn.on {
  background: #2a1a00; border-color: #ffb74d; color: #ffcc66;
  box-shadow: 0 0 6px rgba(255,183,77,0.45);
}

/* ── NAV Source ── */
.nav-src-group { display: flex; flex-direction: column; align-items: center; gap: 1px; }
/* NAV SRC 와 RNP 는 한 덩어리로 붙여 둔다 — 사이가 벌어지면 다른 그룹처럼 보인다.
   튜닝 VOR 라벨(빈 줄일 때가 대부분)이 사이를 벌리던 자리도 같이 줄인다. */
.nav-src-group .nav-icao-lbl { margin-top: 0; min-height: 10px; line-height: 10px; }
.nav-src-group .rnp-lbl { margin-top: -1px; font-size: 9px; line-height: 10px; }
.nav-src-group .rnp-btns { margin-top: 1px; }
.nav-src-btns { display: flex; gap: 2px; }
.nav-src-btn {
  background: #1a1a2e; border: 1px solid #2a2a5a; color: #ccc;
  font-size: 11px; padding: 3px 6px; cursor: pointer; border-radius: 2px;
  touch-action: manipulation; white-space: nowrap;
  font-family: var(--f-ui);
}
.nav-src-btn.active { background: #0e1e3e; border-color: #4488ff; color: #fff; }
.nav-icao-sel {
  background: #0e1e2e; border: 1px solid #1a4a6a; color: #fff;
  font-size: 10px; padding: 1px 3px; border-radius: 2px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; width: 70px;
}
/* NAV1/NAV2 튜닝 VOR 표시 라벨(PFD NAV SRC 하단) */
.nav-icao-lbl {
  color: #44aaff; font-size: 10px; font-weight: bold; letter-spacing: 0.5px;
  text-align: center; margin-top: 1px; min-height: 12px; line-height: 12px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

/* ── RNP ── */
.rnp-btns { display: flex; gap: 2px; }
.rnp-btn {
  background: #1a2a1a; border: 1px solid #2a4a2a; color: #ccc;
  font-size: 11px; padding: 3px 5px; cursor: pointer; border-radius: 2px;
  touch-action: manipulation; font-family: var(--f-ui);
}
.rnp-btn.active { background: #0e2e0e; border-color: #44aa44; color: #fff; }

/* ── SIM SPD (배속) ── */
.simspd-group { display: flex; flex-direction: column; align-items: center; gap: 2px; }
/* ×1 ×2 / ×4 ×8 두 줄로 접는다 — 옆의 SUSP 와 높이를 맞추기 위해서다 */
.simspd-grid { display: grid; grid-template-columns: repeat(2, auto); gap: 2px; }
.simspd-btns { display: flex; gap: 2px; }
.simspd-btn {
  background: #2a1a2a; border: 1px solid #4a2a4a; color: #ccc;
  font-size: 11px; padding: 3px 5px; cursor: pointer; border-radius: 2px;
  touch-action: manipulation; font-family: var(--f-ui);
}
/* 실시간(×1)은 평상시라 눈에 띄지 않게, 빨라진 상태는 확실히 보이게 */
.simspd-btn.active { background: #2e0e2e; border-color: #cc66ff; color: #fff; }
#simspd-1.active { background: #1e1e1e; border-color: #666; color: #aaa; box-shadow: none; }
#simspd-2.active, #simspd-4.active, #simspd-8.active { box-shadow: 0 0 6px rgba(204,102,255,0.45); }

/* ── SUSP (시퀀싱 보류) ──
   켜져 있으면 활성 웨이포인트를 지나도 다음으로 넘어가지 않는다.
   배속과는 상관없는 기능이라 이름표(SUSP)를 따로 세우고, 버튼에는 'On' 만 적는다.
   켜짐/꺼짐은 AP 의 NAV·OBS 버튼과 같은 색으로 보인다(꺼지면 회색, 켜지면 녹색) —
   같은 뜻의 표시는 같은 색이어야 눈이 헷갈리지 않는다.
   홀딩·미스드어프로치에서 저절로 켜지면(auto) '자동' 을 덧붙여 구분한다. */
.susp-btn {
  background: #111; border: 1px solid #333; color: #555;
  font-size: 11px; font-weight: bold; letter-spacing: 1px;
  min-width: 46px; padding: 5px 10px; cursor: pointer; border-radius: 3px;
  touch-action: manipulation; font-family: var(--f-ui);
  transition: background 0.15s, border-color 0.15s, color 0.15s;
  line-height: 1.15;
}
.susp-btn:active { background: #0a1a0a; }
/* NAV·OBS 버튼(.obs-btn.on)과 같은 녹색 */
.susp-btn.on, .susp-btn.auto {
  background: #001a00; border-color: #00cc44; color: #00ee66;
  box-shadow: 0 0 6px rgba(0,200,68,0.45);
}
/* 저절로 걸린 것은 '자동' 을 덧붙여 손으로 켠 것과 구분한다 */
.susp-btn .susp-auto { display: block; font-size: 7px; letter-spacing: 0; opacity: 0.85; }

/* ── divider ── */
.ctrl-div { width: 1px; height: 34px; background: #2a2a2a; margin: 0 2px; }

/* ── Hover Page / GSPD / Trim ── */
/* 모드 토글 버튼 공통(HOVER PAGE·HOVER POS·CRHT·ALT HOLD) */
.hover-btn, .hover-pos-btn, .crht-btn, .alt-hold-btn {
  background: #1a1a1a; border: 1px solid #333; color: #555;
  font-size: 10px; font-weight: bold; padding: 3px 6px; cursor: pointer; border-radius: 2px;
  touch-action: manipulation; white-space: nowrap; font-family: var(--f-ui);
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}
.hover-btn:disabled, .hover-pos-btn:disabled {
  opacity: 0.35; cursor: not-allowed;
}
.hover-btn.on     { background: #1a0e2e; border-color: #cc66ff; color: #cc66ff; }
.hover-pos-btn.on { background: #2e2a0e; border-color: #ffcc00; color: #ffcc00;
                    box-shadow: 0 0 6px rgba(255,204,0,0.45); }
.crht-btn.on     { background: #0e2e1a; border-color: #44ff88; color: #44ff88;
                   box-shadow: 0 0 6px rgba(44,255,100,0.4); }
.alt-hold-btn.on { background: #0e1a2e; border-color: #00cfff; color: #00cfff;
                   box-shadow: 0 0 6px rgba(0,200,255,0.4); }
/* ALT HOLD 버튼 — 걸려 있으면 그 모드 색 */
#alt-hold-btn.on { background: #0e1a2e; border-color: #00cfff; color: #00cfff; box-shadow: 0 0 6px rgba(0,200,255,0.4); }
.tdown-btn.flash { background: #0e2e1a; border-color: #44ff88; color: #44ff88; }
.tdown-btn.on    { background: #0e2e1a; border-color: #44ff88; color: #44ff88; box-shadow: 0 0 6px rgba(44,255,100,0.4); }

.trim-group { display: flex; align-items: center; gap: 6px; }
.trim-pad {
  /* 좌측에 COLLECTIVE TRIM을 두기 위해 폭을 2/3로 (160 → 107px) */
  position: relative; width: 107px; height: 54px;
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  gap: 2px;
}
.trim-cell {
  background: #1a1a2a; border: 1px solid #333; color: #aaa;
  font-size: 14px; font-weight: bold; cursor: pointer; border-radius: 2px;
  touch-action: manipulation; display: flex; align-items: center; justify-content: center;
  user-select: none; -webkit-user-select: none;
  font-family: var(--f-ui);
  transition: background 0.1s;
}
.trim-cell:active { background: #2a2a4a; color: #fff; }
.trim-cell.disabled { opacity: 0.3; cursor: not-allowed; pointer-events: none; }
.trim-cell.tc-fwd { grid-column: 2; grid-row: 1; }
.trim-cell.tc-aft { grid-column: 2; grid-row: 2; }
.trim-cell.tc-l   { grid-column: 1; grid-row: 1 / span 2; }
.trim-cell.tc-r   { grid-column: 3; grid-row: 1 / span 2; }
/* 원형 모드 버튼 공통(FORCE TRIM·GSPD) — 실제 조종간 배치에 맞춘 자리 */
.force-trim-btn, .gspd-btn {
  width: 48px; height: 48px; border-radius: 50%;
  background: #1a1a1a; border: 2px solid #555; color: #888;
  font-size: 9px; font-weight: bold; cursor: pointer;
  touch-action: manipulation; user-select: none; -webkit-user-select: none;
  display: flex; align-items: center; justify-content: center; text-align: center; line-height: 1;
  font-family: var(--f-ui);
  transition: background 0.1s, border-color 0.1s, color 0.1s;
}
.force-trim-btn:active { background: #2a2a4a; }
.ftr-col { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.ga-btn { width: 40px; height: 22px; border-radius: 11px; background: #1a1a1a; border: 2px solid #555; color: #9aa4ae;
          font: bold 10px 'Helvetica Neue', Arial, sans-serif; cursor: pointer; touch-action: manipulation; padding: 0; }
.ga-btn:active { background: #1a2a1a; }
.ga-btn.on { border-color: var(--c-ok); color: var(--c-ok); box-shadow: 0 0 6px rgba(0,255,136,0.4); }
.force-trim-btn.active { border-color: #cc66ff; color: #cc66ff; }
.force-trim-btn.disabled { opacity: 0.3; cursor: not-allowed; pointer-events: none; }
.gspd-btn:active { background: #2a1a1e; }
.gspd-btn.on     { background: #2e0e1a; border-color: #ff6688; color: #ff8899;
                   box-shadow: 0 0 6px rgba(255,80,120,0.4); }

/* ── COLLECTIVE TRIM (파워 조작) ── */
/* 지금은 VS ▲▼와 같은 동작. 상위모드 해제 기능이 들어가면 파워(출력) 직접 제어로 확장한다. */
/* 조작부 이름표 공통(4-WAY TRIM · COLLECTIVE TRIM · ANTI-TORQUE PEDAL) */
.coll-lbl, .pedal-lbl, .trim-lbl {
  color: #7a8a99; font-size: 8px; font-weight: bold; letter-spacing: 0.3px;
  text-align: center; line-height: 1.1; white-space: nowrap;
  font-family: var(--f-ui);
}
/* 이름표가 붙는 조작부 3종은 같은 높이로 두고 이름표는 위, 본체는 아래에 붙인다.
   → 이름 줄과 조작부 아랫변이 각각 한 줄로 맞는다 */
.trim-padgroup, .coll-group, .pedal-group {
  display: flex; flex-direction: column; align-items: center;
  height: 74px; justify-content: space-between;
}
.coll-btns { display: flex; flex-direction: column; gap: 2px; }
.coll-btn {
  width: 34px; height: 25px; border-radius: 4px;
  background: #12181e; border: 2px solid #3a4a5a; color: #9fb4c4;
  font-size: 13px; font-weight: bold; cursor: pointer;
  touch-action: manipulation; user-select: none; -webkit-user-select: none;
  display: flex; align-items: center; justify-content: center;
  font-family: var(--f-ui);
}
.coll-btn:active { background: #1e3040; border-color: #4dd0e1; color: #4dd0e1; }

/* ── ANTI-TORQUE PEDAL (요 조작) ── */
.pedal-btns { display: flex; gap: 3px; }
.pedal-btn {
  width: 34px; height: 34px; border-radius: 6px;
  background: #12181e; border: 2px solid #3a4a5a; color: #9fb4c4;
  font-size: 14px; font-weight: bold; cursor: pointer;
  touch-action: manipulation; user-select: none; -webkit-user-select: none;
  display: flex; align-items: center; justify-content: center;
  font-family: var(--f-ui);
}
.pedal-btn:active { background: #1e3040; border-color: #4dd0e1; color: #4dd0e1; }

/* ── OBS button ── */
.obs-btn {
  background: #111; border: 1px solid #333; color: #555;
  font-size: 11px; font-weight: bold; padding: 5px 10px;
  border-radius: 3px; cursor: pointer; touch-action: manipulation;
  font-family: var(--f-ui);
  letter-spacing: 1px; transition: background 0.15s, border-color 0.15s, color 0.15s;
}
.obs-btn:active { background: #0a1a0a; }
.obs-btn.on {
  background: #001a00; border-color: #00cc44; color: #00ee66;
  box-shadow: 0 0 6px rgba(0,200,68,0.45);
}
/* GSPD 작동 중 — 조향 지령이 먹지 않는 상태. 켜짐 색은 유지하되 빗금으로 표시 */
.obs-btn.ap-inh {
  opacity: 0.45; border-style: dashed; box-shadow: none;
  background-image: repeating-linear-gradient(135deg,
    rgba(255,255,255,0.12) 0 3px, transparent 3px 6px);
}

/* ── Map area ── */
#map-wrap {
  position: relative; overflow: hidden;
  flex: 1;
}
/* 지도는 상단 80%, 하단 20%는 TERRAIN CUT 패널이 차지(겹침 없음) */
#map { width: 100%; height: 80%; transform-origin: center center; }
/* HDG↑ — 회전해도 모서리가 비지 않도록 '보이는 영역의 대각선' 을 한 변으로 하는
   정사각형으로 키운다(크기·위치는 JS 가 재서 넣는다). 확대(scale)가 아니라서
   축척이 그대로다. 넘치는 부분은 #map-wrap 이 잘라 낸다. */
#map.hdg-rot { position: absolute; }
#map-wrap { overflow: hidden; }
#map3d {
  position: absolute; top: 0; left: 0; right: 0; height: 80%;
  display: none; z-index: 800;   /* above Leaflet panes (~700), below top bars (1000) */
}
#map3d.active { display: block; }
/* 창 하나를 통째로 쓰는 3D — 지도 위에 겹치는 모드와 달리 창을 가득 채운다 */
#map3d-wrap { overflow: hidden; position: relative; }
#map3d.panel-3d {
  position: absolute; top: 0; left: 0; right: 0; bottom: 0;
  height: 100%; display: block; z-index: 1;
}
#map3d.panel-3d .maplibregl-ctrl-bottom-right { bottom: 10px; }
#map3d.panel-3d .vfr-scale { bottom: 10px; }
/* 확대·나침반 · 기울기 버튼은 축척(왼쪽 아래 · 축척은 bottom 62px 로 직접 놓인다 — 04-map.js) 바로 위 — 아래 #map3d 규칙 그대로 */
#ext-btn { display: none; position: absolute; top: 72px; right: 8px; z-index: 900; padding: 5px 10px; }
/* SIM 1인칭 — 화면 아래 가운데의 기수(높이 1/10 · 둘러보기를 하면 그만큼 비켜 간다) */
#sim-nose { display: none; position: absolute; left: 50%; bottom: 0; width: 34%; height: 10%;
            transform: translateX(-50%); z-index: 3; pointer-events: none; }
#sim-nose.show { display: block; }
#sim-nose svg { display: block; width: 100%; height: 100%; }
#ext-btn.show { display: block; }
#ext-btn.on { color: var(--c-accent); border-color: var(--c-accent); }
#fly3d-btn { position: absolute; top: 104px; right: 8px; z-index: 900; padding: 5px 10px; }
/* MG(Slaved)/DG 버튼 모양(.hdgref) — 3D 창 버튼은 없앴다(기종마다 제 패널에서 정한다). .hdgref-adj 는 다른 −/+ 묶음도 쓴다 */
.hdgref { position: absolute; right: 8px; z-index: 900; width: 86px;
          display: flex; flex-direction: column; gap: 3px; }
.hdgref .sim-btn { flex: none; }
.hdgref .hdgref-btn { padding: 5px 4px; }
.hdgref.dg .hdgref-btn { color: var(--c-caution); border-color: var(--c-caution); }
.hdgref-adj { display: flex; gap: 3px; }
.hdgref-adj .sim-btn { flex: 1; padding: 3px 0; font-size: 15px; line-height: 1; }
.hdgref-adj .sim-btn:disabled { opacity: 0.35; cursor: default; }
.hdgref-comp { display: none; padding: 2px 0; border-radius: 3px; text-align: center;
               background: rgba(0,0,0,0.75); color: var(--c-caution);
               font: bold 10px 'Helvetica Neue', Arial, sans-serif; }
.hdgref.dg .hdgref-comp { display: block; }
#snd-btn { position: absolute; top: 136px; right: 8px; z-index: 900; padding: 5px 10px; }
#pfdov-btn { position: absolute; top: 168px; right: 8px; z-index: 900; padding: 5px 10px; }
#rotor-3d { position: absolute; right: 8px; top: 310px; z-index: 900; width: 86px; display: flex; flex-direction: column; gap: 3px; }
#rotor-3d .sim-btn { flex: none; padding: 4px 2px; font-size: 11px; }
#rotor-3d .sim-btn.on { color: var(--c-ok2); border-color: var(--c-ok2); }
#rotor-3d .rotor-dir { display: flex; gap: 3px; }
#rotor-3d .rotor-dir .sim-btn { flex: 1; }
#rotor-3d .rotor-dir .sim-btn:disabled { opacity: 0.35; cursor: default; }
#rotor-3d .rc-opts { display: flex; flex-direction: column; gap: 2px; }
#rotor-3d .rc-opt { padding: 2px 2px; font-size: 9px; color: #777; }
#rotor-3d .rc-opt.on { color: var(--c-ok2); border-color: var(--c-ok2); }
#rotor-3d .rc-opt:disabled { opacity: 0.35; cursor: default; }
#ase-3d { display: flex; flex-direction: column; gap: 3px; }
#ctl3d #eng-3d.warn { color: var(--c-caution); border-color: var(--c-caution); }
#ctl3d #eng-3d.fail { color: #ff4040; border-color: #ff4040; }
#ase-3d .sim-btn.on { color: var(--c-ok2); border-color: var(--c-ok2); }
#ase-3d .ase-hf { padding: 2px 0; border: 1px solid #333; border-radius: 3px; text-align: center;
                  background: rgba(0,0,0,0.75); color: #555; font: bold 9px 'Helvetica Neue', Arial, sans-serif; }
#ase-3d .ase-hf.avail { color: #9aa4ae; border-color: #556; }
#ase-3d .ase-hf.on { color: var(--c-ok2); border-color: var(--c-ok2); }
#simmap-btn { position: absolute; right: 8px; top: 140px; width: 86px; z-index: 900; padding: 5px 4px; }
#map-wrap.map3d-on #simmap-btn { display: none; }
/* Cockpit Mode — SIM 은 늘 켜져 있다(07a-panels cockpitStart) · SIM ON/OFF 단추를 감춘다 */
html.ck-mode #sim3d-btn { display: none; }
.sim-side-btn.on { color: var(--c-ok2) !important; border-color: var(--c-ok2) !important; }
#ctl3d #solo-half-btn { position: static; transform: none; width: 100%; display: block; margin-top: 3px; padding: 5px 4px; font-size: 11px; }
/* 시작 자리 고르기(09a-start.js openStartPosPicker) — 활주로 그림 위 아홉 칸 */
.ui-dlg.start-pos { width: min(640px, 96vw); max-width: min(640px, 96vw); }
.start-pos-map { position: relative; height: 260px; margin: 4px 18px 12px; background: #0e141a; border: 1px solid #2a3440; border-radius: 6px; }
.start-pos-rwy { position: absolute; left: 22%; right: 22%; top: 50%; height: 44px; transform: translateY(-50%); background: #2b2f33;
                 border-left: 4px solid #e8eaec; border-right: 4px solid #e8eaec; display: flex; align-items: center; }
.start-pos-rwy .sp-cl { flex: 1; height: 0; border-top: 2px dashed #e8eaec; margin: 0 6px; }
.start-pos-rwy .sp-id { color: #e8eaec; font: bold 13px Arial, sans-serif; padding: 0 4px; }
.start-pos-btn { position: absolute; transform: translate(-50%, -50%); min-width: 62px; padding: 3px 8px; font: bold 11px Arial, sans-serif; display: flex; flex-direction: column; align-items: center; line-height: 1.1;
                 color: #fff; background: rgba(150, 20, 20, 0.85); border: 2px solid #ff4a3d; border-radius: 4px; cursor: pointer; z-index: 1; }
.start-pos-btn.air { background: rgba(20, 40, 70, 0.9); border-color: #4aa3ff; }
.start-pos-btn:hover { filter: brightness(1.3); }
.start-pos-btn .sp-n { font-size: 20px; letter-spacing: 1px; }
.start-pos-btn .sp-s { font-size: 11px; }
/* 출발 공항 고르기(09-cdu.js openStartAirportPicker) */
.ui-dlg.start-apt { width: min(560px, 94vw); max-width: min(560px, 94vw); }
.start-apt-sub { font-size: 12px; color: #9aa4ae; }
.start-apt-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 6px;
                  max-height: min(52vh, 420px); overflow-y: auto; margin: 0 18px 12px; }
.start-apt-btn { padding: 8px 6px; background: #10161d; border: 1px solid #2c3a48; color: #d6dde4;
                 border-radius: 6px; text-align: left; cursor: pointer; font-size: 13px; }
.start-apt-btn b { color: #7fd4ff; margin-right: 4px; }
.start-apt-btn:hover, .start-apt-btn:focus { border-color: #4aa8ff; background: #14212e; }
.start-apt-skip { padding: 7px 12px; }
/* 2D 위에 겹쳐 쓸 때는 지도 툴바 아래로 */
#map-wrap #q3d-btn { top: 48px; }
#map-wrap #ext-btn { top: 112px; }
#map-wrap #fly3d-btn { top: 144px; }
#map-wrap #snd-btn { top: 176px; }
#map-wrap #pfdov-btn { top: 208px; }
#map-wrap #rotor-3d { top: 350px; }

/* ── 3D 조작 버튼 묶음(#ctl3d) — 오른쪽 한 줄, 너비는 가장 넓은 버튼(MG (Slaved)·회전익 특성)에 맞춘다 ── */
#ctl3d { position: absolute; top: 8px; right: 8px; z-index: 900; width: 96px;
         display: flex; flex-direction: column; gap: 3px;
         max-height: calc(100% - 16px); box-sizing: border-box; }
#map-wrap #ctl3d { top: 48px; max-height: calc(100% - 56px); }
/* 창이 낮아 버튼이 아래로 넘치면 묶음 안에서 위아래로 밀어 올려 누른다(터치 · 휠) */
#ctl3d-body { display: flex; flex-direction: column; gap: 3px;
              flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden;
              overscroll-behavior: contain; -webkit-overflow-scrolling: touch; touch-action: pan-y;
              scrollbar-width: thin; }
#ctl3d-body > * { flex-shrink: 0; }
#ctl3d.collapsed #ctl3d-body { display: none; }
#ctl3d-tog { padding: 3px 4px; font-size: 11px; color: #9aa4ae; }
#ctl3d .sim-btn, #ctl3d .hdgref, #ctl3d #rotor-3d, #ctl3d #ase-3d {
  position: static !important; top: auto !important; right: auto !important;
  width: 100%; box-sizing: border-box; margin: 0; }
#ctl3d > #ctl3d-body > .sim-btn, #ctl3d-tog { padding: 5px 4px; text-align: center; }
#ctl3d .fcp-btn-row { display: flex; gap: 3px; }
#ctl3d .snd-vol-row { align-items: center; }
#ctl3d .snd-vol-row .sim-btn { flex: 0 0 26px; padding: 3px 0; font-size: 14px; line-height: 1; }
#snd-vol-v { flex: 1; text-align: center; font: bold 11px 'Helvetica Neue', Arial, sans-serif; color: #9aa4ae;
             background: rgba(0,0,0,0.75); border: 1px solid #333; border-radius: 3px; padding: 3px 0; }
#snd-vol.on #snd-vol-v { color: var(--c-ok2); border-color: var(--c-ok2); }
#ctl3d .fcp-btn-row .sim-btn { flex: 1; width: auto; padding: 5px 0; }
#ctl3d .fcp-btn-row .sim-btn.on { color: var(--c-caution); border-color: var(--c-caution); }
#ctl3d .fcp-btn-row .sim-btn.dim { opacity: 0.45; }
/* 3D 화면의 FCP — 왼쪽 아래 한 창 */
.fcp3d { display: none; position: absolute; bottom: 0; z-index: 802;   /* 크기는 04-map.js _fcpFit(너비 ≤ 1/2 · 높이 ≤ 45%) */
         background: rgba(10,12,15,0.92); border: 2px solid #1d232b; border-radius: 10px 10px 0 0;
         box-shadow: 0 0 10px rgba(0,0,0,0.6); overflow: hidden; box-sizing: border-box; }
.fcp3d.show { display: block; }
.fcp3d-l { left: 0; } .fcp3d-r { right: 0; }
.fcp3d .fcp3d-in { position: absolute; top: 0; bottom: auto; left: auto; right: auto; width: max-content; padding: 2px 4px; border-top: none; background: transparent; }
.fcp3d-l .fcp3d-in { left: 0; transform-origin: top left; }
.fcp3d-r .fcp3d-in { right: 0; transform-origin: top right; }
.fcp3d .ctrl-sub-row { flex-wrap: nowrap; }
.fcp3d .ctrl-sub-row > #pfd-sk { flex: 1 1 100%; min-width: 0; }   /* 소프트키 줄은 FCP 패널 폭에 맞춘다 */
#ctl3d #ckpit-btn { display: none; }
#ctl3d #ckpit-op { display: none; align-items: center; }
#ctl3d #ckpit-op.show { display: flex; }
#ctl3d #ckpit-op span { flex: 1.2; text-align: center; font: bold 11px Helvetica, Arial, sans-serif; color: #9fe8ff; }
#ctl3d #ckpit-btn.show { display: block; }
#ctl3d #ckpit-btn.on { color: var(--c-accent); border-color: var(--c-accent); }
/* 조종석 패널(15-heli3d.js) — 3D 지도 안에 겹친다(버튼 줄 아래). 바닥 쪽은 비어 땅이 보인다 */
#sim-ckpit { display: none; position: absolute; inset: 0; z-index: 4; pointer-events: none; }
#sim-ckpit.show { display: block; }
#sim-ckpit > svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; opacity: 0.45; }   /* 틀·구조는 반투명 — 스크린(canvas)만 또렷하다 */
#ck-heels { position: absolute; inset: 0; display: none; pointer-events: none; }   /* HEELS 등 — 조종석 테두리 녹색 띠(15-heli3d.js _ckHeelsSync) */
#ck-heels.on { display: block; }
#ck-heels svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
#ck-heels path { fill: none; stroke: #39ff6a; stroke-width: 7; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 0 6px #39ff6a) drop-shadow(0 0 14px rgba(57,255,106,0.7)); }
#sim-ckpit canvas.ck-scr { position: absolute; display: block; background: #000; }
#ctl3d #lconc-btn, #ctl3d #upperc-btn { display: none; }
#ctl3d #lconc-btn.show, #ctl3d #upperc-btn.show { display: block; }
#ctl3d #lconc-btn.on, #ctl3d #upperc-btn.on { color: var(--c-accent); border-color: var(--c-accent); }
/* 조종석 안의 작은 콘솔(상부 · 하부) — 누르면 크게 띄운다. 작은 콘솔 자체는 조작하지 않는다 */
#sim-ckpit { overflow: hidden; }
#sim-ckpit .ck-con { position: absolute; pointer-events: auto; cursor: zoom-in; overflow: hidden;
                     border: 1px solid #0a0b0c; border-radius: 3px; background: #15171a; }
#sim-ckpit .ck-con > * { pointer-events: none; }
/* CDU — 하부 콘솔 오른쪽 칸(작아도 그대로 누른다) */
/* 조종석 CDU(작은 칸 · 팝아웃) — #cdu-ov 를 칸에 꼭 맞춘다 */
.ck-con > #cdu-ov.ck-in, #ck-pop-host > #cdu-ov.ck-in { position: absolute; inset: 0; width: auto; height: auto; min-height: 0;
                     aspect-ratio: auto; border: 0; border-radius: 0; box-shadow: none; z-index: auto; }
/* 조종석 안 작은 CDU — CDU 를 제 크기(354×567)로 그린 뒤 통째로 줄인다(작은 칸에 맞춰 다시 배치하면 그림이 엉킨다).
   줄이는 배율 --ckk 는 15-heli3d.js 가 칸 너비로 정한다. 작은 칸은 누르면 팝아웃이라 그대로 조작하지는 않는다 */
.ck-con > #cdu-ov.ck-in { right: auto; bottom: auto; width: 354px; height: 567px; min-width: 0;
                          transform: scale(var(--ckk, 0.25)); transform-origin: 0 0; }
/* CDU 둘(흰수리 하부 콘솔 좌 · 우 · 15b-ckpit.js) — 쓰지 않는 쪽 칸은 떠날 때의 화면 그림(같은 배율) · 쓰는 쪽 칸은 녹색 테 */
.ck-con > .ck-cdu-snap { position: absolute; left: 0; top: 0; width: 354px; height: 567px; background: #000;
                         transform: scale(var(--ckk, 0.25)); transform-origin: 0 0; }
#sim-ckpit:not([data-side="L"]) #ck-mini-cdu.ck-cdu, #sim-ckpit[data-side="L"] #ck-mini-cduL { border-color: #3ddc84; }
/* 팝아웃 층 — 3D 지도 바로 뒤, 3D 지도 칸에 꼭 맞춘다(15-heli3d.js _ckLayer) */
/* 조종석 와이퍼(15-heli3d.js) — 밑동을 축으로 쓸어 움직인다. LOW 1.6초 · HI 0.9초 한 번 왕복 · WASH 는 LOW 로 쓸며 물이 나온다 */
#sim-ckpit .ck-wipe { transform-box: view-box; }
#ck-wipe-l { transform-origin: 742px 512px; }
#ck-wipe-r { transform-origin: 858px 512px; }
@keyframes ckWipeL { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-48deg); } }
@keyframes ckWipeR { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(48deg); } }
#sim-ckpit.wipe-low #ck-wipe-l, #sim-ckpit.wipe-wash #ck-wipe-l { animation: ckWipeL 1.6s ease-in-out infinite; }
#sim-ckpit.wipe-low #ck-wipe-r, #sim-ckpit.wipe-wash #ck-wipe-r { animation: ckWipeR 1.6s ease-in-out infinite; }
#sim-ckpit.wipe-hi #ck-wipe-l { animation: ckWipeL 0.9s ease-in-out infinite; }
#sim-ckpit.wipe-hi #ck-wipe-r { animation: ckWipeR 0.9s ease-in-out infinite; }
#sim-ckpit .ck-water { display: none; }
#sim-ckpit.wipe-wash .ck-water { display: inline; }
#sim-ckpit .ck-jet { stroke: #d8f1ff; stroke-width: 16; stroke-linecap: round; fill: none; opacity: 0.55;
                     stroke-dasharray: 4 10; animation: ckJet 0.4s linear infinite; }
#sim-ckpit .ck-drop { fill: #e6f6ff; animation: ckDrop 0.6s ease-out infinite; }
@keyframes ckJet { to { stroke-dashoffset: -28; } }
@keyframes ckDrop { 0% { opacity: 0.95; } 100% { opacity: 0.1; } }
#ck-layer { position: absolute; z-index: 960; pointer-events: none; }   /* 겹친 계기(#pfd-ov 950)보다 위 */
#ck-layer.ck-off { display: none; }
.ck-con > #ovhd-wrap, .ck-con > #povhd-wrap, .ck-con > #lcon-wrap, #ck-pop-host > .page-content:not(.page-hidden), #ck-pop-host > #pfd-wrap:not(.page-hidden) {
  display: block !important; position: absolute; inset: 0; width: auto; height: auto; }
.ck-con .ov-reset-btn, .ck-con .ov-zones-btn { display: none; }
/* 콘솔 팝아웃 — 3D 화면 가운데에 크게(버튼 줄은 가리지 않게) */
#ck-pop { display: none; position: absolute; z-index: 1; flex-direction: column; pointer-events: auto;
          background: #101214; border: 1px solid #3a3e43; border-radius: 6px; box-shadow: 0 4px 24px rgba(0,0,0,0.7); }
#ck-pop.show { display: flex; }
/* PFD 팝아웃 — 옆으로 편다: 계기는 왼쪽(HSI 까지), FCP 는 오른쪽 세로 칸(03-pfd.js pfdFcpSide) */
#pfd-wrap.fcp-side .ctrl-bar { left: auto; top: 0; bottom: auto; right: 0; width: 44%; max-height: 100%; overflow-y: auto;
                               border-top: 0; border-left: 1px solid #2a2a2a; }
/* PFD 팝아웃 — FCP 아래 남는 칸에 2D 지도(MAP 창 그대로 · 15-heli3d.js ckPopMapSync) — 지도만 남기고 위아래 버튼 줄은 감춘다 */
#ck-pop-mapslot { display: none; position: absolute; z-index: 25; overflow: hidden; background: #000; border-left: 1px solid #2a2a2a; border-top: 1px solid #2a2a2a; }
#ck-pop-mapslot.show { display: block; }
#ck-pop-mapslot > #map-wrap { display: block !important; position: absolute; inset: 0; width: auto; height: auto; }
#ck-pop-mapslot > #map-wrap > *:not(#map) { display: none !important; }
#ck-pop-mapslot > #map-wrap > #map { position: absolute; inset: 0; width: 100%; height: 100%; }
/* MFD 화면도 누르면 크게 띄운다 */
#sim-ckpit canvas.ck-scr { pointer-events: auto; cursor: zoom-in; }
#ck-pop .ck-pop-sz, #kg-pop .ck-pop-sz, #cn-yk-pop .ck-pop-sz { margin-left: auto; margin-right: 6px; display: flex; gap: 3px; }   /* 팝아웃 크기 − · + (15-heli3d.js ckPopScale) */
#ck-pop .ck-pop-sz .sim-btn, #kg-pop .ck-pop-sz .sim-btn, #cn-yk-pop .ck-pop-sz .sim-btn { padding: 1px 9px; min-width: 0; }
#ck-pop .ck-pop-bar { flex: none; display: flex; align-items: center; justify-content: space-between;
                      padding: 3px 6px 3px 10px; color: #cfd6dc; font: bold 12px Arial, sans-serif; letter-spacing: 1px; }
#ck-pop .ck-pop-bar .sim-btn { position: static; flex: none; width: auto !important; min-width: 0; padding: 2px 12px; }
#ck-pop-host { flex: 1; position: relative; min-height: 0; }
#ctl3d #ext-btn { display: none; }
#ctl3d #ext-btn.show { display: block; }
#ctl3d #extcam-3d { display: none; flex-direction: column; gap: 3px; width: 100%; }
#ctl3d #extcam-3d.show { display: flex; }
#extcam-3d .extcam-row { display: flex; gap: 3px; }
#ctl3d #extcam-3d .extcam-row .sim-btn { flex: 1; width: auto; padding: 4px 0; font-size: 11px; }
#extcam-info { text-align: center; font: bold 9px 'Helvetica Neue', Arial, sans-serif; color: var(--c-accent);
               background: rgba(0,0,0,0.7); border-radius: 3px; padding: 2px 0; }
/* SIM 이 켜지면 축척과 우하단 3D 확대·기울기 버튼을 감춘다 */
#map3d.sim3d .vfr-scale, #map3d.sim3d .maplibregl-ctrl-bottom-right,
#map3d.sim3d .maplibregl-ctrl-bottom-left, #map3d.sim3d #tilt-ctrl { display: none !important; }
/* 3D 를 지도 위에 겹쳐 쓰면 3D 쪽 버튼만 둔다 */
/* When 3D is on, hide the 2D Leaflet map so its panes never paint through */
#map-wrap.map3d-on #map { visibility: hidden; }
#layer-btn-3d { background: rgba(0,10,30,0.82); border: 1px solid #333; color: #aaa; }
#layer-btn-3d.active { background: rgba(0,30,80,0.92); border-color: #4488ff; color: #88ccff; box-shadow: 0 0 8px rgba(68,136,255,0.4); }
#follow-btn.active { background: rgba(60,30,0,0.92); border-color: #ffaa00; color: #ffcc44; box-shadow: 0 0 8px rgba(255,170,0,0.4); }
#tilt-ctrl {
  position: absolute; bottom: 118px; left: 48px; right: auto; z-index: 900;   /* 확대·나침반 버튼 오른쪽, 축척 위 */
  display: none; flex-direction: column; gap: 0;
}
#tilt-ctrl.active { display: flex; }
#tilt-ctrl button {
  width: 29px; height: 29px; background: #fff;
  border: 0; border-bottom: 1px solid #ddd; color: #333;
  font-size: 15px; line-height: 1; cursor: pointer; padding: 0;
}
#tilt-ctrl button:first-child { border-radius: 4px 4px 0 0; }
#tilt-ctrl button:last-child { border-radius: 0 0 4px 4px; border-bottom: 0; }
#tilt-ctrl button:hover { background: #f0f0f0; }
/* Lift the 3D zoom/tilt controls above the bottom SHIP/sim bar */
/* #map3d 는 높이 80%라 하단 가장자리가 이미 terrain-cut 위에 있음 → px만 올림 */
#map3d .maplibregl-ctrl-bottom-right { bottom: 44px; }
/* 좌하단: 축척(bottom 62px) 바로 위에 확대·나침반 버튼 */
#map3d .maplibregl-ctrl-bottom-left { bottom: 108px; }
/* 3D 축척(.vfr-scale)은 #map3d에 직접 절대배치(left:10px, bottom:62px).
   maplibre 기본값이 섞이지 않도록 박스 스타일을 2D와 동일하게 명시 */
#map3d .vfr-scale {
  box-shadow: none;
  background: rgba(0,0,0,0.65); padding: 4px 7px 3px; border-radius: 3px;
  display: inline-block;
}
/* 3D 모드: 우하단 FDR/REC 버튼을 zoom/tilt 컨트롤 위로 올려 겹침 방지 */
#map-wrap.map3d-on #fdr-btn-wrap { bottom: calc(20% + 175px); }
/* Dual-unit map scale bar (km + NM) */
.vfr-scale {
  background: rgba(0,0,0,0.65);
  padding: 4px 7px 3px;
  border-radius: 3px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  font-size: 10px;
  font-weight: bold;
  color: #fff;
  line-height: 1.5;
  pointer-events: none;
}
.vfr-scale-row { display: flex; align-items: center; gap: 5px; }
.vfr-scale-bar {
  height: 4px;
  border: 1px solid;
  border-top: none;
  flex-shrink: 0;
}
.vfr-scale-km  { border-color: #fff;    background: #fff; }
.vfr-scale-nm  { border-color: #00cfff; background: #00cfff; }
/* Push Leaflet bottom controls above the sim bar.
   #map 높이가 80%라 하단 가장자리가 이미 terrain-cut(하단 20%) 위에 있으므로
   bottom:0 기준 + margin 만 준다(20%를 또 더하면 축척이 좌표 위로 밀려 올라감). */
/* 좌하단 세로 순서: 축척 → 좌표(20%+44px) */
#map-wrap .leaflet-bottom.leaflet-left  { margin-bottom: 62px; bottom: 0; }
#map-wrap .leaflet-bottom.leaflet-right { margin-bottom: 44px; bottom: 0; }
/* ── Solo (single-screen) mode ── */
#solo-bar {
  position: fixed;
  top: 0; left: 0; right: 0;
  z-index: 3000;
  display: flex;
  background: rgba(0,0,0,0.88);
  border-bottom: 1px solid #333;
  height: calc(36px + env(safe-area-inset-top));
  padding-top: env(safe-area-inset-top);
  padding-left: env(safe-area-inset-left);
  padding-right: env(safe-area-inset-right);
  align-items: stretch;
}
#solo-bar button {
  flex: 1;
  background: transparent;
  border: none;
  border-right: 1px solid #222;
  color: #555;
  font-size: 11px;
  font-weight: bold;
  letter-spacing: 1px;
  cursor: pointer;
  touch-action: manipulation;
  transition: color 0.15s, background 0.15s;
}
#solo-bar button:last-child { border-right: none; }
#solo-bar button.solo-active {
  color: var(--c-ok);
  background: #081808;
  box-shadow: inset 0 -2px 0 var(--c-ok);
}
/* ✕(분할화면 복귀)는 우측 상단 끝에 배치 */
#solo-bar button.solo-exit {
  flex: 0 0 40px;
  color: #ff4444;
  font-size: 15px;
  font-weight: bold;
  border-left: 2px solid #ff4444;
  border-right: none;
  background: rgba(80,0,0,0.5);
}
#solo-bar button.solo-exit:hover { color: #fff; background: #aa0000; }
/* solo-bar tab colors (PFD/MAP/PLAN/CDU가 1~4번째, ✕는 마지막) */
#solo-bar button:nth-child(1)        { color: #5aaefd; }
#solo-bar button:nth-child(1).solo-active { color: #5aaefd; box-shadow: inset 0 -2px 0 #5aaefd; }
#solo-bar button:nth-child(2)        { color: var(--c-ok2); }
#solo-bar button:nth-child(2).solo-active { color: var(--c-ok2); box-shadow: inset 0 -2px 0 var(--c-ok2); }
#solo-bar button:nth-child(3)        { color: #ffaa33; }
#solo-bar button:nth-child(3).solo-active { color: #ffaa33; box-shadow: inset 0 -2px 0 #ffaa33; }
#solo-bar button:nth-child(4)        { color: #c084fc; }
#solo-bar button:nth-child(4).solo-active { color: #c084fc; box-shadow: inset 0 -2px 0 #c084fc; }
/* 전체화면(solo)에서는 상단 바를 모두 숨기고 계기가 화면을 꽉 채움
   (내비게이션은 하단 푸터 Home/Half/Plan 으로) */
body.solo-mode #app {
  position: fixed;
  top: env(safe-area-inset-top); bottom: 0; left: 0; right: 0;
}
/* solo 모드에서 패널 자체 탭바(page-tabs/left-tabs) 숨김 — solo-bar와 중복 */
body.solo-mode #page-tabs,
body.solo-mode #left-tabs { display: none !important; }
/* solo 전용 상단 스위처 바도 숨김(하단 푸터로 대체) */
body.solo-mode #solo-bar { display: none !important; }
/* 전체화면에서 MAP/PFD 등 하단 푸터가 없는 화면용 떠 있는 HALF 버튼 */
#solo-half-btn {
  display: none;
  position: fixed;
  top: calc(env(safe-area-inset-top) + 58px);   /* 상단 툴바(공역 등) 아래로 */
  right: calc(env(safe-area-inset-right) + 10px);
  z-index: 3500;
  background: rgba(10,15,22,0.92);
  border: 1px solid #4a90d9;
  border-radius: 7px;
  color: var(--c-link);
  font-family: var(--f-ui);
  font-size: 12px; font-weight: bold; letter-spacing: 1px;
  padding: 7px 12px;
  cursor: pointer; touch-action: manipulation;
  box-shadow: 0 2px 6px rgba(0,0,0,0.5);
}
#solo-half-btn:active { background: #1a3a5a; color: #fff; }
body.solo-mode #solo-half-btn.show { display: block; }
/* 3D 단독 — 오른쪽 위는 3D 버튼(화질·EXT·FLY·SOUND·MG/DG) 자리라 위 가운데에 띄운다 */
body.solo-mode #solo-half-btn.show.m3d { top: calc(env(safe-area-inset-top) + 8px); right: auto; left: 50%; transform: translateX(-50%); }
/* Solo mode: one panel fills everything */
body.solo-mode #left-panel,
body.solo-mode #right-panel {
  display: none;
}
body.solo-mode #panel-divider { display: none; }
/* 3분할이 기본이므로 단독 화면에서는 가운데 창과 두 번째 경계선도 접는다 */
body.solo-mode #mid-panel,
body.solo-mode #app.triple #mid-panel,
body.solo-mode #divider-2,
body.solo-mode #app.triple #divider-2 { display: none; }
/* 3분할은 창 폭을 #app.triple #left-panel 처럼 세게 지정한다. 단독 화면에서는
   남은 한 창이 전부를 차지해야 하므로 여기서 그보다 세게 다시 잡는다. */
body.solo-mode #app.triple #left-panel,
body.solo-mode #app.triple #mid-panel,
body.solo-mode #app.triple #right-panel { flex: 1 1 0 !important; width: 100% !important; }
body.solo-mode .solo-panel-visible {
  display: flex !important;
  flex-direction: column;
  width: 100% !important;
  height: 100% !important;
  flex: 1 !important;
}

/* ── 지도 중앙 십자마크 ──
   지도(#map)는 높이 80%(하단 20%는 terrain-cut)이므로 지도의 실제 세로 중앙은
   맵랩의 40% 지점이다. leafMap.getCenter()(좌표 표시 기준)와 일치하도록 top:40%. */
#map-crosshair {
  position: absolute; left: 50%; top: 40%;
  width: 0; height: 0; z-index: 500; pointer-events: none;   /* 마커 페인(600)보다 아래 → 헬기 아이콘이 위에 표시 */
}
#map-crosshair .ch-h, #map-crosshair .ch-v {
  position: absolute; background: #ff1744;
  box-shadow: 0 0 2px rgba(0,0,0,0.8);
}
#map-crosshair .ch-h { left: -11px; top: -1px; width: 22px; height: 2px; }
#map-crosshair .ch-v { left: -1px; top: -11px; width: 2px; height: 22px; }
/* ── 중앙 좌표 표시 (좌하단 최하단: 축척 → 좌표) ── */
#center-coord {
  position: absolute; bottom: calc(20% + 44px); left: 10px; z-index: 1100;
  background: rgba(0,0,0,0.72); border: 1px solid #444; border-radius: 4px;
  padding: 3px 7px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  font-size: 10px; font-weight: bold; line-height: 1.4; color: #ffd54f; white-space: nowrap;
  pointer-events: none;
}
/* REC · FDR — Leaflet 줌 위(오른쪽 아래) · 둘 다 📋 강평을 연다(28-debrief.js · 단순화 3 — REC 빨강 = 적는 중 · FDR = GPX/KML 열기) */
#fdr-btn-wrap {
  position: absolute; bottom: calc(20% + 120px); right: 10px; z-index: 1000;
}
#rec-btn, #fdr-btn {
  display: block; width: 36px;
  background: rgba(20,20,20,0.88); border: 1px solid #444; border-radius: 4px;
  color: #ccc; font-size: 10px; font-weight: bold; font-family: var(--f-ui);
  padding: 6px 2px; text-align: center; cursor: pointer;
  transition: background 0.2s, border-color 0.2s, color 0.2s;
}
#rec-btn { margin-bottom: 4px; }
#fdr-btn:hover    { background: rgba(0,30,60,0.92); border-color: #4488ff; color: #88ccff; }
#rec-btn:hover  { background: rgba(60,0,0,0.92); border-color: #ff4444; color: #ff8888; }
#rec-btn.active { background: rgba(90,0,0,0.92); border-color: #ff4444; color: #ff6666; }   /* 비행 중에는 늘 적으므로 깜빡이지 않는다 */
/* ── Map top button bar ── */
/* 3D 화면에 겹쳐 띄우는 계기 — 3D 화면 왼쪽 위(가로 1/4 · 높이 3/5). 좁은 창에서는 읽을 만큼은
   키우되(가로 300px) 오른쪽 3D 버튼 줄(화질·FLY·SOUND·계기·MG/DG)은 가리지 않는다.
   FCP 없이 계기만 — 비행에 몰입하도록. 3D 창의 '계기' 버튼으로 켜고 끈다(07-sim.js pfdOverlayDraw).
   지도를 끌거나 확대하는 손이 막히지 않게 눌림은 3D 지도로 흘려보낸다 */
#pfd-ov { display: none; position: absolute; left: 8px; top: 46px; width: 25%; height: 60%;
          min-width: min(300px, calc(100% - 120px)); min-height: min(360px, 85%);
          z-index: 950; background: #000; border: 1px solid #333; border-radius: 4px;
          overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.6); pointer-events: none; }
#pfd-ov.show { display: block; }
/* Bell 206 무게 · 연료(25-b206panel.js b206WbOpen) */
#wb-wrap { display: none; position: fixed; inset: 0; z-index: 30001; background: rgba(0,0,0,0.5); align-items: center; justify-content: center; }
#wb-wrap .wb-box { width: min(380px, 94vw); background: var(--c-panel); border: 1px solid var(--c-line); border-radius: 8px; padding: 0 0 10px; color: var(--c-text); font-size: 14px; }
#wb-wrap .wb-bar { display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; background: #1b2731; border-radius: 8px 8px 0 0; margin-bottom: 6px; }
#wb-wrap .sim-btn { width: auto; flex: none; padding: 4px 12px; margin: 0; }
#wb-wrap label { display: flex; align-items: center; gap: 8px; padding: 4px 12px; }
#wb-wrap label span { flex: 1; } #wb-wrap label em { font-style: normal; color: var(--c-muted); width: 92px; font-size: 12px; }
#wb-wrap input { width: 90px; background: #0b1218; color: #fff; border: 1px solid var(--c-line); border-radius: 4px; padding: 4px 6px; font-size: 14px; text-align: right; }
#wb-wrap .wb-sum { padding: 8px 12px; } #wb-wrap .wb-sum .over { color: var(--c-warn); }
#wb-wrap .wb-cg { margin-top: 4px; } #wb-wrap .wb-hv { margin-top: 6px; font-size: 13px; }
#wb-wrap .wb-cgbar { position: relative; height: 10px; margin-top: 4px; background: #3a1a1a; border-radius: 3px; }
#wb-wrap .wb-cgbar i { position: absolute; top: 0; bottom: 0; background: #2e7d32; border-radius: 3px; }
#wb-wrap .wb-cgbar b { position: absolute; top: -3px; width: 3px; height: 16px; margin-left: -1px; background: #fff; } #wb-wrap .wb-cgbar b.over { background: var(--c-warn); }
#wb-wrap .wb-btns { display: flex; justify-content: flex-end; gap: 8px; padding: 0 12px; }
/* 환경(29-env.js) — 시간대 · 시정 · 비 · NVG */
html.env-dusk .maplibregl-canvas { filter: brightness(0.62) sepia(0.25) saturate(0.9); }
html.env-night .maplibregl-canvas { filter: brightness(0.22) saturate(0.5) contrast(1.1); }
html.env-night.env-moon .maplibregl-canvas { filter: brightness(0.32) saturate(0.45) contrast(1.05); }   /* 달빛 — 바다 · 수평선이 엷게 */
html.env-night.env-bh:not(.env-nvg) .maplibregl-canvas { filter: brightness(0.1) saturate(0.3) contrast(0.9); }   /* 18 블랙홀 — 바다가 하늘만큼 검다 */
html.env-nvg .maplibregl-canvas { filter: grayscale(1) brightness(var(--nvg-b, 1.5)) contrast(1.25) sepia(1) hue-rotate(55deg) saturate(3.5) !important; }   /* --nvg-b — 달빛 · 도시 불빛만큼(29c-sky.js) */
.env-rain { display: none; position: absolute; inset: 0; pointer-events: none; z-index: 2;
  background-image: repeating-linear-gradient(105deg, rgba(200,215,230,0.0) 0 9px, rgba(200,215,230,0.35) 9px 10px, rgba(200,215,230,0) 10px 23px);
  background-size: 200px 200px; animation: env-rain 0.35s linear infinite; }
#map3d .env-fx { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1; }
#map3d .env-sky { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1; }
/* NVG — 관 시야(40° 둥근 시야 · 3D 지도의 세로 시야 ≈ 37° 라 화면 높이만큼) · 알갱이(scintillation) · 불빛 번짐.
   조종석 계기(#sim-ckpit z 4)는 고글 아래로 보므로 그 밑(z 3)에 깐다 */
#map3d .env-nvg { display: none; position: absolute; inset: 0; pointer-events: none; z-index: 3;
  background: radial-gradient(circle closest-side at 50% 50%, rgba(0,0,0,0) 86%, rgba(0,8,0,0.82) 97%, #000 100%); }
#map3d .env-nvg::after { content: ''; position: absolute; inset: 0; opacity: var(--nvg-grain, 0.22); mix-blend-mode: screen;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.55  0 0 0 0 1  0 0 0 0 0.5  0 0 0 1.6 -0.55'/></filter><rect width='160' height='160' filter='url(%23n)'/></svg>");
  animation: env-nvg-grain 0.5s steps(5) infinite; }
@keyframes env-nvg-grain { 0% { background-position: 0 0; } 20% { background-position: -37px 23px; } 40% { background-position: 51px -61px; } 60% { background-position: -83px -17px; } 80% { background-position: 29px 77px; } 100% { background-position: 0 0; } }
html.env-nvg #map3d .env-nvg { display: block; }
html.env-nvg #map3d .env-fx { filter: grayscale(1) sepia(1) hue-rotate(55deg) saturate(3) brightness(1.35); }
#map3d .env-cloud { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 1; opacity: 0; background: radial-gradient(ellipse at 50% 40%, #e8ecef 0%, #c9d0d6 60%, #b3bcc4 100%); }
html.env-night #map3d .env-cloud { background: #10141a; } html.env-dusk #map3d .env-cloud { background: #5a5560; }
html.env-rain1 .env-rain, html.env-rain2 .env-rain { display: none; }   /* 비는 캔버스(.env-precip · 29-env.js envPrecipStep)가 그린다 */
#map3d .env-precip { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 2; }
#map3d .env-cloud::before, #map3d .env-cloud::after { content: ''; position: absolute; inset: -20%; pointer-events: none; opacity: calc(0.35 + 0.5 * var(--cl-deep, 0));
  background: radial-gradient(ellipse 40% 25% at 30% 40%, rgba(255,255,255,0.55), transparent 70%), radial-gradient(ellipse 35% 22% at 70% 60%, rgba(220,226,232,0.6), transparent 70%), radial-gradient(ellipse 50% 30% at 50% 80%, rgba(240,244,248,0.5), transparent 70%);
  animation: env-wisp 9s linear infinite; }
#map3d .env-cloud::after { animation-duration: 14s; animation-direction: reverse; transform: scale(1.3); }
html.env-night #map3d .env-cloud::before, html.env-night #map3d .env-cloud::after { opacity: 0.15; }
@keyframes env-wisp { from { transform: translate(-6%, 2%) scale(1.1); } 50% { transform: translate(6%, -2%) scale(1.25); } to { transform: translate(-6%, 2%) scale(1.1); } }
@keyframes env-rain { from { background-position: 0 0; } to { background-position: -50px 200px; } }
#env-wrap { display: none; position: fixed; inset: 0; z-index: 30001; background: rgba(0,0,0,0.45); align-items: center; justify-content: center; }
#env-wrap .env-box { width: min(560px, 96vw); max-height: 94vh; max-height: 94dvh; display: flex; flex-direction: column; background: var(--c-panel); border: 1px solid var(--c-line); border-radius: 8px; padding-bottom: 10px; color: var(--c-text); font-size: 14px; }
#env-wrap .env-bar, #env-wrap .env-tabs { flex: none; }
#env-wrap .env-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; touch-action: pan-y; }
#env-wrap .env-tabs { display: flex; flex-wrap: wrap; gap: 4px; padding: 0 10px 8px; border-bottom: 1px solid var(--c-line); margin-bottom: 4px; }
#env-wrap .env-tabs .sim-btn { flex: 1 1 auto; padding: 7px 8px; font-size: var(--fs-md); }
@media (max-height: 520px) { #env-wrap .env-bar { padding: 4px 10px; margin-bottom: 4px; } #env-wrap .env-tabs { padding-bottom: 5px; } #env-wrap .env-tabs .sim-btn { padding: 4px 6px; } #env-wrap .env-row { padding: 3px 12px; } #env-wrap .env-note { padding-top: 3px; } }
#env-wrap .env-bar { display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; background: #1b2731; border-radius: 8px 8px 0 0; margin-bottom: 6px; }
#env-wrap .env-row { display: flex; align-items: center; gap: 8px; padding: 5px 12px; }
#env-wrap .env-row > span { width: 72px; flex: none; color: var(--c-muted); } #env-wrap .env-row > div { display: flex; flex-wrap: wrap; gap: 4px; }
#env-wrap .sim-btn { width: auto; flex: none; padding: 4px 10px; margin: 0; } #env-wrap .sim-btn.on { border-color: var(--c-accent); color: var(--c-accent); }
#env-wrap .env-note { padding: 6px 12px 0; color: var(--c-muted); font-size: 12px; }
/* 훈련 보강 4(33-train4.js) — 브라운아웃 · 도구 메뉴 · 설정 · 다른 기기 연결 · 교통 표식 */
#map3d .env-dust { position: absolute; inset: 0; pointer-events: none; z-index: 2; opacity: 0;
  background: radial-gradient(circle at 30% 70%, rgba(255,255,255,0.25) 0 12%, transparent 30%), radial-gradient(circle at 70% 40%, rgba(255,255,255,0.2) 0 10%, transparent 28%), #c8a76a;
  background-size: 220px 220px, 300px 300px, auto; animation: env-dust 1.6s linear infinite; }
#map3d .env-dust.snow { background-color: #eef1f4; }
#map3d .env-dust.spray { background-color: rgba(214,232,240,0.88);   /* 바다 물보라(하강풍) — 수면에서 일어 아래(턱 유리 · 발밑)가 먼저 짙다 */
  -webkit-mask-image: linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.8) 40%, #000 70%); mask-image: linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.8) 40%, #000 70%); }
@keyframes env-dust { from { background-position: 0 0, 0 0, 0 0; } to { background-position: 220px -60px, -300px 80px, 0 0; } }
/* 훈련 단추(시나리오 · 환경 · 강평 · 교관 화면 · 설정 · 도움말)는 🧰 도구 하나로 모은다 —
   지도 창 아래 단추 줄에 늘어놓으니 칸이 모자라 손톱만 하게 찌그러져 보이지 않았다. 낱 단추는 남겨 두되(검사 · 바로가기) 감춘다 */
.tools-btn { display: inline-block; }
/* 3D 버튼 줄 정리 — 화질은 🧰 도구 메뉴 안으로(33-train4.js TOOLS_LIVE) · 회전익 특성의 효과 하나하나는 단추로 두지 않는다(기능은 그대로 · 로터 회전방향 CW · CCW 는 남긴다) */
#ctl3d #q3d-btn, #rotor-3d .rc-opts { display: none; }
/* 🪟 패널 — 누르면 펼쳐 PFD(계기) · LowerC · UpperC · CDU · MAP · FCP(15-heli3d.js togglePanelGroup) */
#panel-grp-body { display: none; padding-left: 6px; border-left: 2px solid #3a6ea5; margin: 2px 0 4px; }
#panel-grp.open #panel-grp-body { display: block; }
#panel-grp.open #panelgrp-btn { background: #12304d; border-color: #4aa3ff; color: #fff; }
#map-scn-btn, #map-env-btn, #map-dbf-btn, #map-help-btn, #map-set-btn, #scn3d-btn, #env3d-btn, #dbf3d-btn { display: none; }
#map-tools-btn { flex: none !important; min-width: 64px; padding-left: 8px; padding-right: 8px; white-space: nowrap; }
#tools-menu { display: none; position: fixed; z-index: 30003; background: var(--c-panel); border: 1px solid var(--c-line); border-radius: 8px; padding: 6px; box-shadow: 0 6px 18px rgba(0,0,0,0.5);
  max-height: calc(100vh - 12px); max-height: calc(100dvh - 12px); overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; touch-action: pan-y; }
#tools-menu .sim-btn { display: block; width: 100%; margin: 3px 0; text-align: left; padding: 8px 12px; font-size: 14px; }
#set-wrap, #diag-wrap, #tileprep-wrap, #iimc-wrap, #bingo-wrap, #radio-wrap, #pm-wrap, #spat-wrap, #drop-wrap, #sqr-wrap, #rd-wrap, #hums-wrap { display: none; position: fixed; inset: 0; z-index: 30002; background: rgba(0,0,0,0.45); align-items: center; justify-content: center; }
#sqr-wrap .spat-box, #rd-wrap .spat-box, #drop-wrap .spat-box, #spat-wrap .spat-box, #set-wrap .set-box, #diag-wrap .set-box, #tileprep-wrap .set-box, #iimc-wrap .set-box, #bingo-wrap .set-box, #radio-wrap .set-box, #pm-wrap .set-box, #hums-wrap .set-box { width: min(520px, 96vw); max-height: 88vh; overflow-y: auto; background: var(--c-panel); border: 1px solid var(--c-line); border-radius: 8px; color: var(--c-text); font-size: 14px; padding-bottom: 10px; }
.set-box .set-bar { display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; background: #1b2731; margin-bottom: 4px; }
.set-box .set-row { display: flex; align-items: center; gap: 8px; padding: 5px 12px; } .set-box .set-row > span { width: 150px; flex: none; color: var(--c-muted); }
.set-box .set-row > div { display: flex; flex-wrap: wrap; gap: 4px; flex: 1; align-items: center; } .set-box .set-sum { color: var(--c-muted); font-size: 12px; margin-left: 6px; } .set-box .sim-btn { width: auto; flex: none; padding: 4px 10px; margin: 0; }
.set-box .sim-btn.on { border-color: var(--c-accent); color: var(--c-accent); } .set-box .set-note { padding: 6px 12px; color: var(--c-muted); font-size: 12px; }
.npxtab { border-collapse: collapse; margin: 4px 12px; font-size: 12px; } .npxtab th { color: var(--c-muted); font-weight: normal; padding: 2px 4px; text-align: left; }   /* 21 NPX 채널표(22-npx138.js) */
.npxtab td { padding: 2px 3px; } .npxtab tr.on td { background: rgba(80,160,255,0.12); } .npxtab input { background: #111; color: #e8ecef; border: 1px solid #444; border-radius: 3px; padding: 2px 4px; font-family: monospace; }
.set-box select { flex: 1; min-width: 0; max-width: 100%; background: #0b1218; color: #fff; border: 1px solid var(--c-line); border-radius: 4px; padding: 5px 6px; font-size: 13px; }
.set-box input[type=text] { flex: 1; min-width: 0; background: #0b1218; color: #fff; border: 1px solid var(--c-line); border-radius: 4px; padding: 5px 8px; font-size: 14px; }
.set-box textarea { width: 100%; height: 70px; background: #0b1218; color: #cfe; border: 1px solid var(--c-line); border-radius: 4px; font: 11px monospace; }
.tfc-mk { pointer-events: none; }
/* QR 찍는 카메라(33-train4.js qrScan — 설정 옮기기 · 기기 분리) */
.rtc-cam { width: min(360px, 86vw); border-radius: 6px; background: #000; }
/* 태블릿 세로 — 조종석의 컬렉티브 · 사이클릭 큰 창도 화면 폭 안에 */
@media (orientation: portrait) { #kg-pop, #cn-yk-pop, #b206-coll-pop { max-width: calc(100vw - 130px); } }
/* 시나리오(30-scenario.js) */
#scn-wrap { display: none; position: fixed; inset: 0; z-index: 30001; background: rgba(0,0,0,0.45); align-items: center; justify-content: center; }
#scn-wrap .scn-box { width: min(560px, 96vw); max-height: 86vh; display: flex; flex-direction: column; background: var(--c-panel); border: 1px solid var(--c-line); border-radius: 8px; color: var(--c-text); font-size: 14px; }
#scn-wrap .scn-bar { display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; background: #1b2731; border-radius: 8px 8px 0 0; }
#scn-wrap .sim-btn { width: auto; flex: none; padding: 4px 10px; margin: 0; } #scn-wrap .sim-btn.on { border-color: var(--c-accent); color: var(--c-accent); }
#scn-wrap .scn-new, #scn-wrap .scn-io { display: flex; gap: 6px; padding: 8px 10px; }
#scn-wrap .scn-new input { flex: 1; min-width: 0; background: #0b1218; color: #fff; border: 1px solid var(--c-line); border-radius: 4px; padding: 5px 8px; font-size: 14px; }
#scn-wrap .scn-list { flex: 1; overflow-y: auto; padding: 0 10px; }
#scn-wrap .scn-item { display: flex; align-items: center; gap: 6px; padding: 6px 0; border-bottom: 1px solid #22313d; }
#scn-wrap .scn-item > div { flex: 1; min-width: 0; } #scn-wrap .scn-item small { display: block; color: var(--c-muted); font-size: 11px; }
#scn-wrap .scn-empty { color: var(--c-muted); padding: 10px 0; }
/* 🚨 비상절차(교관) — 30-scenario.js SCN_EMG(화재 · 소화 · 송전선 · 케이블) */
#scn-wrap .scn-emg { padding: 8px 10px 10px; border-top: 1px solid #22313d; }
#scn-wrap .scn-emg > b { display: block; color: #ffb000; font-size: 13px; margin-bottom: 6px; }
#scn-wrap .scn-emg > div { display: flex; flex-wrap: wrap; gap: 6px; }
/* 비행 강평(28-debrief.js) */
#dbf-wrap { display: none; position: fixed; inset: 0; z-index: 30000; background: rgba(0,0,0,0.55); align-items: center; justify-content: center; }
#dbf-wrap .dbf-box { width: min(1200px, 96vw); height: min(820px, 94vh); background: var(--c-panel); border: 1px solid var(--c-line); border-radius: 8px; display: flex; flex-direction: column; color: var(--c-text); font-size: 13px; overflow: hidden; }
#dbf-wrap .dbf-bar { display: flex; align-items: center; gap: 6px; padding: 6px 8px; background: #1b2731; flex-wrap: wrap; }
#dbf-wrap .dbf-bar b { margin-right: auto; font-size: 15px; }
#dbf-wrap .sim-btn { width: auto; flex: none; padding: 4px 10px; margin: 0; }
#dbf-wrap .sim-btn.on { border-color: var(--c-accent); color: var(--c-accent); }
#dbf-wrap .dbf-sum { display: flex; flex-wrap: wrap; gap: 4px 14px; padding: 6px 10px; border-bottom: 1px solid #22313d; }
#dbf-wrap .dbf-sum em { font-style: normal; color: var(--c-muted); margin-right: 4px; } #dbf-wrap .dbf-sum .warn { color: var(--c-caution); }
#dbf-wrap .dbf-main { flex: 1; display: flex; min-height: 0; gap: 6px; padding: 6px; }
#dbf-wrap .dbf-trk { flex: 1 1 40%; min-width: 0; height: 100%; border-radius: 4px; }
#dbf-wrap .dbf-chart { flex: 1 1 60%; min-width: 0; height: 100%; border-radius: 4px; touch-action: none; cursor: crosshair; }
#dbf-wrap .dbf-ctl { display: flex; align-items: center; gap: 6px; padding: 0 8px; }
#dbf-wrap .dbf-rng { flex: 1; }
#dbf-wrap .dbf-bot { display: flex; gap: 8px; padding: 6px 8px 8px; height: 120px; }
#dbf-wrap .dbf-read { flex: 1 1 50%; line-height: 1.6; } #dbf-wrap .dbf-read .dbf-m { color: var(--c-muted); }
#dbf-wrap .dbf-side { flex: 1 1 50%; display: flex; flex-direction: column; min-height: 0; }
#dbf-wrap .dbf-tabs { display: flex; gap: 4px; margin-bottom: 3px; } #dbf-wrap .dbf-tabs .sim-btn { padding: 2px 10px; }
#dbf-wrap .dbf-ev, #dbf-wrap .dbf-gr { flex: 1; overflow-y: auto; background: #0b1218; border-radius: 4px; padding: 4px 6px; }
#dbf-wrap .gr-t { border-collapse: collapse; width: 100%; font-size: 12px; } #dbf-wrap .gr-t th, #dbf-wrap .gr-t td { padding: 1px 4px; text-align: center; }
#dbf-wrap .gr-t td:first-child { text-align: left; } #dbf-wrap .gr-t input[type=number] { width: 58px; background: var(--c-panel); color: #fff; border: 1px solid var(--c-line); border-radius: 3px; font-size: 12px; }
#dbf-wrap .gr-t .ok { color: #7dff3a; } #dbf-wrap .gr-t .bad { color: var(--c-warn); } #dbf-wrap .gr-sum { margin-top: 4px; font-size: 14px; }
#dbf-wrap .gr-우수 { color: #7dff3a; } #dbf-wrap .gr-만족 { color: #4fc3f7; } #dbf-wrap .gr-보통 { color: var(--c-caution); } #dbf-wrap .gr-미흡 { color: var(--c-warn); }
#dbf-list { display: none; position: fixed; inset: 0; z-index: 30002; background: rgba(0,0,0,0.45); align-items: center; justify-content: center; }
#dbf-list .dbf-lbox { width: min(520px, 94vw); max-height: 80vh; overflow-y: auto; background: var(--c-panel); border: 1px solid var(--c-line); border-radius: 8px; color: var(--c-text); }
#dbf-list .dbf-bar { display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; background: #1b2731; }
#dbf-list .sim-btn { width: auto; flex: none; padding: 4px 10px; margin: 0; }
#dbf-list .dbf-litem { display: flex; align-items: center; gap: 6px; padding: 8px 10px; border-bottom: 1px solid #22313d; }
#dbf-list .dbf-litem > div { flex: 1; min-width: 0; } #dbf-list small { display: block; color: var(--c-muted); font-size: 11px; }
#dbf-mini { display: none; position: fixed; left: 50%; bottom: 12px; transform: translateX(-50%); z-index: 30000; gap: 6px; align-items: center; padding: 6px 10px;
  background: rgba(18,26,33,0.92); border: 1px solid var(--c-line); border-radius: 8px; color: var(--c-text); font-size: 13px; width: min(720px, 94vw); }
#dbf-mini .sim-btn { width: auto; flex: none; padding: 3px 8px; margin: 0; } #dbf-mini input { flex: 1; min-width: 60px; }
#dbf-mini { width: min(940px, 96vw); flex-wrap: wrap; } #dbf-mini .rp-bar { position: relative; flex: 1; min-width: 120px; display: flex; } #dbf-mini .rp-bar input { width: 100%; }
#dbf-mini .rp-marks { position: absolute; left: 8px; right: 8px; top: -3px; height: 6px; pointer-events: none; }
#dbf-mini .rp-mk { position: absolute; width: 2px; height: 8px; background: #8fd3ff; transform: translateX(-1px); } #dbf-mini .rp-mk.warn { background: var(--c-caution); } #dbf-mini .rp-mk.err { background: var(--c-warn); }
#dbf-mini .rp-seg { position: absolute; top: 2px; height: 3px; background: rgba(120,255,160,0.55); }
#dbf-mini .rp-ev { position: absolute; left: 50%; bottom: 100%; transform: translateX(-50%); margin-bottom: 6px; padding: 3px 10px; border-radius: 6px; background: rgba(18,26,33,0.92); border: 1px solid var(--c-line); white-space: nowrap; opacity: 0; transition: opacity .3s; pointer-events: none; }
#dbf-mini .rp-ev.show { opacity: 1; } #dbf-mini .rp-ev.warn { color: var(--c-caution); } #dbf-mini .rp-ev.err { color: var(--c-warn); }
#dbf-mini .sim-btn.on { background: #2e7d32; }
#dbf-wrap .dbf-ev div { cursor: pointer; padding: 1px 0; } #dbf-wrap .dbf-ev .warn { color: var(--c-caution); } #dbf-wrap .dbf-ev .err { color: var(--c-warn); }
#dbf-wrap .dbf-ev .cur { background: #22384a; }
@media (max-width: 700px) { #dbf-wrap .dbf-main { flex-direction: column; } #dbf-wrap .dbf-bot { flex-direction: column; height: 200px; } }
`;
  (document.head || document.documentElement).appendChild(st);
})();
// (이어지는 꾸밈은 js/00-style-a.js · js/00-style-b.js · js/00-style-c.js — 파일이 커서 나눴다 · 효율 19)
