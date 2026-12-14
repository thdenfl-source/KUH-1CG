// ─────────────────────────────────────────────────────────────
// 14d-simaero.js — SIM 모드 항공역학 보완(14c-simrotor.js 다음 조각)
//
// 14b-simgnd.js simFly 가 한 걸음마다 부른다. 값은 00-params.js TUNE.aero(공통) · TUNE.aeroAc(기종)에 있다.
//   ⑧ 자세 ↔ 속도 — 무게 · 무게중심(01b-state-nav.js pitchAero 를 고친다 · 기종 표는 TUNE.pitchAc)
//   ⑨ AFCS 없이(AP · SAS 꺼짐 · Bell · R22) 나는 장주기 피치 진동 · 속도 안정(빠르면 기수가 든다 · 고속일수록 세고 오래 간다)
//   ⑩ 사이클릭 여유 — 전방은 고속 · 뒤 무게중심에서, 후방(후진 · 배풍)은 앞 무게중심에서 먼저 끝난다
//   ⑪ 하중배수(경사 · 끌어올림) — 모든 기종의 후퇴익 실속 속도가 준다 · PFD 에 G
//   ⑫ 옆미끄럼(β) — 항력 · 토크가 늘고 상반각 효과로 구른다 · 볼
//   ⑬ 로터 관성 — 쌍발 정지 뒤 NR 처짐 빠르기 · 반응 시간 · NR 회복 판정
//   ⑭ NR 이 처지면 꼬리로터가 약해진다(페달 · 토크 반작용 요)
//   ⑮ 자동회전 — 최소 강하 속도 · 최대 활공 속도(맞바람 반영) · 하중으로 오르는 NR
//   ⑰ 지형풍 — 산 · 섬 · 절벽의 풍하측 하강기류 · 기계적 난류 · 풍상측 상승기류
//   AP OFF 무안정 — 흰수리 · S-92 · 팬더(LANE) AP1 · AP2 가 모두 꺼지면(또는 AFCS FAIL) SAS 도 없다 — 자세가 제자리에 서지 않고 벗어나 커진다(TUNE.aeroAc unP · unR)
// 맨 위에는 const · let · function 만 둔다(읽히는 동안 다른 조각을 부르지 않는다).
// ─────────────────────────────────────────────────────────────

function aeroP(k) { const A = TUNE.aeroAc && TUNE.aeroAc[AC_TYPE]; return A && Number.isFinite(A[k]) ? A[k] : TUNE.aero[k]; }
const aero = { cgN: 0, aug: 1, slowT: 9, ph: 0, phv: 0, beta: 0, n: 1, vs0: null, cyc: '', w: 0, wTgt: 0, wApplied: 0, turb: 0, terrT: 9, terrNote: -1e9,
               availOk: true, eng: null, res: null, auto: null, autoT: 9,
               unOn: false, uP: 0, uR: 0, uY: 0, uRefP: 0, uRefR: 0, uNp: 0, uNr: 0, uNy: 0 };
const AERO_CG_DB = 0.6;          // 무게중심이 한계 폭의 가운데 60% 안이면 자세 · 사이클릭 여유는 그대로

// 무게중심 — 앞 한계 −1 · 가운데 0 · 뒤 한계 +1(기종마다 W&B 셈 그대로)
function _aeroCgN(cg, fwd, aft) { return Number.isFinite(cg) && aft > fwd ? (2 * cg - fwd - aft) / (aft - fwd) : 0; }
function aeroCgN() {
  try {
    if (KUH_HUMS && typeof kuhWbCalc === 'function') { const W = kuhWbCalc(); return _aeroCgN(W.long, W.fwd, W.aft); }
    if (acIs('as565') && typeof panWb === 'function') { const W = panWb(); return _aeroCgN(W.cg, PAN_WB.cgFwd, PAN_WB.cgAft); }
    if (typeof acWb === 'function') { const W = acWb(); if (W) return _aeroCgN(W.cg, W.spec.cgFwd, W.spec.cgAft); }
    if (acB206() && typeof b206Cg === 'function') return _aeroCgN(b206Cg(), B206_CG.fwd, B206_CG.aft);
  } catch (e) { _swallow(e); }
  return 0;
}
function _aeroCgX(n) { const a = Math.abs(n); return a <= AERO_CG_DB ? 0 : Math.sign(n) * (a - AERO_CG_DB) / (1 - AERO_CG_DB); }   // 가운데 60% 밖으로 나간 몫(한계에서 1)
// 자세 유지 정도 — 1 자세 유지(AP) · 0.5 SAS 만 · 0 없음(AFCS FAIL · AP 둘 다 OFF · Bell · R22)
function aeroAug() {
  if (acB206()) return 0;
  try { const A = afcsAxes(); if (!A.dc || A.fail || A.apOff) return 0; return A.sas && A.sas[2] ? 0.5 : 1; } catch (e) { _swallow(e); return 1; }
}

