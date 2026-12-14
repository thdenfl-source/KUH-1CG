'use strict';
// ══════════════════════════════════════════════════════
// 72-radio.js — 📻 무전 음성 — TEAM WORK 🌐 같은 하늘 방들 사이에서 무전기 주파수로 PTT 교신
//   · 주파수 하나가 통로 하나다(중계 shinesong/teamwork/v1/radio/<kHz> · 같은 브라우저 창끼리는 BroadcastChannel)
//     — PTT 를 누르는 동안 내 마이크 소리를 그 주파수 통로로 보내고, 그 주파수를 듣고 있는 사람(다른 방 · 같은 방)에게 들린다
//   · 조종사는 제 기체의 무전기대로 — 송신: 고른 MIC(흰수리 CDU AUDIO · Bell 오디오 패널 · 팬더/CN-235 ARC-210 …)의 주파수(32-callout kuhPtt · 26-b206radio b206Ptt 가 'radioTx' 걸이를 부른다)
//     수신: 송신 무전기 + 감시(MON)를 켠 무전기들의 주 주파수(CDU AUDIO COM1 · COM2 · U/VHF · VHF-FM / Bell 오디오 패널 / ARC-210)
//     — 기종이 등록한 무전에 묻는다(02b-radio.js)
//   · 조종사가 아닌 임무(관제사 · 전탐사 · 모니터)는 이 창에서 고른 주파수 하나로 송수신한다(관제사가 TWR 주파수를 지키는 식)
//   · 무전기처럼 한쪽씩 — 송신하는 동안에는 받지 못한다. 둘이 함께 송신하면 맥놀이 잡음(혼신) · 끝나면 스켈치 꼬리
//   · 소리 — 8 kHz · IMA ADPCM(4bit · 32 kbps · 0.1초 토막마다 따로 풀린다 — 하나를 잃어도 다음은 들린다) · 받는 쪽은 0.18초 쌓아 고르게 튼다
//   · 그 주파수를 사람 관제사가 듣고 있으면 가상 관제(32-callout atcOnTx)는 답하지 않는다('atcHuman' 걸이)
//   · 📡 전파 거리(가시선) — 켜면 VHF/UHF 는 1.23·(√h1+√h2) NM 밖의 기체 소리가 끊기고 가장자리에서는 잡음이 커진다(HF 는 상관없다)
//   · PTT — 키보드 V(모든 기종 · CN-235 는 제 키 처리) · 조이스틱 'PTT' 단추 · 흰수리 그립 · 팀 막대 · 무전 창의 단추(누르고 있는 동안)
//   · 마이크 — PC 는 헤드셋(고르면 그 마이크) · 휴대폰 · 태블릿은 기기 마이크와 스피커. 송신이 끝나고 한동안 쉬면 마이크를 놓는다
//   · 🔐 보안 무전(고르기) — 평문(그 주파수를 듣는 누구나 · 실제 무전과 같다) · 우리 방만(방 열쇠에서 뽑은 열쇠) · 암구호 맞춘 사람만(다른 방과도)
//     토막의 소리 · 콜사인 · 자리를 AES-GCM 으로 싸서 보낸다(x = 열쇠 표지). 열쇠가 맞으면 풀어 듣고, 없으면 '🔐 암호 신호 — 해독 불가' 와 암호 잡음만 들린다
//     암구호는 저장하지 않는다 — PBKDF2 로 뽑은 열쇠와 표지(🔑 같은 암구호면 같은 표지)만 radioVoice 에 둔다
// ══════════════════════════════════════════════════════
const RVC_T = `${TEAM_T}/radio`;          // 주파수 통로 RVC_T/<kHz> · 누가 무엇을 듣는지 RVC_T/p
const RVC_SR = 8000, RVC_FRAME = 800;      // 8 kHz · 토막 하나 0.1초
const RVC_JIT = 0.18;                     // 받는 쪽 쌓아 두는 시간(초) — 중계가 흔들려도 고르게
const RVC_GONE = 700;                     // 이만큼(ms) 토막이 안 오면 그 송신은 끝난 것
const RVC_PRES_MS = 3000, RVC_PRES_GONE = 10000;
const RVC_MIC_IDLE = 15000;               // 송신이 끝나고 이만큼 쉬면 마이크를 놓는다(휴대폰은 마이크가 열려 있으면 소리가 수화기로 갈 수 있다)
const RVC_TX_MAX = 90000;                 // 마이크 눌림(stuck mic) — 90초 넘게 송신하면 끊는다
const _RVC_IDX = [-1, -1, -1, -1, 2, 4, 6, 8, -1, -1, -1, -1, 2, 4, 6, 8];
const _RVC_STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371,
  408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630,
  9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
const rvc = {
  on: false, bc: null, subs: new Set(), rxK: new Set(), rxL: [], seen: new Set(),
  tx: null, txEnd: 0, txTok: 0, keyPtt: false,
  mic: null, micAc: null, src: null, cap: null, wk: null, sr: 48000, rsPos: 0, rsPrev: 0, acc: [], enc: { p: 0, i: 0 }, lvl: 0,
  rx: {}, pres: {}, presT: 0, presSig: '', log: [], bus: null, freq: null, freqSet: false, devs: [], devT: 0,
  cfg: Object.assign({ dev: '', vol: 80, range: false, sec: '', pk: '', pt: '' }, lsJson('radioVoice', {})),
  stat: { txFrames: 0, rxFrames: 0, rxRms: 0, drop: 0, dec: 0, garble: 0 }, dq: {},
};
const _rvcF = k => (k / 1000).toFixed(3);
const _rvcK = f => Math.round(+f * 1000);
function rvcActive() { return !!(team.room && tmSky.on); }
if (!['', 'room', 'pass'].includes(rvc.cfg.sec) || (rvc.cfg.sec === 'pass' && !rvc.cfg.pk)) rvc.cfg.sec = rvc.cfg.sec === 'pass' ? 'room' : '';
function _rvcSave() { const c = rvc.cfg; lsSetJson('radioVoice', { dev: c.dev, vol: c.vol, range: !!c.range, sec: c.sec, pk: c.pk, pt: c.pt }); }

