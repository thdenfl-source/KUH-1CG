// ─────────────────────────────────────────────────────────────
// 10-tools.js — 화면 꺼짐 방지 · 공역 경보 · ENR · 접근절차 픽스 · 공역 오버레이
//   (단순화 3 — 지도 REC 항적 · 로그북 · FDR 파일 재생은 강평(28-debrief.js) 하나로 모았다)
// index.html 에서 분리한 조각. 클래식 스크립트라 전역 스코프를 공유하므로
// 로드 순서가 곧 실행 순서다. 순서를 바꾸면 동작이 달라진다.
// ─────────────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
//  화면 꺼짐 방지 (Wake Lock) — GPS/비행 중 자동 유지
// ═══════════════════════════════════════════════════════════════
let _wakeLock = null;
async function _wakeAcquire() {
  try {
    if (!_wakeLock && 'wakeLock' in navigator) {
      _wakeLock = await navigator.wakeLock.request('screen');
      _wakeLock.addEventListener('release', () => { _wakeLock = null; });
    }
  } catch(e) { _swallow(e); }
}
function _wakeRelease() {
  try { if (_wakeLock) { _wakeLock.release(); _wakeLock = null; } } catch(e) { _swallow(e); }
}
function _wakeWanted() { return gpsMode || S.running; }   // 비행 기록(28-debrief.js)도 이때 적는다
setInterval(() => { _wakeWanted() ? _wakeAcquire() : _wakeRelease(); }, 5000);
// 백그라운드 복귀 시 OS가 해제한 락 재획득
appOnShow(() => { if (_wakeWanted()) _wakeAcquire(); });

// ═══════════════════════════════════════════════════════════════
//  공역 접근/진입 경보 — 패널에서 켠(aspcOn) 구역 대상
// ═══════════════════════════════════════════════════════════════
const ASPC_WARN_NM = 3;          // 접근 경보 거리
let _aspcAlertState = {};        // id → 'in' | 'near' | undefined

// ── 경보 INHIBIT (공역경보 / HTAWS) ──
let inhibAspc = false, inhibTaws = false;
try {
  inhibAspc = lsGet('inhibAspc', null) === '1';
  inhibTaws = lsGet('inhibTaws', null) === '1';
} catch(e) { _swallow(e); }
function toggleInhibMenu(force) {
  const m = document.getElementById('inhib-menu');
  if (force === false) m.classList.remove('open');
  else m.classList.toggle('open');
  _inhibRender();
}
function toggleInhib(which) {
  if (which === 'aspc') {
    inhibAspc = !inhibAspc;
    lsSet('inhibAspc', inhibAspc ? '1' : '0');
    if (inhibAspc) { const el = document.getElementById('aspc-alert'); if (el) el.className = ''; _aspcAlertState = {}; }
  } else {
    inhibTaws = !inhibTaws;
    lsSet('inhibTaws', inhibTaws ? '1' : '0');
    if (inhibTaws) { const ta = document.getElementById('terrain-alert'); if (ta) ta.classList.remove('on'); }
  }
  _inhibRender();
}
function _inhibRender() {
  const a = document.getElementById('inhib-aspc-btn');
  const t = document.getElementById('inhib-taws-btn');
  if (a) { a.classList.toggle('inhibited', inhibAspc); a.querySelector('span').textContent = inhibAspc ? 'INHIBIT' : 'ON'; }
  if (t) { t.classList.toggle('inhibited', inhibTaws); t.querySelector('span').textContent = inhibTaws ? 'INHIBIT' : 'ON'; }
  const b = document.getElementById('inhib-btn');
  if (b) b.classList.toggle('inhib-active', inhibAspc || inhibTaws);
}
setTimeout(_inhibRender, 100);   // 초기 상태 반영

function _aspcPointIn(a, lat, lon) {
  if (a.circle) return distance(lat, lon, a.circle.c[0], a.circle.c[1]) <= a.circle.r;
  // ray casting
  const p = a.poly; let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const yi = p[i][0], xi = p[i][1], yj = p[j][0], xj = p[j][1];
    if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function _aspcDistNM(a, lat, lon) {
  if (a.circle) return Math.max(0, distance(lat, lon, a.circle.c[0], a.circle.c[1]) - a.circle.r);
  if (_aspcPointIn(a, lat, lon)) return 0;
  // 등장방형 근사 평면에서 점-선분 최소거리(NM)
  const k = Math.cos(lat * D2R);
  const px = lon * k * 60, py = lat * 60;
  let best = Infinity;
  const p = a.poly;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const ax = p[j][1] * k * 60, ay = p[j][0] * 60;
    const bx = p[i][1] * k * 60, by = p[i][0] * 60;
    const dx = bx - ax, dy = by - ay;
    const L2 = dx * dx + dy * dy;
    let t = L2 ? ((px - ax) * dx + (py - ay) * dy) / L2 : 0;
    t = clamp(t, 0, 1);
    const qx = ax + t * dx, qy = ay + t * dy;
    best = Math.min(best, Math.hypot(px - qx, py - qy));
  }
  return best;
}
function _aspcAlertCheck() {
  const el = document.getElementById('aspc-alert');
  if (!el) return;
  if (inhibAspc || !(gpsMode || S.running)) { if (el.className) el.className = ''; _aspcAlertState = {}; return; }
  let insideA = null, nearA = null, nearD = ASPC_WARN_NM;
  AIRSPACE_DB.forEach(a => {
    if (!aspcOn[a.id]) return;
    if (a.grp === 'FIR' || a.grp === 'KADIZ') return;   // 광역 경계는 진입 경보 제외
    const d = _aspcDistNM(a, S.lat, S.lon);
    if (d <= 0.001) { if (!insideA) insideA = a; }
    else if (d < nearD) { nearD = d; nearA = a; }
  });
  // 상태 전이 시에만 진동(반복 경보 방지)
  if (insideA) {
    if (_aspcAlertState[insideA.id] !== 'in') {
      _aspcAlertState = { [insideA.id]: 'in' };
      try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch(e) { _swallow(e); }
    }
    el.textContent = `⚠ ${insideA.name} 진입`;
    el.className = 'inside';
  } else if (nearA) {
    if (_aspcAlertState[nearA.id] !== 'near') {
      _aspcAlertState = { [nearA.id]: 'near' };
      try { navigator.vibrate && navigator.vibrate(150); } catch(e) { _swallow(e); }
    }
    el.textContent = `${nearA.name} 접근 ${uDist(nearD)}`;
    el.className = 'near';
  } else {
    _aspcAlertState = {};
    if (el.className) el.className = '';
  }
}
setInterval(() => { try { _aspcAlertCheck(); } catch(e) { _swallow(e); } }, 5000);

