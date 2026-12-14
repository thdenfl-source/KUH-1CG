// ═══ 36a-fire.js — 화재 · 소화(흰수리 KUH-1CG · S-92 공통 — 같은 오버헤드 id 를 쓴다) ═══
// 교범 비상절차 '엔진 화재' 순서 그대로:
//   ① 해당 ENG FIRE T 핸들(TQS · S-92 글레어 T-HANDLE)을 당긴다 = ARM → 그 엔진 연료 차단 + 소화 ARM → 3초 안에 엔진이 저절로 멎는다
//      (36-kuhsys.js ENG_CUT_MS · 교범 5초 이내) · APU 는 APU FIRE EXTGH T 핸들(PULLED) — 같은 방식(18b-sys-cdu.js APU_CUT_MS)
//   ② 오버헤드 FIRE EXTGH 덮개를 열고 MAIN(1번 병) 또는 RESERVE(2번 병) → ARM 된 곳으로 방출
//   ③ 꺼지지 않으면 남은 병으로 한 번 더
// 병은 둘 — 한 번 쓰면 빈다(FIRE EXTG M · FIRE EXTG R 조언). ARM 된 곳이 없으면 방출되지 않고 병도 남는다.
// 불은 🎬 시나리오 → 🚨 비상절차 → 🔥 화재 · 소화(교관)에서 넣는다 — '잘 안 꺼지는 불'은 두 병이 다 들어가야 꺼진다.

const _frOv = (id, d) => { try { const v = ovhdGet(id); return v === undefined ? d : v; } catch (e) { return d; } };
const FIRE_ZONES = {
  e1: { cas: '1 ENGINE FIRE', name: 'ENG1', arm: () => _frOv('fire1', 'UNARMED') === 'ARM' },
  e2: { cas: '2 ENGINE FIRE', name: 'ENG2', arm: () => _frOv('fire2', 'UNARMED') === 'ARM' },
  apu: { cas: 'APU FIRE', name: 'APU', arm: () => _frOv('apuFire', 'IN') === 'PULLED' },
};
const FIRE_OUT_S = 3;                                   // 방출 뒤 불이 꺼지기까지(초)
const fireSys = { on: {}, need: {}, hit: {}, outT: {}, btl: { MAIN: true, RESERVE: true }, log: [] };
function _fireSay(msg, kind) {
  uiToast(msg, kind || 'warn', 3500);
  try { fdrNote(msg, kind === 'err' ? 'err' : 'warn'); } catch (e) { _swallow(e); }
  fireSys.log.push(msg); if (fireSys.log.length > 20) fireSys.log.shift();
}
function _fireRefresh() { try { firePanelRender(); } catch (e) { _swallow(e); } }
// 불 넣기 — shots: 꺼지는 데 드는 병 수(1 보통 · 2 잘 안 꺼지는 불)
function fireStart(z, shots) {
  if (!FIRE_ZONES[z]) return;
  fireSys.on[z] = true; fireSys.need[z] = clamp(+shots || 1, 1, 2); fireSys.hit[z] = 0; delete fireSys.outT[z];
  _fireSay(`${FIRE_ZONES[z].cas} — 화재 발생`, 'err');
  _fireRefresh();
}
// 모두 끄고 병을 다시 채운다(교관 · 새 비행)
function fireReset() {
  Object.keys(FIRE_ZONES).forEach(z => { fireSys.on[z] = false; fireSys.hit[z] = 0; delete fireSys.outT[z]; });
  fireSys.btl.MAIN = true; fireSys.btl.RESERVE = true;
  _fireRefresh();
}
function fireArmed() { return Object.keys(FIRE_ZONES).filter(z => FIRE_ZONES[z].arm()); }
// 방출 — which: 'MAIN' | 'RESERVE'
function fireDischarge(which) {
  if (!(which in fireSys.btl)) return false;
  if (!fireSys.btl[which]) { _fireSay(`FIRE EXTGH ${which} — 병이 비어 있습니다`); return false; }
  const zs = fireArmed();
  if (!zs.length) { _fireSay(`FIRE EXTGH ${which} — ARM 된 곳이 없어 방출되지 않았습니다(T 핸들을 먼저 당기십시오)`); return false; }
  fireSys.btl[which] = false;
  const hitZ = zs.filter(z => fireSys.on[z]);
  hitZ.forEach(z => { fireSys.hit[z] = (fireSys.hit[z] || 0) + 1; if (fireSys.hit[z] >= fireSys.need[z]) fireSys.outT[z] = FIRE_OUT_S; });
  _fireSay(`FIRE EXTGH ${which} 방출 → ${zs.map(z => FIRE_ZONES[z].name).join(' · ')}` +
    (hitZ.length && hitZ.some(z => fireSys.hit[z] < fireSys.need[z]) ? ' — 불이 아직 꺼지지 않을 수 있습니다' : ''), 'warn');
  _fireRefresh();
  return true;
}
function fireStep(dt) {
  let ch = false;
  Object.keys(fireSys.outT).forEach(z => {
    fireSys.outT[z] -= dt;
    if (fireSys.outT[z] <= 0) { delete fireSys.outT[z]; if (fireSys.on[z]) { fireSys.on[z] = false; ch = true; _fireSay(`${FIRE_ZONES[z].cas} — 꺼졌습니다`, 'ok'); } }
  });
  // 남은 병이 없고 불이 남아 있으면 한 번만 알린다
  if (!fireSys.btl.MAIN && !fireSys.btl.RESERVE && Object.keys(FIRE_ZONES).some(z => fireSys.on[z] && !(z in fireSys.outT)) && !fireSys._noBtl) {
    fireSys._noBtl = true; _fireSay('소화기 두 병을 다 썼는데 불이 남아 있습니다 — 즉시 착륙(LAND IMMEDIATELY)', 'err');
  }
  if (fireSys.btl.MAIN || fireSys.btl.RESERVE) fireSys._noBtl = false;
  if (ch) _fireRefresh();
}
// CAS(03-pfd.js pfdMsgs) — n ENGINE FIRE · APU FIRE(경고) · FIRE EXTG M/R(조언 — 병을 썼다)
function fireCas() {
  const out = [];
  Object.keys(FIRE_ZONES).forEach(z => { if (fireSys.on[z]) out.push({ t: FIRE_ZONES[z].cas, c: '#ff3030' }); });
  const G = typeof PFD_MSG_GREEN !== 'undefined' ? PFD_MSG_GREEN : '#22e022';
  if (!fireSys.btl.MAIN) out.push({ t: 'FIRE EXTG M', c: G });
  if (!fireSys.btl.RESERVE) out.push({ t: 'FIRE EXTG R', c: G });
  return out;
}
// 오버헤드 FIRE EXTGH — MAIN · RESERVE 로 옮기는 순간 그 병이 나간다(가운데 OFF 는 아무 일 없음)
try { ovhdOn((id, v) => { if (id === 'fireExtRes' && (v === 'MAIN' || v === 'RESERVE')) fireDischarge(v); }); } catch (e) { _swallow(e); }
setInterval(() => { try { fireStep(0.1); } catch (e) { _swallow(e); } }, 100);

