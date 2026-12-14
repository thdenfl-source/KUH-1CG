// ─────────────────────────────────────────────────────────────
// 13b-fcpser.js — 직접 만든 FCP 패널(아두이노 메가 · USB) 잇기(Web Serial)
//
// 실물 패널은 FCP SIMPLE(07b-fcp.js)과 배치가 같다 — 노브 10개(IAS · HDG · VS · ALT.A · CR.HT · H.HT ·
// BARO · UPLIM · CRS · DH)와 사각 버튼 6개(ALT · 빈칸 · NAVD CPL · 빈칸 · T-DOWN · T.D.HOV).
// 아두이노가 USB 시리얼(9600)로 한 줄씩 보낸다:
//   ENC,이름,+n / -n   노브를 n 칸 돌렸다(시계 +) — FCP SIMPLE 노브 ‹ › 를 n 번 누른 것과 같다
//   PUSH,이름,1 / 0    노브 누름 / 뗌 — 누를 때 FCP SIMPLE 노브 가운데 누름과 같다
//   BTN,이름,1 / 0     사각 버튼 누름 / 뗌 — 누를 때 FCP SIMPLE 버튼과 같다
//   READY              보드가 막 켜졌다(포트를 열면 메가가 다시 시작한다)
// 이름은 대소문자 · 점 · 줄표를 가리지 않는다(ALT.A = ALTA = alta). 기능은 FCPS_KNOBS · FCPS_BTNS 를 그대로 따른다.
// 한 번 허락한 포트는 권한이 남는다 — 다음에 열 때 · USB 를 다시 꽂을 때 저절로 다시 잇는다('해제'를 누르면 잇지 않는다).
// 패널 코드 올리기(아래 '코드 올리기') — 아두이노 IDE 없이 이 화면에서 메가에 코드를 올린다(STK500v2 · 메가 부트로더와
// 아두이노 IDE 가 하는 그대로). 올릴 코드는 13c-fcpfw.js(FCPFW — docs/fcp_panel/fcp_panel.ino 를 tools/build-fcp-fw.mjs 로 구운 HEX).
// ─────────────────────────────────────────────────────────────

const FCPSER_BAUD = 9600;
// 아두이노 이름 → FCP SIMPLE 키(대문자 · 점 · 줄표 · 칸을 뺀 뒤) — 처음 나눠 준 아두이노 코드의 E6 은 H.HT 다
const FCPSER_ALIAS = { e6: 'hht', navdcpl: 'navd', tdhov: 'tdh' };
const FCPSER_WHY_MSG = {
  IOS: '아이패드 · 아이폰은 모두 사파리(WebKit) 엔진이라 USB 시리얼(Web Serial)이 없습니다 — 맥 · 윈도우의 크롬 · 엣지에서 쓰십시오.',
  INSECURE: 'https 로 열어야 FCP 패널을 이을 수 있습니다.',
  BROWSER: '이 브라우저는 USB 시리얼(Web Serial)을 지원하지 않습니다 — 크롬 · 엣지를 쓰십시오.',
};

// 연결 상태 — port: 열려 있는 SerialPort · buf: 줄바꿈이 오기 전까지 모은 글자 · count · last: 받은 줄 수 · 마지막 줄(진단) ·
//   ready: READY 를 받았는가 · err: 마지막 문제 · dev: 장치 이름 · fw: 코드 올리기 진행({ busy, pct, msg, ok, err })
const FCPSER = { port: null, reader: null, buf: '', count: 0, last: '', ready: false, err: '', dev: '', fw: null };

