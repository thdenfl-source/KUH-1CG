'use strict';
// ══════════════════════════════════════════════════════
// 36f-kuhlim.js — 흰수리(KUH-1CG) 교범 한계 한 곳 · 계기 색띠 · 시간 한계 · 초과 기록(사용자가 올린 '20대 주제 1페이지 기술 요약서')
//   ① 한계 DB(20) — 값 · 단위 · 출처(교범 · 절) · 쪽 · 개정 · 확인한 날. 값은 이 표 한 곳에서만 고친다(kuhLimV)
//   ② EIS 색띠(1) — TQ(AEO 70 KIAS 위/아래 · OEI · 훈련) · TGT(AEO · OEI HI/LO · 훈련 HI/LO) · NG · NP · NR(동력/무동력) ·
//      EOT · EOP · MGB T/P · HYD P — 01-state.js tqLimitCont/Red(걸이 'tqLim') · 03-pfd.js drawNpNr · 18-system.js SYSTEM 막대가 쓴다
//   ③ 시간 한계 · 초과 기록(1 · 17) — HUMS 처럼 넘은 때 · 길이 · 최고값 · 허용 시간을 넘긴 시간을 적는다(강평 사건 · 📖 창)
//   ④ 속도 · 운용 한계(2 · 4) — 측방/후진 35 kt · 탐조등 110 · 착륙등 130 · 와이퍼 110 · 80 KIAS 위 급한 페달 · 자세 · 고도 ·
//      외기 · 착빙 · 총중량 — OEI 120 · 착빙 120 KIAS 는 SIM VNE(14c-simrotor.js simVneLim)에도
//   ⑤ 출처(16 주제 4) — 절마다 쪽 범위(KUH_LIM_PAGE) · 개정(FLM Rev.006 2025-09-30 · CL Rev.006 · AWL/SDS 2024-08-30 — KUH_LIM_META) ·
//      줄마다 더 정확한 쪽은 KUH_LIM_SRC 에 { page, rev } 로(그 절 범위 안의 쪽 번호는 원본 교범으로 확인해 적는다)
// ══════════════════════════════════════════════════════
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const KUH_LIM_META = { doc: 'KUH-1CG 비행교범', from: '사용자 제공 기술 요약서(20대 · 16대 주제)', checked: '2026-12-12',
    rev: 'FLM Rev.006(2025-09-30)', revCl: 'CL Rev.006', revSds: 'AWL · SDS 2024-08-30',
    hist: 'FLM Part 1 · 2 Rev.001(2019-11-27) → Part 1 Rev.005(2024-07-02) · Part 2 Rev.005(2024-07-24) → Rev.006(2025-09-30) · CL Rev.006 · AWL/SDS 2024-08-30' };
  // [id, 묶음, 이름, 값, 단위, 절, 덧붙임] — 쪽 · 개정 · 시행일은 원본 확인 뒤 KUH_LIM_SRC 에 적는다
  const KUH_LIM_ROWS = [
    // ── EIS — 토크(엔진 하나의 %) ──
    ['tqAeo', 'EIS', 'TQ AEO 연속(녹색 끝)', 100, '%', 'FLM 1.10 EIS', ''],
    ['tqAeoSlowRed', 'EIS', 'TQ AEO 70 KIAS 아래 빨강', 114, '%', 'FLM 1.10 EIS', '101~113% 5분'],
    ['tqAeoSlowT', 'EIS', 'TQ AEO 101~113% 허용', 300, 's', 'FLM 1.10 EIS', '70 KIAS 아래'],
    ['tqAeoTr', 'EIS', 'TQ AEO 35 KIAS 이하 순간', 125, '%', 'FLM 1.10 EIS', '114~125% 20초'],
    ['tqAeoTrT', 'EIS', 'TQ AEO 114~125% 허용', 20, 's', 'FLM 1.10 EIS', '35 KIAS 이하'],
    ['tqAeoFastV', 'EIS', 'TQ AEO 빨강 >100% 되는 속도', 70, 'KIAS', 'FLM 1.10 EIS', '이 속도 위에서는 노랑 띠 없음'],
    ['tqOei', 'EIS', 'TQ OEI 연속(녹색 끝)', 145, '%', 'FLM 1.10 EIS', ''],
    ['tqOeiRed', 'EIS', 'TQ OEI 빨강', 165, '%', 'FLM 1.10 EIS', '145~165% 2.5분'],
    ['tqOeiT', 'EIS', 'TQ OEI 145~165% 허용', 150, 's', 'FLM 1.10 EIS', ''],
    ['tqOeiTr', 'EIS', 'TQ OEI 순간', 171, '%', 'FLM 1.10 EIS', '166~171% 12초'],
    ['tqOeiTrT', 'EIS', 'TQ OEI 166~171% 허용', 12, 's', 'FLM 1.10 EIS', ''],
    ['tqTrn', 'EIS', 'TQ 훈련 연속(녹색 끝)', 127, '%', 'FLM 1.10 EIS', 'OEI 훈련 모드'],
    ['tqTrnRed', 'EIS', 'TQ 훈련 빨강', 145, '%', 'FLM 1.10 EIS', ''],
    // ── EIS — TGT(°C) ──
    ['tgtAeo', 'EIS', 'TGT AEO 녹색 끝', 892, '°C', 'FLM 1.10 EIS', ''],
    ['tgtAeoRed', 'EIS', 'TGT AEO 빨강', 951, '°C', 'FLM 1.10 EIS', ''],
    ['tgtAeo30', 'EIS', 'TGT 893~927°C 허용', 1800, 's', 'FLM 1.10 EIS', '30분'],
    ['tgtAeo10b', 'EIS', 'TGT 928°C 문턱', 927, '°C', 'FLM 1.10 EIS', '928~951°C 10분'],
    ['tgtAeo10', 'EIS', 'TGT 928~951°C 허용', 600, 's', 'FLM 1.10 EIS', '10분'],
    ['tgtOeiHiRed', 'EIS', 'TGT OEI HI 빨강', 974, '°C', 'FLM 1.10 EIS', '952~974°C 2.5분'],
    ['tgtOeiHiT', 'EIS', 'TGT OEI HI 952~974°C 허용', 150, 's', 'FLM 1.10 EIS', ''],
    ['tgtOeiTr', 'EIS', 'TGT OEI 순간', 1020, '°C', 'FLM 1.10 EIS', '975~1,020°C 12초'],
    ['tgtOeiTrT', 'EIS', 'TGT OEI 975~1,020°C 허용', 12, 's', 'FLM 1.10 EIS', ''],
    ['tgtOeiLoRed', 'EIS', 'TGT OEI LO 빨강', 951, '°C', 'FLM 1.10 EIS', ''],
    ['tgtTrnHi', 'EIS', 'TGT 훈련 HI 노랑 시작', 927, '°C', 'FLM 1.10 EIS', ''],
    ['tgtTrnHiRed', 'EIS', 'TGT 훈련 HI 빨강', 951, '°C', 'FLM 1.10 EIS', ''],
    ['tgtTrnLoRed', 'EIS', 'TGT 훈련 LO 빨강', 927, '°C', 'FLM 1.10 EIS', ''],
    ['tgtStart', 'EIS', 'TGT 시동 중단(HSP)', 963, '°C', 'FLM 1.10 EIS', 'FADEC 시동(36-kuhsys.js)'],
    // ── EIS — NG · NP · NR ──
    ['ngYel', 'EIS', 'NG 노랑 시작', 104, '%', 'FLM 1.10 EIS', ''],
    ['ngRed', 'EIS', 'NG 빨강', 105, '%', 'FLM 1.10 EIS', ''],
    ['npYel', 'EIS', 'NP 노랑 시작', 104, '%', 'FLM 1.10 EIS', '104~119% 12초'],
    ['npRed', 'EIS', 'NP 빨강', 119, '%', 'FLM 1.10 EIS', ''],
    ['npT', 'EIS', 'NP 104~119% 허용', 12, 's', 'FLM 1.10 EIS', ''],
    ['nrOnLo', 'EIS', 'NR 동력 녹색 아래 끝', 96, '%', 'FLM 1.10 EIS', '아래는 빨강'],
    ['nrOnHi', 'EIS', 'NR 동력 녹색 위 끝', 104, '%', 'FLM 1.10 EIS', '위는 빨강'],
    ['nrOffLo', 'EIS', 'NR 무동력 녹색 아래 끝', 88, '%', 'FLM 1.10 EIS', '84~88 노랑'],
    ['nrOffHi', 'EIS', 'NR 무동력 녹색 위 끝', 110, '%', 'FLM 1.10 EIS', '110~114 노랑(111~114% 20초)'],
    ['nrOffLoRed', 'EIS', 'NR 무동력 빨강 아래', 84, '%', 'FLM 1.10 EIS', ''],
    ['nrOffHiRed', 'EIS', 'NR 무동력 빨강 위', 114, '%', 'FLM 1.10 EIS', ''],
    ['nrOffT', 'EIS', 'NR 무동력 111~114% 허용', 20, 's', 'FLM 1.10 EIS', ''],
    ['nrSplit', 'EIS', '무동력 판정(NR ≥ NP + 이 값)', 2, '%', 'FLM 1.10 EIS', '바늘 갈라짐'],
    // ── EIS — 오일 · 유압 ──
    ['eotYel', 'EIS', 'EOT 노랑 시작', 132, '°C', 'FLM 1.10 EIS', ''],
    ['eotRed', 'EIS', 'EOT 빨강', 149, '°C', 'FLM 1.10 EIS', '0 아래도 빨강'],
    ['eopRedLo', 'EIS', 'EOP 빨강 아래', 20, 'psi', 'FLM 1.10 EIS', 'IDLE 23~30 허용'],
    ['eopYelLo', 'EIS', 'EOP 녹색 아래 끝', 31, 'psi', 'FLM 1.10 EIS', ''],
    ['eopYelHi', 'EIS', 'EOP 녹색 위 끝', 100, 'psi', 'FLM 1.10 EIS', ''],
    ['eopRedHi', 'EIS', 'EOP 빨강 위', 200, 'psi', 'FLM 1.10 EIS', ''],
    ['mgbTRed', 'EIS', 'MGB 오일 온도 빨강', 128, '°C', 'FLM 1.10 EIS', '−10 아래 노랑'],
    ['mgbPRed', 'EIS', 'MGB 오일 압력 빨강 아래', 6, 'psi', 'FLM 1.10 EIS', ''],
    ['hydRedLo', 'EIS', 'HYD P 빨강 아래', 2200, 'psi', 'FLM 1.10 EIS', ''],
    ['hydGrnLo', 'EIS', 'HYD P 녹색 아래 끝', 2700, 'psi', 'FLM 1.10 EIS', ''],
    ['hydGrnHi', 'EIS', 'HYD P 녹색 위 끝', 3200, 'psi', 'FLM 1.10 EIS', ''],
    ['hydRedHi', 'EIS', 'HYD P 빨강 위', 3600, 'psi', 'FLM 1.10 EIS', ''],
    ['hydTRed', 'EIS', 'HYD T 빨강', 135, '°C', 'FLM 1.10 EIS', '120~135 노랑 · MFD Aircraft Status 에만'],
    ['oeiBlink', 'EIS', 'OEI 남은 시간 깜빡임', 5, 's', 'FLM 1.10 EIS', '마지막 5초'],
    // ── 속도(KIAS) ──
    ['vAfcsOff', '속도', 'AFCS OFF VNE', 130, 'KIAS', 'FLM 1.2', ''],
    ['vOei', '속도', 'OEI VNE', 120, 'KIAS', 'FLM 1.2.3', ''],
    ['vIce', '속도', '착빙 조건 VNE', 120, 'KIAS', 'FLM 1.2.8', ''],
    ['vSide', '속도', '측방 · 후진 비행', 35, 'kt', 'FLM 1.2.4', '후진 지상 활주 금지'],
    ['vSrch', '속도', '탐조등 펼치기', 110, 'KIAS', 'FLM 1.2', '펼친 뒤 VNE'],
    ['vLdg', '속도', '착륙등 펼치기', 130, 'KIAS', 'FLM 1.2', '펼친 뒤 VNE'],
    ['vWiper', '속도', '와이퍼 작동', 110, 'KIAS', 'FLM 1.2', ''],
    ['vDoorOp', '속도', '객실 문 여닫기', 60, 'KIAS', 'FLM 1.2', '조종석 문 떼기 금지 · 미닫이 창은 호버에서만'],
    ['vDoorLock', '속도', '객실 문 · 창 활짝 열어 잠금', 140, 'KIAS', 'FLM 1.2', ''],
    ['vCowl', '속도', '카울 풀림 · 앞유리 손상', 75, 'KIAS', 'FLM 1.2', ''],
    ['vPedal', '속도', '급한 페달 금지 속도', 80, 'KIAS', 'FLM 1.3.2.2', ''],
    ['vHoistRod', '속도', '호이스트 중 강하율', 1000, 'fpm', 'FLM 5.23', '그림 6'],
    // ── 운용 한계 ──
    ['paMax', '운용', '최대 기압고도', 14000, 'ft', 'FLM 1.8', ''],
    ['paIce', '운용', '착빙 조건 최대 기압고도', 10000, 'ft', 'FLM 1.2.8', ''],
    ['oatMin', '운용', '최저 외기', -32, '°C', 'FLM 1.8', ''],
    ['oatIsa', '운용', '최고 외기(ISA +)', 28, '°C', 'FLM 1.8', ''],
    ['oatIce', '운용', '착빙 조건 최저 외기', -30, '°C', 'FLM 1.2.8', ''],
    ['pitMax', '운용', '피치', 30, '°', 'FLM 1.3', '±'],
    ['bnkMax', '운용', '롤', 60, '°', 'FLM 1.3', '±'],
    ['yawHov', '운용', '호버 선회율', 60, '°/s', 'FLM 1.3', ''],
    ['bnkSys', '운용', '부스트 펌프 고장 · #M/R ACT · 비상 유압 펌프만', 30, '°', 'FLM 1.2', '경사 — 1 · 2 F/L PRES 면 초과 기록'],
    ['paBp', '운용', '부스트 펌프 고장(F/L PRES) 기압고도', 5000, 'ft', 'FLM 1.2 · 3.1 CAS', '1 · 2 F/L PRES — 연료량 · 시간 조건 없음 · X-FEED 뒤 PRACTICABLE(둘이면 POSSIBLE)'],
    ['pitFuelLow', '운용', 'FUEL LOW 착륙 피치', 10, '°', 'FLM 3.1 CAS · CL', '1 · 2 FUEL LOW(156 · 163 lb) — 급기동 금지 · 시간 조건 없음'],
    ['vsIce', '운용', '착빙 조건 승강률', 1500, 'fpm', 'FLM 1.2.8', '±'],
    ['bnkIce', '운용', '착빙 조건 경사', 30, '°', 'FLM 1.2.8', ''],
    ['slopeUp', '운용', '경사지 착륙(오르막 · 옆)', 12, '°', 'FLM 1.2', '내리막 6°'],
    ['slopeDn', '운용', '경사지 착륙(내리막)', 6, '°', 'FLM 1.2', ''],
    ['gwMin', '운용', '최소 총중량', 12240, 'lb', 'FLM 1.4 · Part 2 6.1~6.6', ''],
    ['gwMax', '운용', '최대 총중량(기내)', 19200, 'lb', 'FLM 1.4 · Part 2 6.1~6.6', ''],
    ['gwExt', '운용', '최대 총중량(외부 하중)', 19700, 'lb', 'FLM 1.4 · Part 2 6.1~6.6', ''],
  ];
  // 줄마다 정확한 쪽 · 개정 — { id: { page, rev } } (없으면 그 절의 쪽 범위 · 지금 개정)
  const KUH_LIM_SRC = {
    mgbEmP: { page: 'SDS 63-40-00 p.7', rev: 'FLM Rev.006 CAS' }, mgbEmPlo: { page: 'SDS 63-40-00 p.7', rev: 'FLM Rev.006 CAS' },
  };
  // 절 → 쪽 범위(요약서 16 주제 4) — 앞머리가 가장 길게 맞는 것 · 3장 비상은 점검표 쪽
  const KUH_LIM_PAGE = [
    ['FLM 1.1', '1.1-1'], ['FLM 1.2', '1.2-1~3'], ['FLM 1.3', '1.3-1~6'], ['FLM 1.4', '1.4-1~3'], ['FLM 1.5', '1.5-1~2'], ['FLM 1.6', '1.6-1'],
    ['FLM 1.7', '1.7-1'], ['FLM 1.8', '1.8-1~2'], ['FLM 1.10', '1.10-1~13'], ['FLM 3.', 'CL 54~90'], ['SDS 63-40-00', '63-40-00 p.7'],
  ];
  function _kPage(sec) {
    let best = null;
    KUH_LIM_PAGE.forEach(([p, pg]) => {
      if (sec.startsWith(p) && (p.endsWith('.') || /^($|[\s.·])/.test(sec.slice(p.length))) && (!best || p.length > best[0].length)) best = [p, pg];
    });
    return best ? best[1] : '';
  }
  function _kRev(sec) { const M = KUH_LIM_META; return /^(SDS|AWL|AMM)/.test(sec) ? M.revSds : /^CL/.test(sec) ? M.revCl : M.rev; }
  // 출처 칸 — 절 · 쪽 · 개정
  function _kSrcCell(id, sec) { const s = KUH_LIM_SRC[id] || {}; return `${sec} · 쪽 ${s.page || _kPage(sec) || '—'} · 개정 ${s.rev || _kRev(sec)}`; }
  const KUH_LIM = {};
  // 줄 더하기 — 다른 파일(36g 계통 2 …)이 제 묶음의 교범 값을 같은 표에 넣는다(같은 id 는 바꾼다)
  function kuhLimAdd(rows) {
    rows.forEach(r => {
      const [id, grp, name, v, unit, sec, note] = r, i = KUH_LIM_ROWS.findIndex(x => x[0] === id);
      if (i >= 0) KUH_LIM_ROWS[i] = r; else KUH_LIM_ROWS.push(r);
      KUH_LIM[id] = { id, grp, name, v, unit, sec, note };
    });
  }
  kuhLimAdd(KUH_LIM_ROWS.slice());
  function kuhLimV(id) { const r = KUH_LIM[id]; return r ? r.v : NaN; }
  function kuhLimSrc(id) {
    const r = KUH_LIM[id]; if (!r) return '';
    return `${KUH_LIM_META.doc} · ${_kSrcCell(id, r.sec)}`;
  }

  // ── 지금의 엔진 모드 — AEO · OEI HI/LO · 훈련(TRNG) HI/LO ──
  function kuhEngMode() {
    if (!simModeOn || typeof simEng === 'undefined' || simEng !== 1) return 'AEO';
    const lo = typeof simOeiMode !== 'undefined' && simOeiMode === 'LOW';
    return (typeof simEngTrng !== 'undefined' && simEngTrng ? 'TRN_' : 'OEI_') + (lo ? 'LO' : 'HI');
  }
  function _kIas() { return Number.isFinite(S.spd) ? S.spd : 0; }

  // ── ② 토크 띠 — 01-state.js tqLimitCont · tqLimitRed · tqScaleMax 가 이 걸이를 거친다 ──
  //   AEO: 70 KIAS 위 녹 0~100 · 빨강 >100(노랑 없음) · 70 KIAS 아래 녹 0~100 · 노랑 100~114 · 빨강 >114
  //   OEI: 녹 0~145 · 노랑 145~165 · 빨강 >165 · 훈련: 녹 0~127 · 노랑 127~145 · 빨강 >145 — 한 엔진은 눈금을 180 까지
  function kuhTqBands(mode = kuhEngMode(), ias = _kIas()) {
    if (mode === 'AEO') return { cont: kuhLimV('tqAeo'), red: ias >= kuhLimV('tqAeoFastV') ? kuhLimV('tqAeo') : kuhLimV('tqAeoSlowRed') };
    if (mode.startsWith('TRN')) return { cont: kuhLimV('tqTrn'), red: kuhLimV('tqTrnRed'), max: 180 };
    return { cont: kuhLimV('tqOei'), red: kuhLimV('tqOeiRed'), max: 180 };
  }
  appHook('tqLim', o => (KUH_HUMS ? Object.assign({}, o, kuhTqBands()) : o));

  // ── EIS 띠 하나 — 'g' · 'y' · 'r' 과 계기 선([값, 색]) ──
  const KUH_COL = { y: '#ffcc00', r: '#ff3030' };
  function _kNoPower(P) {
    if (!P) return false;
    const np = Math.max(P.e1 ? P.e1.np || 0 : 0, P.e2 ? P.e2.np || 0 : 0);
    return (P.nr || 0) >= np + kuhLimV('nrSplit');
  }
  function kuhEisBand(p, v, P) {
    if (!Number.isFinite(v)) return 'g';
    const L = kuhLimV, mode = kuhEngMode();
    switch (p) {
      case 'tgt': {
        const T = _kTgtBands(mode); return v > T.red ? 'r' : v > T.yel ? 'y' : 'g';
      }
      case 'ng': return v > L('ngRed') ? 'r' : v > L('ngYel') ? 'y' : 'g';
      case 'np': return v > L('npRed') ? 'r' : v > L('npYel') ? 'y' : 'g';
      case 'nr':
        if (_kNoPower(P)) return (v < L('nrOffLoRed') || v > L('nrOffHiRed')) ? 'r' : (v < L('nrOffLo') || v > L('nrOffHi')) ? 'y' : 'g';
        return (v < L('nrOnLo') || v > L('nrOnHi')) ? 'r' : 'g';
      case 'eot': return (v < 0 || v > L('eotRed')) ? 'r' : v > L('eotYel') ? 'y' : 'g';
      case 'eop': return (v < L('eopRedLo') || v > L('eopRedHi')) ? 'r' : (v < L('eopYelLo') || v > L('eopYelHi')) ? 'y' : 'g';
      case 'mgbT': return v > L('mgbTRed') ? 'r' : v <= -10 ? 'y' : 'g';
      case 'mgbP': return v < L('mgbPRed') ? 'r' : 'g';
      case 'hyd': return (v < L('hydRedLo') || v > L('hydRedHi')) ? 'r' : (v < L('hydGrnLo') || v > L('hydGrnHi')) ? 'y' : 'g';
      default: return 'g';
    }
  }
  // TGT 띠 — AEO 녹 ≤892 · 노 892~951 · 빨 >951 / OEI HI 노 951~974 · 빨 >974 / OEI LO 빨 >951 / 훈련 HI 노 927~951 · 빨 >951 / 훈련 LO 빨 >927
  function _kTgtBands(mode) {
    const L = kuhLimV;
    if (mode === 'OEI_HI') return { yel: L('tgtAeoRed'), red: L('tgtOeiHiRed') };
    if (mode === 'OEI_LO') return { yel: L('tgtAeo'), red: L('tgtOeiLoRed') };
    if (mode === 'TRN_HI') return { yel: L('tgtTrnHi'), red: L('tgtTrnHiRed') };
    if (mode === 'TRN_LO') return { yel: L('tgtTrnLoRed'), red: L('tgtTrnLoRed') };
    return { yel: L('tgtAeo'), red: L('tgtAeoRed') };
  }
  // 계기 선 · 눈금 끝 — 18-system.js SYSTEM 막대 · 03-pfd.js NP/NR 막대
  function kuhEisScale(p, P) {
    const L = kuhLimV, y = KUH_COL.y, r = KUH_COL.r;
    switch (p) {
      case 'tgt': { const T = _kTgtBands(kuhEngMode()); return { max: 1050, lines: T.yel === T.red ? [[T.red, r]] : [[T.red, r], [T.yel, y]] }; }
      case 'ng': return { max: 110, lines: [[L('ngRed'), r], [L('ngYel'), y]] };
      case 'np': return { max: 120, lines: [[L('npRed'), r], [L('npYel'), y]] };
      case 'nr': return _kNoPower(P)
        ? { max: 120, lines: [[L('nrOffHiRed'), r], [L('nrOffHi'), y], [L('nrOffLo'), y], [L('nrOffLoRed'), r]] }
        : { max: 120, lines: [[L('nrOnHi'), r], [L('nrOnLo'), r]] };
      case 'eot': return { max: 160, lines: [[L('eotRed'), r], [L('eotYel'), y]] };
      case 'eop': return { max: 220, lines: [[L('eopRedHi'), r], [L('eopYelHi'), y], [L('eopYelLo'), y], [L('eopRedLo'), r]] };
      case 'mgbT': return { max: 140, lines: [[L('mgbTRed'), r]] };
      case 'mgbP': return { max: 80, lines: [[L('mgbPRed'), r]] };
      case 'hyd': return { max: 4000, lines: [[L('hydRedHi'), r], [L('hydGrnHi'), y], [L('hydGrnLo'), y], [L('hydRedLo'), r]] };
      default: return null;
    }
  }

  // ── ③ 시간 한계 · 초과 기록 ──
  // 칸마다 지금 든 구간: { z: 'ok' | 띠 이름, allow: 그 띠에서 허용된 시간(s · 빨강은 0), lim: 한계 글, id: 출처 id }
  //   띠에 든 시간을 세다가 허용 시간을 넘기거나(시간 한계) 빨강에 들면(곧바로) '넘음' 한 건을 연다 — 녹색으로 돌아오면 닫는다
  const kuhExc = { list: [], open: {}, zt: {}, t: 0, lastT: 0, flags: {}, prev: {} };
  const KUH_EXC_MAX = 300;
  function _kTq(v, ias, mode) {
    const L = kuhLimV;
    if (mode === 'AEO') {
      if (ias >= L('tqAeoFastV')) return v > L('tqAeo') ? { z: 'red', allow: 0, lim: `70 KIAS 위 >${L('tqAeo')}%`, id: 'tqAeoFastV' } : null;
      if (v > L('tqAeoSlowRed')) {
        if (ias <= 35 && v <= L('tqAeoTr')) return { z: 'tr', allow: L('tqAeoTrT'), lim: `35 KIAS 이하 114~125% ${L('tqAeoTrT')}초`, id: 'tqAeoTrT' };
        return { z: 'red', allow: 0, lim: `>${L('tqAeoSlowRed')}%`, id: 'tqAeoSlowRed' };
      }
      return v > L('tqAeo') ? { z: 'yel', allow: L('tqAeoSlowT'), lim: `101~113% ${L('tqAeoSlowT') / 60}분`, id: 'tqAeoSlowT' } : null;
    }
    if (mode.startsWith('TRN')) return v > L('tqTrnRed') ? { z: 'red', allow: 0, lim: `훈련 >${L('tqTrnRed')}%`, id: 'tqTrnRed' } : null;
    if (v > L('tqOeiTr')) return { z: 'red', allow: 0, lim: `OEI >${L('tqOeiTr')}%`, id: 'tqOeiTr' };
    if (v > L('tqOeiRed')) return { z: 'tr', allow: L('tqOeiTrT'), lim: `OEI 166~171% ${L('tqOeiTrT')}초`, id: 'tqOeiTrT' };
    return v > L('tqOei') ? { z: 'yel', allow: L('tqOeiT'), lim: `OEI 145~165% 2.5분`, id: 'tqOeiT' } : null;
  }
  function _kTgt(v, mode) {
    const L = kuhLimV;
    if (mode === 'OEI_HI') {
      if (v > L('tgtOeiTr')) return { z: 'red', allow: 0, lim: `OEI >${L('tgtOeiTr')}°C`, id: 'tgtOeiTr' };
      if (v > L('tgtOeiHiRed')) return { z: 'tr', allow: L('tgtOeiTrT'), lim: `OEI 975~1,020°C ${L('tgtOeiTrT')}초`, id: 'tgtOeiTrT' };
      return v > L('tgtAeoRed') ? { z: 'yel', allow: L('tgtOeiHiT'), lim: 'OEI HI 952~974°C 2.5분', id: 'tgtOeiHiT' } : null;
    }
    const T = _kTgtBands(mode);
    if (v > T.red) return { z: 'red', allow: 0, lim: `${mode === 'AEO' ? 'AEO' : mode.replace('_', ' ')} >${T.red}°C`, id: mode === 'AEO' ? 'tgtAeoRed' : mode === 'OEI_LO' ? 'tgtOeiLoRed' : mode === 'TRN_HI' ? 'tgtTrnHiRed' : 'tgtTrnLoRed' };
    if (mode !== 'AEO' && mode !== 'OEI_LO') return null;
    if (v > L('tgtAeo10b')) return { z: 'y10', allow: L('tgtAeo10'), lim: '928~951°C 10분', id: 'tgtAeo10' };
    return v > L('tgtAeo') ? { z: 'y30', allow: L('tgtAeo30'), lim: '893~927°C 30분', id: 'tgtAeo30' } : null;
  }
  // 교범에 숫자가 없어 정한 값(교관 조정값 · 보완 16 묶음 5)
  //   fuelLowAgl — FUEL LOW '착륙 피치 10° 이내' 를 재기 시작하는 전파고도(ft)
  const K5 = { fuelLowAgl: 100 };
  // 지금 넘을 수 있는 칸들 — [키, 이름, 값, 단위, 구간]
  // 다른 파일(36g 계통 2)이 칸을 더한다 — appHook('kuhLimChecks', (out, air, ias) => out)
  function kuhLimChecks() {
    const ias = _kIas(), air = !_simOnGndK();
    return appHookPipe('kuhLimChecks', _kChecks(ias, air), air, ias);
  }
  function _kChecks(ias, air) {
    const out = [], L = kuhLimV, mode = kuhEngMode();
    let P = null; try { P = engParams(); } catch (e) { _swallow(e); }
    if (P) {
      [1, 2].forEach(n => {
        const e = P['e' + n]; if (!e || !(e.ng > 50)) return;           // 도는 엔진만
        const tq = e.tq || 0;
        out.push([`TQ${n}`, `TQ${n}`, tq, '%', _kTq(tq, ias, mode)]);
        out.push([`TGT${n}`, `TGT${n}`, e.tgt, '°C', _kTgt(e.tgt, mode)]);
        out.push([`NG${n}`, `NG${n}`, e.ng, '%', e.ng > L('ngRed') ? { z: 'red', allow: 0, lim: `>${L('ngRed')}%`, id: 'ngRed' } : null]);
        const np = e.np || 0;
        out.push([`NP${n}`, `NP${n}`, np, '%', np > L('npRed') ? { z: 'red', allow: 0, lim: `>${L('npRed')}%`, id: 'npRed' } : np > L('npYel') ? { z: 'yel', allow: L('npT'), lim: `104~119% ${L('npT')}초`, id: 'npT' } : null]);
      });
      // NR — 공중에서만(시동 · 멈춤 중 지상의 낮은 NR 은 넘음이 아니다)
      if (air) {
        const nr = P.nr || 0;
        let z = null;
        if (_kNoPower(P)) {
          if (nr < L('nrOffLoRed') || nr > L('nrOffHiRed')) z = { z: 'red', allow: 0, lim: `무동력 <${L('nrOffLoRed')} · >${L('nrOffHiRed')}%`, id: 'nrOffHiRed' };
          else if (nr > L('nrOffHi') + 1) z = { z: 'yel', allow: L('nrOffT'), lim: `무동력 111~114% ${L('nrOffT')}초`, id: 'nrOffT' };
        } else if (nr < L('nrOnLo') || nr > L('nrOnHi')) z = { z: 'red', allow: 0, lim: `동력 ${L('nrOnLo')}~${L('nrOnHi')}% 밖`, id: 'nrOnLo' };
        out.push(['NR', 'NR', nr, '%', z]);
      }
    }
    if (!air) return out;
    // ── ④ 속도 · 운용 한계(공중) ──
    const side = Math.abs(typeof simLat === 'number' ? simLat : 0), back = Math.max(0, -(S.spd || 0));
    const sb = Math.max(side, back);
    out.push(['SIDE', back > side ? '후진 비행' : '측방 비행', sb, 'kt', (S.spd || 0) < 40 && sb > L('vSide') ? { z: 'red', allow: 0, lim: `>${L('vSide')} kt`, id: 'vSide' } : null]);
    const pit = S.pit || 0, bnk = S.bnk || 0;
    out.push(['PIT', '피치', pit, '°', Math.abs(pit) > L('pitMax') ? { z: 'red', allow: 0, lim: `±${L('pitMax')}°`, id: 'pitMax' } : null]);
    const ice = typeof envIce !== 'undefined' && envIce.cond;
    const bLim = ice ? L('bnkIce') : L('bnkMax');
    out.push(['BNK', '롤', bnk, '°', Math.abs(bnk) > bLim ? { z: 'red', allow: 0, lim: `±${bLim}°${ice ? '(착빙)' : ''}`, id: ice ? 'bnkIce' : 'bnkMax' } : null]);
    const yaw = typeof simYawRate === 'number' ? simYawRate : 0;
    out.push(['YAW', '호버 선회율', Math.abs(yaw), '°/s', ias < 30 && Math.abs(yaw) > L('yawHov') ? { z: 'red', allow: 0, lim: `${L('yawHov')}°/s`, id: 'yawHov' } : null]);
    const pa = kuhPressAltFt(), paLim = ice ? L('paIce') : L('paMax');
    out.push(['PA', '기압고도', pa, 'ft', pa > paLim ? { z: 'red', allow: 0, lim: `${paLim.toLocaleString()} ft${ice ? '(착빙)' : ''}`, id: ice ? 'paIce' : 'paMax' } : null]);
    let oat = 15; try { oat = oatNowC(); } catch (e) { _swallow(e); }
    const isaMax = 15 - 1.98 * pa / 1000 + L('oatIsa'), oMin = ice ? L('oatIce') : L('oatMin');
    out.push(['OAT', '외기', oat, '°C', oat < oMin ? { z: 'red', allow: 0, lim: `${oMin}°C 아래`, id: ice ? 'oatIce' : 'oatMin' } : oat > isaMax ? { z: 'red', allow: 0, lim: `ISA+${L('oatIsa')}`, id: 'oatIsa' } : null]);
    if (ice) out.push(['VSI', '착빙 승강률', Math.abs(S.vs || 0), 'fpm', Math.abs(S.vs || 0) > L('vsIce') ? { z: 'red', allow: 0, lim: `±${L('vsIce')} fpm(착빙)`, id: 'vsIce' } : null]);
    let gw = 0; try { if (typeof perfWeightLb === 'function') gw = perfWeightLb(); } catch (e) { _swallow(e); }
    const ext = typeof kuhWb !== 'undefined' && kuhWb.ext, gLim = ext ? L('gwExt') : L('gwMax');
    if (gw > 0) out.push(['GW', '총중량', gw, 'lb', gw > gLim + 0.5 ? { z: 'red', allow: 0, lim: `${gLim.toLocaleString()} lb${ext ? '(외부 하중)' : ''}`, id: ext ? 'gwExt' : 'gwMax' } : null]);
    // 1 · 2 F/L PRES(그 엔진 라인 압력 5 psi 아래 — 승압 펌프 멈춤) — 경사 30° · 기압고도 5,000 ft 를 넘지 않는다(연료량 · 시간 조건 없음)
    [1, 2].forEach(n => {
      const e = P && P['e' + n]; if (!e || !(e.ng > 50) || !fuelPresLow(n)) return;
      out.push([`FLP${n}B`, `${n} F/L PRES 경사`, Math.abs(bnk), '°', Math.abs(bnk) > L('bnkSys') ? { z: 'red', allow: 0, lim: `±${L('bnkSys')}°(${n} F/L PRES)`, id: 'bnkSys' } : null]);
      out.push([`FLP${n}A`, `${n} F/L PRES 기압고도`, pa, 'ft', pa > L('paBp') ? { z: 'red', allow: 0, lim: `${L('paBp').toLocaleString()} ft(${n} F/L PRES)`, id: 'paBp' } : null]);
    });
    // 1 · 2 FUEL LOW — 착륙(전파고도 K5.fuelLowAgl ft 아래)에서 피치 10° 안(시간 조건 없음)
    const fl = [1, 2].filter(n => fuelLow(n));
    if (fl.length) {
      let agl = 9999; try { agl = radarAltFt(); } catch (e) { _swallow(e); }
      if (agl <= K5.fuelLowAgl) out.push(['FLOWP', `${fl.join(' · ')} FUEL LOW 착륙 피치`, Math.abs(pit), '°', Math.abs(pit) > L('pitFuelLow') ? { z: 'red', allow: 0, lim: `±${L('pitFuelLow')}°(FUEL LOW 착륙)`, id: 'pitFuelLow' } : null]);
    }
    // 와이퍼 — 110 KIAS 넘어 돌린다
    let wp = 'OFF'; try { wp = ovhdGet('wiper') || 'OFF'; } catch (e) { _swallow(e); }
    const wOn = wp === 'LOW' || wp === 'HI';
    out.push(['WIPER', '와이퍼', ias, 'KIAS', wOn && ias > L('vWiper') ? { z: 'red', allow: 0, lim: `${L('vWiper')} KIAS`, id: 'vWiper' } : null]);
    return out;
  }
  function _simOnGndK() { try { return typeof _simOnGnd === 'undefined' ? (S.alt || 0) < 5 : !!_simOnGnd; } catch (e) { return true; } }
  // 기압고도 — 그 지역 실제 기압(METAR QNH)에서의 STD(1013.25) 높이(01-state.js pressAltFt · BARO 노브와는 무관)
  function kuhPressAltFt() { return pressAltFt(); }
  // 순간 사건(펼치기 · 급한 페달) — 한 번 적는다(같은 것은 5초 안에 다시 적지 않는다)
  function _kPulse(key, name, v, unit, lim, id) {
    const now = kuhExc.t;
    if (kuhExc.flags[key] && now - kuhExc.flags[key] < 5) return;
    kuhExc.flags[key] = now;
    _kOpen(key, name, v, unit, { z: 'red', allow: 0, lim, id });
    _kClose(key);
  }
  function _kOpen(key, name, v, unit, z) {
    const e = { key, name, unit, t0: kuhExc.t, fdrT: _kFdrT(), dur: 0, over: 0, peak: v, v0: v, lim: z.lim, id: z.id, src: kuhLimSrc(z.id), z: z.z };
    kuhExc.open[key] = e;
    kuhExc.list.push(e); if (kuhExc.list.length > KUH_EXC_MAX) kuhExc.list.shift();
    const vt = _kFmt(v, unit);
    const msg = `한계 넘음 — ${name} ${vt} (${z.lim})`;
    // 토크 빨강은 강평이 이미 '토크 한계 넘음'으로 적는다(28-debrief.js tqOver) — 같은 사건을 두 번 세지 않게 시간 한계 넘음만 적는다
    if (!(/^TQ/.test(key) && z.z === 'red')) { try { fdrNote(`${msg} · ${KUH_LIM[z.id] ? KUH_LIM[z.id].sec : ''}`, 'err'); } catch (er) { _swallow(er); } }
    try { uiToast(msg, 'err', 3000); } catch (er) { _swallow(er); }
    appHookRun('kuhExceed', e);
  }
  function _kClose(key) {
    const e = kuhExc.open[key]; if (!e) return;
    delete kuhExc.open[key];
    if (e.dur >= 1) { try { fdrNote(`초과 끝 — ${e.name} ${e.dur.toFixed(1)}초 · 최고 ${_kFmt(e.peak, e.unit)}`, ''); } catch (er) { _swallow(er); } }
  }
  function _kFdrT() { try { return (typeof fdr !== 'undefined' && fdr.on) ? fdr.t : null; } catch (e) { return null; } }
  function _kFmt(v, unit) {
    if (!Number.isFinite(v)) return '—';
    const d = unit === '%' || unit === '°' ? 1 : 0;
    return `${v.toFixed(d)}${unit === '°C' || unit === '%' || unit === '°' ? '' : ' '}${unit}`;
  }
  // 한 박자 — dt 는 시뮬 시간(초)
  function kuhLimStep(dt) {
    if (!(dt > 0)) return;
    kuhExc.t += dt;
    const seen = {};
    kuhLimChecks().forEach(([key, name, v, unit, z]) => {
      seen[key] = 1;
      const o = kuhExc.open[key];
      if (!z) { delete kuhExc.zt[key]; if (o) _kClose(key); return; }
      const zt = kuhExc.zt[key] || (kuhExc.zt[key] = {});
      zt[z.z] = (zt[z.z] || 0) + dt;                                         // 그 띠에 든 시간(녹색으로 돌아오면 지운다)
      const over = z.z === 'red' || zt[z.z] > z.allow;
      if (over && !o) _kOpen(key, name, v, unit, z);
      const e = kuhExc.open[key];
      if (e) {
        e.dur += dt; e.over = z.z === 'red' ? e.dur : Math.max(e.over, zt[z.z] - z.allow);
        if (Math.abs(v) > Math.abs(e.peak)) e.peak = v;
        if (z.z === 'red' && e.z !== 'red') { e.z = 'red'; e.lim = z.lim; e.id = z.id; e.src = kuhLimSrc(z.id); }
      }
    });
    Object.keys(kuhExc.open).forEach(k => { if (!seen[k]) _kClose(k); });   // 엔진이 멎었거나 땅에 내렸다
    _kEdges();
  }
  // 펼치기 · 급한 페달 — 바뀌는 순간을 본다
  function _kEdges() {
    const p = kuhExc.prev, ias = _kIas(), air = !_simOnGndK();
    let srch = false, ldgMove = false, yaw = 0;
    try { if (typeof kgLt !== 'undefined') { srch = !!kgLt.srch; ldgMove = kgLt.ldgTgt !== null && kgLt.ldgTgt !== undefined || (p.ldgE !== undefined && Math.abs(kgLt.ldgE - p.ldgE) > 0.2); p.ldgE = kgLt.ldgE; } } catch (e) { _swallow(e); }
    if (air && srch && p.srch === false && ias > kuhLimV('vSrch')) _kPulse('SRCH', '탐조등 펼침', ias, 'KIAS', `${kuhLimV('vSrch')} KIAS 위에서 펼침`, 'vSrch');
    if (air && ldgMove && ias > kuhLimV('vLdg')) _kPulse('LDG', '착륙등 펼침', ias, 'KIAS', `${kuhLimV('vLdg')} KIAS 위에서 펼침`, 'vLdg');
    p.srch = srch;
    try { if (typeof simModeAxes === 'function') yaw = simModeAxes().yaw || 0; } catch (e) { _swallow(e); }
    // 급한 페달 — 0.3초 안에 페달 행정의 60% 넘게 움직임(80 KIAS 위 — 꼬리 구조 하중)
    const hist = p.yawH || (p.yawH = []);
    hist.push([kuhExc.t, yaw]); while (hist.length && kuhExc.t - hist[0][0] > 0.3) hist.shift();
    const span = hist.reduce((m, [, y]) => Math.max(m, Math.abs(y - yaw)), 0);
    if (air && ias >= kuhLimV('vPedal') && span > 1.2) _kPulse('PEDAL', '급한 페달', ias, 'KIAS', `${kuhLimV('vPedal')} KIAS 위 급한 페달`, 'vPedal');
  }
  function kuhLimTick(now) {
    const last = kuhExc.lastT; kuhExc.lastT = now;
    if (!last || !KUH_HUMS || !simModeOn) return;
    let k = 1; try { k = simRate(); } catch (e) { _swallow(e); }
    kuhLimStep(Math.min(1, (now - last) / 1000) * k);
  }
  function kuhExcClear() { kuhExc.list.length = 0; kuhExc.open = {}; kuhExc.zt = {}; kuhExc.flags = {}; _kRender(); }
  // 칸마다 모아 보기 — 건수 · 넘은 시간 합 · 허용 넘긴 시간 합 · 최고값
  function kuhExcSummary(list = kuhExc.list) {
    const m = {};
    list.forEach(e => {
      const s = m[e.key] || (m[e.key] = { key: e.key, name: e.name, unit: e.unit, n: 0, dur: 0, over: 0, peak: e.peak });
      s.n++; s.dur += e.dur; s.over += e.over; if (Math.abs(e.peak) > Math.abs(s.peak)) s.peak = e.peak;
    });
    return Object.values(m);
  }
  if (KUH_HUMS) frameOn('kuhLim', kuhLimTick, 10);

  // ── 📖 교범 한계 · 초과 기록 창(🧰 도구) ──
  let _klTab = 'exc', _klGrp = 'EIS';
  const _klWin = appModal('kuhlim-wrap', {
    cls: 'diag-like', attr: 'kl',
    onClick(v) {
      if (v === 'clear') kuhExcClear();
      else if (v === 'csv') kuhExcCsv();
      else if (v.startsWith('tab:')) _klTab = v.slice(4);
      else if (v.startsWith('grp:')) _klGrp = v.slice(4);
      _kRender();
    },
    onOpen: () => { _kRender(); frameOn('kuhLimWin', _kRender, 1); },
    onClose: () => frameOff('kuhLimWin'),
  });
  function kuhLimOpen(tab) { if (tab) _klTab = tab; _klWin.open(); }
  function _kTime(s) { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  function _kRender() {
    const w = document.getElementById('kuhlim-wrap'); if (!w || w.style.display !== 'flex') return;
    const tabs = [['exc', '⏱ 초과 기록'], ['db', '📖 교범 한계 · 출처']].map(([k, t]) => `<button class="sim-btn${_klTab === k ? ' on' : ''}" data-kl="tab:${k}">${t}</button>`).join(' ');
    let body = '';
    if (_klTab === 'exc') {
      const S1 = kuhExcSummary(), open = Object.keys(kuhExc.open);
      const mode = kuhEngMode(), tb = kuhTqBands();
      body = `<div class="set-note">지금: ${mode.replace('_', ' ')} · TQ 녹색 ~${tb.cont}% · 빨강 >${tb.red}%${KUH_HUMS ? '' : ' · <b>흰수리(KUH-1CG)에서만 기록합니다</b>'}${simModeOn ? '' : ' · SIM 모드에서 기록합니다'}</div>` +
        (open.length ? `<div class="set-note" style="color:#ff5555"><b>넘는 중 — ${open.map(k => escHtml(kuhExc.open[k].name)).join(' · ')}</b></div>` : '') +
        (S1.length ? `<table class="kl-tbl"><tr><th>칸</th><th>건수</th><th>넘은 시간</th><th>허용 넘김</th><th>최고</th></tr>${S1.map(s => `<tr><td>${escHtml(s.name)}</td><td>${s.n}</td><td>${_kTime(s.dur)}</td><td>${_kTime(s.over)}</td><td>${_kFmt(s.peak, s.unit)}</td></tr>`).join('')}</table>` : '<div class="set-note">아직 넘은 한계가 없습니다.</div>') +
        (kuhExc.list.length ? `<div class="set-note" style="margin-top:8px"><b>사건(최근 ${Math.min(40, kuhExc.list.length)}건)</b></div><table class="kl-tbl"><tr><th>시작</th><th>칸</th><th>한계</th><th>길이</th><th>최고</th><th>출처</th></tr>${kuhExc.list.slice(-40).reverse().map(e => `<tr${kuhExc.open[e.key] === e ? ' style="color:#ff5555"' : ''}><td>${_kTime(e.fdrT != null ? e.fdrT : e.t0)}</td><td>${escHtml(e.name)}</td><td>${escHtml(e.lim)}</td><td>${e.dur.toFixed(1)}s</td><td>${_kFmt(e.peak, e.unit)}</td><td style="font-size:11px">${escHtml(e.src)}</td></tr>`).join('')}</table>` : '') +
        `<div class="set-row" style="margin-top:8px"><span>시간 한계(5분 · 2.5분 · 30분 · 10분 · 20초 · 12초)는 그 띠에 든 때부터 셉니다 · 빨강은 곧바로</span><div><button class="sim-btn" data-kl="csv">CSV</button> <button class="sim-btn" data-kl="clear">지우기</button></div></div>`;
    } else {
      const grps = [...new Set(KUH_LIM_ROWS.map(r => r[1]))];
      body = `<div style="display:flex;flex-wrap:wrap;gap:4px;margin:6px 0">${grps.map(g => `<button class="sim-btn${_klGrp === g ? ' on' : ''}" data-kl="grp:${escHtml(g)}">${escHtml(g)}</button>`).join('')}</div>` +
        `<table class="kl-tbl"><tr><th>항목</th><th>값</th><th>출처</th><th>비고</th></tr>${KUH_LIM_ROWS.filter(r => r[1] === _klGrp).map(([id, , name, v, unit, sec, note]) => {
          return `<tr><td>${escHtml(name)}</td><td><b>${typeof v === 'number' ? v.toLocaleString() : escHtml(String(v))}</b> ${escHtml(unit)}</td><td style="font-size:11px">${escHtml(_kSrcCell(id, sec))}</td><td style="font-size:11px">${escHtml(note || '')}</td></tr>`;
        }).join('')}</table>` +
        `<div class="set-note">출처: ${escHtml(KUH_LIM_META.doc)} — ${escHtml(KUH_LIM_META.from)} · 확인 ${KUH_LIM_META.checked}<br>개정: ${escHtml(KUH_LIM_META.hist)}<br>쪽은 그 절의 쪽 범위입니다 — 정확한 쪽은 원본 교범으로 확인해 적습니다(js/36f-kuhlim.js KUH_LIM_SRC). 실제 운용은 원본 교범을 따릅니다.</div>`;
    }
    const html = `<div class="set-box diag-box"><div class="set-bar"><b>📖 교범 한계 · 초과 기록(흰수리)</b><button class="sim-btn" data-kl="x">✕</button></div><div style="margin:6px 0">${tabs}</div>${body}</div>`;
    if (w._h !== html) { w._h = html; w.innerHTML = html; }
  }
  function kuhExcCsv() {
    const H = ['start_s', 'param', 'limit', 'duration_s', 'time_over_s', 'peak', 'unit', 'source'];
    const q = s => `"${String(s).replace(/"/g, '""')}"`;
    const rows = kuhExc.list.map(e => [(e.fdrT != null ? e.fdrT : e.t0).toFixed(1), e.name, e.lim, e.dur.toFixed(1), e.over.toFixed(1), Number.isFinite(e.peak) ? e.peak.toFixed(1) : '', e.unit, e.src].map(q).join(','));
    appDownload('kuh-exceedance.csv', '﻿' + [H.join(','), ...rows].join('\n'), 'text/csv');
  }
  appRegister({ kuhLimOpen });
  Object.assign(self, { KUH_LIM, kuhLimAdd, kuhLimV, kuhLimSrc, kuhEngMode, kuhEisBand, kuhEisScale, kuhExc, kuhLimChecks, kuhPressAltFt, kuhLimStep, kuhLimTick, kuhExcClear, kuhExcSummary, kuhLimOpen });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