// ── 🔐 보안 무전 — 열쇠(방 열쇠 · 암구호에서 뽑는다) · 표지(열쇠를 드러내지 않고 같은 열쇠인지 알아보는 짧은 글) ──
const RVC_SEC_NM = { room: '우리 방만', pass: '암구호' };
let _rvcKS = { sig: null, p: null };
async function _rvcDerive(kind, src) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`shinesong-radio/${kind}/${src}`)));
  const t = new Uint8Array(await crypto.subtle.digest('SHA-256', h));
  return { kind, kb: _rvcB64(h.slice(0, 16)), tag: _rvcB64(t.slice(0, 6)) };
}
function _rvcSecKeys() {   // 지금 가진 열쇠들(약속) — 방 · 암구호가 바뀔 때만 다시 뽑는다
  const rk = team.room && team.key ? team.key : '', pk = rvc.cfg.pk || '', sig = rk + '|' + pk;
  if (_rvcKS.sig !== sig) _rvcKS = { sig, p: Promise.all([rk && _rvcDerive('room', rk), pk && _rvcDerive('pass', pk)]).then(L => L.filter(Boolean)) };
  return _rvcKS.p;
}
function _rvcSecMode() { const c = rvc.cfg; return c.sec === 'pass' ? (c.pk ? 'pass' : '') : c.sec === 'room' && team.key ? 'room' : ''; }
// 암구호 → 열쇠(PBKDF2 · 암구호 자체는 어디에도 두지 않는다)
async function rvcPassSet(v) {
  v = String(v || '').trim();
  if (v.length < 4) { _tmToast('🔐 암구호는 4자 이상으로 넣으십시오', 'warn', 3000); return false; }
  const bits = await pbkdf2Bits(v, new TextEncoder().encode('shinesong-radio-pass/v1'), 100000);
  rvc.cfg.pk = _rvcB64(bits); rvc.cfg.pt = (await _rvcDerive('pass', rvc.cfg.pk)).tag; rvc.cfg.sec = 'pass'; _rvcSave(); _rvcSecUi();
  _tmToast(`🔐 암구호를 넣었습니다 — 표지 🔑 ${rvc.cfg.pt}(같은 암구호를 넣은 사람과 표지가 같아야 합니다)`, 'ok', 3500);
  return true;
}
function rvcPassClear() { const c = rvc.cfg; c.pk = ''; c.pt = ''; if (c.sec === 'pass') c.sec = 'room'; _rvcSave(); _rvcSecUi(); }
// 해독 못 하는 토막 — 디지털 암호 잡음(실제 보안 무전을 평문 무전기로 들을 때처럼)
function _rvcGarble(n) {
  const o = new Float32Array(n); let ph = Math.random() * 6;
  for (let k = 0; k < n; k++) { ph += 0.9 + 0.5 * Math.sin(k / 37); o[k] = (Math.random() * 2 - 1) * 0.22 * (Math.sin(ph) > 0 ? 1 : 0.35); }
  return o;
}

// ── IMA ADPCM — 16bit → 4bit. 토막 머리에 그 토막을 시작할 때의 예측값 · 걸음 번호를 함께 보내 토막마다 따로 푼다 ──
function rvcAdpcmEnc(pcm, st) {
  const out = new Uint8Array((pcm.length + 1) >> 1); let p = st.p, i = st.i;
  for (let k = 0; k < pcm.length; k++) {
    const step = _RVC_STEP[i]; let d = pcm[k] - p, c = 0, dq = step >> 3;
    if (d < 0) { c = 8; d = -d; }
    if (d >= step) { c |= 4; d -= step; dq += step; }
    if (d >= step >> 1) { c |= 2; d -= step >> 1; dq += step >> 1; }
    if (d >= step >> 2) { c |= 1; dq += step >> 2; }
    p += c & 8 ? -dq : dq; p = p < -32768 ? -32768 : p > 32767 ? 32767 : p;
    i += _RVC_IDX[c]; i = i < 0 ? 0 : i > 88 ? 88 : i;
    if (k & 1) out[k >> 1] |= c << 4; else out[k >> 1] = c;
  }
  st.p = p; st.i = i; return out;
}
function rvcAdpcmDec(b, p, i, n) {
  const out = new Float32Array(n); p = p | 0; i = clamp(i | 0, 0, 88);
  for (let k = 0; k < n; k++) {
    const c = k & 1 ? b[k >> 1] >> 4 : b[k >> 1] & 15, step = _RVC_STEP[i];
    let dq = step >> 3; if (c & 4) dq += step; if (c & 2) dq += step >> 1; if (c & 1) dq += step >> 2;
    p += c & 8 ? -dq : dq; p = p < -32768 ? -32768 : p > 32767 ? 32767 : p;
    i += _RVC_IDX[c]; i = i < 0 ? 0 : i > 88 ? 88 : i;
    out[k] = p / 32768;
  }
  return out;
}
const _rvcB64 = u8 => { let s = ''; for (let k = 0; k < u8.length; k++) s += String.fromCharCode(u8[k]); return btoa(s); };
const _rvcU8 = b64 => { const s = atob(b64), u = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) u[k] = s.charCodeAt(k); return u; };

// ── 무전기 — 지금 송신할 무전기 · 듣고 있는 무전기들 ──
function _rvcTxTarget() {
  if (team.role !== 'pilot') return rvc.freq ? { name: '무전', f: rvc.freq, ok: true } : { name: '무전', ok: false, why: '주파수를 고르십시오' };
  try { return radioTxTarget(); } catch (e) { _swallow(e); return null; }
}
function rvcRxList() {
  if (!rvcActive()) return [];
  const L = [], add = (name, f) => { f = +f; if (Number.isFinite(f) && f > 1 && f < 1000 && !L.some(x => _rvcK(x.f) === _rvcK(f))) L.push({ name, f }); };
  if (team.role !== 'pilot') { if (rvc.freq) add('무전', rvc.freq); return L; }
  const t = _rvcTxTarget(); if (t && t.ok && t.f) add(t.name, t.f);   // 송신하는 무전기는 늘 듣는다
  try { radioSet().rx(add); } catch (e) { _swallow(e); }
  return L;
}
function _rvcFreqDefault() {   // 관제사 등 — 같은 방 조종사가 송신하는 주파수 · 없으면 이 기기 COM1
  const lead = Object.values(rvc.pres).find(P => P.rid === (team.room && team.room.id) && P.role === 'pilot' && P.tx);
  if (lead) return lead.tx / 1000;
  try { const r = window.cduRadio && window.cduRadio('com1'); if (r && +r.act > 1) return +r.act; } catch (e) { _swallow(e); }
  return 121.5;
}

