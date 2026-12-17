'use strict';
// 🔧 정비 — 🏥 기체 건강(분석 강화 ① ② ③ ④) — 쌓인 비행 요약(엔진 추세 · 진동 요약 · 80n 계통 요약 s.ana)으로
//   ① 계통마다 🟢🟡🟠🔴 카드(작은 추세 그림 · 까닭) — 누르면 그 계통의 지표 표 · 추세 그림
//   ② 호기 × 계통 지도 · 이상 달력(날마다 '평소와 다른 정도')
//   ③ 평소와 다른 비행 — 지표마다 이 호기의 가운데값 · 퍼짐(MAD)으로 잰 σ 가운데 가장 벗어난 셋의 평균
//   ④ 정비 기록 — 날짜 · 계통 · 내용을 적으면 모든 추세 그림에 🔧 세로선 · 정비 앞뒤 5비행 평균 견줌
//   이 파일은 다른 분석 탭(80n 🔬 계통 분석 · 80o 🌀 로터 · 구동계)이 함께 쓰는 도우미(비행 고르기 · 판정 · 그림 · 정비 표시)도 둔다.
//   판정은 정비 참고용 — 교범 한계가 없는 지표는 이 호기의 앞 비행들을 기준으로 삼는다. 정비 판단은 교범 · 정비 기록 · HUMS 지상국으로 한다.

