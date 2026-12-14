// ══════════════════════════════════════════════════════
// 10b-notam.js — 10-tools.js 둘째 조각(2026-12 큰 파일 나누기 22): NOTAM · 지도 파일 겹치기(KML/GPX) · 지명 검색
//   (FDR 파일 재생은 강평(28-debrief.js)으로 · GPX/KML 읽기는 그곳 gpxKmlParse 하나 — 단순화 3)
//   10-tools.js 바로 뒤에 읽는다(클래식 스크립트 — 전역을 함께 쓴다 · 앞 조각이 읽히는 동안 이 조각의 이름을 부르지 않는다)
// ══════════════════════════════════════════════════════
// ══════════════════════════════════════════════════════════════════
//  NOTAM — 단추 하나로 '국내 유효 고시보' 를 지도에 그린다
// ══════════════════════════════════════════════════════════════════
// GitHub Actions 가 2시간마다 항공정보통합관리(aim.koca.go.kr)에서 국내 유효 NOTAM 과
// 그 도형을 받아 notam.json 한 장으로 올려 둔다(scripts/notam_scrape.py → 'notam-data'
// 가지). 앱은 그것을 raw.githubusercontent.com(CORS 허용)에서 읽는다 — ATIS 와 같은 길.
//
//  · 누르면 받아서 곧바로 그리고, 다시 누르면 걷는다. 지도는 옮기지 않는다(비행 중).
//  · 이미 끝난 고시보는 거른다. 아직 시작 전(24시간 안)인 것은 점선으로 그린다.
//  · 받은 자료는 기기에 남겨 둔다 — 못 받으면(오프라인) 그것으로 그리고 그렇다고 알린다.
//  · 자료가 오래됐으면(수집이 멈춘 것) 알린다.
//  · 종전처럼 사이트에서 내려받은 KML/GPX 파일로 그리는 길은 '파일로 불러오기' 로 남긴다.
// 시뮬레이터는 보조항법장치(thdenfl-source/Map)가 모아 둔 같은 자료를 읽는다(수집 스크립트 · Actions 는 Map 에 있다)
const NOTAM_RELAY_URL = 'https://raw.githubusercontent.com/thdenfl-source/Map/notam-data/notam.json';
const NOTAM_CACHE_KEY = 'notamRelayCache';
const NOTAM_STALE_MS = 6 * 3600 * 1000;      // 수집은 2시간 간격 — 6시간 넘으면 멈춘 것
const NOTAM_FETCH_MS = 9000;
const NOTAM_MAX_Q_NM = 100;                  // Q줄 반경만 있는 것은 이보다 넓으면 그리지 않는다

let _notamLayers = [];
let _notamActive = false;
let _notamSrc = '';          // 'relay' | 'file'
let _notamLoadSeq = 0;       // 받는 사이에 끄면 늦게 온 답은 버린다
let _notamState = null;      // 창에 적을 것 — { gen, fromCache, err, shown, upcoming, expired, undrawn, total }

function _notamClear() {
  _notamLayers.forEach(l => { try { leafMap.removeLayer(l); } catch(e){ _swallow(e); } });
  _notamLayers = [];
}
function _notamSetActive(on) {
  _notamActive = !!on;
  const b = document.getElementById('notam-btn');
  if (b) { b.classList.toggle('active', _notamActive); b.classList.remove('loading'); }
}

function toggleNotamLayer() {
  if (_notamActive || document.getElementById('notam-btn')?.classList.contains('loading')) {
    _notamLoadSeq++;
    _notamClear();
    _notamSrc = '';
    _notamSetActive(false);
    closeNotamPanel();
    return;
  }
  loadNotamRelay();
}

function openNotamFile() {
  const inp = document.getElementById('notamFileInput');
  if (inp) inp.click();
}

function _notamCacheGet() {
  try {
    const s = lsGet(NOTAM_CACHE_KEY, null);
    if (!s) return null;
    const d = JSON.parse(s);
    return d && Array.isArray(d.notams) ? d : null;
  } catch (e) { _swallow(e); return null; }
}
function _notamCachePut(text) {
  lsSet(NOTAM_CACHE_KEY, text);
}

