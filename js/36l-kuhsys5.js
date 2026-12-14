'use strict';
// ══════════════════════════════════════════════════════
// 36l-kuhsys5.js — 흰수리(KUH-1CG) 계통 5 — 교범 보완 Part A(FLM 3장 · CAS · 1~8)
//   ① ADC · AHRS(FLM 3.8.1 · 7.5) — 센서 1 · 2 마다 고장(FAIL — 신호 없음) · 어긋남(DEV) · 노브(19-lower.js adcSel · ahrsSel: 1 · N · 2 · BACKUP)
//      NORM: 부조종사석 PFD(L · MFD1)는 1번 · 기장석 PFD(R · MFD2)는 2번 센서 — 노브 1 · 2 면 두 PFD 가 그 센서('BOTH ON ADC#' · 23-afcs.js CAS) ·
//      BACKUP 이면 ISI 자료('ADC on BU' — PFD 왼쪽 위) · 쓰는 센서가 고장이면 그 PFD 의 IAS · ALT(ADC) · 자세 · HSI 기수(AHRS)에 적색 X ·
//      ADC 둘 다 고장(BACKUP 아님)이면 IAS 주의 · AFCS ALT · IAS 풀림(23-afcs.js 걸이 'afcsAxes' adLost) · BACKUP 은 130 KIAS · 경사 30°(7.5)
//   ② 비교 경고(FLM 7.15 표 11) — 두 센서가 어긋나면 황색 상자(ALT 60 ft · 8,000 ft 위로 100 ft 까지 · IAS 둘 다 40 kt 이상에서 6 kt 넘게 ·
//      HDG 5° · PIT 5° · ROL 6°) · 한쪽이 없어 견줄 수 없으면 흰색 상자 · 두 PFD 가 같은 센서를 쓰면(노브 1 · 2 · BACKUP) 상자 대신 그 이름
//      상자 자리: ROL · PIT 자세계 오른쪽 위 · HDG HSI · IAS 속도계 · ALT 고도계 — 기준 계기는 ISI(자세 · 속도 · 고도) · 대기 나침반(기수)
//   ③ MFD · CDU · MC(FLM 3.8.2 · 3.8.3 · 3.12.10) — 한 MFD 는 36-kuhsys.js(REV 2초 · 8초) · 여기서는 3개 이상 MFD · 2 CDU(36-kuhsys.js 걸이 'mfdFail') ·
//      MFD/CDU 회로차단기 Out → In(교관이 '살아남'을 고른다) · 2 CDU 고장 — FMS 비행계획 · 수동 무선 조정 · PERF 없음 ·
//      MC 1 · 2 고장 — PFD AFCS 상태 · 자세계 · HSI 기수 창 · EIS TQ(대체 모드 EIS 칸) 적색 X · MWP · CAS 대부분 안 보임(03-pfd.js 걸이 'casRaw') ·
//      AFCS 상위모드 없음(걸이 'afcsAxes' upLost · 'afcsEngageWhy') · 130 KIAS · 경사 30°
//   ④ 엔진(FLM 3.2.13 · 3.2.14) — 비행 중 압축기 실속(쾅 · 요 · TGT 오름 · NG/TQ/NP 출렁 — 컬렉티브 감소 · 지속이면 PCD IDLE → 사라지면 FLY ·
//      재발이면 EMER ENG SHUTDOWN · 한 엔진 절차) · 비정상 엔진 소음(FOD — NG 따라 높낮이가 바뀌는 고주파 — 컬렉티브 감소 · LAND AS SOON AS PRACTICABLE)
//   ⑤ 진동(FLM 1.3.2.1 · 3.3.4 · 3.3.5 · AMM 18-10-04) — 메인로터 손상 RTB 수준 1 · 2 · 3(1/R ips — PIP MAN VIB RTB 값 · 수준 3 은 PIP ALERTS) ·
//      조종계통 고장(되먹임 · 걸림 · 뻑뻑 · 헐거움 — AFCS 고장과 헷갈리지 않기 · 조작 최소) · 블레이드 실속(STALL 주의 · 4/rev 떨림 — 36h)
//   ⑥ 윈드실드 파손(FLM 3.12.8 — 75 KIAS · 피치 −5° 위) · 낙뢰(교범 점검표 없음 — 계통마다 EP · 착륙 뒤 AWL 05-20-01 · 05-50-00 점검 19곳)
//   ⑦ 냉방(FLM 5.27 · 3.12.11) — 증기 압축(앞 응축기 · 조종실 뒤 증발기) · 증발기 출구 4°C 아래 정지 · 8°C 에서 다시 · 냉매 2.0 bar 이하 정지 · 2.5 bar 에서 다시 ·
//      냉매 부족 · 압력 이상 → 증발기 앞 주의등 · 압축기 멈춤 → ECS VENT · OFF · 1 · 2 GEN 주의면 ECS OFF · 돌면 TQ +0.5% · 연료 +5 lb/hr
//      (+0.5% 는 표시 토크 걸이 'tqShown' — 흰수리 연료 흐름이 토크 % 당 4.76 pph(두 엔진)라 약 +4.8 lb/hr 가 저절로 따라온다)
//   ⑧ CAS — SDS 31-50-04 경고 10 · 주의 68 · 조언 16 = 94(36b-kuhcas.js) · 음성 · 되풀이 · 교범(FLM)과 SDS 의 다른 점 대조표
//   🛠 흰수리 계통 5 창(🎬 시나리오 → 🚨 비상절차 · 🔍 찾기) — 고장 넣기 · 조치 확인(첫 조치까지 걸린 초)
//   교범에 수치가 없는 것(DEV 크기 · 실속 쾅 간격 · 출렁임 · 소음 높낮이 · 진동 세기 · 냉매 정상 압력 · 냉각 빠르기 · 낙뢰 뒤 일시 고장 시간)은 K8
// ══════════════════════════════════════════════════════

