// 36c-kuhpanel.js — 흰수리(KUH-1CG) Cockpit Mode 계기판(사진 — 실기 Instrument Panel 배치)
//   15b-ckpit.js 조종석 그림(1600×900)에 흰수리일 때만 얹는다:
//   · 회색 계기판 앞면 · 위 차양 테 · 가운데 솟은 혹(ISI · EGPWS) — SVG(반투명 틀 · kuhPanelFace)
//   · MWP 둘(PFD 위 — WARN ◂PRESS TO RESET▸ CAUT │ REV PRESS TO REV) · ISI(통합 예비 계기 — 자세 · 속도 · 고도 · 방위) ·
//     EGPWS(지형 경고 화면 — 기수 위 지형 색 · 거리 · TERRAIN/PULL UP) · FCP 둘(PFD 아래 — IAS HDG VS ALT.A [ALT] CR.HT │ BARO UPLIM /
//     [ ] [NAVD CPL] [ ] [T-DOWN] [T.D.HOV] H.HT │ CRS DH) · 시계 둘(태엽식 아날로그 — 돌리는 베젤 · 크로노 보조 초침 · 보조 분침) · PIP(감지데이터 시현장치 — 36d-kuhpip.js) ·
//     점화(IGNITION) 스위치 — 캔버스(또렷하게 · kuhPanelDraw 가 1초에 열 번)
//   누름: MWP WARN · CAUT = 승인(casAckAll) · REV = 그 자리 PFD · MFD 통합모드 켬 · 끔(mfdRevPress) · FCP 노브 = 왼쪽 ‹ · 오른쪽 › · 가운데 누름(휠로도 돌린다) ·
//         FCP 버튼 = 그 모드 · FCP 빈 자리 = PFD 팝아웃(FCP SIMPLE) · PIP 키 11개(36d-kuhpip.js kpPipKey) ·
//         점화 스위치 = 위쪽 ON · 아래쪽 OFF(상부 패널 토글처럼) ·
//         시계 손잡이 셋(판에 수직 · 둥근 꼴) = 오른쪽 위 다기능(누름 = 초시계 시작 · 멈춤 · 시계 방향 딸깍 = 원위치) · 오른쪽 아래 베젤 · 왼쪽 아래 시각 맞춤 ·
//         EGPWS 키(TER OVL TFC VUE ↑ ↓ M SENS MUTE · MINS/밝기 노브) · ISI 키(HP/IN · ALN · SET 노브) — 작은 칸 · 팝아웃 모두 ·
//         PIP 화면 · 시계 · ISI · EGPWS 화면 = 조종석 팝아웃(크게 — 팝아웃 안 EGPWS 화면 누름 = 거리 2/5/10/20 NM · 휠로도)
// ── 자리(그림 좌표 1600×900 — 15b CKPIT_SCR 의 흰수리 화면 넷이 y 528 에 있다) ──
const KP_ITEMS = {
  mwpL:  { x: 250, y: 481, w: 200, h: 30 },
  mwpR:  { x: 1150, y: 481, w: 200, h: 30 },
  isi:   { x: 702, y: 420, w: 84, h: 86 },
  egpws: { x: 814, y: 420, w: 84, h: 86 },
  fcpL:  { x: 222, y: 710, w: 256, h: 72 },
  fcpR:  { x: 1122, y: 710, w: 256, h: 72 },
  clkL:  { x: 497, y: 712, w: 66, h: 66 },
  clkR:  { x: 1037, y: 712, w: 66, h: 66 },
  pip:   { x: 590, y: 712, w: 165, h: 66 },
  ign:   { x: 908, y: 714, w: 44, h: 62 },
};
const KP_TITLE = { mwpL: 'MWP — WARN · CAUT 누르면 승인 · REV 누르면 이 자리 PFD · MFD 통합모드(REV 황색등) · 다시 누르면 정상', isi: 'ISI(MA400S 통합형 예비계기) — HP/IN(MODE) 기압 단위 hPa ↔ inHg · ALN(RST) 자세 정렬 · SET 노브 왼쪽 − · 오른쪽 + · 가운데 누름 BARO ↔ BRT(휠로도) · 화면을 누르면 크게(팝아웃)',
  egpws: 'EGPWS(SANDEL ST3453H HeliTAWS) — TER 지형보기(TERR ↔ TOPO) · OVL 중첩(항로 · 송전선) · TFC 교통정보 · VUE 보기전환(360° ↔ ARC) · ↑↓ 범위 확대/축소 · MINS/밝기 노브(왼쪽 − · 오른쪽 + · 누름 MINS ↔ BRT) · M 메뉴 · SENS 감도(NORM ↔ LOW) · MUTE 경보 음소거 · 화면을 누르면 크게(팝아웃 — 화면 누름 = 범위 2/5/10/20 NM) · 휠로 범위', fcpL: 'FCP — 노브 왼쪽 ‹ · 오른쪽 › · 가운데 누름(휠로 돌린다) · 빈 곳은 PFD 팝아웃',
  clkL: '시계 — 오른쪽 위 손잡이(다기능): 누르면 초시계 시작 · 다시 누르면 멈춤 · 시계 방향 딸깍(손잡이 오른쪽 · 휠 위로) = 원위치 · 오른쪽 아래 손잡이: 베젤 돌리기(왼쪽 ‹ · 오른쪽 › · 휠 — 1분씩) · 왼쪽 아래 손잡이: 시각 맞춤(‹ › 1시간씩 — 현지 ↔ UTC · 가운데 누름 = 처음대로) · 판을 누르면 크게(팝아웃)', pip: 'PIP(감지데이터 시현장치) — ▲▼◀▶ 커서 · ENT 고름 · CLR 뒤로 · PAGE UP/DN 쪽 · BRT/DIM 밝기 · EVN 이벤트 저장 · 화면을 누르면 크게(팝아웃)', ign: 'IGNITION — 위쪽을 누르면 ON · 아래쪽을 누르면 OFF' };
KP_TITLE.mwpR = KP_TITLE.mwpL; KP_TITLE.fcpR = KP_TITLE.fcpL; KP_TITLE.clkR = KP_TITLE.clkL;
const KP_K = 4;                                   // 캔버스 화소 = 그림 좌표 × 4 이상(작은 칸도 글자가 또렷하게 · 팝아웃은 보이는 크기 × 화면 배율)
const kp = { egRng: 5, ign: false, press: null };   // EGPWS 거리(NM) · 점화 스위치 · 방금 누른 키(눌린 그림 0.18초)
const KP_EG_RNG = [2, 5, 10, 20];
// EGPWS · ISI 설정 — 이 기기에 남긴다(kuhStby)
//   sens — NORM · LOW(LOW-SENS) · TAC(TACTICAL) · OBST(OBST-ONLY) · minsType RA · BARO · tcomp 기압 MINS 온도 보정 · co 모드 6 고른 호창 높이(36k-kuhsys4.js) ·
//   inh — TAWS INHIBIT(MUTE 2초 — 남기지 않는다) · minsSt — MINS 버그 ''(청록) · near(100ft 안 흰색) · hit(도달 황색)
const kpEg = { mode: 'TERR', ovl: true, tfc: true, vue: '360', sens: 'NORM', knob: 'MINS', mins: 200, brt: 100, rings: true, menu: false, mi: 0, test: 0, mute: '', minsArm: false,
               minsType: 'RA', tcomp: false, co: '100,50,20,10', inh: false, minsSt: '' };
const kpIsi = { q: null, unit: 'HPA', knob: 'BARO', brt: 100, alnT: 0 };       // q: ISI 자체 기압(null 이면 PFD 기압을 따른다)
const KP_EG_KEEP = ['mode', 'ovl', 'tfc', 'vue', 'sens', 'knob', 'mins', 'brt', 'rings', 'minsType', 'tcomp', 'co'], KP_ISI_KEEP = ['q', 'unit', 'knob', 'brt'];
// 시계 — 시계마다(부조종사석 clkL · 기장석 clkR): 크로노(02b chronoNew — 남기지 않는다) · 베젤 눈금(분 0~59) · 시각 맞춤(시간 0~23 — 현지 ↔ UTC)
const kpClk = { clkL: { ch: chronoNew(), bez: 0, hr: 0 }, clkR: { ch: chronoNew(), bez: 0, hr: 0 } };
try {
  const v = lsJson('kuhStby', null);
  const keep = (dst, src, ks) => ks.forEach(k => { const x = src && src[k]; if (k === 'q') dst.q = Number.isFinite(x) ? clamp(x, 940, 1060) : null; else if (x !== undefined && typeof x === typeof dst[k]) dst[k] = x; });   // 같은 꼴만(망가진 값은 기본)
  if (v) { keep(kpEg, v.eg, KP_EG_KEEP); keep(kpIsi, v.isi, KP_ISI_KEEP); if (KP_EG_RNG.includes(v.rng)) kp.egRng = v.rng; }
  if (v && v.clk) for (const k in kpClk) { const o = v.clk[k] || {}; if (Number.isInteger(o.bez)) kpClk[k].bez = ((o.bez % 60) + 60) % 60; if (Number.isInteger(o.hr)) kpClk[k].hr = ((o.hr % 24) + 24) % 24; }
} catch (e) { _swallow(e); }
function _kpStbySave() { const pick = (o, ks) => Object.fromEntries(ks.map(k => [k, o[k]])); consoleSave('kuhStby', () => ({ eg: pick(kpEg, KP_EG_KEEP), isi: pick(kpIsi, KP_ISI_KEEP), rng: kp.egRng,
  clk: Object.fromEntries(Object.entries(kpClk).map(([k, o]) => [k, { bez: o.bez, hr: o.hr }])) })); }
