'use strict';
// 🔧 정비 — 🔥 엔진 성능(OAT 보정 TOT · NG 마진 · 1번 · 2번 엔진 견줌 · 오일) · ⛽ PERF 연료 모델 대비 · 📉 추세 예측
//   80-maint.js(계산) · 80b-maint-ui.js(화면) 뒤에 읽힌다(index.html data-lazy="maint") — 함수는 부를 때 찾는다.
//   외기 · 기압: HUMS 의 엔진 입구 공기 온도 T1(1번 · 2번 가운데 낮은 쪽 − 램 상승 V²/2cp)과 정압 P0(28b-hums.js HUMS_F t11 · t12 · p01 · p02).
//     T1 은 땅 · 제자리에서 엔진 · 배기 열에 데워지므로 앞으로 날 때(공중 · IAS 60kt 이상)만 외기로 쓴다.
//   OAT 보정(가스터빈 수정 변수 — 표준 대기 해면 15°C · 14.696psia 로 맞춤): θ = (OAT + 273.15) / 288.15 · δ = P0 / 14.696 →
//     보정 토크 TQ / (δ√θ) · 보정 TOT (TOT + 273.15) / θ − 273.15 · 보정 NG NG / √θ
//   비행마다 안정 구간(두 엔진 · 공중 · 3초 동안 로터 토크 3% 안)에서 보정 TOT · NG 를 보정 토크에 직선으로 맞추고 ⚙ 기준 토크(pmTq)에서 읽어
//   한계(⚙ TOT 한계 1 · NG 한계 1)와의 차를 '마진'이라 부른다 — 교범의 엔진 출력 점검(PAC) 도표가 아니라 이 기체 자료로 비행끼리 같은 조건에서
//   견주는 값이다. 마진이 줄면 엔진이 같은 일을 더 뜨겁게(더 빨리 돌며) 한다는 뜻.
//   PERF 연료 모델: 18-system.js 가 쓰는 엔진마다 직선 TUNE.kuhHums.ff(FLY 의 연료 흐름 = a + b × TQ — 실기 HUMS 로 맞춘 값 · PERF 체공 · 항속 계산도 이것).

