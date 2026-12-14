// 15-heli3d.js 에서 나눴다 — 조종석 패널(1인칭 · SIM) · MFD 움직이는 지도 · 3D 버튼 줄 아래 단추
// ── 조종석 패널(1인칭 · SIM) ── 3D 화면 아래쪽에 흰수리 조종석(차양 · MFD 넷 · 가운데 콘솔 · 사이클릭 ·
// 앞유리 틀)을 겹쳐 그린다. 3D 창의 '조종석' 버튼으로 켜고 끈다(이 기기에 적어 둔다). 외부 시점(EXT)·시점이
// 바뀌는 동안은 숨기고, 시야를 둘러보면(B0 + 햇) 기수처럼 함께 움직인다(heli3dNoseSync).
// 바닥 쪽은 비워 두어 땅이 보이고, CHIN 창은 패널 아래(발밑) 좌·우로 줄여 내린다. MFD 넷은 살아 있는 화면이다 —
// 왼쪽부터 PFD(03-pfd.js drawPfdTo) · MFD1(하부 콘솔 왼쪽 CDU 가 고른 SYSTEM 화면) · MFD2(오른쪽 = 기장석 CDU 가 고른 화면)
// · PFD. MFD 는 18-system.js sysDrawTo — Map 이면 그 큰 칸에 움직이는 지도(기수 위 · ckMapDraw).
// 창 모드(PC)로 나가면 SYSTEM 창 · CDU 는 기장석(오른쪽 CDU · MFD2) 것을 보인다(ckCduSide · 18-system.js sysSideSet).
// 스크린을 뺀 틀·구조는 반투명이라 그 너머 바깥이 비쳐 보인다(index.html #sim-ckpit svg).
// 그림 좌표는 1600×900(화면을 가득 채워 늘린다).
const CKPIT_PREF = 'ckpitOv';
let ckpitOn = false;
ckpitOn = lsGet(CKPIT_PREF, null) === '1';
// MFD 화면 자리(그림 좌표) — 테두리 안쪽
// Bell 206(00-aircraft.js) — 화면 넷 대신 가운데 아날로그 계기판 하나(25-b206panel.js · 1000×600 비율)
// CN-235(43-cn235panel.js) — 글레어실드(경고 · 오토파일럿) · LH 계기판 · 가운데 계기판 · 지도(오른쪽 — 부조종사 MFD 자리)
const CKPIT_SCR = acIs('cn235') ? [
  // AOM 조종석 전체 그림 배치 — 위 C/B 판 · 오버헤드 · 글레어실드(경고판) · LH · 가운데 · RH 계기판 · 페데스탈 · 좌우 콘솔
  { k: 'cnG', x: 260, y: 412, w: 1080, h: 80 },
  { k: 'cnB', x: 500, y: 0, w: 600, h: 66 },        // 위 차단기 판
  { k: 'cnO', x: 590, y: 66, w: 420, h: 100 },       // 오버헤드
  { k: 'cnL', x: 260, y: 494, w: 386, h: 196 },      // LH 계기판
  { k: 'cnC', x: 650, y: 494, w: 300, h: 196 },      // 가운데 계기판
  { k: 'cnRH', x: 954, y: 494, w: 386, h: 196 },     // RH 계기판(부조종사)
  { k: 'cnP', x: 652, y: 694, w: 296, h: 206 },      // 페데스탈
  { k: 'cnSL', x: 110, y: 706, w: 220, h: 150 },     // LH 콘솔
  { k: 'cnSR', x: 1272, y: 706, w: 200, h: 150 },    // RH 콘솔
  // 작은 칸(오른쪽 위) — FMS · RTU · W&B · 누르면 크게(43-cn235panel.js CN_SCREENS) · CDU 는 그 옆(CKPIT_CDU)
  { k: 'cnF', x: 1110, y: 8, w: 44, h: 80 }, { k: 'cnR', x: 1158, y: 8, w: 44, h: 80 }, { k: 'cnW', x: 1206, y: 8, w: 44, h: 80 },
] : acIs('b206') ? [
  { k: 'b206', x: 550, y: 492, w: 500, h: 300 },
] : acIs('ka32') ? [
  { k: 'ka32', x: 420, y: 480, w: 760, h: 312 },    // KA-32 — 사진 배치 계기판 한 장(62-ka32.js · 1400×600 비율)
] : acIs('s92') ? [
  // S-92A(eIPP Instrument Panel · 63-s92.js) — 세로 DU 다섯(베젤 230×285 · S92_BEZ): 부조종사 PFD · MFD · 가운데 EICAS(SYSTEM) · MFD · 기장 PFD /
  //   계기판 윗부분 한 장(s92G — 양끝 MWS · 혹 위 소화 T 손잡이 · 예비 고도계 · 속도계 · ESIS · EMER PWR)
  //   계기판은 위로 올려(S92_DY) 그 아래에 센터 페디스털 · 양옆에 사이드 콘솔이 보이게 한다(실기 배치 — 63b-s92con.js s92CkViewHtml)
  //   DU 다섯은 저마다 따로(du — 63d-s92du.js s92du.du1 ~ du5) · 가운데(du3)는 해경 옵션 레이더 전용 — 가로 화면 · 라인 셀렉트 키 없음 · 아래 레이더 조작 단추 넷
  { k: 'pfd', du: 'du1', x: 201, y: 509, w: 172, h: 226 },
  { k: 'map', du: 'du2', x: 438, y: 509, w: 172, h: 226 },
  { k: 's92R', du: 'du3', x: 670, y: 509, w: 260, h: 196 },
  { k: 'map', du: 'du4', x: 991, y: 509, w: 172, h: 226 },
  { k: 'pfd', du: 'du5', x: 1227, y: 509, w: 172, h: 226 },
  { k: 's92G', x: 220, y: 326, w: 1160, h: 146 },
] : acIs('as565') ? [
  { k: 'pan', x: 420, y: 480, w: 760, h: 312 },     // 팬더 — 아날로그 계기판 한 장(48-panther.js · 1200×640 비율)
] : [
  // 흰수리 — 실기 계기판(사진) 배치: 화면 넷 위에 MWP · 가운데 혹에 ISI · EGPWS, 아래 줄에 FCP · 시계 · PIP · 점화 스위치(36c-kuhpanel.js)
  //   베젤은 얇게(화면 둘레 6) — 화면을 베젤 자리(215~485 · 515~703)까지 키우고 PFD 아래에는 소프트키 12칸(07b pfdSkDrawTo)
  //   side — 그 자리(MWP REV 통합모드 · 36-kuhsys.js mfdRevManual): L 부조종사석 · R 기장석
  { k: 'pfd', side: 'L', x: 221, y: 521, w: 258, h: 176 },    // 부조종사 PFD(MFD1 쪽)
  { k: 'sysL', side: 'L', x: 519, y: 521, w: 258, h: 176 },   // MFD1 — 왼쪽 CDU 가 고른 SYSTEM 화면
  { k: 'sys', side: 'R', x: 825, y: 521, w: 258, h: 176 },    // MFD2 — 오른쪽(기장석) CDU 가 고른 SYSTEM 화면
  { k: 'pfd', side: 'R', x: 1123, y: 521, w: 258, h: 176 },   // 기장 PFD
];
const CKPIT_KUH = CKPIT_SCR.some(s => s.k === 'sysL');   // 흰수리 계기판(36c-kuhpanel.js 가 앞면 · 계기를 얹는다)
// 조종석 안의 작은 콘솔 자리(그림 좌표) — 상부(위 가운데 · 앞유리 기둥 위) · 하부(아래 가운데 · 화면 아래로 넘친다)
const CKPIT_CON = {
  ovhd: { x: 700, y: 10, w: 200, h: 250, name: 'UPPER CONSOLE' },
  lcon: { x: 708, y: 798, w: 184, h: 258, name: 'LOWER CONSOLE' },
};
if (!acScrOk('ovhd')) delete CKPIT_CON.ovhd;   // Bell 206 — 상부 콘솔이 없다
if (acIs('cn235')) delete CKPIT_CON.lcon;            // CN-235 — 흰수리 하부 콘솔 대신 페데스탈 창(43-cn235panel.js)
// 팬더 — 흰수리 상부 콘솔 대신 팬더 오버헤드(48b-panther-ovhd.js · 화면 'povhd')를 같은 자리에
// (칸은 그림 비율 1400×720 그대로 — 높이를 남겨 검게 비던 아래를 없앴다)
if (acIs('as565')) CKPIT_CON.povhd = { x: 700, y: 10, w: 200, h: Math.round(200 * 720 / 1400), name: 'UPPER CONSOLE' };
// S-92 — 오버헤드 · 페디스털 판(63b-s92con.js)이 가로로 길다 — 그 비율대로 · 페디스털은 계기판 아래(내려다보면 보인다)
// S-92 — 작은 콘솔 둘 대신 콘솔 넷을 실기 자리에(그림은 63b-s92con.js s92CkViewHtml · 누르면 그 콘솔을 크게 띄워 조작)
//   오버헤드(앞유리 위 가운데 · 엔진 사분면이 아래로 내려온다) · 센터 페디스털(계기판 아래 가운데 · 화면 아래로 넘친다 — 내려다보면 다 보인다) ·
//   왼쪽 · 오른쪽 사이드 콘솔(좌석 옆 — 화면 양쪽 아래)
const S92_DY = -120;   // 계기판을 올린 만큼(흰수리 자리보다 위)
const CKPIT_S92V = { ov: { x: 610, y: 0, w: 380, h: 292 }, ped: { x: 615, y: 774, w: 370, h: 391 }, sL: { x: 18, y: 770, w: 124, h: 546 }, sR: { x: 1458, y: 770, w: 124, h: 546 } };   // 사이드 콘솔 — 화면 아래 구석(좌석 옆 · 오른쪽 3D 버튼 줄 아래)
if (acIs('s92')) { delete CKPIT_CON.ovhd; delete CKPIT_CON.lcon; }
// CDU — 하부 콘솔 오른쪽 칸(3D 단독 화면에서 07-sim.js syncCduOverlay 가 CDU 를 넣는다).
// 다른 화면처럼 누르면 크게 띄워(팝아웃 — 오른쪽 버튼 줄 바로 옆) 조작한다.
const CKPIT_CDU = acIs('cn235') ? { x: 1254, y: 8, w: 48, h: 80 } : acIs('s92') ? { x: 1004, y: 790, w: 90, h: 146 } : { x: 888, y: 798, w: 90, h: 146 };
// 흰수리 — CDU 둘(하부 콘솔 왼쪽 · 오른쪽 · 실기 배치). 왼쪽 CDU 는 MFD1, 오른쪽(기장석) CDU 는 MFD2 화면을 고른다
const CKPIT_DUAL = CKPIT_SCR.some(s => s.k === 'sysL') && !!CKPIT_CON.lcon;
const CKPIT_CDU_L = CKPIT_DUAL ? { x: 1600 - CKPIT_CDU.x - CKPIT_CDU.w, y: CKPIT_CDU.y, w: CKPIT_CDU.w, h: CKPIT_CDU.h } : null;
const CKPIT_SIDE = { L: '왼쪽 CDU · MFD1', R: '오른쪽(기장석) CDU · MFD2' };
function ckpitCduSlot() {
  if (!acScrOk('cdu')) return null;            // Bell 206 — CDU 가 없다
  if (ckConPop === 'cdu' && _ck3dVisible()) return _ckPopEl('cdu');
  return ckpitWanted() ? (_ckpitEl(), document.getElementById(ckCduMiniId())) : null;
}
// ── CDU 둘 — 화면 그림(CDU DOM)은 하나라 지금 쓰는 쪽 칸에 둔다. 다른 쪽 칸은 떠날 때의 화면을 그대로 남긴 그림(ck-cdu-snap ·
//   위 CNS 막대는 살아 있는 것을 베껴 주파수 등이 따라간다). 칸 · MFD 를 누르면 그쪽 CDU 로 바꿔 쓴다(쪽마다 제 CDU 화면 ·
//   제 MFD 화면 — 18-system.js sysSideSet). 조종석을 떠나면(창 모드) 오른쪽(기장석)으로 돌아온다.
let ckCduCur = 'R';
const _ckCduMode = { L: 'HOME', R: 'HOME' };
const CK_CDU_INPUT = ['COM_INPUT', 'PERF_INPUT', 'XPDR_CODE', 'SELCAL_INPUT'];   // 입력 중이던 화면은 되돌릴 때 홈으로(입력값은 한 벌)
function _ckCduSnapEl(side) { return document.getElementById(side === 'L' ? 'ck-mini-cduL' : 'ck-mini-cdu'); }
function ckCduMiniId() { return ckCduCur === 'L' ? 'ck-mini-cduL' : 'ck-mini-cdu'; }   // 지금 쓰는 쪽 칸(07a-panels.js 거울)
// 떠나는 쪽 칸에 지금 CDU 화면을 그림으로 남긴다(누름 · id 를 걷어 낸 복제)
function _ckCduSnap(side) {
  const slot = _ckCduSnapEl(side), live = document.getElementById('cdu-scaler');
  if (!slot || !live) return;
  const c = live.cloneNode(true);
  c.removeAttribute('id'); c.style.transform = 'none';
  c.querySelectorAll('[id],[data-act],[data-arg]').forEach(e => { e.removeAttribute('id'); e.removeAttribute('data-act'); e.removeAttribute('data-arg'); });
  let snap = slot.querySelector(':scope > .ck-cdu-snap');
  if (!snap) { snap = document.createElement('div'); snap.className = 'ck-cdu-snap'; slot.appendChild(snap); }
  snap.replaceChildren(c);
}
// 남긴 그림의 CNS 막대(위 주파수 · MIC · XPDR)를 살아 있는 것으로 — 무전은 양쪽이 같다
let _ckSnapHdr = '';
function _ckCduSnapHdr() {
  if (!CKPIT_DUAL) return;
  const live = document.querySelector('#cdu-scaler .header-grid'), snap = document.querySelector('#sim-ckpit .ck-cdu-snap .header-grid');
  if (!live || !snap) return;
  const h = live.innerHTML;
  if (h === _ckSnapHdr && snap.dataset.v === '1') return;
  _ckSnapHdr = h;
  const t = document.createElement('div'); t.innerHTML = h;
  t.querySelectorAll('[id],[data-act],[data-arg]').forEach(e => { e.removeAttribute('id'); e.removeAttribute('data-act'); e.removeAttribute('data-arg'); });
  snap.replaceChildren(...t.childNodes); snap.dataset.v = '1';
}
function ckCduSide(side) {
  side = side === 'L' && CKPIT_DUAL ? 'L' : 'R';
  if (side === ckCduCur) return;
  if (side === 'L' && !ckpitWanted()) return;   // 왼쪽 CDU 는 조종석 안에서만
  let m = 'HOME';
  try { m = cduMode(); } catch (e) { _swallow(e); }
  _ckCduMode[ckCduCur] = CK_CDU_INPUT.includes(m) ? 'HOME' : m;
  _ckCduSnap(ckCduCur);
  ckCduCur = side;
  const s = _ckCduSnapEl(side), old = s && s.querySelector(':scope > .ck-cdu-snap');
  if (old) old.remove();
  try { if (typeof sysSideSet === 'function') sysSideSet(side); } catch (e) { _swallow(e); }
  try { switchMode(_ckCduMode[side] || 'HOME'); } catch (e) { _swallow(e); }
  try { syncCduOverlay(); } catch (e) { _swallow(e); }
  _ckPopTitle();
  const ck = document.getElementById('sim-ckpit');
  if (ck) ck.dataset.side = side;
  try { ckpitDraw(); } catch (e) { _swallow(e); }
}
// 왼쪽 CDU 칸의 처음 그림 — 홈 화면(아직 쓴 적이 없다)
function _ckCduSnapInit() {
  if (!CKPIT_DUAL || ckCduCur !== 'R') return;
  const slot = _ckCduSnapEl('L');
  if (!slot || slot.querySelector(':scope > .ck-cdu-snap')) return;
  let m = 'HOME';
  try { m = cduMode(); } catch (e) { _swallow(e); }
  if (m === 'HOME' || CK_CDU_INPUT.includes(m)) { _ckCduSnap('L'); return; }
  try { switchMode('HOME'); _ckCduSnap('L'); } finally { try { switchMode(m); } catch (e) { _swallow(e); } }
}
// CDU 칸 · MFD 를 누름 — 다른 쪽이면 그쪽으로 바꾸고 크게(팝아웃) · 같은 쪽이면 팝아웃을 켜고 끈다
function ckSideTap(side, k) {
  if (side !== ckCduCur) { ckCduSide(side); if (ckConPop !== k) toggleConsolePop(k); return; }
  toggleConsolePop(k);
}
// 팝아웃 층 — 3D 지도(#map3d) 안이 아니라 그 바로 뒤에 3D 지도 칸에 꼭 맞춘 층(#ck-layer)에 둔다.
// 3D 지도 안에서는 브라우저가 누른 자리를 엉뚱한 요소로 잡는 일이 있다(작게 줄인 화면의 버튼이 바뀌어 눌림).
function _ckLayer() {
  const d3 = document.getElementById('map3d');
  if (!d3) return null;
  let L = document.getElementById('ck-layer');
  if (!L) { L = document.createElement('div'); L.id = 'ck-layer'; }
  if (L.parentElement !== d3.parentElement) d3.after(L);
  const st = { left: d3.offsetLeft + 'px', top: d3.offsetTop + 'px', width: d3.offsetWidth + 'px', height: d3.offsetHeight + 'px' };
  for (const k in st) if (L.style[k] !== st[k]) L.style[k] = st[k];
  return L;
}
// 화면마다 가로/세로 비율 — 팝아웃 칸을 그 비율로 3D 화면 안에 가득(오른쪽 버튼 줄은 비켜) 맞춘다
const CKPIT_POP_AR = { ovhd: 1000 / 1240, povhd: 1400 / 720, lcon: 1000 / 1400, pfd: 1.2, sysp: 1000 / 630, map: 1.3, cdu: 354 / 567 };
// 팝아웃 크기 — 창 막대의 − · + 로 10% 씩(50~100% · 오른쪽 버튼 줄에 붙은 채) · 컬렉티브 · 사이클릭 창도 함께(35-kuhgrip.js)
let ckPopK = 1;
try { const v = parseFloat(lsGet('ckPopK', null)); if (v >= 0.5 && v <= 1) ckPopK = v; } catch (e) { _swallow(e); }
function ckPopScale(d) {
  ckPopK = clamp(Math.round((ckPopK + 0.1 * (Number(d) || 0)) * 10) / 10, 0.5, 1);
  lsSet('ckPopK', String(ckPopK));
  try { _ckPopFit(); } catch (e) { _swallow(e); }
  try { if (typeof _kgPopSync === 'function') _kgPopSync(); } catch (e) { _swallow(e); }
}
function _ckPopFit() {
  const p = document.getElementById('ck-pop'), L = document.getElementById('ck-layer');
  if (!p || !L || !p.classList.contains('show')) return;
  const W = L.clientWidth, H = L.clientHeight, bar = 28, a = CKPIT_POP_AR[p.dataset.k] || 0.75;
  if (!(W > 0 && H > 0)) return;
  // 오른쪽 3D 버튼 줄(#ctl3d) 바로 왼쪽에 바짝 붙인다(틈 4px) — 줄이 안 보이면 오른쪽 130px 을 비킨다
  const lr = L.getBoundingClientRect(), btn = document.getElementById('ctl3d');
  const br = btn && btn.offsetWidth > 0 ? btn.getBoundingClientRect() : null;
  const room = br ? Math.min(W - 4, br.left - lr.left - 4) : W - 130;
  const w = clamp((H * 0.96 - bar) * a * ckPopK, 160, room - 6), h = w / a + bar;
  const st = { width: Math.round(w) + 'px', height: Math.round(h) + 'px',
               left: Math.round(Math.max(6, room - w)) + 'px', top: Math.round(Math.max(4, (H - h) / 2)) + 'px' };
  for (const k in st) if (p.style[k] !== st[k]) p.style[k] = st[k];
}
// 콘솔 팝아웃 — LowerC · UpperC 버튼(또는 작은 콘솔을 누르면)으로 3D 화면 가운데에 크게 띄워 조작한다
let ckConPop = null;          // 'lcon' | 'ovhd' | null
function _ck3dVisible() {
  return (((typeof simModeOn !== 'undefined') && simModeOn) || ckCamOn()) && !!_ml3d && _map3dShown();
}
// 팝아웃으로 띄울 수 있는 화면 — 콘솔 둘 + MFD 를 누르면 그 화면(PFD · SYSTEM · 2D 지도)을 크게(실제 창 그대로라 조작된다)
const CKPIT_POP = { ovhd: 'UPPER CONSOLE', povhd: 'UPPER CONSOLE', lcon: 'LOWER CONSOLE', pfd: 'PFD', sysp: 'SYSTEM', map: 'MAP', cdu: 'CDU' };
// 2D 지도는 3D 지도가 그 안에 겹쳐 있지 않을 때만(3D 를 제 창으로 쓸 때) 옮길 수 있다
function _ckPopOk(k) {
  if (k === 'cdu') { try { return cduOvAvail(); } catch (e) { return false; } }   // CDU 는 3D 단독 화면에서(07-sim.js)
  if (k !== 'map') return true;
  const mw = document.getElementById('map-wrap'), d3 = document.getElementById('map3d');
  return !!mw && !!d3 && !mw.contains(d3);
}
// 07-sim.js applyPanels 가 화면(#ovhd-wrap · #lcon-wrap · #pfd-wrap · #sysp-wrap · #map-wrap)을 둘 그릇을 물을 때
//   ph: 'pop'(팝아웃) · 'mini'(조종석 안 — 콘솔만)
function ckpitConsoleHost(k, ph) {
  if (k === 'cdu') return null;                           // CDU 는 07-sim.js syncCduOverlay 가 ckpitCduSlot 으로 옮긴다
  // PFD 팝아웃 — FCP 아래 칸에 2D 지도(MAP 창 그대로 · 타일 그림이라 캔버스를 더 만들지 않는다)
  if (ph === 'pop') return ckConPop === k && CKPIT_POP[k] && _ck3dVisible() && _ckPopOk(k) ? _ckPopEl(k) : null;
  if (!CKPIT_CON[k]) return null;
  if (ph === 'mini') return ckpitWanted() ? document.getElementById('ck-mini-' + k) : null;
  return null;
}
function _ckPopEl(k) {
  const Ly = _ckLayer();
  if (!Ly) return null;
  let p = document.getElementById('ck-pop');
  if (!p) {
    p = document.createElement('div');
    p.id = 'ck-pop';
    p.innerHTML = '<div class="ck-pop-bar"><span id="ck-pop-title"></span>' +
      '<span class="ck-pop-sz"><button class="sim-btn" data-act="ckPopScale" data-arg="[-1]" title="창 줄이기">−</button><button class="sim-btn" data-act="ckPopScale" data-arg="[1]" title="창 키우기">+</button></span>' +
      '<button class="sim-btn" data-act="toggleConsolePop" data-arg="[null]" title="닫기">✕</button></div><div id="ck-pop-host"></div>';
  }
  if (p.parentElement !== Ly) Ly.appendChild(p);
  if (!document.getElementById('ck-pop-mapslot')) {
    const m = document.createElement('div'); m.id = 'ck-pop-mapslot';
    document.getElementById('ck-pop-host').appendChild(m);
  }
  p.dataset.k = k;
  _ckPopTitle();
  return document.getElementById('ck-pop-host');
}
// 팝아웃 제목 — CDU · SYSTEM 은 어느 쪽 것인지(CDU 둘인 조종석)
function _ckPopTitle() {
  const p = document.getElementById('ck-pop'), t = document.getElementById('ck-pop-title');
  if (!p || !t) return;
  const k = p.dataset.k, v = (CKPIT_POP[k] || '') + (CKPIT_DUAL && (k === 'cdu' || k === 'sysp') ? ' — ' + CKPIT_SIDE[ckCduCur] : '');
  if (t.textContent !== v) t.textContent = v;
}
function _ckPopSync() {
  const p = document.getElementById('ck-pop');
  const on = !!ckConPop && _ck3dVisible();
  // PFD 팝아웃은 PFD 창 그대로(계기 위 · 소프트키 · FCP 아래) — 종전의 옆으로 편 배치(fcp-side)와 지도 칸은 쓰지 않는다
  const pw = document.getElementById('pfd-wrap'), side = false;
  if (pw && pw.classList.contains('fcp-side') !== side) { pw.classList.toggle('fcp-side', side); try { resizePFD(); } catch (e) { _swallow(e); } }
  if (p) { p.classList.toggle('show', on); if (on) { _ckLayer(); _ckPopFit(); } }
  appHookRun('ckPop', on ? ckConPop : null, on ? document.getElementById('ck-pop-host') : null);   // 기종 계기 팝아웃(36c 흰수리 PIP · 시계 · ISI · EGPWS)
  const sim = ((typeof simModeOn !== 'undefined') && simModeOn) || ckCamOn();
  for (const [k, id] of [['lcon', 'lconc-btn'], [CKPIT_CON.povhd ? 'povhd' : 'ovhd', 'upperc-btn']]) {
    const b = document.getElementById(id);
    if (!b) continue;
    if (b.classList.contains('show') !== sim) b.classList.toggle('show', sim);
    if (b.classList.contains('on') !== (on && ckConPop === k)) b.classList.toggle('on', on && ckConPop === k);
  }
}
function toggleConsolePop(k) {
  if (k && !_ckPopOk(k)) {
    uiToast(k === 'cdu' ? 'CDU 팝아웃은 Cockpit Mode 화면에서 됩니다' : '지도 팝아웃은 3D 를 제 창(3D 탭 · Cockpit Mode)으로 쓸 때 됩니다', '', 2500);
    return;
  }
  ckConPop = (k && ckConPop !== k && CKPIT_POP[k]) ? k : null;
  // 2D 지도를 3D 화면에 겹쳐 둔 것(MAP ON · 07-sim.js)은 끄고 지도를 팝아웃으로 옮긴다
  if (ckConPop === 'map' || ckConPop === 'pfd') { try { if (typeof mapOvOn !== 'undefined' && mapOvOn) { mapOvOn = false; syncMapOverlay(); } } catch (e) { _swallow(e); } }
  if (ckConPop) _ckPopEl(ckConPop);
  _ckPopSync();
  try { applyPanels(); } catch (e) { _swallow(e); }
  try { syncCduOverlay(); } catch (e) { _swallow(e); }   // CDU — 팝아웃 ↔ 하부 콘솔 오른쪽 칸
  setTimeout(() => { try { leafMap.invalidateSize(); } catch (e) { _swallow(e); } }, 60);
}
// MFD 를 누르면 띄울 화면
const CKPIT_SCR_POP = { pfd: 'pfd', sys: 'sysp', sysL: 'sysp', map: 'map', b206: 'pfd', ka32: 'pfd', s92G: 'pfd', cnG: 'cnglr', cnL: 'pfd', cnRH: 'pfd', cnC: 'cnctr', cnO: 'cnovhd',
  cnF: 'cnfms', cnR: 'cnrtu', cnP: 'cnped', cnSL: 'cncons', cnSR: 'cncons', cnB: 'cncb', cnW: 'cnwb' };