async function _notamFetch() {
  try {
    const r = await fetchT(NOTAM_RELAY_URL, NOTAM_FETCH_MS, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const text = await r.text();
    const d = JSON.parse(text);
    if (!d || !Array.isArray(d.notams)) throw new Error('자료 형식이 다릅니다');
    return { d, text };
  } catch (e) {
    if (e && e.name === 'AbortError') throw new Error('응답이 없습니다(시간 초과)');
    throw e;
  }
}

// 받아서 그린다. 못 받으면 기기에 남은 마지막 자료로, 그것도 없으면 알린다.
// quiet — 켜 둔 동안 저절로 다시 받을 때(61-admin.js): 창을 새로 열지 않고, 정상이면 알림도 없다
async function loadNotamRelay(quiet) {
  quiet = quiet === true;
  const seq = ++_notamLoadSeq;
  const btn = document.getElementById('notam-btn');
  if (btn) btn.classList.add('loading');
  let data = null, err = null, fromCache = false;
  try {
    const { d, text } = await _notamFetch();
    data = d;
    _notamCachePut(text);
  } catch (e) {
    err = e;
    data = _notamCacheGet();
    fromCache = !!data;
  }
  if (seq !== _notamLoadSeq) return;            // 받는 사이에 껐다
  if (btn) btn.classList.remove('loading');
  if (!data && quiet) { if (typeof _notamBtnMark === 'function') _notamBtnMark(); return; }   // 다시 받기 실패 — 그려 둔 것을 그대로 둔다
  if (!data) {
    _notamState = { err: _notamErrTxt(err), none: true };
    _notamSetActive(false);
    _notamRenderPanel(true);
    uiToast('NOTAM 자료를 받지 못했습니다', 'warn', 3500);
    return;
  }
  _notamSrc = 'relay';
  _notamDraw(data, { fromCache, err: err ? _notamErrTxt(err) : '', quiet });
}

function _notamErrTxt(e) {
  const m = String((e && e.message) || e || '');
  if (/HTTP 404/.test(m)) return '수집 자료가 아직 없습니다(첫 수집 전)';
  if (/Failed to fetch|NetworkError|Load failed|network/i.test(m)) return '인터넷에 닿지 않습니다';
  return m || '알 수 없는 오류';
}

// 고시보의 종류에 따라 색 — 공역 제한(R) · 경고(W) · 공역 구성(A) · 나머지(비행장·항법시설 등)
function _notamColor(q) {
  const c = String(q || '').toUpperCase();
  if (/^QR/.test(c)) return '#ff3b30';
  if (/^QW/.test(c)) return '#ff9800';
  if (/^QA/.test(c)) return '#b388ff';
  return '#ffd54f';
}

// 이름만 적힌 공역(RK R108D 등)은 앱의 공역 자료에서 경계를 찾는다
function _notamAreaShapes(ident) {
  if (typeof AIRSPACE_DB === 'undefined') return [];
  const id = String(ident).toUpperCase();
  return AIRSPACE_DB.filter(a => {
    const first = String(a.name || '').toUpperCase().split(/\s+/)[0];
    return first === id || String(a.id || '').toUpperCase().endsWith('_' + id);
  });
}

// 지금 기준 상태 — 'active' | 'upcoming' | 'expired'
function _notamPhase(n, now) {
  const to = n.to ? Date.parse(n.to) : NaN;
  if (isFinite(to) && to <= now) return 'expired';
  const fr = n.from ? Date.parse(n.from) : NaN;
  if (isFinite(fr) && fr > now) return 'upcoming';
  return 'active';
}

function _notamDur(ms) {
  const m = Math.max(0, Math.round(ms / 60000));
  if (m < 60) return m + '분';
  const h = Math.floor(m / 60);
  if (h < 48) return h + '시간' + (m % 60 && h < 6 ? ' ' + (m % 60) + '분' : '');
  return Math.floor(h / 24) + '일' + (h % 24 ? ' ' + (h % 24) + '시간' : '');
}

function _notamPhaseHtml(n, now) {
  const ph = _notamPhase(n, now);
  const st = n.est ? ' (EST)' : '';
  if (ph === 'upcoming')
    return `<div class="ntm-ph up">예정 · ${_notamDur(Date.parse(n.from) - now)} 뒤 시작 (${_fmtNotamDt(_notamYmd(n.from))})</div>`;
  if (!n.to) return '<div class="ntm-ph on">발효 중 · 종료 없음(PERM)</div>';
  return `<div class="ntm-ph on">발효 중 · ${_notamDur(Date.parse(n.to) - now)} 남음${st}</div>`;
}
// ISO → NOTAM 표기(yymmddhhmm) — 팝업의 시각 형식을 하나로 맞춘다
function _notamYmd(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return '';
  const p = v => String(v).padStart(2, '0');
  return p(d.getUTCFullYear() % 100) + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + p(d.getUTCHours()) + p(d.getUTCMinutes());
}

function _notamDraw(data, meta) {
  _notamClear();
  const now = Date.now();
  const list = Array.isArray(data.notams) ? data.notams : [];
  let shown = 0, upcoming = 0, expired = 0, undrawn = 0;
  const flat = [];                             // 도형 없는 것(FIR 전역 안내 등) — 창에 글로 늘어놓는다
  const popOpts = { maxWidth: 320 };
  list.forEach(n => {
    if (!n || typeof n !== 'object') return;
    const ph = _notamPhase(n, now);
    if (ph === 'expired') { expired++; return; }
    if (ph === 'upcoming') upcoming++;
    const col = _notamColor(n.qcode);
    const base = { color: col, weight: 1.5, opacity: 0.95, fillColor: col, fillOpacity: 0.07 };
    if (ph === 'upcoming') Object.assign(base, { dashArray: '6 5', opacity: 0.7, fillOpacity: 0.03 });
    const title = `${n.no || ''}${n.loc ? ' · ' + n.loc : ''}`;
    const html = _notamPopupHtml(title, n.raw || n.text || '', _notamPhaseHtml(n, now));
    const add = l => { l.bindPopup(html, popOpts); l.addTo(leafMap); l._notam = n.no; _notamLayers.push(l); };
    let drew = 0;
    const ok = p => Array.isArray(p) && p.length && p.every(x => Array.isArray(x) && isFinite(x[0]) && isFinite(x[1]));
    (n.polys || []).forEach(p => { if (ok(p) && p.length >= 3) { add(L.polygon(p, base)); drew++; } });
    (n.circles || []).forEach(c => {
      if (!c || !ok([c.c]) || !(c.r > 0)) return;
      const st = c.exc ? Object.assign({}, base, { color: '#9e9e9e', dashArray: '3 4', fillOpacity: 0 }) : base;
      add(L.circle(c.c, Object.assign({ radius: c.r * NM2M }, st))); drew++;
    });
    (n.lines || []).forEach(p => {
      if (!ok(p) || p.length < 2) return;
      add(L.polyline(p, Object.assign({}, base, { weight: 1, dashArray: '2 4', fill: false }))); drew++;
    });
    if (!drew && n.areas) n.areas.forEach(a => _notamAreaShapes(a).forEach(s => {
      if (s.poly) { add(L.polygon(s.poly, base)); drew++; }
      else if (s.circle) { add(L.circle(s.circle.c, Object.assign({ radius: s.circle.r * NM2M }, base))); drew++; }
    }));
    if (!drew && ok([n.center]) && n.radiusNm > 0 && n.radiusNm <= NOTAM_MAX_Q_NM) {
      add(L.circle(n.center, Object.assign({ radius: n.radiusNm * NM2M }, base))); drew++;
    }
    if (drew) shown++;
    else { undrawn++; if (!/^QKKKK/i.test(n.qcode || '')) flat.push(n); }
  });
  const gen = Date.parse(data.generated || '');
  _notamState = { gen, fromCache: !!meta.fromCache, err: meta.err || '', shown, upcoming, expired, undrawn,
                  total: list.length - expired, file: !!meta.file, name: meta.name || '', flat };
  _notamSetActive(true);
  _notamRenderPanel(!meta.quiet);
  if (typeof _notamBtnMark === 'function') _notamBtnMark();      // 오래됨 · 기기 자료 표시(61-admin.js)
  // 알림 — 오래됐거나 마지막 자료로 그렸으면 경고로
  const age = isFinite(gen) ? now - gen : NaN;
  if (meta.quiet && !meta.fromCache && !(isFinite(age) && age > NOTAM_STALE_MS)) return;
  if (meta.fromCache) uiToast(`오프라인 — 기기에 남은 NOTAM(${isFinite(age) ? _notamDur(age) + ' 전' : '시각 모름'})으로 그렸습니다`, 'warn', 4500);
  else if (isFinite(age) && age > NOTAM_STALE_MS) uiToast(`NOTAM 자료가 ${_notamDur(age)} 전 것입니다 — 수집이 멈췄을 수 있습니다`, 'warn', 4500);
  else uiToast(`NOTAM ${shown}건 표시${upcoming ? ` (예정 ${upcoming})` : ''}`);
}

// ── NOTAM 창 — 받은 시각 · 건수 · 새로 받기 · 파일로 불러오기 · 끄기 ──
function _notamRenderPanel(open) {
  const p = document.getElementById('notam-panel');
  if (!p) return;
  const s = _notamState || {};
  const now = Date.now();
  let h = '<div class="ntm-hdr">NOTAM — 국내 유효 고시보</div>';
  if (s.none) {
    h += `<div class="ntm-warn">자료를 받지 못했습니다<br><small>${escHtml(s.err || '')}</small></div>`;
    h += '<div class="ntm-dim">기기에 남은 자료도 없습니다. 사이트에서 내려받은 KML/GPX 파일로 그릴 수 있습니다.</div>';
  } else if (s.file) {
    h += `<div class="ntm-row">파일: <b>${escHtml(s.name || '')}</b> · ${s.shown}개 도형</div>`;
    h += '<div class="ntm-dim">파일 자료는 기간을 거르지 않습니다 — 내려받은 시점의 것입니다.</div>';
  } else {
    const age = isFinite(s.gen) ? now - s.gen : NaN;
    const stale = isFinite(age) && age > NOTAM_STALE_MS;
    const at = isFinite(s.gen) ? new Date(s.gen).toISOString().slice(5, 16).replace('T', ' ') + 'Z' : '모름';
    h += `<div class="ntm-row">수집 <b>${at}</b> <span class="${stale ? 'ntm-bad' : 'ntm-ok'}">(${isFinite(age) ? _notamDur(age) + ' 전' : '?'})</span></div>`;
    if (s.fromCache) h += `<div class="ntm-warn">오프라인 — 기기에 남은 마지막 자료입니다<br><small>${escHtml(s.err || '')}</small></div>`;
    else if (stale) h += '<div class="ntm-warn">자료가 오래됐습니다 — 수집이 멈췄을 수 있습니다. 비행 전 AIM 에서 확인하십시오.</div>';
    h += `<div class="ntm-row">지도 표시 <b>${s.shown}</b>건` +
         (s.upcoming ? ` · <span class="ntm-up">예정 ${s.upcoming}</span>` : '') + '</div>';
    h += `<div class="ntm-dim">유효 ${s.total}건 중 도형 없음 ${s.undrawn}건(체크리스트 · FIR 전역 등)` +
         (s.expired ? ` · 기간 지나 거름 ${s.expired}건` : '') + '</div>';
    if (s.flat && s.flat.length) {
      h += `<details class="ntm-more"><summary>지도에 없는 고시보 ${s.flat.length}건 (FIR 전역 안내 등)</summary>` +
           s.flat.map((n, i) => `<div class="ntm-li" onclick="_notamShowFlat(${i})"><b>${escHtml(n.no || '')}</b> ` +
             `${escHtml(String(n.text || '').replace(/\s+/g, ' ').slice(0, 90))}</div>`).join('') + '</details>';
    }
    h += '<div class="ntm-legend"><span style="color:#ff3b30">■</span>공역 제한 <span style="color:#ff9800">■</span>경고 ' +
         '<span style="color:#b388ff">■</span>공역·항로 <span style="color:#ffd54f">■</span>비행장·시설 <span class="ntm-dash">┅</span>예정</div>';
  }
  h += '<div class="ntm-btns">' +
       '<button type="button" onclick="loadNotamRelay()">새로 받기</button>' +
       '<button type="button" onclick="openNotamFile()">파일로 불러오기</button>' +
       (_notamActive ? '<button type="button" onclick="toggleNotamLayer()">끄기</button>' : '') +
       '<button type="button" onclick="closeNotamPanel()">닫기</button></div>';
  h += '<div class="ntm-dim">참고용입니다. 비행 전에는 AIM Korea 의 최신 NOTAM 을 확인하십시오.</div>';
  p.innerHTML = h;
  if (open && !p.classList.contains('open')) {
    p.classList.add('open');
  } else if (p.classList.contains('open')) {
    /* 시뮬레이터 지도 — 창은 오른쪽 위에 고정(CSS) */
  }
}
function _notamShowFlat(i) {
  const n = _notamState && _notamState.flat && _notamState.flat[i];
  if (n) uiAlert(`${n.no || ''}${n.loc ? ' · ' + n.loc : ''}\n\n${n.raw || n.text || ''}`);
}
function closeNotamPanel() {
  const p = document.getElementById('notam-panel');
  if (!p || !p.classList.contains('open')) return;
  p.classList.remove('open');
  // 창을 닫아도 레이어가 켜져 있으면 단추는 켜진 채로
  _notamSetActive(_notamActive);
}

function loadNotamFile(input) {
  const file = input.files[0];
  input.value = '';
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const g = gpxKmlParse(e.target.result);     // GPX · KML 읽기는 한 곳(28-debrief.js · 단순화 3)
      _notamLoadSeq++;
      _notamClear();
      const popupOpts = { maxWidth: 320 };
      const add = (layer, f) => { layer.bindPopup(_notamPopupHtml(f.name, f.desc), popupOpts).addTo(leafMap); _notamLayers.push(layer); };
      g.wpts.forEach(f => {
        add(L.circleMarker([f.lat, f.lon], { radius: 6, color: '#ff9800', fillColor: '#ff9800', fillOpacity: 0.8, weight: 2 }), f);
        // 폴리곤/다각형 영역 (텍스트 좌표열 파싱) — 없으면 반경 원
        const notamText = f.name + '\n' + (f.desc || '');
        const polyCoords = _extractNotamPolygon(notamText);
        const radiusM = polyCoords ? 0 : _extractNotamRadius(notamText);
        if (polyCoords) add(L.polygon(polyCoords, { color: '#ff0000', weight: 0.5, opacity: 1, fill: false }), f);
        else if (radiusM) add(L.circle([f.lat, f.lon], { radius: radiusM, color: '#ff0000', weight: 0.5, opacity: 1, fill: false }), f);
      });
      g.lines.forEach(f => { if (f.pts.length > 1) add(L.polyline(f.pts.map(p => [p.lat, p.lon]), { color: '#ff0000', weight: 0.5, opacity: 1 }), f); });
      g.polys.forEach(f => add(L.polygon(f.coords, { color: '#ff0000', weight: 0.5, fill: false }), f));
      if (_notamLayers.length === 0) {
        _notamSetActive(false);
        uiAlert('표시할 지형지물이 없습니다.\n\n파일에 좌표가 있는 GPX wpt · trk · rte 나 KML Placemark(위치 · 도형)가 없습니다.\nNOTAM 좌표 정보가 포함된 KML 파일을 사용해 주세요.');
        return;
      }
      _notamSrc = 'file';
      _notamState = { file: true, name: file.name, shown: _notamLayers.length };
      _notamSetActive(true);
      _notamRenderPanel(false);
      const group = L.featureGroup(_notamLayers);
      leafMap.fitBounds(group.getBounds().pad(0.1));
    } catch(err) {
      uiAlert('파일 파싱 오류: ' + err.message);
    }
  };
  reader.readAsText(file);
}

