// ─────────────────────────────────────────────────────────────
// 14f-simenv.js — SIM 모드 임무 환경(14e-simeng.js 다음 조각)
//
// 14b-simgnd.js simFly 가 한 걸음마다 부른다(envSimStep). 값은 00-params.js TUNE.wx(공통)에 있다.
//   ⑬ 윈드시어 · 마이크로버스트 — 뇌우 셀(29b-storm.js) 곁에 하강 돌풍이 생겼다 사라진다(셀마다 하나 · 10분 남짓).
//      가운데는 내리꽂는 기류(fpm) · 둘레는 사방으로 퍼지는 바람(kt) — 들어갈 때 맞바람(속도 늘고 뜬다) →
//      가운데 하강기류 → 나올 때 뒷바람(속도를 잃고 가라앉는다). 땅 가까이(1,500ft AGL 아래)일수록 퍼지는 바람이 세다.
//      PFD 위쪽 WINDSHEAR(빨강) · "Windshear" 음성 — 훈련용 알림(실기 장비가 아니다) · 🎬 시나리오 창에서 앞에 하나 띄우기
//   ⑰ 후류(웨이크) — 둘레 교통(33-train4.js traffic — AI 교통 · 👥 같은 하늘 다른 기체)이 지나간 자리에 소용돌이를 남긴다.
//      1초마다 한 점 · 90초 남고 · 아래로 가라앉으며(초당 sinkFpm) 바람에 흘러간다 · 무거운 기체일수록 세다.
//      그 자리를 지나면 난기류와 함께 한쪽으로 구른다(소용돌이 바깥쪽으로) — 앞 기체의 뒤 · 아래를 피한다
//   ⑧ HIFR(함정에서 호버 중 급유) — ⛵ SHIP 메뉴 'HIFR'. 함정 비행갑판 옆(가운데선에서 12~35m · 갑판 위 15~60ft)에
//      함정과 같은 빠르기(상대 4kt 안)로 머물면 25초 뒤 호스가 이어지고 연료가 1분에 hifrPpm lb 들어온다(무게도 는다).
//      자리를 8초 넘게 벗어나거나 상대 속도가 8kt 를 넘으면 호스를 끊는다(BREAKAWAY).
// 맨 위에는 const · let · function 만 둔다(끝의 단추 등록 하나 빼고 — 읽히는 동안 다른 조각을 부르지 않는다).
// ─────────────────────────────────────────────────────────────

const ENV_AC_WT = { kuh: 18000, aw189: 18000, b206: 3200, r22: 1370, md500: 3000, s92: 26500, ka32: 24000, as565: 9500, cn235: 33000 };
const wxSim = { mb: [], w: 0, head: null, wsT: 0, wsOn: false, wsSay: -1e9, t: 0, wk: new Map(), wkT: 0, wkK: 0, wkSide: 0, wkRoll: 0, wkNote: -1e9 };

