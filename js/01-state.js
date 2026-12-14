// ─────────────────────────────────────────────────────────────
// 01-state.js — 앱 상태·공항/기본 DB·스톱워치
// index.html 에서 분리한 조각. 클래식 스크립트라 전역 스코프를 공유하므로
// 로드 순서가 곧 실행 순서다. 순서를 바꾸면 동작이 달라진다.
// ─────────────────────────────────────────────────────────────


// ── 무시되는 예외 집계 ───────────────────────────────────────────
// 종전에는 곳곳에서 `catch(e) {}` 로 예외를 통째로 삼켰다. 그 탓에 clBack 처럼
// 버튼이 조용히 죽어도 흔적이 남지 않아, 사용자가 화면을 보고 신고해야만 알 수 있었다.
// 이제 모든 무시 예외는 여기를 지난다. 평소 동작은 종전과 같고(아무것도 안 함),
// 디버그 모드에서만 콘솔에 남긴다. 최근 200건은 항상 메모리에 보관한다.
//   디버그 켜기: URL 에 ?debug=1 · localhost · lsSet('debug', '1')
//   확인:        _swallowed()          최근 무시 예외 목록
//                _swallowSummary()     메시지별 발생 횟수(반복되는 것이 진짜 문제)
const _SWALLOW_LOG = [];
// 누적 집계 — 최근 200건과 달리 지우지 않는다(어느 파일 · 어느 줄에서 몇 번). 진단 기록(34-infra.js)이 기능별로 보인다
const _SWALLOW_BY = {};        // { 'js/15-heli3d.js': { n, sites: { '123': { n, msg } } } }
let _SWALLOW_N = 0;
function _swallowSite(stack) {
  const lines = String(stack || '').split('\n');
  for (const l of lines) {
    const m = l.match(/(js\/[\w.-]+\.js)(?:\?[^:]*)?:(\d+)/);
    if (m) return { file: m[1], line: m[2] };
  }
  return { file: '(기타)', line: '' };
}
let _DEBUG = false;
function _swallow(e) {
  try {
    const at = (((e && e.stack) || '').split('\n')[1] || '').trim();
    const msg = (e && e.message) || String(e);
    _SWALLOW_N++;
    const st = _swallowSite(e && e.stack), F = _SWALLOW_BY[st.file] || (_SWALLOW_BY[st.file] = { n: 0, sites: {} });
    F.n++; const ss = F.sites[st.line] || (F.sites[st.line] = { n: 0, msg }); ss.n++; ss.msg = msg;
    _SWALLOW_LOG.push({ t: Date.now(), msg, at });
    if (_SWALLOW_LOG.length > 200) _SWALLOW_LOG.shift();
    if (_DEBUG) console.debug('[무시된 예외]', (e && e.message) || e, at);
  } catch (_) { /* 집계 자체가 실패해도 앱 동작에는 영향을 주지 않는다 */ }
}
function _swallowed() { return _SWALLOW_LOG.slice(); }
// 파일(기능)별 누적 — [{ file, n, top: [{ line, n, msg }] }] 많은 것부터
function _swallowByFile() {
  return Object.entries(_SWALLOW_BY).map(([file, F]) => ({
    file, n: F.n,
    top: Object.entries(F.sites).map(([line, x]) => ({ line, n: x.n, msg: x.msg })).sort((a, b) => b.n - a.n).slice(0, 3),
  })).sort((a, b) => b.n - a.n);
}
function _swallowSummary() {
  const c = {};
  _SWALLOW_LOG.forEach(r => { c[r.msg] = (c[r.msg] || 0) + 1; });
  return Object.entries(c).sort((a, b) => b[1] - a[1]);
}
try {
  _DEBUG = /[?&]debug=1/.test(location.search)
        || location.hostname === 'localhost' || location.hostname === '127.0.0.1'
        || lsGet('debug', null) === '1';
} catch (e) { _swallow(e); }
// ══════════════════════════════════════════════════════
// DATABASE
// ══════════════════════════════════════════════════════
// 공항 목록은 AIRPORTS_KR 단일 소스에서 파생한다(정의는 AIRPORTS_KR 직후).

// ══════════════════════════════════════════════════════
// STATE
// ══════════════════════════════════════════════════════
const S = {
  lat: 37.3895, lon: 126.6550,
  hdg: 360,
  spd: 80,    // knots  (AFCS default 80 kt)
  alt: 500,   // feet   (AFCS default 500 ft)
  pit: 0,     // pitch  — auto-derived from speed: (120−spd)×3/20
  bnk: 0,     // bank   — driven by HDG button; returns to 0 on release
  tq: 60,     // torque(%) — SIM 모드의 컬렉티브 값. 남는 토크가 상승률이 된다
  crs: 360,
  brg: 0,     // BRG1: bearing to active (TO) WP
  xtk: 0,
  dtw: 0,     // dist to active WP
  wps: [], awp: -1, fwp: -1,
  // Direct To 로 잡은 구간인가 — 참이면 코스를 '현재 위치 → 활성 WP' 로
  // 매 프레임 다시 잡는다. 구간(leg)을 따라가거나 코스를 손으로 정하면 꺼진다.
  dtoLive: false,
  running: false, lastT: null, trail: [],
  vs: 0,   // vertical speed ft/min
};

// bankTarget: goal bank angle; smoothed each frame
let bankTarget = 0;
// 배속(1·2·4·8) — 시뮬 시간이 실시간의 몇 배로 흐르는가. 계산 자체는 그대로다.
let simSpeed = 1;
// 지금 시뮬 시간이 흐르는 빠르기 — 멈춤이면 0 · 날고 있으면 배속(최적화 21 — 계통 · 계기 파일 열 곳에 같은 try 식이 있었다)
function simRate() { return S.running ? (simSpeed || 1) : 0; }
let _simLoopRunning = false;  // guard against double-starting the rAF loop

// ── AFCS Preselects ──
let selSpd  = 80;   // IAS preselect (kt)
let selAlt  = 500;  // ALT preselect (ft) — target for ALT hold mode
let selHht = 50;   // HHT — T/D to H 가 내려가 멈출 호버 높이(전파고도 ft · FCP HHT ▲▼)
let selCrht = 500;  // CRHT preselect (ft) — target for CRHT hold mode
let selHdg  = 360;  // HDG preselect (°, 1-360)
// ── HDG SEL: 선택 헤딩으로 표준선회(360°/2분 = 3°/s)로 선회 ──
// 뱅크각은 속도의 16% (표준선회 근사). 실제 선회율은 비행모델의 조정선회식
// turnRate = g·tan(bank)/V 로 산출되므로 속도에 따라 자동으로 3°/s 부근이 된다.
let hdgSelOn = false;              // HDG SEL(선회) 모드 인게이지
// HDG 선회 방향 래치 — 한 번 돌기 시작하면(+1 오른쪽 · −1 왼쪽) 반대쪽이 더 가까워져도 같은 쪽으로 계속 돈다.
// HDG 마킹(selHdg)을 도는 반대쪽으로 돌리면 풀려 다시 가까운 쪽을 고른다 · 맞추면(포착) 풀린다. 0 = 없음
let hdgTurnDir = 0;
// 조종사가 AFCS 를 손댄 때(ms) — 이 직후(0.6초 안)에 풀린 모드는 스스로 푼 것(경보 없음 · 03-pfd.js 모드 풀림 경보)
let _pilotInT = -1e9;
function afcsCmd() { _pilotInT = performance.now(); }
// ── 상위모드 걸기 조건(흰수리 운용 절차) — IAS 40kt 이상 · HDG 45kt 이상 · ALT 0kt ~ VNE(00-params.js TUNE.afcs) ──
//   걸 때만 따진다(이미 걸린 모드는 속도가 떨어져도 그대로 · 누르면 푼다). 못 걸면 까닭을 알림으로 보이고 아무것도 바꾸지 않는다.
//   ALT 가 잡는 축(Vy 아래 컬렉티브 · Vy 이상 피치)은 14-simmode.js afcsAltPitch.
//   팬더는 제 교범(CDV 155 — 48f-panther-lowcon-op.js plcCdvEnv · IAS 30 · HDG 26kt)을 따르고 고정익(CN-235)은 따지지 않는다.
function afcsIasNow() { return simModeOn && typeof simAirspeed === 'function' ? simAirspeed() : (S.spd || 0); }
function afcsIasMin() { return acFixedWing() || acIs('as565') ? 0 : TUNE.afcs.iasMin; }
function afcsEngageWhy(k) {
  if (acFixedWing()) return '';
  if (acIs('as565')) { try { return typeof plcCdvEnv === 'function' ? plcCdvEnv(k === 'ias' ? 'as' : k) : ''; } catch (e) { _swallow(e); return ''; } }
  const hw = appHookPipe('afcsEngageWhy', '', k); if (hw) return hw;   // 흰수리 ADC 자료 없음 · MC 1 · 2 고장(36l-kuhsys5.js)
  const ias = afcsIasNow(), kt = v => `${Math.round(v)}kt`;
  if (k === 'ias' && ias < TUNE.afcs.iasMin) return `IAS — ${TUNE.afcs.iasMin}kt 이상에서 겁니다(지금 ${kt(ias)})`;
  if (k === 'hdg' && ias < TUNE.afcs.hdgMin) return `HDG — ${TUNE.afcs.hdgMin}kt 이상에서 겁니다(지금 ${kt(ias)})`;
  if (k === 'alt' && typeof simVne === 'function') { const vne = simVne(); if (ias > vne) return `ALT — VNE(${kt(vne)}) 아래에서 겁니다(지금 ${kt(ias)})`; }
  return '';
}
// 걸 수 있으면 true · 못 걸면 까닭을 알리고 false
function afcsEngageOk(k) {
  const why = afcsEngageWhy(k);
  if (why) { try { uiToast(why, 'warn', 2500); } catch (e) { _swallow(e); } return false; }
  return true;
}
// IAS 를 걸 수 없는 속도에서 IAS 노브를 돌리면 — 기준만 고른다고 알린다(4초에 한 번)
let _afcsHintT = -1e9;
function afcsIasLowHint() {
  if (!afcsEngageWhy('ias') || performance.now() - _afcsHintT < 4000) return;
  _afcsHintT = performance.now();
  try { uiToast(`IAS 는 ${TUNE.afcs.iasMin}kt 이상에서 겁니다 — 노브는 기준 속도만 고릅니다(그 아래에서는 조종간 · 4-WAY 전후 트림으로 속도를 냅니다)`, '', 3000); } catch (e) { _swallow(e); }
}
// NAV 가 풀릴 때 롤 축을 넘겨받는다 — 지금 헤딩 유지(HDG). HDG 를 걸 수 없는 속도(45kt 아래)면 날개만 수평으로 두고 HDG 는 걸지 않는다
function afcsHdgRevert() {
  bankTarget = 0;
  selHdg = ((Math.round(hdgInd()) + 359) % 360) + 1;
  if (afcsEngageWhy('hdg')) { hdgSelOn = false; rollApOn = false; return false; }
  hdgSelOn = true; rollApOn = true; return true;
}
// AFCS가 뱅크를 지령할 때의 롤 프로파일 — 각가속도를 제한해 롤인/롤아웃이 부드럽게
// (즉시 뱅크가 서지 않고, 목표 뱅크에 오버슛 없이 사그라들며 들어간다)
let _rollRate = 0;                 // 현재 롤 각속도(°/s)
const ROLL_RATE_MAX = 6;           // AFCS 최대 롤율(°/s)
const ROLL_ACC_MAX  = 8;           // AFCS 롤 각가속도(°/s²)
const HDG_ROLLOUT_DEG = 6;         // 남은 각도가 이 이하면 뱅크를 비례 감소(롤아웃)
function stdRateBank(spd) {        // 표준선회 뱅크각(°) — 속도의 16%, 최대 30°(흰수리 HDG · NAV 22° — 36h 걸이 stdBankMax)
  if (acFixedWing()) return clamp(Math.abs(spd) * 0.16, 2, cn.half ? 12.5 : 25);   // CN-235 AP — 최대 25° · 1/2Ø 면 12.5°(AOM)
  return clamp(Math.abs(spd) * 0.16, 2, appHookPipe('stdBankMax', 30));
}
// ── 방향 기준(MAS): MG(Slaved) / DG ──
// MG — 방향 자이로를 지구 자기장(플럭스 밸브)에 늘 맞춘다: 계기 헤딩 = 실제 기수.
// DG — 자이로만으로 방향을 정한다: 지구 자전 등으로 1시간에 약 6° 씩 어긋나므로
//      조종사가 −/+ 로 1° 씩 맞춘다(자기 나침반과 견주어).
// HSI·HDG 표시·HDG 유지는 계기 헤딩(hdgInd)을 쓰고, 지도·3D·GPS 항법(NAV)은 실제 기수를 쓴다.
// 그래서 DG 오차가 있으면 HDG 로 나는 동안 실제 기수가 그만큼 비껴 간다.
const DG_DRIFT = 6;      // DG 편류(°/h) — 북반구 지구 자전처럼 계기 헤딩이 줄어드는 쪽
let hdgRef = 'MG';       // 'MG' | 'DG'
let dgErr  = 0;          // 계기 헤딩 − 실제 기수(°, MG 이면 0)
function hdgInd() { return normA(S.hdg + dgErr); }
// 리셋·GPS·나침반·FDR 리플레이처럼 기수를 외부에서 직접 바꾸는 경로에서 호출한다.
// 동기화하지 않으면 시뮬레이션으로 돌아오는 순간 AFCS가 옛 HDG bug로 선회해 버린다.
// HDG bug 는 HSI 카드 위에 있으므로 계기 헤딩에 맞춘다.
function syncHdgBug() { selHdg = ((Math.round(hdgInd()) + 359) % 360) + 1; }
let selVS   = 1000; // VS preselect (fpm, magnitude) — used by ALT hold mode
                    // CRHT hold mode ignores this and always converges at 500 fpm