// ── 통로 — 들어가고 나오기 · 보내기 ──
function _rvcStart() {
  rvc.on = true; rvc.presT = 0; rvc.presSig = '';
  if (!rvc.freqSet) rvc.freq = null;
  try { _tmLinkEnsure().sub(`${RVC_T}/p`); } catch (e) { _swallow(e); }
  try { rvc.bc = new BroadcastChannel('shinesong-team-radio'); rvc.bc.onmessage = e => { const d = e.data; if (d && typeof d.topic === 'string') _rvcMsg(d.topic, d.text); }; } catch (e) { rvc.bc = null; }
  _tmBar();   // 막대에 📻 PTT 단추를 곧바로
}
function _rvcStop() {
  if (rvc.tx) rvcTxStop();
  try { _rvcPub(`${RVC_T}/p`, { k: 'p', gone: 1 }); } catch (e) { _swallow(e); }
  rvc.on = false;
  try { if (team.link) { team.link.unsub(`${RVC_T}/p`); rvc.subs.forEach(k => team.link.unsub(`${RVC_T}/${k}`)); } } catch (e) { _swallow(e); }
  rvc.subs.clear(); rvc.rxK = new Set(); rvc.rxL = []; rvc.pres = {};
  Object.keys(rvc.rx).forEach(k => _rvcEnd(k, false));
  try { if (rvc.bc) rvc.bc.close(); } catch (e) { _swallow(e); }
  rvc.bc = null; rvc.freqSet = false; rvc.freq = null;
  _rvcMicClose(); _rvcBusClose();
  _tmBar();
}
function _rvcPub(topic, m) {
  if (!rvc.on) return;
  m.v = 1; m.id = team.id;
  const text = JSON.stringify(m);
  try { if (rvc.bc) rvc.bc.postMessage({ topic, text }); } catch (e) { _swallow(e); }
  try { if (team.link) team.link.pub(topic, text, false, false); } catch (e) { _swallow(e); }   // 소리는 잇는 중이면 버린다(늦은 소리는 쓸모없다)
}

// ── 송신 ──
async function rvcTxStart(t) {
  if (!rvcActive() || !t || !t.ok || !Number.isFinite(+t.f) || +t.f <= 1) return false;
  if (rvc.tx) return true;
  const tok = ++rvc.txTok, k = _rvcK(t.f);
  rvc.tx = { k, name: String(t.name || ''), t: Math.random().toString(36).slice(2, 10), s: 0, t0: Date.now(), live: false, sec: _rvcSecMode(), q: null };
  rvc.enc = { p: 0, i: 0 }; rvc.acc = []; rvc.rsPos = 0; rvc.rsPrev = 0;
  Object.keys(rvc.rx).forEach(x => _rvcEnd(x, false));   // 송신하는 동안은 받지 못한다
  _rvcUi(); _tmBar();
  const ok = await _rvcMicOpen();
  if (tok !== rvc.txTok || !rvc.tx) return false;          // 그 사이 놓았다
  if (!ok) { rvc.tx = null; _rvcUi(); _tmBar(); return false; }
  rvc.tx.live = true;
  return true;
}
function rvcTxStop() {
  const T = rvc.tx; if (!T) return;
  rvc.txTok++;
  if (T.live && rvc.acc.length) _rvcSendFrame(rvc.acc.splice(0));   // 남은 조각
  const fin = () => _rvcPub(`${RVC_T}/${T.k}`, { k: 'e', f: T.k, t: T.t, s: T.s + 1 });
  if (T.live) { if (T.q) T.q.then(fin); else fin(); }   // 싸는 중인 토막 뒤에
  rvc.tx = null; rvc.txEnd = Date.now(); rvc.lvl = 0;
  if (T.live) _rvcLog({ t0: T.t0, cs: _rvcMyCs(), rn: '', f: T.k, dur: (Date.now() - T.t0) / 1000, me: true, sec: T.sec ? 1 : 0 });
  _rvcUi(); _tmBar();
}
function _rvcMyCs() { return team.role === 'pilot' ? _tmCs() : _tmNm(); }
const RVC_WORKLET = `class RdCap extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(1024); this.n = 0; }
  process(inp) { const c = inp[0] && inp[0][0]; if (c) for (let i = 0; i < c.length; i++) { this.b[this.n++] = c[i]; if (this.n === this.b.length) { this.port.postMessage(this.b.slice(0)); this.n = 0; } } return true; }
}
registerProcessor('rvc-cap', RdCap);`;
async function _rvcMicOpen() {
  const ac = appAudioCtx(); if (!ac) { _tmToast('📻 이 브라우저는 소리를 다루지 못합니다', 'warn', 3000); return false; }
  appAudioResume(ac);
  if (rvc.mic && rvc.cap && rvc.micAc === ac && rvc.mic.getAudioTracks().some(x => x.readyState === 'live')) return true;
  _rvcMicClose();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { _tmToast('📻 마이크를 쓸 수 없습니다 — https 주소에서 여십시오', 'warn', 4000); return false; }
  const want = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
  try {
    try { rvc.mic = await navigator.mediaDevices.getUserMedia({ audio: rvc.cfg.dev ? Object.assign({ deviceId: { exact: rvc.cfg.dev } }, want) : want }); }
    catch (e) { if (!rvc.cfg.dev) throw e; rvc.cfg.dev = ''; _rvcSave(); rvc.mic = await navigator.mediaDevices.getUserMedia({ audio: want }); }   // 고른 헤드셋이 빠졌다 — 기본 마이크로
  } catch (e) {
    _swallow(e); rvc.mic = null;
    _tmToast('📻 마이크를 쓸 수 없습니다 — 브라우저의 마이크 허용 · 헤드셋(마이크) 연결을 확인하십시오', 'warn', 5000); return false;
  }
  try {
    rvc.micAc = ac; rvc.sr = ac.sampleRate;
    const src = ac.createMediaStreamSource(rvc.mic), hp = ac.createBiquadFilter(), lp1 = ac.createBiquadFilter(), lp2 = ac.createBiquadFilter(), z = ac.createGain();
    hp.type = 'highpass'; hp.frequency.value = 200; lp1.type = lp2.type = 'lowpass'; lp1.frequency.value = lp2.frequency.value = 3400; z.gain.value = 0;
    let node = null;
    if (ac.audioWorklet && typeof AudioWorkletNode === 'function') {
      try {
        if (!rvc.wk || rvc.wk.ac !== ac) { const u = URL.createObjectURL(new Blob([RVC_WORKLET], { type: 'application/javascript' })); rvc.wk = { ac, p: ac.audioWorklet.addModule(u) }; }
        await rvc.wk.p;
        node = new AudioWorkletNode(ac, 'rvc-cap'); node.port.onmessage = e => _rvcCapIn(e.data);
      } catch (e) { _swallow(e); node = null; }
    }
    if (!node) { node = ac.createScriptProcessor(2048, 1, 1); node.onaudioprocess = e => _rvcCapIn(e.inputBuffer.getChannelData(0)); }   // 오래된 브라우저
    src.connect(hp); hp.connect(lp1); lp1.connect(lp2); lp2.connect(node); node.connect(z); z.connect(ac.destination);
    rvc.src = src; rvc.cap = { node, hp, lp1, lp2, z };
    rvcDevList();   // 허락을 받았으니 장치 이름이 보인다
    return true;
  } catch (e) { _swallow(e); _rvcMicClose(); return false; }
}
function _rvcMicClose() {
  try { if (rvc.cap) { rvc.cap.node.onaudioprocess = null; if (rvc.cap.node.port) rvc.cap.node.port.onmessage = null; rvc.cap.node.disconnect(); rvc.cap.z.disconnect(); } } catch (e) { _swallow(e); }
  try { if (rvc.src) rvc.src.disconnect(); } catch (e) { _swallow(e); }
  try { if (rvc.mic) rvc.mic.getTracks().forEach(x => x.stop()); } catch (e) { _swallow(e); }
  rvc.mic = null; rvc.src = null; rvc.cap = null; rvc.micAc = null;
}
// 마이크 한 조각(장치 표본율) → 8 kHz 로 줄여 쌓고 0.1초마다 한 토막 보낸다
function _rvcCapIn(x) {
  const T = rvc.tx; if (!T || !T.live || !x || !x.length) return;
  const step = rvc.sr / RVC_SR, n = x.length; let pos = rvc.rsPos;
  while (pos < n - 1) { const i0 = Math.floor(pos), fr = pos - i0, a = i0 < 0 ? rvc.rsPrev : x[i0], b = x[i0 + 1]; rvc.acc.push(a + (b - a) * fr); pos += step; }
  rvc.rsPos = pos - n; rvc.rsPrev = x[n - 1];
  while (rvc.acc.length >= RVC_FRAME) _rvcSendFrame(rvc.acc.splice(0, RVC_FRAME));
}
function _rvcSendFrame(a) {
  const T = rvc.tx; if (!T || !a.length) return;
  const pcm = new Int16Array(a.length); let s = 0;
  for (let k = 0; k < a.length; k++) { const v = clamp(a[k], -1, 1); pcm[k] = v * 32767; s += v * v; }
  rvc.lvl = Math.sqrt(s / a.length);
  const p = rvc.enc.p, i = rvc.enc.i, d = _rvcB64(rvcAdpcmEnc(pcm, rvc.enc));
  const m = { k: 'v', f: T.k, t: T.t, s: ++T.s, p, i, n: pcm.length, d, rid: team.room ? team.room.id : '', rn: team.room ? team.room.name.slice(0, 40) : '', cs: _rvcMyCs(), r: team.role };
  if (team.role === 'pilot') { m.la = +(+S.lat).toFixed(4); m.lo = +(+S.lon).toFixed(4); m.al = Math.round(+S.alt || 0); }
  if (T.sec) _rvcSecOut(T, `${RVC_T}/${T.k}`, m); else _rvcPub(`${RVC_T}/${T.k}`, m);
  rvc.stat.txFrames++;
}
// 🔐 소리 · 콜사인 · 자리를 싸서 보낸다 — 밖에는 주파수 · 송신 번호 · 방 번호(인터콤 겹침 거르기)와 열쇠 표지만. 차례는 T.q 로 지킨다
function _rvcSecOut(T, topic, m) {
  const { k, f, t, s, rid } = m, inner = Object.assign({}, m); ['k', 'f', 't', 's', 'rid'].forEach(x => delete inner[x]);
  T.q = (T.q || Promise.resolve()).then(async () => {
    const K = (await _rvcSecKeys()).find(x => x.kind === T.sec); if (!K) return;   // 열쇠가 없으면 보내지 않는다(평문으로 새지 않게)
    const z = await rtcEncU8(K.kb, new TextEncoder().encode(JSON.stringify(inner)));
    _rvcPub(topic, { k, f, t, s, rid, x: K.tag, z });
  }).catch(_swallow);
}

