// ─────────────────────────────────────────────────────────────
// 14-simmode.js — SIM 모드(조종간 직접 조종)
//
// 평소 이 시뮬레이터는 AFCS 목표값(선택 헤딩·고도·속도)으로 난다. SIM 모드는
// 그 위에 '손으로 모는' 길을 하나 더 얹는다 — 조이스틱 축을 그대로 받아
// 자세와 속도를 만들고, 그 결과가 PFD(자세·속도·고도)와 지도(위치·항적)에
// 같이 나타난다. 두 화면이 따로 노는 일이 없도록 상태(S)만 고치고,
// 그리기는 종전 경로를 그대로 쓴다.
//
// 조종 법칙은 '그럴듯하게 날리는' 수준으로 단순하게 둔다(공력 모델이 아니다).
//   · 사이클릭 좌우 → 뱅크, 뱅크가 선회를 만든다(조화선회는 기존 코드가 한다)
//   · 사이클릭 전후 → 피치, 피치가 가감속을 만든다(기수를 내리면 빨라진다)
//   · 페달         → 기수만 돌린다(저속에서 쓰는 요 조작)
//   · 컬렉티브     → 토크(TQ %). 남는 토크가 상승률이 된다
// SIM 모드로 들어갈 때 AFCS(NAV·HDG·ALT·CRHT·GSPD·IAS)는 놓는다. 들어온 뒤 조종사가
// 상위모드를 걸면 그 축은 AFCS 가 몰고 조종간의 그 축 값은 무시한다 — 두 곳에서
// 같은 축을 몰면 서로 싸운다(HDG·NAV → 좌우·페달, ALT·CRHT → 컬렉티브).
// IAS 만은 조종간 전후를 무시하지 않는다 — 밀고 당기는 만큼 기수가 벗어났다가
// 놓으면 IAS 자세로 돌아온다(fly-through · simAfcsPitch).
// ─────────────────────────────────────────────────────────────

