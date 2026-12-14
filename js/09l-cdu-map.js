'use strict';
// ─────────────────────────────────────────────────────────────
// 09l-cdu-map.js — CDU(GTC) 실기 메뉴 3 — Map Selection · Map Settings(사용자 자료 'KUH-1CG CDU 전체 메뉴 및 계층 트리' · FLM 7.15)
//   ① Map Selection — 항법 지도 열기 · 지도 종류 VFR / IFR Low(항로 · 픽스) / IFR High(자료 없음) · 바탕(위성 · 지도) ·
//      Map Settings · Traffic Settings · Connext Settings · Terrain Proximity 로 가는 길
//   ② Map Settings — Orientation(Heading · Track · North Up) · Map Sync(PFD 지도에도) · Map Detail(Most ~ Least) · Inset Window(PFD) /
//      탭 Sensor(Terrain OFF · Absolute · Relative · Traffic · Connext Wx · Lightning · 비 레이더) · Aviation(항로 · 픽스 · NOTAM) ·
//      Land(바탕 · 거리 링) · Other(Track Vector 30초 ~ 20분 · Wind Vector · Fuel RNG(RSV) 총거리 · 예비 원)
//   지도(2D)에 그리는 것: 지형 칠(Absolute — 높이 색 / Relative — 지금 고도보다 100ft 아래까지 붉음 · 1000ft 안 노랑) ·
//      바람 화살(1kt 이상) · 연료 거리 원(녹색 실선 = 남은 연료로 갈 수 있는 거리 · 황색 점선 = 예비 시간을 남기고 갈 거리) ·
//      Connext 뇌우 칸 · 낙뢰(이 앱의 뇌우 흉내 — 29b-storm.js)
//   09k 다음 · 18-system 보다 먼저 읽힌다 — 18 · 33 의 함수는 함수 안(박자 · 단추)에서만 부른다
// ─────────────────────────────────────────────────────────────
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const GTM_VEC = [[0, 'Off'], [30, '30 s'], [60, '1 min'], [120, '2 min'], [300, '5 min'], [600, '10 min'], [1200, '20 min']];
  const GTM_DET = ['Most', 'DCLTR1', 'DCLTR2', 'Least'];
  const GTM_TABS = ['Sensor', 'Aviation', 'Land', 'Other'];
  const GTM_TERR = [['OFF', 'Off'], ['ABS', 'Absolute'], ['REL', 'Relative']];
  const GTM_INSET = [['Map off', 'Off'], ['Inset Map', 'Inset Map'], ['Inset<br>Traffic', 'Inset Traffic']];
  const _gm = Object.assign({ tab: 'Sensor', sync: false, detail: 'Most', vec: 60, wind: true, fuel: false, rsv: 30, terr: 'OFF', tfc: true, cxwx: false, ltg: false, chart: 'VFR' },
    lsJson('gtcMapSet', {}) || {});
  if (!GTM_VEC.some(v => v[0] === _gm.vec)) _gm.vec = 60;
  spdVecSec = _gm.vec;   // 05-gps.js — 속도 벡터 길이
  const _gmSave = () => lsSetJson('gtcMapSet', _gm);
  const _gmRe = () => { if (currentMode === 'GT_MAPSEL' || currentMode === 'GT_MAPSET') cduRerender(); };
  const _gmOri = () => mapHdgUp ? (mapTrkUp ? 'TRK' : 'HDG') : 'NORTH';
  const _on = b => b ? 'on' : '';
  const _gmRow = (lbl, btns) => `<div class="gt-h">${lbl}</div><div class="gt-btns">${btns}</div>`;

  // Map Sync — 지도 설정을 PFD 지도(소프트키 PFD Map Settings — 07b skState)에도 같이
  function _gmSync() {
    if (!_gm.sync) return;
    try {
      Object.assign(skState, { detail: { Most: 'ALL' }[_gm.detail] || _gm.detail, terrain: { OFF: 'OFF', ABS: 'absolute', REL: 'relative' }[_gm.terr], traffic: _gm.tfc, wx: _gm.cxwx, ltg: _gm.ltg });
      _skSave();
    } catch (e) { _swallow(e); }
  }
  // 지도 종류 · 밝기(Detail) → 항로 · 픽스 · NOTAM · 거리 링 켜고 끄기(그 단추들을 그대로 누른다)
  function _gmLayers() {
    const ifr = _gm.chart === 'IFR_LO', d = GTM_DET.indexOf(_gm.detail);
    const want = { conv: ifr && d <= 1, rnav: ifr && d <= 1, fix: ifr && d === 0 };
    try { ['conv', 'rnav'].forEach(k => { if (!!awyCat[k] !== want[k]) toggleAwyCat(k); }); } catch (e) { _swallow(e); }
    try { if (fixLayerOn !== want.fix) toggleFixLayer(); } catch (e) { _swallow(e); }
    if (d === 3) {
      try { if (_notamActive) toggleNotamLayer(); } catch (e) { _swallow(e); }
      try { if (rangeRingsOn) toggleRangeRings(); } catch (e) { _swallow(e); }
    }
  }

  // ── ① Map Selection ──
  function gtMapSelOpen() { switchMode('GT_MAPSEL'); }
  function gtMapChart(c) { if (c === 'IFR_HI') { cduNotify('IFR High 지도 자료가 없습니다 — IFR Low(항로 · 픽스)를 쓰세요'); return; } _gm.chart = c; _gmSave(); _gmLayers(); _gmRe(); }
  function gtMapBase(b) { try { if (currentLayer !== b) toggleLayer(); } catch (e) { _swallow(e); } _gmRe(); }
  function _gtMapSelScreen(container, footer, title) {
    title.innerText = 'Map Selection';
    container.innerHTML = `<div class="gt-pg">` +
      `<div class="gt-btns">${gtB('🗺 Navigation Map 열기', act('cduOpenMap'), 'go')}</div>` +
      _gmRow('MAP — 지도 종류', gtB('VFR', act('gtMapChart', 'VFR'), _on(_gm.chart === 'VFR')) + gtB('IFR Low', act('gtMapChart', 'IFR_LO'), _on(_gm.chart === 'IFR_LO')) + gtB('IFR High', act('gtMapChart', 'IFR_HI'), 'dim')) +
      _gmRow('BASE — 바탕', gtB('Satellite', act('gtMapBase', 'sat'), _on(currentLayer === 'sat')) + gtB('Street', act('gtMapBase', 'osm'), _on(currentLayer === 'osm'))) +
      `<div class="gt-2c">` +
        `<div class="gt-fld" ${act('switchMode', 'GT_MAPSET')}><span>Map Settings</span><b>${{ NORTH: 'North Up', HDG: 'Heading Up', TRK: 'Track Up' }[_gmOri()]} · ${_gm.detail}</b></div>` +
        `<div class="gt-fld" ${act('gtTrafficOpen')}><span>Traffic Settings</span><b>${_gm.tfc ? '지도 표시 ON' : '지도 표시 OFF'}</b></div>` +
        `<div class="gt-fld" ${act('gtConnextOpen')}><span>Connext Settings</span><b>Weather</b></div>` +
        `<div class="gt-fld" ${act('gtTerrainOpen')}><span>Terrain Proximity</span><b>MFD</b></div>` +
      `</div>` +
      `<div class="gt-note">IFR Low 는 항로(재래식 · RNAV)와 항로 픽스를 지도에 겹칩니다(Map Detail 로 줄일 수 있음) · IFR High 지도 자료는 이 앱에 없습니다.</div></div>`;
    footer.innerHTML = cduFooter("switchMode('HOME')");
  }

  // ── ② Map Settings ──
  function gtMapTab(t) { if (GTM_TABS.includes(t)) _gm.tab = t; _gmSave(); cduRerender(); }
  function gtMapOri(o) { try { mapOrientSet(o); } catch (e) { _swallow(e); } _gmRe(); }
  function gtMapDetail(d) { if (!GTM_DET.includes(d)) return; _gm.detail = d; _gmSave(); _gmLayers(); _gmSync(); _gmRe(); }
  function gtMapSync() { _gm.sync = !_gm.sync; _gmSave(); _gmSync(); _gmRe(); }
  function gtMapInset(v) {
    try { skState.layout = v; skState.tfcMap = /Traffic/.test(v); _skSave(); pfdSkRender(); } catch (e) { _swallow(e); }
    _gmRe();
  }
  function gtMapSet(k, v) {
    if (k === 'vec') { _gm.vec = +v; spdVecSec = _gm.vec; }
    else if (k === 'terr') { _gm.terr = v; _trAt = 0; }
    else if (k === 'rsv') _gm.rsv = clamp(_gm.rsv + (+v), 0, 90);
    else if (k in _gm && typeof _gm[k] === 'boolean') _gm[k] = !_gm[k];
    _gmSave(); _gmSync(); _gmTick(); _gmRe();
    if (k === 'tfc') { try { trafficMapSync(); } catch (e) { _swallow(e); } }
  }
  function gtMapLayer(k) {
    try {
      if (k === 'conv' || k === 'rnav') toggleAwyCat(k);
      else if (k === 'fix') toggleFixLayer();
      else if (k === 'notam') toggleNotamLayer();
      else if (k === 'rings') toggleRangeRings();
      else if (k === 'rain') toggleRain();
    } catch (e) { _swallow(e); }
    _gmRe();
  }
  function _gtMapSetScreen(container, footer, title) {
    title.innerText = 'Map Settings';
    const ori = _gmOri();
    let inset = 'Inset Map'; try { inset = skState.layout; } catch (e) { _swallow(e); }
    const top =
      _gmRow('ORIENTATION', [['HDG', 'Heading Up'], ['TRK', 'Track Up'], ['NORTH', 'North Up']].map(([k, l]) => gtB(l, act('gtMapOri', k), _on(ori === k))).join('')) +
      _gmRow('MAP DETAIL', GTM_DET.map(d => gtB(d, act('gtMapDetail', d), _on(_gm.detail === d))).join('')) +
      `<div class="gt-2c"><div class="gt-fld${_gm.sync ? ' on' : ''}" ${act('gtMapSync')}><span>Map Sync</span><b>${_gm.sync ? 'All — PFD 지도도' : 'Off'}</b></div>` +
      `<div class="gt-fld"><span>Inset Window(PFD)</span><b>${GTM_INSET.map(([v, l]) => `<i class="gt-b ${_on(inset === v)}" ${act('gtMapInset', v)}>${l}</i>`).join(' ')}</b></div></div>`;
    const tabs = `<div class="cdu-tabs gt-nr-tabs">${GTM_TABS.map(t => `<div class="cdu-tab${_gm.tab === t ? ' active' : ''}" ${act('gtMapTab', t)}>${t}</div>`).join('')}</div>`;
    const tog = (lbl, on, a, sub) => `<div class="gt-fld${on ? ' on' : ''}" ${a}><span>${lbl}</span><b>${on ? 'ON' : 'OFF'}${sub ? ` · ${sub}` : ''}</b></div>`;
    let body = '';
    if (_gm.tab === 'Sensor') {
      body = _gmRow('TERRAIN', GTM_TERR.map(([k, l]) => gtB(l, act('gtMapSet', 'terr', k), _on(_gm.terr === k))).join('')) +
        `<div class="gt-2c">${tog('Traffic', _gm.tfc, act('gtMapSet', 'tfc'))}${tog('Connext Weather', _gm.cxwx, act('gtMapSet', 'cxwx'), '뇌우 칸')}` +
        `${tog('Lightning', _gm.ltg, act('gtMapSet', 'ltg'))}${tog('Radar(인터넷)', rainActive, act('gtMapLayer', 'rain'), 'RainViewer')}</div>` +
        `<div class="gt-note">Terrain — Absolute: 높이로 칠함(바다 빼고) · Relative: 지금 고도보다 100ft 아래까지 붉음 · 1000ft 안 노랑. 지형 자료는 인터넷으로 받습니다(넓게 보면 쉬고 1.2° 안으로 확대하면 칠합니다).</div>`;
    } else if (_gm.tab === 'Aviation') {
      let ac = { conv: false, rnav: false }; try { ac = awyCat; } catch (e) { _swallow(e); }
      body = `<div class="gt-2c">${tog('Airways — Conventional', ac.conv, act('gtMapLayer', 'conv'))}${tog('Airways — RNAV', ac.rnav, act('gtMapLayer', 'rnav'))}` +
        `${tog('En-route Fixes', fixLayerOn, act('gtMapLayer', 'fix'))}${tog('NOTAM', _notamActive, act('gtMapLayer', 'notam'))}</div>`;
    } else if (_gm.tab === 'Land') {
      body = _gmRow('BASE', gtB('Satellite', act('gtMapBase', 'sat'), _on(currentLayer === 'sat')) + gtB('Street', act('gtMapBase', 'osm'), _on(currentLayer === 'osm'))) +
        `<div class="gt-2c">${tog('Range Rings', rangeRingsOn, act('gtMapLayer', 'rings'), ringRadii.join(' · ') + ' NM')}</div>`;
    } else {
      const fr = _fuelRng();
      body = _gmRow('TRACK VECTOR', GTM_VEC.map(([v, l]) => gtB(l, act('gtMapSet', 'vec', v), _on(_gm.vec === v))).join('')) +
        `<div class="gt-2c">${tog('Wind Vector', _gm.wind, act('gtMapSet', 'wind'), '1 kt 이상')}${tog('Fuel RNG (RSV)', _gm.fuel, act('gtMapSet', 'fuel'), fr ? `${Math.round(fr.tot)} / ${Math.round(fr.rsv)} NM` : '흐름 · 속도 없음')}</div>` +
        _gmRow(`RESERVE — ${_gm.rsv} min`, gtB('− 5', act('gtMapSet', 'rsv', -5)) + gtB('+ 5', act('gtMapSet', 'rsv', 5))) +
        `<div class="gt-note">Fuel RNG — 녹색 실선: 남은 연료를 다 쓸 때까지 갈 거리 · 황색 점선: 예비 ${_gm.rsv}분을 남기고 갈 거리(지금 연료 흐름 · 지상속도).</div>`;
    }
    container.innerHTML = `<div class="gt-pg">${top}${tabs}${body}</div>`;
    footer.innerHTML = cduFooter("switchMode('GT_MAPSEL')");
  }

  // ── 지도 그림 — 1초마다 ──
  // 연료 거리(NM) — 남은 연료 ÷ 연료 흐름 × 지상속도 · 예비는 그만큼 시간을 뺀다
  function _fuelRng() {
    let fob = 0, ff = 0;
    try { fob = fuelTotal(); const f = fuelFlow(); ff = f.f1 + f.f2; } catch (e) { return null; }
    const gs = groundSpdKt();
    if (!(ff > 0) || !(gs > 10) || !(fob > 0)) return null;
    const h = fob / ff;
    return { tot: h * gs, rsv: Math.max(0, h - _gm.rsv / 60) * gs, h };
  }
  let _frLayer = null, _wxLayer = null, _trLayer = null, _trAt = 0;
  const _rm = l => { try { if (l) leafMap.removeLayer(l); } catch (e) { _swallow(e); } return null; };
  function _fuelDraw() {
    const fr = _gm.fuel ? _fuelRng() : null;
    if (!fr) { _frLayer = _rm(_frLayer); return; }
    if (!_frLayer) {
      _frLayer = L.layerGroup([
        L.circle([S.lat, S.lon], { radius: 1, color: '#22e05a', weight: 2, fill: false, interactive: false }),
        L.circle([S.lat, S.lon], { radius: 1, color: '#ffd000', weight: 2, dashArray: '8 6', fill: false, interactive: false }),
      ]).addTo(leafMap);
    }
    const [t, r] = _frLayer.getLayers();
    t.setLatLng([S.lat, S.lon]).setRadius(fr.tot * NM2M);
    r.setLatLng([S.lat, S.lon]).setRadius(Math.max(1, fr.rsv * NM2M));
  }
  // 바람 화살 — 지도 왼쪽 위(돌아가지 않는 자리) · 바람이 불어 가는 쪽 · 1kt 아래면 숨김
  function _windDraw() {
    const wrap = document.getElementById('map-wrap'); if (!wrap) return;
    let el = document.getElementById('gt-wind');
    let spd = 0; try { spd = effectiveWindSpd(); } catch (e) { spd = windSpd || 0; }
    const show = _gm.wind && spd >= 1;
    if (!show) { if (el) el.style.display = 'none'; return; }
    if (!el) { el = document.createElement('div'); el.id = 'gt-wind'; el.className = 'gt-wind'; wrap.appendChild(el); }
    const rot = normA(windDir + 180 - (mapHdgUp ? mapUpDeg() : 0));
    el.style.display = '';
    domSet(el, 'innerHTML', `<svg viewBox="-12 -12 24 24" width="26" height="26" style="transform:rotate(${Math.round(rot)}deg)"><path d="M0 -10 L6 2 L1.5 0.5 L1.5 10 L-1.5 10 L-1.5 0.5 L-6 2 Z" fill="#fff"/></svg><b>${Math.round(spd)}</b><span>kt</span>`);
  }
  // Connext 뇌우 칸 · 낙뢰
  function _wxDraw() {
    _wxLayer = _rm(_wxLayer);
    if (!_gm.cxwx && !_gm.ltg) return;
    const g = L.layerGroup();
    try {
      if (_gm.cxwx) tsCellsWx().forEach(c => L.circle([c.lat, c.lon], { radius: c.r * NM2M, color: c.k > 0.95 ? '#ff2020' : c.k > 0.9 ? '#ffd000' : '#22c55e', weight: 1, fillOpacity: 0.3, interactive: false }).addTo(g));
      if (_gm.ltg) tsStrikesRecent(300000).forEach(k => L.marker([k.lat, k.lon], { interactive: false, icon: L.divIcon({ className: 'gt-ltg', html: '⚡', iconSize: [0, 0] }) }).addTo(g));
    } catch (e) { _swallow(e); }
    _wxLayer = g.addTo(leafMap);
  }
  // 지형 칠 — 3초마다 보이는 지도 크기 그대로 한 장(넓으면 쉰다 — 지형 조각을 너무 많이 받지 않게)
  const _trAbsCol = ft => ft < 500 ? '#3d7a2c' : ft < 1000 ? '#6a9a38' : ft < 2000 ? '#a6ad42' : ft < 3000 ? '#b8913f' : ft < 4500 ? '#946339' : ft < 6000 ? '#7a4a2e' : '#e6e6e6';
  function _terrDraw() {
    if (_gm.terr === 'OFF') { _trLayer = _rm(_trLayer); return; }
    const now = performance.now(); if (_trAt && now - _trAt < 3000) return; _trAt = now;
    const b = leafMap.getBounds(), N = b.getNorth(), Sth = b.getSouth(), W = b.getWest(), E = b.getEast();
    if (N - Sth > 1.2 || E - W > 1.6) { _trLayer = _rm(_trLayer); return; }
    const sz = leafMap.getSize(), cw = 96, ch = clamp(Math.round(cw * sz.y / Math.max(1, sz.x)), 24, 160);
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const g = cv.getContext('2d'), alt = Number(S.alt) || 0;
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      let t = null; try { t = terrainFtAt(N - (j + 0.5) / ch * (N - Sth), W + (i + 0.5) / cw * (E - W)); } catch (e) { t = null; }
      if (t == null) continue;
      let col = null;
      if (_gm.terr === 'ABS') col = t > 0 ? _trAbsCol(t) : null;
      else { const c = _kpEgClass(t, alt); col = c === 3 ? '#ff2020' : c === 2 ? '#ffd000' : null; }
      if (col) { g.fillStyle = col; g.fillRect(i, j, 1, 1); }
    }
    const url = cv.toDataURL(), bb = [[Sth, W], [N, E]];
    if (!_trLayer) _trLayer = L.imageOverlay(url, bb, { opacity: 0.5, interactive: false, className: 'gt-terr' }).addTo(leafMap);
    else { _trLayer.setUrl(url); _trLayer.setBounds(L.latLngBounds(bb)); }
  }
  function _gmTick() {
    if (typeof leafMap === 'undefined') return;
    try { _fuelDraw(); } catch (e) { _swallow(e); }
    try { _windDraw(); } catch (e) { _swallow(e); }
    try { _wxDraw(); } catch (e) { _swallow(e); }
    try { _terrDraw(); } catch (e) { _swallow(e); }
  }
  frameOn('gtMap', _gmTick, 1);
  appHook('mapTfc', v => v && _gm.tfc);
  appHook('gtFind', (f, what) => f || { MAPSEL: gtMapSelOpen, MAPSET: () => switchMode('GT_MAPSET') }[what]);
  // 검사 · 다른 파일이 읽는 지금 상태
  function gtMapState() { return { ..._gm, ori: _gmOri(), fuelOn: !!_frLayer, wxOn: !!_wxLayer, terrOn: !!_trLayer, vecSec: spdVecSec }; }

  cduScreenAdd('GT_MAPSEL', _gtMapSelScreen);
  cduScreenAdd('GT_MAPSET', _gtMapSetScreen);
  cduRegister({ gtMapSelOpen, gtMapChart, gtMapBase, gtMapTab, gtMapOri, gtMapDetail, gtMapSync, gtMapInset, gtMapSet, gtMapLayer });
  Object.assign(self, { gtMapSelOpen, gtMapState });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
