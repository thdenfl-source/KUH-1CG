// ─────────────────────────────────────────────────────────────
// 00-ui.js — 인앱 알림/확인/입력 다이얼로그
// index.html 에서 분리한 조각. 클래식 스크립트라 전역 스코프를 공유하므로
// 로드 순서가 곧 실행 순서다. 순서를 바꾸면 동작이 달라진다.
//
// 브라우저 기본 alert/confirm/prompt 는 모달이 뜬 동안 스크립트를 멈춘다.
// 시뮬레이터는 requestAnimationFrame 으로 계속 돌아가야 하는데, 모달이 뜨면
// 그 루프가 통째로 정지하고 iOS 사파리에서는 복귀 후 화면이 튀거나 전체화면이
// 풀린다. 그래서 여기 있는 uiAlert / uiConfirm / uiPrompt 로 모두 대체했다.
//
// 셋 다 Promise 를 돌려준다(브라우저 원본과 달리 동기 반환이 아니다).
//   await uiAlert('메시지')            → undefined
//   await uiConfirm('물음')            → true / false
//   await uiPrompt('라벨', '기본값')   → 문자열 또는 null(취소)
//   await uiPrompt('라벨', 0, {numeric:true})  → 모바일에서 숫자 키패드
//   await uiConfirm('물음', {linkHref:'https://…'})  → 확인 버튼이 새 탭 링크
// 호출부는 async 함수로 바꾸고 await 를 붙여야 한다.
//
// uiToast 는 대기 없이 잠깐 떴다 사라지는 알림이다. 결과를 알리기만 하고
// 사용자의 응답이 필요 없는 자리에 쓴다.
// ─────────────────────────────────────────────────────────────

(function () {
  const CSS = `
  .ui-dlg-back{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.55);
    display:flex;align-items:center;justify-content:center;padding:16px;
    -webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)}
  .ui-dlg{background:#1b1f26;color:#e8eaed;border:1px solid #3a424e;border-radius:10px;
    box-shadow:0 10px 40px rgba(0,0,0,.6);max-width:min(440px,94vw);width:100%;
    font-size:14px;line-height:1.5;overflow:hidden}
  .ui-dlg-msg{padding:18px 18px 14px;white-space:pre-wrap;word-break:break-word;
    max-height:52vh;overflow:auto}
  .ui-dlg-in{display:block;width:calc(100% - 36px);margin:0 18px 14px;padding:9px 10px;
    background:#11151b;color:#e8eaed;border:1px solid #4a5464;border-radius:6px;
    font-size:16px;font-family:inherit}
  .ui-dlg-in:focus{outline:none;border-color:#5a9cff}
  .ui-dlg-btns{display:flex;gap:8px;justify-content:flex-end;padding:0 14px 14px}
  .ui-dlg-btns button{min-width:76px;padding:9px 14px;border-radius:6px;cursor:pointer;
    font-size:14px;font-family:inherit;border:1px solid #4a5464;background:#2a313b;color:#e8eaed}
  .ui-dlg-btns .ui-dlg-ok{background:#2f6fd0;border-color:#2f6fd0;color:#fff}
  .ui-dlg-btns .ui-dlg-extra{background:#1d4a2c;border-color:#2e7d46;color:#d9ffe4}
  .ui-dlg-btns a.ui-dlg-ok{min-width:76px;padding:9px 14px;border-radius:6px;cursor:pointer;
    font-size:14px;font-family:inherit;border:1px solid #2f6fd0;text-align:center}
  .ui-dlg-btns button:active,.ui-dlg-btns a:active{filter:brightness(1.25)}
  .ui-toast-wrap{position:fixed;left:50%;bottom:38px;transform:translateX(-50%);
    z-index:100001;display:flex;flex-direction:column;gap:8px;align-items:center;
    pointer-events:none;max-width:92vw}
  .ui-toast{background:rgba(24,28,34,.95);color:#e8eaed;border:1px solid #3a424e;
    border-radius:8px;padding:10px 16px;font-size:13.5px;white-space:pre-wrap;
    box-shadow:0 6px 20px rgba(0,0,0,.5);opacity:0;transition:opacity .18s ease}
  .ui-toast.on{opacity:1}
  .ui-toast.warn{border-color:#b4632a}
  .ui-toast.err{border-color:#c04a4a}
  .ui-toast{display:flex;gap:8px;align-items:flex-start;border-left-width:4px}
  .ui-toast::before{content:'ℹ';flex:0 0 auto;font-weight:bold;color:#7ab8f5}
  .ui-toast.ok{border-color:#2e7d46;background:rgba(14,32,20,.95)}
  .ui-toast.ok::before{content:'✓';color:#3cff6a}
  .ui-toast.warn{background:rgba(40,28,8,.95);color:#ffe3b0}
  .ui-toast.warn::before{content:'⚠';color:#ffb000}
  .ui-toast.err{background:rgba(52,10,10,.97);color:#fff;font-size:15px;font-weight:bold;border-color:#ff3a2a;
    box-shadow:0 0 0 1px rgba(255,58,42,.35),0 8px 26px rgba(0,0,0,.6);animation:ui-toast-alert 1s ease-in-out 3}
  .ui-toast.err::before{content:'⛔';color:#ff3a2a}
  @keyframes ui-toast-alert{0%,100%{box-shadow:0 0 0 1px rgba(255,58,42,.35),0 8px 26px rgba(0,0,0,.6)}50%{box-shadow:0 0 0 3px rgba(255,58,42,.75),0 8px 26px rgba(0,0,0,.6)}}
  `;
  const st = document.createElement('style');
  st.textContent = CSS;
  (document.head || document.documentElement).appendChild(st);
})();