const SIM_BANK_MAX  = 45;      // 사이클릭 최대 뱅크(°)
const SIM_ROLL_RATE = 24;      // 사이클릭에 뱅크가 따라가는 빠르기(°/s) — 12 에서 두 배(뱅크가 먼저 들어와야 선회가 시작되므로 피치보다 둔하게 느껴졌다)
// 기수 자세의 한계 — 위아래 60° 까지. 속도는 제 한계에서 멎는다
// (들면 16° 에 뒤로 40kt, 숙이면 −20° 에 160kt).
const SIM_PITCH_MAX = 48;      // 사이클릭 최대 피치(°) — 종전 60° 의 80%: 같은 조종간 움직임에 자세가 덜 변해 더 정밀하다
// ── 바퀴형 — 땅 위에서 ──
// 흰수리는 바퀴가 달려 있다. 땅에서 토크를 20% 넘게 쓰면 원판이 앞으로 끌어 천천히
// 굴러가기 시작하고(GND_CREEP — 토크가 클수록), 사이클릭을 민 만큼(기수를 숙인 각만큼)
// 더 빨리 붙는다. 당기면(기수를 들면) 그만큼 늦춘다. 토크를 20% 아래로 내리면 바퀴
// 브레이크·저항으로 선다. 땅 위의 자세는 위아래 10° 까지다. 뒤로는 구르지 않는다.
const GND_PITCH_MAX = 10;      // 땅 위의 최대 피치(°)
const GND_TQ_ROLL   = 20;      // 이 토크(%)를 넘기면 굴러가기 시작한다
const GND_CREEP     = 0.02;    // 20% 를 넘긴 토크 1% 당 가속(kt/s) — 40% 면 0.4kt/s
const GND_CYC_ACC   = 0.3;     // 기수를 1° 숙일 때마다 더하는 가속(kt/s) — 10° 면 3kt/s
const GND_DRAG      = 0.04;    // 구름·공기 저항(1/s) — 사이클릭 가운데 · 토크 40% 면 10kt 쯤에서 선다
const GND_BRAKE     = 2;       // 토크를 내렸을 때 서는 감속(kt/s)
const GND_AERO_K    = 2;       // 기수 10° 들고 레버를 내리면 원판이 받는 바람으로 자연 감속의 3배(1+2)
const GND_WHEEL_BRK = 6;       // 스페이스(휠 브레이크)를 누르고 있는 동안의 감속(kt/s)
const GND_PARK_BRK  = 12;      // 파킹 브레이크가 걸린 채 구를 때 끌리며 서는 감속(kt/s)
const GND_EMER_BRK  = 9;       // EMER 브레이크(하부 콘솔 PARKING BRAKE 레버 가운데) — 스페이스(6)와 파킹 SET(12) 사이
let simWheelBrake = false;     // 스페이스를 누르고 있다
let simParkBrake = false;      // PARKING BRAKE SET — 1초 안에 스페이스 두 번
let simParkWarn = 0;           // 파킹 브레이크를 건 채 굴러 내려앉았다 — PFD 경고 남은 시간(s)
let simEmerBrake = false;      // EMER 브레이크 — 하부 콘솔 PARKING BRAKE 레버 EMER(19-lower.js)
function simParkBrakeOn() { return simModeOn && simParkBrake; }
function simEmerBrakeOn() { return simModeOn && simEmerBrake && !simParkBrake; }
function simParkWarnOn() { return simModeOn && simParkWarn > 0; }
let _simSpaceAt = -1e9;
function simSpaceDown(now) {
  simWheelBrake = true;
  if (now - _simSpaceAt <= 1000) {
    simParkBrake = !simParkBrake; _simSpaceAt = -1e9;
    uiToast(simParkBrake ? 'PARKING BRAKE SET' : 'PARKING BRAKE RELEASE', simParkBrake ? 'warn' : '', 2000);
    // 하부 콘솔 PARKING BRAKE 레버도 함께(SET · RELEASE)
    try { if (typeof ovhdSet === 'function') ovhdSet('parkBrake', simParkBrake ? 'SET' : 'RELEASE'); } catch (e) { _swallow(e); }
  } else _simSpaceAt = now;
}
function simSpaceUp() { simWheelBrake = false; }
// ── 회전익 특성(3D 창 '회전익 특성') ──
// 로터 회전 방향(위에서 볼 때): CW 시계 · CCW 반시계. 켜면 세 가지 커플링이 붙는다.
//  COLLECTIVE TO YAW  : 호버 토크에서 벗어난 만큼 계속 돈다 — 올리면 로터 반대, 내리면 로터 방향(공중) · 반대 페달로 잡는다(레버 끝까지 = 페달 50%)
//  COLLECTIVE TO PITCH: 레버와 비례해 기수가 최대 ±5° (올리면 들리고 내리면 숙여진다)
//  YAW TO PITCH       : 로터 반대 방향 페달 → 최대 2° 들림 · 로터 방향 페달 → 최대 2° 숙임
const RC_DRIFT_BANK = 3;        // 전이성향 — 호버 편류를 막는 데 드는 뱅크(°)
const RC_YAW_FRAC = 0.15, RC_COLL_PIT = 5, RC_YAW_PIT = 2;
let rotorChar = false, rotorDir = 'CW';
// 회전익 특성의 항목별 켜기/끄기(3D 창 회전익 특성 아래 버튼) — 회전익 특성이 켜져 있을 때만 뜻이 있다
const rcOpt = { etl: true, blowback: true, collPitch: true, collYaw: true, yawPitch: true, spdTq: true, transverse: true };
function rcOn(k) { return rotorChar && !!rcOpt[k]; }
function toggleRcOpt(k) { if (k in rcOpt) { rcOpt[k] = !rcOpt[k]; updateRotorBtns(); } }
function rotorSign() { return rotorDir === 'CW' ? 1 : -1; }   // 로터가 도는 쪽(요 + = 오른쪽)
// 기종별 조종 특성(00-params.js TUNE.hand) — 흰수리 · 그 밖의 기종은 1(바꾸지 않음)
function simHandTy() { try { return acIs('s92') ? 's92' : acIs('ka32') ? 'ka32' : ''; } catch (e) { return ''; } }
function simHand(k) { const h = TUNE.hand && TUNE.hand[simHandTy()]; return h && Number.isFinite(h[k]) ? h[k] : (k === 'coax' ? 0 : 1); }
// 동축 반전(KA-32) — 위아래 로터가 서로 반대로 돌아 토크가 맞서 없어진다: 꼬리로터 현상(토크 반작용 요 · LTE · 전이성향 · 횡류 구름)이 없다
function simCoax() { return simHand('coax') > 0; }
// 동축 반전 페달 효율(−…1) — 차동 피치는 출력이 걸려야 듣는다. 오토로테이션 저속(토크 coaxTq0 아래)에서는 거꾸로 듣고(최대 coaxRev),
// 속도가 붙으면 쌍꼬리날개 방향타가 맡는다(0 → coaxRudKt 에서 coaxRud 몫까지)
let _simCoaxRevT = -1e9;
function simCoaxRevNote(on) {
  if (!on || performance.now() - _simCoaxRevT < 20000) return;
  _simCoaxRevT = performance.now();
  uiToast('KA-32 오토로테이션 — 출력이 빠져 페달이 거꾸로 듣습니다: 페달은 작게 · 속도를 붙이면 방향타가 잡아 줍니다', 'warn', 4500);
  try { if (typeof fdrNote === 'function') fdrNote('KA-32 페달 역전(오토로테이션 저속)', 'warn'); } catch (e) { _swallow(e); }
}
function simCoaxYawK(tq, kt) {
  if (!simCoax()) return 1;
  const H = TUNE.hand.ka32, t0 = H.coaxTq0, t1 = H.coaxTq1;
  const diff = (tq - t0) / (t1 - t0);                                     // 토크 coaxTq0 에서 0 · coaxTq1 에서 다
  const rud = H.coaxRud * clamp((kt || 0) / H.coaxRudKt, 0, 1);
  return clamp(diff + rud, -H.coaxRev, 1);
}
// 컬렉티브 투 피치를 뺀 나머지(컬렉티브→요 · 요→피치 · 전이성향)는 저속 현상이다 —
// 15kt 부터 줄어 20kt 이상이면 없다
const RC_IGE_FT = 40;           // 전이양력 지대 침하는 지면효과(IGE) 안(이 높이 이내)에서만
const RC_BLOWBACK = 2.5;        // 블로우 백 기수 들림(°) — 전진 10~15kt 에서 다, 8·18kt 에서 0(후진에는 없다)
const RC_BB_KT = [8, 10, 15, 18];
// 블로우 백 크기(0…1) — 전진 대기속도로만
// ase: ASE(SAS) 가 켜져 있으면 SAS 가 잡아 줘 18kt 에서 사라지고, 꺼져 있으면 들린 채 남는다(조종사가 한 번 더 밀어 준다)
function rcBlowbackK(v, ase = true) {
  const [a, b, c, d] = RC_BB_KT;
  if (!ase) { if (!(v > a)) return 0; const x = Math.min(1, (v - a) / (b - a)); return x * x * (3 - 2 * x); }
  if (!(v > a) || v >= d) return 0;
  const sm = x => x * x * (3 - 2 * x);                 // 부드럽게 들고 놓는다(한 번의 들림)
  return v < b ? sm((v - a) / (b - a)) : v <= c ? 1 : sm((d - v) / (d - c));
}
let simBb = 0;                  // 지금 걸린 블로우 백(°)
// 횡류 효과(transverse flow) — 전진 10~20kt 에서 원판 앞쪽은 유도류를 많이, 뒤쪽은 적게 받아
// 앞쪽 양력이 준다. 자이로 세차(90° 늦음)로 옆으로 나타나 한쪽으로 구른다(CCW 로터 → 오른쪽,
// CW 로터 → 왼쪽 · 전이성향 편류와 같은 쪽). 전이양력 지대를 지나면 사라진다.
// ASE(SAS)가 켜져 있으면 대부분 잡아 준다(30% 만 남는다).
const RC_TF_BANK = 2, RC_TF_KT = [8, 12, 18, 24], RC_TF_ASE = 0.3;
function rcTransverseK(v) {
  const [a, b, c, d] = RC_TF_KT;
  if (!(v > a) || v >= d) return 0;
  const sm = x => x * x * (3 - 2 * x);
  return v < b ? sm((v - a) / (b - a)) : v <= c ? 1 : sm((d - v) / (d - c));
}
let simTf = 0;                  // 지금 걸린 횡류 효과 뱅크(°, 오른쪽 +)
const RC_LOW_KT0 = 15, RC_LOW_KT1 = 20;
function rcLowK() { return clamp((RC_LOW_KT1 - Math.abs(S.spd)) / (RC_LOW_KT1 - RC_LOW_KT0), 0, 1); }
function rcPitchOff(a) {
  if (!rotorChar) return 0;
  // 20kt 위(전진 비행)에서는 수평·수직 안정판이 잡아 주므로 셋 다 없다 — 호버 운용에서만
  return ((rcOpt.collPitch ? RC_COLL_PIT * a.coll : 0) - (rcOpt.yawPitch ? RC_YAW_PIT * rotorSign() * a.yaw : 0)) * rcLowK();
}
// COLLECTIVE TO YAW — 컬렉티브가 호버 토크에서 벗어난 만큼 토크 반작용이 남아 동체가 '계속' 돈다
// (올리면 로터 반대 방향, 내리면 로터 방향). 레버를 멈춰도 그치지 않고, 반대 페달로 잡아 줘야 멎는다.
// 레버 전 범위(맨 아래 ~ 맨 위)의 요는 페달 50% 안에서 잡힌다 — 끝까지 올렸을 때의 요율 = 페달 50% 의 요율.
// 조이스틱 페달은 중립 문턱(JOY_AX_DEAD)을 빼고 펴므로, 실제 페달 50% 자리가 내는 값으로 맞춘다(그 자리에서 정확히 잡힌다)
const RC_YAW_PED = (0.5 - JOY_AX_DEAD) / (1 - JOY_AX_DEAD);   // 레버 끝까지 = 페달 50%
let _rcLevPrev = null;
const RC_YAW_DELAY = 0.5;      // 컬렉티브 → 요가 나타나기까지(s)
let _rcYawBuf = [], _rcT = 0;
// 회전익 특성이 쓰는 컬렉티브 변위(−1…1) — 조종사 레버 축이 아니라 '실제로 걸린 컬렉티브'(레버가 요구하는
// 토크 · ALT·CRHT·G/A 등 AFCS 가 몰 때는 AFCS 가 낸 값)를 호버 토크 기준으로 잰다. 레버 축 값을 그대로 쓰면
// 절대값 레버는 켤 때의 자리가 중립이 되어(맨 아래에서 켜면 호버에서도 +1 언저리) 호버에서 기수가 5° 들린 채 남고,
// AFCS 가 컬렉티브를 몰아도 손에 쥔 레버 자리가 피치를 흔들었다(G/A 에서 뒤로 간 원인).
function rcCollDefl() {
  const hov = hoverTqRef(), d = (Number.isFinite(simTqCmd) ? simTqCmd : hov) - hov;   // 이 높이의 호버 토크가 기준(가운데로 돌아오는 레버의 중립과 같다)
  return clamp(d > 0 ? d / (SIM_LEVER_TOP - hov) : d / TQ_SPAN, -1, 1);
}
function rcAxes(a) { return { coll: rcCollDefl(), yaw: a.yaw }; }
// defl — 호버 토크에서 벗어난 컬렉티브(rcCollDefl, −1 맨 아래 … 0 호버 … +1 맨 위)
function rcYawRate(defl) {
  if (!rcOn('collYaw') || !rcLowK() || !defl || simCoax()) return 0;   // 동축 반전 — 토크가 맞서 없어진다
  const d = clamp(defl, -1, 1);
  return -rotorSign() * RC_YAW_PED * SIM_YAW_RATE * d * rcLowK();
}
function toggleRotorChar() { rotorChar = !rotorChar; updateRotorBtns(); }
function setRotorDir(d) { rotorDir = d === 'CCW' ? 'CCW' : 'CW'; updateRotorBtns(); }
function updateRotorBtns() {
  try {
    const box = document.getElementById('rotor-3d'); if (!box) return;
    box.classList.toggle('on', rotorChar);
    const m = box.querySelector('.rotor-main'); if (m) m.classList.toggle('on', rotorChar);
    box.querySelectorAll('[data-rdir]').forEach(b => {
      b.classList.toggle('on', b.dataset.rdir === rotorDir); b.disabled = !rotorChar;
    });
    box.querySelectorAll('[data-rc]').forEach(b => {
      b.classList.toggle('on', !!rcOpt[b.dataset.rc]); b.disabled = !rotorChar;
    });
  } catch (e) { _swallow(e); }
}
// ── ASE(수리온 계열 자동 안정 장치) ──
// 하부 콘솔 AFCAU 로 켜진다(23-afcs.js afcsGuard) — AP 가 살아 있고 AUTO TRIM(YAW · ROLL · PITCH) · TRIM FEEL(COL · CYC)이
// 모두 켜져 있으면(세 축 모두 SAS 가 아니면) 안정화 · HOVER FOLLOW 가 돈다(종전의 3D 창 ASE 버튼은 없앴다).
//  HOVER FOLLOW — 40kt 이내에서 조종간을 트림에 맞서 쥐고(against trim) 자세를 초당 2° 이내로
//                 천천히 움직이거나 붙잡고 있으면, 트림 기준이 그 자세를 따라온다(trim follow).
//                 그래서 조종간을 놓아도 그 자세가 남는다. 빠르게(2°/s 넘게) 움직이는 동안은 따라오지 않는다.
const ASE_HF_KT = 40, ASE_HF_RATE = 2;
let aseOn = false, aseFollowing = false;
function toggleAse() { aseOn = !aseOn; if (!aseOn) aseFollowing = false; updateAseBtns(); }
function updateAseBtns() {
  try {
    const box = document.getElementById('ase-3d'); if (!box) return;
    const m = box.querySelector('.ase-main'); if (m) m.classList.toggle('on', aseOn);
    const hf = box.querySelector('.ase-hf');
    if (hf) { hf.classList.toggle('avail', aseOn); hf.classList.toggle('on', aseOn && aseFollowing); }
  } catch (e) { _swallow(e); }
}
// AFCAU AUTO TRIM — HOVER FOLLOW 만 맡는다(롤 축 = YAW · ROLL, 피치 축 = PITCH 버튼이 켜져(OUT) 있어야)
function aseAutoTrim(k) {
  if (typeof ovhdGet !== 'function') return true;
  const on = id => { try { return ovhdGet(id) !== 'IN'; } catch (e) { return true; } };
  return k === 'pitch' ? on('atPitch') : (on('atRoll') && on('atYaw'));
}
function aseHoverFollow(a, onGnd, rollRate, pitRate) {
  const was = aseFollowing;
  aseFollowing = false;
  if (aseOn && simModeOn && !onGnd && Math.abs(S.spd) < ASE_HF_KT && !acB206()) {   // Bell 은 HOVER FOLLOW 가 없다
    const axes = [
      // 블로우 백·횡류 효과 몫은 트림에 넣지 않는다(넣으면 그 위에 또 얹힌다 — FORCE TRIM 과 같다)
      ['roll', a.roll, rollRate, !simAfcsLat(), S.bnk - (simTf || 0), SIM_TRIM_MAX_ROLL],
      ['pitch', a.pitch, pitRate, !simAfcsPitch(), -(S.pit - rcPitchOff(rcAxes(a)) - (simBb || 0)), SIM_TRIM_MAX_PITCH],
    ];
    for (const [k, stick, rate, free, att, max] of axes) {
      if (!free || !aseAutoTrim(k) || Math.abs(stick) <= SIM_TRIM_HOLD_DEAD || simTrimHeld[k] === null) continue;
      if (Math.abs(rate) > ASE_HF_RATE) continue;
      // 쥐고 있는 동안은 종전 트림을 붙잡아 두므로(against trim) 자세는 그대로 — 기준만 지금 자세로 옮긴다
      simTrim[k] = clamp(att, -max, max);
      simTrimAct[k] = simTrim[k]; _simTrimSlewing[k] = false;
      aseFollowing = true;
    }
  }
  if (was !== aseFollowing) updateAseBtns();
}
let simLow = false;            // LIGHT ON WHEELS — 바퀴가 떨어지기 직전(HOV−20%…HOV−10%)
function simLightOnWheels() { return simModeOn && simLow; }
const SIM_PITCH_RATE = 12;     // 피치가 따라가는 빠르기(°/s) — 조종간(against trim) 피치 반응 2배(종전 6)
const SIM_YAW_RATE  = 25;      // 페달 최대 요율(°/s)
const SIM_YAW_TAU = 0.8;       // 페달에 요율이 따라붙는 시간(s) — 종전 1.0 에서 20% 빠르게
let simYawRate = 0;
let simSkidHalf = 0;           // 볼을 선회 바깥쪽으로 비키는 몫(1 = 반 볼) — 03-pfd.js drawSlipBall
// ── 저속의 옆미끄럼(측방 비행) ──
// 헬기는 속도가 낮을 때 뱅크를 주면 선회하지 않고 '옆으로 간다'. 속도가
// 붙을수록 그 성분은 사라지고 보통의 선회가 된다.
const SIDE_FADE_KT = 45;      // 이 속도부터는 옆으로 가지 않고 선회만 한다
const SIDE_MAX_KT  = 35;      // 최대 뱅크에서의 옆방향 속도(kt)
const SIDE_K       = 0.5;     // 옆방향 속도가 따라가는 빠르기(1/s)
// ── 상위모드가 잡은 축 ──
// SIM 모드에서도 상위모드를 걸면 그 축은 AFCS 가 몬다. 조종간의 그 축 값은 무시한다.
//   좌우(뱅크)·페달: HDG SEL · NAV (GSPD 가 걸려 있으면 GSPD 가 우선이다)
//   컬렉티브(고도): ALT(선택 고도로 가는 것 포함) · CRHT
//   전후(기수 자세): IAS — 조종간 몫은 그 위에 얹는다(fly-through)
function simAfcsLat() {
  if (acFixedWing() && !cnApOn()) return false;   // 고정익 — AP ENG 가 꺼져 있으면 모드는 FD(지시)만
  return simModeOn && !gspdOn && !gspdCoasting && (navApOn || (hdgSelOn && rollApOn));
}
// 상위모드가 하나라도 걸려 있는가 — 그때는 AFCS 가 협조 선회로 잡아 볼이 가운데다(내활·외활 없음)
function simAfcsAny() {
  return simModeOn && !!(hdgSelOn || navApOn || altHoldOn || crhtOn || simIasOn || gspdOn || gsOn ||
    (typeof holdOn !== 'undefined' && holdOn));
}
// ALT 단독(IAS 없이)이면 Vy 아래에서는 컬렉티브 축(출력으로 고도), Vy 이상에서는 피치 축(자세로 고도 — 컬렉티브는 조종사 손)에 물린다.
//   경계에서 오락가락하지 않게 Vy 에서 올라타고 Vy−ALT_PITCH_HYS 아래로 떨어져야 내려온다. CRHT 는 늘 컬렉티브 축.
const ALT_PITCH_HYS = TUNE.afcs.altPitchHys;   // kt (00-params.js)
let _altPitch = false;
function simAltPitch() {
  // ALT 단독일 때만 — IAS 가 걸려 있으면 IAS 가 피치 축이고 ALT 는 컬렉티브 축에 남는다
  const can = simModeOn && altHoldOn && !simIasOn && !crhtOn && !tdOn && !gaOn && !gspdOn && !(gsOn && _simGs());
  if (!can) { _altPitch = false; return false; }
  const vy = simVyKt();
  if (!_altPitch && S.spd >= vy) _altPitch = true;
  else if (_altPitch && S.spd < vy - ALT_PITCH_HYS) _altPitch = false;
  return _altPitch;
}
// 피치 축 ALT — 지금 속도의 수평 자세에 원하는 상승률과의 차이만큼 기수를 들고 숙인다(1,000fpm 에 2.5° · ±4°)
const ALT_PITCH_K = TUNE.afcs.altPitchK, ALT_PITCH_MAX = TUNE.afcs.altPitchMax;
function simAltPitchTgt(fly) {
  const err = simAfcsVsCmd() - (S.vs || 0);
  // 속도 지킴 — Vy 에 가까워질수록(Vy+guard kt 안) 기수를 덜 든다. 그 이상 오르려면 조종사가 컬렉티브를 올린다
  //   (속도가 그래도 Vy−hys 아래로 떨어지면 ALT 는 컬렉티브 축으로 넘어가 출력으로 오른다)
  const guard = clamp((S.spd - simVyKt()) / Math.max(1, TUNE.afcs.altPitchGuard), 0, 1);
  const up = ALT_PITCH_MAX * guard, ref = pitchFromSpd(Math.max(0, S.spd));
  const p0 = ref + clamp(err * ALT_PITCH_K, -ALT_PITCH_MAX, up), w = simKuhDynW(false);
  if (!w) { simKuhPitHeld = null; return p0; }
  // 흰수리(HUMS 가감속) — 모자란 상승률을 운동에너지로 메우는 가감속(η · 5.31 · V · a = 상승률)을 고르고 그 자세를 HUMS 식을 거꾸로 풀어 잡는다
  //   (자세가 정한 속도로 수십 초에 걸쳐 가므로 종전 식의 '자세 차 × 이득' 으로는 고도가 늦게 돌아온다) · 조종간을 잡고 있으면 잡기 전 자세를 둔다
  const D = KUH_HUMS.dyn, aDes = clamp(-err / (D.eta * SIM_KE_FPM * Math.max(40, S.spd)), -D.iasAcc, D.iasAcc);
  const pK = ref + clamp(simKuhPitForAcc(aDes) - ref, -ALT_PITCH_MAX, up);
  return simKuhFlyBase(fly, p0 + (pK - p0) * w);
}
// ALT 가 지금 피치 축에 물려 있나 — SIM 은 simAltPitch, SIM 밖(AFCS 비행 · 절차 훈련판)도 같은 규칙(Vy 이상 · Vy−5kt 아래로 내려와야 풀림)
//   FMA 가 이것을 보고 ALT 를 피치 칸(오른쪽)에 적는다
let _altPitchNs = false;
function afcsAltPitch() {
  if (simModeOn) return simAltPitch();
  const can = altHoldOn && !iasNsOn && !crhtOn && !gspdOn && !(typeof gsOn !== 'undefined' && gsOn);
  if (!can) { _altPitchNs = false; return false; }
  const vy = simVyKt();
  if (!_altPitchNs && S.spd >= vy) _altPitchNs = true;
  else if (_altPitchNs && S.spd < vy - ALT_PITCH_HYS) _altPitchNs = false;
  return _altPitchNs;
}
function simAfcsVert() { return simModeOn && (altHoldOn || crhtOn || (gsOn && !!_simGs()) || gaOn || vsModeOn || tdOn) && !simAltPitch(); }
// ── G/A(복행) ── FCP 의 G/A 버튼. 누르면 컬렉티브·피치 축이 GA 가 되어 두 단계로 간다.
//   ① 가속(40kt 미만에서 눌렀을 때): 기수를 지금 자세에서 7.5° 숙여 증속하고, 컬렉티브는 고도가 떨어지지 않게 쓴다
//      (누른 고도 아래로 내려가지 않는다 · 아직 오르지는 않는다)
//   ② 상승(40kt 를 넘으면 · 40kt 넘어서 눌렀으면 곧바로): 선택 상승률(selVS, 기본 1,000fpm · VS ▲▼ 로 300fpm 까지)로
//      오르고(처음 GA_VS_RAMP 초에 걸쳐 · 속도가 붙을수록 몫을 늘린다), 속도는 Vy 로 수렴한다
//      목표 = Vy(지금이 Vy 보다 느리면) · 지금 속도(Vy~VNE) · VNE(VNE 를 넘으면) — IAS 기준
// 목표 속도에 닿고 상승률이 다 붙으면 컬렉티브는 VS(그 상승률로 계속 상승), 피치는 IAS(목표 속도)로 넘어간다.
// 롤 축은 붙이지 않는다 — 뱅크가 있었으면 그대로 간다(HDG 는 조종사가 건다).
const GA_DUR_FWD = 17, GA_P2_KT = 40, GA_PITCH_DN = 7.5, GA_VS_DEF = 1000, GA_VS_MIN = 300, GA_VS_RAMP = 8;
let gaOn = false, vsModeOn = false, _gaT = 0, _gaDur = GA_DUR_FWD, _gaSpd0 = 0, _gaSpdTgt = 0;
let _gaPhase = 2, _gaPitchTgt = 0, _gaAlt0 = 0, _gaRamp = true;
function gaTarget(spd = S.spd) {
  const vy = simVyKt(), vne = simVne();
  return spd < vy ? vy : spd <= vne ? spd : vne;
}
// 속도 우선 — 목표 속도에 얼마나 다가갔는가(0→1)에 따라 상승률 몫을 준다.
// 처음에는 출력을 가속에 먼저 쓰고(상승은 GA_VS_SHARE0 만큼), 속도가 붙을수록 상승을 늘린다.
const GA_VS_SHARE0 = 0.15;
function gaSpdShare() {
  const span = _gaSpdTgt - _gaSpd0;
  if (!(span > 5)) return 1;                       // 이미 목표 속도 언저리 — 상승을 다 준다
  const p = clamp((S.spd - _gaSpd0) / span, 0, 1);
  return GA_VS_SHARE0 + (1 - GA_VS_SHARE0) * p * p * (3 - 2 * p);
}
// ② 상승 단계로 — fromAccel 이면 ① 에서 넘어온 것(기수가 이미 숙여져 있어 속도 기준을 목표로 곧바로 둔다)
function _gaClimb(fromAccel) {
  _gaPhase = 2; _gaT = 0;
  _gaSpd0 = Math.max(0, S.spd); _gaSpdTgt = gaTarget(_gaSpd0);
  _gaRamp = !fromAccel; _gaDur = GA_DUR_FWD;
  selSpd = fromAccel ? _gaSpdTgt : _gaSpd0;
}
function gaEngage() {
  if (!simModeOn) { uiToast('G/A 는 SIM 모드에서 씁니다', '', 2000); return; }
  try { if (gspdOn) toggleGspd(); } catch (e) { _swallow(e); }
  try { if (gsOn || gsArmed) toggleGs(); } catch (e) { _swallow(e); }
  altHoldOn = false; crhtOn = false;
  selVS = GA_VS_DEF;
  _gaAlt0 = S.alt; _gaT = 0;
  simIasOn = true;
  if (S.spd < GA_P2_KT) {
    // ① 기수를 7.5° 숙인 자세 — IAS 가 그 자세를 내는 속도를 기준으로 삼아 그 자세로 간다
    _gaPhase = 1; _gaPitchTgt = S.pit - GA_PITCH_DN;
    _gaSpd0 = Math.max(0, S.spd); _gaSpdTgt = gaTarget(GA_P2_KT);
    selSpd = Math.max(_gaSpd0, spdFromPitch(_gaPitchTgt));
  } else _gaClimb(false);
  gaOn = true; vsModeOn = false; tdOn = false;
  updateGaBtn();
  try { updateHoverBtns(); updateApInhibit(); } catch (e) { _swallow(e); }
}
function gaRelease() { gaOn = false; vsModeOn = false; try { tdownRelease(); } catch (e) { _swallow(e); } updateGaBtn(); }
function updateGaBtn() {
  const b = document.getElementById('ga-btn'); if (b) b.classList.toggle('on', gaOn);
  const t = document.getElementById('tdh-btn'); if (t) t.classList.toggle('on', typeof tdOn !== 'undefined' && tdOn);
}
// simFly 가 구간마다 부른다 — ① 가속 자세를 지키다 40kt 를 넘으면 ② 로, ② 는 속도 기준을 목표로 옮기고 다 되면 VS · IAS 로 넘긴다
function gaStep(dt) {
  if (!gaOn) return;
  if (!simIasOn || altHoldOn || crhtOn) { gaOn = false; if (!altHoldOn && !crhtOn) vsModeOn = true; updateGaBtn(); return; }  // 조종사가 축을 가져갔다
  if (_gaPhase === 1) {
    selSpd = Math.max(selSpd, spdFromPitch(_gaPitchTgt));
    if (S.spd >= GA_P2_KT) _gaClimb(true);
    return;
  }
  _gaT += dt;
  if (_gaRamp) {
    const x = Math.min(1, _gaT / _gaDur), k = x * x * (3 - 2 * x);   // 점점 붙고 점점 풀린다
    selSpd = _gaSpd0 + (_gaSpdTgt - _gaSpd0) * k;
  } else selSpd = _gaSpdTgt;
  const spdOk = _gaRamp ? _gaT >= _gaDur : Math.abs(S.spd - _gaSpdTgt) < 3;
  if (spdOk && _gaT >= GA_VS_RAMP) { gaOn = false; vsModeOn = true; selSpd = _gaSpdTgt; updateGaBtn(); }
}
// G/A 가 원하는 상승률(fpm) — ① 은 누른 고도 아래로 가지 않게만(오르지 않는다), ② 는 선택 상승률(점점 · 속도 우선).
// 어느 단계든 누른 고도 아래로는 내려가지 않는다
function gaVsCmd() {
  const ahead = S.alt + (S.vs || 0) / 60 * SIM_AFCS_LEAD;
  const floor = clamp((_gaAlt0 - ahead) * SIM_AFCS_ALT_K, 0, 500);
  if (_gaPhase === 1) return floor;
  const r = Math.max(GA_VS_MIN, selVS);
  return Math.max(floor, r * Math.min(1, _gaT / GA_VS_RAMP) * gaSpdShare());
}
// ── TDOWN(제원 변경) ── FCP 의 TDOWN 버튼. 누르면 속도 80kt · 전파고도 200ft 로 기준만 바꾼다
//   (IAS 80 · CRHT 200 을 건다 — FMA 는 CRHT · IAS). SIM 밖에서도 같은 기준으로 간다.
const TDN_SPD = 80, TDN_AGL = 200;
function tdownSet() {
  try { if (tdOn) tdownRelease(); } catch (e) { _swallow(e); }
  try { if (gspdOn) toggleGspd(); } catch (e) { _swallow(e); }
  gaOn = false; vsModeOn = false;
  selSpd = TDN_SPD;
  if (simModeOn) simIasOn = true;
  selCrht = TDN_AGL; crhtOn = true; hhtOn = false; altHoldOn = false;
  updateGaBtn();
  try { updateHoverBtns(); updateApInhibit(); } catch (e) { _swallow(e); }
  const b = document.getElementById('tdown-btn');
  if (b) { b.classList.add('flash'); setTimeout(() => b.classList.remove('flash'), 600); }
}
// ── T/D to H(호버로 전환 강하) ── FCP 의 T/D to H 버튼(TDOWN 아래). 50kt 이상 · 전파고도 200ft 이상에서 건다.
//   · 지금 자리에서 3° 강하각으로 내려가 HHT(전파고도 기준 호버 높이)에 닿는다.
//   · 속도는 0 으로 모은다 — 남은 높이에 맞춰 v = v0·√(h/h0)(일정 감속)로 기준을 줄이고,
//     강하율은 지상속도 × tan3° 로 낸다. 그래서 속도와 높이가 같은 3° 선 위에서 함께 0·HHT 로 간다.
//   · 속도·3° 강하 모두 지상속도 기준(바람이 있어도 땅 위의 한 점으로 내려간다).
//   · 다 내려오면 GSPD 0kt + CRHT(HHT) 로 넘긴다 — 바람이 불어도 그 자리에서 호버한다(FMA CRHT · GS · GS).
//   · 롤 축은 HDG·NAV 그대로 몬다. 45kt 밑으로 줄면 FMA 가 황색(성능 감소 주의),
//     30kt 밑이면 롤 축을 놓는다(decouple) — 그 뒤 HDG·NAV 를 다시 거는 것은 조종사 몫.
const TD_MIN_KT = 50, TD_MIN_AGL = 200, TD_ANG = 3, TD_AMBER_KT = 45, TD_DECPL_KT = 30;
let tdOn = false, _tdV0 = 0, _tdH0 = 1, _tdDecpl = false, _tdDone = false;
function tdhEngage() {
  if (tdOn) { tdownRelease(); return; }
  if (!simModeOn) { uiToast('T/D to H 는 SIM 모드에서 씁니다', '', 2000); return; }
  const ra = radarAltFt();
  if (S.spd < TD_MIN_KT || ra < TD_MIN_AGL || ra <= selHht + 10) {
    const why = S.spd < TD_MIN_KT ? `속도 ${TD_MIN_KT}kt 이상` : ra < TD_MIN_AGL ? `전파고도 ${TD_MIN_AGL}ft 이상` : 'HHT 보다 높은 곳';
    uiToast(`T/D to H 조건 — ${why}에서 걸 수 있습니다`, '', 2500);
    return;
  }
  try { if (gspdOn) toggleGspd(); } catch (e) { _swallow(e); }
  gsOn = false; gsArmed = false; try { gsAutoLatch(); updateGsBtn(); } catch (e) { _swallow(e); }
  altHoldOn = false; crhtOn = false; hhtOn = false; gaOn = false; vsModeOn = false;
  _tdV0 = Math.max(0, tdGsFwd()); _tdH0 = Math.max(1, ra - selHht); _tdDecpl = false; _tdDone = false;
  simIasOn = true; selSpd = S.spd;
  tdOn = true;
  updateGaBtn();
  try { updateHoverBtns(); updateApInhibit(); } catch (e) { _swallow(e); }
}
function tdownRelease() { tdOn = false; _tdDone = false; updateGaBtn(); }
// 기수 방향 지상속도(kt) — 진대기속도(TAS)에서 맞바람 몫을 뺀다. T/D to H 는 땅 위에 멈춰야 하므로
// 속도 프로파일과 3° 강하를 모두 이 지상속도로 잡는다(대기속도로 잡으면 맞바람에서는 땅 위로 0 이 되어도
// 대기속도가 남아 강하가 멎고, 끝나면 바람에 실려 흘러간다).
function tdGsFwd() { const w = simWindRel(); return tasKt(S.spd) - w.fwd; }
// 그 지상속도를 내는 계기속도(IAS) — 맞바람 몫을 더하고 TAS → IAS 로 되돌린다
function tdIasForGs(vg) { const w = simWindRel(); return (vg + w.fwd) / tasRatio(); }
// 지금 남은 높이(HHT 위 · ft)
function _tdH() { return radarAltFt() - selHht; }
function tdStep(dt) {
  if (!tdOn) return;
  if (!simModeOn || !simIasOn || altHoldOn || crhtOn || gspdOn || gaOn) { tdOn = false; updateGaBtn(); return; }   // 조종사가 축을 가져갔다
  const h = _tdH();
  // 남은 높이에 맞춰 지상속도 기준을 줄인다(일정 감속 · √) → 그 지상속도를 내는 IAS 를 기준으로
  const vg = _tdV0 * Math.sqrt(clamp(h / _tdH0, 0, 1));
  selSpd = Math.max(0, tdIasForGs(vg));
  if (h < 3 || vg < 3) {
    // 다 내려왔다 — 땅 위 제자리 호버로 넘긴다: GSPD 0kt(바람이 있어도 제자리) + CRHT = HHT(전파고도)
    tdOn = false; _tdDone = false;
    hhtOn = true; crhtOn = true; altHoldOn = false;   // HHT — H.HT 노브 값(전파고도)으로 호버 높이를 지킨다(CR.HT 값은 그대로 · FMA HHT)
    try { if (!gspdOn) toggleGspd(); gspdRefFwd = 0; gspdRefLat = 0; } catch (e) { _swallow(e); }
    updateGaBtn();
    try { updateHoverBtns(); updateApInhibit(); } catch (e) { _swallow(e); }
    return;
  }
  // 30kt 밑 — 롤 축을 놓는다(한 번만 · 다시 거는 것은 조종사 몫)
  if (!_tdDecpl && S.spd < TD_DECPL_KT) {
    _tdDecpl = true;
    try {
      if (navApOn) { navApOn = false; try { if (holdOn) holdExit(); } catch (e) { _swallow(e); }
                     const b = document.getElementById('nav-ap-btn'); if (b) b.classList.remove('on'); }
      if (hdgSelOn || rollApOn) simAfcsLatRelease();
      updateApInhibit();
    } catch (e) { _swallow(e); }
  }
}
// T/DOWN 이 원하는 상승률(fpm, 내려가면 −)
function _tdVsCmd() {
  const h = _tdH();
  const base = Math.max(0, tdGsFwd()) * Math.tan(TD_ANG * D2R) * FT_PER_NM / 60;   // 3° 선의 강하율(지상속도 기준)
  return -Math.min(1500, clamp(h * 3, base, 150));
}
// FMA 롤 축 — 45kt 밑이면 황색(성능 감소)
function tdRollAmber() { return tdOn && !_tdDecpl && S.spd < TD_AMBER_KT; }
// G/S 를 잡고 있으면 강하선(gsDeviation)이 고도를 정한다 — ALT·CRHT 보다 앞선다
function _simGs() { try { return gsOn ? gsDeviation() : null; } catch (e) { return null; } }
// ALT·CRHT 가 원하는 상승률(fpm) — 목표 고도까지 남은 높이에 비례하고, ALT 는 선택
// 상승률(selVS) · CRHT 는 500fpm 을 넘지 않는다. 고도가 빠지면 그만큼 올리려 한다.
// 상승률은 출력을 따라 천천히 붙으므로, 지금 상승률로 조금 뒤(SIM_AFCS_LEAD) 닿을
// 고도를 보고 정한다 — 그래야 되찾을 때 넘치거나 출렁이지 않는다.
const SIM_AFCS_ALT_K = 10;     // 1ft 어긋날 때마다 원하는 상승률(fpm)
const SIM_AFCS_LEAD  = 2;      // 앞을 내다보는 시간(s)
// 기종별 AFCS 이득(00-params.js TUNE.afcsAc) — 없으면 d(공통값)
function simAfcsK(k, d) { const T = TUNE.afcsAc[AC_TYPE]; return T && Number.isFinite(T[k]) ? T[k] : d; }
// CRHT 가 지키는 땅 높이 — 전파고도의 바닥(바다 물결 · 갑판 가장자리 · 타일 바뀜)을 걸러 쓴다(TUNE.afcs.crhtGndTau 초)
//   CRHT 를 새로 걸었거나 1초 넘게 안 봤으면 지금 값에서 시작한다
let _crhtGnd = null, _crhtGndT = 0;
function crhtGroundFt() {
  const g = radarGroundFt(), now = performance.now(), dt = (now - _crhtGndT) / 1000; _crhtGndT = now;
  if (_crhtGnd === null || !crhtOn || dt > 1 || !Number.isFinite(_crhtGnd)) _crhtGnd = g;
  else _crhtGnd += (g - _crhtGnd) * Math.min(1, dt / Math.max(0.1, TUNE.afcs.crhtGndTau));
  return _crhtGnd;
}
function simAfcsVsCmd() {
  // 걸이 'afcsVsCmd' — 기종 모드가 강하율을 직접 낸다(S-92 SAR 'The Line' — 63h-s92sar.js · 없으면 null)
  { const v = appHookPipe('afcsVsCmd', null); if (v !== null) return v; }
  // G/A · VS — 선택 상승률로 오른다(G/A 처음 몇 초는 점점 붙인다 · 내려가지는 않는다)
  if (tdOn) return _tdVsCmd();
  if ((gaOn || vsModeOn) && !altHoldOn && !crhtOn && !(gsOn && _simGs())) {
    return gaOn ? gaVsCmd() : clamp(selVS, -3000, 3000);   // VS — 부호대로(− 면 강하)
  }
  // CRHT 는 전파고도(AGL)를 지킨다 — 기압고도로 바꾸면 '발밑 땅 + 선택 높이'
  const g = _simGs();
  if (g) {
    // 강하각과 지상속도가 내는 기본 강하율(3°·120kt ≈ 640fpm)에, 강하선에서 벗어난 만큼을 얹는다
    const gsKt = Math.max(20, groundSpdKt());
    const base = gsKt * Math.tan(g.angle * D2R) * FT_PER_NM / 60;
    const ahead = S.alt + (S.vs || 0) / 60 * SIM_AFCS_LEAD;
    const corr = clamp((g.path - ahead) * 0.5, -400, 400);
    return clamp(-base + corr, -2000, 500);
  }
  const tgt = altHoldOn ? altTrue(selAlt) : crhtTgtFt() + crhtGroundFt();   // ALT 기준은 계기 고도(BARO — 참고도로 바꿔 간다) · CRHT(또는 HHT — H.HT 값)
  const rate = altHoldOn ? Math.max(50, Math.abs(selVS)) : 500;
  const ahead = S.alt + (S.vs || 0) / 60 * simAfcsK('altLead', SIM_AFCS_LEAD);   // S-92 — 토크가 느린 만큼 더 멀리 보고 덜 세게
  return clamp((tgt - ahead) * simAfcsK('altK', SIM_AFCS_ALT_K), -rate, rate);
}
// GSPD 가 걸려 있으면 GSPD 가 자세와 속도를 맡는다
// (Vy 이상의 ALT 도 피치 축 모드다 — simAltPitch)
function simAfcsPitch() { return simModeOn && (simIasOn || simAltPitch()) && !gspdOn; }
// HDG SEL 을 손으로 넘겨 받는다(좌우 트림을 누를 때) — 지금 뱅크를 트림으로 잡아
// 두어 놓는 순간 자세가 튀지 않게 한다(조종간이 가운데가 아니면 그 몫은 뺀다).
function simAfcsLatRelease() {
  hdgSelOn = false; rollApOn = false;
  const r = simModeAxes().roll * SIM_BANK_MAX;
  simTrim.roll = clamp(Math.round(S.bnk - r), -SIM_TRIM_MAX_ROLL, SIM_TRIM_MAX_ROLL);
  bankTarget = S.bnk;
}

