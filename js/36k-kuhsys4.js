'use strict';
// ══════════════════════════════════════════════════════
// 36k-kuhsys4.js — 흰수리(KUH-1CG) 계통 4 — 교범 보완 '16 주제' 묶음 7(OEI 상승률 11 · 시동 한계 12 · HIT·EPAC 13 · EGPWS 14 · 야간·NVG 15 · 캐빈 도어·호이스트 16)
//   ⑪ OEI 상승률(FLM 4.4.3 그림 1 · 4.4 그림 2) — 100% NR · 40 KIAS 위 한 엔진 가용 ΔTQ → 상승률(18,000 lb 에서 +28% 당 +1,000 fpm · 위 끝 1,500 · 09h perfExt) ·
//      Cat A TDP/LDP 는 교범에 없다 — H-V 회피와 표준 프로파일(10 ft 호버 → 40 KIAS → 50 KIAS 로 50 ft) · 이륙 거리 370±50 m · 착륙 440±50 m 를 잰다
//   ⑫ 시동(FLM 1.5 · 2.7 · 2.11 · AMM 71-00-01-711) — 36-kuhsys.js fadecStep(모터링 60초 · 연속 시동 뒤 매번 30분 · 무점화 NOLIGHT) +
//      APU ESU 모형(배터리 전압 · 5% 연료·점화 → 60% 시동모터 OFF → 95% 점화 OFF · EGT 987 · 오일 30 psi · 163°C · 8초 +70°C · 40초 90% · 재시동 전 2분 — 18b apuRunning 걸이 'apuBlock')
//   ⑬ HIT · EPAC(FLM 2.3 · 2.8.3 · SB-KUH-63-0051) — 지상 HIT(조건 30초 → System Tests Engine # → T45 Margin · 기준선 ±20 · 최근 10회 ±10 · 3회) · 밸브 점검(AIR SOUR · ENG A/I) ·
//      공중 EPAC(29.92 · AIR SOUR/ECS/A/I OFF · 80~160 KIAS · 상위모드 해제 · ±20 kt · 고도 300 ft) · 최대 동력 점검(다른 엔진 TRNG → NR −2% · TGT 951±5 · NG 멈춤 → ETF)
//   ⑭ EGPWS ST3453H(FLM 5.15 · 7.15) — 모드 1(SINK RATE · PULL UP) · 3(DON'T SINK) · 5(GLIDE SLOPE) · 6(감도별 고도 호창 — 32-callout.js 걸이 'raCalls') ·
//      MUTE 2초 TAWS INHIBIT(36c) · MINS(RA · BARO · TEMP COMP · 'Minimums, minimums' · +150 ft · 지상 해제 · 버그 색)
//   ⑮ 야간 · NVG — DISPLAY 스위치(36-kuhsys litOut) · CONS LT 5 V NVIS · WICS LED · 탐조등(NVG 벗음 확인 · IR 250 W · 110 KIAS — 37c 걸이 'hslVisWhy')
//   ⑯ 캐빈 도어 · 호이스트 — 객실 문 CLOSED · OPEN · LOCKED(60 KIAS 이하에서 여닫음 · 열림 60 · 활짝 잠금 140 KIAS) · CAS CABIN DOOR OPEN · 교관 고장(비행 중 열림) ·
//      호이스트 횡 팔 +56.4 in(36e KUH_WB) · AUX-P 때 주탱크 200 lb 마다 CG 약 4 mm 뒤로
//   🧭 흰수리 계통 4 창(🎬 시나리오 → 🚨 비상절차 · 🔍 찾기) — 성능 · 시동/APU · HIT·EPAC · EGPWS · 야간·NVG · 도어·호이스트
//   교범에 수치가 없는 것(프로파일 시작 · 끝 판정 · APU 단계 시간 · EGT 오름 · 밸브 점검 TGT 상승 크기 · TACTICAL 감도 · GS 1.3 dot · TEMP COMP 비율)은 바꾸기 쉬운 값으로 둔다(K7)
// ══════════════════════════════════════════════════════