// ── 걸음 앞 — 무게중심 · 자세 유지 정도(0.5초마다) · 무게 · 무게중심이 옮기는 자세 ↔ 속도 ──
function aeroPre(dt, onGnd) {
  aero.slowT += dt;
  if (aero.slowT >= 0.5) { aero.slowT = 0; aero.cgN = aeroCgN(); aero.aug = aeroAug(); }
  // ⑧ 뒤 무게중심이면 기수가 든다(Bell 은 14-simmode.js simCgPitch 가 따로) · 무거우면 같은 속도에 원판을 덜 기울인다(기준 무게 ±wtDb 안은 그대로)
  pitchAero.cg = acB206() ? 0 : clamp(_aeroCgX(aero.cgN), -2, 2) * aeroP('cgDeg');
  let w = aeroP('wtRef'); try { w = perfWeightLb(); } catch (e) { _swallow(e); }
  const r = aeroP('wtRef') / Math.max(1000, w), d = aeroP('wtDb');
  pitchAero.kw = clamp(Math.abs(r - 1) <= d ? 1 : r - Math.sign(r - 1) * d, 0.6, 1.6);
  aeroLoadStep(dt, onGnd);
  aeroSlipStep(dt, onGnd);
  aeroTerrStep(dt, onGnd);
  aeroUnaugStep(dt, onGnd);
}

// ── AP OFF 무안정(흰수리 · S-92 · 팬더) — AP1 · AP2(팬더 LANE 1 · 2)는 주 · 예비라 하나만 살아 있어도 AFCS 를 다 쓴다(23-afcs.js afcsAxes) ──
//   둘 다 꺼지면(AP FAST CUT · AFCAU AP1 · AP2 OFF) 또는 AFCS FAIL 이면 자세 유지도 SAS 도 없다:
//   · 조종간을 놓아도 자세가 제자리에 서지 않는다 — '방금 자세(unTau 초 평균)' 에서 벗어난 만큼 더 벗어난다(피치 unP · 롤 unR /s)
//   · 돌풍 · 원판이 만드는 작은 흔들림(unNz °/s)이 씨앗이 되고, 기수도 이리저리 돈다(unYaw °/s)
//   조종사가 조종간 · 페달로 계속 잡아 줘야 한다. AP 를 하나라도 다시 켜면 2초 동안 풀린다.
function aeroUnaugOn(onGnd) {
  if (onGnd || !simModeOn || gspdOn || !(aeroP('unP') > 0)) return false;
  if (acB206()) return true;   // Bell 206 · R22 — AFCS · SAS 가 없다(늘 무안정 · 흰수리 AP OFF 의 20% — 00-params aeroAc)
  try { const A = afcsAxes(); return !!(A.apOff || A.fail); } catch (e) { _swallow(e); return false; }
}
function aeroUnaugStep(dt, onGnd) {
  const on = aero.unOn = aeroUnaugOn(onGnd);
  if (!on) {
    const k = Math.min(1, dt / 2); aero.uP -= aero.uP * k; aero.uR -= aero.uR * k; aero.uY -= aero.uY * k;
    aero.uRefP = S.pit; aero.uRefR = S.bnk; return;
  }
  const kr = Math.min(1, dt / aeroP('unTau')), kn = Math.min(1, dt / 1.5), rnd = () => Math.random() * 2 - 1;
  aero.uNp += (rnd() - aero.uNp) * kn; aero.uNr += (rnd() - aero.uNr) * kn; aero.uNy += (rnd() - aero.uNy) * kn;
  const nz = aeroP('unNz');
  aero.uP = clamp(aero.uP + (aeroP('unP') * (S.pit - aero.uRefP) + nz * aero.uNp) * dt, -12, 12);
  aero.uR = clamp(aero.uR + (aeroP('unR') * (S.bnk - aero.uRefR) + nz * aero.uNr) * dt, -25, 25);
  aero.uY = aeroP('unYaw') * aero.uNy;
  aero.uRefP += (S.pit - aero.uRefP) * kr; aero.uRefR += (S.bnk - aero.uRefR) * kr;
}

