// ─────────────────────────────────────────────────────────────
// 04-map.js — 2D 지도 · 3D 지형
// index.html 에서 분리한 조각. 클래식 스크립트라 전역 스코프를 공유하므로
// 로드 순서가 곧 실행 순서다. 순서를 바꾸면 동작이 달라진다.
// ─────────────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════
// MAP
// ══════════════════════════════════════════════════════
const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:18});
const satLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {maxZoom:19});
let currentLayer = 'sat';
const leafMap = L.map('map',{center:[37.3895,126.6550],zoom:12,zoomControl:false,attributionControl:false});
L.control.zoom({position:'bottomright'}).addTo(leafMap);
// 바탕 타일은 첫 화면이 다 선 뒤(window load) 붙인다(효율 5) — 타일 서버가 느려도 앱 시작 · 'load'(서비스 워커 등록)가 늦어지지 않게.
//   그 사이 SAT/MAP 을 바꿨으면 고른 쪽을 붙인다(이미 붙어 있으면 그대로)
function _baseLayerAdd() {
  const want = currentLayer === 'osm' ? osmLayer : satLayer;
  if (!leafMap.hasLayer(want)) want.addTo(leafMap);
}
if (document.readyState === 'complete') _baseLayerAdd();
else window.addEventListener('load', () => { try { _baseLayerAdd(); } catch (e) { _swallow(e); } }, { once: true });

// Custom dual-unit scale bar (km + NM)
L.Control.DualScale = L.Control.extend({
  options: { position: 'bottomleft', maxWidth: 120 },
  onAdd(map) {
    const div = L.DomUtil.create('div', 'vfr-scale');
    this._kmRow = L.DomUtil.create('div', 'vfr-scale-row', div);
    this._kmBar = L.DomUtil.create('div', 'vfr-scale-bar vfr-scale-km', this._kmRow);
    this._kmLbl = L.DomUtil.create('span', '', this._kmRow);
    this._nmRow = L.DomUtil.create('div', 'vfr-scale-row', div);
    this._nmBar = L.DomUtil.create('div', 'vfr-scale-bar vfr-scale-nm', this._nmRow);
    this._nmLbl = L.DomUtil.create('span', '', this._nmRow);
    map.on('zoomend moveend', this._update, this);
    this._update();
    return div;
  },
  _mpp() {
    const z = this._map.getZoom(), lat = this._map.getCenter().lat;
    return 156543.03392 * Math.cos(lat * D2R) / Math.pow(2, z);
  },
  _nice(maxM, unitM, unit) {
    const steps = [0.01,0.02,0.05,0.1,0.2,0.5,1,2,5,10,20,50,100,200,500,1000];
    const maxU = maxM / unitM;
    // largest clean step that fits within maxWidth (≤ maxU)
    let v = steps[0];
    for (const s of steps) { if (s <= maxU) v = s; else break; }
    return { px: v * unitM / this._mpp(), label: v + ' ' + unit };
  },
  _update() {
    const maxM = this.options.maxWidth * this._mpp();
    const km = this._nice(maxM, 1000, 'km');
    const nm = this._nice(maxM, NM2M, 'NM');
    this._kmBar.style.width = Math.min(km.px, this.options.maxWidth) + 'px';
    this._kmLbl.textContent = km.label;
    this._nmBar.style.width = Math.min(nm.px, this.options.maxWidth) + 'px';
    this._nmLbl.textContent = nm.label;
  }
});
new L.Control.DualScale().addTo(leafMap);

// ── 단일 공항 마스터 데이터 ──
// WX_AIRPORTS, APT_LATLNG, APT_NAME 모두 여기서 파생
const AIRPORTS_KR = [
  { icao:'RKSI', name:'인천',  lat:37.4603, lon:126.4400 },
  { icao:'RKSS', name:'김포',  lat:37.5581, lon:126.7911 },
  { icao:'RKPK', name:'김해',  lat:35.1786, lon:128.9389 },
  { icao:'RKPC', name:'제주',  lat:33.5108, lon:126.4947 },
  { icao:'RKTU', name:'청주',  lat:36.7186, lon:127.4989 },
  { icao:'RKJJ', name:'광주',  lat:35.1231, lon:126.8092 },
  { icao:'RKJK', name:'군산',  lat:35.9039, lon:126.6158 },
  { icao:'RKJY', name:'여수',  lat:34.8423, lon:127.6170 },
  { icao:'RKJB', name:'무안',  lat:34.9914, lon:126.3829 },
  { icao:'RKPS', name:'사천',  lat:35.0886, lon:128.0703 },
  { icao:'RKTH', name:'포항',  lat:35.9878, lon:129.4201 },
  { icao:'RKPU', name:'울산',  lat:35.5934, lon:129.3520 },
  { icao:'RKTN', name:'대구',  lat:35.8939, lon:128.6586 },
  { icao:'RKNN', name:'강릉',  lat:37.7537, lon:128.9437 },
  { icao:'RKNY', name:'양양',  lat:38.0611, lon:128.6689 },
  { icao:'RKNS', name:'속초',  lat:38.1427, lon:128.5986 },
  { icao:'RKSM', name:'성남',  lat:37.4458, lon:127.1142 },
  { icao:'RKSW', name:'수원',  lat:37.2394, lon:127.0070 },
  { icao:'RKSO', name:'오산',  lat:37.0911, lon:127.0300 },
  { icao:'RKNW', name:'원주',  lat:37.4381, lon:127.9603 },
  { icao:'RKTY', name:'예천',  lat:36.6319, lon:128.3519 },
  { icao:'RKTI', name:'중원',  lat:37.0295, lon:127.8862 },
  { icao:'RKTL', name:'울진',  lat:36.7769, lon:129.4617 },
  // 이천의 ICAO는 RKRN이다. RKUC는 조치원 — 좌표(37.20N/127.47E)와 AIRFIELD_INFO의
  // 코드 체계(이천 'RN' / 조치원 'UC') 두 곳이 모두 이천임을 가리켜 ICAO를 바로잡았다.
  { icao:'RKRN', name:'이천',  lat:37.2011, lon:127.4719 },
  { icao:'RKPD', name:'정석',  lat:33.3983, lon:126.7131 },
  { icao:'RKSG', name:'평택',  lat:36.9600, lon:127.0333 },
  // 서산은 AIP AD 2 차트로 ARP를 아직 대조하지 못했다(공개 위치값).
  { icao:'RKTP', name:'서산',  lat:36.7039, lon:126.4861 },
  // 태안 ARP — 한서대학교 태안비행장 비행절차(2025-09-01) 제2장 제1절 7항
  //   N 36°35.63′ / E 126°17.80′
  // 검증: 활주로 시단 두 점(RWY34 N36°35.36′ E126°17.99′, RWY16 N36°35.91′ E126°17.59′)
  //       사이 거리 1180m = 문서의 활주로 길이, 진방위 329.7°+자편차 = 338° = 문서 방향.
  { icao:'RKTA', name:'태안',  lat:36.5938, lon:126.2967 },
];

// ── 공항 목록 단일 소스 ──
// 과거에 AIRPORTS(15개)와 AIRPORTS_KR(26개)이 따로 있어 6개 공항 좌표가 어긋나 있었고,
// 사천이 RKTL(실제 울진), 울산이 RKDU(존재하지 않는 코드)로 잘못 들어가 있었다.
// 이제 AIRPORTS_KR만 유지하고 나머지는 전부 여기서 파생한다.
const AIRPORTS = AIRPORTS_KR.map(a => ({ ident: a.icao, name: a.name, lat: a.lat, lon: a.lon }));
// 비행계획 화면의 빠른 추가 버튼(표시 순서) — 좌표·명칭은 위 단일 소스에서 조회
const FP_PRESET_ICAOS = ['RKSI','RKSS','RKPK','RKPC','RKTU','RKJJ','RKJK','RKJY',
                         'RKJB','RKPS','RKTH','RKPU','RKNN','RKNY','RKNS'];
const FP_PRESETS = FP_PRESET_ICAOS.map(ic => AIRPORTS.find(a => a.ident === ic)).filter(Boolean);


function toggleLayer() {
  const btn = document.getElementById('layer-btn');
  if (currentLayer === 'osm') {
    leafMap.removeLayer(osmLayer);
    satLayer.addTo(leafMap);
    currentLayer = 'sat';
    btn.textContent = 'MAP';
    btn.classList.add('sat');
  } else {
    leafMap.removeLayer(satLayer);
    osmLayer.addTo(leafMap);
    currentLayer = 'osm';
    btn.textContent = 'SAT';
    btn.classList.remove('sat');
  }
}

// ── RainViewer precipitation overlay ──