// ── NOTAM 텍스트 좌표 파싱 ───────────────────────────────
// DMS 좌표 한 토큰을 십진도로 변환
// 지원: 3700N / 12700E / 370000N / 1270000E / N3700 / E12700 / N370000 / E1270000
function _parseDms(s) {
  s = s.trim().toUpperCase().replace(/\s/g,'');
  let m;
  // 접미사형: digits + 반구
  m = s.match(/^(\d{4,7})([NS])$/);
  if (m) {
    const d = m[1];
    const [deg, min, sec] = d.length >= 6
      ? [+d.slice(0,2), +d.slice(2,4), +d.slice(4,6)]
      : [+d.slice(0,2), +d.slice(2,4), 0];
    const v = deg + min/60 + sec/3600;
    return m[2]==='N' ? v : -v;
  }
  m = s.match(/^(\d{5,8})([EW])$/);
  if (m) {
    const d = m[1];
    const [deg, min, sec] = d.length >= 7
      ? [+d.slice(0,3), +d.slice(3,5), +d.slice(5,7)]
      : [+d.slice(0,3), +d.slice(3,5), 0];
    const v = deg + min/60 + sec/3600;
    return m[2]==='E' ? v : -v;
  }
  // 접두사형: 반구 + digits
  m = s.match(/^([NS])(\d{4,7})$/);
  if (m) {
    const d = m[2];
    const [deg, min, sec] = d.length >= 6
      ? [+d.slice(0,2), +d.slice(2,4), +d.slice(4,6)]
      : [+d.slice(0,2), +d.slice(2,4), 0];
    const v = deg + min/60 + sec/3600;
    return m[1]==='N' ? v : -v;
  }
  m = s.match(/^([EW])(\d{5,8})$/);
  if (m) {
    const d = m[2];
    const [deg, min, sec] = d.length >= 7
      ? [+d.slice(0,3), +d.slice(3,5), +d.slice(5,7)]
      : [+d.slice(0,3), +d.slice(3,5), 0];
    const v = deg + min/60 + sec/3600;
    return m[1]==='E' ? v : -v;
  }
  return null;
}

