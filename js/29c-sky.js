'use strict';
// ══════════════════════════════════════════════════════
// 29c-sky.js — 3D 화면의 하늘 · 구름층 · 해 · 달 · 별 · 도시 불빛(29-env.js 다음 조각)
//
//   ⑭ 구름층 — METAR 의 층마다(FEW 2/8 · SCT 4/8 · BKN 6/8 · OVC 8/8 · CB 는 높이 솟는다 — 33-train4.js envFromMetar → env.layers)
//      3D 지도 위에 구름 덩이를 그 높이(MSL)에 그린다 — 세계에 붙은 격자(2.5km)라 날아도 제자리 · 덩이마다 세 겹(밑 · 가운데 · 위)
//      손으로 정한 구름 밑면(env.ceil · ctop)만 있으면 그 한 층(OVC) · 덩이 속을 지나면 화면이 하얗게(29-env.js envFxFrame 'envCloudCo' 걸이)
//   ⑮ 밤하늘 — 별(달이 밝을수록 · 도시 가까울수록 적게 · 구름층 밑이면 가린다) · 달(모양 — 반달 · 보름 · 실제(오늘 밤의 위치 · 모양))
//      해안 도시 불빛(밤 · 대략 자리 — 확인 필요) · NVG 밝기와 알갱이가 달빛 · 도시 불빛을 따른다(--nvg-b · --nvg-grain)
//   ⑯ 해 — 낮 · 황혼에 해(실제 자리 — 그 시간대와 맞지 않으면 남남동 45° · 황혼은 서쪽 낮게) · 해 쪽을 보면 눈부심(번짐 · 렌즈 반사) ·
//      바다 위에서는 해 반대 아래(반사 자리)에 반짝임(해상 상태가 높을수록 넓게)
//   별 · 달 · 해 · 구름은 지도 WebGL 층(지형 깊이로 산 뒤는 가린다) · 눈부심 · 반짝임은 겹 캔버스(.env-sky)
// ══════════════════════════════════════════════════════

const SKY_COV = { FEW: 0.22, SCT: 0.45, BKN: 0.75, OVC: 1 };
const SKY_CELL_M = 2500, SKY_R_M = { high: 22000, mid: 18000, low: 12000 }, SKY_SPRITE_M = 15000;
// 해안 도시 — [이름, 위도, 경도, 반지름(km), 불빛 수] · 대략 자리(공개 지도 기준 시가지 가운데 · 확인 필요)
const SKY_CITIES = [
  ['인천', 37.46, 126.70, 7, 60], ['서울', 37.55, 126.98, 12, 80], ['평택', 36.97, 126.85, 4, 30], ['서산', 36.78, 126.45, 3, 20], ['태안', 36.75, 126.30, 2, 12],
  ['보령', 36.33, 126.61, 3, 18], ['군산', 35.97, 126.71, 4, 30], ['목포', 34.81, 126.39, 4, 32], ['완도', 34.31, 126.75, 2, 12], ['여수', 34.76, 127.66, 4, 30],
  ['광양', 34.94, 127.70, 3, 22], ['통영', 34.85, 128.43, 3, 20], ['거제', 34.88, 128.62, 3, 22], ['창원', 35.23, 128.65, 6, 45], ['부산', 35.15, 129.05, 10, 80],
  ['울산', 35.54, 129.31, 7, 50], ['포항', 36.02, 129.36, 5, 36], ['삼척', 37.44, 129.17, 2, 12], ['동해', 37.52, 129.11, 3, 16], ['강릉', 37.75, 128.88, 4, 26],
  ['속초', 38.20, 128.59, 3, 18], ['제주', 33.50, 126.53, 5, 40], ['서귀포', 33.25, 126.56, 3, 20],
];
const sky = { cityPts: null, glow: 0, layer: null, gl: null, cloud: null, cloudKey: '', cloudT: 0, sprites: null, spriteKey: '', sun: null, moon: null, starK: 0, sunK: 0, glare: 0, glint: 0, fx: null };