// ── ⑬ 마이크로버스트 ──
// 하나 — { lat, lon, R(NM · 퍼지는 바람이 가장 센 반지름), w0(fpm · 가운데 하강기류), u0(kt · 퍼지는 바람), t(지난 초), life(초) }
function _mbMake(lat, lon, k = 1, life = 600) { return { lat, lon, R: 0.6, w0: TUNE.wx.mbFpm * k, u0: TUNE.wx.mbKt * k, t: 0, life }; }
// 자라고 사그라드는 몫(0~1) — 처음 1분에 자라 끝 2분에 사그라든다
function _mbLife(m) { return clamp(Math.min(m.t / 60, (m.life - m.t) / 120), 0, 1); }
// 지금 자리에서 하나가 만드는 바람 — { w(fpm · 아래 −), u(kt · 가운데에서 바깥으로), brg(가운데 → 나 · °) }
function mbAt(m, lat = S.lat, lon = S.lon, agl = 500) {
  const [nN, nE] = llNEm(m.lat, m.lon, lat, lon), r = Math.hypot(nN, nE) / NM2M, x = r / m.R, L = _mbLife(m);
  const hk = clamp(1 - agl / 1500, 0.25, 1), vk = clamp(agl / 300, 0.3, 1);   // 땅 가까이 — 퍼지는 바람 세고 하강기류는 꺾인다
  return { w: -m.w0 * L * vk * Math.exp(-x * x), u: m.u0 * L * hk * x * Math.exp(0.5 * (1 - x * x)), brg: Math.atan2(nE, nN) * R2D, r };
}
// 뇌우 셀마다 곁에 하나 — 셀 가장자리(반지름 0.6~1.1배) 아무 쪽
function _mbSync(dt) {
  wxSim.mb = wxSim.mb.filter(m => (m.t += dt) < m.life);
  let cells = []; try { cells = tsCellsWx(); } catch (e) { cells = []; }
  cells.forEach(c => {
    if (c.mb && wxSim.mb.includes(c.mb)) return;
    const [lat, lon] = destPoint(c.lat, c.lon, Math.random() * 360, c.r * (0.6 + 0.5 * Math.random()));
    c.mb = _mbMake(lat, lon, 0.7 + 0.3 * Math.random(), 480 + Math.random() * 360);
    wxSim.mb.push(c.mb);
  });
}
// 🎬 시나리오 — 앞 nm 에 하나(바로 세게)
function wsSpawnAhead(nm = 1.5) {
  const [lat, lon] = destPoint(S.lat, S.lon, S.hdg || 0, nm);
  const m = _mbMake(lat, lon, 1, 420); m.t = 60; wxSim.mb.push(m);
  uiToast(`마이크로버스트 — 앞 ${nm}NM(하강기류 약 ${Math.round(m.w0 / 100) * 100}fpm · 퍼지는 바람 ${Math.round(m.u0)}kt)`, 'warn', 4000);
  return m;
}
function wsClear() { wxSim.mb = []; wxSim.w = 0; wxSim.head = null; }
// 지금 하강 · 상승 기류(fpm) — 14d aeroTerrStep 이 지형풍에 더한다
function envWsFpm() { return wxSim.w; }
function _wsStep(dt, onGnd) {
  _mbSync(dt);
  let agl = 500; try { agl = radarAltFt(); } catch (e) { _swallow(e); }
  let w = 0, head = 0;
  wxSim.mb.forEach(m => {
    const a = mbAt(m, S.lat, S.lon, agl);
    w += a.w;
    head += -a.u * Math.cos(((S.hdg || 0) - a.brg) * D2R);   // 바깥으로 부는 바람 — 가운데로 들어가면(기수가 가운데 쪽) 맞바람
  });
  wxSim.w = onGnd ? 0 : w;
  // 맞바람이 바뀐 만큼 대기속도가 곧바로 바뀐다(관성 — 땅에 대한 속도는 그대로) · 뒷바람으로 바뀌면 속도를 잃는다
  if (wxSim.mb.length && wxSim.head != null && !onGnd && simModeOn) S.spd += head - wxSim.head;   // 셀이 없으면 손대지 않는다(뒤로 · 옆으로 나는 속도는 그대로)
  const dHead = wxSim.head == null || !(dt > 0) ? 0 : (head - wxSim.head) / dt;
  wxSim.head = wxSim.mb.length ? head : null;
  // 알림 — 맞바람이 1초에 2kt 넘게 줄거나 하강기류가 1,000fpm 을 넘을 때(1,500ft AGL 아래)
  const bad = !onGnd && agl < 1500 && (dHead < -TUNE.wx.wsKtS || w < -TUNE.wx.wsFpm);
  wxSim.wsT = bad ? 2 : Math.max(0, wxSim.wsT - dt);
  const on = wxSim.wsT > 0;
  if (on && !wxSim.wsOn && wxSim.t - wxSim.wsSay > 20) {
    wxSim.wsSay = wxSim.t;
    try { speak('Windshear, windshear'); } catch (e) { _swallow(e); }
    try { fdrNote('윈드시어 — 마이크로버스트', 'err'); } catch (e) { _swallow(e); }
  }
  wxSim.wsOn = on;
}