// ── 수신 ──
function _rvcMsg(topic, text) {
  if (!rvc.on || typeof text !== 'string' || text.length > 4000) return;
  let m = null; try { m = JSON.parse(text); } catch (e) { return; }
  if (!m || m.v !== 1 || typeof m.id !== 'string' || !/^[a-z0-9]{4,16}$/.test(m.id) || m.id === team.id) return;
  if (m.k === 'p') { _rvcPres(m); return; }
  if (m.k !== 'v' && m.k !== 'e') return;
  const f = Math.round(+m.f); if (!rvc.rxK.has(f) || topic !== `${RVC_T}/${f}`) return;   // 듣지 않는 주파수
  const tt = String(m.t || '').slice(0, 12), key = m.id + ':' + tt, dk = key + ':' + (m.s | 0) + m.k;
  if (rvc.seen.has(dk)) return;   // BroadcastChannel · 중계 둘로 온 같은 토막
  rvc.seen.add(dk); if (rvc.seen.size > 800) rvc.seen.delete(rvc.seen.values().next().value);
  if (m.k === 'e') {
    const fin = () => { delete rvc.dq[key]; if (rvc.rx[key]) _rvcEnd(key, true); };
    if (rvc.dq[key]) rvc.dq[key].then(fin); else fin();   // 🔐 푸는 중인 토막 뒤에 닫는다
    return;
  }
  if (rvc.tx) return;   // 내가 송신하는 동안은 받지 못한다(무전기는 한쪽씩)
  // 같은 방 — 인터콤으로 이미 들리면 무전으로 또 틀지 않는다
  if (team.room && m.rid === team.room.id && team.spk && team.mem[m.id] && team.mem[m.id].mic && team.pcs[m.id] && team.pcs[m.id].st === 'connected') return;
  if (m.x != null) { _rvcSecIn(m, f, key); return; }
  _rvcVoiceIn(m, f, key);
}
// 🔐 싼 토막 — 맞는 열쇠가 있으면 풀어 듣고, 없으면 암호 잡음. 보낸 차례대로(rvc.dq)
function _rvcSecIn(m, f, key) {
  const x = String(m.x).slice(0, 16), z = String(m.z || '');
  const q = rvc.dq[key] = (rvc.dq[key] || Promise.resolve()).then(async () => {
    const K = (await _rvcSecKeys()).find(k => k.tag === x);
    let o = null;
    if (K) { try { o = JSON.parse(new TextDecoder().decode(await rtcDecU8(K.kb, z))); } catch (e) { _swallow(e); o = null; } }
    if (!rvc.on || rvc.tx) return;
    if (o && typeof o === 'object') { rvc.stat.dec++; _rvcVoiceIn({ id: m.id, rid: m.rid, sec: 1, p: o.p, i: o.i, n: o.n, d: o.d, cs: o.cs, rn: o.rn, r: o.r, la: o.la, lo: o.lo, al: o.al }, f, key); }
    else { rvc.stat.garble++; _rvcVoiceIn({ id: m.id, rid: m.rid, n: RVC_FRAME, sec: 2 }, f, key); }
  }).catch(_swallow);
  q.then(() => { if (rvc.dq[key] === q) delete rvc.dq[key]; });
}
function _rvcVoiceIn(m, f, key) {
  const weak = _rvcRange(m, f); if (weak < 0) { rvc.stat.drop++; return; }
  let st = rvc.rx[key];
  if (!st) {
    if (Object.keys(rvc.rx).length >= 6) return;
    const g = m.sec === 2, cs = g ? '🔐 암호 신호' : _tmCsClean(m.cs) || '?', rn = g ? '' : String(m.rn || '').replace(/[\u0000-\u001f<>]/g, ' ').slice(0, 40);
    const rx = rvc.rxL.find(x => _rvcK(x.f) === f);
    st = rvc.rx[key] = { key, id: m.id, cs, rn, f, name: rx ? rx.name : '', t0: Date.now(), last: 0, next: 0, frames: 0, weak: 0, same: !!(team.room && m.rid === team.room.id), atc: m.r === 'atc', sec: m.sec | 0 };
    try { fdrNote(`📻 수신 ${_rvcF(f)} — ${g ? '🔐 암호 신호(해독 불가)' : `${cs}${rn ? `(${rn})` : ''}${m.sec ? ' 🔐' : ''}`}`); } catch (e) { _swallow(e); }
    _rvcUi(); _tmBar();
  }
  const fresh = !st.frames;
  st.last = Date.now(); st.frames++; st.weak = weak;
  clearTimeout(st.to); st.to = setTimeout(() => _rvcEnd(key, true), RVC_GONE + 150);   // 끝 글을 잃어도 닫힌다(창이 숨어 박자가 멈춰도)
  const n = clamp(+m.n | 0, 1, 2000);
  let pcm; try { pcm = m.sec === 2 ? _rvcGarble(n) : rvcAdpcmDec(_rvcU8(String(m.d || '')), +m.p, +m.i, n); } catch (e) { _swallow(e); return; }
  let s = 0; for (let k = 0; k < pcm.length; k++) s += pcm[k] * pcm[k];
  rvc.stat.rxFrames++; rvc.stat.rxRms = Math.sqrt(s / pcm.length);
  _rvcPlay(st, pcm);
  if (fresh) _rvcBusTick();   // 스켈치를 곧바로 연다(박자를 기다리지 않고)
}
// 전파 거리(가시선) — 0(잘 들림) ~ 1(가장자리) · 밖이면 -1. 끄거나 자리를 모르면 0
function _rvcRange(m, f) {
  if (!rvc.cfg.range || team.role !== 'pilot' || f < 30000 || !Number.isFinite(+m.la) || !Number.isFinite(+m.lo)) return 0;
  const d = distance(S.lat, S.lon, +m.la, +m.lo), los = 1.23 * (Math.sqrt(Math.max(10, +m.al || 0)) + Math.sqrt(Math.max(10, +S.alt || 0)));
  if (d > los) return -1;
  return d > 0.75 * los ? (d - 0.75 * los) / (0.25 * los) : 0;
}
function _rvcEnd(key, tail) {
  const st = rvc.rx[key]; if (!st) return;
  delete rvc.rx[key]; clearTimeout(st.to);
  if (st.frames) _rvcLog({ t0: st.t0, cs: st.cs, rn: st.rn, f: st.f, dur: (st.last - st.t0) / 1000 + 0.1, me: false, sec: st.sec });
  if (tail && rvc.bus) { try { const ac = rvc.bus.ac, at = Math.max(ac.currentTime, st.next || 0), v = rvc.cfg.vol / 100; rvc.bus.tail.gain.setValueAtTime(0.09 * v, at); rvc.bus.tail.gain.linearRampToValueAtTime(0, at + 0.16); } catch (e) { _swallow(e); } }   // 스켈치 꼬리
  _rvcBusTick(); _rvcUi(); _tmBar();
}
function _rvcPres(m) {
  if (m.gone) { delete rvc.pres[m.id]; return; }
  const rx = (Array.isArray(m.rx) ? m.rx : []).slice(0, 8).map(x => Math.round(+x)).filter(x => x > 1000 && x < 1e6);
  rvc.pres[m.id] = { id: m.id, cs: _tmCsClean(m.cs) || '?', rn: String(m.rn || '').replace(/[\u0000-\u001f<>]/g, ' ').slice(0, 40), rid: String(m.rid || '').slice(0, 20),
    role: TEAM_ROLES[m.r] ? m.r : 'pilot', rx, tx: Number.isFinite(+m.tx) && +m.tx > 1000 ? Math.round(+m.tx) : null, t: Date.now() };
  if (team.role !== 'pilot' && !rvc.freqSet && !rvc.freq) { rvc.freq = _rvcFreqDefault(); }
}
// 그 주파수(MHz)를 사람 관제사가 듣고 있는가 — 32-callout atcOnTx 가 'atcHuman' 걸이로 묻는다
function rvcHumanAtc(freq) {
  if (!rvc.on || !Number.isFinite(+freq)) return false;
  const k = _rvcK(freq), now = Date.now();
  return Object.values(rvc.pres).some(P => P.role === 'atc' && P.rx.includes(k) && now - P.t < RVC_PRES_GONE);
}
function _rvcListeners(k) { const now = Date.now(); return Object.values(rvc.pres).filter(P => P.rx.includes(k) && now - P.t < RVC_PRES_GONE); }