// ── 구름층 ──
function skyLayers() {
  if (Array.isArray(env.layers) && env.layers.length && env.layersCeil === env.ceil) return env.layers.filter(l => SKY_COV[l.cov]);
  return env.ceil > 0 ? [{ cov: 'OVC', base: env.ceil, top: envCloudTop() }] : [];
}
function _skyHash(x, y, k) { let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
// 세계 격자(위도 37° 기준 m) — 칸 (ix, iy) · 층 i 의 덩이 { n, e(가운데 m), r(m) } 또는 null
function _skyGridNE(lat, lon) { return { n: lat * M_PER_DEG, e: lon * mPerDegLon(37) }; }
function skyPatch(ix, iy, i, L) {
  const f = SKY_COV[L.cov] || 0;
  if (_skyHash(ix, iy, i + 1) >= f) return null;
  const jx = _skyHash(ix, iy, i + 11) - 0.5, jy = _skyHash(ix, iy, i + 21) - 0.5;
  const r = SKY_CELL_M * (f >= 1 ? 0.9 : 0.5 + 0.3 * _skyHash(ix, iy, i + 31));
  return { n: (iy + 0.5 + 0.4 * jy) * SKY_CELL_M, e: (ix + 0.5 + 0.4 * jx) * SKY_CELL_M, r };
}
// 이 자리가 층 i 의 구름 덩이 속인가(가장자리 0 · 가운데 1)
function skyInPatch(lat, lon, i, L) {
  if ((SKY_COV[L.cov] || 0) >= 1) return 1;   // OVC — 빈틈 없이
  const p = _skyGridNE(lat, lon), cx = Math.floor(p.e / SKY_CELL_M), cy = Math.floor(p.n / SKY_CELL_M);
  let best = 0;
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
    const q = skyPatch(cx + dx, cy + dy, i, L); if (!q) continue;
    best = Math.max(best, clamp(1.4 * (1 - Math.hypot(p.e - q.e, p.n - q.n) / q.r), 0, 1));
  }
  return best;
}
// 29-env.js envFxFrame — 덩이 속이면 하얗게(밑면 · 윗면 60ft 가장자리는 엷게)
appHook('envCloudCo', (co, alt) => {
  if (typeof S === 'undefined') return co;
  skyLayers().forEach((L, i) => {
    if (alt < L.base - 60 || alt > L.top + 60) return;
    const edge = clamp((alt - L.base + 60) / 120, 0, 1) * clamp((L.top + 60 - alt) / 120, 0, 1);
    co = Math.max(co, edge * skyInPatch(S.lat, S.lon, i, L));
  });
  return co;
});
// 내 위로 덮은 정도(0~1) — 별 · 해를 가린다
function skyCoverAbove(alt = S.alt || 0) { return skyLayers().reduce((m, L) => (L.base > alt ? Math.max(m, SKY_COV[L.cov] || 0) : m), 0); }

// ── 해 · 달 ──
// 해 — 실제 자리가 시간대와 맞으면 그대로 · 아니면 낮 남남동 45°(3D 모형 빛과 같은 쪽) · 황혼 서쪽 3°
function skySun(now = new Date()) {
  if (env.tod === 'NIGHT') return null;
  let s = null; try { s = astroSun(now, S.lat, S.lon); } catch (e) { _swallow(e); }
  if (env.tod === 'DAY') return s && s.el > 8 ? s : { az: 160, el: 45 };
  return s && s.el > -2 && s.el < 10 ? { az: s.az, el: Math.max(1.5, s.el) } : { az: 250, el: 3 };
}
// 달 — 실제(env.moon 3)면 오늘 밤의 자리 · 모양 · 아니면 남동 28° 에 반달(1) · 보름(2)
function skyMoon(now = new Date()) {
  if (env.tod !== 'NIGHT') return null;
  const m = +env.moon || 0;
  if (m === 3) { try { const q = astroMoon(now, S.lat, S.lon); return q.el > 0 ? { az: q.az, el: q.el, f: q.age / 29.530588 } : null; } catch (e) { return null; } }
  return m === 1 ? { az: 135, el: 28, f: 0.25 } : m === 2 ? { az: 135, el: 28, f: 0.5 } : null;
}
const _skyDir = (az, el) => { const a = az * D2R, e = el * D2R; return [Math.cos(e) * Math.sin(a), Math.cos(e) * Math.cos(a), Math.sin(e)]; };   // 동 · 북 · 위

