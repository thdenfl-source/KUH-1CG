'use strict';
// ══════════════════════════════════════════════════════
// remote-view.js — 📱 기기 분리의 휴대 기기 쪽(remote.html) — PC 의 시현창 하나를 보이고, 누름을 PC 로 보낸다
//   주소: remote.html#r=<방>&k=<열쇠>&s=<화면>(PC 의 QR · js/71-devscr.js) — 열쇠는 # 뒤에만 있다(서버로 가지 않는다)
//   · 받는 것: 화면 HTML(통째로 한 장 · 그 뒤로는 앞 장과 다른 가운데 조각) — 번호가 이어지지 않으면 통째로 다시 달라고 한다
//     그 화면의 그릇 모양(크기 · 조상 이름표) · 입력칸 값 · 캔버스 그림(webp 한 장에 모은 것) · 기종 전용 꾸밈(CSS) · 화면 목록
//     · 바뀐 HTML 은 달라진 곳만 고친다(캔버스 · 입력칸이 그대로 남는다)
//   · 보내는 것: 누름(pointerdown · 끌기 · 떼기 · 눌렀다 뗀 것은 click · 휠) — 자리는 누른 요소 안의 비율(fx · fy) ·
//     입력칸 · 고르기 값 · 굴리기 · 대화창 답
//   · ▤ — PC 가 알려 준 화면(지금 기종에 있는 창) 가운데 다른 것으로 바꾼다(주소의 s= 도 바꿔 둔다)
//   · 2초마다 인사(살아 있다 · 어느 길로 받는지 · 기기 화면 크기) — PC 가 9초 못 들으면 거둔다
//   · 길: 같은 PC 의 다른 창 → BroadcastChannel · PC 가 걸어 오면 WebRTC 직접 · 그 밖 → 인터넷 중계(00-link.js rdBus)
//   · 끊기면 저절로 다시 잇는다(rvRevive — 잠들었다 깸 · Wi-Fi 끊김 · 뒤로 가기) — QR 을 다시 찍지 않는다
//   · 두 손가락 — 벌리면 확대 · 옮기기(차트는 PC 의 차트를 확대해 선명하게) · ☀ — 밝기 · 야간(붉은빛) · 확대 배율
//   · 이 화면의 오류는 PC 로 보낸다(🩺 진단 기록 · 📱 창 '기기 오류')
// ══════════════════════════════════════════════════════
// 삼킨 예외 — 앱(01-state.js)과 같은 이름 · 이 화면에서는 콘솔에만
function _swallow(e) { try { console.debug('[remote]', e && e.message ? e.message : e); } catch (er) { /* 그만 */ } }

const RV_FLOW_W = [360, 420, 480, 560, 640, 760, 900, 1100];   // FCP(늘어놓는 조각) — 이 폭들 가운데 가장 크게 보이는 것으로 늘어놓는다
const rv = {
  room: '', key: '', s: 'cdu', id: rdId(), bus: null, pc: null, dc: null,
  n: 0, html: '', shown: '', g: null, gKey: '', fv: null, sc: null, pg: '', hostT: 0, bcT: 0, via: '', ctl: true, ended: false, needT: 0,
  L: [], ch: '', byeS: '', down: null, mvQ: null, mvT: 0, mvTm: 0, touchT: 0, scT: 0, f: 1, ox: 0, oy: 0, fw: 0, lock: null,
  img: null, imgN: 0, dlg: 0, inTm: 0, fwDirty: false,
  t0: Date.now(), kickT: 0, retry: 0, lost: false, errQ: [],                 // 다시 잇기 · 보낼 오류
  z: 1, tx: 0, ty: 0, pts: new Map(), pinch: null,                          // 두 손가락 확대(1 = 화면 맞춤) · 그 자리
  pref: { b: 1, night: false },                                             // ☀ 밝기 · 야간(이 기기에 남긴다 'rvPref')
  o: '', pair: null,                                                        // 인터넷 없이 잇기 — 주소의 PC 신호(o=) · 그 통로
};
const _rv$ = id => document.getElementById(id);

