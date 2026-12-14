// 00-style-a.js — 앱 화면 꾸밈(CSS) 1b 조각(00-style.js 가 120KB 에 가까워 뒤쪽을 덜었다). 00-style.js 바로 뒤 · 00-style-b.js 앞에
//   같은 <style id="app-style"> 에 이어 붙인다(꾸밈의 차례는 예전과 같다 — 00-style.js 끝에 있던 것을 그대로 옮겼다):
//   흰수리 · Bell 206 컬렉티브 큰 창 · 3D 단독 화면의 CDU · MAP 칸 · 화면 조종간 · 시야 판 · 화면 잠금 · 측정자 · 지명 검색 ·
//   INHIBIT · SHIP 메뉴 · 공역 · 지형 · VNAV 경보 띠 · GPS 상태창 · 진단 기록 · 새 버전 띠 · 지도 단추줄 · T-CUT
// 고칠 때: 아래 CSS 안에 역따옴표(`) · 역빗금 · '${' 를 쓰지 않는다(00-style.js 와 같다).
(function () {
  const st = document.getElementById('app-style');
  const css = String.raw`/* 흰수리 컬렉티브 · 사이클릭(35-kuhgrip.js) — 조종석의 작은 그림 · 누르면 큰 창(#ck-layer 위) */
#sim-ckpit .kg-mini > svg { pointer-events: none; }
#kg-pop, #cn-yk-pop { display: none; position: absolute; z-index: 2; flex-direction: column; pointer-events: auto; background: #101214;
  border: 1px solid #3a3e43; border-radius: 6px; box-shadow: 0 4px 24px rgba(0,0,0,0.7); }
#kg-pop .kgp-bar, #cn-yk-pop .kgp-bar { height: 26px; flex: none; display: flex; align-items: center; justify-content: space-between; padding: 0 4px 0 10px;
  color: #cfd6dc; font: bold 12px Arial, sans-serif; letter-spacing: 1px; border-bottom: 1px solid #2a2e33; }
#kg-pop .kgp-x, #cn-yk-pop .kgp-x { width: 34px !important; min-width: 0; flex: none; padding: 2px 0; margin: 0; }
#kg-pop-body, #cn-yk-pop-body { flex: 1; min-height: 0; padding: 4px; touch-action: none; user-select: none; -webkit-user-select: none; }
/* Bell 206 컬렉티브 큰 창(27-b206coll.js) — 다른 팝아웃처럼 #ck-layer 위 */
#b206-coll-pop { display: none; position: absolute; z-index: 2; flex-direction: column; pointer-events: auto; background: #101214;
  border: 1px solid #3a3e43; border-radius: 6px; box-shadow: 0 4px 24px rgba(0,0,0,0.7); }
#b206-coll-pop .bcp-bar { height: 26px; flex: none; display: flex; align-items: center; justify-content: space-between; padding: 0 4px 0 10px;
  color: #cfd6dc; font: bold 12px Arial, sans-serif; letter-spacing: 1px; border-bottom: 1px solid #2a2e33; }
#b206-coll-pop .bcp-x { width: 34px !important; min-width: 0; flex: none; padding: 2px 0; margin: 0; }
#b206-coll-pop .bcp-wb { width: auto !important; min-width: 0; flex: none; margin: 0 0 0 auto; padding: 2px 6px; font-size: 10px; }
#b206-coll-pop .bcp-fail { width: auto !important; min-width: 0; flex: none; margin: 0 4px 0 4px; padding: 2px 6px; font-size: 10px; color: #ff8a80; border-color: #7a2a2a; }
#b206-coll-pop-body { flex: 1; min-height: 0; padding: 4px; touch-action: none; }
/* Bell 206 — 겹친 계기는 다섯 계기 판(25-b206panel.js b206OverlayDraw) · 판이 살짝 비친다 */
html.ac-cn235 #pfd-ov, html.ac-b206 #pfd-ov { background: transparent; border: 0; box-shadow: none; min-height: 0; min-width: min(260px, calc(100% - 120px)); }
#pfd-ov canvas { display: block; width: 100%; height: 100%; }
/* 3D 가 제 창(3D 탭 · 3D 단독) — 툴바가 없으므로 위에 붙인다 */
#map3d-wrap > #pfd-ov { top: 8px; }
/* 3D 단독 화면의 CDU — 3D 버튼 줄(오른쪽 8px · 너비 96px) 바로 왼쪽, 높이는 계기 칸과 같고 너비는 CDU 비율 */
#cdu-ov { display: none; position: absolute; right: 112px; top: 8px; height: 60%; width: auto;
          aspect-ratio: 354 / 567;                 /* 높이만 계기 칸에 맞추고 너비는 CDU 비율대로 — 좌우 빈 여백 없이 */
          min-height: min(380px, 85%);
          z-index: 950; background: #000; border: 1px solid #333; border-radius: 4px;
          overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.6); }
#cdu-ov.show { display: block; }
#cdu-ov > #cdu-wrap, #cdu-ov > #cdu-wrap.page-hidden,
#cdu-ov > #fp-wrap, #cdu-ov > #fp-wrap.page-hidden { display: block !important; position: absolute; inset: 0; width: auto; height: auto; }
#ctl3d #cduov-btn.on { color: var(--c-accent); border-color: var(--c-accent); }
/* 3D 단독 화면의 MAP — 계기 칸과 같은 크기, CDU 칸(또는 3D 버튼 줄) 바로 왼쪽(자리는 07-sim.js 가 잰다) */
#map-ov { display: none; position: absolute; right: 112px; top: 8px; width: 25%; height: 60%;
          min-width: min(300px, calc(100% - 120px)); min-height: min(360px, 85%);
          z-index: 950; background: #000; border: 1px solid #333; border-radius: 4px;
          overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.6); }
#map-ov.show { display: block; }
#map-ov > #map-wrap, #map-ov > #map-wrap.page-hidden { display: block !important; position: absolute; inset: 0; width: auto; height: auto; }
#ctl3d #mapov-btn.on { color: var(--c-accent); border-color: var(--c-accent); }
#ctl3d #vstick-btn.on { color: var(--c-caution); border-color: var(--c-caution); }
#ctl3d #vstick-btn.dim { opacity: 0.45; }
#ctl3d #gyro-btn.on, #ctl3d #gyro-align-btn.on { color: var(--c-caution); border-color: var(--c-caution); }
#ctl3d #gyro-btn.dim { opacity: 0.45; }
/* 화면 조종간 — 오른쪽 아래(너비 1/3) */
#vstick { display: none; position: absolute; right: 0; bottom: 0; width: calc((100% - 18px) / 3);
          height: max(calc(100% * 2 / 9), 170px); z-index: 803; box-sizing: border-box; padding: 10px 12px 8px;
          background: rgba(10,12,15,0.82); border: 2px solid #1d232b; border-radius: 10px 10px 0 0;
          gap: 12px; align-items: stretch; touch-action: none; user-select: none; -webkit-user-select: none; }
#vstick.show { display: flex; }
/* 조종간이 떠 있으면 오른쪽 3D 버튼 줄은 그 위에서 끝나고 스크롤된다 */
#map3d.vstick-on #ctl3d { max-height: calc(100% - max(calc(100% * 2 / 9), 170px) - 24px); }
/* 컬렉티브 — 왼쪽 아래 끝 */
#vstick-coll { display: none; position: absolute; left: 0; bottom: 0; width: 84px; height: max(calc(100% * 2 / 9), 170px);
               z-index: 803; box-sizing: border-box; padding: 10px 10px 8px; background: rgba(10,12,15,0.82);
               border: 2px solid #1d232b; border-radius: 10px 10px 0 0; touch-action: none; user-select: none; -webkit-user-select: none; }
#vstick-coll.show { display: flex; }
#vstick-coll .vs-coll { flex: 1 1 auto; }
/* 조종간이 떠 있으면 FCP 창은 컬렉티브 오른쪽으로 비킨다 */
#map3d.vstick-on .fcp3d-l { left: 88px; }
#vstick .vs-track, #vstick .vs-cyc, #vstick-coll .vs-track { position: relative; background: #11161c; border: 1px solid #2f3a46; border-radius: 8px; touch-action: none; }
#vstick .vs-left { flex: 1 1 auto; display: flex; flex-direction: column; justify-content: center; gap: 8px; min-width: 0; }
#vstick .vs-ped { flex: 0 0 auto; height: 34px; }
/* 시야 판 — 사이클릭처럼 둥근 판(끌어 간 쪽으로 고개를 돌린다 · 놓으면 정면) */
#vstick .vs-look { position: relative; flex: 1 1 0; min-height: 0; align-self: center; aspect-ratio: 1; max-width: 100%;
                   background: #11161c; border: 1px solid #2f3a46; border-radius: 50%; touch-action: none; }
#vstick .vs-look .vs-knob { width: 22px; height: 22px; background: #9fe8ff; }
#vstick .vs-look.held .vs-knob { background: var(--c-caution); }
#vstick .vs-cyc { flex: 0 0 auto; aspect-ratio: 1; height: 100%; border-radius: 50%; }
#vstick .vs-ring { position: absolute; inset: 22%; border: 1px dashed #2f3a46; border-radius: 50%; pointer-events: none; }
#vstick .vs-knob, #vstick-coll .vs-knob { position: absolute; width: 18px; height: 18px; border-radius: 50%; background: #9aa4ae;
                   border: 2px solid #e8edf2; box-sizing: border-box; pointer-events: none; }
#vstick-coll .vs-coll .vs-knob { left: calc(50% - 9px); width: 18px; border-radius: 4px; }
#vstick .vs-ped .vs-knob { top: calc(50% - 9px); }
#vstick .vs-cyc .vs-knob { width: 28px; height: 28px; background: var(--c-accent); }
#vstick .held .vs-knob, #vstick-coll .held .vs-knob { background: var(--c-caution); }
#vstick .vs-lbl, #vstick-coll .vs-lbl { position: absolute; left: 0; right: 0; bottom: -2px; text-align: center; font: 600 9px Helvetica, Arial, sans-serif;
                  color: #8a96a3; pointer-events: none; }
#vstick-coll .vs-coll .vs-lbl { bottom: auto; top: 2px; font-size: 8px; }
#ctl3d #mapov-btn.dim { opacity: 0.45; }
#ctl3d #cduov-btn.dim { opacity: 0.45; }
#map-top-bar {
  position: absolute; top: 8px; left: 8px; right: 8px; z-index: 1000;
  display: flex; gap: 4px;
}
#map-top-bar button {
  flex: 1; min-width: 0;
  background: rgba(20,20,20,0.88); border: 1px solid #444; color: #fff;
  font-family: var(--f-ui); font-size: 11px; font-weight: bold;
  padding: 7px 2px; border-radius: 5px; cursor: pointer;
  touch-action: manipulation; text-align: center;
  transition: background 0.2s, border-color 0.2s, color 0.2s;
}
#orient-btn.hdg-up {
  background: rgba(40,20,0,0.92); border-color: #ff8844; color: #ffaa66;
  box-shadow: 0 0 8px rgba(255,136,68,0.4);
}
#layer-btn.sat {
  background: rgba(0,20,60,0.92); border-color: #4488ff; color: #88ccff;
  box-shadow: 0 0 8px rgba(68,136,255,0.4);
}
/* MAP 상단 FULL/HALF 토글 버튼 — 눈에 띄는 노랑, 폭은 콤팩트 */
#map-full-btn {
  flex: 0 0 auto; min-width: 58px;
  border-color: #b8860b; color: #facc15;
}
#map-full-btn:active { background: rgba(40,32,0,0.92); }
/* ── 화면 터치 잠금 ── */
#lock-btn.locked { background: rgba(60,45,0,0.92); border-color: #ffaa00; color: #ffcc44; }
#lock-overlay {
  display: none;
  position: fixed; inset: 0; z-index: 99999;
  background: rgba(0,0,0,0.12);
  flex-direction: column; align-items: center; justify-content: flex-end;
  padding-bottom: calc(env(safe-area-inset-bottom) + 26px);
  touch-action: none; -webkit-user-select: none; user-select: none;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}
#lock-overlay.on { display: flex; }
#lock-badge {
  position: absolute; top: calc(env(safe-area-inset-top) + 10px); left: 50%; transform: translateX(-50%);
  background: rgba(10,10,14,0.9); border: 1px solid #ffaa00; border-radius: 6px;
  color: #ffcc44; font-size: 12px; font-weight: bold; letter-spacing: 1px; padding: 5px 14px;
}
#lock-unlock {
  position: relative; overflow: hidden;
  width: 210px; height: 46px; border-radius: 23px;
  background: rgba(10,10,14,0.92); border: 1.5px solid #ffaa00;
  display: flex; align-items: center; justify-content: center;
  color: #ffcc44; font-size: 13px; font-weight: bold; letter-spacing: 1px;
  box-shadow: 0 3px 10px rgba(0,0,0,0.6);
}
#lock-unlock-fill {
  position: absolute; left: 0; top: 0; bottom: 0; width: 0%;
  background: rgba(255,170,0,0.28); transition: width 0.08s linear;
}
#lock-unlock-txt { position: relative; z-index: 1; pointer-events: none; }
/* 거리·방위 측정자(Ruler) */
#map-ruler-btn { flex: 0 0 auto; min-width: 40px; font-size: 14px; padding: 5px 2px; }
#map-ruler-btn.ruler-active {
  background: rgba(60,45,0,0.92); border-color: #ffd54f; color: #ffd54f;
  box-shadow: 0 0 8px rgba(255,213,79,0.4);
}
#ruler-readout {
  display: none;
  position: absolute; top: 46px; left: 8px; z-index: 1260;
  background: rgba(8,10,14,0.94); border: 1px solid #ffd54f; border-radius: 6px;
  padding: 7px 9px; min-width: 168px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}
#ruler-readout .rr-row { display: flex; justify-content: space-between; gap: 10px; font-size: 11px; padding: 2px 0; }
#ruler-readout .rr-lbl { color: #8a9aa8; }
#ruler-readout .rr-val { color: #ffd54f; font-weight: bold; }
#ruler-readout .rr-btns { display: flex; gap: 5px; margin-top: 6px; }
#ruler-readout .rr-btns button {
  flex: 1; background: rgba(25,25,25,0.9); border: 1px solid #444; border-radius: 4px;
  color: #cfe; font-size: 10px; font-weight: bold; padding: 5px 0; cursor: pointer;
}
#notam-btn.active {
  background: rgba(40,25,0,0.92); border-color: #ff9800; color: #ffb74d;
  box-shadow: 0 0 8px rgba(255,152,0,0.4);
}
#fix-btn.active {
  background: rgba(0,35,40,0.92); border-color: #26c6da; color: #4dd0e1;
  box-shadow: 0 0 8px rgba(38,198,218,0.4);
}
#awy-btn.active {
  background: rgba(20,35,0,0.92); border-color: #8bc34a; color: #aed581;
  box-shadow: 0 0 8px rgba(139,195,74,0.4);
}
#aspc-btn.active {
  background: rgba(35,20,40,0.92); border-color: #ba68c8; color: #ce93d8;
  box-shadow: 0 0 8px rgba(186,104,200,0.4);
}
#aspc-panel {
  display: none;
  position: absolute; top: 44px; right: 8px; z-index: 1100;
  width: 290px; max-height: 62%; overflow-y: auto;
  background: rgba(8,8,14,0.94); border: 1px solid #ba68c8; border-radius: 8px;
  padding: 8px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; -webkit-overflow-scrolling: touch;
}
#aspc-panel.open { display: block; }
#fix-panel {
  display: none;
  position: absolute; top: 44px; right: 8px; z-index: 1100;
  width: 240px; max-height: 62%; overflow-y: auto;
  background: rgba(6,14,16,0.94); border: 1px solid #26c6da; border-radius: 8px;
  padding: 8px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  -webkit-overflow-scrolling: touch;
}
#fix-panel.open { display: block; }
#fix-panel label {
  display: flex; align-items: center; gap: 6px; color: #cfe8ec; font-size: 10px;
  padding: 5px 3px; border-bottom: 1px solid #14343a; cursor: pointer;
}
#fix-panel .fixp-hdr { color:#4dd0e1; font-size:9px; font-weight:bold; letter-spacing:0.5px; padding:2px 3px 5px; }
#awy-panel {
  display: none;
  position: absolute; top: 44px; right: 8px; z-index: 1100;
  width: 210px; background: rgba(8,14,8,0.94);
  border: 1px solid #8bc34a; border-radius: 8px; padding: 8px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}
#awy-panel.open { display: block; }
#pp-menu {
  display: none;
  position: absolute; top: 44px; z-index: 1200;
  background: rgba(8,8,14,0.95); border: 1px solid var(--c-ok); border-radius: 6px;
  padding: 4px; flex-direction: column; gap: 4px;
}
#pp-menu.open { display: flex; }
/* ── 주소·지명 검색 패널 ── */
#geo-panel {
  display: none; position: absolute; top: 80px; left: 8px; z-index: 1200;
  width: min(340px, calc(100% - 16px));
  background: rgba(5,10,16,0.97); border: 1.5px solid #2a5a7a; border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.85);
}
#geo-panel.open { display: block; }
#geo-panel-hdr {
  color: #00cfff; font-size: 12px; font-weight: bold; letter-spacing: 1px;
  border-bottom: 1px solid #14324a; padding: 7px 10px 6px; position: relative;
}
#geo-close { position: absolute; right: 8px; top: 5px; color: #8a97a5; cursor: pointer; font-size: 13px; }
#geo-panel-body { padding: 8px; display: flex; flex-direction: column; gap: 7px; }
#geo-row { display: flex; gap: 5px; }
#geo-q {
  flex: 1; min-width: 0; background: #0a1116; border: 1px solid #2a3a4a; border-radius: 4px;
  color: #cdd6df; font-size: 12px; padding: 7px 8px;
}
#geo-go {
  flex: 0 0 auto; background: #0a1620; border: 1px solid #2a5a7a; border-radius: 4px;
  color: #00cfff; font-size: 11px; font-weight: bold; padding: 7px 12px; cursor: pointer;
}
#geo-list { display: flex; flex-direction: column; gap: 4px; max-height: 260px; overflow-y: auto; }
.geo-item {
  background: #0a1116; border: 1px solid #1e2630; border-radius: 4px;
  padding: 6px 8px; cursor: pointer;
}
.geo-item:active { border-color: #00cfff; }
.geo-item b { color: #cdd6df; font-size: 11px; font-weight: bold; display: block; }
.geo-item span { color: #6a7784; font-size: 9px; line-height: 1.35; display: block; margin-top: 1px; }
#geo-msg { color: #8a97a5; font-size: 10px; padding: 4px 2px; }
#geo-note { color: #4a5563; font-size: 9px; line-height: 1.45; }
#pp-menu button {
  background: rgba(20,20,20,0.9); border: 1px solid #444; border-radius: 4px;
  color: #cfe; font-size: 11px; font-weight: bold; padding: 7px 12px;
  cursor: pointer; white-space: nowrap; text-align: left;
}
#pp-menu button:active { border-color: var(--c-ok); color: var(--c-ok); }
.aspc-grp {
  color: #ce93d8; font-size: 10px; font-weight: bold; letter-spacing: 1px;
  border-bottom: 1px solid #2a1a30; padding: 6px 2px 3px; margin-top: 2px;
  display: flex; justify-content: space-between; align-items: center;
}
.aspc-grp span {
  cursor: pointer; color: #aaa; font-size: 9px;
  border: 1px solid #555; border-radius: 4px;
  padding: 2px 8px; margin-left: 4px;
  background: rgba(255,255,255,0.05);
}
.aspc-grp span:active { background: rgba(186,104,200,0.25); border-color: #ba68c8; color: #fff; }
.aspc-item {
  display: flex; align-items: center; gap: 6px; padding: 4px 2px;
  color: #ccc; font-size: 10px; cursor: pointer; user-select: none;
}
.aspc-item input { accent-color: #ba68c8; margin: 0; }
/* ── 경보 INHIBIT 메뉴 ── */
#inhib-menu {
  display: none;
  position: absolute; bottom: calc(20% + 40px); left: 8px; z-index: 1250;
  background: rgba(8,8,14,0.95); border: 1px solid #ffaa00; border-radius: 6px;
  padding: 5px; flex-direction: column; gap: 4px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}
#map-wrap.tcut-off #inhib-menu { bottom: 40px; }
#inhib-menu.open { display: flex; }
#inhib-menu button {
  background: rgba(20,20,20,0.9); border: 1px solid #444; border-radius: 4px;
  color: #cfe; font-size: 11px; font-weight: bold; padding: 7px 12px;
  cursor: pointer; white-space: nowrap; text-align: left;
  display: flex; justify-content: space-between; gap: 12px;
}
#inhib-menu button span { color: var(--c-ok2); }
#inhib-menu button.inhibited { border-color: #ffaa00; }
#inhib-menu button.inhibited span { color: #ffaa00; }
#inhib-btn.inhib-active { background: rgba(60,45,0,0.92); border-color: #ffaa00; color: #ffcc44; }
/* ── SHIP 선택 메뉴(INHIBIT식) ── */
#ship-menu {
  display: none;
  position: absolute; bottom: calc(20% + 40px); left: 8px; z-index: 1250;
  background: rgba(8,8,14,0.95); border: 1px solid var(--c-link); border-radius: 6px;
  padding: 5px; flex-direction: column; gap: 4px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}
#map-wrap.tcut-off #ship-menu { bottom: 40px; }
#ship-menu.open { display: flex; }
/* 3D 창의 SHIP — 3D 가 제 창을 쓸 때만 보인다(2D 위에 겹쳐 쓸 때는 지도 아래 막대의 SHIP 을 쓴다).
   메뉴·설정창은 이 창으로 옮겨 와 열린다(shipUiHome). */
#ship3d-btn { display: none; position: absolute; top: 8px; left: 8px; z-index: 900; padding: 5px 10px; }
#map3d.panel-3d #ship3d-btn { display: block; }
/* 3D 창 — 확장 메뉴처럼 펼친다: 오른쪽 버튼 묶음 | 그 왼쪽에 SHIP 메뉴 | 다시 그 왼쪽에 SHIP CONTROL(설정창).
   버튼 묶음(폭 96 + 여백 8)과 겹치지 않는다 */
#map3d #ship-menu { top: 40px; bottom: auto; left: auto; right: 112px; width: 100px; }
#map3d #ship-panel { top: 40px; right: 220px; bottom: auto; }
#map-wrap #map3d #ship-menu, #map-wrap #map3d #ship-panel { top: 80px; }
#ship-menu button {
  background: rgba(20,20,20,0.9); border: 1px solid #444; border-radius: 4px;
  color: #cfe; font-size: 11px; font-weight: bold; padding: 7px 12px;
  cursor: pointer; white-space: nowrap; text-align: left;
  display: flex; justify-content: space-between; gap: 12px;
}
#ship-menu button span { color: #888; }
#ship-menu button.on { border-color: #33cc55; }
#ship-menu button.on span { color: #4ade80; }

/* ── 공역 접근/진입 경보 배너 ── */
#aspc-alert {
  display: none;
  position: absolute; top: 46px; left: 50%; transform: translateX(-50%);
  z-index: 1300; max-width: 86%;
  padding: 6px 14px; border-radius: 6px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  font-size: 12px; font-weight: bold; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  pointer-events: none;
}
#aspc-alert.near { display: block; background: rgba(60,45,0,0.92); border: 1px solid #ffaa00; color: #ffcc44; }
#aspc-alert.inside { display: block; background: rgba(70,0,0,0.94); border: 1px solid #ff3322; color: #ff7766; animation: aspcBlink 1s step-end infinite; }
@keyframes aspcBlink { 50% { opacity: 0.45; } }
/* ── 지형 접근 경고(T-CUT 기반) ── */
#terrain-alert {
  display: none;
  position: absolute; top: 78px; left: 50%; transform: translateX(-50%);
  z-index: 1300; padding: 5px 16px; border-radius: 6px;
  background: rgba(70,0,0,0.94); border: 1px solid #ff3322; color: #ff7766;
  font-family: var(--f-ui); font-size: 13px; font-weight: bold;
  letter-spacing: 2px; pointer-events: none;
  animation: aspcBlink 1s step-end infinite;
}
#terrain-alert.on { display: block; }
/* ── VNAV 강하 알림 ── */
#vnav-alert {
  display: none;
  position: absolute; top: 110px; left: 50%; transform: translateX(-50%);
  z-index: 1300; padding: 5px 16px; border-radius: 6px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  font-size: 12px; font-weight: bold; letter-spacing: 1px; white-space: nowrap; pointer-events: none;
}
#vnav-alert.pre   { display: block; background: rgba(60,45,0,0.92); border: 1px solid #ffaa00; color: #ffd24d; }
#vnav-alert.begin { display: block; background: rgba(50,0,50,0.94); border: 1px solid #ff4dd2; color: #ff9de8; animation: aspcBlink 1s step-end infinite; }

/* GPS 상태창: 하단 좌표창(#center-coord, left:10px) 오른쪽에 나란히 배치 */
#gps-status {
  position: absolute; bottom: calc(20% + 44px); left: 235px; z-index: 1100;
  background: rgba(0,20,0,0.80); border: 1px solid #226622; color: #00cc66;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; font-size: 9px;
  padding: 3px 7px; border-radius: 3px; display: none;
  text-align: left; line-height: 1.5; white-space: nowrap;
}
#map-wrap.tcut-off #gps-status { bottom: 44px; }
#wind-btn.wind-active {
  background: rgba(0,30,20,0.92); border-color: #44cc88; color: #88ffcc;
  box-shadow: 0 0 8px rgba(68,204,136,0.4);
}

#map-sim-bar {
  position: absolute; bottom: 20%; left: 0; right: 0; z-index: 1000;
  display: flex; gap: 3px; padding: 5px 6px;
  background: rgba(0,0,0,0.82); border-top: 1px solid #2a2a2a;
}
/* 심바로 옮긴 지도 버튼들의 활성 스타일이 sim-btn 그라데이션 위에서도 보이게 */
#map-sim-bar #layer-btn.sat {
  background: rgba(0,20,60,0.92); border-color: #4488ff; color: #88ccff;
}
#map-sim-bar .sim-btn { flex: 1; }

/* 진단 기록(34-infra.js) */
#diag-wrap .diag-box { width: min(680px, 96vw); }
#tileprep-wrap .tp-area { display: inline-flex; gap: 2px; } #tileprep-wrap .tp-none, #radio-wrap .tp-none { color: var(--c-muted); }
#iimc-wrap .set-box, #radio-wrap .set-box { width: min(620px, 96vw); } #iimc-wrap .gr-t { border-collapse: collapse; width: calc(100% - 24px); margin: 6px 12px; font-size: 13px; }
#iimc-wrap .gr-t th, #iimc-wrap .gr-t td { padding: 3px 6px; border-bottom: 1px solid #26323c; text-align: left; } #iimc-wrap .gr-sum { padding: 6px 12px; font-size: 15px; }
#iimc-wrap .ok, #bingo-wrap .ok, #radio-wrap .ok { color: #7dff3a; } #iimc-wrap .bad, #bingo-wrap .bad, #radio-wrap .bad { color: var(--c-warn); } #bingo-wrap .warn { color: var(--c-caution); }
#iimc-wrap .gr-우수 { color: #7dff3a; } #iimc-wrap .gr-만족 { color: #4fc3f7; } #iimc-wrap .gr-보통 { color: var(--c-caution); } #iimc-wrap .gr-미흡, #iimc-wrap .gr-불만족 { color: var(--c-warn); }
#iimc-wrap .sim-btn.on, #bingo-wrap .sim-btn.on, #radio-wrap .sim-btn.on { background: #1d5a7a; color: #fff; }
#radio-wrap textarea { width: 100%; background: #0d1318; color: var(--c-text); border: 1px solid var(--c-line); border-radius: 4px; font-size: 13px; } #radio-wrap .radio-ex { flex: 1; color: #bfe3ff; font-size: 13px; }
#pm-wrap .set-box { width: min(640px, 96vw); }
.crew-wrap .sim-btn.on { background: #1d5a7a; color: #fff; } .crew-wrap .tp-none { color: var(--c-muted); } .crew-wrap .warn { color: var(--c-caution); } .crew-wrap .err { color: var(--c-warn); } .crew-wrap .ok { color: #7dff3a; }
.crew-wrap input[type=text] { flex: 1; min-width: 120px; background: #0d1318; color: var(--c-text); border: 1px solid var(--c-line); border-radius: 4px; padding: 3px 6px; }
#pm-wrap .pm-cls { flex-direction: column; align-items: stretch; } #pm-wrap .pm-cl-h { color: #8fd3ff; font-weight: bold; } #pm-wrap .pm-cl-it { font-size: 16px; margin: 6px 0; }
#pm-wrap .pm-big { font-size: 15px; padding: 6px 18px; } #pm-wrap .pm-cl-n { font-size: 12px; color: var(--c-muted); display: flex; flex-wrap: wrap; gap: 4px 10px; margin-top: 6px; } #pm-wrap .pm-cl-n .cur { color: #fff; }
.crew-wrap .as-list, .crew-wrap .set-row > .as-list { flex-direction: column; align-items: stretch; } .crew-wrap .as-row { font-size: 13px; padding: 1px 0; }
#radio-wrap .radio-chk { font-size: 13px; line-height: 1.6; } #radio-wrap .radio-chk span { margin-right: 6px; white-space: nowrap; }
#tileprep-wrap .sim-btn.on { background: #1d5a7a; color: #fff; } #tileprep-wrap .tp-bar { height: 8px; background: #26323c; border-radius: 4px; overflow: hidden; margin-bottom: 4px; } #tileprep-wrap .tp-bar i { display: block; height: 100%; background: #3fb950; }
.diag-box .diag-h { padding: 8px 12px 2px; color: #ffcc66; font-weight: bold; font-size: 13px; }
.diag-box .diag-list { margin: 0 12px; max-height: 150px; overflow-y: auto; background: #0b1218; border: 1px solid #2a3a48; border-radius: 4px; padding: 4px 6px; font: 11px/1.45 monospace; color: #cfd8df; }
.diag-box .diag-list i { color: #7f95a5; } .diag-box .diag-ok { color: #4f8; }
/* 새 버전 알림 띠 */
#sw-update { position: fixed; left: 50%; top: 8px; transform: translateX(-50%); z-index: 40000; background: #0d3a5a; border: 1px solid #4cb3ff; color: #fff; border-radius: 6px; padding: 6px 10px; font-size: 14px; display: flex; gap: 8px; align-items: center; box-shadow: 0 2px 10px rgba(0,0,0,0.5); }
#sw-update .sim-btn { width: auto; flex: none; padding: 3px 10px; margin: 0; }
/* 지도 단추줄 — 좁으면 덜 쓰는 단추를 ⋯ 뒤로(34-infra.js mapBarFit) */
#map-sim-bar .sim-btn { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#map-sim-bar #msb-more, #map-sim-bar .msb-br { display: none; }
#map-sim-bar.compact .msb-2 { display: none; }
#map-sim-bar.compact #msb-more { display: block; flex: 0 0 34px; }
#map-sim-bar.compact #msb-more.on { border-color: var(--c-accent); color: var(--c-accent); }
#map-sim-bar.compact.more { flex-wrap: wrap; row-gap: 4px; }
#map-sim-bar.compact.more .msb-br { display: block; flex: 0 0 100%; height: 0; order: 1; }
#map-sim-bar.compact.more .msb-2 { display: block; order: 2; }
/* ── TERRAIN CUT (전방 20NM 지형 단면, 맵 높이의 1/5) ── */
#terrain-cut {
  position: absolute; left: 0; right: 0; bottom: 0; height: 20%;
  background: #06090d; border-top: 1px solid #2a3a4a; z-index: 990;
}
/* T-CUT 꺼짐: 지도 100% 높이, 20% 기반 오프셋 전부 0 기준으로.
   ★ 십자마크는 지도 세로 중앙(=leafMap.getCenter, 좌표 입력 기준)과 일치해야 함:
   패널 켜짐(지도 80%) → top:40%, 꺼짐(지도 100%) → top:50% */
#map-wrap.tcut-off #terrain-cut { display: none; }
#map-wrap.tcut-off #map, #map-wrap.tcut-off #map3d { height: 100%; }
#map-wrap.tcut-off #map-crosshair { top: 50%; }
#map-wrap.tcut-off #map-sim-bar { bottom: 0; }
#map-wrap.tcut-off #center-coord { bottom: 44px; }
#map-wrap.tcut-off #fdr-btn-wrap { bottom: 120px; }
#map-wrap.tcut-off.map3d-on #fdr-btn-wrap { bottom: 175px; }
#map-tcut-btn.active { color: var(--c-accent); border-color: var(--c-accent); box-shadow: 0 0 6px rgba(0,229,255,0.35); }
/* CDU 실기 메뉴(09j · 09k) — 실기 홈 4칸 × 4줄 · INIT · TEL · 칸 · 단추 · 글쇠판 */
.home-grid.gtc-home .home-icon-wrapper { width: 23%; height: 64px; }
.nav-btn.cdu-init { color: #ffb300; border-color: #ffb300; }
.nav-btn.cdu-tel { color: #7dff8a; border-color: #2fd23a; }
.nav-btn.cdu-tel.ring { animation: gtRing 0.8s step-start infinite; }
@keyframes gtRing { 50% { background: #1e5e24; color: #fff; } }
.gt-pg { padding: 4px 6px 8px; font-size: 11px; color: #dfe7ee; }
.gt-h { margin: 8px 0 4px; color: #2fe0e0; font-size: 10px; font-weight: bold; letter-spacing: .5px; border-bottom: 1px solid #1e3446; padding-bottom: 2px; }
.gt-row { display: flex; justify-content: space-between; align-items: center; gap: 6px; padding: 6px 8px; margin-bottom: 4px; border: 1px solid #234; border-radius: 6px; cursor: pointer; background: #08111a; }
.gt-row b { color: #fff; font-size: 12px; }
.gt-row span { color: #9fb4c8; font-size: 10px; }
.gt-row em { color: #e8eef4; font-style: normal; font-size: 11px; white-space: nowrap; }
.gt-row.sel { border-color: #2fe0e0; background: #06202a; }
.gt-row.unread { border-color: #2fd23a; }
.gt-btns { display: flex; flex-wrap: wrap; gap: 4px; margin: 6px 0; }
.gt-b { flex: 1 1 auto; min-width: 22%; text-align: center; padding: 7px 4px; border: 1px solid #3a4a58; border-radius: 5px; background: var(--btn-grad); color: #e8eef4; font-size: 11px; font-weight: bold; cursor: pointer; }
.gt-b.on { border-color: #2fe0e0; color: #2fe0e0; background: #06202a; }
.gt-b.go { border-color: #2fd23a; color: #7dff8a; }
.gt-b.warn { border-color: #e05050; color: #ff8a80; }
.gt-b.dim { opacity: .45; pointer-events: none; }
.gt-b small { display: block; font-size: 8px; color: #8a97a3; font-weight: normal; }
.gt-fld { display: flex; justify-content: space-between; align-items: center; gap: 6px; padding: 6px 8px; margin-bottom: 4px; border: 1px solid #2a3a48; border-radius: 5px; background: #050b11; cursor: pointer; }
.gt-fld > span { color: #9fb4c8; font-size: 10px; }
.gt-fld > b { color: #fff; font-size: 13px; text-align: right; }
.gt-fld.on { border-color: #2fe0e0; background: #001e28; }
.gt-2c { display: grid; grid-template-columns: 1fr 1fr; gap: 0 4px; }
.gt-kb { display: grid; grid-template-columns: repeat(10, 1fr); gap: 3px; margin-top: 6px; }
.gt-kb > div { text-align: center; padding: 7px 0; border: 1px solid #3a4a58; border-radius: 4px; background: #0d151d; color: #e8eef4; font-size: 12px; font-weight: bold; cursor: pointer; }
.gt-kb > div:active { border-color: #2fe0e0; }
.gt-kb > .w2 { grid-column: span 2; }
.gt-kb > .w4 { grid-column: span 4; }
.gt-big { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.gt-big .gt-b { padding: 14px 4px; font-size: 12px; }
.gt-big .gt-b i { display: block; font-style: normal; font-size: 20px; margin-bottom: 3px; }
.gt-note { color: #9fb4c8; font-size: 10px; line-height: 1.5; margin: 6px 2px; }
.gt-note.gt-metar { color: #e8eef4; font-family: var(--f-mono, monospace); background: #050b11; border: 1px solid #234; border-radius: 4px; padding: 5px 6px; margin-top: 0; }
.gt-stat { padding: 8px; border: 1px solid #2a3a48; border-radius: 6px; background: #050b11; color: #e8eef4; font-size: 12px; font-weight: bold; text-align: center; }
.gt-stat.ring { border-color: #2fd23a; color: #7dff8a; animation: gtRing 0.8s step-start infinite; }
.gt-stat.act { border-color: #2fe0e0; color: #2fe0e0; }
.gt-tbl { width: 100%; border-collapse: collapse; font-size: 10px; }
.gt-tbl td { padding: 3px 4px; border-bottom: 1px solid #1a2a38; color: #cfd8e0; }
.gt-tbl td:last-child { text-align: right; color: #7fe0c0; }
.msg-tabs > div, .gt-nr-tabs > div { font-size: 9px; }
/* 09l 지도 — 바람 화살(왼쪽 위 · 돌아가지 않는 자리) · 낙뢰 · 지형 칠 */
.gt-wind { position: absolute; left: 10px; top: 84px; z-index: 640; display: flex; align-items: center; gap: 2px; padding: 2px 6px 2px 2px; border-radius: 6px; background: rgba(0,0,0,.6); color: #fff; font: bold 12px Arial, sans-serif; pointer-events: none; }
.gt-wind span { font-size: 9px; color: #9fb4c8; }
.gt-ltg { font-size: 14px; transform: translate(-50%,-50%); text-shadow: 0 0 3px #000; }
.gt-terr { image-rendering: pixelated; }
.gt-row .gt-b { padding: 3px 6px; margin-left: 4px; font-size: 10px; }
.gt-nr-tabs { flex-wrap: wrap; }
.gt-nr-tabs > div { flex: 1 1 18%; }
.gt-util .gt-b { padding: 10px 2px; font-size: 10px; }
/* 09n Utilities — GPS 하늘 보기 · 신호 막대 · 화면 닦기 덮개 · 여행 계획 표 */
.gt-sky { width: 100%; max-width: 150px; }
.gt-sat { display: flex; align-items: flex-end; gap: 2px; height: 70px; margin: 6px 0 2px; border-bottom: 1px solid #3a4a58; }
.gt-sat > div { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%; }
.gt-sat i { display: block; width: 70%; border-radius: 2px 2px 0 0; }
.gt-sat span { font-size: 8px; color: #9fb4c8; }
.gt-tp td { text-align: right; }
.gt-tp td:first-child { text-align: left; }
#gt-clean { position: absolute; inset: 0; z-index: 900; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; background: #000; color: #2fe0e0; font: bold 14px Arial, sans-serif; touch-action: none; user-select: none; cursor: pointer; }
#gt-clean small { color: #556; font-size: 10px; font-weight: normal; text-align: center; padding: 0 16px; }
#gt-clean.hold { color: #7dff8a; }
`;
  if (st) st.textContent += css;
  else { const n = document.createElement('style'); n.id = 'app-style'; n.textContent = css; (document.head || document.documentElement).appendChild(n); }
})();