// ── 해안 도시 불빛(밤) — 29-env.js _envLightPts 'envLights' 걸이로 활주로 · 함정 불빛과 함께 그린다 ──
function skyCityPts() {
  if (sky.cityPts) return sky.cityPts;
  const P = [];
  SKY_CITIES.forEach(([, la, lo, rKm, n], ci) => {
    for (let j = 0; j < n; j++) {
      const a = _skyHash(ci, j, 3) * 2 * Math.PI, d = Math.sqrt(_skyHash(ci, j, 5)) * rKm * 1000;
      const [lat, lon] = llOffM(la, lo, d * Math.cos(a), d * Math.sin(a));
      P.push([lat, lon, _skyHash(ci, j, 7) < 0.7 ? '#ffd9a0' : '#e8f0ff', 0.7 + 0.6 * _skyHash(ci, j, 9), 'CITY']);
    }
  });
  return (sky.cityPts = P);
}
appHook('envLights', (P, t) => {
  if (typeof S === 'undefined' || env.tod === 'DAY') return P;
  const out = P.slice(), m = M_PER_DEG / 1000;
  for (const p of skyCityPts()) { const dk = Math.hypot((p[0] - S.lat) * m, (p[1] - S.lon) * m * Math.cos(S.lat * D2R)); if (dk < 35) out.push(p); }
  return out;
});
// 가까운 도시가 하늘을 밝히는 정도(0~1) — 별이 줄고 NVG 가 밝다
function skyCityGlow() {
  let g = 0; const m = M_PER_DEG / 1000;
  SKY_CITIES.forEach(([, la, lo, rKm]) => { const dk = Math.hypot((la - S.lat) * m, (lo - S.lon) * m * Math.cos(S.lat * D2R)); g = Math.max(g, clamp(1 - (dk - rKm) / 25, 0, 1) * Math.min(1, rKm / 8)); });
  return g;
}