// ══════════════════════════════════════════════════════
// 3D TERRAIN MAP  (Maplibre GL JS)
// ══════════════════════════════════════════════════════
let _ml3d = null;          // Maplibre GL map instance (lazy init)
let _ml3dMarker = null;    // aircraft marker on 3D map
// 3D 지도의 지형 과장비 — 화면에 보이는 땅은 실제 표고의 이 배다.
// 1인칭 카메라를 땅 위에 놓으려면 같은 값을 써야 한다(05-gps.js).
const MAP3D_EXAG = 1.5;
// ── 3D 화질(상·중·하) ──
// 화면을 몇 배 해상도로 그리는가(ratio · CHIN 창은 chin)와 위성 사진·지형을 몇 단계까지
// 자세히 받는가(satMax · demMax). 낮출수록 그릴 픽셀과 받을 타일이 줄어 낮게 빨리 날 때도
// 부드럽다. 고른 값은 이 기기에 적어 둔다.
// CHIN 창(지도 두 장)은 정면만큼 자주 다시 그리지 않아도 된다 — 발밑을 내려다보는
// 창이라 덜 자주 그려도 티가 덜 난다. 그리는 횟수를 chinHz 로 묶는다(0 = 매 프레임).
// (그래픽을 셈하는 데 CHIN 창 두 장이 정면 한 장만큼 든다 — 화질을 낮춰도 이것을
//  묶지 않으면 덜 부드러워진다)
const MAP3D_QUALITY = {
  high: { name: '상', ratio: Infinity, chin: 1.5, chinHz: 0,  satMax: 19, demMax: 15 },   // 기기 해상도 그대로
  mid:  { name: '중', ratio: 1.25,     chin: 1,   chinHz: 30, satMax: 17, demMax: 14 },
  low:  { name: '하', ratio: 0.8,      chin: 0.6, chinHz: 15, satMax: 15, demMax: 12 },
};
const MAP3D_QUALITY_ORDER = ['high', 'mid', 'low'];
let map3dQuality = 'mid';
// 고른 값 — 'high' · 'mid' · 'low' · 'auto'(자동: 프레임이 모자라면 한 단계씩 낮추고, 넉넉하면 다시 올린다)
let map3dQualityPick = 'mid';
try {
  const v = lsGet('map3dQuality', null);
  if (v === 'auto') map3dQualityPick = 'auto';
  else if (MAP3D_QUALITY[v]) { map3dQuality = v; map3dQualityPick = v; }
  else if (v == null && (map3dTouchDevice() || !navigator.webdriver)) {
    // 처음 쓰는 기기(효율 10 · 저사양 PC 도 — 보완 39) — 자동 화질로, 기기가 작으면(메모리 4GB · 코어 4개 이하) '하' 에서 시작한다
    //   (자동 검사 브라우저(webdriver)의 데스크톱은 '중' 그대로 — 검사마다 화질이 흔들리지 않게)
    map3dQualityPick = 'auto';
    const mem = navigator.deviceMemory || 8, cpu = navigator.hardwareConcurrency || 8;
    map3dQuality = (mem <= 4 || cpu <= 4) ? 'low' : 'mid';
  }
} catch (e) { _swallow(e); /* 저장소를 못 쓰면 기본값 */ }
// 손가락으로 쓰는 기기(태블릿 · 폰)인가 — 처음 화질 고를 때만 본다
function map3dTouchDevice() { try { return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (e) { return false; } }
// 가벼운 그리기(보완 39) — 자동 화질이 '하' 에서도 프레임이 모자라면 한 단계 더: 해상도 0.75 배 · 비 · 눈 입자 40%(29-env.js) · html.perf-lite
let map3dLite = false;
function map3dPixelRatio(chin) {
  const q = MAP3D_QUALITY[map3dQuality];
  return Math.min(window.devicePixelRatio || 1, chin ? q.chin : q.ratio) * (map3dLite ? 0.75 : 1);
}
let _view3dOn = false;
// 3D 가 화면에 떠 있는가 — 2D 위에 겹쳐 있거나, 제 창(탭의 '3D')을 쓰고 있거나.
// 창 배치는 07-sim.js 가 쥐고 있고 그쪽이 나중에 로드되므로 있을 때만 묻는다.
function _map3dShown() {
  if (_view3dOn) return true;
  return (typeof map3dPanelOn === 'function') && map3dPanelOn();
}
let _ml3dPitch = 70;       // current 3D map pitch (adjustable via tilt buttons)
// 카메라를 움직여도 되는 상태인가.
// 종전에는 _ml3d.loaded() 로 물었다. 그건 "스타일도 타일도 전부 준비됨" 이라
// 비행 중 새 타일을 받는 동안 계속 false 가 되고, 그 사이 1인칭 추종과 방위
// 맞추기가 통째로 멈췄다 — 네트워크가 느릴수록 "3D 에서 안 된다" 가 된다.
// (load 이벤트를 기다리는 것도 같은 함정이다. 타일이 안 잡히면 영영 안 온다)
// 카메라 이동(easeTo)은 타일도 스타일도 필요 없다 — 지도 객체가 만들어진
// 순간부터 허용한다. 타일이 필요한 일(항적 소스·비 레이어)만 따로 기다린다.
let _ml3dReady = false;

function tiltAdj(delta) {
  _ml3dPitch = clamp(_ml3dPitch + delta, 0, 85);
  if (_ml3d && _ml3dReady) {
    if (followMode) {
      _applyFollow(); // let follow recalculate with new pitch
    } else {
      _ml3d.easeTo({ pitch: _ml3dPitch, duration: 200 });
    }
  }
}

function toggle3dMap() {
  const btn = document.getElementById('layer-btn-3d');
  const div3d = document.getElementById('map3d');
  const wrap = document.getElementById('map-wrap');

  // Library must be loaded
  if (typeof maplibregl === 'undefined') {
    if (btn) { btn.textContent = '3D ✕'; setTimeout(() => btn.textContent = '3D', 1500); }
    console.error('[3D] maplibre-gl failed to load');
    return;
  }

  // 3D 가 이미 제 창(탭의 '3D')을 쓰고 있으면 2D 위에 또 겹칠 일이 아니다.
  // 그 상태에서 켜면 2D 창이 빈 화면이 되므로 눌러도 바뀌지 않게 한다.
  if (typeof map3dPanelOn === 'function' && map3dPanelOn()) {
    // MAP 단독 화면이면 3D 단독으로 바꾼다(3D 단독 → CDU 의 MAP 등으로 넘어왔을 때 되돌아가는 길)
    if (typeof _soloActive !== 'undefined' && _soloActive && _soloCurrent === 'map') {
      try { setSolo('m3d'); updateSoloBtn(); } catch (e) { _swallow(e); }
      return;
    }
    btn.textContent = '3D 창';
    setTimeout(() => { btn.textContent = '3D'; }, 1200);
    return;
  }
  _view3dOn = !_view3dOn;
  btn.classList.toggle('active', _view3dOn);

  const tiltCtrl = document.getElementById('tilt-ctrl');
  if (_view3dOn) {
    div3d.classList.add('active');
    wrap.classList.add('map3d-on');
    if (tiltCtrl) tiltCtrl.classList.add('active');
    _init3dMap();
    // Container just became visible — force a resize once layout settles
    requestAnimationFrame(() => {
      if (_ml3d) { _ml3d.resize(); _applyFollow(); }
    });
  } else {
    div3d.classList.remove('active');
    wrap.classList.remove('map3d-on');
    if (tiltCtrl) tiltCtrl.classList.remove('active');
    try { syncChinView(); } catch (e) { _swallow(e); }
    // Returning to 2D — Leaflet needs to recompute its size; apply follow immediately
    setTimeout(() => {
      try { leafMap.invalidateSize(); } catch (e) { _swallow(e); }
      _applyFollow();
    }, 50);
  }
}

// ── 위성 사진의 빈 칸 메우기 ──
// Esri 위성 사진은 넓은 바다나 일부 시골처럼 자세한 사진이 없는 곳에서 확대 단계가
// 높으면 회색 'Map data not yet available' 그림을 대신 보낸다. 1인칭으로 바다·땅에
// 가까이 내려가면 발밑에 그 높은 단계 타일이 깔려 화면이 깨진 것처럼 보였다
// (가까운 것까지 그리려고 카메라 확대 단계를 올린 뒤로 더 잦아졌다).
// 없는 타일은 404 로 받고(blankTile=false), 한 단계씩 위(덜 자세한) 타일에서 그
// 자리를 잘라 늘려 채운다. 끝내 없으면 바다 빛으로 채운다.
const SAT_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile';
const SAT_UP_LEVELS = 8;          // 이만큼 위 단계까지 찾아 올라간다
const SAT_SEA = '#0b2638';        // 끝내 사진이 없을 때의 바다 빛
// 사진이 없다고 확인된 타일 — 그 아래(더 자세한) 단계도 없으므로 다시 묻지 않는다.
// 위 단계 사진은 자식 타일 여럿이 함께 쓰므로 잠깐 들고 있는다. 그래야 낮게 날 때
// 발밑 타일이 빨리 채워진다(늦게 채워지면 빈 칸이 깜빡이는 것처럼 보인다).
const _satMissing = new Set();
const _satBmp = new Map();        // 'z/x/y' → Promise<ImageBitmap|null>
function _satKnownMissing(z, x, y) {
  for (let k = 0; k <= z; k++) if (_satMissing.has(`${z - k}/${x >> k}/${y >> k}`)) return true;
  return false;
}
async function _satFetch(z, x, y) {
  if (_satKnownMissing(z, x, y)) return null;
  const r = await fetch(`${SAT_URL}/${z}/${y}/${x}?blankTile=false`);
  if (r.status === 404) { _satMissing.add(`${z}/${x}/${y}`); return null; }   // 그 단계에는 사진이 없다
  if (!r.ok) throw new Error('sat ' + r.status);                              // 그 밖의 오류는 그대로 던진다
  return r.blob();
}
function _satAncestor(z, x, y) {
  const key = `${z}/${x}/${y}`;
  if (!_satBmp.has(key)) {
    if (_satBmp.size > 96) _satBmp.delete(_satBmp.keys().next().value);
    // 여러 타일이 함께 기다리므로 한 타일의 취소 신호에 묶지 않는다
    _satBmp.set(key, _satFetch(z, x, y).then(b => (b ? createImageBitmap(b) : null))
      .catch(e => { _satBmp.delete(key); throw e; }));
  }
  return _satBmp.get(key);
}
function _mapCanvas(w, h) {
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
function _canvasToBlob(cv, type, q) {
  if (cv.convertToBlob) return cv.convertToBlob({ type, quality: q });
  return new Promise(res => cv.toBlob(res, type, q));
}
// 위성 타일(ArrayBuffer) — 다 만든 것은 타일 저장소(_tileGet)에 두고 지도 세 장이 함께 쓴다
async function _satTile(z, x, y) {
  const b = await _tileGet('sat', z, x, y, () => _satMake(z, x, y));
  return b.arrayBuffer();
}
async function _satMake(z, x, y) {
  const own = await _satFetch(z, x, y);
  if (own) return own;
  const cv = _mapCanvas(256, 256), ctx = cv.getContext('2d');
  for (let k = 1; k <= SAT_UP_LEVELS && z - k >= 0; k++) {
    const bmp = await _satAncestor(z - k, x >> k, y >> k);
    if (!bmp) continue;
    const n = 1 << k, sz = bmp.width / n;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(bmp, (x & (n - 1)) * sz, (y & (n - 1)) * sz, sz, sz, 0, 0, 256, 256);
    return _canvasToBlob(cv, 'image/jpeg', 0.9);   // 사진이다 — PNG 보다 빨리 만들고 작다
  }
  ctx.fillStyle = SAT_SEA; ctx.fillRect(0, 0, 256, 256);
  return _canvasToBlob(cv, 'image/png');
}

// ── 바다는 무조건 평평하게 ──
// 지형 타일의 바다에는 수심(음수)이 들어 있는데 확대 단계마다 다르고(덜 자세한 단계는
// 0m, 자세한 단계는 서해 수십 m · 동해 수 km), 해안 가까이에는 수심과 육지 자료를 이어
// 붙인 흔적으로 0~5m 의 잔물결 같은 값까지 섞여 있다. 그대로 그리면 낮게 날 때 바다가
// 0m 와 수심 사이를 오가며 뛰어(1인칭 카메라가 그 높이를 따라 튀어 화면이 점멸하고,
// 수면의 함정이 보이지 않았다) 바다가 울퉁불퉁하다.
// 5m 아래는 모두 해수면(0m)으로 펴고, 5~15m 는 0~15m 로 부드럽게 이어 15m 위의 땅은
// 그대로 둔다(턱이 지지 않게). 해안의 아주 낮은 땅(부두·모래사장)도 해수면이 된다.
// 3D 지형(_demTile)과 SIM 의 땅(simTerrainFt)이 같은 규칙을 쓴다.
const SEA_FLAT_M = 5, SEA_BLEND_M = 15;
function seaFlatM(m) {
  if (!(m > SEA_FLAT_M)) return 0;                 // 수심·잔물결(그리고 NaN)
  if (m >= SEA_BLEND_M) return m;
  return (m - SEA_FLAT_M) * SEA_BLEND_M / (SEA_BLEND_M - SEA_FLAT_M);
}
// ── 활주로는 공항표고로 평평하게 ──
// 지형 자료는 활주로 위에서도 수 m 씩 들쑥날쑥하다(칸이 성기고 주변 건물·둑이 섞인다).
// 지도의 ICAO 공항 활주로(data/runways.js — 끝 너머 RWY_END_M · 옆 RWY_SIDE_M 여유)를
// 공항표고로 펴고, 그 밖 RWY_BLEND_M 에 걸쳐 원래 땅으로 부드럽게 잇는다(턱이 지지 않게).
// 바다 펴기 다음에 건다. 3D 지형(_demMake)과 SIM 의 땅(simTerrainFt)·전파고도(terrainFtAt)가
// 같은 규칙을 쓴다 — 화면 속 활주로와 바퀴가 닿는 높이가 같다.
const RWY_END_M = 60, RWY_SIDE_M = 30, RWY_BLEND_M = 150;
// 공항 둘레 — 활주로 가운데에서 반경 1NM 안(유도로 · 계류장 · 격납고 등 시설)도 공항표고로 편다.
//   그 밖 APT_BLEND_M 에 걸쳐 원래 땅으로 잇는다(언덕이 벽처럼 서지 않게 넉넉히)
const APT_FLAT_M = NM2M, APT_BLEND_M = 300;
const RWY_MIN_Z = 12;     // 3D 지형은 이 단계부터 편다(한 칸 30m 안팎 — 그보다 성기면 활주로가 한 칸도 안 된다)
const _rwyZones = (typeof RUNWAYS === 'undefined' ? [] : RUNWAYS).flatMap(ap => {
  const elevM = ap.elev * FT2M;
  const zone = (lat0, lon0, ux, uy, half, halfW, rad, rwy, blend = RWY_BLEND_M) => {
    const kx = mPerDegLon(lat0), ky = M_PER_DEG;
    const R = half + halfW + rad + blend;
    return { elevM, lat0, lon0, kx, ky, ux, uy, half, halfW, rad, rwy, blend,
             s: lat0 - R / ky, n: lat0 + R / ky, w0: lon0 - R / kx, e: lon0 + R / kx };
  };
  if (ap.rwys) return ap.rwys.flatMap(r => {
    const lat0 = (r.a[0] + r.b[0]) / 2, lon0 = (r.a[1] + r.b[1]) / 2;
    const kx = mPerDegLon(lat0), ky = M_PER_DEG;
    const dx = (r.b[1] - r.a[1]) * kx, dy = (r.b[0] - r.a[0]) * ky, L = Math.hypot(dx, dy) || 1;
    return [zone(lat0, lon0, dx / L, dy / L, L / 2 + RWY_END_M, r.w / 2 + RWY_SIDE_M, 0, true),    // 활주로 면(끝 · 옆 여유)
            zone(lat0, lon0, 1, 0, 0, 0, APT_FLAT_M, false, APT_BLEND_M)];                         // 가운데 반경 1NM
  });
  const ref = (typeof AIRPORTS_KR !== 'undefined') ? AIRPORTS_KR.find(a => a.icao === ap.apt) : null;
  return (ap.disk && ref) ? [zone(ref.lat, ref.lon, 1, 0, 0, 0, ap.disk, true), zone(ref.lat, ref.lon, 1, 0, 0, 0, APT_FLAT_M, false, APT_BLEND_M)] : [];   // 활주로 자료가 없으면 기준점 둘레 + 반경 1NM
});
// 그 자리를 얼마나 펴는가 — { elevM(공항표고, m), w(0 … 1), rwyW(활주로 면만 볼 때 0 … 1) } · 둘레 밖이면 null
function rwyFlatAt(lat, lon, zones = _rwyZones) {
  let best = null, rwyW = 0;
  for (const z of zones) {
    if (lat < z.s || lat > z.n || lon < z.w0 || lon > z.e) continue;
    const x = (lon - z.lon0) * z.kx, y = (lat - z.lat0) * z.ky;
    const u = x * z.ux + y * z.uy, v = y * z.ux - x * z.uy;          // 활주로 방향 · 옆
    const d = Math.max(0, Math.hypot(Math.max(0, Math.abs(u) - z.half), Math.max(0, Math.abs(v) - z.halfW)) - z.rad);
    if (d >= z.blend) continue;
    const t = 1 - d / z.blend, w = t * t * (3 - 2 * t);
    if (z.rwy && w > rwyW) rwyW = w;
    if (!best || w > best.w) best = { elevM: z.elevM, w };
  }
  if (best) best.rwyW = rwyW;
  return best;
}
// 지형 높이(m · 바다를 편 뒤)에 활주로 평탄화를 얹는다
function rwyFlatM(lat, lon, m, zones) {
  const f = rwyFlatAt(lat, lon, zones);
  return f ? m + (f.elevM - m) * f.w : m;
}
// 이 위경도 범위에 걸치는 활주로들(3D 지형 타일 한 장을 고칠 때 미리 추린다)
function _rwyZonesIn(s, n, w0, e) {
  return _rwyZones.filter(z => z.n >= s && z.s <= n && z.e >= w0 && z.w0 <= e);
}
const DEM_URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';
// 지형 타일(ArrayBuffer) — 바다를 편 것을 타일 저장소에 두고 함께 쓴다
async function _demTile(z, x, y) {
  const b = await _tileGet('dem', z, x, y, () => _demMake(z, x, y));
  return b.arrayBuffer();
}
async function _demMake(z, x, y) {
  const r = await fetch(`${DEM_URL}/${z}/${x}/${y}.png`);
  if (!r.ok) throw new Error('dem ' + r.status);
  const blob = await r.blob();
  // 픽셀 고치기(바다 · 활주로 펴기 — 타일 한 장에 6만 칸)는 일꾼(Web Worker)에게 맡긴다(효율 12 — 낮게 빨리 날 때 화면이 덜 끊긴다).
  //   일꾼을 못 쓰는 곳(옛 브라우저 · OffscreenCanvas 없음)이면 여기서 한다 — 같은 함수(_demFix)라 결과가 같다
  const zones = z >= RWY_MIN_Z ? _demTileZones(z, x, y) : [];
  try { const out = await _demWork(blob, z, x, y, zones); if (out) return out; } catch (e) { _demWorkOff(e); }
  // 색 보정·알파 곱셈이 끼면 높이 값(RGB)이 틀어진다 — 받은 값 그대로 읽는다
  const bmp = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const cv = _mapCanvas(bmp.width, bmp.height), ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bmp, 0, 0);
  const img = ctx.getImageData(0, 0, bmp.width, bmp.height);
  if (!_demFix(img.data, bmp.width, bmp.height, z, x, y, zones)) return blob;   // 바다·낮은 땅·활주로가 없는 타일은 받은 그대로
  ctx.putImageData(img, 0, 0);
  return _canvasToBlob(cv, 'image/png');       // 높이 값이다 — 손실 없이(PNG)
}
// 타일 한 장에 걸칠 수 있는 활주로(타일 가장자리로 넉넉히 추린다 — _demFix 가 픽셀 범위로 다시 추린다)
function _demTileZones(z, x, y) {
  const n = 1 << z, lon = t => t / n * 360 - 180, lat = t => Math.atan(Math.sinh(Math.PI * (1 - 2 * t / n))) * R2D;
  return _rwyZonesIn(lat(y + 1), lat(y), lon(x), lon(x + 1));
}
// 지형 타일 픽셀(terrarium RGBA)을 그 자리에서 고친다 — 바꾼 것이 있으면 true. 일꾼에서도 이 함수 그대로 돈다(바깥 것을 쓰지 않는다:
//   seaFlatM · rwyFlatM · rwyFlatAt · SEA_FLAT_M · SEA_BLEND_M · RWY_MIN_Z 만)
function _demFix(d, W, H, z, x, y, zonesAll) {
  const n = 1 << z;
  const put = (i, m) => {                      // terrarium 부호로 적는다
    const v = m + 32768, vi = Math.floor(v);
    d[i] = vi >> 8; d[i + 1] = vi & 255; d[i + 2] = Math.min(255, Math.round((v - vi) * 256)); d[i + 3] = 255;
  };
  const get = i => d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768;   // 높이 = R×256 + G + B/256 − 32768
  let changed = false;
  // ① 바다 펴기 — 타일 전체
  for (let i = 0; i < d.length; i += 4) {
    const m = get(i);
    if (m >= SEA_BLEND_M) continue;
    put(i, seaFlatM(m)); changed = true;
  }
  // ② 활주로 펴기 — 걸치는 활주로 둘레의 칸만(한 칸이 30m 보다 작은 단계부터 · RWY_MIN_Z)
  if (z >= RWY_MIN_Z) {
    const gx = lon => (lon + 180) / 360 * n * W - x * W;
    const gy = lat => { const r = lat * D2R; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n * H - y * H; };
    const lonAt = px => (x + (px + 0.5) / W) / n * 360 - 180;
    const latAt = py => Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + (py + 0.5) / H) / n))) * R2D;
    const s0 = latAt(H - 1), n0 = latAt(0), w0 = lonAt(0), e0 = lonAt(W - 1);
    const zones = (zonesAll || []).filter(zz => zz.n >= s0 && zz.s <= n0 && zz.e >= w0 && zz.w0 <= e0);
    const done = zones.length ? new Uint8Array(W * H) : null;   // 겹친 둘레의 칸을 두 번 펴지 않게
    for (const zn of zones) {
      const x0 = Math.max(0, Math.floor(gx(zn.w0))), x1 = Math.min(W - 1, Math.ceil(gx(zn.e)));
      const y0 = Math.max(0, Math.floor(gy(zn.n))), y1 = Math.min(H - 1, Math.ceil(gy(zn.s)));
      for (let py = y0; py <= y1; py++) {
        const lat = latAt(py);
        for (let px = x0; px <= x1; px++) {
          const k = py * W + px;
          if (done[k]) continue;
          done[k] = 1;
          const i = k * 4, m = get(i), m2 = rwyFlatM(lat, lonAt(px), m, zones);
          if (m2 !== m) { put(i, m2); changed = true; }
        }
      }
    }
  }
  return changed;
}
// ── 지형 일꾼(Web Worker · 효율 12) — 위 함수들의 글을 그대로 옮겨 만든다(따로 파일이 없어 오프라인 캐시도 그대로)
const _demW = { w: null, off: false, id: 0, wait: new Map(), n: 0 };
function _demWorkOff(e) {
  _demW.off = true; try { if (_demW.w) _demW.w.terminate(); } catch (er) { _swallow(er); } _demW.w = null;
  for (const f of _demW.wait.values()) f.no(e || new Error('worker off'));
  _demW.wait.clear();
}
function _demWorker() {
  if (_demW.off) return null;
  if (_demW.w) return _demW.w;
  if (typeof Worker !== 'function' || typeof OffscreenCanvas !== 'function') { _demW.off = true; return null; }
  const src = [
    `'use strict'; const SEA_FLAT_M = ${SEA_FLAT_M}, SEA_BLEND_M = ${SEA_BLEND_M}, RWY_MIN_Z = ${RWY_MIN_Z}, D2R = Math.PI / 180, R2D = 180 / Math.PI;`,   // _demFix 가 쓰는 상수(없으면 활주로 타일에서 일꾼이 꺼졌다)
    seaFlatM.toString(), rwyFlatAt.toString(), rwyFlatM.toString(), _demFix.toString(),
    `self.onmessage = async e => {
      const { id, blob, z, x, y, zones } = e.data;
      try {
        const bmp = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
        const cv = new OffscreenCanvas(bmp.width, bmp.height), ctx = cv.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(bmp, 0, 0);
        const img = ctx.getImageData(0, 0, bmp.width, bmp.height);
        if (!_demFix(img.data, bmp.width, bmp.height, z, x, y, zones)) { self.postMessage({ id, same: true }); return; }
        ctx.putImageData(img, 0, 0);
        self.postMessage({ id, blob: await cv.convertToBlob({ type: 'image/png' }) });
      } catch (er) { self.postMessage({ id, err: String((er && er.message) || er) }); }
    };`].join('\n');
  try {
    const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    w.onmessage = e => { const f = _demW.wait.get(e.data.id); if (!f) return; _demW.wait.delete(e.data.id); if (e.data.err) f.no(new Error(e.data.err)); else f.ok(e.data); };
    w.onerror = e => { try { e.preventDefault(); } catch (er) { _swallow(er); } _demWorkOff(new Error('dem worker error')); };
    _demW.w = w; return w;
  } catch (e) { _demW.off = true; return null; }
}
// 일꾼에게 맡긴다 — 고친 Blob(바꾼 게 없으면 받은 그대로) · 일꾼을 못 쓰면 null
function _demWork(blob, z, x, y, zones) {
  const w = _demWorker(); if (!w) return Promise.resolve(null);
  const id = ++_demW.id;
  return new Promise((ok, no) => {
    _demW.wait.set(id, { ok: r => { _demW.n++; ok(r.same ? blob : r.blob); }, no });
    w.postMessage({ id, blob, z, x, y, zones });
  });
}

