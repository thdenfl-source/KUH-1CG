// ══════════════════════════════════════════════════════
// 04b-map-ui.js — 04-map.js 둘째 조각(2026-12 큰 파일 나누기 22): 3D 화면 FCP · 3D 버튼 줄 · 비 · 바람 · 기체 기호 · 3D 타일 메모리
//   04-map.js 바로 뒤에 읽는다(클래식 스크립트 — 전역을 함께 쓴다 · 앞 조각이 읽히는 동안 이 조각의 이름을 부르지 않는다)
// ══════════════════════════════════════════════════════
// ── 3D 화면의 FCP ──
// PFD 아래 FCP(.ctrl-bar 의 세 줄)를 통째로 3D 화면 왼쪽 아래에 한 창으로 띄운다(FCP ON/OFF 버튼 하나).
// 버튼 그 자체를 옮겨 오므로 기능·상태가 그대로다(닫으면 제자리로 돌려놓는다). PFD 가 화면에 없는
// Cockpit Mode 화면에서만 연다 — 분할 화면은 PFD 아래에 FCP 가 이미 있다. 켜면 L CHIN 창은 닫힌다.
// (안쪽 이름은 L·R 두 칸이던 때를 따른다 — 지금은 L 칸 하나만 쓴다)
let fcpL = false, fcpR = false;
let _fcpParts = null;            // [{ el, side, row, ph(제자리 표시) }]
let _fcpKey = '';
// 3D 단독(지도 창의 3D 를 크게 보기)과 Cockpit Mode(조종) — 둘 다 3D 를 화면 가득 쓰지만
//   조종 도구(3D FCP L · R · 화면 조종간 · GYRO)는 Cockpit Mode 에서만 나온다(3D 단독은 보기만)
function m3dSoloShown() { return (typeof _soloActive !== 'undefined') && _soloActive && _soloCurrent === 'm3d' && !!_ml3d && _map3dShown(); }
function cockpitModeOn() { return !!window._cockpitOn && m3dSoloShown(); }
function fcp3dAvail() {
  if (acIs('as565')) return false;   // 팬더 — 흰수리 FCP 가 없다
  return cockpitModeOn();
}
function _fcpSplit() {
  if (_fcpParts) return _fcpParts;
  const bar = document.querySelector('#pfd-wrap .ctrl-bar');
  if (!bar) return [];
  _fcpParts = [];
  // 3D 단독 화면에서도 비행 조작에 쓰는 PFD 소프트키를 FCP 패널 바로 위에 — 첫 줄 소프트키, 둘째 줄 FCP 패널(07-sim.js)
  const cnf = bar.querySelector(':scope > #cn-fcp');                 // CN-235 — 흰수리 FCP 대신 AP · 노브 띠(43-cn235panel.js)
  if (cnf) { _fcpParts.push({ el: cnf, side: 'L', row: 0, ph: null }); return _fcpParts; }
  const sk = bar.querySelector(':scope > #pfd-sk');
  const simple = bar.querySelector(':scope > #fcp-simple');
  let off = 0;
  if (sk) _fcpParts.push({ el: sk, side: 'L', row: off++, ph: null });
  if (simple) _fcpParts.push({ el: simple, side: 'L', row: off++, ph: null });
  [...bar.querySelectorAll(':scope > .ctrl-sub-row')].forEach((row, r0) => {
    const ri = r0 + off;
    // 칸(무리)만 세어 반으로 가르고, 칸 사이 구분선(.ctrl-div)은 뒤 칸을 따라간다(반의 맨 앞 구분선은 두고 간다)
    const kids = [...row.children];
    const items = kids.filter(e => !e.classList.contains('ctrl-div'));
    const half = items.length;          // 한 창 — 모두 왼쪽(L) 칸으로
    let seen = 0, last = { L: false, R: false };
    kids.forEach((el, i) => {
      if (el.classList.contains('ctrl-div')) {
        const next = kids.slice(i + 1).find(e => !e.classList.contains('ctrl-div'));
        if (!next) return;
        const sd = items.indexOf(next) < half ? 'L' : 'R';
        if (last[sd]) _fcpParts.push({ el, side: sd, row: ri, ph: null });
        return;
      }
      const sd = seen < half ? 'L' : 'R'; seen++;
      last[sd] = true;
      _fcpParts.push({ el, side: sd, row: ri, ph: null });
    });
  });
  return _fcpParts;
}
function _fcpBox(side) {
  const d3 = document.getElementById('map3d');
  if (!d3) return null;
  const id = side === 'L' ? 'fcp3d-l' : 'fcp3d-r';
  let box = document.getElementById(id);
  if (!box) {
    box = document.createElement('div'); box.id = id; box.className = 'fcp3d fcp3d-' + side.toLowerCase();
    const inner = document.createElement('div'); inner.className = 'fcp3d-in ctrl-bar';
    for (let r = 0; r < 3; r++) { const rd = document.createElement('div'); rd.className = 'ctrl-sub-row'; inner.appendChild(rd); }
    box.appendChild(inner);
    d3.appendChild(box);
  }
  return box;
}
// 3D 화면 너비의 반 · 높이의 45% 안에 들도록 줄여 그리고(키우지는 않는다) 상자를 그 크기로
function _fcpFit(box) {
  const inner = box && box.firstElementChild;
  const host = box && box.parentElement;
  if (!inner || !host) return;
  inner.style.transform = 'none';
  const nw = inner.scrollWidth, nh = inner.scrollHeight;
  if (!nw || !nh) return;
  const k = Math.min(1, host.clientWidth * 0.5 / nw, host.clientHeight * 0.45 / nh);
  inner.style.transform = `scale(${k.toFixed(4)})`;
  box.style.width = Math.ceil(nw * k) + 4 + 'px';
  box.style.height = Math.ceil(nh * k) + 4 + 'px';
}
function syncFcp3d() {
  const avail = fcp3dAvail();
  const wantL = avail && fcpL, wantR = avail && fcpR;
  ['L', 'R'].forEach(sd => {
    const b = document.getElementById('fcp-' + sd.toLowerCase() + '-btn');
    if (!b) return;
    const on = sd === 'L' ? wantL : wantR;
    if (b.classList.contains('on') !== on) b.classList.toggle('on', on);
    if (sd === 'L') { const t = fcpL ? 'FCP ON' : 'FCP OFF'; if (b.textContent !== t) b.textContent = t; }
    if (b.classList.contains('dim') === avail) b.classList.toggle('dim', !avail);
  });
  const key = `${wantL}|${wantR}`;
  if (key === _fcpKey) return;
  _fcpKey = key;
  _fcpSplit().forEach(p => {
    const want = p.side === 'L' ? wantL : wantR;
    if (want && !p.ph) {
      p.ph = document.createComment('fcp3d'); p.el.before(p.ph);
      const box = _fcpBox(p.side);
      if (box) box.firstElementChild.children[p.row].appendChild(p.el);
    } else if (!want && p.ph) {
      p.ph.replaceWith(p.el); p.ph = null;
    }
  });
  ['L', 'R'].forEach(sd => {
    const box = _fcpBox(sd); if (!box) return;
    const on = sd === 'L' ? wantL : wantR;
    box.classList.toggle('show', on);
    if (on) requestAnimationFrame(() => _fcpFit(box));
  });
}
function toggleFcp3d(side) {
  if (!fcp3dAvail()) {
    uiToast('FCP 는 Cockpit Mode 화면에서 엽니다 — 분할 화면은 PFD 아래에 FCP 가 있습니다', '', 2500);
    return;
  }
  fcpL = !fcpL; fcpR = false;          // 한 창(왼쪽 아래)
  syncFcp3d();
}
window.addEventListener('resize', () => {
  ['fcp3d-l', 'fcp3d-r'].forEach(id => { const b = document.getElementById(id); if (b && b.classList.contains('show')) _fcpFit(b); });
});
// (버튼 연결은 14-simmode.js 에서 — 이 파일은 appRegister(09-cdu.js)보다 먼저 읽힌다)

