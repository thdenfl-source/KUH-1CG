'use strict';
// ══════════════════════════════════════════════════════
// 16b-sndfx.js — 소리 효과 · 게임패드 진동(16-sound.js 다음 조각 · SIM 파일)
//   ⑱ 블레이드 슬랩(BVI) — 날개가 앞 날개의 끝 와류를 때리는 '탁탁탁' 소리: 40~80kt · 300~900fpm 강하(가운데 60kt · 600fpm 에서 가장 크다) ·
//      급선회 · 급한 당김(하중배수 1.3 넘음)에서도 · 날개가 지나는 박자(NR × 날개 수)로 짧은 울림을 앞서 걸어 둔다
//   ⑱ 다른 항공기 소리 — 가까운 교통(33-train4.js traffic · 같은 하늘) 셋까지 · 좌우 자리(스테레오 · 내 기수 기준 방위) ·
//      거리(가까울수록 크게) · 도플러(다가오면 높게 · 멀어지면 낮게 — 343 / (343 − 다가오는 빠르기))
//   ㉖ 게임패드 진동 — 로터 진동(NR 낮음) · VNE 가까이 · 난류 · 블레이드 슬랩 · 바퀴 닿음(강한 착지) · ⚙ 설정 → 조종 장치 '게임패드 진동'(처음 켬 ·
//      진동 장치가 있는 패드만 — Chrome · Edge 의 vibrationActuator)
//   소리는 🔊 SOUND 를 켰을 때만(같은 소리 장치 · 크기 단추를 따른다)
// ══════════════════════════════════════════════════════
const FX_BLADES = { aw189: 4, b206: 2, r22: 2, md500: 5, s92: 4, ka32: 6, as565: 4 };   // 날개 수(동축은 둘을 합친다)
const FX_RPS = { aw189: 4.6, b206: 6.6, r22: 8.5, md500: 8.2, s92: 4.3, ka32: 4.5, as565: 5.9 };   // 로터 회전(초당 · 100% NR · 대략)
const FX_SOUND_C = 343, FX_TFC_N = 3, FX_TFC_M = 5500;
const fx = { bvi: 0, slapAt: 0, slapBuf: null, bus: null, tfc: new Map(), rumbleOn: lsGet('joyRumble', '1') !== '0', rumble: { s: 0, w: 0 }, rumbleT: 0, gnd: true, vs0: 0, bump: 0 };

// ── 블레이드 슬랩 세기(0~1) ──
function _fxBell(x, a, b) { const m = (a + b) / 2, h = (b - a) / 2; return clamp(1 - Math.pow((x - m) / h, 2), 0, 1); }
function sndBviK(ias = S.spd || 0, vs = S.vs || 0, n = (typeof aero !== 'undefined' ? aero.n : 1), onGnd = false) {
  if (onGnd) return 0;
  const desc = _fxBell(ias, 35, 85) * _fxBell(-vs, 200, 1000);   // 강하 BVI
  const man = clamp((n - 1.25) / 0.35, 0, 1) * clamp((ias - 50) / 30, 0, 1);   // 급선회 · 당김
  return clamp(Math.max(desc, man), 0, 1);
}
// 다른 항공기 소리 — 좌우 자리(−1 왼쪽 … +1 오른쪽) · 거리 감쇠 · 도플러 비
function sndPan(relBrg) { return clamp(Math.sin(relBrg * D2R), -1, 1); }
function sndAtten(dM) { return clamp(Math.pow(300 / Math.max(300, dM), 1.4), 0, 1); }
function sndDoppler(closeMs) { return FX_SOUND_C / (FX_SOUND_C - clamp(closeMs, -150, 150)); }