// ── 소리 — 무전기 소리(띠 거르기 · 살짝 찌그러짐 · 눌러 펴기) · 잡음(스켈치 열림) · 혼신 맥놀이 ──
function _rvcBusGet() {
  const ac = appAudioCtx(); if (!ac) return null;
  if (rvc.bus && rvc.bus.ac === ac) return rvc.bus;
  _rvcBusClose();
  try {
    const inp = ac.createGain(), hp = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), sh = ac.createWaveShaper(), cp = ac.createDynamicsCompressor(), out = ac.createGain();
    hp.type = 'highpass'; hp.frequency.value = 300; lp.type = 'lowpass'; lp.frequency.value = 3000;
    const cv = new Float32Array(256); for (let k = 0; k < 256; k++) { const x = k / 127.5 - 1; cv[k] = Math.tanh(2.2 * x) / Math.tanh(2.2); } sh.curve = cv;
    cp.threshold.value = -26; cp.ratio.value = 4; cp.attack.value = 0.005; cp.release.value = 0.12;
    out.gain.value = rvc.cfg.vol / 100;
    inp.connect(hp); hp.connect(lp); lp.connect(sh); sh.connect(cp); cp.connect(out); out.connect(ac.destination);
    const nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = nb.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
    const ns = ac.createBufferSource(), nbp = ac.createBiquadFilter(), hiss = ac.createGain(), tail = ac.createGain();
    ns.buffer = nb; ns.loop = true; nbp.type = 'bandpass'; nbp.frequency.value = 1800; nbp.Q.value = 0.7; hiss.gain.value = 0; tail.gain.value = 0;
    ns.connect(nbp); nbp.connect(hiss); nbp.connect(tail); hiss.connect(out); tail.connect(out); ns.start();
    const o1 = ac.createOscillator(), o2 = ac.createOscillator(), het = ac.createGain();
    o1.frequency.value = 1040; o2.frequency.value = 1113; het.gain.value = 0; o1.connect(het); o2.connect(het); het.connect(out); o1.start(); o2.start();
    rvc.bus = { ac, inp, out, hiss, tail, het, srcs: [ns, o1, o2] };
  } catch (e) { _swallow(e); rvc.bus = null; }
  return rvc.bus;
}
function _rvcBusClose() {
  const B = rvc.bus; rvc.bus = null; if (!B) return;
  try { B.srcs.forEach(x => x.stop()); B.out.disconnect(); } catch (e) { _swallow(e); }
}
function _rvcPlay(st, pcm) {
  const B = _rvcBusGet(); if (!B) return;
  const ac = B.ac;
  if (ac.state !== 'running') { if (ac.state === 'suspended' && !team.needTap) { team.needTap = true; _tmBar(); } return; }
  try {
    let buf;
    try { buf = ac.createBuffer(1, pcm.length, RVC_SR); buf.getChannelData(0).set(pcm); }
    catch (e) {   // 8 kHz 소리 토막을 못 만드는 옛 브라우저(예전 Safari) — 장치 표본율로 늘려 만든다
      const r = ac.sampleRate / RVC_SR, n = Math.floor(pcm.length * r); buf = ac.createBuffer(1, n, ac.sampleRate);
      const d = buf.getChannelData(0); for (let k = 0; k < n; k++) { const x = k / r, i0 = x | 0, i1 = Math.min(pcm.length - 1, i0 + 1); d[k] = pcm[i0] + (pcm[i1] - pcm[i0]) * (x - i0); }
    }
    const src = ac.createBufferSource(); src.buffer = buf; src.connect(B.inp);
    const now = ac.currentTime;
    if (!st.next || st.next < now + 0.02 || st.next > now + 1.2) st.next = now + RVC_JIT;   // 처음 · 비었다(늦게 왔다) · 너무 밀렸다 — 다시 쌓는다
    src.start(st.next); st.next += pcm.length / RVC_SR;
  } catch (e) { _swallow(e); }
}
function _rvcBusTick() {
  const B = rvc.bus; if (!B) return;
  const L = Object.values(rvc.rx), v = rvc.cfg.vol / 100;
  const per = {}; L.forEach(s => { per[s.f] = (per[s.f] || 0) + 1; });
  const blocked = Object.values(per).some(n => n > 1), weak = L.reduce((a, s) => Math.max(a, s.weak || 0), 0);
  try {
    const t = B.ac.currentTime;
    B.out.gain.setTargetAtTime(v, t, 0.05);
    B.hiss.gain.setTargetAtTime(L.length ? (0.012 + 0.05 * weak) : 0, t, 0.03);   // 스켈치가 열려 있는 동안 옅은 잡음 · 멀수록 크게
    B.het.gain.setTargetAtTime(blocked ? 0.025 : 0, t, 0.03);
  } catch (e) { _swallow(e); }
}

