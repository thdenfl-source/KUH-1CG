'use strict';
// ══ 🔧 MAINTENANCE — HUMS 정비 · 데이터 분석(계산) ══
// 시작 화면 🔧 MAINTENANCE(index.html #gate-maint → 28b-hums.js maintOpen)로 연다 — 비행(시뮬)과 따로 도는 프로그램이다.
//   이 파일: 파일 읽기(여러 비행 · 한 MFLIT 의 세션 여럿) · 한계 · 초과 사건 · TQ 분할 · 시동 · 정지 식힘 · 접근 · 제자리 점수 ·
//   구간별 연료 · 엔진 추세 요약(이 기기에 저장). 화면은 80b-maint-ui.js. 두 파일은 index.html 에 type="text/plain" data-lazy="maint"
//   로 적혀 있어 처음 열 때 읽는다(오프라인 캐시 sw.js CORE 에는 든다).
//   자료는 이 기기 안에서만 읽는다 — 원자료 · 위치는 저장하지 않고, 엔진 추세에 쓰는 비행 요약(날짜 · 기체 번호 · 엔진 값)만 남긴다.
//   HUMS 자료 읽기(MFLIT 형식 · 항목)는 28b-hums.js — humsGather · humsSessions · humsParse · humsTail 을 그대로 쓴다.

