'use strict';
// ─────────────────────────────────────────────────────────────
// 09m-cdu-fpl.js — CDU(GTC) 실기 메뉴 4 — Flight Plan · PROC · Waypoint Info(사용자 자료 'KUH-1CG CDU 전체 메뉴 및 계층 트리' · FLM 7.15)
//   ① Waypoint Options(지점 카드) — Insert Before · After · Along Track Waypoint(±NM) · Fly Over · Load Airway · Remove WPT(s)
//   ② FPL Options — Rename · Store · Flight Plan Catalog(99 · .fpl 내보내기) · Insert Closest Point of FPL · APPR WPT TEMP COMP · Standby 보기
//   ③ PROC — Show Chart(저장된 차트에서 그 절차를 찾아 연다) · Show on Map · Activate(접근 첫 지점으로)
//   ④ Airport — 하위 탭 Info · Weather(METAR) · Charts · Proc · NOTAMs(받아 둔 것)
//   ⑤ User WPT — LAT/LON · RAD/DIS · RAD/RAD · P.POS 로 만들기(최대 1000 · Track & Point 'USER WPT' 폴더) · D→ · FPL · 지우기
//   06-nav 의 걸이: fpMode · fpWptCards · fpRowId · fplName · fpIfrBtns / 55b: fpxOptBtns / 09i: afldTabs · afldTab
//   09l 다음 · 55b · 06 의 함수는 함수 안(단추 · 그리기)에서만 부른다
// ─────────────────────────────────────────────────────────────
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const _fpRe = () => { try { fpRender(); } catch (e) { _swallow(e); } };
  const _fpMsg = (t, k = 'info') => { try { uiToast(t, k, 2500); } catch (e) { _swallow(e); } };
  const _wpLite = w => ({ ident: w.ident, lat: +w.lat, lon: +w.lon, ...(w.phase ? { phase: w.phase } : {}), ...(w.navaid ? { navaid: w.navaid } : {}),
    ...(Number.isFinite(w.vnavAlt) ? { vnavAlt: w.vnavAlt, vnavCon: w.vnavCon || 'AT' } : {}), ...(w.flyOver ? { flyOver: true } : {}) });
  const _full = n => { if (S.wps.length + n > FPL_MAX) { _fpMsg('Flight plan is full. Remove unnecessary Waypoints', 'warn'); return true; } return false; };
  const _B = (l, a, arg, on, sub, wide) => _fpxB(l, a, arg === undefined ? undefined : JSON.stringify(arg), on, sub, wide);

  // ── ① Waypoint Options ──
  function gtWptIns(i, after) { fpInsAt = after ? (i + 1 < S.wps.length ? i + 1 : -1) : i; fpMode = 'ADD'; fpInputBuf = ''; fpRender(); }
  function gtWptFlyOver(i) { const w = S.wps[i]; if (!w) return; w.flyOver = !w.flyOver; if (!w.flyOver) delete w.flyOver; _fplPersist(); updateWpMarkers(); _fpRe(); }
  function gtWptAirway(i) {
    const w = S.wps[i]; if (!w) return;
    fpInsAt = i + 1 < S.wps.length ? i + 1 : -1;
    fpIfrPhase = 'enr'; fpMode = 'IFR'; fpRender();
    // 그 지점이 든 항로를 골라 들어가는 픽스로
    const awy = Object.keys(IFR_AIRWAYS).find(k => (IFR_AIRWAYS[k] || []).includes(w.ident));
    const sel = document.getElementById('enr-airway');
    if (awy && sel) { sel.value = awy; loadAirwayFixes(); const en = document.getElementById('enr-entry'); if (en) en.value = w.ident; }
    _fpMsg(awy ? `${awy} — ${w.ident} 에서 들어갑니다 · Exit Fix 를 고르고 ＋ ADD` : `${w.ident} 이(가) 든 항로가 없습니다 — 항로를 고르세요`, awy ? 'info' : 'warn');
  }
  // Along Track — 그 지점에서 앞(−) · 뒤(+) 로 경로를 따라 몇 NM
  const _atk = { i: 0, nm: 5 };
  function gtAtkOpen(i) { _atk.i = i; fpMode = 'GATK'; fpRender(); }
  function gtAtkAdj(d) { _atk.nm = Math.round(clamp(_atk.nm + d, -99.9, 99.9) * 10) / 10; if (_atk.nm === 0) _atk.nm = d > 0 ? 0.1 : -0.1; fpRender(); }
  function _atkPoint() {
    const i = _atk.i, w = S.wps[i]; if (!w) return null;
    const nm = _atk.nm, prev = i > 0 ? S.wps[i - 1] : S, next = S.wps[i + 1];
    let brg;
    if (nm < 0) brg = bearing(w.lat, w.lon, prev.lat, prev.lon);
    else brg = next ? bearing(w.lat, w.lon, next.lat, next.lon) : bearing(prev.lat, prev.lon, w.lat, w.lon);
    const leg = nm < 0 ? distance(w.lat, w.lon, prev.lat, prev.lon) : next ? distance(w.lat, w.lon, next.lat, next.lon) : Infinity;
    const d = Math.min(Math.abs(nm), Math.max(0.1, leg - 0.1));
    const [lat, lon] = destPoint(w.lat, w.lon, brg, d);
    return { ident: `${String(w.ident || 'WPT').slice(0, 5)}${nm < 0 ? '-' : '+'}${d < 10 ? d.toFixed(1).replace(/\.0$/, '') : Math.round(d)}`, lat: +lat.toFixed(6), lon: +lon.toFixed(6), at: nm < 0 ? i : i + 1, d, cut: d < Math.abs(nm) };
  }
  function gtAtkGo() {
    const p = _atkPoint(); if (!p || _full(1)) return;
    _fpxEdit(() => S.wps.splice(p.at, 0, { ident: p.ident, lat: p.lat, lon: p.lon, atk: true }));
    _fpMsg(`ALONG TRACK ${p.ident} 넣음${p.cut ? ' (레그 길이까지)' : ''}`, 'ok'); fpGo('LIST');
  }
  function _renderAtk(area, title, footer) {
    const w = S.wps[_atk.i]; if (!w) { fpGo('LIST'); return; }
    const p = _atkPoint();
    title.textContent = 'ALONG TRACK WAYPOINT';
    area.innerHTML = `<div class="fp-panel-border" style="padding:8px;">` +
      `<div style="color:#9fb4c8;font-size:10px;">기준 지점 <b style="color:#fff;font-size:14px;">${escHtml(w.ident || 'WPT')}</b> — − 는 앞 레그(오는 쪽) · + 는 다음 레그(가는 쪽)</div>` +
      `<div style="text-align:center;font-size:26px;font-weight:bold;color:#00e5ff;margin:10px 0;">${_atk.nm > 0 ? '+' : ''}${_atk.nm.toFixed(1)} NM</div>` +
      `<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:4px;">${[-5, -1, -0.1, 0.1, 1, 5].map(d => _B((d > 0 ? '+' : '') + d, 'gtAtkAdj', [d])).join('')}</div>` +
      `<div style="color:#cfe6f5;font-size:11px;margin-top:8px;">새 지점 <b style="color:#c8ff00;">${p ? escHtml(p.ident) : '—'}</b>${p ? ` · ${decToDMS(p.lat, true)} ${decToDMS(p.lon, false)}` : ''}${p && p.cut ? ' <span style="color:#ffb000;">(레그보다 길어 레그 끝 0.1NM 앞까지)</span>' : ''}</div>` +
      `<div style="margin-top:8px;">${_B('Insert Along Track WPT', 'gtAtkGo', undefined, true, '', true)}</div></div>`;
    footer.innerHTML = _fpxFoot();
  }
  // Remove WPT(s) — i 부터 j 까지
  const _rmv = { i: 0, j: 0 };
  function gtRmvOpen(i) { _rmv.i = i; _rmv.j = i; fpMode = 'GRMV'; fpRender(); }
  function gtRmvTo(j) { _rmv.j = clamp(j, _rmv.i, S.wps.length - 1); fpRender(); }
  function gtRmvGo() {
    const n = _rmv.j - _rmv.i + 1; if (n < 1) return;
    _fpxEdit(() => S.wps.splice(_rmv.i, n));
    _fpMsg(`${n} WPT 지움`, 'ok'); fpGo('LIST');
  }
  function _renderRmv(area, title, footer) {
    title.textContent = 'REMOVE WAYPOINT(S)';
    const rows = S.wps.map((w, k) => k < _rmv.i ? '' : `<div ${act('gtRmvTo', k)} style="padding:5px 8px;margin-top:3px;border-radius:4px;cursor:pointer;border:1px solid ${k <= _rmv.j ? '#ff5050' : '#2a3a4a'};background:${k <= _rmv.j ? '#2a0c0c' : '#0a1218'};color:${k <= _rmv.j ? '#ffb0b0' : '#cfe6f5'};font-size:12px;">${k + 1}. ${escHtml(w.ident || 'WPT')}${k === S.awp ? ' <small style="color:#ff40ff;">ACTIVE</small>' : ''}</div>`).join('');
    area.innerHTML = `<div class="fp-panel-border" style="padding:8px;overflow-y:auto;"><div style="color:#9fb4c8;font-size:10px;">어디까지 지울지 누르세요(붉은 줄을 지웁니다)</div>${rows}` +
      `<div style="margin-top:8px;">${_B(`Remove ${_rmv.j - _rmv.i + 1} WPT(s)`, 'gtRmvGo', undefined, false, '', true)}</div></div>`;
    footer.innerHTML = _fpxFoot();
  }

  // ── ② FPL Options — 이름 · 카탈로그 · 가장 가까운 점 · TEMP COMP · Standby ──
  let _fplName = lsGet('gtcFplName', '') || '';
  const GT3_CAT_MAX = 99;
  let _cat = lsJson('gtcFplCat', []); if (!Array.isArray(_cat)) _cat = [];
  const _catSave = () => lsSetJson('gtcFplCat', _cat);
  const _autoName = (L = S.wps) => L.length >= 2 ? `${L[0].ident}-${L[L.length - 1].ident}` : (L[0] ? String(L[0].ident) : 'FPL');
  async function gtFplRename() {
    const v = await uiPrompt('Flight Plan 이름', _fplName || _autoName());
    if (v == null) return;
    _fplName = String(v).trim().slice(0, 24); lsSet('gtcFplName', _fplName); _fpRe();
  }
  function gtFplStore() {
    if (!S.wps.length) { _fpMsg('저장할 비행계획이 없습니다', 'warn'); return; }
    const name = _fplName || _autoName(), i = _cat.findIndex(c => c.name === name);
    if (i < 0 && _cat.length >= GT3_CAT_MAX) { _fpMsg(`Catalog 가 가득 찼습니다(${GT3_CAT_MAX}) — 지우고 저장하세요`, 'warn'); return; }
    const e = { name, wps: S.wps.map(_wpLite), at: Date.now() };
    if (i >= 0) _cat[i] = e; else _cat.push(e);
    _catSave(); _fpMsg(`STORED — ${name} (${e.wps.length} WPT)`, 'ok'); _fpRe();
  }
  function gtCatOpen() { fpMode = 'GCAT'; fpRender(); }
  async function gtCatAct(i, what) {
    const c = _cat[i]; if (!c) return;
    const copy = () => c.wps.map(w => ({ ...w }));
    if (what === 'ACT') {
      if (S.wps.length && !await uiConfirm(`활성 비행계획을 '${c.name}' 으로 바꿀까요?`, { okText: '바꾸기', cancelText: '취소' })) return;
      S.wps = copy(); S.awp = -1; S.fwp = -1; S.dtoLive = false; _fplName = c.name; lsSet('gtcFplName', _fplName);
      if (S.wps.length) selectWP(0); else { updateWpMarkers(); updateNav(); }
      _fplPersist(); _fpMsg(`ACTIVATED — ${c.name}`, 'ok'); fpGo('LIST'); return;
    }
    if (what === 'STBY') { fpx.stby = copy(); _fpxSave(); _fpMsg(`STANDBY ← ${c.name}`, 'ok'); }
    else if (what === 'FPL') {
      const x = `<?xml version="1.0" encoding="utf-8"?>\n<flight-plan xmlns="http://www8.garmin.com/xmlschemas/FlightPlan/v1">\n  <created>${new Date(c.at || Date.now()).toISOString().slice(0, 19)}Z</created>\n  <waypoint-table>\n` +
        c.wps.map(w => `    <waypoint><identifier>${escHtml(w.ident)}</identifier><type>USER WAYPOINT</type><country-code></country-code><lat>${(+w.lat).toFixed(6)}</lat><lon>${(+w.lon).toFixed(6)}</lon><comment></comment></waypoint>`).join('\n') +
        `\n  </waypoint-table>\n  <route>\n    <route-name>${escHtml(c.name)}</route-name>\n    <flight-plan-index>${i + 1}</flight-plan-index>\n` +
        c.wps.map(w => `    <route-point><waypoint-identifier>${escHtml(w.ident)}</waypoint-identifier><waypoint-type>USER WAYPOINT</waypoint-type><waypoint-country-code></waypoint-country-code></route-point>`).join('\n') +
        `\n  </route>\n</flight-plan>\n`;
      appDownload(`${String(c.name).replace(/[^\w.-]+/g, '_')}.fpl`, x, 'application/xml');
    } else if (what === 'DEL') {
      if (!await uiConfirm(`'${c.name}' 을 Catalog 에서 지울까요?`, { okText: '지우기', cancelText: '취소' })) return;
      _cat.splice(i, 1); _catSave();
    }
    _fpRe();
  }
  function _renderCat(area, title, footer) {
    title.textContent = `FLIGHT PLAN CATALOG ${_cat.length}/${GT3_CAT_MAX}`;
    const rows = _cat.map((c, i) => `<div style="border:1px solid #2a3a4a;border-radius:5px;padding:5px 6px;margin-top:4px;background:#0a1218;">` +
      `<div style="display:flex;justify-content:space-between;color:#fff;font-size:12px;font-weight:bold;"><span>${i + 1}. ${escHtml(c.name)}</span><span style="color:#6a8494;font-size:10px;">${c.wps.length} WPT</span></div>` +
      `<div style="color:#8fb8bf;font-size:9px;margin:2px 0 4px;">${escHtml(c.wps.slice(0, 8).map(w => w.ident).join(' · '))}${c.wps.length > 8 ? ' …' : ''}</div>` +
      `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:3px;">${_B('Activate', 'gtCatAct', [i, 'ACT'])}${_B('Standby', 'gtCatAct', [i, 'STBY'])}${_B('.fpl', 'gtCatAct', [i, 'FPL'])}${_B('Delete', 'gtCatAct', [i, 'DEL'])}</div></div>`).join('');
    area.innerHTML = `<div class="fp-panel-border" style="padding:8px;overflow-y:auto;">` +
      `<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">${_B('Store Active FPL', 'gtFplStore', undefined, false, _fplName || _autoName())}${_B('Rename', 'gtFplRename', undefined, false, '활성 계획 이름')}</div>` +
      (rows || `<div style="color:#567;font-size:11px;padding:10px 2px;">저장된 비행계획이 없습니다 — Store 로 넣으세요.</div>`) + `</div>`;
    footer.innerHTML = _fpxFoot();
  }
  // Insert Closest Point of FPL — 기준(지도 포인터가 켜져 있으면 그 자리 · 아니면 P.POS)에서 가장 가까운 비행계획 위 점
  function gtFplClosest() {
    if (S.wps.length < 2) { _fpMsg('레그가 있어야 합니다(지점 2개 이상)', 'warn'); return; }
    if (_full(1)) return;
    let ref = null; try { ref = fpxPtrLL(); } catch (e) { _swallow(e); }
    const R = ref || { lat: S.lat, lon: S.lon };
    let best = null;
    for (let k = 1; k < S.wps.length; k++) {
      const a = S.wps[k - 1], b = S.wps[k], [an, ae] = llNEm(R.lat, R.lon, a.lat, a.lon), [bn, be] = llNEm(R.lat, R.lon, b.lat, b.lon);
      const vn = bn - an, ve = be - ae, L2 = vn * vn + ve * ve;
      const t = L2 > 0 ? clamp(-(an * vn + ae * ve) / L2, 0, 1) : 0;
      const pn = an + vn * t, pe = ae + ve * t, d = Math.hypot(pn, pe);
      if (!best || d < best.d) best = { d, k, t, lat: R.lat + pn / M_PER_DEG, lon: R.lon + pe / mPerDegLon(R.lat) };
    }
    if (best.t <= 0.001 || best.t >= 0.999) { _fpMsg(`가장 가까운 점이 ${S.wps[best.t <= 0.001 ? best.k - 1 : best.k].ident} 자리입니다(새로 넣지 않음)`, 'info'); return; }
    const n = S.wps.filter(w => /^CLS\d+$/.test(w.ident || '')).length + 1;
    _fpxEdit(() => S.wps.splice(best.k, 0, { ident: `CLS${String(n).padStart(2, '0')}`, lat: +best.lat.toFixed(6), lon: +best.lon.toFixed(6) }));
    _fpMsg(`CLS${String(n).padStart(2, '0')} — ${ref ? '포인터' : 'P.POS'}에서 ${(best.d / NM2M).toFixed(1)} NM`, 'ok'); _fpRe();
  }
  // APPR WPT TEMP COMP — 추운 날 접근 지점 고도를 올린다(ICAO Doc 8168 저온 보정 · 공항 기온 · 표고)
  const _gtTc = Object.assign({ on: false, t: 0, elev: 0 }, lsJson('gtcTempComp', {}) || {});
  const _tcSave = () => lsSetJson('gtcTempComp', { on: _gtTc.on, t: _gtTc.t, elev: _gtTc.elev });
  // 공항 위 높이 hFt 에 더할 고도(ft) — ISA 보다 따뜻하면 0
  function gtTcCorr(hFt, t0 = _gtTc.t, elevFt = _gtTc.elev) {
    const L0 = 0.0065, H = Math.max(0, hFt) * FT2M, hAd = elevFt * FT2M, ts = t0 + L0 * hAd;
    if (ts >= 15 || H <= 0) return 0;
    return H * (15 - ts) / (273 + ts - 0.5 * L0 * (H + hAd)) / FT2M;
  }
  const _tcWps = () => S.wps.map((w, i) => ({ w, i })).filter(o => o.w.phase === 'APP' && (Number.isFinite(o.w.vnavAlt0) || Number.isFinite(o.w.vnavAlt)));
  function _tcApply() {
    _tcWps().forEach(({ w }) => {
      if (!Number.isFinite(w.vnavAlt0)) w.vnavAlt0 = w.vnavAlt;
      if (_gtTc.on) w.vnavAlt = Math.ceil((w.vnavAlt0 + gtTcCorr(w.vnavAlt0 - _gtTc.elev)) / 10) * 10;
      else { w.vnavAlt = w.vnavAlt0; delete w.vnavAlt0; }
    });
    _tcSave(); _fplPersist();
  }
  function gtTcOpen() {
    // 표고 — 계획 끝 공항(AIRPORTS_KR 에 표고가 있으면)
    const last = S.wps[S.wps.length - 1], ap = last && (typeof AIRPORTS_KR !== 'undefined' ? AIRPORTS_KR : []).find(a => a.icao === last.ident);
    if (ap && Number.isFinite(+ap.elev) && !_gtTc.on) _gtTc.elev = Math.round(+ap.elev);
    fpMode = 'GTCMP'; fpRender();
  }
  function gtTcSet(k, d) {
    if (k === 'on') _gtTc.on = !_gtTc.on;
    else if (k === 't') _gtTc.t = clamp(_gtTc.t + d, -60, 40);
    else if (k === 'elev') _gtTc.elev = clamp(_gtTc.elev + d, 0, 15000);
    _tcApply(); fpRender();
  }
  function _renderTc(area, title, footer) {
    title.textContent = 'APPR WPT TEMP COMP';
    const isa = 15 - 2 * _gtTc.elev / 1000, L = _tcWps();
    const tbl = L.length ? L.map(({ w }) => { const o = Number.isFinite(w.vnavAlt0) ? w.vnavAlt0 : w.vnavAlt; return `<tr><td>${escHtml(w.ident)}</td><td>${Math.round(o)}</td><td style="color:#00e5ff;">${_gtTc.on ? Math.round(w.vnavAlt) : Math.ceil((o + gtTcCorr(o - _gtTc.elev)) / 10) * 10}</td></tr>`; }).join('')
      : `<tr><td colspan="3" style="color:#567;">VNAV 고도가 있는 접근(APP) 지점이 없습니다 — 아래 표를 참고하세요</td></tr>`;
    const ref = [200, 500, 1000, 1500, 2000, 3000].map(h => `<tr><td>${h}</td><td>+${Math.round(gtTcCorr(h))}</td></tr>`).join('');
    area.innerHTML = `<div class="fp-panel-border" style="padding:8px;overflow-y:auto;font-size:11px;color:#cfe6f5;">` +
      `<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">${_B(_gtTc.on ? 'TEMP COMP ON' : 'TEMP COMP OFF', 'gtTcSet', ['on'], _gtTc.on, '접근 지점 VNAV 고도에 적용', true)}</div>` +
      `<div style="margin-top:6px;">목적지 기온 <b style="color:#00e5ff;font-size:15px;">${_gtTc.t}°C</b> <span style="color:#6a8494;">(ISA ${isa.toFixed(0)}°C · ${(_gtTc.t - isa >= 0 ? '+' : '') + (_gtTc.t - isa).toFixed(0)})</span></div>` +
      `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin-top:3px;">${[-5, -1, 1, 5].map(d => _B((d > 0 ? '+' : '') + d + '°', 'gtTcSet', ['t', d])).join('')}</div>` +
      `<div style="margin-top:6px;">공항 표고 <b style="color:#00e5ff;font-size:15px;">${_gtTc.elev} ft</b></div>` +
      `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin-top:3px;">${[-100, -10, 10, 100].map(d => _B((d > 0 ? '+' : '') + d, 'gtTcSet', ['elev', d])).join('')}</div>` +
      `<table class="gt-tbl" style="margin-top:8px;"><tr><th>WPT</th><th>원래 ft</th><th>보정 ft</th></tr>${tbl}</table>` +
      `<table class="gt-tbl" style="margin-top:6px;"><tr><th>공항 위 높이 ft</th><th>더할 ft</th></tr>${ref}</table>` +
      `<div style="color:#6a8494;font-size:9px;margin-top:5px;">ICAO Doc 8168 저온 보정식 · ISA 보다 따뜻하면 0 · 실제 운항은 교범 · AIP 의 저온 보정 표를 따릅니다.</div></div>`;
    footer.innerHTML = _fpxFoot();
  }
  // Standby 보기
  function gtStbyOpen() { fpMode = 'GSTBY'; fpRender(); }
  function gtStbyClear() { fpx.stby = []; _fpxSave(); fpRender(); }
  function _renderStby(area, title, footer) {
    title.textContent = `STANDBY FLIGHT PLAN (${fpx.stby.length})`;
    const rows = fpx.stby.map((w, k) => `<div style="padding:4px 8px;margin-top:2px;border-bottom:1px solid #1a2a38;color:#cfe6f5;font-size:12px;">${k + 1}. <b>${escHtml(w.ident || 'WPT')}</b>` +
      (k > 0 ? ` <span style="color:#6a8494;font-size:10px;">${fmtA(toMag(bearing(fpx.stby[k - 1].lat, fpx.stby[k - 1].lon, w.lat, w.lon)))}° ${distance(fpx.stby[k - 1].lat, fpx.stby[k - 1].lon, w.lat, w.lon).toFixed(1)}NM</span>` : '') + `</div>`).join('');
    area.innerHTML = `<div class="fp-panel-border" style="padding:8px;overflow-y:auto;">` +
      `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;">${_B('Activate Standby', 'fpxStbyActivate')}${_B('Copy Active →', 'fpxStbyCopy')}${_B('Clear', 'gtStbyClear')}</div>` +
      (rows || `<div style="color:#567;font-size:11px;padding:10px 2px;">대기 비행계획이 비었습니다 — Copy Active 또는 Catalog → Standby.</div>`) + `</div>`;
    footer.innerHTML = _fpxFoot();
  }
  appHook('fpxOptBtns', h => h +
    _B('Rename', 'gtFplRename', undefined, !!_fplName, _fplName || '이름 없음') +
    _B('Store', 'gtFplStore', undefined, false, `Catalog 에 (${_cat.length}/${GT3_CAT_MAX})`) +
    _B('Flight Plan Catalog', 'gtCatOpen', undefined, false, '불러오기 · Standby · .fpl') +
    _B('Insert Closest Point', 'gtFplClosest', undefined, false, '포인터 · P.POS 에서 가장 가까운 점') +
    _B('APPR WPT TEMP COMP', 'gtTcOpen', undefined, _gtTc.on, _gtTc.on ? `ON · ${_gtTc.t}°C` : '저온 고도 보정') +
    _B('Standby Flight Plan', 'gtStbyOpen', undefined, false, `${fpx.stby.length} 지점 보기`));
  appHook('fpMode', (m, area, title, footer) => {
    const f = { GATK: _renderAtk, GRMV: _renderRmv, GCAT: _renderCat, GTCMP: _renderTc, GSTBY: _renderStby }[m];
    if (f) f(area, title, footer);
  });
  appHook('fplName', v => v + (_fplName ? ` — ${_fplName}` : ''));
  appHook('fpWptCards', (h, i, CARD) => {
    const w = S.wps[i]; if (!w) return h;
    return h + CARD('INSERT', 'Before ▸', 'gtWptIns', `[${i},0]`) + CARD('INSERT', 'After ▸', 'gtWptIns', `[${i},1]`) +
      CARD('ALONG TRACK', '±NM ▸', 'gtAtkOpen', `[${i}]`) + CARD('FLY OVER', w.flyOver ? 'ON' : 'OFF', 'gtWptFlyOver', `[${i}]`, !!w.flyOver) +
      CARD('LOAD AIRWAY', 'ENR ▸', 'gtWptAirway', `[${i}]`) + CARD('REMOVE', 'WPT(s) ▸', 'gtRmvOpen', `[${i}]`);
  });
  appHook('fpRowId', (h, w) => w && w.flyOver ? `${h} <small style="color:#c8ff00;font-size:8px;">FO</small>` : h);

  // ── ③ PROC — Show Chart · Show on Map · Activate ──
  const _selTxt = id => { const s = document.getElementById(id); return s && s.selectedIndex >= 0 && s.options[s.selectedIndex] ? s.options[s.selectedIndex].textContent : ''; };
  const _val = id => { const s = document.getElementById(id); return s ? s.value : ''; };
  // 저장된 차트에서 그 공항 · 그 절차를 찾는다(종류 · 활주로 · ILS/RNP/VOR … 이 맞을수록)
  function _chartFind(icao, proc, cat) {
    let L = []; try { L = loadSavedCharts().filter(c => c.icao === icao); } catch (e) { _swallow(e); }
    const P = String(proc || '').toUpperCase(), rwy = (P.match(/RWY\s*(\d{2}[LRC]?)/) || [])[1];
    const kinds = ['ILS', 'LOC', 'RNP', 'RNAV', 'GPS', 'VOR', 'TACAN', 'NDB', 'VISUAL', 'COPTER'].filter(k => P.includes(k));
    const name = (P.split(/[\s(]/)[0] || '').replace(/[^A-Z0-9]/g, '');
    let best = null, bs = 0;
    L.forEach(c => {
      const N = String(c.chartName || '').toUpperCase();
      let s = inferChartCat(c) === cat ? 2 : 0;
      if (rwy && N.includes(rwy)) s += 2;
      kinds.forEach(k => { if (N.includes(k)) s += 1; });
      if (name.length >= 4 && N.includes(name)) s += 3;
      if (s > bs) { bs = s; best = c; }
    });
    return bs >= 3 ? best : null;
  }
  function gtProcChart(ph) {
    const dep = ph === 'dep', icao = _val(dep ? 'dep-icao' : 'app-icao'), proc = dep ? _selTxt('dep-sid') : _selTxt('app-proc') || _selTxt('app-star');
    if (!icao) return;
    const c = _chartFind(icao, proc, dep ? 'SID' : /STAR/i.test(proc) ? 'STAR' : 'IAP');
    try { cduGo('cdu'); } catch (e) { _swallow(e); }
    if (c) { openChart(c.icao, c.chartNum, c.url); return; }
    switchMode('CHARTS'); expandedAirport = icao; cduRerender();
    cduNotify(`${icao} ${proc ? '— ' + proc + ' ' : ''}차트를 찾지 못했습니다 · 목록에서 고르세요`);
  }
  function _appWps() {
    const icao = _val('app-icao'), idx = parseInt(_val('app-proc'), 10), app = IFR_DB[icao] && IFR_DB[icao].approaches[idx];
    return app ? app.wps.map(_resolveWp).filter(r => Number.isFinite(r.lat)) : [];
  }
  function gtProcMap(ph) {
    const wps = ph === 'dep' ? null : _appWps();
    if (ph === 'dep') { try { sidShowOnMap(); } catch (e) { _swallow(e); } return; }
    if (!wps.length) { _fpMsg('미리 볼 접근 절차가 없습니다', 'warn'); return; }
    procPreview(wps);
    try { leafMap.fitBounds(L.latLngBounds(wps.map(w => [w.lat, w.lon])).pad(0.3)); } catch (e) { _swallow(e); }
    _fpMsg(`${_selTxt('app-proc')} — 지도에 미리 보기`, 'info');
  }
  function gtProcActivate() {
    const i = S.wps.findIndex(w => w.phase === 'APP');
    if (i < 0) { _fpMsg('계획에 접근 절차가 없습니다 — ＋ ADD APPROACH 로 먼저 넣으세요', 'warn'); return; }
    selectWP(i); S.fwp = -1; S.dtoLive = true;
    if (!obsOn) S.crs = bearing(S.lat, S.lon, S.wps[i].lat, S.wps[i].lon);
    updateNav(); _fplPersist(); _fpMsg(`APPROACH ACTIVATED — D→ ${S.wps[i].ident}`, 'ok'); fpGo('LIST');
  }
  appHook('fpIfrBtns', (h, ph) => ph === 'enr' ? h : h +
    `<div style="display:grid;grid-template-columns:repeat(${ph === 'dep' ? 1 : 3},1fr);gap:4px;margin-top:4px;">` +
    `<div class="fp-ifr-add" style="margin:0;font-size:9px;" ${act('gtProcChart', ph)}>📄 Show Chart</div>` +
    (ph === 'dep' ? '' : `<div class="fp-ifr-add" style="margin:0;font-size:9px;" ${act('gtProcMap', ph)}>🗺 Show on Map</div><div class="fp-ifr-add" style="margin:0;font-size:9px;" ${act('gtProcActivate')}>▶ Activate</div>`) + `</div>`);

  // ── ④ Airport 하위 탭 ──
  const GT3_APT_TABS = ['Info', 'Weather', 'Charts', 'Proc', 'NOTAMs'];
  let _apTab = 'Info';
  const _apWx = {};
  function gtAptTab(t) { if (GT3_APT_TABS.includes(t)) _apTab = t; switchMode('AIRFIELD_DETAIL'); }
  async function gtAptWx(icao) {
    _apWx[icao] = { st: '받는 중…' }; switchMode('AIRFIELD_DETAIL');
    let raw = ''; try { raw = await metarFetch(icao, sigT(8000)); } catch (e) { _swallow(e); }
    _apWx[icao] = raw ? { raw: raw.split('\n')[0], at: gtNowZ() } : { st: '받지 못했습니다(인터넷 · 자료 없음)' };
    if (currentMode === 'AIRFIELD_DETAIL') cduRerender();
  }
  function gtAptChart(i) { const c = (loadSavedCharts() || [])[i]; if (c) openChart(c.icao, c.chartNum, c.url); }
  function gtAptCharts(icao) { switchMode('CHARTS'); expandedAirport = icao; cduRerender(); }
  function gtAptProc(icao, kind) {
    fpIfrPhase = kind === 'sid' ? 'dep' : 'app';
    try { openProc(); } catch (e) { _swallow(e); }
    const s = document.getElementById(kind === 'sid' ? 'dep-icao' : 'app-icao');
    if (s) { s.value = icao; if (kind === 'sid') loadSids(); else { loadStars(); loadApproaches(); } }
  }
  function gtAptNotam() { try { if (!_notamActive) toggleNotamLayer(); } catch (e) { _swallow(e); } cduNotify('NOTAM 을 받는 중입니다 — 잠시 뒤 다시 보세요'); }
  appHook('afldTabs', (h, a) => h + `<div class="cdu-tabs gt-nr-tabs">${GT3_APT_TABS.map(t => `<div class="cdu-tab${_apTab === t ? ' active' : ''}" ${act('gtAptTab', t)}>${t}</div>`).join('')}</div>`);
  appHook('afldTab', (done, a, container, footer, tabs) => {
    if (done || _apTab === 'Info') return done;
    const icao = _afldIcao(a);
    let body = '';
    if (_apTab === 'Weather') {
      const w = _apWx[icao];
      let dec = '';
      if (w && w.raw) {
        const p = metarParse(w.raw);
        dec = `<table class="gt-tbl"><tr><th>바람</th><td>${p.wind ? `${p.wind.dir == null ? 'VRB' : fmtA(p.wind.dir) + '°'} ${p.wind.spd}${p.wind.gust ? 'G' + p.wind.gust : ''}kt` : '-'}</td></tr>` +
          `<tr><th>시정</th><td>${p.cavok ? 'CAVOK' : p.visM != null ? (p.visM >= 9999 ? '10km 이상' : p.visM + ' m') : '-'}</td></tr>` +
          `<tr><th>운고</th><td>${p.ceil != null ? p.ceil + ' ft' : '없음'}</td></tr><tr><th>기온 / 이슬</th><td>${p.temp ?? '-'} / ${p.dew ?? '-'} °C</td></tr>` +
          `<tr><th>QNH</th><td>${p.qnh != null ? p.qnh + ' hPa' : '-'}</td></tr></table>`;
      }
      body = `<div class="gt-h">METAR — ${escHtml(icao)}</div>` + (w && w.raw ? `<div class="gt-metar">${escHtml(w.raw)}</div><div class="gt-note">받은 때 ${w.at}</div>${dec}` : `<div class="gt-note">${w ? w.st : '아직 받지 않았습니다'}</div>`) +
        `<div class="gt-btns">${gtB('METAR 받기', act('gtAptWx', icao), 'go')}</div>`;
    } else if (_apTab === 'Charts') {
      let L = []; try { L = loadSavedCharts().map((c, i) => ({ c, i })).filter(o => o.c.icao === icao); } catch (e) { _swallow(e); }
      body = `<div class="gt-h">CHARTS — ${escHtml(icao)} (${L.length})</div>` +
        (L.map(({ c, i }) => `<div class="gt-row" ${act('gtAptChart', i)}><div><b>${escHtml(c.chartName || c.chartNum)}</b></div><em>${inferChartCat(c)}</em></div>`).join('') || `<div class="gt-note">저장된 차트가 없습니다 — Charts 화면에서 받으세요</div>`) +
        `<div class="gt-btns">${gtB('Charts 목록', act('gtAptCharts', icao))}</div>`;
    } else if (_apTab === 'Proc') {
      const db = (typeof IFR_DB !== 'undefined' && IFR_DB[icao]) || {};
      let sids = []; try { sids = allSids(icao); } catch (e) { sids = db.sids || []; }
      const grp = (lbl, L, kind) => `<div class="gt-h">${lbl} (${L.length})</div>` + (L.map(p => `<div class="gt-row" ${act('gtAptProc', icao, kind)}><div><b>${escHtml(p.name || p.id || '?')}</b></div><em>${(p.wps || []).length} WPT ▸</em></div>`).join('') || `<div class="gt-note">없음</div>`);
      body = grp('DEPARTURE (SID)', sids, 'sid') + grp('ARRIVAL (STAR)', db.stars || [], 'app') + grp('APPROACH', db.approaches || [], 'app');
    } else {
      let d = null; try { d = _notamCacheGet(); } catch (e) { _swallow(e); }
      const L = d ? d.notams.filter(n => n.loc === icao || String(n.text || n.raw || '').includes(icao)) : [];
      body = `<div class="gt-h">NOTAMs — ${escHtml(icao)}${d ? ` (${L.length})` : ''}</div>` +
        (d ? (L.map(n => `<div class="gt-row" style="cursor:default;display:block"><b>${escHtml(n.no || '')}</b><div style="font-size:10px;color:#cfe6f5;white-space:normal">${escHtml(String(n.text || n.raw || '').replace(/\s+/g, ' ').slice(0, 220))}</div></div>`).join('') || `<div class="gt-note">이 공항의 NOTAM 이 없습니다(받아 둔 자료)</div>`)
          : `<div class="gt-note">NOTAM 자료를 아직 받지 않았습니다</div><div class="gt-btns">${gtB('NOTAM 받기', act('gtAptNotam'), 'go')}</div>`);
    }
    container.innerHTML = `${tabs}<div class="gt-pg" style="overflow-y:auto;height:100%">${body}</div>`;
    footer.innerHTML = cduFooter("switchMode('AIRFIELD')");
    return true;
  });

  // ── ⑤ User WPT 자료 — Track & Point 'USER WPT' 폴더(최대 1000) ──
  const GT3_USR_FOLDER = 'USER WPT', GT3_USR_MAX = 1000;
  const _uw = { mode: '', fld: 'name', name: '', lat: '', lon: '', ref1: '', rad1: '', dis: '', ref2: '', rad2: '' };
  const _usrAll = () => tpFolders().filter(f => !/VRP/i.test(f.name || '')).flatMap((f, fi) => (f.pts || []).map((p, pi) => ({ f: f.name, fi, pi, name: p.name, lat: +p.lat, lon: +p.lon })))
    .filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lon));
  function gtUsrOpen(mode) { _uw.mode = ['LL', 'RD', 'RR'].includes(mode) ? mode : ''; _uw.fld = 'name'; switchMode('GT_USRWPT'); }
  function _usrNextName() { const n = _usrAll().filter(p => /^USR\d+$/.test(p.name || '')).length + 1; return `USR${String(n).padStart(3, '0')}`; }
  const _refPt = id => { const q = String(id || '').toUpperCase(); if (!q) return null; for (const k of ['VOR', 'APT', 'NDB', 'INT', 'VRP', 'USER']) { const p = _navSrc(k).find(n => String(n.id || n.icao || '').toUpperCase() === q); if (p) return p; } const w = S.wps.find(x => String(x.ident).toUpperCase() === q); return w || null; };
  // 입력 → 좌표(못 풀면 err)
  function _uwSolve() {
    if (_uw.mode === 'LL') {
      const la = parseFloat(_uw.lat), lo = parseFloat(_uw.lon);
      if (!(Math.abs(la) <= 90 && Math.abs(lo) <= 180)) return { err: 'LAT −90~90 · LON −180~180(소수 도)' };
      return { lat: la, lon: lo };
    }
    const r1 = _refPt(_uw.ref1); if (!r1) return { err: `기준점 ${_uw.ref1 || '1'} 을(를) 찾지 못함` };
    const b1 = toTrue(+_uw.rad1 || 0);
    if (_uw.mode === 'RD') { const d = parseFloat(_uw.dis); if (!(d > 0)) return { err: '거리(NM)를 넣으세요' }; const [lat, lon] = destPoint(r1.lat, r1.lon, b1, d); return { lat, lon }; }
    const r2 = _refPt(_uw.ref2); if (!r2) return { err: `기준점 ${_uw.ref2 || '2'} 를 찾지 못함` };
    const p = radialIntersect(r1.lat, r1.lon, b1, r2.lat, r2.lon, toTrue(+_uw.rad2 || 0));
    return p ? { lat: p[0], lon: p[1] } : { err: '두 방사선이 만나지 않습니다' };
  }
  function gtUsrFld(f) { _uw.fld = f; cduRerender(); }
  function gtUsrKey(k) {
    const f = _uw.fld, v = String(_uw[f] || ''), num = !['name', 'ref1', 'ref2'].includes(f);
    if (k === '⌫') _uw[f] = v.slice(0, -1);
    else if (k === 'CLR') _uw[f] = '';
    else if (num) { if (/^[0-9]$/.test(k) || (k === '.' && !v.includes('.')) || (k === '-' && !v)) _uw[f] = (v + k).slice(0, 11); }
    else if (/^[A-Z0-9-]$/.test(k)) _uw[f] = (v + k).slice(0, 10);
    cduRerender();
  }
  function gtUsrSave() {
    if (_usrAll().length >= GT3_USR_MAX) { cduNotify(`User WPT 가 가득 찼습니다(${GT3_USR_MAX})`); return; }
    const p = _uw.mode === 'PP' ? { lat: S.lat, lon: S.lon } : _uwSolve();
    if (p.err) { cduNotify(p.err); return; }
    const F = tpFolders(); let f = F.find(x => x.name === GT3_USR_FOLDER);
    if (!f) { f = { name: GT3_USR_FOLDER, pts: [] }; F.push(f); }
    const name = (_uw.name || _usrNextName()).toUpperCase().slice(0, 10);
    f.pts.push({ name, lat: +p.lat.toFixed(6), lon: +p.lon.toFixed(6) });
    lsSetJson('tpFolders', F);
    try { _tpRenderMapPoints(); } catch (e) { _swallow(e); }
    cduNotify(`USER WPT ${name} 저장 — ${decToDMS(p.lat, true)} ${decToDMS(p.lon, false)}`);
    Object.assign(_uw, { mode: '', name: '', lat: '', lon: '', dis: '', rad1: '', rad2: '' }); cduRerender();
  }
  function gtUsrPpos() { _uw.mode = 'PP'; gtUsrSave(); }
  function gtUsrDel(fi, pi) { const F = tpFolders(); const f = F[fi]; if (!f || !f.pts[pi]) return; f.pts.splice(pi, 1); lsSetJson('tpFolders', F); try { _tpRenderMapPoints(); } catch (e) { _swallow(e); } cduRerender(); }
  function gtUsrFpl(fi, pi) { const p = (tpFolders()[fi] || {}).pts?.[pi]; if (!p) return; if (pushWP({ ident: String(p.name).slice(0, 10), lat: +p.lat, lon: +p.lon, navaid: 'USER' }) !== false) { _fplPersist(); cduNotify(`${p.name} — Flight Plan 끝에 넣음`); } }
  function gtUsrDto(fi, pi) { const p = (tpFolders()[fi] || {}).pts?.[pi]; if (!p) return; try { gtDtoOpen('Waypoint'); gtDtoKey('CLR'); String(p.name).toUpperCase().split('').forEach(c => gtDtoKey(c)); } catch (e) { _swallow(e); } }
  function _gtUsrScreen(container, footer, title) {
    title.innerText = 'User Waypoints';
    const L = _usrAll().map(p => ({ ...p, d: distance(S.lat, S.lon, p.lat, p.lon), b: bearing(S.lat, S.lon, p.lat, p.lon) })).sort((a, b) => a.d - b.d);
    const fld = (k, lbl) => `<div class="gt-fld${_uw.fld === k ? ' on' : ''}" ${act('gtUsrFld', k)}><span>${lbl}</span><b>${escHtml(_uw[k] || '—')}${_uw.fld === k ? '|' : ''}</b></div>`;
    let form = '';
    if (_uw.mode) {
      const s = _uwSolve();
      form = `<div class="gt-2c">${fld('name', `NAME (비우면 ${_usrNextName()})`)}` +
        (_uw.mode === 'LL' ? fld('lat', 'LAT (소수 도 · 남 −)') + fld('lon', 'LON (소수 도 · 서 −)')
          : fld('ref1', 'REF 1 (VOR · APT · 픽스)') + fld('rad1', 'RAD 1 (°M)') + (_uw.mode === 'RD' ? fld('dis', 'DIS (NM)') : fld('ref2', 'REF 2') + fld('rad2', 'RAD 2 (°M)'))) + `</div>` +
        `<div class="gt-note">${s.err ? `<span style="color:#ffb000">${escHtml(s.err)}</span>` : `→ ${decToDMS(s.lat, true)} ${decToDMS(s.lon, false)}`}</div>` +
        gtKbHtml(!['name', 'ref1', 'ref2'].includes(_uw.fld), 'gtUsrKey').replace('</div></div>', '</div><div class="w2" ' + act('gtUsrKey', '.') + '>.</div><div class="w2" ' + act('gtUsrKey', '-') + '>−</div></div>') +
        `<div class="gt-btns">${gtB('Save User WPT', act('gtUsrSave'), s.err ? 'dim' : 'go')}${gtB('Cancel', act('gtUsrOpen', ''))}</div>`;
    }
    container.innerHTML = `<div class="gt-pg">` +
      `<div class="gt-h">CREATE — ${L.length} / ${GT3_USR_MAX}</div><div class="gt-btns">` +
      [['LL', 'LAT/LON'], ['RD', 'RAD/DIS'], ['RR', 'RAD/RAD']].map(([m, l]) => gtB(l, act('gtUsrOpen', m), _uw.mode === m ? 'on' : '')).join('') + gtB('P.POS', act('gtUsrPpos')) + `</div>` + form +
      `<div class="gt-h">USER WAYPOINTS — 가까운 순</div>` +
      (L.slice(0, 40).map(p => `<div class="gt-row" style="cursor:default"><div><b>${escHtml(p.name)}</b> <small style="color:#6a8494">${escHtml(p.f)}</small></div><em>${fmtA(toMag(p.b))}° ${p.d < 100 ? p.d.toFixed(1) : Math.round(p.d)}NM</em>` +
        `<span class="gt-b" ${act('gtUsrDto', p.fi, p.pi)}>D→</span><span class="gt-b" ${act('gtUsrFpl', p.fi, p.pi)}>FPL</span><span class="gt-b warn" ${act('gtUsrDel', p.fi, p.pi)}>✕</span></div>`).join('') || `<div class="gt-note">사용자 지점이 없습니다</div>`) + `</div>`;
    footer.innerHTML = cduFooter("switchMode('WPT_INFO')");
  }

  // 기능 찾기(65-find → gtFind) — Flight Plan 창을 열고 그 화면으로
  appHook('gtFind', (f, what) => f || {
    FPLOPT: () => { openFlightPlan(); fpMode = 'OPT'; fpRender(); },
    FCAT: () => { openFlightPlan(); gtCatOpen(); },
    TCOMP: () => { openFlightPlan(); gtTcOpen(); },
    USRWPT: () => gtUsrOpen(''),
    APPR: () => { openFlightPlan(); fpIfrPhase = 'app'; fpGo('IFR'); },   // 접근 절차 고르기(AIP — js/data/ifr-approaches.js)
    SID: () => { openFlightPlan(); fpIfrPhase = 'dep'; fpGo('IFR'); },    // 출발 절차 고르기(AIP — js/data/ifr-procedures.js)
  }[what]);
  cduScreenAdd('GT_USRWPT', _gtUsrScreen);
  cduRegister({
    gtWptIns, gtWptFlyOver, gtWptAirway, gtAtkOpen, gtAtkAdj, gtAtkGo, gtRmvOpen, gtRmvTo, gtRmvGo,
    gtFplRename, gtFplStore, gtCatOpen, gtCatAct, gtFplClosest, gtTcOpen, gtTcSet, gtStbyOpen, gtStbyClear,
    gtProcChart, gtProcMap, gtProcActivate, gtAptTab, gtAptWx, gtAptChart, gtAptCharts, gtAptProc, gtAptNotam,
    gtUsrOpen, gtUsrFld, gtUsrKey, gtUsrSave, gtUsrPpos, gtUsrDel, gtUsrFpl, gtUsrDto,
  });
  Object.assign(self, { gtWptIns, gtWptFlyOver, gtWptAirway, gtAtkOpen, gtRmvOpen, gtFplRename, gtFplStore, gtCatOpen, gtFplClosest, gtTcCorr, gtTcOpen, gtStbyOpen, gtProcChart, gtProcActivate, gtUsrOpen, gtUsrFpl });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
