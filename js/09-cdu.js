// ─────────────────────────────────────────────────────────────
// 09-cdu.js — CDU (세션 복원 · 액션 위임) — 화면들은 09b-cdu-screens.js · 출발 공항은 09a-start.js
// index.html 에서 분리한 조각. 클래식 스크립트라 전역 스코프를 공유하므로
// 로드 순서가 곧 실행 순서다. 순서를 바꾸면 동작이 달라진다.
// ─────────────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
//  세션 상태 지속/복원 — 화면 꺼짐·앱 전환으로 탭이 자동 리로드돼도
//  마지막 상태를 그대로 복원한다. (모바일 브라우저는 백그라운드에서 JS를
//  계속 돌릴 수 없으므로, "리로드 후 즉시 복원"으로 연속성을 확보)
//  ⟳ 새로고침 버튼(hardReload)만 세션을 지워 초기 상태로 시작한다.
// ═══════════════════════════════════════════════════════════════
const SESSION_KEY = 'flightSession';
const SESSION_TTL = 6 * 3600 * 1000;   // 6시간 이내 스냅샷만 복원

function saveSession() {
  try {
    const snap = {
      v: 1, ts: Date.now(),
      s: { lat:S.lat, lon:S.lon, hdg:S.hdg, spd:S.spd, alt:S.alt, pit:S.pit, bnk:S.bnk,
           crs:S.crs, vs:S.vs, running:S.running, wps:S.wps, awp:S.awp, fwp:S.fwp },
      gps: gpsMode,
      fcp: { selSpd, selAlt, selCrht, selVS, selHdg, hdgSelOn, altHoldOn, crhtOn, gspdOn, rollApOn, bankTarget,
             gspdActLat, gspdActFwd, gspdRefLat, gspdRefFwd, gspdCoasting, hdgRef, dgErr },
      nav: { obsOn, navSrc, navRadios, vorObsCrs },
      view: { mapHdgUp, followMode, leftSel, midSel, rightSel, tripleMode },
    };
    lsSetJson(SESSION_KEY, snap);
  } catch(e) { _swallow(e); }
}

function restoreSession() {
  let snap = null;
  snap = lsJson(SESSION_KEY, null);
  if (!snap || snap.v !== 1 || (Date.now() - snap.ts) > SESSION_TTL) return false;
  try {
    const s = snap.s || {};
    Object.assign(S, {
      lat:s.lat, lon:s.lon, hdg:s.hdg, spd:s.spd, alt:s.alt, pit:s.pit, bnk:s.bnk,
      crs:s.crs, vs:s.vs, running:!!s.running, lastT:null,
      wps:Array.isArray(s.wps)?s.wps:[], awp:s.awp??-1, fwp:s.fwp??-1,
    });
    const f = snap.fcp || {};
    if (f.selSpd!=null) selSpd=f.selSpd; if (f.selAlt!=null) selAlt=f.selAlt;
    if (f.selCrht!=null) selCrht=f.selCrht; if (f.selVS!=null) selVS=f.selVS; if (f.selHdg!=null) selHdg=f.selHdg; if (f.hdgSelOn!=null) hdgSelOn=f.hdgSelOn;
    altHoldOn=!!f.altHoldOn; crhtOn=!!f.crhtOn; gspdOn=!!f.gspdOn; rollApOn=f.rollApOn!==false;
    bankTarget=f.bankTarget||0;
    gspdActLat=f.gspdActLat||0; gspdActFwd=f.gspdActFwd||0;
    gspdRefLat=(f.gspdRefLat===undefined?null:f.gspdRefLat); gspdRefFwd=(f.gspdRefFwd===undefined?null:f.gspdRefFwd);
    gspdCoasting=!!f.gspdCoasting;
    hdgRef = f.hdgRef === 'DG' ? 'DG' : 'MG'; dgErr = hdgRef === 'DG' ? (+f.dgErr || 0) : 0;
    const n = snap.nav || {};
    obsOn=!!n.obsOn; navSrc=n.navSrc||'FMS'; vorObsCrs=n.vorObsCrs??360;
    if (n.navRadios) { try { ['NAV1','NAV2'].forEach(k => { if (n.navRadios[k]) navRadios[k] = Object.assign({}, navRadios[k], n.navRadios[k]); }); } catch(e) { _swallow(e); } }
    const v = snap.view || {};
    mapHdgUp=!!v.mapHdgUp; followMode=!!v.followMode;
    if (v.leftSel) leftSel='pfd'; if (v.midSel) midSel=v.midSel; if (v.rightSel) rightSel=v.rightSel;
    if (v.tripleMode != null) tripleMode = !!v.tripleMode;
    // 재적용
    try { updateFlyBtns(); } catch(e) { _swallow(e); }
    try { updateHoverBtns(); } catch(e) { _swallow(e); }
    try { updateCrsButtons(); } catch(e) { _swallow(e); }
    try { setNavSrc(navSrc); } catch(e) { _swallow(e); }
    try { applyPanels(); } catch(e) { _swallow(e); }
    try { updateWpMarkers(); fpRender(); updateNav(); } catch(e) { _swallow(e); }
    try { updateAcOnMap(); leafMap.setView([S.lat, S.lon]); } catch(e) { _swallow(e); }
    return true;
  } catch(e) { return false; }
}

// ── 야간 모드 ──
let nightMode = false;
nightMode = lsGet('nightMode', null) === '1';
function applyNightMode() { document.body.classList.toggle('night-mode', nightMode); appHookRun('lightSync'); }   // 53 — NVG 호환 조명
function toggleNightMode() {
  nightMode = !nightMode;
  lsSet('nightMode', nightMode ? '1' : '0');
  applyNightMode();
  appHookRun('settingsChanged');   // 54-design-c — 열린 설정 창을 다시 그린다
}

// ── 근처 공항 자동 METAR → OAT/QNH 자동 반영 ──
let autoMetarOn = true, _autoMetarLast = 0;
autoMetarOn = lsGet('autoMetarOn', null) !== '0';
function _nearestAirport() {
  let best = null, bd = Infinity;
  (WX_AIRPORTS || []).forEach(a => {
    const d = distance(S.lat, S.lon, a.lat, a.lon);
    if (d < bd) { bd = d; best = a; }
  });
  return best ? { a: best, d: bd } : null;
}
async function _autoMetarTick(force) {
  if (!autoMetarOn) return;
  if (!force && !(gpsMode || S.running)) return;   // 실제 비행/시뮬 중에만(시작 자리를 고를 때는 곧바로 — 아래)
  if (Date.now() - _autoMetarLast < 5 * 60 * 1000) return;   // 5분 스로틀
  const q = metarNearest(METAR_NEAR_NM, 6000);     // 60NM 넘으면 생략
  if (!q) return;
  _autoMetarLast = Date.now();
  const m = await q;
  if (m.raw) metarApply(metarParse(m.raw), m.icao);   // _oatSurfaceC · 실제 기압(QNH) · BARO(조종사가 안 돌렸으면) 자동 갱신
}
setInterval(() => { _autoMetarTick().catch(_swallow); }, 30000);
// 공항 · 시작 자리를 고르면 곧바로 가까운 공항 METAR 를 받아 BARO 를 그 QNH 로 — 활주로 위 고도계 = 그 공항 표고
appHook('startStateApply', () => { _autoMetarLast = 0; _autoMetarTick(true).catch(_swallow); });

// ── PWA 설치 — 안드로이드 크롬은 브라우저 설치 창 · 아이폰/아이패드(설치 창이 없다)는 61-admin.js 홈 화면 안내 하나로(단순화 5)
//   (지도 미리 받기는 🗺 지도 미리 받기 toggleTilePrep 하나 — 예전 CDU '주변 지도 캐시'는 따로 OSM 타일을 받아 오프라인 지도 캐시에 들지도 않았다)
let _deferredPrompt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); _deferredPrompt = e; });
function pwaInstall() {
  if (_deferredPrompt) { _deferredPrompt.prompt(); _deferredPrompt = null; return; }
  if (adminStandalone()) { uiToast('이미 홈 화면 앱으로 열려 있습니다', 'ok', 2500); return; }
  if (adminIsIos()) { adminInstallHint(true); return; }
  uiAlert('홈 화면에 추가:\n\nAndroid Chrome — 메뉴(⋮) → "앱 설치"\nPC Chrome · Edge — 주소창 오른쪽 설치(⊕) 단추');
}

