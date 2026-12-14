// ── 승강계(VSI) 지시 지연 ──
// 실제 상승률(S.vs)은 매 순간 출렁일 수 있다 — 계기 바늘·숫자는 시간상수 VSI_TAU 로
// 천천히 따라가 널뛰지 않게 한다(실제 VSI 의 지연과 같다). 고도·비행은 그대로다.
const VSI_TAU = 3.0;   // 종전 1.5초의 반 빠르기
let _vsiDisp = null, _vsiT = 0;
function vsiSmoothed() {
  const now = performance.now();
  if (_vsiDisp === null || !Number.isFinite(_vsiDisp)) { _vsiDisp = S.vs || 0; _vsiT = now; return _vsiDisp; }
  const dt = Math.min(1, Math.max(0, (now - _vsiT) / 1000));
  _vsiT = now;
  _vsiDisp += ((S.vs || 0) - _vsiDisp) * (1 - Math.exp(-dt / VSI_TAU));
  return _vsiDisp;
}
// ─────────────────────────────────────────────────────────────
// 03-pfd.js — PFD 캔버스(자세·속도·고도·HSI)
// index.html 에서 분리한 조각. 클래식 스크립트라 전역 스코프를 공유하므로
// 로드 순서가 곧 실행 순서다. 순서를 바꾸면 동작이 달라진다.
// ─────────────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════
// PFD CANVAS
// ══════════════════════════════════════════════════════
// 그리는 함수들은 이 둘(전역)에 그린다 — 3D 화면에 겹친 계기에 그릴 때는 drawPfdTo 가 잠깐 바꿔 끼운다
let cvs = document.getElementById('pfd');
let ctx = cvs.getContext('2d');

function resizePFD() {
  const el = document.getElementById('pfd-wrap');
  cvs.width  = pfdCanvasW();
  cvs.height = el.clientHeight;
}
// FCP 를 PFD 오른쪽에 나란히 둔 배치(#pfd-wrap.fcp-side — SIM 조종석 PFD 팝아웃 · 15-heli3d.js).
// 그때 계기는 FCP 를 뺀 왼쪽 칸을 다 쓰고, 아래에 FCP 높이를 비우지 않는다.
function pfdFcpSide() { const w = document.getElementById('pfd-wrap'); return !!w && w.classList.contains('fcp-side'); }
function pfdCanvasW() {
  const el = document.getElementById('pfd-wrap');
  if (!el) return 0;
  if (!pfdFcpSide()) return el.clientWidth;
  const bar = el.querySelector('.ctrl-bar');
  return Math.max(80, el.clientWidth - (bar ? bar.offsetWidth : 0));
}

// ── PFD 배치 ── (실기 PFD 처럼) 자세계 하늘·땅이 위쪽 전체를 덮고, 그 위에 속도계(왼쪽)·고도계+승강계(오른쪽)가
// 반투명으로 얹힌다. 속도계 아래 GS 칸, 고도계 위 RA 칸·아래 QNH 칸. 아래쪽은 왼쪽 엔진 파라미터 · 가운데 HSI ·
// 오른쪽 레이더 고도계(CRHT) 테이프. drawPFD 와 PFD 탭(09-cdu.js onPfdTap)이 이 한 곳의 셈을 같이 쓴다.
// 대체 모드(Reversionary) EIS — SYSTEM 창이 화면에 없으면(18-system.js sysScreenShown) PFD 왼쪽 위에
// MFD EIS 의 숫자 칸(EOT · EOP · MGB · Fuel F · Fuel P · HYD P · Fuel QTY · Battery · ACCP)을 띄운다.
// 그 아래 엔진 칸(TGT · NG · TQ · NP/NR)과 이어져 왼쪽 한 줄이 실기 대체 모드 EIS 가 된다.
// 실기 PFD 처럼 속도계 · 고도계는 가운데 쪽으로 모아(왼쪽 EIS 칸 폭만큼 안쪽 · 좌우 대칭) 자세계는 늘 화면 전체 폭이다 —
// 자세계 가운데와 HSI 가운데가 한 세로줄(화면 가운데)에 선다. 대체 모드 EIS 는 자세계 왼쪽 위 하늘에 얹힌다.
// MWP REV 수동 통합모드(36-kuhsys.js mfdRevManual) — 그 쪽 PFD · MFD 는 화면이 작아도 대체 모드 EIS 를 얹는다.
// 조종석 화면은 그리는 동안 pfdRevAs('L'|'R', fn) 로 쪽을 알린다(PFD 창은 SYSTEM 창이 맡은 쪽 — sysSide).
let _pfdRevSide = null;
function pfdRevAs(side, fn) { const p0 = _pfdRevSide; _pfdRevSide = side; try { return fn(); } finally { _pfdRevSide = p0; } }
function pfdRevMan() { try { return typeof mfdRevManual === 'function' && mfdRevManual(); } catch (e) { return false; } }
function pfdRevMode() {
  if (pfdRevMan()) return true;
  try { if (typeof mfdPfdRev === 'function' && mfdPfdRev()) return true; } catch (e) { _swallow(e); }   // SYSTEM(MFD3/4) 꺼짐 → REV 대체 모드(36-kuhsys.js)
  try { return typeof sysScreenShown === 'function' && !sysScreenShown(); } catch (e) { return false; }
}
function pfdLayout(W, H, ctrlH) {
  const usableH = H - ctrlH;
  const tapW = clamp(W * 0.075, 56, 80);
  const vsiW = clamp(W * 0.04, 26, 36);
  const aiH  = Math.floor(usableH * 0.5);                  // 자세계 · HSI 반반
  const hsiH = usableH - aiH;
  const FMA_H = FMA_MARGIN + FMA_BOX_H;
  const pad  = Math.round(4 + Math.max(0, W - 700) * 0.12);   // 넓은 화면에서는 테이프를 안쪽으로
  const raBoxH = 16, botH = 20;
  const tY = FMA_H + 4, tH = aiH - tY - botH - 6;
  const altY = tY + raBoxH + 2, altH = tH - raBoxH - 2;
  const engW = Math.round(clamp(W * 0.27, 140, 300));
  const raW  = tapW + vsiW;
  // 속도계는 왼쪽 엔진(EIS) 칸 바로 안쪽, 고도계는 그 거울 자리(좁은 화면은 종전처럼 양끝) — 자세 사이는 140px 이상 남긴다
  const inward = W >= 420;
  const spdX = inward ? clamp(Math.round(W / 2 - tapW - 70), pad, engW + pad) : pad;
  const altX = inward ? W - spdX - tapW : W - pad - vsiW - tapW;
  // 자세계 오른쪽(고도계+승강계 바깥) 칸 — 메시지 시현창 · HOCAS · 스톱워치(넓이 420 이상 · 폭 90 이상)
  const sideX = altX + tapW + vsiW + 6;
  const sideOn = inward && (W - pad - sideX) >= 90;
  // 오른쪽 아래 — CRHT · NAV 칸은 HSI 바로 옆으로 붙이고(나침반 반지름만큼 비켜), 남은 오른쪽 끝에 MAP · TCAS 창(inset)
  // HSI 는 늘 다 보이고 높이로 정한 크기 그대로(반지름 = HSI 칸 높이의 46%) — CRHT · NAV 칸은 그 나침반 바로 옆에,
  // 남는 오른쪽 끝이 100px 이상이면 MAP · TCAS 창. 모자라면 창을 빼고 CRHT · NAV 칸을 오른쪽 끝에(나침반은 그대로 다 보인다)
  const rH = hsiH * 0.46;
  const crX0 = Math.round(W / 2 + rH / 0.8 + 4);
  const fitsInset = sideOn && (W - pad - (crX0 + raW + 4)) >= 100;
  const crX2 = fitsInset ? crX0 : W - pad - raW;
  const insetX = crX2 + raW + 4, insetOn = fitsInset;
  // 대체 모드 — 왼쪽 엔진 칸 폭만큼 위쪽(자세계 왼쪽 위 하늘)에도 EIS 를 얹는다(좁은 화면에서는 하지 않는다)
  const man = pfdRevMan();
  const rev = inward && (man ? aiH > 124 : aiH >= 200) && (man || pfdRevMode());
  return {
    usableH, tapW, vsiW, aiH, hsiH, pad, revOn: rev, sideOn, insetOn,
    side:  { x: sideX, y: FMA_H + 4, w: W - pad - sideX, h: aiH - FMA_H - 8 },
    inset: { x: insetX, y: aiH + 4, w: W - pad - insetX, h: hsiH - 8 },
    rev:  { x: 0, y: 0, w: engW, h: aiH },
    ai:   { x: 0, y: 0, w: W, h: aiH },
    spd:  { x: spdX, y: tY, w: tapW, h: tH },
    gs:   { x: spdX, y: tY + tH + 3, w: tapW, h: botH },
    ra:   { x: altX, y: tY, w: tapW + vsiW, h: raBoxH },
    alt:  { x: altX, y: altY, w: tapW, h: altH },
    vsi:  { x: altX + tapW, y: altY, w: vsiW, h: altH },
    baro: { x: altX, y: tY + tH + 3, w: tapW, h: botH },
    eng:  { x: 0, y: aiH, w: engW, h: hsiH },
    // 오른쪽 아래 CRHT·NAV 칸은 고도계+승강계와 같은 폭으로 오른쪽 끝에(넓이 420 미만이면 고도계와 한 세로줄)
    hsi:  { x: engW, y: aiH, w: crX2 - engW, h: hsiH },
    crht: { x: crX2, y: aiH, w: raW, h: Math.round(hsiH * 2 / 3) },                       // 위 2/3 — 레이더 고도계
    navs: { x: crX2, y: aiH + Math.round(hsiH * 2 / 3), w: raW, h: hsiH - Math.round(hsiH * 2 / 3) },   // 아래 1/3 — FMS·NAV1·NAV2
  };
}