function _fcpSerKey(s) {
  const k = String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return FCPSER_ALIAS[k] || k;
}
// 노브 n 칸 — FCP SIMPLE 노브 한 칸(rot)의 n 배
function _fcpSerTurn(k, n) {
  const d = FCPS_KNOBS[k];
  if (!d || !d.rot || !n) return false;
  const [f, step] = d.rot;
  if (f === 'baro') fcpsBaro(step * n); else applyDelta(f, step * n);
  fcpsSync();
  return true;
}
// [액션 이름, 인자…] — 화면 버튼(data-act)과 같은 레지스트리에서 찾아 부른다
function _fcpSerAct(p) {
  if (!p || !p[0]) return false;
  const fn = _actLookup(p[0], APP_ACT, CDU_ACT);
  if (typeof fn !== 'function') return false;
  fn(...p.slice(1));
  fcpsSync();
  return true;
}
// 한 줄 — 알아듣고 처리했으면 true
function fcpSerLine(line) {
  const s = String(line || '').trim();
  if (!s) return false;
  FCPSER.count++; FCPSER.last = s.slice(0, 40);
  // 보내던 중 보드가 다시 시작하면 앞 조각이 붙는다(READREADY) — 끝이 READY 면 준비된 것
  if (/READY$/.test(s)) { FCPSER.ready = true; return true; }
  const [type, name, val] = s.split(',');
  const k = _fcpSerKey(name), n = parseInt(val, 10);
  if (!Number.isFinite(n)) return false;
  try {
    if (type === 'ENC') return _fcpSerTurn(k, n);
    const knob = FCPS_KNOBS[k], btn = FCPS_BTNS[k];
    if (type === 'PUSH') return n === 1 ? _fcpSerAct(knob && knob.push) : !!knob;   // 뗄 때는 할 일이 없다
    if (type === 'BTN') return n === 1 ? _fcpSerAct(btn && [btn.act]) : !!btn;
  } catch (e) { _swallow(e); }
  return false;
}
// 받은 글자 — 줄 단위로 끊어 fcpSerLine 에 넘긴다(한 번에 여러 줄 · 줄 중간에서 끊겨 와도 된다)
function fcpSerFeed(txt) {
  FCPSER.buf += String(txt || '');
  if (FCPSER.buf.length > 4096) FCPSER.buf = FCPSER.buf.slice(-256);   // 줄바꿈 없이 쌓이면(속도가 다를 때 등) 버린다
  const lines = FCPSER.buf.split('\n');
  FCPSER.buf = lines.pop();
  let n = 0;
  lines.forEach(l => { if (fcpSerLine(l)) n++; });
  if (lines.length) _fcpSerLive();
  return n;
}

function fcpSerWhy() {
  if (navigator.serial && navigator.serial.requestPort) return '';
  if (joyIsIos(navigator.userAgent, navigator.maxTouchPoints, navigator.platform)) return 'IOS';
  if (!window.isSecureContext) return 'INSECURE';
  return 'BROWSER';
}
function fcpSerStatus() {
  const why = fcpSerWhy();
  return { supported: !why, why, msg: why ? FCPSER_WHY_MSG[why] : '', open: !!FCPSER.port, ready: FCPSER.ready,
           count: FCPSER.count, last: FCPSER.last, name: FCPSER.dev, err: FCPSER.err };
}
function _fcpSerPortName(port) {
  const i = (port && port.getInfo && port.getInfo()) || {};
  const hex = x => (x || 0).toString(16).padStart(4, '0');
  const nm = (i.usbVendorId === 0x2341 || i.usbVendorId === 0x2a03) ? 'Arduino' : 'USB 시리얼';
  return i.usbVendorId != null ? `${nm} (${hex(i.usbVendorId)}:${hex(i.usbProductId)})` : nm;
}

