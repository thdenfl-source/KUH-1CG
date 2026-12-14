'use strict';
// ─────────────────────────────────────────────────────────────
// 09k-cdu-gtc2.js — CDU(GTC) 실기 메뉴 2 — 사용자 자료 'KUH-1CG 통제시현장치(CDU) 전체 메뉴 및 계층 트리'(FLM 7.15)
//   ① Direct To — Waypoint(식별부호 입력 · 찾은 것) · Flight Plan · Nearest · Recent 탭 / VNAV 고도 · 오프셋 · 진입 코스 · Hold /
//      Activate · Activate and Insert in Flight Plan · Cancel — FPL 에 없는 곳은 임시 점(gtDto)으로 끼우고, 지나면 저절로 지운다
//   ② Nearest — Airport · Intersection · VOR · NDB · VRP · User WPT · Airspace · ARTCC(접근 관제) · FSS · Weather —
//      가까운 25곳(200NM) · 방위/거리 · 고르면 Direct To · Flight Plan 에 · Airport INFO · NAV1/COM1 STBY · METAR
//   ③ Connext Weather(MFD) · Settings — 범위 · 기준점 · 자동 요청 · Send Request(흉내 3초) · 방향 · Sync to Nav Map ·
//      겹쳐 보기(Radar · Lightning · METAR · Winds Aloft — 이 앱의 뇌우 · 바람 · 받은 METAR / IR · SIGMET · AIRMET · PIREP · TFR 는 자료 없음)
//   ④ Terrain Proximity(MFD) — 진로 위 지형 등급(EGPWS 색 — 붉음 100ft · 노랑 1000ft 안) · 범위 1~20NM(CDU 왼쪽 조이스틱 돌리기)
//   09b 보다 뒤 · 09j 다음에 읽힌다 — 화면은 cduScreenAdd, MFD 는 걸이 'sysDraw', 노브는 'cduKnob', 알림 Connext 탭은 'cduMsgTab'
// ─────────────────────────────────────────────────────────────