(() => {   // 관리 10 — 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const _mx = { n: 50, sys: '', arm: '', open: false };
  const MX_N = [[20, '최근 20'], [50, '최근 50'], [100, '최근 100'], [0, '전체']];
  const MX_LV = { exc: ['🔴', '초과 · 한계', '#ff3a2a', 4], cau: ['🟠', '주의 — 평소보다 3σ', '#ff8a2a', 3], wat: ['🟡', '관찰 — 2σ · 한계 다가감', '#ffd54f', 2], ok: ['🟢', '정상', '#3ecf6e', 1], '': ['⚪', '자료 없음', '#4a5a68', 0] };
  const MX_COL = ['#4fc3f7', '#ffb000', '#3ecf6e', '#ff7a59', '#c792ea', '#ffd54f', '#80cbc4', '#f48fb1'];
  const MX_KEY = 'mtMx';   // 정비 기록 — [{ id, tail, t, sys, txt }]
  const _mxDay = t => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
  const _mxFin = Number.isFinite;
  // σ 의 바닥(단위마다) — 비행마다 거의 같은 값(작은 흔들림)이 '10σ' 로 튀지 않게
  const MX_FL = { '%': 0.3, '°C': 2, psi: 1, '초': 0.5, pph: 5, fpm: 30, ft: 5, kt: 1, lb: 5, '개': 0.5 };
  const mxF = v => (!_mxFin(v) ? '—' : _mtR(v, Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2));   // 값 크기에 맞춘 자릿수
  const mxFloor = (u, m) => Math.max(MX_FL[u] || 0, Math.abs(m) * 0.02, 1e-6);

  appStyleAdd('maint-hl', String.raw`
#mt-wrap .hl-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(178px, 1fr)); gap: 8px; }
#mt-wrap .hl-c { border: 1px solid #22313f; border-left: 5px solid #4a5a68; border-radius: 8px; padding: 7px 9px; background: #0a1118; color: inherit; font: inherit; text-align: left; cursor: pointer; min-width: 0; }
#mt-wrap .hl-c.on { outline: 2px solid #5ec8ff; outline-offset: 1px; }
#mt-wrap .hl-c b { display: block; font-size: 13px; }
#mt-wrap .hl-c em { display: block; font-style: normal; font-size: 12px; margin-top: 2px; }
#mt-wrap .hl-c i { display: block; font-style: normal; font-size: 11px; color: #8fa6b6; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#mt-wrap .hl-c svg { display: block; width: 100%; height: 30px; margin: 4px 0 2px; }
#mt-wrap .hl-map td.hl-cell { text-align: center; cursor: pointer; font-size: 12px; min-width: 56px; }
#mt-wrap .hl-cal { display: grid; grid-auto-flow: column; grid-template-rows: repeat(7, 13px); gap: 2px; overflow-x: auto; padding-bottom: 4px; }
#mt-wrap .hl-cal button { width: 13px; height: 13px; border: 0; border-radius: 2px; padding: 0; cursor: pointer; }
#mt-wrap .hl-cal span { width: 13px; height: 13px; border-radius: 2px; background: #111a22; }
#mt-wrap .hl-key { display: inline-block; width: 11px; height: 11px; border-radius: 2px; margin: 0 3px 0 8px; vertical-align: -1px; }
#mt-wrap .hl-mx { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
#mt-wrap .hl-mx input[type=text] { flex: 1 1 220px; min-width: 160px; }
#mt-wrap .hl-bar { display: inline-block; height: 9px; border-radius: 2px; vertical-align: 0; }
#mt-wrap .hl-up { color: #ff8a2a; } #mt-wrap .hl-dn { color: #3ecf6e; }
`);

  // ── 비행 고르기 — 호기 · 기간(모든 분석 탭이 같은 호기 _mt.trTail · 같은 기간) ──
  function mxTails() {
    const c = {}; mtTrendAll().forEach(s => { c[s.tail] = (c[s.tail] || 0) + 1; });
    return c;
  }
  function mxTail() {
    const C = mxTails(), tails = Object.keys(C).sort(); let t = _mt.trTail || mtTl();
    if (!C[t]) t = tails.includes(mtTl()) ? mtTl() : tails.slice().sort((a, b) => C[b] - C[a])[0] || '';
    return { tails, tail: t };
  }
  function mxRows(tail, n = _mx.n) {
    const r = mtTrendAll().filter(s => s.tail === tail).sort((a, b) => a.t0 - b.t0);
    return n > 0 ? r.slice(-n) : r;
  }
  // 위 고르기 줄 — 호기 · 기간 + 탭마다 더하는 칸
  function mxBarHtml(tails, tail, more = '') {
    return `<div class="mt-tools">
      <label>기체 <select data-mtx="mx.tail">${tails.length ? tails.map(t => `<option ${t === tail ? 'selected' : ''}>${escHtml(t)}</option>`).join('') : '<option>—</option>'}</select></label>
      <label>기간 <select data-mtx="mx.n">${MX_N.map(([n, l]) => `<option value="${n}" ${n === _mx.n ? 'selected' : ''}>${l}</option>`).join('')}</select></label>${more}
      <span class="mt-sp"></span><button type="button" class="mt-btn" data-mt="hl:resum" title="이 기기에 저장한 비행을 지금 판으로 다시 분석해 새 분석 값(🔬 · 🏥)을 채웁니다 — 예전에 저장한 비행도 새 그림에 나온다">🔄 저장한 비행 다시 분석</button></div>`;
  }
  const mxNoData = () => `<div class="mt-card">아직 쌓인 비행이 없습니다 — HUMS 를 열면 비행마다 이 기기에 저절로 저장되고 이 탭의 분석에 들어갑니다.
    예전에 저장한 비행은 🔄 저장한 비행 다시 분석으로 새 분석 값을 채웁니다.</div>`;

  // ── 판정 — 값 줄 하나(차례대로 · 마지막이 최근) ──
  //   dir: +1 커지면 나쁨 · −1 작아지면 나쁨 · 0 양쪽. lim: 한계(없으면 null — dir 0 이면 |값| 한계)
  //   초과 = 한계 넘음 · 주의 = 앞 비행 평균에서 3σ · 관찰 = 2σ 또는 맞춘 직선이 20비행 안에 한계에 닿음
  function mxEval(v, dir = 1, lim = null, T = null, u = '') {
    const I = []; v.forEach((x, i) => { if (_mxFin(x)) I.push(i); });
    const o = { n: I.length, lv: '', z: NaN, why: '' }; if (!I.length) return o;
    const last = v[I[I.length - 1]], prev = I.slice(0, -1).map(i => v[i]);
    o.last = last; o.lv = 'ok';
    if (prev.length >= 4) {
      o.m = _mtMean(prev); const sd = _mtSd(prev); o.sd = Math.max(sd, mxFloor(u, o.m));
      const z = (last - o.m) / o.sd; o.z = z;
      const bad = dir > 0 ? z : dir < 0 ? -z : Math.abs(z);
      if (bad > 3) { o.lv = 'cau'; o.why = `평소보다 ${_mtR(Math.abs(z), 1)}σ`; } else if (bad > 2) { o.lv = 'wat'; o.why = `평소보다 ${_mtR(Math.abs(z), 1)}σ`; }
    }
    const st = mtTrendStat(v); o.slope = st.slope;
    if (_mxFin(lim) && lim !== null) {
      const over = dir > 0 ? last > lim : dir < 0 ? last < lim : Math.abs(last) > lim;
      if (over) { o.lv = 'exc'; o.why = `한계 ${_mtR(lim, 1)} 넘음`; }
      else if (T && dir) {
        const p = mtTrendPred(v, T, lim, dir);
        if (p.ok && !p.away && Number.isFinite(p.left) && p.left <= 20 && MX_LV[o.lv][3] < 2) { o.lv = 'wat'; o.why = `약 ${Math.ceil(p.left)}비행 뒤 한계`; }
        o.pred = p;
      }
    }
    return o;
  }
  const mxLvHtml = lv => `<span style="color:${MX_LV[lv][2]}">${MX_LV[lv][0]} ${MX_LV[lv][1].split(' — ')[0]}</span>`;
  const mxWorse = (a, b) => (MX_LV[b.e.lv][3] - MX_LV[a.e.lv][3]) || ((Math.abs(b.e.z) || 0) - (Math.abs(a.e.z) || 0));

  // ── 진동 요약 → 항목 값(_mvMet) 한 번만 ──
  const _mxVm = new WeakMap();
  function mxVib(r) { if (!r.vib) return {}; let M = _mxVm.get(r.vib); if (!M) { M = _mvMet(r.vib); _mxVm.set(r.vib, M); } return M; }
  const _vk = (k, lv) => r => mxVib(r)[k];

  // ── 계통과 지표 — [열쇠, 이름, 그림 글자, 가는 탭, 지표들(rows, L) → [{ k, n, u, f(r), dir, lim }]] ──
  const _eng = j => (rows, L) => [
    { k: 'tgtm', n: `${j + 1}번 TOT 마진(OAT 보정)`, u: '°C', f: r => mtPerfTr(r, 0, L)[j], dir: -1, lim: 0 },
    { k: 'ngm', n: `${j + 1}번 NG 마진(OAT 보정)`, u: '%', f: r => mtPerfTr(r, 1, L)[j], dir: -1, lim: 0 },
    { k: 'stpk', n: `${j + 1}번 시동 최고 TOT`, u: '°C', f: r => r.eng && r.eng[j] && r.eng[j].st && r.eng[j].st.pk, dir: 1, lim: L.tgtSt },
    { k: 'st60', n: `${j + 1}번 시동 NG 60% 까지`, u: '초', f: r => r.eng && r.eng[j] && r.eng[j].st && r.eng[j].st.t60, dir: 1 },
    { k: 'ffr', n: `${j + 1}번 연료 흐름 PERF 대비`, u: '%', f: r => r.ffr && r.ffr[j], dir: 0, lim: L.eDFf },
    { k: 'rd', n: `${j + 1}번 정지 런다운`, u: '초', f: r => r.ana && r.ana.rd && r.ana.rd[j], dir: -1 },
    { k: 'acc', n: `${j + 1}번 가속 응답(NG 90%)`, u: '초', f: r => r.ana && r.ana.ac && r.ana.ac[j], dir: 1 },
    { k: 'bb', n: `${j + 1}번 엔진 진동 BB(비행)`, u: '', f: _vk(`en|a|${j + 1}|0`), dir: 1, lim: L.vEng || null },
  ];
  const _vibK = (keys, rows, L) => keys.filter(k => rows.some(r => _mxFin(mxVib(r)[k]))).map(k => ({ k, n: _mvName(k), u: '', f: _vk(k), dir: 1, lim: _mvLimOf(k, L) || null }));
  const _ana = (k, sub, n, u, dir, lim) => ({ k: k + sub, n, u, dir, lim, f: r => { const a = r.ana && r.ana[k]; const v = a && (typeof sub === 'number' ? a[sub] : sub ? a[sub] : a); return v == null ? NaN : v; } });
  const _oil = j => ({ k: 'oil' + j, n: `${j + 1}번 오일 압력(NG 90% 위)`, u: 'psi', dir: -1, f: r => { const o = r.ana && r.ana.oil && r.ana.oil[j]; return o ? o.hi : NaN; } });
  const _oilT = j => ({ k: 'oilt' + j, n: `${j + 1}번 오일 온도 오름`, u: '°C', dir: 1, f: r => { const o = r.ana && r.ana.oil && r.ana.oil[j]; return o ? o.tr : NaN; } });
  const HL_SYS = [
    ['e1', '1번 엔진', '🔥', 'tr', _eng(0)],
    ['e2', '2번 엔진', '🔥', 'tr', _eng(1)],
    ['mr', '주로터', '🌀', 'ra', (rows, L) => _vibK(['mr|4|V|1', 'mr|4|L|1', 'mr|2|V|1', 'mr|2|L|1', 'mr|5|V|1', 'mr|4|V|4', 'mr|4|tk', 'mr|4|lg', 'mr|2|tk'], rows, L)],
    ['tr', '꼬리로터', '🌀', 'ra', (rows, L) => _vibK(['tr|4|R|1', 'tr|4|X|1', 'tr|2|R|1', 'tr|2|X|1', 'tr|4|R|4'], rows, L)],
    ['dt', '구동계 · 기어박스', '⚙', 'ra', (rows, L) => { const K = new Set(); rows.forEach(r => Object.keys(mxVib(r)).forEach(k => { if (k.startsWith('cp|a|') && _mvJudge(k)) K.add(k); })); return _vibK([...K].sort(), rows, L); }],
    ['oil', '오일', '🛢', 'an', (rows, L) => [_oil(0), _oil(1), _oilT(0), _oilT(1), { k: 'oilp', n: '오일 압력 1 · 2 차(공중)', u: 'psi', dir: 0, lim: L.eDOp, f: r => (r.oil && r.oil[0] && r.oil[1] ? r.oil[0].p - r.oil[1].p : NaN) }]],
    ['fu', '연료', '⛽', 'an', (rows, L) => [_ana('fq', 'd', '연료량 감소 ÷ 연료 흐름 합', '%', 0, L.eDFf), { k: 'ffd', n: 'PERF 대비 1 − 2 차', u: '%', dir: 0, f: r => (r.ffr && _mxFin(r.ffr[0]) && _mxFin(r.ffr[1]) ? r.ffr[0] - r.ffr[1] : NaN) }]],
    ['sn', '센서', '📡', 'an', () => [_ana('sx', 't1', 'T1(외기) 1 − 2 차', '°C', 0, 3), _ana('sx', 'p0', 'P0(기압) 1 − 2 차', 'psi', 0, 0.3), _ana('sx', 'n1', '1번 NP − NR', '%', 0, 2), _ana('sx', 'n2', '2번 NP − NR', '%', 0, 2), _ana('sx', 'rs', 'GPS 고도 − 전파 고도 흔들림', 'ft', 1)]],
    ['hm', 'HUMS 장비', '🩺', 'hs', () => [_ana('hf', 'ne', 'HUMS 오류(ERROR) 수', '개', 1), _ana('hf', 'na', 'HUMS 경보(ALERT) 수', '개', 1)]],
    ['af', '기체 · 동력 · 착륙', '🚁', 'an', () => [_ana('pw', 'hv', '제자리 필요 토크', '%', 1), _ana('pw', 'cr', '순항 필요 토크(100~130kt)', '%', 1), _ana('pw', 'co', '제자리 콜렉티브', '%', 0), _ana('hl', 'mx', '가장 센 착지 강하율', 'fpm', 1, 600), _ana('nr', 'sd', '순항 NR 흔들림(σ)', '%', 1)]],
  ];
  // 계통 하나 판정 → { k, n, ic, tab, ms(지표 + 값 + 판정), w(가장 나쁜 지표), lv }
  function mxSys(rows, L = mtLim()) {
    const T = rows.map(r => r.t0);
    return HL_SYS.map(([k, n, ic, tab, mf]) => {
      const ms = mf(rows, L).map(m => { const v = rows.map(r => { const x = m.f(r); return _mxFin(x) ? x : NaN; }); return { ...m, v, e: mxEval(v, m.dir, m.lim, T, m.u) }; }).filter(m => m.e.n);
      ms.sort(mxWorse);
      return { k, n, ic, tab, ms, w: ms[0], lv: ms.length ? ms[0].e.lv : '' };
    });
  }

  // ── ③ 평소와 다른 비행 — 지표마다 가운데값 · MAD 로 잰 σ(나쁜 쪽만) 가운데 가장 큰 셋의 평균 ──
  function mxAnom(rows, S) {
    const F = [];
    S.forEach(s => s.ms.forEach(m => {
      const a = m.v.filter(_mxFin); if (a.length < 6) return;
      const md = _mtMed(a), mad = _mtMed(a.map(x => Math.abs(x - md))) * 1.4826, sd = Math.max(mad, _mtSd(a) * 0.6, mxFloor(m.u, md));
      F.push({ m, s, md, sd });
    }));
    return rows.map((r, i) => {
      const z = [];
      F.forEach(f => { const x = f.m.v[i]; if (!_mxFin(x)) return; const d = (x - f.md) / f.sd, b = f.m.dir > 0 ? d : f.m.dir < 0 ? -d : Math.abs(d); if (b > 0) z.push({ z: Math.min(b, 10), n: f.m.n, sys: f.s.n, x, u: f.m.u }); });
      z.sort((a, b) => b.z - a.z);
      const top = z.slice(0, 3);
      return { r, i, score: top.length ? _mtMean(top.map(x => x.z)) : NaN, top };
    });
  }
  const mxScC = s => (!_mxFin(s) ? '#2a3a48' : s >= 4 ? '#ff3a2a' : s >= 3 ? '#ff8a2a' : s >= 2 ? '#ffd54f' : '#3ecf6e');

  // ── ④ 정비 기록 ──
  function mxLog() { const a = lsJson(MX_KEY, []); return Array.isArray(a) ? a.filter(e => e && e.id && _mxFin(e.t)).sort((a, b) => a.t - b.t) : []; }
  const mxLogOf = tail => mxLog().filter(e => e.tail === tail);
  function _mxLogAdd() {
    const w = _mtWin.el(), q = s => w.querySelector(`[data-mtxin="${s}"]`), { tail } = mxTail();
    const t = Date.parse((q('t') || {}).value || ''), sys = (q('sys') || {}).value || '', txt = ((q('txt') || {}).value || '').trim().slice(0, 200);
    if (!tail) { _mtSay('먼저 HUMS 를 열어 호기 기록을 쌓아 주세요.', true); return; }
    if (!Number.isFinite(t) || !txt) { _mtSay('정비 날짜 · 시각과 내용을 적어 주세요(예: 1번 엔진 연료 노즐 세척).', true); return; }
    const L = mxLog(); L.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), tail, t, sys, txt });
    lsSetJson(MX_KEY, L);
    _mtSay(`🔧 정비 기록을 더했습니다 — ${escHtml(tail)} · ${_mxDay(t)} · ${escHtml(txt)}`); _mtBody();
  }
  function _mxLogDel(id, b) {
    if (_mx.arm !== id) { _mx.arm = id; if (b) { b.textContent = '한 번 더'; b.classList.add('mt-warn'); } setTimeout(() => { if (_mx.arm === id) _mx.arm = ''; }, 4000); return; }
    _mx.arm = ''; lsSetJson(MX_KEY, mxLog().filter(e => e.id !== id)); _mtSay('정비 기록 하나를 지웠습니다.'); _mtBody();
  }
  // 그림에 🔧 세로선 — T: 비행마다 시각(차례대로) · X(i): 그 비행의 x — 80b 엔진 추세 · 80l 진동 추세도 부른다
  function mtMxMarks(g, T, X, pt, pb, d, tail) {
    if (!T.length || !tail) return;
    const E = mxLogOf(tail); if (!E.length) return;
    g.save(); g.strokeStyle = '#ff9f43'; g.fillStyle = '#ff9f43'; g.lineWidth = d; g.setLineDash([3 * d, 3 * d]); g.font = `${10 * d}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'top';
    E.forEach(e => {
      const k = T.findIndex(t => t >= e.t); if (k <= 0) return;   // 처음 비행 앞이나 마지막 비행 뒤의 정비는 그릴 자리가 없다
      const x = (X(k - 1) + X(k)) / 2; g.beginPath(); g.moveTo(x, pt); g.lineTo(x, pb); g.stroke(); g.fillText('🔧', x, pt);
    });
    g.restore();
  }
  // 정비 앞뒤 — 그 계통 지표마다 앞 5비행 평균 · 뒤 5비행 평균 · 변화(앞 σ 로)
  function mxBeforeAfter(e, rowsAll, L) {
    const sys = HL_SYS.find(s => s[0] === e.sys); if (!sys) return [];
    const B = rowsAll.filter(r => r.t0 < e.t).slice(-5), A = rowsAll.filter(r => r.t0 >= e.t).slice(0, 5);
    if (!B.length || !A.length) return [];
    return sys[4](rowsAll, L).map(m => {
      const b = B.map(m.f).filter(_mxFin), a = A.map(m.f).filter(_mxFin); if (!b.length || !a.length) return null;
      const mb = _mtMean(b), ma = _mtMean(a), sd = Math.max(_mtSd(b), mxFloor(m.u, mb)), dz = (ma - mb) / sd;
      const good = m.dir > 0 ? dz < -1 : m.dir < 0 ? dz > 1 : Math.abs(ma) < Math.abs(mb) && Math.abs(dz) > 1, bad = m.dir > 0 ? dz > 1 : m.dir < 0 ? dz < -1 : Math.abs(ma) > Math.abs(mb) && Math.abs(dz) > 1;
      return { m, mb, ma, dz, good, bad, nb: b.length, na: a.length };
    }).filter(Boolean).sort((x, y) => Math.abs(y.dz) - Math.abs(x.dz));
  }

  // ── 작은 그림(카드) · 추세 그림(캔버스) ──
  function mxSpark(v, c) {
    const I = []; v.forEach((x, i) => { if (_mxFin(x)) I.push(i); }); if (I.length < 2) return '<svg viewBox="0 0 100 30"></svg>';
    let mn = Infinity, mx = -Infinity; I.forEach(i => { mn = Math.min(mn, v[i]); mx = Math.max(mx, v[i]); }); if (mx - mn < 1e-9) { mx += 1; mn -= 1; }
    const X = i => 2 + i / Math.max(1, v.length - 1) * 96, Y = x => 27 - (x - mn) / (mx - mn) * 24, l = I[I.length - 1];
    return `<svg viewBox="0 0 100 30" preserveAspectRatio="none"><polyline fill="none" stroke="${c}" stroke-width="1.6" vector-effect="non-scaling-stroke" points="${I.map(i => `${X(i).toFixed(1)},${Y(v[i]).toFixed(1)}`).join(' ')}"/><circle cx="${X(l).toFixed(1)}" cy="${Y(v[l]).toFixed(1)}" r="2.4" fill="${c}"/></svg>`;
  }
  // 추세 그림 — S: [{ v, c, n }] · o: { lim, band(첫 줄 평균 ± 2σ), zero, tail(🔧 표시), bar(막대) }
  function mxChart(id, rows, S, o = {}) {
    const c = document.getElementById(id); if (!c) return;
    const fit = canvasFit(c, { k: _mt.fz }); if (!fit) return;
    const { W, H, d } = fit, g = c.getContext('2d'), pl = 44 * d, pr = W - 8 * d, pt = 10 * d, pb = H - 16 * d, n = rows.length;
    g.fillStyle = '#0a1016'; g.fillRect(0, 0, W, H);
    let mn = Infinity, mx = -Infinity; S.forEach(s => s.v.forEach(x => { if (_mxFin(x)) { mn = Math.min(mn, x); mx = Math.max(mx, x); } }));
    if (!_mxFin(mn)) { g.fillStyle = '#8fa6b6'; g.font = `${11 * d}px sans-serif`; g.fillText('값이 없습니다 — 🔄 저장한 비행 다시 분석', pl, H / 2); return; }
    const lim = _mxFin(o.lim) ? o.lim : null;
    if (lim !== null && Math.abs(lim - (mn + mx) / 2) < (mx - mn + Math.abs(mx) * 0.2 + 1) * 1.5) { mn = Math.min(mn, lim); mx = Math.max(mx, lim); }
    if (o.zero || o.bar) { mn = Math.min(mn, 0); mx = Math.max(mx, 0); }
    if (mx - mn < 1e-9) { mx += 1; mn -= 1; } const pad = (mx - mn) * 0.1; mn -= pad; mx += pad;
    const X = i => n < 2 ? (pl + pr) / 2 : pl + (o.bar ? (i + 0.5) / n : i / (n - 1)) * (pr - pl), Y = v => pb - (v - mn) / (mx - mn) * (pb - pt);
    // 평균 ± 2σ 띠(첫 줄 · 마지막 앞)
    if (o.band && S[0]) { const a = S[0].v.slice(0, -1).filter(_mxFin); if (a.length >= 4) { const m = _mtMean(a), s = _mtSd(a); g.fillStyle = 'rgba(94,200,255,.08)'; g.fillRect(pl, Y(m + 2 * s), pr - pl, Y(m - 2 * s) - Y(m + 2 * s)); g.strokeStyle = 'rgba(94,200,255,.35)'; g.lineWidth = d; g.beginPath(); g.moveTo(pl, Y(m)); g.lineTo(pr, Y(m)); g.stroke(); } }
    g.fillStyle = '#8fa6b6'; g.font = `${10 * d}px sans-serif`; g.textAlign = 'right'; g.textBaseline = 'middle';
    const dg = Math.abs(mx - mn) < 5 ? 2 : Math.abs(mx - mn) < 50 ? 1 : 0;
    g.fillText(_mtR(mx - pad, dg), pl - 4 * d, Y(mx - pad)); g.fillText(_mtR(mn + pad, dg), pl - 4 * d, Y(mn + pad));
    if (o.zero && mn < 0 && mx > 0) { g.strokeStyle = '#33424f'; g.lineWidth = d; g.beginPath(); g.moveTo(pl, Y(0)); g.lineTo(pr, Y(0)); g.stroke(); }
    if (lim !== null) { g.strokeStyle = '#ff3a2a'; g.setLineDash([6 * d, 4 * d]); g.lineWidth = d; g.beginPath(); g.moveTo(pl, Y(lim)); g.lineTo(pr, Y(lim)); g.stroke(); g.setLineDash([]); g.fillStyle = '#ff6a5a'; g.textAlign = 'left'; g.fillText('한계', pl + 2 * d, Y(lim) - 6 * d); }
    g.fillStyle = '#8fa6b6'; g.textAlign = 'center'; g.textBaseline = 'top';
    const every = Math.max(1, Math.ceil(n / 6)); rows.forEach((r, i) => { if (i % every === 0 || i === n - 1) g.fillText(_mxDay(r.t0).slice(5), X(i), pb + 3 * d); });
    if (o.tail) mtMxMarks(g, rows.map(r => r.t0), X, pt, pb, d, o.tail);
    S.forEach((s, j) => {
      const cc = s.c || MX_COL[j % MX_COL.length];
      if (o.bar) { const bw = Math.max(1, (pr - pl) / Math.max(1, n) * 0.8 / S.length); s.v.forEach((y, i) => { if (!_mxFin(y)) return; g.fillStyle = s.cf ? s.cf(y, i) : cc; const x = X(i) - bw * S.length / 2 + j * bw; g.fillRect(x, Math.min(Y(y), Y(0)), bw, Math.abs(Y(y) - Y(0))); }); return; }
      g.strokeStyle = cc; g.lineWidth = (s.w || 1.5) * d; g.beginPath(); let on = false;
      s.v.forEach((y, i) => { if (!_mxFin(y)) { on = false; return; } if (on) g.lineTo(X(i), Y(y)); else g.moveTo(X(i), Y(y)); on = true; }); g.stroke();
      g.fillStyle = cc; if (n <= 120) s.v.forEach((y, i) => { if (_mxFin(y)) { g.beginPath(); g.arc(X(i), Y(y), 2.2 * d, 0, 7); g.fill(); } });
    });
    if (S.length > 1 && !o.noKey) { g.textAlign = 'right'; g.textBaseline = 'top'; let x = pr; S.slice().reverse().forEach((s, jj) => { const j = S.length - 1 - jj, cc = s.c || MX_COL[j % MX_COL.length]; g.fillStyle = cc; const w = g.measureText(s.n).width; g.fillText(s.n, x, 1 * d); x -= w + 10 * d; }); }
  }
  // 지표 카드 하나(제목 · 그림 · 판정 줄) — id 는 그림 캔버스
  function mxMetHtml(id, m, h = 150) {
    const e = m.e, u = m.u || '';
    const pr = e.pred && e.pred.ok && !e.pred.away && _mxFin(e.pred.left) ? ` · 📈 약 ${e.pred.left > 500 ? '500 넘는' : Math.ceil(e.pred.left)}비행 뒤 한계` : '';
    return `<div class="mt-card"><h3>${escHtml(m.n)}</h3><canvas id="${id}" style="height:${h}px"></canvas>
      <div class="mt-note">${mxLvHtml(e.lv)} · 최근 <b>${mxF(e.last)}</b>${u}${_mxFin(e.m) ? ` · 앞 평균 ${mxF(e.m)} ± ${mxF(e.sd)}` : ''}${_mxFin(e.slope) ? ` · 10비행마다 ${e.slope >= 0 ? '+' : ''}${mxF(e.slope)}${u}` : ''}${e.why ? ` · <b>${escHtml(e.why)}</b>` : ''}${pr}</div></div>`;
  }

  // ── 🏥 화면 ──
  function mtHlHtml() {
    const { tails, tail } = mxTail(), rows = mxRows(tail), L = mtLim();
    if (!rows.length) return mxBarHtml(tails, tail) + mxNoData();
    const S = mxSys(rows, L), sel = S.find(s => s.k === _mx.sys);
    const cards = S.map(s => { const w = s.w, c = MX_LV[s.lv][2];
      return `<button type="button" class="hl-c ${s.k === _mx.sys ? 'on' : ''}" style="border-left-color:${c}" data-mt="hl:sys:${s.k}" title="${escHtml(s.n)} — 지표 ${s.ms.length}개 · 눌러 자세히">
        <b>${s.ic} ${escHtml(s.n)}</b><em style="color:${c}">${MX_LV[s.lv][0]} ${MX_LV[s.lv][1].split(' — ')[0]}</em>${w ? mxSpark(w.v, c) : '<svg viewBox="0 0 100 30"></svg>'}
        <i>${w ? `${escHtml(w.n)} ${_mtR(w.e.last, 1)}${w.u}${w.e.why ? ' · ' + escHtml(w.e.why) : ''}` : '자료 없음'}</i></button>`; }).join('');
    // ② 호기 × 계통
    const map = tails.map(t => { const R = t === tail ? rows : mxRows(t), SS = t === tail ? S : mxSys(R, L);
      return `<tr><td><b>${escHtml(t)}</b> <span class="mt-dim">${R.length}비행</span></td>${SS.map(s => `<td class="hl-cell" data-mt="hl:pick:${escHtml(t)}|${s.k}" style="background:${MX_LV[s.lv][2]}22;color:${MX_LV[s.lv][2]}" title="${escHtml(t)} · ${escHtml(s.n)}${s.w ? ' — ' + escHtml(s.w.n) + (s.w.e.why ? ' · ' + escHtml(s.w.e.why) : '') : ''}">${MX_LV[s.lv][0]}</td>`).join('')}</tr>`; }).join('');
    // ③ 이상 점수 · 달력
    const AN = mxAnom(rows, S), top = AN.filter(a => _mxFin(a.score)).sort((a, b) => b.score - a.score).slice(0, 8);
    const cal = _mxCal(AN);
    // ④ 정비 기록
    const all = mxRows(tail, 0), E = mxLogOf(tail).slice().reverse(), now = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16);
    const eRows = E.map(e => { const ba = mxBeforeAfter(e, all, L).slice(0, 3), sn = (HL_SYS.find(s => s[0] === e.sys) || [0, '기타'])[1];
      return `<tr><td class="n">${_mxDay(e.t)}</td><td>${escHtml(sn)}</td><td>${escHtml(e.txt)}</td><td>${ba.length ? ba.map(x => `<span class="${x.good ? 'hl-dn' : x.bad ? 'hl-up' : ''}">${escHtml(x.m.n)} ${_mtR(x.mb, 1)} → <b>${_mtR(x.ma, 1)}</b>${x.m.u}${x.good ? ' ✅' : x.bad ? ' ⚠' : ''}</span>`).join('<br>') : '<span class="mt-dim">앞뒤 비행이 모이면 보입니다</span>'}</td>
        <td><button type="button" class="mt-btn" data-mt="hl:mxdel:${e.id}" style="padding:1px 6px;font-size:11px">지우기</button></td></tr>`; }).join('');
    return `${mxBarHtml(tails, tail)}
    <div class="mt-card wide"><h3>🏥 ${escHtml(tail)} 기체 건강 — 계통마다 가장 나쁜 지표(${rows.length}비행 · ${_mxDay(rows[0].t0)} ~ ${_mxDay(rows[rows.length - 1].t0)})</h3>
      <div class="hl-cards">${cards}</div>
      <div class="mt-note">${['exc', 'cau', 'wat', 'ok'].map(k => `${MX_LV[k][0]} ${MX_LV[k][1]}`).join(' · ')} — σ 는 이 호기의 앞 비행들(4번 이상)로 잰 흩어짐. 카드를 누르면 그 계통의 모든 지표를 아래에 펼칩니다.</div></div>
    ${mt3dHtml('hl', S, rows, sel ? sel.k : '')}
    ${sel ? _mxSysHtml(sel) : ''}
    <div class="mt-grid">
      <div class="mt-card"><h3>🗺 호기 × 계통 <span class="mt-dim" style="font-weight:400">· 각 호기의 ${_mx.n || '전체'} 비행</span></h3><div class="mt-scroll"><table class="hl-map mt-nw"><tr><th>호기</th>${S.map(s => `<th title="${escHtml(s.n)}">${s.ic}<br><span style="font-size:10px">${escHtml(s.n.split(' ')[0])}</span></th>`).join('')}</tr>${map}</table></div>
        <div class="mt-note">칸을 누르면 그 호기 · 그 계통으로 갑니다.</div></div>
      <div class="mt-card"><h3>📆 이상 달력 — 날마다 가장 '평소와 다른' 비행 <span class="mt-dim" style="font-weight:400">· 최근 12주</span></h3>${cal}
        <div class="mt-note"><span class="hl-key" style="background:#3ecf6e"></span>2σ 아래<span class="hl-key" style="background:#ffd54f"></span>2~3σ<span class="hl-key" style="background:#ff8a2a"></span>3~4σ<span class="hl-key" style="background:#ff3a2a"></span>4σ 넘음<span class="hl-key" style="background:#2a3a48"></span>셀 지표 모자람 — 칸을 누르면 그날 비행을 엽니다.</div></div>
    </div>
    <div class="mt-card wide"><h3>🔎 평소와 다른 비행 — 이상 점수(σ)</h3><canvas id="mt-hl-an" style="height:150px"></canvas>
      ${top.length ? `<div class="mt-scroll"><table><tr><th>날짜</th><th>세션</th><th class="n">점수</th><th>가장 벗어난 지표</th><th></th></tr>${top.map(a => `<tr><td class="n">${_mxDay(a.r.t0)}</td><td>#${a.r.ses ?? ''}</td>
        <td class="n"><b style="color:${mxScC(a.score)}">${_mtR(a.score, 1)}</b></td><td>${a.top.map(x => `${escHtml(x.n)} <span class="mt-dim">${_mtR(x.x, 1)}${x.u} · ${_mtR(x.z, 1)}σ</span>`).join('<br>')}</td>
        <td><button type="button" class="mt-btn" data-mt="hl:open:${escHtml(a.r.id)}" style="padding:1px 6px;font-size:11px" title="이 비행을 열어 📋 개요로">열기</button></td></tr>`).join('')}</table></div>` : '<div class="mt-dim">지표마다 비행 6번이 모이면 점수를 셉니다.</div>'}
      <div class="mt-note">점수 = 지표마다 이 호기 비행들의 가운데값에서 나쁜 쪽으로 벗어난 정도(MAD 로 잰 σ) 가운데 가장 큰 셋의 평균. 날씨 · 임무가 달랐던 비행도 높게 나올 수 있어 '먼저 살펴볼 비행'을 고르는 데 씁니다.</div></div>
    <div class="mt-card wide"><h3>🔧 정비 기록 · 정비 앞뒤 견줌 — ${escHtml(tail)}</h3>
      <div class="hl-mx"><input type="datetime-local" data-mtxin="t" value="${now}" aria-label="정비 날짜 · 시각">
        <select data-mtxin="sys" aria-label="계통">${HL_SYS.map(([k, n]) => `<option value="${k}" ${k === (_mx.sys || 'e1') ? 'selected' : ''}>${escHtml(n)}</option>`).join('')}<option value="etc">기타</option></select>
        <input type="text" data-mtxin="txt" maxlength="200" placeholder="정비 내용 — 예: 1번 엔진 압축기 세척 · 주로터 피치 링크 1플랫 · 행어 3 베어링 교환" aria-label="정비 내용">
        <button type="button" class="mt-btn" data-mt="hl:mxadd">＋ 정비 기록</button></div>
      ${E.length ? `<div class="mt-scroll"><table><tr><th>날짜</th><th>계통</th><th>내용</th><th>정비 앞 5비행 → 뒤 5비행(평균)</th><th></th></tr>${eRows}</table></div>` : '<div class="mt-dim" style="margin-top:6px">아직 적은 정비가 없습니다.</div>'}
      <div class="mt-note">적은 정비는 모든 추세 그림(📉 엔진 추세 · 📊 진동 추세 · 🔬 · 🌀)에 🔧 세로선으로 나옵니다. 정비 앞뒤 견줌: ✅ 좋아짐(앞 σ 보다 크게) · ⚠ 나빠짐. 이 기기에만 저장되고 💾 백업 · 🛟 자동 보관본에 들어갑니다.</div></div>`;
  }
  function _mxSysHtml(s) {
    const ms = s.ms.slice(0, s.k === 'dt' ? 12 : 10);
    return `<div class="mt-card wide"><h3>${s.ic} ${escHtml(s.n)} — 지표 ${s.ms.length}개 <button type="button" class="mt-btn" data-mt="tab:${s.tab}" style="float:right;padding:2px 8px;font-size:12px">자세히 보는 탭으로 →</button></h3>
      <div class="mt-scroll"><table><tr><th>지표</th><th>판정</th><th class="n">최근</th><th class="n">앞 평균 ± σ</th><th class="n">σ</th><th class="n">10비행마다</th><th>까닭</th></tr>
      ${s.ms.map(m => `<tr><td>${escHtml(m.n)}</td><td>${mxLvHtml(m.e.lv)}</td><td class="n">${mxF(m.e.last)}${m.u}</td><td class="n">${_mxFin(m.e.m) ? `${mxF(m.e.m)} ± ${mxF(m.e.sd)}` : '—'}</td>
        <td class="n">${_mxFin(m.e.z) ? (m.e.z >= 0 ? '+' : '') + _mtR(m.e.z, 1) : '—'}</td><td class="n">${_mxFin(m.e.slope) ? (m.e.slope >= 0 ? '+' : '') + mxF(m.e.slope) : '—'}</td><td>${escHtml(m.e.why || '')}${_mxFin(m.lim) && m.lim !== null ? ` <span class="mt-dim">한계 ${_mtR(m.lim, 1)}</span>` : ''}</td></tr>`).join('')}</table></div></div>
    <div class="mt-grid">${ms.map((m, i) => mxMetHtml(`mt-hl-m${i}`, m)).join('')}</div>`;
  }
  function _mxCal(AN) {
    if (!AN.length) return '';
    const by = {}; AN.forEach(a => { const k = _mxDay(a.r.t0), o = by[k] || (by[k] = { s: NaN, n: 0 }); o.n++; if (_mxFin(a.score) && !(o.s >= a.score)) o.s = a.score; });
    const end = Date.parse(_mxDay(AN[AN.length - 1].r.t0) + 'T00:00:00Z'), wd = new Date(end).getUTCDay(), start = end - (7 * 11 + wd) * 864e5, cells = [];
    for (let t = start; t <= end + (6 - wd) * 864e5; t += 864e5) {
      const k = new Date(t).toISOString().slice(0, 10), o = by[k];
      cells.push(t > end ? '<span style="background:transparent"></span>' : o ? `<button type="button" style="background:${mxScC(o.s)}" data-mt="hl:day:${k}" title="${k} · 비행 ${o.n}번${_mxFin(o.s) ? ` · 점수 ${_mtR(o.s, 1)}σ` : ''}"></button>` : `<span title="${k}"></span>`);
    }
    return `<div class="hl-cal">${cells.join('')}</div>`;
  }
  function mtHlDraw() {
    const { tail } = mxTail(), rows = mxRows(tail); if (!rows.length) return;
    const S = mxSys(rows), sel = S.find(s => s.k === _mx.sys);
    mt3dDraw('hl');   // 🚁 입체 기체(80q)
    if (sel) sel.ms.slice(0, sel.k === 'dt' ? 12 : 10).forEach((m, i) => mxChart(`mt-hl-m${i}`, rows, [{ v: m.v, n: m.n }], { lim: m.lim, band: true, tail }));
    const AN = mxAnom(rows, S);
    mxChart('mt-hl-an', rows, [{ v: AN.map(a => a.score), n: '이상 점수', cf: y => mxScC(y) }], { bar: true, tail });
  }
  async function mtHlClick(v, b) {
    const i = v.indexOf(':'), a = i < 0 ? v : v.slice(0, i), x = i < 0 ? '' : v.slice(i + 1);
    if (a === 'sys') { _mx.sys = _mx.sys === x ? '' : x; _mtBody(); }
    else if (a === 'v3' || a === 's3') mt3dClick('hl', a, x);   // 🚁 입체 기체(80q) — 보기 · 센서
    else if (a === 'pick') { const [t, s] = x.split('|'); _mt.trTail = t; _mx.sys = s || ''; _mtBody(); }
    else if (a === 'mxadd') _mxLogAdd();
    else if (a === 'mxdel') _mxLogDel(x, b);
    else if (a === 'open') { _mt.tab = 'ov'; if (!(await mtStoreOpen([x]))) { _mt.tab = 'hl'; _mtRender(); } }
    else if (a === 'day') { const { tail } = mxTail(), ids = mtStoreList().filter(m => m.sum.tail === tail && mtRecDay(m.sum.t0) === x).map(m => m.id); if (!ids.length) { _mtSay(`${x} — 이 기기 보관함에 원자료가 없습니다(요약만 있음).`, true); return; } _mt.tab = 'ov'; if (!(await mtStoreOpen(ids))) { _mt.tab = 'hl'; _mtRender(); } }
    else if (a === 'resum') mxResum(b);
  }
  // 🔄 저장한 비행 다시 분석 — 보관함(80j)의 원자료를 지금 판으로 다시 분석해 추세 요약을 고친다(새 분석 값 s.ana · 진동 요약 등)
  async function mxResum(b) {
    if (_mx.busy) return; _mx.busy = true;
    try {
      const L = mtStoreList(), ids = L.map(m => m.id); if (!ids.length) { _mtSay('이 기기 보관함에 저장한 비행이 없습니다.', true); return; }
      if (b) b.disabled = true;
      const r = await mtStoreResum(ids, (k, n) => _mtSay(`🔄 저장한 비행 다시 분석 중… ${k} / ${n}`));
      _mtSay(`🔄 저장한 비행 ${r.ok}개를 다시 분석했습니다${r.bad ? ` · 열지 못함 ${r.bad}(잠금 · 폴더 허용 확인)` : ''}.`); _mtBody();
    } finally { _mx.busy = false; if (b) b.disabled = false; }
  }
  // 고르기 칸(data-mtx="탭.열쇠") — 탭마다 나눠 보낸다
  function mtXSet(k, v, el) {
    const [a, key] = k.split('.');
    if (a === 'mx') { if (key === 'tail') _mt.trTail = v; else if (key === 'n') _mx.n = +v; _mtBody(); }
    else if (a === 'an') mtAnSet(key, v, el);
    else if (a === 'ra') mtRaSet(key, v, el);
  }
  const mtHlSys = () => _mx.sys;
  function mtHlPick(k) { _mx.sys = k || ''; _mtBody(); }   // 🚁 입체 기체에서 센서를 누르면 그 계통으로(80q)
  function mtXClick(a, v, b) { if (a === 'hl') mtHlClick(v, b); else if (a === 'an') mtAnClick(v, b); else if (a === 'ra') mtRaClick(v, b); }
  Object.assign(self, { MX_LV, MX_COL, mxF, mxFloor, mxTail, mxRows, mxBarHtml, mxNoData, mxEval, mxLvHtml, mxVib, mxSys, mxAnom, mxLog, mtMxMarks, mxBeforeAfter, mxSpark, mxChart, mxMetHtml, mtHlHtml, mtHlDraw, mtHlClick, mtHlSys, mtHlPick, mtXSet, mtXClick });   // 내놓는 이름 — 80b(MT_PAGE hl · 고르기 · 누름) · 80n · 80o · 80l(🔧 표시)
})();
