// ── LOWER CONSOLE(하부 콘솔) ── 탭의 'LOWER' 로 연다. 상부 콘솔(17-upper.js)과 같은 엔진·같은 저장소를 쓴다
// (스위치 id 가 서로 달라 ovhdGet · ovhdSet · ovhdOn 으로 함께 읽고 쓴다).
// 실기 하부 콘솔 그림(⑥~⑰)대로 — 왼쪽 열: ⑰ AHRS · ⑯ AFCAU · ⑮ 비디오 컨버터 · ⑭ 비상부주 · ⑬ 호이스트 · ⑫ CPI · ⑪ PA
//                                    오른쪽 열: ⑥ FUEL · ⑦ C-5000 · ⑧ NPX138 VHF-FM · ⑨ AVCS · ⑩ MPP · NOSE WHEEL LOCK · PARKING BRAKE
// 조작 종류: lpb(눌러 두는 사각 버튼 — 들어가면 글씨가 켜진다) · key(누르는 동안만) · lamp(표시등) · disp(표시창) 와 상부 콘솔의 것들.

// 맨 위 줄(사진 — 두 화면 사이 가운데 스택): ICE RATE METER(LWC) · BLADE DE-ICE · CHELTON SAR DF — 아래 판들은 그만큼(LCON_TOP) 내려간다
// 판을 누르면 그 판이 창에 꽉 차게 커진다(팬더 콘솔처럼 — 17-upper.js consoleZoom · '◀ 전체 콘솔' · Esc)
const LCON_W = 1000, LCON_TOP = 260, LCON_H = 1400 + LCON_TOP;
const _lit = id => () => { try { return ovhdGet(id) === 'ARMED' || ovhdGet(id) === 1 || ovhdGet(id) === 'IN'; } catch (e) { return false; } };
// ── ICE RATE METER — 착빙 탐지기 · 착빙강도패널(FLM 2.3 · 7.10 · SDS 30-60-00) ──
//   탐지기(동체 오른쪽 가운데 바깥)는 쌓이는 얼음으로 탐지봉의 고유 진동수가 떨어지는 것으로 LWC(액체 수분량 g/m³)를 잰다 —
//   얼음이 붙으면 안의 히터가 녹이고(10~60초) 다시 잰다. 어는 온도(0 ~ −20°C)의 구름 · 비 속(29-env.js envMoisture)에서
//   과냉각 물방울이 많다(−5°C 둘레가 가장 많다).
//   눈금 0 · .25 · .5 · 1.0(가운데) · 1.5 · 2.0 — T(Trace) · L(Light) · M(Moderate) · H(Heavy). 탐지기 결함 · 전원이 없으면 FAIL 깃발.
//   PRESS TO TEST — 한 번 누르면 시험 신호(15초)가 생겨 바늘이 가운데(1.0)로 가 25초 지시한 뒤 0 으로 돌아온다 ·
//     누른 지 5초에 CAS ICE DETECD 가 뜨고 바늘이 0 으로 내리면 꺼진다 · 시험 동안 탐지기 히터가 돈다(만져 보면 따뜻하다)
const ICE_PTS = [[0, -130], [0.25, -82], [0.5, -42], [1, 0], [1.5, 45], [2, 90]];
const ICE_MAX = 2, ICE_TEST_HOLD = 27, ICE_TEST_CAS = 5;
function iceAng(v) {
  v = clamp(v, 0, ICE_MAX);
  for (let i = 1; i < ICE_PTS.length; i++) {
    const [v0, a0] = ICE_PTS[i - 1], [v1, a1] = ICE_PTS[i];
    if (v <= v1) return a0 + (a1 - a0) * (v - v0) / (v1 - v0);
  }
  return ICE_PTS[ICE_PTS.length - 1][1];
}
function _icePt(a, r) { const t = a * D2R; return [(115 + Math.sin(t) * r).toFixed(1), (106 - Math.cos(t) * r).toFixed(1)]; }
function _iceArc(v0, v1, r) { const a = _icePt(iceAng(v0), r), b = _icePt(iceAng(v1), r); return `M${a[0]} ${a[1]} A${r} ${r} 0 ${iceAng(v1) - iceAng(v0) > 180 ? 1 : 0} 1 ${b[0]} ${b[1]}`; }
function iceSvg() {
  const bands = [[0.04, 0.25, '#f2f2f2', 'T'], [0.25, 0.5, '#ffd21a', 'L'], [0.5, 1, '#ff8a1a', 'M'], [1, 2, '#e0281e', 'H']];
  let o = '<svg viewBox="0 0 230 212" width="230" height="212">' +
    '<circle cx="115" cy="106" r="101" fill="#1a1b1d" stroke="#050505" stroke-width="2"/>' +
    '<circle cx="115" cy="106" r="94" fill="#0b0b0c" stroke="#3a3c40" stroke-width="1.5"/>';
  bands.forEach(([a, b, c, l]) => {
    o += `<path d="${_iceArc(a, b, 60)}" fill="none" stroke="${c}" stroke-width="9"/>`;
    const p = _icePt(iceAng((a + b) / 2), 44);
    o += `<text x="${p[0]}" y="${p[1]}" fill="${c}" font-size="13" font-weight="bold" text-anchor="middle" dominant-baseline="central">${l}</text>`;
  });
  for (let v = 0; v <= ICE_MAX + 1e-4; v += 0.125) {               // 눈금 — 큰 눈금은 숫자 자리
    const big = [0, 0.25, 0.5, 1, 1.5, 2].some(x => Math.abs(x - v) < 1e-6), a = _icePt(iceAng(v), 90), b = _icePt(iceAng(v), big ? 76 : 82);
    o += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#eee" stroke-width="${big ? 2.6 : 1.4}"/>`;
  }
  [[0, '0'], [0.25, '.25'], [0.5, '.5'], [1, '1.0'], [1.5, '1.5'], [2, '2.0']].forEach(([v, t]) => {
    const p = _icePt(iceAng(v), 68);
    o += `<text x="${p[0]}" y="${p[1]}" fill="#f4f4f4" font-size="12" font-weight="bold" text-anchor="middle" dominant-baseline="central">${t}</text>`;
  });
  o += '<text x="115" y="134" fill="#eee" font-size="15" font-weight="bold" text-anchor="middle">LWC</text>' +
    '<text x="115" y="148" fill="#ccc" font-size="11" text-anchor="middle">g/m³</text>' +
    '<g class="ice-flag"><rect x="91" y="156" width="48" height="17" rx="2" fill="#d0201a" stroke="#000"/>' +
    '<text x="115" y="169" fill="#fff" font-size="12" font-weight="bold" text-anchor="middle">FAIL</text></g>' +
    '<g class="ice-ndl" style="transform-origin:115px 106px;transform:rotate(-125deg)">' +
    '<path d="M112.6 118 L115 22 L117.4 118 Z" fill="#f8f8f8" stroke="#222" stroke-width=".8"/></g>' +
    '<circle cx="115" cy="106" r="9" fill="#2a2b2e" stroke="#000"/><circle cx="115" cy="106" r="3" fill="#777"/></svg>';
  return o;
}
let iceShown = 0;   // 바늘이 가리키는 값(천천히 따라간다)
const iceMet = { testT: -1 };   // PRESS TO TEST 를 누른 뒤 지난 초(−1 = 시험 아님)
function _iceDc() { try { return pwrDc(); } catch (e) { return true; } }
// 바깥 공기의 LWC(g/m³) — 탐지기가 잴 값
function iceLwc() {
  let t = 15, m = 0;
  try { t = typeof oatNowC === 'function' ? oatNowC() : 15; m = typeof envMoisture === 'function' ? envMoisture() : 0; } catch (e) { _swallow(e); }
  if (!(t <= 0) || t < -20 || !(m > 0)) return 0;
  return Math.max(0, m * 1.2 * (1 - Math.abs(t + 5) / 16));
}
// 탐지기 결함(FAIL 깃발 · BLADE DEICE AUTO FAIL) — 전원이 없거나 ENV '착빙 탐지기 고장'
function iceFail() { return !_iceDc() || (typeof env !== 'undefined' && !!env.iceDetFail); }
function iceTesting() { return iceMet.testT >= 0; }
// 탐지기가 내는 신호(g/m³) — 시험 중이면 시험 신호(1.0)
function iceSignal() {
  if (iceFail()) return 0;
  if (iceTesting()) return iceMet.testT < ICE_TEST_HOLD ? 1 : 0;
  return iceLwc();
}
// 착빙 감지(ICE DETECD 의 바탕) — 시험이면 누른 지 5초부터 바늘이 내릴 때까지
function iceDetected() {
  if (iceFail()) return false;
  if (iceTesting()) return iceMet.testT >= ICE_TEST_CAS && (iceMet.testT < ICE_TEST_HOLD || iceShown > 0.1);
  return iceLwc() > 0.05;
}
function iceRender(dt) {
  const host = document.getElementById('iceRate'); if (!host) return;
  const n = host.querySelector('.ice-ndl'); if (n) n.style.transform = `rotate(${iceAng(iceShown).toFixed(1)}deg)`;
  host.classList.toggle('fail', iceFail());
}

