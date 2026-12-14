// ─────────────────────────────────────────────────────────────
// 18b-sys-cdu.js — 18-system.js 에서 나눈 둘째 조각(관리 15): CDU 의 계통 화면(Fuel · Electrical · APU · AFCS · Engine · Aircraft Status · Video)
// 18-system.js 바로 뒤에 읽힌다 — 맨 위 이름은 그대로 전역(파일끼리 함께 쓴다).
// ─────────────────────────────────────────────────────────────
// ── CDU 의 Fuel 화면(Aircraft Systems → Fuel) — 연료를 넣고 빼고 정한다 ──
// 09-cdu.js renderAcSysPage 가 Fuel 일 때 이 칸을 그린다. 값은 SYSTEM 창과 같은 연료다.
// 실기 GTC 'Fuel Configuration' — Fuel Type · Fuel E-AUX Tank(장착 막대) · E-AUX Refuel(압력식 · 중력식) · Return Fuel
// 연료 값은 모두 가용(지시) 연료 — 불가용 연료(기내 109 · EAFT 1기 16 lbs)는 빼고 보인다(18-system.js fuelInd)
// 아래 '시뮬 연료' 칸은 훈련용(연료 넣기 · 빼기 · 정하기 · RESET)이다.
const _gtcBtn = (title, val, act, arg, extra) =>
  `<div class="gtc-btn" data-act="${act}" data-arg='${JSON.stringify(arg || [])}' ${extra || ''}><div class="gtc-t">${title}</div>${val}</div>`;