// 다이얼로그가 열려 있는 동안 그 아래 화면으로 클릭이 새지 않게 하나만 띄운다.
// 이미 열려 있는데 또 열리면 뒤에 줄을 세운다(먼저 뜬 것이 닫혀야 다음이 뜬다).
let _uiDlgQueue = Promise.resolve();

function _uiDialog(opts) {
  const run = () => new Promise((resolve) => {
    const back = document.createElement('div');
    back.className = 'ui-dlg-back';
    const dlg = document.createElement('div');
    dlg.className = 'ui-dlg';
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-modal', 'true');

    const msg = document.createElement('div');
    msg.className = 'ui-dlg-msg';
    msg.textContent = String(opts.msg == null ? '' : opts.msg);
    dlg.appendChild(msg);

    let input = null;
    if (opts.kind === 'prompt') {
      input = document.createElement('input');
      input.className = 'ui-dlg-in';
      input.type = 'text';
      // 숫자 입력칸은 모바일에서 숫자 키패드가 바로 뜨게 한다(type=number 는
      // 선행 0·부호 편집이 브라우저마다 달라 text + inputmode 로 둔다).
      if (opts.numeric) { input.inputMode = 'decimal'; input.autocomplete = 'off'; }
      if (opts.password) { input.type = 'password'; input.autocomplete = 'off'; }
      input.value = opts.def == null ? '' : String(opts.def);
      dlg.appendChild(input);
    }

    const btns = document.createElement('div');
    btns.className = 'ui-dlg-btns';
    let done = false;
    const close = (val) => {
      if (done) return;
      done = true;
      document.removeEventListener('keydown', onKey, true);
      try { back.remove(); } catch (e) { _swallow(e); }
      resolve(val);
    };

    // 세 번째 단추(extraText) — 누르면 'extra' 를 돌려준다(예: 저장 후 새로고침)
    if (opts.extraText) {
      const ex = document.createElement('button');
      ex.type = 'button'; ex.className = 'ui-dlg-extra';
      ex.textContent = opts.extraText;
      ex.onclick = () => close('extra');
      btns.appendChild(ex);
    }
    if (opts.kind !== 'alert') {
      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.textContent = opts.cancelText || '취소';
      cancel.onclick = () => close(opts.kind === 'confirm' ? false : null);
      btns.appendChild(cancel);
    }
    // linkHref 가 있으면 확인 버튼을 <a target="_blank"> 로 만든다.
    // await 뒤에 window.open() 을 부르면 사용자 제스처와 끊겨 팝업 차단에 걸리는데,
    // 사용자가 직접 누르는 링크는 차단되지 않는다.
    const ok = document.createElement(opts.linkHref ? 'a' : 'button');
    if (opts.linkHref) {
      ok.href = opts.linkHref;
      ok.target = '_blank';
      ok.rel = 'noopener noreferrer';
      ok.style.textDecoration = 'none';
      ok.style.display = 'inline-block';
    } else {
      ok.type = 'button';
    }
    ok.className = 'ui-dlg-ok';
    ok.textContent = opts.okText || '확인';
    ok.onclick = () => close(opts.kind === 'confirm' ? true
      : opts.kind === 'prompt' ? input.value : undefined);
    btns.appendChild(ok);
    dlg.appendChild(btns);

    // 배경 클릭 = 취소(알림은 확인과 같다)
    back.onclick = (ev) => {
      if (ev.target !== back) return;
      close(opts.kind === 'confirm' ? false : opts.kind === 'prompt' ? null : undefined);
    };
    function onKey(ev) {
      if (ev.key === 'Escape') {
        ev.preventDefault(); ev.stopPropagation();
        close(opts.kind === 'confirm' ? false : opts.kind === 'prompt' ? null : undefined);
      } else if (ev.key === 'Enter' && (opts.kind !== 'prompt' || ev.target === input)) {
        ev.preventDefault(); ev.stopPropagation();
        ok.onclick();
      }
    }
    document.addEventListener('keydown', onKey, true);

    back.appendChild(dlg);
    document.body.appendChild(back);
    // 입력창은 바로 포커스하되, 모바일에서 키보드가 화면을 덮는 걸 피해 선택만 한다.
    if (input) { try { input.focus(); input.select(); } catch (e) { _swallow(e); } }
    else { try { ok.focus(); } catch (e) { _swallow(e); } }
  });
  const p = _uiDlgQueue.then(run, run);
  _uiDlgQueue = p.then(() => {}, () => {});
  return p;
}

