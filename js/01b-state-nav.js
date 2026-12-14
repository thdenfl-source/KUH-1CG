// ─────────────────────────────────────────────────────────────
// 01b-state-nav.js — 01-state.js 에서 나눈 둘째 조각(관리 15): 함정 TACAN 접근 · 홀딩 · NAV 무선 · VOR/LOC 수신 범위 · ILS G/S · DME · 유효 코스선 · 자세↔속도 · NAV 소스
// 01-state.js 바로 뒤에 읽힌다 — 맨 위 이름은 그대로 전역(파일끼리 함께 쓴다).
// ─────────────────────────────────────────────────────────────
// ── 함정 TACAN(I-SHP) 접근 ── 함정은 움직이는 착륙장이다. 지상 VOR 처럼 '국 1.5NM 안은 혼동원추라 기수 유지'
// 로 두면 마지막 접근에서 손을 놓고, 함정 앞·옆에 있으면 코스선(함정 침로)을 따라 함정에서 멀어진다.
// 그래서 함정 뒤 코스선(침로의 반대쪽 · 접근로)으로 들어가 함정까지 따라가는 차례를 둔다:
//   ABEAM — 함정 앞이면 먼저 함정 옆(내 쪽 SHIP_ABEAM_NM)을 지나 함정 위를 넘지 않는다
//   GATE  — 함정 뒤 SHIP_GATE_NM 관문으로 곧장(닿을 때까지 — 도중에 꺾지 않는다)
//   TRACK — 코스선 편위를 NM 로 보고(FMS 와 같은 인터셉트 · 롤아웃) 함정까지 따라간다 — 가까워져도 놓지 않는다
//   OVER  — 함정 위(SHIP_OVER_NM)에 닿으면 함정 침로로 난다(1NM 넘게 벗어나면 다시 처음부터)
const SHIP_GATE_NM = 2, SHIP_ABEAM_NM = 1.2, SHIP_OVER_NM = 0.15;
let _shipNavPhase = null, _shipNavT = 0;
function _navShipTacan() {
  if (navSrc === 'FMS') return false;
  const r = (typeof navRadios === 'object' && navRadios) ? navRadios[navSrc] : null;
  return !!(r && r.ship && navLat !== null && navLon !== null);
}
function _navShipBank(L) {
  const crs = L.crs, d = distance(S.lat, S.lon, navLat, navLon);
  const brgFromShip = bearing(navLat, navLon, S.lat, S.lon);
  const along = d * Math.cos((brgFromShip - crs) * D2R);           // + = 함정 앞, − = 함정 뒤
  const xtk = courseXtk(L);                                         // + = 코스 오른쪽
  const IC = navInterceptDeg;
  // 오래 쉬었다 다시 걸면(2초 넘게 불리지 않음) 처음부터 고른다
  const now = (typeof performance !== 'undefined') ? performance.now() : Date.now();
  if (now - _shipNavT > 2000) _shipNavPhase = null;
  _shipNavT = now;
  let ph = _shipNavPhase;
  const astern = along < -0.5 && Math.abs(xtk) < -along * 0.6;     // 접근로 안쪽(뒤쪽 · 코스선 가까이)
  if (!ph) ph = d < SHIP_OVER_NM ? 'OVER' : astern ? 'TRACK' : along > 0 ? 'ABEAM' : 'GATE';
  if (ph === 'OVER' && d > 1) ph = astern ? 'TRACK' : along > 0 ? 'ABEAM' : 'GATE';
  if (ph === 'TRACK' && d < SHIP_OVER_NM) ph = 'OVER';
  if (ph === 'TRACK' && along > 0.5) ph = 'ABEAM';                  // 함정을 앞질렀다
  if (ph === 'ABEAM' && along < 0) ph = 'GATE';                      // 함정 옆을 지났다
  const side = xtk >= 0 ? 1 : -1;                                   // 내가 있는 쪽(코스 오른쪽 +)
  const gate = destPoint(navLat, navLon, normA(crs + 180), SHIP_GATE_NM);
  if (ph === 'GATE' && distance(S.lat, S.lon, gate[0], gate[1]) < 0.3) ph = 'TRACK';
  _shipNavPhase = ph;
  let desiredTrk;
  _navDirectTo = ph === 'ABEAM' || ph === 'GATE';
  if (ph === 'OVER') desiredTrk = crs;
  else if (ph === 'ABEAM') {
    const a = destPoint(navLat, navLon, normA(crs + 90 * side), SHIP_ABEAM_NM);
    desiredTrk = bearing(S.lat, S.lon, a[0], a[1]);
  } else if (ph === 'GATE') desiredTrk = bearing(S.lat, S.lon, gate[0], gate[1]);
  else {
    const rollOut = Math.max(0.15, navTurnRadiusNM() * (1 - Math.cos(IC * D2R)));
    const ang = Math.min(IC, Math.abs(xtk) / rollOut * IC);
    desiredTrk = normA(crs - Math.sign(xtk) * ang);
  }
  const hdgErr = normAS(windCorrectedHdg(desiredTrk) - S.hdg);
  return clamp(hdgErr * 2, -25, 25);
}
function navApBankTarget() {
  let L = activeCourseLine();
  // 백코스 — 국(LOC 안테나)을 지나는 같은 선을 반대로(전방 코스 + 180°) 따라간다. HSI 는 그대로 전방 코스
  if (L && navBcOn && navSrc !== 'FMS') L = { from: destPoint(L.to[0], L.to[1], L.crs, 100), to: L.to, crs: normA(L.crs + 180) };
  if (!L) { _navDirectTo = false; return 0; }
  if (_navShipTacan()) return _navShipBank(L);
  const crs = courseCrsHere(L);    // 현재 위치에서 본 코스 방위(대권 보정)
  const xtk = courseXtk(L);        // + = 코스 오른쪽
  const aXtk = Math.abs(xtk);
  const IC = navInterceptDeg;

  // 인터셉트에 필요한 코스 방향 거리 = |xtk| / tan(IC)
  // VOR/LOC — 표적까지 남은 거리가 그보다 짧으면 그 각으로 잡을 수 없다 → 표적으로 직행
  // FMS — 직행하지 않는다(실기 FMS: 정한 각으로 구간을 잡고, 못 잡은 채 웨이포인트 옆을 지나면 다음 구간으로 — 07-sim.js 시퀀싱).
  //   종전엔 웨이포인트 가까이서 3NM 옆이면 그 점으로 직행해 다가가는 각이 점점 가팔라졌고, 지난 뒤 다음 코스를 넘어갔다가 S 자로 돌아왔다.
  const needRun = aXtk / Math.tan(IC * D2R);
  const tgtBrg  = bearing(S.lat, S.lon, L.to[0], L.to[1]);
  const tgtDist = distance(S.lat, S.lon, L.to[0], L.to[1]);
  _navDirectTo = navSrc !== 'FMS' && aXtk > 0.1 && tgtDist < needRun + navTurnRadiusNM();

  // 요망 대지트랙(track). 기수가 아니라 트랙을 만든 뒤 바람 보정으로 기수를 뽑는다.
  let desiredTrk;
  if (_navDirectTo) {
    desiredTrk = tgtBrg;                                   // 표적으로 수렴
  } else if (navSrc !== 'FMS') {
    // VOR/LOC: 편위를 거리(NM)가 아니라 각도(°)로 본다 — 실제 VOR 수신기와 동일.
    // 국에서 멀수록 같은 NM 오차가 작은 각도가 되어 인터셉트가 완만해지고,
    // 가까울수록 예민해진다. 최대편위(10°)에서 선택 인터셉트 각을 전부 쓴다.
    if (tgtDist < 1.5) return 0;   // 혼동원추(cone of confusion) — 기수 유지
    const devDeg = Math.atan2(xtk, Math.max(0.1, tgtDist)) / D2R;   // + = 코스 오른쪽
    const ang = Math.min(IC, Math.abs(devDeg) / VOR_FSD_DEG * IC);
    desiredTrk = normA(crs - Math.sign(xtk) * ang);
  } else {
    desiredTrk = normA(crs - Math.sign(xtk) * navFmsIcptAng(xtk, normAS(navGndTrk() - crs) * -Math.sign(xtk), IC));
  }
  // 편류수정: 측풍에서 기수를 바람 쪽으로 틀어야 대지트랙이 코스에 붙는다.
  const desiredHdg = windCorrectedHdg(desiredTrk);
  const hdgErr = normAS(desiredHdg - S.hdg);
  return clamp(hdgErr * 2, -25, 25);
}
// FMS 인터셉트 각(°, 코스에서 잰 · 코스 쪽으로) — 실기처럼 정한 각(IC · 기본 45°)을 일정하게 지키다가 표준선회로 코스에 눕는다.
//   롤아웃: IC 에서 코스로 눕히는 데 드는 옆거리 rollOut = R(1 − cos IC) 안에서는 옆거리에 비례해 각을 줄인다(종전 그대로 — 넘지 않고 붙는다).
//   지금 IC 보다 가파르게(toward — 플라이바이 선회 · HDG 로 가로질러 오다 NAV) 다가오고 있으면 rollOut 밖에서도 표준선회 원호로 앞당겨 돈다:
//   원호 위에서는 남은 옆거리 x 와 코스에 대한 각 θ 가 x = R(1 − cos θ) 이므로 그 각을 따라가면 코스에 닿을 때 IC 로 이어진다
//   (종전엔 IC 로 먼저 돌아 섰다가 다시 돌았다).
function navFmsIcptAng(xtk, toward, IC) {
  const R = navTurnRadiusNM(), x = Math.abs(xtk);
  const rollOut = Math.max(0.15, R * (1 - Math.cos(IC * D2R)));
  if (x < rollOut) return x / rollOut * IC;
  const arc = x >= 2 * R ? 180 : Math.acos(1 - x / R) / D2R;
  return toward > IC && arc <= toward ? arc : IC;
}
// 대지 트랙(진북 °) — 바람에 밀린 실제 진행 방향
function navGndTrk() {
  const wEff = effectiveWindSpd(), vT = tasKt(S.spd);
  if (wEff <= 0) return S.hdg;
  const wt = normA(windDir + 180) * D2R;
  return normA(Math.atan2(vT * Math.sin(S.hdg * D2R) + wEff * Math.sin(wt), vT * Math.cos(S.hdg * D2R) + wEff * Math.cos(wt)) / D2R);
}

