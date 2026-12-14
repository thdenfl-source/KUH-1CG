// ─────────────────────────────────────────────────────────────
// 14c-simrotor.js — SIM 모드 로터 · 에너지(14-simmode.js 둘째 조각)
//
// 14-simmode.js 가 120KB 상한에 다가가 미리 나눴다(26). 로터 회전(NR) · 오토로테이션 ·
// VNE · 에너지 · 플레어 · 비퍼 트림 · IAS/GSPD 상위모드 · 접지 판정이 여기 있다.
// 14-simmode.js 바로 뒤에 읽힌다 — 맨 위에는 const · let · function 만 두고, 읽히는 동안
// 다른 조각의 함수를 부르지 않는다(함수 안에서만 서로 부른다).
// ─────────────────────────────────────────────────────────────

// ── 로터 회전(NR) — 오토로테이션 ──
// 엔진이 레버가 요구하는 만큼(D)을 다 내면 거버너가 NR 100% 를 지킨다. 모자란 몫(U = D − 엔진)은
// 로터가 낸다 — 강하가 붙기 전(수평)에는 NR 이 U 만큼 처지고, 오토로테이션 강하가 자리 잡을수록
// (wA) 흘러드는 바람이 로터를 돌린다. 레버를 AUTO_LREF(12%) 에 두면 100%, 다 내리면 넘친다(ROTOR HIGH),
// 올리면 처진다. 플레어(감속)는 NR 을 올리고, 처지는 NR 의 운동에너지는 잠깐 양력으로 쓰인다(쿠션).
const NR_AUTO_K = 0.6, AUTO_LREF = 12, NR_FLARE_K = 1.0, NR_FLOOR = 60;
// NR 경고 띠(NR_HIGH 등)는 01-state.js — PFD 가 이 파일보다 먼저 그려질 수 있다
// ── 자동회전 비행 RPM 수정표(붙임 2) ── 컬렉티브 최하단 · 75KIAS 에서 자리 잡는 NR(%).
// 총중량(1,000lb) 12~20 · 밀도고도 −6,000~16,000ft. 표 그림에서 곡선을 읽은 값(−6~8,000ft · 2,000ft 마다),
// 그 위는 같은 그림에 맞춘 식 NR = e^3.6998 · GW^0.3311 · σ^−0.3384 (σ 밀도비 · 최대 오차 2%)를 표와 이어 쓴다.
const AUTO_NR_DA = [-6, -4, -2, 0, 2, 4, 6, 8];
const AUTO_NR_TBL = [            // 행: 밀도고도(1,000ft) · 열: GW 12,13,…,20
  [88.6, 90.3, 92.1, 93.8, 95.6, 97.3, 99.1, 100.9, 102.7],
  [89.7, 91.6, 93.4, 95.3, 97.1, 99.0, 100.8, 102.7, 104.6],
  [91.0, 93.0, 95.0, 97.0, 98.9, 100.9, 102.8, 104.8, 106.8],
  [92.5, 94.5, 96.6, 98.7, 100.8, 102.8, 104.9, 107.1, 109.1],
  [94.0, 96.2, 98.4, 100.6, 102.8, 105.0, 107.2, 109.5, 111.7],
  [95.6, 98.0, 100.3, 102.6, 105.0, 107.3, 109.7, 112.1, 114.4],
  [97.4, 99.8, 102.3, 104.8, 107.3, 109.8, 112.3, 114.8, null],
  [99.3, 101.9, 104.6, 107.2, 109.9, 112.5, 115.1, 117.9, null],
];
function _autoNrFit(gw, da) {          // gw: 1,000lb · da: 1,000ft
  const sig = Math.pow(Math.max(0.3, 1 - 6.8756e-3 * da), 4.2559);
  return Math.exp(3.6998) * Math.pow(gw, 0.3311) * Math.pow(sig, -0.3384);
}
function _autoNrTbl(gw, da) {
  const g = clamp(gw, 12, 20), gi = Math.min(7, Math.floor(g - 12)), gf = g - 12 - gi;
  const di = clamp(Math.floor((da + 6) / 2), 0, AUTO_NR_DA.length - 2), df = clamp((da - AUTO_NR_DA[di]) / 2, 0, 1);
  const v = (r, c) => { const x = AUTO_NR_TBL[r][c]; return x == null ? _autoNrFit(12 + c, AUTO_NR_DA[r]) : x; };
  const lo = v(di, gi) * (1 - gf) + v(di, gi + 1) * gf, hi = v(di + 1, gi) * (1 - gf) + v(di + 1, gi + 1) * gf;
  return lo * (1 - df) + hi * df;
}
// 지금의 밀도고도(ft) — TAS 와 같은 밀도(고도 · METAR 기온)에서 거꾸로 셈한다
function simDensityAltFt() {
  let r = 1;
  try { r = tasRatio(); } catch (e) { _swallow(e); }
  const sig = 1 / (r * r);
  return (1 - Math.pow(sig, 1 / 4.2559)) / 6.8756e-6;
}
// 표가 주는 자동회전 NR(%) — 컬렉티브 최하단. GW·밀도고도는 PERF 무게와 지금 공기에서
function autoNrChart(gwLb, daFt) {
  let w = gwLb, d = daFt;
  if (!Number.isFinite(w)) { w = 16000; try { if (typeof perfWeightLb === 'function') w = perfWeightLb(); } catch (e) { _swallow(e); } }
  if (!Number.isFinite(d)) d = simDensityAltFt();
  const gw = w / 1000, da = d / 1000;
  if (da <= 8) return _autoNrTbl(gw, Math.max(-6, da));
  // 8,000ft 위는 식으로 — 8,000ft 에서 표와 이어지게 비율을 맞춘다
  const k = _autoNrTbl(gw, 8) / _autoNrFit(clamp(gw, 12, 20), 8);
  return _autoNrFit(clamp(gw, 12, 20), Math.min(16, da)) * k;
}
const AUTO_ENG_TQ = 15, AUTO_NR_OK = 90, AUTO_NR_SINK = 8000, AUTO_NR_E = 1, AUTO_NR_TAU_DN = 2.5, AUTO_CUSH_TAU = 0.4;   // 오토로테이션에서 레버를 당기면 NR 이 처지는 시간(로터 관성)   // 오토로테이션: 엔진 가용 15% 미만 · NR 90% 부터 · 양력 손실 세기
const NR_E_K = 5;              // NR 이 1%/s 처질 때 내주는 동력(토크 %)
let simNrRel = 0;              // 지금 NR 이 내주는(+)·받아들이는(−) 동력(토크 %)
function simRotorHigh() { return simModeOn && simNr > NR_HIGH; }
// ── 꼬리로터 동력 ── 로터 반토크 쪽 페달(반토크를 더 거는 쪽)은 토크를 더 쓰고, 반대쪽은 덜 쓴다.
// 앞으로 날수록 수직안정판이 반토크를 맡아 줄어든다.
const TR_TQ_UP = 6, TR_TQ_DN = 3;
function simTrTq(a, V) {
  const anti = (a && a.yaw ? a.yaw : 0) * rotorSign();
  const fade = Math.max(0.3, 1 - Math.abs(V) / 60);
  if (simCoax()) return TR_TQ_DN * Math.abs(anti) * fade;   // 동축 반전 — 어느 쪽으로 돌든 차동 피치에 조금 더 쓴다
  return (anti > 0 ? TR_TQ_UP * anti : TR_TQ_DN * anti) * fade;
}
// ── VNE · 후퇴익 실속 ── VNE 는 해면 160kt, 고도 1,000ft 마다 2kt 준다(흰수리는 교범 식 — 밀도고도 · 총중량). 넘기면 후퇴익 쪽(CW 로터 → 오른쪽)
// 으로 구르고 기수가 든다 — 넘긴 1kt 당 초당 0.8°·0.5° 씩 쌓여 조종간 자세에 더해진다(VNE 아래로 줄이면 풀린다).
const VNE_SL = 160, VNE_PER_KFT = 2, RBS_ROLL = 0.8, RBS_PITCH = 0.5, RBS_MAX_ROLL = 30, RBS_MAX_PITCH = 15;
let simRbs = { r: 0, p: 0 };
function simVne(altFt = S.alt) {
  if (acB206()) return B206P.vne - B206P.vnePerKft * Math.max(0, altFt - B206P.vneAlt) / 1000;   // Bell 206 — 130kt, 3,000ft 위로 1,000ft 마다 3.5kt
  if (acIs('as565')) {   // 팬더 — 동력 175kt · 토크 20% 미만 135kt · 1,000ft 마다 3kt · 비상 플로트 ARMED 90kt(48-panther.js)
    const P = TUNE.as565Perf; let tq = 100; try { tq = simModeOn ? S.tq : tqShown(); } catch (e) { _swallow(e); }
    let v = (Number.isFinite(tq) && tq < P.offTq ? P.vneOff : P.vne) - P.vnePerKft * Math.max(0, altFt - P.vneAlt) / 1000;
    if (P.vnePlacard) v = Math.min(v, P.vnePlacard);                                  // 계기판 표지(VNE LIMITED TO 150 kt)
    try { if (typeof pano !== 'undefined' && pano.nr365) v = Math.min(v, P.vneNr365); } catch (e) { _swallow(e); }   // NR 365 모드
    try { if (typeof panr !== 'undefined' && panr.float === 'ARMED' && !(typeof plc !== 'undefined' && plc.fltMode === 'AUTO')) v = Math.min(v, P.vneFloat); } catch (e) { _swallow(e); }   // AUTO 는 80kt 넘어 무장하므로 VNE 제한은 MAN 일 때만
    return v;
  }
  if (acIs('s92')) { const P = TUNE.s92Perf; return P.vne - P.vnePerKft * Math.max(0, altFt - P.vneAlt) / 1000; }   // S-92 — 165kt
  if (acIs('ka32')) { const P = TUNE.ka32Perf; return P.vne - P.vnePerKft * Math.max(0, altFt - P.vneAlt) / 1000; }   // KA-32 — 140kt(260km/h)
  if (KUH_HUMS && typeof kuhVne === 'function') {   // 흰수리 — 교범 동력 VNE(밀도고도 · 총중량 — 36e-kuhflm.js · E-AUX 130 은 simVneLim)
    let oat = 15 - 1.98 * altFt / 1000, w = 16000;
    try { oat = oatNowC() + 1.98 * ((S.alt || 0) - altFt) / 1000; if (typeof perfWeightLb === 'function') w = perfWeightLb(); } catch (e) { _swallow(e); }
    return kuhVne(densityAltFt(altFt, oat), w, false).on;
  }
  return VNE_SL - VNE_PER_KFT * Math.max(0, altFt) / 1000;
}
// AFCS FAIL 이면 130 KIAS 안으로(FLM 3.8 — 36-kuhsys.js · 23-afcs.js)
// 흰수리 E-AUX(EAFT)를 달면 130 KIAS(교범 운용 제한 — 36e-kuhflm.js) — 구조 한계라 후퇴익 실속(simRbsIas)은 그대로 둔다
// 흰수리 무동력(자동회전 — 토크 TUNE.kuhFlm.offTq % 아래)이면 교범 무동력 VNE(FLM 1.2.1 그림 1 — 기압고도 · 외기 · 기본 120 · E-AUX 110 KIAS — 36e kuhVneOff)
// 흰수리 한 엔진(OEI · 훈련 포함)이면 120 KIAS(FLM 1.2.3) · 착빙 조건이면 120 KIAS(FLM 1.2.8) — 값은 36f-kuhlim.js 한계 표
function simVneLim() {
  let v = simVne();
  try {
    if (typeof afcsAxes === 'function' && !acB206()) {
      const A = afcsAxes();
      if (A.vne130) v = Math.min(v, 130);       // AFCS FAIL · 축 상실 · SEMA 고장 — 130 이내
      if (A.vneLim) v = Math.min(v, A.vneLim);  // 기종이 정한 AFCS Vne(S-92 — AP 0 · PSAS 하나 이하 120 · 63g-s92afcs.js)
    }
  } catch (e) { _swallow(e); }
  try {
    if (KUH_HUMS && typeof kuhLimV === 'function') {
      if (simModeOn && simEng === 1) v = Math.min(v, kuhLimV('vOei'));
      if (typeof envIce !== 'undefined' && envIce.cond) v = Math.min(v, kuhLimV('vIce'));
    }
  } catch (e) { _swallow(e); }
  try {
    const eaft = typeof kuhEaftOn === 'function' && kuhEaftOn(), E = TUNE.kuhFlm;
    if (eaft) v = Math.min(v, E.eaft.vne);
    if (KUH_HUMS && simModeOn && Number.isFinite(S.tq) && S.tq < E.offTq && typeof kuhVneOffNow === 'function') v = Math.min(v, kuhVneOffNow(eaft));
  } catch (e) { _swallow(e); }
  return v;
}
// 후퇴익 실속이 시작되는 속도 — VNE. 흰수리는 경사를 주면 더 낮아진다(교범 블레이드 실속 — 36e kuhStallIas · 무게 · 밀도고도)
//   경사 10° 까지는 VNE 그대로, 30° 에서 그 식 값 — 사이는 이어 붙인다
function simRbsIas() {
  const v = simVne();
  if (!KUH_HUMS || typeof kuhStallIas !== 'function') return aeroRbsIas(v);   // 다른 기종 — 하중배수(경사 · 끌어올림)만큼 낮아진다(14d)
  const b = Math.abs((S.bnk || 0) - rotorSign() * simRbs.r), w = clamp((b - 10) / 20, 0, 1);   // 실속이 굴린 몫은 빼고(조종사가 준 경사) — 구를수록 더 실속하는 되먹임을 막는다
  if (!(w > 0)) return v;
  let da = S.alt; try { da = densityAltFt(S.alt, oatNowC()); } catch (e) { _swallow(e); }
  return v - (v - kuhStallIas(b, typeof perfWeightLb === 'function' ? perfWeightLb() : 16000, da, v)) * w;
}
function simOverVne() { return simModeOn && !_simOnGnd && simAirspeed() > simVneLim(); }
// 남은 차이(d)를 향해 '바뀌는 빠르기(acc)' 를 한 구간 옮긴다. acc 는 jerk 의 빠르기로
// 커진다(그래서 점점 빨라진다). 목표가 가까워지면 풀 수 있는 만큼(√(jb·|d|) — jb 는
// 푸는 빠르기, 주지 않으면 jerk)으로 줄여 넘치지 않고, 아주 가까우면 곧게(d 에 비례해)
// 붙어 떨지 않는다. jb 를 크게 주면 끝까지 키우다가 목표 가까이에서 짧게 푼다.
// 푸는 쪽(줄이거나 반대로 돌리는 쪽)은 세 배 빠르다 — 가속하다 조종간을 당기면 가속이
// 금방 풀리고 감속이 다시 점점 커진다(원판은 조종간을 곧바로 따른다).
const JERK_RELEASE = 3;
function simJerkStep(d, acc, dt, aMax, jerk, d0, jb) {
  const j = (jb || jerk) / 2, ad = Math.abs(d);
  const brake = ad < d0 ? ad * Math.sqrt(2 * j / d0) : Math.sqrt(2 * j * ad);
  const want = Math.sign(d) * Math.min(aMax, brake);
  const rel = want * acc < 0 || Math.abs(want) < Math.abs(acc);
  const r = (rel ? jerk * JERK_RELEASE : jerk) * dt;
  return acc + clamp(want - acc, -r, r);
}
// 지금 속도에서 낼 수 있는 가감속(max, kt/s)과 그것이 붙는 빠르기(jerk, kt/s²) —
// 줄이는 쪽(감속)인가, 늘리는 쪽(가속)인가
// 자세에 따른 가감속 배율 — 원판을 많이 기울일수록 앞뒤로 미는 힘이 커진다(S.pit: 기수 올림 +)
//   증속: 기수 내림 0° ×1.0 → 5° ×1.2 → 10° ×1.4(그 아래도 1.4) · 기수 올림 0~3° ×0.8 · 3~5° ×0.6 · 5~7.5°(그 위도) ×0.5
//   감속: 기수 올림 0~3° ×1.2 · 3~5° ×1.3 · 5~10° ×1.5 · 10° 초과 ×2.0 (기수를 숙인 채 줄 때는 ×1.0)
function simAccPitchK(decel, pit = S.pit) {
  if (decel) {
    if (pit <= 0) return 1;
    if (pit <= 3) return 1.2;
    if (pit <= 5) return 1.3;
    if (pit <= 10) return 1.5;
    return 2;
  }
  if (pit <= 0) return 1 + 0.4 * Math.min(1, -pit / 10);
  if (pit <= 3) return 0.8;
  if (pit <= 5) return 0.6;
  return 0.5;
}
function simAccLimit(ds, pit = S.pit) {
  const v = S.spd;
  if (v && Math.sign(ds) !== Math.sign(v)) {
    const k = simAccPitchK(true, pit);
    return { max: SPD_DEC_MAX * k * SIM_RATE_K / SIM_DEC_TIME, jerk: SPD_DEC_JERK * k * SIM_RATE_K / (SIM_DEC_TIME * SIM_DEC_TIME) };
  }
  const k = simAccPitchK(false, pit);
  return { max: (SPD_ACC_UP0 + (SPD_ACC_UP - SPD_ACC_UP0) * Math.min(1, Math.abs(v) / SPD_ETL_KT)) * k * SIM_RATE_K,
           jerk: SPD_JERK * k * SIM_RATE_K };
}
let simAcc = 0;               // 지금의 가감속(kt/s)
let simVsAcc = 0;             // 지금 상승률이 바뀌는 빠르기(fpm/s)
// ── 위치에너지 ↔ 운동에너지 ──
// 속도는 자세가 정한다 — 오르내리는 동안에도 같은 자세면 같은 속도다(수평 120kt 는
// 1,000ft 로 오르는 중에도 수평 자세). 실제로는 피토관 오차 등으로 조금 어긋나지만
// 시뮬에서는 그 어긋남을 두지 않는다.
// 거꾸로 속도를 줄이면(기수를 들어 감속) 줄어든 운동에너지가 고도로 돌아온다 —
// 같은 컬렉티브로도 떠오른다(줌·플레어). 속도를 늘리면 그만큼 고도로 치른다.
// ½v² 가 줄어든 만큼이 g·h 이므로 상승률 = −v·a/g. 주고받는 몫이 같아야
// 감속·가속을 되풀이해도 고도가 저절로 쌓이지 않는다.
// (감속이 빨라진 만큼 줄여, 동고도 감속에서 떠오르는 높이가 지나치지 않게 한다)
const CLIMB_PIT_OFF = 1;   // 상승 중 같은 속도에 드는 기수 들림(°) — 상승 80kt = 5°
const DESC_DEC_K = 0.375;   // 강하 파워 감속: 남은 속도(kt)당 감속(kt/s) — 50% 빠르게
const DESC_KE_K = 0.5;
const HOV_TO_MARGIN = 7;    // 호버 토크보다 이만큼(%) 더 쓰면 이륙 가속 중 침하가 없다
const TQ_KT  = 1;           // 남는(모자란) 토크 1% 당 같은 자세의 속도 차(kt) — 5% = 5kt(종전의 반)
const TQ_KT_MAX = 10;
const TQ_KT_VS0 = 500, TQ_KT_VS1 = 700;   // 오르내림이 500fpm 을 넘어야 속도차가 생기기 시작해 700fpm 에서 다 붙는다
const DESC_TQ = 5;          // 수평 비행 토크보다 이만큼(%) 모자라야 강하 파워로 본다(고도 유지 중 미세한 차는 빼고)      // 강하 파워에서 감속이 돌려주는 상승률 몫(반)
// 운동에너지 중 고도와 주고받는 몫 — 감속·가속에 같은 값을 써야 줄였다 늘려도 고도가 쌓이거나 빠지지 않는다
const SIM_KE_ETA = 0.10;   // 100kt 에서 기수로 10kt 바꾸면 약 350~400fpm
const SIM_KE_EFF = SIM_KE_ETA, SIM_KE_EFF_ACC = SIM_KE_ETA;
const SIM_KE_FPM = 0.514444 * 0.514444 / 9.80665 * 196.8504;   // kt × kt/s → fpm (≈5.31)
// 지금의 속도·가감속이 만드는 상승률(fpm). 땅 위에서는 미끄럼이 멈춰 세울 뿐이다.
let _simKePowered = false;     // 지금 가감속이 남는 출력의 속도차 몫인가(simFly 가 채운다)
// ── 자세(피치) 변화 ↔ 고도 ── 기수를 들어 10kt 줄이면 약 350fpm 오르고, 숙여 10kt 늘리면 약 350fpm 내려간다
// (100kt 언저리 · 최대치). 운동에너지 법칙 그대로라 줄였다 늘리면 고도가 제자리로 돌아온다.
// 가속은 감속보다 천천히 붙으므로 같은 상승·강하율이 나오게 몫을 조금 크게 둔다(SIM_KE_EFF_ACC).
// 조종사가 직접 몰 때(GSPD 밖)는 '자세가 정한 속도' 와 지금 속도의 차이가 오르내림이 된다 —
// 기수를 들어 줄일 속도가 10kt 면 약 350fpm 오르고, 숙여 늘릴 속도가 10kt 면 약 350fpm 내려간다.
// 그래서 퀵스톱(기수를 10~15° 들어 크게 줄이기)에서는 떠오르려는 몫이 커서, 컬렉티브를 크게 내려야
// 같은 고도로 감속한다. 속도가 맞춰지면 그 몫은 사라진다. 낮은 속도에서는 운동에너지가 작으므로 줄인다.
const KE_PWR_FREE = 5;   // 남는 토크가 이만큼(%)이면 가속을 고도로 치르지 않는다
const KE_FPM_PER_KT = 45, KE_FPM_PER_KT_ACC = 40, KE_DEV_MAX = 40, KE_FULL_KT = 60, KE_TAU = 0.3;
let _simKeVsF = 0;             // 그 몫(fpm) — simFly 가 매 구간 채운다
// ── 흰수리 — HUMS 실측 가감속 · 승강 응답(00-params.js TUNE.kuhHums.dyn) ──
// 그 속도의 수평 자세보다 숙인(든) 각 · 남는 토크 · 오르내림이 가감속을 정하고(작은 자세 차에는 둔하고 크게 숙이거나 들면 세다),
// 줄어든 운동에너지는 모두 고도로 간다(eta 1). HUMS 가 잰 범위에서만 — 대기속도 v1 kt 위에서 다 쓰고 v0 kt 아래 ·
// 땅 위 · GSPD · 엔진 고장 자동회전(HUMS 에 없다)은 종전 식. 그 사이는 섞는다. 다른 기종은 0.
function simKuhDynW(onGnd) {
  const D = KUH_HUMS && KUH_HUMS.dyn;
  if (!D || onGnd || gspdOn || simEngAvail() < AUTO_ENG_TQ) return 0;
  return clamp((Math.abs(S.spd) - D.v0) / (D.v1 - D.v0), 0, 1);
}
// 그 식의 가감속(kt/s) — 지난 가감속(acc0)에서 tauA 초 늦게 붙는다 · pit 는 속도 기준 자세(°, 기수 올림 +)
function simKuhAcc(acc0, pit, dt) {
  const D = KUH_HUMS.dyn, cmd = simKuhPitAcc(pitchFromSpd(S.spd) - pit) + D.kq * simKuhDq() - D.kg * (S.vs || 0) / 1000;
  return acc0 + (cmd - acc0) * Math.min(1, dt / D.tauA);
}
// 자세 몫(kt/s) — 숙인 각 dth(°, 숙임 +) · d0° 넘는 몫은 kDn2(kUp2) 를 더 얹는다 · simKuhPitFor 는 그 거꾸로(그 가감속을 내는 dth)
function simKuhPitAcc(dth) {
  const D = KUH_HUMS.dyn, x = Math.abs(dth), k = dth > 0 ? D.kDn : D.kUp, k2 = dth > 0 ? D.kDn2 : D.kUp2;
  return Math.sign(dth) * (k * x + k2 * Math.max(0, x - D.d0));
}
function simKuhPitFor(acc) {
  const D = KUH_HUMS.dyn, x = Math.abs(acc), k = acc > 0 ? D.kDn : D.kUp, k2 = acc > 0 ? D.kDn2 : D.kUp2;
  return Math.sign(acc) * (x <= k * D.d0 ? x / k : D.d0 + (x - k * D.d0) / (k + k2));
}
// 남는 토크(%) — 상승 · 강하를 셈하는 것과 같다(꼬리로터 몫은 빼고 · 로터가 내주는 몫은 더해)
function simKuhDq() { return S.tq - _simTrTqF + simNrRel - tqRequired(); }
function simKeVs(onGnd, spd = S.spd, acc = simAcc) {
  const k0 = _simKeVs0(onGnd, spd, acc), w = simKuhDynW(onGnd);
  return w ? k0 + w * (-KUH_HUMS.dyn.eta * SIM_KE_FPM * spd * acc - k0) : k0;
}
function _simKeVs0(onGnd, spd, acc) {
  if (onGnd) return 0;
  if (!gspdOn) return _simKeVsF;
  // GSPD(상위모드)가 가감속을 몰 때는 가감속 그대로의 운동에너지 교환
  if (_simKePowered) return 0;
  // 호버에서 기수를 숙여(5°) 이륙 가속할 때 — 호버 토크 + 7% 넘게 쓰면 가라앉지 않는다
  // (호버 이륙 가속에만 — 전이양력을 다 받기 전(SPD_ETL_KT) 까지. 순항에서 가속할 때는 운동에너지 법칙 그대로)
  if (acc > 0 && Math.abs(spd) < SPD_ETL_KT && S.tq >= hoverTqRef() + HOV_TO_MARGIN) return 0;   // 지금 높이의 호버 토크(공중)
  // 강하 파워에서 기수를 들어 줄어드는 강하율은 반만(DESC_KE_K)
  const k = (acc < 0 && !simAfcsVert() && S.tq < tqRequired() - DESC_TQ) ? DESC_KE_K : 1;
  return -(acc < 0 ? SIM_KE_EFF : SIM_KE_EFF_ACC) * k * SIM_KE_FPM * spd * acc;
}
// ── 오토로테이션 플레어 ──
// 레버를 내리고(출력 없이) 내려오는 중에 기수를 들면 원판이 뒤로 젖혀져, 앞에서 오던 바람이
// 원판 아래에서 위로 지난다 — 로터 추력이 커져 강하가 빠르게 멎는다(플레어).
// 그 몫은 '지금 속도의 자세보다 더 든 각' 에 비례하고, 속도²(동압)를 따라 줄어든다.
// 감속이 돌려주는 운동에너지 몫(simKeVs)과 함께, 80kt · 레버 끝까지 내림(약 3,000fpm)에서
// 100ft 쯤에 20° 로 들면 30ft 언저리에서 강하가 거의 멎는다(−200fpm 안팎). 그때 기수를 고르고
// 레버를 올려 받쳐 내려앉는다. 더 들면 더 빨리(높이서) 멎지만, 너무 높이서 멎으면 속도가 빠진 뒤 다시 떨어진다
// (충격 착륙) — 그 시점을 익히는 연습이다.
// 출력을 걸고 나는 동안(레버를 올려 둔 비행)은 고도를 출력이 정하므로 붙지 않는다 — 수평 비행에
// 드는 토크보다 레버가 FLARE_DEF0 넘게 모자랄 때부터 붙어 FLARE_DEF1 이면 다 붙는다(오토로테이션).
// 감속하며 레버를 조금(25% 까지) 내려 고도를 지키는 퀵스톱은 그대로다.
const FLARE_K    = 15;   // 강하율 감소를 종전의 반으로    // 기준 속도에서 1° 더 들 때 줄어드는 강하율(fpm)
const FLARE_VREF = 80;    // 기준 속도(kt)
const FLARE_DEF0 = 25;    // 출력이 이만큼(%) 넘게 모자라면 플레어 몫이 붙기 시작한다
const FLARE_DEF1 = 50;    // 이만큼(%) 모자라면 오토로테이션으로 보고 다 붙는다
const FLARE_TAU  = 1.5 * SIM_DEC_TIME;   // 로터 추력이 따라오는 시간(s) — 강하율이 줄어드는 시간 두 배
let simFlareVs = 0;       // 지금 플레어가 만든 상승률 몫(fpm)
// ── Vy 플레어 ── 기수를 그 속도의 자세보다 FLARE_EX_ON 넘게 들어 감속하면, Vy 에서 20kt 로 줄어드는
// 만큼에 비례해 강하율이 점점 줄어 20kt 에서 FLARE_VY_GAIN(1,700fpm) 줄어든다(레버는 그대로).
// 원판이 뒤로 젖혀져 아래에서 위로 흘러드는 바람이 로터를 받쳐 주는 동안이라, 속도가 줄며 늘어나는
// 필요 동력(U 자 곡선 — Vy 아래로 갈수록 많이 든다)은 플레어 중에는 치르지 않는다(그 몫을 메운다).
// 기수를 고르면(그 속도 자세 가까이) 사라지고, 출력이 정한 오르내림으로 돌아간다. AFCS 가 컬렉티브를
// 몰 때(ALT·CRHT·G/A·T/D)는 AFCS 가 고도를 잡으므로 붙지 않는다.
const FLARE_VY_GAIN = 1700, FLARE_V_END = 20, FLARE_EX_ON = 2, FLARE_EX_OFF = 0.5;
let _flareV0 = null, _flarePreq0 = 0, _flareVyTgt = 0, simFlareVyVs = 0;
// 출력 비행의 Vy 플레어가 기체를 '띄우는' 높이는 운동에너지 예산 안에서만 — 플레어를 시작한 속도의 ½V²/g 에 FLARE_PWR_ETA 를 곱한 높이까지
// (강하를 멈추는 몫은 세지 않는다 — Vy 에서 −500fpm 으로 내려가다 기수를 들면 그대로 1,700fpm 줄어든다).
// 종전에는 레버를 호버 −10% 로 내리고 80kt 에서 감속해도 플레어 몫만 160ft 남짓 더해 모두 230ft 가 떴다
// (80kt 운동에너지를 고도로 다 바꾸면 284ft — 로터 · 유도 손실을 빼면 그 3분의 1 언저리가 맞다).
// 오토로테이션 플레어는 이 예산을 쓰지 않는다(NR 과 맞바꾸는 셈은 따로).
const FLARE_PWR_ETA = 0.25, FLARE_DESC_FPM = -200;   // 이보다 빨리 내려가다 시작한 플레어(강하 플레어)는 예산을 두지 않는다
let _flareBudFt = 0, _flareUsedFt = 0;
// 강하 중에 시작한 플레어는 내려오던 흐름(아래에서 위로 드는 유입류)의 에너지도 쓰므로 예산을 두지 않는다(0 = 예산 없음) —
// 수평 · 상승 중에 기수를 들어 세우는(quick stop) 경우만 운동에너지 예산으로 묶는다
function _flareBudget(v) { if ((S.vs || 0) < FLARE_DESC_FPM) return 0; const ms = Math.max(0, v) * 0.514444; return FLARE_PWR_ETA * ms * ms / (2 * 9.80665) * 3.28084; }
const FLARE_VY_TAU = 0.6;   // 속도를 따라 곧 붙는다(줄어든 속도에 비례)
const FLARE_VY_TAU_OFF = 1.5;
const FLARE_VY_DEC = 1.5, FLARE_VY_LO0 = 3, FLARE_VY_LO1 = 10;   // 감속(kt/s) · 호버 가까이 사라지는 속도(kt)   // 기수를 고르면 유입류가 바뀌는 동안(1~2초) 서서히 사라진다
function simFlareVy(onGnd, ex) {
  if (onGnd || simAfcsVert() || !(S.spd > -5)) { _flareV0 = null; return 0; }
  const vy = simVyKt();
  if (_flareV0 === null) {
    if (!(ex > FLARE_EX_ON) || S.spd > vy + 40) return 0;
    _flareV0 = Math.min(vy, S.spd); _flarePreq0 = tqRequired(); _flareBudFt = _flareBudget(S.spd); _flareUsedFt = 0;
  } else if (!(ex > FLARE_EX_OFF)) { _flareV0 = null; return 0; }
  // 기준보다 빨라졌으면(새로 감속을 시작했다) 그 속도를 새 기준으로 — 지난 플레어의 낮은 기준을 이어 쓰지 않게
  if (S.spd > _flareV0 + 2) { _flareV0 = Math.min(vy, S.spd); _flarePreq0 = tqRequired(); _flareBudFt = _flareBudget(S.spd); _flareUsedFt = 0; }
  const L = clamp((Math.min(vy, _flareV0) - S.spd) / Math.max(10, vy - FLARE_V_END), 0, 1);
  if (S.spd > vy) _flarePreq0 = tqRequired();                    // Vy 위에서는 아직 시작하지 않았다
  const comp = Math.max(0, simFpmDn(tqRequired()) - simFpmDn(_flarePreq0)) * simWtK();   // 늘어난 필요 동력 몫을 메운다(흰수리는 강하 기울기가 꺾인다 — simFpmDn)
  // 플레어는 운동에너지를 쓰는 동안만 받쳐 준다 — 속도가 실제로 줄고 있을 때(감속 FLARE_VY_DEC kt/s 이면 다) ·
  // 호버 가까이(FLARE_VY_LO0 → LO1 kt)에서는 사라진다. 종전에는 기수를 든 채로만 있으면 0kt 에서도 1,700fpm 이
  // 끝없이 붙어, 레버가 호버 토크보다 낮은데도 계속 올라갔다
  const decK = clamp(-(simAcc || 0) / FLARE_VY_DEC, 0, 1);
  const loK = clamp((S.spd - FLARE_VY_LO0) / (FLARE_VY_LO1 - FLARE_VY_LO0), 0, 1);
  return (FLARE_VY_GAIN * L + comp) * decK * loK;
}
function simFlareTgt(onGnd) {
  const ex = S.pit - pitchFromSpd(Math.max(0, S.spd));   // 그 속도의 자세보다 더 든 각(°)
  _flareVyTgt = simFlareVy(onGnd, ex) * (1 - simKuhDynW(onGnd));   // 흰수리 HUMS 식은 감속의 운동에너지를 모두 고도로 돌려준다(겹쳐 셈하지 않는다)
  if (onGnd || !(S.spd > 0)) return 0;
  if (!(ex > 0)) return 0;
  const auto = clamp((tqRequired() - S.tq - FLARE_DEF0) / (FLARE_DEF1 - FLARE_DEF0), 0, 1);
  return FLARE_K * (S.spd / FLARE_VREF) ** 2 * ex * auto;
}

