'use strict';
// ══════════════════════════════════════════════════════
// 임무 A — ① 해상 구조 호이스트 완성 · ② 함정 착함 유도사(LSO) 신호
//   ① (24-sar.js 의 호이스트 위에)
//      - 케이블 흔들림: 고리는 진자다(길이 L · ω² = g/L). 기체가 가속하면 뒤로 처지고 · 바람은 바람 아래로 민다 · 조금씩 잦아든다.
//        흔들린 만큼 고리 자리(sarHookLL)가 옮겨 가 결속이 어려워진다
//      - 호이스트 운용사 콜아웃(호이스트 패턴): "Forward 20, right 10" · "Hook down 30" · "Steady" · "Survivor hooked, up" · "Survivor aboard"
//        3초마다 화면 아래 띠에(소리를 켰고 관제 음성이 켜져 있으면 읽어 준다)
//      - 하중: 고리에 매단 요구조자 · 기내에 태운 요구조자(85kg)가 SIM 의 무게(perfWeightLb) · 호버 토크(perfHoverTq)에 더해진다
//   ② 함정 착함 원 400m · 갑판 위 300ft 안에서 3D 화면 위에 유도사 신호:
//      이리로(접근) · 앞/뒤 · 왼쪽/오른쪽 · 하강 · 정지(요동이 잦아들기를) · 착함 · 착함 거부(WAVE OFF — 요동 한계 롤 6° · 피치 3° 넘음)
//      요동 한계를 넘은 채 갑판에 내려앉으면 빨강 경고 · 비행 기록에 남긴다
// ══════════════════════════════════════════════════════
const HS = { x: 0, y: 0, vx: 0, vy: 0, vN: null, vE: null, callT: 0, call: '', on: true };   // 고리 흔들림(북 · 동 m)
const HOIST_LOAD_KG = 85;
const LSO_LIM = { roll: 6, pitch: 3 };
HS.on = lsGet('hoistCall', null) !== '0';
// 매단 · 태운 하중(kg)
function hoistLoadKg() { try { if (typeof sar === 'undefined') return 0; return (sar.state === 'hooked' || sar.state === 'aboard') ? HOIST_LOAD_KG : 0; } catch (e) { return 0; } }
// 흔들림 한 걸음(dt — 시뮬 초)
function hoistSwingStep(dt) {
  if (!(dt > 0)) return;
  const L = (typeof hoistFt !== 'undefined' ? hoistFt : 0) * FT2M;
  const h = (S.hdg || 0) * D2R, v = (S.spd || 0) * 0.514444, vN = v * Math.cos(h), vE = v * Math.sin(h);
  const aN = HS.vN == null ? 0 : (vN - HS.vN) / dt, aE = HS.vE == null ? 0 : (vE - HS.vE) / dt;
  HS.vN = vN; HS.vE = vE;
  if (L < 1) { HS.x = HS.y = HS.vx = HS.vy = 0; return; }
  const w2 = 9.81 / L, c = 0.25;                                     // 잦아듦(공기 · 케이블)
  let wN = 0, wE = 0;
  try { if (typeof windSpd !== 'undefined' && windSpd > 0) { const ws = windSpd * 0.514444, d = (windDir + 180) * D2R, f = 0.004 * ws * ws; wN = f * Math.cos(d); wE = f * Math.sin(d); } } catch (e) { _swallow(e); }
  const n = Math.max(1, Math.ceil(dt / 0.05)), s = dt / n;
  for (let i = 0; i < n; i++) {
    HS.vx += (-w2 * HS.x - clamp(aN, -6, 6) - c * HS.vx + wN) * s;
    HS.vy += (-w2 * HS.y - clamp(aE, -6, 6) - c * HS.vy + wE) * s;
    HS.x += HS.vx * s; HS.y += HS.vy * s;
  }
  const m = Math.hypot(HS.x, HS.y), lim = 0.5 * L;
  if (m > lim) { HS.x *= lim / m; HS.y *= lim / m; HS.vx *= 0.5; HS.vy *= 0.5; }
}
function hoistSwingM() { return Math.hypot(HS.x, HS.y); }
// 콜아웃 한 줄 — 요구조자가 고리에서 어디 있나(기체 기준 앞 · 오른쪽 ft) · 케이블
function hoistCallText() {
  if (typeof sar === 'undefined' || !sar.on || sar.lat === null) return '';
  if (sar.state === 'aboard') return 'Survivor aboard, clear to move';
  if (sar.state === 'hooked') return hoistFt > 2 ? `Survivor hooked, coming up, ${Math.round(hoistFt / 5) * 5} feet` : 'Survivor at the door';
  const g = sarGeom(); if (g.dist == null || g.dist > 120) return '';
  const h = (S.hdg || 0) * D2R, b = (g.brg || 0) * D2R, n = g.dist * Math.cos(b), e = g.dist * Math.sin(b);
  const fwd = (n * Math.cos(h) + e * Math.sin(h)) / FT2M, rt = (-n * Math.sin(h) + e * Math.cos(h)) / FT2M, r5 = x => Math.max(5, Math.round(Math.abs(x) / 5) * 5);
  const p = [];
  if (Math.abs(fwd) > 6) p.push(`${fwd > 0 ? 'Forward' : 'Back'} ${r5(fwd)}`);
  if (Math.abs(rt) > 6) p.push(`${rt > 0 ? 'Right' : 'Left'} ${r5(rt)}`);
  if (g.dh > 10) p.push(`Hook down ${r5(g.dh)}`); else if (g.dh < -6) p.push(`Up ${r5(g.dh)}`);
  if (!p.length) p.push(sar.hold > 0 ? 'Steady, steady' : 'Steady');
  if (hoistSwingM() > 3) p.push('hook swinging');
  return p.join(', ');
}
function _hoistCallShow(t) {
  let el = document.getElementById('hoist-call');
  if (!t) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'hoist-call'; el.setAttribute('role', 'status'); el.innerHTML = '<em>HOIST</em><span></span>'; document.body.appendChild(el); }
  const s = el.querySelector('span'); if (s.textContent !== t) s.textContent = t;
}
function hoistCallToggle() { HS.on = !HS.on; lsSet('hoistCall', HS.on ? '1' : '0'); if (!HS.on) _hoistCallShow(''); uiToast(`호이스트 콜아웃 ${HS.on ? '켬' : '끔'}`, '', 1500); }