// ── BLADE DEICE — 로터 블레이드 제빙장치(FLM 2.3 · 7.10 · SDS 30-60-00 · AMM 30-60-01) ──
//   패널: POWER 토글 · MODE 노브(TEST · AUTO · MANUAL T/L/M) · GROUND 누름 · 등(POWER · TEST · GROUND · #1 FAIL · #2 FAIL · AUTO FAIL)
//   PBIT — POWER ON 뒤 4초에 TEST 등 · 15초 시험 → TEST 등 꺼지고 POWER 등(녹) · 그 뒤 75초 식힘(가열 안 함)
//   IBIT — MODE 를 TEST 에 2초 잡았다 놓으면 노브는 AUTO 로 돌아오고 TEST 등 15초(첫 4.5초는 FAIL 등 차례 점검) ·
//          OAT 4°C 넘으면 전원 ON 뒤 1번만 · 4°C 이하면 시험 사이 75초 식힘
//   AUTO — ADC 외기온도(OAT)와 탐지기 LWC 로 가열 시간(EOT · 추울수록 길게)과 쉬는 시간(OT · LWC 클수록 짧게)을 셈한다 ·
//          주로터는 1 · 3번 → 2 · 4번 쌍으로 차례로, 꼬리로터 네 날개는 함께 데운다 · 한 바퀴(두 쌍)마다 날개 얼음이 떨어진다(29-env.js envIce.acc)
//   MANUAL T · L · M — 강도마다 정한 쉬는 시간 · 탐지기 FAIL · AUTO FAIL 이거나 착빙 뒤 수평비행 토크가 16% 넘게 2분 늘면 MANUAL 로
//   GROUND — 땅(WOW) · 로터가 돌 때 이륙감지를 잠시 무효로 하고 1바퀴 지상 제빙 · OAT 4°C 이하에서만 · 잇따라 3번까지
//   외기 4°C 넘으면 데우지 않는다(GROUND · AUTO · MANUAL 모두) · 땅에서는 GROUND 를 누를 때만
const BDI_DELAY = 4, BDI_PBIT = 15, BDI_IBIT = 15, BDI_COOL = 75, BDI_HOLD = 2, BDI_OAT = 4;
const BDI_OT_MAN = { T: 150, L: 75, M: 35 };
const bdi = { st: 'OFF', t: 0, cool: 0, ibit: 0, ibitN: 0, hold: -1, gnd: 0, gndN: 0, ph: 'OFF', phT: 0, sheds: 0, tqT: 0, tqWarned: false };
function _bdiOat() { try { return typeof oatNowC === 'function' ? oatNowC() : 15; } catch (e) { return 15; } }
function _bdiWow() { try { return !!fuelWow(); } catch (e) { return false; } }
function _bdiNr() { try { return engParams().nr || 0; } catch (e) { return 0; } }
function _bdiSay(t, k) { uiToast(t, k || '', 3500); }
function bdiOn() { return ovhdGet('bdiPwr') === 'ON' && _iceDc(); }       // 스위치 ON · 전원 있음
function bdiReady() { return bdi.st === 'READY'; }                         // PBIT 를 마쳤다(POWER 등)
// 가열 시간(EOT · 한 쌍) · 쉬는 시간(OT)
function bdiEot() { return clamp(10 + Math.max(0, -_bdiOat()) * 0.6, 10, 25); }
function bdiOt() {
  const m = ovhdGet('bdiMode');
  if (BDI_OT_MAN[m]) return BDI_OT_MAN[m];
  return clamp(30 / Math.max(0.1, iceSignal()), 20, 180);
}
// 지금 데우는 곳 — { mr: 0(없음) · 13 · 24, tr }
function bdiHeat() { const mr = bdi.ph === 'MR13' ? 13 : bdi.ph === 'MR24' ? 24 : 0; return { mr, tr: mr > 0 }; }
// 데울 차례가 돌아가야 하나 — GROUND · AUTO(탐지기 정상 · 착빙) · MANUAL
function bdiWant() {
  if (!bdiReady() || bdi.ibit > 0 || bdi.cool > 0 || _bdiOat() > BDI_OAT) return false;
  if (bdi.gnd > 0) return true;
  if (_bdiWow()) return false;
  const m = ovhdGet('bdiMode');
  if (m === 'T' || m === 'L' || m === 'M') return true;
  return m === 'AUTO' && !iceFail() && iceSignal() > 0.1;
}
// 등
function bdiFail(i) {
  if (!bdiOn()) return false;
  if (bdi.ibit > 0) { const k = Math.floor((BDI_IBIT - bdi.ibit) / 1.5); return k === i; }   // IBIT 첫 4.5초 — #1 → #2 → AUTO 차례 점검
  return i === 2 && bdiReady() && ovhdGet('bdiMode') === 'AUTO' && iceFail();
}
function bdiTestLamp() { return bdiOn() && (bdi.st === 'PBIT' || bdi.ibit > 0); }
function bdiGndLamp() { return bdiOn() && bdi.gnd > 0; }
// IBIT — MODE TEST 를 2초 잡은 뒤
function _bdiIbit() {
  const oat = _bdiOat();
  if (!bdiReady()) { _bdiSay('BLADE DEICE — PBIT 가 끝난 뒤(POWER 등) IBIT 를 할 수 있습니다', 'warn'); return false; }
  if (bdi.ibit > 0) return false;
  if (oat > BDI_OAT && bdi.ibitN >= 1) { _bdiSay(`BLADE DEICE IBIT — 외기 ${oat.toFixed(0)}°C(4°C 넘음)에서는 전원 ON 뒤 1번만`, 'warn'); return false; }
  if (oat <= BDI_OAT && bdi.cool > 0) { _bdiSay(`BLADE DEICE IBIT — 식히는 중 ${Math.ceil(bdi.cool)}초(시험 사이 75초)`, 'warn'); return false; }
  bdi.ibit = BDI_IBIT; bdi.ph = 'OFF'; bdi.phT = 0; if (oat > BDI_OAT) bdi.ibitN++;
  try { if (typeof fdrNote === 'function') fdrNote('BLADE DEICE IBIT', ''); } catch (e) { _swallow(e); }
  return true;
}
// GROUND — 1바퀴 지상 제빙
function bdiGround() {
  const oat = _bdiOat();
  if (!bdiReady()) { _bdiSay('BLADE DEICE GROUND — POWER 를 켜고 PBIT 가 끝난 뒤', 'warn'); return false; }
  if (!_bdiWow() || _bdiNr() < 50) { _bdiSay('BLADE DEICE GROUND — 땅 위 · 로터가 돌 때만', 'warn'); return false; }
  if (oat > BDI_OAT) { _bdiSay(`BLADE DEICE GROUND — 외기 ${oat.toFixed(0)}°C · 4°C 이하에서만`, 'warn'); return false; }
  if (bdi.gndN >= 3) { _bdiSay('BLADE DEICE GROUND — 잇따라 3번까지(이륙하거나 전원을 껐다 켜면 다시)', 'warn'); return false; }
  if (bdi.gnd > 0 || bdi.ibit > 0) return false;
  bdi.gnd = 2 * bdiEot(); bdi.gndN++; bdi.ph = 'OFF'; bdi.phT = 0;
  return true;
}
// 한 걸음 — 시험 · 시간은 실제 초(dtR) · 가열 차례 · 얼음은 시뮬 초(dtS)
function bdiStep(dtR, dtS) {
  // 착빙강도패널 — 시험 · 바늘
  if (iceTesting()) { iceMet.testT += dtR; if (iceMet.testT >= ICE_TEST_HOLD && iceShown < 0.02) iceMet.testT = -1; }
  if (!_iceDc()) iceMet.testT = -1;
  const tgt = iceSignal();
  iceShown += (tgt - iceShown) * Math.min(1, dtR * (iceTesting() ? 1.2 : 0.8));
  if (iceShown < 0.004) iceShown = 0;
  // 전원 · PBIT
  if (!bdiOn()) { if (bdi.st !== 'OFF') Object.assign(bdi, { st: 'OFF', t: 0, ibit: 0, ibitN: 0, hold: -1, gnd: 0, gndN: 0, ph: 'OFF', phT: 0 }); return; }
  if (bdi.st === 'OFF') { bdi.st = 'DELAY'; bdi.t = BDI_DELAY; }
  bdi.cool = Math.max(0, bdi.cool - dtR);
  if (bdi.st === 'DELAY') { bdi.t -= dtR; if (bdi.t <= 0) { bdi.st = 'PBIT'; bdi.t = BDI_PBIT; } return; }
  if (bdi.st === 'PBIT') { bdi.t -= dtR; if (bdi.t <= 0) { bdi.st = 'READY'; bdi.cool = BDI_COOL; } return; }
  // MODE TEST 를 2초 잡으면 IBIT · 노브는 AUTO 로 돌아온다
  if (ovhdGet('bdiMode') === 'TEST') {
    if (bdi.hold < 0) bdi.hold = 0;
    bdi.hold += dtR;
    if (bdi.hold >= BDI_HOLD) { bdi.hold = -1; _bdiIbit(); ovhdSet('bdiMode', 'AUTO'); }
  } else bdi.hold = -1;
  if (bdi.ibit > 0) { bdi.ibit -= dtR; if (bdi.ibit <= 0) { bdi.ibit = 0; bdi.cool = BDI_COOL; } }
  if (!_bdiWow()) bdi.gndN = 0;                                         // 이륙하면 GROUND 횟수를 다시 센다
  // 가열 차례 — MR 1·3 → MR 2·4(꼬리로터는 함께) → 쉼(OT)
  if (!bdiWant()) { bdi.ph = 'OFF'; bdi.phT = 0; if (bdi.gnd > 0 && (_bdiOat() > BDI_OAT || !bdiReady())) bdi.gnd = 0; }
  else {
    const eot = bdiEot();
    if (bdi.ph === 'OFF' || bdi.ph === 'REST') { if (bdi.ph === 'OFF' || bdi.phT >= bdiOt()) { bdi.ph = 'MR13'; bdi.phT = 0; } }
    bdi.phT += dtS;
    if (bdi.ph === 'MR13' && bdi.phT >= eot) { bdi.ph = 'MR24'; bdi.phT = 0; }
    else if (bdi.ph === 'MR24' && bdi.phT >= eot) {
      bdi.ph = 'REST'; bdi.phT = 0; bdi.sheds++;
      try { if (typeof envIce !== 'undefined' && envIce.acc > 0) { envIce.acc *= 0.1; envIce.shed = Math.max(envIce.shed, 0.8); } } catch (e) { _swallow(e); }   // 두 쌍을 다 데우면 날개 얼음이 떨어진다(작은 진동)
      if (bdi.gnd > 0) { bdi.gnd = 0; bdi.ph = 'OFF'; }                 // GROUND 는 1바퀴
    }
    if (bdi.gnd > 0) bdi.gnd = Math.max(0.01, bdi.gnd - dtS);
  }
  // 착빙 뒤 토크가 16% 넘게 2분 늘면(AUTO 가 따라가지 못한다) — MANUAL 로 바꾸라고 알린다(FLM 7.10)
  let dTq = 0; try { const k = typeof iceTqK === 'function' ? iceTqK() : 1; dTq = tqShown() * (k - 1) / k; } catch (e) { _swallow(e); }
  if (ovhdGet('bdiMode') === 'AUTO' && !_bdiWow() && dTq >= 16) { bdi.tqT += dtS; if (bdi.tqT >= 120 && !bdi.tqWarned) { bdi.tqWarned = true; _bdiSay('착빙 뒤 토크가 16% 넘게 2분 — BLADE DEICE MODE 를 MANUAL(T · L · M)로', 'warn'); try { if (typeof fdrNote === 'function') fdrNote('착빙 토크 +16% 2분 — DEICE MANUAL 권고', 'warn'); } catch (e) { _swallow(e); } } }
  else { bdi.tqT = 0; if (dTq < 8) bdi.tqWarned = false; }
}
// 제빙 상태 한 줄(ENV 창 · 설명)
function bdiStatusText() {
  if (!bdiOn()) return 'BLADE DEICE OFF';
  if (bdi.st === 'DELAY' || bdi.st === 'PBIT') return `BLADE DEICE PBIT ${Math.ceil(bdi.t)}초`;
  if (bdi.ibit > 0) return `IBIT ${Math.ceil(bdi.ibit)}초`;
  const h = bdiHeat(), m = ovhdGet('bdiMode');
  const s = h.mr ? `가열 MR ${h.mr === 13 ? '1·3' : '2·4'} · TR` : bdi.ph === 'REST' ? `쉼 ${Math.max(0, Math.ceil(bdiOt() - bdi.phT))}초` : '대기';
  return `BLADE DEICE ${m === 'AUTO' ? 'AUTO' : 'MANUAL ' + m}${bdi.cool > 0 ? ` · 식힘 ${Math.ceil(bdi.cool)}초` : ''} · ${s}${bdi.gnd > 0 ? ' · GROUND' : ''}`;
}
let _bdiTk = 0;
setInterval(() => {
  const now = performance.now(), dtR = _bdiTk ? Math.min(1, (now - _bdiTk) / 1000) : 0.25; _bdiTk = now;
  const k = simRate();
  try { bdiStep(dtR, dtR * k); } catch (e) { _swallow(e); }
}, 250);
ovhdOn((id, v) => {
  if (id === 'iceTest' && v === 1 && _iceDc()) { iceMet.testT = 0; try { if (typeof fdrNote === 'function') fdrNote('ICE RATE METER PRESS TO TEST', ''); } catch (e) { _swallow(e); } }
  if (id === 'bdiGnd' && v === 1) bdiGround();
  if (id === 'paSiren' || id === 'paTrill' || id === 'paPlay') {   // 누르면 켜지고 다시 누르면 꺼진다(FLM 5.26 표 1) — 셋 가운데 하나만
    if (v === 1) PA_TONES.forEach(k => { if (k !== id) ovhdSet(k, 0); });
    paTone(id, v === 1);
  }
});

