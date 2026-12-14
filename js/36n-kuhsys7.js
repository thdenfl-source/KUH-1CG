'use strict';
// ══════════════════════════════════════════════════════
// 36n-kuhsys7.js — 흰수리(KUH-1CG) 계통 7 — 교범 보완 Part C(FLM 1 · 2 · 4장 정상 절차 · 성능 · 지상 운용)
//   ① 시운전 기대값(FLM 2.3.3 · 2.3.4 · 2.5.2 · 2.8.3 · 7.9) — 지상 아이들 NG 약 68%(두 엔진 3% 안) · EOP 23~100 · MGB P 6 이상 ·
//      HYD 2,700~3,200 · EMERG PUMP AUTO / PCD FLY — NR · NP 96~104 · TQ 5% 안 · LOW ROTOR RPM 점멸 뒤 소등 · 1/2 GEN 소등 · NLG LOCK /
//      TRAINING — 미점검 엔진 NP 약 95% · ENG TRAIN HI · NORM 복귀 약 15초 / AFCS PBIT(지상 WOW · APM 자동) / 제자리비행 — 경고 · 주의 ·
//      PFL 없음 · PFD · ISI 일치 · PERF 예상 호버 토크 / 최대 동력 점검(36k-kuhsys4.js kuhEpac — 29.92 · AIR SOUR · ECS · A/I OFF · 80 KIAS)
//      엔진 값(03-pfd.js 걸이 'engParams'): IDLE NG 62 → 68(2번 67.4) · TRNG 엔진 NP 95 · NORM 복귀 15초 · FLY 의 NG 는 IDLE 위
//   ② 저속 속도계(FLM 4.6.1 · 7.15) — 이륙 40 KIAS · 높은 동력 상승 50 KIAS 아래는 하향풍으로 요동(36e 걸이 'kuhIas') ·
//      PFD 는 20 KIAS 아래 숫자를 지운다(03b-pfd-draw.js 걸이 'iasBlank') · 그 구간에서 APM1 · AHRS1 LOCAL FAIL(PFL)이 잠깐 ·
//      ISI 는 오를 때 20 kt 에서 0 → 20 · 내릴 때 18 kt 에서 20 → 0(36c-kuhpanel.js 걸이 'isiIas') · 측방 · 후진 35 kt(36f)
//   ③ FLM 4장 목차(4.1 ~ 4.10)와 이 시뮬레이터에서 쓰는 곳
//   ④ 저온 · 고온 · 해상(FLM 2.11 · 2.2 · 2.7 · 1.1.6 · AWL) — 배터리 · 증기 배출 · 저온 첫 시동 EOP 201 psi 2분 · 5분 안 정상 ·
//      SATCOM 예열(−20°C) · HEELS 난방(36m) · 전이부 환기구 커버(15 · 40°C) · 지상 NGR 87% · 해상 비행 요건
//   ⑤ 압축기 세척 · 헹굼 · 건조 가동(AMM 12-20-06 · CL) — 단계 안내 · 시간 재기
//   ⑥ 지상 운용(FLM 1.6.3 · 1.3.1 · 2.4.1 · 2.7.1 · 1.4.4) — 로터 브레이크(정상 50% 아래 · 긴급 50~70% → 비행 불가 · 70% 이상 금지 ·
//      간격 5 · 15분 · 압력 2,176~2,465 psi · 주기 24시간 · CAS RTR BRK ON) · 후진 지상 활주 금지 · 등이 나온 채 활주(31 cm) ·
//      NOSE WHEEL LOCK(PCD IDLE ↔ FLY 전에 LOCK — 풀려 있으면 PCD 를 줄일 때 기체가 돈다) · 화물실 결박고리 강도
//   🛫 흰수리 계통 7 창(🎬 시나리오 → 🚨 비상절차 · 🔍 찾기)
//   교범에 수치가 없는 것(2번 IDLE NG · PBIT 시간 · 요동 크기 · 저온 EOP 식 · 브레이크 감속 · 돌아가는 각 등)은 K10
//   ※ 교범에 없는 것: 전 속도 IAS → CAS 표 · 고도계 위치오차 도표 · 함상 고박 절차(화물실 결박고리 · 주기 제동 · 전륜 잠금만)
// ══════════════════════════════════════════════════════

