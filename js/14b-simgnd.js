// 14-simmode.js 에서 나눴다 — 발밑의 땅 · 함정 갑판 · 지면에 세우기 · 바깥 그림 · 상승 효율(Vy) · 바람 · 시작 화면
// ── 발밑의 땅 ──
// '0 ft 에서 시작' 은 해수면이 아니라 지면(AGL 0)이다. 지형 표고를 모르면
// 땅속에서 시작하거나 공중에 떠서 시작해 3D 그림이 깨진다.
// 지형 자료는 T-CUT(지형 단면)이 쓰는 것과 같은 DEM 타일이다. 타일이 아직
// 오지 않았으면 null 이 오므로, 마지막으로 안 값을 들고 있다가 쓴다.
let _simGndFt = 0, _simGndAt = null, _simGndFresh = false;
function simTerrainFt(lat, lon) {
  const la = (lat == null) ? S.lat : lat, lo = (lon == null) ? S.lon : lon;
  let m = null;
  try { m = _tcElev(la, lo); } catch (e) { _swallow(e); }
  if (m == null) { _simGndFresh = false; return _simGndFt; }   // 아직 모르면 마지막 값
  // 바다는 해수면이 바닥이다. 지형 자료에는 바다 밑 수심(음수)과 해안의 잔물결 같은
  // 값이 섞여 있어, 그대로 쓰면 바다 위에서 해수면 아래로 내려가거나 울퉁불퉁하다.
  // 3D 지형과 같은 규칙(seaFlatM — 5m 아래는 0m)으로 편다.
  m = seaFlatM(m);
  // 활주로는 공항표고로 평평하다 — 3D 지형과 같은 규칙(04-map.js rwyFlatM)
  m = rwyFlatM(la, lo, m);
  _simGndFt = m / FT2M;
  _simGndAt = [la, lo];
  _simGndFresh = true;
  return _simGndFt;
}
// '지금 발밑' 의 높이를 아는가. 모르는 채로 묵은 값을 땅으로 믿으면,
// 공중에 있는데도 땅에 닿은 줄 알고 속도를 0 으로 눌러 버린다
// (기수를 숙여도 가속되지 않는 증상). 모를 때는 해수면만 바닥으로 본다.
function simGroundFt() { return _simGndFresh ? _simGndFt : 0; }

// ── 함정 갑판 ──
// 함정(09-cdu.js) 위에서는 그 자리 함정 부분의 윗면이 바닥이다 — 갑판 7m · 함수
// 구조물 10m · 함교 17m. 함정은 수면(지면) 위에 서 있으므로 그 높이를 지면에 더한다.
// 갑판에 앉아 있으면 함정과 함께 간다(07-sim.js 의 함정 이동 · 09-cdu.js 의 침로 변경).
// 기체는 앞뒤 20m(로터 포함)로 본다. 그 길이 아래 어디라도 함정이 있으면 가장 높은
// 윗면이 바닥이다 — 기수가 함교 위로 들어가 있으면 내려앉지 못하고 함교에 걸린다.
const SIM_AC_LEN = acIs("cn235") ? 22 : acR22() ? 9 : acExact("md500") ? 9.5 : acIs("b206") ? 12 : 20;               // m
// 같은 자리 · 같은 함정 상태면 다시 셈하지 않는다 — 계기 그리기마다(전원 · 바퀴 하중 · 전파고도) 수백 번 불려
// 갑판에 앉아 있으면 한 프레임이 몇 초씩 걸렸다(점 21개 × 함정 부분 다각형)
let _simShipTopKey = '', _simShipTopVal = null;
function simShipTopM(lat, lon, hdg) {
  let key = '';
  try { key = lat + ',' + lon + ',' + hdg + ',' + shipVisible + ',' + shipLat + ',' + shipLon + ',' + shipHdg + ',' + (typeof shipMotT !== 'undefined' ? shipMotT : 0) + ',' + (typeof shipRollAmp !== 'undefined' ? shipRollAmp + '/' + shipPitchAmp : '') + ',' + (typeof SHIP3D_PARTS !== 'undefined' ? SHIP3D_PARTS.length : 0); } catch (e) { key = ''; }
  if (key && key === _simShipTopKey) return _simShipTopVal;
  const v = _simShipTopCalc(lat, lon, hdg);
  _simShipTopKey = key; _simShipTopVal = v;
  return v;
}
function _simShipTopCalc(lat, lon, hdg) {
  const h = hdg * D2R, cl = Math.cos(lat * D2R);
  let top = null;
  for (let d = -SIM_AC_LEN / 2; d <= SIM_AC_LEN / 2 + 1e-9; d += 1) {
    const m = shipDeckTopM(lat + d * Math.cos(h) / M_PER_DEG, lon + d * Math.sin(h) / (M_PER_DEG * cl));
    if (m != null && (top === null || m > top)) top = m;
  }
  return top;
}
function simDeckFt() {
  const m = simShipTopM(S.lat, S.lon, S.hdg);
  return (m == null) ? null : simGroundFt() + m / FT2M;
}
// 함정에 옆으로 부딪히지 않는다 — 옮겨 간 자리에서 기체(20m) 아래에 지금 높이보다
// 높은 함정 부분(선체 옆면·함교·함수 구조물)이 있으면 옮겨 가기 전 자리로 되돌리고
// 그 자리에 세운다(07-sim.js 가 위치를 옮긴 뒤 부른다). 원래 겹쳐 있던 자리에서는
// 빠져나갈 수 있게 막지 않는다.
function simShipBlocked(lat, lon) {
  const m = simShipTopM(lat, lon, S.hdg);
  return m != null && S.alt < simGroundFt() + m / FT2M - 0.5;
}
function simShipCollide(lat0, lon0) {
  if (!simModeOn || !simShipBlocked(S.lat, S.lon) || simShipBlocked(lat0, lon0)) return false;
  S.lat = lat0; S.lon = lon0;
  S.spd = 0; simLat = 0; simAcc = 0;
  if (gspdOn) { gspdActFwd = 0; gspdActLat = 0; }
  return true;
}
// 내려앉을 수 있는 바닥(ft) — 지면, 함정 위에서는 갑판
function simFloorFt() {
  const d = simDeckFt(), g = simGroundFt();
  return (d == null) ? g : Math.max(g, d);
}
let _simOnDeck = false;              // 함정 갑판에 앉아 있는가
function simOnDeck() { return simModeOn && _simOnDeck && !!shipVisible; }
// 흔들리는 갑판에 바퀴로 앉아 있으면(레버를 LIGHT ON WHEELS 아래로) 헬기는 갑판과 한 몸이다 —
// 자세(ADI·3D 시야·외부 모형)를 갑판 자세 그대로 두고, 높이는 갑판 높이에 붙인다.
// AFCS·GSPD 가 자세를 만진 뒤(07-sim.js 한 걸음의 끝)에 부른다.
function simDeckLock() {
  if (!simOnDeck() || !shipMotionOn()) return;
  const deck = simDeckFt();
  // 갑판이 내려가는 가속(최대 ~2.4m/s²)은 중력보다 작다 — 바퀴가 떨어지지 않고 따라 내려간다
  if (deck == null || S.alt - deck > 10) return;
  if (S.tq >= hoverPowerTq() + LOW_BAND[0]) return;      // 레버를 올려 가벼워졌다 — 조종사 몫이 섞인다
  const d = shipDeckAttitude(S.hdg);
  S.bnk = d.bank; S.pit = d.pitch; bankTarget = S.bnk;
  S.alt = deck; if (S.vs < 0) S.vs = 0;
}
// 갑판에 내려앉으면 속도를 '갑판에 대한 속도' 로, 뜨면 다시 '땅에 대한 속도' 로 바꾼다
// (함정 속도만큼 빼고 더한다). 그래야 움직이는 함정에 내려앉고 떠도 튀지 않는다 —
// 함정과 나란히 날다 내려앉으면 갑판 위에서는 거의 서 있고, 뜨면 함정 속도로 날고 있다.
function simDeckHandoff(toDeck) {
  if (typeof shipSpd !== 'number' || !shipSpd) return;
  const k = toDeck ? -1 : 1, rel = (shipHdg - S.hdg) * D2R;
  const sp = shipSpdNow();
  const f = k * sp * Math.cos(rel), l = k * sp * Math.sin(rel);
  if (gspdOn) { gspdActFwd += f; gspdActLat += l; }
  else {
    S.spd = clamp(S.spd + f, SIM_SPD_BACK, SIM_SPD_MAX);
    simLat += l;
    // 뜨는 순간 함정 속도를 지키는 자세로 — 곧장 제자리 속도로 줄어들지 않게
    if (!toDeck) { S.pit = pitchFromSpd(S.spd); simTrimHoldSpeed(); simTrimHeld.pitch = null; }
  }
}

function simStartGround() {
  _simOnGnd = true;              // 바퀴가 붙은 채 시작한다 — 바람에 밀리지 않는다
  S.vs = 0; S.spd = 0; simLat = 0; simAcc = 0; simVsAcc = 0; simFlareVs = 0; simFlareVyVs = 0; _flareV0 = null; simNr = 100; simNrRel = 0;
  S.pit = 0; S.bnk = 0; bankTarget = 0;
  S.tq = 0;                      // 레버를 내려 둔 상태에서 올리며 뜬다
  simSetOnGround();              // 지면 높이 = AGL 0
}