// 3D 조작 버튼 묶음 접기/펴기(index.html #ctl3d)
function toggleCtl3d() {
  const box = document.getElementById('ctl3d'); if (!box) return;
  const c = box.classList.toggle('collapsed');
  const t = document.getElementById('ctl3d-tog'); if (t) t.textContent = c ? '▼ 3D 버튼' : '▲ 접기';
}
// 3D(maplibre)용 이중 축척 — 2D L.Control.DualScale과 동일한 마크업/CSS·계산방식
class DualScale3D {
  onAdd(map) {
    this._map = map;
    const div = document.createElement('div');
    div.className = 'vfr-scale';
    const kmRow = document.createElement('div'); kmRow.className = 'vfr-scale-row';
    this._kmBar = document.createElement('div'); this._kmBar.className = 'vfr-scale-bar vfr-scale-km';
    this._kmLbl = document.createElement('span');
    kmRow.appendChild(this._kmBar); kmRow.appendChild(this._kmLbl);
    const nmRow = document.createElement('div'); nmRow.className = 'vfr-scale-row';
    this._nmBar = document.createElement('div'); this._nmBar.className = 'vfr-scale-bar vfr-scale-nm';
    this._nmLbl = document.createElement('span');
    nmRow.appendChild(this._nmBar); nmRow.appendChild(this._nmLbl);
    div.appendChild(kmRow); div.appendChild(nmRow);
    this._div = div;
    this._upd = () => this._update();
    map.on('move', this._upd);
    this._update();
    return div;
  }
  onRemove() { if (this._map) this._map.off('move', this._upd); if (this._div) this._div.remove(); }
  _mpp() {
    // 화면 하단(축척 위치) 줄의 m/px — 카메라 기하로 셈한다.
    // 종전에는 unproject() 로 땅 위 두 점을 집었는데, 지형을 켜면 unproject 가
    // GPU 에서 화면을 읽어 와야 해서(readPixels) 그릴 때마다 렌더링이 멈췄다.
    // 카메라가 매 프레임 움직이는 추종·SIM 에서 3D 가 버벅거린 원인이 그것이다.
    //   중심의 m/px = 78,271.5 × cos(위도) / 2^zoom   (512px 타일)
    //   아래쪽 줄은 원근으로 가까워진다: × cos(a)·cos(φ) / cos(φ − a)
    //     φ = 기울기, a = 그 줄이 중심선에서 아래로 벌어진 각
    const m = this._map, H = m.getContainer().clientHeight || 1;
    const mppC = 78271.51696 * Math.cos(m.getCenter().lat * D2R) / Math.pow(2, m.getZoom());
    let fov = 36.87;
    try { if (Number.isFinite(m.transform.fov)) fov = m.transform.fov; } catch (e) { _swallow(e); }
    const f = (H / 2) / Math.tan(fov / 2 * D2R);
    const a = Math.atan(Math.max(0, H / 2 - 60) / f);
    const phi = Math.min(85, Math.max(0, m.getPitch())) * D2R;
    return mppC * Math.cos(a) * Math.cos(phi) / Math.cos(phi - a);
  }
  _nice(maxM, unitM, unit, mpp) {
    const steps = [0.01,0.02,0.05,0.1,0.2,0.5,1,2,5,10,20,50,100,200,500,1000];
    const maxU = maxM / unitM;
    let v = steps[0];
    for (const s of steps) { if (s <= maxU) v = s; else break; }
    return { px: v * unitM / mpp, label: v + ' ' + unit };
  }
  _update() {
    // 1인칭(SIM)은 지평선을 보는 그림이라 축척이 뜻이 없다 — 숨긴다
    const hide = (typeof simModeOn !== 'undefined') && simModeOn;
    if (this._div.style.display !== (hide ? 'none' : '')) this._div.style.display = hide ? 'none' : '';
    if (hide) return;
    const MAXW = 120, mpp = this._mpp();
    if (!isFinite(mpp) || mpp <= 0) return;
    const maxM = MAXW * mpp;
    const km = this._nice(maxM, 1000, 'km', mpp);
    const nm = this._nice(maxM, NM2M, 'NM', mpp);
    this._kmBar.style.width = Math.min(km.px, MAXW) + 'px'; this._kmLbl.textContent = km.label;
    this._nmBar.style.width = Math.min(nm.px, MAXW) + 'px'; this._nmLbl.textContent = nm.label;
  }
}