// ⟳ 새로고침: 세션을 지우고 초기 상태로 리로드(백그라운드 복원 종료)
// ⟳ 새로고침 — 잘못 눌러 비행이 날아가지 않게 먼저 묻는다(창 위 탭 · Cockpit Mode 버튼 줄 맨 아래)
function hardReloadNow(url) {
  lsDel(SESSION_KEY);
  if (url) location.replace(url); else location.reload();
}
// 저장 후 새로고침 — 지금 상태(위치 · 자세 · 속도 · 바람 · 연료 · 비행계획 등)를 시나리오로 적어 두고 새로 고친다.
// 새로 고친 뒤 ⚙ 시나리오에서 '새로고침 전 …' 을 불러 같은 상황을 다시 연습한다(30-scenario.js scnSave · scnApply)
function hardReloadSaveName() {
  const d = new Date(), z = n => String(n).padStart(2, '0');
  return `새로고침 전 ${d.getMonth() + 1}/${d.getDate()} ${z(d.getHours())}:${z(d.getMinutes())}`;
}
async function hardReload() {
  let ok = true;
  const canSave = typeof scnSave === 'function';
  try {
    ok = await uiConfirm('새로고침할까요?\n지금 비행 상태가 모두 처음으로 돌아갑니다.' + (canSave ? '\n(저장 후 새로고침 — 지금 상태를 시나리오로 남겨 다시 불러올 수 있습니다)' : ''),
      Object.assign({ okText: '새로고침', cancelText: '취소' }, canSave ? { extraText: '저장 후 새로고침' } : {}));
  } catch (e) { _swallow(e); }
  if (ok === 'extra') {
    try { const sc = scnSave(hardReloadSaveName()); uiToast(`시나리오 저장 — ${sc.name}`, '', 1500); } catch (e) { _swallow(e); }
    setTimeout(hardReloadNow, 300);
    return;
  }
  if (ok) hardReloadNow();
}
// ⌂ 처음 화면 — 화면 고르기(PC · Cockpit · Simple · SIM) · 기종 고르기로 돌아간다(비밀번호는 다시 묻지 않는다 · 00-gate.js)
async function goStartScreen() {
  let ok = true;
  try { ok = await uiConfirm('처음 화면(화면 · 기종 고르기)으로 갈까요?\n지금 비행 상태는 처음으로 돌아갑니다.', { okText: '처음 화면', cancelText: '취소' }); } catch (e) { _swallow(e); }
  if (!ok) return;
  try { sessionStorage.setItem('vfrChooseAgain', '1'); sessionStorage.removeItem('vfrStartMode'); } catch (e) { _swallow(e); }
  // 표시를 주소에도 단다(?choose=1) — sessionStorage 에 적자마자 새로 고치면 브라우저가 그 값을 아직 적지 못한 채
  // 다시 열어(부하가 있을 때) 처음 화면 대신 그냥 앱이 뜨는 일이 있었다. 주소의 표시는 비밀번호를 건너뛰게 하지 않는다(00-gate.js)
  let url = null;
  try { const u = new URL(location.href); u.searchParams.set('choose', '1'); url = u.toString(); } catch (e) { _swallow(e); }
  hardReloadNow(url);
}

// 주기적 + 이탈 시점 저장
setInterval(saveSession, 4000);
appOnHide(() => saveSession());
window.addEventListener('pagehide', saveSession);

function init(){
  resizePFD();
  applyNightMode();   // 야간 모드 복원(시작 안내는 31-help.js 가 읽힐 때 띄운다)
  const _restored = restoreSession();   // 자동 리로드 복원(있으면 FPL 복원 생략)
  if (!_restored) _fplRestore();        // 저장된 비행계획 복원(새로고침 대비)
  _startPosInit(_restored);             // 시작 위치(GPS 는 쓰지 않는다) · 처음이면 출발 공항을 묻는다
  fpRender();
  updateAcOnMap();
  try { updateHdgRefBtns(); } catch(e) { _swallow(e); }   // MG/DG 버튼(복원됐으면 그 상태)
  try { updatePfdOvBtn(); } catch(e) { _swallow(e); }     // 3D 화면의 계기 ON/OFF
  S.pit = pitchFromSpd(S.spd);
  // NAV1/NAV2 무선의 튜닝 VOR 좌표 해석(ENR_VORS 정의 이후에 실행되도록 지연)
  setTimeout(() => {
    try { ['NAV1','NAV2'].forEach(k => setNavRadio(k, navRadios[k].freq, navRadios[k].id)); } catch(e) { _swallow(e); }
    try { setNavSrc(navSrc); } catch(e) { _swallow(e); }   // 현재 소스 라벨/CDI 반영
  }, 0);
  // 처음 켤 때의 우측 창 — 3분할이면 CDU(좌 PFD · 중 MAP · 우 CDU), 2분할이면 MAP.
  // 종전에는 늘 setPage(0) 이라 3분할에서도 우측이 MAP 이 되고, 그 바람에
  // 중앙에 있던 MAP 과 자리가 맞바뀌어 CDU 가 가운데로 밀려났다.
  if (!_restored) setPage(0);   // 3분할 PFD · CDU · MAP / 2분할 PFD · MAP — 우측은 늘 MAP 으로 시작   // 복원 시엔 restoreSession의 applyPanels로 배치 유지
  window.addEventListener('resize', () => { resizePFD(); try { leafMap.invalidateSize(); } catch(e) { _swallow(e); } scaleCdu(); });
  setTimeout(() => leafMap.invalidateSize(), 100);
  // 저장된 표시 포인트를 지도에 복원.
  // init()은 CDU 캡슐화 IIFE보다 먼저 실행되므로, 그 시점엔 _tpRenderMapPoints가
  // 아직 공개되지 않았다. 스크립트 전체가 끝난 뒤로 미룬다.
  // CDU 화면들이 따로 읽히므로(09b-cdu-screens.js) 그것이 읽힐 때까지 기다렸다 부른다
  (function tpRestore(n) {
    if (typeof window._tpRenderMapPoints === 'function') { try { window._tpRenderMapPoints(); } catch(e) { _swallow(e); } }
    else if (n < 100) setTimeout(() => tpRestore(n + 1), 50);
  })(0);
  if (!_simLoopRunning) { _simLoopRunning = true; requestAnimationFrame(simStep); }

  // ── PFD canvas tap-to-edit ──
  // FMA row (top of AI)  : middle cell → HDG preselect, right cell → IAS preselect
  // ALT header box (top of ALT tape, right column top half) → selAlt
  // CRHT header box (top of CRHT display, right column bottom half) → selCrht
  async function onPfdTap(clientX, clientY) {
    if (acFixedWing()) return;   // CN-235 — 판은 제 누를 자리(43-cn235panel.js)만 쓴다(흰수리 FMA · ALT 칸 입력창이 겹쳐 떴다)
    const rect = cvs.getBoundingClientRect();
    const scX  = cvs.width  / rect.width;
    const scY  = cvs.height / rect.height;
    const px   = (clientX - rect.left) * scX;
    const py   = (clientY - rect.top)  * scY;
    // 스톱워치 버튼(HSI 오른쪽 아래 — 03-pfd.js drawStopwatch)
    try { if (swHitTest(px, py)) return; } catch (e) { _swallow(e); }
    if (acIs('b206') || acIs('ka32') || acIs('s92')) return;   // S-92 — eIPP PFD(63c-s92pfd.js)는 흰수리 누를 칸 자리가 다르다(조작은 FCP · 페디스털 AFCS)   // KA-32 판(62-ka32.js — 가운데 EFIS 는 그림만) · Bell 206 아날로그 계기판에는 누를 칸(FMA · ALT 칸 · MAP/TCAS 창 등)이 없다
    // 오른쪽 아래 MAP · TCAS 창 — 누르면 서로 바꾼다(03-pfd.js drawPfdInset)
    try { if (pfdInsetHit(px, py)) return; } catch (e) { _swallow(e); }
    // MWP 램프(WARN · CAUT — 누르면 승인) · MSG(시스템 메시지) — 03-pfd.js drawMwp
    try { if (pfdMwpHit(px, py)) return; } catch (e) { _swallow(e); }

    // Mirror drawPFD geometry
    const ctrlEl = document.querySelector('#pfd-wrap > .ctrl-bar') || document.querySelector('.ctrl-bar');
    const CTRL_H = pfdFcpSide() ? 0 : (ctrlEl ? ctrlEl.offsetHeight : 80);
    const W      = cvs.width;
    const H      = cvs.height;
    const L      = pfdLayout(W, H, CTRL_H);       // drawPFD 와 같은 배치(03-pfd.js)
    const aiX    = L.ai.x, aiW = L.ai.w;

    // Header boxes (where selAlt / selCrht + VS are shown)
    const HEAD_H   = 26;

    // — ALT tape header (x in alt tape) —
    // Header is sub-divided: top half ≈ selAlt, bottom half ≈ selVS
    if (py >= L.alt.y && py <= L.alt.y + HEAD_H && px >= L.alt.x && px <= L.alt.x + L.alt.w) {
      if (py < L.alt.y + HEAD_H * 0.5) {
        const v = await uiPrompt('ALT preselect (ft):', selAlt, { numeric: true });
        if (v !== null) { const n = parseInt(v, 10); if (!isNaN(n) && n >= 0) selAlt = n; }
      } else {
        const v = await uiPrompt('VS preselect (fpm, magnitude — direction is auto):', Math.abs(selVS), { numeric: true });
        if (v !== null) { const n = parseInt(v, 10); if (!isNaN(n) && n >= 0) selVS = clamp(n, 50, 3000); }
      }
      return;
    }
    // — CRHT display header (bottom half, x in [altX, crhtRight]) —
    // Tap for a free-form CRHT target entry (alternative to the
    // 10 ft step CRHT +/- buttons in the ctrl-bar's first row).
    if (py >= L.crht.y && py <= L.crht.y + HEAD_H && px >= L.crht.x && px <= L.crht.x + L.crht.w) {
      const v = await uiPrompt('CRHT preselect (ft):', selCrht, { numeric: true });
      if (v !== null) { const n = parseInt(v, 10); if (!isNaN(n) && n >= 0) selCrht = n; }
      return;
    }

    // — FMA row (centre AI column, top) — HDG / IAS preselect entry —
    if (px < aiX || px > aiX + aiW) return;
    const { cellW, x0: fx0, total: fTot } = fmaCells(aiX, aiW);   // 03-pfd.js — 세 칸은 가운데에 모여 있다
    const relX   = px - fx0;
    const boxIdx = (relX < 0 || relX > fTot) ? -1 : clamp(Math.floor(relX / (cellW + FMA_GAP)), 0, 2);

    const fmaTop = FMA_MARGIN;
    const fmaBtm = FMA_MARGIN + FMA_BOX_H;
    if (py >= fmaTop && py <= fmaBtm) {
      if (boxIdx === 1) {
        const v = await uiPrompt('HDG preselect (1–360°M):', fmtA(toMag(selHdg)), { numeric: true });
        if (v !== null) { const n = parseInt(v, 10); if (!isNaN(n)) { if (!hdgSelOn && !afcsEngageOk('hdg')) { selHdg = toTrue(clamp(n, 1, 360)) || 360; fcpPre.hdg = true; } else { if (navApOn) toggleNavAp(); selHdg = toTrue(clamp(n, 1, 360)) || 360; hdgTurnDir = 0; hdgSelOn = true; rollApOn = true; } } }   // HDG 를 걸면 NAV 는 풀린다(같은 롤 축) · 45kt 아래면 버그만 옮긴다(afcsEngageWhy)
      } else if (boxIdx === 2) {
        const v = await uiPrompt('IAS preselect (kt):', selSpd, { numeric: true });
        if (v !== null) { const n = parseInt(v, 10); if (!isNaN(n) && n >= 0) selSpd = n; }
      }
    }
  }

  // Touch: guard against scroll drags; click: desktop support
  let pfdTouchX = 0, pfdTouchY = 0;
  cvs.addEventListener('touchstart', e => {
    pfdTouchX = e.touches[0].clientX;
    pfdTouchY = e.touches[0].clientY;
  }, { passive: true });
  cvs.addEventListener('touchend', e => {
    const t = e.changedTouches[0];
    const dx = t.clientX - pfdTouchX, dy = t.clientY - pfdTouchY;
    if (Math.sqrt(dx*dx + dy*dy) < 10) onPfdTap(t.clientX, t.clientY);
  }, { passive: true });
  cvs.addEventListener('click', e => onPfdTap(e.clientX, e.clientY));
}
// ── Ship Feature ──
let shipLat = null, shipLon = null;
let shipHdg = 0, shipSpd = 0;
let shipMarker = null, shipVisible = false, shipDragging = false;
let shipInputMode = 'SPD', shipInput = '';