function uiAlert(msg) { return _uiDialog({ kind: 'alert', msg }); }
function uiConfirm(msg, opts) {
  return _uiDialog(Object.assign({ kind: 'confirm', msg }, opts || {}));
}
function uiPrompt(msg, def, opts) {
  return _uiDialog(Object.assign({ kind: 'prompt', msg, def }, opts || {}));
}

// 바깥 사이트를 여는 유일한 통로.
//
// window.open('...','_blank') 은 기기마다 결과가 갈린다. 홈 화면에 설치한
// PWA(standalone)에서는 새 탭이 아니라 앱 창 자체를 그 주소로 덮어써서
// 시뮬레이터가 통째로 사라지고 돌아올 길이 없어진다(차트에서 겪은 그 증상이다).
// 사용자가 누른 <a target="_blank"> 는 어느 기기에서도 바깥 브라우저로 나간다.
// 그래서 앵커를 만들어 즉시 클릭한다 — 사용자 제스처 안에서 불러야 한다.
function uiOpenExternal(url) {
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { try { a.remove(); } catch (e) { _swallow(e); } }, 0);
}

// 손가락으로 쓰는 기기인가. 데스크톱 크롬의 기기 시뮬레이션까지 맞힐 필요는 없고,
// "모바일 안내를 보여 줄 만한가"만 가리면 된다.
function uiIsMobile() {
  const ua = navigator.userAgent || '';
  return /Android|iP(ad|hone|od)|Mobile/.test(ua) ||
         (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); // iPadOS 13+
}

let _uiToastWrap = null;
function uiToast(msg, kind, ms) {
  try {
    if (!_uiToastWrap || !_uiToastWrap.isConnected) {
      _uiToastWrap = document.createElement('div');
      _uiToastWrap.className = 'ui-toast-wrap';
      document.body.appendChild(_uiToastWrap);
    }
    // 알림 정리 — 같은 문구가 떠 있으면 새로 띄우지 않고 그 알림을 늘린다 · 한꺼번에 셋까지(넘으면 오래된 것부터 내린다)
    const txt = String(msg == null ? '' : msg), dur = ms || 2600;
    const same = [..._uiToastWrap.children].find(e => e.textContent === txt && !e._gone);
    const hide = el => { if (el._gone) return; el._gone = true; clearTimeout(el._tm); el.classList.remove('on'); setTimeout(() => { try { el.remove(); } catch (e) { _swallow(e); } }, 250); };
    if (same) { clearTimeout(same._tm); same._tm = setTimeout(() => hide(same), dur); return; }
    // 경고 위계 — 빨강(err · 즉시) · 황색(warn · 주의) · 녹색/파랑(ok · 알림). 셋이 넘으면 덜 급한 것부터 내린다 ·
    //   빨강은 맨 위에 · 적어도 5초 · 짧은 경고음(소리를 켜 두었으면 — 16-sound.js)
    const rank = el => el.classList.contains('err') ? 2 : el.classList.contains('warn') ? 1 : 0;
    const live = [..._uiToastWrap.children].filter(e => !e._gone);
    while (live.length >= 3) { let j = 0; for (let q = 1; q < live.length; q++) if (rank(live[q]) < rank(live[j])) j = q; hide(live.splice(j, 1)[0]); }
    const t = document.createElement('div');
    t.className = 'ui-toast' + (kind ? ' ' + kind : '');
    t.textContent = txt;
    if (kind === 'err') { t.setAttribute('role', 'alert'); _uiToastWrap.insertBefore(t, _uiToastWrap.firstChild); try { if (typeof uiAlertBeep === 'function') uiAlertBeep(); } catch (e) { _swallow(e); } }
    else { if (kind === 'warn') t.setAttribute('role', 'status'); _uiToastWrap.appendChild(t); }
    requestAnimationFrame(() => t.classList.add('on'));
    t._tm = setTimeout(() => hide(t), kind === 'err' ? Math.max(5000, dur) : dur);
  } catch (e) { _swallow(e); }
}

// ── 큰 라이브러리는 쓸 때 읽는다(효율 2) — pdf.js(차트 PDF · 320KB) · JSZip(ZIP · 98KB)
//   처음 화면에서는 받지 않고, 차트 PDF 를 열거나 ZIP 을 만들/읽을 때 한 번 받는다(오프라인 캐시 sw.js CORE 에는 들어 있다).
//   await libNeed('pdf') · await libNeed('zip') — 이미 있으면 바로 끝난다. 실패하면 예외(부르는 쪽이 알린다)
//   (최적화 25) jsQR 은 줄인 사본(jsQR.min.js · 257KB → 130KB) · 바람 입자(leaflet-velocity)도 WIND 를 켤 때 읽는다(CSS 함께)
//   html2canvas(snap · 199KB)는 🔧 MAINTENANCE 🖼 그림 저장을 누를 때 읽는다(80c-maint-rec.js)
const LIB_SRC = { pdf: 'vendor/pdf.min.js', zip: 'vendor/jszip.min.js', qr: 'vendor/qrcode.js', qrread: 'vendor/jsQR.min.js', velocity: 'vendor/leaflet-velocity.min.js', snap: 'vendor/html2canvas.min.js' };
const LIB_CSS = { velocity: 'vendor/leaflet-velocity.min.css' };
const LIB_HAS = { pdf: () => typeof pdfjsLib === 'object', zip: () => typeof JSZip === 'function', qr: () => typeof qrcode === 'function', qrread: () => typeof jsQR === 'function',
  velocity: () => !!(window.L && typeof L.velocityLayer === 'function'), snap: () => typeof window.html2canvas === 'function' };