(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  kuhLimAdd([
    ['misAlt', 'AHRS·ADC', '비교 경고 — 고도 차(8,000 ft 이하)', 60, 'ft', 'FLM 7.15 표 11', '이상이면 황색 ALT 상자 · 고도에 따라 100 ft 까지'],
    ['misAltHi', 'AHRS·ADC', '비교 경고 — 고도 차(높은 고도)', 100, 'ft', 'FLM 7.15 표 11', ''],
    ['misIasMin', 'AHRS·ADC', '비교 경고 — IAS 를 견주는 속도', 40, 'kt', 'FLM 7.15 표 11', '두 값 모두 이상일 때'],
    ['misIas', 'AHRS·ADC', '비교 경고 — IAS 차', 6, 'kt', 'FLM 7.15 표 11', '넘으면 황색 IAS 상자'],
    ['misHdg', 'AHRS·ADC', '비교 경고 — 기수 차', 5, '°', 'FLM 7.15 표 11', '넘으면 HSI 황색 HDG 상자 · 기준 대기 나침반'],
    ['misPit', 'AHRS·ADC', '비교 경고 — 피치 차', 5, '°', 'FLM 7.15 표 11', '넘으면 자세계 황색 PIT 상자 · 기준 ISI'],
    ['misRol', 'AHRS·ADC', '비교 경고 — 롤 차', 6, '°', 'FLM 7.15 표 11', '넘으면 자세계 황색 ROL 상자'],
    ['vBackup', '속도', 'AHRS · ADC BACKUP · MC 1·2 고장 속도', 130, 'KIAS', 'FLM 7.5 · 3.12.10', 'ISI · 대기 나침반으로 비행'],
    ['bankBackup', '운용', 'AHRS · ADC BACKUP · MC 1·2 고장 경사', 30, '°', 'FLM 7.5 · 3.12.10', ''],
    ['mfdRevPress', 'MFD', 'REV 누름 → 전환', 2, '초', 'FLM 3.8.2', 'REV 는 고장 MFD 가 살아날 때까지 켜짐'],
    ['mfdRevAuto', 'MFD', 'REV 안 누르면 자동 전환', 8, '초', 'FLM 3.8.2', '약'],
    ['vWshield', '속도', '윈드실드 파손 속도', 75, 'KIAS', 'FLM 3.12.8', '이하 · LAND AS SOON AS PRACTICABLE'],
    ['wsPitch', '운용', '윈드실드 파손 — 피치 아래 끝', -5, '°', 'FLM 3.12.8', '이보다 기수를 숙이지 않는다'],
    ['acEvapOff', 'ECS', '냉방 — 증발기 출구 압축기 정지', 4, '°C', 'FLM 5.27', '미만'],
    ['acEvapOn', 'ECS', '냉방 — 증발기 출구 압축기 다시', 8, '°C', 'FLM 5.27', '이상'],
    ['acRefOff', 'ECS', '냉방 — 냉매 압력 압축기 정지', 2.0, 'bar', 'FLM 5.27', '이하'],
    ['acRefOn', 'ECS', '냉방 — 냉매 압력 압축기 다시', 2.5, 'bar', 'FLM 5.27', '이상'],
    ['acTq', 'ECS', '냉방 작동 — 토크 증가', 0.5, '%', 'FLM 5.27', ''],
    ['acFf', 'ECS', '냉방 작동 — 연료 흐름 증가', 5, 'lb/hr', 'FLM 5.27', ''],
    ['rtbL1', '진동', 'RTB 1/R 수준 1(황)', 0.2, 'ips', 'AMM 18-10-04', '0.2~0.3 · 지상 0.2~0.5 · 트랙 32 mm · T/R 0.2~0.3 — 허용 · 비행 계속'],
    ['rtbL2', '진동', 'RTB 1/R 수준 2(주황)', 0.3, 'ips', 'AMM 18-10-04', '0.3~0.4 · 지상 0.5~0.7 · 트랙 32~48 mm · T/R 반경 0.3~0.5 · 축 1.0 — LAND AS SOON AS PRACTICABLE · 정비'],
    ['rtbL3', '진동', 'RTB 1/R 수준 3(적)', 0.4, 'ips', 'AMM 18-10-04', '이상 · 지상 0.7 · 트랙 48 mm · T/R 0.5 — LAND AS SOON AS POSSIBLE · PIP L3'],
  ]);

  // ── 교범에 수치가 없어 바꾸기 쉬운 값 ──
  const K8 = {
    dev: { ias: 12, alt: 160, pit: 7, rol: 8, hdg: 8 },        // 어긋남(DEV) 크기 — 교범 문턱보다 크게(시뮬레이터 값)
    misAltTop: 16000,                                          // 비교 고도 문턱이 100 ft 가 되는 고도(교범 '고도에 따라' — 사이 직선은 시뮬레이터 가정)
    mcKeep: ['1 ENGINE FIRE', '2 ENGINE FIRE', 'APU FIRE', 'MGB FIRE'],   // MC 1·2 고장에도 남기는 CAS(교범 '대부분' — 화재는 T 핸들 등이 따로 · 시뮬레이터 가정)
    stall: { gap: [0.35, 1.3], kick: 1.6, tgt: [60, 140], tq: 14, ng: 3, np: 2.5, drop: 8, recurS: 3 },   // 쾅 간격(초) · 요 차기(°) · TGT 더함 · 출렁 · 컬렉티브 감소로 볼 토크 낙차(%)
    whine: { f0: 1400, fNg: 22, gain: 0.03 },                  // FOD 소음 — 높이(Hz) = f0 + fNg × NG
    vib: { amp: [0, 0.04, 0.1, 0.22], ips: [0, 0.25, 0.35, 0.45], ctl: 0.06, stall: 0.08 },   // 1인칭 흔들림(29-env.js iceVibAmp 와 같은 눈금) · RTB 1/R 값
    ac: { ref: 3.5, leak: 0.05, refMin: 1.0, cool: 0.25, warm: 0.05, tgt: { 'A/C HI': 2, 'A/C LOW': 6 } },   // 냉매 정상 압력(bar) · 새는 빠르기 · 냉각/데움(°C/s) · 목표
    ltgS: 25,                                                  // 낙뢰 뒤 일시 고장 시간(초)
  };
  const AWL_LTG = ['레이돔', '위 와이어 커터', '아래 와이어 커터', '마커 비컨 안테나', 'SAR-DF 안테나', 'AIS VHF 안테나', 'AD-ELT 안테나', '충돌 방지등',
    'M/R 블레이드 끝', 'M/R 블레이드 핀', 'M/R 슬리브', 'M/R 허브', '마스트', '댐퍼 볼트 · 베어링', '피치 로드', '회전 시저', '스와시플레이트', 'MRA', '조종 벨크랭크 · 스웨이지 로드'];
  const _k8Ov = (id, d) => { try { const v = ovhdGet(id); return v === undefined ? d : v; } catch (e) { return d; } };
  function _k8Air() {
    try { if (simModeOn && typeof _simOnGnd !== 'undefined') return !_simOnGnd; } catch (e) { _swallow(e); }
    try { return radarAltFt() >= 5; } catch (e) { return false; }
  }
  function _k8Say(msg, kind) { try { uiToast(msg, kind === undefined ? 'warn' : kind, 5000); } catch (e) { _swallow(e); } try { fdrNote(msg, kind === 'err' ? 'err' : kind === '' ? '' : 'warn'); } catch (e) { _swallow(e); } }
  const _k8Ias = () => { try { return Math.max(0, afcsIasNow()); } catch (e) { return 0; } };
  const _k8Side = () => _pfdRevSide || mfdSeatSide();
  const _k8Rnd = (a, b) => a + Math.random() * (b - a);

  // ══════════ 조치 확인 — 고장을 넣은 때부터 맞는 조치까지 ══════════
  const kuhFix = { log: [] };
  function _k8Watch(key, name, ok) {
    kuhFix.log = kuhFix.log.filter(w => w.key !== key);
    kuhFix.log.unshift({ key, name, ok, t: 0, done: null }); if (kuhFix.log.length > 12) kuhFix.log.pop();
  }
  function _k8WatchStep(dt) {
    kuhFix.log.forEach(w => {
      if (w.done !== null) return;
      w.t += dt;
      let ok = false; try { ok = !!w.ok(); } catch (e) { _swallow(e); }
      if (ok) { w.done = Math.round(w.t); _k8Say(`조치 확인 — ${w.name} (${w.done}초)`, ''); }
    });
  }

  // ══════════ ① ② ADC · AHRS — 센서 · 노브 · 쪽마다 값 · 비교 ══════════
  const kuhAd = { adc: { 1: '', 2: '' }, ahrs: { 1: '', 2: '' } };   // '' · 'FAIL' · 'DEV'
  function _k8Sel(kind) { const v = _k8Ov(kind === 'adc' ? 'adcSel' : 'ahrsSel', 'N'); return v === 'BACKUP' ? 'BU' : v === '1' || v === '2' ? v : 'N'; }
  function kuhAdSrc(kind, side) { const s = _k8Sel(kind); return s === 'N' ? (side === 'L' ? '1' : '2') : s; }
  const _k8Dead = (kind, src) => src !== 'BU' && (kuhAd[kind][src] === 'FAIL' || (kind === 'ahrs' && kuhDu.mc));
  const _k8Dev = (kind, src) => src !== 'BU' && kuhAd[kind][src] === 'DEV';
  function kuhAdcLost() { return KUH_HUMS && kuhAd.adc[1] === 'FAIL' && kuhAd.adc[2] === 'FAIL' && _k8Sel('adc') !== 'BU'; }
  function kuhAdSet(kind, n, f) {
    if (!kuhAd[kind] || !(n in kuhAd[kind])) return;
    kuhAd[kind][n] = f || '';
    const nm = `${kind.toUpperCase()}${n}`;
    _k8Say(f ? `${nm} ${f === 'FAIL' ? '고장(신호 없음)' : '어긋남'} — ${f === 'FAIL' ? '흰색 상자 · 쓰는 PFD 적색 X' : '황색 비교 상자'}` : `${nm} 정상`, f ? 'err' : '');
    if (!f) return;
    const sel = kind === 'adc' ? 'adcSel' : 'ahrsSel', other = n === 1 ? '2' : '1';
    const both = kuhAd[kind][1] === 'FAIL' && kuhAd[kind][2] === 'FAIL';
    _k8Watch(kind + n, `${kind.toUpperCase()} 노브 — ${both ? 'BACKUP' : other + '(정상 센서)'}`, () => { const v = _k8Ov(sel, 'N'); return both ? v === 'BACKUP' : v === other || v === 'BACKUP'; });
  }
  // 비교 경고 — '' · 'Y'(어긋남) · 'W'(견줄 수 없음) · 두 PFD 가 같은 센서면 ''
  function kuhAdMisAlt(alt) { const lo = kuhLimV('misAlt'), hi = kuhLimV('misAltHi'); return alt <= 8000 ? lo : lo + (hi - lo) * clamp((alt - 8000) / (K8.misAltTop - 8000), 0, 1); }
  function kuhAdCmp() {
    const o = { ias: '', alt: '', hdg: '', pit: '', rol: '' };
    if (!KUH_HUMS) return o;
    if (_k8Sel('adc') === 'N') {
      const a = kuhAd.adc;
      if (a[1] === 'FAIL' || a[2] === 'FAIL') o.ias = o.alt = 'W';
      else if ((a[1] === 'DEV') !== (a[2] === 'DEV')) {
        const v = S.spd || 0;
        if (v >= kuhLimV('misIasMin') && v + K8.dev.ias >= kuhLimV('misIasMin') && K8.dev.ias > kuhLimV('misIas')) o.ias = 'Y';
        if (K8.dev.alt >= kuhAdMisAlt(S.alt || 0)) o.alt = 'Y';
      }
    }
    if (_k8Sel('ahrs') === 'N') {
      const h = kuhAd.ahrs;
      if (h[1] === 'FAIL' || h[2] === 'FAIL' || kuhDu.mc) o.hdg = o.pit = o.rol = 'W';
      else if ((h[1] === 'DEV') !== (h[2] === 'DEV')) {
        if (K8.dev.hdg > kuhLimV('misHdg')) o.hdg = 'Y';
        if (K8.dev.pit > kuhLimV('misPit')) o.pit = 'Y';
        if (K8.dev.rol > kuhLimV('misRol')) o.rol = 'Y';
      }
    }
    return o;
  }
  // 그 쪽 PFD 가 보일 것 — 적색 X · 같은 센서 이름
  function kuhAdSide(side) {
    const sa = kuhAdSrc('adc', side), sh = kuhAdSrc('ahrs', side);
    return { adc: sa, ahrs: sh, adcX: KUH_HUMS && _k8Dead('adc', sa), ahrsX: KUH_HUMS && _k8Dead('ahrs', sh) };
  }
  appHook('instFailAny', v => v || (KUH_HUMS && (Object.values(kuhAd.adc).includes('DEV') || Object.values(kuhAd.ahrs).includes('DEV'))));
  appHook('instView', v => {
    if (!KUH_HUMS) return v;
    const side = _k8Side(), sa = kuhAdSrc('adc', side), sh = kuhAdSrc('ahrs', side);
    if (_k8Dev('adc', sa)) { v.spd += K8.dev.ias; v.alt += K8.dev.alt; }
    if (_k8Dev('ahrs', sh)) { v.pit += K8.dev.pit; v.bnk += K8.dev.rol; v.hdg = normA(v.hdg + K8.dev.hdg); }
    return v;
  });
  appHook('afcsAxes', A => {
    if (!KUH_HUMS || !A) return A;
    if (kuhAdcLost()) A.adLost = true;
    if (kuhDu.mc) A.upLost = true;
    return A;
  });
  appHook('afcsEngageWhy', (why, k) => {
    if (why || !KUH_HUMS) return why;
    if (kuhDu.mc) return 'MC 1 · 2 고장 — AFCS 상위모드를 쓸 수 없습니다(교범 3.12.10)';
    if (kuhAdcLost() && (k === 'alt' || k === 'ias')) return 'ADC 1 · 2 고장 — 대기 자료 없음 · ADC 노브 BACKUP(교범 3.8.1)';
    return '';
  });

  // ══════════ ③ MFD · CDU · MC ══════════
  const kuhDu = { mfd: { 1: false, 2: false, 3: false, 4: false }, cdu: { 1: false, 2: false }, mc: false, cbOk: true, cbOut: false };
  const _k8DuOn = () => Object.values(kuhDu.mfd).some(Boolean) || Object.values(kuhDu.cdu).some(Boolean);
  appHook('mfdFail', (v, id) => {
    if (v || !KUH_HUMS) return v;
    const m = /^(MFD|CDU)(\d)$/.exec(id || ''); if (!m) return false;
    if (kuhDu.cbOut) return true;   // 회로차단기를 뺀 동안은 모두 꺼진다
    return m[1] === 'MFD' ? !!kuhDu.mfd[+m[2]] : !!kuhDu.cdu[+m[2]];
  });
  // 조종석 화면 — PFD L = MFD1 · PFD R = MFD2 · MFD 왼쪽(sysL) = MFD3 · 오른쪽(sys) = MFD4
  function _k8ScrId(s) { return s.k === 'pfd' ? (s.side === 'L' ? 1 : 2) : s.k === 'sysL' ? 3 : s.k === 'sys' ? 4 : 0; }
  appHook('ckScrDead', (v, s) => {
    if (v || !KUH_HUMS || !s) return v;
    const n = _k8ScrId(s); if (!n) return v;
    const id = 'MFD' + n, I = mfdIds();
    const dead = kuhDu.cbOut || kuhDu.mfd[n] || (mfdSys.fail.pfd && I.pfd === id) || (mfdSys.fail.sys && I.sys === id);
    return dead ? `${id} FAIL` : v;
  });
  function kuhDuFault(kind, arg) {
    if (kind === 'mfd') { kuhDu.mfd[arg] = !kuhDu.mfd[arg]; _k8Say(`MFD${arg} ${kuhDu.mfd[arg] ? '고장' : '정상'}`, kuhDu.mfd[arg] ? 'err' : ''); }
    else if (kind === 'cdu') { kuhDu.cdu[arg] = !kuhDu.cdu[arg]; _k8Say(`CDU${arg} ${kuhDu.cdu[arg] ? '고장' : '정상'}`, kuhDu.cdu[arg] ? 'err' : ''); }
    else if (kind === 'mfd3') {   // 내 PFD 하나만 남긴다
      const keep = mfdIds().pfd === 'MFD2' ? 2 : 1;
      [1, 2, 3, 4].forEach(n => { kuhDu.mfd[n] = n !== keep; });
      _k8Say(`MFD 3개 고장 — MFD${keep}(내 PFD)만 남음 · MFD/CDU 회로차단기 Out → In · 안 되면 LAND AS SOON AS PRACTICABLE`, 'err');
    } else if (kind === 'mfd4') { [1, 2, 3, 4].forEach(n => { kuhDu.mfd[n] = true; }); _k8Say('MFD 4개 고장 — ISI · 대기 나침반 · MFD/CDU 회로차단기 Out → In', 'err'); }
    else if (kind === 'cdu2') { kuhDu.cdu[1] = kuhDu.cdu[2] = true; _k8Say('CDU 2개 고장 — FMS 비행계획 입력 · 수동 무선 조정 · PERF 없음 · 회로차단기 Out → In', 'err'); }
    else if (kind === 'mc') {
      kuhDu.mc = !kuhDu.mc;
      if (kuhDu.mc) { try { afcsReleaseAll(); } catch (e) { _swallow(e); } }
      _k8Say(kuhDu.mc ? 'MC 1 · 2 고장 — AFCS 상위모드 없음 · 자세 · HSI 기수 · EIS 적색 X · CAS 대부분 안 보임 · ISI · 대기 나침반 · 130 KIAS · 경사 30° · LAND AS SOON AS PRACTICABLE' : 'MC 정상', kuhDu.mc ? 'err' : '');
      if (kuhDu.mc) _k8Watch('mc', `MC 고장 — 속도 ${kuhLimV('vBackup')} KIAS 이하`, () => _k8Ias() <= kuhLimV('vBackup'));
      return;
    }
    if (_k8DuOn()) _k8Watch('du', 'MFD/CDU 회로차단기 Out → In', () => kuhDu.cbCycled);
  }
  function kuhDuCb(out) {
    if (out) { kuhDu.cbOut = true; _k8Say('MFD/CDU 회로차단기 Out — 모두 꺼짐', ''); return; }
    if (!kuhDu.cbOut) return;
    kuhDu.cbOut = false; kuhDu.cbCycled = true;
    if (kuhDu.cbOk) { Object.keys(kuhDu.mfd).forEach(n => { kuhDu.mfd[n] = false; }); kuhDu.cdu[1] = kuhDu.cdu[2] = false; _k8Say('회로차단기 In — MFD · CDU 살아남', ''); }
    else _k8Say('회로차단기 In — 회복 안 됨 · LAND AS SOON AS PRACTICABLE', 'err');
  }
  // CAS — MC 1·2 고장이면 대부분 안 보인다 · ADC 1·2 고장이면 IAS 주의
  appHook('casRaw', raw => KUH_HUMS && kuhDu.mc ? (raw || []).filter(m => m && K8.mcKeep.includes(m.t)) : raw);
  appHook('kuhCasMsgs', out => {
    if (!KUH_HUMS) return out;
    const have = new Set(out.map(m => m.t)), add = (t, c) => { if (!have.has(t)) { out.push({ t, c }); have.add(t); } };
    if (kuhAdcLost()) add('IAS', KUH_CAS_COL.C);
    return out;
  });

  // ══════════ PFD 덧그림 — 적색 X · 비교 상자 · 같은 센서 이름 ══════════
  function _k8X(g, x, y, w, h, lbl) {
    g.save(); g.fillStyle = 'rgba(0,0,0,0.88)'; g.fillRect(x, y, w, h);
    g.strokeStyle = '#ff2020'; g.lineWidth = Math.max(2, Math.min(w, h) * 0.04);
    g.beginPath(); g.moveTo(x + 3, y + 3); g.lineTo(x + w - 3, y + h - 3); g.moveTo(x + w - 3, y + 3); g.lineTo(x + 3, y + h - 3); g.stroke();
    if (lbl) { g.fillStyle = '#ff2020'; g.font = `bold ${Math.max(9, Math.min(14, w * 0.18))}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lbl, x + w / 2, y + h / 2); }
    g.restore();
  }
  function _k8Box(g, x, y, w, h, kind, lbl) {
    g.save(); g.strokeStyle = kind === 'Y' ? '#ffcc00' : '#f0f0f0'; g.lineWidth = 2; g.strokeRect(x, y, w, h);
    g.fillStyle = kind === 'Y' ? '#ffcc00' : '#f0f0f0'; g.font = `bold ${Math.max(9, h * 0.62)}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(lbl, x + w / 2, y + h / 2 + 1); g.restore();
  }
  function kuhPfdOver(L, W, H) {
    if (!KUH_HUMS || !L || typeof ctx === 'undefined') return;
    const g = ctx, side = _k8Side(), st = kuhAdSide(side), C = kuhAdCmp(), mc = kuhDu.mc;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    const bh = 14, bw = 30;
    // 적색 X — ADC(IAS · ALT · VS) · AHRS(자세 · HSI 기수)
    if (st.adcX) { _k8X(g, L.spd.x, L.spd.y, L.spd.w, L.spd.h, 'IAS'); _k8X(g, L.alt.x, L.alt.y, L.alt.w + L.vsi.w, L.alt.h, 'ALT'); }
    const G = hsiGeom(L.hsi.x, L.hsi.y, L.hsi.w, L.hsi.h, W / 2);
    if (st.ahrsX) {
      const x0 = L.spd.x + L.spd.w + 4, x1 = L.alt.x - 4, y0 = L.spd.y, y1 = L.aiH - 6;
      if (x1 - x0 > 20) _k8X(g, x0, y0, x1 - x0, y1 - y0, 'ATT');
      _k8X(g, G.cx - 26, G.cy - G.r - 2, 52, 18, '');
    }
    // MC 1 · 2 — AFCS 상태(FMA) · EIS TQ · 대체 모드 EIS
    if (mc) {
      try { const fc = fmaCells(L.ai.x, L.ai.w); _k8X(g, fc.x0, L.ai.y + FMA_MARGIN, fc.total, FMA_BOX_H, 'AFCS'); } catch (e) { _swallow(e); }
      const th = clamp(L.eng.h * 0.2, 36, 50), by = L.eng.y + 9 + th + 12, half = (L.eng.w - 12) / 2;
      _k8X(g, L.eng.x + 4, by, half, L.eng.h - (by - L.eng.y) - 4, 'TQ');
      if (L.revOn && L.rev.w > 100 && L.rev.h > 120) {   // 대체 모드 EIS — MGB T/P · FUEL P · HYD P · ACCP 칸(03-pfd.js eisRevGeom)
        const E = eisRevGeom(L.rev.x, L.rev.y, L.rev.w, L.rev.h);
        [E.cell(2, 0), E.cell(1, 1), E.cell(2, 1)].concat(E.H4 > 40 ? [E.accp] : []).forEach(c => _k8X(g, c.x, c.y, c.w, c.h, ''));
      }
    }
    // 비교 상자 — IAS(속도계 위) · ALT(고도계 위) · HDG(HSI) · PIT · ROL(자세계 오른쪽 위)
    if (C.ias && !st.adcX) _k8Box(g, L.spd.x + (L.spd.w - bw) / 2, L.spd.y + 2, bw, bh, C.ias, 'IAS');
    if (C.alt && !st.adcX) _k8Box(g, L.alt.x + (L.alt.w - bw) / 2, L.alt.y + 2, bw, bh, C.alt, 'ALT');
    if (C.hdg) _k8Box(g, G.cx + 32, G.cy - G.r - 1, bw + 4, bh, C.hdg, 'HDG');
    const rx = L.alt.x - bw - 10, ry = L.spd.y + 2;
    if (C.rol && !st.ahrsX) _k8Box(g, rx, ry, bw, bh, C.rol, 'ROL');
    if (C.pit && !st.ahrsX) _k8Box(g, rx, ry + bh + 4, bw, bh, C.pit, 'PIT');
    // 같은 센서 · 대기 자료(왼쪽 위 — 속도계 안쪽)
    const lines = [];
    const sa = _k8Sel('adc'), sh = _k8Sel('ahrs');
    if (sa === 'BU') lines.push('ADC on BU'); else if (sa !== 'N') lines.push(`BOTH on ADC${sa}`);
    if (sh === 'BU') lines.push('AHRS on BU'); else if (sh !== 'N') lines.push(`BOTH on AHRS${sh}`);
    if (lines.length) {
      g.font = 'bold 11px Arial'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillStyle = '#ffcc00';
      lines.forEach((t, i) => g.fillText(t, L.spd.x + L.spd.w + 8, L.spd.y + 2 + i * 13));
    }
    g.restore();
  }
  appHook('pfdOver', kuhPfdOver);

  // ══════════ ④ 엔진 — 비행 중 압축기 실속 · 비정상 소음 ══════════
  const _cs0 = () => ({ on: '', t: 0, next: 0, tq0: null, raw: 0, idle: false, again: false });
  const kuhCs = { 1: _cs0(), 2: _cs0() };          // on: '' · 'MILD'(컬렉티브로 사라짐) · 'PERSIST'(PCD IDLE 까지) · 'RECUR'(FLY 로 돌리면 재발)
  const kuhNoise = { 1: false, 2: false };
  function kuhStall(n, kind) {
    const s = kuhCs[n]; if (!s) return;
    Object.assign(s, _cs0(), { on: kind || '' });
    if (!kind) { _k8Say(`ENG${n} 압축기 실속 풀림`, ''); return; }
    _k8Say(`ENG${n} 압축기 실속 — 쾅 · 요 · TGT 오름 · NG/TQ/NP 출렁 → 컬렉티브 감소${kind === 'MILD' ? '' : ' · 지속되면 PCD IDLE'}`, 'err');
    _k8Watch('cs' + n, `ENG${n} 실속 — 컬렉티브 감소 / PCD IDLE`, () => !kuhCs[n].on || kuhCs[n].idle);
  }
  function _k8Bang() {
    const ac = appAudioCtx(); if (!ac) return;
    try {
      const n = Math.floor(ac.sampleRate * 0.18), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.18));
      const src = ac.createBufferSource(), gn = ac.createGain(); gn.gain.value = 0.5; src.buffer = b; src.connect(gn); gn.connect(ac.destination); src.start();
    } catch (e) { _swallow(e); }
  }
  function _k8StallStep(dt) {
    [1, 2].forEach(n => {
      const s = kuhCs[n]; if (!s.on) return;
      const lv = _k8Ov('pcd' + n, 'FLY');
      if (lv === 'OFF') { s.on = ''; _k8Say(`ENG${n} EMER ENG SHUTDOWN — 실속 끝 · 한 엔진 고장 절차`, ''); return; }
      if (lv === 'IDLE') { if (!s.idle) _k8Say(`ENG${n} PCD IDLE — 실속 사라짐 · 사라지면 PCD FLY`, ''); s.idle = true; return; }
      if (s.idle) {   // IDLE 뒤 FLY 로 돌림
        s.idle = false;
        if (s.on === 'RECUR' && !s.again) { s.again = true; s.t = 0; s.next = K8.stall.recurS; _k8Say(`ENG${n} 실속 재발 — 한 엔진 속도 유지 · EMER ENG SHUTDOWN(ENG${n}) · 한 엔진 고장 절차`, 'err'); _k8Watch('cs' + n, `ENG${n} 실속 재발 — EMER ENG SHUTDOWN`, () => _k8Ov('pcd' + n, 'FLY') === 'OFF'); }
        else if (s.on !== 'RECUR') { s.on = ''; _k8Say(`ENG${n} PCD FLY — 실속 사라짐`, ''); return; }
      }
      s.t += dt;
      if (s.tq0 === null && s.raw > 0) s.tq0 = s.raw;
      if (s.on === 'MILD' && s.tq0 !== null && s.raw < s.tq0 - K8.stall.drop) { s.on = ''; _k8Say(`ENG${n} 컬렉티브 감소 — 실속 사라짐`, ''); return; }
      s.next -= dt;
      if (s.next <= 0) {
        s.next = _k8Rnd(K8.stall.gap[0], K8.stall.gap[1]);
        if (S.running) _k8Bang();
        if (simModeOn && _k8Air()) S.hdg = normA(S.hdg + (n === 1 ? -1 : 1) * K8.stall.kick * _k8Rnd(0.5, 1));
      }
    });
  }
  appHook('engParams', P => {
    if (!KUH_HUMS || !P) return P;
    const t = performance.now() / 1000;
    [1, 2].forEach(n => {
      const s = kuhCs[n], k = 'e' + n;
      if (!s.on || s.idle || !P[k] || !(P[k].ng > 50)) return;
      s.raw = P[k].tq;
      const w = Math.sin(t * 7.1 + n), u = Math.sin(t * 4.3 + 2 * n);
      P[k] = Object.assign({}, P[k], { tq: Math.max(0, P[k].tq - K8.stall.tq * (0.5 + 0.5 * w)), ng: P[k].ng + K8.stall.ng * u, np: P[k].np + K8.stall.np * w,
        tgt: Math.round(P[k].tgt + K8.stall.tgt[0] + (K8.stall.tgt[1] - K8.stall.tgt[0]) * (0.5 + 0.5 * u)) });
    });
    return P;
  });
  // FOD 소음 — 엔진마다 높은 소리(NG 따라 높낮이)
  const _k8Osc = { 1: null, 2: null };
  function kuhNoiseSet(n, on) {
    kuhNoise[n] = !!on;
    _k8Say(on ? `ENG${n} 비정상 엔진 소음(FOD) — 평소보다 큰 고주파 · NG 따라 높낮이 → 컬렉티브 감소 · LAND AS SOON AS PRACTICABLE` : `ENG${n} 소음 풀림`, on ? 'err' : '');
    if (on) _k8Watch('nz' + n, `ENG${n} 소음 — 착륙(LAND AS SOON AS PRACTICABLE)`, () => !_k8Air());
  }
  function _k8NoiseStep() {
    let P = null; try { P = engParams(); } catch (e) { _swallow(e); }
    [1, 2].forEach(n => {
      const ng = P && P['e' + n] ? P['e' + n].ng : 0, want = KUH_HUMS && kuhNoise[n] && ng > 50 && S.running;
      let o = _k8Osc[n];
      if (want && !o) {
        const ac = appAudioCtx(); if (!ac) return;
        try { const osc = ac.createOscillator(), gn = ac.createGain(); osc.type = 'sawtooth'; gn.gain.value = K8.whine.gain; osc.connect(gn); gn.connect(ac.destination); osc.start(); o = _k8Osc[n] = { osc, gn }; } catch (e) { _swallow(e); return; }
      }
      if (!want && o) { try { o.osc.stop(); o.gn.disconnect(); } catch (e) { _swallow(e); } _k8Osc[n] = null; return; }
      if (o) { try { o.osc.frequency.value = K8.whine.f0 + K8.whine.fNg * ng; } catch (e) { _swallow(e); } }
    });
  }

  // ══════════ ⑤ 진동 — 메인로터 · 조종계통 · 블레이드 실속 ══════════
  const kuhVib = { mr: 0, ctl: '' };   // mr: 0 · 1 · 2 · 3(RTB 수준) · ctl: '' · 'FEED' · 'BIND' · 'STIFF' · 'LOOSE'
  const _K8_CTL = [['FEED', '되먹임'], ['BIND', '걸림'], ['STIFF', '뻑뻑'], ['LOOSE', '헐거움']];
  function kuhVibSet(kind, v) {
    if (kind === 'mr') {
      kuhVib.mr = +v || 0;
      const act = ['', '허용 — 비행 계속 · 정비 기록', 'LAND AS SOON AS PRACTICABLE · 정비', 'LAND AS SOON AS POSSIBLE · 속도 최소 · 착륙 뒤 EMER ENG SHUTDOWN · 로터 멈춘 뒤 이탈'][kuhVib.mr];
      _k8Say(kuhVib.mr ? `메인로터 진동 수준 ${kuhVib.mr}(1/R ${K8.vib.ips[kuhVib.mr]} ips) — ${act}` : '메인로터 진동 정상', kuhVib.mr >= 2 ? 'err' : '');
      if (kuhVib.mr >= 2) _k8Watch('mr', `M/R 진동 L${kuhVib.mr} — 착륙`, () => !_k8Air());
    } else {
      kuhVib.ctl = v || '';
      const nm = (_K8_CTL.find(x => x[0] === v) || ['', ''])[1];
      _k8Say(v ? `조종계통 고장(${nm}) — AFCS 고장과 헷갈리지 않기 · 조작 최소 · LAND AS SOON AS POSSIBLE · 착륙 뒤 EMER ENG SHUTDOWN` : '조종계통 정상', v ? 'err' : '');
      if (v) _k8Watch('ctl', '조종계통 고장 — 착륙', () => !_k8Air());
    }
  }
  function kuhVibAmp() {
    if (!KUH_HUMS) return 0;
    let a = K8.vib.amp[kuhVib.mr] || 0;
    if (kuhVib.ctl === 'FEED') a += K8.vib.ctl;
    try { if (casAct.has('STALL')) a += K8.vib.stall; } catch (e) { _swallow(e); }   // 블레이드 실속 4/rev(36h STALL 주의)
    return a;
  }
  appHook('iceVib', a => a + kuhVibAmp());
  appHook('pipVib', (v, name) => {
    if (!KUH_HUMS || !kuhVib.mr || !/^RTB /.test(name || '') || !Array.isArray(v)) return v;
    const ips = K8.vib.ips[kuhVib.mr], r = v.slice();
    r[0] = (ips * 1.0).toFixed(2); if (r.length > 1) r[1] = (ips * 0.9).toFixed(2);
    return r;
  });
  // PIP ALERTS > EXCEEDANCE — 수준 3(이름은 시뮬레이터가 붙였다)
  appHook('pipExc', (X, P, gnd) => { if (KUH_HUMS && Array.isArray(X)) X.push(['M/R 1/REV VIBRATION LEVEL 3', kuhVib.mr >= 3 && !gnd, 0]); return X; });

  // ══════════ ⑥ 윈드실드 파손 · 낙뢰 ══════════
  const kuhWs = { L: false, R: false };
  function kuhWsSet(s, on) {
    kuhWs[s] = !!on;
    _k8Say(on ? `${s === 'L' ? '왼쪽' : '오른쪽'} 윈드실드 파손 — ${kuhLimV('vWshield')} KIAS 이하 · 피치 ${kuhLimV('wsPitch')}° 위 · LAND AS SOON AS PRACTICABLE` : '윈드실드 정상', on ? 'err' : '');
    if (on) _k8Watch('ws', `윈드실드 — ${kuhLimV('vWshield')} KIAS 이하`, () => _k8Ias() <= kuhLimV('vWshield'));
  }
  const kuhLtg = { n: 0, tmp: [], insp: false, chk: {} };
  function _k8Flash() {
    try {
      const d = document.createElement('div');
      d.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0.85;pointer-events:none;z-index:99999;transition:opacity 0.35s';
      document.body.appendChild(d);
      requestAnimationFrame(() => { d.style.opacity = '0'; });
      setTimeout(() => d.remove(), 450);
    } catch (e) { _swallow(e); }
  }
  function kuhLightning(pick) {
    kuhLtg.n++; kuhLtg.insp = true; kuhLtg.chk = {};
    _k8Flash(); _k8Bang();
    const opts = ['adc1', 'ahrs2', 'mfd3', 'fadec1'];
    const k = opts.includes(pick) ? pick : opts[Math.floor(Math.random() * opts.length)];
    const until = K8.ltgS;
    if (k === 'adc1') { kuhAd.adc[1] = 'FAIL'; kuhLtg.tmp.push({ k, t: until }); }
    else if (k === 'ahrs2') { kuhAd.ahrs[2] = 'DEV'; kuhLtg.tmp.push({ k, t: until }); }
    else if (k === 'mfd3') { kuhDu.mfd[3] = true; kuhLtg.tmp.push({ k, t: until }); }
    else { try { kuhCasFltSet('1 FADEC', true); } catch (e) { _swallow(e); } kuhLtg.tmp.push({ k, t: until }); }
    const nm = { adc1: 'ADC1 신호 없음', ahrs2: 'AHRS2 어긋남', mfd3: 'MFD3 꺼짐', fadec1: '1 FADEC 주의' }[k];
    _k8Say(`낙뢰 — ${nm}(약 ${until}초) · 계통마다 EP · FADEC 비정상이면 PCD IDLE · 반응 없으면 EMER ENG SHUTDOWN · 착륙 뒤 AWL 점검 ${AWL_LTG.length}곳`, 'err');
  }
  function _k8LtgStep(dt) {
    kuhLtg.tmp = kuhLtg.tmp.filter(x => {
      x.t -= dt; if (x.t > 0) return true;
      if (x.k === 'adc1' && kuhAd.adc[1] === 'FAIL') kuhAd.adc[1] = '';
      else if (x.k === 'ahrs2' && kuhAd.ahrs[2] === 'DEV') kuhAd.ahrs[2] = '';
      else if (x.k === 'mfd3') kuhDu.mfd[3] = false;
      else if (x.k === 'fadec1') { try { kuhCasFltSet('1 FADEC', false); } catch (e) { _swallow(e); } }
      return false;
    });
  }
  appHook('kuhLimChecks', (out, air, ias) => {
    if (!KUH_HUMS || !air) return out;
    const bk = _k8Sel('adc') === 'BU' || _k8Sel('ahrs') === 'BU' || kuhDu.mc;
    if (bk) {
      const v = kuhLimV('vBackup'), b = kuhLimV('bankBackup'), bank = Math.abs(S.bnk || 0);
      out.push(['BKUP', `${kuhDu.mc ? 'MC 1·2 고장' : 'AHRS · ADC BACKUP'} 속도`, ias, 'KIAS', ias > v ? { z: 'red', allow: 0, lim: `${v} KIAS`, id: 'vBackup' } : null]);
      out.push(['BKBANK', `${kuhDu.mc ? 'MC 1·2 고장' : 'AHRS · ADC BACKUP'} 경사`, Math.round(bank), '°', bank > b ? { z: 'red', allow: 0, lim: `${b}°`, id: 'bankBackup' } : null]);
    }
    if (kuhWs.L || kuhWs.R) {
      const v = kuhLimV('vWshield'), p = kuhLimV('wsPitch'), pit = S.pit || 0;
      out.push(['WSV', '윈드실드 파손 속도', ias, 'KIAS', ias > v ? { z: 'red', allow: 0, lim: `${v} KIAS`, id: 'vWshield' } : null]);
      out.push(['WSP', '윈드실드 파손 피치', Math.round(pit), '°', pit < p ? { z: 'red', allow: 0, lim: `${p}° 위`, id: 'wsPitch' } : null]);
    }
    return out;
  });

  // ══════════ ⑦ 냉방(Air Conditioner) ══════════
  const kuhAc = { evap: null, ref: K8.ac.ref, comp: false, prot: '', fault: '', lamp: false, genSaid: false };   // fault: '' · 'LEAK'(냉매 부족) · 'HIPRESS'(압력 이상)
  function _k8AcCmd() { const m = _k8Ov('ecsMode', 'OFF'); return m === 'A/C HI' || m === 'A/C LOW' ? m : ''; }
  function _k8AcPwr() { try { return kuhEquipOn('ECS FAN') && elecState().ac; } catch (e) { return false; } }
  function kuhAcFault(f) {
    kuhAc.fault = f || '';
    if (!f) { kuhAc.ref = K8.ac.ref; kuhAc.lamp = false; _k8Say('냉방 정상', ''); return; }
    _k8Say(f === 'LEAK' ? '냉방 — 냉매가 샌다(압력 내려감 · 2.0 bar 이하면 압축기 정지 · 주의등)' : '냉방 — 냉매 압력 이상(압축기 정지 · 주의등)', 'warn');
    _k8Watch('ac', '냉방 주의등 — ECS VENT 또는 OFF', () => { const m = _k8Ov('ecsMode', 'OFF'); return m === 'VENT' || m === 'OFF'; });
  }
  function _k8AcStep(dt) {
    let oat = 15; try { oat = oatNowC(); } catch (e) { _swallow(e); }
    if (kuhAc.evap === null) kuhAc.evap = oat;
    if (kuhAc.fault === 'LEAK') kuhAc.ref = Math.max(K8.ac.refMin, kuhAc.ref - K8.ac.leak * dt);
    const L = kuhLimV, cmd = _k8AcCmd(), pwr = _k8AcPwr();
    // 보호 — 증발기 4°C 미만 → 8°C 이상에서 다시 · 냉매 2.0 bar 이하 → 2.5 bar 이상에서 다시
    if (kuhAc.evap < L('acEvapOff')) kuhAc.prot = 'EVAP';
    else if (kuhAc.prot === 'EVAP' && kuhAc.evap >= L('acEvapOn')) kuhAc.prot = '';
    if (kuhAc.ref <= L('acRefOff')) kuhAc.prot = 'REF';
    else if (kuhAc.prot === 'REF' && kuhAc.ref >= L('acRefOn')) kuhAc.prot = '';
    const lamp = kuhAc.fault === 'HIPRESS' || (kuhAc.fault === 'LEAK' && kuhAc.ref <= L('acRefOff'));
    if (lamp && !kuhAc.lamp) _k8Say('냉방장치 주의등(증발기 앞) — 압축기 정지 · ECS 모드 VENT 또는 OFF(교범 3.12.11)', 'warn');
    kuhAc.lamp = lamp;
    kuhAc.comp = KUH_HUMS && !!cmd && pwr && !kuhAc.prot && !lamp;
    const tgt = kuhAc.comp ? K8.ac.tgt[cmd] : oat, r = kuhAc.comp ? K8.ac.cool : K8.ac.warm;
    kuhAc.evap += clamp(tgt - kuhAc.evap, -r * dt, r * dt);
    // 1 · 2 GEN 주의 — ECS OFF
    let gen = false; try { gen = casAct.has('1 GEN') || casAct.has('2 GEN'); } catch (e) { _swallow(e); }
    if (gen && cmd && !kuhAc.genSaid) { kuhAc.genSaid = true; _k8Say('1 · 2 GEN 주의 — ECS OFF(교범 3.12.11)', 'warn'); _k8Watch('acgen', 'GEN 주의 — ECS OFF', () => _k8Ov('ecsMode', 'OFF') === 'OFF'); }
    if (!gen) kuhAc.genSaid = false;
  }
  appHook('tqShown', v => (KUH_HUMS && kuhAc.comp ? v + kuhLimV('acTq') : v));

  // ══════════ 박자 · 처음 상태 ══════════
  let _k8T = 0;
  function kuhSys5Step(dt) {
    if (!KUH_HUMS) return;
    try { _k8StallStep(dt); } catch (e) { _swallow(e); }
    try { _k8NoiseStep(); } catch (e) { _swallow(e); }
    try { _k8LtgStep(dt); } catch (e) { _swallow(e); }
    try { _k8AcStep(dt); } catch (e) { _swallow(e); }
    try { _k8WatchStep(dt); } catch (e) { _swallow(e); }
  }
  function kuhSys5Tick(now) {
    const dt = _k8T ? Math.min(1, (now - _k8T) / 1000) : 0; _k8T = now;
    if (dt > 0 && S.running !== false) kuhSys5Step(dt * (Number(simRate()) || 1));
  }
  if (KUH_HUMS) frameOn('kuhSys5', kuhSys5Tick, 5);
  function kuhSys5Clear() {
    ['adc', 'ahrs'].forEach(k => { kuhAd[k][1] = kuhAd[k][2] = ''; });
    Object.keys(kuhDu.mfd).forEach(n => { kuhDu.mfd[n] = false; }); kuhDu.cdu[1] = kuhDu.cdu[2] = false; kuhDu.mc = false; kuhDu.cbOut = false; kuhDu.cbCycled = false;
    [1, 2].forEach(n => { Object.assign(kuhCs[n], _cs0()); kuhNoise[n] = false; });
    kuhVib.mr = 0; kuhVib.ctl = ''; kuhWs.L = kuhWs.R = false;
    kuhLtg.tmp.forEach(x => { x.t = 0; }); try { _k8LtgStep(0); } catch (e) { _swallow(e); } kuhLtg.insp = false;
    kuhAc.fault = ''; kuhAc.ref = K8.ac.ref; kuhAc.lamp = false; kuhAc.prot = '';
    kuhFix.log = [];
    try { _k8NoiseStep(); } catch (e) { _swallow(e); }
  }
  function kuhSys5Count() {
    return ['adc', 'ahrs'].reduce((a, k) => a + [1, 2].filter(n => kuhAd[k][n]).length, 0) + Object.values(kuhDu.mfd).filter(Boolean).length +
      Object.values(kuhDu.cdu).filter(Boolean).length + (kuhDu.mc ? 1 : 0) + [1, 2].filter(n => kuhCs[n].on || kuhNoise[n]).length +
      (kuhVib.mr ? 1 : 0) + (kuhVib.ctl ? 1 : 0) + (kuhWs.L ? 1 : 0) + (kuhWs.R ? 1 : 0) + (kuhAc.fault ? 1 : 0);
  }
  appHook('startStateApply', () => { if (KUH_HUMS) kuhSys5Clear(); });

  // ══════════ 🛠 흰수리 계통 5 창 ══════════
  let _k8Tab = 'ad';
  const _k8Win = appModal('kuhsys5-wrap', {
    cls: 'diag-like', attr: 'k8',
    onClick(v) {
      const [a, b, c] = v.split(':');
      if (a === 'tab') _k8Tab = b;
      else if (a === 'clear') kuhSys5Clear();
      else if (a === 'ad') kuhAdSet(b, +c[0], kuhAd[b][+c[0]] === c.slice(1) ? '' : c.slice(1));
      else if (a === 'du') kuhDuFault(b, c ? +c : undefined);
      else if (a === 'cb') kuhDuCb(b === 'out');
      else if (a === 'cbok') kuhDu.cbOk = !kuhDu.cbOk;
      else if (a === 'cs') kuhStall(+b, kuhCs[+b].on === c ? '' : c);
      else if (a === 'nz') kuhNoiseSet(+b, !kuhNoise[+b]);
      else if (a === 'mr') kuhVibSet('mr', kuhVib.mr === +b ? 0 : +b);
      else if (a === 'ctl') kuhVibSet('ctl', kuhVib.ctl === b ? '' : b);
      else if (a === 'ws') kuhWsSet(b, !kuhWs[b]);
      else if (a === 'ltg') kuhLightning(b);
      else if (a === 'awl') kuhLtg.chk[b] = !kuhLtg.chk[b];
      else if (a === 'ac') kuhAcFault(kuhAc.fault === b ? '' : b);
      _k8Render();
    },
    onOpen: () => { _k8Render(); frameOn('kuhSys5Win', _k8Render, 2); },
    onClose: () => frameOff('kuhSys5Win'),
  });
  function kuhSys5Open(tab) { if (tab) _k8Tab = tab; _k8Win.open(); }
  const _k8B = (act, txt, on, tip) => `<button class="sim-btn${on ? ' on' : ''}" data-k8="${escHtml(act)}"${tip ? ` title="${escHtml(tip)}"` : ''} style="font-size:11px;padding:4px 6px">${escHtml(txt)}</button>`;
  const _k8R = (k, v, c) => `<tr><td>${escHtml(k)}</td><td style="color:${c || 'inherit'}"><b>${v}</b></td></tr>`;
  const _k8Row = h => `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">${h}</div>`;
  const _k8N = t => `<div class="set-note">${t}</div>`;
  function _k8CasRows() {
    const grp = { W: '경고(적)', C: '주의(황)', A: '조언(녹)' }, cnt = { W: 0, C: 0, A: 0 };
    const voice = CAS_VOICE, caut = CAS_VOICE_CAUT;
    const diff = { 'LOW ALTITUDE': 'FLM "Minimums" · SDS "ALTITUDE, ALTITUDE"', 'CABIN DOOR OPEN LH': 'SDS 오타 "T CABIN DOOR OPEN LH"', '1 GEN': 'SDS "1 GEN" · FLM "1GEN"(띄어쓰기)', '2 GEN': 'SDS "2 GEN" · FLM "2GEN"' };
    const rows = KUH_CAS.map(([t, l]) => {
      cnt[l]++;
      const v = voice[t] || (l === 'C' ? caut : null);
      return `<tr><td>${grp[l]}</td><td><b>${escHtml(t)}</b></td><td>${v ? escHtml(v[0]) : '—'}</td><td>${v ? (v[1] ? 'O' : 'X') : ''}</td><td>${escHtml(diff[t] || '')}</td></tr>`;
    }).join('');
    return { rows, cnt };
  }
  function _k8Render() {
    const w = document.getElementById('kuhsys5-wrap'); if (!w || w.style.display !== 'flex') return;
    const tabs = [['ad', '🧭 ADC · AHRS'], ['du', '🖥 MFD · CDU · MC'], ['eng', '🔥 실속 · 소음'], ['vib', '〰 진동'], ['ws', '🪟 윈드실드 · 낙뢰'], ['ac', '❄ 냉방'], ['cas', '📋 CAS 94']]
      .map(([k, t]) => `<button class="sim-btn${_k8Tab === k ? ' on' : ''}" data-k8="tab:${k}">${t}</button>`).join(' ');
    const G = '#3ad13a', A = '#ffb000', R = '#ff5555', L = kuhLimV;
    let body = '';
    if (_k8Tab === 'ad') {
      const C = kuhAdCmp(), sL = kuhAdSide('L'), sR = kuhAdSide('R');
      const st = f => f ? (f === 'FAIL' ? '고장(신호 없음)' : '어긋남') : '정상';
      const box = k => C[k] ? (C[k] === 'Y' ? '황색' : '흰색') : '—';
      const side = (nm, s) => `${nm}: ADC ${s.adc}${s.adcX ? ' ✕' : ''} · AHRS ${s.ahrs}${s.ahrsX ? ' ✕' : ''}`;
      body = `<table class="kl-tbl">${[1, 2].map(n => _k8R(`ADC${n} · AHRS${n}`, `${st(kuhAd.adc[n])} · ${st(kuhAd.ahrs[n])}`, kuhAd.adc[n] || kuhAd.ahrs[n] ? R : G)).join('')}` +
        _k8R('노브(AHRS 패널)', `ADC ${_k8Ov('adcSel', 'N')} · AHRS ${_k8Ov('ahrsSel', 'N')}`) +
        _k8R('PFD 가 쓰는 센서', `${side('부조종사(L)', sL)} │ ${side('기장(R)', sR)}`, sL.adcX || sR.adcX || sL.ahrsX || sR.ahrsX ? R : '') +
        _k8R('비교 상자', `IAS ${box('ias')} · ALT ${box('alt')} · HDG ${box('hdg')} · PIT ${box('pit')} · ROL ${box('rol')}`, Object.values(C).includes('Y') ? A : '') +
        _k8R('ALT 문턱(지금 고도)', `${Math.round(kuhAdMisAlt(S.alt || 0))} ft`) + `</table>` +
        `<div class="set-note" style="margin-top:6px"><b>센서 고장 넣기</b></div>` +
        _k8Row(['adc', 'ahrs'].map(k => [1, 2].map(n => _k8B(`ad:${k}:${n}FAIL`, `${k.toUpperCase()}${n} 고장`, kuhAd[k][n] === 'FAIL') + _k8B(`ad:${k}:${n}DEV`, `${k.toUpperCase()}${n} 어긋남`, kuhAd[k][n] === 'DEV')).join('')).join('')) +
        _k8N(`FLM 3.8.1 · 7.15 표 11 — 황색 IAS/ALT 상자: ADC 노브를 ISI 에 가까운 쪽 1 · 2 로("BOTH on ADC#") · 흰색 상자 + 적색 X: 정상 센서로 · 둘 다 고장: ADC 노브 BACKUP("ADC on BU" · AFCS 는 ISI 자료 · MFD 에는 ISI 값이 안 보인다) · LAND AS SOON AS PRACTICABLE.
          문턱 — ALT ${L('misAlt')} ft(8,000 ft 위로 ${L('misAltHi')} ft 까지) · IAS 둘 다 ${L('misIasMin')} kt 이상에서 ${L('misIas')} kt 넘게 · HDG ${L('misHdg')}° · PIT ${L('misPit')}° · ROL ${L('misRol')}° · AHRS · ADC BACKUP 은 ${L('vBackup')} KIAS · 경사 ${L('bankBackup')}°(7.5).`);
    } else if (_k8Tab === 'du') {
      const I = mfdIds();
      body = `<table class="kl-tbl">${_k8R('MFD 1 · 2 · 3 · 4', [1, 2, 3, 4].map(n => `${n}${kuhDu.mfd[n] ? ' ✕' : ''}`).join(' · '), Object.values(kuhDu.mfd).some(Boolean) ? R : G)}` +
        _k8R('CDU 1 · 2', `${kuhDu.cdu[1] ? '1 ✕' : '1'} · ${kuhDu.cdu[2] ? '2 ✕' : '2'}${kuhDu.cdu[1] && kuhDu.cdu[2] ? ' — FMS 비행계획 · 수동 무선 조정 · PERF 없음' : ''}`, kuhDu.cdu[1] || kuhDu.cdu[2] ? R : G) +
        _k8R('MC 1 · 2', kuhDu.mc ? '고장 — AFCS 상위모드 없음 · 적색 X · CAS 대부분 안 보임' : '정상', kuhDu.mc ? R : G) +
        _k8R('내 자리', `${mfdSys.seat} — PFD ${I.pfd} · MFD ${I.sys} · ${I.cdu}`) +
        _k8R('회로차단기', kuhDu.cbOut ? 'Out — 모두 꺼짐' : 'In', kuhDu.cbOut ? A : '') + `</table>` +
        _k8Row([1, 2, 3, 4].map(n => _k8B(`du:mfd:${n}`, `MFD${n}`, kuhDu.mfd[n])).join('') + _k8B('du:mfd3', '3개 고장(내 PFD 남김)', false) + _k8B('du:mfd4', '4개 고장', false)) +
        _k8Row(_k8B('du:cdu:1', 'CDU1', kuhDu.cdu[1]) + _k8B('du:cdu:2', 'CDU2', kuhDu.cdu[2]) + _k8B('du:cdu2', 'CDU 2개 고장', false) + _k8B('du:mc', 'MC 1 · 2 고장', kuhDu.mc)) +
        _k8Row(_k8B('cb:out', 'MFD/CDU 회로차단기 Out', kuhDu.cbOut) + _k8B('cb:in', '회로차단기 In', false) + _k8B('cbok', 'In 하면 살아남(교관)', kuhDu.cbOk)) +
        _k8N(`FLM 3.8.2 — MFD 하나: MWP REV 주의등 · 누르면 ${L('mfdRevPress')}초 · 안 누르면 약 ${L('mfdRevAuto')}초 뒤 자동(⚠ 한 MFD 고장은 🧰 계통 창) · REV 는 살아날 때까지 켜짐.
          3.8.3 — 3개 이상 MFD 또는 2 CDU: MFD/CDU 회로차단기 Out 후 In · 안 되면 LAND AS SOON AS PRACTICABLE. 3.12.10 — MC 2개: PFD AFCS 상태 · 자세계 · HSI 기수 창 · EIS TQ · MGB T/P · FUEL P · HYD P · ACCP 적색 X · MWP · CAS 대부분 안 보임 · ISI · 대기 나침반 · ${L('vBackup')} KIAS · 경사 ${L('bankBackup')}°.`);
    } else if (_k8Tab === 'eng') {
      let P = null; try { P = engParams(); } catch (e) { _swallow(e); }
      const csNm = { MILD: '컬렉티브로 사라짐', PERSIST: 'PCD IDLE 까지', RECUR: 'FLY 로 돌리면 재발' };
      body = `<table class="kl-tbl">${[1, 2].map(n => { const s = kuhCs[n], p = P ? P['e' + n] : null;
        return _k8R(`ENG${n}`, `${s.on ? `실속(${csNm[s.on]}${s.idle ? ' · IDLE' : ''}${s.again ? ' · 재발' : ''})` : '실속 없음'} · ${kuhNoise[n] ? '소음(FOD)' : '소음 없음'}${p ? ` · NG ${p.ng.toFixed(1)} · TGT ${Math.round(p.tgt)} · TQ ${p.tq.toFixed(0)}` : ''}`, s.on || kuhNoise[n] ? R : G); }).join('')}</table>` +
        [1, 2].map(n => `<div class="set-note" style="margin-top:6px"><b>ENG${n}</b></div>` + _k8Row(['MILD', 'PERSIST', 'RECUR'].map(k => _k8B(`cs:${n}:${k}`, `실속 — ${csNm[k]}`, kuhCs[n].on === k)).join('') + _k8B(`nz:${n}`, '비정상 소음(FOD)', kuhNoise[n]))).join('') +
        _k8N(`FLM 3.2.13 압축기 실속(쾅 · 요 · TGT 오름 · NG/TQ/NP 출렁): ① 컬렉티브 감소 ② 지속되면 해당 PCD IDLE ③ 사라지면 PCD FLY ④ 재발하면 한 엔진 속도 · EMER ENG SHUTDOWN · 한 엔진 고장 절차.
          3.2.14 비정상 엔진 소음(FOD — 평소보다 큰 고주파 · NG 따라 높낮이): 컬렉티브 감소 · LAND AS SOON AS PRACTICABLE. 시동 중 AISBV 실속은 🧭 계통 2 창.`);
    } else if (_k8Tab === 'vib') {
      body = `<table class="kl-tbl">${_k8R('메인로터 RTB', kuhVib.mr ? `수준 ${kuhVib.mr} — 1/R ${K8.vib.ips[kuhVib.mr]} ips` : '정상', [G, A, A, R][kuhVib.mr])}` +
        _k8R('조종계통', kuhVib.ctl ? (_K8_CTL.find(x => x[0] === kuhVib.ctl) || ['', ''])[1] : '정상', kuhVib.ctl ? R : G) +
        _k8R('블레이드 실속(STALL)', (() => { try { return casAct.has('STALL') ? 'STALL 주의 — 4/rev 떨림' : '없음'; } catch (e) { return '—'; } })()) + `</table>` +
        `<table class="kl-tbl" style="margin-top:6px"><tr><td>수준</td><td>M/R 1/R 횡·수직</td><td>지상</td><td>트랙 차</td><td>T/R</td><td>조치</td></tr>` +
        `<tr><td style="color:#ffcc00">L1 황</td><td>0.2~0.3 ips</td><td>0.2~0.5</td><td>32 mm</td><td>0.2~0.3</td><td>허용 · 계속</td></tr>` +
        `<tr><td style="color:#ff9900">L2 주황</td><td>0.3~0.4</td><td>0.5~0.7</td><td>32~48 mm</td><td>반경 0.3~0.5 · 축 1.0</td><td>LAND AS SOON AS PRACTICABLE · 정비</td></tr>` +
        `<tr><td style="color:#ff5555">L3 적</td><td>0.4 이상</td><td>0.7 이상</td><td>48 mm 이상</td><td>0.5 이상</td><td>LAND AS SOON AS POSSIBLE · PIP L3</td></tr></table>` +
        _k8Row([1, 2, 3].map(n => _k8B(`mr:${n}`, `M/R 진동 L${n}`, kuhVib.mr === n)).join('') + _K8_CTL.map(([k, t]) => _k8B(`ctl:${k}`, `조종계통 ${t}`, kuhVib.ctl === k)).join('')) +
        _k8N(`FLM 1.3.2.1 블레이드 실속 — 무게 · 고도 · 속도가 클 때 급선회에서 4/rev · TQ 오름 · 고도 잃음 · STALL 주의: 컬렉티브 내림 · 속도 · 경사 줄임.
          3.3.4 조종계통 — 되먹임 · 걸림 · 뻑뻑 · 헐거움(AFCS 고장과 헷갈리지 않기 · 조작 최소): LAND AS SOON AS POSSIBLE · EMER ENG SHUTDOWN.
          3.3.5 메인로터 — 갑작스럽거나 커지는 진동 · 소음 · PIP 진동 L3 · 지나친 플래핑: 속도 최소 · LAND AS SOON AS POSSIBLE · EMER ENG SHUTDOWN · 로터 멈춘 뒤 이탈. PIP MAN VIB RTB 값에 수준이 실린다.`);
    } else if (_k8Tab === 'ws') {
      const done = AWL_LTG.filter((_, i) => kuhLtg.chk[i]).length;
      body = `<table class="kl-tbl">${_k8R('윈드실드', kuhWs.L || kuhWs.R ? `${kuhWs.L ? '왼쪽 ' : ''}${kuhWs.R ? '오른쪽 ' : ''}파손 — ${L('vWshield')} KIAS · 피치 ${L('wsPitch')}° 위` : '정상', kuhWs.L || kuhWs.R ? R : G)}` +
        _k8R('낙뢰', kuhLtg.n ? `${kuhLtg.n}회 · 일시 고장 ${kuhLtg.tmp.length}건` : '없음', kuhLtg.tmp.length ? A : '') +
        _k8R('착륙 뒤 점검(AWL 05-20-01 · 05-50-00)', kuhLtg.insp ? `${done} / ${AWL_LTG.length}` : '필요 없음', kuhLtg.insp && done < AWL_LTG.length ? A : '') + `</table>` +
        _k8Row(_k8B('ws:L', '왼쪽 윈드실드 파손', kuhWs.L) + _k8B('ws:R', '오른쪽 윈드실드 파손', kuhWs.R) + _k8B('ltg:', '⚡ 낙뢰(무작위)', false) + _k8B('ltg:fadec1', '⚡ 낙뢰 — FADEC', false)) +
        (kuhLtg.insp ? `<div class="set-note" style="margin-top:6px"><b>낙뢰 뒤 점검 ${AWL_LTG.length}곳</b></div>` + _k8Row(AWL_LTG.map((t, i) => _k8B(`awl:${i}`, (kuhLtg.chk[i] ? '✓ ' : '') + t, !!kuhLtg.chk[i])).join('')) : '') +
        _k8N(`FLM 3.12.8 비행 중 윈드실드 파손 — ${L('vWshield')} KIAS 이하 · 피치 ${L('wsPitch')}° 보다 숙이지 않음 · LAND AS SOON AS PRACTICABLE. 낙뢰는 교범 점검표가 없다 — 계통마다 EP(FADEC 비정상이면 해당 PCD IDLE · 반응 없으면 EMER ENG SHUTDOWN) · 착륙 뒤 레이돔 · 와이어 커터 · 안테나 · 충돌 방지등 · 메인로터 · 조종 계통 점검.`);
    } else if (_k8Tab === 'ac') {
      body = `<table class="kl-tbl">${_k8R('ECS 모드', escHtml(_k8Ov('ecsMode', 'OFF')))}` +
        _k8R('압축기', kuhAc.comp ? '작동 — TQ +' + L('acTq') + '% · 연료 +' + L('acFf') + ' lb/hr' : `멈춤${kuhAc.prot ? (kuhAc.prot === 'EVAP' ? '(증발기 보호 — 8°C 에서 다시)' : '(냉매 압력 보호)') : ''}`, kuhAc.comp ? G : '') +
        _k8R('증발기 출구', `${kuhAc.evap === null ? '—' : kuhAc.evap.toFixed(1)} °C`) +
        _k8R('냉매 압력', `${kuhAc.ref.toFixed(2)} bar`, kuhAc.ref <= L('acRefOff') ? R : '') +
        _k8R('냉방장치 주의등', kuhAc.lamp ? '켜짐 — ECS VENT 또는 OFF' : '꺼짐', kuhAc.lamp ? A : G) + `</table>` +
        _k8Row(_k8B('ac:LEAK', '냉매 샘', kuhAc.fault === 'LEAK') + _k8B('ac:HIPRESS', '냉매 압력 이상', kuhAc.fault === 'HIPRESS')) +
        _k8N(`FLM 5.27 — 증기 압축식(앞 응축기 · 조종실 뒤 증발기) · 증발기 출구 ${L('acEvapOff')}°C 미만 정지 · ${L('acEvapOn')}°C 이상 다시 · 냉매 ${L('acRefOff')} bar 이하 정지 · ${L('acRefOn')} bar 이상 다시 · 작동하면 TQ +${L('acTq')}% · 연료 +${L('acFf')} lb/hr.
          3.12.11 — 냉방장치 주의등: ECS 모드 VENT 또는 OFF · 1 · 2 GEN 주의면 ECS OFF.`);
    } else {
      const T = _k8CasRows();
      body = _k8N(`SDS 31-50-04 — 경고 ${T.cnt.W} · 주의 ${T.cnt.C} · 조언 ${T.cnt.A} = ${T.cnt.W + T.cnt.C + T.cnt.A} · 한 번에 20줄 · 경고 → 주의 → 조언 차례. 주의 음성은 IAS "Airspeed" · STALL · R-FUEL "Bingo" · BLADE 말고 "Caution, Caution".`) +
        `<div style="max-height:46vh;overflow:auto;margin-top:6px"><table class="kl-tbl"><tr><td>등급</td><td>메시지</td><td>음성</td><td>되풀이</td><td>교범 · SDS 다른 점</td></tr>${T.rows}</table></div>`;
    }
    const fix = kuhFix.log.length ? `<div class="set-note" style="margin-top:6px"><b>조치 확인</b> ${kuhFix.log.map(f => `${escHtml(f.name)} — ${f.done === null ? `기다림 ${Math.round(f.t)}초` : `✓ ${f.done}초`}`).join(' · ')}</div>` : '';
    const html = `<div class="set-box diag-box"><div class="set-bar"><b>🛠 흰수리 계통 5 — ADC·AHRS · MFD·CDU·MC · 실속·소음 · 진동 · 윈드실드·낙뢰 · 냉방 · CAS</b><button class="sim-btn" data-k8="x">✕</button></div>` +
      (KUH_HUMS ? '' : '<div class="set-note">흰수리(KUH-1CG)에서 씁니다.</div>') + `<div style="margin:6px 0;display:flex;flex-wrap:wrap;gap:4px">${tabs}</div>${body}${fix}` +
      `<div class="set-row" style="margin-top:8px"><span>넣은 고장 ${kuhSys5Count()}</span><div>${_k8B('clear', '모두 풀기', false)}</div></div></div>`;
    if (w._h !== html) { w._h = html; w.innerHTML = html; }
  }
  appRegister({ kuhSys5Open });
  SCN_EMG.push(['🛠 흰수리 ADC · MFD/MC · 실속 · 진동 · 윈드실드 · 냉방', 'kuhSys5Open', () => { const n = kuhSys5Count(); return n ? `${n}건 ON` : ''; }]);
  Object.assign(self, { kuhFix, kuhAd, kuhAdcLost, kuhAdSet, kuhAdMisAlt, kuhAdCmp, kuhAdSide, kuhDu, kuhDuFault, kuhDuCb, kuhPfdOver, kuhCs, kuhStall, kuhNoiseSet, kuhVibSet, kuhWsSet, kuhLtg, kuhLightning, kuhAc, kuhAcFault, kuhSys5Step, kuhSys5Clear, kuhSys5Count, kuhSys5Open });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