(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const MT_KEY_TREND = 'mtTrend', MT_KEY_CFG = 'mtCfg';   // (KUH-1CG 저장소 — 엔진 추세는 상한 없이 IndexedDB 에 쌓는다 · 아래 mtTrendAll)
  // 한계 · 기준 표 — [키, 이름, 기본값, 단위, 출처]('h' 줄은 제목). 숫자는 앱 안의 한 곳에서 가져온다(따로 적지 않는다):
  //   MGB 토크(엔진마다 %) TUNE.kuhFlm.mgb(00-params.js · 교범 FLM) · TOT · 시동 · 식힘 FADEC(36-kuhsys.js) ·
  //   두 엔진 합 · NG · NP · NR 110 · 고출력 사용 문턱 PIP_EXC(36d-kuhpip.js — PIP EXCEEDANCE 목록과 같은 값) · NR 띠 01-state.js
  //   비행 품질 기준은 교범 값이 아닌 기본값이다(기준 탭에서 바꾼다 · 이 기기에 mtCfg 로)
  function mtLimRows() {
    const M = TUNE.kuhFlm.mgb, X = PIP_EXC;
    const FL = '교범 FLM — MGB 토크 한계', PIP = 'PIP EXCEEDANCE 와 같은 문턱', SIM = 'PIP 문턱 — 교범 수치가 없어 시뮬레이터 값',
      FD = 'FADEC(T700-701K)', BAND = 'PFD NR 띠(자동회전 RPM 띠)', MY = '기본값 — 교범 값이 아님(바꿀 수 있음)',
      VB = '기본은 끔 — CONFIG.HSD 를 함께 열면 HUMS 설정의 체제별 L2 · L3 문턱으로 따로 판정(🩺 HUMS 상태) · 단위는 ips 로 보임';
    return [
      ['h', '엔진 · 동력 한계'],
      ['tqCont', '엔진 TQ 연속(두 엔진)', M.aeoCont, '%', FL],
      ['tq5', '엔진 TQ 5분 출력(두 엔진)', M.aeo5, '%', FL],
      ['tq5s', '5분 출력 허용 시간', 300, '초', FL],
      ['tq5kt', '5분 출력은 이 속도 아래에서만', 70, 'kt', FL],
      ['oeiCont', '한 엔진 TQ 연속', M.oeiCont, '%', FL],
      ['oei25', '한 엔진 TQ 2.5분 출력', M.oei25, '%', FL],
      ['oei25s', '한 엔진 2.5분 출력 허용 시간', 150, '초', FL],
      ['sum1', '두 엔진 합(공중 · 70kt 이상)', X.sum1, '%', PIP],
      ['sum2', '두 엔진 합', X.sum2, '%', PIP],
      ['tgt1', 'TOT(T45) 한계 1', FADEC.tgtLim, '°C', FD],
      ['tgt2', 'TOT(T45) 한계 2(한 엔진 확장)', FADEC.tgtLimOei, '°C', FD],
      ['tgtSt', '시동 TOT 주의(PFL)', FADEC.tgtWarn, '°C', FD],
      ['tgtHsp', '시동 TOT 고온 시동 자동 정지(HSP)', FADEC.hsp, '°C', FD],
      ['cool', '정지 전 식힘(땅 · NG 90% 아래)', FADEC.cool90, '초', FD],
      ['ng1', 'NG 한계 1', X.ng1, '%', SIM], ['ng2', 'NG 한계 2', X.ng2, '%', SIM],
      ['np1', 'NP 한계 1', X.np1, '%', SIM], ['np2', 'NP 한계 2', X.np2, '%', SIM],
      ['nrHi', 'NR 높음', X.nr, '%', PIP], ['nrHiR', 'NR 높음(적)', NR_HIGH_RED, '%', BAND],
      ['nrLo', 'NR 낮음(공중)', NR_LOW_YEL, '%', BAND], ['nrLoR', 'NR 낮음(적 · 공중)', NR_LOW_RED, '%', BAND],
      ['split', 'TQ 분할(두 엔진 차) 주의', 10, '%', MY], ['splitS', 'TQ 분할 이어진 시간', 10, '초', MY],
      ['splitOei', 'TQ 분할 — FADEC 한 엔진 TOT 확장 문턱', FADEC.split, '%', FD],
      ['use1', '고출력 사용 시간 문턱 1', X.tqA, '%', PIP], ['use2', '고출력 사용 시간 문턱 2', X.tqB, '%', PIP],
      ['h', '엔진 사이클(⏱ 비행시간 관리) — 부분 사이클: 돌다가 NG 가 높음을 넘은 뒤 낮음 아래로 내려갔다가 다시 높음을 넘음'],
      ['cycHi', '부분 사이클 — NG 높음', 88, '%', MY], ['cycLo', '부분 사이클 — NG 낮음', 75, '%', MY],
      ['h', '엔진 성능(🔥) — OAT 보정 마진 · 1번 · 2번 견줌'],
      ['pmTq', 'OAT 보정 마진을 읽는 기준 토크(엔진마다 · 보정 토크)', 60, '%', MY],
      ['eDTot', '1번 · 2번 TOT 차 주의(같은 토크)', 40, '°C', MY], ['eDNg', '1번 · 2번 NG 차 주의', 1.5, '%', MY],
      ['eDFf', '연료 흐름 차 주의(1번 · 2번 · PERF 모델 · 연료량)', 10, '%', MY], ['eDOp', '1번 · 2번 오일 압력 차 주의', 15, 'psi', MY],
      ['h', '비행 품질 — 접근(착륙 · 제자리 진입)'],
      ['gate', '접근 시작 높이(도착 높이 위)', 500, 'ft', MY],
      ['rod', '접근 강하율', 1000, 'fpm', MY],
      ['bank', '접근 경사', 20, '°', MY],
      ['iasUp', '접근 중 속도 다시 늘어남', 10, 'kt', MY],
      ['dTq', '급한 토크 변화', 5, '%/s', MY],
      ['tdRod', '접지 강하율', 300, 'fpm', MY], ['tdKt', '접지 대지속도', 10, 'kt', MY],
      ['h', '비행 품질 — 제자리'],
      ['hovR', '위치 흔들림(95%)', 5, 'm', MY], ['hovAlt', '고도 흔들림(σ)', 3, 'ft', MY], ['hovTq', '토크 흔들림(σ)', 2, '%', MY],
      ['h', '훈련 — 자동회전 · 한 엔진 훈련(🛟 훈련 · 해상)'],
      ['atTq', '자동회전 — 로터 토크 이 아래(5초 넘게 · 강하)', 10, '%', MY],
      ['atNrLo', '자동회전 NR 띠 — 아래', 95, '%', MY], ['atNrHi', '자동회전 NR 띠 — 위', 107, '%', MY],
      ['atIas', '자동회전 목표 IAS', 75, 'kt', MY], ['atIasTol', '자동회전 IAS 허용(±)', 10, 'kt', MY],
      ['atRec', '자동회전 — 출력 회복 최저 높이', 200, 'ft', MY],
      ['otTq', '한 엔진 훈련 — 쉬는 엔진 TQ 이 아래(다른 엔진 30% 넘게)', 10, '%', MY], ['otAlt', '한 엔진 훈련 — 고도 잃음 허용', 300, 'ft', MY],
      ['h', '해상 제자리 · 호이스트(🛟) — 전파 고도로'],
      ['hoDur', '호이스트 후보 — 제자리 시간', 60, '초', MY], ['hoH', '호이스트 후보 — 전파 고도 이 아래', 200, 'ft', MY], ['hoSd', '전파 고도 흔들림(σ)', 3, 'ft', MY],
      ['h', '평가 채점표(🎓) — 자동 판정 기준(평가관이 항목마다 바꿀 수 있다)'],
      ['evAlt', '순항 고도 유지(95%)', 100, 'ft', MY], ['evIas', '순항 속도 유지(95%)', 10, 'kt', MY], ['evPass', '자동회전 · 한 엔진 훈련 합격 점수', 70, '점', MY],
      ['h', '진동 한계 — 정비 교범 · HUMS 지상국 값을 넣으세요(0 = 끔 · 이 기체 기록과 견주는 판정은 늘 한다 · 🌀 진동)'],
      ['vMr1', '주로터 1R(LAT · VERT · AVERT · 모든 체제)', 0, 'ips', VB], ['vMr4', '주로터 4R(블레이드 통과)', 0, 'ips', VB],
      ['vTrk', '주로터 블레이드 트랙 벌어짐', 0, 'HUMS 값', VB], ['vTr1', '꼬리로터 1T(RAD · AXL)', 0, 'ips', VB],
      ['vSo1', '꼬리 구동축 행어 SO1(축 불균형)', 0, 'HUMS 값', VB], ['vEng', '엔진 진동 BB', 0, 'ips', VB],
    ];
  }
  // 비행 품질 · 훈련 · 평가 기준 — ⚠ 한계 · 초과 탭의 '적용한 한계' 표에는 넣지 않는다(🎯 · 🛟 · 🎓 탭에 적는다)
  const MT_LIM_Q = new Set(['gate', 'rod', 'bank', 'iasUp', 'dTq', 'tdRod', 'tdKt', 'hovR', 'hovAlt', 'hovTq', 'atTq', 'atNrLo', 'atNrHi', 'atIas', 'atIasTol', 'atRec',
    'otTq', 'otAlt', 'hoDur', 'hoH', 'hoSd', 'evAlt', 'evIas', 'evPass']);
  function mtCfg() { return lsJson(MT_KEY_CFG, {}) || {}; }
  function mtLim() {
    const L = {}, c = mtCfg();
    mtLimRows().forEach(r => { if (r[0] !== 'h') L[r[0]] = r[2]; });
    for (const k in c) if (k in L && Number.isFinite(+c[k])) L[k] = +c[k];
    return L;
  }
  function mtCfgSet(k, v) { const c = mtCfg(); if (v === null || v === '') delete c[k]; else c[k] = v; lsSetJson(MT_KEY_CFG, c); }

  // ── 작은 도우미 ──
  const _mtKt = p => p.x.gsMs * 3600 / NM2M, _mtFt = p => p.altM / FT2M;
  const _mtOn = (p, n) => (p.x['ng' + n] || 0) >= 60;                     // 그 엔진이 돈다(NG 60% 이상 — IDLE 위)
  const _mtRq = p => _humsRotTq(p.x) || 0;                                  // 로터 토크(두 엔진 평균)
  function _mtMed(a) { if (!a.length) return NaN; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  function _mtMean(a) { return a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN; }
  function _mtSd(a) { if (a.length < 2) return 0; const m = _mtMean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); }
  // c(p, i) 가 참인 구간 [a, b](끝 포함) — gap 초 안의 끊김은 잇는다
  function _mtSpans(P, c, gap = 1) {
    const S = []; let a = -1, last = -1;
    for (let i = 0; i < P.length; i++) {
      if (!c(P[i], i)) continue;
      if (a >= 0 && i - last > gap + 1) { S.push([a, last]); a = -1; }
      if (a < 0) a = i; last = i;
    }
    if (a >= 0) S.push([a, last]);
    return S;
  }

  // ── 비행 하나 분석 — H(humsParse 결과) → { ev(사건) · mx(엔진 최대) · use(고출력 시간) · starts · shuts · split · fuel · appr · hov } ──
  function mtAnalyze(H, L = mtLim()) {
    const P = H.pts, N = P.length, air = H.air, T = i => (P[i].t - P[0].t) / 1000, dur = (a, b) => T(b) - T(a) + 1;
    const eng = P.some(p => Number.isFinite(p.x.ng1)), ev = [];
    const add = o => {   // o: { k, lv, n, name, a, b, v(p) — 값 · lo — 가장 낮은 값이 봉우리, src }
      let pk = o.lo ? Infinity : -Infinity, pkI = o.a;
      for (let i = o.a; i <= o.b; i++) { const v = o.v(P[i]); if (o.lo ? v < pk : v > pk) { pk = v; pkI = i; } }
      ev.push({ k: o.k, lv: o.lv, n: o.n || 0, name: o.name, a: o.a, b: o.b, t: T(o.a), dur: dur(o.a, o.b), pk, pkI, unit: o.unit || '%', src: o.src });
    };
    const S = (c, gap) => _mtSpans(P, c, gap);
    const aeo = p => _mtOn(p, 1) && _mtOn(p, 2);
    const mx = {}, use = {}, starts = [], shuts = [];
    if (eng) [1, 2].forEach(n => {
      const o = 3 - n, tq = p => p.x['tq' + n] || 0, tgt = p => p.x['tgt' + n] ?? -999, ng = p => p.x['ng' + n] || 0, np = p => p.x['np' + n] || 0;
      // 두 엔진 — TQ 114 넘음(초과) · 100 넘음(5분 출력: 5분을 넘기거나 70kt 이상이면 초과 · 아니면 주의)
      S(p => aeo(p) && tq(p) > L.tq5).forEach(([a, b]) => add({ k: 'tq5', lv: 'exc', n, name: `${n}번 엔진 TQ ${L.tq5}% 넘음 — 두 엔진 5분 출력 한계`, a, b, v: tq, src: 'FLM' }));
      S(p => aeo(p) && tq(p) > L.tqCont).forEach(([a, b]) => {
        let fast = 0; for (let i = a; i <= b; i++) if (air[i] && (P[i].x.ias || 0) >= L.tq5kt) fast++;
        const d = dur(a, b), bad = d > L.tq5s || fast > 0;
        add({ k: 'tqc', lv: bad ? 'exc' : 'cau', n, a, b, v: tq, src: 'FLM',
          name: bad ? `${n}번 엔진 TQ ${L.tqCont}% 넘음 — ${fast ? `${L.tq5kt}kt 이상에서 ${fast}초` : `5분 넘게 ${Math.round(d)}초`}`
            : `${n}번 엔진 5분 출력 사용(TQ ${L.tqCont}% 넘음 · ${L.tq5kt}kt 아래)` });
      });
      // 한 엔진(건너편 NG 60% 아래 · 공중) — 연속 144 넘음: 2.5분 출력(165 넘거나 2.5분 넘으면 초과)
      S((p, i) => air[i] && _mtOn(p, n) && !_mtOn(p, o) && tq(p) > L.oeiCont).forEach(([a, b]) => {
        let pk = 0; for (let i = a; i <= b; i++) pk = Math.max(pk, tq(P[i]));
        const bad = pk > L.oei25 || dur(a, b) > L.oei25s;
        add({ k: 'oei', lv: bad ? 'exc' : 'cau', n, a, b, v: tq, src: 'FLM', name: `${n}번 엔진 한 엔진 TQ ${L.oeiCont}% 넘음${bad ? '' : ' — 2.5분 출력 사용'}` });
      });
      // TOT — 엔진이 도는 동안 951 넘음(T45 LIMIT 1) · 974 넘음(LIMIT 2)
      S(p => _mtOn(p, n) && tgt(p) > L.tgt1).forEach(([a, b]) => {
        let pk = -999; for (let i = a; i <= b; i++) pk = Math.max(pk, tgt(P[i]));
        add({ k: 'tgt', lv: 'exc', n, a, b, v: tgt, unit: '°C', src: 'FADEC', name: `${n}번 엔진 TOT ${pk > L.tgt2 ? L.tgt2 : L.tgt1}°C 넘음 — T45 LIMIT ${pk > L.tgt2 ? 2 : 1}` });
      });
      // NG · NP(시뮬레이터 문턱 — 교범 수치 없음)
      S(p => ng(p) > L.ng1).forEach(([a, b]) => { let pk = 0; for (let i = a; i <= b; i++) pk = Math.max(pk, ng(P[i]));
        add({ k: 'ng', lv: pk > L.ng2 ? 'exc' : 'cau', n, a, b, v: ng, src: 'SIM', name: `${n}번 엔진 NG ${pk > L.ng2 ? L.ng2 : L.ng1}% 넘음 — NG LIMIT ${pk > L.ng2 ? 2 : 1}` }); });
      S(p => np(p) > L.np1).forEach(([a, b]) => { let pk = 0; for (let i = a; i <= b; i++) pk = Math.max(pk, np(P[i]));
        add({ k: 'np', lv: pk > L.np2 ? 'exc' : 'cau', n, a, b, v: np, src: 'SIM', name: `${n}번 엔진 NP ${pk > L.np2 ? L.np2 : L.np1}% 넘음 — NP LIMIT ${pk > L.np2 ? 2 : 1}` }); });
      // 시동 — NG 가 15% 를 넘을 때부터 60% 까지(120초 안) · 그 사이(+2초) 가장 높은 TOT
      for (let i = 0; i < N; i++) {
        const g = ng(P[i]), g0 = i ? ng(P[i - 1]) : 0;
        if (!(g > 15 && g0 <= 15) && !(i === 0 && g > 15 && g < 60)) continue;
        let c = -1; for (let j = i; j < N && T(j) - T(i) <= 120; j++) if (ng(P[j]) >= 60) { c = j; break; }
        let pk = -999, pkI = i; for (let j = i; j <= Math.min(N - 1, c < 0 ? i + 120 : c + 2); j++) if (tgt(P[j]) > pk) { pk = tgt(P[j]); pkI = j; }
        // 점화(light-off) — TOT 가 시동 직전보다 100°C 오른 때까지
        const t0g = Math.min(tgt(P[Math.max(0, i - 1)]), tgt(P[i])); let lo = null;
        for (let j = i; j <= Math.min(N - 1, c < 0 ? i + 120 : c); j++) if (tgt(P[j]) >= t0g + 100) { lo = T(j) - T(i); break; }
        const st = { n, a: i, c, t: T(i), t60: c < 0 ? null : T(c) - T(i), lo, pk, pkI, ok: c >= 0 };
        starts.push(st);
        if (!st.ok) add({ k: 'hung', lv: 'cau', n, a: i, b: Math.min(N - 1, i + 1), v: ng, src: 'FADEC', name: `${n}번 엔진 시동 — 120초 안에 NG 60% 에 못 미침(중단 · 걸림)` });
        if (pk > L.tgtSt) add({ k: 'hot', lv: pk > L.tgtHsp ? 'exc' : 'cau', n, a: pkI, b: pkI, v: tgt, unit: '°C', src: 'FADEC',
          name: `${n}번 엔진 시동 TOT ${pk > L.tgtHsp ? `${L.tgtHsp}°C 넘음 — 고온 시동(HSP)` : `${L.tgtSt}°C 넘음`}` });
        if (c > i) i = c;
      }
      // 정지 — 돌다가 NG 40% 아래로 · 그 앞 땅에서 NG 90% 아래로 식힌 시간
      for (let i = 1; i < N; i++) {
        if (!(ng(P[i]) < 40 && ng(P[i - 1]) >= 40)) continue;
        let j = i - 1; while (j > 0 && !air[j - 1] && ng(P[j - 1]) < 90 && ng(P[j - 1]) >= 40) j--;
        const cool = !air[i - 1] && ng(P[i - 1]) < 90 ? T(i - 1) - T(j) + 1 : 0, sh = { n, i, t: T(i), cool, ok: cool >= L.cool };
        shuts.push(sh);
        if (!sh.ok) add({ k: 'cool', lv: 'cau', n, a: j, b: i, v: ng, src: 'FADEC', name: `${n}번 엔진 정지 전 식힘 ${Math.round(cool)}초 — ${L.cool}초 아래` });
      }
      // 최대 · 고출력 사용 시간
      const M = { tq: 0, tgt: -999, ng: 0, np: 0, ff: 0, tqI: 0, tgtI: 0 };
      let s1 = 0, s2 = 0, run = 0;
      P.forEach((p, i) => {
        const q = tq(p); if (q > M.tq) { M.tq = q; M.tqI = i; }
        if (_mtOn(p, n)) { run++; if (tgt(p) > M.tgt) { M.tgt = tgt(p); M.tgtI = i; } }
        M.ng = Math.max(M.ng, ng(p)); M.np = Math.max(M.np, np(p)); M.ff = Math.max(M.ff, p.x['ff' + n] || 0);
        if (q > L.use1) s1++; if (q > L.use2) s2++;
      });
      mx[n] = M; use[n] = { s1, s2, run };
    });
    // NR — 110 넘음(PIP · 1초) · 공중에서 88 아래(띠 황) · 84 아래(적)
    const nr = p => p.x.nr ?? 100;
    S(p => nr(p) > L.nrHi).forEach(([a, b]) => { let pk = 0; for (let i = a; i <= b; i++) pk = Math.max(pk, nr(P[i]));
      add({ k: 'nrHi', lv: 'exc', a, b, v: nr, src: 'PIP', name: `NR ${L.nrHi}% 넘음${pk > L.nrHiR ? ` — ${L.nrHiR}% 위(적)` : ''}` }); });
    S((p, i) => air[i] && Number.isFinite(p.x.nr) && p.x.nr < L.nrLo).forEach(([a, b]) => { let pk = 999; for (let i = a; i <= b; i++) pk = Math.min(pk, nr(P[i]));
      add({ k: 'nrLo', lv: pk < L.nrLoR ? 'exc' : 'cau', a, b, v: nr, lo: true, src: 'BAND', name: `공중 NR ${pk < L.nrLoR ? L.nrLoR : L.nrLo}% 아래${pk < L.nrLoR ? '(적)' : ''}` }); });
    // 두 엔진 합(PIP COMBINED GEARBOX TQ)
    if (eng) {
      const sum = p => (p.x.tq1 || 0) + (p.x.tq2 || 0);
      S(p => sum(p) > L.sum2).forEach(([a, b]) => add({ k: 'sum2', lv: 'exc', a, b, v: sum, src: 'PIP', name: `두 엔진 합 TQ ${L.sum2}% 넘음 — COMBINED GEARBOX` }));
      S((p, i) => air[i] && (p.x.ias || 0) >= L.tq5kt && sum(p) > L.sum1).forEach(([a, b]) => add({ k: 'sum1', lv: 'exc', a, b, v: sum, src: 'PIP', name: `두 엔진 합 TQ ${L.sum1}% 넘음(${L.tq5kt}kt 이상) — COMBINED GEARBOX` }));
    }
    // TQ 분할(두 엔진 · 공중) — 문턱을 splitS 초 넘게 이어 넘으면 주의
    const SPi = [], sp = p => (p.x.tq1 || 0) - (p.x.tq2 || 0);
    if (eng) {
      P.forEach((p, i) => { if (air[i] && aeo(p)) SPi.push(i); });
      S((p, i) => air[i] && aeo(p) && Math.abs(sp(p)) > L.split, 2).forEach(([a, b]) => {
        if (dur(a, b) < L.splitS) return;
        add({ k: 'split', lv: 'cau', a, b, v: p => Math.abs(sp(p)), src: 'MY', name: `TQ 분할 ${L.split}% 넘음 — 두 엔진 차(1번 − 2번)` });
      });
    }
    const d = SPi.map(i => sp(P[i])), q = SPi.map(i => _mtRq(P[i])), dm = _mtMean(d), qm = _mtMean(q);
    let sxy = 0, sxx = 0; d.forEach((v, k) => { sxy += (q[k] - qm) * (v - dm); sxx += (q[k] - qm) ** 2; });
    const split = { idx: SPi, m: dm, sd: _mtSd(d), max: d.reduce((m, v) => Math.abs(v) > Math.abs(m) ? v : m, 0),
      over: d.length ? d.filter(v => Math.abs(v) > L.split).length / d.length : 0, oei: d.filter(v => Math.abs(v) >= L.splitOei).length,
      slope: sxx > 0 ? sxy / sxx * 10 : 0,   // 로터 토크 10% 오를 때 분할이 몇 % 바뀌나
      dTgt: _mtMed(SPi.map(i => P[i].x.tgt1 - P[i].x.tgt2)), dNg: _mtMed(SPi.map(i => P[i].x.ng1 - P[i].x.ng2)) };
    ev.sort((x, y) => x.t - y.t || (x.lv === 'exc' ? -1 : 1));
    return { ev, mx, use, starts, shuts, split, eng, fuel: _mtFuel(H), appr: _mtAppr(H, L), hov: _mtHov(H, L), L };
  }

  // ── 구간별 연료 — 지상(엔진 작동) · 제자리(대지 10kt 아래) · 상승 · 순항(IAS 80 이상) · 체공 · 저속(IAS 80 아래) · 강하 ──
  //   승강률 ±300fpm 넘으면 상승 · 강하. 연료 흐름은 HUMS FF1 · FF2(pph)를 시간으로 쌓는다(점 사이 2초 넘는 틈은 2초로)
  const MT_PH = [['gnd', '지상(엔진 작동)', '#7d8b99'], ['hov', '제자리 · 저속(<10kt)', '#ffb000'], ['clb', '상승', '#4fc3f7'],
    ['crz', '순항(IAS ≥80kt)', '#3cff6a'], ['loi', '체공 · 저속 비행(IAS <80kt)', '#c58bff'], ['dsc', '강하', '#ff7a59']];
  function _mtPhase(p, air) {
    if (!air) return _mtOn(p, 1) || _mtOn(p, 2) ? 'gnd' : null;
    const v = p.x.vs || 0;
    return _mtKt(p) < 10 ? 'hov' : v > 300 ? 'clb' : v < -300 ? 'dsc' : (p.x.ias || 0) >= 80 ? 'crz' : 'loi';
  }
  function _mtFuel(H) {
    const P = H.pts, N = P.length, ph = new Array(N), F = {}, tot = { s: 0, f1: 0, f2: 0 };
    MT_PH.forEach(([k]) => { F[k] = { s: 0, f1: 0, f2: 0, nm: 0, tq: 0, ias: 0 }; });
    const dtOf = i => i < N - 1 ? clamp((P[i + 1].t - P[i].t) / 1000, 0, 2) : 1;
    for (let i = 0; i < N; i++) {
      const p = P[i], k = _mtPhase(p, H.air[i]); ph[i] = k; if (!k) continue;
      const dt = dtOf(i), f = F[k], f1 = (p.x.ff1 || 0) * dt / 3600, f2 = (p.x.ff2 || 0) * dt / 3600;
      f.s += dt; f.f1 += f1; f.f2 += f2; f.nm += _mtKt(p) * dt / 3600; f.tq += _mtRq(p) * dt; f.ias += (p.x.ias || 0) * dt;
      tot.s += dt; tot.f1 += f1; tot.f2 += f2;
    }
    const legs = H.legs.map(([a, b]) => { let f = 0, s = 0; for (let i = a; i <= b; i++) { const dt = dtOf(i); f += ((P[i].x.ff1 || 0) + (P[i].x.ff2 || 0)) * dt / 3600; s += dt; } return { a, b, s, f }; });
    return { ph, F, tot, legs };
  }

  // ── 접근 — 착륙(공중 구간의 끝)과 앞으로 날다가 들어간 제자리(제자리 시작)마다 ──
  //   도착 높이(착륙: 내려앉은 뒤 10초 · 제자리: 처음 20초의 가운데값) 위 gate ft 아래이고 70kt 아래로 들어온 때부터 도착까지.
  //   공중 80% 넘고 그 안에서 25kt 넘게 날았던 것만(이륙해 바로 뜬 제자리 · 제자리 이동 착륙은 뺀다)
  function _mtAppr(H, L) {
    const P = H.pts, N = P.length, air = H.air, T = i => (P[i].t - P[0].t) / 1000, out = [], ends = [];
    H.legs.forEach(([, b]) => { if (b < N - 1) ends.push({ kind: 'ldg', e: b }); });
    H.hov.forEach(([a, b]) => ends.push({ kind: 'hov', e: a, hb: b }));
    ends.sort((x, y) => x.e - y.e);
    const rod = i => -(P[i].x.vs || 0), bnk = i => Math.abs(P[i].x.bnk || 0), over = (v, l) => Math.max(0, v - l);
    for (const E of ends) {
      const e = E.e, R = E.kind === 'ldg' ? P.slice(e + 1, Math.min(N, e + 11)) : P.slice(e, Math.min(E.hb, e + 20) + 1);
      if (!R.length) continue;
      const ref = _mtMed(R.map(_mtFt)), h = i => _mtFt(P[i]) - ref;
      let s = e; while (s > 0 && e - s < 300 && h(s - 1) <= L.gate && _mtKt(P[s - 1]) <= 70) s--;
      const W = []; for (let i = s; i <= e; i++) W.push(i);
      if (W.length < 15 || W.filter(i => air[i]).length / W.length < 0.8 || Math.max(...W.map(i => _mtKt(P[i]))) < 25) continue;
      const core = W.filter(i => i <= e - 3);
      const maxRod = Math.max(0, ...core.map(rod)), rodBad = core.filter(i => rod(i) > L.rod).length;
      const maxBank = Math.max(0, ...W.map(bnk)), bankBad = W.filter(i => bnk(i) > L.bank).length;
      let iasUp = 0, lo = Infinity; W.forEach(i => { const v = P[i].x.ias || 0; if (v < 30) return; lo = Math.min(lo, v); iasUp = Math.max(iasUp, v - lo); });   // IAS 30kt 아래는 믿지 않는다
      let dTqBad = 0; for (let k = 1; k < W.length; k++) if (Math.abs(_mtRq(P[W[k]]) - _mtRq(P[W[k - 1]])) > L.dTq) dTqBad++;
      const o = { kind: E.kind, s, e, t: T(s), dur: T(e) - T(s) + 1, gateFt: h(s), ias0: P[s].x.ias || 0, ref, maxRod, rodBad, maxBank, bankBad, iasUp, dTqBad, n: W.length };
      const pen = { rod: 30 * rodBad / Math.max(1, core.length) + Math.min(20, over(maxRod, L.rod) / 50), bank: 20 * bankBad / W.length + Math.min(10, over(maxBank, L.bank) / 2),
        ias: iasUp > L.iasUp ? 10 : 0, tq: 15 * dTqBad / W.length };
      if (E.kind === 'ldg') {
        o.tdRod = Math.max(0, ...[e - 3, e - 2, e - 1, e].filter(i => i >= 0).map(rod)); o.tdKt = _mtKt(P[e]);
        pen.tdRod = Math.min(15, over(o.tdRod, L.tdRod) / 20); pen.tdKt = o.tdKt > L.tdKt ? 10 : 0;
      }
      o.pen = pen; o.score = Math.round(clamp(100 - Object.values(pen).reduce((a, v) => a + v, 0), 0, 100));
      out.push(o);
    }
    return out;
  }
  // ── 제자리 정밀도 — 제자리(30초 넘게 · 대지 10kt 아래)마다 앞 5초 · 뒤 3초를 빼고: 위치 · 고도 · 토크 · 자세 흔들림 ──
  //   위치는 GPS(땅 기준)라 움직이는 배 · 떠내려가는 사람 위의 제자리나 천천히 옮겨 가는 제자리는 그대로 두면 크게 나온다 —
  //   앞뒤 10초(21초 창)에 맞춘 직선(옮겨 간 길)에서 벗어난 만큼을 흔들림으로 본다. 흐른 속도(전체 직선)는 drift(kt)로 따로 적는다(점수에는 넣지 않는다)
  function _mtHov(H, L) {
    const P = H.pts, T = i => (P[i].t - P[0].t) / 1000, over = (v, l) => Math.max(0, v - l);
    return H.hov.map(([a, b], k) => {
      const I = []; for (let i = a + 5; i <= b - 3; i++) I.push(i);
      if (I.length < 10) return null;
      const la = _mtMean(I.map(i => P[i].lat)), lo = _mtMean(I.map(i => P[i].lon)), raw = I.map(i => llNEm(la, lo, P[i].lat, P[i].lon));
      const tm = _mtMean(I.map(T)), dt = I.map(i => T(i) - tm), tt = dt.reduce((s, v) => s + v * v, 0) || 1;
      const vn = raw.reduce((s, [n], j) => s + n * dt[j], 0) / tt, ve = raw.reduce((s, [, e], j) => s + e * dt[j], 0) / tt;   // 흐름(m/s)
      const ne = raw.map((_, j) => {   // 그 점 앞뒤 10초에 맞춘 직선에서 벗어난 만큼(끝에서는 창이 짧아도 직선이라 옮겨 간 몫은 남지 않는다)
        let n0 = 0, e0 = 0, t0 = 0, c = 0; const J = [];
        for (let q = 0; q < raw.length; q++) if (Math.abs(dt[q] - dt[j]) <= 10) { J.push(q); n0 += raw[q][0]; e0 += raw[q][1]; t0 += dt[q]; c++; }
        n0 /= c; e0 /= c; t0 /= c; let sn = 0, se = 0, st = 0; J.forEach(q => { const u = dt[q] - t0; sn += u * (raw[q][0] - n0); se += u * (raw[q][1] - e0); st += u * u; });
        const u = dt[j] - t0, kN = st ? sn / st : 0, kE = st ? se / st : 0;
        return [raw[j][0] - (n0 + kN * u), raw[j][1] - (e0 + kE * u)];
      });
      const r = ne.map(([n, e]) => Math.hypot(n, e)).sort((x, y) => x - y), r95 = r[Math.min(r.length - 1, Math.floor(r.length * 0.95))];
      const alt = I.map(i => _mtFt(P[i])), o = { k, a, b, t: T(a), dur: T(b) - T(a), alt: _mtMean(alt), r95, rMax: r[r.length - 1], ne, drift: Math.hypot(vn, ve) * 3600 / NM2M,
        altSd: _mtSd(alt), tqSd: _mtSd(I.map(i => _mtRq(P[i]))), tq: _mtMean(I.map(i => _mtRq(P[i]))),
        pitSd: _mtSd(I.map(i => P[i].x.pit || 0)), bnkSd: _mtSd(I.map(i => P[i].x.bnk || 0)), gs: _mtMean(I.map(i => _mtKt(P[i]))) };
      o.pen = { pos: Math.min(40, over(r95, L.hovR) * 2), alt: Math.min(30, over(o.altSd, L.hovAlt) * 5), tq: Math.min(20, over(o.tqSd, L.hovTq) * 5), att: Math.min(10, over(o.bnkSd, 2) * 2) };
      o.score = Math.round(clamp(100 - Object.values(o.pen).reduce((s, v) => s + v, 0), 0, 100));
      return o;
    }).filter(Boolean);
  }

  // ── 파일 → 비행들. zip 마다 · 낱 파일 묶음마다 MFLIT 을 세션(비행)으로 나눠 읽는다 → [{ id, name, tail, file, H }] · 못 읽은 까닭 ──
  async function mtReadFiles(files, tz = 9) {
    const { groups, err } = await humsGather(files), out = [], bad = [];
    for (const g of groups) {
      const ses = humsSessions(g.mflit), tail = humsTail(g.ident);
      for (const s of ses.length > 1 ? ses : [null]) {
        const H = humsParse(g.mflit, { index: g.index, tz, fileTime: g.fileTime, session: s });
        if (!H) { bad.push(`${g.name}${s === null ? '' : ' #' + s} — 위치를 읽지 못함`); continue; }
        const d = new Date(H.pts[0].t + tz * 3600e3), p2 = n => String(n).padStart(2, '0');
        const day = `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`;
        out.push({ id: `${tail || 'KUH'}|${H.session ?? ''}|${H.pts[0].t}`, name: `${tail || 'KUH'} ${day} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())} #${H.session ?? ''}`,
          tail: tail || 'KUH', day, file: g.name, H, V: g.vib ? mtVibParse(g.vib, H.session) : null,   // 진동(80d-maint-vib.js) — 진동 파일에는 마지막 세션만 든다
          log: mtLogParse(g.logs, H.session, tz), files: g.files || [] });   // HUMS 자체 기록(STATUS · ERROR · ALERT · CONFIG — 80h-maint-report.js)
      }
    }
    return { flights: out, err: err || (bad.length && !out.length ? bad.join('\n') : ''), bad };
  }

  // ── 엔진 추세 — 비행마다 요약 하나(💾 기록 저장을 누른 비행 · 이 기기 localStorage mtTrend 에 모아 두고 컴퓨터의 기록 파일과 맞춘다 — 80c-maint-rec.js · 위치 없음) ──
  //   같은 토크 띠(로터 토크 10% 폭 · 두 엔진 · 공중 · 3초 사이 토크 변화 3% 아래)에서 엔진마다 TOT · NG · 연료 흐름 가운데값과
  //   1번 − 2번 TOT 차 — 외기 온도에 따른 오르내림은 두 엔진이 함께 겪으므로 차를 보면 한 엔진만의 변화가 드러난다(외기로 맞춘 마진 · PERF 대비 · 오일은 80f-maint-eng.js)
  function mtSummary(F, A) {
    const H = F.H, P = H.pts, N = P.length, B = { 1: {}, 2: {} }, D = {}, r1 = v => Math.round(v * 10) / 10;
    for (let i = 3; i < N; i++) {
      const p = P[i]; if (!H.air[i] || !_mtOn(p, 1) || !_mtOn(p, 2)) continue;
      const q = _mtRq(p); if (Math.abs(q - _mtRq(P[i - 3])) >= 3) continue;
      const k = Math.floor(q / 10) * 10; if (k < 30 || k > 100) continue;
      [1, 2].forEach(n => { const b = B[n][k] || (B[n][k] = { tgt: [], ng: [], ff: [] }); b.tgt.push(p.x['tgt' + n]); b.ng.push(p.x['ng' + n]); b.ff.push(p.x['ff' + n] || 0); });
      (D[k] || (D[k] = [])).push(p.x.tgt1 - p.x.tgt2);
    }
    const med = o => Object.fromEntries(Object.entries(o).map(([k, b]) => [k, { tgt: r1(_mtMed(b.tgt)), ng: r1(_mtMed(b.ng)), ff: r1(_mtMed(b.ff)), n: b.tgt.length }]));
    // 시동 품질 — 첫 성공 시동의 최고 TOT · NG 60% 까지 · 점화까지(초) + 이 비행의 시동 수 · 걸림 · 고온 · 마지막 정지 전 식힘(초)
    const st = n => { const s = A.starts.find(x => x.n === n && x.ok); return s ? { pk: Math.round(s.pk), t60: r1(s.t60), lo: s.lo == null ? null : r1(s.lo) } : null; };
    const sq = n => { const S = A.starts.filter(x => x.n === n), sh = A.shuts.filter(x => x.n === n).pop();
      return { sn: S.length, hung: S.filter(x => !x.ok).length, hot: A.ev.filter(e => e.k === 'hot' && e.n === n).length, cool: sh ? Math.round(sh.cool) : null }; };
    const hr = mtHrOf(F);
    const airS = H.air.filter(Boolean).length, m = a => a.length ? Math.round(_mtMean(a)) : null;
    return { id: F.id, tail: F.tail, ses: H.session, t0: P[0].t, dur: Math.round((P[N - 1].t - P[0].t) / 1000), airS, legs: H.legs.length,
      exc: A.ev.filter(e => e.lv === 'exc').length, cau: A.ev.filter(e => e.lv === 'cau').length, fuel: r1(A.fuel.tot.f1 + A.fuel.tot.f2),
      eng: A.eng ? [1, 2].map(n => ({ b: med(B[n]), st: st(n), ...sq(n), cyc: hr.cyc[n - 1], mxTq: r1(A.mx[n].tq), mxTgt: Math.round(A.mx[n].tgt), mxNg: r1(A.mx[n].ng),
        use1: A.use[n].s1, use2: A.use[n].s2, run: A.use[n].run })) : [], hr: hr.min,
      dTgt: Object.fromEntries(Object.entries(D).map(([k, a]) => [k, r1(_mtMed(a))])), split: { m: r1(A.split.m || 0), sd: r1(A.split.sd || 0) },
      appr: m(A.appr.map(a => a.score)), hov: m(A.hov.map(h => h.score)), vib: mtVibSum(F),
      pm: A.eng ? mtPerfSum(F, A.L) : null, ffr: A.eng ? mtFfSum(F, A) : null, oil: A.eng ? mtOilSum(F) : null,   // 🔥 OAT 보정 · PERF 대비 · 오일(80f-maint-eng.js)
      tr: mtTnSum(F, A), ana: mtAnaSum(F, A) };   // 🛟 자동회전 · 한 엔진 훈련 점수(80g-maint-train.js) · 🔬 계통 요약(80n-maint-ana.js — 분석 강화)
  }
  // ── KUH-1CG 저장소 — 누적 추세 관리 ──
  //   이 프로그램의 목적은 추세 분석이다 — 엔진 추세(비행 요약)를 이 기기 IndexedDB 'kuhTrend' 에 상한 없이 쌓는다.
  //   (예전에는 localStorage 'mtTrend' 에 모든 호기를 합쳐 최근 400 비행만 남기고, 자리(약 5MB)가 모자라면 진동 요약부터 지웠다)
  //   · 읽기는 메모리 사본(_mtT.list — 동기) · 쓰기는 사본을 고치고 IndexedDB 에 이어서 적는다
  //   · 처음 열 때 예전 localStorage 기록을 옮겨 담는다(같은 github.io 주소의 shinesong 이 그 키를 쓰므로 지우지는 않는다 —
  //     지운 비행은 'gone' 에 적어 다시 옮겨 오지 않는다)
  //   · 이 기기 보관함(80j mtStore)에 있는데 추세에 없는 비행(예전 400 상한에 밀려난 것)은 다시 채운다(80j mtStoreInit → mtTrendFill)
  const MT_TDB = 'kuhTrend', _mtT = { list: null, gone: new Set(), db: null, ready: null };
  //   예전 기록은 처음 한 번만 옮긴다(kuh.trendMoved) — 그 뒤 shinesong 이 같은 키에 쌓는 비행은 이 앱 추세에 섞지 않는다
  const _mtLegacy = () => { if (lsGet('kuh.trendMoved')) return []; const a = lsJson(MT_KEY_TREND, []); return Array.isArray(a) ? a.filter(s => s && s.id) : []; };
  function _mtTdb() {
    return _mtT.db || (_mtT.db = new Promise(ok => {
      let q; try { q = indexedDB.open(MT_TDB, 1); } catch (e) { _swallow(e); ok(null); return; }
      q.onupgradeneeded = () => { const d = q.result; d.createObjectStore('sum', { keyPath: 'id' }); d.createObjectStore('gone', { keyPath: 'id' }); };
      q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); q.onblocked = () => ok(null);
    }));
  }
  async function _mtTtx(mode, fn) {
    const d = await _mtTdb(); if (!d) return null;
    return new Promise(ok => {
      let tx, r; try { tx = d.transaction(['sum', 'gone'], mode); r = fn(tx.objectStore('sum'), tx.objectStore('gone')); } catch (e) { _swallow(e); ok(null); return; }
      tx.oncomplete = () => ok(r && typeof r === 'object' && 'readyState' in r ? r.result : true); tx.onerror = tx.onabort = () => { _swallow(tx.error); ok(null); };
    });
  }
  const _mtTsort = a => a.sort((x, y) => x.t0 - y.t0);
  // 호기 이름 바꾸기(80b mtTlRen)가 남긴 옛 이름 → 새 이름(localStorage mtFleet[기종].ren) — 옛 이름으로 들어오는 기록
  //   (기록 폴더 · 다른 기기 파일 · 백업 · 예전 localStorage)도 새 이름으로 받는다 → fix(이름) · fix.any(바꾼 적 있나)
  function mtTailFixer() {
    const all = lsJson('mtFleet', {}) || {}, R = {};
    Object.values(all).forEach(e => { if (e && e.ren && typeof e.ren === 'object') Object.assign(R, e.ren); });
    const fix = t => { let k = 0; while (t && typeof R[t] === 'string' && R[t] !== t && k++ < 20) t = R[t]; return t; };
    fix.any = Object.keys(R).length > 0; return fix;
  }
  const _mtTfix = L => { const f = mtTailFixer(); return f.any ? L.map(s => { const t = f(s.tail); return t === s.tail ? s : { ...s, tail: t }; }) : L; };
  // 처음 한 번 — IndexedDB 를 읽고 예전 localStorage 기록을 옮겨 담는다 → 비행 수
  function mtTrendInit() {
    return _mtT.ready || (_mtT.ready = (async () => {
      await kuhSafeWait();   // 업데이트 전 자동 보관본을 먼저(90-kuh.js)
      const [L, G] = await Promise.all([_mtTtx('readonly', S => S.getAll()), _mtTtx('readonly', (S, Gs) => Gs.getAllKeys())]);
      if (!Array.isArray(L)) { if (!_mtT.list) _mtT.list = _mtTfix(_mtLegacy()); return _mtT.list.length; }   // IndexedDB 를 못 쓰면 예전처럼
      _mtT.gone = new Set(Array.isArray(G) ? G : []);
      const m = new Map(L.map(s => [s.id, s]));
      (_mtT.list || []).forEach(s => { if (!_mtT.gone.has(s.id)) m.set(s.id, s); });   // 여는 동안 메모리에 들어온 것(예전 기록 · 새로 연 비행) — 지운 것은 빼고
      _mtLegacy().forEach(s => { if (!m.has(s.id) && !_mtT.gone.has(s.id)) m.set(s.id, s); });   // 예전 localStorage 기록 옮겨 담기
      const raw = [...m.values()], fx = _mtTfix(raw), had = new Set(L.map(s => s.id)), put = fx.filter((s, i) => s !== raw[i] || !had.has(s.id));   // 새로 옮긴 것 · 호기 이름이 바뀐 것
      _mtT.list = _mtTsort(fx);
      if (!put.length || await _mtTtx('readwrite', S => put.forEach(s => S.put(s)))) lsSet('kuh.trendMoved', '1');
      try { if (_mtWin.isOpen()) _mtRender(); } catch (e) { _swallow(e); }
      return _mtT.list.length;
    })());
  }
  function mtTrendAll() { if (!_mtT.list) _mtT.list = _mtTfix(_mtLegacy()); return _mtT.list.slice(); }
  // 여럿을 한 번에(같은 비행 id 는 새 것으로) — 상한 없음 · 다시 넣은 비행은 '지움'에서 뺀다
  function mtTrendPutAll(list) {
    list = _mtTfix((list || []).filter(s => s && s.id)); if (!list.length) return mtTrendAll().length;
    const ids = new Set(list.map(s => s.id));
    _mtT.list = _mtTsort(mtTrendAll().filter(s => !ids.has(s.id)).concat(list));
    ids.forEach(id => _mtT.gone.delete(id));
    mtTrendInit().then(() => _mtTtx('readwrite', (S, G) => list.forEach(s => { S.put(s); G.delete(s.id); })));
    return _mtT.list.length;
  }
  // 이 기기 보관함에 있는데 추세에 없는 비행을 채운다(지운 것은 빼고) → 채운 수
  async function mtTrendFill(sums) {
    await mtTrendInit();
    const T = new Map(mtTrendAll().map(s => [s.id, s])), ok = s => s && s.id && !_mtT.gone.has(s.id);
    const miss = (sums || []).filter(s => ok(s) && !T.has(s.id));
    // 추세에는 있는데 진동 요약이 빠진 비행(예전 localStorage 가 차면 진동 요약부터 지웠다) — 보관함 요약의 진동을 되붙인다(📊 진동 추세)
    const vib = (sums || []).filter(s => ok(s) && s.vib && T.has(s.id) && !T.get(s.id).vib).map(s => ({ ...T.get(s.id), vib: s.vib }));
    if (miss.length || vib.length) mtTrendPutAll(miss.concat(vib));
    return miss.length + vib.length;
  }
  function mtTrendDel(id) {
    _mtT.list = mtTrendAll().filter(s => s.id !== id); _mtT.gone.add(id);
    mtTrendInit().then(() => _mtTtx('readwrite', (S, G) => { S.delete(id); G.put({ id }); }));
  }
  function mtTrendClear() {
    const ids = mtTrendAll().map(s => s.id).concat(_mtLegacy().map(s => s.id));
    _mtT.list = []; ids.forEach(id => _mtT.gone.add(id));
    mtTrendInit().then(() => _mtTtx('readwrite', (S, G) => { S.clear(); ids.forEach(id => G.put({ id })); }));   // 예전 localStorage 키는 shinesong 몫이라 두고 '지움'으로만 막는다
  }
  // 호기 이름 바꾸기(80b mtTlRen — 이름표를 먼저 적은 뒤) — 옛 이름의 추세 기록을 새 이름으로 → 바꾼 수
  function mtTrendRetail() {
    const fx = mtTailFixer(), L = mtTrendAll().filter(s => fx(s.tail) !== s.tail);
    if (L.length) mtTrendPutAll(L);
    return L.length;
  }
  mtTrendInit();
  // 기록 파일 읽기 — 비행 하나(💾 기록 저장 { kind: 'mt-flight', sum }) · 여럿({ kind: 'mt-flights', list }) · 예전 내보내기({ kind: 'mt-trend', list }) · 백업({ kind: 'mt-backup', trend }) · 배열
  //   → 요약 배열(id · t0 가 있는 것만) · 기록 파일이 아니면 null
  function mtRecParse(txt) {
    let o; try { o = JSON.parse(txt); } catch (e) { return null; }
    const one = x => x && x.kind === 'mt-flight' ? x.sum : x;
    const L = o && o.kind === 'mt-flight' ? [o.sum] : Array.isArray(o) ? o : o && Array.isArray(o.list) ? o.list.map(one) : o && Array.isArray(o.trend) ? o.trend : null;   // trend — 💾 백업 하나로(80i)
    return L ? L.filter(s => s && typeof s.id === 'string' && Number.isFinite(s.t0)) : null;
  }
  // 들여오기 — 위 형식 · 같은 비행(id)은 새 것으로 · 기록 파일이 아니면 −1
  function mtTrendImport(txt) {
    const L = mtRecParse(txt); if (!L) return -1;
    if (L.length) mtTrendPutAll(L);
    return L.length;
  }
  // 한 줄(값 배열)에서 마지막 값이 앞 값들(4개 이상)의 평균 ± 2σ 밖인가 · 기울기(비행 10번마다)
  function mtTrendStat(v) {
    const a = v.filter(Number.isFinite); if (a.length < 2) return { n: a.length, slope: 0, flag: false };
    const n = a.length, xm = (n - 1) / 2, ym = _mtMean(a); let sxy = 0, sxx = 0; a.forEach((y, x) => { sxy += (x - xm) * (y - ym); sxx += (x - xm) ** 2; });
    const prev = a.slice(0, -1), m = _mtMean(prev), sd = _mtSd(prev), last = a[n - 1];
    return { n, slope: sxx ? sxy / sxx * 10 : 0, last, m, sd, flag: prev.length >= 4 && sd > 0 && Math.abs(last - m) > 2 * sd };
  }
  Object.assign(self, { MT_KEY_CFG, mtLimRows, MT_LIM_Q, mtCfg, mtLim, mtCfgSet, _mtKt, _mtFt, _mtOn, _mtRq, _mtMed, _mtMean, _mtSd, _mtSpans, mtAnalyze, MT_PH, mtReadFiles, mtSummary, mtTrendAll, mtTrendPutAll, mtTrendDel, mtTrendClear, mtTrendInit, mtTrendFill, mtTrendRetail, mtTailFixer, mtRecParse, mtTrendImport, mtTrendStat });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