// ── 그 자리 지면에 세운다(AGL 0) ──
// SIM 을 땅에서 켤 때와 비행계획의 출발지(ORIGIN)로 옮길 때. 지형 타일이 아직 안 왔으면
// 우선 아는 값(모르면 해수면)에 세우고, 타일이 오면 그 표고로 다시 맞춘다 — 그사이 떠올랐거나
// 다른 자리로 옮겨 갔으면 손대지 않는다.
let _simGndTimer = null;
function simSetOnGround() {
  const lat = S.lat, lon = S.lon;
  simTerrainFt(lat, lon);
  S.alt = simFloorFt();          // 함정 갑판 위면 갑판에
  if (_simGndTimer) { clearInterval(_simGndTimer); _simGndTimer = null; }
  try { updateAcOnMap(); } catch (e) { _swallow(e); }
  if (_simGndFresh) return;
  const placed = S.alt;
  let n = 0;
  _simGndTimer = setInterval(() => {
    if (++n > 40) { clearInterval(_simGndTimer); _simGndTimer = null; return; }   // 12초 기다리고 그만
    simTerrainFt(lat, lon);
    if (!_simGndFresh) return;
    clearInterval(_simGndTimer); _simGndTimer = null;
    if (Math.abs(S.alt - placed) < 2 && !(S.vs > 0) && distance(S.lat, S.lon, lat, lon) < 0.05) {
      S.alt = simFloorFt();
      try { updateAcOnMap(); } catch (e) { _swallow(e); }
    }
  }, 300);
}
// 항공기를 그 자리 지면에 멈춰 세운다 — 비행계획의 출발지로 옮길 때(06-nav.js)
function acPlaceOnGround() {
  if (simModeOn) { simStartGround(); return; }
  S.spd = 0; S.vs = 0; S.bnk = 0; bankTarget = 0;
  S.pit = pitchFromSpd(0);
  simSetOnGround();
}

function toggleSimMode(on, opt) {
  simModeOn = (on === undefined) ? !simModeOn : !!on;
  try { if (typeof simCamTx !== 'undefined') simCamTx = null; } catch (e) { _swallow(e); }   // 시점 전환 효과는 SIM 을 켜고 끌 때 거둔다
  gaOn = false; vsModeOn = false; tdOn = false; try { updateGaBtn(); } catch (e) { _swallow(e); }
  if (simModeOn) {
    // 사이클릭·페달의 가운데를 지금 자리로(처음 잡은 가운데가 밀린 자리였을 수 있다 — 12-joystick.js)
    try { joyRecenterCyclic(); } catch (e) { _swallow(e); }
    // 들어올 때는 AFCS 를 놓는다 — 상위모드는 들어온 뒤 조종사가 다시 건다
    // (걸면 그 축은 AFCS 가 몰고 조종간 값은 무시한다 — simAfcsLat·simAfcsVert)
    try { if (navApOn) toggleNavAp(); } catch (e) { _swallow(e); }
    try { if (gspdOn) toggleGspd(); } catch (e) { _swallow(e); }
    // GSPD 를 풀고 타력으로 옆·뒤로 가던 중이면 그 속도를 SIM 조종으로 넘겨 받는다
    // (타력 비행과 SIM 조종이 같은 속도를 함께 쓰지 않게)
    if (gspdCoasting) { S.spd = gspdActFwd; simLat = gspdActLat; gspdCoasting = false; }
    try { if (gsOn) toggleGs(); } catch (e) { _swallow(e); }
    hdgSelOn = false; rollApOn = false; altHoldOn = false; crhtOn = false; simIasOn = false; _rcLevPrev = null; simYawRate = 0; _simKePowered = false; _simKeVsF = 0; _rcYawBuf = []; _rcT = 0;
    _simOnDeck = false; _simOnGnd = false;
    _simEngBtn = 2; simOeiT = 0; simOeiMode = 'HI'; simNrRel = 0; simNr = 100; simRbs = { r: 0, p: 0 };
    try { simEngApply(true); } catch (e) { _swallow(e); }    // 상부 콘솔(TQS · 레버 · TRAINING)대로 엔진 상태
    try { updateHoverBtns(); } catch (e) { _swallow(e); }
    // 손을 떼면 그 자리에서 날던 대로 — 지금 자세를 그대로 이어받는다
    bankTarget = S.bnk;
    simTrimReset();
    try { if (!simNearGround()) simTrimHoldSpeed(); } catch (e) { _swallow(e); }   // 공중이면 지금 속도를 지키는 자세로 트림 — 들어가는 순간 기수가 튀지 않게
    simAcc = 0; simVsAcc = 0; simFlareVs = 0; simFlareVyVs = 0; _flareV0 = null; simNr = 100; // 지금 날던 대로 이어 간다
    simLookReset();
    // 지금 날고 있는 상태를 유지할 만큼의 토크로 레버를 맞춰 둔다(진입 충격 방지)
    const add = simTqForVs(S.vs || 0);
    S.tq = Math.max(0, Math.min(mtaNow(), tqRequired() + add)); simTqCmd = S.tq;
    if (!S.running) toggleSim();        // 멈춰 있으면 바로 날기 시작한다
    // 땅에서 시작할지는 따로 주지 않으면 지금 자리로 정한다(지면 가까이면 땅에서)
    const ground = (opt && typeof opt.ground === 'boolean') ? opt.ground : simNearGround();
    if (ground) simStartGround();
    try { if (acFixedWing()) fwSimEnter(ground); } catch (e) { _swallow(e); }   // 고정익 — 날던 대로(받음각 · 경로각 · 파워 레버)
    simEnterView();
  } else {
    simExitView();
    simIasOn = false;                    // 평소에는 속도가 늘 IAS 로 난다
    // 손을 뗀 자리에서 수평으로 돌려 놓는다(기울어진 채 남지 않게)
    bankTarget = 0; S.vs = 0; simLat = 0; simAcc = 0; simVsAcc = 0; simFlareVs = 0; simFlareVyVs = 0; _flareV0 = null; simNr = 100;
    simLookReset();
    selHdg = ((Math.round(hdgInd()) + 359) % 360) + 1;
  }
  engReset();                    // 엔진 과도 응답 · 옆 무게중심 자세는 켜고 끌 때 처음부터(14e)
  if (!simModeOn) wsClear();     // SIM 을 끄면 마이크로버스트도 거둔다(14f — SIM 에서만 셈한다)
  updateSimModeBtn();
  try { updateApInhibit(); } catch (e) { _swallow(e); }
  try { syncVStick(); } catch (e) { _swallow(e); }      // 화면 조종간은 SIM 에서만
}

// ── 바깥 그림도 조종석에서 보는 대로 ──
// SIM 모드에서는 지도 창을 3D 로 바꾸고 항공기를 따라가게 한다. 바꾸기 전
// 상태를 적어 두었다가 모드를 끄면 그대로 되돌린다.
let _simView = null;
function simEnterView() {
  if (_simView) return;
  const sides = panelSides();
  const get = panelGet;
  const v = { side: null, was: null, follow: followMode, overlay: false };
  if (!sides.some(k => get(k) === 'm3d')) {
    const mapSide = sides.find(k => get(k) === 'map');
    if (mapSide) { v.side = mapSide; v.was = 'map'; }
    else if (typeof _view3dOn !== 'undefined' && !_view3dOn) {
      // 지도 창이 아예 없으면 2D 위에 겹쳐 띄운다
      try { toggle3dMap(); v.overlay = true; } catch (e) { _swallow(e); }
    }
  }
  _simView = v;
  if (v.side) { try { selectPanel(v.side, 'm3d', true); } catch (e) { _swallow(e); } }
  // 조종석 시야이므로 항공기를 따라가야 한다
  try { if (!followMode) toggleFollow(); } catch (e) { _swallow(e); }
  try { syncChinView(); } catch (e) { _swallow(e); }
}
function simExitView() {
  const v = _simView; _simView = null;
  try { if (typeof simExtView !== 'undefined') simExtView = false; } catch (e) { _swallow(e); }   // 다음에는 1인칭부터
  try { _apply3dRoll(); } catch (e) { _swallow(e); }
  try { syncChinView(); } catch (e) { _swallow(e); }
  try { _ml3dSimCameraOff(); } catch (e) { _swallow(e); }   // 1인칭 카메라(롤·90° 너머)를 되돌린다
  try { _update3dMarker(); } catch (e) { _swallow(e); }     // 제 마커를 다시 보인다
  if (!v) return;
  if (v.side) { try { selectPanel(v.side, v.was, true); } catch (e) { _swallow(e); } }
  if (v.overlay) { try { if (_view3dOn) toggle3dMap(); } catch (e) { _swallow(e); } }
  try { if (followMode !== v.follow) toggleFollow(); } catch (e) { _swallow(e); }
}