let spdTrend = 0;   // 6-second speed trend (knots, smoothed)
let _spdPrev = 80;  // previous-frame IAS for trend computation
// 내활·외활 볼(slip/skid) — 기체가 느끼는 옆 방향 힘(g, 오른쪽 +). 07-sim.js slipUpdate
let slipBall = 0;
let _slipHdg = null;   // 직전 단계의 기수(요율을 재는 데 쓴다)
let _hdgJump = 0;      // 기체가 돈 것이 아닌 기수 맞춤(HDG 포착 순간 등) — 요율에서 뺀다

// ── AFCS Altitude Hold Modes ──
// altHoldOn : converges S.alt → selAlt  at selVS fpm (pilot-set rate)
// crhtOn    : converges RA(AGL) → selCrht at  500 fpm   (fixed, mutually exclusive with altHoldOn)
// Default: ALT hold engaged on startup, holding the initial 500 ft.
let altHoldOn = false;   // 시작은 꺼짐 — 조종사가 ALT 를 걸 때만 컬렉티브 · 피치 축에 물린다

// BRG needle visibility
let brg1Visible = true;
let brg2Visible = true;

// 지도에 BRG 를 그릴지(선 + 방위·거리 이름표) — 기본은 끔.
// BRG1·BRG2 버튼은 계기의 니들, 이 토글(#1BDP·#2BDP)은 지도 시현이다.
// 지도에 늘 선과 글자가 붙어 있으면 지형·항로를 가린다.
let brg1LblOn = false, brg2LblOn = false;
function toggleBrg1Lbl() {
  brg1LblOn = !brg1LblOn;
  const btn = document.getElementById('brg1-bdp');
  if (btn) btn.classList.toggle('brg1-on', brg1LblOn);
  if (typeof updateBrgLines === 'function') updateBrgLines();
}
function toggleBrg2Lbl() {
  brg2LblOn = !brg2LblOn;
  const btn = document.getElementById('brg2-bdp');
  if (btn) btn.classList.toggle('brg2-on', brg2LblOn);
  if (typeof updateBrgLines === 'function') updateBrgLines();
}
// ── G/S (글라이드 패스 추종) ──────────────────────────────────────
// 무장(armed)해 두면 강하선에 닿는 순간 스스로 붙잡아(captured) 고도를 맡는다.
// 실제 오토파일럿과 같은 순서다 — 아래에서 접근하다 강하선을 만나면 잡는다.
// 잡고 나면 ALT·CRHT 유지는 물러난다(고도를 두 곳에서 몰면 싸운다).
let gsArmed = false, gsOn = false;
function updateGsBtn() {
  const b = document.getElementById('gs-btn');
  if (!b) return;
  b.classList.toggle('on', gsOn);
  b.classList.toggle('armed', gsArmed && !gsOn);
  const want = gsOn ? 'G/S<span class="gs-sub">CAPT</span>'
             : gsArmed ? 'G/S<span class="gs-sub">ARM</span>' : 'G/S';
  if (b.innerHTML !== want) b.innerHTML = want;
}
// SIM 모드(조종간 직접 조종) — 법칙은 14-simmode.js. 선언만 여기 둔다:
// 시뮬 루프(07-sim.js)가 그 파일보다 먼저 실행될 수 있어 TDZ 를 피한다.
let simModeOn = false;
// NR 경고 — 자동회전 비행 RPM 수정표의 띠: 녹 88~110 · 황 84~88/110~114 · 적 84 미만/114 초과(PFD 엔진 계기 · 14-simmode.js)
const NR_HIGH = 110, NR_HIGH_RED = 114, NR_LOW_YEL = 88, NR_LOW_RED = 84;
// SIM 모드의 IAS 상위모드 — 걸면 기수 자세를 선택 속도(selSpd)를 내는 자세로 잡는다
// (14-simmode.js). 평소(SIM 밖)에는 속도가 늘 IAS 로 나므로 쓰지 않는다.
let simIasOn = false;
// SIM 모드의 옆방향 속도(kt · 오른쪽이 +). 저속에서 뱅크를 주면 선회 대신
// 옆으로 미끄러지는 헬기 특성을 담는다(14-simmode.js 가 채운다).
let simLat = 0;

// ── 토크(TQ) ──
// 헬기의 컬렉티브는 '상승률 레버' 가 아니라 '출력 레버' 다. 올린 만큼 토크가
// 오르고, 그 토크가 지금 필요한 만큼보다 남으면 그 차이가 상승률이 된다.
// 그래서 같은 레버 위치라도 뱅크를 주거나 속도가 바뀌면 오르내림이 달라진다.
const TQ_HOVER   = 60;         // 무풍·수평·제자리에서 필요한 토크(%)
const TQ_SPAN    = 45;         // 컬렉티브 끝까지 = ±45%
const TQ_MAX     = 140;        // 계기 최대 눈금 = 컬렉티브 맨 위
// 계기 구간 — 0~100% 녹색(연속 사용) · 100~113% 노랑(주의) · 113~140% 빨강(오버토크)
const TQ_LIMIT   = 100;        // 연속 사용 한계 — 여기까지 녹색
const TQ_RED     = 113;        // 이 위는 빨강 — 오버토크
const TQ_PER_FPM = 55;         // 남는 토크 1% 당 상승률(fpm)
// ── 필요 동력 곡선(U 자) ── 호버 동력 H 를 유도(induced) 몫과 그 밖(형상·꼬리로터·보기)으로 나눈다.
//   유도 몫  = H·PW_IND · (vi/vi0) · n²   — 운동량 이론: 앞으로 날수록 내리흐름이 줄어 덜 든다(ETL).
//                                            선회(하중배수 n = 1/cosφ)에는 추력² 로 는다.
//   그 밖    = H·(1−PW_IND) · n
//   유해 항력 = PW_PAR · V³               — 빨라질수록 세제곱으로 는다(최대 수평속도는 그날의 MTA 가 정한다)
// 기준(H 77%)에서 호버 77% → 70kt 최소 약 48%(호버의 0.62) → 150kt 약 95% → 160kt 약 108%.
const PW_IND  = 0.70;          // 호버 동력 가운데 유도 동력 몫
const PW_VI0  = 25;            // 호버 유도속도(kt, H 77% 기준 — 무게가 늘면 √ 로 는다)
const PW_PAR  = 1.874e-5;      // 유해 동력(% / kt³)
// 흰수리(KUH-1CG)만 — 실제 HUMS 기록에서 맞춘 값(00-params.js TUNE.kuhHums): 위 셋 대신 쓰고, 상승 · 강하 기울기(14-simmode.js)와
//   자세 ↔ 속도 표(01b-state-nav.js PITCH_SPD)도 이것을 쓴다. S-92(흰수리 갈래) · 다른 기종은 종전 값 그대로
//   엔진 토크(TQ1 · TQ2 평균)로 맞췄다. 기준(H 77% · 16,000lb)에서 호버 77% → 66kt 최소 약 44%(호버의 0.58) → 120kt 약 72% → 140kt 약 98% → 150kt 약 114%
//   호버는 교범 PERF 표 × hovOge · hovIge(실기가 표보다 덜 든다 — 00-params.js) — 18,300lb · 해면 · 10°C 에서 OGE 90.5 → 83.5% · IGE 81.5 → 78.2%
const KUH_HUMS = acExact('aw189') ? TUNE.kuhHums : null;
// 실기의 호버 토크(%) — 교범 PERF 표 값에서(흰수리만 HUMS 로 맞춘 비 · 다른 기종은 그대로)
//   SIM(hoverTqRef · hoverPowerTq) · PERF 체공/항속 연료(09h perfExt)가 쓴다 — PERF 화면의 IGE · OGE · MAX GW 는 교범값 그대로
function hovOgeReal(oge) { return KUH_HUMS && Number.isFinite(oge) ? oge * KUH_HUMS.hovOge : oge; }
function hovIgeReal(ige) { return KUH_HUMS && Number.isFinite(ige) ? ige * KUH_HUMS.hovIge : ige; }
// 흰수리 교범 3.2 자동회전 — 레버를 다 내렸을 때의 강하율(fpm)과 활공거리(NM / 1,000ft)
//   V — 대기속도(kt) · tNow — 그 속도에서 지금 수평 비행에 드는 토크(%) — 무게 · 밀도고도 · 경사 · 착빙이 담겨 있다 · wt — 지금 총중량(lb)
//   표(00-params.js TUNE.kuhFlm.auto · glide)는 autoWt lb · 해면 · 15°C 값 — 그 조건의 '수평 비행 토크 ÷ 무게' 대비 지금 값의 비로 옮긴다
//   (표 밖 속도는 끝 값에서 같은 비로 · 흰수리가 아니거나 PERF 를 못 읽으면 null)
let _kuhAutoH = null;
function kuhAutoRod(V, tNow, wt) {
  if (!KUH_HUMS || !(tNow > 0)) return null;
  const F = TUNE.kuhFlm, T = F.auto, vC = clamp(Math.abs(V), T[0][0], T[T.length - 1][0]);
  if (_kuhAutoH === null) { try { _kuhAutoH = hovOgeReal(CDU_PERF.perfHovAtCond(0, 15, F.autoWt).oge); } catch (e) { _swallow(e); return null; } }
  const k = (tNow / Math.max(1000, wt || F.autoWt)) / (tqRequiredAt(vC, 0, _kuhAutoH) / F.autoWt);
  return { rod: tblLerp(T, vC) * k, glide: Math.abs(V) >= F.glide[0][0] ? tblLerp(F.glide, vC) / k : null };
}
// ── Bell 206B-3 성능(단발 · 토크 눈금 100% = 변속기 이륙 한계 · 85% = 연속 한계) ──
// 총중량 3,000lb 표준대기 해면 기준. 호버 IGE 72% · OGE 82% · Vy 52kt · 85% 로 약 115kt · 130kt(VNE) 에 약 100%.
// 남는 토크 1% 당 상승률 24fpm(Vy 에서 100% 로 약 1,300fpm) · 오토로테이션 강하는 흰수리와 같은 셈(38fpm/%).
// 밀도고도 6,000ft 까지는 변속기 한계(100%)로 평평하고, 그 위는 엔진 출력이 1,000ft 마다 3.5% 준다.
// 09-cdu.js 의 PERF 접근자(perfHoverTq · perfMta · perfVy · perfTqForVs …)가 이 값을 쓴다 — 흰수리 성능표는 그대로.
const B206P = acR22() ? TUNE.r22Perf : acExact('md500') ? TUNE.md500Perf : TUNE.b206Perf;   // 값은 00-params.js(R22 는 r22Perf · 500MD 는 md500Perf)
function acB206() { return acIs('b206'); }
// 밀도고도(ft) — 고도 · 그 고도의 기온(°C)
function densityAltFt(altFt, oatC) { return altFt + 120 * (oatC - (15 - 2 * altFt / 1000)); }
const PW_ETL0 = 12, PW_ETL1 = 24;   // 회전익 특성 '속도·TQ 효율' — 이 사이(전이양력 지대)에서 유도 동력이 한꺼번에 준다

