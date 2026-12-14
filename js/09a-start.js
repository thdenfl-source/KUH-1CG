// ─────────────────────────────────────────────────────────────
// 09a-start.js — 시작 위치 · 출발 공항(09-cdu.js 에서 나눈 조각)
// 09-cdu.js 보다 먼저 읽힌다 — 09-cdu.js 의 init() 이 읽는 도중 _startPosInit 을 부르기 때문(전에는 같은 파일 안 함수 끌어올림으로 됐다).
// 여기에는 선언(var · function)만 있어 먼저 읽어도 다른 파일을 부르지 않는다.
// ─────────────────────────────────────────────────────────────

// ── 시작 위치 · 출발 공항 ──
// 시작할 때 GPS(기기 위치)는 쓰지 않는다 — GPS 는 꺼진 채 시작하고, 필요하면 지도의 GPS
// 버튼으로 켠다. 처음 열면(비밀번호 화면이 걷힌 뒤) 출발 공항을 고르는 창을 띄운다 —
// 지도의 ICAO 공항 목록이다. 고르면 그 공항의 활주로 가운데 지면에 활주로 방향으로 세운다
// (data/runways.js — 가장 긴 활주로 · 첫 번호 쪽 방향, 자료가 없으면 공항 기준점). 고르기
// 전·건너뛰면 김포(START_APT_DEF) 활주로에서 시작한다. 같은 탭에서 새로고침하면(자동 리로드
// 포함) 다시 묻지 않는다(sessionStorage). 브라우저를 새로 열면 묻는다 — 지난번 상태가 남아
// 있어 되살렸더라도(localStorage 의 스냅숏은 6시간 남는다) 묻고, 건너뛰면 되살린 자리에서 이어 간다.
// 공항에서 새로 시작하면 시동 · 전기 · 전자장비는 모두 켜고 AFCAU 의 AUTO TRIM(YAW · ROLL ·
// PITCH)만 꺼 둔다(startStateApply) — AUTO TRIM 은 HOVER FOLLOW 만 맡는다(14-simmode.js).
var START_APT_DEF = lsGet('vfrStartAptLast', null) || 'RKSS';   // 지난번에 고른 출발 공항(없으면 김포)   // var — init()(이 파일 앞쪽)이 먼저 부른다
var _startPicked = false;          // 창에서 공항을 골랐으면 load 때 기본 공항으로 되돌리지 않는다
// 훈련 세트(30-scenario.js scnStartSet)로 새로 연 것 — 세트가 자리 · 기수를 정하므로 출발 공항으로 되돌리지 않고 고르기 창도 띄우지 않는다
//   (부하가 크면 load 때의 기본 공항 자리 잡기가 세트보다 늦게 돌아 기수를 활주로 방향으로 덮어쓰던 일)
function _startSetPending() {
  try {
    if (window._scnSetApplied || /^#scnset=/.test(location.hash || '') || sessionStorage.getItem('scnPending')) return true;   // 주소 꼬리(30-scenario.js)
    const l = lsGet('scnPending', null), v = l && JSON.parse(l);   // 2분 안에 맡긴 것만(오래 남은 것은 무시)
    return !!(v && Date.now() - (v._t || 0) < 120000);
  } catch (e) { return !!window._scnSetApplied; }
}
function _startPosInit(restored) {
  // init() 은 이 파일을 읽는 도중에 돈다 — 콘솔(17-upper) · SIM(14-simmode) · 무전기(21-c5000)가
  // 아직 없으므로 자리만 먼저 옮기고, 스위치 · 지면 세우기는 모두 읽은 뒤(load) 다시 한다
  // 브라우저를 새로 열면(같은 탭 새로고침이 아니면) 지난 상태가 남아 있어도 늘 출발 공항 활주로 바닥에서 시작한다 —
  // 지난번 비행의 자리 · 상위모드(IAS 등)를 이어 받지 않는다. 같은 탭 새로고침(자동 리로드)만 그 자리에서 이어 간다.
  let asked = false;
  try { asked = sessionStorage.getItem('vfrStartApt') === '1'; } catch (e) { asked = false; }
  if (!restored || !asked) {
    startAirportSet(START_APT_DEF, { quiet: true });
    const again = () => { if (!_startPicked && !_startSetPending()) startAirportSet(START_APT_DEF, { quiet: true }); };
    if (document.readyState === 'complete') setTimeout(again, 0);
    else window.addEventListener('load', again, { once: true });
  }
  // (KUH-1CG 저장소 — 날지 않으므로 출발 공항을 묻지 않는다 · 기본 공항 자리에 둔다. HUMS 를 재생하면 그 자리로 옮겨 간다)
}
// 그 공항의 활주로 가운데 · 방향 — { lat, lon, hdg(진방위), id } · 활주로 자료가 없으면 null
function startRunwayOf(icao) {
  const ap = (typeof RUNWAYS === 'undefined' ? [] : RUNWAYS).find(r => r.apt === icao);
  if (!ap || !ap.rwys || !ap.rwys.length) return null;
  let best = null;
  for (const r of ap.rwys) {
    const lat0 = (r.a[0] + r.b[0]) / 2, lon0 = (r.a[1] + r.b[1]) / 2;
    const kx = mPerDegLon(lat0), ky = M_PER_DEG;
    const dx = (r.b[1] - r.a[1]) * kx, dy = (r.b[0] - r.a[0]) * ky, L = Math.hypot(dx, dy);
    if (!best || L > best.L) {
      const hdg = ((Math.atan2(dx, dy) * R2D) + 360) % 360;   // a(첫 번호 쪽 시단) → b
      best = { lat: lat0, lon: lon0, hdg, id: r.id.split('/')[0], L };
    }
  }
  return best;
}
// 공항에서 새로 시작할 때의 스위치 — 시동(두 엔진 FLY · 연료 OPEN) · 전기(GEN · TRU · BATT) ·
// 전자장비(AFCAU AP · AVCS · MPP RADAR/EGPWS/DMM · C-5000) 모두 켜고, AUTO TRIM 세 버튼만 OFF
function startStateApply() {
  if (typeof ovhdSet !== 'function') return;
  // 상부 · 하부 콘솔을 모두 처음 위치로 되돌린 뒤 시동 상태를 얹는다(지난번에 바꿔 둔 스위치를 이어 받지 않는다)
  try { if (typeof ovhdReset === 'function') ovhdReset(); } catch (e) { _swallow(e); }
  const set = (id, v) => { try { if (ovhdGet(id) !== v) ovhdSet(id, v); } catch (e) { _swallow(e); } };
  [['trng1', 'NORM'], ['trng2', 'NORM'], ['fire1', 'UNARMED'], ['fire2', 'UNARMED'],
   ['fuel1', 'OPEN'], ['fuel2', 'OPEN'], ['pcd1', 'FLY'], ['pcd2', 'FLY'],
   ['gen1', 'ON'], ['gen2', 'ON'], ['tru1', 'ON'], ['tru2', 'ON'], ['batt', 'ON'],
   ['ahrs1Cut', 'OUT'], ['ahrs2Cut', 'OUT'],
   ['ap1', 'OUT'], ['ap2', 'OUT'], ['tfCol', 'OUT'], ['tfCyc', 'OUT'],
   ['atYaw', 'IN'], ['atRoll', 'IN'], ['atPitch', 'IN'],                  // AUTO TRIM 만 OFF
   ['avcsPower', 'IN'], ['mpp0', 'IN'], ['mpp1', 'IN'], ['mpp2', 'IN'],
   ['parkBrake', 'SET'], ['noseLock', 'LOCK'], ['fltArmSw', 'ARMED']].forEach(([id, v]) => set(id, v));   // 활주로에 세워 둔 상태 — 파킹 브레이크 SET · 앞바퀴 LOCK · 비상 부주 ARMED
  // 상위모드는 모두 풀고 시작한다(IAS 가 걸린 채로 시작하던 일 — 07-sim.js afcsReleaseAll)
  try { afcsReleaseAll(); } catch (e) { _swallow(e); }
  try {
    if (typeof c5 !== 'undefined' && !c5.on) { c5.on = true; c5.page = 'HOME'; _c5Save(); c5Render(); }
  } catch (e) { _swallow(e); }
  try { if (typeof fadecSync === 'function') fadecSync(); } catch (e) { _swallow(e); }   // 시작 상태는 이미 돌고 있다(시동 절차 없이)
  try { if (typeof simModeOn !== 'undefined' && simModeOn && typeof simEngApply === 'function') simEngApply(true); } catch (e) { _swallow(e); }
  appHookRun('startStateApply');   // 48d 팬더 — AUTO TRIM 은 켜 둔다
}
// 그 공항 활주로 가운데 지면에 활주로 방향으로 세운다 — 출발 공항을 고를 때(AIRPORTS)
function startAirportSet(icao, opt = {}) {
  const a = AIRPORTS.find(x => x.ident === icao);
  if (!a) return false;
  const rw = startRunwayOf(icao);
  S.lat = rw ? rw.lat : a.lat; S.lon = rw ? rw.lon : a.lon; S.lastT = null;
  if (rw) S.hdg = rw.hdg;
  S.trail = []; try { updateTrail(); } catch (e) { _swallow(e); }
  try { startStateApply(); } catch (e) { _swallow(e); }
  try { if (typeof acPlaceOnGround === 'function') acPlaceOnGround(); } catch (e) { _swallow(e); }
  _startGroundSettle();
  try { leafMap.setView([S.lat, S.lon], 13, { animate: false }); } catch (e) { _swallow(e); }
  try { updateAcOnMap(); updateNav(); updateCenterCoord(); } catch (e) { _swallow(e); }
  if (!opt.quiet) uiToast(`${a.ident} ${a.name} ${rw ? 'RWY ' + rw.id + ' 가운데' : ''}에서 시작합니다 — 시동 · 전자장비 ON · AUTO TRIM OFF`);
  return true;
}
// 옮긴 자리의 지형 고도는 조금 뒤에 들어온다(14b-simgnd.js simGroundFt — 타일이 오기 전에는 0) — 그 사이 0ft 에 놓였으면 땅속(김포 59ft)에 묻힌다.
// 그 자리에 멈춰 있는 동안(30초까지) 지면 고도가 바뀔 때마다 다시 지면에 올려 둔다 — 예전 4초로는 바쁠 때 타일이 더 늦게 와 땅속에 남았다.
// 처음 한 번은 어긋남을 바로 고치고, 그 뒤에는 '땅 높이가 바뀌었고 기체가 아직 옛 지면에 앉아 있을 때'만 올린다
// (컬렉티브를 올려 제자리에서 뜬 기체를 지면으로 끌어내리지 않는다).
let _startSettleT = null;
function _startGroundSettle() {
  if (_startSettleT) clearTimeout(_startSettleT);
  const lat0 = S.lat, lon0 = S.lon, t0 = Date.now();
  let g0 = null;
  const tick = () => {
    _startSettleT = null;
    if (Date.now() - t0 > 30000 || S.lat !== lat0 || S.lon !== lon0 || S.spd !== 0) return;
    try {
      if (typeof simGroundFt === 'function' && typeof acPlaceOnGround === 'function') {
        const g = simGroundFt();
        if (Math.abs(S.alt - g) > 0.5) {
          if (g0 === null) acPlaceOnGround();                          // 처음 한 번 — 어긋남을 바로 고친다
          else if (Math.abs(S.alt - g0) < 0.5) simSetOnGround();       // 그 뒤로는 높이만(SIM 의 토크 · NR 은 그대로 — 시동 중이어도)
        }
        g0 = g;
      }
    } catch (e) { _swallow(e); }
    _startSettleT = setTimeout(tick, 50);
  };
  tick();   // 첫 확인은 곧바로 — 50ms 뒤로 미루면 그 사이 뜬 기체(빠른 CI 의 검사)를 '처음 어긋남'으로 보고 끌어내렸다
}
// 출발 공항 고르기 창 — ICAO · 이름으로 걸러 찾을 수 있다. 닫으면(건너뛰기) 이미 세워 둔 기본 공항(지난번에 고른 곳 · 처음은 김포) 활주로 그대로
// (되살린 상태가 있으면 그 자리에서 이어서, 아니면 송도).
// 3D 버튼 줄 '✈ 시작 위치'(Cockpit Mode 에서도) — 처음 시작할 때처럼 공항 → 시작 자리를 고른다
function startPosOpen() { try { openStartAirportPicker(false, { again: true }); } catch (e) { _swallow(e); } }
function openStartAirportPicker(resume, opt = {}) {
  if (document.querySelector('.start-apt')) return;
  const back = document.createElement('div');
  back.className = 'ui-dlg-back';
  const dlg = document.createElement('div');
  dlg.className = 'ui-dlg start-apt';
  dlg.setAttribute('role', 'dialog');
  dlg.setAttribute('aria-modal', 'true');
  dlg.innerHTML = `
    <div class="ui-dlg-msg"><b>출발 공항을 고르세요</b><br><span class="start-apt-sub">공항을 고르면 시작 자리(활주로 위 · 5NM 공중)를 고릅니다 · 시동 · 전자장비 ON · AUTO TRIM OFF · GPS 는 꺼진 채</span></div>
    <input class="ui-dlg-in start-apt-q" type="text" placeholder="ICAO 또는 이름 (예: RKSI · 김포)" autocomplete="off">
    <div class="start-apt-list">${AIRPORTS.map(a =>
      `<button type="button" class="start-apt-btn" data-icao="${a.ident}"><b>${a.ident}</b> ${a.name}</button>`).join('')}</div>
    <div class="ui-dlg-btns"><button type="button" class="start-apt-skip">${opt.again ? '닫기(지금 자리 그대로)' : `건너뛰기(${START_APT_DEF} 활주로)`}</button></div>`;
  const close = () => {
    try { sessionStorage.setItem('vfrStartApt', '1'); } catch (e) { _swallow(e); }
    document.removeEventListener('keydown', onKey, true);
    try { back.remove(); } catch (e) { _swallow(e); }
  };
  // 건너뛰기 — 기본 공항 활주로 그대로. 지면 맞춤(_startGroundSettle)은 앱을 켤 때부터 도는데, 이 창에 머무는 동안 그 시간이 지난 뒤
  //   지형 고도가 들어오면 0ft(김포 59ft 땅속)에 남았다 — 처음 시작(되살린 자리 · 비행 중 다시 연 창이 아닐 때)이면 닫을 때 다시 맞춘다
  const skip = () => { close(); if (!opt.again && !resume) _startGroundSettle(); };
  function onKey(ev) {
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); skip(); }
    else if (ev.key === 'Enter') {
      const first = [...dlg.querySelectorAll('.start-apt-btn')].find(b => b.style.display !== 'none');
      if (first) { ev.preventDefault(); ev.stopPropagation(); first.click(); }
    }
  }
  dlg.addEventListener('click', ev => {
    const b = ev.target.closest('.start-apt-btn');
    if (b) {
      close(); _startPicked = true; lsSet('vfrStartAptLast', b.dataset.icao);
      startAirportSet(b.dataset.icao);
      openStartPosPicker(b.dataset.icao);   // 이어서 시작 자리(활주로 위 셋 · 5NM 공중 여섯)를 고른다
      return;
    }
    if (ev.target.closest('.start-apt-skip')) skip();
  });
  const q = dlg.querySelector('.start-apt-q');
  q.addEventListener('input', () => {
    const k = q.value.trim().toUpperCase();
    dlg.querySelectorAll('.start-apt-btn').forEach(b => {
      b.style.display = (!k || b.textContent.toUpperCase().includes(k)) ? '' : 'none';
    });
  });
  document.addEventListener('keydown', onKey, true);
  back.appendChild(dlg);
  document.body.appendChild(back);
}