function rvParse() {
  const q = new URLSearchParams(location.hash.slice(1));
  rv.room = (q.get('r') || '').replace(/[^\w-]/g, '').slice(0, 40);
  rv.key = (q.get('k') || '').replace(/[^\w-]/g, '').slice(0, 64);
  rv.s = (q.get('s') || 'cdu').replace(/[^\w-]/g, '').slice(0, 16) || 'cdu';
  rv.o = (q.get('o') || '').replace(/[^\w-]/g, '').slice(0, 6000);
  rtcRelayMem(q.get('m') || '');   // PC 의 예비 중계(28 · 00-link.js) — 이 창에서만 쓰고 기기에 저장하지 않는다
  return !!(rv.room && rv.key);
}
function rvDevName() {
  const u = navigator.userAgent || '';
  if (/iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return 'iPad';
  if (/iPhone/.test(u)) return 'iPhone';
  if (/Android/.test(u)) return /Mobile/.test(u) ? 'Android 폰' : 'Android 태블릿';
  if (/Windows/.test(u)) return 'Windows 창';
  if (/Mac/.test(u)) return 'Mac 창';
  return '기기';
}
function rvName(s) { const r = rv.L.find(x => x[0] === s); return r ? r[1] : String(s || '').toUpperCase(); }

// ── 보내기 — 가까운 길(같은 PC · 직접)로 닿으면 인터넷 중계로는 보내지 않는다(인사는 늘 모든 길로) ──
function rvNear() { return !!(rv.dc && rv.dc.readyState === 'open') || Date.now() - rv.bcT < 7000; }
function rvSend(m, all) { if (rv.bus && !rv.ended) rv.bus.send({ ...m, v: rv.id }, all ? {} : { mq: !rvNear() }); }
function rvHi() { rvSend({ t: 'hi', n: rvDevName(), s: rv.s, gz: RTC_GZ, need: !rv.html, dc: !!(rv.dc && rv.dc.readyState === 'open'), vw: innerWidth, vh: innerHeight, ch: rv.ch }, true); }
function rvNeed() { const now = Date.now(); if (now - rv.needT < 600) return; rv.needT = now; rvSend({ t: 'need' }); }

// ── 받기 ──
function rvRx(m, via) {
  if (rv.ended || !m) return;
  if (m.to && m.to !== rv.id) return;   // 다른 기기에 간 글(직접 통로 신호 · 인사 요청 · 대화창)
  const now = Date.now();
  rv.hostT = now; rv.via = via;
  if (via === 'bc') rv.bcT = now;
  if (rv.lost) { rv.lost = false; rv.retry = 0; rvToast('PC 에 다시 이었습니다', 'ok'); }
  if (m.t === 'f' && m.s === rv.s) rvFrame(m);
  else if (m.t === 'img' && m.s === rv.s) rvImg(m);
  else if (m.t === 'k') {
    rv.ctl = m.ctl !== false;
    if (Array.isArray(m.L)) { rv.L = m.L.filter(x => Array.isArray(x) && typeof x[0] === 'string').slice(0, 40); rvMenuFill(); }
    if (m.ns && m.ns[rv.s] !== rv.n) rvNeed();
    rvMissing();
  }
  else if (m.t === 'css') rvCss(m);
  else if (m.t === 'dlg') rvDlg(m);
  else if (m.t === 'toast') rvToast(m.txt, m.kind);
  else if (m.t === 'who') rvHi();
  else if (m.t === 'rtc') rvRtc(m);
  else if (m.t === 'end') rvEnd('PC 가 📱 기기 분리를 끝냈습니다 — 다시 쓰려면 PC 에서 새 QR 을 찍으세요');
  rvStatus();
}
function rvFrame(m) {
  let html;
  if (m.full) html = String(m.html || '');
  else {
    if (m.n !== rv.n + 1 || !rv.html) { rvNeed(); return; }   // 앞 장을 놓쳤다 — 통째로 다시
    // 그릇(뿌리)을 만든 판과 다른 판의 조각 — PC 는 판을 바꾸면 늘 그릇과 함께 통째로 보내니, 이렇게 오면 기기가 판을 놓친 것이다
    //   (바쁜 CI 에서 차트를 닫은 뒤 CDU 조각이 차트 그릇에 붙어 기기가 차트에 멈췄다 — tests/flaky.md '기기 분리 — Cockpit Mode 차트')
    if (!m.g && (!rv.g || (rv.g.pg || '') !== (m.pg || ''))) { rvNeed(); return; }
    html = rv.html.slice(0, m.a) + String(m.d || '') + rv.html.slice(rv.html.length - m.b);
  }
  rv.n = m.n; rv.html = html; rv.pg = m.pg || '';
  if (m.cls) rvCls(m.cls);
  if (m.g) rvGeom(m.g);
  if (m.fv) rv.fv = m.fv;
  if (m.sc) rv.sc = m.sc;
  rvShow();
  const c = _rv$('rv-cover'); if (!c.hidden && rvRoot()) { c.hidden = true; rvFit(); }
}
// 입력칸을 쓰는 동안은 화면을 갈지 않는다(글자가 지워지지 않게) — 손을 떼면 그때
function rvTyping() { const a = document.activeElement; return !!a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && _rv$('rv-stage').contains(a); }
function rvShow() {
  const root = rvRoot(); if (!root) return;
  if (rv.html !== rv.shown && !rvTyping()) {
    rvMorph(root, rvParseHtml(rv.html));
    rv.shown = rv.html;
  }
  rvForms(root);
  rvScrollApply();
  if (rv.g && rv.g.kind === 'flow') { rvFit(rv.fwDirty && rv.shown.length > 0); if (rv.shown) rv.fwDirty = false; }
  rvImgDraw();
}
// 받은 HTML → 조각(앱의 고리 · 스크립트는 걷어 낸다 — 기기 쪽 HTML 은 그림일 뿐 · 누름은 모두 PC 로)
const _rvTpl = document.createElement('template');
function rvParseHtml(html) {
  _rvTpl.innerHTML = html.replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  return _rvTpl.content;
}
// 달라진 곳만 고친다 — 같은 꼴의 요소는 두고 이름표 · 글만 바꾼다(캔버스 그림 · 굴린 자리 · 입력칸이 남는다)
function rvMorph(cur, nxt) {
  const a = cur.childNodes, b = nxt.childNodes;
  for (let i = 0; i < b.length; i++) {
    const nb = b[i], na = a[i];
    if (!na) { cur.appendChild(document.importNode(nb, true)); continue; }
    if (na.nodeType !== nb.nodeType || na.nodeName !== nb.nodeName) { cur.replaceChild(document.importNode(nb, true), na); continue; }
    if (nb.nodeType !== 1) { if (na.nodeValue !== nb.nodeValue) na.nodeValue = nb.nodeValue; continue; }
    rvAttrs(na, nb);
    rvMorph(na, nb);
  }
  while (a.length > b.length) cur.removeChild(cur.lastChild);
}
function rvAttrs(x, y) {
  for (let i = x.attributes.length - 1; i >= 0; i--) { const n = x.attributes[i].name; if (!y.hasAttribute(n)) x.removeAttribute(n); }
  for (const at of y.attributes) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
}

// ── 그릇 — PC 의 조상 이름표를 자리 없는 그릇(display: contents)으로 세우고 그 안에 화면 뿌리(root)를 둔다 ──
//   (앱 꾸밈의 '#app #mid-panel .x' · 'body.ac-as565 #lcon-wrap …' 같은 규칙이 그대로 맞는다)
function rvRoot() { return rv.g ? _rv$('rv-frame').querySelector('[data-rv-root]') : null; }
function rvGeom(g) {
  const key = JSON.stringify([g.tag, g.id, g.anc]);
  let root = rvRoot();
  if (key !== rv.gKey || !root) {
    const F = _rv$('rv-frame'); F.textContent = '';
    let host = F;
    for (let i = (g.anc || []).length - 1; i >= 0; i--) {
      const [tag, id, cls, vars] = g.anc[i];
      const e = document.createElement(/^[a-z][a-z0-9-]*$/.test(tag) && !/^(script|iframe|object|embed)$/.test(tag) ? tag : 'div');
      if (id) e.id = id; if (cls) e.className = cls;
      e.setAttribute('style', (vars ? vars + ';' : '') + 'display:contents !important');
      host.appendChild(e); host = e;
    }
    root = document.createElement(/^(div|section|main|article|span|nav)$/.test(g.tag) ? g.tag : 'div');
    root.setAttribute('data-rv-root', '');
    host.appendChild(root);
    rv.gKey = key; rv.shown = ''; rv.fwDirty = true; rv.img = rv.img && rv.img.s === rv.s && rv.img.pg === g.pg ? rv.img : null;
  }
  if (root.id !== (g.id || '')) root.id = g.id || '';
  if (root.className !== (g.c || '')) root.className = g.c || '';
  const old = rv.g; rv.g = g;
  root.setAttribute('style', g.rs || '');
  const st = (k, v) => root.style.setProperty(k, v, 'important');
  st('position', 'absolute'); st('left', '0px'); st('top', '0px'); st('right', 'auto'); st('bottom', 'auto'); st('margin', '0px');
  st('visibility', 'visible'); st('max-width', 'none'); st('max-height', 'none');
  st('pointer-events', 'auto'); st('cursor', 'auto');   // PC 의 그릇이 막아 둔 누름(조종석 작은 칸 '눌러 크게' — 칸 안을 누르지 못하게 한 것)은 기기에서는 푼다
  if (g.kind === 'board') st('transform', 'none');
  if (g.kind === 'flow') { st('width', (rv.fw || 480) + 'px'); st('height', 'auto'); }
  else { st('width', g.w + 'px'); st('height', g.h + 'px'); }
  if (getComputedStyle(root).display === 'none') st('display', g.kind === 'flow' ? 'flex' : 'block');
  if (!old || old.w !== g.w || old.h !== g.h || old.kind !== g.kind) rvFit(true);
}
function rvCls(c) {
  if (!Array.isArray(c)) return;
  const H = document.documentElement;
  if (H.className !== c[0]) H.className = c[0] || '';
  if ((H.getAttribute('style') || '') !== (c[1] || '')) { if (c[1]) H.setAttribute('style', c[1]); else H.removeAttribute('style'); }
  if (document.body.className !== c[2]) document.body.className = c[2] || '';
}
// PC 의 기종 전용 꾸밈 · 늦게 읽은 꾸밈(지도 등)
function rvCss(m) {
  if (typeof m.h !== 'string' || m.h === rv.ch) return;
  rv.ch = m.h;
  _rv$('rv-css').textContent = String(m.css || '');
  const want = (Array.isArray(m.links) ? m.links : []).filter(h => typeof h === 'string' && /^https?:\/\//.test(h)).slice(0, 20);
  document.querySelectorAll('link[data-rv]').forEach(l => { if (!want.includes(l.href)) l.remove(); });
  for (const h of want) if (![...document.querySelectorAll('link[data-rv]')].some(l => l.href === h)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = h; l.dataset.rv = '1'; document.head.appendChild(l); }
  setTimeout(() => rvFit(true), 50);
}
function rvPath(el) {
  const root = rvRoot(), p = [];
  if (!root || !root.contains(el)) return null;
  for (let n = el; n && n !== root; n = n.parentElement) { const up = n.parentElement; if (!up) return null; p.push(Array.prototype.indexOf.call(up.children, n)); }
  return p.reverse();
}
function rvAt(p) { let t = rvRoot(); if (!t || !Array.isArray(p)) return null; for (const i of p) { t = t.children[i]; if (!t) return null; } return t; }
// 누른 요소의 표 — 이름 · id · 가장 가까운 data-act(뿌리 안) · data-arg. PC 는 같은 자리 요소가 같은 표인지 맞춰 본다(71-devscr.js _rdSig)
//   기기 화면이 한 장 늦으면(PC 가 막 화면을 바꿈 · 중계로 늦음) 같은 자리에 다른 단추가 있다 — 엉뚱한 단추로 가지 않게
function rvSig(el) {
  const root = rvRoot(); let a = null;
  for (let n = el; n && n !== root && !a; n = n.parentElement) if (n.dataset && n.dataset.act) a = n;
  return [el.tagName, el.id || '', a ? a.dataset.act : '', a ? a.dataset.arg || '' : ''];
}
function rvScrollApply() {
  if (!Array.isArray(rv.sc) || Date.now() - rv.touchT < 900) return;   // 손으로 굴리는 동안은 PC 자리로 되돌리지 않는다
  for (const [p, y, x] of rv.sc) { const el = Array.isArray(p) && rvAt(p); if (el) { el.scrollTop = y; el.scrollLeft = x; } }
}
function rvForms(root) {
  if (!Array.isArray(rv.fv)) return;
  for (const [p, val, c] of rv.fv) {
    const el = rvAt(p); if (!el || el === document.activeElement || !/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) continue;
    const ty = (el.type || '').toLowerCase();
    if (ty === 'checkbox' || ty === 'radio') { if (el.checked !== !!c) el.checked = !!c; }
    else if (el.value !== val) el.value = val;
  }
}

// ── 화면에 맞추기 — 판(PC 의 크기 그대로)을 가운데에 가득 · FCP(늘어놓는 조각)는 가장 크게 보이는 폭을 골라 늘어놓는다 ──
function rvFit(relayout) {
  const g = rv.g, F = _rv$('rv-frame'), root = rvRoot(), W = innerWidth, H = innerHeight;
  if (!g || !root) return;
  let w = g.w, h = g.h;
  if (g.kind === 'flow') {
    if (relayout || !rv.fw) {
      // 폭마다 늘어놓아 보고 — 넘치지 않는 폭 가운데 가장 크게 보이는 것(모두 넘치면 가장 넓은 것)
      let best = 0, bw = RV_FLOW_W[RV_FLOW_W.length - 1];
      for (const cw of RV_FLOW_W) {
        root.style.setProperty('width', cw + 'px', 'important');
        let l = 0, r = cw;
        for (const c of root.children) { l = Math.min(l, c.offsetLeft); r = Math.max(r, c.offsetLeft + c.offsetWidth); }
        if (r - l > cw + 2) continue;
        const f = Math.min(W / cw, H / (root.offsetHeight || 1));
        if (f > best) { best = f; bw = cw; }
      }
      rv.fw = bw;
      root.style.setProperty('width', bw + 'px', 'important');
    }
    w = rv.fw; h = root.offsetHeight || 200;
  }
  // 위 막대(연결 · ▤ · ⛶) 자리는 비운다 — 화면 위쪽 단추(차트의 '← 목록' 등)를 막대가 덮어 누름이 막대로 가던 것
  const bar = _rv$('rv-bar'), T = bar && !bar.hidden ? bar.offsetTop + bar.offsetHeight + 4 : 0;
  let f = Math.min(W / w, H / h), oy = (H - h * f) / 2;
  if (oy < T) { f = Math.min(W / w, (H - T) / h); oy = T + (H - T - h * f) / 2; }
  f = Math.max(0.1, f);
  rv.f = f; rv.w = w; rv.h = h; rv.T = T;
  // 확대(rv.z > 1 — 두 손가락 · ☀ 배율) — 화면을 넘는 쪽은 가장자리가 안으로 들어오지 않게 · 넘지 않는 쪽은 가운데
  const Z = f * rv.z, cw = w * Z, ch = h * Z;
  let x = rv.z > 1.001 ? rv.tx : (W - w * f) / 2, y = rv.z > 1.001 ? rv.ty : oy;
  x = cw <= W ? (W - cw) / 2 : Math.min(0, Math.max(W - cw, x));
  y = ch <= H - T ? T + (H - T - ch) / 2 : Math.min(T, Math.max(H - ch, y));
  rv.tx = rv.ox = x; rv.ty = rv.oy = y;
  const st = (k, v) => F.style.setProperty(k, v);
  st('width', w + 'px'); st('height', h + 'px');
  st('transform', `translate(${x}px, ${y}px) scale(${Z})`);
  const z1 = _rv$('rv-z1'); if (z1) { const hid = rv.z <= 1.001; if (z1.hidden !== hid) z1.hidden = hid; if (!hid) z1.textContent = `⤢ ${Math.round(rv.z * 100)}%`; }
}
// 확대 배율을 바꾼다 — (cx, cy) 화면 자리가 그대로 있도록(없으면 화면 가운데)
function rvZoom(z, cx, cy) {
  z = Math.max(1, Math.min(4, +z || 1));
  if (cx == null) { cx = innerWidth / 2; cy = (innerHeight + (rv.T || 0)) / 2; }
  const F0 = (rv.f || 1) * rv.z, qx = (cx - rv.tx) / F0, qy = (cy - rv.ty) / F0;   // 그 자리의 화면 안 점
  rv.z = z; rv.tx = cx - qx * rv.f * z; rv.ty = cy - qy * rv.f * z;
  rvFit();
}

// ── 캔버스 그림 — PC 가 보낸 한 장에서 캔버스마다 제 자리를 잘라 그린다(화면을 다시 그려도 마지막 장으로 다시) ──
function rvImg(m) {
  if (!Array.isArray(m.r) || typeof m.b !== 'string' || m.n <= rv.imgN) return;
  rv.imgN = m.n;
  let u8;
  try { const s = atob(m.b); u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i); } catch (e) { _swallow(e); return; }
  createImageBitmap(new Blob([u8], { type: /^image\/(webp|png|jpeg)$/.test(m.ty) ? m.ty : 'image/webp' })).then(bm => {
    if (m.n !== rv.imgN || m.s !== rv.s) { bm.close(); return; }
    if (rv.img && rv.img.bm) rv.img.bm.close();
    rv.img = { bm, r: m.r, s: m.s, pg: m.pg || '' };
    rvImgDraw();
  }).catch(_swallow);
}
function rvImgDraw() {
  const I = rv.img; if (!I || I.s !== rv.s || (I.pg && rv.pg && I.pg !== rv.pg)) return;
  for (const [p, x, y, w, h] of I.r) {
    const c = rvAt(p); if (!c || c.tagName !== 'CANVAS' || !c.width || !c.height) continue;
    try { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.drawImage(I.bm, x, y, w, h, 0, 0, c.width, c.height); } catch (e) { _swallow(e); }
  }
}

// ── 누름 → PC — 손가락 하나만(첫 손가락) · 끌기는 1/30초(중계면 1/15초)마다 마지막 자리만 ──
//   자리는 누른 요소 안의 비율(fx · fy) — PC 의 같은 요소에서 같은 비율 자리(FCP 처럼 늘어놓은 꼴이 PC 와 달라도 맞는다)
function rvFx(e, r) { return { fx: Math.round((e.clientX - r.left) / (r.width || 1) * 1e4) / 1e4, fy: Math.round((e.clientY - r.top) / (r.height || 1) * 1e4) / 1e4 }; }
function rvEv(ty, p, q, more) { rvSend({ t: 'e', s: rv.s, pg: rv.pg, ty, p, ...q, ...(more || {}) }); }
function rvMoveFlush() {
  clearTimeout(rv.mvTm); rv.mvTm = 0;
  if (!rv.mvQ || !rv.down) return;
  rvEv('pointermove', rv.down.p, rv.mvQ); rv.mvQ = null; rv.mvT = performance.now();
}
function rvHit(el) {   // 누른 자리를 잠깐 밝힌다(PC 의 답이 오기 전에)
  const b = el && el.closest && el.closest('button, [data-act], [onclick], [role=button], .cdu-knob, .wedge-slider, .fks-dn, .fks-up, .fks-push, .fks-sq, .pfd-sk');
  if (!b) return;
  b.classList.add('rv-hit'); setTimeout(() => b.classList.remove('rv-hit'), 160);
  try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { _swallow(e); }
}
function rvForm(el) { return !!el && /^(INPUT|SELECT|TEXTAREA|OPTION|LABEL)$/.test(el.tagName); }
function rvWire() {
  const stage = _rv$('rv-stage');
  // 모든 누름은 바깥(그릇)에서 먼저 잡아 여기서 끝낸다 — 기기 쪽 HTML 은 그림일 뿐(그 안의 고리가 기기에서 돌지 않게)
  //   입력칸 · 고르기만은 기기에서 그대로 쓴다(글쇠판 · 고르기 창) — 바뀐 값을 PC 로 보낸다
  stage.addEventListener('pointerdown', e => {
    e.stopPropagation(); rvWake(); rvBarWake(); rvMenu(false); rvOpts(false);
    if (e.pointerType === 'touch' && rvPinchDown(e)) return;   // 두 손가락 — 확대 · 옮기기(누름이 아니다)
    if (rvForm(e.target)) { if (!rv.ctl) e.preventDefault(); return; }
    if (rv.down || !rv.ctl || rv.ended) return;
    const p = rvPath(e.target); if (!p) return;
    e.preventDefault();
    try { stage.setPointerCapture(e.pointerId); } catch (er) { _swallow(er); }
    const r = e.target.getBoundingClientRect();
    rv.down = { id: e.pointerId, p, r, x0: e.clientX, y0: e.clientY, moved: false };
    rvEv('pointerdown', p, rvFx(e, r), { k: rvSig(e.target) });
    rvHit(e.target);
  }, true);
  stage.addEventListener('pointermove', e => {
    e.stopPropagation();
    if (rv.pts.has(e.pointerId)) { rv.pts.set(e.pointerId, [e.clientX, e.clientY]); if (rv.pinch) { e.preventDefault(); rvPinchMove(); return; } }
    const d = rv.down; if (!d || e.pointerId !== d.id) return;
    e.preventDefault();
    if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 10) d.moved = true;
    rv.mvQ = rvFx(e, d.r);
    const gap = rvNear() ? 33 : 66, left = gap - (performance.now() - rv.mvT);
    if (left <= 0) rvMoveFlush(); else if (!rv.mvTm) rv.mvTm = setTimeout(rvMoveFlush, left);
  }, true);
  const end = e => {
    e.stopPropagation();
    if (rv.pts.delete(e.pointerId) && rv.pinch && rv.pts.size < 2) rvPinchEnd();
    const d = rv.down; if (!d || e.pointerId !== d.id) return;
    rvMoveFlush();
    const q = rvFx(e, d.r);
    if (e.type === 'pointercancel') rvEv('pointercancel', d.p, q);
    else {
      rvEv('pointerup', d.p, q);
      if (!d.moved) rvEv('click', d.p, q);   // 눌렀다 뗀 것 — PC 에서 누른 그 요소에 click
    }
    rv.down = null;
  };
  stage.addEventListener('pointerup', end, true);
  stage.addEventListener('pointercancel', end, true);
  ['click', 'dblclick', 'auxclick', 'contextmenu', 'mousedown', 'mouseup', 'touchstart', 'touchend'].forEach(ty =>
    stage.addEventListener(ty, e => {
      e.stopPropagation();
      if (rvForm(e.target) && rv.ctl) return;   // 입력칸 · 고르기 · 확인칸은 기기에서 그대로
      if (ty === 'dblclick' && rv.ctl) { const p = rvPath(e.target); if (p) rvEv('dblclick', p, rvFx(e, e.target.getBoundingClientRect()), { k: rvSig(e.target) }); }
      if (ty !== 'touchstart') e.preventDefault();
    }, { capture: true, passive: ty === 'touchstart' }));   // touchstart 는 막지 않는다(목록 굴리기)
  // 휠(이 PC 새 창 · 마우스) — 지도 확대 · 목록 굴리기
  stage.addEventListener('wheel', e => {
    e.stopPropagation();
    if (!rv.ctl) return;
    const p = rvPath(e.target); if (!p) return;
    e.preventDefault();
    rvEv('wheel', p, rvFx(e, e.target.getBoundingClientRect()), { dx: Math.round(e.deltaX), dy: Math.round(e.deltaY * (e.deltaMode === 1 ? 16 : 1)), k: rvSig(e.target) });
  }, { capture: true, passive: false });
  // 입력칸 · 고르기 · 확인칸 — 값이 바뀌면 PC 의 같은 칸으로(글자 치는 동안은 1/4초마다 · 바꿈 · Enter 는 곧바로)
  const val = (el, ev) => {
    if (!rv.ctl || !rvForm(el)) return;
    const p = rvPath(el); if (!p) return;
    const ty = (el.type || '').toLowerCase();
    rvSend({ t: 'v', s: rv.s, pg: rv.pg, p, val: ty === 'checkbox' || ty === 'radio' ? '' : el.value, c: !!el.checked, ev });
  };
  stage.addEventListener('input', e => {
    e.stopPropagation();
    const el = e.target; clearTimeout(rv.inTm);
    rv.inTm = setTimeout(() => val(el, 'input'), 250);
  }, true);
  stage.addEventListener('change', e => {
    e.stopPropagation(); clearTimeout(rv.inTm);
    val(e.target, 'change');
    if (e.target.tagName === 'SELECT' || /^(checkbox|radio)$/i.test(e.target.type || '')) setTimeout(() => { try { e.target.blur(); } catch (er) { _swallow(er); } rvShow(); }, 50);
  }, true);
  stage.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter' && rvForm(e.target) && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); clearTimeout(rv.inTm); val(e.target, 'enter'); try { e.target.blur(); } catch (er) { _swallow(er); } }
  }, true);
  stage.addEventListener('focusout', () => setTimeout(rvShow, 30), true);   // 입력칸에서 손을 떼면 미뤄 둔 화면을 그린다
  // 목록 굴리기 — PC 의 같은 목록도 굴린다(1/15초마다)
  stage.addEventListener('scroll', e => {
    const el = e.target; if (!el || el === document) return;
    rv.touchT = Date.now();
    if (Date.now() - rv.scT < 66 || !rv.ctl) return;
    rv.scT = Date.now();
    const p = rvPath(el); if (p) rvSend({ t: 'sc', s: rv.s, pg: rv.pg, p, y: Math.round(el.scrollTop), x: Math.round(el.scrollLeft) });
  }, true);
  let rzT = 0;
  addEventListener('resize', () => { rvFit(true); clearTimeout(rzT); rzT = setTimeout(rvHi, 300); });   // 기기를 돌리면 PC 의 보관 자리도 그 비율로
  addEventListener('orientationchange', () => setTimeout(() => rvFit(true), 200));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { rvWake(); rvRevive('show'); rvHi(); rvNeed(); } });
  addEventListener('online', () => rvRevive('net'));   // Wi-Fi · 데이터가 돌아왔다
  addEventListener('pageshow', e => { if (e.persisted) rvRevive('net'); });   // 뒤로 가기로 돌아왔다(멈춰 두었던 화면)
  addEventListener('pagehide', () => { if (rv.bus && rv.byeS) rv.bus.raw(rv.byeS); });   // 미리 싸 둔 '떠남' — PC 가 곧바로 거둔다
  const fs = _rv$('rv-fs');
  if (!document.documentElement.requestFullscreen) fs.hidden = true;
  else fs.addEventListener('click', () => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(_swallow); } catch (er) { _swallow(er); } });
  _rv$('rv-menu').addEventListener('click', e => { e.stopPropagation(); rvOpts(false); rvMenu(_rv$('rv-list').hidden); });
  // ☀ 밝기 · 야간 · 확대 — 막대에 단추를 더한다(remote.html 은 그대로) · ⤢ 확대를 풀고 화면 맞춤으로
  const opt = document.createElement('button'); opt.type = 'button'; opt.id = 'rv-opt'; opt.title = '밝기 · 야간 · 확대'; opt.textContent = '☀';
  const z1 = document.createElement('button'); z1.type = 'button'; z1.id = 'rv-z1'; z1.title = '확대 풀기(화면 맞춤)'; z1.hidden = true;
  fs.before(z1, opt);
  opt.addEventListener('click', e => { e.stopPropagation(); rvMenu(false); const P = _rv$('rv-opts'); rvOpts(!P || P.hidden); });
  z1.addEventListener('click', e => { e.stopPropagation(); rvZoom(1); });
  _rv$('rv-list').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) rvSwitch(b.dataset.s); });
}
// ── 두 손가락 — 벌리면 확대 · 모으면 축소 · 함께 끌면 옮기기 ──
//   차트(PDF)는 PC 의 차트를 그 자리에서 확대한다(PC 가 선명하게 다시 그린 그림이 온다 · 11b-charts-pdf.js _pdfZoomAt) ·
//   다른 화면은 이 기기에서만 키운다(PC 는 그대로 — 글씨가 작은 콘솔 · 판을 크게 보고 누른다)
//   첫 손가락의 누름은 거둔다(pointercancel — PC 에서 click 이 되지 않는다)
function rvPinchDown(e) {
  rv.pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (rv.pts.size !== 2) return rv.pts.size > 2;
  e.preventDefault();
  const d = rv.down;
  if (d) { clearTimeout(rv.mvTm); rv.mvTm = 0; rv.mvQ = null; rvEv('pointercancel', d.p, { fx: 0.5, fy: 0.5 }); rv.down = null; }
  const [a, b] = [...rv.pts.values()], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
  const P = { d0: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, c0: [cx, cy], z0: rv.z, tx0: rv.tx, ty0: rv.ty, last: 1, lc: [cx, cy], q: null };
  const el = document.elementFromPoint(cx, cy), area = rv.ctl && rv.pg === 'chart' && el && el.closest && el.closest('#pdfViewArea');
  if (area && rvRoot() && rvRoot().contains(area)) P.area = area;
  rv.pinch = P;
  return true;
}
function rvPinchMove() {
  const P = rv.pinch; if (!P || rv.pts.size < 2) return;
  const [a, b] = [...rv.pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
  if (P.area) {   // 차트 — 앞 번 보낸 뒤로 바뀐 만큼을 PC 로(1/15초마다 모아서)
    const r = P.area.getBoundingClientRect(), z = d / P.d0 / P.last;
    P.q = { z: (P.q ? P.q.z : 1) * z, dx: (P.q ? P.q.dx : 0) + (cx - P.lc[0]) / (r.width || 1), dy: (P.q ? P.q.dy : 0) + (cy - P.lc[1]) / (r.height || 1),
      fx: (cx - r.left) / (r.width || 1), fy: (cy - r.top) / (r.height || 1) };
    P.last = d / P.d0; P.lc = [cx, cy];
    if (!P.tm) P.tm = setTimeout(rvPinchFlush, rvNear() ? 66 : 120);
    return;
  }
  const z = Math.max(1, Math.min(4, P.z0 * d / P.d0)), f = rv.f || 1;
  const qx = (P.c0[0] - P.tx0) / (f * P.z0), qy = (P.c0[1] - P.ty0) / (f * P.z0);   // 처음 두 손가락 사이의 화면 점 — 손가락을 따라간다
  rv.z = z; rv.tx = cx - qx * f * z; rv.ty = cy - qy * f * z;
  rvFit();
}
function rvPinchFlush() {
  const P = rv.pinch; if (!P) return;
  P.tm = 0;
  const q = P.q; P.q = null;
  if (!q || !P.area.isConnected) return;
  const p = rvPath(P.area); if (!p) return;
  const r4 = x => Math.round(x * 1e4) / 1e4;
  rvEv('zoom', p, { fx: r4(q.fx), fy: r4(q.fy) }, { z: r4(q.z), dx: r4(q.dx), dy: r4(q.dy), k: rvSig(P.area) });
}
function rvPinchEnd() {
  const P = rv.pinch; rv.pinch = null;
  if (P && P.area) { clearTimeout(P.tm); rv.pinch = P; rvPinchFlush(); rv.pinch = null; }
  rvBarWake();
}

// ── ☀ 밝기 · 야간(붉은빛 — 어두운 조종실 · 야간 비행 훈련) · 확대 배율 — 이 기기에 남긴다 ──
function rvPrefLoad() {
  try { const o = JSON.parse(localStorage.getItem('rvPref') || '{}'); rv.pref.b = Math.max(0.15, Math.min(1, +o.b || 1)); rv.pref.night = !!o.night; } catch (e) { _swallow(e); }
  rvPrefApply();
}
function rvPrefSave() { try { localStorage.setItem('rvPref', JSON.stringify(rv.pref)); } catch (e) { _swallow(e); } }
function rvPrefApply() {
  const b = rv.pref.b, f = rv.pref.night ? `brightness(${b}) sepia(1) saturate(4) hue-rotate(-45deg)` : b < 0.999 ? `brightness(${b})` : '';
  const st = _rv$('rv-stage'); if (st.style.filter !== f) st.style.filter = f;
  document.documentElement.classList.toggle('rv-night', rv.pref.night);
}
function rvOpts(open) {
  let P = _rv$('rv-opts');
  if (!P) {
    if (!open) return;
    P = document.createElement('div'); P.id = 'rv-opts'; P.hidden = true;
    P.innerHTML = `<label>☀ 밝기 <input type="range" id="rv-bri" min="15" max="100" step="5"></label>
      <button type="button" data-o="night">🌙 야간(붉은빛)</button>
      <div class="rv-zs">🔍 확대 <button type="button" data-z="1">맞춤</button><button type="button" data-z="1.5">1.5×</button><button type="button" data-z="2">2×</button><button type="button" data-z="3">3×</button></div>
      <div class="rv-opt-note">두 손가락으로 벌리면 확대 · 함께 끌면 옮기기<br>차트는 PC 의 차트를 확대합니다(선명하게)</div>
      <button type="button" data-o="save">📥 인터넷 없이도 열리게 이 기기에 저장</button>
      <div class="rv-opt-note">인터넷 없는 현장(같은 Wi-Fi)에서는 PC 의 📱 창 📷 QR 두 번으로 잇기 — 그 전에 인터넷이 될 때 한 번 저장해 두세요</div>`;
    _rv$('rv-root').appendChild(P);
    P.addEventListener('pointerdown', e => e.stopPropagation());
    P.addEventListener('input', e => { if (e.target.id === 'rv-bri') { rv.pref.b = +e.target.value / 100; rvPrefApply(); rvPrefSave(); } });
    P.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.o === 'night') { rv.pref.night = !rv.pref.night; rvPrefApply(); rvPrefSave(); }
      if (b.dataset.o === 'save') { rvSave(); return; }
      if (b.dataset.z) rvZoom(+b.dataset.z);
      rvOptsSync();
    });
  }
  if (P.hidden === !open) return;
  P.hidden = !open;
  if (open) { rvOptsSync(); rvBarWake(); }
}
function rvOptsSync() {
  const P = _rv$('rv-opts'); if (!P) return;
  P.querySelector('#rv-bri').value = Math.round(rv.pref.b * 100);
  P.querySelector('[data-o=night]').classList.toggle('on', rv.pref.night);
  P.querySelectorAll('[data-z]').forEach(b => b.classList.toggle('on', Math.abs(+b.dataset.z - rv.z) < 0.01));
  const sv = P.querySelector('[data-o=save]');
  if (sv && navigator.serviceWorker && navigator.serviceWorker.controller && !/^✓/.test(sv.textContent)) sv.textContent = '✓ 이 기기에 저장됨 — 인터넷 없이도 열립니다';
}