function drawPFD() {
  const W = cvs.width, H = cvs.height;
  // 패널이 접혀 있거나(전체화면 MAP·분할 전환 직후) 아직 레이아웃 전이면 W·H 가
  // 0 이 되고, usableH = H - 조작부높이 가 음수가 되어 계기 반지름까지 음수로
  // 내려간다. 그러면 ctx.arc 가 예외를 던지며 그 프레임의 계기 그리기가 통째로
  // 중단된다. 그릴 수 없는 크기면 조용히 건너뛴다.
  if (!(W >= 80) || !(H >= 80)) return;
  // PFD 창의 FCP(#pfd-wrap > .ctrl-bar) — 3D 화면의 FCP 칸(#fcp3d-l · r)에도 .ctrl-bar 가 있어 그것을 먼저 집으면 높이 0 으로
  // 계기가 FCP 아래까지 그려졌다(Cockpit Mode PFD 팝아웃에서 HSI 아래가 잘림)
  const ctrlEl = document.querySelector('#pfd-wrap > .ctrl-bar') || document.querySelector('.ctrl-bar');
  // 3D 화면에 겹친 계기(drawPfdTo)는 FCP 가 없다 — 칸을 다 계기에 쓴다
  const CTRL_H = (cvs.dataset.noFcp || pfdFcpSide()) ? 0 : (ctrlEl ? ctrlEl.offsetHeight : 80);
  // CN-235 — Collins EFIS(EADI · EHSI) · 엔진 계기 판(42-cn235.js)
  if (typeof acCn235 === 'function' && acCn235() && typeof cnDraw === 'function') {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (cvs.id === 'pfd-ov-cvs') { cnOverlayDraw(ctx, 0, 0, W, H); return; }
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    cnDraw(ctx, 0, 0, W, b206RoomH(cvs, H, CTRL_H));
    return;
  }
  // Ka-32C — 사진 배치 계기판(62-ka32.js) · 가운데 EFIS 는 이 흰수리 PFD 를 따로 그려 옮긴다(ka32PfdInner 동안은 아래로 흘려보낸다)
  if (acIs('ka32') && typeof ka32Draw === 'function' && !(typeof ka32PfdInner !== 'undefined' && ka32PfdInner)) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (cvs.id === 'pfd-ov-cvs') { ka32OverlayDraw(ctx, 0, 0, W, H); return; }
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ka32Draw(ctx, 0, 0, W, b206RoomH(cvs, H, CTRL_H));
    return;
  }
  // AS565MB 팬더 — 아날로그 계기판 · CAUTION ADVISORY PANEL 7 Alpha(48-panther.js)
  if (acIs('as565') && typeof pantherDraw === 'function') {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (cvs.id === 'pfd-ov-cvs') { pantherOverlayDraw(ctx, 0, 0, W, H); return; }
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    pantherDraw(ctx, 0, 0, W, b206RoomH(cvs, H, CTRL_H));
    return;
  }
  // Bell 206 — 유리 PFD 대신 아날로그 계기판(25-b206panel.js)을 FCP 위 칸에 그린다
  if (acIs('b206') && typeof b206Draw === 'function') {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // 3D 화면에 겹친 계기(계기 ON)는 여섯만 — 속도계 · 자세계/볼 · 고도계 · 승강계 · 토크 · 방향지시계
    if (cvs.id === 'pfd-ov-cvs' && typeof b206OverlayDraw === 'function') { b206OverlayDraw(ctx, 0, 0, W, H); return; }
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    b206Draw(ctx, 0, 0, W, b206RoomH(cvs, H, CTRL_H));
    return;
  }
  // S-92A — eIPP PFD(63c-s92pfd.js · 둥근 속도계 · 고도계 · HSI · NR/TGT/Q 호) — PFD 창 · 조종석 DU · 3D 화면에 겹친 계기(pfd-ov-cvs) 모두
  if (acIs('s92') && typeof s92PfdDraw === 'function') {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const roomH = (cvs.dataset.noFcp || cvs.id === 'pfd-ov-cvs') ? H : b206RoomH(cvs, H, CTRL_H);
    // PFD 창은 DU 베젤째(라인 셀렉트 키 · 63d-s92du.js) · 조종석 DU 는 화면만 · 3D 에 겹친 계기는 PFD 그림만
    if (cvs.id !== 'pfd-ov-cvs' && typeof s92PfdPaint === 'function') s92PfdPaint(ctx, cvs, W, H, roomH);
    else s92PfdDraw(ctx, 0, 0, W, roomH, { noKeys: true });
    return;
  }
  // PFD(MFD1/2) 고장 — 본 PFD 창은 꺼진다(SYSTEM 창이 REV 로 백업 — 36-kuhsys.js)
  if (cvs.id === 'pfd' && typeof mfdPfdDead === 'function' && mfdPfdDead()) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#334'; ctx.font = 'bold 18px Helvetica Neue, Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`${mfdIds().pfd} FAIL`, W / 2, (H - CTRL_H) / 2);
    return;
  }
  const L = pfdLayout(W, H, CTRL_H);

  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  // 위: 자세계가 바탕 전체 — 그 위에 속도계·고도계·승강계를 반투명으로 얹는다
  drawAI(L.ai.x, L.ai.y, L.ai.w, L.ai.h);
  drawSpeedTape(L.spd.x, L.spd.y, L.spd.w, L.spd.h);
  drawGsBox(L.gs.x, L.gs.y, L.gs.w, L.gs.h);
  _pfdAltFs = { tick: Math.max(9, L.tapW * 0.16), box: Math.max(12, L.tapW * 0.17) };   // 승강계 숫자를 고도계와 같은 크기로
  drawRaBox(L.ra.x, L.ra.y, L.ra.w, L.ra.h);
  drawAltTape(L.alt.x, L.alt.y, L.alt.w, L.alt.h);
  drawVSI(L.vsi.x, L.vsi.y, L.vsi.w, L.vsi.h);
  drawBaroBox(L.baro.x, L.baro.y, L.baro.w, L.baro.h);
  if (L.revOn) drawEisRev(L.rev.x, L.rev.y, L.rev.w, L.rev.h);

  // 아래: 땅 빛이 아래까지 이어지고(실기처럼), 그 위에 엔진 파라미터 · HSI · 레이더 고도계(CRHT)를 반투명으로 얹는다.
  // HSI 나침반 중심은 자세계 중심과 같은 세로선(화면 가운데)이다.
  ctx.fillStyle = '#654321'; ctx.fillRect(0, L.aiH, W, L.usableH - L.aiH);
  if (!cvs.dataset.noFcp) _pfdInsetR = null;   // 이번에 그리지 않으면 누름 자리도 없다
  _pfdSideMsgs = L.sideOn;                 // 메시지는 자세계 오른쪽 칸에(drawPfdSide) — HSI 에는 바람만
  drawHSI(L.hsi.x, L.hsi.y, L.hsi.w, L.hsi.h, W / 2);
  drawEnginePanel(L.eng.x, L.eng.y, L.eng.w, L.eng.h);
  drawCrhtDisplay(L.crht.x, L.crht.y, L.crht.w, L.crht.h);
  drawNavSrcBox(L.navs.x, L.navs.y, L.navs.w, L.navs.h);
  ctx.strokeStyle = '#1e1e1e'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, L.aiH); ctx.lineTo(W, L.aiH); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(L.hsi.x + 0.5, L.aiH); ctx.lineTo(L.hsi.x + 0.5, L.usableH); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(L.crht.x + 0.5, L.aiH); ctx.lineTo(L.crht.x + 0.5, L.usableH); ctx.stroke();
  try { drawMwp(L); } catch (e) { _swallow(e); }
  try { drawTcasAnn(L); } catch (e) { _swallow(e); }
  const RC = pfdRightCol(L, W);
  if (L.sideOn) {   // 활성 COM 칸을 맨 위에 두고 메시지는 그 아래(아래 끝 · 스톱워치 자리는 그대로)
    const comH = drawPfdComBox(L.side.x, L.side.y, L.side.w, 18) ? 20 : 0;
    drawPfdSideMsgs(comH ? { ...L.side, y: L.side.y + comH, h: L.side.h - comH } : L.side, RC.swY);
  }
  if (L.insetOn) drawPfdInset(L.inset);
  // HOCAS 는 SYSTEM 창(18-system.js _sysHocasPage)에 보인다 — PFD 에는 그리지 않는다
  drawStopwatch(L.hsi.x, L.hsi.y, L.hsi.w, L.hsi.h, W / 2, RC);
  appHookRun('pfdOver', L, W, H);   // 흰수리 센서 고장 적색 X · 비교 경고 상자 · ADC on BU(36l-kuhsys5.js)
}

// ── FMS · NAV1 · NAV2 목적지(명칭·방위·거리) ── 오른쪽 아래, CRHT 계기 밑 칸(높이 1/3).
// 칸이 좁아 소스마다 두 줄: 윗줄 소스·식별자 · 아랫줄 방위·거리(VOR/DME 는 경사거리, FMS 는 GPS 수평거리).
function drawNavSrcBox(x, y, w, h) {
  if (!(w > 30) || !(h > 30)) return;
  const rows = [];
  {   // FMS — 비행계획 활성 웨이포인트
    const ok = S.awp >= 0 && S.awp < S.wps.length;
    const wp = ok ? S.wps[S.awp] : null;
    rows.push({ src: 'FMS', ident: ok ? (wp.ident || 'WPT') : '----',
                lat: ok ? wp.lat : null, lon: ok ? wp.lon : null, color: '#00cc44' });
  }
  ['NAV1', 'NAV2'].forEach(id => {
    // DME HOLD(36-kuhsys.js navDmeHold) — 잡아 둔 국의 거리를 계속(ident 뒤 H)
    const hd = typeof navDmeHold !== 'undefined' ? navDmeHold[id] : null;
    const rr = hd || navRadios[id] || {};
    const ok = rr.lat !== null && rr.lat !== undefined && rr.lon !== null && rr.lon !== undefined && (!!hd || navInRange(rr, true));
    rows.push({ src: id, ident: ok ? ((rr.id || '----') + (hd ? ' H' : '')) : '----',
                lat: ok ? rr.lat : null, lon: ok ? rr.lon : null, color: '#44aaff', dme: true, elev: rr.elev || 0 });
  });
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = 'rgba(18,30,48,0.55)'; ctx.fillRect(x, y, w, h);   // 땅 위에 반투명
  ctx.strokeStyle = '#3a4653'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  const cellH = (h - 4) / 3;
  const valFs = Math.max(8, Math.min(13, cellH * 0.34, w * 0.13));
  const lblFs = clamp(valFs * 0.78, 7, 10);
  const lblFont = `${lblFs}px Helvetica Neue, Arial, sans-serif`;
  const valFont = `bold ${valFs}px Helvetica Neue, Arial, sans-serif`;
  rows.forEach((rw, i) => {
    const cy = y + 2 + cellH * i;
    const has = rw.lat !== null;
    const brg = has ? fmtA(toMag(bearing(S.lat, S.lon, rw.lat, rw.lon))) + '°' : '---°';
    const dNM = !has ? 0 : rw.dme ? dmeDist(rw.lat, rw.lon, rw.elev) : distance(S.lat, S.lon, rw.lat, rw.lon);
    const dst = has ? uDist(dNM, 1) : '--.-';
    // 선택된 소스는 은은한 배경으로 강조
    if (navSrc === rw.src) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x + 2, cy + 1, w - 4, cellH - 2); }
    const y1 = cy + cellH * 0.44, y2 = cy + cellH * 0.86;
    ctx.textAlign = 'left';
    ctx.font = lblFont; ctx.fillStyle = navSrc === rw.src ? rw.color : '#888';
    ctx.fillText(rw.src, x + 4, y1);
    ctx.textAlign = 'right';
    ctx.font = valFont; ctx.fillStyle = has ? '#fff' : '#666';
    ctx.fillText(rw.ident, x + w - 4, y1);
    ctx.textAlign = 'left';
    ctx.fillStyle = has ? rw.color : '#666';
    ctx.fillText(brg, x + 4, y2);
    ctx.textAlign = 'right';
    ctx.fillStyle = has ? '#cccc66' : '#666';
    ctx.fillText(dst, x + w - 4, y2);
  });
  ctx.restore();
}

// ── 활성 COM 칸(KUH-1CG FLM 7.15 — PFD 오른쪽 위) — 송신 무전기(MIC) · 활성 주파수 초록 · 스켈치 꺼짐 RX · 송신 중 TX ──
//   자세계 오른쪽 칸(sideOn) 맨 위 — 그 아래가 메시지 시현창. 값은 CDU(09b cduPfdCom) · 그렸으면 true
function drawPfdComBox(x, y, w, h) {
  if (!(w > 60) || typeof cduPfdCom !== 'function') return false;
  const c = cduPfdCom();
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#3a4653'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  const fs = clamp(h * 0.62, 8, 12), mid = y + h / 2 + fs * 0.36;
  ctx.font = `${fs * 0.85}px Helvetica Neue, Arial, sans-serif`; ctx.textAlign = 'left'; ctx.fillStyle = '#d8dde2';
  ctx.fillText(c.name, x + 4, mid);
  let rx = x + w - 4;
  if (c.tag) {
    ctx.font = `bold ${fs * 0.8}px Helvetica Neue, Arial, sans-serif`; ctx.textAlign = 'right';
    const tw = ctx.measureText(c.tag).width;
    if (c.tag === 'TX') { ctx.fillStyle = '#fff'; ctx.fillRect(rx - tw - 2, y + 3, tw + 4, h - 6); ctx.fillStyle = '#000'; } else ctx.fillStyle = '#fff';
    ctx.fillText(c.tag, rx, mid); rx -= tw + 6;
  }
  if (c.f) { ctx.font = `bold ${fs}px Helvetica Neue, Arial, sans-serif`; ctx.textAlign = 'right'; ctx.fillStyle = '#00e676'; ctx.fillText(c.f, rx, mid); }
  ctx.restore();
  return true;
}

// ── 속도계 아래 GS 칸 · 고도계 위 RA 칸 · 아래 QNH 칸 ──
function _pfdSmallBox(x, y, w, h) {
  ctx.fillStyle = 'rgba(8,14,24,0.78)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#3a4653'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}