// 인터셉트 각도 순환(30 → 45 → 60 → 30)
function cycleIntercept() {
  const i = NAV_INTERCEPT_CHOICES.indexOf(navInterceptDeg);
  navInterceptDeg = NAV_INTERCEPT_CHOICES[(i + 1) % NAV_INTERCEPT_CHOICES.length];
  updateInterceptBtn();
}
function updateInterceptBtn() {
  const el = document.getElementById('icpt-btn');
  if (el) el.textContent = navInterceptDeg + '°';
}

// ── 홀딩 패턴 (표준: 우선회, 1분 레그) ───────────────────────────────
// 홀딩 픽스는 FMS 활성 웨이포인트(또는 NAV1/2 로 튜닝된 VOR),
// 인바운드 코스는 진입 시점의 활성 레그 코스를 쓴다.
let holdOn = false;
let holdFix = null;              // { lat, lon, ident }
let holdCrs = 0;                 // 인바운드 코스(진북)
let holdRight = true;            // true = 우선회(표준)
let holdLegType = 'TIME';        // 'TIME' | 'DIST'
let holdLegVal = 60;             // TIME 이면 초, DIST 이면 NM
let _holdPhase = 'TOFIX';        // TOFIX | OUTBOUND | INBOUND
let _holdEntry = '';             // DIRECT | PARALLEL | TEARDROP
let _holdT = 0;                  // 아웃바운드 경과(초)
let _holdPrevD = 1e9;            // 픽스 통과 판정용 이전 거리
let _holdForceDir = 0;           // +1 우선회 강제 / -1 좌선회 강제 / 0 최단
let _holdWpRef = null;           // 무장된 웨이포인트 객체(동일성 비교용)
let _holdClosing = false;        // 픽스로 접근 중(거리 감소) 여부 — 통과 판정 빗장
let _holdMinD = Infinity;        // 픽스로 접근하며 도달한 최근접거리(NM)
const HOLD_PASS_NEAR = 0.8;      // 이 거리 안까지 접근했어야 '통과' 로 인정

// 웨이포인트에 정의된 홀딩을 NAV 와 연동한다.
// FMS 소스이고 활성 웨이포인트에 hold 가 있으면 자동 무장되고,
// 비행계획에서 홀딩을 지우면 자동 해제된다.
// SUSP 로 홀딩을 그만둔 웨이포인트 — 이걸 기억하지 않으면 홀딩이 걸린 지점에
// 머무는 동안 holdSyncFromWp 가 매 프레임 다시 걸어 버려 빠져나올 수가 없다.
let _holdDoneWp = null;
function holdSyncFromWp() {
  const wp = (navSrc === 'FMS' && !obsOn && S.awp >= 0 && S.awp < S.wps.length)
    ? S.wps[S.awp] : null;
  const h = wp && wp.hold;
  if (wp && _holdDoneWp && _holdDoneWp !== wp) _holdDoneWp = null;   // 다른 지점이면 잊는다
  if (!h || wp === _holdDoneWp) { if (holdOn) holdExit(); return; }
  const fresh = !holdOn || _holdWpRef !== wp;
  _holdWpRef = wp;
  holdFix = { lat: wp.lat, lon: wp.lon, ident: wp.ident || 'WPT' };
  holdRight = h.dir !== 'L';
  holdCrs = h.crs;                       // 진북 기준으로 저장한다
  holdLegType = h.legType === 'DIST' ? 'DIST' : 'TIME';
  holdLegVal = h.legVal || (holdLegType === 'DIST' ? 5 : 60);
  if (fresh) {
    holdOn = true; _holdPhase = 'TOFIX'; _holdEntry = ''; _holdT = 0; _holdForceDir = 0;
    _holdClosing = false; _holdMinD = Infinity;
    _holdPrevD = distance(S.lat, S.lon, holdFix.lat, holdFix.lon);
    updateHoldLine();
  }
}
function holdExit() {
  holdOn = false; holdFix = null; _holdWpRef = null;
  _holdPhase = 'TOFIX'; _holdEntry = ''; _holdForceDir = 0; _holdClosing = false;
  _holdMinD = Infinity; _holdPrevD = 1e9;
  updateHoldLine();
}
// 홀딩 인바운드 코스 기본값(자북, 표시/입력용) — 직전 웨이포인트에서의 레그 코스
function holdDefaultCrsMag(i) {
  if (i > 0 && i < S.wps.length) {
    const p = S.wps[i - 1], w = S.wps[i];
    return Math.round(toMag(normA(bearing(w.lat, w.lon, p.lat, p.lon) + 180)));
  }
  if (i >= 0 && i < S.wps.length) {
    return Math.round(toMag(bearing(S.lat, S.lon, S.wps[i].lat, S.wps[i].lon)));
  }
  return 360;
}

// 헤딩 유지용 뱅크 지령. dir 이 0 이 아니면 그 방향으로 강제 선회한다.
// 단 목표가 반대쪽으로 90° 이내면 강제하지 않는다 — 강제하면 270° 를 넘는
// 선회를 명령하게 되어 픽스 옆에서 제자리로 한 바퀴 도는 현상이 생긴다.
// (평행 진입의 "180° 넘는 합류 선회" 는 이 시점 오차가 90° 를 크게 넘으므로
//  그대로 유지된다.)
const HOLD_FORCE_MIN = 90;
// 추종에 쓸 수 있는 최대 뱅크. 지령은 기수 오차에 비례(err×2)하므로 경로에
// 붙어 있는 동안은 표준선회 뱅크 근처에 머물고, 벗어났을 때만 여기까지 눕는다.
// 종전에는 상한이 표준선회 뱅크였다(81kt 면 13°). 그래서 한 번 벗어나면
// 되돌아오는 데 시간이 걸려 패턴을 크게 돌아 나갔다.
const HOLD_BANK_MAX = 23;
function _holdHdgBank(tgtHdg, dir) {
  let err = normAS(tgtHdg - S.hdg);
  if (dir && Math.abs(err) > HOLD_FORCE_MIN && Math.sign(err) !== dir) err = err - 360 * Math.sign(err);
  const bMax = clamp(Math.max(stdRateBank(S.spd), HOLD_BANK_MAX), 5, HOLD_BANK_MAX);
  return clamp(err * 2, -bMax, bMax);
}