const _libP = {};
function libNeed(k) {
  if (LIB_HAS[k] && LIB_HAS[k]()) return Promise.resolve(true);
  if (_libP[k]) return _libP[k];
  if (LIB_CSS[k]) { const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = LIB_CSS[k]; document.head.appendChild(c); }
  return (_libP[k] = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = LIB_SRC[k];
    s.onload = () => {
      if (k === 'pdf') { try { pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; } catch (e) { /* 그만 */ } }
      ok(true);
    };
    s.onerror = () => { delete _libP[k]; no(new Error('불러오지 못함: ' + LIB_SRC[k])); };
    document.head.appendChild(s);
  }));
}

// ── 연결점(최적화 3) — 다른 파일의 함수를 바꿔치기(감싸기)하지 않는다. 그 함수가 '여기서 부른다'고 밝힌 자리에 등록한다.
//   appHook(이름, fn) 등록 · appHookRun(이름, ...인자) 등록한 차례대로(하나가 예외를 내도 나머지는 돈다)
//   appHookPipe(이름, 값, ...인자) 값을 차례로 고쳐 돌려준다(sarHookLL 의 고리 자리처럼)
//   (예전에는 _setRender 하나를 세 파일이 겹겹이 감쌌다 — 어느 파일이 먼저 읽히느냐에 따라 차례가 바뀌었다)
const _appHooks = {};
function appHook(name, fn) { (_appHooks[name] || (_appHooks[name] = [])).push(fn); }
function appHookRun(name, ...a) { const L = _appHooks[name]; if (L) for (const f of L) { try { f(...a); } catch (e) { _swallow(e); } } }
function appHookPipe(name, v, ...a) { const L = _appHooks[name]; if (L) for (const f of L) { try { v = f(v, ...a); } catch (e) { _swallow(e); } } return v; }

