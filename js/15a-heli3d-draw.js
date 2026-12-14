// 15-heli3d.js 에서 나눴다 — 그리기(WebGL) · 기체 진동 · 교통 · 공항 주기 기체 · SIM 외부 시점 · 1인칭 기수(모형은 15-heli3d.js)
// ── 그리기(WebGL) ──
const H3_VS = `
attribute vec3 a_pos; attribute vec3 a_nrm; attribute vec3 a_col; attribute float a_mat;
uniform mat4 u_mvp; uniform mat3 u_rot;
varying vec3 v_pos; varying vec3 v_nm; varying vec3 v_nw; varying vec3 v_col; varying float v_mat;
void main() {
  v_pos = a_pos; v_nm = a_nrm; v_nw = u_rot * a_nrm; v_col = a_col; v_mat = a_mat;
  gl_Position = u_mvp * vec4(a_pos, 1.0);
}`;
// 동체 도색 — 측면도의 띠·창 자리(모형 좌표 m)
const H3_FS = `
precision mediump float;
varying vec3 v_pos; varying vec3 v_nm; varying vec3 v_nw; varying vec3 v_col; varying float v_mat;
uniform vec3 u_light; uniform float u_alpha;
const vec3 WHITE  = vec3(${H3C.white.join(',')});
const vec3 RED    = vec3(${H3C.red.join(',')});
const vec3 YELLOW = vec3(${H3C.yellow.join(',')});
const vec3 BLUE   = vec3(${H3C.blue.join(',')});
const vec3 GLASS  = vec3(${H3C.glass.join(',')});
const vec3 RADOME = vec3(0.20, 0.215, 0.235);
bool inR(vec3 p, float x0, float x1, float z0, float z1) { return p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1; }
vec3 livery(vec3 p, vec3 n) {
  if (p.x > 8.86) return RADOME;                                   // 기수 레이돔
  if (abs(n.y) > 0.5) {                                            // 옆 창
    if (inR(p, 6.80, 7.70, 2.32, 3.18) || inR(p, 5.92, 6.72, 2.26, 3.14) ||
        inR(p, 5.06, 5.70, 2.06, 3.18) || inR(p, 7.08, 7.86, 1.32, 1.90)) return GLASS;
    if (inR(p, 2.22, 4.10, 2.08, 3.08)) {                          // 객실 큰 창 둘 — 파란 테
      if (inR(p, 2.30, 3.08, 2.16, 3.00) || inR(p, 3.24, 4.02, 2.16, 3.00)) return GLASS;
      return BLUE;
    }
  }
  if (n.x > 0.3 && p.x > 7.15 && p.z > 2.42 && p.z < 3.42 && abs(p.y) < 1.05) {   // 앞유리
    return abs(p.y) < 0.045 ? WHITE : GLASS;
  }
  float b1 = -1.6 + (3.45 - p.z) * 0.922;                          // 노랑 띠 앞 경계(비스듬히)
  float b2 = -3.73 + (3.45 - p.z) * 0.5;                           // 파랑 띠 앞 경계
  if (p.x < b2) return BLUE;
  if (p.x < b1) return YELLOW;
  if (p.z > 3.47 && p.x < 6.62) return RED;                        // 지붕 위 엔진 덮개
  return WHITE;
}
// Bell 206 — 흰 동체 · 앞 거품 유리 · 옆 문 창 · 파란 띠(창 아래)
vec3 bell(vec3 p, vec3 n) {
  if (p.x > 2.35 && p.z > 1.05) return GLASS;                                       // 앞 거품 유리
  if (abs(n.y) > 0.5 && p.x > 0.35 && p.x < 2.30 && p.z > 1.12 && p.z < 1.80) return GLASS;   // 옆 문 창
  if (p.z > 0.84 && p.z < 1.00 && p.x > -5.3) return BLUE;                           // 파란 띠
  return WHITE;
}
// R22 — 붉은 동체 · 짙은 거품 유리(앞 · 지붕 앞 · 문 창) · 문 기둥 · 옆 흰 줄
vec3 r22(vec3 p, vec3 n) {
  const vec3 TINT = vec3(0.34, 0.43, 0.52);                                                 // 옅은 청회색 유리
  bool side = abs(n.y) > 0.45;
  if (n.x > 0.25 && abs(p.y) < 0.022 && p.z > 0.88 && p.x > 1.30) return RED;              // 앞유리 가운데 기둥
  if (side && p.x > 1.02 && p.x < 1.09 && p.z > 0.80) return RED;                           // 문 앞 기둥
  if (p.x > 1.05 && p.z > 0.88) return TINT;                                                // 앞 거품 유리 · 지붕 앞
  if (side && p.x > 0.60 && p.x < 1.02 && p.z > 0.80 && p.z < 1.80) return TINT;            // 문 창(바닥 가까이까지)
  if (side && p.z > 0.68 && p.z < 0.73 && p.x > 0.50) return WHITE;                         // 옆 흰 줄
  return RED;
}
// 500MD 디펜더(육군) — 올리브 드랍 · 앞 거품 유리(아래 턱 창까지) · 문 창 · 문 기둥 · 기수 위 검은 눈부심 막이(15e-heli3d-md500.js)
vec3 md5Liv(vec3 p, vec3 n) {
  const vec3 OD = vec3(0.290, 0.318, 0.215);
  const vec3 TINT = vec3(0.30, 0.38, 0.40);
  bool side = abs(n.y) > 0.45;
  if (n.x > 0.25 && abs(p.y) < 0.02 && p.z > 0.70 && p.x > 1.50) return OD;                // 앞유리 가운데 기둥
  if (side && p.x > 1.22 && p.x < 1.30 && p.z > 0.60) return OD;                            // 문 앞 기둥
  if (p.x > 1.30 && p.z > 0.98) return TINT;                                                // 앞 거품 유리 · 지붕 앞
  if (p.x > 1.85 && p.z > 0.62 && p.z < 0.94 && abs(p.y) > 0.10) return TINT;             // 아래 턱 창(발밑)
  if (side && p.x > 0.30 && p.x < 1.20 && p.z > 1.08 && p.z < 1.86) return TINT;            // 문 창
  if (p.x > 0.95 && p.x < 1.30 && p.z > 1.90) return vec3(0.07, 0.075, 0.07);               // 눈부심 막이(앞유리 뒤 지붕)
  return OD;
}
// CN-235(해양경찰) — 흰 동체 · 조종석 창 · 객실 창 줄 · 뒤 동체 빨강 · 노랑 · 파랑 띠(비스듬히) · 검은 레이돔 끝
vec3 cnLiv(vec3 p, vec3 n) {
  if (p.x > 10.45) return vec3(0.12, 0.13, 0.15);
  if (p.x > 8.65 && p.x < 9.95 && p.z > 2.88 && p.z < 3.38) return GLASS;                              // 조종석 창
  if (abs(n.y) > 0.6 && p.z > 2.30 && p.z < 2.72 && p.x > -2.6 && p.x < 5.6 && fract((p.x + 10.0) / 0.85) < 0.48) return GLASS;   // 객실 창
  float d = p.x - (p.z - 0.9) * 0.35;
  if (d < -5.35) return BLUE;
  if (d < -4.85) return YELLOW;
  if (d < -4.35) return RED;
  return WHITE;
}
void main() {
  if (v_mat < -0.5) { gl_FragColor = vec4(v_col * u_alpha, u_alpha); return; }   // 스스로 빛나는 등(함정 수평 지시등)
  vec3 c = v_mat > 4.5 ? md5Liv(v_pos, normalize(v_nm)) : v_mat > 3.5 ? cnLiv(v_pos, normalize(v_nm)) : v_mat > 2.5 ? r22(v_pos, normalize(v_nm)) : v_mat > 1.5 ? bell(v_pos, normalize(v_nm)) : v_mat > 0.5 ? livery(v_pos, normalize(v_nm)) : v_col;
  vec3 nw = normalize(v_nw);
  float d = max(dot(nw, u_light), 0.0);
  float sky = 0.5 + 0.5 * nw.z;
  vec3 lit = c * (0.36 + 0.22 * sky + 0.52 * d);
  gl_FragColor = vec4(lit * u_alpha, u_alpha);
}`;
const H3_LIGHT = _h3Norm([0.32, -0.56, 0.77]);   // 해(남남동 · 높이 50°) — 동·북·위