// ── ② LSO ──
let lsoSig = null, _lsoPrev = null;
function lsoSpot() { if (typeof shipVisible === 'undefined' || !shipVisible || shipLat === null) return null; const f = SHIP3D_TD.fwd, h = shipHdg * D2R; return { lat: shipLat + f * Math.cos(h) / M_PER_DEG, lon: shipLon + f * Math.sin(h) / mPerDegLon(shipLat) }; }
function lsoMotionOk() { try { if (!shipMotionOn()) return true; const m = shipMotion(); return Math.abs(m.roll) <= LSO_LIM.roll && Math.abs(m.pitch) <= LSO_LIM.pitch; } catch (e) { return true; } }
// 지금 줄 신호 — null 이면 보이지 않는다
function lsoSignal() {
  const sp = lsoSpot(); if (!sp) return null;
  let onDeck = false; try { onDeck = typeof _simOnDeck !== 'undefined' && _simOnDeck; } catch (e) { _swallow(e); }
  if (onDeck) return null;
  const dist = distance(S.lat, S.lon, sp.lat, sp.lon) * NM2M;
  let top = 7; try { const t = shipDeckTopM(sp.lat, sp.lon); if (t != null) top = t; } catch (e) { _swallow(e); }
  let gnd = 0; try { gnd = simGroundFt(); } catch (e) { _swallow(e); }
  const hAbove = (S.alt || 0) - (gnd + top / FT2M);
  if (dist > 400 || hAbove > 300 || hAbove < -5) return null;
  const okMo = lsoMotionOk();
  if (!okMo && hAbove < 60) return { k: 'WAVEOFF', t: '착함 거부', e: 'WAVE OFF', i: '✖', why: '갑판 요동 한계를 넘었습니다' };
  if (dist > 40) return { k: 'COMEON', t: '이리로 — 함미 쪽에서 접근', e: 'COME ON', i: '⇧', why: `${Math.round(dist)}m` };
  const h = (S.hdg || 0) * D2R, b = bearing(S.lat, S.lon, sp.lat, sp.lon) * D2R, n = dist * Math.cos(b), e = dist * Math.sin(b);
  const fwd = n * Math.cos(h) + e * Math.sin(h), rt = -n * Math.sin(h) + e * Math.cos(h);
  if (Math.abs(fwd) > 4) return fwd > 0 ? { k: 'FWD', t: '앞으로', e: 'MOVE FORWARD', i: '↑', why: `${Math.round(fwd)}m` } : { k: 'BACK', t: '뒤로', e: 'MOVE BACK', i: '↓', why: `${Math.round(-fwd)}m` };
  if (Math.abs(rt) > 4) return rt > 0 ? { k: 'RIGHT', t: '오른쪽으로', e: 'MOVE RIGHT', i: '→', why: `${Math.round(rt)}m` } : { k: 'LEFT', t: '왼쪽으로', e: 'MOVE LEFT', i: '←', why: `${Math.round(-rt)}m` };
  if (!okMo) return { k: 'HOLD', t: '정지 — 요동이 잦아들기를', e: 'HOVER', i: '✋', why: '' };
  if (hAbove > 15) return { k: 'DOWN', t: '하강', e: 'MOVE DOWN', i: '⇩', why: `${Math.round(hAbove)}ft` };
  return { k: 'LAND', t: '착함', e: 'LAND', i: '⬇', why: '' };
}
function _lsoShow(sg) {
  const host = document.getElementById('map3d') || document.body;
  let el = document.getElementById('lso-sig');
  if (!sg) { if (el) el.remove(); return; }
  if (!el || el.parentElement !== host) { if (el) el.remove(); el = document.createElement('div'); el.id = 'lso-sig'; el.setAttribute('role', 'status'); el.innerHTML = '<i></i><div><b></b><small></small></div><em>LSO</em>'; host.appendChild(el); }
  el.className = 'lso-' + sg.k.toLowerCase();
  el.querySelector('i').textContent = sg.i; el.querySelector('b').textContent = `${sg.e} · ${sg.t}`; el.querySelector('small').textContent = sg.why || '';
}
function lsoTick() {
  const sg = lsoSignal(); lsoSig = sg; _lsoShow(sg);
  if (sg && sg.k === 'WAVEOFF' && (!_lsoPrev || _lsoPrev.k !== 'WAVEOFF')) {
    uiToast('LSO — WAVE OFF! 착함 거부(갑판 요동 한계) · 올라가 다시 기다리십시오', 'err', 4000);
    try { fdrNote('LSO WAVE OFF — 갑판 요동 한계', 'err'); } catch (e) { _swallow(e); }
  }
  _lsoPrev = sg;
}
// 내려앉는 순간 — 갑판 요동 한계를 넘었으면 경고(14-simmode.js simTouchdown 의 연결점 — 판정 앞에서)
appHook('simTouchdown', () => {
  let deck = false; try { deck = typeof simDeckFt === 'function' && simDeckFt() != null && Math.abs(S.alt - simDeckFt()) < 3; } catch (e) { _swallow(e); }
  if (deck && !lsoMotionOk()) {
    const m = shipMotion();
    uiToast(`착함 — 갑판 요동 한계 넘음(롤 ${Math.abs(m.roll).toFixed(1)}° · 피치 ${Math.abs(m.pitch).toFixed(1)}°) · LSO WAVE OFF`, 'err', 5000);
    try { fdrNote(`착함 — 요동 한계 넘음(롤 ${m.roll.toFixed(1)}° · 피치 ${m.pitch.toFixed(1)}°)`, 'err'); } catch (e) { _swallow(e); }
  }
});
// 하중을 SIM 의 무게 · 호버 토크에 — 기종 보정(48c 팬더 · 68-wb) 위에 얹는다(09a perfModAdd — 늦게 등록되므로 뒤에 적용)
perfModAdd('hoist', {
  wt: w => w + hoistLoadKg() / 0.4536,
  hov: (p, wl) => { const x = hoistLoadKg(); if (!x) return p;
    const k = Math.pow((wl + x / 0.4536) / wl, 1.5);
    return Object.assign({}, p, { oge: Number.isFinite(p.oge) ? p.oge * k : p.oge, ige: Number.isFinite(p.ige) ? p.ige * k : p.ige }); },
});
// 흔들린 만큼 고리 자리를 옮긴다(결속 · 매단 요구조자 — 24-sar.js sarHookLL 의 연결점)
appHook('sarHookLL', ([la, lo]) => !(hoistFt > 0) ? [la, lo] : [la + HS.x / M_PER_DEG, lo + HS.y / mPerDegLon(la)]);
try { appRegister({ hoistCallToggle }); } catch (e) { _swallow(e); }
(function mInit() {
  let last = performance.now();
  setInterval(() => {
    const now = performance.now(), dtr = Math.min(0.5, (now - last) / 1000); last = now;
    const k = simRate();
    try { hoistSwingStep(dtr * k); } catch (e) { _swallow(e); }
    try { lsoTick(); } catch (e) { _swallow(e); }
    // 콜아웃 — 3초마다 · 같은 말이면 되풀이하지 않는다(띠는 늘 지금 것)
    try {
      const t = HS.on ? hoistCallText() : '';
      _hoistCallShow(t);
      if (t && t !== HS.call && now - HS.callT > 3000) {
        HS.call = t; HS.callT = now;
        if (typeof sndOn !== 'undefined' && sndOn && typeof appSet !== 'undefined' && appSet.atcVoice) speak(t);
      }
    } catch (e) { _swallow(e); }
  }, 250);
})();