// ── 끊김 · 다시 잇기 — 기기가 잠들었다 깨거나 Wi-Fi 가 잠깐 끊겨도 QR 을 다시 찍지 않는다 ──
//   PC 가 7초 넘게 조용하면(10초마다) · 다시 보이면 · 망이 돌아오면: 인터넷 중계를 새로 잇고(닫혔다는 알림 없이 멎은 줄을 붙잡고 있지 않게)
//   이어지지 않은 직접 통로는 거둔다(PC 가 새로 건다) · 인사 · 화면 통째로 다시
function rvRevive(why) {
  if (rv.ended || !rv.bus) return;
  const now = Date.now(), quiet = now - Math.max(rv.hostT, rv.t0);
  if (why !== 'net' && quiet < 4000) return;
  if (now - rv.kickT < 3000) return;
  rv.kickT = now; rv.retry++;
  try { rv.bus.kick(); } catch (e) { _swallow(e); }
  if (rv.pc && rv.pc !== rv.pair && !(rv.dc && rv.dc.readyState === 'open')) { try { rv.pc.close(); } catch (e) { _swallow(e); } rv.pc = null; rv.dc = null; }   // QR 두 번 통로는 PC 가 답을 찍을 때까지 둔다
  rvHi(); rvNeed(); rvStatus();
}