function _update3dMarker() {
  // 흰수리 모형(15-heli3d.js)이 화면에 있으면 매 프레임 다시 그린다(SIM 외부 시점 포함)
  try { if (typeof heli3dTick === 'function') heli3dTick(); } catch (e) { _swallow(e); }
  if (!_ml3d || !_ml3dMarker || !_map3dShown()) return;
  // 1인칭(SIM)에서는 눈이 곧 헬기 자리다 — 제 마커는 지도에서 아예 뗀다.
  // 숨기기만 하면 maplibre 가 지형에 가렸는지 보려고 GPU 에서 화면을 읽어 와
  // (readPixels) 매 프레임 렌더링이 멈칫한다.
  const sim = (typeof simModeOn !== 'undefined') && simModeOn;
  const onMap = !!_ml3dMarker.getElement().isConnected;
  if (sim) { if (onMap) _ml3dMarker.remove(); return; }
  if (!onMap) _ml3dMarker.addTo(_ml3d);
  _ml3dMarker.setLngLat([S.lon, S.lat]);
  // 모형이 충분히 크게 보이면 삼각형 표식은 숨긴다 — 멀어서 작으면 표식으로 자리를 보인다
  {
    let big = false;
    try { if (typeof heli3dScreenLen === 'function') big = heli3dScreenLen(_ml3d) >= HELI3D_MARKER_PX; }
    catch (e) { _swallow(e); }
    const el = _ml3dMarker.getElement();
    if ((el.style.visibility === 'hidden') !== big) el.style.visibility = big ? 'hidden' : '';
  }
  // Rotate the inner wrapper (outer element's transform is owned by maplibre)
  // rotationAlignment:'viewport'(화면 기준)이므로 카메라 방위를 빼야
  // 삼각형이 실제 기수방향을 가리킨다 (예: 팔로우 중에는 항상 화면 위쪽).
  const inner = _ml3dMarker.getElement().querySelector('.ac3d-inner');
  if (inner) inner.style.transform = `rotate(${S.hdg - _ml3d.getBearing()}deg)`;
}

let rainLayer = null;
let rainActive = false;
let _rainFrames = [];
let _rainFrameIdx = 0;
let _rainRefreshTimer = null;
let _rain3dLayerId = null;

async function _loadRainFrames() {
  const res = await fetch('https://api.rainviewer.com/public/weather-maps.json');
  const data = await res.json();
  return { host: data.host, frames: data.radar.past.slice(-6) }; // 최근 6프레임
}

function _setRainFrame(host, frame) {
  if (rainLayer) { leafMap.removeLayer(rainLayer); rainLayer = null; }
  const tileUrl = `${host}${frame.path}/256/{z}/{x}/{y}/2/1_1.png`;
  rainLayer = L.tileLayer(tileUrl, { opacity: 0.6, attribution: 'RainViewer', zIndex: 500 });
  rainLayer.addTo(leafMap);

  // 3D 맵에도 적용
  if (_ml3d && _ml3d.loaded()) {
    const src = _ml3d.getSource ? _ml3d.getSource('rain-src') : null;
    if (src) {
      src.tiles = [tileUrl];
      src.setTiles([tileUrl]);
    } else {
      try {
        if (_ml3d.getSource('rain-src')) _ml3d.removeLayer('rain-layer'), _ml3d.removeSource('rain-src');
      } catch (e) { _swallow(e); }
      _ml3d.addSource('rain-src', { type:'raster', tiles:[tileUrl], tileSize:256, attribution:'RainViewer' });
      _ml3d.addLayer({ id:'rain-layer', type:'raster', source:'rain-src', paint:{'raster-opacity':0.55} }, _firstSymbolLayerId());
      _rain3dLayerId = 'rain-layer';
    }
  }

  // 타임스탬프 표시
  const ts = new Date(frame.time * 1000);
  const label = `${ts.getUTCHours().toString().padStart(2,'0')}:${ts.getUTCMinutes().toString().padStart(2,'0')}Z`;
  const btn = document.getElementById('rain-btn');
  if (btn) btn.textContent = `RAIN ${label}`;
}

function _startRainAnim() {
  frameOn('rainAnim', () => {   // 한 그림 박자(00-sched · 단순화 23) — 0.8초마다 다음 장
    if (!_rainFrames.length) return;
    _rainFrameIdx = (_rainFrameIdx + 1) % _rainFrames.length;
    _setRainFrame(_rainFrames[0]._host, _rainFrames[_rainFrameIdx]);
  }, 1.25);
}

function _stopRainAnim() {
  frameOff('rainAnim');
}

async function toggleRain() {
  // RAIN 버튼은 뺐다(시뮬에서는 쓰지 않는다) — 다른 곳에서 부르면 빈 단추로 돈다
  const btn = document.getElementById('rain-btn') || { textContent: '', classList: { add() {}, remove() {} } };
  if (rainActive) {
    _stopRainAnim();
    if (_rainRefreshTimer) { clearInterval(_rainRefreshTimer); _rainRefreshTimer = null; }
    if (rainLayer) { leafMap.removeLayer(rainLayer); rainLayer = null; }
    if (_ml3d && _ml3d.loaded()) {
      try { _ml3d.removeLayer('rain-layer'); _ml3d.removeSource('rain-src'); } catch (e) { _swallow(e); }
    }
    rainActive = false;
    btn.classList.remove('rain-active');
    btn.textContent = 'RAIN';
    return;
  }
  btn.textContent = '…';
  try {
    const { host, frames } = await _loadRainFrames();
    _rainFrames = frames.map(f => ({ ...f, _host: host }));
    _rainFrameIdx = _rainFrames.length - 1;
    _setRainFrame(host, _rainFrames[_rainFrameIdx]);
    rainActive = true;
    btn.classList.add('rain-active');
    _startRainAnim();
    // 5분마다 자동 갱신
    _rainRefreshTimer = setInterval(async () => {
      try {
        const { host: h2, frames: f2 } = await _loadRainFrames();
        _rainFrames = f2.map(f => ({ ...f, _host: h2 }));
        _rainFrameIdx = _rainFrames.length - 1;
      } catch (e) { _swallow(e); }
    }, 5 * 60 * 1000);
  } catch (e) {
    btn.textContent = 'RAIN';
    uiAlert('강수 레이더 로드 실패. 네트워크를 확인하세요.');
  }
}