// 홀딩 진입 방식 판정
//
// 기준은 기수가 아니라 **픽스에서 본 항공기 방위(어느 방향에서 들어오는가)** 다.
// 인바운드 코스 C 대비 그 방위의 상대각 q — 좌선회는 q = 방위 − C,
// 우선회는 거울상이라 q = C − 방위:
//   q   0 ~  70° : 눈물방울(TEARDROP,  70° 섹터)
//   q  70 ~ 250° : 직진(DIRECT,      180° 섹터)
//   q 250 ~ 360° : 평행(PARALLEL,    110° 섹터)
// 인바운드 091°·좌선회면 픽스 기준 091~161° 에서 들어오면 눈물방울,
// 161~341° 는 직진, 341~091° 는 평행이 된다.
//
// 호출부는 기수를 넘긴다(픽스 통과 시점의 S.hdg). 픽스로 곧장 들어오는
// 상황이므로 방위는 기수의 반대편이다 — 여기서 뒤집어 쓴다.
//
// 각도는 전부 자북(°M)으로 맞춰 비교한다. 화면에 보이는 숫자가 자북이므로
// 판정도 같은 기준이어야 한다 — 경계에 여유를 두거나 기준이 어긋나면
// "인바운드 091°, 방위 090° 인데 눈물방울" 같은 그림·판정 불일치가 생긴다.
// (편차는 회전이라 값 자체는 같지만, 기준을 하나로 못박아 둔다)
// crs·right 를 넘기면 무장되지 않은 홀딩(비행계획에만 있는 것)도 판정할 수 있다.
// 넘기지 않으면 지금 무장된 홀딩을 본다 — 시뮬 쪽 호출은 전부 이쪽이다.
function _holdEntryType(hdg, crs, right) {
  const H = (hdg === undefined || hdg === null) ? S.hdg : hdg;
  const C = (crs === undefined || crs === null) ? holdCrs : crs;
  const rgt = (right === undefined || right === null) ? holdRight : right;
  const brgM = toMag(normA(H + 180));               // 픽스에서 본 항공기 방위(자북)
  const crsM = toMag(C);                            // 인바운드 코스(자북)
  const q = normA(rgt ? crsM - brgM : brgM - crsM);
  if (q < 70)  return 'TEARDROP';
  if (q < 250) return 'DIRECT';
  return 'PARALLEL';
}

// ── 홀딩 경로 추종 ──────────────────────────────────────────────
// 지도에 그려지는 레이스트랙 자체를 목표 경로로 삼아 그대로 따라 난다.
// (기수·타이머로 짜맞추면 그림과 항적이 어긋나므로, 그림을 유일한 기준으로 둔다)

// 위경도 → 픽스 기준 평면 좌표(NM). 홀딩 패턴 크기에서는 평면 근사로 충분하다.
function _holdXY(lat, lon) {
  return [ (lon - holdFix.lon) * Math.cos(holdFix.lat * D2R) * 60,
           (lat - holdFix.lat) * 60 ];
}
// 패턴의 주요 지점 — 1선회(픽스) → 2선회 끝(A) → 3선회 시작(B) → 4선회 끝(Cp)
function holdKeyPoints() {
  const R = navTurnRadiusNM();
  const legNM = (holdLegType === 'DIST')
    ? Math.max(0.5, holdLegVal)
    : Math.max(20, S.spd) / 3600 * holdLegVal;
  const sgn = holdRight ? 1 : -1;
  const out = normA(holdCrs + 180);
  const F = [holdFix.lat, holdFix.lon];
  const A = destPoint(F[0], F[1], normA(holdCrs + sgn * 90), 2 * R);   // 2선회 끝
  const B = destPoint(A[0], A[1], out, legNM);                          // 3선회 시작
  const Cp = destPoint(F[0], F[1], out, legNM);                         // 4선회 끝
  return { R, legNM, sgn, out, F, A, B, Cp };
}

// 경로 추종(pure pursuit): 패턴 폴리라인에서 최근접점을 찾고, 그보다
// lookahead 만큼 앞선 점을 향하는 대지 트랙을 만든 뒤 편류수정해 기수를 뽑는다.
// 추종할 구간을 고를 때 허용하는 기수-구간 방향차(°).
// 이보다 크게 어긋난 구간은 "반대로 달리는 레그" 로 보고 후보에서 뺀다.
const HOLD_TRACK_MAX_REL = 100;
function holdTrackBank() {
  const pts = holdPatternLatLngs();
  if (!pts || pts.length < 4) return 0;
  const XY = pts.map(p => _holdXY(p[0], p[1]));
  const me = _holdXY(S.lat, S.lon);
  let bi = 0, bt = 0, bd = Infinity;
  let fi = 0, ft = 0, fd = Infinity;   // 진행 방향이 맞는 구간 중 최근접
  for (let i = 0; i < XY.length - 1; i++) {
    const ax = XY[i][0], ay = XY[i][1];
    const dx = XY[i+1][0] - ax, dy = XY[i+1][1] - ay;
    const L2 = dx * dx + dy * dy;
    let t = L2 > 1e-12 ? ((me[0]-ax)*dx + (me[1]-ay)*dy) / L2 : 0;
    t = clamp(t, 0, 1);
    const ex = me[0] - (ax + t*dx), ey = me[1] - (ay + t*dy);
    const d2 = ex*ex + ey*ey;
    if (d2 < bd) { bd = d2; bi = i; bt = t; }
    // 지금 기수와 반대로 달리는 구간은 후보에서 뺀다.
    // 평행 진입을 마치면 항공기는 인바운드 기수인 채로 아웃바운드 레그
    // (반대 방향, 2R 밖에 안 떨어진 곳) 곁에 서게 된다. 방향을 보지 않고
    // 가장 가까운 점만 쫓으면 그 레그를 잡아 180° 를 돌아 거꾸로 붙는다 —
    // 항적에 큰 고리가 하나 생긴다(사용자가 본 그 고리다).
    // 길이가 0 에 가까운 이음매(원호의 시작점과 직전 점이 같은 자리)는 건너뛴다.
    // 그런 구간의 방향은 부동소수점 찌꺼기라, 하필 기수와 비슷하게 나오면
    // "여기가 맞다" 며 붙잡고는 곧바로 원호 안쪽으로 끌려 들어간다.
    if (L2 > 1e-4) {
      const segTrk = normA(Math.atan2(dx, dy) / D2R);
      if (Math.abs(normAS(segTrk - S.hdg)) <= HOLD_TRACK_MAX_REL && d2 < fd) {
        fd = d2; fi = i; ft = t;
      }
    }
  }
  // 방향이 맞는 후보가 하나라도 있으면 그중 가장 가까운 것을 쫓는다.
  // 하나도 없으면(패턴을 옆으로 가로지르는 중 등) 종전대로 최근접점을 쓴다.
  if (fd < Infinity) { bd = fd; bi = fi; bt = ft; }
  // lookahead — 선회반경에 비례. 짧으면 진동, 길면 모서리를 자른다.
  const look = Math.max(0.2, navTurnRadiusNM() * 0.9);
  let need = look, i = bi, t = bt, tx = XY[bi][0], ty = XY[bi][1], guard = 0;
  while (guard++ < 200) {
    const ax = XY[i][0] + t * (XY[i+1][0] - XY[i][0]);
    const ay = XY[i][1] + t * (XY[i+1][1] - XY[i][1]);
    const bx = XY[i+1][0], by = XY[i+1][1];
    const seg = Math.hypot(bx - ax, by - ay);
    if (seg >= need) {
      const f = seg > 1e-9 ? need / seg : 0;
      tx = ax + f * (bx - ax); ty = ay + f * (by - ay);
      break;
    }
    need -= seg; t = 0; i++;
    if (i >= XY.length - 1) i = 0;            // 닫힌 경로 — 처음으로 순환
    tx = XY[i][0]; ty = XY[i][1];
  }
  const trk = normA(Math.atan2(tx - me[0], ty - me[1]) / D2R);
  return _holdHdgBank(windCorrectedHdg(trk), 0);
}

