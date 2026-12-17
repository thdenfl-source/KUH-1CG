'use strict';
// 🔧 정비 — 🌀 로터 · 구동계(분석 강화 ⑬~⑱) — 쌓인 진동 요약(80d mtVibSum · 엔진 추세 s.vib)으로
//   ⑬ 주로터 1R · 꼬리로터 1T 극좌표 추세(크기 · 위상이 비행마다 어디로 가나 · 기준 벡터에서 얼마나 멀어졌나)
//   ⑭ 블레이드마다 높이(트랙) · 래그 추세
//   ⑮ 구동계 지도 — 기체 옆모습에 MGB · 꼬리 구동축 행어 1~6 · 중간 · 꼬리 기어박스 · 엔진을 판정 색으로
//   ⑯ 기어박스 지표 행렬 — 부품 × 지표(SIG · SO1 · SO2 · M6 / M6e · EB)를 이 호기의 평소에서 벗어난 σ 로
//   ⑰ 진동 vs 비행 조건 — 순항 IAS · 외기 · 연료량 · 순항 토크와의 상관 · 조건 몫을 지운 진동 추세
//   ⑱ 진단 길잡이 — 🏥 기체 건강의 판정에서 함께 오른 지표를 묶어 의심 부위 · 확인할 것(정비 참고용 — 교범 고장 탐구가 먼저)