let windLayer = null;
let windActive = false;

async function loadWindLayer() {
  const bounds = leafMap.getBounds();
  const latMin = bounds.getSouth(), latMax = bounds.getNorth();
  const lonMin = bounds.getWest(), lonMax = bounds.getEast();
  const gridN = 8;
  const latStep = (latMax - latMin) / (gridN - 1);
  const lonStep = (lonMax - lonMin) / (gridN - 1);

  const lats = [], lons = [];
  for (let i = 0; i < gridN; i++) {
    lats.push(+(latMin + i * latStep).toFixed(4));
    lons.push(+(lonMin + i * lonStep).toFixed(4));
  }

  const latParam = lats.join(',');
  const lonParam = lons.join(',');
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latParam}&longitude=${lonParam}&current=wind_speed_10m,wind_direction_10m&wind_speed_unit=ms&timeformat=unixtime`;

  const res = await fetch(url);
  const data = await res.json();
  const entries = Array.isArray(data) ? data : [data];

  const uData = [], vData = [];
  for (let j = 0; j < gridN; j++) {
    const row = entries[j] || entries[0];
    const spd = row.current.wind_speed_10m;
    const dir = row.current.wind_direction_10m * D2R;
    const u = -spd * Math.sin(dir);
    const v = -spd * Math.cos(dir);
    for (let i = 0; i < gridN; i++) {
      uData.push(u);
      vData.push(v);
    }
  }

  const velocityData = [
    {
      header: {
        parameterCategory: 2, parameterNumber: 2,
        lo1: lonMin, lo2: lonMax, la1: latMax, la2: latMin,
        dx: (lonMax - lonMin) / (gridN - 1), dy: (latMax - latMin) / (gridN - 1),
        nx: gridN, ny: gridN
      },
      data: uData
    },
    {
      header: {
        parameterCategory: 2, parameterNumber: 3,
        lo1: lonMin, lo2: lonMax, la1: latMax, la2: latMin,
        dx: (lonMax - lonMin) / (gridN - 1), dy: (latMax - latMin) / (gridN - 1),
        nx: gridN, ny: gridN
      },
      data: vData
    }
  ];

  await libNeed('velocity');   // 바람 입자 라이브러리는 이때 읽는다(최적화 25 · 처음 화면에서는 받지 않는다)
  return L.velocityLayer({
    data: velocityData,
    maxVelocity: 20,
    velocityScale: 0.008,
    particleAge: 64,
    lineWidth: 1.5,
    particleMultiplier: 0.003,
    colorScale: ['#ffffcc','#a1dab4','#41b6c4','#2c7fb8','#253494'],
    displayValues: true,
    displayOptions: {
      velocityType: 'Wind',
      position: 'bottomleft',
      emptyString: '바람 데이터 없음',
      angleConvention: 'bearingCCW',
      speedUnit: 'm/s'
    }
  });
}

let _windAptLayer = null;

async function _loadAirportWinds() {
  // Open-Meteo에서 모든 공항 풍향/풍속 병렬 요청
  const base = 'https://api.open-meteo.com/v1/forecast?current=wind_speed_10m,wind_direction_10m&wind_speed_unit=kn&timeformat=unixtime';
  const results = await Promise.allSettled(
    AIRPORTS_KR.map(a =>
      fetch(`${base}&latitude=${a.lat}&longitude=${a.lon}`)
        .then(r => r.json())
        .then(d => ({ icao: a.icao, name: a.name, lat: a.lat, lon: a.lon,
          spd: Math.round(d.current.wind_speed_10m),
          dir: Math.round(d.current.wind_direction_10m) }))
    )
  );
  return results.filter(r => r.status === 'fulfilled').map(r => r.value);
}

function _makeWindIcon(dir, spd) {
  const color = spd < 10 ? '#88ffcc' : spd < 20 ? '#ffdd44' : '#ff6644';
  return L.divIcon({
    className: '',
    iconSize: [48, 48],
    iconAnchor: [24, 24],
    html: `<div style="width:48px;height:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;">
      <div style="font-size:18px;transform:rotate(${dir}deg);line-height:1;color:${color};">↑</div>
      <div style="font-size:9px;color:${color};font-weight:bold;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica Neue,Arial,sans-serif;line-height:1.2;">${spd}kt</div>
    </div>`,
  });
}

async function toggleWind() {
  const btn = document.getElementById('wind-btn');
  if (windActive) {
    if (windLayer) { leafMap.removeLayer(windLayer); windLayer = null; }
    if (_windAptLayer) { leafMap.removeLayer(_windAptLayer); _windAptLayer = null; }
    windActive = false;
    btn.classList.remove('wind-active');
    btn.textContent = 'WIND';
    return;
  }
  btn.textContent = '…';
  try {
    // 속도장 레이어 + 공항 풍향 화살표 동시 로드
    const [wl, aptWinds] = await Promise.all([loadWindLayer(), _loadAirportWinds()]);
    windLayer = wl;
    windLayer.addTo(leafMap);

    _windAptLayer = L.layerGroup(
      aptWinds.map(w => L.marker([w.lat, w.lon], { icon: _makeWindIcon(w.dir, w.spd), zIndexOffset: 600 })
        .bindTooltip(`${w.icao} ${w.name}<br>${fmtA(toMag(w.dir))}° / ${w.spd}kt`, { direction:'top', offset:[0,-24] }))
    ).addTo(leafMap);

    windActive = true;
    btn.classList.add('wind-active');
    btn.textContent = 'WIND';
  } catch (e) {
    console.error('Wind layer error:', e);
    btn.textContent = 'WIND';
    uiAlert('바람 데이터 로드 실패. 네트워크를 확인하세요.');
  }
}

// 2D 지도의 내 헬기 — 흰수리 평면도(위에서 본 모습). 1.8px = 1m 로 그려 전장 20m 가 36px 다.
// 기준점(가운데 20,20)은 3D 모형·착함 판정과 같은 전장의 한가운데. 기수가 위(북)이고 기수 방향만큼 돌린다.
//   흰 동체 · 붉은 엔진 덮개 · 노랑 → 파랑 꼬리 · 연료탱크 · 왼쪽 수평안정판 · 오른쪽 꼬리로터 · 주로터 4엽
const AC_ICON_SVG = `<svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
  <circle cx="20" cy="14.7" r="12.7" fill="none" stroke="#ffffff" stroke-width="0.5" stroke-dasharray="1.6 1.4" opacity="0.6"/>
  <ellipse cx="16.76" cy="19.5" rx="0.95" ry="2.8" fill="#f4f5f6" stroke="#111" stroke-width="0.45"/>
  <ellipse cx="23.24" cy="19.5" rx="0.95" ry="2.8" fill="#f4f5f6" stroke="#111" stroke-width="0.45"/>
  <path d="M20 2.9 L20.9 3.8 L21.4 4.9 L22.1 7 L22.34 8.8 L22.38 10.1 L22.38 20.7 L22.2 22.2 L21.8 23.6 L21.44 25
           L21.08 27.2 L20.81 29.9 L20.6 32.6 L20.47 35.1 L20 36.65 L19.53 35.1 L19.4 32.6 L19.19 29.9 L18.92 27.2
           L18.56 25 L18.2 23.6 L17.8 22.2 L17.62 20.7 L17.62 10.1 L17.66 8.8 L17.9 7 L18.6 4.9 L19.1 3.8 Z"
        fill="#f4f5f6" stroke="#111" stroke-width="0.6" stroke-linejoin="round"/>
  <path d="M18.5 8.1 Q20 7.3 21.5 8.1 L21.6 22.9 L18.4 22.9 Z" fill="#d9262c"/>
  <rect x="17.85" y="13.5" width="0.75" height="8.1" rx="0.35" fill="#3b3f45"/>
  <rect x="21.4" y="13.5" width="0.75" height="8.1" rx="0.35" fill="#3b3f45"/>
  <path d="M18 22.9 L22 22.9 L21.17 26.7 L18.83 26.7 Z" fill="#f2c21b"/>
  <path d="M18.83 26.7 L21.17 26.7 L21.08 27.2 L20.81 29.9 L20.6 32.6 L20.47 35.1 L20 36.65 L19.53 35.1 L19.4 32.6
           L19.19 29.9 L18.92 27.2 Z" fill="#233f94"/>
  <path d="M18.3 6.6 L21.7 6.6 L22.1 8.3 L17.9 8.3 Z" fill="#2a3846"/>
  <ellipse cx="20" cy="3.7" rx="0.8" ry="0.75" fill="#33363a"/>
  <path d="M19.64 32.6 L15.95 32.9 L16 34.2 L19.64 34.4 Z" fill="#d9262c" stroke="#111" stroke-width="0.35"/>
  <line x1="20.8" y1="32.8" x2="20.8" y2="38" stroke="#3b3f45" stroke-width="0.9" stroke-linecap="round"/>
  <g stroke="#3b3f45" stroke-width="1.15" stroke-linecap="round" opacity="0.9">
    <line x1="11" y1="5.7" x2="29" y2="23.7"/><line x1="29" y1="5.7" x2="11" y2="23.7"/>
  </g>
  <circle cx="20" cy="14.7" r="1.2" fill="#2b2e33"/>