// ══ 시작 자리 — 공항을 고른 뒤 활주로 그림에서 고른다 ══
//   땅(출력 0): 첫 번호 쪽 활주로 끝 · 활주로 가운데 · 반대쪽 활주로 끝 — 활주로 방향으로
//   공중: 양쪽 활주로 끝에서 5NM · 1500ft · 진입로(활주로 연장선) 정대 · 좌우 30° — 그 활주로 끝을 향해 · 속도 80kt(고정익 120kt)
//   Enter · 건너뛰기 = 활주로 가운데(이미 세워 둔 자리)
const START_AIR_NM = 5, START_AIR_FT = 1500, START_AIR_DEG = 30, START_THR_IN_M = 60;
// 가장 긴 활주로의 두 끝 · 방향 · 번호 — a(첫 번호 쪽 활주로 끝) → b
function startRunwayEnds(icao) {
  const ap = (typeof RUNWAYS === 'undefined' ? [] : RUNWAYS).find(r => r.apt === icao);
  if (!ap || !ap.rwys || !ap.rwys.length) return null;
  let best = null;
  for (const r of ap.rwys) {
    const lat0 = (r.a[0] + r.b[0]) / 2, kx = mPerDegLon(lat0), ky = M_PER_DEG;
    const dx = (r.b[1] - r.a[1]) * kx, dy = (r.b[0] - r.a[0]) * ky, L = Math.hypot(dx, dy);
    if (!best || L > best.L) {
      const [ia, ib] = String(r.id || '').split('/');
      best = { a: { lat: r.a[0], lon: r.a[1] }, b: { lat: r.b[0], lon: r.b[1] }, hdg: ((Math.atan2(dx, dy) * R2D) + 360) % 360, L, idA: ia || '', idB: ib || '' };
    }
  }
  return best;
}
// 한 점에서 방위(진) · 거리(m)만큼 간 자리
function _startMove(p, brg, m) {
  const r = brg * D2R, ky = M_PER_DEG, kx = mPerDegLon(p.lat);
  return { lat: p.lat + m * Math.cos(r) / ky, lon: p.lon + m * Math.sin(r) / kx };
}
function _startBrg(p, q) {
  const kx = mPerDegLon(p.lat);
  return ((Math.atan2((q.lon - p.lon) * kx, (q.lat - p.lat) * M_PER_DEG) * R2D) + 360) % 360;
}
// 아홉 자리 — { k, air, lat, lon, hdg, label }
function startPositions(icao) {
  const R = startRunwayEnds(icao); if (!R) return [];
  const H = R.hdg, back = (H + 180) % 360, nm = START_AIR_NM * NM2M, d = START_AIR_DEG;
  const thrA = _startMove(R.a, H, START_THR_IN_M), thrB = _startMove(R.b, back, START_THR_IN_M);
  const mid = { lat: (R.a.lat + R.b.lat) / 2, lon: (R.a.lon + R.b.lon) / 2 };
  const out = [
    { k: 'thrA', air: false, ...thrA, hdg: H, label: `RWY ${R.idA}` },
    { k: 'mid', air: false, ...mid, hdg: H, label: '활주로 가운데' },
    { k: 'thrB', air: false, ...thrB, hdg: back, label: `RWY ${R.idB}` },
  ];
  // 공중 — RWY a 로 내리는 쪽은 a 활주로 끝 바깥(back 방향) · 조종사가 보는 왼쪽 = 꼬리 방향에서 시계 방향(+30°)
  const air = (k, end, base, off, rid, side) => { const p = _startMove(end, (base + off + 360) % 360, nm); out.push({ k, air: true, ...p, hdg: _startBrg(p, end), label: `RWY ${rid} ${side}` }); };
  air('aL', R.a, back, d, R.idA, `${d}°L`); air('aS', R.a, back, 0, R.idA, '정대'); air('aR', R.a, back, -d, R.idA, `${d}°R`);
  air('bL', R.b, H, d, R.idB, `${d}°L`); air('bS', R.b, H, 0, R.idB, '정대'); air('bR', R.b, H, -d, R.idB, `${d}°R`);
  return out;
}
// 그 자리에서 시작 — 땅이면 출력 0 으로 세우고, 공중이면 1500ft · 80kt(고정익 120kt)로 그 활주로 끝을 향해 난다
function startPosSet(icao, k) {
  const P = startPositions(icao).find(p => p.k === k); if (!P) return false;
  if (k === 'mid') { startAirportSet(icao, { quiet: true }); return true; }
  const fixed = acFixedWing();
  S.lat = P.lat; S.lon = P.lon; S.hdg = P.hdg; S.lastT = null;
  S.trail = []; try { updateTrail(); } catch (e) { _swallow(e); }
  try { startStateApply(); } catch (e) { _swallow(e); }
  if (!P.air) {
    try { if (typeof acPlaceOnGround === 'function') acPlaceOnGround(); } catch (e) { _swallow(e); }
    S.spd = 0; S.vs = 0; if (simModeOn) S.tq = 0;
    if (fixed) { try { fwSimEnter(true); cn.eng.forEach(e => { e.tq = 0; }); } catch (e) { _swallow(e); } }   // 고정익 — 파워 레버 FLT IDLE · 바퀴 내림
    _startGroundSettle();
  } else {
    const spd = fixed ? 120 : 80;
    try { if (typeof ovhdSet === 'function') { ovhdSet('parkBrake', 'RELEASE'); ovhdSet('noseLock', 'UNLOCK'); } } catch (e) { _swallow(e); }
    try { if (typeof simParkBrake !== 'undefined') simParkBrake = false; } catch (e) { _swallow(e); }
    S.alt = START_AIR_FT; S.spd = spd; S.vs = 0; S.pit = 0; S.bnk = 0;
    try { bankTarget = 0; } catch (e) { _swallow(e); }
    try { selAlt = Math.round(altInd()); selSpd = spd; selHdg = ((Math.round(hdgInd()) + 359) % 360) + 1; } catch (e) { _swallow(e); }   // selHdg 는 진방위(HDG SEL 은 hdgInd 와 견준다 — 자북으로 넣으면 편차만큼 돌았다)
    if (fixed) { try { cn.onGnd = false; cn.gearDn = false; cn.gearPos = 0; cn._kinInit = true; } catch (e) { _swallow(e); } }
    // SIM — 공중으로 다시 들어간다(레버 · 자세를 지금 속도 · 수평에 맞춘다 · 고정익은 받음각 · 파워 레버)
    if (typeof simModeOn !== 'undefined' && simModeOn) { try { toggleSimMode(false); toggleSimMode(true, { ground: false }); } catch (e) { _swallow(e); } }
  }
  try { leafMap.setView([S.lat, S.lon], P.air ? 11 : 13, { animate: false }); } catch (e) { _swallow(e); }
  try { updateAcOnMap(); updateNav(); updateCenterCoord(); } catch (e) { _swallow(e); }
  uiToast(`${icao} ${P.label}${P.air ? ` · ${START_AIR_NM}NM · ${START_AIR_FT}ft · ${S.spd}kt` : ''}에서 시작합니다`);
  return true;
}
// 시작 자리 고르기 창 — 활주로 그림(첫 번호 쪽이 왼쪽) 위 아홉 칸(스케치: 땅 셋 · 양 끝 바깥 5NM 셋씩)
function openStartPosPicker(icao) {
  const P = startPositions(icao); if (!P.length) return;
  document.querySelectorAll('.start-pos').forEach(e => { const bk = e.closest('.ui-dlg-back'); (bk || e).remove(); });
  const R = startRunwayEnds(icao), fixed = acFixedWing();
  const back = document.createElement('div'); back.className = 'ui-dlg-back';
  const dlg = document.createElement('div'); dlg.className = 'ui-dlg start-pos'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true');
  // 칸 자리(%) — 위 = 왼쪽 활주로 끝으로 내리는 조종사의 왼쪽(L)
  const AT = { aL: [8, 14], aS: [8, 50], aR: [8, 86], thrA: [27, 50], mid: [50, 50], thrB: [73, 50], bR: [92, 14], bS: [92, 50], bL: [92, 86] };
  // 칸 글 — 활주로 번호는 크게(땅: 번호 · 가운데 / 공중: 번호 + 정대 · 30°L/R)
  const txt = p => { const m = /^RWY (\S+)(?: (.+))?$/.exec(p.label); return m ? `<span class="sp-n">${m[1]}</span>${m[2] ? `<span class="sp-s">${m[2]}</span>` : ''}` : `<span class="sp-s">${p.label}</span>`; };
  const btn = p => { const [x, y] = AT[p.k]; return `<button type="button" class="start-pos-btn${p.air ? ' air' : ''}" data-pos="${p.k}" style="left:${x}%;top:${y}%" title="${p.label}${p.air ? ` · ${START_AIR_NM}NM · ${START_AIR_FT}ft · ${fixed ? 120 : 80}kt` : ' · 땅 · 출력 0'}">${txt(p)}</button>`; };
  dlg.innerHTML = `
    <div class="ui-dlg-msg"><b>${icao} — 시작 자리를 고르세요</b><br><span class="start-apt-sub">활주로 위(땅 · 출력 0) 셋 · 활주로 끝에서 ${START_AIR_NM}NM · ${START_AIR_FT}ft · ${fixed ? 120 : 80}kt(정대 · 좌우 ${START_AIR_DEG}°) 여섯 — 공중은 그 활주로 끝을 향해</span></div>
    <div class="start-pos-map">
      <div class="start-pos-rwy"><span class="sp-id l"></span><span class="sp-cl"></span><span class="sp-id r"></span></div>
      ${P.map(btn).join('')}
    </div>
    <div class="ui-dlg-btns"><button type="button" class="start-pos-skip">활주로 가운데(Enter)</button></div>`;
  const close = () => { document.removeEventListener('keydown', onKey, true); try { back.remove(); } catch (e) { _swallow(e); } };
  function onKey(ev) {
    if (ev.key === 'Escape' || ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); close(); }
  }
  dlg.addEventListener('click', ev => {
    const b = ev.target.closest('.start-pos-btn');
    if (b) { close(); startPosSet(icao, b.dataset.pos); return; }
    if (ev.target.closest('.start-pos-skip')) close();
  });
  document.addEventListener('keydown', onKey, true);
  back.appendChild(dlg); document.body.appendChild(back);
}