function fuelCduHtml() {
  const btn = (txt, act, arg) => `<div class="nav-btn" data-act="${act}" data-arg='${JSON.stringify(arg)}' style="flex:1;min-width:0">${txt}</div>`;
  return `<div class="gtc-page"><div class="gtc-head">Fuel Configuration</div>` +
    `<div class="gtc-grid">` +
    _gtcBtn('Fuel Type', '<div class="gtc-v" id="fuelc-type"></div>', 'fuelTypeCycle', []) +
    _gtcBtn('Fuel E-AUX Tank', '<div class="gtc-bar" id="fuelc-eaux"></div>', 'fuelEauxToggle', [], 'style="justify-content:center"') +
    _gtcBtn('E-AUX Refuel', '<div class="gtc-v" id="fuelc-fill"></div>', 'fuelEauxFillCycle', []) +
    _gtcBtn('Return Fuel', '<div class="gtc-v" id="fuelc-ret"></div>', 'fuelReturnSet', []) +
    `</div>` +
    `<div id="fuelc-eaft" style="color:#9ab;font-size:10px;line-height:1.45;margin:6px 2px 0"></div>` +
    `<div class="gtc-sim">` +
    `<div style="color:#567;font-size:10px;margin-bottom:6px">시뮬 연료(훈련용) — 칸이 모자라면 위아래로 밀어 봅니다</div>` +
    `<div style="display:flex;justify-content:space-around;text-align:center;margin-bottom:8px">` +
    `<div>Left<div id="fuelc-l" style="font-size:17px;font-weight:bold;color:#fff"></div></div>` +
    `<div>Total<div id="fuelc-t" style="font-size:17px;font-weight:bold;color:#3ad13a"></div></div>` +
    `<div>Right<div id="fuelc-r" style="font-size:17px;font-weight:bold;color:#fff"></div></div></div>` +
    `<div style="text-align:center;margin-bottom:8px">Fuel Flow <b id="fuelc-ff" style="color:#fff"></b> PPH · END <b id="fuelc-end" style="color:#fff"></b></div>` +
    `<div style="text-align:center;margin-bottom:8px;font-size:11px">RET 도달 <b id="fuelc-eta" style="color:#fff"></b> · 거리 <b id="fuelc-rng" style="color:#fff"></b> · 0 까지 <b id="fuelc-dry" style="color:#fff"></b></div>` +
    `<div style="display:flex;gap:6px;margin-bottom:6px">${btn('−100', 'fuelAdjust', [-100])}${btn('+100', 'fuelAdjust', [100])}</div>` +
    `<div style="display:flex;gap:6px;margin-bottom:6px">${[1000, 1500, 2000, FUEL_MAX].map(v => btn(String(v), 'fuelSetTotal', [v])).join('')}</div>` +
    `<div style="text-align:center;margin:4px 0 6px">AUX L <b id="fuelc-al" style="color:#fff"></b> · R <b id="fuelc-ar" style="color:#fff"></b> LBS</div>` +
    `<div style="display:flex;gap:6px">${btn(`RESET — 가득(기내 가용 ${FUEL_MAX.toLocaleString()} + E-AUX)`, 'fuelRefuel', [])}</div>` +
    `<div style="color:#567;font-size:10px;margin-top:6px">가용 연료로 보인다 — 급유량 기내 ${_fuelCellSum().toLocaleString()} · 불가용 ${FUEL_UNUSABLE[1] + FUEL_UNUSABLE[2]}(L ${FUEL_UNUSABLE[1]} · R ${FUEL_UNUSABLE[2]}) · EAFT 1기 ${FUEL_AUX_UNUSABLE} lbs</div></div></div>`;
}
// 셀 급유량 합(2,571 lbs) — 안내 글
function _fuelCellSum() { return FUEL_FT_FULL[1] + FUEL_FT_FULL[2] + FUEL_CAP.fwd + FUEL_CAP.aft + FUEL_CAP.f5; }
// EAFT 안내 — 급유 방식별 체적 · 가용 · 교범 5.24 급 · 배유 · 운용 제한
function _fuelEaftNote() {
  if (!fuelCfg.eaux) return 'E-AUX(EAFT) 없음 — 기내 5개 셀 · 가용 ' + FUEL_MAX.toLocaleString() + ' lbs';
  const c = fuelAuxCap(), u = fuelAuxUsableCap(), V = TUNE.kuhFlm.eaft;
  return `EAFT ${fuelAuxFill() === 'GRAV' ? '중력식(상부 점검창)' : '압력식(동체 후방 급유구)'} — 1기 ${c} · 불가용 ${FUEL_AUX_UNUSABLE} · 가용 ${u} lbs(2기 ${(2 * u).toLocaleString()}) · ` +
    `총 가용 ${(FUEL_MAX + 2 * u).toLocaleString()} lbs<br>압력식 급유 최대 50 psi · 배유 −10 psi 이내 · 전원 인가 · Hot Refuel 중 압력식 급유는 하부 콘솔 AUX1 · AUX2 XFER OFF · ` +
    `VNE ${V.vne} / 무동력 ${V.vneOff} KIAS · 착빙 조건 비행 금지`;
}
// RESET(가득) — 시뮬 급유. EAFT 압력식이고 전원이 들어와 있는데 AUX1 · AUX2 XFER 가 OFF 가 아니면 알린다(교범 5.24 — 급유는 그대로 한다)
function fuelRefuel() {
  const bad = fuelCfg.eaux && fuelAuxFill() === 'PRESS' && pwrDc() && ['aux1Xfer', 'aux2Xfer'].some(k => _ov(k, 'AUTO') !== 'OFF');
  if (bad) uiToast('EAFT 압력식 급유 — 전원 인가 · Hot Refuel 중에는 하부 콘솔 AUX1 · AUX2 XFER 를 OFF 로(교범 5.24)', 'warn', 6000);
  fuelReset();
  return !bad;
}
function fuelTypeCycle() {
  fuelCfg.type = FUEL_TYPES[(FUEL_TYPES.indexOf(fuelCfg.type) + 1) % FUEL_TYPES.length];
  _fuelCfgSave(); _fuelCduRefresh();
}
// E-AUX 탱크 — 떼면 AUX 연료 0 · Fuel 화면에서 EXT AUX 가 사라진다. 다시 달면 가득(급유 방식대로 — 압력식 576 · 중력식 595 lbs 씩 · 가용 560 · 579)
function fuelEauxToggle() {
  fuelCfg.eaux = !fuelCfg.eaux;
  fuel.auxL = fuel.auxR = _auxFull(); auxPump[1] = auxPump[2] = false;
  _gwRef = null;   // 장착을 바꾸면 흰수리 총중량도 PERF 무게(이륙중량)에서 다시 — 연료를 태운 것이 아니다(18-system.js kuhFuelBurnLb)
  _fuelCfgSave(); _fuelCduRefresh();
  try { sysDraw(); } catch (e) { _swallow(e); }
}
// E-AUX 급유 방식 — PRESS(압력식) ↔ GRAV(중력식). 달려 있으면 그 방식으로 다시 채운다(1기 576 · 595 lbs)
function fuelEauxFillCycle() {
  fuelCfg.eauxFill = FUEL_AUX_FILLS[(FUEL_AUX_FILLS.indexOf(fuelAuxFill()) + 1) % FUEL_AUX_FILLS.length];
  if (fuelCfg.eaux) { fuel.auxL = fuel.auxR = _auxFull(); auxPump[1] = auxPump[2] = false; _gwRef = null; }
  _fuelCfgSave(); _fuelCduRefresh();
  try { sysDraw(); } catch (e) { _swallow(e); }
}
// Return Fuel — 귀환에 남길 연료(LB). END(체공 가능 시간)는 이만큼 빼고 셈한다
async function fuelReturnSet() {
  let v = null;
  try { v = await uiPrompt('Return Fuel (LB)', String(fuelCfg.ret || 0), { inputmode: 'numeric' }); } catch (e) { _swallow(e); }
  if (v === null || v === undefined || v === '') return;
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return;
  fuelCfg.ret = clamp(n, 0, FUEL_MAX + 2 * (FUEL_AUX_CAP.GRAV - FUEL_AUX_UNUSABLE));
  _fuelCfgSave(); _fuelCduRefresh();
}
// 남은 시간 · 거리 — 지금 연료 흐름(두 엔진 합)과 지상속도로. 예비(Return Fuel)까지 · 바닥(0)까지 · 예비 도달 시각(이 기기 시계 · 시뮬 배속 반영)
function fuelEndurance() {
  const F = fuelFlow(), ff = F.f1 + F.f2, tot = fuelTotal(), ret = fuelCfg.ret || 0;
  let gs = 0; try { gs = Math.max(0, groundSpdKt()); } catch (e) { gs = Math.max(0, S.spd || 0); }
  const k = (simSpeed || 1);
  if (!(ff > 0)) return { ff: 0, gs, toRetH: null, toZeroH: null, rangeNm: null, etaRet: null };
  const toRetH = Math.max(0, tot - ret) / ff, toZeroH = tot / ff;
  return { ff, gs, toRetH, toZeroH, rangeNm: toRetH * gs, etaRet: new Date(Date.now() + toRetH * 3600e3 / k) };
}
const _hm = h => `${Math.floor(h)}+${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
function _fuelCduRefresh() {
  const el = document.getElementById('fuelc-t');
  if (!el) return;
  const F = fuelFlow(), ff = F.f1 + F.f2;
  const set = (id, v) => { const e = document.getElementById(id); if (e && e.textContent !== v) e.textContent = v; };
  set('fuelc-type', fuelCfg.type); set('fuelc-ret', `${fuelCfg.ret || 0}LB`);
  set('fuelc-fill', `${fuelAuxFill()} ${2 * fuelAuxUsableCap()}`);
  const note = document.getElementById('fuelc-eaft'), nh = _fuelEaftNote(); if (note && note.innerHTML !== nh) note.innerHTML = nh;
  const bar = document.getElementById('fuelc-eaux'); if (bar) bar.classList.toggle('on', !!fuelCfg.eaux);
  set('fuelc-l', String(Math.round(fuelLeft()))); set('fuelc-r', String(Math.round(fuelRight())));
  set('fuelc-t', String(Math.round(fuelTotal())) + ' LBS');
  set('fuelc-ff', String(Math.round(ff)));
  set('fuelc-al', String(Math.round(fuelInd('auxL'))) + (auxPump[1] ? ' ▸' : '')); set('fuelc-ar', String(Math.round(fuelInd('auxR'))) + (auxPump[2] ? ' ▸' : ''));
  const usable = Math.max(0, fuelTotal() - (fuelCfg.ret || 0));
  set('fuelc-end', ff > 0 ? `${Math.floor(usable / ff)}+${String(Math.floor((usable / ff % 1) * 60)).padStart(2, '0')}` : '—');
  const E = fuelEndurance(), p2 = n => String(n).padStart(2, '0');
  set('fuelc-eta', E.etaRet ? `${p2(E.etaRet.getHours())}:${p2(E.etaRet.getMinutes())}` : '—');
  set('fuelc-rng', E.rangeNm !== null && E.gs > 5 ? `${Math.round(E.rangeNm)} NM` : '—');
  set('fuelc-dry', E.toZeroH !== null ? _hm(E.toZeroH) : '—');
}

// ── 전기 계통(Electrical) ──
// 상부 콘솔(17-upper.js)의 스위치를 따른다.
//   GEN n   — 그 엔진이 돌고(NG > 50) GEN n 스위치 ON 이면 온라인(AC 115V)
//   APU GEN — APU CONTR ON + APU GEN 스위치 'APU GEN'
//   AC 1·2 버스 — 발전기 하나라도 있으면 둘 다(한쪽이 멎으면 가운데 연결선으로 넘겨 준다)
//   TRU n   — 제 AC 버스가 살아 있고 TRU n ON 이면 28V DC
//   DC 1·2 버스 — TRU 하나라도 있으면 둘 다(DC 연결), 없으면 BATT ON 일 때 배터리가 맡는다(방전)
const ELEC_AC_LOAD = 230, ELEC_DC_LOAD = 120, ELEC_DC_NESS = 20;   // DC N-ESS 몫(A) — APU 로만 맡을 때 끊는다       // 버스 부하(A) — 살아 있는 발전기·TRU 가 나눠 진다
// ── APU ── 상부 콘솔 APU CONTR 를 ON 하면 약 17초 걸려 돈다(그동안은 APU GEN 이 전기를 내지 못한다).
// 돌고 나면 PFD 메시지 'APU ON'(녹), 그 상태에서 APU/GPU 스위치가 'APU GEN' 이면 'APU GEN'(녹) — 03-pfd.js pfdMsgs.
// CONTR 가 OFF 면 APU GEN 스위치가 켜져 있어도 발전하지 않고 메시지도 없다.
// APU FIRE EXTGH T 핸들(상부 콘솔 · S-92 글레어) — 당기면 APU 연료 차단 + 소화 ARM(36a-fire.js) → APU 가 APU_CUT_MS 안에 저절로 멎는다
//   (교범: 5초 이내). 멎은 APU 는 CONTR 를 OFF 했다 다시 ON 해야 다시 돈다 · 핸들을 당긴 채로는 연료가 없어 시동되지 않는다.
//   소화기 방출은 따로 — 상부 콘솔 FIRE EXTGH 를 MAIN · RESERVE 로 옮길 때만(36a-fire.js fireDischarge)
const APU_START_MS = 17000, APU_CUT_MS = 3000;
let _apuOnT = null, _apuCutT = null, _apuCutSaid = false;
function _apuSync() {
  let on = false, pulled = false;
  try { on = ovhdGet('apuContr') === 'ON'; pulled = ovhdGet('apuFire') === 'PULLED'; } catch (e) { _swallow(e); }
  if (on && _apuOnT === null) _apuOnT = performance.now();
  else if (!on) { _apuOnT = null; _apuCutT = null; _apuCutSaid = false; }
  if (on && pulled && _apuCutT === null) _apuCutT = performance.now();
}
// 연료 차단 진행(0 없음 · 0~1 멎는 중 · 1 멎음) — 소리(16-sound.js)가 따라 잦아든다
function apuCutFrac() { _apuSync(); return _apuCutT === null ? 0 : clamp((performance.now() - _apuCutT) / APU_CUT_MS, 0, 1); }
function _apuNote(msg, kind) { try { uiToast(msg, kind || 'warn', 3500); } catch (e) { _swallow(e); } try { fdrNote(msg, 'warn'); } catch (e) { _swallow(e); } }
try {
  ovhdOn((id, v) => {
    if (id !== 'apuContr' && id !== 'apuFire') return;
    const was = _apuCutT; _apuSync();
    if (id === 'apuFire' && v === 'PULLED' && was === null && _apuCutT !== null) _apuNote(`APU T 핸들 당김 — APU 연료 차단 · 소화 ARM · ${APU_CUT_MS / 1000}초 안에 APU 정지`);
  });
} catch (e) { _swallow(e); }
function apuRunning() {   // APU FAIL(교관 CAS 고장) · T 핸들 연료 차단 — 자동 정지
  _apuSync();
  if (typeof kuhCasFltOn === 'function' && kuhCasFltOn('APU FAIL')) return false;
  if (_apuCutT !== null && performance.now() - _apuCutT >= APU_CUT_MS) return false;
  if (appHookPipe('apuBlock', false)) return false;   // 걸이 'apuBlock' — 흰수리 APU ESU 시동 모형(36k-kuhsys4.js — 배터리 전압 · 실패 · 재시동 2분)
  return _apuOnT !== null && performance.now() - _apuOnT >= APU_START_MS;
}
frameOn('apuCut', () => { if (_apuCutT !== null && !_apuCutSaid && apuCutFrac() >= 1) { _apuCutSaid = true; _apuNote('APU 정지 — 연료 차단(APU T 핸들) · 다시 돌리려면 핸들을 넣고 CONTR OFF → ON'); } }, 2);
function apuGenOn() {
  let g = false;
  try { g = ovhdGet('apuGen') === 'APU GEN'; } catch (e) { _swallow(e); }
  return g && apuRunning();
}
// HEELS 등(상부 콘솔 HEELS: OFF · ARM · ON) — OFF 꺼짐 · ON 켜짐 ·
//   ARM 이면 배터리가 연결된 채 주 발전기 둘이 모두 끊기면(NR 84% 미만도 — 발전기가 버스에서 떨어진다) 켜진다
const HEELS_NR_MIN = 84;
function heelsLit() {
  let sw = 'OFF';
  try { sw = ovhdGet('heels') || 'OFF'; } catch (e) { _swallow(e); }
  if (sw === 'ON') return true;
  if (sw !== 'ARM') return false;
  let E = null, nr = 100;
  try { E = elecState(); } catch (e) { _swallow(e); }
  try { const P = engParams(); if (P && Number.isFinite(P.nr)) nr = P.nr; } catch (e) { _swallow(e); }
  const pwrLost = !!E && !!E.batt && (!(E.gen1 || E.gen2) || nr < HEELS_NR_MIN);
  return !!appHookPipe('heelsLit', pwrLost);   // 걸이 'heelsLit' — 흰수리 침수 감지 · 4G 충격 · 저온 난방 · 전용 배터리(36m-kuhsys6.js)
}
const GEN_NR_MIN = 84;   // GEN 이 정상 작동하는 최소 NR(%)
function elecState() {
  let P = null;
  try { P = engParams(); } catch (e) { P = null; }
  const sw = (id, on) => { try { return ovhdGet(id) === on; } catch (e) { return true; } };
  // 흰수리의 GEN 1 · 2 는 엔진이 아니라 주 기어박스(MGB)에 물려 돈다 — 로터 회전(NR)이 84% 이상이면 두 발전기 모두 정상.
  //   한 엔진이 멎어도 NR 이 유지되면 그 쪽 GEN 은 그대로 돈다(NR 이 84% 아래로 처지면 둘 다 떨어진다)
  const nr = P ? (P.nr || 0) : 0, mgbOk = nr >= GEN_NR_MIN;
  const trip = n => typeof gcuTripped === 'function' && gcuTripped(n);   // GCU 보호로 떨어진 발전기(36-kuhsys.js)
  const gen1 = mgbOk && sw('gen1', 'ON') && !trip(1), gen2 = mgbOk && sw('gen2', 'ON') && !trip(2);
  const apu = apuGenOn();                                    // APU 가 다 돈 뒤에만(17초 · apuRunning)
  let onGnd = false;
  try { onGnd = radarAltFt() < 5; } catch (e) { _swallow(e); }
  const gpu = sw('apuGen', 'GPU') && onGnd;                 // 지상 전원 — 땅 위에서만 꽂혀 있다
  // 주 발전기(GEN 1·2)가 하나라도 살아 있으면 APU GEN · AC GPU 는 버스에서 떨어진다(돌고 있어도 대기)
  const mainGen = gen1 || gen2;
  const apuConn = apu && !mainGen, gpuConn = gpu && !mainGen;
  const nGen = mainGen ? (gen1 ? 1 : 0) + (gen2 ? 1 : 0) : (apuConn ? 1 : 0) + (gpuConn ? 1 : 0);
  const ac = nGen > 0;
  // 가운데 연결선 — 주 발전기 하나가 두 버스를 맡을 때, 또는 주 발전기 없이 APU/GPU 가 맡을 때
  const tie = mainGen ? gen1 !== gen2 : (apuConn || gpuConn);
  // 연결선에서 각 AC 버스로 내려가는 몫 — 그 버스를 제 발전기가 맡지 않을 때만 전기가 온다
  const dropL = ac && !gen1, dropR = ac && !gen2;
  const tf = k => typeof elecFault !== 'undefined' && !!elecFault[k];
  const tru1 = ac && sw('tru1', 'ON') && !tf('tru1'), tru2 = ac && sw('tru2', 'ON') && !tf('tru2');
  const nTru = (tru1 ? 1 : 0) + (tru2 ? 1 : 0);
  const batt = sw('batt', 'ON') && !(typeof elecBatt !== 'undefined' && elecBatt.soc <= 0);   // 다 쓴 배터리는 없는 것과 같다
  const dc = nTru > 0 || batt;
  // 주 발전기 없이 APU GEN 이 맡으면 DC N-ESS(비필수)를 끊어 쓸데없는 전기를 줄인다
  const dcNess = dc && !apuConn && nTru > 0;                  // 배터리 단독이면 DC N-ESS 도 끊긴다
  const acNess = ac && !(!gen1 && !gen2 && apuConn);         // 주 발전기 둘 다 없고 APU GEN 만이면 AC N-ESS 차단
  const dcTie = nTru === 1, battOnly = batt && nTru === 0;   // TRU 하나 → DC BTC 닫힘 · 둘 다 없으면 배터리 단독
  const dcLoad = ELEC_DC_LOAD - (dc && !dcNess ? ELEC_DC_NESS : 0);
  const genA = nGen ? ELEC_AC_LOAD / nGen : 0, truA = nTru ? dcLoad / nTru : 0;
  // 배터리 — 충전 28V · 단독 방전이면 남은 몫(soc)으로 24V → 20.5V(BATT LOW 22V 미만 ≈ 43% · 약 27분 남음) · 온도 25°C(교관 BATT TEMP 고장이면 75°C)
  const soc = typeof elecBatt !== 'undefined' ? elecBatt.soc : 100;
  const bt = typeof kuhCasFltOn === 'function' && kuhCasFltOn('BATT TEMP') ? 75 : 25;
  const bat = !batt ? { a: 0, v: 25, t: bt } : nTru ? { a: 5, v: 28, t: bt } : { a: -45, v: Math.round((20.5 + 3.5 * soc / 100) * 10) / 10, t: bt };
  return { gen1, gen2, apu, gpu, apuConn, gpuConn, mainGen, ac, tru1, tru2, dc, dcNess, batt, battBus: batt || dc, nGen, genA, truA, bat,
           tie, dropL, dropR, acNess, dcTie, battOnly };
}
// 전기 계기 한계(교범 'Electrical 화면 구성(3/3)' — 시현범위 · Green · Yellow · Red · ACEMB/DCEMB → RDC → GDU)
//   bands [아래, 위, 'G'|'Y'|'R'] — 경계는 표의 부등호대로(elecLimLvl)
const ELEC_LIM = {
  genA: { lo: 0, hi: 800, bands: [[0, 350, 'G'], [350, 520, 'Y'], [520, 800, 'R']] },
  genV: { lo: 0, hi: 200, bands: [[0, 100, 'R'], [100, 108, 'Y'], [108, 118, 'G'], [118, 125, 'Y'], [125, 200, 'R']] },
  truA: { lo: 0, hi: 800, bands: [[0, 350, 'G'], [350, 750, 'Y'], [750, 800, 'R']] },
  truV: { lo: 0, hi: 60, bands: [[0, 20, 'R'], [20, 22, 'Y'], [22, 29, 'G'], [29, 32, 'Y'], [32, 60, 'R']] },
  batA: { lo: -800, hi: 800, bands: [[-800, -100, 'R'], [-100, -80, 'Y'], [-80, 80, 'G'], [80, 100, 'Y'], [100, 800, 'R']] },
  batV: { lo: 0, hi: 60, bands: [[0, 21, 'R'], [21, 22, 'Y'], [22, 33, 'G'], [33, 36, 'Y'], [36, 60, 'R']] },
  batT: { lo: -50, hi: 80, bands: [[-50, -40, 'R'], [-40, -32, 'Y'], [-32, 71, 'G'], [71, 76, 'Y'], [76, 80, 'R']] },
};
const ELEC_COL = { G: '#2ec82e', Y: '#e8d000', R: '#e02020' };
// 값의 등급 'G' · 'Y' · 'R' — 표의 부등호(GEN V 108 ≤ x ≤ 118 · BATT V 22 < x ≤ 33 · x ≤ 21 적 …)
function elecLimLvl(k, x) {
  switch (k) {
    case 'genA': return x <= 350 ? 'G' : x <= 520 ? 'Y' : 'R';
    case 'genV': return x >= 108 && x <= 118 ? 'G' : (x >= 100 && x < 108) || (x > 118 && x <= 125) ? 'Y' : 'R';
    case 'truA': return x <= 350 ? 'G' : x <= 750 ? 'Y' : 'R';
    case 'truV': return x >= 22 && x <= 29 ? 'G' : (x >= 20 && x < 22) || (x > 29 && x <= 32) ? 'Y' : 'R';
    case 'batA': return x >= -80 && x <= 80 ? 'G' : (x >= -100 && x < -80) || (x > 80 && x <= 100) ? 'Y' : 'R';
    case 'batV': return x > 22 && x <= 33 ? 'G' : (x > 21 && x <= 22) || (x > 33 && x <= 36) ? 'Y' : 'R';
    case 'batT': return x >= -32 && x <= 71 ? 'G' : (x >= -40 && x < -32) || (x > 71 && x <= 76) ? 'Y' : 'R';
  }
  return 'G';
}
// 둥근 계기(270° 호) — 값(0~1) → 바늘, 색 띠 · 그리기는 02b-gauges.js glassDial
function _sysGauge(g, cx, cy, r, frac, bands) {
  glassDial(g, cx, cy, r, { a0: Math.PI * 0.75, span: Math.PI * 1.5, ring: ['#3a4a3a', 3, true], bands, bandR: r - 6, bandW: 9,
    needles: [{ v: frac, r1: r - 10, w: 4, col: '#fff', cap: 'round' }], hub: [9, '#444'] });
}
function _sysElecPage(g) {
  const E = elecState();
  const ON = '#2ec82e', OFF = '#5a5a5a';
  // 사진(KUH MFD ELEC) 좌표로 그리고 큰 칸에 맞춰 줄인다
  g.save();
  const k = 0.535;
  g.translate(224 + 14 - 320 * k, 32 + 26 - 300 * k); g.scale(k, k);
  const ln = (pts, on) => {
    g.strokeStyle = on ? ON : OFF; g.lineWidth = 5; g.lineJoin = 'miter';
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => g.lineTo(p[0], p[1])); g.stroke();
  };
  const box = (x0, y0, x1, y1, l1, l2, on) => {
    g.fillStyle = '#000'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.strokeStyle = on ? ON : OFF; g.lineWidth = 5; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = on ? '#e8e8e8' : '#777'; g.textAlign = 'center'; g.font = _f(l2 ? 26 : 24, false);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    if (l2) { g.fillText(l1, cx, cy - 4); g.fillText(l2, cx, cy + 24); } else g.fillText(l1, cx, cy + 9);
  };
  const txt = (x, y, s, sz, col) => { g.fillStyle = col || '#fff'; g.textAlign = 'center'; g.font = _f(sz || 26, false); g.fillText(s, x, y); };
  // 배선
  ln([[496, 442], [536, 442], [536, 627]], E.gen1);
  // APU GEN · AC GPU — 원천에서 연결선까지는 버스에 붙었을 때만(주 발전기가 있으면 끊긴다)
  ln([[766, 442], [733, 442], [733, 577]], E.apuConn);
  ln([[1310, 442], [1345, 442], [1345, 577]], E.gpuConn);
  ln([[733, 577], [1345, 577]], E.tie);
  ln([[733, 577], [733, 627]], E.dropL);                   // 연결선 → AC 1
  ln([[1345, 577], [1345, 627]], E.dropR);                 // 연결선 → AC 2
  ln([[1580, 442], [1540, 442], [1540, 627]], E.gen2);
  [[438, 'DIC 1'], [634, 'ESS 1']].forEach(([x]) => ln([[x, 692], [x, 742]], E.ac));
  [[1248], [1443], [1638]].forEach(([x]) => ln([[x, 692], [x, 742]], E.ac));
  ln([[733, 692], [733, 890], [772, 890]], E.ac);
  ln([[772, 948], [733, 948], [733, 1104]], E.tru1);
  ln([[1345, 692], [1345, 890], [1306, 890]], E.ac);
  ln([[1306, 948], [1345, 948], [1345, 1104]], E.tru2);
  ln([[496, 920], [536, 920], [536, 1104]], E.batt);
  ln([[536, 1036], [573, 1036]], E.battBus);
  ln([[890, 1137], [1188, 1137]], E.dc);
  [438, 634, 1248, 1443].forEach(x => ln([[x, 1170], [x, 1220]], E.dc));
  ln([[1638, 1170], [1638, 1220]], E.dcNess);              // DC N-ESS — APU 로만 맡을 때는 끊는다
  // 버스
  box(378, 627, 890, 692, 'AC 1', 'Primary Bus', E.ac);
  box(1188, 627, 1698, 692, 'AC 2', 'Primary Bus', E.ac);
  box(378, 742, 498, 782, 'DIC 1', '', E.ac); box(573, 742, 694, 782, 'ESS 1', '', E.ac);
  box(1188, 742, 1308, 782, 'DIC 2', '', E.ac); box(1383, 742, 1503, 782, 'ESS 2', '', E.ac); box(1578, 742, 1698, 782, 'N-ESS', '', E.ac);
  box(573, 1015, 694, 1057, 'BATT BUS', '', E.battBus);
  box(378, 1104, 890, 1170, 'DC 1', 'Primary Bus', E.dc);
  box(1188, 1104, 1698, 1170, 'DC 2', 'Primary Bus', E.dc);
  box(378, 1220, 498, 1260, 'SEC 1', '', E.dc); box(573, 1220, 694, 1260, 'ESS 1', '', E.dc);
  box(1188, 1220, 1308, 1260, 'SEC 2', '', E.dc); box(1383, 1220, 1503, 1260, 'ESS 2', '', E.dc); box(1578, 1220, 1698, 1260, 'N-ESS', '', E.dcNess);
  // APU GEN · AC GPU
  const src = (x, y, s, on) => {
    g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, 62, 0, Math.PI * 2); g.fill();
    g.strokeStyle = on ? ON : OFF; g.lineWidth = 4; g.stroke();
    txt(x, y + 9, s, 26, on ? '#e8e8e8' : '#888');
  };
  src(828, 442, 'APU GEN', E.apu); src(1248, 442, 'AC GPU', E.gpu);
  // 계기 — 교범 'Electrical 화면 구성(3/3)' Limitation(ELEC_LIM): 바늘 띠는 시현범위에 녹 · 황 · 적, 숫자는 그 값의 색(꺼진 원천은 회색)
  const band = k => { const L = ELEC_LIM[k], sp = L.hi - L.lo, f = x => (x - L.lo) / sp; return L.bands.map(([a, b, c]) => [f(a), f(b), ELEC_COL[c]]); };
  const gauge = (x, y, title, k, val, lines) => {
    const L = ELEC_LIM[k];
    txt(x, y - 74, title, 26);
    _sysGauge(g, x, y, 60, clamp((val - L.lo) / (L.hi - L.lo), 0, 1), band(k));
    lines.forEach(([s, c], i) => txt(x - 6, y + 82 + i * 27, s, 30, c));
  };
  const genA = on => on ? E.genA : 0, tA = on => on ? E.truA : 0;
  const vc = (k, x, on) => on ? ELEC_COL[elecLimLvl(k, x)] : '#888';
  [[438, 'GEN 1', E.gen1], [1638, 'GEN 2', E.gen2]].forEach(([x, t, on]) => {
    const a = genA(on), v = on ? 115 : 0;
    gauge(x, 442, t, 'genA', a, [[`${Math.round(a)}A`, vc('genA', a, on)], [`${v}V`, vc('genV', v, on)]]);
  });
  [[828, 'TRU 1', E.tru1], [1248, 'TRU 2', E.tru2]].forEach(([x, t, on]) => {
    const a = tA(on), v = on ? 28 : 0;
    gauge(x, 920, t, 'truA', a, [[`${Math.round(a)}A`, vc('truA', a, on)], [`${v}V`, vc('truV', v, on)]]);
  });
  gauge(438, 920, 'BATT', 'batA', E.bat.a, [[`${E.bat.a}A`, vc('batA', E.bat.a, true)], [`${E.bat.v}V`, vc('batV', E.bat.v, true)], [`${E.bat.t.toFixed(1)}°C`, vc('batT', E.bat.t, true)]]);
  g.restore();
  try { if (typeof elecSysNote === 'function') elecSysNote(g); } catch (e) { _swallow(e); }   // 버스 타이 · 부하 차단 · 배터리(36-kuhsys.js)
}

// ── 공용 — 상부 콘솔 값 · 로터 · 바깥 기온 ──
function _sysRotor() { try { return engParams().nr > 40; } catch (e) { return true; } }
// 유압 1 · 2(psi) — 주 기어박스(MGB)에 달린 펌프라 로터가 돌 때(NR 40% 넘게 — 한 엔진 IDLE 47% 에서도) 압력이 선다.
// 정상 범위 2600 ~ 3300(녹색 띠).
// EMERG PUMP(상부 콘솔 · 전기 펌프) ON + AC 전원(주 발전기 · APU GEN · GPU)이면 로터가 돌지 않아도 #1 유압에 3020psi —
// 엔진이 꺼져 있어도 APU 를 켜고 APU GEN 을 올리면 쓸 수 있다
const HYD_NORM = [2600, 3300], HYD_EMER_PSI = 3020;
// AUTO 면 기종이 정한다 — 흰수리: 공중에서 1번 주 펌프 압력이 떨어지면 저절로(36g-kuhsys2.js 'hydEmerAuto') · 전원은 AC-ESS BUS 2
function hydEmerPump() {
  const sw = _ov('emergPump', 'AUTO');
  if (sw === 'OFF') return false;
  try { if (!elecState().ac) return false; } catch (e) { return false; }
  return sw === 'ON' || !!appHookPipe('hydEmerAuto', false);
}
function hydPsi() {
  const rot = _sysRotor(), emer = hydEmerPump();
  const h = { 1: emer ? Math.max(rot ? 2960 : 0, HYD_EMER_PSI) : (rot ? 2960 : 0), 2: rot ? 3060 : 0 };
  // 교관 CAS 고장 n HYD PUMP(36b-kuhcas.js) — 그 주 펌프 압력이 2,200psi 아래(1,500) · 1번은 비상 펌프가 받치면 그 압력
  [1, 2].forEach(n => { if (rot && typeof kuhCasFltOn === 'function' && kuhCasFltOn(n + ' HYD PUMP')) h[n] = n === 1 && emer ? HYD_EMER_PSI : 1500; });
  appHookPipe('hydPsi', h, rot, emer);                        // 흰수리 저장조 누출 · 비상 펌프 처짐(36g-kuhsys2.js)
  return typeof s92HydAdj === 'function' ? s92HydAdj(h) : h;   // S-92 유압 고장(63-s92.js · 그 기종일 때만 있다)
}
function hydNormal() { const h = hydPsi(); return [1, 2].every(n => h[n] >= HYD_NORM[0] && h[n] <= HYD_NORM[1]); }
function _sysOatC() {
  let t0 = 15;
  try { if (Number.isFinite(window._oatSurfaceC)) t0 = window._oatSurfaceC; } catch (e) { _swallow(e); }
  return Math.round(t0 - 2 * (S.alt || 0) / 1000);
}
function _sysEngSt(n) { try { return simEngSt[n]; } catch (e) { return 'FLY'; } }
// 노란 X — 값을 읽을 수 없음(엔진이 멎어 신호가 없다)
function _sysX(g, x, y) {
  g.strokeStyle = '#e8d000'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x - 6, y - 12); g.lineTo(x + 6, y); g.moveTo(x + 6, y - 12); g.lineTo(x - 6, y); g.stroke();
  g.strokeRect(x - 7, y - 13, 14, 14);
}

// ── AFCS — AP1·AP2 레인 상태와 AFCS 시험(TEST) ──
// CDU 의 AFCS 칸에서 TEST 를 누르면: 두 AP 가 함께 시험을 시작해 AP2 가 먼저 끝나고(AP2 TEST OK),
// AP1 은 C · YR · P(사이클릭 · 요/롤 · 피치) 액추에이터를 차례로 돌린 뒤 AP1 TEST OK — 잠시 뒤 처음 화면으로.
const AFCS_AP2_SEC = 3, AFCS_AP1_SEC = 7, AFCS_HOLD_SEC = 3;
let afcsTest = null;          // { t0 } — 시험 중이면
let afcsLast = '';            // 마지막 시험 결과
// P FLT TST 는 땅 위(WOW) · 유압 1 · 2 가 정상 범위(2600 ~ 3300 psi) · DC 전원이 있을 때만(엔진이 돌든 멎었든 상관없다)
// — 아니면 시험하지 않고 버튼이 다시 나온다
function afcsPfltOk() {
  if (!pwrDc()) return false;
  let wow = true;
  try { wow = fuelWow(); } catch (e) { _swallow(e); }
  return wow && hydNormal();
}
function afcsTestStart() {
  // 시험 중에 다시 누르면 중단(FLM 2.3.4)
  if (afcsTest) { afcsTest = null; afcsLast = 'P FLT TEST ABORTED'; try { if (ovhdGet('bFltTst') === 'IN') setTimeout(() => ovhdSet('bFltTst', 'OUT'), 300); } catch (e) { _swallow(e); } return; }
  if (!afcsPfltOk()) {
    afcsTest = null; afcsLast = 'P FLT TST INHIBITED';
    try { if (ovhdGet('bFltTst') === 'IN') setTimeout(() => ovhdSet('bFltTst', 'OUT'), 300); } catch (e) { _swallow(e); }
    try { sysPageSet('asys_afcs'); } catch (e) { _swallow(e); }
    return;
  }
  const pre = typeof afcsPftPre === 'function' ? afcsPftPre() : '';   // AP1 · AP2 OFF · 조종간 가운데(36-kuhsys.js)
  if (pre) {
    afcsLast = `P FLT TEST — ${pre}`;
    try { if (ovhdGet('bFltTst') === 'IN') setTimeout(() => ovhdSet('bFltTst', 'OUT'), 300); } catch (e) { _swallow(e); }
    try { sysPageSet('asys_afcs'); } catch (e) { _swallow(e); }
    return;
  }
  afcsTest = { t0: performance.now() };
  afcsLast = '';
  try { sysPageSet('asys_afcs'); } catch (e) { _swallow(e); }
}
function afcsPhase() {
  if (!afcsTest) return null;
  const t = (performance.now() - afcsTest.t0) / 1000;
  if (t >= AFCS_AP1_SEC + AFCS_HOLD_SEC) {
    afcsTest = null;
    const res = typeof afcsPftResult === 'function' ? afcsPftResult() : 'OK';   // OK · MINOR(기능 저하 운용) · MAJOR(운용 불가)
    try { if (typeof afcsPftDone === 'function') afcsPftDone(res); } catch (e) { _swallow(e); }
    afcsLast = res === 'OK' ? 'AFCS TEST OK' : res === 'MINOR' ? 'AP TEST FAILED — 기능 저하(운용 가능)' : 'AP TEST FAILED — 운용 불가';
    // 하부 콘솔 AFCAU 의 P FLT TST 버튼은 시험이 끝나면 다시 나온다
    try { if (ovhdGet('bFltTst') === 'IN') ovhdSet('bFltTst', 'OUT'); } catch (e) { _swallow(e); }
    return null;
  }
  return { t, ap2: t >= AFCS_AP2_SEC, ap1: t >= AFCS_AP1_SEC, act: Math.floor(t / 1.2) % 3 };
}
function _sysAfcsPage(g) {
  const P = afcsPhase();
  let ase = false;
  try { ase = !!aseOn; } catch (e) { _swallow(e); }
  const lane = (n, y, numX) => {
    g.strokeStyle = '#e8d000'; g.lineWidth = 2; g.strokeRect(numX - 11, y - 14, 22, 24);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = _f(13, false); g.fillText(String(n), numX, y + 4);
    const done = P && (n === 1 ? P.ap1 : P.ap2), running = P && !done;
    if (P) {
      g.font = _f(14, false); g.fillStyle = done ? '#22e022' : '#fff';
      g.fillText(`AP${n} TEST ${done ? 'OK' : 'RUNNING'}`, 610, y - 52);
    }
    const cols = [[490, 'SEMA1 OK', 'C'], [610, 'SEMA2 OK', 'YR'], [730, 'TRIM OK', 'P']];
    cols.forEach(([x, lbl, act], i) => {
      if (running) {                                   // 시험 중 — 액추에이터 칸이 붉게(차례로 밝게)
        const hot = P.act === i;
        g.fillStyle = hot ? '#ff2020' : '#c01010'; g.fillRect(x - 24, y - 26, 48, 26);
        g.fillStyle = '#fff'; g.font = _f(13, false); g.fillText(act, x, y - 8);
      } else if (!P) {
        let apOk = _ov('ap' + n, 'OUT') !== 'IN' && pwrDc();
        try { apOk = afcsAxes()['ap' + n]; } catch (e) { _swallow(e); }
        const on = ase && apOk;                          // 하부 콘솔 AFCAU 의 AP1/AP2 OFF · DC 전원이 없으면 그 레인 OFF
        g.fillStyle = on ? '#22e022' : '#e8d000'; g.font = _f(13, false); g.fillText(on ? 'ON' : 'OFF', x, y - 8);
      }
      g.fillStyle = '#fff'; g.font = _f(13, false); g.fillText(lbl, x, y + 20);
    });
    if (!P && !afcsLast) {                            // 시험을 마친 화면에서는 #1 · #2 모두 지운다
      g.fillStyle = '#e8d000'; g.textAlign = 'left'; g.font = _f(12, false);
      g.fillText('AFCS MAINTENANCE MODE', 444, y + 46);
      g.strokeStyle = '#e8d000'; g.lineWidth = 1; g.beginPath(); g.moveTo(444, y + 49); g.lineTo(612, y + 49); g.stroke();
      g.strokeRect(444, y + 54, 50, 14);
      g.strokeStyle = '#ff3030'; g.strokeRect(444, y + 70, 50, 16);
      g.fillStyle = '#fff'; g.font = _f(11, false); g.fillText('NOM DEF', 447, y + 82);
    }
  };
  lane(1, 170, 330);
  lane(2, 420, 900);
  if (!P && afcsLast) {
    const inh = /INHIBITED|P FLT TEST|FAILED/.test(afcsLast);
    g.fillStyle = inh ? SYS_AMBER : '#22e022'; g.textAlign = 'center'; g.font = _f(14); g.fillText(afcsLast, 610, 590);
    if (inh) { g.font = _f(11, false); g.fillText(/INHIBITED/.test(afcsLast) ? 'WOW · HYD PRESS NORMAL · DC POWER REQUIRED' : `P FLT TEST 결함 ${typeof afcsPft !== 'undefined' ? afcsPft.fails : 0}/5${typeof afcsPft !== 'undefined' && afcsPft.lock ? ' — AFCS 사용 불가' : ''}`, 610, 608); }
  }
}

// ── Engine — 엔진 제어기(EHC) 자료 · 기어박스 온도 ──
function _sysEnginePage(g, F) {
  const P = F.P || engParams();
  const rot = _sysRotor(), oat = _sysOatC();
  g.save();
  const k = 0.7425;
  g.translate(224 + (772 - 960 * k) / 2, 32); g.scale(k, k);
  const panel = (x0, y0, x1, y1, title) => _sysBox(g, x0, y0, x1 - x0, y1 - y0, title, '');
  const row = (x0, x1, y, lbl, val, unit, isX) => {
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = _f(15, false); g.fillText(lbl, x0 + 8, y);
    if (isX) { _sysX(g, x1 - 30, y); }
    else { g.textAlign = 'right'; g.font = _f(17); g.fillText(val, x1 - (unit ? 26 : 22), y); }
    if (unit) { g.textAlign = 'left'; g.font = _f(10, false); g.fillText(unit, x1 - 22, y); }
  };
  const eng = (n, x0, x1) => {
    const st = _sysEngSt(n), run = st !== 'OFF', e = n === 1 ? P.e1 : P.e2;
    const pcd = _ov('pcd' + n, 'FLY');
    panel(x0, 140, x1, 684, `Engine ${n}`);
    const p0 = 14.7 * Math.pow(1 - 6.87535e-6 * Math.max(0, S.alt || 0), 5.2559);
    const rows = [
      ['Anti-Ice', _ov('engAi' + n, 'OFF') === 'ON' ? 'On' : 'Off'], ['In Control', 'B'],
      ['EHC LCF 1', '0'], ['EHC LCF 2', '0'], ['EHC TT1', '0'], ['EHC Hours', String(Math.floor(sysFltSec / 3600))],
      ['LCH Health', '0'], ['T45 Margin', run ? String(Math.max(0, Math.round(appHookPipe('t45', 80 - 0.5 * e.tq, n)))) : '0'],   // 걸이 't45' — 흰수리 HIT(36k-kuhsys4.js kuhT45)
      ['ETF', '1.00', '', !run], ['T2', String(oat), '°C'], ['PS3', String(Math.round(60 + 1.2 * e.tq)), 'PSI', !run],
      ['P0', p0.toFixed(1), '', !run], ['LDS', run && e.tq > 0 ? (Math.abs(P.e1.tq - P.e2.tq) / 2).toFixed(1) : '0.0', '%'],
      ['PCD Position', pcd === 'OFF' ? 'Stop' : pcd === 'IDLE' ? 'Idle' : 'Fly'],
      ['FADEC', (() => { try { const f = fadec.e[n]; return { RUN: 'Run', OFF: 'Off', CRANK: 'Crank', IGN: 'Ignition', ABORT: 'Abort', MOTOR: 'Motoring' }[f.ph] || 'Run'; } catch (e) { return 'Run'; } })()],
    ];
    rows.forEach((r, i) => row(x0, x1, 166 + i * 25.7, r[0], r[1], r[2], r[3]));
    panel(x0 + 6, 520, x1 - 6, 680, 'Power Check');
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = _f(15, false); g.fillText('Incomplete', (x0 + x1) / 2, 546);
    [['OAT', 'ALT UNS'], ['TQ', 'T45 UNS'], ['NP', 'IAS UNS'], ['IAS', '']].forEach(([a, b], i) => {
      const yy = 556 + i * 31;
      [[a, x0 + 14], [b, x0 + 102]].forEach(([t, bx]) => {
        if (!t) return;
        g.strokeStyle = '#8a9096'; g.lineWidth = 1.2; g.strokeRect(bx, yy, 82, 22);
        g.fillStyle = '#fff'; g.font = _f(13, false); g.textAlign = 'center'; g.fillText(t, bx + 41, yy + 16);
      });
    });
  };
  eng(1, 168, 366); eng(2, 590, 789);
  const gb = (y, title, lbl, val, isX) => {
    panel(378, y, 577, y + 34, title);
    row(378, 577, y + 24, lbl, val, '°C', isX);
  };
  gb(140, 'MGB', 'RB Temp', '91', !rot);
  gb(194, 'IGB', 'Oil Temp', rot ? '68' : '0', false);
  gb(248, 'TGB', 'Oil Temp', rot ? '72' : '0', false);
  g.restore();
}

// ── Aircraft Status — 유압 · 연료(FQMS) · 화재 탐지/소화 · ADS 가열 · 기타 · 방빙 ──
// 둥근 계기(270° 호 · min~max) — 색 띠 · 눈금 · 글자 · 바늘(값이 없으면 바늘 없이) · 그리기는 02b-gauges.js glassDial
function _sysDial(g, cx, cy, r, min, max, val, bands, ticks, fmt) {
  glassDial(g, cx, cy, r, { a0: Math.PI * 0.75, span: Math.PI * 1.5, lo: min, hi: max, bands, bandW: 12, ticks, tick: [r - 6, r + 6, '#ddd', 1.5],
    lab: fmt || String, labR: r - 22, labDy: 4, font: _f(12, false), labCol: '#fff',
    needles: Number.isFinite(val) ? [{ v: val, r1: r - 4, w: 6, col: '#fff', cap: 'round' }] : [], hub: [14, '#333'] });
}
function _sysStatusPage(g, F) {
  const rot = _sysRotor(), oat = _sysOatC();
  const R = '#e02020', Y = '#e8d000', G = '#22c822';
  g.save();
  const k = 0.886;
  g.translate(224 + (772 - 802 * k) / 2, 32 + 4); g.scale(k, k);
  const panel = (x0, y0, x1, y1, title) => _sysBox(g, x0, y0, x1 - x0, y1 - y0, title, '');
  const kv = (x0, x1, y, l, v, col) => {
    g.textAlign = 'left'; g.font = _f(12, false); g.fillStyle = '#fff'; g.fillText(l, x0, y);
    g.textAlign = 'right'; g.font = _f(13); g.fillStyle = col || '#fff'; g.fillText(v, x1, y);
  };
  // 유압 1 · 2
  [[1, 0, hydPsi()[1], rot ? 91 : oat, 4.6], [2, 173, hydPsi()[2], rot ? 87 : oat, 4.4]].forEach(([n, x0, psi, tc, lit]) => {
    panel(x0 + 2, 30, x0 + 170, 668, `Hydraulic ${n}`);
    const cx = x0 + 86;
    _sysDial(g, cx, 128, 74, 0, 5000, psi, [[0, 1500, R], [1500, 2600, Y], [2600, 3300, G], [3300, 4000, Y], [4000, 5000, R]], [0, 1000, 2000, 3000, 4000]);
    g.fillStyle = '#fff'; g.textAlign = 'right'; g.font = _f(15, false); g.fillText('PSI', x0 + 160, 178); g.font = _f(24); g.fillText(String(psi), x0 + 160, 208);
    _sysDial(g, cx, 330, 74, -70, 280, tc, [[-70, -20, R], [-20, 30, Y], [30, 180, G], [180, 230, Y], [230, 280, R]], [-70, -20, 30, 80, 130, 180, 230, 280]);
    g.fillStyle = '#fff'; g.textAlign = 'right'; g.font = _f(15, false); g.fillText('°C', x0 + 160, 380); g.font = _f(24); g.fillText(String(tc), x0 + 160, 412);
    _sysDial(g, cx, 515, 74, 0, 6, lit, [[0, 1.5, R], [1.5, 3, Y], [3, 6, G]], [1, 2, 3, 4, 5, 6]);
    g.fillStyle = '#fff'; g.textAlign = 'right'; g.font = _f(15, false); g.fillText('Liters', x0 + 160, 560); g.font = _f(24); g.fillText(lit.toFixed(1), x0 + 160, 592);
    kv(x0 + 8, x0 + 164, 628, 'MRA PRESS WARN', psi < 1500 ? 'On' : 'Off', psi < 1500 ? R : null);
    kv(x0 + 8, x0 + 164, 650, n === 1 ? 'EMER PUMP' : 'TRA PRESS WARN', n === 1 ? (hydEmerPump() ? 'On' : 'Off') : (psi < 1500 ? 'On' : 'Off'), n === 1 && hydEmerPump() ? G : (n === 2 && psi < 1500 ? R : null));
  });
  // 연료(FQMS 두 계통이 같은 값 → Delta 0)
  const M = fuelMainSplit();
  panel(347, 30, 610, 334, 'Fuel');
  g.textAlign = 'left'; g.font = _f(12, false); g.fillStyle = '#fff'; g.fillText('Signal Name', 357, 60);
  g.textAlign = 'center'; g.fillText('FQMS1', 496, 56); g.fillText('(lb)', 496, 70); g.fillText('FQMS2', 545, 56); g.fillText('(lb)', 545, 70); g.fillText('Delta', 592, 60);
  const lowFt = fuelLow;   // 연료 값은 가용(지시) — 불가용 연료는 뺀다
  const frow = (y, name, v, red) => {
    const s = String(Math.round(v));
    g.textAlign = 'left'; g.font = _f(12, false); g.fillStyle = '#fff'; g.fillText(name, 357, y);
    [496, 545].forEach(x => {
      g.font = _f(13); g.textAlign = 'center';
      if (red) { const w = g.measureText(s).width + 6; g.fillStyle = R; g.fillRect(x - w / 2, y - 12, w, 15); }
      g.fillStyle = '#fff'; g.fillText(s, x, y);
    });
    g.fillStyle = '#fff'; g.fillText('0', 592, y);
  };
  [['FWD Fuel', M.fwd], ['FT1 Fuel', fuelInd('ft1'), lowFt(1)], ['FT2 Fuel', fuelInd('ft2'), lowFt(2)], ['AFT Fuel', M.aft], ['FT5 Fuel', M.f5],
   ['I-AUX Fuel', 0], ['E-AUX1 Fuel', fuelInd('auxL')], ['E-AUX2 Fuel', fuelInd('auxR')]].forEach((r, i) => frow(92 + i * 15.2, r[0], r[1], r[2]));
  frow(248, 'R-Fuel', fuelRight(), lowFt(2)); frow(263, 'L-Fuel', fuelLeft(), lowFt(1)); frow(279, 'AUX Fuel', fuelAux());
  frow(316, 'Total Fuel', fuelTotal(), fuelTotal() < FUEL_LOW_LBS[1] + FUEL_LOW_LBS[2]);
  panel(347, 341, 610, 465, '');
  g.textAlign = 'center'; g.font = _f(12, false); g.fillStyle = '#fff'; g.fillText('Left', 520, 356); g.fillText('Right', 585, 356);
  const lr = (y, name, a, b) => {
    g.textAlign = 'left'; g.font = _f(12, false); g.fillStyle = '#fff'; g.fillText(name, 357, y);
    [[a, 520], [b, 585]].forEach(([v, x]) => { g.textAlign = 'center'; g.font = _f(12); g.fillStyle = v[1] || '#fff'; g.fillText(v[0], x, y); });
  };
  const fp = [fuelPress(1), fuelPress(2)];
  const mfsov = n => fuelLine(n).msov ? ['Open'] : ['Closed', Y];
  lr(376, 'Feed PRESS', [`${fp[0]} PSI`], [`${fp[1]} PSI`]);
  lr(395, 'Filter Clog State', ['OK'], ['OK']);
  lr(414, 'Fuel PRESS Low', fuelPresLow(1) ? ['LOW', Y] : ['OK'], fuelPresLow(2) ? ['LOW', Y] : ['OK']);
  lr(433, 'FT Fuel State', lowFt(1) ? ['LOW', Y] : ['OK'], lowFt(2) ? ['LOW', Y] : ['OK']);
  lr(452, 'MFSOV State', mfsov(1), mfsov(2));
  panel(347, 472, 610, 514, '');
  const hi = (k) => fuel[k] >= FUEL_CAP[k] * FUEL_HI;      // 고수준 감지(98%) — 이송이 멈추는 자리
  kv(357, 600, 490, 'AFT (LH) Fuel High', hi('aft') ? 'High' : 'OK'); kv(357, 600, 507, 'FWD (RH) Fuel High', hi('fwd') ? 'High' : 'OK');
  panel(347, 532, 610, 668, '');

  // 하부 콘솔 FUEL 패널 — X-FEED · XFER · F5/AUX XFER
  const xf = fuelXfeedOn(), tp = fuelSys.xfer !== 0, f5 = fuelSys.f5;
  const auxv = id => { const a = _ov(id, 'AUTO'), on = auxPump[id === 'aux1Xfer' ? 1 : 2];
    return a === 'ON' || on ? ['On', '#fff'] : a === 'AUTO' ? ['Auto', '#fff'] : ['Off', Y]; };
  [['Crossfeed Valve Position', xf ? 'Open' : 'Closed', xf ? '#fff' : Y], ['Transfer Pump State', tp ? 'On' : 'Off', tp ? '#fff' : Y],
   ['F5 Transfer Pump Flow', f5 ? 'On' : 'Off', f5 ? '#fff' : Y], ['I-AUX Fuel Pump Control', 'Off', Y],
   ['E-AUX1 Fuel Pump Control', ...auxv('aux1Xfer')], ['E-AUX2 Fuel Pump Control', ...auxv('aux2Xfer')]].forEach((r, i) => kv(357, 600, 551 + i * 19, r[0], r[1], r[2]));
  // 화재 탐지 — FIRE DETECTOR 노브를 시험 자리로 돌리면 그 항목이 FIRE(붉게)
  const det = _ov('fireDet', 'OPER');
  panel(615, 30, 800, 136, 'Fire Detection');
  const fz = { ENG1: 'e1', ENG2: 'e2', APU: 'apu' }, fon = n => det === n || (typeof fireSys !== 'undefined' && !!fireSys.on[fz[n]]);
  ['ENG1', 'ENG2', 'APU', 'MGB'].forEach((n, i) => kv(625, 790, 58 + i * 20, n, fon(n) ? 'FIRE' : 'OK', fon(n) ? R : '#fff'));
  // 화재 소화 — TQS T HANDLE(ARM) · APU T-핸들 · RESERVE 스위치
  const f1 = _ov('fire1', 'UNARMED'), f2 = _ov('fire2', 'UNARMED'), res = _ov('fireExtRes', 'OFF');
  const on = (b, c) => [b ? 'On' : 'Off', b ? (c || R) : '#fff'];
  const btl = typeof fireSys !== 'undefined' ? fireSys.btl : { MAIN: true, RESERVE: true };   // 36a-fire.js — 쓴 병은 DISCHRG
  panel(615, 158, 800, 386, 'Fire Extinguishing');
  [[186, 'ENG1 CMD', on(f1 === 'ARM', Y)], [205, 'ENG2 CMD', on(f2 === 'ARM', Y)], [224, 'APU CMD', on(_ov('apuFire', 'IN') === 'PULLED', Y)],
   [279, 'MAIN DISCHRG', on(!btl.MAIN)], [299, 'RSRV DISCHRG', on(!btl.RESERVE)],
   [342, 'MAIN Switch Position', res === 'MAIN' ? ['Disch', R] : ['Off', '#fff']], [365, 'RSRV Switch Position', res === 'RESERVE' ? ['Disch', R] : ['Off', '#fff']]]
    .forEach(([y, l, v]) => kv(625, 790, y, l, v[0], v[1]));
  // ADS 가열 — PITOT HEAT 스위치
  const ph = _ov('pitotHeat', 'AUTO');
  const phv = ph === 'OFF' ? ['Off', Y] : ph === 'ON' ? ['On', '#fff'] : ['Normal', '#fff'];
  panel(615, 412, 800, 470, 'ADS Heat Status');
  kv(625, 790, 437, 'Left Pitot', phv[0], phv[1]); kv(625, 790, 457, 'Right Pitot', phv[0], phv[1]);
  panel(615, 497, 800, 546, 'Misc');
  g.textAlign = 'left'; g.font = _f(12, false); g.fillStyle = '#fff'; g.fillText('ACC PRESS', 625, 531);
  const acc = rot ? '2837' : '62';
  g.font = _f(14); const aw = g.measureText(acc).width + 6;
  if (!rot) { g.fillStyle = R; g.fillRect(760 - aw, 518, aw, 17); }
  g.fillStyle = '#fff'; g.textAlign = 'right'; g.fillText(acc, 758, 531); g.font = _f(9, false); g.textAlign = 'left'; g.fillText('PSI', 764, 531);
  panel(615, 566, 800, 668, 'Anti-Ice');
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = _f(12, false); g.fillText('CMD', 700, 588); g.fillText('State', 770, 588);
  [1, 2].forEach(n => {
    const y = 588 + n * 20, c = _ov('engAi' + n, 'OFF') === 'ON';
    g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = _f(12, false); g.fillText(`Inlet${n}`, 625, y);
    g.textAlign = 'center'; g.font = _f(12); g.fillStyle = c ? '#fff' : Y; g.fillText(c ? 'On' : 'Off', 700, y);
    g.fillStyle = '#fff'; g.fillText('OK', 770, y);
  });
  g.restore();
}

// ── CDU 의 계통 칸 — Fuel 은 연료 조정, Electrical 은 전원 상태(스위치는 UPPER 창) ──
// ── CDU Video Settings(실기 GTC 화면) — Channel(RADAR · DMM · EO/IR · HOIST) · Source · Default Settings ·
//    Brightness · Contrast · Saturation(−/+ 5%). 이 기기에 남긴다
const VIDEO_CH = ['RADAR', 'DMM', 'EO/IR', 'HOIST'], VIDEO_DEF = { ch: 'RADAR', src: 'Digital', bri: 50, con: 50, sat: 50 };
let videoCfg = Object.assign({}, VIDEO_DEF), _videoPick = false;
try { const v = lsJson('videoCfg', null); if (v) videoCfg = Object.assign(videoCfg, v); } catch (e) { _swallow(e); }
function _videoSave() { lsSetJson('videoCfg', videoCfg); }
function videoCduHtml() { return `<div class="gtc-page" id="vidc"></div>`; }
function _videoCduRender() {
  const el = document.getElementById('vidc');
  if (!el) return;
  const row = (k, lbl) => `<div class="gtc-row"><div class="gtc-rl">${lbl}<b>${videoCfg[k]}%</b></div>` +
    `<div class="gtc-pm" data-act="videoAdj" data-arg='["${k}",-5]'>−</div>` +
    `<div class="gtc-slide"><i style="width:${videoCfg[k]}%"></i><u style="left:${videoCfg[k]}%"></u></div>` +
    `<div class="gtc-pm" data-act="videoAdj" data-arg='["${k}",5]'>+</div></div>`;
  el.innerHTML = `<div class="gtc-head">${_videoPick ? 'Channel Select' : 'Video Settings'}</div>` +
    `<div class="gtc-grid three">` +
    _gtcBtn('Channel', `<div class="gtc-v">${videoCfg.ch}</div>`, 'videoChanOpen', []) +
    _gtcBtn('Source', `<div class="gtc-v">${videoCfg.src}</div>`, 'videoSrcToggle', []) +
    _gtcBtn('', '<div style="font-size:14px;color:#fff;line-height:17px">Default<br>Settings</div>', 'videoDefault', []) + `</div>` +
    `<div class="gtc-rows">${row('bri', 'Brightness')}${row('con', 'Contrast')}${row('sat', 'Saturation')}</div>` +
    (_videoPick ? `<div class="gtc-pick">${VIDEO_CH.map(c => `<div class="gtc-opt${c === videoCfg.ch ? ' sel' : ''}" data-act="videoChanSet" data-arg='["${c}"]'>${c}</div>`).join('')}</div>` : '');
}
function videoChanOpen() { _videoPick = !_videoPick; _videoCduRender(); }
function videoChanSet(c) { if (VIDEO_CH.includes(c)) videoCfg.ch = c; _videoPick = false; _videoSave(); _videoCduRender(); _videoSysRedraw(); }
function videoSrcToggle() { videoCfg.src = videoCfg.src === 'Digital' ? 'Analog' : 'Digital'; _videoSave(); _videoCduRender(); _videoSysRedraw(); }
function videoDefault() { videoCfg = Object.assign({}, VIDEO_DEF); _videoPick = false; _videoSave(); _videoCduRender(); _videoSysRedraw(); }
function videoAdj(k, d) {
  if (!(k in VIDEO_DEF) || k === 'ch' || k === 'src') return;
  videoCfg[k] = clamp(videoCfg[k] + Number(d || 0), 0, 100);
  _videoSave(); _videoCduRender(); _videoSysRedraw();
}
function _videoSysRedraw() { try { if (sysPage === 'asys_video') sysDraw(); } catch (e) { _swallow(e); } }
function sysCduHtml(id) {
  if (typeof kuhSysCdu === 'function') { const h = kuhSysCdu(id); if (h) return h; }   // RA Self Test · System Tests · Lighting Config · Maintenance(36-kuhsys.js)
  if (id === 'asys_fuel') return fuelCduHtml();
  if (id === 'asys_video') { setTimeout(_videoCduRender, 0); return videoCduHtml(); }
  if (id === 'asys_elec') return `<div id="elecc" style="padding:10px 8px;color:#cde;font-size:12px"></div>`;
  if (id === 'asys_afcs') return `<div style="padding:12px 8px;color:#cde;font-size:12px">` +
    `<div style="color:#567;font-size:10px;margin-bottom:8px">AFCS 시험 — AP1 · AP2 액추에이터(C · YR · P)를 차례로 시험합니다(약 10초). LOWER 창 AFCAU 의 <b style="color:#9ab">P FLT TST</b> 를 눌러도 됩니다.</div>` +
    `<div class="nav-btn" data-act="afcsTestStart" style="width:100%;margin-bottom:10px">AFCS TEST</div>` +
    `<div id="afcsc" style="text-align:center;font-size:15px;font-weight:bold;color:#fff;min-height:22px"></div>` +
    `<div style="color:#567;font-size:10px;margin-top:12px">SYSTEM 창(탭 'SYSTEM')에 AFCS 화면이 보입니다.</div></div>`;
  if (id === 'asys_hocas') {
    const b = (act, txt, extra) => `<div class="nav-btn" data-act="${act}" ${extra || ''} style="flex:1;min-width:0;max-width:none;width:auto;height:auto;min-height:54px;padding:8px 4px;font-size:13px;line-height:16px;text-align:center">${txt}</div>`;
    return `<div style="padding:12px 8px;color:#cde;font-size:12px">` +
      `<div style="color:#567;font-size:10px;margin:0 0 4px">가운데(중립) — 조종간·페달에서 손을 뗀 채 누릅니다</div>` +
      `<div style="display:flex;gap:6px;margin-bottom:10px">${b('hocasCenter', 'CTR<span style="font-size:10px;line-height:13px;height:auto;color:#9ab">가운데 맞춤 · 저장</span>')}` +
      `${b('hocasDefault', 'DEFAULT<span style="font-size:10px;line-height:13px;height:auto;color:#9ab">저장한 가운데 지우기</span>')}</div>` +
      `<div id="hocasc" style="font-size:12px"></div></div>`;
  }
  // Engines · Aircraft Status — SYSTEM 창과 같은 자료를 CDU 표로(0.2초마다 _engCduRefresh · _statCduRefresh)
  if (id === 'asys_eng') return `<div id="engc" style="padding:10px 8px;color:#cde;font-size:12px"></div>`;
  if (id === 'asys_status') return `<div id="statc" style="padding:10px 8px;color:#cde;font-size:12px"></div>`;
  return '';
}
function _elecCduRefresh() {
  const el = document.getElementById('elecc');
  if (!el) return;
  const E = elecState();
  const row = (k, on, v) => `<div style="display:flex;justify-content:space-between;padding:5px 4px;border-bottom:1px solid #1e2a33">` +
    `<span>${k}</span><b style="color:${on ? '#3ad13a' : '#888'}">${v}</b></div>`;
  const h = `<div style="color:#567;font-size:10px;margin-bottom:6px">전원 상태 — 스위치는 UPPER 창(GEN · APU · TRU · BATT)</div>` +
    row('GEN 1', E.gen1, E.gen1 ? `ON · ${Math.round(E.genA)}A` : 'OFF') +
    row('GEN 2', E.gen2, E.gen2 ? `ON · ${Math.round(E.genA)}A` : 'OFF') +
    row('APU GEN', E.apuConn, E.apuConn ? `ON · ${Math.round(E.genA)}A` : E.apu ? 'STBY(주 발전기 있음)' : 'OFF') +
    row('AC 1 · AC 2 BUS', E.ac, E.ac ? (E.tie ? 'ON (TIE)' : 'ON') : 'OFF') +
    row('TRU 1', E.tru1, E.tru1 ? `ON · ${Math.round(E.truA)}A` : 'OFF') +
    row('TRU 2', E.tru2, E.tru2 ? `ON · ${Math.round(E.truA)}A` : 'OFF') +
    row('DC 1 · DC 2 BUS', E.dc, E.dc ? (E.tru1 || E.tru2 ? 'ON' : 'ON (BATT)') : 'OFF') +
    row('DC N-ESS', E.dcNess, E.dcNess ? 'ON' : E.dc ? 'SHED(APU 전원)' : 'OFF') +
    row('BATT', E.batt, `${E.bat.a}A · ${E.bat.v}V`) +
    `<div style="color:#567;font-size:10px;margin-top:12px">SYSTEM 창(탭 'SYSTEM')에 Electrical 계통도가 보입니다.</div>`;
  if (el.innerHTML !== h) el.innerHTML = h;
}

// CDU Engines · Aircraft Status 칸 — SYSTEM 창(_sysEnginePage · _sysStatusPage)과 같은 값을 표로
const _CDU_G = '#3ad13a', _CDU_Y = '#ffb000', _CDU_R = '#ff4040';
function _cduRow(k, v, col) { return `<div style="display:flex;justify-content:space-between;padding:4px 4px;border-bottom:1px solid #1e2a33"><span>${k}</span><b style="color:${col || '#fff'}">${v}</b></div>`; }
function _cduHead(t) { return `<div style="color:#00cfff;font-weight:bold;font-size:11px;margin:8px 0 2px">${t}</div>`; }
function engCduRows() {
  const P = engParams(), out = [];
  [1, 2].forEach(n => {
    const e = n === 1 ? P.e1 : P.e2, st = _sysEngSt(n), pcd = _ov('pcd' + n, 'FLY');
    let ph = 'Run'; try { ph = { RUN: 'Run', OFF: 'Off', CRANK: 'Crank', IGN: 'Ignition', ABORT: 'Abort', MOTOR: 'Motoring' }[fadec.e[n].ph] || 'Run'; } catch (er) { ph = st === 'OFF' ? 'Off' : 'Run'; }
    out.push({ n, st, tq: Math.round(e.tq || 0), ng: +(e.ng || 0).toFixed(1), tgt: Math.round(e.tgt || 0), np: Math.round(e.np || 0),
      pcd: pcd === 'OFF' ? 'Stop' : pcd === 'IDLE' ? 'Idle' : 'Fly', fadec: ph, ai: _ov('engAi' + n, 'OFF') === 'ON' });
  });
  return { e: out, nr: Math.round(P.nr || 0), rot: _sysRotor(), oat: _sysOatC() };
}
function _engCduRefresh() {
  const el = document.getElementById('engc');
  if (!el) return;
  const D = engCduRows();
  let h = `<div style="color:#567;font-size:10px;margin-bottom:4px">엔진 제어기(EHC) 자료 — PCD · 연료차단 · 소화 레버는 UPPER 창 아래 TQS</div>` +
    `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">`;
  D.e.forEach(e => {
    const run = e.st !== 'OFF';
    h += `<div>${_cduHead('ENGINE ' + e.n)}` +
      _cduRow('State', e.st, run ? _CDU_G : '#888') + _cduRow('PCD', e.pcd, e.pcd === 'Fly' ? _CDU_G : _CDU_Y) + _cduRow('FADEC', e.fadec, /Abort/.test(e.fadec) ? _CDU_R : '#fff') +
      _cduRow('TQ', run ? e.tq + ' %' : '—', e.tq > 100 ? _CDU_R : null) + _cduRow('NG', run ? e.ng + ' %' : '—') + _cduRow('TGT', run ? e.tgt + ' °C' : '—') +
      _cduRow('NP', run ? e.np + ' %' : '—') + _cduRow('Anti-Ice', e.ai ? 'On' : 'Off', e.ai ? _CDU_G : '#888') +
      (KUH_HUMS && typeof kuhFlm === 'object' ? _cduRow('ETF', kuhFlm.atf.toFixed(2), kuhFlm.atf < 0.9 ? _CDU_Y : null) : '') + `</div>`;
  });
  if (KUH_HUMS && typeof kuhFlm === 'object') h += `</div><div style="display:flex;gap:6px;align-items:center;margin-top:6px"><span style="color:#567;font-size:10px;flex:1">ETF — 엔진 토크 계수(엔진 기록부 · PERF MTA 에 곱함 · 두 엔진 같은 값)</span>` +
    `<div class="item-btn" data-act="kuhAtfStep" data-arg='[-0.01]' style="width:40px;height:28px">−</div><div class="item-btn" data-act="kuhAtfStep" data-arg='[0.01]' style="width:40px;height:28px">＋</div>`;
  h += `</div>${_cduHead('ROTOR · GEARBOX')}` + _cduRow('NR', D.nr + ' %', D.nr < 90 && D.rot ? _CDU_Y : null) + _cduRow('OAT', D.oat + ' °C') +
    _cduRow('MGB · IGB · TGB', D.rot ? '91 · 68 · 72 °C' : '—') +
    `<div style="color:#567;font-size:10px;margin-top:8px">SYSTEM 창(탭 'SYSTEM')에 Engines 화면이 보입니다.</div>`;
  domSet(el, 'html', h);   // ETF 단추가 있어 — 브라우저가 바꿔 적은 innerHTML 과 견주면 박자마다 다시 써 누름을 놓친다
}
function statusCduRows() {
  const H = hydPsi(), fire = (typeof fireSys === 'object' && fireSys) ? Object.keys(fireSys.on).filter(k => fireSys.on[k]) : [];
  return { hyd1: H[1], hyd2: H[2], emer: hydEmerPump(), tot: Math.round(fuelTotal()), left: Math.round(fuelLeft()), right: Math.round(fuelRight()), aux: Math.round(fuelAux()),
    fp1: fuelPress(1), fp2: fuelPress(2), fpLow1: fuelPresLow(1), fpLow2: fuelPresLow(2), xfeed: fuelXfeedOn(), fire, low: fuelTotal() < FUEL_LOW_LBS[1] + FUEL_LOW_LBS[2] };
}
function _statCduRefresh() {
  const el = document.getElementById('statc');
  if (!el) return;
  const D = statusCduRows();
  const hc = p => p < 1500 ? _CDU_R : (p < 2600 || p > 3300) ? _CDU_Y : _CDU_G;
  const h = `<div style="color:#567;font-size:10px;margin-bottom:4px">유압 · 연료(FQMS) · 화재 탐지 — 스위치는 UPPER 창</div>` +
    _cduHead('HYDRAULIC') + _cduRow('HYD 1', D.hyd1 + ' PSI', hc(D.hyd1)) + _cduRow('HYD 2', D.hyd2 + ' PSI', hc(D.hyd2)) + _cduRow('EMER PUMP', D.emer ? 'On' : 'Off', D.emer ? _CDU_G : '#888') +
    _cduHead('FUEL') + _cduRow('Total', D.tot + ' lb', D.low ? _CDU_R : null) + _cduRow('Left · Right', `${D.left} · ${D.right} lb`) + _cduRow('AUX', D.aux + ' lb') +
    _cduRow('Feed PRESS 1 · 2', `${D.fp1} · ${D.fp2} PSI`, D.fpLow1 || D.fpLow2 ? _CDU_Y : null) + _cduRow('X-FEED', D.xfeed ? 'Open' : 'Closed', D.xfeed ? _CDU_Y : null) +
    _statCduMore() +
    _cduHead('FIRE') + _cduRow('Detect', D.fire.length ? D.fire.join(' · ') : 'Normal', D.fire.length ? _CDU_R : _CDU_G) +
    `<div style="color:#567;font-size:10px;margin-top:8px">SYSTEM 창(탭 'SYSTEM')에 Aircraft Status 화면이 보입니다.</div>`;
  if (el.innerHTML !== h) el.innerHTML = h;
}

