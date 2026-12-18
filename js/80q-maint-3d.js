'use strict';
// 🔧 정비 — 🚁 입체 기체(분석 강화) — 흰수리 기체를 입체(끌어 돌리기 · 휠 확대)로 그리고, 고른 계통의 부위 · 센서 · 장비를 판정 색으로 밝힌다.
//   🏥 기체 건강: 계통 카드를 고르면 그 계통의 부위(엔진 · MGB · 축 · 로터 · 탱크 …)와 센서(진동 가속도계 24개 · TOT · NG · 오일 · T1 · P0 · 연료량 · 전파 고도 …)가 밝아진다.
//     고르지 않으면 모든 계통을 저마다의 판정 색으로 · 센서를 누르면 그 계통으로 간다.
//   🌀 로터 · 구동계: 구동계 지도 위에 진동 센서만 입체로.
//   기체 모양은 시뮬레이터의 흰수리 3D 모형(15-heli3d.js — 동체 · 도색 · 엔진 나셀 · 주로터 4날개 · 수직 꼬리날개 · 왼쪽 수평 꼬리날개 · 오른쪽 꼬리로터 4날개)을 그대로 쓴다.
//   안의 장비(엔진 · MGB · 구동축 · 행어 · IGB · TGB · 탱크 · DAU)와 센서 자리는 그 치수에 맞춘 어림(장착 위치는 정비 교범 · HUMS 설치 도면을 따른다).
//   좌표(m) — 15-heli3d.js 와 같다: x 앞(기수 +) · y 오른쪽 · z 위 · 원점은 전장(20m)의 한가운데 바퀴 바닥. 주로터 축 x 2.95.

