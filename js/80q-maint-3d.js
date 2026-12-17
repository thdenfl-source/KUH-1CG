'use strict';
// 🔧 정비 — 🚁 입체 기체(분석 강화) — 흰수리 기체를 입체(끌어 돌리기 · 휠 확대)로 그리고, 고른 계통의 부위 · 센서 · 장비를 판정 색으로 밝힌다.
//   🏥 기체 건강: 계통 카드를 고르면 그 계통의 부위(엔진 · MGB · 축 · 로터 · 탱크 …)와 센서(진동 가속도계 24개 · TOT · NG · 오일 · T1 · P0 · 연료량 · 전파 고도 …)가 밝아진다.
//     고르지 않으면 모든 계통을 저마다의 판정 색으로 · 센서를 누르면 그 계통으로 간다.
//   🌀 로터 · 구동계: 구동계 지도 위에 진동 센서만 입체로.
//   모양 · 자리는 그림을 위한 어림(실기 치수 · 장착 위치는 정비 교범 · HUMS 설치 도면을 따른다).
//   좌표(m) — x 앞(기수 +) · y 오른쪽 · z 위 · 원점은 메인 로터 축 아래 땅.

(() => {   // 관리 10 — 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const _m3 = { yaw: -0.65, pitch: 0.38, zoom: 1, S: null, rows: null, hov: null, focus: null, ctx: 'hl' };
  const M3_VIEW = { iso: [-0.65, 0.38], side: [0, 0.02], top: [0, Math.PI / 2 - 0.001], front: [-Math.PI / 2, 0.08], rear: [Math.PI / 2, 0.15] };
  const M3_C0 = [-1.6, 0, 2.3];   // 돌리는 가운데(모두 볼 때) — 계통을 고르면 그 센서들 가운데로 다가간다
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
  const _face = [];   // { P: [[x,y,z]…], part, sys:[…], kind }
  function _add(P, part, sys, kind = 'solid') { _face.push({ P, part, sys, kind }); }
  function _loft(S, part, sys, n = 14, kind = 'shell') {   // 단면 [x, 반폭, 아래 z, 위 z, (가운데 y)]
    const ring = ([x, w, zb, zt, yc = 0]) => [...Array(n).keys()].map(k => { const a = k / n * 2 * Math.PI, s = Math.sin(a), c = Math.cos(a);
      return [x, yc + w * Math.sign(s) * Math.abs(s) ** 0.65, (zb + zt) / 2 + (zt - zb) / 2 * Math.sign(c) * Math.abs(c) ** 0.65]; });
    const R = S.map(ring);
    for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; _add([R[i][k], R[i][k2], R[i + 1][k2], R[i + 1][k]], part, sys, kind); }
    _add(R[0].slice().reverse(), part, sys, kind); _add(R[R.length - 1], part, sys, kind);
  }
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
  function _blade(c, ang, r0, r1, w, plane, part, sys) {   // plane 'h' — 수평(주로터) · 'v' — x-z 면(꼬리로터)
    const p = (r, s) => { const ca = Math.cos(ang), sa = Math.sin(ang);
      return plane === 'h' ? [c[0] + r * ca - s * sa, c[1] + r * sa + s * ca, c[2]] : [c[0] + r * ca - s * sa, c[1], c[2] + r * sa + s * ca]; };
    _add([p(r0, -w), p(r1, -w * 0.8), p(r1, w * 0.8), p(r0, w)], part, sys, 'blade');
  }
  const _x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const _n = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
  let _built = false;
  function _build() {
    if (_built) return; _built = true;
    // 동체 · 꼬리 붐(투명 껍데기)
    _loft([[6.25, 0.08, 1.35, 1.55], [5.9, 0.55, 0.95, 1.95], [5.0, 0.95, 0.7, 2.25], [3.6, 1.25, 0.6, 2.45], [2.0, 1.35, 0.58, 2.58], [0, 1.38, 0.58, 2.62], [-1.8, 1.32, 0.65, 2.62],
      [-3.0, 1.0, 1.05, 2.58], [-3.9, 0.5, 1.75, 2.5], [-4.6, 0.36, 2.0, 2.48], [-8.3, 0.24, 2.3, 2.62], [-8.9, 0.18, 2.4, 2.75]], 'body', ['af']);
    _loft([[1.3, 0.95, 2.55, 2.95], [0.6, 1.1, 2.55, 3.35], [-1.6, 1.05, 2.55, 3.3], [-2.6, 0.6, 2.5, 2.95]], 'cowl', ['af'], 12);   // 엔진 · MGB 덮개
    // 꼬리 날개 · 수평 안정판
    _add([[-8.3, 0, 2.55], [-9.05, 0, 2.6], [-9.55, 0, 4.45], [-9.15, 0, 4.45]], 'fin', ['af'], 'shell');
    _box([-8.05, 0, 2.55], [0.7, 3.0, 0.06], 'stab', ['af'], 'shell');
    // 착륙 장치
    _cyl([4.3, -0.18, 0.28], [4.3, 0.18, 0.28], 0.26, 'gearN', ['af'], 10); _cyl([4.3, 0, 0.5], [4.3, 0, 0.75], 0.06, 'gearN', ['af'], 6);
    [-1, 1].forEach(s => { _cyl([-1.3, s * 1.45, 0.34], [-1.3, s * 1.75, 0.34], 0.33, 'gearM', ['af'], 10); _cyl([-1.3, s * 1.45, 0.34], [-1.3, s * 1.1, 0.72], 0.06, 'gearM', ['af'], 6); });
    // 엔진 1(왼쪽 · y −) · 2(오른쪽)
    [[1, -0.55], [2, 0.55]].forEach(([n, y]) => {
      _cyl([1.05, y, 2.98], [-1.55, y, 2.98], 0.33, 'eng' + n, ['e' + n], 12); _cyl([-1.55, y, 2.98], [-2.1, y * 1.6, 3.05], 0.2, 'exh' + n, ['e' + n], 8);
      _cyl([1.05, y, 2.98], [1.35, y, 2.98], 0.22, 'inl' + n, ['e' + n, 'sn'], 8);
    });
    // MGB · 마스트 · 허브 · 블레이드 5 · 오일 냉각기
    _box([0, 0, 2.86], [1.15, 0.95, 0.55], 'mgb', ['dt', 'oil']);
    _cyl([0, 0, 3.1], [0, 0, 3.95], 0.13, 'mast', ['mr', 'dt'], 8); _box([0, 0, 4.02], [0.75, 0.75, 0.22], 'hub', ['mr']);
    for (let k = 0; k < 5; k++) _blade([0, 0, 4.05], k / 5 * 2 * Math.PI + 0.3, 0.35, 7.25, 0.28, 'h', 'mrb', ['mr']);
    _box([-1.25, 0, 2.95], [0.45, 0.7, 0.4], 'cooler', ['oil', 'dt']);
    // 꼬리 구동축 · 행어 1~6 · IGB · 꼬리 기어박스 · 꼬리로터(왼쪽 · 4날)
    _cyl([-0.65, 0, 2.78], [-8.45, 0, 2.74], 0.06, 'tds', ['dt'], 6);
    for (let k = 1; k <= 6; k++) _box([-2.0 - (k - 1) * 1.2, 0, 2.72], [0.18, 0.3, 0.14], 'h' + k, ['dt']);
    _box([-8.55, 0, 2.75], [0.36, 0.34, 0.3], 'igb', ['dt']);
    _cyl([-8.6, 0, 2.85], [-9.3, -0.12, 4.0], 0.055, 'tds2', ['dt'], 6);
    _box([-9.35, -0.2, 4.08], [0.4, 0.34, 0.32], 'tgb', ['dt', 'tr']);
    _cyl([-9.35, -0.35, 4.08], [-9.35, -0.62, 4.08], 0.09, 'trh', ['tr'], 8);
    for (let k = 0; k < 4; k++) _blade([-9.35, -0.62, 4.08], k / 4 * 2 * Math.PI + 0.4, 0.12, 1.5, 0.12, 'v', 'trb', ['tr']);
    // 연료 탱크(바닥 아래) · HUMS 장비(기수 전자 장비 칸) · 조종석 콜렉티브
    _box([0.1, 0, 0.78], [3.0, 2.2, 0.32], 'tank', ['fu']);
    _box([4.7, 0.35, 1.25], [0.5, 0.35, 0.25], 'dau', ['hm']);
    _cyl([3.7, -0.55, 0.95], [3.4, -0.55, 1.35], 0.04, 'coll', ['af'], 6);
  }

  // ══ 센서 · 장비 — [이름, [x,y,z], 계통들, 판정 열쇠(진동은 가속도계 번호 acc)] ══
  // 처음 쓸 때 만든다 — 80d(MV_ACC_KO)가 읽히지 못해도 이 파일은 읽히게
  let _m3Sens = null;
  const _m3SensAll = () => _m3Sens || (_m3Sens = [
    // 진동 가속도계 24(MV_ACC 차례) — 판정은 그 가속도계의 진동 항목
    ...[[-0.45, -0.5, 2.95], [-0.45, 0.5, 2.95], [0.35, -0.42, 2.9], [0.35, 0.42, 2.9], [0.15, -0.62, 2.72], [0, 0.18, 3.18], [0, 0.2, 2.92], [0.15, 0.3, 2.6], [-1.25, 0.38, 2.98]]
      .map((p, i) => [MV_ACC_KO[i], p, i === 8 ? ['dt', 'oil'] : ['dt'], { acc: i + 1 }]),
    ...[1, 2, 3, 4, 5, 6].map(k => [MV_ACC_KO[8 + k], [-2.0 - (k - 1) * 1.2, 0.2, 2.8], ['dt'], { acc: 9 + k }]),
    [MV_ACC_KO[15], [-8.55, 0.22, 2.84], ['dt'], { acc: 16 }], [MV_ACC_KO[16], [-9.35, 0.0, 4.2], ['dt', 'tr'], { acc: 17 }],
    [MV_ACC_KO[17], [-0.4, -0.9, 3.05], ['e1'], { acc: 18 }], [MV_ACC_KO[18], [-0.4, 0.9, 3.05], ['e2'], { acc: 19 }],
    [MV_ACC_KO[19], [2.6, -0.45, 0.68], ['mr'], { acc: 20 }], [MV_ACC_KO[20], [2.6, 0.45, 0.68], ['mr'], { acc: 21 }], [MV_ACC_KO[21], [-1.6, 0.4, 0.7], ['mr'], { acc: 22 }],
    [MV_ACC_KO[22], [-9.15, -0.05, 4.32], ['tr'], { acc: 23 }], [MV_ACC_KO[23], [-9.55, -0.05, 4.05], ['tr'], { acc: 24 }],
    // 엔진마다 — TOT · NG · NP · 연료 흐름 · 오일 · T1 · P0
    ...[1, 2].flatMap(n => { const y = n === 1 ? -0.55 : 0.55, s = n === 1 ? -1 : 1, j = n - 1, e = 'e' + n;
      return [[`${n}번 TOT 열전대`, [-1.2, y + s * 0.3, 3.15], [e], { k: [`${e}:tgtm`, `${e}:stpk`] }],
        [`${n}번 NG · NP 픽업`, [0.55, y + s * 0.32, 3.12], [e], { k: [`${e}:ngm`, `${e}:acc`, `${e}:rd`, `${e}:st60`] }],
        [`${n}번 연료 흐름 계량기`, [0.1, y + s * 0.36, 2.82], [e, 'fu'], { k: [`${e}:ffr`, 'fu:ffd'] }],
        [`${n}번 오일 압력 · 온도`, [-0.35, y + s * 0.36, 2.8], [e, 'oil'], { k: [`oil:oil${j}`, `oil:oilt${j}`, 'oil:oilp'] }],
        [`${n}번 T1 · P0(입구)`, [1.3, y, 3.25], [e, 'sn'], { k: ['sn:sxt1', 'sn:sxp0', `${e}:tgtm`] }]]; }),
    // 로터 · 센서 · 연료 · HUMS · 기체
    ['NR 픽업(MGB)', [0.45, -0.3, 3.1], ['mr', 'sn'], { k: ['sn:sxn1', 'sn:sxn2', 'af:nrsd'] }],
    ['블레이드 트래커', [1.7, 0.55, 2.7], ['mr'], { k: ['mr:mr|4|tk', 'mr:mr|4|lg', 'mr:mr|2|tk'] }],
    ['연료량 탐침(앞)', [1.1, 0.6, 0.8], ['fu'], { k: ['fu:fqd'] }], ['연료량 탐침(뒤)', [-0.9, -0.6, 0.8], ['fu'], { k: ['fu:fqd'] }],
    ['피토 · 정압(기수)', [5.95, 0.42, 1.6], ['sn'], { k: [] }], ['전파 고도계 안테나', [1.4, 0, 0.5], ['sn'], { k: ['sn:sxrs'] }], ['GPS 안테나', [-3.4, 0, 2.62], ['sn'], { k: ['sn:sxrs'] }],
    ['HUMS 장비(DAU)', [4.7, 0.35, 1.45], ['hm'], { k: ['hm:hfne', 'hm:hfna'] }],
    ['착륙 장치(착지 강하율)', [-1.3, 1.6, 0.75], ['af'], { k: ['af:hlmx'] }], ['콜렉티브(리깅 · 필요 동력)', [3.4, -0.55, 1.4], ['af'], { k: ['af:pwco', 'af:pwhv', 'af:pwcr'] }],
  ]);
  // 부위 → 판정에 쓰는 센서(부위 색 = 그 센서들 가운데 가장 나쁨 · 없으면 계통 색)
  const M3_PART_ACC = { mgb: [1, 2, 3, 4, 5, 6, 7, 8], cooler: [9], igb: [16], tgb: [17], mrb: [20, 21, 22], hub: [20, 21, 22], trb: [23, 24], trh: [23, 24], h1: [10], h2: [11], h3: [12], h4: [13], h5: [14], h6: [15], eng1: [18], eng2: [19] };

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
      return { i, n, p, sys, acc: o.acc || 0, ms, lv, sysLv: sys.map(k => (bySys[k] ? bySys[k].lv : '')) };
    });
  }

  // ══ 투영 ══
  function _proj(W, H, d) {
    const cy = Math.cos(_m3.yaw), sy = Math.sin(_m3.yaw), cp = Math.cos(_m3.pitch), sp = Math.sin(_m3.pitch), D = 34, s = Math.min(W, H * 1.9) / 17 * _m3.zoom;
    return ([x, y, z]) => { x -= M3_C[0]; y -= M3_C[1]; z -= M3_C[2];
      const xr = x * cy - y * sy, yr = x * sy + y * cy, dep = yr * cp - z * sp, v = z * cp + yr * sp, f = D / (D + dep);
      return [W / 2 + xr * f * s, H * 0.55 - v * f * s, dep, f]; };
  }
  const _L = _n([0.35, -0.45, 0.82]);
  const _rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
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
    for (let k = -10; k <= 8; k += 2) { const a = P([k, -5, 0]), b = P([k, 5, 0]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    for (let k = -5; k <= 5; k += 2) { const a = P([-10, k, 0]), b = P([8, k, 0]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    // 면 — 먼 것부터
    const F = _face.map(f => { const Q = f.P.map(P), dep = Q.reduce((s, q) => s + q[2], 0) / Q.length; return { f, Q, dep }; }).sort((a, b) => b.dep - a.dep);
    F.forEach(({ f, Q }) => {
      const nrm = _n(_x([0, 1, 2].map(j => f.P[1][j] - f.P[0][j]), [0, 1, 2].map(j => f.P[2][j] - f.P[0][j]))), lit = 0.55 + 0.45 * Math.abs(nrm[0] * _L[0] + nrm[1] * _L[1] + nrm[2] * _L[2]);
      const hi = on(f) && (focus || f.kind !== 'shell'), lv = partLv[f.part] || (f.sys.map(k => sysLv[k] || '').sort((a, b) => MX_LV[b][3] - MX_LV[a][3])[0] || ''), col = MX_LV[lv][2];
      let fill, stroke;
      if (f.kind === 'shell') { fill = focus && on(f) ? _shade(col, lit, 0.2) : `rgba(120,170,210,${0.05 + 0.05 * lit})`; stroke = focus && on(f) ? _shade(col, 1, 0.5) : 'rgba(110,170,215,.16)'; }
      else if (hi) { fill = _shade(col, lit * 0.9, f.kind === 'blade' ? 0.55 : 0.85); stroke = _shade(col, 1.25, 0.9); }
      else { fill = `rgba(70,90,108,${0.18 * lit + 0.06})`; stroke = 'rgba(120,150,175,.22)'; }
      g.beginPath(); Q.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath();
      g.fillStyle = fill; g.fill(); g.strokeStyle = stroke; g.lineWidth = 0.7 * d; g.stroke();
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
      if (P.length) { const c = [0, 1, 2].map(j => _mtMean(P.map(p => p[j]))), ext = Math.max(1, ...P.map(p => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])));
        M3_C = c; _m3.zoom = clamp(4.5 / ext, 1, 2.6); } else { M3_C = M3_C0; _m3.zoom = 1; }
    }
    const cur = S.find(s => s.k === sys), list = _m3.SE.filter(s => (ctx !== 'ra' || s.acc) && (!_m3.focus || s.sys.some(k => _m3.focus.includes(k))))
      .sort((a, b) => (MX_LV[b.lv][3] - MX_LV[a.lv][3]) || a.i - b.i);
    const hov = _m3.SE[_m3.hov];
    const vb = Object.keys(M3_VIEW).map(k => `<button type="button" class="mt-btn" data-mt="${ctx}:v3:${k}">${{ iso: '입체', side: '옆', top: '위', front: '앞', rear: '뒤' }[k]}</button>`).join('') +
      `<button type="button" class="mt-btn" data-mt="${ctx}:v3:z+">＋</button><button type="button" class="mt-btn" data-mt="${ctx}:v3:all" title="기체 전체가 보이게">⤢</button><button type="button" class="mt-btn" data-mt="${ctx}:v3:z-">－</button>`;
    const title = ctx === 'ra' ? '🚁 입체 — 진동 센서(가속도계) 자리' : `🚁 입체 기체 — ${cur ? `${cur.ic} ${escHtml(cur.n)} 부위 · 센서` : '모든 계통(카드를 고르면 그 계통만 밝힘)'}`;
    return `<div class="mt-card wide"><h3>${title}</h3><div class="m3-wrap"><canvas id="mt-3d-${ctx}" aria-label="입체 기체 — 계통 부위 · 센서 자리"></canvas>
      <div class="m3-side"><div class="m3-v">${vb}</div>
        <div class="m3-info" id="mt-3d-info-${ctx}" style="border-left-color:${hov ? MX_LV[hov.lv][2] : '#4a5a68'}">${hov ? _infoHtml(hov) : '<span class="mt-dim">센서를 누르거나 목록에서 고르면 판정 · 근거가 나옵니다.</span>'}</div>
        <div class="m3-list">${list.map(s => `<button type="button" class="${_m3.hov === s.i ? 'on' : ''}" data-mt="${ctx}:s3:${s.i}"><i style="background:${MX_LV[s.lv][2]}"></i><span>${s.acc ? `<b>${s.acc}</b> ` : ''}${escHtml(s.n)}</span><em>${MX_LV[s.lv][0]}</em></button>`).join('')}</div>
        <div class="mt-note">${['exc', 'cau', 'wat', 'ok', ''].map(k => `${MX_LV[k][0]} ${MX_LV[k][1].split(' — ')[0]}`).join(' · ')} — 부위 색은 그 부위 센서 · 계통 판정. 모양 · 자리는 어림입니다(실제 장착 위치는 정비 교범 · HUMS 설치 도면).</div></div></div></div>`;
  }
  function _infoHtml(s) {
    const sn = s.sys.map(k => (_m3.S.find(x => x.k === k) || {}).n).filter(Boolean).join(' · ');
    return `<b>${s.acc ? `가속도계 ${s.acc} — ` : ''}${escHtml(s.n)}</b> <span class="mt-dim">${escHtml(sn)}</span><br>${s.ms.length ? s.ms.slice(0, 3).map(m => `${MX_LV[m.e.lv][0]} ${escHtml(m.n)} ${mxF(m.e.last)}${m.u || ''}${m.e.why ? ` · ${escHtml(m.e.why)}` : ''}`).join('<br>') : '<span class="mt-dim">이 센서로 판정한 지표가 없습니다(자료 없음)</span>'}`;
  }
  function mt3dDraw(ctx) {
    const cv = document.getElementById('mt-3d-' + ctx); if (!cv) return;
    if (!cv._m3) {
      cv._m3 = true; let drag = null;
      cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, m: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (er) { _swallow(er); } });
      cv.addEventListener('pointermove', e => {
        if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
          _m3.yaw -= dx * 0.01; _m3.pitch = clamp(_m3.pitch + dy * 0.01, -0.2, Math.PI / 2 - 0.001); _draw(cv); return; }
        const h = _hit(cv, e); if (h !== _m3.hov && h != null) { cv.title = _m3.SE[h].n; } });
      cv.addEventListener('pointerup', e => { const m = drag ? drag.m : 99; drag = null; if (m < 5) { const h = _hit(cv, e); if (h != null) _pick(ctx, h); } });
      cv.addEventListener('wheel', e => { e.preventDefault(); _m3.zoom = clamp(_m3.zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12), 0.5, 4); _draw(cv); }, { passive: false });
    }
    _draw(cv);
  }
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
      const cv = document.getElementById('mt-3d-' + ctx); if (cv) _draw(cv);
    } else if (a === 's3') _pick(ctx, +x);
  }
  Object.assign(self, { mt3dHtml, mt3dDraw, mt3dClick });   // 내놓는 이름 — 80m(🏥) · 80o(🌀 구동계 지도)
})();
