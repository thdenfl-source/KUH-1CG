'use strict';
// ══════════════════════════════════════════════════════
// 디자인 B — ⑤ 야간 조명 · ⑥ 경고 위계 · ⑨ 로딩 · 연결 상태 안내 (꾸밈은 00-style.js '디자인 B' · 알림은 00-ui.js uiToast)
//   ⑤ 야간 모드(CDU 설정 '야간 모드' — 09-cdu.js nightMode)를 지도 · PFD · CDU 만이 아니라 콘솔 · 오버헤드 · 계통 화면 ·
//      팬더/Bell/CN-235 판 · ARC-210 까지 한 번에 어둡게 · NVG(29-env.js env.nvg)를 쓰면 계기 화면을 녹색 NVG 호환 조명으로
//   ⑥ 빨강(err) 알림 — 짧은 경고음 두 번(소리를 켜 두었을 때 · 16-sound.js 의 소리 장치 · 음량)
//   ⑨ 3D 지도 · EO/IR 지도가 아직 그림을 받는 중이면 '불러오는 중' 표 · 인터넷이 끊기면 '오프라인' 표(저장된 지도만)
// ══════════════════════════════════════════════════════
// ⑥ 경고음 — 880Hz 0.12초 두 번
let _uiBeepT = 0;
function uiAlertBeep() {
  if (typeof sndOn === 'undefined' || !sndOn || typeof _snd === 'undefined' || !_snd || !_snd.ctx) return false;
  const now = performance.now(); if (now - _uiBeepT < 1500) return false; _uiBeepT = now;
  return appBeep([[880, 0, 0.12], [880, 0.22, 0.12]], { ac: _snd.ctx, type: 'square', vol: 0.18 * (typeof sndVolGain === 'function' ? sndVolGain() : 1), ramp: 0.002 });
}
// ⑤ NVG 호환 조명 — 야간 모드 + NVG 를 쓰면 body.nvg-light
function dzLightSync() {
  let nvg = false; try { nvg = typeof env !== 'undefined' && !!env.nvg; } catch (e) { _swallow(e); }
  const night = document.body.classList.contains('night-mode');
  document.body.classList.toggle('nvg-light', night && nvg);
}
// ⑨ 로딩 · 오프라인 표 — 그 지도 칸 위에 작게
function _dzBadge(host, id, txt, on) {
  if (!host) return;
  let b = host.querySelector(':scope > .dz-badge[data-id="' + id + '"]');
  if (!on) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.className = 'dz-badge'; b.dataset.id = id; b.setAttribute('role', 'status'); b.innerHTML = '<i></i><span></span>'; host.appendChild(b); }
  const s = b.querySelector('span'); if (s.textContent !== txt) s.textContent = txt;
  b.classList.toggle('dz-off', id === 'off');
}
const _dzLoadT = {};
// 화면에 빈 곳이 보이는가 — 눈에 보이는 위성 사진 타일이 덜 받혔을 때만 '불러오는 중'.
//   조종석(Cockpit Mode)은 카메라가 늘 움직이고 발밑 지형을 더 자세한 단계로 계속 받아(지도 전체 areTilesLoaded 가 거의 늘 거짓)
//   그림에 빈 곳이 없어도 표가 계속 떠 있었다 — 지형은 윗 단계로 메워져 비지 않으므로 보지 않는다.
//   위성 사진 칸이 없는 지도(EO/IR 등)는 예전처럼 지도 전체로 본다
function dzMapBusy(map) {
  if (!map.style || !map.style._loaded) return true;   // 스타일(칸 목록)도 아직 — 처음 여는 중
  const tms = map.style.tileManagers || map.style.sourceCaches || {}, sat = tms.satellite;
  if (sat && typeof sat.areTilesLoaded === 'function') return !sat.areTilesLoaded();
  return !map.loaded() || (typeof map.areTilesLoaded === 'function' && !map.areTilesLoaded());
}
function dzLoadingSync() {
  const off = typeof navigator !== 'undefined' && navigator.onLine === false;
  const one = (host, map, key, name) => {
    if (!host) return;
    let busy = false;
    try { busy = !!map && dzMapBusy(map); } catch (e) { busy = false; }
    // 잠깐 받는 것(1.5초 아래)은 띄우지 않는다 — 깜박이지 않게
    const now = performance.now(); if (busy) { if (!_dzLoadT[key]) _dzLoadT[key] = now; } else _dzLoadT[key] = 0;
    const show = busy && now - _dzLoadT[key] > 1500 && host.getClientRects().length > 0;
    _dzBadge(host, 'load', `${name} 불러오는 중…`, show && !off);
    _dzBadge(host, 'off', '오프라인 — 저장된 지도만', off && host.getClientRects().length > 0);
  };
  try { one(document.getElementById('map3d'), typeof _ml3d !== 'undefined' ? _ml3d : null, '3d', '🛰 지형 · 위성 지도'); } catch (e) { _swallow(e); }
  try { if (typeof _eoMap !== 'undefined' && _eoMap) one(_eoMap.getContainer().parentElement, _eoMap, 'eo', '📷 EO/IR 영상'); } catch (e) { _swallow(e); }
}
// 단순화 5 — 늘 돌던 0.5초 타이머를 걷었다: 조명은 야간 모드 · 환경(NVG)이 바뀔 때만(09-cdu applyNightMode · 29-env envApply 가 'lightSync' 를 부른다) ·
//   '불러오는 중' 표는 그림 박자(2Hz — 탭이 숨으면 쉰다) · 끊김 알림은 67-offline.js 하나(표만 여기서 바로 고친다)
appHook('lightSync', dzLightSync); dzLightSync();
frameOn('dzLoad', dzLoadingSync, 2);
['online', 'offline'].forEach(ev => window.addEventListener(ev, () => { try { dzLoadingSync(); } catch (e) { _swallow(e); } }));