// ── ⑩ 사이클릭 여유 ──
// 전방: VNE + cycKt 에서 조종간이 끝난다(뒤 한계 무게중심이면 cycCgKt 만큼 일찍) — 더 숙여도 그보다 빨라지지 않는다
//       (자세는 조종간대로 둔다 — 강하 · 플레어 자세를 막지 않는다).
// 후방(후진 · 배풍 호버): backKt 까지(앞 한계 무게중심이면 backCgKt 만큼 덜) — 그보다 빠르게 뒤로 가지 못해 배풍이 세면 밀린다.
function aeroCycFwdKt() { return simVne() + aeroP('cycKt') - aeroP('cycCgKt') * Math.max(0, _aeroCgX(aero.cgN)); }
function aeroCycBackKt() { return aeroP('backKt') + aeroP('backCgKt') * Math.max(0, -_aeroCgX(aero.cgN)); }
function aeroSpdLim(sTgt, onGnd) {
  if (onGnd) { aero.cyc = ''; return sTgt; }
  const vF = aeroCycFwdKt(), vB = aeroCycBackKt();
  if (sTgt > vF + 0.5) { aero.cyc = 'FWD'; return vF; }
  if (sTgt < vB - 0.5) { aero.cyc = 'AFT'; return vB; }
  aero.cyc = '';
  return sTgt;
}
// 흰수리 HUMS 가감속(14c simKuhAcc)은 자세에서 곧장 가속도를 내어 위 속도 목표를 거치지 않는다 — 가속도에 같은 한계 · 항력을 건다
function aeroAccLim(acc, wK) {
  if (wK > 0) acc -= wK * aeroSlipDragKt() / 3;
  if (aero.cyc === 'FWD') { const d = aeroCycFwdKt() - S.spd; if (d < 0) acc = Math.min(acc, d / 2); }
  if (aero.cyc === 'AFT') { const d = aeroCycBackKt() - S.spd; if (d > 0) acc = Math.max(acc, d / 2); }
  return acc;
}
let _aeroSimT = 0;

// ── ⑨ 장주기 피치 진동(phugoid) · 속도 안정 ──
// 자세 유지(AP)가 없으면 자세가 정한 속도보다 빠를 때 기수가 들고(phK °/kt) 느릴 때 숙는다 — 그 몫(ph)은 곧바로 붙지 않고
// 주기 phT 초 · 감쇠 phZ 로 넘쳤다 돌아오며, 속도 · 고도가 그 자세를 따라 주고받으며 출렁이다가 손을 대지 않으면 천천히 가라앉는다.
// 고속(VNE 의 phHi 넘어)일수록 감쇠가 줄어(phZHi) 오래 가고, 넘은 속도만큼(phHiK °/kt) 기수가 드는 경향이 있다(조종간을 더 밀어야 한다).
// SAS 만 있으면 절반 · 자세 유지(ATT) · IAS · GSPD · 40kt 아래 · 땅 위에서는 없다.
function aeroPhugoid(dt, onGnd) {
  const on = !onGnd && !simAfcsPitch() && !gspdOn && !gspdCoasting && S.spd > 40 && aero.aug < 1;
  if (!on) { const k = Math.min(1, dt / 2); aero.ph -= aero.ph * k; aero.phv -= aero.phv * k; return aero.ph; }
  const vne = Math.max(60, simVne()), P = aeroP('phHi'), hi = clamp((S.spd / vne - P) / (1 - P), 0, 1), free = 1 - aero.aug;
  const w = 2 * Math.PI / aeroP('phT'), z = aeroP('phZ') + (aeroP('phZHi') - aeroP('phZ')) * hi;
  const e = S.spd - spdFromPitch(S.pit - aero.ph);
  const tgt = clamp(free * (aeroP('phK') * e + aeroP('phHiK') * Math.max(0, S.spd - P * vne)), -6, 6);
  aero.phv += (w * w * (tgt - aero.ph) - 2 * z * w * aero.phv) * dt;
  aero.ph += aero.phv * dt;
  return aero.ph;
}