// ── 제자리 호버에 필요한 토크 ──
// CDU 의 PERF 화면이 고도·온도·중량으로 뽑아 주는 바로 그 값을 쓴다.
// HOV(호버 파워) = PERF 의 IGE 호버 토크 — 바퀴 높이 10ft 에서 제자리에 서는 토크다.
// 땅에 가까울수록 지면효과로 덜 든다(바퀴 높이 기준):
//   3ft 이하 : HOV − 10%  — 이 토크면 바퀴가 떨어져 3ft 에 선다(그보다 적으면 바퀴가 땅에)
//   5ft      : HOV − 5%
//   10ft     : HOV
//   10ft 위  : HOV → OGE — Cheeseman–Bennett 곡선(igeTqAt) · 로터 지름 + 7ft(흰수리 53 · Bell 40 · R22 32ft) 위는 지면효과가 없다
// 그래서 레버를 HOV−10% 에 두면 3ft, HOV−5% 면 5ft, HOV 면 10ft 에서 호버링한다.
// HOV−20% ~ HOV−10% 는 바퀴가 떨어지기 직전(LIGHT ON WHEELS)이다(simLightOnWheels).
const IGE_FULL_FT = 10;
// [바퀴 높이 ft, HOV 와의 차 %] — 땅(0ft)은 HOV−10 보다 조금 낮게 두어, HOV−10% 면 확실히
// 바퀴가 떨어져 몇 초 안에 3ft 까지 오른다(같게 두면 땅에서 꼭 맞아 뜨지 않는다)
const IGE_CURVE = [[0, -12], [3, -10], [5, -5], [10, 0]];
const LOW_BAND  = [-20, -10];                      // LIGHT ON WHEELS 구간(HOV 와의 차 %)
// HOV(호버 파워, %) — 바퀴 높이 10ft 의 IGE 호버 토크
// 호버 토크 둘 —
//   hoverPowerTq() : 바퀴 높이의 호버 토크(PERF HIGE) — 땅 위 판정(LIGHT ON WHEELS · 이륙 · 바퀴 붙음)에만 쓴다
//   hoverTqRef()   : 지금 높이의 호버 토크(지면효과가 높이에 따라 빠지며 OGE 로) — TQ 계기의 호버 선 · 공중 판정 · 레버 기준
// PERF 호버 토크 { oge, ige } — 실기 값(hovOgeReal · hovIgeReal · IGE 는 그 OGE 를 넘지 않게) · 못 읽으면 null
function hoverTqPair() {
  let p = null;
  try { p = (typeof perfHoverTq === 'function') ? perfHoverTq() : null; } catch (e) { _swallow(e); }
  if (!p || !Number.isFinite(p.oge)) return null;
  const oge = hovOgeReal(p.oge);
  return { oge, ige: Math.min(oge, Number.isFinite(p.ige) ? hovIgeReal(p.ige) : oge) };
}
function hoverPowerTq() {
  const p = hoverTqPair();
  return p ? p.ige : TQ_HOVER;
}
function hoverTqRef() {
  const p = hoverTqPair();
  if (!p) return TQ_HOVER;          // PERF 를 못 읽으면 종전 값
  const ige = p.ige;
  let agl = 1000;
  // 지면효과는 발밑 바닥에서 잰다(함정 위에서는 갑판 — simDeckFt)
  try {
    const g = (typeof simTerrainFt === 'function') ? simTerrainFt() : 0;
    const d = (typeof simDeckFt === 'function') ? simDeckFt() : null;
    agl = S.alt - (d == null ? g : Math.max(g, d));
  }
  catch (e) { agl = S.alt; }
  return igeTqAt(agl, ige, p.oge);
}
// ── 지면효과 곡선 ── 꺾이는 데 없이 이어지게(종전: 10ft · 53ft 에서 기울기가 뚝 바뀌는 꺾은선)
//   10ft 위 : Cheeseman–Bennett — 로터 원판이 땅에서 z 만큼 떠 있으면 유도 동력이 (R/4z)² 만큼 준다.
//             z = 바퀴 높이 + 로터 높이. 10ft 에서 PERF IGE, IGE_NONE(≈ 로터 지름 + 7ft) 에서 OGE 가 되게 맞춘다.
//   10ft 아래: 종전 기준점(0 · 3 · 5 · 10ft)은 그대로 — 그 사이를 단조 3차(PCHIP)로 잇고, 10ft 에서의 기울기는 위 곡선과 같게
// 로터 반지름 · 바퀴(스키드) 위 로터 높이(ft) — 15-heli3d.js 의 H3_SPECS 와 같은 치수
const IGE_ROTOR = { kuh: { r: 23.1, h: 17.9 }, b206: { r: 16.7, h: 9.4 }, r22: { r: 12.6, h: 8.8 }, md500: { r: 13.2, h: 8.6 } };   // 500MD 로터 반지름 13.2ft(지름 8.05m) · 높이 8.6ft
function igeRotor() {
  if (acR22()) return IGE_ROTOR.r22;
  if (acExact('md500')) return IGE_ROTOR.md500;
  return acB206() ? IGE_ROTOR.b206 : IGE_ROTOR.kuh;
}
function igeNoneFt(R = igeRotor()) { return Math.round(2 * R.r + 7); }
function _igeCb(h, R) { const z = Math.max(1, h + R.h); return (R.r / (4 * z)) ** 2; }
// 0(지면효과 없음) ~ 1(10ft 만큼) — 10ft 위에서만 쓴다
function igeFrac(h, R = igeRotor()) {
  const top = igeNoneFt(R); if (h >= top) return 0;
  const a = _igeCb(IGE_FULL_FT, R), b = _igeCb(top, R);
  return clamp((_igeCb(h, R) - b) / (a - b), 0, 1);
}
function igeTqAt(agl, ige, oge, R = igeRotor()) {
  if (agl >= IGE_FULL_FT) return oge - (oge - ige) * igeFrac(agl, R);
  // 10ft 에서의 기울기(%/ft) — 위 곡선과 맞춘다
  const top = igeNoneFt(R), a = _igeCb(IGE_FULL_FT, R), b = _igeCb(top, R);
  const dCb = -2 * R.r * R.r / (16 * (IGE_FULL_FT + R.h) ** 3);          // d(R/4z)²/dh
  const mTop = Math.max(0, (oge - ige) * -dCb / (a - b));
  const c = IGE_CURVE, n = c.length;
  if (agl <= c[0][0]) return ige + c[0][1];
  const d = []; for (let i = 0; i < n - 1; i++) d.push((c[i + 1][1] - c[i][1]) / (c[i + 1][0] - c[i][0]));
  const m = [d[0]];
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] > 0 ? 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]) : 0);
  m.push(Math.min(mTop, 3 * d[n - 2]));                                    // 단조를 지키는 범위에서
  for (let i = 0; i < n - 1; i++) {
    if (agl > c[i + 1][0]) continue;
    const hh = c[i + 1][0] - c[i][0], t = (agl - c[i][0]) / hh, t2 = t * t, t3 = t2 * t;
    const y = (2 * t3 - 3 * t2 + 1) * c[i][1] + (t3 - 2 * t2 + t) * hh * m[i] + (-2 * t3 + 3 * t2) * c[i + 1][1] + (t3 - t2) * hh * m[i + 1];
    return ige + y;
  }
  return ige;
}

// 지금 '수평 비행' 에 필요한 토크(%)
// (SIM 은 대기속도 — 옆걸음과 바람까지 담는다. simAirspeed · 14-simmode.js)
function tqRequired() { if (acFixedWing()) return cnTqRequired(); return tqRequiredAt(simModeOn && typeof simAirspeed === 'function' ? simAirspeed() : S.spd, S.bnk) * (typeof iceTqK === 'function' ? iceTqK() : 1) * (typeof panGearTqK === 'function' ? panGearTqK(S.spd) : 1); }   // 로터 착빙(29-env.js) · 팬더 바퀴 내림 끌림(48c)
// 운동량 이론의 유도속도 비(vi/vi0) — 전진 속도 V(kt), 호버 유도속도 vi0(kt)
function pwViRatio(V, vi0) { const v = V / vi0; return Math.sqrt(Math.sqrt(v ** 4 / 4 + 1) - v * v / 2); }
// 그 '대기속도'·뱅크로 수평 비행할 때 필요한 토크(%) — 계기의 Vy 선도 이것으로 긋는다
//   H — 호버 토크(기본은 지금 높이의 것 · PERF 순항 셈은 그 무게의 OGE 를 넘긴다)
function tqRequiredAt(spd, bnk, H = hoverTqRef()) {
  const V = Math.abs(spd);
  const n = 1 / Math.cos(Math.min(60, Math.abs(bnk)) * D2R);
  const b2 = acB206();
  const K = KUH_HUMS, ind = K ? K.ind : PW_IND;
  let r = b2 ? pwViRatio(V, B206P.vi0 * Math.sqrt(Math.max(0.3, H / B206P.hovOge)))
             : pwViRatio(V, (K ? K.vi0 : PW_VI0) * Math.sqrt(Math.max(0.3, H / 77)));
  // 회전익 특성 '속도·TQ 효율' — 전이양력(ETL)은 12~24kt 에서 한꺼번에 나타난다(그 아래는 호버와 같다)
  if ((typeof rcOn === 'function') && simModeOn && rcOn('spdTq'))
    r = 1 + (r - 1) * clamp((V - PW_ETL0) / (PW_ETL1 - PW_ETL0), 0, 1);
  return H * (ind * r * n * n + (1 - ind) * n) + (b2 ? B206P.par : K ? K.par : PW_PAR) * V * V * V;
}
// 그날의 MTA(최대 가용 토크, %) — CDU PERF 의 MTA(30)(09-cdu.js perfMta).
// PERF 의 고도·온도를 기준으로 지금 고도에서 셈한다. PERF 를 못 읽으면 계기 끝.
// 블리드 공기를 쓰는 장치가 켜지면 가용 토크(MTA)가 준다 — 상부 콘솔(17-upper.js)
//   ECS HEATER(모드 노브 HEAT) — #1 · #2 엔진 모두 4% 씩 → 계기 MTA −4%
//   ENG ANTI ICE NO1/NO2 — 켠 엔진마다 그 엔진에서 14% → 둘 다 켜면 −14%, 하나면 −7%(두 엔진 평균)
const MTA_HEAT_PCT = 4, MTA_ENG_AI_PCT = 14;
// ENG ANTI ICE 가 블리드를 쓰는가 — 스위치 ON 이고 FADEC 가 끊지 않았을 때(36h 흰수리 — 공중 외기 15°C 초과 · T1 13°C 이상이면 자동 차단)
function engAiOn(n) { return ovhdGet('engAi' + n) === 'ON' && !appHookPipe('engAiCut', false, n); }
function mtaBleedPenalty() {
  let p = 0;
  try {
    if (typeof ovhdGet !== 'function') return 0;
    if (ovhdGet('ecsMode') === 'HEAT') p += MTA_HEAT_PCT;
    const ai = (engAiOn(1) ? 1 : 0) + (engAiOn(2) ? 1 : 0);
    p += MTA_ENG_AI_PCT * ai / 2;
  } catch (e) { _swallow(e); }
  return p;
}
function mtaNow(altFt = S.alt) {
  let v = null;
  try { v = (typeof perfMta === 'function') ? perfMta(altFt) : null; } catch (e) { _swallow(e); }
  // 흰수리 ATF/ETF 토크 계수(CDU PERF Config — 36e-kuhflm.js) — 엔진이 낡아 낼 수 있는 토크가 준 비
  let tr = 1; try { if (typeof kuhTqRatioNow === 'function') tr = kuhTqRatioNow(); } catch (e) { _swallow(e); }
  const base = Number.isFinite(v) ? Math.min(TQ_MAX, v * tr) : TQ_MAX;
  return Math.max(0, base - mtaBleedPenalty());
}
// Vy 로 수평 비행할 때 필요한 토크(%) — 이 선과 MTA 선 사이가 그날 오를 수 있는 여유다
function tqAtVy() {
  let vy = null;
  try { vy = (typeof perfVy === 'function') ? perfVy() : null; } catch (e) { _swallow(e); }
  return Number.isFinite(vy) ? tqRequiredAt(vy, 0) : null;
}
// 계기에 보일 토크. SIM 모드에서는 실제 레버 값, 평소에는 지금 비행 상태에서
// 들 법한 값을 거꾸로 셈해 보여 준다(계기가 비어 보이지 않게).
// 걸이 'tqShown' — 강평 3D 다시 보기는 기록한 토크를 내놓는다(28-debrief.js)
function tqShown() { return appHookPipe('tqShown', _tqNow()); }
function _tqNow() {
  if (simModeOn) return (typeof simEng !== 'undefined' && simEng === 1) ? S.tq * 2 : S.tq;   // OEI — 남은 엔진 하나의 토크
  let add = (S.vs || 0) / TQ_PER_FPM;
  try { if (typeof perfTqForVs === 'function') add = perfTqForVs(S.vs || 0); } catch (e) { _swallow(e); }
  return clamp(tqRequired() + add, 0, TQ_MAX);
}
// 계기 한계 — 기본 100(연속) · 113(빨강) · 눈금 140, Bell 206 85(연속) · 100(빨강)
//   걸이 'tqLim' — 흰수리는 교범 띠(36f-kuhlim.js: AEO 70 KIAS 위 >100 빨강 · 아래 100~114 노랑 · OEI 145/165 · 훈련 127/145 · 한 엔진 눈금 180)
function _tqLims() {
  if (acB206()) return { cont: B206P.tqCont, red: B206P.mtaMax, max: TQ_MAX };
  let red = TQ_RED;
  try { if (simModeOn && typeof simEng !== 'undefined' && simEng === 1 && typeof simOeiTqLim === 'function') red = Math.max(TQ_RED, simOeiTqLim()); } catch (e) { _swallow(e); }   // OEI — 그 정격까지
  return appHookPipe('tqLim', { cont: TQ_LIMIT, red, max: TQ_MAX });
}
function tqLimitCont() { return _tqLims().cont; }
function tqLimitRed()  { return _tqLims().red; }
function tqScaleMax()  { return _tqLims().max || TQ_MAX; }
function tqOver() { return tqShown() > tqLimitRed(); }
// 지금 토크가 든 구간 — 'green' · 'yellow' · 'red'
function tqBand(v = tqShown()) { return v > tqLimitRed() ? 'red' : v > tqLimitCont() ? 'yellow' : 'green'; }