// ── 박자(초당 4번) — 들어가고 나오기 · 듣는 주파수 구독 · 끝난 송신 · 누가 듣는지 알림 · 화면 ──
function _rvcTick() {
  const want = rvcActive();
  if (want && !rvc.on) _rvcStart(); else if (!want && rvc.on) _rvcStop();
  if (!rvc.on) return;
  const now = Date.now();
  if (team.role !== 'pilot' && !rvc.freq) rvc.freq = _rvcFreqDefault();
  const L = rvcRxList(), K = new Set(L.map(x => _rvcK(x.f)));
  rvc.rxL = L; rvc.rxK = K;
  try {
    const link = _tmLinkEnsure();
    for (const k of K) if (!rvc.subs.has(k)) { rvc.subs.add(k); link.sub(`${RVC_T}/${k}`); }
    for (const k of [...rvc.subs]) if (!K.has(k)) { rvc.subs.delete(k); link.unsub(`${RVC_T}/${k}`); }
  } catch (e) { _swallow(e); }
  for (const key of Object.keys(rvc.rx)) { const s = rvc.rx[key]; if (now - s.last > RVC_GONE || !K.has(s.f)) _rvcEnd(key, true); }
  if (rvc.tx && now - rvc.tx.t0 > RVC_TX_MAX) { _tmToast(`📻 송신이 ${RVC_TX_MAX / 1000}초를 넘어 끊었습니다(PTT 눌림)`, 'warn', 4000); try { radioPtt(false); } catch (e) { _swallow(e); } rvcTxStop(); }
  const tg = _rvcTxTarget(), txk = tg && tg.ok && tg.f ? _rvcK(tg.f) : null;
  const sig = [...K].sort().join(',') + '|' + txk + '|' + team.role + '|' + _rvcMyCs();
  if (sig !== rvc.presSig || now - rvc.presT > RVC_PRES_MS) {
    rvc.presSig = sig; rvc.presT = now;
    _rvcPub(`${RVC_T}/p`, { k: 'p', rx: [...K], tx: txk, r: team.role, cs: _rvcMyCs(), rid: team.room.id, rn: team.room.name.slice(0, 40) });
  }
  for (const id of Object.keys(rvc.pres)) if (now - rvc.pres[id].t > RVC_PRES_GONE) delete rvc.pres[id];
  if (rvc.mic && !rvc.tx && now - rvc.txEnd > RVC_MIC_IDLE) _rvcMicClose();
  _rvcBusTick();
  _rvcUi();
}
frameOn('radio', _rvcTick, 4);
appOnHide(() => { if (rvc.tx) { try { radioPtt(false); } catch (e) { _swallow(e); } rvcTxStop(); } rvc.keyPtt = false; });
window.addEventListener('blur', () => { if (rvc.keyPtt) { rvc.keyPtt = false; try { radioPtt(false); } catch (e) { _swallow(e); } } });

// ── 걸이 — 다른 파일이 부른다 ──
appHook('radioTx', (on, t) => { if (on) rvcTxStart(team.role === 'pilot' ? t : _rvcTxTarget()); else rvcTxStop(); });                       // 32-callout kuhPtt · 26-b206radio b206Ptt
appHook('radioPtt', (done, on) => {                                                               // 32-callout radioPtt — 조종사가 아닌 임무는 이 창의 주파수로
  if (done || !rvcActive() || team.role === 'pilot') return done;
  if (on) rvcTxStart(_rvcTxTarget()); else rvcTxStop();
  return true;
});
appHook('atcHuman', (done, freq) => done || rvcHumanAtc(freq));                                    // 32-callout atcOnTx
appHook('teamRadioMsg', (topic, text) => _rvcMsg(topic, text));                                    // 70-team _tmOnMsg
appHook('teamBarHtml', h => h + _rvcBarHtml());                                                    // 70-team _tmBar
appHook('teamRoomHtml', (h, R) => h + (R && R.sky ? _rvcRoomHtml() : ''));                         // 70-team _tmRender