let _h3 = null;          // { gl, prog, loc, parts: { body, rotor, tail, disc, tdisc }, vao }
let _h3Phase = 0, _h3TPhase = 0, _h3T = 0;
function _h3Upload(gl, arr) {
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
  return { buf, n: arr.length / 10 };
}
function _h3Shader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('heli3d shader: ' + gl.getShaderInfoLog(s));
  return s;
}
function _h3Init(gl) {
  if (_h3 && _h3.gl === gl) return _h3;
  const prog = gl.createProgram();
  gl.attachShader(prog, _h3Shader(gl, gl.VERTEX_SHADER, H3_VS));
  gl.attachShader(prog, _h3Shader(gl, gl.FRAGMENT_SHADER, H3_FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('heli3d link: ' + gl.getProgramInfoLog(prog));
  const loc = {
    pos: gl.getAttribLocation(prog, 'a_pos'), nrm: gl.getAttribLocation(prog, 'a_nrm'),
    col: gl.getAttribLocation(prog, 'a_col'), mat: gl.getAttribLocation(prog, 'a_mat'),
    mvp: gl.getUniformLocation(prog, 'u_mvp'), rot: gl.getUniformLocation(prog, 'u_rot'),
    light: gl.getUniformLocation(prog, 'u_light'), alpha: gl.getUniformLocation(prog, 'u_alpha'),
  };
  // 지도 엔진은 제 VAO 로 그린다 — 우리 것은 따로 두어 그 상태를 건드리지 않는다
  let vao = null;
  if (typeof gl.createVertexArray === 'function') {
    vao = { create: () => gl.createVertexArray(), bind: v => gl.bindVertexArray(v) };
  } else {
    const ext = gl.getExtension('OES_vertex_array_object');
    if (ext) vao = { create: () => ext.createVertexArrayOES(), bind: v => ext.bindVertexArrayOES(v) };
  }
  _h3 = { gl, prog, loc, vao, sets: {} };
  _h3.parts = _h3Set(_h3, H3_OWN);
  return _h3;
}
// 기종 하나의 부품(몸통 · 주로터 · 꼬리로터 · 도는 원판 둘)을 올려 둔다 — 처음 쓸 때 한 번
function _h3Set(h, ty) {
  if (h.sets[ty]) return h.sets[ty];
  const gl = h.gl, loc = h.loc, vao = h.vao, SP = H3_SPECS[ty];
  const parts = SP.props ? {   // 고정익 — 몸통 · 프로펠러 · 도는 원판(X 축)
    body: _h3Upload(gl, _h3BuildBody(ty)), gear: _h3Upload(gl, _h3BuildGearCN235()), prop: _h3Upload(gl, _h3BuildProp(SP)), pdisc: _h3Upload(gl, _h3BuildDisc(SP.pr, 'x')),
  } : {
    body: _h3Upload(gl, _h3BuildBody(ty)), rotor: _h3Upload(gl, _h3BuildRotor(SP)), tail: _h3Upload(gl, _h3BuildTail(SP)),
    disc: _h3Upload(gl, _h3BuildDisc(SP.rotor.r, 'z')), tdisc: _h3Upload(gl, _h3BuildDisc(SP.tail.r, 'y')),
    tip: _h3Upload(gl, _h3BuildTipRing(SP, 1)),
  };
  if (!SP.props) H3_CONE_LV.forEach((c, i) => { if (c) parts['rotorB' + i] = _h3Upload(gl, _h3BuildRotorBent(SP, c)); });   // 날개 처짐 · 원추(가운데 0 은 rotor)
  if (ty === 'as565') parts.gear = _h3Upload(gl, _h3BuildGearAS565());
  if (ty === 's92' && typeof _h3BuildGearS92 === 'function') parts.gear = _h3Upload(gl, _h3BuildGearS92());   // S-92 — 접이식 바퀴(15c-heli3d-s92.js)
  if (ty === 'kuh') { parts.hsl = _h3Upload(gl, _h3BuildHsl()); parts.hslOff = _h3Upload(gl, _h3BuildHslLens(false)); parts.hslOn = _h3Upload(gl, _h3BuildHslLens(true)); }
  Object.values(parts).forEach(p => {
    if (vao) { p.vao = vao.create(); vao.bind(p.vao); }
    gl.bindBuffer(gl.ARRAY_BUFFER, p.buf);
    const S4 = 40;
    [[loc.pos, 3, 0], [loc.nrm, 3, 12], [loc.col, 3, 24], [loc.mat, 1, 36]].forEach(([l, n, o]) => {
      if (l < 0) return;
      gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, S4, o);
    });
    if (vao) vao.bind(null);
  });
  h.sets[ty] = parts;
  return parts;
}
function _h3Draw(h, part, mvp, rot, alpha) {
  const gl = h.gl, loc = h.loc;
  if (h.vao) h.vao.bind(part.vao);
  else {
    gl.bindBuffer(gl.ARRAY_BUFFER, part.buf);
    [[loc.pos, 3, 0], [loc.nrm, 3, 12], [loc.col, 3, 24], [loc.mat, 1, 36]].forEach(([l, n, o]) => {
      if (l < 0) return;
      gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o);
    });
  }
  gl.uniformMatrix4fv(loc.mvp, false, mvp);
  gl.uniformMatrix3fv(loc.rot, false, rot);
  gl.uniform1f(loc.alpha, alpha);
  gl.drawArrays(gl.TRIANGLES, 0, part.n);
  if (h.vao) h.vao.bind(null);
  else [loc.pos, loc.nrm, loc.col, loc.mat].forEach(l => { if (l >= 0) gl.disableVertexAttribArray(l); });
}