function toggleGs() {
  if (gsArmed || gsOn) { gsArmed = false; gsOn = false; gsAutoLatch(); }
  else {
    gsArmed = true; _gsLatch = false;
    // 이미 강하선 위에 있으면 곧바로 잡는다
    const g = gsDeviation();
    if (g && Math.abs(g.dev) < 0.15) { gsOn = true; gsArmed = false; }
  }
  updateGsBtn();
}
// ── G/S 자동 ── G/S 버튼은 없다. ILS(강하선이 있는 LOC)를 지금 NAV 소스로 맞추면 스스로 무장하고,
// 강하각에 맞는 순간(편차 0.15° 안) 붙잡는다. 조종사가 ALT·CRHT·T/D to H·G/A 를 걸어 놓으면
// 그 강하선에서 벗어날 때(편차 0.3° 밖)까지 다시 잡지 않는다 — 놓자마자 도로 붙잡지 않게.
let _gsLatch = false;
function gsAutoLatch() { _gsLatch = true; }
// 매 프레임 — 무장 상태에서 강하선에 닿았는지 본다.
// 위에서 내려오다 만나는 경우가 대부분이므로 '편차가 0 에 가까워졌을 때' 잡는다.
function gsCaptureCheck() {
  const g = gsDeviation();
  if (gsOn) {
    // 신호를 잃으면(멀어짐·안테나 뒤로 지나감) 놓는다 · 조종사가 다른 고도 모드를 걸면 물러난다
    if (!g) { gsOn = false; updateGsBtn(); }
    else if (altHoldOn || crhtOn || (typeof tdOn !== 'undefined' && tdOn) || (typeof gaOn !== 'undefined' && gaOn)) {
      gsOn = false; gsAutoLatch(); updateGsBtn();
    }
    return;
  }
  // 자동 무장 — ILS 를 맞춰 강하선 신호가 들어오면
  if (!g) { if (gsArmed) { gsArmed = false; updateGsBtn(); } _gsLatch = false; return; }
  if (_gsLatch) { if (Math.abs(g.dev) > 0.3) _gsLatch = false; else return; }
  if (!gsArmed) { gsArmed = true; updateGsBtn(); }
  if (Math.abs(g.dev) < 0.15) {
    // 아래로 내려가는 G/A·T/D to H 중에는 잡지 않는다(조종사가 고른 길이 우선)
    if ((typeof gaOn !== 'undefined' && gaOn) || (typeof tdOn !== 'undefined' && tdOn)) return;
    gsOn = true; gsArmed = false;
    if (altHoldOn || crhtOn) { altHoldOn = false; crhtOn = false; try { updateHoverBtns(); } catch (e) { _swallow(e); } }
    try { if (typeof vsModeOn !== 'undefined') vsModeOn = false; } catch (e) { _swallow(e); }
    updateGsBtn();
  }
}

// ── SUSP (시퀀싱 보류) ────────────────────────────────────────────
// 켜져 있으면 활성 웨이포인트를 지나도 다음으로 넘어가지 않고, 그 구간의
// 코스를 계속 따라간다. 마지막 지점이어도 NAV 가 풀리지 않는다.
// 홀딩이 걸려 있으면 저절로 켜진 것으로 본다(홀딩 자체가 그 자리를 도는 일이다).
// 실제 FMS 의 SUSP 와 같은 뜻이다 — 홀딩·미스드어프로치에서 켜지고, 조종사가
// 눌러서 풀면 다음 절차로 넘어간다.
let suspOn = false;
function navSuspAuto() { return !!(typeof holdOn !== 'undefined' && holdOn); }
function navSuspended() { return suspOn || navSuspAuto(); }
// PFD 소프트키의 OBS 칸이 SUSP 로 바뀌는 때 — 다음 지점으로 넘어갈지 정해야 하는 자리(FCP 의 SUSP 버튼은 없앴다)
//   · 이미 보류 중(손으로 켬 · 홀딩으로 저절로)
//   · NAV(FMS)로 날며 활성 지점에 홀딩이 걸려 있다(홀딩 · 오비트처럼 그 자리를 돌 곳)
//   · NAV(FMS)로 날며 활성 지점이 비행계획의 마지막 — 계기접근 끝(MAPt)에서 미스드어프로치로 이어 갈지
function suspSoftkey() {
  if (navSuspended()) return true;
  if (!navApOn || navSrc !== 'FMS' || obsOn) return false;
  const wp = (S.awp >= 0 && S.awp < S.wps.length) ? S.wps[S.awp] : null;
  if (!wp) return false;
  return !!wp.hold || S.awp === S.wps.length - 1;
}
function updateSuspBtn() {
  try { if (typeof pfdSkRender === 'function') pfdSkRender(); } catch (e) { _swallow(e); }
  const b = document.getElementById('susp-btn');
  if (!b) return;
  const auto = navSuspAuto() && !suspOn;
  b.classList.toggle('auto', auto);
  b.classList.toggle('on', suspOn);
  // 글자는 늘 'On' — 켜졌는지는 AP 의 NAV 버튼처럼 색으로 보인다(녹색).
  // 저절로 걸린 경우에만 '자동' 을 덧붙인다.
  const want = auto ? 'On<span class="susp-auto">자동</span>' : 'On';
  if (b.innerHTML !== want) b.innerHTML = want;
}
function toggleSusp() {
  const wasHold = navSuspAuto();
  if (wasHold) {
    // 홀딩으로 저절로 걸린 상태에서 누르면 '그만하고 다음으로' 다.
    // 그 지점을 기억해 두지 않으면 매 프레임 다시 홀딩이 걸린다.
    if (S.awp >= 0 && S.awp < S.wps.length) _holdDoneWp = S.wps[S.awp];
    try { holdExit(); } catch(e) { _swallow(e); }
    suspOn = false;
  } else {
    suspOn = !suspOn;
  }
  // 풀고 나면 다음 지점으로 넘긴다.
  // 시퀀싱은 '지점에 다가갈 때' 일어나므로, 홀딩 패턴 안이나 지나친 자리에서는
  // 저절로 넘어가지 않는다 — 그대로 두면 옛 코스를 따라 하염없이 멀어진다.
  //   · 홀딩을 그만둔 경우: 그 픽스는 이미 볼일이 끝났으니 곧장 다음 지점으로.
  //   · 손으로 걸어 둔 경우: 아직 지점 앞이면 그대로 두고, 지나쳤을 때만 넘긴다.
  if (!navSuspended() && S.awp >= 0 && S.awp + 1 < S.wps.length) {
    let go = wasHold;
    if (!go) {
      const wp = S.wps[S.awp];
      go = Math.abs(normAS(bearing(S.lat, S.lon, wp.lat, wp.lon) - S.hdg)) > 90;
    }
    if (go) { try { selectWP(S.awp + 1); } catch(e) { _swallow(e); } }
  }
  updateSuspBtn();
  try { updateNav(); } catch(e) { _swallow(e); }
}

// ── BRG 바늘의 국(소프트키 PFD Settings → Bearing1 · Bearing2) ── OFF → NAV1 → NAV2 → FMS
// null 이면 처음 그대로(BRG1 은 튜닝된 VOR/ILS 를 스스로, BRG2 는 FMS 활성 지점)
let brg1Src = null, brg2Src = null;
function brgTarget(n) {
  if (!(n === 1 ? brg1Visible : brg2Visible)) return null;
  const src = (n === 1 ? brg1Src : brg2Src) || (n === 1 ? 'AUTO' : 'FMS');
  if (src === 'AUTO') return brg1Station();
  if (src === 'FMS') {
    const wp = (S.awp >= 0 && S.awp < S.wps.length) ? S.wps[S.awp] : null;
    return wp ? { lat: wp.lat, lon: wp.lon, id: wp.ident, src: 'FMS', elev: 0 } : null;
  }
  const r = navRadios[src];
  return (r && r.lat != null && r.lon != null) ? { lat: r.lat, lon: r.lon, id: r.id, src, elev: r.elev || 0 } : null;
}
function brgSrcLabel(n) {
  if (!(n === 1 ? brg1Visible : brg2Visible)) return 'OFF';
  const src = n === 1 ? brg1Src : brg2Src;
  if (src) return src;
  if (n === 2) return 'FMS';
  const st = brg1Station(); return st ? st.src : 'NAV1';
}
function brgSrcCycle(n) {
  const order = ['OFF', 'NAV1', 'NAV2', 'FMS'];
  const next = order[(order.indexOf(brgSrcLabel(n)) + 1) % order.length];
  const vis = next !== 'OFF';
  // 지도 BRG 선·방위·거리(옛 #1BDP · #2BDP)도 소프트키로 고른 국을 따른다 — 처음(고르기 전)은 지도에 없음, OFF 면 없음
  if (n === 1) { brg1Src = vis ? next : brg1Src; brg1LblOn = vis; if (brg1Visible !== vis) toggleBrg1(); }
  else { brg2Src = vis ? next : brg2Src; brg2LblOn = vis; if (brg2Visible !== vis) toggleBrg2(); }
  if (typeof updateBrgLines === 'function') updateBrgLines();
  try { drawPFD(); } catch (e) { _swallow(e); }
}
function toggleBrg1() {
  brg1Visible = !brg1Visible;
  const btn = document.getElementById('brg1-tog');   // FCP 버튼은 없앴다(소프트키 Bearing1) — 있으면만
  if (btn) btn.classList.toggle('brg1-on', brg1Visible);
  if (typeof updateBrgLines === 'function') updateBrgLines();   // 지도 BRG 라인 즉시 반영
}
function toggleBrg2() {
  brg2Visible = !brg2Visible;
  const btn = document.getElementById('brg2-tog');
  if (btn) btn.classList.toggle('brg2-on', brg2Visible);
  if (typeof updateBrgLines === 'function') updateBrgLines();
}