// ── 상승 효율(Vy) ──
// PERF 가 뽑는 최대상승속도(Vy)에서 상승률이 가장 크고, 그보다 빠르거나
// 느려질수록 같은 토크로도 덜 오른다. 제자리 호버나 고속 순항에서 같은
// 토크로 똑같이 오르던 것을 바로잡는다.
function simVyKt() {
  let vy = 70;
  try {
    const p = (typeof perfVy === 'function') ? perfVy() : null;
    if (Number.isFinite(p) && p > 20) vy = p;
  } catch (e) { _swallow(e); }
  return vy;
}
// 남는 토크(%) → 상승·강하율(fpm) — 곧게 비례
// 무게 보정 — 상승률은 '남는 동력 ÷ 무게' 다. 기준(PERF 16,000lb)보다 무거우면 같은 남는 토크로 덜 오르고,
// 오토로테이션 강하율(필요 동력 ÷ 무게)도 그만큼 바뀐다 — 필요 토크가 이미 무게·밀도고도를 담고 있어
// 결과는 √(무게/밀도) 꼴로 커진다(무겁고 덥고 높을수록 빨리 내려간다).
const CLIMB_WT_REF = 16000;
function simWtK() {
  let w = CLIMB_WT_REF;
  try { if (typeof perfWeightLb === 'function') w = perfWeightLb(); } catch (e) { _swallow(e); }
  return clamp(CLIMB_WT_REF / (w || CLIMB_WT_REF), 0.7, 1.4);
}
function simVsForTq(dTq) {
  const k = simWtK();
  if (dTq > 0) return Math.min(SIM_VS_UP_MAX, climbFpmUp() * k * dTq);
  return Math.max(-SIM_VS_DN_MAX, -k * simFpmDn(-dTq));
}
// 위의 역 — 그 상승·강하율에 드는 남는 토크(%)
function simTqForVs(vs) {
  const k = simWtK();
  if (vs > 0) return Math.min(vs, SIM_VS_UP_MAX) / (climbFpmUp() * k);
  return -simTqDn(-vs / k);
}
// ── 바람 ── SIM 의 S.spd(앞) · simLat(오른쪽)은 대기속도다. 땅에 대한 속도 = 대기속도 + 바람.
// 땅에 대한 속도가 0(제자리)일 때의 대기속도 — 맞바람이면 앞(+), 오른쪽에서 불면 오른쪽(+).
// air 를 주면 공중(true)·바퀴가 붙음(false)으로 치고, 주지 않으면 지금 상태(windEffectFactor)로 셈한다.
function simWindRel(air) {
  const f = (air === undefined) ? windEffectFactor() : (air ? 1 : 0);
  if (!f || !(windSpd > 0)) return { fwd: 0, lat: 0 };
  // 돌풍(29-env.js) — 세기 · 방향이 흔들린다
  const gu = (typeof envGustNow === 'function') ? envGustNow() : { dk: 0, dd: 0 };
  const ws = Math.max(0, windSpd + gu.dk), r = (windDir + gu.dd - S.hdg) * D2R;
  return { fwd: f * ws * Math.cos(r), lat: f * ws * Math.sin(r) };
}
// 대기속도(kt) — 필요 동력·VNE 가 쓴다. GSPD 중에는 S.spd 가 땅에 대한 속도라 바람을 더한다.
function simAirspeed() {
  if (gspdOn || gspdCoasting) {
    const w = _simOnGnd ? { fwd: 0, lat: 0 } : simWindRel(true);
    return Math.hypot(gspdActFwd + w.fwd, gspdActLat + w.lat);
  }
  return Math.hypot(S.spd, simLat);
}