// ── CHELTON SAR DF — 조난 비콘 방향 찾기(24-sar.js 요구조자 · 121.5 / 243.0 / 406 MHz) ──
//   왼쪽 소프트키: FREQ(차례로) · SCAN · HOLD(방위 멈춤) · TEST — 오른쪽: 121.5 · 243.0 · 406.0 · CH16
//   화살표 ▲▼ 25kHz · ◀▶ 화면 밝기 · ENT 상대(REL) ↔ 자방위(MAG) · 노브 ON/OFF
const SDF_PRE = [121500, 243000, 406025, 156800];
// 화면 색 — PIP(36d KP_PIP_COL) 글자색과 같은 밝은 레몬 한 색(사용자 요청) · 흐린 것은 같은 색을 어둡게
const SDF_COL = '#fff36b', SDF_DIM = '#a89f3c', SDF_OFF = '#3d3a16';
const SDF = { on: false, f: 121500, scan: false, hold: false, mag: false, brt: 4, test: 0, brg: null, sig: 0, dist: null, scanT: 0 };
try { Object.assign(SDF, lsJson('sardf', {})); SDF.test = 0; SDF.brg = null; } catch (e) { _swallow(e); }
function _sdfSave() { consoleSave('sardf', () => ({ on: SDF.on, f: SDF.f, scan: SDF.scan, mag: SDF.mag, brt: SDF.brt })); }
function sdfPowered() { let dc = true; try { dc = pwrDc(); } catch (e) { _swallow(e); } return SDF.on && dc; }
// 비콘 신호 — 요구조자가 기다리는 중이고 비콘 주파수(121.5 · 243 · 406)일 때 · 가시거리(1.23√고도 nm, 최소 3nm) 안
function sdfSignal() {
  try {
    if (typeof sar === 'undefined' || !sar.on || sar.lat === null || sar.state !== 'wait') return null;
    if (![121500, 243000, 406025].includes(SDF.f)) return null;
    const d = distance(S.lat, S.lon, sar.lat, sar.lon), rng = Math.max(3, 1.23 * Math.sqrt(Math.max(0, S.alt || 0)));
    if (!(d <= rng)) return null;
    return { brg: bearing(S.lat, S.lon, sar.lat, sar.lon), d, sig: Math.max(0.08, 1 - d / rng) };
  } catch (e) { return null; }
}
function sdfKey(k) {
  if (k === 'pwr') { SDF.on = !SDF.on; if (SDF.on) SDF.test = performance.now(); _sdfSave(); sdfRender(); return; }
  if (!sdfPowered()) return;
  const fi = SDF_PRE.indexOf(SDF.f);
  if (k === 'freq') SDF.f = SDF_PRE[(fi + 1) % SDF_PRE.length];
  else if (k === 'scan') SDF.scan = !SDF.scan;
  else if (k === 'hold') SDF.hold = !SDF.hold;
  else if (k === 'test') SDF.test = performance.now();
  else if (k.startsWith('p')) { SDF.f = SDF_PRE[+k.slice(1)]; SDF.scan = false; }
  else if (k === 'up' || k === 'dn') SDF.f = clamp(SDF.f + (k === 'up' ? 25 : -25), 118000, 406100);
  else if (k === 'lt' || k === 'rt') SDF.brt = clamp(SDF.brt + (k === 'rt' ? 1 : -1), 1, 5);
  else if (k === 'ent') SDF.mag = !SDF.mag;
  _sdfSave(); sdfRender();
}
function sdfBuild() {
  const host = document.getElementById('sardf'); if (!host || host.dataset.built) return;
  host.dataset.built = '1';
  const sk = (k, x, y) => `<div class="sdf-sk" data-df="${k}" style="left:${x}px;top:${y}px"></div>`;
  const L = ['freq', 'scan', 'hold', 'test'], R = ['p0', 'p1', 'p2', 'p3'];
  host.innerHTML = '<div class="sdf-brand ov-deco">CHELTON</div><div class="sdf-name ov-deco">SAR DF</div>' +
    L.map((k, i) => sk(k, 16, 36 + i * 34)).join('') + R.map((k, i) => sk(k, 306, 36 + i * 34)).join('') +
    '<div class="sdf-scr ov-deco"><svg viewBox="0 0 220 146" width="220" height="146"></svg></div>' +
    '<div class="sdf-pad ov-deco">' +
    '<div class="sdf-ar up" data-df="up">▲</div><div class="sdf-ar dn" data-df="dn">▼</div>' +
    '<div class="sdf-ar lt" data-df="lt">◀</div><div class="sdf-ar rt" data-df="rt">▶</div><div class="sdf-ar ent" data-df="ent">ENT</div></div>' +
    '<div class="sdf-knob" data-df="pwr"><i></i></div><div class="sdf-kl off ov-deco">OFF</div><div class="sdf-kl on ov-deco">ON</div>';
  host.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-df]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    b.classList.add('pressed'); setTimeout(() => b.classList.remove('pressed'), 160);
    sdfKey(b.dataset.df);
  });
  sdfRender();
}
function sdfRender() {
  const host = document.getElementById('sardf'); if (!host || !host.dataset.built) return;
  const on = sdfPowered(), svg = host.querySelector('.sdf-scr svg');
  host.classList.toggle('on', SDF.on); host.classList.toggle('dark', !on);
  host.style.setProperty('--sdf-b', (0.45 + SDF.brt * 0.11).toFixed(2));
  if (!svg) return;
  if (!on) { svg.innerHTML = ''; return; }
  const now = performance.now(), testing = SDF.test && now - SDF.test < 2500;
  const fmt = f => (f / 1000).toFixed(3);
  const lbl = (t, x, y, a = 'start', c = SDF_COL, fs = 10) => `<text x="${x}" y="${y}" fill="${c}" font-size="${fs}" text-anchor="${a}" font-family="monospace">${t}</text>`;
  let o = lbl('FREQ', 4, 18) + lbl(SDF.scan ? 'SCAN*' : 'SCAN', 4, 52) + lbl(SDF.hold ? 'HOLD*' : 'HOLD', 4, 86) + lbl('TEST', 4, 120) +
    ['121.5', '243.0', '406.0', 'CH16'].map((t, i) => lbl(SDF.f === SDF_PRE[i] ? t + '*' : t, 216, 18 + i * 34, 'end')).join('');
  if (testing) {
    o += lbl('SELF TEST', 110, 70, 'middle', SDF_COL, 14) + lbl(now - SDF.test < 1800 ? 'IN PROGRESS' : 'PASS', 110, 92, 'middle', SDF_COL, 12);
    svg.innerHTML = o; return;
  }
  const sg = sdfSignal();
  if (!SDF.hold) {
    SDF.sig = sg ? sg.sig : 0; SDF.dist = sg ? sg.d : null;
    SDF.brg = sg ? sg.brg : null;
  }
  const hdg = (typeof S !== 'undefined' && Number.isFinite(S.hdg)) ? S.hdg : 0;
  // 방위 원 — 위가 기수(REL) 또는 북(MAG)
  const cx = 110, cy = 76, r = 44;
  o += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${SDF_DIM}" stroke-width="1.5"/>`;
  for (let a = 0; a < 360; a += 30) {
    const ra = (a - (SDF.mag ? 0 : 0)) * D2R, x1 = cx + Math.sin(ra) * r, y1 = cy - Math.cos(ra) * r, x2 = cx + Math.sin(ra) * (r - 6), y2 = cy - Math.cos(ra) * (r - 6);
    o += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${SDF_COL}" stroke-width="1.3"/>`;
  }
  o += lbl(SDF.mag ? 'N' : '▲', cx, cy - r + 15, 'middle', SDF_COL, 9);
  if (SDF.brg != null) {
    const rel = SDF.mag ? SDF.brg : SDF.brg - hdg, ra = rel * D2R;
    const tip = [cx + Math.sin(ra) * (r - 8), cy - Math.cos(ra) * (r - 8)], tail = [cx - Math.sin(ra) * (r - 14), cy + Math.cos(ra) * (r - 14)];
    const w = [Math.cos(ra) * 5, Math.sin(ra) * 5];
    o += `<line class="sdf-ptr" x1="${tail[0].toFixed(1)}" y1="${tail[1].toFixed(1)}" x2="${tip[0].toFixed(1)}" y2="${tip[1].toFixed(1)}" stroke="${SDF_COL}" stroke-width="3"/>` +
      `<path d="M${tip[0].toFixed(1)} ${tip[1].toFixed(1)} L${(tip[0] - Math.sin(ra) * 11 + w[0]).toFixed(1)} ${(tip[1] + Math.cos(ra) * 11 + w[1]).toFixed(1)} L${(tip[0] - Math.sin(ra) * 11 - w[0]).toFixed(1)} ${(tip[1] + Math.cos(ra) * 11 - w[1]).toFixed(1)} Z" fill="${SDF_COL}"/>`;
    const b = normA(Math.round(SDF.mag ? SDF.brg : rel));
    o += lbl(`${SDF.mag ? 'BRG' : 'REL'} ${String(b).padStart(3, '0')}°`, cx, 138, 'middle', SDF_COL, 12);
  } else o += lbl(SDF.scan ? 'SCANNING' : 'NO SIGNAL', cx, 138, 'middle', SDF_DIM, 11);
  // 신호 세기 막대
  const bars = Math.round((SDF.sig || 0) * 5);
  for (let i = 0; i < 5; i++) o += `<rect x="${170 + i * 7}" y="${132 - i * 3}" width="5" height="${6 + i * 3}" fill="${i < bars ? SDF_COL : SDF_OFF}"/>`;
  o += lbl(fmt(SDF.f), cx, 12, 'middle', SDF_COL, 12);
  svg.innerHTML = o;
}
// SCAN — 신호가 없으면 비콘 주파수를 2초마다 차례로 · 신호를 잡으면 멈춘다
function sdfTick(now) {
  if (!sdfPowered() || !SDF.scan || SDF.hold) return;
  if (sdfSignal()) return;
  if (now - SDF.scanT > 2000) { SDF.scanT = now; SDF.f = SDF_PRE[(Math.max(0, SDF_PRE.indexOf(SDF.f)) + 1) % 3]; }
}