// ── Hover Page / GSPD mode ──
// Helicopter-style hover/low-speed mode. Hover Page restyles the HSI;
// GSPD enables a body-frame ground-speed controller that converges
// actual lateral/forward GPS speed toward the reference at 80/15 kt/s.
let hoverPageOn = false;
let gspdOn      = false;
let crhtOn      = false;   // Cruise Hold Trim — 4th axis engagement flag (shown on FMA)
// Coast state: body-frame motion is preserved after disengage when the
// velocity has components the base motion model can't represent (any
// lateral, or aft / negative forward). Convergence is off; body
// velocity stays constant until the next engagement.
let gspdCoasting = false;
// Body-frame ground speeds (kt). lat: + = right of nose, - = left.
// fwd: + = forward, - = aft.
let gspdActLat = 0, gspdActFwd = 0;
// References (null = "--" display before GSPD engaged)
let gspdRefLat = null, gspdRefFwd = null;
const GSPD_RATE = 80 / 15; // kt/sec — 80kt → 0 in 15s at high speed
// Speed-dependent slew rate so the last few kt arrive smoothly at ~1 kt/sec.
// |actual| ≤ 5 → 1 kt/s; |actual| ≥ 15 → GSPD_RATE; linear in between.
const GSPD_RATE_SLOW = 1.0;
const GSPD_BAND_SLOW = 5;
const GSPD_BAND_FAST = 15;
function gspdSlewRate(actual) {
  const a = Math.abs(actual);
  if (a <= GSPD_BAND_SLOW) return GSPD_RATE_SLOW;
  if (a >= GSPD_BAND_FAST) return GSPD_RATE;
  return GSPD_RATE_SLOW + (a - GSPD_BAND_SLOW) / (GSPD_BAND_FAST - GSPD_BAND_SLOW) * (GSPD_RATE - GSPD_RATE_SLOW);
}
// Reference speed limits (kt)
const REF_LAT_MAX =  20;   // ±20 lateral
const REF_FWD_MAX =  50;   // +50 forward
const REF_FWD_MIN = -10;   // -10 aft
const clampLat = v => clamp(v, -REF_LAT_MAX, REF_LAT_MAX);
const clampFwd = v => clamp(v, REF_FWD_MIN, REF_FWD_MAX);

function hoverEligible() { return S.spd < 80; }

// GSPD 가 켜지면 뱅크가 기수를 바꾸지 않으므로(요는 ANTI-TORQUE PEDAL 전용)
// NAV·OBS 오토파일럿은 지령을 내려도 기체를 돌리지 못한다. 버튼은 켜진 채
// 두되(GSPD 를 끄면 그대로 이어서 동작) 조향 불가 상태임을 눈에 보이게 한다.
function updateApInhibit() {
  const inh = !!(typeof gspdOn !== 'undefined' && (gspdOn || gspdCoasting));
  [['nav-ap-btn', 'NAV'], ['obs-btn', 'OBS'], ['fks-navd', 'NAVD CPL'], ['icpt-btn', '인터셉트 각도']].forEach(([id, nm]) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle('ap-inh', inh);
    const tt = inh ? `${nm} — GSPD 작동 중에는 조향되지 않습니다 (요 조작은 ANTI-TORQUE PEDAL)` : '';
    if (el.title !== tt) el.title = tt;   // 같은 값을 다시 쓰지 않는다(📱 기기 분리가 바뀜으로 보고 매 박자 화면을 다시 쟀다)
  });
}

function updateHoverBtns() {
  const hb  = document.getElementById('hover-btn');
  const gb  = document.getElementById('gspd-btn');
  const cb  = document.getElementById('crht-btn');
  const ahb = document.getElementById('alt-hold-btn');
  // ALT hold button
  if (ahb) ahb.classList.toggle('on', altHoldOn);
  // HOVER PAGE: pressable when below 80kt OR already on (so user can turn off) — FCP 버튼은 없앴고 소프트키 Hover Display 가 따른다
  if (hb) { hb.disabled = !(hoverEligible() || hoverPageOn); hb.classList.toggle('on', hoverPageOn); }
  // GSPD: always enabled (mode-independent of HOVER PAGE)
  if (gb) { gb.disabled = false; gb.classList.toggle('on', gspdOn); }
  updateApInhibit();
  // CRHT: always enabled
  if (cb) cb.classList.toggle('on', crhtOn);
  // Trim cells: always active — F/A adjusts speed in normal flight, L/R applies bank roll
  ['trim-l','trim-r','trim-fwd','trim-aft'].forEach(id => {
    const e = document.getElementById(id);
    if (e && e.classList.contains('disabled')) e.classList.remove('disabled');
  });
  const ft = document.getElementById('force-trim-btn');
  if (ft) {
    ft.classList.toggle('disabled', !gspdOn);
    ft.classList.toggle('active', gspdOn);
  }
  // GSPD(호버) 중에는 HDG 화살표를 기수와 분리 — 요 조작은 ANTI-TORQUE PEDAL 전용
  ['hdg-dn','hdg-up'].forEach(id => {
    const e = document.getElementById(id);
    if (e) { if (e.disabled !== gspdOn) e.disabled = gspdOn; domSet(e, 'opacity', gspdOn ? '0.3' : '1'); }   // 프레임마다 불린다 — 같은 값이면 쓰지 않는다(효율 13)
  });
}

function toggleHoverPage() {
  if (acFixedWing()) { uiToast('고정익(CN-235)에는 HOVER 화면이 없습니다', 'warn'); return; }
  if (!hoverPageOn && !hoverEligible()) return;
  hoverPageOn = !hoverPageOn;
  if (hoverPageOn) {
    // Seed actuals from controlled body-frame intent (S.spd along heading).
    // Wind drift is intentionally excluded from the Actual readout so that
    // LAT only reflects what GSPD is commanding, not transient wind.
    gspdActLat = 0;
    gspdActFwd = S.spd;
    // Refs default to null only if GSPD isn't currently driving them
    if (!gspdOn) {
      gspdRefLat = null;
      gspdRefFwd = null;
    }
  }
  // Off-branch: keep GSPD state intact (independent modes)
  updateHoverBtns();
}

function toggleGspd() {
  if (acFixedWing() && !gspdOn) { uiToast('고정익(CN-235)에는 GSPD(호버 지상속도)가 없습니다', 'warn'); return; }
  afcsCmd();
  gspdOn = !gspdOn;
  if (gspdOn) {
    // Engage. Seed actuals from controlled body-frame intent (no wind drift)
    // unless we are emerging from a coast — in that case the actuals are
    // already the truth-of-record for body-frame motion. ASE-on engagement
    // snaps the controlled state to (0, S.spd); the GSPD slew loop then
    // decelerates from there to refs=(0,0).
    if (!gspdCoasting) {
      // SIM 모드는 옆걸음도 이어 받는다. GSPD 는 땅에 대한 속도라, 대기속도에서 바람 몫을 뺀다
      const w = (simModeOn && typeof simWindRel === 'function') ? simWindRel(!_simOnGnd) : { fwd: 0, lat: 0 };
      gspdActLat = simModeOn ? simLat - w.lat : 0;
      gspdActFwd = S.spd - w.fwd;
    }
    simIasOn = false;   // SIM 의 IAS 도 기수 자세를 쓰는 모드다 — GSPD 가 넘겨 받는다
    try { iasNsOn = false; } catch (e) { _swallow(e); }   // SIM 밖(AFCS 비행)의 IAS 도 — 풀 때 저절로 다시 물리지 않는다
    // References default to 0,0; the slew loop will decelerate.
    gspdRefLat = 0;
    gspdRefFwd = 0;
    gspdCoasting = false;
  } else {
    // Disengage. The base model can only represent positive forward TAS.
    // - Pure forward (or zero): hand off cleanly via S.spd.
    // - Any lateral or any aft component: enter coasting. Body-frame
    //   integration keeps running at constant velocity until the next
    //   engagement, so the lateral/aft case decelerates gradually on
    //   re-engage exactly like the forward-only case (which survives a
    //   disengage via the base model).
    if (simModeOn) {
      // SIM 모드는 옆·뒤로 가는 것도 그대로 몬다 — 타력 비행 없이 바로 넘겨 받고,
      // 트림을 지금 속도에 맞춰 둬 조종간을 가운데 두면 그 속도로 계속 난다.
      const w = (typeof simWindRel === 'function') ? simWindRel(!_simOnGnd) : { fwd: 0, lat: 0 };   // 땅 → 대기속도
      S.spd = gspdActFwd + w.fwd; simLat = gspdActLat + w.lat; gspdCoasting = false;
      try { simTrimHoldSpeed(); } catch (e) { _swallow(e); }
    } else if (Math.abs(gspdActLat) > 0.5 || gspdActFwd < 0) {
      gspdCoasting = true;
    } else {
      S.spd = Math.max(0, gspdActFwd);
      gspdCoasting = false;
    }
    S.pit = pitchFromSpd(S.spd);   // 해제 시 속도 기준 자세 복원
    gspdRefLat = null;
    gspdRefFwd = null;
  }
  updateHoverBtns();
  try { updateApInhibit(); } catch(e) { _swallow(e); }
}

// ══ 기압 고도계 — 계기 고도 = BARO(조종사가 맞춘 기압 _qnhHpa)로 읽은 높이 · 그 지역 실제 기압은 _qnhAct(가까운 공항 METAR QNH) ══
//   S.alt 는 참고도(MSL — 지형 · 전파고도 · 3D 가 쓴다). 고도계(PFD 테이프 · 아날로그 · ISI)는 altInd() — BARO 가 실제 QNH 와 같으면
//   참고도 그대로(활주로 위면 그 공항 표고) · BARO 를 1hPa 올리면 약 27ft 높게 · STD(1013.25)면 기압고도(pressAltFt).
//   AFCS 기준 고도(selAlt · ALT.A)도 계기 고도다 — 비행은 altTrue(selAlt) 로 간다. ISA: p = QNH·(1 − h/H)^(1/k) 를 BARO 로 읽은 높이.
const ISA_H_FT = 145366.45, ISA_K = 0.190284, QNH_ISA = 1013.25;
let baroManual = false;   // 조종사가 BARO 를 돌렸나 — 돌렸으면 METAR 가 BARO 를 덮지 않는다(시작 자리를 새로 고르면 풀린다)
function _hpaOr(v) { return Number.isFinite(v) && v > 0 ? v : QNH_ISA; }
function baroHpa() { return _hpaOr(window._qnhHpa); }
function qnhActHpa() { return _hpaOr(window._qnhAct); }
function altInd(h = S.alt, set = baroHpa(), act = qnhActHpa()) {
  h = Number.isFinite(h) ? h : 0;
  return set === act ? h : ISA_H_FT * (1 - Math.pow(act / set, ISA_K) * (1 - h / ISA_H_FT));
}
function altTrue(hi, set = baroHpa(), act = qnhActHpa()) {
  hi = Number.isFinite(hi) ? hi : 0;
  return set === act ? hi : ISA_H_FT * (1 - (1 - hi / ISA_H_FT) / Math.pow(act / set, ISA_K));
}
function pressAltFt(h = S.alt) { return altInd(h, QNH_ISA); }   // 기압고도(STD) — 성능 · 트랜스폰더 Mode C
// 조종사가 BARO 를 돌린 뒤(FCP · 노브 · STD) — 실제 QNH 와 같게 맞췄으면 다시 METAR 를 따라가고, 다르면 METAR 가 덮지 않는다
function baroPilotSet() { baroManual = Math.abs(baroHpa() - qnhActHpa()) > 0.01; }
appHook('startStateApply', () => { baroManual = false; });   // 새 시작 자리 — METAR 가 다시 BARO 를 맞춘다