// ── 이 화면의 오류 → PC(🩺 진단 기록 · 📱 창) — 같은 오류는 한 번 · 30가지까지 · 잇기 전에 난 것은 모아 두었다 보낸다 ──
const _rvErrSeen = new Set();
function rvErr(msg, at) {
  msg = String(msg || '오류').slice(0, 300); at = String(at || '').slice(0, 80);
  const k = msg + '|' + at;
  if (_rvErrSeen.has(k) || _rvErrSeen.size >= 30) return;
  _rvErrSeen.add(k);
  rv.errQ.push({ msg, at, s: rv.s, dev: rvDevName() });
  rvErrFlush();
}
function rvErrFlush() { if (!rv.bus || rv.ended) return; while (rv.errQ.length) rvSend({ t: 'err', ...rv.errQ.shift() }, true); }
addEventListener('error', e => rvErr(e && e.message, e && e.filename ? `${String(e.filename).split('/').pop().split('?')[0]}:${e.lineno}` : ''));
addEventListener('unhandledrejection', e => { const r = e && e.reason; rvErr('약속 거절: ' + ((r && r.message) || String(r)), ''); });

// 화면 꺼짐 막기(보는 동안) — 누를 때 · 다시 보일 때 다시 건다
function rvWake() {
  try { if (navigator.wakeLock && !rv.lock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(l => { rv.lock = l; l.addEventListener('release', () => { rv.lock = null; }); }).catch(_swallow); } catch (e) { _swallow(e); }
}

// ── ▤ 화면 바꾸기 — PC 가 알려 준 목록(지금 기종에 있는 창) ──
function rvMenuFill() {
  const L = _rv$('rv-list');
  const html = rv.L.map(([k, n]) => `<button type="button" data-s="${k.replace(/[^\w-]/g, '')}"${k === rv.s ? ' class="on"' : ''}>${String(n).replace(/[<>&"]/g, '')}</button>`).join('');
  if (L.innerHTML !== html) L.innerHTML = html;
  _rv$('rv-menu').hidden = rv.L.length < 2;
}
function rvMenu(open) { const L = _rv$('rv-list'); if (L.hidden === !open) return; L.hidden = !open; if (open) { rvMenuFill(); rvBarWake(); } }
function rvSwitch(s) {
  rvMenu(false);
  if (!s || s === rv.s) return;
  rv.s = s; rv.n = 0; rv.html = ''; rv.shown = ''; rv.g = null; rv.gKey = ''; rv.fv = null; rv.sc = null; rv.pg = ''; rv.img = null; rv.imgN = 0; rv.fw = 0; rv.z = 1;
  _rv$('rv-frame').textContent = '';
  try { const q = new URLSearchParams(location.hash.slice(1)); q.set('s', s); history.replaceState(history.state, '', '#' + q.toString()); } catch (e) { _swallow(e); }
  const c = _rv$('rv-cover'); c.hidden = false; _rv$('rv-cover-msg').textContent = `${rvName(s)} 화면을 받는 중…`;
  rvHi(); rvStatus();
}
// 이 화면이 지금 PC 기종에 없으면(다른 기종으로 바꿨다 · 옛 QR) — 고르게 한다
function rvMissing() {
  if (!rv.L.length || rv.L.some(x => x[0] === rv.s) || rv.html) return;
  _rv$('rv-cover').hidden = false;
  _rv$('rv-cover-msg').textContent = `${rv.s.toUpperCase()} 화면은 지금 PC 기종에 없습니다 — ▤ 에서 고르세요`;
  rvMenu(true);
}

// ── 대화창(PC 의 묻기 · 확인 — 기기에서 누른 뒤 뜬 것) · 알림 ──
function rvDlg(m) {
  const box = _rv$('rv-dlg');
  if (!m.id) { if (rv.dlg) { box.hidden = true; box.textContent = ''; rv.dlg = 0; } return; }
  if (rv.dlg === m.id && !box.hidden) return;
  rv.dlg = m.id;
  const esc = s => String(s == null ? '' : s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
  const inp = m.inp;
  box.innerHTML = `<div class="rv-dlg-box"><div class="rv-dlg-msg">${esc(m.msg)}</div>` +
    (inp ? `<input class="rv-dlg-in" type="${inp.pw ? 'password' : 'text'}" autocomplete="off"${inp.num ? ' inputmode="decimal"' : ''} value="${esc(inp.v)}">` : '') +
    `<div class="rv-dlg-btns">${(m.btns || []).map((b, i) => `<button type="button" data-i="${i}">${esc(b)}</button>`).join('')}</div></div>`;
  box.hidden = false;
  const id = m.id, field = box.querySelector('.rv-dlg-in');
  const answer = i => { rvSend({ t: 'dlgb', id, i, val: field ? field.value : null }); box.hidden = true; box.textContent = ''; };
  box.querySelectorAll('[data-i]').forEach(b => b.addEventListener('click', () => answer(+b.dataset.i)));
  if (field) { field.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); answer((m.btns || []).length - 1); } }); setTimeout(() => { try { field.focus(); } catch (e) { _swallow(e); } }, 50); }
}
function rvToast(txt, kind) {
  const w = _rv$('rv-toast'), t = document.createElement('div');
  t.className = 'rv-toast' + (/^(ok|warn|err)$/.test(kind) ? ' ' + kind : '');
  t.textContent = String(txt || '').slice(0, 300);
  w.appendChild(t);
  while (w.children.length > 3) w.firstChild.remove();
  setTimeout(() => t.remove(), kind === 'err' ? 5000 : 3000);
}