// ── PA(Technisonic A790) — SIREN · TRILL · PLAY 를 누르는 동안 소리(VOL 이 OFF 면 조용) ──
//   SIREN · TRILL 은 사용자가 준 녹음을 끊김 없이 되풀이되게 다듬은 소리(sounds/pa-siren · pa-trill.mp3 — 원본 22.05kHz 모노 WAV ·
//   tools/sounds/pa-loop.py)를 처음 누를 때 받아 되풀이한다. 받지 못하면(오프라인 첫 실행 등) 예전 합성음으로 낸다.
const PA_FILES = { paSiren: 'sounds/pa-siren.mp3', paTrill: 'sounds/pa-trill.mp3' };
const PA_TONES = ['paSiren', 'paTrill', 'paPlay'];
let _paCtx = null, _paSnd = null;
const _paBuf = {};
function _paBufGet(ctx, id) {
  if (!_paBuf[id]) {
    _paBuf[id] = sndLoadBuf(ctx, PA_FILES[id]);
    _paBuf[id].catch(() => { _paBuf[id] = null; });           // 못 받았으면 다음에 다시 받아 본다
  }
  return _paBuf[id];
}
function _paSynth(s, id) {                                    // 합성음(파일이 없을 때)
  const ctx = s.ctx, o = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain();
  // SIREN — 600 ↔ 1400Hz 를 2초에 한 번(WAIL) · TRILL — 900Hz 둘레를 1초에 9번 떤다(YELP)
  o.type = 'sawtooth'; o.frequency.value = id === 'paSiren' ? 1000 : 950;
  l.type = id === 'paSiren' ? 'triangle' : 'square'; l.frequency.value = id === 'paSiren' ? 0.5 : 9; lg.gain.value = id === 'paSiren' ? 400 : 200;
  l.connect(lg); lg.connect(o.frequency); o.connect(s.g); o.start(); l.start();
  s.o = o; s.l = l;
}
function paTone(id, on) {
  try {
    if (_paSnd) {
      const s = _paSnd; _paSnd = null;
      try { const t = s.ctx.currentTime; s.g.gain.setTargetAtTime(0, t, 0.03); [s.src, s.o, s.l].forEach(n => { if (n) n.stop(t + 0.2); }); } catch (e) { _swallow(e); }
    }
    if (!on && id === 'paPlay') try { speechSynthesis.cancel(); } catch (e) { _swallow(e); }
    if (!on || !(ovhdGet('paVol') > 0) || appHookPipe('paBlock', false, id)) return;   // 걸이 'paBlock' — 흰수리 PA 전원(DC NON-ESS · PA AMP · PA CONT — 36m-kuhsys6.js)
    if (id === 'paPlay') {                               // 녹음해 둔 경고 방송(정선 명령)
      appSpeak('여기는 해양경찰 헬기입니다. 즉시 정선하십시오.', { lang: 'ko-KR', volume: Math.min(1, ovhdGet('paVol') / 10), cancel: true }); return;
    }
    _paCtx = _paCtx || appAudioCtx(); if (!_paCtx) return;
    const ctx = appAudioResume(_paCtx), g = ctx.createGain();
    const vk = (typeof sndVolGain === 'function' ? sndVolGain() : 1) * ovhdGet('paVol') / 10;
    g.gain.value = 0; g.connect(ctx.destination);
    const s = _paSnd = { ctx, g, id };
    const up = k => g.gain.setTargetAtTime(k * vk, ctx.currentTime, 0.02);
    _paBufGet(ctx, id).then(b => {
      if (_paSnd !== s) return;                          // 받는 사이에 손을 뗐다
      const { src, at } = sndLoopSrc(ctx, b, PA_FILES[id]);
      src.connect(g); src.start(0, at); s.src = src; up(0.4);
    }).catch(e => { _swallow(e); if (_paSnd === s) { _paSynth(s, id); up(0.12); } });
  } catch (e) { _swallow(e); }
}

