'use strict';
// ══════════════════════════════════════════════════════
// 35-kuhgrip.js — 흰수리(KUH-1CG) 컬렉티브 머리 · 사이클릭 그립 — Cockpit Mode(15-heli3d.js #sim-ckpit)
//   컬렉티브: CDU 오른쪽에 Bell 컬렉티브와 같은 크기로 작게 → 누르면 크게 띄워 조작한다.
//     HOOK EMER REL · CURSOR(표시만) · OEI(한 엔진일 때 누를 때마다 HI 2.5분 ↔ LOW 10분 정격) · LDG LT(EXT · ON/OFF · RET) ·
//     SRCH CTR(4방향 — 서치라이트 방향) · COLL TRIM(DN · UP — 누르는 동안 VS ±100fpm 씩) · SRCH LT(누르면 ON/OFF · 위아래로 광도)
//   사이클릭: 좌 · 우 사이클릭 자리에 실기 모양으로(두 좌석 같은 방향) 그리고, 누르면 크게 띄워 조작한다.
//     DISENGAG(AP 상위모드 해제) · 빨간 단추(AP FAST CUT OFF — AP1 · AP2 끊음) · 4-WAY BEEP(4방향 트림 · 실기처럼 왼쪽 30° 틀어짐) ·
//     손잡이 앞(검지 쪽) 가장자리 위부터 PTT · FORCE TRIM RELEASE(누르는 동안) · G/SPEED · DMS · BEEP CTL · 검은 단추(표시만)
//   빛: 착륙등은 ENV 의 착륙등(env.ldg)과 같은 것 — 접혀 있다가 켜면 저절로 펼쳐 전방 30°(아래로 30°)를 비춘다.
//       EXT 는 더 앞(수평 쪽)으로 · RET 는 접는 쪽으로. 켜고 끄기(LDG LT ON/OFF)는 그 자리를 그대로 둔다.
//       서치라이트는 SRCH CTR 로 돌린 쪽을 비춘다(29-env.js envBeams). 착륙등이 더 밝고 두 배 멀리 닿는다.
//   상부 콘솔 STOW SEL(LDG · 가운데 · SRCH — 스프링으로 가운데 복귀) — 그쪽 등을 끄고 접는다(원위치)를 한 동작으로.
// ══════════════════════════════════════════════════════
const KG_SRCH = { azMax: 120, elMin: 2.5, elMax: 80, azRate: 45, elRate: 25, el0: 30, reach: 1200 };   // 서치라이트 — 아래로 2.5°까지(종전 5° — 두 배 앞) · 빛이 닿는 거리 1200m
// 착륙등 — 펼친 각(0 접힘 · 아래로 똑바로 ~ 87 거의 수평). 켜면 60(= 전방 아래로 30°)까지 저절로 펼친다 · 닿는 거리는 서치라이트의 두 배
const KG_LDG = { on: 60, max: 87.5, rate: 40, reach: 2400, k: 1.4 };
const kgLt = { ldgE: 0, ldgTgt: null, srch: false, az: 0, el: 30, br: 1 };   // 착륙등 펼친 각(°) · 저절로 가는 목표 · 서치라이트 켬 · 방향(기수 기준 ° · 아래로 °) · 광도(0.2~1)
const kgLdgDown = () => 90 - kgLt.ldgE;                        // 착륙등이 비추는 아래쪽 각(°)
function kgOn() { return !acB206() && !acFixedWing(); }   // CN-235 — 조종간(요크)은 43-cn235panel.js
function _kgToast(t, k) { uiToast(t, k || '', 2200); }
function _kgLdg() { return typeof env !== 'undefined' && !!env.ldg; }
function kgLdgSet(on) {
  if (on && kgLt.ldgE < 1) kgLt.ldgTgt = KG_LDG.on;              // 접혀 있으면 켜는 대로 전방 30° 까지 펼친다(펼쳐 둔 자리면 그대로)
  try { envSet({ ldg: !!on }); } catch (e) { _swallow(e); } kgRender(); _kgPfd(); }