// 4×4 행렬(열 우선 — WebGL 과 같다)
function _m4Mul(a, b) {
  const o = new Float64Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
    o[c * 4 + r] = s;
  }
  return o;
}
// 3×3(행 우선 배열 [[..],[..],[..]]) + 이동 → 4×4
function _m4From(R, t) {
  return Float64Array.from([R[0][0], R[1][0], R[2][0], 0, R[0][1], R[1][1], R[2][1], 0,
                            R[0][2], R[1][2], R[2][2], 0, t[0], t[1], t[2], 1]);
}
function _m3Mul(A, B) {
  return [0, 1, 2].map(r => [0, 1, 2].map(c => A[r][0] * B[0][c] + A[r][1] * B[1][c] + A[r][2] * B[2][c]));
}
// 모형(X 앞 · Y 오른쪽 · Z 위) → 동·북·위. 롤(오른쪽 날개 내림 +) → 피치(기수 듦 +) → 기수(북에서 시계)
function heli3dRot(hdg, pit, bnk) {
  const p = hdg * D2R, t = pit * D2R, f = bnk * D2R;
  const cp = Math.cos(p), sp = Math.sin(p), ct = Math.cos(t), st = Math.sin(t), cf = Math.cos(f), sf = Math.sin(f);
  const Rz = [[cp, sp, 0], [-sp, cp, 0], [0, 0, 1]];
  const Rx = [[1, 0, 0], [0, ct, -st], [0, st, ct]];
  const Ry = [[cf, 0, sf], [0, 1, 0], [-sf, 0, cf]];
  const P  = [[0, 1, 0], [1, 0, 0], [0, 0, 1]];   // (X, Y, Z) → (동 = Y, 북 = X, 위 = Z)
  return _m3Mul(_m3Mul(_m3Mul(Rz, Rx), Ry), P);
}

// 지금 그릴 자리 — 화면 속 기체 높이(05-gps.js simVisAlt: 그려진 땅 + AGL, 공중에서는
// 지형의 기복·타일 바뀜을 걸러서). SIM 1인칭 카메라와 같은 셈이라 함정 갑판·지면에 그대로
// 앉고, 산 위를 지나도 튀지 않는다.
// 외부 시점은 카메라를 잡을 때 잰 값을 그 프레임의 그림에도 그대로 쓴다(_h3PoseNow) —
// 둘을 따로 재면 그 사이 지형 타일이 바뀐 프레임에서 모형만 홀로 튄다.
let _h3PoseNow = null;      // { t, pose } — 외부 시점 카메라가 이번 프레임에 쓴 자리
function heli3dPose(map) {
  const v = simVisAlt(map);
  return { lon: S.lon, lat: S.lat, alt: v.alt, agl: v.agl, hdg: S.hdg, pit: S.pit || 0, bnk: S.bnk || 0 };
}

// 지금 이 모형을 그리는가 — SIM 1인칭에서는 눈이 기체 안에 있으므로 그리지 않는다
function heli3dShown() {
  if (typeof _ml3d === 'undefined' || !_ml3d || !_ml3dReady) return false;
  if (typeof simModeOn !== 'undefined' && simModeOn) return !!simExtView || !!simCamTx;   // 시점이 바뀌는 동안에도 보인다
  if (simExtView || simCamTx) return true;                                               // SIM 밖(절차 훈련판 · AFCS 비행)의 외부 시점
  if (ckCamOn()) return false;                                                           // Cockpit Mode 조종석 시야 — 제 몸 안이다
  return true;
}
// ── 기체 진동 — 1인칭 조종석 시야에 얹는 작은 흔들림(05-gps.js _ml3dSimCamera) ──
// 로터가 돌면(NR 40% 넘게) 늘 조금 떨리고, 전이 양력 구간(약 20kt)과 고속(110kt 넘게)에서 커진다.
// Bell 206 모드에서는 진동을 그리지 않는다.
// 하부 콘솔 AVCS(19-lower.js avcsActive — POWER ON · 공중)면 진동을 감지해 맞진동으로 거의 없앤다 · 땅 위(WOW)에서는 AVCS 와 상관없이 진동이 없다(눈 피로).
const VIB_BASE = 0.06, VIB_ETL = 0.22, VIB_HI = 0.006, AVCS_K = 0.04;   // AVCS 가 돌면 4% 만 남는다(느껴지지 않을 만큼)
function ckVibAmp() {
  if (acIs('b206')) return 0;             // Bell 206 — 진동 묘사 없음
  let nr = 100;
  try { nr = engParams().nr; } catch (e) { _swallow(e); }
  if (!(nr > 40)) return 0;
  // 땅 위(WOW — 전파고도 5ft 아래)에서는 AVCS 와 상관없이 떨지 않는다 — 눈이 피로하다
  try { if (typeof fuelWow === 'function' && fuelWow()) return 0; } catch (e) { _swallow(e); }
  const spd = Math.abs(S.spd || 0);
  let a = VIB_BASE + VIB_ETL * Math.exp(-Math.pow((spd - 20) / 8, 2)) + Math.max(0, spd - 110) * VIB_HI;
  a *= Math.min(1, nr / 100);
  // 팬더 — 흰수리 AVCS(19-lower.js · 흰수리 전원 · 위 콘솔 스위치)가 없어 진동이 그대로 실려 조종석 시야가 크게 떨렸다(흰수리의 약 25배).
  //   팬더는 로터 진동 흡수(허브 · 진동 흡수기)로 흰수리 AVCS 를 켠 만큼만 느껴지게 둔다
  //   KA-32 도 같다 — 하부 콘솔이 제 센터 콘솔(62b-ka32con.js)로 바뀐 뒤 흰수리 AVCS 스위치가 없어 진동이 그대로(흰수리의 25배) 실렸다.
  //   동축 반전 로터는 두 로터의 진동이 서로 상쇄되고 진동 흡수기가 있어 흰수리 AVCS 를 켠 만큼으로 둔다
  if (acIs('as565') || acIs('ka32')) a *= AVCS_K;
  else { try { if (typeof avcsActive === 'function' && avcsActive()) a *= AVCS_K; } catch (e) { _swallow(e); } }   // 공중(WOW 아님)에서만
  try { if (typeof iceVibAmp === 'function') a += iceVibAmp(); } catch (e) { _swallow(e); }   // 로터 착빙 — 고르지 않은 얼음 · 떨어질 때 큰 진동(29-env.js · AVCS 로도 다 못 없앤다)
  return a;
}
function ckVib() {
  if (!S.running) return { p: 0, y: 0 };            // 멈춰 있으면(PAUSE) 떨리지 않는다
  const a = ckVibAmp();
  if (!a) return { p: 0, y: 0 };
  const t = performance.now() / 1000;
  return { p: a * (Math.sin(2 * Math.PI * 7.3 * t) + 0.4 * Math.sin(2 * Math.PI * 11.9 * t)), y: a * 0.5 * Math.sin(2 * Math.PI * 5.1 * t + 1) };
}
// Cockpit Mode(07-sim.js cockpitStart) — SIM 이 꺼져 있어도 3D 단독 화면에서 1인칭 조종석 시야(05-gps.js _follow3d)
//   TEAM WORK 모니터의 ⊞(칵핏 · VENDOR · ATC 셋으로 나눈 화면 — 70-team.js teamCkCam)도 3D 창이 1인칭 조종석 시야
function ckCamOn() {
  if (typeof teamCkCam === 'function' && teamCkCam() && !(typeof simModeOn !== 'undefined' && simModeOn)) return true;
  return !!window._cockpitOn && !(typeof simModeOn !== 'undefined' && simModeOn) &&
         typeof _soloActive !== 'undefined' && _soloActive && _soloCurrent === 'm3d';
}
// 지금 1인칭 조종석 시야인가 — SIM 1인칭(외부 시점 · 전환 중 빼고) 또는 Cockpit Mode
function _ckFirst() {
  if (typeof simModeOn !== 'undefined' && simModeOn) return !simExtView && !simCamTx;
  return ckCamOn() && !simExtView && !simCamTx;
}