// ── 소리 장치 하나(최적화 7) — 로터 소리(16-sound) · FMA/AFCS 신호음 · 확성기 · C5000 · ADF 식별음 · Bell/CN-235 경고음 ·
//   팀 인터콤 미터가 함께 쓴다. 예전에는 저마다 AudioContext 를 열었다(브라우저는 동시에 여는 수를 제한하고 하나하나가 오디오 스레드다 ·
//   Bell 206 경고음은 울릴 때마다 새로 열었다). 없으면 null. 창이 숨겨지면 16-sound.js 가 멈추고 돌아오면 다시 켠다.
let _appAc = null;
function appAudioCtx() {
  if (_appAc) return _appAc;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  try { _appAc = new AC(); } catch (e) { _swallow(e); return null; }
  return _appAc;
}
// ── 소리 · 말 · 듣기 한 곳(단순화 26 — 예전에는 파일마다 깨우기 · 삑 소리 · 읽기 · 받아쓰기를 따로 짰다) ──
//   appAudioResume(ac) — 멈춘(suspended) 소리 장치를 깨운다. 사람 손이 닿을 때마다 여기 한 곳에서 부른다
//     (브라우저는 사람 손이 닿기 전 소리를 막는다 · 탭을 숨길 때 멈춘 것은 16-sound 가 다시 켠다)
function appAudioResume(ac = _appAc) {
  try { if (ac && ac.state === 'suspended') ac.resume().catch(e => _swallow(e)); } catch (e) { _swallow(e); }
  return ac;
}
['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, () => appAudioResume(), { capture: true, passive: true }));
// ── 되풀이 소리 파일(관리 2) — sounds/*.mp3 는 한 바퀴(tools/sounds/*.wav 원본)를 두 번 이어 담았다(tools/sounds/encode.mjs · WAV 의 ⅓).
//   MP3 는 앞뒤에 빈 틈(인코더 지연 · 채움)이 붙을 수 있어 통째로 되풀이하면 '툭' 한다 → 가운데서 꼭 한 바퀴만 되풀이한다.
//   sndLoadBuf(ctx, url) — 받아 풀기(옛 사파리는 decodeAudioData 가 약속을 돌려주지 않아 콜백으로) · sndLoopSrc(ctx, buf, url) →
//   { src, at } 되풀이 소스(loopStart · loopEnd 를 건다 — src.start(0, at) 로 가운데서 시작) · 표에 없는 것은 통째로 되풀이한다
const SND_LOOP_N = { 'apu-run': 79588, 'as565-flight': 132300, 'as565-ground': 132300, 'b206-flight': 132300, 'b206-ground': 132300, 'cn235-flight': 132300, 'cn235-ground': 132300, 'heli-flight': 252047, 'heli-ground': 166904, 'ka32-flight': 132300, 'ka32-ground': 132300, 'pa-siren': 100548, 'pa-trill': 73608, 's92-flight': 132300, 's92-ground': 132300 };
function sndLoadBuf(ctx, url) {
  return fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(ab => new Promise((ok, no) => ctx.decodeAudioData(ab, ok, no)));
}
function sndLoopPts(buf, url) {
  const n = SND_LOOP_N[String(url || '').replace(/^.*\//, '').replace(/\.\w+$/, '')], D = buf.duration, L = n / 22050;
  if (!n || D < L * 1.5) return [0, D];                                    // WAV · 한 바퀴만 든 것
  const s = (D - L) / 2; return [s, s + L];
}
function sndLoopSrc(ctx, buf, url) {
  const src = ctx.createBufferSource(), p = sndLoopPts(buf, url);
  src.buffer = buf; src.loop = true; src.loopStart = p[0]; src.loopEnd = p[1];
  return { src, at: p[0] };
}
//   appBeep([[Hz, 시작 s, 길이 s], …], { type, vol, ramp, decay, wake, ac }) — 짧은 경고음 · 신호음
//     장치가 깨어 있지 않으면 울리지 않는다(밀린 소리가 한꺼번에 나지 않게 · wake: true 면 깨우고 울린다)
//     decay: true — 끝을 지수로 줄인다(딩 소리) · 아니면 ramp 초 만에 켜고 끈다
function appBeep(seq, o = {}) {
  const ac = o.ac || appAudioCtx(); if (!ac) return false;
  if (ac.state !== 'running') { if (!o.wake) return false; appAudioResume(ac); }
  try {
    const t0 = ac.currentTime, vol = o.vol != null ? o.vol : 0.08, ramp = o.ramp != null ? o.ramp : 0.01;
    for (const [hz, dt, dur] of seq) {
      const osc = ac.createOscillator(), g = ac.createGain(), t = t0 + dt;
      osc.type = o.type || 'sine'; osc.frequency.value = hz;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + ramp);
      if (o.decay) g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      else { g.gain.setValueAtTime(vol, t + Math.max(ramp, dur - ramp)); g.gain.linearRampToValueAtTime(0, t + dur); }
      osc.connect(g); g.connect(ac.destination); osc.start(t); osc.stop(t + dur + 0.05);
    }
    return true;
  } catch (e) { _swallow(e); return false; }
}
//   appSpeak(글, { lang, rate, volume, voice, cancel }) — 소리 내어 읽기. voice 를 안 주면 그 말(lang 앞 두 글자)의 첫 목소리
function appSpeak(text, o = {}) {
  try {
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return false;
    const lang = o.lang || 'en-US', u = new SpeechSynthesisUtterance(String(text));
    const v = o.voice || (speechSynthesis.getVoices() || []).find(x => (x.lang || '').toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()));
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = lang;
    u.rate = o.rate || 1; u.pitch = 1; u.volume = o.volume != null ? o.volume : 1;
    if (o.cancel) speechSynthesis.cancel();
    speechSynthesis.speak(u); return true;
  } catch (e) { _swallow(e); return false; }
}
//   appListen({ lang, continuous, onResult(e), onError }) — 받아쓰기(되는 브라우저만). 시작한 인식기 · 못 하면 null
function appCanListen() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
function appListen(o = {}) {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return null;
  try {
    const r = new R(); r.lang = o.lang || 'en-US'; r.interimResults = false; r.continuous = !!o.continuous;
    if (o.onResult) r.onresult = o.onResult;
    r.onerror = o.onError || (() => { /* 못 들음 — 단추로 */ });
    r.start(); return r;
  } catch (e) { _swallow(e); return null; }
}

// ── 노브를 누르고 있으면 되풀이(최적화 21 — 무전기 파일 넷에 같은 타이머 짝이 있었다).
//   const repeat = holdRepeat(el, onStop) — 손을 떼거나(pointerup · cancel · leave) 벗어나면 멈추고 onStop() ·
//   누를 때 repeat(fn, every, delay) — delay 뒤부터 every 마다 fn(). 첫 한 번은 부른 쪽이 바로 한다 · repeat.stop() 으로 멈춘다.
//   repeatTimer(onStop) — 같은 것을 손 떼기 연결 없이(멈추는 때를 부른 쪽이 정할 때 · 단순화 27 — 파일 넷에 같은 setTimeout → setInterval 짝)
function repeatTimer(onStop) {
  let t0 = null, rep = null;
  const clr = () => { clearTimeout(t0); clearInterval(rep); t0 = rep = null; };
  const go = (fn, every, delay) => { clr(); t0 = setTimeout(() => { rep = setInterval(fn, every); }, delay); };
  go.stop = () => { clr(); if (onStop) onStop(); };
  return go;
}
function holdRepeat(el, onStop) {
  const go = repeatTimer(onStop);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => el.addEventListener(ev, go.stop));
  return go;
}

// ── 문서(HTML)가 다 읽히면 부른다 — 이미 읽혔으면 바로(최적화 21 — 여섯 파일에 같은 두 갈래가 있었다)
function appReady(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true }); else fn(); }