// ── 🔥 화재 패널(🎬 시나리오 → 🚨 비상절차) — 교관이 불을 넣고 · 병을 채운다 ──
const _fireWin = appModal('fire-wrap', {
  cls: 'diag-like', attr: 'fr',
  onClick(v) {
    const [k, z, n] = v.split(':');
    if (k === 'start') fireStart(z, +n);
    else if (k === 'reset') fireReset();
    firePanelRender();
  },
  onOpen: () => firePanelRender(),
});
function toggleFirePanel() { _fireWin.toggle(); }
function firePanelRender() {
  const w = document.getElementById('fire-wrap'); if (!w || w.style.display !== 'flex') return;
  const row = (a, b) => `<div class="set-row"><span>${a}</span><div>${b}</div></div>`;
  const btn = (v, l, on) => `<button class="sim-btn ${on ? 'on' : ''}" data-fr="${v}">${l}</button>`;
  const st = z => fireSys.on[z] ? `<b class="bad">불${z in fireSys.outT ? ' — 꺼지는 중' : ''}</b>` : '<b class="ok">정상</b>';
  const arm = z => FIRE_ZONES[z].arm() ? ' · <b class="warn">ARM</b>' : '';
  w.innerHTML = `<div class="set-box diag-box"><div class="set-bar"><b>🔥 화재 · 소화</b><button class="sim-btn" data-fr="x">✕</button></div>
    ${Object.keys(FIRE_ZONES).map(z => row(FIRE_ZONES[z].name, `${st(z)}${arm(z)} ` + btn(`start:${z}:1`, '불 넣기', false) + btn(`start:${z}:2`, '잘 안 꺼지는 불(2병)', false))).join('')}
    ${row('소화기 병', `MAIN <b class="${fireSys.btl.MAIN ? 'ok' : 'bad'}">${fireSys.btl.MAIN ? '참' : '빔'}</b> · RESERVE <b class="${fireSys.btl.RESERVE ? 'ok' : 'bad'}">${fireSys.btl.RESERVE ? '참' : '빔'}</b> ` + btn('reset', '모두 끄고 병 채우기', false))}
    <div class="set-note">조작: ① 해당 ENG FIRE T 핸들 당김(ARM — 그 엔진 연료 차단 · 5초 안에 엔진 자동 정지) · APU 는 APU FIRE EXTGH T 핸들 당김(APU 연료 차단 · ARM — 5초 안에 APU 자동 정지) ② 오버헤드 FIRE EXTGH 덮개 열고 MAIN 또는 RESERVE → ARM 된 곳으로 방출 ③ 꺼지지 않으면 남은 병.
    ARM 된 곳이 없으면 방출되지 않습니다.</div></div>`;
}
try { appRegister({ toggleFirePanel, fireStart, fireReset, fireDischarge }); } catch (e) { _swallow(e); }
// 🎬 시나리오 창 🚨 비상절차(교관) 줄 — 불이 난 곳 수를 함께 보인다
SCN_EMG.push(['🔥 화재 · 소화', 'toggleFirePanel', () => { const n = Object.values(fireSys.on).filter(Boolean).length; return n ? `불 ${n}곳` : ''; }]);
