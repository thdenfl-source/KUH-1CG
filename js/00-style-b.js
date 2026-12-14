// 00-style-b.js — 앱 화면 꾸밈(CSS) 둘째 조각(효율 19 — 00-style.js 가 커서 나눴다). 00-style.js 가 만든 <style id="app-style"> 뒤에 이어 붙인다
//   (한 <style> 안에 이어 붙이므로 꾸밈의 차례 · 새 창으로 옮겨 붙이기 · 검사(#app-style)는 예전과 같다).
// 고칠 때: 아래 CSS 안에 역따옴표(`) · 역빗금 · '${' 를 쓰지 않는다(00-style.js 와 같다).
(function () {
  const st = document.getElementById('app-style');
  const css = String.raw`/* ── HOLD ENTRY (홀딩 진입 판정 레이어) ── */
#map-hold-btn.active { color: #ffb74d; border-color: #ffb74d; box-shadow: 0 0 6px rgba(255,183,77,0.35); }
#hold-entry {
  display: none; position: absolute; right: 8px; top: 48px; z-index: 996;
  width: 226px; max-width: 52%;   /* 분할 화면에서 지도를 덮지 않게 — 창이 아니라 지도 폭 기준 */
  background: rgba(8,12,18,0.94); border: 1px solid #2a3a4a; border-radius: 6px;
  font: 10px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  box-shadow: 0 4px 16px rgba(0,0,0,0.6);
}
#map-wrap.hold-entry-on #hold-entry { display: block; }
#hold-entry-head {
  position: relative; color: #ffb74d; font-weight: bold; letter-spacing: .5px;
  padding: 5px 22px 5px 8px; border-bottom: 1px solid #22303c;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
#hold-entry-head button {
  position: absolute; top: 50%; right: 5px; transform: translateY(-50%);
  background: none; border: none; color: #667; font-size: 12px; line-height: 1;
  cursor: pointer; padding: 2px 4px;
}
#hold-entry-canvas { display: block; width: calc(100% - 16px); aspect-ratio: 1; margin: 4px auto 0; }
#hold-entry-info { padding: 4px 8px 7px; color: #8fa6bb; line-height: 1.5; }
#hold-entry-info b { color: #e8eaed; }

#terrain-cut canvas { width: 100%; height: 100%; display: block; }
#tcut-title {
  position: absolute; top: 3px; left: 8px; color: #7fa8c9;
  font: bold 10px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  letter-spacing: 1px; pointer-events: none;
}
.apt-wx-popup .leaflet-popup-content-wrapper {
  background: #0a1a0a; border: 1.5px solid var(--c-ok); border-radius: 6px;
  padding: 0; color: #ccffcc; box-shadow: 0 4px 16px rgba(0,0,0,0.8);
}
.apt-wx-popup .leaflet-popup-tip { background: #0a1a0a; }
.apt-wx-popup .leaflet-popup-content { margin: 0; min-width: 240px; }
/* 27 — leaflet 의 .leaflet-container a.leaflet-popup-close-button(:hover) 보다 구체적으로(!important 없이) */
.leaflet-container .leaflet-popup.apt-wx-popup a.leaflet-popup-close-button { color: var(--c-ok); font-size: 18px; top: 4px; right: 6px; }
#wx-panel {
  display: none; position: absolute; top: 80px; right: 8px; z-index: 1100;
  width: 380px; background: rgba(5,14,5,0.97); border: 1.5px solid #226622;
  border-radius: 8px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  box-shadow: 0 8px 24px rgba(0,0,0,0.85);
}
#wx-panel-header {
  color: #00cc88; font-size: 18px; font-weight: bold; text-align: center;
  letter-spacing: 1px; border-bottom: 1px solid #1a3a1a; padding: 7px 10px 6px;
  position: relative; cursor: grab; user-select: none;
}
#wx-panel-body {
  padding: 8px 10px; display: flex; flex-direction: column; gap: 8px;
  max-height: 520px; overflow-y: auto;
}
.wx-ap-btn {
  background: #0e1e0e; border: 1px solid #1a3a1a; color: #559955;
  border-radius: 3px; padding: 6px 2px; font-size: 16px; font-weight: bold;
  cursor: pointer; letter-spacing: 0.3px; font-family: var(--f-ui);
  touch-action: manipulation; text-align: center; line-height: 1.4;
  transition: background 0.1s, border-color 0.1s;
}
.wx-ap-btn.wx-ap-sel { background: #002a10; border-color: var(--c-ok); color: var(--c-ok); }
#wx-fetch-row { display: flex; gap: 5px; align-items: center; }
#wx-icao {
  flex: 1; background: #050e05; border: 1px solid #226622; color: var(--c-ok);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; font-size: 18px; font-weight: bold;
  padding: 5px 6px; border-radius: 3px; outline: none; min-width: 0;
  text-transform: uppercase; letter-spacing: 3px;
}
.wx-fetch-btn {
  background: #0d2010; border: 1px solid #226622; color: #00cc88;
  font-family: var(--f-ui); font-size: 18px; font-weight: bold;
  padding: 5px 10px; border-radius: 3px; cursor: pointer; letter-spacing: 0.5px;
  touch-action: manipulation; white-space: nowrap;
  transition: background 0.1s, border-color 0.1s;
}
.wx-fetch-btn:active { background: #003a18; border-color: var(--c-ok); }
#wx-result {
  font-size: 18px; line-height: 1.6; color: #aaa;
  border-top: 1px solid #1a3a1a; padding-top: 6px;
}

/* ── Flight Plan (Garmin CDU Style) ── */
#fp-wrap {
  /* CDU와 같은 프레임을 쓰므로 배경·정렬은 #cdu-wrap과 동일하게 */
  background: #111;
  position: relative;
  overflow: hidden;
  font-family: 'Arial', sans-serif;
  color: white;
}
.fp-mode-title {
  background: linear-gradient(to bottom, #555, #111);
  text-align: center; padding: 4px 8px;
  font-size: 9px; font-weight: bold; letter-spacing: 1px;
  border-bottom: 1px solid #000; color: #eee; flex-shrink: 0;
}
.fp-content-area {
  flex: 1; display: flex; flex-direction: column;
  padding: 6px; overflow-y: auto; gap: 5px; min-height: 0;
}
.fp-panel-border {
  border: 1.5px solid #87ceeb; border-radius: 5px;
  padding: 6px; background: #000;
  display: flex; flex-direction: column; overflow-y: auto; gap: 3px;
}
.fp-footer-nav {
  height: 50px; display: flex; justify-content: space-around;
  align-items: center; background: #111;
  border-top: 1.5px solid #333; padding: 0 3px; flex-shrink: 0;
}
.fp-nav-btn {
  background: linear-gradient(to bottom, #444, #111, #000);
  border: 1px solid #444; border-radius: 5px;
  padding: 4px 2px; flex: 1; max-width: 68px;
  height: 40px; box-sizing: border-box;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center; gap: 2px;
  cursor: pointer; font-size: 7px; color: white;
  touch-action: manipulation; transition: transform 0.05s;
  text-align: center; line-height: 9px; margin: 0 2px;
}
.fp-nav-btn:active { background: linear-gradient(to bottom, #555, #222, #111); transform: scale(0.95); }
/* 아이콘 줄 상자 고정 — nav-btn과 같은 이유 */
.fp-nav-btn span { font-size: 13px; line-height: 16px; height: 16px; display: block; pointer-events: none; }
.fp-nav-btn.fp-nav-enter { background: #1a2a4a; border-color: #87ceeb; }
.fp-wp-row {
  display: grid;
  grid-template-columns: 14px 18px 1fr 34px 38px 30px 26px;
  align-items: center; gap: 2px;
  padding: 5px 4px; border-bottom: 1px solid #0e0e0e;
  cursor: pointer; touch-action: manipulation;
}
.fp-wp-row:active { background: #0a1510; }
.fp-wp-row.active-wp { background: #081a08; border-left: 3px solid var(--c-ok); }
.fp-wp-seq { color: #333; font-size: 8px; }
/* 순서 바꾸기 손잡이 — 여기만 끌면 목록이 스크롤되지 않고 행이 따라온다 */
.fp-wp-grip {
  color: #4a5a6a; font-size: 12px; line-height: 1; text-align: center;
  cursor: grab; touch-action: none; user-select: none;
}
.fp-wp-grip:active { cursor: grabbing; color: #87ceeb; }
.fp-wp-row.fp-dragging {
  background: #0d1b2a; opacity: 0.9;
  box-shadow: 0 2px 8px rgba(0,0,0,0.6); border-bottom-color: #87ceeb;
}
.fp-wp-ident { color: #fff; font-weight: bold; font-size: 12px; }
.fp-wp-hdg { color: #c8ff00; font-size: 10px; font-weight: bold; text-align: right; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; }
.fp-wp-dist { color: #00ffff; font-size: 10px; text-align: right; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; }
.fp-wp-hold {
  background: transparent; border: 1px solid #2a2a2a; color: #555;
  width: 28px; height: 22px; font-size: 8px; font-weight: bold;
  cursor: pointer; border-radius: 2px;
  display: flex; align-items: center; justify-content: center; touch-action: manipulation;
}
.fp-wp-hold.active { border-color: #ffcc44; color: #ffcc44; background: #201a06; }
/* ── 홀딩 설정 화면 ── */
.hold-row { display: grid; grid-template-columns: 62px 1fr; align-items: center; gap: 6px; margin-bottom: 7px; }
.hold-lbl { color: #87ceeb; font-size: 9px; font-weight: bold; letter-spacing: 0.5px; }
.hold-seg { display: flex; gap: 4px; }
.hold-btn {
  flex: 1; background: #0d0d0d; border: 1px solid #2a2a2a; color: #777;
  font-size: 10px; font-weight: bold; padding: 6px 0; border-radius: 3px;
  cursor: pointer; touch-action: manipulation; text-align: center;
}
.hold-btn.on { border-color: #ffcc44; color: #ffcc44; background: #201a06; }
.fp-wp-del {
  background: transparent; border: 1px solid #442222; color: #cc4444;
  width: 24px; height: 22px; font-size: 11px; cursor: pointer; border-radius: 2px;
  display: flex; align-items: center; justify-content: center; touch-action: manipulation;
}
.fp-section-hdr {
  display: flex; align-items: center; gap: 5px;
  padding: 4px 4px; background: #0c1520;
  border-bottom: 1px solid #1a2a3a;
  color: #87ceeb; font-size: 8px; font-weight: bold; letter-spacing: 0.5px;
}
.fp-empty-state {
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  gap: 8px; padding: 16px 8px; flex: 1;
}
.fp-empty-label { color: #2a4a3a; font-size: 8px; letter-spacing: 1px; margin-bottom: 4px; }
.fp-empty-btn {
  width: 100%; padding: 10px;
  background: linear-gradient(to bottom, #1a2a3a, #0a1520);
  border: 1.5px solid #2a4a6a; border-radius: 5px;
  color: #87ceeb; font-size: 10px; font-weight: bold;
  text-align: center; cursor: pointer; touch-action: manipulation;
  letter-spacing: 0.5px;
}
.fp-empty-btn:active { background: #1a2a4a; }
.fp-ap-grid { display: flex; flex-wrap: wrap; gap: 4px; }
.fp-ap-btn {
  background: linear-gradient(to bottom, #1a2a3a, #0a1520);
  border: 1px solid #2a4a6a; color: #00ffff;
  padding: 6px 4px; font-size: 11px; cursor: pointer;
  border-radius: 4px; touch-action: manipulation;
  font-weight: bold; min-width: 42px; text-align: center; flex: 1;
}
.fp-ap-btn:active { background: #0a1a2a; }
.fp-input-type-btn {
  height: 48px;
  background: linear-gradient(to bottom, #444, #111, #000);
  border: 1px solid #444; border-radius: 4px;
  color: #fff; font-size: 10px; font-weight: bold;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center; gap: 2px;
  cursor: pointer; touch-action: manipulation;
  transition: transform 0.05s;
}
.fp-input-type-btn:active { transform: scale(0.95); background: linear-gradient(to bottom, #555, #222, #111); }
.fp-input-type-btn.fp-cyan { border-color: #87ceeb; color: #87ceeb; }
.fp-disp-box {
  flex: 1; height: 42px;
  background: #000; border: 1.5px solid #555; border-radius: 4px;
  color: #c8ff00; font-size: 20px; font-weight: bold;
  display: flex; align-items: center; justify-content: center;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; letter-spacing: 2px; padding: 0 10px;
}
.fp-disp-cursor { font-size: 16px; color: #87ceeb; animation: fp-blink 0.9s step-start infinite; }
@keyframes fp-blink { 50% { opacity: 0; } }
.fp-key-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 5px; }
.fp-key {
  height: 44px;   /* CDU item-btn 높이 수준 */
  background: radial-gradient(circle at 30% 30%, #444, #111);
  border: 0.7px solid #555; border-radius: 5px;
  color: white; font-size: 15px; font-weight: bold;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; touch-action: manipulation;
  transition: transform 0.05s;
  box-shadow: 0 2px 4px rgba(0,0,0,0.5);
}
.fp-key:active { background: radial-gradient(circle at 30% 30%, #666, #222); transform: scale(0.92); }
.fp-numpad-grid { display: grid; grid-template-columns: repeat(3, 44px); gap: 8px; justify-content: center; margin: 6px auto; }
/* 화면 안에 함께 놓는 숫자판 — 값 칸 바로 아래에 붙여 두느라 5열로 낮게 만든다.
   (종전에는 숫자판만 있는 화면으로 넘어갔다 돌아왔다) */
.fp-pad5 { display: grid; grid-template-columns: repeat(5, 1fr); gap: 5px; margin-top: 7px; }
.fp-pad-key {
  height: 38px; background: radial-gradient(circle at 30% 30%, #3a3a3a, #111);
  border: 0.7px solid #555; border-radius: 6px;
  color: #fff; font-size: 15px; font-weight: bold;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; touch-action: manipulation; box-shadow: 0 2px 4px rgba(0,0,0,0.6);
}
.fp-pad-key:active { transform: scale(0.95); box-shadow: inset 0 2px 5px rgba(0,0,0,0.8); }
.fp-pad-key.wide { grid-column: span 2; }
.fp-pad-key.ent  { background: #00252e; border-color: var(--c-accent); color: var(--c-accent); font-size: 13px; }
.fp-pad-key.clr  { background: #2a0e0e; border-color: #663333; color: #ff6666; font-size: 13px; }
.fp-num-circ {
  width: 42px; height: 42px;
  background: radial-gradient(circle at 30% 30%, #444, #111);
  border: 0.7px solid #555; border-radius: 50%;
  color: white; font-size: 16px; font-weight: bold;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; touch-action: manipulation;
  box-shadow: 0 3px 5px rgba(0,0,0,0.6);
  transition: transform 0.05s;
}
.fp-num-circ:active { background: radial-gradient(circle at 30% 30%, #666, #222); transform: scale(0.95); box-shadow: inset 0 3px 6px rgba(0,0,0,0.8); }
.fp-bksp-btn {
  flex-shrink: 0; width: 42px; height: 42px;
  background: linear-gradient(to bottom, #444, #111, #000);
  border: 0.7px solid #555; border-radius: 6px;
  color: white; font-size: 9px; font-weight: bold;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  cursor: pointer; touch-action: manipulation;
}
.fp-bksp-btn:active { background: linear-gradient(to bottom, #555, #222, #111); }
.fp-ifr-tab-row { display: flex; gap: 3px; margin-bottom: 5px; }
.fp-ifr-tab {
  flex: 1; height: 30px;
  background: #2c2c2c; border: 0.7px solid #444;
  border-radius: 4px 4px 0 0;
  display: flex; align-items: center; justify-content: center;
  font-size: 8px; cursor: pointer; color: #aaa; touch-action: manipulation;
}
.fp-ifr-tab.active { background: #eee; color: black; font-weight: bold; }
.fp-ifr-sel {
  background: #0a0a0a; border: 1px solid #1a5a1a; color: #c8ff00;
  padding: 6px; font-size: 11px; border-radius: 3px; width: 100%;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}
.fp-ifr-lbl { color: #87ceeb; font-size: 8px; text-transform: uppercase; letter-spacing: 0.5px; font-weight: bold; margin-top: 4px; }
.fp-ifr-add {
  background: linear-gradient(to bottom, #1a3a1a, #0a1a0a);
  border: 1px solid #2a6a2a; color: var(--c-ok);
  padding: 8px; font-size: 10px; cursor: pointer; border-radius: 4px;
  font-weight: bold; text-align: center; touch-action: manipulation;
  margin-top: 6px;
}
.fp-ifr-add:active { background: #0e1a0e; }
.fp-phase-badge {
  font-size: 7px; padding: 0 2px; border-radius: 2px;
  vertical-align: middle; margin-right: 2px; font-weight: bold; display: inline-block;
}
.badge-dep { background: #0d280d; color: #00cc44; border: 1px solid #226622; }
.badge-enr { background: #0d1a2e; color: #4488ff; border: 1px solid #224466; }
.badge-app { background: #2e1a0d; color: #ff8844; border: 1px solid #664422; }
.sim-btn.on { background: linear-gradient(to bottom, #0e2a0e, #050d05, #000); border-color: #00cc00; color: #00ee00; }
.sim-btn {
  flex: 1; min-width: 0; background: linear-gradient(to bottom, #333, #111, #000);
  border: 1px solid #444; color: #fff;
  padding: 6px 2px; font-size: 10px; cursor: pointer; border-radius: 4px;
  text-align: center; touch-action: manipulation; font-weight: bold;
  font-family: var(--f-ui);
  white-space: nowrap; overflow: hidden;
}
.sim-btn:active { background: linear-gradient(to bottom, #555, #222, #111); }
.sim-btn.clr { border-color: #552222; color: #ee7777; }
.ac-marker svg { display: block; }
        :root {
            --bg-dark: #050505;
            --text-green: #c8ff00; 
            --text-cyan: #00ffff;
            --active-blue: #87ceeb;
            --btn-grad: linear-gradient(to bottom, #444, #111, #000);
            --border-3d: 1px solid #444;
        }


        .cdu-frame {
            width: 354px;
            height: 567px;
            box-sizing: border-box;
            background-color: #111; padding: 8px; border-radius: 12px; border: 3px solid #000;
            display: flex; flex-direction: column;
            box-shadow: 0 13px 33px rgba(0,0,0,0.9);
            font-family: 'Arial', sans-serif; color: white; touch-action: manipulation;
        }
        
        .touch-display { background-color: var(--bg-dark);
            flex: 1; display: flex; flex-direction: column; border: 1.5px solid #000; overflow: hidden;
        }

        /* Header (CNS Bar) */
        .header-grid { display: grid;
            grid-template-columns: 0.9fr 1.2fr 0.8fr 1.2fr 0.8fr; background: #111; padding: 4px; gap: 3px; border-bottom: 1.5px solid #333; height: 63px;
        }
        .header-box { background: #0a0a0a; border: 0.7px solid #444; display: flex; flex-direction: column;
            align-items: center; justify-content: center; position: relative; overflow: hidden; }
        .header-label { font-size: 6px; color: #888; text-align: center; width: 100%; pointer-events: none; }
        .freq-act { color: white; font-size: 11px; font-weight: bold; }
        .freq-stby { color: #fff; font-size: 10px; font-weight: bold; cursor: pointer; }
        /* CNS 막대(KUH-1CG FLM 7.15) — 활성 COM 초록 · 노브로 맞추는 대기 연청록 · 다른 대기 흰색 · 스켈치 꺼짐 RX · 송신 TX · 볼륨 */
        .cns-com .freq-act { color: var(--text-green); }
        .cns-com .header-label { order: -3; } .cns-com .freq-stby { order: -2; } .cns-com .swap-arrow { order: -1; }   /* 실기 — 대기(STBY) 위 · ↕ · 활성 아래 */
        .freq-stby.tune { color: #9ff3ff; }
        .cns-rx { position: absolute; right: 2px; bottom: 6px; font-size: 7px; font-weight: bold; color: #fff; line-height: 1; pointer-events: none; }
        .cns-rx.tx { color: #000; background: #fff; padding: 0 1px; border-radius: 1px; }
        .cns-vol { position: absolute; left: 0; right: 0; bottom: 0; height: 12px; display: none; background: #0a2a30; color: #9ff3ff; font-size: 8px; font-weight: bold; text-align: center; line-height: 12px; pointer-events: none; }
        .cns-vol.on { display: block; }
        .cns-hit { flex: 1; width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; gap: 1px; }
        .cns-hit:active { background: #1a1a1a; }
        .nav-btn.cdu-msg.unread { border-color: #2fe0e0; box-shadow: inset 0 0 6px #2fe0e0; }
        .nav-btn.nav-updn { flex-direction: row; gap: 0; padding: 0; overflow: hidden; }
        .nav-updn > div { flex: 1; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 11px; }
        .nav-updn > div + div { border-left: 1px solid #444; }
        .nav-updn > div:active { background: #333; }
        .rx-tag { color: #fff; font-size: 8px; font-weight: bold; margin-left: 3px; }
        .rx-tag.tx { color: #000; background: #fff; padding: 0 2px; border-radius: 2px; }
        .cdu-tabs { display: flex; gap: 3px; margin-bottom: 6px; }
        .cdu-tabs > div { flex: 1; text-align: center; padding: 6px 2px; border: 1px solid #2a3a48; border-radius: 4px; color: #9ab; font-size: 10px; font-weight: bold; cursor: pointer; background: #0a1018; }
        .cdu-tabs > div.on { border-color: #2fe0e0; color: #2fe0e0; background: #06202a; }
        .cdu-tabs > div.dim { opacity: .4; pointer-events: none; }
        .find-row { display: grid; grid-template-columns: 70px 1fr auto; align-items: center; gap: 6px; padding: 8px 8px; margin-bottom: 4px; border: 1px solid #234; border-radius: 5px; cursor: pointer; }
        .find-row b { color: var(--text-green); font-size: 13px; }
        .find-row span { color: #9fb4c8; font-size: 10px; }
        .find-row i { font-style: normal; color: #ff8a80; font-size: 12px; padding: 0 4px; }
        .swap-arrow { font-size: 10px; color: #777; cursor: pointer; padding: 2px; z-index: 10;}
        .green-ind { color: var(--text-green); font-size: 8px; font-weight: bold; text-align: center; line-height: 1.1; }

        /* --- 기능 활성화 버튼 시각적 강조 스타일 --- */
        .func-active { transition: background 0.1s ease; }
        .icon-box.func-active {   /* .icon-box(뒤에 있다)를 이기도록 둘을 함께 쓴다 */
            background: linear-gradient(to bottom, rgba(135, 206, 235, 0.25) 0%, #444 40%, #1a1a1a 100%);
            border-top: 1px solid rgba(135, 206, 235, 0.6);
        }
        .icon-box.func-active:active {
            background: linear-gradient(to bottom, rgba(135, 206, 235, 0.4) 0%, #555 40%, #222 100%);
        }
        .top-func-btn {
            background: linear-gradient(to bottom, rgba(135, 206, 235, 0.2) 0%, transparent 80%);
            transition: background 0.1s ease;
        }
        .top-func-btn:active {
            background: rgba(135, 206, 235, 0.35);
        }

        /* Titles and Sub-headers */
        .mode-title-bar { background: linear-gradient(to bottom, #3a5f86 0%, #1b3654 55%, #0d1d30 100%);
            text-align: center; padding: 3px; font-size: 10px; font-weight: bold; border-bottom: 1px solid #000; color: #e8f3ff;
            border-radius: 0 0 12px 12px; margin: 0 18%; box-shadow: inset 0 1px 0 rgba(255,255,255,0.25), 0 1px 3px rgba(0,0,0,0.6);
        }
        .sub-header { display: flex; align-items: flex-end; padding: 4px 7px 0 7px;
            gap: 5px; background: #1a1a1a; }
        .user-3d-btn { height: 37px; background: var(--btn-grad);
            border: var(--border-3d); border-radius: 4px 4px 0 0; font-size: 7px; text-align: center; display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 0 5px;
        }
        
        .tab-container { display: flex; flex: 1; gap: 3px; }
        .tab { flex: 1; height: 30px; background: #2c2c2c; border: 0.7px solid #444;
            border-radius: 4px 4px 0 0; display: flex; align-items: center; justify-content: center; font-size: 7px; cursor: pointer; color: #aaa;
        }
        .tab.active { background: #eee; color: black; font-weight: bold; height: 32px; margin-top: -2px; }

        /* Main Content */
        #mainContentArea { flex: 1; display: flex; flex-direction: column; padding: 7px; overflow-y: auto; }
        .panel-border { flex: 1; border: 1.5px solid var(--active-blue); border-radius: 5px; padding: 8px; background: black; display: flex; flex-direction: column; }

        /* Common Buttons with enhanced active states for touch feedback */
        .item-btn { height: 32px;   /* CDU 버튼 90 % (노브 줄 자리) */ background: var(--btn-grad); border: var(--border-3d);
            color: white; font-size: 8px; display: flex; flex-direction: column; justify-content: center; align-items: center; cursor: pointer; border-radius: 4px; position: relative; text-align: center;
            transition: transform 0.05s, background 0.1s;
        }
        .item-btn:active {
            background: linear-gradient(to bottom, #555, #222, #111); 
            transform: scale(0.96);
        }
        .status-line { position: absolute; bottom: 3px; width: 70%; height: 2px; background: #333; border-radius: 1.5px; }
        /* CDU TCAS(Traffic Settings · Transponder — 09b-cdu-screens.js renderTcasScreen) — 세 칸 · 칸마다 머리글 · 아래 Transponder · System Test */
        .tcas-wrap { display: flex; gap: 6px; padding: 4px 2px 0; }
        .tcas-col { flex: 1; display: flex; flex-direction: column; gap: 5px; border: 1px solid #333; border-radius: 4px; padding: 4px; min-width: 0; }
        .tcas-hd { color: #fff; font-size: 9px; text-align: center; padding-bottom: 3px; border-bottom: 1px solid #555; white-space: nowrap; }
        .tcas-btn span { display: block; margin-top: 1px; }
        .tcas-foot { display: flex; gap: 6px; padding: 6px 2px 0; }
        .tcas-foot .item-btn { flex: 1; }
        .on .status-line { background: var(--text-green); box-shadow: 0 0 3px var(--text-green); }

        /* Sliders */
        .volume-row { display: grid; grid-template-columns: 50px 43px 1fr 63px; align-items: center; margin-bottom: 7px; gap: 5px; }
        .wedge-slider { height: 28px; background: #111; border: 0.7px solid #444; position: relative; overflow: hidden; cursor: ew-resize; border-radius: 3px; }
        .wedge-fill { height: 100%; background: linear-gradient(to right, #1a3a4a, #00d2ff); clip-path: polygon(0% 100%, 100% 0%, 100% 100%); pointer-events: none; }
        .wedge-text { position: absolute; left: 7px; top: 8px; font-size: 8px; color: var(--active-blue); font-weight: bold; z-index: 3; pointer-events: none; }

        /* Audio Radios */
        .freq-display-box { height: 35px; background: #0a0a0a; border: 0.7px solid #444; display: flex; flex-direction: column; justify-content: center; align-items: flex-end; padding-right: 5px; border-radius: 4px; cursor: pointer; transition: background 0.1s; }
        .freq-display-box:active { background: #1a1a1a; }

        /* Intercom Grid */
        .intercom-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 5px; }
        .loop-row { display: flex; gap: 8px; margin-top: 10px; }

        /* Numpad with optimized touch targets */
        .input-row { display: flex; align-items: center; justify-content: center; gap: 7px; margin: 10px 0 20px 0; }
        .freq-box-main { width: 120px; height: 40px; background: #000; border: 1.5px solid #555; border-radius: 4px; color: var(--text-green); font-size: 22px; display: flex; align-items: center; justify-content: center; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; }
        .numpad-grid { display: grid; grid-template-columns: repeat(3, 65px); gap: 12px; justify-content: center; }
        .xpdr-numpad-grid { display: grid; grid-template-columns: repeat(4, 55px); gap: 10px; justify-content: center; margin-bottom: 15px;}
        .selcal-grid { display: grid; grid-template-columns: repeat(5, 45px); gap: 8px; justify-content: center; }
        
        .num-circle { 
            width: 55px; height: 55px; /* Increased touch target */
            background: radial-gradient(circle at 30% 30%, #444, #111); border: 0.7px solid #555; border-radius: 50%; color: white; font-size: 18px; font-weight: bold; display: flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 3px 5px rgba(0,0,0,0.6); 
            transition: transform 0.05s, background 0.1s;
        }
        .num-circle:active {
            background: radial-gradient(circle at 30% 30%, #666, #222);
            box-shadow: inset 0 3px 6px rgba(0,0,0,0.8);
            transform: scale(0.95);
        }

        /* Footer */
        /* 노브 셋 — 세 칸을 같은 너비로 나눠 노브 간격이 일정하다 · 노브 옆은 라벨 바 */
        #cdu-knobs { display: grid; grid-template-columns: repeat(3, 1fr); align-items: center; height: 44px; background: #0b0b0b; border-top: 1px solid #2a2a2a; flex-shrink: 0; padding: 0 4px; }
        .cdu-kcell { display: flex; align-items: center; gap: 5px; min-width: 0; padding-left: 6px; }
        .cdu-klbl { font: 7.5px/1.2 Helvetica Neue, Arial, sans-serif; color: #e8e8e8; white-space: nowrap; overflow: hidden; min-width: 0; }
        .cdu-klbl b { color: #2fe0e0; }
        .cdu-knob { width: 36px; height: 36px; flex: 0 0 36px; border-radius: 50%; cursor: pointer; position: relative; touch-action: none; user-select: none;
                    background: radial-gradient(circle at 35% 30%, #666, #222 60%, #111); border: 2px solid #444; box-shadow: 0 2px 4px #000, inset 0 1px 2px #888; box-sizing: border-box; }
        .cdu-knob i { position: absolute; left: 50%; top: 2px; width: 3px; height: 9px; margin-left: -1.5px; background: #ddd; border-radius: 2px; pointer-events: none; }
        .cdu-knob::after { content: ''; position: absolute; left: 50%; top: 50%; width: 18px; height: 18px; margin: -9px; border-radius: 50%; pointer-events: none;
                    background: radial-gradient(circle at 40% 35%, #777, #2a2a2a 70%); border: 1px solid #555; }
        .cdu-knob.kj::after { width: 14px; height: 14px; margin: -7px; background: radial-gradient(circle at 40% 35%, #aaa, #333 70%); border-color: #888; }
        .cdu-knob.kd::after { width: 20px; height: 20px; margin: -10px; border: 2px solid #666; }
        .cdu-knob.pressed { box-shadow: 0 1px 2px #000, inset 0 0 4px #2fe0e0; }
        #h-com1-stb.knob-tuned, #h-com2-stb.knob-tuned { background: #9ff3ff; color: #000; border-radius: 2px; }
        #knob-ptr { position: absolute; z-index: 1200; pointer-events: none; width: 0; height: 0; }
        #knob-ptr .kp-x { position: absolute; left: -11px; top: -11px; width: 22px; height: 22px; animation: kpBlink 1s steps(1) infinite;
                    background: linear-gradient(#fff,#fff) center/2px 100% no-repeat, linear-gradient(#fff,#fff) center/100% 2px no-repeat; filter: drop-shadow(0 0 1px #000) drop-shadow(0 0 1px #000); }
        @keyframes kpBlink { 50% { filter: invert(1) drop-shadow(0 0 1px #fff); } }
        #knob-ptr .kp-info { position: absolute; left: 14px; top: 10px; background: rgba(0,0,0,.78); color: #fff; font: 10px/1.25 Helvetica Neue, Arial, sans-serif; padding: 2px 5px; border: 1px solid #2fe0e0; border-radius: 3px; white-space: nowrap; }
        #knob-ptr .kp-info b { color: #2fe0e0; } #knob-ptr .kp-info span { color: #9ab; font-size: 9px; }
        .footer-nav { height: 48px; display: flex; justify-content: space-around; align-items: center; background: #111; border-top: 1.5px solid #333; padding: 0 5px; }
        .nav-btn { background: var(--btn-grad); border: var(--border-3d); border-radius: 5px; padding: 4px 4px;
                   /* 개수와 라벨 길이에 상관없이 모두 같은 크기 — Flight Plan 푸터와 동일한 규칙 */
                   flex: 1 1 0; min-width: 0; max-width: 61px; margin: 0 2px;
                   height: 38px; box-sizing: border-box;
                   display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
                   cursor: pointer; font-size: 7px; line-height: 9px; color: white; transition: transform 0.05s, background 0.1s; }
        .nav-btn:active { background: linear-gradient(to bottom, #555, #222, #111); transform: scale(0.95); }
        /* 아이콘 줄 상자를 고정 — 이모지/기호의 글리프 높이 차이로 버튼 크기가 달라지지 않게 */
        .nav-btn span { font-size: 14px; line-height: 17px; height: 17px; display: block; pointer-events: none; }
        .enter-btn-blue { background: #1a2a4a; border: 1px solid var(--active-blue); }
        .enter-btn-blue:active { background: #2a4a7a; }

        
        /* Home Grid */
        .home-grid { display: flex; flex-wrap: wrap; justify-content: center; align-items: flex-start; gap: 7px 5px; padding: 4px; }
        .home-icon-wrapper { width: 23%; display: flex; flex-direction: column; align-items: center; cursor: pointer; text-decoration: none; color: inherit; }
        .icon-box { width: 44px; height: 44px; background: linear-gradient(to bottom, #444, #1a1a1a); border-radius: 8px; border: 1px solid #555; display: flex; align-items: center; justify-content: center; margin-bottom: 3px; overflow: hidden; box-shadow: 0 3px 5px rgba(0,0,0,0.6); transition: transform 0.05s; }
        .icon-box:active { transform: scale(0.92); }
        .icon-box svg { width: 70%; height: 70%; }
        .icon-label { font-size: 8px; color: #eee; text-align: center; font-weight: bold; line-height: 1.1; pointer-events: none; min-height: 18px; display: flex; align-items: flex-start; justify-content: center; }
        /* ── CDU 버튼 디자인(실기 CDU 사진 · 크기·글씨 90 %) — 회색 바탕 위 검은 사각 버튼 · 밝은 테두리 · 아이콘 위 · 글자는 버튼 안 아래 ── */
        #mainContentArea:has(> .home-grid), #mainContentArea:has(> .acsys-page > .home-grid) {
            background: radial-gradient(ellipse at 30% 20%, #8a8c8e 0%, #6f7173 45%, #5d5f61 100%); }
        .home-grid { gap: 7px 6px; padding: 6px 2px; }
        .home-icon-wrapper { width: 19%; height: 60px; box-sizing: border-box; justify-content: space-between; padding: 5.4px 2.7px 4.5px;
            background: linear-gradient(to bottom, #20262c 0%, #07090b 55%, #000 100%); border: 2px solid #d4d8db; border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.12); transition: transform 0.05s, border-color 0.1s; }
        .home-icon-wrapper:active { transform: scale(0.95); border-color: #2fe0e0; }
        .home-icon-wrapper .icon-box, .home-icon-wrapper .icon-box.func-active { width: 100%; height: 31px; margin: 0; border: none;
            background: none; box-shadow: none; border-radius: 0; overflow: visible; }
        .home-icon-wrapper .icon-box:active { transform: none; }
        .home-icon-wrapper .icon-box svg { width: auto; height: 100%; max-width: 80%; }
        .home-icon-wrapper .icon-label { font-size: 9px; line-height: 1.05; color: #fff; min-height: 0; align-items: center;
            font-family: var(--f-ui); text-shadow: 0 1px 1px #000; }
        /* Waypoint Info — 사진처럼 3칸씩(마지막 줄 Create Waypoint · Airport INFO 는 가운데) */
        .wpt-grid { gap: 9px 8px; padding-top: 10px; }
        .wpt-grid .home-icon-wrapper { width: 26%; }
        /* Aircraft Systems — 사진의 자리: 4칸 격자 두 줄(빈칸 하나) · 아래 한 줄은 바닥에 */
        #mainContentArea:has(> .acsys-grid) { display: flex; flex-direction: column; }
        .acsys-grid { display: grid; grid-template-columns: repeat(4, 19%); justify-content: center; gap: 7px 6px; }
        .acsys-grid .home-icon-wrapper { width: 100%; }
        .acsys-grid.acsys-bot { margin-top: auto; }
        .acsys-empty { height: 60px; }
        .acsys-iconly .icon-box, .acsys-iconly .icon-box.func-active { height: 100%; }
        .acsys-iconly .icon-label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
        .acsys-txtbtn { justify-content: center; gap: 4px; }
        .acsys-txt { font: bold 9px/1.1 'Helvetica Neue', Arial, sans-serif; color: #fff; text-align: center; text-shadow: 0 1px 1px #000; pointer-events: none; }
        .acsys-txtbtn .acsys-sub { color: #2fe0ff; font-size: 11px; font-weight: bold; }
        
        /* PERF Page Styles */
        .perf-label { font-size: 8px; color: #ccc; margin-bottom: 2px; }
        .perf-val-box { border: 1px solid var(--active-blue); background: #000; padding: 4px 8px; border-radius: 4px; color: var(--text-green); font-size: 12px; font-weight: bold; min-width: 50px; text-align: center; cursor: pointer; transition: background 0.1s; }
        .perf-val-box:active { background: #222; }
        .perf-result-box { background: #1a1a1a; border: 1px solid #555; padding: 3px 2px; border-radius: 4px; color: white; font-size: 11px; font-weight: bold; min-width: 45px; text-align: center; display: flex; align-items: center; justify-content: center; }
        .perf-result-title { font-size: 6.5px; color: var(--text-cyan); text-align: center; margin-bottom: 2px; line-height: 1.1; }
        
        /* Error/Warning Animation */
        @keyframes blink { 50% { opacity: 0.4; } }

/* Ship Control */
#ship-panel {
  display: none; position: absolute; bottom: 55px; right: 8px; z-index: 1100;
  width: 196px; background: #111; border: 1.5px solid #2a2a2a; border-radius: 10px;
  padding: 10px; font-family: 'Arial', sans-serif;
  box-shadow: 0 8px 24px rgba(0,0,0,0.85);
}
.ship-tab {
  flex: 1; background: #1a1a1a; border: 1px solid #3a3a3a; color: #666;
  border-radius: 4px; padding: 5px 0; font-size: 9px; font-weight: bold;
  cursor: pointer; letter-spacing: 0.5px; transition: background 0.1s;
}
.ship-tab.ship-tab-active { background: #0d2040; border-color: var(--c-link); color: var(--c-link); }
/* 난이도 — 상·중·하를 색으로 가른다 */
.ship-lvl { font-size: 11px; padding: 4px 0 3px; line-height: 1.2; }
.ship-lvl small { display: block; font-size: 6.5px; font-weight: normal; letter-spacing: 0; opacity: 0.85; }
.ship-lvl.ship-tab-active[data-lvl="HI"]  { background: #3a0f0f; border-color: #ff6b6b; color: #ff8a8a; }
.ship-lvl.ship-tab-active[data-lvl="MID"] { background: #3a2a00; border-color: #ffb74d; color: #ffcc66; }
.ship-lvl.ship-tab-active[data-lvl="LO"]  { background: #0d2a14; border-color: #4ade80; color: #6ee79a; }
.ship-num {
  background: radial-gradient(circle at 35% 35%, #3c3c3c, #111);
  border: 0.7px solid #555; border-radius: 50%; color: #fff;
  font-size: 15px; font-weight: bold; width: 100%; aspect-ratio: 1;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; box-shadow: 0 2px 5px rgba(0,0,0,0.6);
  transition: transform 0.05s, background 0.1s;
}
.ship-num:active { transform: scale(0.91); background: radial-gradient(circle at 35% 35%, #555, #222); }
/* CLR · ENT — .ship-num(:active 포함)을 이기도록 둘을 함께 쓴다(눌러도 제 색) */
.ship-num.ship-clr { background: radial-gradient(circle at 35% 35%, #3a1010, #1a0000); border-color: #772222; font-size: 9px; }
.ship-num.ship-ent { background: radial-gradient(circle at 35% 35%, #0d1f4a, #060e20); border-color: #3355bb; color: #88aaff; font-size: 9px; }
.sim-btn.ship-active { background: #1a3050; border-color: var(--c-link); color: var(--c-link); }
/* ── 야간(Night) 모드: 밝은 지도/차트를 어둡게, 붉은 딤 오버레이 ── */
body.night-mode #map, body.night-mode #map3d { filter: brightness(0.5) contrast(1.05); }
body.night-mode #pfd { filter: brightness(0.72); }
body.night-mode #pdfViewArea, body.night-mode #cdu-wrap { filter: brightness(0.72); }
/* 디자인 B ⑤ — 야간 모드를 모든 계기 · 콘솔 화면에 한꺼번에(53-design-b.js) · 화면 꾸밈(탭 · 단추 줄)도 조금 낮춘다 */
body.night-mode #lcon-wrap, body.night-mode #ovhd-wrap, body.night-mode #povhd-wrap, body.night-mode #sysp-wrap, body.night-mode #arc-wrap,
body.night-mode #grip-wrap, body.night-mode .cnp-wrap, body.night-mode #msn-root, body.night-mode #atc-root { filter: brightness(0.72); }
body.night-mode #left-tabs, body.night-mode #mid-tabs, body.night-mode #page-tabs, body.night-mode #bot-tabs, body.night-mode #ctl3d { filter: brightness(0.65); }
/* NVG 를 쓰면(29-env.js env.nvg) 계기 화면은 녹색 NVG 호환 조명 — 고글이 하얗게 타지 않게 */
body.nvg-light #pfd, body.nvg-light #cdu-wrap, body.nvg-light #lcon-wrap, body.nvg-light #ovhd-wrap, body.nvg-light #povhd-wrap,
body.nvg-light #sysp-wrap, body.nvg-light #arc-wrap, body.nvg-light .cnp-wrap { filter: grayscale(1) sepia(1) hue-rotate(55deg) saturate(2.2) brightness(0.62) !important; }
body.nvg-light::after { background: rgba(0, 30, 0, 0.16) !important; }
body.night-mode::after {
  content: ''; position: fixed; inset: 0; z-index: 4000; pointer-events: none;
  background: rgba(40,0,0,0.16); mix-blend-mode: multiply;
}

/* ── 시작 잠금(비밀번호) — 무엇보다 위에서 앱 전체를 덮는다 ── */
#gate-overlay {
  position: fixed; inset: 0; z-index: 2147483000;
  display: flex; align-items: center; justify-content: center; overflow-y: auto; padding: 16px 0;
  background: radial-gradient(ellipse at 50% 0%, #10202f 0%, #05080c 60%);
}
body.gate-open #gate-overlay { display: none; }
#gate-box {
  display: flex; flex-direction: column; align-items: stretch; gap: 10px;
  width: min(300px, calc(100vw - 32px)); padding: 24px 20px;
  background: #0d151d; border: 1px solid #2a3a4a; border-radius: 10px;
  box-shadow: 0 10px 40px rgba(0,0,0,0.6); margin: auto;
}
#gate-box .gate-title { color: var(--c-accent); font: bold 17px Helvetica, Arial, sans-serif; text-align: center; letter-spacing: 1px; }
#gate-box .gate-sub { color: #9fb0c0; font-size: 13px; text-align: center; }
#gate-pw {
  font-size: 16px; padding: 10px 12px; border-radius: 6px;
  border: 1px solid #3a4a5a; background: #05080c; color: #fff; outline: none;
}
#gate-pw:focus { border-color: var(--c-accent); }
#gate-ok {
  font-size: 15px; font-weight: bold; padding: 10px; border-radius: 6px; cursor: pointer;
  border: 1px solid var(--c-accent); background: rgba(0,229,255,0.15); color: var(--c-accent);
}
#gate-msg { min-height: 16px; color: #ff6666; font-size: 12px; text-align: center; }
#gate-mode { display: none; flex-direction: column; gap: 10px; }
#gate-box.choose > :not(#gate-mode):not(.gate-title):not(#gate-fb) { display: none; }
#gate-box.choose #gate-mode { display: flex; }
.gate-mode-btn { display: flex; flex-direction: column; gap: 3px; align-items: center; padding: 12px 10px; border-radius: 8px; cursor: pointer;
                 border: 1px solid #2f5a6a; background: rgba(0,229,255,0.08); color: #e8f6ff; font-size: 15px; }
.gate-mode-btn span { font-size: 11px; color: #8fa6b6; }
#gate-ac { display: flex; gap: 8px; flex-wrap: wrap; }
.gate-ac-btn { flex: 1 1 140px; display: flex; flex-direction: column; gap: 3px; align-items: center; padding: 10px 8px; border-radius: 8px; cursor: pointer;
  background: rgba(255,255,255,0.04); border: 1px solid var(--c-line); color: #d8e4ee; font-size: 14px; }
.gate-ac-btn span { font-size: 11px; color: #8fa6b6; }
.gate-ac-btn.on { border-color: #ffd23a; background: rgba(255,210,58,0.16); color: #fff; }
.gate-ac-ico { position: absolute; left: 6px; top: 50%; transform: translateY(-50%); width: 26px; height: 26px; font-style: normal; }
.gate-ac-ico svg { width: 26px; height: 26px; }
.gate-ac-btn:has(.gate-ac-ico) { position: relative; padding-left: 36px; }
.gate-mode-btn:hover, .gate-mode-btn:focus { border-color: var(--c-accent); background: rgba(0,229,255,0.18); outline: none; }
#gate-box.shake > #gate-pw, #gate-box.shake > #gate-ok { animation: gate-shake 0.35s; }   /* 틀리면 칸 · 단추만 흔든다(아래 기종 카드는 그대로) */
@keyframes gate-shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-8px); } 75% { transform: translateX(8px); } }
/* ── ❓ 도움말 창(31-help.js) — 탭 넷(사용 안내 · 단추와 기능 · 처음 안내 · 새 기능) · 아래 '시작하기' 줄은 켤 때 띄운 때만 ── */
#help-overlay {
  position: fixed; inset: 0; z-index: 30010;
  background: rgba(0,0,0,0.72);
  display: flex; align-items: center; justify-content: center;
}
#help-panel {
  width: min(640px, 94vw); max-height: 86vh;
  background: #0c1118; border: 1px solid #3a6ea5; border-radius: 10px;
  display: flex; flex-direction: column; overflow: hidden;
  box-shadow: 0 8px 40px rgba(0,0,0,0.8);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}
#help-head {
  display: flex; justify-content: space-between; align-items: center;
  padding: 10px 14px; background: #101a28;
  color: var(--c-link); font-size: 14px; font-weight: bold; letter-spacing: 0.5px;
}
#help-head button {
  background: none; border: none; color: #ff6655; font-size: 16px; font-weight: bold;
  cursor: pointer; padding: 0 4px;
}
#help-tabs { display: flex; flex-wrap: wrap; gap: 2px; padding: 0 10px; background: #101a28; border-bottom: 1px solid #24405e; }
#help-tabs button { background: none; border: 1px solid transparent; border-bottom: 0; border-radius: 6px 6px 0 0; margin-bottom: -1px;
  color: #8fa6b6; font-size: 12px; padding: 6px 10px; cursor: pointer; }
#help-tabs button.on { background: #0c1118; border-color: #24405e; color: #ffd54f; font-weight: bold; }
#help-tabs button.dot::after { content: ' ●'; color: #ffd23a; font-size: 9px; }
@media (max-width: 480px) { #help-tabs { padding: 0 6px; } #help-tabs button { padding: 6px 6px; font-size: 11.5px; } #help-body { padding: 8px 12px; } }
#help-body {
  padding: 10px 16px; overflow-y: auto; -webkit-overflow-scrolling: touch; flex: 1 1 auto; min-height: 120px;
  color: #ccc; font-size: 12px; line-height: 1.55;
}
#help-body h3 { color: #8ac6ff; font-size: 12px; margin: 10px 0 4px; letter-spacing: 0.5px; }
#help-body ul { margin: 0 0 4px; padding-left: 18px; }
#help-body li { margin-bottom: 2px; }
#help-body b { color: #ffd54f; font-weight: bold; }
#help-body table {
  width: 100%; border-collapse: collapse; margin: 4px 0; font-size: 11px;
}
#help-body td { border: 1px solid #223349; padding: 3px 7px; }
#help-body td b { color: #7fffb0; }
#help-body .help-note { color: #778; font-size: 10px; margin-top: 4px; }
#help-body .help-list, #help-body .help-tour, #help-body .hc-card { font-size: 13px; }
#help-body .help-list > div { padding: 6px 0; border-bottom: 1px solid #22313d; }
#help-body .help-list b, #help-body .help-tour b, #help-body .hc-card > b { display: block; color: var(--c-accent); margin-bottom: 2px; }
#help-body .help-tour { margin: 4px 0 8px; padding-left: 22px; }
#help-body .help-tour li { margin-bottom: 8px; }
#help-body .hc-card { border: 1px solid #22313d; border-radius: 6px; padding: 6px 10px; margin-bottom: 8px; }
#help-body .hc-news { font-size: 13px; border: 1px solid #22313d; border-radius: 6px; padding: 6px 10px; margin-bottom: 10px; }
#help-body .hc-news > b { display: block; color: var(--c-accent); margin-bottom: 4px; }
#help-body .hc-news-item { padding: 4px 0; border-top: 1px dashed #22313d; }
#help-body .hc-news-item i { font-style: normal; color: #7f93a3; font-size: 11px; }
#help-body .hc-news-item ul { margin: 2px 0 0; padding-left: 18px; }
#help-body .hc-news-item.new > b::after { content: ' 새'; color: var(--c-ok); font-size: 11px; }
#help-body .hc-card.on { border-color: var(--c-accent); }
#help-body .hc-card ol { margin: 0; padding-left: 20px; line-height: 1.6; }
#help-foot {
  display: flex; justify-content: space-between; align-items: center;
  padding: 9px 14px; background: #101a28; border-top: 1px solid #24405e;
}
#help-overlay:not(.launch) #help-foot { display: none; }
#help-foot label { color: #99a; font-size: 11px; display: flex; align-items: center; gap: 6px; cursor: pointer; }
#help-foot button {
  background: #14324f; border: 1px solid #4a90d9; color: #8ac6ff;
  font-size: 12px; font-weight: bold; padding: 7px 20px; border-radius: 5px; cursor: pointer;
}
#help-foot button:active { background: #1e4a75; color: #fff; }

/* ── UPPER CONSOLE(상부 콘솔 · js/17-upper.js) — 1000×950 설계 크기를 창에 맞춰 통째로 줄이고 키운다 ── */
#ovhd-wrap, #lcon-wrap { position: relative; overflow: hidden; background: #15171a; }
/* SYSTEM 창(js/18-system.js) — 캔버스 하나에 MFD 계통 화면 */
#sysp-wrap { position: relative; overflow: hidden; background: #000; }
#grip-wrap { position: relative; overflow: auto; background: #0b0e12; }
#grip-wrap .grip-row { display: flex; gap: 10px; justify-content: center; align-items: stretch; height: 100%; padding: 8px; box-sizing: border-box; }
#grip-wrap .grip-cell { flex: 1 1 0; min-width: 0; max-width: 460px; display: flex; flex-direction: column; align-items: center; }
#grip-wrap .grip-t { color: #8fa6b6; font: bold 11px 'Helvetica Neue', Arial, sans-serif; letter-spacing: 1px; margin: 2px 0 4px; }
#grip-wrap .grip-cell > div:last-child { flex: 1 1 auto; min-height: 0; width: 100%; display: flex; justify-content: center; }
#grip-wrap svg { height: 100%; width: auto; max-width: 100%; touch-action: none; user-select: none; }
#sysp-wrap canvas { display: block; }
/* SYSTEM 창 Map 화면(18-system.js) — 큰 칸에 얹은 2D 지도 */
/* SAR CONTROL(24-sar.js) — 함정 설정창과 같은 꼴 */
#sar-panel { display: none; position: fixed; top: 70px; right: 130px; z-index: 1200; width: 214px; background: #111;
  border: 1.5px solid #2a2a2a; border-radius: 10px; padding: 10px; font-family: Arial, sans-serif; color: #cde;
  box-shadow: 0 8px 24px rgba(0,0,0,0.85); }
#sar-panel .sar-hd { color: #ff9a3c; font-size: 10px; font-weight: bold; text-align: center; letter-spacing: 1px;
  border-bottom: 1px solid #222; padding-bottom: 6px; margin-bottom: 8px; position: relative; cursor: grab; user-select: none; touch-action: none; }
#sar-panel .sar-in { display: flex; gap: 3px; } #sar-panel .sar-in input { flex: 1; min-width: 0; background: #0b0b0b; color: #eee; border: 1px solid #3a3a3a; border-radius: 3px; font-size: 11px; padding: 3px 4px; } #sar-panel .sar-in .ship-tab { flex: none; width: auto; padding: 3px 7px; }
#sar-panel .sar-hint { color: #777; font-size: 9px; line-height: 1.3; margin: 2px 0 4px; } #sar-panel .sar-pos { color: #ffcc66; font-size: 10px; font-family: monospace; margin: 3px 0; }
#sar-panel .sar-geo { display: flex; flex-direction: column; gap: 2px; font-size: 10px; color: #aaa; } #sar-panel .sar-geo-it { text-align: left; background: #1a1a1a; border: 1px solid #333; color: #ddd; border-radius: 3px; padding: 3px 5px; cursor: pointer; font-size: 10px; }
#sar-panel .sar-geo-it b { display: block; color: #fff; } #sar-panel .sar-geo-it span { display: block; color: #889; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#sar-panel { width: 250px; }
#sar-panel .sar-x { position: absolute; right: -2px; top: -4px; background: none; border: 0; color: #888; font-size: 13px; cursor: pointer; }
#sar-panel .sar-on { width: 100%; background: #1a1a1a; border: 1px solid #3a3a3a; color: #ccc; border-radius: 4px; padding: 6px 0; font-size: 11px; font-weight: bold; cursor: pointer; }
#sar-panel .sar-on span { color: #888; } #sar-panel .sar-on.on { border-color: #33cc55; } #sar-panel .sar-on.on span { color: #4ade80; }
#sar-panel .sar-lbl { color: #666; font-size: 8px; letter-spacing: .5px; margin: 8px 0 4px; }
#sar-panel .sar-lbl b { font-size: 8px; }
#sar-panel .sar-row { display: flex; gap: 4px; }
#sar-panel .sar-row .ship-tab { font-size: 10px; padding: 6px 0; touch-action: none; }
#sar-panel .sar-row .ship-tab.sar-h { font-size: 12px; padding: 9px 0; }   /* 27 — 위 .sar-row .ship-tab 보다 구체적으로 */
#sar-panel .sar-st { margin: 8px 0; padding-top: 6px; border-top: 1px solid #1e1e1e; font-size: 10px; line-height: 16px; }
#sar-panel .sar-st b { color: #fff; }
#sar-panel .sar-bar { height: 6px; background: #222; border-radius: 3px; overflow: hidden; margin: 3px 0; }
#sar-panel .sar-bar i { display: block; height: 100%; }
/* HOIST CAM — SYSTEM 창 Video(HOIST) 큰 칸 */
#sysp-hoist { position: absolute; z-index: 3; overflow: hidden; background: #000; }
#sysp-hoist .hcam-map { position: absolute; inset: 0; }
#sysp-hoist .hcam-hud { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
#sysp-map { display: none; position: absolute; z-index: 2; overflow: hidden; background: #000; }
#sysp-map > #map-wrap { position: absolute; inset: 0; width: 100%; height: 100%; }
#ovhd-stage, .ov-stage { position: absolute; left: 0; top: 0; transform-origin: 0 0; user-select: none; -webkit-user-select: none; touch-action: none;
  font-family: var(--f-ui); color: #eef0f2; }
.ov-reset-btn { position: absolute; right: 6px; bottom: 6px; z-index: 2; background: #22262b; color: #9ab; border: 1px solid #3a4250;
  border-radius: 4px; font-size: 10px; padding: 3px 8px; cursor: pointer; }
.ov-plate { position: absolute; background: linear-gradient(#35383c, #2a2d30); border: 2px solid #111; border-radius: 6px;
  box-shadow: inset 0 0 0 1px #474b50, 0 2px 6px #000; }
.ov-screw { position: absolute; width: 12px; height: 12px; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #777, #222);
  box-shadow: inset 0 0 0 1px #111; }
.ov-screw::after { content: ''; position: absolute; left: 2px; right: 2px; top: 5px; height: 2px; background: #111; }
.ov-screw.a { left: 8px; top: 8px; } .ov-screw.b { right: 8px; top: 8px; } .ov-screw.c { left: 8px; bottom: 8px; } .ov-screw.d { right: 8px; bottom: 8px; }
.ov-plate > div { position: absolute; width: 0; height: 0; }
.ov-title, .ov-pl, .ov-rl, .ov-lbl { position: absolute; left: 0; transform: translateX(-50%); white-space: nowrap; text-align: center;
  font-weight: bold; letter-spacing: .3px; pointer-events: none; }
.ov-title { bottom: 42px; font-size: 13px; line-height: 1.05; }
.ov-sub { font-size: 9px; font-weight: bold; }
.ov-pl { font-size: 10px; }
.ov-pl.top { top: -40px; } .ov-pl.bot { top: 27px; }
.ov-pl.side { left: -18px; top: -6px; transform: translateX(-100%); }
.ov-lbl { transform: translate(-50%, -50%); font-size: 13px; } .ov-lbl.sm { font-size: 10px; }
.ov-br, .ov-plate > .ov-br { height: 8px; border: 2px solid #dde; border-bottom: none; }   /* 27 — .ov-plate > div(높이 0)보다 구체적으로 */
.ov-br span { position: absolute; left: 50%; top: -9px; transform: translateX(-50%); background: #32353a; padding: 0 6px;
  font-size: 13px; font-weight: bold; white-space: nowrap; }
/* 토글 */
.ov-tg, .ov-guard, .ov-rot, .ov-pb, .ov-th { cursor: pointer; }
.ov-bez { position: absolute; left: -12px; top: -12px; width: 24px; height: 24px; border-radius: 50%;
  background: radial-gradient(circle, #6a6d70 30%, #2a2c2e 70%); box-shadow: 0 0 0 2px #0e0f10, 0 2px 3px #000; }
.ov-lever { position: absolute; left: 7px; width: 10px; height: 19px; border-radius: 5px;
  background: linear-gradient(90deg, #8d9095, #f2f3f4 45%, #9a9da1); box-shadow: 0 2px 3px rgba(0,0,0,.6); transition: all .08s; }
[data-p="up"] .ov-lever { bottom: 10px; }
[data-p="dn"] .ov-lever { top: 10px; }
[data-p="mid"] .ov-lever { top: 5px; left: 5px; width: 14px; height: 14px; border-radius: 50%; }
.ov-tg.red .ov-lever { background: linear-gradient(90deg, #5c1010, #d43a32 45%, #6b1512); }
.ov-tg.big .ov-lever { left: 6px; width: 12px; height: 22px; }
.ov-tg.paddle .ov-lever { left: 5px; width: 14px; border-radius: 2px; background: linear-gradient(90deg, #6a5e4c, #c9b89a 45%, #6a5e4c); }
.ov-tg.tiny .ov-title { font-size: 11px; }
/* 덮개 스위치 */
.ov-cover { z-index: 2; position: absolute; left: -24px; top: -66px; width: 48px; height: 118px; border-radius: 6px 6px 4px 4px;
  background: linear-gradient(90deg, #6d0f0f, #d0302a 45%, #7a1210); box-shadow: 0 4px 6px #000; transform-origin: 50% 0;
  transition: transform .15s; display: flex; align-items: flex-end; justify-content: center; cursor: pointer; }
.ov-cover b { color: #f4f4f4; font-size: 40px; line-height: 1; margin-bottom: 14px; }
.ov-guard.open .ov-cover { transform: translateY(-28px) scaleY(.32); }
.ov-guard .ov-title { bottom: 74px; }
.ov-guard.hazard .ov-cover { left: -46px; top: -24px; width: 92px; height: 56px; border-radius: 3px;
  background: repeating-linear-gradient(135deg, #e8b012 0 9px, #1a1a1a 9px 18px); border: 3px solid #e8b012; }
.ov-guard.hazard .ov-title { bottom: 30px; font-size: 11px; color: #111; background: #e8b012; padding: 1px 4px; z-index: 1; }
.ov-guard.hazard.open .ov-cover { transform: translateY(-34px) scaleY(.25); }
/* 노브 */
.ov-knob { position: absolute; left: -30px; top: -30px; width: 60px; height: 60px; border-radius: 50%;
  background: radial-gradient(circle at 42% 35%, #e4e6e8, #9a9ea2 55%, #5a5d60); box-shadow: 0 4px 8px #000, 0 0 0 3px #1c1d1f;
  transition: transform .12s; }
.ov-ptr { position: absolute; left: 27px; top: 3px; width: 5px; height: 27px; border-radius: 3px; background: #fbfbfb; box-shadow: 0 0 0 1px #333; }
.ov-rot.sm .ov-knob { left: -22px; top: -22px; width: 44px; height: 44px; }
.ov-rot.sm .ov-ptr { left: 19px; height: 20px; }
.ov-rot.dim .ov-knob { box-shadow: 0 4px 8px #000, 0 0 0 3px #1c1d1f, 0 0 0 6px #d8d8d8; }
.ov-rl { transform: translate(-50%, -50%); font-size: 10.5px; pointer-events: auto; cursor: pointer; padding: 5px 6px; border-radius: 4px; }
/* 터치 영역 — 글자 쪽을 누르면 그 위치로(17-upper.js _ovhdZones). 누르는 동안 살짝 밝힌다 · ZONES 로 테두리를 본다 */
.ov-hit { position: absolute; border-radius: 4px; cursor: pointer; z-index: 1; -webkit-tap-highlight-color: transparent; }
.ov-hit:active, .ov-rl:active { background: rgba(255, 255, 255, 0.10); }
.ov-zones .ov-hit { outline: 1px dashed rgba(0, 229, 255, 0.75); background: rgba(0, 229, 255, 0.06); }
.ov-zones .ov-rl { outline: 1px dashed rgba(255, 210, 0, 0.8); }
.ov-zones-btn { position: absolute; right: 62px; bottom: 6px; z-index: 2; background: #22262b; color: #9ab; border: 1px solid #3a4250;
  border-radius: 4px; font-size: 10px; padding: 3px 8px; cursor: pointer; }
.ov-zones-btn.on { color: var(--c-accent); border-color: var(--c-accent); }
.ov-rot .ov-title { bottom: 72px; }
.ov-rot.sm .ov-title { bottom: 56px; }
/* 누름 버튼 · T-핸들 */
.ov-btn { position: absolute; left: -13px; top: -13px; width: 26px; height: 26px; border-radius: 4px;
  background: linear-gradient(#f4f2ea, #c9c6bc); box-shadow: 0 3px 0 #77756d, 0 4px 5px #000; transition: all .05s; }
.ov-lv .ov-slot { position: absolute; left: -9px; top: -15px; width: 18px; border-radius: 9px; background: #0d0e10; box-shadow: inset 0 0 0 2px #1d1f22; }
.ov-lvh { position: absolute; left: -24px; width: 48px; height: 36px; border-radius: 7px; transition: top .12s;
  background: linear-gradient(#e6e8ea, #9fa3a7 55%, #6e7276); box-shadow: 0 4px 6px #000; }
.ov-lvh i { position: absolute; left: 6px; right: 6px; top: 16px; height: 4px; background: #333; border-radius: 2px; }
.ov-lv[data-p="OFF"] .ov-lvh { background: linear-gradient(#ffb3a8, #d9473a 55%, #8a2018); }
/* 하부 콘솔 조작(19-lower.js) — 눌러 두는 사각 버튼 · 키 · 표시등 · 표시창 */
.ov-lpb, .ov-key { cursor: pointer; }
.ov-sq { position: absolute; display: flex; align-items: center; justify-content: center; text-align: center; box-sizing: border-box;
  border-radius: 4px; font-weight: bold; font-size: 11px; line-height: 1.1; color: #6a6e72; pointer-events: none;
  background: linear-gradient(#2c2f33, #1c1e21); box-shadow: 0 0 0 2px #0e0f10, 0 3px 4px #000, inset 0 0 0 1px #4a4f55; transition: all .06s; }
.ov-lpb.in .ov-sq { color: var(--c-caution); text-shadow: 0 0 6px rgba(255,176,0,.7); box-shadow: 0 0 0 2px #0e0f10, 0 1px 2px #000, inset 0 0 0 1px #806020; transform: translateY(1px); }
.ov-lpb.grn.in .ov-sq { color: #5cf07e; text-shadow: 0 0 6px rgba(92,240,126,.7); box-shadow: 0 0 0 2px #0e0f10, 0 1px 2px #000, inset 0 0 0 1px #206030; }   /* 녹색 ON(MPP · AVCS) — 무전기 글씨 빛 */
.ov-key .ov-sq { background: linear-gradient(#e9e7df, #bdbab2); color: #222; box-shadow: 0 3px 0 #77756d, 0 4px 5px #000; }
.ov-key.pressed .ov-sq { transform: translateY(2px); box-shadow: 0 1px 0 #77756d; }
.ov-lamp .ov-sq { font-size: 10px; color: #3c4a3c; background: #111; }
.ov-lamp.on .ov-sq { color: #001a00; background: #3ad13a; box-shadow: 0 0 8px #3ad13a, 0 0 0 2px #0e0f10; }
/* CDU 꺼짐 — 배터리 단독이면 CDU2(기장)는 전원이 없다(36-kuhsys.js) */
#cdu-nopwr { position: absolute; inset: 0; z-index: 50; background: #000; display: none; flex-direction: column; align-items: center; justify-content: center; gap: 8px; color: #445; font: bold 14px Helvetica Neue, Arial, sans-serif; }
#cdu-nopwr b { font-size: 22px; color: #556; }
/* HOCAS MEP CTL — DOI(제어 대상 화면) 표시(36-kuhsys.js) */
#pfd-wrap.hocas-doi, #sysp-wrap.hocas-doi, #map-wrap.hocas-doi { outline: 3px solid #2fe0e0; outline-offset: -3px; }
/* CDU System Tests — Lamp Test: 콘솔 램프 · 눌러 두는 버튼 글씨를 모두 켠다(36-kuhsys.js) */
.lamptest .ov-lamp .ov-sq { color: #001a00; background: #3ad13a; box-shadow: 0 0 8px #3ad13a, 0 0 0 2px #0e0f10; }
.lamptest .ov-lpb .ov-sq { color: var(--c-caution); text-shadow: 0 0 6px rgba(255,176,0,.7); }
/* 절차 훈련판(js/00-edition.js · Flightsimulator) — SIM 모드와 그 조작 버튼을 감춘다 */
/* 절차 훈련판(html.ed-proc) — SIM 조작 버튼도 종합판과 같다. 사이클릭 피치 · 롤만 잠긴다(00-edition.js CYCLIC_LOCK) —
   화면 STICK 의 원형 사이클릭은 흐리게 · 누르지 못하게(GYRO 도 사이클릭이라 감춘다) */
html.ed-proc #vstick .vs-cyc { opacity: 0.3; pointer-events: none; }
html.ed-proc #gyro-btn, html.ed-proc #gyro-align-btn { display: none !important; }
/* CDU 실기 GTC 화면(18-system.js — Fuel Configuration · Video Settings) */
/* 칸이 넘치면 위아래로 밀어 본다(터치 · 휠) — 스크롤 막대를 보여 넘친 칸이 있음을 알린다 */
#mainContentArea { touch-action: pan-y; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; }
#mainContentArea::-webkit-scrollbar { width: 6px; }
#mainContentArea::-webkit-scrollbar-thumb { background: #3f5b70; border-radius: 3px; }
#mainContentArea::-webkit-scrollbar-track { background: transparent; }
.gtc-page .nav-btn { flex: 1; width: auto; max-width: none; height: 32px; min-height: 32px; font-size: 12px; padding: 2px 4px; white-space: nowrap; }
.gtc-sim { padding: 8px 6px 4px; color: #cde; font-size: 12px; border-top: 1px solid #1e2a33; margin-top: 10px; }
.gtc-page { position: relative; padding: 8px 8px 10px; color: #fff; font-family: var(--f-ui); }
.gtc-head { margin: 0 auto 10px; width: fit-content; padding: 2px 18px; border-radius: 0 0 10px 10px; background: linear-gradient(#1d3b52, #0d2234);
  color: #9fe7ff; font-weight: bold; font-size: 13px; letter-spacing: .3px; }
.gtc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.gtc-grid.three { grid-template-columns: 1fr 1fr 1fr; gap: 6px; }
.gtc-btn { min-height: 62px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; cursor: pointer; text-align: center;
  background: linear-gradient(#262b30, #08090a 40%); border: 1px solid #3a4652; border-top: 3px solid #4f6a82; border-radius: 4px;
  box-shadow: 0 2px 4px #000; padding: 6px 4px; user-select: none; }
.gtc-btn:active { filter: brightness(1.4); }
.gtc-t { font-size: 13px; font-weight: bold; color: #fff; }
.gtc-v { font-size: 16px; font-weight: bold; color: #4fe3d0; letter-spacing: .5px; }
.gtc-bar { width: 60%; height: 7px; border-radius: 4px; background: #555; box-shadow: inset 0 1px 2px #000; }
.gtc-bar.on { background: linear-gradient(#b7f27a, #6ccf2a); }
.gtc-rows { margin-top: 10px; display: flex; flex-direction: column; gap: 6px; }
.gtc-row { display: grid; grid-template-columns: 78px 34px 1fr 34px; gap: 4px; align-items: stretch; padding: 4px; border: 1px solid #3a4652; border-radius: 4px; background: #0b0d0f; }
.gtc-rl { font-size: 12px; font-weight: bold; display: flex; flex-direction: column; justify-content: center; }
.gtc-rl b { font-size: 12px; color: #fff; margin-top: 2px; }
.gtc-pm { display: flex; align-items: center; justify-content: center; font-size: 22px; font-weight: bold; color: #cfd8df; cursor: pointer;
  background: linear-gradient(#2a3036, #0b0d0f); border: 1px solid #3a4652; border-top: 2px solid #4f6a82; border-radius: 3px; user-select: none; }
.gtc-pm:active { filter: brightness(1.5); }
.gtc-slide { position: relative; background: #050607; border: 1px solid #2a323a; border-radius: 3px; overflow: hidden; min-height: 34px; }
.gtc-slide i { position: absolute; left: 0; bottom: 0; height: 100%; background: linear-gradient(to top right, #1d6fa8 50%, transparent 50%); }
.gtc-slide u { position: absolute; top: 2px; bottom: 2px; width: 8px; margin-left: -4px; border-radius: 2px; background: linear-gradient(90deg, #2f8f63, #6fe3a7, #2f8f63); }
.gtc-pick { position: absolute; left: 50%; top: 40px; transform: translateX(-30%); width: 42%; display: flex; flex-direction: column; gap: 4px;
  padding: 4px; background: #000; border: 2px solid #5b6b78; border-radius: 4px; box-shadow: 0 6px 16px #000; z-index: 5; }
.gtc-opt { min-height: 40px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 15px; cursor: pointer;
  background: linear-gradient(#262b30, #08090a 40%); border: 1px solid #3a4652; border-top: 3px solid #4f6a82; border-radius: 3px; }
.gtc-opt.sel { color: #4fe3d0; }
/* 하부 콘솔 전원 없음(19-lower.js lconPowerSync) — 버튼 글씨 · 표시등이 꺼진다 */
.lcon-nopwr .ov-lpb.in .ov-sq { color: #555 !important; text-shadow: none !important; }
.lcon-nopwr .ov-lamp.on .ov-sq { color: #3c4a3c !important; background: #111 !important; box-shadow: none !important; }
.lcon-nopwr .npx-led { background: radial-gradient(circle at 40% 35%, #c7c9cc, #6c6f73) !important; box-shadow: 0 0 0 2px #222, 0 0 0 3px #888 !important; }
/* Bell 206 항공전자 스택(js/26-b206radio.js) — 하부 콘솔 자리(980×1400) */
/* Bell 206 — CDU · UPPER CONSOLE 이 없다(00-aircraft.js acScrOk) — 탭 · 단독 · 조종석 버튼을 감춘다 */
html.ac-b206 .page-tab[data-sel="cdu"], html.ac-b206 .page-tab[data-sel="ovhd"], html.ac-b206 .page-tab[data-sel="sysp"], html.ac-b206 #cdu-solo-btn,
html.ac-b206 #ctl3d #cduov-btn, html.ac-b206 #ctl3d #upperc-btn, html.ac-b206 #ctl3d #upperc-btn.show { display: none !important; }
html:not(.ac-aw189):not(.ac-cn235) .page-tab.msn-tab { display: none !important; }
/* AS565MB 팬더 — UPPER CONSOLE · SYSTEM(흰수리 유리 MFD 계통)이 없다(00-aircraft.js acScrOk) */
html.ac-as565 .page-tab[data-sel="ovhd"], html.ac-as565 .page-tab[data-sel="sysp"] { display: none !important; }
html.ac-as565 #pfd-ov { background: transparent; border: 0; box-shadow: none; min-height: 0; min-width: min(260px, calc(100% - 120px)); }   /* Vendor(전탐석) — 흰수리 · CN-235 */
/* CN-235 — 고정익: UPPER CONSOLE · SYSTEM(흰수리 계통) · 회전익 특성 · HOVER 단추가 없다 */
html.ac-cn235 .page-tab[data-sel="ovhd"], html.ac-cn235 .page-tab[data-sel="sysp"], html.ac-cn235 .page-tab[data-sel="lcon"], html.ac-cn235 #ctl3d #lconc-btn, html.ac-cn235 #ctl3d #lconc-btn.show, html.ac-cn235 #ctl3d #upperc-btn, html.ac-cn235 #ctl3d #upperc-btn.show,
html.ac-cn235 [data-act="toggleRotorChar"], html.ac-cn235 [data-act="toggleRcOpt"], html.ac-cn235 [data-act="setRotorDir"],
html.ac-cn235 [data-act="toggleHoverPage"], html.ac-cn235 [data-act="toggleHoverPosition"], html.ac-cn235 [data-act="toggleGspd"] { display: none !important; }
/* ATC 관제석(41-atc.js) */
#atc-wrap { position: relative; container-type: inline-size; }
@container (max-width: 760px) { #atc-root .atc-body { flex-direction: column; } #atc-root .atc-side { width: auto; max-height: 42%; border-left: 0; border-top: 1px solid #1f3a2a; } } #atc-root { position: absolute; inset: 0; display: flex; flex-direction: column; background: #0b1210; color: #cfe8d8; font-family: "Helvetica Neue", Arial, sans-serif; }
#atc-root .atc-top { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; padding: 4px 8px; background: #050906; border-bottom: 1px solid #1f3a2a; font-size: 12px; }
#atc-root .atc-top b { color: #7dffa8; margin-right: 4px; } #atc-root select, #atc-root input { background: #0d1a13; color: #dff; border: 1px solid #2c4a38; border-radius: 3px; font-size: 12px; padding: 2px 4px; }
#atc-root .atc-sp { flex: 1; } #atc-root .atc-b { background: #12251a; border: 1px solid #2c4a38; color: #cfe; border-radius: 4px; padding: 3px 7px; font-size: 11px; cursor: pointer; } #atc-root .atc-b.on { background: #1f6f3f; color: #fff; border-color: #3fd07a; }
#atc-root .atc-body { flex: 1; min-height: 0; display: flex; } #atc-root .atc-scopes { flex: 1; min-width: 0; display: flex; gap: 2px; } #atc-root .atc-scopes canvas { flex: 1; min-width: 0; width: 100%; height: 100%; display: block; }
#atc-root .atc-side { width: 300px; flex: none; overflow-y: auto; border-left: 1px solid #1f3a2a; padding: 6px; font-size: 12px; }
#atc-root .atc-h { color: #7dffa8; font-weight: bold; margin: 6px 0 3px; } #atc-root .atc-list { display: flex; flex-direction: column; gap: 2px; }
#atc-root .atc-t { text-align: left; background: #0d1a13; border: 1px solid #1f3a2a; color: #cfe; border-radius: 3px; padding: 3px 6px; font-size: 11px; cursor: pointer; } #atc-root .atc-t.on { border-color: #ffd23a; color: #ffd23a; }
#atc-root .atc-autorow { display: flex; gap: 6px; align-items: center; margin: 4px 0; font-size: 11px; color: #9fc; } #atc-root .atc-auto { font-size: 12px; padding: 4px 10px; font-weight: bold; } #atc-root .atc-auto.on { background: #8a1f1f; border-color: #ff6b6b; }
#atc-root .atc-par-rd { margin-top: 4px; padding: 4px; background: #08140d; border: 1px solid #1f3a2a; border-radius: 3px; font-size: 11px; } #atc-root .atc-cmd { display: flex; flex-wrap: wrap; gap: 3px; }
#atc-root .atc-in { display: flex; gap: 3px; width: 100%; } #atc-root .atc-in input { flex: 1; min-width: 0; } #atc-root .atc-log { font-size: 11px; font-family: monospace; } #atc-root .atc-log .in { color: #ffd23a; }
@media (max-width: 760px) { #atc-root .atc-body { flex-direction: column; } #atc-root .atc-side { width: auto; max-height: 45%; border-left: 0; border-top: 1px solid #1f3a2a; } }
#atc-root .atc-scopes.v-both { flex-direction: row; } @container (max-width: 700px) { #atc-root .atc-scopes.v-both { flex-direction: column; } }
#atc-reply { display: none; position: fixed; left: 50%; top: 64px; transform: translateX(-50%); z-index: 30010; flex-direction: column; gap: 4px; max-width: min(560px, 94vw); padding: 8px 12px; background: rgba(8,20,13,0.95); border: 1px solid #3fd07a; border-radius: 8px; color: #e8fff0; font-size: 13px; }
#atc-reply b { color: #7dffa8; } #atc-reply div { display: flex; gap: 4px; } #atc-reply .sim-btn { width: auto; flex: none; padding: 3px 10px; margin: 0; }

#msn-wrap { position: relative; overflow: hidden; background: #1b2026; }
html.ac-b206 #lcon-wrap .ov-reset-btn, html.ac-b206 #lcon-wrap .ov-zones-btn { display: none; }   /* 스위치 판이 없다 */
#b206rad { display: flex; flex-direction: column; gap: 6px; background: #121314; font-family: Arial, sans-serif; color: #c9cdd1; }
#b206rad button { font-family: Arial, sans-serif; cursor: pointer; }
.b2r-unit { position: relative; background: linear-gradient(#26292c, #16181a); border: 2px solid #3a3f44; border-radius: 6px; box-shadow: inset 0 0 0 3px #0d0e0f; flex: none; }
.b2r-aud { height: 190px; } .b2r-gns { height: 396px; } .b2r-rad { height: 190px; } .b2r-adf { height: 200px; } .b2r-xp { height: 200px; }
.b2r-brand { position: absolute; left: 28px; top: 12px; font-size: 15px; font-weight: bold; color: #b9bec3; letter-spacing: 1px; }
.b2r-model { position: absolute; right: 30px; top: 12px; font-size: 14px; font-weight: bold; color: #b9bec3; }
.b2r-tag { position: absolute; right: 30px; top: 8px; font-size: 15px; font-weight: bold; color: #b9bec3; letter-spacing: 1px; }
.b2r-knob { position: absolute; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #3a3e42, #0b0c0d 70%); border: 3px solid #5c6166; touch-action: none; cursor: pointer; }
.b2r-knob .b2r-kin { position: absolute; inset: 24%; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #44494e, #111 70%); border: 3px solid #6d7378; }
.b2r-knob.sm { width: 92px; height: 92px; left: 34px; top: 46px; }
.b2r-knob.mic { width: 104px; height: 104px; right: 70px; top: 44px; }
.b2r-knob.big { width: 128px; height: 128px; right: 40px; top: 28px; }
.b2r-knob.big.gl { left: 26px; right: auto; top: auto; bottom: 22px; }
.b2r-knob.big.gr2 { right: 26px; top: auto; bottom: 22px; }
.b2r-knob.mode { width: 92px; height: 92px; right: 60px; top: 26px; }
.b2r-knob.mode .b2r-kin::after { content: ''; position: absolute; left: 50%; top: 6%; width: 4px; height: 40%; margin-left: -2px; background: #ddd; transform-origin: 50% 110%; transform: rotate(var(--a, 0deg)); }
.b2r-knob.xd { position: relative; width: 76px; height: 76px; display: inline-block; margin: 0 46px; }
.b2r-ivl, .b2r-micl { position: absolute; font-size: 13px; font-weight: bold; color: #ff9a3a; }
.b2r-ivl { left: 30px; bottom: 16px; } .b2r-micl { right: 64px; bottom: 16px; } .b2r-ivl b, .b2r-micl b { color: #fff; }
.b2r-cdim { margin-left: 4px; color: #fff; } .b2r-cdim.term { color: #4fc3f7; } .b2r-cdim.apr { color: #7dff3a; }
.b2r-ptt { position: absolute; right: 186px; bottom: 10px; width: 54px; height: 30px; border-radius: 6px; border: 2px solid #5c6166; background: #1b1d1f; color: #ddd; font-weight: bold; font-size: 13px; touch-action: none; cursor: pointer; }
.b2r-ptt.on { background: #b71c1c; border-color: var(--c-warn); color: #fff; }
.b2r-txl { position: absolute; right: 250px; bottom: 16px; font-size: 13px; font-weight: bold; color: var(--c-warn); }
.b2r-gns.tx::after, .b2r-rad.tx::after { content: 'TX'; position: absolute; left: 12px; top: 8px; padding: 1px 6px; border-radius: 3px; background: #b71c1c; color: #fff; font-size: 13px; font-weight: bold; }
.b2r-arow { position: absolute; left: 160px; right: 200px; display: flex; justify-content: space-between; }
.b2r-arow.t { top: 30px; } .b2r-arow.b { top: 112px; }
.b2r-ab { width: 46px; height: 52px; border-radius: 4px; background: #1d1f21; border: 2px solid #4a4f54; display: flex; align-items: center; justify-content: center; padding: 0; }
.b2r-ab i { width: 22px; height: 30px; border-radius: 3px; background: #3a2a22; box-shadow: inset 0 0 4px #000; }
.b2r-ab.on i { background: #ff7a3a; box-shadow: 0 0 10px #ff6a2a, inset 0 0 4px #ffd0a0; }
.b2r-alab { position: absolute; left: 160px; right: 200px; top: 88px; font-size: 15px; font-weight: bold; color: #ff9a3a; text-align: center; letter-spacing: 1px; white-space: nowrap; }
.b2r-sl { position: absolute; left: 160px; font-size: 10px; color: #8a8f94; } .b2r-sl.t { top: 16px; } .b2r-sl.b { top: 168px; }
.b2r-scr { position: absolute; left: 200px; right: 200px; top: 40px; bottom: 70px; background: #1f6fd0; border: 4px solid #0b0c0d; border-radius: 4px; color: #fff; overflow: hidden; font-family: 'Courier New', monospace; font-weight: bold; }
.b2r-scr.off { background: #050607; }
.b2r-boot { position: absolute; inset: 0; padding: 10px 14px; display: flex; flex-direction: column; align-items: flex-start; gap: 2px; font-size: 22px; color: #ffe27a; }
.b2r-boot b { color: #ffe27a; } .b2r-boot i { font-style: normal; color: #9df5c8; font-size: 19px; }
.b2r-ok { position: absolute; right: 14px; bottom: 10px; background: #ffb300; color: #6b3d00; padding: 2px 10px; border-radius: 3px; font-size: 18px; animation: b2rBlink 1s steps(2) infinite; }
.b2r-globe { position: absolute; right: 18px; top: 22px; width: 120px; height: 120px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #8fe64a 0 26%, #2a72d0 27%); border: 3px solid #9df5c8; }
@keyframes b2rBlink { 50% { opacity: 0.25; } }
.b2r-gl { position: absolute; left: 0; top: 0; bottom: 0; width: 34%; background: #000; padding: 8px 6px; box-sizing: border-box; }
.b2r-gf { margin-bottom: 14px; font-size: 22px; } .b2r-gf em { display: block; font-style: normal; font-size: 13px; color: #9aa; }
.b2r-gf b { display: block; color: #3ef; } .b2r-gf span { display: block; color: #fff; } .b2r-gf.foc span { outline: 2px solid #3ef; outline-offset: 1px; }
.b2r-gcdi { position: absolute; left: 6px; bottom: 6px; font-size: 16px; color: #3f3; }
.b2r-gr { position: absolute; left: 34%; right: 0; top: 0; bottom: 0; background: #000; padding: 8px 10px; box-sizing: border-box; }
.b2r-gnav > div { display: flex; justify-content: space-between; font-size: 21px; } .b2r-gnav em { font-style: normal; color: #9aa; } .b2r-gnav b { color: #f6f; }
.b2r-gwpt { color: #fff; font-size: 20px; margin-bottom: 4px; } .b2r-gwpt b { color: #f6f; }
.b2r-cdi { position: absolute; left: 12px; right: 12px; bottom: 10px; height: 18px; border: 2px solid #fff; border-radius: 3px; }
.b2r-cdi.off { text-align: center; font-size: 13px; color: #888; border-color: #555; }
.b2r-cdi i { position: absolute; top: -4px; width: 5px; height: 22px; margin-left: -2px; background: #f6f; }
.b2r-gfpl { font-size: 18px; } .b2r-gfpl em { display: block; font-style: normal; color: #3ef; font-size: 14px; margin-bottom: 4px; } .b2r-gfpl .act { color: #f6f; }
.b2r-gk { position: absolute; width: 56px; height: 56px; border-radius: 6px; background: #1d1f21; border: 2px solid #4a4f54; color: #ddd; font-size: 15px; font-weight: bold; }
.b2r-gk.cflip { left: 120px; top: 60px; } .b2r-gk.vflip { left: 120px; top: 136px; } .b2r-gk.cv { left: 160px; bottom: 30px; width: 40px; height: 40px; font-size: 11px; }
.b2r-gk.crsr { right: 160px; bottom: 30px; width: 40px; height: 40px; font-size: 10px; padding: 0; }
`;
  if (st) st.textContent += css;
  else { const n = document.createElement('style'); n.id = 'app-style'; n.textContent = css; (document.head || document.documentElement).appendChild(n); }
})();