// ── ⑰ 후류 ──
function _wkStr(t) { return Math.min(1.5, (ENV_AC_WT[t.ac] || 18000) / 18000); }
function _wkStep(dt, onGnd) {
  wxSim.wkT += dt;
  const T = (typeof traffic !== 'undefined') ? traffic : [];
  const sink = TUNE.wx.wkSinkFpm / 60, wN = -(windSpd || 0) * Math.cos(windDir * D2R) * 0.5144, wE = -(windSpd || 0) * Math.sin(windDir * D2R) * 0.5144;   // 바람이 불어 가는 쪽(m/s)
  if (wxSim.wkT >= 1) {
    const dts = wxSim.wkT; wxSim.wkT = 0;
    const live = new Set();
    T.forEach(t => {
      if (!(t.spd > 0) && !t.remote) return;
      const id = (t.remote ? 'r' : 't') + t.id; live.add(id);
      let L = wxSim.wk.get(id); if (!L) { L = []; wxSim.wk.set(id, L); }
      L.forEach(p => { p.age += dts; p.alt -= sink * dts; const o = llOffM(p.lat, p.lon, wN * dts, wE * dts); p.lat = o[0]; p.lon = o[1]; });
      while (L.length && L[0].age > TUNE.wx.wkLife) L.shift();
      L.push({ lat: t.lat, lon: t.lon, alt: t.alt || 0, hdg: t.hdg || 0, age: 0, k: _wkStr(t) * (t.spd < 30 ? 1.3 : 1) });   // 호버 · 저속은 내리흐름이 진하다
    });
    for (const id of [...wxSim.wk.keys()]) if (!live.has(id)) wxSim.wk.delete(id);
  }
  // 가장 센 한 점 — 옆 60m · 위아래 120ft 안
  let best = 0, side = 0;
  if (!onGnd) wxSim.wk.forEach(L => L.forEach(p => {
    const [nN, nE] = llNEm(p.lat, p.lon, S.lat, S.lon), d = Math.hypot(nN, nE), dz = Math.abs((S.alt || 0) - p.alt);
    if (d > TUNE.wx.wkM || dz > 120) return;
    const k = p.k * (1 - p.age / TUNE.wx.wkLife) * (1 - d / TUNE.wx.wkM) * (1 - dz / 120);
    if (k > best) { best = k; const h = p.hdg * D2R; side = Math.sign(nE * Math.cos(h) - nN * Math.sin(h)) || 1; }   // 그 기체 진로의 오른쪽 +
  }));
  wxSim.wkK = best; wxSim.wkSide = side;
  const tgt = best * TUNE.wx.wkRollDeg * side;
  wxSim.wkRoll += (tgt - wxSim.wkRoll) * Math.min(1, dt / (Math.abs(tgt) > Math.abs(wxSim.wkRoll) ? 0.4 : 1.5));
  if (best > 0.25 && wxSim.t - wxSim.wkNote > 60) {
    wxSim.wkNote = wxSim.t;
    uiToast('후류(웨이크) 조우 — 앞 기체의 뒤 · 아래를 피하십시오(위 · 바람 위쪽으로)', 'warn', 4000);
    try { fdrNote('후류 조우'); } catch (e) { _swallow(e); }
  }
}
// 난기류 몫(kt) — 14-simmode.js simTurbStep 이 돌풍처럼 쓴다
function envSimTurbKt() { return 25 * wxSim.wkK + (wxSim.wsOn ? 8 : 0); }