// 3×3 회전 → 법선 행렬(열 우선 Float32Array) — 헬기 · 함정 · 요구조자가 함께 쓴다
function rot3f(R) { return new Float32Array([R[0][0], R[1][0], R[2][0], R[0][1], R[1][1], R[2][1], R[0][2], R[1][2], R[2][2]]); }
// ── 3D 지도에 모형을 그리는 층(최적화 20) — 헬기 · 교통 · 함정(09f) · 요구조자(24-sar)가 함께 쓴다.
//   model3dLayer(id, draw(gl, main), onAdd?(map, gl)) — main 은 투영 행렬(16 개) · maplibre 판마다 다른 자리에서 꺼낸다.
//   draw 안의 this.map 은 그 지도(본 3D · CHIN · EO/IR 이 같은 층을 따로 얹는다)
function model3dLayer(id, draw, onAdd) {
  return {
    id, type: 'custom', renderingMode: '3d',
    onAdd(map, gl) { this.map = map; if (onAdd) try { onAdd(map, gl); } catch (e) { console.warn('[3D] ' + id + ':', e); } },
    render(gl, args) {
      const main = (args && args.defaultProjectionData && args.defaultProjectionData.mainMatrix) || (args && args.modelViewProjectionMatrix) || args;
      if (!main || main.length !== 16) return;
      draw.call(this, gl, main);
    },
  };
}
const HELI3D_LAYER = model3dLayer('heli-3d', function (gl, main) {
  if (!heli3dShown()) return;
  let h;
  try { h = _h3Init(gl); } catch (e) { _swallow(e); return; }
  // 로터는 시뮬 시간으로 돈다(멈추면 멈춘다 · 배속이면 빨리). GPS 는 실제 시간.
  const now = performance.now();
  const dt = _h3T ? Math.min(0.25, (now - _h3T) / 1000) : 0;
  _h3T = now;
  let k = 0;
  try {
    if (gpsMode) k = 1;
    else if (S.running) k = simSpeed * ((typeof simModeOn !== 'undefined' && simModeOn) ? Math.max(0, simNr) / 100 : 1);
  } catch (e) { k = S.running ? 1 : 0; }
  _h3Phase  = (_h3Phase  + dt * k * HELI3D_RPS * 2 * Math.PI) % (2 * Math.PI);
  _h3TPhase = (_h3TPhase + dt * k * HELI3D_TAIL_RPS * 2 * Math.PI) % (2 * Math.PI);

  const pc = _h3PoseNow;
  const pose = Object.assign({}, (pc && simExtView && now - pc.t < 60) ? pc.pose : heli3dPose(this.map));
  if (H3_CN) { try { pose.gear = cn.gearPos > 0.5; } catch (e) { _swallow(e); } }   // CN-235 — 착륙장치를 올렸으면 바퀴를 감춘다
  if (H3_PAN) { try { pose.gear = typeof panGearDown === 'function' ? panGearDown() : true; } catch (e) { _swallow(e); } }   // 팬더 — 바퀴 레버 UP 이면 감춘다
  if (H3_S92) { try { pose.gear = typeof s92GearDown === 'function' ? s92GearDown() : true; } catch (e) { _swallow(e); } }   // S-92 — 페디스털 LDG GEAR 손잡이 UP 이면 감춘다
  pose.cone = h3ConeNow(); pose.tipLt = h3TipLight(k > 0);   // 날개 처짐 · 원추 · 끝 등
  _h3DrawHeli(h, h.parts, H3_SPECS[H3_OWN], main, pose, _h3Phase, _h3TPhase, k > 0, h3HslAim());
  // 외부 등화(상부 콘솔 POSITION · ANTI COLLISION LTS)
  try {
    const st = extLightState(now / 1000);
    if (st.pts.length) _h3DrawLights(h, main, pose, HELI3D_LEN / Math.max(1, heli3dScreenLen(this.map)), st); else _h3LtScr = null;
  } catch (e) { _swallow(e); }
}, (map, gl) => _h3Init(gl));