function _fxBus() {
  if (typeof _snd === 'undefined' || !_snd || !_snd.ctx) return null;
  if (fx.bus && fx.bus.context === _snd.ctx) return fx.bus;
  const ctx = _snd.ctx, g = ctx.createGain(); g.gain.value = 0; g.connect(ctx.destination); fx.bus = g;
  // 슬랩 한 번 — 30ms 낮게 울리는 잡음(아래로 떨어지는 덩어리)
  const n = Math.round(ctx.sampleRate * 0.03), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  let y = 0; for (let i = 0; i < n; i++) { const k = i / n; y = y * 0.82 + (Math.random() * 2 - 1) * 0.18; d[i] = (y * 3 + Math.sin(i / ctx.sampleRate * 2 * Math.PI * 90) * 0.6) * Math.pow(1 - k, 2.2) * (k < 0.04 ? k / 0.04 : 1); }
  fx.slapBuf = b; fx.slapAt = 0;
  return g;
}
// 날개가 지나는 박자로 짧은 울림을 0.15초 앞까지 걸어 둔다
function _fxSlap(k) {
  const ctx = _snd.ctx, now = ctx.currentTime, ac = AC_TYPE, nr = clamp((typeof simNr === 'number' ? simNr : 100) / 100, 0.3, 1.2);
  const per = 1 / ((FX_RPS[ac] || 4.6) * nr * (FX_BLADES[ac] || 4));
  if (fx.slapAt < now) fx.slapAt = now + 0.02;
  while (fx.slapAt < now + 0.15) {
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = fx.slapBuf; src.playbackRate.value = 0.9 + 0.2 * Math.random();
    g.gain.value = 0.9 * k * (0.75 + 0.25 * Math.random());
    src.connect(g); g.connect(fx.bus); src.start(fx.slapAt);
    fx.slapAt += per;
  }
}
// 다른 항공기 한 대의 소리 — 잡음 → 대역 거르개(로터 소리) · 날개 박자로 크기를 흔든다(LFO) · 좌우 자리
function _fxTfcVoice(ctx) {
  const n = ctx.sampleRate, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = b; src.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 180; bp.Q.value = 1.2;
  const am = ctx.createGain(); am.gain.value = 0.5;
  const lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 18; const lg = ctx.createGain(); lg.gain.value = 0.45; lfo.connect(lg); lg.connect(am.gain);
  const g = ctx.createGain(); g.gain.value = 0;
  const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  src.connect(bp); bp.connect(am); am.connect(g); if (pan) { g.connect(pan); pan.connect(fx.bus); } else g.connect(fx.bus);
  src.start(); lfo.start();
  return { src, bp, lfo, g, pan, d: null, kill() { try { src.stop(); lfo.stop(); g.disconnect(); } catch (e) { _swallow(e); } } };
}
function _fxTfcStep(dt) {
  const ctx = _snd.ctx, t = ctx.currentTime, list = (typeof traffic !== 'undefined' ? traffic : []);
  const near = list.map(a => { const [n, e] = llNEm(S.lat, S.lon, a.lat, a.lon), dh = ((a.alt || 0) - (S.alt || 0)) * FT2M; return { a, n, e, d: Math.hypot(n, e, dh) }; })
    .filter(x => x.d < FX_TFC_M).sort((p, q) => p.d - q.d).slice(0, FX_TFC_N);
  const keep = new Set(near.map(x => x.a.id));
  for (const [id, v] of fx.tfc) if (!keep.has(id)) { v.g.gain.setTargetAtTime(0, t, 0.3); setTimeout(() => v.kill(), 1500); fx.tfc.delete(id); }
  for (const x of near) {
    let v = fx.tfc.get(x.a.id); if (!v) { v = _fxTfcVoice(ctx); fx.tfc.set(x.a.id, v); }
    const close = v.d == null || dt <= 0 ? 0 : (v.d - x.d) / dt; v.d = x.d;   // 다가오는 빠르기(m/s)
    const rel = Math.atan2(x.e, x.n) * R2D - (S.hdg || 0), dop = sndDoppler(close), big = (x.a.ac === 's92' || x.a.ac === 'ka32') ? 0.8 : 1;
    v.bp.frequency.setTargetAtTime(180 * dop * big, t, 0.2);
    v.lfo.frequency.setTargetAtTime(18 * dop * big, t, 0.2);
    v.g.gain.setTargetAtTime(0.55 * sndAtten(x.d), t, 0.2);
    if (v.pan) v.pan.pan.setTargetAtTime(sndPan(rel), t, 0.1);
  }
}
let _fxT = performance.now();
function fxTick() {
  const now = performance.now(), dt = Math.min(0.5, (now - _fxT) / 1000); _fxT = now;
  let onGnd = true; try { onGnd = !simModeOn || sndOnGround(); } catch (e) { _swallow(e); }
  fx.bvi = (typeof simModeOn !== 'undefined' && simModeOn && S.running) ? sndBviK(S.spd, S.vs, aero.n, onGnd) : 0;
  // 착지 충격 — 공중 → 땅이 된 박자의 강하율
  if (fx.gnd === false && onGnd) fx.bump = clamp(-fx.vs0 / 600, 0, 1);
  fx.gnd = onGnd; fx.vs0 = S.vs || 0;
  try { fxRumbleStep(dt); } catch (e) { _swallow(e); }
  if (typeof sndOn === 'undefined' || !sndOn || !_fxBus()) return;
  const t = _snd.ctx.currentTime;
  fx.bus.gain.setTargetAtTime(sndVolGain() * 0.9, t, 0.2);
  if (fx.bvi > 0.03) _fxSlap(fx.bvi);
  _fxTfcStep(dt);
}