// ── 직접 통로 — PC 가 걸어 온다(같은 Wi-Fi 면 이어진다) ──
function rvRtc(m) {
  if (m.k === 'offer') {
    if (rv.pair) {
      if (rv.pc === rv.pair && rv.dc && rv.dc.readyState === 'open') return;   // QR 두 번으로 이은 통로가 살아 있다 — 그대로
      rv.pair = null; const box = _rv$('rv-pair'); if (box) box.remove();       // 중계가 돌아왔다 — 보통 길로
    }
    if (rv.pc) rv.pc.close();
    rv.dc = null;
    rv.pc = rdPc(sig => rv.bus && rv.bus.send({ t: 'rtc', v: rv.id, ...sig }, { dc: false }), dc => { rv.dc = dc; rv.bus.dcAdd(dc); rvStatus(); }, false);
  }
  if (rv.pc) rv.pc.take(m);
}

// ── 알림 줄 ──
let _rvBarT = 0;
function rvBarWake() { const b = _rv$('rv-bar'); b.classList.remove('idle'); clearTimeout(_rvBarT); _rvBarT = setTimeout(() => { if (_rv$('rv-list').hidden && !rv.lost && (!_rv$('rv-opts') || _rv$('rv-opts').hidden)) b.classList.add('idle'); }, 4000); }
function rvStatus() {
  const dot = _rv$('rv-dot'), msg = _rv$('rv-msg'), now = Date.now();
  const live = !rv.ended && now - rv.hostT < 7000 && !!rv.html;
  const via = rv.dc && rv.dc.readyState === 'open' ? '직접(Wi-Fi)' : now - rv.bcT < 7000 ? '같은 PC' : '인터넷 중계';
  dot.className = rv.ended || rv.lost ? 'bad' : live ? 'ok' : '';
  const name = rv.s === 'cdu' && rv.pg === 'plan' ? 'Flight Plan' : rv.s === 'cdu' && rv.pg === 'chart' ? 'CDU 차트' : rvName(rv.s);
  const t = rv.ended ? '끝남' : live ? `${name} · ${via}${rv.ctl ? '' : ' · 보기만'}` : rv.lost ? `끊김 — 다시 잇는 중…${rv.retry > 1 ? '(' + rv.retry + ')' : ''}` : 'PC 를 기다리는 중…';
  if (msg.textContent !== t) {
    msg.textContent = t; rvBarWake();
    const bh = _rv$('rv-bar').offsetHeight;   // 좁은 휴대폰에서 알림이 두 줄이 되면 막대가 높아진다 — 위 빈자리(rvFit)를 다시
    if (bh !== rv.barH) { rv.barH = bh; rvFit(); }
  }
}
function rvEnd(why) {
  rv.ended = true;
  const c = _rv$('rv-cover'); c.hidden = false; _rv$('rv-cover-msg').textContent = why;
  try { if (rv.pc) rv.pc.close(); } catch (e) { _swallow(e); }
  try { if (rv.bus) rv.bus.close(); } catch (e) { _swallow(e); }
  rvStatus();
}