// ── 공용 ──
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const _gt2Pt = (o, kind) => ({ ident: String(o.id || o.ident || o.icao || '?').slice(0, 10), name: o.name || '', lat: +o.lat, lon: +o.lon, navaid: kind || o.navaid || '', freq: o.freq || '' });
  const _gt2Db = (lat, lon) => ({ d: distance(S.lat, S.lon, lat, lon), b: bearing(S.lat, S.lon, lat, lon) });
  const _gt2Fmt = (d, b) => `${fmtA(toMag(b))}° ${d < 100 ? d.toFixed(1) : Math.round(d)}NM`;
  const _gt2Re = (...m) => { if (m.includes(currentMode)) cduRerender(); };

  // ── ① Direct To ──
  const _dto = { tab: 'Waypoint', id: '', sel: null, alt: '', ofs: '', crs: '', hold: false, fld: 'id', cand: [], list: [] };
  const GT2_DTO_TABS = ['Waypoint', 'Flight Plan', 'Nearest', 'Recent'];
  let _dtoRecent = lsJson('gtcDtoRecent', []); if (!Array.isArray(_dtoRecent)) _dtoRecent = [];
  // 식별부호로 찾기 — FPL · 비행장 · VOR · NDB · 교차점 · VRP · 사용자 점(같은 이름이면 가까운 것)
  function _dtoAll() {
    const L = [];
    (S.wps || []).forEach((w, i) => L.push({ ..._gt2Pt(w, w.navaid || 'FPL'), fpl: i }));
    ['APT', 'VOR', 'NDB', 'INT', 'VRP', 'USER'].forEach(k => _navSrc(k).forEach(n => L.push(_gt2Pt(n, k))));
    return L.filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lon));
  }
  function _dtoSearch() {
    const q = _dto.id.trim().toUpperCase();
    if (!q) { _dto.cand = []; return; }
    const seen = new Set(), all = _dtoAll().filter(p => p.ident.toUpperCase().startsWith(q))
      .map(p => ({ ...p, ..._gt2Db(p.lat, p.lon) })).sort((a, b) => (a.ident.toUpperCase() === q ? 0 : 1) - (b.ident.toUpperCase() === q ? 0 : 1) || a.d - b.d);
    _dto.cand = all.filter(p => { const k = `${p.ident}|${p.lat.toFixed(3)}|${p.lon.toFixed(3)}`; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 6);
    const ex = _dto.cand.find(p => p.ident.toUpperCase() === q);
    _dto.sel = ex || (_dto.cand.length === 1 ? _dto.cand[0] : null);   // 하나뿐이면 그것
  }
  function gtDtoOpen(tab) {
    if (GT2_DTO_TABS.includes(tab)) _dto.tab = tab;
    if (!_dto.sel && S.awp >= 0 && S.wps[S.awp]) { const w = S.wps[S.awp]; _dto.sel = { ..._gt2Pt(w, w.navaid || 'FPL'), fpl: S.awp }; _dto.id = _dto.sel.ident; }
    switchMode('GT_DTO');
  }
  function gtDtoTab(t) { _dto.tab = t; cduRerender(); }
  function gtDtoFld(f) { _dto.fld = f; if (f !== 'id') _dto.tab = 'Waypoint'; cduRerender(); }
  function gtDtoKey(k) {
    const f = _dto.fld, v = String(_dto[f] || '');
    if (k === '⌫') _dto[f] = v.slice(0, -1);
    else if (k === 'CLR') _dto[f] = '';
    else if (f === 'id') { if (v.length < 10 && /[A-Z0-9]/.test(k)) _dto[f] = v + k; }
    else if (/^[0-9]$/.test(k) && v.length < (f === 'alt' ? 5 : 3)) _dto[f] = v + k;
    else if (k === '.' && f === 'ofs' && !v.includes('.')) _dto[f] = v + k;
    if (f === 'id') _dtoSearch();
    cduRerender();
  }
  function gtDtoPick(i) { const p = _dto.list[i]; if (!p) return; _dto.sel = p; _dto.id = p.ident; _dto.tab = 'Waypoint'; _dto.cand = []; cduRerender(); }
  function gtDtoCand(i) { const p = _dto.cand[i]; if (!p) return; _dto.sel = p; _dto.id = p.ident; cduRerender(); }
  function gtDtoHold() { _dto.hold = !_dto.hold; cduRerender(); }
  // 지정한 곳으로 — 이미 FPL 에 있으면 그 점으로 바로(06-nav fpWptDirect 와 같은 방식) · 없으면 지금 갈 점 앞에 끼운다
  function gtDtoGo(ins) {
    const t = _dto.sel;
    if (!t) { uiToast('Direct To — 갈 곳을 고르세요', 'warn', 2000); return; }
    const same = w => w && w.ident === t.ident && Math.abs(w.lat - t.lat) < 1e-4 && Math.abs(w.lon - t.lon) < 1e-4;
    let i = Number.isInteger(t.fpl) && same(S.wps[t.fpl]) ? t.fpl : S.wps.findIndex(same);
    if (i < 0) {
      const wp = { ident: t.ident, lat: t.lat, lon: t.lon, name: t.name || '', navaid: t.navaid || '', freq: t.freq || '' };
      if (!ins) wp.gtDto = true;            // Activate 만 — 지나간 뒤 FPL 에서 저절로 빠진다
      if (S.awp < 0 || !S.wps.length) { S.wps.push(wp); i = S.wps.length - 1; }
      else { i = S.awp; S.wps.splice(i, 0, wp); if (S.fwp >= i) S.fwp++; }
    }
    const wp = S.wps[i];
    delete wp.inCrs;
    S.awp = i; S.fwp = -1; S.dtoLive = true;
    if (!obsOn) S.crs = bearing(S.lat, S.lon, wp.lat, wp.lon);
    const alt = parseInt(_dto.alt, 10), ofs = parseFloat(_dto.ofs), crs = parseInt(_dto.crs, 10);
    if (Number.isFinite(alt) && alt > 0) { wp.vnavAlt = clamp(alt, -1000, 45000); vnavActive = true; if (Number.isFinite(ofs)) wp.vnavOfs = ofs; }
    if (Number.isFinite(crs)) { wp.inCrs = normA(crs) || 360; S.dtoLive = false; if (!obsOn) S.crs = toTrue(wp.inCrs); }   // 지정 진입 코스(ICRS)
    if (_dto.hold) wp.hold = { dir: 'R', crs: toTrue(Number.isFinite(crs) ? crs : holdDefaultCrsMag(i)), legType: 'TIME', legVal: 60 };
    if (holdOn) holdExit();
    try { updateHoldLine(); } catch (e) { _swallow(e); }
    updateWpMarkers(); fpRender(); updateNav(); _fplPersist();
    _dtoRecent = [_gt2Pt(t, t.navaid)].concat(_dtoRecent.filter(r => !(r.ident === t.ident && Math.abs(r.lat - t.lat) < 1e-4))).slice(0, 20);
    lsSetJson('gtcDtoRecent', _dtoRecent);
    cduNotify(`D→ ${wp.ident}${ins ? ' — Flight Plan 에 넣음' : ''}`);
    Object.assign(_dto, { alt: '', ofs: '', crs: '', hold: false, fld: 'id' });
    switchMode('HOME');
  }
  // 임시 점(Activate 만 한 것)을 지나면 FPL 에서 뺀다
  frameOn('gtDto', () => {
    for (let i = (S.wps || []).length - 1; i >= 0; i--) if (S.wps[i].gtDto && i < S.awp) { removeWP(i); _fplPersist(); }
  }, 1);
  function _dtoListRows() {
    let L = [];
    if (_dto.tab === 'Flight Plan') L = S.wps.map((w, i) => ({ ..._gt2Pt(w, w.navaid || 'FPL'), fpl: i }));
    else if (_dto.tab === 'Nearest') L = _navSrc('APT').map(n => _gt2Pt(n, 'APT')).map(p => ({ ...p, ..._gt2Db(p.lat, p.lon) })).sort((a, b) => a.d - b.d).slice(0, 12);
    else if (_dto.tab === 'Recent') L = _dtoRecent.slice();
    _dto.list = L.map(p => ({ ...p, ..._gt2Db(p.lat, p.lon) }));
    return _dto.list.map((p, i) => `<div class="gt-row${_dto.sel && _dto.sel.ident === p.ident ? ' sel' : ''}" ${act('gtDtoPick', i)}><div><b>${Number.isInteger(p.fpl) ? (p.fpl + 1) + '. ' : ''}${escHtml(p.ident)}</b>` +
      `${p.name && p.name !== p.ident ? `<br><span>${escHtml(p.name)}</span>` : ''}</div><em>${_gt2Fmt(p.d, p.b)}</em></div>`).join('') ||
      `<div class="gt-note" style="text-align:center;margin-top:16px">${_dto.tab === 'Flight Plan' ? 'Flight Plan 이 비었습니다' : _dto.tab === 'Recent' ? '최근 Direct To 가 없습니다' : '없음'}</div>`;
  }
  function _gtDtoScreen(container, footer, title) {
    title.innerText = 'Direct To';
    const s = _dto.sel, f = (k, label, v, ph) => `<div class="gt-fld${_dto.fld === k ? ' on' : ''}" ${act('gtDtoFld', k)}><span>${label}</span><b>${v ? escHtml(v) : `<i style="color:#567;font-style:normal;font-weight:normal;font-size:10px">${ph}</i>`}${_dto.fld === k ? '<span class="fp-disp-cursor">|</span>' : ''}</b></div>`;
    const tabs = `<div class="cdu-tabs">${GT2_DTO_TABS.map(t => `<div class="${_dto.tab === t ? 'on' : ''}" ${act('gtDtoTab', t)}>${t}</div>`).join('')}</div>`;
    let body;
    if (_dto.tab === 'Waypoint') {
      const info = s ? `<div class="gt-stat act" style="text-align:left">${escHtml(s.ident)} <span style="color:#9fb4c8;font-size:10px">${escHtml(s.name || '')} ${s.navaid ? '· ' + escHtml(s.navaid) : ''}</span>` +
        `<br><span style="font-size:11px">${_gt2Fmt(_gt2Db(s.lat, s.lon).d, _gt2Db(s.lat, s.lon).b)}</span></div>` : `<div class="gt-stat" style="color:#9fb4c8">식별부호를 넣거나 탭에서 고르세요</div>`;
      const cand = _dto.cand.length > 1 ? _dto.cand.map((p, i) => `<div class="gt-row${s === p ? ' sel' : ''}" ${act('gtDtoCand', i)}><div><b>${escHtml(p.ident)}</b> <span>${escHtml(p.navaid)} ${escHtml(p.name || '')}</span></div><em>${_gt2Fmt(p.d, p.b)}</em></div>`).join('') : '';
      body = f('id', 'Waypoint', _dto.id, '식별부호') + info + cand +
        `<div class="gt-2c">${f('alt', 'VNAV ALT', _dto.alt && _dto.alt + ' ft', '— ft')}${f('ofs', 'VNAV Offset', _dto.ofs && _dto.ofs + ' NM', '0 NM')}` +
        `${f('crs', 'Course', _dto.crs && _dto.crs + '°', '— (현 위치에서)')}<div class="gt-fld${_dto.hold ? ' on' : ''}" ${act('gtDtoHold')}><span>Hold</span><b>${_dto.hold ? 'ON — 우선회 1분' : 'OFF'}</b></div></div>` +
        gtKbHtml(_dto.fld !== 'id', 'gtDtoKey');
    } else body = _dtoListRows();
    container.innerHTML = `<div class="gt-pg">${tabs}${body}<div class="gt-btns">${gtB('Activate', act('gtDtoGo', false), s ? 'go' : 'dim')}` +
      `${gtB('Activate &amp; Insert in FPL', act('gtDtoGo', true), s ? '' : 'dim')}${gtB('Cancel', act('switchMode', 'HOME'), 'warn')}</div></div>`;
    footer.innerHTML = cduFooter("switchMode('HOME')");
  }

  // ── ② Nearest ──
  const GT2_NR = [['APT', 'Airport'], ['INT', 'Intersection'], ['VOR', 'VOR'], ['NDB', 'NDB'], ['VRP', 'VRP'], ['USER', 'User WPT'],
    ['ASP', 'Airspace'], ['ARTCC', 'ARTCC'], ['FSS', 'FSS'], ['WX', 'Weather'], ['HELI', 'Helipad'], ['OBST', 'Obstacle']];
  const _gtNr = { cat: 'APT', sel: -1, list: [], wx: {}, wxBusy: '' };
  // 공역 — 기체에서 다각형까지 가장 가까운 거리(NM · 안이면 0) · 그 점의 방위(평면 근사)
  function _nrPoly(poly) {
    const c = Math.cos(S.lat * D2R), P = poly.map(([la, lo]) => [(lo - S.lon) * 60 * c, (la - S.lat) * 60]);
    let inside = false, best = Infinity, bx = 0, by = 0;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [xi, yi] = P[i], [xj, yj] = P[j];
      if ((yi > 0) !== (yj > 0) && 0 < (xj - xi) * (0 - yi) / (yj - yi) + xi) inside = !inside;
      const dx = xj - xi, dy = yj - yi, L = dx * dx + dy * dy, t = L ? clamp(-(xi * dx + yi * dy) / L, 0, 1) : 0, px = xi + t * dx, py = yi + t * dy, d = Math.hypot(px, py);
      if (d < best) { best = d; bx = px; by = py; }
    }
    return { d: inside ? 0 : best, b: normA(Math.atan2(bx, by) / D2R), inside };
  }
  // 접근 관제(ARTCC 칸) — 비행장 정보의 APP 줄(이름 · 주파수)을 그 비행장 자리에 · 군 비행장은 Airport INFO 의 ALL 코드를 넣었을 때만
  function _nrArtcc() {
    const A = (typeof AIRFIELD_INFO !== 'undefined' ? AIRFIELD_INFO : []), out = new Map();
    A.forEach((a, idx) => {
      if (!(a.pub || _afldUnlocked) || !a.app || a.app === '-') return;
      const icao = _afldIcao(a), ap = AIRPORTS_KR.find(p => p.icao === icao); if (!ap) return;
      const m = a.app.trim().match(/^([^\d\s]\S*)\s*(.*)$/), k = m ? m[1] : `${a.name}APP`;   // 이름 없이 주파수만이면 그 비행장 이름으로
      const fr = (m ? m[2] : a.app).match(/\d{3}\.\d{1,3}/g) || [], vhf = fr.find(f => +f >= 118 && +f < 137) || '', d = distance(S.lat, S.lon, ap.lat, ap.lon);
      if (!out.has(k) || out.get(k).d > d) out.set(k, { ident: k, name: `${a.name}${fr.length ? ' — ' + fr.join(' / ') : ''}`, lat: ap.lat, lon: ap.lon, freq: vhf, navaid: 'ARTCC', afld: idx, d, b: bearing(S.lat, S.lon, ap.lat, ap.lon) });
    });
    return [...out.values()];
  }
  function _nrBuild() {
    const c = _gtNr.cat; let L = [];
    if (['APT', 'INT', 'VOR', 'NDB', 'VRP', 'USER'].includes(c)) L = _navSrc(c).map(n => _gt2Pt(n, c)).filter(p => Number.isFinite(p.lat)).map(p => ({ ...p, ..._gt2Db(p.lat, p.lon) }));
    else if (c === 'HELI') L = (typeof HELIPADS !== 'undefined' ? HELIPADS : []).map(h => ({ ..._gt2Pt(h, 'HELI'), name: `${h.name}${h.trauma ? ' · 외상센터' : ''}${h.roof ? ' · 옥상' : ''}`, ..._gt2Db(h.lat, h.lon) }));   // 병원 헬기장(js/data/helipads.js · 대략 자리)
    else if (c === 'OBST') L = appHookPipe('nrObst', []).map(o => ({ ident: o.id, name: `${o.name} · ${Math.round(o.h / FT2M)}ft`, lat: o.lat, lon: o.lon, navaid: 'OBST', freq: '', ..._gt2Db(o.lat, o.lon) }));   // 장애물(69b-obst.js)
    else if (c === 'WX') L = _navSrc('APT').filter(n => /^RK/.test(n.id)).map(n => _gt2Pt(n, 'APT')).map(p => ({ ...p, ..._gt2Db(p.lat, p.lon) }));
    else if (c === 'ARTCC') L = _nrArtcc();
    else if (c === 'ASP') L = (typeof AIRSPACE_DB !== 'undefined' ? AIRSPACE_DB : []).filter(a => Array.isArray(a.poly) && a.poly.length > 2)
      .map(a => ({ ident: a.name, name: a.grp, alt: a.alt || '', navaid: 'ASP', ..._nrPoly(a.poly) }));
    _gtNr.list = L.filter(p => p.d <= 200).sort((a, b) => a.d - b.d).slice(0, 25);
    return _gtNr.list;
  }
  function gtNearestOpen(cat) { if (GT2_NR.some(x => x[0] === cat)) _gtNr.cat = cat; _gtNr.sel = -1; switchMode('GT_NEAREST'); }
  function gtNrCat(c) { _gtNr.cat = c; _gtNr.sel = -1; cduRerender(); }
  function gtNrSel(i) { _gtNr.sel = _gtNr.sel === i ? -1 : i; const p = _gtNr.list[i]; if (p && _gtNr.cat === 'WX' && _gtNr.sel === i && !_gtNr.wx[p.ident]) gtNrMetar(i); cduRerender(); }
  function gtNrDto(i) { const p = _gtNr.list[i]; if (!p) return; _dto.sel = { ..._gt2Pt(p, p.navaid) }; _dto.id = p.ident; _dto.tab = 'Waypoint'; _dto.cand = []; switchMode('GT_DTO'); }
  function gtNrFpl(i) { const p = _gtNr.list[i]; if (!p) return; pushWP({ ident: p.ident, lat: p.lat, lon: p.lon, name: p.name || '', navaid: p.navaid || '', freq: p.freq || '' }); _fplPersist(); cduNotify(`${p.ident} — Flight Plan 끝에 넣음`); }
  function gtNrInfo(i) {
    const p = _gtNr.list[i]; if (!p) return;
    const A = typeof AIRFIELD_INFO !== 'undefined' ? AIRFIELD_INFO : [];
    const k = Number.isInteger(p.afld) ? p.afld : A.findIndex(a => _afldIcao(a) === p.ident && (a.pub || _afldUnlocked));
    if (k < 0) { uiToast('이 비행장은 Airport INFO 자료가 없습니다', 'warn', 2000); return; }
    openAirfield(k);
  }
  function gtNrTune(i) {
    const p = _gtNr.list[i]; if (!p || !p.freq) return;
    const nav = p.navaid === 'VOR', r = cduSetRadio(nav ? 'nav1' : 'com1', undefined, +p.freq);
    if (r) cduNotify(`${p.ident} ${p.freq} → ${nav ? 'NAV1' : 'COM1'} STBY`);
  }
  function gtNrMetar(i) {
    const p = _gtNr.list[i]; if (!p) return;
    _gtNr.wxBusy = p.ident; _gtNr.wx[p.ident] = '받는 중…'; _gt2Re('GT_NEAREST');
    metarFetch(p.ident, sigT(7000)).then(raw => { _gtNr.wx[p.ident] = (raw || '').split('\n')[0] || 'METAR 없음(받지 못함)'; })
      .catch(() => { _gtNr.wx[p.ident] = 'METAR 없음(받지 못함)'; }).finally(() => { _gtNr.wxBusy = ''; _gt2Re('GT_NEAREST'); });
  }
  function _nrWxSum(raw) {
    if (!raw || /없음|받는/.test(raw)) return '';
    const m = metarParse(raw), w = m.wind ? `${m.wind.dir == null ? 'VRB' : fmtA(m.wind.dir)}°/${m.wind.spd}${m.wind.gust ? 'G' + m.wind.gust : ''}${m.wind.unit === 'MPS' ? 'MPS' : 'KT'}` : '—';
    return `바람 ${w} · 시정 ${m.cavok ? 'CAVOK' : m.visKm != null ? (m.visKm >= 99 ? '10km+' : m.visKm.toFixed(1) + 'km') : '—'} · 운고 ${m.ceil != null ? m.ceil + 'ft' : '—'} · ${m.temp != null ? m.temp + '°C' : ''}${m.qnh ? ' · Q' + m.qnh : ''}`;
  }
  function _gtNearestScreen(container, footer, title) {
    const c = _gtNr.cat; title.innerText = 'Nearest ' + (GT2_NR.find(x => x[0] === c) || ['', ''])[1];
    const tabs = `<div class="cdu-tabs gt-nr-tabs">${GT2_NR.map(([k, n]) => `<div class="${c === k ? 'on' : ''}" ${act('gtNrCat', k)}>${n}</div>`).join('')}</div>`;
    if (c === 'FSS') {
      container.innerHTML = `<div class="gt-pg">${tabs}<div class="gt-note" style="text-align:center;margin-top:20px">FSS(비행정보업무국) — 이 앱에 자료가 없습니다.<br>국내 비행정보는 항공정보 · 비행계획(UBIKAIS)으로 받습니다.</div></div>`;
      footer.innerHTML = cduFooter("switchMode('HOME')"); return;
    }
    const L = _nrBuild(), col = { APT: '#e040c8', VOR: '#2ab4f0', INT: '#2ab4f0', NDB: '#d23aa8', VRP: '#f08c1e', USER: '#f08c1e', HELI: '#3dff6a', OBST: '#ff5a5a', ASP: '#7dff8a', ARTCC: '#2fe0e0', WX: '#ffd54f' }[c] || '#fff';
    const rows = L.map((p, i) => {
      const open = _gtNr.sel === i, pt = c !== 'ASP';
      const sub = c === 'ASP' ? `${escHtml(p.name)}${p.alt ? ' · ' + escHtml(p.alt) : ''}${p.inside ? ' · <b style="color:#7dff8a">안</b>' : ''}` : escHtml(p.name && p.name !== p.ident ? p.name : '');
      let tools = '';
      if (open) {
        const b = [];
        if (pt) b.push(gtB('D→ Direct To', act('gtNrDto', i), 'go'), gtB('＋ Flight Plan', act('gtNrFpl', i)));
        if (c === 'APT' || c === 'WX' || c === 'ARTCC') b.push(gtB('Airport INFO', act('gtNrInfo', i)));
        if ((c === 'VOR' || c === 'ARTCC') && p.freq) b.push(gtB(`${p.freq} → ${c === 'VOR' ? 'NAV1' : 'COM1'} STBY`, act('gtNrTune', i)));
        if (c === 'WX' || c === 'APT') b.push(gtB(_gtNr.wxBusy === p.ident ? 'METAR …' : 'METAR', act('gtNrMetar', i)));
        const wx = _gtNr.wx[p.ident];
        tools = `<div class="gt-btns" style="margin:-1px 0 4px">${b.join('')}</div>` + (wx ? `<div class="gt-note gt-metar">${escHtml(wx)}${_nrWxSum(wx) ? `<br><b>${_nrWxSum(wx)}</b>` : ''}</div>` : '');
      }
      return `<div class="gt-row${open ? ' sel' : ''}" ${act('gtNrSel', i)}><div><b style="color:${col}">${escHtml(p.ident)}</b>${p.freq ? ` <span style="color:#7fe0c0">${escHtml(p.freq)}</span>` : ''}` +
        `${sub ? `<br><span>${sub}</span>` : ''}</div><em>${c === 'ASP' && p.inside ? '0.0NM' : _gt2Fmt(p.d, p.b)}</em></div>` + tools;
    }).join('') || `<div class="gt-note" style="text-align:center;margin-top:18px">200NM 안에 없습니다${c === 'VRP' || c === 'USER' ? ' — Track &amp; Point 에서 지점을 넣으세요' : ''}</div>`;
    const note = (c === 'HELI' || c === 'OBST') ? `<div class="gt-note">${c === 'HELI' ? '병원 헬기장' : '풍력 단지 · 바다 다리 주탑 · 항만 크레인'} — 공개 지도에서 본 대략 자리 · 높이입니다(확인 필요 · 연습용 — 실제 운항은 기관 자료로).</div>` : c === 'ARTCC' ? `<div class="gt-note">국내 ACC(인천 · 대구 관제소) 구역 자료는 없어 비행장 접근 관제(APP)만 보입니다${_afldUnlocked ? '' : ' · 군 비행장은 Airport INFO 의 ALL 코드를 넣으면 함께 보입니다'}.</div>` : '';
    container.innerHTML = `<div class="gt-pg">${tabs}${rows}${note}</div>`;
    footer.innerHTML = cduFooter("switchMode('HOME')");
  }

  // ── ③ Connext Weather — 설정(CDU) · 그림(MFD 'connext') ──
  const GT2_CX_COV = [10, 15, 20, 30, 50], GT2_CX_AUTO = [0, 5, 10, 15, 30, 60], GT2_CX_REF = ['PPOS', 'DEST', 'FPL', 'WPT'], GT2_CX_ORI = ['HDG', 'NORTH', 'TRK'];
  const GT2_CX_OV = [['radar', 'Radar'], ['ltg', 'Lightning'], ['metar', 'METARs'], ['winds', 'Winds Aloft'], ['ir', 'IR Satellite'], ['sigmet', 'SIGMET'], ['airmet', 'AIRMET'], ['pirep', 'PIREP'], ['tfr', 'TFR']];
  const GT2_CX_NODATA = ['ir', 'sigmet', 'airmet', 'pirep', 'tfr'];
  const _gtCx = Object.assign({ cov: 20, ref: 'PPOS', auto: 0, ori: 'HDG', sync: false, ov: { radar: true, ltg: true, metar: true, winds: false } }, lsJson('gtcConnext', {}) || {});
  const _cxReq = { st: 'IDLE', t0: 0, at: 0, tm: 0 }, _cxLog = [];
  let _cxData = null;
  const _cxSave = () => lsSetJson('gtcConnext', { cov: _gtCx.cov, ref: _gtCx.ref, auto: _gtCx.auto, ori: _gtCx.ori, sync: _gtCx.sync, ov: _gtCx.ov });
  const _cxNext = (L, v) => L[(L.indexOf(v) + 1) % L.length];
  function gtCxSet(k) {
    if (k === 'cov') _gtCx.cov = _cxNext(GT2_CX_COV, _gtCx.cov);
    else if (k === 'ref') _gtCx.ref = _cxNext(GT2_CX_REF, _gtCx.ref);
    else if (k === 'auto') _gtCx.auto = _cxNext(GT2_CX_AUTO, _gtCx.auto);
    else if (k === 'ori') { _gtCx.ori = _cxNext(GT2_CX_ORI, _gtCx.ori); _gtCx.sync = false; }
    else if (k === 'sync') _gtCx.sync = !_gtCx.sync;
    _cxSave(); cduRerender(); _cxMfd();
  }
  function gtCxOv(k) { _gtCx.ov[k] = !_gtCx.ov[k]; _cxSave(); cduRerender(); _cxMfd(); }
  function _cxMfd() { if (sysPage === 'connext') { try { sysDraw(); } catch (e) { _swallow(e); } } }
  // 기준점 — 지금 자리 · 목적지(FPL 끝) · FPL 가운데 · 지금 갈 점
  function _cxRefPt() {
    const W = S.wps || [], here = { lat: S.lat, lon: S.lon, n: 'P.POS' };
    if (_gtCx.ref === 'DEST' && W.length) { const w = W[W.length - 1]; return { lat: w.lat, lon: w.lon, n: w.ident }; }
    if (_gtCx.ref === 'WPT' && S.awp >= 0 && W[S.awp]) { const w = W[S.awp]; return { lat: w.lat, lon: w.lon, n: w.ident }; }
    if (_gtCx.ref === 'FPL' && W.length) { const la = W.reduce((s, w) => s + w.lat, 0) / W.length, lo = W.reduce((s, w) => s + w.lon, 0) / W.length; return { lat: la, lon: lo, n: 'FPL' }; }
    return here;
  }
  // Send Request — 위성으로 보내고 3초 뒤 받는다(흉내) · 받는 것: 뇌우 셀 · 낙뢰 · 바람 · 가까운 METAR(받을 수 있으면)
  function gtCxSend() {
    if (_cxReq.st === 'SENDING') return;
    const ref = _cxRefPt();
    _cxReq.st = 'SENDING'; _cxReq.t0 = Date.now(); clearTimeout(_cxReq.tm);
    _cxLog.unshift({ at: gtNowZ(), t: `REQUEST SENT — ${ref.n} · ${_gtCx.cov}NM` }); _cxLog.length = Math.min(_cxLog.length, 12);
    _gt2Re('GT_CONNEXT', 'MSG');
    const metars = [];
    if (_gtCx.ov.metar) {
      const A = _navSrc('APT').filter(n => /^RK/.test(n.id)).map(n => ({ n, d: distance(ref.lat, ref.lon, n.lat, n.lon) })).filter(o => o.d <= _gtCx.cov).sort((a, b) => a.d - b.d).slice(0, 4);
      A.forEach(o => metarFetch(o.n.id, sigT(6000)).then(raw => { raw = (raw || '').split('\n')[0]; if (raw) metars.push({ icao: o.n.id, lat: o.n.lat, lon: o.n.lon, raw, p: metarParse(raw) }); }).catch(e => _swallow(e)));
    }
    _cxReq.tm = setTimeout(() => {
      _cxData = { at: Date.now(), ref, cov: _gtCx.cov, cells: tsCellsWx().map(c => ({ lat: c.lat, lon: c.lon, r: c.r, k: c.k })),
        ltg: tsStrikesRecent(300000).map(k => ({ lat: k.lat, lon: k.lon })), wind: { dir: windDir, spd: windSpd }, metars };
      _cxReq.st = 'RECEIVED'; _cxReq.at = Date.now();
      _cxLog.unshift({ at: gtNowZ(), t: `DATA RECEIVED — 셀 ${_cxData.cells.length} · 낙뢰 ${_cxData.ltg.length}` });
      cduNotify('CONNEXT — Weather Data Received');
      _gt2Re('GT_CONNEXT', 'MSG'); _cxMfd();
    }, 3000);
  }
  // 자동 요청(분) · 보내는 중이면 CDU 초 글을 1초마다
  frameOn('gtCx', () => {
    if (_gtCx.auto && _cxReq.st !== 'SENDING' && Date.now() - (_cxReq.at || 0) > _gtCx.auto * 60000) gtCxSend();
    if (_cxReq.st === 'SENDING') _gt2Re('GT_CONNEXT');   // MFD 는 SYSTEM 창이 박자마다 다시 그린다(18-system)
  }, 1);
  function _gtConnextScreen(container, footer, title) {
    title.innerText = 'Connext Settings';
    const r = (k, label, v) => `<div class="gt-fld" ${act('gtCxSet', k)}><span>${label}</span><b>${v}</b></div>`;
    const st = _cxReq.st === 'SENDING' ? `<div class="gt-stat">보내는 중 … ${Math.round((Date.now() - _cxReq.t0) / 1000)}s</div>`
      : _cxData ? `<div class="gt-stat act">마지막 수신 ${new Date(_cxData.at).toISOString().slice(11, 16)}Z · ${_cxData.ref.n} · ${_cxData.cov}NM</div>` : `<div class="gt-stat" style="color:#9fb4c8">받은 자료 없음 — Send Request</div>`;
    container.innerHTML = `<div class="gt-pg">` +
      `<div class="gt-h">WEATHER DATA REQUEST</div><div class="gt-2c">${r('cov', 'Coverage', _gtCx.cov + ' NM')}${r('ref', 'Reference', { PPOS: 'P.POS', DEST: 'Destination', FPL: 'Flight Plan', WPT: 'Waypoint' }[_gtCx.ref])}` +
      `${r('auto', 'Auto Request', _gtCx.auto ? _gtCx.auto + ' min' : 'Off')}<div class="gt-fld"><span>Status</span><b>${_cxReq.st}</b></div></div>` + st +
      `<div class="gt-btns">${gtB('Send Request', act('gtCxSend'), _cxReq.st === 'SENDING' ? 'dim' : 'go')}${gtB('MFD 에 보기', act('gtConnextOpen'))}</div>` +
      `<div class="gt-h">ORIENTATION</div><div class="gt-2c">${r('ori', 'Orientation', { HDG: 'Heading Up', NORTH: 'North Up', TRK: 'Track Up' }[_gtCx.ori])}` +
      `<div class="gt-fld${_gtCx.sync ? ' on' : ''}" ${act('gtCxSet', 'sync')}><span>Sync to Nav Map</span><b>${_gtCx.sync ? 'ON' : 'OFF'}</b></div></div>` +
      `<div class="gt-h">OVERLAYS</div><div class="gt-btns gt-ov">${GT2_CX_OV.map(([k, n]) => GT2_CX_NODATA.includes(k) ? gtB(`${n} <small>NO DATA</small>`, '', 'dim')
        : gtB(n, act('gtCxOv', k), _gtCx.ov[k] ? 'on' : '')).join('')}</div>` +
      `<div class="gt-note">Connext(Iridium) 기상은 이 앱에서 흉내만 냅니다 — 레이더 · 낙뢰는 🌙 환경의 뇌우, 바람은 지금 바람, METAR 는 받을 수 있을 때만.<br>IR 위성 · SIGMET · AIRMET · PIREP · TFR 는 자료가 없습니다.</div></div>`;
    footer.innerHTML = cduFooter("switchMode('HOME')");
  }
  function gtConnextOpen() { try { sysPageSet('connext'); } catch (e) { _swallow(e); } switchMode('GT_CONNEXT'); }
  // MFD 그림 — 위쪽 방향(HDG · North · TRK / Nav Map 과 같이) · 범위 원 · 셀 · 낙뢰 · METAR(비행 등급 색) · 바람
  function _cxUp() {
    const o = _gtCx.sync ? (mapHdgUp ? 'HDG' : 'NORTH') : _gtCx.ori;
    return o === 'NORTH' ? 0 : o === 'TRK' && Number.isFinite(S.trk) ? S.trk : (Number(S.hdg) || 0);
  }
  function _gt2Proj(ref, up, k, cx, cy) {
    const a = up * D2R, ca = Math.cos(a), sa = Math.sin(a);
    return (lat, lon) => { const [n, e] = llNEm(ref.lat, ref.lon, lat, lon), N = n / NM2M, E = e / NM2M; return [cx + (E * ca - N * sa) * k, cy - (E * sa + N * ca) * k]; };
  }
  const _cxCat = p => { const v = p.visKm, c = p.ceil; if ((v != null && v < 1.6) || (c != null && c < 500)) return '#e020d0'; if ((v != null && v < 5) || (c != null && c < 1000)) return '#ff4040'; if ((v != null && v < 8) || (c != null && c <= 3000)) return '#2a8cff'; return '#2fd23a'; };
  function _cxDraw(g, x, y, w, h) {
    g.save();
    g.fillStyle = '#03080e'; g.fillRect(x, y, w, h);
    const d = _cxData, ref = d ? d.ref : _cxRefPt(), cov = d ? d.cov : _gtCx.cov, up = _cxUp();
    const cx = x + w / 2, cy = y + h / 2 + 16, R = Math.min(w, h) / 2 - 46, k = R / cov, P = _gt2Proj(ref, up, k, cx, cy);
    g.font = 'bold 18px Helvetica Neue, Arial, sans-serif'; g.textAlign = 'left'; g.fillStyle = '#2fe0e0'; g.fillText('CONNEXT WEATHER', x + 14, y + 26);
    g.font = '14px Helvetica Neue, Arial, sans-serif'; g.fillStyle = '#9fb4c8';
    g.fillText(`${{ HDG: 'HDG UP', NORTH: 'NORTH UP', TRK: 'TRK UP' }[_gtCx.sync ? (mapHdgUp ? 'HDG' : 'NORTH') : _gtCx.ori]}${_gtCx.sync ? ' · SYNC' : ''} · ${ref.n} · ${cov}NM`, x + 14, y + 46);
    g.textAlign = 'right';
    const age = d ? Math.floor((Date.now() - d.at) / 1000) : null;
    g.fillStyle = _cxReq.st === 'SENDING' ? '#ffd54f' : age == null ? '#ff8a80' : age > 900 ? '#ffd54f' : '#7dff8a';
    g.fillText(_cxReq.st === 'SENDING' ? 'REQUEST SENT …' : age == null ? 'NO DATA — CDU Connext Settings → Send Request' : `DATA AGE ${String(Math.floor(age / 60)).padStart(2, '0')}:${String(age % 60).padStart(2, '0')}`, x + w - 14, y + 26);
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.clip();
    g.fillStyle = '#071423'; g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    if (d) {
      if (_gtCx.ov.radar) d.cells.forEach(c => {
        const [px, py] = P(c.lat, c.lon), r = c.r * k;
        [[1, '#1f9e35'], [0.7, '#e8c82a'], [0.42, '#e83a3a'], [0.2, '#c0158f']].forEach(([f, col]) => { if (f < 0.3 && c.k < 0.9) return; g.fillStyle = col; g.globalAlpha = 0.85; g.beginPath(); g.arc(px, py, Math.max(2, r * f), 0, Math.PI * 2); g.fill(); });
        g.globalAlpha = 1;
      });
      if (_gtCx.ov.ltg) { g.strokeStyle = '#ffe94a'; g.lineWidth = 2.5; d.ltg.forEach(s => { const [px, py] = P(s.lat, s.lon); g.beginPath(); g.moveTo(px - 6, py - 6); g.lineTo(px + 6, py + 6); g.moveTo(px + 6, py - 6); g.lineTo(px - 6, py + 6); g.stroke(); }); }
      if (_gtCx.ov.metar) d.metars.forEach(m => {
        const [px, py] = P(m.lat, m.lon); g.fillStyle = _cxCat(m.p); g.beginPath(); g.arc(px, py, 8, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#e8eef4'; g.font = '13px Helvetica Neue, Arial, sans-serif'; g.textAlign = 'left'; g.fillText(m.icao, px + 11, py + 4);
      });
    }
    g.restore();
    g.strokeStyle = '#2b5b77'; g.lineWidth = 1.5; [0.5, 1].forEach(f => { g.beginPath(); g.arc(cx, cy, R * f, 0, Math.PI * 2); g.stroke(); });
    g.fillStyle = '#9fb4c8'; g.font = '13px Helvetica Neue, Arial, sans-serif'; g.textAlign = 'left';
    g.fillText(`${cov / 2}`, cx + R * 0.5 * 0.72 + 4, cy - R * 0.5 * 0.72); g.fillText(`${cov}`, cx + R * 0.72 + 4, cy - R * 0.72);
    // 북쪽 표시 · 기체
    const [nx, ny] = [cx - Math.sin(-up * D2R) * (R + 14), cy - Math.cos(-up * D2R) * (R + 14)];
    g.fillStyle = '#fff'; g.font = 'bold 15px Helvetica Neue, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('N', nx, ny + 5);
    const [ax, ay] = P(S.lat, S.lon), hd = (Number(S.hdg) || 0) - up;
    g.save(); g.translate(ax, ay); g.rotate(hd * D2R); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -12); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.fill(); g.restore();
    // 바람 · 범례 · 자료 없는 겹쳐 보기
    g.textAlign = 'left'; g.font = '14px Helvetica Neue, Arial, sans-serif';
    let ly = y + h - 92;
    if (_gtCx.ov.winds) { const wd = d ? d.wind : { dir: windDir, spd: windSpd }; g.fillStyle = '#e8eef4'; g.fillText(`WINDS ALOFT ${fmtA(wd.dir)}°/${Math.round(wd.spd)}KT`, x + 14, ly); ly += 20; }
    if (_gtCx.ov.radar) { [['#1f9e35', 'LT'], ['#e8c82a', 'MOD'], ['#e83a3a', 'HVY'], ['#c0158f', 'EXT']].forEach(([c, t], i) => { g.fillStyle = c; g.fillRect(x + 14 + i * 58, ly - 11, 14, 12); g.fillStyle = '#cfd8e0'; g.fillText(t, x + 32 + i * 58, ly); }); ly += 20; }
    if (_gtCx.ov.metar) { [['#2fd23a', 'VFR'], ['#2a8cff', 'MVFR'], ['#ff4040', 'IFR'], ['#e020d0', 'LIFR']].forEach(([c, t], i) => { g.fillStyle = c; g.beginPath(); g.arc(x + 21 + i * 58, ly - 5, 6, 0, Math.PI * 2); g.fill(); g.fillStyle = '#cfd8e0'; g.fillText(t, x + 32 + i * 58, ly); }); ly += 20; }
    const nd = GT2_CX_OV.filter(([k]) => GT2_CX_NODATA.includes(k)).map(o => o[1]);
    g.textAlign = 'right'; g.fillStyle = '#7d8b99'; g.fillText(`${nd.join(' · ')} — NO DATA`, x + w - 14, y + h - 14);
    g.restore();
    return true;
  }

  // ── ④ Terrain Proximity — 진로 위 · 칸마다 지형 높이와 지금 고도의 차이(EGPWS 색) ──
  const GT2_TP_RNG = [1, 2, 5, 10, 20];
  let _tpRng = +lsGet('gtcTerrRng', '5'); if (!GT2_TP_RNG.includes(_tpRng)) _tpRng = 5;
  const _tpGrid = { t: 0, key: '', cells: [], miss: 0 };
  function gtTpRng(v) {
    const i = GT2_TP_RNG.indexOf(_tpRng);
    _tpRng = typeof v === 'number' && GT2_TP_RNG.includes(v) ? v : GT2_TP_RNG[clamp(i + (v === '-' ? -1 : 1), 0, GT2_TP_RNG.length - 1)];
    lsSet('gtcTerrRng', String(_tpRng)); cduRerender();
    if (sysPage === 'terrain') { try { sysDraw(); } catch (e) { _swallow(e); } }
  }
  function gtTerrainOpen() { try { sysPageSet('terrain'); } catch (e) { _swallow(e); } switchMode('GT_TERRAIN'); }
  function gtTpInhibit() { try { toggleInhib('taws'); } catch (e) { _swallow(e); } cduRerender(); }
  function _tpCells(N) {
    const lat0 = Number(S.lat), lon0 = Number(S.lon), dir = _kpEgDir(), alt = Number(S.alt) || 0, now = performance.now();
    const key = `${_tpRng}|${Math.round(dir / 4)}|${lat0.toFixed(3)}|${lon0.toFixed(3)}|${Math.round(alt / 100)}`;
    if (now - _tpGrid.t < (key === _tpGrid.key ? 1500 : 400)) return _tpGrid;
    const cosL = Math.cos(lat0 * D2R), hh = dir * D2R, ch = Math.cos(hh), sh = Math.sin(hh), cells = [];
    let miss = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const ex = ((i + 0.5) / N * 2 - 1) * _tpRng, ny = (1 - (j + 0.5) / N * 2) * _tpRng;
      if (ex * ex + ny * ny > _tpRng * _tpRng * 1.05) { cells.push(null); continue; }
      const eN = ny * ch - ex * sh, eE = ny * sh + ex * ch;
      let t = null; try { t = terrainFtAt(lat0 + eN / 60, lon0 + eE / (60 * cosL)); } catch (e) { t = null; }
      const c = _kpEgClass(t, alt); if (c === -2) miss++;
      cells.push(c);
    }
    Object.assign(_tpGrid, { t: now, key, cells, miss: miss / Math.max(1, cells.filter(c => c !== null).length) });
    return _tpGrid;
  }
  function _tpDraw(g, x, y, w, h) {
    g.save();
    g.fillStyle = '#03080e'; g.fillRect(x, y, w, h);
    const N = 40, cx = x + w / 2, cy = y + h / 2 + 16, R = Math.min(w, h) / 2 - 46, G = _tpCells(N), s = 2 * R / N, dir = _kpEgDir();
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.clip();
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const c = G.cells[j * N + i]; if (c == null) continue;
      g.fillStyle = KP_EG_COL[c]; g.fillRect(cx - R + i * s, cy - R + j * s, s + 0.6, s + 0.6);
    }
    g.restore();
    g.strokeStyle = '#cfd8e0'; g.lineWidth = 1.4; [0.5, 1].forEach(f => { g.beginPath(); g.arc(cx, cy, R * f, 0, Math.PI * 2); g.stroke(); });
    g.fillStyle = '#cfd8e0'; g.font = '13px Helvetica Neue, Arial, sans-serif'; g.textAlign = 'left';
    g.fillText(`${_tpRng / 2}`, cx + R * 0.354 + 4, cy - R * 0.354); g.fillText(`${_tpRng}NM`, cx + R * 0.707 + 4, cy - R * 0.707);
    // 위쪽 방위 눈금 · 기체
    for (let a = -60; a <= 60; a += 30) { const r = (a) * D2R, b = normA(toMag(dir) + a); g.fillStyle = a ? '#9fb4c8' : '#fff'; g.textAlign = 'center'; g.fillText(a ? fmtA(b) : '', cx + Math.sin(r) * (R + 16), cy - Math.cos(r) * (R + 16) + 5); }
    g.fillStyle = '#000'; g.fillRect(cx - 34, cy - R - 30, 68, 22); g.strokeStyle = '#fff'; g.strokeRect(cx - 34, cy - R - 30, 68, 22);
    g.fillStyle = '#fff'; g.font = 'bold 16px Helvetica Neue, Arial, sans-serif'; g.fillText(`${fmtA(toMag(dir))}°`, cx, cy - R - 13);
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx, cy - 14); g.lineTo(cx + 9, cy + 10); g.lineTo(cx, cy + 5); g.lineTo(cx - 9, cy + 10); g.closePath(); g.fill();
    g.textAlign = 'left'; g.font = 'bold 18px Helvetica Neue, Arial, sans-serif'; g.fillStyle = '#e8c82a'; g.fillText('TERRAIN PROXIMITY', x + 14, y + 26);
    g.font = '14px Helvetica Neue, Arial, sans-serif'; g.fillStyle = '#9fb4c8';
    g.fillText(`${(Number(S.gs) || 0) >= 30 ? 'TRK' : 'HDG'} UP · RNG ${_tpRng}NM · ALT ${Math.round(Number(S.alt) || 0)}ft`, x + 14, y + 46);
    let ly = y + h - 84;
    [[3, `100ft 아래 · 위`], [2, '1000ft 안'], [1, '2000ft 안'], [0, '2000ft 넘게 아래'], [-1, '바다']].forEach(([c, t]) => { g.fillStyle = KP_EG_COL[c]; g.fillRect(x + 14, ly - 11, 14, 12); g.fillStyle = '#cfd8e0'; g.fillText(t, x + 34, ly); ly += 17; });
    g.textAlign = 'right';
    if (inhibTaws) { g.fillStyle = '#ffb300'; g.font = 'bold 18px Helvetica Neue, Arial, sans-serif'; g.fillText('TERR INHB', x + w - 14, y + 26); }
    if (G.miss > 0.3) { g.fillStyle = '#ff8a80'; g.font = '14px Helvetica Neue, Arial, sans-serif'; g.fillText(`지형 자료 ${Math.round(G.miss * 100)}% 못 받음(회색)`, x + w - 14, y + h - 14); }
    g.restore();
    return true;
  }
  function _gtTerrainScreen(container, footer, title) {
    title.innerText = 'Terrain Proximity';
    container.innerHTML = `<div class="gt-pg"><div class="gt-h">RANGE — CDU 왼쪽 조이스틱을 돌려도 됩니다</div>` +
      `<div class="gt-btns">${GT2_TP_RNG.map(r => gtB(`${r} NM`, act('gtTpRng', r), r === _tpRng ? 'on' : '')).join('')}</div>` +
      `<div class="gt-2c"><div class="gt-fld${inhibTaws ? ' on' : ''}" ${act('gtTpInhibit')}><span>TAWS Inhibit</span><b>${inhibTaws ? 'ON(경보 멈춤)' : 'OFF'}</b></div>` +
      `<div class="gt-fld" ${act('gtTerrainOpen')}><span>MFD</span><b>Terrain Proximity 보기</b></div></div>` +
      `<div class="gt-note">진로(30kt 아래면 기수) 위로 지형 높이와 지금 고도를 견줘 칠합니다 — 붉음: 지형이 고도 100ft 아래까지 · 노랑: 1000ft 안 · 초록: 2000ft 안 · 짙은 초록: 그보다 낮음 · 남색: 바다 · 회색: 지형 자료 못 받음.<br>경보(CAUTION TERRAIN · PULL UP)는 EGPWS(칵핏 ST3453H)가 냅니다.</div></div>`;
    footer.innerHTML = cduFooter("switchMode('HOME')");
  }

  // ── 걸이 — MFD 그림 · 노브 · 알림 Connext 탭 ──
  appHook('sysDraw', (done, g, id, x, y, w, h) => done || (id === 'terrain' ? _tpDraw(g, x, y, w, h) : id === 'connext' ? _cxDraw(g, x, y, w, h) : false));
  appHook('cduKnob', (done, k, op, a) => {
    if (done || k !== 'L' || op !== 'rot') return done;
    if (currentMode === 'GT_TERRAIN') { gtTpRng(a > 0 ? '+' : '-'); return true; }
    if (currentMode === 'GT_CONNEXT') { const i = GT2_CX_COV.indexOf(_gtCx.cov); _gtCx.cov = GT2_CX_COV[clamp(i + (a > 0 ? 1 : -1), 0, GT2_CX_COV.length - 1)]; _cxSave(); cduRerender(); _cxMfd(); return true; }
    return done;
  });
  appHook('cduMsgTab', (v, tab) => tab !== 'Connext' ? v : `<div class="gt-h">CONNEXT — ${_cxReq.st}</div>` +
    (_cxLog.map(l => `<div class="gt-row" style="cursor:default"><div><b>${escHtml(l.t)}</b></div><em>${l.at}</em></div>`).join('') || `<div class="gt-note" style="text-align:center">요청 · 수신 기록이 없습니다</div>`) +
    `<div class="gt-btns">${gtB('Connext Settings', act('switchMode', 'GT_CONNEXT'))}${gtB('Send Request', act('gtCxSend'), _cxReq.st === 'SENDING' ? 'dim' : 'go')}</div>`);
  appHook('cduMsgBadge', (v, tab) => v || (tab === 'Connext' && _cxReq.st === 'RECEIVED' && Date.now() - _cxReq.at < 60000));
  appHook('cduMsgClear', tab => { if (tab === 'Connext') _cxLog.length = 0; });

  // 기능 찾기(65-find) — CDU 를 보이고 그 화면으로
  function gtFind(what) {
    try { cduGo('cdu'); } catch (e) { _swallow(e); }
    const f = { DTO: gtDtoOpen, NRST: gtNearestOpen, CX: gtConnextOpen, TP: gtTerrainOpen, SVC: () => switchMode('GT_SERVICES'), HOME: () => gtHomeLay('real') }[what] || appHookPipe('gtFind', null, what);
    if (f) f();
  }

  cduScreenAdd('GT_DTO', _gtDtoScreen);
  cduScreenAdd('GT_NEAREST', _gtNearestScreen);
  cduScreenAdd('GT_CONNEXT', _gtConnextScreen);
  cduScreenAdd('GT_TERRAIN', _gtTerrainScreen);
  cduRegister({
    gtDtoOpen, gtDtoTab, gtDtoFld, gtDtoKey, gtDtoPick, gtDtoCand, gtDtoHold, gtDtoGo,
    gtNearestOpen, gtNrCat, gtNrSel, gtNrDto, gtNrFpl, gtNrInfo, gtNrTune, gtNrMetar,
    gtConnextOpen, gtCxSet, gtCxOv, gtCxSend,
    gtTerrainOpen, gtTpRng, gtTpInhibit,
  });
  Object.assign(self, { gtDtoOpen, gtDtoKey, gtDtoGo, gtNearestOpen, gtNrDto, gtCxSend, gtConnextOpen, gtTerrainOpen, gtFind });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