// ── ENR 항로 픽스 오버레이 — 좌표는 js/data/ifr-fixes.js ENR_FIX_RAW 하나(08-ifrdb.js ENR_FIXES 로 풀린다) ──

let _fixMarkers = [];
let fixLayerOn = false;
fixLayerOn = lsGet('fixLayerOn', null) === '1';

// ── 지도 심볼 공통 팝업: 좌표 확인·복사 / Flight Plan 추가 (+심볼별 추가 동작) ──
//   o = { title, color, name, lat, lon, sub, note, extra:[{label,onclick,fg,bg}] }
function _mapSymPopup(o) {
  const btn = 'cursor:pointer;border-radius:4px;padding:5px 8px;font-size:11px;font-weight:bold;text-align:center;flex:1;';
  const extra = (o.extra || []).map(e =>
    `<span onclick="${e.onclick}" style="${btn}background:${e.bg};color:${e.fg};border:1px solid ${e.fg}55;">${e.label}</span>`).join('');
  return `<div style="font-family:-apple-system,Segoe UI,Arial,sans-serif;font-size:11px;color:#333;line-height:1.5;min-width:210px;">` +
    `<div style="color:${o.color};font-weight:bold;font-size:13px;margin-bottom:2px;">${o.title}</div>` +
    (o.sub ? `<div style="color:#555;font-size:10px;margin-bottom:2px;">${o.sub}</div>` : '') +
    `<div style="color:#333;">${decToDMS(o.lat, true)} ${decToDMS(o.lon, false)}</div>` +
    `<div style="color:#777;font-size:10px;">${o.lat.toFixed(5)}, ${o.lon.toFixed(5)}</div>` +
    (o.note ? `<div style="color:#b26a00;font-size:10px;margin-top:2px;">${o.note}</div>` : '') +
    `<div style="display:flex;gap:5px;margin-top:6px;">` +
      `<span onclick="fixCopyCoord(this,'${o.name}',${o.lat},${o.lon})" style="${btn}background:#eef3f7;color:#3b5a70;border:1px solid #3b5a7055;">📋 좌표 복사</span>` +
      // 이미 비행계획에 들어 있는 지점에는 '플랜 추가' 를 주지 않는다(같은 점이 둘 생긴다)
      (o.noAdd ? '' :
        `<span onclick="fixAddToPlan('${o.name}',${o.lat},${o.lon})" style="${btn}background:#e3f2ee;color:#00796b;border:1px solid #00796b55;">✈ 플랜 추가</span>`) +
    `</div>` +
    (extra ? `<div style="display:flex;gap:5px;margin-top:5px;">${extra}</div>` : '') +
    `</div>`;
}
// ── 항로 픽스 팝업 ──
function _fixPopupHtml(name, lat, lon) {
  return _mapSymPopup({ title: `▲ ${name}`, color: '#00788a', name, lat, lon });
}
// ── 지도 공항 ↔ CDU INFO 연결 ──
// AIRFIELD_INFO는 2자리 코드에서 'RK'+code로 ICAO를 파생하는데, 군 비행장 일부는
// 이 규칙이 AIRPORTS_KR의 ICAO와 어긋난다(예: 이천 = INFO 'RN' → RKRN vs 지도 RKUC).
// 그래서 ICAO로 먼저 찾고, 실패하면 공항 명칭으로 한 번 더 찾는다.
function _afldIndexOf(icao) {
  try {
    let i = AIRFIELD_INFO.findIndex(a => _afldIcao(a) === icao);
    if (i >= 0) return i;
    const nm = (typeof APT_NAME !== 'undefined') ? APT_NAME[icao] : '';
    if (nm) i = AIRFIELD_INFO.findIndex(a => a.name === nm || a.name.startsWith(nm));
    return i;
  } catch(e) { return -1; }
}
// 지도의 비행계획 웨이포인트 → CDU 의 그 지점 카드로
// 공항·VOR 은 팝업에서 곧장 상세로 갈 수 있는데 웨이포인트만 갈 데가 없었다.
function _mapOpenWpt(i) {
  try { leafMap.closePopup(); } catch(e) { _swallow(e); }
  if (i < 0 || i >= S.wps.length) return;
  if (!panelSides().some(k => panelGet(k) === 'cdu' || panelGet(k) === 'plan')) selectPanel(quadMode ? 'bot' : tripleMode ? 'mid' : 'right', 'cdu');
  try { openFlightPlan(); fpWptOpen(i); } catch(e) { _swallow(e); }
}
function _mapOpenAirfield(icao) {
  try { leafMap.closePopup(); } catch(e) { _swallow(e); }
  const i = _afldIndexOf(icao);
  if (i < 0) return;
  if (!panelSides().some(k => panelGet(k) === 'cdu' || panelGet(k) === 'plan')) selectPanel(quadMode ? 'bot' : tripleMode ? 'mid' : 'right', 'cdu');
  try { openAirfield(i); } catch(e) { _swallow(e); }
}
// INFO 목록에 있고, 공개 비행장이거나 잠금 해제된 경우에만 '공항 정보' 버튼을 준다(보안)
function _aptInfoAvailable(icao) {
  try {
    const i = _afldIndexOf(icao);
    if (i < 0) return false;
    const a = AIRFIELD_INFO[i];
    return !!a.pub || _afldUnlocked;
  } catch(e) { return false; }
}
// 지도 팝업 → 기존 METAR/TAF 팝업으로 전환
function mapAptWx(icao, lat, lon) {
  try { leafMap.closePopup(); } catch(e) { _swallow(e); }
  try { showAptWx(icao, APT_NAME[icao] || '', [lat, lon]); } catch(e) { _swallow(e); }
}
// 지도 VOR 팝업 → NAV1/NAV2 튜닝
function mapTuneNav(navId, freq, id) {
  try { setNavRadio(navId, freq, id); } catch(e) { _swallow(e); }
  try { leafMap.closePopup(); } catch(e) { _swallow(e); }
}
// 클립보드 복사(비보안·구형 환경 폴백 포함) + 버튼 피드백
function fixCopyCoord(el, name, lat, lon) {
  const txt = `${name} ${decToDMS(lat, true)} ${decToDMS(lon, false)} (${lat.toFixed(5)}, ${lon.toFixed(5)})`;
  const done = ok => {
    if (!el) return;
    const orig = el.textContent;
    el.textContent = ok ? '✓ 복사됨' : '복사 실패';
    setTimeout(() => { try { el.textContent = orig; } catch(e) { _swallow(e); } }, 1200);
  };
  try {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(txt).then(() => done(true), () => done(false));
      return;
    }
  } catch(e) { _swallow(e); }
  try {   // 폴백: 임시 textarea + execCommand
    const ta = document.createElement('textarea');
    ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    done(ok);
  } catch(e) { done(false); }
}
// 픽스를 비행계획 웨이포인트로 추가
function fixAddToPlan(name, lat, lon) {
  pushWP({ ident: name, lat, lon });
  try { leafMap.closePopup(); } catch(e) { _swallow(e); }
}

