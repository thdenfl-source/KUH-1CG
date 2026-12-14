'use strict';
// ══════════════════════════════════════════════════════
// 00-link.js — 기기 사이 통로(앱과 휴대 기기 화면 remote.html 이 함께 읽는다)
//   · 암호 — 방 열쇠(AES-GCM 128)로 싸서 보낸다. 중계는 내용을 읽지 못한다(열쇠는 QR · 주소의 # 뒤에만 있다 — 서버로 가지 않는다)
//   · 중계 — 공개 MQTT(웹소켓)의 같은 방 이름에 붙어 주고받는다: TEAM WORK(70-team · 같은 하늘 — 예전 ✈ 협동 비행도 이것으로) ·
//            설정 옮기기 QR(58-help-qr) · 기기 분리(71-devscr)
//   · 같은 브라우저의 다른 창 — BroadcastChannel(인터넷 없이 곧바로)
//   · 직접 — WebRTC 데이터 통로(같은 Wi-Fi 면 중계를 거치지 않는다 · 신호만 중계로)
//   · 압축 — gzip(CompressionStream · 화면 HTML 19KB → 4KB 남짓)
//   이 파일은 앱의 다른 파일을 부르지 않는다(remote.html 은 꾸밈 · 이 파일 · remote-view.js 만 읽는다) — _swallow 는 두 쪽에 다 있다
//   (01-state.js · remote-view.js)
// ══════════════════════════════════════════════════════
const _u8b64 = u => {   // 큰 것도(화면 한 장) — 한 번에 펼치면 인자 수 한도를 넘는다
  let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const _b64u8 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const _rtcKeys = new Map();   // 열쇠 글 → CryptoKey(약속) — 글마다 다시 만들지 않는다
function _rtcKey(keyB64) {
  let k = _rtcKeys.get(keyB64);
  if (!k) { k = crypto.subtle.importKey('raw', _b64u8(keyB64), 'AES-GCM', false, ['encrypt', 'decrypt']); _rtcKeys.set(keyB64, k); if (_rtcKeys.size > 16) _rtcKeys.delete(_rtcKeys.keys().next().value); }
  return k;
}
function rtcNewKey() { return _u8b64(crypto.getRandomValues(new Uint8Array(16))); }
async function rtcEncU8(keyB64, u8) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await _rtcKey(keyB64), u8));
  const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return _u8b64(out);
}
async function rtcDecU8(keyB64, b64) {
  const all = _b64u8(b64);
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12) }, await _rtcKey(keyB64), all.slice(12)));
}
// 비밀번호 · 암구호 → 열쇠 바이트(PBKDF2-SHA256 · 단순화 22 — TEAM WORK 방 · 무전 암구호 · 건의사항 관리자 셋이 같은 두 줄을 따로 썼다)
//   salt 는 Uint8Array · n 번 되풀이 · bits(기본 256) → Uint8Array
async function pbkdf2Bits(secret, salt, n, bits = 256) {
  const base = await crypto.subtle.importKey('raw', typeof secret === 'string' ? new TextEncoder().encode(secret) : secret, 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: n }, base, bits));
}
async function rtcEnc(keyB64, text) { return rtcEncU8(keyB64, new TextEncoder().encode(text)); }
async function rtcDec(keyB64, b64) { return new TextDecoder().decode(await rtcDecU8(keyB64, b64)); }
// gzip — 없는 브라우저(아주 옛 것)는 압축 없이 보낸다(받는 쪽이 풀 수 있는지는 인사 글 gz 로 알린다)
const RTC_GZ = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
async function _rtcPipe(u8, ts) { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(ts)).arrayBuffer()); }
function rtcGz(u8) { return _rtcPipe(u8, new CompressionStream('gzip')); }
function rtcGunz(u8) { return _rtcPipe(u8, new DecompressionStream('gzip')); }
// 글(JS 값) ↔ 보낼 글(암호 · base64url) — 맨 앞 한 바이트: 0 그대로 · 1 gzip(600바이트가 넘을 때만)
async function rtcPack(keyB64, obj, gz) {
  let u = new TextEncoder().encode(JSON.stringify(obj)), f = 0;
  if (gz && RTC_GZ && u.length > 600) { u = await rtcGz(u); f = 1; }
  const b = new Uint8Array(u.length + 1); b[0] = f; b.set(u, 1);
  return rtcEncU8(keyB64, b);
}
async function rtcUnpack(keyB64, s) {
  const b = await rtcDecU8(keyB64, s);
  const u = b[0] === 1 ? await rtcGunz(b.subarray(1)) : b.subarray(1);
  return JSON.parse(new TextDecoder().decode(u));
}
const RTC_ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];   // 직접 통로의 바깥 주소 찾기(TEAM WORK 인터콤 · 기기 분리)
const RTC_MQTT_URLS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://test.mosquitto.org:8081'];
// ── 28 예비 중계 · 중계 상태 ──
//   예비 중계(직접 띄운 MQTT 웹소켓 중계 — 부대 서버 · 같은 와이파이의 노트북 등)를 넣으면 공개 중계 셋보다 먼저 잇는다.
//   서로 들으려면 같은 방의 모든 기기에 같은 예비 중계를 넣는다(기기 분리 QR 은 PC 의 예비 중계를 함께 싣는다 · 74-relay.js).
//   https 로 연 앱에서는 wss:// 만 된다(ws:// 는 이 기기 안 localhost · 127.0.0.1 만 — 브라우저가 섞인 내용을 막는다).
const RTC_RELAY_KEY = 'rtcRelay';
let _rtcRelayMem = null;   // 이번 창에서만(기기 분리 QR 로 받은 예비 중계 — 기기에 저장하지 않는다)
function rtcRelayOk(u) {
  const m = /^(wss?):\/\/([^\s/:?#]+)(:\d{1,5})?(\/[^\s]*)?$/i.exec(String(u || '').trim());
  if (!m) return false;
  return m[1].toLowerCase() === 'wss' || /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(m[2]) || (typeof location !== 'undefined' && location.protocol === 'http:');
}
function rtcRelayGet() {
  if (_rtcRelayMem) return _rtcRelayMem;
  let v = ''; try { v = localStorage.getItem(RTC_RELAY_KEY) || ''; } catch (e) { v = ''; }
  return rtcRelayOk(v) ? v.trim() : '';
}
function rtcRelayMem(u) { _rtcRelayMem = rtcRelayOk(u) ? String(u).trim() : null; }
function rtcMqttUrls() { const c = rtcRelayGet(); return c ? [c, ...RTC_MQTT_URLS.filter(u => u !== c)] : RTC_MQTT_URLS.slice(); }
//   열린 중계 줄 — 무엇(kind)이 어느 중계(url)에 이어졌는지 · 잇는 데 걸린 시간(conMs) · 왕복 시간(rtt · PING) · 이어진 때(since)
const RTC_LINKS = new Set();
function rtcLinkTrack(L, kind) { L.kind = kind; RTC_LINKS.add(L); return L; }
function rtcLinkUntrack(L) { RTC_LINKS.delete(L); }
function _rtcWsStart(L, ws, url) { L.url = url; L.t0 = Date.now(); L.rtt = null; L.conMs = null; L.since = 0; }
function _rtcWsAck(L, ws) { L.conMs = Date.now() - L.t0; L.since = Date.now(); _rtcPing(L, ws); }
function _rtcPing(L, ws) { L.pingT = Date.now(); try { ws.send(new Uint8Array([0xc0, 0])); } catch (e) { _swallow(e); } }
function _rtcPong(L) { if (L.pingT) L.rtt = Date.now() - L.pingT; }
function rtcRelayHost(u) { try { return new URL(String(u).replace(/^ws/i, 'http')).hostname.replace(/^(broker|www)\./, ''); } catch (e) { return String(u || ''); } }
function rtcRelayStat() {
  return [...RTC_LINKS].filter(L => !L.closed).map(L => ({ kind: L.kind || '', ready: !!L.ready, url: L.url || '', host: rtcRelayHost(L.url || ''), conMs: L.conMs, rtt: L.rtt, since: L.since || 0, custom: !!L.url && L.url === rtcRelayGet() }));
}
// 중계 점검 — 잇고(CONNECT → CONNACK) 걸린 시간을 잰 뒤 곧 닫는다(ms 안에 못 이으면 안 됨)
function rtcRelayProbe(url, ms = 6000) {
  return new Promise(res => {
    const t0 = Date.now(); let done = false, ws = null;
    const end = (ok, err) => { if (done) return; done = true; clearTimeout(tm); try { if (ws) ws.close(); } catch (e) { _swallow(e); } res({ url, ok, ms: Date.now() - t0, err: err || '' }); };
    const tm = setTimeout(() => end(false, '응답 없음'), ms);
    try { ws = new WebSocket(url, ['mqtt']); } catch (e) { end(false, '주소 잘못'); return; }
    ws.binaryType = 'arraybuffer';
    const st = { buf: new Uint8Array(0) };
    ws.onopen = () => { try { ws.send(_mq.connect('ssp' + Math.random().toString(36).slice(2, 12))); } catch (e) { end(false, '보내기 실패'); } };
    ws.onmessage = e => {
      const nb = new Uint8Array(e.data), m = new Uint8Array(st.buf.length + nb.length); m.set(st.buf); m.set(nb, st.buf.length); st.buf = m;
      if (_mq.parse(st).some(p => p.type === 0x20)) end(true);
    };
    ws.onerror = () => end(false, '이을 수 없음');
    ws.onclose = () => end(false, '닫힘');
  });
}
// MQTT 3.1.1(QoS 0) 아주 작은 부분만 — CONNECT · SUBSCRIBE · PUBLISH · PINGREQ
const _mq = {
  str(t) { const b = new TextEncoder().encode(t); return [b.length >> 8, b.length & 255, ...b]; },
  len(n) { const o = []; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; o.push(d); } while (n > 0); return o; },
  pkt(type, body) { return new Uint8Array([type, ..._mq.len(body.length), ...body]); },
  connect(id) { return _mq.pkt(0x10, [..._mq.str('MQTT'), 4, 0x02, 0, 60, ..._mq.str(id)]); },
  subscribe(topic) { return _mq.pkt(0x82, [0, 1, ..._mq.str(topic), 0]); },
  publish(topic, text) { return _mq.pkt(0x30, [..._mq.str(topic), ...new TextEncoder().encode(text)]); },
  // 받은 바이트를 패킷으로 — [{ type, topic, text }] · 남은 조각은 buf 에 둔다
  parse(st) {
    const out = [], b = st.buf;
    let i = 0;
    while (i + 2 <= b.length) {
      let mul = 1, n = 0, j = i + 1, d;
      do { if (j >= b.length) return out; d = b[j++]; n += (d & 127) * mul; mul *= 128; } while (d & 128);
      if (j + n > b.length) break;
      const type = b[i] & 0xf0, body = b.subarray(j, j + n);
      if (type === 0x30) { const tl = (body[0] << 8) | body[1]; out.push({ type, ret: (b[i] & 1) === 1, topic: new TextDecoder().decode(body.subarray(2, 2 + tl)), text: new TextDecoder().decode(body.subarray(2 + tl)) }); }   // ret — 남겨 두었던 글(구독하자마자 받은 것 · 70-team.js 방 목록)
      else out.push({ type });
      i = j + n;
    }
    st.buf = b.slice(i);
    return out;
  },
};
// ── MQTT 링크 하나(단순화 22 — 같은 잇기 · 다시 잇기 · PING 고리가 00-link · 70-team · 73-feedback 셋에 있었다)
//   mqLink({ kind, cid, url, subs, onMsg(topic, text, ret), pingMs = 30000, deadMs = 0, backMs = 1000 })
//   · url 을 안 주면 rtcMqttUrls() 를 차례로(예비 중계가 맨 앞) — 못 이으면 다음 중계 · 모두 안 되면 5초 뒤 처음부터 ·
//     이어졌다 끊기면 backMs 뒤 다시(다음에도 첫 중계부터 — 다른 중계로 가면 건너편과 서로 못 듣는다)
//   · url 을 주면 그 중계 하나만(건의사항 — 세 곳 모두에 따로 잇는다) — 이어졌다 끊겼을 때만 backMs 뒤 다시
//   · 죽은 줄 — 기기가 잠들었다 깨거나 Wi-Fi 가 바뀌면 웹소켓이 닫혔다는 알림 없이 멎는다: pingMs 마다 PING 을 보내고
//     deadMs(0 = 보지 않는다) 동안 아무것도(PINGRESP 도) 못 들으면 끊고 다시 잇는다 · kick() — 곧바로 다시 잇는다
//   → L { ready, closed, ws, url, rtt …, pub(topic, text, retain, keep), sub(t), unsub(t), kick(), close() }
//     pub — 이어지지 않았을 때는 retain · keep 인 것만 모아 두었다가(최대 40) 이으면 보낸다
function mqLink(o) {
  let k = 0, pid = 0;
  const pidB = () => { pid = pid % 65000 + 1; return [pid >> 8, pid & 255]; };
  const L = { ready: false, closed: false, ws: null, ping: null, rxT: 0, kicks: 0, subs: new Set(o.subs || []), q: [],
    pub(t, text, retain, keep) {
      const p = _mq.pkt(retain ? 0x31 : 0x30, [..._mq.str(t), ...new TextEncoder().encode(text)]);
      if (L.ready) { try { L.ws.send(p); } catch (e) { _swallow(e); } } else if (retain || keep) { L.q.push(p); if (L.q.length > 40) L.q.shift(); }
    },
    sub(t) { if (L.subs.has(t)) return; L.subs.add(t); if (L.ready) try { L.ws.send(_mq.pkt(0x82, [...pidB(), ..._mq.str(t), 0])); } catch (e) { _swallow(e); } },
    unsub(t) { if (!L.subs.delete(t)) return; if (L.ready) try { L.ws.send(_mq.pkt(0xa2, [...pidB(), ..._mq.str(t)])); } catch (e) { _swallow(e); } },
    kick() {
      if (L.closed) return;
      L.kicks++; k = 0;
      const w = L.ws;
      if (w && w.readyState <= 1) { L.now = true; try { w.close(); } catch (e) { _swallow(e); } }   // onclose 가 곧바로 다시 잇는다
    },
    close() { L.closed = true; L.ready = false; rtcLinkUntrack(L); clearInterval(L.ping); try { if (L.ws) L.ws.close(); } catch (e) { _swallow(e); } } };
  rtcLinkTrack(L, o.kind || 'link');   // 중계 상태(28 · 74-relay.js)
  const go = () => {
    if (L.closed) return;
    let url = o.url;
    if (!url) { const U = rtcMqttUrls(); if (k >= U.length) { k = 0; setTimeout(go, 5000); return; } url = U[k++]; }
    let ws; try { ws = new WebSocket(url, ['mqtt']); } catch (e) { _swallow(e); if (!o.url) go(); return; }
    L.ws = ws; ws.binaryType = 'arraybuffer'; _rtcWsStart(L, ws, url);
    const tx = p => { try { ws.send(p); } catch (e) { _swallow(e); } };
    const st = { buf: new Uint8Array(0) };
    ws.onopen = () => tx(_mq.connect((o.cid || 'ss') + Math.random().toString(36).slice(2, 12)));
    ws.onmessage = e => {
      L.rxT = Date.now();
      const nb = new Uint8Array(e.data), m = new Uint8Array(st.buf.length + nb.length); m.set(st.buf); m.set(nb, st.buf.length); st.buf = m;
      for (const p of _mq.parse(st)) {
        if (p.type === 0x20) {
          L.ready = true; k = 0;   // 다음에 끊기면 첫 중계부터
          L.subs.forEach(t => tx(_mq.pkt(0x82, [...pidB(), ..._mq.str(t), 0])));
          L.q.splice(0).forEach(tx);
          _rtcWsAck(L, ws);
          clearInterval(L.ping);
          L.ping = setInterval(() => {
            if (o.deadMs && Date.now() - L.rxT > o.deadMs) { try { ws.close(); } catch (er) { _swallow(er); } return; }   // 죽은 줄 — 닫고 다시
            _rtcPing(L, ws);
          }, o.pingMs || 30000);
        }
        else if (p.type === 0xd0) _rtcPong(L);   // PINGRESP — 왕복 시간
        else if (p.type === 0x30) { try { o.onMsg(p.topic, p.text, !!p.ret); } catch (er) { _swallow(er); } }
      }
    };
    ws.onclose = () => {
      const was = L.ready; L.ready = false; clearInterval(L.ping);
      if (L.ws !== ws || L.closed) return;
      const now = L.now; L.now = false;
      if (now || was || !o.url) setTimeout(go, now ? 0 : was ? o.backMs || 1000 : 0);   // 이어지지 못했으면 곧바로 다음 중계
    };
    ws.onerror = () => { try { ws.close(); } catch (e) { _swallow(e); } };
  };
  go();
  return L;
}
// 링크 하나 — rx 방을 듣고 tx 방으로 보낸다(기기 분리) · 검사는 window._rtcLinkFactory 로 바꿔 낀다
function rtcLinkOpen(rx, tx, onText, kind) {
  if (typeof window._rtcLinkFactory === 'function') return window._rtcLinkFactory(rx, tx, onText);
  const L = mqLink({ kind: kind || 'link', cid: 'ss', subs: [rx], pingMs: 20000, deadMs: 45000, onMsg: (t, text) => { if (t === rx) onText(text); } });
  const pub = L.pub; L.pub = text => pub(tx, text);
  return L;
}

// ── 방 통로 — 같은 방(room · 열쇠 key)의 건너편과 글(JS 값)을 주고받는다(기기 분리 · 71-devscr.js · remote-view.js) ──
//   side 'h'(화면을 내보내는 PC) · 'v'(보는 기기) — 중계 주제는 shinesong/rd/v1/<방>/<side> 로 나눠 제 글이 되돌아오지 않게 한다
//   길 셋: BroadcastChannel(같은 브라우저) · 직접(WebRTC 데이터 통로 — dcAdd 로 붙인다) · 중계(MQTT)
//   send(글, { bc, dc, mq, dcs, lossy }) — false 로 준 길은 건너뛴다(PC 는 보는 기기가 모두 가까운 길로 닿으면 중계로 보내지 않는다)
//     dcs — 직접 통로 중 이것들에만(그 화면을 보는 기기) · lossy — 밀려 있으면 버려도 되는 글(그림 — 다음 장이 곧 온다)
//   직접 통로는 한 글이 크면(그림) 6만 자씩 나눠 보내고 받는 쪽이 다시 잇는다(브라우저마다 한 번에 받는 크기가 다르다)
//   두 길로 온 같은 글은 한 번만 받는다(글마다 m — 무작위 번호) · 싸고 푸는 차례가 바뀌지 않게 줄을 세운다(화면은 앞 장에 덧붙이는 글이다)
function rdId() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
const RD_DC_PART = 60000;
function _rdDcSend(dc, s) {
  if (s.length <= RD_DC_PART) { dc.send(s); return; }
  const id = rdId(), n = Math.ceil(s.length / RD_DC_PART);   // 싼 글은 base64 라 '~' 로 시작하지 않는다
  for (let i = 0; i < n; i++) dc.send('~' + id + '.' + i + '.' + n + '.' + s.slice(i * RD_DC_PART, (i + 1) * RD_DC_PART));
}
function rdBus(room, key, side, onMsg) {
  const other = side === 'h' ? 'v' : 'h', base = 'shinesong/rd/v1/' + room + '/';
  const B = { room, key, side, closed: false, gz: RTC_GZ, bc: null, link: null, dcs: new Set(), seen: new Map(), parts: new Map(), qTx: Promise.resolve(), qRx: Promise.resolve(), sent: { bc: 0, dc: 0, mq: 0 }, got: { bc: 0, dc: 0, mq: 0 } };
  const rx = (s, via, dc) => {
    B.qRx = B.qRx.then(async () => {
      if (B.closed || typeof s !== 'string') return;
      let m; try { m = await rtcUnpack(key, s); } catch (e) { return; }   // 열쇠가 다른 글(옛 방 · 다른 사람) — 버린다
      if (!m || typeof m !== 'object') return;
      if (m.m) { if (B.seen.has(m.m)) return; B.seen.set(m.m, 1); if (B.seen.size > 800) B.seen.delete(B.seen.keys().next().value); }
      B.got[via]++;
      try { onMsg(m, via, dc); } catch (e) { _swallow(e); }
    });
  };
  try { B.bc = new BroadcastChannel('ss-rd-' + room); B.bc.onmessage = e => { const d = e.data; if (d && d.s === other) rx(d.p, 'bc'); }; } catch (e) { B.bc = null; }
  B.link = rtcLinkOpen(base + other, base + side, s => rx(s, 'mq'), 'devscr');
  B.send = (obj, to = {}) => {
    if (B.closed) return B.qTx;
    const msg = obj.m ? obj : { ...obj, m: rdId() };
    B.qTx = B.qTx.then(async () => {
      let s; try { s = await rtcPack(key, msg, B.gz); } catch (e) { _swallow(e); return; }
      if (B.closed) return;
      if (to.bc !== false && B.bc) { try { B.bc.postMessage({ s: side, p: s }); B.sent.bc++; } catch (e) { _swallow(e); } }
      if (to.dc !== false) for (const dc of (to.dcs || B.dcs)) {
        if (dc.readyState !== 'open' || (to.lossy && dc.bufferedAmount > 2e6)) continue;
        try { _rdDcSend(dc, s); B.sent.dc++; } catch (e) { _swallow(e); }
      }
      if (to.mq !== false && B.link && !(to.lossy && s.length > 90000)) { B.link.pub(s); B.sent.mq++; }
    });
    return B.qTx;
  };
  // 미리 싼 글을 곧바로 — 창을 닫는 순간(pagehide)에는 싸는 동안 기다릴 수 없다(기기의 '떠남' 글)
  B.pack = obj => rtcPack(key, obj.m ? obj : { ...obj, m: rdId() }, B.gz);
  B.raw = s => {
    if (B.closed || typeof s !== 'string') return;
    if (B.bc) { try { B.bc.postMessage({ s: side, p: s }); } catch (e) { _swallow(e); } }
    for (const dc of B.dcs) if (dc.readyState === 'open') { try { _rdDcSend(dc, s); } catch (e) { _swallow(e); } }
    if (B.link) B.link.pub(s);
  };
  // 나눠 온 조각을 잇는다(10초 안에 다 오지 않은 것은 버린다)
  const part = (s, dc) => {
    const a = s.indexOf('.'), b = s.indexOf('.', a + 1), c = s.indexOf('.', b + 1);
    const id = s.slice(1, a), i = +s.slice(a + 1, b), n = +s.slice(b + 1, c);
    if (!(n > 1 && n < 400 && i >= 0 && i < n)) return;
    let P = B.parts.get(id);
    if (!P) { P = { n, got: 0, a: new Array(n), t: Date.now() }; B.parts.set(id, P); }
    if (P.a[i] == null) { P.a[i] = s.slice(c + 1); P.got++; }
    if (P.got === P.n) { B.parts.delete(id); rx(P.a.join(''), 'dc', dc); }
    if (B.parts.size > 8) { const old = Date.now() - 10000; for (const [k, q] of B.parts) if (q.t < old) B.parts.delete(k); }
  };
  B.dcAdd = dc => {
    B.dcs.add(dc);
    dc.addEventListener('message', e => { const d = e.data; if (typeof d === 'string' && d[0] === '~') part(d, dc); else rx(d, 'dc', dc); });
    dc.addEventListener('close', () => B.dcs.delete(dc));
  };
  B.relayReady = () => !!(B.link && B.link.ready);
  B.kick = () => { if (B.link && typeof B.link.kick === 'function') B.link.kick(); };   // 인터넷 중계를 곧바로 다시 잇는다
  B.close = () => {
    B.closed = true;
    try { if (B.bc) B.bc.close(); } catch (e) { _swallow(e); }
    try { if (B.link) B.link.close(); } catch (e) { _swallow(e); }
    for (const dc of B.dcs) { try { dc.close(); } catch (e) { _swallow(e); } }
    B.dcs.clear();
  };
  return B;
}
// ── 직접 통로 하나(WebRTC 데이터 통로) — 신호(offer · answer · ice)는 sig(글)로 건너편에 보내고, 건너편 신호는 take 로 넣는다 ──
//   offerer(PC 쪽)가 통로를 만들고 건다 · 이어지면 onDc(통로) — 같은 Wi-Fi 면 인터넷 없이도 화면이 간다(신호를 나눈 뒤)
//   ice — 바깥 주소 찾기(STUN) 목록 · 인터넷 없이 잇기(QR 두 번)는 [](없으니 기다리지 않는다 — 같은 망 안의 주소만)
function rdPc(sig, onDc, offerer, ice) {
  if (typeof RTCPeerConnection !== 'function') return null;
  let pc; try { pc = new RTCPeerConnection({ iceServers: ice || RTC_ICE }); } catch (e) { _swallow(e); return null; }
  const P = { pc, q: [], chain: Promise.resolve(), made: Date.now(), dc: null };
  pc.onicecandidate = e => { if (e.candidate) sig({ k: 'ice', c: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate }); };
  const use = dc => { P.dc = dc; if (dc.readyState === 'open') onDc(dc); else dc.addEventListener('open', () => onDc(dc)); };
  if (offerer) {
    use(pc.createDataChannel('rd', { ordered: true }));
    P.chain = P.chain.then(async () => { await pc.setLocalDescription(await pc.createOffer()); sig({ k: 'offer', sdp: pc.localDescription.sdp }); }).catch(_swallow);
  } else pc.ondatachannel = e => use(e.channel);
  const flush = async () => { const q = P.q; P.q = []; for (const c of q) { try { await pc.addIceCandidate(c); } catch (e) { _swallow(e); } } };
  P.take = m => {
    P.chain = P.chain.then(async () => {
      if (m.k === 'offer' && !offerer) {
        await pc.setRemoteDescription({ type: 'offer', sdp: m.sdp });
        await pc.setLocalDescription(await pc.createAnswer());
        sig({ k: 'answer', sdp: pc.localDescription.sdp });
        await flush();
      } else if (m.k === 'answer' && offerer && pc.signalingState === 'have-local-offer') {
        await pc.setRemoteDescription({ type: 'answer', sdp: m.sdp });
        await flush();
      } else if (m.k === 'ice' && m.c) {
        if (pc.remoteDescription) { try { await pc.addIceCandidate(m.c); } catch (e) { _swallow(e); } }
        else if (P.q.length < 60) P.q.push(m.c);   // 건너편 설명(offer · answer)보다 먼저 온 것 — 받은 뒤에 넣는다
      }
    }).catch(_swallow);
    return P.chain;
  };
  // 주소(후보)를 다 모은 설명 — 신호를 한 번에 날라야 할 때(QR) · 다 모으지 못해도 ms 뒤에는 모은 만큼
  P.whole = (ms = 3000) => P.chain.then(() => new Promise(ok => {
    let t = 0;
    const done = () => { clearTimeout(t); pc.removeEventListener('icegatheringstatechange', chk); ok(pc.localDescription ? pc.localDescription.sdp : ''); };
    const chk = () => { if (pc.iceGatheringState === 'complete') done(); };
    t = setTimeout(done, ms); pc.addEventListener('icegatheringstatechange', chk); chk();
  }));
  P.state = () => pc.connectionState;
  P.close = () => { try { if (P.dc) P.dc.close(); } catch (e) { _swallow(e); } try { pc.close(); } catch (e) { _swallow(e); } };
  return P;
}
// ── 인터넷 없이 잇기(QR 두 번) — 신호(SDP)를 QR 에 싣는다: 꼭 필요한 것(ICE 이름 · 암호 · DTLS 지문 · 같은 망 주소)만 골라 줄인다 ──
//   600바이트 → 150바이트 남짓(QR 이 성겨 노트북 카메라로도 읽힌다) · 데이터 통로 하나뿐인 설명만 — 모르는 꼴이면 SDP 를 그대로 싣는다
//   mDNS 이름(브라우저가 숨긴 주소 xxxxxxxx-….local)은 16바이트로 줄여 '~' 를 붙인다
function rdSdpThin(sdp) {
  const g = re => { const m = re.exec(sdp); return m ? m[1] : ''; };
  const u = g(/^a=ice-ufrag:(\S+)/m), w = g(/^a=ice-pwd:(\S+)/m), fp = g(/^a=fingerprint:sha-256 ([0-9A-Fa-f:]+)/m), s = g(/^a=setup:(\w+)/m), mid = g(/^a=mid:(\S+)/m);
  const c = [];
  for (const m of sdp.matchAll(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gmi)) {
    const q = /^([0-9a-f]{8})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{12})\.local$/i.exec(m[1]);
    c.push([q ? '~' + _u8b64(Uint8Array.from(q.slice(1).join('').match(/../g), h => parseInt(h, 16))) : m[1], +m[2]]);
  }
  if (!u || !w || !fp || !s || !c.length || /^m=(audio|video)/m.test(sdp) || (sdp.match(/^m=/gm) || []).length !== 1) return { sdp };
  return { u, w, f: _u8b64(Uint8Array.from(fp.split(':'), h => parseInt(h, 16))), s, ...(mid && mid !== '0' ? { mid } : {}), c: c.slice(0, 8) };
}
function rdSdpFat(o) {
  if (!o || typeof o !== 'object') return '';
  if (typeof o.sdp === 'string') return o.sdp;
  const ok = x => typeof x === 'string' && /^[\w+/=.~:-]{1,256}$/.test(x);
  if (!ok(o.u) || !ok(o.w) || !ok(o.f) || !/^(actpass|active|passive)$/.test(o.s) || !Array.isArray(o.c)) return '';
  const fp = [..._b64u8(o.f)].map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(':'), mid = ok(o.mid) ? o.mid : '0';
  const host = a => { if (a[0] !== '~') return a; const h = [..._b64u8(a.slice(1))].map(b => b.toString(16).padStart(2, '0')).join(''); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}.local`; };
  const cand = o.c.filter(x => Array.isArray(x) && ok(String(x[0])) && x[1] > 0 && x[1] < 65536).slice(0, 8)
    .map((x, i) => `a=candidate:${i + 1} 1 udp ${2113937151 - i} ${host(String(x[0]))} ${x[1] | 0} typ host`);
  return ['v=0', `o=- ${Date.now()}${(Math.random() * 1e6) | 0} 2 IN IP4 127.0.0.1`, 's=-', 't=0 0', `a=group:BUNDLE ${mid}`, 'a=msid-semantic: WMS',
    'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', ...cand, `a=ice-ufrag:${o.u}`, `a=ice-pwd:${o.w}`,
    `a=fingerprint:sha-256 ${fp}`, `a=setup:${o.s}`, `a=mid:${mid}`, 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n');
}