// S-92 — 조종석 칸마다 제 DU(CKPIT_SCR 의 du · 63d-s92du.js s92du.du1 ~ du5) · 가운데 레이더 DU 는 라인 셀렉트 키가 없다
const CKPIT_S92RDR = 'du3';
// S-92 베젤 키 — 칸마다 투명 단추(위 화면 단추 · OFF · 양옆 · 아래 · BRT/LUM/CONT ±)를 베젤 그림(_ckpitS92Bez) 자리에
function _ckpitS92Keys(pct) {
  const B = S92_BEZ, PG = ['PFD', 'NAV', 'EICAS', 'HLTH', 'UTIL', 'VIDEO'];
  let h = '';
  CKPIT_SCR.forEach(s => {
    const du = s.du; if (!du) return;
    if (du === CKPIT_S92RDR) {   // 가운데 레이더 DU — 라인 셀렉트 키 없음 · 아래 첫 단추 CHART(해도 켜고 끄기)
      const rx = s.x - 15, ry = s.y - 15;
      ['CHART — 레이더 해도 켜고 끄기', 'RANGE — 10 · 20 · 50 · 100 · 200NM', 'MODE — PT · LRS · WX · …', 'GAIN — AUTO · 5 ~ 30', 'TX ↔ STBY']
        .forEach((t, i) => { h += `<div class="s9-rdrkey" data-act="ckS92Key" data-arg='["${du}","RB${i + 1}"]' title="${t}" style="${pct(rx + 80 + i * 28, ry + 223, 18, 14)}"></div>`; });
      return;
    }
    const x0 = s.x - B.sx, y0 = s.y - B.sy;
    const k = (n, x, y, w, ht, t) => { h += `<div class="s9-dukey" data-act="ckS92Key" data-arg='["${du}","${n}"]' title="${t}" style="${pct(x0 + x, y0 + y, w, ht)}"></div>`; };
    k('OFF', 6, 6, 14, 14, 'OFF');
    PG.forEach((p, i) => k('T:' + p, 42 + i * 26, 5, 20, 11, p));
    B.side.forEach((y, i) => { k('L' + (i + 1), B.lx - 8, y - 6, 16, 12, 'L' + (i + 1)); k('R' + (i + 1), B.rx - 8, y - 6, 16, 12, 'R' + (i + 1)); });
    B.bot.forEach((x, i) => k('B' + (i + 1), x - 8, B.by - 6, 16, 12, 'B' + (i + 1)));
    [['BRT', B.rx, 44], ['LUM', B.lx, 244], ['CONT', B.rx, 244]].forEach(([n, x, y]) => { k(n + '+', x - 5, y - 4, 10, 8, n + ' +'); k(n + '-', x - 5, y + 4, 10, 8, n + ' −'); });
  });
  return h;
}
const CKPIT_CN_PAGE = { cnG: 'GLR', cnL: 'LH', cnRH: 'LH', cnC: 'CTR', cnO: 'OVHD', cnF: 'FMS', cnR: 'RTU', cnP: 'PED', cnSL: 'CONSL', cnSR: 'CONSR', cnB: 'CB', cnW: 'PERF' };
// Bell 206 조종석 틀 — 가운데 앞유리 기둥 · 좌우 문 기둥 · 계기판 덮개(검은 테) · 가운데 받침(페데스탈) · 사이클릭(오른쪽 = 기장석)
function _ckpitSvgB206() {
  const s = CKPIT_SCR[0], x = s.x - 18, y = s.y - 18, w = s.w + 36, h = s.h + 30;
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="ck-post" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#0f1012"/><stop offset="0.5" stop-color="#2b2e32"/><stop offset="1" stop-color="#0f1012"/></linearGradient>
    <linearGradient id="ck-grip" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#16181a"/><stop offset="0.45" stop-color="#3b3f44"/><stop offset="1" stop-color="#121315"/></linearGradient>
    <linearGradient id="ck-floor" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2a2c2f"/><stop offset="1" stop-color="#151617"/></linearGradient>
  </defs>
  <path d="M0 0 H1600 V18 Q800 30 0 18 Z" fill="#141518"/>
  <path d="M788 0 H812 L816 ${y} H784 Z" fill="url(#ck-post)"/>
  <path d="M0 120 L0 230 L250 640 L300 610 Z" fill="url(#ck-post)"/>
  <path d="M1600 120 L1600 230 L1350 640 L1300 610 Z" fill="url(#ck-post)"/>
  <!-- 계기판 덮개(검은 테 · 위가 둥글다) -->
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="#0d0e10" stroke="#000" stroke-width="3"/>
  <!-- 가운데 받침(페데스탈) — 아래 콘솔 · CDU 자리로 이어진다 -->
  <path d="M700 ${y + h} H900 L912 900 H688 Z" fill="url(#ck-floor)" stroke="#0a0b0c" stroke-width="2"/>
  <!-- 사이클릭(왼쪽 · 오른쪽) -->
  <g><path d="M418 900 C418 868 400 852 404 826" stroke="url(#ck-grip)" stroke-width="26" fill="none" stroke-linecap="round"/>
     <path d="M372 808 C372 788 440 784 446 806 C450 822 436 834 404 834 C380 834 372 824 372 808 Z" fill="url(#ck-grip)" stroke="#0a0b0c" stroke-width="2"/>
     <circle cx="430" cy="800" r="5" fill="#b01818"/></g>
  <g><path d="M1182 900 C1182 868 1200 852 1196 826" stroke="url(#ck-grip)" stroke-width="26" fill="none" stroke-linecap="round"/>
     <path d="M1228 808 C1228 788 1160 784 1154 806 C1150 822 1164 834 1196 834 C1220 834 1228 824 1228 808 Z" fill="url(#ck-grip)" stroke="#0a0b0c" stroke-width="2"/>
     <circle cx="1170" cy="800" r="5" fill="#b01818"/></g>
</svg>`;
}
// CN-235 조종석 틀(AOM 그림 1-1-7) — 앞유리 일곱 장 · 기둥 · 글레어실드 · 페데스탈 · 조종간(양쪽 요크 · CN235 표)
function _ckpitSvgCN235() {
  const yoke = (cx, flip) => `<g transform="translate(${cx} 842) scale(${flip ? -1 : 1} 1)">
    <path d="M-120 -40 C-130 -90 -96 -110 -78 -84 L-66 -30 C-40 -6 40 -6 66 -30 L78 -84 C96 -110 130 -90 120 -40 C112 10 60 40 0 42 C-60 40 -112 10 -120 -40 Z" fill="url(#ck-yoke)" stroke="#555b60" stroke-width="2"/>
    <rect x="-44" y="-24" width="88" height="70" rx="12" fill="#a9aeb2" stroke="#666" stroke-width="2"/>
    <circle cx="-14" cy="-4" r="9" fill="#ddd" stroke="#777"/><circle cx="14" cy="-4" r="9" fill="#ddd" stroke="#777"/>
    <text x="0" y="30" font-size="16" font-weight="bold" font-style="italic" text-anchor="middle" fill="#fff" ${flip ? 'transform="scale(-1 1)"' : ''}>CN235</text>
    <circle cx="-92" cy="-70" r="6" fill="#c81c1c"/><circle cx="-80" cy="-58" r="6" fill="#c81c1c"/><rect x="-108" y="-92" width="22" height="12" rx="3" fill="#444"/></g>`;
  // AOM 조종석 그림 — 앞유리 기둥 · 글레어실드 · 계기판 바탕(하늘빛 회색) · 페데스탈 · 좌우 콘솔(비스듬한 판)
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="ck-post" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#d9dcde"/><stop offset="0.5" stop-color="#f2f3f4"/><stop offset="1" stop-color="#c9ccce"/></linearGradient>
    <linearGradient id="ck-glare" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6c7176"/><stop offset="1" stop-color="#3e4246"/></linearGradient>
    <linearGradient id="ck-yoke" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#c3c7ca"/><stop offset="1" stop-color="#7d8287"/></linearGradient>
  </defs>
  <path d="M0 0 H1600 V30 Q800 54 0 30 Z" fill="#e4e6e8"/>
  <path d="M480 0 H1120 L1020 172 H580 Z" fill="#97aab1" stroke="#6d7f86" stroke-width="3"/>
  <path d="M572 160 H598 L640 412 H604 Z" fill="url(#ck-post)"/><path d="M1028 160 H1002 L960 412 H996 Z" fill="url(#ck-post)"/>
  <path d="M300 30 L330 30 L366 412 L328 412 Z" fill="url(#ck-post)"/><path d="M1300 30 L1270 30 L1234 412 L1272 412 Z" fill="url(#ck-post)"/>
  <path d="M0 150 L0 250 L170 560 L214 540 L110 220 Z" fill="url(#ck-post)"/><path d="M1600 150 L1600 250 L1430 560 L1386 540 L1490 220 Z" fill="url(#ck-post)"/>
  <path d="M240 420 Q300 400 360 398 H1240 Q1300 400 1360 420 V496 H240 Z" fill="url(#ck-glare)" stroke="#2a2d30" stroke-width="2"/>
  <path d="M250 492 H1350 V694 H250 Z" fill="#97aab1" stroke="#6d7f86" stroke-width="2"/>
  <path d="M640 690 H960 V900 H640 Z" fill="#97aab1" stroke="#6d7f86" stroke-width="2"/>
  <path d="M60 760 L210 692 H350 L340 866 L96 870 Z" fill="#97aab1" stroke="#6d7f86" stroke-width="2"/>
  <path d="M1540 760 L1420 692 H1262 L1272 866 L1500 870 Z" fill="#97aab1" stroke="#6d7f86" stroke-width="2"/>

</svg>`;
}
function _ckpitSvg() {
  if (CKPIT_SCR[0].k === 'cnG') return _ckpitSvgCN235();
  if (CKPIT_SCR[0].k === 'b206') return _ckpitSvgB206();
  // 팬더 — 계기판 한 장(가로로 긴 칸)만: 양옆 · 아래 판(계기판 앞면) · 노브 줄 · 흰수리 차양 · 주의등을 빼서 투명하게(바깥이 보인다)
  //   차양(글레어실드)을 계기판 윗변에서 양옆 화면 끝까지 날개로 잇고, 앞유리 옆 기둥이 그 날개에 닿게 해 틀을 맺는다
  const PAN = CKPIT_SCR[0].k === 'pan', S92 = CKPIT_SCR.some(s => s.k === 's92G');   // S-92 — 차양 칸이 따로(63-s92.js) · 노브 줄 · 흰수리 주의등 없음
  const bez = CKPIT_SCR.map(s => {
    if (s.k === 's92G') return '';
    if (S92) return s.du === CKPIT_S92RDR ? _ckpitS92RBez(s.x - 15, s.y - 15) : _ckpitS92Bez(s.x - 29, s.y - 29);
    if (CKPIT_KUH) return `<rect x="${s.x - 6}" y="${s.y - 6}" width="${s.w + 12}" height="${s.h + 12}" rx="5" fill="url(#ck-bez)" stroke="#0c0d0f" stroke-width="2"/><rect x="${s.x - 1}" y="${s.y - 1}" width="${s.w + 2}" height="${s.h + 2}" fill="#050607"/>`;   // 흰수리 — 얇은 베젤(가짜 키 없음)
    const x = s.x - 14, y = s.y - 12, w = s.w + 28, h = s.h + (PAN ? 24 : 40);   // 팬더 — 아래 소프트키 띠가 없다(계기판 한 장)
    let keys = '';
    if (PAN) return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="url(#ck-bez)" stroke="#0c0d0f" stroke-width="2"/><rect x="${s.x - 2}" y="${s.y - 2}" width="${s.w + 4}" height="${s.h + 4}" fill="#050607"/>`;
    for (let i = 0; i < 7; i++) keys += `<rect x="${(x + 22 + i * 34).toFixed(0)}" y="${y + h - 19}" width="22" height="9" rx="2" fill="#3a3e43"/>`;
    for (let i = 0; i < 4; i++) keys += `<rect x="${x + 4}" y="${y + 22 + i * 30}" width="6" height="16" rx="1.5" fill="#33373c"/><rect x="${x + w - 10}" y="${y + 22 + i * 30}" width="6" height="16" rx="1.5" fill="#33373c"/>`;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="url(#ck-bez)" stroke="#0c0d0f" stroke-width="2"/>
      <rect x="${s.x - 2}" y="${s.y - 2}" width="${s.w + 4}" height="${s.h + 4}" fill="#050607"/>${keys}`;
  }).join('');
  let knobs = '';
  if (!PAN && !S92 && !CKPIT_KUH) for (const x0 of [222, 1124]) for (let i = 0; i < 8; i++) {
    const cx = x0 + 18 + i * 33;
    knobs += `<circle cx="${cx}" cy="772" r="9" fill="#2c3035" stroke="#0e0f11" stroke-width="2"/><circle cx="${cx}" cy="772" r="3.5" fill="#55595e"/>`;
  }
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="ck-hood" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3a3d42"/><stop offset="0.35" stop-color="#202226"/><stop offset="1" stop-color="#121315"/></linearGradient>
    <linearGradient id="ck-face" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1a1c1f"/><stop offset="1" stop-color="#25282c"/></linearGradient>
    <linearGradient id="ck-s92face" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#55585d"/><stop offset=".25" stop-color="#4a4d52"/><stop offset="1" stop-color="#3c3f43"/></linearGradient>
    <linearGradient id="ck-bez" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2f3337"/><stop offset="1" stop-color="#1d2023"/></linearGradient>
    <linearGradient id="ck-post" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#0f1012"/><stop offset="0.5" stop-color="#2b2e32"/><stop offset="1" stop-color="#0f1012"/></linearGradient>
    <linearGradient id="ck-grip" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#16181a"/><stop offset="0.45" stop-color="#3b3f44"/><stop offset="1" stop-color="#121315"/></linearGradient>
  </defs>
  <!-- 앞유리 틀 — 위 띠 · 가운데 기둥 · 좌우 문 기둥 · 와이퍼 -->
  <path d="M0 0 H1600 V20 Q800 36 0 20 Z" fill="#141518"/>
  <path d="M786 0 H814 L820 ${PAN ? CKPIT_SCR[0].y - 14 : S92 ? 476 + S92_DY : 520} H780 Z" fill="url(#ck-post)"/>
  ${PAN ? _ckpitPanFrame() : S92 ? _ckpitS92Frame() : CKPIT_SCR[0].k === 'ka32' ? _ckpitKaFrame() : `<path d="M0 150 L0 250 L196 600 L246 570 Z" fill="url(#ck-post)"/>
  <path d="M1600 150 L1600 250 L1404 600 L1354 570 Z" fill="url(#ck-post)"/>`}
  <!-- 와이퍼 — 선(stroke)이 아니라 채운 도형(팔 + 블레이드)으로 그린다. 반투명 SVG 위의 가는 사선은 일부 브라우저(iPad Safari)에서
       가운데가 끊겨 보였다. 상부 콘솔 WINDSLD WIPER 스위치(LOW · HI · WASH)를 따라 밑동을 축으로 쓸어 움직인다(index.html ckWipe*).
       WASH 는 와이퍼 전체(팔 · 블레이드)에서 물이 나온다(.ck-water) -->
  ${S92 ? `<g transform="translate(0 ${S92_DY - 50})">` : CKPIT_KUH ? '<g transform="translate(0 -100)">' : ''}<g id="ck-wipe-l" class="ck-wipe">
    <g class="ck-water"><path class="ck-jet" d="M742 512 L700 300"/><circle class="ck-drop" cx="731.8" cy="490.8" r="3.2" style="animation-delay:0.12s"/><circle class="ck-drop" cx="727.6" cy="469.6" r="3.2" style="animation-delay:0.24s"/><circle class="ck-drop" cx="723.4" cy="448.4" r="3.2" style="animation-delay:0.36s"/><circle class="ck-drop" cx="719.2" cy="427.2" r="3.2" style="animation-delay:0.48s"/><circle class="ck-drop" cx="715.0" cy="406.0" r="3.2" style="animation-delay:0.00s"/><circle class="ck-drop" cx="710.8" cy="384.8" r="3.2" style="animation-delay:0.12s"/><circle class="ck-drop" cx="706.6" cy="363.6" r="3.2" style="animation-delay:0.24s"/><circle class="ck-drop" cx="702.4" cy="342.4" r="3.2" style="animation-delay:0.36s"/><circle class="ck-drop" cx="698.2" cy="321.2" r="3.2" style="animation-delay:0.48s"/><circle class="ck-drop" cx="743.8" cy="490.8" r="3.2" style="animation-delay:0.12s"/><circle class="ck-drop" cx="739.6" cy="469.6" r="3.2" style="animation-delay:0.24s"/><circle class="ck-drop" cx="735.4" cy="448.4" r="3.2" style="animation-delay:0.36s"/><circle class="ck-drop" cx="731.2" cy="427.2" r="3.2" style="animation-delay:0.48s"/><circle class="ck-drop" cx="727.0" cy="406.0" r="3.2" style="animation-delay:0.00s"/><circle class="ck-drop" cx="722.8" cy="384.8" r="3.2" style="animation-delay:0.12s"/><circle class="ck-drop" cx="718.6" cy="363.6" r="3.2" style="animation-delay:0.24s"/><circle class="ck-drop" cx="714.4" cy="342.4" r="3.2" style="animation-delay:0.36s"/><circle class="ck-drop" cx="710.2" cy="321.2" r="3.2" style="animation-delay:0.48s"/></g>
    <path d="M745.4 511.3 L703.4 299.3 L696.6 300.7 L738.6 512.7 Z" fill="#16181a"/>
    <path d="M732.2 436.8 L704.9 299.0 L695.1 301.0 L722.4 438.8 Z" fill="#0d0e10"/>
    <circle cx="742" cy="512" r="7" fill="#16181a"/>
  </g>
  <g id="ck-wipe-r" class="ck-wipe">
    <g class="ck-water"><path class="ck-jet" d="M858 512 L900 300"/><circle class="ck-drop" cx="856.2" cy="490.8" r="3.2" style="animation-delay:0.12s"/><circle class="ck-drop" cx="860.4" cy="469.6" r="3.2" style="animation-delay:0.24s"/><circle class="ck-drop" cx="864.6" cy="448.4" r="3.2" style="animation-delay:0.36s"/><circle class="ck-drop" cx="868.8" cy="427.2" r="3.2" style="animation-delay:0.48s"/><circle class="ck-drop" cx="873.0" cy="406.0" r="3.2" style="animation-delay:0.00s"/><circle class="ck-drop" cx="877.2" cy="384.8" r="3.2" style="animation-delay:0.12s"/><circle class="ck-drop" cx="881.4" cy="363.6" r="3.2" style="animation-delay:0.24s"/><circle class="ck-drop" cx="885.6" cy="342.4" r="3.2" style="animation-delay:0.36s"/><circle class="ck-drop" cx="889.8" cy="321.2" r="3.2" style="animation-delay:0.48s"/><circle class="ck-drop" cx="868.2" cy="490.8" r="3.2" style="animation-delay:0.12s"/><circle class="ck-drop" cx="872.4" cy="469.6" r="3.2" style="animation-delay:0.24s"/><circle class="ck-drop" cx="876.6" cy="448.4" r="3.2" style="animation-delay:0.36s"/><circle class="ck-drop" cx="880.8" cy="427.2" r="3.2" style="animation-delay:0.48s"/><circle class="ck-drop" cx="885.0" cy="406.0" r="3.2" style="animation-delay:0.00s"/><circle class="ck-drop" cx="889.2" cy="384.8" r="3.2" style="animation-delay:0.12s"/><circle class="ck-drop" cx="893.4" cy="363.6" r="3.2" style="animation-delay:0.24s"/><circle class="ck-drop" cx="897.6" cy="342.4" r="3.2" style="animation-delay:0.36s"/><circle class="ck-drop" cx="901.8" cy="321.2" r="3.2" style="animation-delay:0.48s"/></g>
    <path d="M861.4 512.7 L903.4 300.7 L896.6 299.3 L854.6 511.3 Z" fill="#16181a"/>
    <path d="M877.6 438.8 L904.9 301.0 L895.1 299.0 L867.8 436.8 Z" fill="#0d0e10"/>
    <circle cx="858" cy="512" r="7" fill="#16181a"/>
  </g>${S92 || CKPIT_KUH ? '</g>' : ''}
  ${PAN ? '' : CKPIT_KUH ? (typeof kuhPanelFace === 'function' ? kuhPanelFace() : '') : S92 ? _ckpitS92Ped() + `<g transform="translate(0 ${S92_DY})">${_ckpitS92Face()}</g>` : `<!-- 계기판 앞면 -->
  <path d="M168 556 H1432 L1446 792 Q800 812 154 792 Z" fill="url(#ck-face)" stroke="#0b0c0e" stroke-width="2"/>`}
  ${bez}
  ${knobs}
  ${PAN || S92 || CKPIT_KUH ? '</svg>' : ''}${PAN || S92 || CKPIT_KUH ? '' : `
  <!-- 차양(glareshield) — 가운데가 조금 솟은 덮개 -->
  <path d="M140 618 C150 548 214 520 300 516 L690 512 C736 492 864 492 910 512 L1300 516 C1386 520 1450 548 1460 618 L1432 566 C1400 560 1340 562 1300 562 L300 562 C260 562 200 560 168 566 Z" fill="url(#ck-hood)" stroke="#0a0b0c" stroke-width="2"/>
  <path d="M300 516 L690 512 C736 492 864 492 910 512 L1300 516" fill="none" stroke="#4a4e54" stroke-width="1.5" opacity="0.7"/>
  ${S92 ? '' : `<!-- 주의·경고등 · 대기 계기 -->
  <rect x="566" y="530" width="64" height="20" rx="3" fill="#3a2a06" stroke="#0a0b0c"/><text x="598" y="544" font-size="10" font-family="Arial" font-weight="bold" fill="#8a6a1a" text-anchor="middle">CAUTION</text>
  <rect x="970" y="530" width="64" height="20" rx="3" fill="#3a0c0c" stroke="#0a0b0c"/><text x="1002" y="544" font-size="10" font-family="Arial" font-weight="bold" fill="#8a2a2a" text-anchor="middle">WARNING</text>
  <rect x="756" y="522" width="88" height="36" rx="4" fill="#0d0f11" stroke="#3a3e43" stroke-width="2"/>
  <rect x="764" y="528" width="72" height="24" fill="#123a5a"/><rect x="764" y="540" width="72" height="12" fill="#5a3a1a"/><line x1="764" y1="540" x2="836" y2="540" stroke="#fff" stroke-width="1.2"/>`}
  <!-- 사이클릭(좌 · 우) — 실기 그립 모양으로 35-kuhgrip.js 가 그 자리에 그린다(누르면 크게) -->
</svg>`}`;
}
// 기종마다 앞유리 틀(26) — 좌우 대칭으로 왼쪽 도형만 주면 오른쪽은 거울로 그린다
function _ckMirror(d) { return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (m, x, y) => `${(1600 - +x).toFixed(0)} ${y}`); }   // 'x y' 짝마다(H · V 는 쓰지 않는다)
function _ckFramePair(dL, fill) { return `<path d="${dL}" fill="${fill || 'url(#ck-post)'}"/><path d="${_ckMirror(dL)}" fill="${fill || 'url(#ck-post)'}"/>`; }
// S-92 — 큰 앞유리 둘(가운데 기둥) · 위 오버헤드 콘솔이 앞유리 위로 내려온다 · 문 기둥이 곧게 서고 그 바깥은 문 창(아래로 길다) ·
//   문 창 아래 턱(발밑 창 틀 — 실기의 아래 문 창)이 사이드 콘솔 위로 보인다
function _ckpitS92Frame() {
  return `<g id="ck-frm-s92">
  <path d="M0 0 H1600 V44 Q800 70 0 44 Z" fill="#141518"/>
  ${_ckFramePair('M150 40 L196 40 L264 ' + (540 + S92_DY) + ' L216 ' + (556 + S92_DY) + ' Z')}   <!-- 문 기둥 — 카울 어깨(y≈420)에 닿는다 -->
  ${_ckFramePair('M0 300 L150 300 L150 316 L0 322 Z', '#1a1c1f')}
  ${_ckFramePair('M60 640 L150 640 L150 900 L138 900 L138 652 L60 652 Z', '#1a1c1f')}
  </g>`;
}
// KA-32 — 평면 유리 여러 장: 가운데 기둥 · 위 눈썹 창 띠(가로대)와 짧은 기둥 둘 · 곧은 문 기둥 · 문의 볼록 창 틀 ·
//   계기판 아래 발밑 창(CHIN) 틀이 좌우 아래 구석에 보인다
function _ckpitKaFrame() {
  return `<g id="ck-frm-ka32">
  <path d="M0 0 H1600 V30 Q800 46 0 30 Z" fill="#141518"/>
  <path d="M230 128 Q800 108 1370 128 L1370 142 Q800 122 230 142 Z" fill="url(#ck-post)"/>
  ${_ckFramePair('M520 20 L540 20 L546 128 L526 130 Z')}
  ${_ckFramePair('M170 20 L214 20 L290 520 L246 530 Z')}
  ${_ckFramePair('M0 210 Q110 190 190 230 L194 252 Q110 214 0 232 Z', '#1a1c1f')}
  ${_ckFramePair('M80 800 L380 800 L384 812 L92 812 L92 900 L80 900 Z', '#1a1c1f')}
  ${_ckFramePair('M380 800 L392 800 L404 900 L392 900 Z', '#1a1c1f')}
  </g>`;
}
// S-92 계기판(eIPP Instrument Panel) — 검은 카울(가운데 혹 · 소화 T 손잡이 자리) · 회색 앞면 · 운용 한계 표지판 · 빛 감지기 · PED/ADJ 손잡이
function _ckpitS92Face() {
  const sc = (x, y) => `<path d="M${x - 3} ${y}H${x + 3}M${x} ${y - 3}V${y + 3}" stroke="#16181a" stroke-width="1.4"/>`;
  return `<!-- S-92 계기판 — 카울 · 앞면 -->
  <path d="M138 900 V600 C138 566 150 546 176 540 C186 538 196 537 208 536 C380 522 520 486 610 478 C626 476 636 475 652 475 H948 C964 475 974 476 990 478 C1080 486 1220 522 1392 536 C1404 537 1414 538 1424 540 C1450 546 1462 566 1462 600 V900 Z" fill="#0d0e10" stroke="#000" stroke-width="2"/>
  <path d="M150 898 V578 C150 567 158 561 172 561 C360 548 560 518 690 514 H728 V480 C728 477 730 475 733 475 H867 C870 475 872 477 872 480 V514 H910 C1040 518 1240 548 1428 561 C1442 561 1450 567 1450 578 V898 Z" fill="url(#ck-s92face)" stroke="#0b0c0e" stroke-width="2"/>
  <path d="M172 561 C360 548 560 518 690 514 H728 V480 M872 480 V514 H910 C1040 518 1240 548 1428 561" fill="none" stroke="#6a6e74" stroke-width="1.2" opacity=".7"/>
  <rect x="478" y="546" width="150" height="22" fill="#f2f2ee" stroke="#222" stroke-width="1"/>
  ${[0, 1, 2, 3].map(i => `<rect x="${483}" y="${550 + i * 4.4}" width="${i === 3 ? 90 : 140}" height="1.8" fill="#5a5c5e"/>`).join('')}
  <circle cx="664" cy="578" r="7" fill="#1b1c1e" stroke="#55595e" stroke-width="1.5"/><circle cx="664" cy="578" r="3" fill="#3a3d41"/>
  <circle cx="932" cy="578" r="7" fill="#1b1c1e" stroke="#55595e" stroke-width="1.5"/><circle cx="932" cy="578" r="3" fill="#3a3d41"/>
  ${[[438, 556], [636, 534], [964, 534], [1162, 556], [700, 566], [900, 566]].map(([x, y]) => sc(x, y)).join('')}
  <rect x="104" y="840" width="48" height="13" rx="2" fill="#bfc3c7" stroke="#222"/><text x="114" y="850" font-size="8" font-family="Arial" font-weight="bold" fill="#222" text-anchor="middle">PED</text><text x="140" y="850" font-size="8" font-family="Arial" font-weight="bold" fill="#222" text-anchor="middle">ADJ</text>
  <rect x="1448" y="840" width="48" height="13" rx="2" fill="#bfc3c7" stroke="#222"/><text x="1460" y="850" font-size="8" font-family="Arial" font-weight="bold" fill="#222" text-anchor="middle">PED</text><text x="1486" y="850" font-size="8" font-family="Arial" font-weight="bold" fill="#222" text-anchor="middle">ADJ</text>`;
}
// S-92 센터 페디스털 몸통(계기판 아래로 이어진다 · 판 그림은 그 위 — s92CkViewHtml) · 양옆 사이드 콘솔 바탕
function _ckpitS92Ped() {
  return `<path d="M600 760 H1000 L1010 900 H590 Z" fill="#2a2c30" stroke="#0b0c0e" stroke-width="2"/>
  <path d="M0 760 H150 L158 900 H0 Z" fill="#1c1e21" stroke="#0b0c0e" stroke-width="2"/><path d="M1600 760 H1450 L1442 900 H1600 Z" fill="#1c1e21" stroke="#0b0c0e" stroke-width="2"/>`;
}
// S-92 DU 베젤(230×285) — OFF 노브 · 위 단추(PFD NAV EICAS HLTH UTIL VIDEO) · 양옆 단추 여섯 · BRT/LUM/CONT · 아래 단추 일곱 · 나사
//   화면(172×226)이 29,29 에 · 라인 셀렉트 키 자리(side 가운데 y · bot 가운데 x) — 63d-s92du.js(창의 베젤 · 키 이름 · 누름)도 이 자리를 쓴다
const S92_BEZ = { w: 230, h: 285, sx: 29, sy: 29, sw: 172, sh: 226, side: [81, 106, 131, 156, 180, 205],
  bot: [46.5, 70.5, 94.5, 118.5, 142.5, 166.5, 190.5], lx: 13, rx: 217, by: 270 };
// S-92 가운데 레이더 DU 베젤(290×252 — 63d-s92du.js S92D_RBEZ) — 가로 화면(260×196 이 15,15 에) · 라인 셀렉트 키 없음 · 아래 레이더 조작 단추 다섯(자리만 · 사진대로 작은 네모)
function _ckpitS92RBez(x, y) {
  let s = `<rect x="${x}" y="${y}" width="290" height="252" rx="5" fill="url(#ck-bez)" stroke="#0c0d0f" stroke-width="2"/><rect x="${x + 12}" y="${y + 12}" width="266" height="202" fill="#050607"/>`;
  for (const bx of [89, 117, 145, 173, 201]) s += `<rect class="s9-rdrbtn" x="${x + bx - 9}" y="${y + 223}" width="18" height="14" rx="2" fill="#2a2d31" stroke="#121416"/>`;
  s += `<text class="s9-rdrchart" x="${x + 89}" y="${y + 231.5}" font-size="4.2" font-family="Arial" font-weight="bold" fill="${typeof rdr !== 'undefined' && rdr.chart ? '#5dff7e' : '#d9dcdf'}" text-anchor="middle">CHART</text>`;
  // RB2~5 — RANGE · MODE · GAIN · TX(지금 값 · 63d-s92du.js s92RdrLbl — 바뀌면 s92RdrLblSync 가 고친다)
  [117, 145, 173, 201].forEach((bx, i) => { s += `<text class="s9-rdrlbl" data-i="${i + 2}" x="${x + bx}" y="${y + 231.5}" font-size="4.2" font-family="Arial" font-weight="bold" fill="#d9dcdf" text-anchor="middle">${typeof s92RdrLbl === 'function' ? s92RdrLbl(i + 2) : ''}</text>`; });
  s += `<text x="${x + 145}" y="${y + 246}" font-size="5" font-family="Arial" font-weight="bold" fill="#d9dcdf" text-anchor="middle">RADAR</text>`;
  for (const [sx, sy] of [[x + 6, y + 6], [x + 284, y + 6], [x + 6, y + 246], [x + 284, y + 246]]) s += `<path d="M${sx - 2.5} ${sy}H${sx + 2.5}M${sx} ${sy - 2.5}V${sy + 2.5}" stroke="#0d0e10" stroke-width="1.2"/>`;
  return s;
}
function _ckpitS92Bez(x, y) {
  const T = (tx, ty, t, fs = 5) => `<text x="${tx}" y="${ty}" font-size="${fs}" font-family="Arial" font-weight="bold" fill="#d9dcdf" text-anchor="middle">${t}</text>`;
  let s = `<rect x="${x}" y="${y}" width="230" height="285" rx="5" fill="url(#ck-bez)" stroke="#0c0d0f" stroke-width="2"/><rect x="${x + 27}" y="${y + 27}" width="176" height="230" fill="#050607"/>`;
  s += `<circle cx="${x + 13}" cy="${y + 13}" r="5.5" fill="#1a1c1e" stroke="#6a6e74"/>` + T(x + 24, y + 15, 'OFF', 4.4);
  ['PFD', 'NAV', 'EICAS', 'HLTH', 'UTIL', 'VIDEO'].forEach((t, i) => { s += `<rect x="${x + 42 + i * 26}" y="${y + 7}" width="20" height="9" rx="1.5" fill="#2a2d31" stroke="#5a5e63" stroke-width=".8"/>` + T(x + 52 + i * 26, y + 13.6, t, 4.2); });
  for (const sy of S92_BEZ.side) { const yy = y + sy - 3.5; s += `<path d="M${x + 20} ${y + sy}H${x + 27}M${x + 203} ${y + sy}H${x + 210}" stroke="#d9dcdf" stroke-width=".7"/><rect x="${x + 7}" y="${yy}" width="12" height="7" rx="1.5" fill="#3a3e43" stroke="#16181a"/><rect x="${x + 211}" y="${yy}" width="12" height="7" rx="1.5" fill="#3a3e43" stroke="#16181a"/>`; }
  s += T(x + 217, y + 36, 'BRT', 4.2) + T(x + 13, y + 236, 'LUM', 4.2) + T(x + 217, y + 236, 'CONT', 4.2);
  for (const [bx, by] of [[x + 217, y + 44], [x + 217, y + 52], [x + 13, y + 244], [x + 13, y + 252], [x + 217, y + 244], [x + 217, y + 252]]) s += `<rect x="${bx - 4}" y="${by - 3}" width="8" height="6" rx="1" fill="#3a3e43" stroke="#16181a"/>`;
  for (const bx of S92_BEZ.bot) s += `<rect x="${x + bx - 6.5}" y="${y + 266}" width="13" height="8" rx="1.5" fill="#3a3e43" stroke="#16181a"/>`;
  for (const [sx, sy] of [[x + 6, y + 278], [x + 224, y + 278], [x + 224, y + 7]]) s += `<path d="M${sx - 2.5} ${sy}H${sx + 2.5}M${sx} ${sy - 2.5}V${sy + 2.5}" stroke="#0d0e10" stroke-width="1.2"/>`;
  return s;
}
// 팬더 조종석 틀 — 계기판(CKPIT_SCR[0]) 윗변에서 양옆 화면 끝으로 오르는 차양 날개 · 앞유리 옆 기둥(날개에 닿는다) · 계기판 위 차양 띠
function _ckpitPanFrame() {
  const s = CKPIT_SCR[0], L = s.x - 14, R = s.x + s.w + 14, T = s.y - 12, edgeY = T - 170, th = 26;
  const wingY = x => T + (edgeY - T) * (L - x) / L;   // 왼쪽 날개 윗변(오른쪽은 좌우 대칭)
  const px = 200, py = wingY(px);
  return `<!-- 차양 날개(좌 · 우) — 계기판 윗변에서 화면 끝으로 -->
  <path d="M${L} ${T} L0 ${edgeY} V${edgeY + th} L${L} ${T + th + 4} Z" fill="url(#ck-hood)" stroke="#0a0b0c" stroke-width="2"/>
  <path d="M${R} ${T} L1600 ${edgeY} V${edgeY + th} L${R} ${T + th + 4} Z" fill="url(#ck-hood)" stroke="#0a0b0c" stroke-width="2"/>
  <!-- 계기판 위 차양 띠 -->
  <path d="M${L - 6} ${T + 4} Q800 ${T - 30} ${R + 6} ${T + 4} L${R} ${T + 16} H${L} Z" fill="url(#ck-hood)" stroke="#0a0b0c" stroke-width="2"/>
  <!-- 앞유리 옆 기둥 — 날개에 닿아 끝난다 -->
  <path d="M0 150 L0 250 L${px - 50} ${wingY(px - 50).toFixed(0)} L${px} ${py.toFixed(0)} Z" fill="url(#ck-post)"/>
  <path d="M1600 150 L1600 250 L${1600 - px + 50} ${wingY(px - 50).toFixed(0)} L${1600 - px} ${py.toFixed(0)} Z" fill="url(#ck-post)"/>`;
}
function _ckpitEl() {
  let el = document.getElementById('sim-ckpit');
  if (el) return el;
  const d3 = document.getElementById('map3d');
  if (!d3) return null;
  el = document.createElement('div');
  el.id = 'sim-ckpit'; el.setAttribute('aria-hidden', 'true');
  const pct = (x, y, w, h) => `left:${(x / 16).toFixed(3)}%;top:${(y / 9).toFixed(3)}%;width:${(w / 16).toFixed(3)}%;height:${(h / 9).toFixed(3)}%`;
  el.innerHTML = _ckpitSvg() + _ckHeelsSvg() + CKPIT_SCR.map((s, i) => s.du
    ? `<canvas class="ck-scr" data-i="${i}" data-du="${s.du}" data-no-fcp="1" data-act="ckS92Du" data-arg='["${s.du}"]' title="${s.du === CKPIT_S92RDR ? 'RADAR' : 'DU ' + s.du.slice(2)} — 눌러 크게(${s.du === 'du5' ? 'PFD' : 'SYSTEM'} 팝아웃 · 베젤 키째)" style="${pct(s.x, s.y, s.w, s.h)}"></canvas>`
    : CKPIT_DUAL && (s.k === 'sys' || s.k === 'sysL')
    ? `<canvas class="ck-scr" data-i="${i}" data-no-fcp="1" data-act="ckSideTap" data-arg='["${s.k === 'sysL' ? 'L' : 'R'}","sysp"]' title="${s.k === 'sysL' ? 'MFD1 — 왼쪽 CDU 가 고른 화면' : 'MFD2 — 오른쪽(기장석) CDU 가 고른 화면'} · 눌러 그쪽 CDU 로 · 크게(SYSTEM 팝아웃)" style="${pct(s.x, s.y, s.w, s.h)}"></canvas>`
    : `<canvas class="ck-scr${s.k === 's92G' ? ' ck-tr' : ''}" data-i="${i}" data-no-fcp="1" data-act="toggleConsolePop" data-arg='["${CKPIT_SCR_POP[s.k]}"]' title="${CKPIT_POP[CKPIT_SCR_POP[s.k]]} — 눌러 크게(팝아웃)${CKPIT_KUH && s.k === 'pfd' ? ' · 아래 띠는 소프트키(누르면 그 키)' : ''}" style="${pct(s.x, s.y, s.w, s.h)}"></canvas>`).join('') +
    _ckpitS92Keys(pct) +
    (CKPIT_KUH && typeof kuhPanelHtml === 'function' ? kuhPanelHtml(pct) : '') +
    Object.entries(CKPIT_CON).map(([k, c]) =>
      `<div class="ck-con" id="ck-mini-${k}" data-act="toggleConsolePop" data-arg='["${k}"]' title="${c.name} — 눌러 크게(팝아웃)" style="${pct(c.x, c.y, c.w, c.h)}"></div>`).join('') +
    (!acScrOk('cdu') ? '' : CKPIT_DUAL
    ? `<div class="ck-con ck-cdu" id="ck-mini-cdu" data-act="ckSideTap" data-arg='["R","cdu"]' title="오른쪽(기장석) CDU — MFD2 화면을 고른다 · 눌러 크게(팝아웃)" style="${pct(CKPIT_CDU.x, CKPIT_CDU.y, CKPIT_CDU.w, CKPIT_CDU.h)}"></div>` +
      `<div class="ck-con ck-cdu" id="ck-mini-cduL" data-act="ckSideTap" data-arg='["L","cdu"]' title="왼쪽 CDU — MFD1 화면을 고른다 · 눌러 그쪽 CDU 로 · 크게(팝아웃)" style="${pct(CKPIT_CDU_L.x, CKPIT_CDU_L.y, CKPIT_CDU_L.w, CKPIT_CDU_L.h)}"></div>`
    : `<div class="ck-con" id="ck-mini-cdu" data-act="toggleConsolePop" data-arg='["cdu"]' title="CDU — 눌러 크게(팝아웃)" style="${pct(CKPIT_CDU.x, CKPIT_CDU.y, CKPIT_CDU.w, CKPIT_CDU.h)}"></div>`) +
    ((CKPIT_SCR[0].k === 'cnG' && typeof cnYokeSvgCk === 'function') ? cnYokeSvgCk() : '') +
    (acIs('s92') && typeof s92CkViewHtml === 'function' ? Object.entries(CKPIT_S92V).map(([k, c]) => s92CkViewHtml(k, pct(c.x, c.y, c.w, c.h))).join('') : '');
  d3.appendChild(el);
  return el;
}
// 지금 보여야 하나 — 기수와 같은 조건(SIM 1인칭 · 3D 가 떠 있음) + 버튼
function ckpitWanted() {
  return ckpitOn && _ckFirst() && !!_ml3d && _map3dShown();
}
// 보이기·감추기와 시야 둘러보기 이동(heli3dNoseSync 가 매 프레임 부른다)
function ckpitSync(tf) {
  const want = ckpitWanted();
  if (!want && ckCduCur !== 'R') ckCduSide('R');   // 창 모드 — 기장석(오른쪽 CDU · MFD2)
  if (ckConPop && !_ck3dVisible()) { ckConPop = null; _ckPopSync(); try { applyPanels(); syncCduOverlay(); } catch (e) { _swallow(e); } }
  _ckPopSync();
  const el = want ? _ckpitEl() : document.getElementById('sim-ckpit');
  const b = document.getElementById('ckpit-btn');
  if (b) {
    const sim = ((typeof simModeOn !== 'undefined') && simModeOn) || ckCamOn();
    if (b.classList.contains('show') !== sim) b.classList.toggle('show', sim);
    if (b.classList.contains('on') !== ckpitOn) { b.classList.toggle('on', ckpitOn); }
    const t = ckpitOn ? '조종석 ON' : '조종석 OFF';
    if (b.textContent !== t) b.textContent = t;
    const op = document.getElementById('ckpit-op');               // 투명도 −/+ — 조종석이 켜져 있을 때
    if (op && op.classList.contains('show') !== (sim && ckpitOn)) op.classList.toggle('show', sim && ckpitOn);
  }
  const d3 = document.getElementById('map3d');
  if (d3 && d3.classList.contains('ckpit-on') !== want) d3.classList.toggle('ckpit-on', want);
  if (!el) return;
  if (el.classList.contains('show') !== want) {
    el.classList.toggle('show', want);
    if (want) { ckpitDraw(); _ckOpApply(); _ckCduSnapInit(); }
    try { applyPanels(); } catch (e) { _swallow(e); }    // 작은 콘솔을 조종석에 들이고 내보낸다(07-sim.js hostOf)
    try { syncCduOverlay(); } catch (e) { _swallow(e); } // CDU 도 하부 콘솔 오른쪽으로(3D 단독에서)
  }
  if (want && tf != null && el.style.transform !== tf) el.style.transform = tf;
  if (want) { _ckWipeSync(); _ckHeelsSync(); }
  // 작은 CDU 를 줄이는 배율(index.html .ck-con > #cdu-ov.ck-in) — 칸 너비 / CDU 제 너비(354)
  if (want) {
    for (const id of ['ck-mini-cdu', 'ck-mini-cduL']) {
      const m = document.getElementById(id);
      if (m && m.clientWidth > 0) { const k = (m.clientWidth / 354).toFixed(4); if (m.style.getPropertyValue('--ckk') !== k) { m.style.setProperty('--ckk', k); try { scaleCdu(); } catch (e) { _swallow(e); } } }
    }
  }
  if (ckConPop) { _ckLayer(); _ckPopFit(); }               // 창 크기가 바뀌어도 팝아웃을 3D 화면에 맞춘다
}
// MFD 화면 그리기 — 1초에 열 번(PFD 창·계통 창과 따로 그린다)
function ckpitDraw() {
  const el = document.getElementById('sim-ckpit');
  if (!el || !el.classList.contains('show')) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  _ckCduSnapHdr();   // 남긴 CDU 그림의 CNS 막대
  el.querySelectorAll('canvas.ck-scr').forEach(c => {
    const s = CKPIT_SCR[+c.dataset.i];
    const cw = c.clientWidth, ch = c.clientHeight;
    if (!(cw > 4 && ch > 4)) return;
    // 칸이 작으면 큰 크기로 그려 줄여 보인다(글자가 겹치지 않게 · 07-sim.js PFD_OV_MINW 와 같은 생각) · REV 통합모드 PFD · MFD 는 EIS 칸이 들어가게 더 크게(같은 크기)
    const k = Math.max(dpr, (_ckRevMan(s.side) ? 600 : s.k === 'pfd' ? 420 : s.k === 'b206' ? 1000 : s.k === 'pan' ? 1200 : s.k === 'ka32' ? 1400 : s.k === 's92G' ? 1800 : s.k === 'cnG' ? 1600 : CKPIT_CN_PAGE[s.k] ? (s.w < 100 ? 400 : 1000) : 520) / cw);
    const W = Math.round(cw * k), H = Math.round(ch * k);
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    try {
      // 흰수리 MFD 고장 · 여럿 고장(36l-kuhsys5.js) — 꺼진 화면은 검게(이름만 어둡게)
      const dead = CKPIT_KUH ? appHookPipe('ckScrDead', '', s) : '';
      if (dead) { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#2a2f38'; g.font = `bold ${Math.round(H * 0.08)}px Arial`; g.textAlign = 'center'; g.fillText(dead, W / 2, H / 2); return; }
      if (s.k === 'b206') { if (typeof b206DrawTo === 'function') b206DrawTo(c); }
      else if (s.k === 'ka32') { if (typeof ka32DrawTo === 'function') ka32DrawTo(c); }
      else if (s.k === 's92G') { if (typeof s92GlareDraw === 'function') s92GlareDraw(c); }   // S-92 차양(63-s92.js)
      else if (s.k === 'pan') { if (typeof pantherDrawWide === 'function') pantherDrawWide(c); else if (typeof pantherDrawTo === 'function') pantherDrawTo(c); }   // 칸에 가득(좌 · 가운데 · 우 묶음을 펼친다)
      else if (CKPIT_CN_PAGE[s.k]) { if (typeof cnDrawTo === 'function') cnDrawTo(c, CKPIT_CN_PAGE[s.k], s.k !== 'cnP' && s.w >= 100); }   // 판 칸은 칸에 꽉 차게(늘여) · 페데스탈 · 작은 칸은 비율대로
      else if (s.du) { if (typeof s92DuPaint === 'function') { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); s92DuPaint(g, c, 0, 0, W, H, s.du, false); } }   // S-92 DU 다섯 — 저마다 제 화면(63d-s92du.js)
      else if (s.k === 'pfd') { if (CKPIT_KUH) _ckKuhPfd(c, W, H, s.side); else drawPfdTo(c); }
      else if (s.k === 'map') { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); ckMapDraw(g, 0, 0, W, H); }
      else if (s.k === 'sys' || s.k === 'sysL') {   // MFD1 · MFD2 — 그쪽 CDU 가 고른 화면(18-system.js sysSideUse)
        const draw = () => _ckSysMfd(c, W, H, s.side);
        if (CKPIT_DUAL && typeof sysSideUse === 'function') sysSideUse(s.k === 'sysL' ? 'L' : 'R', draw); else draw();
      }
      else if (typeof sysDrawTo === 'function') sysDrawTo(c, s.k);
    } catch (e) { _swallow(e); }
  });
  if (CKPIT_KUH && typeof kuhPanelDraw === 'function') kuhPanelDraw(el);   // 흰수리 계기판 계기(MWP · ISI · EGPWS · FCP · 시계 · PIP · 점화)
}
// MFD 한 칸 — 지금 SYSTEM 상태(그쪽 MFD 것으로 바꿔 둔 채 부른다)대로 · Map 이면 큰 칸에 움직이는 지도 · HOIST CAM
// 흰수리 PFD — 위는 PFD(제 캔버스에 그려 옮긴다) · 아래 띠는 소프트키 12칸(07b pfdSkDrawTo · PC PFD 와 같은 SK_MENUS)
const CK_SK_H = 0.13;   // 화면 높이에 대한 소프트키 띠 비율
// 그 쪽 MWP REV 통합모드 — PFD · MFD 가 같은 통합화면(PFD + 대체 모드 EIS · 아래 소프트키 띠까지 · 누름도 같다)
function _ckRevMan(side) { try { return !!side && typeof mfdRevManual === 'function' && mfdRevManual(side); } catch (e) { return false; } }
function _ckKuhPfd(c, W, H, side) {
  // 조종석 화면은 FCP 가 없다(noFcp) — 없으면 PFD 팝아웃 동안 PFD 창 FCP(보이는 ctrl-bar) 높이만큼 계기를 줄여 이 칸이 거의 검게 보였다
  //   (본 PFD 의 누름 자리 · 소프트키 자리도 이 그림으로 덮어쓰지 않는다)
  const sh = Math.round(H * CK_SK_H), off = c._pfdOff || (c._pfdOff = Object.assign(document.createElement('canvas'), { _ckPfdOff: true }));
  off.dataset.noFcp = '1';
  if (off.width !== W || off.height !== H - sh) { off.width = W; off.height = H - sh; }
  pfdRevAs(side || null, () => drawPfdTo(off));
  const g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.drawImage(off, 0, 0);
  pfdSkDrawTo(g, 0, H - sh, W, sh);
}
// 소프트키 누름 — 띠 안이면 그 칸(pfdSkPress) · 띠 위는 그대로 PFD 팝아웃(data-act toggleConsolePop)
//   REV 통합모드 MFD 도 PFD 와 같은 띠(띠 위는 그대로 ckSideTap)
function _ckSkHit(ev) {
  const c = ev.target;
  if (!CKPIT_KUH || !c || !c.classList || !c.classList.contains('ck-scr')) return null;
  const s = CKPIT_SCR[+c.dataset.i], r = c.getBoundingClientRect();
  if (!s || !(s.k === 'pfd' || ((s.k === 'sys' || s.k === 'sysL') && _ckRevMan(s.side))) || !(r.width > 0 && r.height > 0)) return null;
  const fx = (ev.clientX - r.left) / r.width, fy = (ev.clientY - r.top) / r.height;
  return fy >= 1 - CK_SK_H && fy <= 1 && fx >= 0 && fx <= 1 ? { i: Math.min(11, Math.floor(fx * 12)) } : null;
}
panelHitReg(_ckSkHit, h => { pfdSkPress(h.i); ckpitDraw(); });
function _ckSysMfd(c, W, H, side) {
  if (_ckRevMan(side)) { _ckKuhPfd(c, W, H, side); return; }   // REV 통합모드 — PFD 와 똑같이(소프트키 띠까지)
  const pg = typeof sysPage !== 'undefined' ? sysPage : 'asys_fuel';
  if (typeof sysDrawTo === 'function') sysDrawTo(c, pg);
  const full = typeof sysLayout === 'undefined' || sysLayout !== 'HALF';   // HALF(반쪽 둘)에는 큰 칸 지도 · 영상을 얹지 않는다
  if (pg === 'map' && full) {                         // SYSTEM 창과 같은 자리(큰 칸 안쪽 227,49 · 766×574)
    const g = c.getContext('2d'), kk = Math.min(W / SYS_W, H / SYS_H);
    const ox = (W - SYS_W * kk) / 2, oy = (H - SYS_H * kk) / 2;
    g.setTransform(1, 0, 0, 1, 0, 0);
    ckMapDraw(g, ox + sysBigX(227) * kk, oy + 49 * kk, 766 * kk, 574 * kk);
  }
  // HOIST CAM(24-sar.js) — Video 의 Channel HOIST 면 같은 큰 칸에 호이스트 붐 아래 영상
  if (full && pg === 'asys_video' && typeof videoCfg !== 'undefined' && videoCfg.ch === 'HOIST' && typeof sarHoistCamDrawTo === 'function') {
    const g = c.getContext('2d'), kk = Math.min(W / SYS_W, H / SYS_H);
    const ox = (W - SYS_W * kk) / 2, oy = (H - SYS_H * kk) / 2;
    g.setTransform(1, 0, 0, 1, 0, 0);
    sarHoistCamDrawTo(g, ox + sysBigX(227) * kk, oy + 49 * kk, 766 * kk, 574 * kk);
  }
}
// ── MFD 움직이는 지도(기수 위) ── 2D 지도에서 쓰는 바탕(위성 · OSM)을 그대로 받아(같은 타일 주소) 캔버스에 돌려 그린다.
// 축척은 2D 지도 확대 단계보다 한 단계 넓게(7~14). 비행계획(마젠타 · 활성 구간 굵게) · 거리 고리 · 내 헬기.
// (MFD 지도가 초록 · 검은 단색으로만 보이던 것 —
//  ① 2D 지도(Leaflet)가 받은 타일은 서비스 워커(sw.js)에 '불투명(opaque)' 응답으로 남는데, 여기서 crossOrigin 으로
//     같은 주소를 부르면 그 불투명 응답을 받아 그림이 실패했다. 픽셀을 읽지 않으므로 crossOrigin 을 쓰지 않는다.
//  ② 한 번 실패한 타일은 다시 받지 않아 그 칸이 영영 비었다 — 실패하면 잠시 뒤 다시 받는다.
//  ③ 받는 동안은 한 단계 넓은(이미 받은) 타일을 늘려 메운다 — 단색 바탕만 보이지 않게)
const _ckTiles = new Map();
const CK_TILE_RETRY_MS = 4000;
// cors — 다른 그림(팬더 계기판 등)에 얹어 그 캔버스의 픽셀을 읽어야 할 때: CORS 로 받는다(그냥 받은 남의 그림을 그리면 캔버스가
//   '오염'되어 getImageData 가 막힌다). 위성은 3D 지도 · 미리 받기와 같은 주소(?blankTile=false — 서비스 워커가 CORS 응답을 담아 둔다)
function _ckTileUrl(sat, z, x, y, cors) {
  return sat ? `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}${cors ? '?blankTile=false' : ''}`
             : `https://${'abc'[(x + y) % 3]}.tile.openstreetmap.org/${z}/${x}/${y}.png${cors ? '?cors=1' : ''}`;
}
function _ckTileSat() { return !(typeof osmLayer !== 'undefined' && typeof leafMap !== 'undefined' && leafMap && leafMap.hasLayer(osmLayer)); }
// 받아 둔 그림만(새로 부르지 않는다) — 넓은 단계로 메울 때
function _ckTileHave(z, x, y, cors) {
  const n = 1 << z; x = ((x % n) + n) % n;
  const im = _ckTiles.get(`${cors ? 'c' : ''}${_ckTileSat() ? 's' : 'o'}/${z}/${x}/${y}`);
  return im && im.complete && im.naturalWidth > 0 ? im : null;
}
function _ckTile(z, x, y, cors) {
  const n = 1 << z; x = ((x % n) + n) % n;
  if (y < 0 || y >= n) return null;
  const sat = _ckTileSat();
  const key = `${cors ? 'c' : ''}${sat ? 's' : 'o'}/${z}/${x}/${y}`;
  let im = _ckTiles.get(key);
  if (im && im._ckFail && performance.now() - im._ckFail > CK_TILE_RETRY_MS) { _ckTiles.delete(key); im = null; }   // 실패 — 잠시 뒤 다시
  if (!im) {
    im = new Image();
    if (cors) im.crossOrigin = 'anonymous';
    im.onerror = () => { im._ckFail = performance.now(); };
    im.src = _ckTileUrl(sat, z, x, y, cors);
    _ckTiles.set(key, im);
    if (_ckTiles.size > 400) _ckTiles.delete(_ckTiles.keys().next().value);
  } else { _ckTiles.delete(key); _ckTiles.set(key, im); }   // 쓰는 타일은 뒤로(먼저 지워지지 않게)
  return im.complete && im.naturalWidth > 0 ? im : null;
}
function _ckWorld(lat, lon, z) {
  const s = 256 * Math.pow(2, z), r = lat * D2R;
  return [(lon + 180) / 360 * s, (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * s];
}
function ckMapDraw(g, x, y, w, h, opt = {}) {
  const cors = !!opt.cors;   // 다른 그림에 얹을 때(팬더 계기판) — 캔버스가 오염되지 않게 CORS 로 받은 타일만
  if (!(w > 4 && h > 4)) return;
  let z = 11;
  try { const z0 = Math.round(leafMap.getZoom()) - 1; if (Number.isFinite(z0)) z = clamp(z0, 7, 14); } catch (e) { _swallow(e); }   // 지도가 아직 없으면 11
  if (!Number.isFinite(S.lat) || !Number.isFinite(S.lon)) return;
  const hdg = (Number(S.hdg) || 0) * D2R, ca = Math.cos(-hdg), sa = Math.sin(-hdg);
  const cx = x + w / 2, cy = y + h * 0.66;
  const [ax, ay] = _ckWorld(S.lat, S.lon, z);
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = '#0b1f14'; g.fillRect(x, y, w, h);
  // 바탕 타일 — 내 자리를 축으로 기수 방향이 위로 오게 돌린다
  g.save(); g.translate(cx, cy); g.rotate(-hdg);
  const R = Math.hypot(w, h), t0x = Math.floor((ax - R) / 256), t1x = Math.floor((ax + R) / 256);
  const t0y = Math.floor((ay - R) / 256), t1y = Math.floor((ay + R) / 256);
  for (let ty = t0y; ty <= t1y; ty++) for (let tx = t0x; tx <= t1x; tx++) {
    const im = _ckTile(z, tx, ty, cors);
    if (im) { g.drawImage(im, tx * 256 - ax, ty * 256 - ay, 256.5, 256.5); continue; }
    // 아직 없으면 — 받아 둔 넓은 단계(1~3 단계 위)의 그 자리를 늘려 메운다
    for (let d = 1; d <= 3 && z - d >= 0; d++) {
      const f = 1 << d, px = Math.floor(tx / f), py = Math.floor(ty / f), pim = _ckTileHave(z - d, px, py, cors);
      if (!pim) continue;
      const s = 256 / f, sx = (tx - px * f) * s, sy = (ty - py * f) * s;
      g.drawImage(pim, sx, sy, s, s, tx * 256 - ax, ty * 256 - ay, 256.5, 256.5);
      break;
    }
  }
  g.restore();
  g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x, y, w, h);
  const P = (lat, lon) => { const [px, py] = _ckWorld(lat, lon, z), dx = px - ax, dy = py - ay; return [cx + dx * ca - dy * sa, cy + dx * sa + dy * ca]; };
  // 거리 고리 — 화면 높이의 절반쯤에 맞춘 둥근 NM
  const mpp = 156543.03 * Math.cos(S.lat * D2R) / Math.pow(2, z), pxNm = NM2M / mpp;
  // 고리는 지도 창 안에 — 짧은 변(가로 · 아래로 남은 높이) 안에서 가장 큰 둥근 NM(좁고 긴 창에서 고리가 창 밖으로 나갔다)
  const rmax = Math.min(w * 0.46, h * 0.32), NMS = [0.5, 1, 2, 5, 10, 20, 40, 80];
  const nm = NMS.slice().reverse().find(v => v * pxNm <= rmax) || 0.5, rr = Math.min(nm * pxNm, rmax);
  g.beginPath(); g.rect(x, y, w, h); g.clip();   // (겹그림도 창 안에만 — 처음 자른 것을 잃는 브라우저가 있어 한 번 더)
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1.2; g.setLineDash([5, 5]);
  g.beginPath(); g.arc(cx, cy, rr, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
  const fs = Math.max(10, Math.min(h, w * 1.1) * 0.045);   // 좁은 창(SYSTEM 반쪽)에서 글이 너무 크지 않게
  g.font = `bold ${fs}px Arial`; g.fillStyle = '#fff'; g.textAlign = 'left';
  g.fillText(`${nm} NM`, x + 6, y + h - 6);   // 고리 거리는 왼쪽 아래 구석에(고리 위에 두면 돌아가는 방위 숫자와 겹쳤다)
  // 고리 위 방위 눈금(30° 마다 · N 은 노랑)
  for (let b = 0; b < 360; b += 30) {
    const a = (b * D2R) - hdg, ex = cx + Math.sin(a) * rr, ey = cy - Math.cos(a) * rr;
    g.fillStyle = b === 0 ? '#ffe14a' : '#cfe'; g.textAlign = 'center';
    g.fillText(b === 0 ? 'N' : String(b / 10), ex, ey - 4);
  }
  // 비행계획
  const wps = (S.wps || []).filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lon));
  if (wps.length) {
    const pts = wps.map(p => P(p.lat, p.lon));
    const line = ll => { g.beginPath(); ll.forEach(([la, lo], i) => { const [px, py] = P(la, lo); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke(); };
    g.strokeStyle = '#ff40ff'; g.lineWidth = 2; line(fplPathPts(wps));   // 아크 다리는 원호로(MAP 과 같은 길)
    const ai = S.awp;
    if (ai > 0 && ai < pts.length) { g.lineWidth = 4; line(fplLegPts(wps, ai)); }
    g.font = `bold ${fs * 0.9}px Arial`; g.textAlign = 'left';
    pts.forEach(([px, py], i) => {
      g.fillStyle = i === ai ? '#ff40ff' : '#fff';
      g.beginPath(); g.moveTo(px, py - 5); g.lineTo(px + 5, py); g.lineTo(px, py + 5); g.lineTo(px - 5, py); g.closePath(); g.fill();
      const id = wps[i].ident || wps[i].name || '';
      if (id) g.fillText(String(id).slice(0, 7), px + 7, py - 6);
    });
  }
  // 지도 포인터 · 사용자 지점 · SAR 패턴 · 평행 항로 · VSD 인셋(55b-fplx.js · 55c-vsd.js)
  appHookRun('ckMap', g, { x, y, w, h, P, pxNm, cx, cy, hdg, fs, z });
  // 내 기체(가운데 · 기수 위) — 고정익(CN-235)은 비행기 모양 · 헬기는 화살촉 + 로터 원
  g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1;
  if (acFixedWing()) {
    g.beginPath(); g.moveTo(cx, cy - 11); g.lineTo(cx + 1.6, cy - 4); g.lineTo(cx + 11, cy - 1); g.lineTo(cx + 11, cy + 1.5); g.lineTo(cx + 1.6, cy + 1);
    g.lineTo(cx + 1.2, cy + 7); g.lineTo(cx + 5, cy + 9); g.lineTo(cx + 5, cy + 11); g.lineTo(cx, cy + 10); g.lineTo(cx - 5, cy + 11); g.lineTo(cx - 5, cy + 9);
    g.lineTo(cx - 1.2, cy + 7); g.lineTo(cx - 1.6, cy + 1); g.lineTo(cx - 11, cy + 1.5); g.lineTo(cx - 11, cy - 1); g.lineTo(cx - 1.6, cy - 4); g.closePath(); g.fill(); g.stroke();
  } else {
    g.beginPath(); g.moveTo(cx, cy - 11); g.lineTo(cx + 7, cy + 8); g.lineTo(cx, cy + 4); g.lineTo(cx - 7, cy + 8); g.closePath(); g.fill(); g.stroke();
    g.save(); g.setLineDash([2, 2]); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(cx, cy - 1, 10, 0, Math.PI * 2); g.stroke(); g.restore();
  }
  // 위 가운데 방위 상자
  const ht = `${String(Math.round(normA(Number(S.hdg) || 0)) || 360).padStart(3, '0')}°`;
  g.font = `bold ${fs * 1.1}px Arial`; g.textAlign = 'center';
  const bw = g.measureText(ht).width + 12;
  g.fillStyle = '#000'; g.fillRect(cx - bw / 2, y + 4, bw, fs * 1.5);
  g.strokeStyle = '#fff'; g.strokeRect(cx - bw / 2 + 0.5, y + 4.5, bw - 1, fs * 1.5 - 1);
  g.fillStyle = '#fff'; g.fillText(ht, cx, y + 4 + fs * 1.15);
  g.font = `bold ${fs * 0.85}px Arial`; g.textAlign = 'left'; g.fillStyle = '#2fe0e0';
  g.fillText('MAP', x + 6, y + fs * 1.2);
  g.restore();
}
// PFD 팝아웃 — FCP(오른쪽 칸) 아래 남는 자리에 2D 지도(MAP 창 · 07-sim.js applyPanels 가 #map-wrap 을 이 칸에 넣는다).
// 비행 중 내 위치 · 방향을 한눈에. (캔버스로 그리면 iPad Safari 의 캔버스 메모리 한도에 걸려 검게 비는 일이 있어 지도 창을 쓴다)
let _ckMapSz = '', _ckMwSz = '';
function ckPopMapSync() {
  // 지도 창(#map-wrap)이 팝아웃 · FCP 아래 칸으로 옮겨져 크기가 바뀌면 지도를 다시 맞춘다(안 하면 타일이 비어 검게 남는다)
  try {
    const mw = document.getElementById('map-wrap');
    if (mw && ckConPop && mw.closest('#ck-pop-host')) {
      const z = `${mw.clientWidth}x${mw.clientHeight}`;
      if (z !== _ckMwSz && mw.clientWidth > 0) { _ckMwSz = z; leafMap.invalidateSize(); }
    } else _ckMwSz = '';
  } catch (e) { _swallow(e); }
  const m = document.getElementById('ck-pop-mapslot');
  if (!m) return;
  const host = document.getElementById('ck-pop-host'), pw = document.getElementById('pfd-wrap');
  const bar = pw && pw.querySelector('.ctrl-bar');
  const on = ckConPop === 'pfd' && _ck3dVisible() && !!host && !!bar && pw.parentElement === host && pw.classList.contains('fcp-side');
  let st = null;
  if (on) {
    const top = bar.offsetHeight + 2, h = host.clientHeight - top;
    if (h > 80) st = { left: bar.offsetLeft, top, width: bar.offsetWidth, height: h };
  }
  if (m.classList.contains('show') !== !!st) m.classList.toggle('show', !!st);
  if (!st) { _ckMapSz = ''; return; }
  for (const k of ['left', 'top', 'width', 'height']) { const v = st[k] + 'px'; if (m.style[k] !== v) m.style[k] = v; }
  const sz = `${st.width}x${st.height}`;
  if (sz !== _ckMapSz && m.querySelector('#map-wrap')) { _ckMapSz = sz; try { leafMap.invalidateSize(); } catch (e) { _swallow(e); } }
}
frameOn('ckpit', () => {
  try { ckpitDraw(); _ckWipeSync(); } catch (e) { _swallow(e); }
  try { ckPopMapSync(); } catch (e) { _swallow(e); }
  // PFD 팝아웃 — 창으로 옮겨진 뒤 크기가 바뀌면 계기 캔버스를 다시 맞춘다(안 하면 옛 크기로 그려 HSI 아래가 잘린다)
  try {
    const pw = document.getElementById('pfd-wrap');
    if (pw && pw.closest('#ck-pop-host') && pw.clientHeight > 40) {
      const c = document.getElementById('pfd');
      if (c && (c.height !== pw.clientHeight || c.width !== pfdCanvasW())) { resizePFD(); drawPFD(); }
    }
  } catch (e) { _swallow(e); }
  // Cockpit Mode — 비행이 멈춰 있으면 지도가 카메라를 다시 놓지 않는다(updateAcOnMap 이 안 불린다). 여기서 조종석 시야를 붙든다
  try { if (ckCamOn() && !S.running && _ml3d) _follow3d(); } catch (e) { _swallow(e); }
}, 10); // 그림만(단순화 23 — 한 그림 박자 · 창이 숨으면 쉰다)
// 3D 화면이 사라졌는데(SIM 끔 · 다른 창으로) 팝아웃이 남아 있으면 닫는다 — 빈 팝아웃 칸이 다른 창 위를 덮어
// 검게 보이고 누를 수 없던 일을 막는다(1인칭 카메라가 멈추면 ckpitSync 가 불리지 않는다)
frameOn('ckLayer', () => {
  try {
    const L = document.getElementById('ck-layer');
    const vis = _ck3dVisible();
    if (L && L.classList.contains('ck-off') !== !vis) L.classList.toggle('ck-off', !vis);
    if (ckConPop && !vis) { ckConPop = null; _ckPopSync(); applyPanels(); try { syncCduOverlay(); } catch (e) { _swallow(e); } }
  } catch (e) { _swallow(e); }
}, 2); // 그림만(단순화 23 — 한 그림 박자 · 창이 숨으면 쉰다)
// 와이퍼 — 상부 콘솔 WINDSLD WIPER(17-upper.js 'wiper': WASH · OFF · LOW · HI)를 따라 움직인다.
// 스위치를 돌리는 즉시(ovhdOn) · 조종석이 보일 때마다(ckpitSync) 맞춘다 — 시뮬이 멈춰 1인칭 카메라가 서 있어도 듣는다
function _ckWipeSync() {
  const el = document.getElementById('sim-ckpit');
  if (!el) return;
  let wp = 'OFF';
  try { if (typeof ovhdGet === 'function') wp = ovhdGet('wiper') || 'OFF'; } catch (e) { _swallow(e); }
  try { if (H3_CN && typeof cn !== 'undefined' && cn.ov) wp = { LOW: 'LOW', HIGH: 'HI' }[cn.ov.wiper] || 'OFF'; } catch (e) { _swallow(e); }   // CN-235 — 콘솔 WIPER
  const cls = { LOW: 'wipe-low', HI: 'wipe-hi', WASH: 'wipe-wash' }[wp] || '';
  if ((el.dataset.wipe || '') !== cls) {
    ['wipe-low', 'wipe-hi', 'wipe-wash'].forEach(c => el.classList.toggle(c, c === cls));
    el.dataset.wipe = cls;
  }
}
// HEELS 등 — 문이 있는 곳을 알리는 등: 좌우 문 기둥을 따라 길게 녹색으로 켜진다(앞쪽은 없다)(18-system.js heelsLit).
//   반투명 틀(#sim-ckpit > svg)과 따로 두어 투명도와 상관없이 또렷하다. 흰수리 조종석만(Bell 은 HEELS 스위치가 없다)
function _ckHeelsSvg() {
  if (CKPIT_SCR[0].k === 'b206' || CKPIT_SCR[0].k === 'cnG' || CKPIT_SCR[0].k === 'pan') return '';   // 팬더 — 기둥 자리가 달라(_ckpitPanFrame) 문기둥 등을 두지 않는다
  return `<div id="ck-heels"><svg viewBox="0 0 1600 900" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M6 160 L6 246 L200 594" /><path d="M1594 160 L1594 246 L1400 594" /></svg></div>`;
}
function _ckHeelsSync() {
  const h = document.getElementById('ck-heels'); if (!h) return;
  let on = false;
  try { on = typeof heelsLit === 'function' && heelsLit(); } catch (e) { _swallow(e); }
  if (h.classList.contains('on') !== on) h.classList.toggle('on', on);
}
window.addEventListener('ovhd', () => { try { _ckHeelsSync(); } catch (er) { _swallow(er); } });
frameOn('ckHeels', _ckHeelsSync, 2);   // 발전기 · NR 은 스위치 없이도 바뀐다 · 그림만(단순화 23)
// (17-upper.js 가 이 파일보다 늦게 읽혀 ovhdOn 은 아직 없다 — ovhdSet 이 내는 'ovhd' 알림을 듣는다)
window.addEventListener('ovhd', e => { try { if (e.detail && e.detail.id === 'wiper') _ckWipeSync(); } catch (er) { _swallow(er); } });
// 조종석 투명도(틀 · 구조 — 스크린 · 콘솔은 그대로) — 3D 버튼 줄의 −/+ 로 10% 씩(0 = 불투명 · 100 = 투명 · 처음 50%)
let ckTransp = 50;
try { const v = parseInt(lsGet('ckTransp', null), 10); if (v >= 0 && v <= 100) ckTransp = v; } catch (e) { _swallow(e); }
function _ckOpApply() {
  const svg = document.querySelector('#sim-ckpit > svg');
  const op = String(((100 - ckTransp) / 100).toFixed(2));
  if (svg && svg.style.opacity !== op) svg.style.opacity = op;
  const lb = document.getElementById('ckpit-op-pct');
  if (lb && lb.textContent !== ckTransp + '%') lb.textContent = ckTransp + '%';
}
function ckpitOpacity(d) {
  ckTransp = clamp(Math.round((ckTransp + 10 * (Number(d) || 0)) / 10) * 10, 0, 100);
  lsSet('ckTransp', String(ckTransp));
  _ckOpApply();
}
function ckpitSet(on) {
  if (!!on === ckpitOn) { try { heli3dNoseSync(null); } catch (e) { _swallow(e); } ckpitSync(null); return; }
  toggleCockpitView();
}
function toggleCockpitView() {
  ckpitOn = !ckpitOn;
  lsSet(CKPIT_PREF, ckpitOn ? '1' : '0');
  try { heli3dNoseSync(null); } catch (e) { _swallow(e); }
  ckpitSync(null);
}
// ── 3D 버튼 줄(#ctl3d) 아래 고정 단추 — 분할화면(Cockpit Mode) · ✈ 시작 위치 · ⌂ 처음 화면 차례 ──
//   분할화면은 07a-panels.js(3D 단독일 때) · 탑재장비는 37b-msnview.js(Cockpit Mode 에서) 가 넣고, 나머지 셋은 여기서 늘 둔다
const CK_FIXED = [
  ['startpos3d-btn', 'startPosOpen', '✈ 시작 위치', '시작 위치 — 공항을 고르고 활주로 위 · 5NM 공중 자리 가운데에서 고른다'],
  ['ck-home-btn', 'goStartScreen', '⌂ 처음 화면', '처음 화면 — 화면(PC · Cockpit · Simple) · 기종 고르기로 돌아간다(확인 뒤)'],
  ['ck-god-btn', 'godToggle', '⚡ GOD OFF', 'GOD 모드 — 지형 살피기: 컬렉티브(스로틀)로 곧바로 오르내림 · 사이클릭(요크)으로 곧바로 이동 · 페달 2배(14-simmode.js)'],
];
function ckFixedBtnsOrder() {
  const ctl = document.getElementById('ctl3d'); if (!ctl) return;
  CK_FIXED.forEach(([id, act, txt, title]) => {
    if (document.getElementById(id)) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = id; b.className = 'sim-btn ck-fixed'; b.dataset.act = act; b.textContent = txt; b.title = title; ctl.appendChild(b);
  });
  const gb = document.getElementById('ck-god-btn');
  if (gb) { const on = typeof godOn !== 'undefined' && godOn, t = on ? '⚡ GOD ON' : '⚡ GOD OFF'; if (gb.textContent !== t) gb.textContent = t; if (gb.classList.contains('on') !== on) gb.classList.toggle('on', on); }
  const order = ['solo-half-btn', 'msn-open-btn', ...CK_FIXED.map(x => x[0])].map(id => document.getElementById(id)).filter(b => b && b.parentElement === ctl);
  // 차례가 어긋났을 때만 옮긴다(매번 옮기면 누르는 사이 단추가 다시 그려진다)
  const tail = [...ctl.children].slice(-order.length);
  if (order.some((b, i) => tail[i] !== b)) order.forEach(b => ctl.appendChild(b));
}
// Cockpit Mode(3D 단독)면 크게 — 조종석 그림이 꺼졌거나(조종석 OFF) 바깥 시점(EXT)이어도. 종전에는 조종석 그림이 보일 때만
//   팝아웃을 띄우고 그 밖에는 숨은 오른쪽 창에 열어 ATC 가 안 열린 것처럼 보였다
// 🪟 패널 — 누르면 펼쳐(다시 누르면 접어) PFD(계기) · LowerC · UpperC · CDU · MAP · FCP 를 고른다 · 펼침은 이 기기에 적어 둔다
let panelGrpOpen = lsGet('panelGrpOpen', null) === '1';
function togglePanelGroup(on) {
  panelGrpOpen = on === undefined ? !panelGrpOpen : !!on;
  lsSet('panelGrpOpen', panelGrpOpen ? '1' : '0');
  _panelGrpSync();
}
function _panelGrpSync() {
  const g = document.getElementById('panel-grp'), b = document.getElementById('panelgrp-btn'); if (!g) return;
  if (g.classList.contains('open') !== panelGrpOpen) g.classList.toggle('open', panelGrpOpen);
  const t = panelGrpOpen ? '🪟 패널 ▾' : '🪟 패널 ▸'; if (b && b.textContent !== t) b.textContent = t;
}
try { _panelGrpSync(); } catch (e) { _swallow(e); }
frameOn('ckFixedBtns', ckFixedBtnsOrder, 2); // 그림만(단순화 23 — 한 그림 박자 · 창이 숨으면 쉰다)
try { ckFixedBtnsOrder(); } catch (e) { _swallow(e); }
// S-92 조종석 콘솔 그림을 누르면(63b-s92con.js s92CkViewHtml) — 그 파일은 S-92 일 때만 읽으므로 이름은 여기서 등록한다
function ckS92Open(k) { if (typeof s92CkOpen === 'function') s92CkOpen(k); }
// S-92 DU — 베젤 라인 셀렉트 키(조종석 · 63d-s92du.js s92DuKey) · MFD/EICAS 를 누르면 SYSTEM 팝아웃에 그 DU(s92DuPop)
function ckS92Key(du, k) { if (typeof s92DuKey === 'function') s92DuKey(du, k); }
//   기장 PFD(du5)는 PFD 창(그 창이 du5 를 베젤째 보인다) · 나머지는 SYSTEM 팝아웃에 그 DU
function ckS92Du(du) { if (du === 'du5') toggleConsolePop('pfd'); else if (typeof s92DuPop === 'function') s92DuPop(du); else toggleConsolePop('sysp'); }
try { appRegister({ toggleCockpitView, toggleConsolePop, ckSideTap, ckpitOpacity, ckPopScale, togglePanelGroup, ckS92Open, ckS92Key, ckS92Du }); } catch (e) { _swallow(e); }

// 화면 버튼(data-act) 연결 — 11-charts.js 보다 나중에 로드되므로 여기서 직접 등록한다
try { appRegister({ toggleExtView, extCamHold, extCamDefault }); } catch (e) { _swallow(e); }