// ── 3D 타일 저장소 — 20NM 안의 지형·사진을 들고 있는다 ──
// 3D 본 화면과 CHIN 창 둘(지도 세 장)이 같은 타일을 저마다 받고 저마다 고치면(바다 펴기 ·
// 빈 칸 메우기) 같은 일을 세 번 한다 — 낮게 빨리 날 때 화면이 버벅이던 큰 까닭이다.
// 다 고친 타일을 한 곳에 두고 함께 쓴다. 한 지도가 그 타일을 버려도(화면 밖으로 지나감)
// 받기를 끊지 않는다 — 다른 지도가 기다리고 있을 수 있고, 다시 오면 바로 쓴다.
//   · 항공기에서 20NM(TILE_KEEP_NM) 밖으로 벗어난 타일은 지운다
//   · 20NM 안의 덜 자세한 단계(11·12)와 발밑 4NM 의 지형(14)은 미리 받아 둔다 —
//     낮게 빨리 날 때도 먼 곳·발밑이 비지 않는다
//   · 그래도 너무 많아지면(TILE_MAX) 오래 안 쓴 것부터 지운다
const TILE_KEEP_NM = 20;
const TILE_MAX = { sat: 600, dem: 300 };   // 휴대 기기에서도 수십 MB 를 넘지 않게
const _tileStore = { sat: new Map(), dem: new Map() };     // 'z/x/y' → Promise<Blob>
let _tileLastUse = 0;   // 타일 저장소를 마지막으로 쓴 때(효율 14 — 오래 안 쓰면 비운다)
function _tileGet(kind, z, x, y, make) {
  _tileLastUse = Date.now();
  const m = _tileStore[kind], key = `${z}/${x}/${y}`;
  let p = m.get(key);
  if (p) { m.delete(key); m.set(key, p); return p; }       // 최근에 쓴 것으로 옮긴다
  p = make().catch(e => { if (m.get(key) === p) m.delete(key); throw e; });
  m.set(key, p);
  if (m.size > TILE_MAX[kind]) m.delete(m.keys().next().value);
  return p;
}
function tileStoreClear() {
  _tileStore.sat.clear(); _tileStore.dem.clear();
  _pfQueue = []; _pfFail.clear(); _pfAt = null;
}
// 타일 한가운데와 반 대각선(NM)
function _tileCenter(z, x, y) {
  const n = 1 << z, lon = (x + 0.5) / n * 360 - 180;
  const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + 0.5) / n))) / D2R;
  return { lat, lon, half: 40075 / 1.852 * Math.cos(lat * D2R) / n * 0.7072 };
}
function _tileXY(z, lat, lon) {
  const n = 1 << z, r = lat * D2R;
  return { x: Math.floor((lon + 180) / 360 * n),
           y: Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n) };
}
// 항공기에서 nm 안에 걸치는 타일인가
function _tileNear(z, x, y, lat, lon, nm) {
  const c = _tileCenter(z, x, y);
  return distance(lat, lon, c.lat, c.lon) - c.half <= nm;
}
// 20NM 밖으로 벗어난 타일을 지운다(아주 덜 자세한 단계 — 8 아래 — 는 넓어서 그대로 둔다)
function tileStoreTrim(lat = S.lat, lon = S.lon) {
  let n = 0;
  for (const kind of ['sat', 'dem']) {
    const m = _tileStore[kind];
    for (const key of [...m.keys()]) {
      const [z, x, y] = key.split('/').map(Number);
      if (z >= 8 && !_tileNear(z, x, y, lat, lon, TILE_KEEP_NM)) { m.delete(key); n++; }
    }
  }
  return n;
}
// 미리 받아 둘 것 — [종류, 단계, 반경 NM]. 화질이 그 단계를 쓰지 않으면 건너뛴다
const TILE_PREFETCH = [['dem', 11, 20], ['sat', 11, 20], ['dem', 12, 20], ['sat', 12, 20], ['dem', 14, 4]];
const TILE_PF_PAR = 4;          // 한꺼번에 받는 수
let _pfQueue = [], _pfActive = 0, _pfAt = null;
const _pfFail = new Map();      // 받지 못한 타일 — 1분 동안은 다시 묻지 않는다
function _tilePrefetchList(lat, lon) {
  const q = MAP3D_QUALITY[map3dQuality], out = [];
  TILE_PREFETCH.forEach(([kind, z, nm]) => {
    if (z > (kind === 'sat' ? q.satMax : q.demMax)) return;
    const c = _tileXY(z, lat, lon), span = Math.ceil(nm / _tileCenter(z, c.x, c.y).half / 1.4) + 1;
    for (let dy = -span; dy <= span; dy++) for (let dx = -span; dx <= span; dx++) {
      const x = c.x + dx, y = c.y + dy;
      if (y < 0 || y >= (1 << z) || !_tileNear(z, x, y, lat, lon, nm)) continue;
      const cc = _tileCenter(z, x, y);
      out.push({ kind, z, x, y, d: distance(lat, lon, cc.lat, cc.lon) });
    }
  });
  return out.sort((a, b) => a.d - b.d);               // 가까운 것부터
}
function _pfPump() {
  while (_pfActive < TILE_PF_PAR && _pfQueue.length) {
    const t = _pfQueue.shift(), key = `${t.z}/${t.x}/${t.y}`;
    if (_tileStore[t.kind].has(key)) continue;
    const f = _pfFail.get(t.kind + key);
    if (f && Date.now() - f < 60000) continue;
    _pfActive++;
    (t.kind === 'sat' ? _satTile : _demTile)(t.z, t.x, t.y)
      .catch(() => { _pfFail.set(t.kind + key, Date.now()); })
      .finally(() => { _pfActive--; _pfPump(); });
  }
}
// 3D 가 떠 있는 동안 몇 초마다 — 20NM 밖은 지우고, 1NM 넘게 옮겨 왔으면 받을 목록을 새로 짠다
function tilePrefetchTick() {
  if (!_ml3d || !_map3dShown()) return;
  tileStoreTrim(S.lat, S.lon);
  if (!_pfAt || distance(_pfAt[0], _pfAt[1], S.lat, S.lon) > 1) {
    _pfAt = [S.lat, S.lon];
    _pfQueue = _tilePrefetchList(S.lat, S.lon);
  }
  _pfPump();
}
setInterval(() => { try { tilePrefetchTick(); } catch (e) { _swallow(e); } }, 4000);