// 한 적분 구간(dt초)의 조종 입력 적용. simStep 안에서 불린다.
// ══ GOD 모드 — 지형을 살펴볼 때(Cockpit 아래 ⚡ GOD 단추) ══
//   비행 모델을 건너뛰고 조종 입력을 곧바로 움직임으로 옮긴다(관성 · 출력 · 자세 없음):
//   · 컬렉티브(고정익은 스로틀) — 가운데(50%)가 기준: 가운데면 그 고도를 지키고, 위로 올리면 오르고 아래로 내리면 내린다(끝까지 ±GOD_VS_FPM)
//     켜는 순간 화면 STICK 레버는 가운데로 옮겨 둔다(바로 오르내리지 않게) · 조이스틱 레버는 가운데로 옮기면 멈춘다
//     · 가운데로 돌아오는 축이면 그 축 값 그대로
//   · 사이클릭(요크) — 앞뒤로 밀면 그만큼 곧바로 앞 · 뒤로(±GOD_SPD_KT) · 좌우는 옆으로(±GOD_SIDE_KT)
//   · 페달(러더) — 평소 페달 최대 요율(SIM_YAW_RATE)의 2배로 돈다
//   · 땅 · 갑판 아래로는 내려가지 않는다 · 바람에 밀리지 않는다(07-sim.js 가 godN · godE 로 움직인다)
const GOD_VS_FPM = 6000, GOD_SPD_KT = 250, GOD_SIDE_KT = 120, GOD_YAW_K = 2, GOD_DEAD = 0.05, GOD_LEV_MID = 0.5, GOD_LEV_DEAD = 0.08;   // 레버 가운데 ±8% 는 멈춤(고도 유지)
let godOn = false, godN = 0, godE = 0;
function _godLever() {   // 세워 두는 레버(0 … 1)면 그 자리, 가운데로 돌아오는 축이면 null
  try {
    if (vStickActive()) return vStick.coll;
    const c = (typeof joyAxes === 'object' && joyAxes) ? joyAxes.coll : null;
    if (c && c.abs) return (joyAxRaw('coll') + 1) / 2;
  } catch (e) { _swallow(e); }
  return null;
}
function godToggle(on) {
  const want = on === undefined ? !godOn : !!on;
  if (want && !simModeOn) { try { toggleSimMode(true, { ground: S.alt <= simGroundFt() + 0.5 }); } catch (e) { _swallow(e); } }
  godOn = want && simModeOn;
  try { setSimSpeed(godOn ? 8 : 1); } catch (e) { _swallow(e); }   // GOD — 8배속(빨리 둘러본다) · 끄면 1배속
  if (godOn) { try { if (vStickActive()) { vStick.coll = GOD_LEV_MID; if (typeof vStickRender === 'function') vStickRender(); } } catch (e) { _swallow(e); } godN = 0; godE = 0; simLat = 0; uiToast('⚡ GOD 모드 (8배속) — 컬렉티브로 곧바로 오르내림 · 사이클릭으로 곧바로 이동 · 페달 2배', 'ok', 2600); }
  else {
    // 끄면 지금 자리 · 속도에서 비행 모델로 이어 간다(레버 · 자세를 맞춘다)
    godN = 0; godE = 0; S.vs = 0; S.spd = Math.max(0, S.spd || 0); simLat = 0; simAcc = 0; simVsAcc = 0;
    const gnd = simGroundFt(), onGnd = S.alt <= gnd + 0.5;
    try {
      if (acFixedWing()) fwSimEnter(onGnd);
      else if (onGnd) simStartGround();
      else { S.tq = Math.max(0, Math.min(mtaNow(), tqRequired())); simTqCmd = S.tq; simTrimHoldSpeed(); }
    } catch (e) { _swallow(e); }
  }
  try { if (typeof ckFixedBtnsOrder === 'function') ckFixedBtnsOrder(); } catch (e) { _swallow(e); }
}
function godStep(dt) {
  const a = simModeAxes(), dz = x => Math.abs(x) <= GOD_DEAD ? 0 : Math.sign(x) * (Math.abs(x) - GOD_DEAD) / (1 - GOD_DEAD);
  // 레버 — 가운데(50%)에서 위 · 아래로 민 만큼(끝 = ±1) · 가운데 근처(±8%)는 0 · 가운데로 돌아오는 축(레버가 아닌 것)은 그 축 값 그대로
  const lev = _godLever(), ldz = x => Math.abs(x) <= GOD_LEV_DEAD ? 0 : Math.sign(x) * (Math.abs(x) - GOD_LEV_DEAD) / (1 - GOD_LEV_DEAD);
  const up = lev != null ? clamp(ldz((lev - GOD_LEV_MID) / GOD_LEV_MID), -1, 1) : (a.coll || 0);
  simTerrainFt();
  const deck = simDeckFt(), gnd = deck == null ? simGroundFt() : Math.max(simGroundFt(), deck);
  let vs = (lev != null ? up : dz(up)) * GOD_VS_FPM;
  if (S.alt <= gnd + 0.5 && vs < 0) { vs = 0; S.alt = gnd; }
  S.vs = vs;                                            // 고도는 07-sim.js 가 S.vs 로 적분한다
  // 화면 STICK 은 평소 자세 한계(피치 ±10°)로 줄여 넘기므로, GOD 에서는 손이 민 거리(끝까지 = 1)를 그대로 쓴다
  let cp = a.pitch || 0, cr = a.roll || 0;
  try { if (vStickActive() && (vStick.pitch || vStick.roll)) { cp = vStick.pitch; cr = vStick.roll; } } catch (e) { _swallow(e); }
  const fwd = dz(cp) * GOD_SPD_KT, side = dz(cr) * GOD_SIDE_KT;
  S.hdg = normA(S.hdg + dz(a.yaw || 0) * SIM_YAW_RATE * GOD_YAW_K * dt);
  const ch = Math.cos(S.hdg * D2R), sh = Math.sin(S.hdg * D2R);
  godN = fwd * ch - side * sh; godE = fwd * sh + side * ch;
  S.spd = Math.abs(fwd); simLat = 0; S.pit = 0; S.bnk = 0; try { bankTarget = 0; } catch (e) { _swallow(e); }
  try { S.tq = Math.max(0, Math.min(mtaNow(), tqRequired())); simTqCmd = S.tq; } catch (e) { _swallow(e); }
  _simOnGnd = S.alt <= gnd + 0.5;
}
function simFly(dt) {
  try { gaStep(dt); } catch (e) { _swallow(e); }
  try { tdStep(dt); } catch (e) { _swallow(e); }
  if (!simModeOn || !(dt > 0)) return;
  if (godOn) { godStep(dt); return; }                   // GOD 모드 — 비행 모델 대신 곧바로
  if (acFixedWing()) { fwFly(dt); return; }   // 고정익(CN-235 · 42-cn235.js)
  appHookRun('simFlyStep', dt);         // 기종 자동 조종 셈을 같은 시뮬 걸음에(63h S-92 SAR)
  const a = simModeAxes();
  // 사이클릭 멈춤쇠(TUNE.afcsAc breakout — S-92) — AFCS 가 피치를 쥐고 있으면 조종간을 그만큼 넘게 밀어야 손이 들어간다(손 떨림 · 축 치우침은 무시)
  { const bo = simAfcsK('breakout', 0), ap = Math.abs(a.pitch); if (bo > 0 && simAfcsPitch()) a.pitch = ap <= bo ? 0 : Math.sign(a.pitch) * (ap - bo) / (1 - bo); }

  // 땅에 붙어 있는가 — 지면 위에서는 자세를 줘도 미끄러지지 않는다
  simTerrainFt();                       // 발밑 높이를 새로 읽어 둔다
  const deck = simDeckFt();             // 함정 위면 갑판(윗면) 높이
  const gnd = (deck == null) ? simGroundFt() : Math.max(simGroundFt(), deck);
  // 흔들리는 갑판에 앉아 있으면(바퀴가 떨어질 만큼 레버를 올리지 않았으면) 갑판을 따라 오르내린다
  if (_simOnDeck && deck != null && shipMotionOn() &&
      S.alt - gnd < 3 && S.tq < hoverPowerTq() + LOW_BAND[1]) { S.alt = gnd; if (S.vs < 0) S.vs = 0; }
  // 팬더 HARPOON 이 갑판 격자에 걸려 있으면 뜨지 않는다(48c-panther-sys.js)
  if (_simOnDeck && deck != null && typeof panHarpoonLocked === 'function' && panHarpoonLocked() && S.alt - gnd < 6) { S.alt = gnd; if (S.vs > 0) S.vs = 0; }
  const onGnd = S.alt <= gnd + 0.5;
  // 갑판에 앉은 헬기가 느끼는 갑판 자세(롤·피칭)
  const deckAtt = onGnd && _simOnDeck ? shipDeckAttitude(S.hdg) : { pitch: 0, bank: 0 };
  // 막 땅에 닿았다 — 그 순간의 강하율·속도를 알린다(오토로테이션 착지 연습)
  if (onGnd && !_simOnGnd && S.running) {
    simTouchdown(S.vs, S.spd);
    if (simParkBrake && S.spd > 5) {      // 활주 착륙 — 부서지지는 않지만 경고
      simParkWarn = 6;
      uiToast('PARKING BRAKE SET — 활주 착륙', 'err', 4000);
    }
  }
  if (simParkWarn > 0) simParkWarn = Math.max(0, simParkWarn - dt);
  // 뜨는 순간 바람이 실리고(대기속도 = 땅에 대한 속도 − 바람), 앉는 순간 빠진다 — 속도가 튀지 않게 넘겨 준다
  if (onGnd !== _simOnGnd && !gspdOn && !gspdCoasting) {
    const w = simWindRel(true), k = onGnd ? -1 : 1;
    S.spd += k * w.fwd; simLat += k * w.lat;
  }
  _simOnGnd = onGnd;
  // 갑판에 내려앉거나 뜨는 순간 — 속도의 기준(함정 ↔ 땅)을 넘겨 준다
  const onDeck = onGnd && deck != null && deck >= simGroundFt();
  if (onDeck !== _simOnDeck) { simDeckHandoff(onDeck); _simOnDeck = onDeck; }
  // 항공역학 보완(14d-simaero.js) — 무게 · 무게중심 자세 · 하중배수 · 옆미끄럼 · 지형풍
  aeroPre(dt, onGnd);

  // 상승률 가운데 감속이 돌려준 몫(운동에너지)은 빼고 본다 — 이미 속도로 치른
  // 것을 또 치르면 감속 → 상승 → 감속 이 되먹임으로 번진다.
  const vsKe0 = simKeVs(onGnd);
  const vsPow = S.vs - vsKe0 - Math.max(simFlareVs, simFlareVyVs) - aero.wApplied;   // 출력(토크)이 만든 상승률(플레어 · 지형풍 몫도 뺀다)

  // GSPD 가 걸려 있으면 자세·속도는 GSPD 가 맡는다 — 조종간 좌우·전후는
  // 07-sim.js 의 GSPD 수렴에서 fly-through 로 쓰인다(simGspdStick).
  // 페달·컬렉티브는 그대로 조종사 몫이다.
  if (gspdOn) { _simKePowered = false; _simKeVsF = 0; }
  if (!gspdOn) {
    // 조종간 값에 트림을 더한다 — 가운데 두어도 트림 자세를 지킨다
    const cl = v => clamp(v, -1, 1);
    simTrimSlew(dt);
    const bnk0 = S.bnk, pit0 = S.pit;   // ASE Hover follow — 이 구간의 자세 변화 빠르기를 잰다
    const roll = cl(a.roll + simTrimEff('roll', a.roll) / SIM_BANK_MAX);
    const pitch = cl(a.pitch + simTrimEff('pitch', a.pitch) / SIM_PITCH_MAX);
    // 3점 접지 — 땅에서 토크가 LIGHT ON WHEELS 아래면 바퀴 셋이 받치고 있다. 트림·회전익 특성은
    // 자세를 바꾸지 못하고, 조종간으로 기수를 들거나 숙일 때만 움직인다(뱅크는 0).
    const gnd3 = onGnd && S.tq < hoverPowerTq() + LOW_BAND[0];
    // 후퇴익 실속 — VNE(흰수리는 경사를 주면 더 낮은 블레이드 실속 속도 — 14c simRbsIas)를 넘긴 만큼 후퇴익 쪽으로 구르고 기수가 드는 몫이 쌓인다(넘지 않으면 풀린다)
    {
      const ov = onGnd ? -10 : Math.min(20, simAirspeed() - simRbsIas());
      if (ov > 0) {
        simRbs.r = Math.min(RBS_MAX_ROLL, simRbs.r + RBS_ROLL * ov * dt);
        simRbs.p = Math.min(RBS_MAX_PITCH, simRbs.p + RBS_PITCH * ov * dt);
      } else { const k = Math.min(1, dt / 1.5); simRbs.r -= simRbs.r * k; simRbs.p -= simRbs.p * k; }
    }

    // ── 사이클릭 좌우 → 뱅크 ──
    // HDG·NAV 가 걸려 있으면 뱅크는 AFCS 가 잡는다(07-sim.js) — 조종간 좌우는 무시한다.
    if (!simAfcsLat()) {
      simTf = (rcOn('transverse') && !onGnd && !simCoax()) ? -rotorSign() * RC_TF_BANK * rcTransverseK(simAirspeed()) * (aseOn ? RC_TF_ASE : 1) : 0;
      const hk = simHydK();
      const bTgt = (gnd3 ? 0 : roll * SIM_BANK_MAX * (hk < 1 ? 0.7 : 1)) + deckAtt.bank + rotorSign() * simRbs.r + simTf + (onGnd ? 0 : simTurb.r + aeroSlipRoll() + engFuelRoll() + envSimRoll() + aero.uR);   // simTurb — 돌풍 난류 · 옆미끄럼 상반각 효과 · aero.uR 흰수리 AP OFF 무안정(14d)
      const dB = bTgt - S.bnk;
      S.bnk += Math.sign(dB) * Math.min(Math.abs(dB), SIM_ROLL_RATE * hk * simHand('roll') * dt);   // 유압이 없으면(Bell HYD BOOST) 조종이 무겁고 굼뜨다
      bankTarget = S.bnk;           // 모드를 빠져나가도 자세가 튀지 않게
    }

    // ── 사이클릭 전후 → 피치 ──
    // 조종간을 밀면(+) 기수가 내려간다. S.pit 은 기수 올림이 +.
    // IAS 가 걸려 있으면 기준은 IAS 자세다 — 조종간 몫만큼 벗어났다가(트림은 쓰지 않는다),
    // 놓으면 그 자세로 천천히 돌아온다.
    let pTgt = -pitch * SIM_PITCH_MAX, pRate = SIM_PITCH_RATE * simHand('pitch');   // S-92 · KA-32 — 무거워 더디다
    if (simAfcsPitch()) {
      pTgt = clamp((simAltPitch() ? simAltPitchTgt(!!a.pitch) : simIasPitch(!!a.pitch)) - a.pitch * SIM_PITCH_MAX, -SIM_PITCH_MAX, SIM_PITCH_MAX);
      if (!a.pitch) pRate = SIM_IAS_RATE;
    } else simKuhPitHeld = null;   // 흰수리 fly-through 기준 자세(14c-simrotor.js simKuhFlyBase)
    // 회전익 특성 — 컬렉티브·페달이 피치로 옮겨 간다. IAS·G/A·T/D 처럼 AFCS 가 자세를 잡고 있으면 AFCS 가 메운다
    if (!simAfcsPitch()) pTgt += rcPitchOff(rcAxes(a));
    // 블로우 백(flapback) — 전진하며 8~10kt 를 지나면 원판이 뒤로 젖혀져 기수가 2.5° 들린다. 후진 비행에는 없다.
    //  · ASE 꺼짐: 들린 채 남는다 — 조종사가 조종간(또는 트림)으로 한 번 더 밀어 줘야 한다(들린 만큼 속도도 준다).
    //  · ASE 켜짐: SAS 가 잡아 준다 — 10~15kt 에서 한 번 들렸다가 18kt 에서 사라지고, 속도 기준은 그대로다.
    const pBase = pTgt;
    simBb = (rcOn('blowback') && !onGnd && !simAfcsPitch()) ? RC_BLOWBACK * rcBlowbackK(S.spd, aseOn) : 0;
    pTgt += simBb;
    if (gnd3) pTgt = -a.pitch * SIM_PITCH_MAX;
    pTgt += deckAtt.pitch;               // 흔들리는 갑판 위에서는 갑판 자세를 따른다
    pTgt += simRbs.p;                    // 후퇴익 실속 — 기수가 든다
    // 땅 위에서는 바퀴가 받치므로 위아래 10° 까지만 기운다
    if (!onGnd) pTgt += simTurb.p + simCgPitch();   // 돌풍 난류 · Bell 무게중심(뒤면 기수가 든다)
    pTgt += aeroPhugoid(dt, onGnd);      // AFCS 없이 나는 장주기 피치 진동 · 속도 안정(14d)
    pTgt += aero.uP;                     // 흰수리 AP OFF 무안정 — 자세가 제자리에 서지 않는다(14d aeroUnaugStep)
    if (onGnd) pTgt = clamp(pTgt, -GND_PITCH_MAX, GND_PITCH_MAX);
    const dP = pTgt - S.pit;
    S.pit += Math.sign(dP) * Math.min(Math.abs(dP), pRate * simHydK() * dt);
    aseHoverFollow(a, onGnd, (S.bnk - bnk0) / dt, (S.pit - pit0) / dt);

    // ── 피치 → 속도 ──
    // 고도를 지키며 나는 헬기는 '자세 하나가 곧 속도' 다 — 수평 120kt,
    // 기수 2° 100kt, 6° 호버(01b-state-nav.js PITCH_SPD · 흰수리는 HUMS 실측 — 수평 112kt · 1.8° 92kt · 5.1° 호버). 그 속도로 천천히 수렴한다.
    // 기수를 더 들면 뒤로도 간다(7.6° ≈ −40kt). 감속 강하(레버를 내린 채)면 7.5° 35kt 에서 멎는다.
    // 오르내리는 동안에도 같은 자세면 같은 속도로 수렴한다(상승·강하로 어긋나지 않는다).
    // 상승 파워에서는 기수 5° 가 80kt(수평 비행에서는 4°) — 남는 토크만큼(10% 에서 다) 1° 를 덜 들어 본다
    // (상승률로 가르면 감속 → 상승 → 감속 으로 되먹임이 생긴다)
    const manual = !simAfcsPitch() && !simAfcsVert() && S.spd > 40;   // 조종사가 직접 몰 때(40kt 위)만
    // 상승 중 자세에 따른 속도 차 — 남는 토크만큼 같은 자세에서 빠르다. 오르내림이 500fpm 아래면 없다
    // (강하 쪽은 '자세가 곧 속도' 그대로 — 강하 파워에서 기수를 들면 남은 속도에 정비례해 준다)
    const vsK = clamp(((S.vs || 0) - TQ_KT_VS0) / (TQ_KT_VS1 - TQ_KT_VS0), 0, 1);   // 오를 때만(가라앉는 중의 남는 토크는 속도가 되지 않는다 — RPM LOW 등)
    const tqKt = manual ? vsK * clamp(TQ_KT * (S.tq - tqRequired()), 0, TQ_KT_MAX) : 0;
    // 남는 출력이 낸 속도차(자세가 정한 속도보다 빠른 몫)는 엔진이 치른다 — 고도와 맞바꾸지 않는다(simKeVs)
    // 속도 기준 자세 — 트림이 잡고 있으면 블로우 백 들림은 빼고 본다(트림 자세 그대로)
    const pitRef = (aseOn && simBb > 0 && S.pit > pBase) ? Math.max(pBase, S.pit - simBb) : S.pit;   // ASE 일 때만 속도 기준을 지킨다
    _simKePowered = tqKt > 0 && S.spd >= spdFromPitch(pitRef) - 0.5;
    // 감속 강하(접근) — 수평 비행 파워보다 레버를 내린 채(5% 모자라기 시작해 10% 에서 다) 기수를 들면
    // 감속 강하의 자세-속도(7.5° → 35kt)를 따른다. 수평 파워로 받치면 다시 수평 비행의 식(6° 호버)으로 더 준다
    const descK = (!simAfcsPitch() && !simAfcsVert() && !onGnd) ? clamp((tqRequired() - S.tq - DESC_TQ) / DESC_TQ, 0, 1) : 0;
    const vPit = spdFromPitch(pitRef), vDesc = Math.max(vPit, spdFromPitchDesc(pitRef));
    // 옆미끄럼 항력만큼 덜 나가고, 후방 사이클릭(후진 · 배풍)이 끝나면 그보다 빠르게 뒤로 가지 못한다(14d)
    const sTgt = clamp(aeroSpdLim(vPit + descK * (vDesc - vPit) + tqKt - aeroSlipDragKt(), onGnd), SIM_SPD_BACK, SIM_SPD_MAX);
    if (onGnd) {
      // 바퀴로 구른다 — 토크 20% 를 넘기면 천천히 앞으로, 사이클릭을 민 만큼 더 빨리
      let acc;
      if (simParkBrake) {
        acc = -Math.min(GND_PARK_BRK, Math.abs(S.spd) / dt) * Math.sign(S.spd);
      } else if (simEmerBrake) {                            // EMER — 스페이스보다 세고 파킹 SET 보다 약하다
        acc = -Math.min(GND_EMER_BRK, Math.abs(S.spd) / dt) * Math.sign(S.spd);
      } else if (S.tq >= GND_TQ_ROLL && !simWheelBrake) {
        acc = GND_CREEP * (S.tq - GND_TQ_ROLL) + GND_CYC_ACC * (-S.pit) - GND_DRAG * S.spd;
      } else {
        // 기수를 들고(10° 에서 다) 레버를 내리면 에어로다이나믹 브레이크 — 자연 감속의 3배
        const aero = S.tq < GND_TQ_ROLL ? 1 + GND_AERO_K * clamp(S.pit / GND_PITCH_MAX, 0, 1) : 1;
        const brk = Math.max(S.tq < GND_TQ_ROLL ? GND_BRAKE * aero : 0, simWheelBrake ? GND_WHEEL_BRK : 0);
        acc = -Math.sign(S.spd) * Math.min(brk, Math.abs(S.spd) / dt);
      }
      if (S.spd + acc * dt < 0) acc = -S.spd / dt;          // 뒤로는 구르지 않는다
      simAcc = acc;
    } else {
      // 가감속은 점점 커진다 — 기수를 들면 감속이, 숙이면 가속이 갈수록 세진다
      const ds = sTgt - S.spd, acc0 = simAcc;
      const lim = simAccLimit(ds, pitRef);
      if (manual && S.tq < tqRequired() - DESC_TQ && ds < 0) {
        // 강하 파워에서 기수를 들면 — 감속이 점점 세지지 않고 남은 속도에 정비례해 곧바로 준다
        simAcc = Math.max(-lim.max, ds * DESC_DEC_K * SIM_RATE_K / SIM_DEC_TIME);
      } else {
        simAcc = simJerkStep(ds, simAcc, dt, lim.max, lim.jerk, 1, lim.jerk * JERK_RELEASE);
      }
      // 흰수리 — HUMS 실측 가감속(14c simKuhAcc): 자세가 정한 속도로 곧장 가지 않고, 숙인(든) 각만큼 초당 몇 kt 씩 붙는다
      const wK = simKuhDynW(false);
      if (wK > 0) simAcc += (simKuhAcc(acc0, pitRef, dt) - simAcc) * wK;
    }
    // 사이클릭 여유 · 옆미끄럼 항력(14d) — 속도에만 걸고 가감속 상태(simAcc)에는 쌓지 않는다
    S.spd = clamp(S.spd + (onGnd ? simAcc : aeroAccLim(simAcc, simKuhDynW(false))) * dt, SIM_SPD_BACK, SIM_SPD_MAX);
    // 자세가 정한 속도와의 차이 → 오르내림(simKeVs)
    if (onGnd) _simKeVsF = 0;
    else {
      // 운동에너지 ↔ 위치에너지 — 상승률 = −η·V·a/g. 감속(줄어드는 ½V²)은 고도로 돌아오고 가속은 고도로 치른다.
      // 같은 η 를 양쪽에 쓰므로 줄였다 늘리면 고도가 제자리로 돌아온다(에너지 보존). 가감속의 빠르기(자세 배율·
      // 감속 시간 배율)는 이미 a 에 들어 있어 따로 곱하지 않는다 — 감속이 느리면 강하율 감소도 그만큼 느리고 오래 간다.
      const accUp = S.spd * simAcc > 0;                           // 속도 크기가 느는 쪽(가속)
      let ke = -SIM_KE_ETA * SIM_KE_FPM * S.spd * simAcc;
      if (_simKePowered && accUp) ke = 0;                        // 남는 출력이 낸 속도차(그 속도까지 붙는 가속)는 엔진 몫 — 감속은 그대로 고도로 돌아온다
      // 남는 출력(수평 비행 토크보다 많이)을 걸고 가속할 때는 엔진이 속도를 낸다 — 고도로 치르지 않는다
      // (남는 토크 0 → 5% 사이에서 서서히). 수평 비행 출력에서 기수를 숙여 가속하면 종전대로 고도로 치른다.
      // 그래서 같은 토크로 이륙 가속하면 Vy 까지 상승률이 점점 오르고(속도·TQ 효율), Vy 를 넘으면 상승 효율이 떨어져 준다.
      // (ALT·CRHT 가 출력을 몰 때는 빼고 — 그때는 AFCS 가 가속에 드는 출력을 더 써서 고도를 지킨다)
      if (accUp && !simAfcsVert()) ke *= 1 - clamp((S.tq - tqRequired()) / KE_PWR_FREE, 0, 1);
      if (accUp && Math.abs(S.spd) < SPD_ETL_KT && S.tq >= hoverTqRef() + HOV_TO_MARGIN) ke = 0;   // 호버 이륙 가속(지금 높이의 호버 토크)
      // 전이양력 지대(20kt 언저리)를 지나며 가속할 때의 침하는 회전익 특성 — 끄면 없다
      // (지면효과(IGE)를 받는 40ft 이내에서만 — 그 위에서는 침하가 없다)
      if (accUp && Math.abs(S.spd) < SPD_ETL_KT && (!rcOn('etl') || S.alt - simGroundFt() > RC_IGE_FT)) ke = 0;
      _simKeVsF += (ke - _simKeVsF) * Math.min(1, dt / KE_TAU);
    }

    // ── 저속에서는 뱅크가 옆걸음이 된다 ──
    // 제자리에서 오른쪽으로 기울이면 기수는 그대로 둔 채 오른쪽으로 간다.
    // 속도가 붙으면 그 몫이 선회로 넘어간다(선회 자체는 07-sim.js 가 한다).
    const side = (1 - simTurnFrac()) * Math.sin(S.bnk * D2R) / Math.sin(SIM_BANK_MAX * D2R);
    // 회전익 특성 — 전이성향(translating tendency): 호버에서 CW 로터는 왼쪽, CCW 는 오른쪽으로 흐른다.
    // 그 몫은 뱅크 3° 가 내는 옆걸음과 같다 — 로터 반대 쪽으로 3° 기울여야 제자리를 지킨다.
    const drift = (rotorChar && !simCoax()) ? -rcLowK() * rotorSign() * (1 - simTurnFrac()) * Math.sin(RC_DRIFT_BANK * D2R) / Math.sin(SIM_BANK_MAX * D2R) : 0;
    const latTgt = onGnd ? 0 : clamp((side + drift) * SIDE_MAX_KT, -SIDE_MAX_KT, SIDE_MAX_KT);
    simLat += (latTgt - simLat) * Math.min(1, (onGnd ? 1.2 : SIDE_K) * dt);
  }

  // 꼬리로터 고장 — 페달이 듣지 않는다(아래 simTrFailStep 이 기수를 돌린다)
  if (simTrFail) a.yaw = 0;
  // PARKING BRAKE SET · 땅 위 — 바퀴가 묶여 기수가 돌지 않는다(페달 · 남아 있던 요율 모두 0)
  const parkHold = onGnd && simParkBrake;
  if (parkHold) { a.yaw = 0; simYawRate = 0; }
  // ── 페달 → 기수 ──
  // HDG·NAV 가 기수를 잡고 있으면 페달은 무시한다(선택 헤딩으로 되돌리며 싸운다)
  // 페달 요율은 곧바로 붙지 않고 SIM_YAW_TAU 로 따라붙고, 놓으면 같은 빠르기로 멎는다
  // NOSE WHEEL LOCK(팬더 하부 콘솔 — 48d simNoseLocked) — 땅 위에서 굴러가면 앞바퀴가 곧게 잡혀 페달로 거의 돌지 않는다(서 있으면 그대로)
  let nwK = 1; try { if (onGnd && Math.abs(S.spd) > 1 && typeof simNoseLocked === 'function' && simNoseLocked()) nwK = 0.1; } catch (e) { _swallow(e); }
  if (!simAfcsLat() && !parkHold) {
    const cyk = onGnd ? 1 : simCoaxYawK(S.tq, simAirspeed());   // KA-32 동축 — 오토로테이션 저속에서 페달이 약해지다 거꾸로
    simCoaxRevNote(cyk < 0 && Math.abs(a.yaw) > 0.3);
    simYawRate += (a.yaw * nwK * cyk * SIM_YAW_RATE * aeroTrK(onGnd) + aero.uY - simYawRate) * Math.min(1, dt / (SIM_YAW_TAU * simHand('yawTau')));   // NR 이 처지면 꼬리로터도 약하다(14d)
    if (Math.abs(simYawRate) < 0.01 && !a.yaw && !aero.uY) simYawRate = 0;
    if (simYawRate) {
      S.hdg = normA(S.hdg + simYawRate * dt);
      selHdg = ((Math.round(hdgInd()) + 359) % 360) + 1;
    }
  } else simYawRate = 0;
  // 회전익 특성 — 선회 중 1/2 볼 외활(skid): 볼이 선회 바깥쪽으로 반 볼 비킨다(20kt 위 · 뱅크 10° 에서 다)
  simSkidHalf = (rotorChar && !onGnd && !(simAfcsAny() && (typeof panCoordTurnOk !== 'function' || !acIs('as565') || panCoordTurnOk()))) ?   /* 팬더 — 선회 조화는 40kt 위(48d) */ -Math.sign(S.bnk) * Math.min(1, Math.abs(S.bnk) / 10) * (1 - rcLowK()) : 0;
  // 회전익 특성 — 컬렉티브 토크의 반작용으로 동체가 돈다(공중에서만). 호버 토크에서 벗어난 만큼 계속 돌고
  // 반대 페달(simYawRate)로 잡아 줘야 멎는다 — 실제로 걸린 컬렉티브(AFCS 가 몰 때 포함)를 쓴다
  const defl = rcCollDefl();
  // 0.5초 늦게 나타난다(RC_YAW_DELAY) — 레버를 움직인 뒤 토크 반작용이 동체를 돌리기까지
  _rcT += dt;
  _rcYawBuf.push({ t: _rcT, r: (rotorChar && !onGnd) ? rcYawRate(defl) : 0 });
  while (_rcYawBuf.length > 1 && _rcYawBuf[1].t <= _rcT - RC_YAW_DELAY) _rcYawBuf.shift();
  const yrDelayed = (_rcYawBuf[0].t <= _rcT - RC_YAW_DELAY + 1e-9) ? _rcYawBuf[0].r : 0;
  if (rotorChar && !onGnd && !simAfcsLat()) {
    const yr = yrDelayed;
    if (yr) { S.hdg = normA(S.hdg + yr * dt); selHdg = ((Math.round(hdgInd()) + 359) % 360) + 1; }
  }
  // NR 이 처진 만큼 꼬리로터가 주로터 토크를 다 받지 못해 로터 반대쪽으로 돈다(14d)
  if (!simAfcsLat() && !parkHold) { const ty = aeroTrYaw(onGnd); if (ty) { S.hdg = normA(S.hdg + ty * dt); selHdg = ((Math.round(hdgInd()) + 359) % 360) + 1; } }

  // 난류 · 꼬리로터 고장 · LTE(14-simmode.js simB206Hazards)
  try { simB206Hazards(dt, a, onGnd); } catch (e) { _swallow(e); }

  // ── 컬렉티브 → 토크 ──
  // 레버 자리가 곧 토크다. 토크는 천천히 따라 오른다(엔진·로터 관성).
  // 컬렉티브 축을 배정하지 않았으면 레버가 없는 셈이다 — 지금 고도를 지킬
  // 만큼만 걸어 둔다(조이스틱 없이 켰다고 저절로 떠오르지 않게).
  // ALT·CRHT 가 걸려 있으면 레버는 무시하고 AFCS 가 출력(토크)으로 고도를 지킨다
  // (simAfcsVsCmd) — 고도를 곧바로 옮기지 않는다. 기수를 숙여 가속하면 운동에너지로
  // 바뀐 만큼 고도가 빠지려 하고, 뱅크를 주면 필요 토크가 늘어 가라앉으려 한다. 그만큼
  // 토크를 더 써서 고도를 되찾는다 — 출력이 따라붙는 동안 고도가 조금 빠졌다 돌아온다.
  const vert = simAfcsVert();
  // 화면 조종간을 쓰면 컬렉티브는 그 레버(세워 두는 레버)다
  const cfg = vStickActive() ? { abs: true, virt: true } : (typeof joyAxes === 'object' && joyAxes) ? joyAxes.coll : null;
  let tTgt;
  if (vert) {
    tTgt = tqRequired() + simTqForVs(simAfcsVsCmd() - simKeVs(onGnd));
  }
  // 레버가 없으면: 땅에서는 그대로 서 있고(출력 0), 공중에서는 수평 비행에 드는
  // 만큼 건다(속도를 바꾸면 그 운동에너지만큼은 오르내린다)
  else if (!cfg) tTgt = onGnd ? 0 : tqRequired();
  else if (cfg.abs) {
    // 스로틀·컬렉티브처럼 '세워 두는' 레버는 자리 자체가 출력이다.
    // 맨 아래 0% … 맨 위 140%(그날의 MTA 를 넘겨 당길 수 있게).
    tTgt = cfg.virt ? vStick.coll * SIM_LEVER_TOP : (joyAxRaw('coll') + 1) / 2 * SIM_LEVER_TOP;
  } else {
    // 가운데로 돌아오는 축은 호버 토크를 기준으로 오르내린다 — 끝까지 올리면 140%,
    // 끝까지 내리면 호버 −45%
    const hov = hoverTqRef();
    tTgt = hov + a.coll * (a.coll > 0 ? SIM_LEVER_TOP - hov : TQ_SPAN);
  }
  tTgt = clamp(tTgt, 0, TQ_MAX);
  simTqCmd = tTgt;
  // ── 꼬리로터 ── 페달이 쓰는 토크도 엔진이 낸다(계기 토크에 더해진다)
  const trTq = onGnd && S.tq < 5 ? 0 : simTrTq(a, simAirspeed());
  // ── 엔진이 낼 수 있는 토크(그날의 MTA · OEI · IDLE) ── 그 이상은 내지 못하고, 모자란 몫은 로터 회전(NR)이 낸다
  // (AFCS·레버 없음일 때는 낼 수 있는 만큼만 건다 — 넘겨 당기는 손이 없다)
  if (simEng === 1 && simOeiInBand()) simOeiT += dt;   // 그 범위의 출력을 쓸 때만 시간이 줄어든다
  const avail = simEngAvail();
  let demand = Math.max(0, tTgt + trTq);
  if (!cfg || vert) demand = Math.min(demand, avail);
  // AFCS 가 컬렉티브를 쥐고 있으면(4축) 기종 토크 한계에서 멈춘다(걸이 'afcsTqLim' — 63g S-92 Vy 이상 86%) — 손 레버는 막지 않는다
  if (vert) demand = appHookPipe('afcsTqLim', demand);
  const U = Math.max(0, demand - avail);                       // 엔진이 못 내는 몫
  tTgt = Math.min(demand, avail);                               // 엔진 토크(계기)
  // NR — 오토로테이션 강하가 자리 잡은 정도(wA)만큼 바람이 로터를 돌린다
  const preq = tqRequired();
  const wA = clamp(-(S.vs || 0) / simFpmDn(Math.max(10, preq)), 0, 1);
  const flareNr = (!onGnd && (U > 0 || wA > 0.3)) ? NR_FLARE_K * Math.max(0, -simAcc) : 0;
  // 자동회전으로 자리 잡은 정도(wA)만큼 NR 은 수정표의 값(컬렉티브 최하단)으로 가고, 레버를 올린 만큼(1% 당 NR_AUTO_K) 낮아진다.
  // 엔진이 돌면(거버너) NR 은 100% 아래로 내려가지 않고, 그 위로만 넘친다(바늘 갈라짐 — NP 는 100% 그대로)
  const nrAuto = autoNrChart() - NR_AUTO_K * demand;
  const lowLev = (U === 0 && !onGnd) ? Math.max(0, wA * (nrAuto - 100)) : 0;
  const govLag = onGnd ? 0 : (tTgt > S.tq ? -NR_GOV_DROOP * (tTgt - S.tq) : NR_GOV_RISE * (S.tq - tTgt));   // 거버너 지연
  const nrTgt = clamp((U > 0 ? NR_GOV - NR_AUTO_K * U + wA * (autoNrChart() - 100) + flareNr : NR_GOV + lowLev + flareNr) + govLag + (onGnd ? 0 : aeroNrLoad(wA)), NR_FLOOR, 118);   // 자동회전 중 하중(선회 · 플레어)도 NR 을 올린다(14d)   // NR_GOV — 거버너 NR(03-pfd.js · 보통 100)
  // 거버너 지연 몫은 따로 들고 있는다 — 계기 NR 에는 보이되(잠깐 처짐·넘침), 양력 손실·로터 에너지 셈에는
  // 넣지 않는다(레버를 올려 추력이 느는 동안 엔진이 따라붙는 것이라 그만큼 가라앉지 않는다)
  const gov0 = _simNrGov;
  _simNrGov += (govLag - _simNrGov) * Math.min(1, dt / (govLag < _simNrGov ? NR_TAU_DN : NR_TAU_UP));
  const nr0 = simNr;
  // 출력이 없을 때 NR 이 처지고 오르는 빠르기는 로터 관성대로(기종마다 — 14d aeroInertia · 흰수리 1)
  const autoI = avail < AUTO_ENG_TQ ? aeroInertia() : 1;
  simNr += (nrTgt - simNr) * Math.min(1, dt / (nrTgt < simNr ? (avail < AUTO_ENG_TQ && U > AUTO_LREF ? AUTO_NR_TAU_DN * autoI : NR_TAU_DN) : NR_TAU_UP * autoI));
  // 땅 위에서는 엔진 상태대로 — FLY 가 하나라도 있으면 100 · 두 엔진 IDLE 53 · 한 엔진 IDLE 47 · 둘 다 OFF 0(03-pfd.js engNrTarget)
  // (엔진이 FLY 가 아니면 레버 위치와 상관없다 — 땅 위의 로터는 바람으로 돌지 않는다)
  if (onGnd) {
    const g = engNrTarget(simEngSt);
    if (g > 90) { if (U === 0) simNr = simNr < g ? Math.min(g, simNr + 20 * dt) : Math.max(g, simNr - 5 * dt); }   // FLY — 거버너 NR(보통 100)로
    else simNr = nr0 < g ? Math.min(g, nr0 + NR_SPOOL_UP * dt) : Math.max(g, nr0 - NR_SPOOL_DN * dt);   // 위 로터 운동은 버리고 엔진대로
  }
  // 처지는 NR 의 운동에너지는 레버가 요구하는 만큼(U)까지 잠깐 양력이 된다 — 오르는 NR 은 그만큼 받아들인다
  // 오토로테이션(엔진 가용 AUTO_ENG_TQ 미만)에서 로터에 담긴 에너지는 호버 동력 1초 남짓이다 — 레버를 당겨 쓰는 쿠션은
  // 강하를 멈출 만큼이지 떠오를 만큼은 아니다(AUTO_NR_E 배)
  simNrRel = clamp(NR_E_K * (avail < AUTO_ENG_TQ ? AUTO_NR_E : 1) * autoI * ((nr0 - gov0) - (simNr - _simNrGov)) / dt, -20, U);
  // 레버를 따라 천천히 붙되(TQ_TAU), 한 번에 FADEC 가속 한계보다 빨리 변하지는 않는다(14e engTqStep)
  const dT = (tTgt - S.tq) * Math.min(1, dt / (TQ_TAU * simHand('tqTau')));   // S-92 · KA-32 — 큰 로터 · 엔진이 더디게 따라온다
  S.tq += engTqStep(dT, dt);   // FADEC 가속 · 감속 한계(14e)
  engStep(dt, onGnd);
  envSimStep(dt, onGnd);   // 윈드시어 · 후류 · HIFR(14f)
  // LIGHT ON WHEELS — 땅에 붙은 채 토크가 HOV−20 … HOV−10% (조금 더 올리면 바퀴가 떨어진다)
  { const hov = hoverPowerTq(); simLow = onGnd && S.tq >= hov + LOW_BAND[0] && S.tq < hov + LOW_BAND[1]; }

  // ── 남는 토크 → 상승·강하 ──
  // 필요한 토크보다 남으면 오르고, 모자라면 내려간다. 그래서 같은 레버라도
  // 선회를 걸면 가라앉고(필요 토크 증가), 속도가 붙으면 저절로 떠오른다.
  // 오르는 쪽: 제자리 호버 → 100% 가 0 → 1,000fpm, Vy 에서는 100% 에 2,300fpm(simVsForTq).
  // 내리는 쪽: PERF 의 강하 토크표.
  // 꼬리로터 몫도 엔진 토크와 같은 지연으로 빠진다 — 페달을 차는 순간 출력만 먼저 빠져 가라앉지 않게
  _simTrTqF += (trTq - _simTrTqF) * Math.min(1, dt / (TQ_TAU * simHand('tqTau')));
  const dTq = S.tq - _simTrTqF + simNrRel - preq - aeroSlipTq();   // 옆미끄럼 항력도 출력을 먹는다(14d)
  let vRaw = simVsForTq(dTq);
  // RPM LOW — 양력이 NR² 로 줄어 오르던 힘이 빠지고 그만큼 가라앉는다
  const nrL = Math.min(115, simNr - _simNrGov);   // 양력에 쓰는 NR(거버너 지연 몫은 뺀다)
  // 엔진이 출력을 거의 못 낼 때(두 엔진 IDLE·고장 — 오토로테이션)는 NR 이 내려가도 로터가 내주는 에너지(simNrRel)
  // 로 받치는 것이 중심이다 — 레버를 조금 올려 NR 과속을 견제하거나, 마지막에 레버를 당겨(쿠션) NR 을 강하율과
  // 맞바꾸는 조작이 먹혀야 한다. 양력 손실은 NR 이 AUTO_NR_OK(90%) 아래로 처질 때부터, 출력 비행의 RPM LOW 보다
  // 훨씬 부드럽게 붙는다. (출력 비행에서 MTA 를 넘겨 당긴 RPM LOW 는 종전대로)
  const autoRot = avail < AUTO_ENG_TQ;
  const nrDef = autoRot ? 1 - Math.pow(Math.min(100, nrL + (100 - AUTO_NR_OK)) / 100, 2) : 1 - (nrL / 100) * (nrL / 100);
  if (nrDef > 1e-4) vRaw = autoRot ? vRaw - AUTO_NR_SINK * nrDef : vRaw * Math.max(0, 1 - 5 * nrDef) - SIM_NR_SINK * nrDef;
  const vTgt = clamp(vRaw, -SIM_VS_DN_MAX, SIM_VS_UP_MAX);
  // 출력 몫은 점점 빨라지며 붙고(simVsAcc), 운동에너지 몫은 가감속과 함께 바로 붙는다.
  // 땅 가까이(지면효과 안)에서는 곧(0.3초) 따라간다 — 높이마다 드는 토크가 가파르게
  // 달라지므로(3·5·10ft), 늦게 따라가면 그 호버 높이를 지나쳐 위아래로 출렁인다.
  // 12ft 아래는 빠르게, 20ft 위는 평소대로, 그 사이는 섞는다.
  const aglG = S.alt - gnd;
  const wG = clamp((aglG - 12) / 8, 0, 1);
  // 내려가던 중 강하율이 줄어드는 쪽(레버를 올려 강하를 멈출 때)은 두 배 느리게 붙는다
  // (오토로테이션에서 레버를 당기는 쿠션은 로터 에너지가 곧바로 추력이 되므로 늦추지 않는다)
  const vsSlow = vsPow < 0 && vTgt > vsPow && !(simEngAvail() < AUTO_ENG_TQ) ? SIM_DEC_TIME : 1;
  const accSlow = simJerkStep(vTgt - vsPow, simVsAcc, dt, VS_ACC_MAX * SIM_RATE_K / vsSlow, VS_JERK * SIM_RATE_K / (vsSlow * vsSlow), 50);
  // 오토로테이션 쿠션 — 레버를 당겨 로터 에너지(simNrRel)를 쓰는 동안은 추력이 곧바로 붙는다(엔진 출력처럼 점점 붙지 않는다)
  const cushion = simEngAvail() < AUTO_ENG_TQ && simNrRel > 2;
  const vsFast = vsPow + (vTgt - vsPow) * Math.min(1, dt / (cushion ? AUTO_CUSH_TAU : VS_IGE_TAU));
  let vsP = vsFast + (vsPow + accSlow * dt - vsFast) * (cushion ? 0 : wG);
  // 오르던 중 출력이 모자라게 되면(레버를 내림 · 속도가 줄어 필요 동력이 늚) 오름은 곧 준다 — 양력이 모자란 만큼
  // 바로 아래로 가속된다. 종전에는 상승률이 초당 600fpm 남짓으로만 줄어 레버를 내린 뒤에도 1~2초 더 올랐다
  if (vsPow > 0 && vTgt < vsPow - 20 && !cushion) vsP = Math.min(vsP, vsPow + (vTgt - vsPow) * Math.min(1, dt / VS_DROP_TAU));
  // 이어 받는 '변화 빠르기' 는 평소 한계(VS_ACC_MAX) 안에 둔다 — 땅 가까이의 빠른 몫까지
  // 그대로 넘기면, 20ft 위로 올라선 뒤 평소 셈이 그 큰 값을 몇십 초 동안 풀지 못해
  // 상승률이 수천 fpm 으로 치솟는다(플레어 뒤 레버를 올려 받칠 때 드러났다)
  // 흰수리 — HUMS 실측 승강 응답: 출력 몫은 tauV 초 늦게 따라간다(지면효과 밖 · 오토로테이션 쿠션이 아닐 때)
  const wKv = simKuhDynW(onGnd) * wG * (cushion ? 0 : 1);
  if (wKv > 0) vsP += (vsPow + (vTgt - vsPow) * Math.min(1, dt / KUH_HUMS.dyn.tauV) - vsP) * wKv;
  simVsAcc = clamp((vsP - vsPow) / dt, -VS_ACC_MAX * SIM_RATE_K, VS_ACC_MAX * SIM_RATE_K);
  // 오토로테이션 플레어 — 로터 추력이 곧(FLARE_TAU) 따라온다
  simFlareVs = onGnd ? 0 : simFlareVs + (simFlareTgt(onGnd) - simFlareVs) * Math.min(1, dt / FLARE_TAU);
  // Vy 플레어는 출력이 만든 상승(vsP)에 겹쳐 쌓지 않는다 — 둘을 더해 FLARE_VY_GAIN 을 넘지 않게(남는 몫만 메운다).
  // 종전에는 레버를 호버 토크 아래로 둔 채 80kt 에서 감속하면 출력 상승(전이양력) · 운동에너지 · 플레어가 모두 붙어
  // 2,400fpm · 300ft 남짓 떴다(80kt 운동에너지를 고도로 다 바꾼 것보다 많다)
  // 출력 몫이 내려가는 중(vsP < 0)이면 그만큼 더 메울 수 있다 — 플레어 몫에는 느려지며 늘어난 필요 동력을 메우는
  // 몫(simFlareVy 의 comp)이 들어 있어, 상한을 FLARE_VY_GAIN 에 묶으면 그 몫이 잘려 강하가 덜 멎는다(흰수리 HUMS 강하 기울기)
  // (출력을 걸고 나는 비행만 — 오토로테이션의 플레어는 그대로)
  const powered = !(simEngAvail() < AUTO_ENG_TQ);
  if (_flareVyTgt > 0 && powered) {
    _flareVyTgt = Math.min(_flareVyTgt, Math.max(0, FLARE_VY_GAIN - vsP));
    // 운동에너지 예산 — 쓴 만큼 줄어 다 쓰면 0(남은 몫의 제곱근으로 — 끝에 가서 부드럽게 사라진다)
    // 이미 붙은 몫이 사라지는 동안(FLARE_VY_TAU_OFF) 더 오를 높이까지 미리 셈한다 — 예산을 넘지 않게
    const tail = Math.min(Math.max(0, simFlareVyVs), Math.max(0, S.vs || 0)) * FLARE_VY_TAU_OFF / 60;
    if (_flareBudFt > 0) _flareVyTgt *= Math.sqrt(Math.max(0, 1 - (_flareUsedFt + tail) / _flareBudFt));
  }
  simFlareVyVs = onGnd ? 0 : simFlareVyVs + (_flareVyTgt - simFlareVyVs) * Math.min(1, dt / (_flareVyTgt < simFlareVyVs ? FLARE_VY_TAU_OFF : FLARE_VY_TAU));
  // 예산은 플레어가 실제로 '띄운' 높이만 센다 — 강하를 멈추는 몫(내려가던 것을 0 으로)은 세지 않는다(Vy 플레어 그대로)
  if (powered && simFlareVyVs > 0 && S.vs > 0) _flareUsedFt += Math.min(simFlareVyVs, S.vs) * dt / 60;
  // 기수를 숙여 가속하며 레버를 내려도 강하는 4,000fpm 에서 멎는다(운동에너지 몫 포함)
  // 지형풍(풍하측 하강 · 풍상측 상승 — 14d)은 공기 덩어리째 오르내린다
  aero.wApplied = onGnd ? 0 : aero.w;
  S.vs = Math.max(-SIM_VS_DN_MAX, vsP + simKeVs(onGnd) + Math.max(simFlareVs, simFlareVyVs) + aero.wApplied);
  if (S.vs <= -SIM_VS_DN_MAX && simVsAcc < 0) simVsAcc = 0;   // 한계에 눌린 채 쌓이지 않게
  // 땅 아래로는 내려가지 않는다 — 바닥은 해수면이 아니라 '발밑의 지면' 이다
  if (S.alt <= gnd + 0.5 && S.vs < 0) { S.vs = 0; S.alt = gnd; if (simVsAcc < 0) simVsAcc = 0; }
  aeroPost(dt, onGnd, avail, demand);   // 사이클릭 알림 · 자동회전 속도 · 쌍발 정지 NR 회복 판정(14d)
}