// PFD 메시지 시현창(LANDING LT ON · SEARCH LT ON — 03-pfd.js pfdMsgs)을 곧바로
function _kgPfd() { try { drawPFD(); } catch (e) { _swallow(e); } }
// 흰수리 — 컬렉티브 SRCH LT · SRCH CTR 는 외장형 탐조등(HSL-1600 · 왼쪽 승무원 도어 밑 · 37-mission.js)을 다룬다
function _kgHsl() { return typeof hslLink === 'function' && hslLink(); }
function _kgHslSync() { if (!_kgHsl()) return; try { const h = hslGripState(); kgLt.srch = h.on; kgLt.az = h.az; kgLt.el = h.el; } catch (e) { _swallow(e); } }
function kgSrchSet(on) {
  if (_kgHsl()) { try { if (!!on !== hslGripState().on) hslGripLamp(); } catch (e) { _swallow(e); } _kgHslSync(); kgRender(); _kgPfd(); return; }
  kgLt.srch = !!on;
  try { fdrNote(`서치라이트 ${kgLt.srch ? 'ON' : 'OFF'}`); } catch (e) { _swallow(e); }
  kgRender(); _kgPfd();
}
// 착륙등 · 서치라이트 빛 무리(29-env.js envBeams 가 부른다) — [{ az(°) · down(°) · k }]
function kgBeams() {
  if (!kgOn()) return [];
  const out = [];
  if (_kgLdg() && kgLt.ldgE >= 1) out.push({ az: 0, down: kgLdgDown(), k: KG_LDG.k, reach: KG_LDG.reach, wide: 0.26 });   // 접혀 있으면 빛이 밖으로 나오지 않는다
  if (kgLt.srch && !_kgHsl()) out.push({ az: kgLt.az, down: kgLt.el, k: 0.9 * kgLt.br, reach: KG_SRCH.reach });   // 흰수리는 외장형 탐조등(hslBeam) 하나
  try { if (typeof hslBeam === 'function') { const b = hslBeam(); if (b) out.push(b); } } catch (e) { _swallow(e); }   // 전탐석 탐조등 HSL-1600(37-mission.js)
  return out;
}
// STOW SEL — LDG 쪽: 착륙등 끄고 접기 · SRCH 쪽: 서치라이트 끄고 원위치(정면 · 아래 30°)
function kgStow(which) {
  if (which === 'LDG') { kgLt.ldgTgt = 0; if (_kgLdg()) kgLdgSet(false); }
  else if (which === 'SRCH' && _kgHsl()) { try { hslStow(); } catch (e) { _swallow(e); } _kgHslSync(); }
  else if (which === 'SRCH') { if (kgLt.srch) kgSrchSet(false); kgLt.az = 0; kgLt.el = KG_SRCH.el0; }
  try { fdrNote(`STOW SEL ${which} — ${which === 'LDG' ? '착륙등' : '서치라이트'} OFF · 원위치`); } catch (e) { _swallow(e); }
  kgRender();
}
try { ovhdOn((id, v) => { if (id === 'stowSel' && (v === 'LDG' || v === 'SRCH')) kgStow(v); }); } catch (e) { _swallow(e); }
// 착륙등 모터 — 목표 각까지 초당 40°(켜면 펼치고 STOW 면 접는다). ENV 등 다른 곳에서 켜도 접혀 있으면 펼친다
let _kgLdgT = 0, _kgLdgWas = false;
function kgLdgTick() {
  const now = performance.now(), dt = _kgLdgT ? Math.min(0.3, (now - _kgLdgT) / 1000) : 0.05; _kgLdgT = now;
  const on = _kgLdg();
  if (on && !_kgLdgWas && kgLt.ldgE < 1 && kgLt.ldgTgt === null) kgLt.ldgTgt = KG_LDG.on;   // 켜진 순간 접혀 있었으면
  _kgLdgWas = on;
  if (kgLt.ldgTgt === null) return;
  const d = kgLt.ldgTgt - kgLt.ldgE, st = KG_LDG.rate * dt;
  if (Math.abs(d) <= st) { kgLt.ldgE = kgLt.ldgTgt; kgLt.ldgTgt = null; } else kgLt.ldgE += Math.sign(d) * st;
  kgRender();
}
frameOn('kgLdg', kgLdgTick, 20);   // 화면 그리기 박자(00-sched · 예외는 진단 기록) — 창이 숨으면 쉰다(최적화 22 · 예전 50ms setInterval)

// AP FAST CUT OFF(사이클릭 빨간 단추) — AP1 · AP2 를 한 번에 끊는다(하부 콘솔 AFCAU 의 AP1 · AP2 OFF 와 같다 — 상위모드 · 자세 유지 · SAS 모두 없는 AP OFF)
function kgApCut() {
  try { afcsReleaseAll(); } catch (e) { _swallow(e); }
  try { ovhdSet('ap1', 'IN'); ovhdSet('ap2', 'IN'); } catch (e) { _swallow(e); }
  try { afcsGuard(); } catch (e) { _swallow(e); }
  try { fdrNote('AP FAST CUT OFF — AP1 · AP2 끊음', 'warn'); } catch (e) { _swallow(e); }
  _kgToast('AP CUT OFF — AP1 · AP2 끊음 · 안정 증대 없음(손으로 자세를 잡으세요 · 다시 켜려면 하부 콘솔 AFCAU 의 AP1 또는 AP2)', 'warn');
}
// ── 누르는 동안 이어지는 조작(COLL TRIM · SRCH CTR · 4-WAY BEEP · FORCE TRIM · PTT · LDG EXT/RET) ──
let _kgHold = null;
function _kgHoldStop() {
  const h = _kgHold; _kgHold = null; if (!h) return;
  clearTimeout(h.t0); clearInterval(h.iv); clearTimeout(h.guard);
  try { if (h.end) h.end(); } catch (e) { _swallow(e); }
  kgRender();
}
function _kgHoldStart(k, step, end, first = 350, every = 80) {
  _kgHoldStop();
  const h = _kgHold = { k, end, step };
  try { step(); } catch (e) { _swallow(e); }
  h.t0 = setTimeout(() => { h.iv = setInterval(() => { try { step(); } catch (e) { _swallow(e); } }, every); }, first);
  h.guard = setTimeout(_kgHoldStop, 20000);                 // 놓친 손 떼기 — 20초면 멈춘다
  kgRender();
}
// 누르는 동안 움직이는 것은 흐른 시간만큼(화면이 바빠 타이머가 드문드문 와도 같은 빠르기)
function _kgDt() { const now = performance.now(), h = _kgHold; if (!h) return 0; const dt = h.tl ? Math.min(0.3, (now - h.tl) / 1000) : 0.05; h.tl = now; return dt; }
function _kgSrchMove(dir) {
  const dt = _kgDt();
  if (_kgHsl()) { try { hslGripMove(dir, dt); } catch (e) { _swallow(e); } _kgHslSync(); return; }
  if (dir === 'L') kgLt.az = Math.max(-KG_SRCH.azMax, kgLt.az - KG_SRCH.azRate * dt);
  if (dir === 'R') kgLt.az = Math.min(KG_SRCH.azMax, kgLt.az + KG_SRCH.azRate * dt);
  if (dir === 'U') kgLt.el = Math.max(KG_SRCH.elMin, kgLt.el - KG_SRCH.elRate * dt);
  if (dir === 'D') kgLt.el = Math.min(KG_SRCH.elMax, kgLt.el + KG_SRCH.elRate * dt);
}
// 조작 하나 — 누름(down) · 놓음은 _kgHoldStop
function kgPress(k) {
  try { if (typeof panGripPress === 'function' && acIs('as565') && panGripPress(k)) return kgRender(); } catch (e) { _swallow(e); }   // 팬더 손잡이(48-panther.js)
  try { if (typeof s92GripPress === 'function' && acIs('s92') && s92GripPress(k)) return kgRender(); } catch (e) { _swallow(e); }   // S-92 손잡이(63-s92.js)
  switch (k) {
    // 컬렉티브
    // COLL TRIM — VS 면 승강률 ±100 · ALT 면 기준 고도 ±10ft · CRHT 면 ±10ft(01-state.js collTrimStep)
    case 'collDn': return _kgHoldStart(k, () => collTrimStep(-1));
    case 'collUp': return _kgHoldStart(k, () => collTrimStep(1));
    // EXT — 누르는 동안 더 펼쳐 앞(수평 쪽)으로 · RET — 접는 쪽으로(끝까지 접으면 빛이 들어간다). 초당 40°
    case 'ldgExt': return _kgHoldStart(k, () => { kgLt.ldgTgt = null; kgLt.ldgE = Math.min(KG_LDG.max, kgLt.ldgE + KG_LDG.rate * _kgDt()); }, 0, 50);
    case 'ldgRet': return _kgHoldStart(k, () => { kgLt.ldgTgt = null; kgLt.ldgE = Math.max(0, kgLt.ldgE - KG_LDG.rate * _kgDt()); }, 0, 50);
    case 'ldgOn': return kgLdgSet(!_kgLdg());
    case 'srchLt': return kgSrchSet(!kgLt.srch);                                   // 누르면(PUSH) ON · OFF
    case 'srchBrt': case 'srchDim': { const s = k === 'srchBrt' ? 0.1 : -0.1;        // 위아래로 밀면 광도
      return _kgHoldStart(k, () => { kgLt.br = Math.round(clamp(kgLt.br + s, 0.2, 1) * 10) / 10; }, 350, 150); }
    case 'oei': {                                                                   // 한 엔진 상황 — 누를 때마다 OEI HI(2.5분) ↔ LOW(10분)
      if (typeof simOeiToggle !== 'function') return _kgToast('OEI 출력 전환은 SIM 모드에서 씁니다');
      simOeiToggle(); return kgRender(); }
    case 'apCut': try { kgApCut(); } catch (e) { _swallow(e); } return kgRender();
    case 'srchL': case 'srchR': case 'srchU': case 'srchD': { const d = k.slice(-1); return _kgHoldStart(k, () => _kgSrchMove(d), 0, 50); }
    // 사이클릭
    case 'apDis': try { afcsReleaseAll(); _kgToast('AP DISENGAGE — 상위 모드 모두 해제'); } catch (e) { _swallow(e); } return kgRender();
    // FORCE TRIM RELEASE — 누르는 동안 트림을 풀고, 놓으면 그 자세가 새 트림
    case 'ftr': return _kgHoldStart(k, () => { if (!_kgHold || !_kgHold.on) { forceTrim(); if (_kgHold) _kgHold.on = true; } }, () => forceTrimRelease(), 1e9);
    case 'beepL': case 'beepR': case 'beepF': case 'beepA': { const d = k.slice(-1); return _kgHoldStart(k, () => { if (!_kgHold || !_kgHold.on) { startTrimHold(d); if (_kgHold) _kgHold.on = true; } }, () => stopTrimHold(), 1e9); }
    case 'ptt': return _kgHoldStart(k, () => { if (!_kgHold || !_kgHold.on) { radioPtt(true); if (_kgHold) _kgHold.on = true; } }, () => { radioPtt(false); }, 1e9);
    case 'gspd': try { toggleGspd(); } catch (e) { _swallow(e); } return kgRender();
    default: {
      const nm = { hook: 'HOOK EMER REL', cursor: 'CURSOR', cross: '조절 노브', dms: 'DMS', beepCtl: 'BEEP CTL', blk: '검은 단추' }[k] || k;
      return _kgToast(`${nm} — 이 시뮬레이터에서는 아직 연결되지 않은 단추입니다`);
    }
  }
}