function drawGsBox(x, y, w, h) {
  if (!(w > 10) || !(h > 8)) return;
  let gs = S.spd;
  try { gs = gspdOn || gspdCoasting ? Math.hypot(gspdActFwd, gspdActLat) : groundSpdKt(); } catch (e) { _swallow(e); }
  ctx.save(); _pfdSmallBox(x, y, w, h);
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${Math.max(8, h * 0.42)}px Helvetica Neue, Arial, sans-serif`;
  ctx.fillStyle = '#aab4bf'; ctx.textAlign = 'left'; ctx.fillText('GS', x + 3, y + h / 2 + 1);
  ctx.font = `bold ${Math.max(10, h * 0.6)}px Helvetica Neue, Arial, sans-serif`;
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'right'; ctx.fillText(String(Math.round(gs * S_CV())), x + w - 3, y + h / 2 + 1);
  ctx.restore();
}
// 레이더 고도 — 2,500ft 위면 'RA UP'(전파고도계 측정 범위 밖)
const RA_MAX_FT = 2500;
function drawRaBox(x, y, w, h) {
  if (!(w > 10) || !(h > 8)) return;
  let ra = null;
  try { ra = radarAltFt(); } catch (e) { _swallow(e); }
  ctx.save(); _pfdSmallBox(x, y, w, h);
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${Math.max(8, h * 0.6)}px Helvetica Neue, Arial, sans-serif`;
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.fillText('RA', x + 3, y + h / 2 + 1);
  ctx.textAlign = 'right';
  if (ra == null || ra > RA_MAX_FT) { ctx.fillStyle = '#ffffff'; ctx.fillText('UP', x + w - 3, y + h / 2 + 1); }
  else { ctx.fillStyle = '#7fd4ff'; ctx.fillText(String(Math.round(ra * A_CV())) + (unitAlt === 'm' ? 'M' : 'FT'), x + w - 3, y + h / 2 + 1); }
  ctx.restore();
}
// 기압 설정 — METAR 의 QNH(없으면 표준 1013.25 hPa = 29.92 inHg)
function drawBaroBox(x, y, w, h) {
  if (!(w > 10) || !(h > 8)) return;
  const q = (typeof window._qnhHpa === 'number' && Number.isFinite(window._qnhHpa)) ? window._qnhHpa : 1013.25;   // 표준 29.92 inHg
  ctx.save(); _pfdSmallBox(x, y, w, h);
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${Math.max(10, h * 0.55)}px Helvetica Neue, Arial, sans-serif`;
  ctx.fillStyle = '#7fd4ff'; ctx.textAlign = 'center';
  // UNITS 소프트키 — IN(inHg) · HPA
  const inHg = typeof pfdBaroUnit !== 'undefined' && pfdBaroUnit === 'IN';
  ctx.fillText(inHg ? (q / 33.8639).toFixed(2) + ' IN' : String(Math.round(q)) + ' HPA', x + w / 2, y + h / 2 + 1);
  ctx.restore();
}

// ── 엔진 파라미터 (TGT · NG · TQ · NP/NR) ──
// 값의 셈(엔진 모델)은 차차 갖춘다 — 지금은 토크·NR·엔진 상태(AEO/OEI/IDLE)에서 그럴듯하게 이어 둔다.
//   TQ  : 엔진마다(AEO 는 둘 다 지금 토크 · OEI 는 살아 있는 1번이 다 · IDLE 은 0)
//   NR  : 로터 회전(SIM 의 simNr) · NP : 엔진이 로터를 돌리면 NR 과 같고, IDLE 이면 아래로 갈라진다(needle split)
//   NG·TGT : 토크를 따라 오르는 자리 표시값
// 엔진 상태로 정해지는 로터 회전(NR %) — 한 엔진이라도 FLY 면 100 · 두 엔진 IDLE 53 · 한 엔진 IDLE(다른 쪽 OFF) 47 · 둘 다 OFF 0
// (SIM 땅 위 · SIM 이 아닐 때의 NR. SIM 으로 날고 있으면 14-simmode.js 의 로터 운동(오토로테이션)이 정한다)
const NR_IDLE2 = 53, NR_IDLE1 = 47, NR_SPOOL_UP = 12, NR_SPOOL_DN = 6;   // 오르내리는 빠르기(%/s)
// 거버너가 지키는 NR(%) — 보통 100. Bell 206 은 컬렉티브의 GOV RPM INCR/DECR 로 97 ~ 100 사이에서 맞춘다(27-b206coll.js)
let NR_GOV = 100;
function engNrTarget(st) {
  st = st || (typeof simEngSt !== 'undefined' ? simEngSt : { 1: 'FLY', 2: 'FLY' });
  const fly = [1, 2].some(n => st[n] === 'FLY'), idle = [1, 2].filter(n => st[n] === 'IDLE' || st[n] === 'TRNG').length;
  return fly ? NR_GOV : idle >= 2 ? NR_IDLE2 : idle === 1 ? NR_IDLE1 : 0;
}
let _nrNs = null, _nrNsT = 0;
function _nrNoSim() {   // SIM 이 아닐 때 — 엔진 상태의 NR 로 천천히 따라간다
  const now = performance.now(), tg = engNrTarget();
  if (_nrNs === null) _nrNs = tg;
  const dt = Math.min(1, Math.max(0, (now - _nrNsT) / 1000)); _nrNsT = now;
  const r = (tg > _nrNs ? NR_SPOOL_UP : NR_SPOOL_DN) * dt;
  _nrNs = tg > _nrNs ? Math.min(tg, _nrNs + r) : Math.max(tg, _nrNs - r);
  return _nrNs;
}
function engParams() {
  let tq = 0, nr = 100, st = { 1: 'FLY', 2: 'FLY' };
  try { tq = tqShown(); } catch (e) { _swallow(e); }
  if (simModeOn) { try { nr = simNr; } catch (e) { _swallow(e); } }
  else { try { nr = _nrNoSim(); } catch (e) { _swallow(e); } }
  // 엔진마다의 상태(14-simmode.js simEngSt — TQS · 연료/화재 레버 · TRAINING · ENG 버튼): FLY 는 돈다 · IDLE/TRNG 는 IDLE · OFF 는 0
  try { if (typeof simEngSt !== 'undefined') st = simEngSt; } catch (e) { _swallow(e); }
  const run = [st[1] === 'FLY', st[2] === 'FLY'];
  const idleOf = i => st[i + 1] === 'IDLE' || st[i + 1] === 'TRNG';
  const one = (on, idle) => {
    const t = on ? tq : 0;
    // NP 는 거버너가 100% 를 지킨다 — NR 이 위로 넘치면(자동회전 · 레버 최하단) 바늘이 갈라져 NP 는 100 그대로,
    // 출력을 넘겨 당겨 NR 이 처지면(RPM LOW) 함께 처진다
    if (on) return { tq: t, ng: Math.min(105, 62 + 0.33 * t), tgt: Math.round(420 + 3.4 * t), np: Math.min(100, nr) };
    if (idle) return { tq: 0, ng: 62, tgt: 450, np: Math.min(nr, 70) };
    return { tq: 0, ng: 0, tgt: 0, np: 0 };
  };
  let e1 = one(run[0], idleOf(0)), e2 = one(run[1], idleOf(1));
  // T700 FADEC(36-kuhsys.js) — 시동 · 멈춤 중에는 그 엔진의 NG · TGT · NP 를, 도는 동안은 TGT 한계 · PWR LIMIT 를
  if (typeof fadecOverride === 'function') { try { e1 = fadecOverride(1, e1); e2 = fadecOverride(2, e2); } catch (e) { _swallow(e); } }
  // 걸이 'engParams' — 강평 3D 다시 보기는 기록한 엔진 값(HUMS · 비행 기록)으로 바꿔 내놓는다(28-debrief.js)
  return appHookPipe('engParams', { e1, e2, nr });
}
function _engBox(x, y, w, h, title) {
  ctx.strokeStyle = '#5a6672'; ctx.lineWidth = 1;
  const r = 5;
  // 제목 자리만큼 위 테두리를 비운다(바탕을 칠해 가리면 반투명 바탕이 얼룩진다)
  let gap = 0;
  if (title) { ctx.font = 'bold 9px Helvetica Neue, Arial, sans-serif'; gap = ctx.measureText(title).width + 8; }
  ctx.beginPath();
  ctx.moveTo(x + w / 2 + gap / 2, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.lineTo(x + w / 2 - gap / 2, y);
  ctx.stroke();
  if (title) {
    ctx.font = 'bold 9px Helvetica Neue, Arial, sans-serif';
    ctx.fillStyle = '#e8edf2'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, x + w / 2, y + 3);
  }
}
// 시동 중인 엔진(36-kuhsys.js fadec — CRANK · IGN) — NG 계기 옆에 세로로 START
function engStarting(n) { try { const e = typeof fadec !== 'undefined' && fadec.e[n]; return !!e && (e.ph === 'CRANK' || e.ph === 'IGN'); } catch (er) { return false; } }
function drawStartVert(g, cx, y0, step, fs) {
  g.save(); g.font = `bold ${fs}px Helvetica Neue, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#ffffff';
  'START'.split('').forEach((c, i) => g.fillText(c, cx, y0 + fs + i * step));
  g.restore();
}
// OEI 정격 남은 시간 — 살아 있는 엔진의 NG 옆에 세로로(OEI · HI/LO · 분:초, 다 쓰면 CONT)
//   그 범위의 출력을 쓰는 동안(시간이 줄어드는 중) 황색 · 아니면 흰색
function drawOeiVert(g, cx, y0, step, fs) {
  let o = null; try { if (typeof simOeiInfo === 'function') o = simOeiInfo(); } catch (e) { _swallow(e); }
  if (!o) return null;
  const t = `${Math.floor(o.left / 60)}:${String(Math.floor(o.left % 60)).padStart(2, '0')}`;
  const lines = o.cont ? ['OEI', 'CONT'] : ['OEI', o.mode === 'LOW' ? 'LO' : 'HI', t];
  g.save(); g.font = `bold ${fs}px Helvetica Neue, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = o.cont ? '#ffffff' : o.band ? '#ffb000' : '#ffffff';
  // 마지막 5초는 남은 시간을 깜빡인다(교범 EIS — OEI TIME) · 다 쓰면 CONT
  const blink = !o.cont && o.left <= 5 && Math.floor(performance.now() / 400) % 2 === 1;
  lines.forEach((s, i) => { if (!(blink && i === 2)) g.fillText(s, cx, y0 + fs + i * step); });
  g.restore();
  return o;
}
function drawEnginePanel(x, y, w, h) {
  if (!(w > 60) || !(h > 80)) return;
  const P = engParams();
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = 'rgba(18,30,48,0.55)'; ctx.fillRect(x, y, w, h);   // 땅 위에 반투명(속도계·고도계와 같은 빛)
  const m = 4, half = (w - m * 3) / 2;
  // 위: TGT · NG 숫자
  const th = clamp(h * 0.2, 36, 50);
  // 숫자 색 — 흰수리는 교범 띠(36f-kuhlim.js kuhEisBand · 노랑 · 빨강), 그 밖은 흰색
  const kcol = (p, v) => { if (!KUH_HUMS || typeof kuhEisBand !== 'function') return '#ffffff'; const b = kuhEisBand(p, v, P); return b === 'r' ? '#ff5555' : b === 'y' ? '#ffcc00' : '#ffffff'; };
  const num = (bx, title, l1, l2, v1, v2, dec, p) => {
    _engBox(bx, y + 9, half, th, title);
    ctx.font = 'bold 8px Helvetica Neue, Arial, sans-serif'; ctx.fillStyle = '#c6ced6';
    ctx.textAlign = 'left'; ctx.fillText(l1, bx + 3, y + 22);
    ctx.textAlign = 'right'; ctx.fillText(l2, bx + half - 3, y + 22);
    ctx.font = `bold ${clamp(half * 0.17, 10, 14)}px Helvetica Neue, Arial, sans-serif`;
    ctx.fillStyle = kcol(p, v1); ctx.textAlign = 'left'; ctx.fillText(v1.toFixed(dec), bx + 3, y + 9 + th - 6);
    ctx.fillStyle = kcol(p, v2); ctx.textAlign = 'right'; ctx.fillText(v2.toFixed(dec), bx + half - 3, y + 9 + th - 6);
  };
  num(x + m, 'TGT °C', 'TGT1', 'TGT2', P.e1.tgt, P.e2.tgt, 0, 'tgt');
  num(x + m * 2 + half, 'NG %', 'NG1', 'NG2', P.e1.ng, P.e2.ng, 1, 'ng');
  { const bx = x + m * 2 + half, fs = clamp((th - 6) / 5.6, 6, 8), st = fs * 1.1;   // 시동 중 — NG 숫자 옆 세로 START
    if (engStarting(1)) drawStartVert(ctx, bx + half / 2 + (engStarting(2) ? -3 : 1), y + 11, st, fs);   // NG1 숫자와 NG2 숫자 사이
    if (engStarting(2)) drawStartVert(ctx, bx + half / 2 + (engStarting(1) ? 5 : 1), y + 11, st, fs);
    try { if (typeof simOeiInfo === 'function' && simOeiInfo()) drawOeiVert(ctx, bx + half / 2 + 1, y + 11, st * 1.4, fs); } catch (e) { _swallow(e); } }   // OEI 남은 시간
  // 아래: TQ(엔진마다) · NP1/NR/NP2 막대
  const by = y + 9 + th + 12, bh = h - (by - y) - 4;
  drawTqGauge(x + m, by, half, bh, [P.e1.tq, P.e2.tq]);
  drawNpNr(x + m * 2 + half, by, half, bh, P);
  ctx.restore();
}
// 대체 모드 EIS 칸 자리 — 그리기(drawEisRev)와 흰수리 MC 고장 적색 X(36l-kuhsys5.js)가 같은 칸을 쓴다
//   cell(i, r) — 세 칸 두 줄의 i 번째 칸 · 아래 줄은 Fuel QTY(왼쪽 · lx) · Battery · ACCP(오른쪽 · rxx)
function eisRevGeom(x, y, w, h) {
  const m = 4, G = 11;                                       // 칸 사이 · 제목 자리
  const fsL = clamp(w * 0.04, 8, 11), fsV0 = clamp(w * 0.058, 10, 16);
  const cw = (w - m * 4) / 3, H3 = Math.min((h - G * 3 - m * 2) * 0.3, fsL + fsV0 + 16);
  const by = y + G + (H3 + G) * 2, hw = (w - m * 3) / 2, lx = x + m, rxx = x + m * 2 + hw;
  const bh = Math.round(fsL * 2 + 22), ah = Math.round(fsL + 14);
  const H4 = Math.min(y + h - by - 4, bh + G + ah), bh2 = Math.min(bh, H4 - G - ah);
  const cell = (i, r) => ({ x: x + m + i * (cw + m), y: y + G + r * (H3 + G), w: cw, h: H3 });
  return { m, G, fsL, fsV0, cw, H3, by, hw, lx, rxx, bh, ah, H4, bh2, cell, accp: { x: rxx, y: by + bh2 + G, w: hw, h: H4 - bh2 - G } };
}
// 대체 모드 EIS 의 위쪽 숫자 칸 — 그림 10 '대체 모드 EIS'의 배치(세 칸 두 줄 + Fuel QTY · Battery · ACCP)
function drawEisRev(x, y, w, h) {
  if (!(w > 100) || !(h > 120) || typeof eisData !== 'function') return;
  let D;
  try { D = eisData(); } catch (e) { return; }
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  const E = eisRevGeom(x, y, w, h), { m, G, fsL, fsV0, cw, H3 } = E;
  const r0 = v => String(Math.round(v));
  // 칸 폭에 맞춰 숫자 크기를 줄인다(4자리 HYD 3000 이 서로 닿지 않게)
  const fit = (txt, maxW, fs) => { ctx.font = `bold ${fs}px Helvetica Neue, Arial, sans-serif`; const tw = ctx.measureText(txt).width; return tw > maxW ? Math.max(7, Math.floor(fs * maxW / tw)) : fs; };
  const narrow = cw < 62;
  const cell = (bx, by, bw, bh, title, l1, l2, v1, v2) => {
    _engBox(bx, by, bw, bh, title);
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center';
    ctx.font = `bold ${fsL}px Helvetica Neue, Arial, sans-serif`; ctx.fillStyle = '#c6ced6';
    ctx.fillText(l1, bx + bw * 0.27, by + 4 + fsL); ctx.fillText(l2, bx + bw * 0.73, by + 4 + fsL);
    const fv = Math.min(fit(v1, bw * 0.44, fsV0), fit(v2, bw * 0.44, fsV0));
    ctx.font = `bold ${fv}px Helvetica Neue, Arial, sans-serif`; ctx.fillStyle = '#ffffff';
    ctx.fillText(v1, bx + bw * 0.27, by + bh - 5); ctx.fillText(v2, bx + bw * 0.73, by + bh - 5);
  };
  // 바탕 — 숫자 칸이 차지하는 만큼만 어둡게(그 아래는 자세계 하늘 · 땅이 보인다)
  {
    const bh0 = Math.round(fsL * 2 + 22), ah0 = Math.round(fsL + 14);
    const yEnd = Math.min(y + h, y + G + (H3 + G) * 2 + bh0 + G + ah0 + 4);
    ctx.fillStyle = 'rgba(0,0,0,0.82)'; ctx.fillRect(x, y, w, yEnd - y);
  }
  const row = (by, items) => items.forEach((it, i) => cell(x + m + i * (cw + m), by, cw, H3, ...it));
  const t = (a, u) => narrow ? a : `${a} ${u}`;
  let by = y + G;
  row(by, [[t('EOT', '°C'), 'T1', 'T2', r0(D.eot[0]), r0(D.eot[1])], [t('EOP', 'PSID'), 'P1', 'P2', r0(D.eop[0]), r0(D.eop[1])], ['MGB', 'T', 'P', r0(D.mgb[0]), r0(D.mgb[1])]]);
  by += H3 + G;
  row(by, [[t('Fuel F', 'PPH'), 'F1', 'F2', r0(D.ff[0]), r0(D.ff[1])], [t('Fuel P', 'PSI'), 'P1', 'P2', r0(D.fp[0]), r0(D.fp[1])], [t('HYD P', 'PSI'), 'P1', 'P2', r0(D.hyd[0]), r0(D.hyd[1])]]);
  by += H3 + G;
  // 아래: Fuel QTY(왼쪽) · Battery · ACCP(오른쪽)
  const { hw, lx, rxx, H4, bh2 } = E;
  if (H4 > 40) {
    _engBox(lx, by, hw, H4, narrow ? 'Fuel QTY' : 'Fuel QTY LBS');
    ctx.textAlign = 'center'; ctx.font = `bold ${fsL}px Helvetica Neue, Arial, sans-serif`; ctx.fillStyle = '#c6ced6';
    ctx.fillText('L', lx + hw * 0.27, by + 4 + fsL); ctx.fillText('R', lx + hw * 0.73, by + 4 + fsL);
    const fq = Math.min(fit(r0(D.qty.l), hw * 0.44, fsV0), fit(r0(D.qty.r), hw * 0.44, fsV0));
    ctx.font = `bold ${fq}px Helvetica Neue, Arial, sans-serif`; ctx.fillStyle = '#fff';
    ctx.fillText(r0(D.qty.l), lx + hw * 0.27, by + 6 + fsL + fq); ctx.fillText(r0(D.qty.r), lx + hw * 0.73, by + 6 + fsL + fq);
    ctx.font = `bold ${fsL}px Helvetica Neue, Arial, sans-serif`; ctx.textAlign = 'left'; ctx.fillText('Total', lx + 4, by + H4 - 6);
    ctx.font = `bold ${fq}px Helvetica Neue, Arial, sans-serif`; ctx.textAlign = 'right'; ctx.fillText(r0(D.qty.tot), lx + hw - 4, by + H4 - 6);
    const kv = (yy, k, v) => {
      ctx.font = `bold ${fsL}px Helvetica Neue, Arial, sans-serif`; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(k, rxx + 4, yy);
      ctx.font = `bold ${fit(v, hw * 0.45, fsV0 - 1)}px Helvetica Neue, Arial, sans-serif`; ctx.textAlign = 'right'; ctx.fillText(v, rxx + hw - 4, yy);
    };
    _engBox(rxx, by, hw, bh2, 'Battery');
    kv(by + 4 + fsL + 2, 'AMPS', String(D.bat.a)); kv(by + bh2 - 5, 'Volts', String(D.bat.v));
    _engBox(rxx, by + bh2 + G, hw, H4 - bh2 - G, 'ACCP');
    kv(by + H4 - 5, 'PSI', String(D.accp));
  }
  ctx.restore();
}
// NP1 · NR · NP2 막대 — 0~120%. 빨간 선 106%(넘침) · NR 은 90%(처짐)에도 빨간 선
const NPNR_MAX = 120;
function drawNpNr(x, y, w, h, P) {
  _engBox(x, y, w, h, 'NP/NR %');
  const vals = [['NP1', P.e1.np], ['NR', P.nr], ['NP2', P.e2.np]];
  const n = vals.length, colW = (w - 8) / n, barW = clamp(colW * 0.45, 6, 14);
  const top = y + 30, bot = y + h - 6, bh = bot - top;
  const vToY = v => bot - bh * clamp(v, 0, NPNR_MAX) / NPNR_MAX;
  const kuh = KUH_HUMS && typeof kuhEisBand === 'function';
  vals.forEach(([lbl, v], i) => {
    const cx = x + 4 + colW * (i + 0.5);
    ctx.font = 'bold 8px Helvetica Neue, Arial, sans-serif'; ctx.fillStyle = '#c6ced6'; ctx.textAlign = 'center';
    ctx.fillText(lbl, cx, y + 13);
    ctx.font = `bold ${clamp(colW * 0.38, 9, 13)}px Helvetica Neue, Arial, sans-serif`;
    // NR 은 자동회전 RPM 수정표의 띠(녹 88~110 · 황 84~88/110~114 · 적) · NP 는 106% 넘으면 빨강
    // 흰수리는 교범 띠(36f-kuhlim.js) — NP 녹 ≤104 · 황 104~119 · 적 >119 / NR 동력 96~104 · 무동력(NR ≥ NP+2) 88~110 · 황 84~88 · 110~114
    //   (로터가 50% 아래로 서 있거나 도는 중이면 색을 넣지 않는다 — 시동 · 멈춤)
    const kb = kuh ? (lbl === 'NR' && v < 50 ? 'g' : kuhEisBand(lbl === 'NR' ? 'nr' : 'np', v, P)) : null;
    const band = kb ? { g: 'ok', y: 'yel', r: 'red' }[kb] : lbl === 'NR' ? (v > NR_HIGH_RED || v < NR_LOW_RED ? 'red' : v > NR_HIGH || v < NR_LOW_YEL ? 'yel' : 'ok') : (v > 106 ? 'red' : 'ok');
    const warn = band === 'red';
    ctx.fillStyle = band === 'red' ? '#ff5555' : band === 'yel' ? '#ffcc00' : '#ffffff';
    ctx.fillText(Math.round(v), cx, y + 26);
    if (bh > 10) {
      const bx = cx - barW / 2;
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(bx, top, barW, bh);
      ctx.strokeStyle = '#3a4653'; ctx.strokeRect(bx + 0.5, top + 0.5, barW - 1, bh - 1);
      ctx.fillStyle = band === 'red' ? '#ff4444' : band === 'yel' ? '#ffcc00' : '#22dd55';
      ctx.fillRect(bx + 1, vToY(v), barW - 2, bot - vToY(v));
      const line = (lv, c) => { const ly = Math.round(vToY(lv)) + 0.5; ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(bx - 2, ly); ctx.lineTo(bx + barW + 2, ly); ctx.stroke(); ctx.lineWidth = 1; };
      if (kuh) { kuhEisScale(lbl === 'NR' ? 'nr' : 'np', P).lines.forEach(([lv, c]) => line(lv, c)); if (lbl !== 'NR') line(100, '#ffffff'); }
      else if (lbl === 'NR') { line(NR_HIGH_RED, '#ff4444'); line(NR_HIGH, '#ffcc00'); line(NR_LOW_YEL, '#ffcc00'); line(NR_LOW_RED, '#ff4444'); }
      else { line(106, '#ff4444'); line(100, '#ffffff'); }
    }
  });
}

// ── 스톱워치(HSI 오른쪽 아래 — 메시지 시현창 · HOCAS 창 아래, HOCAS 와 같은 폭) ── FCP 의 STOP WATCH 를 옮겼다
// 시계 모드: 현재 시각 + [STOP WATCH] · 스톱워치 모드: 경과 시간 + [GO/STP] [RST] [TIME]. 칸을 누르면 그 동작(_swHit · onPfdTap)
let _swHit = [];
let _pfdMsgBottom = NaN;   // 메시지 시현창의 아래끝(drawHSI 가 그 프레임에 적는다) — HOCAS 가 그 아래로
function drawStopwatch(x, y, w, h, cxC, RC0) {
  if (!(w >= 40) || !(h >= 40)) return;
  const RC = RC0 || hsiRightCol(x, y, w, h, cxC);
  const bx = RC.left, bw = RC.width, by = RC.swY, bh = RC.swH, fs = RC.fs;
  const sw = typeof _swMode !== 'undefined' && _swMode === 'sw';
  const run = sw && typeof SW !== 'undefined' && SW.running;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = '#446688'; ctx.lineWidth = 1; ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
  // 윗줄 — 이름표 · 시각
  ctx.textBaseline = 'alphabetic';
  // 칸이 좁으면(3D 에 겹친 작은 계기) 이름표를 빼고 시각만 — 글자가 겹치지 않게
  const tTxt = swText();
  ctx.font = `bold ${fs * 1.25}px Helvetica Neue, Arial, sans-serif`;
  const tW = ctx.measureText(tTxt).width;
  ctx.font = `bold ${fs * 0.8}px Helvetica Neue, Arial, sans-serif`;
  const lbl = sw ? 'SW' : 'TIME';
  if (ctx.measureText(lbl).width + tW + 14 <= bw) {
    ctx.fillStyle = '#8ac6ff'; ctx.textAlign = 'left';
    ctx.fillText(lbl, bx + 4, by + fs * 1.45);
  }
  ctx.font = `bold ${fs * 1.25}px Helvetica Neue, Arial, sans-serif`;
  ctx.fillStyle = sw ? (run ? '#22e022' : '#ffffff') : '#ffffff'; ctx.textAlign = 'right';
  ctx.fillText(tTxt, bx + bw - 4, by + fs * 1.55);
  // 아랫줄 — 버튼
  const btns = sw ? [[run ? 'STP' : 'GO', 'swToggle', run], ['RST', 'swReset', false], ['TIME', 'swSetMode:clock', false]]
                  : [['STOP WATCH', 'swSetMode:sw', false]];
  const gy = by + fs * 2.0, gh = bh - fs * 2.0 - 4, gap = 3, gw = (bw - 8 - gap * (btns.length - 1)) / btns.length;
  const hits = [];
  btns.forEach(([t, act, on], i) => {
    const gx = bx + 4 + i * (gw + gap);
    ctx.fillStyle = on ? '#14451a' : '#1c232b'; ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeStyle = on ? '#22e022' : '#5a6672'; ctx.strokeRect(gx + 0.5, gy + 0.5, gw - 1, gh - 1);
    ctx.fillStyle = on ? '#7fffb0' : '#cfd6dc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `bold ${Math.min(fs * 0.85, gw / Math.max(3, t.length) * 1.6)}px Helvetica Neue, Arial, sans-serif`;
    ctx.fillText(t, gx + gw / 2, gy + gh / 2 + 1);
    hits.push({ x: gx, y: gy, w: gw, h: gh, act });
  });
  ctx.restore();
  // 본 PFD 캔버스에서만 누름 자리를 기억한다(3D 에 겹친 계기는 그림만)
  if (!cvs.dataset.noFcp) _swHit = hits;
}
// PFD 를 누른 자리(캔버스 px)가 스톱워치 버튼이면 그 동작 — 09-cdu.js onPfdTap 이 먼저 묻는다
function swHitTest(px, py) {
  const b = _swHit.find(r => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h);
  if (!b) return false;
  if (b.act === 'swToggle') swToggle();
  else if (b.act === 'swReset') swReset();
  else if (b.act.startsWith('swSetMode:')) swSetMode(b.act.split(':')[1]);
  return true;
}

// ── PFD 메시지 시현창(HSI 오른쪽 위 바람 정보 아래) ──
// UPPER · LOWER 콘솔 스위치와 엔진 상태를 따라 켜진다. 황색은 주의, 녹색은 상태 알림.
//   PITOT OFF(황) — PITOT HEAT 가 OFF 일 때(AUTO · ON 이면 없음)
//   1 · 2 GEN OFF(황) — 그 GEN 스위치 OFF(또는 엔진이 멎어 발전기가 버스에 없음)
//   PARKING BRAKE SET(녹) — 파킹 브레이크 SET
//   1 · 2 ENG A/I ON(녹) — 그 엔진 ANTI ICE 스위치 ON, 또는 NgR 87.5 % 이하면 늘
//   NLG LOCK(녹) — NOSE WHEEL LOCK
//   EMER FLOATS ARMED(녹) — 비상부주 FLOATS 스위치 ARMED
const PFD_MSG_AMBER = '#ffb000', PFD_MSG_GREEN = '#22e022', PFD_AI_NGR = 87.5;
function pfdMsgs() {
  const ov = (id, d) => { try { const v = typeof ovhdGet === 'function' ? ovhdGet(id) : undefined; return v === undefined ? d : v; } catch (e) { return d; } };
  let P = null;
  try { P = engParams(); } catch (e) { _swallow(e); }
  const out = [];
  if (ov('pitotHeat', 'AUTO') === 'OFF') out.push({ t: 'PITOT HEAT', c: PFD_MSG_AMBER });
  // (CDU 키 고착은 CAS 가 아니라 System Message — PFD 왼쪽 위 MSG · pfdSysMsgs)
  // 1 · 2 GEN(황) — 그 발전기가 버스에 없을 때(UPPER GEN 스위치 OFF, 또는 NR 이 84% 아래 — GEN 은 MGB 에 물려 있다 · 18-system.js elecState)
  let E = null;
  try { if (typeof elecState === 'function') E = elecState(); } catch (e) { _swallow(e); }
  [1, 2].forEach(n => {
    const on = E ? E['gen' + n] : ov('gen' + n, 'ON') === 'ON';
    if (!on) out.push({ t: `${n} GEN`, c: PFD_MSG_AMBER });
  });
  // AFCS CAS(23-afcs.js afcsCas) — AFCS FAIL(적) · 1 · 2 APM OFF · AFCS DEGRADED · BOTH ON AHRS/ADC(황)
  try { if (typeof afcsCas === 'function') out.unshift(...afcsCas()); } catch (e) { _swallow(e); }
  // UPLIM · DH 고도 경고(01-state.js altLimMsgs) — UPLIM(황) · LOW ALTITUDE(적 · 음성 MINIMUMS)
  try { out.unshift(...altLimMsgs()); } catch (e) { _swallow(e); }
  // 연료 계통 CAS(18-system.js fuelCas) — 1 · 2 F/L PRES · FUEL IMBALANCE · FUEL 1 · 2 LOW(황) · FUEL XFEED(녹)
  try { if (typeof fuelCas === 'function') fuelCas().forEach(m => out.push({ t: m.t, c: m.amber ? PFD_MSG_AMBER : PFD_MSG_GREEN })); } catch (e) { _swallow(e); }
  // 하부 콘솔 레버 SET, 또는 SIM 스페이스 두 번(simParkBrakeOn). 걸린 채 활주 착륙하면 빨갛게(simParkWarnOn)
  let park = ov('parkBrake', 'RELEASE') === 'SET', parkWarn = false;
  try { if (typeof simParkBrakeOn === 'function' && simParkBrakeOn()) park = true; } catch (e) { _swallow(e); }
  try { parkWarn = park && typeof simParkWarnOn === 'function' && simParkWarnOn(); } catch (e) { _swallow(e); }
  if (park) out.push({ t: 'PRK ON', c: parkWarn ? '#ff3030' : PFD_MSG_GREEN });
  [1, 2].forEach(n => {
    const ng = P ? (n === 1 ? P.e1 : P.e2).ng : 100;
    if (ov('engAi' + n, 'OFF') === 'ON' || ng <= PFD_AI_NGR) out.push({ t: `${n} ENG A/I ON`, c: PFD_MSG_GREEN });
  });
  // APU — CONTR ON 뒤 약 17초에 'APU ON', 그 뒤 APU/GPU 스위치 APU GEN 이면 'APU GEN'(18-system.js apuRunning)
  try {
    if (typeof apuRunning === 'function' && apuRunning()) {
      out.push({ t: 'APU ON', c: PFD_MSG_GREEN });
      if (ov('apuGen', 'OFF') === 'APU GEN') out.push({ t: 'APU GEN', c: PFD_MSG_GREEN });
    }
  } catch (e) { _swallow(e); }
  if (ov('noseLock', 'UNLOCK') === 'LOCK') out.push({ t: 'NLG LOCK', c: PFD_MSG_GREEN });
  if (ov('fltArmSw', 'OFF') === 'ARMED') out.push({ t: 'EMER FLOATS ARMED', c: PFD_MSG_GREEN });
  // 흰수리 착륙등 · 서치라이트(35-kuhgrip.js) — 켜져 있으면 녹색 조언
  try {
    if (typeof kgOn === 'function' && kgOn()) {
      if (typeof _kgLdg === 'function' && _kgLdg()) out.push({ t: 'LDG LT ON', c: PFD_MSG_GREEN });
      if (typeof kgLt !== 'undefined' && kgLt.srch) out.push({ t: 'SRCH LT ON', c: PFD_MSG_GREEN });
    }
  } catch (e) { _swallow(e); }
  // 결빙(29-env.js) — ICE DETECTED · n ENG ICING · PITOT ICING(황)
  try { if (typeof iceCas === 'function') out.push(...iceCas()); } catch (e) { _swallow(e); }
  // TCAS(33-train4.js) — TA 황색 · RA 빨강(올라라 · 내려라)
  // 전기(36-kuhsys.js) — n TRU · BATT LOW(주의)
  try { if (typeof elecCas === 'function') out.push(...elecCas()); } catch (e) { _swallow(e); }
  // T700 FADEC(36-kuhsys.js) — n ENG STRT(조언) · n ENG FAULT · n FADEC(주의)
  try { if (typeof fadecCas === 'function') out.push(...fadecCas()); } catch (e) { _swallow(e); }
  // S-92 계통 고장(63-s92.js) — n HYD PRES · BACKUP HYD PRES(주의) · MGB OIL PRES · TEMP(경고) · BACKUP PUMP ON · MGB BYP ON(조언)
  try { if (typeof s92FailCas === 'function') out.push(...s92FailCas()); } catch (e) { _swallow(e); }
  try { if (typeof gnssCas === 'function') out.push(...gnssCas()); } catch (e) { _swallow(e); }   // GPS 끊김 · RAIM(66-gnss.js)
  // 화재 · 소화(36a-fire.js) — n ENGINE FIRE · APU FIRE(경고) · FIRE EXTG M/R(조언)
  try { if (typeof fireCas === 'function') out.push(...fireCas()); } catch (e) { _swallow(e); }
  // EXT PWR(AC GPU 연결) · E-PUMP ON(비상 유압 펌프) — 조언(KUH CAS 3/4)
  if (E && E.gpuConn) out.push({ t: 'EXT PWR', c: PFD_MSG_GREEN });
  try { if (typeof hydEmerPump === 'function' && hydEmerPump()) out.push({ t: 'E-PUMP ON', c: PFD_MSG_GREEN }); } catch (e) { _swallow(e); }
  // R-FUEL — 귀환 연료(BINGO) 도달(39-train5.js bingoSt) · 흰수리 갈래
  try { if (acIs('aw189') && typeof bingoSt !== 'undefined' && bingoSt.lvl >= 2) out.push({ t: 'R-FUEL', c: PFD_MSG_AMBER }); } catch (e) { _swallow(e); }
  // 교관이 넣은 CAS 고장(36b-kuhcas.js — 교범 시현 조건 목록)
  try { if (typeof kuhCasMsgs === 'function') out.push(...kuhCasMsgs()); } catch (e) { _swallow(e); }
  // SIM 경고 · 주의(KUH-1CG SDS 31-50-04) — n ENG OUT · LOW ROTOR RPM(적) · IAS(황 · VNE 넘김)
  try {
    if (simModeOn && typeof simEngSt !== 'undefined') {
      const air = typeof _simOnGnd !== 'undefined' ? !_simOnGnd : true;
      [1, 2].forEach(n => { if (simEngSt[n] === 'OFF' && (air || simEngSt[3 - n] === 'FLY')) out.push({ t: `${n} ENG OUT`, c: '#ff3030' }); });
      if (typeof simRpmLow === 'function' && simRpmLow()) out.push({ t: 'LOW ROTOR RPM', c: '#ff3030' });
      if (typeof simOverVne === 'function' && simOverVne()) out.push({ t: 'IAS', c: PFD_MSG_AMBER });
    }
  } catch (e) { _swallow(e); }
  // (TCAS 는 CAS 가 아니다 — 자세계 위 TRAFFIC 알림 · 피치 · 승강계 띠로 보인다: drawTcasPfd)
  return out;
}

// ── HOCAS 표시 ── FCP 의 HOCAS 버튼으로 켠다. HSI 왼쪽(바람 표시와 TAS 줄 사이)에
// 사이클릭(전후·좌우)과 페달이 가운데(중립)인지, 한쪽으로 얼마나 치우쳤는지 보여 준다.
//   ● 조종 장치(조이스틱·화면 조종간)가 지금 밀려 있는 자리 — 가운데면 초록, 치우치면 호박색
//   ○ (SIM) 트림이 잡고 있는 자리 — 손을 놓으면 기체는 이 자세로 간다
// 사이클릭은 위가 앞(밀기)·오른쪽이 오른쪽, 페달은 오른쪽이 오른 페달이다.
let hocasOn = false;
const HOCAS_DEAD = 0.05;          // 이 안이면 가운데(중립)로 본다
// (켜기 · CTR · DEFAULT 는 CDU 의 Aircraft Systems → HOCAS 칸 — 18-system.js)
function toggleHocas() {
  hocasOn = !hocasOn;
  // 켜면 SYSTEM 창에 HOCAS 화면을 띄운다(HALF 면 고른 반쪽 · 다른 쪽은 TCAS)
  // 끄면 HOCAS 를 띄우기 전 화면으로 돌린다
  try {
    if (typeof sysPageSet === 'function') {
      if (hocasOn) { if (sysPage !== 'asys_hocas') toggleHocas._prev = sysPage; sysPageSet('asys_hocas'); }
      else if (sysPage === 'asys_hocas') sysPageSet(toggleHocas._prev && toggleHocas._prev !== 'asys_hocas' ? toggleHocas._prev : (sysLayout === 'HALF' ? 'tcas' : 'asys_fuel'));
    }
  } catch (e) { _swallow(e); }
  try { drawPFD(); } catch (e) { _swallow(e); }
  try { if (typeof _hocasCduRefresh === 'function') _hocasCduRefresh(); } catch (e) { _swallow(e); }
}
// CTR — 손을 뗀 지금 자리를 조종간·페달의 가운데로(12-joystick.js joyRecenter)
function hocasCenter() {
  let ok = false;
  try { ok = typeof joyRecenter === 'function' && joyRecenter(); } catch (e) { _swallow(e); }
  try { drawPFD(); } catch (e) { _swallow(e); }
  try { if (typeof _hocasCduRefresh === 'function') _hocasCduRefresh(); } catch (e) { _swallow(e); }
  return ok;
}
// DEFAULT — 저장한 가운데를 지우고 기본값으로(12-joystick.js joyNeutralDefault)
function hocasDefault() {
  let ok = false;
  try { ok = typeof joyNeutralDefault === 'function' && joyNeutralDefault(); } catch (e) { _swallow(e); }
  try { drawPFD(); } catch (e) { _swallow(e); }
  try { if (typeof _hocasCduRefresh === 'function') _hocasCduRefresh(); } catch (e) { _swallow(e); }
  return ok;
}
function hocasAxes() {
  let a = { roll: 0, pitch: 0, yaw: 0 };
  try { if (typeof simModeAxes === 'function') a = simModeAxes(); } catch (e) { _swallow(e); }
  const trim = (simModeOn && typeof simTrimAct !== 'undefined')
    ? { roll: simTrimAct.roll / SIM_BANK_MAX, pitch: simTrimAct.pitch / SIM_PITCH_MAX } : null;
  // 컬렉티브 — SIM 에서는 레버가 요구하는 토크(%, 0…140 · AFCS 가 몰면 그 값), 아니면 레버 자리
  let coll = null;
  try {
    const cfg = (typeof joyAxes === 'object' && joyAxes) ? joyAxes.coll : null;
    const hov = () => { try { return hoverTqRef() / SIM_LEVER_TOP; } catch (e) { return null; } };
    if (simModeOn && typeof simTqCmd === 'number') coll = { frac: simTqCmd / SIM_LEVER_TOP, tq: simTqCmd, hov: hov() };
    else if (cfg) coll = { frac: cfg.abs ? (joyAxRaw('coll') + 1) / 2 : ((a.coll || 0) + 1) / 2, tq: null, hov: null };
    // SIM 조종을 켜기 전(레버 배정도 없을 때)에도 막대가 비지 않게 — 지금 걸린 토크를 레버 자리로 보인다
    // (종전에는 3D Only 에서 FLY 로 SIM 을 켠 뒤에야 컬렉티브가 나타났다)
    else { const tq = Math.max(0, +S.tq || 0); coll = { frac: tq / SIM_LEVER_TOP, tq, hov: hov() }; }
  } catch (e) { _swallow(e); }
  return { roll: a.roll || 0, pitch: a.pitch || 0, yaw: a.yaw || 0, trim, coll };
}
// HSI 오른쪽 아래 칸의 자리 — HOCAS 창과 그 아래 스톱워치가 같은 왼쪽 · 폭으로 선다
// ── 자세계 오른쪽 칸(실기 PFD 의 오른쪽 위) — 메시지 시현창(위) · HOCAS · 스톱워치(아래) ──
let _pfdSideMsgs = false;
// ════════ CAS(승무원 경고 · KUH-1CG CWS — SDS 31-50-04 · FLM) ════════
//   pfdMsgs() 가 계통마다 지금 켜진 메시지를 내면, 여기서 등급(경고 적 · 주의 황 · 조언 녹) · 발생 시각 · 승인(ACK)을 붙여 관리한다
//   · 정렬: 경고 > 주의 > 조언, 같은 등급은 최근 것이 위
//   · 창: 한 번에 최대 20줄(창 높이에 들어가는 만큼) — 넘치면 맨 아래 'n↑ m↓', 소프트키 CAS 의 UP · DN 으로 한 줄씩 넘긴다.
//     경고는 넘기지 않고 늘 맨 위에 고정, 주의 · 조언만 넘어간다
//   · 새 경고 · 주의는 점멸 + MWP WARN/CAUT 램프 + 소프트키 12 WARN ACK/CAUT ACK 점멸 + 음성(ICS)
//     승인(MWP 램프 · 소프트키 12 · 사이클릭 MEP/RST) → 모두 점멸 멈춤 · 램프 끔 · 음성 멈춤. 메시지는 원인이 풀릴 때까지 남는다
//   · 조언은 점멸 · 램프 · 음성 없음
const CAS_MAX_LINES = 20;
const CAS_W = new Set(['1 ENGINE FIRE', '2 ENGINE FIRE', 'APU FIRE', 'MGB FIRE', '1 ENG OUT', '2 ENG OUT', 'LOW ROTOR RPM', 'LOW ALTITUDE', 'MGB TOT P', 'AFCS FAIL']);
const CAS_A = new Set(['APU GEN', 'APU ON', 'EXT PWR', '1 ENG STRT', '2 ENG STRT', 'E-PUMP ON', 'PRK ON', 'NLG LOCK', 'SRCH LT ON', 'LDG LT ON',
  'FIRE EXTG M', 'FIRE EXTG R', '1 ENG A/I ON', '2 ENG A/I ON', 'FUEL XFEED', 'EMER FLOATS ARMED']);
// 음성(ICS · 교범 '주의경고정보(Aural) 목록' 15개) — [말, 되풀이, 우선순위(작을수록 먼저)].
//   여기에 없는 주의는 14 "CAUTION, CAUTION"(되풀이 — IAS · STALL · R-FUEL 은 제 음성) · 없는 경고 · 조언은 음성 없음
const CAS_VOICE = {
  'LOW ALTITUDE': ['MINIMUMS', false, 1],
  '1 ENGINE FIRE': ['ENGINE 1 FIRE, ENGINE 1 FIRE', true, 2], '2 ENGINE FIRE': ['ENGINE 2 FIRE, ENGINE 2 FIRE', true, 3],
  'APU FIRE': ['APU FIRE, APU FIRE', true, 4], 'MGB FIRE': ['MGB FIRE, MGB FIRE', true, 5],
  '1 ENG OUT': ['ENGINE 1 OUT, ENGINE 1 OUT', true, 6], '2 ENG OUT': ['ENGINE 2 OUT, ENGINE 2 OUT', true, 7],
  'LOW ROTOR RPM': ['ROTOR LOW', true, 8], 'IAS': ['AIRSPEED, AIRSPEED', true, 9], 'STALL': ['STALL, STALL', true, 10],
  'AFCS FAIL': ['AFCS FAIL, AFCS FAIL', true, 11], 'MGB TOT P': ['MGB PRESSURE, MGB PRESSURE', true, 12],
  'BLADE': ['BLADE, BLADE', true, 13], 'R-FUEL': ['BINGO, BINGO', true, 15],
};
const CAS_VOICE_CAUT = ['CAUTION, CAUTION', true, 14];
// 제 음성을 따로 내는 것(TCAS — 33-train4.js) — CAS 음성에서 뺀다
const CAS_NOVOICE = /^(TRAFFIC|TCAS RA)/;
const CAS_REPEAT_MS = 3500;
const casAct = new Map();          // 글자 → { t, c, lvl, seq, ack, spoken }
let casSeq = 0, casScroll = 0, casLastView = { up: 0, dn: 0 }, casMepT = 0, casVoiceT = 0, casVoiceOn = true;
let pfdCasLines = CAS_MAX_LINES;   // 창에 들어가는 줄 — 그릴 때 창 높이로 정한다
function casLevel(t, c) {
  const s = String(c || '').toLowerCase();
  if (CAS_W.has(t) || s === '#ff3030') return 1;
  if (CAS_A.has(t) || s === String(PFD_MSG_GREEN).toLowerCase()) return 3;
  return 2;
}
function casUpdate() {
  let raw = [];
  try { raw = appHookPipe('casRaw', pfdMsgs()); } catch (e) { _swallow(e); }   // 흰수리 MC 1 · 2 고장 — 대부분 안 보임(36l-kuhsys5.js)
  const seen = new Set();
  raw.forEach(m => {
    if (!m || !m.t || seen.has(m.t)) return;
    seen.add(m.t);
    const lvl = casLevel(m.t, m.c), o = casAct.get(m.t);
    if (!o) casAct.set(m.t, { t: m.t, c: m.c, lvl, seq: ++casSeq, ack: lvl === 3, spoken: false });
    else { o.c = m.c; if (o.lvl !== lvl) { o.lvl = lvl; if (lvl < 3) o.ack = false; } }
  });
  [...casAct.keys()].forEach(k => { if (!seen.has(k)) casAct.delete(k); });   // 원인이 풀리면 바로 지운다
}
function casSorted() { return [...casAct.values()].sort((a, b) => a.lvl - b.lvl || b.seq - a.seq); }
// 창에 보일 줄 — 경고 고정 · 주의 · 조언은 casScroll 부터
// commit 이 거짓이면(3D 위에 겹친 PFD · 조종석 MFD 처럼 본 PFD 가 아닌 캔버스) 넘김 자리 · 소프트키 상태를 건드리지 않는다
//   — 크기가 다른 두 캔버스가 번갈아 그리며 줄 수가 오락가락해 소프트키 CAS 가 깜박이던 일(Cockpit 모드 · PFD 팝아웃)
function casView(lines, commit = true) {
  casUpdate();
  const L = clamp(lines | 0, 2, CAS_MAX_LINES);
  const all = casSorted(), W = all.filter(m => m.lvl === 1), R = all.filter(m => m.lvl !== 1);
  if (W.length + R.length <= L) { if (commit) { casScroll = 0; casLastView = { up: 0, dn: 0 }; } return { list: all, tag: '', up: 0, dn: 0 }; }
  const w = W.slice(0, Math.min(W.length, L - 1));
  const slots = Math.max(0, L - 1 - w.length);
  const sc = clamp(R.length - slots, 0, casScroll);
  const up = sc, dn = Math.max(0, R.length - sc - slots);
  if (commit) { casScroll = sc; casLastView = { up, dn }; }
  return { list: [...w, ...R.slice(sc, sc + slots)], tag: `${up ? up + '↑' : ''}${up && dn ? '  ' : ''}${dn ? dn + '↓' : ''}`, up, dn };
}
// 본 PFD 캔버스에 그리는 중인가(줄 수 · 넘김을 정하는 쪽)
function pfdMainCvs() { return typeof cvs !== 'undefined' && cvs && cvs.id === 'pfd'; }
function pfdCasOverflow() { try { const v = casView(pfdCasLines); return v.up + v.dn > 0; } catch (e) { return false; } }
function pfdCasStep(d) { casScroll = Math.max(0, casScroll + d); try { casView(pfdCasLines); drawPFD(); } catch (e) { _swallow(e); } }
function pfdCasCanUp() { return casLastView.up > 0; }
function pfdCasCanDn() { return casLastView.dn > 0; }
// 승인 대기 — 'W'(경고 · 적) · 'C'(주의 · 황) · ''
function casAckPending() {
  casUpdate();
  let c = false;
  for (const m of casAct.values()) { if (m.ack) continue; if (m.lvl === 1) return 'W'; if (m.lvl === 2) c = true; }
  return c ? 'C' : '';
}
// 승인 — MWP 램프 · 소프트키 12(WARN ACK/CAUT ACK) · 사이클릭 MEP/RST 가 모두 여기로
function casAckAll(src) {
  casUpdate();
  casAct.forEach(m => { if (m.lvl < 3) m.ack = true; });
  if (src === 'MEP') casMepT = performance.now();
  try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { _swallow(e); }
  try { drawPFD(); } catch (e) { _swallow(e); }
  try { if (typeof pfdSkRender === 'function') pfdSkRender(); } catch (e) { _swallow(e); }
  try { if (typeof cduMode === 'function' && cduMode() === 'CAS_LIST' && typeof cduRerender === 'function') cduRerender(); } catch (e) { _swallow(e); }
}
// 음성 — 승인하지 않은 것 중 우선순위(CAS_VOICE 셋째 값)가 가장 앞인 것 하나를 3.5 초마다(되풀이),
//   한 번만인 것(LOW ALTITUDE "MINIMUMS")은 처음 한 번 · 같은 순위는 최근 것
function casVoiceStep(now) {
  if (!casVoiceOn) return;
  const c = casSorted().filter(m => !m.ack && m.lvl < 3 && !CAS_NOVOICE.test(m.t)).map(m => ({ m, v: CAS_VOICE[m.t] || (m.lvl === 2 ? CAS_VOICE_CAUT : null) }))
    .filter(x => x.v && (x.v[1] || !x.m.spoken)).sort((a, b) => a.v[2] - b.v[2]);
  if (!c.length) return;
  const top = c[0];
  if (!top.m.spoken || (top.v[1] && now - casVoiceT >= CAS_REPEAT_MS)) {
    top.m.spoken = true; casVoiceT = now;
    try { if (typeof _say === 'function') _say(top.v[0]); } catch (e) { _swallow(e); }
  }
}
// System Message(PFL/MFL — 항전장비 자체진단) — CAS 창이 아니라 PFD 왼쪽 위 MSG 로
function pfdSysMsgs() {
  const out = [];
  if (typeof cduKeyStuck !== 'undefined' && cduKeyStuck) out.push('CDU KEY STUCK');
  try { if (typeof kuhSysMsgs === 'function') out.push(...kuhSysMsgs()); } catch (e) { _swallow(e); }   // GRA SERVICE · 엔진 PFL · CVFDR(36-kuhsys.js)
  return out;
}
let _mwpR = null;
// MWP(주 경고 패널 · 교범 '주경고패널(MWP)') — FMA 오른쪽에 기장석(Pilot) 꼴: REV │ CAUT ◂PRESS TO RESET▸ WARN, 그 옆에 MSG(시스템 메시지).
//   WARN · CAUT 를 누르면 승인(경고 해제) · REV 를 누르면 Reversionary Mode(PFD · MFD 통합모드) 켬 · 다시 누르면 정상
//   소등: 빈 어두운 칸(글자 없음) · 점등 Day: WARN 적색 바탕 · CAUT · REV 어두운 칸에 황색 글자
//   Night · NVG(UPPER DISPLAY 스위치): 칸 사이 'PRESS TO RESET' 화살표 · 가르는 줄이 녹색으로 빛난다(계기 조명 INST LTS)
function drawMwp(L) {
  if ((cvs.dataset.noFcp || cvs._ckPfdOff) && typeof CKPIT_KUH !== 'undefined' && CKPIT_KUH) return;   // 흰수리 조종석(PFD · MFD) — 계기판에 실물 MWP 가 따로 있다(36c-kuhpanel.js)
  const fc = fmaCells(L.ai.x, L.ai.w), y = L.ai.y + FMA_MARGIN, h = FMA_BOX_H, bw = 32, gap = 3, sep = 5, rs = 6;   // sep — REV │ CAUT · rs — CAUT ◂▸ WARN 사이
  const offs = [0, bw + gap + sep, 2 * bw + gap + sep + rs], wAll = 3 * bw + gap + sep + rs;
  const pend = casAckPending(), x0 = fc.x0 + fc.total + 8, lt = typeof lampTestOn !== 'undefined' && lampTestOn;   // Lamp Test — 램프 모두
  if (x0 + wAll > L.ai.x + L.ai.w - 2) return;
  const msgFits = x0 + wAll + gap + bw <= L.ai.x + L.ai.w - 2;
  let disp = 'DAY'; try { if (typeof ovhdGet === 'function') disp = ovhdGet('display') || 'DAY'; } catch (e) { _swallow(e); }
  const night = disp !== 'DAY', leg = night ? '#38e038' : '#c8ccd0';
  const lamps = [['REV', !!L.revOn || (typeof mfdRevPending === 'function' && mfdRevPending()), '#2a2a24', '#ffb000'],
                 ['CAUT', [...casAct.values()].some(m => m.lvl === 2 && !m.ack), '#2a2a24', '#ffb000'],
                 ['WARN', pend === 'W' || [...casAct.values()].some(m => m.lvl === 1 && !m.ack), '#e01818', '#3a0000']];
  ctx.save();
  ctx.font = `bold ${Math.max(8, h * 0.45)}px Helvetica Neue, Arial, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const R = {};
  lamps.forEach(([t, on0, bg, fg], i) => {
    const on = on0 || lt;
    const x = x0 + offs[i];
    ctx.fillStyle = on ? bg : '#1a1d20'; ctx.fillRect(x, y, bw, h);
    ctx.strokeStyle = on && t === 'WARN' ? bg : '#3a4048'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, bw - 1, h - 1);
    if (on) { ctx.fillStyle = fg; ctx.fillText(t, x + bw / 2, y + h / 2 + 1); }
    R[t] = { x, y, w: bw, h };
  });
  // REV │ CAUT 를 가르는 줄 · CAUT ◂ ▸ WARN(PRESS TO RESET) 화살표 — 낮엔 흰 · 밤 · NVG 는 녹색
  { const xs = R.REV.x + bw + (gap + sep) / 2; ctx.strokeStyle = leg; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(xs, y + 1); ctx.lineTo(xs, y + h - 1); ctx.stroke();
    const xa = R.CAUT.x + bw, xb = R.WARN.x, ym = y + h / 2; ctx.fillStyle = leg;
    ctx.beginPath(); ctx.moveTo(xa + 0.5, ym); ctx.lineTo(xa + 3.3, ym - 2.8); ctx.lineTo(xa + 3.3, ym + 2.8); ctx.closePath();
    ctx.moveTo(xb - 0.5, ym); ctx.lineTo(xb - 3.3, ym - 2.8); ctx.lineTo(xb - 3.3, ym + 2.8); ctx.closePath(); ctx.fill(); }
  // MSG — 시스템 메시지가 있으면 점멸
  const sm = pfdSysMsgs();
  if ((sm.length || lt) && msgFits) {                    // WARN 오른쪽(왼쪽 EIS 칸과 겹치지 않게)
    const x = x0 + wAll + gap, bl = lampBlink(1000);
    ctx.fillStyle = bl ? '#ffffff' : '#000'; ctx.fillRect(x, y, bw, h);
    ctx.strokeStyle = '#fff'; ctx.strokeRect(x + 0.5, y + 0.5, bw - 1, h - 1);
    ctx.fillStyle = bl ? '#000' : '#fff'; ctx.fillText('MSG', x + bw / 2, y + h / 2 + 1);
    R.MSG = { x, y, w: bw, h };
  }
  ctx.restore();
  if (!cvs.dataset.noFcp) _mwpR = R;
}
// TCAS TRAFFIC 알림 — FMA 아래 가운데(TA 황 · RA 적, 처음 5초 점멸 — 33-train4.js tcasAnn)
function drawTcasAnn(L) {
  const a = typeof tcasAnn === 'function' ? tcasAnn() : null; if (!a) return;
  const fc = fmaCells(L.ai.x, L.ai.w), h = FMA_BOX_H, y = L.ai.y + FMA_MARGIN + h + 6;
  ctx.save();
  ctx.font = `bold ${Math.max(10, h * 0.6)}px Helvetica Neue, Arial, sans-serif`;
  const w = ctx.measureText(a.txt).width + 14, x = fc.x0 + fc.total / 2 - w / 2;   // FMA 아래 가운데
  const on = !a.blink || lampBlink(800);
  ctx.fillStyle = on ? a.col : 'rgba(0,0,0,0.7)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = a.col; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = on ? (a.col === '#ff3030' ? '#fff' : '#000') : a.col; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(a.txt, x + 7, y + h / 2 + 1);
  ctx.restore();
}
function pfdMwpHit(px, py) {
  const R = _mwpR; if (!R) return false;
  const inR = r => r && px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  if (inR(R.WARN) || inR(R.CAUT)) { casAckAll('MWP'); return true; }
  if (inR(R.REV)) { try { if (typeof mfdRevPress === 'function') mfdRevPress(); } catch (e) { _swallow(e); } return true; }   // REV — 고장 대기면 2초 안에 대체 모드 · 아니면 내 자리 PFD · MFD 통합모드 켬 · 끔
  if (inR(R.MSG)) { uiToast('SYSTEM MESSAGE — ' + pfdSysMsgs().join(' · '), 'warn', 3000); return true; }
  return false;
}
// 점멸 — 승인하지 않은 경고 · 주의는 글자가 0.5 초마다 흐려진다(색은 그대로)
function casBlinkAlpha(m) { return m && m.lvl < 3 && m.ack === false && !lampBlink(1000) ? 0.25 : 1; }
setInterval(() => {
  try {
    casUpdate(); casVoiceStep(performance.now());
    if (typeof cduMode === 'function' && cduMode() === 'CAS_LIST' && typeof cduCasSync === 'function') cduCasSync();
  } catch (e) { _swallow(e); }
}, 250);
function drawPfdSideMsgs(S0, swY) {
  const all = pfdMsgs();
  _pfdMsgBottom = S0.y;
  ctx.save();
  let mfs = clamp(S0.w * 0.085, 8, 11);
  ctx.font = `bold ${mfs}px Helvetica Neue, Arial, sans-serif`;
  const widest = Math.max(ctx.measureText('20↑  20↓').width, ...all.map(m => ctx.measureText(m.t).width));
  if (widest > S0.w - 8) { mfs = Math.max(6, mfs * (S0.w - 8) / widest); ctx.font = `bold ${mfs}px Helvetica Neue, Arial, sans-serif`; }
  // 창 높이 — 스톱워치 위 4px 까지(HOCAS 가 있던 자리까지)
  const bh = Math.max(mfs * 1.3 + 6, (Number.isFinite(swY) ? swY - 4 : S0.y + S0.h) - S0.y);
  const lines = clamp(Math.floor((bh - 6) / (mfs * 1.3)), 2, CAS_MAX_LINES), main = pfdMainCvs();
  if (main) pfdCasLines = lines;
  const V = casView(lines, main), msgs = V.tag ? [...V.list, { t: V.tag, c: '#ffffff' }] : V.list;
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(S0.x, S0.y, S0.w, bh);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  let my = S0.y + 3 + mfs;
  msgs.forEach(m => { ctx.globalAlpha = casBlinkAlpha(m); ctx.fillStyle = m.c; ctx.fillText(m.t, S0.x + 4, my); my += mfs * 1.3; });
  ctx.globalAlpha = 1;
  _pfdMsgBottom = S0.y + bh;
  ctx.restore();
}
// HOCAS · 스톱워치 자리 — 자세계 오른쪽 칸이 있으면 그 칸 아래쪽, 없으면 종전대로 HSI 오른쪽 아래(hsiRightCol)
function pfdRightCol(L, W) {
  if (!L.sideOn) return hsiRightCol(L.hsi.x, L.hsi.y, L.hsi.w, L.hsi.h, W / 2);
  const S0 = L.side;
  const fs = clamp(S0.w * 0.085, 8, 11);
  const colW = 8, colGap = 6;
  const swH = Math.round(fs * 3.6 + 8), swY = S0.y + S0.h - swH;
  const box0 = clamp(S0.h * 0.40, 30, S0.w - 8 - colW - colGap);
  let box = box0;
  if (Number.isFinite(_pfdMsgBottom)) box = clamp((swY - 4) - (_pfdMsgBottom + 4) - (fs * 4.8 + 18), 30, box0);
  const bx = S0.x + 4 + Math.max(0, (S0.w - 8 - colW - colGap - box) / 2);
  return { fs, colW, colGap, box, bx, left: S0.x, width: S0.w, swH, swY };
}
// ── 오른쪽 아래 창(inset) — MAP(기수 위 움직이는 지도) · TCAS(TA ONLY 거리 고리). 누르거나 소프트키 Traffic Map 으로 바꾼다 ──
let _pfdInsetR = null;
function pfdInsetTcas() { try { return typeof skState !== 'undefined' && !!skState.tfcMap; } catch (e) { return false; } }
function pfdInsetToggle() {
  try { if (typeof skState !== 'undefined') { skState.tfcMap = !skState.tfcMap; if (typeof _skSave === 'function') _skSave(); } } catch (e) { _swallow(e); }
  try { if (typeof pfdSkRender === 'function') pfdSkRender(); } catch (e) { _swallow(e); }
  try { drawPFD(); } catch (e) { _swallow(e); }
}
function drawPfdInset(R0) {
  if (!(R0.w > 40 && R0.h > 60)) return;
  const tcas = pfdInsetTcas();
  ctx.save();
  ctx.beginPath(); ctx.rect(R0.x, R0.y, R0.w, R0.h); ctx.clip();
  ctx.fillStyle = '#05101a'; ctx.fillRect(R0.x, R0.y, R0.w, R0.h);
  const fs = clamp(R0.w * 0.07, 8, 11);
  if (!tcas && typeof ckMapDraw === 'function') {
    try { ckMapDraw(ctx, R0.x, R0.y, R0.w, R0.h); } catch (e) { _swallow(e); }
  } else {
    // TCAS — 기수 위 · 안쪽 2NM 점 고리 · 바깥 6NM 고리 · 내 기체
    const cx = R0.x + R0.w / 2, cy = R0.y + R0.h * 0.56, r = Math.min(R0.w, R0.h) * 0.40;
    ctx.strokeStyle = '#d8dde2'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.fillStyle = '#d8dde2'; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r / 3, cy + Math.sin(a) * r / 3, 1.4, 0, Math.PI * 2); ctx.fill(); }
    for (let i = 0; i < 36; i++) {                    // 바깥 고리 눈금(30° 마다 길게)
      const a = i / 36 * Math.PI * 2 - (S.hdg || 0) * D2R, l = i % 3 === 0 ? 7 : 3;
      ctx.beginPath(); ctx.moveTo(cx + Math.sin(a) * r, cy - Math.cos(a) * r); ctx.lineTo(cx + Math.sin(a) * (r - l), cy - Math.cos(a) * (r - l)); ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';                        // 내 기체
    ctx.beginPath(); ctx.moveTo(cx, cy - 8); ctx.lineTo(cx + 6, cy + 6); ctx.lineTo(cx, cy + 3); ctx.lineTo(cx - 6, cy + 6); ctx.closePath(); ctx.fill();
    ctx.font = `bold ${fs}px Helvetica Neue, Arial, sans-serif`; ctx.textAlign = 'left'; ctx.fillStyle = '#00e5ff';
    ctx.fillText('6 NM', cx + r * 0.72 + 2, cy + r * 0.72);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffffff';
    // 모드 줄(KUH-1CG FLM 그림 8) — TCAS : TA/RA · TA ONLY · STBY · TEST · ADS-B : AIRB
    const am = typeof tcasActMode === 'function' ? tcasActMode() : 'TA', test = typeof tcasTesting === 'function' && tcasTesting();
    ctx.fillText(`TCAS : ${test ? 'TEST' : am === 'STBY' ? 'STBY' : am === 'TA' ? 'TA ONLY' : 'TA/RA'}`, R0.x + R0.w - 4, R0.y + fs + 3);
    if (typeof tcasCfg !== 'undefined' && tcasCfg.adsb) ctx.fillText('ADS-B : AIRB', R0.x + R0.w - 4, R0.y + fs * 2 + 5);
    if (typeof tcasCfg !== 'undefined') { ctx.textAlign = 'right'; ctx.fillStyle = tcasCfg.motion ? '#00e5ff' : '#9aa5b0'; ctx.fillText(`Motion: ${tcasCfg.motion ? Math.round(tcasCfg.vect / 60 * 10) / 10 + 'MIN' : 'Off'}`, R0.x + R0.w - 4, R0.y + R0.h - 5); }
    ctx.textAlign = 'left'; ctx.fillStyle = '#00e5ff'; ctx.fillText('HDG UP', R0.x + 4, R0.y + fs + 3);
    // 다른 항공기(33-train4.js 교통) — 없으면 NO TRAFFIC
    const tg = (typeof tcasTargets === 'function') ? tcasTargets().filter(t => t.r <= 6.5 && (typeof tcasShow !== 'function' || tcasShow(t))) : [];
    if (tg.length || test) { try { tcasDrawInset(ctx, cx, cy, r); } catch (e) { _swallow(e); } }
    else { ctx.textAlign = 'left'; ctx.fillStyle = '#9aa5b0'; ctx.fillText(am === 'STBY' ? 'TCAS STBY' : 'NO TRAFFIC', R0.x + 4, R0.y + R0.h - 5); }
  }
  ctx.restore();
  ctx.strokeStyle = '#5a6672'; ctx.lineWidth = 1; ctx.strokeRect(R0.x + 0.5, R0.y + 0.5, R0.w - 1, R0.h - 1);
  if (!cvs.dataset.noFcp) _pfdInsetR = R0;   // 본 PFD 에서만 누름 자리(09-cdu.js onPfdTap)
}
function pfdInsetHit(px, py) {
  const r = _pfdInsetR;
  if (!r || px < r.x || px > r.x + r.w || py < r.y || py > r.y + r.h) return false;
  pfdInsetToggle(); return true;
}
function hsiRightCol(x, y, w, h, cxC) {
  const G = hsiGeom(x, y, w, h, cxC);
  const sideW = Math.max(60, G.rightW);
  const fs = clamp(sideW * 0.10, 8, 11);
  const colW = 8, colGap = 6;                      // HOCAS 오른쪽에 컬렉티브 막대
  const swH = Math.round(fs * 3.6 + 8);            // 스톱워치 칸 높이(시각 한 줄 + 버튼 한 줄)
  const box0 = Math.min(sideW - 8 - colW - colGap, h * 0.40);
  const bx = Math.min(x + w - 8 - box0 - colW - colGap, G.cx + G.r + 4 + (sideW - box0 - colW - colGap) / 2);
  // 메시지 시현창(바람 아래)을 가리지 않게 — 그 아래 남는 높이에 맞춰 HOCAS 만 줄인다(왼쪽 끝은 그대로 · 스톱워치는 제 폭)
  let box = box0;
  if (Number.isFinite(_pfdMsgBottom)) {
    const room = (y + h - 6 - swH - 4) - (_pfdMsgBottom + 4) - (fs * 4.8 + 18);
    box = clamp(room, 30, box0);
  }
  return { G, sideW, fs, colW, colGap, box, bx, left: bx - 4, width: box0 + colW + colGap + 8, swH, swY: y + h - 6 - swH };
}

