// ══ 🔧 HUMS 분석 — 🛟 훈련 · 해상 · 🎓 평가 · 조종사 · 🎬 강평 연결(묶음 C) ══
//   🛟 자동회전(로터 토크가 빠진 강하)과 한 엔진 훈련(한 엔진만 일함)을 찾아 채점하고, 제자리마다 전파 고도로 해상 제자리 · 호이스트를 보고,
//      선회(같은 IAS · 고도로 200° 넘게 돈 곳)의 대지속도 원에서 바람을 추정한다.
//   🎓 평가 채점표 — 항목마다 이 비행 값으로 자동 판정(S · U) + 평가관이 바꿈 · 조종사별 기록(이 기기에만 — localStorage mtEval · 어디로도 보내지 않는다)
//   🎬 — 그 순간을 강평(28-debrief.js)에서: 비행을 강평 저장 목록에 넣고 시작 화면에서 화면을 고르면 그 시각에서 열린다(28b-hums.js humsDbfQueue)
//   기준(⚙)은 모두 교범 값이 아닌 기본값이다 — 80-maint.js mtLimRows 의 '훈련' · '해상' · '평가' 줄
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  appStyleAdd('maint-tn', String.raw`
#mt-wrap .mt-mini { padding: 1px 6px; font-size: 11px; margin-left: 3px; }
#mt-wrap td.mt-acts { white-space: nowrap; }
#mt-wrap .ev-in td { padding: 3px 6px; vertical-align: middle; }
#mt-wrap .ev-in input, #mt-wrap .ev-in select, #mt-wrap .ev-in textarea { width: 100%; min-width: 8em; padding: 5px 7px; border-radius: 6px; border: 1px solid #34495c; background: #0b131b; color: inherit; font: inherit; }
#mt-wrap .ev-in textarea { min-height: 3.2em; resize: vertical; }
#mt-wrap .ev-g { font-weight: 700; }
#mt-wrap .ev-g.S { color: #3cff6a; } #mt-wrap .ev-g.U { color: #ff6b5f; }
#mt-wrap select.ev-ov { min-width: 7em; }
#mt-wrap .ev-res { font-size: 1.15em; margin: 8px 0 2px; }
`);

  const MG_EVAL_KEY = 'mtEval';
  const MG_KIND = ['표준화 평가', '정기 평가', '훈련 비행', '기타'];
  const MG_G = { S: '만족(S)', U: '불만족(U)', '-': '해당 없음' };
  const _mg = { pl: '', wd: 0, del: 0 };
  const _mgOver = (v, l) => Math.max(0, v - l);
  const _mgSum = o => Object.values(o).reduce((s, v) => s + v, 0);
  const _mgScore = pen => Math.round(clamp(100 - _mgSum(pen), 0, 100));
  const _mgRaOk = p => Number.isFinite(p.x.ralt) && p.x.ralt > 0 && p.x.ralt < 2500;   // 전파 고도(2,500ft 아래에서만 믿는다)

  // ── 🛟 자동회전 — 공중에서 로터 토크(두 엔진 평균)가 atTq 아래로 5초 넘게 · 그 사이 강하율 500fpm 넘음 ──
  //   NR 띠(atNrLo ~ atNrHi) 안 비율 · IAS(마지막 3초 — 플레어 — 는 뺀다)가 목표 ± 허용 안 비율 · 출력 회복 높이 · 회복 15초 안 최대 엔진 TQ(5분 출력 한계와) · NR 높음
  function _mgAuto(F, A) {
    const H = F.H, P = H.pts, N = P.length, air = H.air, L = A.L, T = i => (P[i].t - P[0].t) / 1000;
    if (!A.eng) return [];
    return _mtSpans(P, (p, i) => air[i] && _mtRq(p) <= L.atTq, 1).map(([a, b]) => {
      const I = []; for (let i = a; i <= b; i++) I.push(i);
      if (T(b) - T(a) + 1 < 5 || Math.min(...I.map(i => P[i].x.vs || 0)) > -500) return null;
      const ra = I.every(i => _mgRaOk(P[i])), h = i => ra ? P[i].x.ralt : _mtFt(P[i]) - (H.gnd || 0);
      const nr = I.map(i => P[i].x.nr).filter(Number.isFinite), J = I.filter(i => i <= b - 3), ias = J.map(i => P[i].x.ias || 0);
      const R = []; for (let i = b + 1; i <= Math.min(N - 1, b + 15); i++) R.push(i);
      const td = R.some(i => !air[i]), rod = I.map(i => -(P[i].x.vs || 0));
      const o = { a, b, t: T(a), dur: T(b) - T(a) + 1, ra, h0: h(a), h1: h(b), td,
        nrMin: nr.length ? Math.min(...nr) : NaN, nrMax: nr.length ? Math.max(...nr) : NaN, nrIn: nr.length ? nr.filter(v => v >= L.atNrLo && v <= L.atNrHi).length / nr.length : 0,
        nrEntry: Math.min(...I.filter(i => i <= a + 5).map(i => P[i].x.nr).filter(Number.isFinite), 999),
        ias: _mtMean(ias), iasIn: ias.length ? ias.filter(v => Math.abs(v - L.atIas) <= L.atIasTol).length / ias.length : 0,
        maxRod: Math.max(...rod), rod: _mtMean(rod), recTq: R.length ? Math.max(...R.map(i => Math.max(P[i].x.tq1 || 0, P[i].x.tq2 || 0))) : NaN };
      o.pen = { nr: 40 * (1 - o.nrIn), ias: 20 * (1 - o.iasIn), rec: !td && o.h1 < L.atRec ? 20 : 0, nrHi: o.nrMax > L.nrHi ? 10 : 0, tq: o.recTq > L.tq5 ? 10 : 0 };
      o.score = _mgScore(o.pen);
      return o;
    }).filter(Boolean);
  }
  // ── 🛟 한 엔진 훈련(OEI) — 공중에서 한 엔진 TQ 가 otTq 아래 · 다른 엔진 30% 넘게 5초 넘게(훈련 · 실제 모두) ──
  //   일한 엔진 TQ 최대(한 엔진 연속 · 2.5분 출력 한계와) · NR 최저(공중 NR 띠와) · 고도 잃음(시작 높이 − 그 사이 가장 낮은 높이 · GPS)
  function _mgOei(F, A) {
    const H = F.H, P = H.pts, air = H.air, L = A.L, T = i => (P[i].t - P[0].t) / 1000, out = [];
    if (!A.eng) return out;
    [1, 2].forEach(n => {
      const m = 3 - n, tq = (p, k) => p.x['tq' + k] || 0;
      _mtSpans(P, (p, i) => air[i] && tq(p, n) <= L.otTq && tq(p, m) >= 30, 1).forEach(([a, b]) => {
        if (T(b) - T(a) + 1 < 5) return;
        const I = []; for (let i = a; i <= b; i++) I.push(i);
        const live = I.map(i => tq(P[i], m)), nr = I.map(i => P[i].x.nr).filter(Number.isFinite), alt = I.map(i => _mtFt(P[i])), ias = I.map(i => P[i].x.ias || 0);
        const o = { a, b, n, m, t: T(a), dur: T(b) - T(a) + 1, liveMax: Math.max(...live), live: _mtMean(live), tgtMax: Math.max(...I.map(i => P[i].x['tgt' + m] || 0)),
          nrMin: nr.length ? Math.min(...nr) : NaN, lost: Math.max(0, alt[0] - Math.min(...alt)), ias: _mtMean(ias), iasMin: Math.min(...ias) };
        o.pen = { tq: o.liveMax > L.oei25 ? 30 : o.liveMax > L.oeiCont ? 10 : 0, nr: o.nrMin < L.nrLoR ? 30 : o.nrMin < L.nrLo ? 15 : 0, alt: Math.min(20, _mgOver(o.lost, L.otAlt) / 10) };
        o.score = _mgScore(o.pen);
        out.push(o);
      });
    });
    return out.sort((x, y) => x.a - y.a);
  }
  // ── 🛟 바람 — 선회에서 대지속도 벡터(동 · 북 kt)는 원을 그린다: 가운데 = 바람(불어 가는 쪽) · 반지름 = TAS ──
  //   같은 IAS(±4kt) · 고도(±125ft) · 3분 안에서 대지 진로가 200° 넘게 돈 곳마다 원을 맞춘다(Kasa 최소 제곱) · 맞춤 RMS 4kt · TAS/IAS 0.85~1.45 일 때만
  function _mgCircle(V) {
    let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, sz = 0, sxz = 0, syz = 0; const n = V.length;
    V.forEach(([x, y]) => { const z = x * x + y * y; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; sz += z; sxz += x * z; syz += y * z; });
    // [2sxx 2sxy sx; 2sxy 2syy sy; 2sx 2sy n] · [a b c] = [sxz syz sz]
    const M = [[2 * sxx, 2 * sxy, sx], [2 * sxy, 2 * syy, sy], [2 * sx, 2 * sy, n]], r = [sxz, syz, sz];
    const det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const D = det(M); if (!D) return null;
    const col = k => det(M.map((row, j) => row.map((v, q) => q === k ? r[j] : v)) ) / D;
    const a = col(0), b = col(1), c = col(2), R = Math.sqrt(Math.max(0, c + a * a + b * b));
    const rms = Math.sqrt(V.reduce((s, [x, y]) => s + (Math.hypot(x - a, y - b) - R) ** 2, 0) / n);
    return { a, b, R, rms };
  }
  function _mgWind(F) {
    const P = F.H.pts, air = F.H.air, N = P.length, T = i => (P[i].t - P[0].t) / 1000, out = [];
    const kt = i => _mtKt(P[i]), ok = i => air[i] && (P[i].x.ias || 0) >= 40 && kt(i) >= 20 && Number.isFinite(P[i].x.crs);
    const dc = i => ((P[i].x.crs - P[i - 1].x.crs + 540) % 360) - 180;
    for (let s = 1; s < N - 1;) {
      if (!ok(s) || !ok(s + 1) || Math.abs(dc(s + 1)) < 1.5) { s++; continue; }
      let j = s + 1, cum = 0, lo = 0, hi = 0, still = 0, last = s;
      let iL = P[s].x.ias, iH = iL, aL = _mtFt(P[s]), aH = aL;
      while (j < N && ok(j) && T(j) - T(s) <= 180) {
        const ias = P[j].x.ias, al = _mtFt(P[j]);
        if (Math.max(iH, ias) - Math.min(iL, ias) > 8 || Math.max(aH, al) - Math.min(aL, al) > 250) break;
        iL = Math.min(iL, ias); iH = Math.max(iH, ias); aL = Math.min(aL, al); aH = Math.max(aH, al);
        const d = dc(j); cum += d; lo = Math.min(lo, cum); hi = Math.max(hi, cum);
        if (Math.abs(d) < 1) { if (++still > 3) break; } else { still = 0; last = j; }
        j++;
        if (hi - lo >= 400) break;
      }
      const I = []; for (let i = s; i <= last; i++) I.push(i);
      const C = hi - lo >= 200 && I.length >= 15 ? _mgCircle(I.map(i => { const g = kt(i), c = P[i].x.crs * Math.PI / 180; return [g * Math.sin(c), g * Math.cos(c)]; })) : null;
      const ias = _mtMean(I.map(i => P[i].x.ias));
      if (C && C.rms <= 4 && C.R >= 30 && C.R / ias >= 0.85 && C.R / ias <= 1.45) {
        out.push({ a: s, b: last, t: T(s), from: (Math.atan2(C.a, C.b) * 180 / Math.PI + 540) % 360, kt: Math.hypot(C.a, C.b), tas: C.R, rms: C.rms, turn: hi - lo, ias, alt: _mtMean(I.map(i => _mtFt(P[i]))), C,
          V: I.map(i => { const g = kt(i), c = P[i].x.crs * Math.PI / 180; return [g * Math.sin(c), g * Math.cos(c)]; }) });
        s = last + 1;
      } else s++;
    }
    return out;
  }
  // ── 🛟 해상 제자리 · 호이스트 — 제자리마다(앞 5초 · 뒤 3초 뺌) 전파 고도 평균 · σ · 최저 · 최고, 수면 높이(GPS 고도 − 전파 고도 가운데값) ──
  //   호이스트 후보 = hoDur 초 넘고 전파 고도 hoH 아래 · 점수는 전파 고도 σ(hoSd)와 위치 흔들림 95%(hovR) · 바람 = 시각이 가장 가까운 선회 추정
  function _mgSea(F, A, W) {
    const P = F.H.pts, L = A.L;
    return A.hov.map(o => {
      const I = []; for (let i = o.a + 5; i <= o.b - 3; i++) if (_mgRaOk(P[i])) I.push(i);
      const w = W.length ? W.reduce((m, x) => Math.abs(x.t - o.t) < Math.abs(m.t - o.t) ? x : m, W[0]) : null;
      const s = { o, wind: w, wGap: w ? Math.abs(w.t - o.t) : NaN, n: I.length };
      if (I.length < 10) return s;
      const ra = I.map(i => P[i].x.ralt);
      Object.assign(s, { ra: _mtMean(ra), raSd: _mtSd(ra), raMin: Math.min(...ra), raMax: Math.max(...ra), elev: _mtMed(I.map(i => _mtFt(P[i]) - P[i].x.ralt)) });
      s.sea = Math.abs(s.elev) < 30;
      s.hoist = o.dur >= L.hoDur && s.ra <= L.hoH;
      s.pen = { ra: Math.min(50, _mgOver(s.raSd, L.hoSd) * 10), pos: Math.min(40, _mgOver(o.r95, L.hovR) * 2) };
      s.score = _mgScore(s.pen);
      return s;
    });
  }
  // 비행 하나의 훈련 · 해상 분석 — 분석(F.A)이 바뀌면 다시 셈(기준을 바꾸면 _mtReanalyze 가 F.A 를 새로 만든다)
  function mtTnOf(F, A = F.A) {
    if (F._tn && F._tn.A === A) return F._tn;
    const W = _mgWind(F);
    return (F._tn = { A, au: _mgAuto(F, A), oe: _mgOei(F, A), wind: W, sea: _mgSea(F, A, W) });
  }
  function mtTnSum(F, A) {
    const T = mtTnOf(F, A), m = a => a.length ? Math.round(_mtMean(a.map(x => x.score))) : null;
    return { au: m(T.au), oe: m(T.oe), nAu: T.au.length, nOe: T.oe.length };
  }

  // ── 🛟 탭 ──
  function _mgPen(o, names) { return Object.entries(o.pen).filter(([, v]) => v >= 0.5).map(([k, v]) => `<span class="mt-chip">${names[k] || k} −${Math.round(v)}</span>`).join('') || '<span class="mt-dim">감점 없음</span>'; }
  function mtDbfBtn(i) { return `<button type="button" class="mt-btn mt-mini" data-mt="dbf:${i}" title="이 순간 강평에서 보기(3D · PFD 다시 보기)">🎬</button>`; }
  const _mgGo = (k, a) => `<button type="button" class="mt-btn mt-mini" data-mt="tn:${k}:${a}" title="시계열에서 보기">📈</button>`;
  const _mgDir = d => `${String(Math.round(d) % 360 || 360).padStart(3, '0')}°`;
  function mtTnHtml(F) {
    const T = mtTnOf(F), L = F.A.L, H = F.H, P = H.pts, w = T.wind[_mg.wd] || T.wind[0];
    const auN = { nr: 'NR 띠', ias: '속도', rec: '회복 높이', nrHi: 'NR 높음', tq: '회복 토크' }, oeN = { tq: '토크', nr: 'NR', alt: '고도' }, seN = { ra: '전파 고도', pos: '위치' };
    return `<div class="mt-grid">
    <div class="mt-card wide"><h3>자동회전 ${T.au.length}번</h3>${T.au.length ? `<div class="mt-scroll"><table>
      <tr><th>#</th><th>시작</th><th class="n">시간</th><th class="n">높이(시작 → 끝)</th><th class="n">NR 최저 · 최고</th><th class="n">NR 띠 안</th><th class="n">IAS 평균</th><th class="n">목표 안</th><th class="n">최대 강하율</th><th class="n">회복</th><th class="n">점수</th><th>감점</th><th></th></tr>
      ${T.au.map((o, k) => `<tr><td>${k + 1}</td><td class="n">${_mtHms(F, P[o.a].t)}</td><td class="n">${_mtMs(o.dur)}</td>
        <td class="n">${_mtR(o.h0)} → ${_mtR(o.h1)}ft <span class="mt-dim">${o.ra ? 'RA' : 'GPS'}</span></td>
        <td class="n ${o.nrMin < L.atNrLo || o.nrMax > L.atNrHi ? 'mt-cau' : ''}">${_mtR(o.nrMin, 1)} · ${_mtR(o.nrMax, 1)}%</td><td class="n">${_mtR(o.nrIn * 100)}%</td>
        <td class="n">${_mtR(o.ias)}kt</td><td class="n">${_mtR(o.iasIn * 100)}%</td><td class="n">${_mtR(o.maxRod)}fpm</td>
        <td class="n ${o.pen.rec || o.pen.tq ? 'mt-cau' : ''}">${o.td ? '착지' : `${_mtR(o.h1)}ft`} · TQ ${_mtR(o.recTq)}%</td><td class="n">${_mtScHtml(o.score)}</td><td>${_mgPen(o, auN)}</td>
        <td class="mt-acts">${_mgGo('au', k)}${mtDbfBtn(o.a)}</td></tr>`).join('')}</table></div>`
        : `<div class="mt-dim">${F.A.eng ? '로터 토크가 빠진 강하(자동회전)가 없습니다.' : '엔진 값이 없어 찾지 못합니다.'}</div>`}
      <div class="mt-note">자동회전 = 공중에서 로터 토크(두 엔진 평균) ${L.atTq}% 아래로 5초 넘게 · 그 사이 강하율 500fpm 넘음. 100점에서 — NR 이 ${L.atNrLo}~${L.atNrHi}% 밖에 있던 비율 × 40,
        IAS 가 ${L.atIas} ± ${L.atIasTol}kt 밖이던 비율 × 20(마지막 3초 플레어는 뺀다), 출력 회복이 ${L.atRec}ft 아래면 20, NR ${L.nrHi}% 넘으면 10, 회복 15초 안 엔진 TQ 가 ${L.tq5}%(5분 출력) 넘으면 10 을 뺍니다.
        높이는 전파 고도(RA — 2,500ft 아래 내내 있을 때) · 없으면 GPS(출발지 기준). 기준은 교범 값이 아닌 기본값입니다(⚙ 기준).</div></div>
    <div class="mt-card wide"><h3>한 엔진 훈련 ${T.oe.length}번</h3>${T.oe.length ? `<div class="mt-scroll"><table>
      <tr><th>#</th><th>시작</th><th class="n">시간</th><th>쉰 엔진</th><th class="n">일한 엔진 TQ 최대(평균)</th><th class="n">TOT 최대</th><th class="n">NR 최저</th><th class="n">고도 잃음</th><th class="n">IAS 평균(최저)</th><th class="n">점수</th><th>감점</th><th></th></tr>
      ${T.oe.map((o, k) => `<tr><td>${k + 1}</td><td class="n">${_mtHms(F, P[o.a].t)}</td><td class="n">${_mtMs(o.dur)}</td><td>${o.n}번</td>
        <td class="n ${o.pen.tq ? 'mt-cau' : ''}">${_mtR(o.liveMax)}% (${_mtR(o.live)})</td><td class="n">${_mtR(o.tgtMax)}°C</td><td class="n ${o.pen.nr ? 'mt-cau' : ''}">${_mtR(o.nrMin, 1)}%</td>
        <td class="n ${o.pen.alt ? 'mt-cau' : ''}">${_mtR(o.lost)}ft</td><td class="n">${_mtR(o.ias)}kt (${_mtR(o.iasMin)})</td><td class="n">${_mtScHtml(o.score)}</td><td>${_mgPen(o, oeN)}</td>
        <td class="mt-acts">${_mgGo('oe', k)}${mtDbfBtn(o.a)}</td></tr>`).join('')}</table></div>`
        : `<div class="mt-dim">${F.A.eng ? '한 엔진만 일한 구간이 없습니다.' : '엔진 값이 없어 찾지 못합니다.'}</div>`}
      <div class="mt-note">한 엔진 훈련 = 공중에서 한 엔진 TQ ${L.otTq}% 아래 · 다른 엔진 30% 넘게 5초 넘게(훈련 모드 · 실제 엔진 고장 모두). 100점에서 — 일한 엔진이 ${L.oeiCont}%(한 엔진 연속) 넘으면 10 · ${L.oei25}%(2.5분) 넘으면 30,
        NR 이 ${L.nrLo}% 아래면 15 · ${L.nrLoR}% 아래면 30, 고도를 ${L.otAlt}ft 넘게 잃으면 넘은 10ft 마다 1(최대 20)을 뺍니다.</div></div>
    <div class="mt-card wide"><h3>해상 제자리 · 호이스트 — 전파 고도</h3>${T.sea.length ? `<div class="mt-scroll"><table>
      <tr><th>#</th><th>시작</th><th class="n">시간</th><th class="n">전파 고도(σ)</th><th class="n">최저 ~ 최고</th><th class="n">수면 높이</th><th>바탕</th><th class="n">위치 95%</th><th>바람(가까운 선회)</th><th>호이스트</th><th class="n">점수</th><th>감점</th><th></th></tr>
      ${T.sea.map((s, k) => `<tr><td>${k + 1}</td><td class="n">${_mtHms(F, P[s.o.a].t)}</td><td class="n">${_mtMs(s.o.dur)}</td>${s.n >= 10 ? `
        <td class="n ${s.raSd > L.hoSd ? 'mt-cau' : ''}">${_mtR(s.ra)}ft (${_mtR(s.raSd, 1)})</td><td class="n">${_mtR(s.raMin)} ~ ${_mtR(s.raMax)}ft</td><td class="n">${_mtR(s.elev)}ft</td>
        <td>${s.sea ? '수면 · 해안 높이' : '땅 · 갑판(수면 위)'}</td><td class="n ${s.o.r95 > L.hovR ? 'mt-cau' : ''}">${_mtR(s.o.r95, 1)}m</td>
        <td>${s.wind ? `${_mgDir(s.wind.from)}T / ${_mtR(s.wind.kt)}kt <span class="mt-dim">${_mtMs(s.wGap)} ${s.wind.t > s.o.t ? '뒤' : '앞'}</span>` : '—'}</td>
        <td>${s.hoist ? '<b class="mt-ok">후보</b>' : '<span class="mt-dim">—</span>'}</td><td class="n">${_mtScHtml(s.score)}</td><td>${_mgPen(s, seN)}</td>`
          : `<td colspan="10" class="mt-dim">전파 고도가 없습니다(2,500ft 아래 RA 칸)${s.wind ? ` · 바람 ${_mgDir(s.wind.from)}T / ${_mtR(s.wind.kt)}kt` : ''}</td>`}
        <td class="mt-acts">${mtDbfBtn(s.o.a)}</td></tr>`).join('')}</table></div>` : '<div class="mt-dim">30초 넘는 제자리가 없습니다.</div>'}
      <div class="mt-note">제자리(🎯 비행 품질과 같은 구간)마다 전파 고도 — 수면 높이 = GPS 고도 − 전파 고도(가운데값) · 30ft 안이면 수면(바다 · 해안 낮은 땅)으로 봅니다.
        호이스트 후보 = ${L.hoDur}초 넘고 전파 고도 ${L.hoH}ft 아래 · 점수는 100점에서 전파 고도 σ ${L.hoSd}ft 넘은 1ft 마다 10(최대 50) · 위치 95% ${L.hovR}m 넘은 1m 마다 2(최대 40)를 뺍니다.
        파도가 있으면 전파 고도가 함께 오르내립니다 — 큰 σ 는 조종만의 흔들림이 아닐 수 있습니다.</div></div>
    <div class="mt-card"><h3>바람 추정 ${T.wind.length}번</h3>${T.wind.length ? `<div class="mt-scroll"><table class="mt-nw">
      <tr><th>시각</th><th>바람</th><th class="n">TAS</th><th class="n">선회</th><th class="n">맞춤</th><th class="n">IAS · 고도</th></tr>
      ${T.wind.map((x, k) => `<tr data-mt="tn:wd:${k}" class="${x === w ? 'sel' : ''}" title="아래 그림에서 보기"><td class="n">${_mtHms(F, P[x.a].t)}</td><td><b>${_mgDir(x.from)}T / ${_mtR(x.kt)}kt</b></td>
        <td class="n">${_mtR(x.tas)}kt</td><td class="n">${_mtR(x.turn)}°</td><td class="n">±${_mtR(x.rms, 1)}kt</td><td class="n">${_mtR(x.ias)}kt · ${_mtR(x.alt)}ft</td></tr>`).join('')}</table></div>
      <canvas id="mt-wd" style="height:260px;margin-top:8px" aria-label="바람 추정 — 대지속도 원"></canvas>`
        : '<div class="mt-dim">같은 속도 · 고도로 200° 넘게 돈 선회가 없어 바람을 추정하지 못했습니다.</div>'}
      <div class="mt-note">선회하는 동안 대지속도(GPS)의 동 · 북 성분은 원을 그립니다 — 원의 가운데가 바람, 반지름이 진대기속도(TAS)입니다. 바람은 불어오는 쪽(진북 기준 °T).
        IAS ±4kt · 고도 ±125ft · 3분 안에서 200° 넘게 돈 선회만 씁니다(수색 패턴 · 오르빗 · 제자리 전 선회).</div></div>
  </div>`;
  }
  function mtTnDraw(F) {
    const c = document.getElementById('mt-wd'), T = F && mtTnOf(F), w = T && (T.wind[_mg.wd] || T.wind[0]);
    if (!c || !w) return;
    const fit = canvasFit(c, { k: _mt.fz }); if (!fit) return;
    const { W, H, d } = fit, g = c.getContext('2d'), C = w.C, R = Math.max(...w.V.map(([x, y]) => Math.hypot(x, y)), C.R + Math.hypot(C.a, C.b)) * 1.1;
    const k = (Math.min(W, H) / 2 - 14 * d) / R, cx = W / 2, cy = H / 2, X = x => cx + x * k, Y = y => cy - y * k;
    g.fillStyle = '#0a1016'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#1d2a36'; g.lineWidth = d; g.beginPath(); g.moveTo(X(-R), cy); g.lineTo(X(R), cy); g.moveTo(cx, Y(R)); g.lineTo(cx, Y(-R)); g.stroke();
    g.strokeStyle = '#ffd23a'; g.setLineDash([5 * d, 4 * d]); g.beginPath(); g.arc(X(C.a), Y(C.b), C.R * k, 0, 7); g.stroke(); g.setLineDash([]);
    g.fillStyle = 'rgba(79,195,247,0.85)'; w.V.forEach(([x, y]) => g.fillRect(X(x) - 1.5 * d, Y(y) - 1.5 * d, 3 * d, 3 * d));
    g.strokeStyle = '#ff7a59'; g.lineWidth = 2.4 * d; g.beginPath(); g.moveTo(cx, cy); g.lineTo(X(C.a), Y(C.b)); g.stroke();
    g.fillStyle = '#cfe0ee'; g.font = `${11 * d}px sans-serif`; g.textAlign = 'left'; g.textBaseline = 'top';
    g.fillText(`대지속도 동 · 북(kt) · 북 ↑ — 바람 ${_mgDir(w.from)}T / ${w.kt.toFixed(0)}kt (주황 = 바람이 불어 가는 쪽) · 점선 원 = TAS ${w.tas.toFixed(0)}kt`, 6 * d, 6 * d);
  }
  function mtTnClick(F, v) {
    const [k, n] = v.split(':'), T = mtTnOf(F), o = (T[k] || [])[+n];
    if (k === 'wd') { _mg.wd = +n; _mtBody(); }
    else if (o) _mtGo(F, o.a, o.b, o.a);
  }

  // ── 🎬 그 순간 강평에서 — 비행을 강평 저장 목록에 넣고(28b-hums.js humsDbfQueue) 시작 화면으로(흰수리로 고른다) ──
  async function mtDbfGo(F, i) {
    const P = F.H.pts; i = clamp(i | 0, 0, P.length - 1);
    const at = (P[i].t - P[0].t) / 1000, ev = F.A.ev.filter(e => e.a <= i && e.b >= i).map(e => e.name)[0];
    const txt = `${F.name} ${_mtHms(F, P[i].t)}${ev ? ' — ' + ev : ''}`;
    _mtSay('🎬 강평에 올리는 중…');
    let ok = false; try { ok = await humsDbfQueue(F.H, `HUMS ${F.name}`, at, txt); } catch (e) { _swallow(e); }
    if (!ok) { _mtSay('강평에 올리지 못했습니다 — 저장 공간을 확인하세요.', true); return false; }
    const locked = !!window.gateLocked, ac = document.querySelector('#gate-ac .gate-ac-btn[data-ac="aw189"]');
    if (locked && ac) ac.click();   // HUMS 는 흰수리 자료 — 흰수리로 연다
    mtClose();
    const m = document.getElementById('gate-mode');
    if (locked && m) {
      let n = document.getElementById('gate-dbf');
      if (!n) { n = document.createElement('div'); n.id = 'gate-dbf'; n.className = 'gate-sub'; n.style.color = '#ffb15a'; m.prepend(n); }
      n.textContent = `🎬 재생 준비 — ${txt} · 아래 Cockpit Mode 를 누르면 조종석에서 이 순간부터 재생합니다`;
    }
    _mtSay(`🎬 ${txt} — 강평 저장 목록에 넣었습니다`);
    return true;
  }

  // ── 🎓 평가 채점표 · 조종사별 기록 — 이 기기에만(localStorage mtEval — { 비행 id: { pic · sic · ev · kind · note · ov · res · nS · nU · t0 · tail · day } }) ──
  function mtEvalAll() { const o = lsJson(MG_EVAL_KEY, {}); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
  function _mgEvalPut(id, rec) { const o = mtEvalAll(); if (rec) o[id] = rec; else delete o[id]; if (Object.keys(o).length) lsSetJson(MG_EVAL_KEY, o); else lsDel(MG_EVAL_KEY); }
  // 순항 유지 — 순항(⛽ 구간 crz) 30초 넘는 곳마다 그 가운데값에서 벗어난 고도 · IAS 의 95%
  function _mgCruise(F) {
    const ph = F.A.fuel.ph, P = F.H.pts, dA = [], dI = []; let s = 0;
    _mtSpans(P, (p, i) => ph[i] === 'crz', 2).forEach(([a, b]) => {
      if (b - a + 1 < 30) return;
      const I = []; for (let i = a; i <= b; i++) if (ph[i] === 'crz') I.push(i);
      const mA = _mtMed(I.map(i => _mtFt(P[i]))), mI = _mtMed(I.map(i => P[i].x.ias || 0));
      I.forEach(i => { dA.push(Math.abs(_mtFt(P[i]) - mA)); dI.push(Math.abs((P[i].x.ias || 0) - mI)); }); s += I.length;
    });
    const p95 = a => { if (!a.length) return NaN; const q = a.slice().sort((x, y) => x - y); return q[Math.min(q.length - 1, Math.floor(q.length * 0.95))]; };
    return { alt: p95(dA), ias: p95(dI), s };
  }
  function mtEvalItems(F) {
    const A = F.A, L = A.L, T = mtTnOf(F), cz = _mgCruise(F), ld = A.appr.filter(o => o.kind === 'ldg');
    const worst = (a, f) => a.length ? Math.max(...a.map(f)) : NaN, nx = A.ev.filter(e => e.lv === 'exc').length;
    const it = (k, name, v, lim, unit, dd = 0) => ({ k, name, val: Number.isFinite(v) ? v.toFixed(dd) + unit : '—', std: `${lim}${unit} 이하`, auto: Number.isFinite(v) ? (v <= lim + 1e-9 ? 'S' : 'U') : '-' });
    const sc = (k, name, a) => { const m = a.length ? Math.min(...a.map(o => o.score)) : NaN; return { k, name, val: a.length ? `${a.length}번 · 가장 낮은 ${m}점` : '—', std: `${L.evPass}점 이상`, auto: a.length ? (m >= L.evPass ? 'S' : 'U') : '-' }; };
    return [
      it('hovPos', '제자리 위치 유지(95%)', worst(A.hov, o => o.r95), L.hovR, 'm', 1),
      it('hovAlt', '제자리 고도 유지(σ)', worst(A.hov, o => o.altSd), L.hovAlt, 'ft', 1),
      it('hovTq', '제자리 토크 유지(σ)', worst(A.hov, o => o.tqSd), L.hovTq, '%', 1),
      it('apRod', '접근 강하율(최대)', worst(A.appr, o => o.maxRod), L.rod, 'fpm'),
      it('apBank', '접근 경사(최대)', worst(A.appr, o => o.maxBank), L.bank, '°'),
      it('tdRod', '접지 강하율', worst(ld, o => o.tdRod), L.tdRod, 'fpm'),
      it('tdKt', '접지 대지속도', worst(ld, o => o.tdKt), L.tdKt, 'kt', 1),
      it('czAlt', '순항 고도 유지(95%)', cz.alt, L.evAlt, 'ft'),
      it('czIas', '순항 속도 유지(95%)', cz.ias, L.evIas, 'kt', 1),
      { k: 'lim', name: '엔진 · 동력 한계', val: A.eng ? `초과 ${nx}건` : '—', std: '초과 0건', auto: A.eng ? (nx ? 'U' : 'S') : '-' },
      sc('auto', '자동회전', T.au), sc('oei', '한 엔진 훈련', T.oe),
    ];
  }
  function mtEvalRes(F, rec = mtEvalAll()[F.id] || {}) {
    const ov = rec.ov || {}, items = mtEvalItems(F).map(x => ({ ...x, g: ov[x.k] || x.auto }));
    const nS = items.filter(x => x.g === 'S').length, nU = items.filter(x => x.g === 'U').length;
    return { items, nS, nU, res: nU ? 'U' : nS ? 'S' : '-' };
  }
  function _mgEvalSave(F, rec) {
    const R = mtEvalRes(F, rec);
    Object.assign(rec, { res: R.res, nS: R.nS, nU: R.nU, t0: F.H.pts[0].t, tail: F.tail, day: F.day });
    const used = ['pic', 'sic', 'ev', 'note'].some(k => rec[k]) || Object.keys(rec.ov || {}).length;
    _mgEvalPut(F.id, used ? rec : null);
    return R;
  }
  function mtEvSet(k, v) {
    if (k === 'who') { _mg.pl = v; _mtBody(); return; }
    const F = _mtF(); if (!F) return;
    const rec = Object.assign({ ov: {} }, mtEvalAll()[F.id]);
    if (k.startsWith('ov:')) { rec.ov = { ...rec.ov }; if (v) rec.ov[k.slice(3)] = v; else delete rec.ov[k.slice(3)]; }
    else if (['pic', 'sic', 'ev', 'kind', 'note'].includes(k)) rec[k] = String(v).trim().slice(0, k === 'note' ? 400 : 40);
    else return;
    const R = _mgEvalSave(F, rec);
    if (k.startsWith('ov:') || k === 'kind') _mtBody();   // 이름 · 메모 칸은 다시 그리지 않는다(다음 칸으로 옮겨 가는 초점을 지킨다)
    else { const e = document.getElementById('ev-res'); if (e) e.innerHTML = _mgResHtml(R); }
  }
  function _mgResHtml(R) { return `종합 <b class="ev-g ${R.res}">${MG_G[R.res]}</b> <span class="mt-dim">— 만족 ${R.nS} · 불만족 ${R.nU}(평가관이 바꾼 판정 포함)</span>`; }
  function mtEvClick(v, b) {
    const F = _mtF();
    if (v === 'print' && F) mtEvalPrint(F);
    else if (v === 'del' && F) {
      if (Date.now() - _mg.del > 4000) { _mg.del = Date.now(); b.textContent = '정말 지울까요? 한 번 더 누르면 지웁니다'; b.classList.add('mt-warn'); return; }
      _mg.del = 0; _mgEvalPut(F.id, null); _mtSay('이 비행의 평가(이름 · 판정 · 메모)를 지웠습니다.'); _mtBody();
    }
  }
  // 조종사 이름 — 평가에 적은 기장 · 부기장(가나다 차례)
  function mtPilots() { const s = new Set(); Object.values(mtEvalAll()).forEach(r => { if (r.pic) s.add(r.pic); if (r.sic) s.add(r.sic); }); return [...s].sort((a, b) => a.localeCompare(b, 'ko')); }
  // 그 조종사의 비행 — 평가 기록 + 비행 요약(📉 추세에 저장한 것 · 지금 열어 둔 비행)
  function mtPilotRows(name) {
    const E = mtEvalAll(), sum = new Map(mtTrendAll().map(s => [s.id, s])); _mt.F.forEach(F => { if (F.sum) sum.set(F.id, F.sum); });
    return Object.entries(E).filter(([, r]) => r.pic === name || r.sic === name).map(([id, r]) => ({ id, r, s: sum.get(id) || null, role: r.pic === name ? '기장' : '부기장' }))
      .sort((x, y) => (x.r.t0 || 0) - (y.r.t0 || 0));
  }
  function _mgPilotHtml() {
    const names = mtPilots(); if (!names.includes(_mg.pl)) _mg.pl = names[0] || '';
    const rows = _mg.pl ? mtPilotRows(_mg.pl) : [], air = rows.reduce((t, x) => t + (x.s ? x.s.airS : 0), 0), m = f => { const a = rows.map(f).filter(Number.isFinite); return a.length ? Math.round(_mtMean(a)) : null; };
    const nS = rows.filter(x => x.r.res === 'S').length, nU = rows.filter(x => x.r.res === 'U').length;
    return `<div class="mt-card wide"><h3>조종사별 기록 ${names.length ? `<select data-mtev="who" aria-label="조종사 고르기" style="margin-left:8px">${names.map(n => `<option ${n === _mg.pl ? 'selected' : ''}>${escHtml(n)}</option>`).join('')}</select>` : ''}</h3>
    ${!names.length ? '<div class="mt-dim">아직 평가에 적은 조종사가 없습니다 — 비행을 열고 위 채점표에 기장 · 부기장 이름을 적으면 여기에 모입니다.</div>' : `
    <div class="mt-kv"><span>비행</span><div>${rows.length}번 · 공중 ${_mtMs(air)} <span class="mt-dim">(요약을 저장한 비행만 셈)</span></div>
      <span>평가</span><div><span class="ev-g S">만족 ${nS}</span> · <span class="ev-g U">불만족 ${nU}</span></div>
      <span>평균 점수</span><div>접근 ${_mtR(m(x => x.s && x.s.appr))} · 제자리 ${_mtR(m(x => x.s && x.s.hov))} · 자동회전 ${_mtR(m(x => x.s && x.s.tr && x.s.tr.au))} · 한 엔진 ${_mtR(m(x => x.s && x.s.tr && x.s.tr.oe))}</div></div>
    <div class="mt-scroll"><table><tr><th>날짜</th><th>기체</th><th>자리</th><th>평가</th><th class="n">공중</th><th class="n">이착륙</th><th class="n">접근</th><th class="n">제자리</th><th class="n">자동회전</th><th class="n">한 엔진</th><th>결과</th><th>평가관</th></tr>
      ${rows.map(x => { const s = x.s, tr = s && s.tr; return `<tr><td class="n">${escHtml(x.r.day || '')}</td><td>${escHtml(x.r.tail || '')}</td><td>${x.role}</td><td>${escHtml(x.r.kind || MG_KIND[0])}</td>
        <td class="n">${s ? _mtMs(s.airS) : '—'}</td><td class="n">${s ? s.legs : '—'}</td><td class="n">${_mtScHtml(s ? s.appr : null)}</td><td class="n">${_mtScHtml(s ? s.hov : null)}</td>
        <td class="n">${_mtScHtml(tr ? tr.au : null)}</td><td class="n">${_mtScHtml(tr ? tr.oe : null)}</td><td><b class="ev-g ${x.r.res}">${MG_G[x.r.res] || '—'}</b></td><td>${escHtml(x.r.ev || '')}</td></tr>`; }).join('')}</table></div>
    <canvas id="mt-pl" style="height:220px;margin-top:8px" aria-label="조종사 점수 흐름"></canvas>`}
    <div class="mt-note">이름 · 판정 · 메모는 이 기기(브라우저)에만 남습니다 — 💾 기록 파일에도 넣지 않고 어디로도 보내지 않습니다. 점수 칸은 💾 기록 저장한 비행(📉 추세)이나 지금 열어 둔 비행에서 가져옵니다.</div></div>`;
  }
  function mtEvHtml(F) {
    if (!F) return `<div class="mt-grid">${_mgPilotHtml()}</div>`;
    const rec = Object.assign({ ov: {} }, mtEvalAll()[F.id]), R = mtEvalRes(F, rec), names = mtPilots(), kind = rec.kind || MG_KIND[0];
    const inp = (k, l) => `<tr><td>${l}</td><td><input type="text" data-mtev="${k}" value="${escHtml(rec[k] || '')}" list="mt-pl-dl" maxlength="40" autocomplete="off" aria-label="${l}"></td></tr>`;
    return `<div class="mt-grid">
    <div class="mt-card wide"><h3>평가 채점표 — ${escHtml(F.name)}
      <span style="float:right"><button type="button" class="mt-btn" data-mt="evp:print" title="평가표를 새 창에 — 인쇄 · PDF 저장">🖨 평가표 인쇄</button>
      <button type="button" class="mt-btn" data-mt="evp:del" title="이 비행의 평가(이름 · 판정 · 메모)를 지웁니다">🗑 평가 지우기</button></span></h3>
      <datalist id="mt-pl-dl">${names.map(n => `<option value="${escHtml(n)}">`).join('')}</datalist>
      <table class="ev-in">${inp('pic', '기장')}${inp('sic', '부기장')}${inp('ev', '평가관 · 교관')}
        <tr><td>평가 종류</td><td><select data-mtev="kind" aria-label="평가 종류">${MG_KIND.map(k => `<option ${k === kind ? 'selected' : ''}>${k}</option>`).join('')}</select></td></tr>
        <tr><td>메모</td><td><textarea data-mtev="note" maxlength="400" aria-label="메모">${escHtml(rec.note || '')}</textarea></td></tr></table>
      <div class="mt-scroll"><table><tr><th>항목</th><th class="n">이 비행</th><th class="n">기준</th><th>자동 판정</th><th>평가관 판정</th></tr>
        ${R.items.map(x => `<tr><td>${x.name}</td><td class="n">${x.val}</td><td class="n mt-dim">${x.std}</td><td><span class="ev-g ${x.auto}">${MG_G[x.auto]}</span></td>
          <td><select class="ev-ov" data-mtev="ov:${x.k}" aria-label="${x.name} 판정"><option value="">자동(${MG_G[x.auto]})</option>${['S', 'U', '-'].map(g => `<option value="${g}" ${rec.ov[x.k] === g ? 'selected' : ''}>${MG_G[g]}</option>`).join('')}</select></td></tr>`).join('')}</table></div>
      <div class="ev-res" id="ev-res">${_mgResHtml(R)}</div>
      <div class="mt-note">자동 판정은 이 비행의 HUMS 값을 ⚙ 기준(교범 값이 아닌 기본값)과 견준 것입니다 — 평가관이 항목마다 바꿀 수 있습니다(바꾼 판정이 종합에 들어갑니다). 불만족이 하나라도 있으면 종합 불만족.
        제자리 · 접근은 🎯 비행 품질 · 자동회전 · 한 엔진은 🛟 훈련 · 해상에서 자세히 봅니다.</div></div>
    ${_mgPilotHtml()}
  </div>`;
  }
  function mtEvDraw() {
    const c = document.getElementById('mt-pl'); if (!c || !_mg.pl) return;
    const fit = canvasFit(c, { k: _mt.fz }); if (!fit) return;
    const { W, H, d } = fit, g = c.getContext('2d'), rows = mtPilotRows(_mg.pl), pl = 34 * d, pr = W - 10 * d, top = 22 * d, bot = H - 20 * d;
    const X = k => rows.length < 2 ? (pl + pr) / 2 : pl + k / (rows.length - 1) * (pr - pl), Y = v => bot - v / 100 * (bot - top);
    g.fillStyle = '#0a1016'; g.fillRect(0, 0, W, H);
    g.font = `${10 * d}px sans-serif`; g.fillStyle = '#8fa6b6'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.strokeStyle = '#1d2a36'; g.lineWidth = d;
    [0, 50, 70, 85, 100].forEach(v => { g.beginPath(); g.moveTo(pl, Y(v)); g.lineTo(pr, Y(v)); g.stroke(); g.fillText(v, pl - 4 * d, Y(v)); });
    const S = [['접근', s => s.appr, MT_C1], ['제자리', s => s.hov, MT_C2], ['자동회전', s => s.tr && s.tr.au, '#3cff6a'], ['한 엔진', s => s.tr && s.tr.oe, '#c58bff']];
    S.forEach(([n, f, cc], q) => {
      g.strokeStyle = cc; g.fillStyle = cc; g.lineWidth = 1.6 * d; g.beginPath(); let on = false;
      rows.forEach((x, k) => { const v = x.s && f(x.s); if (!Number.isFinite(v)) return; if (on) g.lineTo(X(k), Y(v)); else g.moveTo(X(k), Y(v)); on = true; }); g.stroke();
      rows.forEach((x, k) => { const v = x.s && f(x.s); if (Number.isFinite(v)) { g.beginPath(); g.arc(X(k), Y(v), 3 * d, 0, 7); g.fill(); } });
      g.textAlign = 'left'; g.textBaseline = 'top'; g.fillRect(pl + q * 90 * d, 5 * d, 10 * d, 3 * d); g.fillStyle = '#cfe0ee'; g.fillText(n, pl + q * 90 * d + 14 * d, 1 * d);
    });
    g.fillStyle = '#8fa6b6'; g.textAlign = 'center'; g.textBaseline = 'top';
    rows.forEach((x, k) => { if (rows.length <= 12 || k % Math.ceil(rows.length / 12) === 0) g.fillText(String(x.r.day || '').slice(5), X(k), bot + 4 * d); });
  }
  // 🖨 평가표 — 새 창에 한 장(인쇄 → PDF) · 요약 값만(원자료 · 위치 없음)
  function mtEvalPrint(F) {
    const rec = Object.assign({ ov: {} }, mtEvalAll()[F.id]), R = mtEvalRes(F, rec), s = F.sum || {}, esc = escHtml;
    const row = (k, v) => `<tr><th>${k}</th><td>${v}</td></tr>`;
    const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>비행 평가표</title><style>
    body{font:13px -apple-system,'Segoe UI','Malgun Gothic',Arial,sans-serif;color:#111;margin:18px} h1{font-size:20px;margin:0 0 4px} .sub{color:#555;margin-bottom:10px}
    table{border-collapse:collapse;margin:6px 0 12px;width:100%} th,td{border:1px solid #bbb;padding:4px 8px;text-align:left} th{background:#eef2f5;width:22%}
    .S{color:#080;font-weight:700} .U{color:#c00;font-weight:700} .res{font-size:16px;margin:8px 0} .memo{white-space:pre-wrap;border:1px solid #bbb;padding:6px 8px;min-height:3em}
    @media print{.noprint{display:none}}</style></head><body>
    <div class="noprint" style="text-align:right"><button onclick="print()">🖨 인쇄 / PDF 저장</button></div>
    <h1>비행 평가표 — ${esc(rec.kind || MG_KIND[0])}</h1><div class="sub">${esc(F.name)} · KUH-1CG HUMS · 작성 ${new Date().toLocaleString()}</div>
    <table>${row('기장', esc(rec.pic || ''))}${row('부기장', esc(rec.sic || ''))}${row('평가관 · 교관', esc(rec.ev || ''))}${row('기체 · 날짜', `${esc(F.tail)} · ${esc(F.day)}`)}
      ${row('공중 · 이착륙', `${_mtMs(s.airS || 0)} · ${s.legs ?? '—'}번`)}${row('한계 초과 · 주의', `${s.exc ?? '—'} · ${s.cau ?? '—'}건`)}</table>
    <table><tr><th style="width:auto">항목</th><th style="width:auto">이 비행</th><th style="width:auto">기준</th><th style="width:auto">판정</th></tr>
      ${R.items.map(x => `<tr><td>${x.name}</td><td>${x.val}</td><td>${x.std}</td><td class="${x.g}">${MG_G[x.g]}${rec.ov[x.k] ? ' (평가관)' : ''}</td></tr>`).join('')}</table>
    <div class="res">종합 <span class="${R.res}">${MG_G[R.res]}</span> — 만족 ${R.nS} · 불만족 ${R.nU}</div>
    <h3>메모</h3><div class="memo">${esc(rec.note || '')}</div>
    <p style="color:#777;margin-top:10px">자동 판정은 HUMS 값을 기본 기준(교범 값이 아님)과 견준 것이며 평가관이 바꿀 수 있습니다.</p>
    <p style="margin-top:22px">서명(평가관) ______________________ &nbsp; 서명(피평가자) ______________________</p></body></html>`;
    return mtPrintOpen(html);   // 새 창(80i-maint-data.js)
  }
  Object.assign(self, { MG_EVAL_KEY, MG_KIND, MG_G, mtTnOf, mtTnSum, mtDbfBtn, mtTnHtml, mtTnDraw, mtTnClick, mtDbfGo, mtEvalAll, mtEvalRes, mtEvSet, mtEvClick, mtPilots, mtPilotRows, mtEvHtml, mtEvDraw, mtEvalPrint });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