// 하부 콘솔이 보일 때만 — 얼음 측정기 바늘 · 날개 방빙 등(시험 차례) · SAR DF 화면(4 번/초)
let _lconT = 0;
frameOn('lconDraw', () => {
  const w = document.getElementById('lcon-wrap');
  if (!w || !w.getClientRects().length || w.classList.contains('page-hidden') || !document.getElementById('iceRate')) return;
  const now = performance.now(), dt = _lconT ? Math.min(1, (now - _lconT) / 1000) : 0.25; _lconT = now;
  try { iceRender(dt); } catch (e) { _swallow(e); }
  try { _ovhdLampsPaint(); } catch (e) { _swallow(e); }
  try { sdfBuild(); sdfTick(now); sdfRender(); } catch (e) { _swallow(e); }
}, 4); // 그림만(단순화 23 — 한 그림 박자 · 창이 숨으면 쉰다)

const LCON_TOP_PLATES = [
  // ICE RATE METER — LWC(액체 수분량 g/m³) 바늘 0 ~ 2.0 · T/L/M/H 띠 · FAIL 깃발 · PRESS TO TEST(한 번 누르면 시험 신호)
  { x: 10, y: 10, w: 230, h: 250, items: [
    { t: 'html', hid: 'iceRate', cls: 'ov-deco', x: 0, y: 0, w: 230, h: 212, inner: iceSvg() },
    { t: 'key', id: 'iceTest', x: 115, y: 228, w: 74, h: 30, label: 'PRESS\nTO TEST' },
  ]},
  // BLADE DE-ICE — POWER · FAIL #1 #2 AUTO · TEST · GROUND 등 · ON/OFF · GROUND · MODE(TEST — 2초 잡으면 IBIT · AUTO · MANUAL T L M)
  { x: 250, y: 10, w: 370, h: 250, items: [
    { t: 'lbl', x: 185, y: 22, text: 'BLADE DE-ICE' },
    { t: 'lamp', x: 52, y: 74, w: 66, h: 28, label: 'POWER', lit: () => bdiOn() && bdiReady() },
    { t: 'br', x: 104, y: 50, w: 172, text: 'FAIL' },
    { t: 'lamp', x: 132, y: 74, w: 50, h: 28, label: '#1', amb: true, lit: () => bdiFail(0) },
    { t: 'lamp', x: 190, y: 74, w: 50, h: 28, label: '#2', amb: true, lit: () => bdiFail(1) },
    { t: 'lamp', x: 248, y: 74, w: 50, h: 28, label: 'AUTO', amb: true, lit: () => bdiFail(2) },
    { t: 'lamp', x: 322, y: 74, w: 54, h: 28, label: 'TEST', lit: () => bdiTestLamp() },
    { t: 'lamp', x: 148, y: 128, w: 70, h: 22, label: 'GROUND', lit: () => bdiGndLamp() },
    { t: 'tg', id: 'bdiPwr', x: 58, y: 178, pos: ['ON', 'OFF'], def: 'OFF' },
    { t: 'key', id: 'bdiGnd', x: 148, y: 178, w: 62, h: 46, label: 'GROUND' },
    { t: 'rot', id: 'bdiMode', x: 272, y: 178, title: '', pos: ['TEST', 'AUTO', 'T', 'L', 'M'], ang: [-115, -58, 12, 58, 104], def: 'AUTO' },
    { t: 'lbl', x: 318, y: 112, text: 'MANUAL', small: true },
    { t: 'lbl', x: 272, y: 234, text: 'MODE', small: true },
  ]},
  // CHELTON SAR DF — 표시창 · 왼쪽 4 · 오른쪽 4 소프트키 · 화살표 패드(가운데 ENT) · ON/OFF 노브. 안은 아래 sdfBuild 가 꾸민다
  { x: 630, y: 10, w: 360, h: 250, items: [
    { t: 'html', hid: 'sardf', x: 0, y: 0, w: 360, h: 250 },
  ]},
];
const LCON_BASE = [
  // ── 왼쪽 열 ──
  // ⑰ AHRS 패널
  { x: 10, y: 10, w: 490, h: 260, items: [
    { t: 'lbl', x: 245, y: 24, text: 'AHRS' }, { t: 'lbl', x: 245, y: 46, text: '1   |   2' },
    { t: 'lpb', id: 'ahrs1Cut', x: 60, y: 62, title: 'ON/OFF', legend: 'CUT' },
    { t: 'lpb', id: 'ahrs1Comp', x: 135, y: 62, title: 'COMP', legend: 'COMP' },
    { t: 'lpb', id: 'ahrs2Cut', x: 355, y: 62, title: 'ON/OFF', legend: 'CUT' },
    { t: 'lpb', id: 'ahrs2Comp', x: 430, y: 62, title: 'COMP', legend: 'COMP' },
    { t: 'lpb', id: 'ahrs1Dg', x: 60, y: 128, title: 'TG/MG', legend: 'DG' },
    { t: 'dim', id: 'ahrs1Hiq', x: 135, y: 128, small: true, def: 5 }, { t: 'lbl', x: 135, y: 166, text: 'HIQ', small: true },
    { t: 'lpb', id: 'ahrsTrue', x: 245, y: 128, title: 'TRIM/TRUE', legend: 'TRUE' },
    { t: 'dim', id: 'ahrs2Hiq', x: 355, y: 128, small: true, def: 5 }, { t: 'lbl', x: 355, y: 166, text: 'HIQ', small: true },
    { t: 'lpb', id: 'ahrs2Dg', x: 430, y: 128, title: 'TG/MG', legend: 'DG' },
    // FCP — 1 · N(정 · 부조종사 FCP 둘 다) · 2(그 쪽 FCP 만)
    { t: 'rot', id: 'fcpSel', x: 70, y: 224, small: true, title: 'FCP', pos: ['1', 'N', '2'], ang: [-55, 0, 55], def: 'N' },
    { t: 'rot', id: 'ahrsSel', x: 190, y: 224, small: true, title: 'AHRS', pos: ['1', 'N', '2', 'BACKUP'], ang: [-60, 0, 60, 135], def: 'N' },
    { t: 'rot', id: 'adcSel', x: 310, y: 224, small: true, title: 'ADC', pos: ['1', 'N', '2', 'BACKUP'], ang: [-60, 0, 60, 135], def: 'N' },
    { t: 'dim', id: 'ahrsDim', x: 420, y: 224, small: true, title: 'DIM', lo: 'OFF', hi: 'BRT', def: 7 },
  ]},
  // ⑯ 자동비행 조종 보조장치(AFCAU)
  { x: 10, y: 280, w: 490, h: 190, items: [
    { t: 'br', x: 18, y: 20, w: 274, text: 'AUTO TRIM' }, { t: 'br', x: 304, y: 20, w: 170, text: 'TRIM FEEL' },
    { t: 'lpb', id: 'atYaw', x: 60, y: 80, w: 64, h: 40, title: 'YAW', legend: 'OFF' },
    { t: 'lpb', id: 'atRoll', x: 150, y: 80, w: 64, h: 40, title: 'ROLL', legend: 'OFF' },
    { t: 'lpb', id: 'atPitch', x: 240, y: 80, w: 64, h: 40, title: 'PITCH', legend: 'OFF' },
    { t: 'lpb', id: 'tfCol', x: 345, y: 80, w: 64, h: 40, title: 'COL', legend: 'REL' },
    { t: 'lpb', id: 'tfCyc', x: 432, y: 80, w: 64, h: 40, title: 'CYC', legend: 'REL' },
    { t: 'lpb', id: 'ap1', x: 60, y: 156, w: 64, h: 40, title: 'AP1', legend: 'OFF' },
    { t: 'lpb', id: 'ap2', x: 150, y: 156, w: 64, h: 40, title: 'AP2', legend: 'OFF' },
    { t: 'lpb', id: 'rotAp1', x: 240, y: 156, w: 64, h: 40, title: 'RST AP1', legend: 'RST' },
    { t: 'lpb', id: 'rotAp2', x: 345, y: 156, w: 64, h: 40, title: 'RST AP2', legend: 'RST' },
    { t: 'lpb', id: 'bFltTst', x: 432, y: 156, w: 64, h: 40, title: 'P FLT TST', legend: 'TEST' },
  ]},
  // ⑮ 비디오 컨버터 제어패널
  { x: 10, y: 480, w: 490, h: 140, items: [
    // 탐색레이더 VCCP(Seaspray 5000E) — 전탐석과 같은 면판 · 같은 레이더(37-mission.js vccpBuild · 권한 RDR > CMD)
    { t: 'html', hid: 'vccpL', x: 0, y: 0, w: 490, h: 140 },
  ]},
  // ⑭ 비상부주(EMERG FLOATS) 제어패널
  { x: 10, y: 630, w: 490, h: 200, items: [
    { t: 'tg', id: 'fltArmSw', x: 62, y: 92, title: 'EMERG\nFLOATS', pos: ['ARMED', 'OFF'], def: 'OFF' },
    { t: 'br', x: 130, y: 26, w: 110, text: 'LH' }, { t: 'br', x: 262, y: 26, w: 110, text: 'RH' }, { t: 'lbl', x: 251, y: 28, text: 'BTL', small: true },
    { t: 'lamp', x: 160, y: 62, label: '1', lit: () => _lit('fltTest')() }, { t: 'lamp', x: 212, y: 62, label: '2', lit: () => _lit('fltTest')() },
    { t: 'lamp', x: 292, y: 62, label: '1', lit: () => _lit('fltTest')() }, { t: 'lamp', x: 344, y: 62, label: '2', lit: () => _lit('fltTest')() },
    { t: 'lamp', x: 160, y: 106, label: '1', lit: () => _lit('fltTest')() }, { t: 'lamp', x: 212, y: 106, label: '2', lit: () => _lit('fltTest')() },
    { t: 'lamp', x: 292, y: 106, label: '1', lit: () => _lit('fltTest')() }, { t: 'lamp', x: 344, y: 106, label: '2', lit: () => _lit('fltTest')() },
    { t: 'lbl', x: 252, y: 62, text: 'FWD', small: true }, { t: 'lbl', x: 252, y: 106, text: 'AFT', small: true },
    { t: 'lpb', id: 'floatArm', x: 186, y: 162, w: 60, h: 40, legend: 'FLOAT\nARM' },
    { t: 'key', id: 'fltTest', x: 300, y: 162, w: 60, h: 40, label: 'TEST' },
    { t: 'guard', id: 'floatDeploy', x: 432, y: 120, title: 'FLOAT', pos: ['NORM', 'DEPLOY'], def: 'NORM' },
  ]},
  // ⑬ 호이스트 제어패널
  { x: 10, y: 840, w: 490, h: 190, items: [
    { t: 'guard', id: 'cableCut', x: 110, y: 120, title: 'CABLE CUT', hazard: true, pos: ['NORM', 'CUT'], def: 'NORM' },
    { t: 'tg', id: 'hoistOvr', x: 265, y: 120, title: 'PILOT\nOVERRIDE', pos: ['UP', 'OFF', 'DOWN'], def: 'OFF' },
    { t: 'tg', id: 'hoistEnable', x: 395, y: 120, title: 'HOIST\nENABLE', pos: ['ON', 'OFF'], def: 'OFF' },
  ]},
  // ⑫ CPI CONTROLLER 패널
  { x: 10, y: 1040, w: 490, h: 110, items: [
    { t: 'guard', id: 'cpiTransmit', x: 58, y: 66, title: 'TRANSMIT', hazard: true, pos: ['NORM', 'XMIT'], def: 'NORM' },
    { t: 'key', id: 'cpiTxTest', x: 160, y: 58, w: 58, label: 'TX/TEST' },
    { t: 'lpb', id: 'cpiReset', x: 245, y: 58, w: 62, h: 38, legend: 'TEST/\nRESET' },
    { t: 'key', id: 'cpiBeacon', x: 330, y: 58, w: 58, label: 'BEACON\nARM' },
    { t: 'guard', id: 'cpiArmed', x: 432, y: 66, title: 'ARMED', hazard: true, pos: ['NORM', 'ARM'], def: 'NORM' },
    { t: 'lbl', x: 245, y: 96, text: 'CPI CONTROLLER', small: true },
  ]},
  { x: 10, y: 1160, w: 490, h: 70, items: [] },
  // ⑪ 대지방송장비(PA) — Technisonic TiL A790(사진): MIC RADIO/PA/REC · SIREN · TRILL · PLAY · AUX IN · PA · REC · VOL(OFF)
  { x: 10, y: 1240, w: 490, h: 150, cls: 'a790', items: [
    { t: 'html', cls: 'ov-deco a790-face', x: 0, y: 0, w: 490, h: 150, inner:
      '<i class="a790-brand">Technisonic</i><b class="a790-model">TiL&nbsp;A790</b><span class="a790-rule"></span>' +
      '<span class="a790-jack" style="left:292px;top:84px"><i></i></span><span class="a790-cap" style="left:292px;top:112px">AUX IN</span>' +
      '<span class="a790-cap" style="left:58px;top:126px">MIC</span><span class="a790-cap" style="left:184px;top:126px">TONES</span>' +
      '<span class="a790-cap" style="left:372px;top:126px">MODE</span><span class="a790-cap" style="left:452px;top:126px">VOL</span>' },
    { t: 'rot', id: 'paMic', x: 58, y: 84, small: true, pos: ['RADIO', 'PA', 'REC'], ang: [-62, 0, 62], def: 'RADIO' },
    { t: 'key', latch: true, id: 'paSiren', x: 130, y: 84, w: 48, h: 36, label: 'SIREN' },
    { t: 'key', latch: true, id: 'paTrill', x: 184, y: 84, w: 48, h: 36, label: 'TRILL' },
    { t: 'key', latch: true, id: 'paPlay', x: 238, y: 84, w: 48, h: 36, label: 'PLAY' },
    { t: 'lpb', id: 'paPa', x: 346, y: 84, w: 46, h: 36, legend: 'PA', grn: true },
    { t: 'lpb', id: 'paRec', x: 398, y: 84, w: 46, h: 36, legend: 'REC', grn: true },
    { t: 'dim', id: 'paVol', x: 452, y: 84, small: true, lo: 'OFF', hi: 'MAX', def: 0 },
  ]},
  // ── 오른쪽 열 ──
  // ⑥ FUEL 패널
  { x: 510, y: 10, w: 480, h: 280, items: [
    { t: 'lbl', x: 24, y: 70, text: 'F', small: true }, { t: 'lbl', x: 24, y: 86, text: 'U', small: true }, { t: 'lbl', x: 24, y: 102, text: 'E', small: true }, { t: 'lbl', x: 24, y: 118, text: 'L', small: true },
    { t: 'rot', id: 'xFeed', x: 240, y: 62, small: true, title: 'X-FEED', pos: ['ENG1', 'OFF', 'ENG2'], ang: [-70, 0, 70], def: 'OFF' },
    { t: 'tg', id: 'bp1', x: 85, y: 128, title: 'FT1', pos: ['BP1', 'OFF'], def: 'BP1' },
    { t: 'rot', id: 'xferSel', x: 240, y: 150, small: true, title: 'XFER', pos: ['OFF', 'LH', 'AUTO', 'RH'], ang: [-115, -65, 0, 70], def: 'AUTO' },
    { t: 'tg', id: 'bp2', x: 395, y: 128, title: 'FT2', pos: ['BP2', 'OFF'], def: 'BP2' },
    { t: 'tg', id: 'aux1Xfer', x: 85, y: 238, title: 'AUX1 XFER', pos: ['ON', 'AUTO', 'OFF'], side: true, def: 'AUTO' },
    { t: 'tg', id: 'f5Xfer', x: 240, y: 238, title: 'F5 XFER', pos: ['ON', 'AUTO', 'OFF'], side: true, def: 'AUTO' },
    { t: 'tg', id: 'aux2Xfer', x: 395, y: 238, title: 'AUX2 XFER', pos: ['ON', 'AUTO', 'OFF'], side: true, def: 'AUTO' },
  ]},
  // ⑦ 무전기 제어기 — Wulfsberg C-5000 CMC(무전기 두 대 · 2×20 LCD · 소프트키 · VOL/SEL 노브 · 12키). 안은 21-c5000.js 가 꾸민다
  { x: 510, y: 300, w: 480, h: 250, items: [
    { t: 'html', hid: 'c5k', x: 0, y: 0, w: 480, h: 250 },
  ]},
  // ⑧ VHF-FM 무전기 — NAT NPX138 FM TRANSCEIVER(2줄 LCD · DISP/CHAN/BRIGHT/EDIT/SQ · MN/GD 노브 · SCAN/GD 스위치). 안은 22-npx138.js 가 꾸민다
  { x: 510, y: 560, w: 480, h: 120, items: [
    { t: 'html', hid: 'npx', x: 0, y: 0, w: 480, h: 120 },
  ]},
  // ⑨ AVCS 패널
  { x: 510, y: 690, w: 480, h: 120, items: [
    { t: 'lbl', x: 40, y: 62, text: 'AVCS' },
    { t: 'lpb', id: 'avcsStatus', x: 170, y: 72, w: 60, h: 46, title: 'STATUS', legend: '' },
    { t: 'lpb', id: 'avcsPower', x: 330, y: 72, w: 60, h: 46, title: 'POWER', legend: 'ON', grn: true, def: 'IN' },   // AVCS — 처음부터 켜짐 · 진동 저감(15-heli3d.js ckVib)
  ]},
  // ⑩ MPP 패널
  { x: 510, y: 820, w: 480, h: 290, items: [
    { t: 'lbl', x: 30, y: 140, text: 'MPP' },
    ...['RADAR', 'EGPWS', 'DMM', 'SPARE', 'SPARE'].map((n, i) =>
      ({ t: 'lpb', id: `mpp${i}`, x: 100 + i * 78, y: 70, w: 64, h: 46, title: n, legend: n === 'SPARE' ? '' : 'ON', grn: true })),   // ON 은 녹색(무전기 글씨와 같은 빛)
    { t: 'lpb', id: 'mpp5', x: 100, y: 150, w: 64, h: 46, title: 'SPARE', legend: '' },
    { t: 'lpb', id: 'mpp6', x: 178, y: 150, w: 64, h: 46, title: 'SPARE', legend: '' },
    { t: 'mom', id: 'xpdrIdent', x: 92, y: 248, title: 'ATC XPDR\nIDENT', pos: ['NORM', 'IDENT'], def: 'NORM', topLbl: '' },
    { t: 'lpb', id: 'com2', x: 205, y: 248, w: 64, h: 46, title: 'COM2', legend: '' },   // 누르면 CDU COM2 주 · 예비가 121.500(GUARD)
    { t: 'br', x: 278, y: 196, w: 180, text: 'RADAR' },
    { t: 'lpb', id: 'radarScnr', x: 322, y: 248, w: 64, h: 46, title: 'SCNR', legend: '' },
    { t: 'lpb', id: 'radarTx', x: 412, y: 248, w: 64, h: 46, title: 'TX', legend: '' },
  ]},
  // NOSE WHEEL LOCK · PARKING BRAKE
  { x: 510, y: 1120, w: 480, h: 270, items: [
    { t: 'lbl', x: 120, y: 30, text: 'NOSE WHEEL LOCK' },
    { t: 'lv', id: 'noseLock', x: 120, y: 92, ys: [0, 120], pos: ['UNLOCK', 'LOCK'], def: 'LOCK' },
    { t: 'lbl', x: 200, y: 92, text: 'UNLOCK', small: true }, { t: 'lbl', x: 200, y: 212, text: 'LOCK', small: true },
    { t: 'lbl', x: 360, y: 30, text: 'PARKING BRAKE' },
    // RELEASE · EMER(비상 — 스페이스 휠 브레이크와 SET 사이의 세기) · SET(파킹)
    { t: 'lv', id: 'parkBrake', x: 360, y: 92, ys: [0, 60, 120], pos: ['RELEASE', 'EMER', 'SET'], def: 'RELEASE' },
    { t: 'lbl', x: 280, y: 92, text: 'RELEASE', small: true }, { t: 'lbl', x: 280, y: 152, text: 'EMER', small: true },
    { t: 'lbl', x: 280, y: 212, text: 'SET', small: true },
  ]},
];

