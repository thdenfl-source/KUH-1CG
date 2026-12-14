// 00-style-c.js — 앱 화면 꾸밈(CSS) 셋째 조각(묶음 D 30 — 00-style-b.js 가 136KB 로 커서 반으로 나눴다). 00-style-b.js 바로 뒤에
//   같은 <style id="app-style"> 에 이어 붙인다(ARC-210 부터 끝까지 · 꾸밈의 차례는 예전과 같다 · 🔍 기능 찾기(65-find.js) 꾸밈도 여기).
// 고칠 때: 아래 CSS 안에 역따옴표(`) · 역빗금 · '${' 를 쓰지 않는다(00-style.js 와 같다).
(function () {
  const st = document.getElementById('app-style');
  const css = String.raw`/* ARC-210(49-arc210.js) — 팬더 하부 콘솔 · CN-235 V/U1 · V/U2 · 위 창 탭 */
.arc-wrap { overflow: auto; background: #15171a; }
.arc-host { display: flex; flex-wrap: wrap; gap: 12px; padding: 12px; justify-content: center; }
#arc-pop { position: fixed; inset: 0; z-index: 9000; background: rgba(0,0,0,.55); display: flex; align-items: center; justify-content: center; }
#arc-pop .arc-pop-box { background: #09090a; border: 1px solid #3a3d42; border-radius: 8px; box-shadow: 0 8px 30px rgba(0,0,0,.7); max-width: 96vw; max-height: 92vh; overflow: auto; }
#arc-pop .arc-pop-t { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 6px 10px; font: bold 13px Arial, sans-serif; color: #e6e9ec; border-bottom: 1px solid #2a2f35; }
#arc-pop .arc-pop-x { background: #22262b; color: #fff; border: 1px solid #444; border-radius: 4px; font-size: 14px; padding: 2px 8px; cursor: pointer; }
.arc-u { width: 440px; max-width: 100%; background: #2a2d31; border: 3px solid #0d0e10; border-radius: 8px; padding: 10px 12px; color: #dfe3e6; font-family: Arial, sans-serif; box-sizing: border-box; }
.arc-name { font-weight: bold; font-size: 15px; letter-spacing: 1px; } .arc-name small { color: #9fd; margin-left: 6px; }
.arc-disp { flex: 1; min-width: 0; margin: 0 8px; background: #071a0c; border: 2px solid #000; border-radius: 4px; padding: 6px 8px; min-height: 74px; font-family: 'Courier New', monospace; color: #6dff8a; }
.arc-disp em { display: block; font-style: normal; font-size: 11px; color: #3fae55; } .arc-disp em i { font-style: normal; color: #6dff8a; font-size: 14px; margin: 0 4px; } .arc-disp em i.cur { background: #6dff8a; color: #071a0c; }
.arc-disp b { display: block; font-size: 28px; letter-spacing: 2px; } .arc-disp b u { text-decoration: none; background: #6dff8a; color: #071a0c; }
.arc-disp span { display: block; font-size: 12px; white-space: nowrap; overflow: hidden; }
.arc-disp.off { background: #050605; } .arc-disp.edit b { color: #ffd23a; } .arc-disp.bad b { color: #ff5a3a; }
.arc-top { align-items: center; } .arc-kw { display: flex; flex-direction: column; align-items: center; gap: 3px; font-size: 11px; color: #b9c0c6; } .arc-kw b { color: #fff; font-size: 12px; min-height: 14px; }
.arc-pull { background: #1d1f21; border: 1px solid #4a4f54; border-radius: 4px; color: #ccc; font-size: 10px; font-weight: bold; padding: 2px 8px; } .arc-pull.on { background: var(--c-caution); color: #000; }
.arc-row { display: flex; justify-content: space-around; align-items: flex-start; margin-top: 6px; }
.arc-kc { display: flex; flex-direction: column; align-items: center; font-size: 11px; color: #b9c0c6; gap: 3px; } .arc-kc b { color: #fff; font-size: 12px; min-height: 14px; }
.arc-knob { position: relative; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #4a4f54, #0b0c0d 70%); border: 3px solid #5c6166; cursor: pointer; touch-action: none; }
.arc-knob.big { width: 74px; height: 74px; } .arc-knob.mid { width: 60px; height: 60px; } .arc-knob.sm { width: 42px; height: 42px; }
.arc-knob i { position: absolute; left: 50%; top: 8%; width: 4px; height: 38%; margin-left: -2px; background: #f2f2ee; border-radius: 2px; transform-origin: 50% 110%; transform: rotate(var(--a, 0deg)); }
.arc-bt button { background: #1d1f21; border: 2px solid #4a4f54; border-radius: 5px; color: #ddd; font-weight: bold; padding: 8px 18px; font-size: 13px; }
.arc-bt button.on { background: var(--c-caution); color: #000; }
/* 팬더 오버헤드(48-panther.js) */
.povhd-wrap { overflow: hidden; background: #0b0b0c; }
.lc-svg .lc-cap.red.on { fill: #e8231c; }
/* 팬더 하부 콘솔(48-panther.js) */
/* AS565MB 팬더 하부 콘솔 실기 배치(js/48d-panther-lowcon.js) — SVG 한 장 · 판을 누르면 확대(.lc-zoom · viewBox) */
.lc-root:not(.lc-zoom) .lc-pl { cursor: zoom-in; } .lc-root:not(.lc-zoom) .lc-pl .lc-c { cursor: pointer; }
.lc-svg .lc-c { cursor: pointer; } .lc-svg .lc-ln { fill: none; stroke: #f1eeec; stroke-width: 1.8; }
.lc-svg .lt { fill: #f4f1ee; font-family: var(--f-ui); font-weight: 600; pointer-events: none; } .lc-svg .lt.bd { font-weight: 700; } .lc-svg .lt.dk { fill: #4b4748; font-weight: 700; }
.lc-svg .ld { font-family: 'Menlo', 'Consolas', 'Courier New', monospace; font-weight: 700; pointer-events: none; white-space: pre; }
.lc-svg .ld.vfd { fill: #58ffb0; letter-spacing: 0.15px; } .lc-svg .ld.lcd { fill: #c9efd2; } .lc-svg .ld.led { fill: #ff6a3c; } .lc-svg .ld .cur { fill: #ffd451; text-decoration: underline; }
.lc-svg .l7on { fill: none; stroke: #ff7a33; stroke-width: 2.3; stroke-linecap: round; } .lc-svg .l7off { fill: none; stroke: #ff7a33; stroke-opacity: .07; stroke-width: 2.3; stroke-linecap: round; } .lc-svg .l7dot { fill: #ff7a33; }
.lc-svg [data-l7="afcs"] .l7on { stroke: #ff3527; } .lc-svg [data-l7="afcs"] .l7off { stroke: #ff3527; }
.lc-svg .ld.ld-hid { opacity: 0; } .lc-svg .l7cur .l7on { stroke: #ffd451; } .lc-svg .l7cur .l7off { stroke: #ffd451; stroke-opacity: .25; } .lc-svg .l7dot.l7cur { fill: #ffd451; }
.lc-svg .ld7 .l7on, .lc-svg [data-l7] .l7on { filter: drop-shadow(0 0 1.2px rgba(255, 122, 51, 0.85)); }
.lc-svg .ld.wht { fill: #f4f4f2; font-family: 'Menlo', 'Consolas', 'Courier New', monospace; font-weight: 700; }   /* ARC-210 · HF — 같은 글씨체 · 흰 글자 */
.lc-svg:not(.oc-svg) .ld.lcd, .lc-svg:not(.oc-svg) .ld.led, .lc-svg .ld.fil { fill: #ff7a33; font-family: 'DIN Condensed', 'Arial Narrow', 'Roboto Condensed', sans-serif; font-weight: 700; letter-spacing: 0.6px; filter: drop-shadow(0 0 1.2px rgba(255, 122, 51, 0.8)); }
.lc-svg .lc-btn { fill: color-mix(in srgb, #222226 var(--lc-k, 100%), #000); stroke: #08080a; stroke-width: 2; } .lc-svg .lc-btn.gk { fill: color-mix(in srgb, #19191b var(--lc-k, 100%), #000); stroke: #5a585b; stroke-width: 1.4; } .lc-svg .lc-btn.blk { fill: #09090b; stroke: #3d3c41; } .lc-svg .lc-btn.gry { fill: color-mix(in srgb, #5b595d var(--lc-k, 100%), #000); stroke: #29282b; } .lc-svg .lc-btn.ghost { fill: #000; fill-opacity: 0; stroke: none; } .lc-svg .lc-btn.pl { fill: color-mix(in srgb, #2c2b2e var(--lc-k, 100%), #000); stroke: #77747a; stroke-width: 1; }
.lc-svg .lc-c:active .lc-btn:not(.ghost) { filter: brightness(1.5); } .lc-svg .lc-c.on > .lc-btn.gk { stroke: #58ffb0; } .lc-svg .lc-c.on > .lc-dash { stroke: #58ffb0; } .lc-svg .lc-c.on > .lc-btn.pl { fill: #a06a00; }
.lc-svg [data-lc="arcSq"].on .lt { fill: #ffd451; }
.lc-svg .lv { display: none; } .lc-svg [data-p="up"] .lv.up, .lc-svg [data-p="mid"] .lv.mid, .lc-svg [data-p="dn"] .lv.dn { display: inline; }
.lc-svg .lc-cap { fill: #17171a; stroke: #050506; stroke-width: 1.5; } .lc-svg .lc-cap.on { fill: #c98500; }
.lc-svg .lc-gd { transition: transform .18s, opacity .18s; } .lc-svg .lc-c.on .lc-gd { transform: translateY(-34px) scaleY(.35); opacity: .55; }
.lc-svg .lc-arw { fill: #3a3d3b; font-family: var(--f-ui); font-weight: 700; pointer-events: none; } .lc-svg .lc-arw.on { fill: #3cff6a; filter: drop-shadow(0 0 4px #2bff5c); }
.lc-svg .lc-lamp { fill: #7a5a26; stroke: #2c1e07; } .lc-svg .lc-lamp.on { fill: #ffb53d; filter: drop-shadow(0 0 5px #ffae2e); }
.lc-svg .lc-sq.amb { fill: #2a1f16; } .lc-svg .lc-sq.amb.on { fill: #ffb9a2; } .lc-svg .lc-sq.grn { fill: #0a1f10; } .lc-svg .lc-sq.grn.on { fill: #27c763; } .lc-svg .lc-sq.fl { fill: #7c4a12; } .lc-svg .lc-sq.fl.on { fill: #f29a1c; }
.lc-svg .lt.cap { fill: #57545a; } .lc-svg .lt.cap.on { fill: #ffd98a; } .lc-svg .lc-bar { fill: #39383d; } .lc-svg .lc-bar.on { fill: #3cff7a; filter: drop-shadow(0 0 4px #3cff7a); }
.lc-svg .lc-ckf { fill: #3a1512; stroke: #000; } .lc-svg .lc-ckf.on { fill: #ff3a2a; filter: drop-shadow(0 0 4px #ff3a2a); }
.lc-svg .lc-rl { stroke: #4a494f; } .lc-svg .lc-c.on .lc-rl { stroke: #3cff7a; } .lc-svg .lc-ldot { fill: #fff; fill-opacity: .75; } .lc-svg .lc-ldot.on { fill: #3cff7a; fill-opacity: 1; }
.lc-svg .lc-c.on > .lc-vcap { stroke: #3cff7a; stroke-width: 3; } .lc-svg .lc-c.on > .lc-pullh { transform: scale(1.14) translateY(-3px); }
.lc-root.night .lt:not(.cap) { fill: #ffe9c4; } .lc-root.night .lt.dk { fill: #000; } .lc-root.night .lc-ln { stroke: #cdb98f; }
.lc-svg .lc-ptr { transition: transform .12s; } .lc-svg .lc-c:not(.on) > .lc-ptr { transform: rotate(-90deg); }
.lc-svg .lc-cover { transition: transform .15s; } .lc-svg [data-lc="fltGuard"].on .lc-cover { transform: translateY(-40px) scaleY(.35); }
.lc-svg .lc-cb0 { fill: color-mix(in srgb, #4e4c50 var(--lc-k, 100%), #000); stroke: #1a191b; stroke-width: 2; } .lc-svg .lc-cb1 { fill: color-mix(in srgb, #3c3a3e var(--lc-k, 100%), #000); stroke: #141315; stroke-width: 2; } .lc-svg .lc-cbk { fill: color-mix(in srgb, #efece8 var(--lc-k, 100%), #000); stroke: #111; } .lc-svg .lc-c.on > .lc-cb1 { stroke: #d8402c; } .lc-svg .lc-c.on > .lc-cbk { fill: #e0442e; height: 10px; }
/* GNS 430 페이지 체계(47-gns430.js) */
.g4-body { position: absolute; left: 10px; right: 10px; top: 8px; bottom: 26px; overflow: hidden; }
.g4-st { position: absolute; left: 0; right: 0; bottom: 0; height: 22px; background: #0a1a3a; border-top: 1px solid #3ef; display: flex; align-items: center; gap: 10px; padding: 0 8px; font-size: 13px; }
.g4-msg { color: #ff0; padding: 0 3px; } .g4-msg.off { color: #334; } .g4-msg.new { background: #ff0; color: #000; animation: g4blink 1s steps(1) infinite; }
@keyframes g4blink { 50% { background: transparent; color: #ff0; } }
.g4-ann { color: #3f3; } .g4-crs { color: #3ef; } .g4-pg { margin-left: auto; color: #3ef; } .g4-ov { color: #fff; }
.g4-pg i { display: inline-block; width: 9px; height: 9px; border: 1px solid #3ef; margin-left: 2px; vertical-align: middle; } .g4-pg i.on { background: #3ef; }
.g4-t { display: block; font-style: normal; color: #3ef; font-size: 14px; margin-bottom: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.g4-r { display: flex; justify-content: space-between; gap: 6px; font-size: 17px; line-height: 1.35; white-space: nowrap; }
.g4-r em { font-style: normal; color: #9aa; font-size: 14px; } .g4-r b { color: #fff; overflow: hidden; text-overflow: ellipsis; } .g4-r.cur b { background: #3ef; color: #000; padding: 0 3px; }
.b2r-gnav.g4-nav .g4-r b { color: #f6f; } .b2r-gnav.g4-nav .g4-xtk b { color: #fff; }
.b2r-gnav > .g4-2c, .g4-2c { display: grid; grid-template-columns: 1fr 1fr; column-gap: 14px; }
.b2r-cdi.g4-cdi { position: relative; left: auto; right: auto; bottom: auto; margin: 4px 2px 8px; }
.g4-li { display: flex; gap: 8px; font-size: 15px; line-height: 1.45; white-space: nowrap; overflow: hidden; padding: 0 2px; }
.g4-li span { flex: 1; overflow: hidden; } .g4-li span:first-child { flex: 1.5; }
.g4-li.cur { background: #3ef; color: #000; } .g4-li.act { color: #f6f; } .g4-li.act.cur { color: #000; } .g4-li.dim { color: #667; } .g4-li.g4-hd { color: #9aa; font-size: 12px; }
.g4-pop { position: absolute; left: 5%; right: 5%; top: 6%; background: #000; border: 2px solid #3ef; padding: 6px 8px; }
.g4-pop .g4-li { display: block; }
.g4-id { font-size: 28px; letter-spacing: 4px; margin: 0 0 4px; color: #fff; } .g4-id span.cur { background: #3ef; color: #000; } .g4-id span.fill { color: #6a7a8a; }
.g4-act { text-align: center; margin-top: 6px; font-size: 17px; background: #3ef; color: #000; animation: g4blink2 1s steps(1) infinite; } .g4-act.off { background: none; color: #556; animation: none; }
@keyframes g4blink2 { 50% { background: transparent; color: #3ef; } }
canvas.g4-map { position: absolute; left: 0; top: 0; width: 100%; height: calc(100% - 22px); display: block; }
.g4-ll { font-size: 16px; color: #fff; margin: 2px 0 4px; } .g4-wid { font-size: 26px; color: #fff; display: inline-block; padding: 0 4px; } .g4-wid.cur { background: #3ef; color: #000; }
.g4-hint { font-size: 11px; color: #6f8396; margin-top: 6px; font-family: Arial, sans-serif; font-weight: normal; white-space: normal; }
.g4-bars { display: flex; align-items: flex-end; gap: 4px; height: 96px; margin-top: 8px; }
.g4-sb { flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; } .g4-sb i { width: 100%; background: #3cf; display: block; } .g4-sb span { font-size: 10px; color: #9aa; }
.b2r-gbtm { position: absolute; left: 200px; right: 200px; bottom: 16px; display: flex; justify-content: space-around; }
.b2r-gb { background: #1d1f21; border: 2px solid #4a4f54; border-radius: 5px; color: #ddd; font-size: 15px; font-weight: bold; padding: 8px 12px; }
.b2r-gright { position: absolute; right: 22px; top: 40px; width: 160px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.b2r-gright .b2r-gb { padding: 12px 4px; }
.b2r-pwr { position: absolute; width: 40px; height: 40px; border-radius: 50%; background: radial-gradient(circle, #555, #111); border: 3px solid #777; }
.b2r-pwr.on { border-color: #3c3; }
.b2r-gns .b2r-pwr { left: 40px; top: 50px; }
.b2r-rad .b2r-pwr { right: 236px; top: 80px; }
.b2r-pl { position: absolute; right: 178px; top: 76px; font-size: 12px; font-weight: bold; color: #aaa; text-align: center; }
.b2r-disp { position: absolute; left: 50px; right: 300px; top: 34px; height: 92px; background: #080606; border-radius: 4px; border: 2px solid #2a2d30;
  display: flex; align-items: center; justify-content: space-around; }
.b2r-disp small { font-size: 16px; font-weight: bold; color: #ff4a22; }
.b2r-ann { position: absolute; left: 8px; top: 8px; } .b2r-fl { position: absolute; left: 10px; bottom: 10px; } .b2r-alt { position: absolute; left: 41%; top: 6px; } .b2r-r { position: absolute; left: 55%; top: 6px; }
.b2r-ul, .b2r-sl2 { position: absolute; top: 132px; font-size: 13px; font-weight: bold; color: #aaa; }
.b2r-ul { left: 170px; } .b2r-sl2 { left: 420px; }
.b2r-flip { position: absolute; left: 270px; bottom: 8px; width: 66px; height: 32px; background: #e8e4da; border: 0; border-radius: 3px; font-size: 18px; font-weight: bold; color: #333; }
.b2r-abtn { position: absolute; left: 120px; bottom: 6px; display: flex; gap: 20px; }
.b2r-wb { background: #e8e4da; border: 0; border-radius: 3px; font-size: 13px; font-weight: bold; color: #333; padding: 8px 12px; }
.b2r-wb.on { background: #ffd27a; }
.b2r-xp .b2r-disp { left: 150px; right: 220px; top: 20px; }
.b2r-wb.idt { position: absolute; left: 24px; top: 46px; padding: 14px 16px; }
.b2r-wb.vfr { position: absolute; right: 40px; bottom: 16px; padding: 12px 16px; }
.b2r-xk { position: absolute; left: 70px; bottom: 6px; }
.b2r-xml { position: absolute; right: 30px; top: 122px; font-size: 10px; font-weight: bold; color: #aaa; }
.b2r-xmv { position: absolute; right: 86px; top: 4px; font-size: 13px; font-weight: bold; color: #ff9a3a; }
/* NAT NPX138 FM TRANSCEIVER(js/22-npx138.js) — 하부 콘솔 ⑧ */
#npx { background: linear-gradient(#2a2c2f, #1b1c1f); border-radius: 4px; box-shadow: inset 0 0 0 2px #0c0d0f, inset 0 0 0 3px #3a3e44; color: #e8e8e8; font-family: Arial, sans-serif; }
.npx-title { position: absolute; left: 14px; width: 290px; top: 1px; text-align: center; font: bold 9px Arial; letter-spacing: .5px; }
.npx-lcd { position: absolute; left: 14px; top: 12px; width: 290px; height: 50px; box-sizing: border-box; padding: 2px 5px;
  background: #0a1a0c; border: 3px solid #08090a; border-radius: 3px; box-shadow: inset 0 0 12px #000;
  color: #66e07a; font: bold 19px 'Courier New', monospace; line-height: 22px; opacity: var(--npx-dim, 1); text-shadow: 0 0 3px rgba(102,224,122,.5); }
.npx-lcd.off { color: transparent; text-shadow: none; }
.npx-row { display: flex; white-space: pre; }
.npx-row span { width: 17.4px; text-align: center; }
.npx-row span.npx-cur { animation: npxBlink .8s steps(1) infinite; }
@keyframes npxBlink { 50% { color: transparent; text-shadow: none; } }
.npx-g { font-style: normal; font-size: 9px; line-height: 9px; display: inline-block; width: 10px; word-break: break-all; vertical-align: middle; }
.npx-l { position: absolute; width: 60px; text-align: center; font: bold 7.5px Arial; color: #ddd; pointer-events: none; }
.npx-l.s { font-size: 8px; }
#npx.edit .npx-l { opacity: .55; }
.npx-line { position: absolute; height: 1px; background: #bbb; pointer-events: none; }
.npx-tog, .npx-rock { position: absolute; width: 30px; height: 30px; cursor: pointer; touch-action: none; }
.npx-rock { height: 26px; }
.npx-tog::before { content: ''; position: absolute; left: 7px; top: 7px; width: 16px; height: 16px; border-radius: 50%;
  background: radial-gradient(#d8dadc, #7d8085); box-shadow: 0 0 0 1px #000, 0 2px 3px #000; }
.npx-tog b { position: absolute; left: 10px; top: 10px; width: 10px; height: 10px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #fff, #a9adb2); box-shadow: 0 0 0 1px #333; transition: transform .08s; }
.npx-tog[data-pos="ID"] b, .npx-tog[data-pos="CH"] b { transform: translateX(-6px); }
.npx-tog[data-pos="TX"] b, .npx-tog[data-pos="ST"] b { transform: translateX(6px); }
.npx-tog[data-pos="RX"] b, .npx-tog[data-pos="GDTX"] b, .npx-tog[data-pos="GD2"] b { transform: translateY(6px); }
.npx-tog[data-pos="SCAN"] b, .npx-tog[data-pos="GD1"] b { transform: translateY(-6px); }
.npx-rock b { position: absolute; left: 7px; top: 2px; width: 16px; height: 22px; border-radius: 8px; background: linear-gradient(90deg, #8d9095, #e9ebed 45%, #8d9095);
  box-shadow: 0 0 0 1px #000, 0 2px 3px #000; }
.npx-rock b::after { content: ''; position: absolute; left: 6px; top: 4px; width: 4px; height: 14px; border-left: 1px solid #555; border-right: 1px solid #555; }
.npx-rock:active b { filter: brightness(.85); }
.npx-sq { position: absolute; width: 26px; height: 26px; border-radius: 50%; border: 0; cursor: pointer; padding: 0;
  background: radial-gradient(circle at 40% 35%, #fff, #c9cbce 60%, #8d9095); box-shadow: 0 0 0 1px #000, 0 3px 4px #000; }
.npx-sq:active { transform: translateY(1px); filter: brightness(.9); }
.npx-knob { position: absolute; width: 36px; height: 36px; border-radius: 50%; cursor: pointer; touch-action: none;
  background: #111; box-shadow: 0 0 0 2px #050505, 0 3px 5px #000; }
.npx-cap { position: absolute; inset: 3px; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #6a6d72, #33363a); transition: transform .1s; }
.npx-cap i { position: absolute; left: 14px; top: 1px; width: 2px; height: 7px; background: #fff; }
.npx-cap span { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font: bold 9px Arial; color: #eee; }
.npx-led { position: absolute; width: 14px; height: 14px; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #c7c9cc, #6c6f73); box-shadow: 0 0 0 2px #222, 0 0 0 3px #888; }
.npx-led.rx { background: radial-gradient(circle at 40% 35%, #ffe08a, #ff9d00); box-shadow: 0 0 0 2px #222, 0 0 8px #ffa000; }
.npx-led.tx { background: radial-gradient(circle at 40% 35%, #b7ffb7, #20d020); box-shadow: 0 0 0 2px #222, 0 0 8px #30e030; }
.npx-logo { position: absolute; left: 436px; top: 96px; font: bold italic 14px Arial; color: #eee; letter-spacing: -.5px; pointer-events: none; }
/* Wulfsberg C-5000 CMC(js/21-c5000.js) — 하부 콘솔 ⑦ */
.ov-html { position: absolute; }
#c5k { background: linear-gradient(#26292d, #17191c); border-radius: 6px; box-shadow: inset 0 0 0 2px #0c0d0f, inset 0 0 0 3px #3a3e44; color: #eee; font-family: Arial, sans-serif; }
.c5-brand { position: absolute; left: 0; right: 0; top: 4px; text-align: center; font: bold 13px Arial; letter-spacing: 4px; color: #e8e8e8; }
.c5-lcd { position: absolute; left: 62px; top: 24px; width: 372px; height: 78px; box-sizing: border-box; padding: 8px 10px;
  background: #061309; border: 4px solid #0b0c0d; border-radius: 3px; box-shadow: inset 0 0 14px #000;
  color: #5cf07e; font: bold 21px 'Courier New', monospace; line-height: 29px; opacity: var(--c5-dim, 1); text-shadow: 0 0 4px rgba(92,240,126,.5); }
.c5-lcd.off { color: transparent; text-shadow: none; }
.c5-row { white-space: pre; display: flex; }
.c5-row span { width: 17.6px; text-align: center; }
.c5-row span.c5-cur { background: #5cf07e; color: #061309; text-shadow: none; }
/* C-5000 NORMAL/GUARD 고르기 — _ 커서(밑줄) · 첫 1 위의 ‾ 표시 */
.c5-row span { box-sizing: border-box; border-top: 2px solid transparent; border-bottom: 2px solid transparent; }
.c5-row span.c5-ul { border-bottom-color: #5cf07e; }
.c5-row span.c5-ovl { border-top-color: #5cf07e; }
.c5-soft { position: absolute; left: 18px; width: 34px; height: 28px; border-radius: 4px; border: 0; cursor: pointer;
  background: linear-gradient(#e9e7df, #bdbab2); box-shadow: 0 3px 0 #77756d, 0 4px 5px #000; }
.c5-soft.up { top: 32px; } .c5-soft.dn { top: 68px; }
.c5-soft:active, .c5-key:active { transform: translateY(2px); box-shadow: 0 1px 0 #77756d; }
.c5-pad { position: absolute; left: 132px; top: 114px; width: 216px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; }
.c5-key { height: 37px; border: 0; border-radius: 4px; cursor: pointer; padding: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
  background: linear-gradient(#e9e7df, #bdbab2); color: #222; box-shadow: 0 3px 0 #77756d, 0 4px 5px #000; line-height: 1; }
.c5-key b { font-size: 15px; } .c5-key i { font-style: normal; font-size: 9px; font-weight: bold; margin-top: 2px; }
.c5-tag { position: absolute; top: 112px; width: 110px; text-align: center; font: bold 11px Arial; color: #ddd; }
.c5-tag.vol { left: 12px; } .c5-tag.sel { left: 358px; }
.c5-knob { position: absolute; top: 128px; width: 110px; height: 110px; border-radius: 50%; cursor: pointer; touch-action: none;
  background: repeating-conic-gradient(#2a2c30 0 6deg, #15171a 6deg 12deg); box-shadow: 0 0 0 3px #0c0d0f, 0 4px 8px #000; }
.c5-knob.vol { left: 12px; } .c5-knob.sel { left: 358px; }
.c5-inner { position: absolute; left: 18%; top: 18%; width: 64%; height: 64%; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  background: repeating-conic-gradient(#3a3d42 0 8deg, #26282c 8deg 16deg); box-shadow: 0 0 0 2px #0c0d0f, 0 2px 4px #000; }
.c5-push { width: 50%; height: 50%; border-radius: 50%; background: radial-gradient(#55595f, #2a2c30); box-shadow: 0 0 0 1px #0c0d0f;
  display: flex; align-items: center; justify-content: center; text-align: center; font: bold 7.5px Arial; color: #eee; line-height: 1.1; }
.ov-disp { position: absolute; display: flex; align-items: center; justify-content: center; text-align: center; box-sizing: border-box;
  background: #0b1a10; border: 3px solid #0e0f10; border-radius: 3px; box-shadow: inset 0 0 12px #000;
  color: #59e07a; font: bold 18px 'Courier New', monospace; letter-spacing: 1px; white-space: pre; }
.ov-pb.pressed .ov-btn { transform: translateY(2px); box-shadow: 0 1px 0 #77756d; }
.ov-pb .ov-title { bottom: 22px; }
.ov-thbar { position: absolute; left: -78px; top: -22px; width: 156px; height: 44px; border-radius: 22px;
  background: linear-gradient(#9da1a5, #f2f3f4 30%, #d0d3d6 65%, #7d8085); box-shadow: 0 4px 8px #000;
  display: flex; align-items: center; justify-content: space-between; padding: 0 6px; box-sizing: border-box; transition: transform .12s; }
.ov-thbar::before { content: ''; position: absolute; left: 58px; top: -40px; width: 40px; height: 44px; background: #16171a; border-radius: 4px 4px 0 0; z-index: -1; }
.ov-thbar span { background: #121316; color: #ff3b30; font-weight: bold; font-size: 26px; padding: 1px 12px; border-radius: 3px; letter-spacing: 1px; }
.ov-thbar i { width: 14px; height: 30px; border-radius: 5px; background: #5a1515; box-shadow: inset 0 0 3px #000; }
.ov-th .ov-title { bottom: 58px; }
.ov-th.pulled .ov-thbar { transform: translateY(18px) scale(1.04); }
.ov-th.pulled .ov-thbar i { background: #ff3b30; box-shadow: 0 0 10px #ff3b30; }

/* SIM Mode 창 배치판(07-sim.js simLayoutShow) · 화면 하나만 담는 그릇(본 창에서는 숨긴다) */
.po-screen-host { display: none; }
#simlay { display: none; position: fixed; inset: 0; z-index: 30000; background: rgba(0,0,0,0.72); align-items: center; justify-content: center; }
#simlay.show { display: flex; }
.simlay-box { background: #11161c; border: 1px solid #2c3a48; border-radius: 10px; padding: 18px 20px; width: min(560px, 92vw); color: #cde; font-family: var(--f-ui); }
.simlay-title { font-size: 17px; font-weight: bold; color: var(--c-accent); margin-bottom: 6px; }
.simlay-note { font-size: 12px; color: #8fa6b6; line-height: 1.5; margin-bottom: 12px; }
.simlay-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
.simlay-btn { display: flex; flex-direction: column; gap: 3px; align-items: center; padding: 12px 8px; border-radius: 8px; cursor: pointer;
  background: #1a2129; border: 1px solid #34465a; color: #e8f2f8; font-size: 14px; }
.simlay-btn span { font-size: 10px; color: #8fa6b6; }
.simlay-btn.on { border-color: #3ad13a; background: rgba(58,209,58,0.12); }
.simlay-btn.on span { color: #3ad13a; }
.simlay-foot { display: flex; justify-content: flex-end; gap: 8px; margin-top: 12px; }
.simlay-sm { background: #22262b; color: #9ab; border: 1px solid #3a4250; border-radius: 5px; padding: 6px 12px; cursor: pointer; font-size: 12px; }

/* Simple mode(07-sim.js) — 위 막대에서 고른 창 하나만 화면 가득 */
#simple-bar, #simple-view { display: none; }
body.simple-mode #app, body.simple-mode #solo-bar, body.simple-mode #solo-half-btn { display: none !important; }
/* iPad·iPhone 홈 화면 앱은 상태바(시계·배터리)가 화면 위에 겹친다(black-translucent) — 그만큼 내려 둔다 */
body.simple-mode #simple-bar { display: flex; position: fixed; left: 0; right: 0; top: 0; height: calc(40px + env(safe-area-inset-top)); z-index: 20000;
  padding-top: env(safe-area-inset-top); padding-left: env(safe-area-inset-left); padding-right: env(safe-area-inset-right); box-sizing: border-box;
  background: #0b0e12; border-bottom: 1px solid #263240; }
#simple-bar button { flex: 1 0 auto; min-width: 0; padding: 0 6px; white-space: nowrap; background: transparent; border: none; border-right: 1px solid #1e2732; color: #9fb4c6;
  font: bold 12px 'Helvetica Neue', Arial, sans-serif; letter-spacing: 0.5px; cursor: pointer; }
/* 좁은 화면(휴대폰) — 줄인 이름(CKPT · UPR · LWR …)을 쓰고, 그래도 넘치면 옆으로 밀어 본다(글자가 겹치던 일) */
#simple-bar { overflow-x: auto; overflow-y: hidden; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
#simple-bar::-webkit-scrollbar { display: none; }
#simple-bar .sb-s { display: none; }
#simple-bar .sb-s::before { content: attr(data-s); }
@media (max-width: 720px) { #simple-bar .sb-l { display: none; } #simple-bar .sb-s { display: inline; } #simple-bar button { padding: 0 7px; font-size: 11px; letter-spacing: 0; } }
@media (max-width: 420px) { #simple-bar button { padding: 0 4px; font-size: 10.5px; } body #simple-bar button.simple-exit { padding: 0 6px; } }
#simple-bar button.simple-exit { position: sticky; right: 0; background: #0b0e12; box-shadow: -6px 0 8px #0b0e12; }
#simple-bar button.on { color: var(--c-accent); background: rgba(0,229,255,0.10); box-shadow: inset 0 -3px 0 var(--c-accent); }
#simple-bar button.simple-exit { flex: 0 0 auto; padding: 0 12px; color: var(--c-caution); border-right: none; }
body.simple-mode #simple-view { display: flex; position: fixed; left: 0; right: 0; top: calc(40px + env(safe-area-inset-top)); bottom: 0; background: #000; }
/* 휴대폰 세로(25) — 화면 고르기 막대를 아래로(엄지가 닿는 곳 · 홈 막대만큼 띄운다) · 위는 상태바만큼만 비운다 */
@media (max-width: 520px) and (orientation: portrait) {
  body.simple-mode #simple-bar { top: auto; bottom: 0; height: calc(48px + env(safe-area-inset-bottom)); padding-top: 0; padding-bottom: env(safe-area-inset-bottom);
    border-bottom: none; border-top: 1px solid #263240; }
  #simple-bar button.on { box-shadow: inset 0 3px 0 var(--c-accent); }
  body.simple-mode #simple-view { top: env(safe-area-inset-top); bottom: calc(48px + env(safe-area-inset-bottom)); }
}
#simple-host { flex: 1 1 0; display: flex; flex-direction: column; min-width: 0; min-height: 0; }
#simple-host > .page-content, #simple-host > #pfd-wrap { flex: 1 1 0; }
#pfdov-size { position: static; align-items: center; }
/* CN-235 — 흰수리 FCP(소프트키 · FCP SIMPLE · 아래 줄) 대신 AP 모드 · 페데스탈 노브 띠(#cn-fcp · 43-cn235panel.js) */
html.ac-cn235 #pfd-sk, html.ac-cn235 #fcp-simple, html.ac-cn235 .ctrl-bar > .ctrl-sub-row { display: none !important; }
/* CN-235 화면(위 창 탭 — CENTER · GLARE · OVHD · C/B · CONSOLE · W&B · FMS · RTU · PED · 43-cn235panel.js) */
/* CN-235 페데스탈(43-cn235panel.js · 그림 1-1-10) — 캔버스 한 장(700×1000) */
#pfdov-size span { flex: 0 0 auto; min-width: 34px; text-align: center; color: #9fb4c6; font: bold 10px 'Helvetica Neue', Arial, sans-serif; }
/* ── 손가락으로 쓰는 기기(51-touch.js) — 콘솔 · 무전기 · 오버헤드 단추를 누르기 쉽게 크게 · 확대한 계기판은 손이 끄는 대로 ── */
@media (pointer: coarse) {
  .arc-u button, .g4-k { min-height: 40px; min-width: 40px; font-size: 13px; }
  .arc-knob { min-width: 48px; min-height: 48px; }
  .page-tab { min-height: 36px; }
}
#pfd-wrap.tz-on, .tz-on { touch-action: none; }
#pfd { touch-action: manipulation; }
/* ── 디자인 A(52-design.js) ── */
/* ② 창 위 탭 — 화면마다 제 색(새로 생긴 화면 탭에도) · 옆으로 밀리는 줄은 끝을 흐리게(더 있다는 표시) */
.page-tab[data-sel="povhd"] { --tc: #f5b942; }
.page-tab[data-sel="arc"]   { --tc: #ff9a3c; }
.page-tab[data-sel="m3d"]   { --tc: #7dd3fc; }
.page-tab[data-sel="plan"]  { --tc: #c084fc; }
.page-tab[data-sel="msn"]   { --tc: #f472b6; }
.page-tab[data-sel="atc"]   { --tc: #a3e635; }
.page-tab[data-sel^="cn"]   { --tc: #93c5fd; }
.tabs-scroll.sc-r { -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 28px), transparent); mask-image: linear-gradient(to right, #000 calc(100% - 28px), transparent); }
.tabs-scroll.sc-l { -webkit-mask-image: linear-gradient(to left, #000 calc(100% - 28px), transparent); mask-image: linear-gradient(to left, #000 calc(100% - 28px), transparent); }
.tabs-scroll.sc-l.sc-r { -webkit-mask-image: linear-gradient(to right, transparent, #000 28px, #000 calc(100% - 28px), transparent); mask-image: linear-gradient(to right, transparent, #000 28px, #000 calc(100% - 28px), transparent); }
.tabs-scroll { scroll-behavior: smooth; }
/* ③ 단추 — 모양 · 움직임 · 상태를 한 규칙으로: 누르면 살짝 눌림 · 자판으로 고르면 하늘색 테 · 못 쓰면 흐리게 */
.sim-btn, .page-tab, .arc-u button {
  transition: background var(--ease), border-color var(--ease), color var(--ease), box-shadow var(--ease), transform 0.08s ease;
}
.sim-btn:active, .arc-u button:active, .page-tab.tab-act:active { transform: translateY(1px) scale(0.98); }
.sim-btn:focus-visible, .page-tab:focus-visible, .arc-u button:focus-visible,
.gate-ac-btn:focus-visible, .gate-mode-btn:focus-visible { outline: none; box-shadow: var(--focus); }
.sim-btn:disabled, .sim-btn[aria-disabled="true"], .page-tab:disabled { opacity: 0.45; cursor: not-allowed; transform: none; }
.sim-btn:hover:not(:disabled):not(.on) { border-color: #6a7682; }
.sim-btn.on { box-shadow: inset 0 0 0 1px rgba(0, 238, 0, 0.35), 0 0 6px rgba(0, 238, 0, 0.18); }
/* 경고 · 주의 상태를 단추에도 같은 색으로 — .is-warn(빨강) · .is-caution(황색) · .is-ok(녹색) */
.sim-btn.is-warn { border-color: var(--c-warn) !important; color: var(--c-warn) !important; }
.sim-btn.is-caution { border-color: var(--c-caution) !important; color: var(--c-caution) !important; }
.sim-btn.is-ok { border-color: var(--c-ok2) !important; color: var(--c-ok2) !important; }
/* ── 디자인 B ⑨ — 지도 칸 위 '불러오는 중' · '오프라인' 표(53-design-b.js) ── */
.dz-badge { position: absolute; left: 50%; top: 12px; transform: translateX(-50%); z-index: 40; display: flex; gap: 8px; align-items: center;
  padding: 6px 12px; border-radius: 16px; background: rgba(10, 16, 24, 0.86); border: 1px solid var(--c-line); color: var(--c-text);
  font: 600 var(--fs-md) var(--f-ui); pointer-events: none; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.45); white-space: nowrap; }
.dz-badge i { width: 12px; height: 12px; border-radius: 50%; border: 2px solid var(--c-accent); border-right-color: transparent; animation: dz-spin 0.8s linear infinite; }
.dz-badge.dz-off { top: 44px; border-color: var(--c-caution); color: var(--c-caution); }
.dz-badge.dz-off i { border-color: var(--c-caution); animation: none; border-radius: 2px; }
@keyframes dz-spin { to { transform: rotate(360deg); } }
/* ── 디자인 C(54-design-c.js) ── */
/* ⑦ 첫 화면 — 고르는 단계에서는 상자를 넓혀 기종은 카드 격자 · 화면 모드는 그림 붙은 카드 둘씩 */
#gate-box.choose { width: min(620px, calc(100vw - 24px)); }
#gate-box.choose #gate-ac { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 8px; }
#gate-box.choose #gate-mode { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 8px; }
#gate-box.choose #gate-mode > .gate-sub, #gate-box.choose #gate-mode > #gate-ac, #gate-box.choose #gate-mode > #gate-maint { grid-column: 1 / -1; }
/* 관리 20 — 쓰는 사람(조종 훈련 · 교관 · 정비) · 정비면 🔧 MAINTENANCE 를 맨 앞에 · 지난번 화면 표시(00-gate.js) */
#gate-box.choose #gate-mode > #gate-role { grid-column: 1 / -1; order: -3; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; justify-content: center; }
.gate-role-btn { padding: 6px 14px; border-radius: 16px; border: 1px solid #3a4a5a; background: transparent; color: inherit; cursor: pointer; font: inherit; font-size: 13px; }
.gate-role-btn.on { border-color: var(--c-accent); background: rgba(0,229,255,0.14); }
.gate-role-btn:focus-visible { outline: none; box-shadow: var(--focus); }
#gate-role-hint { flex-basis: 100%; text-align: center; font-size: 11px; color: #9fb3c3; }
#gate-box.choose #gate-mode.role-maint > .gate-sub-maint, #gate-box.choose #gate-mode.role-maint > #gate-maint { order: -2; }
#gate-box.choose #gate-mode.role-maint > .gate-mode-btn { opacity: 0.8; }
#gate-box.choose .gate-mode-btn.last { box-shadow: inset 0 0 0 2px rgba(0,229,255,0.45); }
#gate-box.choose .gate-mode-btn.last b::after { content: ' · 지난번'; font-weight: 400; font-size: 11px; color: #9fb3c3; }
#gate-box.choose .gate-mode-btn { position: relative; align-items: flex-start; text-align: left; padding: 12px 12px 12px 52px; min-height: 64px; }
/* (KUH-1CG 저장소) 로그인 뒤 — 🔧 MAINTENANCE(왼쪽) · Cockpit Mode(오른쪽) 나란히 · 좁은 화면은 위아래 */
#gate-box.choose #gate-mode { grid-template-columns: 1fr 1fr; align-items: stretch; }
#gate-box.choose #gate-mode > #gate-maint { grid-column: auto; order: 0; display: flex; flex-direction: column; justify-content: center; }
@media (max-width: 560px) { #gate-box.choose #gate-mode { grid-template-columns: 1fr; } }
#gate-box.choose .gate-mode-btn::before { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); font-size: 26px; line-height: 1; }
#gate-mode-pc::before { content: '🖥'; } #gate-mode-cockpit::before { content: '🚁'; } #gate-mode-simple::before { content: '▣'; color: var(--c-accent); }
#gate-mode-sim::before { content: '🕹'; }
#gate-box.choose .gate-mode-btn span { text-align: left; line-height: 1.35; }
#gate-box.choose .gate-ac-btn { transition: transform 0.12s ease, border-color var(--ease), background var(--ease); }
#gate-box.choose .gate-ac-btn:hover { transform: translateY(-1px); }
/* 비밀번호 단계(시안 10 · 기종 카드) — 상자 없이 넓게: 제목 · 칸과 확인 한 줄 · 건의사항 · 아래 지원 기종 카드(00-gate.js · 그림 00-gate-art.js) */
#gate-box:not(.choose) { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 400px) auto minmax(0, 1fr); column-gap: 0; row-gap: 14px;
  width: min(1180px, calc(100vw - 32px)); padding: 8px 0; background: none; border-color: transparent; box-shadow: none; }
#gate-box:not(.choose) > * { grid-column: 1 / -1; justify-self: center; }
#gate-box:not(.choose) > #gate-pw { grid-column: 2; justify-self: stretch; min-width: 0; min-height: 48px; }
#gate-box:not(.choose) > #gate-ok { grid-column: 3; margin-left: 10px; padding: 0 28px; min-height: 48px; }
#gate-box:not(.choose) > #gate-msg { min-height: 0; }
#gate-box:not(.choose) > #gate-fleet { justify-self: stretch; order: 10; margin-top: 36px; }
#gate-box:not(.choose) .gate-title { font-size: 32px; letter-spacing: 8px; text-align: center; }
#gate-box:not(.choose) .gate-sub { font-size: 14px; }
#gate-box:not(.choose) > #gate-fb { border-radius: 22px; padding: 8px 18px; }
#gate-fleet { display: flex; flex-direction: column; gap: 12px; }
.gate-fleet-head { display: flex; justify-content: space-between; align-items: baseline; gap: 6px 12px; flex-wrap: wrap; font-size: 12px; color: #7f95a8; }
.gate-fleet-head b { color: #c8d6e2; font-size: 13px; letter-spacing: 1px; }
.gate-fleet-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(128px, 1fr)); gap: 14px; }
.gate-card { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 8px; min-width: 0; height: 176px; padding: 30px 10px 14px;
  border-radius: 12px; border: 1px solid #1f2f3e; background: #0b131b; color: #e8f6ff; font: inherit; cursor: pointer;
  transition: transform 0.12s ease, border-color var(--ease), background var(--ease); }
.gate-card svg { flex: 1 1 auto; width: 100%; max-width: 128px; max-height: 54px; min-height: 0; color: #dbe8f2; opacity: 0.85; }
.gate-card b { font-size: 14px; white-space: nowrap; }
.gate-card span { font-size: 11px; color: #8fa6b6; text-align: center; }
.gate-card-tag { position: absolute; top: 10px; right: 10px; display: none; font-style: normal; font-size: 10px; font-weight: bold; padding: 2px 8px; border-radius: 10px;
  background: var(--c-accent); color: #04141a; }
.gate-card:not(.on):hover { transform: translateY(-2px); border-color: #2f5a6a; }
.gate-card.on { border: 1.5px solid var(--c-accent); background: rgba(0,229,255,0.09); }
.gate-card.on svg { color: var(--c-accent); opacity: 1; }
.gate-card.on .gate-card-tag { display: block; }
.gate-card:focus-visible { outline: none; box-shadow: var(--focus); }
@media (max-width: 600px) {
  #gate-box:not(.choose) .gate-title { font-size: 22px; letter-spacing: 4px; }
  #gate-box:not(.choose) > #gate-fleet { margin-top: 12px; }
  .gate-fleet-row { grid-template-columns: repeat(auto-fit, minmax(100px, 1fr)); gap: 10px; }
  .gate-card { height: 128px; padding: 22px 8px 10px; gap: 6px; }
  .gate-card b { font-size: 13px; }
}
/* ⑧ 설정 창 — 분류 탭 */
.dz-set-tabs { display: flex; flex-wrap: wrap; gap: 4px; padding: 6px 0 8px; border-bottom: 1px solid var(--c-line); margin-bottom: 6px; }
.dz-set-tabs .sim-btn { flex: 1 1 auto; padding: 7px 8px; font-size: var(--fs-sm); }
/* ── 해상 수색 패턴(55-sar-pattern.js) ── */
#spat-wrap { background: rgba(0, 0, 0, 0.25); }
#spat-wrap .spat-box { width: min(600px, 96vw); }
.spat-box .set-bar { display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; background: #1b2731; margin-bottom: 4px; }
.spat-box .set-row { display: flex; align-items: center; gap: 8px; padding: 5px 12px; } .spat-box .set-row > span { width: 120px; flex: none; color: var(--c-muted); }
.spat-box .set-row > div { display: flex; flex-wrap: wrap; gap: 4px; flex: 1; align-items: center; } .spat-box .sim-btn { width: auto; flex: none; padding: 5px 10px; margin: 0; }
.spat-box .set-sum { color: var(--c-muted); font-size: 12px; margin-left: 6px; }
.spat-n { display: inline-flex; align-items: center; gap: 4px; } .spat-n input { width: 76px; background: #0b1218; color: var(--c-text); border: 1px solid var(--c-line); border-radius: var(--r-sm); padding: 4px 6px; }
.spat-n small { color: var(--c-muted); font-size: var(--fs-xs); }
.spat-box select { background: #0b1218; color: var(--c-text); border: 1px solid var(--c-line); border-radius: var(--r-sm); padding: 4px 6px; }
.spat-sum { margin: 8px 12px; padding: 8px 10px; border: 1px solid var(--c-line); border-radius: var(--r-md); background: #0b1218; color: var(--c-muted); }
.spat-sum b { color: var(--c-ok); font: bold 16px var(--f-mono); }
.spat-box .set-note { margin: 4px 12px; font-size: 12px; color: var(--c-muted); }
/* ── 임무 A(56-mission.js) — 호이스트 콜아웃 띠 · 함정 착함 유도사(LSO) 신호 ── */
#hoist-call { position: fixed; left: 50%; bottom: 96px; transform: translateX(-50%); z-index: 30000; display: flex; gap: 8px; align-items: center;
  padding: 6px 14px; border-radius: 18px; background: rgba(8, 20, 30, 0.88); border: 1px solid var(--c-accent); color: var(--c-text);
  font: 600 var(--fs-md) var(--f-ui); pointer-events: none; max-width: calc(100vw - 32px); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#hoist-call em { font-style: normal; color: var(--c-accent); font-size: var(--fs-xs); letter-spacing: 1px; }
#lso-sig { position: absolute; right: 14px; top: 64px; z-index: 41; display: flex; gap: 10px; align-items: center; pointer-events: none;
  padding: 8px 12px; border-radius: var(--r-lg); background: rgba(10, 16, 24, 0.82); border: 2px solid var(--c-ok2); color: var(--c-text); font: 600 var(--fs-md) var(--f-ui); }
#lso-sig i { font-style: normal; font-size: 30px; line-height: 1; color: var(--c-ok2); min-width: 32px; text-align: center; }
#lso-sig b { display: block; } #lso-sig small { color: var(--c-muted); }
#lso-sig em { font-style: normal; font-size: var(--fs-xs); color: var(--c-muted); align-self: flex-start; }
#lso-sig.lso-waveoff { border-color: var(--c-alert); animation: ui-toast-alert 0.8s ease-in-out infinite; } #lso-sig.lso-waveoff i { color: var(--c-alert); }
#lso-sig.lso-hold { border-color: var(--c-caution); } #lso-sig.lso-hold i { color: var(--c-caution); }
#lso-sig.lso-land i { color: var(--c-ok); }
/* ── 수색 패턴 · 투하 창 제목 줄의 ❓(31-help.js — 새 기능 카드) · 설정 QR(58-help-qr.js) ── */
.hc-btn { margin-left: auto; margin-right: 6px; }
#sqr-wrap .spat-box { width: min(440px, 96vw); }
.sqr-qr { display: flex; justify-content: center; padding: 10px; background: #fff; margin: 8px 12px; border-radius: var(--r-md); min-height: 200px; align-items: center; color: #222; }
.sqr-qr svg { width: min(300px, 80vw); height: auto; }
.sqr-pg { display: flex; justify-content: center; align-items: center; gap: 10px; } .sqr-pg .sim-btn { flex: none; width: auto; padding: 4px 12px; }
.sqr-cam video { width: calc(100% - 24px); margin: 8px 12px; border-radius: var(--r-md); }
#sqr-wrap textarea { flex: 1; min-width: 180px; background: #0b1218; color: var(--c-text); border: 1px solid var(--c-line); border-radius: var(--r-sm); font: 11px var(--f-mono); }
/* 📱 기기 분리(71-devscr.js) — PC 의 창 · 보관 자리(보는 기기가 있는 동안 그 창을 화면 밖에 펼쳐 둔다 — 창마다 칸 하나) */
#rd-wrap .spat-box { width: min(480px, 96vw); }
#rd-wrap .rd-qr svg { width: min(240px, 64vw); height: auto; }
#rd-wrap .rd-url { flex: 1 1 150px; min-width: 0; background: #0b1218; color: var(--c-text); border: 1px solid var(--c-line); border-radius: var(--r-sm); padding: 4px 6px; font: 11px var(--f-mono); }
#rd-wrap .rd-list { flex-direction: column; align-items: flex-start; }
.rd-dev { padding: 2px 8px; border-radius: 10px; background: #13232e; font-size: 12px; } .rd-dev.rd-mq { color: #ffcc66; } .rd-dev.rd-dc, .rd-dev.rd-bc { color: #7dffa8; }
#rd-wrap .rd-warn { color: #ffb347; }
#rd-wrap .rd-chips { flex-wrap: wrap; gap: 4px; } #rd-wrap .rd-chip { flex: none; width: auto; margin: 0; padding: 4px 10px; }
#rd-park { position: fixed; left: -12000px; top: 0; width: 0; height: 0; overflow: visible; pointer-events: none; }
#rd-park > .rd-slot { position: absolute; left: 0; top: 0; overflow: hidden; display: flex; flex-direction: column; }
#rd-park > .rd-slot > * { position: absolute; inset: 0; width: 100%; height: 100%; }
/* 📱 기기 분리 — 휴대 기기 화면(remote.html · remote-view.js): 고른 창을 화면에 맞춰 키우고 누름을 PC 로 보낸다 */
#rv-root { position: fixed; inset: 0; z-index: 1; background: #000; overflow: hidden; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
#rv-root #rv-stage { position: absolute; inset: 0; overflow: hidden; }
#rv-frame { position: absolute; left: 0; top: 0; transform-origin: 0 0; overflow: hidden; }
/* (화면 뿌리의 자리 · 크기는 remote-view.js 가 제 줄 꾸밈으로 못 박는다 — 앱 꾸밈의 그릇 자리를 이긴다 · 조상 그릇은 display: contents) */
#rv-root .wedge-slider, #rv-root .cdu-knob, #rv-root canvas { touch-action: none; }
#rv-root .rv-hit { filter: brightness(1.7); }
#rv-root input, #rv-root textarea, #rv-root select { user-select: text; -webkit-user-select: text; touch-action: manipulation; }
#rv-list { position: absolute; left: 6px; top: calc(36px + env(safe-area-inset-top)); z-index: 6; display: flex; flex-direction: column; gap: 4px; max-height: calc(100% - 50px); overflow-y: auto; padding: 6px; border-radius: 10px; background: rgba(10, 20, 28, 0.94); border: 1px solid #456; }
#rv-list[hidden] { display: none; }
#rv-list button { min-width: 140px; text-align: left; background: #13232e; border: 1px solid #345; color: #e6f4ff; border-radius: 8px; padding: 9px 12px; font: 15px system-ui, sans-serif; }
#rv-list button.on { background: #1d5a7a; border-color: #5ab0e0; }
#rv-dlg { position: absolute; inset: 0; z-index: 7; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0, 0, 0, 0.55); }
#rv-dlg[hidden] { display: none; }
#rv-dlg .rv-dlg-box { width: min(420px, 100%); display: flex; flex-direction: column; gap: 10px; padding: 16px; border-radius: 12px; background: #101a22; border: 1px solid #4a6a80; color: #e6f4ff; font: 15px/1.5 system-ui, sans-serif; }
#rv-dlg .rv-dlg-msg { white-space: pre-wrap; }
#rv-dlg .rv-dlg-in { font-size: 18px; padding: 8px; border-radius: 6px; border: 1px solid #4a6a80; background: #000; color: #fff; }
#rv-dlg .rv-dlg-btns { display: flex; gap: 8px; justify-content: flex-end; flex-wrap: wrap; }
#rv-dlg .rv-dlg-btns button { background: #1b2f3c; border: 1px solid #4a6a80; color: #e6f4ff; border-radius: 8px; padding: 8px 16px; font-size: 15px; }
#rv-dlg .rv-dlg-btns button:last-child { background: #1d5a7a; }
#rv-toast { position: absolute; left: 50%; bottom: calc(12px + env(safe-area-inset-bottom)); transform: translateX(-50%); z-index: 6; display: flex; flex-direction: column; gap: 6px; align-items: center; pointer-events: none; width: min(92vw, 480px); }
#rv-toast .rv-toast { padding: 8px 14px; border-radius: 10px; background: rgba(16, 40, 60, 0.94); color: #e6f4ff; font: 14px system-ui, sans-serif; border: 1px solid #4a6a80; }
#rv-toast .rv-toast.ok { border-color: #3aa76d; } #rv-toast .rv-toast.warn { border-color: #e0a030; color: #ffe2a0; } #rv-toast .rv-toast.err { border-color: #e04040; color: #ffc0c0; }
#rv-bar { position: absolute; left: 6px; top: calc(6px + env(safe-area-inset-top)); z-index: 5; pointer-events: none; display: flex; gap: 6px; align-items: center; padding: 3px 8px; border-radius: 12px; background: rgba(10, 20, 28, 0.82); color: #cde; font: 12px system-ui, sans-serif; transition: opacity 0.6s; }
#rv-bar.idle { opacity: 0.3; }
#rv-dot { width: 8px; height: 8px; border-radius: 50%; background: #fb3; } #rv-dot.ok { background: #3e6; } #rv-dot.bad { background: #f44; }
#rv-bar button { pointer-events: auto; background: none; border: 1px solid #456; color: #cde; border-radius: 8px; padding: 1px 7px; font-size: 12px; }
#rv-cover { position: absolute; inset: 0; z-index: 4; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 24px; text-align: center; color: #cde; font: 15px/1.6 system-ui, sans-serif; background: rgba(0, 0, 0, 0.85); }
#rv-cover[hidden] { display: none; }
#rv-cover button { background: #1b2f3c; border: 1px solid #4a6a80; color: #e6f4ff; border-radius: 8px; padding: 8px 16px; font-size: 15px; }
#rv-cover video { width: min(320px, 80vw); border-radius: 8px; }

/* 팬더 — 흰수리 FCP 판(PFD 아래 소프트키 · 노브 · 트림)은 없다(팬더 계기판이 그 자리까지 쓴다) · 3D FCP · Simple FCP 도 없다 */
html.ac-as565 #pfd-wrap > .ctrl-bar, html.ac-as565 #fcp-btn, html.ac-as565 #fcp-simple, html.ac-as565 #fcp3d-l, html.ac-as565 #fcp3d-r { display: none !important; }
/* 팬더 조종석 상부 콘솔 — 칸을 그림 비율(1400 x 720)에 맞추고 검은 바탕 · 테를 걷는다(T 자 둘레로 바깥이 보인다) */
html.ac-as565 #sim-ckpit #ck-mini-povhd { background: transparent; border: 0; }
html.ac-as565 #sim-ckpit #ck-mini-povhd > #povhd-wrap { background: transparent; }
html.ac-as565 #sim-ckpit #ck-mini-povhd .oc-bg { display: none; } html.ac-as565 #sim-ckpit #ck-mini-povhd #panovhd { background: transparent; }   /* T 자 바깥 귀퉁이의 검은 바탕 */
/* 판 확대 '◀ 전체' 단추 — 확대 엔진(00-console.js zoomView)이 그릇에 zm-on 을 붙인다(흰수리 · Bell 206 콘솔 · 모든 패널 · S-92 · 팬더 · KA-32) */
.ov-back, .tzk-back, .s9-back, .lc-back, .kc-back { display: none; position: absolute; left: 8px; top: 8px; z-index: 3; transform-origin: 0 0; min-height: 44px; padding: 0 16px; background: rgba(12,12,14,.88); border: 1.5px solid var(--c-accent); border-radius: var(--r-md, 8px); color: #e8f7ff; font: bold 15px var(--f-ui); cursor: pointer; box-shadow: 0 2px 10px rgba(0,0,0,.6); }
.zm-on > .ov-back, .zm-on > .tzk-back, .zm-on > .s9-back, .zm-on > .lc-back, .zm-on > .kc-back { display: block; }
.ov-lamp.amb.on .ov-sq, .lamptest .ov-lamp.amb .ov-sq { color: #2a1600; background: #ffb000; box-shadow: 0 0 8px #ffb000, 0 0 0 2px #0e0f10; }
/* ICE RATE METER(19-lower.js iceSvg) — FAIL 깃발은 고장 · 시험 때만 */
#iceRate .ice-flag { display: none; } #iceRate.fail .ice-flag { display: inline; }
/* CHELTON SAR DF(19-lower.js sdfBuild) */
#sardf { background: linear-gradient(#2a2d31, #18191c); border-radius: 6px; box-shadow: inset 0 0 0 2px #0c0d0f, inset 0 0 0 3px #3a3e44; color: #eee; font-family: Arial, sans-serif; }
.sdf-brand { position: absolute; left: 14px; top: 9px; font: bold 12px Arial; letter-spacing: 3px; color: #e6e6e6; }
.sdf-name { position: absolute; right: 16px; top: 9px; font: bold 12px Arial; letter-spacing: 1px; color: #e6e6e6; }
.sdf-sk { position: absolute; width: 38px; height: 24px; border-radius: 3px; background: linear-gradient(#5d6065, #2e3034); box-shadow: 0 2px 0 #111, 0 3px 4px #000; cursor: pointer; }
.sdf-sk.pressed, .sdf-ar.pressed, .sdf-knob.pressed { filter: brightness(1.3); }
.sdf-sk.pressed, .sdf-ar.pressed { transform: translateY(2px); box-shadow: none; }
.sdf-scr { position: absolute; left: 68px; top: 28px; width: 224px; height: 150px; background: #050606; border: 2px solid #000; border-radius: 4px; box-shadow: inset 0 0 10px #000, 0 0 0 3px #3a3d42; overflow: hidden; }
.sdf-scr svg { display: block; margin: 2px; filter: brightness(var(--sdf-b, 1)) drop-shadow(0 0 1.5px rgba(255, 236, 80, 0.75)); }
#sardf.dark .sdf-scr { background: #060706; }
.sdf-pad { position: absolute; left: 130px; top: 186px; width: 100px; height: 58px; }
.sdf-ar { position: absolute; width: 30px; height: 18px; line-height: 18px; text-align: center; font: bold 10px Arial; color: #e4e4e4; border-radius: 3px; background: linear-gradient(#5d6065, #2e3034); box-shadow: 0 2px 0 #111, 0 3px 4px #000; cursor: pointer; }
.sdf-ar.up { left: 35px; top: 0; } .sdf-ar.dn { left: 35px; top: 40px; } .sdf-ar.lt { left: 0; top: 20px; } .sdf-ar.rt { left: 70px; top: 20px; } .sdf-ar.ent { left: 35px; top: 20px; font-size: 8px; }
.sdf-knob { position: absolute; left: 278px; top: 194px; width: 42px; height: 42px; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #5a5a5a, #141414); box-shadow: 0 3px 6px #000, 0 0 0 3px #1c1d1f; cursor: pointer; transform: rotate(-45deg); transition: transform .12s; }
#sardf.on .sdf-knob { transform: rotate(45deg); }
.sdf-knob i { position: absolute; left: 19px; top: 3px; width: 4px; height: 15px; background: #f4f4f4; border-radius: 2px; }
.sdf-kl { position: absolute; font: bold 10px Arial; color: #ddd; pointer-events: none; } .sdf-kl.off { left: 254px; top: 184px; } .sdf-kl.on { left: 320px; top: 184px; }
/* PA — Technisonic TiL A790(검은 면판 · 흰 글씨 · 고무 키 · 녹색 조명) */
.ov-plate.a790 { background: linear-gradient(#1f2022, #111214); box-shadow: inset 0 0 0 1px #3b3d41, inset 0 1px 0 #55585d, 0 2px 6px #000; }
.a790-brand { position: absolute; left: 22px; top: 9px; font: italic bold 15px Georgia, 'Times New Roman', serif; color: #f2f2f2; letter-spacing: .3px; }
.a790-model { position: absolute; right: 24px; top: 10px; font: bold 13px Arial; color: #f2f2f2; letter-spacing: 1.5px; }
.a790-rule { position: absolute; left: 20px; right: 20px; top: 33px; height: 1px; background: linear-gradient(90deg, transparent, #8a8d92 12%, #8a8d92 88%, transparent); }
.a790-jack { position: absolute; width: 30px; height: 30px; margin: -15px 0 0 -15px; border-radius: 50%; background: radial-gradient(circle, #030303 28%, #a4a7ac 33%, #e2e4e7 48%, #6d7075 66%, #26272a 72%); box-shadow: 0 2px 4px #000; }
.a790-cap { position: absolute; transform: translateX(-50%); font: bold 10px Arial; color: #e8e8e8; white-space: nowrap; letter-spacing: .6px; }
.a790 .ov-key .ov-sq, .a790 .ov-lpb .ov-sq { background: linear-gradient(#45474c, #1f2023); color: #f2f2f2; font-size: 10px; border: 1px solid #5a5d62; border-radius: 4px; box-shadow: 0 3px 0 #08090a, 0 4px 5px #000; }
.a790 .ov-key.pressed .ov-sq { transform: translateY(2px); box-shadow: 0 1px 0 #08090a; color: #fff; }
.a790 .ov-lpb.in .ov-sq { color: #6cff8a; text-shadow: 0 0 6px rgba(108,255,138,.8); transform: translateY(1px); }
.a790 .ov-knob { background: radial-gradient(circle at 40% 35%, #4a4b4e, #0f1011 70%); }
/* 모든 패널 — 누르면 확대(59-tapzoom.js) */
.page-content.tzk-on { overflow: hidden !important; }
.tzk-back { z-index: 30; }
/* 팬더 무전기 숫자창(02b-gauges.js seg7Html) — 숨은 글자는 읽기 · 검사용 */
.seg7 { display: inline-flex; align-items: center; position: relative; line-height: 0; }
.seg7-txt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.b2r-disp { background: linear-gradient(135deg, rgba(255,255,255,.09), rgba(255,255,255,.02) 40%, rgba(255,255,255,0) 100%), #0a0304; border-color: #2a2e32; }
.b2r-disp small { color: #ff7a33; }
/* 모든 기종 패널 — 팬더 하부 패널 색감(48d lcDefsSvg lc-gry · lc-screw · lc-glass): 회색 판 · 위에서 비치는 빛 · 검은 받침 · 은빛 나사 */
#ovhd-wrap, #lcon-wrap { background: #09090a; }
.ov-plate { background: linear-gradient(135deg, rgba(255,255,255,.075), rgba(255,255,255,.015) 38%, rgba(255,255,255,0) 60%), linear-gradient(#57555a, #4b4a4e 50%, #424145);
  border: 2px solid #0b0b0c; box-shadow: inset 0 1px 0 rgba(255,255,255,.16), inset 0 0 0 1px rgba(255,255,255,.05), 0 2px 6px #000; }
.ov-screw { background: radial-gradient(circle at 40% 32%, #c9c5c2, #827e7c 60%, #484543); box-shadow: inset 0 0 0 1px #2a2827, 0 1px 1px rgba(0,0,0,.6); }
.ov-screw::after { background: #2a2827; }
.ov-br span { background: #4c4b4f; }
/* 하부 콘솔(LOWER · 센터 페디스털) — 회색 대신 조금 밝은 검은 판(빛 · 나사 · 받침은 그대로) */
#lcon-wrap .ov-plate { background: linear-gradient(135deg, rgba(255,255,255,.07), rgba(255,255,255,.014) 38%, rgba(255,255,255,0) 60%), linear-gradient(#303034, #2a2a2e 50%, #252528); }
#lcon-wrap .ov-br span { background: #2a2a2e; }
#b206rad { background: #09090a; }
.b2r-unit { background: linear-gradient(135deg, rgba(255,255,255,.06), rgba(255,255,255,0) 45%), linear-gradient(#26262a, #1c1c1f 50%, #151517); border-color: #0b0b0c; box-shadow: inset 0 1px 0 rgba(255,255,255,.12), inset 0 0 0 3px #0d0d0e; }
#arc-wrap { background: #09090a; }
.arc-u { background: linear-gradient(135deg, rgba(255,255,255,.075), rgba(255,255,255,0) 45%), linear-gradient(#57555a, #4b4a4e 50%, #424145); border-color: #0b0b0c; box-shadow: inset 0 1px 0 rgba(255,255,255,.16), 0 2px 6px #000; }
/* 숫자창 덮개 유리의 빛(02b-gauges.js seg7Draw 와 같은 비스듬한 줄기 · 위쪽 번쩍임) */
.b2r-disp { overflow: hidden; }
.b2r-disp::after { content: ''; position: absolute; inset: 0; pointer-events: none; border-radius: inherit;
  background: radial-gradient(120% 60% at 30% -18%, rgba(255,255,255,.16), rgba(255,255,255,0) 60%),
    linear-gradient(135deg, rgba(233,236,255,.14), rgba(233,236,255,.03) 38%, rgba(233,236,255,.10) 60%, rgba(233,236,255,.02) 70%, rgba(233,236,255,.04));
  box-shadow: inset 0 1px 0 rgba(255,255,255,.22); }
/* 팬더 UPPER — ENG 1 · 2 시동 토글은 사진처럼 노란 머리 */
.oc-svg [data-lc^="start:"] .lv path, .oc-svg [data-lc^="start:"] .lv circle { fill: #e8c21c; stroke: #5a4a08; }
/* 팬더 UPPER(사진) — 판독창은 주황 · SHOT 렌즈는 호박색 */
.oc-svg .ld.vfd { fill: #ff7a33; }
.oc-svg .lc-cap.shot { fill: #3a2a12; } .oc-svg .lc-cap.shot.on { fill: #e89a1a; } .oc-svg .lc-cap.shot.red.on { fill: #e8231c; }
/* 다른 창이 띄운 화면의 탭은 감춘다(같은 화면은 한 창에만 · 07a-panels.js tabsAvail) */
.page-tab.tab-used { display: none !important; }
/* 줄임말 줄 — 탭 폭을 똑같이 나누면 긴 이름(CTRL …)이 잘릴 수 있어, 제 글자 폭을 바탕으로 남는 폭을 나눈다 */
.tabs-compact > .page-tab[data-sel], .tabs-tight > .page-tab[data-sel] { flex: 1 1 auto; }
/* 창 위 탭 줄 — 검은 바탕에 흰 글씨로 통일(화면마다 다르던 색 · 동작 단추 색을 없앴다) · 고른 탭은 회색 바탕 + 흰 밑줄 */
#left-tabs, #mid-tabs, #page-tabs, #bot-tabs { background: #000; }
:is(#left-tabs, #mid-tabs, #page-tabs, #bot-tabs) .page-tab[data-sel] { --tc: #f2f2f2; color: #f2f2f2; background: #000; }
:is(#left-tabs, #mid-tabs, #page-tabs, #bot-tabs) .page-tab[data-sel].active { background: #2a2a2a; box-shadow: inset 0 -2px 0 #f2f2f2; }
:is(#left-tabs, #mid-tabs, #page-tabs, #bot-tabs) .page-tab[data-sel]:hover:not(.active) { background: #161616; }
:is(#left-tabs, #mid-tabs, #page-tabs, #bot-tabs) :is(.page-tab.tab-act, #home-btn.tab-act, #reload-btn.tab-act, .page-tab.po-top-btn) { color: #f2f2f2; background: #000; border-color: #3a3a3a; }
:is(#left-tabs, #mid-tabs, #page-tabs, #bot-tabs) :is(.page-tab.tab-act, #home-btn.tab-act, #reload-btn.tab-act):hover { background: #1e1e1e; }
:is(#left-tabs, #mid-tabs, #page-tabs, #bot-tabs) .page-tab.tab-act.active { background: #2a2a2a; box-shadow: inset 0 -2px 0 #f2f2f2; }
/* ── 앞유리 착빙(29-env.js envIce.ws) — 1인칭 조종석 시야 왼쪽 · 오른쪽 반이 가장자리부터 하얗게 언다 ── */
#map3d .env-wsice { position: absolute; inset: 0; pointer-events: none; z-index: 1; display: flex; }
#map3d .env-wsice > i { flex: 1 1 50%; opacity: 0; transition: opacity 1.2s linear;
  background: radial-gradient(ellipse at 50% 55%, rgba(225,235,242,0) 18%, rgba(225,235,242,0.55) 55%, rgba(240,246,250,0.92) 100%),
    repeating-linear-gradient(115deg, rgba(255,255,255,0.10) 0 2px, rgba(255,255,255,0) 2px 9px); }
#map3d .env-wsice > i:first-child { opacity: var(--wsl, 0); } #map3d .env-wsice > i:last-child { opacity: var(--wsr, 0); }
html.env-night #map3d .env-wsice > i { filter: brightness(0.25); }
/* 해무(29-env.js envSeaFog) — 안개층 속은 엷은 회백색으로 덮인다 */
#map3d .env-seafog { position: absolute; inset: 0; pointer-events: none; z-index: 1; opacity: 0;
  background: linear-gradient(180deg, rgba(205,212,218,0.85) 0%, rgba(196,204,210,0.95) 45%, rgba(178,186,192,0.9) 100%); }
html.env-night #map3d .env-seafog { background: #0d1116; } html.env-dusk #map3d .env-seafog { background: #4a4852; }
/* 조종장치 설정 — 축마다 데드존 · 감도 곡선(09b-cdu-screens.js JOYSTICK) */
.joy-tune { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 5px 8px 7px; margin: -2px 0 4px; border: 1px solid #1e2630; border-top: 0; border-radius: 0 0 5px 5px; background: #081015; font-size: 10px; color: #9fb0c0; }
.joy-tune svg { flex: 0 0 auto; background: #05090c; border: 1px solid #1e2630; border-radius: 3px; }
.joy-tune-c { display: flex; flex-direction: column; gap: 4px; } .joy-tune-c b { display: inline-block; min-width: 30px; text-align: center; color: #ffb74d; }
.joy-tune-b { display: inline-block; min-width: 18px; text-align: center; color: #cdd6df; border: 1px solid #2a3a4a; border-radius: 3px; padding: 1px 5px; margin: 0 3px; cursor: pointer; }
.joy-tune-n { flex: 1 1 100%; color: #4a5563; font-size: 9px; }
/* NOTAM — 국내 유효 고시보(10-tools.js · 보조항법장치(Map)와 같은 꾸밈) */
/* 받는 중 — 단추가 천천히 깜박인다 */
#notam-btn.loading { border-color: #ff9800; color: #ffb74d; animation: ntm-blink 0.9s ease-in-out infinite alternate; }
@keyframes ntm-blink { from { opacity: 1; } to { opacity: 0.45; } }
#notam-panel {
  display: none;
  position: absolute; top: 44px; right: 8px; z-index: 1100;
  width: 260px; max-height: 62%; overflow-y: auto;
  background: rgba(14,10,4,0.94); border: 1px solid #ff9800; border-radius: 8px; padding: 8px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  color: #e8dcc8; font-size: 12px; line-height: 1.45; -webkit-overflow-scrolling: touch;
}
#notam-panel.open { display: block; }
#notam-panel .ntm-hdr { color: #ffb74d; font-weight: bold; font-size: 12px; padding-bottom: 5px; }
#notam-panel .ntm-row { padding: 2px 0; }
#notam-panel .ntm-row b { color: #fff; }
#notam-panel .ntm-dim { color: #9a8f80; font-size: 11px; padding: 3px 0; }
#notam-panel .ntm-ok { color: #8bc34a; }
#notam-panel .ntm-bad { color: #ff5252; font-weight: bold; }
#notam-panel .ntm-up { color: #ffd54f; }
#notam-panel .ntm-warn { color: #ffcc80; background: rgba(255,82,82,0.14); border: 1px solid rgba(255,82,82,0.5);
  border-radius: 5px; padding: 5px 7px; margin: 4px 0; }
#notam-panel .ntm-warn small { color: #c9a; }
#notam-panel .ntm-legend { font-size: 11px; color: #bbb; padding: 4px 0; display: flex; flex-wrap: wrap; gap: 2px 8px; }
#notam-panel .ntm-dash { color: #ffd54f; letter-spacing: -1px; }
#notam-panel .ntm-more { margin: 4px 0; }
#notam-panel .ntm-more summary { color: #ffb74d; font-size: 11px; cursor: pointer; padding: 3px 0; }
#notam-panel .ntm-li { font-size: 11px; color: #d8cbb8; padding: 4px 2px; border-bottom: 1px solid #3a2a12; cursor: pointer; }
#notam-panel .ntm-li b { color: #ffcc80; }
#notam-panel .ntm-btns { display: flex; flex-wrap: wrap; gap: 5px; margin: 6px 0 2px; }
#notam-panel .ntm-btns button { flex: 1 1 auto; min-height: 30px; background: rgba(40,28,10,0.95); border: 1px solid #8a5a10;
  border-radius: 5px; color: #ffcc80; font-size: 12px; font-weight: bold; padding: 4px 8px; cursor: pointer; }
#notam-panel .ntm-btns button:active { background: rgba(255,152,0,0.3); }
.ntm-ph { font-weight: bold; margin-bottom: 4px; }
.ntm-ph.on { color: #ff8a80; }
.ntm-ph.up { color: #ffd54f; }
/* 관리(61-admin.js) — 📚 항공 자료 · 고지 · 📒 훈련 기록부 · 홈 화면 안내 · NOTAM 오래됨 */
#adm-wrap, #tlog-wrap { display: none; position: fixed; inset: 0; z-index: 30002; background: rgba(0,0,0,0.45); align-items: center; justify-content: center; }
#adm-wrap .set-box, #tlog-wrap .set-box { width: min(640px, 96vw); max-height: 88vh; overflow-y: auto; background: var(--c-panel); border: 1px solid var(--c-line); border-radius: 8px; color: var(--c-text); font-size: 14px; padding-bottom: 10px; }
.adm-t { width: calc(100% - 20px); margin: 6px 10px; border-collapse: collapse; font-size: 12px; }
.adm-t th, .adm-t td { border: 1px solid var(--c-line); padding: 3px 6px; text-align: left; vertical-align: top; } .adm-t th { color: var(--c-muted); font-weight: normal; }
.adm-t small { display: block; color: var(--c-muted); }
.adm-ok { color: #5fd38d; } .adm-warn { color: #ffb74d; }
.adm-h { margin: 10px 12px 4px; font-weight: bold; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.adm-h input[type=search] { flex: 1; min-width: 120px; }
.adm-n { margin: 0 12px 0 28px; padding: 0; font-size: 12px; color: var(--c-muted); } .adm-n li { margin: 3px 0; }
#tlog-wrap .set-row input[type=text], #tlog-wrap textarea { flex: 1; min-width: 160px; }
.tl-res { margin-right: 10px; }
.tl-list { margin: 0 10px; } .tl-item { display: flex; align-items: center; gap: 6px; padding: 4px 2px; border-bottom: 1px solid var(--c-line); }
.tl-item > div { flex: 1; } .tl-item small { display: block; color: var(--c-muted); }
.tl-S { color: #5fd38d; } .tl-U { color: #ff6b6b; font-weight: bold; } .tl-N { color: var(--c-muted); }
#inst-hint { position: fixed; left: 50%; bottom: 14px; transform: translateX(-50%); z-index: 30010; max-width: min(560px, 94vw); background: #102030; border: 1px solid var(--c-accent); color: var(--c-text); border-radius: 8px; padding: 8px 10px; font-size: 13px; box-shadow: 0 4px 16px rgba(0,0,0,0.5); }
#inst-hint .sim-btn { width: auto; margin: 6px 0 0 8px; padding: 3px 10px; }
#notam-btn.active.stale { border-color: #ff9800; color: #ffb74d; }
#notam-btn.active.stale::after { content: ' !'; }
/* S-92A 오버헤드 · 페디스털(63b-s92con.js) — SVG 한 장씩 · 판을 누르면 확대 */
.s9-host { display: block; position: relative; height: 100%; background: #09090a; overflow: hidden; }
.s9-host .s9-svg { display: block; width: 100%; height: 100%; user-select: none; -webkit-user-select: none; touch-action: none; }
.s9-host .s9-hit { cursor: pointer; }
.s9-host .s9-flash { fill: #5a6a74 !important; }
.s9-host:not(.s9-zoom) .s9-svg { cursor: zoom-in; }
#sim-ckpit .s9-ckc { background: transparent; border: 0; border-radius: 0; }   /* S-92 조종석 안 콘솔 그림(63b-s92con.js s92CkViewHtml) — 판 테두리가 그림에 있다 */
#sim-ckpit .s9-ckc > .s9-ckv { display: block; width: 100%; height: 100%; }
#sim-ckpit .s9-ckc:hover { outline: 2px solid rgba(120,220,255,.55); outline-offset: -2px; }
#sim-ckpit canvas.ck-scr.ck-tr { background: transparent; }   /* S-92 계기판 윗부분(차양 칸) — 바탕은 SVG 카울(투명도를 따른다)이 보이게 */
#sim-ckpit .s9-dukey, #sim-ckpit .s9-rdrkey { position: absolute; cursor: pointer; pointer-events: auto; border-radius: 2px; }   /* S-92 DU 베젤 키(15b-ckpit.js _ckpitS92Keys) */
#sim-ckpit .s9-dukey:hover, #sim-ckpit .s9-rdrkey:hover { outline: 1.5px solid rgba(120,220,255,.8); }
#sim-ckpit .s9-dukey:active, #sim-ckpit .s9-rdrkey:active { background: rgba(255,255,255,.25); }
html.ac-s92 .ctrl-bar, html.ac-s92 #fcp-btn { display: none !important; }   /* S-92 — 흰수리 FCP · 소프트키 대신 DU 베젤 라인 셀렉트 키(63d-s92du.js) */
/* KA-32 센터 콘솔(62b-ka32con.js) — SVG 한 장 · 녹색 글자 밝기는 CONSOLE LT 노브(--kc-lit) · LT TEST 면 다 밝다 */
/* ── 🔍 기능 찾기(65-find.js) · 🔥 화재 · 소화(36a-fire.js) — 다른 도구 창과 같은 겹창 ── */
#find-wrap, #fire-wrap, #npxtab-wrap, #aisf-wrap, #gnss-wrap, #offn-wrap, #acwb-wrap, #kcas-wrap, #kuhlim-wrap { display: none; position: fixed; inset: 0; z-index: 30002; background: rgba(0,0,0,0.45); align-items: center; justify-content: center; }
#find-wrap .set-box, #fire-wrap .set-box, #npxtab-wrap .set-box, #aisf-wrap .set-box, #gnss-wrap .set-box, #offn-wrap .set-box, #acwb-wrap .set-box, #kcas-wrap .set-box, #kuhlim-wrap .set-box { width: min(560px, 96vw); max-height: 88vh; overflow-y: auto; background: var(--c-panel); border: 1px solid var(--c-line); border-radius: 8px; color: var(--c-text); font-size: 14px; padding: 0 10px 10px; box-sizing: border-box; }
#npxtab-wrap .set-box, #kuhlim-wrap .set-box { width: min(720px, 98vw); }
/* 📖 교범 한계 · 초과 기록(36f-kuhlim.js) */
.kl-tbl { width: 100%; border-collapse: collapse; font-size: 12px; margin: 4px 0; }
.kl-tbl th, .kl-tbl td { border-bottom: 1px solid var(--c-line); padding: 3px 4px; text-align: left; vertical-align: top; }
.kl-tbl th { color: var(--c-muted); font-weight: 600; }
#offn-wrap .ok { color: #7dff3a; } #offn-wrap .warn { color: var(--c-warn); } #offn-wrap .offn-need i { color: var(--c-muted); font-style: normal; font-size: 12px; }
#find-wrap .find-box { align-self: flex-start; margin-top: 10vh; max-height: 80vh; }
#find-wrap .find-row { min-height: 40px; font-size: 14px; }
#find-wrap .find-row.on { outline: 2px solid var(--c-accent); }
/* ── 👥 TEAM WORK(70-team.js) — 창 · 떠 있는 막대 · 좌표 전송 · 좌표 받음 카드 ── */
#team-wrap { display: none; position: fixed; inset: 0; z-index: 30028; background: rgba(0,0,0,0.45); align-items: center; justify-content: center; }
#team-wrap .set-box { width: min(680px, 96vw); max-height: 88vh; overflow-y: auto; background: var(--c-panel); border: 1px solid var(--c-line); border-radius: 8px; color: var(--c-text); font-size: 14px; padding-bottom: 10px; }
#team-wrap .set-row > div { flex-wrap: wrap; gap: 4px; }
#team-wrap input[type=password] { flex: 1; min-width: 120px; background: #0d1318; color: var(--c-text); border: 1px solid var(--c-line); border-radius: 4px; padding: 3px 6px; }
#team-wrap .tm-tip { color: #bfe3ff; font-size: 12px; }
#team-wrap .tm-room-row { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; padding: 4px 0; border-bottom: 1px solid #1c2832; }
#team-wrap .tm-room-row .sim-btn { margin-left: auto; }
#team-wrap .tm-room-row input { flex: 0 1 140px; }
#team-wrap .tm-leave { color: #ffb4a8; }
#team-wrap .tm-cs { color: #8dffb9; }
#team-wrap .tm-sky-chk { display: flex; align-items: center; gap: 4px; font-size: 12px; color: #bfe3ff; cursor: pointer; }
#team-wrap .tm-focus { outline: 2px solid transparent; outline-offset: 2px; border-radius: 4px; animation: tmFocus 3s ease-out; }
@keyframes tmFocus { 0%, 60% { outline-color: #ffd23a; } }
#team-wrap .tm-sky-q { display: flex; flex-wrap: wrap; gap: 4px; width: 100%; }
#team-wrap .tm-sky-q .sim-btn { width: auto; flex: none; margin: 0; padding: 3px 7px; font-size: 12px; }
#team-wrap .tm-sky-in { display: flex; gap: 4px; width: 100%; }
#team-wrap .tm-sky-in input { flex: 1; min-width: 120px; }
#team-bar { display: none; position: fixed; left: 8px; bottom: calc(8px + env(safe-area-inset-bottom)); z-index: 30020; align-items: center; gap: 4px; max-width: calc(100vw - 16px); flex-wrap: wrap;
  padding: 4px 6px; background: rgba(8, 16, 22, 0.9); border: 1px solid #2f6f52; border-radius: 8px; box-shadow: 0 4px 16px rgba(0,0,0,0.5); font-size: 12px; }
#team-bar .sim-btn { width: auto; flex: none; margin: 0; padding: 4px 8px; font-size: 12px; }
#team-bar .sim-btn.on { background: #1d5a7a; color: #fff; }
#team-bar .tm-room { color: #8dffb9; max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#team-bar .tm-mic { position: relative; overflow: hidden; min-width: 70px; }
#team-bar .tm-mic i { position: absolute; left: 0; bottom: 0; height: 3px; background: #7dff3a; transition: width 0.15s linear; }
#team-bar .tm-mic.live { background: #8a1c1c; color: #fff; border-color: #ff6b6b; }
#team-bar .sim-btn.off { opacity: 0.6; }
#team-bar .tm-sky { color: #9fd7ff; }
#team-bar .tm-tap { background: #6a4a00; color: #fff; }
#team-bar .tm-coord-btn { background: #14532d; color: #d8ffe6; border-color: #3aa76d; }
#team-bar .tm-ppl { display: inline-flex; flex-wrap: wrap; gap: 3px; color: var(--c-muted); }
#team-bar .tm-p { padding: 1px 5px; border-radius: 10px; background: #13202a; color: #cfe; white-space: nowrap; }
#team-bar .tm-p.talk { background: #14532d; color: #fff; box-shadow: 0 0 0 1px #7dff3a; }
/* 📻 무전 음성(72-radio) — 막대 PTT · 방 창 무전 줄 */
#team-bar .rvc-ptt { color: #ffe08a; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
#team-bar .rvc-ptt.rx { background: #14532d; color: #fff; border-color: #3aa76d; }
#team-bar .rvc-ptt.tx { background: #8a1c1c; color: #fff; border-color: #ff6b6b; }
#team-wrap .rvc-box { display: flex; flex-direction: column; gap: 6px; width: 100%; }
#team-wrap .rvc-st { font-size: 13px; line-height: 1.5; }
#team-wrap .rvc-in { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; }
#team-wrap .rvc-in label { display: flex; align-items: center; gap: 4px; font-size: 12px; }
#team-wrap .rvc-in input[type=text], #team-wrap .rvc-in input[type=password] { width: 90px; background: #0d1318; color: var(--c-text); border: 1px solid var(--c-line); border-radius: 4px; padding: 3px 6px; }
#team-wrap .rvc-sec input[type=password] { width: 150px; }
#team-wrap .rvc-tag { font: 12px monospace; color: #86efac; }
#team-wrap .rvc-lock { font-size: 12px; color: #86efac; }
#team-wrap .rvc-in select { max-width: 220px; background: #0d1318; color: var(--c-text); border: 1px solid var(--c-line); border-radius: 4px; }
#team-wrap .rvc-big { width: 100%; padding: 14px 8px; font-size: 15px; font-weight: 700; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
#team-wrap .rvc-ptt.rx { background: #14532d; color: #fff; border-color: #3aa76d; }
#team-wrap .rvc-ptt.tx { background: #8a1c1c; color: #fff; border-color: #ff6b6b; }
#team-wrap .rvc-tx { color: #ff8a80; }
#team-wrap .rvc-rx { color: #8dffb9; }
#team-wrap .rvc-blk { color: #ffcc66; }
#team-wrap .rvc-lv { display: inline-block; height: 6px; vertical-align: middle; background: #7dff3a; border-radius: 3px; transition: width 0.1s linear; }
body.team-only #simple-bar { display: none !important; }
body.team-only.simple-mode #simple-view { top: env(safe-area-inset-top); bottom: calc(48px + env(safe-area-inset-bottom)); }   /* 아래 48px 는 떠 있는 막대 자리(VENDOR · ATC 단추를 가리지 않게) */
.tm-modal { display: none; position: fixed; inset: 0; z-index: 30030; background: rgba(0,0,0,0.45); align-items: center; justify-content: center; }
.tm-coord-box { width: min(360px, 94vw); background: #0b0f12; border: 1px solid #2f6f52; border-radius: 10px; padding: 8px 12px 12px; color: var(--c-text); box-shadow: 0 10px 30px rgba(0,0,0,0.6); }
.tm-coord-box .tm-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; }
.tm-coord-box .tm-head .sim-btn { width: auto; flex: none; margin: 0; padding: 3px 10px; }
.tm-coord-box .tm-c-title { color: #87ceeb; font-weight: bold; letter-spacing: 1px; font-size: 14px; }
.tm-coord-box .tm-c-hint { color: #87ceeb; font-size: 11px; margin: 2px 0 6px; }
.tm-coord-box .tm-c-ll { display: flex; gap: 10px; font-family: monospace; font-size: 12px; color: var(--c-muted); margin-bottom: 6px; }
.tm-coord-box .tm-c-ll .on { color: #7dff3a; }
.tm-coord-box .tm-c-disp { display: flex; align-items: center; gap: 6px; background: #000; border: 1px solid #2a4a3a; border-radius: 4px; padding: 6px 8px; font-family: monospace; font-size: 20px; color: #9fe6c0; min-height: 30px; }
.tm-coord-box .tm-c-disp span { flex: 1; overflow: hidden; } .tm-coord-box .tm-c-disp i { color: #233; font-style: normal; }
.tm-coord-box .tm-c-cur { color: #7dff3a; animation: dz-spin 0s; }
.tm-coord-box .tm-c-disp .sim-btn { width: auto; flex: none; margin: 0; padding: 3px 8px; font-size: 12px; }
.tm-coord-box .tm-c-pad { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin: 8px 0; }
.tm-coord-box .tm-c-pad button { height: 44px; border-radius: 22px; background: #13202a; color: #e8f4ff; border: 1px solid #2a4a5a; font-size: 18px; cursor: pointer; }
.tm-coord-box .tm-c-pad button:active { background: #1d5a7a; }
.tm-coord-box .tm-c-quick, .tm-coord-box .tm-c-foot { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; align-items: center; }
.tm-coord-box .tm-c-quick .sim-btn, .tm-coord-box .tm-c-foot .sim-btn { width: auto; flex: 1 1 auto; margin: 0; padding: 6px 8px; font-size: 12px; }
.tm-coord-box .sim-btn.on { background: #1d5a7a; color: #fff; }
.tm-coord-box .tm-c-foot .sim-btn.tm-send { background: #14532d; border-color: #3aa76d; font-size: 14px; }   /* 27 — .sim-btn.on · .tm-c-foot .sim-btn 보다 구체적으로 */
.tm-coord-box .tm-c-ok { font-family: monospace; font-size: 15px; color: #7dff3a; padding: 8px 0; }
.tm-coord-box .tm-ok { color: #7dff3a; } .tm-coord-box .tm-err { color: var(--c-warn); margin-top: 6px; font-size: 12px; }
#team-coord-card { display: none; position: fixed; left: 50%; top: 110px; transform: translateX(-50%); z-index: 30025; flex-direction: column; gap: 4px; max-width: min(560px, 94vw);
  padding: 10px 14px; background: rgba(8, 30, 18, 0.96); border: 2px solid #3aa76d; border-radius: 10px; color: #e8fff0; box-shadow: 0 8px 26px rgba(0,0,0,0.6); }
#team-coord-card b { color: #8dffb9; font-size: 16px; } #team-coord-card span { font-size: 13px; }
#team-coord-card div { display: flex; gap: 6px; } #team-coord-card .sim-btn { width: auto; flex: none; margin: 0; padding: 6px 14px; }
#team-coord-card .sim-btn.on { background: #14532d; color: #fff; border-color: #3aa76d; font-weight: bold; }
/* 💡 건의사항(73-feedback.js) — 시작 화면 단추 · 창(시작 잠금 덮개 2147483000 보다 위) */
#gate-fb { order: 9; display: flex; gap: 6px; align-items: baseline; justify-content: center; margin-top: 4px; padding: 8px 10px; border-radius: 8px; cursor: pointer;
  border: 1px dashed #5a6a3a; background: rgba(255,210,58,0.06); color: #ffe48a; font-size: 14px; }
#gate-fb span { font-size: 11px; color: #a9b28a; }
#gate-fb:hover, #gate-fb:focus { border-style: solid; border-color: #ffd23a; background: rgba(255,210,58,0.14); outline: none; }
/* 🔧 HUMS 분석(시작 화면 · 기종 아래 — 28b-hums.js maintOpen) — 하나뿐이라 한 줄 가득 가로로(이름 왼쪽 · 설명 오른쪽 · 좁으면 아래로) ·
   비행 화면 고르기와 다른 색(정비 · 주황) · 프로그램 꾸밈은 80b-maint-ui.js */
.gate-maint-btn { display: flex; flex-wrap: wrap; gap: 4px 14px; align-items: center; justify-content: center; padding: 12px 18px; border-radius: 8px; cursor: pointer;
  border: 1px solid #7a5a2a; background: rgba(255,150,40,0.08); color: #ffd9a8; font-size: 15px; text-align: center; }
.gate-maint-btn b { white-space: nowrap; }
.gate-maint-btn span { font-size: 11px; color: #b89a78; }
.gate-maint-btn:hover, .gate-maint-btn:focus-visible { border-color: #ffa040; background: rgba(255,150,40,0.18); outline: none; }
#fb-wrap { display: none; position: fixed; inset: 0; z-index: 2147483100; align-items: center; justify-content: center; padding: 12px; background: rgba(0,0,0,0.6); overflow-y: auto; }
#fb-wrap .fb-box { display: flex; flex-direction: column; gap: 8px; width: min(640px, 100%); max-height: calc(100vh - 24px); overflow-y: auto; margin: auto; padding: 14px 16px;
  background: #0d151d; border: 1px solid #ffd23a; border-radius: 10px; color: #e6edf3; font: 13px/1.5 sans-serif; box-shadow: 0 10px 40px rgba(0,0,0,0.6); }
#fb-wrap .fb-head { display: flex; align-items: center; gap: 8px; font-size: 16px; color: #ffe48a; }
#fb-wrap .fb-sp { flex: 1; }
#fb-wrap .fb-tabs, #fb-wrap .fb-tools, #fb-wrap .fb-acts { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
#fb-wrap .fb-tab { flex: 1; padding: 7px; border-radius: 6px; cursor: pointer; border: 1px solid #2f4a5a; background: rgba(255,255,255,0.04); color: #c8d6e2; font-size: 14px; }
#fb-wrap .fb-tab.on { border-color: #ffd23a; background: rgba(255,210,58,0.16); color: #fff; font-weight: bold; }
#fb-wrap .fb-btn { padding: 5px 10px; border-radius: 6px; cursor: pointer; border: 1px solid #2f5a6a; background: rgba(0,229,255,0.08); color: #e8f6ff; font-size: 13px; }
#fb-wrap .fb-btn.on { border-color: var(--c-accent); background: rgba(0,229,255,0.22); font-weight: bold; }
#fb-wrap .fb-go { border-color: #ffd23a; background: rgba(255,210,58,0.18); color: #fff; font-weight: bold; padding: 7px 16px; }
#fb-wrap .fb-del { border-color: #7a3a3a; background: rgba(255,80,80,0.08); color: #ffc8c8; }
#fb-wrap .fb-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
#fb-wrap .fb-row input { flex: 1 1 180px; }
#fb-wrap input, #fb-wrap select, #fb-wrap textarea { font: 14px sans-serif; padding: 7px 9px; border-radius: 6px; border: 1px solid #3a4a5a; background: #05080c; color: #fff; outline: none; box-sizing: border-box; }
#fb-wrap textarea { width: 100%; resize: vertical; min-height: 120px; line-height: 1.5; }
#fb-wrap input:focus, #fb-wrap textarea:focus, #fb-wrap select:focus { border-color: #ffd23a; }
#fb-wrap .fb-note { color: #9fb0c0; font-size: 12px; }
#fb-wrap .fb-cnt { color: #8fa6b6; font-size: 11px; }
#fb-wrap .fb-msg { min-height: 16px; font-size: 12px; color: #9fb0c0; }
#fb-wrap .fb-msg.ok { color: #7dff9a; } #fb-wrap .fb-msg.warn { color: #ffb15a; }
#fb-wrap .fb-sub { margin-top: 4px; color: #ffe48a; font-weight: bold; font-size: 13px; } #fb-wrap .fb-sub i { color: #8fa6b6; font-weight: normal; font-size: 11px; }
#fb-wrap .fb-list { display: flex; flex-direction: column; gap: 6px; }
#fb-wrap .fb-item { padding: 8px 10px; border-radius: 8px; border: 1px solid #24384a; background: rgba(255,255,255,0.03); }
#fb-wrap .fb-item.new { border-color: #ffd23a; }
#fb-wrap .fb-meta { color: #8fa6b6; font-size: 11px; }
#fb-wrap .fb-text { white-space: pre-wrap; word-break: break-word; margin: 4px 0; color: #f0f5fa; }
#fb-wrap .fb-st.st-new { color: #ffd23a; } #fb-wrap .fb-st.st-read { color: #8fd3ff; } #fb-wrap .fb-st.st-done { color: #7dff9a; } #fb-wrap .fb-st.st-del { color: #c0a0a0; }
#fb-wrap .fb-none { color: #8fa6b6; font-size: 12px; padding: 6px 0; }
/* 🛰 인터넷 중계 상태 · 점검 · 예비 중계(74-relay.js · 28) — 상태 알약은 창 위 막대(TEAM WORK · 기기 분리) 오른쪽 */
.rtc-st { margin-left: auto; margin-right: 8px; padding: 2px 8px; border-radius: 10px; border: 1px solid #3a4a56; font-size: 12px; font-weight: normal; white-space: nowrap; cursor: pointer; color: #9fb3c2; background: #0d151b; }
.rtc-st[data-lvl="ok"] { color: #7dff9a; border-color: #2f6f52; } .rtc-st[data-lvl="wait"] { color: #ffd23a; border-color: #7a6a20; } .rtc-st[data-lvl="bad"] { color: #ff7b7b; border-color: #7a2a2a; }
#relay-wrap { display: none; position: fixed; inset: 0; z-index: 30040; background: rgba(0,0,0,0.5); align-items: center; justify-content: center; }
#relay-wrap .set-box { width: min(620px, 96vw); max-height: 88vh; overflow-y: auto; background: var(--c-panel); border: 1px solid var(--c-line); border-radius: 8px; color: var(--c-text); font-size: 14px; padding-bottom: 10px; }
#relay-wrap .rl-row { display: flex; flex-wrap: wrap; gap: 4px 10px; align-items: baseline; font-size: 13px; padding: 2px 0; }
#relay-wrap .rl-row > span { color: var(--c-muted); font-size: 12px; } #relay-wrap .rl-row i { color: #ffd23a; font-style: normal; font-size: 11px; }
#relay-wrap .rl-row.ok > b { color: #7dff9a; } #relay-wrap .rl-row.wait > b { color: #ffd23a; } #relay-wrap .rl-row.bad > b { color: #ff7b7b; }
#relay-wrap input[data-rlv="url"] { width: 100%; box-sizing: border-box; padding: 6px 8px; background: #000; color: #e8f4ff; border: 1px solid #2a4a5a; border-radius: 4px; font-family: monospace; font-size: 13px; }
#relay-wrap .rl-btns { display: flex; flex-wrap: wrap; gap: 4px; } #relay-wrap .rl-msg { min-height: 1em; font-size: 12px; color: #8fd3ff; }
#relay-wrap .tp-none { padding: 4px 12px; font-size: 12px; color: var(--c-muted); line-height: 1.5; }
#keys-wrap { display: none; position: fixed; inset: 0; z-index: 30040; background: rgba(0,0,0,0.5); align-items: center; justify-content: center; }
#keys-wrap .set-box { width: min(560px, 96vw); max-height: 88vh; overflow-y: auto; background: var(--c-panel); border: 1px solid var(--c-line); border-radius: 8px; color: var(--c-text); font-size: 14px; padding-bottom: 10px; }
#keys-wrap .tp-none { padding: 4px 12px; font-size: 12px; color: var(--c-muted); line-height: 1.5; }
#keys-wrap .ky-list { padding: 0 12px; }
#keys-wrap .ky-row { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; padding: 3px 0; border-bottom: 1px solid rgba(255,255,255,0.06); font-size: 13px; }
#keys-wrap .ky-row > span { flex: 1 1 200px; }
#keys-wrap .ky-row kbd { min-width: 70px; text-align: center; padding: 2px 6px; border: 1px solid #4a5a6a; border-radius: 4px; background: #0d1318; font: 12px monospace; }
#keys-wrap .ky-row.moved kbd { color: #7dff9a; border-color: #2f7a45; }
#keys-wrap .ky-row.wait kbd { color: #ffd23a; border-color: #ffd23a; }
#keys-wrap .ky-msg { min-height: 1em; padding: 6px 12px 0; font-size: 12px; color: #8fd3ff; }
#keys-wrap .ky-grp { padding: 10px 0 2px; font-size: 11px; color: var(--c-muted); letter-spacing: 1px; }
#keys-wrap .ky-btns { display: flex; justify-content: flex-end; padding: 6px 12px 0; }
`;
  if (st) st.textContent += css;
  else { const n = document.createElement('style'); n.id = 'app-style'; n.textContent = css; (document.head || document.documentElement).appendChild(n); }
})();
// 기종 전용 꾸밈(20) — 그 기종 파일(index.html data-ac)이 읽힐 때 같은 <style id="app-style"> 에 이어 붙인다
//   흰수리로 열면 팬더 · CN-235 · KA-32 화면 꾸밈 규칙이 아예 없다(꾸밈 계산이 가볍다). 같은 이름표로 두 번 붙이지 않는다
const _appStyleAc = new Set();
function appStyleAdd(tag, css) {
  if (_appStyleAc.has(tag)) return false;
  _appStyleAc.add(tag);
  const st = document.getElementById('app-style');
  if (st) st.textContent += '\n/* ' + tag + ' */\n' + css;
  return true;
}