// 같은 PFD 를 다른 캔버스에도 그린다 — 3D 화면에 겹쳐 띄우는 계기(07-sim.js pfdOverlayDraw).
// 그리는 함수들이 전역 cvs·ctx 에 그리므로 잠깐 바꿔 끼웠다가 되돌린다(그리기는 상태를 남기지
// 않으므로 한 프레임에 두 번 그려도 된다). 그 캔버스에는 data-no-fcp 를 달아 둔다.
function drawPfdTo(canvas) {
  const c0 = cvs, x0 = ctx;
  cvs = canvas; ctx = canvas.getContext('2d');
  try { drawPFD(); } finally { cvs = c0; ctx = x0; }
}

// ────────────────────────────────────────
// FLIGHT MODE ANNUNCIATOR (FMA)
// Three rectangular boxes at top of AI:  Left=Collective | Mid=Yaw/Roll | Right=Pitch
// ────────────────────────────────────────
// ── FMA geometry constants (used by drawFMA + click handler) ──
// FMA shows axis engagement state only; per-axis target values are drawn
// inside the right-column ALT tape and CRHT display headers instead.
const FMA_BOX_H  = 20;
const FMA_MARGIN = 2;
const FMA_GAP    = 3;
// AFCS 상태 띠(FMA)의 세 칸 — 칸 폭은 자세계 폭을 셋으로 나눈 것의 절반, 세 칸을 묶어 가운데에 둔다
// (그리기 drawFMA 와 PFD 누름 09-cdu.js onPfdTap 이 같은 자리를 쓴다)
function fmaCells(x, w) {
  let cellW = Math.floor((w - FMA_MARGIN * 2 - FMA_GAP * 2) / 3 / 2);
  // 속도계 · 고도계를 가운데로 모은 배치(pfdLayout — 넓이 420 이상)에서는 왼쪽 EIS 칸과 닿지 않게 그 사이에 둔다
  if (w >= 420) {
    const engW = Math.round(clamp(w * 0.27, 140, 300));
    cellW = Math.min(cellW, Math.floor((w - engW * 2 - 12 - FMA_GAP * 2) / 3));
  }
  const total = cellW * 3 + FMA_GAP * 2;
  return { cellW, x0: x + (w - total) / 2, total };
}