const LCON_PLATES = [...LCON_TOP_PLATES, ...LCON_BASE.map(p => Object.assign({}, p, { y: p.y + LCON_TOP }))];

// Bell 206B-3(00-aircraft.js) — 하부 콘솔 자리는 항공전자 스택 한 판(오디오 패널 · GNS 430 · COMM · NAV · ADF · 트랜스폰더 — 26-b206radio.js)
const LCON_B206 = [{ x: 10, y: 10, w: 980, h: 1400, items: [{ t: 'html', hid: 'b206rad', x: 0, y: 0, w: 980, h: 1400 }] }];
if (acIs('b206')) consoleRegister('lcon', { wrap: 'lcon-wrap', plates: LCON_B206, W: 1000, H: 1420, zoom: true, zoomUnits: '.b2r-unit' });   // 기기 한 대씩 확대
// AS565MB 팬더 — 하부 콘솔은 무전 · 항법 스택 두 줄(GPS 2101 · AP 155 · VHF 22 · ARC 210 · HF 9100 · KANNAD / TDR · FDC 155 — 48-panther.js)
else if (acIs('as565')) consoleRegister('lcon', { wrap: 'lcon-wrap', plates: [{ x: 10, y: 10, w: 980, h: 1600, items: [{ t: 'html', hid: 'panrad', x: 0, y: 0, w: 980, h: 1600 }] }], W: 1000, H: 1620 });   // 48d LC_H 와 같은 높이
// Ka-32C — 센터 콘솔(사진대로 SVG 한 장 — 62b-ka32con.js): 엔진 레버 · CDU · 트랙볼 · 조명판 · COM/XPDR · 연료 · 시동판 · HDG SYS(MG/DG)
else if (acIs('ka32')) consoleRegister('lcon', { wrap: 'lcon-wrap', plates: [{ x: 10, y: 10, w: 980, h: 1380, items: [{ t: 'html', hid: 'kacon', x: 0, y: 0, w: 980, h: 1380 }] }], W: 1000, H: 1400 });
// S-92A — 센터 페디스털 · 사이드 콘솔(eIPP 그림대로 SVG 한 장 — 63b-s92con.js 'S92PD') · 흰수리 하부 스위치 값(AP1/2 · 뜸주머니 · 주기 브레이크 …)은 그대로 둔다
else if (acIs('s92')) { _ovhdAddPlates(LCON_PLATES); consoleRegister('lcon', { wrap: 'lcon-wrap', plates: [{ x: 10, y: 10, w: 1700, h: 1276, items: [{ t: 'html', hid: 'S92PD', x: 0, y: 0, w: 1700, h: 1276 }] }], W: 1720, H: 1296, fill: true }); }
else consoleRegister('lcon', { wrap: 'lcon-wrap', plates: LCON_PLATES, W: LCON_W, H: LCON_H, zoom: true });
// MPP COM2 — 누르면(IN) CDU 의 COM2 주 · 예비 채널을 둘 다 121.500 으로 맞춰 GUARD 교신을 바로 할 수 있게 한다(09-cdu.js cduCom2Guard)
window.addEventListener('ovhd', e => {
  try { if (e.detail && e.detail.id === 'com2' && e.detail.value === 'IN' && typeof cduCom2Guard === 'function') cduCom2Guard(); } catch (er) { _swallow(er); }
});
// AVCS(능동 진동 저감) — POWER 는 처음부터 켜짐(녹색 ON). 켜져 있고 DC 전원이 있어도 바퀴가 땅에 닿아 있으면(WOW) 쉬고,
// 공중으로 인지하면 작동해 기체 진동을 감지하고 맞진동으로 거의 없앤다(15-heli3d.js ckVib)
function avcsOn() {
  try { return ovhdGet('avcsPower') === 'IN' && pwrDc(); } catch (e) { return false; }
}
function avcsActive() {
  let wow = false;
  try { wow = fuelWow(); } catch (e) { _swallow(e); }
  return avcsOn() && !wow;
}
// (AVCS 를 처음부터 켜 둔 판보다 먼저 저장된 꺼짐 값은 한 번 켠 쪽으로 맞춘다)
try { if (!lsGet('avcsDefOn', null)) { lsSet('avcsDefOn', '1'); if (ovhdGet('avcsPower') !== 'IN') ovhdSet('avcsPower', 'IN'); } } catch (e) { _swallow(e); }
function lconShow() { consoleBuild('lcon'); consoleFit('lcon'); if (typeof c5Build === 'function') c5Build(); if (typeof npxBuild === 'function') npxBuild(); if (typeof b206rBuild === 'function') b206rBuild(); if (typeof kaConBuild === 'function') kaConBuild(); if (typeof vccpBuild === 'function') vccpBuild(); try { sdfBuild(); iceRender(1); } catch (e) { _swallow(e); } }   // C-5000(21-c5000.js) · NPX138(22-npx138.js)
try {
  const w = document.getElementById('lcon-wrap');
  if (w && !w.classList.contains('page-hidden')) lconShow();
} catch (e) { _swallow(e); }

