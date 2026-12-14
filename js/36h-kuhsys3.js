'use strict';
// ══════════════════════════════════════════════════════
// 36h-kuhsys3.js — 흰수리(KUH-1CG) 계통 3 — 교범 보완 '20대 주제' 묶음 3(방빙 9 · 자동회전/착수 10 · 비상부주 11 · AFCS 12 · 호이스트 13 · 성능 14)
//   ⑨ 방빙(FLM 1.8.4~1.8.7 · 2.11) — 착빙 강도 T · L · M · H(0.25 · 0.5 · 1.0 g/m³) · 방·제빙 6계통(엔진 · 흡입구 · 블레이드 · 피토 · 윈드실드 · 전선 절단기)이
//      모두 돌아야 M 까지 · 하나라도 안 되면 이탈 · H · 어는 비(SLD) 금지 · FADEC 자동 차단(공중 외기 15°C 초과 · T1 13°C 이상 — 01-state.js engAiOn 걸이) ·
//      지상 점검 1분 안에 OFF · TQ 10% 이하는 방빙 제한(29-env.js iceEngProt) · 제빙 뒤 10~30초 약한 2/REV(iceVib) · 피토 히터 AUTO 지상 50% · 공중 100%
//   ⑩ 자동회전 · 착수(FLM 3.2 · 5.1) — 무동력 활공 속도(75 최소 강하율 · 100 최대 활공) · NR · 플레어 높이(100 ft) 강평(14c simAutoTd 걸이) ·
//      착수 30 KIAS · 300 fpm · 수평 ~ 5° · 정풍(14-simmode.js simDitchGrade 걸이) · 착수 뒤 재이륙 기록
//   ⑪ 비상부주(FLM 5.1 · CL) — 입수 감지기 넷(인접 2개 이상이면 자동 전개 · 대각선 2개만은 안 됨 · 교관이 고장) → 안 펴지면 5초 안에 FLOAT 수동 ·
//      수동 전개는 400 ft AGL 이하 제자리비행에서만 · 우발 팽창 · 팽창 뒤 지상 활주 금지 · 실린더 압력(외기별 표 — −40 · +20 · +60°C)
//   ⑫ AFCS(FLM 7.5) — VS · ALT.A 강하 RA 150 ft · GS 강하 RA 80 ft 에서 ALT 로 · HDG · NAV 경사 22°(01-state.js stdBankMax) ·
//      CR.HT FLY-UP(기준 230 ft 이상이면 200 ft 보호) · 한 엔진 고장이면 G/A 자동 해제
//   ⑬ 호이스트(FLM 5.23 · SDS 25-74) — 가용 250 ft · PILOT OVERRIDE 100 fpm(최우선) · 승무원 펜던트 0~325 · 감속 구역(240 ft 넘게 풀림 · 10 ft 안) ·
//      AC-ESS BUS 2 · 케이블 고착(CBL/TEMP) · 호이스트 중 총중량 19,200 lb · 강하율 1,000 fpm(24-sar.js hoistRate · hoistMaxFt · hoistPowered 걸이)
//   ⑭ 성능(FLM 4.4 · 4.8 · 9.2) — OEI 상한 고도(PERF OEI 상승률이 0 이 되는 높이) · 지상 연료 소모(표 4.8-1) · MAX END(예비 340 lb)
//   🛟 흰수리 계통 3 창(🎬 시나리오 → 🚨 비상절차) — 방빙 · 자동회전/착수 · 비상부주 · AFCS · 호이스트 · 성능
//   교범에 수치가 없는 것(제빙 진동 크기 · 착수 대기 5초 · 제자리비행 속도 · 감속 구역 빠르기 · 펜던트 보통 빠르기)은 바꾸기 쉬운 값으로 둔다(K3)
// ══════════════════════════════════════════════════════