// ── 난이도(상·중·하) — 배 속도의 흔들림(Flightsimulator 와 같다) ──
// 실제 배는 설정 속도를 그대로 지키지 못하고 너울·조타로 조금씩 빨라졌다 느려졌다 한다.
//   하: 흔들림 없음 · 중: ±1kt · 상: ±2kt — 15~40초마다 새 목표를 골라 0.1kt/s 로 천천히 다가간다.
const SHIP_LVL_KT = { HI: 2, MID: 1, LO: 0 };
const SHIP_VAR_RATE = 0.1;
let shipLvl = 'LO';
try { const v = lsGet('shipLvl', null); if (v && SHIP_LVL_KT[v] !== undefined) shipLvl = v; } catch (e) { _swallow(e); }
let shipVar = 0, shipVarTgt = 0, shipVarNext = 0;
function shipSpdNow() { return shipSpd > 0 ? Math.max(0, shipSpd + shipVar) : 0; }
function shipVarStep(dt, rnd) {
  const A = SHIP_LVL_KT[shipLvl] || 0;
  if (!A) { shipVar = shipVarTgt = shipVarNext = 0; return; }
  rnd = rnd || Math.random;
  shipVarNext -= dt;
  if (shipVarNext <= 0) {
    shipVarTgt = (rnd() < 0.5 ? -1 : 1) * A * (0.5 + 0.5 * rnd());
    shipVarNext = 15 + 25 * rnd();
  }
  const d = shipVarTgt - shipVar, m = SHIP_VAR_RATE * dt;
  shipVar = Math.abs(d) <= m ? shipVarTgt : shipVar + Math.sign(d) * m;
  shipVar = clamp(shipVar, -A, A);
}
function shipSetLvl(lvl) {
  if (SHIP_LVL_KT[lvl] === undefined) return;
  shipLvl = lvl;
  lsSet('shipLvl', lvl);
  const A = SHIP_LVL_KT[lvl];
  shipVar = clamp(shipVar, -A, A); shipVarTgt = shipVar; shipVarNext = 0;
  if (!A) shipVar = shipVarTgt = 0;
  updateShipStatus();
}

// ── 롤·피칭(너울에 흔들리는 갑판) — 설정창 ROLL(최대 10°) · PITCH(최대 5°) ──
// 롤은 9초, 피칭은 6.5초 주기로 흔든다. 갑판 높이(착함 바닥)와 3D 모형이 함께 기울고,
// 갑판에 앉은 헬기도 그 자세로 기운다.
// 16 상하 운동(heave) — 바다 상태(29-env.js ENV_SEA_HEAVE)만큼 함정 전체가 오르내린다(m · 7.5초 + 11.3초 두 물결을 섞어
//    매번 조금씩 다르게). 롤 · 피칭도 느린 물결(23초)이 세기를 0.75 ~ 1.25 배로 바꾼다 — 잔잔한 틈(quiescent period)이 생긴다
const SHIP_ROLL_MAX = 10, SHIP_PITCH_MAX = 5, SHIP_ROLL_T = 9, SHIP_PITCH_T = 6.5;
const SHIP_HEAVE_MAX = 3, SHIP_HEAVE_T = [7.5, 11.3], SHIP_GROUP_T = 23;
let shipRollAmp = 0, shipPitchAmp = 0, shipHeaveAmp = 0, shipMotT = 0;
try {
  const a = lsJson('shipMotion', null);
  if (a && Number.isFinite(a.r) && Number.isFinite(a.p)) {
    shipRollAmp = clamp(a.r, 0, SHIP_ROLL_MAX); shipPitchAmp = clamp(a.p, 0, SHIP_PITCH_MAX);
    if (Number.isFinite(a.h)) shipHeaveAmp = clamp(a.h, 0, SHIP_HEAVE_MAX);
  }
} catch (e) { _swallow(e); }
function shipMotionOn() { return shipRollAmp > 0 || shipPitchAmp > 0 || shipHeaveAmp > 0; }
function shipMotionSave() { lsSetJson('shipMotion', { r: shipRollAmp, p: shipPitchAmp, h: shipHeaveAmp }); }
// 지금 함정의 롤(°, 우현이 내려가면 +) · 피치(°, 함수가 들리면 +) · 상하(m, 올라가면 +)
function shipMotion() {
  const t = shipMotT, w = 2 * Math.PI, g = 1 + 0.25 * Math.sin(w * t / SHIP_GROUP_T);
  return { roll: shipRollAmp * g * Math.sin(w * t / SHIP_ROLL_T),
           pitch: shipPitchAmp * g * Math.sin(w * t / SHIP_PITCH_T + 1),
           heave: shipHeaveAmp * (0.75 * Math.sin(w * t / SHIP_HEAVE_T[0] + 2) + 0.25 * Math.sin(w * t / SHIP_HEAVE_T[1])),
           group: g };   // 파군 — 롤 · 피칭 세기가 23초 주기로 ±25% 바뀐다
}
// 함정 좌표 [오른쪽 +, 함미 쪽 +](m) · 높이 h(m, 기본 갑판)의 점이 롤·피칭으로 오르내린 높이(m).
// 3D 모형(_ship3dLayer)과 똑같은 회전(갑판 높이 · 함정 가운데를 축으로)으로 셈한다 — 그래야 갑판에
// 앉은 헬기가 그려진 갑판에서 뜨거나 묻히지 않는다.
function shipHeaveAt(x, y, h) {
  if (!shipMotionOn()) return 0;
  const m = shipMotion(), R = heli3dRot(0, m.pitch, m.roll);
  const v = [-y, x, (h == null ? SHIP3D_DECK : h) - SHIP3D_DECK];
  return R[2][0] * v[0] + R[2][1] * v[1] + R[2][2] * v[2] - v[2] + (m.heave || 0);
}
let _shipMot3dT = 0;
// 시뮬 시간만큼 흔들림을 진행한다(07-sim.js — 일시정지 중에는 멈춘다)
function shipMotionStep(dt) {
  if (!shipVisible || !shipMotionOn() || !(dt > 0)) return;
  shipMotT += dt;
  const now = performance.now();
  if (now - _shipMot3dT > 30) { _shipMot3dT = now; try { _ship3dMaps().forEach(m => m.triggerRepaint()); } catch (e) { _swallow(e); } }
}