function kpPressed(it, k) { const p = kp.press; return !!p && p.it === it && p.k === k && performance.now() - p.t < 180; }
// ── 계기판 앞면(SVG — 15b _ckpitSvg 가 화면 베젤보다 먼저 그린다) ──
//   앞면은 하부 콘솔(페디스털 · #lcon-wrap .ov-plate)과 같은 조금 밝은 검은 판(위 왼쪽 빛 반사까지 · 사용자 요청 — PFD · MFD 자리도 아래 띠와 같은 색) ·
//   위 테(차양 끝) · 가운데 혹(ISI · EGPWS 자리) · 아래 둥근 끝 · 나사
function kuhPanelFace() {
  const top = 'M150 522 C150 494 172 476 210 476 L640 476 C664 476 674 468 686 448 C698 428 708 414 736 414 L864 414 C892 414 902 428 914 448 C926 468 936 476 960 476 L1390 476 C1428 476 1450 494 1450 522';
  const sc = (x, y) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#6f7377" stroke="#3a3d40" stroke-width="1"/><path d="M${x - 2} ${y}H${x + 2}" stroke="#2a2c2f" stroke-width="1"/>`;
  const face = `${top} L1450 762 Q1450 798 1412 798 L188 798 Q150 798 150 762 Z`;
  return `<!-- 흰수리 계기판 앞면(사진 배치 — 하부 콘솔과 같은 검은 판 · 차양 테 · 가운데 혹) -->
  <linearGradient id="kp-face" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#303034"/><stop offset=".5" stop-color="#2a2a2e"/><stop offset="1" stop-color="#252528"/></linearGradient>
  <linearGradient id="kp-face-gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset=".38" stop-color="#fff" stop-opacity=".014"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <path d="${face}" fill="url(#kp-face)" stroke="#111" stroke-width="2"/>
  <path d="${face}" fill="url(#kp-face-gl)"/>
  <path d="${top}" fill="none" stroke="#141517" stroke-width="13" stroke-linecap="round"/>
  <path d="${top}" fill="none" stroke="#45474b" stroke-width="2" transform="translate(0 -5)"/>
  <path d="M150 704 H1450" stroke="#3e3f44" stroke-width="1.2" opacity=".8"/>
  ${[[170, 500], [1430, 500], [170, 780], [1430, 780], [800, 790], [690, 500], [910, 500]].map(([x, y]) => sc(x, y)).join('')}`;
}
// 캔버스 칸(15b _ckpitEl 이 화면 칸 뒤에 넣는다)
function kuhPanelHtml(pct) {
  return Object.entries(KP_ITEMS).map(([k, r]) =>
    `<canvas class="kp-cv" data-kp="${k}" title="${KP_TITLE[k] || ''}" style="position:absolute;display:block;pointer-events:auto;cursor:pointer;${pct(r.x, r.y, r.w, r.h)}"></canvas>`).join('');
}
// ── 그리기(15b ckpitDraw 가 1초에 열 번) ──
function kuhPanelDraw(el) {
  if (!el) return;
  if (!el._kpWheel) { el._kpWheel = true; el.addEventListener('wheel', _kpWheel, { passive: false }); }
  el.querySelectorAll('canvas.kp-cv').forEach(_kpDrawCv);
  const pc = document.getElementById('kp-pop-cv');                // 조종석 팝아웃(3D 화면 위 층 — #sim-ckpit 밖)
  if (pc && !el.contains(pc)) _kpDrawCv(pc);
}
function _kpDrawCv(c) {
  const k = c.dataset.kp, r = KP_ITEMS[k];
  if (!r || !(c.clientWidth > 2)) return;
  const K = clamp(Math.ceil(c.clientWidth * (window.devicePixelRatio || 1) / r.w), KP_K, 16);
  const W = r.w * K, H = r.h * K;
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  if (k === 'pip') { const sig = kpPipSig(); if (c._kpSig === sig && c._kpW === W) return; c._kpSig = sig; c._kpW = W; }   // PIP 화면 글이 그대로면 두기
  const g = c.getContext('2d');
  g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, r.w, r.h);
  try {
    if (k.startsWith('mwp')) _kpMwp(g, r, k);
    else if (k === 'isi') _kpIsi(g, r);
    else if (k === 'egpws') _kpEgpws(g, r);
    else if (k.startsWith('fcp')) _kpFcp(g, r);
    else if (k.startsWith('clk')) _kpClock(g, r, k);
    else if (k === 'pip') _kpPip(g, r);
    else if (k === 'ign') _kpIgn(g, r);
  } catch (e) { _swallow(e); }
}
// ── 조종석 팝아웃(Cockpit Mode 에서만 — 15b CKPIT_POP · PC · 창 모드에는 창을 따로 두지 않는다) ──
//   PIP 화면 · 시계 · ISI · EGPWS 를 누르면 3D 화면에 크게 — 팝아웃 칸도 canvas.kp-cv[data-kp] 하나(#kp-pop-cv)라
//   그림(_kpDrawCv) · 누름(kpHit) · 휠(_kpWheel)을 작은 칸과 함께 쓴다. 팝아웃 안: PIP 키 · EGPWS · ISI 키와 노브 · EGPWS 화면 누름 = 거리 바꿈.
const KP_POP = { pip: 'PIP', clkL: 'CLOCK — 부조종사석', clkR: 'CLOCK — 기장석', isi: 'ISI', egpws: 'EGPWS' };
const KP_POP_TIP = { pip: KP_TITLE.pip.replace(/ · 화면을 누르면.*$/, ''), isi: KP_TITLE.isi.replace(/ · 화면을 누르면.*$/, ''),
  egpws: KP_TITLE.egpws.replace(/ · 화면을 누르면.*$/, '') + ' · 화면 누름 = 범위 2/5/10/20 NM · 휠로도' };