(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const _mfR1 = v => Math.round(v * 10) / 10;
  // 최소제곱 직선 y = a + b·x · r²(맞음) — 점이 둘 아래거나 x 가 모두 같으면 null
  function _mfFit(X, Y) {
    const n = X.length; if (n < 2) return null;
    const mx = _mtMean(X), my = _mtMean(Y); let sxx = 0, sxy = 0, syy = 0;
    for (let i = 0; i < n; i++) { const dx = X[i] - mx, dy = Y[i] - my; sxx += dx * dx; sxy += dx * dy; syy += dy * dy; }
    if (!(sxx > 0)) return null;
    const b = sxy / sxx; return { a: my - b * mx, b, r2: syy > 0 ? sxy * sxy / (sxx * syy) : 1, n };
  }
  const _mfOat = x => Math.min(x.t11, x.t12) - ((x.ias || 0) * 0.5144) ** 2 / 2010;   // 램 상승을 뺀 외기(°C)
  const _mfPa = p0 => 145366.45 * (1 - (p0 / 14.696) ** 0.190284);                     // 정압 → 기압 고도(ft)
  // 안정 구간 — 두 엔진 · 공중 · 3초 사이 로터 토크 변화 3% 아래(fwd: 앞으로 날며 T1 · P0 가 있는 점만)
  function _mfStable(F, fwd) {
    const H = F.H, P = H.pts, I = [];
    for (let i = 3; i < P.length; i++) {
      const p = P[i], x = p.x;
      if (!H.air[i] || !_mtOn(p, 1) || !_mtOn(p, 2) || Math.abs(_mtRq(p) - _mtRq(P[i - 3])) >= 3) continue;
      if (fwd && ((x.ias || 0) < 60 || !(x.p0 > 5) || !Number.isFinite(x.t11) || !Number.isFinite(x.t12))) continue;
      I.push(i);
    }
    return I;
  }
  // ── OAT 보정 — 비행마다 한 번(F._pf) · 앞으로 난 안정 점 20개 아래면 null ──
  function mtPerfOf(F) {
    if (F._pf !== undefined) return F._pf;
    const P = F.H.pts, I = _mfStable(F, true);
    if (I.length < 20) return (F._pf = null);
    const oat = I.map(i => _mfOat(P[i].x)), pa = I.map(i => _mfPa(P[i].x.p0)), so = oat.slice().sort((a, b) => a - b);
    const e = [1, 2].map(n => {
      const X = [], T = [], G = [];
      I.forEach((i, j) => {
        const x = P[i].x, th = (oat[j] + 273.15) / 288.15, de = x.p0 / 14.696;
        X.push(x['tq' + n] / (de * Math.sqrt(th))); T.push((x['tgt' + n] + 273.15) / th - 273.15); G.push(x['ng' + n] / Math.sqrt(th));
      });
      const s = X.slice().sort((a, b) => a - b);
      return { X, T, G, lo: s[Math.floor(s.length * 0.05)], hi: s[Math.floor(s.length * 0.95)], mx: _mtMean(X), mT: _mtMean(T), mG: _mtMean(G), fT: _mfFit(X, T), fG: _mfFit(X, G) };
    });
    return (F._pf = { I, oat: _mtMed(oat), oatLo: so[Math.floor(so.length * 0.05)], oatHi: so[Math.floor(so.length * 0.95)], pa: _mtMed(pa), e });
  }
  // 기준 토크(보정)에서 읽기 — 토크가 4% 넘게 퍼졌으면 맞춘 직선(자료 범위 ± 10% 안) · 한 자리에 고르면 그 근처(± 5%)의 평균 · 아니면 null
  function _mfAt(e, ref) {
    if (e.hi - e.lo >= 4 && e.X.length >= 30 && e.fT && e.fG) {
      if (ref < e.lo - 10 || ref > e.hi + 10) return null;
      return { tot: e.fT.a + e.fT.b * ref, ng: e.fG.a + e.fG.b * ref, ext: ref < e.lo || ref > e.hi };
    }
    return Math.abs(e.mx - ref) <= 5 ? { tot: e.mT, ng: e.mG, ext: false, flat: true } : null;
  }
  // 저장 요약(📉 추세) — 기준 토크 · 외기 · 기압 고도 · 엔진마다 [보정 TOT, 보정 NG](없으면 null) — 마진은 볼 때 지금 한계로
  function mtPerfSum(F, L) {
    const pf = mtPerfOf(F); if (!pf) return null;
    return { ref: L.pmTq, oat: _mfR1(pf.oat), pa: Math.round(pf.pa), e: pf.e.map(e => { const v = _mfAt(e, L.pmTq); return v ? [_mfR1(v.tot), Math.round(v.ng * 100) / 100] : null; }) };
  }
  // 추세 줄 — 마진(지금 ⚙ 한계 − 저장한 보정 값)
  function mtPerfTr(r, j, L) {
    const e = r.pm && r.pm.e; if (!e) return [null, null];
    return e.map(v => (!v ? null : j ? Math.round((L.ng1 - v[1]) * 100) / 100 : Math.round(L.tgt1 - v[0])));
  }

  // ── 1번 · 2번 견줌 — 안정 구간을 로터 토크 10% 띠로 · 엔진마다 가운데값 ──
  const MF_CMP = [['tq', 'TQ', '%', 1], ['tgt', 'TOT', '°C', 0], ['ng', 'NG', '%', 1], ['ff', '연료 흐름', 'pph', 0], ['op', '오일 압력', 'psi', 0], ['ot', '오일 온도', '°C', 0]];
  function _mfCmp(F) {
    if (F._cmp !== undefined) return F._cmp;
    const P = F.H.pts, I = _mfStable(F, false), B = {};
    I.forEach(i => {
      const k = Math.floor(_mtRq(P[i]) / 10) * 10; if (k < 30 || k > 100) return;
      const b = B[k] || (B[k] = { n: 0, v: {} }); b.n++;
      MF_CMP.forEach(([c]) => [1, 2].forEach(n => { const v = P[i].x[c + n]; if (Number.isFinite(v)) (b.v[c + n] || (b.v[c + n] = [])).push(v); }));
    });
    const rows = Object.keys(B).map(Number).sort((a, b) => a - b).map(k => ({ k, n: B[k].n, m: Object.fromEntries(Object.entries(B[k].v).map(([c, a]) => [c, _mtMed(a)])) }));
    return (F._cmp = rows);
  }
  // 오일 — 공중에서 엔진이 돌 때(NG 60% 이상)의 압력 가장 낮음 · 가운데 · 가장 높음 · 온도 가장 높음
  function _mfOil(F) {
    const H = F.H, P = H.pts;
    return [1, 2].map(n => {
      const p = [], t = [];
      P.forEach((q, i) => { if (H.air[i] && _mtOn(q, n)) { if (Number.isFinite(q.x['op' + n])) p.push(q.x['op' + n]); if (Number.isFinite(q.x['ot' + n])) t.push(q.x['ot' + n]); } });
      if (!p.length) return null;
      const s = p.slice().sort((a, b) => a - b);
      return { lo: s[Math.floor(s.length * 0.02)], p: _mtMed(p), hi: s[Math.floor(s.length * 0.98)], t: t.length ? Math.max(...t) : NaN };
    });
  }
  function mtOilSum(F) { const o = _mfOil(F); return o.some(Boolean) ? o.map(x => (x ? { p: _mfR1(x.p), t: _mfR1(x.t) } : null)) : null; }

  // ── ⛽ PERF 연료 모델 대비 — 공중에서 엔진이 FLY(NG 60% · 토크 > 0)일 때 실제 연료 흐름 대 모델(a + b × TQ) ──
  function mtFfOf(F, A = F.A) {
    if (F._ff !== undefined) return F._ff;
    const M = TUNE.kuhHums.ff, H = F.H, P = H.pts, N = P.length, ph = A.fuel.ph, out = { ph: {}, tot: { s: 0, act: [0, 0], mod: [0, 0] }, M };
    for (let i = 0; i < N; i++) {
      if (!H.air[i] || !ph[i]) continue;
      const p = P[i], dt = i < N - 1 ? clamp((P[i + 1].t - p.t) / 1000, 0, 2) : 1, o = out.ph[ph[i]] || (out.ph[ph[i]] = { s: 0, act: [0, 0], mod: [0, 0] });
      o.s += dt; out.tot.s += dt;
      [1, 2].forEach((n, j) => {
        const tq = p.x['tq' + n], ff = p.x['ff' + n]; if (!_mtOn(p, n) || !(tq > 0) || !(ff > 0)) return;
        const a = ff * dt / 3600, m = (M.a + M.b * tq) * dt / 3600;
        o.act[j] += a; o.mod[j] += m; out.tot.act[j] += a; out.tot.mod[j] += m;
      });
    }
    // 연료량(탱크) — 처음 · 마지막 30점의 가운데값 · 그 사이 쓴 연료를 연료 흐름을 쌓은 값과 견준다
    const Q = P.filter(p => Number.isFinite(p.x.fq)).map(p => p.x.fq);
    if (Q.length >= 60) { const a = _mtMed(Q.slice(0, 30)), b = _mtMed(Q.slice(-30)); out.fq = { a, b, used: a - b, ff: A.fuel.tot.f1 + A.fuel.tot.f2 }; }
    return (F._ff = out);
  }
  // 저장 요약 — 엔진마다 PERF 모델 대비 %(모델 20lb 아래면 null)
  function mtFfSum(F, A) { const o = mtFfOf(F, A); return o.tot.mod.map((m, j) => (m >= 20 ? _mfR1((o.tot.act[j] / m - 1) * 100) : null)); }
  const _mfPct = (a, m) => (m > 0 ? (a / m - 1) * 100 : NaN);
  const _mfPctHtml = (v, lim = 10) => `<span class="${Math.abs(v) > lim ? 'mt-cau' : ''}">${Number.isFinite(v) ? (v >= 0 ? '+' : '') + v.toFixed(1) + '%' : '—'}</span>`;
  function mtFfHtml(F) {
    const o = mtFfOf(F), T = o.tot, L = F.A.L, rows = MT_PH.filter(([k]) => o.ph[k] && o.ph[k].s > 0);
    if (!(T.mod[0] + T.mod[1] > 0)) return '';
    const pph = (lb, s) => (s > 0 ? lb / s * 3600 : NaN);
    const fq = o.fq ? `<div class="mt-kv" style="margin-top:6px"><span>탱크 연료량</span><div>처음 ${_mtR(o.fq.a)} lb → 마지막 ${_mtR(o.fq.b)} lb · 쓴 연료 <b>${_mtR(o.fq.used)}</b> lb</div>
      <span>연료 흐름을 쌓은 값</span><div>${_mtR(o.fq.ff)} lb · 차 ${_mfPctHtml(_mfPct(o.fq.used, o.fq.ff), L.eDFf)} <span class="mt-dim">(연료량 계기 · 연료 흐름 계기가 서로 맞는지 — 10% 안이면 보통)</span></div></div>` : '';
    return `<div class="mt-card wide"><h3>📐 PERF 연료 모델 대비 — 실제 연료 흐름 ÷ (${o.M.a} + ${o.M.b} × TQ) <span class="mt-dim" style="font-weight:400">· 엔진마다 · 공중 FLY</span></h3>
    <div class="mt-scroll"><table><tr><th>구간</th><th class="n">시간</th><th class="n">1번 실제</th><th class="n">모델</th><th class="n">차</th><th class="n">2번 실제</th><th class="n">모델</th><th class="n">차</th></tr>
      ${rows.map(([k, n, cc]) => { const f = o.ph[k]; return `<tr><td><span class="mt-sw" style="background:${cc}"></span>${n}</td><td class="n">${_mtMs(f.s)}</td>
        ${[0, 1].map(j => `<td class="n">${_mtR(pph(f.act[j], f.s))} pph</td><td class="n">${_mtR(pph(f.mod[j], f.s))}</td><td class="n">${_mfPctHtml(_mfPct(f.act[j], f.mod[j]), L.eDFf)}</td>`).join('')}</tr>`; }).join('')}
      <tr><td><b>공중 합</b></td><td class="n">${_mtMs(T.s)}</td>${[0, 1].map(j => `<td class="n"><b>${_mtR(T.act[j], 1)}</b> lb</td><td class="n">${_mtR(T.mod[j], 1)} lb</td><td class="n"><b>${_mfPctHtml(_mfPct(T.act[j], T.mod[j]), L.eDFf)}</b></td>`).join('')}</tr>
    </table></div>${fq}
    <div class="mt-note">모델 = PERF(체공 · 항속)와 시뮬레이터가 쓰는 흰수리 연료 흐름 직선(실기 HUMS 로 맞춘 값 · 토크만 본다). 외기 · 고도 · 블리드(방빙 등)에 따라 몇 % 오르내리는 것은 보통이고,
      한 엔진만 크게 벌어지거나 📉 엔진 추세의 'PERF 대비' 줄이 비행마다 오르면 연료 계통 · 엔진 효율을 살펴볼 만합니다(주황 = ⚙ 연료 흐름 차 주의 넘음).</div></div>`;
  }

  // ── 📉 추세 예측 — 마지막 20번 비행에 맞춘 직선으로 한계까지 남은 비행 수(5번부터) · 날짜도 같은 방법으로 ──
  //   v: 비행마다 값(차례대로) · T: 비행 시각(ms) · lim: 한계 · dir: +1 = 커지면 나쁨 · −1 = 작아지면 나쁨
  function mtTrendPred(v, T, lim, dir) {
    const I = []; v.forEach((y, i) => { if (Number.isFinite(y)) I.push(i); });
    const J = I.slice(-20); if (J.length < 5 || !Number.isFinite(lim)) return { n: J.length };
    const f = _mfFit(J, J.map(i => v[i])); if (!f) return { n: J.length };
    const i1 = J[J.length - 1], y1 = f.a + f.b * i1, o = { n: J.length, a: f.a, b: f.b, r2: f.r2, i0: J[0], i1, ok: true };
    if (dir * (y1 - lim) >= 0) return { ...o, over: true };
    if (dir * f.b <= 1e-9) return { ...o, away: true };
    o.left = (lim - y1) / f.b;
    const g = _mfFit(J.map(i => T[i] / 864e5), J.map(i => v[i]));
    if (g && dir * g.b > 1e-9) { const d1 = T[i1] / 864e5; o.day = (d1 + (lim - (g.a + g.b * d1)) / g.b) * 864e5; }
    return o;
  }
  function mtPredTxt(v, T, lim, dir, u) {
    const o = mtTrendPred(v, T, lim, dir), L = `${_mtR(lim, Math.abs(lim) < 10 && lim % 1 ? 1 : 0)}${u}`;
    if (!o.ok) return o.n >= 2 ? `<br><span class="mt-dim">📈 예측은 비행 5번부터(지금 ${o.n}번)</span>` : '';
    const q = o.r2 < 0.3 ? ' <span class="mt-dim">(값이 들쭉날쭉해 믿기 어려움)</span>' : '';
    if (o.over) return `<br><b class="mt-exc">📈 맞춘 직선이 이미 한계 ${L} 에 닿았습니다</b>${q}`;
    if (o.away) return `<br><span class="mt-ok">📈 한계 ${L} 에서 멀어지는 중</span>${q}`;
    const n = Math.ceil(o.left), d = o.day ? new Date(o.day + 9 * 3600e3).toISOString().slice(0, 10) : null;
    return `<br><span class="${n <= 20 ? 'mt-exc' : n <= 60 ? 'mt-cau' : ''}">📈 이대로면 약 ${n > 500 ? '500 넘는' : n} 비행 뒤 한계 ${L}${d && n <= 500 ? ` · 지금 빈도로 ${d} 쯤` : ''}</span> <span class="mt-dim">R² ${o.r2.toFixed(2)} · ${o.n}번</span>${q}`;
  }

  // ── 🔥 엔진 성능 탭 ──
  function mtEngHtml(F) {
    const A = F.A; if (!A.eng) return '<div class="mt-card">이 자료에는 엔진 값(NG · TQ · TOT)이 없습니다.</div>';
    const L = A.L, pf = mtPerfOf(F), C = _mfCmp(F), oil = _mfOil(F), ref = L.pmTq;
    const at = pf ? pf.e.map(e => _mfAt(e, ref)) : [null, null];
    const td = (v, d, u, cls = '') => `<td class="n ${cls}">${_mtR(v, d)}${Number.isFinite(v) ? u : ''}</td>`;
    const mT = at.map(v => (v ? L.tgt1 - v.tot : NaN)), mN = at.map(v => (v ? L.ng1 - v.ng : NaN));
    const weak = Number.isFinite(mT[0]) && Number.isFinite(mT[1]) && Math.abs(mT[0] - mT[1]) >= 10 ? (mT[0] < mT[1] ? 1 : 2) : 0;
    const cond = pf ? `<div class="mt-card"><h3>🌡 외기 · 기압 — 앞으로 날 때</h3><div class="mt-kv">
      <span>외기(T1)</span><div><b>${_mtR(pf.oat, 1)}°C</b> <span class="mt-dim">(${_mtR(pf.oatLo, 1)} ~ ${_mtR(pf.oatHi, 1)})</span></div>
      <span>기압 고도</span><div>${_mtR(pf.pa)} ft <span class="mt-dim">(정압 P0)</span></div>
      <span>쓴 점</span><div>${pf.I.length}초 <span class="mt-dim">— 두 엔진 · 공중 · IAS 60kt 이상 · 토크가 고른 1초</span></div></div>
      <div class="mt-note">외기 = 엔진 입구 공기 온도 T1(두 엔진 가운데 낮은 쪽)에서 속도로 데워진 몫을 뺀 값입니다. 땅 · 제자리의 T1 은 엔진 열에 데워져 쓰지 않습니다.</div></div>`
      : `<div class="mt-card"><h3>🌡 외기 · 기압</h3><span class="mt-dim">이 자료에 T1(엔진 입구 온도) · P0(정압)이 없거나 앞으로 난 고른 구간이 20초가 안 되어 OAT 보정을 하지 못했습니다.</span></div>`;
    const marg = pf ? `<div class="mt-card"><h3>🔥 출력 마진 — OAT 보정 · 기준 토크 ${ref}%</h3><table>
      <tr><th></th><th class="n"><span style="color:${MT_C1}">1번</span></th><th class="n"><span style="color:${MT_C2}">2번</span></th></tr>
      <tr><td>보정 TOT</td>${at.map(v => td(v && v.tot, 0, '°C')).join('')}</tr>
      <tr><td><b>TOT 마진</b> <span class="mt-dim">(한계 ${L.tgt1}°C)</span></td>${mT.map((v, j) => td(v, 0, '°C', v < 0 ? 'mt-exc' : weak === j + 1 ? 'mt-cau' : '')).join('')}</tr>
      <tr><td>보정 NG</td>${at.map(v => td(v && v.ng, 1, '%')).join('')}</tr>
      <tr><td><b>NG 마진</b> <span class="mt-dim">(한계 ${L.ng1}%)</span></td>${mN.map(v => td(v, 1, '%', v < 0 ? 'mt-exc' : '')).join('')}</tr>
      <tr><td class="mt-dim">TOT 기울기 · 맞음</td>${pf.e.map(e => `<td class="n mt-dim">${e.fT ? `${e.fT.b.toFixed(2)}°C/% · R² ${e.fT.r2.toFixed(2)}` : '—'}</td>`).join('')}</tr>
      <tr><td class="mt-dim">보정 토크 범위</td>${pf.e.map(e => `<td class="n mt-dim">${_mtR(e.lo)} ~ ${_mtR(e.hi)}%</td>`).join('')}</tr></table>
      ${at.some(v => !v) ? `<div class="mt-cau">기준 토크 ${ref}% 근처 자료가 없어 읽지 못한 엔진이 있습니다 — ⚙ 기준에서 기준 토크를 이 비행 범위로 옮겨 보세요.</div>` : ''}
      ${at.some(v => v && v.ext) ? '<div class="mt-dim">기준 토크가 자료 범위 밖이라 직선을 늘려 읽었습니다(조금 덜 정확).</div>' : ''}
      ${weak ? `<div class="mt-cau">${weak}번 엔진의 TOT 마진이 ${Math.round(Math.abs(mT[0] - mT[1]))}°C 적습니다 — 📉 엔진 추세에서 비행마다 벌어지는지 보세요.</div>` : ''}
      <div class="mt-note">마진 = 한계 − (표준 대기 해면으로 맞춘 TOT · NG 를 기준 토크에서 읽은 값). 교범 엔진 출력 점검(PAC) 도표가 아니라 이 기체 자료로 비행끼리 견주는 값입니다 —
        외기 · 고도가 달라도 같은 조건으로 맞춰 줄어드는지(엔진이 같은 일을 더 뜨겁게 하는지) 봅니다.</div></div>` : '';
    const sc = pf ? `<div class="mt-card"><h3>보정 TOT — 보정 토크</h3><canvas id="mt-ep-sc" style="height:240px" aria-label="보정 TOT 산점도"></canvas>
      <div class="mt-note"><span style="color:${MT_C1}">●</span> 1번 · <span style="color:${MT_C2}">●</span> 2번 · 선 = 맞춘 직선 · 세로 점선 = 기준 토크</div></div>` : '';
    const dl = { tq: L.split, tgt: L.eDTot, ng: L.eDNg, ff: null, op: L.eDOp, ot: null };
    const cmp = C.length ? `<div class="mt-card wide"><h3>⚖ 1번 · 2번 엔진 견줌 — 같은 로터 토크 띠(공중 · 두 엔진 · 고른 구간 가운데값)</h3><div class="mt-scroll"><table>
      <tr><th>로터 토크</th><th class="n">초</th>${MF_CMP.map(([, n, u]) => `<th class="n">${n} 1 · 2</th><th class="n">차(1−2)</th>`).join('')}</tr>
      ${C.map(r => `<tr><td>${r.k}~${r.k + 10}%</td><td class="n">${r.n}</td>${MF_CMP.map(([c, , u, d]) => {
          const a = r.m[c + 1], b = r.m[c + 2], df = a - b, lim = c === 'ff' ? (a + b) / 2 * L.eDFf / 100 : dl[c], bad = lim != null && Math.abs(df) > lim;
          return `<td class="n">${_mtR(a, d)} · ${_mtR(b, d)}</td><td class="n ${bad ? 'mt-cau' : ''}">${Number.isFinite(df) ? (df >= 0 ? '+' : '') + df.toFixed(d) : '—'}${Number.isFinite(df) ? u : ''}</td>`; }).join('')}</tr>`).join('')}
    </table></div><div class="mt-note">두 엔진은 FADEC 이 토크를 맞춰 나눠 지므로 같은 토크에서 TOT · NG · 연료 흐름이 비슷해야 합니다. 한 엔진만 더 뜨겁거나(TOT) 더 빨리 돌면(NG)
      그 엔진의 성능 저하 · 센서를 의심합니다. 주황 = ⚙ 기준의 '1번 · 2번 … 차 주의' 넘음(TQ 는 TQ 분할 주의 · 연료 흐름은 % 차).</div></div>` : '';
    const ol = oil.some(Boolean) ? `<div class="mt-card"><h3>🛢 엔진 오일 — 공중</h3><table><tr><th></th><th class="n">1번</th><th class="n">2번</th></tr>
      <tr><td>압력 낮음 · 가운데 · 높음</td>${oil.map(o => `<td class="n">${o ? `${_mtR(o.lo)} · <b>${_mtR(o.p)}</b> · ${_mtR(o.hi)} psi` : '—'}</td>`).join('')}</tr>
      <tr><td>온도 가장 높음</td>${oil.map(o => td(o && o.t, 0, '°C')).join('')}</tr></table>
      ${oil[0] && oil[1] && Math.abs(oil[0].p - oil[1].p) > L.eDOp ? `<div class="mt-cau">두 엔진 오일 압력 가운데값이 ${_mtR(Math.abs(oil[0].p - oil[1].p))} psi 다릅니다(⚙ 주의 ${L.eDOp} psi).</div>` : ''}
      <div class="mt-note">압력 낮음 · 높음 = 2% · 98% 값(튐 제외). 한계는 교범을 따르세요 — 여기서는 두 엔진 · 비행끼리 견줍니다(📉 엔진 추세 '오일 압력').</div></div>` : '';
    return `<div class="mt-grid">${cond}${marg}${sc}${ol}${cmp}</div>`;
  }
  function mtEngDraw(F) {
    const c = document.getElementById('mt-ep-sc'), pf = F && mtPerfOf(F); if (!c || !pf) return;
    const fit = canvasFit(c, { k: _mt.fz }); if (!fit) return;
    const { W, H, d } = fit, g = c.getContext('2d'), ref = F.A.L.pmTq, pl = 44 * d, pr = W - 10 * d, pt = 8 * d, pb = H - 18 * d;
    let x0 = Math.min(ref, ...pf.e.map(e => e.lo)) - 3, x1 = Math.max(ref, ...pf.e.map(e => e.hi)) + 3, y0 = Infinity, y1 = -Infinity;
    pf.e.forEach(e => e.X.forEach((x, i) => { if (x >= x0 && x <= x1) { y0 = Math.min(y0, e.T[i]); y1 = Math.max(y1, e.T[i]); } }));
    if (!(y1 > y0)) { y1 = y0 + 10; } const py = (y1 - y0) * 0.08; y0 -= py; y1 += py; if (!(x1 > x0)) x1 = x0 + 1;
    const X = v => pl + (v - x0) / (x1 - x0) * (pr - pl), Y = v => pb - (v - y0) / (y1 - y0) * (pb - pt);
    g.fillStyle = '#0a1016'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#8fa6b6'; g.font = `${10 * d}px sans-serif`; g.textAlign = 'right'; g.textBaseline = 'middle';
    g.fillText(`${Math.round(y1 - py)}°C`, pl - 4 * d, Y(y1 - py)); g.fillText(`${Math.round(y0 + py)}`, pl - 4 * d, Y(y0 + py));
    g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(`${Math.round(x0)}%`, X(x0) + 10 * d, pb + 3 * d); g.fillText(`${Math.round(x1)}%`, X(x1) - 12 * d, pb + 3 * d); g.fillText(`기준 ${ref}%`, X(ref), pb + 3 * d);
    g.strokeStyle = '#8fa6b6'; g.setLineDash([4 * d, 4 * d]); g.lineWidth = d; g.beginPath(); g.moveTo(X(ref), pt); g.lineTo(X(ref), pb); g.stroke(); g.setLineDash([]);
    pf.e.forEach((e, j) => {
      const cc = [MT_C1, MT_C2][j], step = Math.max(1, Math.floor(e.X.length / 1500));
      g.fillStyle = cc; g.globalAlpha = 0.45;
      for (let i = 0; i < e.X.length; i += step) g.fillRect(X(e.X[i]) - d, Y(e.T[i]) - d, 2 * d, 2 * d);
      g.globalAlpha = 1;
      if (e.fT && e.hi - e.lo >= 4) { g.strokeStyle = cc; g.lineWidth = 2 * d; g.beginPath(); g.moveTo(X(x0), Y(e.fT.a + e.fT.b * x0)); g.lineTo(X(x1), Y(e.fT.a + e.fT.b * x1)); g.stroke(); }
    });
  }
  Object.assign(self, { mtPerfOf, mtPerfSum, mtPerfTr, mtOilSum, mtFfOf, mtFfSum, mtFfHtml, mtTrendPred, mtPredTxt, mtEngHtml, mtEngDraw });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
