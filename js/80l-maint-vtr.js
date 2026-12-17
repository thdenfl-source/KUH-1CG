'use strict';
// 🔧 정비 — 📊 진동 추세(KUH-1CG 저장소) — 쌓인 비행의 진동 요약(80d mtVibSum · 엔진 추세 kuhTrend 의 s.vib)으로
//   호기마다 진동 센서 24개의 변화를 본다. 비행을 열지 않아도 된다(엔진 추세처럼 모아 보는 탭).
//   · 센서 한눈에 — 센서마다 그 센서 항목들의 '기준 대비'(처음 비행들의 평균 = 1) 가운데 가장 큰 값을 비행마다 이은 작은 그림 · 판정
//   · 고른 센서 — 항목마다 꺾은선(값 · 기준 대비 %) · 표(기준 · 최근 · 변화 · 10비행당 기울기 · 판정) · 줄을 누르면 그 항목을 굵게 + 평균 ± 2σ 띠 · 한계
//   · 변화 큰 항목 — 모든 센서에서 판정이 걸리거나 많이 오른 항목
//   체제: 주로터 · 꼬리로터는 GND · HOV · SLOW · NORM · VH 가운데 하나, 구동계 · 엔진은 지상(GND) / 비행(그 밖) 으로 맞춘다.
//   판정은 정비 참고용 — 한계(⚙ 기준) 넘음 · 평소보다 3σ 넘게 높음 · 기준보다 많이 오름. 정비 교범 · HUMS 지상국 기준을 따른다.