function _drawFixLayer() {
  _clearFixLayer();
  ENR_FIXES.forEach(f => {
    const icon = L.divIcon({
      html: `<div style="position:relative;">
        <div style="position:absolute;left:-10px;top:-11px;width:30px;height:30px;"></div>
        <div style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-bottom:9px solid #26c6da;filter:drop-shadow(0 0 1.5px #000);"></div>
        <div style="position:absolute;left:11px;top:-2px;color:#4dd0e1;font-size:8px;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica Neue,Arial,sans-serif;font-weight:bold;white-space:nowrap;text-shadow:1px 1px 2px #000;">${f.name}</div>
      </div>`,
      iconSize: [10, 9], iconAnchor: [5, 5], className: ''
    });
    const mk = L.marker([f.lat, f.lon], { icon, interactive: true });
    mk.bindPopup(_fixPopupHtml(f.name, f.lat, f.lon), { maxWidth: 260 });
    mk.addTo(leafMap);
    _fixMarkers.push(mk);
  });
}
function _clearFixLayer() {
  _fixMarkers.forEach(m => { try { leafMap.removeLayer(m); } catch(e){ _swallow(e); } });
  _fixMarkers = [];
}
// ── 접근절차 픽스 ─────────────────────────────────────────────
// 한서대학교 태안비행장 비행절차(2025-09-01) 별첨 7 "주요 Point 좌표" 기재값.
// 문서에 함께 적힌 기준점 라디얼/거리와 대조해 검증했다(거리 오차 0.01NM 이내,
// 방위차 +0.7°는 앱의 자편차 -9° 와 현지 실제 편차의 차이).
//   MAGUM = RWY16 시단, GOSUM = RWY34 시단 (제2장 제1절 6항과 일치)
// ※ RNP 접근절차 자체는 문서상 "훈련 목적용이며 공식 인가 절차가 아님" 이라
//   IFR_DB(절차)에는 넣지 않고, 지도 표시용 좌표로만 둔다.
const APP_FIX_DB = [
  { grp:'태안 RNP 16', name:'BACKA', lat:36.784667, lon:126.286167, note:'SOWON 070R 5NM' },
  { grp:'태안 RNP 16', name:'SOWON', lat:36.745167, lon:126.194500, note:'MAGUM 340R 10NM' },
  { grp:'태안 RNP 16', name:'MOSAN', lat:36.671833, lon:126.244000, note:'MAGUM 340R 5NM · FAF 1500ft' },
  { grp:'태안 RNP 16', name:'MAGUM', lat:36.598500, lon:126.293167, note:'RWY 16 시단' },
  { grp:'태안 RNP 34', name:'KWANG', lat:36.482000, lon:126.489333, note:'YUMOK 070R 5NM' },
  { grp:'태안 RNP 34', name:'YUMOK', lat:36.442500, lon:126.398000, note:'GOSUM 160R 10NM' },
  { grp:'태안 RNP 34', name:'CASLE', lat:36.516000, lon:126.349000, note:'GOSUM 160R 5NM · FAF 1500ft' },
  { grp:'태안 RNP 34', name:'GOSUM', lat:36.589333, lon:126.299833, note:'RWY 34 시단' },
  { grp:'태안 IFR',    name:'KODOK', lat:36.782806, lon:126.695472, note:'SOT 229R 24.7D' },
  { grp:'태안 IFR',    name:'NAMPO', lat:36.386111, lon:126.759722, note:'SAN 154R 23.4D' },
  { grp:'태안 IFR',    name:'SAN',   lat:36.710000, lon:126.482333, note:'서산 TACAN · ILS I-SAN 111.50' },
  // NOROO(N37°17'46" E127°19'09", KSM 141R 13.5D)는 문서 표에 취소선이 그어져 있어 제외.
  // PDF 벡터 검사에서 그 행의 모든 셀에만 가로 취소선이 걸린 것을 확인했다.
];
let _appFixMarkers = [];
let appFixOn = {};
try { appFixOn = lsJson('appFixOn', {}) || {}; } catch(e) { appFixOn = {}; }
const _appFixGrps = () => { const g = []; APP_FIX_DB.forEach(f => { if (!g.includes(f.grp)) g.push(f.grp); }); return g; };
const _appFixAnyOn = () => _appFixGrps().some(g => appFixOn[g]);