function shipIcon() {
  return L.divIcon({
    html: `<div data-act="openShipPanel" style="transform:rotate(${shipHdg}deg);transform-origin:12px 20px;line-height:0;cursor:pointer;"><svg width="24" height="40" viewBox="0 0 24 40" xmlns="http://www.w3.org/2000/svg"><path d="M12 1 Q20 7 21 17 L21 33 Q21 39 12 39 Q3 39 3 33 L3 17 Q4 7 12 1Z" fill="#2f7d4a" stroke="#f2f3f4" stroke-width="1.5"/><rect x="8" y="13.8" width="8" height="10" rx="2" fill="#fafafa" stroke="#23418f" stroke-width="0.7"/><circle cx="12" cy="5" r="2.5" fill="#e3e5e7" opacity="0.9"/><line x1="12" y1="1" x2="12" y2="39" stroke="#88ccff" stroke-width="0.5" stroke-dasharray="2,3" opacity="0.4"/></svg></div>`,
    iconSize: [24, 40], iconAnchor: [12, 20], className: ''
  });
}

// 하단 SHIP 버튼: INHIBIT처럼 선택 메뉴(배 표시 / 설정창) 열기·닫기
function toggleShip(force) {
  if (force !== false) shipUiHome(false);    // 지도 아래 막대의 SHIP — 2D 지도 창에서 연다
  const m = document.getElementById('ship-menu');
  if (force === false) m.classList.remove('open');
  else m.classList.toggle('open');
  _shipPanelFollowMenu(m);
  renderShipOnOff();
}
// SHIP 메뉴를 닫으면 배 설정창(SHIP CONTROL)도 함께 닫는다
function _shipPanelFollowMenu(m) {
  if (m && !m.classList.contains('open')) {
    const p = document.getElementById('ship-panel');
    if (p) p.style.display = 'none';
  }
}

// 메뉴: 배 표시 ON/OFF (마커 생성/제거)
function shipToggleOn() {
  if (shipVisible) {
    if (shipMarker) { leafMap.removeLayer(shipMarker); shipMarker = null; }
    shipVisible = false;
    shipTrail = []; updateShipTrail();
    document.getElementById('ship-panel').style.display = 'none';   // 배 끄면 설정창도 닫음
  } else {
    [shipLat, shipLon] = _shipSpawn();
    shipTrail = []; updateShipTrail();
    shipVisible = true;
    createShipMarker();
  }
  renderShipOnOff();
  updateShip3d();
}

// 새 함정을 놓을 자리 — 지금 보고 있는 지도의 가운데(3D 창에서 켰거나 2D 지도가
// 화면에 없으면 3D 의 가운데). SIM 1인칭에서는 화면 가운데가 지평선 너머이거나
// 헬기 바로 아래라, 기수 앞 0.3NM 에 놓는다.
function _shipSpawn() {
  try {
    if (typeof simModeOn !== 'undefined' && simModeOn) return destPoint(S.lat, S.lon, S.hdg, 0.3);
    const mw = document.getElementById('map-wrap');
    const map2d = !!mw && !mw.classList.contains('page-hidden') && !_view3dOn;
    const on3d = _ml3d && _ml3dReady && _map3dShown() && (_shipUiIn3d() || !map2d);
    if (on3d) { const c = _ml3d.getCenter(); return [c.lat, c.lng]; }
  } catch (e) { _swallow(e); }
  const c = leafMap.getCenter();
  return [c.lat, c.lng];
}

// 메뉴: 설정창 ON/OFF (배가 있어야 열림)
function shipTogglePanel() {
  const panel = document.getElementById('ship-panel');
  const open = panel.style.display === 'block';
  if (open) { panel.style.display = 'none'; }
  else {
    if (!shipVisible) shipToggleOn();   // 설정창을 열면 배도 자동 ON
    openShipPanel();
  }
  renderShipOnOff();
}

// 상태 표시 갱신(메뉴·패널 토글·하단 버튼)
function renderShipOnOff() {
  const panelOpen = document.getElementById('ship-panel').style.display === 'block';
  const sShow = document.getElementById('ship-menu-show');
  if (sShow) { sShow.classList.toggle('on', shipVisible); sShow.querySelector('span').textContent = shipVisible ? 'ON' : 'OFF'; }
  const sPanel = document.getElementById('ship-menu-panel');
  if (sPanel) { sPanel.classList.toggle('on', panelOpen); sPanel.querySelector('span').textContent = panelOpen ? 'ON' : 'OFF'; }
  ['map-ship-btn', 'ship3d-btn'].forEach(id => {
    const b = document.getElementById(id);
    if (b) b.classList.toggle('ship-active', shipVisible);
  });
}

// SHIP 메뉴의 '항공기 위치' — 헬기를 함정 비행갑판의 착함 원 위에 앉힌 채로 SIM 을 시작한다.
// 기수는 함정 침로와 같이, 레버는 내려 둔 채(토크 0). 함정이 가고 있으면 갑판에 앉은 채 함께 간다.
function shipPlaceHeli() {
  if (!shipVisible) shipToggleOn();
  if (shipLat === null) return;
  try { if (typeof simModeOn !== 'undefined' && !simModeOn) toggleSimMode(true); } catch (e) { _swallow(e); }
  // 갑판 위에서 새로 시작한다 — 날던 중의 상위모드(GSPD·CRHT·ALT·HDG 등)는 모두 풀고, 트림·속도·GSPD 몫도 비운다
  // (풀지 않으면 GSPD 가 갑판 위로 미끄러뜨리고 CRHT·ALT 가 띄워 올린다)
  try { afcsReleaseAll(); } catch (e) { _swallow(e); }
  try { gspdActFwd = 0; gspdActLat = 0; gspdRefFwd = 0; gspdRefLat = 0; gspdCoasting = false; } catch (e) { _swallow(e); }
  try { if (typeof simTrimReset === 'function') simTrimReset(); } catch (e) { _swallow(e); }
  try { if (typeof simParkBrake !== 'undefined') simParkBrake = false; } catch (e) { _swallow(e); }
  try { if (typeof simEmerBrake !== 'undefined') simEmerBrake = false; } catch (e) { _swallow(e); }
  const fwd = SHIP3D_TD.fwd, h = shipHdg * D2R;                   // 착함 원 한가운데(함정 가운데에서 30m 뒤)
  S.lat = shipLat + fwd * Math.cos(h) / M_PER_DEG;
  S.lon = shipLon + fwd * Math.sin(h) / mPerDegLon(shipLat);
  S.hdg = shipHdg;
  try { simStartGround(); } catch (e) { _swallow(e); }           // 갑판 높이에 세운다(simFloorFt 가 갑판을 본다)
  try { if (typeof _simOnDeck !== 'undefined') _simOnDeck = true; } catch (e) { _swallow(e); }   // 이미 갑판 위 — 함정 속도를 또 얹지 않는다
  try { selHdg = ((Math.round(hdgInd()) + 359) % 360) + 1; } catch (e) { _swallow(e); }
  try { updateAcOnMap(); leafMap.setView([S.lat, S.lon]); } catch (e) { _swallow(e); }
  try { const m = document.getElementById('ship-menu'); if (m) m.classList.remove('open'); } catch (e) { _swallow(e); }
  uiToast('헬기를 함정 갑판(착함 원)에 앉혔습니다', '', 2500);
}
// 함정이 흔들리는 동안 그 위 헬기가 느끼는 갑판 자세(헬기 기수 기준) — 피치(기수 들림 +) · 뱅크(오른쪽 내림 +)
function shipDeckAttitude(hdg) {
  if (!shipMotionOn()) return { pitch: 0, bank: 0 };
  const m = shipMotion(), rel = normAS(hdg - shipHdg) * D2R;
  return { pitch: m.pitch * Math.cos(rel) - m.roll * Math.sin(rel), bank: m.roll * Math.cos(rel) + m.pitch * Math.sin(rel) };
}
function createShipMarker() {
  shipMarker = L.marker([shipLat, shipLon], { icon: shipIcon(), draggable: true, zIndexOffset: 500 }).addTo(leafMap);
  shipMarker.on('drag', e => { shipLat = e.latlng.lat; shipLon = e.latlng.lng; shipDragging = true; updateShip3d(); });
  shipMarker.on('dragend', () => { shipDragging = false; shipTrail = []; updateShipTrail(); });
  // 배를 두 번 터치(더블탭/더블클릭)하면 속도·방향 설정 창 다시 열기
  let _shipLastTap = 0;
  shipMarker.on('click', e => {
    const t = Date.now();
    if (t - _shipLastTap < 450) { try { L.DomEvent.stop(e); } catch(_) { _swallow(_); } shipUiHome(false); openShipPanel(); _shipLastTap = 0; }
    else { _shipLastTap = t; }
  });
  shipMarker.on('dblclick', e => { try { L.DomEvent.stop(e); } catch(_) { _swallow(_); } shipUiHome(false); openShipPanel(); });
}