</svg>`;
// 기종마다 제 평면도(00-aircraft.js AC_TYPE) — 같은 40×40 칸 · 가운데(20,20)가 기준점 · 기수가 위
// Bell 206B-3 — 흰 동체 · 파란 띠 · 2엽 주로터(지름 10.2m) · 가는 꼬리 · 수평안정판 · 스키드
const AC_ICON_B206 = `<svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
  <circle cx="20" cy="15" r="9.2" fill="none" stroke="#ffffff" stroke-width="0.5" stroke-dasharray="1.6 1.4" opacity="0.6"/>
  <line x1="16.6" y1="11" x2="16.6" y2="20.5" stroke="#2b2e33" stroke-width="0.8" stroke-linecap="round"/>
  <line x1="23.4" y1="11" x2="23.4" y2="20.5" stroke="#2b2e33" stroke-width="0.8" stroke-linecap="round"/>
  <path d="M20 8.2 Q22.6 8.6 22.7 12 L22.4 19.6 Q21.6 21.6 20.6 22 L20.45 34.5 L19.55 34.5 L19.4 22 Q18.4 21.6 17.6 19.6 L17.3 12 Q17.4 8.6 20 8.2 Z" fill="#f4f5f6" stroke="#111" stroke-width="0.55" stroke-linejoin="round"/>
  <path d="M17.8 9.8 Q20 8.6 22.2 9.8 L22.3 11.4 L17.7 11.4 Z" fill="#7fb3d6" opacity="0.9"/>
  <rect x="17.4" y="15.5" width="5.2" height="1.4" fill="#1f4fa3"/>
  <path d="M17 29.4 L23 29.4 L23 30.6 L17 30.6 Z" fill="#f4f5f6" stroke="#111" stroke-width="0.4"/>
  <line x1="20.8" y1="33" x2="20.8" y2="36.8" stroke="#3b3f45" stroke-width="0.8" stroke-linecap="round"/>
  <line x1="12.8" y1="7.8" x2="27.2" y2="22.2" stroke="#3b3f45" stroke-width="1.1" stroke-linecap="round" opacity="0.9"/>
  <circle cx="20" cy="15" r="1" fill="#2b2e33"/>