function _drawAppFixLayer() {
  _clearAppFixLayer();
  APP_FIX_DB.filter(f => appFixOn[f.grp]).forEach(f => {
    const icon = L.divIcon({
      html: `<div style="position:relative;">
        <div style="position:absolute;left:-10px;top:-11px;width:30px;height:30px;"></div>
        <div style="width:9px;height:9px;border:1.6px solid #ffb74d;transform:rotate(45deg);filter:drop-shadow(0 0 1.5px #000);"></div>
        <div style="position:absolute;left:13px;top:-3px;color:#ffb74d;font-size:8px;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica Neue,Arial,sans-serif;font-weight:bold;white-space:nowrap;text-shadow:1px 1px 2px #000;">${f.name}</div>
      </div>`,
      iconSize: [12, 12], iconAnchor: [6, 6], className: ''
    });
    const mk = L.marker([f.lat, f.lon], { icon, interactive: true });
    mk.bindPopup(_mapSymPopup({ title: `◇ ${f.name}`, color: '#b26a00', name: f.name,
      lat: f.lat, lon: f.lon, sub: f.grp, note: f.note }), { maxWidth: 260 });
    mk.addTo(leafMap);
    _appFixMarkers.push(mk);
  });
}
function _clearAppFixLayer() {
  _appFixMarkers.forEach(m => { try { leafMap.removeLayer(m); } catch(e){ _swallow(e); } });
  _appFixMarkers = [];
}

// ── FIX 패널 (ENR 항로 픽스 / 접근절차 픽스) ──
function toggleFixPanel() {
  const p = document.getElementById('fix-panel');
  const open = !p.classList.contains('open');
  p.classList.toggle('open', open);
  if (open) _fixRenderPanel();
  _fixUpdateBtn();
}
function _fixUpdateBtn() {
  const p = document.getElementById('fix-panel');
  document.getElementById('fix-btn')
    .classList.toggle('active', fixLayerOn || _appFixAnyOn() || (p && p.classList.contains('open')));
}
function toggleFixLayer() {
  fixLayerOn = !fixLayerOn;
  if (fixLayerOn) _drawFixLayer(); else _clearFixLayer();
  lsSet('fixLayerOn', fixLayerOn ? '1' : '0');
  _fixRenderPanel(); _fixUpdateBtn();
}
function toggleAppFixGrp(grp) {
  appFixOn[grp] = !appFixOn[grp];
  _drawAppFixLayer();
  lsSetJson('appFixOn', appFixOn);
  _fixRenderPanel(); _fixUpdateBtn();
}
function _fixRenderPanel() {
  const p = document.getElementById('fix-panel');
  if (!p || !p.classList.contains('open')) return;
  let html = `<div class="fixp-hdr">항로 픽스</div>
    <label><input type="checkbox" ${fixLayerOn ? 'checked' : ''} onchange="toggleFixLayer()">
      <span style="color:#26c6da;">▲</span> ENR 항로 픽스 <span style="color:#678;">(${ENR_FIXES.length})</span></label>
    <div class="fixp-hdr" style="margin-top:6px;">접근절차 픽스</div>`;
  _appFixGrps().forEach(g => {
    const n = APP_FIX_DB.filter(f => f.grp === g).length;
    html += `<label><input type="checkbox" ${appFixOn[g] ? 'checked' : ''} onchange="toggleAppFixGrp('${g}')">
      <span style="color:#ffb74d;">◇</span> ${g} <span style="color:#678;">(${n})</span></label>`;
  });
  html += `<div style="color:#5a7a80;font-size:8px;line-height:1.5;padding:6px 3px 0;">
    태안 접근절차 픽스는 한서대 태안비행장 비행절차(2025-09-01) 별첨 7 기재 좌표입니다.
    RNP 절차는 문서상 훈련 목적용이라 IFR 절차 DB에는 넣지 않았습니다.</div>`;
  p.innerHTML = html;
}
// 저장된 상태 복원
if (fixLayerOn) { try { _drawFixLayer(); } catch(e) { _swallow(e); } }
try { if (_appFixAnyOn()) _drawAppFixLayer(); } catch(e) { _swallow(e); }
try { _fixUpdateBtn(); } catch(e) { _swallow(e); }