async function _fcpSerOpen(port) {
  if (!port || FCPSER.port) return false;
  try { await port.open({ baudRate: FCPSER_BAUD }); }
  catch (e) {
    _swallow(e);
    FCPSER.err = '포트를 열 수 없습니다 — 아두이노 IDE 의 시리얼 모니터가 켜져 있으면 닫고 다시 누르십시오';
    return false;
  }
  FCPSER.port = port; FCPSER.err = ''; FCPSER.ready = false; FCPSER.count = 0; FCPSER.last = ''; FCPSER.buf = '';
  FCPSER.dev = _fcpSerPortName(port);
  _fcpSerLoop(port);
  return true;
}
// 읽기 — 통신 오류(넘침 등)면 새로 읽고, 장치가 빠지면(readable 이 없어짐) 닫는다
async function _fcpSerLoop(port) {
  const dec = new TextDecoder();
  let errs = 0;
  while (FCPSER.port === port && port.readable && errs < 5) {
    let rd;
    try { rd = port.readable.getReader(); } catch (e) { _swallow(e); break; }
    FCPSER.reader = rd;
    try {
      for (;;) {
        const { value, done } = await rd.read();
        if (done) break;
        if (value && value.length) { fcpSerFeed(dec.decode(value, { stream: true })); errs = 0; }
      }
    } catch (e) { _swallow(e); errs++; }
    finally { try { rd.releaseLock(); } catch (e) { _swallow(e); } }
  }
  if (FCPSER.port === port) {      // 사용자가 해제한 게 아니다 — 빠졌거나 오류
    await _fcpSerClose();
    FCPSER.err = '연결이 끊겼습니다 — USB 를 다시 꽂으면 저절로 이어집니다';
    _fcpSerUi();
  }
}
async function _fcpSerClose() {
  const port = FCPSER.port, rd = FCPSER.reader;
  FCPSER.port = null; FCPSER.reader = null; FCPSER.ready = false; FCPSER.buf = '';
  try { if (rd) { await rd.cancel(); rd.releaseLock(); } } catch (e) { _swallow(e); }
  try { if (port) await port.close(); } catch (e) { _swallow(e); }
}

// 조종장치 화면의 '연결' — 브라우저의 포트 선택 창을 띄운다(누름이 있어야 뜬다)
async function fcpSerPick() {
  const s = fcpSerStatus();
  if (!s.supported) { uiAlert(s.msg); return false; }
  if (FCPSER.port || _fcpFwBusy()) { _fcpSerUi(); return true; }
  let port = null;
  try { port = await navigator.serial.requestPort(); }
  catch (e) { if (!e || e.name !== 'NotFoundError') _swallow(e); return false; }   // NotFoundError — 고르지 않고 닫음
  lsDel('fcpSerOff');
  const ok = await _fcpSerOpen(port);
  _fcpSerUi();
  return ok;
}
// '해제' — 포트를 닫고, 다음부터 저절로 잇지 않는다(아두이노 IDE 로 코드를 올릴 때)
async function fcpSerDrop() {
  lsSet('fcpSerOff', '1');
  await _fcpSerClose();
  FCPSER.err = '';
  _fcpSerUi();
}

// ── 조종장치 화면(09g-cdu-cl-ctl.js renderControlsScreen)의 한 줄 ──
function _fcpSerStText(s) {
  if (!s.supported) return [s.msg, '#5a6673'];
  if (_fcpFwBusy()) return ['패널 코드를 올리는 중입니다 — 끝나면 저절로 다시 잇습니다', '#ffcc44'];
  if (s.open) return s.count ? [`연결됨 — ${s.name} · 받은 신호 ${s.count} · 마지막 ${s.last}`, '#00ff88']
                             : [`${s.name} 을(를) 열었습니다 — 노브를 돌리거나 눌러 보십시오`, '#ffcc44'];
  if (s.err) return [s.err, '#ff8877'];
  return ['직접 만든 FCP 패널(아두이노)을 USB 로 꽂고 누르십시오 — 노브 · 버튼이 화면 FCP 와 똑같이 움직입니다', '#567'];
}
function fcpSerRow() {
  const s = fcpSerStatus(), [t, c] = _fcpSerStText(s);
  return `<div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;">` +
    `<div data-act="fcpSerPick" style="flex:1;padding:9px 10px;border:1px solid ${s.open ? '#00e5ff66' : (s.supported ? '#2a4a5a' : '#232a33')};` +
    `border-radius:5px;background:${s.supported ? '#0a1620' : '#0c1014'};cursor:pointer;">` +
    `<div style="color:${s.supported ? '#8ac6ff' : '#5a6673'};font-size:12px;font-weight:bold;">` +
    `🎛 FCP 패널 연결 (아두이노 · USB)${s.supported ? '' : ' — 이 기기에서는 못 씀'}</div>` +
    `<div id="fcpser-st" style="color:${c};font-size:9px;margin-top:2px;line-height:1.4;">${escHtml(t)}</div></div>` +
    (s.open ? `<div data-act="fcpSerDrop" style="flex:0 0 auto;color:#ff8877;font-size:9px;border:1px solid #5a2a2a;` +
              `border-radius:3px;padding:5px 9px;cursor:pointer;">해제</div>` : '') + `</div>` + fcpFwRow(s);
}
// 받은 신호 수 · 마지막 줄은 화면을 다시 그리지 않고 그 칸만 고친다
function _fcpSerLive() {
  const el = document.getElementById('fcpser-st');
  if (!el) return;
  const [t, c] = _fcpSerStText(fcpSerStatus());
  domSet(el, 'text', t); domSet(el, 'color', c);
}
function _fcpSerUi() {
  try { if (currentMode === 'CONTROLS') switchMode('CONTROLS'); } catch (e) { _swallow(e); }
}