// Aircraft Status 세부(사용자 자료 CDU 메뉴 트리 — 연료 셀 · 밸브 · 펌프 · ADS 히터 · 방빙) — 스위치 값은 UPPER 창 그대로
function _statCduMore() {
  const cell = k => Math.round(typeof fuel === 'object' && fuel ? (fuel[k] || 0) : 0);
  const sw = (k, d) => _ov(k, d), onOff = (b, c) => [b ? 'On' : 'Off', b ? (c || _CDU_G) : '#888'];
  const sov = n => sw('fuel' + n, 'OPEN') === 'OPEN', bp = n => sw('bp' + n, 'BP' + n) !== 'OFF';
  const ph = sw('pitotHeat', 'AUTO'), ai = n => sw('engAi' + n, 'OFF') === 'ON';
  const r = (k, v) => _cduRow(k, v[0], v[1]);
  return _cduHead('FUEL CELLS · VALVES · PUMPS') +
    _cduRow('Feed 1 · Feed 2', `${cell('ft1')} · ${cell('ft2')} lb`) + _cduRow('AFT · F5 · FWD', `${cell('aft')} · ${cell('f5')} · ${cell('fwd')} lb`) +
    _cduRow('I-AUX L · R', `${cell('auxL')} · ${cell('auxR')} lb`) +
    _cduRow('SOV 1 · 2', `${sov(1) ? 'Open' : 'Closed'} · ${sov(2) ? 'Open' : 'Closed'}`, sov(1) && sov(2) ? _CDU_G : _CDU_Y) +
    _cduRow('Boost Pump 1 · 2', `${bp(1) ? 'On' : 'Off'} · ${bp(2) ? 'On' : 'Off'}`, bp(1) && bp(2) ? _CDU_G : _CDU_Y) +
    _cduRow('Transfer · F5', `${sw('xferSel', 'AUTO')} · ${sw('f5Xfer', 'AUTO')}`) +
    _cduHead('ADS HEAT · ANTI-ICE') + r('Left · Right Pitot', ph === 'OFF' ? ['Off', _CDU_Y] : [ph === 'ON' ? 'On' : 'Normal', _CDU_G]) +
    r('ENG 1 Anti-Ice', onOff(ai(1))) + r('ENG 2 Anti-Ice', onOff(ai(2)));
}
// CDU HOCAS 칸 — 표시 켜짐 · 장치 · 저장한 가운데 · 지금 조종 장치 값
function _hocasCduRefresh() {
  const on = document.getElementById('hocasc-on');
  if (on) { const t = (typeof hocasOn !== 'undefined' && hocasOn) ? 'ON' : 'OFF'; if (on.textContent !== t) { on.textContent = t; on.style.color = t === 'ON' ? '#3ad13a' : '#888'; } }
  const el = document.getElementById('hocasc');
  if (!el) return;
  let p = null, saved = false, ax = null;
  try { const ps = joyPads(); p = ps.find(q => q.index === joyActiveIdx) || ps[0] || null; } catch (e) { p = null; }
  try { saved = !!(p && joyNeutralSaved(p)); } catch (e) { _swallow(e); }
  try { ax = hocasAxes(); } catch (e) { ax = null; }
  const pct = (v, a, b) => !ax ? '—' : Math.abs(v) <= HOCAS_DEAD ? '0' : (v > 0 ? a : b) + Math.round(Math.abs(v) * 100);
  const row = (k, v, col) => `<div style="display:flex;justify-content:space-between;padding:5px 4px;border-bottom:1px solid #1e2a33"><span>${k}</span><b style="color:${col || '#fff'}">${v}</b></div>`;
  const h = row('조종 장치', p ? (p.id || '').slice(0, 28) || `#${p.index}` : '없음', p ? '#fff' : '#888') +
    row('저장한 가운데', saved ? '있음(CTR)' : '없음(기본값)', saved ? '#3ad13a' : '#888') +
    row('CYC 전후 · 좌우', ax ? `${pct(ax.pitch, 'F', 'A')} · ${pct(ax.roll, 'R', 'L')}` : '—') +
    row('PEDAL', ax ? pct(ax.yaw, 'R', 'L') : '—') +
    row('COLLECTIVE', ax && ax.coll ? `${Math.round(ax.coll.tq != null ? ax.coll.tq : ax.coll.frac * 100)}%` : '—');
  if (el.innerHTML !== h) el.innerHTML = h;
}