// ── ⑪ 하중배수 — 경사(선회 몫) · 오르내림이 바뀌는 빠르기(끌어올림 · 플레어) ──
function aeroLoadStep(dt, onGnd) {
  if (onGnd || !(dt > 0)) { aero.n += (1 - aero.n) * Math.min(1, dt / 0.3); aero.vs0 = null; return; }
  const b = Math.min(75, Math.abs(S.bnk || 0)) * D2R;
  let n = 1 + (1 / Math.cos(b) - 1) * simTurnFrac();
  const vs = S.vs || 0;
  if (aero.vs0 != null) n += clamp((vs - aero.vs0) / 60 / dt / 32.17, -1, 1.5);
  aero.vs0 = vs;
  aero.n += (n - aero.n) * Math.min(1, dt / 0.3);
}
// 후퇴익 실속 속도 — 하중이 늘면(경사 · 끌어올림) 원판 하중이 늘어 더 낮은 속도에서 실속한다(흰수리는 교범 식 — 14c simRbsIas)
function aeroRbsIas(v) { const x = aero.n - 1.05; return x > 0 ? v * Math.max(0.5, 1 - aeroP('rbsK') * x) : v; }

// ── ⑫ 옆미끄럼 ──
// 앞으로 날며(30kt 위) 페달로 기수를 돌리면 기체는 바로 따라 돌지 않고 옆으로 미끄러진다(β — 기수가 오른쪽이면 +).
// 항력 · 토크가 sin²β 로 늘고, 상반각 효과로 β 쪽으로 구르며, 볼은 반대로 밀린다. 페달을 놓으면 1초 남짓에 바로 선다.
function aeroSlipStep(dt, onGnd) {
  const on = !onGnd && simAirspeed() > 30 && !simAfcsLat();
  const tgt = on ? clamp(simYawRate * aeroP('slipK') * simTurnFrac(), -25, 25) : 0;
  aero.beta += (tgt - aero.beta) * Math.min(1, dt / 1.0);
  if (Math.abs(aero.beta) < 1e-3) aero.beta = 0;
}
function _aeroSin2b() { const s = Math.sin(aero.beta * D2R); return s * s; }
function aeroSlipDragKt() { return Math.max(0, S.spd) * aeroP('slipDrag') * _aeroSin2b(); }
function aeroSlipTq() { const v = simAirspeed() / 100; return aeroP('slipTq') * _aeroSin2b() * v * v; }
function aeroSlipRoll() { return aeroP('slipRoll') * aero.beta; }

// ── ⑬ · ⑭ 로터 관성 · 꼬리로터 ──
function aeroInertia() { return aeroP('inertia'); }
// 꼬리로터 추력은 NR² — trNr(90%) 아래로 처진 만큼 페달이 약하고, 그만큼 주로터 토크의 반작용이 남아 로터 반대쪽으로 돈다
//   (90% 위의 거버너 처짐 · 과피치는 SIM 의 컬렉티브→요 몫이 이미 그린다 · 동축 KA-32 는 없다)
function _aeroNrK() { return clamp((simNr - _simNrGov) / aeroP('trNr'), 0, 1); }
function aeroTrK(onGnd) { if (onGnd) return 1; const k = _aeroNrK(); return k * k; }
function aeroTrYaw(onGnd) {
  if (onGnd || simCoax()) return 0;
  const k = _aeroNrK(), def = Math.max(0, 1 - k * k);
  return def > 0 ? -rotorSign() * aeroP('trYaw') * clamp(S.tq / 100, 0, 1.5) * def : 0;
}
// ⑮ 자동회전 중 하중이 늘면(선회 · 플레어) 유입류가 늘어 NR 이 오른다
function aeroNrLoad(wA) { return wA > 0 ? aeroP('nrLoad') * Math.max(0, aero.n - 1) * wA : 0; }