// AIRFIELD_INFO 는 js/data/airfield-info.js 로 분리했다(로드 순서상 이 파일보다 먼저 실행된다).

// ENR_ROUTES 는 js/data/enr-routes.js 로 분리했다 — 경유점은 이름만 두고 좌표는 08-ifrdb.js 가 픽스 · VOR 에서 채운다.

let _awyLayers = [];
// 카테고리별 표시 상태: Conventional 항로 / RNAV 항로 / VOR 표지소
let awyCat = { conv: false, rnav: false, vor: false, aptvor: false, loc: false };
try {
  const s = lsJson('awyCat', null);
  // 이전 버전은 VOR이 한 항목이었으므로, 저장값에 aptvor가 없으면 vor 상태를 물려받는다
  if (s) awyCat = { conv: !!s.conv, rnav: !!s.rnav, vor: !!s.vor, loc: !!s.loc,
                    aptvor: s.aptvor === undefined ? !!s.vor : !!s.aptvor };
} catch(e) { _swallow(e); }

// 경유점 → 좌표 (VOR는 id 참조, 그 외는 내장 좌표)
function _awyWpCoord(w) {
  if (w.vor) {
    const v = ENR_VORS.find(x => x.id === w.n);
    return v ? [v.lat, v.lon] : null;
  }
  return (w.lat != null && w.lon != null) ? [w.lat, w.lon] : null;
}
function _drawAwyLayer() {
  _clearAwyLayer();
  // 항로선 (CONV=녹색, RNAV=하늘색) — 카테고리별 표시
  ENR_ROUTES.forEach(r => {
    if (r.type === 'RNAV' ? !awyCat.rnav : !awyCat.conv) return;
    const coordsAll = r.wps.map(_awyWpCoord);   // 경유점 인덱스 보존(미해결=null)
    const coords = coordsAll.filter(Boolean);
    if (coords.length < 2) return;
    const color = r.type === 'RNAV' ? '#4dd0e1' : '#8bc34a';
    const pl = L.polyline(coords, { color, weight: 2, opacity: 0.85 });
    pl.bindTooltip(`${r.route} (${r.type}) · ${r.wps.map(w => w.n).join(' – ')}`, { sticky: true });
    pl.bindPopup(`<div style="font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica Neue,Arial,sans-serif;font-size:12px;"><b style="color:${r.type === 'RNAV' ? '#00838f' : '#558b2f'};">${r.route}</b> <span style="color:#888;font-size:10px;">(${r.type})</span><br>${r.wps.map(w => w.n).join(' → ')}</div>`, { maxWidth: 280 });
    pl.addTo(leafMap); _awyLayers.push(pl);
    // 항로명 라벨 — 모든 구간 중앙에 표시(어느 구간에서 봐도 항로명 확인 가능)
    for (let i = 0; i < coords.length - 1; i++) {
      const midLat = (coords[i][0] + coords[i + 1][0]) / 2;
      const midLon = (coords[i][1] + coords[i + 1][1]) / 2;
      const lbl = L.marker([midLat, midLon], {
        icon: L.divIcon({
          html: `<div style="color:${color};font-size:9px;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica Neue,Arial,sans-serif;font-weight:bold;white-space:nowrap;text-shadow:1px 1px 2px #000;background:rgba(0,0,0,0.55);padding:0 3px;border-radius:3px;transform:translate(-50%,-50%);">${r.route}</div>`,
          iconSize: [0, 0], className: ''
        }), interactive: false
      });
      lbl.addTo(leafMap); _awyLayers.push(lbl);
    }
    // 경유 픽스 점 + 이름 (FIX 레이어를 켜지 않아도 항로 경유점 확인 가능)
    r.wps.forEach((w, i) => {
      if (!coordsAll[i] || w.vor) return;   // VOR은 별도 육각형 심볼로 표시됨
      const mk = L.circleMarker(coordsAll[i], {
        radius: 3.5, color: '#fff', weight: 1, fillColor: color, fillOpacity: 1
      });
      mk.bindTooltip(`${w.n} (${r.route})`, { sticky: true });
      mk.bindPopup(_mapSymPopup({
        title: `▲ ${w.n}`, color: '#00788a', name: w.n,
        lat: coordsAll[i][0], lon: coordsAll[i][1], sub: `항로 ${r.route}`
      }), { maxWidth: 260 });
      mk.addTo(leafMap); _awyLayers.push(mk);
      const nmLbl = L.marker(coordsAll[i], {
        icon: L.divIcon({
          html: `<div style="color:#eee;font-size:8px;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica Neue,Arial,sans-serif;font-weight:bold;white-space:nowrap;text-shadow:1px 1px 2px #000;transform:translate(7px,-11px);">${w.n}</div>`,
          iconSize: [0, 0], className: ''
        }), interactive: false
      });
      nmLbl.addTo(leafMap); _awyLayers.push(nmLbl);
    });
  });
  // VOR 표지소 — 항로(ENR 4.1) VOR과 비행장 VOR을 각각 제어
  _drawVorGroup(enrVorList(),  '#8bc34a', '#aed581');   // 항로 VOR (연두)
  _drawVorGroup(aptVorList(),  '#ffb74d', '#ffcc80');   // 비행장 VOR (호박색)
  _drawLocGroup(locList());                             // 로컬라이저 (분홍)
}
function locList() { return awyCat.loc ? (typeof LOC_STATIONS !== 'undefined' ? LOC_STATIONS : []) : []; }
// 로컬라이저 — VOR 처럼 심볼 + 식별부호를 띄운다. 다만 LOC 는 '방향을 가진'
// 시설이라 접근 코스 쪽으로 뾰족한 삼각형으로 그려 VOR 육각형과 구별한다.
// 안테나는 접근하는 쪽의 반대편 끝(활주로 너머)에 있다 — 그림에서 그렇게 보인다.
function _drawLocGroup(list) {
  const col = '#f06292', lblCol = '#f8bbd0';
  list.forEach(v => {
    // 삼각형이 '항공기가 들어오는 쪽' 을 가리키도록 코스의 반대로 돌린다
    const rot = normA(toTrue(v.crs) + 180);
    const icon = L.divIcon({
      html: `<div style="position:relative;">
        <div style="width:12px;height:12px;background:${col};filter:drop-shadow(0 0 1.5px #000);
                    clip-path:polygon(50% 0,100% 100%,0 100%);transform:rotate(${rot}deg);"></div>
        <div style="position:absolute;left:15px;top:-1px;color:${lblCol};font-size:8px;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica Neue,Arial,sans-serif;font-weight:bold;white-space:nowrap;text-shadow:1px 1px 2px #000;">${v.id} ${v.freq}</div>
      </div>`,
      iconSize: [12, 12], iconAnchor: [6, 6], className: ''
    });
    const mk = L.marker([v.lat, v.lon], { icon });
    mk.bindTooltip(`${v.name} RWY ${v.rwy} LOC (${v.id})<br>${v.freq} MHz · 접근 ` +
                   `${String(v.crs).padStart(3,'0')}°M${v.crsSrc ? '(산출)' : ''}`, { sticky: true });
    const dmeTxt = v.dme ? ` · DME CH ${v.dme.ch}` : '';
    // 접근 코스가 AIP 게재값이 아니면 어디서 낸 값인지 밝힌다
    const SRC = { pair: '반대편 LOC 안테나로 산출(±1°)',
                  gp:   'GP 안테나로 산출(±3°)',
                  rwy:  '활주로 표기값' };
    const crsNote = v.crsSrc ? ` · 접근 코스는 ${SRC[v.crsSrc] || '산출값'}` : '';
    mk.bindPopup(_mapSymPopup({
      title: `◮ ${v.id}`, color: col, name: v.id, lat: v.lat, lon: v.lon,
      sub: `${v.name} RWY ${v.rwy} LOC · ${v.freq} MHz · 접근 ${String(v.crs).padStart(3,'0')}°M` +
           (v.crsSrc ? '(산출)' : '') + (v.cat ? ` · ILS CAT ${v.cat}` : '') + dmeTxt,
      note: '※ 안테나는 활주로 반대편 끝에 있습니다' + crsNote,
      extra: [
        { label: 'NAV1 튜닝', onclick: `mapTuneNav('NAV1','${v.freq}','${v.id}')`, fg: '#3b5a70', bg: '#eef3f7' },
        { label: 'NAV2 튜닝', onclick: `mapTuneNav('NAV2','${v.freq}','${v.id}')`, fg: '#3b5a70', bg: '#eef3f7' },
      ]
    }), { maxWidth: 280 });
    mk.addTo(leafMap); _awyLayers.push(mk);
  });
}
// AWY 패널 분류용 목록
function enrVorList() { return awyCat.vor    ? ENR_VORS.filter(v => !v.apt) : []; }
// 비행장 VOR은 AIP 게재 항행표지이므로 잠금 없이 모두 표시(군 비행장 포함).
// CDU INFO 화면의 ALL 코드 게이트는 비행장 상세정보에만 적용되며 이 레이어와 무관하다.
function _aptVorVisible(v) { return !!v.apt; }
function aptVorList() { return awyCat.aptvor ? ENR_VORS.filter(_aptVorVisible) : []; }
// 육각형 심볼 + ID·주파수 라벨. 좌표가 공항 기준점 근사값(src:'ARP')이면 속을 비워 구분한다.
function _drawVorGroup(list, col, lblCol) {
  list.forEach(v => {
    const approx = v.src === 'ARP';
    const body = approx
      ? `<div style="width:13px;height:13px;background:${col};clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);opacity:0.35;filter:drop-shadow(0 0 1.5px #000);"></div>`
      : `<div style="width:13px;height:13px;background:${col};clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);filter:drop-shadow(0 0 1.5px #000);"></div>`;
    const icon = L.divIcon({
      html: `<div style="position:relative;">${body}
        <div style="position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px 0 0 -2px;background:#0a0a0a;border-radius:50%;"></div>
        <div style="position:absolute;left:16px;top:-1px;color:${lblCol};font-size:8px;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica Neue,Arial,sans-serif;font-weight:bold;white-space:nowrap;text-shadow:1px 1px 2px #000;">${v.id}${v.freq ? ' ' + v.freq : ''}</div>
      </div>`,
      iconSize: [13, 13], iconAnchor: [6, 6], className: ''
    });
    const mk = L.marker([v.lat, v.lon], { icon });
    mk.bindTooltip(`${v.name} (${v.id})${v.freq ? '<br>' + v.freq + ' MHz' : ''}`, { sticky: true });
    mk.bindPopup(_mapSymPopup({
      title: `⬡ ${v.id}`, color: col, name: v.id, lat: v.lat, lon: v.lon,
      sub: `${v.name}${v.freq ? ' · ' + v.freq + ' MHz' : ''}`,
      note: approx ? '※ 좌표는 공항 기준점 근사값' : '',
      extra: v.freq ? [
        { label: 'NAV1 튜닝', onclick: `mapTuneNav('NAV1','${v.freq}','${v.id}')`, fg: '#3b5a70', bg: '#eef3f7' },
        { label: 'NAV2 튜닝', onclick: `mapTuneNav('NAV2','${v.freq}','${v.id}')`, fg: '#3b5a70', bg: '#eef3f7' },
      ] : []
    }), { maxWidth: 280 });
    mk.addTo(leafMap); _awyLayers.push(mk);
  });
}
function _clearAwyLayer() {
  _awyLayers.forEach(l => { try { leafMap.removeLayer(l); } catch(e){ _swallow(e); } });
  _awyLayers = [];
}
function _awySave() { lsSetJson('awyCat', awyCat); }
function _awyUpdateBtn() {
  const any = awyCat.conv || awyCat.rnav || awyCat.vor || awyCat.aptvor || awyCat.loc;
  const p = document.getElementById('awy-panel');
  document.getElementById('awy-btn').classList.toggle('active', any || (p && p.classList.contains('open')));
}
function toggleAwyCat(k) {
  awyCat[k] = !awyCat[k];
  _drawAwyLayer(); _awySave(); _awyUpdateBtn(); _awyRenderPanel();
}
function _awySetAll(on) {
  awyCat = { conv: on, rnav: on, vor: on, aptvor: on, loc: on };
  _drawAwyLayer(); _awySave(); _awyUpdateBtn(); _awyRenderPanel();
}
function _awyRenderPanel() {
  const p = document.getElementById('awy-panel'); if (!p) return;
  const rows = [
    ['conv', 'Conventional 항로', '#8bc34a', ENR_ROUTES.filter(r=>r.type==='CONV').length + '개'],
    ['rnav', 'RNAV(Area) 항로',   '#4dd0e1', ENR_ROUTES.filter(r=>r.type==='RNAV').length + '개'],
    ['vor',    '항로(ENR) VOR', '#aed581', ENR_VORS.filter(v=>!v.apt).length + '개소'],
    ['aptvor', '비행장 VOR',    '#ffb74d', ENR_VORS.filter(_aptVorVisible).length + '개소'],
    ['loc',    '로컬라이저(LOC)', '#f06292',
      (typeof LOC_STATIONS !== 'undefined' ? LOC_STATIONS.length : 0) + '개소'],
  ];
  p.innerHTML = `<div class="aspc-grp" style="color:#8bc34a;">항로(AWY) 표시
      <div style="flex-shrink:0;"><span onclick="_awySetAll(true)">모두</span><span onclick="_awySetAll(false)">해제</span></div></div>` +
    rows.map(([k, nm, col, cnt]) =>
      `<label class="aspc-item"><input type="checkbox" ${awyCat[k] ? 'checked' : ''} onchange="toggleAwyCat('${k}')">
        <span style="color:${col};">■</span> ${nm} <span style="color:#666;font-size:8px;">${cnt}</span></label>`).join('');
}
function toggleAwyLayer() {   // AWY 버튼 → 카테고리 패널 열기/닫기
  const p = document.getElementById('awy-panel');
  const open = !p.classList.contains('open');
  p.classList.toggle('open', open);
  if (open) _awyRenderPanel();
  _awyUpdateBtn();
}
// 저장된 상태 복원
try { _drawAwyLayer(); _awyUpdateBtn(); } catch(e) { _swallow(e); }

