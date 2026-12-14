'use strict';
// ══════════════════════════════════════════════════════
// 36g-kuhsys2.js — 흰수리(KUH-1CG) 계통 2 — 교범 보완 '20대 주제' 묶음 2(바람 3 · 유압 5 · 전기 6 · 엔진/FADEC 7 · 동력전달 8)
//   ③ 바람 — 로터 시동 · 정지 바람 한계(정풍 45 · 측풍 30 · 배풍 25 kt — FLM 1.6.2) ·
//      강풍 제자리비행 A 영역(FLM 2.12.1 그림 1 — 상대풍 260~295° · 15~35 kt): 좌측 피토가 40 kt 넘게 오감지 → APM 이 HDG 를
//      선회조정으로 바꿔 우측 페달 끝까지 밟아도 기수가 좌로 돈다 · AHRS 패널 ADC 를 2 로 두면 생기지 않는다
//   ⑤ 유압 — 비상 펌프 AUTO(공중 · 1번 주 펌프 압력 저하 → E-PUMP ON · AC-ESS BUS 2) · 12 LPM 이라 조종하는 동안 압력이 처지고
//      멈추면 2초 안에 돌아온다 · 저장조 누출(LDIS 차단 — 1번만 휠 브레이크) · 비상 펌프만 / M/R · T/R ACT → 경사 30° ·
//      두 계통 상실 → 유압 보조 없음(조종 무거움 · 즉시 착륙)
//   ⑥ 전기 — 버스별 장비표(FLM 7.12 표 1 · 2 · SDS 24-61-00) · 버스 전원(18b-sys-cdu.js elecState) · 배터리 단독 80% 약 50분(36-kuhsys.js)
//   ⑦ 엔진 · FADEC(FLM 7.3) — 연소 정지 자동 재점화(NG 50% 아래로 내려가기 전에 안 붙으면 중단 · 지상은 NG 63% 미만 정지 ·
//      PMA 고장이면 점화 전원이 없어 자동 재점화 없음) · 과속 정지 NP 119 / NG 108.5(아래로 오면 재점화 — 되풀이) ·
//      구동축 절단(TQ 0 · NP 과속 → 정지 · 재점화 안 함 · 재시동 금지)
//   ⑧ 동력전달 — MGB 오일 압력(메인 · 비상 · 전체) → MGB MAIN P · EM P · TOT P · 오일 상실 진행 · TOT P 면 75 KIAS ·
//      EMER APU START · LAND AS SOON AS POSSIBLE · 꼬리로터 고장(14-simmode.js simTrFailSet)에 점검표(FLM 3.3.1 · CL) 안내
//   🛠 흰수리 계통 고장 창(🎬 시나리오 → 🚨 비상절차) — 고장 넣기 · ⚡ 전기 버스 · 🌬 바람
//   교범에 수치가 없는 것(재점화에 걸리는 시간 · 압력 처짐 크기 · 오일 상실 빠르기 · A 영역 요 빠르기)은 바꾸기 쉬운 값으로 둔다(K2)
// ══════════════════════════════════════════════════════