// ── 패널 코드 올리기 — STK500v2(메가 2560 부트로더 · avrdude 'wiring' 과 같은 순서) ──
// 리셋(DTR) → 부트로더와 인사(SIGN_ON) → 칩 확인(서명 1E 98 01) → 256바이트씩 쓰기 → 다시 읽어 맞춰 보기 → 끝(앱 시작).
// 부트로더는 쓰기로 지워지지 않는다 — 중간에 끊겨도 다시 누르면 처음부터 다시 올릴 수 있다(보드가 망가지지 않는다).
// 밖에서 쓰는 것은 FCPSTK.{ frame, take, image, flashPort, sleep, MSG } 뿐 — 나머지는 이 안에 닫아 둔다.
const FCPSTK = (() => {
  const BAUD = 115200, PAGE = 256, MAX = 253952;   // 메가 2560 — 부트로더 8KB 를 뺀 자리
  const SIG = [0x1E, 0x98, 0x01];
  const MSG = {
    BUSY: '포트를 열 수 없습니다 — 아두이노 IDE(시리얼 모니터 · 업로드) 같은 다른 프로그램을 닫고 다시 누르십시오',
    NOSYNC: '보드가 응답하지 않습니다 — USB 를 뽑았다 다시 꽂고 다시 누르십시오(메가 2560 인지 · 다른 프로그램이 포트를 쓰지 않는지 확인)',
    WRITE: '쓰는 중 응답이 끊겼습니다 — USB 를 다시 꽂고 다시 누르십시오(보드는 망가지지 않습니다)',
    VERIFY: '다시 읽어 보니 값이 다릅니다 — 다시 누르십시오',
  };

  // 틀 하나: 1B · 순번 · 길이(2) · 0E · 본문 · XOR 검사합
  function frame(seq, body) {
    const n = body.length, f = new Uint8Array(n + 6);
    f.set([0x1B, seq & 0xff, n >> 8, n & 0xff, 0x0E]); f.set(body, 5);
    let x = 0; for (let i = 0; i < n + 5; i++) x ^= f[i];
    f[n + 5] = x;
    return f;
  }
  // 받은 바이트(배열)에서 온전한 틀 하나를 꺼낸다 — 앞의 잡음 · 검사합이 틀린 것은 버린다 · 덜 왔으면 null
  function take(buf) {
    for (;;) {
      const i = buf.indexOf(0x1B);
      if (i < 0) { buf.length = 0; return null; }
      if (i) buf.splice(0, i);
      if (buf.length < 6) return null;
      const n = (buf[2] << 8) | buf[3];
      if (buf[4] !== 0x0E || n > 300) { buf.shift(); continue; }
      if (buf.length < n + 6) return null;
      let x = 0; for (let j = 0; j < n + 5; j++) x ^= buf[j];
      if (x !== buf[n + 5]) { buf.shift(); continue; }
      const f = { seq: buf[1], body: buf.slice(5, 5 + n) };
      buf.splice(0, n + 6);
      return f;
    }
  }
  // Intel HEX → 메가에 쓸 바이트(256 바이트 쪽 단위로 0xFF 를 채운다)
  function image(hex) {
    const mem = new Uint8Array(MAX).fill(0xff);
    let top = 0, base = 0;
    for (const raw of String(hex || '').split(/\r?\n/)) {
      const l = raw.trim();
      if (!l) continue;
      const b = [];
      for (let i = 1; i < l.length; i += 2) b.push(parseInt(l.substr(i, 2), 16));
      if (l[0] !== ':' || b.length !== b[0] + 5 || b.some(Number.isNaN)) throw new Error('HEX 줄이 잘못됐습니다: ' + l.slice(0, 20));
      if (b.reduce((a, x) => a + x, 0) & 0xff) throw new Error('HEX 검사합이 틀립니다: ' + l.slice(0, 20));
      const type = b[3], n = b[0];
      if (type === 0) {
        const a = base + ((b[1] << 8) | b[2]);
        if (a + n > MAX) throw new Error('코드가 메가 2560 자리를 넘습니다');
        mem.set(b.slice(4, 4 + n), a);
        top = Math.max(top, a + n);
      } else if (type === 1) break;
      else if (type === 2) base = ((b[4] << 8) | b[5]) << 4;
      else if (type === 4) base = ((b[4] << 8) | b[5]) * 65536;
    }
    if (!top) throw new Error('HEX 가 비었습니다');
    return mem.slice(0, Math.ceil(top / PAGE) * PAGE);
  }

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  // 읽기 펌프 — 받은 바이트를 io.buf 에 모으고, 기다리는 쪽(io.wake)을 깨운다
  function pump(port) {
    const io = { buf: [], wake: null, dead: false, rd: port.readable.getReader(), wr: port.writable.getWriter() };
    io.pump = (async () => {
      try {
        for (;;) {
          const { value, done } = await io.rd.read();
          if (done) break;
          if (value) for (const x of value) io.buf.push(x);
          if (io.wake) io.wake();
        }
      } catch (e) { _swallow(e); }
      io.dead = true;
      if (io.wake) io.wake();
    })();
    return io;
  }
  function wait(io, ms) {
    return new Promise(res => {
      const t = setTimeout(() => { io.wake = null; res(); }, ms);
      io.wake = () => { clearTimeout(t); io.wake = null; res(); };
    });
  }
  async function unpump(io) {
    try { await io.rd.cancel(); await io.pump; } catch (e) { _swallow(e); }
    try { io.rd.releaseLock(); } catch (e) { _swallow(e); }
    try { io.wr.releaseLock(); } catch (e) { _swallow(e); }
  }
  // 명령 하나 — 같은 순번 · 같은 명령의 대답 본문(상태 0 = 됨)을 돌려준다 · 시간 안에 없으면 null
  async function cmd(io, st, body, ms) {
    st.seq = (st.seq + 1) & 0xff;
    await io.wr.write(frame(st.seq, body));
    const end = Date.now() + (ms || 1000);
    for (;;) {
      let f;
      while ((f = take(io.buf))) if (f.seq === st.seq && f.body[0] === body[0]) return f.body[1] === 0 ? f.body : null;
      const left = end - Date.now();
      if (left <= 0 || io.dead) return null;
      await wait(io, left);
    }
  }
  async function must(io, st, body, ms, why) {
    const r = await cmd(io, st, body, ms);
    if (!r) throw new Error(why);
    return r;
  }
  // 쪽 주소(바이트) — 부트로더는 워드 주소를 받는다(맨 윗 비트 0x80 은 avrdude 처럼 '넓은 주소' 표시)
  const addr = (io, st, a, why) => must(io, st, [0x06, 0x80, (a >> 17) & 0xff, (a >> 9) & 0xff, (a >> 1) & 0xff], 500, why);

  // 포트 하나에 이미지를 올리고 맞춰 본다 — prog(글, 0~100) 로 진행을 알린다 · 실패하면 까닭을 담은 Error
  async function flashPort(port, img, prog) {
    const say = prog || (() => {});
    try { await port.open({ baudRate: BAUD, bufferSize: 4096 }); }
    catch (e) { _swallow(e); throw new Error(MSG.BUSY); }
    const io = pump(port), st = { seq: 0 }, pages = img.length / PAGE;
    try {
      say('보드를 다시 시작합니다…', 0);
      await port.setSignals({ dataTerminalReady: false, requestToSend: false });
      await sleep(100);
      await port.setSignals({ dataTerminalReady: true, requestToSend: true });
      await sleep(50);
      io.buf.length = 0;
      let on = null;
      for (let i = 0; i < 12 && !on; i++) on = await cmd(io, st, [0x01], 250);   // 부트로더가 깰 때까지 몇 번 인사
      if (!on || !String.fromCharCode(...on.slice(3)).includes('AVRISP')) throw new Error(MSG.NOSYNC);
      const sig = [];
      for (let i = 0; i < 3; i++) sig.push((await must(io, st, [0x1B, 0x04, 0x30, 0x00, i, 0x00], 500, MSG.NOSYNC))[2]);
      if (sig.join() !== SIG.join()) {
        throw new Error(`메가 2560 이 아닙니다(칩 서명 ${sig.map(x => x.toString(16).padStart(2, '0')).join(' ')}) — 이 코드는 메가 2560 전용입니다`);
      }
      await must(io, st, [0x10, 200, 100, 25, 32, 0, 0x53, 3, 0xAC, 0x53, 0x00, 0x00], 1000, MSG.NOSYNC);
      for (let p = 0; p < pages; p++) {
        const a = p * PAGE;
        await addr(io, st, a, MSG.WRITE);
        await must(io, st, [0x13, PAGE >> 8, PAGE & 0xff, 0xC1, 0x0A, 0x40, 0x4C, 0x20, 0x00, 0x00, ...img.subarray(a, a + PAGE)],
          1500, MSG.WRITE);
        say(`쓰는 중… ${p + 1}/${pages}`, Math.round((p + 1) / pages * 70));
      }
      for (let p = 0; p < pages; p++) {
        const a = p * PAGE;
        await addr(io, st, a, MSG.WRITE);
        const r = await must(io, st, [0x14, PAGE >> 8, PAGE & 0xff, 0x20], 1500, MSG.WRITE);
        for (let i = 0; i < PAGE; i++) {
          if (r[2 + i] !== img[a + i]) throw new Error(`${MSG.VERIFY}(주소 0x${(a + i).toString(16)})`);
        }
        say(`맞춰 보는 중… ${p + 1}/${pages}`, 70 + Math.round((p + 1) / pages * 30));
      }
      await cmd(io, st, [0x11, 1, 1], 500);   // 끝 — 부트로더가 새 코드를 시작한다(대답이 없어도 이미 다 썼다)
      say('다 올렸습니다', 100);
      return { bytes: img.length, pages };
    } finally {
      await unpump(io);
      try { await port.close(); } catch (e) { _swallow(e); }
    }
  }
  return { frame, take, image, flashPort, sleep, MSG };
})();