// 쌍발 정지(엔진이 낼 수 있는 토크가 자동회전 기준 아래로) — 레버를 내리기까지의 반응 시간 · 가장 낮은 NR · 회복 판정
function aeroEngWatch(dt, onGnd, avail, demand) {
  const ok = avail >= AUTO_ENG_TQ;
  if (aero.availOk && !ok && !onGnd && S.running !== false) {
    aero.eng = { t: 0, d0: Math.max(demand, AUTO_LREF + 10), nrMin: simNr, react: null, okT: 0 };
    try { fdrNote('쌍발 출력 상실 — NR 회복 판정 시작', 'warn'); } catch (e) { _swallow(e); }
  }
  aero.availOk = ok;
  const E = aero.eng; if (!E) return;
  if (ok || onGnd) { aero.eng = null; return; }          // 출력이 돌아왔거나 내려앉았다 — 판정하지 않는다
  E.t += dt; E.nrMin = Math.min(E.nrMin, simNr);
  if (E.react == null && demand <= Math.max(AUTO_LREF + 5, E.d0 * 0.5)) E.react = E.t;
  const rec = aeroP('nrRec');
  let done = null;
  if (E.nrMin < rec) done = false;
  else if (E.react != null && simNr >= 95) { E.okT += dt; if (E.okT >= 1) done = true; }
  else { E.okT = 0; if (E.t > 15) done = false; }
  if (done == null) return;
  const lim = aeroP('react');
  aero.res = { ok: done, react: E.react, nrMin: E.nrMin, lim };
  aero.eng = null;
  const rt = E.react == null ? '레버를 내리지 않음' : `반응 ${E.react.toFixed(1)}초(기준 ${lim}초)`;
  const txt = done ? `NR 회복 — ${rt} · 가장 낮은 NR ${Math.round(E.nrMin)}%`
                   : `NR 회복 실패 — ${rt} · 가장 낮은 NR ${Math.round(E.nrMin)}%(회복 한계 ${rec}%)`;
  uiToast(txt, done ? 'ok' : 'err', 5000);
  try { fdrNote(txt, done ? '' : 'err'); } catch (e) { _swallow(e); }
}

// ── ⑮ 자동회전 속도 — 최소 강하(필요 동력이 가장 작은 속도) · 최대 활공(맞바람을 빼고 강하 1ft 에 가장 멀리) ──
function aeroAutoSpd(headKt = 0) {
  const top = Math.max(60, simVne()), k = simWtK();
  let best = null, glide = null;
  for (let v = 20; v <= top; v += 2) {
    const rod = Math.max(1, k * simFpmDn(tqRequiredAt(v, 0)));
    if (!best || rod < best.rod) best = { v, rod };
    const g = (v - headKt) * 101.27 / rod;
    if (!glide || g > glide.g) glide = { v, g };
  }
  return { vMin: best.v, rodMin: Math.round(best.rod), vGlide: glide.v, ratio: Math.max(0, glide.g) };
}
function aeroAutoStep(dt, onGnd) {
  const on = !onGnd && simEngAvail() < AUTO_ENG_TQ;
  if (!on) { aero.auto = null; aero.autoT = 9; return; }
  aero.autoT += dt;
  if (aero.autoT < 1) return;
  aero.autoT = 0;
  let head = 0; try { head = simWindRel(true).fwd; } catch (e) { _swallow(e); }
  aero.auto = aeroAutoSpd(head);
  aero.auto.head = Math.round(head);
}