// ── 교범 값(📖 교범 한계 표 — 36f-kuhlim.js 와 한 표) ──
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  kuhLimAdd([
    ['windStartHead', '바람', '로터 시동 · 정지 정풍', 45, 'kt', 'FLM 1.6.2', '엔진 동력으로 로터를 돌리거나 세울 때'],
    ['windStartCross', '바람', '로터 시동 · 정지 측풍', 30, 'kt', 'FLM 1.6.2', ''],
    ['windStartTail', '바람', '로터 시동 · 정지 배풍', 25, 'kt', 'FLM 1.6.2', ''],
    ['windHover', '바람', '제자리비행 측풍 · 배풍', 35, 'kt', 'FLM 1.8.3', '속도 칸 측방 · 후진 35 kt 와 같은 감시'],
    ['zoneA0', '바람', 'A 영역 상대풍 방위(시작)', 260, '°', 'FLM 2.12.1 그림 1', '기수 0° · 시계 방향'],
    ['zoneA1', '바람', 'A 영역 상대풍 방위(끝)', 295, '°', 'FLM 2.12.1 그림 1', ''],
    ['zoneAlo', '바람', 'A 영역 풍속(아래)', 15, 'kt', 'FLM 2.12.1', ''],
    ['zoneAhi', '바람', 'A 영역 풍속(위)', 35, 'kt', 'FLM 2.12.1', ''],
    ['zoneAias', '바람', 'A 영역 좌측 피토 오감지', 40, 'kt', 'FLM 2.12.1', 'APM HDG → 선회조정 · 막기: AHRS 패널 ADC 2'],
    ['hydNormLo', '유압', '정상 압력(아래)', 2700, 'psi', 'FLM 7.6', ''],
    ['hydNormHi', '유압', '정상 압력(위)', 3200, 'psi', 'FLM 7.6', ''],
    ['hydEpumpOn', '유압', 'E-PUMP 전환', 2335, 'psi', 'FLM 7.6', '1번 압력이 이 아래로 떨어지기 전에(공중 · AUTO)'],
    ['hydPumpLpm', '유압', '주 펌프 최대 유량', 20, 'LPM', 'FLM 7.6 · AMM 29-20-01', '1번 · 2번 — MGB 뒤 AGB'],
    ['hydEpumpLpm', '유압', '비상 펌프 최대 유량', 12, 'LPM', 'FLM 7.6', 'AC-ESS BUS 2 · 조종 중 압력 처짐'],
    ['hydRecover', '유압', '처짐 회복', 2, '초', 'FLM 7.6', '조종을 멈추면'],
    ['bnkHyd', '유압', '유압 · 연료 결함 시 경사', 30, '°', 'FLM 1.3.1 · 1.3.2.3', '비상 펌프만 · M/R ACT · T/R ACT · 연료 승압펌프 미작동(승압펌프는 아직 감시 안 함)'],
    ['battV', '전기', '배터리', 24, 'V DC', 'SDS 24-31-00', '43 AH 니켈카드뮴'],
    ['battMin', '전기', '배터리 단독 공급', 50, '분', 'SDS 24-00-00 · 24-31-00', '80% 충전 · DC-DIRECT 만(ESS · SEC · NON ESS 차단 — 교범 보완 ⑩)'],
    ['truLowV', '전기', 'DC EMB 저전압(#TRU)', 22, 'V DC', 'FLM 7.12', ''],
    ['npOs', '엔진', '과속 정지 NP', 119, '%', 'FLM 7.3', '넘으면 연료 차단 · 아래로 오면 재점화(구동축 절단이면 안 함)'],
    ['ngOs', '엔진', '과속 정지 NG', 108.5, '%', 'FLM 7.3', ''],
    ['relightNg', '엔진', '자동 재점화 중단 NG', 50, '%', 'FLM 7.3', '이 아래로 내려가기 전에 붙지 않으면 점화 중단'],
    ['gndStopNg', '엔진', '지상 정지 NG', 63, '%', 'FLM 7.3', '지상에서 연소 정지 · 이 아래면 엔진 정지'],
    ['hspTgt', '엔진', 'HSP 지상 시동 TGT', 963, '°C', 'FLM 7.3', '시동 중지'],
    ['fixDrop', '엔진', 'FAIL FIX 실속 높이', 4000, 'ft', 'FLM 7.3 · CL', '고장 고도에서 이만큼 내려오면'],
    ['fixTq', '엔진', 'FAIL FIX 정상 엔진 TQ', 15, '%', 'CL', 'NR 유지 불가면 이 이상 두고 고장 엔진 EMER ENG SHUTDOWN'],
    ['mgbMainP', '동력전달', 'MGB MAIN P', 50, 'psi', 'FLM 3.1 CAS · 3.4 · CL', '메인펌프 이 값 이하 — 자동회전 중 잠깐은 MGB T ≤ 120 °C · P ≥ 6 psi 면 비행 계속'],
    ['mgbEmP', '동력전달', 'MGB EM P(메인 정상)', 32, 'psi', 'FLM 3.1 CAS Rev.006 · SDS 63-40-00 p.7', '메인 50 이상일 때 비상펌프 이 값 이하(예전 CAS 표의 37 은 지웠다)'],
    ['mgbEmPlo', '동력전달', 'MGB EM P(메인 저하)', 14.5, 'psi', 'FLM 3.1 CAS Rev.006 · SDS 63-40-00 p.7', '메인 50 이하일 때 비상펌프 이 값 이하(예전 CAS 표의 15 는 지웠다)'],
    ['mgbTotP', '동력전달', 'MGB TOT P', 6, 'psi', 'FLM 3.1 CAS', '윤활 압력 이 값 이하 — 경고 · POSSIBLE'],
    ['vMgb', '동력전달', 'MGB TOT P 속도', 75, 'KIAS', 'FLM 3.4.2 · CL', 'EMER APU START · LAND AS SOON AS POSSIBLE(무오일 비행 시간은 교범에 없음)'],
    ['vTrDrive', '동력전달', '꼬리로터 추력 상실', 75, 'KIAS', 'FLM 3.3.1 · CL', '이상으로 · AUTOROTATE · 착지 감속 때 PCD OFF'],
    ['trHovPcd', '동력전달', '호버 추력 상실 PCD OFF', 10, 'ft', 'CL', '컬렉티브 감소 · 접지 5~10 ft 전'],
    ['vTrFixed', '동력전달', '페달 고정 접근', 75, 'KIAS', 'CL', '얕은 각도 · 15~20 ft 감속 · 활주 착륙'],
  ]);

  // 교범에 없어 바꾸기 쉬운 값
  const K6 = { truA: 350, apuIceMin: 2 };   // 교범 보완 ⑩ — TRU 정격(A) · APU 단독 방빙 동시 사용(분) — SDS 24-00-00 · CL
  const K2 = {
    relightS: 3,       // EECU 가 연소 정지를 알아채고 점화해 붙기까지(초)
    flameNgRate: 7,    // 연소 정지 뒤 NG 가 떨어지는 빠르기(%/s) — 출력이 낮을수록(NG 낮음) 재점화 전에 50% 아래로
    osNgRate: 3,       // FADEC 과속(NG) 오르는 빠르기(%/s)
    osRelightNg: 100,  // 과속 정지 뒤 이 아래로 오면 다시 점화
    shaftNpRate: 35,   // 구동축 절단 뒤 NP 오르는 빠르기(%/s)
    dipPsi: 900,       // 비상 펌프 혼자일 때 조종 중 압력 처짐 최대(psi)
    dipTau: 0.5,       // 처짐 회복 시정수(초) — 2초면 2% 안
    zoneAYaw: 7,       // A 영역 기수 좌로 도는 최대 빠르기(°/s)
    zoneAGs: 10,       // 제자리비행으로 보는 땅 속도(kt)
    mgbNorm: { main: 65, em: 45, tot: 43 },   // 정상 MGB 오일 압력(psi) — 전체(윤활)는 EIS MGB P
    mgbLoss: { main: 1.3, emDelay: 30, em: 1.1 },   // 오일 상실 — 메인 psi/s · 비상은 30초 뒤부터 psi/s(약 1분에 TOT P)
    // 자동회전 급강하 중 메인 오일압이 잠깐 50 아래로(FLM 3.4 · CL p.66 — 얼마나 내려가는지는 교범에 없다 · 교관 조정값)
    //   무동력(토크 TUNE.kuhFlm.offTq 아래) · 강하율 vs fpm 이하면 메인 psi 만큼 처진다 — 비상 · 전체 압력은 그대로라 TOT P 는 뜨지 않는다
    mgbAutoDip: { vs: -1500, psi: 18 },
  };
  const _k2Ov = (id, d) => { try { const v = ovhdGet(id); return v === undefined ? d : v; } catch (e) { return d; } };
  function _air() {
    try { if (simModeOn && typeof _simOnGnd !== 'undefined') return !_simOnGnd; } catch (e) { _swallow(e); }
    try { return radarAltFt() >= 5; } catch (e) { return false; }
  }
  function _P() { try { return engParams(); } catch (e) { return null; } }
  function _ias() { try { return Math.max(0, S.spd || 0); } catch (e) { return 0; } }
  function _k2Say(msg, kind) { try { uiToast(msg, kind === undefined ? 'warn' : kind, 5000); } catch (e) { _swallow(e); } try { fdrNote(msg, kind === 'err' ? 'err' : kind === '' ? '' : 'warn'); } catch (e) { _swallow(e); } }
  function _apply() { try { if (typeof simEngApply === 'function') simEngApply(true); } catch (e) { _swallow(e); } }

  // ══════════ ③ 바람 ══════════
  // 상대풍 — rel 0° 정풍 · 90° 오른쪽 · 270° 왼쪽에서 · 정풍 · 배풍 · 측풍 성분(kt)
  function kuhWindRel() {
    const kt = Math.max(0, +windSpd || 0), rel = normA((+windDir || 0) - (S.hdg || 0)), r = rel * Math.PI / 180;
    const c = Math.cos(r);
    return { rel, kt, head: Math.max(0, kt * c), tail: Math.max(0, -kt * c), cross: Math.abs(kt * Math.sin(r)) };
  }
  // 땅에 대한 속도(kt) — SIM 의 S.spd · simLat 은 대기속도(GSPD 중에는 땅 속도)
  function _gsKt() {
    try {
      if (typeof gspdOn !== 'undefined' && (gspdOn || gspdCoasting)) return Math.hypot(gspdActFwd, gspdActLat);
      const w = typeof simWindRel === 'function' ? simWindRel(true) : { fwd: 0, lat: 0 };
      return Math.hypot((S.spd || 0) - w.fwd, (typeof simLat === 'number' ? simLat : 0) - w.lat);
    } catch (e) { return 99; }
  }
  // 로터 시동 · 정지 바람 — 넘는 성분 [id, 이름, 값] 또는 null
  function kuhRotorWindOver(W = kuhWindRel()) {
    const L = kuhLimV;
    if (W.head > L('windStartHead')) return ['windStartHead', '정풍', W.head];
    if (W.cross > L('windStartCross')) return ['windStartCross', '측풍', W.cross];
    if (W.tail > L('windStartTail')) return ['windStartTail', '배풍', W.tail];
    return null;
  }
  // 강풍 A 영역 — 들었나(inZone) · 제자리비행인가 · ADC 2 인가 · 오감지가 일어나나(on)
  const zoneA = { on: false, yaw: 0, said: false };
  function kuhZoneA() {
    const W = kuhWindRel(), L = kuhLimV;
    const inZone = W.rel >= L('zoneA0') && W.rel <= L('zoneA1') && W.kt >= L('zoneAlo') && W.kt <= L('zoneAhi');
    const adc2 = _k2Ov('adcSel', 'N') === '2', hover = _air() && _gsKt() < K2.zoneAGs;
    return { W, inZone, adc2, hover, on: !!KUH_HUMS && inZone && hover && !adc2 };
  }
  // 좌측 피토(ADC 1) 오감지 — 화면 속도(PFD · 36e kuhIasShown)도 ADC 1 을 쓰는 동안은 40 kt 넘게
  appHook('kuhIas', I => zoneA.on ? Math.max(I, kuhLimV('zoneAias') + Math.max(0, windSpd - kuhLimV('zoneAlo')) * 0.4) : I);
  function _zoneAStep(dt) {
    const Z = kuhZoneA(), was = zoneA.on;
    zoneA.on = Z.on;
    if (Z.on && !was && !zoneA.said) {
      zoneA.said = true;
      _k2Say(`강풍 A 영역(상대풍 ${Z.W.rel.toFixed(0)}° · ${Z.W.kt.toFixed(0)} kt) — 좌측 피토 오감지 40 kt↑ · APM HDG → 선회조정 · 기수가 좌로: AHRS 패널 ADC 2 선택(FLM 2.12.1)`, 'err');
    }
    if (!Z.inZone) zoneA.said = false;
    // 기수가 좌로 — APM 이 걸려 있을 때(SIM). 우측 페달은 조금만 맞선다(교범: 최대 우측 페달에도 돈다)
    let apm = false;
    try { const A = afcsAxes(); apm = !A.apOff && !A.fail; } catch (e) { _swallow(e); }
    let tgt = 0;
    if (Z.on && apm && simModeOn) {
      let ped = 0; try { if (typeof simModeAxes === 'function') ped = Math.max(0, simModeAxes().yaw || 0); } catch (e) { _swallow(e); }
      tgt = -K2.zoneAYaw * clamp((Z.W.kt - 10) / 15, 0.4, 1) * (1 - 0.4 * Math.min(1, ped));
    }
    zoneA.yaw += (tgt - zoneA.yaw) * Math.min(1, dt / 1.5);
    if (Math.abs(zoneA.yaw) > 0.05) { S.hdg = normA(S.hdg + zoneA.yaw * dt); selHdg = ((Math.round(hdgInd()) + 359) % 360) + 1; }
  }

  // ══════════ ⑤ 유압 ══════════
  // AUTO — 공중에서 1번 주 펌프 압력이 떨어지면(2,335 psi 아래로 가기 전에) E-PUMP 가 저절로(18b-sys-cdu.js hydEmerPump · AC 가 있어야)
  appHook('hydEmerAuto', v => v || (!!KUH_HUMS && _air() && kuhCasFltOn('1 HYD PUMP')));
  const hydDip = { v: 0, prev: null };
  // 저장조 누출(LDIS 가 그 계통을 막는다) · 비상 펌프 혼자 1번을 맡으면 조종하는 동안 처진다
  appHook('hydPsi', (h, rot, emer) => {
    if (!KUH_HUMS) return h;
    if (kuhCasFltOn('1 RSVR LOW')) h[1] = 0;
    if (kuhCasFltOn('2 RSVR LOW')) h[2] = 0;
    if (emer && h[1] > 0 && (!rot || kuhCasFltOn('1 HYD PUMP'))) h[1] = Math.max(0, Math.round(h[1] - hydDip.v));
    return h;
  });
  function _hydDipStep(dt) {
    let a = null;
    try { if (typeof simModeAxes === 'function') a = simModeAxes(); } catch (e) { _swallow(e); }
    const p = hydDip.prev; hydDip.prev = a;
    let rate = 0;
    if (a && p && dt > 0) rate = ['roll', 'pitch', 'yaw', 'coll'].reduce((s, k) => s + Math.abs((a[k] || 0) - (p[k] || 0)), 0) / dt;   // 축/초
    const tgt = Math.min(K2.dipPsi, rate * 450);
    hydDip.v = tgt > hydDip.v ? hydDip.v + (tgt - hydDip.v) * Math.min(1, dt / 0.15) : hydDip.v * Math.exp(-dt / K2.dipTau);
  }
  const _HYD_LOW = 1500;
  // 경사 30° 로 묶이는 까닭('' 면 없음 · 공중에서만)
  function kuhHydWhy() {
    if (!KUH_HUMS || !_air()) return '';
    let H = { 1: 3000, 2: 3000 }; try { H = hydPsi(); } catch (e) { _swallow(e); }
    if (H[1] < _HYD_LOW && H[2] < _HYD_LOW) return '두 유압 계통 상실';
    if (hydEmerPump() && H[2] < _HYD_LOW) return '비상 펌프만';
    return ['1 M/R ACT', '2 M/R ACT', '1 T/R ACT', '2 T/R ACT'].find(t => kuhCasFltOn(t)) || '';
  }
  // 두 계통을 다 잃으면 유압 보조가 없다 — 조종이 무겁고 굼뜨다(Bell HYD BOOST 끔과 같은 몫)
  //   (조종 한 걸음마다 불리므로 0.1초 걸음이 셈해 둔 hydSt.why 를 쓴다)
  const hydSt = { why: '', ep: false, rsvr1: false };
  appHook('simHydK', k => (KUH_HUMS && hydSt.why === '두 유압 계통 상실') ? Math.min(k, TUNE.hydOffK) : k);
  function _hydNote() {
    const why = kuhHydWhy(), ep = (() => { try { return hydEmerPump(); } catch (e) { return false; } })(), r1 = kuhCasFltOn('1 RSVR LOW');
    if (ep && !hydSt.ep && _k2Ov('emergPump', 'AUTO') === 'AUTO') _k2Say('E-PUMP 저절로 켜짐 — 1번 주 펌프 압력 저하(AC-ESS BUS 2)', '');
    if (why && why !== hydSt.why) {
      _k2Say(why === '두 유압 계통 상실' ? '두 유압 계통 상실 — 유압 보조 없음(조종 계통 고장): 즉시 착륙'
        : `${why} — 조종간을 부드럽게 · 경사 ${kuhLimV('bnkHyd')}° 이내 · LAND AS SOON AS POSSIBLE`, 'err');
    }
    if (r1 && !hydSt.rsvr1) _k2Say('1 RSVR LOW — LDIS 가 1번 계통을 막았다 · 휠 브레이크 없음(주기 브레이크로 멈춘다)', 'err');
    Object.assign(hydSt, { why, ep, rsvr1: r1 });
  }

  // ══════════ ⑥ 전기 — 버스별 장비 ══════════
  // [id, 버스, 공급 경로, 장비] — FLM 7.12 표 1 · 2 · SDS 24-00-00 · 24-61-00 · CL p.73~75(요약서)
  //   부하 차단(교범 보완 ⑩): APU GEN 단독 → AC-NON ESS · DC-NON ESS 차단(로터 제빙은 TEST 만 · 방빙 동시 2분) ·
  //   모든 AC 발전기(GEN1 · GEN2 · APU) 또는 TRU 둘 고장(배터리 단독) → AC 전부 · DC-ESS · DC-SEC · DC-NON ESS 차단 — DC-DIRECT 만 끝까지(배터리 80% 로 약 50분)
  const KUH_BUS = [
    ['acEss1', 'AC-ESSENTIAL BUS 1', 'AC Primary Bus 1', ['INTK HTR 1', 'WSHLD HTR 1', 'WIRECUTR HTR 1', 'PITOT HTR 1', 'AUX PUMP LH1/RH2', 'AIR CON', 'ICE DET']],
    ['acEss2', 'AC-ESSENTIAL BUS 2', 'AC Primary Bus 2', ['HYD EPUMP', 'INTK HTR 2', 'WSHLD HTR 2', 'WIRECUTR HTR 2', 'PITOT HTR 2', 'HOIST', 'ECS FAN', 'AUX PUMP LH2/RH1', 'ICE DET']],
    ['acNess', 'AC-NON ESSENTIAL BUS', 'AC Primary Bus 2 — APU 단독이면 차단', ['UTIL RECP', '60HZ CONV', 'ROTOR DE-ICE(APU 단독은 TEST 만)']],
    ['dcNess', 'DC-NON ESSENTIAL BUS', 'DC Primary — APU 단독 · 배터리 단독이면 차단', ['HEELS', 'PA', 'UTIL']],
    ['dcEss1', 'DC-ESSENTIAL BUS 1', 'DC Primary Bus 1(TRU) — 배터리 단독이면 차단', ['AVCS CONT', 'HYD SOL', 'AHRS1', 'FCP', 'APM', 'SEMA(1계)', 'ADC', 'SATCOM', 'TCAS', 'DME']],
    ['dcEss2', 'DC-ESSENTIAL BUS 2', 'DC Primary Bus 2(TRU) — 배터리 단독이면 차단', ['CDU2', 'XPDR2', 'RALT2', 'VHF-FM', 'DMM', 'EFS SEC', 'WIFI', 'MWP2 SEC', 'DAU1 SEC', 'AM/FM XCVR(COM3)', 'AM/FM PNL']],
    ['dcSec', 'DC-SECONDARY BUS 1 · 2', 'DC Primary(TRU) — 배터리 단독이면 차단', ['EO/IR', 'CQAR', 'PIP', 'DAPU', 'MFD3/1 SEC', 'AIS', 'SAR DF', 'ELT', 'RADAR', 'W-LESS ICS', 'HOIST LT/CONT', 'DE-ICE CONT', 'ECS CONT', 'LDG LT']],
    ['dcDir1', 'DC-DIRECT BATTERY BUS 1', '배터리 / TRU 1 — 끝까지', ['MFD1 PRI', 'CDU1', 'DCU3', 'DAU1 PRI', 'MC1(COM/AUD/NAV/MB)', 'RDC', 'RALT1', 'ISI', 'MWP1', 'FADEC1B/2B', 'APU GCU/CONTPRI', 'BOOST PUMP1', 'CROSS VLV', 'FIRE DET1/EXT1', 'SRCH LT', 'WIPER', 'AHRS CONTPRI', 'STICK CPLT', 'HF XCVR', '충돌등', '예비계기등', 'WOW']],
    ['dcDir2', 'DC-DIRECT BATTERY BUS 2', '배터리 / TRU 2 — 끝까지', ['MFD2', 'MFD4', 'DCU1/2', 'DAU2/3 PRI', 'MC2', 'INS PRI', 'EGPWS', 'CVFDR', 'ACP2', 'MWP2 PRI', 'FADEC1A/2A', 'BP2 PRI', 'FIRE DET2/EX2', 'AHRS2 PRI', 'ADC2', 'FCP2 PRI', 'APM2 PRI', 'SEMA PITCH2/ROLL2', 'STICK PLT', 'EFS PRI', 'HST CBL SHEAR']],
    ['battUtil', 'BATT UTILITY BUS', '배터리 충전기 직접', ['GENL CKPT LT', '다용도등(기장/부기장)', '승객/화물실 등']],
  ];
  // 버스에 전기가 오나 — AC 필수 버스는 AC(주 발전기 · 연결선 · APU · GPU)가 있으면 · 비필수는 부하 차단(elecState) ·
  //   DC-ESS · DC-SEC 는 TRU 가 하나라도 있으면(배터리 단독이면 끊긴다) · DC-DIRECT 는 배터리 단독에서도 산다(약 50분) ·
  //   BATT UTILITY 는 BATT 스위치와 상관없이 배터리가 남아 있으면
  function kuhBusOn(id) {
    let E = null; try { E = elecState(); } catch (e) { return true; }
    switch (id) {
      case 'acEss1': case 'acEss2': return !!E.ac;
      case 'acNess': return !!E.acNess;
      case 'dcNess': return !!E.dcNess;
      case 'dcEss1': case 'dcEss2': case 'dcSec': return !!E.dc && !E.battOnly;
      case 'dcDir1': case 'dcDir2': return !!E.dc;
      case 'battUtil': return elecBatt.soc > 0;
    }
    return true;
  }
  function kuhEquipOn(name) { const b = KUH_BUS.find(r => r[3].includes(name)); return b ? kuhBusOn(b[0]) : true; }

  // ══════════ ⑦ 엔진 · FADEC — 연소 정지 · 과속 · 구동축 절단 ══════════
  // 36-kuhsys.js fadec.e[n].ph 에 'FLAME'(연소 정지 — 꺼져 있음) · 'SHAFT'(구동축 절단 — NP 과속 중)를 더한다 — 둘 다 RUN 이 아니라
  //   시뮬레이터는 그 엔진을 멈춘 것으로 본다(fadecRun) · 값은 fadecOverride 가 e.ng · e.np · e.tgt 로 보여 준다
  const ENG_FLT = [['FLAMEOUT', '연소 정지(자동 재점화)'], ['FLAMEOUT_PMA', '연소 정지(PMA 고장)'], ['SHAFT', '구동축 절단'], ['NG_OS', 'NG 과속 반복'],
                   ['FAIL_FIX', 'FAIL FIX'], ['PWR_LIMIT', 'PWR LIMIT'], ['HOT', '고온 시동'], ['AISBV', 'AISBV 고착'], ['NOLIGHT', '무점화(저온 시동)']];
  const _OLD_FLT = ['FAIL_FIX', 'PWR_LIMIT', 'HOT', 'AISBV', 'NOLIGHT'];   // NOLIGHT — 시동 때 TGT 가 오르지 않는다(36-kuhsys.js fadecStep · PCD OFF → BP ON → VAPOR VENT ON 3초면 풀림)
  const _ex = () => ({ kind: null, t: 0, ng: 0, os: false, cyc: 0, shaft: false, decay: false, noRestartSaid: false });
  const engX = { 1: _ex(), 2: _ex() };
  function kuhEngFltOn(n, f) { const e = fadec.e[n], s = engX[n]; return _OLD_FLT.includes(f) ? e.fault === f : f === 'SHAFT' ? s.shaft : s.kind === f; }
  function kuhEngFault(n, f, on) {
    const e = fadec.e[n], s = engX[n]; if (!e) return;
    const name = (ENG_FLT.find(x => x[0] === f) || [f, f])[1];
    if (_OLD_FLT.includes(f)) { e.fault = on ? f : null; e.faultAlt = S.alt || 0; _k2Say(`ENG${n} ${name} ${on ? '고장' : '풀림'}`, on ? 'err' : ''); return; }
    if (!on) { if (f === 'SHAFT') s.shaft = false; if (s.kind === f) s.kind = null; s.os = false; _k2Say(`ENG${n} ${name} 풀림`, ''); return; }
    if (e.ph !== 'RUN' && e.ph !== null) { uiToast(`ENG${n} 가 돌고 있지 않습니다(${e.ph})`, 'warn', 2500); return; }
    const P = _P(), p = P ? P['e' + n] : null;
    if (p) Object.assign(e, { ng: p.ng, tgt: p.tgt, np: p.np });
    Object.assign(s, { kind: f, t: 0, os: false, cyc: 0, decay: false });
    if (f === 'SHAFT') { s.shaft = true; e.ph = 'SHAFT'; _k2Say(`ENG${n} 구동축 절단 — TQ 0 · NP 과속`, 'err'); }
    else if (f === 'NG_OS') { if (e.ph === null) e.ph = 'RUN'; s.ng = e.ng; _k2Say(`ENG${n} FADEC 과속 — NG 가 오른다`, 'err'); }
    else { e.ph = 'FLAME'; _k2Say(`ENG${n} 연소 정지(FLAMEOUT)${f === 'FLAMEOUT_PMA' ? ' · PMA 고장 — 점화 전원 없음(자동 재점화 불가)' : ' — EECU 자동 재점화 시도'}`, 'err'); }
    _apply();
  }
  function _abort(n, why, kind) {
    const e = fadec.e[n], s = engX[n];
    e.ph = 'ABORT'; e.why = why; s.kind = null; s.decay = true;
    _k2Say(`ENG${n} ${why}`, kind || 'err'); _apply();
  }
  function _engStep(n, dt) {
    const e = fadec.e[n], s = engX[n], L = kuhLimV, lv = _k2Ov('pcd' + n, 'FLY');
    let oat = 15; try { oat = oatNowC(); } catch (er) { _swallow(er); }
    if (lv === 'OFF') { if (s.kind || s.os) { s.kind = null; s.os = false; } s.decay = false; s.noRestartSaid = false; return; }   // EMER ENG SHUTDOWN — FADEC 이 이어 받는다
    // 구동축 절단 — 다시 시동하려 해도 막는다
    if (s.shaft && (e.ph === 'CRANK' || e.ph === 'IGN')) { e.ph = 'ABORT'; e.why = '구동축 절단 — 재시동 금지'; if (!s.noRestartSaid) { s.noRestartSaid = true; _k2Say(`ENG${n} 구동축 절단 — 재시동 금지(시동 중지)`, 'err'); } _apply(); return; }
    const decay = (ng, np, tg) => { e.ng = Math.max(0, e.ng - ng * dt); e.np = Math.max(0, e.np - np * dt); e.tgt = Math.max(oat, e.tgt - tg * dt); e.eop = Math.max(0, (e.eop || 0) - 8 * dt); };
    if (!s.kind) { if (s.decay && e.ph === 'ABORT') decay(8, 10, 40); else s.decay = false; return; }
    s.t += dt;
    if (s.kind === 'SHAFT') {
      if (e.ph !== 'SHAFT') return;
      e.np = Math.min(125, e.np + K2.shaftNpRate * dt);
      if (e.np >= L('npOs')) { s.os = true; _abort(n, `OS S-DOWN — NP ${L('npOs')}% · 구동축 절단: 재점화 안 함 · EMER ENG SHUTDOWN · 재시동 금지`); }
      return;
    }
    if (s.kind === 'NG_OS') {
      if (e.ph === 'RUN') {
        s.ng = Math.min(112, s.ng + K2.osNgRate * dt);
        if (s.ng > L('ngOs')) {
          const P = _P(), p = P ? P['e' + n] : null;
          Object.assign(e, { ph: 'FLAME', ng: s.ng, tgt: p ? p.tgt : e.tgt, np: p ? p.np : e.np }); s.os = true; s.cyc++; s.t = 0;
          _k2Say(`ENG${n} 과속 정지 — NG ${L('ngOs')}% 넘음 · 연료 차단(${s.cyc}회) · 아래로 오면 다시 점화 — 되풀이되면 EMER ENG SHUTDOWN`, 'err'); _apply();
        }
      } else if (e.ph === 'FLAME') {
        decay(9, 6, 50);
        if (e.ng < K2.osRelightNg && s.t > 0.8) { e.ph = 'RUN'; s.ng = e.ng; s.t = 0; _k2Say(`ENG${n} 재점화 — 과속 정지 뒤 다시 돈다`, ''); _apply(); }
      }
      return;
    }
    // 연소 정지
    if (e.ph !== 'FLAME') return;
    decay(K2.flameNgRate, 8, 60);
    if (!_air()) { if (e.ng < L('gndStopNg')) _abort(n, `지상 연소 정지 — NG ${L('gndStopNg')}% 미만 · 엔진 정지`); return; }
    if (e.ng < L('relightNg')) {
      _abort(n, `${s.kind === 'FLAMEOUT_PMA' ? '자동 재점화 없음(PMA 고장 — 점화 전원 상실)' : `자동 재점화 중단 — NG ${L('relightNg')}% 아래`} · 수동 재시동: EMER APU START → AIR SOURCE APU → PCD OFF → FLY`);
      return;
    }
    if (s.kind === 'FLAMEOUT' && s.t >= K2.relightS) { e.ph = 'RUN'; s.kind = null; _k2Say(`ENG${n} 자동 재점화 — NG ${e.ng.toFixed(0)}% 에서 다시 붙었다`, ''); _apply(); }
  }
  // NG 과속 중 — 화면 NG · TGT
  appHook('engParams', P => {
    if (!KUH_HUMS || !P) return P;
    [1, 2].forEach(n => {
      const s = engX[n], k = 'e' + n;
      if (s.kind === 'NG_OS' && fadec.e[n].ph === 'RUN' && P[k]) P[k] = Object.assign({}, P[k], { ng: s.ng, tgt: Math.round(P[k].tgt + Math.max(0, s.ng - P[k].ng) * 9) });
    });
    return P;
  });
  appHook('fadecCas', out => { [1, 2].forEach(n => { if (engX[n].os && !out.some(m => m.t === `${n} ENG FAULT`)) out.push({ t: `${n} ENG FAULT`, c: '#ffb000' }); }); return out; });
  appHook('kuhPfl', out => { [1, 2].forEach(n => { if (engX[n].os) out.push(`ENG${n} OS S-DOWN`); }); return out; });

  // ══════════ ⑧ 동력전달 — MGB 오일 압력 ══════════
  const mgbX = { loss: false, t: 0, tot: false };
  function kuhMgbP() {
    const P = _P(), N = K2.mgbNorm;
    if (!P || !(P.nr > 50)) return { main: 0, em: 0, tot: 0, rot: false };
    let main = N.main, em = N.em;
    if (mgbX.loss) { main = Math.max(0, main - mgbX.t * K2.mgbLoss.main); em = Math.max(0, em - Math.max(0, mgbX.t - K2.mgbLoss.emDelay) * K2.mgbLoss.em); }
    const tot0 = Math.max(main * N.tot / N.main, em * 0.75);
    const D = K2.mgbAutoDip, dip = simModeOn && _air() && Number.isFinite(S.tq) && S.tq < TUNE.kuhFlm.offTq && (S.vs || 0) <= D.vs;
    if (dip) main = Math.max(0, main - D.psi);
    if (kuhCasFltOn('MGB MAIN P')) main = Math.min(main, 20);
    if (kuhCasFltOn('MGB EM P')) em = Math.min(em, 8);
    if (kuhCasFltOn('MGB TOT P')) { main = 0; em = 0; }
    return { main, em, tot: dip ? tot0 : Math.max(main * N.tot / N.main, em * 0.75), rot: true, dip };
  }
  // 압력이 띄우는 CAS(FLM 3.1 CAS Rev.006 · SDS 63-40-00 p.7) — MGB MAIN P(메인 ≤ 50) ·
  //   EM P((메인 ≥ 50 이고 비상 ≤ 32) 또는 (메인 ≤ 50 이고 비상 ≤ 14.5)) · TOT P(≤ 6) — 같은 값이면 뜬다
  function kuhMgbCas(M = kuhMgbP()) {
    const L = kuhLimV, out = [];
    if (!M.rot) return out;
    const mp = L('mgbMainP');
    if (M.main <= mp) out.push('MGB MAIN P');
    if ((M.main >= mp && M.em <= L('mgbEmP')) || (M.main <= mp && M.em <= L('mgbEmPlo'))) out.push('MGB EM P');
    if (M.tot <= L('mgbTotP')) out.push('MGB TOT P');
    return out;
  }
  appHook('kuhCasMsgs', out => {
    if (!KUH_HUMS) return out;
    const have = new Set(out.map(m => m.t));
    kuhMgbCas().forEach(t => { if (!have.has(t)) out.push({ t, c: t === 'MGB TOT P' ? '#ff3030' : '#ffb000' }); });
    return out;
  });
  appHook('eisData', D => { if (KUH_HUMS && D && D.rot) D.mgb[1] = Math.round(kuhMgbP().tot); });
  function kuhMgbLoss(on) { mgbX.loss = !!on; mgbX.t = 0; _k2Say(on ? 'MGB 오일 상실 — 메인 펌프부터 압력이 떨어진다' : 'MGB 오일 상실 풀림', on ? 'err' : ''); }
  function _mgbStep(dt) {
    if (mgbX.loss) mgbX.t += dt;
    const tot = kuhMgbCas().includes('MGB TOT P');
    if (tot && !mgbX.tot) _k2Say(`MGB TOT P — ${kuhLimV('vMgb')} KIAS 로 · 시간이 있으면 EMER APU START(발전기 부하 덜기) · LAND AS SOON AS POSSIBLE`, 'err');
    mgbX.tot = tot;
  }
  // 꼬리로터 고장 — 흰수리 점검표(FLM 3.3.1 · CL)
  appHook('simTrFail', mode => {
    if (!KUH_HUMS || !mode || mode === 'coax') return;
    const L = kuhLimV, low = _ias() < 30;
    const msg = mode === 'drive'
      ? (low ? `꼬리로터 추력 상실(제자리 · 저속 — 좌회전) — 즉시 컬렉티브 감소 · 접지 5~${L('trHovPcd')} ft 전 PCD OFF`
             : `꼬리로터 추력 상실 — 기수 좌로: ${L('vTrDrive')} KIAS 이상으로 · AUTOROTATE · 착지 감속 때 PCD OFF`)
      : mode === 'fixedR'
      ? `우측 페달 고정(높은 피치) — 정풍 또는 좌전방풍 접근 · 편요 20° 안에서 좌경사 · 컬렉티브를 올려 기수 정대 · 필요하면 접지 5~${L('trHovPcd')} ft 전 PCD OFF · 페달 브레이크`
      : mode === 'cable'
      ? `T/R CABLE — 좌 · 우 페달을 넣어 조종되는지 확인 · 안 되면 컬렉티브로(${TUNE.trFail.cableLo}~${TUNE.trFail.cableHi} KIAS 기수 우 · ${TUNE.trFail.cableLo} 아래 · ${TUNE.trFail.cableHi2} 위 기수 좌) · LAND AS SOON AS PRACTICABLE(활주 착륙)`
      : `${mode === 'fixedL' ? '좌측 페달 고정(낮은 피치)' : '페달 고정'} — ${L('vTrFixed')} KIAS · 얕은 각도로 정풍/우전방풍 접근 · 15~20 ft 에서 감속 · 활주 착륙 · 착륙 뒤 페달 브레이크로 기수 유지`;
    _k2Say(`점검표 — ${msg}`, 'err');
    if (mode === 'cable') kuhCasFltSet('T/R CABLE', true);   // 4개 가운데 하나라도 끊기면 뜨는 주의(FLM 3.1 CAS)
  });
  appHook('simTrFail', mode => { if (KUH_HUMS && mode !== 'cable' && kuhCasFltOn('T/R CABLE')) kuhCasFltSet('T/R CABLE', false); });

  // ══════════ 한계 감시(📖 초과 기록 — 36f-kuhlim.js) ══════════
  appHook('kuhLimChecks', (out, air, ias) => {
    if (!KUH_HUMS) return out;
    const L = kuhLimV, P = _P(), nr = P ? (P.nr || 0) : 0;
    // 로터 시동 · 정지(땅 위 · 로터가 오르거나 내리는 중)
    if (!air && nr > 3 && nr < 90) {
      const o = kuhRotorWindOver();
      out.push(['WROT', '로터 시동 · 정지 바람', o ? o[2] : kuhWindRel().kt, 'kt', o ? { z: 'red', allow: 0, lim: `${o[1]} ${L(o[0])} kt`, id: o[0] } : null]);
    }
    if (!air) return out;
    const why = kuhHydWhy();
    if (why) { const b = Math.abs(S.bnk || 0); out.push(['BNKH', `경사(${why})`, b, '°', b > L('bnkHyd') ? { z: 'red', allow: 0, lim: `±${L('bnkHyd')}°(${why})`, id: 'bnkHyd' } : null]); }
    if (mgbX.tot) out.push(['MGBV', 'MGB TOT P 속도', ias, 'KIAS', ias > L('vMgb') + 10 ? { z: 'yel', allow: 30, lim: `${L('vMgb')} KIAS 로 줄이지 않음(30초)`, id: 'vMgb' } : null]);
    return out;
  });

  // ══════════ 한 걸음(0.1초) ══════════
  let _k2T = 0;
  function kuhSys2Tick(now) {
    const dt = _k2T ? Math.min(1, (now - _k2T) / 1000) : 0; _k2T = now;
    if (!KUH_HUMS || !(dt > 0)) return;
    try { _hydDipStep(dt); } catch (e) { _swallow(e); }
    try { _hydNote(); } catch (e) { _swallow(e); }
    try { _zoneAStep(dt); } catch (e) { _swallow(e); }
    try { _mgbStep(dt); } catch (e) { _swallow(e); }
    [1, 2].forEach(n => { try { _engStep(n, dt); } catch (e) { _swallow(e); } });
  }
  if (KUH_HUMS) frameOn('kuhSys2', kuhSys2Tick, 10);
  // AFCS 고장(교범 보완 ⑨ — FLM 3.8.5~3.8.9) — 36-kuhsys.js afcsFault 를 켜고 끈다
  const AFCS_FLT = [['apm1', 'APM1', '한쪽 — 1 APM OFF · DEGRADED'], ['apm2', 'APM2', '둘 다면 AFCS FAIL — PFD OFF 적색 10초 점멸 → 황색 · 130 KIAS'],
    ['sema2:P', '피치 SEMA2', '한 개 — 그 축 황색 저하 · 130 KIAS'], ['sema2:YR', '롤/요 SEMA2', ''],
    ['semaBoth:P', '피치 SEMA 둘', '그 축 상실 — 적색 10초 → 황색 SAS · 130 KIAS'], ['semaBoth:YR', '롤/요 SEMA 둘', ''], ['semaBoth:C', '컬렉티브 SEMA 둘', ''],
    ['coll', 'COLL LINK', 'AP2 OFF → ON 으로 풀린다'], ['collHard', 'COLL LINK(지속)', 'AP2 를 다시 켜도 남는다 — 130 KIAS · 컬렉티브 수동']];
  function _afcsFltOn(k) {
    const F = afcsFault, [a, b] = k.split(':');
    return b ? !!F[a][b] : k === 'coll' ? F.collLink && !F.collHard : k === 'collHard' ? F.collLink && F.collHard : !!F[k];
  }
  function kuhAfcsFault(k, on) {
    const F = afcsFault, [a, b] = k.split(':'), name = (AFCS_FLT.find(x => x[0] === k) || [k, k])[1];
    if (b) F[a][b] = !!on;
    else if (k === 'coll' || k === 'collHard') { F.collLink = !!on; F.collHard = !!on && k === 'collHard'; }
    else F[k] = !!on;
    _k2Say(`AFCS ${name} ${on ? '고장' : '풀림'}`, on ? 'err' : '');
  }
  function kuhSys2Clear() {
    [1, 2].forEach(n => { ENG_FLT.forEach(([f]) => { if (kuhEngFltOn(n, f)) kuhEngFault(n, f, false); }); });
    mgbX.loss = false; mgbX.t = 0;
    ['1 HYD PUMP', '2 HYD PUMP', '1 RSVR LOW', '2 RSVR LOW', '1 M/R ACT', '2 M/R ACT', '1 T/R ACT', '2 T/R ACT', 'MGB MAIN P', 'MGB EM P', 'MGB TOT P'].forEach(t => { if (kuhCasFltOn(t)) kuhCasFltSet(t, false); });
    try { if (typeof simTrFail !== 'undefined' && simTrFail && typeof simTrFailSet === 'function') simTrFailSet(null); } catch (e) { _swallow(e); }
    AFCS_FLT.forEach(([k]) => { if (_afcsFltOn(k)) kuhAfcsFault(k, false); });
  }
  function kuhSys2Count() {
    let n = 0;
    [1, 2].forEach(k => ENG_FLT.forEach(([f]) => { if (kuhEngFltOn(k, f)) n++; }));
    if (mgbX.loss) n++;
    try { if (typeof simTrFail !== 'undefined' && simTrFail) n++; } catch (e) { _swallow(e); }
    AFCS_FLT.forEach(([k]) => { if (_afcsFltOn(k)) n++; });
    return n;
  }

  // ══════════ 🛠 흰수리 계통 고장 창(🎬 시나리오 → 🚨 비상절차 · 🔍 찾기) ══════════
  let _k2Tab = 'flt';
  const _HYD_FLT = ['1 HYD PUMP', '2 HYD PUMP', '1 RSVR LOW', '2 RSVR LOW', '1 M/R ACT', '2 M/R ACT', '1 T/R ACT', '2 T/R ACT'];
  const _k2Win = appModal('kuhsys2-wrap', {
    cls: 'diag-like', attr: 'k2',
    onClick(v) {
      if (v.startsWith('tab:')) _k2Tab = v.slice(4);
      else if (v === 'clear') kuhSys2Clear();
      else if (v.startsWith('eng:')) { const [, n, f] = v.split(':'); kuhEngFault(+n, f, !kuhEngFltOn(+n, f)); }
      else if (v.startsWith('cas:')) { const t = v.slice(4); kuhCasFltSet(t, !kuhCasFltOn(t)); }
      else if (v === 'mgbloss') kuhMgbLoss(!mgbX.loss);
      else if (v.startsWith('afcs:')) kuhAfcsFault(v.slice(5), !_afcsFltOn(v.slice(5)));
      else if (v.startsWith('tr:')) { const m = v.slice(3); try { if (typeof simTrFailSet === 'function') simTrFailSet(m === 'off' || simTrFail === m ? null : m); } catch (e) { _swallow(e); } }
      else if (v === 'zoneA') { windDir = normA((S.hdg || 0) + 275); windSpd = 25; _k2Say('바람 — 상대풍 275° · 25 kt(강풍 A 영역)', ''); }
      else if (v === 'adc2') { try { ovhdSet('adcSel', _k2Ov('adcSel', 'N') === '2' ? 'N' : '2'); } catch (e) { _swallow(e); } }
      _k2Render();
    },
    onOpen: () => { _k2Render(); frameOn('kuhSys2Win', _k2Render, 2); },
    onClose: () => frameOff('kuhSys2Win'),
  });
  function kuhSys2Open(tab) { if (tab) _k2Tab = tab; _k2Win.open(); }
  const _b = (act, txt, on, tip) => `<button class="sim-btn${on ? ' on' : ''}" data-k2="${escHtml(act)}"${tip ? ` title="${escHtml(tip)}"` : ''} style="font-size:11px;padding:4px 6px">${escHtml(txt)}</button>`;
  const _row = (k, v, c) => `<tr><td>${escHtml(k)}</td><td style="color:${c || 'inherit'}"><b>${v}</b></td></tr>`;
  function _k2Render() {
    const w = document.getElementById('kuhsys2-wrap'); if (!w || w.style.display !== 'flex') return;
    const tabs = [['flt', '🛠 고장 넣기'], ['bus', '⚡ 전기 버스'], ['wind', '🌬 바람']].map(([k, t]) => `<button class="sim-btn${_k2Tab === k ? ' on' : ''}" data-k2="tab:${k}">${t}</button>`).join(' ');
    const G = '#3ad13a', A = '#ffb000', R = '#ff5555';
    let body = '';
    if (_k2Tab === 'flt') {
      const P = _P();
      const eng = n => {
        const e = fadec.e[n], p = P ? P['e' + n] : { ng: 0, np: 0, tq: 0 };
        return `<div class="set-note" style="margin:8px 0 4px"><b>ENG${n}</b> — ${escHtml(e.ph || '—')}${e.why && e.ph === 'ABORT' ? ' · ' + escHtml(e.why) : ''} · NG ${(+p.ng || 0).toFixed(1)}% · NP ${(+p.np || 0).toFixed(0)}% · TQ ${(+p.tq || 0).toFixed(0)}%</div>` +
          `<div style="display:flex;flex-wrap:wrap;gap:4px">${ENG_FLT.map(([f, t]) => _b(`eng:${n}:${f}`, t, kuhEngFltOn(n, f))).join('')}</div>`;
      };
      let H = { 1: 0, 2: 0 }, ep = false; try { H = hydPsi(); ep = hydEmerPump(); } catch (e) { _swallow(e); }
      const M = kuhMgbP(), why = kuhHydWhy();
      const hc = v => v >= kuhLimV('hydNormLo') ? G : v >= _HYD_LOW ? A : R;
      body = eng(1) + eng(2) +
        `<div class="set-note" style="margin:10px 0 4px"><b>유압</b> — HYD1 <span style="color:${hc(H[1])}">${H[1]}</span> · HYD2 <span style="color:${hc(H[2])}">${H[2]}</span> psi · E-PUMP ${ep ? 'ON' : 'OFF'}(스위치 ${escHtml(_k2Ov('emergPump', 'AUTO'))})${why ? ` · <span style="color:${R}">${escHtml(why)} — 경사 ${kuhLimV('bnkHyd')}°</span>` : ''}</div>` +
        `<div style="display:flex;flex-wrap:wrap;gap:4px">${_HYD_FLT.map(t => _b(`cas:${t}`, t, kuhCasFltOn(t))).join('')}</div>` +
        `<div class="set-note" style="margin:10px 0 4px"><b>MGB 오일</b> — 메인 ${M.main.toFixed(0)} · 비상 ${M.em.toFixed(0)} · 전체 ${M.tot.toFixed(0)} psi${kuhMgbCas(M).length ? ` · <span style="color:${A}">${kuhMgbCas(M).join(' · ')}</span>` : ''}</div>` +
        `<div style="display:flex;flex-wrap:wrap;gap:4px">${_b('mgbloss', `오일 상실(진행)${mgbX.loss ? ' ' + Math.round(mgbX.t) + '초' : ''}`, mgbX.loss, '메인 펌프 → 비상 펌프 → 전체 압력 차례로 약 1분')}${['MGB MAIN P', 'MGB EM P', 'MGB TOT P'].map(t => _b(`cas:${t}`, t, kuhCasFltOn(t))).join('')}</div>` +
        (typeof simTrFailSet === 'function' ? `<div class="set-note" style="margin:10px 0 4px"><b>꼬리로터</b>(SIM)</div><div style="display:flex;flex-wrap:wrap;gap:4px">${_b('tr:drive', '추력 상실(구동)', typeof simTrFail !== 'undefined' && simTrFail === 'drive')}${[['fixed', '페달 고정(그 자리)'], ['fixedL', '좌 페달 고정(낮은 피치)'], ['fixedR', '우 페달 고정(높은 피치)'], ['cable', 'T/R CABLE(4개 절단)']].map(([m, t]) => _b('tr:' + m, t, typeof simTrFail !== 'undefined' && simTrFail === m)).join('')}</div>` : '') +
        `<div class="set-note" style="margin:10px 0 4px"><b>AFCS</b> — ${(() => { try { const X = afcsAxes(); return (X.fail ? `<span style="color:${R}">AFCS FAIL</span>` : X.lost.some(Boolean) ? `<span style="color:${R}">축 상실 ${['C', 'Y/R', 'P'].filter((x, i) => X.lost[i]).join(' · ')}</span>` : X.degraded ? `<span style="color:${A}">DEGRADED</span>` : '정상') + (X.vne130 ? ' · 130 KIAS 이내' : ''); } catch (e) { return '—'; } })()}</div>` +
        `<div style="display:flex;flex-wrap:wrap;gap:4px">${AFCS_FLT.map(([k, t, tip]) => _b('afcs:' + k, t, _afcsFltOn(k), tip)).join('')}</div>` +
        `<div class="set-row" style="margin-top:10px"><span>넣은 고장 ${kuhSys2Count()} · 유압 · MGB 단추는 ⚠ CAS 고장과 같은 것</span><div>${_b('clear', '모두 풀기', false)}</div></div>` +
        `<div class="set-note">연소 정지 — EECU 가 ${K2.relightS}초 안에 다시 붙인다(NG ${kuhLimV('relightNg')}% 아래로 먼저 내려가면 중단 — 출력이 낮을수록) · PMA 고장이면 자동 재점화 없음 · 지상은 NG ${kuhLimV('gndStopNg')}% 아래면 정지.
        구동축 절단 — NP ${kuhLimV('npOs')}% 과속 정지 · 재점화 · 재시동 안 됨. NG 과속 — ${kuhLimV('ngOs')}% 넘으면 연료 차단 · 내려오면 다시 점화(PCD OFF 로 끝낸다).
        수동 재시동(CL): EMER APU START → AIR SOURCE APU → 그 PCD OFF → FLY.</div>`;
    } else if (_k2Tab === 'bus') {
      let E = null; try { E = elecState(); } catch (e) { _swallow(e); }
      const min = (() => { try { return elecBattMin(); } catch (e) { return 0; } })();
      body = `<div class="set-note">${E && E.battOnly ? `<b style="color:${A}">배터리 단독 — ${Math.round(elecBatt.soc)}% · 약 ${Math.round(min)}분(80% 에서 ${kuhLimV('battMin')}분 · DC-DIRECT 만)</b>` : `배터리 ${Math.round(elecBatt.soc)}% · ${kuhLimV('battV')} V 43 AH`} · AC ${E && E.ac ? 'ON' : 'OFF'} · TRU ${E ? [E.tru1 ? '1' : '', E.tru2 ? '2' : ''].filter(Boolean).join('·') || '없음' : '—'}</div>` +
        `<table class="kl-tbl"><tr><th>버스</th><th>전원</th><th>공급</th><th>장비</th></tr>${KUH_BUS.map(([id, nm, src, eq]) => { const on = kuhBusOn(id); return `<tr${on ? '' : ' style="opacity:.55"'}><td>${escHtml(nm)}</td><td style="color:${on ? G : R}"><b>${on ? 'ON' : 'OFF'}</b></td><td style="font-size:11px">${escHtml(src)}</td><td style="font-size:11px">${escHtml(eq.join(' · '))}</td></tr>`; }).join('')}</table>` +
        `<div class="set-note">FLM 7.12 표 1 · 2 · SDS 24-00-00 · 24-61-00(요약). TRU 는 하나가 ${K6.truA} A — 한 대로 DC 전체를 맡는다.
        <b>APU GEN 단독</b> — AC-NON ESS · DC-NON ESS 차단 · 로터 제빙은 TEST 만 · 방빙 동시 ${K6.apuIceMin}분.
        <b>배터리 단독</b>(GEN1 · GEN2 · APU 모두 또는 TRU 둘 고장) — AC 전부 · DC-ESS · DC-SEC · DC-NON ESS 차단, DC-DIRECT 만 남는다(배터리 80% 로 약 ${kuhLimV('battMin')}분).
        BATT UTILITY 는 BATT 스위치와 상관없다. 고장은 ⚠ CAS 고장의 1 · 2 GEN · TRU.</div>`;
    } else {
      const Z = kuhZoneA(), W = Z.W, o = kuhRotorWindOver(W), L = kuhLimV;
      body = `<table class="kl-tbl">${_row('상대풍', `${W.rel.toFixed(0)}° · ${W.kt.toFixed(0)} kt`)}${_row('정풍 · 측풍 · 배풍', `${W.head.toFixed(0)} · ${W.cross.toFixed(0)} · ${W.tail.toFixed(0)} kt`)}` +
        _row(`로터 시동 · 정지(정 ${L('windStartHead')} · 측 ${L('windStartCross')} · 배 ${L('windStartTail')})`, o ? `넘음 — ${o[1]}` : '가능', o ? R : G) +
        _row(`A 영역(${L('zoneA0')}~${L('zoneA1')}° · ${L('zoneAlo')}~${L('zoneAhi')} kt)`, Z.inZone ? (Z.on ? '오감지 중 — ADC 2 로' : Z.adc2 ? '들었음 · ADC 2 — 괜찮음' : '들었음 · 제자리비행 아님') : '아님', Z.on ? R : Z.inZone ? A : G) +
        _row('AHRS 패널 ADC', escHtml(_k2Ov('adcSel', 'N'))) + `</table>` +
        `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">${_b('zoneA', 'A 영역 바람 걸기(상대 275° · 25 kt)', false)}${_b('adc2', 'ADC 2 선택', _k2Ov('adcSel', 'N') === '2')}</div>` +
        `<div class="set-note">FLM 2.12.1 — A 영역에서 제자리비행하면 좌측 피토가 실제보다 큰 속도(40 kt↑)를 읽어 APM 이 HDG 를 선회조정으로 바꾸고, 우측 페달을 끝까지 밟아도 기수가 좌로 돈다. 미리 AHRS 패널 ADC 를 2 로 둔다.
        함정 착함 한계(SHOL — 상대풍 원도 · 갑판 롤/피치)는 교범에 없다 — 해경 함정 운용 자료를 받으면 넣는다.</div>`;
    }
    const html = `<div class="set-box diag-box"><div class="set-bar"><b>🛠 흰수리 계통 — 바람 · 유압 · 전기 · 엔진 · 동력전달</b><button class="sim-btn" data-k2="x">✕</button></div>` +
      (KUH_HUMS ? '' : '<div class="set-note">흰수리(KUH-1CG)에서 씁니다.</div>') + `<div style="margin:6px 0">${tabs}</div>${body}</div>`;
    if (w._h !== html) { w._h = html; w.innerHTML = html; }
  }
  appRegister({ kuhSys2Open });
  SCN_EMG.push(['🛠 흰수리 계통 고장(엔진 · 유압 · MGB · 꼬리로터 · AFCS)', 'kuhSys2Open', () => { const n = kuhSys2Count(); return n ? `${n}건 ON` : ''; }]);
  Object.assign(self, { kuhRotorWindOver, kuhZoneA, kuhHydWhy, KUH_BUS, kuhBusOn, kuhEquipOn, engX, kuhEngFltOn, kuhEngFault, kuhMgbP, kuhMgbCas, kuhMgbLoss, kuhSys2Tick, kuhAfcsFault, kuhSys2Clear, kuhSys2Open });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