// ── 그림 ──
// 좌우 뒤집은 그림(kgCyclicSvg flip) 안에서는 _kgFlipTxt — 글자만 제자리에서 다시 뒤집어 바로 읽히게(정렬 · 기울기도 거울 쪽으로)
let _kgFlipTxt = false;
const _kgLab = (x, y, t, s = 7, a = 'middle', c = '#e9ecef', rot = 0) => {
  const f = _kgFlipTxt, r = f ? -rot : rot;
  const tf = (f ? `matrix(-1 0 0 1 ${2 * x} 0)` : '') + (r ? `${f ? ' ' : ''}rotate(${r} ${x} ${y})` : '');
  const an = f ? ({ start: 'end', end: 'start' }[a] || a) : a;
  return `<text x="${x}" y="${y}" font-size="${s}" fill="${c}" text-anchor="${an}" font-family="Arial" font-weight="bold"${tf ? ` transform="${tf}"` : ''}>${t}</text>`;
};
const _kgOnK = k => _kgHold && _kgHold.k === k;
function _kgScrew(x, y) { return `<circle cx="${x}" cy="${y}" r="3.2" fill="#9aa0a6" stroke="#444"/><line x1="${x - 2}" y1="${y}" x2="${x + 2}" y2="${y}" stroke="#444"/>`; }
function _kgRibbed(x, y, r, id) { return `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#kg-knob${id})" stroke="#000" stroke-width="1.2"/>` + [0.75, 0.5, 0.25].map(f => `<circle cx="${x}" cy="${y}" r="${r * f}" fill="none" stroke="#000" stroke-opacity="0.55" stroke-width="1"/>`).join(''); }
const _kgDefs = id => `<defs>
    <linearGradient id="kg-plate${id}" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#3d4247"/><stop offset="1" stop-color="#16181b"/></linearGradient>
    <linearGradient id="kg-tube${id}" x1="0" x2="1"><stop offset="0" stop-color="#0c0d0e"/><stop offset="0.4" stop-color="#4b5056"/><stop offset="0.6" stop-color="#2a2d30"/><stop offset="1" stop-color="#08090a"/></linearGradient>
    <radialGradient id="kg-knob${id}" cx="0.4" cy="0.35" r="0.75"><stop offset="0" stop-color="#5a5e63"/><stop offset="1" stop-color="#0b0c0d"/></radialGradient>
    <radialGradient id="kg-red${id}" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#ff6a5a"/><stop offset="1" stop-color="#8a0d0d"/></radialGradient>
    <radialGradient id="kg-white${id}" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#b9bec3"/></radialGradient>
    <linearGradient id="kg-gloss${id}" x1="0" x2="1"><stop offset="0" stop-color="#030304"/><stop offset="0.22" stop-color="#2e3134"/><stop offset="0.34" stop-color="#0d0e0f"/><stop offset="0.7" stop-color="#17181a"/><stop offset="1" stop-color="#030304"/></linearGradient>
    <linearGradient id="kg-boxm${id}" x1="0" x2="0.4" y1="0" y2="1"><stop offset="0" stop-color="#2a2b2d"/><stop offset="0.55" stop-color="#151617"/><stop offset="1" stop-color="#0a0a0b"/></linearGradient>
    <radialGradient id="kg-pink${id}" cx="0.38" cy="0.32" r="0.75"><stop offset="0" stop-color="#ffd9d2"/><stop offset="0.55" stop-color="#e48f86"/><stop offset="1" stop-color="#8f4a43"/></radialGradient>
    <radialGradient id="kg-lens${id}" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#6a6f78"/><stop offset="0.35" stop-color="#1a1c22"/><stop offset="1" stop-color="#050507"/></radialGradient>
    <linearGradient id="kg-redl${id}" x1="0" x2="1"><stop offset="0" stop-color="#ff4a3a"/><stop offset="0.5" stop-color="#e2261a"/><stop offset="1" stop-color="#8e110a"/></linearGradient>
  </defs>`;