// ── 3D 층 — 별 · 달 · 해(눈 자리에서 SKY_SPRITE_M 떨어진 곳 · 눈을 따라간다) · 구름 덩이(세계에 붙는다) ──
const SKY_VS = `
attribute vec3 a_pos; attribute vec2 a_uv; attribute vec4 a_col; attribute float a_kind;
uniform mat4 u_mvp; varying vec2 v_uv; varying vec4 v_col; varying float v_kind; varying vec3 v_p;
void main() { v_uv = a_uv; v_col = a_col; v_kind = a_kind; v_p = a_pos; gl_Position = u_mvp * vec4(a_pos, 1.0); }`;
const SKY_FS = `
precision mediump float;
varying vec2 v_uv; varying vec4 v_col; varying float v_kind; varying vec3 v_p;
uniform float u_phase; uniform float u_light; uniform vec3 u_cam; uniform float u_fade;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main() {
  float r = length(v_uv);
  if (r > 1.0) discard;
  if (v_kind < 0.5) { float a = v_col.a * (1.0 - smoothstep(0.0, 1.0, r)); gl_FragColor = vec4(v_col.rgb * a, a); return; }       // 별 · 해 무리
  if (v_kind < 1.5) {                                                                                                          // 달 — 모양(차고 기우는 경계)
    float k = cos(6.2831853 * u_phase), w = sqrt(max(0.0, 1.0 - v_uv.y * v_uv.y));
    float lit = u_phase < 0.5 ? smoothstep(k * w - 0.04, k * w + 0.04, v_uv.x) : 1.0 - smoothstep(-k * w - 0.04, -k * w + 0.04, v_uv.x);
    float a = (1.0 - smoothstep(0.92, 1.0, r)) * v_col.a; vec3 c = mix(vec3(0.08, 0.09, 0.11), v_col.rgb * (0.85 + 0.15 * noise(v_uv * 4.0)), lit);
    gl_FragColor = vec4(c * a, a * max(lit, 0.85)); return;
  }
  // 구름 덩이 — 가장자리는 부드럽게 · 결(노이즈) · 멀수록 엷게(지도 안개와 맞춘다)
  float n = noise(v_p.xy / 900.0) * 0.6 + noise(v_p.xy / 260.0) * 0.4;
  float a = v_col.a * (1.0 - smoothstep(0.45 + 0.25 * n, 1.0, r)) * (0.55 + 0.6 * n);
  float d = length(v_p - u_cam); a *= 1.0 - smoothstep(u_fade * 0.6, u_fade, d);
  vec3 c = v_col.rgb * u_light;
  gl_FragColor = vec4(c * a, a);
}`;
function _skyGl(gl) {
  if (sky.gl && sky.gl.gl === gl) return sky.gl;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('sky shader: ' + gl.getShaderInfoLog(o)); return o; };
  const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, SKY_VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, SKY_FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('sky link: ' + gl.getProgramInfoLog(prog));
  const L = n => gl.getAttribLocation(prog, n), U = n => gl.getUniformLocation(prog, n);
  sky.gl = { gl, prog, a: { pos: L('a_pos'), uv: L('a_uv'), col: L('a_col'), kind: L('a_kind') }, u: { mvp: U('u_mvp'), phase: U('u_phase'), light: U('u_light'), cam: U('u_cam'), fade: U('u_fade') }, buf: {} };
  return sky.gl;
}
// 한 점 10개 — 자리 3 · uv 2 · 색 4 · 종류 1
function _skyQuad(out, c, U, V, col, kind) {
  const P = (s, t) => [c[0] + U[0] * s + V[0] * t, c[1] + U[1] * s + V[1] * t, c[2] + U[2] * s + V[2] * t];
  [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(([s, t]) => out.push(...P(s, t), s, t, col[0], col[1], col[2], col[3], kind));
}
// 하늘을 향한 판 — 방향(az · el)으로 D 떨어진 곳에 반지름 r(m)
function _skySprite(out, az, el, r, col, kind) {
  const d = _skyDir(az, el), c = d.map(v => v * SKY_SPRITE_M);
  let U = [d[1], -d[0], 0]; const ul = Math.hypot(U[0], U[1]) || 1; U = U.map(v => v / ul);   // 오른쪽(수평)
  const V = [d[1] * U[2] - d[2] * U[1], d[2] * U[0] - d[0] * U[2], d[0] * U[1] - d[1] * U[0]].map(v => -v);   // 위
  _skyQuad(out, c, U.map(v => v * r), V.map(v => v * r), col, kind);
}
const SKY_STARS = (() => { const a = []; for (let i = 0; i < 700; i++) { const el = Math.asin(0.03 + 0.97 * _skyHash(i, 1, 41)) * R2D; a.push([_skyHash(i, 2, 43) * 360, el, Math.pow(_skyHash(i, 3, 47), 3)]); } return a; })();
function _skySprites() {
  const sun = sky.sun, moon = sky.moon, key = [env.tod, env.nvg, sun && sun.az.toFixed(1), sun && sun.el.toFixed(1), moon && moon.az.toFixed(1), moon && moon.el.toFixed(1), moon && moon.f.toFixed(2), sky.starK.toFixed(2), sky.sunK.toFixed(2)].join();
  if (key === sky.spriteKey && sky.sprites) return sky.sprites;
  const out = [], px = SKY_SPRITE_M * Math.tan(0.1 * D2R);
  if (sky.starK > 0.02) SKY_STARS.forEach(([az, el, b]) => { const k = (0.25 + 0.75 * b) * sky.starK; if (k > 0.08) _skySprite(out, az, el, px * (0.9 + 1.6 * b) * (env.nvg ? 1.6 : 1), [0.85, 0.9, 1, Math.min(1, k)], 0); });
  if (moon) { _skySprite(out, moon.az, moon.el, SKY_SPRITE_M * Math.tan(1.6 * D2R), [0.75, 0.78, 0.85, 0.35 * moon.k], 0); _skySprite(out, moon.az, moon.el, SKY_SPRITE_M * Math.tan(0.45 * D2R), [0.95, 0.94, 0.88, 1], 1); }
  if (sun && sky.sunK > 0.05) { _skySprite(out, sun.az, sun.el, SKY_SPRITE_M * Math.tan(4 * D2R), [1, 0.95, 0.8, 0.45 * sky.sunK], 0); _skySprite(out, sun.az, sun.el, SKY_SPRITE_M * Math.tan(0.6 * D2R), [1, 1, 0.95, sky.sunK], 0); }
  sky.spriteKey = key; sky.sprites = new Float32Array(out); sky.spriteN = out.length / 10; sky.spriteDirty = true;
  return sky.sprites;
}
// 구름 덩이 — 자리(anchor) 둘레 R 안 · 층마다 세 겹 · 높이는 그려진 땅 + (MSL − 실제 땅)
function _skyClouds(map) {
  const Ls = skyLayers(); if (!Ls.length) { sky.cloud = null; return null; }
  const now = performance.now(), R = SKY_R_M[(typeof map3dQuality !== 'undefined' && map3dQuality) || 'mid'] || 18000;
  const a0 = _skyGridNE(S.lat, S.lon), ak = Math.floor(a0.e / 4000) + ',' + Math.floor(a0.n / 4000);
  const key = ak + '|' + JSON.stringify(Ls) + '|' + env.tod;
  if (sky.cloud && key === sky.cloudKey && now - sky.cloudT < 8000) return sky.cloud;
  const anchor = { lat: S.lat, lon: S.lon }, A = _skyGridNE(anchor.lat, anchor.lon), ex = (typeof MAP3D_EXAG === 'number' && MAP3D_EXAG > 0) ? MAP3D_EXAG : 1;
  const out = [], kLon = mPerDegLon(37) / mPerDegLon(anchor.lat);
  const col = env.tod === 'DUSK' ? [[0.62, 0.55, 0.6], [0.95, 0.78, 0.7]] : [[0.72, 0.75, 0.8], [1, 1, 1]];
  Ls.forEach((L, i) => {
    const cx0 = Math.floor((A.e - R) / SKY_CELL_M), cx1 = Math.floor((A.e + R) / SKY_CELL_M), cy0 = Math.floor((A.n - R) / SKY_CELL_M), cy1 = Math.floor((A.n + R) / SKY_CELL_M);
    for (let ix = cx0; ix <= cx1; ix++) for (let iy = cy0; iy <= cy1; iy++) {
      const q = skyPatch(ix, iy, i, L); if (!q) continue;
      const e = (q.e - A.e) / kLon, n = q.n - A.n; if (Math.hypot(e, n) > R) continue;
      const [la, lo] = llOffM(anchor.lat, anchor.lon, n, e);
      let gd = 0; try { gd = Math.max(0, map3dGroundM(map, la, lo) || 0); } catch (er) { _swallow(er); }
      const gp = gd / ex, base = L.base * FT2M, top = Math.min(L.top, L.base + 6000) * FT2M;
      if (top <= gp) continue;
      [0, 0.5, 1].forEach((s, j) => {
        const h = Math.max(gp + 5, base + (top - base) * s), z = gd + (h - gp), rr = q.r * (j === 1 ? 1 : 0.85);
        const c = j === 0 ? col[0] : col[1];
        _skyQuad(out, [e, n, z], [rr, 0, 0], [0, rr, 0], [c[0], c[1], c[2], (L.cov === 'OVC' ? 0.75 : 0.6) * (j === 1 ? 1 : 0.8)], 2);
      });
    }
  });
  sky.cloudKey = key; sky.cloudT = now;
  sky.cloud = { anchor, data: new Float32Array(out), n: out.length / 10, dirty: true };
  return sky.cloud;
}
function _skyDrawBuf(G, name, data, n, dirty, mvp) {
  const gl = G.gl;
  if (!G.buf[name]) G.buf[name] = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, G.buf[name]);
  if (dirty) gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  [[G.a.pos, 3, 0], [G.a.uv, 2, 12], [G.a.col, 4, 20], [G.a.kind, 1, 36]].forEach(([l, k, o]) => { if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 40, o); });
  gl.uniformMatrix4fv(G.u.mvp, false, mvp);
  gl.drawArrays(gl.TRIANGLES, 0, n);
}
// 자리(lon · lat · 그려진 높이 m)에 놓은 동 · 북 · 위(m) 좌표 → 지도 투영
function _skyMvp(main, lon, lat, altM) {
  const mc = maplibregl.MercatorCoordinate.fromLngLat([lon, lat], altM), s = mc.meterInMercatorCoordinateUnits();
  return new Float32Array(_m4Mul(main, _m4From([[s, 0, 0], [0, -s, 0], [0, 0, s]], [mc.x, mc.y, mc.z])));
}
const SKY3D_LAYER = (typeof model3dLayer === 'function') ? model3dLayer('sky-3d', function (gl, main) {
  if (typeof S === 'undefined' || !sky.on) return;
  let G; try { G = _skyGl(gl); } catch (e) { _swallow(e); return; }
  const map = this.map, eye = envCamEye(map, null); if (!eye) return;
  gl.useProgram(G.prog);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  if (typeof _h3 !== 'undefined' && _h3 && _h3.vao && _h3.gl === gl) _h3.vao.bind(null);
  gl.uniform1f(G.u.phase, sky.moon ? sky.moon.f : 0.5);
  gl.uniform1f(G.u.light, env.tod === 'NIGHT' ? 0.1 + 0.25 * envMoonIllum() : env.tod === 'DUSK' ? 0.62 : 1);
  gl.uniform1f(G.u.fade, (envVisKm() > 0 ? Math.min(envVisKm() * 1000 * 1.3, 30000) : 30000));
  // 별 · 달 · 해 — 눈을 따라간다
  const sp = _skySprites();
  if (sky.spriteN) { gl.uniform3f(G.u.cam, 0, 0, 0); _skyDrawBuf(G, 'sp', sp, sky.spriteN, sky.spriteDirty, _skyMvp(main, eye.lng, eye.lat, eye.h)); sky.spriteDirty = false; }
  // 구름
  const C = _skyClouds(map);
  if (C && C.n) {
    const [nn, ee] = llNEm(C.anchor.lat, C.anchor.lon, eye.lat, eye.lng);
    gl.uniform3f(G.u.cam, ee, nn, eye.h);
    _skyDrawBuf(G, 'cl', C.data, C.n, C.dirty, _skyMvp(main, C.anchor.lon, C.anchor.lat, 0)); C.dirty = false;
  }
  gl.depthMask(true);
}) : null;