// AIRSPACE_DB 는 js/data/airspace.js 로 분리했다(로드 순서상 이 파일보다 먼저 실행된다).

// ── 공역(Airspace) 오버레이 — 항목별 시현/미시현 ──
const _aspcColors={};
(function(){ const pal=['#26a69a','#ef5350','#42a5f5','#ffa726','#ab47bc','#66bb6a','#ec407a','#8d6e63','#78909c','#d4e157','#5c6bc0','#ff7043','#29b6f6','#9ccc65','#f06292','#ffca28','#26c6da','#7e57c2','#c0ca33','#8bc34a','#e57373'];
  let i=0; AIRSPACE_DB.forEach(a=>{ if(!(a.grp in _aspcColors)) _aspcColors[a.grp]=pal[i++%pal.length]; });})();
const _aspcLayers={};   // id -> [layers]
let aspcOn={};
aspcOn = lsJson('aspcOn', {});

function _aspcDraw(item){
  _aspcClear(item.id);
  const color=_aspcColors[item.grp];
  const tip=`${item.grp} · ${item.name}`+(item.alt?`<br>${item.alt}`:'');
  const ls=[];
  // 모든 공역은 테두리만 그린다 — 내부를 채우면 그 위의 심볼(FIX·VOR·공항)을 터치할 수 없다.
  // 테두리 선 자체는 터치 가능하게 두어 공역 정보 툴팁을 유지한다.
  // 단 FIR·KADIZ는 경계선이 워낙 길어 다른 요소와 겹치므로 선까지 클릭 통과시킨다.
  const lineOnly = (item.grp === 'FIR' || item.grp === 'KADIZ');
  const style = { color, weight:1.5, opacity:0.9, fill:false, interactive: !lineOnly };
  let sh = null;
  if(item.poly)        sh = L.polygon(item.poly, style);
  else if(item.circle) sh = L.circle(item.circle.c, Object.assign({ radius:item.circle.r*NM2M }, style));
  if(sh){
    if(!lineOnly) sh.bindTooltip(tip,{sticky:true});
    sh.addTo(leafMap); ls.push(sh);
  }
  _aspcLayers[item.id]=ls;
}
function _aspcClear(id){ (_aspcLayers[id]||[]).forEach(l=>{try{leafMap.removeLayer(l);}catch(e){ _swallow(e); }}); _aspcLayers[id]=[]; }
function _aspcSave(){ lsSetJson('aspcOn', aspcOn); }
function toggleAspcItem(id){
  aspcOn[id]=!aspcOn[id];
  const item=AIRSPACE_DB.find(a=>a.id===id);
  if(aspcOn[id]&&item) _aspcDraw(item); else _aspcClear(id);
  _aspcSave(); _aspcUpdateBtn();
}
function _aspcGroupSet(grp,on){
  AIRSPACE_DB.filter(a=>a.grp===grp).forEach(a=>{
    aspcOn[a.id]=on;
    if(on)_aspcDraw(a); else _aspcClear(a.id);
    const cb=document.getElementById('aspc-cb-'+a.id); if(cb)cb.checked=on;
  });
  _aspcSave(); _aspcUpdateBtn();
  _aspcRenderPanel();   // 헤더 ON 카운트 갱신
}
function _aspcUpdateBtn(){
  const any=AIRSPACE_DB.some(a=>aspcOn[a.id]);
  document.getElementById('aspc-btn').classList.toggle('active',any||document.getElementById('aspc-panel').classList.contains('open'));
}
const _aspcOpen = {};   // 그룹 펼침 상태 (기본: 모두 접힘)
function _aspcToggleGrp(g){
  _aspcOpen[g] = !_aspcOpen[g];
  _aspcRenderPanel();
}
function _aspcRenderPanel(){
  const p=document.getElementById('aspc-panel');
  const grps=[]; AIRSPACE_DB.forEach(a=>{ if(!grps.includes(a.grp)) grps.push(a.grp); });
  let html='';
  grps.forEach(g=>{
    const col=_aspcColors[g];
    const open=!!_aspcOpen[g];
    const onCnt=AIRSPACE_DB.filter(a=>a.grp===g&&aspcOn[a.id]).length;
    html+=`<div class="aspc-grp" style="color:#fff;cursor:pointer;" onclick="_aspcToggleGrp('${g}')">
      <span style="border:none;background:none;padding:0;margin:0;color:#fff;font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${open?'▼':'▶'} <span style="color:${col};">■</span> ${g}${onCnt?` <b style=\"color:#fff;\">(${onCnt})</b>`:''}</span>
      <div style="flex-shrink:0;" onclick="event.stopPropagation()"><span onclick="_aspcGroupSet('${g}',true)">모두</span><span onclick="_aspcGroupSet('${g}',false)">해제</span></div></div>`;
    if(open){
      AIRSPACE_DB.filter(a=>a.grp===g).forEach(a=>{
        html+=`<label class="aspc-item"><input type="checkbox" id="aspc-cb-${a.id}" ${aspcOn[a.id]?'checked':''} onchange="toggleAspcItem('${a.id}')">
          <span style="color:${col};">■</span> ${a.name}${a.alt?` <span style=\"color:#666;font-size:8px;\">${a.alt}</span>`:''}</label>`;
      });
    }
  });
  p.innerHTML=html;
}
function toggleAspcPanel(){
  const p=document.getElementById('aspc-panel');
  const open=!p.classList.contains('open');
  p.classList.toggle('open',open);
  if(open)_aspcRenderPanel();
  _aspcUpdateBtn();
}
// 저장된 표시 상태 복원
try { AIRSPACE_DB.forEach(a=>{ if(aspcOn[a.id]) _aspcDraw(a); }); _aspcUpdateBtn(); } catch(e){ _swallow(e); }

// Flight Plan IFR DB(IFR_FIXES · IFR_AIRWAYS)를 AIP ENR 자료로 맞추는 일은 08-ifrdb.js syncIfrDbFromAip 가 한다.
// ── 이어지는 부분은 10b-notam.js ──