(() => {   // 관리 10 — 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const _m3 = { yaw: -0.65, pitch: 0.38, zoom: 1, S: null, rows: null, hov: null, focus: null, ctx: 'hl' };
  const M3_VIEW = { iso: [-0.65, 0.38], side: [0, 0.02], top: [0, Math.PI / 2 - 0.001], front: [-Math.PI / 2, 0.08], rear: [Math.PI / 2, 0.15] };
  const M3_C0 = [0.3, 0, 3.0];   // 돌리는 가운데(모두 볼 때) — 계통을 고르면 그 센서들 가운데로 다가간다
  let M3_C = M3_C0;

  appStyleAdd('maint-3d', String.raw`
#mt-wrap .m3-wrap { display: grid; grid-template-columns: minmax(0, 1fr) 270px; gap: 10px; }
@media (max-width: 900px) { #mt-wrap .m3-wrap { grid-template-columns: 1fr; } }
#mt-wrap .m3-wrap canvas { width: 100%; height: 440px; display: block; border-radius: 6px; cursor: grab; touch-action: none; background: radial-gradient(ellipse at 50% 40%, #0f1d2a, #070c11); }
#mt-wrap .m3-wrap canvas:active { cursor: grabbing; }
#mt-wrap .m3-side { font-size: 12px; min-width: 0; }
#mt-wrap .m3-side .m3-v { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 6px; }
#mt-wrap .m3-side .m3-v button { padding: 2px 7px; font-size: 11px; }
#mt-wrap .m3-list { max-height: 330px; overflow: auto; border-top: 1px solid #22313f; padding-top: 4px; }
#mt-wrap .m3-list button { display: flex; gap: 6px; align-items: center; width: 100%; text-align: left; background: none; border: 0; color: inherit; font: inherit; padding: 2px 3px; cursor: pointer; border-radius: 3px; }
#mt-wrap .m3-list button:hover, #mt-wrap .m3-list button.on { background: rgba(94, 200, 255, .14); }
#mt-wrap .m3-list i { flex: 0 0 9px; height: 9px; border-radius: 50%; }
#mt-wrap .m3-list span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#mt-wrap .m3-list em { font-style: normal; color: #8fa6b6; font-size: 11px; }
#mt-wrap .m3-info { min-height: 34px; margin: 6px 0; padding: 5px 7px; border-radius: 4px; background: #0a1118; border-left: 3px solid #4a5a68; }
`);

  // ══ 모양 — 면(세계 좌표 점들) · 부위마다 계통 ══
  const _face = [];   // { P: [[x,y,z]…], part, sys:[…], kind, c: 제 색(0~1) · nm: 바깥 법선(시뮬레이터 모형) }
  function _add(P, part, sys, kind = 'solid', c, nm) { _face.push({ P, part, sys, kind, c, nm }); }
  function _box([cx, cy, cz], [dx, dy, dz], part, sys, kind) {
    const v = [-1, 1], p = (a, b, c) => [cx + a * dx / 2, cy + b * dy / 2, cz + c * dz / 2];
    v.forEach(a => _add([p(a, -1, -1), p(a, 1, -1), p(a, 1, 1), p(a, -1, 1)], part, sys, kind));
    v.forEach(b => _add([p(-1, b, -1), p(1, b, -1), p(1, b, 1), p(-1, b, 1)], part, sys, kind));
    v.forEach(c => _add([p(-1, -1, c), p(1, -1, c), p(1, 1, c), p(-1, 1, c)], part, sys, kind));
  }
  function _cyl(a, b, r, part, sys, n = 10, kind) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), u = d.map(x => x / L);
    const t = Math.abs(u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], e1 = _n(_x(u, t)), e2 = _x(u, e1);
    const ring = c => [...Array(n).keys()].map(k => { const q = k / n * 2 * Math.PI; return [0, 1, 2].map(j => c[j] + r * (Math.cos(q) * e1[j] + Math.sin(q) * e2[j])); });
    const A = ring(a), B = ring(b);
    for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; _add([A[k], A[k2], B[k2], B[k]], part, sys, kind); }
    _add(A.slice().reverse(), part, sys, kind); _add(B, part, sys, kind);
  }
  // 제 색으로 칠할 부위(HUMS 판정이 없는 계통 — 유압: 1번 · 2번 · 비상 · 두 계통 함께) — 그 사이에 더한 면에 색을 붙인다
  function _tint(hc, fn) { const n0 = _face.length; fn(); for (let i = n0; i < _face.length; i++) _face[i].hc = hc; }
  const M3_HYC = { 1: '#3fa9ff', 2: '#3fd18a', e: '#ffb020', b: '#c58cff' };   // 유압 1 · 2 · 비상 펌프 · 두 계통 함께(MRA · TRA)
  const M3_FUC = { 1: '#3fa9ff', 2: '#3fd18a', t: '#ffb020', x: '#c58cff' };   // 연료 1번 엔진 공급 · 2번 · 이송(XFER · F5 · AUX) · 교차공급(X-FEED)
  const M3_ECC = { b: '#ff7a45', r: '#4fd3ff', a: '#3fd18a', o: '#c58cff' };   // 공조 블리드(뜨거운 공기) · 냉매 · 조화 공기 덕트 · 바깥 공기
  const M3_AIC = { b: '#ff7a45', h: '#ffd23f', d: '#ff6fb5', c: '#4fd3ff' };   // 방빙 엔진 블리드 · 전기 히터(115 V AC) · 로터 블레이드 제빙 · 착빙 탐지 · 제어
  const M3_ELC = { ac: '#ffd23f', dc: '#4fd3ff', bt: '#ff8a3d', x: '#c58cff' };   // 전기 AC 115V · DC 28V · 배터리 · APU GEN · 지상 전원
  // 배관 — 꺾은 선을 가는 관으로(kind 'pipe')
  function _pipe(pts, part, sys, rr = 0.028) { for (let i = 0; i < pts.length - 1; i++) _cyl(pts[i], pts[i + 1], rr, part, sys, 5, 'pipe'); }
  const _x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const _n = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
  const _dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  // 시뮬레이터 모형의 도색(15a-heli3d-draw.js livery 와 같은 띠 · 창 — 삼각형 가운데로 고른다)
  const M3_LIV_CUT = [[[1, 0, 0.922], 1.581], [[1, 0, 0.5], -2.005], [[0, 0, 1], 3.47], ...[2.22, 4.10, 5.06, 5.92, 6.62, 6.80, 7.15, 7.70, 8.86].map(x => [[1, 0, 0], x]), [[0, 0, 1], 2.08], [[0, 0, 1], 3.08]];
  function _livery([x, y, z], n) {
    const C = H3C, inR = (x0, x1, z0, z1) => x > x0 && x < x1 && z > z0 && z < z1;
    if (x > 8.86) return [0.20, 0.215, 0.235];
    if (Math.abs(n[1]) > 0.5) {
      if (inR(6.80, 7.70, 2.32, 3.18) || inR(5.92, 6.72, 2.26, 3.14) || inR(5.06, 5.70, 2.06, 3.18) || inR(7.08, 7.86, 1.32, 1.90)) return C.glass;
      if (inR(2.22, 4.10, 2.08, 3.08)) return inR(2.30, 3.08, 2.16, 3.00) || inR(3.24, 4.02, 2.16, 3.00) ? C.glass : C.blue;
    }
    if (n[0] > 0.3 && x > 7.15 && z > 2.42 && z < 3.42 && Math.abs(y) < 1.05) return Math.abs(y) < 0.045 ? C.white : C.glass;
    const b1 = -1.6 + (3.45 - z) * 0.922, b2 = -3.73 + (3.45 - z) * 0.5;
    return x < b2 ? C.blue : x < b1 ? C.yellow : z > 3.47 && x < 6.62 ? C.red : C.white;
  }
  // 시뮬레이터 모형의 삼각형을 부위로 가른다(자리 · 색) — 엔진 나셀 · 흡입구 · 마스트 · 꼬리 기어 덮개 · 꼬리날개 · 수평 꼬리날개 · 바퀴 · 바깥 연료탱크 · 동체
  function _cls(c, col, maxY) {
    const [x, y, z] = c, ay = Math.abs(y), is = k => Math.abs(col[0] - H3C[k][0]) + Math.abs(col[1] - H3C[k][1]) + Math.abs(col[2] - H3C[k][2]) < 0.03, e = y < 0 ? 1 : 2;
    if ((is('dark') || is('black')) && x > -1 && x < 3.75 && ay > 0.5 && ay < 1.4 && z > 3.45 && z < 4.5) return ['nac' + e, ['e' + e], 'shell'];
    if (is('black') && x > 5.5 && x < 6.05 && ay < 0.6 && z > 3.7) return ['inl' + e, ['e' + e, 'sn'], 'shell'];
    if (is('dark') && ay < 0.3 && z > 4.8) return ['mast', ['mr', 'dt'], 'solid'];
    if (is('blue') && x > -8.95 && x < -8.15 && z > 4.05 && z < 4.65 && maxY > 0.14) return ['tgbc', ['dt', 'tr'], 'shell'];
    if (is('red') && y < -0.15 && x < -6.9 && Math.abs(z - 3.05) < 0.2) return ['stab', ['af'], 'shell'];
    if ((is('blue') || is('red')) && x < -6.3 && ay < 0.3 && z > 1.4) return ['fin', ['af'], 'shell'];
    if ((is('black') || is('gray')) && z < 1.0 && (ay > 1.4 || (x > 6.0 && x < 6.6 && ay < 0.4))) return ['gear', ['af'], 'solid'];
    if (is('white') && ay > 1.3 && z > 1.6 && z < 3.2 && x > -1.3 && x < 1.9) return ['xtank', ['fu'], 'shell'];
    return ['body', ['af'], 'shell'];
  }
  // 모형 배열(꼭짓점 = 자리 3 · 법선 3 · 색 3 · 재질 1) → 면 · f(자리 바꾸기) · pick(부위 고르기)
  function _mesh(m, f, pick) {
    const tri = [];
    for (let i = 0; i + 29 < m.length; i += 30) {
      const V = [0, 10, 20].map(o => f([m[i + o], m[i + o + 1], m[i + o + 2]])), N = [0, 10, 20].map(o => f([m[i + o + 3], m[i + o + 4], m[i + o + 5]], true));
      const col = [m[i + 6], m[i + 7], m[i + 8]], mat = m[i + 9];
      if (mat === 1) {   // 동체 도색 — 띠 · 창 경계에서 잘라 조각마다 한 색(시뮬레이터 _h3PutCut)
        const lv = (p) => _livery(p, _n(N[0].map((v, j) => v + N[1][j] + N[2][j]))); lv.cuts = M3_LIV_CUT; const out = [];
        _h3PutCut(out, V, N, lv, 1);
        for (let k = 0; k + 29 < out.length; k += 30) tri.push([[0, 10, 20].map(o => [out[k + o], out[k + o + 1], out[k + o + 2]]), [out[k + 3], out[k + 4], out[k + 5]], [out[k + 6], out[k + 7], out[k + 8]], col]);
      } else tri.push([V, N[0], col, col]);
    }
    tri.forEach(([P, n0, c, col]) => {
      const cc = [0, 1, 2].map(j => (P[0][j] + P[1][j] + P[2][j]) / 3), [part, sys, kind] = pick(cc, col, Math.max(...P.map(p => p[1])), P);
      _add(P, part, sys, kind, c, _n(n0));
    });
  }
  const M3_H3 = () => typeof _h3BuildBody === 'function' && typeof H3_SPECS === 'object';   // 15-heli3d.js(SIM 파일)가 있나
  const M3_SP = () => (M3_H3() ? H3_SPECS.kuh : { rotor: { x: 2.95, z: 5.45 }, tail: { x: -8.55, y: 0.42, z: 4.35 } });   // 흰수리 치수(주로터 x 2.95 · z 5.45 · 반지름 7.05 · 4날개 · 꼬리로터 x −8.55 · y +0.42 · z 4.35 · 4날개)
  let _built = false;
  function _build() {
    if (_built) return; _built = true;
    const SP = M3_SP(), R = SP.rotor, T = SP.tail, ra = Math.PI / 4, ca = Math.cos(ra), sa = Math.sin(ra);
    // 시뮬레이터 흰수리 모형 — 동체 · 주로터(45° 돌려 놓음) · 꼬리로터(15-heli3d.js 는 SIM 파일 — 있으면 쓴다 · 없으면 안의 장비 · 센서만)
    if (M3_H3()) {
      _mesh(_h3BuildBody('kuh'), p => p, _cls);
      _mesh(_h3BuildRotor(SP), (p, nrm) => { const q = [p[0] * ca - p[1] * sa, p[0] * sa + p[1] * ca, p[2]]; return nrm ? q : [q[0] + R.x, q[1], q[2] + R.z]; },
        c => Math.hypot(c[0] - R.x, c[1]) < 0.62 ? ['hub', ['mr'], 'solid'] : ['mrb', ['mr'], 'blade']);
      _mesh(_h3BuildTail(SP), (p, nrm) => (nrm ? p : [p[0] + T.x, p[1] + T.y, p[2] + T.z]),
        c => Math.hypot(c[0] - T.x, c[2] - T.z) < 0.24 ? ['trh', ['tr'], 'solid'] : ['trb', ['tr'], 'blade']);
    }
    // 안의 장비 — 엔진 1(왼쪽 · y −) · 2(오른쪽): 나셀(x −0.9 ~ 3.6 · y ±0.95 · z 3.95) 안 · 배기는 뒤 바깥으로
    [[1, -0.95], [2, 0.95]].forEach(([n, y]) => {
      _cyl([3.3, y, 3.95], [-0.6, y, 3.95], 0.29, 'eng' + n, ['e' + n], 12);
      _cyl([-0.6, y, 3.95], [-1.2, y * 1.32, 4.08], 0.17, 'exh' + n, ['e' + n], 8);
    });
    // MGB(주로터 축 아래 · 두 엔진 사이) · 오일 냉각 팬
    _box([R.x, 0, 3.95], [1.2, 0.9, 0.75], 'mgb', ['dt', 'oil']);
    _box([0.9, 0, 3.85], [0.5, 0.6, 0.45], 'cooler', ['oil', 'dt']);
    // 꼬리 구동축(꼬리 붐 위) · 행어 1~6 · IGB(꼬리날개 뿌리) · 꼬리날개 앞전을 따라 오르는 축 · TGB(파란 덮개 안)
    _cyl([R.x - 0.6, 0, 3.62], [-7.3, 0, 3.56], 0.06, 'tds', ['dt'], 6);
    M3_HANG.forEach((x, k) => _box([x, 0, 3.58], [0.18, 0.3, 0.14], 'h' + (k + 1), ['dt']));
    _box([-7.45, 0, 3.58], [0.36, 0.34, 0.3], 'igb', ['dt']);
    _cyl([-7.55, 0, 3.68], [-8.45, 0.06, 4.28], 0.055, 'tds2', ['dt'], 6);
    _box([T.x, 0.17, T.z], [0.42, 0.26, 0.38], 'tgb', ['dt', 'tr']);
    // 오일 계통 — 시뮬레이터 흰수리 계통(36g-kuhsys2.js MGB 오일 · 36b-kuhcas.js CAS · 36k-kuhsys4.js APU)을 따른 배관 어림
    //   MGB: 바닥 오일 → 메인 펌프 · 비상 펌프 → 필터 → 오일 냉각기(축이 돌리는 냉각 팬) → 기어 · 베어링 분사(위 매니폴드) — 압력 MAIN P · EM P · TOT P · MGB TEMP
    _box([2.6, -0.3, 3.52], [0.22, 0.18, 0.16], 'mgbpm', ['oil', 'dt']); _box([2.6, 0.3, 3.52], [0.22, 0.18, 0.16], 'mgbpe', ['oil', 'dt']);
    _cyl([2.22, -0.12, 3.64], [2.22, -0.12, 3.95], 0.075, 'mgbflt', ['oil'], 8);
    _pipe([[2.49, -0.3, 3.52], [2.22, -0.3, 3.52], [2.22, -0.12, 3.62]], 'oilp', ['oil']);                     // 메인 펌프 → 필터
    _pipe([[2.22, -0.12, 3.97], [1.6, -0.15, 3.97], [1.15, -0.15, 3.97]], 'oilp', ['oil']);                   // 필터 → 냉각기
    _pipe([[1.15, 0.15, 3.78], [1.7, 0.15, 3.78], [2.3, 0.15, 3.78], [2.3, 0.15, 4.37], [3.55, 0.15, 4.37]], 'oilp', ['oil']);   // 냉각기 → 분사 매니폴드
    _pipe([[2.71, 0.3, 3.52], [2.71, 0.5, 3.6], [2.71, 0.5, 4.22], [3.4, 0.5, 4.22]], 'oilp', ['oil']);        // 비상 펌프 → 분사(냉각기를 거치지 않음)
    //   엔진 1 · 2(T700-701K): 엔진 오일 탱크 → 펌프 · 필터(바이패스) → 오일 냉각기 → 앞 · 뒤 베어링 → 배유 펌프로 탱크
    [[1, -0.95], [2, 0.95]].forEach(([n, y]) => {
      const s = Math.sign(y), o = ['oil', 'e' + n];
      _box([1.55, y, 3.6], [0.7, 0.3, 0.12], 'eot' + n, o);
      _cyl([1.0, y + s * 0.3, 3.68], [1.0, y + s * 0.3, 3.9], 0.06, 'eflt' + n, o, 8);
      _box([2.2, y + s * 0.31, 3.78], [0.36, 0.08, 0.24], 'eoc' + n, o);
      _pipe([[1.2, y, 3.6], [1.0, y + s * 0.22, 3.68]], 'oilp' + n, o);
      _pipe([[1.0, y + s * 0.3, 3.92], [2.02, y + s * 0.3, 3.88]], 'oilp' + n, o);
      _pipe([[2.38, y + s * 0.3, 3.8], [3.0, y + s * 0.2, 3.74], [3.0, y, 3.62]], 'oilp' + n, o);
      _pipe([[-0.3, y, 3.64], [-0.3, y + s * 0.12, 3.58], [1.2, y + s * 0.12, 3.58]], 'oilp' + n, o);
    });
    //   APU(엔진 뒤 · 덮개 안 — 자리는 어림) — 오일 압력 · 온도 자동 정지
    _box([-0.5, 0, 3.95], [0.8, 0.5, 0.42], 'apu', ['oil']);
    // 유압 계통 — 시뮬레이터 흰수리 계통(36g-kuhsys2.js ⑤ 유압 · 36b-kuhcas.js CAS · 18b-sys-cdu.js Aircraft Status)을 따른 배관 어림
    //   1 · 2번 주 펌프(MGB 뒤 보기 기어박스 AGB · 20 LPM) ← 저장조 · LDIS 모듈 → 메인로터 서보(MRA 셋) · 꼬리 붐 위로 꼬리로터 액추에이터(TRA) — 두 계통이 함께
    //   비상 전기 펌프(AC-ESS BUS 2 · 12 LPM) → 1번 계통 · 휠 브레이크는 1번 계통만
    _box([2.05, 0, 4.15], [0.3, 0.5, 0.3], 'agb', ['hy', 'dt']);
    [[1, -1], [2, 1]].forEach(([n, s]) => _tint(M3_HYC[n], () => {
      const o = ['hy'];
      _box([2.05, s * 0.36, 4.15], [0.24, 0.16, 0.18], 'hp' + n, o);                                   // 주 펌프
      _cyl([1.55, s * 0.42, 3.98], [1.55, s * 0.42, 4.45], 0.09, 'hr' + n, o, 10);                     // 저장조
      _box([1.85, s * 0.42, 3.86], [0.24, 0.16, 0.18], 'hm' + n, o);                                   // LDIS · 필터 모듈
      _pipe([[1.55, s * 0.42, 4.0], [1.8, s * 0.38, 4.08], [1.95, s * 0.36, 4.1]], 'hyp' + n, o);       // 저장조 → 펌프(흡입)
      _pipe([[2.05, s * 0.36, 4.06], [1.96, s * 0.42, 3.95]], 'hyp' + n, o);                            // 펌프 → 모듈
      _pipe([[1.96, s * 0.42, 3.92], [2.4, s * 0.42, 4.4], [2.75, s * 0.32, 4.4], [3.3, s * 0.1, 4.4]], 'hyp' + n, o);   // 모듈 → MRA
      _pipe([[1.75, s * 0.42, 3.8], [1.2, s * 0.3, 3.5], [-6.9, s * 0.2, 3.48], [-7.6, s * 0.12, 3.78], [-8.3, s * 0.05, 4.5]], 'hyp' + n, o);   // → TRA(꼬리 붐 위 · 꼬리날개 앞전)
    }));
    _tint(M3_HYC.b, () => {
      [[3.35, 0], [2.75, -0.32], [2.75, 0.32]].forEach(([x, y]) => _cyl([x, y, 4.36], [x, y, 4.86], 0.06, 'mra', ['hy', 'mr'], 8));   // 메인로터 서보 셋(두 실 — 1 · 2번)
      _cyl([-8.3, -0.08, 4.55], [-8.3, 0.26, 4.55], 0.05, 'tra', ['hy', 'tr'], 8);                                                 // 꼬리로터 액추에이터(두 실)
    });
    _tint(M3_HYC.e, () => {
      _box([1.3, -0.2, 4.35], [0.22, 0.16, 0.16], 'hep', ['hy']);
      _pipe([[1.3, -0.2, 4.27], [1.75, -0.4, 3.95]], 'hyep', ['hy']);
    });
    _tint(M3_HYC[1], () => {   // 휠 브레이크(1번 계통만)
      _pipe([[1.85, -0.42, 3.77], [1.6, -1.22, 3.2], [1.2, -1.26, 1.05], [0.84, -1.62, 0.5]], 'hybk', ['hy', 'af']);
      _pipe([[1.2, -1.26, 1.05], [1.2, 1.26, 1.05], [0.84, 1.62, 0.5]], 'hybk', ['hy', 'af']);
      [-1, 1].forEach(s => _box([0.84, s * 1.62, 0.42], [0.22, 0.08, 0.22], 'brk', ['hy', 'af']));
    });
    // 전기 계통 — 시뮬레이터 흰수리 계통(18b-sys-cdu.js elecState · ELEC 화면 · 36-kuhsys.js ⑨ GCU · 버스 타이 · 36b-kuhcas.js CAS)을 따른 배선 어림
    //   GEN 1 · 2(MGB 에 물려 돈다 · 115V 400Hz) → GCU → ACEMB(AC 1 · 2 Primary · DIC · ESS · N-ESS) — AC-BTC 로 이어짐 · APU GEN · AC GPU 는 그 연결선으로
    //   AC 버스 → TRU 1 · 2(28V) → DCEMB(DC 1 · 2 Primary · SEC · ESS · N-ESS) — DC BTC · 배터리 → BATT BUS → DC · AC-ESS BUS 2 → 비상 유압 펌프
    _tint(M3_ELC.ac, () => {
      [[1, -1], [2, 1]].forEach(([n, s]) => {
        _cyl([3.55, s * 0.32, 3.75], [3.98, s * 0.32, 3.75], 0.13, 'gen' + n, ['el', 'dt'], 10);             // 발전기(MGB 앞 보기 패드)
        _box([5.35, s * 0.45, 3.15], [0.2, 0.26, 0.18], 'gcu' + n, ['el']);                                    // GCU
        _box([4.9, s * 0.45, 3.15], [0.5, 0.34, 0.22], 'acemb' + n, ['el']);                                   // AC 버스(ACEMB)
        _pipe([[3.98, s * 0.32, 3.75], [4.3, s * 0.45, 3.5], [4.7, s * 0.45, 3.27]], 'elw', ['el'], 0.022);   // 발전기 → ACEMB
        _pipe([[5.0, s * 0.45, 3.27], [5.35, s * 0.45, 3.25]], 'elw', ['el'], 0.018);                          // GCU
        _pipe([[4.9, s * 0.63, 3.1], [4.62, s * 0.8, 3.1]], 'elw', ['el'], 0.022);                             // ACEMB → TRU
      });
      _pipe([[4.9, -0.28, 3.12], [4.9, 0.28, 3.12]], 'elbtc', ['el'], 0.026);                                  // AC-BTC(가운데 연결선)
      _pipe([[4.9, 0.45, 3.27], [4.5, 0.3, 3.38], [1.6, -0.1, 3.45], [1.3, -0.2, 4.27]], 'elw', ['el'], 0.02); // AC-ESS BUS 2 → 비상 유압 펌프
    });
    _tint(M3_ELC.dc, () => {
      [[1, -1], [2, 1]].forEach(([n, s]) => {
        _box([4.5, s * 0.8, 3.1], [0.26, 0.2, 0.2], 'tru' + n, ['el']);                                         // TRU
        _box([4.2, s * 0.45, 3.15], [0.5, 0.34, 0.22], 'dcemb' + n, ['el']);                                   // DC 버스(DCEMB)
        _pipe([[4.38, s * 0.8, 3.1], [4.2, s * 0.63, 3.1]], 'elw', ['el'], 0.022);                             // TRU → DCEMB
      });
      _pipe([[4.2, -0.28, 3.12], [4.2, 0.28, 3.12]], 'elbtc', ['el'], 0.026);                                  // DC BTC
    });
    _tint(M3_ELC.bt, () => {
      _box([7.35, -0.35, 1.55], [0.42, 0.3, 0.26], 'batt', ['el']);                                            // 배터리(기수 장비 칸)
      _box([6.85, -0.35, 1.6], [0.2, 0.18, 0.16], 'bbus', ['el']);                                              // BATT BUS
      _pipe([[7.14, -0.35, 1.58], [6.95, -0.35, 1.6]], 'elw', ['el'], 0.022);
      _pipe([[6.75, -0.35, 1.62], [6.2, -0.75, 2.2], [5.0, -0.78, 2.95], [4.3, -0.62, 3.08]], 'elw', ['el'], 0.022);   // BATT BUS → DC(ESS)
    });
    _tint(M3_ELC.x, () => {
      _cyl([-0.1, 0.12, 3.9], [0.18, 0.12, 3.9], 0.09, 'apug', ['el'], 8);                                     // APU GEN
      _pipe([[0.18, 0.12, 3.9], [0.5, 0.05, 3.42], [4.8, 0.05, 3.32], [4.9, 0.05, 3.15]], 'elw', ['el'], 0.02);   // APU GEN → AC 연결선
      _box([5.3, 0.98, 1.45], [0.22, 0.06, 0.16], 'gpu', ['el']);                                               // AC GPU 꽂는 곳(오른쪽 아래)
      _pipe([[5.3, 0.95, 1.45], [5.3, 0.88, 2.9], [5.05, 0.15, 3.12]], 'elw', ['el'], 0.02);                   // GPU → AC 연결선
    });
    // 공조(ECS) — 시뮬레이터 흰수리(17-upper.js ECS · AIR FLOW · AIR SOUR · 36l-kuhsys5.js ⑦ 냉방 FLM 5.27 · 36k-kuhsys4.js 블리드)를 따른 덕트 · 배관 어림
    //   난방 HEAT — AIR SOUR(ENG 블리드 · APU) → 공기 공급원 밸브 → ECS 혼합 · 송풍 장치 → 조종실 · 객실 덕트
    //   냉방 A/C — 증기 압축: 압축기 → 앞 응축기 → 조종실 뒤 증발기 → 압축기 · VENT — 바깥 공기(AIR SEL EXT AIR) · CABIN AIR 는 실내 공기를 되돌린다
    _tint(M3_ECC.b, () => {
      [[1, -1], [2, 1]].forEach(([n, s]) => _pipe([[2.5, s * 1.18, 4.02], [2.1, s * 0.7, 3.62], [1.2, s * 0.25, 3.5], [1.0, 0, 3.5]], 'ecb' + n, ['ec', 'e' + n], 0.034));   // 엔진 블리드
      _pipe([[-0.1, -0.15, 3.82], [0.4, -0.1, 3.5], [0.88, 0, 3.5]], 'ecba', ['ec'], 0.03);                    // APU 블리드
      _box([1.0, 0, 3.5], [0.22, 0.24, 0.18], 'ecsov', ['ec']);                                                 // 공기 공급원 밸브(AIR SOUR)
      _pipe([[1.12, 0, 3.47], [3.6, 0.12, 3.4], [5.4, 0.12, 3.12]], 'ecbd', ['ec'], 0.04);                      // → ECS 혼합 · 송풍 장치
    });
    _tint(M3_ECC.a, () => {
      _box([5.6, 0, 3.05], [0.42, 0.38, 0.26], 'ecsu', ['ec']);                                                  // ECS 혼합 · 송풍 장치(ECS FAN)
      [-1, 1].forEach(s => _pipe([[5.8, s * 0.12, 3.05], [6.4, s * 0.5, 2.95], [6.9, s * 0.55, 2.75]], 'ecd', ['ec'], 0.05));   // 조종실 덕트
      _pipe([[5.4, -0.05, 3.25], [4.9, 0, 3.32], [0.6, 0, 3.32]], 'ecd', ['ec'], 0.055);                         // 객실 천장 덕트
      [4.0, 3.0, 2.0, 1.0].forEach(x => [-1, 1].forEach(s => _box([x, s * 0.35, 3.3], [0.16, 0.12, 0.05], 'ecout', ['ec'])));   // 객실 송풍구
      _pipe([[5.75, -0.4, 2.95], [5.6, -0.15, 3.0]], 'ecd', ['ec'], 0.045);                                     // 증발기 → 송풍 장치
    });
    _tint(M3_ECC.r, () => {
      _box([7.75, 0.05, 1.3], [0.26, 0.22, 0.2], 'accomp', ['ec']);                                              // 냉방 압축기
      _box([7.95, 0, 1.78], [0.22, 0.62, 0.3], 'accond', ['ec']);                                                // 앞 응축기
      _box([5.78, -0.6, 2.85], [0.3, 0.38, 0.3], 'acevap', ['ec']);                                              // 조종실 뒤 증발기
      _pipe([[7.75, 0.05, 1.4], [7.9, 0.05, 1.63]], 'acr', ['ec'], 0.022);                                       // 압축기 → 응축기(뜨거운 기체)
      _pipe([[7.85, -0.2, 1.8], [7.0, -0.62, 1.95], [6.2, -0.72, 2.5], [5.92, -0.66, 2.8]], 'acr', ['ec'], 0.022);   // 응축기 → 증발기(액체 · 팽창 밸브)
      _pipe([[5.7, -0.55, 2.7], [6.3, -0.48, 2.3], [7.2, -0.25, 1.6], [7.65, 0.0, 1.3]], 'acr', ['ec'], 0.026);   // 증발기 → 압축기(흡입)
    });
    _tint(M3_ECC.o, () => {
      _box([5.75, 0.3, 3.38], [0.3, 0.18, 0.06], 'ecin', ['ec']);                                                // 바깥 공기 흡입구(AIR SEL EXT AIR)
      _pipe([[5.75, 0.3, 3.34], [5.65, 0.12, 3.15]], 'eco', ['ec'], 0.04);
      _box([4.4, -0.95, 2.6], [0.2, 0.06, 0.2], 'ecrt', ['ec']);                                                 // 실내 공기 되돌림(CABIN AIR)
      _pipe([[4.4, -0.9, 2.68], [5.0, -0.6, 3.0], [5.45, -0.15, 3.05]], 'eco', ['ec'], 0.035);
    });
    // 방 · 제빙 — 시뮬레이터 흰수리 6계통(36h-kuhsys3.js ⑨ · 17-upper.js ENG ANTI ICE · WINDSHIELD ANTI ICE · WIRE CUTTER · PITOT HEAT ·
    //   19-lower.js BLADE DEICE · 착빙 강도계 · 36b-kuhcas.js CAS · FLM 1.8)을 따른 어림
    //   엔진 방빙 — 압축기 블리드 → 방빙 밸브(AISBV) → 엔진 앞(입구 안내 깃) · 공기흡입구 히터매트 좌 · 우 · 중앙(115 V AC · AC-ESS 1 · 2)
    //   윈드실드 · 피토 · 와이어 커터 — 전기 히터 · 로터 블레이드 제빙 — 제어기 → 마스트 슬립링 → 주로터 날개(1 · 3 → 2 · 4 쌍) · 꼬리로터 네 날개
    _tint(M3_AIC.b, () => [[1, -1], [2, 1]].forEach(([n, s]) => {
      const o = ['ai', 'e' + n];
      _box([2.95, s * 1.22, 4.1], [0.16, 0.1, 0.14], 'aisbv' + n, o);                                         // 엔진 방빙 밸브(AISBV)
      _pipe([[2.55, s * 1.2, 4.0], [2.87, s * 1.22, 4.08]], 'aib' + n, o, 0.026);
      _pipe([[3.03, s * 1.22, 4.1], [3.3, s * 1.18, 4.12], [3.42, s * 1.0, 4.18]], 'aib' + n, o, 0.026);        // → 엔진 앞(입구 안내 깃)
    }));
    _tint(M3_AIC.h, () => {
      [[-0.33, 0.4], [0, 0.1], [0.33, 0.4]].forEach(([y, w]) => _box([5.98, y, 3.95], [0.05, w, 0.42], 'aimat', ['ai', 'sn']));   // 공기흡입구 히터매트 좌 · 중앙 · 우
      [-1, 1].forEach(s => {
        _add([[8.22, s * 0.08, 2.55], [8.22, s * 0.82, 2.55], [7.35, s * 0.78, 3.3], [7.35, s * 0.08, 3.3]], 'aiws', ['ai'], 'solid');   // 윈드실드 방빙(PLT · CPLT)
        _pipe([[4.95, s * 0.45, 3.27], [5.5, s * 0.3, 3.6], [5.9, s * 0.25, 3.78]], 'aiw', ['ai'], 0.018);                // AC-ESS → 흡입구 히터매트
        _pipe([[5.15, s * 0.5, 3.2], [6.4, s * 0.72, 3.15], [7.35, s * 0.6, 3.25]], 'aiw', ['ai'], 0.018);               // → 윈드실드
        _pipe([[6.4, s * 0.72, 3.15], [7.6, s * 0.7, 2.4], [8.45, s * 0.62, 2.2]], 'aiw', ['ai', 'sn'], 0.016);          // → 피토 히터
      });
      _box([7.15, 0, 3.55], [0.34, 0.06, 0.1], 'aiwc', ['ai']); _box([8.25, 0, 1.12], [0.34, 0.06, 0.1], 'aiwc', ['ai']);   // 와이어 커터(위 · 아래)
      _pipe([[6.4, 0.72, 3.15], [6.9, 0.2, 3.45], [7.0, 0, 3.52]], 'aiw', ['ai'], 0.016);
      _pipe([[7.6, -0.7, 2.4], [8.1, -0.2, 1.3], [8.1, 0, 1.15]], 'aiw', ['ai'], 0.016);
    });
    _tint(M3_AIC.d, () => {
      _box([1.6, 0.65, 3.28], [0.3, 0.22, 0.16], 'bdic', ['ai']);                                                // 블레이드 제빙 제어 · 배전
      _pipe([[4.9, 0.45, 3.27], [4.4, 0.62, 3.3], [1.75, 0.65, 3.3]], 'bdiw', ['ai'], 0.02);                      // AC-NON ESS → 제어기
      _pipe([[1.6, 0.65, 3.36], [2.4, 0.3, 3.6], [R.x, 0.1, 4.4], [R.x, 0.1, 5.1]], 'bdiw', ['ai', 'mr'], 0.02);   // → 마스트 슬립링
      _cyl([R.x, 0, 5.12], [R.x, 0, 5.3], 0.16, 'bdisr', ['ai', 'mr'], 10);                                       // 슬립링
      for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, c = Math.cos(a), sn = Math.sin(a);   // 주로터 날개 가열 매트(앞전)
        _pipe([[R.x + 0.8 * c, 0.8 * sn, R.z + 0.07], [R.x + 6.8 * c, 6.8 * sn, R.z + 0.07]], 'bdim', ['ai', 'mr'], 0.035); }
      _pipe([[1.45, 0.65, 3.3], [-1.0, 0.3, 3.46], [-7.0, 0.22, 3.52], [-8.3, 0.32, 4.25], [T.x, T.y - 0.04, T.z]], 'bdiw', ['ai', 'tr'], 0.018);   // → 꼬리로터
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, c = Math.cos(a), sn = Math.sin(a), y = T.y + 0.09;   // 꼬리로터 날개 가열 매트
        _pipe([[T.x + 0.25 * c, y, T.z + 0.25 * sn], [T.x + 1.4 * c, y, T.z + 1.4 * sn]], 'bdim', ['ai', 'tr'], 0.03); }
    });
    _tint(M3_AIC.c, () => _box([6.0, 0.78, 3.05], [0.18, 0.08, 0.12], 'icedet', ['ai']));                         // 착빙 탐지기(ICE DET)
    // 연료 셀(객실 바닥 아래) — 시뮬레이터 연료 계통(18-system.js 연료 화면 · FUEL_CAP)의 배치: 앞 FWD · 가운데 왼쪽 FT1 · 오른쪽 FT2(집합 탱크) · 뒤 AFT · 맨 뒤 F5
    Object.entries(M3_CELL).forEach(([k, [x0, x1, y0, y1, z0, z1]]) => _box([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [x0 - x1, y1 - y0, z1 - z0], 'cell' + k, ['fu']));
    // 연료 배관 — 시뮬레이터 흰수리 연료 계통(18-system.js fuelLine · 이송 · Fuel 화면 · 19-lower.js FUEL 패널)을 따른 어림
    //   엔진 n 은 제 쪽 집합 탱크(FT1 왼쪽 · FT2 오른쪽)의 승압 펌프 BPn → 차단 밸브 MFSOV n(TQS 연료차단 레버) → 엔진 연료 조절 · 흐름 계량기
    //   X-FEED — 두 공급 라인을 잇는 밸브(ENG1 이면 BP2 가 1번 라인을) · 주 탱크 → 집합 탱크는 저절로(FT1 ← AFT · FT2 ← FWD)
    //   XFER — FWD ↔ AFT 이송 펌프 · F5 XFER — F5 → AFT · AUX1/2 XFER — EXT AUX → 그쪽 주 탱크(AUX1 → AFT · AUX2 → FWD)
    [[1, -1], [2, 1]].forEach(([n, s]) => _tint(M3_FUC[n], () => {
      const o = ['fu', 'e' + n];
      _box([3.0, s * 0.62, 1.02], [0.2, 0.16, 0.16], 'bp' + n, ['fu']);                                        // 승압 펌프 BPn(집합 탱크 바닥)
      _box([2.72, s * 0.9, 3.3], [0.16, 0.14, 0.16], 'msov' + n, o);                                          // 차단 밸브 MFSOV n
      _pipe([[3.0, s * 0.62, 1.1], [3.0, s * 0.62, 1.45], [2.9, s * 0.86, 1.65], [2.75, s * 0.9, 3.22]], 'fup' + n, o);   // BP → 객실 벽 따라 위로 → MFSOV
      _pipe([[2.72, s * 0.9, 3.38], [2.3, s * 1.1, 3.62], [1.6, s * 1.33, 3.72]], 'fup' + n, o);                // MFSOV → 엔진 연료 조절 · 흐름 계량기
    }));
    _tint(M3_FUC.x, () => {
      _box([3.0, 0, 1.45], [0.18, 0.18, 0.14], 'xfv', ['fu']);                                                   // 교차공급 밸브(X-FEED)
      _pipe([[3.0, -0.62, 1.45], [3.0, 0.62, 1.45]], 'fux', ['fu'], 0.022);
    });
    _tint(M3_FUC.t, () => {
      _box([3.6, 0, 1.05], [0.22, 0.16, 0.14], 'xfp', ['fu']);                                                   // 주 탱크 이송 펌프(XFER — FWD ↔ AFT)
      _pipe([[4.5, 0, 1.0], [3.71, 0, 1.05]], 'fut', ['fu'], 0.024); _pipe([[3.49, 0, 1.05], [1.4, 0, 1.0]], 'fut', ['fu'], 0.024);
      _pipe([[4.4, 0.6, 0.98], [3.8, 0.6, 0.98]], 'fut', ['fu'], 0.022);                                         // FWD → FT2(저절로)
      _pipe([[1.4, -0.6, 0.98], [2.2, -0.6, 0.98]], 'fut', ['fu'], 0.022);                                       // AFT → FT1(저절로)
      _box([0.47, 0.12, 1.0], [0.18, 0.14, 0.14], 'f5p', ['fu']);                                                 // F5 이송 펌프
      _pipe([[0.56, 0.12, 1.0], [1.3, 0.1, 1.0]], 'fut', ['fu'], 0.022);                                         // F5 → AFT
      [[1, -1], [2, 1]].forEach(([n, s]) => {                                                                     // EXT AUX → 주 탱크
        _box([0.3, s * 1.8, 2.82], [0.18, 0.14, 0.14], 'auxp' + n, ['fu']);
        _pipe(n === 1 ? [[0.3, -1.8, 2.75], [0.6, -1.08, 1.5], [1.2, -0.7, 1.2]] : [[0.3, 1.8, 2.75], [0.6, 1.08, 1.5], [1.2, 1.0, 1.42], [4.4, 1.0, 1.42], [4.6, 0.7, 1.25]], 'fua' + n, ['fu'], 0.022);
      });
    });
    // HUMS 장비(기수 전자 장비 칸) · 조종석 콜렉티브
    _box([7.3, 0.35, 1.55], [0.5, 0.35, 0.25], 'dau', ['hm']);
    _cyl([6.3, -0.55, 1.3], [6.0, -0.55, 1.75], 0.04, 'coll', ['af'], 6);
  }
  // 연료 셀 [앞 x, 뒤 x, 왼 y, 오른 y, 아래 z, 위 z](m) — 연료 화면의 칸 자리(가로 100px = 1m · 세로 1px = 1.35cm)를 바닥 아래로 옮긴 어림
  //   급유량 FWD 864 · FT1 400 · FT2 413 · AFT 547 · F5 347 lbs(KUH-1CG 비행교범 — 18-system.js FUEL_CAP · FUEL_FT_FULL)
  const M3_CELL = { FWD: [5.0, 4.14, -0.95, 0.95, 0.95, 1.3], FT1: [4.03, 1.84, -0.95, -0.29, 0.93, 1.34], FT2: [4.11, 1.91, 0.26, 0.94, 0.93, 1.34],
    AFT: [1.80, 0.92, -0.95, 0.95, 0.95, 1.3], F5: [0.89, 0.05, -0.46, 0.46, 0.95, 1.28] };
  const M3_HANG = [-1.0, -2.2, -3.4, -4.6, -5.8, -7.0];   // 꼬리 구동축 행어 1~6(x)

  // ══ 센서 · 장비 — [이름, [x,y,z], 계통들, 판정 열쇠(진동은 가속도계 번호 acc)] ══
  // 처음 쓸 때 만든다 — 80d(MV_ACC_KO)가 읽히지 못해도 이 파일은 읽히게
  let _m3Sens = null;
  const _m3SensAll = () => _m3Sens || (_m3Sens = [
    // 진동 가속도계 24(MV_ACC 차례) — 판정은 그 가속도계의 진동 항목 · 1~8 은 MGB 둘레 · 9 는 오일 냉각 팬
    ...[[-0.45, -0.5, 2.95], [-0.45, 0.5, 2.95], [0.35, -0.42, 2.9], [0.35, 0.42, 2.9], [0.15, -0.62, 2.72], [0, 0.18, 3.18], [0, 0.2, 2.92], [0.15, 0.3, 2.6]]
      .map(([x, y, z], i) => [MV_ACC_KO[i], [2.95 + x * 1.05, y * 0.95, 3.95 + (z - 2.86) * 1.35], ['dt'], { acc: i + 1 }]),
    [MV_ACC_KO[8], [0.9, 0.36, 3.95], ['dt', 'oil'], { acc: 9 }],
    ...M3_HANG.map((x, k) => [MV_ACC_KO[9 + k], [x, 0.2, 3.66], ['dt'], { acc: 10 + k }]),
    [MV_ACC_KO[15], [-7.45, 0.22, 3.66], ['dt'], { acc: 16 }], [MV_ACC_KO[16], [-8.55, 0.0, 4.62], ['dt', 'tr'], { acc: 17 }],
    [MV_ACC_KO[17], [1.3, -1.3, 4.05], ['e1'], { acc: 18 }], [MV_ACC_KO[18], [1.3, 1.3, 4.05], ['e2'], { acc: 19 }],
    [MV_ACC_KO[19], [5.55, -0.45, 1.0], ['mr'], { acc: 20 }], [MV_ACC_KO[20], [5.55, 0.45, 1.0], ['mr'], { acc: 21 }], [MV_ACC_KO[21], [1.35, 0.4, 1.0], ['mr'], { acc: 22 }],
    [MV_ACC_KO[22], [-8.35, 0.12, 4.66], ['tr'], { acc: 23 }], [MV_ACC_KO[23], [-8.78, 0.12, 4.3], ['tr'], { acc: 24 }],
    // 엔진마다 — TOT · NG · NP · 연료 흐름 · 오일 · T1 · P0
    ...[1, 2].flatMap(n => { const y = n === 1 ? -0.95 : 0.95, s = n === 1 ? -1 : 1, j = n - 1, e = 'e' + n;
      return [[`${n}번 TOT 열전대`, [-0.45, y + s * 0.3, 4.15], [e], { k: [`${e}:tgtm`, `${e}:stpk`] }],
        [`${n}번 NG · NP 픽업`, [2.6, y + s * 0.33, 4.15], [e], { k: [`${e}:ngm`, `${e}:acc`, `${e}:rd`, `${e}:st60`] }],
        [`${n}번 연료 흐름 계량기`, [1.6, y + s * 0.38, 3.78], [e, 'fu'], { k: [`${e}:ffr`, 'fu:ffd'] }],
        [`${n}번 오일 압력 · 온도 · 필터`, [0.8, y + s * 0.38, 3.76], [e, 'oil'], { k: [`oil:oil${j}`, `oil:oilt${j}`, 'oil:oilp'], cas: `CAS ${n} ENG OIL P — 20 psi 미만 · 200 psi 초과 · 필터 바이패스 / ${n} ENG OIL T — 150 °C 초과` }],
        [`${n}번 T1 · P0(입구)`, [3.6, y, 4.28], [e, 'sn'], { k: ['sn:sxt1', 'sn:sxp0', `${e}:tgtm`] }]]; }),
    // 오일 — MGB · IGB · TGB · APU(HUMS 자료에는 없는 센서 — 자리와 시뮬레이터 CAS 한계만)
    ['MGB 메인 펌프 압력(MAIN P)', [2.6, -0.3, 3.4], ['oil', 'dt'], { k: [], cas: 'CAS MGB MAIN P — 50 psi 이하(주의)' }],
    ['MGB 비상 펌프 압력(EM P)', [2.6, 0.3, 3.4], ['oil', 'dt'], { k: [], cas: 'CAS MGB EM P — 32 psi 이하(메인 50 이상) · 14.5 psi 이하(메인 50 이하)' }],
    ['MGB 전체 압력(TOT P)', [3.55, 0.15, 4.48], ['oil', 'dt'], { k: [], cas: 'CAS MGB TOT P — 6 psi 이하(경고 · LAND AS SOON AS POSSIBLE)' }],
    ['MGB 오일 온도(MGB TEMP)', [3.45, -0.38, 3.65], ['oil', 'dt'], { k: [], cas: 'CAS MGB TEMP — 128 °C 초과' }],
    ['IGB 오일 온도', [-7.45, -0.24, 3.62], ['oil', 'dt'], { k: [], cas: 'CAS IGB TEMP — −15 °C 미만 · 110 °C 초과' }],
    ['TGB 오일 온도', [-8.55, 0.34, 4.18], ['oil', 'dt', 'tr'], { k: [], cas: 'CAS TGB TEMP — −25 °C 미만 · 94 °C 초과' }],
    ['APU 오일 압력 · 온도', [-0.5, 0.3, 4.2], ['oil'], { k: [], cas: 'APU 자동 정지 — 오일 30 psi 이하 · 163 °C 초과' }],
    // 유압 — HUMS 자료에는 없는 계통(입체의 '💧 유압 계통' 단추로 본다) · 자리와 시뮬레이터 CAS · EIS 한계만
    ...[1, 2].flatMap(n => { const s = n === 1 ? -1 : 1;
      return [[`${n}번 유압 압력(${n} HYD PUMP)`, [2.05, s * 0.36, 4.3], ['hy'], { k: [], cas: `CAS ${n} HYD PUMP — 2,200 psi 미만 · 정상 2,700 ~ 3,200 psi(EIS 빨강 2,200 아래 · 3,600 위) · 주 펌프 20 LPM(AGB)` }],
        [`${n}번 저장조 유량(${n} RSVR LOW)`, [1.55, s * 0.42, 4.55], ['hy'], { k: [], cas: `CAS ${n} RSVR LOW — 1.3 ~ 1.7 ℓ 미만 · LDIS 가 그 계통을 막는다${n === 1 ? '(1번은 휠 브레이크도 없음 — 주기 브레이크로)' : ''}` }]]; }),
    ['유압유 온도(HYD TEMP)', [1.85, 0.42, 3.72], ['hy'], { k: [], cas: 'CAS HYD TEMP — 115 ~ 125 °C 초과 · EIS 빨강 135 °C(120 ~ 135 노랑)' }],
    ['비상 유압 펌프(E-PUMP)', [1.3, -0.2, 4.48], ['hy'], { k: [], cas: 'E-PUMP ON — 공중에서 1번 압력이 2,335 psi 아래로 가기 전에 저절로 · AC-ESS BUS 2 · 12 LPM(조종하는 동안 압력이 처지고 멈추면 2초 안에 돌아옴)' }],
    ['메인로터 서보(1 · 2 M/R ACT)', [3.35, 0, 4.95], ['hy', 'mr'], { k: [], cas: 'CAS 1 · 2 M/R ACT — 1,800 ~ 2,200 psi 미만 또는 밸브 고장 · 경사 30° 제한' }],
    ['꼬리로터 액추에이터(1 · 2 T/R ACT)', [-8.3, 0.3, 4.66], ['hy', 'tr'], { k: [], cas: 'CAS 1 · 2 T/R ACT — 1,800 ~ 2,200 psi 미만 또는 밸브 고장 · 경사 30° 제한' }],
    // 전기 — HUMS 자료에는 없는 계통(입체의 '⚡ 전기 계통' 단추로 본다) · 자리와 시뮬레이터 CAS · EIS 한계(18b-sys-cdu.js ELEC_LIM)만
    ...[1, 2].flatMap(n => { const s = n === 1 ? -1 : 1;
      return [[`${n}번 발전기 · GCU(${n} GEN)`, [3.78, s * 0.32, 3.95], ['el', 'dt'], { k: [], cas: `CAS ${n} GEN — GEN ${n} 스위치 OFF · 발전기 · GCU${n} 고장 · MGB 로 돈다(NR 84% 아래면 둘 다 떨어짐) · 115 V 400 Hz · GCU 떼어 냄: 저전압 100 V · 과전압 125 V 4.5초 · 저주파 336 Hz 4초 · 고주파 475 Hz 2초 · EIS 전류 녹 350 A 이하 · 노랑 520 A 까지 · 전압 녹 108 ~ 118 V` }],
        [`${n}번 TRU(${n} TRU)`, [4.5, s * 0.8, 3.27], ['el'], { k: [], cas: `CAS ${n} TRU — 스위치 OFF · TRU 고장 · EMB${n} 보호 동작 · 28 V DC · EIS 전류 녹 350 A 이하 · 노랑 750 A 까지 · 전압 녹 22 ~ 29 V · 하나가 멎으면 DC BTC 가 닫혀 다른 쪽이 두 버스를` }]]; }),
    ['배터리(BATT)', [7.35, -0.35, 1.75], ['el'], { k: [], cas: 'CAS BATT LOW — 22 V 미만 / BATT TEMP — 71 °C 초과 · EIS 전류 녹 ±80 A · 전압 녹 22 ~ 33 V · 온도 녹 −32 ~ 71 °C · TRU 가 둘 다 없으면 배터리 단독(DC N-ESS 끊음)' }],
    ['AC 버스(ACEMB · AC-BTC)', [4.9, 0, 3.3], ['el'], { k: [], cas: 'AC 1 · 2 Primary · DIC · ESS · N-ESS — 발전기 하나면 AC-BTC 가 닫혀 정상 쪽이 반대 버스까지 · AC-ESS BUS 2 → 비상 유압 펌프' }],
    ['DC 버스(DCEMB · DC BTC)', [4.2, 0, 3.3], ['el'], { k: [], cas: 'DC 1 · 2 Primary · SEC · ESS · N-ESS · BATT BUS — TRU 하나면 DC BTC 가 닫힌다 · APU GEN 만이면 DC N-ESS 끊음' }],
    ['APU 발전기(APU GEN)', [0.05, 0.12, 4.05], ['el'], { k: [], cas: 'APU 가 다 돈 뒤(17초)에 · 주 발전기가 하나라도 붙어 있으면 버스에서 떨어져 대기 · APU GEN 만이면 AC · DC N-ESS 끊음' }],
    ['지상 전원(AC GPU)', [5.3, 1.05, 1.6], ['el'], { k: [], cas: 'CAS EXT PWR(알림) — 땅 위에서만 · 주 발전기가 붙으면 버스에서 떨어진다' }],
    // 공조(ECS) — HUMS 자료에는 없는 계통(입체의 '❄ 공조 계통' 단추) · 자리와 시뮬레이터 · 교범(FLM 5.27 · 3.12.11) 한계만
    ['냉방 압축기', [7.75, 0.05, 1.48], ['ec'], { k: [], cas: 'ECS A/C HI · A/C LOW — 증발기 출구 4 °C 아래면 멈추고 8 °C 에서 다시 · 냉매 2.0 bar 이하면 멈추고 2.5 bar 에서 다시 · 돌면 토크 +0.5 % · 연료 +5 lb/hr' }],
    ['응축기(앞)', [7.95, 0.35, 1.95], ['ec'], { k: [], cas: '냉매의 열을 바깥 공기로 내보낸다(증기 압축 냉방 — FLM 5.27)' }],
    ['증발기 · 냉방장치 주의등', [5.78, -0.6, 3.05], ['ec'], { k: [], cas: '냉방장치 주의등(증발기 앞) — 냉매 부족 · 압력 이상이면 압축기 정지 → ECS 모드 VENT 또는 OFF(FLM 3.12.11) · 1 · 2 GEN 주의면 ECS OFF' }],
    ['ECS 혼합 · 송풍 장치(ECS FAN)', [5.6, 0, 3.25], ['ec'], { k: [], cas: 'ECS FAN — AC-ESS BUS 2 · 모드 A/C HI · A/C LOW · OFF · VENT · HEAT · HEAT TEMP LOW ~ HI · AIR FLOW: A/C CKPT · ALL · CABIN · HEAT/VENT CKPT · ALL' }],
    ...[1, 2].map(n => [`${n}번 엔진 블리드 공기`, [2.3, (n === 1 ? -1 : 1) * 0.95, 3.85], ['ec', 'e' + n], { k: [`e${n}:tgtm`], cas: `AIR SOUR ENG — 엔진 블리드(난방 HEAT · 시동 공기) · 밸브 점검 TGT +3 °C(새는 밸브 +8 °C) · HIT · EPAC 점검은 AIR SOUR · ECS OFF` }]),
    ['APU 블리드 · 공기 공급원 밸브(AIR SOUR)', [1.0, 0, 3.68], ['ec'], { k: [], cas: 'AIR SOUR ENG · OFF · APU — 엔진 블리드 또는 APU 공기 · EMER APU START → AIR SOURCE APU 로 엔진 재시동' }],
    ['바깥 공기 흡입 · 되돌림(AIR SEL)', [5.75, 0.3, 3.5], ['ec'], { k: [], cas: 'AIR SEL EXT AIR — 바깥 공기(VENT) · CABIN AIR — 실내 공기를 되돌려 다시 냉방 · 난방' }],
    // 방 · 제빙 — HUMS 자료에는 없는 계통(입체의 '🧊 방빙 계통' 단추) · 자리와 시뮬레이터 · 교범(FLM 1.8) 한계만
    ...[1, 2].map(n => [`${n}번 엔진 방빙(ENG ANTI ICE NO${n})`, [2.95, (n === 1 ? -1 : 1) * 1.22, 4.28], ['ai', 'e' + n], { k: [], cas: `CAS ${n} ENG A/I ON(알림) · 비행 중 외기 12 °C 아래에서 켠다 · FADEC 자동 차단 외기 15 °C 초과 · T1 13 °C 이상 · AISBV 는 NG 87 % 아래면 저절로 열림 · 최대 가용 토크 −14 %(히터와 함께 −18 %) · TQ 10 % 이하면 완전 방빙 안 됨 · 지상 점검은 60초 안에 OFF` }]),
    ['공기흡입구 히터매트(좌 · 중앙 · 우)', [6.02, 0, 4.25], ['ai', 'sn'], { k: [], cas: 'CAS 1 · 2 INLET A/I — 온도 감지기 3개 중 하나라도 112 °C 이상 · 79 °C 이하로 제어 · 115 V AC(INTK HTR 1 · 2 — AC-ESS BUS 1 · 2) · 엔진 방빙을 켜면 함께' }],
    ['윈드실드 방빙(PLT · CPLT)', [7.75, 0.45, 3.05], ['ai'], { k: [], cas: 'CAS WINDSHIELD LH · RH FAIL — 그쪽 방빙장치 고장 · WSHLD HTR 1 · 2(AC-ESS BUS 1 · 2) · APU GEN 단독에 비상 유압 펌프 · 흡입구 방빙과 함께 2분 넘게 쓰지 않는다' }],
    ['로터 블레이드 제빙(BLADE DEICE)', [4.2, 1.25, 5.62], ['ai', 'mr'], { k: [], cas: 'POWER ON → 4초 뒤 PBIT 15초 → POWER 등 · 75초 식힘 · AUTO: 외기 · LWC 로 가열 · 쉼 시간 — 주로터 1 · 3 → 2 · 4 쌍 차례 · 꼬리로터 네 날개 함께 · 외기 4 °C 넘으면 데우지 않음 · 제빙 뒤 약한 2/REV 10 ~ 30초 · AC-NON ESS(APU GEN 단독은 TEST 만)' }],
    ['꼬리로터 블레이드 제빙', [-8.55, 0.62, 4.95], ['ai', 'tr'], { k: [], cas: '주로터 쌍이 데워질 때 꼬리로터 네 날개를 함께 데운다(BLADE DEICE)' }],
    ['착빙 탐지기 · 강도계(ICE DET)', [6.0, 0.85, 3.22], ['ai'], { k: [], cas: 'CAS ICE DETECD — BLADE DEICE POWER OFF 에서 착빙 감지 · 강도 T 0.25 · L 0.5 · M 1.0 g/m³(그 위 H — 비행 금지) · 착빙은 외기 4 °C 이하 · 보이는 습기 · 6계통이 모두 돌아야 M 까지' }],
    ['와이어 커터 방빙(WIRE CUTTER)', [7.15, 0, 3.7], ['ai'], { k: [], cas: 'CAS WIRE CUTTER — 와이어 커터 결함 · WIRECUTR HTR 1 · 2(AC-ESS BUS 1 · 2)' }],
    ['휠 브레이크(1번 계통)', [0.84, -1.62, 0.62], ['hy', 'af'], { k: [], cas: '1번 계통만 — 1 RSVR LOW 면 휠 브레이크 없음(주기 브레이크로 멈춘다)' }],
    // 로터 · 센서 · 연료 · HUMS · 기체
    ['NR 픽업(MGB)', [3.45, -0.3, 4.2], ['mr', 'sn'], { k: ['sn:sxn1', 'sn:sxn2', 'af:nrsd'] }],
    ['블레이드 트래커', [4.65, 0.55, 3.55], ['mr'], { k: ['mr:mr|4|tk', 'mr:mr|4|lg', 'mr:mr|2|tk'] }],
    ...[['FWD 셀 연료량 탐침', [4.57, 0.45, 1.3], '오른쪽 무리 주 탱크 864 lbs — FT2 로 저절로 · 고수준 98%'],
      ['FT1 셀(왼쪽 집합) — 연료량 · 저연료 · 펌프', [2.95, -0.62, 1.34], '400 lbs(불가용 61) · 승압 펌프 BP1(DC 필수 버스) — 켜면 라인 17 ~ 19 psi · CAS 1 FUEL LOW — 156 ± 10 lbs 미만'],
      ['FT2 셀(오른쪽 집합) — 연료량 · 저연료 · 펌프', [3.0, 0.6, 1.34], '413 lbs(불가용 48) · 승압 펌프 BP2(DC 필수 버스) — 켜면 라인 17 ~ 19 psi · CAS 2 FUEL LOW — 163 ± 10 lbs 미만'],
      ['AFT 셀 연료량 탐침', [1.36, -0.45, 1.3], '왼쪽 무리 주 탱크 547 lbs — FT1 로 저절로 · 고수준 98%'],
      ['F5 셀 연료량 · F5 이송 펌프', [0.47, 0, 1.28], '347 lbs · F5 XFER → AFT 840 lbs/h — AUTO: 비행 중 AFT 90% 아래면 돌아 98% 에서 멈춘다 · DC N-ESS'],
      ['EXT AUX1(왼쪽 바깥 보조탱크)', [0.3, -1.8, 3.1], '압력식 576 · 중력식 595 lbs(불가용 16) · AUX1 XFER → 왼쪽 주 탱크 600 lbs/h — AUTO: 100 lbs 비면 · DC N-ESS'],
      ['EXT AUX2(오른쪽 바깥 보조탱크)', [0.3, 1.8, 3.1], '압력식 576 · 중력식 595 lbs(불가용 16) · AUX2 XFER → 오른쪽 주 탱크 600 lbs/h — AUTO: 100 lbs 비면 · DC N-ESS']].map(([n, p, cas]) => [n, p, ['fu'], { k: ['fu:fqd'], cas }]),
    ...[1, 2].map(n => { const s = n === 1 ? -1 : 1;
      return [`${n}번 공급 라인 압력 · 차단 밸브(${n} F/L PRES · MFSOV ${n})`, [2.72, s * 0.9, 3.48], ['fu', 'e' + n], { k: [`e${n}:ffr`], cas: `CAS ${n} F/L PRES — 공급 라인 5 ± 0.5 psi 미만 · 승압 펌프 17 ~ 19 psi · 펌프 없이 엔진이 빨아들이면 4 psi · TQS 연료차단 레버 CLOSE 면 0(Fuel 화면 MFSOV ${n} CLOSE)` }]; }),
    ['교차공급 밸브(X-FEED)', [3.0, 0, 1.6], ['fu'], { k: ['fu:ffd'], cas: 'X-FEED ENG1 — BP2 가 1번 라인을 · ENG2 — BP1 이 2번 라인을(약 5초 뒤 압력이 선다) · Fuel 화면 점선 · FUEL XFEED(녹)' }],
    ['주 탱크 이송 펌프(XFER)', [3.6, 0, 1.2], ['fu'], { k: ['fu:fqd'], cas: 'XFER 1,000 lbs/h — LH: FWD → AFT · RH: AFT → FWD · AUTO: 비행 중 기내 400 ~ 2,000 lbs 에서 좌우 차 100 lbs 넘으면 · CAS FUEL IMBALANCE — 300 lbs(1,800 아래 150) 넘게 30초' }],
    ['피토 · 정압(기수)', [8.55, 0.62, 2.2], ['sn', 'ai'], { k: [], cas: 'PITOT HEAT OFF · AUTO · ON — AUTO 지상 50 % · 공중 100 % · CAS PITOT HEAT — 히터 1 · 2 중 하나 고장(스위치 OFF 도) · PITOT HTR 1 · 2(AC-ESS BUS)' }], ['전파 고도계 안테나', [4.0, 0, 0.86], ['sn'], { k: ['sn:sxrs'] }], ['GPS 안테나', [-3.5, 0, 3.48], ['sn'], { k: ['sn:sxrs'] }],
    ['HUMS 장비(DAU)', [7.3, 0.35, 1.72], ['hm'], { k: ['hm:hfne', 'hm:hfna'] }],
    ['착륙 장치(착지 강하율)', [0.84, 1.7, 0.95], ['af'], { k: ['af:hlmx'] }], ['콜렉티브(리깅 · 필요 동력)', [6.0, -0.55, 1.8], ['af'], { k: ['af:pwco', 'af:pwhv', 'af:pwcr'] }],
  ]);
  // 부위 → 판정에 쓰는 센서(부위 색 = 그 센서들 가운데 가장 나쁨 · 없으면 계통 색)
  //   (연료 셀 · 보조탱크는 연료 계통 판정 색)
  const M3_PART_ACC = { mgb: [1, 2, 3, 4, 5, 6, 7, 8], cooler: [9], igb: [16], tgb: [17], tgbc: [17], nac1: [18], nac2: [19], mrb: [20, 21, 22], hub: [20, 21, 22], trb: [23, 24], trh: [23, 24], h1: [10], h2: [11], h3: [12], h4: [13], h5: [14], h6: [15], eng1: [18], eng2: [19] };

  // HUMS 카드가 없는 계통(입체에서만 본다) — 키: [아이콘, 이름]
  const M3_XSYS = { hy: ['💧', '유압'], el: ['⚡', '전기'], ec: ['❄', '공조'], ai: ['🧊', '방빙'] };
  // 배관 · 배선을 제 색으로 칠하는 계통 — 색 풀이 [[색, 글] …](연료는 HUMS 카드가 있는 계통 — 셀은 판정 색 · 배관만 제 색)
  const M3_LEG = {
    hy: [[M3_HYC[1], '1번'], [M3_HYC[2], '2번'], [M3_HYC.e, '비상 펌프'], [M3_HYC.b, '두 계통 함께(MRA · TRA)']],
    el: [[M3_ELC.ac, 'AC 115 V(발전기 · AC 버스)'], [M3_ELC.dc, 'DC 28 V(TRU · DC 버스)'], [M3_ELC.bt, '배터리'], [M3_ELC.x, 'APU GEN · 지상 전원']],
    ec: [[M3_ECC.b, '블리드 공기(난방 · AIR SOUR)'], [M3_ECC.r, '냉매(압축기 · 응축기 · 증발기)'], [M3_ECC.a, '조화 공기 덕트 · 송풍구'], [M3_ECC.o, '바깥 공기 · 되돌림(AIR SEL)']],
    ai: [[M3_AIC.b, '엔진 방빙(블리드 · AISBV)'], [M3_AIC.h, '전기 히터(흡입구 · 윈드실드 · 피토 · 와이어 커터)'], [M3_AIC.d, '로터 블레이드 제빙'], [M3_AIC.c, '착빙 탐지기']],
    fu: [[M3_FUC[1], '1번 엔진 공급(BP1 · MFSOV 1)'], [M3_FUC[2], '2번 엔진 공급(BP2 · MFSOV 2)'], [M3_FUC.x, '교차공급(X-FEED)'], [M3_FUC.t, '이송(XFER · F5 · AUX)']],
  };

  // ══ 판정 — 센서마다 가장 나쁜 지표 ══
  function _sensEval(S, rows) {
    const bySys = Object.fromEntries(S.map(s => [s.k, s])), byKey = {};
    S.forEach(s => s.ms.forEach(m => { byKey[`${s.k}:${m.k}`] = m; }));
    const accOf = {}, lastVib = k => { for (let i = rows.length - 1; i >= 0; i--) { const r = rows[i]; if (r.vib && Number.isFinite(mxVib(r)[k])) return r.vib; } return null; };
    S.forEach(s => s.ms.forEach(m => { if (m.k === 'bb') { const a = s.k === 'e1' ? 18 : 19; (accOf[a] || (accOf[a] = [])).push(m); return; }   // 엔진 진동 BB → 가속도계 18 · 19
      if (!/^(mr|tr|cp|en)\|/.test(m.k)) return; const V = lastVib(m.k); if (!V) return; const a = _mvAcc(V, m.k); (accOf[a] || (accOf[a] = [])).push(m); }));
    const worst = ms => ms.slice().sort((a, b) => (MX_LV[b.e.lv][3] - MX_LV[a.e.lv][3]) || ((Math.abs(b.e.z) || 0) - (Math.abs(a.e.z) || 0)));
    return _m3SensAll().map(([n, p, sys, o], i) => {
      const ms = worst(o.acc ? accOf[o.acc] || [] : (o.k || []).map(k => byKey[k]).filter(Boolean));
      const lv = ms.length ? ms[0].e.lv : '';
      return { i, n, p, sys, acc: o.acc || 0, cas: o.cas || '', ms, lv, sysLv: sys.map(k => (bySys[k] ? bySys[k].lv : '')) };
    });
  }

  // ══ 투영 ══
  function _proj(W, H, d) {
    const cy = Math.cos(_m3.yaw), sy = Math.sin(_m3.yaw), cp = Math.cos(_m3.pitch), sp = Math.sin(_m3.pitch), D = 34, s = Math.min(W, H * 1.9) / 21 * _m3.zoom;
    return ([x, y, z]) => { x -= M3_C[0]; y -= M3_C[1]; z -= M3_C[2];
      const xr = x * cy - y * sy, yr = x * sy + y * cy, dep = yr * cp - z * sp, v = z * cp + yr * sp, f = D / (D + dep);
      return [W / 2 + xr * f * s, H * 0.5 - v * f * s, dep, f]; };
  }
  const _L = _n([0.35, -0.45, 0.82]);
  const _rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const _rgbA = (c, k, a) => `rgba(${c.map(v => Math.round(Math.min(255, v * 255 * k))).join(',')},${a})`;
  const _shade = (h, k, a) => { const c = _rgb(h).map(v => Math.round(Math.min(255, v * k))); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };

  function _draw(cv) {
    const fit = canvasFit(cv, { k: _mt.fz }); if (!fit) return;
    _build();
    const { W, H, d } = fit, g = cv.getContext('2d'), P = _proj(W, H, d), focus = _m3.focus, S = _m3.S || [], SE = _m3.SE || [];
    g.clearRect(0, 0, W, H);
    const sysLv = Object.fromEntries(S.map(s => [s.k, s.lv])), on = f => !focus || f.sys.some(k => focus.includes(k));
    const partLv = {}; SE.forEach(s => { if (!s.acc) return; Object.entries(M3_PART_ACC).forEach(([pt, A]) => { if (A.includes(s.acc) && MX_LV[s.lv][3] > MX_LV[partLv[pt] || ''][3]) partLv[pt] = s.lv; }); });
    // 땅 격자
    g.strokeStyle = 'rgba(94,200,255,.07)'; g.lineWidth = d;
    for (let k = -12; k <= 12; k += 2) { const a = P([k, -6, 0]), b = P([k, 6, 0]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    for (let k = -6; k <= 6; k += 2) { const a = P([-12, k, 0]), b = P([12, k, 0]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    // 면 — 먼 것부터 · 시뮬레이터 모형 겉면은 뒤쪽 면을 빼고(속이 비쳐 보이게) 제 도색으로 · 고른 계통의 부위는 판정 색
    const cy = Math.cos(_m3.yaw), sy = Math.sin(_m3.yaw), cp = Math.cos(_m3.pitch), sp = Math.sin(_m3.pitch), vd = [sy * cp, cy * cp, -sp];
    const F = []; _face.forEach(f => { if (f.nm && f.kind === 'shell' && _dot(f.nm, vd) > 0.02) return; const Q = f.P.map(P); F.push({ f, Q, dep: (Q[0][2] + Q[1][2] + Q[2][2]) / 3 }); });
    F.sort((a, b) => b.dep - a.dep);
    F.forEach(({ f, Q }) => {
      const nrm = f.nm || _n(_x([0, 1, 2].map(j => f.P[1][j] - f.P[0][j]), [0, 1, 2].map(j => f.P[2][j] - f.P[0][j]))), ld = _dot(nrm, _L), lit = f.nm ? 0.5 + 0.5 * Math.max(0, ld) : 0.55 + 0.45 * Math.abs(ld);
      const hi = on(f) && (focus || f.kind !== 'shell') && !(f.hc && !focus), lv = partLv[f.part] || (f.sys.map(k => sysLv[k] || '').sort((a, b) => MX_LV[b][3] - MX_LV[a][3])[0] || ''), col = (f.hc && focus && f.sys.some(k => M3_LEG[k] && focus.includes(k))) ? f.hc : MX_LV[lv][2];
      let fill, stroke = null;
      if (f.kind === 'shell') {
        if (focus && on(f)) { fill = _shade(col, lit, f.part === 'body' ? 0.16 : 0.42); stroke = f.nm ? null : _shade(col, 1, 0.5); }
        else fill = f.c ? _rgbA(f.c, lit, focus ? 0.13 : 0.4) : `rgba(120,170,210,${0.05 + 0.05 * lit})`;
      } else if (f.kind === 'pipe') { fill = hi ? _shade(col, lit * 1.1, 0.95) : 'rgba(150,130,90,.3)'; }
      else if (hi) { fill = _shade(col, lit * 0.95, f.kind === 'blade' ? 0.6 : f.part.startsWith('cell') ? 0.32 : 0.9); stroke = f.nm ? null : _shade(col, 1.25, 0.9); }
      else if (f.c) fill = _rgbA(f.c, lit, focus ? 0.22 : 0.75);
      else { fill = `rgba(70,90,108,${0.18 * lit + 0.06})`; stroke = 'rgba(120,150,175,.22)'; }
      g.beginPath(); Q.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath();
      g.fillStyle = fill; g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 0.7 * d; g.stroke(); }
    });
    // 센서 — 가까운 것이 위
    const vis = SE.filter(s => _m3.ctx !== 'ra' || s.acc).map(s => ({ s, q: P(s.p) })).sort((a, b) => b.q[2] - a.q[2]);
    _m3.hit = []; const lab = [];
    vis.forEach(({ s, q }) => {
      const act = !focus || s.sys.some(k => focus.includes(k)), sel = _m3.hov === s.i, col = MX_LV[s.lv][2], r = (act ? 5.5 : 3) * d * (sel ? 1.4 : 1);
      if (act) { g.fillStyle = _shade(col, 1, 0.22); g.beginPath(); g.arc(q[0], q[1], r * 2.1, 0, 7); g.fill(); }
      g.fillStyle = act ? col : 'rgba(140,160,180,.35)'; g.strokeStyle = act ? '#0a1016' : 'transparent'; g.lineWidth = 1.5 * d;
      g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.fill(); g.stroke();
      if (act && (focus || sel)) lab.push({ s, q, sel, bad: MX_LV[s.lv][3] >= 2 });
      if (act) _m3.hit.push({ s, x: q[0] / d, y: q[1] / d });
    });
    // 이름표 — 고른 것 · 걸린 것부터 · 겹치지 않는 자리(오른쪽 · 왼쪽 · 위 · 아래)에만 · 많으면 나머지는 번호만
    const many = lab.length > 10, box = [];
    lab.sort((a, b) => (b.sel - a.sel) || (b.bad - a.bad)).forEach(({ s, q, sel, bad }) => {
      const t = !many || sel || bad || !s.acc ? (s.acc ? `${s.acc} ` : '') + s.n : String(s.acc);
      g.font = `${(sel ? 12 : 10.5) * d}px sans-serif`; const w = g.measureText(t).width + 8 * d, h = 15 * d;
      const at = [[q[0] + 9 * d, q[1] - h / 2], [q[0] - 9 * d - w, q[1] - h / 2], [q[0] - w / 2, q[1] - 11 * d - h], [q[0] - w / 2, q[1] + 11 * d]]
        .find(([x, y]) => !box.some(b => x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1]));
      if (!at) return; box.push([at[0], at[1], w, h]);
      g.fillStyle = 'rgba(7,12,17,.8)'; g.fillRect(at[0], at[1], w, h);
      g.fillStyle = sel ? '#fff' : bad ? MX_LV[s.lv][2] : '#cfe6f5'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(t, at[0] + 4 * d, at[1] + h / 2);
    });
    g.fillStyle = 'rgba(143,166,182,.8)'; g.font = `${10 * d}px sans-serif`; g.textAlign = 'left'; g.textBaseline = 'bottom';
    g.fillText('끌어서 돌리기 · 휠로 확대 · 점을 누르면 그 센서', 8 * d, H - 6 * d);
  }

  // ══ 화면 ══
  //   ctx 'hl' — 🏥(고른 계통 _mx.sys) · 'ra' — 🌀 구동계 지도(진동 센서만)
  function mt3dHtml(ctx, S, rows, sys) {
    _m3.ctx = ctx; _m3.S = S; _m3.rows = rows; _m3.SE = _sensEval(S, rows);
    _m3.focus = ctx === 'ra' ? ['dt', 'mr', 'tr', 'e1', 'e2'] : sys ? [sys] : null;
    const fk = ctx + ':' + (sys || '');
    if (_m3.fk !== fk) {   // 계통이 바뀌면 그 센서들 가운데로 다가간다(엔진 · 센서처럼 작은 계통은 크게)
      _m3.fk = fk; const P = _m3.SE.filter(s => _m3.focus && ctx === 'hl' && s.sys.includes(sys)).map(s => s.p);
      // 가운데는 센서가 몰린 곳(축마다 가운데값) · 크기는 70% 센서가 들어오게(멀리 떨어진 몇 개는 ⤢ 로 본다)
      if (P.length) { const c = [0, 1, 2].map(j => _mtMed(P.map(p => p[j]))), D = P.map(p => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])).sort((a, b) => a - b),
        ext = Math.max(1, D[Math.min(D.length - 1, Math.floor(D.length * 0.7))]);
        M3_C = c; _m3.zoom = clamp(4.5 / ext, 1, 2.6); } else { M3_C = M3_C0; _m3.zoom = 1; }
    }
    const cur = S.find(s => s.k === sys) || (M3_XSYS[sys] && { ic: M3_XSYS[sys][0], n: M3_XSYS[sys][1] }), list = _m3.SE.filter(s => (ctx !== 'ra' || s.acc) && (!_m3.focus || s.sys.some(k => _m3.focus.includes(k))))
      .sort((a, b) => (MX_LV[b.lv][3] - MX_LV[a.lv][3]) || a.i - b.i);
    const hov = _m3.SE[_m3.hov];
    const vb = Object.keys(M3_VIEW).map(k => `<button type="button" class="mt-btn" data-mt="${ctx}:v3:${k}">${{ iso: '입체', side: '옆', top: '위', front: '앞', rear: '뒤' }[k]}</button>`).join('') +
      `<button type="button" class="mt-btn" data-mt="${ctx}:v3:z+">＋</button><button type="button" class="mt-btn" data-mt="${ctx}:v3:all" title="기체 전체가 보이게">⤢</button><button type="button" class="mt-btn" data-mt="${ctx}:v3:z-">－</button>`;
    const xb = ctx === 'hl' ? Object.entries(M3_XSYS).map(([k, [ic, n]]) => `<button type="button" class="mt-btn${sys === k ? ' on' : ''}" data-mt="hl:v3:sys-${k}" title="HUMS 자료에는 없는 계통 — ${k === 'el' ? '배선' : k === 'ec' ? '덕트 · 배관' : k === 'ai' ? '배관 · 히터' : '배관'} · 장비 · 센서 자리">${ic} ${n} 계통</button>`).join('') : '';
    const title = ctx === 'ra' ? '🚁 입체 — 진동 센서(가속도계) 자리' : `🚁 입체 기체 — ${cur ? `${cur.ic} ${escHtml(cur.n)} 부위 · 센서` : '모든 계통(카드를 고르면 그 계통만 밝힘)'}`;
    return `<div class="mt-card wide"><h3>${title}</h3><div class="m3-wrap"><canvas id="mt-3d-${ctx}" aria-label="입체 기체 — 계통 부위 · 센서 자리"></canvas>
      <div class="m3-side"><div class="m3-v">${vb}</div>${xb ? `<div class="m3-v">${xb}</div>` : ''}${M3_LEG[sys] ? `<div class="mt-note">${M3_LEG[sys].map(([c, t]) => `<span style="color:${c}">━</span> ${t}`).join(' · ')}</div>` : ''}
        <div class="m3-info" id="mt-3d-info-${ctx}" style="border-left-color:${hov ? MX_LV[hov.lv][2] : '#4a5a68'}">${hov ? _infoHtml(hov) : '<span class="mt-dim">센서를 누르거나 목록에서 고르면 판정 · 근거가 나옵니다.</span>'}</div>
        <div class="m3-list">${list.map(s => `<button type="button" class="${_m3.hov === s.i ? 'on' : ''}" data-mt="${ctx}:s3:${s.i}"><i style="background:${MX_LV[s.lv][2]}"></i><span>${s.acc ? `<b>${s.acc}</b> ` : ''}${escHtml(s.n)}</span><em>${MX_LV[s.lv][0]}</em></button>`).join('')}</div>
        <div class="mt-note">${['exc', 'cau', 'wat', 'ok', ''].map(k => `${MX_LV[k][0]} ${MX_LV[k][1].split(' — ')[0]}`).join(' · ')} — 부위 색은 그 부위 센서 · 계통 판정. 모양 · 자리는 어림입니다(실제 장착 위치는 정비 교범 · HUMS 설치 도면).</div></div></div></div>`;
  }
  function _infoHtml(s) {
    const sn = s.sys.map(k => (_m3.S.find(x => x.k === k) || {}).n).filter(Boolean).join(' · ');
    return `<b>${s.acc ? `가속도계 ${s.acc} — ` : ''}${escHtml(s.n)}</b> <span class="mt-dim">${escHtml(sn)}</span><br>${s.ms.length ? s.ms.slice(0, 3).map(m => `${MX_LV[m.e.lv][0]} ${escHtml(m.n)} ${mxF(m.e.last)}${m.u || ''}${m.e.why ? ` · ${escHtml(m.e.why)}` : ''}`).join('<br>') : '<span class="mt-dim">이 센서로 판정한 지표가 없습니다(HUMS 자료 없음)</span>'}${s.cas ? `<br><span class="mt-dim">${escHtml(s.cas)}</span>` : ''}`;
  }
  function mt3dDraw(ctx) {
    const cv = document.getElementById('mt-3d-' + ctx); if (!cv) return;
    if (!cv._m3) {
      cv._m3 = true; let drag = null;
      cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, m: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (er) { _swallow(er); } });
      cv.addEventListener('pointermove', e => {
        if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
          _m3.yaw -= dx * 0.01; _m3.pitch = clamp(_m3.pitch + dy * 0.01, -0.2, Math.PI / 2 - 0.001); _drawSoon(cv); return; }
        const h = _hit(cv, e); if (h !== _m3.hov && h != null) { cv.title = _m3.SE[h].n; } });
      cv.addEventListener('pointerup', e => { const m = drag ? drag.m : 99; drag = null; if (m < 5) { const h = _hit(cv, e); if (h != null) _pick(ctx, h); } });
      cv.addEventListener('wheel', e => { e.preventDefault(); _m3.zoom = clamp(_m3.zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12), 0.5, 4); _drawSoon(cv); }, { passive: false });
    }
    _draw(cv);
  }
  // 끌기 · 휠 — 한 박자에 한 번만 그린다(시뮬레이터 모형은 삼각형이 많다)
  function _drawSoon(cv) { if (cv._m3raf) return; cv._m3raf = requestAnimationFrame(() => { cv._m3raf = 0; _draw(cv); }); }
  function _hit(cv, e) {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, bd = 12;
    (_m3.hit || []).forEach(h => { const dd = Math.hypot(h.x - x, h.y - y); if (dd < bd) { bd = dd; best = h.s.i; } });
    return best;
  }
  // 센서 고르기 — 🏥 이면 그 계통으로(계통을 바꾸면 다시 그린다) · 같은 계통이면 정보만
  function _pick(ctx, i) {
    const s = _m3.SE[i]; if (!s) return; _m3.hov = i;
    if (ctx === 'hl' && !(s.sys.includes(_mx_sys()))) { mtHlPick(s.sys[0]); return; }
    const el = document.getElementById('mt-3d-info-' + ctx); if (el) { el.innerHTML = _infoHtml(s); el.style.borderLeftColor = MX_LV[s.lv][2]; }
    document.querySelectorAll(`#mt-body [data-mt^="${ctx}:s3:"]`).forEach(b => b.classList.toggle('on', b.dataset.mt === `${ctx}:s3:${i}`));
    const cv = document.getElementById('mt-3d-' + ctx); if (cv) _draw(cv);
  }
  const _mx_sys = () => mtHlSys();
  // 누름 — 80m(hl:…) · 80o(ra:…)가 넘긴다: v3:보기 · s3:센서 번호
  function mt3dClick(ctx, a, x) {
    if (a === 'v3') {
      if (x === 'z+') _m3.zoom = clamp(_m3.zoom * 1.25, 0.5, 4); else if (x === 'z-') _m3.zoom = clamp(_m3.zoom / 1.25, 0.5, 4);
      else if (M3_VIEW[x]) [_m3.yaw, _m3.pitch] = M3_VIEW[x];
      else if (x === 'all') { M3_C = M3_C0; _m3.zoom = 1; }
      else if (x.startsWith('sys-') && ctx === 'hl') { const k = x.slice(4); mtHlPick(_mx_sys() === k ? '' : k); return; }   // 💧 유압 등 — 다시 누르면 모든 계통
      const cv = document.getElementById('mt-3d-' + ctx); if (cv) _draw(cv);
    } else if (a === 's3') _pick(ctx, +x);
  }
  Object.assign(self, { mt3dHtml, mt3dDraw, mt3dClick });   // 내놓는 이름 — 80m(🏥) · 80o(🌀 구동계 지도)
})();
