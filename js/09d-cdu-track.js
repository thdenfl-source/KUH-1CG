'use strict';
// ══════════════════════════════════════════════════════
// 09d-cdu-track.js — CDU TRACK & POINT 화면(포인트 · 폴더 · 트랙 · 지도 표시 · 공용 포인트 · GPX/KML)
//   09b-cdu-screens.js(클로저)에서 떼어 냈다(묶음 6 · 26 — 그 파일이 232KB 로 커서).
//   09b 보다 먼저 읽힌다 — 09b 가 읽히며 이 함수들을 액션으로 등록하므로 여기서 window 로 내놓는다.
//   09b 에 기대는 것은 switchMode · cduMode(둘 다 window)뿐이고 누를 때(실행 중)만 부른다.
// ══════════════════════════════════════════════════════
(function () {
    // ══════════════════════════════════════════════════════════════
    //  TRACK & POINT — 포인트/트랙 저장(기기 저장소) 및 항법 사용
    // ══════════════════════════════════════════════════════════════
    let tpTab = 'POINT';
    let tpFolderIdx = null;         // null=폴더 목록, 숫자=폴더 내부
    let _tpIconPick = null;         // 아이콘 선택 대상 {type:'point'|'folder', fi, pi}
    // 지도 표시용 아이콘 세트(이모지)
    const TP_ICONS = ['📍','🔴','🔺','⭐','🚩','🏁','❌','⚓','🚁','🏥','⚠️','⛵','🔷','🟢','🟡','🟣'];
    function _tpLoad(key) { return lsJson(key, []); }
    function _tpSave(key, arr) { lsSetJson(key, arr); }
    // 폴더 구조: [{name, pts:[{name,lat,lon}]}]. 구버전 평면 tpPoints는 '기본' 폴더로 이전.
    function tpFolders() {
      let f = _tpLoad('tpFolders');
      if (!Array.isArray(f) || !f.length) {
        const old = _tpLoad('tpPoints');
        if (Array.isArray(old) && old.length) { f = [{ name: '기본', pts: old }]; _tpSave('tpFolders', f); }
        else if (!Array.isArray(f)) f = [];
      }
      return f;
    }
    function tpTracks() { return _tpLoad('tpTracks'); }
    function tpSetTab(t) { tpTab = t; tpFolderIdx = null; _tpIconPick = null; _tpRepoView = false; switchMode('TRACKPOINT'); }

    // ── 지도에 포인트 마커 표시(show=true인 포인트, 전 폴더 대상) ──
    let _tpPointLayer = null;
    function _tpMarkerIcon(emoji, name) {
      return L.divIcon({ className: '', iconSize: [0, 0], html:
        `<div style="position:relative;transform:translate(-50%,-100%);white-space:nowrap;">` +
        `<div style="font-size:20px;line-height:1;filter:drop-shadow(0 0 2px #000);">${emoji || '📍'}</div>` +
        `<div style="position:absolute;left:15px;top:1px;color:#fff;font-size:9px;font-weight:bold;text-shadow:1px 1px 2px #000,-1px -1px 2px #000;">${name || ''}</div></div>` });
    }
    function _tpRenderMapPoints() {
      if (_tpPointLayer) { leafMap.removeLayer(_tpPointLayer); _tpPointLayer = null; }
      const g = L.layerGroup();
      tpFolders().forEach((fd, fi) => (fd.pts || []).forEach((p, pi) => {
        if (!p.show) return;
        const emoji = p.icon || fd.icon || '📍';
        const m = L.marker([p.lat, p.lon], { icon: _tpMarkerIcon(emoji, p.name) });
        const btn = 'cursor:pointer;border-radius:4px;padding:4px 6px;font-size:10px;font-weight:bold;text-align:center;flex:1;';
        // 이 팝업은 지도(#map-wrap) 위에 뜨므로 #cdu-wrap 위임이 닿지 않는다 → 인라인 onclick 유지
        m.bindPopup(`<div style="font-family:-apple-system,Segoe UI,Arial,sans-serif;font-size:11px;color:#333;line-height:1.5;min-width:180px;">` +
          `<div style="color:#0077aa;font-weight:bold;font-size:12px;margin-bottom:3px;">${emoji} ${p.name}</div>` +
          `<div>위치: ${_tpDMS(p.lat, true)} ${_tpDMS(p.lon, false)}</div>` +
          `<div style="display:flex;gap:5px;margin-top:6px;">` +
            `<span onclick="tpMapHide(${fi},${pi})" style="${btn}background:#eee;color:#555;">숨기기</span>` +
            `<span onclick="tpMapAddFpl(${fi},${pi})" style="${btn}background:#e3f2ee;color:#00796b;border:1px solid #00796b55;">플랜 추가</span>` +
            `<span onclick="tpMapDirect(${fi},${pi})" style="${btn}background:#e8f1fb;color:#0077aa;border:1px solid #0077aa55;">Direct</span>` +
          `</div></div>`);
        m.addTo(g);
      }));
      _tpPointLayer = g.addTo(leafMap);
    }
    // ── 지도 포인트 팝업 동작 ──
    function _tpMapPt(fi, pi) { const fd = tpFolders()[fi]; return fd && fd.pts ? { f: tpFolders(), fd, p: fd.pts[pi] } : null; }
    function tpMapHide(fi, pi) {
      const r = _tpMapPt(fi, pi); if (!r || !r.p) return;
      r.p.show = false; _tpSave('tpFolders', r.f); _tpRenderMapPoints();
      if ((typeof cduMode === 'function' && cduMode() === 'TRACKPOINT')) switchMode('TRACKPOINT');
    }
    function _tpFplIdent(name) {
      const c = String(name || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
      if (c) return c;
      return 'PT' + (S.wps.filter(w => /^PT\d*$/.test(w.ident)).length + 1);
    }
    function tpMapAddFpl(fi, pi) {
      const r = _tpMapPt(fi, pi); if (!r || !r.p) return;
      pushWP({ ident: _tpFplIdent(r.p.name), lat: r.p.lat, lon: r.p.lon });
      try { leafMap.closePopup(); } catch (e) { _swallow(e); }
    }
    function tpMapDirect(fi, pi) {
      const r = _tpMapPt(fi, pi); if (!r || !r.p) return;
      pushWP({ ident: _tpFplIdent(r.p.name), lat: r.p.lat, lon: r.p.lon });
      selectWP(S.wps.length - 1);   // 현재 위치 → 이 포인트로 Direct-To
      try { leafMap.closePopup(); } catch (e) { _swallow(e); }
    }

    // 아이콘 선택 화면 열기/적용
    function tpPickIcon(type, fi, pi) { _tpIconPick = { type, fi, pi }; switchMode('TRACKPOINT'); }
    function tpApplyIcon(emoji) {
      if (!_tpIconPick) return;
      const f = tpFolders();
      if (_tpIconPick.type === 'folder') {
        const fd = f[_tpIconPick.fi];
        if (fd) {
          fd.icon = emoji;
          // 폴더 아이콘은 폴더 내 모든 포인트에 일괄 적용(개별 아이콘 초기화 → 폴더 아이콘 상속)
          (fd.pts || []).forEach(p => { delete p.icon; });
        }
      } else {
        const fd = f[_tpIconPick.fi]; if (fd && fd.pts[_tpIconPick.pi]) fd.pts[_tpIconPick.pi].icon = emoji;
      }
      _tpSave('tpFolders', f); _tpIconPick = null; _tpRenderMapPoints(); switchMode('TRACKPOINT');
    }
    function tpIconCancel() { _tpIconPick = null; switchMode('TRACKPOINT'); }

    function _tpDMS(dd, isLat) {
      const a = Math.abs(dd), d = Math.floor(a), m = Math.floor((a - d) * 60), s = Math.round(((a - d) * 60 - m) * 60);
      const dir = isLat ? (dd >= 0 ? 'N' : 'S') : (dd >= 0 ? 'E' : 'W');
      return `${d}°${String(m).padStart(2,'0')}'${String(s).padStart(2,'0')}"${dir}`;
    }

    // ── 폴더 CRUD ──
    async function tpFolderAdd() {
      const f = tpFolders();
      const name = (await uiPrompt('새 폴더 이름', '폴더' + (f.length + 1)) || '').trim();
      if (!name) return;
      f.push({ name, pts: [] }); _tpSave('tpFolders', f); switchMode('TRACKPOINT');
    }
    function tpFolderOpen(i) { tpFolderIdx = i; _tpIconPick = null; switchMode('TRACKPOINT'); }
    function tpFolderBack() { tpFolderIdx = null; _tpIconPick = null; switchMode('TRACKPOINT'); }
    async function tpFolderRename(i) {
      const f = tpFolders(); const name = (await uiPrompt('폴더 이름', f[i].name) || '').trim();
      if (name) { f[i].name = name; _tpSave('tpFolders', f); switchMode('TRACKPOINT'); }
    }
    async function tpFolderDel(i) {
      const f = tpFolders();
      if (!await uiConfirm(`폴더 "${f[i].name}"(포인트 ${f[i].pts.length}개)를 삭제할까요?`,
            { okText: '삭제', cancelText: '취소' })) return;
      f.splice(i, 1); _tpSave('tpFolders', f); _tpRenderMapPoints(); switchMode('TRACKPOINT');
    }
    function _curFolder() { const f = tpFolders(); return f[tpFolderIdx] ? { f, folder: f[tpFolderIdx] } : null; }

    // ── 폴더 내 포인트 ──
    async function tpAddPoint(src) {
      const cf = _curFolder(); if (!cf) return;
      let lat, lon;
      if (src === 'pos') { lat = S.lat; lon = S.lon; }
      else if (src === 'cross') { const c = leafMap.getCenter(); lat = c.lat; lon = c.lng; }
      else {
        const v = await uiPrompt('좌표 입력 (위도,경도) 십진수\n예: 37.3895, 126.6550', '');
        if (!v) return;
        const m = v.split(',').map(x => parseFloat(x.trim()));
        if (m.length < 2 || isNaN(m[0]) || isNaN(m[1])) { uiAlert('좌표 형식이 올바르지 않습니다.'); return; }
        lat = m[0]; lon = m[1];
      }
      const name = (await uiPrompt('포인트 이름', 'PT' + (cf.folder.pts.length + 1)) || '').trim() || ('PT' + (cf.folder.pts.length + 1));
      cf.folder.pts.push({ name, lat: +lat.toFixed(6), lon: +lon.toFixed(6) });
      _tpSave('tpFolders', cf.f); switchMode('TRACKPOINT');
    }
    function tpDelPoint(i) { const cf = _curFolder(); if (!cf) return; cf.folder.pts.splice(i, 1); _tpSave('tpFolders', cf.f); _tpRenderMapPoints(); switchMode('TRACKPOINT'); }
    function tpNavPoint(i) {
      const cf = _curFolder(); if (!cf) return; const p = cf.folder.pts[i]; if (!p) return;
      pushWP({ ident: p.name, lat: p.lat, lon: p.lon });
      selectWP(S.wps.length - 1);
      try { cduOpenMap(); } catch(e) { _swallow(e); }
    }
    // 선택 = 지도 표시(show). 체크 시 지도에 마커, 내보내기 대상도 됨.
    function tpSelToggle(i) { const cf = _curFolder(); if (!cf) return; const p = cf.folder.pts[i]; p.show = !p.show; _tpSave('tpFolders', cf.f); _tpRenderMapPoints(); switchMode('TRACKPOINT'); }
    function tpSelAll() { const cf = _curFolder(); if (!cf) return; cf.folder.pts.forEach(p => p.show = true); _tpSave('tpFolders', cf.f); _tpRenderMapPoints(); switchMode('TRACKPOINT'); }
    function tpSelNone() { const cf = _curFolder(); if (!cf) return; cf.folder.pts.forEach(p => p.show = false); _tpSave('tpFolders', cf.f); _tpRenderMapPoints(); switchMode('TRACKPOINT'); }
    function _tpSelCount() { const cf = _curFolder(); return cf ? cf.folder.pts.filter(p => p.show).length : 0; }

    // ── GPX/KML — 읽기 · 쓰기 · 파일 고르기는 28-debrief.js 한 곳(gpxKmlParse · gpxKmlSave · gpxKmlPick — 단순화 3 · 누를 때만 부른다) ──
    // ── 포인트 내보내기(선택 또는 전체) ──
    function tpExportPoints(fmt) {
      const cf = _curFolder(); if (!cf) return;
      const shown = cf.folder.pts.filter(p => p.show);
      const pts = shown.length ? shown : cf.folder.pts;
      if (!pts.length) { uiAlert('내보낼 포인트가 없습니다.'); return; }
      gpxKmlSave(cf.folder.name.replace(/[^\w가-힣]+/g, '_'), fmt, { name: cf.folder.name, wpts: pts });
    }
    // 파일의 포인트(GPX wpt · KML Point) — 이름 · 소수 6자리
    function _tpPts(text) { return gpxKmlParse(text).wpts.map(p => ({ name: p.name || 'PT', lat: +p.lat.toFixed(6), lon: +p.lon.toFixed(6) })); }
    function tpImportPoints() {
      const cf = _curFolder(); if (!cf) return;
      gpxKmlPick((text) => {
        const pts = _tpPts(text);
        if (!pts.length) { uiAlert('파일에서 포인트를 찾지 못했습니다.\n(GPX wpt / KML Placemark Point 지원)'); return; }
        cf.folder.pts.push(...pts); _tpSave('tpFolders', cf.f);
        uiAlert(`${pts.length}개 포인트를 "${cf.folder.name}" 폴더에 가져왔습니다.`);
        switchMode('TRACKPOINT');
      });
    }

    // ── 저장소(GitHub Pages)의 공용 포인트 불러오기 (points/index.json) ──
    let _tpRepoView = false, _tpRepoList = null;
    async function tpRepoOpen() {
      try {
        const r = await fetch('points/index.json?_=' + Date.now());
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const list = await r.json();
        if (!Array.isArray(list) || !list.length) { uiAlert('저장소에 등록된 포인트가 없습니다.\n(points/index.json 에 목록 추가)'); return; }
        _tpRepoList = list; _tpRepoView = true; switchMode('TRACKPOINT');
      } catch(e) { uiAlert('저장소 목록을 불러오지 못했습니다.\n' + e.message + '\n(points/index.json 확인)'); }
    }
    function tpRepoBack() { _tpRepoView = false; switchMode('TRACKPOINT'); }
    async function tpRepoImport(i) {
      const e = _tpRepoList && _tpRepoList[i]; if (!e || !e.file) return;
      try {
        const r = await fetch('points/' + e.file + '?_=' + Date.now());
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const text = await r.text();
        const pts = _tpPts(text);
        if (!pts.length) { uiAlert('파일에서 포인트를 찾지 못했습니다: ' + e.file); return; }
        const fname = String(e.folder || e.name || e.file);
        const f = tpFolders();
        let fd = f.find(x => x.name === fname);
        if (!fd) { fd = { name: fname, pts: [] }; if (e.icon) fd.icon = e.icon; f.push(fd); }
        fd.pts.push(...pts); _tpSave('tpFolders', f); _tpRenderMapPoints();
        uiAlert(`${pts.length}개 포인트를 "${fname}" 폴더로 가져왔습니다.`);
        _tpRepoView = false; tpFolderIdx = null; switchMode('TRACKPOINT');
      } catch(err) { uiAlert('가져오기 실패: ' + err.message); }
    }

    // ── 트랙 ──
    async function tpSaveTrackFromFP() {
      if (!S.wps.length) { uiAlert('저장할 비행계획(웨이포인트)이 없습니다.\nFlight Plan에서 웨이포인트를 먼저 입력하세요.'); return; }
      const arr = tpTracks();
      const name = (await uiPrompt('트랙 이름', 'TRK' + (arr.length + 1)) || '').trim() || ('TRK' + (arr.length + 1));
      arr.push({ name, pts: S.wps.map(w => ({ ident: w.ident, lat: w.lat, lon: w.lon })) });
      _tpSave('tpTracks', arr); switchMode('TRACKPOINT');
    }
    function tpDelTrack(i) { if (_tpTrackShownIdx === i) tpHideTrack(); const a = tpTracks(); a.splice(i, 1); _tpSave('tpTracks', a); switchMode('TRACKPOINT'); }
    async function tpLoadTrack(i) {
      const t = tpTracks()[i]; if (!t || !t.pts.length) return;
      if (S.wps.length && !await uiConfirm('현재 비행계획을 이 트랙으로 대체할까요?',
            { okText: '대체', cancelText: '취소' })) return;
      S.wps = t.pts.map((p, k) => ({ ident: p.ident || ('WP' + (k + 1)), lat: p.lat, lon: p.lon }));
      S.awp = -1; S.fwp = -1;
      selectWP(0);
      try { cduOpenMap(); } catch(e) { _swallow(e); }
    }
    // 트랙 선 색상(선택 가능, 저장)
    const TRK_COLORS = ['#00e5ff', '#ff5252', '#ffd54f', '#00e07a', '#e040fb', '#ffffff', '#ff9800'];
    let trkColor = '#00e5ff';
    try { const c = lsGet('trkColor', null); if (c && TRK_COLORS.includes(c)) trkColor = c; } catch(e) { _swallow(e); }
    function tpSetColor(c) {
      trkColor = c; lsSet('trkColor', c);
      if (_tpTrackShownIdx !== null) { const i = _tpTrackShownIdx; tpShowTrack(i); }   // 표시 중이면 즉시 반영
      switchMode('TRACKPOINT');
    }

    // 트랙을 지도에 단순 선으로 표시(포인트 마커 없음). 선을 탭하면 가장 가까운 지점 정보 팝업.
    let _tpTrackLayer = null, _tpTrackShownIdx = null;
    function tpHideTrack() { if (_tpTrackLayer) { leafMap.removeLayer(_tpTrackLayer); _tpTrackLayer = null; } _tpTrackShownIdx = null; }
    function tpShowTrack(i) {
      const t = tpTracks()[i]; if (!t || !t.pts.length) return;
      tpHideTrack();
      const latlngs = t.pts.map(p => [p.lat, p.lon]);
      const g = L.layerGroup();
      if (latlngs.length > 1) {
        const pl = L.polyline(latlngs, { color: trkColor, weight: 3, opacity: 0.95 });
        pl.on('click', (e) => {
          let best = null, bd = Infinity;
          t.pts.forEach((p, k) => { const d = distance(e.latlng.lat, e.latlng.lng, p.lat, p.lon); if (d < bd) { bd = d; best = { p, k }; } });
          if (!best) return;
          const p = best.p, name = p.ident || ('P' + (best.k + 1));
          const rows = [
            `<div style="color:#0077aa;font-weight:bold;font-size:12px;margin-bottom:3px;">📍 ${name}</div>`,
            `<div>위치: ${_tpDMS(p.lat, true)} ${_tpDMS(p.lon, false)}</div>`,
          ];
          if (p.altM != null) rows.push(`<div>고도: ${Math.round(p.altM * 3.28084)} ft</div>`);
          if (p.spdKt != null) rows.push(`<div>속도: ${Math.round(p.spdKt)} kt</div>`);
          L.popup().setLatLng([p.lat, p.lon])
            .setContent(`<div style="font-family:-apple-system,Segoe UI,Arial,sans-serif;font-size:11px;color:#333;line-height:1.5;">${rows.join('')}</div>`)
            .openOn(leafMap);
        });
        pl.addTo(g);
      }
      _tpTrackLayer = g.addTo(leafMap);
      _tpTrackShownIdx = i;
      try { if (latlngs.length > 1) leafMap.fitBounds(latlngs, { padding: [40, 40], maxZoom: 13 }); else leafMap.setView(latlngs[0], 13); } catch(e) { _swallow(e); }
      try { cduOpenMap(); } catch(e) { _swallow(e); }
    }
    function tpExportTrack(i, fmt) {
      const t = tpTracks()[i]; if (!t) return;
      gpxKmlSave(t.name.replace(/[^\w가-힣]+/g, '_'), fmt, { name: t.name, route: t.pts });
    }
    function tpImportTrack() {
      gpxKmlPick(async (text) => {
        const pts = gpxKmlTrack(gpxKmlParse(text));
        if (pts.length < 2) { uiAlert('파일에서 트랙(경로)을 찾지 못했습니다.\n(GPX rte/trk / KML LineString · gx:Track 지원)'); return; }
        const arr = tpTracks();
        const name = (await uiPrompt('트랙 이름', 'TRK' + (arr.length + 1)) || '').trim() || ('TRK' + (arr.length + 1));
        arr.push({ name, pts: pts.map((p, k) => ({ ident: p.name || ('WP' + (k + 1)), lat: p.lat, lon: p.lon })) });
        _tpSave('tpTracks', arr);
        uiAlert(`트랙 "${name}"(${pts.length}개 지점)을 가져왔습니다.`);
        switchMode('TRACKPOINT');
      });
    }

    function renderTrackPointScreen(container, footer, title) {
      title.innerText = 'Track & Point';
      const tabBtn = (id, label) => {
        const on = tpTab === id;
        return `<button data-act="tpSetTab" data-arg='["${id}"]' style="flex:1;padding:6px 2px;font-size:11px;font-weight:bold;cursor:pointer;` +
          `border-radius:4px;background:${on ? '#002733' : '#111'};color:${on ? '#00e5ff' : '#556'};` +
          `border:1px solid ${on ? '#00e5ff' : '#2a2a2a'};font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;">${label}</button>`;
      };
      const tabs = `<div style="display:flex;gap:5px;margin-bottom:8px;">${tabBtn('POINT','● POINT')}${tabBtn('TRACK','━ TRACK')}</div>`;
      const btnC = (attrs, label, col) =>
        `<div ${attrs} style="flex:1;min-width:0;text-align:center;padding:7px 4px;border:1px solid ${col||'#2a4a5a'};border-radius:4px;` +
        `background:#0a1620;color:${col||'#00cfff'};font-size:10px;font-weight:bold;cursor:pointer;white-space:nowrap;">${label}</div>`;
      let body = '';

      // 저장소 포인트 목록(오버레이)
      if (_tpRepoView) {
        const list = _tpRepoList || [];
        body = `<div data-act="tpRepoBack" style="display:inline-flex;align-items:center;gap:4px;padding:5px 10px;margin-bottom:8px;` +
          `border:1px solid #2a4a5a;border-radius:4px;background:#0a1620;color:#00cfff;font-size:10px;font-weight:bold;cursor:pointer;">☰ 뒤로</div>` +
          `<div style="color:#00cfff;font-size:12px;font-weight:bold;margin-bottom:6px;">☁ 저장소 포인트</div>` +
          list.map((e, i) =>
            `<div data-act="tpRepoImport" data-arg='[${i}]' style="display:flex;align-items:center;gap:6px;padding:9px 8px;margin-bottom:4px;border:1px solid #1e2630;border-radius:4px;background:#0a1116;cursor:pointer;">` +
              `<span style="font-size:18px;">${e.icon || '📥'}</span>` +
              `<div style="flex:1;min-width:0;"><div style="color:#cdd6df;font-size:11px;font-weight:bold;">${e.name || e.file}</div>` +
              `<div style="color:#667;font-size:9px;">${e.file}${e.folder ? ' → ' + e.folder + ' 폴더' : ''}</div></div>` +
              `<span style="color:#00e5ff;font-size:10px;font-weight:bold;">가져오기 ›</span></div>`
          ).join('');
        container.innerHTML = body;
        footer.innerHTML = cduFooter(tpRepoBack);
        return;
      }

      // 아이콘 선택 화면(오버레이)
      if (_tpIconPick) {
        const isF = _tpIconPick.type === 'folder';
        body = `<div style="color:#00cfff;font-size:12px;font-weight:bold;margin-bottom:2px;">${isF ? '폴더' : '포인트'} 아이콘 선택</div>` +
          (isF ? `<div style="color:#667;font-size:9px;margin-bottom:8px;">이 폴더의 모든 포인트에 적용됩니다</div>` : `<div style="margin-bottom:8px;"></div>`) +
          `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:10px;">` +
          TP_ICONS.map(e => `<div data-act="tpApplyIcon" data-arg='["${e}"]' style="text-align:center;font-size:26px;padding:10px 0;border:1px solid #1e2630;border-radius:6px;background:#0a1116;cursor:pointer;">${e}</div>`).join('') +
          `</div>` +
          `<div data-act="tpIconCancel" style="text-align:center;padding:8px;border:1px solid #5a2a2a;border-radius:4px;color:#ff8877;font-size:11px;font-weight:bold;cursor:pointer;">취소</div>`;
        container.innerHTML = body;
        footer.innerHTML = cduFooter(tpIconCancel);
        return;
      }

      if (tpTab === 'POINT') {
        if (tpFolderIdx === null) {
          // 폴더 목록
          const folders = tpFolders();
          body += `<div style="display:flex;gap:5px;margin-bottom:8px;">` + btnC(act('tpFolderAdd'), '＋ 새 폴더') + btnC(act('tpRepoOpen'), '☁ 저장소에서 불러오기', '#8ac6ff') + `</div>`;
          body += folders.length ? folders.map((fd, i) =>
            `<div style="display:flex;align-items:center;gap:6px;padding:9px 8px;margin-bottom:4px;border:1px solid #1e2630;border-radius:4px;background:#0a1116;">` +
              `<span data-act="tpPickIcon" data-arg='["folder",${i}]' style="font-size:20px;cursor:pointer;flex:0 0 auto;" title="아이콘">${fd.icon || '📁'}</span>` +
              `<div data-act="tpFolderOpen" data-arg='[${i}]' style="flex:1;min-width:0;cursor:pointer;">` +
                `<div style="color:#00cfff;font-size:12px;font-weight:bold;">${fd.name}</div>` +
                `<div style="color:#667;font-size:9px;">${fd.pts.length}개 포인트 · 표시 ${(fd.pts||[]).filter(p=>p.show).length}</div></div>` +
              `<span data-act="tpFolderRename" data-arg='[${i}]' style="cursor:pointer;color:#889;border:1px solid #333;border-radius:3px;padding:3px 7px;font-size:10px;">이름</span>` +
              `<span data-act="tpFolderDel" data-arg='[${i}]' style="cursor:pointer;color:#ff8877;border:1px solid #5a2a2a;border-radius:3px;padding:3px 7px;font-size:10px;">✕</span>` +
              `<span data-act="tpFolderOpen" data-arg='[${i}]' style="cursor:pointer;color:#00cfffaa;font-size:14px;">›</span></div>`
          ).join('') : `<div style="color:#556;font-size:10px;padding:8px 2px;">폴더가 없습니다. "＋ 새 폴더"로 만드세요.</div>`;
        } else {
          // 폴더 내부
          const cf = _curFolder();
          if (!cf) { tpFolderIdx = null; return renderTrackPointScreen(container, footer, title); }
          const pts = cf.folder.pts, selN = _tpSelCount();
          body += `<div data-act="tpFolderBack" style="display:inline-flex;align-items:center;gap:4px;padding:5px 10px;margin-bottom:7px;` +
            `border:1px solid #2a4a5a;border-radius:4px;background:#0a1620;color:#00cfff;font-size:10px;font-weight:bold;cursor:pointer;">☰ 폴더 목록</div>` +
            `<div style="color:#00cfff;font-size:12px;font-weight:bold;margin-bottom:2px;">` +
              `<span data-act="tpPickIcon" data-arg='["folder",${tpFolderIdx}]' style="cursor:pointer;" title="폴더 아이콘(전체 적용)">${cf.folder.icon || '📁'}</span> ${cf.folder.name}` +
              `<span data-act="tpPickIcon" data-arg='["folder",${tpFolderIdx}]' style="margin-left:8px;font-size:9px;color:#8ac6ff;border:1px solid #2a4a6a;border-radius:3px;padding:2px 7px;cursor:pointer;font-weight:normal;">폴더 아이콘</span></div>` +
            `<div style="color:#667;font-size:9px;margin-bottom:6px;">✓ 체크한 포인트가 지도에 표시됩니다 · 폴더 아이콘은 전체 포인트에 적용</div>`;
          body += `<div style="display:flex;gap:5px;margin-bottom:6px;">` +
            btnC(act('tpAddPoint','pos'), '＋ 현재위치') + btnC(act('tpAddPoint','cross'), '＋ 지도중심') + btnC(act('tpAddPoint','manual'), '＋ 좌표입력') + `</div>`;
          body += `<div style="display:flex;gap:5px;margin-bottom:8px;">` +
            btnC(act('tpSelAll'), `전체표시`) + btnC(act('tpSelNone'), '전체숨김') +
            btnC(act('tpExportPoints','gpx'), `GPX${selN?'('+selN+')':''}`, '#8ac6ff') +
            btnC(act('tpExportPoints','kml'), `KML${selN?'('+selN+')':''}`, '#8bc34a') +
            btnC(act('tpImportPoints'), '가져오기', '#ffcc44') + `</div>`;
          body += pts.length ? pts.map((p, i) => {
            const sel = !!p.show, emoji = p.icon || cf.folder.icon || '📍';
            return `<div style="display:flex;align-items:center;gap:6px;padding:6px 8px;margin-bottom:4px;border:1px solid ${sel?'#00e5ff':'#1e2630'};border-radius:4px;background:${sel?'#001e28':'#0a1116'};">` +
              `<div data-act="tpSelToggle" data-arg='[${i}]' style="flex:0 0 18px;width:18px;height:18px;border-radius:3px;border:1.5px solid ${sel?'#00e5ff':'#3a4653'};display:flex;align-items:center;justify-content:center;color:#00e5ff;font-size:12px;font-weight:bold;cursor:pointer;">${sel?'✓':''}</div>` +
              `<span data-act="tpPickIcon" data-arg='["point",${tpFolderIdx},${i}]' style="font-size:18px;cursor:pointer;flex:0 0 auto;" title="아이콘">${emoji}</span>` +
              `<div style="flex:1;min-width:0;"><div style="color:#cdd6df;font-size:11px;font-weight:bold;">${p.name}</div>` +
              `<div style="color:#667;font-size:9px;">${_tpDMS(p.lat,true)} ${_tpDMS(p.lon,false)}</div></div>` +
              `<span data-act="tpNavPoint" data-arg='[${i}]' style="cursor:pointer;color:#00e5ff;border:1px solid #00e5ff66;border-radius:3px;padding:3px 6px;font-size:10px;font-weight:bold;">→ 항법</span>` +
              `<span data-act="tpDelPoint" data-arg='[${i}]' style="cursor:pointer;color:#ff8877;border:1px solid #5a2a2a;border-radius:3px;padding:3px 6px;font-size:10px;">✕</span></div>`;
          }).join('') : `<div style="color:#556;font-size:10px;padding:8px 2px;">이 폴더에 포인트가 없습니다.</div>`;
        }
      } else {
        const trks = tpTracks();
        body += `<div style="display:flex;gap:5px;margin-bottom:8px;">` +
          btnC(act('tpSaveTrackFromFP'), '＋ 비행계획을 트랙으로') + btnC(act('tpImportTrack'), '가져오기', '#ffcc44') + `</div>`;
        // 선 색상 선택
        body += `<div style="display:flex;align-items:center;gap:7px;margin-bottom:9px;padding:6px 8px;border:1px solid #1e2630;border-radius:4px;background:#0a1116;">` +
          `<span style="color:#889;font-size:10px;">선 색상</span>` +
          TRK_COLORS.map(c => `<span data-act="tpSetColor" data-arg='["${c}"]' style="width:20px;height:20px;border-radius:50%;background:${c};cursor:pointer;` +
            `border:2px solid ${trkColor === c ? '#fff' : 'transparent'};box-shadow:${trkColor===c?'0 0 5px '+c:'none'};"></span>`).join('') + `</div>`;
        body += trks.length ? trks.map((t, i) => {
          const shown = _tpTrackShownIdx === i;
          return `<div style="padding:7px 8px;margin-bottom:4px;border:1px solid ${shown?'#00e5ff':'#1e2630'};border-radius:4px;background:${shown?'#001e28':'#0a1116'};">` +
            `<div style="display:flex;align-items:center;gap:6px;">` +
              `<div style="flex:1;min-width:0;"><div style="color:#cdd6df;font-size:11px;font-weight:bold;">━ ${t.name}</div>` +
              `<div style="color:#667;font-size:9px;">${t.pts.length}개 지점</div></div>` +
              (shown
                ? `<span data-act="tpHideTrackAndBack" style="cursor:pointer;color:#ffcc44;border:1px solid #6a5a2a;border-radius:3px;padding:3px 7px;font-size:10px;font-weight:bold;">숨김</span>`
                : `<span data-act="tpShowTrack" data-arg='[${i}]' style="cursor:pointer;color:#00e5ff;border:1px solid #00e5ff66;border-radius:3px;padding:3px 7px;font-size:10px;font-weight:bold;">지도 표시</span>`) +
              `<span data-act="tpDelTrack" data-arg='[${i}]' style="cursor:pointer;color:#ff8877;border:1px solid #5a2a2a;border-radius:3px;padding:3px 7px;font-size:10px;">✕</span></div>` +
            `<div style="display:flex;gap:5px;margin-top:5px;">` +
              btnC(act('tpLoadTrack', i), '비행계획으로', '#00cfff') +
              btnC(act('tpExportTrack', i, 'gpx'), 'GPX', '#8ac6ff') + btnC(act('tpExportTrack', i, 'kml'), 'KML', '#8bc34a') + `</div></div>`;
        }).join('') : `<div style="color:#556;font-size:10px;padding:8px 2px;">저장된 트랙이 없습니다.</div>`;
      }
      container.innerHTML = tabs + body;
      footer.innerHTML = cduFooter("switchMode('HOME')");
    }

    Object.assign(window, { tpFolders, _tpRenderMapPoints, renderTrackPointScreen, tpAddPoint, tpApplyIcon, tpDelPoint, tpDelTrack, tpExportPoints, tpExportTrack, tpFolderAdd, tpFolderBack, tpFolderDel, tpFolderOpen, tpFolderRename, tpHideTrack, tpIconCancel, tpImportPoints, tpImportTrack, tpLoadTrack, tpMapAddFpl, tpMapDirect, tpMapHide, tpNavPoint, tpPickIcon, tpRepoBack, tpRepoImport, tpRepoOpen, tpSaveTrackFromFP, tpSelAll, tpSelNone, tpSelToggle, tpSetColor, tpSetTab, tpShowTrack });
})();