// ══ VS · ALT.A(고도 선택) — 실기 FCP 처럼: 노브는 미리 고르기만 하고, 누르면(PUSH) 건다 ══
//   VS  : 노브로 승강률(부호 있는 ±3,000fpm — 시계 + 상승 · 반시계 − 강하)을 고르고 누르면 그 승강률로 계속 오르내린다(VS 녹색).
//         다시 누르면 푼다(ALT.A 로 가는 중이면 ALT 무장만 거두고 VS 로). 걸린 동안 노브 · 컬렉티브 COLL TRIM 으로 승강률을 고친다.
//   ALT.A: 노브로 목표 고도를 고르는 동안은 아무 일도 없다. 누르면 VS 가 목표 쪽으로(크기는 지금 VS · 없으면 1,000fpm) 녹색으로 걸리고
//         FMA 의 VS 옆에 ALT 가 흰색으로 무장된다. 목표 1,000ft 전에 '삐'(1초) · 300ft 전에 VS 가 사라지고 ALT 가 걸려 목표에 수렴한다.
//         ALT 가 걸린 뒤 COLL TRIM 은 ALT 기준 고도를 옮긴다(10ft 씩).
let altaSel = null, altArmed = false, _altaAlerted = false;
const ALTA_CAP_FT = 300, ALTA_ALERT_FT = 1000, ALTA_VS_DEF = 1000;
function altaSelGet() { if (altaSel === null) altaSel = Math.round(altInd() / 100) * 100; return altaSel; }
function _vsOn(v) { try { vsModeOn = !!v; } catch (e) { /* 14-simmode 앞 */ } }
function _vsIsOn() { try { return !!vsModeOn; } catch (e) { return false; } }
function _vertOff() { try { gaOn = false; tdOn = false; } catch (e) { /* 14-simmode 앞 */ } }
function _vertSync() { try { updateGaBtn(); } catch (e) { /* 14-simmode 앞 */ } try { updateHoverBtns(); } catch (e) { /* 그만 */ } }
// ALT.A PUSH — 목표가 300ft 안이면 곧바로 ALT, 아니면 VS(목표 쪽) + ALT 무장
function altaPush() {
  afcsCmd();
  const tgt = altaSelGet(), d = tgt - altInd();
  _vertOff(); crhtOn = false; hhtOn = false;
  if (Math.abs(d) <= ALTA_CAP_FT) { altArmed = false; _vsOn(false); selAlt = tgt; altHoldOn = true; }
  else {
    const r = Math.abs(selVS) >= 100 ? Math.abs(selVS) : ALTA_VS_DEF;
    selVS = Math.sign(d) * r; altHoldOn = false; _vsOn(true); altArmed = true;
    _altaAlerted = Math.abs(d) <= ALTA_ALERT_FT;   // 이미 1,000ft 안이면 알림은 건너뛴다
    try { if (typeof fdrNote === 'function') fdrNote(`ALT.A ${tgt}ft — VS ${selVS > 0 ? '+' : ''}${selVS} · ALT 무장`); } catch (e) { _swallow(e); }
  }
  _vertSync();
}
// VS PUSH — 고른 승강률로 건다 · 걸려 있으면 푼다(ALT 무장도 거둔다)
function vsPush() {
  afcsCmd();
  if (_vsIsOn() && altArmed) { altArmed = false; _vertSync(); return; }   // ALT.A 중 — VS 만 남긴다(지금 승강률 그대로 · ALT 무장은 거둔다)
  if (_vsIsOn()) { _vsOn(false); altArmed = false; if (typeof simModeOn !== 'undefined' && !simModeOn) S.vs = 0; _vertSync(); return; }
  _vertOff(); altHoldOn = false; crhtOn = false; hhtOn = false; altArmed = false; _vsOn(true);
  try { if (typeof fdrNote === 'function') fdrNote(`VS ${selVS > 0 ? '+' : ''}${Math.round(selVS)}fpm`); } catch (e) { _swallow(e); }
  _vertSync();
}
// 컬렉티브 COLL TRIM(누르는 동안 되풀이) — VS 면 승강률 ±100 · ALT 면 기준 고도 ±10ft · CRHT 면 기준 높이 ±10ft · 아무것도 없으면 승강(절차 훈련)
function collTrimStep(dir) {
  // 걸이 'trimBlock' — 컬렉티브 트림 스위치가 꺼져 있다(S-92 TRIM COLL — 63g-s92afcs.js)
  { const tb = appHookPipe('trimBlock', '', 'coll'); if (tb) { uiToast(tb, 'warn', 2000); return; } }
  afcsCmd();
  if (appHookPipe('sarColl', false, dir)) return;   // 걸이 'sarColl' — SAR 모드(S-92 HVR RA · DPT 상승률 — 63h-s92sar.js)
  const g = (() => { try { return gaOn; } catch (e) { return false; } })();
  if (_vsIsOn() && !g) selVS = clamp(selVS + 100 * dir, -3000, 3000);
  else if (altHoldOn) selAlt = clamp(Math.round(selAlt) + 10 * dir, 0, 45000);
  else if (crhtOn && hhtOn) selHht = clamp(Math.round(selHht) + 10 * dir, 20, 1000);   // HHT — 호버 높이
  else if (crhtOn) selCrht = clamp(Math.round(selCrht) + 10 * dir, 0, 45000);
  else if (typeof applyDelta === 'function') { _collTrimNoMode = true; try { applyDelta('vs', 100 * dir); } finally { _collTrimNoMode = false; } }
}
// 목표 1,000ft 전 알림(1초 '삐')
function altAlertTone() {
  appBeep([[1000, 0, 1.0]], { vol: 0.09, ramp: 0.02 });
}
let altAlertCount = 0;
// 한 걸음 — 1,000ft 전 알림 · 300ft 전 VS → ALT(무장이 걸린다)
function altaStep() {
  if (!altArmed) return;
  if (!_vsIsOn()) { altArmed = false; return; }       // VS 가 풀렸으면(G/A · ALT · CRHT · 모두 해제) 무장도 거둔다
  const d = altaSelGet() - altInd();
  if (!_altaAlerted && Math.abs(d) <= ALTA_ALERT_FT) { _altaAlerted = true; altAlertCount++; altAlertTone(); try { if (typeof fdrNote === 'function') fdrNote(`ALT.A — 목표 ${altaSel}ft 1,000ft 전`); } catch (e) { _swallow(e); } }
  if (Math.abs(d) <= ALTA_CAP_FT) {
    altArmed = false; _vsOn(false); selAlt = altaSel; altHoldOn = true; crhtOn = false;
    try { if (typeof fdrNote === 'function') fdrNote(`ALT.A — ALT ${altaSel}ft 포착(300ft 전)`); } catch (e) { _swallow(e); }
    _vertSync();
  }
}
setInterval(() => { try { altaStep(); } catch (e) { _swallow(e); } }, 100);
// ══ UPLIM · DH — 고도 경고(상한 · 하한) ══
//   노브로 경계 고도를 고르고(0 아래로 돌리면 OFF) · 누르면 기준을 RA(전파고도) ⇄ BARO(기압고도)로 바꾼다.
//   UPLIM: 그 고도 위로 올라서면 알림음 두 번 + PFD 메시지 UPLIM(황) · DH: 그 아래로 내려가면 알림음 + LOW ALTITUDE(적 · 음성 MINIMUMS)
//   (경계에서 30ft 돌아와야 다시 울린다)
const altLim = { up: { v: 0, src: 'BARO', over: false }, dh: { v: 0, src: 'RA', over: false } };
const ALTLIM_HYS = 30;
function _altLimNow(src) { return src === 'RA' ? (typeof radarAltFt === 'function' ? radarAltFt() : S.alt) : altInd(); }
function altLimStep(k, d) {
  const L = altLim[k]; if (!L) return;
  const st = L.src === 'RA' ? 10 : 100;
  if (!(L.v > 0) && d > 0) L.v = Math.max(st, Math.round(_altLimNow(L.src) / st) * st);   // 처음 켤 때는 지금 고도 언저리에서
  else L.v = clamp(Math.round(L.v / st) * st + d * st, 0, 45000);
  L.over = false;
}
function altLimSrc(k) { const L = altLim[k]; if (!L) return; L.src = L.src === 'RA' ? 'BARO' : 'RA'; L.over = false; }
function altLimTone(n) {
  appBeep(Array.from({ length: n }, (_, i) => [750, i * 0.35, 0.25]), { type: 'square', vol: 0.05, ramp: 0.01 });
}
let altLimAlertCount = 0;
function altLimTick() {
  [['up', 1], ['dh', -1]].forEach(([k, dir]) => {
    const L = altLim[k];
    if (!(L.v > 0)) { L.over = false; return; }
    const h = _altLimNow(L.src);
    const past = dir > 0 ? h > L.v : h < L.v, back = dir > 0 ? h < L.v - ALTLIM_HYS : h > L.v + ALTLIM_HYS;
    if (past && !L.over) { L.over = true; altLimAlertCount++; altLimTone(dir > 0 ? 2 : 3); try { if (typeof fdrNote === 'function') fdrNote(`${k === 'up' ? 'UPLIM' : 'DH'} ${L.v}ft ${L.src} — 경고`, 'warn'); } catch (e) { _swallow(e); } }
    else if (back) L.over = false;
  });
}
setInterval(() => { try { altLimTick(); } catch (e) { _swallow(e); } }, 200);
function altLimMsgs() {
  const out = [];
  if (altLim.up.over) out.push({ t: 'UPLIM', c: (typeof PFD_MSG_AMBER !== 'undefined' ? PFD_MSG_AMBER : '#ffb000') });
  if (altLim.dh.over) out.push({ t: 'LOW ALTITUDE', c: '#ff3030' });   // 교범 CAS — 경고(적) · 음성 "MINIMUMS"(한 번 · 03-pfd.js CAS_VOICE)
  return out;
}
function toggleAltHold() {
  afcsCmd();
  if (!altHoldOn && !afcsEngageOk('alt')) return;   // ALT — 0kt ~ VNE 에서 건다
  altHoldOn = !altHoldOn;
  if (altHoldOn) hhtOn = false;
  if (altHoldOn) {
    // ALT 버튼은 '지금 고도를 지킨다' — 누른 순간의 고도가 기준이다.
    // 다른 고도로 가려면 ALT.A 노브로 고도를 고르고 눌러 건다(altaPush — VS 로 가다 300ft 전에 ALT).
    selAlt = Math.round(altInd());   // 계기 고도(BARO 로 읽은 높이)
    crhtOn = false;  // mutually exclusive
    altArmed = false;   // ALT.A 무장도 거둔다(지금 고도를 지킨다)
    try { gaOn = false; vsModeOn = false; tdOn = false; updateGaBtn(); } catch (e) { /* 14-simmode 앞 */ }   // ALT 가 컬렉티브를 가져간다
  } else if (!simModeOn) {
    S.vs = 0;  // prevent unintended climb/descent after disengagement
    // (SIM 모드에서는 그 상승률에서 컬렉티브가 이어 받는다 — 계기가 튀지 않게)
  }
  updateHoverBtns();
}

// ── FCP 노브 미리 고르기(IAS · HDG · CR.HT) — 돌리면 기준만 바뀌고 누르면 켜고 끈다 ──
//   꺼진 채 돌려 고른 값이 있으면 누를 때 그 값으로 건다. 돌리지 않고 누르면 지금 값(속도 · 헤딩 · 전파고도)으로 건다.
const fcpPre = { ias: false, hdg: false, crht: false };
// HHT — T/D to H 가 다 내려와 넘기는 호버 높이 유지(H.HT 노브 값 · 전파고도). CRHT 와 같은 길로 지키되 기준은 selHht, FMA 는 HHT
let hhtOn = false;
function crhtTgtFt() { return hhtOn ? selHht : selCrht; }
// CR.HT 노브 누름 — 켜져 있으면 끄고, 꺼져 있으면 고른 값(없으면 지금 전파고도)으로 건다
function crhtPush() {
  if (crhtOn) { toggleCrht(); return; }
  const pre = fcpPre.crht ? selCrht : null;
  toggleCrht();
  if (pre !== null) selCrht = pre;
  fcpPre.crht = false;
  try { updateHoverBtns(); } catch (e) { _swallow(e); }
}
function toggleCrht() {
  afcsCmd();
  crhtOn = !crhtOn;
  if (crhtOn) {
    // Engage CRHT mode and snap the target to the current RADAR altitude (AGL).
    // From here the pilot can trim selCrht in 10 ft steps via the
    // CRHT +/- buttons; convergence runs at the fixed 500 fpm rate.
    // CRHT 는 전파고도(지면 위 높이 — 05-gps.js radarAltFt)를 지킨다.
    selCrht   = Math.round(radarAltFt());
    altHoldOn = false;
    altArmed = false;
    hhtOn = false;
    try { gaOn = false; vsModeOn = false; tdOn = false; updateGaBtn(); } catch (e) { /* 14-simmode 앞 */ }
  } else {
    hhtOn = false;
    if (!simModeOn) S.vs = 0;  // prevent unintended climb/descent after disengagement
  }
  updateHoverBtns();
}