// 좌표로 놓기 — SHIP 설정창 아래 칸(십진 · 도분 · 도분초 · 붙여 쓴 꼴 · 하이픈 — 24-sar.js sarParseCoord 와 같은 해석)
function shipPlaceAt(lat, lon) {
  if (!shipVisible) shipToggleOn();
  shipLat = lat; shipLon = lon;
  shipTrail = []; try { updateShipTrail(); } catch (e) { _swallow(e); }
  updateShipMarker();
  try { leafMap.panTo([lat, lon]); } catch (e) { _swallow(e); }
}
function shipPlaceCoord(str) {
  const inp = document.getElementById('ship-coord-in');
  const txt = typeof str === 'string' ? str : (inp ? inp.value : '');
  const c = typeof sarParseCoord === 'function' ? sarParseCoord(txt) : null;
  if (!c) { uiToast('좌표를 읽지 못했습니다 — 예: 35.2058, 129.1315 · N35 12.345 E129 07.890 · 35°12\'20"N 129°07\'53"E', 'warn', 4500); return false; }
  shipPlaceAt(c.lat, c.lon);
  let far = ''; try { far = ` · 기체에서 ${distance(S.lat, S.lon, c.lat, c.lon).toFixed(1)}NM ${fmtA(bearing(S.lat, S.lon, c.lat, c.lon))}°`; } catch (e) { _swallow(e); }
  uiToast(`⛵ 함정 — ${typeof sarFmtDdm === 'function' ? sarFmtDdm(c.lat, c.lon) : c.lat.toFixed(4) + ', ' + c.lon.toFixed(4)}${far}`, 'ok', 4000);
  return true;
}
function updateShipMarker() {
  updateShip3d();
  if (!shipMarker || shipDragging) return;
  shipMarker.setLatLng([shipLat, shipLon]);
  shipMarker.setIcon(shipIcon());
}

function openShipPanel() {
  shipSetMode(shipInputMode);
  updateShipStatus();
  renderShipOnOff();
  document.getElementById('ship-panel').style.display = 'block';
}

function shipSetMode(mode) {
  shipInputMode = mode; shipInput = '';
  ['SPD','CRS','ROLL','PITCH'].forEach(m => {
    const b = document.getElementById('ship-tab-' + m.toLowerCase());
    if (b) b.classList.toggle('ship-tab-active', m === mode);
  });
  const units = { SPD: 'kt · max 50', CRS: '° · 000–359', ROLL: '° · 롤 max 10', PITCH: '° · 피칭 max 5' };
  document.getElementById('ship-unit').textContent = units[mode];
  updateShipDisplay();
}

function updateShipDisplay() {
  const cur = shipInputMode === 'SPD' ? String(shipSpd) : shipInputMode === 'ROLL' ? String(shipRollAmp)
            : shipInputMode === 'PITCH' ? String(shipPitchAmp) : fmtA(toMag(shipHdg));
  document.getElementById('ship-display').textContent = shipInput || cur;
}

function updateShipStatus() {
  document.getElementById('ship-stat-spd').textContent = shipSpd + 'kt' + (shipVar ? ` (${shipSpdNow().toFixed(1)})` : '');
  document.getElementById('ship-stat-crs').textContent = fmtA(toMag(shipHdg)) + '°';
  const mo = document.getElementById('ship-stat-mot');
  if (mo) mo.textContent = `±${shipRollAmp}° / ±${shipPitchAmp}°`;
  document.querySelectorAll('.ship-lvl').forEach(b => b.classList.toggle('ship-tab-active', b.dataset.lvl === shipLvl));
}

function shipKey(k) {
  if (k === 'CLR') { shipInput = shipInput.slice(0, -1); updateShipDisplay(); return; }
  if (k === 'ENT') {
    const v = parseInt(shipInput, 10);
    if (!isNaN(v)) {
      if (shipInputMode === 'SPD')      shipSpd = Math.min(50, Math.max(0, v));
      else if (shipInputMode === 'ROLL' || shipInputMode === 'PITCH') {
        if (shipInputMode === 'ROLL') shipRollAmp = Math.min(SHIP_ROLL_MAX, Math.max(0, v));
        else shipPitchAmp = Math.min(SHIP_PITCH_MAX, Math.max(0, v));
        shipMotionSave();
        try { updateShip3d(); } catch (e) { _swallow(e); }
      }
      else if (shipInputMode === 'CRS') {
        const was = shipHdg;
        shipHdg = toTrue(v);                         // 입력은 자북 → 내부는 진북
        _shipCarryTurn(normAS(shipHdg - was));
      }
    }
    shipInput = '';
    updateShipDisplay();
    updateShipStatus();
    updateShipMarker();
    return;
  }
  if (shipInput.length < 5) { shipInput += k; updateShipDisplay(); }
}

// Ship panel drag
// 패널 헤더를 잡아 끌어 옮기는 공용 헬퍼 (SHIP·WX 패널이 같은 코드를 각자 갖고 있던 것을 통합)
function makePanelDraggable(panelId, headerId) {
  const panel = document.getElementById(panelId);
  const hdr   = document.getElementById(headerId);
  if (!panel || !hdr) return;
  let sx, sy, sl, st;
  const onMM = e => { panel.style.left=(sl+e.clientX-sx)+'px'; panel.style.top=(st+e.clientY-sy)+'px'; };
  const onTM = e => { panel.style.left=(sl+e.touches[0].clientX-sx)+'px'; panel.style.top=(st+e.touches[0].clientY-sy)+'px'; };
  function stopD() {
    document.removeEventListener('mousemove',onMM);
    document.removeEventListener('mouseup',stopD);
    document.removeEventListener('touchmove',onTM);
    document.removeEventListener('touchend',stopD);
    hdr.style.cursor='grab';
  }
  function startD(cx,cy) {
    const r=panel.getBoundingClientRect();
    sx=cx; sy=cy; sl=r.left; st=r.top;
    panel.style.left=sl+'px'; panel.style.top=st+'px';
    panel.style.right='auto'; panel.style.bottom='auto';
    hdr.style.cursor='grabbing';
    document.addEventListener('mousemove',onMM);
    document.addEventListener('mouseup',stopD);
    document.addEventListener('touchmove',onTM,{passive:true});
    document.addEventListener('touchend',stopD);
  }
  hdr.addEventListener('mousedown', e=>{e.preventDefault();startD(e.clientX,e.clientY);});
  hdr.addEventListener('touchstart', e=>startD(e.touches[0].clientX,e.touches[0].clientY),{passive:true});
}
makePanelDraggable('ship-panel', 'ship-panel-header');

