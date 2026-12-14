'use strict';
// ═══ 66-gnss.js — 24 GPS 끊김 · RAIM(무결성) 경고 ═══
//   🧰 도구 → 🛰 GPS · RAIM(기능 찾기 'GPS') 에서 넣고 푼다 — 두 판 모두(절차 훈련에서 RNP 접근 연습)
//   RAIM  위성은 받지만 무결성을 확인할 수 없다(RAIM 불가) — 위치는 그대로 맞다. CAS 'GPS LOI'(주의)
//         접근(최종 접근 픽스 2NM 앞부터)이면 'APPR UNAVAIL — 실패접근'(경고) — RNP 접근을 이어 가지 못한다
//   LOSS  위성을 잃었다 — FMS 가 추측항법(DR)으로 위치를 셈한다. 오차가 1분에 약 0.08NM 씩 한 쪽으로 쌓이고,
//         FMS 를 CDI 로 쓰면 그만큼 코스선이 어긋나 보인다(01b-state-nav.js courseXtk) — 자동비행도 어긋난 선을 따른다.
//         CAS 'GPS FAIL' · 'FMS DR' · 오차가 그 단계의 RNP(항로 2 · 터미널 1 · 접근 0.3NM)를 넘으면 'UNABLE RNP'
//   VOR · LOC · TACAN 은 그대로 — GPS 가 끊기면 지상 항법시설로 바꿔 접근하는 연습을 한다(지도 위 내 자리는 참 위치)
const GNSS_DR_NM_MIN = 0.08, GNSS_RNP = { ENR: 2, TERM: 1, APPR: 0.3 };
const gnss = { mode: 'OK', t: 0, dir: 0, err: 0, ga: false };
function gnssSet(mode) {
  const m = mode === 'RAIM' || mode === 'LOSS' ? mode : 'OK';
  gnss.mode = m; gnss.t = 0; gnss.err = 0; gnss.ga = false;
  gnss.dir = (Math.round(((S.hdg || 0) + 90) / 10) * 10) % 360;     // 오른쪽으로 쌓이는 것으로(늘 같은 쪽 — 다시 해 보기 쉽게)
  try { fdrNote(m === 'OK' ? 'GPS 정상' : m === 'RAIM' ? 'GPS RAIM 불가(LOI)' : 'GPS 끊김 — FMS 추측항법(DR)', m === 'OK' ? '' : 'warn'); } catch (e) { _swallow(e); }
  try { _gnssRender(); } catch (e) { _swallow(e); }
}
// 비행 단계 — 마지막 지점(목적지)과 FAF 로 가린다
function gnssPhase() {
  const w = (typeof S !== 'undefined' && S.wps) || [];
  if (!w.length) return 'ENR';
  const dst = w[w.length - 1], faf = w.find(p => /FAF|^FF/i.test(String(p.role || p.ident || '')));
  const dD = distance(S.lat, S.lon, dst.lat, dst.lon);
  if (faf) { const fd = distance(faf.lat, faf.lon, dst.lat, dst.lon); if (dD <= fd + 2) return 'APPR'; }
  else if (dD <= 5) return 'APPR';
  return dD <= 30 ? 'TERM' : 'ENR';
}
function gnssRnp() { return GNSS_RNP[gnssPhase()]; }
// FMS 가 셈한 자리의 어긋남(위도 · 경도 ° — 참 위치에 더한다) · LOSS 일 때만
function gnssPosOff() {
  if (gnss.mode !== 'LOSS' || !(gnss.err > 0)) return null;
  const r = gnss.dir * D2R, n = gnss.err * Math.cos(r) / 60, e = gnss.err * Math.sin(r) / 60;
  return { dLat: n, dLon: e / Math.max(0.2, Math.cos(S.lat * D2R)) };
}
function gnssStep(dt) {
  if (gnss.mode === 'OK') return;
  const k = simRate();
  gnss.t += dt * k;
  if (gnss.mode === 'LOSS') gnss.err = GNSS_DR_NM_MIN * gnss.t / 60;
  const appr = gnssPhase() === 'APPR';
  if (appr && !gnss.ga) { gnss.ga = true; try { fdrNote(`GPS ${gnss.mode === 'RAIM' ? 'RAIM 불가' : '끊김'} — 접근 중 · 실패접근`, 'warn'); } catch (e) { _swallow(e); } }
  if (!appr) gnss.ga = false;
}
setInterval(() => { try { gnssStep(1); } catch (e) { _swallow(e); } }, 1000);
// CAS(03-pfd.js pfdMsgs 가 부른다)
function gnssCas() {
  if (gnss.mode === 'OK') return [];
  const A = '#ffb000', R = '#ff3030', out = [], ph = gnssPhase();
  if (gnss.mode === 'RAIM') out.push({ t: 'GPS LOI', c: A });
  else { out.push({ t: 'GPS FAIL', c: A }); out.push({ t: 'FMS DR', c: A }); if (gnss.err > gnssRnp()) out.push({ t: 'UNABLE RNP', c: A }); }
  if (ph === 'APPR') out.push({ t: 'APPR UNAVAIL', c: R });
  return out;
}
try { if (typeof CAS_VOICE === 'object') Object.assign(CAS_VOICE, { 'APPR UNAVAIL': ['APPROACH NOT AVAILABLE, GO AROUND', true] }); } catch (e) { _swallow(e); }
const _gnssWin = appModal('gnss-wrap', { cls: 'diag-like', attr: 'gn', onClick: k => gnssSet(k), onOpen: () => _gnssRender() });
function toggleGnss() { _gnssWin.toggle(); }
function _gnssRender() {
  const w = document.getElementById('gnss-wrap'); if (!w || w.style.display !== 'flex') return;
  const btn = (v, l) => `<button class="sim-btn ${gnss.mode === v ? 'on' : ''}" data-gn="${v}">${l}</button>`;
  const ph = gnssPhase();
  domSet(w, 'html', `<div class="set-box diag-box"><div class="set-bar"><b>🛰 GPS · RAIM</b><button class="sim-btn" data-gn="x">✕</button></div>
    <div class="set-row"><span>GPS</span><div>${btn('OK', '정상')}${btn('RAIM', 'RAIM 불가(LOI)')}${btn('LOSS', '끊김(DR)')}</div></div>
    <div class="set-row"><span>지금</span><div>${{ ENR: '항로', TERM: '터미널', APPR: '접근' }[ph]} · RNP ${gnssRnp()}NM${gnss.mode === 'LOSS' ? ` · DR 오차 ${gnss.err.toFixed(2)}NM` : ''}</div></div>
    <div class="set-note">RAIM 불가 — 위치는 맞지만 무결성을 모른다(GPS LOI). 끊김 — FMS 가 추측항법으로 1분에 약 ${GNSS_DR_NM_MIN}NM 씩 어긋난다(FMS DR · UNABLE RNP). 접근(FAF 2NM 앞부터)이면 APPR UNAVAIL — 실패접근 후 VOR · LOC · TACAN 으로 바꿔 접근합니다.</div></div>`);
}
setInterval(() => { try { _gnssRender(); } catch (e) { _swallow(e); } }, 2000);
try { appRegister({ toggleGnss, gnssSet }); } catch (e) { _swallow(e); }
try { if (typeof TOOLS !== 'undefined' && Array.isArray(TOOLS) && !TOOLS.some(t => t[1] === 'toggleGnss')) TOOLS.splice(Math.max(0, TOOLS.findIndex(t => t[1] === 'toggleNpxTable') + 1), 0, ['🛰 GPS · RAIM', 'toggleGnss']); } catch (e) { _swallow(e); }
try { if (typeof FIND_ITEMS !== 'undefined' && Array.isArray(FIND_ITEMS)) FIND_ITEMS.push(['🛰 GPS 끊김 · RAIM(LOI · 추측항법)', 'toggleGnss', 'GPS GNSS RAIM LOI 위성 끊김 고장 추측항법 DR RNP 접근']); } catch (e) { _swallow(e); }