// ── 인터넷 없이 잇기(QR 두 번 — PC 쪽 71-devscr.js rdPairStart) ──
//   주소의 o=(방 열쇠로 싼 PC 의 신호)에 답을 만들어 QR 로 보인다 → PC 카메라가 찍으면 같은 Wi-Fi 안에서 직접 잇는다
function rvLib(src, has) {
  if (has()) return Promise.resolve();
  return new Promise(ok => { const s = document.createElement('script'); s.src = src; s.onload = s.onerror = ok; document.head.appendChild(s); });
}
async function rvPair() {
  const say = t => { _rv$('rv-cover-msg').textContent = t; };
  let m = null; try { m = await rtcUnpack(rv.key, rv.o); } catch (e) { m = null; }
  const sdp = m && m.k === 'offer' ? rdSdpFat(m) : '';
  if (!sdp) { say('이 QR 은 지난 것입니다 — PC 의 📱 창에서 📷 QR 두 번으로 잇기를 다시 눌러 새 QR 을 찍으세요'); return; }
  const P = rdPc(() => {}, dc => {
    rv.dc = dc; rv.bus.dcAdd(dc);
    const box = _rv$('rv-pair'); if (box) box.remove();
    // 다시 읽어도(새로 고침) 지난 신호에 답하지 않게 주소에서 o= 를 뺀다 — 다음부터는 보통 길(같은 방 · 열쇠)
    try { const q = new URLSearchParams(location.hash.slice(1)); q.delete('o'); history.replaceState(null, '', '#' + q.toString()); } catch (e) { _swallow(e); }
    say('PC 와 이었습니다 — 화면을 받는 중…'); rvHi(); rvStatus();
  }, false, []);
  if (!P) { say('이 브라우저는 직접 잇기(WebRTC)를 하지 못합니다'); return; }
  if (rv.pc) rv.pc.close();
  rv.pc = rv.pair = P; rv.dc = null;
  say('답 QR 을 만드는 중…');
  await P.take({ k: 'offer', sdp });
  const ans = 'SSRD1.' + await rtcPack(rv.key, { k: 'answer', p: m.p, ...rdSdpThin(await P.whole()) }, false);
  if (rv.pair !== P || (rv.dc && rv.dc.readyState === 'open')) return;
  await rvLib('vendor/qrcode.js', () => typeof qrcode === 'function');
  let svg = '';
  try { const q = qrcode(0, 'L'); q.addData(ans); q.make(); svg = q.createSvgTag({ cellSize: 6, margin: 4 }); } catch (e) { _swallow(e); }
  const box = document.createElement('div'); box.id = 'rv-pair'; box.dataset.ans = ans;
  box.innerHTML = `<div>② 이 QR 을 <b>PC 카메라</b>에 보이세요 — 인터넷 없이 잇습니다</div>${svg || '<div>QR 을 만들지 못했습니다(vendor/qrcode.js)</div>'}
    <div class="rv-opt-note">PC 의 📱 창 아래에 카메라 화면이 떠 있어야 합니다 · 화면을 밝게 하고 한 뼘쯤 떨어져 보이세요</div>`;
  _rv$('rv-cover').appendChild(box); say('');
}
// 📥 이 기기에 저장 — 앱 파일을 기기에 받아 둔다(sw.js · 약 12MB) → 인터넷 없이도 이 주소가 열린다(QR 두 번으로 잇기)
async function rvSave() {
  const b = document.querySelector('#rv-opts [data-o=save]');
  const say = t => { if (b) b.textContent = t; };
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) { say('이 주소에서는 저장할 수 없습니다(배포된 사이트에서)'); return; }
  try {
    say('📥 받는 중…(약 12MB — Wi-Fi 에서)');
    await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
    await navigator.serviceWorker.ready;
    say('✓ 이 기기에 저장됨 — 인터넷 없이도 열립니다');
  } catch (e) { _swallow(e); say('저장하지 못했습니다 — 저장 공간 · 사파리 개인 정보 보호 모드를 보세요'); }
}