// ── 시뮬레이터 연동 ──
// PARKING BRAKE 레버 → SIM 브레이크(14-simmode.js) — SET 은 파킹(simParkBrake · 스페이스 두 번으로도), EMER 는 비상(simEmerBrake)
function lconSyncPark() {
  try {
    const v = ovhdGet('parkBrake');
    if (typeof simParkBrake !== 'undefined') simParkBrake = v === 'SET';
    if (typeof simEmerBrake !== 'undefined') simEmerBrake = v === 'EMER';
  } catch (e) { _swallow(e); }
}
ovhdOn((id, v) => {
  if (id === 'parkBrake') lconSyncPark();
  // AFCAU P FLT TST — 누르면 AFCS 시험(18-system.js afcsTestStart). 시험이 끝나면 버튼이 다시 나온다
  if (id === 'bFltTst' && v === 'IN' && !_lconQuiet) { try { afcsTestStart(); } catch (e) { _swallow(e); } }
  // 시험 중에 다시 누르면(버튼이 나오면) 중단
  if (id === 'bFltTst' && v === 'OUT' && !_lconQuiet) { try { if (typeof afcsTest !== 'undefined' && afcsTest) afcsTestStart(); } catch (e) { _swallow(e); } }
  // FUEL 패널 · AFCAU AP1/AP2 → SYSTEM 창(Fuel · Aircraft Status · AFCS) 다시 그리기
  try { sysDraw(); } catch (e) { _swallow(e); }
  // PFD 메시지 시현창(03-pfd.js pfdMsgs — PITOT · PARKING BRAKE · ENG A/I · NLG LOCK · EMER FLOATS)도 곧바로
  try { drawPFD(); } catch (e) { _swallow(e); }
});
lconSyncPark();

