'use strict';
// ─────────────────────────────────────────────────────────────
// 09n-cdu-util2.js — CDU(GTC) 실기 메뉴 4 — 사용자 자료 'KUH-1CG 통제시현장치(CDU) 전체 메뉴 및 계층 트리' 의 Utilities 가지
//   ① Utilities 14 — Weight and Fuel · Fuel Calculations · Trip Statistics · Trip Planning · Minimums · Timer ·
//      Scheduled Messages · Initialization · Crew Profile Setup · GPS Status · Backlight Settings · Screen Cleaning · Setup · FMS Sensors
//      (09e 의 단위 계산기 목록은 그 아래에 그대로 — 걸이 'utilMenu')
//   ② Setup > Avionics Settings — System(시간 형식 · 시간 차 · FD · COM 간격) · Units · Alerts(도착 · 공역) · MFD Fields · Audio
//      Setup > Avionics Status — LRU Info · Airframe · Database(Sync) · Data Link(SATCOM)
//   ③ FMS Sensors — GPS1 · GPS2 · EPE · RNP · GPS 끊김(66-gnss) 때 Update(VOR/DME · Waypoint · Lat/Lon)로 추측항법 오차를 줄인다
//   저장: localStorage cduUtil(설정 · 승무원 프로필 · 예약 메시지 · 누적 거리) — 숫자는 모두 이 앱이 셈한 값(실기 자료가 아니다)
//   09b 보다 뒤(09j · 09k · 09l · 09m 다음)에 읽힌다 — 화면은 cduScreenAdd, 단추는 cduRegister, 노브는 걸이 'cduKnob'
// ─────────────────────────────────────────────────────────────
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  // ── 저장 ──
  const UC_DEF = { tf: 'UTC', toff: 540, fd: true, arr: true, arrNm: 2, bars: ['GS', 'DTK', 'ETE', 'FOB'], tone: true, odo: 0, crew: 'Default', crews: [],
    sched: [], minSrc: 'RA', minPrev: 200, tDest: 15, tp: { dep: 0, dis: 100, gs: 110, ff: 700, fob: 2500, alt: 1000, baro: 1013, oat: 15 } };
  const _uc = Object.assign({}, UC_DEF, lsJson('cduUtil', {}) || {});
  ['bars', 'crews', 'sched'].forEach(k => { if (!Array.isArray(_uc[k])) _uc[k] = UC_DEF[k].slice(); });
  _uc.tp = Object.assign({}, UC_DEF.tp, _uc.tp || {});
  const UC_PROF = ['tf', 'toff', 'fd', 'arr', 'arrNm', 'bars', 'tone'];   // 승무원 프로필이 담는 설정
  function _ucSave() {
    const p = _uc.crews.find(c => c.n === _uc.crew);
    if (p) p.s = JSON.parse(JSON.stringify(Object.fromEntries(UC_PROF.map(k => [k, _uc[k]]))));
    lsSetJson('cduUtil', _uc);
  }
  const _u2Re = (...m) => { if (m.includes(currentMode)) cduRerender(); };
  const _u2Tabs = (list, cur, an) => `<div class="cdu-tabs">${list.map(t => `<div class="${cur === t ? 'on' : ''}" ${act(an, t)}>${t}</div>`).join('')}</div>`;
  const _u2Row = (name, body) => `<div class="gt-row" style="cursor:default"><div><b>${name}</b></div><div style="display:flex;gap:4px;align-items:center">${body}</div></div>`;
  const _u2Pm = (k, v, an = 'gtTpAdj') => `${gtB('−', act(an, k, -1))}<em style="min-width:64px;text-align:center" data-gtv="${k}">${v}</em>${gtB('+', act(an, k, 1))}`;
  const _u2Live = (k, v = '—') => `<em data-gtv="${k}">${v}</em>`;
  const _u2Hm = s => { s = Math.max(0, Math.round(s)); return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`; };
  const _u2Hms = s => { s = Math.max(0, Math.floor(s)); return `${_u2Hm(s)}:${String(s % 60).padStart(2, '0')}`; };
  const _u2Back = () => cduFooter(() => utilOpen('MENU'));
  const _u2Ff = () => { const f = fuelFlow(); return (f.f1 || 0) + (f.f2 || 0); };
  function _u2Beep(hz = 1000, ms = 160) {
    if (!_uc.tone) return;
    const c = appAudioCtx(); if (!c) return;
    try { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.value = 0.08; o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + ms / 1000); } catch (e) { _swallow(e); }
  }

  // ── 시간 형식(System 탭) — UTC · Local 12 · Local 24(UTC + 시간 차) · 09j gtNowZ 가 걸이 'gtNow' 로 쓴다 ──
  function gtTimeStr(d = new Date(), sec = false) {
    if (_uc.tf === 'UTC') return d.toISOString().slice(11, sec ? 19 : 16) + 'Z';
    const l = new Date(d.getTime() + _uc.toff * 60000), h = l.getUTCHours();
    const t = `:${String(l.getUTCMinutes()).padStart(2, '0')}${sec ? ':' + String(l.getUTCSeconds()).padStart(2, '0') : ''}`;
    return _uc.tf === 'L24' ? String(h).padStart(2, '0') + t : String(h % 12 || 12).padStart(2, '0') + t + (h < 12 ? 'am' : 'pm');
  }
  const _offTxt = () => { const m = Math.abs(_uc.toff); return `${_uc.toff < 0 ? '−' : '+'}${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  appHook('gtNow', v => v || gtTimeStr());
  appHook('gtCrewName', v => _uc.crew || v);

  // ══════════ ① Utilities 14 ══════════
  const GT_UTIL = [
    ['WB', '⚖', 'Weight and Fuel'], ['FUEL', '⛽', 'Fuel Calculations'], ['TRIPSTAT', '📈', 'Trip Statistics'], ['TRIPPLAN', '🗺', 'Trip Planning'],
    ['MINS', '⤓', 'Minimums'], ['TIMER', '⏱', 'Timer'], ['SCHED', '🔔', 'Scheduled Messages'], ['INIT', '☑', 'Initialization'],
    ['CREW', '👤', 'Crew Profile Setup'], ['GPS', '🛰', 'GPS Status'], ['BKLT', '☀', 'Backlight Settings'], ['CLEAN', '🧽', 'Screen Cleaning'],
    ['SETUP', '⚙', 'Setup'], ['FMSS', '📡', 'FMS Sensors']];
  appHook('utilMenu', h => h + `<div class="gt-big gt-util">${GT_UTIL.map(([k, ic, n]) => gtB(`<i>${ic}</i>${n}`, act('gtUtilGo', k))).join('')}</div>` +
    `<div class="gt-h" style="margin-top:10px">단위 · 계산기</div>`);
  function gtUtilGo(k) {
    if (k === 'WB') { switchMode('PERF'); perfSetTab(KUH_HUMS ? 'W/B' : 'Config'); return; }
    if (k === 'FUEL') { utilOpen('FUELEND'); return; }
    if (k === 'CLEAN') { gtClean(true); return; }
    switchMode(k === 'INIT' ? 'GT_INIT' : 'GT_' + k);
  }

  // ── Trip Statistics — 누적 거리(Odometer) · 구간 거리(Trip) · 비행 시간 · 움직인 시간 · 평균 · 최대 지상속도 ──
  const _trip = { dist: 0, mov: 0, max: 0, lat: null, lon: null, at: 0, n: 0, dirty: false };
  function _tripStep(now) {
    const dt = _trip.at ? (now - _trip.at) / 1000 : 0; _trip.at = now;
    if (_trip.lat != null && dt > 0) {
      const d = distance(_trip.lat, _trip.lon, S.lat, S.lon), lim = 1 + 300 * dt * Math.max(1, simRate()) / 3600;   // 순간 이동(위치 바꾸기)은 세지 않는다
      if (d > 0.0005 && d < lim) { _trip.dist += d; _uc.odo += d; _trip.mov += dt * Math.max(1, simRate()); _trip.dirty = true; }
    }
    _trip.lat = S.lat; _trip.lon = S.lon;
    if (S.running) _trip.max = Math.max(_trip.max, groundSpdKt() || 0);
    if (++_trip.n % 15 === 0 && _trip.dirty) { _trip.dirty = false; lsSetJson('cduUtil', _uc); }   // 오도미터 — 움직였을 때만 15초마다 저장
  }
  function gtTripReset(k) {
    if (k === 'TRIP' || k === 'ALL') { _trip.dist = 0; _trip.mov = 0; }
    if (k === 'MAX' || k === 'ALL') _trip.max = 0;
    if (k === 'ODO') _uc.odo = 0;
    _ucSave(); cduRerender();
  }
  const _tripVals = () => ({ odo: uDist(_uc.odo, 1), trip: uDist(_trip.dist, 1), flt: _u2Hms(sysFltSec), mov: _u2Hms(_trip.mov),
    avg: _trip.mov > 30 ? uSpd(_trip.dist / (_trip.mov / 3600)) : '—', max: uSpd(_trip.max), gs: uSpd(groundSpdKt()) });
  function _tripStatScreen(container, footer, title) {
    title.innerText = 'Trip Statistics';
    const v = _tripVals(), r = (n, k) => _u2Row(n, _u2Live(k, v[k]));
    container.innerHTML = `<div class="gt-pg">` + r('Odometer', 'odo') + r('Trip Odometer', 'trip') + r('Flight Time (FLT)', 'flt') + r('Trip Time (움직인 시간)', 'mov') +
      r('Average Ground Speed', 'avg') + r('Maximum Ground Speed', 'max') + r('Ground Speed', 'gs') +
      `<div class="gt-btns">${gtB('Reset Trip', act('gtTripReset', 'TRIP'))}${gtB('Reset Max GS', act('gtTripReset', 'MAX'))}${gtB('Reset Odometer', act('gtTripReset', 'ODO'), 'warn')}</div>` +
      `<div class="gt-note">이 앱이 지나온 자리로 센 거리입니다(위치 바꾸기 · 순간 이동은 빼고). 비행 시간은 MFD 머리 줄 FLT 와 같습니다.</div></div>`;
    footer.innerHTML = _u2Back();
  }

  // ── Trip Planning — Trip Route(비행 계획 · 지금 자리에서) · Manual Entry(± 칸) ──
  let _tpTab = 'Trip Route';
  const TP_STEP = { dep: 5, dis: 5, gs: 5, ff: 10, fob: 50, alt: 100, baro: 1, oat: 1 };
  const TP_LIM = { dep: [0, 1440], dis: [0, 2000], gs: [0, 300], ff: [0, 3000], fob: [0, 20000], alt: [-1000, 20000], baro: [900, 1080], oat: [-60, 60] };
  function gtTpAdj(k, d) { if (!TP_STEP[k]) return; _uc.tp[k] = clamp(_uc.tp[k] + d * TP_STEP[k], ...TP_LIM[k]); _ucSave(); cduRerender(); }
  function gtTpTab(t) { _tpTab = t; cduRerender(); }
  // 밀도 고도 — 기압 고도(hPa) + 120 × (OAT − ISA)
  function gtDensAlt(ia, hpa, oat) { const pa = ia + 145442 * (1 - Math.pow(hpa / 1013.25, 0.190263)); return Math.round(pa + 120 * (oat - (15 - 1.98 * pa / 1000))); }
  function gtTripCalc(p = _uc.tp) {
    const ete = p.gs > 0 ? p.dis / p.gs * 3600 : null, req = ete != null ? p.ff * ete / 3600 : null, end = p.ff > 0 ? p.fob / p.ff * 3600 : null;
    return { ete, eta: ete != null ? Date.now() + (p.dep * 60 + ete) * 1000 : null, req, rem: req != null ? p.fob - req : null, end,
      rng: end != null ? p.gs * end / 3600 : null, da: gtDensAlt(p.alt, p.baro, p.oat) };
  }
  function _tpRoute() {
    const w = S.wps || [], i0 = Math.max(0, S.awp), gs = groundSpdKt() > 20 ? groundSpdKt() : _uc.tp.gs, ff = _u2Ff() > 0 ? _u2Ff() : _uc.tp.ff, fob = fuelTotal();
    let la = S.lat, lo = S.lon, cum = 0;
    const rows = w.slice(i0).map(p => {
      const leg = distance(la, lo, p.lat, p.lon); cum += leg; la = p.lat; lo = p.lon;
      const ete = gs > 0 ? cum / gs * 3600 : 0, req = ff * ete / 3600;
      return `<tr><td>${escHtml(p.ident || '—')}</td><td>${leg.toFixed(1)}</td><td>${cum.toFixed(1)}</td><td>${_u2Hm(ete)}</td><td>${gtTimeStr(new Date(Date.now() + ete * 1000))}</td>` +
        `<td style="color:${fob - req < 0 ? '#ff5050' : '#7fe0c0'}">${Math.round(fob - req)}</td></tr>`;
    }).join('');
    return `<div class="gt-note">P.POS → 남은 지점 · GS ${Math.round(gs)}kt${groundSpdKt() > 20 ? '' : '(계획 값)'} · FF ${Math.round(ff)} lb/h${_u2Ff() > 0 ? '' : '(계획 값)'} · FOB ${Math.round(fob)} lb</div>` +
      (rows ? `<table class="gt-tbl gt-tp"><tr style="color:#2fe0e0"><td>WPT</td><td>LEG</td><td>CUM NM</td><td>ETE</td><td>ETA</td><td>REM lb</td></tr>${rows}</table>`
        : `<div class="gt-note" style="text-align:center">비행 계획이 비어 있습니다 — Flight Plan 에서 지점을 넣으세요</div>`);
  }
  function _tripPlanScreen(container, footer, title) {
    title.innerText = 'Trip Planning';
    let body;
    if (_tpTab === 'Trip Route') body = _tpRoute();
    else {
      const p = _uc.tp, c = gtTripCalc(), f = (n, k, v) => _u2Row(n, _u2Pm(k, v));
      body = f('Depart Time', 'dep', `+${p.dep} min`) + f('DIS', 'dis', `${p.dis} NM`) + f('GS', 'gs', `${p.gs} kt`) + f('Fuel Flow', 'ff', `${p.ff} lb/h`) +
        f('Fuel On Board', 'fob', `${p.fob} lb`) + f('Ind Altitude', 'alt', `${p.alt} ft`) + f('BARO', 'baro', `${p.baro} hPa`) + f('OAT', 'oat', `${p.oat}°C`) +
        `<div class="gt-h">결과</div><table class="gt-tbl">` +
        [['ETE', c.ete != null ? _u2Hm(c.ete) : '—'], ['ETA', c.eta ? gtTimeStr(new Date(c.eta)) : '—'], ['Fuel Required', c.req != null ? Math.round(c.req) + ' lb' : '—'],
          ['Fuel Remaining', c.rem != null ? Math.round(c.rem) + ' lb' : '—'], ['Endurance', c.end != null ? _u2Hm(c.end) : '—'], ['Range', c.rng != null ? Math.round(c.rng) + ' NM' : '—'],
          ['Density Altitude', c.da + ' ft']].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('') + `</table>`;
    }
    container.innerHTML = `<div class="gt-pg">${_u2Tabs(['Trip Route', 'Manual Entry'], _tpTab, 'gtTpTab')}${body}</div>`;
    footer.innerHTML = _u2Back();
  }

  // ── Minimums — BARO(0~16,000) · RA(0~2,500) · OFF · Temp Comp · Temp at Dest — 흰수리 EGPWS MINS(36c kpEg)와 같은 값 ──
  const MIN_LIM = { BARO: 16000, RA: 2500 };
  function gtMinSrc(s) {
    if (s === 'OFF') { if (kpEg.mins > 0) _uc.minPrev = kpEg.mins; kpEg.mins = 0; }
    else { kpEg.minsType = s; if (!(kpEg.mins > 0)) kpEg.mins = clamp(_uc.minPrev || 200, 0, MIN_LIM[s]); kpEg.mins = Math.min(kpEg.mins, MIN_LIM[s]); }
    _uc.minSrc = s; kpEg.minsArm = false; _kpStbySave(); _ucSave(); cduRerender();
  }
  function gtMinAdj(k, d) {
    if (k === 'mins') {
      if (_uc.minSrc === 'OFF') return;
      const m = kpEg.mins, st = (d > 0 ? m : m - 1) < 1000 ? 10 : 100;
      kpEg.mins = clamp(m + d * st, 0, MIN_LIM[_uc.minSrc] || 2500); kpEg.minsArm = false;
    } else if (k === 'tDest') _uc.tDest = clamp(_uc.tDest + d, -60, 60);
    else if (k === 'tcomp') kpEg.tcomp = !kpEg.tcomp;
    _kpStbySave(); _ucSave(); cduRerender();
  }
  // TEMP COMP — 목적지 온도로(ISA 보다 10°C 낮을 때마다 +4% · 36k kuhMinsEff 와 같은 식)
  function gtMinsComp(m = kpEg.mins, t = _uc.tDest) { const isa = 15 - 1.98 * m / 1000; return Math.round(m * (1 + 0.04 * Math.max(0, isa - t) / 10)); }
  function _minsScreen(container, footer, title) {
    title.innerText = 'Minimums';
    if (_uc.minSrc !== 'OFF' && !(kpEg.mins > 0)) _uc.minSrc = 'OFF';
    else if (_uc.minSrc !== 'OFF') _uc.minSrc = kpEg.minsType === 'BARO' ? 'BARO' : 'RA';
    const src = _uc.minSrc, off = src === 'OFF';
    container.innerHTML = `<div class="gt-pg"><div class="gt-h">MINIMUMS SOURCE</div><div class="gt-btns">` +
      [['OFF', 'Off'], ['BARO', 'Baro'], ['RA', 'Radio Alt']].map(([k, n]) => gtB(n, act('gtMinSrc', k), src === k ? 'on' : '')).join('') + `</div>` +
      _u2Row(`Minimums${off ? '' : ` (${src === 'BARO' ? '0~16,000' : '0~2,500'} ft)`}`, off ? '<em>OFF</em>' : _u2Pm('mins', kpEg.mins + ' ft', 'gtMinAdj')) +
      (src === 'BARO' ? _u2Row('Temp Comp', gtB(kpEg.tcomp ? 'ON' : 'OFF', act('gtMinAdj', 'tcomp', 0), kpEg.tcomp ? 'on' : '')) +
        _u2Row('Temp at Dest', _u2Pm('tDest', _uc.tDest + '°C', 'gtMinAdj')) +
        (kpEg.tcomp ? _u2Row('Compensated', `<em>${gtMinsComp()} ft</em>`) : '') : '') +
      `<div class="gt-note">흰수리 EGPWS 창(MINS 노브)과 같은 값입니다. BARO 는 기압 고도, Radio Alt 는 전파 고도로 'MINIMUMS' 를 부릅니다. ` +
      `TEMP COMP — 목적지 온도가 ISA 보다 10°C 낮을 때마다 +4%.</div></div>`;
    footer.innerHTML = _u2Back();
  }

  // ── Timer — Up · Down · Start/Stop · Reset · 미리 정한 시간 — 다 내려가면 TIMER EXPIRED 알림 뒤 위로 센다 ──
  const _tmr = { dir: 'UP', run: false, t0: 0, acc: 0, set: 300, exp: false };
  const _tmrNow = () => _tmr.acc + (_tmr.run ? (Date.now() - _tmr.t0) / 1000 : 0);
  function gtTimerVal() {
    const e = _tmrNow();
    if (_tmr.dir === 'UP') return { s: e, up: true };
    return e <= _tmr.set ? { s: _tmr.set - e, up: false } : { s: e - _tmr.set, up: true };
  }
  function gtTimer(op, v) {
    if (op === 'GO') { if (_tmr.run) { _tmr.acc = _tmrNow(); _tmr.run = false; } else { _tmr.t0 = Date.now(); _tmr.run = true; } }
    else if (op === 'RESET') { _tmr.acc = 0; _tmr.run = false; _tmr.exp = false; }
    else if (op === 'DIR') { _tmr.dir = _tmr.dir === 'UP' ? 'DOWN' : 'UP'; _tmr.acc = 0; _tmr.run = false; _tmr.exp = false; }
    else if (op === 'SET') { _tmr.set = clamp(+v || 0, 0, 86399); _tmr.dir = 'DOWN'; _tmr.acc = 0; _tmr.run = false; _tmr.exp = false; }
    else if (op === 'ADJ') { if (!_tmr.run) { _tmr.set = clamp(_tmr.set + (+v || 0), 0, 86399); _tmr.exp = false; } }
    cduRerender();
  }
  function _tmrStep() {
    if (_tmr.dir !== 'DOWN' || !_tmr.run || _tmr.exp || _tmrNow() < _tmr.set) return;
    _tmr.exp = true; cduNotify('TIMER EXPIRED'); _u2Beep(880, 400);
  }
  function _timerScreen(container, footer, title) {
    title.innerText = 'Timer';
    const v = gtTimerVal();
    container.innerHTML = `<div class="gt-pg"><div class="gt-stat${_tmr.run ? ' act' : ''}" style="font-size:30px;letter-spacing:2px" data-gtv="tmr">${_u2Hms(v.s)}</div>` +
      `<div class="gt-note" style="text-align:center" data-gtv="tmrDir">${v.up ? '▲ UP' : '▼ DOWN'}${_tmr.exp ? ' · EXPIRED' : ''}</div>` +
      `<div class="gt-btns">${gtB(_tmr.run ? 'Stop' : 'Start', act('gtTimer', 'GO'), _tmr.run ? 'warn' : 'go')}${gtB('Reset', act('gtTimer', 'RESET'))}` +
      `${gtB(_tmr.dir === 'UP' ? 'Up ▸ Down' : 'Down ▸ Up', act('gtTimer', 'DIR'))}</div>` +
      (_tmr.dir === 'DOWN' ? `<div class="gt-h">DOWN — 시작 시간 ${_u2Hms(_tmr.set)}</div><div class="gt-btns">` +
        [60, 120, 180, 300, 600, 900, 1800].map(s => gtB(`${s / 60}′`, act('gtTimer', 'SET', s), _tmr.set === s ? 'on' : '')).join('') + `</div>` +
        `<div class="gt-btns">${gtB('−1 min', act('gtTimer', 'ADJ', -60))}${gtB('−10 s', act('gtTimer', 'ADJ', -10))}${gtB('+10 s', act('gtTimer', 'ADJ', 10))}${gtB('+1 min', act('gtTimer', 'ADJ', 60))}</div>` : '') +
      `<div class="gt-note">Down 이 0 이 되면 알림(TIMER EXPIRED)을 띄우고 그 뒤로는 위로 셉니다.</div></div>`;
    footer.innerHTML = _u2Back();
  }

  // ── Scheduled Messages — 한 번(One Time) · 되풀이(Periodic) · 글은 글쇠판이나 자주 쓰는 말 — 때가 되면 알림 ──
  const SCH_PRE = ['FUEL CHECK', 'POSITION REPORT', 'OPS NORMAL CALL', 'CHANGE FREQUENCY', 'HOVER CHECK', 'CREW REST'];
  const _sch = { txt: '', type: 'ONE', min: 10, kb: false };
  const _schDue = m => Date.now() + m.min * 60000;
  _uc.sched.forEach(m => { if (m.on) m.due = _schDue(m); });   // 다시 켜면 그때부터 다시 센다
  function gtSch(op, v) {
    if (op === 'TYPE') _sch.type = _sch.type === 'ONE' ? 'PER' : 'ONE';
    else if (op === 'MIN') _sch.min = clamp(_sch.min + (+v || 0), 1, 720);
    else if (op === 'PRE') { _sch.txt = String(v || ''); _sch.kb = false; }
    else if (op === 'KB') _sch.kb = !_sch.kb;
    else if (op === 'ADD') {
      const txt = _sch.txt.trim();
      if (!txt) { uiToast('메시지 글을 넣거나 아래에서 고르세요', 'warn', 2000); return; }
      const m = { id: Date.now(), txt, type: _sch.type, min: _sch.min, on: true }; m.due = _schDue(m);
      _uc.sched.unshift(m); _uc.sched.length = Math.min(_uc.sched.length, 12); _sch.txt = ''; _sch.kb = false;
    } else {
      const m = _uc.sched.find(x => x.id === +v); if (!m) return;
      if (op === 'DEL') _uc.sched.splice(_uc.sched.indexOf(m), 1);
      else if (op === 'TOG') { m.on = !m.on; if (m.on) m.due = _schDue(m); }
    }
    _ucSave(); cduRerender();
  }
  function gtSchKey(k) {
    const v = _sch.txt;
    _sch.txt = k === '⌫' ? v.slice(0, -1) : k === 'CLR' ? '' : v.length < 40 ? v + k : v;
    cduRerender();
  }
  function _schStep() {
    const now = Date.now();
    _uc.sched.forEach(m => {
      if (!m.on || !(m.due <= now)) return;
      cduNotify(`MSG — ${m.txt}`); _u2Beep(1200, 200);
      if (m.type === 'PER') m.due = now + m.min * 60000; else m.on = false;
      _ucSave(); _u2Re('GT_SCHED');
    });
  }
  function _schedScreen(container, footer, title) {
    title.innerText = 'Scheduled Messages';
    const list = _uc.sched.map(m => `<div class="gt-row${m.on ? ' sel' : ''}" style="cursor:default"><div><b>${escHtml(m.txt)}</b><br>` +
      `<span>${m.type === 'PER' ? `Periodic · ${m.min} min 마다` : `One Time · ${m.min} min`}${m.on ? ` · 남은 <i data-gtv="sch${m.id}" style="font-style:normal">${_u2Hm((m.due - Date.now()) / 1000)}</i>` : ' · 꺼짐'}</span></div>` +
      `<div style="display:flex">${gtB(m.on ? 'Off' : 'On', act('gtSch', 'TOG', m.id))}${gtB('Delete', act('gtSch', 'DEL', m.id), 'warn')}</div></div>`).join('');
    container.innerHTML = `<div class="gt-pg">${list || '<div class="gt-note" style="text-align:center">예약한 메시지가 없습니다</div>'}` +
      `<div class="gt-h">NEW MESSAGE</div>` +
      `<div class="gt-fld${_sch.kb ? ' on' : ''}" ${act('gtSch', 'KB')}><span>Message</span><b>${_sch.txt ? escHtml(_sch.txt) : '<i style="color:#567;font-style:normal;font-weight:normal;font-size:10px">눌러 글쇠판</i>'}</b></div>` +
      (_sch.kb ? gtKbHtml(false, 'gtSchKey') : `<div class="gt-btns">${SCH_PRE.map(t => gtB(t, act('gtSch', 'PRE', t), _sch.txt === t ? 'on' : '')).join('')}</div>`) +
      _u2Row('Type', gtB(_sch.type === 'ONE' ? 'One Time' : 'Periodic', act('gtSch', 'TYPE'), 'on')) +
      _u2Row(_sch.type === 'ONE' ? 'Time (min 뒤)' : 'Interval (min)', `${gtB('−5', act('gtSch', 'MIN', -5))}${gtB('−1', act('gtSch', 'MIN', -1))}<em style="min-width:44px;text-align:center">${_sch.min}</em>${gtB('+1', act('gtSch', 'MIN', 1))}${gtB('+5', act('gtSch', 'MIN', 5))}`) +
      `<div class="gt-btns">${gtB('Add Message', act('gtSch', 'ADD'), 'go')}</div></div>`;
    footer.innerHTML = _u2Back();
  }

  // ── Crew Profile Setup — 이름 · 활성 · 지우기 — 프로필마다 시간 형식 · 도착 경보 · MFD Fields · 소리 설정을 따로 둔다 ──
  const _crw = { name: '', kb: false };
  if (!_uc.crews.some(c => c.n === 'Default')) _uc.crews.unshift({ n: 'Default', s: null });
  function gtCrew(op, v) {
    if (op === 'KB') _crw.kb = !_crw.kb;
    else if (op === 'NEW') {
      const n = _crw.name.trim();
      if (!n) { uiToast('프로필 이름을 넣으세요', 'warn', 2000); return; }
      if (_uc.crews.some(c => c.n === n)) { uiToast('같은 이름이 있습니다', 'warn', 2000); return; }
      _uc.crews.push({ n, s: null }); _crw.name = ''; _crw.kb = false; _uc.crew = n;
    } else if (op === 'USE') {
      const p = _uc.crews.find(c => c.n === v); if (!p) return;
      _uc.crew = p.n; if (p.s) Object.assign(_uc, JSON.parse(JSON.stringify(p.s)));
      cduNotify(`CREW PROFILE — ${p.n}`);
    } else if (op === 'DEL') {
      if (v === 'Default') return;
      _uc.crews = _uc.crews.filter(c => c.n !== v); if (_uc.crew === v) _uc.crew = 'Default';
    }
    _ucSave(); cduRerender();
  }
  function gtCrewKey(k) { const v = _crw.name; _crw.name = k === '⌫' ? v.slice(0, -1) : k === 'CLR' ? '' : v.length < 16 ? v + k : v; cduRerender(); }
  function _crewScreen(container, footer, title) {
    title.innerText = 'Crew Profile Setup';
    container.innerHTML = `<div class="gt-pg"><div class="gt-fld"><span>Active Profile</span><b>${escHtml(_uc.crew)}</b></div>` +
      _uc.crews.map(c => `<div class="gt-row${c.n === _uc.crew ? ' sel' : ''}" style="cursor:default"><div><b>${escHtml(c.n)}</b></div><div style="display:flex">` +
        gtB(c.n === _uc.crew ? 'Active' : 'Activate', c.n === _uc.crew ? '' : act('gtCrew', 'USE', c.n), c.n === _uc.crew ? 'on dim' : '') +
        (c.n === 'Default' ? '' : gtB('Delete', act('gtCrew', 'DEL', c.n), 'warn')) + `</div></div>`).join('') +
      `<div class="gt-h">CREATE PROFILE</div><div class="gt-fld${_crw.kb ? ' on' : ''}" ${act('gtCrew', 'KB')}><span>Name</span><b>${escHtml(_crw.name) || '<i style="color:#567;font-style:normal;font-weight:normal;font-size:10px">눌러 글쇠판</i>'}</b></div>` +
      (_crw.kb ? gtKbHtml(false, 'gtCrewKey') : '') + `<div class="gt-btns">${gtB('Create', act('gtCrew', 'NEW'), 'go')}</div>` +
      `<div class="gt-note">프로필마다 시간 형식 · 시간 차 · 도착 경보 · MFD Fields · 알림 소리를 따로 기억합니다. 활성 프로필은 Initialization 화면에 보입니다.</div></div>`;
    footer.innerHTML = _u2Back();
  }

  // ── GPS Status — GPS1 · GPS2 하늘 보기(위성 자리는 이 앱이 시각으로 지어낸 것) · EPU · HFOM · VFOM · HDOP · SBAS ──
  let _gpsTab = 'GPS1';
  function gtGpsTab(t) { _gpsTab = t; cduRerender(); }
  function gtGpsSats(rx = _gpsTab === 'GPS2' ? 1 : 0) {
    const m = gnss.mode, k = Date.now() / 240000, n = m === 'LOSS' ? 0 : m === 'RAIM' ? 4 : 10;
    return Array.from({ length: 12 }, (_, i) => {
      const az = (i * 37 + k * (i % 2 ? 1 : -1) * 15 + 360) % 360, el = 12 + (i * 53 + rx * 7) % 72;
      const snr = i < n ? 32 + ((i * 7 + rx * 3) % 16) : 0;
      return { prn: [2, 5, 7, 9, 12, 15, 18, 21, 24, 26, 29, 31][i], az, el, snr, use: i < n };
    });
  }
  function _gpsSky(sats) {
    const p = s => { const r = 46 * (1 - s.el / 90), a = s.az * Math.PI / 180; return [50 + r * Math.sin(a), 50 - r * Math.cos(a)]; };
    return `<svg class="gt-sky" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#050b11" stroke="#3a4a58"/><circle cx="50" cy="50" r="23" fill="none" stroke="#24323e"/>` +
      `<text x="50" y="9" fill="#9fb4c8" font-size="6" text-anchor="middle">N</text>` +
      sats.map(s => { const [x, y] = p(s); return `<g><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.6" fill="${s.use ? '#1d8a3a' : '#33404c'}" stroke="${s.use ? '#7dff8a' : '#55626e'}" stroke-width=".6"/>` +
        `<text x="${x.toFixed(1)}" y="${(y + 1.8).toFixed(1)}" fill="#fff" font-size="4.4" text-anchor="middle">${s.prn}</text></g>`; }).join('') + `</svg>`;
  }
  function gtGpsInfo() {
    const m = gnss.mode;
    return m === 'OK' ? { st: '3D SBAS NAV', col: '#7dff8a', epu: 0.02, hfom: 30, vfom: 45, hdop: 0.8 }
      : m === 'RAIM' ? { st: 'LOI (RAIM 불가)', col: '#ffb000', epu: 0.6, hfom: 2400, vfom: 3600, hdop: 3.9 }
      : { st: 'NO SIGNAL — FAIL', col: '#ff5050', epu: null, hfom: null, vfom: null, hdop: null };
  }
  function _gpsScreen(container, footer, title) {
    title.innerText = 'GPS Status';
    const s = gtGpsSats(), g = gtGpsInfo(), f = (v, u = '') => v == null ? '—' : v + u;
    container.innerHTML = `<div class="gt-pg">${_u2Tabs(['GPS1', 'GPS2'], _gpsTab, 'gtGpsTab')}` +
      `<div class="gt-stat" style="color:${g.col};border-color:${g.col}">${_gpsTab} — ${g.st}</div>` +
      `<div class="gt-2c" style="align-items:center">${_gpsSky(s)}<table class="gt-tbl">` +
      [['EPU', f(g.epu, ' NM')], ['HFOM', f(g.hfom, ' ft')], ['VFOM', f(g.vfom, ' ft')], ['HDOP', f(g.hdop)], ['SBAS', gnss.mode === 'OK' ? 'KASS · ACTIVE' : '—'],
        ['Position', `${S.lat.toFixed(4)} ${S.lon.toFixed(4)}`]].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('') + `</table></div>` +
      `<div class="gt-sat">${s.map(x => `<div><i style="height:${Math.round(x.snr * 1.2)}px;background:${x.use ? '#2fd23a' : '#556'}"></i><span>${x.prn}</span></div>`).join('')}</div>` +
      `<div class="gt-note">위성 자리 · 신호 세기 · EPU 는 이 앱이 지어낸 값입니다. GPS 끊김 · RAIM 은 🧰 GPS 고장 창(66-gnss)과 같습니다.</div></div>`;
    footer.innerHTML = _u2Back();
  }

  // ── Backlight Settings — CDU 밝기(AUTO · MANUAL · NVIS) · 흰수리는 Aircraft Systems > Lighting 과 같은 값(36-kuhsys litCfg) ──
  function gtBklt(op, v) {
    if (op === 'MODE') litSet('cdu', v);
    else if (op === 'LVL') { if (litCfg.cdu === 'AUTO') litSet('cdu', 'DAY'); litBrt(+v || 0); }
    cduRerender();
  }
  function _bkltScreen(container, footer, title) {
    title.innerText = 'Backlight Settings';
    const m = litCfg.cdu;
    container.innerHTML = `<div class="gt-pg"><div class="gt-h">DISPLAY BACKLIGHT</div><div class="gt-btns">` +
      [['AUTO', 'Auto (Photocell)'], ['DAY', 'Manual'], ['NVIS', 'NVIS']].map(([k, n]) => gtB(n, act('gtBklt', 'MODE', k), m === k ? 'on' : '')).join('') + `</div>` +
      _u2Row('Level', `${gtB('−', act('gtBklt', 'LVL', -10))}<em style="min-width:44px;text-align:center">${m === 'AUTO' ? 'AUTO' : litCfg.cduBrt + '%'}</em>${gtB('+', act('gtBklt', 'LVL', 10))}`) +
      (KUH_HUMS ? `<div class="gt-btns">${gtB('Aircraft Systems ▸ Lighting', act('acSysOpen', 'asys_light'))}</div>` : '') +
      `<div class="gt-note">Auto 는 낮 · 밤(🌤 환경)에 따라 밝기를 맞춥니다. Level 을 바꾸면 Manual 이 됩니다.</div></div>`;
    footer.innerHTML = _u2Back();
  }

  // ── Screen Cleaning — 화면을 검게 덮고 누름을 막는다 · 오른쪽 노브 누름이나 2초 누르고 있으면 끝 ──
  let _clnT = 0;
  function gtClean(on) {
    const wrap = document.getElementById('cdu-wrap'); if (!wrap) return;
    let el = document.getElementById('gt-clean');
    if (!on) { if (el) el.remove(); return; }
    if (el) return;
    el = document.createElement('div'); el.id = 'gt-clean';
    el.innerHTML = `<div>SCREEN CLEANING</div><small>오른쪽 노브를 누르거나 이 화면을 2초 누르고 있으면 끝납니다</small>`;
    const up = () => { clearTimeout(_clnT); el.classList.remove('hold'); };
    el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); el.classList.add('hold'); clearTimeout(_clnT); _clnT = setTimeout(() => gtClean(false), 2000); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => el.addEventListener(t, up));
    el.addEventListener('click', e => e.stopPropagation());
    wrap.appendChild(el);
  }
  appHook('cduKnob', (done, k, op) => {
    if (done || !document.getElementById('gt-clean')) return done;
    if (op === 'push') gtClean(false);
    return true;   // 닦는 동안 노브는 아무것도 하지 않는다
  });

  // ══════════ ② Setup — Avionics Settings · Avionics Status ══════════
  function _setupScreen(container, footer, title) {
    title.innerText = 'Setup';
    container.innerHTML = `<div class="gt-pg"><div class="gt-big">${gtB('<i>⚙</i>Avionics Settings', act('switchMode', 'AVSET'))}${gtB('<i>🩺</i>Avionics Status', act('switchMode', 'GT_AVSTAT'))}</div></div>`;
    footer.innerHTML = _u2Back();
  }
  const _toSetup = () => cduFooter(() => switchMode('GT_SETUP'));
  let _avTab = 'System';
  function gtAvTab(t) { _avTab = t; cduRerender(); }
  function gtAvSet(k, v) {
    if (k === 'tf') _uc.tf = v;
    else if (k === 'toff') _uc.toff = clamp(_uc.toff + (+v || 0), -720, 840);
    else if (k === 'fd') _uc.fd = !_uc.fd;
    else if (k === 'arr') _uc.arr = !_uc.arr;
    else if (k === 'arrNm') _uc.arrNm = clamp(_uc.arrNm + (+v || 0), 0.5, 10);
    else if (k === 'tone') _uc.tone = !_uc.tone;
    else if (k === 'aspc') toggleInhib('aspc');
    else if (k === 'vol') { if (typeof sndVolStep === 'function') sndVolStep(+v || 0); }   // 16-sound(SIM 파일)
    else if (k === 'bar') { const i = +v, L = GT_BARS.map(b => b[0]); _uc.bars[i] = L[(L.indexOf(_uc.bars[i]) + 1) % L.length]; }
    else if (['alt', 'dist', 'spd', 'temp'].includes(k)) setUnit(k, v);
    _ucSave(); cduRerender();
  }
  // MFD Fields — 데이터 칸 넷(누를 때마다 다음 항목)
  const GT_BARS = [
    ['GS', () => uSpd(groundSpdKt())], ['TRK', () => String(Math.round(normA(S.hdg))).padStart(3, '0') + '°'],
    ['DTK', () => S.awp >= 0 ? String(Math.round(normA(S.crs))).padStart(3, '0') + '°' : '___'], ['XTK', () => S.awp >= 0 ? Math.abs(S.xtk || 0).toFixed(2) + ' NM' : '___'],
    ['DIS', () => S.awp >= 0 ? uDist(S.dtw || 0, 1) : '___'], ['ETE', () => S.awp >= 0 && groundSpdKt() > 5 ? _u2Hm((S.dtw || 0) / groundSpdKt() * 3600) : '__:__'],
    ['ETA', () => S.awp >= 0 && groundSpdKt() > 5 ? gtTimeStr(new Date(Date.now() + (S.dtw || 0) / groundSpdKt() * 3600000)) : '__:__'],
    ['BRG', () => S.awp >= 0 ? String(Math.round(normA(S.brg))).padStart(3, '0') + '°' : '___'], ['FOB', () => Math.round(fuelTotal()) + ' lb'],
    ['END', () => _u2Ff() > 0 ? _u2Hm(fuelTotal() / _u2Ff() * 3600) : '_+__'], ['OAT', () => Math.round(oatNowC()) + '°C'], ['TIME', () => gtTimeStr()]];
  const gtBarVal = k => { const b = GT_BARS.find(x => x[0] === k); try { return b ? b[1]() : '—'; } catch (e) { _swallow(e); return '—'; } };
  function _avsetScreen(container, footer, title) {
    title.innerText = 'Avionics Settings';
    const sp = cduComSpacing(), B = (on, n, a) => gtB(n, a, on ? 'on' : '');
    let body = '';
    if (_avTab === 'System') {
      body = _u2Row('Time Format', [['UTC', 'UTC'], ['L12', 'Local 12'], ['L24', 'Local 24']].map(([k, n]) => B(_uc.tf === k, n, act('gtAvSet', 'tf', k))).join('')) +
        _u2Row('Time Offset', `${gtB('−30m', act('gtAvSet', 'toff', -30))}<em style="min-width:54px;text-align:center">${_offTxt()}</em>${gtB('+30m', act('gtAvSet', 'toff', 30))}`) +
        _u2Row('Flight Director', B(_uc.fd, _uc.fd ? 'Active' : 'Off', act('gtAvSet', 'fd'))) +
        _u2Row('COM Channel<br>Spacing', `<div class="gt-b ${sp === '25' ? 'on' : ''}" ${act('setComSpacing', '25')}>25.0 kHz</div><div class="gt-b ${sp === '8.33' ? 'on' : ''}" ${act('setComSpacing', '8.33')}>8.33 kHz</div>`) +
        `<div class="gt-note">지금 시각 <b data-gtv="now">${gtTimeStr(new Date(), true)}</b> — Local 은 UTC ${_offTxt()}. 25 kHz — 118.000~136.975 MHz 760채널(XXX.XX) · 8.33 kHz — 2,280채널(XXX.XXX)</div>`;
    } else if (_avTab === 'Units') {
      const U = [['alt', 'Altitude', unitAlt, [['ft', 'Feet'], ['m', 'Meters']]], ['dist', 'Distance', unitDist, [['NM', 'NM'], ['km', 'km']]],
        ['spd', 'Speed', unitSpd, [['kt', 'Knots'], ['kmh', 'km/h']]], ['temp', 'Temperature', unitTemp, [['C', '°C'], ['F', '°F']]]];
      body = U.map(([k, n, cur, opts]) => _u2Row(n, opts.map(([v, l]) => B(cur === v, l, act('gtAvSet', k, v))).join(''))).join('') +
        `<div class="gt-note">⚙ 설정의 단위와 같은 값입니다(PFD · 지도 · CDU 가 함께 바뀝니다).</div>`;
    } else if (_avTab === 'Alerts') {
      body = _u2Row('Arrival Alert', B(_uc.arr, _uc.arr ? 'On' : 'Off', act('gtAvSet', 'arr'))) +
        _u2Row('Arrival Distance', `${gtB('−', act('gtAvSet', 'arrNm', -0.5))}<em style="min-width:54px;text-align:center">${_uc.arrNm.toFixed(1)} NM</em>${gtB('+', act('gtAvSet', 'arrNm', 0.5))}`) +
        _u2Row('Airspace Alerts', B(!inhibAspc, inhibAspc ? 'Inhibit' : 'On', act('gtAvSet', 'aspc'))) +
        `<div class="gt-note">Arrival — 비행 계획 마지막 지점에서 이 거리 안에 들면 알림(ARRIVING AT …). Airspace — 지도의 공역 접근 · 진입 경보(⚠ INHIBIT 메뉴와 같은 값).</div>`;
    } else if (_avTab === 'MFD Fields') {
      body = `<div class="gt-h">DATA BAR — 눌러 항목 바꾸기</div><div class="gt-btns">` +
        _uc.bars.map((k, i) => gtB(`${k}<small data-gtv="bar${i}">${gtBarVal(k)}</small>`, act('gtAvSet', 'bar', i), 'on')).join('') + `</div>` +
        `<div class="gt-note">미리 보기 값은 1초마다 바뀝니다. 흰수리 MFD 머리 줄(FOD · END · VSR · FLT …)은 실기 고정 항목이라 이 칸은 CDU 에만 보입니다.</div>`;
    } else {
      body = _u2Row('Aircraft Sound', `${gtB('−', act('gtAvSet', 'vol', -10))}<em style="min-width:44px;text-align:center">${typeof sndVol === 'number' ? sndVol + '%' : '—'}</em>${gtB('+', act('gtAvSet', 'vol', 10))}`) +
        _u2Row('Alert Tone (Timer · Messages)', B(_uc.tone, _uc.tone ? 'On' : 'Off', act('gtAvSet', 'tone'))) +
        `<div class="gt-note">Aircraft Sound 는 SIM 의 로터 · 엔진 소리 크기(🔊 SOUND − / + 와 같은 값)입니다. 무전기 소리는 Audio &amp; Radios 에서.</div>`;
    }
    container.innerHTML = `<div class="gt-pg">${_u2Tabs(['System', 'Units', 'Alerts', 'MFD Fields', 'Audio'], _avTab, 'gtAvTab')}${body}</div>`;
    footer.innerHTML = cduFooter(() => utilOpen('MENU'));
  }
  // 도착 경보 — 마지막 지점에서 Arrival Distance 안
  let _arrAt = '';
  function _arrStep() {
    const w = S.wps || [], d0 = w[w.length - 1];
    if (!_uc.arr || !d0 || !S.running) return;
    const d = distance(S.lat, S.lon, d0.lat, d0.lon), id = d0.ident || 'DEST';
    if (d <= _uc.arrNm && _arrAt !== id) { _arrAt = id; cduNotify(`ARRIVING AT ${id}`); uiToast(`ARRIVING AT ${id}`, '', 2500); _u2Beep(990, 250); }
    else if (d > _uc.arrNm + 1 && _arrAt === id) _arrAt = '';
  }

  // Avionics Status — LRU Info · Airframe · Database · Data Link
  let _asTab = 'LRU Info';
  function gtAsTab(t) { _asTab = t; cduRerender(); }
  const GT_LRU = ['GDU 1 (PFD 1)', 'GDU 2 (MFD 1)', 'GDU 3 (MFD 2)', 'GDU 4 (PFD 2)', 'GTC 1 (CDU 1)', 'GTC 2 (CDU 2)', 'GIA 1', 'GIA 2', 'GEA 1', 'GEA 2',
    'GDC 1', 'GDC 2', 'GSD 1', 'GSR 1 (Iridium)', 'GMA 1 (Audio)', 'GMA 2 (Audio)'];
  const _u2Ver = () => { const m = document.querySelector('meta[name="app-ver"]'); return m ? m.content : '—'; };
  function gtDbSync() { cduNotify(`DATABASE SYNC COMPLETE — AIRAC ${airacAt().id}`); cduRerender(); }
  function _avstatScreen(container, footer, title) {
    title.innerText = 'Avionics Status';
    const ac = airacAt(), d = t => new Date(t).toISOString().slice(0, 10), tbl = rows => `<table class="gt-tbl">${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>`;
    let body;
    if (_asTab === 'LRU Info') {
      const lost = gnss.mode === 'LOSS';
      body = tbl(GT_LRU.map((n, i) => [n, `${lost && /^GIA/.test(n) ? '<span style="color:#ffb000">GPS FAIL</span>' : '<span style="color:#2fd23a">✔ ONLINE</span>'} · SIM-${String(1001 + i)}`])) +
        `<div class="gt-note">일련번호(SIM-…)는 이 앱이 붙인 것이고, 소프트웨어 판은 앱 판(${escHtml(_u2Ver())})입니다.</div>`;
    } else if (_asTab === 'Airframe') {
      const a = AC_TYPES[AC_TYPE] || {};
      body = tbl([['Aircraft', escHtml(a.full || a.name || AC_TYPE)], ['System', KUH_HUMS ? 'Garmin G5000H (KUH-1CG)' : 'Garmin 계열 CDU(흉내)'], ['Crew Profile', escHtml(_uc.crew)],
        ['Engines', String((a.engines || 2))], ['Software', escHtml(_u2Ver())]]);
    } else if (_asTab === 'Database') {
      body = `<div class="gt-h">AIRAC ${ac.id} · ${d(ac.eff)} ~ ${d(ac.next)}</div>` +
        tbl(AIP_META.map(m => [escHtml(m.name.split('(')[0].trim()), `${escHtml(m.amdt || '—')}${m.checked ? ' · ' + m.checked : ''}`])) +
        `<div class="gt-btns">${gtB('Sync Databases', act('gtDbSync'), 'go')}</div>` +
        `<div class="gt-note">자료의 개정판 · 확인일은 ⚙ 설정 → 항공 자료와 같습니다(모르면 —). Sync 는 두 CDU · MFD 의 자료를 맞추는 흉내입니다.</div>`;
    } else {
      const bars = Math.round(3 + 2 * Math.sin(Date.now() / 20000));
      body = tbl([['SATCOM (Iridium)', `<span data-gtv="sig">${'▮'.repeat(bars)}${'▯'.repeat(5 - bars)}</span>`], ['Registration', 'REGISTERED'], ['Telephone', 'READY'],
        ['Connext Weather', 'READY'], ['MPMDS (Flight Plan)', 'READY']]) +
        `<div class="gt-note">신호 세기는 이 앱이 지어낸 값입니다(실제로 걸거나 받지 않습니다).</div>`;
    }
    container.innerHTML = `<div class="gt-pg">${_u2Tabs(['LRU Info', 'Airframe', 'Database', 'Data Link'], _asTab, 'gtAsTab')}${body}</div>`;
    footer.innerHTML = _toSetup();
  }

  // ══════════ ③ FMS Sensors — GPS 상태 · EPE · RNP · 위치 갱신 ══════════
  const _u2SetErr = e => { gnss.err = e; gnss.t = e / GNSS_DR_NM_MIN * 60; };
  function gtFmsUpd(k) {
    if (gnss.mode !== 'LOSS') { uiToast(k === 'SENSOR' ? 'FMS 위치 = GPS(정상)' : 'GPS 가 살아 있어 갱신하지 않아도 됩니다', '', 2200); return false; }
    if (k === 'SENSOR') { uiToast('GPS 신호가 없습니다 — VOR/DME · Waypoint · Lat/Lon 으로', 'warn', 2500); return false; }
    let e, why;
    if (k === 'VORDME') {
      const v = NAVAID_VOR.map(x => ({ x, d: distance(S.lat, S.lon, x.lat, x.lon) })).sort((a, b) => a.d - b.d)[0];
      if (!v || v.d > 60) { uiToast('60NM 안에 VOR/DME 가 없습니다', 'warn', 2500); return false; }
      e = 0.1 + v.d * 0.004; why = `VOR/DME ${v.x.id} ${v.d.toFixed(0)}NM`;
    } else if (k === 'WPT') {
      const p = (S.wps || []).map(x => ({ x, d: distance(S.lat, S.lon, x.lat, x.lon) })).sort((a, b) => a.d - b.d)[0];
      if (!p || p.d > 1) { uiToast('비행 계획 지점 위(1NM 안)에서만 — 지점을 지나며 누르세요', 'warn', 2500); return false; }
      e = 0.05; why = `WPT ${p.x.ident || ''}`;
    } else { e = 0.25; why = 'LAT/LON(육안 위치)'; }
    _u2SetErr(Math.min(e, gnss.err));
    cduNotify(`FMS POSITION UPDATED — ${why}`); cduRerender();
    return true;
  }
  function _fmssScreen(container, footer, title) {
    title.innerText = 'FMS Sensors';
    const m = gnss.mode, g = m === 'OK' ? ['NAV', '#7dff8a'] : m === 'RAIM' ? ['LOI', '#ffb000'] : ['FAIL', '#ff5050'];
    const rnp = gnssRnp(), epe = m === 'LOSS' ? gnss.err : gtGpsInfo().epu;
    container.innerHTML = `<div class="gt-pg"><table class="gt-tbl">` +
      [['GPS 1', `<b style="color:${g[1]}">${g[0]}</b>`], ['GPS 2', `<b style="color:${g[1]}">${g[0]}</b>`],
        ['FMS Position', m === 'LOSS' ? '<b style="color:#ffb000">DR (추측항법)</b>' : 'GPS'], ['Flight Phase', gnssPhase()],
        ['EPE (ANP)', `<span data-gtv="epe">${epe == null ? '—' : epe.toFixed(2) + ' NM'}</span>`], ['RNP', rnp + ' NM'],
        ['상태', `<span data-gtv="rnpSt">${epe != null && epe > rnp ? '<b style="color:#ffb000">UNABLE RNP</b>' : 'OK'}</span>`]].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('') + `</table>` +
      `<div class="gt-h">UPDATE FMS POSITION</div><div class="gt-btns">${gtB('Update to Sensor', act('gtFmsUpd', 'SENSOR'))}${gtB('VOR/DME', act('gtFmsUpd', 'VORDME'), m === 'LOSS' ? 'go' : '')}` +
      `${gtB('Waypoint', act('gtFmsUpd', 'WPT'), m === 'LOSS' ? 'go' : '')}${gtB('Lat/Lon', act('gtFmsUpd', 'LATLON'), m === 'LOSS' ? 'go' : '')}</div>` +
      `<div class="gt-note">GPS 가 끊기면 FMS 는 추측항법으로 날며 오차가 분당 ${GNSS_DR_NM_MIN}NM 씩 쌓입니다. 가까운 VOR/DME(60NM 안) · 비행 계획 지점 위(1NM 안) · ` +
      `육안으로 확인한 위치로 갱신하면 오차가 그만큼 줄어듭니다(그 뒤로 다시 쌓인다).</div></div>`;
    footer.innerHTML = _u2Back();
  }

  // ── 1초마다 — 기록 · 시간 · 알림 · 보이는 칸 값 ──
  function _liveVals() {
    const v = {};
    if (currentMode === 'GT_TRIPSTAT') Object.assign(v, _tripVals());
    else if (currentMode === 'GT_TIMER') { const t = gtTimerVal(); v.tmr = _u2Hms(t.s); v.tmrDir = (t.up ? '▲ UP' : '▼ DOWN') + (_tmr.exp ? ' · EXPIRED' : ''); }
    else if (currentMode === 'GT_SCHED') _uc.sched.forEach(m => { if (m.on) v['sch' + m.id] = _u2Hm((m.due - Date.now()) / 1000); });
    else if (currentMode === 'AVSET') { v.now = gtTimeStr(new Date(), true); _uc.bars.forEach((k, i) => { v['bar' + i] = gtBarVal(k); }); }
    else if (currentMode === 'GT_FMSS') { const e = gnss.mode === 'LOSS' ? gnss.err : gtGpsInfo().epu; v.epe = e == null ? '—' : e.toFixed(2) + ' NM'; v.rnpSt = e != null && e > gnssRnp() ? 'UNABLE RNP' : 'OK'; }
    return v;
  }
  frameOn('gtUtil', now => {
    _tripStep(now); _tmrStep(); _schStep(); _arrStep();
    const box = document.getElementById('mainContentArea'); if (!box) return;
    const v = _liveVals();
    box.querySelectorAll('[data-gtv]').forEach(el => { const x = v[el.dataset.gtv]; if (x != null && el.textContent !== x) el.textContent = x; });
  }, 1);

  cduScreenAdd('GT_TRIPSTAT', _tripStatScreen);
  cduScreenAdd('GT_TRIPPLAN', _tripPlanScreen);
  cduScreenAdd('GT_MINS', _minsScreen);
  cduScreenAdd('GT_TIMER', _timerScreen);
  cduScreenAdd('GT_SCHED', _schedScreen);
  cduScreenAdd('GT_CREW', _crewScreen);
  cduScreenAdd('GT_GPS', _gpsScreen);
  cduScreenAdd('GT_BKLT', _bkltScreen);
  cduScreenAdd('GT_SETUP', _setupScreen);
  cduScreenAdd('AVSET', _avsetScreen);
  cduScreenAdd('GT_AVSTAT', _avstatScreen);
  cduScreenAdd('GT_FMSS', _fmssScreen);
  cduRegister({ gtUtilGo, gtTripReset, gtTpAdj, gtTpTab, gtMinSrc, gtMinAdj, gtTimer, gtSch, gtSchKey, gtCrew, gtCrewKey, gtGpsTab, gtBklt, gtAvTab, gtAvSet, gtAsTab, gtDbSync, gtFmsUpd });
  // 기능 찾기(65-find → gtFind) — CDU 를 보이고 그 화면으로
  appHook('gtFind', (f, what) => f || {
    UTIL: () => utilOpen('MENU'), TRIP: () => switchMode('GT_TRIPPLAN'), TIMER: () => switchMode('GT_TIMER'), MINS: () => switchMode('GT_MINS'),
    GPS: () => switchMode('GT_GPS'), FMSS: () => switchMode('GT_FMSS'), AVSET: () => switchMode('AVSET'), AVSTAT: () => switchMode('GT_AVSTAT')
  }[what]);
  Object.assign(self, { gtTimeStr, gtUtilGo, gtDensAlt, gtTripCalc, gtMinsComp, gtTimerVal, gtSch, gtGpsSats, gtClean, gtAvSet });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
