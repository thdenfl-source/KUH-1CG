// ─────────────────────────────────────────────────────────────
// 03b-pfd-draw.js — PFD 그리기 둘째 조각(효율 19 — 03-pfd.js 가 커서 나눴다): FMA · 모드 풀림 경보 · 자세계 · 토크 · 속도/고도 테이프 ·
//   승강계 · HSI · 호버 HSI 이후. 03-pfd.js 바로 뒤에 읽힌다(클래식 스크립트라 전역을 함께 쓴다 — 이 조각의 함수는
//   03-pfd.js 가 읽히는 순간에는 부르지 않고 그릴 때에만 부른다).
// ─────────────────────────────────────────────────────────────
// ── 모드 풀림 경보 — 걸려 있던 칸이 꺼지면 5초 동안 칸 전체가 황색으로 깜빡이고 '딩동'이 울린다 ──
// 조종사가 막 누르거나 키를 친 직후(0.6초 안)에 풀린 것은 스스로 푼 것으로 보아 경보하지 않는다(소리 · 깜빡임 없음).
const FMA_DROP_MS = 5000;
const _fmaDrop = [null, null, null], _fmaOnPrev = [], _fmaLblPrev = [];
// _pilotInT · afcsCmd — 01-state.js (멈춘 소리 장치 깨우기는 00-ui appAudioResume 한 곳)
['pointerdown', 'keydown', 'click'].forEach(ev => window.addEventListener(ev, () => { _pilotInT = performance.now(); }, { capture: true, passive: true }));
function afcsDropTone() { appBeep([[880, 0, 0.35], [660, 0.22, 0.35]], { vol: 0.08, ramp: 0.02, decay: true }); }
let afcsDropCount = 0, afcsAlertCount = 0;   // 풀린 횟수 · 그 가운데 경보(스스로 푼 것 빼고)
function _fmaDropCheck(i, on, label, now) {
  if (_fmaOnPrev[i] && !on) {
    const vol = now - _pilotInT < 600;
    _fmaDrop[i] = { t: now, label, vol };
    afcsDropCount++;
    if (!vol) { afcsAlertCount++; afcsDropTone(); }
  }
  if (on) _fmaDrop[i] = null;
  _fmaOnPrev[i] = on;
}