(() => {   // 관리 10 — 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const _ra = { sec: 'pol', fam: 'mr', reg: 4, ch: 'V', w: 'a', it: 'mr|4|V|1', cx: 'ci' };
  const RA_SEC = [['pol', '🎯 1R · 1T 극좌표'], ['bl', '🪶 블레이드'], ['map', '🗺 구동계 지도'], ['gm', '▦ 기어박스 행렬'], ['cd', '📐 진동 vs 비행 조건'], ['dx', '🧭 진단 길잡이']];
  const RA_CX = [['ci', '순항 IAS', 'kt', r => r.ana && r.ana.pw && r.ana.pw.ci], ['oat', '외기(OAT)', '°C', r => r.pm && r.pm.oat], ['fq', '시작 연료량', 'lb', r => r.ana && r.ana.pw && r.ana.pw.fq0], ['cr', '순항 토크', '%', r => r.ana && r.ana.pw && r.ana.pw.cr]];
  const RA_BLC = ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff', '#e040fb', '#ffab40'];   // 블레이드 색(1~6)
  const _fin = Number.isFinite;
  const _day = t => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
  // 구동계 자리 — [열쇠, 이름, 부품 번호들, x, y]
  const RA_LOC = [['mgb', 'MGB 주 기어박스', null, 236, 78], ...[1, 2, 3, 4, 5, 6].map(k => [`h${k}`, `꼬리 구동축 행어 ${k}`, [136 + k, 323 + k], 300 + (k - 1) * 34, 84 + (k - 1) * 1.2]),
    ['igb', '중간 기어박스(IGB)', [133, 134, 320, 321], 512, 92], ['tgb', '꼬리 기어박스(TGB)', [135, 136, 322, 323], 566, 42], ['e1', '1번 엔진', 'en1', 196, 52], ['e2', '2번 엔진', 'en2', 262, 52]];
  const _tailComp = new Set(RA_LOC.filter(l => Array.isArray(l[2])).flatMap(l => l[2]));

  appStyleAdd('maint-ra', String.raw`
#mt-wrap .ra-map svg { width: 100%; max-width: 760px; display: block; margin: 0 auto; }
#mt-wrap .ra-map svg text { font: 11px sans-serif; fill: #cfe6f5; }
#mt-wrap .ra-map svg .lc { cursor: pointer; }
#mt-wrap table.ra-gm td.c { text-align: center; font-size: 11px; min-width: 52px; }
#mt-wrap .ra-dx { border-left: 4px solid #4a5a68; padding: 6px 10px; margin: 6px 0; background: #0a1118; border-radius: 4px; }
#mt-wrap .ra-dx b { font-size: 13px; }
#mt-wrap .ra-dx ul { margin: 4px 0 0 18px; padding: 0; }
`);

  // ── 자료 ──
  const _rows = () => { const { tails, tail } = mxTail(); return { tails, tail, rows: mxRows(tail).filter(r => r.vib) }; };
  const _rot = (r, fam, reg) => r.vib && r.vib[fam] && r.vib[fam][reg];
  function _regs(rows, fam) { const c = {}; rows.forEach(r => Object.keys((r.vib && r.vib[fam]) || {}).forEach(k => { c[k] = (c[k] || 0) + 1; })); return Object.keys(c).map(Number).sort((a, b) => a - b); }
  // 1R 벡터들 — [{ r, a(크기), p(위상 °) }]
  function _vecs(rows, fam, reg, ch) { const out = []; rows.forEach(r => { const o = _rot(r, fam, reg); if (o && o[ch] && _fin(o[ch][0]) && _fin(o[ch + 'p'])) out.push({ r, a: o[ch][0], p: o[ch + 'p'] }); }); return out; }
  const _xy = (a, p) => [a * Math.sin(p * Math.PI / 180), a * Math.cos(p * Math.PI / 180)];   // 0° 위 · 시계 방향
  function _vecStat(V) {
    if (V.length < 2) return null;
    const nb = Math.max(1, Math.min(5, Math.ceil(V.length / 3))), B = V.slice(0, nb).map(v => _xy(v.a, v.p)), bx = _mtMean(B.map(b => b[0])), by = _mtMean(B.map(b => b[1]));
    const L = V[V.length - 1], [lx, ly] = _xy(L.a, L.p), d = Math.hypot(lx - bx, ly - by), ba = Math.hypot(bx, by), bp = (Math.atan2(bx, by) * 180 / Math.PI + 360) % 360;
    let dp = L.p - bp; dp = ((dp + 540) % 360) - 180;
    return { nb, ba, bp, last: L, d, dp };
  }

  // ── ⑬ 극좌표 ──
  function _polHtml(rows) {
    const fam = _ra.fam, regs = _regs(rows, fam), reg = regs.includes(_ra.reg) ? _ra.reg : regs.includes(4) ? 4 : regs[0], chs = fam === 'mr' ? ['L', 'V', 'A'] : ['R', 'X'];
    let ch = chs.includes(_ra.ch) ? _ra.ch : chs[fam === 'mr' ? 1 : 0];
    if (!_vecs(rows, fam, reg, ch).length) ch = chs.find(c => _vecs(rows, fam, reg, c).length) || ch;   // 위상이 있는 센서로
    _ra.reg = reg; _ra.ch = ch;
    const V = _vecs(rows, fam, reg, ch), st = _vecStat(V), u = fam === 'mr' ? 'R' : 'T';
    const sel = `<div class="mt-tools"><label>로터 <select data-mtx="ra.fam"><option value="mr" ${fam === 'mr' ? 'selected' : ''}>주로터 1R</option><option value="tr" ${fam === 'tr' ? 'selected' : ''}>꼬리로터 1T</option></select></label>
      <label>체제 <select data-mtx="ra.reg">${(regs.length ? regs : [4]).map(r => `<option value="${r}" ${r === reg ? 'selected' : ''}>${escHtml(MV_REG[r] || String(r))}</option>`).join('')}</select></label>
      <label>센서 <select data-mtx="ra.ch">${chs.map(c => `<option value="${c}" ${c === ch ? 'selected' : ''}>${{ L: 'LAT 좌우', V: 'VERT 상하', A: 'AVERT 상하 2', R: 'RAD 반경', X: 'AXL 축' }[c]}</option>`).join('')}</select></label></div>`;
    const tbl = V.slice(-6).reverse().map(v => `<tr><td class="n">${_day(v.r.t0)}</td><td class="n">${_mvF(v.a)}</td><td class="n">${v.p}°</td></tr>`).join('');
    return `${sel}<div class="mt-grid"><div class="mt-card"><h3>⑬ ${fam === 'mr' ? '주로터' : '꼬리로터'} 1${u} 벡터 — ${escHtml(MV_REG[reg] || String(reg))} · ${V.length}비행</h3><canvas id="mt-ra-pol" style="height:330px"></canvas>
      <div class="mt-note">가운데에서 먼 만큼 크기 · 각도는 위상(0° 위 · 시계 방향). 엷은 점 = 옛 비행 → 밝은 점 = 최근 · 큰 원 = 마지막 · ✚ = 처음 ${st ? st.nb : ''}비행 평균(기준 벡터).</div></div>
      <div class="mt-card"><h3>기준 벡터에서 움직임</h3>${st ? `<div class="mt-kv"><span>기준(처음 ${st.nb}비행)</span><div>${_mvF(st.ba)} ∠${Math.round(st.bp)}°</div>
        <span>마지막</span><div>${_mvF(st.last.a)} ∠${st.last.p}° <span class="mt-dim">${_day(st.last.r.t0)}</span></div>
        <span>벡터 차</span><b class="${st.ba > 0 && st.d > st.ba * 0.5 ? 'mt-cau' : ''}">${_mvF(st.d)}</b><span>위상 변화</span><div class="${Math.abs(st.dp) > 45 ? 'mt-cau' : ''}">${st.dp >= 0 ? '+' : ''}${Math.round(st.dp)}°</div></div>`
        : '<div class="mt-dim">비행 2번부터 봅니다.</div>'}
        <div class="mt-scroll" style="margin-top:6px"><table><tr><th>날짜</th><th class="n">크기</th><th class="n">위상</th></tr>${tbl}</table></div>
        <div class="mt-note">크기는 그대로인데 위상만 돌면(벡터 차가 큼) 크기 추세만으로는 놓치는 변화입니다 — 블레이드 조정 · 부품 교환 뒤라면 🔧 정비 기록과 견줍니다.
          ${fam === 'mr' ? 'VERT 1R 은 트랙(피치 링크 · 탭) · LAT 1R 은 질량 불균형(밸런스 무게)과 주로 닿아 있습니다.' : '1T RAD 는 꼬리로터 불균형 · AXL 은 피치(트랙)와 닿아 있습니다.'}</div></div></div>`;
  }
  function _polDraw(rows) {
    const c = document.getElementById('mt-ra-pol'); if (!c) return;
    const fit = canvasFit(c, { k: _mt.fz }); if (!fit) return;
    const { W, H, d } = fit, g = c.getContext('2d'), V = _vecs(rows, _ra.fam, _ra.reg, _ra.ch), st = _vecStat(V), L = mtLim(), lim = _ra.fam === 'mr' ? L.vMr1 : L.vTr1;
    g.fillStyle = '#0a1016'; g.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 22 * d;
    let mx = V.reduce((m, v) => Math.max(m, v.a), 0); if (lim > 0) mx = Math.max(mx, lim); if (!(mx > 0)) mx = 1; mx *= 1.1;
    g.strokeStyle = '#22313f'; g.lineWidth = d; g.fillStyle = '#6f8494'; g.font = `${10 * d}px sans-serif`; g.textAlign = 'left'; g.textBaseline = 'bottom';
    for (let k = 1; k <= 4; k++) { const rr = R * k / 4; g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.stroke(); g.fillText(_mvF(mx * k / 4), cx + 3 * d, cy - rr); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let a = 0; a < 360; a += 30) { const [x, y] = _xy(1, a); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + x * R, cy - y * R); g.stroke(); g.fillText(`${a}°`, cx + x * (R + 12 * d), cy - y * (R + 12 * d)); }
    if (lim > 0) { g.strokeStyle = '#ff3a2a'; g.setLineDash([6 * d, 4 * d]); g.beginPath(); g.arc(cx, cy, R * lim / mx, 0, 7); g.stroke(); g.setLineDash([]); }
    if (!V.length) { g.fillStyle = '#8fa6b6'; g.fillText('이 체제 · 센서의 1R 값이 없습니다', cx, cy); return; }
    const P = V.map(v => { const [x, y] = _xy(v.a / mx * R, v.p); return [cx + x, cy - y]; });
    g.strokeStyle = 'rgba(94,200,255,.35)'; g.lineWidth = d; g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    P.forEach(([x, y], i) => { const f = V.length < 2 ? 1 : i / (V.length - 1); g.fillStyle = `rgba(${Math.round(80 + 175 * f)},${Math.round(140 + 60 * f)},${Math.round(160 + 40 * f)},${0.35 + 0.65 * f})`; g.beginPath(); g.arc(x, y, (i === P.length - 1 ? 6 : 3) * d, 0, 7); g.fill(); });
    const [lx, ly] = P[P.length - 1]; g.strokeStyle = '#ffd54f'; g.lineWidth = 2 * d; g.beginPath(); g.arc(lx, ly, 8 * d, 0, 7); g.stroke();
    if (st) { const [bx, by] = _xy(st.ba / mx * R, st.bp), x = cx + bx, y = cy - by; g.strokeStyle = '#3ecf6e'; g.lineWidth = 2 * d; g.beginPath(); g.moveTo(x - 6 * d, y); g.lineTo(x + 6 * d, y); g.moveTo(x, y - 6 * d); g.lineTo(x, y + 6 * d); g.stroke();
      g.setLineDash([3 * d, 3 * d]); g.beginPath(); g.moveTo(x, y); g.lineTo(lx, ly); g.stroke(); g.setLineDash([]); }
  }

  // ── ⑭ 블레이드 ──
  function _blData(rows) {
    const regs = _regs(rows, 'mr').filter(r => rows.some(x => { const o = _rot(x, 'mr', r); return o && o.bh; })), reg = regs.includes(_ra.reg) ? _ra.reg : regs.includes(4) ? 4 : regs[0];
    const nb = rows.reduce((m, r) => { const o = _rot(r, 'mr', reg); return Math.max(m, o && o.bh ? o.bh.length : 0); }, 0);
    const dev = k => [...Array(nb).keys()].map(b => rows.map(r => { const o = _rot(r, 'mr', reg), a = o && o[k]; if (!a || !_fin(a[b])) return NaN; const m = _mtMean(a.filter(_fin)); return a[b] - m; }));
    return { regs, reg, nb, bh: dev('bh'), bl: dev('bl') };
  }
  function _blHtml(rows) {
    const D = _blData(rows);
    if (!D.nb) return '<div class="mt-card">블레이드 트래커 자료(블레이드마다 높이 · 래그)가 있는 비행이 없습니다.</div>';
    const ev = (a, k) => a.map((v, b) => ({ b, e: mxEval(v, 0, null, null) }));
    const line = (a, u) => ev(a).map(({ b, e }) => `<span style="color:${RA_BLC[b % 6]}">블레이드 ${b + 1}</span> ${e.n ? `${_mvF(e.last)}${u}${e.why ? ` <b class="mt-cau">${escHtml(e.why)}</b>` : ''}` : '—'}`).join(' · ');
    return `<div class="mt-tools"><label>체제 <select data-mtx="ra.reg">${D.regs.map(r => `<option value="${r}" ${r === D.reg ? 'selected' : ''}>${escHtml(MV_REG[r] || String(r))}</option>`).join('')}</select></label></div>
    <div class="mt-grid"><div class="mt-card"><h3>⑭ 블레이드 높이(트랙) — 블레이드 평균에서 벗어난 몫</h3><canvas id="mt-ra-bh" style="height:190px"></canvas><div class="mt-note">${line(D.bh, '')}</div></div>
      <div class="mt-card"><h3>⑭ 블레이드 래그 — 블레이드 평균에서 벗어난 몫</h3><canvas id="mt-ra-bl" style="height:190px"></canvas><div class="mt-note">${line(D.bl, '')}</div></div>
      <div class="mt-card"><h3>⑭ 트랙 · 래그 벌어짐(가장 높은 − 가장 낮은)</h3><canvas id="mt-ra-tk" style="height:190px"></canvas>
        <div class="mt-note">한 블레이드만 꾸준히 위 · 아래로 가면 그 블레이드의 피치 링크 · 탭 · 손상(습기 · 앞전)을, 래그가 벌어지면 래그 댐퍼(엘라스토머)를 살펴봅니다. 단위는 HUMS 값 그대로(확인 필요).</div></div></div>`;
  }
  function _blDraw(rows, tail) {
    const D = _blData(rows); if (!D.nb) return;
    const S = a => a.map((v, b) => ({ v, c: RA_BLC[b % 6], n: `B${b + 1}` }));
    mxChart('mt-ra-bh', rows, S(D.bh), { zero: true, tail }); mxChart('mt-ra-bl', rows, S(D.bl), { zero: true, tail });
    mxChart('mt-ra-tk', rows, [{ v: rows.map(r => { const o = _rot(r, 'mr', D.reg); return o && _fin(o.tk) ? o.tk : NaN; }), n: '트랙', c: '#4fc3f7' }, { v: rows.map(r => { const o = _rot(r, 'mr', D.reg); return o && _fin(o.lg) ? o.lg : NaN; }), n: '래그', c: '#ff7a59' }], { tail });
  }

  // ── ⑮ 구동계 지도 · ⑯ 기어박스 행렬 ──
  function _keysOf(rows, w) { const K = new Set(); rows.forEach(r => Object.keys(mxVib(r)).forEach(k => { if (k.startsWith(`cp|${w}|`) || k.startsWith(`en|${w}|`)) K.add(k); })); return [...K]; }
  function _cells(rows, w) {
    const T = rows.map(r => r.t0), L = mtLim();
    return _keysOf(rows, w).map(k => { const v = rows.map(r => { const x = mxVib(r)[k]; return _fin(x) ? x : NaN; }); return { k, v, e: mxEval(v, 1, _mvLimOf(k, L) || null, T), j: _mvJudge(k) }; });
  }
  const _locOf = k => { const p = k.split('|'); if (p[0] === 'en') return `e${p[2]}`; const c = +p[2]; const l = RA_LOC.find(x => Array.isArray(x[2]) && x[2].includes(c)); return l ? l[0] : _tailComp.has(c) ? '' : 'mgb'; };
  function _mapHtml(rows) {
    const C = _cells(rows, _ra.w), by = {}; C.forEach(c => { if (!c.j) return; const l = _locOf(c.k); if (!l) return; (by[l] || (by[l] = [])).push(c); });
    const worst = l => (by[l] || []).slice().sort((a, b) => (MX_LV[b.e.lv][3] - MX_LV[a.e.lv][3]) || ((b.e.z || 0) - (a.e.z || 0)))[0];
    const dot = ([k, n, , x, y]) => { const w = worst(k), lv = w ? w.e.lv : '', col = MX_LV[lv][2];
      return `<g class="lc" data-mt="ra:loc:${k}"><title>${escHtml(n)}${w ? ` — ${escHtml(_mvName(w.k))} ${_mvF(w.e.last)}${w.e.why ? ' · ' + escHtml(w.e.why) : ''}` : ' — 자료 없음'}</title>
        <circle cx="${x}" cy="${y}" r="${k.startsWith('h') ? 9 : 13}" fill="${col}" fill-opacity="${lv ? 0.85 : 0.3}" stroke="${_ra.loc === k ? '#5ec8ff' : '#0a1016'}" stroke-width="${_ra.loc === k ? 3 : 1.5}"/>
        <text x="${x}" y="${y + (k.startsWith('h') ? 22 : 27)}" text-anchor="middle">${k.startsWith('h') ? k.slice(1) : k === 'mgb' ? 'MGB' : k === 'igb' ? 'IGB' : k === 'tgb' ? 'TGB' : k === 'e1' ? 'ENG 1' : 'ENG 2'}</text></g>`; };
    const svg = `<svg viewBox="0 0 640 170" role="img" aria-label="구동계 지도">
      <path d="M60 110 Q70 60 150 52 L290 58 Q300 62 300 76 L300 96 Q290 128 220 132 L110 132 Q66 130 60 110 Z" fill="#14212c" stroke="#33485a"/>
      <path d="M300 74 L520 86 L560 30 L578 30 L548 104 L300 100 Z" fill="#111c26" stroke="#33485a"/>
      <line x1="236" y1="40" x2="236" y2="22" stroke="#4a5a68" stroke-width="3"/><line x1="120" y1="20" x2="352" y2="20" stroke="#4a5a68" stroke-width="3"/>
      <line x1="244" y1="80" x2="512" y2="92" stroke="#4a5a68" stroke-width="2" stroke-dasharray="4 3"/><line x1="512" y1="92" x2="566" y2="42" stroke="#4a5a68" stroke-width="2" stroke-dasharray="4 3"/>
      <circle cx="566" cy="42" r="24" fill="none" stroke="#33485a" stroke-dasharray="2 3"/>
      ${RA_LOC.map(dot).join('')}</svg>`;
    const sel = RA_LOC.find(l => l[0] === _ra.loc), its = sel ? (by[sel[0]] || []).slice().sort((a, b) => (MX_LV[b.e.lv][3] - MX_LV[a.e.lv][3]) || ((b.e.z || 0) - (a.e.z || 0))) : [];
    return `<div class="mt-tools"><label>받은 때 <select data-mtx="ra.w"><option value="a" ${_ra.w === 'a' ? 'selected' : ''}>비행</option><option value="g" ${_ra.w === 'g' ? 'selected' : ''}>지상</option></select></label></div>
    ${mt3dHtml('ra', mxSys(mxRows(mxTail().tail)), mxRows(mxTail().tail), '')}
    <div class="mt-card wide ra-map"><h3>⑮ 구동계 지도 — 자리마다 가장 나쁜 판정(${rows.length}비행 · 마지막 비행)</h3>${svg}
      <div class="mt-note">${['exc', 'cau', 'wat', 'ok'].map(k => `${MX_LV[k][0]} ${MX_LV[k][1]}`).join(' · ')} — 점을 누르면 그 자리의 지표를 아래에 보입니다. 꼬리 구동축 행어는 SO1(축 1회전 불균형) · 베어링(EB) 지표가 먼저 오릅니다.</div></div>
    ${sel ? `<div class="mt-card wide"><h3>${escHtml(sel[1])} — 지표 ${its.length}개</h3>${its.length ? `<div class="mt-grid">${its.slice(0, 8).map((c, i) => mxMetHtml(`mt-ra-loc${i}`, { n: _mvName(c.k), u: '', e: c.e })).join('')}</div>` : '<div class="mt-dim">이 자리의 진동 자료가 없습니다.</div>'}</div>` : ''}`;
  }
  function _mapDraw(rows, tail) {
    const sel = RA_LOC.find(l => l[0] === _ra.loc); if (!sel) return;
    const C = _cells(rows, _ra.w).filter(c => c.j && _locOf(c.k) === sel[0]).sort((a, b) => (MX_LV[b.e.lv][3] - MX_LV[a.e.lv][3]) || ((b.e.z || 0) - (a.e.z || 0)));
    C.slice(0, 8).forEach((c, i) => mxChart(`mt-ra-loc${i}`, rows, [{ v: c.v, n: _mvName(c.k) }], { band: true, lim: c.e && _mvLimOf(c.k, mtLim()) || null, tail }));
  }
  function _gmHtml(rows) {
    const C = _cells(rows, _ra.w).filter(c => c.k.startsWith('cp|')), comp = {};
    C.forEach(c => { const p = c.k.split('|'); (comp[p[2]] || (comp[p[2]] = [])).push(c); });
    const R = Object.entries(comp).map(([id, cs]) => ({ id, cs: cs.sort((a, b) => +a.k.split('|')[3] - +b.k.split('|')[3]), mz: Math.max(...cs.map(c => (_fin(c.e.z) ? c.e.z : -9))) })).sort((a, b) => b.mz - a.mz);
    const zc = z => (!_fin(z) ? '#1a242d' : z >= 4 ? '#ff3a2a' : z >= 3 ? '#ff8a2a' : z >= 2 ? '#ffd54f' : z <= -2 ? '#3a6f9a' : `rgba(62,207,110,${0.15 + Math.min(1, Math.abs(z) / 2) * 0.25})`);
    const rowH = r => { const nm = _mvName(r.cs[0].k).split(' · ')[0], comp = nm.slice(0, nm.lastIndexOf(' ')) || nm;
      return `<tr><td>${escHtml(comp)} <span class="mt-dim">#${r.id}${_tailComp.has(+r.id) ? ' · 꼬리' : ''}</span></td>${[0, 1, 2, 3].map(j => { const c = r.cs.find(x => +x.k.split('|')[3] === j);
        if (!c) return '<td class="c"></td>'; const ind = _mvName(c.k).split(' · ')[0].split(' ').pop(), z = c.e.z;
        return `<td class="c" style="background:${zc(z)};color:${_fin(z) && z >= 2 ? '#111' : '#e6eef5'}" title="${escHtml(_mvName(c.k))} — 최근 ${_mvF(c.e.last)}${_fin(z) ? ` · ${_mtR(z, 1)}σ` : ''}">${ind}<br>${_fin(z) ? (z >= 0 ? '+' : '') + _mtR(z, 1) : '·'}</td>`; }).join('')}</tr>`; };
    return `<div class="mt-tools"><label>받은 때 <select data-mtx="ra.w"><option value="a" ${_ra.w === 'a' ? 'selected' : ''}>비행</option><option value="g" ${_ra.w === 'g' ? 'selected' : ''}>지상</option></select></label></div>
    <div class="mt-card wide"><h3>⑯ 기어박스 지표 행렬 — 부품 ${R.length}개 × 지표 · 마지막 비행이 평소에서 벗어난 σ(벗어남 큰 차례)</h3>
      ${R.length ? `<div class="mt-scroll" style="max-height:520px"><table class="ra-gm mt-nw"><tr><th>부품</th><th colspan="4">지표(기어 SIG · SO1 · SO2 · M6 / 축 M6e · EB)</th></tr>${R.map(rowH).join('')}</table></div>` : '<div class="mt-dim">구동계(TRNACI) 진동 자료가 없습니다.</div>'}
      <div class="mt-note"><span class="hl-key" style="background:#ff3a2a"></span>4σ 넘음<span class="hl-key" style="background:#ff8a2a"></span>3σ<span class="hl-key" style="background:#ffd54f"></span>2σ<span class="hl-key" style="background:#3ecf6e66"></span>평소<span class="hl-key" style="background:#3a6f9a"></span>평소보다 낮음 —
        σ 는 이 호기의 앞 비행들(4번 이상)로 잽니다. 한 부품에서 여러 지표가 함께 오르면 기어 이 · 베어링 손상을 의심해 칩 디텍터 · 오일(SOAP)을 확인합니다.</div></div>`;
  }

  // ── ⑰ 진동 vs 비행 조건 ──
  function _cdItems(rows) { const K = new Set(); rows.forEach(r => Object.keys(mxVib(r)).forEach(k => { if (_mvJudge(k) && !k.startsWith('cp|g') && !k.startsWith('en|g') && !/^(mr|tr)\|1\|/.test(k)) K.add(k); })); return [...K].sort(); }
  const _corr = (x, y) => { const I = []; x.forEach((v, i) => { if (_fin(v) && _fin(y[i])) I.push(i); }); if (I.length < 5) return { n: I.length, r: NaN };
    const mx = _mtMean(I.map(i => x[i])), my = _mtMean(I.map(i => y[i])); let sxy = 0, sxx = 0, syy = 0; I.forEach(i => { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; });
    return { n: I.length, r: sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : NaN, b: sxx > 0 ? sxy / sxx : 0, a: my - (sxx > 0 ? sxy / sxx : 0) * mx }; };
  function _cdData(rows) {
    const items = _cdItems(rows), it = items.includes(_ra.it) ? _ra.it : items.includes('mr|4|V|1') ? 'mr|4|V|1' : items[0];
    const y = rows.map(r => { const v = mxVib(r)[it]; return _fin(v) ? v : NaN; });
    const X = RA_CX.map(([k, n, u, f]) => { const x = rows.map(r => { const v = f(r); return _fin(v) ? v : NaN; }); return { k, n, u, x, c: _corr(x, y) }; });
    const use = X.filter(x => _fin(x.c.r) && x.c.n >= 8), fit = use.length ? mxFit(y, use.map(x => x.x)) : null;
    return { items, it, y, X, fit, cx: X.find(x => x.k === _ra.cx) || X[0] };
  }
  function _cdHtml(rows) {
    const D = _cdData(rows); if (!D.it) return '<div class="mt-card">판정할 진동 항목이 있는 비행이 없습니다.</div>';
    const tag = r => (!_fin(r) ? '—' : Math.abs(r) >= 0.7 ? '강함' : Math.abs(r) >= 0.4 ? '보통' : '약함');
    return `<div class="mt-tools"><label>진동 항목 <select data-mtx="ra.it">${D.items.map(k => `<option value="${k}" ${k === D.it ? 'selected' : ''}>${escHtml(_mvName(k))}</option>`).join('')}</select></label>
      <label>비행 조건 <select data-mtx="ra.cx">${RA_CX.map(([k, n]) => `<option value="${k}" ${k === D.cx.k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <div class="mt-grid"><div class="mt-card"><h3>⑰ ${escHtml(_mvName(D.it))} 대 ${escHtml(D.cx.n)}</h3><canvas id="mt-ra-sc" style="height:240px"></canvas>
      <div class="mt-note">점 = 비행(엷음 → 밝음 = 옛 → 최근) · 선 = 맞춘 직선 · r = 상관(±1 에 가까울수록 조건을 따라 움직임)</div></div>
      <div class="mt-card"><h3>조건마다 상관</h3><div class="mt-scroll"><table><tr><th>조건</th><th class="n">r</th><th>세기</th><th class="n">비행</th></tr>${D.X.map(x => `<tr><td>${x.n}</td><td class="n">${_fin(x.c.r) ? mxF(x.c.r) : '—'}</td><td>${tag(x.c.r)}</td><td class="n">${x.c.n}</td></tr>`).join('')}</table></div>
        <div class="mt-note">상관이 강한 조건이 있으면 그 몫을 지운 값(아래 그림)으로 추세를 봐야 정비로 생긴 변화가 드러납니다 — 예: 1R 이 속도와 함께 커지면 트림 탭, 속도와 상관없이 크면 피치 링크 · 밸런스 쪽.</div></div>
      <div class="mt-card wide"><h3>⑰ 조건 몫을 지운 진동 추세 ${D.fit ? `<span class="mt-dim" style="font-weight:400">· 맞춤 R² ${mxF(D.fit.r2)} · 비행 ${D.fit.n}</span>` : ''}</h3><canvas id="mt-ra-res" style="height:170px"></canvas>
        <div class="mt-note">회색 = 그대로 · 파랑 = 상관이 있는 조건(8비행 넘게 함께 있는 것)을 직선으로 지운 값. ${D.fit ? '' : '조건 값이 모자라 아직 지우지 못했습니다(🔄 저장한 비행 다시 분석 · 비행이 더 모이면).'}</div></div></div>`;
  }
  function _cdDraw(rows, tail) {
    const D = _cdData(rows); if (!D.it) return;
    mxChart('mt-ra-res', rows, [{ v: D.y, n: '그대로', c: '#8fa6b6' }].concat(D.fit ? [{ v: D.fit.res, n: '조건 몫을 지움', c: '#4fc3f7' }] : []), { tail, band: false });
    const c = document.getElementById('mt-ra-sc'); if (!c) return;
    const fit = canvasFit(c, { k: _mt.fz }); if (!fit) return;
    const { W, H, d } = fit, g = c.getContext('2d'), x = D.cx.x, y = D.y, pl = 46 * d, pr = W - 10 * d, pt = 10 * d, pb = H - 22 * d;
    g.fillStyle = '#0a1016'; g.fillRect(0, 0, W, H);
    const I = []; x.forEach((v, i) => { if (_fin(v) && _fin(y[i])) I.push(i); });
    g.fillStyle = '#8fa6b6'; g.font = `${10 * d}px sans-serif`;
    if (I.length < 2) { g.fillText('조건 · 진동이 함께 있는 비행이 모자랍니다', pl, H / 2); return; }
    let x0 = Math.min(...I.map(i => x[i])), x1 = Math.max(...I.map(i => x[i])), y0 = Math.min(...I.map(i => y[i])), y1 = Math.max(...I.map(i => y[i]));
    if (x1 - x0 < 1e-9) { x0 -= 1; x1 += 1; } if (y1 - y0 < 1e-9) { y0 -= 1; y1 += 1; }
    const px = (x1 - x0) * 0.08, py = (y1 - y0) * 0.1; x0 -= px; x1 += px; y0 -= py; y1 += py;
    const X = v => pl + (v - x0) / (x1 - x0) * (pr - pl), Y = v => pb - (v - y0) / (y1 - y0) * (pb - pt);
    g.strokeStyle = '#22313f'; g.lineWidth = d; g.strokeRect(pl, pt, pr - pl, pb - pt);
    g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(_mvF(y1 - py), pl - 4 * d, Y(y1 - py)); g.fillText(_mvF(y0 + py), pl - 4 * d, Y(y0 + py));
    g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(`${_mtR(x0 + px, 1)}`, X(x0 + px), pb + 3 * d); g.fillText(`${_mtR(x1 - px, 1)} ${D.cx.u}`, X(x1 - px), pb + 3 * d); g.fillText(D.cx.n, (pl + pr) / 2, pb + 3 * d);
    const cr = D.cx.c; if (_fin(cr.r)) { g.strokeStyle = '#ffd54f'; g.lineWidth = 1.5 * d; g.beginPath(); g.moveTo(X(x0), Y(cr.a + cr.b * x0)); g.lineTo(X(x1), Y(cr.a + cr.b * x1)); g.stroke(); g.fillStyle = '#ffd54f'; g.textAlign = 'left'; g.fillText(`r = ${mxF(cr.r)}`, pl + 6 * d, pt + 4 * d); }
    I.forEach((i, k) => { const f = I.length < 2 ? 1 : k / (I.length - 1); g.fillStyle = `rgba(79,195,247,${0.3 + 0.7 * f})`; g.beginPath(); g.arc(X(x[i]), Y(y[i]), (k === I.length - 1 ? 5 : 3) * d, 0, 7); g.fill(); });
  }

  // ── ⑱ 진단 길잡이 — 🏥 판정(관찰 이상)을 묶어 의심 부위 · 확인할 것 ──
  const _cmp = k => +k.split('|')[2];
  const RA_DX = [
    ['trk', m => /^mr\|\d\|V\|1$|^mr\|\d\|tk$/.test(m.k), '주로터 트랙(블레이드 높이) 어긋남', '피치 링크 길이 · 트림 탭 · 블레이드 손상 · 습기', '블레이드 트래커로 트랙 확인 · 🌀 진동의 🎯 트랙 · 밸런스 도우미로 조정량 · 블레이드 외관(앞전 · 탭)'],
    ['bal', m => /^mr\|\d\|L\|1$/.test(m.k), '주로터 질량 불균형', '밸런스 무게 · 블레이드 습기 · 허브 부품 · 이물질', '허브 · 블레이드 밸런스 무게 확인 · 🎯 도우미의 무게 조정량'],
    ['lag', m => /^mr\|\d\|lg$/.test(m.k), '블레이드 래그 어긋남', '래그 댐퍼(엘라스토머) 열화 · 누유', '래그 댐퍼 외관 · 누유 · 엘라스토머 균열'],
    ['mrn', m => /^mr\|\d\|[LVA]\|[2-6]$/.test(m.k), '주로터 고차(블레이드 통과) 진동 증가', '진동 흡수기 동조 · 기체 · 장착물 체결 · 스와시플레이트', '진동 흡수기 · 장착물 체결 · 스와시플레이트 베어링 유격'],
    ['trb', m => /^tr\|\d\|R\|1$/.test(m.k), '꼬리로터 불균형', '꼬리로터 밸런스 무게 · 블레이드 손상 · 이물질', '꼬리로터 밸런스 · 블레이드 외관 · 피치 변경 기구 유격'],
    ['trx', m => /^tr\|\d\|X\|1$/.test(m.k), '꼬리로터 피치(트랙) 어긋남', '꼬리로터 피치 링크 · 블레이드 손상', '꼬리로터 트랙 · 피치 링크 · 베어링'],
    ['trn', m => /^tr\|\d\|[RX]\|[2-6]$/.test(m.k), '꼬리로터 고차 진동', '꼬리로터 허브 · 베어링 · 체결', '꼬리로터 허브 · TGB 장착 · 체결'],
    ['hgr', m => /^cp\|/.test(m.k) && ((_cmp(m.k) >= 137 && _cmp(m.k) <= 142) || (_cmp(m.k) >= 324 && _cmp(m.k) <= 329)), '꼬리 구동축 행어', '축 불균형 · 정렬 · 행어 베어링 · 커플링', '🗺 구동계 지도에서 어느 행어인지 · 행어 베어링 온도 · 그리스 · 커플링 · 축 정렬'],
    ['igb', m => /^cp\|/.test(m.k) && [133, 134, 320, 321].includes(_cmp(m.k)), '중간 기어박스(IGB)', '기어 이 · 베어링 손상', 'IGB 칩 디텍터 · 오일 양 · 오일 분석 · 온도'],
    ['tgb', m => /^cp\|/.test(m.k) && [135, 136, 322, 323].includes(_cmp(m.k)), '꼬리 기어박스(TGB)', '기어 이 · 베어링 손상', 'TGB 칩 디텍터 · 오일 양 · 오일 분석 · 온도'],
    ['mgb', m => /^cp\|/.test(m.k), 'MGB 주 기어박스 부품', '기어 이 · 베어링 · 유성 기어 손상', 'MGB 칩 디텍터 · 오일 필터 · 오일 분석(SOAP) · ▦ 기어박스 행렬로 부품 확인'],
    ['eng', m => m.k === 'bb', '엔진 진동', '엔진 베어링 · 축 균형 · 엔진 마운트', '엔진 마운트 · 진동 센서 장착 · 엔진 정비 교범의 진동 점검'],
    ['perf', m => m.k === 'tgtm' || m.k === 'ngm', '엔진 성능 저하(마진 줄어듦)', '압축기 오염 · 연료 노즐 · 블리드 밸브 · T1 · TOT 센서', '압축기 세척 · 성능 점검(PAC) · 🔬 짝 비교로 한쪽 엔진만인지'],
    ['st', m => m.k === 'stpk' || m.k === 'st60', '시동 계통', '시동기 · 점화 · 연료 분사 · 연료 조절', '시동기 · 점화 플러그 · 연료 노즐 · 시동 절차'],
    ['rd', m => m.k === 'rd', '런다운 짧아짐', '회전부 끌림 · 베어링', '엔진 회전부 손으로 돌려 보기 · 베어링 · 칩 디텍터'],
    ['acc', m => m.k === 'acc', '가속 응답 느려짐', '연료 조절(FMU) · 압축기 블리드 · 가변 베인', 'FADEC 기록 · 블리드 밸브 · 가변 베인 작동'],
    ['oil', m => /^oil/.test(m.k), '오일 계통', '오일 펌프 · 필터 막힘 · 베어링 틈 · 냉각기 · 센서', '오일 양 · 필터 · 칩 디텍터 · 오일 냉각기 · 압력 · 온도 센서'],
    ['fuel', m => m.k === 'fqd' || m.k === 'ffd' || m.k === 'ffr', '연료 계통 · 계기', '연료 샘 · 연료량 계기 · 연료 흐름 계기 · 엔진 효율', '연료 계통 누설 · 연료량 · 연료 흐름 센서 교정'],
    ['sen', m => /^sx/.test(m.k), '센서 어긋남', 'T1 · P0 · NP · NR 픽업 · 전파 고도계', '🔬 📡 센서 교차 점검에서 어느 센서인지 · 배선 · 커넥터'],
    ['hums', m => /^hf/.test(m.k), 'HUMS 장비 결함', 'HUMS 센서 · 배선 · 장비', '🩺 HUMS 상태 · 🔬 HUMS 반복 결함 표'],
    ['pw', m => /^pw/.test(m.k), '필요 동력 · 리깅 변화', '로터 효율 · 리깅 · 무게중심 · TQ 센서', '로터 블레이드 앞전 · 조종 계통 리깅 · 무게 · 균형 기록'],
    ['hl', m => m.k === 'hlmx', '센 착지', '착륙 장치 · 기체 구조', '교범의 중착륙 기준 확인 · 착륙 장치 · 기체 점검'],
    ['nr', m => m.k === 'nrsd', 'NR 흔들림 커짐', 'FADEC NR 조절 · 엔진 부하 맞춤', 'FADEC 기록 · 두 엔진 부하 맞춤'],
  ];
  function _dxList(rows) {
    const S = mxSys(rows), G = {};
    S.forEach(s => s.ms.forEach(m => {
      if (MX_LV[m.e.lv][3] < 2) return;
      const d = RA_DX.find(x => x[1](m)); if (!d) return;
      const id = d[0] + (s.k === 'e1' || s.k === 'e2' ? s.k : ''), o = G[id] || (G[id] = { d, s, ms: [], lv: 'ok' });
      o.ms.push(m); if (MX_LV[m.e.lv][3] > MX_LV[o.lv][3]) o.lv = m.e.lv;
    }));
    return Object.values(G).sort((a, b) => (MX_LV[b.lv][3] - MX_LV[a.lv][3]) || (b.ms.length - a.ms.length));
  }
  function _dxHtml(rows) {
    const L = _dxList(rows);
    return `<div class="mt-card wide"><h3>⑱ 진단 길잡이 — ${rows.length}비행 · 마지막 비행 기준</h3>
      ${L.length ? L.map(o => `<div class="ra-dx" style="border-left-color:${MX_LV[o.lv][2]}"><b>${MX_LV[o.lv][0]} ${escHtml(o.d[2])}${o.s.k === 'e1' || o.s.k === 'e2' ? ` — ${escHtml(o.s.n)}` : ''}</b> <span class="mt-dim">근거 ${o.ms.length}개${o.ms.length >= 2 ? ' · 여러 지표가 함께 가리킴' : ''}</span>
        <ul><li>근거: ${o.ms.slice(0, 4).map(m => `${escHtml(m.n)} ${mxF(m.e.last)}${m.u || ''}${m.e.why ? ` (${escHtml(m.e.why)})` : ''}`).join(' · ')}</li>
        <li>의심: ${escHtml(o.d[3])}</li><li>확인: ${escHtml(o.d[4])}</li></ul></div>`).join('')
        : '<div class="mt-ok" style="margin:6px 0">🟢 관찰 이상으로 걸린 지표가 없습니다 — 모든 계통이 이 호기의 평소 안입니다.</div>'}
      <div class="mt-note">🏥 기체 건강에서 🟡 관찰 이상으로 걸린 지표를 계통 · 부위로 묶어 흔한 원인을 적었습니다 — 고장을 정하는 것이 아니라 먼저 볼 곳을 고르는 길잡이입니다.
        정비는 반드시 정비 교범의 고장 탐구 · 점검 절차 · HUMS 지상국 판정을 따르고, 한 비행만 튀었다면 다음 비행에서 되풀이되는지 먼저 봅니다.</div></div>`;
  }

  // ── 화면 ──
  function mtRaHtml() {
    const { tails, tail, rows } = _rows();
    const bar = mxBarHtml(tails, tail), secs = `<div class="an-sec">${RA_SEC.map(([k, n]) => `<button type="button" class="mt-btn ${k === _ra.sec ? 'on' : ''}" data-mt="ra:sec:${k}">${n}</button>`).join('')}</div>`;
    const all = mxRows(tail);
    if (!all.length) return bar + mxNoData();
    if (_ra.sec === 'dx') return bar + secs + _dxHtml(all);
    if (!rows.length) return `${bar}${secs}<div class="mt-card">진동 요약이 있는 비행이 없습니다 — RTBACI · TRNACI · ENGACI 가 든 HUMS 폴더를 열면 쌓입니다.</div>`;
    const body = _ra.sec === 'pol' ? _polHtml(rows) : _ra.sec === 'bl' ? _blHtml(rows) : _ra.sec === 'map' ? _mapHtml(rows) : _ra.sec === 'gm' ? _gmHtml(rows) : _cdHtml(rows);
    return `${bar}${secs}${body}<div class="mt-note">${escHtml(tail)} · 진동 요약이 있는 ${rows.length}비행 — 값은 HUMS 진동 요약 그대로(ips 등 단위는 HUMS 설정을 따름). 판정은 정비 참고용입니다.</div>`;
  }
  function mtRaDraw() {
    const { tail, rows } = _rows(); if (!rows.length) return;
    if (_ra.sec === 'pol') _polDraw(rows); else if (_ra.sec === 'bl') _blDraw(rows, tail); else if (_ra.sec === 'map') { mt3dDraw('ra'); _mapDraw(rows, tail); } else if (_ra.sec === 'cd') _cdDraw(rows, tail);
  }
  function mtRaClick(v) {
    const i = v.indexOf(':'), a = v.slice(0, i), x = v.slice(i + 1);
    if (a === 'sec' && RA_SEC.some(s => s[0] === x)) _ra.sec = x;
    else if (a === 'loc') _ra.loc = _ra.loc === x ? '' : x;
    else if (a === 'v3' || a === 's3') { mt3dClick('ra', a, x); return; }   // 🚁 입체(80p)
    else return;
    _mtBody();
  }
  function mtRaSet(k, v) {
    if (k === 'fam') { _ra.fam = v === 'tr' ? 'tr' : 'mr'; _ra.ch = ''; }
    else if (k === 'reg') _ra.reg = +v;
    else if (k === 'ch') _ra.ch = v;
    else if (k === 'w') _ra.w = v === 'g' ? 'g' : 'a';
    else if (k === 'it') _ra.it = v;
    else if (k === 'cx') _ra.cx = v;
    _mtBody();
  }
  Object.assign(self, { mtRaHtml, mtRaDraw, mtRaClick, mtRaSet });   // 내놓는 이름 — 80b(MT_PAGE ra) · 80m(고르기 · 누름)
})();