// NOTAM 설명 텍스트에서 위경도 쌍 목록을 추출 → 3점 이상이면 폴리곤 반환
// 한국 NOTAM E) 항목 형식 예:
//   370000N 1270000E - 370000N 1273000E - 373000N 1273000E - ...
//   N3700 E12700 TO N3730 E12730
function _extractNotamPolygon(text) {
  if (!text) return null;
  const t = text.toUpperCase();
  const pairs = [];

  // 접미사형: DDMM(SS)N DDDMM(SS)E (공백 0~3개로 분리)
  const re1 = /(\d{4,7}[NS])[\s]{0,3}(\d{5,8}[EW])/g;
  let m;
  while ((m = re1.exec(t)) !== null) {
    const lat = _parseDms(m[1]), lon = _parseDms(m[2]);
    if (lat !== null && lon !== null) pairs.push([lat, lon]);
  }

  // 접두사형: N/SDDMM(SS) E/WDDDMM(SS)
  if (pairs.length === 0) {
    const re2 = /([NS]\d{4,7})[\s]{1,3}([EW]\d{5,8})/g;
    while ((m = re2.exec(t)) !== null) {
      const lat = _parseDms(m[1]), lon = _parseDms(m[2]);
      if (lat !== null && lon !== null) pairs.push([lat, lon]);
    }
  }

  if (pairs.length < 3) return null;

  // 첫 점과 마지막 점이 같으면(닫힌 링) 마지막 제거
  const [f, l] = [pairs[0], pairs[pairs.length-1]];
  if (Math.abs(f[0]-l[0]) < 0.0001 && Math.abs(f[1]-l[1]) < 0.0001) pairs.pop();

  return pairs.length >= 3 ? pairs : null;
}