// ── ⑰ 지형풍 ──
// 바람(8kt 넘게)이 산 · 섬 · 절벽을 넘으면 풍하측에 하강기류와 기계적 난류가, 풍상측 비탈에 상승기류가 생긴다.
// 바람이 오는 쪽 · 가는 쪽 지형(0.25 ~ 2.5NM)을 0.5초마다 읽는다 — 능선이 발밑보다 높을수록(1,000ft 에서 다) ·
// 능선에 가까울수록(능선 높이의 10배 거리 안) · 능선 꼭대기보다 낮을수록 세다. 지형 자료가 없으면(바다 · 아직 안 옴) 없다.
const AERO_UP_NM = [0.25, 0.5, 1, 1.5, 2.5], AERO_DN_NM = [0.25, 0.5, 1];
function _aeroRidge(brg, list, g0) {
  let best = 0, top = -1e9;
  for (const nm of list) {
    const d = nm * NM2M, [la, lo] = llOffM(S.lat, S.lon, d * Math.cos(brg * D2R), d * Math.sin(brg * D2R));
    const h = terrainFtAt(la, lo); if (h == null) continue;
    const R = h - g0; if (R < 150) continue;
    const fd = clamp(1 - nm * 6076 / (10 * R), 0, 1), fh = clamp(1 - (S.alt - h) / R, 0, 1);
    const L = Math.min(1, R / 1000) * fd * fh;
    if (L > best) { best = L; top = h; }
  }
  return { L: best, top };
}
function aeroTerrStep(dt, onGnd) {
  aero.terrT += dt;
  if (aero.terrT >= 0.5) {
    aero.terrT = 0;
    const U = windSpd || 0;
    if (onGnd || !(U >= 8)) { aero.wTgt = 0; aero.turb = 0; aero.lee = 0; }
    else {
      const g0 = simGroundFt(), up = _aeroRidge(windDir, AERO_UP_NM, g0), dn = _aeroRidge(windDir + 180, AERO_DN_NM, g0);
      aero.lee = up.L;
      aero.wTgt = -aeroP('leeFpm') * U * up.L + aeroP('upFpm') * U * dn.L * (1 - up.L);
      aero.turb = aeroP('leeTurb') * U * up.L;
      if (Math.abs(aero.wTgt) > 300 && _aeroSimT - aero.terrNote > 90) {
        aero.terrNote = _aeroSimT;
        uiToast(aero.wTgt < 0 ? `풍하측 하강기류 약 ${Math.round(-aero.wTgt / 50) * 50}fpm · 난류 — 능선 뒤(바람 ${Math.round(U)}kt)`
                              : `풍상측 상승기류 약 ${Math.round(aero.wTgt / 50) * 50}fpm — 비탈 앞(바람 ${Math.round(U)}kt)`, 'warn', 4000);
      }
    }
  }
  const ws = envWsFpm();   // 마이크로버스트 하강기류(14f)
  aero.w += (aero.wTgt + ws - aero.w) * Math.min(1, dt / (ws ? 2 : 3));
  if (onGnd) aero.w = 0;
}

// ── 걸음 뒤 — 시간 · 자동회전 · 쌍발 정지 판정 ──
function aeroPost(dt, onGnd, avail, demand) {
  _aeroSimT += dt;
  aeroAutoStep(dt, onGnd);
  aeroEngWatch(dt, onGnd, avail, demand);
}

// PFD 위쪽 가운데 알림(03b-pfd-draw.js) — G · 자동회전 속도(사이클릭 한계는 알리지 않는다 — 사용자 요청 2026-12 · 속도만 막힌다)
function aeroWarns() {
  const out = [];
  if (!simModeOn) return out;
  if (Math.abs(aero.n - 1) >= 0.2) out.push([`${aero.n.toFixed(1)} G`, aero.n >= 2 || aero.n < 0.5 ? '#ffb000' : '#00e5ff']);
  if (aero.auto) out.push([`MIN ROD ${aero.auto.vMin} · GLIDE ${aero.auto.vGlide} KT`, '#00e5ff']);
  return out.concat(engWarns(), envSimWarns(), typeof obstWarns === 'function' ? obstWarns() : []);   // 장애물(69b-obst.js — 늦게 읽힌다)
}