// ── 겹 캔버스 — 눈부심 · 바다 반짝임 ──
// 하늘 방향(az · el) → 화면 자리(px) — 지도 카메라(방위 · 피치 · 롤 · 세로 시야)로 셈한다(앞이 아니면 null)
function skyDirToScreen(m, az, el, W, H) {
  const B = (m.getBearing() || 0), P = (m.getPitch() || 0) - 90, Ro = (m.getRoll ? m.getRoll() || 0 : 0) * D2R;
  const f = _skyDir(B, P), r0 = [Math.cos(B * D2R), -Math.sin(B * D2R), 0];
  const u0 = [r0[1] * f[2] - r0[2] * f[1], r0[2] * f[0] - r0[0] * f[2], r0[0] * f[1] - r0[1] * f[0]];
  const c = Math.cos(Ro), s = Math.sin(Ro), r = r0.map((v, i) => v * c + u0[i] * s), u = u0.map((v, i) => v * c - r0[i] * s);
  const d = _skyDir(az, el), z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2]; if (z <= 0.02) return null;
  const fov = (m.getVerticalFieldOfView ? m.getVerticalFieldOfView() : 36.87) * D2R, F = (H / 2) / Math.tan(fov / 2);
  return { x: W / 2 + (d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / z * F, y: H / 2 - (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / z * F, cos: z };
}
function _skyFxEl() {
  const host = document.getElementById('map3d'); if (!host) return null;
  if (sky.fx && sky.fx.parentElement === host) return sky.fx;
  const cv = document.createElement('canvas'); cv.className = 'env-sky'; host.appendChild(cv); sky.fx = cv; return cv;
}
function skyFxFrame() {
  const m = (typeof _ml3d !== 'undefined') ? _ml3d : null;
  // 상태 — 해 · 달 · 별 세기(3D 층이 읽는다)
  const now = new Date(), alt = S.alt || 0, over = skyCoverAbove(alt);
  sky.sun = skySun(now); sky.moon = skyMoon(now);
  if (sky.moon) sky.moon.k = 1 - over;
  const vk = envVisKm() > 0 ? clamp(envVisKm() / 10, 0.15, 1) : 1;
  sky.sunK = sky.sun ? (1 - 0.92 * over) * vk * (env.tod === 'DUSK' ? 0.8 : 1) : 0;
  sky.glow = skyCityGlow();
  sky.starK = env.tod === 'NIGHT' ? (1 - 0.65 * envMoonIllum()) * (1 - 0.6 * sky.glow) * (1 - over) * vk * (env.nvg ? 1.4 : 1) : 0;
  sky.on = true;
  // NVG — 달빛 · 도시 불빛이 많을수록 밝고 알갱이가 적다
  const il = envMoonIllum() * (1 - 0.5 * over), nb = 1.05 + 0.6 * il + 0.25 * sky.glow;
  domSet(document.documentElement, '--nvg-b', nb.toFixed(2)); domSet(document.documentElement, '--nvg-grain', (0.36 - 0.18 * Math.min(1, il + sky.glow)).toFixed(2));
  // 3D 층 얹기(지도마다 한 번)
  if (m && SKY3D_LAYER && typeof _ml3dReady !== 'undefined' && _ml3dReady && m.getLayer && !m.getLayer('sky-3d')) {
    try { m.addLayer(Object.assign({}, SKY3D_LAYER), m.getLayer('heli-3d') ? 'heli-3d' : undefined); } catch (e) { _swallow(e); }
  }
  const cv = _skyFxEl(); if (!cv) return;
  const hid = !cv.parentElement || cv.parentElement.getClientRects().length === 0 || document.hidden;
  const sun = sky.sun;
  if (hid || !m || !m.getBearing || !sun || env.nvg || sky.sunK < 0.05 || _envCloudIn) { sky.glare = 0; sky.glint = 0; if (cv.width) cv.width = 0; return; }
  const rc = cv.parentElement.getBoundingClientRect(), f = canvasFit(cv, { w: rc.width, h: rc.height }); if (!f) return;
  const W = rc.width, H = rc.height, g = cv.getContext('2d'); g.setTransform(f.d, 0, 0, f.d, 0, 0); g.clearRect(0, 0, W, H);
  g.globalCompositeOperation = 'lighter';
  // 눈부심 — 해가 화면 가운데에 가까울수록(시선과 해 사이 각) · 번짐 + 렌즈 반사(해 → 가운데 → 맞은편)
  const p = skyDirToScreen(m, sun.az, sun.el, W, H);
  sky.glare = 0;
  if (p && p.x > -W * 0.3 && p.x < W * 1.3 && p.y > -H * 0.3 && p.y < H * 1.3) {
    const ang = Math.acos(clamp(p.cos, -1, 1)) * R2D, k = sky.sunK * Math.exp(-ang / 22);
    sky.glare = k;
    const R = H * (0.35 + 0.5 * k), gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, R);
    gr.addColorStop(0, `rgba(255,252,235,${0.95 * k})`); gr.addColorStop(0.08, `rgba(255,245,215,${0.55 * k})`); gr.addColorStop(1, 'rgba(255,240,210,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = `rgba(255,246,225,${0.16 * k})`; g.fillRect(0, 0, W, H);                       // 화면 전체가 뿌옇게
    const vx = W / 2 - p.x, vy = H / 2 - p.y;
    [[0.55, 0.05, '160,200,255'], [1.25, 0.035, '255,190,140'], [1.6, 0.07, '180,255,200'], [2.05, 0.025, '210,170,255']].forEach(([t, rr, c]) => {
      const x = p.x + vx * t, y = p.y + vy * t, rad = H * rr * (1 + t * 0.4), q = g.createRadialGradient(x, y, 0, x, y, rad);
      q.addColorStop(0, `rgba(${c},${0.22 * k})`); q.addColorStop(0.7, `rgba(${c},${0.12 * k})`); q.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = q; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
    });
  }
  // 바다 반짝임 — 해 반대 아래(반사 자리)가 바다면 · 해가 낮을수록 길게 · 해상 상태가 높을수록 넓게
  sky.glint = 0;
  if (sun.el > 2 && sun.el < 65) {
    const q = skyDirToScreen(m, sun.az, -sun.el, W, H);
    let eyeM = 300; try { eyeM = Math.max(20, radarAltFt() * FT2M); } catch (e) { _swallow(e); }
    const dM = Math.min(30000, eyeM / Math.tan(sun.el * D2R)), [la, lo] = llOffM(S.lat, S.lon, dM * Math.cos(sun.az * D2R), dM * Math.sin(sun.az * D2R));
    let sea = false; try { sea = _envSeaAt(la, lo) === true; } catch (e) { _swallow(e); }
    if (q && sea && q.x > -W * 0.2 && q.x < W * 1.2 && q.y > -H * 0.2 && q.y < H * 1.3) {
      const ang = Math.acos(clamp(q.cos, -1, 1)) * R2D, k = sky.sunK * Math.exp(-ang / 30) * (0.6 + 0.4 * (1 - sun.el / 65));
      sky.glint = k;
      const sea6 = clamp(+env.sea || 0, 0, 6), wx = H * (0.04 + 0.025 * sea6), wy = H * (0.1 + 0.25 * (1 - sun.el / 65));
      g.save(); g.translate(q.x, q.y); g.scale(1, wy / wx);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, wx); gr.addColorStop(0, `rgba(255,250,230,${0.8 * k})`); gr.addColorStop(1, 'rgba(255,250,230,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, wx, 0, 7); g.fill(); g.restore();
      const t = performance.now() / 1000, N = 30 + 12 * sea6;   // 반짝이는 점 — 물결마다 잠깐
      g.fillStyle = `rgba(255,255,245,${Math.min(1, 1.2 * k)})`;
      for (let i = 0; i < N; i++) {
        const ph = Math.floor(t * 6 + _skyHash(i, 9, 61) * 6); if (_skyHash(i, ph, 67) > 0.45) continue;
        const gx = (_skyHash(i, ph, 71) - 0.5) * 2.2 * wx, gy = (_skyHash(i, ph, 73) - 0.5) * 2.2 * wy;
        g.fillRect(q.x + gx, q.y + gy, 1.5 + 1.5 * _skyHash(i, ph, 79), 1.5);
      }
    }
  }
  g.globalCompositeOperation = 'source-over';
}
frameOn('envSky', () => { try { skyFxFrame(); } catch (e) { _swallow(e); } }, 30);   // 30Hz — 번지는 빛이라 그 이상은 필요 없다(바쁠 때 다른 박자를 막지 않게)