// 헬기 한 대 그리기 — 부품(parts) · 치수(SP) · 자리(pose: lon · lat · alt(m, 화면 속) · hdg · pit · bnk) · 로터 위상
function _h3DrawHeli(h, parts, SP, main, pose, ph, tph, spin, aim) {
  const gl = h.gl, RO = SP.rotor, TA = SP.tail;
  const mc = maplibregl.MercatorCoordinate.fromLngLat([pose.lon, pose.lat], pose.alt);
  const s = mc.meterInMercatorCoordinateUnits();
  const R = heli3dRot(pose.hdg, pose.pit, pose.bnk);
  const toMerc = [[s, 0, 0], [0, -s, 0], [0, 0, s]];
  const base = _m4Mul(main, _m4From(_m3Mul(toMerc, R), [mc.x, mc.y, mc.z]));
  const rot3 = rot3f(R);
  const ca = Math.cos(-ph), sa = Math.sin(-ph);   // 위에서 볼 때 시계 방향
  const rotorM = _m4Mul(base, _m4From([[ca, -sa, 0], [sa, ca, 0], [0, 0, 1]], [RO.x, 0, RO.z]));
  const discM  = _m4Mul(base, _m4From([[1, 0, 0], [0, 1, 0], [0, 0, 1]], [RO.x, 0, RO.z + 0.01]));
  const cb = Math.cos(tph), sb = Math.sin(tph);
  const tailM  = _m4Mul(base, _m4From([[cb, 0, sb], [0, 1, 0], [-sb, 0, cb]], [TA.x, TA.y, TA.z]));
  const tdiscM = _m4Mul(base, _m4From([[1, 0, 0], [0, 1, 0], [0, 0, 1]], [TA.x, TA.y + 0.06 * Math.sign(TA.y), TA.z]));
  const rotR = (Rm) => {   // 부품의 회전까지 얹은 법선 회전
    const M = _m3Mul(R, Rm);
    return new Float32Array([M[0][0], M[1][0], M[2][0], M[0][1], M[1][1], M[2][1], M[0][2], M[1][2], M[2][2]]);
  };
  gl.useProgram(h.prog);
  gl.uniform3fv(h.loc.light, H3_LIGHT);
  const f32 = a => new Float32Array(a);
  _h3Draw(h, parts.body, f32(base), rot3, 1);
  if (parts.gear && pose.gear !== false) _h3Draw(h, parts.gear, f32(base), rot3, 1);   // 착륙장치(CN-235 · 팬더 — 올리면 감춘다)   // 착륙장치(올리면 감춘다)
  if (SP.props) {   // 고정익 — 프로펠러 둘(앞에서 볼 때 시계 방향) · 돌면 흐린 원판
    const cp = Math.cos(ph * 2), sp = Math.sin(ph * 2), Rp = [[1, 0, 0], [0, cp, -sp], [0, sp, cp]];
    SP.props.forEach(P => {
      _h3Draw(h, parts.prop, f32(_m4Mul(base, _m4From(Rp, [P.x, P.y, P.z]))), rotR(Rp), 1);
      if (spin) { gl.depthMask(false); _h3Draw(h, parts.pdisc, f32(_m4Mul(base, _m4From([[1, 0, 0], [0, 1, 0], [0, 0, 1]], [P.x + 0.02, P.y, P.z]))), rot3, 0.12); gl.depthMask(true); }
    });
    return;
  }
  // 날개 처짐 · 원추(pose.cone −1~+1 → 가까운 단계) — 없으면 돌면 원추 · 멈추면 처짐
  const cone = Number.isFinite(pose.cone) ? pose.cone : (spin ? 1 : -1);
  const ci = H3_CONE_LV.reduce((b, c, i) => Math.abs(c - cone) < Math.abs(H3_CONE_LV[b] - cone) ? i : b, 2);
  const rotorPart = parts['rotorB' + ci] || parts.rotor;
  _h3Draw(h, rotorPart, f32(rotorM), rotR([[ca, -sa, 0], [sa, ca, 0], [0, 0, 1]]), 1);
  // 동축 반전(Ka-32) — 위 로터는 반대로 돈다(날개 사이 반만큼 엇갈려 시작) · 꼬리로터가 없다
  let discM2 = null;
  if (SP.coax) {
    const q2 = Math.PI / (SP.rotor.blades || 3), c2 = Math.cos(ph + q2), s2 = Math.sin(ph + q2), R2 = [[c2, -s2, 0], [s2, c2, 0], [0, 0, 1]];
    _h3Draw(h, rotorPart, f32(_m4Mul(base, _m4From(R2, [RO.x, 0, RO.z + SP.coax]))), rotR(R2), 1);
    discM2 = _m4Mul(base, _m4From([[1, 0, 0], [0, 1, 0], [0, 0, 1]], [RO.x, 0, RO.z + SP.coax + 0.01]));
  }
  if (!SP.noTail) _h3Draw(h, parts.tail, f32(tailM), rotR([[cb, 0, sb], [0, 1, 0], [-sb, 0, cb]]), 1);
  // 외장형 탐조등 머리 — 방위(Z 축 · +오른쪽) 다음 고각(Y 축 · −아래)
  if (parts.hsl) {
    const A = aim || { az: 0, el: -90, lit: false }, za = A.az * D2R, ze = A.el * D2R;
    const cz = Math.cos(za), sz = Math.sin(za), ce = Math.cos(ze), se = Math.sin(ze);
    const Rh = _m3Mul([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]], [[ce, 0, -se], [0, 1, 0], [se, 0, ce]]);
    const hM = _m4Mul(base, _m4From(Rh, [H3_HSL.x, H3_HSL.y, H3_HSL.z])), hr = rotR(Rh);
    _h3Draw(h, parts.hsl, f32(hM), hr, 1);
    _h3Draw(h, A.lit ? parts.hslOn : parts.hslOff, f32(hM), hr, 1);
    // 렌즈의 화면 자리 — 29-env.js 빛줄기가 여기서 나간다(내 기체만 · aim 을 넘긴 것)
    if (aim) {
      const L = [H3_HSL.x + Rh[0][0] * 0.27, H3_HSL.y + Rh[1][0] * 0.27, H3_HSL.z + Rh[2][0] * 0.27], b = base, cv = gl.canvas;
      const w = b[3] * L[0] + b[7] * L[1] + b[11] * L[2] + b[15];
      _h3HslScr = w > 0 ? { t: performance.now(), x: (1 + (b[0] * L[0] + b[4] * L[1] + b[8] * L[2] + b[12]) / w) / 2 * (cv.clientWidth || cv.width),
                                                  y: (1 - (b[1] * L[0] + b[5] * L[1] + b[9] * L[2] + b[13]) / w) / 2 * (cv.clientHeight || cv.height) } : null;
    }
  }
  // 도는 원판은 흐리게 — 깊이는 쓰지 않는다(뒤의 것을 가리지 않게)
  if (spin) {
    gl.depthMask(false);
    _h3Draw(h, parts.disc, f32(discM), rot3, 0.08);
    if (discM2) _h3Draw(h, parts.disc, f32(discM2), rot3, 0.08);
    if (!SP.noTail) _h3Draw(h, parts.tdisc, f32(tdiscM), rot3, 0.16);
    // 날개 끝 등 — 밤 · 황혼 · 돌 때 끝이 그리는 띠(원추가 아닐 때는 끝 높이만큼 내린다)
    if (parts.tip && pose.tipLt) {
      const tz = (Math.max(0, cone) - 1) * (RO.r * 0.97) * Math.tan(H3_CONE_DEG * D2R);
      _h3Draw(h, parts.tip, f32(_m4Mul(base, _m4From([[1, 0, 0], [0, 1, 0], [0, 0, 1]], [RO.x, 0, RO.z + tz + 0.02]))), rot3, pose.tipLt);
    }
    gl.depthMask(true);
  }
}
// 날개 처짐 · 원추(−1~+1) — NR 이 낮으면 처지고(원심력이 펴 주지 못한다) · 돌면 양력(토크 ÷ 호버 토크)만큼 들린다
function h3ConeNow() {
  let nr = 0, tq = 0, hov = 60;
  try { nr = (typeof simModeOn !== 'undefined' && simModeOn) ? simNr : (S.running ? 100 : 0); } catch (e) { _swallow(e); }
  try { tq = S.tq || 0; hov = Math.max(30, hoverPowerTq()); } catch (e) { _swallow(e); }
  const n = clamp(nr / 100, 0, 1.1);
  if (n < 0.6) return -clamp(1 - n / 0.6, 0, 1);
  const k = clamp((n - 0.6) / 0.4, 0, 1);
  return k * clamp(tq / hov, 0, 1.2);
}
// 날개 끝 등 밝기(0 꺼짐) — 밤 · 황혼(맨눈) · 로터가 돌 때 — NVG 면 더 밝게 보인다
function h3TipLight(spin) {
  if (!spin || typeof env === 'undefined' || env.tod === 'DAY') return 0;
  return env.nvg ? 0.55 : env.tod === 'NIGHT' ? 0.35 : 0.2;
}