KP_POP_TIP.clkL = KP_POP_TIP.clkR = KP_TITLE.clkL.replace(/ · 판을 누르면.*$/, '') + ' · 손잡이 밖에서 휠 = 베젤';
try { for (const k in KP_POP) { CKPIT_POP['kp_' + k] = KP_POP[k]; CKPIT_POP_AR['kp_' + k] = KP_ITEMS[k].w / KP_ITEMS[k].h; } } catch (e) { _swallow(e); }
// 15b _ckPopSync 가 팝아웃을 켜고 끌 때(pop: 띄운 화면 · 꺼지면 null) — 우리 것이면 칸을 두고 아니면 치운다
function _kpPopSync(pop, host) {
  const k = typeof pop === 'string' && pop.startsWith('kp_') ? pop.slice(3) : null;
  let c = document.getElementById('kp-pop-cv');
  if (!k || !KP_ITEMS[k] || !host) { if (c) c.remove(); return; }
  if (!c) {
    c = document.createElement('canvas'); c.id = 'kp-pop-cv'; c.className = 'kp-cv';
    c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;cursor:pointer';
    c.addEventListener('wheel', _kpWheel, { passive: false });
  }
  if (c.dataset.kp !== k) { c.dataset.kp = k; c.title = KP_POP_TIP[k] || KP_POP[k]; c._kpSig = null; }
  if (c.parentElement !== host) host.appendChild(c);
  _kpDrawCv(c);
}
appHook('ckPop', _kpPopSync);
function kpEgRngStep(d, wrap = false) {            // EGPWS 거리 한 칸(d +1 넓게 · −1 좁게 · 누름은 끝에서 처음으로 · 휠은 끝에서 멈춤)
  const i = KP_EG_RNG.indexOf(kp.egRng), n = KP_EG_RNG.length;
  kp.egRng = KP_EG_RNG[d > 0 ? (wrap ? (i + 1) % n : Math.min(n - 1, i + 1)) : Math.max(0, i - 1)]; _kpEgTer.t = 0; _kpStbySave();
}
const _kpT = (g, t, x, y, fs, col, a = 'center', b = 'bold') => { g.fillStyle = col; g.font = `${b} ${fs}px Arial, Helvetica, sans-serif`; g.textAlign = a; g.textBaseline = 'middle'; g.fillText(t, x, y); };
const _kpRR = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
const _kpScrew = (g, x, y, r = 3) => { g.fillStyle = '#8a8e92'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#3a3d40'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x - r * 0.6, y); g.lineTo(x + r * 0.6, y); g.stroke(); };
// 베젤 키(사각 · 글 한 줄 또는 두 줄) · 노브(톱니 · 가운데 글 또는 지시선) — EGPWS · ISI 가 함께 쓴다
function _kpKey(g, x, y, w, h, t1, t2, on) {
  g.fillStyle = '#0e0f11'; _kpRR(g, x - 0.5, y - 0.5, w + 1, h + 1, 1.8); g.fill();
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, on ? '#70747a' : '#4c5056'); gr.addColorStop(1, on ? '#4c5056' : '#2c2f33');
  g.fillStyle = gr; _kpRR(g, x, y + (on ? 0.3 : 0), w, h, 1.5); g.fill(); g.strokeStyle = '#17181a'; g.lineWidth = 0.4; g.stroke();
  const fs = Math.min(h * 0.36, w / Math.max(2.6, t1.length * 0.62));
  if (t2) { _kpT(g, t1, x + w / 2, y + h * 0.4, fs, '#f2f4f6'); _kpT(g, t2, x + w / 2, y + h * 0.73, fs * 0.62, '#cfd3d7', 'center', 'normal'); }
  else _kpT(g, t1, x + w / 2, y + h / 2 + 0.2, t1.length <= 1 ? h * 0.55 : fs, '#f2f4f6');
}
function _kpKnob(g, x, y, r, t, on) {
  g.fillStyle = '#0c0d0e'; g.beginPath(); g.arc(x, y, r + 0.8, 0, 7); g.fill();
  const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r); gr.addColorStop(0, on ? '#7c8086' : '#5f6369'); gr.addColorStop(1, '#202224');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 0.35;
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); }
  if (t) _kpT(g, t, x, y + 0.2, r * 0.5, '#f2f4f6');
  else { g.strokeStyle = '#e6e8ea'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, y - r * 0.2); g.lineTo(x, y - r * 0.78); g.stroke(); }
}
function _kpNight() { try { return (ovhdGet('display') || 'DAY') !== 'DAY'; } catch (e) { return false; } }
// ── MWP(주 경고 패널) — 부조종사석(왼쪽 · 사진): WARN ◂PRESS TO RESET▸ CAUT │ REV PRESS TO REV
//   기장석(오른쪽)은 거울처럼 반대로: PRESS TO REV REV │ CAUT ◂PRESS TO RESET▸ WARN(교범 · 사용자 확인) ──
// k: 'mwpL'(부조종사석 · 왼쪽 PFD · MFD1) · 'mwpR'(기장석 · 오른쪽) — REV 는 그 쪽 통합모드일 때(빼면 어느 쪽이든)
function kpMwpState(k) {
  const lt = lampTestOn, act = [...casAct.values()];
  let rev = false; try { rev = mfdRevLamp(k === 'mwpL' ? 'L' : k === 'mwpR' ? 'R' : null); } catch (e) { _swallow(e); }
  return { warn: lt || casAckPending() === 'W' || act.some(m => m.lvl === 1 && !m.ack), caut: lt || act.some(m => m.lvl === 2 && !m.ack), rev: lt || rev };
}
const KP_MWP_LAMP = { WARN: [38, '#e01818', '#3a0000'], CAUT: [96, '#2a2a24', '#ffb000'], REV: [140, '#2a2a24', '#ffb000'] };   // 왼쪽 판의 램프 왼쪽 끝(너비 22)
// 그 판의 x — 기장석(mwpR)은 좌우를 뒤집는다(w: 그릴 것의 너비)
function kpMwpX(k, x, w = 0) { return k === 'mwpR' ? KP_ITEMS.mwpR.w - x - w : x; }
function _kpMwp(g, r, k) {
  const st = kpMwpState(k), leg = _kpNight() ? '#38e038' : '#d4d7da', X = (x, w) => kpMwpX(k, x, w), m = k === 'mwpR' ? -1 : 1;
  g.fillStyle = '#0c0d0e'; _kpRR(g, 0, 0, r.w, r.h, 2.5); g.fill();
  _kpScrew(g, 7, r.h / 2, 3.4); _kpScrew(g, r.w - 7, r.h / 2, 3.4);
  for (const [t, [x0, bg, fg]] of Object.entries(KP_MWP_LAMP)) {
    const on = t === 'WARN' ? st.warn : t === 'CAUT' ? st.caut : st.rev, x = X(x0, 22);
    g.fillStyle = '#7c8084'; g.fillRect(x - 1.5, 3.5, 25, 23);                       // 회색 테(사진)
    g.fillStyle = on ? bg : '#3b3e41'; g.fillRect(x, 5, 22, 20);
    if (on && t === 'WARN') { g.shadowColor = '#ff3020'; g.shadowBlur = 6; g.fillRect(x, 5, 22, 20); g.shadowBlur = 0; }
    _kpT(g, t, x + 11, 15.5, 5.6, on ? fg : '#55584f');                             // 꺼지면 희미한 새김 글자
  }
  // ◂ PRESS TO RESET ▸ — WARN 과 CAUT 사이 · │ 가름 · PRESS TO REV
  [['PRESS', 10.5], ['TO', 15], ['RESET', 19.5]].forEach(([t, y]) => _kpT(g, t, X(77), y, 3.6, leg));
  g.fillStyle = leg; [[64, 1], [90, -1]].forEach(([x0, s0]) => { const x = X(x0), s = s0 * m; g.beginPath(); g.moveTo(x - s * 1.6, 15); g.lineTo(x + s * 1.4, 13); g.lineTo(x + s * 1.4, 17); g.closePath(); g.fill(); });   // 화살은 WARN · CAUT 쪽
  g.strokeStyle = leg; g.lineWidth = 1; g.beginPath(); g.moveTo(X(128), 4); g.lineTo(X(128), 26); g.stroke();
  [['PRESS', 10.5], ['TO', 15], ['REV', 19.5]].forEach(([t, y]) => _kpT(g, t, X(178), y, 3.6, leg));
}
// ── ISI(통합형 예비계기 MA400S — 사진: 둥근 네모 베젤 · 왼쪽 위 광도 감지기 · 아래 HP/IN(MODE) · ALN(RST) 단추 · SET 노브) ──
//   화면: 자세(롤 눈금 10 20 30 45 60 · 피치 사다리) · 왼쪽 IAS 띠 · 오른쪽 ALT 띠(시안 = 6초 승강 추세) · 아래 경사각 볼 ·
//         왼쪽 아래 기압(hPa ↔ inHg) · 오른쪽 아래 노브 상태(BARO ↔ BRT) · 오른쪽 위 헤딩
//   HP/IN = 기압 단위 hPa ↔ IN · ALN(RST) = 자세 정렬(3초 — 'ALIGNING' · 그동안 수평) ·
//   SET 노브 = 왼쪽 − · 오른쪽 + · 가운데 누름 BARO ↔ BRT(휠로도) — 기압은 ISI 자체 값(처음에는 PFD 기압을 따라간다)
const KP_ISI_SCR = { x: 12, y: 9, w: 60, h: 58 };
const KP_ISI_BTN = [['hpin', 21.5, 72, 11.5, 10, 'HP/IN', '(MODE)'], ['aln', 40.5, 72, 11.5, 10, 'ALN', '(RST)']];
const KP_ISI_KNOB = { x: 69, y: 77.5, r: 6.4 };
function _kpIsiQ() { const q = Number.isFinite(window._qnhHpa) ? window._qnhHpa : QNH_STD; return kpIsi.q == null ? q : kpIsi.q; }
function _kpIsiAlt(v) { const h = v && Number.isFinite(v.alt) ? altTrue(v.alt) : S.alt; return altInd(h, _kpIsiQ()); }   // ISI 고도 — 참고도를 ISI 자체 기압으로 읽은 높이(v.alt 는 주 고도계 값 · 01-state.js · 1 hPa ≈ 27 ft)
function _kpIsi(g, r) {
  const W = r.w, H = r.h, bz = g.createLinearGradient(0, 0, 0, H);
  bz.addColorStop(0, '#3a3c40'); bz.addColorStop(1, '#232528');
  g.fillStyle = bz; _kpRR(g, 0, 0, W, H, 7); g.fill(); g.strokeStyle = '#55585d'; g.lineWidth = 0.9; g.stroke();
  g.fillStyle = '#161719'; _kpRR(g, 8, 5, W - 16, 65, 3.5); g.fill(); g.strokeStyle = '#0a0a0b'; g.lineWidth = 0.8; g.stroke();   // 화면 둘레(한 단 들어간 판)
  // 광도 감지기(왼쪽 위) · 아래 작은 표시등
  g.fillStyle = '#0d0e10'; g.beginPath(); g.arc(4.6, 4.8, 2, 0, 7); g.fill(); g.fillStyle = '#4b5057'; g.beginPath(); g.arc(4.2, 4.3, 0.7, 0, 7); g.fill();
  g.fillStyle = '#5c6066'; g.beginPath(); g.arc(13.5, 76, 1.1, 0, 7); g.fill();
  _kpIsiScreen(g, KP_ISI_SCR);
  KP_ISI_BTN.forEach(([k, x, y, w, h, t1, t2]) => _kpKey(g, x, y, w, h, t1, t2, kpPressed('isi', k)));
  _kpKnob(g, KP_ISI_KNOB.x, KP_ISI_KNOB.y, KP_ISI_KNOB.r, 'SET', kpPressed('isi', 'set'));
}
function _kpIsiScreen(g, Sc) {
  const v = gaugeVals(), now = performance.now(), aln = now - kpIsi.alnT < 3000;
  const { x: sx, y: sy, w: sw, h: sh } = Sc, cx = sx + sw / 2, cy = sy + sh * 0.46, pp = 1.15;
  const pit = aln ? 0 : v.pit, bnk = aln ? 0 : v.bnk;
  g.save(); g.beginPath(); g.rect(sx, sy, sw, sh); g.clip();
  // 하늘 · 땅 · 피치 사다리(5° 짧게 · 10° 길게 + 숫자)
  const R = sh * 0.3, cyR = cy;                                                         // 롤 눈금 반지름 — 사다리는 그 안 · 볼 위로만
  g.save(); g.translate(cx, cy); g.rotate(-bnk * D2R); g.translate(0, pit * pp);
  g.fillStyle = '#2f7fd6'; g.fillRect(-90, -140, 180, 140); g.fillStyle = '#8a5a2c'; g.fillRect(-90, 0, 180, 140);
  g.strokeStyle = '#fff'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(-90, 0); g.lineTo(90, 0); g.stroke();
  g.restore();
  g.save(); g.beginPath(); g.rect(cx - 17, cy - R + 3, 34, sy + sh - 19 - (cy - R + 3)); g.clip();
  g.translate(cx, cy); g.rotate(-bnk * D2R); g.translate(0, pit * pp);
  g.strokeStyle = '#fff'; g.lineWidth = 0.45;
  for (let p = -30; p <= 30; p += 5) {
    if (!p) continue; const y = -p * pp, w = p % 10 ? 3 : 7;
    g.beginPath(); g.moveTo(-w, y); g.lineTo(w, y); g.stroke();
    if (!(p % 10)) { _kpT(g, String(Math.abs(p)), -w - 3, y, 2.4, '#fff', 'center', 'normal'); _kpT(g, String(Math.abs(p)), w + 3, y, 2.4, '#fff', 'center', 'normal'); }
  }
  g.restore();
  // 롤 눈금(위 · 10 20 30 45 60) · 고정 지시 ▼ · 롤 지시 ▲(기울기만큼 돈다)
  // 롤 눈금 — 10 20 30 45 60(숫자는 10 20 30 · 두 띠 사이에만)
  g.save(); g.beginPath(); g.rect(sx + 12, sy, sw - 26, sh); g.clip();
  g.strokeStyle = '#fff'; g.lineWidth = 0.55; g.beginPath(); g.arc(cx, cyR, R, (-90 - 60) * D2R, (-90 + 60) * D2R); g.stroke();
  [10, 20, 30, 45, 60].forEach(a => [-a, a].forEach(s => {
    const t = (-90 + s) * D2R, l = a === 30 || a === 60 ? 2.4 : 1.5;
    g.beginPath(); g.moveTo(cx + Math.cos(t) * R, cyR + Math.sin(t) * R); g.lineTo(cx + Math.cos(t) * (R + l), cyR + Math.sin(t) * (R + l)); g.stroke();
    if (a <= 30) _kpT(g, a + '°', cx + Math.cos(t) * (R + 4.2), cyR + Math.sin(t) * (R + 4.2), 1.8, '#fff', 'center', 'normal');
  }));
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx, cyR - R); g.lineTo(cx - 1.8, cyR - R - 3); g.lineTo(cx + 1.8, cyR - R - 3); g.closePath(); g.fill();
  g.save(); g.translate(cx, cyR); g.rotate(-bnk * D2R);
  g.fillStyle = '#ffd23a'; g.beginPath(); g.moveTo(0, -R + 0.4); g.lineTo(-1.7, -R + 3.2); g.lineTo(1.7, -R + 3.2); g.closePath(); g.fill();
  g.restore(); g.restore();
  // 기준 날개(검정 · 흰 테)
  g.lineJoin = 'round';
  [['#fff', 2.4], ['#111', 1.3]].forEach(([c, lw]) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(cx - 15, cy); g.lineTo(cx - 6, cy); g.lineTo(cx - 3.5, cy + 2.6); g.moveTo(cx + 15, cy); g.lineTo(cx + 6, cy); g.lineTo(cx + 3.5, cy + 2.6); g.stroke(); });
  g.fillStyle = '#111'; g.strokeStyle = '#fff'; g.lineWidth = 0.5; g.fillRect(cx - 1, cy - 1, 2, 2); g.strokeRect(cx - 1, cy - 1, 2, 2);
  // IAS 띠(왼쪽) — 머리 'IAS knots' · 10kt 눈금 · 20kt 숫자 · 오른쪽 녹색 띠 · 지금 값 상자
  const tw = 12, kIas = 0.6, ias = appHookPipe('isiIas', Math.max(0, v.ias)), ty0 = sy + 7;   // 걸이 'isiIas' — 오를 때 20 · 내릴 때 18 kt(FLM 7.15 · 36n-kuhsys7.js)
  g.fillStyle = 'rgba(20,28,40,.45)'; g.fillRect(sx, ty0, tw, sh - 7);
  g.save(); g.beginPath(); g.rect(sx, ty0, tw + 1.5, sh - 7); g.clip();
  for (let s = Math.floor((ias - 50) / 10) * 10; s <= ias + 50; s += 10) {
    if (s < 0) continue; const y = cy - (s - ias) * kIas;
    g.strokeStyle = '#fff'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(sx + tw - 2, y); g.lineTo(sx + tw, y); g.stroke();
    if (!(s % 20)) _kpT(g, String(s), sx + tw - 2.6, y, 2.7, '#fff', 'right', 'bold');
  }
  g.fillStyle = '#2fd34a'; const gy = s => cy - (s - ias) * kIas; g.fillRect(sx + tw, gy(120), 1.2, gy(40) - gy(120));
  g.restore();
  g.fillStyle = 'rgba(40,46,56,.9)'; g.fillRect(sx, sy, tw, 7); _kpT(g, 'IAS', sx + 1, sy + 2.6, 2.6, '#fff', 'left'); _kpT(g, 'knots', sx + 1, sy + 5.4, 1.7, '#cfd6de', 'left', 'normal');
  const vbox = (x, w, t, right) => {
    g.fillStyle = '#000'; g.strokeStyle = '#fff'; g.lineWidth = 0.5; g.beginPath();
    if (right) { g.moveTo(x - 2.2, cy); g.lineTo(x, cy - 3.6); g.lineTo(x + w, cy - 3.6); g.lineTo(x + w, cy + 3.6); g.lineTo(x, cy + 3.6); }
    else { g.moveTo(x, cy - 3.6); g.lineTo(x + w, cy - 3.6); g.lineTo(x + w + 2.2, cy); g.lineTo(x + w, cy + 3.6); g.lineTo(x, cy + 3.6); }
    g.closePath(); g.fill(); g.stroke();
    _kpT(g, t, right ? x + w - 0.8 : x + w - 0.6, cy + 0.2, 3.6, '#fff', 'right');
  };
  vbox(sx, tw, String(Math.round(ias)), false);
  // ALT 띠(오른쪽) — 100ft 눈금 · 500ft 숫자 · 시안 승강 추세(6초) · 지금 값 상자
  const ax = sx + sw - 14, aw = 14, kAlt = 0.022, alt = _kpIsiAlt(v);
  g.fillStyle = 'rgba(20,28,40,.45)'; g.fillRect(ax, ty0, aw, sh - 7);
  g.save(); g.beginPath(); g.rect(ax - 1.5, ty0, aw + 1.5, sh - 7); g.clip();
  for (let a = Math.floor((alt - 1300) / 100) * 100; a <= alt + 1300; a += 100) {
    const y = cy - (a - alt) * kAlt;
    g.strokeStyle = '#fff'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(ax, y); g.lineTo(ax + (a % 500 ? 1.2 : 2), y); g.stroke();
    if (!(a % 500)) _kpT(g, String(a), ax + aw - 0.6, y, 2.5, '#fff', 'right', 'bold');
  }
  const tr = clamp(v.vs / 10 * kAlt, -sh / 2, sh / 2);                                 // 6초 뒤 고도(ft/min × 0.1)
  if (Math.abs(tr) > 0.3) { g.fillStyle = '#38e0ff'; g.fillRect(ax - 1.4, Math.min(cy, cy - tr), 1.2, Math.abs(tr)); }
  g.restore();
  vbox(ax + 1.4, aw - 1.4, String(Math.round(alt / 10) * 10), true);
  // ALT 띠 머리 = 헤딩(사진 — 오른쪽 위 파란 칸)
  g.fillStyle = '#0d2a6e'; g.fillRect(ax, sy, aw, 7); g.strokeStyle = '#6aa0ff'; g.lineWidth = 0.35; g.strokeRect(ax + 0.2, sy + 0.2, aw - 0.4, 6.6);
  _kpT(g, 'HDG', ax + 1, sy + 1.9, 1.6, '#cfe0ff', 'left', 'normal');
  _kpT(g, String(((Math.round(v.hdg) % 360) + 360) % 360).padStart(3, '0') + '°', ax + aw / 2 + 0.6, sy + 4.6, 2.9, '#fff');
  // 경사각 볼(아래 가운데) — 볼은 옆미끄럼만큼
  const bx = cx, by = sy + sh - 10.5, br = 7.2;
  g.fillStyle = 'rgba(18,20,24,.82)'; g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); g.strokeStyle = '#d8dde2'; g.lineWidth = 0.6; g.stroke();
  g.strokeStyle = '#8c939b'; g.lineWidth = 2.6; g.beginPath(); g.arc(bx, by - 9, 12, (90 - 28) * D2R, (90 + 28) * D2R); g.stroke();
  g.strokeStyle = '#fff'; g.lineWidth = 0.4; [-2.2, 2.2].forEach(d => { g.beginPath(); g.moveTo(bx + d, by + 0.6); g.lineTo(bx + d, by + 4.4); g.stroke(); });
  const sa = (90 - clamp(v.slip, -1, 1) * 24) * D2R, gb = g.createRadialGradient(0, 0, 0, 0, 0, 1.4);
  g.save(); g.translate(bx + Math.cos(sa) * 12, by - 9 + Math.sin(sa) * 12); gb.addColorStop(0, '#ffffff'); gb.addColorStop(1, '#9aa1a8');
  g.fillStyle = gb; g.beginPath(); g.arc(0, 0, 1.25, 0, 7); g.fill(); g.restore();
  g.strokeStyle = '#fff'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(bx - 4.5, by - 3.2); g.lineTo(bx + 4.5, by - 3.2); g.moveTo(bx, by - 3.2); g.lineTo(bx, by - 6); g.stroke();   // 기체 표지
  // 기압(왼쪽 아래) · 노브 상태(오른쪽 아래)
  const q = _kpIsiQ(), qt = kpIsi.unit === 'IN' ? (q / HPA_PER_IN).toFixed(2) + ' IN' : Math.round(q) + ' hPa';
  g.fillStyle = 'rgba(0,0,0,.82)'; g.fillRect(sx + 0.5, sy + sh - 5.6, 15.5, 5); _kpT(g, qt, sx + 1.4, sy + sh - 3, 2.7, '#fff', 'left');
  g.fillStyle = 'rgba(0,0,0,.82)'; g.fillRect(sx + sw - 12, sy + sh - 5.6, 11.4, 5); g.strokeStyle = '#38e0ff'; g.lineWidth = 0.4; g.strokeRect(sx + sw - 12, sy + sh - 5.6, 11.4, 5);
  _kpT(g, kpIsi.knob === 'BRT' ? 'BRT ' + kpIsi.brt : 'BARO', sx + sw - 6.3, sy + sh - 3, 2.6, '#38e0ff');
  if (aln) { g.fillStyle = 'rgba(0,0,0,.78)'; g.fillRect(cx - 12, cy + 4.5, 24, 5.6); _kpT(g, lampBlink(600) ? 'ALIGNING' : '', cx, cy + 7.4, 3, '#ffb000'); }
  if (kpIsi.brt < 100) { g.fillStyle = `rgba(0,0,0,${((100 - kpIsi.brt) / 100 * 0.85).toFixed(3)})`; g.fillRect(sx, sy, sw, sh); }
  g.restore();
}
// ── EGPWS 지형 경고 셈(TAWS) — 그림은 아래 _kpEgpws ──
//   map 저장소 TAWS 를 흰수리 조종석에 옮겼다(23-terrain tawsColor · 05-gps tawsCheck · 13-turn lookaheadPath).
//   화면 — 기체를 가운데(기수 위)에 두고 둘레 kp.egRng NM 을 칠한다: 지형이 내 고도보다 높거나 100ft 안이면 빨강,
//     1,000ft 안이면 노랑(TAWS_RED_FT · TAWS_YEL_FT), 그 아래 땅은 녹색 두 단 · 바다는 짙은 남색 · 자료를 아직 못 받은 곳은 회색
//   경고 — 날고 있으면(땅 위 · 30kt 아래 제자리 비행 · TERR INHB 면 쉰다) 갈 길(선회 중이면 휘어 간다) 10NM 을 25칸으로 나눠
//     여유 100ft 아래 지형을 찾는다. 있으면 TERRAIN(황) · 닿기까지 30초 안이면 PULL UP(적) — 화면 글 · 소리(처음 · PULL UP 은 8초마다)
//   (T-CUT 패널을 접어 두면 경보가 안 울리던 것 — map 처럼 그림과 떼어 1초마다 늘 돈다)
const KP_TAWS = { red: 100, yel: 1000, aheadNm: 10, n: 25, clr: 100, pullS: 30, minGs: 30, maxTurn: 180, grid: 28 };
let _kpEgTer = { t: 0, key: '', cells: [] };
const kpTaws = { lvl: '', nm: null, path: [], h: null, ht: 0, rate: 0, said: '', sayT: 0, ahead: KP_TAWS.aheadNm };
// 감도(FLM 5.15 ST3453H) — 앞을 내다보는 거리(NM) · 지형 여유(ft) · PULL UP 까지 초 · 꼬리표 — NORM 은 위 KP_TAWS ·
//   LOW-SENS(저고도 운용) · TACTICAL(전술 저고도 — 앞 3NM · 30ft · 15초는 교범에 숫자가 없어 바꾸기 쉬운 값) · OBST-ONLY 는 지형 경보 없음(장애물만 — 이 앱에는 장애물 자료가 없다)
const KP_EG_SENS = { NORM: { ahead: KP_TAWS.aheadNm, clr: KP_TAWS.clr, pullS: KP_TAWS.pullS, tag: '', name: 'NORMAL' },
                     LOW: { ahead: 5, clr: 50, pullS: 20, tag: 'LOW-SENS', name: 'LOW-SENS(저고도 운용 — 앞 5NM · 여유 50ft)' },
                     TAC: { ahead: 3, clr: 30, pullS: 15, tag: 'TACTICAL', name: 'TACTICAL(전술 — 앞 3NM · 여유 30ft · 모드 3 없음)' },
                     OBST: { ahead: 5, clr: 0, pullS: 0, tag: 'OBST ONLY', name: 'OBST-ONLY(지형 경보 없음 · 모드 3 없음)', noTer: true } };