// NOTAM 텍스트에서 반경(미터) 추출
// 우선순위: ① Q라인 좌표+반경 필드(가장 권위 있음) → ② 본문 자유 텍스트 패턴
function _extractNotamRadius(text) {
  if (!text) return null;
  const t = text.toUpperCase();

  // ① Q라인 마지막 필드: <lat><lon><radius>
  //    좌표 = DDMM[N/S]DDDMM[E/W] (초 단위 없음), 반경 = 3자리 NM
  const qm = t.match(/Q\)[^\n]*?(\d{4}[NS]\d{5}[EW])(\d{3})\b/);
  if (qm) {
    const r = parseInt(qm[2], 10);
    if (r > 0 && r < 1000) return r * NM2M;   // 999NM 미만이면 유효
  }

  // ② 본문 자유 텍스트 — NM 단위
  const num = '(\\d+(?:\\.\\d+)?)';
  const nmPats = [
    new RegExp(`RADIUS\\s+OF\\s+${num}\\s*NM`),
    new RegExp(`RADIUS[:\\s]+${num}\\s*NM`),
    new RegExp(`${num}\\s*NM\\s+RADIUS`),
    new RegExp(`WITHIN\\s+(?:A\\s+)?${num}\\s*NM`),
    new RegExp(`${num}\\s*NM\\s+(?:OF|FROM)\\b`),
    new RegExp(`CIRCLE[^,\\n]*?${num}\\s*NM`),
    new RegExp(`반경\\s*${num}\\s*(?:NM|해리)`),
  ];
  for (const p of nmPats) {
    const m = t.match(p);
    if (m) return parseFloat(m[1]) * NM2M;
  }

  // ③ 미터/킬로미터 단위 (드물지만 일부 NOTAM 사용)
  let m = t.match(new RegExp(`RADIUS[:\\s]+${num}\\s*KM`)) || t.match(new RegExp(`${num}\\s*KM\\s+RADIUS`));
  if (m) return parseFloat(m[1]) * 1000;
  m = t.match(new RegExp(`RADIUS[:\\s]+${num}\\s*M\\b`)) || t.match(new RegExp(`반경\\s*${num}\\s*(?:M|미터)\\b`));
  if (m) return parseFloat(m[1]);

  return null;
}