// 홀딩 AP. 뱅크 지령을 반환하고, 아직 픽스로 가는 중이면 null(일반 NAV 사용).
function holdBankTarget(dt) {
  if (!holdOn || !holdFix) return null;
  const d = distance(S.lat, S.lon, holdFix.lat, holdFix.lon);
  const sgn = holdRight ? 1 : -1;

  if (_holdPhase === 'TOFIX') {
    // 홀딩 로직은 "픽스를 실제로 지나간 뒤" 에만 시작한다.
    //   · 0.8NM 이내까지 접근했던 적이 있고(HOLD_PASS_NEAR — 최근접거리 _holdMinD),
    //   · 지금 픽스가 정횡이나 그 뒤(90° 초과)이며 멀어지는 중
    // 종전에는 "0.35NM 이내면 통과" 라는 지름길이 있었다. 그 탓에 픽스 0.35NM
    // 앞에서 선회가 시작돼, 항적이 픽스를 지나기 전에 꺾였다. 0.2NM 눈금 지도에서는
    // 한눈에 보이는 거리다. 지름길을 걷어내고 실제로 지나갔는지만 본다.
    // (완전 상공 통과 프레임을 위해 아주 가까운 거리 하나만 남겨 둔다)
    _holdMinD = Math.min(_holdMinD, d);
    const relFixDeg = Math.abs(normAS(bearing(S.lat, S.lon, holdFix.lat, holdFix.lon) - S.hdg));
    const passed = (d < 0.02) ||
      (_holdMinD < HOLD_PASS_NEAR && relFixDeg > 90 && d > _holdPrevD);
    _holdPrevD = d;
    if (!passed) return null;                     // 픽스까지는 일반 NAV 로 비행
    _holdClosing = false; _holdMinD = Infinity;
    _holdEntry = _holdEntryType(S.hdg);
    S.crs = normA(holdCrs);                       // Twist — CDI 를 인바운드 코스로
    _holdT = 0;
    if (_holdEntry === 'TEARDROP') {
      // 3선회지점(아웃바운드 레그 끝, B)으로 곧장 향한다
      _holdPhase = 'TEARDROP'; _holdForceDir = sgn;
    } else if (_holdEntry === 'PARALLEL') {
      // 아웃바운드 방향으로 1분(레그 시간) — 지상항적이 역방위각이 되게
      _holdPhase = 'PAR_OUT'; _holdForceDir = -sgn;
    } else {
      _holdPhase = 'TRACK'; _holdForceDir = sgn;  // 직진 — 곧바로 패턴 추종
    }
  }

  // 눈물방울: 3선회지점까지 직행 → 도달하면 패턴 추종
  if (_holdPhase === 'TEARDROP') {
    const K = holdKeyPoints();
    const dB = distance(S.lat, S.lon, K.B[0], K.B[1]);
    if (dB < Math.max(0.2, K.R * 0.6)) { _holdPhase = 'TRACK'; _holdForceDir = 0; }
    else {
      const trk = bearing(S.lat, S.lon, K.B[0], K.B[1]);
      const tgt = windCorrectedHdg(trk);
      if (_holdForceDir && Math.abs(normAS(tgt - S.hdg)) < 20) _holdForceDir = 0;
      return _holdHdgBank(tgt, _holdForceDir);
    }
  }

  // 평행: 아웃바운드 방향으로 레그 시간만큼(픽스 통과 시점부터) 비행
  if (_holdPhase === 'PAR_OUT') {
    _holdT += dt;
    const outTrk = normA(holdCrs + 180);
    const tgt = windCorrectedHdg(outTrk);          // 지상항적 = 역방위각
    if (_holdForceDir && Math.abs(normAS(tgt - S.hdg)) < 15) _holdForceDir = 0;
    const done = (holdLegType === 'DIST') ? (d >= holdLegVal) : (_holdT >= holdLegVal);
    if (done) { _holdPhase = 'PAR_TURN'; _holdForceDir = -sgn; }
    else return _holdHdgBank(tgt, _holdForceDir);
  }

  // 평행 합류 선회: 좌장주면 우선회, 우장주면 좌선회 → 인바운드 코스로.
  // 아웃바운드는 홀딩 반대쪽에서 날았으므로, 코스를 가로질러 홀딩측으로
  // 넘어가는 쪽으로 돌아야 한다(그 반대로 돌면 코스에서 멀어진다).
  if (_holdPhase === 'PAR_TURN') {
    const tgt = windCorrectedHdg(holdCrs);
    if (Math.abs(normAS(tgt - S.hdg)) > 15) return _holdHdgBank(tgt, _holdForceDir);
    _holdPhase = 'TRACK'; _holdForceDir = 0;
  }

  // 패턴 추종
  _holdPrevD = d;
  return holdTrackBank();
}

// 홀딩 패턴 궤적(지도 표시용) — 픽스 기준 레이스트랙.
// fix/cfg 를 주면 무장 여부와 무관하게 그린다(비행계획에 정의만 된 홀딩 미리보기).
function holdPatternLatLngs(fix, cfg) {
  const F0 = fix || holdFix;
  if (!F0) return [];
  const dir   = cfg ? (cfg.dir !== 'L') : holdRight;
  const crsT  = cfg ? cfg.crs : holdCrs;
  const lType = cfg ? (cfg.legType === 'DIST' ? 'DIST' : 'TIME') : holdLegType;
  const lVal  = cfg ? (cfg.legVal || (lType === 'DIST' ? 5 : 60)) : holdLegVal;
  const R = navTurnRadiusNM();
  // 레그 길이는 대기속도 기준으로 잡는다. 지상속도를 쓰면 바람 속에서 기수에 따라
  // 패턴 크기가 매 프레임 흔들려, 그 패턴을 추종하는 항적도 같이 요동친다.
  const legNM = (lType === 'DIST')
    ? Math.max(0.5, lVal)
    : Math.max(20, S.spd) / 3600 * lVal;
  const sgn = dir ? 1 : -1;
  // 주의: 지역명을 holdCrs 로 두면 위의 `cfg ? cfg.crs : holdCrs` 가 TDZ 에 걸린다
  const crsL = crsT;
  const out = normA(crsL + 180);
  const pts = [];
  const F = [F0.lat, F0.lon];
  // 픽스에서 홀딩측으로 2R 떨어진 아웃바운드 레그 시작/끝
  const A = destPoint(F[0], F[1], normA(crsL + sgn * 90), 2 * R);
  const B = destPoint(A[0], A[1], out, legNM);
  // 픽스 → 반원 → 아웃바운드 레그 → 반원 → 인바운드 레그
  const arc = (cen, from) => {
    for (let i = 0; i <= 16; i++) {
      pts.push(destPoint(cen[0], cen[1], normA(from + sgn * 180 * i / 16), R));
    }
  };
  const cen1 = destPoint(F[0], F[1], normA(crsL + sgn * 90), R);
  const cen2 = destPoint(B[0], B[1], normA(crsL - sgn * 90), R);
  pts.push(F);
  arc(cen1, normA(crsL - sgn * 90));   // F → A
  pts.push(B);
  arc(cen2, normA(crsL + sgn * 90));   // B → C
  pts.push(F);
  return pts;
}
// 표준선회(3°/s) 반경(NM) — 45° 인터셉트 판단과 롤아웃 시작점에 쓴다
function navTurnRadiusNM() {
  const v = Math.max(20, S.spd);
  return v / (2 * Math.PI * 30);   // 360°/120s 기준 원주 = v/30 NM
}

let rollApOn = true;   // false when manual bank trim overrides roll axis