</svg>`;
// AS565MB 팬더 — 위에서 본 해경 도색(흰 기수 · 빨간 엔진 덮개 · 파란 꼬리붐 · 파란 수평안정판 · 빨간 페네스트론) · 4날개 주로터
const AC_ICON_AS565 = `<svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
  <path d="M20 3 Q23.6 3.6 23.8 9 L23.6 19 Q22.6 22.4 21.2 23 L21 30 L19 30 L18.8 23 Q17.4 22.4 16.4 19 L16.2 9 Q16.4 3.6 20 3 Z" fill="#f4f5f6" stroke="#111" stroke-width="0.55" stroke-linejoin="round"/>
  <path d="M17.6 5.6 Q20 4.2 22.4 5.6 L22.6 8.4 L17.4 8.4 Z" fill="#5f7d96" opacity="0.95"/>
  <path d="M16.8 10.5 Q20 9.6 23.2 10.5 L23 19 Q21.8 21.6 20 21.8 Q18.2 21.6 17 19 Z" fill="#d9262e"/>
  <path d="M18.9 21.8 L21.1 21.8 L21 30 L19 30 Z" fill="#1f3f8f"/>
  <path d="M18.9 22.4 L21.1 22.4 L21.1 23.6 L18.9 23.6 Z" fill="#f2c418"/>
  <path d="M14.8 26.6 L25.2 26.6 L25.2 28 L14.8 28 Z" fill="#1f3f8f" stroke="#111" stroke-width="0.35"/>
  <ellipse cx="20" cy="32.4" rx="1.6" ry="3" fill="#d9262e" stroke="#111" stroke-width="0.4"/>
  <line x1="8.6" y1="3.6" x2="31.4" y2="26.4" stroke="#3b3f45" stroke-width="1.1" stroke-linecap="round" opacity="0.9"/>
  <line x1="31.4" y1="3.6" x2="8.6" y2="26.4" stroke="#3b3f45" stroke-width="1.1" stroke-linecap="round" opacity="0.9"/>
  <circle cx="20" cy="15" r="1.1" fill="#2b2e33"/>
</svg>`;
// Ka-32C — 위에서 본 해경 도색(흰 몸통 · 파란 띠 · 주황 줄) · 짧고 넓은 몸통 · 짧은 꼬리 · 수평꼬리 끝 쌍꼬리날개 · 동축 3날개 로터 두 겹(서로 엇갈려 6날개로 보인다)
const AC_ICON_KA32 = `<svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
  <path d="M20 4 Q24.4 4.4 24.6 9 L24.6 21 Q23.4 23.6 21.4 24 L21.2 31 L18.8 31 L18.6 24 Q16.6 23.6 15.4 21 L15.4 9 Q15.6 4.4 20 4 Z" fill="#f4f5f6" stroke="#111" stroke-width="0.55" stroke-linejoin="round"/>
  <path d="M17.2 6.2 Q20 4.8 22.8 6.2 L23 8.6 L17 8.6 Z" fill="#5f7d96" opacity="0.95"/>
  <rect x="15.5" y="13.2" width="9" height="2" fill="#1f4fa3"/><rect x="15.5" y="15.4" width="9" height="0.9" fill="#f08a1c"/>
  <path d="M13.2 29.2 L26.8 29.2 L26.8 30.8 L13.2 30.8 Z" fill="#f4f5f6" stroke="#111" stroke-width="0.4"/>
  <rect x="12.4" y="27.6" width="1.6" height="4.8" rx="0.6" fill="#1f4fa3" stroke="#111" stroke-width="0.35"/>
  <rect x="26" y="27.6" width="1.6" height="4.8" rx="0.6" fill="#1f4fa3" stroke="#111" stroke-width="0.35"/>
  <circle cx="20" cy="14" r="12.6" fill="none" stroke="#ffffff" stroke-width="0.5" stroke-dasharray="1.6 1.4" opacity="0.55"/>
  <g stroke="#3b3f45" stroke-width="1" stroke-linecap="round" opacity="0.9">
    <line x1="20" y1="14" x2="20" y2="1.6"/><line x1="20" y1="14" x2="30.7" y2="20.2"/><line x1="20" y1="14" x2="9.3" y2="20.2"/>
    <line x1="20" y1="14" x2="20" y2="26.4"/><line x1="20" y1="14" x2="30.7" y2="7.8"/><line x1="20" y1="14" x2="9.3" y2="7.8"/>
  </g>
  <circle cx="20" cy="14" r="1.2" fill="#2b2e33"/>
</svg>`;
// S-92A — 위에서 본 해경 도색(흰 기수 · 짙은 레이돔 · 빨간 지붕 · 빨강/노랑/파랑 띠 · 파란 꼬리붐 · 빨간 수평안정판) · 좌우 스폰슨 · 4날개 주로터(지름 17.2m) · 꼬리로터(오른쪽)
const AC_ICON_S92 = `<svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
  <circle cx="20" cy="14" r="13.4" fill="none" stroke="#ffffff" stroke-width="0.5" stroke-dasharray="1.6 1.4" opacity="0.55"/>
  <rect x="14.6" y="13.6" width="2.4" height="7" rx="1.1" fill="#f4f5f6" stroke="#111" stroke-width="0.4"/>
  <rect x="23" y="13.6" width="2.4" height="7" rx="1.1" fill="#f4f5f6" stroke="#111" stroke-width="0.4"/>
  <path d="M20 2.6 Q23 2.9 23.3 7 L23.4 21 Q22.8 23.4 21.3 24.4 L20.9 34.6 L19.1 34.6 L18.7 24.4 Q17.2 23.4 16.6 21 L16.7 7 Q17 2.9 20 2.6 Z" fill="#f4f5f6" stroke="#111" stroke-width="0.55" stroke-linejoin="round"/>
  <ellipse cx="20" cy="3.6" rx="1.4" ry="0.9" fill="#3a3e44"/>
  <path d="M17.6 4.8 Q20 3.8 22.4 4.8 L22.7 7 L17.3 7 Z" fill="#5f7d96" opacity="0.95"/>
  <path d="M17.6 8.2 Q20 7.4 22.4 8.2 L22.5 20.6 Q20 21.6 17.5 20.6 Z" fill="#d9262c"/>
  <rect x="16.9" y="21" width="6.2" height="1.3" fill="#d9262c"/><rect x="17.2" y="22.3" width="5.6" height="1.3" fill="#f2c21b"/>
  <path d="M18.6 23.6 L21.4 23.6 L20.9 34.6 L19.1 34.6 Z" fill="#233f94"/>
  <path d="M15.6 32.2 L24.4 32.2 L24.4 33.6 L15.6 33.6 Z" fill="#d9262c" stroke="#111" stroke-width="0.35"/>
  <line x1="21.3" y1="33" x2="21.3" y2="37.6" stroke="#3b3f45" stroke-width="0.9" stroke-linecap="round"/>
  <g stroke="#3b3f45" stroke-width="1.1" stroke-linecap="round" opacity="0.9">
    <line x1="10.5" y1="4.5" x2="29.5" y2="23.5"/><line x1="29.5" y1="4.5" x2="10.5" y2="23.5"/>
  </g>
  <circle cx="20" cy="14" r="1.2" fill="#2b2e33"/>