// 지금 속도에서 뱅크가 '선회' 로 쓰이는 몫(0=전부 옆미끄럼, 1=전부 선회)
// HDG·NAV 가 뱅크를 잡고 있으면 평소처럼 선회만 한다(옆으로 미끄러지면 기수를 못 돌린다).
function simTurnFrac() {
  if (!simModeOn || simAfcsLat() || acFixedWing()) return 1;   // 고정익은 뱅크가 늘 선회
  return clamp(Math.abs(S.spd) / SIDE_FADE_KT, 0, 1);
}
const SIM_SPD_MAX   = 160;     // 최대 대기속도(kt)
const SIM_SPD_BACK  = -40;     // 후방 비행 한계(kt) — 헬기는 뒤로도 난다
// ── 공력적 지연 ──
// 자세나 출력을 바꿔도 속도·고도는 곧바로 따라오지 않는다. 로터 원판이 기울어
// 힘이 생기고, 그 힘이 기체 무게를 밀어 움직이기까지 시간이 걸린다.
//   속도: 가감속(simAcc)이 정해진 빠르기(SPD_JERK)로 점점 커진다 — 기수를 숙이거나
//         들면 처음엔 느리게, 갈수록 빠르게 속도가 바뀐다(가속이 오래 커지도록 한계를
//         넉넉히 두고 천천히 키운다 — 한계에 금방 닿아 '일정한 빠르기' 로 바뀌지 않게).
//         목표 속도가 가까워져서야 짧게 풀어 넘치지 않는다(푸는 쪽은 세 배 빠르다).
//         감속은 가속보다 빨리 붙고 세다(1초에 6kt/s 씩 · 최대 15kt/s).
//         가속은 속도가 붙을수록(전이양력으로 출력이 남을수록) 세진다.
//   고도: 상승률도 같은 식이다 — 레버를 움직이면 오르내림이 점점 빨라지며 붙는다.
const SPD_JERK = 6.0;   // 자세에 따른 증감속 — 종전보다 50% 빠르게
const SPD_ACC_UP0 = 3.75;   // 자세에 따른 증감속 — 종전보다 50% 빠르게
const SPD_ACC_UP = 7.5;   // 자세에 따른 증감속 — 종전보다 50% 빠르게
const SPD_ETL_KT   = 40;      // 가속이 다 세지는 속도(kt)
const SPD_DEC_JERK = 18.0;   // 자세에 따른 증감속 — 종전보다 50% 빠르게
const SPD_DEC_MAX = 11.25;   // 자세에 따른 증감속 — 종전보다 50% 빠르게
// 감속·강하율 감소에 걸리는 시간 배율 — 2 면 같은 변화에 두 배 걸린다(오토로테이션·접근 감속이 너무 빨랐다).
// 시간을 T 배로 늘리려면 최대 감속은 1/T, 그것이 붙는 빠르기(저크)는 1/T² 로 줄인다.
const SIM_DEC_TIME = 2.4;   // 2 → 2.4(그 120%)
// 상승·강하율이 바뀌는 빠르기 — 변화의 빠르기가 일정하게 커져(저크) 바뀐 양이 시간의 제곱으로 는다.
// 종전보다 저크 4배 · 한계 5배(레버에 상승률이 훨씬 빨리 붙는다). 차차 맞춰 간다
// 피치로 바뀌는 상승·강하(감속·가속이 돌려주는 운동에너지 몫)는 가감속 저크를 4배(가속 8 · 감속 24kt/s²)로 해 4배 빨리 붙는다
const VS_JERK      = 500;   // 속도·상승률 변화 빠르기를 종전의 반으로     // 상승률의 변화가 커지는 빠르기(fpm/s²)
// 조종(컬렉티브·사이클릭)에 따른 속도·고도 변화 빠르기 배율 — 종전보다 10% 느리게
const SIM_RATE_K   = 0.9;
const VS_ACC_MAX   = 1250;   // 속도·상승률 변화 빠르기를 종전의 반으로     // 상승률이 바뀌는 최대 빠르기(fpm/s)
const VS_IGE_TAU   = 0.3;
const VS_DROP_TAU  = 0.9;     // 오르던 상승률이 출력 부족으로 줄 때 따라가는 시간(s) — 늘 때보다 빠르게     // 지면효과 안(땅 가까이)에서 상승률이 토크를 따라가는 시간(s)
const TQ_TAU       = 0.25;    // 토크가 레버를 따라가는 시간(s) — 엔진·거버너 지연(처음 0.5 의 반 = 2배 빠르게)
// 레버를 급히 올리면 엔진이 따라붙는 동안 모자란 몫을 로터 회전이 내줘 NR 이 잠깐 처지고,
// 급히 내리면 잠깐 넘친다 — 엔진 토크가 레버를 따라잡는 만큼 돌아온다.
const NR_GOV_DROOP = 0.2, NR_GOV_RISE = 0.1;   // 토크 지연 1% 당 NR(%)
// ── 남는 토크 → 상승률 ──
// 상승률 = 남는 동력 ÷ 무게 — 남는 토크(레버 토크 − 그 속도의 필요 토크, tqRequired)에 곧게 비례한다.
// 속도에 따른 차이는 필요 동력 곡선(U 자 · 01-state.js)이 이미 담는다: 100% 에서 제자리(77%)는 약
// 1,000fpm, Vy(약 48%)는 약 2,300fpm. 레버를 다 내린 오토로테이션 강하율은 Vy 언저리에서 가장 작고
// (흰수리 — 교범 3.2 표 75kt 2,250fpm · 다른 기종 ≈1,800fpm) 제자리·고속에서 커진다.
const CLIMB_REF_TQ    = 100;   // 상승 성능을 견주는 토크(%)
const CLIMB_FPM_UP = 44;       // 남는 토크 1% 당 상승률(fpm)
const CLIMB_FPM_DN = 38;       // 모자란 토크 1% 당 강하율(fpm)
function climbFpmUp() { return acB206() ? B206P.fpmUp : KUH_HUMS ? KUH_HUMS.fpmUp : CLIMB_FPM_UP; }   // Bell 206 — 남는 토크 1% 당 24fpm · 흰수리 43(HUMS 엔진 토크)
// 모자란 토크 d(%) → 강하율(fpm · 무게 보정 전). 흰수리(HUMS)는 dnKnee 까지 fpmDn(정상 강하 — 1,000fpm 남짓까지),
//   그보다 더 모자라면 기울기가 바뀐다 — 레버를 다 내렸을 때(모자란 토크 = 지금 수평 비행 토크) 교범 3.2 자동회전 강하율
//   (01-state.js kuhAutoRod — 75kt 2,250fpm 이 가장 덜 · 105kt 3,228fpm)이 나오는 기울기(simDnAutoSlope). 다른 기종은 곧게 CLIMB_FPM_DN
function simDnAutoSlope() {
  const K = KUH_HUMS, D = tqRequired();
  if (!(D > K.dnKnee + 5)) return K.fpmDnAuto;           // 수평 토크가 dnKnee 에 가까우면(호버 가까이 IGE 등) 기본 기울기
  const a = kuhAutoRod(simModeOn ? simAirspeed() : S.spd, D, typeof perfWeightLb === 'function' ? perfWeightLb() : 0);
  if (!a) return K.fpmDnAuto;
  return clamp((a.rod / simWtK() - K.fpmDn * K.dnKnee) / (D - K.dnKnee), 20, 160);   // simVsForTq 가 무게비(simWtK)를 곱한다
}
function simFpmDn(d) {
  const K = KUH_HUMS; if (!K) return CLIMB_FPM_DN * d;
  return d <= K.dnKnee ? K.fpmDn * d : K.fpmDn * K.dnKnee + simDnAutoSlope() * (d - K.dnKnee);
}
function simTqDn(f) {   // 위의 역 — 강하율(fpm) → 모자란 토크(%)
  const K = KUH_HUMS; if (!K) return f / CLIMB_FPM_DN;
  const f0 = K.fpmDn * K.dnKnee;
  return f <= f0 ? f / K.fpmDn : K.dnKnee + (f - f0) / simDnAutoSlope();
}
// 상승·강하율의 한계(fpm). 기수를 숙인 채 레버를 끝까지 내리면 4,000fpm 까지 떨어지고,
// 토크를 100% 넘게(MTA 까지) 당기면 3,000fpm 까지 오른다(100% 에서는 위의 Vy 2,300fpm).
const SIM_VS_UP_MAX = 3000, SIM_VS_DN_MAX = 4000;
// ── 컬렉티브 레버와 그날의 MTA ──
// 레버 맨 위는 토크 140% 다. 하지만 엔진이 낼 수 있는 토크는 그날의 MTA(CDU PERF 의
// MTA(30) — 고도·온도로 정해진다 · mtaNow)까지다. 그보다 더 당기면 토크는 MTA 에
// 멈추고, 모자란 힘을 로터 회전(NR)이 내주며 처진다(RPM LOW). 양력은 NR² 로 줄어
// 오르던 힘이 빠지고 가라앉는다 — 더 당길수록 NR 이 더 처지고 더 빨리 가라앉는다.
// 레버를 MTA 아래로 내리면 NR 이 돌아온다.
const SIM_LEVER_TOP = 140;     // 레버 맨 위의 토크(%)
const SIM_NR_DROOP  = 0.6;     // MTA 를 1% 넘길 때마다 처지는 NR(%)
const SIM_NR_MIN    = 85;      // NR 이 처지는 바닥(%)
const SIM_NR_LOW    = 97;      // 이 아래면 RPM LOW
const NR_TAU_DN     = 1.0;     // NR 이 처지는 시간(s)
const NR_TAU_UP     = 1.5;     // NR 이 돌아오는 시간(s)
const SIM_NR_SINK   = 40000;   // 양력이 다(100%) 모자랄 때의 강하율(fpm) — 2% 모자라면 800fpm
let simNr = 100;               // 로터 회전(NR, %)
let _simNrGov = 0;             // 계기 NR 가운데 거버너 지연 몫(%)
let _simTrTqF = 0;             // 상승률 셈에 쓰는 꼬리로터 토크(엔진 토크처럼 TQ_TAU 로 따라간다)
let simTqCmd = 0;              // 레버가 요구하는 토크(%) — MTA 를 넘어도 그대로(계기의 레버 표식)
function simRpmLow() { return simModeOn && simNr < SIM_NR_LOW; }
// ── 엔진(쌍발) ── 2: 두 엔진(AEO) · 1: 한 엔진 고장(OEI) · 0: 두 엔진 IDLE(동력 없는 오토로테이션 연습)
// OEI 는 남은 엔진 하나가 2.5분 정격(AEO MTA 의 73%)을 내다가 그 뒤로는 연속 정격(64%)까지 낸다.
const OEI_25_FRAC = 0.73, OEI_CONT_FRAC = 0.64, OEI_25_SEC = 150;
// 컬렉티브 OEI 스위치(35-kuhgrip.js) — 누를 때마다 HI(2.5분 정격) ↔ LOW(10분 정격). 바꾸면 그 정격의 시간을 새로 센다.
// 정격 토크는 CDU PERF 의 표(09-cdu.js) — 남은 엔진 하나의 토크: HI = MTA(2.5) · LOW = MTA(10) · 시간이 지나면 MTA(30).
//   PERF 화면이 MTA(10) = MTA(30) + 7 · MTA(2.5) = MTA(30) + 11 로 셈한다(같은 고도 · 기온 — 흰수리는 교범 표의 30분 대비 비 · 36e kuhMtaK).
//   SIM 의 토크(S.tq)는 두 엔진이 나눠 내는 몫(엔진 하나의 토크)이라, 엔진 하나가 다 내는 OEI 의 출력은 그 절반이다.
//   계기(TQ)는 남은 엔진의 토크를 보인다(01-state.js tqShown — OEI 면 S.tq × 2).
const OEI_LO_FRAC = 0.68, OEI_LO_SEC = 600, OEI_HI_ADD = 11, OEI_LO_ADD = 7;
// 남은 엔진 하나가 지금 낼 수 있는 토크(%) — PERF 의 MTA(2.5) · MTA(10) · MTA(30)
function simOeiTqLim() {
  const m = mtaNow(), k = simOeiAcK(), lo = simOeiMode === 'LOW';
  if (simOeiT >= simOeiLim()) return m * k;
  if (KUH_HUMS && typeof kuhMtaKNow === 'function') { const r = kuhMtaKNow(); return m * (lo ? r.k10 : r.k25) * k; }   // 흰수리 — 교범 표의 30분 대비 비(PERF 와 같다)
  return (m + (lo ? OEI_LO_ADD : OEI_HI_ADD)) * k;
}
// 20 기종 — 남은 엔진 하나가 낼 수 있는 몫(흰수리 1 기준 · 엔진 비상 정격 ÷ 같은 무게 호버에 드는 동력):
//    S-92(CT7-8A) 1.12 · KA-32(TV3-117 비상 정격) 1.1 · 흰수리 1 · 팬더(Arriel 2C) 0.88
//    → 같은 무게 · 고도에서 OEI 호버(지면 효과 밖)를 S-92 · KA-32 는 버티고 팬더는 먼저 내려앉는다
const OEI_AC = { s92: 1.12, ka32: 1.1, aw189: 1, as565: 0.88 };
function simOeiAcK() { const k = typeof AC_TYPE !== 'undefined' ? AC_TYPE : 'aw189'; return OEI_AC[k] != null ? OEI_AC[k] : 1; }
let simEng = 2, simOeiT = 0, simOeiMode = 'HI';
// OEI 정격 시간은 그 범위의 출력(연속 정격 MTA(30) 위 · 2.5분/10분 정격 띠)을 쓰는 동안만 줄어든다
function simOeiInBand() {
  let tq = 0; try { tq = tqShown(); } catch (e) { _swallow(e); }
  return tq > mtaNow() + 0.5;
}
// SYSTEM 창 NG 옆 OEI 표시(18-system.js · 03-pfd.js drawOeiVert) — 한 엔진일 때만
function simOeiInfo() {
  if (!simModeOn || simEng !== 1) return null;
  const left = Math.max(0, simOeiLim() - simOeiT);
  return { live: simEngFail === 1 ? 2 : 1, mode: simOeiMode, left, band: simOeiInBand(), cont: left <= 0 };
}
function simOeiLim() { return simOeiMode === 'LOW' ? OEI_LO_SEC : OEI_25_SEC; }
function simOeiToggle() {
  if (simEng !== 1) { uiToast('OEI 출력 전환은 한 엔진 상황(OEI)에서만 씁니다', 'warn', 2500); return false; }
  simOeiMode = simOeiMode === 'HI' ? 'LOW' : 'HI'; simOeiT = 0;
  const txt = simOeiMode === 'HI' ? 'OEI HI — 2.5분 정격' : 'OEI LOW — 10분 정격';
  uiToast(txt, '', 2500);
  try { if (typeof fdrNote === 'function') fdrNote(txt); } catch (e) { _swallow(e); }
  return true;
}
// OEI 일 때 멎은(또는 훈련으로 줄인) 엔진 번호 · 상부 콘솔 TRAINING 스위치로 든 훈련인가
let simEngFail = 2, simEngTrng = false;
// ── 엔진마다의 상태 ── 'FLY'(출력을 낸다) · 'IDLE' · 'TRNG'(훈련으로 줄임 — IDLE 로 보인다) · 'OFF'(멎음)
// 상부 콘솔(17-upper.js)의 조작으로 정한다:
//   TQS PCD — OFF · IDLE · FLY        · FUEL CLOSE → 그 엔진 OFF · T HANDLE ARM → 3초 뒤 OFF(남은 연료)
//   TRAINING NO1/NO2 ENG TRNG — 한쪽만 올리면 그 엔진을 줄인 OEI 훈련(둘 다면 걸리지 않는다)
//   3D 의 ENG 버튼 — AEO · OEI(2번 고장) · IDLE(두 엔진)
// 출력을 내는 엔진 수가 simEng(2 AEO · 1 OEI · 0 동력 없음)다 — 남은 엔진은 2.5분 → 연속 정격까지.
const simEngSt = { 1: 'FLY', 2: 'FLY' };
let _simEngBtn = 2;
function simEngApply(quiet) {
  const g = id => { try { return typeof ovhdGet === 'function' ? ovhdGet(id) : undefined; } catch (e) { return undefined; } };
  const prev = { eng: simEng, s1: simEngSt[1], s2: simEngSt[2], trng: simEngTrng ? simEngFail : 0 };
  const st = {};
  [1, 2].forEach(n => {
    const pcd = g('pcd' + n), fire = g('fire' + n);
    let v = pcd === 'OFF' ? 'OFF' : pcd === 'IDLE' ? 'IDLE' : 'FLY';
    // FUEL CLOSE → 곧바로 · T HANDLE ARM → 연료 차단 밸브가 닫혀 3초 뒤(36-kuhsys.js engTCut — 넣어도 PCD OFF 까지 멎은 채)
    if (g('fuel' + n) === 'CLOSE' || (typeof engTCut === 'function' ? engTCut(n) : fire === 'ARM')) v = 'OFF';
    if (typeof fadecRun === 'function' && !fadecRun(n)) v = 'OFF';        // T700 FADEC — 시동 중 · 실패 · 멈춤이면 돌지 않는다(36-kuhsys.js)
    st[n] = v;
  });
  if (_simEngBtn === 1) st[2] = 'OFF';                                   // ENG 버튼 OEI — 2번 고장
  if (_simEngBtn === 0) [1, 2].forEach(n => { if (st[n] === 'FLY') st[n] = 'IDLE'; });
  // Bell 206 은 단발 — 엔진이 하나뿐이다. 2번 자리는 1번을 그대로 따라(출력 셈은 AEO 와 같이 MTA 를 다 낸다),
  // OEI · TRAINING 은 없다.
  const single = acIs('b206');
  if (single) st[2] = st[1];
  const t1 = !single && g('trng1') === 'TRNG', t2 = !single && g('trng2') === 'TRNG';
  const tn = (t1 && !t2) ? 1 : (t2 && !t1) ? 2 : 0;
  let trng = false;
  if (tn && st[1] === 'FLY' && st[2] === 'FLY') { st[tn] = 'TRNG'; trng = true; }   // 훈련은 두 엔진이 다 돌 때만
  simEngSt[1] = st[1]; simEngSt[2] = st[2];
  simEng = (st[1] === 'FLY' ? 1 : 0) + (st[2] === 'FLY' ? 1 : 0);
  simEngTrng = trng;
  simEngFail = simEng === 1 ? (st[1] === 'FLY' ? 2 : 1) : 2;
  if (simEng !== prev.eng || (trng ? simEngFail : 0) !== prev.trng) { simOeiT = 0; simOeiMode = 'HI'; }
  updateEngBtn();
  if (quiet) return;
  const changed = simEng !== prev.eng || st[1] !== prev.s1 || st[2] !== prev.s2;
  let msg = null, kind = 'err';
  if (single) {
    // Bell 컬렉티브(27-b206coll.js)가 시동 · 고장 · 소진을 제 알림으로 알릴 때는 겹쳐 띄우지 않는다
    if (changed && !(window._engToastQuiet > performance.now())) {
      const air = simModeOn && !_simOnGnd;
      if (simEng === 2) { msg = '엔진 정상 — FULL OPEN'; kind = ''; }
      else if (st[1] === 'OFF') msg = air ? 'ENG OUT — 엔진 꺼짐 · 오토로테이션' : 'ENG OFF — 엔진 꺼짐';
      else { msg = air ? 'ENG IDLE — 동력 없는 오토로테이션' : 'ENG IDLE'; kind = air ? 'err' : ''; }
    }
  } else if (t1 && t2 && !changed) msg = 'TRNG 두 스위치가 다 올라가 있어 훈련이 걸리지 않습니다(AEO)';
  else if (changed) {
    if (trng) msg = `ENG ${simEngFail} TRNG — OEI 훈련(ENG ${simEngFail === 1 ? 2 : 1} 이 2.5분 정격)`;
    else if (simEng === 2) { msg = '두 엔진 정상(AEO)'; kind = ''; }
    else if (simEng === 1) msg = `ENG ${simEngFail} ${st[simEngFail]} — OEI(2.5분 정격)`;
    else msg = (st[1] === 'OFF' && st[2] === 'OFF') ? '두 엔진 OFF — 동력 없는 오토로테이션' : '두 엔진 IDLE — 동력 없는 오토로테이션';
  }
  if (msg) { uiToast(msg, kind, 2500); }
}
function simEngAvail() {
  const m = mtaNow(), ice = typeof iceEngK === 'function' ? iceEngK() : 1;   // 엔진 착빙(29-env.js) — 엔진마다 최대 6% 덜 낸다
  if (simEng >= 2) return m * ice;
  if (simEng === 1) return simOeiTqLim() / 2 * ice;                    // 엔진 하나가 둘의 몫을 다 낸다
  return 0;
}
function cycleSimEng() {
  _simEngBtn = _simEngBtn === 2 ? 1 : _simEngBtn === 1 ? 0 : 2;
  simEngApply();
}
// 엔진 상태 이름 — AEO · OEI · ENGn TRNG · ENG OFF · ENG IDLE (3D 창의 ENG 버튼은 없앴다 — 상부 콘솔 TQS · 레버로 정한다)
function engStateLabel() {
  if (acIs('b206'))                        // 단발 — 엔진 하나
    return simEng >= 1 ? 'ENG RUN' : simEngSt[1] === 'OFF' ? 'ENG OFF' : 'ENG IDLE';
  return simEng === 2 ? 'ENG AEO' : simEng === 1 ? (simEngTrng ? `ENG${simEngFail} TRNG` : 'ENG OEI')
       : (simEngSt[1] === 'OFF' && simEngSt[2] === 'OFF') ? 'ENG OFF' : 'ENG IDLE';
}
function updateEngBtn() {
  try {
    const b = document.getElementById('eng-3d'); if (!b) return;
    b.textContent = engStateLabel();
    b.classList.toggle('warn', simEng === 1); b.classList.toggle('fail', simEng === 0);
  } catch (e) { _swallow(e); }
}
// ── LTE(꼬리로터 효과 상실 — 두 기종) ──
//    30kt 아래 · 바람 8kt 넘게 · 상대풍이 위험 방위면 기수가 반작용 쪽으로 저절로 돈다.
//    285~315°(주로터 와류) · 210~330°(꼬리로터 와류고리) · 120~240°(뒷바람 — 바람 쪽으로 돈다). 오른쪽 선회 중이면 더 세다.
//    회복: 반작용 반대쪽 페달 끝까지 · 사이클릭 앞으로(속도) · 고도 여유가 있으면 컬렉티브를 낮춘다. 30kt 넘으면 사라진다.
//    (저중력 · 마스트 범핑 · VRS 는 VFR 조작에 이상 현상을 일으켜 뺐다 — 2026-12)
const LTE_YAW = TUNE.lte.yaw;   // 값은 00-params.js
const simLte = { yaw: 0, risk: 0, warned: false };
function _bump(x, c, w) { const d = Math.abs(((x - c + 540) % 360) - 180); return Math.max(0, 1 - d / w); }
// ── 꼬리로터 고장(교관 · IOS — 두 기종) ──
//   'drive' — 구동 상실: 페달이 듣지 않고, 주로터 토크의 반작용으로 기수가 돈다(토크가 클수록 · 느릴수록 빠르게).
//             앞으로 40kt 넘게 날면 꼬리날개(수직안정판)가 바람개비처럼 잡아 준다. 엔진 출력을 줄이면(오토로테이션) 멎는다.
//   'fixed'  — 피치 고정: 페달이 그 자리에 굳는다. 고장 때 토크보다 출력을 올리면 반작용 쪽으로, 내리면 반대쪽으로 돈다.
//   'fixedL' — 좌 페달 고정(낮은 피치 · FLM 3.3 · CL p.62): 굳은 피치가 낮아 TUNE.trFail.fixLoTq 보다 출력을 올리면 반작용 쪽(흰수리 기수 좌)으로 —
//              75 KIAS 얕은 각 · 정풍/우전방풍 · 15~20 ft 에서 감속 · 활주 착륙
//   'fixedR' — 우 페달 고정(높은 피치): 굳은 피치가 높아 fixHiTq 아래 출력이면 반대쪽(기수 우)으로 — 좌경사(편요 20° 안) · 컬렉티브를 올려 정대
//   'cable'  — T/R CABLE(4개 절단 · 페달 불능): 피치가 스프링 중립으로 — 25~110 KIAS 는 기수 우 · 25 아래 · 125 위는 기수 좌(사이는 잇는다) ·
//              피치가 굳어도 컬렉티브는 다 쓸 수 있고 출력을 바꾼 만큼(ΔTQ) 반작용 요가 더해진다 — 활주 착륙(PRACTICABLE)
let simTrFail = null, _trFailTq = 0, simTrYaw = 0, _simLastDt = 0.05;
const SIM_TR_NAME = { drive: '구동 상실', fixed: '피치 고정', fixedL: '좌 페달 고정(낮은 피치)', fixedR: '우 페달 고정(높은 피치)', cable: 'T/R CABLE(4개 절단)' };
function simTrFailSet(mode) {
  // KA-32(동축 반전) — 꼬리로터가 없다. 그 기종의 방향 조종은 위 · 아래 로터 피치 차(페달) — 이것이 굳는 'coax'(방향 조종 고장)만 걸린다
  if (mode && simCoax() && mode !== 'coax') { uiToast('KA-32 는 꼬리로터가 없습니다(동축 반전) — 대신 방향 조종 고장(페달 차동 피치)을 거십시오', 'warn', 3000); mode = null; }
  if (mode === 'coax' && !simCoax()) mode = null;
  if (mode && mode !== 'coax' && !SIM_TR_NAME[mode]) mode = null;
  simTrFail = mode || null; simTrYaw = 0;
  const T = TUNE.trFail;
  _trFailTq = mode === 'fixedL' ? T.fixLoTq : mode === 'fixedR' ? T.fixHiTq : S.tq;   // 낮은 · 높은 피치로 굳으면 그 피치가 맞서는 출력
  try { if (typeof fdrNote === 'function') fdrNote(mode ? (mode === 'coax' ? 'KA-32 방향 조종 고장(페달 차동 피치)' : `꼬리로터 고장 — ${SIM_TR_NAME[mode]}`) : '꼬리로터 고장 풀림', mode ? 'err' : ''); } catch (e) { _swallow(e); }
  if (mode === 'coax') uiToast('KA-32 방향 조종 고장 — 페달이 굳었다: 출력을 천천히 · 속도 40kt 넘게(꼬리날개) · 활주 착륙', 'err', 6000);
  else if (mode) uiToast({ drive: '꼬리로터 구동 상실 — 기수가 돈다: 속도를 붙이거나(40kt↑) 출력을 줄여 오토로테이션',
    fixed: '꼬리로터 피치 고정 — 출력으로 기수를 맞춘다(올리면 반작용 쪽 · 내리면 반대)',
    fixedL: '좌 페달 고정(낮은 피치) — 출력을 올리면 기수가 반작용 쪽으로: 얕은 각 · 활주 착륙',
    fixedR: '우 페달 고정(높은 피치) — 출력이 낮으면 기수가 반대쪽으로: 컬렉티브를 올려 정대',
    cable: 'T/R CABLE — 페달이 듣지 않는다: 25~110 KIAS 기수 우 · 저속 · 고속 기수 좌 · 컬렉티브로 맞춘다' }[mode], 'err', 5000);
  appHookRun('simTrFail', simTrFail);   // 기종 점검표 안내(흰수리 36g-kuhsys2.js)
}
// T/R CABLE — 속도에 따라 피치 중립이 내는 기수 쪽: +1 반작용 쪽(흰수리 좌) · −1 반대쪽(우) · 경계(25 · 110~125 KIAS)는 잇는다
function simTrCableSide(V) {
  const T = TUNE.trFail;
  if (V <= T.cableLo) return 1;
  if (V < T.cableLo + T.cableBlend) return 1 - 2 * (V - T.cableLo) / T.cableBlend;
  if (V <= T.cableHi) return -1;
  if (V < T.cableHi2) return -1 + 2 * (V - T.cableHi) / (T.cableHi2 - T.cableHi);
  return 1;
}
function simTrFailStep(dt, onGnd) {
  if (!simTrFail || onGnd) { simTrYaw *= Math.max(0, 1 - dt * 2); return; }
  const V = simAirspeed(), dir = -rotorSign();             // 반작용 — 로터가 도는 반대쪽
  const T = TUNE.trFail, vane = clamp((V - T.vaneKt) / T.vaneSpan, 0, 1);    // 25 → 50kt 사이에서 꼬리날개가 잡는다
  let tgt;
  if (simTrFail === 'drive') tgt = dir * (S.tq / 100) * T.driveRate * (1 - T.driveVane * vane);
  // 동축 방향 조종 고장 — 페달(차동 피치)이 굳어 고장 때 출력에서 벗어난 만큼 위 · 아래 로터 돌림힘이 어긋난다. 쌍꼬리날개가 속도에서 잡는다
  else if (simTrFail === 'coax') tgt = (S.tq - _trFailTq) * T.coaxK * (1 - T.coaxVane * vane);
  else {
    tgt = dir * (S.tq - _trFailTq) * T.fixedK * (1 - T.fixedVane * vane);
    if (simTrFail === 'cable') tgt = tgt * T.cableTqK + dir * simTrCableSide(V) * T.cableYaw * (1 - T.cableVane * vane);
  }
  simTrYaw += (tgt - simTrYaw) * Math.min(1, dt / 1.0);
  if (Math.abs(simTrYaw) > 0.05) { S.hdg = normA(S.hdg + simTrYaw * dt); selHdg = ((Math.round(hdgInd()) + 359) % 360) + 1; }
}
// ── 착수(물 위에 내려앉기) — 흰수리 비상 플로트(하부 콘솔 EMERG FLOATS ARMED) ──
//   ARMED 로 300fpm · 20kt 안에 내려앉으면 플로트가 펴져 성공, 그보다 세면 플로트 손상, OFF 면 전복 · 침수. Bell 은 플로트가 없다.
let simDitchLast = null;
// 물 위인가 — 지형 자료를 읽었고(모르면 땅으로 본다) · 땅 높이 0 · 갑판 아님 · 공항 2NM 밖
//   해수면 높이의 낮은 땅(간척지 · 논 · 하구 둑)을 바다로 잘못 보지 않게, 가공 전 지형 값을 둘레 다섯 곳에서 본다:
//   모두 해수면 근처(1m 아래)이고, 바다 밑(수심 · 음수)이 보이거나 다섯 곳이 거의 같은 높이(잔잔한 물낯)여야 물이다.
const SIM_WATER_R = 40;     // 둘레를 볼 거리(m)
function simWaterRaw(la, lo) {
  const d = SIM_WATER_R / 111120, dl = d / Math.max(0.2, Math.cos(la * D2R)), z = [];
  for (const [a, b] of [[0, 0], [d, 0], [-d, 0], [0, dl], [0, -dl]]) {
    let m = null; try { m = _tcElev(la + a, lo + b); } catch (e) { _swallow(e); }
    if (m == null) return null; z.push(m);
  }
  if (z[0] > 0.5 || z.some(v => v > 1.0)) return false;
  const lo2 = Math.min(...z), hi = Math.max(...z);
  return lo2 <= -1 || hi - lo2 <= 0.3;
}
function simWaterBelow() {
  try { if (typeof simDeckFt === 'function' && simDeckFt() != null) return false; } catch (e) { _swallow(e); }
  try { simTerrainFt(); } catch (e) { _swallow(e); }
  if (!_simGndFresh) return false;
  let g = 1; try { g = simGroundFt(); } catch (e) { _swallow(e); }
  if (g > 0.5) return false;
  if (simWaterRaw(S.lat, S.lon) !== true) return false;
  try { if (typeof AIRPORTS_KR !== 'undefined' && AIRPORTS_KR.some(a => distance(S.lat, S.lon, a.lat, a.lon) < TUNE.ditch.aptNm)) return false; } catch (e) { _swallow(e); }
  return true;
}
// 조종석 눈높이(m) — 기종마다(TUNE.eyeM) · 없으면 3m(05-gps.js SIM_EYE_MIN_M)
function simEyeM() {
  const E = (typeof TUNE !== 'undefined' && TUNE.eyeM) || {};
  for (const k of Object.keys(E)) { try { if (acIs(k)) return E[k]; } catch (e) { _swallow(e); } }
  return typeof SIM_EYE_MIN_M !== 'undefined' ? SIM_EYE_MIN_M : 3;
}
function simDitchCheck(vs, spd) {
  appHookRun('simDitchCheck', vs, spd);   // 48f 팬더 — 무장한 플로트는 물에 닿으면 먼저 부풀린다
  if (!simWaterBelow()) return false;
  const v = Math.max(0, -vs), gs = Math.max(0, spd), b2 = acB206();
  let armed = false; try { armed = !b2 && typeof ovhdGet === 'function' && (ovhdGet('fltArmSw') === 'ARMED' || ovhdGet('floatDeploy') === 'DEPLOY'); } catch (e) { _swallow(e); }
  try { if (typeof panr !== 'undefined' && acIs('as565')) armed = panr.float === 'ARMED' || !!panr.floatInfl; } catch (e) { _swallow(e); }   // 팬더 — 콘솔 EMER FLOAT · 컬렉티브 FLOAT(48-panther.js)
  const sea = (typeof env !== 'undefined' && env.sea) || 0, seaMax = TUNE.ditch.seaMax != null ? TUNE.ditch.seaMax : 4;
  let grade = armed ? (v <= TUNE.ditch.fpm && gs <= TUNE.ditch.kt ? '성공 — 플로트 전개' : '플로트 손상 — 너무 세게') : (b2 ? '침수 — 플로트 없음' : '전복 · 침수 — 플로트 미전개(ARMED 아님)');
  if (/성공/.test(grade) && sea > seaMax) grade = `전복 — 해상 상태 ${sea}(플로트 한계 ${seaMax})`;   // 높은 파도 — 플로트가 펴져도 넘어간다
  grade = appHookPipe('simDitchGrade', grade, { vs: v, spd: gs, armed, sea, seaMax });   // 36h 흰수리 — 입수 감지기 · 30kt · 자세 · '대기'(FLOAT 수동 5초)
  simDitchLast = { vs: v, spd: gs, armed, grade };
  const txt = `착수 ${grade} · 강하 ${Math.round(v)}fpm · ${Math.round(gs)}kt`, wait = /대기/.test(grade);
  uiToast(txt, /성공/.test(grade) ? '' : wait ? 'warn' : 'err', 6000);
  try { if (typeof fdrNote === 'function') fdrNote(txt, /성공/.test(grade) ? '' : wait ? 'warn' : 'err'); } catch (e) { _swallow(e); }
  if (!/성공/.test(grade) && !wait) { S.running = false; try { updateFlyBtns(); } catch (e) { _swallow(e); } }
  return true;
}
// ── 돌풍 난류 · 유압 · 무게중심 ──
// 돌풍(29-env.js env.gust kt): 바람 세기가 흔들리고(simWindRel) 자세도 조금씩 흔들린다 — 공중에서만
// 19 기종 — 무게(원판 하중)가 가벼울수록 같은 돌풍에 더 크고 빠르게 흔들린다(흰수리 1 기준 · 대략 √(8.3t / 최대이륙중량))
//    R22 2.0 · Bell 206 1.7 · 팬더 1.35 · 흰수리 1 · CN-235 0.9 · KA-32 0.85 · S-92 0.8
const TURB_AC = { r22: 2.0, md500: 1.8, b206: 1.7, as565: 1.35, aw189: 1, cn235: 0.9, ka32: 0.85, s92: 0.8 };
function simTurbAcK() {
  const k = typeof AC_TYPE !== 'undefined' ? AC_TYPE : 'aw189';
  if (TURB_AC[k] != null) return TURB_AC[k];
  return acIs('b206') ? TURB_AC.b206 : 1;
}
const simTurb = { r: 0, p: 0, ph: Math.random() * 100 };
function simTurbStep(dt, onGnd) {
  const g = Math.max((typeof envGustKt === 'function') ? envGustKt() : 0, (typeof tsTurbKt === 'function') ? tsTurbKt() : 0, aero.turb, envSimTurbKt());   // 돌풍 · 뇌우 셀 안(29b-storm.js) · 지형풍 기계적 난류(14d) · 후류 · 윈드시어(14f)
  if (!(g > 0) || onGnd) { simTurb.r *= 0.9; simTurb.p *= 0.9; return; }
  const a = simTurbAcK();
  simTurb.ph += dt * (0.85 + 0.15 * a);                     // 가벼우면 더 잦게
  const t = simTurb.ph, k = Math.min(1, g / 25) * a;
  simTurb.r = k * 6 * (0.6 * Math.sin(t * 1.3) + 0.3 * Math.sin(t * 3.1 + 1) + 0.1 * Math.sin(t * 7.7));
  simTurb.p = k * 2.5 * (0.6 * Math.sin(t * 0.9 + 2) + 0.4 * Math.sin(t * 2.7));
}
// 유압(Bell HYD BOOST — 25-b206panel.js b206HydOn) — 없으면 1 보다 작게(조종 반응 · 굼뜸)
function simHydK() { let k = 1; try { k = acB206() && typeof b206HydOn === 'function' && !b206HydOn() ? TUNE.hydOffK : 1; } catch (e) { _swallow(e); } return appHookPipe('simHydK', k); }   // 흰수리 두 계통 상실(36g-kuhsys2.js)
// 무게중심(Bell W&B) — 기준(110in)보다 뒤면 기수가 들리고, 앞이면 숙는다(°)
function simCgPitch() { try { return acB206() && typeof b206Cg === 'function' ? clamp((b206Cg() - TUNE.cgPitch.ref) * TUNE.cgPitch.k, -TUNE.cgPitch.max, TUNE.cgPitch.max) : 0; } catch (e) { return 0; } }
function simB206Hazards(dt, a, onGnd) {
  try { simTurbStep(dt, onGnd); simAutoTrack(onGnd); simTrFailStep(dt, onGnd); } catch (e) { _swallow(e); }
  _simLastDt = dt;
  try { simLteStep(dt, a, onGnd); } catch (e) { _swallow(e); }
}
// ── LTE(꼬리로터 효과 상실) — 두 기종 같은 기준 ──
//   기수가 도는 쪽은 주로터 반작용 쪽: Bell 206 · R22(위에서 반시계) 오른쪽 · 흰수리(로터 방향 설정 CW · 기본) 왼쪽.
//   위험 상대풍은 그 쪽에 맞춰 거울로 — Bell 기준 285~315°(주로터 와류) · 210~330°(꼬리로터 와류고리) · 120~240°(뒷바람)
//   → 흰수리(왼쪽으로 도는 기체)는 045~075° · 030~150° · 120~240°.
//   흰수리는 꼬리로터 여유가 커 최대 빠르기를 LTE_KUH_K 배로. 회복: 반작용 반대쪽 페달 끝까지 · 사이클릭 앞으로 · 고도 여유가 있으면 컬렉티브 낮춤.
const LTE_KUH_K = 0.7;
function lteReact() { return acB206() ? 1 : -rotorSign(); }   // +1 오른쪽으로 돈다
function simLteStep(dt, a, onGnd) {
  const T = simLte;
  if (onGnd || !(dt > 0) || simCoax()) { T.yaw = 0; T.risk = 0; T.warned = false; return; }   // 동축 반전 — 꼬리로터가 없어 LTE 도 없다
  const V = simAirspeed(), side = lteReact();
  const rel0 = normA(windDir - S.hdg), rel = side > 0 ? rel0 : (360 - rel0) % 360;   // 오른쪽으로 도는 기체의 방위로 바꿔 본다
  const wK = clamp((windSpd - 5) / 15, 0, 1), vK = clamp((30 - V) / 20, 0, 1);
  const right = Math.max(_bump(rel, 300, 20), 0.8 * _bump(rel, 270, 65));
  const wc = 0.6 * _bump(rel, 180, 65), wcDir = rel < 180 ? 1 : -1;
  const dir = (right >= wc ? 1 : wcDir) * side;
  T.risk = Math.max(right, wc) * wK * vK * (simYawRate * side > 2 ? 1.5 : 1);
  // 반작용 반대쪽 페달이 맞선다 — 흰수리는 AFCS 요 채널(HDG 등)이 페달을 몰면 그 몫도(꼬리로터 여유 안에서)
  const counter = Math.max(0, -a.yaw * side, (!acB206() && simAfcsLat()) ? 0.6 : 0);
  const k = acB206() ? 1 : LTE_KUH_K;
  const tgt = dir * LTE_YAW * k * Math.min(1, T.risk) * (1 - 0.75 * counter);
  T.yaw += (tgt - T.yaw) * Math.min(1, dt / 1.2);
  if (Math.abs(T.yaw) > 0.05) { S.hdg = normA(S.hdg + T.yaw * dt); selHdg = ((Math.round(hdgInd()) + 359) % 360) + 1; }
  if (Math.abs(T.yaw) > 10 && !T.warned) {
    T.warned = true;
    const ped = side > 0 ? '왼쪽' : '오른쪽';
    uiToast(`LTE — 기수가 저절로 돈다: ${ped} 페달 끝까지 · 사이클릭 앞으로(속도) · 고도 여유 있으면 컬렉티브 낮춤`, 'err', 4500);
    try { if (typeof fdrNote === 'function') fdrNote(`LTE (상대풍 ${rel0.toFixed(0)}° · ${windSpd.toFixed(0)}kt · ${V.toFixed(0)}kt)`, 'err'); } catch (e) { _swallow(e); }
  }
  if (Math.abs(T.yaw) < 3) T.warned = false;
}