// 컬렉티브 머리(첫 사진) — 175×380
function kgCollSvg(id = '') {
  const ldg = _kgLdg(), srch = kgLt.srch, oeiOn = typeof simEng !== 'undefined' && simEng === 1 && typeof simOeiMode !== 'undefined';
  const hot = k => _kgOnK(k) ? '#5d636a' : '#222528';
  const arrow = (k, pts) => `<polygon data-kg="${k}" points="${pts}" fill="${_kgOnK(k) ? '#7dff3a' : '#e9ecef'}" style="cursor:pointer"/>`;
  return `<svg viewBox="0 0 175 380" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;overflow:visible">${_kgDefs(id)}
  <!-- 목(관) -->
  <path d="M52 160 H123 C122 200 112 215 108 236 L108 380 H68 L68 236 C64 215 53 200 52 160 Z" fill="url(#kg-tube${id})" stroke="#000"/>
  <ellipse cx="88" cy="300" rx="21" ry="4" fill="#0a0b0c" opacity="0.7"/>${_kgScrew(88, 300)}
  <!-- 스위치 판 -->
  <path d="M22 8 H153 Q168 8 168 24 L164 150 Q162 166 146 166 H29 Q13 166 11 150 L7 24 Q7 8 22 8 Z" fill="url(#kg-plate${id})" stroke="#000" stroke-width="2"/>
  <path d="M22 11 H153 Q165 11 165 24 L161 149 Q159 163 146 163 H29 Q16 163 14 149 L10 24 Q10 11 22 11 Z" fill="none" stroke="#5a6067" stroke-width="1"/>
  ${[[18, 154], [157, 154], [64, 58], [118, 58]].map(([x, y]) => _kgScrew(x, y)).join('')}
  <!-- 윗줄: HOOK EMER REL · 조절 노브 · CURSOR · OEI CONT -->
  <rect x="13" y="15" width="28" height="15" rx="2" fill="#f2c200" opacity="0.92"/>${_kgLab(27, 21, 'HOOK', 6, 'middle', '#111')}${_kgLab(27, 28, 'EMER REL', 5, 'middle', '#111')}
  <g data-kg="hook" style="cursor:pointer"><circle cx="27" cy="44" r="10" fill="#111" stroke="#000"/><circle cx="27" cy="44" r="7.5" fill="url(#kg-red${id})"/></g>
  <g data-kg="cross" style="cursor:pointer"><circle cx="55" cy="38" r="11" fill="url(#kg-knob${id})" stroke="#000"/><rect x="51" y="29" width="8" height="18" rx="2" fill="#0e0f10"/><rect x="46" y="34" width="18" height="8" rx="2" fill="#0e0f10"/></g>
  ${_kgLab(98, 19, 'CURSOR', 7)}<g data-kg="cursor" style="cursor:pointer">${_kgRibbed(98, 42, 17, id)}</g>
  ${_kgLab(148, 19, 'OEI', 7)}${_kgLab(148, 27, 'CONT', 7)}<g data-kg="oei" style="cursor:pointer"><circle cx="148" cy="44" r="10" fill="#111" stroke="${oeiOn ? '#ffd23a' : '#000'}" stroke-width="${oeiOn ? 2.5 : 1}"/><circle cx="148" cy="44" r="7.5" fill="url(#kg-red${id})"/></g>
  ${oeiOn ? _kgLab(148, 64, 'OEI ' + simOeiMode, 6.5, 'middle', '#ffd23a') : ''}
  <!-- LDG LT(EXT · ON/OFF · RET) -->
  ${_kgLab(27, 76, 'LDG LT', 7)}${_kgLab(27, 84, 'EXT', 6.5)}${_kgLab(27, 150, 'RET', 6.5)}
  <rect x="15" y="88" width="24" height="54" rx="3" fill="#0b0c0d" stroke="#666"/>
  <rect data-kg="ldgExt" x="17" y="90" width="20" height="16" rx="2" fill="${hot('ldgExt')}" style="cursor:pointer"/>
  <rect data-kg="ldgOn" x="17" y="107" width="20" height="16" rx="2" fill="${ldg ? '#3a5a2a' : '#222528'}" style="cursor:pointer"/>
  ${_kgLab(27, 118, ldg ? 'ON' : 'OFF', 6.5, 'middle', ldg ? '#7dff3a' : '#9aa0a6')}
  <rect data-kg="ldgRet" x="17" y="124" width="20" height="16" rx="2" fill="${hot('ldgRet')}" style="cursor:pointer"/>
  ${[0, 1, 2].map(i => `<line x1="20" y1="${95 + i * 3}" x2="34" y2="${95 + i * 3}" stroke="#555"/><line x1="20" y1="${129 + i * 3}" x2="34" y2="${129 + i * 3}" stroke="#555"/>`).join('')}
  ${_kgLab(46, 112, 'ON', 5.5)}${_kgLab(46, 119, 'OFF', 5.5)}
  <!-- SRCH CTR(4방향) -->
  ${_kgLab(80, 78, 'SRCH', 7)}${_kgLab(80, 86, 'CTR', 7)}
  <circle cx="80" cy="113" r="22" fill="#141618" stroke="#000"/>
  ${arrow('srchU', '80,90 75,97 85,97')}${arrow('srchD', '80,136 75,129 85,129')}${arrow('srchL', '57,113 64,108 64,118')}${arrow('srchR', '103,113 96,108 96,118')}
  <g style="cursor:pointer">${_kgRibbed(80, 113, 12, id)}
    <rect data-kg="srchU" x="70" y="100" width="20" height="10" fill="transparent"/><rect data-kg="srchD" x="70" y="116" width="20" height="10" fill="transparent"/>
    <rect data-kg="srchL" x="66" y="104" width="10" height="18" fill="transparent"/><rect data-kg="srchR" x="84" y="104" width="10" height="18" fill="transparent"/></g>
  <!-- COLL TRIM(DN 위 · UP 아래) -->
  ${_kgLab(115, 74, 'COLL', 6.5)}${_kgLab(115, 82, 'TRIM', 6.5)}${_kgLab(129, 96, 'DN', 6, 'start')}${_kgLab(129, 138, 'UP', 6, 'start')}
  <rect x="104" y="86" width="22" height="56" rx="3" fill="#0b0c0d" stroke="#666"/>
  <rect data-kg="collDn" x="106" y="88" width="18" height="25" rx="2" fill="${hot('collDn')}" style="cursor:pointer"/>
  <rect data-kg="collUp" x="106" y="115" width="18" height="25" rx="2" fill="${hot('collUp')}" style="cursor:pointer"/>
  ${[0, 1, 2, 3].map(i => `<line x1="109" y1="${94 + i * 4}" x2="121" y2="${94 + i * 4}" stroke="#555"/><line x1="109" y1="${120 + i * 4}" x2="121" y2="${120 + i * 4}" stroke="#555"/>`).join('')}
  <!-- SRCH LT(ON · OFF) -->
  ${_kgLab(153, 74, 'SRCH', 6.5)}${_kgLab(153, 82, 'LT', 6.5)}
  <rect data-kg="srchBrt" x="141" y="93" width="22" height="12" rx="3" fill="${_kgOnK('srchBrt') ? '#5d636a' : '#222528'}" stroke="#555" style="cursor:pointer"/>${_kgLab(152, 102, '▲ BRT', 5.5, 'middle', '#cfd4d9')}
  <g data-kg="srchLt" style="cursor:pointer"><circle cx="152" cy="116" r="10" fill="url(#kg-knob${id})" stroke="${srch ? '#ffd23a' : '#000'}" stroke-width="${srch ? 2.5 : 1}"/>${_kgLab(152, 118, 'PUSH', 4.5, 'middle', srch ? '#ffd23a' : '#9aa0a6')}</g>
  <rect data-kg="srchDim" x="141" y="127" width="22" height="12" rx="3" fill="${_kgOnK('srchDim') ? '#5d636a' : '#222528'}" stroke="#555" style="cursor:pointer"/>${_kgLab(152, 136, '▼ DIM', 5.5, 'middle', '#cfd4d9')}
  <!-- 상태 -->
  ${_kgLab(88, 186, `LDG ${ldg ? 'ON' : 'OFF'} · ${kgLt.ldgE < 1 ? 'STOWED' : Math.round(kgLdgDown()) + '°↓'}`, 7.5, 'middle', ldg ? '#7dff3a' : '#9aa0a6')}
  ${_kgLab(88, 198, `SRCH ${srch ? 'ON' : 'OFF'} ${Math.round(kgLt.br * 100)}% · ${Math.abs(Math.round(kgLt.az))}°${kgLt.az >= 0 ? 'R' : 'L'} · ${Math.round(kgLt.el)}°↓`, 7.5, 'middle', srch ? '#ffd23a' : '#9aa0a6')}
</svg>`;
}
// 사이클릭 그립(둘째 사진) — 200×380 · flip 이면 좌우 뒤집어(왼쪽 좌석) · 글자는 뒤집지 않는다(_kgFlipTxt)
function kgCyclicSvg(id = '', flip = false) {
  _kgFlipTxt = !!flip;
  try { return _kgCyclicSvg(id, flip); } finally { _kgFlipTxt = false; }
}
function _kgCyclicSvg(id, flip) {
  const hot = (k, c0) => _kgOnK(k) ? '#7dff3a' : c0;
  const gs = typeof gspdOn !== 'undefined' && gspdOn;
  const beep = (k, pts) => `<polygon data-kg="${k}" points="${pts}" fill="${hot(k, '#cfd4d9')}" style="cursor:pointer"/>`;
  return `<svg viewBox="0 0 200 380" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;overflow:visible">${_kgDefs(id)}
  <g${flip ? ' transform="translate(200 0) scale(-1 1)"' : ''}>
  <!-- 손잡이(앞으로 굽은 몸통) -->
  <path d="M70 120 C64 170 70 205 92 232 C112 258 116 300 108 380 H150 C156 300 150 250 140 222 C130 192 136 150 150 108 Z" fill="url(#kg-tube${id})" stroke="#000" stroke-width="1.5"/>
  <path d="M86 140 C84 175 92 205 108 228" fill="none" stroke="#5a6067" stroke-width="1" opacity="0.6"/>
  <!-- 손잡이 앞(검지 쪽 가장자리) — 위에서부터 PTT · FORCE TRIM RELEASE · G/SPEED(사진에 붉게 표시한 자리) · 이름은 손잡이 안쪽에 -->
  <g data-kg="ptt" style="cursor:pointer"><circle cx="80" cy="168" r="11" fill="#0b0c0d" stroke="${hot('ptt', '#444')}" stroke-width="${_kgOnK('ptt') ? 3 : 1.5}"/><circle cx="80" cy="168" r="7.5" fill="url(#kg-knob${id})"/></g>
  ${_kgLab(95, 171, 'PTT', 6.5, 'start', '#cfd4d9')}
  <g data-kg="ftr" style="cursor:pointer"><circle cx="89" cy="205" r="11" fill="#0b0c0d" stroke="${hot('ftr', '#444')}" stroke-width="${_kgOnK('ftr') ? 3 : 1.5}"/><circle cx="89" cy="205" r="7.5" fill="url(#kg-knob${id})"/></g>
  ${_kgLab(104, 204, 'FTR', 6.5, 'start', '#cfd4d9')}${_kgLab(104, 211, 'REL', 6.5, 'start', '#cfd4d9')}
  <g data-kg="gspd" style="cursor:pointer"><circle cx="106" cy="238" r="12" fill="#0b0c0d" stroke="${gs ? '#00e5ff' : '#444'}" stroke-width="${gs ? 3 : 1.5}"/><circle cx="106" cy="238" r="8" fill="url(#kg-knob${id})"/></g>
  ${_kgLab(124, 262, 'G/SPEED', 6.5, 'middle', gs ? '#00e5ff' : '#cfd4d9', -70)}
  <!-- 머리판 -->
  <path d="M12 128 C6 82 30 50 82 40 C120 32 160 26 184 44 C196 56 196 80 182 90 C158 104 122 106 92 120 C66 132 46 156 28 156 C17 155 13 142 12 128 Z" fill="url(#kg-plate${id})" stroke="#000" stroke-width="2"/>
  <path d="M18 127 C14 86 36 57 84 47 C120 39 156 34 178 50 C188 59 188 77 177 84" fill="none" stroke="#5a6067" stroke-width="1"/>
  ${[[30, 92], [70, 58], [104, 46], [96, 108]].map(([x, y]) => _kgScrew(x, y)).join('')}
  <!-- DISENGAG(흰) · 검은 단추 -->
  ${_kgLab(30, 108, 'DISENGAG', 6, 'middle', '#cfd4d9', -60)}
  <g data-kg="apDis" style="cursor:pointer"><circle cx="44" cy="118" r="12" fill="#0b0c0d" stroke="#000"/><circle cx="44" cy="118" r="9" fill="url(#kg-white${id})"/></g>
  <g data-kg="blk" style="cursor:pointer"><circle cx="32" cy="142" r="10" fill="#0b0c0d" stroke="#333" stroke-width="1.5"/><circle cx="32" cy="142" r="6.5" fill="url(#kg-knob${id})"/></g>
  <!-- 4-WAY BEEP -->
  ${_kgLab(70, 66, '4-WAY BEEP', 6.5, 'middle', '#cfd4d9', -28)}
  <!-- 화살표는 실기처럼 왼쪽으로 30° 틀어져 있다(손가락 방향) -->
  <g style="cursor:pointer">${_kgRibbed(82, 88, 15, id)}<g transform="rotate(-30 82 88)">
    ${beep('beepF', '82,70 77,76 87,76')}${beep('beepA', '82,106 77,100 87,100')}${beep('beepL', '64,88 70,83 70,93')}${beep('beepR', '100,88 94,83 94,93')}
    <rect data-kg="beepF" x="72" y="74" width="20" height="10" fill="transparent"/><rect data-kg="beepA" x="72" y="92" width="20" height="10" fill="transparent"/>
    <rect data-kg="beepL" x="67" y="78" width="10" height="20" fill="transparent"/><rect data-kg="beepR" x="87" y="78" width="10" height="20" fill="transparent"/></g></g>
  <!-- DMS · 빨간 단추 · BEEP CTL -->
  ${_kgLab(124, 52, 'DMS', 6.5, 'middle', '#cfd4d9')}<g data-kg="dms" style="cursor:pointer">${_kgRibbed(124, 70, 11, id)}<rect x="119" y="65" width="10" height="10" rx="2" fill="#0e0f10"/></g>
  ${_kgLab(156, 22, 'AP CUT', 5.5, 'middle', '#ff8a80')}<g data-kg="apCut" style="cursor:pointer"><circle cx="156" cy="40" r="10" fill="#111" stroke="#000"/><circle cx="156" cy="40" r="7.5" fill="url(#kg-red${id})"/></g>
  ${_kgLab(170, 60, 'BEEP CTL', 6, 'middle', '#cfd4d9')}<g data-kg="beepCtl" style="cursor:pointer">${_kgRibbed(164, 74, 12, id)}</g>
  </g>
</svg>`;
}