// canvasFit(c, { w, h, max, k, min }) — 캔버스 실제 화소를 보이는 크기(w · h — 안 주면 clientWidth · Height) × 화면 배율에 맞춘다
//   (바뀔 때만 · 배율은 max(기본 2) 까지 · k 는 더 곱할 배율(확대 등)) → { W, H, d, w, h } · w · h 가 min 이하면 null
//   단순화 27 — 파일 열두 곳에 같은 '배율 곱해 크기 맞추기'가 있었다(배율 상한도 제각각 — 이제 2 로 같다)
function canvasFit(c, o = {}) {
  const w = o.w != null ? o.w : c.clientWidth, h = o.h != null ? o.h : c.clientHeight, mn = o.min || 0;
  if (!(w > mn && h > mn)) return null;
  const d = Math.min(o.max || 2, window.devicePixelRatio || 1) * (o.k || 1), W = Math.round(w * d), H = Math.round(h * d);
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  return { W, H, d, w, h };
}
// panelHitReg(hit, act, clickHit) — 계기판 캔버스 누름(단순화 27 — 기종 파일 넷에 같은 짝이 있었다):
//   pointerdown 을 먼저(capture) 받아 hit(ev) 가 무엇을 돌려주면 그 누름은 여기서 끝내고(팝아웃 등으로 가지 않게) act(그것, ev) ·
//   뒤따르는 click 도 clickHit(ev)(안 주면 hit) 가 맞으면 막는다
function panelHitReg(hit, act, clickHit = hit) {
  document.addEventListener('pointerdown', ev => { const h = hit(ev); if (!h) return; ev.stopPropagation(); ev.preventDefault(); if (act) act(h, ev); }, true);
  if (clickHit) document.addEventListener('click', ev => { if (clickHit(ev)) { ev.stopPropagation(); ev.preventDefault(); } }, true);
}
// ── 누른 자리 → 캔버스 픽셀(최적화 21 — 계기판 파일 다섯 곳에 같은 식이 있었다) · r 은 이미 잰 getBoundingClientRect()
function canvasPx(c, ev, r) { r = r || c.getBoundingClientRect(); return [(ev.clientX - r.left) * c.width / r.width, (ev.clientY - r.top) * c.height / r.height]; }

// ── 시간 제한(단순화 27 — AbortController + setTimeout 짝이 파일 넷에 여덟 번 있었다)
//   sigT(ms, sig) — ms 가 지나면(또는 sig 가 끊기면) 끊기는 신호 · fetchT(url, ms, opt) — 본문을 다 읽을 때까지 ms 안에(넘으면 AbortError)
//   timeoutP(p, ms) — p 가 ms 안에 안 끝나면 Error('timeout')
function sigT(ms, sig) {
  const c = new AbortController(); setTimeout(() => c.abort(), ms);   // 다 받은 뒤 끊어도 아무 일 없다
  if (sig) { if (sig.aborted) c.abort(); else sig.addEventListener('abort', () => c.abort(), { once: true }); }
  return c.signal;
}
function fetchT(url, ms, opt = {}) { return fetch(url, { ...opt, signal: sigT(ms, opt.signal) }); }
function timeoutP(p, ms) {
  let t; return Promise.race([p, new Promise((_, rj) => { t = setTimeout(() => rj(new Error('timeout')), ms); })]).finally(() => clearTimeout(t));
}

// ── 파일로 내려받기(최적화 21 — 파일마다 따로 쓰던 <a download> 일곱 곳을 하나로) — data 는 글 또는 Blob
function appDownload(name, data, type, keepMs) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
  a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, keepMs || 1000);
}

// ── 글을 HTML 에 넣을 때 — & < > " ' 를 바꾼다(최적화 16 — 파일마다 따로 있던 이스케이프 12개를 하나로 · 없으면 빈 글)
const _ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
function escHtml(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => _ESC_MAP[c]); }