// ── 교통(33-train4.js traffic) — 다른 흰수리 · Bell 을 실제 모형으로 그린다(장주비행 · 항로비행) ──
//   위치는 250ms 마다 나아가므로(trafficStep) 그 사이는 속도 · 기수로 앞질러 그려 매끄럽게 한다.
//   높이는 내 기체와 같은 셈 — 그려진 땅(과장 배율) + 그 자리의 AGL. 15km 밖은 그리지 않는다(밤 불빛 · 점은 29-env.js).
const TFC3D_MAX_M = 15000;
function tfc3dActive() { return typeof traffic !== 'undefined' && traffic.length > 0; }
// ── 공항 주기 기체 — 가까운 공항(내 기체 12km 안)의 활주로마다 옆 주기장에 고를 수 있는 기종을 차례로 세워 둔다
//   S-92 · KA-32 · 흰수리(KUH-1CG) · Bell 206 · R22 · 팬더 · CN-235 — 고를 수 있는 일곱 기종(로터 · 프로펠러 멈춤 · TCAS 에는 없다)
//   활주로 가운데에서 왼쪽으로(활주로 폭 반 + 110m) · 활주로를 따라 기체 크기만큼 띄워 일곱 · 기수는 활주로 쪽
//   ENV '공항 주기 기체'(env.parked)로 끄고 켠다 · 내 기체가 서 있는 자리(40m 안)에는 두지 않는다
const PARKED_KM = 12, PARKED_OFF = 110;
// [기종, 활주로를 따라 가운데에서(m)] — S-92(로터 지름 17.2m · KA-32 와 11m 띄움) · KA-32(동축 로터 지름 15.9m · 흰수리와 11m 띄움) · 흰수리(로터 지름 14m) · Bell 206(10m) · R22(7.7m) · CN-235(날개폭 25.8m · 기수가 활주로 쪽이라 날개가 활주로를 따라 놓인다)
const PARKED_SLOTS = [['s92', -124], ['ka32', -96], ['kuh', -70], ['b206', -30], ['r22', -2], ['as565', 14], ['cn235', 45]];   // 팬더(로터 11.9m)
let _parkedKey = '', _parkedList = [];
function tfcParkedList() {
  if (typeof env !== 'undefined' && env.parked === false) return [];
  if (typeof RUNWAYS === 'undefined') return [];
  const near = [];
  for (const ap of RUNWAYS) {
    const r = ap.rwys && ap.rwys[0]; if (!r) continue;
    const la = (r.a[0] + r.b[0]) / 2, lo = (r.a[1] + r.b[1]) / 2;
    if (Math.hypot((la - S.lat) * (M_PER_DEG / 1000), (lo - S.lon) * (M_PER_DEG / 1000) * Math.cos(S.lat * D2R)) < PARKED_KM) near.push(ap);
  }
  const key = near.map(a => a.apt).join(',');
  if (key !== _parkedKey) {
    _parkedKey = key; _parkedList = [];
    near.forEach((ap, ai) => {
      const r = ap.rwys[0], kx = mPerDegLon(r.a[0]), ky = M_PER_DEG;
      const n = (r.b[0] - r.a[0]) * ky, e = (r.b[1] - r.a[1]) * kx, L = Math.hypot(n, e) || 1, u = { n: n / L, e: e / L }, lf = { n: u.e, e: -u.n };
      const off = (r.w || 45) / 2 + PARKED_OFF, la0 = (r.a[0] + r.b[0]) / 2, lo0 = (r.a[1] + r.b[1]) / 2;
      const hdgRwy = (Math.atan2(-lf.e, -lf.n) / D2R + 360) % 360;      // 활주로 쪽을 본다
      PARKED_SLOTS.forEach(([ac, along], j) => {
        const dn = lf.n * off + u.n * along, de = lf.e * off + u.e * along;
        _parkedList.push({ id: `${ap.apt}-${j}`, apt: ap.apt, ac, lat: la0 + dn / ky, lon: lo0 + de / kx, hdg: hdgRwy });
      });
    });
  }
  // 내 기체가 그 자리에 서 있으면(주기장에서 시작) 그 칸은 비운다
  return _parkedList.filter(p => Math.hypot((p.lat - S.lat) * M_PER_DEG, (p.lon - S.lon) * mPerDegLon(S.lat)) > 40);
}
const TFC3D_LAYER = model3dLayer('traffic-3d', function (gl, main) {
  const parked = (() => { try { return tfcParkedList(); } catch (e) { return []; } })();
  if (!tfc3dActive() && !parked.length) return;
  let h;
  try { h = _h3Init(gl); } catch (e) { _swallow(e); return; }
  // 주기 기체 — 그려진 땅 위(활주로 표고로 편 자리)에 · 로터 · 프로펠러는 멈춘 채(날개 자리만 조금씩 다르게)
  for (const p of parked) {
    const drawn = map3dGroundM(this.map, p.lat, p.lon);
    const ty = H3_SPECS[p.ac] ? p.ac : 'kuh', SP = H3_SPECS[ty];
    try { _h3DrawHeli(h, _h3Set(h, ty), SP, main, { lon: p.lon, lat: p.lat, alt: Math.max(0, drawn), hdg: p.hdg, pit: 0, bnk: 0, cone: -1 }, (p.id.length * 0.7) % 1.5, 0, false); } catch (e) { _swallow(e); }
  }
  if (!tfc3dActive()) return;
  const now = performance.now();
  const k = simRate();
  const ahead = (typeof _tfcT !== 'undefined' && _tfcT) ? Math.min(1, (now - _tfcT) / 1000) * k : 0;   // 지난 걸음 뒤로 흐른 시뮬 초
  const sec = now / 1000, ex = (typeof MAP3D_EXAG === 'number' && MAP3D_EXAG > 0) ? MAP3D_EXAG : 1;
  for (const t of traffic) {
    const d = ahead * t.spd / 3600, hr = t.hdg * D2R;                // NM
    const lat = t.lat + d * Math.cos(hr) / 60, lon = t.lon + d * Math.sin(hr) / 60 / Math.cos(t.lat * D2R);
    const dn = (lat - S.lat) * M_PER_DEG, de = (lon - S.lon) * mPerDegLon(S.lat);
    if (Math.hypot(dn, de) > TFC3D_MAX_M) continue;
    const drawn = map3dGroundM(this.map, lat, lon);
    const phys = Math.max(0, drawn / ex), altM = (t.alt + (t.vs || 0) * ahead / 60) * FT2M;
    const alt = Math.max(drawn, drawn + (altM - phys));
    const ty = H3_SPECS[t.ac] ? t.ac : 'kuh', SP = H3_SPECS[ty];
    // 로터 위상 — 다른 기기의 기체(TEAM WORK · 같은 하늘)는 id 가 글자라 더하면 NaN(날개가 안 그려졌다) — 한 번 정해 둔 수로
    const off = typeof t.id === 'number' ? t.id : (t.ph0 = t.ph0 || Math.random() * 2 * Math.PI);
    const ph = (sec * SP.rps * 2 * Math.PI + off) % (2 * Math.PI), tph = (sec * HELI3D_TAIL_RPS * 2 * Math.PI) % (2 * Math.PI);
    try { _h3DrawHeli(h, _h3Set(h, ty), SP, main, { lon, lat, alt, hdg: t.hdg, pit: t.pit || 0, bnk: t.bnk || 0, cone: 1, tipLt: h3TipLight(true) }, ph, tph, true); } catch (e) { _swallow(e); }
  }
});
// 3D 지도가 뜨면(04-map.js 의 load) 한 번 얹는다
function heli3dAddTo(map) {
  if (!map) return;
  if (!map.getLayer('heli-3d')) try { map.addLayer(Object.assign({}, HELI3D_LAYER)); } catch (e) { console.warn('[3D] heli layer:', e); }
  if (!map.getLayer('traffic-3d')) try { map.addLayer(Object.assign({}, TFC3D_LAYER)); } catch (e) { console.warn('[3D] traffic layer:', e); }
}
// 화면에 보이는 모형의 길이(px) — 너무 작으면 삼각형 표식을 같이 띄운다
function heli3dScreenLen(map) {
  map = map || _ml3d;
  try {
    const h = S.hdg * D2R, half = HELI3D_LEN / 2, cl = Math.cos(S.lat * D2R);
    const at = d => [S.lon + d * Math.sin(h) / (M_PER_DEG * cl), S.lat + d * Math.cos(h) / M_PER_DEG];
    const a = map.project(at(half)), b = map.project(at(-half));
    return Math.hypot(a.x - b.x, a.y - b.y);
  } catch (e) { return 0; }
}
// 매 프레임(04-map.js _update3dMarker) — 모형이 화면에 있으면 다시 그리게 한다
// (기체가 움직이거나 로터가 도는 동안 지도 카메라가 가만히 있어도 그림이 따라오게)
function heli3dTick() {
  // 교통 모형이 날고 있으면 매 프레임 다시 그린다(내 모형이 안 보이는 1인칭 · 조종석에서도)
  try { if (tfc3dActive() && S.running && _map3dShown()) { _ml3d.triggerRepaint(); return; } } catch (e) { _swallow(e); }
  if (!heli3dShown() || !_map3dShown()) return;
  const sim = ((typeof simModeOn !== 'undefined') && simModeOn) || simExtView;
  let blink = false; try { blink = extLightState().blink; } catch (e) { _swallow(e); }   // 멈춰 있어도 깜빡이는 등은 그린다
  if (!(S.running || gpsMode || sim || blink)) return;
  // 화면 밖에 있으면 다시 그릴 까닭이 없다(지도를 손으로 옮겨 다른 곳을 볼 때)
  if (!sim) {
    try {
      const p = _ml3d.project([S.lon, S.lat]), c = _ml3d.getContainer();
      if (p.x < -200 || p.y < -200 || p.x > c.clientWidth + 200 || p.y > c.clientHeight + 200) return;
    } catch (e) { _swallow(e); }
  }
  try { _ml3d.triggerRepaint(); } catch (e) { _swallow(e); }
}

