// ─────────────────────────────────────────────────────────────
// 09f-ship3d.js — 3D 지도의 함정(모형 · 비행갑판 표시 · 수평 지시등 · 갑판 높이 · 3D 에서 끌기)
//   09-cdu.js(CDU 파일)에 들어 있던 것을 떼어 냈다(최적화 5). 함정의 상태(shipLat · shipLon · shipHdg …)와
//   2D 지도 · 설정창은 09-cdu.js 에 그대로 있고, 이 파일은 그 바로 뒤에 읽힌다.
// ─────────────────────────────────────────────────────────────
// ── 3D 지도의 함정 ──
// 지도의 함정 모양(shipIcon 의 SVG)을 실제 크기 — 길이 100m · 폭 25m — 로 키워
// 3D 지도에 세운다. 선체·함교·함수 구조물은 높이만 달리해 세우고(fill-extrusion),
// 갑판 위에는 아이콘처럼 점선 중심선을 둔다. 위치·침로·속도는 2D 와 같은 값
// (shipLat · shipLon · shipHdg · shipSpd)을 쓰므로 어느 쪽에서 바꿔도 함께 움직인다.
// 3D 에서도 끌어 옮기고, 두 번 누르면 설정창이 열린다(2D 와 같다).
const SHIP3D_LEN = 100, SHIP3D_BEAM = 25;   // m
const SHIP3D_DECK = 7;                      // 갑판 높이(수면 위 m)
const SHIP3D_BOOT = 1.2;                    // 붉은 선저(흘수선 아래로 보이는 몫)의 높이(m)
// 해경 3016함 도면의 색 — 흰 선체 · 붉은 선저 · 초록 갑판 · 빨강·노랑·파랑 띠 · 파란 상부 띠
const SHIP3D_C = { hull: '#f2f3f4', bridge: '#fafafa', bow: '#e3e5e7', boot: '#7b1e1e', deck: '#2f7d4a',
  red: '#d42a2a', yellow: '#f2c200', blue: '#1f3f9a', band: '#23418f', mast: '#b9bec3', radome: '#ffffff',
  funnel: '#d0d3d6', black: '#1a1a1a', boat: '#e8552b', gun: '#8a8f94' };