function gspdTrim(dir) {
  if (!gspdOn) return;
  if (dir === 'L' || dir === 'R') {
    if (Math.abs(gspdActLat) > 0.5) {
      // Capture actual to ref (clamped to limit, e.g. actual=25 → ref=20)
      gspdRefLat = clampLat(Math.round(gspdActLat));
    } else {
      gspdRefLat = clampLat((gspdRefLat || 0) + (dir === 'R' ? 1 : -1));
    }
  } else if (dir === 'F' || dir === 'A') {
    if (Math.abs(gspdActFwd) > 0.5) {
      gspdRefFwd = clampFwd(Math.round(gspdActFwd));
    } else {
      gspdRefFwd = clampFwd((gspdRefFwd || 0) + (dir === 'F' ? 1 : -1));
    }
  }
}

// Pure nudge (no capture), used while a trim button is held — adds 1 kt/sec in dir.
function gspdTrimNudge(dir) {
  if (!gspdOn) return;
  if (dir === 'L' || dir === 'R') {
    gspdRefLat = clampLat((gspdRefLat || 0) + (dir === 'R' ? 1 : -1));
  } else if (dir === 'F' || dir === 'A') {
    gspdRefFwd = clampFwd((gspdRefFwd || 0) + (dir === 'F' ? 1 : -1));
  }
}

// Hold-to-repeat for trim: GSPD mode keeps existing behavior;
// normal flight (non-GSPD): F/A trims speed, L/R applies bank.
let trimHoldTimer = null, trimHoldInt = null;
let _trimNonGspdDir = null;
let _trimGuard = null;
// 지금 누르고 있는 트림 방향. 같은 방향이 이미 걸려 있으면 다시 걸지 않는다 —
// 햇 한 번이 두 길로 들어오는 일이 있다(장치 프로그램이 햇을 방향키로도
// 내보내는 경우 등). 그러면 1° 가 두 번 들어가 2° 가 되고, 뒤에 들어온 쪽이
// 앞쪽의 반복 타이머를 끊어 누르고 있어도 이어지지 않았다.
let _trimDir = null;
// SIM 모드 자세 트림의 리듬 — 딸깍 한 번이 한 칸(뱅크 1° · 피치 0.5°), 0.5초 넘게
// 누르고 있으면 그때부터 0.1초마다 한 칸씩 이어 간다. 홀드 문턱을 넉넉히 두어
// 조금 길게 누른 딸깍이 두 칸으로 넘어가지 않게 한다.
const SIM_TRIM_HOLD_MS = 500;
const SIM_TRIM_REP_MS  = 100;
// HDG 상위모드가 걸려 있으면 좌우 트림은 모드를 풀지 않고 HDG 기준(selHdg)을 1° 씩
// 옮긴다 — FCP HDG 노브를 돌린 것과 같다. NAV·GSPD 가 잡고 있을 때는 해당 없음.
function hdgTrimActive(dir) {
  return (dir === 'L' || dir === 'R') && hdgSelOn && !navApOn && !gspdOn;
}
function hdgTrimNudge(dir) {
  if (!hdgTrimActive(dir)) return;
  applyDelta('hdg', dir === 'R' ? 1 : -1);
}
// 누르고 있는 트림의 반복 — 타이머가 늦게 불려도(창이 뒤로 가거나 팝아웃 창에 포커스가 있으면 브라우저가 타이머를
// 늦춘다) 지난 시간만큼 몰아서 따라잡는다 — 누른 시간에 맞는 만큼 트림이 들어간다(한 번에 최대 10번)
function _trimRep(fn, ms) {
  let last = performance.now();
  return setInterval(() => {
    const now = performance.now();
    let n = clamp(Math.floor((now - last) / ms + 0.25), 1, 10);
    last = (now - last > ms * 10) ? now : last + n * ms;
    while (n-- > 0) fn();
  }, ms);
}
function startTrimHold(dir) {
  if (_trimDir === dir) return;         // 같은 누름이 겹쳐 들어왔다 — 한 번으로 친다
  stopTrimHold();                       // 중복 시작 방지(이전 홀드가 남아 있으면 정리)
  _trimDir = dir;
  _trimGuard = setTimeout(stopTrimHold, 20000);   // 런어웨이 방지(최대 20초)
  // SIM 모드에서 '둘러보기' 버튼을 누르고 있으면 햇은 트림이 아니라 시선이다
  if (simModeOn && typeof simLookHeld !== 'undefined' && simLookHeld) {
    simLookDir = dir;
    return;
  }
  // 걸이 'sarBeep' — SAR 모드가 비퍼를 가져간다(S-92 VHLD 기준속도 · APP 감속 · DPT 가속 — 63h-s92sar.js · 놓으면 'sarBeepEnd')
  if (appHookPipe('sarBeep', false, dir)) return;
  // 팬더 — A/S 가 걸려 있으면 전후 BEEP 은 선택 속도 1kt(누르고 있으면 빨라진다 · 48-panther.js)
  if (typeof panBeepSpd === 'function' && panBeepSpd(dir)) return;
  // HDG 상위모드 — 딸깍 한 번이 1°, 0.5초 넘게 누르면 0.1초마다 1° 씩(SIM·일반 모드 같음)
  if (hdgTrimActive(dir)) {
    hdgTrimNudge(dir);
    // 걸이 'hdgTrimMs' — 기종이 헤딩 비퍼 빠르기를 바꾼다(S-92 ATT 3°/s — 63g-s92afcs.js)
    const ms = appHookPipe('hdgTrimMs', SIM_TRIM_REP_MS);
    trimHoldTimer = setTimeout(() => {
      trimHoldInt = _trimRep(() => hdgTrimNudge(dir), ms);
    }, SIM_TRIM_HOLD_MS - SIM_TRIM_REP_MS);
    return;
  }
  // 걸이 'trimBlock' — 트림 스위치가 꺼져 비퍼가 듣지 않는다(S-92 AFCS 판 TRIM CYCLIC — 63g-s92afcs.js)
  { const tb = appHookPipe('trimBlock', '', dir); if (tb) { uiToast(tb, 'warn', 2000); return; } }
  // SIM 모드에서는 사이클릭의 '비퍼 트림' 그대로다 — 좌우는 롤 1°, 전후는 피치
  // 0.5° 씩 옮겨 둔다(조종간을 가운데 두어도 그 자세로 날게 된다).
  // GSPD 가 걸려 있으면 SIM 모드라도 아래의 GSPD 기준속도 트림으로 간다.
  if (simModeOn && !gspdOn) {
    // NAV 가 뱅크를 잡고 있으면 버튼으로만 푼다 — 그동안 좌우 트림은 쌓아 두지 않는다.
    // (HDG 는 위에서 기준 헤딩을 옮기고 끝난다. 그 밖에 남은 횡축 모드가 있으면
    //  손으로 넘겨 받는다 — 지금 뱅크를 이어 잡는다.)
    if ((dir === 'L' || dir === 'R') && simAfcsLat()) {
      if (navApOn) return;
      simAfcsLatRelease();
    }
    simTrimNudge(dir);
    trimHoldTimer = setTimeout(() => {
      trimHoldInt = _trimRep(() => simTrimNudge(dir, true), SIM_TRIM_REP_MS);
    }, SIM_TRIM_HOLD_MS - SIM_TRIM_REP_MS);
    return;
  }
  if (gspdOn) {
    gspdTrim(dir);
    trimHoldTimer = setTimeout(() => {
      trimHoldInt = _trimRep(() => gspdTrimNudge(dir), 1000);
    }, 400);
  } else {
    _trimNonGspdDir = dir;
    if (dir === 'L' || dir === 'R') {
      // 딸깍 한 번이 뱅크 1° — 누르고 있으면(0.5초 뒤) 0.1초마다 1° 씩 이어서(피치 트림처럼)
      const step = () => { bankTarget = clamp(bankTarget + (dir === 'R' ? 1 : -1), -60, 60); };
      step();
      rollApOn = false; hdgSelOn = false;   // 수동 뱅크 → 횡축 모드 해제(HDG 는 위에서 기준만 옮긴다)
      trimHoldTimer = setTimeout(() => {
        trimHoldInt = _trimRep(step, SIM_TRIM_REP_MS);
      }, SIM_TRIM_HOLD_MS - SIM_TRIM_REP_MS);
    } else {
      const d = dir === 'F' ? 1 : -1;
      // 4-WAY 전후 트림은 속도를 곧바로 옮긴다(IAS 노브의 '고르기만' 과 다르다 — 07-sim.js applyDelta 'spd')
      const spdTrim = () => { _spdDirect = true; try { applyDelta('spd', d); } finally { _spdDirect = false; } };
      spdTrim();
      trimHoldTimer = setTimeout(() => {
        trimHoldInt = _trimRep(spdTrim, 80);
      }, 350);
    }
  }
}
function stopTrimHold() {
  try { if (typeof simLookDir !== 'undefined') simLookDir = null; } catch (e) { _swallow(e); }
  if (trimHoldTimer) { clearTimeout(trimHoldTimer); trimHoldTimer = null; }
  if (trimHoldInt)   { clearInterval(trimHoldInt);  trimHoldInt   = null; }
  if (_trimGuard)    { clearTimeout(_trimGuard);    _trimGuard    = null; }
  _trimNonGspdDir = null;
  _trimDir = null;
  appHookRun('sarBeepEnd');
  try { if (typeof simTrimRelease === 'function') simTrimRelease(); } catch (e) { _swallow(e); }
}

// 화면의 FORCE TRIM 버튼 — 누르고 바로 놓은 것과 같다
function forceTrimBtn() { forceTrim(); forceTrimRelease(); }
function forceTrimRelease() {
  try { if (typeof simFtrRelease === 'function') simFtrRelease(); } catch (e) { _swallow(e); }
}
function forceTrim() {
  // 걸이 'sarTrimRel' — SAR 모드가 사이클릭 TRIM REL 을 다룬다(S-92 APP → IAS · PHLD/CHOV → VHLD … — 63h-s92sar.js)
  if (appHookPipe('sarTrimRel', false)) return;
  // SIM 모드 IAS — 조종간으로 옮겨 간 지금 속도를 새 기준으로 잡는다
  if (simModeOn && simIasOn && !gspdOn) { selSpd = simIasClamp(S.spd); return; }
  if (!gspdOn) return;
  gspdRefLat = clampLat(Math.round(gspdActLat));
  gspdRefFwd = clampFwd(Math.round(gspdActFwd));
}

// ── Hover Position marker ──
// Captures the aircraft's world position on press. On the hover page
// (which is aircraft-centered, body-frame, 50ft radius), this captured
// point is drawn as a square that drifts as the aircraft moves.
let hoverPosOn  = false;
let hoverPosLat = null, hoverPosLon = null;

function toggleHoverPosition() {
  if (acFixedWing() && !hoverPosOn) { uiToast('고정익(CN-235)에는 호버 위치 유지가 없습니다', 'warn'); return; }
  if (hoverPosOn) {
    hoverPosOn  = false;
    hoverPosLat = null;
    hoverPosLon = null;
  } else {
    hoverPosOn  = true;
    hoverPosLat = S.lat;
    hoverPosLon = S.lon;
  }
  const btn = document.getElementById('hover-pos-btn');
  if (btn) btn.classList.toggle('on', hoverPosOn);
}