// 창이 보일 때(applyPanels 가 부른다)
function sysShow() { sysDraw(); }
try { appRegister({ sysLayoutToggle, casAckAll, fuelAdjust, fuelSetTotal, fuelReset, sysPageSet, afcsTestStart, fuelTypeCycle, fuelEauxToggle, fuelEauxFillCycle, fuelRefuel, fuelReturnSet, videoChanOpen, videoChanSet, videoSrcToggle, videoDefault, videoAdj }); } catch (e) { _swallow(e); }
try { window.addEventListener('resize', () => { try { sysDraw(); } catch (e) { _swallow(e); } }); } catch (e) { _swallow(e); }
// 상부 콘솔 스위치가 바뀌면 곧바로 다시 그린다(발전기·TRU·배터리 → Electrical)
try { ovhdOn(() => { try { sysDraw(); } catch (e) { _swallow(e); } }); } catch (e) { _swallow(e); }

// EIS 값 — SYSTEM 창 왼쪽 띠(MFD EIS · 18-system.js)와 PFD 대체 모드 EIS(03-pfd.js drawEisRev)가 같이 쓴다
//   전기(elecState) · 유압(hydPsi)을 읽으므로 그것들이 있는 이 파일에 둔다 — 18-system.js 에 두었을 때는 이 파일을
//   받기 전에 PFD 그리기가 불러 'elecState is not defined' 가 났다(drawEisRev 는 typeof eisData 로 기다린다)
// EOP — 시동 중에는 5초 뒤부터 20초 동안 서서히 오른다(36-kuhsys.js fadecEopFrac)
function _eopOf(n, run, v) {
  try { if (typeof fadecEopFrac === 'function') { const f = fadecEopFrac(n); if (f !== null) return v * f; } } catch (e) { _swallow(e); }
  return run ? v : 0;
}
function eisData(F) {
  F = F || fuelFlow();
  const P = F.P || { e1: { tgt: 0, ng: 0 }, e2: { tgt: 0, ng: 0 }, nr: 0 };
  const run1 = P.e1.ng > 50, run2 = P.e2.ng > 50, rot = (P.nr || 0) > 50;
  let bat = { a: 0, v: 25 };
  try { bat = elecState().bat; } catch (e) { _swallow(e); }
  const hp = hydPsi();
  const D = {
    P, rot,
    eot: [run1 ? 91 : 30, run2 ? 93 : 30], eop: [_eopOf(1, run1, 68), _eopOf(2, run2, 66)], mgb: [rot ? 91 : 30, rot ? 43 : 0],
    ff: [F.f1, F.f2], fp: [fuelPress(1), fuelPress(2)], hyd: [hp[1], hp[2]],
    qty: { l: fuelLeft(), r: fuelRight(), aux: fuelAux(), tot: fuelTotal() }, bat, accp: rot ? 2837 : 0,
  };
  try { if (typeof s92EisAdj === 'function') s92EisAdj(D); } catch (e) { _swallow(e); }   // S-92 MGB 오일 · 3번 유압(63-s92.js)
  appHookRun('eisData', D);                                    // 흰수리 MGB 오일 압력(36g-kuhsys2.js)
  return D;
}