// ── ㉖ 게임패드 진동 ──
// 세기(0~1) — strong: 큰 진동(낮은 떨림) · weak: 작은 진동(빠른 떨림)
function fxRumbleLevels() {
  if (typeof simModeOn === 'undefined' || !simModeOn || !S.running) return { s: 0, w: 0 };
  const nr = typeof simNr === 'number' ? simNr : 100, vne = (typeof simVne === 'function' ? simVne() : 150) || 150;
  const nrK = clamp((95 - nr) / 20, 0, 1);                       // NR 처짐 — 로터 떨림
  const vneK = clamp((S.spd - 0.92 * vne) / (0.1 * vne), 0, 1);  // VNE 가까이 — 기체 떨림
  const tb = (typeof simTurb !== 'undefined') ? clamp(Math.hypot(simTurb.r, simTurb.p) / 6, 0, 1) : 0;
  const s = clamp(Math.max(nrK, 0.7 * tb, fx.bump), 0, 1), w = clamp(Math.max(vneK, fx.bvi * 0.9, 0.4 * tb), 0, 1);
  return { s, w };
}
function fxRumbleStep(dt) {
  fx.bump = Math.max(0, fx.bump - dt * 2.5);
  const L = fx.rumble = fxRumbleLevels();
  if (!fx.rumbleOn || (L.s < 0.04 && L.w < 0.04)) return;
  const now = performance.now(); if (now - fx.rumbleT < 110) return; fx.rumbleT = now;
  let pads = []; try { pads = joyPads(); } catch (e) { return; }
  const p = pads.find(q => q && q.index === joyActiveIdx) || pads[0];
  const va = p && (p.vibrationActuator || (p.hapticActuators && p.hapticActuators[0]));
  if (!va) return;
  try {
    if (va.playEffect) va.playEffect('dual-rumble', { duration: 140, strongMagnitude: L.s, weakMagnitude: L.w }).catch(e => _swallow(e));
    else if (va.pulse) va.pulse(Math.max(L.s, L.w), 140);
  } catch (e) { _swallow(e); }
}
function fxRumbleToggle(v) { fx.rumbleOn = v === undefined ? !fx.rumbleOn : !!v; lsSet('joyRumble', fx.rumbleOn ? '1' : '0'); return fx.rumbleOn; }
appReady(() => setRowAdd({ id: 'rumble', t: '게임패드 진동', cat: 'ctl', ctl: '조이스틱 · 게임패드', tog: 1, get: () => fx.rumbleOn, do: v => fxRumbleToggle(v),
  sub: '로터 떨림(NR 낮음) · VNE 가까이 · 난류 · 블레이드 슬랩 · 강한 착지 — 진동 장치가 있는 패드만(Chrome · Edge)' }, 'joyMap'));   // 33-train4.js 가 뒤에 읽힌다
frameOn('sndFx', () => { try { fxTick(); } catch (e) { _swallow(e); } }, 20);
appOnHide(() => { for (const v of fx.tfc.values()) v.kill(); fx.tfc.clear(); });
