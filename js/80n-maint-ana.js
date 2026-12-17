'use strict';
// 🔧 정비 — 🔬 계통 분석(분석 강화 ⑤~⑫ · ⑲ · ⑳) — 비행마다 계통 요약(mtAnaSum → 엔진 추세 요약 s.ana)을 셈하고
//   쌓인 비행으로 추세를 본다(비행을 열지 않아도 된다). 그림마다 🔧 정비 기록 세로선(80m)이 함께 나온다.
//   🔥 엔진: ⑤ 한계 도달 예측 · ⑥ 1 · 2번 짝 비교 · ⑦ 시동 품질 · ⑧ 정지 런다운 · ⑪ 가속 응답
//   🛢 오일 · ⛽ 연료: ⑨ 오일 압력(NG 90% 위 · 지상 아이들) · 오일 온도 오름 · ⑩ 연료량 감소 대 연료 흐름 합
//   📊 사용 · 수명: ⑫ TQ · TOT 머문 시간 · TOT 가중 시간 · 누적 엔진 시간
//   📡 센서 교차 점검: ⑲ T1 · P0 1 ↔ 2 · NP ↔ NR · GPS 고도 ↔ 전파 고도 · IAS ↔ 대지 속도
//   🚁 동력 · 착륙 · HUMS: ⑳ 제자리 · 순항 필요 토크(날씨 · 연료 몫을 지운 값) · 콜렉티브 · 피치 자세(리깅) · 착지 강하율 · NR 흔들림 · HUMS 결함 빈도
//   기록 간격(대개 1초)보다 짧은 일(런다운 · 가속 응답)은 1초 단위로만 잰다. 판정은 정비 참고용이다.