// 아이콘 좌표(24×40, 가운데 12·20) → 함정 좌표(m) [오른쪽 +, 함미 쪽 +]
const _ship3dM = ([x, y]) => [(x - 12) * SHIP3D_BEAM / 18, (y - 20) * SHIP3D_LEN / 38];
function _ship3dQuad(out, p0, c, p1, n) {   // 2차 베지어(Q)를 점으로 펼친다
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]]);
  }
}
// ── 비행갑판 표시(함교 뒤 갑판) ──
//   · 노란 정렬선 — 함교 뒷면 한가운데를 위에서 아래로, 이어서 갑판 중심선을 함미까지
//   · 착함 원(흰색)과 그 안의 X
//   · 어깨선(흰색) — 원 앞쪽에 원과 맞닿게 가로로. 헬기에 앉은 조종사의 어깨 자리다
//   · 전방한계선(흰색) — 어깨선 2m 앞을 가로로
// 모두 갑판에 칠한 것이라 갑판 위로 5cm 만 나온다(착함 바닥은 갑판 그대로).
// 단위 m. 여기서만 [오른쪽 +, 앞 +] 로 그리고(반시계가 바깥 고리) 함정 좌표로 바꾼다.
const SHIP3D_DECK_LEN = 40;                                // 비행갑판 길이(함교 뒷면 → 함미)
const SHIP3D_BRIDGE_AFT = -SHIP3D_LEN / 2 + SHIP3D_DECK_LEN; // 함교 뒷면(가운데에서 10m 뒤)
const SHIP3D_BRIDGE_Y = 20 - SHIP3D_BRIDGE_AFT * 38 / SHIP3D_LEN - 10;   // 아이콘 좌표의 함교 윗변(13.8)
const SHIP3D_TD = { fwd: (SHIP3D_BRIDGE_AFT - SHIP3D_LEN / 2) / 2, r: 5, w: 0.6 };   // 착함 원 — 갑판 한가운데(30m 뒤)
const SHIP3D_SHOULDER = SHIP3D_TD.fwd + SHIP3D_TD.r + 0.2;  // 어깨선(굵기 0.4m) 가운데
const SHIP3D_FWD_LIMIT = SHIP3D_SHOULDER + 2;              // 전방한계선 — 어깨선 2m 앞
const SHIP3D_DECK_MARKS = (() => {
  const paint = SHIP3D_DECK + 0.05;
  const YEL = '#ffd200', WHT = '#ffffff';
  const rect = (x, f, hw, hl) =>
    [[x - hw, f - hl], [x + hw, f - hl], [x + hw, f + hl], [x - hw, f + hl], [x - hw, f - hl]];
  const bar = (x, f, deg, hl, hw) => {        // 기울어진 막대(X 의 한 획)
    const a = deg * D2R, u = [Math.cos(a), Math.sin(a)], v = [-Math.sin(a), Math.cos(a)];
    const p = (s, t) => [x + u[0] * s + v[0] * t, f + u[1] * s + v[1] * t];
    return [p(-hl, -hw), p(hl, -hw), p(hl, hw), p(-hl, hw), p(-hl, -hw)];
  };
  const circle = (x, f, r, ccw) => {
    const out = [];
    for (let i = 0; i <= 48; i++) {
      const a = (ccw ? i : -i) / 48 * 2 * Math.PI;
      out.push([x + r * Math.cos(a), f + r * Math.sin(a)]);
    }
    return out;
  };
  const toShip = ring => ring && ring.map(([x, f]) => [x, -f]);
  const td = SHIP3D_TD;
  const stern = -(39 - 20) * SHIP3D_LEN / 38 + 1.3;          // 함미 끝 조금 안쪽
  return [
    // 노란 정렬선 — 갑판 중심선(함교 뒷면 → 함미), 함교 뒷면의 세로선(갑판 → 함교 꼭대기)
    { ring: rect(0, (SHIP3D_BRIDGE_AFT + stern) / 2, 0.15, (SHIP3D_BRIDGE_AFT - stern) / 2),
      h: paint, c: YEL, k: 'lineup' },
    // 함교 뒷면에 붙은 세로선 — 갑판에서 함교 꼭대기까지(뒷면보다 20cm 나와 파란 띠 위로도 보인다)
    { ring: rect(0, SHIP3D_BRIDGE_AFT - 0.1, 0.3, 0.1), b: SHIP3D_DECK, h: SHIP3D_DECK + 10, c: YEL, k: 'lineup-wall' },
    // 착함 원과 X
    { ring: circle(0, td.fwd, td.r, true), hole: circle(0, td.fwd, td.r - td.w, false),
      h: paint, c: WHT, k: 'td' },
    { ring: bar(0, td.fwd, 45, 2.5, 0.2),  h: paint, c: WHT, k: 'x' },
    { ring: bar(0, td.fwd, -45, 2.5, 0.2), h: paint, c: WHT, k: 'x' },
    // 어깨선 — 원 앞쪽에 맞닿게, 전방한계선 — 그 2m 앞
    { ring: rect(0, SHIP3D_SHOULDER, td.r, 0.2), h: paint, c: WHT, k: 'shoulder' },
    { ring: rect(0, SHIP3D_FWD_LIMIT, 11, 0.2),  h: paint, c: WHT, k: 'limit' },
  ].map(p => ({ ...p, ring: toShip(p.ring), hole: toShip(p.hole), line: true }));
})();
const SHIP3D_PARTS = (() => {
  // 선체 — M12 1 Q20 7 21 17 L21 33 Q21 39 12 39 Q3 39 3 33 L3 17 Q4 7 12 1Z
  const hull = [[12, 1]];
  _ship3dQuad(hull, [12, 1], [20, 7], [21, 17], 10);
  hull.push([21, 33]);
  _ship3dQuad(hull, [21, 33], [21, 39], [12, 39], 6);
  _ship3dQuad(hull, [12, 39], [3, 39], [3, 33], 6);
  hull.push([3, 17]);
  _ship3dQuad(hull, [3, 17], [4, 7], [12, 1], 10);
  // 함교 — rect x8 y13.8 w8 h10 rx2 (모서리를 둥글게). 뒷면을 함미에서 40m 에 두어
  // 함교 뒤 비행갑판이 40m 가 되게 한다(SHIP3D_BRIDGE_AFT).
  const bridge = [], by = SHIP3D_BRIDGE_Y;
  [[10, by + 2, 180], [14, by + 2, 270], [14, by + 8, 0], [10, by + 8, 90]].forEach(([cx, cy, a0]) => {
    for (let i = 0; i <= 4; i++) {
      const a = (a0 + i * 22.5) * D2R;
      bridge.push([cx + 2 * Math.cos(a), cy + 2 * Math.sin(a)]);
    }
  });
  bridge.push(bridge[0]);
  // 함수 구조물 — circle cx12 cy5 r2.5
  const bow = [];
  for (let i = 0; i <= 16; i++) { const a = i / 16 * 2 * Math.PI; bow.push([12 + 2.5 * Math.cos(a), 5 + 2.5 * Math.sin(a)]); }
  const parts = [
    { ring: hull,   h: SHIP3D_DECK,      b: SHIP3D_BOOT, c: SHIP3D_C.hull, k: 'hull' },
    { ring: bridge, h: SHIP3D_DECK + 10, c: SHIP3D_C.bridge, k: 'bridge' },
    { ring: bow,    h: SHIP3D_DECK + 3,  c: SHIP3D_C.bow, k: 'bow' },
  ];
  // 중심선 — x=12, 점선(2 칸 긋고 3 칸 띄움), 굵기 0.5. 갑판 위로 살짝(5cm)만 나온다.
  // 함교 앞쪽만 둔다 — 함교 뒤 비행갑판에는 노란 정렬선이 있다.
  for (let y = 1; y + 2 < SHIP3D_BRIDGE_Y; y += 5) {
    parts.push({ ring: [[11.75, y], [12.25, y], [12.25, y + 2], [11.75, y + 2], [11.75, y]],
                 h: SHIP3D_DECK + 0.05, c: '#e8e8e8', k: 'dash', line: true });
  }
  // 아이콘은 화면 좌표(아래가 +)라 돌림 방향이 지도와 반대다 — 바깥 고리를 반시계로 맞춘다
  parts.forEach(p => { p.ring = p.ring.map(_ship3dM).reverse(); });
  // ── 꾸밈(해경 3016함 도면) — 부딪힘·착함 바닥에는 쓰지 않는다(deco) ──
  const hullM = parts[0].ring;
  const scaled = (k, kx, ky) => hullM.map(([x, y]) => [x * kx, y * ky]);
  const rect = (x, f, hw, hl) => [[x - hw, -(f - hl)], [x + hw, -(f - hl)], [x + hw, -(f + hl)], [x - hw, -(f + hl)], [x - hw, -(f - hl)]];
  const circ = (x, f, rr) => { const o = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * 2 * Math.PI; o.push([x + rr * Math.cos(a), -(f + rr * Math.sin(a))]); } return o; };
  const deco = (ring, b, h, c, k) => ({ ring, b, h, c, k: k || 'deco', deco: true });
  const C = SHIP3D_C;
  const decoParts = [
    deco(hullM, 0, SHIP3D_BOOT, C.boot, 'boot'),                         // 흘수선 아래 붉은 선저
    deco(scaled(0, 0.96, 0.985), SHIP3D_DECK, SHIP3D_DECK + 0.03, C.deck, 'deck'),   // 초록 갑판
    // 함수 쪽 선체의 빨강·노랑·파랑 띠(좌·우현)
    ...[[C.red, 1.6], [C.yellow, 2.8], [C.blue, 4.0]].flatMap(([c, f]) => [
      deco(rect(12.55, f + 0.6, 0.12, 0.6), SHIP3D_BOOT, SHIP3D_DECK - 0.3, c, 'stripe'),
      deco(rect(-12.55, f + 0.6, 0.12, 0.6), SHIP3D_BOOT, SHIP3D_DECK - 0.3, c, 'stripe')]),
    // 상부 구조물 윗단의 파란 띠
    deco(rect(0, 3.15, 5.75, 13.3), SHIP3D_DECK + 8.4, SHIP3D_DECK + 9.4, C.band, 'band'),
    // 마스트 · 가로대 · 레이돔
    deco(rect(0, 8, 0.45, 0.45), SHIP3D_DECK + 10, SHIP3D_DECK + 24, C.mast, 'mast'),
    deco(rect(0, 8, 3.2, 0.2), SHIP3D_DECK + 20, SHIP3D_DECK + 20.4, C.mast, 'mast'),
    deco(circ(0, 12, 1.3), SHIP3D_DECK + 10, SHIP3D_DECK + 12.6, C.radome, 'radome'),
    deco(circ(3.2, 2, 1), SHIP3D_DECK + 10, SHIP3D_DECK + 12, C.radome, 'radome'),
    deco(circ(-3.2, 2, 1), SHIP3D_DECK + 10, SHIP3D_DECK + 12, C.radome, 'radome'),
    // 연돌(검은 배기구)
    deco(circ(0, -5.5, 2.2), SHIP3D_DECK + 10, SHIP3D_DECK + 13.5, C.funnel, 'funnel'),
    deco(circ(0, -5.5, 1.4), SHIP3D_DECK + 13.5, SHIP3D_DECK + 13.8, C.black, 'funnel'),
    // 구명정(주황) — 상부 구조물 좌·우현
    deco(rect(6.7, -5.5, 1.1, 3.6), SHIP3D_DECK + 4, SHIP3D_DECK + 6, C.boat, 'boat'),
    deco(rect(-6.7, -5.5, 1.1, 3.6), SHIP3D_DECK + 4, SHIP3D_DECK + 6, C.boat, 'boat'),
    // 함포 포신
    deco(rect(0, 44, 0.25, 2.6), SHIP3D_DECK + 2.2, SHIP3D_DECK + 2.6, C.gun, 'gun'),
  ];
  return parts.concat(decoParts, SHIP3D_DECK_MARKS);
})();
// 함정 좌표(m) → 경위도. 함수(앞)가 침로를 향한다.
function _ship3dLngLat([xr, ya]) {
  const h = shipHdg * D2R, sh = Math.sin(h), ch = Math.cos(h);
  const east = -ya * sh + xr * ch, north = -ya * ch - xr * sh;
  return [shipLon + east / mPerDegLon(shipLat), shipLat + north / M_PER_DEG];
}
// 지도 데이터(채움 돌출) — 함정을 누르고 끌기(이벤트)·CHIN 창·검사가 쓴다. 눈에 보이는 함정은
// 아래 _ship3dLayer(진짜 3D 모형 — 롤·피칭을 회전으로 기울인다)가 그린다.
function _ship3dGeo() {
  if (!shipVisible || shipLat === null) return { type: 'FeatureCollection', features: [] };
  return {
    type: 'FeatureCollection',
    features: SHIP3D_PARTS.map(p => ({
      type: 'Feature', properties: { h: p.h, b: p.b || 0, c: p.c, k: p.k },
      geometry: { type: 'Polygon',
                  coordinates: [p.ring.map(_ship3dLngLat)].concat(p.hole ? [p.hole.map(_ship3dLngLat)] : []) },
    })),
  };
}
// ── 함정 3D 모형(WebGL) ──
// 지도 돌출(fill-extrusion)은 기울일 수 없어 롤·피칭을 칸으로 잘라 계단처럼 보였다. 같은 부분들(SHIP3D_PARTS)을
// 한 번 입체로 지어 두고(위면 · 옆면), 흰수리 모형과 같은 그리기(15-heli3d.js)로 함정 자리 · 침로 · 롤 · 피칭만큼
// 돌려 그린다 — 매끈하게 기울고, 매 프레임 지을 것도 없다.
function _shipHexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
function _ship3dBuildMesh() {
  const m = [];
  // 함정 좌표(오른쪽 · 함미) → 모형(앞 X · 오른쪽 Y · 위 Z). 원점은 함정 가운데 '갑판 높이' — 롤·피칭의 축이다
  // (갑판 위 점이 옆으로 밀리지 않아 앉은 헬기와 어긋나지 않는다).
  const M = ([x, y], z) => [-y, x, z - SHIP3D_DECK];
  const put = (p, n, c) => m.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], 0);
  const tri = (a, b, c, n, col) => { put(a, n, col); put(b, n, col); put(c, n, col); };
  SHIP3D_PARTS.forEach(p => {
    const col = _shipHexRgb(p.c);
    // 위면이 서로 겹치는 칠(갑판 · 표시)은 조금씩 띄워 깜빡이지 않게
    let top = p.h; const lift = p.line ? 0.10 : p.k === 'deck' ? 0.05 : 0;
    top += lift;
    const bot = p.b != null ? p.b : p.line ? top - 0.06 : 0;   // 세로로 선 표시(함교 뒷면 선)는 제 바닥부터
    const ring = p.ring.slice(0, -1);
    const n = ring.length;
    let cx = 0, cy = 0; ring.forEach(q => { cx += q[0]; cy += q[1]; }); cx /= n; cy /= n;
    // 옆면
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n];
      const A0 = M(a, bot), B0 = M(b, bot), A1 = M(a, top), B1 = M(b, top);
      let nx = B0[1] - A0[1], ny = -(B0[0] - A0[0]);                // 모형 평면에서 변에 수직
      const mx = (A0[0] + B0[0]) / 2 - (-cy), my = (A0[1] + B0[1]) / 2 - cx;
      if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }             // 바깥쪽으로
      const l = Math.hypot(nx, ny) || 1, N = [nx / l, ny / l, 0];
      tri(A0, B0, B1, N, col); tri(A0, B1, A1, N, col);
    }
    // 위면 — 구멍이 있으면(착함 원) 고리, 없으면 가운데서 부채꼴(모두 볼록한 꼴이다)
    const up = [0, 0, 1];
    if (p.hole) {
      const ho = p.hole.slice(0, -1), k = ho.length;
      for (let i = 0; i < n; i++) {
        const o0 = ring[i], o1 = ring[(i + 1) % n];
        const h0 = ho[(k - i) % k], h1 = ho[(k - i - 1 + k) % k];
        tri(M(o0, top), M(o1, top), M(h1, top), up, col); tri(M(o0, top), M(h1, top), M(h0, top), up, col);
      }
    } else {
      const C = M([cx, cy], top);
      for (let i = 0; i < n; i++) tri(C, M(ring[i], top), M(ring[(i + 1) % n], top), up, col);
    }
  });
  return m;
}
// ── 수평 지시등(HRS · Horizon Reference System) ──
// 함교 뒷면 파란 띠 위에 전구 20개를 가로로 늘어놓은 막대. 안정화되어 함정이 롤을 해도 늘 참 수평을
// 가리킨다 — 헬기에서 보면 막대와 함정(갑판·함교)이 어긋나는 만큼이 롤이다. 스스로 빛난다(재질 −1).
const SHIP_HRS_N = 20, SHIP_HRS_PITCH = 0.5;                       // 전구 개수 · 간격(m)
const SHIP_HRS_AT = [0, -SHIP3D_BRIDGE_AFT + 0.35, SHIP3D_DECK + 8.9];   // 막대 가운데(함정 좌표 x · y(함미 +) · 높이)
function _shipBox(m, c, sz, col, mat) {
  const [cx, cy, cz] = c, [hx, hy, hz] = sz.map(v => v / 2);
  const P = (i, j, k) => [cx + i * hx, cy + j * hy, cz + k * hz];
  const face = (n, a, b, cc, d) => [[a, b, cc], [a, cc, d]].forEach(t => t.forEach(p => m.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2], mat)));
  face([1, 0, 0], P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), P(1, -1, 1));
  face([-1, 0, 0], P(-1, 1, -1), P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1));
  face([0, 1, 0], P(1, 1, -1), P(-1, 1, -1), P(-1, 1, 1), P(1, 1, 1));
  face([0, -1, 0], P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1));
  face([0, 0, 1], P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1));
  face([0, 0, -1], P(-1, 1, -1), P(1, 1, -1), P(1, -1, -1), P(-1, -1, -1));
}
// 막대 모형 — 원점이 막대 가운데, 모형 축(앞 X · 오른쪽 Y · 위 Z). 전구는 뒤(−X, 헬기 쪽)를 본다.
function _shipHrsMesh() {
  const m = [], span = (SHIP_HRS_N - 1) * SHIP_HRS_PITCH;
  _shipBox(m, [0.05, 0, 0], [0.2, span + 0.6, 0.55], [0.08, 0.08, 0.09], 0);               // 검은 받침
  for (let i = 0; i < SHIP_HRS_N; i++)
    _shipBox(m, [-0.12, -span / 2 + i * SHIP_HRS_PITCH, 0], [0.16, 0.3, 0.3], [0.35, 1.0, 0.45], -1);   // 초록 전구
  return m;
}
const _shipGL = new WeakMap();      // 지도(그림판)마다 그리기 준비 — 본 3D 화면 · CHIN 창
function _shipGLInit(gl) {
  let h = _shipGL.get(gl);
  if (h) return h;
  const prog = gl.createProgram();
  gl.attachShader(prog, _h3Shader(gl, gl.VERTEX_SHADER, H3_VS));
  gl.attachShader(prog, _h3Shader(gl, gl.FRAGMENT_SHADER, H3_FS));
  gl.linkProgram(prog);
  const loc = {
    pos: gl.getAttribLocation(prog, 'a_pos'), nrm: gl.getAttribLocation(prog, 'a_nrm'),
    col: gl.getAttribLocation(prog, 'a_col'), mat: gl.getAttribLocation(prog, 'a_mat'),
    mvp: gl.getUniformLocation(prog, 'u_mvp'), rot: gl.getUniformLocation(prog, 'u_rot'),
    light: gl.getUniformLocation(prog, 'u_light'), alpha: gl.getUniformLocation(prog, 'u_alpha'),
  };
  let vao = null;
  if (typeof gl.createVertexArray === 'function') vao = { create: () => gl.createVertexArray(), bind: v => gl.bindVertexArray(v) };
  else { const ext = gl.getExtension('OES_vertex_array_object'); if (ext) vao = { create: () => ext.createVertexArrayOES(), bind: v => ext.bindVertexArrayOES(v) }; }
  const up = arr => {
    const part = _h3Upload(gl, arr);
    if (vao) {
      part.vao = vao.create(); vao.bind(part.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, part.buf);
      [[loc.pos, 3, 0], [loc.nrm, 3, 12], [loc.col, 3, 24], [loc.mat, 1, 36]].forEach(([l, n, o]) => {
        if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o);
      });
      vao.bind(null);
    }
    return part;
  };
  h = { gl, prog, loc, vao, part: up(_ship3dBuildMesh()), hrs: up(_shipHrsMesh()) };
  _shipGL.set(gl, h);
  return h;
}
function _ship3dLayer() {
  return model3dLayer('ship-3d-model', function (gl, main) {
    if (!shipVisible || shipLat === null) return;
    let h;
    try { h = _shipGLInit(gl); } catch (e) { _swallow(e); return; }
    const sea = map3dGroundM(this.map, shipLat, shipLon);
    const mo = shipMotionOn() ? shipMotion() : { roll: 0, pitch: 0, heave: 0 };
    const mc = maplibregl.MercatorCoordinate.fromLngLat([shipLon, shipLat], sea + SHIP3D_DECK + (mo.heave || 0));   // 상하 운동만큼   // 축 = 갑판 높이
    const sc = mc.meterInMercatorCoordinateUnits(), Sc = [[sc, 0, 0], [0, -sc, 0], [0, 0, sc]];
    const R = heli3dRot(shipHdg, mo.pitch, mo.roll);
    const SR = _m3Mul(Sc, R);
    gl.useProgram(h.prog);
    gl.uniform3fv(h.loc.light, H3_LIGHT);
    _h3Draw(h, h.part, new Float32Array(_m4Mul(main, _m4From(SR, [mc.x, mc.y, mc.z]))), rot3f(R), 1);
    // 수평 지시등 — 자리는 함정을 따라가고(함교 뒷면), 기울기는 롤을 빼고(참 수평) 그린다
    const a = [-SHIP_HRS_AT[1], SHIP_HRS_AT[0], SHIP_HRS_AT[2] - SHIP3D_DECK];
    const t = [0, 1, 2].map(i => [mc.x, mc.y, mc.z][i] + SR[i][0] * a[0] + SR[i][1] * a[1] + SR[i][2] * a[2]);
    const Rh = heli3dRot(shipHdg, mo.pitch, 0);
    _h3Draw(h, h.hrs, new Float32Array(_m4Mul(main, _m4From(_m3Mul(Sc, Rh), t))), rot3f(Rh), 1);
  });
}
// 그 자리 바로 아래에 있는 함정 부분의 윗면 높이(m, 수면 위) — 갑판 7m · 함수
// 구조물 10m · 함교 17m. 함정 밖이면 null. 착함(14-simmode.js)이 이것을 바닥으로 쓴다.
function shipDeckTopM(lat, lon) {
  if (!shipVisible || shipLat === null) return null;
  const n = (lat - shipLat) * M_PER_DEG, e = (lon - shipLon) * mPerDegLon(shipLat);
  if (n * n + e * e > 60 * 60) return null;            // 함정(반 길이 50m)에서 멀다
  const h = shipHdg * D2R;
  const x = e * Math.cos(h) - n * Math.sin(h);           // 오른쪽 +
  const y = -(n * Math.cos(h) + e * Math.sin(h));        // 함미 쪽 +
  const inside = ring => {
    let c = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  let top = null;
  SHIP3D_PARTS.forEach(p => {
    if (p.line || p.deco || !inside(p.ring)) return;    // 중심선·비행갑판 표시·꾸밈은 바닥이 아니다
    if (top === null || p.h > top) top = p.h;
  });
  return top === null ? null : top + shipHeaveAt(x, y, top);   // 롤·피칭으로 오르내린 만큼
}
// 함정이 침로를 바꾸면 갑판에 앉아 있는 헬기도 함정 중심을 축으로 같이 돈다
function _shipCarryTurn(d) {
  if (!d || typeof simOnDeck !== 'function' || !simOnDeck()) return;
  const n = (S.lat - shipLat) * M_PER_DEG, e = (S.lon - shipLon) * mPerDegLon(shipLat);
  const r = d * D2R;
  const n2 = n * Math.cos(r) - e * Math.sin(r), e2 = n * Math.sin(r) + e * Math.cos(r);
  S.lat = shipLat + n2 / M_PER_DEG;
  S.lon = shipLon + e2 / mPerDegLon(shipLat);
  S.hdg = normA(S.hdg + d);
  try { updateAcOnMap(); } catch (e) { _swallow(e); }
}
let _ship3dReady = false;
// 함정·항적 레이어를 한 지도에 얹는다 — 3D 본 화면과 CHIN 창(04-map.js)이 같이 쓴다
function _ship3dAddTo(map) {
  map.addSource('ship-trail-3d', { type: 'geojson', data: _ship3dTrailGeo() });
  map.addLayer({ id: 'ship-trail-3d', type: 'line', source: 'ship-trail-3d',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#ff3333', 'line-width': 2, 'line-opacity': 0.75 } });
  map.addSource('ship-3d', { type: 'geojson', data: _ship3dGeo() });
  // 채움 돌출은 보이지 않게(누르기·끌기에만) 두고, 눈에 보이는 함정은 3D 모형이 그린다
  map.addLayer({ id: 'ship-3d', type: 'fill-extrusion', source: 'ship-3d',
    paint: { 'fill-extrusion-color': ['get', 'c'], 'fill-extrusion-height': ['get', 'h'],
             'fill-extrusion-base': ['get', 'b'], 'fill-extrusion-opacity': 0 } });
  try { map.addLayer(_ship3dLayer()); } catch (e) { console.warn('[3D] ship model:', e); }
}
// 3D 지도가 다 뜨면(04-map.js 의 load) 함정·항적 레이어를 한 번 얹는다
function _ship3dEnsure() {
  if (!_ml3d || _ship3dReady) return;
  _ship3dAddTo(_ml3d);
  _ship3dReady = true;
  _ship3dBindEvents();
  updateShip3d();
  updateShip3dTrail();
}
// 함정 레이어가 얹힌 지도들 — 3D 본 화면 + 열려 있는 CHIN 창
function _ship3dMaps() {
  const a = (_ml3d && _ship3dReady) ? [_ml3d] : [];
  return a;
}
function _ship3dTrailGeo() {
  return { type: 'Feature', geometry: { type: 'LineString',
    coordinates: (shipVisible ? shipTrail : []).map(t => [t[1], t[0]]) } };
}
function updateShip3d() {
  const maps = _ship3dMaps();
  if (!maps.length) return;
  const geo = _ship3dGeo();
  maps.forEach(m => { const src = m.getSource('ship-3d'); if (src) src.setData(geo); });
}
function updateShip3dTrail() {
  const maps = _ship3dMaps();
  if (!maps.length) return;
  const geo = _ship3dTrailGeo();
  maps.forEach(m => { const src = m.getSource('ship-trail-3d'); if (src) src.setData(geo); });
}
// 3D 에서 함정을 누르고 끌면 옮기고, 두 번 누르면 설정창을 연다(2D 마커와 같다)
function _ship3dBindEvents() {
  let lastTap = 0, grab = null;
  const open = e => {
    try { e.preventDefault(); } catch (_) { _swallow(_); }
    shipUiHome(map3dPanelOn());
    openShipPanel();
  };
  _ml3d.on('dblclick', 'ship-3d', open);
  _ml3d.on('click', 'ship-3d', e => {
    const t = Date.now();
    if (t - lastTap < 450) { open(e); lastTap = 0; } else lastTap = t;
  });
  // 끄는 동안은 창 전체에서 듣는다 — 커서가 설정창 같은 다른 창 위로 지나가도
  // 놓치지 않게(지도 이벤트로만 들으면 그 순간부터 끌기가 멈춘다)
  const move = ev => {
    const pt = ev.touches ? ev.touches[0] : ev;
    if (!grab || !pt) return;
    const r = _ml3d.getCanvas().getBoundingClientRect();
    const ll = _ml3d.unproject([pt.clientX - r.left, pt.clientY - r.top]);
    if (!ll) return;
    shipLat = ll.lat + grab.dLat; shipLon = ll.lng + grab.dLon;
    shipDragging = true; grab.moved = true;
    updateShip3d();
    try { if (shipMarker) shipMarker.setLatLng([shipLat, shipLon]); } catch (_) { _swallow(_); }
  };
  const end = () => {
    window.removeEventListener('mousemove', move); window.removeEventListener('touchmove', move);
    ['mouseup', 'touchend', 'touchcancel'].forEach(k => window.removeEventListener(k, end));
    if (grab && grab.moved) { shipTrail = []; updateShipTrail(); }
    grab = null; shipDragging = false;
  };
  const start = e => {
    if (e.points && e.points.length !== 1) return;   // 두 손가락은 지도 확대·회전
    try { e.preventDefault(); } catch (_) { _swallow(_); }   // 지도가 따라 밀리지 않게
    grab = { dLat: shipLat - e.lngLat.lat, dLon: shipLon - e.lngLat.lng, moved: false };
    window.addEventListener('mousemove', move);
    window.addEventListener('touchmove', move, { passive: true });
    ['mouseup', 'touchend', 'touchcancel'].forEach(k => window.addEventListener(k, end));
  };
  _ml3d.on('mousedown', 'ship-3d', start);
  _ml3d.on('touchstart', 'ship-3d', start);
  _ml3d.on('mouseenter', 'ship-3d', () => { _ml3d.getCanvas().style.cursor = 'pointer'; });
  _ml3d.on('mouseleave', 'ship-3d', () => { _ml3d.getCanvas().style.cursor = ''; });
}

// 함정 메뉴·설정창은 하나뿐이다. 3D 가 제 창(탭의 '3D')을 쓰고 있으면 그 창
// 안으로 옮겨 연다 — 2D 지도 창은 그때 화면에 없을 수도 있다.
function shipUiHome(to3d) {
  const host = document.getElementById(to3d ? 'map3d' : 'map-wrap');
  if (!host) return;
  ['ship-menu', 'ship-panel'].forEach(id => {
    const el = document.getElementById(id);
    if (el && el.parentElement !== host) host.appendChild(el);
  });
}
function _shipUiIn3d() {
  const m = document.getElementById('ship-menu');
  return !!(m && m.parentElement && m.parentElement.id === 'map3d');
}
// 3D 창의 SHIP 버튼 — 메뉴를 3D 창 안에서 연다
function toggleShip3d() {
  shipUiHome(true);
  const m = document.getElementById('ship-menu');
  m.classList.toggle('open');
  _shipPanelFollowMenu(m);
  renderShipOnOff();
}