// NOTAM 팝업 HTML 생성
function _notamPopupHtml(name, desc, statusHtml) {
  const raw = (desc || '').trim();
  const interp = _interpretNotam(raw || name || '');
  let html = '<div class="ntm-pop" style="max-height:220px;overflow-y:auto;font-size:11px;line-height:1.5">';
  if (name) html += `<div style="font-weight:bold;color:#ffcc00;margin-bottom:4px">${escHtml(name)}</div>`;
  if (statusHtml) html += statusHtml;
  if (interp) {
    html += `<div style="background:rgba(0,60,120,0.7);border-radius:4px;padding:4px 6px;color:#a8d8ff;margin-bottom:5px">${interp.replace(/\n/g,'<br>')}</div>`;
  }
  if (raw) {
    html += `<div style="color:#ccc;white-space:pre-wrap;font-size:10px">${escHtml(raw)}</div>`;
  }
  html += '</div>';
  return html;
}


// NOTAM 텍스트 자동 해석
function _interpretNotam(text) {
  if (!text) return '';
  const lines = [];
  // Q라인 파싱
  const qm = text.match(/Q\)\s*([^\n\r]+)/);
  if (qm) {
    const parts = qm[1].split('/');
    if (parts.length >= 2) {
      const subj = _notamSubject(parts[1] || '');
      if (subj) lines.push('종류: ' + subj);
    }
    if (parts.length >= 3) {
      const tr = { 'IV':'IFR+VFR', 'I':'IFR만', 'V':'VFR만', 'K':'체크리스트' };
      const tv = tr[(parts[2]||'').trim()];
      if (tv) lines.push('해당: ' + tv);
    }
    // 고도 범위 (하한/상한 FL — Q라인 6·7번째 필드)
    if (parts.length >= 7) {
      const lo = (parts[5]||'').trim(), hi = (parts[6]||'').trim();
      if (/^\d{3}$/.test(lo) && /^\d{3}$/.test(hi)) {
        const fl = v => v === '000' ? 'GND/SFC' : 'FL' + v;
        lines.push(`고도: ${fl(lo)} – ${hi==='999'?'무제한':fl(hi)}`);
      }
    }
  }
  // 시작/종료
  const bm = text.match(/B\)\s*(\d{10})/);
  const cm = text.match(/C\)\s*(\d{10}|PERM)/i);
  if (bm) lines.push('시작: ' + _fmtNotamDt(bm[1]));
  if (cm) lines.push('종료: ' + (cm[1].toUpperCase()==='PERM'?'영구':_fmtNotamDt(cm[1])));
  // E라인 (본문)
  const em = text.match(/E\)\s*([\s\S]+?)(?=\r?\n[A-Z]\)|$)/);
  if (em) {
    const body = em[1].trim();
    if (body) lines.push('내용: ' + body.substring(0, 300) + (body.length > 300 ? '…' : ''));
  }
  // 반경 정보 표시
  const rm = _extractNotamRadius(text);
  if (rm) lines.push(`반경: ${(rm/NM2M).toFixed(1)} NM (${Math.round(rm)} m)`);
  return lines.join('\n');
}