// 이 화면에만 있는 단추 꾸밈(☀ 창 · ⤢) — 앱 꾸밈(00-style*.js)은 PC 화면과 같게 두고, 기기에만 있는 것은 여기서 더한다
function rvStyle() {
  const st = document.createElement('style'); st.id = 'rv-css2';
  st.textContent = `#rv-opts { position: absolute; right: 6px; top: calc(36px + env(safe-area-inset-top)); z-index: 6; display: flex; flex-direction: column; gap: 8px; width: min(300px, calc(100vw - 12px)); padding: 10px 12px; border-radius: 10px; background: rgba(10, 20, 28, 0.95); border: 1px solid #456; color: #e6f4ff; font: 14px system-ui, sans-serif; }
#rv-opts[hidden] { display: none; }
#rv-opts label { display: flex; gap: 8px; align-items: center; } #rv-opts input[type=range] { flex: 1; }
#rv-opts button { background: #13232e; border: 1px solid #345; color: #e6f4ff; border-radius: 8px; padding: 7px 10px; font: 14px system-ui, sans-serif; }
#rv-opts button.on { background: #1d5a7a; border-color: #5ab0e0; }
#rv-opts .rv-zs { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
#rv-opts .rv-opt-note { color: #9ab; font-size: 12px; line-height: 1.5; }
#rv-z1[hidden] { display: none; }
#rv-pair { display: flex; flex-direction: column; align-items: center; gap: 10px; max-width: 92vw; }
#rv-pair svg { width: min(86vw, 58vh); height: auto; background: #fff; border-radius: 8px; }
html.rv-night #rv-bar, html.rv-night #rv-opts, html.rv-night #rv-list { filter: sepia(1) saturate(4) hue-rotate(-45deg) brightness(0.8); }`;
  document.head.appendChild(st);
}