// ── 교범 값(📖 교범 한계 표 — 36f-kuhlim.js 와 한 표) ──
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  kuhLimAdd([
    ['lwcT', '방빙', '착빙 강도 T(흔적) 위 끝', 0.25, 'g/m³', 'FLM 1.8.1', '0 ~ 0.25'],
    ['lwcL', '방빙', '착빙 강도 L(약) 위 끝', 0.5, 'g/m³', 'FLM 1.8.1', '0.25 ~ 0.5'],
    ['lwcM', '방빙', '착빙 강도 M(중) 위 끝', 1.0, 'g/m³', 'FLM 1.8.1', '0.5 ~ 1.0 · 이 위는 H(다량) — 비행 금지'],
    ['iceOat', '방빙', '착빙 발생 외기', 4, '°C', 'FLM 1.8.1', '이하 · 눈에 보이는 습기'],
    ['iceSys', '방빙', '방·제빙 계통', 6, '계통', 'FLM 1.8.6 · 2.11', '모두 작동해야 M 까지 · 하나라도 고장이면 즉시 착빙 지역 이탈'],
    ['iceSld', '방빙', '과냉각 어는 비(SLD)', 0, '°C', 'FLM 1.8.2 · 2.11', '비 + 외기 0°C 이하 — 비행 금지(EAFT 장착 착빙 비행도 금지)'],
    ['aiOat', '방빙', '엔진 방빙 수동 작동 외기', 12, '°C', 'FLM 1.8.4', '비행 중 이 아래에서 켠다 · 지상은 외기 무관'],
    ['aiCutOat', '방빙', 'FADEC 자동 차단 외기', 15, '°C', 'FLM 1.8.4', '비행 중 넘으면'],
    ['aiCutT1', '방빙', 'FADEC 자동 차단 T1', 13, '°C', 'FLM 1.8.4', '이상이면'],
    ['aisbvNg', '방빙', 'AISBV 자동 개방 NG', 87, '%', 'FLM 1.8.4', '이 아래 — 압축기 실속 방지(흡입구로 더운 공기)'],
    ['aiTqLoss', '방빙', '엔진 방빙 최대 가용 토크 감소', 14, '%', 'FLM 1.8.4 · 4.2', '히터와 함께면 18%'],
    ['aiTqMin', '방빙', '완전 방빙 최소 TQ', 10, '%', 'FLM 1.8.4', '엔진 출력 이 이하에서는 방빙 제한'],
    ['aiGndChk', '방빙', '지상 점검 OFF', 60, '초', 'FLM 1.8.4', '지상 작동은 외기 무관 · 점검이면 1분 안에 OFF'],
    ['inletHtr', '방빙', '공기흡입구 히터매트', 79, '°C', 'FLM 1.8.5', '이하로 제어 · 115 V AC · 좌 · 우 · 중앙'],
    ['iceTqUp', '방빙', '착빙 뒤 수평비행 토크 증가', 16, '%', 'FLM 1.8.7', '약'],
    ['bdiVib', '방빙', '제빙 뒤 2/REV 진동', 30, '초', 'FLM 1.8.6', '약 10~30초 약한 진동'],
    ['pitotGnd', '방빙', '피토 히터 AUTO 지상 출력', 50, '%', 'FLM 1.8', '공중(WOW 아님) 100%'],
    ['vAutoMinRod', '자동회전', '최소 강하율 속도', 75, 'KIAS', 'FLM 3.2', '약 2,250 fpm'],
    ['vAutoGlide', '자동회전', '최대 활공거리 속도', 100, 'KIAS', 'FLM 3.2', '약 0.64 nm / 1,000 ft'],
    ['autoRod75', '자동회전', '75 KIAS 강하율', 2250, 'fpm', 'FLM 3.2', '약'],
    ['autoFlare', '자동회전', '플레어(감속 자세) 높이', 100, 'ft AGL', 'FLM 3.2', '플레어 각도는 교범에 없음 · NR 은 100% 보다 조금 높게'],
    ['ditchKt', '자동회전', '착수 속도', 30, 'KIAS', 'FLM 5.1 · CL', '이내 · 정풍 · 다가오는 파도 쪽'],
    ['ditchFpm', '자동회전', '착수 강하율', 300, 'fpm', 'FLM 5.1 · CL', '이하 · 쿠션 착수'],
    ['ditchPitHi', '자동회전', '착수 자세(기수 들림)', 5, '°', 'FLM 5.1', '수평 ~ 5° 이내 · AGL 100 ft 감속 자세 5~10°'],
    ['efsAgl', '비상부주', '수동 전개 높이', 400, 'ft AGL', 'FLM 5.1 · CL', '이하 · 제자리비행에서만(비행 중 의도적 작동 금지)'],
    ['efsSens', '비상부주', '입수 감지기', 4, '개', 'FLM 5.1', '인접 2개 이상 → 자동 전개 · 대각선 2개만은 비정상 신호(안 펴짐)'],
    ['efsWave', '비상부주', '부력 유지 파고', 2.5, 'm', 'FLM 5.1', '1.25 ~ 2.5 m 이하'],
    ['efsMin', '비상부주', '부력 유지 시간', 20, '분', 'FLM 5.1', '이상'],
    ['efsCylM40Lo', '비상부주', '실린더 압력 −40°C(아래)', 2255, 'psi', 'FLM 5.1 · CL', '~ 2,562'],
    ['efsCylM40Hi', '비상부주', '실린더 압력 −40°C(위)', 2562, 'psi', 'FLM 5.1 · CL', ''],
    ['efsCyl20Lo', '비상부주', '실린더 압력 +20°C(아래)', 2855, 'psi', 'FLM 5.1 · CL', '~ 3,189'],
    ['efsCyl20Hi', '비상부주', '실린더 압력 +20°C(위)', 3189, 'psi', 'FLM 5.1 · CL', ''],
    ['efsCyl60Lo', '비상부주', '실린더 압력 +60°C(아래)', 3254, 'psi', 'FLM 5.1 · CL', '~ 3,606'],
    ['efsCyl60Hi', '비상부주', '실린더 압력 +60°C(위)', 3606, 'psi', 'FLM 5.1 · CL', ''],
    ['efsTaxi', '비상부주', '팽창 뒤 지상 활주', 3, 'kt', 'FLM 5.1', '금지 — 이 넘게 움직이면 기록(시뮬레이터 허용치) · 착수 뒤 재이륙 금지'],
    ['afIasMin', 'AFCS', 'IAS 작동 최저', 40, 'KIAS', 'FLM 7.5', '±5 KIAS 유지 · 2 kt/s 가감속 · 40 아래 고르면 40'],
    ['afHdgMin', 'AFCS', 'HDG 작동 최저', 45, 'KIAS', 'FLM 7.5', '해제하면 수평 자세'],
    ['afBankMax', 'AFCS', 'HDG · NAV 최대 경사', 22, '°', 'FLM 7.5', '경사 = 속도의 16% · 3°/s'],
    ['afVsMax', 'AFCS', 'VS 선택 범위', 2200, 'fpm', 'FLM 7.5', '±150 fpm 유지 · 45 KIAS 이상'],
    ['afLvlVs', 'AFCS', 'VS · ALT.A 강하 Level-off', 150, 'ft RA', 'FLM 7.5', 'ALT 로 전환(지면충돌방지)'],
    ['afLvlGs', 'AFCS', 'ILS GS 강하 Level-off', 80, 'ft RA', 'FLM 7.5', 'ALT 로 전환'],
    ['afCrhtLo', 'AFCS', 'CR.HT 순항 아래', 100, 'ft', 'FLM 7.5', '순항 ±20 ft(+선택 높이의 7%)'],
    ['afCrhtHi', 'AFCS', 'CR.HT 순항 위', 1800, 'ft', 'FLM 7.5', ''],
    ['afCrhtHov', 'AFCS', 'CR.HT 하버 최저', 40, 'ft', 'FLM 7.5', '90초 이상 안정 하버 뒤 · ±5 ft'],
    ['afFlyRef', 'AFCS', 'FLY-UP 기준 높이', 230, 'ft', 'FLM 7.5', '이 이상을 기준으로 잡았을 때'],
    ['afFlyUp', 'AFCS', 'FLY-UP 보호 높이', 200, 'ft RA', 'FLM 7.5', ''],
    ['afGaVs', 'AFCS', 'G/A 상승률', 1000, 'fpm', 'FLM 7.5', 'Vy 이상 · 한 엔진 고장이면 자동 해제'],
    ['hoistLen', '호이스트', '케이블 가용 길이', 250, 'ft', 'FLM 5.23 · SDS 25-74-01', '전체 256 ft(78 m) · 250 ft 완전 풀림 · 감김 시 모터 정지'],
    ['hoistLoad', '호이스트', '정격 인양 하중', 600, 'lb', 'FLM 5.23', '272 kg · 환자 인양은 무게중심 표 기준'],
    ['hoistUlt', '호이스트', '제한(극한) 하중', 2100, 'lb', 'FLM 5.23', '952 kg'],
    ['hoistGw', '호이스트', '호이스트 중 최대 이륙중량', 19200, 'lb', 'FLM 5.23', ''],
    ['hoistCrew', '호이스트', '승무원 펜던트 속도', 325, 'fpm', 'SDS 25-74-01', '0 ~ 325 가변(케이블 휠 35°)'],
    ['hoistPilot', '호이스트', 'PILOT OVERRIDE 속도', 100, 'fpm', 'SDS 25-74-01', '±20 · 최우선'],
    ['hoistSlowOut', '호이스트', '감속 구역(풀림)', 240, 'ft', 'SDS 25-74-01', '이상 풀리면 · 펜던트 SLOW 등'],
    ['hoistSlowIn', '호이스트', '감속 구역(감김)', 10, 'ft', 'SDS 25-74-01', '후크가 본체 아래 10 ft(3 m) 안'],
    ['ffIdleSl', '성능', '지상 IDLE 연료(두 엔진 · 해면 0°C)', 332, 'lb/hr', 'FLM 4.8 표 4.8-1', ''],
    ['ffFlySl', '성능', '지상 FLY 연료(두 엔진 · 해면 0°C)', 557, 'lb/hr', 'FLM 4.8 표 4.8-1', ''],
    ['ffApuSl', '성능', 'APU 발전기 연료(해면 0°C)', 116, 'lb/hr', 'FLM 4.8 표 4.8-1', ''],
    ['ffIdle14', '성능', '지상 IDLE 연료(14,000 ft)', 217, 'lb/hr', 'FLM 4.8 표 4.8-1', ''],
    ['ffFly14', '성능', '지상 FLY 연료(14,000 ft)', 420, 'lb/hr', 'FLM 4.8 표 4.8-1', ''],
    ['ffApu14', '성능', 'APU 발전기 연료(14,000 ft)', 73, 'lb/hr', 'FLM 4.8 표 4.8-1', ''],
    ['ffAiEng', '성능', '엔진 방빙 연료 증가(엔진당)', 50, 'lb/hr', 'FLM 4.8', '두 엔진 +100'],
    ['ffEcsEng', '성능', '히터 연료 증가(엔진당)', 6, 'lb/hr', 'FLM 4.8', '두 엔진 +12'],
    ['ffOatPct', '성능', '연료 외기 보정', 2, '%/20°C', 'FLM 4.8', '0°C 기준 · 더우면 늘고 추우면 준다'],
    ['fuelRes', '성능', '예비 연료', 340, 'lb', 'FLM 9.2', 'MAX END 체공 시간에서 뺀다'],
  ]);

  // 교범에 없어 바꾸기 쉬운 값
  const K3 = {
    deiceVib: 0.05,      // 제빙 뒤 2/REV 진동 크기(1인칭 흔들림 몫 — 29-env.js iceVibAmp 와 같은 눈금)
    vibMin: 10, vibMax: 30,   // 그 진동 시간(초) — 교범 '약 10~30초'
    t1Ram: 0,            // T1(엔진 흡입 온도) = 외기 + 램 상승(°C) — 교범에 없어 0
    iceSysAllow: 60,     // 착빙 중 방·제빙 계통 미작동 — 이만큼(초) 넘으면 기록(즉시 이탈)
    hoverKt: 15,         // 제자리비행으로 보는 속도(kt)
    ditchWait: 5,        // 입수 감지 실패 — FLOAT 를 손으로 누를 수 있는 시간(초)
    ditchPitTol: 2,      // 착수 자세 허용 여유(°) — 수평 −2° ~ 5° + 2°
    ditchWind: 45,       // 정풍으로 보는 상대풍 각(±°) · 10 kt 아래면 보지 않는다
    slowFpm: 50,         // 호이스트 감속 구역 빠르기(fpm)
    crewFpm: 250,        // SAR CONTROL ▲▼ — 승무원 펜던트 휠을 보통으로(0~325)
    pulseMs: 1500,       // 순간 사건(수동 전개 · 재이륙)을 초과 기록에 올려 두는 시간
  };
  const _k3Ov = (id, d) => { try { const v = ovhdGet(id); return v === undefined ? d : v; } catch (e) { return d; } };
  function _k3Air() {
    try { if (simModeOn && typeof _simOnGnd !== 'undefined') return !_simOnGnd; } catch (e) { _swallow(e); }
    try { return radarAltFt() >= 5; } catch (e) { return false; }
  }
  function _k3P() { try { return engParams(); } catch (e) { return null; } }
  function _k3Ias() { try { return Math.max(0, S.spd || 0); } catch (e) { return 0; } }
  function _k3Ra() { try { return radarAltFt(); } catch (e) { return 999; } }
  function _k3Oat() { try { return oatNowC(); } catch (e) { return 15; } }
  function _k3Gw() { try { return perfWeightLb(); } catch (e) { return 0; } }
  function _k3Sim() { try { return !!simModeOn; } catch (e) { return false; } }
  function _k3Say(msg, kind) { try { uiToast(msg, kind === undefined ? 'warn' : kind, 5000); } catch (e) { _swallow(e); } try { fdrNote(msg, kind === 'err' ? 'err' : kind === '' ? '' : 'warn'); } catch (e) { _swallow(e); } }
  const _k3Pulse = {};   // 순간 사건 — { 키: [시각, 값, 이름, 단위, 한계 글, id] }
  function _k3PulseSet(key, name, v, unit, lim, id) { _k3Pulse[key] = [performance.now(), v, name, unit, lim, id]; }

  // ══════════ ⑨ 방빙 ══════════
  // 착빙 강도 — 착빙 강도계 바늘(LWC g/m³)
  function kuhIceSev(lwc = iceLwc()) { const L = kuhLimV; return !(lwc > 0.01) ? '—' : lwc < L('lwcT') ? 'T' : lwc < L('lwcL') ? 'L' : lwc < L('lwcM') ? 'M' : 'H'; }
  // 방·제빙 6계통 — [이름, 작동] (흡입구 히터매트는 115 V AC — AC-ESS BUS 1 · 2)
  function kuhIceSys() {
    let bd = false; try { bd = bdiOn() && bdiReady(); } catch (e) { _swallow(e); }
    const ai1 = engAiOn(1), ai2 = engAiOn(2);
    return [
      ['엔진 방빙', ai1 && ai2],
      ['공기흡입구 방빙', ai1 && ai2 && kuhBusOn('acEss1') && kuhBusOn('acEss2')],
      ['로터 블레이드 제빙', bd],
      ['피토 히터', _k3Ov('pitotHeat', 'AUTO') !== 'OFF'],
      ['윈드실드 방빙', _k3Ov('wsPlt', 'OFF') === 'ON' && _k3Ov('wsCplt', 'OFF') === 'ON'],
      ['전선 절단기 방빙', _k3Ov('wireCutter', 'OFF') === 'ON'],
    ];
  }
  // 피토 히터 출력(%) — AUTO 는 지상 50 · 공중 100
  function kuhPitotPct() { const m = _k3Ov('pitotHeat', 'AUTO'); return m === 'OFF' ? 0 : m === 'ON' ? 100 : (_k3Air() ? 100 : kuhLimV('pitotGnd')); }
  // 어는 비(SLD) — 비 · 외기 0°C 이하
  function kuhSld() { try { return env.rain >= 1 && _k3Oat() <= kuhLimV('iceSld'); } catch (e) { return false; } }
  const kuhIce = { cut: { 1: false, 2: false }, gndT: { 1: 0, 2: 0 }, gndSaid: { 1: false, 2: false }, vibT: 0, sheds: -1, acc: 0 };
  // FADEC 자동 차단 — 공중(SIM) 외기 15°C 초과 또는 T1 13°C 이상 · 스위치는 ON 그대로(01-state.js engAiOn)
  appHook('engAiCut', (v, n) => v || (!!KUH_HUMS && !!kuhIce.cut[n]));
  // 엔진 출력 TQ 10% 이하 — 완전한 방빙이 안 된다(공중 · 29-env.js envIceStep)
  appHook('iceEngProt', (prot, n, e) => (!KUH_HUMS || !prot || !e || !_k3Air()) ? prot : (e.tq || 0) > kuhLimV('aiTqMin'));
  // 제빙 뒤 약한 2/REV(10~30초)
  appHook('iceVib', a => a + (KUH_HUMS && kuhIce.vibT > 0 ? K3.deiceVib * Math.min(1, kuhIce.vibT / 3) : 0));
  function _k3IceStep(dt) {
    const L = kuhLimV, oat = _k3Oat(), t1 = oat + K3.t1Ram, air = _k3Air(), P = _k3P();
    [1, 2].forEach(n => {
      const sw = _k3Ov('engAi' + n, 'OFF') === 'ON';
      const cut = sw && _k3Sim() && air && (oat > L('aiCutOat') || t1 >= L('aiCutT1'));
      if (cut && !kuhIce.cut[n]) _k3Say(`FADEC — ${n}번 ENG ANTI ICE 자동 차단(외기 ${oat.toFixed(0)}°C · T1 ${t1.toFixed(0)}°C — ${L('aiCutOat')}°C 초과 · T1 ${L('aiCutT1')}°C 이상 · FLM 1.8.4)`, '');
      kuhIce.cut[n] = cut;
      // 지상 점검 — 1분 안에 OFF(결빙 조건이 아닐 때 · 엔진이 돌 때)
      const run = !!(P && P['e' + n] && P['e' + n].ng > 50);
      if (sw && !air && run && !envIce.cond) {
        kuhIce.gndT[n] += dt;
        if (kuhIce.gndT[n] > L('aiGndChk') && !kuhIce.gndSaid[n]) { kuhIce.gndSaid[n] = true; _k3Say(`지상 ENG ANTI ICE ${n} — 점검은 ${L('aiGndChk')}초 안에 OFF(FLM 1.8.4)`); }
      } else { kuhIce.gndT[n] = 0; if (!sw) kuhIce.gndSaid[n] = false; }
    });
    // 블레이드 제빙이 한 바퀴(두 쌍)를 마쳐 얼음이 떨어지면 — 약한 2/REV 10~30초(19-lower.js bdi.sheds)
    try {
      if (kuhIce.sheds < 0) kuhIce.sheds = bdi.sheds;
      if (bdi.sheds > kuhIce.sheds) {
        kuhIce.sheds = bdi.sheds;
        if (kuhIce.acc > 0.02) { kuhIce.vibT = K3.vibMin + Math.random() * (K3.vibMax - K3.vibMin); try { fdrNote('블레이드 제빙 — 얼음 떨어짐 · 약한 2/REV 진동', ''); } catch (e) { _swallow(e); } }
      }
    } catch (e) { _swallow(e); }
    kuhIce.acc = envIce.acc;
    kuhIce.vibT = Math.max(0, kuhIce.vibT - dt);
  }

  // ══════════ ⑩ 자동회전 · 착수 ══════════
  // 무동력 활공(SIM · 두 엔진 동력 없음 · 공중) — 플레어 높이 위의 활공 속도 · NR 범위
  const kuhAuto = { n: 0, ias: 0, rod: 0, nrMin: 999, nrMax: 0, last: null };
  function _k3AutoReset() { Object.assign(kuhAuto, { n: 0, ias: 0, rod: 0, nrMin: 999, nrMax: 0 }); }
  function _k3AutoStep() {
    let eng = 2; try { eng = simEng; } catch (e) { _swallow(e); }
    if (!_k3Sim() || eng !== 0) { if (kuhAuto.n || kuhAuto.nrMax) _k3AutoReset(); return; }
    if (!_k3Air()) return;
    const P = _k3P(), nr = P ? (P.nr || 0) : 0;
    kuhAuto.nrMin = Math.min(kuhAuto.nrMin, nr); kuhAuto.nrMax = Math.max(kuhAuto.nrMax, nr);
    if (_k3Ra() > kuhLimV('autoFlare')) { kuhAuto.n++; kuhAuto.ias += _k3Ias(); kuhAuto.rod += Math.max(0, -(S.vs || 0)); }
  }
  // 활공 속도가 어느 쪽인가 — 75(최소 강하율) · 100(최대 활공) 둘레 ±10
  function kuhAutoSpdNote(ias) {
    const L = kuhLimV, a = L('vAutoMinRod'), b = L('vAutoGlide');
    if (ias < a - 10) return `느림(${a} KIAS 아래 — 강하율 커짐)`;
    if (ias <= a + 10) return `최소 강하율(${a})`;
    if (ias < b - 10) return `${a}~${b} 사이`;
    if (ias <= b + 10) return `최대 활공(${b})`;
    return `빠름(${b} KIAS 넘음)`;
  }
  // 플레어 높이 — 100 ft 둘레 ±40 이면 알맞음
  function kuhFlareNote(agl) { const f = kuhLimV('autoFlare'); return agl == null ? '없음' : agl > f + 40 ? `이름(${Math.round(agl)} ft)` : agl < f - 40 ? `늦음(${Math.round(agl)} ft)` : `알맞음(${Math.round(agl)} ft)`; }
  appHook('simAutoTd', last => {
    if (!KUH_HUMS || !last) return;
    const L = kuhLimV, n = kuhAuto.n, ias = n ? kuhAuto.ias / n : null, rod = n ? kuhAuto.rod / n : null;
    const nrLo = kuhAuto.nrMax ? kuhAuto.nrMin : null, nrHi = kuhAuto.nrMax || null;
    const nrOk = nrLo == null || (nrLo >= L('nrOffLo') && nrHi <= L('nrOffHi'));
    kuhAuto.last = { ias, rod, nrLo, nrHi, nrOk, flare: last.flare, grade: last.grade, vs: last.vs, spd: last.spd };
    const txt = `자동회전 강평 — 활공 ${ias == null ? '—' : Math.round(ias) + ' KIAS · ' + kuhAutoSpdNote(ias)}${rod == null ? '' : ' · 강하 ' + Math.round(rod / 10) * 10 + ' fpm'} · NR ${nrLo == null ? '—' : Math.round(nrLo) + '~' + Math.round(nrHi) + '%'}${nrOk ? '' : `(${L('nrOffLo')}~${L('nrOffHi')} 밖)`} · 플레어 ${kuhFlareNote(last.flare)}(교범 ${L('autoFlare')} ft)`;
    _k3Say(txt, last.grade === '좋음' && nrOk ? '' : 'warn');
    _k3AutoReset();
  });
  // 상대풍 — 기수 0° · 오른쪽 + (−180 ~ 180)
  function _k3WindRel() { const kt = Math.max(0, +windSpd || 0); let r = normA((+windDir || 0) - (S.hdg || 0)); if (r > 180) r -= 360; return { kt, rel: r }; }
  // 착수 판정(흰수리) — 입수 감지기 · 30 kt · 300 fpm · 자세 · 실린더 · 정풍
  const _K3_SENS = ['FL', 'FR', 'RL', 'RR'], _K3_SNM = { FL: '전방 좌', FR: '전방 우', RL: '후방 좌', RR: '후방 우' };
  const _K3_ADJ = [['FL', 'FR'], ['RL', 'RR'], ['FL', 'RL'], ['FR', 'RR']];
  const kuhEfs = { infl: false, how: '', fail: { FL: false, FR: false, RL: false, RR: false }, cylLow: [false, false, false, false], dep: 'NORM', wait: 0, waitD: null, ditch: null };
  // 입수 감지 — 젖은(고장 아닌) 감지기 가운데 인접한 둘이 있으면 자동 전개 · 대각선 둘만이면 비정상 신호
  function kuhEfsAuto(wet = { FL: true, FR: true, RL: true, RR: true }) {
    const ok = _K3_SENS.filter(k => wet[k] && !kuhEfs.fail[k]);
    const adj = _K3_ADJ.some(([a, b]) => ok.includes(a) && ok.includes(b));
    return { ok, adj, diag: !adj && ok.length >= 2 };
  }
  // 실린더 정상 압력(psi) — 외기 −40 · +20 · +60°C 사이를 곧게 잇는다
  function kuhEfsCylRange(oat = _k3Oat()) {
    const L = kuhLimV, T = [[-40, L('efsCylM40Lo'), L('efsCylM40Hi')], [20, L('efsCyl20Lo'), L('efsCyl20Hi')], [60, L('efsCyl60Lo'), L('efsCyl60Hi')]];
    const t = clamp(oat, -40, 60), i = t <= 20 ? 0 : 1, a = T[i], b = T[i + 1], k = (t - a[0]) / (b[0] - a[0]);
    return { lo: Math.round(a[1] + (b[1] - a[1]) * k), hi: Math.round(a[2] + (b[2] - a[2]) * k) };
  }
  // 실린더 넷의 지금 압력 — 정상은 범위 가운데 · '압력 낮음' 고장이면 아래 끝의 90%
  function kuhEfsCyl(oat = _k3Oat()) { const R = kuhEfsCylRange(oat), mid = (R.lo + R.hi) / 2; return kuhEfs.cylLow.map(l => Math.round(l ? R.lo * 0.9 : mid)); }
  function _k3Inflate(how) {
    if (kuhEfs.infl) return;
    kuhEfs.infl = true; kuhEfs.how = how;
    const msg = {
      auto: '비상부주 자동 전개 — 입수 감지기 인접 2개',
      ditch: 'FLOAT 수동 전개 — 착수 뒤',
      manual: 'FLOAT 수동 전개 — 팽창된 채 강하 · 착륙 뒤 지상 활주 금지',
      inadv: `비상부주 우발 팽창 — 장애물을 피해 지상으로 제자리비행 · 수직 착륙 · 착륙 뒤 지상 활주 금지(FLM 5.1)`,
    }[how] || '비상부주 팽창';
    _k3Say(msg, how === 'inadv' ? 'err' : how === 'auto' || how === 'ditch' ? '' : 'warn');
  }
  function _k3DitchGrade(D) {
    const L = kuhLimV;
    if (D.sea > D.seaMax) return `전복 — 해상 상태 ${D.sea}(플로트 한계 ${D.seaMax})`;
    if (D.vs > L('ditchFpm') || D.spd > L('ditchKt')) return `플로트 손상 — 너무 세게(${L('ditchFpm')} fpm · ${L('ditchKt')} kt 안)`;
    if (D.pit != null && (D.pit < -K3.ditchPitTol || D.pit > L('ditchPitHi') + K3.ditchPitTol)) return `플로트 손상 — 자세 피치 ${D.pit.toFixed(0)}°(수평 ~ ${L('ditchPitHi')}°)`;
    const low = kuhEfs.cylLow.map((l, i) => l ? i + 1 : 0).filter(Boolean);
    if (low.length) return `전복 — ${low.join('·')}번 부주 팽창 부족(실린더 압력 낮음)`;
    const W = _k3WindRel(), into = W.kt < 10 || Math.abs(W.rel) <= K3.ditchWind;
    return `성공 — 플로트 전개${kuhEfs.how === 'ditch' ? '(FLOAT 수동)' : ''}${into ? '' : ` · 정풍 아님(상대풍 ${Math.round(W.rel)}°)`}`;
  }
  appHook('simDitchGrade', (grade, D) => {
    if (!KUH_HUMS) return grade;
    if (kuhEfs.infl && (kuhEfs.how === 'auto' || kuhEfs.how === 'ditch')) { kuhEfs.infl = false; kuhEfs.how = ''; }   // 앞 착수에서 편 것 — 새 착수
    kuhEfs.wait = 0; kuhEfs.waitD = null;
    if (!D.armed && !kuhEfs.infl) return grade;                 // ARMED 아님 · 펴지 않음 — 전복 · 침수
    const X = Object.assign({}, D, { pit: _k3Sim() ? (S.pit || 0) : null });   // 자세는 SIM 접지에서만 본다
    if (!kuhEfs.infl) {
      const A = kuhEfsAuto();
      if (!A.adj) {                                              // 감지기 고장 — 손으로 FLOAT(5초)
        kuhEfs.wait = K3.ditchWait; kuhEfs.waitD = X;
        return `대기 — 입수 감지 ${A.diag ? '대각선 2개만(비정상 신호)' : '인접 2개 없음'} · ${K3.ditchWait}초 안에 FLOAT 수동`;
      }
      _k3Inflate('auto');
    }
    const g = _k3DitchGrade(X);
    if (/성공/.test(g)) kuhEfs.ditch = { lat: S.lat, lon: S.lon };
    return g;
  });
  // 대기가 끝났다 — 손으로 폈으면 판정 · 아니면 전복 · 침수(비행 멈춤)
  function _k3DitchResolve(manual) {
    const D = kuhEfs.waitD; kuhEfs.wait = 0; kuhEfs.waitD = null;
    if (!D) return;
    const g = manual ? _k3DitchGrade(D) : '전복 · 침수 — 플로트 미전개(입수 감지 실패 · FLOAT 수동 안 누름)';
    try { if (simDitchLast) simDitchLast.grade = g; } catch (e) { _swallow(e); }
    if (/성공/.test(g)) kuhEfs.ditch = { lat: S.lat, lon: S.lon };
    _k3Say(`착수 ${g}`, /성공/.test(g) ? '' : 'err');
    if (!/성공/.test(g)) { S.running = false; try { updateFlyBtns(); } catch (e) { _swallow(e); } }
  }

  // ══════════ ⑪ 비상부주 ══════════
  // FLOAT 가드(하부 콘솔 ⑭ floatDeploy) — NORM → DEPLOY 가 되는 순간
  function _k3EfsManual() {
    const L = kuhLimV;
    if (kuhEfs.wait > 0) { _k3Inflate('ditch'); _k3DitchResolve(true); return; }
    if (kuhEfs.infl) return;
    const air = _k3Air(), ra = _k3Ra(), ias = _k3Ias();
    if (air && (ra > L('efsAgl') || ias > K3.hoverKt)) {
      _k3PulseSet('EFSD', 'FLOAT 수동 전개', Math.round(ra), 'ft AGL', `${L('efsAgl')} ft AGL 이하 제자리비행에서만(${Math.round(ias)} kt)`, 'efsAgl');
      _k3Say(`FLOAT 수동 전개 — ${L('efsAgl')} ft AGL 이하 제자리비행에서만(지금 ${Math.round(ra)} ft · ${Math.round(ias)} kt) — 초과 기록`, 'err');
    }
    _k3Inflate('manual');
  }
  function kuhEfsInadv() { _k3Inflate('inadv'); }
  function kuhEfsReset() { Object.assign(kuhEfs, { infl: false, how: '', wait: 0, waitD: null, ditch: null }); }
  function _k3EfsStep(dt) {
    const dep = _k3Ov('floatDeploy', 'NORM');
    if (dep === 'DEPLOY' && kuhEfs.dep !== 'DEPLOY') _k3EfsManual();
    kuhEfs.dep = dep;
    if (kuhEfs.wait > 0) { kuhEfs.wait -= dt; if (kuhEfs.wait <= 0) _k3DitchResolve(false); }
    // 착수 뒤 재이륙 — 금지(기록 · 한 번)
    if (kuhEfs.ditch && _k3Air() && _k3Ra() > 10) {
      const d = Math.hypot((S.lat - kuhEfs.ditch.lat) * 111320, (S.lon - kuhEfs.ditch.lon) * mPerDegLon(S.lat));
      if (d < 1852) { _k3PulseSet('DTKO', '착수 뒤 재이륙', Math.round(_k3Ra()), 'ft AGL', '수면 비상 착수 뒤 재이륙 금지(FLM 5.1)', 'efsTaxi'); _k3Say('착수 뒤 재이륙 — 금지(FLM 5.1) · 초과 기록', 'err'); }
      kuhEfs.ditch = null;
    }
  }

  // ══════════ ⑫ AFCS ══════════
  appHook('stdBankMax', m => KUH_HUMS ? Math.min(m, kuhLimV('afBankMax')) : m);
  const kuhAf = { flyUp: false, n: { lvl: 0, gs: 0, ga: 0, fly: 0 } };
  function _k3AfcsStep() {
    if (!_k3Air()) { kuhAf.flyUp = false; return; }
    const L = kuhLimV, ra = _k3Ra();
    let vs = false, ga = false, td = false, eng = 2;
    try { vs = !!vsModeOn; ga = !!gaOn; td = !!tdOn; eng = simEng; } catch (e) { _swallow(e); }
    // VS · ALT.A 강하 — RA 150 ft 에서 ALT(지면충돌방지)
    if (vs && !ga && !td && selVS < 0 && ra <= L('afLvlVs')) {
      const was = altArmed ? 'ALT.A' : 'VS';
      if (!altHoldOn) toggleAltHold();
      if (altHoldOn) { kuhAf.n.lvl++; _k3Say(`AFCS 지면충돌방지 — RA ${L('afLvlVs')} ft: ${was} 강하 → ALT 수평비행(FLM 7.5)`, ''); }
    }
    // ILS GS 강하 — RA 80 ft 에서 ALT
    if (gsOn && ra <= L('afLvlGs')) {
      toggleGs(); if (!altHoldOn) toggleAltHold();
      kuhAf.n.gs++; _k3Say(`AFCS — GS 강하 RA ${L('afLvlGs')} ft: ALT 수평비행(FLM 7.5)`, '');
    }
    // CR.HT FLY-UP — 기준 230 ft 이상인데 RA 200 ft 아래
    let ch = false, hh = false; try { ch = !!crhtOn; hh = !!hhtOn; } catch (e) { _swallow(e); }
    if (ch && !hh && selCrht >= L('afFlyRef') && ra < L('afFlyUp')) {
      if (!kuhAf.flyUp) { kuhAf.flyUp = true; kuhAf.n.fly++; _k3Say(`CR.HT FLY-UP — RA ${Math.round(ra)} ft(보호 ${L('afFlyUp')} ft · 기준 ${Math.round(selCrht)} ft) · 상승`, 'err'); }
    } else if (ra > L('afFlyUp') + 10 || !ch) kuhAf.flyUp = false;
    // 한 엔진 고장 — G/A 자동 해제
    if (ga && _k3Sim() && eng < 2) { gaRelease(); kuhAf.n.ga++; _k3Say('G/A 자동 해제 — 한 엔진 고장(FLM 7.5) · 조종사가 직접', 'err'); }
  }

  // ══════════ ⑬ 호이스트 ══════════
  const kuhHoist = { jam: false, jamSaid: false, crewFpm: K3.crewFpm };
  // 감속 구역 — 240 ft 넘게 풀렸거나 후크가 본체 아래 10 ft 안
  function kuhHoistSlow(ft = hoistFt) { const L = kuhLimV; return ft >= L('hoistSlowOut') || ft <= L('hoistSlowIn'); }
  appHook('hoistMaxFt', m => KUH_HUMS ? kuhLimV('hoistLen') : m);
  appHook('hoistRate', (r, src, dir, ft) => {
    if (!KUH_HUMS) return r;
    if (kuhHoist.jam) {
      if (!kuhHoist.jamSaid) { kuhHoist.jamSaid = true; _k3Say('HOIST CBL/TEMP — 케이블 고착: UP/DOWN 을 더 하지 않는다 · HOIST ENABLE OFF · 고도 강하 · 상황에 따라 CABLE CUT', 'err'); }
      return 0;
    }
    const L = kuhLimV, fpm = src === 'pilot' ? L('hoistPilot') : Math.min(L('hoistCrew'), kuhHoist.crewFpm);
    return (kuhHoistSlow(ft) ? Math.min(fpm, K3.slowFpm) : fpm) / 60;
  });
  appHook('hoistPowered', p => p && (!KUH_HUMS || kuhBusOn('acEss2')));
  function kuhHoistJam(on) { kuhHoist.jam = !!on; kuhHoist.jamSaid = false; if (on) _k3Say('호이스트 고장 — 케이블 고착(CBL/TEMP)', 'warn'); }

  // ══════════ ⑭ 성능 ══════════
  // 지상 연료 소모(lb/hr · 두 엔진) — 표 4.8-1(0°C) 을 기압고도로 곧게 잇고 · 외기 20°C 마다 2% · 방빙(켠 엔진 수) · 히터
  function kuhGndFf(pa, oat, ai = 0, ecs = false) {
    const L = kuhLimV, k = clamp((+pa || 0) / 14000, 0, 1), f = 1 + (+oat || 0) * L('ffOatPct') / 2000;
    const lin = (a, b) => L(a) + (L(b) - L(a)) * k, bleed = ai * L('ffAiEng') + (ecs ? 2 * L('ffEcsEng') : 0);
    return { idle: Math.round(lin('ffIdleSl', 'ffIdle14') * f + bleed), fly: Math.round(lin('ffFlySl', 'ffFly14') * f + bleed), apu: Math.round(lin('ffApuSl', 'ffApu14') * f) };
  }
  // OEI 상한 고도 — PERF(09h perfExt) 의 OEI 상승률을 0 ~ 14,000 ft 로 훑어 0 fpm 이 되는 높이(외기는 PERF 온도에서 1,000 ft 에 1.98°C)
  function kuhOeiCeiling() {
    const D = CDU_PERF.perfData, a0 = D.alt, t0 = D.temp;
    const pa0 = parseFloat(a0) || 0, oat0 = Number.isFinite(parseFloat(t0)) ? parseFloat(t0) : 15, pts = [];
    try {
      for (let pa = 0; pa <= 14000; pa += 1000) {
        D.alt = String(pa); D.temp = String(Math.round((oat0 - 1.98 * (pa - pa0) / 1000) * 10) / 10);
        const P = perfExt(); pts.push([pa, P.rocOei == null ? null : +P.rocOei]);
      }
    } finally { D.alt = a0; D.temp = t0; try { CDU_PERF.calculatePerformance(); } catch (e) { _swallow(e); } }
    let ceil = null;
    for (let i = 0; i < pts.length; i++) {
      const [pa, r] = pts[i]; if (r == null) continue;
      if (r <= 0) { const p = pts[i - 1]; ceil = !p || p[1] == null || p[1] <= 0 ? pa : Math.round((p[0] + (pa - p[0]) * p[1] / (p[1] - r)) / 100) * 100; break; }
    }
    return { ceil, over: ceil == null, pts, oat0, pa0 };
  }

  // ══════════ 한계 감시(📖 초과 기록 — 36f-kuhlim.js) ══════════
  appHook('kuhLimChecks', (out, air) => {
    if (!KUH_HUMS) return out;
    const L = kuhLimV, now = performance.now();
    Object.keys(_k3Pulse).forEach(k => {
      const [t, v, name, unit, lim, id] = _k3Pulse[k];
      if (now - t < K3.pulseMs) out.push([k, name, v, unit, { z: 'red', allow: 0, lim, id }]); else delete _k3Pulse[k];
    });
    // 팽창 뒤 지상 활주(착수 · 수면 아님)
    if (!air && kuhEfs.infl && !kuhEfs.ditch) {
      let gs = 0; try { gs = Math.hypot(S.spd || 0, simLat || 0); } catch (e) { _swallow(e); }
      out.push(['EFST', '부주 팽창 뒤 지상 활주', gs, 'kt', gs > L('efsTaxi') ? { z: 'red', allow: 0, lim: '지상 활주 금지(FLM 5.1)', id: 'efsTaxi' } : null]);
    }
    if (!air) return out;
    // 방빙 — H 착빙 · 어는 비 · 6계통
    if (envIce.cond) {
      const lwc = iceLwc(), sev = kuhIceSev(lwc);
      out.push(['ICEH', `착빙 강도 ${sev}`, lwc, 'g/m³', sev === 'H' ? { z: 'red', allow: 0, lim: `H(${L('lwcM')} g/m³ 이상) — 비행 금지 · 즉시 이탈`, id: 'lwcM' } : null]);
      const off = kuhIceSys().filter(s => !s[1]).map(s => s[0]);
      out.push(['ICES', '방·제빙 계통', 6 - off.length, '계통', off.length ? { z: 'yel', allow: K3.iceSysAllow, lim: `미작동(${off.join(' · ')}) — 착빙 지역 이탈`, id: 'iceSys' } : null]);
    }
    if (kuhSld()) out.push(['SLD', '과냉각 어는 비(SLD)', _k3Oat(), '°C', { z: 'red', allow: 0, lim: '어는 비 속 비행 금지', id: 'iceSld' }]);
    // 호이스트 — 케이블이 나가 있는 동안 총중량 · 강하율
    let hf = 0; try { hf = hoistFt; } catch (e) { _swallow(e); }
    if (hf > 0.5) {
      const gw = _k3Gw(), rod = Math.max(0, -(S.vs || 0));
      if (gw > 0) out.push(['HGW', '호이스트 중 총중량', gw, 'lb', gw > L('hoistGw') + 0.5 ? { z: 'red', allow: 0, lim: `${L('hoistGw').toLocaleString()} lb(호이스트)`, id: 'hoistGw' } : null]);
      out.push(['HROD', '호이스트 중 강하율', rod, 'fpm', rod > L('vHoistRod') ? { z: 'red', allow: 0, lim: `${L('vHoistRod')} fpm(호이스트)`, id: 'vHoistRod' } : null]);
    }
    return out;
  });

  // ══════════ 한 걸음(0.1초) ══════════
  let _k3T = 0;
  function kuhSys3Tick(now) {
    const dt = _k3T ? Math.min(1, (now - _k3T) / 1000) : 0; _k3T = now;
    if (!KUH_HUMS || !(dt > 0)) return;
    try { _k3IceStep(dt); } catch (e) { _swallow(e); }
    try { _k3AutoStep(); } catch (e) { _swallow(e); }
    try { _k3EfsStep(dt); } catch (e) { _swallow(e); }
    try { _k3AfcsStep(); } catch (e) { _swallow(e); }
  }
  if (KUH_HUMS) frameOn('kuhSys3', kuhSys3Tick, 10);
  // 시작 상태로(09a-start.js) — 부주 · 고장을 거둔다
  appHook('startStateApply', () => { if (KUH_HUMS) { kuhEfsReset(); kuhHoist.jam = false; } });
  function kuhSys3Clear() {
    _K3_SENS.forEach(k => { kuhEfs.fail[k] = false; });
    kuhEfs.cylLow = [false, false, false, false];
    kuhEfsReset(); kuhHoistJam(false);
  }
  function kuhSys3Count() { return _K3_SENS.filter(k => kuhEfs.fail[k]).length + kuhEfs.cylLow.filter(Boolean).length + (kuhHoist.jam ? 1 : 0) + (kuhEfs.infl && kuhEfs.how === 'inadv' ? 1 : 0); }

  // ══════════ 🛟 흰수리 계통 3 창(🎬 시나리오 → 🚨 비상절차 · 🔍 찾기) ══════════
  let _k3Tab = 'ice', _k3Ceil = null;
  const _k3Win = appModal('kuhsys3-wrap', {
    cls: 'diag-like', attr: 'k3',
    onClick(v) {
      if (v.startsWith('tab:')) _k3Tab = v.slice(4);
      else if (v === 'clear') kuhSys3Clear();
      else if (v.startsWith('sens:')) { const k = v.slice(5); kuhEfs.fail[k] = !kuhEfs.fail[k]; }
      else if (v.startsWith('cyl:')) { const i = +v.slice(4); kuhEfs.cylLow[i] = !kuhEfs.cylLow[i]; }
      else if (v === 'inadv') kuhEfsInadv();
      else if (v === 'efsreset') kuhEfsReset();
      else if (v === 'jam') kuhHoistJam(!kuhHoist.jam);
      else if (v.startsWith('crew:')) kuhHoist.crewFpm = +v.slice(5);
      else if (v === 'ceil') _k3Ceil = kuhOeiCeiling();
      _k3Render();
    },
    onOpen: () => { _k3Render(); frameOn('kuhSys3Win', _k3Render, 2); },
    onClose: () => frameOff('kuhSys3Win'),
  });
  function kuhSys3Open(tab) { if (tab) _k3Tab = tab; _k3Win.open(); }
  const _k3B = (act, txt, on, tip) => `<button class="sim-btn${on ? ' on' : ''}" data-k3="${escHtml(act)}"${tip ? ` title="${escHtml(tip)}"` : ''} style="font-size:11px;padding:4px 6px">${escHtml(txt)}</button>`;
  const _k3Row = (k, v, c) => `<tr><td>${escHtml(k)}</td><td style="color:${c || 'inherit'}"><b>${v}</b></td></tr>`;
  function _k3Render() {
    const w = document.getElementById('kuhsys3-wrap'); if (!w || w.style.display !== 'flex') return;
    const tabs = [['ice', '❄ 방빙'], ['auto', '🌀 자동회전 · 착수'], ['efs', '🛟 비상부주'], ['afcs', '🧭 AFCS'], ['hoist', '🪝 호이스트'], ['perf', '📈 성능']]
      .map(([k, t]) => `<button class="sim-btn${_k3Tab === k ? ' on' : ''}" data-k3="tab:${k}">${t}</button>`).join(' ');
    const G = '#3ad13a', A = '#ffb000', R = '#ff5555', L = kuhLimV;
    let body = '';
    if (_k3Tab === 'ice') {
      const oat = _k3Oat(), lwc = (() => { try { return iceLwc(); } catch (e) { return 0; } })(), sev = kuhIceSev(lwc);
      const sys = kuhIceSys(), pit = kuhPitotPct();
      body = `<table class="kl-tbl">${_k3Row('외기 · T1', `${oat.toFixed(1)} · ${(oat + K3.t1Ram).toFixed(1)}°C`)}` +
        _k3Row('LWC · 착빙 강도', `${lwc.toFixed(2)} g/m³ · ${sev}`, sev === 'H' ? R : sev === 'M' ? A : sev === '—' ? '' : G) +
        _k3Row('결빙 조건', envIce.cond ? '있음' : '없음', envIce.cond ? A : '') +
        (kuhSld() ? _k3Row('과냉각 어는 비(SLD)', '비행 금지', R) : '') +
        sys.map(([n, on]) => _k3Row(n, on ? '작동' : '안 됨', on ? G : R)).join('') +
        _k3Row('FADEC 자동 차단', [1, 2].map(n => `${n}: ${kuhIce.cut[n] ? '차단' : '—'}`).join(' · '), kuhIce.cut[1] || kuhIce.cut[2] ? A : '') +
        _k3Row('피토 히터 출력', `${pit}%(${escHtml(_k3Ov('pitotHeat', 'AUTO'))})`) +
        (kuhIce.vibT > 0 ? _k3Row('제빙 뒤 2/REV', `${Math.ceil(kuhIce.vibT)}초`, A) : '') + `</table>` +
        `<div class="set-note">FLM 1.8 · 2.11 — 6계통이 모두 돌아야 M(${L('lwcL')}~${L('lwcM')} g/m³)까지 비행 · 하나라도 고장이면 즉시 착빙 지역 이탈 · H · 어는 비 · EAFT 장착 착빙은 금지.
      제한: ${L('paIce').toLocaleString()} ft · ${L('oatIce')}°C · ${L('vIce')} KIAS · ±${L('vsIce')} fpm · 경사 ${L('bnkIce')}°.
      ENG ANTI ICE — 비행 중 외기 ${L('aiOat')}°C 아래에서 켠다 · 외기 ${L('aiCutOat')}°C 초과 또는 T1 ${L('aiCutT1')}°C 이상이면 FADEC 가 끊는다 · NG ${L('aisbvNg')}% 아래면 AISBV 가 열린다 ·
      켜면 가용 토크 −${L('aiTqLoss')}% · TQ ${L('aiTqMin')}% 이하는 방빙 제한 · 지상 점검은 ${L('aiGndChk')}초 안에 OFF. 착빙 뒤 수평비행 토크 약 +${L('iceTqUp')}%.</div>`;
    } else if (_k3Tab === 'auto') {
      const a = kuhAuto.last, d = (() => { try { return simDitchLast; } catch (e) { return null; } })();
      body = `<table class="kl-tbl">${_k3Row('최소 강하율 · 최대 활공', `${L('vAutoMinRod')} KIAS(약 ${L('autoRod75').toLocaleString()} fpm) · ${L('vAutoGlide')} KIAS(약 0.64 nm/1,000 ft)`)}` +
        _k3Row('무동력 NR', `${L('nrOffLo')}~${L('nrOffHi')}% · ${L('nrOffHi') + 1}~${L('nrOffHiRed')}% ${L('nrOffT')}초 · ${L('nrOffLoRed')}% 아래 · ${L('nrOffHiRed')}% 넘음 금지`) +
        _k3Row('플레어', `AGL ${L('autoFlare')} ft — 감속 자세 · NR 100% 조금 위`) +
        _k3Row('지난 자동회전', a ? `${a.grade} · 활공 ${a.ias == null ? '—' : Math.round(a.ias) + ' KIAS'} · NR ${a.nrLo == null ? '—' : Math.round(a.nrLo) + '~' + Math.round(a.nrHi) + '%'} · 플레어 ${escHtml(kuhFlareNote(a.flare))}` : '아직 없음', a ? (a.grade === '좋음' && a.nrOk ? G : A) : '') +
        _k3Row('착수 한계', `${L('ditchKt')} KIAS · ${L('ditchFpm')} fpm · 수평 ~ ${L('ditchPitHi')}° · 정풍 · 파도 쪽`) +
        _k3Row('지난 착수', d ? escHtml(d.grade) : '아직 없음', d ? (/성공/.test(d.grade) ? G : /대기/.test(d.grade) ? A : R) : '') +
        (kuhEfs.wait > 0 ? _k3Row('FLOAT 수동', `${kuhEfs.wait.toFixed(1)}초 안에 — 하부 콘솔 ⑭ FLOAT 가드`, R) : '') + `</table>` +
        `<div class="set-note">FLM 3.2 · 5.1 · CL — 착수: 정풍 · 다가오는 파도 쪽 · AGL 100 ft 에서 감속 자세(5~10°) · 수평 또는 기수 약간 들림(5° 이내)으로 쿠션 착수 →
      부주 팽창 확인(안 되면 FLOAT 수동) → 컬렉티브 최하단 · EMER ENG SHUTDOWN · 전원 차단 · 이탈. 착수 뒤 재이륙 금지.</div>`;
    } else if (_k3Tab === 'efs') {
      const A2 = kuhEfsAuto(), R2 = kuhEfsCylRange(), cyl = kuhEfsCyl(), arm = _k3Ov('fltArmSw', 'OFF') === 'ARMED';
      body = `<table class="kl-tbl">${_k3Row('EMERG FLOATS', arm ? 'ARMED' : 'OFF', arm ? G : A)}${_k3Row('부주', kuhEfs.infl ? `팽창(${escHtml({ auto: '자동', ditch: '착수 뒤 수동', manual: '수동', inadv: '우발' }[kuhEfs.how] || kuhEfs.how)})` : '접힘', kuhEfs.infl ? A : G)}` +
        _k3Row('자동 전개(4개 모두 젖을 때)', A2.adj ? '됨 — 인접 2개 이상' : A2.diag ? '안 됨 — 대각선 2개만(비정상 신호)' : '안 됨 — 인접 2개 없음', A2.adj ? G : R) +
        _k3Row(`실린더(외기 ${_k3Oat().toFixed(0)}°C 정상 ${R2.lo.toLocaleString()}~${R2.hi.toLocaleString()} psi)`, cyl.map((p, i) => `<span style="color:${p < R2.lo ? R : G}">${i + 1}: ${p.toLocaleString()}</span>`).join(' · ')) + `</table>` +
        `<div class="set-note" style="margin-top:6px"><b>입수 감지기 고장</b>(교관)</div><div style="display:flex;flex-wrap:wrap;gap:4px">${_K3_SENS.map(k => _k3B(`sens:${k}`, `${_K3_SNM[k]} 고장`, kuhEfs.fail[k])).join('')}</div>` +
        `<div class="set-note" style="margin-top:6px"><b>실린더 압력 낮음</b></div><div style="display:flex;flex-wrap:wrap;gap:4px">${[0, 1, 2, 3].map(i => _k3B(`cyl:${i}`, `${i + 1}번 낮음`, kuhEfs.cylLow[i])).join('')}</div>` +
        `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">${_k3B('inadv', '우발 팽창', kuhEfs.infl && kuhEfs.how === 'inadv', '비행 중 부주가 펴진다')}${_k3B('efsreset', '부주 원위치(정비)', false)}</div>` +
        `<div class="set-note">FLM 5.1 · CL — 감지기 넷(동체 아래 전방 좌 · 우 · 후방 좌 · 우) 가운데 인접 2개 이상이 물을 느끼면 자동 전개(ARMED) · 대각선 2개만이면 펴지지 않는다 → 착수 뒤 ${K3.ditchWait}초 안에 FLOAT 를 손으로.
      비행 중 의도적 작동 금지 — 부득이하면 ${L('efsAgl')} ft AGL 이하 제자리비행에서 FLOAT 가드를 눌러 팽창된 채 강하. 우발 팽창 — 장애물을 피해 지상으로 제자리비행 · 수직 착륙 · 지상 활주 금지.
      부력: 파고 ${L('efsWave') / 2}~${L('efsWave')} m 이하에서 ${L('efsMin')}분 이상.</div>`;
    } else if (_k3Tab === 'afcs') {
      let st = {}; try { st = { vs: vsModeOn, alta: altArmed, alt: altHoldOn, gs: gsOn, crht: crhtOn, ga: gaOn }; } catch (e) { _swallow(e); }
      const on = Object.keys(st).filter(k => st[k]).map(k => k.toUpperCase()).join(' · ') || '—';
      body = `<table class="kl-tbl">${_k3Row('지금 수직 모드', escHtml(on))}${_k3Row('RA', `${Math.round(_k3Ra())} ft`)}` +
        _k3Row('IAS', `${L('afIasMin')} KIAS ~ VNE · ±5 kt · 2 kt/s`) + _k3Row('HDG · NAV', `${L('afHdgMin')} KIAS ~ · 경사 속도의 16% · 최대 ${L('afBankMax')}°`) +
        _k3Row('VS', `±${L('afVsMax').toLocaleString()} fpm · ±150 유지 · 강하면 RA ${L('afLvlVs')} ft 에서 ALT`) + _k3Row('ILS GS', `강하 RA ${L('afLvlGs')} ft 에서 ALT`) +
        _k3Row('CR.HT', `순항 ${L('afCrhtLo')}~${L('afCrhtHi').toLocaleString()} ft · 하버 ${L('afCrhtHov')} ft 이상 · FLY-UP(기준 ${L('afFlyRef')} ft 이상 → ${L('afFlyUp')} ft)`, kuhAf.flyUp ? R : '') +
        _k3Row('G/A', `상승 ${L('afGaVs').toLocaleString()} fpm · Vy 이상 · 한 엔진 고장이면 자동 해제`) +
        _k3Row('이번에 걸린 보호', `Level-off ${kuhAf.n.lvl} · GS ${kuhAf.n.gs} · FLY-UP ${kuhAf.n.fly} · G/A 해제 ${kuhAf.n.ga}`) + `</table>` +
        `<div class="set-note">FLM 7.5 — 상위모드는 기본 안정화(SAS)가 걸린 동안만. T-DOWN · T.D.HOV · H.HT 는 흰수리 교범(7.5 · SDS 22장)에 없다 — 앱에는 남겨 두었다(교범의 저고도 모드는 CR.HT · G/SPEED · GA).</div>`;
    } else if (_k3Tab === 'hoist') {
      let hf = 0, pw = false; try { hf = hoistFt; pw = hoistPowered(); } catch (e) { _swallow(e); }
      const slow = kuhHoistSlow(hf);
      body = `<table class="kl-tbl">${_k3Row('케이블', `${Math.round(hf)} / ${L('hoistLen')} ft`)}${_k3Row('감속 구역(SLOW 등)', slow ? 'SLOW' : '—', slow ? A : '')}` +
        _k3Row('전원(ENABLE · DC · AC-ESS BUS 2)', pw ? '있음' : '없음', pw ? G : R) + _k3Row('케이블 고착(CBL/TEMP)', kuhHoist.jam ? '고착' : '—', kuhHoist.jam ? R : '') +
        _k3Row('빠르기', `PILOT OVERRIDE ${L('hoistPilot')} fpm(최우선) · 펜던트 ${kuhHoist.crewFpm} fpm(0~${L('hoistCrew')}) · 감속 ${K3.slowFpm} fpm`) +
        _k3Row('하중', `정격 ${L('hoistLoad')} lb · 극한 ${L('hoistUlt').toLocaleString()} lb · 총중량 ${L('hoistGw').toLocaleString()} lb · 강하율 ${L('vHoistRod').toLocaleString()} fpm`) + `</table>` +
        `<div class="set-note" style="margin-top:6px"><b>승무원 펜던트 휠(SAR CONTROL ▲▼)</b></div><div style="display:flex;flex-wrap:wrap;gap:4px">${[100, 250, 325].map(v => _k3B(`crew:${v}`, `${v} fpm`, kuhHoist.crewFpm === v)).join('')}${_k3B('jam', '케이블 고착(CBL/TEMP)', kuhHoist.jam)}</div>` +
        `<div class="set-note">FLM 5.23 · SDS 25-74 — 가용 ${L('hoistLen')} ft(전체 256 ft) · ${L('hoistSlowOut')} ft 넘게 풀리거나 후크가 본체 아래 ${L('hoistSlowIn')} ft 안이면 감속 · 끝까지 풀림 · 감김이면 모터 정지.
      비상: CABLE CUT. 고착(CBL/TEMP)이면 UP/DOWN 을 더 하지 않고 HOIST ENABLE OFF · 고도 강하 뒤 상황에 따라 CABLE CUT. 속도 · 경사 한계(그림 6)는 교범 그림을 본다.
      카고 훅 단독 하중 · 전용 비상 해제 표는 교범에 없다(외부 하중 총중량 ${L('gwExt').toLocaleString()} lb 만).</div>`;
    } else {
      let P = null; try { P = perfExt(); } catch (e) { _swallow(e); }
      const pa = (() => { try { return Math.round(S.alt || 0); } catch (e) { return 0; } })(), oat = _k3Oat();
      const ai = (engAiOn(1) ? 1 : 0) + (engAiOn(2) ? 1 : 0), ecs = _k3Ov('ecsMode', 'OFF') === 'HEAT', F = kuhGndFf(pa, oat, ai, ecs);
      const C = _k3Ceil;
      body = `<table class="kl-tbl">${_k3Row(`지상 연료(${pa.toLocaleString()} ft · ${oat.toFixed(0)}°C${ai ? ' · 방빙 ' + ai : ''}${ecs ? ' · 히터' : ''})`, `IDLE ${F.idle} · FLY ${F.fly} · APU ${F.apu} lb/hr`)}` +
        (P ? _k3Row('MAX END', `${P.endSpd} KIAS · ${(P.endHr || 0).toFixed(1)} 시간(가용 ${Math.round(P.usable)} lb — 예비 ${L('fuelRes')} lb 뺌)`) + _k3Row('OEI 상승률(PERF)', `${P.rocOei == null ? '—' : P.rocOei + ' fpm'}`) : '') +
        _k3Row('OEI 상한 고도', C ? (C.over ? '14,000 ft 넘음' : `${C.ceil.toLocaleString()} ft`) : '— (계산을 누른다)', C ? G : '') + `</table>` +
        (C ? `<div class="set-note">${C.pts.map(([a, r]) => `${(a / 1000).toFixed(0)}k ${r == null ? '—' : r}`).join(' · ')} fpm(PERF ${C.pa0.toLocaleString()} ft · ${C.oat0}°C 에서 1,000 ft 에 1.98°C)</div>` : '') +
        `<div style="margin-top:6px">${_k3B('ceil', 'OEI 상한 고도 계산', false, 'CDU PERF 의 무게 · 온도 · 형상으로 0 ~ 14,000 ft 를 훑는다')}</div>` +
        `<div class="set-note">FLM 4.4 그림 2(OEI 연속 · Vy) — OEI 상승률이 0 이 되는 높이가 그 무게 · 온도의 OEI 상한 고도. FLM 4.8 표 4.8-1 — 지상 두 엔진(0°C) 해면 IDLE ${L('ffIdleSl')} · FLY ${L('ffFlySl')} · APU ${L('ffApuSl')} / 14,000 ft ${L('ffIdle14')} · ${L('ffFly14')} · ${L('ffApu14')} lb/hr ·
      외기 20°C 마다 ±${L('ffOatPct')}% · 방빙 엔진당 +${L('ffAiEng')} · 히터 엔진당 +${L('ffEcsEng')}. Category A 이착륙 도표는 교범에 없다(4.4.1 이륙 조작 · 1.3.7 H-V 도표).</div>`;
    }
    const html = `<div class="set-box diag-box"><div class="set-bar"><b>🛟 흰수리 계통 3 — 방빙 · 자동회전/착수 · 비상부주 · AFCS · 호이스트 · 성능</b><button class="sim-btn" data-k3="x">✕</button></div>` +
      (KUH_HUMS ? '' : '<div class="set-note">흰수리(KUH-1CG)에서 씁니다.</div>') + `<div style="margin:6px 0;display:flex;flex-wrap:wrap;gap:4px">${tabs}</div>${body}` +
      `<div class="set-row" style="margin-top:8px"><span>넣은 고장 ${kuhSys3Count()}</span><div>${_k3B('clear', '모두 풀기', false)}</div></div></div>`;
    if (w._h !== html) { w._h = html; w.innerHTML = html; }
  }
  appRegister({ kuhSys3Open });
  SCN_EMG.push(['🛟 흰수리 방빙 · 비상부주 · 호이스트 · AFCS 보호', 'kuhSys3Open', () => { const n = kuhSys3Count(); return n ? `${n}건 ON` : ''; }]);
  Object.assign(self, { kuhIceSev, kuhIceSys, kuhPitotPct, kuhIce, kuhAuto, kuhEfs, kuhEfsAuto, kuhEfsCylRange, kuhEfsCyl, kuhEfsReset, kuhAf, kuhHoist, kuhHoistJam, kuhGndFf, kuhOeiCeiling, kuhSys3Tick, kuhSys3Clear, kuhSys3Count, kuhSys3Open });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