// 화면 버튼(data-act) 연결 — 이 파일이 11-charts.js 보다 나중에 로드되므로
// 거기 목록에 넣으면 아직 정의되지 않은 이름이 된다. 여기서 직접 등록한다.
// ── 시작 화면 — 비밀번호 다음에 고른 화면으로 앱이 뜬 뒤 바로 들어간다(00-gate.js) ──
// (같은 탭에서 새로고침해도 그 화면으로 — sessionStorage 의 vfrStartMode)
(function startModeApply() {
  let mode = null;
  try { mode = window.vfrStartMode || sessionStorage.getItem('vfrStartMode'); } catch (e) { mode = window.vfrStartMode || null; }
  // 새로고침으로 고른 화면에 다시 들어갈 때도 PC 화면이 비치지 않게 덮는다(00-ui.js bootCover)
  if (mode && mode !== 'pc' && !window.gateLocked) { try { bootCover(true); } catch (e) { _swallow(e); } }
  const done = () => setTimeout(() => { try { bootCover(false); } catch (e) { _swallow(e); } window.vfrStartDone = mode || 'pc'; }, 250);   // 고른 화면이 자리 잡은 뒤(검사는 vfrStartDone 을 기다린다)
  const t = setInterval(() => {
    if (window.gateLocked) return;                       // 아직 비밀번호·화면 고르기 중
    if (!mode) { try { mode = window.vfrStartMode || sessionStorage.getItem('vfrStartMode'); } catch (e) { _swallow(e); } }
    clearInterval(t);
    if (mode !== 'cockpit') mode = 'cockpit';   // KUH-1CG 저장소 — 비행 화면은 Cockpit Mode 하나뿐(PC · Simple · SIM 화면은 고를 수 없다)
    if (mode === 'sim') { setTimeout(() => { try { simLayoutStart(); } catch (e) { _swallow(e); } done(); }, 400); return; }   // SIM Mode — 창 배치판
    if (mode === 'simple') { setTimeout(() => { try { simpleModeStart('pfd'); } catch (e) { _swallow(e); } done(); }, 300); return; }   // Simple mode — 창 하나씩
    // Cockpit Mode — 3D 조종석(07-sim.js cockpitStart). 예전 '3D 단독 모드'(3d)로 적혀 있던 탭도 이리로
    // (예전 LOFT 값 'loft' — Cockpit Mode 로 · 전탐석은 이제 창 위 탭 Vendor · 조종석에서는 🎯 Vendor)
    if (mode === 'cockpit' || mode === '3d' || mode === 'loft') { setTimeout(() => { try { cockpitStart(); } catch (e) { _swallow(e); } done(); }, 300); return; }
    done();
  }, 200);
})();
// toggleFcp3d 는 04-map.js 에 있다(그 파일은 appRegister 보다 먼저 읽혀 여기서 연결한다)
try { appRegister({ godToggle, toggleSimMode, simModeBtnPress, toggleRotorChar, setRotorDir, toggleAse, toggleRcOpt, cycleSimEng, toggleFcp3d, toggleVStick, toggleGyro, gyroAlign, gaEngage, tdownSet, tdhEngage, toggleHocas, hocasCenter, hocasDefault }); } catch (e) { _swallow(e); }
try { updateSimModeBtn(); } catch (e) { _swallow(e); }