// ── 화면 ──
function _rvcRxNow() { const L = Object.values(rvc.rx); return L.length ? L.sort((a, b) => b.last - a.last)[0] : null; }
function _rvcBarHtml() {
  if (!rvc.on) return '';
  const T = rvc.tx, R = _rvcRxNow(), tg = _rvcTxTarget(), tk = tg && tg.ok && tg.f ? _rvcK(tg.f) : null;
  const lk = (T ? T.sec : _rvcSecMode()) ? '🔐' : '';
  const lbl = T ? `🔴 TX${lk} ${_rvcF(T.k)}` : R ? `🟢 ${escHtml(R.cs.slice(0, 14))} ${_rvcF(R.f)}` : `📻${lk} ${tk ? _rvcF(tk) : '—'}`;
  return `<button type="button" class="sim-btn rvc-ptt${T ? ' tx' : R ? ' rx' : ''}" data-rvc="ptt" title="무전 PTT — 누르고 있는 동안 송신(키보드 V · 조이스틱 PTT 단추도 됩니다)">${lbl}</button>`;
}
function _rvcStHtml() {
  if (!rvc.on) return '<span class="tp-none">같은 하늘을 켠 방에서만 무전이 됩니다</span>';
  const tg = _rvcTxTarget(), tk = tg && tg.ok && tg.f ? _rvcK(tg.f) : null, T = rvc.tx;
  const lis = tk ? _rvcListeners(tk) : [];
  const who = lis.length ? lis.map(P => `${escHtml(P.cs)}${P.rn && P.rid !== team.room.id ? `(${escHtml(P.rn)})` : ''}${P.role !== 'pilot' ? ` ${TEAM_ROLES[P.role][1]}` : ''}`).join(' · ') : '<i>아직 아무도</i>';
  const sm = T ? T.sec : _rvcSecMode(), sl = sm ? ` <span class="rvc-lock">🔐 ${RVC_SEC_NM[sm]}</span>` : '';
  const tx = T ? `<b class="rvc-tx">🔴 송신 중 ${_rvcF(T.k)}${T.live ? '' : ' — 🎙 마이크 준비 중…'}</b>${sl} <i class="rvc-lv" style="width:${Math.min(60, Math.round(rvc.lvl * 300))}px"></i>`
    : tg && tg.ok && tg.f ? `▶ 송신 <b>${escHtml(tg.name)} ${_rvcF(tk)}</b>${sl}` : `▶ 송신 안 됨 — ${escHtml((tg && tg.why) || '무전기를 고르십시오')}`;
  const rxs = rvc.rxL.length ? rvc.rxL.map(x => `${escHtml(x.name)} ${_rvcF(_rvcK(x.f))}`).join(' · ') : '<i>없음</i>';
  const R = Object.values(rvc.rx), per = {}; R.forEach(s => { per[s.f] = (per[s.f] || 0) + 1; });
  const now = R.length ? R.map(s => `<b class="rvc-rx">🟢 수신 ${_rvcF(s.f)} — ${escHtml(s.cs)}${s.rn && !s.same ? `(${escHtml(s.rn)})` : ''}${s.atc ? ' 📡' : ''}${s.sec === 1 ? ' 🔐' : s.sec === 2 ? ' — 해독 불가(열쇠가 다릅니다)' : ''}</b>`).join('<br>') +
    (Object.values(per).some(n => n > 1) ? '<br><b class="rvc-blk">⚠ 동시 송신 — 혼신</b>' : '') : '';
  return `<div>${tx}</div><div>◀ 수신 ${rxs}</div>${tk ? `<div class="tp-none">${_rvcF(tk)} 듣는 사람 ${lis.length} — ${who}</div>` : ''}${now ? `<div>${now}</div>` : ''}`;
}
function _rvcLog(e) { rvc.log.unshift(e); if (rvc.log.length > 12) rvc.log.pop(); }
function _rvcLogHtml() {
  if (!rvc.log.length) return '<span class="tp-none">교신 기록이 여기에 남습니다</span>';
  return rvc.log.map(e => `<div>${new Date(e.t0).toTimeString().slice(0, 8)} ${e.me ? '▶ 나' : `◀ ${escHtml(e.cs)}${e.rn ? `(${escHtml(e.rn)})` : ''}`} · ${_rvcF(e.f)} · ${e.dur.toFixed(1)}초${e.sec === 1 && !/🔐/.test(e.cs) ? ' 🔐' : ''}</div>`).join('');
}
function _rvcDevOpts() {
  const o = [`<option value="">기본 마이크(헤드셋을 꽂으면 보통 그것)</option>`];
  rvc.devs.forEach((d, i) => o.push(`<option value="${escHtml(d.id)}"${d.id === rvc.cfg.dev ? ' selected' : ''}>${escHtml(d.label || `마이크 ${i + 1}`)}</option>`));
  return o.join('');
}
function rvcDevList() {   // 마이크 목록 — 허락 전에는 이름이 비어 있다
  if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
  rvc.devT = Date.now();
  navigator.mediaDevices.enumerateDevices().then(L => {
    rvc.devs = L.filter(d => d.kind === 'audioinput' && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications').map(d => ({ id: d.deviceId.slice(0, 200), label: d.label.slice(0, 60) }));
    const s = document.querySelector('#team-wrap [data-rvc="dev"]'); if (s && document.activeElement !== s) s.innerHTML = _rvcDevOpts();
  }).catch(_swallow);
}
function _rvcRoomHtml() {
  if (Date.now() - rvc.devT > 10000) rvcDevList();
  const nonPilot = team.role !== 'pilot';
  return `<div class="set-row"><span>📻 무전</span><div class="rvc-box">
    <div id="rvc-st" class="rvc-st">${_rvcStHtml()}</div>
    ${nonPilot ? `<div class="rvc-in"><input type="text" data-rvcv="freq" inputmode="decimal" maxlength="7" value="${rvc.freq ? rvc.freq.toFixed(3) : ''}" placeholder="118.850"><button type="button" class="sim-btn" data-rvc="freq">주파수 맞춤</button></div>` : ''}
    <div class="rvc-in"><button type="button" class="sim-btn rvc-ptt rvc-big" data-rvc="ptt">📻 PTT — 누르고 있는 동안 송신</button></div>
    <div class="rvc-in"><label>🎙 <select data-rvc="dev">${_rvcDevOpts()}</select></label><label>🔊 <input type="range" data-rvc="vol" min="0" max="100" value="${rvc.cfg.vol}"></label><label class="tm-sky-chk" title="켜면 VHF · UHF 는 가시선 거리 밖 기체의 소리가 끊기고 가장자리에서는 잡음이 커집니다(HF 는 상관없음)"><input type="checkbox" data-rvc="range"${rvc.cfg.range ? ' checked' : ''}> 📡 전파 거리(가시선)</label></div>
    ${_rvcSecHtml()}
    <div id="rvc-log" class="as-list">${_rvcLogHtml()}</div>
    <div class="tp-none">${nonPilot ? '고른 주파수 하나로 송수신합니다(관제사는 TWR · APP 주파수를 넣으십시오).' : '기체 무전기대로 — 송신은 고른 MIC 의 무전기, 수신은 그 무전기와 감시(MON)를 켠 무전기들입니다.'} PTT: 키보드 V · 조이스틱 PTT 단추 · 위 단추(누르고 있는 동안). 송신하는 동안에는 받지 못합니다. PC 는 헤드셋, 휴대폰 · 태블릿은 기기 마이크와 스피커를 씁니다. 🔐 평문은 실제 무전처럼 그 주파수를 듣는 누구나 들을 수 있습니다 — '우리 방만'은 같은 방(팀)만, '암구호'는 같은 암구호를 넣은 사람만(다른 방과도) 풀어 듣고, 나머지에게는 암호 잡음만 들립니다.</div>
  </div></div>`;
}
function _rvcSecHtml() {
  const c = rvc.cfg, o = (v, t, dis) => `<option value="${v}"${(c.sec || '') === v ? ' selected' : ''}${dis ? ' disabled' : ''}>${t}</option>`;
  return `<div class="rvc-in rvc-sec"><label title="보안 무전 — 소리 · 콜사인 · 자리를 암호화해 보냅니다(열쇠가 맞는 사람만 풀어 듣습니다)">🔐 <select data-rvc="sec">${o('', '평문 — 누구나 들음')}${o('room', '우리 방만 — 방 열쇠')}${o('pass', '암구호 맞춘 사람만', !c.pk)}</select></label>`
    + `<input type="password" data-rvcv="pass" maxlength="64" autocomplete="off" placeholder="${c.pk ? '암구호 바꾸기' : '암구호(다른 방과 함께)'}"><button type="button" class="sim-btn" data-rvc="passset">넣기</button>`
    + (c.pk ? `<span class="rvc-tag" title="같은 암구호를 넣은 사람은 표지가 같습니다(암구호 자체는 저장하지 않습니다)">🔑 ${escHtml(c.pt || '')}</span><button type="button" class="sim-btn" data-rvc="passclr">지우기</button>` : '') + '</div>';
}
function _rvcSecUi() {
  const el = document.querySelector('#team-wrap .rvc-sec'); if (el) el.outerHTML = _rvcSecHtml();
  _rvcUi(); _tmBar();
}
function _rvcUi() {
  const a = document.getElementById('rvc-st'); if (a) domSet(a, 'html', _rvcStHtml());
  const b = document.getElementById('rvc-log'); if (b) domSet(b, 'html', _rvcLogHtml());
  document.querySelectorAll('[data-rvc="ptt"]').forEach(x => { x.classList.toggle('tx', !!rvc.tx); x.classList.toggle('rx', !rvc.tx && !!_rvcRxNow()); });
}
function rvcSetFreq(v) {
  const f = parseFloat(String(v).replace(',', '.'));
  if (!Number.isFinite(f) || f < 2 || f > 400) { _tmToast('📻 주파수를 MHz 로 넣으십시오(예: 118.850 · 121.500 · 243.000)', 'warn', 3500); return false; }
  rvc.freq = Math.round(f * 1000) / 1000; rvc.freqSet = true; _rvcUi(); _tmBar();
  _tmToast(`📻 ${rvc.freq.toFixed(3)} 에 맞췄습니다`, 'ok', 2000);
  return true;
}

// ── 누르기 — PTT 단추(누르고 있는 동안) · 주파수 · 마이크 · 소리 크기 · 전파 거리 · 키보드 V ──
let _rvcUiPtt = false;
document.addEventListener('pointerdown', e => {
  const b = e.target.closest && e.target.closest('[data-rvc="ptt"]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  if (!_rvcUiPtt) { _rvcUiPtt = true; radioPtt(true); }
}, true);
['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, () => { if (_rvcUiPtt) { _rvcUiPtt = false; radioPtt(false); } }, true));
document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('[data-rvc="ptt"]')) e.preventDefault(); }, true);   // 휴대폰 길게 누름 메뉴
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-rvc="freq"],[data-rvc="passset"],[data-rvc="passclr"]'); if (!b) return;
  const a = b.dataset.rvc;
  if (a === 'passclr') { rvcPassClear(); return; }
  const i = document.querySelector(`#team-wrap [data-rvcv="${a === 'freq' ? 'freq' : 'pass'}"]`); if (!i) return;
  if (a === 'freq') rvcSetFreq(i.value); else { const v = i.value; i.value = ''; rvcPassSet(v).catch(_swallow); }
});
document.addEventListener('change', e => {
  const x = e.target; if (!x || !x.dataset || !x.dataset.rvc) return;
  if (x.dataset.rvc === 'dev') { rvc.cfg.dev = x.value; _rvcSave(); _rvcMicClose(); }
  else if (x.dataset.rvc === 'range') { rvc.cfg.range = !!x.checked; _rvcSave(); }
  else if (x.dataset.rvc === 'sec') { rvc.cfg.sec = ['room', 'pass'].includes(x.value) && (x.value !== 'pass' || rvc.cfg.pk) ? x.value : ''; _rvcSave(); _rvcUi(); _tmBar(); }
});
document.addEventListener('input', e => {
  const x = e.target; if (!x || !x.dataset || x.dataset.rvc !== 'vol') return;
  rvc.cfg.vol = clamp(Math.round(+x.value || 0), 0, 100); _rvcSave(); _rvcBusTick();
});
document.addEventListener('keydown', e => {
  const x = e.target; if (e.key !== 'Enter' || !x || !x.dataset) return;
  if (x.dataset.rvcv === 'freq') { e.preventDefault(); rvcSetFreq(x.value); }
  else if (x.dataset.rvcv === 'pass') { e.preventDefault(); const v = x.value; x.value = ''; rvcPassSet(v).catch(_swallow); }
});
appKeyOn('down', e => {
  if (e.key !== 'v' && e.key !== 'V') return;
  if (radioSet().ownPttKey || e.ctrlKey || e.metaKey || e.altKey || appKeyTyping(e)) return;   // 제 키로 PTT 하는 기종(CN-235 — 43b-cn235ped)
  if (!kbdShortcuts) return;
  e.preventDefault(); if (e.repeat || rvc.keyPtt) return;
  rvc.keyPtt = true; radioPtt(true);
});
appKeyOn('up', e => { if ((e.key === 'v' || e.key === 'V') && rvc.keyPtt) { rvc.keyPtt = false; radioPtt(false); } });