// ── 주소에 방이 없으면(바로 연 것) — 카메라로 PC 의 QR 을 찍는다 ──
async function rvScan() {
  const c = _rv$('rv-cover');
  const v = document.createElement('video'); v.setAttribute('playsinline', ''); v.muted = true; c.appendChild(v);
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }); }
  catch (e) { _swallow(e); _rv$('rv-cover-msg').textContent = '카메라를 쓸 수 없습니다 — 휴대 기기의 기본 카메라 앱으로 QR 을 찍으세요'; v.remove(); return; }
  v.srcObject = stream; await v.play();
  let det = null;
  try { if ('BarcodeDetector' in window) det = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { det = null; }
  if (!det && typeof jsQR !== 'function') await new Promise(ok => { const s = document.createElement('script'); s.src = 'vendor/jsQR.min.js'; s.onload = s.onerror = ok; document.head.appendChild(s); });
  const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
  const look = async () => {
    if (!v.isConnected) return;
    let text = null;
    try {
      if (det) { const r = await det.detect(v); text = r && r[0] ? r[0].rawValue : null; }
      else if (v.videoWidth && typeof jsQR === 'function') { cv.width = v.videoWidth; cv.height = v.videoHeight; g.drawImage(v, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height); const r = jsQR(d.data, d.width, d.height); text = r ? r.data : null; }
    } catch (e) { _swallow(e); }
    let u = null; try { u = text ? new URL(text) : null; } catch (e) { u = null; }
    if (u && /^https?:$/.test(u.protocol) && /remote\.html$/.test(u.pathname) && /(^|&)r=/.test(u.hash.slice(1))) {
      stream.getTracks().forEach(t => t.stop());
      location.href = u.href; if (u.origin === location.origin && u.pathname === location.pathname) location.reload();
      return;
    }
    setTimeout(look, 250);
  };
  look();
}

function rvStart() {
  rvStyle(); rvWire(); rvPrefLoad();
  if (!rvParse()) {
    const c = _rv$('rv-cover');
    _rv$('rv-cover-msg').textContent = 'PC 에서 칵핏 모드 🪟 패널 → 📱 기기 분리 를 열고, 그 QR 을 찍으세요';
    const b = document.createElement('button'); b.type = 'button'; b.textContent = '📷 QR 찍기'; b.addEventListener('click', () => { b.remove(); rvScan(); });
    c.appendChild(b);
    _rv$('rv-bar').hidden = true;
    return;
  }
  rv.bus = rdBus(rv.room, rv.key, 'v', rvRx);
  rv.bus.pack({ t: 'bye', v: rv.id }).then(s => { rv.byeS = s; }).catch(_swallow);
  rvHi(); rvErrFlush();
  if (rv.o) rvPair().catch(e => { _swallow(e); rvErr('QR 두 번 잇기: ' + (e && e.message || e), 'rvPair'); });
  setInterval(() => {
    rvHi();
    const now = Date.now();
    if (!rv.ended && rv.html && now - rv.hostT > 7000) {
      if (!rv.lost) { rv.lost = true; rvBarWake(); }
      _rv$('rv-cover-msg').textContent = rv.pair && !rv.bus.relayReady() ? 'PC 와 끊겼습니다 — 인터넷 없이(QR 두 번) 이은 통로는 저절로 다시 잇지 못합니다. PC 의 📱 창에서 📷 QR 두 번으로 잇기를 다시 하세요'
        : 'PC 를 기다리는 중… PC 의 앱이 열려 있는지 보세요';
    }
    // 조용하면 10초마다 다시 잇는다(보이는 동안 — 숨은 탭은 다시 보일 때 곧바로)
    //   (다시 잇고도 조용하면 10 · 10 · 20 · 40 · 60초 — PC 앱이 닫혀 있을 때 멀쩡한 줄을 자꾸 끊지 않게)
    const gap = Math.min(60000, 10000 * Math.pow(2, Math.max(0, rv.retry - 1)));
    if (!rv.ended && document.visibilityState === 'visible' && now - Math.max(rv.hostT, rv.t0) > 7000 && now - rv.kickT > gap) rvRevive('quiet');
    rvStatus();
  }, 2000);
  setTimeout(() => {
    if (rv.html || rv.ended || rv.L.length || rv.pair) return;
    _rv$('rv-cover-msg').textContent = rv.bus.relayReady() ? 'PC 를 찾는 중… PC 의 📱 기기 분리 창이 열려 있어야 합니다(인터넷 · 같은 PC)'
      : 'PC 에 닿지 않습니다 — 인터넷이 없으면 PC 의 📱 창에서 📷 QR 두 번으로 잇기를 누르고 새 QR 을 찍으세요(같은 Wi-Fi)';
  }, 6000);
  rvStatus(); rvBarWake();
}
rvStart();