// ────────────────────────────────────────
// CRHT ALTITUDE DISPLAY  (bottom-right of PFD)
// Mini altitude tape centred on selCrht, showing the current RADAR altitude on it
// (전파고도 — 지형 자료로 잰 지면 위 높이 AGL, 05-gps.js radarAltFt).
// 기압고도(ALT 테이프)와 달리 산 위에서는 그만큼 낮게, 바다 위에서는 같게 읽힌다.
// ────────────────────────────────────────
function drawCrhtDisplay(x, y, w, h) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = 'rgba(18,30,48,0.55)'; ctx.fillRect(x, y, w, h);   // 땅 위에 반투명

  // ── Target/VS header box (top) ──
  const HEAD_H = 26;
  const tapeY  = y + HEAD_H;
  const tapeH  = h - HEAD_H;
  // T/D to H 중에는 같은 창이 HHT(내려가 멈출 호버 높이)를 보여 준다
  const tdv    = (typeof tdOn !== 'undefined') && tdOn;
  const target = tdv ? selHht : selCrht;
  const cy     = tapeY + tapeH / 2;
  const pp100  = tapeH / 20;
  const on     = crhtOn || tdv;
  const tickColor = on ? '#44ff88' : '#555';
  let ra = S.alt;
  try { ra = radarAltFt(); } catch (e) { _swallow(e); }

  // Tape ticks centred on target (within moving-scale region only)
  const ccv = A_CV(), cMin = unitAlt === 'm' ? 50 : 100, cMaj = unitAlt === 'm' ? 100 : 500;
  const dTgt = target * ccv;
  const a0 = Math.floor((dTgt - 1100 * ccv) / cMin) * cMin;
  for (let a = a0; a <= dTgt + 1200 * ccv; a += cMin) {
    const ty = cy - (a / ccv - target) * pp100 / 100;
    if (ty < tapeY || ty > tapeY + tapeH) continue;
    const maj = Math.abs(a % cMaj) < 1e-6;
    ctx.strokeStyle = maj ? tickColor : '#282828';
    ctx.lineWidth   = maj ? 1.5 : 0.8;
    ctx.beginPath(); ctx.moveTo(x + 7, ty); ctx.lineTo(x + (maj ? 16 : 10), ty); ctx.stroke();
    if (maj) {
      ctx.fillStyle  = tickColor;
      ctx.font       = `${Math.max(8, w * 0.14)}px Helvetica Neue, Arial, sans-serif`;
      ctx.textAlign  = 'left';
      ctx.fillText(Math.round(a), x + 18, ty + 4);
    }
  }

  // Current altitude marker (triangle on left edge)
  const altY = cy - (ra - target) * pp100 / 100;
  if (altY >= tapeY + 3 && altY <= tapeY + tapeH - 3) {
    ctx.fillStyle = on ? '#00cfff' : '#555';
    ctx.beginPath();
    ctx.moveTo(x + 1, altY);
    ctx.lineTo(x + 7, altY - 5);
    ctx.lineTo(x + 7, altY + 5);
    ctx.closePath(); ctx.fill();
  }

  // Current altitude readout box (centre of tape) — mirrors ALT tape style
  const bh = 22;
  ctx.fillStyle   = '#000';
  ctx.fillRect(x, cy - bh / 2, w, bh);
  ctx.strokeStyle = on ? '#44ff88' : '#333';
  ctx.lineWidth   = on ? 1.5 : 1;
  ctx.strokeRect(x, cy - bh / 2, w, bh);
  ctx.fillStyle   = on ? '#44ff88' : '#555';
  ctx.font        = `bold ${Math.max(10, w * 0.16)}px Helvetica Neue, Arial, sans-serif`;
  ctx.textAlign   = 'center';
  ctx.fillText(Math.round(ra * ccv), x + w / 2 + 5, cy + 5);
  // 이 값이 전파고도임을 적어 둔다
  ctx.font      = `bold ${Math.max(7, w * 0.10)}px Helvetica Neue, Arial, sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillStyle = on ? '#44ff88' : '#666';
  ctx.fillText('RA', x + 3, cy + 4);

  // ── CRHT setting + change-rate box (top header) — same style as ALT header ──
  ctx.fillStyle = '#000';
  ctx.fillRect(x + 1, y + 1, w - 2, HEAD_H - 2);
  ctx.strokeStyle = on ? '#44ff88' : '#333';
  ctx.lineWidth   = on ? 1.5 : 1;
  ctx.strokeRect(x + 1, y + 1, w - 2, HEAD_H - 2);

  // Line 1: "CRHT" label + selCrht setting value
  ctx.font      = `bold ${Math.max(9, w * 0.14)}px Helvetica Neue, Arial, sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillStyle = on ? '#44ff88' : '#555';
  ctx.fillText((tdv ? 'HHT ' : 'CRHT ') + A_LBL(), x + 4, y + 11);
  ctx.font      = `bold ${Math.max(10, w * 0.16)}px Helvetica Neue, Arial, sans-serif`;
  ctx.textAlign = 'right';
  ctx.fillStyle = on ? '#fff' : '#666';
  ctx.fillText(Math.round(target * ccv), x + w - 4, y + 11);

  // Line 2: VS change rate (500 fpm during convergence)
  let vsStr = '---';
  if (tdv) vsStr = String(Math.round(S.vs || 0));
  else if (on) {
    const d = selCrht - ra;
    vsStr = Math.abs(d) < 1 ? '0' : (d > 0 ? '+' : '−') + '500';
  }
  ctx.font      = `${Math.max(8, w * 0.13)}px Helvetica Neue, Arial, sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillStyle = on ? '#ffaa44' : '#444';
  ctx.fillText('VS', x + 4, y + 22);
  ctx.textAlign = 'right';
  ctx.fillStyle = on ? '#ffaa44' : '#444';
  ctx.fillText(vsStr, x + w - 4, y + 22);

  ctx.restore();
}

// ────────────────────────────────────────
// ATTITUDE INDICATOR
// ────────────────────────────────────────
// ── 내활·외활 볼(slip/skid) ── 롤 눈금 맨 위 지표 바로 위에 둔다.
// 볼이 가운데 두 선 사이에 있으면 협조 비행이다. 낮은 날개 쪽으로 가면 내활(slip),
// 선회 바깥쪽으로 가면 외활(skid) — 볼 쪽 페달을 밟으면 가운데로 돌아온다.
// 볼은 기체가 느끼는 옆 힘의 각(atan, slipBall 07-sim.js)만큼 구르고, 관 끝이 SLIP_BALL_FS°.
const SLIP_ROOM     = 15;   // 볼 관이 차지하는 높이(롤 눈금을 이만큼 내려 그린다)
const SLIP_BALL_FS  = 12;   // 볼이 관 끝에 닿는 옆 힘의 각(°)
function drawSlipBall(cx, top, half) {
  const th = SLIP_ROOM - 4, r = th / 2, cy = top + r;
  const sb = gpsMode ? 0 : slipBall;
  const k = clamp(Math.atan(sb) / D2R / SLIP_BALL_FS, -1, 1);
  // 회전익 특성의 선회 외활 — 볼을 반 볼(반지름)만큼 바깥쪽으로(14-simmode.js simSkidHalf)
  const skid = (typeof simSkidHalf !== 'undefined' && simModeOn && !gpsMode) ? simSkidHalf : 0;
  const bx = clamp(cx + k * (half - r) + skid * r, cx - half + r, cx + half - r);
  ctx.save();
  // 관(가로로 누운 캡슐)
  ctx.beginPath();
  ctx.arc(cx - half + r, cy, r, Math.PI / 2, Math.PI * 1.5);
  ctx.arc(cx + half - r, cy, r, Math.PI * 1.5, Math.PI / 2);
  ctx.closePath();
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
  ctx.strokeStyle = '#bbb'; ctx.lineWidth = 1; ctx.stroke();
  // 볼
  ctx.beginPath(); ctx.arc(bx, cy, r - 1.5, 0, Math.PI * 2);
  ctx.fillStyle = '#fff'; ctx.fill();
  // 가운데 기준선 두 줄 — 볼 지름만큼 벌려 둔다(볼이 그 사이에 들면 협조)
  ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
  for (const s of [-1, 1]) {
    const lx = cx + s * (r - 0.5);
    ctx.beginPath(); ctx.moveTo(lx, top - 1); ctx.lineTo(lx, top + th + 1); ctx.stroke();
  }
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
  for (const s of [-1, 1]) {
    const lx = cx + s * (r - 0.5);
    ctx.beginPath(); ctx.moveTo(lx, top - 1); ctx.lineTo(lx, top + th + 1); ctx.stroke();
  }
  ctx.restore();
  return bx;
}
function drawAI(x, y, w, h) {
  // 하늘·땅은 넓게(w) 칠하되, 피치 사다리·심볼·글자 크기는 화면이 넓어도 커지지 않게(wS — 높이에 맞춘 폭)
  const wS = Math.min(w, (h - FMA_MARGIN - FMA_BOX_H) * 1.6);
  const FMA_H = FMA_MARGIN + FMA_BOX_H;  // AFCS strip height
  const aiY   = y + FMA_H;               // AI content starts below AFCS strip
  const aiH   = h - FMA_H;
  const cx = x + w/2, cy = aiY + aiH * 0.47;
  const ppd = aiH / 28;

  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();

  // Inner clip: restrict all sky/horizon/bank-scale drawing to below the AFCS strip.
  // Without this the sky fillRect paints over the AFCS strip area.
  ctx.save();
  ctx.beginPath(); ctx.rect(x, aiY, w, aiH); ctx.clip();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-S.bnk * D2R);
  const skyY = S.pit * ppd;
  const sg = ctx.createLinearGradient(0,-h,0,0);
  sg.addColorStop(0,'#1e5f9e'); sg.addColorStop(1,'#4a90c8');
  ctx.fillStyle = sg;
  ctx.fillRect(-w*2,-h*2,w*4,h*2+skyY);
  const gg = ctx.createLinearGradient(0,skyY,0,skyY+h);
  gg.addColorStop(0,'#654321'); gg.addColorStop(1,'#654321');
  ctx.fillStyle = gg;
  ctx.fillRect(-w*2,skyY,w*4,h*2);
  ctx.strokeStyle='#fff'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(-w*2,skyY); ctx.lineTo(w*2,skyY); ctx.stroke();
  appHookRun('aiTerrain', ctx, skyY, ppd, w, h);   // SVS 합성 지형(03c-pfd-svs.js — 흰수리)

  ctx.font=`${Math.max(8,wS*0.022)}px Helvetica Neue, Arial, sans-serif`;
  ctx.textAlign='center'; ctx.fillStyle='#fff';
  // 2.5° minor ticks (drawn first, thinner)
  for (let p=-25;p<=25;p+=2.5) {
    if (Math.round(p*10)%50===0) continue; // skip multiples of 5°
    const py=skyY-p*ppd;
    if (Math.abs(py)>h*1.1) continue;
    const lw=wS*0.05;
    ctx.strokeStyle='#aaa'; ctx.lineWidth=0.8;
    ctx.beginPath(); ctx.moveTo(-lw/2,py); ctx.lineTo(lw/2,py); ctx.stroke();
  }
  for (let p=-25;p<=25;p+=5) {
    if (p===0) continue;
    const py=skyY-p*ppd;
    if (Math.abs(py)>h*1.1) continue;
    const lw=(p%10===0)?wS*0.17:wS*0.09;
    ctx.strokeStyle='#fff'; ctx.lineWidth=p%10===0?1.5:1;
    ctx.beginPath(); ctx.moveTo(-lw/2,py); ctx.lineTo(lw/2,py); ctx.stroke();
    if (p%10===0) {
      ctx.fillText(Math.abs(p),-lw/2-15,py+4);
      ctx.fillText(Math.abs(p), lw/2+15,py+4);
    }
  }
  // TCAS RA 피치 띠(33-train4.js tcasRaCue) — 붉은 칸은 가지 말 피치 · 초록 테두리는 갈 피치
  try {
    const cue = typeof tcasRaCue !== 'undefined' && tcasState === 'RA' ? tcasRaCue : null;
    if (cue && cue.pNo) {
      const bw = wS * 0.34, yA = skyY - cue.pNo[1] * ppd, yB = skyY - cue.pNo[0] * ppd;
      ctx.fillStyle = 'rgba(255,40,40,0.38)'; ctx.fillRect(-bw / 2, Math.min(yA, yB), bw, Math.abs(yB - yA));
      ctx.strokeStyle = '#ff3030'; ctx.lineWidth = 2; ctx.strokeRect(-bw / 2, Math.min(yA, yB), bw, Math.abs(yB - yA));
      if (cue.pGo) { const gA = skyY - cue.pGo[1] * ppd, gB = skyY - cue.pGo[0] * ppd; ctx.strokeStyle = '#22e022'; ctx.lineWidth = 3; ctx.strokeRect(-bw / 2, Math.min(gA, gB), bw, Math.abs(gB - gA)); }
    }
  } catch (e) { _swallow(e); }
  ctx.restore();

  // Bank/roll scale — arc centre sits BELOW the panel top edge so the arc
  // appears within the clip region (old y+br*0.13+4 placed centre above clip,
  // making all tick marks and the pointer invisible).
  // 맨 위에는 내활·외활 볼 자리(SLIP_ROOM)를 비워 두고 그 아래에 그린다.
  const br=Math.min(w,aiH)*0.44;
  const arcR=br*0.88;
  ctx.save(); ctx.translate(cx, aiY + SLIP_ROOM + arcR + 4);
  ctx.strokeStyle='#bbb'; ctx.lineWidth=1;
  for (const a of [-60,-45,-30,-20,-10,0,10,20,30,45,60]) {
    const r=(a-90)*D2R;
    const r2=arcR*(Math.abs(a)%30===0?0.84:0.91);
    ctx.beginPath(); ctx.moveTo(Math.cos(r)*arcR,Math.sin(r)*arcR);
    ctx.lineTo(Math.cos(r)*r2,Math.sin(r)*r2); ctx.stroke();
  }
  // Fixed roll reference index at 0° bank (cyan, does not rotate — aircraft reference)
  ctx.fillStyle='#00cfff';
  ctx.beginPath();
  ctx.moveTo(0,-arcR+1); ctx.lineTo(-4,-arcR+9); ctx.lineTo(4,-arcR+9);
  ctx.closePath(); ctx.fill();
  // Rotating bank pointer (white, moves with aircraft bank)
  ctx.save(); ctx.rotate(-S.bnk*D2R);
  ctx.fillStyle='#fff'; ctx.beginPath();
  ctx.moveTo(0,-arcR); ctx.lineTo(-6,-arcR+11); ctx.lineTo(6,-arcR+11);
  ctx.closePath(); ctx.fill();
  ctx.restore(); ctx.restore();

  drawSlipBall(cx, aiY + 3, Math.max(26, arcR * 0.3));

  ctx.save(); ctx.translate(cx,cy);
  const ws=wS*0.14;
  ctx.strokeStyle='#fff'; ctx.lineWidth=2.5;
  ctx.beginPath(); ctx.moveTo(-ws,0); ctx.lineTo(-ws*0.35,0); ctx.lineTo(-ws*0.12,ws*0.22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo( ws,0); ctx.lineTo( ws*0.35,0); ctx.lineTo( ws*0.12,ws*0.22); ctx.stroke();
  ctx.beginPath(); ctx.arc(0,0,3,0,Math.PI*2); ctx.fillStyle='#fff'; ctx.fill();
  ctx.restore();

  // LIGHT ON WHEELS — 땅에 붙은 채 바퀴가 떨어지기 직전(SIM · 14-simmode.js simLightOnWheels)
  if (typeof simLightOnWheels === 'function' && simLightOnWheels()) {
    const txt = 'LIGHT ON WHEELS';
    ctx.font = `bold ${Math.max(10, wS * 0.032)}px Helvetica Neue, Arial, sans-serif`;
    const tw = ctx.measureText(txt).width + 14, th = Math.max(16, wS * 0.045);
    const ty = aiY + aiH - th - 14;
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(cx - tw / 2, ty, tw, th);
    ctx.strokeStyle = '#ffb000'; ctx.lineWidth = 1.5; ctx.strokeRect(cx - tw / 2, ty, tw, th);
    ctx.fillStyle = '#ffb000'; ctx.textAlign = 'center';
    ctx.fillText(txt, cx, ty + th * 0.72);
  }
  // EMER BRAKE — 비상 브레이크(SIM). 파킹 브레이크는 자세계에 띄우지 않고 메시지 시현창(pfdMsgs)에만 보인다
  const emerBrk = typeof simEmerBrakeOn === 'function' && simEmerBrakeOn();
  if (emerBrk) {
    const txt = 'EMER BRAKE', col = '#ffb000';
    ctx.font = `bold ${Math.max(10, wS * 0.032)}px Helvetica Neue, Arial, sans-serif`;
    const tw = ctx.measureText(txt).width + 14, th = Math.max(16, wS * 0.045);
    const ty = aiY + aiH - 2 * th - 22;
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(cx - tw / 2, ty, tw, th);
    ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.strokeRect(cx - tw / 2, ty, tw, th);
    ctx.fillStyle = col; ctx.textAlign = 'center';
    ctx.fillText(txt, cx, ty + th * 0.72);
  }
  // SIM 경고(위쪽 가운데) — 엔진 · VRS · VNE
  {
    const warns = [];
    try {
      if (typeof simEng !== 'undefined' && simModeOn) {
        if (simEng === 1) {
          // OEI 정격 남은 시간은 SYSTEM 창 NG 옆(18-system.js · drawOeiVert)
          if (simEngTrng) warns.push([`ENG ${simEngFail} TRNG`, '#00e5ff']);   // 상부 콘솔 TRAINING 으로 든 OEI 훈련
        } else if (simEng === 0) warns.push([simEngSt[1] === 'OFF' && simEngSt[2] === 'OFF' ? 'ENG OFF' : 'ENG IDLE', '#ff3030']);
        if (simOverVne()) warns.push(['VNE', '#ff3030']);
        warns.push(...aeroWarns());   // G · 사이클릭 한계 · 자동회전 속도(14d-simaero.js)
      }
    } catch (e) { _swallow(e); }
    ctx.font = `bold ${Math.max(10, wS * 0.032)}px Helvetica Neue, Arial, sans-serif`;
    const th = Math.max(16, wS * 0.045);
    warns.forEach(([txt, col], i) => {
      const tw = ctx.measureText(txt).width + 14, ty = aiY + 8 + i * (th + 4);
      const blink = col === '#ff3030' && lampBlink(800);
      ctx.fillStyle = blink ? 'rgba(200,20,20,0.85)' : 'rgba(0,0,0,0.75)'; ctx.fillRect(cx - tw / 2, ty, tw, th);
      ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.strokeRect(cx - tw / 2, ty, tw, th);
      ctx.fillStyle = blink ? '#ffffff' : col; ctx.textAlign = 'center';
      ctx.fillText(txt, cx, ty + th * 0.72);
    });
  }
  ctx.restore();  // end inner clip (AI content area)

  // AFCS strip drawn last in outer clip — sky/horizon cannot overwrite it
  drawFMA(x, y, w);

  ctx.restore();
}

// ────────────────────────────────────────
// SPEED TAPE
// ────────────────────────────────────────
// ── TQ(토크) 계기 ──
// 헬기에서 제일 많이 보는 계기다. 컬렉티브를 올린 만큼 토크가 오르고,
// 지금 필요한 토크(호버 기준 + 뱅크 − 전진양력)보다 남으면 그만큼 올라간다.
// 그래서 막대 위의 '필요 토크' 표식과 지금 값의 차이가 곧 상승·강하다.
// 구간별 색 — 막대(fill)·막대 끝(edge)·숫자(text)·바탕(tint)
const TQ_COLORS = {
  green:  { fill: '#22dd55', edge: '#8af0a8', text: '#ffffff', tint: 'rgba(0,200,80,0.16)' },
  yellow: { fill: '#ffcc00', edge: '#ffe36a', text: '#ffcc00', tint: 'rgba(255,204,0,0.22)' },
  red:    { fill: '#ff4444', edge: '#ff8888', text: '#ff5555', tint: 'rgba(255,60,60,0.25)' },
};
// TQ % — 엔진마다 막대 하나(TQ1·TQ2). 구간 색(0~100 녹 · 100~113 노 · 113~ 빨)과 기준선(HOV·Vy·MTA)은 두 막대에 같이.
function drawTqGauge(x, y, w, h, vals) {
  ctx.save(); ctx.beginPath(); ctx.rect(x - 1, y - 8, w + 2, h + 9); ctx.clip();
  _engBox(x, y, w, h, 'TQ %');

  let tq = 0, need = 60, over = false, lc = TQ_LIMIT, lr = TQ_RED, tmax = TQ_MAX;
  try { tq = tqShown(); need = tqRequired(); over = tqOver(); lc = tqLimitCont(); lr = tqLimitRed(); tmax = tqScaleMax(); } catch (e) { _swallow(e); }
  vals = Array.isArray(vals) && vals.length ? vals : [tq];
  const n = vals.length;
  const labW = 18;                                     // 오른쪽 이름표(HOV·Vy·MTA) 자리
  const colW = (w - 8 - labW) / n, barW = clamp(colW * 0.5, 6, 14);
  const barY = y + 30, barH = h - 36;
  const vToY = v => barY + barH * (1 - clamp(v, 0, tmax) / tmax);   // 눈금 끝 — 흰수리 한 엔진(OEI · 훈련)은 180(01-state.js tqScaleMax)
  const cxs = vals.map((_, i) => x + 4 + colW * (i + 0.5));

  // 엔진 이름 · 숫자(든 구간의 색 — 녹색 구간이면 흰 글자)
  vals.forEach((v, i) => {
    const c = TQ_COLORS[tqBand(v)];
    ctx.textAlign = 'center';
    ctx.font = 'bold 8px Helvetica, Arial'; ctx.fillStyle = '#c6ced6';
    ctx.fillText(n > 1 ? 'TQ' + (i + 1) : 'TQ', cxs[i], y + 13);
    ctx.font = `bold ${clamp(colW * 0.42, 10, 13)}px Helvetica, Arial`; ctx.fillStyle = c.text;
    ctx.fillText(v.toFixed(0), cxs[i], y + 26);
  });

  if (barH > 10) {
    const x0 = cxs[0] - barW / 2, x1 = cxs[n - 1] + barW / 2;
    vals.forEach((v, i) => {
      const bx = cxs[i] - barW / 2, c = TQ_COLORS[tqBand(v)];
      // 바탕 + 구간 — 연속 한계까지 녹색 · 빨강 한계까지 노랑 · 그 위 빨강(흰수리는 교범 띠 — 36f-kuhlim.js)
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(bx, barY, barW, barH);
      [[0, lc, 'green'], [lc, lr, 'yellow'], [lr, tmax, 'red']].forEach(([lo, hi, k]) => {
        ctx.fillStyle = TQ_COLORS[k].tint;
        ctx.fillRect(bx, vToY(hi), barW, vToY(lo) - vToY(hi));
      });
      // 지금 토크 — 아래에서 채운다. 든 구간의 색으로 칠한다
      const topY = vToY(v);
      ctx.fillStyle = c.fill; ctx.fillRect(bx, topY, barW, barY + barH - topY);
      ctx.strokeStyle = c.edge; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(bx, topY + 0.5); ctx.lineTo(bx + barW, topY + 0.5); ctx.stroke();
    });

    // 기준선 세 개 — 두 막대를 가로질러 긋고 이름표는 오른쪽에(겹치면 아래로 비켜 적는다)
    //   HOV(노랑) : 지금 수평 비행에 필요한 토크 — 여기에 맞추면 고도가 유지된다
    //   Vy (흰색) : PERF 의 Vy 로 수평 비행할 때 필요한 토크 — 가장 적게 드는 토크
    //   MTA(청록) : 그날 엔진이 낼 수 있는 최대 토크(PERF 의 MTA(30)) — 넘겨 당기면 RPM LOW
    let vyTq = null, mta = null;
    try { vyTq = tqAtVy(); mta = mtaNow(); } catch (e) { _swallow(e); }
    const marks = [{ v: need, txt: 'HOV', col: '#ffcc44', w: 1.5 }];
    if (Number.isFinite(vyTq)) marks.push({ v: vyTq, txt: 'Vy', col: '#ffffff', w: 1.2 });
    if (Number.isFinite(mta) && mta < tmax) marks.push({ v: mta, txt: 'MTA', col: '#00e5ff', w: 2 });
    marks.forEach(mk => {
      mk.y = Math.round(vToY(mk.v)) + 0.5;
      ctx.strokeStyle = mk.col; ctx.lineWidth = mk.w;
      ctx.beginPath(); ctx.moveTo(x0 - 2, mk.y); ctx.lineTo(x1 + 3, mk.y); ctx.stroke();
    });
    ctx.textAlign = 'left';
    ctx.font = 'bold 7px Helvetica, Arial';
    marks.slice().sort((a, b) => a.y - b.y).forEach((mk, i, arr) => {
      mk.ly = i ? Math.max(mk.y, arr[i - 1].ly + 8) : mk.y;
      ctx.fillStyle = mk.col;
      ctx.fillText(mk.txt, x1 + 4, mk.ly + 2.5);
    });

    // 레버 표식(SIM) — 레버가 MTA 를 넘겨 토크보다 위에 있으면 그 자리를 흰 삼각형으로
    const cmd = (simModeOn && typeof simTqCmd === 'number') ? simTqCmd : null;
    if (cmd != null && cmd > tq + 1) {
      const cy = Math.round(vToY(cmd)) + 0.5;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(x0 - 1, cy); ctx.lineTo(x0 - 7, cy - 4); ctx.lineTo(x0 - 7, cy + 4);
      ctx.closePath(); ctx.fill();
    }

    // 구간 경계 — 연속 사용 한계 노란 선 · 오버토크 붉은 선(같으면 붉은 선 하나)
    (lc < lr ? [[lc, '#ffcc00'], [lr, '#ff4444']] : [[lr, '#ff4444']]).forEach(([v, c]) => {
      const ly = Math.round(vToY(v)) + 0.5;
      ctx.strokeStyle = c; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x0 - 2, ly); ctx.lineTo(x1 + 3, ly); ctx.stroke();
    });
  }

  ctx.textAlign = 'center';
  if (over) {
    ctx.font = 'bold 8px Helvetica, Arial';
    ctx.fillStyle = '#ff5555';
    ctx.fillText('OVER TQ', x + w / 2, y + h - 8);
  }
  // RPM LOW(SIM) — 레버를 MTA 넘게 당겨 로터 회전이 처졌다. 칸 가운데에 띄우고 바탕을 붉게 깜박인다(글자는 늘 보인다)
  let rpmLow = false, rotorHigh = false;
  try { rpmLow = (typeof simRpmLow === 'function') && simRpmLow(); rotorHigh = !rpmLow && (typeof simRotorHigh === 'function') && simRotorHigh(); } catch (e) { _swallow(e); }
  if (rotorHigh) {                       // 오토로테이션에서 레버를 너무 내려 NR 이 넘쳤다 — 노랑
    const cy = y + h * 0.55;
    ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillRect(x + 2, cy - 15, w - 4, 26);
    ctx.font = 'bold 8px Helvetica, Arial'; ctx.fillStyle = '#ffb000';
    ctx.fillText('NR HIGH', x + w / 2, cy - 4);
    ctx.fillStyle = '#ffffff'; ctx.fillText('NR ' + simNr.toFixed(0) + '%', x + w / 2, cy + 7);
  }
  if (rpmLow) {
    const cy = y + h * 0.55, blink = lampBlink(800);
    ctx.fillStyle = blink ? 'rgba(220,30,30,0.9)' : 'rgba(0,0,0,0.85)';
    ctx.fillRect(x + 2, cy - 15, w - 4, 26);
    ctx.font = 'bold 8px Helvetica, Arial';
    ctx.fillStyle = blink ? '#ffffff' : '#ff5555';
    ctx.fillText('RPM LOW', x + w / 2, cy - 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('NR ' + simNr.toFixed(0) + '%', x + w / 2, cy + 7);
  }
  ctx.restore();
}

function drawSpeedTape(x, y, w, h) {
  // 흰수리 SIM — 속도계는 7-18 속도 수정만큼 다르게 읽는다(IAS = CAS − 수정 · 36e-kuhflm.js kuhIasShown · PERF Config 'IAS CORR')
  const spd = typeof kuhIasShown === 'function' ? kuhIasShown(S.spd) : S.spd;
  ctx.save(); ctx.beginPath(); ctx.rect(x,y,w,h); ctx.clip();
  ctx.fillStyle='rgba(18,30,48,0.55)'; ctx.fillRect(x,y,w,h);   // 자세계 위에 반투명으로 얹는다
  const cy=y+h/2, ppk=h/80;
  // Existing V-speed bands (right edge) — structural airspeed limits.
  const bands=[[0,65,'rgba(255,255,255,0.1)'],[65,125,'rgba(0,180,0,0.18)'],
    [125,165,'rgba(0,180,0,0.12)'],[165,200,'rgba(255,210,0,0.17)'],[200,250,'rgba(255,50,50,0.22)']];
  for(const[f,t,c]of bands){
    const y1=cy-(t-spd)*ppk,y2=cy-(f-spd)*ppk;
    ctx.fillStyle=c; ctx.fillRect(x+w-6,Math.max(y,y1),5,Math.min(h,y2-y1));
  }
  // ASE/wind reference bands (left edge) — show where motion is ASE-protected
  // (hover) and where wind starts to drift the aircraft (transition). Above
  // WIND_HI the helicopter is in full cruise (no band).
  const aseBands = [
    [0,        WIND_LO,  'rgba(180,100,220,0.28)'], // hover: ASE on
    [WIND_LO,  WIND_HI,  'rgba(255,200,0,0.25)' ],  // transition: wind ramps in
  ];
  for (const [f, t, c] of aseBands) {
    const y1 = cy - (t - spd) * ppk;
    const y2 = cy - (f - spd) * ppk;
    ctx.fillStyle = c;
    ctx.fillRect(x + 1, Math.max(y, y1), 5, Math.min(h, y2 - y1));
  }
  // Boundary tick marks at WIND_LO and WIND_HI (small notches on left edge)
  ctx.strokeStyle = 'rgba(200,200,200,0.6)';
  ctx.lineWidth = 1;
  for (const sBound of [WIND_LO, WIND_HI]) {
    const ty = cy - (sBound - spd) * ppk;
    if (ty < y + 1 || ty > y + h - 1) continue;
    ctx.beginPath(); ctx.moveTo(x + 1, ty); ctx.lineTo(x + 8, ty); ctx.stroke();
  }
  // 눈금은 표시 단위(kt 또는 km/h) 기준의 라운드 값으로 그린다
  const scv = S_CV(), sMin = unitSpd === 'kmh' ? 10 : 5, sMaj = unitSpd === 'kmh' ? 20 : 10;
  const dSpd = spd * scv;                       // 현재 속도(표시 단위)
  const d0 = Math.floor((dSpd - 44 * scv) / sMin) * sMin;
  for (let d = d0; d <= dSpd + 52 * scv; d += sMin) {
    if (d < 0) continue;
    const ty = cy - (d / scv - spd) * ppk;      // 위치는 내부(kt) 기준 유지
    if (ty < y || ty > y + h) continue;
    const maj = Math.abs(d % sMaj) < 1e-6;
    ctx.strokeStyle = maj ? '#fff' : '#555'; ctx.lineWidth = maj ? 1.5 : 0.8;
    ctx.beginPath(); ctx.moveTo(x+w-6,ty); ctx.lineTo(x+w-(maj?15:10),ty); ctx.stroke();
    if (maj) {
      ctx.fillStyle='#fff'; ctx.font=`${Math.max(9,w*0.17)}px Helvetica Neue, Arial, sans-serif`;
      ctx.textAlign='right'; ctx.fillText(Math.round(d),x+w-17,ty+4);
    }
  }
  const bh=22;
  ctx.fillStyle='#000'; ctx.fillRect(x,cy-bh/2,w,bh);
  ctx.strokeStyle='#fff'; ctx.lineWidth=1.5; ctx.strokeRect(x,cy-bh/2,w,bh);
  ctx.fillStyle='#fff'; ctx.font=`bold ${Math.max(13,w*0.2)}px Helvetica Neue, Arial, sans-serif`;
  // 걸이 'iasBlank' — 흰수리는 20 KIAS 아래 숫자를 지운다(FLM 4.6.1 · 36n-kuhsys7.js)
  ctx.textAlign='center'; if (!appHookPipe('iasBlank', false, spd)) ctx.fillText(Math.round(spd*scv),x+w/2,cy+6);
  ctx.fillStyle='#aaa'; ctx.font='bold 8px Helvetica Neue, Arial, sans-serif';
  ctx.fillText(S_LBL(),x+w/2,y+11);
  // SIM 모드 IAS 상위모드 — 선택 속도 벅(청록, 오른쪽 가장자리)과 그 값(맨 위)
  if (simModeOn && simIasOn && !gspdOn) {
    const by = clamp(cy - (selSpd - spd) * ppk, y + 4, y + h - 4);
    ctx.fillStyle = '#00e5ff';
    ctx.beginPath();
    ctx.moveTo(x + w, by - 6); ctx.lineTo(x + w - 7, by - 6); ctx.lineTo(x + w - 7, by - 2);
    ctx.lineTo(x + w - 3, by); ctx.lineTo(x + w - 7, by + 2); ctx.lineTo(x + w - 7, by + 6);
    ctx.lineTo(x + w, by + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#000'; ctx.fillRect(x + 2, y + 14, w - 4, 14);
    ctx.fillStyle = '#00e5ff'; ctx.font = 'bold 11px Helvetica Neue, Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.fillText(Math.round(selSpd * scv), x + w / 2, y + 25);
  }
  // Speed trend vector (magenta, 6-second extrapolation)
  if (Math.abs(spdTrend) > 0.5) {
    const trendY = cy - spdTrend * ppk;
    const clampedY = clamp(trendY, y + 2, y + h - 2);
    ctx.strokeStyle = '#ff44ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + w - 22, cy); ctx.lineTo(x + w - 22, clampedY); ctx.stroke();
    const arrowDir = spdTrend > 0 ? -1 : 1;
    ctx.fillStyle = '#ff44ff';
    ctx.beginPath();
    ctx.moveTo(x + w - 22, clampedY);
    ctx.lineTo(x + w - 26, clampedY + arrowDir * 6);
    ctx.lineTo(x + w - 18, clampedY + arrowDir * 6);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// ────────────────────────────────────────
// ALTITUDE TAPE
// ────────────────────────────────────────
function drawAltTape(x, y, w, h) {
  ctx.save(); ctx.beginPath(); ctx.rect(x,y,w,h); ctx.clip();
  ctx.fillStyle='rgba(18,30,48,0.55)'; ctx.fillRect(x,y,w,h);   // 자세계 위에 반투명으로 얹는다

  // ── Target/VS box at the top — shows the AFCS ALT setting + change rate ──
  // Height is reserved at the top of the tape so the moving scale starts below it.
  const HEAD_H = 26;
  const tapeY  = y + HEAD_H;
  const tapeH  = h - HEAD_H;
  const cy     = tapeY + tapeH / 2;
  const pp100  = tapeH / 20;

  // Tape ticks within the moving-scale region only (표시 단위 기준 라운드 눈금)
  const acv = A_CV(), aMin = unitAlt === 'm' ? 50 : 100, aMaj = unitAlt === 'm' ? 100 : 500;
  const altI = altInd();   // 계기 고도 — BARO 로 읽은 높이(01-state.js · BARO = 실제 QNH 면 참고도 그대로)
  const dAlt = altI * acv;
  const d0 = Math.floor((dAlt - 1100 * acv) / aMin) * aMin;
  for (let d = d0; d <= dAlt + 1200 * acv; d += aMin) {
    const ty = cy - (d / acv - altI) * pp100 / 100;
    if (ty < tapeY || ty > tapeY + tapeH) continue;
    const maj = Math.abs(d % aMaj) < 1e-6;
    ctx.strokeStyle = maj ? '#fff' : '#555'; ctx.lineWidth = maj ? 1.5 : 0.8;
    ctx.beginPath(); ctx.moveTo(x + 7, ty); ctx.lineTo(x + (maj ? 16 : 10), ty); ctx.stroke();
    if (maj) {
      ctx.fillStyle = '#fff'; ctx.font = `${Math.max(9, w * 0.16)}px Helvetica Neue, Arial, sans-serif`;
      ctx.textAlign = 'left'; ctx.fillText(Math.round(d), x + 18, ty + 4);
    }
  }

  // selAlt target bug — cyan triangle on left edge when ALT hold active
  if (altHoldOn) {
    const tay = cy - (selAlt - altI) * pp100 / 100;
    if (tay >= tapeY + 3 && tay <= tapeY + tapeH - 3) {
      ctx.fillStyle = '#00cfff';
      ctx.beginPath();
      ctx.moveTo(x + 1, tay);
      ctx.lineTo(x + 7, tay - 5);
      ctx.lineTo(x + 7, tay + 5);
      ctx.closePath(); ctx.fill();
    }
  }

  // Current altitude readout (centre of moving scale)
  const bh = 22;
  ctx.fillStyle = '#000'; ctx.fillRect(x, cy - bh/2, w, bh);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(x, cy - bh/2, w, bh);
  ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.max(12, w * 0.17)}px Helvetica Neue, Arial, sans-serif`;
  ctx.textAlign = 'center'; ctx.fillText(Math.round(altI * acv), x + w/2, cy + 5);

  // ── ALT setting + change-rate box (top header) ──
  // Active when ALT hold is engaged; dim otherwise. Tappable for selAlt edit.
  const on = altHoldOn || (typeof altArmed !== 'undefined' && altArmed);
  // 위 칸 — ALT 가 걸려 있으면 그 기준, 아니면 ALT.A 로 고른 목표 고도
  const altBoxV = altHoldOn ? selAlt : altaSelGet();
  ctx.fillStyle = '#000';
  ctx.fillRect(x + 1, y + 1, w - 2, HEAD_H - 2);
  ctx.strokeStyle = on ? '#00cfff' : '#333';
  ctx.lineWidth   = on ? 1.5 : 1;
  ctx.strokeRect(x + 1, y + 1, w - 2, HEAD_H - 2);

  // Line 1: "ALT" label + selAlt value
  ctx.font      = `bold ${Math.max(9, w * 0.14)}px Helvetica Neue, Arial, sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillStyle = on ? '#00cfff' : '#666';
  ctx.fillText('ALT ' + A_LBL(), x + 4, y + 11);
  ctx.font      = `bold ${Math.max(10, w * 0.16)}px Helvetica Neue, Arial, sans-serif`;
  ctx.textAlign = 'right';
  ctx.fillStyle = on ? '#fff' : '#777';
  ctx.fillText(Math.round(altBoxV * acv), x + w - 4, y + 11);

  // Line 2: VS preselect (selVS) — pilot-settable rate for ALT hold mode.
  // When ALT hold is active, shows signed rate matching convergence direction.
  // When idle/off, shows the preselected magnitude (so the pilot can confirm
  // their setting before engaging). Tap the VS row to change selVS.
  let vsStr;
  const _vsmOn = typeof vsModeOn !== 'undefined' && vsModeOn;
  if (_vsmOn) vsStr = (selVS > 0 ? '+' : selVS < 0 ? '−' : '') + Math.abs(Math.round(selVS));   // VS(ALT.A 무장 포함) — 부호 있는 승강률
  else if (on) {
    const d = selAlt - altI;
    vsStr = Math.abs(d) < 1 ? '0' : (d > 0 ? '+' : '−') + Math.abs(selVS);
  } else {
    vsStr = (selVS > 0 ? '+' : selVS < 0 ? '−' : '') + Math.abs(Math.round(selVS));   // 고른 승강률(부호)
  }
  ctx.font      = `${Math.max(8, w * 0.13)}px Helvetica Neue, Arial, sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillStyle = on ? '#ffaa44' : '#665533';
  ctx.fillText('VS', x + 4, y + 22);
  ctx.textAlign = 'right';
  ctx.fillStyle = on ? '#ffaa44' : '#665533';
  ctx.fillText(vsStr, x + w - 4, y + 22);

  // Altitude trend vector (magenta, 6-second VS extrapolation)
  if (Math.abs(vsiSmoothed()) > 10) {
    const altTrend6s = vsiSmoothed() * 0.1;  // ft change in 6 seconds
    const trendY = cy - altTrend6s * pp100 / 100;
    const clampedY = clamp(trendY, tapeY + 2, tapeY + tapeH - 2);
    ctx.strokeStyle = '#ff44ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 2, cy); ctx.lineTo(x + 2, clampedY); ctx.stroke();
    const arrowDir = vsiSmoothed() > 0 ? -1 : 1;
    ctx.fillStyle = '#ff44ff';
    ctx.beginPath();
    ctx.moveTo(x + 2, clampedY);
    ctx.lineTo(x - 2, clampedY + arrowDir * 6);
    ctx.lineTo(x + 6, clampedY + arrowDir * 6);
    ctx.closePath(); ctx.fill();
  }

  ctx.restore();
}

