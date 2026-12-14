'use strict';
// ══════════════════════════════════════════════════════
// 67-offline.js — 오프라인 첫 안내(묶음 6 · 27)
//   처음 쓰는 기기에서 한 번 — 인터넷 없이 무엇이 되고 무엇이 안 되는지, 지금 이 기기에 무엇이 받아져 있는지 알려 준다
//     · 앱 파일(서비스 워커 캐시 — 34-infra.js offlineCheck) · 위성 지도 · 3D 지형(🗺 지도 미리 받기 — tileAreas)
//     · 인터넷이 있어야 하는 것(실시간 기상 · 일반 지도(OSM) · TEAM WORK(🌐 같은 하늘) · 기기 분리 · 미러 · 차트 갱신 · 공용 포인트)
//   시작 안내(help-overlay)가 닫힌 뒤에 띄운다(닫히는 일을 지켜본다 — 전에는 5초마다 물었다) · 인터넷이 끊기는 순간에 아직 안 봤으면 그때
//   끊긴 채 받아 둔 지도 지역 밖으로 나가면 알린다(offlineAreaCheck)
//   다시 보기: 🧰 도구 → 📴 오프라인 안내 · 기능 찾기 · 🩺 진단 기록
// ══════════════════════════════════════════════════════
const OFFN_KEY = 'offlineNoteSeen';
const OFFN_NEED_NET = [
  ['☁ 실시간 기상', 'METAR · TAF · 레이더 비 · Windy'],
  ['🗺 일반 지도(OSM)', '받아 둘 수 없습니다 — 위성 지도는 미리 받기로'],
  ['👥 TEAM WORK(🌐 같은 하늘 · ✈ 협동 비행) · 📱 기기 분리 · 미러', '기기끼리 잇는 기능 — 🛰 인터넷 중계'],
  ['📄 차트 · NOTAM 갱신', '받아 둔 차트는 그대로 열립니다'],
  ['📍 공용 포인트 · CCTV', ''],
];
function offlineNoteSeen() { return lsGet(OFFN_KEY, null) === '1'; }
async function offlineNoteState() {
  const app = await offlineCheck();
  const areas = tileAreas();
  return { app, areas, appOk: !!app.cache && !app.missing.length, mapOk: areas.some(a => a.at), online: navigator.onLine !== false };
}
async function _offnRender() {
  const w = document.getElementById('offn-wrap'); if (!w) return null;
  const st = await offlineNoteState();
  const yes = (ok, a, b) => `<b class="${ok ? 'ok' : 'warn'}">${ok ? '✔' : '△'}</b> ${ok ? a : b}`;
  const appTxt = st.app.cache ? (st.appOk ? `준비됨(${st.app.total}개)` : `${st.app.total - st.app.missing.length}/${st.app.total} — ${st.app.missing.length}개 아직`) : '아직 받지 않음';
  const got = st.areas.filter(a => a.at);
  const mapTxt = got.length ? `${got.length}곳(${got.slice(0, 3).map(a => escHtml(a.name)).join(' · ')}${got.length > 3 ? ' …' : ''})` : '받아 둔 지역 없음 — 인터넷이 끊기면 위성 · 3D 지도가 비어 보입니다';
  w.innerHTML = `<div class="set-box"><div class="set-bar"><b>📴 인터넷 없이 쓸 때</b><button class="sim-btn" data-offn="x">✕</button></div>
    <div class="set-note">${st.online ? '지금은 인터넷이 연결돼 있습니다.' : '<b class="warn">지금 인터넷이 끊겨 있습니다.</b>'} 비행 · 계기 · 조종석 · 시나리오 · 저장 비행은 인터넷 없이도 돕니다.</div>
    <div class="set-row"><span>앱 파일</span><div>${yes(st.appOk, appTxt, appTxt)} ${st.appOk ? '' : '<button class="sim-btn" data-offn="app">지금 모두 받아 두기</button>'}</div></div>
    <div class="set-row"><span>위성 지도 · 3D 지형</span><div>${yes(!!got.length, mapTxt, mapTxt)} <button class="sim-btn" data-offn="map">🗺 지도 미리 받기</button></div></div>
    <div class="set-row"><span>인터넷이 있어야</span><div class="offn-need">${OFFN_NEED_NET.map(([a, b]) => `<div>${a}${b ? ` <i>${b}</i>` : ''}</div>`).join('')}</div></div>
    <div class="set-row"><span></span><div><button class="sim-btn" data-offn="ok">알겠습니다</button></div></div>
    <div class="set-note">다시 보기 — 🧰 도구 → 📴 오프라인 안내</div></div>`;
  return st;
}
const _offnWin = appModal('offn-wrap', {
  attr: 'offn',
  onClick(k, b) {
    if (k === 'ok') _offnWin.close();
    else if (k === 'map') { _offnWin.close(); try { toggleTilePrep(); } catch (er) { _swallow(er); } }
    else if (k === 'app') {
      b.disabled = true; b.textContent = '받는 중…';
      offlinePrepare().then(r => { uiToast(r.missing.length ? `${r.missing.length}개를 받지 못했습니다(인터넷 확인)` : '앱 파일 준비 완료 — 인터넷 없이도 열립니다'); _offnRender(); });
    }
  },
  onClose: () => offlineNoteMark(),   // 닫으면 본 것으로(✕ · 알겠습니다 · 배경 · Esc · 지도 미리 받기 · 단추)
});
function toggleOfflineNote(force) {
  if (force !== true && _offnWin.isOpen()) return _offnWin.close();
  _offnWin.open();
  return _offnRender();
}
function offlineNoteMark() { lsSet(OFFN_KEY, '1'); }
// 처음 한 번 — 시작 안내가 닫혀 있고 다른 창이 없을 때. 자동 검사(webdriver)에서는 저절로 띄우지 않는다
function offlineNoteAuto(now) {
  if (offlineNoteSeen() || (navigator.webdriver && now !== true)) return false;
  const help = document.getElementById('help-overlay');
  if (help && getComputedStyle(help).display !== 'none') return false;
  toggleOfflineNote(true); return true;
}
// 받아 둔 지역(🗺 지도 미리 받기 — 34-infra.js tileAreas: 가운데 · 반경 NM · 받은 날 at) 안인가 — 받은 곳만 센다
function offlineAreaAt(lat = S.lat, lon = S.lon) {
  const got = tileAreas().filter(a => a.at && Number.isFinite(+a.lat) && Number.isFinite(+a.lon));
  let best = null;
  for (const a of got) {
    const d = distance(lat, lon, +a.lat, +a.lon);
    if (d <= (+a.nm || 0) && (!best || d < best.d)) best = { name: a.name, d };
  }
  return { got: got.length, inside: best };
}
// 인터넷이 끊긴 채 받아 둔 지역 밖으로 나가면 한 번 알린다(다시 들어갔다 나가면 또) — 묶음 5 · 25
const _offArea = { out: false };
function _offAreaMsg(A) {   // 받아 둔 지역 밖일 때의 한 줄(지역 밖으로 나갈 때 · 끊기는 순간 함께 쓴다)
  return A.got ? '받아 둔 지도 지역 밖입니다 — 위성 · 3D 지도가 비어 보일 수 있습니다(📴 오프라인 안내)' : '받아 둔 지도가 없어 위성 · 3D 지도가 비어 보일 수 있습니다 — 📴 오프라인 안내';
}
function offlineAreaCheck() {
  if (navigator.onLine !== false) { _offArea.out = false; return null; }
  const A = offlineAreaAt();
  const out = !A.inside;
  if (out && !_offArea.out) {
    uiToast(_offAreaMsg(A), 'warn', 5000);
    try { fdrNote('오프라인 — 받아 둔 지도 지역 밖', 'warn'); } catch (e) { _swallow(e); }
  }
  _offArea.out = out;
  return A;
}
// 처음 안내 — 5초마다 묻던 것을 일(이벤트)로: 시작 안내(help-overlay)가 닫히는 순간 · 화면을 다 읽은 뒤 한 번 · 끊기는 순간 (묶음 5 · 26)
const _offnWatch = { obs: null, done: false };
function _offnTry() {
  if (_offnWatch.done) return true;
  try { if (offlineNoteSeen() || offlineNoteAuto()) { _offnWatch.done = true; if (_offnWatch.obs) { _offnWatch.obs.disconnect(); _offnWatch.obs = null; } } } catch (e) { _swallow(e); }
  return _offnWatch.done;
}
(function offlineNoteWatch() {
  const watchHelp = () => {
    const h = document.getElementById('help-overlay');
    if (!h || _offnWatch.obs || _offnTry()) return;
    _offnWatch.obs = new MutationObserver(() => { if (getComputedStyle(h).display === 'none') _offnTry(); });
    _offnWatch.obs.observe(h, { attributes: true, attributeFilter: ['style', 'class'] });
  };
  if (document.readyState === 'complete') setTimeout(() => { _offnTry(); watchHelp(); }, 1500);
  else window.addEventListener('load', () => setTimeout(() => { _offnTry(); watchHelp(); }, 1500), { once: true });
  // 인터넷이 끊기는 순간 — 알림은 여기 하나(단순화 5 — 34-infra · 53 도 저마다 띄웠다):
  //   아직 안내를 안 봤으면 안내 창이 곧 알림 · 봤으면 한 줄(받아 둔 지역 밖이면 그 말로)
  window.addEventListener('offline', () => {
    try {
      if (!offlineNoteSeen() && !navigator.webdriver) { toggleOfflineNote(true); return; }
      const A = offlineAreaAt(); _offArea.out = !A.inside;   // (navigator.onLine 이 아직 참이어도 — 이 일이 곧 끊김이다)
      uiToast('인터넷이 끊겼습니다 — ' + (A.inside ? `받아 둔 지도(${A.inside.name}) · 자료로 계속합니다` : _offAreaMsg(A)), 'warn', 5000);
      if (!A.inside) fdrNote('오프라인 — 받아 둔 지도 지역 밖', 'warn');
    } catch (e) { _swallow(e); }
  });
  window.addEventListener('online', () => { _offArea.out = false; uiToast('인터넷에 다시 이어졌습니다', 'ok', 3000); });
  // 끊긴 동안만 — 10초마다 지역 밖으로 나갔는지(인터넷이 있으면 바로 돌아간다)
  setInterval(() => { try { if (navigator.onLine === false) offlineAreaCheck(); } catch (e) { _swallow(e); } }, 10000);
})();
try { appRegister({ toggleOfflineNote }); } catch (e) { _swallow(e); }
try { if (typeof TOOLS !== 'undefined') { const i = TOOLS.findIndex(t => t[1] === 'toggleTilePrep'); TOOLS.splice(i < 0 ? TOOLS.length : i + 1, 0, ['📴 오프라인 안내', 'toggleOfflineNote']); } } catch (e) { _swallow(e); }
try { if (typeof FIND_ITEMS !== 'undefined') FIND_ITEMS.push(['📴 오프라인 안내', 'toggleOfflineNote', '오프라인 인터넷 없이 끊김 캐시 지도 받기 처음']); } catch (e) { _swallow(e); }