// ── 조종석 자리(1600×900 그림 좌표) — 컬렉티브는 CDU 오른쪽(Bell 컬렉티브와 같은 크기) · 사이클릭은 좌 · 우 사이클릭 자리 ──
// 컬렉티브 — 기장석(오른쪽) 은 CDU 오른쪽 · 부조종사석(왼쪽)은 왼쪽 사이클릭에서 같은 거리만큼 왼쪽(기능은 같다)
const KG_MINI = { coll: { x: 986, y: 808, w: 80, h: 165 }, collL: { x: 198, y: 808, w: 80, h: 165 }, cycR: { x: 1146, y: 742, w: 96, h: 182 }, cycL: { x: 358, y: 742, w: 96, h: 182 } };
if (acExact('aw189')) { KG_MINI.cycR.y = KG_MINI.cycL.y = 786; }   // 흰수리 — 계기판 아래 줄(FCP · 시계 — 36c-kuhpanel.js)을 가리지 않게 조금 아래로
const KG_AR = { coll: 175 / 380, cyc: 200 / 380 };
let kgPopK = null;               // 'coll' | 'cyc' | null
function kgRender() {
  const set = (id, h) => domSet(document.getElementById(id), 'html', h);
  // 팬더(AS565)는 제 조종간 그림(48b-panther-ovhd.js panCollSvg · panCyclicSvg — 교범 7.6) — 있으면 부른다
  const pan = acIs('as565') && typeof panCollSvg === 'function';
  const s92 = acIs('s92') && typeof s92CollSvg === 'function';   // S-92(63-s92.js)
  const coll = i => pan ? panCollSvg(i) : s92 ? s92CollSvg(i) : kgCollSvg(i), cyc = i => pan ? panCyclicSvg(i) : s92 ? s92CyclicSvg(i) : kgCyclicSvg(i);
  set('kg-mini-coll', coll('m'));
  set('kg-mini-collL', coll('n'));
  set('kg-mini-cycR', cyc('r'));
  set('kg-mini-cycL', cyc('l'));          // 왼쪽 좌석 사이클릭도 같은 방향(실기와 같다)
  const b = document.getElementById('kg-pop-body');
  if (b && kgPopK) set('kg-pop-body', kgPopK === 'coll' ? coll('p') : cyc('p'));
}
function _kgMount() {
  const ck = document.getElementById('sim-ckpit');
  if (!ck || !kgOn()) return;
  for (const [k, m] of Object.entries(KG_MINI)) {
    if (document.getElementById('kg-mini-' + k)) continue;
    const el = document.createElement('div'); el.id = 'kg-mini-' + k; el.className = 'kg-mini';
    el.style.cssText = `position:absolute;left:${m.x / 16}%;top:${m.y / 9}%;width:${m.w / 16}%;height:${m.h / 9}%;pointer-events:auto;cursor:zoom-in;z-index:2`;
    el.title = k.startsWith('coll') ? 'COLLECTIVE — 눌러 크게(LDG LT · SRCH LT · COLL TRIM)' : 'CYCLIC — 눌러 크게(DISENGAG · FORCE TRIM · 4-WAY BEEP · PTT · G/SPEED)';
    el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); kgPop(k.startsWith('coll') ? 'coll' : 'cyc'); });
    ck.appendChild(el);
  }
  kgRender();
}
// 서치라이트 방향 지시기(Cockpit) — 켜져 있으면 차양 위 가운데에 위에서 본 방위(기수 위) · 아래로 각 · 광도
function kgSrchInd() {
  const ck = document.getElementById('sim-ckpit');
  let el = document.getElementById('kg-srch-ind');
  const show = !!ck && kgOn() && kgLt.srch;
  if (!show) { if (el) el.style.display = 'none'; return; }
  if (!el || el.parentElement !== ck) {
    el = document.createElement('div'); el.id = 'kg-srch-ind';
    el.style.cssText = 'position:absolute;left:50%;top:6%;transform:translateX(-50%);z-index:3;pointer-events:none;background:rgba(0,0,0,0.55);border:1px solid #ffd23a;border-radius:6px;padding:3px 8px;display:flex;align-items:center;gap:6px;font:bold 11px Arial;color:#ffd23a';
    el.innerHTML = '<svg viewBox="-20 -20 40 40" width="34" height="34"><circle r="17" fill="none" stroke="#ffd23a" stroke-opacity="0.6"/><path d="M0 -6 L4 4 L0 2 L-4 4 Z" fill="#e9ecef"/><line class="ar" x1="0" y1="0" x2="0" y2="-16" stroke="#ffd23a" stroke-width="3" stroke-linecap="round"/></svg><span class="tx"></span>';
    ck.appendChild(el);
  }
  el.style.display = 'flex';
  const ar = el.querySelector('.ar'); if (ar) ar.setAttribute('transform', `rotate(${kgLt.az.toFixed(1)})`);
  const tx = `SRCH ${Math.abs(Math.round(kgLt.az))}°${kgLt.az >= 0 ? 'R' : 'L'} · ${Math.round(kgLt.el)}°↓ · ${Math.round(kgLt.br * 100)}%`;
  const sp = el.querySelector('.tx'); if (sp && sp.textContent !== tx) sp.textContent = tx;
}
frameOn('kgSrchInd', kgSrchInd, 7); // 그림만(단순화 23 — 한 그림 박자 · 창이 숨으면 쉰다)
function kgPop(k) { kgPopK = (k === undefined || k === kgPopK) ? null : k; const p = document.getElementById('kg-pop'); if (p) p.dataset.k = ''; _kgPopSync(); }
function _kgPopSync() {
  const ck = document.getElementById('sim-ckpit');
  const show = !!kgPopK && kgOn() && !!ck && ck.classList.contains('show') && ck.offsetWidth > 0;
  let p = document.getElementById('kg-pop');
  if (!show) { if (p) p.style.display = 'none'; if (!ck || !ck.classList.contains('show')) kgPopK = null; return; }
  const L = typeof _ckLayer === 'function' ? _ckLayer() : null;
  if (!L) return;
  if (!p) {
    p = document.createElement('div'); p.id = 'kg-pop';
    p.innerHTML = '<div class="kgp-bar"><span class="kgp-t"></span><span class="ck-pop-sz"><button type="button" class="sim-btn" data-act="ckPopScale" data-arg="[-1]" title="창 줄이기">−</button><button type="button" class="sim-btn" data-act="ckPopScale" data-arg="[1]" title="창 키우기">+</button></span><button type="button" class="sim-btn kgp-x" title="닫기">✕</button></div><div id="kg-pop-body"></div>';
    p.querySelector('.kgp-x').addEventListener('click', e => { e.stopPropagation(); kgPop(null); });
    const body = p.querySelector('#kg-pop-body');
    body.addEventListener('pointerdown', e => {
      const t = e.target.closest('[data-kg]'); if (!t) return;
      e.preventDefault(); e.stopPropagation();
      try { body.setPointerCapture(e.pointerId); } catch (er) { /* 그만 */ }
      kgPress(t.dataset.kg);
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => body.addEventListener(ev, _kgHoldStop));
  }
  if (p.parentElement !== L) L.appendChild(p);
  if (p.dataset.k !== kgPopK) { p.dataset.k = kgPopK; p.querySelector('.kgp-t').textContent = kgPopK === 'coll' ? 'COLLECTIVE' : 'CYCLIC'; document.getElementById('kg-pop-body').dataset.h = ''; kgRender(); }
  // 크기 — 3D 창 높이의 80%(버튼을 누르기 좋게) · 오른쪽 3D 버튼 줄 바로 왼쪽(틈 4px) · 세로 가운데
  const bar = 26, H = L.clientHeight, a = KG_AR[kgPopK];
  let h = Math.max(160, (H * 0.8 - bar) * (typeof ckPopK === 'number' ? ckPopK : 1)), w = h * a;
  const lr = L.getBoundingClientRect(), btn = document.getElementById('ctl3d');
  const br = btn && btn.offsetWidth > 0 ? btn.getBoundingClientRect() : null;
  const rightEdge = br ? br.left - lr.left - 4 : L.clientWidth - 140;
  if (w > rightEdge - 12) { w = Math.max(120, rightEdge - 12); h = w / a; }
  const st = { display: 'flex', width: Math.round(w) + 'px', height: Math.round(h + bar) + 'px',
               left: Math.round(Math.max(6, rightEdge - w)) + 'px', top: Math.round(Math.max(6, (H - h - bar) / 2)) + 'px' };
  for (const kk in st) if (p.style[kk] !== st[kk]) p.style[kk] = st[kk];
}
// 다시 그림 · 자리 — 조종석은 켜고 끌 때마다 새로 만들어진다
let _kgLastH = '';
frameOn('kgMount', () => {
  if (!kgOn()) return;
  try { _kgMount(); _kgPopSync(); } catch (e) { _swallow(e); }
  // 바깥(ENV · GSPD)에서 바뀐 상태도 따라 그린다
  const sig = `${_kgLdg()}|${typeof gspdOn !== 'undefined' && gspdOn}`;
  if (sig !== _kgLastH) { _kgLastH = sig; kgRender(); }
}, 10); // 그림만(단순화 23 — 한 그림 박자 · 창이 숨으면 쉰다)
frameOn('kgHoldDraw', () => { if (_kgHold && /^srch|^ldg/.test(_kgHold.k)) kgRender(); }, 8); // 그림만(단순화 23 — 한 그림 박자 · 창이 숨으면 쉰다)
// 큰 창 바깥을 누르면 닫는다(✕ 를 찾지 않아도) — 조종석의 작은 그림을 누른 것은 빼고(그것은 열거나 바꾼다)
document.addEventListener('pointerdown', e => {
  const t = e.target;
  const kg = document.getElementById('kg-pop'), bc = document.getElementById('b206-coll-pop');
  const open = el => el && el.style.display !== 'none' && el.offsetParent !== null;
  if (open(kg) && !kg.contains(t) && !(t.closest && t.closest('.kg-mini'))) kgPop(null);
  if (open(bc) && !bc.contains(t) && !(t.closest && t.closest('#b206-coll'))) b206cPop(false);
}, true);
// ── 일반 화면(창 탭 CYC·COLL)의 컬렉티브 · 사이클릭 — 누르면 그대로 조작 ──
//   흰수리: 컬렉티브 + 사이클릭 · Bell 206 / R22: 컬렉티브(27-b206coll.js — 스로틀 · STARTER · GOV RPM 등)
function _gripB206Press(t, e) {
  const k = t.dataset.bc;
  if (k === 'grip') { const r = t.getBoundingClientRect(); b206cThrottle(e.clientX < r.left + r.width / 2 ? 1 : -1); }
  else if (k === 'idlerel') b206cIdleRel();
  else if (k === 'starter') b206cStarter(!b206c.start);
  else if (k === 'incr') b206cBeep(1);
  else if (k === 'decr') b206cBeep(-1);
  else b206cToggle(k);
}
function gripPanelRender(force) {
  const w = document.getElementById('grip-wrap'); if (!w) return;
  if (!force && (w.classList.contains('page-hidden') || !w.offsetWidth)) return;
  if (!w._bound) {
    w._bound = true;
    w.addEventListener('pointerdown', e => {
      const t = e.target.closest('[data-kg],[data-bc]'); if (!t) return;
      e.preventDefault(); e.stopPropagation();
      try { w.setPointerCapture(e.pointerId); } catch (er) { /* 그만 */ }
      try { if (t.dataset.kg) kgPress(t.dataset.kg); else _gripB206Press(t, e); } catch (er) { _swallow(er); }
      setTimeout(() => gripPanelRender(true), 30);
    });
    const up = () => { try { _kgHoldStop(); } catch (er) { _swallow(er); } try { if (typeof b206c !== 'undefined' && b206c.beep) b206cBeep(0); } catch (er) { _swallow(er); } };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => w.addEventListener(ev, up));
    w.addEventListener('wheel', e => { const t = e.target.closest('[data-bc="grip"]'); if (!t) return; e.preventDefault(); try { b206cThrottle(e.deltaY > 0 ? -1 : 1); } catch (er) { _swallow(er); } }, { passive: false });
  }
  let h = '';
  try {
    h = acIs('as565') && typeof panGripHtml === 'function' ? panGripHtml() :
        acIs('s92') && typeof s92GripHtml === 'function' ? s92GripHtml() :
        acFixedWing() && typeof cnYokeHtml === 'function' ? cnYokeHtml() :
        kgOn() ? `<div class="grip-row"><div class="grip-cell"><div class="grip-t">COLLECTIVE</div><div>${kgCollSvg('gc')}</div></div>` +
                 `<div class="grip-cell"><div class="grip-t">CYCLIC</div><div>${kgCyclicSvg('gy')}</div></div></div>`
               : `<div class="grip-row"><div class="grip-cell"><div class="grip-t">COLLECTIVE</div><div>${_b206cSvg()}</div></div></div>`;
  } catch (e) { _swallow(e); }
  if (force && w._ds) w._ds.html = null;
  domSet(w, 'html', h);
}
frameOn('gripPanel', () => gripPanelRender(false), 7); // 그림만(단순화 23 — 한 그림 박자 · 창이 숨으면 쉰다)
try { appRegister({ kgPop }); } catch (e) { _swallow(e); }