function _notamSubject(code) {
  const c = code.toUpperCase();
  const map = [
    ['QRTCA','임시비행제한구역(TFR)'], ['QRDCA','위험구역(D)'], ['QRPCA','금지구역(P)'],
    ['QRACA','제한구역(R)'], ['QWWXX','경고'], ['QLCAS','착륙구역 폐쇄'],
    ['QFAXX','공항 운영정보'], ['QNVAS','항법장비 운용 중단'],
    ['QOBCE','장애물 신설'], ['QOBCL','조명 장애물'],
    ['QPICH','PIC 주의'], ['QSPAH','공역 변경'],
  ];
  for (const [k, v] of map) if (c.includes(k)) return v;
  return code;
}

function _fmtNotamDt(s) {
  if (!s || s.length < 10) return s;
  return `20${s.slice(0,2)}-${s.slice(2,4)}-${s.slice(4,6)} ${s.slice(6,8)}:${s.slice(8,10)}Z`;
}

// ══════════════════════════════════════════════════════════════
//  주소 · 지명 검색 (지도 ＋ 메뉴)
//  찾은 자리를 그대로 웨이포인트로 넣는다.
//  자료는 OpenStreetMap Nominatim — 사용자가 검색을 누를 때만 한 번 부른다
//  (자동 완성처럼 글자마다 부르지 않는다). 같은 말은 다시 묻지 않게 담아 둔다.
//  ※ 항법용 자료가 아니다. 안내 문구를 패널에 함께 적어 둔다.
// ══════════════════════════════════════════════════════════════
const GEO_URL = 'https://nominatim.openstreetmap.org/search';
const _geoCache = new Map();