// NAV source state
let navSrc  = 'FMS';   // 'FMS' | 'NAV1' | 'NAV2'
let navIcao = '';      // 현재 소스가 튜닝한 VOR ident
let navLat  = null, navLon = null;

// ── NAV1/NAV2 무선 ↔ VOR 연동 ──
// CDU Audio & Radios의 NAV 행에서 주파수 입력 또는 VOR 명칭 선택으로 튜닝
let navRadios = {
  NAV1: { freq: '115.50', id: 'SEL', lat: null, lon: null },   // 안양 VORTAC
  NAV2: { freq: '116.10', id: 'CJU', lat: null, lon: null }    // 제주 VORTAC
};
// 주파수 또는 ident 로 항행표지 찾기(freq 매칭 오차 허용).
// VOR 목록에서 먼저 찾고, 없으면 로컬라이저 목록에서 찾는다 — ILS 주파수를
// 넣었는데 국을 못 찾아 NAV 가 조용히 아무 일도 하지 않는 일이 없도록.
// LOC 는 방향을 가진 시설이라 접근 코스(crs)를 함께 돌려준다.
// ── 함정 TACAN(I-SHP · 110X) ──
// 움직이는 함정이 국이다 — 위치·거리 기준은 함정(shipLat/shipLon)을 따라 매 순간 옮겨 가고,
// 접근 코스는 함정 침로(함미에서 함수 쪽으로 다가가는 로컬라이저 꼴)다. 함정을 띄우지 않았으면 신호가 없다.
// 주파수 대신 고정 채널 '110X' 하나로 부른다(입력·버튼을 늘리지 않으려고).
// 23 안테나는 돛대 위(해면 위 약 100ft) — 가시선(navLosNm)과 DME 경사거리(dmeDist)가 이 높이로 셈한다
const SHIP_TACAN = { id: 'I-SHP', freq: '110X', name: '함정 TACAN', elev: 100 };
function _shipTacan() {
  const on = (typeof shipVisible !== 'undefined') && shipVisible && shipLat !== null;
  return { id: SHIP_TACAN.id, name: SHIP_TACAN.name, freq: SHIP_TACAN.freq, ship: true, loc: true,
           lat: on ? shipLat : null, lon: on ? shipLon : null, elev: SHIP_TACAN.elev,
           crs: on ? toMag(shipHdg) : undefined };
}
function _isShipTacan(freq, id) {
  return id === SHIP_TACAN.id || String(freq || '').toUpperCase() === SHIP_TACAN.freq;
}
// 매 프레임 — 함정 TACAN 을 잡고 있는 무선은 함정을 따라 국 위치·코스를 옮긴다
function shipTacanSync() {
  ['NAV1', 'NAV2'].forEach(k => {
    const r = navRadios[k];
    if (!r || !r.ship) return;
    const t = _shipTacan();
    r.lat = t.lat; r.lon = t.lon; r.crs = t.crs; r.elev = t.elev;
    if (navSrc === k) {
      navLat = r.lat; navLon = r.lon;
      if (Number.isFinite(r.crs)) vorObsCrs = toTrue(r.crs);
    }
  });
}
function _resolveVor(freq, id) {
  if (_isShipTacan(freq, id)) return _shipTacan();
  const vors = () => { try { return ENR_VORS || []; } catch(e) { return []; } };   // 로드 중 TDZ 대비
  const locs = () => { try { return (typeof LOC_STATIONS !== 'undefined' && LOC_STATIONS) || []; }
                       catch(e) { return []; } };
  const asLoc = L => L && { id: L.id, name: `${L.name} RWY ${L.rwy} LOC`, freq: L.freq,
                            lat: L.lat, lon: L.lon, loc: true, crs: L.crs,
                            elev: L.dme && L.dme.elev };
  const sameF = (a, b) => a && b && Math.abs(parseFloat(a) - parseFloat(b)) < 0.001;
  // 식별부호를 먼저 본다 — 이름을 대고 부른 것이므로 주파수보다 앞선다.
  // 각 단계 안에서는 VOR 이 먼저다(같은 주파수대라도 VOR 을 밀어내지 않는다).
  if (id) {
    const v = vors().find(x => x.id === id && x.freq);
    if (v) return v;
    const L = asLoc(locs().find(x => x.id === id));
    if (L) return L;
  }
  if (freq) {
    const v = vors().find(x => sameF(x.freq, freq));
    if (v) return v;
    // 로컬라이저 주파수는 공항끼리 겹친다 — 108.70 하나만 해도 김포·대구 세 곳이
    // 쓴다. 출력이 약해 가까이서만 잡히는 시설이니, 여러 곳이 걸리면 지금 자리에서
    // 가장 가까운 국을 잡는다(목록 앞쪽을 무조건 잡으면 엉뚱한 공항이 걸린다).
    const cand = locs().filter(x => sameF(x.freq, freq));
    if (cand.length === 1) return asLoc(cand[0]);
    if (cand.length > 1) {
      let best = cand[0], bd = Infinity;
      cand.forEach(x => {
        const d = distance(S.lat, S.lon, x.lat, x.lon);
        if (d < bd) { bd = d; best = x; }
      });
      return asLoc(best);
    }
  }
  return null;
}
// CDU에서 NAV1/NAV2 튜닝 시 호출 — 무선 상태 갱신 + 현재 소스면 PFD 반영
function setNavRadio(navId, freq, id) {
  const r = navRadios[navId]; if (!r) return;
  const old = r.freq;
  if (freq != null) r.freq = freq;
  // id === null  : 호출측이 "이 주파수에 맞는 VOR 없음"을 명시 → 이전 ident를 반드시 버린다
  // id === undefined : 지정 안 함 → 기존 ident 유지
  if (id !== undefined) r.id = id || '';
  // 주파수를 새로 넣었는데 남아있는 ident가 그 주파수와 다르면 ident를 버린다.
  // (버리지 않으면 _resolveVor가 ident를 먼저 맞춰 이전 국으로 되돌아가고 입력 주파수까지 덮어쓴다)
  if (freq != null && r.id) {
    const byId = _resolveVor(null, r.id);
    if (!byId || (byId.ship ? !_isShipTacan(r.freq, null) : Math.abs(parseFloat(byId.freq) - parseFloat(r.freq)) >= 0.001)) r.id = '';
  }
  const v = _resolveVor(r.freq, r.id);
  if (v) { r.lat = v.lat; r.lon = v.lon; r.id = v.id; r.freq = v.freq; r.elev = v.elev || 0;
           r.loc = !!v.loc; r.crs = v.crs; r.ship = !!v.ship; }
  else   { r.lat = null; r.lon = null; r.elev = 0; r.loc = false; r.crs = undefined; r.ship = false; }
  if (navSrc === navId) applyNavRadioToPfd();
  appHookRun('navRadioSet', navId, freq, old, r.freq);   // 36-kuhsys.js — 바꾸기 전 주파수를 STBY 로
}
// ── VOR · LOC 수신 범위 — 전파 가시선(1.23 × (√항공기 고도 ft + √안테나 고도 ft) NM)과 시설 사용 범위 중 작은 쪽 ──
//   VOR 130NM(고고도 · 낮게 날면 가시선이 먼저 막는다) · LOC 18NM(코스 ±10° 안은 25NM · 그 밖 ±35° 는 17NM) ·
//   함정 TACAN 은 가시선만. 범위 밖이면 HSI 편차 막대가 사라지고 빨간 NAV 깃발이 선다(DME · 방위도 '----').
const NAV_RNG = { vor: 130, loc: 18, locNear: 25, locSide: 17 };
function navLosNm(elevFt) { return 1.23 * (Math.sqrt(Math.max(0, (S.alt || 0))) + Math.sqrt(Math.max(0, elevFt || 0) + 15)); }
// omni — DME · 방위 칸처럼 방향을 가리지 않는 쓰임(LOC 도 앞뒤 · 옆 상관없이 25NM 과 가시선만)
function navInRange(r, omni) {
  if (!r || r.lat == null || r.lon == null) return false;
  if (typeof NAV_RANGE_OFF !== 'undefined' && NAV_RANGE_OFF) return true;
  const d = distance(S.lat, S.lon, r.lat, r.lon), los = navLosNm(r.elev || 0);
  if (r.ship) return d <= los;
  let svc = NAV_RNG.vor;
  if (r.loc) {
    svc = NAV_RNG.locSide;
    if (omni) svc = NAV_RNG.locNear;
    else if (Number.isFinite(r.crs)) {   // 로컬라이저 앞쪽(접근 방향) — 코스에서 벗어난 각
      const off = Math.abs(normAS(bearing(r.lat, r.lon, S.lat, S.lon) - normA(toTrue(r.crs) + 180)));
      svc = off <= 10 ? NAV_RNG.locNear : off <= 35 ? NAV_RNG.locSide : 0;
    }
  }
  return d <= Math.min(svc, los);
}
// 현재 navSrc(NAV1/NAV2)의 튜닝 VOR를 PFD 항법 상태로 반영
function applyNavRadioToPfd() {
  const r = navRadios[navSrc];
  if (!r) { navLat = navLon = null; navIcao = ''; return; }
  if (r.lat === null) { const v = _resolveVor(r.freq, r.id); if (v) { r.lat = v.lat; r.lon = v.lon; r.id = v.id; r.elev = v.elev || 0; } }
  navLat = r.lat; navLon = r.lon; navIcao = r.id || '';
  // 로컬라이저는 코스가 시설에 붙어 있다 — 조종사가 OBS 로 돌려 정하는 것이
  // 아니라 접근 코스가 정해져 있다. 튜닝하거나 그 소스로 바꾸는 순간 맞춰 준다.
  // (그 뒤 CRS 손잡이로 미세조정하는 것은 그대로 살아 있다 — 이 함수는 튜닝·
  //  소스 전환 때만 불린다)
  if (r.loc && Number.isFinite(r.crs)) {
    vorObsCrs = toTrue(r.crs);
    try { updateNav(); } catch(e) { _swallow(e); }
  }
  const lbl = document.getElementById('nav-icao-lbl');
  if (lbl) { lbl.style.visibility = 'visible'; lbl.textContent = (r.id || '----') + (r.freq ? ' ' + r.freq : ''); }
}
// BRG1(파란 방위 지시침)이 가리킬 항법시설.
//
// 방위 지시침은 CDI 소스와 따로 도는 계기다. 실제 RMI 도 그렇고, 이 앱도
// 우측 3줄에는 NAV1·NAV2 방위를 소스와 무관하게 늘 띄운다. 그런데 BRG1 은
// navLat/navLon — 즉 "지금 선택된 소스의 국" — 만 보고 있었다. NAV SOURCE 를
// FMS 로 두면 그 값이 비어서, BRG1 을 켜 뒀는데도 좌측 패널·나침반 니들·지도
// BRG1 선이 통째로 사라졌다. 소스를 FMS 로 바꿨다고 꺼질 이유가 없다.
//
// 규칙: 소스가 VOR(NAV1/NAV2)이면 그 국, FMS 면 튜닝돼 있는 NAV1(없으면 NAV2).
// 어느 무선을 가리키는지는 패널의 부제(NAV1/NAV2)에 그대로 나온다.
function brg1Station() {
  if (navSrc !== 'FMS' && navLat !== null && navLon !== null)
    return { lat: navLat, lon: navLon, id: navIcao, src: navSrc,
             elev: (navRadios[navSrc] || {}).elev || 0 };
  for (const k of ['NAV1', 'NAV2']) {
    const r = navRadios[k];
    if (r && r.lat !== null && r.lat !== undefined && r.lon !== null && r.lon !== undefined)
      return { lat: r.lat, lon: r.lon, id: r.id, src: k, elev: r.elev || 0 };
  }
  return null;
}