// ────────────────────────────────────────
// VSI (Vertical Speed Indicator)
// ────────────────────────────────────────
const VSI_UP = 3000, VSI_DN = 4000;   // 승강계가 읽는 최대 상승·강하율(fpm)
const VSI_KNEE = 1000;                // 이 아래(±1,000fpm)는 반 칸에 넓게 — 그 위는 좁힌다
// 승강률(fpm) → 눈금 위 자리(가운데 0 · 위 끝 +1 · 아래 끝 −1). 끝을 넘으면 끝에 붙는다.
function vsiFrac(fpm) {
  const mx = fpm >= 0 ? VSI_UP : VSI_DN, a = Math.min(Math.abs(fpm), mx);
  const f = a <= VSI_KNEE ? 0.5 * a / VSI_KNEE : 0.5 + 0.5 * (a - VSI_KNEE) / (mx - VSI_KNEE);
  return Math.sign(fpm) * f;
}
let _pfdAltFs = null;   // 고도계 숫자 크기(눈금 · 값 칸) — drawPFD 가 채운다
function drawVSI(x, y, w, h) {
  ctx.save(); ctx.beginPath(); ctx.rect(x,y,w,h); ctx.clip();
  ctx.fillStyle='rgba(10,18,30,0.6)'; ctx.fillRect(x,y,w,h);   // 고도계 오른쪽에 붙은 반투명 승강계
  // 고도 단위가 m이면 수직속도는 m/s로 표시(눈금도 라운드 m/s 기준)
  // 위로 3,000fpm · 아래로 4,000fpm 까지 읽는다(VSI_UP · VSI_DN). 눈금은 1,000fpm 까지를
  // 반 칸에 넓게 두고 그 위는 좁힌다 — 자주 쓰는 작은 상승률을 잘 읽고, 큰 강하도 담는다.
  const met = unitAlt === 'm';
  const vsD     = fpm => met ? fpm * 0.00508 : fpm;   // fpm → 표시 단위
  const upMax   = vsD(VSI_UP), dnMax = vsD(VSI_DN);   // 표시 단위 최대치 (m/s | fpm)
  const vsStep  = met ? 2.5 : 500;            // 눈금 간격
  const vsMaj   = met ? 5   : 1000;           // 큰 눈금
  const cy=y+h/2, half=h*0.44;
  const vY = v => cy - vsiFrac(met ? v / 0.00508 : v) * half;   // 표시 단위 → 화면 y

  // scale ticks
  for(let v=-Math.floor(dnMax/vsStep+1e-6)*vsStep;v<=upMax+1e-6;v+=vsStep){
    const ty=vY(v);
    if(ty<y+2||ty>y+h-2) continue;
    const maj=Math.abs(v)>1e-6 && Math.abs(v%vsMaj)<1e-6;
    ctx.strokeStyle=maj?'#888':'#444'; ctx.lineWidth=maj?1.5:0.8;
    const tfs = _pfdAltFs ? _pfdAltFs.tick : Math.max(7, w * 0.17);   // 고도계 눈금 숫자와 같은 크기
    const tw=maj?Math.min(w*0.55, w - tfs * 0.75 - 3):w*0.32;
    ctx.beginPath(); ctx.moveTo(x,ty); ctx.lineTo(x+tw,ty); ctx.stroke();
    if(maj){
      ctx.fillStyle='#ccc'; ctx.font=`${tfs}px Helvetica Neue, Arial, sans-serif`;
      ctx.textAlign='left'; ctx.fillText(met?Math.abs(v):Math.abs(v/1000),x+tw+1,ty+tfs*0.36);
    }
  }

  // TCAS RA 승강계 띠 — 붉은 칸(가지 말 승강률) · 초록 칸(갈 승강률)
  try {
    const cue = typeof tcasRaCue !== 'undefined' && tcasState === 'RA' ? tcasRaCue : null;
    if (cue) {
      const yF = f => vY(vsD(clamp(f, -VSI_DN, VSI_UP)));
      (cue.vsNo || []).forEach(([a, b]) => { const ya = yF(b), yb = yF(a); ctx.fillStyle = 'rgba(255,40,40,0.75)'; ctx.fillRect(x, ya, w * 0.28, yb - ya); });
      if (cue.vsGo) { const ya = yF(cue.vsGo[1]), yb = yF(cue.vsGo[0]); ctx.fillStyle = 'rgba(34,224,34,0.85)'; ctx.fillRect(x, ya, w * 0.28, yb - ya); }
    }
  } catch (e) { _swallow(e); }
  // zero line
  ctx.strokeStyle='#555'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(x,cy); ctx.lineTo(x+w*0.65,cy); ctx.stroke();

  // pointer triangle — 값 칸에는 실제 값을, 지시침은 눈금 끝까지만
  const vsS=vsiSmoothed();
  const vs=vsD(vsS);
  const py=clamp(vY(vs), y+8, y+h-24);
  const pc=vsS>50?'#00cc44':vsS<-50?'#ff6644':'#aaa';
  ctx.fillStyle=pc;
  ctx.beginPath(); ctx.moveTo(x+w,py); ctx.lineTo(x+w-9,py-5); ctx.lineTo(x+w-9,py+5); ctx.closePath(); ctx.fill();

  // value box at bottom
  // 값 칸 — 고도계 값과 같은 크기로(칸이 좁아 넘치면 그만큼만 줄인다)
  const vtxt = String(met ? vs.toFixed(1) : Math.round(vs));
  let vfs = _pfdAltFs ? _pfdAltFs.box : Math.max(9, w * 0.2);
  ctx.font = `bold ${vfs}px Helvetica Neue, Arial, sans-serif`;
  const tw0 = ctx.measureText(vtxt).width;
  if (tw0 > w - 2) { vfs = Math.max(8, vfs * (w - 2) / tw0); ctx.font = `bold ${vfs}px Helvetica Neue, Arial, sans-serif`; }
  const bh = Math.max(18, vfs + 6);
  ctx.fillStyle='#000'; ctx.fillRect(x,y+h-bh,w,bh);
  ctx.strokeStyle='#333'; ctx.lineWidth=1; ctx.strokeRect(x,y+h-bh,w,bh);
  ctx.fillStyle=pc;
  ctx.textAlign='center'; ctx.fillText(vtxt,x+w/2,y+h-(bh-vfs*0.72)/2);

  // label at top
  ctx.fillStyle='#aaa'; ctx.font='bold 7px Helvetica Neue, Arial, sans-serif';
  ctx.fillText(met?'M/S':'FPM',x+w/2,y+9);

  // ── 글라이드 패스 지시(ILS) ──
  // ILS 를 잡았을 때만 승강계 왼편에 눈금과 마름모가 뜬다. 마름모가 가운데
  // 기준선 위에 있으면 강하선보다 높다는 뜻이다(계기와 같은 읽기).
  // 승강계 지시침은 오른쪽 끝을 쓰므로 왼쪽 끝에 두어 서로 가리지 않는다.
  let gsv = null;
  try { gsv = gsDeviation(); } catch(e) { _swallow(e); }
  if (gsv) {
    const gx = x + 3.5;                    // 눈금 중심선
    const span = h * 0.30;                 // 최대편위(2점)까지의 길이
    const capt = (typeof gsOn !== 'undefined' && gsOn);
    // 눈금: 가운데 기준선 + 위아래 1·2점
    ctx.strokeStyle = '#7a7a7a'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(gx - 3, cy); ctx.lineTo(gx + 3, cy); ctx.stroke();
    ctx.fillStyle = '#9a9a9a';
    [-2, -1, 1, 2].forEach(n => {
      const dy = cy - n * span / 2;
      if (dy < y + 12 || dy > y + h - 22) return;
      ctx.beginPath(); ctx.arc(gx, dy, 1.6, 0, Math.PI * 2); ctx.fill();
    });
    // 마름모 — 최대편위를 넘으면 끝에 붙이고 속을 비운다(신뢰 구간 밖)
    const dots = clamp(gsv.dots, -2.4, 2.4);
    const py2 = clamp(cy - dots * span / 2, y + 12, y + h - 22);
    const col = capt ? '#ff44ff' : '#dd88ff';
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.6;
    const r2 = 4.5;
    ctx.beginPath();
    ctx.moveTo(gx, py2 - r2); ctx.lineTo(gx + r2, py2);
    ctx.lineTo(gx, py2 + r2); ctx.lineTo(gx - r2, py2); ctx.closePath();
    if (Math.abs(gsv.dots) > 2) ctx.stroke(); else ctx.fill();
    // 머리글 G/S — 붙잡았으면 밝게
    ctx.fillStyle = capt ? '#ff88ff' : '#996699';
    ctx.font = 'bold 7px Helvetica Neue, Arial, sans-serif';
    ctx.textAlign = 'left'; ctx.fillText('G/S', x + 1, y + 18);
  }
  ctx.restore();
}