const KP_EG_SENS_ORDER = ['NORM', 'LOW', 'TAC', 'OBST'], KP_EG_INH_MS = 2000;   // MUTE 를 이만큼(ms) 누르고 있으면 TAWS INHIBIT
// TAWS INHIBIT(MUTE 2초) — EGPWS · FLTA 경보를 멈춘다(고도 호창 · 지형 그림은 그대로 · 다시 2초면 풀림)
function kpEgInhibit(on) { kpEg.inh = !!on; kpEg.mute = ''; try { speechSynthesis.cancel(); } catch (e) { _swallow(e); } _kpTip(`EGPWS — TAWS INHIBIT ${kpEg.inh ? 'ON(경보 멈춤 · 고도 호창은 그대로)' : 'OFF'}`); }
function _kpTawsGs() { return Math.max(0, Number.isFinite(S.gs) ? S.gs : (Number(S.spd) || 0)); }
function _kpTawsTrk() { return Number.isFinite(S.trk) ? S.trk : (Number(S.hdg) || 0); }
// 지형 높이(ft) 한 점 — 받아 둔 Terrarium 조각에서(05-gps terrainFtAt) · 없으면 -2(못 받음) · 바다 -1
function _kpEgClass(t, alt) {
  if (t == null) return -2;
  if (t < 30) return -1;
  return t >= alt - KP_TAWS.red ? 3 : t >= alt - KP_TAWS.yel ? 2 : t >= alt - 2000 ? 1 : 0;
}
// 화면 칸 — 보기(360 · ARC)대로 · 진로 위 — 칸마다 등급(위 KP_EG_COL)과 높이(TOPO) · 못 받은 칸 비율(MSG)
function _kpEgCells(rng, vue = '360') {
  const lat0 = Number(S.lat), lon0 = Number(S.lon), dir = _kpEgDir(), alt = Number(S.alt) || 0;
  if (!Number.isFinite(lat0) || !Number.isFinite(lon0)) return [];
  const now = performance.now(), key = `${rng}|${vue}|${Math.round(dir / 4)}|${lat0.toFixed(3)}|${lon0.toFixed(3)}|${Math.round(alt / 100)}`;
  if (now - _kpEgTer.t < (key === _kpEgTer.key ? 1500 : 500)) return _kpEgTer.cells;
  const N = KP_TAWS.grid, G = _kpEgGeo(rng, vue), cells = [], elev = [], cosL = Math.cos(lat0 * D2R), h = dir * D2R, ch = Math.cos(h), sh = Math.sin(h);
  let miss = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const ex = ((i + 0.5) / N * 2 - 1) * G.half, ny = G.top - (j + 0.5) / N * (G.top + G.bot);   // 오른쪽 · 앞(NM)
    const eN = ny * ch - ex * sh, eE = ny * sh + ex * ch;
    let t = null; try { t = terrainFtAt(lat0 + eN / 60, lon0 + eE / (60 * cosL)); } catch (e) { t = null; }
    const c = _kpEgClass(t, alt); if (c === -2) miss++;
    cells.push(c); elev.push(t);
  }
  _kpEgTer = { t: now, key, cells, elev, miss: miss / (N * N) };
  return cells;
}
// 갈 길 — 지금 선회율로 휘어 간다(최대 180°) · 거의 멈춰 있으면 직선(map lookaheadPath)
function _kpTawsPath(dist, n) {
  const gs = Math.max(_kpTawsGs(), 20), step = dist / n, dtS = step / gs * 3600, pts = [[S.lat, S.lon]];
  let lat = S.lat, lon = S.lon, h = _kpTawsTrk(), turned = 0;
  for (let k = 0; k < n; k++) {
    const dh = kpTaws.rate * dtS, room = KP_TAWS.maxTurn - Math.abs(turned), tn = Math.abs(dh) <= room ? dh : Math.sign(dh) * Math.max(0, room);
    const p = destPoint(lat, lon, normA(h + tn / 2), step);
    lat = p[0]; lon = p[1]; h = normA(h + tn); turned += tn;
    pts.push([lat, lon]);
  }
  return pts;
}
function _kpTawsFlying() {
  let gnd = false; try { gnd = !!_simOnGnd; } catch (e) { gnd = false; }
  return !!S.running && !gnd && radarAltFt() > 20 && _kpTawsGs() >= KP_TAWS.minGs;
}
// 1초마다 — 선회율 · 갈 길 · 경고 단계(map tawsCheck)
function kpTawsTick() {
  if (!CKPIT_KUH) return;
  const now = performance.now(), hd = _kpTawsTrk();
  const dh = kpTaws.h == null ? 0 : normAS(hd - kpTaws.h), dt = (now - kpTaws.ht) / 1000;
  kpTaws.rate = dt > 0 && dt < 5 && Math.abs(dh) <= 30 ? clamp(dh / dt, -6, 6) : 0;   // 한 박자에 30° 넘게 바뀌면(자리 옮김) 직선으로
  kpTaws.h = hd; kpTaws.ht = now;
  let inh = false; try { inh = inhibTaws; } catch (e) { _swallow(e); }
  let lvl = '', at = null;
  // SENS — 위 KP_EG_SENS(NORM · LOW-SENS · TACTICAL · OBST-ONLY)
  const P = KP_EG_SENS[kpEg.sens] || KP_EG_SENS.NORM;
  kpTaws.ahead = P.ahead;
  const path = Number.isFinite(Number(S.lat)) && Number.isFinite(Number(S.lon)) ? _kpTawsPath(P.ahead, KP_TAWS.n) : [];
  kpTaws.path = path;
  if (inh || kpEg.inh) lvl = 'INHB';
  else if (!P.noTer && path.length && _kpTawsFlying()) {
    const alt = Number(S.alt) || 0, ft = path.map(p => { let t = null; try { t = terrainFtAt(p[0], p[1]); } catch (e) { t = null; } return t == null ? 0 : Math.max(0, t); });
    for (let i = 0; i < ft.length - 1; i++) {
      const eMax = Math.max(ft[i], ft[i + 1]);
      if (eMax > 0 && alt - eMax < P.clr) { at = P.ahead * i / KP_TAWS.n; break; }
    }
    if (at != null) lvl = at / Math.max(_kpTawsGs(), 1) * 3600 <= P.pullS ? 'PULL UP' : 'TERRAIN';
  }
  kpTaws.nm = at;
  // 소리 — 처음 들어설 때 · PULL UP 은 8초마다 다시 · MUTE 로 끈 그 경고는 조용히(경고가 풀리면 MUTE 도 풀린다)
  if (lvl !== 'PULL UP' && lvl !== 'TERRAIN') { kpTaws.said = ''; if (kpEg.mute === 'TERRAIN') kpEg.mute = ''; }   // PULL UP 은 GPWS 모드 1 도 쓴다 — 36k 가 푼다
  else if (lvl !== kpEg.mute && (lvl !== kpTaws.said || (lvl === 'PULL UP' && now - kpTaws.sayT > 8000))) {
    kpTaws.said = lvl; kpTaws.sayT = now;
    try { _say(lvl === 'PULL UP' ? 'Terrain, terrain, pull up' : 'Caution terrain'); } catch (e) { _swallow(e); }
  }
  kpTaws.lvl = lvl;
  // MINS 호창('Minimums, minimums') · 버그 색은 36k-kuhsys4.js(조종석 모드가 아니어도 흰수리면 돈다)
}
frameOn('kuhTaws', kpTawsTick, 1);
function kpEgpwsAlert() { return appHookPipe('kpEgAlert', kpTaws.lvl); }   // 걸이 — GPWS 모드 1 · 3 · 5(SINK RATE · PULL UP · DON'T SINK · GLIDE SLOPE — 36k)
// ── EGPWS(SANDEL ST3453H HeliTAWS — 사진: 모서리 깎은 베젤 · 위 이름판 · 왼쪽 TER OVL TFC · MINS/밝기 노브 · 오른쪽 VUE ↑ ↓ ·
//    아래 M · SENS · MUTE · USB) ──
//   화면 위 띠: 보기(TERR · TOPO) · 진로(TRK — 30kt 아래면 HDG) · 범위 / LOW-SENS 꼬리표 / 왼쪽 아래 노브 값(MINS · BRT) · MSG /
//   오른쪽 아래 RADALT(MINS 아래면 주황) · 가운데 경고(TERRAIN · PULL UP · TERR INHB)
const KP_EG_SCR = { x: 14, y: 13, w: 56, h: 56 };
const KP_EG_BTN = [['ter', 2, 21, 9, 9, 'TER'], ['ovl', 2, 33.5, 9, 9, 'OVL'], ['tfc', 2, 46, 9, 9, 'TFC'],
  ['vue', 73, 21, 9, 9, 'VUE'], ['rup', 73, 33.5, 9, 9, '↑'], ['rdn', 73, 46, 9, 9, '↓'],
  ['sens', 29, 75.5, 10, 8.5, 'SENS'], ['mute', 45, 75.5, 10, 8.5, 'MUTE']];