// Ship marker tap on touch (Leaflet drag handler blocks touch→click on draggable markers)
(function() {
  let _tx = 0, _ty = 0;
  const mc = document.getElementById('map');
  mc.addEventListener('touchstart', function(e) {
    _tx = e.touches[0].clientX;
    _ty = e.touches[0].clientY;
  }, {passive: true, capture: true});
  mc.addEventListener('touchend', function(e) {
    if (!shipVisible || !shipMarker) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - _tx, dy = t.clientY - _ty;
    if (dx * dx + dy * dy > 100) return; // moved >10px = drag, skip
    const rect = mc.getBoundingClientRect();
    const cx = t.clientX - rect.left;
    const cy = t.clientY - rect.top;
    const mp = leafMap.latLngToContainerPoint(shipMarker.getLatLng());
    if ((cx - mp.x) * (cx - mp.x) + (cy - mp.y) * (cy - mp.y) < 900) {
      shipUiHome(false); openShipPanel(); // tapped within 30px of marker center
    }
  }, {passive: true, capture: true});
})();

// ── METAR / TAF Weather Panel ────────────────────────────────────────────
function openWxPanel() {
  document.getElementById('wx-panel').style.display = 'block';
  document.getElementById('wx-btn')?.classList.add('wx-active');   // 버튼은 뺐다(있으면)
}

function closeWxPanel() {
  document.getElementById('wx-panel').style.display = 'none';
  document.getElementById('wx-btn')?.classList.remove('wx-active');
}

function toggleWxPanel() {
  const panel = document.getElementById('wx-panel');
  if (panel.style.display === 'block') closeWxPanel();
  else openWxPanel();
}

// PP: 현재 항공기 위치를 Flight Plan에 웨이포인트로 추가
function togglePpMenu(force) {
  const m = document.getElementById('pp-menu');
  const open = (force !== undefined) ? force : !m.classList.contains('open');
  m.classList.toggle('open', open);
  if (open) {
    // ＋ 버튼 바로 아래 위치 정렬
    const btn = document.getElementById('pp-btn');
    const bar = document.getElementById('map-top-bar');
    m.style.left = Math.max(4, btn.offsetLeft + bar.offsetLeft - 6) + 'px';
  }
}
// 십자(지도 중앙) 위치에 웨이포인트 추가
function chAddWaypoint() {
  const c = leafMap.getCenter();
  const cnt = S.wps.filter(w => /^WP\d*$/.test(w.ident)).length;
  pushWP({ ident: 'WP' + (cnt + 1), lat: c.lat, lon: c.lng });
  const btn = document.getElementById('pp-btn');
  btn.style.background = 'rgba(0,50,10,0.95)'; btn.style.borderColor = '#00ff88'; btn.style.color = '#00ff88';
  setTimeout(() => { btn.style.background = ''; btn.style.borderColor = ''; btn.style.color = ''; }, 700);
}
function ppAddWaypoint() {
  const ppCount = S.wps.filter(w => /^PP\d*$/.test(w.ident)).length;
  const name = 'PP' + (ppCount + 1);
  pushWP({ ident: name, lat: S.lat, lon: S.lon });
  const btn = document.getElementById('pp-btn');
  btn.style.background = 'rgba(0,50,10,0.95)';
  btn.style.borderColor = '#00ff88';
  btn.style.color = '#00ff88';
  setTimeout(() => {
    btn.style.background = '';
    btn.style.borderColor = '';
    btn.style.color = '';
  }, 700);
}


function setWxIcao(icao, btn) {
  document.getElementById('wx-icao').value = icao;
  document.querySelectorAll('.wx-ap-btn').forEach(b => b.classList.remove('wx-ap-sel'));
  if (btn) btn.classList.add('wx-ap-sel');
}

// ── METAR/TAF fetcher ──
// 직접 · 프록시 셋을 한꺼번에 두드려 먼저 온 유효한 본문(저마다 3초 — fetchT) · 주소마다 10분 캐시
const _wxCache = new Map();
const WX_CACHE_TTL = 10 * 60 * 1000;

async function _wxGet(url, sig) {
  const c = _wxCache.get(url);
  if (c && Date.now() - c.ts < WX_CACHE_TTL) return c.data;

  const proxies = [
    url, // 직접 시도 (모바일 등 CORS 허용 환경)
    'https://api.allorigins.win/raw?url=' + encodeURIComponent(url),
    'https://corsproxy.io/?' + encodeURIComponent(url),
    'https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(url),
  ];

  const tryFetch = async (u) => {
    const r = await fetchT(u, 3000, { signal: sig });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const body = (await r.text()).trim();
    if (body.startsWith('<')) throw new Error('html');
    if (!body) throw new Error('empty');
    return body;
  };

  const body = await Promise.any(proxies.map(u => tryFetch(u)));

  if (body) _wxCache.set(url, { data: body, ts: Date.now() });
  return body;
}

async function _metarTafScrape(icao, sig) {
  const target = `https://metar-taf.com/metar/${icao}`;
  const proxies = [
    'https://api.allorigins.win/raw?url=' + encodeURIComponent(target),
    'https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(target),
    'https://corsproxy.io/?' + encodeURIComponent(target),
  ];
  const re = new RegExp(icao + '\\s+\\d{6}Z\\b[^<\\n]*', 'i');
  return Promise.any(proxies.map(async px => {
    const r = await fetchT(px, 3000, { signal: sig });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const html = await r.text();
    const m = html.match(re);
    if (!m) throw new Error('no match');
    const txt = m[0].replace(/&[a-z]+;/gi, ' ').replace(/\s+/g, ' ').trim();
    if (txt.length < 8) throw new Error('too short');
    return txt;
  }));
}