function _fcpFwBusy() { return !!(FCPSER.fw && FCPSER.fw.busy); }
// 조종장치 화면의 '패널 코드 올리기'
async function fcpFwFlash() {
  const s = fcpSerStatus();
  if (!s.supported) { uiAlert(s.msg); return false; }
  if (_fcpFwBusy()) return false;
  if (!await uiConfirm(`FCP 패널(아두이노 메가 2560)에 시뮬레이터용 코드를 올립니다(${FCPFW.bytes} 바이트 · 10초 남짓).\n\n` +
      '• 올리는 동안 USB 를 뽑지 마십시오.\n• 아두이노 IDE 의 시리얼 모니터가 켜져 있으면 먼저 닫으십시오.\n' +
      '• 패널이 연결돼 있지 않으면 다음 창에서 아두이노 포트를 고르십시오.', { okText: '올리기' })) return false;
  let port = FCPSER.port;
  if (!port) {
    try { port = await navigator.serial.requestPort(); }
    catch (e) { if (!e || e.name !== 'NotFoundError') _swallow(e); return false; }
  }
  FCPSER.fw = { busy: true, pct: 0, msg: '준비 중…' };
  if (FCPSER.port) await _fcpSerClose();
  _fcpSerUi();
  try {
    const r = await FCPSTK.flashPort(port, FCPSTK.image(FCPFW.hex), (msg, pct) => { FCPSER.fw.msg = msg; FCPSER.fw.pct = pct; _fcpFwLive(); });
    FCPSER.fw = { ok: true, msg: `✓ 다 올렸습니다 — ${r.bytes} 바이트 · 다시 읽어 맞춰 봄 · 패널이 다시 시작합니다` };
  } catch (e) {
    _swallow(e);
    FCPSER.fw = { err: true, msg: '✗ ' + ((e && e.message) || String(e)) };
  }
  _fcpFwLive();
  await FCPSTK.sleep(1500);   // 새 코드가 켜질 틈
  lsDel('fcpSerOff');
  await _fcpSerOpen(port);
  _fcpSerUi();
  return !!FCPSER.fw.ok;
}
// 코드 받기 — 'ino'(아두이노 IDE 로 고치거나 올릴 때) · 'hex'(avrdude 등 다른 도구로 올릴 때)
function fcpFwDownload(kind) {
  if (kind === 'hex') appDownload('fcp_panel.ino.mega.hex', FCPFW.hex + '\n', 'text/plain');
  else appDownload(FCPFW.name, FCPFW.src, 'text/plain');
}