(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  kuhLimAdd([
    ['ruNgIdle', '시운전', '지상 아이들 NG', 68, '%', 'FLM 2.3.3', '약 · 두 엔진 차 3% 안'],
    ['ruNgSplit', '시운전', '아이들 NG 두 엔진 차', 3, '%', 'FLM 2.3.3', '안'],
    ['ruEopLo', '시운전', '아이들 EOP 아래', 23, 'psi', 'FLM 2.3.3', '23 ~ 100 psi'],
    ['ruEopHi', '시운전', '아이들 EOP 위', 100, 'psi', 'FLM 2.3.3', ''],
    ['ruMgbP', '시운전', '아이들 MGB P', 6, 'psi', 'FLM 2.3.3', '이상'],
    ['ruHydLo', '시운전', '아이들 HYD P 아래', 2700, 'psi', 'FLM 2.3.3', '2,700 ~ 3,200 psi · 유압 주의 없음 · EMERG PUMP AUTO'],
    ['ruHydHi', '시운전', '아이들 HYD P 위', 3200, 'psi', 'FLM 2.3.3', ''],
    ['ruNrLo', '시운전', 'Runup NR · NP 아래', 96, '%', 'FLM 2.3.4', '100% (96 ~ 104%)'],
    ['ruNrHi', '시운전', 'Runup NR · NP 위', 104, '%', 'FLM 2.3.4', ''],
    ['ruTqSplit', '시운전', 'Runup TQ1 · TQ2 차', 5, '%', 'FLM 2.3.4', '안 — 균등'],
    ['ruTrngNp', '시운전', 'TRAINING — 미점검 엔진 NP', 95, '%', 'FLM 2.3.4 · 2.8.3', '약 · ENG TRAIN HI'],
    ['ruTrngNorm', '시운전', 'TRAINING → NORM 복귀', 15, '초', 'FLM 2.3.4', '약'],
    ['iasNoisy', '속도계', '이륙 — 하향풍 속도 요동', 40, 'KIAS', 'FLM 4.6.1', '미만 · 20 KIAS 아래는 순간 사라짐'],
    ['iasNoisyClb', '속도계', '높은 동력 상승 — 속도 요동', 50, 'KIAS', 'FLM 4.6.1', '미만'],
    ['iasBlank', '속도계', 'PFD 속도 미시현', 20, 'KIAS', 'FLM 4.6.1', '미만 · APM1(2) · AHRS1(2) LOCAL FAIL(PFL) 잠깐'],
    ['isiUp', '속도계', 'ISI 속도 시현(오를 때)', 20, 'kt', 'FLM 7.15', '0 → 20'],
    ['isiDn', '속도계', 'ISI 속도 시현(내릴 때)', 18, 'kt', 'FLM 7.15', '20 → 0'],
    ['battAwl1', '저온', '배터리(−32 ~ −18°C)', 23, 'V', 'AWL', '이상'],
    ['battAwl2', '저온', '배터리(−18 ~ 0°C)', 24, 'V', 'AWL', '이상 · FLM 1.5 는 −18°C 미만 24 V'],
    ['eopCold', '저온', '0°C 이하 첫 시동 EOP', 201, 'psi', 'FLM 2.11', '이상 2분 허용'],
    ['eopColdMin', '저온', '0°C 이하 첫 시동 EOP 높음 허용', 2, '분', 'FLM 2.11', ''],
    ['eopNormMin', '저온', '0°C 이하 첫 시동 EOP 정상 복귀', 5, '분', 'FLM 2.11', '안'],
    ['satcomCold', '저온', 'SATCOM 예열', -20, '°C', 'FLM 2.11', '미만'],
    ['ventCover1', '고온', '전이부 환기구 — 우측 최상단 커버만', 15, '°C', 'AWL 05-20-01', '이상'],
    ['ventCover2', '고온', '전이부 환기구 — 커버 모두 제거', 40, '°C', 'AWL 05-20-01', '이상'],
    ['ngrGnd', '고온', '지상 NGR', 87, '%', 'FLM 2.2', 'Flat pitch NG 90% 넘어도 — 밸브 작동 · 동력 증가 특성 유의'],
    ['seaRafts', '해상', '해상 비행 구명보트', 2, '척', 'FLM 1.1.6', '최대 인원 수용 · 전원 구명조끼 · 1척 이상 근처에 ELT'],
    ['washTgt', '세척', '압축기 세척 — TGT', 125, '°C', 'AMM 12-20-06', '미만'],
    ['washNg', '세척', '압축기 세척 — 모터링 NG', 16, '%', 'AMM 12-20-06', '이상 · AISBV ON'],
    ['washAts', '세척', '시동기(ATS) 연속', 2, '분', 'AMM 12-20-06', '최대'],
    ['washPsi', '세척', '세척액 분사 압력', 40, 'psi', 'AMM 12-20-06', '권장'],
    ['dryHr', '세척', '건조 가동', 2, '시간', 'AMM 12-20-06', '세척 뒤 이내'],
    ['dryMotor', '세척', '건조 — 모터링', 30, '초', 'AMM 12-20-06', ''],
    ['dryNg', '세척', '건조 — NG', 90, '%', 'AMM 12-20-06', '또는 TQ 60%'],
    ['dryTq', '세척', '건조 — TQ', 60, '%', 'AMM 12-20-06', ''],
    ['dryAi', '세척', '건조 — ENG ANTI ICE ON', 2, '분', 'AMM 12-20-06', '이상'],
    ['dryOff', '세척', '건조 — ENG ANTI ICE OFF', 2, '분', 'AMM 12-20-06', ''],
    ['dryCool', '세척', '건조 — NG 90% 이하 냉각', 2, '분', 'AMM 12-20-06', '뒤 정지'],
    ['rbPsiMin', '지상', '로터 브레이크 최소 압력', 2176, 'psi', 'FLM 1.6.3', '150 bar · 제동 하 시동 · 주기'],
    ['rbPsiMax', '지상', '로터 브레이크 최대 작동 압력', 2465, 'psi', 'FLM 1.6.3', '170 bar'],
    ['rbNrNorm', '지상', '로터 브레이크 정상 제동', 50, '%', 'FLM 1.6.3', '엔진 정지 뒤 NR 미만'],
    ['rbNrEmer', '지상', '로터 브레이크 긴급 제동', 70, '%', 'FLM 1.6.3', '50 ~ 70% 미만 — 적용 뒤 비행 불가'],
    ['rbGap1', '지상', '로터 브레이크 1차 → 2차 간격', 5, '분', 'FLM 1.6.3', '이상'],
    ['rbGap2', '지상', '로터 브레이크 2차 이후 간격', 15, '분', 'FLM 1.6.3', '이상'],
    ['rbPark', '지상', '로터 브레이크 주기 유지', 24, '시간', 'FLM 1.6.3', '최소 압력에서 · 더 주기하면 재충전'],
    ['ltClr', '지상', '등이 나온 채 활주 — 지면 이격', 31, 'cm', 'FLM 2.4.1', '이하가 될 수 있다 · 사이클릭 전방압 · 움직임 최소'],
    ['tieCeil', '지상', '화물실 결박고리 — 천정 · 벽면', 3500, 'lb', 'FLM 1.4.4', ''],
    ['tieFloorH', '지상', '화물실 결박고리 — 바닥 수평', 1333, 'lb', 'FLM 1.4.4', ''],
    ['tieFloor45', '지상', '화물실 결박고리 — 바닥 45°', 2000, 'lb', 'FLM 1.4.4', ''],
    ['tieFloorV', '지상', '화물실 결박고리 — 바닥 수직', 2666, 'lb', 'FLM 1.4.4', ''],
  ]);

  // ── 교범에 수치가 없어 바꾸기 쉬운 값(시뮬레이터 가정) ──
  const K10 = {
    ngIdleBase: 62,      // 03-pfd.js engParams 의 아이들 NG(모든 기종 공통 값) — 흰수리는 이만큼 옮긴다
    ngIdle2: 67.4,       // 2번 엔진 아이들 NG(두 엔진이 조금 다르다 — 교범 '약 68% · 3% 안')
    flyNgAdd: 8,         // PCD FLY 의 NG 는 아이들보다 이만큼 위(Flat pitch)
    pbitSec: 20,         // AFCS PBIT(APM 자동) 걸리는 시간
    hovTol: 5,           // 제자리비행 — PERF 예상 토크와의 차(%)
    noiseKt: 6,          // 저속 속도 요동 크기(kt)
    clbVs: 500,          // '높은 동력 상승' — 승강률(fpm)
    clbTq: 80,           // '높은 동력 상승' — 토크(%)
    toAgl: 200,          // '이륙' — 전파고도(ft) 아래
    pflSec: 3,           // 저속 구간에 이만큼 머물면 APM1 LOCAL FAIL
    eopBase: 60,         // 시동 중 EOP 가 이만큼 오르면 저온 몫을 다 더한다
    eopColdK: 6,         // 저온 첫 시동 EOP 더하기 = (−OAT) × 이 값 + eopColdAdd
    eopColdAdd: 40,
    eopTau: 90,          // 저온 EOP 가 줄어드는 시정수(초)
    soakMin: 30,         // 엔진이 이만큼 멎어 있었으면 '첫 시동'(분)
    rbDecel: 8,          // 로터 브레이크 — NR 줄어드는 빠르기(%/초)
    rbPsi: 2300,         // 로터 브레이크 압력 처음 값(psi)
    nwlYaw: 20,          // 전륜이 풀린 채 PCD FLY → IDLE — 기체가 도는 각(°)
    satcomMin: 10,       // SATCOM 예열 시간(분)
    revKt: 1,            // 후진 지상 활주로 보는 속도(kt)
  };
  const _kL = id => kuhLimV(id);
  const _kOv = (id, d) => { try { const v = ovhdGet(id); return v === undefined ? d : v; } catch (e) { return d; } };
  function _kSay(msg, kind) { try { uiToast(msg, kind === undefined ? 'warn' : kind, 5000); } catch (e) { _swallow(e); } try { fdrNote(msg, kind === 'err' ? 'err' : kind === '' ? '' : 'warn'); } catch (e) { _swallow(e); } }
  const _kOat = () => { try { return oatNowC(); } catch (e) { return 15; } };
  const _kSfcOat = () => (Number.isFinite(window._oatSurfaceC) ? window._oatSurfaceC : 15);
  function _kAir() {
    try { if (simModeOn && typeof _simOnGnd !== 'undefined') return !_simOnGnd; } catch (e) { _swallow(e); }
    try { return radarAltFt() >= 5; } catch (e) { return false; }
  }
  const _kP = () => { try { return engParams(); } catch (e) { return null; } };
  const _kSt = n => { try { return typeof simEngSt !== 'undefined' ? simEngSt[n] : 'FLY'; } catch (e) { return 'FLY'; } };
  const _kRun = (P, n) => !!(P && P['e' + n] && P['e' + n].ng > 50);
  const _kCas = () => { try { return pfdMsgs(); } catch (e) { return []; } };
  const _kRa = () => { try { return radarAltFt(); } catch (e) { return 0; } };
  const _kRp = () => { try { return !!_rp.on; } catch (e) { return false; } };
  let _kClock = 0;   // 이 파일의 박자 시계(초 · 시뮬 배속 포함) — 브레이크 간격 · 세척 시간

  // ══════════ ① 시운전(Runup) 기대값 ══════════
  const kuhRu = { lrr: { seen: false, clr: false }, pbit: { st: '', t: 0 }, norm: { 1: 0, 2: 0 }, hov: { tq: 0, n: 0, on: false } };
  function kuhIdleNg(n) { return !KUH_HUMS ? K10.ngIdleBase : n === 1 ? _kL('ruNgIdle') : K10.ngIdle2; }   // 다른 기종은 03-pfd.js 공통 값
  // 엔진 값 — 아이들 NG · TRNG 엔진 NP · NORM 복귀 · 로터 브레이크(강평 다시 보기는 기록 그대로)
  appHook('engParams', P => {
    if (!KUH_HUMS || !P || _kRp()) return P;
    [1, 2].forEach(n => {
      const k = 'e' + n, e = P[k], ph = fadec.e[n] ? fadec.e[n].ph : null;
      if (!e || !(e.ng > 50) || (ph !== 'RUN' && ph !== null)) return;
      const st = _kSt(n), idle = kuhIdleNg(n);
      if (st === 'IDLE' || st === 'TRNG') {
        const q = Object.assign({}, e, { ng: e.ng + idle - K10.ngIdleBase });
        if (st === 'TRNG') q.np = Math.min(P.nr || 0, _kL('ruTrngNp'));
        P[k] = q;
      } else if (st === 'FLY') {
        let ng = Math.max(e.ng, idle + K10.flyNgAdd), np = e.np;
        const r = kuhRu.norm[n];
        if (r > 0) { const f = 1 - r / _kL('ruTrngNorm'), lo = _kL('ruTrngNp'); ng = idle + (ng - idle) * f; np = Math.min(np, lo + (100 - lo) * f); }
        if (ng !== e.ng || np !== e.np) P[k] = Object.assign({}, e, { ng, np });
      }
    });
    if (kuhRb.cap < 1000) {
      P.nr = Math.min(P.nr || 0, kuhRb.cap);
      [1, 2].forEach(n => { const k = 'e' + n; if (P[k] && P[k].np > kuhRb.cap) P[k] = Object.assign({}, P[k], { np: kuhRb.cap }); });
    }
    return P;
  });
  function _kRuStep(dt, P) {
    [1, 2].forEach(n => { if (kuhRu.norm[n] > 0) kuhRu.norm[n] = Math.max(0, kuhRu.norm[n] - dt); });
    const nr = P ? P.nr || 0 : 0, air = _kAir();
    // LOW ROTOR RPM — Runup 중 점멸(NR 76~97%) 뒤 소등
    if (nr < 50) { kuhRu.lrr.seen = false; kuhRu.lrr.clr = false; kuhRu.pbit = { st: '', t: 0 }; }
    else if (!air) {
      let low = false; try { low = simRpmLow(); } catch (e) { _swallow(e); }
      if (low || (nr >= 76 && nr < 97)) { kuhRu.lrr.seen = true; kuhRu.lrr.clr = false; }
      else if (kuhRu.lrr.seen && nr >= 97) kuhRu.lrr.clr = true;
      // AFCS PBIT — 지상(WOW) NR 이 오르면 APM 이 저절로
      if (!kuhRu.pbit.st && nr >= _kL('ruNrLo')) kuhRu.pbit = { st: 'RUN', t: 0 };
    }
    if (kuhRu.pbit.st === 'RUN') { kuhRu.pbit.t += dt; if (kuhRu.pbit.t >= K10.pbitSec) kuhRu.pbit.st = 'PASS'; }
    // 제자리비행 토크 — 떠서(전파고도 30 ft 아래) 10 kt 아래 · 승강 100 fpm 안
    const hov = air && _kRa() < 30 && Math.abs(S.spd || 0) < 10 && Math.abs(S.vs || 0) < 100;
    if (hov) { let tq = 0; try { tq = tqShown(); } catch (e) { _swallow(e); } const H = kuhRu.hov; if (!H.on) { H.tq = tq; H.n = 0; } H.on = true; H.n++; H.tq += (tq - H.tq) / Math.min(H.n, 50); }
    else kuhRu.hov.on = false;
  }
  const _kIn = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
  // 시운전 · 제자리비행 · 최대 동력 점검 — 칸마다 [이름, 기대값, 지금, 맞나(true · false · null=해당 없음)]
  function kuhRunupRows() {
    const P = _kP(), L = _kL, out = [];
    let D = null; try { D = eisData(); } catch (e) { _swallow(e); }
    const cas = _kCas().map(m => m.t), has = t => cas.includes(t);
    const st = { 1: _kSt(1), 2: _kSt(2) }, e = n => (P && P['e' + n]) || { ng: 0, tq: 0, np: 0, tgt: 0 };
    const f = v => (Number.isFinite(v) ? (Math.round(v * 10) / 10).toString() : '—');
    // 지상 아이들
    const idle = [1, 2].filter(n => (st[n] === 'IDLE') && _kRun(P, n));
    const runN = [1, 2].filter(n => _kRun(P, n));
    const hyd = D ? D.hyd : [0, 0], eop = D ? D.eop : [0, 0], mgbP = D ? D.mgb[1] : 0;
    out.push({ k: 'idle', t: '지상 아이들(PCD IDLE · FLM 2.3.3)', rows: [
      ['NG', `약 ${L('ruNgIdle')}%`, idle.length ? idle.map(n => `${n}: ${f(e(n).ng)}`).join(' · ') : 'IDLE 엔진 없음', idle.length ? idle.every(n => Math.abs(e(n).ng - L('ruNgIdle')) <= 2) : null],
      ['NG 두 엔진 차', `${L('ruNgSplit')}% 안`, idle.length === 2 ? f(Math.abs(e(1).ng - e(2).ng)) : '—', idle.length === 2 ? Math.abs(e(1).ng - e(2).ng) <= L('ruNgSplit') : null],
      ['EOP', `${L('ruEopLo')} ~ ${L('ruEopHi')} psi`, runN.length ? runN.map(n => `${n}: ${Math.round(eop[n - 1])}`).join(' · ') : '—', runN.length ? runN.every(n => _kIn(eop[n - 1], L('ruEopLo'), L('ruEopHi'))) : null],
      ['MGB P', `${L('ruMgbP')} psi 이상`, D && D.rot ? `${Math.round(mgbP)}` : '로터 정지', D && D.rot ? mgbP >= L('ruMgbP') : null],
      ['HYD P 1 · 2', `${L('ruHydLo').toLocaleString()} ~ ${L('ruHydHi').toLocaleString()} psi`, `${Math.round(hyd[0])} · ${Math.round(hyd[1])}`, D && D.rot ? hyd.every(h => _kIn(h, L('ruHydLo'), L('ruHydHi'))) : null],
      ['유압 주의 메시지', '없음', cas.filter(t => /HYD/.test(t)).join(' · ') || '없음', !cas.some(t => /HYD/.test(t))],
      ['EMERG PUMP', 'AUTO', String(_kOv('emergPump', 'AUTO')), _kOv('emergPump', 'AUTO') === 'AUTO'],
    ] });
    // Runup — PCD FLY
    const fly = [1, 2].filter(n => st[n] === 'FLY' && _kRun(P, n)), nr = P ? P.nr || 0 : 0;
    out.push({ k: 'fly', t: 'Runup(PCD FLY · FLM 2.3.4)', rows: [
      ['NR', `${L('ruNrLo')} ~ ${L('ruNrHi')}%`, f(nr), fly.length ? _kIn(nr, L('ruNrLo'), L('ruNrHi')) : null],
      ['NP', `${L('ruNrLo')} ~ ${L('ruNrHi')}%`, fly.length ? fly.map(n => `${n}: ${f(e(n).np)}`).join(' · ') : 'FLY 엔진 없음', fly.length ? fly.every(n => _kIn(e(n).np, L('ruNrLo'), L('ruNrHi'))) : null],
      ['TQ1 · TQ2 차', `${L('ruTqSplit')}% 안`, fly.length === 2 ? f(Math.abs(e(1).tq - e(2).tq)) : '—', fly.length === 2 ? Math.abs(e(1).tq - e(2).tq) <= L('ruTqSplit') : null],
      ['LOW ROTOR RPM', '점멸 뒤 소등', kuhRu.lrr.clr ? '점멸 뒤 소등' : kuhRu.lrr.seen ? '시현 중' : has('LOW ROTOR RPM') ? '시현' : '안 봄', kuhRu.lrr.clr ? true : kuhRu.lrr.seen || has('LOW ROTOR RPM') ? false : null],
      ['1 GEN · 2 GEN', '소등', ['1 GEN', '2 GEN'].filter(has).join(' · ') || '소등', !has('1 GEN') && !has('2 GEN')],
      ['NOSE WHEEL LOCK', 'LOCK(NLG LOCK)', `${_kOv('noseLock', 'LOCK')}${has('NLG LOCK') ? ' · NLG LOCK' : ''}`, _kOv('noseLock', 'LOCK') === 'LOCK'],
      ['MGB MAIN P', 'IDLE → FLY 때 잠깐 시현 가능', has('MGB MAIN P') ? '시현' : '없음', null],
    ] });
    // TRAINING
    const tr = [1, 2].filter(n => st[n] === 'TRNG'), mode = (() => { try { return kuhEngMode(); } catch (er) { return 'AEO'; } })();
    const nm = [1, 2].filter(n => kuhRu.norm[n] > 0);
    out.push({ k: 'trng', t: 'TRAINING 점검(FLM 2.3.4)', rows: [
      ['TRNG 엔진(미점검)', '한 엔진', tr.length ? tr.map(n => `ENG${n}`).join(' · ') : '없음', tr.length === 1 ? true : null],
      ['미점검 엔진 NP', `약 ${L('ruTrngNp')}%`, tr.length ? tr.map(n => `${n}: ${f(e(n).np)}`).join(' · ') : '—', tr.length ? tr.every(n => Math.abs(e(n).np - L('ruTrngNp')) <= 2) : null],
      ['ENG TRAIN HI', '시현', mode === 'TRN_HI' ? '시현' : mode === 'TRN_LO' ? 'TRAIN LO' : '—', tr.length ? mode === 'TRN_HI' : null],
      ['NORM 복귀', `약 ${L('ruTrngNorm')}초`, nm.length ? nm.map(n => `ENG${n} ${Math.ceil(kuhRu.norm[n])}초 남음`).join(' · ') : '—', nm.length ? false : null],
    ] });
    // AFCS PBIT
    const pb = kuhRu.pbit;
    let up = false; try { up = !!(hdgSelOn || navApOn || altHoldOn || crhtOn || simIasOn || gspdOn || gsOn || vsModeOn || gaOn || altArmed); } catch (er) { _swallow(er); }
    out.push({ k: 'pbit', t: 'AFCS PBIT(FLM 7.9 · 2.3.4)', rows: [
      ['PBIT(지상 WOW · APM 자동)', 'PASS', pb.st === 'RUN' ? `진행 ${Math.ceil(K10.pbitSec - pb.t)}초` : pb.st || 'NR 오르면 시작', pb.st === 'PASS' ? true : pb.st === 'RUN' ? false : null],
      ['상위모드', '없음(기본 자세 유지 · 빈 상자)', up ? '선택됨' : '없음', !up],
    ] });
    // 제자리비행
    const warn = cas.filter(t => { try { return casLevel(t, '') <= 2; } catch (er) { return false; } });
    let pfl = []; try { pfl = kuhSysMsgs(); } catch (er) { _swallow(er); }
    let shown = S.spd || 0; try { shown = kuhIasShown(S.spd || 0); } catch (er) { _swallow(er); }
    let exp = null; try { const X = perfExt(); exp = _kRa() <= 10 ? X.ige : X.oge; } catch (er) { _swallow(er); }
    const H = kuhRu.hov;
    out.push({ k: 'hover', t: '제자리비행 점검(FLM 2.5.2)', rows: [
      ['경고 · 주의', '없음', warn.join(' · ') || '없음', !warn.length],
      ['System Message(PFL)', '없음', pfl.join(' · ') || '없음', !pfl.length],
      ['PFD · ISI 속도', '일치', `${Math.round(shown)} · ${Math.round(S.spd || 0)} kt`, Math.abs(shown - (S.spd || 0)) <= 5],
      ['호버 토크', exp !== null ? `PERF 예상 ${f(exp)}% ±${K10.hovTol}` : 'PERF 예상', H.on ? f(H.tq) : '호버 아님', H.on && exp !== null ? Math.abs(H.tq - exp) <= K10.hovTol : null],
    ] });
    // 최대 동력 점검(36k EPAC)
    let M = null, last = null, why = '';
    try { M = kuhEpac.max; last = kuhEpac.last; why = kuhEpacWhy(); } catch (er) { _swallow(er); }
    const res = last ? [1, 2].filter(n => last[n]).map(n => `ENG${n} ${last[n].why} · TGT ${last[n].tgt} · NG ${last[n].ng}`).join(' │ ') : '';
    out.push({ k: 'maxpwr', t: '최대 동력 점검(FLM 2.8.3 · CL)', rows: [
      ['조건', '29.92 · AIR SOUR · ECS · ENG A/I OFF · 80 KIAS · 상위모드 해제', _kAir() ? why || '충족' : '공중에서', _kAir() ? !why : null],
      ['다른 엔진 TRAINING', 'TRNG(NP 약 95%)', tr.length ? `ENG${tr[0]}` : '—', M ? tr.length === 1 && tr[0] === 3 - M.n : null],
      ['끝나는 곳', `NR 2% 감소(약 98%) · TGT ${_kL('epacTgt')}±5°C · NG 정체`, M ? `ENG${M.n} ${M.st}${M.res ? ` — ${M.res.why}` : M.why ? ` — ${M.why}` : ''}` : res || '안 함', M && M.st === 'DONE' ? true : M && M.st === 'ABORT' ? false : null],
    ] });
    return out;
  }

  // ══════════ ② 저속 속도계 ══════════
  const kuhIasLo = { zone: '', t: 0, blank: false, pfl: [] };
  // 지금 요동 구간인가 — 'to'(이륙 40 KIAS 아래) · 'clb'(높은 동력 상승 50 KIAS 아래) · ''
  function kuhIasZone(I) {
    if (!KUH_HUMS || !simModeOn || !_kAir()) return '';
    let tq = 0; try { tq = tqShown(); } catch (e) { _swallow(e); }
    if ((S.vs || 0) > K10.clbVs && tq > K10.clbTq && I < _kL('iasNoisyClb')) return 'clb';
    if (_kRa() < K10.toAgl && I < _kL('iasNoisy')) return 'to';
    return '';
  }
  // 요동한 속도(순수 함수 — 검사) — 구간 문턱에 가까울수록 작고 낮을수록 크다
  function kuhIasLow(I, t, zone) {
    if (!zone) return I;
    const lim = zone === 'clb' ? _kL('iasNoisyClb') : _kL('iasNoisy');
    const amp = K10.noiseKt * clamp((lim - I) / (lim / 2), 0.3, 1);
    return Math.max(0, I + amp * (0.6 * Math.sin(2.3 * t) + 0.4 * Math.sin(5.9 * t + 1)));
  }
  appHook('kuhIas', I => { const z = kuhIasZone(I); return z ? kuhIasLow(I, performance.now() / 1000, z) : I; });
  // PFD — 20 KIAS 아래는 숫자를 지운다
  appHook('iasBlank', (b, spd) => b || (KUH_HUMS && spd < _kL('iasBlank')));
  // ISI — 오를 때 20 · 내릴 때 18(히스테리시스)
  function kuhIsiShown(v, on) {
    const up = _kL('isiUp'), dn = _kL('isiDn');
    on = on ? v >= dn : v >= up;
    return [on ? v : 0, on];
  }
  let _kIsiOn = false;
  appHook('isiIas', v => { if (!KUH_HUMS) return v; const r = kuhIsiShown(v, _kIsiOn); _kIsiOn = r[1]; return r[0]; });
  function _kIasStep(dt) {
    let I = S.spd || 0; try { I = kuhIasShown(S.spd || 0); } catch (e) { _swallow(e); }
    let raw = S.spd || 0; try { if (kuhFlm.ias && simModeOn) raw = Math.max(0, S.spd - kuhIasCorr(S.spd, S.vs, S.tq)); } catch (e) { _swallow(e); }
    const z = kuhIasZone(raw), L = kuhIasLo;
    if (z !== L.zone) { L.zone = z; L.t = 0; }
    L.t = z ? L.t + dt : 0;
    L.blank = !!z && I < _kL('iasBlank');
    L.pfl = z && L.t >= K10.pflSec ? (L.blank ? ['APM1 LOCAL FAIL', 'AHRS1 LOCAL FAIL'] : ['APM1 LOCAL FAIL']) : [];
  }
  appHook('kuhPfl', out => { if (KUH_HUMS) kuhIasLo.pfl.forEach(m => { if (!out.includes(m)) out.push(m); }); return out; });

  // ══════════ ③ FLM 4장 목차 ══════════
  const K4_TOC = [
    ['4.1', '개요', '성능 도표 쓰는 법 · 대기 조건(기압고도 · OAT · 밀도고도)', 'CDU PERF Config(고도 · 기온)'],
    ['4.2', '가용 동력', '온도 · 기압고도 · AEO/OEI · 방빙/ECS 별 가용 토크(MTA)', 'PERF MTA · TQ-L(D30M · D10M · MCP · S10M · S2.5M) · 방빙 −14 · 히터 −4'],
    ['4.3', '제자리비행 성능', 'IGE / OGE 요구 토크 · 최대 중량(Go / No-Go)', 'PERF Hover · 시운전 점검 호버 토크'],
    ['4.4', '이륙 · 착륙 · 상승 · 강하', '40 KIAS 가속 · 50 ft 통과 50 KIAS · REFERRED WEIGHT · AEO/OEI 상승률(1/2 · 2/2)', '🛩 흰수리 계통 4 — OEI 상승률 · 이착륙 프로파일'],
    ['4.5', '순항', '기본 형상 · 외부 보조 연료탱크 순항 도표(9.2 — 0 · 4,000 · 8,000 · 12,000 · 14,000 ft)', 'PERF Cruise 스캔 · EAFT'],
    ['4.6', '속도 지시계통 특성', '40 KIAS · 50 KIAS 미만 저속 하향풍 오차', '🌬 저속 속도계 탭 · 7-18 속도 수정(IAS CORR)'],
    ['4.7', '항속거리 · 체공시간', '최대 항속 최적 고도(ISA+28 추세선) · 체공시간', 'PERF MAX END · RANGE(맞바람)'],
    ['4.8', '연료 소모율', '한 엔진(4.8.2) · 두 엔진(4.8.3) 토크/고도별 LB/HR', '연료 흐름(HUMS 맞춤) · PERF 연료 흐름 블리드'],
    ['4.9', '전자 성능 정보', 'CDU PERF(Config · Hover · Cruise · W&B) 입출력 · 예비연료 340 lb 빼고 계산', 'CDU PERF · W/B CALC'],
    ['4.10', '소음 특성', 'KAS Part 36 — 이륙 96.0 · 상공비행 91.7 · 접근 96.5', '자료만(소리 모형 없음)'],
  ];

  // ══════════ ④ 저온 · 고온 · 해상 ══════════
  const kuhEnv = { vent: 'RT', sat: 0, sea: { vest: false, eltNear: true }, seaSaid: false };
  const kuhEop = { 1: { run: null, cold: false, t: 0, over0: 0, off: Infinity, said: false }, 2: { run: null, cold: false, t: 0, over0: 0, off: Infinity, said: false } };
  // 저온 첫 시동 EOP 더하기(psi) — 시동 뒤 t 초
  function kuhEopCold(oat, t) { return oat > 0 ? 0 : ((-oat) * K10.eopColdK + K10.eopColdAdd) * Math.exp(-t / K10.eopTau); }
  function _kEopStep(dt, P) {
    const oat = _kOat();
    [1, 2].forEach(n => {
      const E = kuhEop[n], run = _kRun(P, n);
      if (E.run === null) { E.run = run; return; }       // 처음(앱을 켤 때 · 처음 상태)은 시동으로 보지 않는다
      if (run && !E.run) {
        E.cold = oat <= 0 && E.off >= K10.soakMin * 60; E.t = 0; E.said = false; E.over0 = E.cold ? kuhEopCold(oat, 0) : 0;
        if (E.cold) _kSay(`ENG${n} 저온 첫 시동(${oat.toFixed(0)}°C) — EOP ${_kL('eopCold')} psi 이상 ${_kL('eopColdMin')}분까지 허용 · ${_kL('eopNormMin')}분 안에 정상 범위 확인`, '');
      }
      if (!run) { E.off = E.run ? 0 : E.off + dt; E.cold = false; }
      E.run = run;
      if (!run || !E.cold) return;
      E.t += dt;
      const v = _kEopNow(n);
      if (E.t >= _kL('eopNormMin') * 60 && !E.said) {
        E.said = true;
        if (v > _kL('eopYelHi') || v < _kL('eopYelLo')) _kSay(`ENG${n} EOP ${Math.round(v)} psi — 저온 시동 뒤 ${_kL('eopNormMin')}분 안에 정상 범위로 돌아오지 않음 · 엔진 정지 · 점검`, 'err');
        else E.cold = false;
      }
    });
  }
  function _kEopOver(n) { const E = kuhEop[n]; return E.cold ? E.over0 * Math.exp(-E.t / K10.eopTau) : 0; }
  function _kEopNow(n) { let D = null; try { D = eisData(); } catch (e) { _swallow(e); } return D ? D.eop[n - 1] : 0; }
  appHook('eisData', D => {
    if (!KUH_HUMS || !D || !D.eop || _kRp()) return;
    [1, 2].forEach(n => { const o = _kEopOver(n); if (o > 0 && D.eop[n - 1] > 0) D.eop[n - 1] += o * clamp(D.eop[n - 1] / K10.eopBase, 0, 1); });
  });
  // EOP 200 psi 넘음 — 저온 첫 시동 2분 안은 황색(허용) · 아니면 빨강
  appHook('kuhLimChecks', (out, air) => {
    if (!KUH_HUMS) return out;
    let D = null; try { D = eisData(); } catch (e) { _swallow(e); }
    if (!D) return out;
    [1, 2].forEach(n => {
      const v = D.eop[n - 1], E = kuhEop[n];
      if (!(v > _kL('eopYelHi'))) return;
      const coldOk = E.cold && E.t < _kL('eopColdMin') * 60;
      out.push([`EOP${n}`, `EOP${n}`, Math.round(v), 'psi', v > _kL('eopRedHi') ? (coldOk ? { z: 'yel', allow: _kL('eopColdMin') * 60, lim: `저온 첫 시동 ≥${_kL('eopCold')} psi ${_kL('eopColdMin')}분`, id: 'eopColdMin' } : { z: 'red', allow: 0, lim: `>${_kL('eopRedHi')} psi`, id: 'eopRedHi' }) : null]);
    });
    return out;
  });
  function _kEnvStep(dt) {
    const oat = _kOat();
    let sat = false; try { sat = kuhEquipOn('SATCOM'); } catch (e) { _swallow(e); }
    if (oat < _kL('satcomCold') && sat) kuhEnv.sat += dt; else if (!sat) kuhEnv.sat = 0;
    // 해상 비행 — 물 위로 나가면 한 번 알린다
    let water = false; try { water = _kAir() && typeof simWaterBelow === 'function' && simWaterBelow(); } catch (e) { _swallow(e); }
    if (water && !kuhEnv.seaSaid) { kuhEnv.seaSaid = true; const s = kuhSeaCheck(); if (!s.ok) _kSay(`해상 비행 요건(FLM 1.1.6) — ${s.miss.join(' · ')}`); }
    if (!_kAir()) kuhEnv.seaSaid = false;
  }
  // 해상 비행 요건 — 전원 구명조끼 · 구명보트 2척(최대 인원 수용) · 1척 이상 근처에 ELT
  function kuhSeaCheck() {
    let pob = 6, rafts = 2; try { pob = kuhEg.pob; rafts = kuhEg.raft.length; } catch (e) { _swallow(e); }
    let cap = 15; try { cap = kuhLimV('raftMax'); } catch (e) { _swallow(e); }
    const miss = [];
    if (!kuhEnv.sea.vest) miss.push('전원 구명조끼 착용');
    if (rafts < _kL('seaRafts')) miss.push(`구명보트 ${_kL('seaRafts')}척`);
    if (rafts * cap < pob) miss.push(`보트 수용 ${rafts * cap} < 탑승 ${pob}`);
    if (!kuhEnv.sea.eltNear) miss.push('구명보트 근처 ELT');
    return { ok: !miss.length, miss, pob, rafts, cap };
  }
  // 전이부 환기구 커버 — 지금 외기에 맞는 것
  function kuhVentNeed(oat = _kSfcOat()) { return oat >= _kL('ventCover2') ? 'NONE' : oat >= _kL('ventCover1') ? 'RT' : 'ALL'; }
  const _K10_VENT = { ALL: '모두 장착', RT: '우측 최상단만', NONE: '모두 제거' };
  function kuhEnvRows() {
    const oat = _kOat(), sfc = _kSfcOat(), P = _kP(), out = [];
    let v = 25; try { v = elecState().bat.v; } catch (e) { _swallow(e); }
    let flmV = null; try { flmV = oat < -18 ? kuhLimV('apuBattCold') : null; } catch (e) { _swallow(e); }
    const awlV = oat < -32 ? null : oat < -18 ? _kL('battAwl1') : oat < 0 ? _kL('battAwl2') : null;
    const need = Math.max(flmV || 0, awlV || 0);
    out.push(['배터리', need ? `${need} V 이상(${oat < -18 ? `FLM 1.5 ${flmV} V · AWL ${awlV ?? '—'} V` : `AWL ${awlV} V`})` : '0°C 위 — 따로 없음', `${v.toFixed(1)} V`, need ? v >= need : null]);
    let nl = false; try { nl = [1, 2].some(n => fadec.e[n].fault === 'NOLIGHT'); } catch (e) { _swallow(e); }
    out.push(['시동 증기 배출(0°C 이하)', `NG 증가 뒤 ${kuhLimV('stNoLight')}초 안 TGT 미상승 → PCD OFF → BP1/2 ON → VAPOR VENT ON(배출 확인 뒤 OFF)`, nl ? '무점화 — 증기 배출' : `VAPOR ${_kOv('vapor1', 'OFF')} · ${_kOv('vapor2', 'OFF')}`, nl ? false : null]);
    [1, 2].forEach(n => {
      const E = kuhEop[n];
      out.push([`ENG${n} 저온 첫 시동 EOP`, `≥${_kL('eopCold')} psi ${_kL('eopColdMin')}분 허용 · ${_kL('eopNormMin')}분 안 정상`, E.cold ? `${Math.round(_kEopNow(n))} psi · ${Math.floor(E.t / 60)}분 ${Math.round(E.t % 60)}초` : oat <= 0 ? '첫 시동 아님(데워짐)' : '0°C 위', E.cold ? _kEopNow(n) <= _kL('eopYelHi') : null]);
    });
    const satNeed = oat < _kL('satcomCold'), satOk = !satNeed || kuhEnv.sat >= K10.satcomMin * 60;
    out.push(['SATCOM 예열', satNeed ? `${_kL('satcomCold')}°C 미만 — 예열(${K10.satcomMin}분) 뒤 사용` : '필요 없음', satNeed ? (satOk ? '예열됨' : `${Math.ceil(K10.satcomMin - kuhEnv.sat / 60)}분 남음`) : '—', satNeed ? satOk : null]);
    let H = null; try { H = kuhHeels; } catch (e) { _swallow(e); }
    let hc = -15, hh = 5; try { hc = kuhLimV('heelsCold'); hh = kuhLimV('heelsHeat'); } catch (e) { _swallow(e); }
    out.push(['HEELS 난방', oat < hc ? `${hc}°C 미만 — 난방 ${hh}분 이상 뒤 전원` : '필요 없음', oat < hc && H ? `${Math.floor(H.heat / 60)}분 ${Math.round(H.heat % 60)}초` : '—', oat < hc && H && (H.latch || H.pwr) ? H.heat >= hh * 60 : null]);
    const vn = kuhVentNeed(sfc);
    out.push(['전이부 환기구 커버', `지상 ${sfc.toFixed(0)}°C → ${_K10_VENT[vn]}`, _K10_VENT[kuhEnv.vent], kuhEnv.vent === vn]);
    const ng = [1, 2].filter(n => _kRun(P, n)).map(n => P['e' + n].ng), mx = ng.length ? Math.max(...ng) : 0;
    out.push(['지상 NGR', `${_kL('ngrGnd')}% — Flat pitch NG ${_kL('dryNg')}% 넘어도 밸브 작동 · 동력 증가 유의`, _kAir() ? '공중' : `NG ${mx.toFixed(1)}%`, !_kAir() && mx > _kL('ngrGnd') ? false : null]);
    const sea = kuhSeaCheck();
    out.push(['해상 비행 요건', `구명조끼 · 보트 ${_kL('seaRafts')}척(${sea.rafts * sea.cap}명 ≥ 탑승) · ELT`, sea.ok ? '갖춤' : sea.miss.join(' · '), sea.ok]);
    return out;
  }

  // ══════════ ⑤ 압축기 세척 · 헹굼 · 건조 가동 ══════════
  const K10_WASH = [
    ['cond', `조건 — TGT ${'<'}125°C · ENG ANTI ICE(AISBV) ON`],
    ['spray', '모터링(NG 16% 이상)하며 세척액 분사 — 시동기 2분 한계 · 40 psi 권장'],
    ['done', '끝 — 2시간 안에 건조 가동'],
  ];
  const K10_DRY = [
    ['motor', '모터링 30초'], ['start', '정상 시동'], ['pwr', 'NG 90% 또는 TQ 60%'], ['aiOn', 'ENG ANTI ICE ON 2분 이상'],
    ['aiOff', 'ENG ANTI ICE OFF 2분'], ['cool', 'NG 90% 이하 2분 냉각'], ['stop', '엔진 정지(PCD OFF)'],
  ];
  const kuhWash = { mode: '', n: 1, step: 0, t: 0, ats: 0, due: null, log: [] };
  function kuhWashStart(mode, n) {
    Object.assign(kuhWash, { mode, n: n || kuhWash.n, step: 0, t: 0, ats: 0, log: [] });
    _kSay(`ENG${kuhWash.n} ${mode === 'wash' ? '압축기 세척 · 헹굼' : '건조 가동'} 시작 — 🛫 흰수리 계통 7 창에서 단계 확인`, '');
  }
  function kuhWashNext() {
    const W = kuhWash, S7 = W.mode === 'wash' ? K10_WASH : K10_DRY;
    if (!W.mode) return;
    W.log.push([S7[W.step][1], Math.round(W.t)]);
    W.step++; W.t = 0;
    if (W.step >= S7.length) {
      if (W.mode === 'wash') { W.due = _kClock + _kL('dryHr') * 3600; _kSay(`ENG${W.n} 세척 끝 — ${_kL('dryHr')}시간 안에 건조 가동`, ''); }
      else { W.due = null; _kSay(`ENG${W.n} 건조 가동 끝`, ''); }
      W.mode = ''; W.step = 0;
    }
  }
  function _kWashStep(dt, P) {
    const W = kuhWash;
    if (W.due !== null && _kClock > W.due && !W.dueSaid) { W.dueSaid = true; _kSay(`세척 뒤 ${_kL('dryHr')}시간 — 건조 가동 시간이 지났다`, 'err'); }
    if (!W.mode) return;
    W.t += dt;
    const e = (P && P['e' + W.n]) || { ng: 0, tq: 0, tgt: 0 }, ai = _kOv('engAi' + W.n, 'OFF') === 'ON', L = _kL;
    const id = (W.mode === 'wash' ? K10_WASH : K10_DRY)[W.step][0];
    if (id === 'cond') { if (e.tgt < L('washTgt') && ai && !_kRun(P, W.n)) kuhWashNext(); }
    else if (id === 'done') kuhWashNext();   // 끝 — 건조 기한을 걸고 닫는다
    else if (id === 'spray') { W.ats += dt; if (W.ats > L('washAts') * 60 && !W.atsSaid) { W.atsSaid = true; _kSay(`시동기 ${L('washAts')}분 넘음 — 멈추고 식힌다`, 'err'); } }
    else if (id === 'motor') { if (W.t >= L('dryMotor')) kuhWashNext(); }
    else if (id === 'start') { if (_kRun(P, W.n)) kuhWashNext(); }
    else if (id === 'pwr') { if (e.ng >= L('dryNg') || e.tq >= L('dryTq')) kuhWashNext(); }
    else if (id === 'aiOn') { if (!ai) W.t = 0; else if (W.t >= L('dryAi') * 60) kuhWashNext(); }
    else if (id === 'aiOff') { if (ai) W.t = 0; else if (W.t >= L('dryOff') * 60) kuhWashNext(); }
    else if (id === 'cool') { if (e.ng > L('dryNg')) W.t = 0; else if (W.t >= L('dryCool') * 60) kuhWashNext(); }
    else if (id === 'stop') { if (!_kRun(P, W.n)) kuhWashNext(); }
  }

  // ══════════ ⑥ 지상 운용 ══════════
  const kuhRb = { on: false, cap: Infinity, psi: K10.rbPsi, apps: [], kind: '', noFly: false, park: 0, flySaid: false, airSaid: false, parkSaid: false };
  const kuhGnd = { rev: false, lt: false, log: [] };
  function _kGndLog(msg, kind) { kuhGnd.log.push([Math.round(_kClock), msg]); if (kuhGnd.log.length > 30) kuhGnd.log.shift(); _kSay(msg, kind); }
  function kuhRbSet(on) {
    on = !!on;
    if (on === kuhRb.on) return kuhRb.kind;
    if (!on) { kuhRb.on = false; kuhRb.cap = Infinity; kuhRb.kind = ''; kuhRb.park = 0; _kSay('로터 브레이크 풀림', ''); return ''; }
    const P = _kP(), nr = P ? P.nr || 0 : 0, L = _kL, fly = [1, 2].some(n => _kSt(n) === 'FLY' && _kRun(P, n));
    let why = '', kind = 'PARK';
    if (_kAir()) why = '비행 중 로터 브레이크 — 금지';
    else if (fly && nr > 1) why = '엔진 작동 · 로터 회전 중 사용 — 비상 상황 외 금지';
    else if (nr >= L('rbNrEmer')) why = `NR ${Math.round(nr)}% — ${L('rbNrEmer')}% 이상에서 제동 금지`;
    else if (nr >= L('rbNrNorm')) { kind = 'EMER'; kuhRb.noFly = true; }
    else if (nr > 1) kind = 'NORM';
    if (nr > 1) {
      const A = kuhRb.apps, last = A[A.length - 1], gap = A.length >= 2 ? L('rbGap2') : L('rbGap1');
      if (last !== undefined && _kClock - last < gap * 60 && !why) why = `제동 간격 ${Math.round((_kClock - last) / 60)}분 — ${A.length >= 2 ? '2차 이후' : '1차 → 2차'} ${gap}분 이상`;
      A.push(_kClock);
    }
    Object.assign(kuhRb, { on: true, cap: nr, kind: why ? 'VIOL' : kind, park: 0, flySaid: false, parkSaid: false });
    if (kuhRb.psi < L('rbPsiMin')) _kGndLog(`로터 브레이크 압력 ${kuhRb.psi} psi — 최소 ${L('rbPsiMin')} psi(150 bar) 아래`, 'warn');
    if (why) _kGndLog(`로터 브레이크 — ${why}(FLM 1.6.3)`, 'err');
    else _kSay(kind === 'EMER' ? `로터 브레이크 긴급 제동(NR ${Math.round(nr)}%) — 적용 뒤 비행할 수 없다` : kind === 'NORM' ? `로터 브레이크 정상 제동(NR ${Math.round(nr)}%)` : '로터 브레이크 — 주기 제동', kind === 'EMER' ? 'warn' : '');
    return kuhRb.kind;
  }
  function kuhRbPsi(d) { kuhRb.psi = clamp(kuhRb.psi + d, 1500, 3000); }
  function _kRbStep(dt, P) {
    const R = kuhRb, L = _kL;
    if (R.noFly && _kAir() && !R.airSaid) { R.airSaid = true; _kGndLog('긴급 제동(NR 50~70%) 뒤 비행 — 금지(FLM 1.6.3)', 'err'); }
    if (!R.on) return;
    R.cap = Math.max(0, R.cap - K10.rbDecel * dt);
    try { if (simModeOn && simNr > R.cap) simNr = R.cap; } catch (e) { _swallow(e); }
    if (!R.flySaid && [1, 2].some(n => _kOv('pcd' + n, 'FLY') === 'FLY' && _kRun(P, n))) { R.flySaid = true; _kGndLog('로터 브레이크 걸린 채 PCD FLY — 제동 하 시동은 IDLE 초과 금지(FLM 1.6.3)', 'err'); }
    if ((P ? P.nr || 0 : 0) < 1) {
      R.park += dt;
      if (R.park >= L('rbPark') * 3600 && !R.parkSaid) { R.parkSaid = true; _kSay(`로터 브레이크 주기 ${L('rbPark')}시간 — 더 주기하려면 재충전`, 'warn'); }
    }
  }
  appHook('kuhCasMsgs', out => {
    if (!KUH_HUMS || !kuhRb.on || out.some(m => m.t === 'RTR BRK ON')) return out;
    out.push({ t: 'RTR BRK ON', c: KUH_CAS_COL.C });
    return out;
  });
  function _kGndStep() {
    if (!simModeOn || _kAir()) { kuhGnd.rev = kuhGnd.lt = false; return; }
    const spd = S.spd || 0;
    if (spd < -K10.revKt) { if (!kuhGnd.rev) { kuhGnd.rev = true; _kGndLog('후진 지상 활주 — 금지(FLM 1.3.1)', 'err'); } }
    else if (spd > -0.5) kuhGnd.rev = false;
    let lt = false; try { lt = kgLt.ldgE > 1 || !!kgLt.srch; } catch (e) { _swallow(e); }
    if (Math.abs(spd) > 1 && lt) { if (!kuhGnd.lt) { kuhGnd.lt = true; _kGndLog(`착륙등 · 탐색등이 나온 채 지상 활주 — 지면과 ${_kL('ltClr')} cm 이하가 될 수 있다 · 사이클릭 전방압 · 움직임 최소(FLM 2.4.1)`, 'warn'); } }
    else if (Math.abs(spd) < 0.5 || !lt) kuhGnd.lt = false;
  }
  // PCD IDLE ↔ FLY · TRAINING NORM 복귀
  ovhdOn((id, v, prev) => {
    if (!KUH_HUMS) return;
    const m = /^pcd([12])$/.exec(id);
    if (m && ((prev === 'IDLE' && v === 'FLY') || (prev === 'FLY' && v === 'IDLE')) && !_kAir() && _kOv('noseLock', 'LOCK') !== 'LOCK') {
      const P = _kP(), turn = (P ? P.nr || 0 : 0) > 50;
      _kGndLog(`NOSE WHEEL LOCK 풀린 채 PCD${m[1]} ${prev} → ${v} — Runup · 엔진 정지 전에 LOCK(NLG LOCK · FLM 2.4.1 · 2.7.1)`, 'warn');
      if (v === 'IDLE' && turn && simModeOn) S.hdg = normA((S.hdg || 0) + K10.nwlYaw * (m[1] === '1' ? -1 : 1));
    }
    const t = /^trng([12])$/.exec(id);
    // 실제로 훈련 중이던 엔진만 — 다른 스위치도 올라가 있었거나 한 엔진이 FLY 가 아니면 훈련이 걸리지 않았다(14-simmode.js)
    if (t && prev === 'TRNG' && v === 'NORM' && _kOv('trng' + (3 - t[1]), 'NORM') !== 'TRNG' && [1, 2].every(n => _kOv('pcd' + n, 'FLY') === 'FLY')) {
      const P = _kP();
      if (_kRun(P, 1) && _kRun(P, 2)) kuhRu.norm[+t[1]] = _kL('ruTrngNorm');
    }
  });
  // 화물실 결박고리 — dir: ceil(천정 · 벽면) · floorH(바닥 수평) · floor45 · floorV(바닥 수직)
  const _K10_TIE = { ceil: ['tieCeil', '천정 · 벽면'], floorH: ['tieFloorH', '바닥 수평'], floor45: ['tieFloor45', '바닥 45°'], floorV: ['tieFloorV', '바닥 수직'] };
  function kuhTieCheck(lb, dir) {
    const d = _K10_TIE[dir] || _K10_TIE.floorH, lim = _kL(d[0]);
    return { ok: lb <= lim, lim, name: d[1], margin: lim - lb };
  }
  const kuhTie = { lb: 1000, dir: 'floorH' };

  // ══════════ 박자 ══════════
  let _k10T = 0;
  function kuhSys7Step(dt) {
    if (!KUH_HUMS) return;
    _kClock += dt;
    const P = _kP();
    try { _kRuStep(dt, P); } catch (e) { _swallow(e); }
    try { _kIasStep(dt); } catch (e) { _swallow(e); }
    try { _kEopStep(dt, P); } catch (e) { _swallow(e); }
    try { _kEnvStep(dt); } catch (e) { _swallow(e); }
    try { _kWashStep(dt, P); } catch (e) { _swallow(e); }
    try { _kRbStep(dt, P); } catch (e) { _swallow(e); }
    try { _kGndStep(); } catch (e) { _swallow(e); }
  }
  function kuhSys7Tick(now) {
    const dt = _k10T ? Math.min(1, (now - _k10T) / 1000) : 0; _k10T = now;
    if (dt > 0) kuhSys7Step(dt * (Number(simRate()) || 1));
  }
  if (KUH_HUMS) frameOn('kuhSys7', kuhSys7Tick, 5);
  function kuhSys7Clear() {
    Object.assign(kuhRb, { on: false, cap: Infinity, psi: K10.rbPsi, apps: [], kind: '', noFly: false, park: 0, flySaid: false, airSaid: false, parkSaid: false });
    Object.assign(kuhGnd, { rev: false, lt: false, log: [] });
    Object.assign(kuhWash, { mode: '', step: 0, t: 0, ats: 0, due: null, log: [], dueSaid: false, atsSaid: false });
    kuhRu.lrr = { seen: false, clr: false }; kuhRu.pbit = { st: '', t: 0 }; kuhRu.norm = { 1: 0, 2: 0 }; kuhRu.hov.on = false;
    [1, 2].forEach(n => Object.assign(kuhEop[n], { run: null, cold: false, t: 0, over0: 0, off: Infinity, said: false }));
    Object.assign(kuhIasLo, { zone: '', t: 0, blank: false, pfl: [] });
    kuhEnv.sat = 0; kuhEnv.seaSaid = false;
  }
  function kuhSys7Count() {
    return (kuhRb.on ? 1 : 0) + (kuhRb.noFly ? 1 : 0) + (kuhWash.mode ? 1 : 0) + [1, 2].filter(n => kuhEop[n].cold).length;
  }
  appHook('startStateApply', () => { if (KUH_HUMS) kuhSys7Clear(); });

  // ══════════ 🛫 흰수리 계통 7 창 ══════════
  let _k10Tab = 'ru';
  const _k10Win = appModal('kuhsys7-wrap', {
    cls: 'diag-like', attr: 'k10',
    onClick(v) {
      const [a, b, c] = v.split(':');
      if (a === 'tab') _k10Tab = b;
      else if (a === 'clear') kuhSys7Clear();
      else if (a === 'epac') kuhEpacArm(+b);
      else if (a === 'sys4') kuhSys4Open('hit');
      else if (a === 'vent') kuhEnv.vent = b;
      else if (a === 'sea') kuhEnv.sea[b] = !kuhEnv.sea[b];
      else if (a === 'wash') kuhWashStart(b, +c);
      else if (a === 'washn') kuhWashNext();
      else if (a === 'washx') { kuhWash.mode = ''; kuhWash.step = 0; }
      else if (a === 'rb') kuhRbSet(!kuhRb.on);
      else if (a === 'rbpsi') kuhRbPsi(+b);
      else if (a === 'tie') kuhTie.dir = b;
      else if (a === 'tielb') kuhTie.lb = clamp(kuhTie.lb + +b, 0, 5000);
      _k10Render();
    },
    onOpen: () => { _k10Render(); frameOn('kuhSys7Win', _k10Render, 2); },
    onClose: () => frameOff('kuhSys7Win'),
  });
  function kuhSys7Open(tab) { if (tab) _k10Tab = tab; _k10Win.open(); }
  const _k10B = (act, txt, on, tip) => `<button class="sim-btn${on ? ' on' : ''}" data-k10="${escHtml(act)}"${tip ? ` title="${escHtml(tip)}"` : ''} style="font-size:11px;padding:4px 6px">${escHtml(txt)}</button>`;
  const _k10R = (k, v, c) => `<tr><td>${escHtml(k)}</td><td style="color:${c || 'inherit'}"><b>${v}</b></td></tr>`;
  const _k10Row = h => `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">${h}</div>`;
  const _k10N = t => `<div class="set-note">${t}</div>`;
  const _kG = '#3ad13a', _kAm = '#ffb000', _kRd = '#ff5555';
  const _k10Ok = ok => (ok === true ? `<span style="color:${_kG}">✓</span>` : ok === false ? `<span style="color:${_kAm}">✗</span>` : '<span style="color:#888">—</span>');
  const _k10Tbl = rows => `<table class="kl-tbl"><tr><td></td><td>항목</td><td>기대값</td><td>지금</td></tr>${rows.map(([n, e, a, ok]) => `<tr><td>${_k10Ok(ok)}</td><td>${escHtml(n)}</td><td>${escHtml(e)}</td><td style="color:${ok === false ? _kAm : 'inherit'}"><b>${escHtml(String(a))}</b></td></tr>`).join('')}</table>`;
  function _k10Render() {
    const w = document.getElementById('kuhsys7-wrap'); if (!w || w.style.display !== 'flex') return;
    const tabs = [['ru', '🛫 시운전 점검'], ['ias', '🌬 저속 속도계'], ['toc', '📖 4장 목차'], ['env', '❄ 저온 · 고온 · 해상'], ['wash', '🚿 세척 · 건조'], ['gnd', '🛞 지상 운용']]
      .map(([k, t]) => `<button class="sim-btn${_k10Tab === k ? ' on' : ''}" data-k10="tab:${k}">${t}</button>`).join(' ');
    let body = '';
    if (_k10Tab === 'ru') {
      body = kuhRunupRows().map(s => `<div class="set-note" style="margin-top:6px"><b>${escHtml(s.t)}</b></div>${_k10Tbl(s.rows)}`).join('') +
        _k10Row(_k10B('epac:1', 'ENG1 최대 동력 점검', false) + _k10B('epac:2', 'ENG2 최대 동력 점검', false) + _k10B('epac:0', '점검 취소', false) + _k10B('sys4', '🛩 HIT · EPAC 창', false)) +
        _k10N(`FLM 2.3.3 지상 아이들 — NG 약 ${_kL('ruNgIdle')}%(두 엔진 ${_kL('ruNgSplit')}% 안) · EOP ${_kL('ruEopLo')}~${_kL('ruEopHi')} psi · MGB P ${_kL('ruMgbP')} psi 이상 · HYD ${_kL('ruHydLo').toLocaleString()}~${_kL('ruHydHi').toLocaleString()} psi · 유압 주의 없음 · EMERG PUMP AUTO.
          2.3.4 Runup(PCD FLY) — NR/NP 100%(${_kL('ruNrLo')}~${_kL('ruNrHi')}) · TQ1/TQ2 ${_kL('ruTqSplit')}% 안 · LOW ROTOR RPM 점멸 뒤 소등 · 1/2 GEN 소등 · NOSE WHEEL LOCK – LOCK(NLG LOCK) · IDLE → FLY 때 MGB MAIN P 잠깐 시현 가능 ·
          TRAINING — 미점검 엔진 NP 약 ${_kL('ruTrngNp')}% · ENG TRAIN HI · NORM 복귀 약 ${_kL('ruTrngNorm')}초. 7.9 AFCS PBIT — 지상(WOW)에서 APM 자동 · 상위모드 없으면 기본 자세 유지(빈 상자).
          2.5.2 제자리비행 — 경고 · 주의 · System Message 정상 · PFD · ISI 일치 · CDU Hover/PPC 예상 토크와 견준다. 2.8.3 최대 동력 점검 — 29.92 · AIR SOUR/ECS/ENG ANTI ICE OFF · 80 KIAS · 미점검 엔진 TRNG(NP 약 95%) · 컬렉티브를 올려 NR 2% 감소(약 98%) · TGT ${_kL('epacTgt')}±5°C 또는 NG 정체(저온은 TGT 전에 NG 제한으로 NR 98%).`);
    } else if (_k10Tab === 'ias') {
      let I = S.spd || 0; try { I = kuhIasShown(S.spd || 0); } catch (e) { _swallow(e); }
      const L = kuhIasLo, zn = { to: `이륙 — ${_kL('iasNoisy')} KIAS 미만`, clb: `높은 동력 상승 — ${_kL('iasNoisyClb')} KIAS 미만`, '': '아님' }[L.zone];
      body = `<table class="kl-tbl">${_k10R('SIM 속도 · PFD 지시', `${Math.round(S.spd || 0)} kt · ${I < _kL('iasBlank') ? '— (20 KIAS 미만 미시현)' : Math.round(I) + ' KIAS'}`, I < _kL('iasBlank') ? _kAm : '')}` +
        _k10R('요동 구간', zn, L.zone ? _kAm : _kG) +
        _k10R('ISI 시현', `${_kIsiOn ? '켜짐' : '0'} — 오를 때 ${_kL('isiUp')} kt · 내릴 때 ${_kL('isiDn')} kt`) +
        _k10R('PFL', L.pfl.join(' · ') || '없음', L.pfl.length ? _kAm : _kG) +
        _k10R('측방 · 후진 비행 한계', `${kuhLimV('vSide')} kt(FLM 1.2.4 · 🧾 한계 창)`) + `</table>` +
        _k10N(`FLM 4.6.1 — 이륙 때 ${_kL('iasNoisy')} KIAS 미만은 로터 하향풍으로 속도 지시가 불규칙하게 요동하고 ${_kL('iasBlank')} KIAS 미만 미시현 기준에 따라 순간 사라질 수 있다.
          높은 동력으로 상승할 때 ${_kL('iasNoisyClb')} KIAS 미만도 같다. 이 구간에서 APM1(2) · AHRS1(2) LOCAL FAIL(PFL)이 잠깐 시현될 수 있고 벗어나면 저절로 사라진다.
          7.15 ISI — 오를 때 ${_kL('isiUp')} kt 에서 0 → 20 · 내릴 때 ${_kL('isiDn')} kt 에서 20 → 0. ※ 교범 발췌본에는 전 속도 IAS → CAS 표 · 고도계 위치오차 도표가 없다(CDU Trip/Stat 에 Cal Airspeed · TAS).`);
    } else if (_k10Tab === 'toc') {
      body = `<div style="max-height:52vh;overflow:auto"><table class="kl-tbl"><tr><td>절</td><td>제목</td><td>내용</td><td>이 시뮬레이터</td></tr>${K4_TOC.map(([s, t, c, m]) => `<tr><td>${s}</td><td>${escHtml(t)}</td><td>${escHtml(c)}</td><td>${escHtml(m)}</td></tr>`).join('')}</table></div>` +
        _k10N('FLM 4장 성능 제원 — 4.1 ~ 4.10 · 9.2 보충 성능 도표와 이어진다.');
    } else if (_k10Tab === 'env') {
      body = _k10Tbl(kuhEnvRows()) +
        `<div class="set-note" style="margin-top:6px"><b>전이부 환기구 커버</b></div>` + _k10Row(Object.keys(_K10_VENT).map(k => _k10B(`vent:${k}`, _K10_VENT[k], kuhEnv.vent === k)).join('')) +
        `<div class="set-note" style="margin-top:6px"><b>해상 비행</b></div>` + _k10Row(_k10B('sea:vest', `구명조끼 ${kuhEnv.sea.vest ? '착용' : '안 입음'}`, kuhEnv.sea.vest) + _k10B('sea:eltNear', `ELT ${kuhEnv.sea.eltNear ? '보트 근처' : '없음'}`, kuhEnv.sea.eltNear)) +
        _k10N(`FLM 2.11 저온 — 배터리(−18°C 미만 24 V · AWL −32~−18°C ${_kL('battAwl1')} V · −18~0°C ${_kL('battAwl2')} V) · 0°C 이하 시동은 NG 증가 뒤 ${kuhLimV('stNoLight')}초 안 TGT 가 오르지 않으면 PCD OFF → BP1/2 ON → VAPOR VENT ON(연료 배출 확인 뒤 OFF) ·
          첫 시동 EOP ${_kL('eopCold')} psi 이상 ${_kL('eopColdMin')}분 허용 · ${_kL('eopNormMin')}분 안 정상 · ${_kL('satcomCold')}°C 미만 SATCOM 예열 · −15°C 미만 HEELS 난방 5분 이상 뒤 전원.
          AWL 05-20-01 고온 — ${_kL('ventCover1')}°C 이상 우측 최상단 커버만 · ${_kL('ventCover2')}°C 이상 모두 제거. 2.2 — 외기가 높을 때 Flat pitch NG 90% 를 넘어도 지상 NGR ${_kL('ngrGnd')}% 에 따른 밸브 작동 · 동력 증가 특성 유의.
          1.1.6 해상 — 전원 구명조끼 · 구명보트 ${_kL('seaRafts')}척(최대 인원 수용) · 1척 이상 근처에 ELT.`);
    } else if (_k10Tab === 'wash') {
      const W = kuhWash, S7 = W.mode === 'wash' ? K10_WASH : W.mode === 'dry' ? K10_DRY : [];
      body = `<table class="kl-tbl">${_k10R('지금', W.mode ? `ENG${W.n} ${W.mode === 'wash' ? '세척 · 헹굼' : '건조 가동'} — ${W.step + 1}/${S7.length} ${escHtml(S7[W.step][1])} · ${Math.round(W.t)}초${W.mode === 'wash' && W.step === 1 ? ` · 시동기 ${Math.round(W.ats)}/${_kL('washAts') * 60}초` : ''}` : '안 함', W.mode ? _kAm : '')}` +
        _k10R('건조 가동 기한', W.due !== null ? (_kClock > W.due ? '지남' : `${Math.ceil((W.due - _kClock) / 60)}분 남음`) : '—', W.due !== null && _kClock > W.due ? _kRd : '') +
        (S7.length ? S7.map(([, t], i) => _k10R(`${i + 1}`, escHtml(t), i < W.step ? _kG : i === W.step ? _kAm : '#888')).join('') : '') + `</table>` +
        _k10Row(_k10B('wash:wash:1', 'ENG1 세척', W.mode === 'wash' && W.n === 1) + _k10B('wash:wash:2', 'ENG2 세척', W.mode === 'wash' && W.n === 2) + _k10B('wash:dry:1', 'ENG1 건조', W.mode === 'dry' && W.n === 1) + _k10B('wash:dry:2', 'ENG2 건조', W.mode === 'dry' && W.n === 2) +
          (W.mode ? _k10B('washn', '다음 단계', false) + _k10B('washx', '그만', false) : '')) +
        (W.log.length ? _k10N(`<b>걸린 시간</b> ${W.log.map(([t, s]) => `${escHtml(t)} ${s}초`).join(' · ')}`) : '') +
        _k10N(`AMM 12-20-06 · CL — 세척 · 헹굼: TGT ${_kL('washTgt')}°C 미만 · AISBV(ENG ANTI ICE) ON · NG ${_kL('washNg')}% 이상 모터링하며 분사(시동기 ATS 최대 ${_kL('washAts')}분 · ${_kL('washPsi')} psi 권장).
          ${_kL('dryHr')}시간 안 건조 가동: ${_kL('dryMotor')}초 모터링 → 정상 시동 → NG ${_kL('dryNg')}% 또는 TQ ${_kL('dryTq')}% 에서 ENG ANTI ICE ON ${_kL('dryAi')}분 이상 → OFF ${_kL('dryOff')}분 → NG ${_kL('dryNg')}% 이하 ${_kL('dryCool')}분 냉각 뒤 정지.`);
    } else {
      const Rb = kuhRb, P = _kP(), nr = P ? P.nr || 0 : 0, tc = kuhTieCheck(kuhTie.lb, kuhTie.dir);
      const kn = { PARK: '주기 제동', NORM: '정상 제동', EMER: '긴급 제동 — 비행 불가', VIOL: '금지 조건에서 적용' }[Rb.kind] || '';
      body = `<table class="kl-tbl">${_k10R('로터 브레이크', Rb.on ? `걸림 — ${kn} · NR ${Math.round(nr)}%` : '풀림', Rb.on ? (Rb.kind === 'VIOL' ? _kRd : _kAm) : _kG)}` +
        _k10R('압력', `${Rb.psi} psi(${_kL('rbPsiMin')} ~ ${_kL('rbPsiMax')})`, Rb.psi < _kL('rbPsiMin') || Rb.psi > _kL('rbPsiMax') ? _kRd : _kG) +
        _k10R('제동 횟수 · 마지막', Rb.apps.length ? `${Rb.apps.length}회 · ${Math.round((_kClock - Rb.apps[Rb.apps.length - 1]) / 60)}분 전(다음 ${Rb.apps.length >= 2 ? _kL('rbGap2') : _kL('rbGap1')}분 이상)` : '없음') +
        _k10R('비행', Rb.noFly ? '불가 — 긴급 제동 뒤' : '가능', Rb.noFly ? _kRd : _kG) +
        _k10R('NOSE WHEEL LOCK', String(_kOv('noseLock', 'LOCK')), _kOv('noseLock', 'LOCK') === 'LOCK' ? _kG : _kAm) +
        _k10R('결박고리', `${tc.name} ${kuhTie.lb.toLocaleString()} / ${tc.lim.toLocaleString()} lb`, tc.ok ? _kG : _kRd) + `</table>` +
        _k10Row(_k10B('rb', `로터 브레이크 ${Rb.on ? '풀기' : '걸기'}`, Rb.on) + _k10B('rbpsi:-100', '압력 −100', false) + _k10B('rbpsi:100', '압력 +100', false)) +
        _k10Row(Object.keys(_K10_TIE).map(k => _k10B(`tie:${k}`, _K10_TIE[k][1], kuhTie.dir === k)).join('') + _k10B('tielb:-250', '−250 lb', false) + _k10B('tielb:250', '+250 lb', false)) +
        (kuhGnd.log.length ? `<div class="set-note" style="margin-top:6px"><b>지상 운용 기록</b><br>${kuhGnd.log.slice(-8).map(([t, m]) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} ${escHtml(m)}`).join('<br>')}</div>` : '') +
        _k10N(`FLM 1.6.3 로터 브레이크 — 엔진 작동 · 로터 회전 중 사용 금지(비상 외) · 제동 하 시동은 IDLE 초과 금지(${_kL('rbPsiMin')} psi/150 bar ~ ${_kL('rbPsiMax')} psi/170 bar) · 정상 제동은 엔진 정지 뒤 NR ${_kL('rbNrNorm')}% 미만(1차 → 2차 ${_kL('rbGap1')}분 · 그 뒤 ${_kL('rbGap2')}분 이상) ·
          긴급 제동 NR ${_kL('rbNrNorm')}~${_kL('rbNrEmer')}% 미만 — 적용 뒤 비행할 수 없다 · 주기 제동 최소 압력에서 ${_kL('rbPark')}시간(더 주기하면 재충전). 1.6.2 로터 회전 · 정지 바람 — 정풍 45 · 측풍 30 · 배풍 25 kt(🌀 계통 2).
          1.3.1 · 2.4.1 — 후진 지상 활주 금지 · 착륙등/탐색등이 나온 채 활주하면 지면과 ${_kL('ltClr')} cm 이하가 될 수 있다(사이클릭 전방압 · 움직임 최소). 2.4.1 · 2.7.1 — Runup(PCD FLY) 전 · 엔진 정지(PCD IDLE) 전 NOSE WHEEL LOCK – LOCK(NLG LOCK) — 풀린 채 PCD 를 줄이면 기체가 돌 수 있다 · 활주 · 견인은 필요하면 UNLOCK.
          1.4.4 화물실 결박고리 — 천정 · 벽면 ${_kL('tieCeil').toLocaleString()} · 바닥 수평 ${_kL('tieFloorH').toLocaleString()} · 45° ${_kL('tieFloor45').toLocaleString()} · 수직 ${_kL('tieFloorV').toLocaleString()} lb. ※ 함상 고박(Deck Tie-down) 전용 절차는 교범에 없다 — 결박고리 · 주기 제동 · 전륜 잠금 · AMM 10장 타이다운.`);
    }
    const html = `<div class="set-box diag-box"><div class="set-bar"><b>🛫 흰수리 계통 7 — 시운전 · 저속 속도계 · 4장 · 저온/고온/해상 · 세척 · 지상 운용</b><button class="sim-btn" data-k10="x">✕</button></div>` +
      (KUH_HUMS ? '' : '<div class="set-note">흰수리(KUH-1CG)에서 씁니다.</div>') + `<div style="margin:6px 0;display:flex;flex-wrap:wrap;gap:4px">${tabs}</div>${body}` +
      `<div class="set-row" style="margin-top:8px"><span>넣은 상황 ${kuhSys7Count()}</span><div>${_k10B('clear', '모두 풀기', false)}</div></div></div>`;
    if (w._h !== html) { w._h = html; w.innerHTML = html; }
  }
  appRegister({ kuhSys7Open });
  SCN_EMG.push(['🛫 흰수리 시운전 · 저속 속도계 · 환경 · 지상 운용', 'kuhSys7Open', () => (kuhRb.on ? '로터 브레이크' : kuhWash.mode ? (kuhWash.mode === 'wash' ? '세척' : '건조') : '')]);
  Object.assign(self, { kuhRu, kuhIdleNg, kuhRunupRows, kuhIasLo, kuhIasZone, kuhIasLow, kuhIsiShown, K4_TOC, kuhEnv, kuhEop, kuhEopCold, kuhSeaCheck, kuhVentNeed, kuhEnvRows, kuhWash, kuhWashStart, kuhWashNext, kuhRb, kuhGnd, kuhRbSet, kuhTieCheck, kuhSys7Step, kuhSys7Clear, kuhSys7Open });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