const KP_EG_KNOB = { x: 7.5, y: 64, r: 4.8 }, KP_EG_M = { x: 17.5, y: 79.2, r: 3.9 }, KP_EG_USB = { x: 67, y: 79.5, r: 4.2 };
const KP_EG_TOPO = [[30, '#0b2d5c'], [500, '#2f7d3b'], [1000, '#6aa84f'], [2000, '#b8a15a'], [3000, '#9c7448'], [5000, '#7a5a44'], [1e9, '#d8d8d8']];
const KP_EG_COL = { 0: '#164d20', 1: '#2a8a3c', 2: '#e8c82a', 3: '#e83a3a', '-1': '#061a33', '-2': '#2a2d31' };
// 메뉴(M) — ↑↓ 고르고 노브 누름(또는 화면의 그 줄)으로 실행 · M 은 닫기
const KP_EG_MENU = [
  ['TERR INHIBIT', () => inhibTaws ? 'ON' : 'OFF', () => toggleInhib('taws')],
  ['RANGE RINGS', () => kpEg.rings ? 'ON' : 'OFF', () => { kpEg.rings = !kpEg.rings; }],
  ['SELF TEST', () => '', () => kpEgTest()],
  ['EXIT', () => '', () => { kpEg.menu = false; }],
];
function kpEgTest() { kpEg.test = performance.now(); kpEg.menu = false; try { _say('Terrain awareness test'); } catch (e) { _swallow(e); } }
// 보기 — 360(기체 가운데) · ARC(기체 아래 · 앞이 넓게): 위 · 아래 · 옆(NM)
function _kpEgGeo(rng, vue) { return vue === 'ARC' ? { top: rng, bot: rng * 0.15 / 0.85, half: rng * 0.5 / 0.85 } : { top: rng, bot: rng, half: rng }; }
function _kpEgDir() { return _kpTawsGs() >= 30 ? _kpTawsTrk() : (Number(S.hdg) || 0); }
function _kpEgpws(g, r) {
  const c = 8, W = r.w, H = r.h, path = () => { g.beginPath(); g.moveTo(c, 0); g.lineTo(W - c, 0); g.lineTo(W, c); g.lineTo(W, H - c); g.lineTo(W - c, H); g.lineTo(c, H); g.lineTo(0, H - c); g.lineTo(0, c); g.closePath(); };
  const bz = g.createLinearGradient(0, 0, 0, H); bz.addColorStop(0, '#3b3e42'); bz.addColorStop(1, '#232528');
  g.fillStyle = bz; path(); g.fill(); g.strokeStyle = '#55595e'; g.lineWidth = 0.9; g.stroke();
  // 이름판(위 가운데)
  g.fillStyle = '#2b2e32'; _kpRR(g, 27, 2.4, 30, 8, 1.6); g.fill(); g.strokeStyle = '#62666b'; g.lineWidth = 0.4; g.stroke();
  _kpT(g, 'SANDEL', 42, 5, 3.1, '#e2e5e8'); _kpT(g, 'ST3453H HeliTAWS', 42, 8.4, 1.75, '#b9bdc1', 'center', 'normal');
  g.fillStyle = '#0c0d0e'; _kpRR(g, KP_EG_SCR.x - 1.6, KP_EG_SCR.y - 1.6, KP_EG_SCR.w + 3.2, KP_EG_SCR.h + 3.2, 2); g.fill();
  _kpEgScreen(g, KP_EG_SCR);
  KP_EG_BTN.forEach(([k, x, y, w, h, t]) => _kpKey(g, x, y, w, h, t, '', kpPressed('egpws', k)));
  _kpKnob(g, KP_EG_KNOB.x, KP_EG_KNOB.y, KP_EG_KNOB.r, '', kpPressed('egpws', 'mins'));
  _kpT(g, 'MINS', KP_EG_KNOB.x, 71.3, 2.3, '#d6d9dc');
  g.strokeStyle = '#d6d9dc'; g.lineWidth = 0.45; g.beginPath(); g.arc(KP_EG_KNOB.x, KP_EG_KNOB.y, KP_EG_KNOB.r + 1.3, -2.3, -0.9); g.stroke();   // 밝기 호(사진 — 노브 위 화살)
  const m = KP_EG_M, pm = kpPressed('egpws', 'm');
  g.fillStyle = '#111214'; g.beginPath(); g.arc(m.x, m.y, m.r + 0.7, 0, 7); g.fill();
  g.fillStyle = pm ? '#5a5e63' : '#3b3e42'; g.beginPath(); g.arc(m.x, m.y + (pm ? 0.3 : 0), m.r, 0, 7); g.fill(); g.strokeStyle = '#1a1b1d'; g.lineWidth = 0.5; g.stroke();
  _kpT(g, 'M', m.x, m.y + 0.2, 3.4, '#f2f4f6');
  // USB 포트(고무 덮개)
  const u = KP_EG_USB;
  g.fillStyle = '#121315'; g.beginPath(); g.arc(u.x, u.y, u.r, 0, 7); g.fill(); g.strokeStyle = '#3c4044'; g.lineWidth = 0.6; g.stroke();
  g.fillStyle = '#121315'; g.fillRect(u.x - 1.6, u.y + u.r - 0.6, 3.2, 2.4);
  g.strokeStyle = '#c9cdd1'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(u.x - 2, u.y); g.lineTo(u.x + 2, u.y); g.moveTo(u.x - 0.6, u.y); g.lineTo(u.x + 0.4, u.y - 1.2); g.lineTo(u.x + 1.2, u.y - 1.2);
  g.moveTo(u.x - 0.2, u.y); g.lineTo(u.x + 0.6, u.y + 1.1); g.lineTo(u.x + 1.3, u.y + 1.1); g.stroke();
  g.fillStyle = '#c9cdd1'; g.beginPath(); g.moveTo(u.x + 2.6, u.y); g.lineTo(u.x + 1.8, u.y - 0.5); g.lineTo(u.x + 1.8, u.y + 0.5); g.closePath(); g.fill();
}
function _kpEgScreen(g, Sc) {
  const { x: sx, y: sy, w: sw, h: sh } = Sc, rng = kp.egRng, now = performance.now();
  g.save(); g.beginPath(); g.rect(sx, sy, sw, sh); g.clip();
  g.fillStyle = '#04101e'; g.fillRect(sx, sy, sw, sh);
  if (now - kpEg.test < 3000) {                                                     // 자체 시험 — 색 띠 · 경고 글
    const cols = ['#e83a3a', '#e8c82a', '#2a8a3c', '#164d20', '#061a33'];
    cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(sx, sy + 8 + i * (sh - 16) / cols.length, sw, (sh - 16) / cols.length + 0.3); });
    g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(sx + 6, sy + sh / 2 - 7, sw - 12, 14);
    _kpT(g, 'SELF TEST', sx + sw / 2, sy + sh / 2 - 3, 4, '#fff'); _kpT(g, now - kpEg.test < 2000 ? 'IN PROGRESS' : 'PASS', sx + sw / 2, sy + sh / 2 + 3, 3.2, '#5fe06a');
  } else {
    const G = _kpEgGeo(rng, kpEg.vue), kx = sw / (2 * G.half), ky = sh / (G.top + G.bot), ox = sx + sw / 2, oy = sy + G.top * ky;
    const N = KP_TAWS.grid, cells = _kpEgCells(rng, kpEg.vue), el = _kpEgTer.elev || [], cw = sw / N, chh = sh / N;
    cells.forEach((v, n) => {
      let col = KP_EG_COL[v];
      if (kpEg.mode === 'TOPO' && v !== 3 && v !== -2) { const t = el[n]; col = KP_EG_TOPO.find(e => (t == null ? 0 : t) < e[0])[1]; }
      g.fillStyle = col; g.fillRect(sx + (n % N) * cw, sy + Math.floor(n / N) * chh, cw + 0.3, chh + 0.3);
    });
    const lat0 = Number(S.lat), lon0 = Number(S.lon), cosL = Math.cos(lat0 * D2R), h = _kpEgDir() * D2R;
    const xy = p => { const dN = (p[0] - lat0) * 60, dE = (p[1] - lon0) * 60 * cosL; return [ox + (dE * Math.cos(h) - dN * Math.sin(h)) * kx, oy - (dN * Math.cos(h) + dE * Math.sin(h)) * ky]; };
    // 거리 고리(반 · 끝 — 점선)
    if (kpEg.rings) {
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 0.5; g.setLineDash([1.5, 1.5]);
      [0.5, 1].forEach(f => { if (kpEg.vue !== 'ARC' && f === 1) return; g.beginPath(); g.ellipse(ox, oy, rng * f * kx, rng * f * ky, 0, 0, 7); g.stroke(); });
      g.setLineDash([]);
      _kpT(g, String(rng / 2), ox + rng / 2 * kx * 0.72 + 1, oy - rng / 2 * ky * 0.72 - 1, 3.2, '#fff', 'left', 'normal');
    }
    // OVL — 비행계획 항로(자홍) · 송전선 · 케이블(주황 — ⚡ 송전선을 켰을 때)
    if (kpEg.ovl) {
      try {
        const wps = S.wps || [], a = Math.max(0, (S.awp | 0) - 1);
        if (wps.length > 1 && S.awp >= 0) {
          g.strokeStyle = '#ff40ff'; g.lineWidth = 0.9; g.beginPath();
          fplPathPts(wps, a).forEach((q, i) => { const [x, y] = xy(q); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();   // 아크 다리는 원호로
          wps.slice(a).forEach(w => { const [x, y] = xy([w.lat, w.lon]); g.fillStyle = '#ff40ff'; g.fillRect(x - 0.9, y - 0.9, 1.8, 1.8); });
        }
        if (typeof wire !== 'undefined' && wire.on) {
          g.strokeStyle = '#ff9a2a'; g.lineWidth = 0.6;
          wire.lines.forEach(l => { g.beginPath(); l.pts.forEach((p, i) => { const [x, y] = xy(p); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); });
        }
      } catch (e) { _swallow(e); }
    }
    // 갈 길(시안 점선) · 닿는 곳(×)
    if (kpTaws.path.length > 1) {
      g.strokeStyle = 'rgba(56,224,255,.85)'; g.lineWidth = 0.6; g.setLineDash([2, 1.5]); g.beginPath();
      kpTaws.path.forEach((p, i) => { const [x, y] = xy(p); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); g.setLineDash([]);
      if (kpTaws.nm != null) {
        const k = Math.min(kpTaws.path.length - 1, Math.round(kpTaws.nm / kpTaws.ahead * KP_TAWS.n)), [x, y] = xy(kpTaws.path[k]);
        g.strokeStyle = kpTaws.lvl === 'PULL UP' ? '#ff2a20' : '#ffb000'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 2, y - 2); g.lineTo(x + 2, y + 2); g.moveTo(x + 2, y - 2); g.lineTo(x - 2, y + 2); g.stroke();
      }
    }
    // TFC — 교통(TCAS 와 같은 대상 · ◇ 다른 · ◆ 근접 · ● TA · ■ RA · 상대 고도 백 ft)
    if (kpEg.tfc) {
      try {
        tcasTargets().filter(t => tcasShow(t)).forEach(t => {
          const [x, y] = xy([t.lat, t.lon]); if (x < sx || x > sx + sw || y < sy || y > sy + sh) return;
          const col = t.st === 'RA' ? '#ff2a20' : t.st === 'TA' ? '#ffb000' : '#e8f4ff';
          g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 0.5; g.beginPath();
          if (t.st === 'RA') g.rect(x - 1.5, y - 1.5, 3, 3); else if (t.st === 'TA') g.arc(x, y, 1.6, 0, 7);
          else { g.moveTo(x, y - 1.8); g.lineTo(x + 1.8, y); g.lineTo(x, y + 1.8); g.lineTo(x - 1.8, y); g.closePath(); }
          if (t.st === 'OT') g.stroke(); else g.fill();
          _kpT(g, tcasAltTag(t), x, y + ((t.alt || 0) >= S.alt ? -3.4 : 3.4), 2.4, col, 'center', 'normal');
        });
      } catch (e) { _swallow(e); }
    }
    // 기체(흰 화살)
    g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(ox, oy - 4); g.lineTo(ox - 2.6, oy + 2.4); g.lineTo(ox, oy + 1.2); g.lineTo(ox + 2.6, oy + 2.4); g.closePath(); g.fill(); g.stroke();
  }
  // 위 띠 — 보기 · 진로 · 범위 / LOW-SENS
  let dir = _kpEgDir(); try { dir = toMag(dir); } catch (e) { _swallow(e); }
  g.fillStyle = 'rgba(0,0,0,.78)'; g.fillRect(sx, sy, sw, 6.4);
  _kpT(g, kpEg.mode, sx + 1.6, sy + 3.3, 3.2, '#5fe06a', 'left');
  _kpT(g, String(((Math.round(dir) % 360) + 360) % 360).padStart(3, '0') + '° ' + (_kpTawsGs() >= 30 ? 'TRK' : 'HDG'), sx + sw / 2, sy + 3.3, 3.2, '#fff');
  _kpT(g, rng + ' nm', sx + sw - 1.6, sy + 3.3, 3.2, '#fff', 'right');
  { const tag = (KP_EG_SENS[kpEg.sens] || KP_EG_SENS.NORM).tag;
    if (tag) { g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(sx + 1, sy + 7.4, 17.5, 4.6); g.strokeStyle = '#5fe06a'; g.lineWidth = 0.4; g.strokeRect(sx + 1, sy + 7.4, 17.5, 4.6); _kpT(g, tag, sx + 9.75, sy + 9.8, 2.6, '#5fe06a'); }
    if (kpEg.inh) { g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(sx + sw - 22, sy + 7.4, 21, 4.6); g.strokeStyle = '#ffb000'; g.lineWidth = 0.4; g.strokeRect(sx + sw - 22, sy + 7.4, 21, 4.6); _kpT(g, 'TAWS INHIBIT', sx + sw - 11.5, sy + 9.8, 2.4, '#ffb000'); } }
  // 경고(가운데 아래)
  const a = kpEgpwsAlert(), ra = radarAltFt(), below = _kpTawsFlying() && ra < kpEg.mins;
  if (a) {
    const col = a === 'PULL UP' ? '#ff2a20' : '#ffb000';
    if (a === 'INHB' || lampBlink(700)) { g.fillStyle = 'rgba(0,0,0,.78)'; g.fillRect(sx + 6, sy + sh * 0.64, sw - 12, 8); _kpT(g, a === 'INHB' ? 'TERR INHB' : a, sx + sw / 2, sy + sh * 0.64 + 4.2, 4.6, col); }
  }
  // 왼쪽 아래 — 노브 값 · MSG / 오른쪽 아래 — RADALT
  g.fillStyle = 'rgba(0,0,0,.85)'; g.fillRect(sx + 0.6, sy + sh - 6, 15, 5.4);
  _kpT(g, kpEg.knob === 'BRT' ? kpEg.brt + ' BRT' : kpEg.mins + (kpEg.minsType === 'BARO' ? ' BARO' : ' MINS'), sx + 1.4, sy + sh - 3.2, 2.7,
    kpEg.knob === 'BRT' ? '#fff' : kpEg.minsSt === 'hit' ? '#ffb000' : kpEg.minsSt === 'near' ? '#fff' : '#38e0ff', 'left');   // MINS 버그 — 청록 · 100ft 안 흰색 · 도달 황색(FLM 7.15)
  if (kpEgMsg()) { g.fillStyle = '#ffd400'; g.fillRect(sx + 16, sy + sh - 6, 8.4, 5.4); _kpT(g, 'MSG', sx + 20.2, sy + sh - 3.2, 2.7, '#000'); }
  g.fillStyle = 'rgba(0,0,0,.9)'; g.fillRect(sx + sw - 16.4, sy + sh - 10.6, 15.8, 10); g.strokeStyle = '#fff'; g.lineWidth = 0.45; g.strokeRect(sx + sw - 16.4, sy + sh - 10.6, 15.8, 10);
  _kpT(g, 'RADALT', sx + sw - 8.5, sy + sh - 8.4, 2.3, '#fff');
  _kpT(g, String(Math.round(Math.min(ra, 2500) / (ra < 200 ? 5 : 10)) * (ra < 200 ? 5 : 10)), sx + sw - 8.5, sy + sh - 3.6, 4.4, below ? '#ffb000' : '#fff');
  // 메뉴
  if (kpEg.menu) {
    const M = _kpEgMenuBox(Sc);
    g.fillStyle = 'rgba(4,10,20,.92)'; g.fillRect(M.x, M.y, M.w, M.h); g.strokeStyle = '#5fe06a'; g.lineWidth = 0.5; g.strokeRect(M.x, M.y, M.w, M.h);
    _kpT(g, 'MENU', M.x + M.w / 2, M.y + 3.6, 3, '#5fe06a');
    KP_EG_MENU.forEach(([t, st], i) => {
      const y = M.y + 7.4 + i * M.row, on = i === kpEg.mi;
      if (on) { g.fillStyle = '#5fe06a'; g.fillRect(M.x + 1, y, M.w - 2, M.row - 0.6); }
      _kpT(g, t, M.x + 2.4, y + M.row / 2, 2.8, on ? '#000' : '#fff', 'left'); const s = st(); if (s) _kpT(g, s, M.x + M.w - 2.4, y + M.row / 2, 2.8, on ? '#000' : '#38e0ff', 'right');
    });
    _kpT(g, '↑↓ SEL · PUSH ENT · M EXIT', M.x + M.w / 2, M.y + M.h - 2.4, 1.9, '#9aa0a6', 'center', 'normal');
  }
  if (kpEg.brt < 100) { g.fillStyle = `rgba(0,0,0,${((100 - kpEg.brt) / 100 * 0.85).toFixed(3)})`; g.fillRect(sx, sy, sw, sh); }
  g.restore();
}
function _kpEgMenuBox(Sc) { const row = 6.6; return { x: Sc.x + 5, y: Sc.y + 9, w: Sc.w - 10, h: 11 + KP_EG_MENU.length * row, row }; }
function kpEgMsg() { return kpEgpwsAlert() === 'INHB' || kpEg.inh || !!kpEg.mute || (_kpEgTer.miss || 0) > 0.5; }
// ── FCP(AFCS 조작 패널 — 07b FCP SIMPLE 과 같은 노브 · 버튼 · 같은 함수) ──
const KP_FCP_COL = [18, 48, 78, 108, 138, 168], KP_FCP_DIV = 189, KP_FCP_R = [210, 238];
const KP_FCP = [
  ...['ias', 'hdg', 'vs', 'alta', 'alt', 'crht'].map((k, i) => ({ k, x: KP_FCP_COL[i], y: 25 })),
  ...['b1', 'navd', 'b2', 'tdown', 'tdh', 'hht'].map((k, i) => ({ k, x: KP_FCP_COL[i], y: 55 })),
  { k: 'baro', x: KP_FCP_R[0], y: 25 }, { k: 'uplim', x: KP_FCP_R[1], y: 25 }, { k: 'crs', x: KP_FCP_R[0], y: 55 }, { k: 'dh', x: KP_FCP_R[1], y: 55 },
];
function kpFcpOn(k) {
  const g = f => { try { return !!f(); } catch (e) { return false; } };
  switch (k) {
    case 'ias': return g(() => iasModeOn());
    case 'hdg': return g(() => hdgSelOn);
    case 'vs': return g(() => vsModeOn);
    case 'alta': return g(() => altArmed);
    case 'alt': return g(() => altHoldOn);
    case 'crht': return g(() => crhtOn);
    case 'navd': return g(() => navApOn);
    case 'tdh': return g(() => tdOn);
    case 'uplim': return g(() => altLim.up.v > 0);
    case 'dh': return g(() => altLim.dh.v > 0);
    default: return false;
  }
}
function _kpFcp(g, r) {
  g.fillStyle = '#0b0c0d'; _kpRR(g, 0, 0, r.w, r.h, 4); g.fill();
  g.strokeStyle = '#5c6064'; g.lineWidth = 1.4; _kpRR(g, 0.7, 0.7, r.w - 1.4, r.h - 1.4, 4); g.stroke();
  [[5, 5], [r.w - 5, 5], [5, r.h - 5], [r.w - 5, r.h - 5]].forEach(([x, y]) => _kpScrew(g, x, y, 2.6));
  g.strokeStyle = '#8a8e92'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(KP_FCP_DIV, 8); g.lineTo(KP_FCP_DIV, r.h - 8); g.stroke();
  const night = _kpNight(), lab = night ? '#38e038' : '#e8ebee';
  for (const it of KP_FCP) {
    const kn = FCPS_KNOBS[it.k], bt = FCPS_BTNS[it.k], on = kpFcpOn(it.k);
    if (kn) {
      _kpT(g, kn.lbl, it.x, it.y - 13.5, 4.6, lab);
      const rr = it.k === 'hht' ? 4.5 : 7.5;
      g.fillStyle = '#26292c'; g.beginPath(); g.arc(it.x, it.y, rr + 2, 0, 7); g.fill();
      g.strokeStyle = on ? '#38ff5a' : '#6b6f73'; g.lineWidth = on ? 1.6 : 1; g.stroke();
      const gr = g.createRadialGradient(it.x - rr * 0.3, it.y - rr * 0.3, 1, it.x, it.y, rr);
      gr.addColorStop(0, '#9fa3a7'); gr.addColorStop(1, '#55595d');
      g.fillStyle = gr; g.beginPath(); g.arc(it.x, it.y, rr, 0, 7); g.fill();
    } else if (bt) {
      if (bt.lbl) _kpT(g, bt.lbl, it.x, it.y - 13.5, bt.lbl.length > 6 ? 3.8 : 4.6, lab);
      if (bt.framed) { g.strokeStyle = '#8a8e92'; g.lineWidth = 0.8; g.strokeRect(it.x - 11, it.y - 9.5, 22, 19); }
      g.fillStyle = '#1b1d20'; g.fillRect(it.x - 8, it.y - 6, 16, 12);
      g.strokeStyle = on ? '#38ff5a' : '#4c5054'; g.lineWidth = on ? 1.4 : 0.9; g.strokeRect(it.x - 8, it.y - 6, 16, 12);
      if (on) { g.fillStyle = '#38ff5a'; g.fillRect(it.x - 5, it.y + 2.5, 10, 1.6); }   // 걸리면 녹색 띠
    }
  }
}
function kpFcpKnob(k, part) {
  const d = FCPS_KNOBS[k]; if (!d) return;
  if (part === 'push') { if (d.push) { const f = window[d.push[0]]; if (typeof f === 'function') f(d.push[1]); } }
  else if (d.rot) { const s = part === 'dn' ? -d.rot[1] : d.rot[1]; if (d.rot[0] === 'baro') fcpsBaro(s); else applyDelta(d.rot[0], s); }
  try { fcpsSync(); } catch (e) { _swallow(e); }
}
function kpFcpBtn(k) { const b = FCPS_BTNS[k]; if (!b || !b.act) return; const f = window[b.act]; if (typeof f === 'function') f(); try { fcpsSync(); } catch (e) { _swallow(e); } }
// ── 시계(사진 — 계기판 좌 · 우 아래 · 태엽식 아날로그) ──
//   네모 케이스 · 돌리는 베젤(분 05~55 · 12시 야광 삼각) · 12시간 판 · 야광 시침 · 분침(지금 시각) ·
//   크로노 — 보조 분침(화살 끝 · 한 바퀴 60분 경과) · 보조 초침(가는 바늘 · 한 바퀴 60초) — 원위치면 둘 다 12시.
//   손잡이 셋은 판에 수직으로 박힌 둥근 손잡이 — 사진 7시 꼴로 통일(사용자 확인) · 왼쪽 위 귀퉁이는 나사
//     오른쪽 위(fn · 다기능): 누름 = 시작 · 다시 누름 = 멈춤(이어 센다) · 시계 방향 딸깍(오른쪽 · 휠 위) = 원위치
//     오른쪽 아래(bez): 베젤 돌리기 ‹ › 1분씩 · 왼쪽 아래(set): 시침 1시간씩(현지 ↔ UTC) · 가운데 누름 = 처음대로
const KP_CLK = { c: 33, bez: 30.4, dial: 24.2, kr: 4.9, knobs: { fn: { x: 58.6, y: 7.4 }, bez: { x: 58.6, y: 58.6 }, set: { x: 7.4, y: 58.6 } } };
function _kpClkKnob(g, x, y, r, on) {                 // 정면에서 본 둥근 손잡이(톱니 테 · 검은 면)
  g.fillStyle = '#050506'; g.beginPath(); g.arc(x, y, r + 0.7, 0, 7); g.fill();
  g.fillStyle = on ? '#3a3c40' : '#2a2c2f'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.strokeStyle = '#0a0a0b'; g.lineWidth = 0.4;
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); }
  const fg = g.createRadialGradient(x - r * 0.25, y - r * 0.3, 0, x, y, r * 0.72); fg.addColorStop(0, on ? '#4a4d52' : '#3a3d41'); fg.addColorStop(1, '#141517');
  g.fillStyle = fg; g.beginPath(); g.arc(x, y + (on ? 0.25 : 0), r * 0.7, 0, 7); g.fill();
}
function _kpClkHand(g, c, a, len, w, col, tail = 0) {   // 야광 칼 꼴(시침 · 분침) — 검은 테두리
  g.save(); g.translate(c, c); g.rotate(a * D2R);
  g.beginPath(); g.moveTo(-w * 0.32, tail); g.lineTo(-w / 2, -len * 0.28); g.lineTo(-w * 0.46, -len * 0.86); g.lineTo(0, -len); g.lineTo(w * 0.46, -len * 0.86); g.lineTo(w / 2, -len * 0.28); g.lineTo(w * 0.32, tail); g.closePath();
  g.fillStyle = col; g.fill(); g.strokeStyle = '#1a1b1d'; g.lineWidth = 0.45; g.stroke(); g.restore();
}
function _kpClock(g, r, k) {
  const C = KP_CLK, c = C.c, st = kpClk[k] || kpClk.clkR, night = _kpNight();
  const lum = night ? '#9af59a' : '#ecead8', ink = night ? '#7ee07c' : '#f0f0ea';
  // 네모 케이스 · 왼쪽 위 나사(+)
  const cg = g.createLinearGradient(0, 0, 0, r.h); cg.addColorStop(0, '#1f2023'); cg.addColorStop(1, '#101113');
  g.fillStyle = cg; _kpRR(g, 0.5, 0.5, r.w - 1, r.h - 1, 6); g.fill(); g.strokeStyle = '#3a3c40'; g.lineWidth = 0.7; g.stroke();
  { const x = 7.2, y = 7.2; g.fillStyle = '#2c2e31'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); g.strokeStyle = '#0b0c0d'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x - 1.6, y); g.lineTo(x + 1.6, y); g.moveTo(x, y - 1.6); g.lineTo(x, y + 1.6); g.stroke(); }
  // 돌리는 베젤 — 분 눈금 · 05~55 · 12시 야광 삼각(st.bez 분만큼 돌아 있다)
  g.fillStyle = '#060607'; g.beginPath(); g.arc(c, c, C.bez + 0.9, 0, 7); g.fill();
  g.fillStyle = '#1b1c1f'; g.beginPath(); g.arc(c, c, C.bez, 0, 7); g.fill();
  g.save(); g.translate(c, c); g.rotate(st.bez * 6 * D2R);
  for (let i = 0; i < 60; i++) {
    g.save(); g.rotate(i * 6 * D2R);
    if (i === 0) { g.fillStyle = lum; g.beginPath(); g.moveTo(-2.3, -C.bez + 0.9); g.lineTo(2.3, -C.bez + 0.9); g.lineTo(0, -C.dial - 1.1); g.closePath(); g.fill(); }
    else if (i % 5 === 0) _kpT(g, String(i).padStart(2, '0'), 0, -(C.bez + C.dial) / 2, 3.5, ink);
    else { g.fillStyle = ink; g.fillRect(-0.18, -C.bez + 0.8, 0.36, 1.3); }
    g.restore();
  }
  g.restore();
  // 판 — 분 눈금 · 1~12
  g.fillStyle = '#0a0a0b'; g.beginPath(); g.arc(c, c, C.dial, 0, 7); g.fill();
  g.strokeStyle = '#2e3033'; g.lineWidth = 0.5; g.stroke();
  for (let i = 0; i < 60; i++) {
    const big = i % 5 === 0, [x0, y0] = _pt(c, c, C.dial - (big ? 3.2 : 1.6), i * 6), [x1, y1] = _pt(c, c, C.dial - 0.5, i * 6);
    g.strokeStyle = ink; g.lineWidth = big ? 0.9 : 0.35; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  }
  for (let h = 1; h <= 12; h++) { const [x, y] = _pt(c, c, 17.4, h * 30); _kpT(g, String(h), x, y + 0.15, h > 9 ? 4.6 : 5.2, ink); }
  // 바늘 — 시침 · 분침(지금 시각 + 시각 맞춤) · 크로노 보조 분침(화살) · 보조 초침
  const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60, hh = ((d.getHours() + st.hr) % 12) + m / 60;
  const el = chronoSec(st.ch), es = el % 60, em = (el / 60) % 60;
  _kpClkHand(g, c, hh * 30, 12.6, 2.9, lum, 2.4);
  _kpClkHand(g, c, m * 6, 20.6, 2.3, lum, 2.8);
  g.save(); g.translate(c, c); g.rotate(em * 6 * D2R); g.fillStyle = g.strokeStyle = ink;
  g.lineWidth = 0.75; g.beginPath(); g.moveTo(0, 3.4); g.lineTo(0, -15.6); g.stroke();
  g.beginPath(); g.moveTo(0, -19.4); g.lineTo(-1.5, -15.2); g.lineTo(1.5, -15.2); g.closePath(); g.fill(); g.restore();
  g.save(); g.translate(c, c); g.rotate(es * 6 * D2R); g.strokeStyle = ink; g.fillStyle = ink;
  g.lineWidth = 0.42; g.beginPath(); g.moveTo(0, 5.6); g.lineTo(0, -C.dial + 0.9); g.stroke();
  g.beginPath(); g.arc(0, 4.6, 0.85, 0, 7); g.fill(); g.restore();
  g.fillStyle = '#18191b'; g.beginPath(); g.arc(c, c, 1.7, 0, 7); g.fill(); g.strokeStyle = ink; g.lineWidth = 0.4; g.stroke();
  // 손잡이 셋(판에 수직 · 둥근 꼴)
  for (const [n, o] of Object.entries(C.knobs)) _kpClkKnob(g, o.x, o.y, C.kr, kpPressed(k, n));
}
function kpClkHit(x, y) {
  for (const [n, o] of Object.entries(KP_CLK.knobs)) { const kn = { x: o.x, y: o.y, r: KP_CLK.kr + 0.6 }; if (_kpInCirc(x, y, kn)) return { knob: n, part: _kpKnobPart(x, kn) }; }
  return null;
}
function kpClkKnob(k, n, part) {
  const st = kpClk[k]; if (!st) return;
  kp.press = { it: k, k: n, t: performance.now() };
  if (n === 'fn') { if (part === 'up') chronoReset(st.ch); else chronoToggle(st.ch); }      // 누름 = 시작 · 멈춤 · 시계 방향 딸깍 = 원위치
  else if (n === 'bez') { if (part === 'push') return; st.bez = (st.bez + (part === 'up' ? 1 : 59)) % 60; _kpStbySave(); }
  else if (n === 'set') { st.hr = part === 'push' ? 0 : (st.hr + (part === 'up' ? 1 : 23)) % 24; _kpStbySave(); }
}
// ── PIP(감지데이터 시현장치) — 판 · 키 · 화면 · 메뉴는 36d-kuhpip.js(_kpPip · kpPipHit · kpPipKey · kpPipSig) ──
// ── 점화(IGNITION) 스위치 — 상부 패널 토글과 같은 꼴(둥근 베젤 · 위아래로 젖히는 레버 · 위 ON / 아래 OFF) · 진한 회색 ──
const KP_IGN_C = { x: 22, y: 31, r: 8.5 };            // 베젤 가운데(칸 좌표) — 위쪽을 누르면 ON · 아래쪽은 OFF
function _kpIgn(g, r) {
  const { x: cx, y: cy, r: br } = KP_IGN_C;
  g.fillStyle = '#2a2d30'; _kpRR(g, 1, 1, r.w - 2, r.h - 2, 3); g.fill(); g.strokeStyle = '#46494d'; g.lineWidth = 1; g.stroke();
  _kpT(g, 'IGNITION', cx, 6, 4.8, '#e8ebee');
  _kpT(g, 'ON', cx, 14, 4.8, '#e8ebee'); _kpT(g, 'OFF', cx, r.h - 7, 4.8, '#e8ebee');
  const bz = g.createRadialGradient(cx, cy, 0, cx, cy, br);
  bz.addColorStop(0.3, '#6a6d70'); bz.addColorStop(0.7, '#2a2c2e');
  g.fillStyle = '#0e0f10'; g.beginPath(); g.arc(cx, cy, br + 1.2, 0, 7); g.fill();
  g.fillStyle = bz; g.beginPath(); g.arc(cx, cy, br, 0, 7); g.fill();
  const lw = 6.4, ll = 13.5, y0 = kp.ign ? cy + 1.4 - ll : cy - 1.4;   // 레버 — 위(ON)로 · 아래(OFF)로 젖힌다
  const lg = g.createLinearGradient(cx - lw / 2, 0, cx + lw / 2, 0);
  lg.addColorStop(0, '#2b2e31'); lg.addColorStop(0.45, '#6c7075'); lg.addColorStop(1, '#303336');
  g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 1.5 * (g.getTransform().a || 1); g.shadowOffsetY = kp.ign ? 0.8 : 1.2;
  g.fillStyle = lg; _kpRR(g, cx - lw / 2, y0, lw, ll, lw / 2); g.fill(); g.restore();
  g.strokeStyle = '#17191b'; g.lineWidth = 0.5; _kpRR(g, cx - lw / 2, y0, lw, ll, lw / 2); g.stroke();
}
function kpIgnSet(on) {                            // 위로 젖히면 ON · 아래로 젖히면 OFF(같은 쪽이면 그대로)
  on = !!on; if (kp.ign === on) return;
  kp.ign = on;
  try { uiToast(`IGNITION ${on ? 'ON — 연속 점화(엔진 재점화 대비)' : 'OFF'}`, on ? 'ok' : '', 1800); } catch (e) { _swallow(e); }
  try { fdrNote('IGNITION ' + (on ? 'ON' : 'OFF')); } catch (e) { _swallow(e); }
}
// ── EGPWS · ISI 키 — 누르면 그 기능 · 알림 줄에 이름(사진의 한글 이름) ──
const KP_EG_NAME = { ter: 'TER 지형보기', ovl: 'OVL 중첩(항로 · 송전선)', tfc: 'TFC 교통정보', vue: 'VUE 보기전환', sens: 'SENS 감도', mute: 'MUTE 음소거', m: 'M 메뉴', mins: 'MINS/밝기 노브', usb: 'USB 포트' };
const KP_ISI_NAME = { hpin: 'HP/IN 고도단위/모드', aln: 'ALN 자세정렬/리셋', set: 'SET 조절 노브' };
function _kpTip(t) { try { uiToast(t, '', 1400); } catch (e) { _swallow(e); } }
function kpEgKey(k, part, ev) {
  kp.press = { it: 'egpws', k, t: performance.now() };
  const N = KP_EG_NAME[k] || '', oo = v => v ? 'ON' : 'OFF';
  switch (k) {
    case 'ter': kpEg.mode = kpEg.mode === 'TERR' ? 'TOPO' : 'TERR'; _kpTip(`${N} — ${kpEg.mode === 'TOPO' ? 'TOPO(높이 색)' : 'TERR(내 고도 기준 색)'}`); break;
    case 'ovl': kpEg.ovl = !kpEg.ovl; _kpTip(`${N} — ${oo(kpEg.ovl)}`); break;
    case 'tfc': kpEg.tfc = !kpEg.tfc; _kpTip(`${N} — ${oo(kpEg.tfc)}`); break;
    case 'vue': kpEg.vue = kpEg.vue === 'ARC' ? '360' : 'ARC'; _kpEgTer.t = 0; _kpTip(`${N} — ${kpEg.vue === 'ARC' ? 'ARC(앞쪽 넓게)' : '360°(기체 가운데)'}`); break;
    case 'rup': case 'rdn':
      if (kpEg.menu) kpEg.mi = (kpEg.mi + (k === 'rup' ? -1 : 1) + KP_EG_MENU.length) % KP_EG_MENU.length;
      else kpEgRngStep(k === 'rup' ? 1 : -1);
      break;
    case 'sens': { const i = KP_EG_SENS_ORDER.indexOf(kpEg.sens); kpEg.sens = KP_EG_SENS_ORDER[(i + 1) % KP_EG_SENS_ORDER.length]; _kpTip(`${N} — ${KP_EG_SENS[kpEg.sens].name}`); break; }
    case 'mute':
      if (ev && ev.type === 'pointerdown') {                       // 2초 넘게 누르고 있다 떼면 TAWS INHIBIT 켬 · 끔(FLM 5.15)
        const t0 = performance.now(), up = () => { const d = performance.now() - t0; if (d >= KP_EG_INH_MS && d < 15000) kpEgInhibit(!kpEg.inh); };
        document.addEventListener('pointerup', up, { once: true, capture: true });
      }
      { const a = kpEgpwsAlert(); if (a && a !== 'INHB') { kpEg.mute = a; try { speechSynthesis.cancel(); } catch (e) { _swallow(e); } _kpTip(`${N} — ${a} 소리 끔`); }
      else _kpTip(`${N} — 울리는 경보 없음(2초 누르고 있으면 TAWS INHIBIT)`); }
      break;
    case 'm': kpEg.menu = !kpEg.menu; kpEg.mi = 0; break;
    case 'mins':
      if (part === 'push') {
        if (kpEg.menu) { KP_EG_MENU[kpEg.mi][2](); break; }
        kpEg.knob = kpEg.knob === 'MINS' ? 'BRT' : 'MINS'; _kpTip(`${N} — ${kpEg.knob === 'BRT' ? '밝기(BRT)' : 'MINS(전파고도 최저)'} 조절`); break;
      }
      { const s = part === 'up' ? 1 : -1;
        if (kpEg.knob === 'BRT') kpEg.brt = clamp(kpEg.brt + s * 10, 10, 100);
        else { kpEg.mins = clamp(kpEg.mins + s * ((s > 0 ? kpEg.mins : kpEg.mins - 1) < 500 ? 10 : 50), 0, 2500); kpEg.minsArm = false; } }
      break;
    case 'usb': _kpTip(`${N} — 지형 · 장애물 자료 갱신용(시뮬레이터에서는 쓰지 않음)`); break;
    default: break;
  }
  _kpStbySave();
}
function kpIsiKey(k, part) {
  kp.press = { it: 'isi', k, t: performance.now() };
  const N = KP_ISI_NAME[k] || '';
  if (k === 'hpin') { kpIsi.unit = kpIsi.unit === 'IN' ? 'HPA' : 'IN'; _kpTip(`${N} — 기압 ${kpIsi.unit === 'IN' ? 'inHg' : 'hPa'}`); }
  else if (k === 'aln') { kpIsi.alnT = performance.now(); _kpTip(`${N} — 자세 정렬(3초)`); }
  else if (k === 'set' && part === 'push') { kpIsi.knob = kpIsi.knob === 'BARO' ? 'BRT' : 'BARO'; _kpTip(`${N} — ${kpIsi.knob === 'BRT' ? '밝기(BRT)' : '기압(BARO)'} 조절`); }
  else if (k === 'set') {
    const s = part === 'up' ? 1 : -1, q = _kpIsiQ();
    if (kpIsi.knob === 'BRT') kpIsi.brt = clamp(kpIsi.brt + s * 10, 10, 100);
    else kpIsi.q = clamp(kpIsi.unit === 'IN' ? (Math.round(q / HPA_PER_IN * 100) + s) / 100 * HPA_PER_IN : Math.round(q) + s, 940, 1060);
  }
  _kpStbySave();
}
const _kpInBox = (x, y, bx, by, w, h) => x >= bx - 0.8 && x <= bx + w + 0.8 && y >= by - 0.8 && y <= by + h + 0.8;
const _kpInCirc = (x, y, o) => Math.hypot(x - o.x, y - o.y) <= o.r + 1;
const _kpKnobPart = (x, o) => { const dx = x - o.x; return dx < -o.r * 0.3 ? 'dn' : dx > o.r * 0.3 ? 'up' : 'push'; };
function kpEgHit(x, y) {
  for (const [k, bx, by, w, h] of KP_EG_BTN) if (_kpInBox(x, y, bx, by, w, h)) return { k };
  if (_kpInCirc(x, y, KP_EG_KNOB)) return { k: 'mins', part: _kpKnobPart(x, KP_EG_KNOB) };
  if (_kpInCirc(x, y, KP_EG_M)) return { k: 'm' };
  if (_kpInCirc(x, y, KP_EG_USB)) return { k: 'usb' };
  return null;
}
function kpIsiHit(x, y) {
  for (const [k, bx, by, w, h] of KP_ISI_BTN) if (_kpInBox(x, y, bx, by, w, h)) return { k };
  if (_kpInCirc(x, y, KP_ISI_KNOB)) return { k: 'set', part: _kpKnobPart(x, KP_ISI_KNOB) };
  return null;
}
// ── 누름 · 휠 ──
function _kpXY(ev) {
  const c = ev.target; if (!c || c.tagName !== 'CANVAS' || !c.classList.contains('kp-cv')) return null;
  const k = c.dataset.kp, r = KP_ITEMS[k], b = c.getBoundingClientRect(); if (!r || !(b.width > 0)) return null;
  return { k, r, x: (ev.clientX - b.left) * r.w / b.width, y: (ev.clientY - b.top) * r.h / b.height, pop: c.id === 'kp-pop-cv' };
}
function kpHit(ev) {
  const p = _kpXY(ev); if (!p) return null;
  const { k, x, y, pop } = p;
  if (k.startsWith('mwp')) {
    for (const [t, [l0]] of Object.entries(KP_MWP_LAMP)) { const lx = kpMwpX(k, l0, 22); if (x >= lx - 3 && x <= lx + 25 && y >= 2 && y <= 28) return t === 'REV' ? { a: 'rev', side: k === 'mwpL' ? 'L' : 'R' } : { a: 'ack' }; }
    return { a: 'none' };
  }
  if (k.startsWith('fcp')) {
    for (const it of KP_FCP) {
      if (Math.abs(x - it.x) > 13 || Math.abs(y - it.y) > 11) continue;
      if (FCPS_BTNS[it.k]) return { a: 'btn', k: it.k };
      const dx = x - it.x;
      return { a: 'knob', k: it.k, part: dx < -3.5 ? 'dn' : dx > 3.5 ? 'up' : 'push' };
    }
    return { a: 'pfd' };
  }
  if (k === 'ign') return { a: 'ign', on: y < KP_IGN_C.y };
  if (k === 'pip') { const key = kpPipHit(x, y); if (key) return { a: 'pipk', k: key }; }
  if (k === 'egpws') {
    const b = kpEgHit(x, y); if (b) return { a: 'egk', ...b };
    if (pop && kpEg.menu) {                                          // 메뉴 — 그 줄을 누르면 실행 · 다른 곳은 그대로
      const M = _kpEgMenuBox(KP_EG_SCR), i = Math.floor((y - M.y - 7.4) / M.row);
      return x >= M.x && x <= M.x + M.w && i >= 0 && i < KP_EG_MENU.length ? { a: 'egmenu', i } : { a: 'none' };
    }
    if (pop) return { a: 'egrng' };
  }
  if (k === 'isi') { const b = kpIsiHit(x, y); if (b) return { a: 'isik', ...b }; }
  if (k.startsWith('clk')) { const b = kpClkHit(x, y); if (b) return { a: 'clk', k, ...b }; }
  if (KP_POP[k]) return pop ? { a: 'none' } : { a: 'pop', k };    // 작은 칸 = 크게(팝아웃) · 팝아웃 안 빈 곳은 그대로
  return { a: 'none' };
}
function kpAct(h, ev) {
  switch (h.a) {
    case 'ack': casAckAll('MWP'); break;
    case 'rev': mfdRevPress(h.side); break;
    case 'btn': kpFcpBtn(h.k); break;
    case 'knob': kpFcpKnob(h.k, h.part); break;
    case 'pfd': toggleConsolePop('pfd'); break;
    case 'egrng': kpEgRngStep(1, true); break;
    case 'egk': kpEgKey(h.k, h.part, ev); break;
    case 'egmenu': kpEg.mi = h.i; KP_EG_MENU[h.i][2](); _kpStbySave(); break;
    case 'isik': kpIsiKey(h.k, h.part); break;
    case 'clk': kpClkKnob(h.k, h.knob, h.part); break;
    case 'pop': toggleConsolePop('kp_' + h.k); break;
    case 'ign': kpIgnSet(h.on); break;
    case 'pipk': kpPipKey(h.k); break;
    default: break;
  }
  try { ckpitDraw(); } catch (e) { _swallow(e); }
}
panelHitReg(kpHit, kpAct);
function _kpWheel(ev) {
  const p = _kpXY(ev); if (!p) return;
  if (p.k === 'egpws') {                                             // 휠 위 = 좁게(확대) · MINS 노브 위에서는 노브를 돌린다
    ev.preventDefault(); ev.stopPropagation();
    if (_kpInCirc(p.x, p.y, KP_EG_KNOB)) kpEgKey('mins', ev.deltaY < 0 ? 'up' : 'dn'); else kpEgRngStep(ev.deltaY < 0 ? -1 : 1);
    try { ckpitDraw(); } catch (e) { _swallow(e); } return;
  }
  if (p.k === 'isi' && (p.pop || _kpInCirc(p.x, p.y, KP_ISI_KNOB))) {   // ISI — SET 노브(팝아웃은 어디서나)
    ev.preventDefault(); ev.stopPropagation(); kpIsiKey('set', ev.deltaY < 0 ? 'up' : 'dn'); try { ckpitDraw(); } catch (e) { _swallow(e); } return;
  }
  if (p.k.startsWith('clk')) {                                       // 시계 — 손잡이 위에서 돌린다(다기능은 시계 방향 = 휠 위만 · 원위치) · 팝아웃은 어디서나 베젤
    const b = kpClkHit(p.x, p.y), n = b ? b.knob : p.pop ? 'bez' : null, part = ev.deltaY < 0 ? 'up' : 'dn';
    if (!n) return;
    ev.preventDefault(); ev.stopPropagation();
    if (n !== 'fn' || part === 'up') kpClkKnob(p.k, n, part);
    try { ckpitDraw(); } catch (e) { _swallow(e); } return;
  }
  if (!p.k.startsWith('fcp')) return;
  const it = KP_FCP.find(o => FCPS_KNOBS[o.k] && Math.abs(p.x - o.x) <= 13 && Math.abs(p.y - o.y) <= 11);
  if (!it) return;
  ev.preventDefault(); ev.stopPropagation();
  kpFcpKnob(it.k, ev.deltaY < 0 ? 'up' : 'dn');
  try { ckpitDraw(); } catch (e) { _swallow(e); }
}