// 토크(TQ) 상수와 tqRequired()·tqShown() 는 01-state.js 에 있다 —
// PFD 가 이 파일보다 먼저 그려질 수 있어 TDZ 를 피한다.

// simModeOn 은 01-state.js 에 둔다 — 시뮬 루프(07)가 이 파일보다 먼저 돌 수 있어서다.

// ── 사이클릭 비퍼 트림(4방향 햇) ──
// 실제 헬기의 사이클릭 햇은 '트림' 이다 — 조금씩 중립을 옮겨 두면 손을 놓아도
// 그 자세로 난다. SIM 모드에서 좌우는 롤, 전후는 피치 트림으로 쓴다.
// 한 번 누르면 뱅크 1° · 피치 0.5°(피치는 1° 가 속도 10kt 라 더 잘게 둔다).
// 0.5초 넘게 누르고 있으면 그때부터 0.1초마다 한 칸씩 이어 간다(조이스틱·
// 화면 버튼·방향키 모두 같다). GSPD 가 걸려 있으면 트림은 GSPD 기준속도를
// 옮긴다(01-state.js startTrimHold).
// 값은 '자세 각도(°)' 로 들고 있다가 조종간 몫으로 바꿔 더한다.
const SIM_TRIM_STEP_ROLL  = 0.5;     // 한 번에 옮기는 뱅크(°)
const SIM_TRIM_STEP_PITCH = 0.5;
const SIM_TRIM_CLICK_PITCH = 0.25; // 피치 4WAY 트림 첫 딸깍(°) — 이어 누르면 SIM_TRIM_STEP_PITCH 씩
const SIM_TRIM_MAX_ROLL  = 30;     // 트림만으로 갈 수 있는 뱅크(°)
const SIM_TRIM_MAX_PITCH = 20;     // 트림만으로 갈 수 있는 기수 자세(°)
let simTrim = { roll: 0, pitch: 0 };   // roll: 오른쪽 + · pitch: 기수 내림 +
function simTrimNudge(dir, rep) {
  // IAS 가 걸려 있으면 전후 트림은 기준 속도를 1kt 씩 옮긴다(앞 = 빠르게)
  if ((dir === 'F' || dir === 'A') && simAfcsPitch()) { simIasStep(dir === 'F' ? 1 : -1); return; }
  // 걸이 'simTrimK' — 기종이 트림 빠르기를 바꾼다(S-92 ATT · SAS — 63g-s92afcs.js · 1 이면 그대로)
  const k = appHookPipe('simTrimK', 1, dir);
  if (dir === 'R') simTrim.roll += SIM_TRIM_STEP_ROLL * k;
  else if (dir === 'L') simTrim.roll -= SIM_TRIM_STEP_ROLL * k;
  // 피치 한 번 딸깍은 그 반(SIM_TRIM_CLICK_PITCH) — 누르고 있어 이어 가는 몫(rep)은 종전대로
  else if (dir === 'F') simTrim.pitch += (rep ? SIM_TRIM_STEP_PITCH : SIM_TRIM_CLICK_PITCH) * k;      // 앞으로 = 기수 내림
  else if (dir === 'A') simTrim.pitch -= (rep ? SIM_TRIM_STEP_PITCH : SIM_TRIM_CLICK_PITCH) * k;
  simTrim.roll = clamp(simTrim.roll, -SIM_TRIM_MAX_ROLL, SIM_TRIM_MAX_ROLL);
  simTrim.pitch = clamp(simTrim.pitch, -SIM_TRIM_MAX_PITCH, SIM_TRIM_MAX_PITCH);
  // 자세는 3초에 15° 로 따라간다(simTrimSlew)
  if (dir === 'R' || dir === 'L') { _simTrimSlewing.roll = true; _simTrimFast.roll = 0; } else { _simTrimSlewing.pitch = true; _simTrimFast.pitch = 0; }
}
function simTrimReset() { simTrim = { roll: 0, pitch: 0 }; simTrimHeld = { roll: null, pitch: null }; _simTrimSlewing = { roll: false, pitch: false }; _simTrimFast = { roll: 0, pitch: 0 }; simTrimAct = { roll: 0, pitch: 0 }; }
// 4방향 트림은 한 번에 튀지 않고 3초에 15°(5°/s)로 옮겨 간다 — simTrim 은 기준(누른 만큼 곧바로),
// 자세에 쓰는 몫(simTrimAct)이 그 기준을 따라간다. 트림 버튼이 아닌 곳(GSPD·IAS 풀기 등)이
// 기준을 바꾸면 곧바로 맞춘다(자세가 튀지 않게 이미 맞춰 넣는 값이다).
const SIM_TRIM_RATE = 5;
let simTrimAct = { roll: 0, pitch: 0 };
let _simTrimSlewing = { roll: false, pitch: false };
// 트림을 놓으면 남은 몫을 0.3초 안에 마저 옮긴다(놓은 뒤 질질 끌며 멈추지 않게)
const SIM_TRIM_FINISH = 0.3;
let _simTrimFast = { roll: 0, pitch: 0 };
function simTrimRelease() {
  for (const k of ['roll', 'pitch']) {
    if (!_simTrimSlewing[k]) continue;
    _simTrimFast[k] = Math.abs(simTrim[k] - simTrimAct[k]) / SIM_TRIM_FINISH;
  }
}
function simTrimSlew(dt) {
  for (const k of ['roll', 'pitch']) {
    const d = simTrim[k] - simTrimAct[k];
    if (!_simTrimSlewing[k] || !d) { simTrimAct[k] = simTrim[k]; _simTrimSlewing[k] = false; continue; }
    simTrimAct[k] += Math.sign(d) * Math.min(Math.abs(d), Math.max(SIM_TRIM_RATE, _simTrimFast[k]) * dt);
    if (simTrimAct[k] === simTrim[k]) { _simTrimSlewing[k] = false; _simTrimFast[k] = 0; }
  }
}
// Against trim — 조종간을 중립 밖으로 쥐고 있는 동안은 그 순간의 트림을 붙잡아 둔다.
// 쥔 채로 트림을 넣으면 기준(트림)만 옮겨 가고 자세는 조종간이 정한다 — 놓으면 넣은 트림 자세만 남는다.
const SIM_TRIM_HOLD_DEAD = 0.03;
let simTrimHeld = { roll: null, pitch: null };
function simTrimEff(k, stick) {
  if (Math.abs(stick) > SIM_TRIM_HOLD_DEAD) {
    if (simTrimHeld[k] === null) simTrimHeld[k] = simTrimAct[k];
    // 쥐고 있는 동안 넣은 트림은 다 따라간 것으로 둔다 — 놓으면 그 자세로 조종간 빠르기대로 간다
    simTrimAct[k] = simTrim[k]; _simTrimSlewing[k] = false;
    return simTrimHeld[k];
  }
  simTrimHeld[k] = null;
  return simTrimAct[k];
}