// ── METAR 받기 · 읽기 한 곳(단순화 8) — CDU · 지도 공항 팝업 · 자동 METAR · 🌙 ENV(33-train4)가 함께 쓴다
// metarFetch — 본문(여러 줄일 수 있다) · 못 받으면 ''. all: IVAO · VATSIM · metar-taf 를 한꺼번에(화면) · 아니면 IVAO → VATSIM(배경)
async function metarFetch(icao, sig, all = false) {
  const get = u => _wxGet(u, sig), ivao = () => get(`https://metar.ivao.aero/${icao}`), vatsim = () => get(`https://metar.vatsim.net/metar.php?id=${icao}`);
  try {
    if (!all) { try { return await ivao(); } catch (e) { return await vatsim(); } }
    const ok = v => { if (typeof v === 'string' && v.length >= 8 && v.toUpperCase().includes(icao)) return v; throw new Error('no valid data'); };
    return await Promise.any([ivao(), vatsim(), _metarTafScrape(icao, sig)].map(p => p.then(ok)));
  } catch (e) { if (!all) _swallow(e); return ''; }
}
// metarNearest — 가까운 공항(maxNm 안)의 METAR 첫 줄 → Promise<{ icao, d, raw }> · 그런 공항이 없으면 null(받지 않는다)
function metarNearest(maxNm = Infinity, ms = 7000) {
  const near = _nearestAirport(); if (!near || near.d > maxNm) return null;
  return metarFetch(near.a.icao, sigT(ms)).then(raw => ({ icao: near.a.icao, d: near.d, raw: raw.split('\n')[0] }));
}
// metarParse — METAR 한 줄 → 값(CDU 화면 글 · OAT/QNH · ENV 가 모두 이것을 읽는다): wind.dir 는 VRB 면 null · visM(9999 = 10km 이상) ·
//   rain · snow 0 · 1 · 2(+) · ceil 은 가장 낮은 BKN · OVC · VV(ft · 없으면 null) · qnh(hPa) · inHg(A 로 왔을 때)
const METAR_WX = /^([-+]|VC)?(MI|BC|PR|DR|BL|SH|TS|FZ)?((?:DZ|RA|SN|SG|IC|PL|GR|GS|UP|FG|BR|SA|DU|HZ|FU|PY|VA|PO|SQ|FC|SS|DS)+)$/;
function metarParse(raw) {
  raw = String(raw || '').replace(/=+\s*$/, '');
  const p = { raw, time: null, wind: null, cavok: /\bCAVOK\b/.test(raw), visM: null, visSM: null, visKm: null, wx: [], rain: 0, snow: 0, sky: [], clear: false, ceil: null, temp: null, dew: null, qnh: null, inHg: null };
  const tm = raw.match(/\b(\d{2})(\d{2})(\d{2})Z\b/); if (tm) p.time = tm.slice(1, 4);
  const wm = raw.match(/\b(VRB|\d{3})(\d{2,3})(?:G(\d{2,3}))?(KT|MPS)\b/);
  if (wm) p.wind = { dir: wm[1] === 'VRB' ? null : +wm[1], spd: +wm[2], gust: wm[3] ? +wm[3] : null, unit: wm[4] };
  if (!p.cavok) {
    const vm = raw.match(/(?:^|\s)(\d{4})(?:NDV)?(?=\s|$)/), sm = raw.match(/\b((\d+)(?:\/(\d+))?)\s*SM\b/);
    if (vm) { p.visM = +vm[1]; p.visKm = p.visM >= 9999 ? 99 : p.visM / 1000; }
    if (sm) { p.visSM = sm[1]; p.visKm = (sm[3] ? sm[2] / sm[3] : +sm[2]) * 1.609; }   // 법정 마일(미국식)
    for (const t of raw.split(/\s+/)) {   // 기상 현상 — 세기(− · +) · 근처(VC) · 서술 + 현상
      const m = t.match(METAR_WX); if (!m) continue;
      p.wx.push(t); if (m[1] === 'VC') continue;
      const ph = m[3].match(/../g), hv = m[1] === '+';
      if (ph.includes('RA') || ph.includes('DZ')) p.rain = Math.max(p.rain, hv && ph.includes('RA') ? 2 : 1);
      if (ph.includes('SN') || ph.includes('SG')) p.snow = Math.max(p.snow, hv && ph.includes('SN') && m[2] !== 'DR' ? 2 : 1);
    }
    const skRe = /\b(FEW|SCT|BKN|OVC|VV)(\d{3})(CB|TCU)?\b/g; let k;
    while ((k = skRe.exec(raw))) { const L = { cov: k[1], ft: +k[2] * 100, cb: k[3] || '' }; p.sky.push(L); if (/BKN|OVC|VV/.test(L.cov) && (p.ceil == null || L.ft < p.ceil)) p.ceil = L.ft; }
    p.clear = /\b(SKC|CLR|NSC|NCD)\b/.test(raw);
  }
  const td = raw.match(/\b(M?\d{1,2})\/(M?\d{1,2})\b/);
  if (td) { const c = s => parseInt(s.replace('M', '-'), 10); p.temp = c(td[1]); p.dew = c(td[2]); }
  const q = raw.match(/\bQ(\d{4})\b/), a = !q && raw.match(/\bA(\d{4})\b/);
  if (q) p.qnh = parseInt(q[1], 10); else if (a) { p.inHg = parseInt(a[1], 10) / 100; p.qnh = p.inHg * 33.8639; }
  return p;
}
// PFD OAT(지면 기온) · QNH — 가장 최근에 받거나 본 METAR 로
//   QNH 는 그 지역의 실제 기압(_qnhAct — 고도계가 읽는 대기 · 01-state.js altInd)이 되고, BARO(_qnhHpa)는 조종사가 돌리지 않았으면
//   그 QNH 로 맞춘다(돌렸으면 그대로 — 실제 기압과 다르면 고도계가 그만큼 틀린다). 기체에서 60NM 넘는 공항(CDU 로 먼 공항을 볼 때)은 기압을 건드리지 않는다.
const METAR_NEAR_NM = 60;
function metarApply(p, icao) {
  if (p.temp != null) _oatSurfaceC = p.temp;
  if (p.qnh == null) return;
  const a = icao ? (WX_AIRPORTS || []).find(x => x.icao === icao) : null;
  if (a && distance(S.lat, S.lon, a.lat, a.lon) > METAR_NEAR_NM) return;
  window._qnhAct = p.qnh;
  if (!baroManual) window._qnhHpa = p.qnh;
}

async function fetchWx(type) {
  const icao = (document.getElementById('wx-icao').value || '').trim().toUpperCase();
  if (icao.length < 3) {
    const r = document.getElementById('wx-result');
    r.style.display = 'block';
    r.innerHTML = '<span style="color:#ff8800;">ICAO 코드를 입력하거나 선택하세요</span>';
    return;
  }
  const resultEl = document.getElementById('wx-result');
  resultEl.style.display = 'block';
  resultEl.innerHTML = `<span style="color:#446644;">🔄 ${icao} ${type} 조회 중…</span>`;

  const ctl = new AbortController();
  const sig = ctl.signal;
  const AMO_LINK = `<a href="https://global.amo.go.kr/observation/metar.do" target="_blank" style="color:#66aaff;">AMO METAR 조회</a>`;

  try {
    if (type === 'METAR') {
      const raw = await metarFetch(icao, sig, true);
      if (raw.length < 8) {
        resultEl.innerHTML = `<span style="color:#ff8800;">${icao}: METAR 없음</span> — ${AMO_LINK}`;
        return;
      }
      renderWxMetar(raw, resultEl, icao);

    } else {
      let rawTaf = '';
      try {
        const awUrl = `https://aviationweather.gov/api/data/taf?ids=${encodeURIComponent(icao)}&format=json`;
        const noaaUrl = `https://tgftp.weather.gov/data/forecasts/taf/stations/${icao}.TXT`;
        const proxies = [
          'https://api.allorigins.win/raw?url=' + encodeURIComponent(awUrl),
          'https://corsproxy.io/?' + encodeURIComponent(awUrl),
          'https://api.allorigins.win/raw?url=' + encodeURIComponent(noaaUrl),
          'https://corsproxy.io/?' + encodeURIComponent(noaaUrl),
        ];
        const fetchTaf = async (url) => {
          const r = await fetch(url, { signal: sig });
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          const body = (await r.text()).trim();
          // JSON 응답 (aviationweather)
          if (body.startsWith('[') || body.startsWith('{')) {
            let data; try { data = JSON.parse(body); } catch { throw new Error('parse'); }
            const t = (data?.[0]?.rawTAF || data?.[0]?.rawTaf || data?.[0]?.taf || '').trim();
            if (t.length >= 10) return t;
            throw new Error('empty');
          }
          // 평문 TAF (NOAA tgftp) — 첫 줄 타임스탬프 제거
          const lines = body.split('\n').map(l => l.trim()).filter(Boolean);
          const t = (lines.length > 1 ? lines.slice(1).join(' ') : lines[0] || '').trim();
          if (t.length >= 10) return t;
          throw new Error('empty');
        };
        rawTaf = await timeoutP(Promise.any(proxies.map(u => fetchTaf(u))), 3000);
      } catch { rawTaf = ''; }

      if (!rawTaf) { resultEl.innerHTML = `<span style="color:#ff8800;">${icao}: TAF 없음</span>`; return; }
      renderWxTaf(rawTaf, resultEl, icao);
    }
  } catch (e) {
    resultEl.innerHTML = `<span style="color:#ff8800;">${icao}: 조회 실패</span> — ${AMO_LINK}`;
  } finally {
    ctl.abort();
  }
}

function renderWxMetar(text, el, icao) {
  // text may contain multiple METARs (one per line) — use the most recent
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 5);
  const raw = lines[0];
  const p = metarParse(raw), z = (n, w) => String(n).padStart(w, '0'), sm = p.visSM, W = p.wind, sky = p.sky.filter(L => L.cov !== 'VV');
  metarApply(p, icao);   // 가장 최근에 본 METAR 로 OAT · QNH(가까운 공항이면)

  const ROW = (lbl, val, clr) =>
    `<div style="display:grid;grid-template-columns:60px 1fr;gap:4px;margin-bottom:4px;">` +
    `<span style="color:#446644;font-size:18px;">${lbl}</span>` +
    `<span style="color:${clr || '#cccccc'};font-size:18px;">${val}</span></div>`;

  el.innerHTML =
    `<div style="color:#00ff88;font-size:20px;font-weight:bold;margin-bottom:5px;letter-spacing:0.5px;">${icao} — METAR</div>` +
    `<div style="color:#559955;font-size:16px;margin-bottom:8px;word-break:break-all;line-height:1.6;border-left:2px solid #1a3a1a;padding-left:5px;">${raw}</div>` +
    ROW('TIME', p.time ? `${p.time[0]}일 ${p.time[1]}:${p.time[2]}Z` : '---') +
    ROW('WIND', W ? `${W.dir == null ? 'VRB' : z(W.dir, 3) + '°'} ${z(W.spd, 2)}${W.unit}${W.gust != null ? ` G${z(W.gust, 2)}${W.unit}` : ''}` : '---') +
    ROW('VIS',  p.cavok ? 'CAVOK (>10km, 무구름, 기상현상 없음)' : sm ? `${sm}SM (${p.visKm.toFixed(1)}km)` : p.visM != null ? (p.visM >= 9999 ? '10km 이상' : `${p.visM}m`) : '---') +
    (p.wx.length ? ROW('WX', p.wx.join(' '), '#ffaa44') : '') +
    ROW('SKY',  p.cavok ? 'CAVOK' : sky.length ? sky.map(L => `${L.cov} ${L.ft}ft${L.cb ? ' ' + L.cb : ''}`).join('  ') : p.clear ? 'Clear' : '---') +
    ROW('TEMP', p.temp != null ? `${uTemp(p.temp)} / DP ${uTemp(p.dew)}` : '---') +
    ROW('QNH',  p.inHg != null ? `${p.inHg.toFixed(2)} inHg (≈${Math.round(p.qnh)} hPa)` : p.qnh != null ? `Q${z(p.qnh, 4)} hPa` : '---', '#66ccff') +
    (lines.length > 1
      ? `<div style="color:#335533;font-size:16px;margin-top:5px;">+ ${lines.length - 1}건 추가 관측</div>`
      : '');
}