// ── SIM 외부 시점 ──
// 뒤에서 따라가며 내 헬기를 본다. 시야 둘러보기(B0 + 햇)는 헬기를 축으로 카메라를 돌린다
// — ◀▶ 로 둘레를 돌고 ▲▼ 로 위아래로 오르내린다. 놓으면 다시 뒤로 돌아온다.
let simExtView = false;
const EXT_DIST = HELI3D_LEN * 2;     // 헬기 가운데까지의 거리(m) — 전장의 두 배(가로로 넓은 창)
const EXT_SPAN = HELI3D_LEN * 2.2;     // 화면 가로에 들어올 폭(m) — 좁은(세로로 긴) 창이면 그만큼 물러선다
const EXT_ELEV = 12;     // 내려다보는 각(°)
const EXT_TGT_Z = H3_B206 ? 1.4 : 2.5;   // 바라보는 곳 — 바닥에서 2.5m(동체 가운데)
let _extFloor = null, _extFloorT = 0;
// 외부 시점 카메라 조작(3D 창 EXT 아래 버튼) — 헬기를 축으로 1° 씩 돌고(◀▶), 위아래(▲▼),
// 거리(− 가까이 · + 멀리), DEFAULT(뒤에서 기본 거리·각). 누르고 있으면 이어 간다.
const EXT_ZOOM_STEP = 1.1, EXT_ZOOM_MIN = 0.5, EXT_ZOOM_MAX = 25;
let extCam = { yaw: 0, elev: 0, zoom: 1 };
// 둘레 · 높이 · 거리를 기억한다 — 다음에 EXT 를 켜도 그 자리에서(DEFAULT 로 지운다)
try { const v = lsJson('extCam', null); if (v && [v.yaw, v.elev, v.zoom].every(Number.isFinite)) extCam = { yaw: v.yaw, elev: v.elev, zoom: clamp(v.zoom, 0.5, 25) }; } catch (e) { _swallow(e); }
function _extCamSave() { lsSetJson('extCam', extCam); }
function extCamStep(dir) {
  if (dir === 'L') extCam.yaw = normAS(extCam.yaw - 1);
  else if (dir === 'R') extCam.yaw = normAS(extCam.yaw + 1);
  else if (dir === 'U') extCam.elev = Math.min(85 - EXT_ELEV, extCam.elev + 1);
  else if (dir === 'D') extCam.elev = Math.max(-5 - EXT_ELEV, extCam.elev - 1);
  else if (dir === 'IN') extCam.zoom = Math.max(EXT_ZOOM_MIN, extCam.zoom / EXT_ZOOM_STEP);
  else if (dir === 'OUT') extCam.zoom = Math.min(EXT_ZOOM_MAX, extCam.zoom * EXT_ZOOM_STEP);
  try { if (_ml3d) _applyFollow(); } catch (e) { _swallow(e); }
  updateExtCamInfo();
}
function extCamDefault() { extCam = { yaw: 0, elev: 0, zoom: 1 }; _extCamSave(); try { if (_ml3d) _applyFollow(); } catch (e) { _swallow(e); } updateExtCamInfo(); }
const _extRep = repeatTimer();
function extCamHold(dir) { extCamStep(dir); _extRep(() => extCamStep(dir), 50, 350); }
function extCamStop() { _extRep.stop(); }
function updateExtCamInfo() {
  _extCamSave();
  const el = document.getElementById('extcam-info');
  if (el) el.textContent = `${Math.round((extCam.yaw + 360) % 360)}° · ${EXT_ELEV + extCam.elev}° · ×${extCam.zoom.toFixed(1)}`;
}
document.addEventListener('pointerup', extCamStop);
document.addEventListener('pointercancel', extCamStop);   // 외부 시점 카메라의 바닥(그려진 땅 + 3m, 걸러서)
// ── 1인칭 ⇄ 외부 시점 전환 효과 ── 같은 시선에서 뒤로 쑥 물러나며 헬기가 앞으로 나오고(→ EXT),
// 거꾸로 헬기 조종석으로 쑥 빨려 들어간다(→ 1인칭). 시점(simExtView)은 곧바로 바뀌고, 카메라만
// SIM_CAM_TX_MS 동안 두 자리 사이를 부드럽게 옮긴다(05-gps.js _ml3dSimCamera).
const SIM_CAM_TX_MS = 900;
let simCamTx = null;            // { toExt, t0 }
function simCamTxK() {
  if (!simCamTx) return 1;
  const x = Math.min(1, (performance.now() - simCamTx.t0) / SIM_CAM_TX_MS);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;   // 천천히 시작해 천천히 멎는다
}
function _simCamTxStart(toExt) {
  if (!(((typeof simModeOn !== 'undefined' && simModeOn) || ckCamOn()) && _ml3d && _map3dShown())) { simCamTx = null; return; }
  simCamTx = { toExt, t0: performance.now() };
  frameOn('simCamTx', () => {   // 한 그림 박자(00-sched · 단순화 23 — 두 번 눌러도 한 줄만 돈다)
    if (!simCamTx) { frameOff('simCamTx'); return; }
    try { _applyFollow(); } catch (e) { _swallow(e); }
    if (performance.now() - simCamTx.t0 >= SIM_CAM_TX_MS) {
      simCamTx = null; frameOff('simCamTx');
      try { syncChinView(); } catch (e) { _swallow(e); }          // 조종석에 들어선 뒤에 기수
      try { _applyFollow(); } catch (e) { _swallow(e); }
    }
  });
}
function toggleExtView(on) {
  const was = simExtView;
  simExtView = (typeof on === 'boolean') ? on : !simExtView;
  if (simExtView !== was) _simCamTxStart(simExtView);
  // SIM 밖에서도 쓴다(절차 훈련판 · AFCS 로 나는 비행) — 카메라가 헬기를 따라가야 하므로 추종을 켠다
  try { if (simExtView && typeof followMode !== 'undefined' && !followMode) toggleFollow(); } catch (e) { _swallow(e); }
  try { if (typeof simLookReset === 'function') simLookReset(); } catch (e) { _swallow(e); }
  try { syncChinView(); } catch (e) { _swallow(e); }
  try { pfdOverlaySync(); } catch (e) { _swallow(e); }
  try { if (_ml3d) _ml3d.triggerRepaint(); } catch (e) { _swallow(e); }
  requestAnimationFrame(() => { try { if (_ml3d) _applyFollow(); } catch (e) { _swallow(e); } });
}
function heli3dExtCamera() {
  if (!_ml3d) return;
  try { if (_ml3d.getCenterClampedToGround && _ml3d.getCenterClampedToGround()) _ml3d.setCenterClampedToGround(false); }
  catch (e) { _swallow(e); }
  const p = heli3dExtPose();
  if (!p) return;
  try { _ml3d.jumpTo(_ml3dCamOptions(p.lon, p.lat, p.alt, p.bearing, p.pitch, p.roll, p.dist)); }
  catch (e) { _swallow(e); }
}
// 외부 시점 카메라 자리·방향(헬기 뒤 조금 위에서 헬기를 겨눈다) — 시점 전환 효과도 쓴다
function heli3dExtPose() {
  if (!_ml3d) return null;
  const pose = heli3dPose();
  _h3PoseNow = { t: performance.now(), pose };
  let look = { yaw: 0, pitch: 0 };
  try { if (typeof simLookStep === 'function') look = simLookStep(); } catch (e) { _swallow(e); }
  const az = normA(pose.hdg + look.yaw + extCam.yaw);
  let el = clamp(EXT_ELEV + extCam.elev - look.pitch, -5, 85);   // 햇 ▲ = 올려다본다(카메라가 내려간다)
  const tgtAlt = pose.alt + EXT_TGT_Z;
  // 창의 가로 시야각으로 거리를 정한다 — 헬기 전체(와 앞뒤 여유)가 가로에 들어오게
  const box = _ml3d.getContainer();
  let fov = 36.87;
  try { if (Number.isFinite(_ml3d.transform.fov)) fov = _ml3d.transform.fov; } catch (e) { _swallow(e); }
  const hHalf = Math.atan(Math.tan(fov / 2 * D2R) * (box.clientWidth || 1) / (box.clientHeight || 1));
  const R = Math.max(EXT_DIST, EXT_SPAN / 2 / Math.tan(hHalf)) * extCam.zoom;
  let horiz = R * Math.cos(el * D2R), up = R * Math.sin(el * D2R);
  const cl = Math.cos(pose.lat * D2R);
  const camLon = pose.lon - horiz * Math.sin(az * D2R) / (M_PER_DEG * cl);
  const camLat = pose.lat - horiz * Math.cos(az * D2R) / M_PER_DEG;
  // 카메라가 땅(그려진 지형) 아래로 들어가지 않게 — 그만큼 들어 올리고 다시 헬기를 겨눈다.
  // 그 바닥은 부드럽게 따라간다(능선을 넘는 순간 카메라가 덜컥 뛰지 않게 — 오를 때는
  // 빨리, 내릴 때는 천천히).
  const gnd = map3dGroundM(_ml3d, camLat, camLon);
  const now = performance.now();
  const dt = _extFloorT ? Math.min(0.25, (now - _extFloorT) / 1000) : 0;
  _extFloorT = now;
  const fTgt = Number.isFinite(gnd) ? gnd + 3 : -Infinity;
  if (_extFloor === null || !Number.isFinite(_extFloor) || !(dt > 0) || !Number.isFinite(fTgt)) _extFloor = fTgt;
  else _extFloor += (fTgt - _extFloor) * Math.min(1, dt / (fTgt > _extFloor ? 0.25 : 1.0));
  let camAlt = tgtAlt + up;
  if (Number.isFinite(_extFloor) && camAlt < _extFloor) {
    camAlt = _extFloor;
    el = Math.atan2(camAlt - tgtAlt, horiz) / D2R;
  }
  const dist = Math.hypot(horiz, camAlt - tgtAlt);
  const pitch = clamp(90 - el, 0, 180);
  return { lon: camLon, lat: camLat, alt: camAlt, bearing: az, pitch, roll: 0, dist };
}