(() => {   // 관리 10 — 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const _vt = { reg: 0, n: 50, sens: 0, item: '', mode: 'r', all: false };
  const VT_N = [[20, '최근 20'], [50, '최근 50'], [100, '최근 100'], [0, '전체']];
  const VT_COL = ['#4fc3f7', '#ffb000', '#3ecf6e', '#ff7a59', '#c792ea', '#ffd54f', '#80cbc4', '#f48fb1', '#9fa8da', '#bcaaa4', '#e6ee9c', '#90caf9'];
  const _vtM = new WeakMap();   // 요약 → 항목 값(_mvMet) 한 번만
  const _vtMet = S => { let M = _vtM.get(S); if (!M) { M = _mvMet(S); _vtM.set(S, M); } return M; };
  const _vtDay = t => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
  const _vtPct = r => (Number.isFinite(r) ? `${r >= 1 ? '+' : ''}${Math.round((r - 1) * 100)}%` : '—');

  appStyleAdd('maint-vtr', String.raw`
#mt-wrap .vt-ctl { display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: center; }
#mt-wrap .vt-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 6px; }
#mt-wrap .vt-s { border: 1px solid #22313f; border-left: 4px solid #4a5a68; border-radius: 6px; padding: 5px 7px; background: #0a1118; color: inherit; font: inherit; text-align: left; cursor: pointer; min-width: 0; }
#mt-wrap .vt-s:disabled { opacity: .45; cursor: default; }
#mt-wrap .vt-s.ok { border-left-color: #3ecf6e; }
#mt-wrap .vt-s.up { border-left-color: #4fc3f7; }
#mt-wrap .vt-s.cau { border-left-color: #ffb000; background: #221a08; }
#mt-wrap .vt-s.exc { border-left-color: #ff3a2a; background: #2a0d0b; }
#mt-wrap .vt-s.on { outline: 2px solid #5ec8ff; outline-offset: 1px; }
#mt-wrap .vt-s b { display: block; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#mt-wrap .vt-s i { display: block; font-style: normal; font-size: 11px; color: #8fa6b6; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#mt-wrap .vt-s svg { display: block; width: 100%; height: 26px; margin: 3px 0 1px; }
#mt-wrap .vt-s span { font-size: 11px; color: #cfe6f5; }
#mt-wrap tr.vt-on td { background: rgba(94, 200, 255, .14); }
#mt-wrap .vt-key { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 5px; vertical-align: -1px; }
`);

  // ── 자료 — 호기 · 체제 · 기간으로 고른 비행과 항목마다의 값 · 판정 ──
  function _vtTails() {
    const c = {}; mtTrendAll().forEach(s => { if (s.vib) c[s.tail] = (c[s.tail] || 0) + 1; });
    return c;
  }
  const _vtRegs = rows => { const c = {}; rows.forEach(s => { [s.vib.mr, s.vib.tr].forEach(o => Object.keys(o || {}).forEach(r => { c[r] = (c[r] || 0) + 1; })); }); return c; };
  // 항목 열쇠가 고른 체제에 드나 — 로터는 체제 번호 · 구동계 · 엔진은 지상(g) / 비행(a)
  const _vtIn = (k, r) => { const p = k.split('|'); return p[0] === 'mr' || p[0] === 'tr' ? +p[1] === r : p[1] === (r === 1 ? 'g' : 'a'); };
  function _vtData() {
    const T = _vtTails(), tails = Object.keys(T).sort();
    let tail = _mt.trTail || mtTl(); if (!T[tail]) tail = tails.includes(mtTl()) ? mtTl() : tails.sort((a, b) => T[b] - T[a])[0] || '';
    let rows = mtTrendAll().filter(s => s.tail === tail && s.vib).sort((a, b) => a.t0 - b.t0);
    if (_vt.n > 0) rows = rows.slice(-_vt.n);
    const RC = _vtRegs(rows), regs = Object.keys(RC).map(Number).sort((a, b) => a - b);
    const reg = regs.includes(_vt.reg) ? _vt.reg : regs.includes(4) ? 4 : regs.sort((a, b) => RC[b] - RC[a])[0] || 4;
    const L = mtLim(), items = new Map();
    rows.forEach((s, i) => {
      const M = _vtMet(s.vib);
      for (const [k, v] of Object.entries(M)) {
        if (!_vtIn(k, reg) || (!_vt.all && !_mvJudge(k))) continue;
        let it = items.get(k); if (!it) { it = { k, acc: _mvAcc(s.vib, k), v: new Array(rows.length).fill(NaN) }; items.set(k, it); }
        it.v[i] = v;
      }
    });
    items.forEach(it => _vtStat(it, L));
    const sens = [];
    for (let a = 1; a <= MV_ACC.length; a++) {
      const its = [...items.values()].filter(it => it.acc === a);
      const idx = rows.map((_, i) => { let m = NaN; its.forEach(it => { const r = it.base > 0 ? it.v[i] / it.base : NaN; if (Number.isFinite(r) && !(m >= r)) m = r; }); return m; });
      const worst = its.slice().sort(_vtWorse)[0];
      sens.push({ a, its, idx, lv: worst ? worst.lv : '', worst });
    }
    return { tails, tail, rows, regs, reg, items, sens };
  }
  const VT_LV = { exc: 3, cau: 2, up: 1, ok: 0, '': -1 };
  const _vtWorse = (x, y) => (VT_LV[y.lv] - VT_LV[x.lv]) || ((y.ratio || 0) - (x.ratio || 0));
  // 항목 하나 — 기준(처음 몇 비행의 평균) · 최근 · 변화 · 기울기 · 판정
  function _vtStat(it, L) {
    const f = it.v.map((v, i) => [i, v]).filter(([, v]) => Number.isFinite(v)), vals = f.map(x => x[1]);
    it.n = vals.length; it.lv = ''; it.why = '';
    if (!vals.length) return it;
    const nb = Math.max(1, Math.min(5, Math.ceil(vals.length / 3)));
    it.base = _mtMean(vals.slice(0, nb)); it.last = vals[vals.length - 1]; it.ratio = it.base > 0 ? it.last / it.base : NaN;
    const st = mtTrendStat(vals); it.slope = st.slope;
    const prev = vals.slice(0, -1), m = _mtMean(prev), sd = _mtSd(prev), z = prev.length >= 4 ? (sd > 0 ? (it.last - m) / sd : it.last > m ? Infinity : 0) : 0;
    const lim = _mvLimOf(it.k, L), why = [];
    let lv = vals.length >= 3 ? 'ok' : '';
    if (lim > 0 && it.last > lim) { lv = 'exc'; why.push(`한계 ${lim} 넘음`); }
    if (prev.length >= 4 && z >= 3 && it.ratio >= 1.3) { const x = z >= 5 && it.ratio >= 1.6 ? 'exc' : 'cau'; if (VT_LV[x] > VT_LV[lv]) lv = x; why.push(`평소 ${_mvF(m)} ± ${_mvF(sd)}보다 ${Number.isFinite(z) ? z.toFixed(1) + 'σ' : ''} 높음`); }
    else if (st.flag && it.ratio >= 1.2) { if (VT_LV.cau > VT_LV[lv]) lv = 'cau'; why.push('최근 값이 평균 ± 2σ 밖'); }
    if (vals.length >= 6 && it.base > 0 && st.slope / it.base >= 0.1) { if (VT_LV.up > VT_LV[lv]) lv = 'up'; why.push(`꾸준히 오름(10비행에 ${_vtPct(1 + st.slope / it.base)})`); }
    it.lv = lv; it.why = why.join(' · ');
    return it;
  }

  // ── 화면 ──
  const _vtLvTxt = lv => (lv === 'exc' ? '<span class="mt-exc">초과</span>' : lv === 'cau' ? '<span class="mt-cau">주의</span>' : lv === 'up' ? '<span style="color:#4fc3f7">↗ 오름</span>' : lv === 'ok' ? '<span class="mt-ok">평소</span>' : '<span class="mt-dim">—</span>');
  function _vtSpark(idx) {
    const P = idx.map((v, i) => [i, v]).filter(([, v]) => Number.isFinite(v)); if (P.length < 2) return '<svg viewBox="0 0 100 26"></svg>';
    const mx = Math.max(1.3, ...P.map(p => p[1])), mn = Math.min(0.7, ...P.map(p => p[1])), n = idx.length - 1 || 1;
    const X = i => (i / n * 98 + 1).toFixed(1), Y = v => (25 - (v - mn) / (mx - mn) * 24).toFixed(1);
    return `<svg viewBox="0 0 100 26" preserveAspectRatio="none"><line x1="0" x2="100" y1="${Y(1)}" y2="${Y(1)}" stroke="#3a4a58" stroke-dasharray="2 2" vector-effect="non-scaling-stroke"/>
      <polyline fill="none" stroke="#4fc3f7" stroke-width="1.5" vector-effect="non-scaling-stroke" points="${P.map(([i, v]) => X(i) + ',' + Y(v)).join(' ')}"/></svg>`;
  }
  function mtVtHtml() {
    const D = _vtData(), { rows, tails, tail } = D;
    if (!rows.length) {
      return `<div class="mt-card"><h3>📊 진동 추세</h3><div class="mt-dim">${tails.length ? `${escHtml(tail || mtTl())} 에는` : '아직'} 진동 자료가 든 저장 비행이 없습니다.</div>
      <div class="mt-note">HUMS 폴더째(zip — RTBACI · TRNACI · ENGACI.HSD 포함) 열면 비행마다 진동 요약이 저절로 저장되고, 쌓인 비행으로 센서 24개의 변화를 이 탭에서 봅니다.
        ${tails.length ? `진동 자료가 있는 호기: ${tails.map(escHtml).join(' · ')}` : ''}</div></div>`;
    }
    const sideB = _mt.cmp && _mt.cmpPair && _mt.trTail !== _mt.cmpPair[0];   // ⇆ 2분할 오른쪽 — 고른 센서 · 항목은 왼쪽을 따른다
    if (!sideB && !D.sens.some(s => s.a === _vt.sens && s.its.length)) { const w = D.sens.filter(s => s.its.length).sort((x, y) => _vtWorse(x, y))[0]; _vt.sens = w ? w.a : 0; }
    const S = D.sens.find(s => s.a === _vt.sens);
    if (S && !sideB && !S.its.some(it => it.k === _vt.item)) _vt.item = '';
    const ctl = `<div class="mt-card wide"><div class="vt-ctl">
      <label>기체 <select data-mtvt="tail">${tails.map(t => `<option ${t === tail ? 'selected' : ''}>${escHtml(t)}</option>`).join('')}</select></label>
      <label>체제 <select data-mtvt="reg">${(D.regs.length ? D.regs : [4]).map(r => `<option value="${r}" ${r === D.reg ? 'selected' : ''}>${escHtml(MV_REG[r] || String(r))}</option>`).join('')}</select></label>
      <label>기간 <select data-mtvt="n">${VT_N.map(([n, l]) => `<option value="${n}" ${n === _vt.n ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label><input type="checkbox" data-mtvt="all" ${_vt.all ? 'checked' : ''}> 모든 항목(판정 항목 밖도)</label>
      <span class="mt-dim">비행 ${rows.length}개 · ${_vtDay(rows[0].t0)} ~ ${_vtDay(rows[rows.length - 1].t0)}</span></div>
      <div class="mt-note">구동계 · 엔진 센서는 ${D.reg === 1 ? '지상' : '비행'} 값으로 봅니다(체제 GND = 지상 · 그 밖 = 비행). 기준 = 이 기간 처음 비행들의 평균(=1) — 작은 그림은 센서 항목 가운데 기준 대비 가장 큰 값입니다.</div></div>`;
    const tiles = D.sens.map(s => {
      const r = s.idx.filter(Number.isFinite).pop(), on = s.a === _vt.sens ? ' on' : '';
      return `<button type="button" class="vt-s ${s.lv}${on}" ${s.its.length ? `data-mt="vt:s:${s.a}"` : 'disabled'} title="${escHtml(MV_ACC_KO[s.a - 1])} — ${s.its.length}개 항목${s.worst && s.worst.why ? ' · ' + escHtml(_mvName(s.worst.k)) + ': ' + escHtml(s.worst.why) : ''}">
        <b>${s.a} ${MV_ACC[s.a - 1]}</b><i>${MV_ACC_KO[s.a - 1]}</i>${s.its.length ? _vtSpark(s.idx) : '<svg viewBox="0 0 100 26"></svg>'}
        <span>${s.its.length ? `${Number.isFinite(r) ? '최근 ×' + r.toFixed(2) : '—'} · ${s.its.length}항목` : '자료 없음'}</span></button>`;
    }).join('');
    const top = [...D.items.values()].filter(it => it.lv === 'exc' || it.lv === 'cau' || it.lv === 'up').sort(_vtWorse).slice(0, 12);
    return `<div class="mt-grid">${ctl}
    <div class="mt-card wide"><h3>센서 ${MV_ACC.length}개 한눈에 — ${escHtml(tail)} · ${escHtml(MV_REG[D.reg] || '')}</h3><div class="vt-grid">${tiles}</div>
      <div class="mt-note">테두리: <span class="mt-exc">빨강 초과</span> · <span class="mt-cau">노랑 주의</span> · <span style="color:#4fc3f7">파랑 꾸준히 오름</span> · <span class="mt-ok">초록 평소</span> — 센서를 누르면 아래에 항목마다 추세가 보입니다.</div></div>
    ${S ? _vtSensHtml(D, S) : ''}
    <div class="mt-card wide"><h3>변화 큰 항목 — 모든 센서</h3>${top.length ? `<div class="mt-scroll"><table class="mt-nw"><tr><th>센서</th><th>항목</th><th class="n">기준</th><th class="n">최근</th><th class="n">변화</th><th>판정</th><th>까닭</th></tr>
      ${top.map(it => `<tr data-mt="vt:i:${it.k}"><td class="mt-dim">${it.acc} ${MV_ACC[it.acc - 1] || ''}</td><td>${escHtml(_mvName(it.k))}</td><td class="n">${_mvF(it.base)}</td><td class="n">${_mvF(it.last)}</td><td class="n">${_vtPct(it.ratio)}</td><td>${_vtLvTxt(it.lv)}</td><td class="mt-dim">${escHtml(it.why)}</td></tr>`).join('')}</table></div>`
        : '<div class="mt-dim">이 기간에 크게 바뀐 항목이 없습니다.</div>'}
      <div class="mt-note">정비 참고용입니다 — 판정은 정비 교범 · HUMS 지상국 기준을 따르세요. 한계(⚙ 기준)를 넣으면 그 값도 봅니다.</div></div></div>`;
  }
  function _vtSensHtml(D, S) {
    const its = S.its.slice().sort((x, y) => _mvName(x.k).localeCompare(_mvName(y.k), 'ko'));
    const col = new Map(its.map((it, i) => [it.k, VT_COL[i % VT_COL.length]]));
    return `<div class="mt-card wide" id="vt-sens"><h3>${S.a} ${MV_ACC[S.a - 1]} — ${escHtml(MV_ACC_KO[S.a - 1])}
      <span class="mt-sp"></span><button type="button" class="mt-btn ${_vt.mode === 'r' ? 'on' : ''}" data-mt="vt:m:r">기준 대비 %</button><button type="button" class="mt-btn ${_vt.mode === 'v' ? 'on' : ''}" data-mt="vt:m:v">값</button></h3>
      <canvas id="vt-chart" style="height:230px"></canvas>
      <div class="mt-scroll"><table class="mt-nw"><tr><th>항목</th><th class="n">비행</th><th class="n">기준</th><th class="n">최근</th><th class="n">변화</th><th class="n">10비행당</th><th>판정</th><th>까닭</th></tr>
      ${its.map(it => `<tr data-mt="vt:i:${it.k}" class="${it.k === _vt.item ? 'vt-on' : ''}"><td><span class="vt-key" style="background:${col.get(it.k)}"></span>${escHtml(_mvName(it.k))}</td><td class="n">${it.n}</td>
        <td class="n">${_mvF(it.base)}</td><td class="n">${_mvF(it.last)}</td><td class="n">${_vtPct(it.ratio)}</td><td class="n">${Number.isFinite(it.slope) ? (it.slope >= 0 ? '+' : '') + _mvF(it.slope) : '—'}</td><td>${_vtLvTxt(it.lv)}</td><td class="mt-dim">${escHtml(it.why)}</td></tr>`).join('')}</table></div>
      <div class="mt-note">${_vt.item ? `굵은 선 = ${escHtml(_mvName(_vt.item))} · 회색 띠 = 마지막 비행 앞 평균 ± 2σ${_mvLimOf(_vt.item, mtLim()) > 0 ? ' · 빨간 점선 = 한계(⚙ 기준)' : ''} — 같은 줄을 다시 누르면 모두 봅니다.` : '줄을 누르면 그 항목을 굵게 보고 평균 ± 2σ 띠를 그립니다.'}
        기준 대비 % — 처음 비행들의 평균을 100% 로 놓아 단위가 다른 항목도 함께 견줍니다. 단위는 ips 로 보입니다(확인 필요).</div></div>`;
  }
  // 고른 센서의 꺾은선 — x = 비행(날짜) · 기준 대비 % 또는 값 · 고른 항목은 굵게 + 평균 ± 2σ 띠 · 한계
  function mtVtDraw() {
    const c = document.getElementById('vt-chart'); if (!c) return;
    const fit = canvasFit(c, { k: _mt.fz }); if (!fit) return;
    const { W, H, d } = fit, g = c.getContext('2d'), D = _vtData(), S = D.sens.find(s => s.a === _vt.sens); if (!S) return;
    const its = S.its.slice().sort((x, y) => _mvName(x.k).localeCompare(_mvName(y.k), 'ko')), col = new Map(its.map((it, i) => [it.k, VT_COL[i % VT_COL.length]]));
    const rel = _vt.mode === 'r', val = (it, v) => (rel ? (it.base > 0 ? v / it.base * 100 : NaN) : v), sel = its.find(it => it.k === _vt.item), shown = sel && !rel ? [sel] : its;
    const all = shown.flatMap(it => it.v.map(v => val(it, v))).filter(Number.isFinite);
    // ⇆ 2분할 — 다른 쪽 호기의 같은 센서 · 항목 값도 세로 눈금에 넣는다(두 쪽 같은 눈금)
    const ext = _mt.cmp && _mt.cmpPair && document.querySelector('#mt-body .mt-cmp') ? _mt.cmpPair.filter(t => t !== _mt.trTail) : [];
    ext.forEach(t => { const S2 = _mtWithTail(t, _vtData).sens.find(x => x.a === _vt.sens); if (!S2) return;
      S2.its.filter(it => !(sel && !rel) || it.k === sel.k).forEach(it => it.v.forEach(v => { const y = val(it, v); if (Number.isFinite(y)) all.push(y); })); });
    g.fillStyle = '#0a1016'; g.fillRect(0, 0, W, H); g.font = `${10 * d}px sans-serif`;
    if (!all.length) { g.fillStyle = '#8fa6b6'; g.fillText('값이 없습니다', 40 * d, H / 2); return; }
    const n = D.rows.length, lim = sel ? _mvLimOf(sel.k, mtLim()) : 0;
    let band = null;
    if (sel) { const f = sel.v.filter(Number.isFinite), prev = f.slice(0, -1); if (prev.length >= 2) { const m = _mtMean(prev), sd = _mtSd(prev); band = [val(sel, m - 2 * sd), val(sel, m), val(sel, m + 2 * sd)]; } }
    let mn = Math.min(...all, rel ? 100 : 0, band ? band[0] : Infinity), mx = Math.max(...all, rel ? 100 : 0, band ? band[2] : -Infinity, lim > 0 && !rel ? lim : -Infinity);
    if (mx - mn < 1e-6) mx = mn + 1; const pad = (mx - mn) * 0.08; mn -= pad; mx += pad;
    const pl = 48 * d, pr = W - 10 * d, pt = 8 * d, pb = H - 18 * d;
    const X = i => (n < 2 ? (pl + pr) / 2 : pl + i / (n - 1) * (pr - pl)), Y = v => pb - (v - mn) / (mx - mn) * (pb - pt);
    g.strokeStyle = '#1e2a36'; g.lineWidth = d; for (let k = 0; k <= 4; k++) { const y = pt + (pb - pt) * k / 4; g.beginPath(); g.moveTo(pl, y); g.lineTo(pr, y); g.stroke(); }
    if (band) { g.fillStyle = 'rgba(143,166,182,.16)'; g.fillRect(pl, Y(band[2]), pr - pl, Math.max(1, Y(band[0]) - Y(band[2]))); g.strokeStyle = 'rgba(143,166,182,.5)'; g.beginPath(); g.moveTo(pl, Y(band[1])); g.lineTo(pr, Y(band[1])); g.stroke(); }
    mtMxMarks(g, D.rows.map(r => r.t0), X, pt, pb, d, D.tail);   // 🔧 정비 기록(80m)
    if (rel) { g.strokeStyle = '#5a6a78'; g.setLineDash([4 * d, 3 * d]); g.beginPath(); g.moveTo(pl, Y(100)); g.lineTo(pr, Y(100)); g.stroke(); g.setLineDash([]); }
    if (lim > 0 && !rel) { g.strokeStyle = '#ff3a2a'; g.setLineDash([6 * d, 4 * d]); g.lineWidth = 1.5 * d; g.beginPath(); g.moveTo(pl, Y(lim)); g.lineTo(pr, Y(lim)); g.stroke(); g.setLineDash([]); }
    g.fillStyle = '#8fa6b6'; g.textAlign = 'right'; g.textBaseline = 'middle';
    const fmt = v => (rel ? Math.round(v) + '%' : _mvF(v));
    for (let k = 0; k <= 4; k++) { const v = mx - (mx - mn) * k / 4; g.fillText(fmt(v), pl - 4 * d, Y(v)); }
    g.textAlign = 'center'; g.textBaseline = 'top';
    const every = Math.max(1, Math.ceil(n / 8));
    D.rows.forEach((r, i) => { if (i % every === 0 || i === n - 1) { g.textAlign = i === n - 1 && n > 1 ? 'right' : i === 0 && n > 1 ? 'left' : 'center'; g.fillText(_vtDay(r.t0).slice(5), X(i), pb + 4 * d); } });
    const line = (it, w, a) => {
      g.globalAlpha = a; g.strokeStyle = col.get(it.k); g.lineWidth = w * d; g.beginPath(); let on = false;
      it.v.forEach((v, i) => { const y = val(it, v); if (!Number.isFinite(y)) { on = false; return; } if (on) g.lineTo(X(i), Y(y)); else { g.moveTo(X(i), Y(y)); on = true; } });
      g.stroke(); g.fillStyle = col.get(it.k);
      it.v.forEach((v, i) => { const y = val(it, v); if (Number.isFinite(y)) { g.beginPath(); g.arc(X(i), Y(y), (w > 2 ? 3 : 1.8) * d, 0, 7); g.fill(); } });
      g.globalAlpha = 1;
    };
    shown.filter(it => it !== sel).forEach(it => line(it, 1.3, sel ? 0.25 : 0.9));
    if (sel) line(sel, 2.6, 1);
  }
  function mtVtClick(v) {
    const [a, x] = [v.slice(0, v.indexOf(':')), v.slice(v.indexOf(':') + 1)];
    if (a === 's') { _vt.sens = +x; _vt.item = ''; }
    else if (a === 'm') _vt.mode = x === 'v' ? 'v' : 'r';
    else if (a === 'i') {
      if (_vt.item === x) _vt.item = '';
      else { const D = _vtData(), it = D.items.get(x); _vt.item = x; if (it) _vt.sens = it.acc; }
    }
    _mtBody();
    if (a === 'i' || a === 's') { const el = document.getElementById('vt-sens'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); }
  }
  function mtVtSet(k, v, el) {
    if (k === 'tail') { _mt.trTail = v; _vt.sens = 0; _vt.item = ''; }
    else if (k === 'reg') { _vt.reg = +v; _vt.item = ''; }
    else if (k === 'n') _vt.n = +v;
    else if (k === 'all') _vt.all = !!(el && el.checked);
    _mtBody();
  }
  Object.assign(self, { mtVtHtml, mtVtDraw, mtVtClick, mtVtSet });   // 내놓는 이름 — 80b-maint-ui.js(MT_PAGE vt · _mtClick vt: · data-mtvt)
})();