// ── OBS (Omni Bearing Selector) ──
let obsOn = false;
let vorObsCrs = 360; // VOR/LOC 전용 OBS 코스 — S.crs(FMS) 와 완전 분리

// ── NAV AP (Course Tracking Autopilot) ──
let navApOn = false;
// 백코스(B/C) — LOC 뒤쪽 코스로 들어갈 때 NAV AP 가 코스를 거꾸로(전방 코스 + 180°) 잡는다(01b-state-nav.js navApBankTarget).
// HSI 에는 전방 코스를 그대로 두면 바늘 감도가 맞다(실기와 같다). NAV AP 를 풀면 같이 풀린다
let navBcOn = false;

// ── Wind ──
let windDir = 270; // direction FROM which wind blows (0-359°)
let windSpd = 0;   // knots

// Speed-dependent wind effect on motion. While GSPD (or coast) is engaged
// ASE compensates wind completely. Outside GSPD, the helicopter's basic
// stabilization holds it against wind in the hover/low-speed regime, so
// wind only begins to affect ground motion as IAS pushes forward into the
// cruise band. Linear blend between WIND_LO and WIND_HI, saturated outside.
const WIND_LO = 30;  // S.spd at or below this → no wind effect
const WIND_HI = 60;  // S.spd at or above this → full wind effect
function windEffectFactor() {
  if (gspdOn || gspdCoasting) return 0;
  // SIM 모드는 공중에 뜨면 늘 바람에 실린다(호버에서도) — 속도(S.spd·simLat)는 대기속도다.
  // 바퀴가 땅·갑판에 붙어 있으면 밀리지 않는다(14-simmode.js 가 뜨고 앉을 때 바람 몫을 넘겨 준다).
  if (simModeOn) return (typeof _simOnGnd !== 'undefined' && _simOnGnd) ? 0 : 1;
  if (S.spd <= WIND_LO) return 0;
  if (S.spd >= WIND_HI) return 1;
  return (S.spd - WIND_LO) / (WIND_HI - WIND_LO);
}
function effectiveWindSpd() { return windSpd * windEffectFactor(); }

// Ground track considering wind (returns degrees 0-359). Wind contribution
// is scaled by the speed-dependent effect factor — in hover/low-speed the
// helicopter's stabilization holds heading, in cruise the diamond drifts.
function computeTrack() {
  const wEff = effectiveWindSpd();
  if (wEff <= 0) return S.hdg;
  const wt = normA(windDir + 180) * D2R;
  const gsN = S.spd * Math.cos(S.hdg * D2R) + wEff * Math.cos(wt);
  const gsE = S.spd * Math.sin(S.hdg * D2R) + wEff * Math.sin(wt);
  if (Math.abs(gsN) < 0.001 && Math.abs(gsE) < 0.001) return S.hdg;
  return normA(Math.atan2(gsE, gsN) / D2R);
}

// 지상속도(kt) — 대기속도 벡터 + 유효 바람 벡터의 크기.
// 선회 선행거리·VNAV TOD 등 "지면 기준" 계산은 모두 이 값을 쓴다.
// ── 진대기속도(TAS) ── 계기속도(IAS)는 동압을 재므로, 공기가 옅은 높은 고도에서는 같은 IAS 로도
// 실제로 더 빨리 난다: TAS = IAS × √(ρ₀/ρ). SIM 모드는 이 TAS 로 움직이고 돈다(위치·선회율·지상속도).
// 밀도는 ISA 기압(고도)과 기온(METAR 지면온도 _oatSurfaceC 에서 2°C/1000ft 로 내려감)으로 셈한다.
// SIM 밖(절차 훈련)은 종전대로 속도 값을 그대로 쓴다.
function tasRatio(altFt = S.alt) {
  const a = Math.max(0, altFt || 0);
  const t0 = (typeof _oatSurfaceC === 'number' && Number.isFinite(_oatSurfaceC)) ? _oatSurfaceC : 15;
  const tK = t0 - 2 * a / 1000 + 273.15;
  const p = Math.pow(1 - 6.87535e-6 * a, 5.2558797);           // p / p₀
  const rho = p * 288.15 / tK;                                   // ρ / ρ₀
  return Math.sqrt(1 / Math.max(0.2, rho));
}
function tasKt(v = S.spd) { return simModeOn ? v * tasRatio() : v; }
function groundSpdKt() {
  const wEff = effectiveWindSpd();
  const vT = tasKt(S.spd);
  if (wEff <= 0) return vT;
  const wt = normA(windDir + 180) * D2R;
  const gN = vT * Math.cos(S.hdg * D2R) + wEff * Math.cos(wt);
  const gE = vT * Math.sin(S.hdg * D2R) + wEff * Math.sin(wt);
  return Math.sqrt(gN * gN + gE * gE);
}

// 편류수정각(WCA) 보정 — 요망 대지트랙(desiredTrack)을 유지하기 위한 기수방위.
//   V·sin(H−T) + W·sin(Tw−T) = 0,  Tw = windDir+180 (바람이 불어가는 방향)
//   → H = T + asin(W/V · sin(windDir − T))
// 바람이 대기속도보다 강해 해가 없으면(측풍 성분 초과) 최대 보정각으로 클램프한다.
// mult 는 편류수정각 배수 — 홀딩 아웃바운드 레그에서 3배(triple drift)를 써서
// 인바운드 선회를 마쳤을 때 코스 위에 놓이도록 바람 쪽으로 더 치우쳐 난다.
function windCorrectedHdg(desiredTrack, mult) {
  const wEff = effectiveWindSpd();
  const v = Math.max(20, tasKt(S.spd));
  if (wEff <= 0.1) return desiredTrack;
  const s = wEff * Math.sin((windDir - desiredTrack) * D2R) / v;
  let wca = Math.asin(clamp(s, -1, 1)) / D2R;
  if (mult && mult !== 1) wca = clamp(wca * mult, -45, 45);
  return normA(desiredTrack + wca);
}

// 현재 navSrc 에 맞는 활성 코스 반환
function activeCrs() {
  return (navSrc !== 'FMS') ? vorObsCrs : S.crs;
}

// CRS 버튼 활성/비활성: VOR/LOC 는 항상 활성, FMS 는 OBS ON 일 때만
function updateCrsButtons() {
  const enabled = obsOn || navSrc !== 'FMS';
  ['crs-dn', 'crs-up'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;   // FCP 1행의 CRS ▲▼ 는 없앴다(SIMPLE 패널 CRS 노브)
    el.disabled = !enabled;
    el.style.opacity = enabled ? '1' : '0.3';
  });
}

function toggleObs() {
  obsOn = !obsOn;
  { const b = document.getElementById('obs-btn'); if (b) b.classList.toggle('on', obsOn); }   // FCP OBS 는 없앴다(소프트키 OBS)
  updateCrsButtons();
  try { updateApInhibit(); } catch(e) { _swallow(e); }
}

// ── NAVD CPL — 코스에서 좌우 50° 안으로 다가가고(코스와 기수 각) 코스선에서 RNP 안이면 결합(녹색), 아니면 무장(흰색)만 ──
//   무장 중에는 지금 롤 모드(HDG 등)가 그대로 몰고, 조건에 들면 저절로 결합한다. 다시 누르면 무장을 거둔다.
const NAV_CAP_DEG = 50;
let navArmed = false;
function navCaptureOk() {
  try {
    const L = typeof activeCourseLine === 'function' ? activeCourseLine() : null;
    if (!L) return false;
    const xtk = Math.abs(courseXtk(L)), crs = activeCrs();
    const ang = Math.abs(normAS(S.hdg - crs));
    return Number.isFinite(xtk) && xtk <= Math.max(0.05, rnp) && ang <= NAV_CAP_DEG;
  } catch (e) { return false; }
}
function navArmStep() {
  if (!navArmed) return;
  if (navApOn) { navArmed = false; return; }
  if (navCaptureOk()) { navArmed = false; _navEngage(); try { if (typeof fdrNote === 'function') fdrNote('NAV 결합(무장 → 포착)'); } catch (e) { _swallow(e); } }
}
setInterval(() => { try { navArmStep(); } catch (e) { _swallow(e); } }, 200);
// NAVD CPL 누름 — 결합 · 무장 · 해제
function navCplPush() {
  afcsCmd();
  if (navApOn) { toggleNavAp(); return; }
  if (navArmed) { navArmed = false; try { updateApInhibit(); } catch (e) { _swallow(e); } return; }
  if (navCaptureOk()) _navEngage();
  else { navArmed = true; try { updateApInhibit(); } catch (e) { _swallow(e); } }
}
function _navEngage() { if (!navApOn) toggleNavAp(); }
function toggleNavAp() {
  afcsCmd();
  navApOn = !navApOn;
  navArmed = false;
  _shipNavPhase = null;              // 함정 접근 차례는 걸 때마다 처음부터 고른다
  { const b = document.getElementById('nav-ap-btn'); if (b) b.classList.toggle('on', navApOn); }   // FCP NAV 는 없앴다(SIMPLE 패널 NAVD CPL)
  // NAV · HDG 는 같은 롤 축을 몬다 — NAV 가 걸리면 HDG 는 풀린다(FCP HDG 등 · FMA 가 함께 켜져 있었다)
  //   (무장 NAV 는 그대로 HDG 와 함께 간다 — 코스를 잡는 순간 여기로 와서 HDG 가 꺼진다)
  if (navApOn) { hdgSelOn = false; hdgTurnDir = 0; fcpPre.hdg = false; }
  if (!navApOn) {
    navBcOn = false;                 // 백코스도 함께 푼다
    if (holdOn) holdExit();          // NAV 해제 시 홀딩도 해제
    afcsHdgRevert();                 // 현재 헤딩 유지로 복귀(45kt 아래면 HDG 없이 날개 수평)
  }
  try { updateApInhibit(); } catch(e) { _swallow(e); }
}

// 선회 선행거리(NM) — 현재 레그 코스(curCrs)에서 다음 레그 코스(nextCrs)로
// 꺾을 때 코스를 매끄럽게 잇기 위해 웨이포인트 전에 선회를 시작할 거리.
//   d = R · tan(θ/2),  R = V²/(g·tanφ)
// V 는 대기속도가 아니라 지상속도(바람 포함)를 쓴다 — 선회 반경은 지면 기준이다.
// φ 는 AP 가 실제로 쓰는 뱅크(표준선회 뱅크, 최대 25°)를 쓴다.
function flyByAnticipationDist(nextCrs, curCrs) {
  const from = (curCrs === undefined || curCrs === null) ? activeCrs() : curCrs;
  const turnAngle = Math.abs(normAS(nextCrs - from));
  if (turnAngle < 5) return 0.15;
  const gs = Math.max(20, groundSpdKt());
  const V_ms = gs * 0.5144;
  const bank = clamp(stdRateBank(gs), 5, 25);
  const turnRadius = V_ms * V_ms / (9.81 * Math.tan(bank * D2R)) / NM2M; // NM
  // 180°에 가까운 반전에서 tan(θ/2)가 발산하므로 상한을 둔다
  const lead = turnRadius * Math.tan(Math.min(turnAngle, 160) / 2 * D2R);
  return clamp(8, 0.15, lead);
}

// Compute NAV AP bank target for course tracking.
// Returns the desired bankTarget value.
// NAV 오토파일럿 — 코스선을 선택 각도(30/45/60°)로 인터셉트하고, 붙으면 롤아웃해 추종한다.
// VOR/LOC 는 그 각으로 잡기에 표적이 너무 가까우면(인터셉트 지점이 표적을 지나가면) 표적으로 직행한다 — FMS 는 직행하지 않고 각을 지킨다(01b navFmsIcptAng).
// 최종 지령은 요망 "대지트랙"에 편류수정각을 더한 기수방위다.
const NAV_INTERCEPT_CHOICES = [30, 45, 60];
let navInterceptDeg = 45;          // 인터셉트 각도(조종사 선택: 30/45/60)
let _navDirectTo = false;          // 표적 직행 모드(FMA 표기에 사용)
const VOR_FSD_DEG = 10;            // VOR CDI 최대편위 = 10°