// ── 글쇠 길잡이(최적화 6) — 앱이 늘 듣는 글쇠 처리를 한 곳에서 읽힌 순서대로 부른다(예전에는 파일마다 document 에 따로 걸었다).
//   appKeyOn('down', fn) — 눌렀을 때(늦게 · bubble) · 'up' — 뗐을 때 · 'cap' — 다른 처리보다 먼저 가로챈다(capture) ·
//   'win' — 그보다도 먼저(window capture — 하부 콘솔 D→ 글자 입력). 처리 함수가 e.stopImmediatePropagation() 를 부르면
//   그 뒤 처리는 부르지 않는다(예전 리스너 차례와 같다). 대화 상자처럼 열고 닫을 때마다 거는 리스너는 그대로 둔다.
//   appEscOn(fn) — Escape 만(확대 창 닫기 등). appKeyTyping(e) — 글 입력 칸(INPUT · TEXTAREA · 편집 영역)에서 친 글쇠인가.
const _keyR = { win: [], cap: [], down: [], up: [] };
function appKeyOn(kind, fn) { (_keyR[kind] || _keyR.down).push(fn); }
function appEscOn(fn) { _keyR.down.push(e => { if (e.key === 'Escape') fn(e); }); }
function appKeyTyping(e) { const t = e && e.target; return !!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)); }
function _keyRun(L, e) {
  let stop = false;
  const sip = e.stopImmediatePropagation;
  e.stopImmediatePropagation = function () { stop = true; return sip.call(this); };
  for (const f of L) {
    try { f(e); } catch (er) { try { if (typeof _swallow === 'function') _swallow(er); } catch (_) { /* 무시 */ } setTimeout(() => { throw er; }, 0); }   // 다른 처리는 계속 · 예외는 드러낸다
    if (stop) break;
  }
}
// ── 단축키 바꾸기(23) — 물리 글쇠(e.code) → 앱이 받을 글쇠(e.code). 표는 76-keys.js 창이 고친다(localStorage 'keyRemap')
//   바꾼 글쇠를 누르면(떼면) 원래 글쇠의 KeyboardEvent 를 같은 자리에 다시 쏜다 — 모든 처리(07-sim · 72-radio · 43b CN-235 ·
//   65-find …)가 고치지 않고 그대로 받는다. 다른 글쇠로 옮겨 간 원래 글쇠는 쉰다(그 글쇠가 다시 다른 일을 맡았으면 그대로).
//   글 입력 칸 · Ctrl/Alt/⌘ 조합 · 앱이 쏜 글쇠는 건드리지 않는다.
//   'joy:<동작>' 으로 적은 글쇠는 조종 장치 동작(12-joystick.js JOY_ACTIONS — keyRemap.act 가 누름 · 뗌을 받는다)을 부른다 —
//   글쇠 배정은 이 표 하나(단순화 7 — 예전에는 조이스틱 화면에서도 글쇠를 배정해 단축키 처리 넷이 '조이스틱 글쇠면 비킨다'를 물었다)
//   keyId(e) — 글쇠 이름 e.code(없으면 keyCode 숫자 — 안드로이드에서 키로 올라오는 조종 장치 버튼)
//   keyRemap.cap — 76-keys 가 '새 글쇠를 누르십시오' 동안 거는 받개(다른 처리보다 먼저 받는다)
const keyRemap = { map: {}, idle: new Set(), cap: null, act: null };
function keyId(e) { return e.code || (e.keyCode ? String(e.keyCode) : ''); }
const _KEY_TXT = { Space: ' ', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', Backquote: '`',
  NumpadEnter: 'Enter', NumpadAdd: '+', NumpadSubtract: '-', NumpadMultiply: '*', NumpadDivide: '/', NumpadDecimal: '.' };
function keyCodeKey(code, shift) {   // e.code → 그 글쇠가 내는 e.key(영문 배열 기준)
  let m = /^Key([A-Z])$/.exec(code); if (m) return shift ? m[1] : m[1].toLowerCase();
  m = /^(?:Digit|Numpad)([0-9])$/.exec(code); if (m) return m[1];
  return _KEY_TXT[code] != null ? _KEY_TXT[code] : code;   // Enter · Tab · ArrowUp · PageUp · F1 … 는 이름 그대로
}
function keyRemapSet(m) {
  const map = {};
  Object.entries(m && typeof m === 'object' ? m : {}).forEach(([a, b]) => { if (/^[A-Za-z0-9]{2,24}$/.test(a) && /^(joy:[\w+-]{2,24}|[A-Za-z0-9]{2,24})$/.test(b) && a !== b) map[a] = b; });
  keyRemap.map = map; keyRemap.idle = new Set(Object.values(map).filter(c => !c.startsWith('joy:') && !map[c]));
}
keyRemapSet(lsJson('keyRemap', {}));
function _keyRemapEv(e) {
  const id = keyId(e);
  if (!e.isTrusted || e._rk || !id) return false;
  if (keyRemap.cap && e.type === 'keydown') { e.preventDefault(); e.stopImmediatePropagation(); keyRemap.cap(e); return true; }
  if (e.ctrlKey || e.metaKey || e.altKey || appKeyTyping(e)) return false;
  const to = keyRemap.map[id];
  if (!to && !keyRemap.idle.has(id)) return false;
  e.preventDefault(); e.stopImmediatePropagation();
  if (!to) return true;   // 다른 글쇠로 옮겨 간 원래 글쇠 — 쉰다
  if (to.startsWith('joy:')) { if (keyRemap.act) keyRemap.act(to.slice(4), e); return true; }
  const ev = new KeyboardEvent(e.type, { key: keyCodeKey(to, e.shiftKey), code: to, shiftKey: e.shiftKey, repeat: e.repeat, bubbles: true, cancelable: true, composed: true });
  ev._rk = true;
  (e.target && e.target.dispatchEvent ? e.target : document).dispatchEvent(ev);
  return true;
}
window.addEventListener('keydown', e => { if (!_keyRemapEv(e)) _keyRun(_keyR.win, e); }, true);
window.addEventListener('keyup', _keyRemapEv, true);
document.addEventListener('keydown', e => _keyRun(_keyR.cap, e), true);
document.addEventListener('keydown', e => _keyRun(_keyR.down, e));
document.addEventListener('keyup', e => _keyRun(_keyR.up, e));

// ── 모달 창(단순화 21 — 25파일 32개 창이 같은 틀을 따로 짰다: 그릇 만들기 · 배경 누르면 닫기 · ✕ · data- 단추 나눠 주기)
//   const M = appModal('xx-wrap', { cls, attr: 'xx', onClick(k, 단추, ev, 그릇), init(그릇), onOpen(그릇), onClose(그릇) })
//   M.open() · M.close() · M.toggle(force) → 열렸나 · M.isOpen() · M.el() — 그릇(처음 부를 때 만든다)
//   · 열림 = 그릇 style.display 'flex'(검사 · 다른 파일이 그것을 본다) · 배경이나 [data-xx="x"] 를 누르면 닫는다
//   · Esc 는 맨 나중에 연 창부터 닫는다(대화 상자 uiAlert · uiConfirm 이 떠 있으면 그것이 먼저 받는다)
//   · backdrop: false — 배경을 눌러도 닫지 않는다(강평처럼 거의 온 화면이라 끌다 밖에서 떼면 닫혀 버리는 창)
//   · keep() 이 참이면 닫지 않는다(지도 받는 중 등 — ✕ · 배경 · Esc · close 모두) · 그때 close · toggle 은 true(아직 열림)
const _modals = [];
function appModal(id, o = {}) {
  const get = () => document.getElementById(id);
  const isOpen = () => { const w = get(); return !!(w && w.style.display === 'flex'); };
  const key = o.attr ? o.attr.replace(/-([a-z])/g, (_, c) => c.toUpperCase()) : null;
  const M = { id, isOpen, el, open, close, toggle };
  function el() {
    let w = get(); if (w) return w;
    w = document.createElement('div'); w.id = id; if (o.cls) w.className = o.cls; document.body.appendChild(w);
    w.addEventListener('click', e => {
      if (e.target === w) { if (o.backdrop !== false) M.close(); return; }
      if (!key) return;
      const b = e.target.closest(`[data-${o.attr}]`); if (!b || !w.contains(b)) return;
      const k = b.dataset[key];
      if (k === 'x') { M.close(); return; }
      if (o.onClick) o.onClick(k, b, e, w);
    });
    if (o.init) o.init(w);
    return w;
  }
  function open() {
    const w = el(), was = w.style.display === 'flex'; w.style.display = 'flex';
    if (!was) appHookRun('modal', id);   // 관리 18 — 창을 연 횟수(34-infra.js)
    const i = _modals.indexOf(M); if (i >= 0) _modals.splice(i, 1); _modals.push(M);
    if (o.onOpen) o.onOpen(w);
    return true;
  }
  function close() {
    const w = get(), was = !!(w && w.style.display === 'flex');
    if (was && o.keep && o.keep()) return true;
    if (w) w.style.display = 'none';
    const i = _modals.indexOf(M); if (i >= 0) _modals.splice(i, 1);
    if (was && o.onClose) o.onClose(w);
    return false;
  }
  function toggle(force) { return (force === undefined ? !isOpen() : !!force) ? open() : close(); }
  return M;
}
appEscOn(e => {
  for (let i = _modals.length - 1; i >= 0; i--) {
    const M = _modals[i];
    if (!M.isOpen()) { _modals.splice(i, 1); continue; }   // 다른 길로 닫힌 창(그릇을 직접 숨김)
    M.close(); e.preventDefault(); e.stopImmediatePropagation(); return;
  }
});

// ── 기능 찾기(65-find.js)에 줄을 넣는다 — 그 파일보다 먼저 읽히는 기종 파일(68-wb · 62-ka32 …)도 이것으로 넣는다.
//   65-find 가 읽히면 모아 둔 줄을 합치고, 그 뒤로는 바로 FIND_ITEMS 에 들어간다(최적화 12 — 예전 window.FIND_ITEMS_AC)
let _findSink = [];
function findItemAdd(item) { _findSink.push(item); }

// ── 시작 화면 덮개 — 고른 화면(Cockpit · Simple · SIM)으로 넘어가는 동안 앱이 먼저 깔아 둔 PC 화면이 비치지 않게 가린다.
//   bootCover(true) 로 덮고 고른 화면이 자리 잡으면 bootCover(false)(14b-simgnd.js startModeApply). 늦어도 6초면 저절로 걷힌다
function bootCover(on) {
  try {
    let c = document.getElementById('boot-cover');
    if (!on) { if (c) c.remove(); return; }
    if (!c) {
      c = document.createElement('div'); c.id = 'boot-cover'; c.setAttribute('role', 'status');
      c.style.cssText = 'position:fixed;inset:0;z-index:99990;background:#05080b;color:#8aa0b0;display:flex;align-items:center;justify-content:center;font:13px sans-serif;letter-spacing:.05em';
      c.textContent = '화면 준비 중…';
      (document.body || document.documentElement).appendChild(c);
      setTimeout(() => { try { const x = document.getElementById('boot-cover'); if (x) x.remove(); } catch (e) { /* 그만 */ } }, 6000);
    }
  } catch (e) { /* 덮개 없이도 돈다 */ }
}