// ── ILS 글라이드 패스 ────────────────────────────────────────────────
// 튜닝한 로컬라이저에 GP(활공각 송신기)가 있으면, 그 활주로의 강하선을 따라
// 지금 있어야 할 고도를 낸다.
//
// 강하선은 'GP 안테나 자리에서 비행장 표고, 거기서부터 접근 방향으로 강하각
// 만큼 올라가는 면' 으로 본다. GP 안테나는 접지대 옆에 서 있으므로 이 기준이
// 실제 강하선과 거의 겹친다(문턱 통과 높이 50ft 안팎의 차이).
//
// 편차는 계기와 같이 '각도' 로 잰다. ILS 규격상 최대편위가 0.7° 이므로
// 한 점(dot)이 0.35° 다.
const GS_FULL_DEG = 0.7;        // 최대편위(°)
const GS_MAX_NM   = 25;         // 이보다 멀면 신호를 잡지 못한 것으로 본다
// 지금 튜닝된 국이 GP 를 가진 로컬라이저면 그 정보를 돌려준다.
function gsStation() {
  for (const k of ['NAV1', 'NAV2']) {
    if (navSrc !== k) continue;
    const r = navRadios[k];
    if (!r || !r.loc || !r.id) return null;
    try {
      const L = (typeof LOC_STATIONS !== 'undefined' ? LOC_STATIONS : []).find(x => x.id === r.id);
      if (L && L.gp) return L;
    } catch(e) { _swallow(e); }
    return null;
  }
  return null;
}
// 그 비행장의 표고(ft) — 강하선의 밑동이다.
function _gsFieldElev(L) {
  try {
    const code = (L.apt || '').slice(2);
    const a = AIRFIELD_INFO.find(x => x.code === code);
    if (a && Number.isFinite(a.elev)) return a.elev;
  } catch(e) { _swallow(e); }
  return 0;
}
// 글라이드 패스 편차. 잡히지 않으면 null.
//   dev  : 각도 편차(°). + = 강하선 위(높다)
//   dots : 계기 점(dot). + = 위. 최대편위 2점
//   path : 지금 자리에서의 강하선 고도(ft)
//   d    : GP 안테나까지 거리(NM)
function gsDeviation() {
  const L = gsStation();
  if (!L) return null;
  const g = L.gp;
  const d = distance(S.lat, S.lon, g.lat, g.lon);
  if (!(d > 0.15) || d > GS_MAX_NM) return null;          // 너무 가깝거나 멀다
  // 접근하는 쪽에 있어야 한다 — 안테나 뒤쪽(활주로 너머)에서는 잡히지 않는다.
  const brgToAc = bearing(g.lat, g.lon, S.lat, S.lon);
  if (Math.abs(normAS(brgToAc - toTrue(normA(L.crs + 180)))) > 90) return null;
  const ang = Number.isFinite(g.angle) ? g.angle : 3;
  const dFt = d * FT_PER_NM;
  const path = _gsFieldElev(L) + dFt * Math.tan(ang * D2R);
  const dev  = Math.atan2(S.alt - path, dFt) / D2R;
  return { dev, dots: dev / (GS_FULL_DEG / 2), path, d, angle: ang, id: L.id };
}

// ── DME 경사거리(slant range) ────────────────────────────────────────
// DME 는 항공기와 지상국 안테나 사이의 '직선거리' 를 잰다. 지도상의 수평거리가
// 아니다. 그래서 6,000ft 로 송신소 상공을 지나가면 0 이 아니라 약 1.0NM 에서
// 멈춘다(6,000ft ÷ 6,076.1ft = 0.99NM). 이 차이가 흔히 말하는 DME 경사거리
// 오차이고, 고도가 높고 국이 가까울수록 커진다 — 상공에서 최대, 멀어지면 0 에
// 수렴한다. GPS/FMS 가 주는 거리는 수평거리라 이 오차가 없다.
//
// 지상국 표고는 AIP 에 실린 값이 있으면 쓰고(vor.elev, ft), 없으면 0 으로 둔다.
// 국 표고를 빼먹어도 오차는 그 표고만큼(수백 ft = 0.1NM 미만)이다.
const FT_PER_NM = 6076.115;
function dmeDist(lat, lon, stnElevFt) {
  const d = distance(S.lat, S.lon, lat, lon);
  const dh = (S.alt - (stnElevFt || 0)) / FT_PER_NM;
  return Math.sqrt(d * d + dh * dh);
}