// ── 1인칭의 기수(nose) ──
// 조종석에서 앞을 보면 앞유리 아래 가운데로 내 헬기의 기수가 보인다. 1인칭 화면 아래
// 가운데에 높이 1/10 만큼 그린다(index.html #sim-nose). 기수는 기체에 붙어 있으므로
// 자세·뱅크가 바뀌어도 화면에서 그 자리 그대로다(카메라가 기체와 함께 기운다).
// 둘러보기(B0 + 햇)로 고개를 돌리면 그만큼 화면 밖으로 비켜 간다.
function heli3dNoseSync(look) {
  const el = document.getElementById('sim-nose');
  if (!el) return;
  const want = _ckFirst() && !!_ml3d && _map3dShown();
  const ck = want && ckpitWanted();                       // 조종석 패널이 덮으면 기수는 감춘다(패널 아래에 가려 보이지 않는다)
  const showNose = want && !ck;
  if (el.classList.contains('show') !== showNose) el.classList.toggle('show', showNose);
  if (!want) { ckpitSync(null); return; }
  const H = (_ml3d && _ml3d.getContainer().clientHeight) || 600;
  let fov = 36.87;
  try { if (Number.isFinite(_ml3d.transform.fov)) fov = _ml3d.transform.fov; } catch (e) { _swallow(e); }
  const ppd = H / fov;                                    // 1° 가 화면에서 몇 px
  const dx = -((look && look.yaw) || 0) * ppd, dy = ((look && look.pitch) || 0) * ppd;
  const tf = `translate(calc(-50% + ${dx.toFixed(1)}px), ${dy.toFixed(1)}px)`;
  if (el.style.transform !== tf) el.style.transform = tf;
  ckpitSync(`translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`);
}