(() => {   // 관리 10 — 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const _an = { sec: 'eng' };
  const AN_SEC = [['eng', '🔥 엔진'], ['oil', '🛢 오일 · ⛽ 연료'], ['use', '📊 사용 · 수명'], ['sen', '📡 센서 교차 점검'], ['af', '🚁 동력 · 착륙 · HUMS 결함']];
  const AN_QE = [30, 50, 70, 90, 100, 114], AN_TE = [500, 600, 700, 800, 851, 900, 951];   // TQ · TOT 띠 경계(머문 시간)
  const AN_HL = 600;   // 착지 강하율 참고 문턱(fpm) — 교범 중착륙 기준이 아님(⚙ 기준으로 옮길 수 있음)
  const _fin = Number.isFinite;
  const _r1 = v => (_fin(v) ? Math.round(v * 10) / 10 : null), _r2 = v => (_fin(v) ? Math.round(v * 100) / 100 : null);
  const _med = a => (a.length ? _mtMed(a) : NaN), _mx = a => a.reduce((m, v) => (v > m ? v : m), -Infinity);

  appStyleAdd('maint-an', String.raw`
#mt-wrap .an-sec { display: flex; flex-wrap: wrap; gap: 4px; margin: 0 0 8px; }
#mt-wrap .an-sec button.on { background: #1d3a52; border-color: #5ec8ff; color: #fff; }
#mt-wrap .an-h { display: grid; grid-template-columns: 92px 1fr 1fr; gap: 3px 8px; align-items: center; font-size: 12px; }
#mt-wrap .an-h i { font-style: normal; color: #8fa6b6; text-align: right; }
#mt-wrap .an-h div { background: #111a22; border-radius: 3px; height: 14px; position: relative; overflow: hidden; }
#mt-wrap .an-h div b { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 3px; }
#mt-wrap .an-h div span { position: absolute; left: 4px; top: -1px; font-size: 11px; color: #e6eef5; }
`);

  // ══ 비행 하나 → 계통 요약(엔진 추세 요약 s.ana · 80-maint mtSummary 가 부른다) ══
  function mtAnaSum(F, A) {
    const H = F.H, P = H.pts, N = P.length, air = H.air; if (N < 10) return null;
    const T = i => (P[i].t - P[0].t) / 1000, dt = i => (i < N - 1 ? clamp((P[i + 1].t - P[i].t) / 1000, 0, 2) : 1);
    const ng = (p, n) => p.x['ng' + n] || 0, o = { v: 1 };
    if (A.eng) {
      // ⑧ 정지 런다운 — NG 55% 아래로 내려온 때부터 10% 아래까지(마지막 정지 · 3분 안)
      o.rd = [1, 2].map(n => {
        const sh = A.shuts.filter(s => s.n === n).pop(); if (!sh) return null;
        let a = sh.i; while (a > 0 && ng(P[a - 1], n) < 55 && T(sh.i) - T(a - 1) < 60) a--;
        let b = sh.i; while (b < N - 1 && ng(P[b], n) >= 10 && T(b) - T(sh.i) < 180) b++;
        return ng(P[b], n) < 10 ? _r1(T(b) - T(a)) : null;
      });
      // ⑪ 가속 응답 — 공중 · 두 엔진: 로터 토크가 3초 안에 10% 넘게 오른 곳마다 NG 가 오른 몫의 90% 에 닿은 시간(가운데값)
      const acc = { 1: [], 2: [] };
      for (let i = 1; i < N - 10; i++) {
        if (!air[i] || !_mtOn(P[i], 1) || !_mtOn(P[i], 2)) continue;
        const q0 = _mtRq(P[i]); if (Math.abs(q0 - _mtRq(P[i - 1])) > 2) continue;
        let k = 0; for (let j = i + 1; j <= i + 3; j++) if (_mtRq(P[j]) - q0 >= 10) { k = j; break; }
        if (!k) continue;
        [1, 2].forEach(n => {
          const g0 = ng(P[i], n); let gm = g0; for (let j = i; j <= i + 10; j++) gm = Math.max(gm, ng(P[j], n));
          if (gm - g0 < 1) return;
          for (let j = i; j <= i + 10; j++) if (ng(P[j], n) >= g0 + 0.9 * (gm - g0)) { acc[n].push(T(j) - T(i)); break; }
        });
        i += 10;
      }
      o.ac = [1, 2].map(n => (acc[n].length ? _r1(_med(acc[n])) : null)); o.acn = acc[1].length;
      // ⑨ 오일 — 공중 NG 90% 위 압력 · 지상 아이들(NG 80% 아래) 압력 · 온도 오름(처음 20점 가운데값 → 가장 높음)
      o.oil = [1, 2].map(n => {
        const hi = [], lo = [], ot = [];
        P.forEach((p, i) => { if (!_mtOn(p, n)) return; const op = p.x['op' + n], t = p.x['ot' + n], g = ng(p, n);
          if (_fin(op) && air[i] && g >= 90) hi.push(op); if (_fin(op) && !air[i] && g < 80) lo.push(op); if (_fin(t)) ot.push(t); });
        if (!hi.length && !lo.length && !ot.length) return null;
        return { hi: _r1(_med(hi)), lo: _r1(_med(lo)), tr: ot.length >= 20 ? _r1(_mx(ot) - _mtMed(ot.slice(0, 20))) : null, mx: ot.length ? _r1(_mx(ot)) : null };
      });
      // ⑥ 1 · 2번 짝 — 공중 두 엔진(분할 표본)의 TOT · NG · 연료 흐름 차 · 토크 분할
      const I = A.split.idx || [];
      o.pair = { dt: _r1(A.split.dTgt), dn: _r2(A.split.dNg), df: _r1(_med(I.map(i => (P[i].x.ff1 || 0) - (P[i].x.ff2 || 0)))), sp: _r1(A.split.m) };
      // ⑫ 사용 — TQ · TOT 띠마다 머문 초 · TOT 가중 시간(800°C 에서 1시간 = 1 · 30°C 오를 때마다 두 배 — 참고 지수)
      const bin = (E, v) => { let k = 0; while (k < E.length && v >= E[k]) k++; return k; };
      const tq = [0, 1].map(() => new Array(AN_QE.length + 1).fill(0)), tg = [0, 1].map(() => new Array(AN_TE.length + 1).fill(0)), tw = [0, 0];
      P.forEach((p, i) => { const d = dt(i); [1, 2].forEach((n, j) => { if (!_mtOn(p, n)) return; const q = p.x['tq' + n], t = p.x['tgt' + n];
        if (_fin(q)) tq[j][bin(AN_QE, q)] += d; if (_fin(t)) { tg[j][bin(AN_TE, t)] += d; if (t > 500) tw[j] += d * 2 ** ((t - 800) / 30); } }); });
      o.us = { tq: tq.map(a => a.map(v => Math.round(v))), tg: tg.map(a => a.map(v => Math.round(v))), tw: tw.map(x => _r2(x / 3600)) };
      // ⑩ 연료량(탱크) 감소 대 연료 흐름 합(80f mtFfOf)
      const ff = mtFfOf(F, A);
      if (ff && ff.fq && ff.fq.ff > 20) o.fq = { u: _r1(ff.fq.used), f: _r1(ff.fq.ff), d: _r1((ff.fq.used / ff.fq.ff - 1) * 100) };
    }
    // ⑲ 센서 교차 점검
    const t1 = [], p0 = [], n1 = [], n2 = [], ra = [], sp = [];
    P.forEach((p, i) => { const x = p.x;
      if (_fin(x.t11) && _fin(x.t12) && x.p0 > 5) t1.push(x.t11 - x.t12);
      if (_fin(x.p01) && _fin(x.p02) && x.p01 > 5 && x.p02 > 5) p0.push(x.p01 - x.p02);
      if (!air[i]) return;
      if (_fin(x.nr) && x.nr > 50) { if (_mtOn(p, 1) && _fin(x.np1)) n1.push(x.np1 - x.nr); if (_mtOn(p, 2) && _fin(x.np2)) n2.push(x.np2 - x.nr); }
      if (_fin(x.ralt) && x.ralt > 20 && x.ralt < 1500 && Math.abs(x.vs || 0) < 300) ra.push(_mtFt(p) - x.ralt);
      if ((x.ias || 0) > 40 && _fin(x.gsMs)) sp.push(x.ias - _mtKt(p));
    });
    const mad = a => { const m = _mtMed(a); return _mtMed(a.map(v => Math.abs(v - m))) * 1.4826; };
    o.sx = { t1: _r1(_med(t1)), p0: _r2(_med(p0)), n1: _r2(_med(n1)), n2: _r2(_med(n2)), ra: ra.length >= 30 ? Math.round(_mtMed(ra)) : null, rs: ra.length >= 30 ? Math.round(mad(ra)) : null, sp: sp.length >= 30 ? _r1(_mtMed(sp)) : null };
    // ⑳ 필요 동력 · 리깅 — 제자리(10kt 아래 30초 넘게 · 처음 5초 빼고) · 순항(IAS 100~130kt · 승강 300fpm 안)
    const hv = [], co = [], ha = [], ht = [], hf = [], cr = [], ci = [], cp = [], nrs = [];
    H.hov.forEach(([a, b]) => { for (let i = a + 5; i < b; i++) { const p = P[i]; if (!air[i]) continue; const q = _mtRq(p);
      if (_fin(q) && q > 0) hv.push(q); if (_fin(p.x.coll)) co.push(p.x.coll); if (_fin(p.x.ralt)) ha.push(p.x.ralt); if (_fin(p.x.t11)) ht.push(p.x.t11); if (_fin(p.x.fq)) hf.push(p.x.fq); } });
    P.forEach((p, i) => { const x = p.x; if (!air[i] || !(x.ias >= 100 && x.ias <= 130) || Math.abs(x.vs || 0) > 300) return;
      const q = _mtRq(p); if (_fin(q) && q > 0) cr.push(q); ci.push(x.ias); if (_fin(x.pit)) cp.push(x.pit); if (_fin(x.nr)) nrs.push(x.nr); });
    const fqs = []; P.forEach(p => { if (_fin(p.x.fq)) fqs.push(p.x.fq); });
    o.pw = { hv: _r1(_med(hv)), co: _r1(_med(co)), ha: _fin(_med(ha)) ? Math.round(_med(ha)) : null, ht: _r1(_med(ht)), hf: _fin(_med(hf)) ? Math.round(_med(hf)) : null,
      cr: _r1(_med(cr)), ci: _r1(_med(ci)), cp: _r1(_med(cp)), fq0: fqs.length >= 30 ? Math.round(_mtMed(fqs.slice(0, 30))) : null };
    o.nr = nrs.length >= 30 ? { sd: _r2(_mtSd(nrs)), m: _r1(_mtMean(nrs)) } : null;
    // 착지 강하율 — 공중 구간의 끝마다 앞 6초 ~ 뒤 1초에서 가장 빠른 강하(fpm)
    const ld = []; H.legs.forEach(([, b]) => { if (b >= N - 1) return; let m = 0; for (let i = Math.max(0, b - 6); i <= Math.min(N - 1, b + 1); i++) m = Math.min(m, P[i].x.vs || 0); ld.push(-m); });
    o.hl = ld.length ? { mx: Math.round(_mx(ld)), n: ld.filter(v => v > AN_HL).length, c: ld.length } : null;
    // HUMS 결함 — 이 세션의 ERROR · ALERT 수 · 오류 글마다 횟수(가장 잦은 15)
    const G = F.log;
    if (G && (G.has.error || G.has.alert)) {
      const e = {}; G.ev.forEach(x => { if (x.src === 'error') { const k = String(x.txt || '').slice(0, 60); e[k] = (e[k] || 0) + 1; } });
      o.hf = { ne: G.has.error ? G.n.error : null, na: G.has.alert ? G.n.alert : null, e: Object.fromEntries(Object.entries(e).sort((a, b) => b[1] - a[1]).slice(0, 15)) };
    }
    return o;
  }

  // ── 여러 비행 직선 맞춤 — y = b0 + Σ bj · Xj · res = 몫을 지운 값(잔차 + 평균) ──
  function mxFit(y, X) {
    const I = []; y.forEach((v, i) => { if (_fin(v) && X.every(x => _fin(x[i]))) I.push(i); });
    const k = X.length + 1; if (I.length < k + 3) return null;
    const A = Array.from({ length: k }, () => new Array(k).fill(0)), B = new Array(k).fill(0);
    I.forEach(i => { const r = [1, ...X.map(x => x[i])]; for (let a = 0; a < k; a++) { B[a] += r[a] * y[i]; for (let b = 0; b < k; b++) A[a][b] += r[a] * r[b]; } });
    for (let c = 0; c < k; c++) {
      let p = c; for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[c], A[p]] = [A[p], A[c]]; [B[c], B[p]] = [B[p], B[c]];
      if (Math.abs(A[c][c]) < 1e-9) return null;
      for (let r = 0; r < k; r++) { if (r === c) continue; const f = A[r][c] / A[c][c]; for (let q = c; q < k; q++) A[r][q] -= f * A[c][q]; B[r] -= f * B[c]; }
    }
    const b = B.map((v, c) => v / A[c][c]), pred = i => b[0] + X.reduce((s, x, j) => s + b[j + 1] * x[i], 0);
    const ym = _mtMean(I.map(i => y[i])), S = new Set(I); let ss = 0, st = 0; I.forEach(i => { ss += (y[i] - pred(i)) ** 2; st += (y[i] - ym) ** 2; });
    return { b, n: I.length, r2: st > 0 ? 1 - ss / st : 0, res: y.map((v, i) => (S.has(i) ? v - pred(i) + ym : NaN)) };
  }

  // ══ 🔬 화면 — 갈래마다 그림 카드 ══
  const C1 = () => MT_C1, C2 = () => MT_C2;
  const _a = (r, k) => r.ana && r.ana[k];
  const _e2 = (f, n = ['1번', '2번']) => [0, 1].map(j => ({ n: n[j], c: j ? C2() : C1(), f: r => f(r, j) }));
  function _anCards(sec, rows, L) {
    if (sec === 'eng') return [
      { id: 'tgtm', t: 'TOT 마진(OAT 보정 · 기준 토크)', u: '°C', dir: -1, lim: 0, S: _e2((r, j) => mtPerfTr(r, 0, L)[j]) },
      { id: 'ngm', t: 'NG 마진(OAT 보정 · 기준 토크)', u: '%', dir: -1, lim: 0, S: _e2((r, j) => mtPerfTr(r, 1, L)[j]) },
      { id: 'pdt', t: '⑥ 짝 비교 — TOT 차 1번 − 2번(공중 두 엔진)', u: '°C', dir: 0, zero: true, S: [{ n: 'TOT 차', f: r => (_a(r, 'pair') || {}).dt }], note: '한쪽 엔진만 성능이 떨어지면(압축기 오염 · 연료 노즐 · 센서) 이 차가 한쪽으로 꾸준히 벌어집니다.' },
      { id: 'pdn', t: '⑥ 짝 비교 — NG 차 1번 − 2번', u: '%', dir: 0, zero: true, S: [{ n: 'NG 차', f: r => (_a(r, 'pair') || {}).dn }] },
      { id: 'pdf', t: '⑥ 짝 비교 — 연료 흐름 차 1번 − 2번', u: 'pph', dir: 0, zero: true, S: [{ n: '연료 흐름 차', f: r => (_a(r, 'pair') || {}).df }] },
      { id: 'psp', t: '⑥ 짝 비교 — TQ 분할 평균(1번 − 2번)', u: '%', dir: 0, zero: true, lim: L.split, S: [{ n: 'TQ 분할', f: r => (r.split ? r.split.m : (_a(r, 'pair') || {}).sp) }], note: '분할이 한쪽으로 꾸준하면 FADEC 토크 맞춤 · TQ 센서 · 엔진 성능 차를 살펴볼 만합니다.' },
      { id: 'stpk', t: '⑦ 시동 최고 TOT', u: '°C', dir: 1, lim: L.tgtSt, S: _e2((r, j) => r.eng && r.eng[j] && r.eng[j].st && r.eng[j].st.pk) },
      { id: 'st60', t: '⑦ 시동 — NG 60% 까지', u: '초', dir: 1, S: _e2((r, j) => r.eng && r.eng[j] && r.eng[j].st && r.eng[j].st.t60) },
      { id: 'stlo', t: '⑦ 시동 — 점화(TOT 100°C 오름)까지', u: '초', dir: 1, S: _e2((r, j) => r.eng && r.eng[j] && r.eng[j].st && r.eng[j].st.lo), note: '점화가 늦어지면 점화 계통 · 연료 분사 · 시동기를 의심해 볼 수 있습니다.' },
      { id: 'rd', t: '⑧ 정지 런다운(NG 55% → 10%)', u: '초', dir: -1, S: _e2((r, j) => (_a(r, 'rd') || [])[j]), note: '런다운이 짧아지면 회전부 끌림(베어링 · 마찰)을 의심합니다 — 기록 간격 1초 단위.' },
      { id: 'acc', t: '⑪ 가속 응답 — 토크 요구 뒤 NG 90% 까지', u: '초', dir: 1, S: _e2((r, j) => (_a(r, 'ac') || [])[j]), note: '로터 토크가 3초 안에 10% 넘게 오른 곳마다 잰 가운데값 — 한 엔진만 느려지면 연료 조절 · 압축기 블리드를 살펴볼 만합니다(1초 단위).' },
    ];
    if (sec === 'oil') return [
      { id: 'ophi', t: '⑨ 오일 압력 — 공중 NG 90% 위', u: 'psi', dir: -1, S: _e2((r, j) => ((_a(r, 'oil') || [])[j] || {}).hi), note: '같은 회전수에서 압력이 꾸준히 내려가면 오일 펌프 · 필터 · 베어링 틈 · 압력 센서를 살펴봅니다.' },
      { id: 'oplo', t: '⑨ 오일 압력 — 지상 아이들(NG 80% 아래)', u: 'psi', dir: -1, S: _e2((r, j) => ((_a(r, 'oil') || [])[j] || {}).lo) },
      { id: 'otr', t: '⑨ 오일 온도 오름(처음 → 가장 높음)', u: '°C', dir: 1, S: _e2((r, j) => ((_a(r, 'oil') || [])[j] || {}).tr) },
      { id: 'otm', t: '⑨ 오일 온도 가장 높음', u: '°C', dir: 1, S: _e2((r, j) => ((_a(r, 'oil') || [])[j] || {}).mx), note: '외기가 비슷한데 오르면 오일 냉각기 · 냉각 팬 · 오일 양을 살펴봅니다.' },
      { id: 'fqd', t: '⑩ 연료량 감소 ÷ 연료 흐름 합', u: '%', dir: 0, zero: true, lim: L.eDFf, S: [{ n: '차', f: r => (_a(r, 'fq') || {}).d }], note: '탱크 연료량이 연료 흐름을 쌓은 값보다 꾸준히 더 줄면 연료 샘 · 연료량 계기 · 연료 흐름 계기를 살펴봅니다(±10% 안이 보통).' },
      { id: 'ffr', t: '⑩ 연료 흐름 — PERF 모델 대비', u: '%', dir: 0, zero: true, lim: L.eDFf, S: _e2((r, j) => r.ffr && r.ffr[j]) },
      { id: 'fqu', t: '⑩ 쓴 연료 — 탱크 · 연료 흐름', u: 'lb', dir: 0, S: [{ n: '탱크', c: '#3ecf6e', f: r => (_a(r, 'fq') || {}).u }, { n: '연료 흐름 합', c: '#c792ea', f: r => (_a(r, 'fq') || {}).f }] },
    ];
    if (sec === 'use') return [
      { id: 'tw', t: '⑫ TOT 가중 시간(비행마다)', u: 'h', dir: 1, S: _e2((r, j) => ((_a(r, 'us') || {}).tw || [])[j]), note: '800°C 에서 1시간 = 1 · 30°C 오를 때마다 두 배로 센 참고 지수(수명 소모의 상대 비교용 — 교범 수명 계산이 아님).' },
      { id: 'twc', t: '⑫ 누적 — TOT 가중 시간 · 엔진 운전 시간', u: 'h', dir: 0, S: (() => { const c = [[0, 0], [0, 0]]; return [
        { n: '1번 가중', c: C1(), f: r => (c[0][0] += ((_a(r, 'us') || {}).tw || [])[0] || 0) },
        { n: '2번 가중', c: C2(), f: r => (c[0][1] += ((_a(r, 'us') || {}).tw || [])[1] || 0) },
        { n: '1번 운전', c: '#80cbc4', f: r => (c[1][0] += ((r.eng && r.eng[0] && r.eng[0].run) || 0) / 3600) },
        { n: '2번 운전', c: '#ffd54f', f: r => (c[1][1] += ((r.eng && r.eng[1] && r.eng[1].run) || 0) / 3600) }]; })() },
      { id: 'u1', t: '⑫ 높은 출력 사용 — TQ 100% 넘은 초', u: '초', dir: 1, S: _e2((r, j) => { const a = (((_a(r, 'us') || {}).tq) || [])[j]; return a ? a[5] + a[6] : NaN; }) },
    ];
    if (sec === 'sen') return [
      { id: 't1', t: '⑲ T1(외기) 1번 − 2번', u: '°C', dir: 0, zero: true, lim: 3, S: [{ n: 'T1 차', f: r => (_a(r, 'sx') || {}).t1 }], note: '두 엔진 입구 온도는 거의 같아야 합니다 — 차가 벌어지면 그 센서(엔진 성능 보정 · TOT 마진에 쓰임)를 살펴봅니다.' },
      { id: 'p0', t: '⑲ P0(기압) 1번 − 2번', u: 'psi', dir: 0, zero: true, lim: 0.3, S: [{ n: 'P0 차', f: r => (_a(r, 'sx') || {}).p0 }] },
      { id: 'np', t: '⑲ NP − NR(공중 · 엔진마다)', u: '%', dir: 0, zero: true, lim: 2, S: _e2((r, j) => (_a(r, 'sx') || {})['n' + (j + 1)]), note: '구동 중에는 NP 와 NR 이 같아야 합니다 — 한쪽만 벌어지면 NP · NR 센서(픽업)를 살펴봅니다.' },
      { id: 'ra', t: '⑲ GPS 고도 − 전파 고도(가운데값 · 흔들림)', u: 'ft', dir: 0, S: [{ n: '가운데값', c: '#4fc3f7', f: r => (_a(r, 'sx') || {}).ra }, { n: '흔들림(σ)', c: '#ff7a59', f: r => (_a(r, 'sx') || {}).rs }], note: '바다 위(1500ft 아래)에서는 거의 일정합니다 — 흔들림이 커지면 전파 고도계(안테나 · 케이블)를 의심합니다. 땅 위 비행이 많으면 지형 몫이 섞입니다.' },
      { id: 'sp', t: '⑲ IAS − 대지 속도(가운데값)', u: 'kt', dir: 0, zero: true, S: [{ n: 'IAS − GS', f: r => (_a(r, 'sx') || {}).sp }], note: '바람 몫이 섞여 비행마다 흔들립니다 — 여러 비행에서 한쪽으로 꾸준히 치우치면 피토 · 정압 계통을 살펴볼 만합니다.' },
    ];
    // af — ⑳
    const hv = rows.map(r => (_a(r, 'pw') || {}).hv), fit = mxFit(hv.map(v => (v == null ? NaN : v)), [rows.map(r => { const v = (_a(r, 'pw') || {}).hf; return v == null ? NaN : v; }), rows.map(r => { const v = (_a(r, 'pw') || {}).ht; return v == null ? NaN : v; })]);
    const crv = rows.map(r => (_a(r, 'pw') || {}).cr), fit2 = mxFit(crv.map(v => (v == null ? NaN : v)), [rows.map(r => { const v = (_a(r, 'pw') || {}).fq0; return v == null ? NaN : v; }), rows.map(r => (r.pm && _fin(r.pm.oat) ? r.pm.oat : NaN))]);
    return [
      { id: 'hv', t: '⑳ 제자리 필요 토크', u: '%', dir: 1, S: [{ n: '그대로', c: '#8fa6b6', f: r => (_a(r, 'pw') || {}).hv }].concat(fit ? [{ n: '연료 · 외기 몫을 지움', c: '#4fc3f7', f: (r => { const i = rows.indexOf(r); return fit.res[i]; }) }] : []),
        note: `같은 무게 · 외기에서 제자리 토크가 꾸준히 오르면 로터 효율(블레이드 앞전 · 트림 탭) · 동력 전달 손실 · TQ 센서를 살펴봅니다.${fit ? ` 맞춤 R² ${mxF(fit.r2)} · 비행 ${fit.n}` : ' (연료량 · 외기가 함께 있는 비행 6번부터 몫을 지웁니다)'}` },
      { id: 'cr', t: '⑳ 순항 필요 토크(IAS 100~130kt)', u: '%', dir: 1, S: [{ n: '그대로', c: '#8fa6b6', f: r => (_a(r, 'pw') || {}).cr }].concat(fit2 ? [{ n: '연료 · 외기 몫을 지움', c: '#4fc3f7', f: (r => fit2.res[rows.indexOf(r)]) }] : []), note: '항력(문 · 장착물) · 로터 리깅이 바뀌면 같은 속도의 토크가 달라집니다.' },
      { id: 'cp', t: '⑳ 순항 피치 자세 · 제자리 콜렉티브(리깅)', u: '', dir: 0, S: [{ n: '순항 피치(°)', c: '#c792ea', f: r => (_a(r, 'pw') || {}).cp }, { n: '제자리 콜렉티브(%)', c: '#ffd54f', f: r => (_a(r, 'pw') || {}).co }], note: '같은 조건에서 자세 · 콜렉티브가 갑자기 달라지면 조종 계통 리깅 · 무게중심을 확인합니다.' },
      { id: 'hl', t: '⑳ 착지 강하율(비행마다 가장 셈)', u: 'fpm', dir: 1, lim: AN_HL, S: [{ n: '가장 센 착지', c: '#ff7a59', f: r => (_a(r, 'hl') || {}).mx }], note: `GPS 승강률(1초)로 본 참고값 — ${AN_HL}fpm 넘으면 착륙 장치 · 기체 점검이 필요한지 교범의 중착륙 기준으로 확인합니다.` },
      { id: 'nr', t: '⑳ 순항 NR 흔들림(σ)', u: '%', dir: 1, S: [{ n: 'NR σ', c: '#80cbc4', f: r => (_a(r, 'nr') || {}).sd }], note: '같은 비행 조건에서 NR 이 더 흔들리면 FADEC NR 조절 · 엔진 사이 부하 맞춤을 살펴봅니다.' },
      { id: 'hf', t: '⑳ HUMS 오류 · 경보 수(세션마다)', u: '개', dir: 1, S: [{ n: 'ERROR', c: '#ff7a59', f: r => (_a(r, 'hf') || {}).ne }, { n: 'ALERT', c: '#ffd54f', f: r => (_a(r, 'hf') || {}).na }] },
    ];
  }
  const _vals = (S, rows) => rows.map(r => { const x = S.f(r); return _fin(x) ? x : NaN; });
  function _anCardHtml(c, rows, T) {
    const ev = c.S.map(s => ({ s, e: mxEval(_vals(s, rows), c.dir || 0, c.lim, T, c.u) }));
    return `<div class="mt-card"><h3>${escHtml(c.t)}</h3><canvas id="mt-an-${c.id}" style="height:${c.h || 150}px"></canvas><div class="mt-note">${ev.map(({ s, e }) => e.n
      ? `<span style="color:${s.c || '#e6e6e6'}">${escHtml(s.n)}</span> ${mxLvHtml(e.lv)} · 최근 <b>${mxF(e.last)}</b>${c.u}${_fin(e.m) ? ` · 앞 평균 ${mxF(e.m)}` : ''}${e.why ? ` · <b>${escHtml(e.why)}</b>` : ''}`
      : `<span class="mt-dim">${escHtml(s.n)} — 값 없음</span>`).join('<br>')}${c.note ? `<br><span class="mt-dim">${c.note}</span>` : ''}</div></div>`;
  }
  // ⑤ 한계 도달 예측 — TOT · NG 마진 · 시동 TOT(엔진마다)
  function _anPredHtml(rows, L) {
    const T = rows.map(r => r.t0), it = [['TOT 마진', '°C', j => rows.map(r => mtPerfTr(r, 0, L)[j]), 0, -1], ['NG 마진', '%', j => rows.map(r => mtPerfTr(r, 1, L)[j]), 0, -1],
      ['시동 최고 TOT', '°C', j => rows.map(r => r.eng && r.eng[j] && r.eng[j].st && r.eng[j].st.pk), L.tgtSt, 1], ['오일 압력(NG 90% 위)', 'psi', j => rows.map(r => ((_a(r, 'oil') || [])[j] || {}).hi), null, -1]];
    const cell = (v, lim, dir, u) => { const a = v.map(x => (_fin(x) ? x : NaN)), e = mxEval(a, dir, lim, T, u); if (!e.n) return '<td class="mt-dim">—</td>';
      return `<td>${mxLvHtml(e.lv)} ${_mtR(e.last, 1)}${u}${_fin(lim) && lim !== null ? mtPredTxt(a, T, lim, dir, u).replace(/^<br>/, ' ') : _fin(e.slope) ? ` <span class="mt-dim">10비행마다 ${e.slope >= 0 ? '+' : ''}${mxF(e.slope)}${u}</span>` : ''}</td>`; };
    return `<div class="mt-card wide"><h3>⑤ 한계 도달 예측 — 마지막 20비행에 맞춘 직선</h3><div class="mt-scroll"><table><tr><th>지표</th><th>1번 엔진</th><th>2번 엔진</th></tr>
      ${it.map(([n, u, f, lim, dir]) => `<tr><td>${n}</td>${cell(f(0), lim, dir, u)}${cell(f(1), lim, dir, u)}</tr>`).join('')}</table></div>
      <div class="mt-note">마진 = ⚙ 한계 − OAT 보정 값(🔥 엔진 성능 · 기준 토크) — 0 에 닿으면 그 토크에서 한계에 이릅니다. 날씨 · 임무로 흔들리니 엔진 세척 · 점검 시기를 잡는 참고로만 씁니다.</div></div>`;
  }
  // ⑦ 시동 걸림 · 고온 비율
  function _anStartHtml(rows) {
    const s = [0, 1].map(j => rows.reduce((o, r) => { const e = r.eng && r.eng[j]; if (e) { o.n += e.sn || 0; o.h += e.hung || 0; o.t += e.hot || 0; } return o; }, { n: 0, h: 0, t: 0 }));
    return `<div class="mt-card"><h3>⑦ 시동 품질 — ${rows.length}비행</h3><div class="mt-scroll"><table><tr><th></th><th class="n">시동</th><th class="n">걸림 · 중단</th><th class="n">고온</th></tr>
      ${s.map((o, j) => `<tr><td style="color:${j ? MT_C2 : MT_C1}">${j + 1}번</td><td class="n">${o.n}</td><td class="n ${o.h ? 'mt-cau' : ''}">${o.h}${o.n ? ` (${Math.round(o.h / o.n * 100)}%)` : ''}</td><td class="n ${o.t ? 'mt-exc' : ''}">${o.t}</td></tr>`).join('')}</table></div>
      <div class="mt-note">걸림 = 120초 안에 NG 60% 에 못 미침 · 고온 = 시동 TOT ⚙ 문턱 넘음 — 한 엔진에서 잦으면 시동기 · 점화 · 연료 계통을 살펴봅니다.</div></div>`;
  }
  // ⑫ 머문 시간 막대(두 엔진)
  function _anHist(title, edges, u, arr) {
    const lab = edges.map((e, i) => (i ? `${edges[i - 1]}~${e}` : `${e} 아래`)).concat([`${edges[edges.length - 1]} 위`]);
    const tot = arr.map(a => a.reduce((s, v) => s + v, 0) || 1);
    return `<div class="mt-card"><h3>${title}</h3><div class="an-h">${lab.map((l, k) => `<i>${l}${u}</i>${[0, 1].map(j => { const p = arr[j][k] / tot[j] * 100;
      return `<div title="${j + 1}번 ${_mtMs(arr[j][k])} · ${_mtR(p, 1)}%"><b style="width:${Math.min(100, p).toFixed(1)}%;background:${j ? MT_C2 : MT_C1}"></b><span>${p >= 0.05 ? _mtR(p, 1) + '%' : ''}</span></div>`; }).join('')}`).join('')}</div>
      <div class="mt-note"><span style="color:${MT_C1}">1번</span> · <span style="color:${MT_C2}">2번</span> — 고른 기간의 엔진 운전 시간 가운데 그 띠에 머문 몫.</div></div>`;
  }
  function _anUseHtml(rows) {
    const sum = (k, n) => { const o = [new Array(n).fill(0), new Array(n).fill(0)]; rows.forEach(r => { const u = _a(r, 'us'); if (u && u[k]) [0, 1].forEach(j => (u[k][j] || []).forEach((v, i) => { o[j][i] += v || 0; })); }); return o; };
    const tq = sum('tq', AN_QE.length + 1), tg = sum('tg', AN_TE.length + 1), air = rows.reduce((s, r) => s + (r.airS || 0), 0);
    const cyc = [0, 1].map(j => rows.reduce((s, r) => s + ((r.eng && r.eng[j] && r.eng[j].cyc) || 0), 0)), tw = [0, 1].map(j => rows.reduce((s, r) => s + (((_a(r, 'us') || {}).tw || [])[j] || 0), 0));
    return `<div class="mt-card"><h3>⑫ 고른 기간 합 — ${rows.length}비행</h3><div class="mt-kv"><span>공중 시간</span><b>${_mtR(air / 3600, 1)} h</b>
      <span>엔진 사이클</span><div><span style="color:${MT_C1}">1번 ${_mtR(cyc[0], 1)}</span> · <span style="color:${MT_C2}">2번 ${_mtR(cyc[1], 1)}</span> <span class="mt-dim">(⏱ 비행시간 관리 셈)</span></div>
      <span>TOT 가중 시간</span><div><span style="color:${MT_C1}">1번 ${mxF(tw[0])}</span> · <span style="color:${MT_C2}">2번 ${mxF(tw[1])}</span> <span class="mt-dim">(참고 지수)</span></div></div></div>
      ${_anHist('⑫ TQ 띠에 머문 시간', AN_QE, '%', tq)}${_anHist('⑫ TOT 띠에 머문 시간', AN_TE, '°C', tg)}`;
  }
  // ⑳ HUMS 결함 빈도 — 오류 글마다 횟수 · 나온 비행 수
  function _anHfHtml(rows) {
    const C = {}; rows.forEach(r => { const h = _a(r, 'hf'); if (h && h.e) Object.entries(h.e).forEach(([k, n]) => { const o = C[k] || (C[k] = { n: 0, f: 0, last: 0 }); o.n += n; o.f++; o.last = r.t0; }); });
    const L = Object.entries(C).sort((a, b) => b[1].f - a[1].f || b[1].n - a[1].n).slice(0, 12), mx = L.length ? L[0][1].f : 1;
    return `<div class="mt-card wide"><h3>⑳ HUMS 반복 결함 — 오류 글마다 나온 비행 수</h3>${L.length ? `<div class="mt-scroll"><table><tr><th>오류(ERROR.HSD)</th><th>나온 비행</th><th class="n">모두</th><th class="n">마지막</th></tr>
      ${L.map(([k, o]) => `<tr><td>${escHtml(k)}</td><td><span class="hl-bar" style="width:${Math.max(4, o.f / mx * 160)}px;background:${o.f / rows.length > 0.5 ? '#ff7a59' : '#4fc3f7'}"></span> ${o.f} / ${rows.length}</td><td class="n">${o.n}</td><td class="n">${new Date(o.last + 9 * 3600e3).toISOString().slice(0, 10)}</td></tr>`).join('')}</table></div>`
      : '<div class="mt-dim">ERROR.HSD 를 함께 연 비행이 없습니다 — HUMS 카드 폴더 전체를 열면(📁 폴더 열기) 세션마다 오류를 셉니다.</div>'}
      <div class="mt-note">비행 절반 넘게 되풀이되는 오류(주황)는 센서 · 배선 · HUMS 장비의 지속 결함일 수 있습니다 — 🩺 HUMS 상태에서 그 비행의 글과 도움말을 봅니다.</div></div>`;
  }
  function mtAnHtml() {
    const { tails, tail } = mxTail(), rows = mxRows(tail), L = mtLim(), T = rows.map(r => r.t0);
    const bar = mxBarHtml(tails, tail), secs = `<div class="an-sec">${AN_SEC.map(([k, n]) => `<button type="button" class="mt-btn ${k === _an.sec ? 'on' : ''}" data-mt="an:sec:${k}">${n}</button>`).join('')}</div>`;
    if (!rows.length) return bar + mxNoData();
    const has = rows.filter(r => r.ana).length;
    const head = has < rows.length ? `<div class="mt-card wide mt-note">이 기간 ${rows.length}비행 가운데 ${rows.length - has}비행은 예전 판으로 저장해 새 분석 값이 없습니다 — 🔄 저장한 비행 다시 분석을 누르면 채웁니다.</div>` : '';
    const cards = _anCards(_an.sec, rows, L).map(c => _anCardHtml(c, rows, T)).join('');
    const pre = _an.sec === 'eng' ? _anPredHtml(rows, L) + _anStartHtml(rows) : _an.sec === 'use' ? _anUseHtml(rows) : '';
    const post = _an.sec === 'af' ? _anHfHtml(rows) : '';
    return `${bar}${secs}${head}<div class="mt-grid">${pre}${cards}${post}</div>
    <div class="mt-note">${escHtml(tail)} · ${rows.length}비행 — 그림의 엷은 띠 = 앞 비행들의 평균 ± 2σ · 빨간 점선 = 한계 · 🔧 = 정비 기록(🏥 기체 건강). 판정은 정비 참고용이며 정비 판단은 교범 · 정비 기록으로 합니다.</div>`;
  }
  function mtAnDraw() {
    const { tail } = mxTail(), rows = mxRows(tail); if (!rows.length) return;
    _anCards(_an.sec, rows, mtLim()).forEach(c => mxChart(`mt-an-${c.id}`, rows, c.S.map(s => ({ v: _vals(s, rows), c: s.c, n: s.n })), { lim: c.lim, zero: c.zero, band: c.S.length === 1, tail }));
  }
  function mtAnClick(v) { const [a, x] = v.split(':'); if (a === 'sec' && AN_SEC.some(s => s[0] === x)) { _an.sec = x; _mtBody(); } }
  function mtAnSet() { _mtBody(); }
  Object.assign(self, { mtAnaSum, mxFit, mtAnHtml, mtAnDraw, mtAnClick, mtAnSet });   // 내놓는 이름 — 80-maint(mtSummary) · 80b(MT_PAGE an) · 80m(고르기 · 누름) · 80o(mxFit)
})();