// ────────────────────────────────────────
// HSI
// ────────────────────────────────────────
// HSI 의 중심·반지름·좌우 남는 폭. 중심(cxC)을 주면 그 세로선에 맞춘다(자세계와 한 줄 — drawPFD)
function hsiGeom(x, y, w, h, cxC) {
  const cx = Number.isFinite(cxC) ? clamp(cxC, x + 40, x + w - 40) : x + w / 2;
  const hw = Math.min(cx - x, x + w - cx);                       // 중심에서 가까운 가장자리까지
  const r  = clamp(h * 0.46, 20, hw * (hw < 210 ? 0.80 : 0.76));
  return { cx, cy: y + h * 0.50, r, leftW: cx - r - x - 8, rightW: x + w - (cx + r) - 8 };
}
function drawHSI(x, y, w, h, cxC) {
  if (!(w >= 40) || !(h >= 40)) return;   // 반지름이 음수가 되는 것을 원천 차단
  ctx.save();  // outer save — ensure lineWidth/strokeStyle don't bleed into drawPFD
  ctx.fillStyle='#654321';
  ctx.fillRect(x,y,w,h);

  const G = hsiGeom(x, y, w, h, cxC);
  const cx   = G.cx;
  const r    = G.r;
  const cy   = G.cy;
  const arrowR = r * 0.84;

  // ── Hover Page mode: simplified HSI + GPS speed readouts ──
  if (hoverPageOn) {
    drawHsiHoverPage(x, y, w, h, cx, cy, r);
    ctx.restore();   // 위의 outer save와 짝 — 없으면 캔버스 상태 스택이 프레임마다 쌓여 시현이 깨진다
    return;
  }

  // ── side panel widths ── (중심을 자세계에 맞추면 좌우 폭이 다르다)
  const sideW = Math.max(30, G.leftW);       // 왼쪽(바람 · TAS/OAT/GS/ISA)
  const sideWR = Math.max(30, G.rightW);     // 오른쪽(NAV SOURCE 3줄)
  const leftX  = x + 4;
  const rightX = cx + r + 4;

  // ── BRG1·BRG2 좌우 패널은 아래 NAV SOURCE 3줄이 대신한다 ──
  // 그 3줄에 FMS·NAV1·NAV2 의 식별자·방위·거리가 이미 다 있어서, 좌측 BRG1
  // 패널은 같은 값을 한 번 더 적는 자리였다. 나침반의 BRG1·BRG2 니들은
  // brg1Visible·brg2Visible 토글로 그대로 유지된다 — 지우는 것은 숫자판뿐이다.

  // ── Wind display (HSI top-right) ── 왼쪽 위에 두면 HDG 칸과 겹쳐 오른쪽 위로 옮겼다
  {
    const wdirFmt = fmtA(toMag(windDir));   // 바람도 자북 기준으로 표기
    const wspdFmt = String(Math.round(windSpd)).padStart(2,'0');
    let wdX = rightX + sideWR / 2;
    const wdY = y + h * 0.10;
    const fs  = Math.max(9, r * 0.105);
    ctx.save();
    ctx.font = `bold ${fs}px Helvetica Neue, Arial, sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    // 오른쪽 칸이 좁으면 글자가 CRHT 칸으로 넘지 않게 안쪽으로 물린다
    const wTxt = `${wdirFmt}°/${wspdFmt}kt`;
    wdX = Math.min(wdX, x + w - ctx.measureText(wTxt).width / 2 - 4);
    ctx.fillText(wTxt, wdX, wdY + fs * 1.1);

    // Wind arrow: points in direction wind is blowing TO (windDir + 180)
    const aLen = Math.min(sideWR * 0.32, 14);
    const wto  = normA(windDir + 180) * D2R;
    const ax   = Math.sin(wto) * aLen;
    const ay   = -Math.cos(wto) * aLen;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(wdX, wdY); ctx.lineTo(wdX + ax, wdY + ay); ctx.stroke();
    // arrowhead
    const hs = 4, ba = wto + Math.PI;
    ctx.beginPath();
    ctx.moveTo(wdX + ax, wdY + ay);
    ctx.lineTo(wdX + ax + Math.sin(ba + 0.45)*hs, wdY + ay - Math.cos(ba + 0.45)*hs);
    ctx.lineTo(wdX + ax + Math.sin(ba - 0.45)*hs, wdY + ay - Math.cos(ba - 0.45)*hs);
    ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.restore();
    // ── 메시지 시현창(바람 정보 아래) ── 콘솔 스위치 · 엔진 상태를 따른다(pfdMsgs)
    const _all = _pfdSideMsgs ? [] : pfdMsgs();   // 자세계 오른쪽 칸이 있으면 거기에(drawPfdSideMsgs)
    // 창은 스톱워치 위까지 — 들어가는 줄 수로 쪽을 나눈다(HOCAS 자리를 메시지에)
    if (!_pfdSideMsgs) {
      const mfs0 = clamp(r * 0.085, 7, 10), RC0 = hsiRightCol(x, y, w, h, cxC);
      const ln = clamp(Math.floor(((RC0.swY - 4) - (wdY + fs * 1.1 + 6)) / (mfs0 * 1.3)), 2, CAS_MAX_LINES);
      if (pfdMainCvs()) pfdCasLines = ln; else drawHSI._lines = ln;
    }
    const _V = _pfdSideMsgs ? { list: [], tag: '' } : casView(pfdMainCvs() ? pfdCasLines : (drawHSI._lines || pfdCasLines), pfdMainCvs()), msgs = _V.tag ? [..._V.list, { t: _V.tag, c: '#ffffff' }] : _V.list;   // 넘치면 쪽넘김(CAS UP · DN) · 옆 칸이면 거기서
    if (!_pfdSideMsgs) _pfdMsgBottom = wdY + fs * 1.1 + 4;    // 바람 글자 아래끝(메시지가 없을 때)
    if (msgs.length) {
      ctx.save();
      const mx0 = rightX, mw = Math.max(20, x + w - 4 - rightX);
      let mfs = clamp(r * 0.085, 7, 10);
      ctx.font = `bold ${mfs}px Helvetica Neue, Arial, sans-serif`;
      const widest = Math.max(...msgs.map(m => ctx.measureText(m.t).width));
      if (widest > mw - 4) { mfs = Math.max(6, mfs * (mw - 4) / widest); ctx.font = `bold ${mfs}px Helvetica Neue, Arial, sans-serif`; }
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      let my = wdY + fs * 1.1 + 6 + mfs * 1.25;
      msgs.forEach(m => { ctx.globalAlpha = casBlinkAlpha(m); ctx.fillStyle = m.c; ctx.fillText(m.t, mx0 + 2, my); my += mfs * 1.3; });
      ctx.globalAlpha = 1;
      _pfdMsgBottom = my - mfs * 1.3 + mfs * 0.35;
      ctx.restore();
    }
  }

  // (FMS · NAV1 · NAV2 목적지 줄은 오른쪽 아래 칸으로 옮겼다 — drawNavSrcBox · HSI 와 겹치지 않게)

  // ── 좌하단 2줄 정보: ①TAS·OAT ②GS·ISA ──
  {
    // TAS: altitude-corrected from displayed speed (~+2% per 1000 ft)
    const tas = simModeOn ? tasKt(S.spd) : S.spd * (1 + 0.02 * S.alt / 1000);   // SIM 은 실제로 움직이는 TAS 그대로
    // GS: TAS vector + (effective) wind vector. Wind is gated by the
    // speed-dependent effect factor — 0 in hover/low-speed, full at cruise.
    const wto = normA(windDir + 180) * D2R;
    const wEff = effectiveWindSpd();
    const gsN = tas * Math.cos(S.hdg * D2R) + wEff * Math.cos(wto);
    const gsE = tas * Math.sin(S.hdg * D2R) + wEff * Math.sin(wto);
    const gs  = Math.sqrt(gsN*gsN + gsE*gsE);
    // ISA: 표준대기 온도, OAT: 지면 METAR 온도 기준 감률 보정(-1.98°C/1000ft)
    const isaC = 15 - 1.98 * S.alt / 1000;
    const oatC = _oatSurfaceC - 1.98 * S.alt / 1000;

    // 한 줄에 한 가지씩 네 줄 — 왼쪽 아래 구석(둥근 나침반이 비우는 자리)에 붙여, 나침반을 자세계 중심에 맞출 수 있게 한다
    const valFs = clamp(r * 0.115, 10, 16);
    const lblFs = clamp(r * 0.08, 8, 12);
    const lblFont = `${lblFs}px Helvetica Neue, Arial, sans-serif`;
    const valFont = `bold ${valFs}px Helvetica Neue, Arial, sans-serif`;
    const _sl = S_LBL().toLowerCase();
    const rows4 = [
      ['TAS', `${Math.round(tas*S_CV())}${_sl}`, '#88ccff'],
      ['OAT', uTemp(oatC), '#ffd54f'],
      ['GS',  `${Math.round(gs*S_CV())}${_sl}`, '#00cc44'],
      ['ISA', uTemp(isaC), '#aaa'],
    ];
    ctx.save();
    ctx.font = lblFont; const lw = Math.max(...rows4.map(q => ctx.measureText(q[0] + ' ').width));
    const sp = valFs * 1.25, y0 = y + h - 6 - sp * 3;
    rows4.forEach((q, k) => {
      const yy = y0 + sp * k;
      ctx.textAlign = 'left';
      ctx.font = lblFont; ctx.fillStyle = '#888'; ctx.fillText(q[0], leftX + 2, yy);
      ctx.font = valFont; ctx.fillStyle = q[2]; ctx.fillText(q[1], leftX + 2 + lw, yy);
    });
    ctx.restore();
  }

  // ── compass ──
  // HSI 카드는 계기 헤딩(MG = 실제 기수, DG = 방향 자이로 — 오차를 품는다)을 따른다.
  // 카드 위의 HDG bug·코스·방위 바늘·지상 항적도 카드 기준으로 그린다.
  const Hi = hdgInd();
  ctx.save(); ctx.translate(cx, cy);

  ctx.beginPath(); ctx.arc(0,0,r+3,0,Math.PI*2);
  ctx.strokeStyle='#1a0e04'; ctx.lineWidth=3; ctx.stroke();
  ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2);
  ctx.fillStyle='#654321'; ctx.fill();

  // rotating rose
  ctx.save();
  ctx.rotate(-toMag(Hi) * D2R);   // 카드 눈금이 자북(°M)을 가리키게
  for (let a=0;a<360;a+=5) {
    const rad=a*D2R, is30=a%30===0, is10=a%10===0;
    const rOut=r*0.97, rIn=r*(is30?0.87:is10?0.915:0.955);
    ctx.strokeStyle=is30?'#bbb':is10?'#777':'#3a3a3a';
    ctx.lineWidth=is30?2:is10?1.5:0.8;
    ctx.beginPath();
    ctx.moveTo(Math.sin(rad)*rOut,-Math.cos(rad)*rOut);
    ctx.lineTo(Math.sin(rad)*rIn, -Math.cos(rad)*rIn);
    ctx.stroke();
  }
  const ROSE={0:'N',30:'3',60:'6',90:'E',120:'12',150:'15',180:'S',210:'21',240:'24',270:'W',300:'30',330:'33'};
  const fs=Math.max(9,r*0.115);
  for (const [ang,label] of Object.entries(ROSE)) {
    const a=Number(ang), rad=a*D2R, lr=r*0.82;
    ctx.save();
    ctx.translate(Math.sin(rad)*lr,-Math.cos(rad)*lr);
    ctx.rotate(rad);
    ctx.fillStyle=a===0?'#ff5555':'#ddd';
    ctx.font=`bold ${fs}px Helvetica Neue, Arial, sans-serif`;
    ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(label,0,0);
    ctx.restore();
  }
  ctx.restore(); // end rose rotation

  // Ground track diamond (magenta, on compass ring)
  {
    const trk = computeTrack();
    const trkRelRad = normAS(trk - Hi) * D2R;
    const gtR = r * 0.97;
    const gtX = Math.sin(trkRelRad) * gtR;
    const gtY = -Math.cos(trkRelRad) * gtR;
    const gs2 = 6;
    ctx.fillStyle = '#ff44ff';
    ctx.beginPath();
    ctx.moveTo(gtX, gtY - gs2);
    ctx.lineTo(gtX + gs2 * 0.55, gtY);
    ctx.lineTo(gtX, gtY + gs2);
    ctx.lineTo(gtX - gs2 * 0.55, gtY);
    ctx.closePath(); ctx.fill();
  }

  // ── HDG bug (선택 헤딩) — 컴퍼스 링 위 청록 노치 ──
  {
    const bugRel = normAS(selHdg - Hi) * D2R;
    const bR = r * 0.99, bw = 5, bh = 7;
    ctx.save();
    ctx.rotate(bugRel);
    ctx.fillStyle = hdgSelOn ? '#00e5ff' : '#4a6a72';
    ctx.beginPath();
    ctx.moveTo(-bw, -bR);        ctx.lineTo(bw, -bR);
    ctx.lineTo(bw, -bR + bh);    ctx.lineTo(bw * 0.35, -bR + bh);
    ctx.lineTo(0, -bR + bh * 0.45);
    ctx.lineTo(-bw * 0.35, -bR + bh); ctx.lineTo(-bw, -bR + bh);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    // 선택 헤딩 수치(컴퍼스 상단) — 선회 중이면 도는 쪽 화살표(▶ 오른쪽 · ◀ 왼쪽 · 07-sim.js hdgTurnDir)
    const tDir = pfdHdgTurnDir();
    ctx.fillStyle = hdgSelOn ? '#00e5ff' : '#4a6a72';
    ctx.font = `bold ${Math.max(9, r * 0.115)}px Helvetica Neue, Arial, sans-serif`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const hTxt = fmtA(toMag(selHdg)) + '°';
    ctx.fillText(hTxt, -r + 2, -r + 6);
    if (tDir) ctx.fillText(tDir > 0 ? ' ▶' : ' ◀', -r + 2 + ctx.measureText(hTxt).width, -r + 6);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    // 컴퍼스 안쪽 호 — 기수(위)에서 도는 쪽으로 남은 각만큼(최대 60°) · 끝에 화살촉
    if (tDir) {
      let e = normAS(selHdg - Hi);
      if (Math.sign(e) === -tDir && Math.abs(e) > HDG_ROLLOUT_DEG) e += 360 * tDir;
      const span = Math.min(60, Math.abs(e)) * D2R * tDir, ar = r * 0.84, a0 = -Math.PI / 2, a1 = a0 + span;
      if (Math.abs(span) > 2 * D2R) {
        ctx.save(); ctx.strokeStyle = '#00e5ff'; ctx.fillStyle = '#00e5ff'; ctx.lineWidth = Math.max(1.5, r * 0.02);
        ctx.beginPath(); ctx.arc(0, 0, ar, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke();
        const hx = Math.cos(a1) * ar, hy = Math.sin(a1) * ar, tx = -Math.sin(a1) * tDir, ty = Math.cos(a1) * tDir, hs = Math.max(5, r * 0.06);
        ctx.beginPath(); ctx.moveTo(hx + tx * hs, hy + ty * hs);
        ctx.lineTo(hx - ty * hs * 0.5, hy + tx * hs * 0.5); ctx.lineTo(hx + ty * hs * 0.5, hy - tx * hs * 0.5); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
  }

  // ── CRS arrow + CDB (Course Deviation Bar) ──
  const dotGap = r * 0.248;
  let cdiOff = 0, cdbActive = false, cdbWp = null;

  if (navSrc === 'FMS' && S.awp >= 0 && S.awp < S.wps.length) {
    // FMS: cross-track error from fwp→awp leg (positive = right of course)
    // CDI deflects opposite: right of course → needle left (negative cdiOff)
    cdbWp = S.wps[S.awp];
    const xtk = courseXtk(activeCourseLine());   // updateNav·지도·AP와 동일 기준선
    cdiOff = clamp(-xtk / rnp, -1, 1) * 2 * dotGap;
    cdbActive = true;
  } else if ((navSrc !== 'FMS') && navLat !== null && navLon !== null && navInRange(navRadios[navSrc])) {
    cdbWp = { lat: navLat, lon: navLon };
    const brgFromNav = bearing(navLat, navLon, S.lat, S.lon);
    const devDeg     = normAS(brgFromNav - normA(vorObsCrs + 180));
    const fullScale  = 15;   // NAV1/NAV2 = VOR full-scale
    cdiOff = clamp(Math.sin(devDeg * D2R) / Math.sin(fullScale * D2R), -1, 1) * 2 * dotGap;
    cdbActive = true;
  }
  const CG = '#ffffff';
  const dispCrs = activeCrs(); // 현재 navSrc 에 맞는 표시 코스

  ctx.save();
  ctx.rotate((dispCrs - Hi) * D2R);

  // CRS course arrow — 머리: 화살촉, 꼬리: 선만
  ctx.strokeStyle = CG; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, -r*0.23); ctx.lineTo(0, -arrowR+14); ctx.stroke();
  ctx.fillStyle = CG; ctx.beginPath();
  ctx.moveTo(0, -arrowR); ctx.lineTo(-6, -arrowR+14); ctx.lineTo(6, -arrowR+14);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, r*0.23); ctx.lineTo(0, arrowR); ctx.stroke();

  // Deviation scale dots ±1, ±2
  for (let i = -2; i <= 2; i++) {
    if (i === 0) continue;
    ctx.beginPath(); ctx.arc(i * dotGap, 0, 3.5, 0, Math.PI*2);
    ctx.fillStyle = '#333'; ctx.fill();
    ctx.beginPath(); ctx.arc(i * dotGap, 0, 3.5, 0, Math.PI*2);
    ctx.strokeStyle = '#666'; ctx.lineWidth = 1; ctx.stroke();
  }

  // CDB needle — vertical bar that moves laterally
  if (cdbActive) {
    ctx.strokeStyle = CG; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cdiOff, -r * 0.38);
    ctx.lineTo(cdiOff,  r * 0.38);
    ctx.stroke();
    // TO / FROM flag
    const brgRef = bearing(S.lat, S.lon, cdbWp.lat, cdbWp.lon);
    const diff = normA(brgRef - dispCrs);
    const toFlag = diff < 90 || diff > 270;
    ctx.fillStyle = CG;
    ctx.font = `bold ${Math.max(8, r*0.095)}px Helvetica Neue, Arial, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(toFlag ? 'TO' : 'FROM', 0, toFlag ? -r*0.34 : r*0.34);
    ctx.textBaseline = 'alphabetic';
  } else if (navSrc !== 'FMS' && navLat !== null) {
    // 국은 맞췄는데 신호가 없다(범위 밖 · 가시선 아래) — 빨간 NAV 깃발
    const fs = Math.max(9, r * 0.11);
    ctx.fillStyle = '#e02020'; ctx.fillRect(-fs * 1.6, -r * 0.2 - fs * 0.7, fs * 3.2, fs * 1.4);
    ctx.fillStyle = '#fff'; ctx.font = `bold ${fs}px Helvetica Neue, Arial, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('NAV', 0, -r * 0.2); ctx.textBaseline = 'alphabetic';
  }
  ctx.restore();

  // ── BRG1 needle (VOR/ILS → 파란 단선, 머리 화살촉·꼬리 선) ──
  const _b1st = brgTarget(1);   // 소프트키 Bearing1 이 고른 국(처음은 튜닝된 VOR/ILS)
  if (_b1st) {
    const brg1 = bearing(S.lat, S.lon, _b1st.lat, _b1st.lon);
    ctx.save(); ctx.rotate((brg1 - Hi) * D2R);
    const C1 = '#44aaff';
    ctx.strokeStyle = C1; ctx.fillStyle = C1; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0,-r*0.23); ctx.lineTo(0,-arrowR+14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0,-arrowR); ctx.lineTo(-6,-arrowR+14); ctx.lineTo(6,-arrowR+14); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0,r*0.23); ctx.lineTo(0,arrowR); ctx.stroke();
    ctx.restore();
  }

  // ── BRG2 needle (FMS active WP → 녹색 복선, 머리 화살촉·꼬리 선) ──
  const _b2st = brgTarget(2);   // 소프트키 Bearing2 가 고른 국(처음은 FMS 활성 지점)
  if (_b2st) {
    const brg2fms = bearing(S.lat, S.lon, _b2st.lat, _b2st.lon);
    ctx.save(); ctx.rotate((brg2fms - Hi) * D2R);
    const C2 = '#00cc44', g = 5.5;
    ctx.strokeStyle = C2; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-g,-r*0.23); ctx.lineTo(-g,-arrowR+14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo( g,-r*0.23); ctx.lineTo( g,-arrowR+14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-g,-arrowR+14); ctx.lineTo(0,-arrowR); ctx.lineTo(g,-arrowR+14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-g,r*0.23); ctx.lineTo(-g,arrowR); ctx.stroke();
    ctx.beginPath(); ctx.moveTo( g,r*0.23); ctx.lineTo( g,arrowR); ctx.stroke();
    ctx.restore();
  }

  // ── Ground track indicator (purple diamond at compass edge) ──
  if (windSpd > 0) {
    const trk = computeTrack();
    ctx.save(); ctx.rotate((trk - Hi) * D2R);
    const dR = arrowR + 2;
    const ds = r * 0.07;
    ctx.beginPath();
    ctx.moveTo(0, -dR);        // top
    ctx.lineTo(ds, -dR + ds);  // right
    ctx.lineTo(0, -dR + ds*2); // bottom
    ctx.lineTo(-ds, -dR + ds); // left
    ctx.closePath();
    ctx.fillStyle = '#cc44cc'; ctx.fill();
    ctx.strokeStyle = '#000';  ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
  }

  // ── center aircraft ──
  const mw=r*0.12;
  ctx.strokeStyle='#fff'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(-mw,0); ctx.lineTo(-mw*0.35,0); ctx.lineTo(-mw*0.12,mw*0.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo( mw,0); ctx.lineTo( mw*0.35,0); ctx.lineTo( mw*0.12,mw*0.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0,-mw*0.85); ctx.lineTo(0,mw*0.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(0,0,3,0,Math.PI*2); ctx.fillStyle='#fff'; ctx.fill();

  // ── heading index ──
  ctx.fillStyle='#fff';
  ctx.beginPath(); ctx.moveTo(0,-r-1); ctx.lineTo(-9,-r+13); ctx.lineTo(9,-r+13); ctx.closePath(); ctx.fill();

  ctx.restore(); // end translate cx,cy

  // ── HDG / CRS readout boxes (Garmin 스타일: 시안 라벨 + 흰 숫자) ──
  // HSI 윗 테두리(y)에 박스 아랫변이 맞닿도록 위로 올려 컴퍼스 로즈와 겹치지 않게 함
  const bw=64, bh=20, gap=4;
  const boxY = y - bh;              // 박스 아랫변 = HSI 윗 테두리
  const txtY = boxY + 14;          // 텍스트 베이스라인(박스 상단 기준 +14)
  const hdgX = cx - bw - gap/2;
  const crsX = cx + gap/2;
  ctx.lineWidth=1;
  // HDG box
  ctx.fillStyle='#000'; ctx.strokeStyle='#555';
  ctx.fillRect(hdgX,boxY,bw,bh); ctx.strokeRect(hdgX,boxY,bw,bh);
  ctx.textAlign='left';
  ctx.fillStyle='#00cfff'; ctx.font='bold 11px Helvetica Neue, Arial, sans-serif';
  ctx.fillText('HDG', hdgX+4, txtY);
  ctx.fillStyle='#fff'; ctx.font='bold 13px Helvetica Neue, Arial, sans-serif'; ctx.textAlign='right';
  ctx.fillText(fmtA(toMag(Hi))+'°', hdgX+bw-4, txtY);
  // DG — 방향 자이로로만 나는 중(자기장에 맞추지 않음). HDG 칸 왼쪽에 호박색으로
  if (hdgRef === 'DG') {
    ctx.fillStyle='#ffb000'; ctx.font='bold 12px Helvetica Neue, Arial, sans-serif';
    ctx.fillText('DG', hdgX-6, txtY);
  }
  // CRS box
  ctx.fillStyle='#000'; ctx.strokeStyle='#555';
  ctx.fillRect(crsX,boxY,bw,bh); ctx.strokeRect(crsX,boxY,bw,bh);
  ctx.textAlign='left';
  ctx.fillStyle='#00cfff'; ctx.font='bold 11px Helvetica Neue, Arial, sans-serif';
  ctx.fillText('CRS', crsX+4, txtY);
  ctx.fillStyle='#fff'; ctx.font='bold 13px Helvetica Neue, Arial, sans-serif'; ctx.textAlign='right';
  ctx.fillText(fmtA(toMag(activeCrs()))+'°', crsX+bw-4, txtY);
  ctx.restore();  // outer restore — matches save at function entry
}

// ── Hover Page HSI: Garmin-style compass rose + GPS speed readouts ──
// HOVER PAGE 전 반경(ft) — 위치 지시자·SHIP·WPT가 모두 이 축척을 공유한다
const HOVER_FT = 50;
// 어떤 좌표의 기체 기준(body frame) 상대 위치를 ft로 반환.
// HOVER PAGE의 세 지시자(호버 위치·SHIP·WPT)가 같은 계산을 각자 갖고 있던 것을 통합.
function bodyRelFt(lat, lon) {
  const FT_PER_M = 3.28084;
  const relN = (lat - S.lat) * M_PER_DEG * FT_PER_M;
  const relE = (lon - S.lon) * M_PER_DEG * Math.cos(S.lat * D2R) * FT_PER_M;
  const c = Math.cos(S.hdg * D2R), sn = Math.sin(S.hdg * D2R);
  const fwd =  relN * c + relE * sn;
  const lt  = -relN * sn + relE * c;
  return { fwd, lat: lt, dist: Math.hypot(fwd, lt) };
}

function drawHsiHoverPage(x, y, w, h, cx, cy, rFull) {
  const r      = rFull;                        // same radius as normal HSI
  const sideW  = (w - r * 2) / 2 - 6;
  const leftX  = x + 4;
  const rightX = cx + r + 4;

  // ── Compass rose (same position/size as normal HSI) ──
  ctx.save();
  ctx.translate(cx, cy);

  // Dark-brown inner fill (Garmin style)
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI*2);
  ctx.fillStyle = '#654321'; ctx.fill();

  // Outer bezel
  ctx.beginPath(); ctx.arc(0, 0, r + 3, 0, Math.PI*2);
  ctx.strokeStyle = '#111'; ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI*2);
  ctx.strokeStyle = '#999'; ctx.lineWidth = 1.5; ctx.stroke();

  // ── Rotating rose (heading-up) ──
  ctx.save();
  ctx.rotate(-toMag(hdgInd()) * D2R);   // 카드 눈금이 자북(°M)을 가리키게
  for (let a = 0; a < 360; a += 5) {
    const rad = a * D2R, is30 = a % 30 === 0, is10 = a % 10 === 0;
    const rOut = r * 0.97;
    const rIn  = r * (is30 ? 0.87 : is10 ? 0.915 : 0.955);
    ctx.strokeStyle = is30 ? '#ddd' : is10 ? '#888' : '#555';
    ctx.lineWidth   = is30 ? 2 : is10 ? 1.5 : 0.8;
    ctx.beginPath();
    ctx.moveTo(Math.sin(rad)*rOut, -Math.cos(rad)*rOut);
    ctx.lineTo(Math.sin(rad)*rIn,  -Math.cos(rad)*rIn);
    ctx.stroke();
  }
  // Garmin-style compass labels
  const ROSE_H = {'0':'N','30':'3','60':'6','90':'E','120':'12','150':'15',
                  '180':'S','210':'21','240':'24','270':'W','300':'30','330':'33'};
  const rosFs = Math.max(9, r * 0.115);
  for (const [ang, lbl] of Object.entries(ROSE_H)) {
    const a = Number(ang), rad = a * D2R, lr = r * 0.82;
    ctx.save();
    ctx.translate(Math.sin(rad)*lr, -Math.cos(rad)*lr);
    ctx.rotate(rad);
    ctx.fillStyle = a === 0 ? '#ff5555' : '#ddd';
    ctx.font = `bold ${rosFs}px Helvetica Neue, Arial, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(lbl, 0, 0);
    ctx.restore();
  }
  ctx.restore(); // end rose rotation

  // Fixed heading index (top triangle)
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(0, -r + 1); ctx.lineTo(-6, -r + 13); ctx.lineTo(6, -r + 13);
  ctx.closePath(); ctx.fill();

  // Center crosshair
  const ch = r * 0.11;
  ctx.strokeStyle = '#ccc'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-ch, 0); ctx.lineTo(ch, 0);
  ctx.moveTo(0, -ch); ctx.lineTo(0, ch);
  ctx.stroke();

  // ── Speed vector + position marker (clipped) ──
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.94, 0, Math.PI*2); ctx.clip();

  const SCL_KT = 10;            // full radius = 10 kt
  const pxPerKt = r / SCL_KT;
  const vx = gspdActLat * pxPerKt;
  const vy = -gspdActFwd * pxPerKt;

  if (Math.hypot(vx, vy) > 1) {
    ctx.strokeStyle = '#00ff88'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(vx, vy); ctx.stroke();
    const ang = Math.atan2(vy, vx), ah = 8;
    ctx.beginPath();
    ctx.moveTo(vx, vy);
    ctx.lineTo(vx - ah*Math.cos(ang - Math.PI/7), vy - ah*Math.sin(ang - Math.PI/7));
    ctx.moveTo(vx, vy);
    ctx.lineTo(vx - ah*Math.cos(ang + Math.PI/7), vy - ah*Math.sin(ang + Math.PI/7));
    ctx.stroke();
  }

  // Hover-position marker in body frame
  if (hoverPosOn && hoverPosLat !== null) {
    const b = bodyRelFt(hoverPosLat, hoverPosLon);
    const pxPerFt = r / HOVER_FT;
    const mX =  b.lat * pxPerFt;
    const mY = -b.fwd * pxPerFt;
    const sqSize = Math.max(10, r * 0.16);
    ctx.fillStyle   = 'rgba(255,204,0,0.2)';
    ctx.strokeStyle = '#ffcc00';
    ctx.lineWidth   = 1.5;
    ctx.beginPath();
    ctx.rect(mX - sqSize/2, mY - sqSize/2, sqSize, sqSize);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore(); // end clip

  // ── SHIP 상대 위치 지시자 — 따로 그리지 않는다 ──
  // 함정은 TACAN(I-SHP)으로 잡는다. 그 무선이 NAV 소스면 아래 붉은 지시(FMS 웨이포인트와 같은 표시)가
  // 함정을 가리킨다 — FMS · 붉은 표시 · 함정이 한 묶음이다.
  let _shipRel = null;
  // ── 활성 비행계획 웨이포인트 상대 위치 (SHIP과 동일 방식, 빨간 삼각형) ──
  let _wpRel = null, _wpDistNM = null, _wpBrgT = null, _wpDistFt = null, _wpNear = false, _wpName = '';
  // 붉은 지시의 표적 — NAV 소스가 함정 TACAN(I-SHP)이면 함정, 아니면 활성 비행계획 웨이포인트
  const _tac = (typeof navRadios !== 'undefined' && navRadios[navSrc] && navRadios[navSrc].ship &&
                navRadios[navSrc].lat !== null && navRadios[navSrc].lat !== undefined) ? navRadios[navSrc] : null;
  const _tgt = _tac ? { ident: 'I-SHP', lat: _tac.lat, lon: _tac.lon }
             : (S.awp >= 0 && S.awp < S.wps.length) ? S.wps[S.awp] : null;
  if (_tgt) {
    const wp = _tgt;
    _wpName   = wp.ident || 'WPT';
    _wpDistNM = distance(S.lat, S.lon, wp.lat, wp.lon);
    _wpBrgT   = bearing(S.lat, S.lon, wp.lat, wp.lon);
    _wpRel    = normA(_wpBrgT - S.hdg);

    const b = bodyRelFt(wp.lat, wp.lon);
    _wpDistFt = b.dist;
    _wpNear   = _wpDistFt <= HOVER_FT;

    const tri = sz => {   // 위(-Y)를 향한 삼각형
      ctx.beginPath();
      ctx.moveTo(0, -sz);
      ctx.lineTo(sz * 0.72, sz * 0.6);
      ctx.lineTo(-sz * 0.72, sz * 0.6);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,45,45,0.4)'; ctx.fill();
      ctx.strokeStyle = '#ff2d2d'; ctx.lineWidth = 1.6; ctx.stroke();
    };

    if (_wpNear) {
      // 반경 내: 호버 위치 지시자와 동일 축척으로 실제 상대위치에 표시
      const pxPerFt = r / HOVER_FT;
      ctx.save();
      ctx.beginPath(); ctx.arc(0, 0, r * 0.94, 0, Math.PI*2); ctx.clip();
      ctx.translate(b.lat * pxPerFt, -b.fwd * pxPerFt);
      tri(Math.max(8, r * 0.12));
      ctx.restore();
    } else {
      // 반경 밖: 로즈 안쪽 니들 + 중심→웨이포인트 점선
      const rad = _wpRel * D2R, pr = r * 0.58;
      const px = Math.sin(rad) * pr, py = -Math.cos(rad) * pr;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,45,45,0.55)'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(px, py); ctx.stroke(); ctx.setLineDash([]);
      ctx.translate(px, py); ctx.rotate(rad);   // 바깥쪽(웨이포인트 방향)을 향함
      tri(Math.max(7, r * 0.10));
      ctx.restore();
    }
  }

  ctx.restore(); // end translate(cx, cy)

  // ── 하단 WPT 판독: 상대방위 · 자방위 · 거리 ──
  if (_wpRel !== null) {
    const fs = Math.max(9, r * 0.115);
    const magB = normA(Math.round(_wpBrgT - RULER_VAR));
    const relTxt = String(Math.round(_wpRel) % 360).padStart(3,'0');
    const distTxt = _wpNear ? uAlt(_wpDistFt) : uDist(_wpDistNM, 2);
    const txt = `${_wpName}  R${relTxt}°  ${String(magB % 360).padStart(3,'0')}°M  ${distTxt}`;
    ctx.save();
    ctx.font = `bold ${fs}px Helvetica Neue, Arial, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    // SHIP 판독이 함께 나오면 그 위 줄에 배치
    const shipShown = (typeof _shipRel !== 'undefined' && _shipRel !== null);
    const ty = Math.min(y + h - 3, cy + r + fs * 1.6) - (shipShown ? fs + 7 : 0);
    const tw = ctx.measureText(txt).width;
    ctx.fillStyle = 'rgba(20,0,0,0.75)';
    ctx.fillRect(cx - tw/2 - 5, ty - fs - 2, tw + 10, fs + 6);
    ctx.strokeStyle = '#ff2d2d66'; ctx.lineWidth = 1;
    ctx.strokeRect(cx - tw/2 - 5, ty - fs - 2, tw + 10, fs + 6);
    ctx.fillStyle = '#ff5a5a';
    ctx.fillText(txt, cx, ty);
    ctx.restore();
  }

  // (하단 SHIP 판독은 없앴다 — 함정은 I-SHP 로 붉은 판독에 나온다)


  // ── Side panels: speed readouts left (actual) / right (reference) ──
  if (sideW < 20) return;

  const refColor = gspdOn ? '#cc44ff' : '#aa33cc';
  const latDir   = gspdActLat >= 0 ? '→' : '←';
  const fwdDir   = gspdActFwd >= 0 ? '↑' : '↓';
  const rLatDir  = (gspdRefLat || 0) >= 0 ? '→' : '←';
  const rFwdDir  = (gspdRefFwd || 0) >= 0 ? '↑' : '↓';
  const refLatTxt = gspdRefLat === null ? '--' : `${Math.round(Math.abs(gspdRefLat))}KT`;
  const refFwdTxt = gspdRefFwd === null ? '--' : `${Math.round(Math.abs(gspdRefFwd))}KT`;

  const valFs  = Math.max(11, sideW * 0.22);
  const lblFs  = Math.max(8,  sideW * 0.16);
  const baseY  = cy - valFs * 1.2;   // vertically centred around compass centre
  const row1Y  = baseY;
  const row2Y  = baseY + valFs * 1.6 + lblFs;

  ctx.save();
  ctx.textBaseline = 'middle';

  // ── Left panel: actual GS ──
  const lCx = leftX + sideW / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#aaa'; ctx.font = `bold ${lblFs}px Helvetica Neue, Arial, sans-serif`;
  ctx.fillText('GS', lCx, row1Y - lblFs * 1.1);
  // lateral
  ctx.fillStyle = '#00ff88'; ctx.font = `${lblFs}px Helvetica Neue, Arial, sans-serif`;
  ctx.fillText(latDir, lCx - valFs * 0.9, row1Y);
  ctx.font = `bold ${valFs}px Helvetica Neue, Arial, sans-serif`;
  ctx.fillText(`${Math.round(Math.abs(gspdActLat))}KT`, lCx + valFs * 0.2, row1Y);
  // forward
  ctx.font = `${lblFs}px Helvetica Neue, Arial, sans-serif`;
  ctx.fillText(fwdDir, lCx - valFs * 0.9, row2Y);
  ctx.font = `bold ${valFs}px Helvetica Neue, Arial, sans-serif`;
  ctx.fillText(`${Math.round(Math.abs(gspdActFwd))}KT`, lCx + valFs * 0.2, row2Y);

  // ── Right panel: reference GS ──
  const rCx = rightX + sideW / 2;
  ctx.fillStyle = '#aaa'; ctx.font = `bold ${lblFs}px Helvetica Neue, Arial, sans-serif`;
  ctx.fillText('REF', rCx, row1Y - lblFs * 1.1);
  // lateral
  ctx.fillStyle = refColor; ctx.font = `${lblFs}px Helvetica Neue, Arial, sans-serif`;
  ctx.fillText(rLatDir, rCx - valFs * 0.9, row1Y);
  ctx.font = `bold ${valFs}px Helvetica Neue, Arial, sans-serif`;
  ctx.fillText(refLatTxt, rCx + valFs * 0.2, row1Y);
  // forward
  ctx.font = `${lblFs}px Helvetica Neue, Arial, sans-serif`;
  ctx.fillText(rFwdDir, rCx - valFs * 0.9, row2Y);
  ctx.font = `bold ${valFs}px Helvetica Neue, Arial, sans-serif`;
  ctx.fillText(refFwdTxt, rCx + valFs * 0.2, row2Y);

  ctx.restore();
}