// PFD OAT용 지면 온도(°C) — METAR 조회 시 갱신, 기본은 ISA 해면온도 15°C.
// 09-cdu.js 에 있던 것을 여기로 옮겼다. 거기서 정의하면 첫 drawPFD 가 그보다
// 먼저 돌아 "_oatSurfaceC is not defined" 예외가 한 번 나고 OAT 가 빈 채로 그려졌다.
window._oatSurfaceC = window._oatSurfaceC ?? 15;

// ── 유효 코스선(단일 소스) ────────────────────────────────────────────
// CDI 편차·지도 코스선·NAV 오토파일럿이 서로 다른 기준선을 쓰면
// "ON COURSE인데 지도에서는 어긋나 보이는" 현상이 생긴다. 아래 한 곳에서만 정의한다.
//   returns { from:[lat,lon], to:[lat,lon], crs } — from→to 대권이 코스선
// 평행 항로(PARALLEL TRACK · KUH-1CG FLM 7.16) — 활성 레그를 왼쪽 · 오른쪽으로 nm 만큼 옮겨 난다(CDU FPL OPTIONS · 55b-fplx.js 가 켠다).
//   옮긴 선이 곧 코스선이라 CDI · 지도 코스선 · NAV 오토파일럿 · 시퀀싱(옮긴 끝점까지 거리)이 모두 그 선을 쓴다
const navPtk = { on: false, dir: 'R', nm: 3 };
function _navPtkLine(L) {
  if (!navPtk.on) return L;
  const side = navPtk.dir === 'L' ? -90 : 90, nm = clamp(+navPtk.nm || 1, 1, 50);
  const cTo = normA(bearing(L.to[0], L.to[1], L.from[0], L.from[1]) + 180);   // 끝점에서의 코스(대권은 자리마다 방위가 다르다)
  return { from: destPoint(L.from[0], L.from[1], normA(L.crs + side), nm),
           to: destPoint(L.to[0], L.to[1], normA(cTo + side), nm), crs: L.crs, ptk: true };
}
function activeCourseLine() {
  if (navSrc !== 'FMS') {
    if (navLat === null || navLon === null) return null;
    // VOR/LOC: 국(局)을 지나는 OBS 코스선
    const from = destPoint(navLat, navLon, normA(vorObsCrs + 180), 100);
    return { from, to: [navLat, navLon], crs: vorObsCrs };
  }
  if (S.awp < 0 || S.awp >= S.wps.length) return null;
  // 홀딩 진입·선회 중에는 대기 인바운드 코스가 활성 코스선이 된다(Twist).
  // 조종사가 픽스 통과와 함께 OBS 코스를 인바운드 코스로 돌리는 절차와 같다.
  if (holdOn && holdFix && _holdPhase !== 'TOFIX') {
    return { from: destPoint(holdFix.lat, holdFix.lon, normA(holdCrs + 180), 20),
             to: [holdFix.lat, holdFix.lon], crs: holdCrs };
  }
  const wp = S.wps[S.awp];
  // 지정 진입 코스(CDU 웨이포인트 카드) — 이 지점을 그 방위로 향해 들어간다.
  // OBS 와 같은 모양의 선이지만, 코스를 지점마다 따로 들고 있는 것이 다르다.
  if (!obsOn && Number.isFinite(wp.inCrs)) {
    const cT = toTrue(wp.inCrs);
    return { from: destPoint(wp.lat, wp.lon, normA(cT + 180), 100),
             to: [wp.lat, wp.lon], crs: cT };
  }
  // 이전 경유점이 있으면 그 구간(leg)이 코스선
  if (!obsOn && S.fwp >= 0 && S.fwp < S.wps.length) {
    const f = S.wps[S.fwp];
    // DME 아크 구간(Y 절차) — 이 구간의 코스는 직선이 아니라 기준국을 중심으로
    // 한 원호다. 조종사는 "기준국에서 10NM 을 유지하며 돈다". 종전에는 두 픽스를
    // 잇는 직선으로 날아 원호 안쪽을 가로질렀다(지도에는 원호가 그려져 있는데도).
    // 반지름은 양 끝점까지의 거리 평균 — 지도에 그리는 arcPoints 와 같은 기준이다.
    if (wp.arc && Number.isFinite(wp.arc.clat) && Number.isFinite(wp.arc.clon)) {
      const c = wp.arc;
      const r = (distance(c.clat, c.clon, f.lat, f.lon) +
                 distance(c.clat, c.clon, wp.lat, wp.lon)) / 2;
      if (r > 0.5) {
        return { from: [f.lat, f.lon], to: [wp.lat, wp.lon],
                 crs: bearing(f.lat, f.lon, wp.lat, wp.lon),
                 arc: { clat: c.clat, clon: c.clon, r, dir: c.dir === 'L' ? 'L' : 'R' } };
      }
    }
    return _navPtkLine({ from: [f.lat, f.lon], to: [wp.lat, wp.lon],
             crs: bearing(f.lat, f.lon, wp.lat, wp.lon) });
  }
  // 그 외(OBS·Direct-To)는 선택 코스(S.crs)가 활성 경유점을 지나는 선
  const from = destPoint(wp.lat, wp.lon, normA(S.crs + 180), 100);
  return { from, to: [wp.lat, wp.lon], crs: S.crs };
}
// 코스선 기준 횡편차(NM, + = 코스 오른쪽)
function courseXtk(L) {
  if (!L) return 0;
  if (L.arc) {
    // 아크에서는 "기준국에서 정해진 거리" 가 코스다 — 그 거리와의 차이가 편차.
    // 우선회(시계방향)면 기준국이 오른쪽에 있으므로, 바깥으로 벗어나는 것은
    // 코스의 왼쪽으로 벗어나는 것이다(+ = 코스 오른쪽).
    const d = distance(S.lat, S.lon, L.arc.clat, L.arc.clon);
    return L.arc.dir === 'R' ? (L.arc.r - d) : (d - L.arc.r);
  }
  // 24 GPS 끊김 — FMS 는 추측항법으로 셈한 자리(참 위치 + 쌓인 오차)에서 본 편위를 보인다(66-gnss.js)
  const o = navSrc === 'FMS' && typeof gnssPosOff === 'function' ? gnssPosOff() : null;
  return crossTrack(L.from[0], L.from[1], L.to[0], L.to[1], S.lat + (o ? o.dLat : 0), S.lon + (o ? o.dLon : 0));
}
// 현재 위치에서 본 코스선의 방향(대권은 위치마다 방위가 달라진다)
function courseCrsHere(L) {
  if (!L) return 0;
  if (L.arc) {
    // 지금 있는 자리에서의 접선 방향 — 기준국에서 본 방위의 ±90°.
    // 원호를 도는 동안 매 순간 바뀐다(그래서 직선 코스로는 흉내 낼 수 없다).
    const th = bearing(L.arc.clat, L.arc.clon, S.lat, S.lon);
    return normA(th + (L.arc.dir === 'R' ? 90 : -90));
  }
  const d = distance(L.from[0], L.from[1], L.to[0], L.to[1]);
  if (d < 0.05) return L.crs;
  // 항공기를 코스선에 정사영한 지점에서의 진행 방위
  const alongNM = clamp(d - distance(S.lat, S.lon, L.to[0], L.to[1]), 0, d);
  const b0 = bearing(L.from[0], L.from[1], L.to[0], L.to[1]);
  const proj = destPoint(L.from[0], L.from[1], b0, alongNM);
  return bearing(proj[0], proj[1], L.to[0], L.to[1]);
}
let rnp     = 1.0;     // RNP value for FMS CDI scale