function _fcpFwStText() {
  const f = FCPSER.fw;
  if (!f) return ['아두이노 IDE 없이 여기서 메가에 코드를 올립니다 — 새 보드 · 보드를 바꿨을 때 · 코드가 망가졌을 때', '#567'];
  if (f.busy) return [`${f.msg} (${f.pct || 0}%) — USB 를 뽑지 마십시오`, '#ffcc44'];
  return [f.msg, f.ok ? '#00ff88' : '#ff8877'];
}
function fcpFwRow(s) {
  const [t, c] = _fcpFwStText(), on = s.supported && !_fcpFwBusy();
  const dl = (k, lbl) => `<div data-act="fcpFwDownload" data-arg='["${k}"]' style="color:#8ac6ff;font-size:9px;` +
    `border:1px solid #2a4a5a;border-radius:3px;padding:4px 8px;cursor:pointer;">${lbl}</div>`;
  return `<div data-act="fcpFwFlash" style="padding:8px 10px;margin-bottom:4px;border:1px solid ${on ? '#2a4a5a' : '#232a33'};border-radius:5px;` +
    `background:${on ? '#0a1620' : '#0c1014'};cursor:pointer;">` +
    `<div style="color:${on ? '#8ac6ff' : '#5a6673'};font-size:12px;font-weight:bold;">⬆ 패널 코드 올리기</div>` +
    `<div id="fcpfw-st" style="color:${c};font-size:9px;margin-top:2px;line-height:1.4;">${escHtml(t)}</div></div>` +
    `<div style="display:flex;justify-content:flex-end;align-items:center;gap:6px;margin-bottom:5px;">` +
    `<span style="color:#4a5563;font-size:9px;margin-right:auto;">코드 파일 받기(아두이노 IDE · 예비용)</span>` +
    dl('ino', '⬇ .ino') + dl('hex', '⬇ HEX') + `</div>`;
}
function _fcpFwLive() {
  const el = document.getElementById('fcpfw-st');
  if (!el) return;
  const [t, c] = _fcpFwStText();
  domSet(el, 'text', t); domSet(el, 'color', c);
}

try { appRegister({ fcpSerPick, fcpSerDrop, fcpFwFlash, fcpFwDownload }); } catch (e) { _swallow(e); }

// 한 번 허락한 포트 — 열 때 · USB 를 다시 꽂을 때 조용히 다시 잇는다('해제'를 눌렀으면 그대로 둔다)
(function fcpSerAutoReopen() {
  if (!navigator.serial || !navigator.serial.getPorts) return;
  const off = () => lsGet('fcpSerOff', '') === '1';
  navigator.serial.getPorts().then(ps => {
    if (!FCPSER.port && !off() && !_fcpFwBusy() && ps && ps.length) _fcpSerOpen(ps[0]).then(_fcpSerUi);
  }).catch(e => _swallow(e));
  navigator.serial.addEventListener('connect', e => {
    if (!FCPSER.port && !off() && !_fcpFwBusy()) _fcpSerOpen(e.target).then(_fcpSerUi);
  });
  navigator.serial.addEventListener('disconnect', e => {
    if (FCPSER.port && e.target === FCPSER.port) _fcpSerClose().then(() => { FCPSER.err = 'USB 가 빠졌습니다 — 다시 꽂으면 저절로 이어집니다'; _fcpSerUi(); });
  });
})();