</svg>`;
// R22 — 작은 거품 조종석 · 2엽 주로터(지름 7.7m) · 가는 꼬리 · 스키드
const AC_ICON_R22 = `<svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
  <circle cx="20" cy="16" r="6.9" fill="none" stroke="#ffffff" stroke-width="0.5" stroke-dasharray="1.6 1.4" opacity="0.6"/>
  <line x1="17.6" y1="12.4" x2="17.6" y2="19.8" stroke="#2b2e33" stroke-width="0.7" stroke-linecap="round"/>
  <line x1="22.4" y1="12.4" x2="22.4" y2="19.8" stroke="#2b2e33" stroke-width="0.7" stroke-linecap="round"/>
  <path d="M20 11 Q22.3 11.3 22.2 14.4 L21.8 18 Q21 19.4 20.35 19.6 L20.3 30 L19.7 30 L19.65 19.6 Q19 19.4 18.2 18 L17.8 14.4 Q17.7 11.3 20 11 Z" fill="#e23b2e" stroke="#111" stroke-width="0.5" stroke-linejoin="round"/>
  <path d="M18.2 12.2 Q20 11.2 21.8 12.2 L21.9 14.3 L18.1 14.3 Z" fill="#9fd0ee" opacity="0.95"/>
  <line x1="20.6" y1="28.6" x2="20.6" y2="31.6" stroke="#3b3f45" stroke-width="0.7" stroke-linecap="round"/>
  <line x1="15.1" y1="11.1" x2="24.9" y2="20.9" stroke="#3b3f45" stroke-width="1" stroke-linecap="round" opacity="0.9"/>
  <circle cx="20" cy="16" r="0.9" fill="#2b2e33"/>
</svg>`;
// 500MD 디펜더 — 알 모양 객실(올리브 드랍) · 5엽 주로터(지름 8.05m) · 가는 꼬리붐 · T 꼬리 · 스키드
const AC_ICON_MD500 = `<svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
  <circle cx="20" cy="15.5" r="7.4" fill="none" stroke="#ffffff" stroke-width="0.5" stroke-dasharray="1.6 1.4" opacity="0.6"/>
  <line x1="17.2" y1="11.8" x2="17.2" y2="19.6" stroke="#2b2e33" stroke-width="0.7" stroke-linecap="round"/>
  <line x1="22.8" y1="11.8" x2="22.8" y2="19.6" stroke="#2b2e33" stroke-width="0.7" stroke-linecap="round"/>
  <path d="M20 10.2 Q23.1 10.6 23 14.6 Q22.8 18.2 20.45 19.8 L20.35 30.2 L19.65 30.2 L19.55 19.8 Q17.2 18.2 17 14.6 Q16.9 10.6 20 10.2 Z" fill="#5b6640" stroke="#111" stroke-width="0.5" stroke-linejoin="round"/>
  <path d="M17.9 11.6 Q20 10.4 22.1 11.6 L22.3 13.9 L17.7 13.9 Z" fill="#9fd0ee" opacity="0.95"/>
  <line x1="17.6" y1="29.4" x2="22.4" y2="29.4" stroke="#3b3f45" stroke-width="0.9" stroke-linecap="round"/>
  <g stroke="#3b3f45" stroke-width="0.95" stroke-linecap="round" opacity="0.9">
    <line x1="20" y1="15.5" x2="20" y2="8.4"/><line x1="20" y1="15.5" x2="26.8" y2="13.3"/><line x1="20" y1="15.5" x2="24.2" y2="21.2"/>
    <line x1="20" y1="15.5" x2="15.8" y2="21.2"/><line x1="20" y1="15.5" x2="13.2" y2="13.3"/>
  </g>
  <circle cx="20" cy="15.5" r="0.9" fill="#2b2e33"/>
</svg>`;
// CN-235 — 고정익(높은 날개 · 쌍발 터보프롭 · 위로 들린 꼬리 · 수평꼬리) · 해양경찰 도색(흰 바탕 · 파랑 · 주황 띠) — 날개폭 25.8m 를 칸에 맞춰 줄였다
const AC_ICON_CN235 = `<svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
  <path d="M20 2.6 Q21.9 3 22.2 6.5 L22.3 26 Q22 31 20.9 35.6 L19.1 35.6 Q18 31 17.7 26 L17.8 6.5 Q18.1 3 20 2.6 Z" fill="#f4f5f6" stroke="#111" stroke-width="0.6" stroke-linejoin="round"/>
  <path d="M1.4 15.2 L17.8 13.4 L22.2 13.4 L38.6 15.2 L38.6 17.4 L22.2 17.6 L17.8 17.6 L1.4 17.4 Z" fill="#eef0f2" stroke="#111" stroke-width="0.55" stroke-linejoin="round"/>
  <path d="M11.2 31.6 L17.9 30.2 L22.1 30.2 L28.8 31.6 L28.8 33.3 L22 33.2 L18 33.2 L11.2 33.3 Z" fill="#eef0f2" stroke="#111" stroke-width="0.5" stroke-linejoin="round"/>
  <rect x="10.4" y="11" width="2.4" height="8" rx="1" fill="#d8dbde" stroke="#111" stroke-width="0.45"/>
  <rect x="27.2" y="11" width="2.4" height="8" rx="1" fill="#d8dbde" stroke="#111" stroke-width="0.45"/>
  <line x1="7.6" y1="10.6" x2="15.6" y2="10.6" stroke="#3b3f45" stroke-width="0.9" stroke-linecap="round" opacity="0.85"/>
  <line x1="24.4" y1="10.6" x2="32.4" y2="10.6" stroke="#3b3f45" stroke-width="0.9" stroke-linecap="round" opacity="0.85"/>
  <path d="M18.6 4.6 Q20 3.8 21.4 4.6 L21.6 6 L18.4 6 Z" fill="#2a3846"/>
  <rect x="17.8" y="19.5" width="4.5" height="1.3" fill="#1f4fa3"/><rect x="17.85" y="21" width="4.4" height="0.8" fill="#f08a1c"/>
  <line x1="20" y1="28" x2="20" y2="35.4" stroke="#1f4fa3" stroke-width="0.9"/>
  <circle cx="20" cy="20" r="0.9" fill="#2b2e33"/>