// ── 자세 ↔ 속도 ──
// 고도를 지키며(수평 비행 파워) 나는 헬기는 자세 하나가 곧 속도다:
//   기수 내림 −10° 140kt · 수평 0° 120kt · 기수 2° 100kt · 기수 6° 호버(0kt)
//   (숙일 때 1° 당 2kt — 빨라질수록 항력이 급히 늘어 덜 는다 · 0~2° 는 1° 당 10kt · 2~6° 는 1° 당 25kt)
//   6° 보다 더 들면 뒤로 간다(같은 기울기로 이어 −40kt 에서 멎는다).
// 감속 강하(수평 비행 파워보다 레버를 내린 채 기수를 든다 — 접근 절차) 때는 PITCH_SPD_DESC:
//   기수 7.5° 면 35kt 까지만 준다. 수평 파워로 받쳐야 그 아래로(호버까지) 준다(14-simmode.js).
// SIM 모드의 조종(14-simmode.js)과 AFCS 의 자동 자세가 같은 식을 쓴다.
// 흰수리(KUH-1CG)는 실제 HUMS 기록의 안정 자세(00-params.js TUNE.kuhHums — 호버 5.1° · 72kt 3.55° · 112kt 0° · 120kt −0.45°)
// 다른 기종은 기종 표(00-params.js TUNE.pitchAc — 순항 속도 비율로 늘이고 줄인 공통 표)가 있으면 그것, 없으면 공통 표
const _PITCH_AC = (() => { const P = TUNE.pitchAc || {}; return P[AC_TYPE] || (acIs('b206') && !acR22() && !acExact('md500') ? P.b206 : null); })();
const PITCH_SPD = KUH_HUMS ? KUH_HUMS.pitch : (_PITCH_AC || [[-10, 140], [0, 120], [2, 100], [6, 0]]);                 // 수평 비행 기준 · 호버 6°
const PITCH_SPD_DESC = KUH_HUMS ? KUH_HUMS.pitchDesc : (_PITCH_AC ? _PITCH_AC.filter(r => r[0] <= 2) : [[-10, 140], [0, 120], [2, 100]]).concat([[4, 50], [7.5, 35], [9, 0]]);   // 감속 강하 — 4° 까지는 수평과 같고, 4~7.5° 는 50 → 35kt(접근 감속 · 흰수리 4 → 6.6°)
// 무게 · 무게중심이 자세 ↔ 속도를 옮긴다(SIM 중에 14d-simaero.js 가 고친다 — 기준 무게 · 가운데 무게중심이면 cg 0 · kw 1 로 그대로)
//   기체 자세 = 호버 자세 + cg + (표 자세 − 호버 자세) × kw — 뒤 무게중심이면 기수가 들리고(cg +), 무거우면 같은 속도에 원판을 덜 기울인다(kw = 기준 ÷ 무게)
const pitchAero = { cg: 0, kw: 1 };
const PITCH_HOV = PITCH_SPD.find(r => r[1] === 0)[0];   // 호버(0kt) 자세
function _pitchIn(pit) { return simModeOn ? PITCH_HOV + (pit - pitchAero.cg - PITCH_HOV) / pitchAero.kw : pit; }
function _pitchOut(tp) { return simModeOn ? PITCH_HOV + pitchAero.cg + (tp - PITCH_HOV) * pitchAero.kw : tp; }
//   // [자세°(기수 올림 +), 속도 kt]
function _pitchSeg(i, T = PITCH_SPD) {
  const a = T[i], b = T[i + 1];
  return { p0: a[0], v0: a[1], k: (b[1] - a[1]) / (b[0] - a[0]) };   // kt / °
}
function spdFromPitch(pit, T = PITCH_SPD) {
  pit = _pitchIn(pit);
  const n = T.length;
  let i = 0;
  while (i < n - 2 && pit > T[i + 1][0]) i++;      // 끝 구간 밖은 그 기울기로 잇는다
  const g = _pitchSeg(i, T);
  return g.v0 + (pit - g.p0) * g.k;
}
// 감속 강하에서 그 자세가 정하는 속도(7.5° 35kt)
function spdFromPitchDesc(pit) { return spdFromPitch(pit, PITCH_SPD_DESC); }
// 그 속도로 고도를 지키며 날 자세(위 식의 역)
function pitchFromSpd(spd) {
  const n = PITCH_SPD.length;
  let i = 0;
  while (i < n - 2 && spd < PITCH_SPD[i + 1][1]) i++;
  const g = _pitchSeg(i);
  return clamp(_pitchOut(g.p0 + (spd - g.v0) / g.k), -60, 60);
}

// ══════════════════════════════════════════════════════
// STOPWATCH
// ══════════════════════════════════════════════════════
// 스톱워치는 벽시계가 아니라 **시뮬 시간**으로 간다.
// 계기비행에서 이걸로 아웃바운드 1분·선회 시점을 재는데, 배속을 걸면 기체는
// 8배로 나는데 시계만 실시간으로 가서 눈금이 서로 어긋난다. 홀딩 레그 타이머
// (_holdT += dt)와 같은 시간축이어야 "1분 뒤 선회" 가 맞아떨어진다.
//   · 배속 ×N  → N 배로 흐른다
//   · 시뮬 정지 → 멈춘다(기체가 멈춰 있으니 시간도 멈춘다)
//   · GPS 모드 → 실제 비행이므로 실시간
// 그래서 경과시간을 Date.now() 차로 구하지 않고 매 프레임 더해 쌓는다(swAddMs).
const SW = { running: false, accMs: 0 };

function swElapsedMs() {
  return SW.accMs;
}
// 프레임마다 흘려 넣는 시간(ms). 흐름의 기준은 부르는 쪽(simStep)이 정한다.
function swAddMs(ms) {
  if (SW.running && ms > 0) SW.accMs += ms;
}
// 스톱워치는 PFD 안(HSI 오른쪽 아래 — 메시지 시현창 · HOCAS 아래)에 그린다(03-pfd.js drawStopwatch). FCP 칸은 없앴다.
function _swRedraw() { try { if (typeof drawPFD === 'function') drawPFD(); } catch (e) { _swallow(e); } }
function swToggle() { SW.running = !SW.running; _swRedraw(); }
function swReset() { SW.running = false; SW.accMs = 0; _swRedraw(); }

// ── NAV source / ICAO / RNP ──
function setNavSrc(src) {
  navSrc = src;
  document.querySelectorAll('.nav-src-btn').forEach(b => b.classList.remove('active'));
  const btn = document.getElementById('nav-' + src.toLowerCase());
  if (btn) btn.classList.add('active');
  const lbl = document.getElementById('nav-icao-lbl');
  if (src === 'FMS') {
    navLat = navLon = null; navIcao = '';
    if (lbl) lbl.style.visibility = 'hidden';
  } else {
    applyNavRadioToPfd();   // NAV1/NAV2 튜닝 VOR를 CDI/BRG에 반영
  }
  // NAV 전환 시 vorObsCrs는 자동으로 덮어쓰지 않음(사용자 설정 래디얼 유지)
  updateCrsButtons();
  updateNav();
}
function setRnp(val) {
  rnp = val;
  document.querySelectorAll('.rnp-btn').forEach(b => b.classList.remove('active'));
  const idMap = { 4:'rnp-4', 2:'rnp-2', 1:'rnp-1', 0.3:'rnp-03' };
  const el = document.getElementById(idMap[val]);
  if (el) el.classList.add('active');
}
// 스톱워치 ↔ 현재 시각 통합 위젯 (TIME/STOP WATCH 버튼으로 전환)
let _swMode = 'clock';   // 'sw' | 'clock' — 기본은 현재 시각 표시
function swSetMode(m) { _swMode = m; _swRedraw(); }
// 지금 보일 글자 — 스톱워치 mm:ss.t · 시계 hh:mm:ss(로컬)
function swText() {
  if (_swMode === 'sw') {
    const ms = swElapsedMs(), m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000), t = Math.floor((ms % 1000) / 100);
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + t;
  }
  const d = new Date(), p2 = n => String(n).padStart(2, '0');
  return `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;
}
function swRender() { /* 프레임마다 drawPFD 가 swText() 를 그린다 */ }
// 시계는 1초마다 — 시뮬이 멈춰 있어도 PFD 의 시각이 흐르게
function clockRender() { if (_swMode === 'clock' && !S.running) _swRedraw(); }
frameOn('clock', clockRender, 1); // 그림만(단순화 23 — 한 그림 박자 · 창이 숨으면 쉰다)