// ── IAS 상위모드 ──
// 걸면 기수 자세를 '선택 속도(selSpd)를 내는 자세' 로 잡는다 — 자세 하나가 곧 속도이므로
// (PITCH_SPD) 그 자세로 두면 속도가 그 값에 선다. 오르내리는 동안 어긋나는 몫까지 메운다.
// 조종간을 밀고 당기면 그만큼 기수가 벗어나고(조작대로 속도도 바뀐다), 놓으면 IAS 자세로
// 천천히(SIM_IAS_RATE) 돌아와 속도도 선택 속도로 돌아간다.
//   켜기·끄기: FCP 의 IAS 라벨(켜면 지금 속도가 기준) · IAS ▲▼ 는 기준을 1kt 씩 옮기며 켠다
//   전후 트림: 기준 1kt 씩 · FORCE TRIM: 지금 속도를 새 기준으로
// 끄면 그 자세를 트림으로 잡아 두어 자세가 튀지 않는다.
const SIM_IAS_RATE = 5;        // 조종간을 놓았을 때 IAS 자세로 돌아오는 빠르기(°/s)
// Bell 206 은 VNE 130 KIAS(25-b206panel.js B206_LIM.vne) 를 넘겨 고르지 못한다
function simIasMax() { return acIs('cn235') ? 240 : acIs('as565') ? TUNE.as565Perf.vne + 5 : acIs('ka32') ? TUNE.ka32Perf.vne + 5 : acIs('s92') ? TUNE.s92Perf.vne + 5 : acIs('b206') ? B206P.vne : SIM_SPD_MAX; }   // R22 100
function simIasClamp(v) { return Math.max(0, Math.min(simIasMax(), Math.round(v))); }
function simIasEngage() {
  if (!simModeOn) return;
  // GSPD 도 기수 자세를 쓰는 모드다 — IAS 를 걸면 내려놓는다(풀면서 지금 속도를 이어 받는다)
  if (gspdOn) { try { toggleGspd(); } catch (e) { _swallow(e); } }
  simIasOn = true; _iasI = 0;
  selSpd = simIasClamp(S.spd);
}
function simIasRelease() {
  simIasOn = false;
  // 지금 자세를 트림으로 잡아 둔다(조종간이 가운데가 아니면 그 몫은 뺀다)
  const p = -S.pit - simModeAxes().pitch * SIM_PITCH_MAX;
  simTrim.pitch = clamp(p, -SIM_TRIM_MAX_PITCH, SIM_TRIM_MAX_PITCH);
}
function simIasToggle() { afcsCmd(); if (simIasOn) simIasRelease(); else simIasEngage(); }
// 기준 속도를 d(kt)만큼 옮긴다 — 꺼져 있으면 지금 속도에서 켜고 옮긴다
//   IAS 를 걸 수 없는 속도(40kt 아래 — 01-state.js afcsEngageWhy)면 켜지 않고 기준만 고른다(누르면 그 기준으로 건다 — fcpSync 'ias')
//   걸려 있는 IAS 의 기준은 40kt 아래로 내리지 않는다(더 느리게는 IAS 를 풀고 조종간으로)
function simIasStep(d) {
  if (!simModeOn) return;
  if (!simIasOn && afcsEngageWhy('ias')) {
    if (!fcpPre.ias) selSpd = Math.round(simAirspeed());
    fcpPre.ias = true; afcsIasLowHint();
    selSpd = simIasClamp(selSpd + d);
    return;
  }
  if (!simIasOn) simIasEngage();
  selSpd = Math.max(Math.min(afcsIasMin(), selSpd), simIasClamp(selSpd + d));
}
// 선택 속도에 서는 자세 — 아래 simFly 의 '피치 → 속도' 식을 거꾸로 푼다
// (오르내리는 동안에도 같은 자세 — 상승·강하로 어긋나지 않는다).
function simIasPitch(fly) {
  const tgt = clamp(selSpd, 0, SIM_SPD_MAX), p0 = pitchFromSpd(tgt), w = simKuhDynW(false);
  if (!w) { simKuhPitHeld = null; return p0 + simIasFb(tgt, fly); }
  // 흰수리(HUMS 가감속) — 선택 속도의 자세만 잡으면 수십 초가 걸린다. 남은 속도차를 iasTau 초에(많아야 초당 iasAcc kt)
  // 메우는 가감속을 고르고, 그 가감속을 내는 자세를 HUMS 식을 거꾸로 풀어 잡는다(남는 토크 · 오르내림 몫까지).
  const D = KUH_HUMS.dyn, aDes = clamp((tgt - S.spd) / D.iasTau, -D.iasAcc, D.iasAcc);
  return simKuhFlyBase(fly, p0 + (simKuhPitForAcc(aDes) - p0) * w);
}
// 흰수리 — 조종간을 잡고 있는 동안(fly-through)은 잡기 직전의 기준 자세를 그대로 둔다
//   (거꾸로 푼 자세는 남는 토크 · 오르내림을 따라 움직인다 — 그대로 두면 CRHT 가 올린 토크만큼 기수를 들어 조종간 몫을 지운다)
//   놓으면 다시 풀어 초당 SIM_IAS_RATE 로 돌아간다 · AFCS 가 피치 축을 놓으면 지운다(14b-simgnd.js)
let simKuhPitHeld = null;
// 속도 되먹임(TUNE.afcsAc — S-92) — 자세만 잡으면 돌풍 · 손 떨림이 흔든 자세가 그대로 속도가 된다(열린 고리).
//   빠르면(+) · 붙고 있으면(simAcc +) 기수를 든다 · 남는 오차는 천천히 쌓아(조종간을 잡고 있거나 5kt 넘게 벌어졌으면 쌓지 않는다) 지운다
//   가감속은 걸러 쓴다(iasAccTau 초 — 화면 박자가 느려도 되먹임이 덜컥거리지 않게) · iasDb kt · iasAccDb kt/s 안의 작은 차이는 두고 본다
let _iasI = 0, _iasAcc = 0;
function simIasFb(tgt, fly) {
  const kp = simAfcsK('iasKp', 0);
  if (!kp) { _iasI = 0; _iasAcc = 0; return 0; }
  const e = S.spd - tgt, iMax = simAfcsK('iasIMax', 2), dt = _simLastDt;
  if (!fly && Math.abs(e) < 5) _iasI = clamp(_iasI + simAfcsK('iasKi', 0) * e * dt, -iMax, iMax);
  _iasAcc += (simAcc - _iasAcc) * Math.min(1, dt / Math.max(dt, simAfcsK('iasAccTau', 0)));
  const db = (v, d) => (Math.abs(v) <= d ? 0 : v - Math.sign(v) * d);   // 아주 작은 차이는 두고 본다(느린 화면 박자에서 자세가 잘게 떨지 않게)
  return clamp(kp * db(e, simAfcsK('iasDb', 0)) + simAfcsK('iasKd', 0) * db(_iasAcc, simAfcsK('iasAccDb', 0)) + _iasI, -3, 3);
}
function simKuhFlyBase(fly, p) { if (!fly || simKuhPitHeld == null) simKuhPitHeld = p; return simKuhPitHeld; }
// 흰수리 — 가감속 aDes(kt/s)를 내는 자세(°) · HUMS 식(simKuhAcc)을 거꾸로(남는 토크 · 오르내림 몫을 메운다)
function simKuhPitForAcc(aDes) {
  const D = KUH_HUMS.dyn;
  return pitchFromSpd(S.spd) - simKuhPitFor(aDes - D.kq * simKuhDq() + D.kg * (S.vs || 0) / 1000);
}
// 지금 속도를 지키는 트림으로 맞춘다 — GSPD 를 풀었을 때 자세가 튀지 않게
// (조종간을 가운데 두면 그 속도로 계속 난다).
// FORCE TRIM 을 놓을 때 — 누르고 있는 동안 조종간으로 옮겨 놓은 지금 자세(피치·롤)를 새 트림으로 잡는다.
// 놓는 순간 조종간이 아직 밀려 있으면 그 축은 종전 트림을 붙잡아 두었다가(against trim 과 같다)
// 조종간이 가운데로 돌아오면 새 트림 — 곧 놓을 때의 자세 — 만 남는다.
function simFtrRelease() {
  if (!simModeOn || gspdOn || simAfcsPitch()) return;
  const a = simModeAxes();
  // 새 트림 = 놓는 순간의 자세 전체(조종간이 밀려 있는 동안은 종전 트림을 붙잡아 두므로 자세가 튀지 않는다)
  // 블로우 백으로 들린 몫(simBb)은 트림에 넣지 않는다 — 넣으면 놓은 뒤 블로우 백이 그 위에 또 얹혀 2.5° 더 든다
  const out = { roll: S.bnk - (simTf || 0), pitch: -(S.pit - rcPitchOff(rcAxes(a)) - (simBb || 0)) };
  for (const k of ['roll', 'pitch']) {
    const max = k === 'roll' ? SIM_TRIM_MAX_ROLL : SIM_TRIM_MAX_PITCH;
    const stick = k === 'roll' ? a.roll : a.pitch;
    if (k === 'roll' && simAfcsLat()) continue;
    const old = simTrimAct[k];
    simTrim[k] = clamp(Math.round(out[k] * 10) / 10, -max, max);
    simTrimAct[k] = simTrim[k]; _simTrimSlewing[k] = false;
    simTrimHeld[k] = Math.abs(stick) > SIM_TRIM_HOLD_DEAD ? old : null;
  }
}
function simTrimHoldSpeed() {
  const p = -pitchFromSpd(S.spd);
  simTrim = { roll: 0, pitch: clamp(p, -SIM_TRIM_MAX_PITCH, SIM_TRIM_MAX_PITCH) };
  simTrimHeld = { roll: null, pitch: null };
}