(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  // ── 교범 값(📖 교범 한계 표 — 36f-kuhlim.js 와 한 표) ──
  kuhLimAdd([
    ['oeiRocTq', '성능', 'OEI 상승률 — 가용 ΔTQ 당', 28, '%', 'FLM 4.4.3 그림 1', '18,000 lb · 100% NR · 40 KIAS 위 — +28% 당 +1,000 fpm(무게에 반비례)'],
    ['oeiRocMax', '성능', 'OEI 상승률 도표 위 끝', 1500, 'fpm', 'FLM 4.4 그림 2', 'Referred Weight → Transfer Index(1~7) → ROC 0 ~ 1,500'],
    ['toDist', '성능', '이륙 거리(표준 프로파일)', 370, 'm', 'FLM 4.4.1', '±50 m · 10 ft 호버 → 40 KIAS → 50 KIAS 로 50 ft · Category A 도표는 교범에 없음'],
    ['ldgDist', '성능', '착륙 거리', 440, 'm', 'FLM 4.4.1', '±50 m · H-V 도표(1.3 · OEI 2.5분) 회피'],
    ['stMotor', '엔진', '모터링(시동기) 한 번 최대', 2, '분', 'FLM 2.7 · AMM 71-00-01-711', '2분 – 5분 정지 – 2분 – 30분 정지 · 1분 미만 모터링도 60초 냉각'],
    ['stFailCool', '엔진', '시동 실패 · 중지 뒤 냉각', 60, '초', 'FLM 2.7', ''],
    ['stConsCold', '엔진', '연속 시동(외기 15°C 이하)', 4, '회', 'FLM 2.7', '이후 매번 30분 냉각'],
    ['stConsHot', '엔진', '연속 시동(외기 16°C 이상)', 2, '회', 'FLM 2.7', '이후 매번 30분 냉각'],
    ['stNoLight', '엔진', '무점화 판정(외기 0°C 이하)', 18, '초', 'FLM 2.11', 'NG 증가 뒤 TGT 가 오르지 않으면 PCD OFF → BP ON → VAPOR VENT ON → 재시동'],
    ['stPost540', '엔진', '정지 뒤 TGT', 540, '°C', 'FLM 2.7', '이상이면 모터링으로 150°C 이하'],
    ['apuBattCold', '엔진', 'APU 시동 배터리(외기 −18°C 미만)', 24, 'V', 'FLM 1.5', ''],
    ['apuBattWarm', '엔진', 'APU 시동 배터리(외기 −18°C 이상)', 25, 'V', 'FLM 1.5', '최소 23 V'],
    ['apuBattMin', '엔진', 'APU 시동 배터리 최소', 23, 'V', 'FLM 1.5', ''],
    ['apuEgtLim', '엔진', 'APU EGT 한계', 987, '°C', 'FLM 1.5', '정상 약 675°C'],
    ['apuEgtNorm', '엔진', 'APU EGT 정상(시동 최고)', 675, '°C', 'FLM 1.5', ''],
    ['apuOilP', '엔진', 'APU 오일 압력 자동 정지', 30, 'psi', 'FLM 1.5', '이하'],
    ['apuOilT', '엔진', 'APU 오일 온도 자동 정지', 163, '°C', 'FLM 1.5', '초과'],
    ['apuLight', '엔진', 'APU 점화 판정', 8, '초', 'FLM 1.5', 'ESU 5% 뒤 이 안에 EGT +70°C 미달이면 실패'],
    ['apuHung', '엔진', 'APU 90% 도달', 40, '초', 'FLM 1.5', '이 안에 미달이면 실패'],
    ['apuWait', '엔진', 'APU 재시동 전 대기', 2, '분', 'FLM 1.5', '시동 실패 뒤'],
    ['hitTq', '엔진', 'HIT 토크', 60, '%', 'FLM 2.3', '30초 안정 · 정풍 · NR 100 · 다른 엔진 PCD IDLE(OEI HI) · ECS · ENG ANTI ICE · AIR SOUR OFF'],
    ['hitBase', '엔진', 'T45 Margin 기준선 허용', 20, '°C', 'FLM 2.3', '±20 · 최근 10회 평균은 ±10 · 넘으면 재수행(3회까지)'],
    ['hitAvg', '엔진', 'T45 Margin 최근 10회 평균 허용', 10, '°C', 'FLM 2.3', '±10'],
    ['hitBleed', '엔진', '밸브 점검 — AIR SOUR ENG TGT 상승', 5, '°C', 'FLM 2.3', '이상이면 정비'],
    ['hitAi', '엔진', '밸브 점검 — ENG ANTI ICE ON TGT 상승', 30, '°C', 'FLM 2.3', '이상이어야 정상(ENG A/I ON 표시)'],
    ['epacIasLo', '엔진', 'EPAC 속도 아래 끝', 80, 'KIAS', 'FLM 2.8.3', '80 KIAS 안정 · 29.92 · AIR SOUR · ECS · ENG ANTI ICE OFF · 상위모드 해제'],
    ['epacIasHi', '엔진', 'EPAC 속도 위 끝', 160, 'KIAS', 'FLM 2.8.3', ''],
    ['epacDIas', '엔진', 'EPAC 중 속도 변화', 20, 'kt', 'FLM 2.8.3', '±'],
    ['epacAlt', '엔진', 'EPAC 중 고도 변화', 300, 'ft', 'FLM 2.8.3', '미만'],
    ['epacTgt', '엔진', '최대 동력 점검 끝 TGT', 951, '°C', 'FLM 2.8.3 · SB-KUH-63-0051 R01', '±5 · 또는 NR −2% · NG 더 오르지 않음 → TGT · NG 기록 → ETF'],
    ['gpM1Ra', 'EGPWS', '모드 1 작동 높이', 1500, 'ft AGL', 'FLM 5.15', '이하 · RALT 정상일 때'],
    ['gpM1Vs', 'EGPWS', '모드 1 강하율', 1200, 'fpm', 'FLM 5.15', '넘으면 SINK RATE · 계속되면 3초 안 PULL UP'],
    ['gpM3Arm', 'EGPWS', '모드 3 작동 높이(NORM)', 95, 'ft AGL', 'FLM 5.15', '넘게 오른 뒤 높이의 40% 넘게 잃으면 DON\'T SINK'],
    ['gpM3ArmLo', 'EGPWS', '모드 3 작동 높이(LOW-SENS)', 75, 'ft AGL', 'FLM 5.15', 'TACTICAL · OBST-ONLY 는 모드 3 없음'],
    ['gpM3Dis', 'EGPWS', '모드 3 해제 높이(NORM)', 299, 'ft AGL', 'FLM 5.15', '위에서는 없음'],
    ['gpM3DisLo', 'EGPWS', '모드 3 해제 높이(LOW-SENS)', 149, 'ft AGL', 'FLM 5.15', ''],
    ['gpM3Loss', 'EGPWS', '모드 3 잃은 높이', 40, '%', 'FLM 5.15', ''],
    ['gpM5Ra', 'EGPWS', '모드 5 높이(NORM)', 400, 'ft AGL', 'FLM 5.15', 'GS 아래면 GLIDE SLOPE'],
    ['gpM5RaLo', 'EGPWS', '모드 5 높이(LOW-SENS)', 200, 'ft AGL', 'FLM 5.15', ''],
    ['gpMute', 'EGPWS', 'TAWS INHIBIT — MUTE 누름', 2, '초', 'FLM 5.15', '이상 · EGPWS/FLTA 경보 중지 · 고도 호창 · 지형 시현은 그대로'],
    ['minsRearm', 'EGPWS', 'MINS 호창 다시 걸림', 150, 'ft', 'FLM 7.15-5', 'MINS 위 · 지상이면 해제 · 청록 버그 · 100 ft 안 흰색 · 도달 황색'],
    ['srchIr', '야간', '탐조등 IR 출력', 250, 'W', 'FLM 5 · 탐조등', '이하 · 펼침 · 전진 110 KIAS 이내 · NVG 착용 조종사 인가'],
    ['consLt', '야간', '콘솔 조명(CONS LT UP · LO)', 5, 'V', 'FLM 1.15', 'NVIS'],
    ['hoistBl', '호이스트', '호이스트 횡 팔', 56.4, 'in', 'FLM 1.4 p3 그림 2', '우측 · 횡 CG −3.15 ~ +3.54 in · 환자 · 화물은 좌측'],
    ['auxPCg', '호이스트', 'AUX-P 때 종 CG 후방 이동', 4, 'mm', 'FLM 5.24 p9', '주탱크 200 lb 소모마다 약 — 호이스트 제한'],
    ['ropeHold', '호이스트', '천정 레펠 · 핸드홀드', 130, 'kg', 'FLM 1.4', '2인'],
  ]);

  // ── 교범에 수치가 없어 바꾸기 쉬운 값 ──
  const K7 = {
    to: { agl: 30, kt0: 5, aglEnd: 50, ktEnd: 50 },                   // 이륙 프로파일 — 30 ft 안에서 5 kt 넘으면 시작 · 50 ft · 50 KIAS 에서 끝
    ld: { agl: 50, kt: 40, stop: 1 },                                  // 착륙 — 50 ft 를 40 KIAS 이상으로 내려 지나면 시작 · 1 kt 아래(멈춤)에서 끝
    profTol: 50, profMaxS: 180,                                        // 거리 허용(m — 교범 ±50) · 너무 길면 버린다(초)
    apu: { full: 17, p5: 1, slow: 1.4, hang: 25, egtUp: 6, egtRun: 520, oilP: 60, oilT: 95, oilPDrop: 5, oilTRise: 2, hot: 60, hungPct: 70 },   // 정상 17초(18b APU_START_MS) · 전압이 모자라면 ×1.4
    hit: { tqLo: 55, tqHi: 65, nr: 99, hold: 30, test: 20, bleed: 3, bleedBad: 8, ai: 35, aiBad: 10, keep: 10, tries: 3 },   // 밸브 점검 TGT 상승(정상 · 고장) — 교범은 문턱만
    epac: { ngRise: 2, flatS: 3, flatNg: 0.2, nrEnd: 98, tgtEnd: 946 },
    gs: { dots: 1.3 },                                                 // 모드 5 — GS 아래 1.3 dot
    tcompPct: 4,                                                       // TEMP COMP — ISA 보다 10°C 낮을 때마다 MINS +4%
    sayRep: 4,                                                         // PULL UP 다시 말하기(초)
  };
  const _k7Ov = (id, d) => { try { const v = ovhdGet(id); return v === undefined ? d : v; } catch (e) { return d; } };
  function _k7Air() {
    try { if (simModeOn && typeof _simOnGnd !== 'undefined') return !_simOnGnd; } catch (e) { _swallow(e); }
    try { return radarAltFt() >= 5; } catch (e) { return false; }
  }
  function _k7P() { try { return engParams(); } catch (e) { return null; } }
  function _k7Ias() { try { return Math.max(0, S.spd || 0); } catch (e) { return 0; } }
  function _k7Ra() { try { return radarAltFt(); } catch (e) { return 999; } }
  function _k7Oat() { try { return oatNowC(); } catch (e) { return 15; } }
  function _k7Vs() { try { return Number(S.vs) || 0; } catch (e) { return 0; } }
  function _k7Gs() { try { return Math.max(0, Number.isFinite(S.gs) ? S.gs : (Number(S.spd) || 0)); } catch (e) { return 0; } }
  function _k7Say(msg, kind) { try { uiToast(msg, kind === undefined ? 'warn' : kind, 5000); } catch (e) { _swallow(e); } try { fdrNote(msg, kind === 'err' ? 'err' : kind === '' ? '' : 'warn'); } catch (e) { _swallow(e); } }
  function _k7Voice(t) { try { _say(t); } catch (e) { _swallow(e); } }
  function _k7Upper() {
    try { return !!(hdgSelOn || navApOn || altHoldOn || crhtOn || simIasOn || gspdOn || gsOn || vsModeOn || gaOn || altArmed); } catch (e) { return false; }
  }

  // ══════════ ⑪ OEI 상승률 · 이착륙 프로파일 ══════════
  // ΔTQ — 한 엔진 가용 토크(%) − 그 속도 수평에 한 엔진이 내야 할 토크 · gw(lb) — 무게에 거꾸로 비례 · 도표 위 끝에서 자른다(음수는 그대로 — 내려간다)
  function kuhOeiRoc(dTq, gw) {
    const R = TUNE.kuhFlm.oeiRoc, v = dTq / R.dTq * R.fpm * R.gw / Math.max(1, +gw || R.gw);
    return Math.round(Math.min(kuhLimV('oeiRocMax'), v) / 10) * 10;
  }
  const kuhProf = { run: null, last: { to: null, ld: null }, log: [] };
  let _k7PfIas = 0, _k7PfRa = 0;
  function _k7ProfDist(r) { try { const [n, e] = llNEm(r.lat, r.lon, S.lat, S.lon); return Math.hypot(n, e); } catch (e) { return 0; } }
  function _k7ProfEnd(r, ok) {
    kuhProf.run = null;
    if (!ok) return;
    const m = Math.round(_k7ProfDist(r)), tgt = kuhLimV(r.k === 'to' ? 'toDist' : 'ldgDist'), good = Math.abs(m - tgt) <= K7.profTol;
    const res = { k: r.k, m, tgt, good, hv: Math.round(r.hv), t: Math.round(r.t), at: Date.now() };
    kuhProf.last[r.k] = res; kuhProf.log.unshift(res); if (kuhProf.log.length > 20) kuhProf.log.pop();
    _k7Say(`${r.k === 'to' ? '이륙' : '착륙'} 거리 ${m} m(${tgt}±${K7.profTol} — ${good ? '맞음' : m > tgt ? '김' : '짧음'}) · H-V 회피 영역 ${res.hv}초`, good && !res.hv ? '' : 'warn');
  }
  function _k7ProfStep(dt) {
    const air = _k7Air(), ra = _k7Ra(), ias = _k7Ias(), r = kuhProf.run;
    let hvIn = false; try { hvIn = !!hvState().avoid; } catch (e) { _swallow(e); }
    if (r) {
      r.t += dt; if (hvIn && air) r.hv += dt;
      if (r.t > K7.profMaxS) _k7ProfEnd(r, false);
      else if (r.k === 'to') {
        if (!air || ias < 2) _k7ProfEnd(r, false);
        else if (ra >= K7.to.aglEnd && ias >= K7.to.ktEnd) _k7ProfEnd(r, true);
      } else if (ra > 150 && _k7Vs() > 0) _k7ProfEnd(r, false);            // 복행
      else if (_k7Gs() < K7.ld.stop || (!air && _k7Gs() < 3)) _k7ProfEnd(r, true);
    } else if (air && ra <= K7.to.agl && ias > K7.to.kt0 && _k7PfIas <= K7.to.kt0) {
      kuhProf.run = { k: 'to', lat: S.lat, lon: S.lon, t: 0, hv: 0 };
    } else if (air && _k7PfRa > K7.ld.agl && ra <= K7.ld.agl && ias >= K7.ld.kt && _k7Vs() < 0) {
      kuhProf.run = { k: 'ld', lat: S.lat, lon: S.lon, t: 0, hv: 0 };
    }
    _k7PfIas = ias; _k7PfRa = ra;
  }

  // ══════════ ⑫ APU ESU 시동 모형 ══════════
  //   _apuOnT(18b — CONTR ON 시각)에서 흐른 시간으로 셈한다(검사가 _apuOnT 를 옮겨도 그대로) · 실패하면 'APU FAIL' · CONTR 를 껐다 2분 뒤에 다시
  const _K7_APU_FLT = [['NOLIGHT', '점화 안 됨(8초 +70°C 미달)'], ['HUNG', '걸림(40초 90% 미달)'], ['HOT', 'EGT 과열(987°C)'], ['OILP', '오일 압력 낮음(30 psi)'], ['OILT', '오일 온도 높음(163°C)']];
  const kuhApu = { flt: { NOLIGHT: false, HUNG: false, HOT: false, OILP: false, OILT: false }, fltT: {}, fail: '', failT: 0, onT: null, wait: false, st: null };
  function kuhBattV() { let soc = 100; try { soc = elecBatt.soc; } catch (e) { _swallow(e); } return 22 + 4 * clamp(+soc || 0, 0, 100) / 100; }
  function kuhApuNeedV(oat = _k7Oat()) { return kuhLimV(oat < -18 ? 'apuBattCold' : 'apuBattWarm'); }
  function kuhApuFault(k, on) {
    if (!(k in kuhApu.flt)) return;
    kuhApu.flt[k] = !!on; if (on) kuhApu.fltT[k] = performance.now(); else delete kuhApu.fltT[k];
    _k7Say(`APU ${(_K7_APU_FLT.find(x => x[0] === k) || [k, k])[1]} ${on ? '고장' : '풀림'}`, on ? 'err' : '');
  }
  function _k7ApuFail(k, why) {
    if (kuhApu.fail) return;
    kuhApu.fail = k; kuhApu.failT = performance.now();
    _k7Say(`APU FAIL — ${why} · 자동 정지 · CONTR OFF → ${kuhLimV('apuWait')}분 뒤 다시`, 'err');
  }
  // 지금 APU 상태 { st: OFF · WAIT · START · RUN · FAIL, pct, egt, oilP, oilT, v, need, phase }
  function kuhApuState(now = performance.now()) {
    let on = null; try { _apuSync(); on = _apuOnT; } catch (e) { _swallow(e); }   // 18b — CONTR 스위치를 따라 맞춘 뒤
    const oat = _k7Oat(), v = kuhBattV(), need = kuhApuNeedV(oat), L = kuhLimV, A = K7.apu;
    const o = { st: 'OFF', pct: 0, egt: oat, oilP: 0, oilT: oat, v, need, phase: '' };
    if (on !== kuhApu.onT) {                                         // 새로 CONTR ON(또는 OFF)
      kuhApu.onT = on;
      if (on !== null && kuhApu.fail) {
        if (on - kuhApu.failT < L('apuWait') * 60000) kuhApu.wait = true;
        else { kuhApu.fail = ''; kuhApu.wait = false; }
      } else if (on === null) kuhApu.wait = false;
    }
    if (on === null) return (kuhApu.st = o);
    if (kuhApu.wait) { o.st = 'WAIT'; o.phase = `재시동 전 ${L('apuWait')}분(실패 ${Math.ceil((now - kuhApu.failT) / 1000)}초 전) — CONTR OFF 뒤 다시`; return (kuhApu.st = o); }
    if (kuhApu.fail) { o.st = 'FAIL'; o.phase = (_K7_APU_FLT.find(x => x[0] === kuhApu.fail) || ['', kuhApu.fail])[1]; return (kuhApu.st = o); }
    const t = (now - on) / 1000, k = v < need ? A.slow : 1, T = A.full * k, t5 = A.p5 * k;
    // NG(%) — 0 → 5%(1초) → 100%(T) · 전압이 최소 아래면 25% 에서 멈춘다 · HUNG 고장은 70% 에서
    let pct = t < t5 ? 5 * t / t5 : 5 + 95 * clamp((t - t5) / Math.max(1, T - t5), 0, 1);
    if (v < L('apuBattMin')) pct = Math.min(pct, A.hang);
    if (kuhApu.flt.HUNG) pct = Math.min(pct, A.hungPct);
    // EGT — 5% 에서 불이 붙어 정상 최고 675 까지 오르고 다 돌면 520 쯤 · NOLIGHT 는 그대로 · HOT 은 계속 오른다
    let egt = oat;
    if (t >= t5 && !kuhApu.flt.NOLIGHT) {
      const up = clamp((t - t5) / (A.egtUp * k), 0, 1);
      egt = up < 1 ? oat + (L('apuEgtNorm') - oat) * up : L('apuEgtNorm') - (L('apuEgtNorm') - A.egtRun) * clamp((t - t5 - A.egtUp * k) / Math.max(1, T - t5 - A.egtUp * k), 0, 1);
      if (kuhApu.flt.HOT) egt = oat + (L('apuEgtNorm') - oat) * up + A.hot * Math.max(0, t - t5 - 2);
    }
    o.pct = pct; o.egt = egt;
    o.phase = pct < 5 ? 'ESU 가속' : pct < 60 ? '연료 · 점화 ON(5%)' : pct < 95 ? '시동모터 OFF(60%)' : pct < 100 ? '점화 OFF(95%)' : '작동';
    // 실패 판정
    if (t >= t5 + L('apuLight') && egt - oat < 70) { _k7ApuFail('NOLIGHT', `5% 뒤 ${L('apuLight')}초 안 EGT +70°C 미달`); return kuhApuState(now); }
    if (t >= L('apuHung') && pct < 90) { _k7ApuFail('HUNG', v < L('apuBattMin') ? `배터리 ${v.toFixed(1)} V — 최소 ${L('apuBattMin')} V 아래 · ${L('apuHung')}초 안 90% 미달` : `${L('apuHung')}초 안 90% 미달`); return kuhApuState(now); }
    if (egt > L('apuEgtLim')) { _k7ApuFail('HOT', `EGT ${Math.round(egt)}°C — ${L('apuEgtLim')}°C 넘음`); return kuhApuState(now); }
    if (pct >= 100) {
      const tp = kuhApu.fltT.OILP, tt = kuhApu.fltT.OILT;
      o.oilP = kuhApu.flt.OILP && tp ? Math.max(0, A.oilP - A.oilPDrop * (now - tp) / 1000) : A.oilP;
      o.oilT = kuhApu.flt.OILT && tt ? A.oilT + A.oilTRise * (now - tt) / 1000 : A.oilT;
      if (o.oilP <= L('apuOilP')) { _k7ApuFail('OILP', `오일 압력 ${Math.round(o.oilP)} psi — ${L('apuOilP')} psi 이하`); return kuhApuState(now); }
      if (o.oilT > L('apuOilT')) { _k7ApuFail('OILT', `오일 온도 ${Math.round(o.oilT)}°C — ${L('apuOilT')}°C 넘음`); return kuhApuState(now); }
      o.st = 'RUN';
    } else { o.st = 'START'; o.oilP = A.oilP * pct / 100; }
    o.slow = k > 1; o.t = t; o.T = T;
    return (kuhApu.st = o);
  }
  appHook('apuBlock', b => b || (KUH_HUMS && kuhApuState().st !== 'RUN'));
  appHook('kuhCasMsgs', out => {
    if (!KUH_HUMS) return out;
    const have = new Set(out.map(m => m.t)), add = (t, c) => { if (!have.has(t)) { out.push({ t, c }); have.add(t); } };
    if (kuhApu.fail && _k7Ov('apuContr', 'OFF') === 'ON') add('APU FAIL', KUH_CAS_COL.C);
    if (kuhDoor.L !== 'CLOSED') add('CABIN DOOR OPEN LH', KUH_CAS_COL.C);
    if (kuhDoor.R !== 'CLOSED') add('CABIN DOOR OPEN RH', KUH_CAS_COL.C);
    return out;
  });

  // ══════════ ⑬ HIT · EPAC ══════════
  const kuhHit = { hold: { 1: 0, 2: 0 }, log: { 1: [], 2: [] }, base: { 1: null, 2: null }, tries: { 1: 0, 2: 0 }, last: { 1: null, 2: null },
                   deg: { 1: 0, 2: 0 }, bleedBad: { 1: false, 2: false }, aiBad: { 1: false, 2: false } };
  // 밸브 점검 TGT 상승(°C) — AIR SOUR ENG(블리드) · ENG ANTI ICE ON
  function kuhBleedDt(n) { return kuhHit.bleedBad[n] ? K7.hit.bleedBad : K7.hit.bleed; }
  function kuhAiDt(n) { return kuhHit.aiBad[n] ? K7.hit.aiBad : K7.hit.ai; }
  // T45 Margin(°C) — 18b 'T45 Margin' 줄과 같은 식 · 엔진 열화 · 블리드 · 방빙이 TGT 를 올린 만큼 줄어든다
  function _k7T45Adj(v, n) { return v - (kuhHit.deg[n] || 0) - (_k7Ov('airSour', 'ENG') === 'ENG' ? kuhBleedDt(n) : 0) - (_k7Ov('engAi' + n, 'OFF') === 'ON' ? kuhAiDt(n) : 0); }
  appHook('t45', (v, n) => KUH_HUMS ? _k7T45Adj(v, n) : v);
  function kuhT45(n) { const P = _k7P(), e = P ? P['e' + n] : null; return e ? _k7T45Adj(80 - 0.5 * (e.tq || 0), n) : null; }
  // HIT 조건(지상) — 글이 비면 갖춤
  function kuhHitWhy(n) {
    if (_k7Air()) return '지상(정풍)에서';
    if (_k7Ov('ecsMode', 'OFF') !== 'OFF') return 'ECS OFF';
    if (_k7Ov('engAi1', 'OFF') === 'ON' || _k7Ov('engAi2', 'OFF') === 'ON') return 'ENG ANTI ICE OFF';
    if (_k7Ov('airSour', 'ENG') !== 'OFF') return 'AIR SOUR OFF';
    const P = _k7P(); if (!P) return '엔진 값 없음';
    if (!((P.nr || 0) >= K7.hit.nr)) return `NR ${Math.round(P.nr || 0)}% — 100%`;
    if (_k7Ov('pcd' + (3 - n), 'FLY') !== 'IDLE') return `다른 엔진(${3 - n}) PCD IDLE`;
    const tq = P['e' + n].tq || 0;
    if (tq < K7.hit.tqLo || tq > K7.hit.tqHi) return `ENG${n} TQ ${Math.round(tq)}% — ${kuhLimV('hitTq')}%`;
    return '';
  }
  // 지상 System Tests Engine # 가 끝나면(36-kuhsys.js 걸이 'engTestDone') — 조건을 30초 + 시험 20초 지켰으면 T45 Margin 을 기록 · 판정
  function kuhHitRecord(n, m) {
    const H = kuhHit, L = kuhLimV, log = H.log[n];
    const avg = log.length ? log.reduce((s, x) => s + x.m, 0) / log.length : null;
    if (H.base[n] == null) H.base[n] = m;
    const dB = m - H.base[n], dA = avg == null || log.length < 3 ? 0 : m - avg;
    const off = Math.abs(dB) > L('hitBase') ? `기준선 ${H.base[n]}°C 에서 ${dB > 0 ? '+' : ''}${Math.round(dB)}` : Math.abs(dA) > L('hitAvg') ? `최근 ${log.length}회 평균 ${Math.round(avg)}°C 에서 ${dA > 0 ? '+' : ''}${Math.round(dA)}` : '';
    let verdict;
    if (off) { H.tries[n]++; verdict = H.tries[n] >= K7.hit.tries ? `정비 — ${off}(${H.tries[n]}회 벗어남)` : `재수행 ${H.tries[n]}/${K7.hit.tries} — ${off}`; }
    else { H.tries[n] = 0; verdict = '정상'; log.push({ m, at: Date.now() }); if (log.length > K7.hit.keep) log.shift(); }
    H.last[n] = { m, verdict, ok: !off, at: Date.now() };
    _k7Say(`ENG${n} HIT — T45 Margin ${m}°C · ${verdict}`, off ? 'warn' : '');
    return H.last[n];
  }
  appHook('engTestDone', (id, st) => {
    if (!KUH_HUMS || !/^Engine [12]$/.test(id)) return;
    const n = +id.slice(-1);
    if (st === 'Done') {
      const why = kuhHitWhy(n);
      if (!why && kuhHit.hold[n] >= K7.hit.hold + K7.hit.test - 0.5) kuhHitRecord(n, Math.round(kuhT45(n)));
      else { kuhHit.last[n] = { m: null, verdict: `HIT 조건 미충족 — ${why || `${K7.hit.hold}초 안정 뒤 시험`}`, ok: false, at: Date.now() }; _k7Say(`ENG${n} HIT 조건 미충족 — ${why || `조건 ${K7.hit.hold}초 안정 뒤 시험`}`); }
    }
    kuhEpac.run[n] = null;
  });
  // 공중 EPAC(엔진 동력 점검) 시작 조건 — 지상은 HIT(막지 않는다)
  function kuhEpacWhy() {
    if (!_k7Air()) return '';
    const L = kuhLimV, q = Number.isFinite(window._qnhHpa) ? window._qnhHpa : 1013.25, ias = _k7Ias();
    if (Math.abs(q - 1013.25) > 0.6) return '고도계 29.92 로';
    if (_k7Ov('airSour', 'ENG') !== 'OFF') return 'AIR SOUR OFF';
    if (_k7Ov('ecsMode', 'OFF') !== 'OFF') return 'ECS 모드 OFF';
    if (_k7Ov('engAi1', 'OFF') === 'ON' || _k7Ov('engAi2', 'OFF') === 'ON') return 'ENG ANTI ICE OFF';
    if (ias < L('epacIasLo') || ias > L('epacIasHi')) return `속도 ${Math.round(ias)} KIAS — ${L('epacIasLo')}~${L('epacIasHi')}`;
    if (_k7Upper()) return '모든 상위 모드 해제';
    return '';
  }
  appHook('engTestWhy', (w, id) => w || (KUH_HUMS ? kuhEpacWhy() : ''));
  // 최대 동력 점검(EPAC — 다른 엔진 TRNG) · 도는 중 시험(System Tests)의 속도 · 고도 지키기
  const kuhEpac = { run: { 1: null, 2: null }, max: null, last: { 1: null, 2: null } };
  function kuhEpacArm(n) {
    if (!n) { kuhEpac.max = null; return; }
    kuhEpac.max = { n, st: 'ARM', t: 0 };
    _k7Say(`ENG${n} 최대 동력 점검 — 조건(29.92 · AIR SOUR · ECS · A/I OFF · 80 KIAS · 상위모드 해제)에서 ENG${3 - n} TRAINING TRNG → 컬렉티브 올리며 고도 유지`, '');
  }
  function _k7EpacDev(r) {
    const L = kuhLimV, dA = Math.abs((S.alt || 0) - r.alt0), dV = Math.abs(_k7Ias() - r.ias0);
    return dA >= L('epacAlt') ? `고도 ${Math.round(dA)} ft 바뀜(${L('epacAlt')} ft 미만)` : dV > L('epacDIas') ? `속도 ${Math.round(dV)} kt 바뀜(±${L('epacDIas')})` : '';
  }
  function _k7EpacStep(dt) {
    // System Tests Engine # — 공중에서 도는 동안 속도 ±20 · 고도 300 ft
    [1, 2].forEach(n => {
      const id = 'Engine ' + n;
      if (!sysTst.run[id] || !_k7Air()) { if (!sysTst.run[id]) kuhEpac.run[n] = null; return; }
      if (!kuhEpac.run[n]) kuhEpac.run[n] = { alt0: S.alt || 0, ias0: _k7Ias() };
      const why = _k7EpacDev(kuhEpac.run[n]);
      if (why) { delete sysTst.run[id]; sysTst.st[id] = 'Abort'; sysTst.abortY[n - 1] = true; kuhEpac.run[n] = null; _k7Say(`${id} EPAC Abort — ${why}`, 'err'); }
    });
    const M = kuhEpac.max; if (!M) return;
    const n = M.n, P = _k7P(); if (!P) return;
    const E = P['e' + n], trng = (() => { try { return simEngTrng && simEngFail === 3 - n; } catch (e) { return false; } })();
    if (M.st === 'ARM') {
      if (!kuhEpacWhy() && _k7Air() && trng) Object.assign(M, { st: 'RUN', t: 0, alt0: S.alt || 0, ias0: _k7Ias(), ng0: E.ng, ngMax: E.ng, ngT: 0, tgtMax: E.tgt });
      return;
    }
    if (M.st !== 'RUN') return;
    M.t += dt;
    const why = !trng ? `ENG${3 - n} TRAINING 풀림` : _k7EpacDev(M);
    if (why) { M.st = 'ABORT'; M.why = why; _k7Say(`ENG${n} 최대 동력 점검 중지 — ${why}`, 'err'); return; }
    if (E.ng > M.ngMax + K7.epac.flatNg) { M.ngMax = E.ng; M.ngT = 0; } else M.ngT += dt;
    M.tgtMax = Math.max(M.tgtMax, E.tgt);
    const end = (P.nr || 100) <= K7.epac.nrEnd ? `NR ${Math.round(P.nr)}%(−2%)` : E.tgt >= K7.epac.tgtEnd ? `TGT ${Math.round(E.tgt)}°C(${kuhLimV('epacTgt')}±5)` :
      M.ngMax >= M.ng0 + K7.epac.ngRise && M.ngT >= K7.epac.flatS ? `NG ${M.ngMax.toFixed(1)}% 더 오르지 않음` : '';
    if (!end) return;
    const etf = clamp(100 + (FADEC.tgtLim - E.tgt) * 0.02, 95, 110);   // 36d PIP 와 같은 식
    M.st = 'DONE'; M.res = { tgt: Math.round(E.tgt), ng: +E.ng.toFixed(1), why: end, etf };
    kuhEpac.last[n] = Object.assign({ at: Date.now() }, M.res);
    try { pip.epac[n] = { etf, t: _pipNow() }; } catch (e) { _swallow(e); }
    _k7Say(`ENG${n} EPAC — ${end} · TGT ${M.res.tgt}°C · NG ${M.res.ng}% · ETF ${etf.toFixed(1)} → PIP STATUS EPAC`, '');
  }

  // ══════════ ⑭ EGPWS 모드 1 · 3 · 5 · 6 · MINS ══════════
  const kuhGpws = { alert: '', m1T: 0, m3Ready: false, m3Arm: false, m3Max: 0, said: '', sayT: 0, n: { m1: 0, m3: 0, m5: 0 } };
  const _K7_GP_SAY = { 'PULL UP': 'Pull up', 'SINK RATE': 'Sink rate', "DON'T SINK": "Don't sink", 'GLIDE SLOPE': 'Glideslope' };
  function _k7RaOk() { try { return !raSt.pfl.length; } catch (e) { return true; } }
  function _k7GpInh() { let i = false; try { i = !!inhibTaws; } catch (e) { _swallow(e); } return i || !!kpEg.inh; }
  function _k7GpStep(dt) {
    const G = kuhGpws, L = kuhLimV, air = _k7Air(), ra = _k7Ra(), vs = _k7Vs(), sens = kpEg.sens, low = sens === 'LOW';
    let a = '';
    if (!air) { G.m1T = 0; G.m3Ready = true; G.m3Arm = false; G.m3Max = 0; }
    else if (_k7RaOk()) {
      // 모드 1 — 1,500 ft 아래 강하율 1,200 fpm 넘음 → SINK RATE · 3초 이어지면 PULL UP
      if (ra <= L('gpM1Ra') && vs < -L('gpM1Vs')) { G.m1T += dt; a = G.m1T >= 3 ? 'PULL UP' : 'SINK RATE'; } else G.m1T = 0;
      // 모드 3 — 이륙(지상에서 뜬 뒤) 작동 높이 넘게 오르면 걸고 · 해제 높이 위로 가면 끝 · 오른 높이의 40% 넘게 잃으면 DON'T SINK(TACTICAL · OBST-ONLY 없음)
      if (sens === 'NORM' || low) {
        const arm = L(low ? 'gpM3ArmLo' : 'gpM3Arm'), dis = L(low ? 'gpM3DisLo' : 'gpM3Dis');
        if (G.m3Ready && ra > arm) G.m3Arm = true;
        if (ra >= dis) { G.m3Arm = false; G.m3Ready = false; }
        if (G.m3Arm) { G.m3Max = Math.max(G.m3Max, ra); if (!a && vs < 0 && G.m3Max - ra > G.m3Max * L('gpM3Loss') / 100) a = "DON'T SINK"; }
      } else { G.m3Arm = false; }
      // 모드 5 — GS 아래 1.3 dot · NORM 400 · LOW-SENS 200 ft 아래
      if (!a && (sens === 'NORM' || low) && ra <= L(low ? 'gpM5RaLo' : 'gpM5Ra')) {
        let d = null; try { d = gsDeviation(); } catch (e) { _swallow(e); }
        if (d && Number.isFinite(d.dots) && d.dots < -K7.gs.dots) a = 'GLIDE SLOPE';
      }
    }
    if (_k7GpInh()) a = '';
    if (a && a !== G.alert) G.n[a === "DON'T SINK" ? 'm3' : a === 'GLIDE SLOPE' ? 'm5' : 'm1']++;
    const now = performance.now();
    const m = kpEg.mute;                                               // 끈 경보가 끝나면 다시 울리게(TAWS 의 TERRAIN · PULL UP 은 36c 몫)
    if (m && m !== 'TERRAIN' && m !== a && !(m === 'PULL UP' && kpTaws.lvl === 'PULL UP')) kpEg.mute = '';
    if (!a) G.said = '';
    else if (a !== kpEg.mute && (a !== G.said || (a === 'PULL UP' && now - G.sayT > K7.sayRep * 1000))) { G.said = a; G.sayT = now; _k7Voice(_K7_GP_SAY[a]); }
    G.alert = a;
  }
  appHook('kpEgAlert', lvl => lvl === 'PULL UP' || lvl === 'INHB' || !KUH_HUMS ? lvl : (kuhGpws.alert || lvl));
  // 모드 6(표 6) — 감도마다 꼭 하는 높이 · 막는 높이 · 고를 수 있는 높이(kpEg.co — 36c 에 남긴다)
  const _K7_M6 = { NORM: { req: [300], sup: [], sel: [200, 100, 50, 40, 30, 20, 10] }, LOW: { req: [100], sup: [300, 200], sel: [50, 40, 30, 20, 10] },
                TAC: { req: [20], sup: [300, 200, 100], sel: [50, 40, 30, 10] }, OBST: { req: [], sup: [300, 200, 100], sel: [50, 40, 30, 20, 10] } };
  const KUH_CO_SEL = [200, 100, 50, 40, 30, 20, 10];
  function kuhCoSel() { return String(kpEg.co || '').split(',').map(Number).filter(h => KUH_CO_SEL.includes(h)); }
  function kuhRaCalls(sens = kpEg.sens) {
    const M = _K7_M6[sens] || _K7_M6.NORM, pick = kuhCoSel().filter(h => M.sel.includes(h) && !M.sup.includes(h));
    return [...new Set([...M.req, ...pick])].sort((a, b) => b - a);
  }
  function kuhCoToggle(h) { const s = new Set(kuhCoSel()); if (s.has(h)) s.delete(h); else s.add(h); kpEg.co = [...s].sort((a, b) => b - a).join(','); try { _kpStbySave(); } catch (e) { _swallow(e); } }
  appHook('raCalls', c => KUH_HUMS ? kuhRaCalls() : c);
  // MINS — RA MIN(전파고도) · BARO MIN(기압고도 · TEMP COMP 면 ISA 보다 10°C 낮을 때마다 +4%)
  function kuhMinsEff() {
    const m = +kpEg.mins || 0;
    if (kpEg.minsType !== 'BARO' || !kpEg.tcomp) return m;
    const isa = 15 - 1.98 * m / 1000, d = isa - _k7Oat();
    return Math.round(m * (1 + K7.tcompPct / 100 * Math.max(0, d) / 10));
  }
  function _k7MinsStep() {
    const air = _k7Air(), m = kuhMinsEff();
    if (!air || !(m > 0)) { kpEg.minsArm = false; kpEg.minsSt = ''; return; }   // 지상이면 해제
    const h = kpEg.minsType === 'BARO' ? altInd() : _k7Ra();   // BARO 최저 고도 — 계기 고도(BARO 로 읽은)
    if (h > m + kuhLimV('minsRearm')) kpEg.minsArm = true;
    else if (kpEg.minsArm && h <= m && S.running) { kpEg.minsArm = false; _k7Voice('Minimums, minimums'); }
    kpEg.minsSt = h <= m ? 'hit' : h <= m + 100 ? 'near' : '';
  }

  // ══════════ ⑮ 야간 · NVG ══════════
  const KUH_WICS = ['HIGH', 'NORMAL', 'NVG', 'TIME', 'OFF'];
  const kuhNvg = { wics: 'NORMAL', nvgOff: false, visOn: 0, visBad: 0 };
  appHook('hslVisWhy', w => {
    if (!KUH_HUMS) return w;
    if (kuhNvg.nvgOff) { kuhNvg.visOn++; return ''; }
    kuhNvg.visBad++;
    return '⚠ NVG 착용 중 — 조종사 인가 · NVG 벗은 것 확인(🧭 흰수리 계통 4 → 야간 · NVG) 뒤 가시광(VIS) ON · OFF 요청 시 즉시 OFF';
  });
  function kuhWicsWhy() { return _k7Ov('display', 'DAY') === 'NVG' && (kuhNvg.wics === 'HIGH' || kuhNvg.wics === 'NORMAL') ? 'DISPLAY NVG — WICS LED 를 NVG 또는 OFF 로' : ''; }

  // ══════════ ⑯ 캐빈 도어 · 호이스트 CG ══════════
  const KUH_DOOR = ['CLOSED', 'OPEN', 'LOCKED'];
  const kuhDoor = { L: 'CLOSED', R: 'CLOSED', n: 0 };
  function kuhDoorSet(side, st, force) {
    if (!(side in kuhDoor) || side === 'n' || !KUH_DOOR.includes(st)) return false;
    const ias = _k7Ias();
    if (!force && _k7Air() && ias > kuhLimV('vDoorOp')) { _k7Say(`객실 문은 ${kuhLimV('vDoorOp')} KIAS 이하에서 열고 닫는다(지금 ${Math.round(ias)} KIAS)`); return false; }
    kuhDoor[side] = st; return true;
  }
  function kuhDoorFault(side) { kuhDoor[side] = 'OPEN'; kuhDoor.n++; _k7Say(`CABIN DOOR OPEN ${side === 'L' ? 'LH' : 'RH'} — 즉시 ${kuhLimV('vDoorOp')} KIAS 이하 → 닫거나 완전 개방 고정(객실 승무원 없으면 착륙 뒤)`, 'err'); }
  appHook('kuhLimChecks', (out, air, ias) => {
    if (!KUH_HUMS || !air) return out;
    ['L', 'R'].forEach(s => {
      const st = kuhDoor[s]; if (st === 'CLOSED') return;
      const id = st === 'OPEN' ? 'vDoorOp' : 'vDoorLock', lim = kuhLimV(id);
      out.push(['DOOR' + s, `객실 문 ${s === 'L' ? '좌' : '우'} ${st === 'OPEN' ? '열림' : '활짝 잠금'} 속도`, ias, 'KIAS', ias > lim ? { z: 'red', allow: 0, lim: `${lim} KIAS`, id } : null]);
    });
    return out;
  });
  // AUX-P(EAFT 이송 실패) — 주탱크를 200 lb 태울 때마다 종 CG 약 4 mm 뒤로 · 지금 W/B 로 호이스트 횡 CG
  function kuhAuxPCg(burnLb) { return Math.max(0, +burnLb || 0) / 200 * kuhLimV('auxPCg'); }

  // ══════════ 한 걸음(0.2초) ══════════
  let _k7T = 0;
  function kuhSys4Tick(now) {
    const dt = _k7T ? Math.min(1, (now - _k7T) / 1000) : 0; _k7T = now;
    if (dt > 0) kuhSys4Step(dt);
  }
  function kuhSys4Step(dt) {
    if (!KUH_HUMS) return;
    try { _k7ProfStep(dt); } catch (e) { _swallow(e); }
    try { kuhApuState(); } catch (e) { _swallow(e); }
    try { [1, 2].forEach(n => { kuhHit.hold[n] = kuhHitWhy(n) ? 0 : kuhHit.hold[n] + dt; }); } catch (e) { _swallow(e); }
    try { _k7EpacStep(dt); } catch (e) { _swallow(e); }
    try { _k7GpStep(dt); } catch (e) { _swallow(e); }
    try { _k7MinsStep(); } catch (e) { _swallow(e); }
  }
  if (KUH_HUMS) frameOn('kuhSys4', kuhSys4Tick, 5);
  appHook('startStateApply', () => { if (KUH_HUMS) { kuhDoor.L = kuhDoor.R = 'CLOSED'; kuhProf.run = null; kuhEpac.max = null; kpEg.inh = false; } });
  function kuhSys4Clear() {
    Object.keys(kuhApu.flt).forEach(k => { kuhApu.flt[k] = false; }); kuhApu.fltT = {}; kuhApu.fail = ''; kuhApu.wait = false;
    [1, 2].forEach(n => { kuhHit.deg[n] = 0; kuhHit.bleedBad[n] = false; kuhHit.aiBad[n] = false; });
    kuhDoor.L = kuhDoor.R = 'CLOSED'; kuhEpac.max = null;
  }
  function kuhSys4Count() {
    return Object.values(kuhApu.flt).filter(Boolean).length + [1, 2].filter(n => kuhHit.deg[n] || kuhHit.bleedBad[n] || kuhHit.aiBad[n]).length +
      ['L', 'R'].filter(s => kuhDoor[s] !== 'CLOSED').length;
  }

  // ══════════ 🧭 흰수리 계통 4 창 ══════════
  let _k7Tab = 'prof';
  const _k7Win = appModal('kuhsys4-wrap', {
    cls: 'diag-like', attr: 'k7',
    onClick(v) {
      const [a, b, c] = v.split(':');
      if (a === 'tab') _k7Tab = b;
      else if (a === 'clear') kuhSys4Clear();
      else if (a === 'apu') kuhApuFault(b, !kuhApu.flt[b]);
      else if (a === 'nolight') { try { kuhEngFault(+b, 'NOLIGHT', !(fadec.e[+b].fault === 'NOLIGHT')); } catch (e) { _swallow(e); } }
      else if (a === 'deg') kuhHit.deg[+b] = +c;
      else if (a === 'bleed') kuhHit.bleedBad[+b] = !kuhHit.bleedBad[+b];
      else if (a === 'ai') kuhHit.aiBad[+b] = !kuhHit.aiBad[+b];
      else if (a === 'base') { kuhHit.base[+b] = null; kuhHit.log[+b] = []; kuhHit.tries[+b] = 0; }
      else if (a === 'epac') kuhEpacArm(+b);
      else if (a === 'sens') { kpEg.sens = b; try { _kpStbySave(); } catch (e) { _swallow(e); } }
      else if (a === 'co') kuhCoToggle(+b);
      else if (a === 'inh') { try { kpEgInhibit(!kpEg.inh); } catch (e) { _swallow(e); } }
      else if (a === 'mtype') { kpEg.minsType = b; try { _kpStbySave(); } catch (e) { _swallow(e); } }
      else if (a === 'tcomp') { kpEg.tcomp = !kpEg.tcomp; try { _kpStbySave(); } catch (e) { _swallow(e); } }
      else if (a === 'wics') kuhNvg.wics = b;
      else if (a === 'nvgoff') kuhNvg.nvgOff = !kuhNvg.nvgOff;
      else if (a === 'door') kuhDoorSet(b, c);
      else if (a === 'dflt') kuhDoorFault(b);
      _k7Render();
    },
    onOpen: () => { _k7Render(); frameOn('kuhSys4Win', _k7Render, 2); },
    onClose: () => frameOff('kuhSys4Win'),
  });
  function kuhSys4Open(tab) { if (tab) _k7Tab = tab; _k7Win.open(); }
  const _k7B = (act, txt, on, tip) => `<button class="sim-btn${on ? ' on' : ''}" data-k7="${escHtml(act)}"${tip ? ` title="${escHtml(tip)}"` : ''} style="font-size:11px;padding:4px 6px">${escHtml(txt)}</button>`;
  const _k7R = (k, v, c) => `<tr><td>${escHtml(k)}</td><td style="color:${c || 'inherit'}"><b>${v}</b></td></tr>`;
  const _k7Row = h => `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">${h}</div>`;
  function _k7Render() {
    const w = document.getElementById('kuhsys4-wrap'); if (!w || w.style.display !== 'flex') return;
    const tabs = [['prof', '📈 성능 · 프로파일'], ['start', '🔑 시동 · APU'], ['hit', '🧪 HIT · EPAC'], ['egpws', '⛰ EGPWS'], ['nvg', '🌙 야간 · NVG'], ['door', '🚪 도어 · 호이스트']]
      .map(([k, t]) => `<button class="sim-btn${_k7Tab === k ? ' on' : ''}" data-k7="tab:${k}">${t}</button>`).join(' ');
    const G = '#3ad13a', A = '#ffb000', R = '#ff5555', L = kuhLimV;
    let body = '';
    if (_k7Tab === 'prof') {
      let P = null; try { P = perfExt(); } catch (e) { _swallow(e); }
      const r = kuhProf.run, lt = kuhProf.last, res = x => x ? `${x.m} m(${x.tgt}±${K7.profTol} — ${x.good ? '맞음' : x.m > x.tgt ? '김' : '짧음'}) · H-V ${x.hv}초 · ${x.t}초` : '아직 없음';
      body = `<table class="kl-tbl">${P ? _k7R('ROC AEO / OEI(PERF)', `${P.roc} / ${P.rocOei} fpm`, P.rocOei < 0 ? A : '') : ''}` +
        _k7R('OEI 상승률 식', `한 엔진 가용 ΔTQ ${L('oeiRocTq')}% 당 +1,000 fpm(18,000 lb · 무게에 반비례 · 위 끝 ${L('oeiRocMax').toLocaleString()})`) +
        _k7R('지금', r ? `${r.k === 'to' ? '이륙' : '착륙'} 재는 중 — ${Math.round(_k7ProfDist(r))} m · ${Math.round(r.t)}초` : '—', r ? A : '') +
        _k7R('지난 이륙(10 ft 호버 → 50 KIAS · 50 ft)', res(lt.to), lt.to ? (lt.to.good && !lt.to.hv ? G : A) : '') +
        _k7R('지난 착륙(50 ft · 40 KIAS → 멈춤)', res(lt.ld), lt.ld ? (lt.ld.good && !lt.ld.hv ? G : A) : '') + `</table>` +
        `<div class="set-note">FLM 4.4.3 그림 1 · 4.4 그림 2 — OEI 상승률은 100% NR · 40 KIAS 위에서 한 엔진이 더 낼 수 있는 토크(Vy 수평에 한 엔진이 내야 할 토크를 뺀 것)로 셈한다.
      Category A TDP/LDP 도표는 교범에 없다 — H-V 도표(FLM 1.3 · OEI 2.5분)를 피하는 표준 프로파일(10 ft 호버 → 40 KIAS → 50 KIAS 로 50 ft)과 이륙 ${L('toDist')}±50 m · 착륙 ${L('ldgDist')}±50 m 를 잰다.
      시작 · 끝 판정(30 ft 안 5 kt · 50 ft 를 40 KIAS 로 지나 1 kt 아래)은 이 앱이 정한 값.</div>`;
    } else if (_k7Tab === 'start') {
      const s = kuhApu.st || kuhApuState(), oat = _k7Oat(), fe = n => fadec.e[n];
      const eRow = n => { const e = fe(n), lim = oat <= 15 ? L('stConsCold') : L('stConsHot');
        return _k7R(`ENG${n}`, `${escHtml(e.ph || '—')} · 연속 ${e.consec}/${lim} · 시동기 식힘 ${Math.ceil(e.stCool)}초 · 모터링 ${Math.round(e.motor)}초(${e.motorN}회 · 식힘 ${Math.ceil(e.motorCool)}초)${e.fault === 'NOLIGHT' ? ' · <span style="color:#ff5555">무점화</span>' : ''}`, e.fault ? R : ''); };
      body = `<table class="kl-tbl">${eRow(1)}${eRow(2)}` +
        _k7R('APU', `${s.st} · ${Math.round(s.pct)}% · EGT ${Math.round(s.egt)}°C · 오일 ${Math.round(s.oilP)} psi · ${Math.round(s.oilT)}°C`, s.st === 'RUN' ? G : s.st === 'FAIL' || s.st === 'WAIT' ? R : s.st === 'START' ? A : '') +
        _k7R('APU 단계', escHtml(s.phase || '—') + (s.slow ? ' · 전압 낮아 느림' : '')) +
        _k7R(`배터리(외기 ${oat.toFixed(0)}°C — ${s.need} V · 최소 ${L('apuBattMin')} V)`, `${s.v.toFixed(1)} V`, s.v < L('apuBattMin') ? R : s.v < s.need ? A : G) + `</table>` +
        `<div class="set-note" style="margin-top:6px"><b>APU 고장</b>(교관)</div>${_k7Row(_K7_APU_FLT.map(([k, t]) => _k7B(`apu:${k}`, t, kuhApu.flt[k])).join(''))}` +
        `<div class="set-note" style="margin-top:6px"><b>엔진 무점화(저온 시동)</b></div>${_k7Row([1, 2].map(n => _k7B(`nolight:${n}`, `ENG${n} 무점화`, fe(n).fault === 'NOLIGHT', 'IGN 에서 TGT 가 오르지 않는다 — PCD OFF → BP ON → VAPOR VENT ON 3초면 풀림')).join(''))}` +
        `<div class="set-note">FLM 1.5 · 2.7 · 2.11 · AMM 71-00-01-711 — 시동 TGT 0~${FADEC.tgtWarn}°C · 지상 ${FADEC.hsp}°C 넘으면 HSP 자동 중지(비행 중 없음) · 시동기 ${L('stMotor')}분 – 5분 정지 – ${L('stMotor')}분 – 30분 정지 ·
      1분 미만 모터링도 · 시동 실패 · 중지 뒤 ${L('stFailCool')}초 냉각 · 연속 시동 외기 15°C 이하 ${L('stConsCold')}회 · 16°C 이상 ${L('stConsHot')}회 → 이후 매번 30분 ·
      무점화(0°C 이하 — NG 증가 뒤 ${L('stNoLight')}초 안 TGT 안 오름) → PCD OFF → BP ON → VAPOR VENT ON → 재시동 · 정지 전 NG 90% 이하 2분(안 지키면 5분 안 재시동 또는 4시간) · 정지 뒤 TGT ${L('stPost540')}°C 이상이면 모터링으로 150°C 이하.
      APU — 배터리 외기 −18°C 미만 ${L('apuBattCold')} V · 이상 ${L('apuBattWarm')} V(최소 ${L('apuBattMin')}) · ESU 5%(연료 · 점화 ON) → 60%(시동모터 OFF) → 95%(점화 OFF) · EGT ${L('apuEgtLim')}°C(정상 ${L('apuEgtNorm')}) ·
      오일 ${L('apuOilP')} psi 이하 · ${L('apuOilT')}°C 초과 정지 · 5% 뒤 ${L('apuLight')}초 안 EGT +70°C 미달 / ${L('apuHung')}초 안 90% 미달 = 실패 · 재시동 전 ${L('apuWait')}분. 단계 시간 · EGT 오름은 이 앱이 정한 값.</div>`;
    } else if (_k7Tab === 'hit') {
      const H = kuhHit, last = n => H.last[n] ? `${H.last[n].m == null ? '—' : H.last[n].m + '°C'} · ${escHtml(H.last[n].verdict)}` : '아직 없음';
      const why = n => kuhHitWhy(n), ep = kuhEpacWhy(), M = kuhEpac.max;
      const avg = n => H.log[n].length ? Math.round(H.log[n].reduce((s, x) => s + x.m, 0) / H.log[n].length) : '—';
      body = `<table class="kl-tbl">${[1, 2].map(n => _k7R(`ENG${n} HIT 조건(${Math.min(Math.round(H.hold[n]), 99)}초)`, why(n) ? escHtml(why(n)) : `갖춤 — ${K7.hit.hold}초 뒤 System Tests → Engine ${n}`, why(n) ? A : G) +
        _k7R(`ENG${n} T45 Margin(지금 · 기준선 · 최근 평균)`, `${Math.round(kuhT45(n) ?? 0)} · ${H.base[n] ?? '—'} · ${avg(n)}°C`) +
        _k7R(`ENG${n} 지난 HIT`, last(n), H.last[n] ? (H.last[n].ok ? G : A) : '') +
        _k7R(`ENG${n} 밸브 점검(AIR SOUR ENG · ENG A/I ON)`, `+${kuhBleedDt(n)}°C ${kuhBleedDt(n) >= L('hitBleed') ? '<span style="color:#ff5555">정비</span>' : '정상'} · +${kuhAiDt(n)}°C ${kuhAiDt(n) >= L('hitAi') ? '정상' : '<span style="color:#ff5555">정비</span>'}`)).join('')}` +
        _k7R('공중 EPAC 조건', _k7Air() ? (ep ? escHtml(ep) : '갖춤') : '지상', !_k7Air() ? '' : ep ? A : G) +
        _k7R('최대 동력 점검', M ? `ENG${M.n} ${M.st}${M.st === 'RUN' ? ` · ${Math.round(M.t)}초 · NG 최고 ${M.ngMax.toFixed(1)}%` : M.st === 'DONE' ? ` · ${escHtml(M.res.why)} · ETF ${M.res.etf.toFixed(1)}` : M.why ? ' · ' + escHtml(M.why) : ''}` : '—', M ? (M.st === 'DONE' ? G : M.st === 'ABORT' ? R : A) : '') + `</table>` +
        `<div class="set-note" style="margin-top:6px"><b>엔진 열화 · 밸브 고장</b>(교관)</div>` +
        _k7Row([1, 2].map(n => [0, 15, 30].map(d => _k7B(`deg:${n}:${d}`, `ENG${n} 열화 ${d}°C`, H.deg[n] === d)).join('') + _k7B(`bleed:${n}`, `ENG${n} 블리드 새는 밸브`, H.bleedBad[n]) + _k7B(`ai:${n}`, `ENG${n} A/I 밸브 고착`, H.aiBad[n]) + _k7B(`base:${n}`, `ENG${n} 기준선 다시`, false)).join('')) +
        `<div class="set-note" style="margin-top:6px"><b>EPAC — 최대 동력 점검</b></div>${_k7Row([1, 2].map(n => _k7B(`epac:${n}`, `ENG${n} 시작(ENG${3 - n} TRNG)`, M && M.n === n && M.st !== 'DONE' && M.st !== 'ABORT')).join('') + _k7B('epac:0', '그만', false))}` +
        `<div class="set-note">FLM 2.3 HIT — 정풍 · ECS · ENG ANTI ICE · AIR SOUR OFF · NR 100 · 다른 엔진 PCD IDLE · TQ ${L('hitTq')}% ${K7.hit.hold}초 → CDU Home › Aircraft Systems › System Tests › Engine # → 약 20초 뒤 MFD T45 Margin ·
      기준선 ±${L('hitBase')}°C 또는 최근 10회 평균 ±${L('hitAvg')}°C 넘으면 재수행(3회까지 → 정비) · 밸브 점검: AIR SOUR ENG 로 TGT +${L('hitBleed')}°C 이상이면 정비 · ENG ANTI ICE ON 으로 +${L('hitAi')}°C 이상이어야 정상.
      FLM 2.8.3 · SB-KUH-63-0051 EPAC — 29.92 · AIR SOUR · ECS · ENG ANTI ICE OFF · ${L('epacIasLo')}~${L('epacIasHi')} KIAS(±${L('epacDIas')} kt · 고도 ${L('epacAlt')} ft 미만) · 상위모드 해제 →
      다른 엔진 TRAINING TRNG(NP ≈95%) → 컬렉티브 올리며 고도 유지 → NR −2% · TGT ${L('epacTgt')}±5 · NG 멈춤 → TGT · NG 기록 → ETF → PIP › STATUS › EPAC. 밸브 점검 상승 크기 · 열화 단계는 이 앱이 정한 값.</div>`;
    } else if (_k7Tab === 'egpws') {
      const G2 = kuhGpws, calls = kuhRaCalls(), sel = new Set(kuhCoSel()), M = _K7_M6[kpEg.sens] || _K7_M6.NORM;
      body = `<table class="kl-tbl">${_k7R('감도(SENS)', escHtml((KP_EG_SENS[kpEg.sens] || KP_EG_SENS.NORM).name))}` +
        _k7R('지금 경보', G2.alert || (kpEg.inh ? 'TAWS INHIBIT' : '—'), G2.alert === 'PULL UP' ? R : G2.alert ? A : kpEg.inh ? A : '') +
        _k7R('RALT', _k7RaOk() ? '정상' : '고장 — 모드 1 · 3 · 5 없음', _k7RaOk() ? G : R) +
        _k7R('모드 3', G2.m3Arm ? `걸림 — 최고 ${Math.round(G2.m3Max)} ft` : G2.m3Ready ? '이륙 대기' : '—') +
        _k7R('이번에 울린 경보', `모드 1 ${G2.n.m1} · 모드 3 ${G2.n.m3} · 모드 5 ${G2.n.m5}`) +
        _k7R('모드 6 고도 호창', calls.length ? calls.join(' · ') + ' ft' : '없음') +
        _k7R(`MINS(${kpEg.minsType}${kpEg.minsType === 'BARO' && kpEg.tcomp ? ' · TEMP COMP' : ''})`, `${kpEg.mins} → ${kuhMinsEff()} ft · ${kpEg.minsSt === 'hit' ? '도달' : kpEg.minsSt === 'near' ? '100 ft 안' : '—'}`, kpEg.minsSt === 'hit' ? A : kpEg.minsSt === 'near' ? '#fff' : '#38e0ff') + `</table>` +
        `<div class="set-note" style="margin-top:6px"><b>감도 · TAWS INHIBIT</b></div>${_k7Row(KP_EG_SENS_ORDER.map(k => _k7B(`sens:${k}`, KP_EG_SENS[k].tag || 'NORMAL', kpEg.sens === k)).join('') + _k7B('inh', 'TAWS INHIBIT(MUTE 2초)', kpEg.inh))}` +
        `<div class="set-note" style="margin-top:6px"><b>모드 6 고를 높이</b>(꼭 하는 높이 ${M.req.join(' · ') || '없음'} · 막는 높이 ${M.sup.join(' · ') || '없음'})</div>${_k7Row(KUH_CO_SEL.map(h => _k7B(`co:${h}`, `${h}`, sel.has(h), M.sup.includes(h) ? '이 감도에서는 막힌다' : '')).join(''))}` +
        `<div class="set-note" style="margin-top:6px"><b>MINS</b></div>${_k7Row(_k7B('mtype:RA', 'RA MIN', kpEg.minsType !== 'BARO') + _k7B('mtype:BARO', 'BARO MIN', kpEg.minsType === 'BARO') + _k7B('tcomp', 'TEMP COMP', kpEg.tcomp))}` +
        `<div class="set-note">FLM 5.15 ST3453H — 모드 2 · 4 는 없다 · 모드 1 · 3 · 5 는 RALT 정상일 때. 모드 1: ${L('gpM1Ra').toLocaleString()} ft AGL 아래 강하율 ${L('gpM1Vs').toLocaleString()} fpm 넘으면 SINK RATE · 계속되면 3초 안 PULL UP.
      모드 3: 작동 고도(NORM ${L('gpM3Arm')} · LOW-SENS ${L('gpM3ArmLo')}) 넘게 오른 뒤 높이의 ${L('gpM3Loss')}% 넘게 잃으면 DON'T SINK · 해제 고도(NORM ${L('gpM3Dis')} · LOW-SENS ${L('gpM3DisLo')}) 위 · TACTICAL · OBST-ONLY 없음.
      모드 5: GS 아래 · NORM ${L('gpM5Ra')} · LOW-SENS ${L('gpM5RaLo')} ft 아래 GLIDE SLOPE(1.3 dot 은 이 앱 값). 모드 6(표 6): NORM 300 필수 · LOW-SENS 100 필수(300/200 억제) · TACTICAL 20 필수(300/200/100 억제) · OBST-ONLY 300~100 억제.
      MUTE ${L('gpMute')}초 이상 → TAWS INHIBIT(EGPWS/FLTA 경보 중지 · 고도 호창 · 지형 시현 유지). MINS(FLM 7.15-5): 'Minimums, minimums' · +${L('minsRearm')} ft 위로 오르면 다시 · 지상이면 해제 · 청록 → 100 ft 안 흰색 → 도달 황색 · TEMP COMP 비율은 이 앱 값.</div>`;
    } else if (_k7Tab === 'nvg') {
      let o = null; try { o = litOut(); } catch (e) { _swallow(e); }
      let h = null; try { h = hsl; } catch (e) { _swallow(e); }
      const nvg = (() => { try { return !!env.nvg; } catch (e) { return false; } })(), ww = kuhWicsWhy();
      body = `<table class="kl-tbl">${o ? _k7R('DISPLAY 스위치', `${escHtml(o.sw)} → CDU ${o.cduMode} · MFD ${o.mfdMode}`) + _k7R('CONS LT UP · LO', `${o.consV.toFixed(1)} V(NVIS ${L('consLt')} V)`) : ''}` +
        _k7R('INST LTS', `PLT ${escHtml(String(_k7Ov('instPlt', '—')))} · CPLT ${escHtml(String(_k7Ov('instLtsCplt', '—')))} · STBY ${escHtml(String(_k7Ov('instStby', '—')))}`) +
        _k7R('WICS LED', escHtml(kuhNvg.wics) + (ww ? ` — ${escHtml(ww)}` : ''), ww ? A : '') +
        _k7R('NVG(ENV)', nvg ? '착용' : '안 씀', nvg ? A : '') +
        _k7R('탐조등', h ? `${h.lamp ? 'ON' : 'OFF'} · ${h.ir ? 'IR(≤ ' + L('srchIr') + ' W)' : 'VIS'} · 펼침 ${L('vSrch')} KIAS 이내` : '—') +
        _k7R('NVG 벗음 확인', kuhNvg.nvgOff ? '확인함 — VIS ON 가능' : '아직', kuhNvg.nvgOff ? G : nvg ? A : '') +
        _k7R('VIS ON 기록', `확인 뒤 ${kuhNvg.visOn} · 확인 없이 ${kuhNvg.visBad}`, kuhNvg.visBad ? A : '') + `</table>` +
        `<div class="set-note" style="margin-top:6px"><b>WICS LED</b></div>${_k7Row(KUH_WICS.map(k => _k7B(`wics:${k}`, k, kuhNvg.wics === k)).join(''))}` +
        `<div style="margin-top:6px">${_k7B('nvgoff', 'NVG 벗음 확인(조종사 인가)', kuhNvg.nvgOff)}</div>` +
        `<div class="set-note">DISPLAY 스위치 DAY · NIGHT · NVG → CDU 1/2 · MFD 1~4 밝기 일괄 · INST LTS PLT · CPLT · STBY · CONS LT UP · LO(${L('consLt')} V NVIS) · WICS LED HIGH · NORMAL · NVG · TIME · OFF.
      탐조등: 조종사 NVG 착용 중에는 조종사 인가 · NVG 벗은 것 확인 뒤 ON · 착륙 단계 · OFF 요청 시 즉시 OFF · IR ${L('srchIr')} W 이하 · 펼침 전진 ${L('vSrch')} KIAS 이내. 해상 야간 저고도 호버 세부 절차는 교범에 없다(교범 외 훈련 시나리오).</div>`;
    } else {
      let W = null; try { W = kuhWbCalc(); } catch (e) { _swallow(e); }
      const auxP = (() => { try { return kuhCasFltOn('AUX-P'); } catch (e) { return false; } })();
      const dr = s => _k7Row(KUH_DOOR.map(st => _k7B(`door:${s}:${st}`, st, kuhDoor[s] === st)).join('') + _k7B(`dflt:${s}`, '비행 중 열림(교관)', false));
      body = `<table class="kl-tbl">${['L', 'R'].map(s => _k7R(`객실 문 ${s === 'L' ? 'LH' : 'RH'}`, kuhDoor[s], kuhDoor[s] === 'CLOSED' ? G : kuhDoor[s] === 'OPEN' ? R : A)).join('')}` +
        _k7R('속도 한계', `열고 닫기 ${L('vDoorOp')} KIAS 이하 · 활짝 열어 잠금(창문 개방도) ${L('vDoorLock')} KIAS`) +
        (W ? _k7R('횡 CG(호이스트 BL +' + L('hoistBl') + ' in)', `${W.lat >= 0 ? '+' : ''}${W.lat.toFixed(2)} in · ${W.latSt}`, W.latSt === 'EXCEED' ? R : W.latSt === 'CAUTION' ? A : G) +
          _k7R('호이스트 하중 · 승무원', `${kuhWb.hoist} lb · ${kuhWb.crewHoist} lb`) : '') +
        _k7R('AUX-P(EAFT 이송 실패)', auxP ? `켜짐 — 주탱크 200 lb 마다 종 CG 약 ${L('auxPCg')} mm 뒤로(400 lb 면 ${kuhAuxPCg(400)} mm) → 호이스트 제한` : '없음', auxP ? A : '') +
        _k7R('버스', 'HOIST — AC-ESS BUS 2 · HST CBL SHEAR — DC-DIRECT BATTERY BUS 2') + `</table>` +
        `<div class="set-note" style="margin-top:6px"><b>객실 문 LH</b></div>${dr('L')}<div class="set-note" style="margin-top:6px"><b>객실 문 RH</b></div>${dr('R')}` +
        `<div class="set-note">FLM 1.2 · 1.4 · 5.23 · 5.24 — 조종실 문 떼고 비행 금지 · 조종실 미닫이 창 비행 중 여닫기 금지(제자리비행 제외) · 승객실 문 활짝 열어 고정 ${L('vDoorLock')} KIAS · ${L('vDoorOp')} KIAS 이하에서 여닫음 · 열기 전 안전벨트 · 고정.
      CABIN DOOR OPEN LH/RH: 즉시 ${L('vDoorOp')} KIAS 이하 → 닫거나 완전 개방 고정(객실 승무원 없으면 착륙 뒤). 미끄럼 각 수치는 교범에 없다.
      호이스트 우측 BL +${L('hoistBl')} in · 횡 CG −3.15 ~ +3.54 in(1.4 p3 그림 2) · 환자 좌측 좌석 · 화물 좌측 · 표 4 600 lb 사례 · 천정 레펠/핸드홀드 ${L('ropeHold')} kg / 2인.</div>`;
    }
    const html = `<div class="set-box diag-box"><div class="set-bar"><b>🧭 흰수리 계통 4 — 성능 · 시동/APU · HIT·EPAC · EGPWS · 야간·NVG · 도어·호이스트</b><button class="sim-btn" data-k7="x">✕</button></div>` +
      (KUH_HUMS ? '' : '<div class="set-note">흰수리(KUH-1CG)에서 씁니다.</div>') + `<div style="margin:6px 0;display:flex;flex-wrap:wrap;gap:4px">${tabs}</div>${body}` +
      `<div class="set-row" style="margin-top:8px"><span>넣은 고장 ${kuhSys4Count()}</span><div>${_k7B('clear', '모두 풀기', false)}</div></div></div>`;
    if (w._h !== html) { w._h = html; w.innerHTML = html; }
  }
  appRegister({ kuhSys4Open });
  SCN_EMG.push(['🧭 흰수리 시동 · APU · HIT/EPAC · EGPWS · 도어', 'kuhSys4Open', () => { const n = kuhSys4Count(); return n ? `${n}건 ON` : ''; }]);
  Object.assign(self, { kuhOeiRoc, kuhProf, kuhApu, kuhApuFault, kuhApuState, kuhHit, kuhT45, kuhHitWhy, kuhEpacWhy, kuhEpac, kuhEpacArm, kuhGpws, kuhRaCalls, kuhCoToggle, kuhMinsEff, kuhNvg, kuhWicsWhy, kuhDoor, kuhDoorSet, kuhDoorFault, kuhAuxPCg, kuhSys4Step, kuhSys4Clear, kuhSys4Count, kuhSys4Open });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