try {
  if (typeof maplibregl !== 'undefined' && maplibregl.addProtocol) {
    const zxy = (re, url) => { const m = re.exec(url); return m ? [+m[1], +m[2], +m[3]] : null; };
    maplibregl.addProtocol('sat', (params) => {
      const t = zxy(/^sat:\/\/(\d+)\/(\d+)\/(\d+)/, params.url);
      if (!t) return Promise.reject(new Error('bad sat url ' + params.url));
      return _satTile(t[0], t[1], t[2]).then(data => ({ data }));
    });
    maplibregl.addProtocol('dem', (params) => {
      const t = zxy(/^dem:\/\/(\d+)\/(\d+)\/(\d+)/, params.url);
      if (!t) return Promise.reject(new Error('bad dem url ' + params.url));
      return _demTile(t[0], t[1], t[2]).then(data => ({ data }));
    });
  }
} catch (e) { _swallow(e); }

// 3D 지도의 하늘·안개 — 본 화면과 CHIN 창이 같이 쓴다
const MAP3D_SKY = {
  'sky-color': '#1a2a4a',
  'sky-horizon-blend': 0.5,
  'horizon-color': '#6699bb',
  'horizon-fog-blend': 0.3,
  'fog-color': '#aabbcc',
  'fog-ground-blend': 0.9
};
// 3D 지도의 바탕(위성 사진 + 지형) — 본 화면과 CHIN 창이 같이 쓴다.
// 몇 단계까지 자세히 받는지는 화질(map3dQuality)을 따른다. 그보다 가까이 가면 그 단계를
// 늘려 쓴다(타일을 더 받지 않는다).
function _map3dStyle() {
  const q = MAP3D_QUALITY[map3dQuality];
  return {
    version: 8,
    sources: {
      satellite: {
        type: 'raster',
        tiles: ['sat://{z}/{x}/{y}'],      // 빈 칸은 위 단계 사진으로 메운다(_satTile)
        tileSize: 256,
        maxzoom: q.satMax,
        attribution: 'Tiles © Esri'
      },
      terrain: {
        type: 'raster-dem',
        encoding: 'terrarium',
        tiles: ['dem://{z}/{x}/{y}'],      // 바다 밑은 0m 로 편다(_demTile)
        minzoom: 0, maxzoom: q.demMax,
        tileSize: 256,
        attribution: 'Terrain © Tilezen/AWS'
      }
    },
    layers: [
      // 새 타일이 들어올 때 서서히 나타나게(0.3초) 하지 않는다 — 그동안 화면을 계속
      // 다시 그려야 해서, 타일이 쉴 새 없이 들어오는 저고도 비행에서 버벅임이 된다
      { id: 'satellite', type: 'raster', source: 'satellite', paint: { 'raster-fade-duration': 0 } }
    ]
  };
}
// 지도가 지금 어느 화질의 바탕으로 그려져 있는가 — { q: 화질, loaded: 바탕을 다 얹었나 }
const _map3dQ = new WeakMap();
// 이미 뜬 지도의 바탕을 지금 화질로 바꿔 얹는다(위성 사진 맨 아래 · 지형)
// 지형 · 하늘을 얹고(이미 있으면 그대로) 다 뜨기 전에 바꾼 화질을 얹는다 — 꾸밈이 서면(style.load) · 다 뜨면(load) 부른다
function _map3dTerrainSky(map) {
  const st = _map3dQ.get(map);
  if (st && st.loaded) return;
  // Terrain is best-effort — a DEM failure must not blank the satellite view
  try { if (!map.getTerrain()) map.setTerrain({ source: 'terrain', exaggeration: MAP3D_EXAG }); }
  catch (e) { console.warn('[3D] terrain unavailable:', e); }
  try { map.setSky(MAP3D_SKY); } catch (e) { _swallow(e); /* sky optional */ }
  if (st) { st.loaded = true; _map3dApplyQuality(map, false); }
}
function _map3dApplyQuality(map, chin) {
  const st = _map3dQ.get(map);
  try { map.setPixelRatio(map3dPixelRatio(chin)); } catch (e) { _swallow(e); }
  if (!st || !st.loaded || st.q === map3dQuality) return;
  const sty = _map3dStyle(), layers = map.getStyle().layers;
  const i = layers.findIndex(l => l.id === 'satellite');
  const before = (i >= 0 && layers[i + 1]) ? layers[i + 1].id : undefined;
  const terr = !!map.getTerrain();
  if (terr) map.setTerrain(null);
  map.removeLayer('satellite'); map.removeSource('satellite');
  map.addSource('satellite', sty.sources.satellite);
  map.addLayer(sty.layers[0], before);
  map.removeSource('terrain'); map.addSource('terrain', sty.sources.terrain);
  if (terr) map.setTerrain({ source: 'terrain', exaggeration: MAP3D_EXAG });
  st.q = map3dQuality;
}
// ── 수평 시선에서 화질이 떨어지지 않게 ──
// maplibre 는 화면 중심이 땅 위에 있다고 보고, '카메라가 중심보다 얼마나 높은가'
// (= cos(피치) × 중심까지 거리)로 타일마다 화질(줌)을 정한다. SIM 1인칭에서 기수가 꼭
// 수평이면(120kt 수평 자세 · 카메라 피치 90°) 그 높이가 0 이 되어, 모든 타일을 비스듬히
// 누운 것으로 보고 화질을 크게 낮춘다 — 1° 만 들거나 숙여도 되돌아왔다.
// 그래서 그 높이를 '시선 1°' 만큼은 늘 있는 것으로 셈한다(그 밖에는 maplibre 셈 그대로).
const LOD_MIN_SIN = Math.sin(1 * D2R);
function _map3dLodGuard(map) {
  if (!map || !map.style || !map.style.tileManagers || typeof map.setSourceTileLodParams !== 'function') return;
  for (const id in map.style.tileManagers) {
    let src = null;
    try { src = map.style.tileManagers[id].getSource(); } catch (e) { _swallow(e); }
    if (!src || (src.calculateTileZoom && src.calculateTileZoom._lodGuard)) continue;
    // 따로 정한 셈이 없으면 maplibre 기본값(9.314 · 3)으로 하나 받아 감싼다
    if (typeof src.calculateTileZoom !== 'function') {
      try { map.setSourceTileLodParams(9.314, 3, id); } catch (e) { _swallow(e); continue; }
    }
    const base = src.calculateTileZoom;
    if (typeof base !== 'function') continue;
    // (요청 줌, 타일까지 수평 거리, 카메라 높이(중심 기준), 중심까지 거리, 시야각)
    const guarded = (zoom, d2, dz, d3, fov) => {
      const z = Math.max(dz, d3 * LOD_MIN_SIN);
      if (z === dz) return base(zoom, d2, dz, d3, fov);
      return base(zoom, d2, z, Math.hypot(Math.sqrt(Math.max(0, d3 * d3 - dz * dz)), z), fov);
    };
    guarded._lodGuard = true;
    src.calculateTileZoom = guarded;
  }
}
function setMap3dQuality(q) {
  if (q !== 'auto' && map3dLite) _map3dSetLite(false);   // 손으로 고르면 가벼운 그리기를 푼다
  if (q === 'auto') {
    map3dQualityPick = 'auto'; _q3dAuto.lowN = 0; _q3dAuto.hiT = 0;
    lsSet('map3dQuality', 'auto');
    _q3dBtnSync(); return;
  }
  if (!MAP3D_QUALITY[q]) return;
  map3dQualityPick = q;
  lsSet('map3dQuality', q);
  _map3dSetEff(q);
}
// 실제로 그리는 화질만 바꾼다(고른 값은 그대로 — 자동이 쓴다)
function _map3dSetEff(q) {
  if (!MAP3D_QUALITY[q]) return;
  map3dQuality = q;
  _q3dBtnSync();
  if (_ml3d) { try { _map3dApplyQuality(_ml3d, false); } catch (e) { _swallow(e); } }
  // 전탐석 EO/IR · NVG · SAR 카메라 지도도 같은 화질의 해상도로(효율 10 — 지도가 여럿 떠 있을 때 함께 줄어든다)
  for (const m of map3dExtraMaps()) { try { if (m.setPixelRatio) m.setPixelRatio(map3dPixelRatio(true)); } catch (e) { _swallow(e); } }
  _pfAt = null;                                  // 미리 받을 목록도 새 화질로
  requestAnimationFrame(() => { try { if (_ml3d) _applyFollow(); } catch (e) { _swallow(e); } });
}
// 화질 버튼 — 상 → 중 → 하 → 자동 → 상
const MAP3D_PICK_ORDER = ['high', 'mid', 'low', 'auto'];
function cycleMap3dQuality() {
  const i = MAP3D_PICK_ORDER.indexOf(map3dQualityPick);
  setMap3dQuality(MAP3D_PICK_ORDER[(i + 1) % MAP3D_PICK_ORDER.length]);
  appHookRun('settingsChanged');   // 54-design-c — 열린 설정 창을 다시 그린다
}
function _q3dBtnSync() {
  const b = document.getElementById('q3d-btn');
  if (b) {
    b.textContent = map3dQualityPick === 'auto' ? `화질 자동(${MAP3D_QUALITY[map3dQuality].name}${map3dLite ? '·가볍게' : ''})` : '화질 ' + MAP3D_QUALITY[map3dQuality].name;
    const f = _q3dAuto.last; b.title = '3D 화질 — 상 · 중 · 하 · 자동(초당 프레임을 보고 스스로 낮추고 올린다)' + (Number.isFinite(f) ? ` · 지금 ${Math.round(f)} FPS` : '');
  }
}
// 가벼운 그리기 켜고 끄기 — 해상도를 다시 걸고, 바뀐 것을 알린다
function _map3dSetLite(on) {
  if (map3dLite === !!on) return;
  map3dLite = !!on;
  try { document.documentElement.classList.toggle('perf-lite', map3dLite); } catch (e) { _swallow(e); }
  if (_ml3d) { try { _ml3d.setPixelRatio(map3dPixelRatio(false)); } catch (e) { _swallow(e); } }
  for (const m of map3dExtraMaps()) { try { if (m.setPixelRatio) m.setPixelRatio(map3dPixelRatio(true)); } catch (e) { _swallow(e); } }
  _q3dBtnSync();
}
// 자동이 화질을 바꾸면 한 줄 알린다(검사 브라우저에서는 조용히)
function _q3dNote(msg) { try { if (!navigator.webdriver) uiToast(msg, '', 2500); } catch (e) { _swallow(e); } }
// ── 자동 화질 ── 3D 가 떠 있는 동안 2초마다 초당 프레임(FPS)을 잰다.
//   24 아래가 두 번 잇따르면 한 단계 낮추고(상 → 중 → 하), 50 넘게 20초 이어지면 한 단계 올린다(하 → 중 → 상).
//   바꾼 뒤 6초는 타일을 다시 받느라 느릴 수 있어 재지 않는다. 탭이 가려져 있으면 재지 않는다.
const Q3D_LOW_FPS = 24, Q3D_LOW_N = 2, Q3D_HIGH_FPS = 50, Q3D_HIGH_S = 20, Q3D_WIN_S = 2, Q3D_SETTLE_S = 6;
const _q3dAuto = { lowN: 0, hiT: 0, quietUntil: 0, frames: 0, t0: 0, last: null };
function map3dAutoFeed(fps, nowS) {
  const A = _q3dAuto; A.last = fps;
  if (map3dQualityPick !== 'auto' || nowS < A.quietUntil) return map3dQuality;
  const i = MAP3D_QUALITY_ORDER.indexOf(map3dQuality);   // 0 상 · 1 중 · 2 하
  if (fps < Q3D_LOW_FPS) {
    A.hiT = 0;
    if (++A.lowN >= Q3D_LOW_N) {
      if (i < MAP3D_QUALITY_ORDER.length - 1) { A.lowN = 0; A.quietUntil = nowS + Q3D_SETTLE_S; _map3dSetEff(MAP3D_QUALITY_ORDER[i + 1]); _q3dNote(`화질 자동 — 프레임이 모자라(${Math.round(fps)} FPS) '${MAP3D_QUALITY[map3dQuality].name}' 로 낮췄습니다`); }
      else if (!map3dLite) { A.lowN = 0; A.quietUntil = nowS + Q3D_SETTLE_S; _map3dSetLite(true); _q3dNote(`화질 자동 — '하' 에서도 모자라(${Math.round(fps)} FPS) 가볍게 그립니다(해상도 · 비 · 눈 줄임)`); }
    }
  } else {
    A.lowN = 0;
    if (fps > Q3D_HIGH_FPS) {
      A.hiT += Q3D_WIN_S;
      if (A.hiT >= Q3D_HIGH_S && (map3dLite || i > 0)) {
        A.hiT = 0; A.quietUntil = nowS + Q3D_SETTLE_S;
        if (map3dLite) _map3dSetLite(false);                       // 가벼운 그리기부터 푼다
        else { _map3dSetEff(MAP3D_QUALITY_ORDER[i - 1]); _q3dNote(`화질 자동 — 넉넉해(${Math.round(fps)} FPS) '${MAP3D_QUALITY[map3dQuality].name}' 로 올렸습니다`); }
      }
    } else A.hiT = 0;
  }
  _q3dBtnSync();
  return map3dQuality;
}
// 3D 지도 말고 따로 뜨는 지도(전탐석 EO/IR · 야간투시 · SAR 카메라) — 있는 것만
function map3dExtraMaps() {
  const out = [];
  try { if (typeof _eoMap !== 'undefined' && _eoMap) out.push(_eoMap); } catch (e) { _swallow(e); }
  try { if (typeof _nvMap !== 'undefined' && _nvMap) out.push(_nvMap); } catch (e) { _swallow(e); }
  try { if (typeof _sarCam !== 'undefined' && _sarCam.map) out.push(_sarCam.map); } catch (e) { _swallow(e); }
  return out;
}
(function q3dAutoLoop() {
  const A = _q3dAuto;
  const tick = ts => {
    try {
      if (map3dQualityPick === 'auto' && !document.hidden && _map3dShown()) {
        if (!A.t0) { A.t0 = ts; A.frames = 0; }
        A.frames++;
        const dt = (ts - A.t0) / 1000;
        if (dt >= Q3D_WIN_S) { map3dAutoFeed(A.frames / dt, ts / 1000); A.t0 = ts; A.frames = 0; }
      } else { A.t0 = 0; A.frames = 0; }
    } catch (e) { _swallow(e); }
  };
  frameOn('q3dAuto', tick);   // 그림 박자 하나로(00-sched.js — 효율 6)
})();