// "37.5665, 126.978" 처럼 좌표를 그대로 넣은 경우 — 검색 없이 그 자리로 간다
function geoParseLatLon(q) {
  const m = String(q || '').trim()
    .match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = parseFloat(m[1]), lon = parseFloat(m[2]);
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return null;
  return { name: `${lat.toFixed(4)}, ${lon.toFixed(4)}`, detail: '좌표 입력', lat, lon };
}

// 검색 한 번. 결과는 [{name, detail, lat, lon}] 로 다듬어 돌려준다.
async function geoSearch(q) {
  const key = String(q || '').trim();
  if (!key) return [];
  const direct = geoParseLatLon(key);
  if (direct) return [direct];
  if (_geoCache.has(key)) return _geoCache.get(key);
  const url = `${GEO_URL}?format=jsonv2&limit=8&accept-language=ko&q=${encodeURIComponent(key)}`;
  const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const raw = await res.json();
  const list = (Array.isArray(raw) ? raw : []).map(r => {
    const full = String(r.display_name || '');
    return { name: (r.name && r.name.trim()) || full.split(',')[0] || full,
             detail: full, lat: parseFloat(r.lat), lon: parseFloat(r.lon) };
  }).filter(x => Number.isFinite(x.lat) && Number.isFinite(x.lon));
  _geoCache.set(key, list);
  return list;
}

let _geoResults = [];
function openGeoSearch() {
  const p = document.getElementById('geo-panel');
  if (!p) return;
  p.classList.add('open');
  const q = document.getElementById('geo-q');
  if (q) { try { q.focus(); q.select(); } catch (e) { _swallow(e); } }
}
function closeGeoSearch() {
  const p = document.getElementById('geo-panel');
  if (p) p.classList.remove('open');
}
function _geoMsg(txt, col) {
  const el = document.getElementById('geo-list');
  if (el) el.innerHTML = `<div id="geo-msg" style="color:${col || '#8a97a5'};">${txt}</div>`;
}
function _geoRender() {
  const el = document.getElementById('geo-list');
  if (!el) return;
  if (!_geoResults.length) { _geoMsg('찾은 곳이 없습니다. 다른 말로 찾아보십시오.'); return; }
  el.innerHTML = _geoResults.map((r, i) =>
    `<div class="geo-item" data-act="geoPick" data-arg='[${i}]'>` +
    `<b>${escHtml(r.name)}</b><span>${escHtml(r.detail)}</span>` +
    `<span style="color:#4a7a8a;">${r.lat.toFixed(4)}, ${r.lon.toFixed(4)}</span></div>`).join('');
}
async function runGeoSearch() {
  const q = (document.getElementById('geo-q') || {}).value || '';
  if (!q.trim()) { _geoMsg('찾을 주소나 지명을 넣으십시오.'); return; }
  _geoMsg('찾는 중…');
  try {
    _geoResults = await geoSearch(q);
    _geoRender();
  } catch (e) {
    _geoResults = [];
    _geoMsg('찾지 못했습니다 — 연결을 확인하십시오(오프라인에서는 검색이 안 됩니다).', '#ff8877');
  }
}
// 결과를 고르면 그 자리에 웨이포인트를 넣고 지도를 옮긴다
function geoPick(i) {
  const r = _geoResults[i];
  if (!r) return;
  const n = S.wps.filter(w => /^AD\d*$/.test(w.ident)).length + 1;
  pushWP({ ident: 'AD' + n, name: r.name, lat: r.lat, lon: r.lon });
  try { leafMap.setView([r.lat, r.lon], Math.max(leafMap.getZoom(), 12)); } catch (e) { _swallow(e); }
  closeGeoSearch();
  const btn = document.getElementById('pp-btn');
  if (btn) {
    btn.style.background = 'rgba(0,50,10,0.95)'; btn.style.borderColor = '#00ff88'; btn.style.color = '#00ff88';
    setTimeout(() => { btn.style.background = ''; btn.style.borderColor = ''; btn.style.color = ''; }, 700);
  }
}
// 입력창에서 엔터로도 찾는다
(function initGeoSearch() {
  const q = document.getElementById('geo-q');
  if (!q) return;
  q.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); runGeoSearch(); }
  });
})();