// ────────────────────────────────────────
// FLIGHT MODE ANNUNCIATOR  (mode labels only)
// ────────────────────────────────────────
function drawFMA(x, y, w) {
  const MARGIN = FMA_MARGIN, GAP = FMA_GAP, BOX_H = FMA_BOX_H;
  const { cellW, x0: FX0 } = fmaCells(x, w);
  const Y0     = y + MARGIN;
  // Determine active mode per axis.  Default ALT | HDG | IAS — each axis
  // gets its own distinct label, never duplicating ALT on two axes.
  //   Left   (collective): ALT or CRHT (or dim ALT when both holds are off)
  //   Middle (yaw/roll)  : HDG or GS when GSPD
  //   Right  (pitch)     : IAS — or GS when GSPD engaged
  let left, leftOn,
      mid = navApOn
        ? (holdOn && _holdPhase !== 'TOFIX'
             ? 'HOLD ' + (_holdEntry ? _holdEntry[0] : '')     // D=직진 P=평행 T=눈물방울
             : (holdOn ? 'HOLD ARM' : (_navDirectTo ? 'NAV DIR' : 'NAV')))
        : 'HDG',
      // HDG 는 걸려 있는 동안만 켜진다(풀려 있으면 어둡게 — IAS·ALT 와 같다)
      midOn = hdgSelOn || navApOn, right, rightOn;

  if (gspdOn) {
    // GSPD engaged: both yaw/roll (mid) and pitch (right) are driven by
    // body-frame ground speed; capture GS on both axes.
    // 컬렉티브 축은 조종사가 ALT · CRHT 를 걸었을 때만 물린다(GSPD 가 저절로 걸지 않는다)
    left   = crhtOn ? (typeof hhtOn !== 'undefined' && hhtOn ? 'HHT' : 'CRHT') : 'ALT';
    leftOn = altHoldOn || crhtOn;
    // GSPD 는 요/롤 축을 가져간다 — NAV · HDG 가 켜져 있어도 칸에는 GSPD 의 GS 만(GS/NAV · GS/HDG 같은 모드는 없다)
    mid    = 'GS';
    midOn  = true;
    right  = 'GS'; rightOn = true;
  } else {
    // (ALT.A 는 VS 로 가다 300ft 전에 ALT 가 걸린다 — 가는 동안 칸은 VS · 옆에 흰 ALT 무장)
    left   = crhtOn ? (typeof hhtOn !== 'undefined' && hhtOn ? 'HHT' : 'CRHT') : 'ALT';
    leftOn = altHoldOn || crhtOn;     // dim ALT if both collective holds off
    right  = 'IAS';
    // SIM 모드에서는 IAS 를 건 동안만 켜진다(풀려 있으면 기수 자세는 조종간 몫)
    rightOn = (typeof iasModeOn === 'function') ? iasModeOn() : (!simModeOn || simIasOn);   // FCP IAS 를 누르면 꺼진다(SIM 이 꺼져 있어도 — 07-sim.js iasNsOn)
    // G/A — 컬렉티브·피치 축이 GA, 끝나면 컬렉티브 VS(선택 상승률) · 피치 IAS
    const ga = (typeof gaOn !== 'undefined') && simModeOn && gaOn, vsm = (typeof vsModeOn !== 'undefined') && vsModeOn;   // VS 는 SIM 이 아니어도(절차 훈련)
    const td = (typeof tdOn !== 'undefined') && simModeOn && tdOn;
    if (td) { left = 'TDH'; leftOn = true; right = 'TDH'; rightOn = true; }   // T/D to H
    else if (ga) { left = 'GA'; leftOn = true; right = 'GA'; rightOn = true; }
    else if (vsm && !altHoldOn && !crhtOn) { left = 'VS ' + (selVS > 0 ? '+' : selVS < 0 ? '−' : '') + Math.abs(Math.round(selVS)); leftOn = true; }   // − 강하 · + 상승
    // Vy 이상에서 ALT 단독이면 ALT 는 피치 축(오른쪽 칸) — 컬렉티브 칸은 비고 조종사 손이다(14-simmode.js afcsAltPitch)
    else if (typeof afcsAltPitch === 'function' && afcsAltPitch()) { right = left; rightOn = true; left = ''; leftOn = false; }
  }

  // ── G/S (ILS 강하선) ──
  // 세로축을 잡으면 그 칸의 주 모드가 G/S 가 된다(승강계 마름모·버튼과 같은 자홍색).
  // 아직 무장만 한 상태는 실제 FMA 처럼 '흰 글씨로 옆에' 적어 둔다 —
  // 지금 잡고 있는 모드와 곧 잡을 모드를 한눈에 갈라 보기 위해서다.
  let leftArm = '';
  if (typeof gsOn !== 'undefined' && gsOn) { left = 'G/S'; leftOn = true; }
  else if (typeof gsArmed !== 'undefined' && gsArmed) { leftArm = 'G/S'; }
  else if (typeof altArmed !== 'undefined' && altArmed) { leftArm = 'ALT'; }   // ALT.A — VS 옆에 흰 ALT(300ft 전에 걸린다)

  const modes  = [left,   mid,    right  ];
  const active = [leftOn, midOn,  rightOn];
  const armed  = [leftArm, (typeof navArmed !== 'undefined' && navArmed && !navApOn) ? 'NAV' : '', ''];   // NAVD CPL 무장 — 지금 롤 모드 옆에 흰 NAV
  // AFCS 가용성(23-afcs.js afcsAxes) — TRIM FEEL REL · AHRS BACKUP 이면 그 축이 기본 안정 증대(SAS)로 내려가 황색 SAS ·
  // AP1·AP2 모두 OFF 면(흰수리) SAS 도 없어 세 칸 황색 OFF. AFCS FAIL(DC 전원 없음)이면 세 칸 모두 꺼진다.
  // 교범 보완 ⑨ — AFCS FAIL(APM 둘 · DC 는 있음)이면 세 칸 OFF · 축 상실(SEMA 둘 · COLL LINK)이면 그 칸 SAS 를
  //   적색으로 10초 점멸한 뒤 황색으로 고정한다(FLM 3.8.5~3.8.9)
  const warn = [false, false, false];
  try {
    if (typeof afcsAxes === 'function') {
      const A = afcsAxes();
      for (let i = 0; i < 3; i++) {
        if (A.fail) { if (A.dc) { modes[i] = 'OFF'; active[i] = true; warn[i] = true; } else active[i] = false; armed[i] = ''; }
        else if (A.apOff && afcsUnaugAc()) { modes[i] = 'OFF'; active[i] = true; armed[i] = ''; }   // AP1 · AP2 모두 OFF — SAS 도 없다(흰수리 AP OFF 무안정)
        else if (A.sas[i]) { modes[i] = 'SAS'; active[i] = true; armed[i] = ''; warn[i] = !!(A.lost && A.lost[i]); }
      }
    }
  } catch (e) { _swallow(e); }
  const nowW = performance.now(), warnCol = [null, null, null], warnHide = [false, false, false];
  for (let i = 0; i < 3; i++) {
    if (!warn[i]) { _fmaWarnT[i] = null; continue; }
    if (_fmaWarnT[i] == null || _fmaWarnL[i] !== modes[i]) { _fmaWarnT[i] = nowW; _fmaWarnL[i] = modes[i]; }   // 글이 바뀌면(SAS → OFF) 다시 10초
    const dt = nowW - _fmaWarnT[i];
    if (dt < FMA_FLASH_MS) { warnCol[i] = '#ff3030'; warnHide[i] = Math.floor(dt / 500) % 2 === 1; }
    else warnCol[i] = '#ffb000';
  }

  // T/D to H 중 45kt 밑 — 롤 축(HDG·NAV)이 성능이 줄었다는 주의(황색)
  const midAmber = (typeof tdRollAmber === 'function') && tdRollAmber();
  const modeColor = (lbl, on, i) => {
    if (!on) return '#3a3a3a';
    if (lbl === 'SAS') return '#ffb000';     // 기본 안정 증대로 내려간 축 — 황색
    if (i === 1 && midAmber) return '#ffcc00';
    // GS/NAV · GS/HDG = GSPD 가 축을 잡고 있어 NAV·HDG 가 조향하지 못하는 대기 상태.
    // 초록(정상 작동)과 구분되게 호박색으로 표시한다.
    // G/S 도 빗금이 있으므로 대기 상태(GS/NAV)보다 먼저 가려낸다.
    if (lbl === 'G/S') return '#ff66ff';   // 강하선을 잡은 상태 — 승강계 마름모와 같은 색
    if (lbl.indexOf('/') >= 0) return '#ffb74d';
    return '#00ff88';  // all active AFCS modes in green
  };

  ctx.save();
  ctx.font = `bold ${clamp(w * 0.030, 8, 11)}px 'Helvetica Neue', 'Arial', sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';

  for (let i = 0; i < 3; i++) {
    const bx = FX0 + i * (cellW + GAP);
    const on = active[i];
    ctx.strokeStyle = on ? '#446688' : '#1a1a1a';
    ctx.lineWidth   = 1;
    ctx.strokeRect(bx + 0.5, Y0 + 0.5, cellW - 1, BOX_H - 1);
    if (on) {
      ctx.fillStyle = 'rgba(0,25,50,0.85)';
      ctx.fillRect(bx + 1, Y0 + 1, cellW - 2, BOX_H - 2);
    }
    const ty = Y0 + BOX_H / 2 + 0.5;
    if (armed[i]) {
      // 주 모드 + 무장 모드를 한 칸에 나란히. 둘을 합친 폭을 재어 가운데 맞춘다.
      const mainF = ctx.font;
      const smallF = `bold ${clamp(w * 0.024, 7, 9)}px 'Helvetica Neue', 'Arial', sans-serif`;
      ctx.font = mainF;  const w1 = ctx.measureText(modes[i]).width;
      ctx.font = smallF; const w2 = ctx.measureText(armed[i]).width;
      const gap2 = 4, total = w1 + gap2 + w2;
      let px = bx + (cellW - total) / 2;
      ctx.textAlign = 'left';
      ctx.font = mainF;  ctx.fillStyle = modeColor(modes[i], on, i);
      ctx.fillText(modes[i], px, ty);
      px += w1 + gap2;
      // 무장은 흰색 — 아직 잡지 않았다는 뜻이다
      ctx.font = smallF; ctx.fillStyle = '#ffffff';
      ctx.fillText(armed[i], px, ty);
      ctx.font = mainF; ctx.textAlign = 'center';
    } else {
      ctx.fillStyle = warnCol[i] || modeColor(modes[i], on, i);
      // 칸이 좁아졌으니 넘치는 글자(GS/NAV · TDOWN 등)는 칸에 맞춰 조금 줄인다
      const f0 = ctx.font, mw = ctx.measureText(modes[i]).width, room = cellW - 4;
      if (mw > room) { const px0 = parseFloat(f0.match(/(\d+(?:\.\d+)?)px/)[1]); ctx.font = f0.replace(/\d+(?:\.\d+)?px/, Math.max(6, px0 * room / mw).toFixed(1) + 'px'); }
      if (!warnHide[i]) ctx.fillText(modes[i], bx + cellW / 2, ty);
      ctx.font = f0;
    }
    // 모드가 바뀌어 걸리면 10초 동안 네 귀퉁이 상자가 깜빡인다 — 녹색(걸림) · 황색(SAS · 성능 저하)
    const key = modes[i] + '|' + (on ? 1 : 0) + armed[i], now = performance.now();
    if (_fmaPrev[i] !== undefined && _fmaPrev[i] !== key && on) {
      const c = modeColor(modes[i], on, i);
      _fmaFlash[i] = { t: now, col: c === '#00ff88' || c === '#ff66ff' ? '#00ff88' : '#ffb000' };
    }
    _fmaPrev[i] = key;
    const F = _fmaFlash[i];
    if (F && on && now - F.t < FMA_FLASH_MS) {
      if (Math.floor((now - F.t) / 500) % 2 === 0) {
        const L = 6, x0 = bx + 1.5, y0 = Y0 + 1.5, x1 = bx + cellW - 1.5, y1 = Y0 + BOX_H - 1.5;
        ctx.strokeStyle = F.col; ctx.lineWidth = 2; ctx.beginPath();
        [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].forEach(([cx, cy, dx, dy]) => {
          ctx.moveTo(cx + dx * L, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * L);
        });
        ctx.stroke();
      }
    } else if (F) _fmaFlash[i] = null;
    // 풀림 — 황색 칸 깜빡임(5초)
    // ALT 가 컬렉티브 ↔ 피치 칸으로 옮겨 간 것은 '풀림' 이 아니다 — 다른 칸에 ALT 가 켜져 있으면 경고하지 않는다
    const _altL = l => l === 'ALT' || l === 'ALT.A', _oth = i === 0 ? 2 : i === 2 ? 0 : -1;
    const xfer = _oth >= 0 && _altL(modes[_oth]) && active[_oth] && _altL(_fmaLblPrev[i] || '');
    if (xfer && !on) { _fmaOnPrev[i] = false; _fmaDrop[i] = null; }
    _fmaDropCheck(i, on, modes[i], now);
    _fmaLblPrev[i] = modes[i];
    const D = _fmaDrop[i];
    if (D && !D.vol && now - D.t < FMA_DROP_MS) {
      if (Math.floor((now - D.t) / 400) % 2 === 0) {
        ctx.strokeStyle = '#ffb000'; ctx.lineWidth = 2; ctx.strokeRect(bx + 1.5, Y0 + 1.5, cellW - 3, BOX_H - 3);
        ctx.fillStyle = '#ffb000'; ctx.fillText(D.label, bx + cellW / 2, ty);
      }
    } else if (D) _fmaDrop[i] = null;
  }
  ctx.restore();
}
const FMA_FLASH_MS = 10000;
const _fmaPrev = [], _fmaFlash = [null, null, null], _fmaWarnT = [null, null, null], _fmaWarnL = ['', '', ''];   // 적색 점멸 시작 시각 · 그때 글(교범 보완 ⑨)
// HDG 선회 방향(화살표) — HDG 가 잡고 돌고 있을 때만
function pfdHdgTurnDir() {
  try { return (hdgSelOn && rollApOn && !navApOn && !gspdOn && typeof hdgTurnDir !== 'undefined') ? hdgTurnDir : 0; } catch (e) { return 0; }
}
// (이어지는 부분은 js/03b-pfd-draw.js — 파일이 커서 나눴다 · 효율 19)