// ── GSPD 중의 조종간(fly-through) ──
// GSPD 가 걸려 있으면 자세와 속도는 GSPD 가 맡는다. 조종간을 중립(데드존) 밖으로
// 밀고 있는 축만 조종사가 몬다 — 미는 쪽으로 지상속도가 붙고, 놓으면 GSPD 가
// 기준속도로 되돌린다. 새 속도를 지키려면 FORCE TRIM 을 누른다(그 순간의
// 지상속도가 새 기준이 된다 — forceTrim). 4방향 트림은 기준속도를 옮긴다.
const GSPD_FLY_ACC = 10.5;          // 조종간을 끝까지 밀었을 때의 가감속(kt/s) — 종전 3.5 의 세 배
let _simOnGnd = false;              // 마지막 적분 구간에 땅에 붙어 있었는가
// ── 접지 알림 ──
// 땅(갑판)에 닿는 순간의 강하율로 접지를 가른다 — 오토로테이션 플레어를 익히는 잣대.
// 360fpm(6ft/s) 까지 부드러운 접지 · 600fpm(10ft/s) 까지 단단한 접지 · 그 넘으면 충격 착륙.
const TD_SOFT = 360, TD_HARD = 600;
const TD_QUIET = 100;               // 이보다 살며시 내려앉으면(호버에서 내려놓기) 알리지 않는다
let simLastTouchdown = null;        // 마지막 접지 { vs(fpm, 양수), spd(kt), grade }
// ── 오토로테이션 착지 평가 — 동력 없이(엔진 고장 · IDLE · 고장 훈련) 내려앉으면 ──
// 플레어 시작 높이(전파고도 300ft 아래에서 기수를 5° 넘게 든 첫 순간) · 접지 강하율 · 접지 속도 · 접지 NR 로 판정한다.
//   좋음 — 300fpm 이하 · 15kt 이하 · NR 90% 이상 / 거침 — 600fpm · 25kt 이하 / 그 밖은 손상
const simAuto = { flareAgl: null, nrMin: 100, last: null };
function simAutoTrack(onGnd) {
  if (simEng !== 0 || onGnd) { if (simEng !== 0) { simAuto.flareAgl = null; simAuto.nrMin = 100; } return; }
  let agl = 1000; try { agl = radarAltFt(); } catch (e) { _swallow(e); }
  if (agl < 300) { simAuto.nrMin = Math.min(simAuto.nrMin, simNr); if (simAuto.flareAgl == null && S.pit > 5) simAuto.flareAgl = agl; }
}
function simAutoTouchdown(vs, spd) {
  const v = Math.max(0, -vs), g = Math.max(0, spd), nr = simNr;
  const A = TUNE.autoTd, grade = v <= A.goodFpm && g <= A.goodKt && nr >= A.goodNr ? '좋음' : v <= A.roughFpm && g <= A.roughKt ? '거침' : '손상';
  simAuto.last = { vs: v, spd: g, nr, flare: simAuto.flareAgl, nrMin: simAuto.nrMin, grade };
  const txt = `오토로테이션 착지 — ${grade} · 강하 ${Math.round(v)}fpm · ${Math.round(g)}kt · NR ${Math.round(nr)}% · 플레어 ${simAuto.flareAgl == null ? '없음' : Math.round(simAuto.flareAgl) + 'ft'}`;
  uiToast(txt, grade === '좋음' ? '' : 'err', 6000);
  try { if (typeof fdrNote === 'function') fdrNote(txt, grade === '좋음' ? '' : grade === '거침' ? 'warn' : 'err'); } catch (e) { _swallow(e); }
  appHookRun('simAutoTd', simAuto.last);   // 36h 흰수리 — 활공 속도 · 무동력 NR · 플레어 높이 강평
  simAuto.flareAgl = null; simAuto.nrMin = 100;
}
function simTouchdown(vs, spd) {
  appHookRun('simTouchdown', vs, spd);    // 56-mission LSO — 갑판 요동 한계
  // 물 위(갑판 아님 · 땅 높이 0)에 내려앉으면 — 착수 평가(흰수리 비상 플로트)
  try { if (simDitchCheck(vs, spd)) return; } catch (e) { _swallow(e); }
  if (simEng === 0) { simAutoTouchdown(vs, spd); simLastTouchdown = { vs: Math.max(0, -vs), spd, grade: simAuto.last.grade }; return; }
  const v = Math.max(0, -vs);
  const grade = v <= TD_SOFT ? '부드러운 접지' : v <= TD_HARD ? '단단한 접지' : '충격 착륙';
  simLastTouchdown = { vs: v, spd, grade };
  if (v < TD_QUIET) return;
  uiToast(`접지 ${Math.round(v)}fpm · ${Math.round(Math.max(0, spd))}kt — ${grade}`,
            v > TD_HARD ? 'err' : v > TD_SOFT ? 'warn' : '', 4000);
}
// 조종간 몫 — { lat: 좌우, fwd: 전후 } (-1…1, 중립이면 0). GSPD 가 아니면 null.
function simGspdStick() {
  if (!simModeOn || !gspdOn) return null;
  if (_simOnGnd) return { lat: 0, fwd: 0 };   // 땅 위에서는 미끄러지지 않는다
  const a = simModeAxes();
  return { lat: a.roll, fwd: a.pitch };
}
// 한 축을 조종간 몫만큼 가감속한다(SIM 모드가 낼 수 있는 속도 안에서)
function simGspdFly(v, k, dt, lo, hi) {
  return clamp(v + k * GSPD_FLY_ACC * simHand('acc') * dt, lo, hi);   // S-92 · KA-32 — 무거워 더디다
}
// GSPD 가 지상속도를 옮긴 뒤에 부른다(07-sim.js). 자세는 그 속도를 지키는
// 자세(SIM 자세-속도 식)에 가감속에 드는 기울기(atan a/g)를 얹은 것이다 —
// 앞으로 붙으면 기수가 숙고, 옆으로 붙으면 그쪽으로 기운다. 가감속은
// 운동에너지 ↔ 고도 교환(simKeVs)에도 그대로 쓰인다.
function simGspdAfter(dt, f0, l0, fly) {
  if (!simModeOn || !(dt > 0)) return;
  if (_simOnGnd) {
    // 땅 위에서는 스키드가 잡는다 — 금방 선다
    const k = Math.max(0, 1 - 1.2 * dt);
    gspdActFwd *= k; gspdActLat *= k;
  }
  // 자세를 기울이는 것은 조종사가 조종간으로 미는 몫(fly-through)뿐이다. 4방향 트림으로
  // 기준속도를 1kt 씩 옮길 때 GSPD 가 따라가는 가감속까지 자세에 실으면, 딸깍할
  // 때마다 PFD 와 3D 시점이 그 축으로 흔들린다(AFCS 가 알아서 하는 몫이다).
  const accF = (fly && fly.fwd) ? (gspdActFwd - f0) / dt : 0;
  const accL = (fly && fly.lat) ? (gspdActLat - l0) / dt : 0;
  // 속도가 바뀐 만큼 운동에너지 몫의 상승률도 바로 고친다. simFly 는 이 구간의
  // 속도가 바뀌기 전에 상승률을 써 두었으므로, 여기서 맞추지 않으면 다음 구간에
  // 그 차이가 출력 몫으로 섞여 1~2초 뒤 사라져 버린다.
  const ke0 = simKeVs(_simOnGnd);
  const spd = Math.hypot(gspdActFwd, gspdActLat);
  simAcc = (spd - Math.hypot(f0, l0)) / dt;
  S.spd = spd;                       // 07-sim.js 도 곧 같은 값을 넣는다
  S.vs = Math.max(-SIM_VS_DN_MAX, S.vs + simKeVs(_simOnGnd) - ke0);
  const tilt = a => Math.atan(a * 0.514444 / 9.80665) / D2R;   // kt/s → °
  const pTgt = clamp(pitchFromSpd(gspdActFwd) - tilt(accF), -SIM_PITCH_MAX, SIM_PITCH_MAX);
  const bTgt = clamp(tilt(accL), -SIM_BANK_MAX, SIM_BANK_MAX);
  const dP = pTgt - S.pit, dB = bTgt - S.bnk;
  S.pit += Math.sign(dP) * Math.min(Math.abs(dP), SIM_PITCH_RATE * simHand('pitch') * dt);
  S.bnk += Math.sign(dB) * Math.min(Math.abs(dB), SIM_ROLL_RATE * simHand('roll') * dt);
  bankTarget = S.bnk;
  simLat = gspdActLat;               // 풀었을 때 옆걸음을 그대로 이어 받는다
}