// ── 3D 지도 그래픽(WebGL) 문맥을 잃었을 때 ──
// GPU 메모리가 모자라거나(3D 지도 여럿 · 태블릿) 절전에서 깨어날 때 브라우저가 그래픽 문맥을 거둬 가면 그 지도가 검게 멈춘다.
// maplibre 는 문맥이 돌아오면 스스로 다시 그린다 — waitMs 안에 돌아오지 않으면 그 지도를 거두고 새로 만든다(rebuild).
// 진단 기록(🩺)에 남긴다. 04-map.js(본 3D) · 24-sar.js(호이스트) · 37-mission.js(EO/IR · 전탐석 지도)가 쓴다.
let mapGlLostN = 0, mapGlRebuiltN = 0;
function mapGlGuard(map, name, rebuild, waitMs = 3000) {
  if (!map || typeof map.on !== 'function') return;
  let t = null;
  map.on('webglcontextlost', () => {
    if (map._glGone) return;   // 거둔 지도(remove — 그래픽을 놓으며 이 신호를 낸다)
    mapGlLostN++; map._glLost = true;
    _swallow(new Error(`3D 지도(${name}) 그래픽 문맥을 잃었다 — ${waitMs / 1000}초 안에 돌아오지 않으면 새로 만든다`));
    clearTimeout(t);
    t = setTimeout(() => { if (!map._glLost || map._glGone) return; mapGlRebuiltN++; try { rebuild(map); } catch (e) { _swallow(e); } }, waitMs);
  });
  map.on('webglcontextrestored', () => { map._glLost = false; clearTimeout(t); try { map.triggerRepaint(); } catch (e) { _swallow(e); } });
  // 거둘 때(remove) — 그 뒤의 신호는 듣지 않는다(새로 만든 지도를 잘못 거두지 않게)
  const rm = map.remove.bind(map);
  map.remove = function () { map._glGone = true; clearTimeout(t); return rm(); };
}
// ── 보조 3D 지도(호이스트 카메라 · EO/IR · 전탐석 NAVI) — 같은 차례를 한 곳에(단순화 27 — 세 파일에 같은 열 줄이 있었다)
//   같은 꾸밈 · 만지지 않음 · 옮겨 그릴 수 있게(preserveDrawingBuffer) · 3D 지도 수(64-gl3d) · 오류 기록 · 문맥 잃음(onLost — 거두기) ·
//   opt: 지도 설정(zoom · pitch …) + layers(1 함정 · 요구조자 / 2 + 교통) · terrain · sky → map(못 만들면 null)
function mapAux(el, name, opt, onLost) {
  const { layers = 0, terrain = false, sky = false, ...mo } = opt || {};
  try {
    const map = new maplibregl.Map(Object.assign({ container: el, style: _map3dStyle(), center: [S.lon, S.lat], interactive: false, attributionControl: false,
      pixelRatio: map3dPixelRatio(true), canvasContextAttributes: { preserveDrawingBuffer: true } }, mo));
    appHookRun('map3dNew', map);   // 64-gl3d — 함께 보이는 3D 지도 수(최적화 23)
    map.on('error', e => console.warn(`[${name}]`, e && e.error ? e.error.message : e));
    try { mapGlGuard(map, name, onLost); } catch (e) { _swallow(e); }   // 그래픽 문맥을 잃고 안 돌아오면 거둔다(쓰는 쪽이 다시 만든다)
    // 꾸밈이 서면 함정 · 요구조자(· 교통)를 얹고(타일을 기다리지 않는다), 다 뜨면 지형 · 하늘
    if (layers) map.on('style.load', () => {
      try { if (!map.getSource('ship-3d')) _ship3dAddTo(map); } catch (e) { _swallow(e); }
      try { if (!map.getLayer('sar-3d')) map.addLayer(_sarLayer(true)); } catch (e) { _swallow(e); }
      if (layers > 1) try { if (typeof TFC3D_LAYER !== 'undefined' && !map.getLayer('traffic-3d')) map.addLayer(Object.assign({}, TFC3D_LAYER)); } catch (e) { _swallow(e); }
    });
    if (terrain || sky) map.on('load', () => {
      if (terrain) try { map.setTerrain({ source: 'terrain', exaggeration: MAP3D_EXAG }); } catch (e) { _swallow(e); }
      if (sky) try { map.setSky(MAP3D_SKY); } catch (e) { _swallow(e); }
    });
    return map;
  } catch (e) { console.warn(`[${name}] map failed:`, e); return null; }
}
// 본 3D 지도를 새로 만든다(문맥을 잃은 채 돌아오지 않을 때) — 모형 · 꾸밈은 style.load 에서 다시 얹힌다
function _ml3dRebuild(map) {
  const old = _ml3d; if (!old || (map && map !== old)) return;
  try { old.remove(); } catch (e) { _swallow(e); }
  try { if (_ml3dMarker) _ml3dMarker.remove(); } catch (e) { _swallow(e); }
  _ml3d = null; _ml3dMarker = null; _ml3dReady = false;
  _init3dMap();
  requestAnimationFrame(() => { try { if (_ml3d) { _ml3d.resize(); if (typeof _applyFollow === 'function') _applyFollow(); } } catch (e) { _swallow(e); } });
}