// ── 전원 — 상부 콘솔 전기 계통(18-system.js pwrDc)이 DC 버스를 못 살리면 하부 콘솔이 죽는다 ──
// 버튼 글씨 · 표시등이 꺼지고(.lcon-nopwr) 무전기(C-5000 · NPX138) 화면도 꺼진다. 전원이 바뀔 때만 다시 그린다.
let _lconPwr = null;
function lconPowerSync() {
  let on = true;
  try { on = pwrDc(); } catch (e) { _swallow(e); }
  if (on === _lconPwr) return;
  _lconPwr = on;
  const w = document.getElementById('lcon-wrap');
  if (w) w.classList.toggle('lcon-nopwr', !on);
  try { if (typeof c5Render === 'function') c5Render(); } catch (e) { _swallow(e); }
  try { if (typeof npxRender === 'function') npxRender(); } catch (e) { _swallow(e); }
  try { drawPFD(); } catch (e) { _swallow(e); }
}
setInterval(lconPowerSync, 300);

// ── AHRS 패널 → PFD 방향 기준(MG Slaved / DG) ──
// AHRS 노브(1 · N · 2 · BACKUP)가 PFD 에 쓰는 AHRS 를 고른다 — 2 면 AHRS 2, 그 밖(1 · N · BACKUP)은 AHRS 1.
// 고른 AHRS 의 TG/MG DG 버튼이 들어가 있으면 DG, 나와 있으면 MG(Slaved).
// DG 일 때 고른 AHRS 의 HIQ 노브를 돌리면 HSI 를 그만큼(한 칸 1°) 맞춘다(노브는 다시 가운데로).
function lconAhrsActive() { return ovhdGet('ahrsSel') === '2' ? 2 : 1; }
let _lconQuiet = false;
function lconSyncHdgRef() {
  const want = ovhdGet(`ahrs${lconAhrsActive()}Dg`) === 'IN' ? 'DG' : 'MG';
  if (typeof hdgRef === 'undefined' || hdgRef === want) return;
  hdgRef = want;
  if (want === 'MG') dgErr = 0;
  try { updateHdgRefBtns(); } catch (e) { _swallow(e); }
}
// 3D 창 MG/DG 버튼으로 바꾸면 패널 버튼도 맞춘다
function lconAhrsDgFromRef() {
  const id = `ahrs${lconAhrsActive()}Dg`, v = hdgRef === 'DG' ? 'IN' : 'OUT';
  if (ovhdGet(id) !== v) { _lconQuiet = true; try { ovhdSet(id, v); } finally { _lconQuiet = false; } }
}
ovhdOn((id, v, prev) => {
  if (_lconQuiet) return;
  if (id === 'ahrsSel' || id === 'ahrs1Dg' || id === 'ahrs2Dg') lconSyncHdgRef();
  const m = /^ahrs([12])Hiq$/.exec(id);
  if (m && Number(m[1]) === lconAhrsActive() && v !== 5) {
    try { dgAdjust(v - prev); } catch (e) { _swallow(e); }
    _lconQuiet = true;                                   // 노브는 다시 가운데(5)로 — 끝에 걸리지 않게
    try { ovhdState[id] = 5; _ovhdPaint(id); _ovhdSave(); } finally { _lconQuiet = false; }
  }
});
lconSyncHdgRef();

// SIM Mode 창 배치판 버튼(07-sim.js · 00-popout.js) — appRegister 가 정의된 뒤(09-cdu.js)라 여기서 등록한다
try { appRegister({ popoutScreen: k => window.popoutScreen && window.popoutScreen(k), simLayoutShow, simLayoutHide, simLayoutAllBack,
                    simpleSet, simpleExit, cockpitStart, cockpitExit, cockpitToggle, simpleCockpit, simLayoutCockpit, pfdOvSize, fcpsBaroStd, pfdSkNavCycle, pfdSkPress }); } catch (e) { _swallow(e); }