// ── ⑧ HIFR ──
const hifr = { on: false, st: 'OFF', t: 0, out: 0, rel: null, relKt: 0, lb: 0, side: 0, dx: 0, dy: 0, h: 0 };
function hifrToggle(on) {
  hifr.on = on == null ? !hifr.on : !!on;
  Object.assign(hifr, { st: hifr.on ? 'APPROACH' : 'OFF', t: 0, out: 0, rel: null, relKt: 0, lb: 0 });
  if (hifr.on) {
    try { if (!shipVisible) shipToggleOn(); } catch (e) { _swallow(e); }
    uiToast('HIFR — 함정 비행갑판 옆(가운데선에서 12~35m · 갑판 위 15~60ft)에 함정과 같은 빠르기로 머무십시오 · 25초 뒤 호스 연결', '', 5000);
  }
  hifrSync();
  return hifr.on;
}
function hifrSync() {
  const b = document.getElementById('ship-menu-hifr'); if (!b) return;
  b.classList.toggle('on', hifr.on); const s = b.querySelector('span'); if (s) s.textContent = hifr.on ? hifr.st : 'OFF';
}
// 함정 비행갑판 착함 원 기준 내 자리 — dx 오른쪽 + (m) · dy 앞 + (m) · h 갑판 위 ft
function hifrPos() {
  if (!shipVisible || shipLat == null) return null;
  const hd = shipHdg * D2R, fwd = (typeof SHIP3D_TD !== 'undefined' ? SHIP3D_TD.fwd : -30);
  const cLat = shipLat + fwd * Math.cos(hd) / M_PER_DEG, cLon = shipLon + fwd * Math.sin(hd) / mPerDegLon(shipLat);
  const [nN, nE] = llNEm(cLat, cLon, S.lat, S.lon);
  let deckM = 7; try { const d = shipDeckTopM(cLat, cLon); if (Number.isFinite(d)) deckM = d; } catch (e) { _swallow(e); }
  return { dx: nE * Math.cos(hd) - nN * Math.sin(hd), dy: nN * Math.cos(hd) + nE * Math.sin(hd), h: (S.alt || 0) - deckM * 3.281 };
}
function hifrInStation(p) { const a = Math.abs(p.dx); return a >= 12 && a <= 35 && Math.abs(p.dy) <= 15 && p.h >= 15 && p.h <= 60; }
function _hifrStep(dt, onGnd) {
  if (!hifr.on || !(dt > 0)) return;
  const p = hifrPos(); if (!p) return;
  if (hifr.rel) hifr.relKt += (Math.hypot(p.dx - hifr.rel.dx, p.dy - hifr.rel.dy) / dt * 1.944 - hifr.relKt) * Math.min(1, dt / 0.5);
  hifr.rel = { dx: p.dx, dy: p.dy };
  Object.assign(hifr, { dx: p.dx, dy: p.dy, h: p.h });
  const ok = !onGnd && hifrInStation(p) && hifr.relKt < 4;
  if (hifr.st === 'APPROACH' || hifr.st === 'HOOKUP') {
    hifr.t = ok ? hifr.t + dt : 0;
    hifr.st = hifr.t > 0 ? 'HOOKUP' : 'APPROACH';
    if (hifr.t >= TUNE.wx.hifrHook) {
      hifr.st = 'FUELING'; hifr.out = 0; hifr.side = Math.sign(p.dx);
      uiToast('HIFR 호스 연결 — 급유 시작(자리를 지키십시오)', '', 3500);
      try { fdrNote('HIFR 호스 연결'); } catch (e) { _swallow(e); }
    }
  } else if (hifr.st === 'FUELING') {
    hifr.out = (hifrInStation(p) && !onGnd) ? 0 : hifr.out + dt;
    if (hifr.out > 8 || hifr.relKt > 8) {
      hifr.st = 'BREAKAWAY'; hifr.t = 0;
      uiToast(`HIFR BREAKAWAY — 호스 분리(${hifr.relKt > 8 ? '상대 속도' : '자리 이탈'}) · 받은 연료 ${Math.round(hifr.lb)} lb`, 'err', 5000);
      try { fdrNote('HIFR 호스 분리(BREAKAWAY)', 'err'); } catch (e) { _swallow(e); }
    } else {
      let room = 0; try { room = FUEL_MAX - (fuelLeft() + fuelRight()); } catch (e) { _swallow(e); }
      const x = Math.min(Math.max(0, room), TUNE.wx.hifrPpm * dt / 60);
      if (x > 0) { try { fuelAdjust(x); hifr.lb += x; } catch (e) { _swallow(e); } }
      if (room <= 0.5) {
        hifr.st = 'FULL';
        uiToast(`HIFR 급유 끝 — ${Math.round(hifr.lb)} lb 받음 · 호스를 풀고 벗어나십시오`, '', 4000);
        try { fdrNote(`HIFR 급유 끝 ${Math.round(hifr.lb)} lb`); } catch (e) { _swallow(e); }
      }
    }
  }
  hifrSync();
}

// ── 한 걸음 ──
function envSimStep(dt, onGnd) {
  wxSim.t += dt;
  _wsStep(dt, onGnd);
  _wkStep(dt, onGnd);
  _hifrStep(dt, onGnd);
}
function envSimRoll() { return wxSim.wkRoll; }
// PFD 위쪽 가운데 알림(14d aeroWarns 가 잇는다)
function envSimWarns() {
  const out = [];
  if (wxSim.wsOn) out.push(['WINDSHEAR', '#ff3030']);
  if (hifr.on && hifr.st !== 'OFF') out.push([`HIFR ${hifr.st}${hifr.st === 'FUELING' ? ' ' + Math.round(hifr.lb) + 'LB' : hifr.st === 'HOOKUP' ? ' ' + Math.ceil(TUNE.wx.hifrHook - hifr.t) + 'S' : ''}`, hifr.st === 'BREAKAWAY' ? '#ffb000' : '#00e5ff']);
  return out;
}
try { appRegister({ hifrToggle: () => hifrToggle() }); } catch (e) { _swallow(e); }   // ⛵ SHIP 메뉴 HIFR 단추