function _init3dMap() {
  if (_ml3d) {
    // Already initialised — just jump to current aircraft position
    _ml3d.resize();
    _ml3d.jumpTo({ center: [S.lon, S.lat] });
    _update3dMarker();
    return;
  }

  try {
    _ml3d = new maplibregl.Map({
      container: 'map3d',
      style: _map3dStyle(),
      center: [S.lon, S.lat],
      zoom: 11,
      pitch: 55,
      bearing: 0,
      // SIM 모드 1인칭은 기수를 들면 하늘을 봐야 하므로 90° 너머까지 연다
      // (평소 3D 추종·기울기 버튼은 종전대로 85° 안에서 쓴다)
      maxPitch: 180,
      pixelRatio: map3dPixelRatio(false),          // 화질(상·중·하)
      attributionControl: false
    });
    appHookRun('map3dNew', _ml3d);   // 64-gl3d — 함께 보이는 3D 지도 수(최적화 23)
    _map3dQ.set(_ml3d, { q: map3dQuality, loaded: false });
    mapGlGuard(_ml3d, '본 3D', _ml3dRebuild);
  } catch (e) {
    console.error('[3D] map init failed:', e);
    return;
  }

  _ml3dReady = true;   // 카메라는 지금부터 움직일 수 있다(타일을 기다리지 않는다)
  _q3dBtnSync();       // 이 기기에 적어 둔 화질을 버튼에 적는다
  // 흰수리 3D 모형(15-heli3d.js) — 지도 꾸밈이 서는 대로 얹는다(타일을 기다리지 않는다)
  const _heliAdd = () => { try { if (typeof heli3dAddTo === 'function') heli3dAddTo(_ml3d); } catch (e) { _swallow(e); }
    // 함정(09-cdu.js)도 꾸밈이 서는 대로 — 타일이 늦게 오면 load 가 수십 초 늦는다
    try { if (typeof _ship3dEnsure === 'function') _ship3dEnsure(); } catch (e) { _swallow(e); } };
  _ml3d.on('style.load', _heliAdd);
  try { if (_ml3d.isStyleLoaded()) _heliAdd(); } catch (e) { _swallow(e); }
  // 지형 · 하늘 · 고른 화질은 꾸밈이 서는 대로 얹는다 — 'load'(보이는 타일을 다 받은 뒤)를 기다리면
  //   망이 느리거나 기기가 바쁠 때 지형이 수십 초 늦게 서고, 그사이 고른 화질도 늦게 얹혔다(tests/flaky.md)
  const _styleReady = () => { try { _map3dTerrainSky(_ml3d); } catch (e) { _swallow(e); } };
  _ml3d.on('style.load', _styleReady);
  try { if (_ml3d.isStyleLoaded()) _styleReady(); } catch (e) { _swallow(e); }

  _ml3d.on('error', (e) => console.warn('[3D] map error:', e && e.error ? e.error.message : e));
  // 사용자가 3D 지도를 수동 회전할 때도 마커가 실제 기수를 가리키도록 갱신
  _ml3d.on('rotate', () => { try { _update3dMarker(); } catch(e) { _swallow(e); } });

  _ml3d.on('load', () => {
    _ml3dReady = true;
    try { _map3dTerrainSky(_ml3d); } catch (e) { _swallow(e); }   // 꾸밈이 설 때 이미 얹었으면 그대로

    // Aircraft marker. Maplibre controls the OUTER element's transform for
    // positioning, so heading rotation is applied to an INNER wrapper instead.
    const el = document.createElement('div');
    el.style.cssText = 'width:18px;height:18px;';
    const inner = document.createElement('div');
    inner.className = 'ac3d-inner';
    inner.style.cssText = 'width:18px;height:18px;transition:transform 0.1s linear;';
    inner.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
      <polygon points="12,2 15,18 12,15 9,18" fill="#00ff88" stroke="#000" stroke-width="1"/>
    </svg>`;
    el.appendChild(inner);
    _ml3dMarker = new maplibregl.Marker({ element: el, pitchAlignment: 'viewport', rotationAlignment: 'viewport' })
      .setLngLat([S.lon, S.lat])
      .addTo(_ml3d);
    // Aircraft trail — draped on terrain surface (no z, terrain-following)
    _ml3d.addSource('ac-trail', {
      type: 'geojson',
      data: { type: 'Feature', geometry: { type: 'LineString', coordinates: [] } }
    });
    _ml3d.addLayer({
      id: 'ac-trail', type: 'line', source: 'ac-trail',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': '#00ff88',
        'line-width': 2.5,
        'line-opacity': 0.85
      }
    }, _firstSymbolLayerId());

    _update3dMarker();
    _update3dTrail();
    // 함정(09-cdu.js) — 실제 크기 모형과 항적
    try { if (typeof _ship3dEnsure === 'function') _ship3dEnsure(); } catch (e) { _swallow(e); }
    // 흰수리 3D 모형(15-heli3d.js) — 실제 크기(전장 20m)
    try { if (typeof heli3dAddTo === 'function') heli3dAddTo(_ml3d); } catch (e) { _swallow(e); }
    // 레이더가 이미 켜져 있으면 3D에도 적용
    if (rainActive && _rainFrames.length) {
      const f = _rainFrames[_rainFrameIdx];
      const tileUrl = `${f._host}${f.path}/256/{z}/{x}/{y}/2/1_1.png`;
      try {
        _ml3d.addSource('rain-src', { type:'raster', tiles:[tileUrl], tileSize:256, attribution:'RainViewer' });
        _ml3d.addLayer({ id:'rain-layer', type:'raster', source:'rain-src', paint:{'raster-opacity':0.55} }, _firstSymbolLayerId());
      } catch (e) { _swallow(e); }
    }
    _ml3d.resize();
  });

  // 확대·나침반 버튼은 왼쪽 아래 축척 바로 위에(기울기 ▲▼ 는 그 오른쪽 · index.html #tilt-ctrl)
  _ml3d.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-left');
  // 2D와 동일한 km+NM 이중 축척 위젯(.vfr-scale) — maplibre 컨트롤 컨테이너를
  // 거치지 않고 지도 컨테이너에 직접 절대배치(left:10px)해 2D와 픽셀 단위로 정렬
  const _sc3d = new DualScale3D();
  window._ml3dScale = _sc3d;          // 검사에서 축척 계산을 직접 확인한다
  const _sc3dEl = _sc3d.onAdd(_ml3d);
  _sc3dEl.style.cssText += ';position:absolute;left:10px;bottom:62px;z-index:850;margin:0;';
  _ml3d.getContainer().appendChild(_sc3dEl);
}

// ── 3D 1인칭 화면 상태 맞추기 ── (종전의 CHIN BUBBLE — 발밑 창 두 장 — 은 없앴다: Cockpit 모드가 대신한다)
// SIM 진입 · 해제, 3D 창 옮기기, 시점 바꾸기에서 부른다 — 축척 · 확대 버튼(sim3d) · 기수 · EXT 버튼을 맞춘다.
function syncChinView() {
  const d3 = document.getElementById('map3d');
  if (!d3) return;
  const sim = (typeof simModeOn !== 'undefined') && simModeOn;
  // SIM 이면 축척·3D 확대/기울기 버튼을 감춘다(index.html #map3d.sim3d)
  // (Cockpit Mode 의 조종석 시야도 같다 — 07-sim.js cockpitStart · 15-heli3d.js ckCamOn)
  const fp = sim || (typeof ckCamOn === 'function' && ckCamOn());
  if (d3.classList.contains('sim3d') !== fp) d3.classList.toggle('sim3d', fp);
  // 1인칭의 기수(15-heli3d.js) — 외부 시점·SIM 해제면 숨긴다
  try { if (typeof heli3dNoseSync === 'function' && !(sim && !((typeof simExtView !== 'undefined') && simExtView))) heli3dNoseSync(null); }
  catch (e) { _swallow(e); }
  // 외부 시점 버튼(외부화면 · 예전 EXT) — 3D 버튼 줄에 늘 보인다(SIM · Cockpit · 절차 훈련판 모두)
  const ext = document.getElementById('ext-btn');
  const extOn = (typeof simExtView !== 'undefined') && simExtView;
  if (ext) {
    if (!ext.classList.contains('show')) ext.classList.add('show');
    if (ext.classList.contains('on') !== extOn) ext.classList.toggle('on', extOn);
  }
  // 외부 시점 카메라 버튼 — 외부화면일 때만
  const ec = document.getElementById('extcam-3d');
  if (ec && ec.classList.contains('show') !== extOn) ec.classList.toggle('show', extOn);
}
// ── 이어지는 부분은 04b-map-ui.js ──