</svg>`;
function acIconSvg() {
  try { if (acIs('s92')) return AC_ICON_S92; if (acIs('ka32')) return AC_ICON_KA32; if (acIs('as565')) return AC_ICON_AS565; if (acIs('cn235')) return AC_ICON_CN235; if (acIs('r22')) return AC_ICON_R22; if (acIs('md500')) return AC_ICON_MD500; if (acIs('b206')) return AC_ICON_B206; } catch (e) { _swallow(e); }
  return AC_ICON_SVG;
}
function makeAircraftIcon(hdg) {
  return L.divIcon({
    html:`<div class="ac-marker" data-ac="${typeof AC_TYPE !== 'undefined' ? AC_TYPE : ''}" style="transform:rotate(${hdg}deg);transform-origin:20px 20px;filter:drop-shadow(0 0 1px rgba(0,0,0,0.9));">${acIconSvg()}</div>`,
    iconSize:[40,40],iconAnchor:[20,20],className:'',
  });
}

let acMarker = L.marker([S.lat,S.lon],{icon:makeAircraftIcon(S.hdg),draggable:true,zIndexOffset:1000}).addTo(leafMap);
let acDragging = false;
let _acPtrDown = null;
let _acEl = null; // track DOM element to avoid duplicate listeners

function _bindAcPointerDown() {
  const el = acMarker.getElement();
  if (!el || el === _acEl) return;
  _acEl = el;
  const onDown = ev => { acDragging = true; _acPtrDown = _acPtr(ev); };   // 끌기 시작 손가락 자리(HDG↑ 끌기 보정)
  el.addEventListener('mousedown',  onDown);
  el.addEventListener('touchstart', onDown, {passive: true});
}
setTimeout(_bindAcPointerDown, 0);

// dragstart is too late (after Leaflet detects movement threshold), so we use DOM events above
// 기수 위(HDG↑) 지도는 #map 을 CSS 로 돌려 그린다(05-gps.js) — Leaflet 은 돌리기 전 좌표로 끌기를 셈해서
// 손가락을 오른쪽으로 끌어도 항공기는 기수 기준 오른쪽(화면에선 엉뚱한 쪽)으로 갔다.
// 그래서 끌기 시작점부터의 화면 이동량을 지도 회전만큼 되돌려 놓는다 — 북쪽 위든 기수 위든 끈 쪽으로 그대로 간다.
let _acDrag0 = null;
function _acPtr(ev) { const t = ev && ((ev.touches && ev.touches[0]) || (ev.changedTouches && ev.changedTouches[0])) || ev; return t && Number.isFinite(t.clientX) ? { x: t.clientX, y: t.clientY } : null; }
acMarker.on('dragstart', e => {
  _acDrag0 = { ll: acMarker.getLatLng(), lp: leafMap.latLngToLayerPoint(acMarker.getLatLng()), ptr: _acPtrDown };
});
function acDragCorrect(e) {
  if (typeof mapHdgUp === 'undefined' || !mapHdgUp || !_acDrag0) return null;
  const ptr = _acPtr(e && e.originalEvent);
  if (!ptr) return null;
  if (!_acDrag0.ptr) { _acDrag0.ptr = ptr; return null; }               // 첫 움직임에서 시작 손가락 자리를 잡는다
  const h = (S.hdg || 0) * D2R, dx = ptr.x - _acDrag0.ptr.x, dy = ptr.y - _acDrag0.ptr.y;
  // 화면 = 지도를 −hdg 만큼 돌린 것 → 지도 쪽 이동량은 화면 이동량을 +hdg 만큼 돌린 것
  const mx = dx * Math.cos(h) - dy * Math.sin(h), my = dx * Math.sin(h) + dy * Math.cos(h);
  const ll = leafMap.layerPointToLatLng(L.point(_acDrag0.lp.x + mx, _acDrag0.lp.y + my));
  acMarker.setLatLng(ll);
  return ll;
}
acMarker.on('drag',    e => { const p = acDragCorrect(e) || e.target.getLatLng(); S.lat=p.lat; S.lon=p.lng; updateNav(); });
acMarker.on('dragend', () => { acDragging=false; _acDrag0 = null; S.trail=[]; updateTrail(); updateNav(); });

// Fallback reset in case dragend doesn't fire
document.addEventListener('mouseup',  () => { acDragging = false; });
document.addEventListener('touchend', () => { acDragging = false; });


// ── 안 쓰는 3D 타일 메모리 돌려받기(효율 14) — 3D 지도(본 화면 · CHIN · 전탐석 EO/IR · NVG · SAR 카메라)가 하나도 안 보인 채
//   3분이 지나면 3D 타일 저장소(위성 600 · 지형 300장까지 — 수십 MB)와 위 단계 사진(ImageBitmap)을 비운다.
//   다시 3D 를 열면 오프라인 캐시(서비스 워커) · 인터넷에서 다시 채운다. 기종을 바꾸면 페이지를 새로 불러 모두 돌려받는다(00-aircraft.js).
const TILE_IDLE_FREE_MS = 180000;
let _tileIdleSince = 0, tileFreeN = 0;
function _map3dAnyShown() {
  try { if (_map3dShown()) return true; } catch (e) { _swallow(e); }
  return map3dExtraMaps().some(m => { try { const c = m.getContainer(); return c && c.getClientRects().length > 0; } catch (e) { return false; } });
}
function tileIdleCheck(now = Date.now()) {
  if (_map3dAnyShown()) { _tileIdleSince = 0; return false; }
  if (!_tileIdleSince) { _tileIdleSince = now; return false; }
  if (now - _tileIdleSince < TILE_IDLE_FREE_MS || now - _tileLastUse < TILE_IDLE_FREE_MS) return false;   // 숨은 채 3분 · 3분 동안 아무도 안 씀
  if (!_tileStore.sat.size && !_tileStore.dem.size && !_satBmp.size) return false;
  tileStoreClear();
  for (const p of _satBmp.values()) { Promise.resolve(p).then(b => { try { if (b && b.close) b.close(); } catch (e) { _swallow(e); } }).catch(() => {}); }
  _satBmp.clear(); tileFreeN++;
  return true;
}
setInterval(() => { try { tileIdleCheck(); } catch (e) { _swallow(e); } }, 30000);