function renderWxTaf(text, el, icao) {
  const raw = text.trim();
  const fmt = raw.replace(/(BECMG|TEMPO|FM\d{6}|PROB\d{2}\s+TEMPO|PROB\d{2}(?!\s+TEMPO))/g, '\n  $1');
  el.innerHTML =
    `<div style="color:#00ff88;font-size:20px;font-weight:bold;margin-bottom:5px;letter-spacing:0.5px;">${icao} — TAF</div>` +
    `<pre style="color:#aaa;font-size:16px;white-space:pre-wrap;word-break:break-all;line-height:1.6;margin:0;border-left:2px solid #1a3a1a;padding-left:5px;">${fmt}</pre>`;
}

// WX panel drag (same pattern as ship panel)
makePanelDraggable('wx-panel', 'wx-panel-header');

init();

// ── Service Worker 등록 (PWA 오프라인 지원) ──
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    // updateViaCache:'none' — sw.js 를 브라우저 캐시를 거치지 않고 물어본다(배포 뒤 몇 분 동안 옛 판이 보이던 일) · 연 지 5초 뒤 새 판을 한 번 묻는다
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .then(r => setTimeout(() => { try { r.update(); } catch (e) { _swallow(e); } }, 5000))
      .catch(err => console.warn('SW 등록 실패:', err));
  });
}

// ── CDU Logic ──
// ── CDU 액션 위임 ────────────────────────────────────────────────────
// 인라인 data-act="foo" data-arg='["X"]'은 전역 스코프에서만 동작한다. 그래서 CDU 내부 함수를
// 캡슐화할 수 없고, 이름을 잘못 적어도 문자열이라 정적으로 잡히지 않아 버튼이
// 조용히 죽는다. data-act/data-arg로 바꾸고 여기서 이름→함수를 명시적으로 잇는다.
//   · data-act : 액션 이름(레지스트리 키)
//   · data-arg : 인자 JSON 배열. 문자열 "$event"는 실제 이벤트 객체로 치환된다.
// ── 앱 전역 액션 위임 ────────────────────────────────────────────
// 인라인 onclick 은 전역 스코프에서만 이름을 찾기 때문에, 함수를 모듈/IIFE 안으로
// 옮기는 순간 "버튼이 조용히 죽는다"(clBack 사례). 위임을 쓰면 등록된 이름만
// 부르므로 그런 사고가 나지 않고, 미등록이면 콘솔에 경고가 남는다.
//
// 레지스트리는 APP_ACT · CDU_ACT 둘이지만 "이름 → 함수" 는 한 곳에서만 푼다.
// 종전에는 듣는 자리로 갈랐다 — CDU 안(#cdu-wrap)은 CDU_ACT, 밖은 APP_ACT.
// 그런데 PDF 뷰어·Flight Plan 처럼 APP_ACT 에 등록된 화면이 CDU 안에 그려지면
// 어느 쪽도 처리하지 않아 버튼이 통째로 죽었다(◀/▶ 페이지 넘김, 📍 위치 보정 등).
// 이제 듣는 자리는 그대로 두되(중복 발화 방지) 조회는 양쪽을 다 본다.
const APP_ACT = {};
function appRegister(map) { Object.assign(APP_ACT, map); }
// 이름을 두 레지스트리에서 찾는다. 자기 쪽을 먼저 보고 없으면 반대쪽.
function _actLookup(name, mine, other) {
  const fn = mine[name];
  return typeof fn === 'function' ? fn : other[name];
}
(function initAppDelegation() {
  const run = (e, kind) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    // 조종석 콘솔 칸(.ck-con — '눌러 크게')은 그 칸을 바로 누를 때만. PC 에서는 칸 안이 누름을 받지 않아(00-style .ck-con > *) 늘 칸 자체가 눌리는데,
    //   📱 기기 분리(71-devscr.js)는 칸 안의 CDU 노브 · 콘솔 스위치 · 빈 자리에 누름을 보내므로 그것이 칸까지 올라와 팝아웃이 켜졌다
    if (!e.isTrusted && el !== e.target && el.classList.contains('ck-con')) return;
    // CDU 리스너(#cdu-wrap)가 먼저 잡았으면 여기서 또 부르지 않는다.
    // contains() 만으로는 부족하다 — 핸들러가 화면을 다시 그리면 el 이 DOM 에서
    // 떨어져 나가 contains() 가 false 가 되고, 같은 클릭이 두 번 실행된다
    // (체크리스트 Back 을 한 번 눌렀는데 두 단계 올라가 HOME 으로 튀던 증상).
    if (e.__actDone) return;
    const cdu = document.getElementById('cdu-wrap');
    if (cdu && cdu.contains(el)) return;
    if ((el.dataset.on || 'click') !== kind) return;
    const fn = _actLookup(el.dataset.act, APP_ACT, CDU_ACT);
    if (typeof fn !== 'function') { console.warn('[APP] 미등록 액션:', el.dataset.act); return; }
    let args = [];
    if (el.dataset.arg) {
      try { args = JSON.parse(el.dataset.arg); }
      catch (err) { console.warn('[APP] 인자 파싱 실패:', el.dataset.arg); return; }
    }
    args = args.map(a => a === '$event' ? e : (a === '$el' ? el : a));
    if (e.isTrusted) appHookRun('act', el.dataset.act);   // 관리 18 — 기능 사용 횟수(34-infra.js · 사람이 누른 것만)
    fn(...args);
  };
  document.addEventListener('click', e => run(e, 'click'));
  document.addEventListener('pointerdown', e => run(e, 'pointerdown'));
})();

const CDU_ACT = {};
function cduRegister(map) { Object.assign(CDU_ACT, map); }
// cduFooter(함수) 로 지정한 Back 실행기
CDU_ACT.cduBack = () => { if (typeof _cduBackFn === 'function') _cduBackFn(); };
function act(name, ...args) {
  if (!args.length) return `data-act="${name}"`;
  return `data-act="${name}" data-arg='${JSON.stringify(args).replace(/'/g, "&#39;")}'`;
}
(function initCduDelegation() {
  const root = document.getElementById('cdu-wrap');
  if (!root) return;
  // 기본은 click. 볼륨 슬라이더처럼 누르는 즉시 반응해야 하는 요소는 data-on="pointerdown".
  const run = (e, kind) => {
    const el = e.target.closest('[data-act]');
    if (!el || !root.contains(el)) return;
    if ((el.dataset.on || 'click') !== kind) return;
    e.__actDone = true;    // 문서 리스너가 같은 클릭을 다시 처리하지 않게
    const fn = _actLookup(el.dataset.act, CDU_ACT, APP_ACT);
    if (typeof fn !== 'function') { console.warn('[CDU] 미등록 액션:', el.dataset.act); return; }
    let args = [];
    if (el.dataset.arg) {
      try { args = JSON.parse(el.dataset.arg); }
      catch (err) { console.warn('[CDU] 인자 파싱 실패:', el.dataset.arg); return; }
    }
    fn(...args.map(a => a === '$event' ? e : a === '$el' ? el : a));
  };
  root.addEventListener('click',       e => run(e, 'click'));
  root.addEventListener('pointerdown', e => run(e, 'pointerdown'));
})();

// ── CDU 캡슐화 ───────────────────────────────────────────────────────
// 이 IIFE 안의 이름 190여 개는 전역에 노출되지 않는다. 화면 버튼은 위에서 만든
// data-act 위임(CDU_ACT)으로 연결되므로 전역일 필요가 없다.
// 밖에서 실제로 쓰는 이름만 아래 '공개' 블록에서 명시적으로 내보낸다.

// CDU 화면들(클로저)은 09b-cdu-screens.js · 시작 위치 · 출발 공항은 09a-start.js 로 나눴다.
