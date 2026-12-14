'use strict';
// ══════════════════════════════════════════════════════
// 71-devscr.js — 📱 기기 분리: 칵핏 모드의 시현창을 휴대폰 · 태블릿(카메라가 있는 기기)에 띄운다
//   쓰는 법: 칵핏 모드 🪟 패널 → 📱 기기 분리 → 띄울 화면을 고르고 QR 을 휴대 기기 카메라로 찍는다 → remote.html 이 열린다
//   · 띄울 수 있는 화면 — 지금 기종에 있는 창만(rdScreens): PFD · FCP(PFD 아래 조작판) · CDU(+ Flight Plan) · MAP · 3D ·
//     UPPER · LOWER · SYSTEM · CONTROL · Vendor · ATC · 기종 전용 창(CN-235 CENTER · GLARE …). 기기에서 ▤ 로 바꿔 볼 수 있다
//   · 기기에서 누르면(버튼 · 노브 끌기 · 슬라이더 · 길게 누르기 · 입력칸 · 고르기) PC 의 진짜 화면에 그대로 전한다 — 계산은 모두 PC 가 한다
//     (기기는 보이고 전하기만 — 앱을 통째로 돌리지 않으니 가볍고, 시작 비밀번호도 묻지 않는다: 열쇠를 가진 기기만 보인다)
//   · 보내는 것: 화면 HTML — 바뀔 때만 · 앞 장과 다른 가운데 조각만 · gzip / 캔버스(PFD · 지도 · 3D)는 그림(webp)으로 —
//     길이 넓으면 자주 · 크게, 인터넷 중계면 드물게 · 작게 / 기종 전용 꾸밈(CSS)은 처음 한 번(기본 꾸밈은 기기가 js/00-style*.js 에서)
//     기기에서 누른 뒤 뜬 대화창(묻기 · 확인)과 알림도 기기에 띄운다(대화창 답은 기기에서)
//   · CDU 묶음 — CDU 와 Flight Plan(PROC)은 같은 자리를 번갈아 쓰는 두 화면이다. PC 에 그 묶음이 보이면 기기는 PC 를 따라가고
//     (PC 가 Flight Plan 을 열면 기기도), 보이지 않으면 기기에서 누른 FPL · PROC · BACK 은 기기 쪽만 넘긴다(07a-panels.js 걸이 'cduGo')
//   · 길(00-link.js rdBus): 같은 PC 의 다른 창 → BroadcastChannel · 같은 Wi-Fi → WebRTC 직접 · 그 밖 → 인터넷 중계(MQTT)
//     모두 방 열쇠로 암호화 — 열쇠는 QR 주소의 # 뒤에만 있다(서버로 가지 않는다). 🔑 새 열쇠로 모두 끊는다
//   · PC 에서 그 창을 닫아도 기기는 계속 본다 — 보는 기기가 있으면 그 창을 보이지 않는 '보관 자리'에 기기 화면 비율로 펼쳐 둔다
//     (노브 · 슬라이더가 자리 · 크기를 재므로 펼쳐 있어야 한다 · 07a-panels.js applyPanels 의 걸이 'panelHost')
//   · PC 를 다시 열어도 같은 방으로 이어 간다(기기는 주소 그대로 다시 붙는다) — ⏹ 끝내기 전까지
// ══════════════════════════════════════════════════════
const RD_VIA = { bc: '같은 PC', dc: '직접(Wi-Fi)', mq: '인터넷 중계' };
const RD_CDU = { cdu: ['cdu-wrap', 'cdu-scaler'], plan: ['fp-wrap', 'fp-scaler'] };   // CDU 묶음 — 같은 자리를 번갈아 쓰는 두 판(354×567)
const RD_PG = { plan: 'Flight Plan', chart: '차트' };   // CDU 묶음의 판 이름 — chart: CDU 창 위에 얹힌 차트(#pdfViewerOverlay · 11b-charts-pdf.js)
const RD_IMG = { bc: [10, 1.2e6, 400e3], dc: [8, 0.8e6, 160e3], mq: [0.5, 0.15e6, 40e3] };   // 길마다 캔버스 그림 — 초당 장 수 · 한 장 픽셀 수 · 바이트 상한
const RD_EV = new Set(['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click', 'dblclick', 'wheel', 'zoom']);   // zoom — 기기의 두 손가락(차트 확대 · 옮기기)
const rd = {
  room: null, key: null, bus: null, ctl: true,        // ctl — 기기에서 조작을 받는다(끄면 보기만)
  viewers: new Map(),                                 // 기기 id → { id, name, s, t, bcT, via, dc, pc, pcTry, pcT, pcBad, joined, vw, vh, ch, cssT }
  S: new Map(),                                       // 화면 → 보내는 상태(_rdSt)
  ptr: new Map(),                                     // 기기 id → { t(누른 요소), noMouse }
  park: new Map(), parkSig: '', pick: '',  // 보관 자리(그릇 이름 → [w, h]) · 창에서 고른 화면(QR)
  inEv: null, evV: '', evT: 0,                        // 기기 누름을 PC 에 전하는 중 · 마지막으로 누른 기기 · 때
  css: null, cssT: 0, dlg: null, dlgN: 0, toastSeen: new WeakSet(), L: '', kT: 0,
  errs: [],                                           // 기기 화면에서 난 오류(remote-view.js rvErr) — 📱 창 · 🩺 진단 기록
  t0: 0, pair: null,                                  // 방을 연 때(중계 안내) · 인터넷 없이 잇기(QR 두 번 — rdPairStart)
};

// ── 띄울 수 있는 화면 — 지금 기종에 있는 창만([이름, 표시]) ──
function _rdFcpOk() {
  const f = document.getElementById('fcp-simple'), bar = f && f.closest('.ctrl-bar');
  if (!f || !bar || !acScrOk('pfd')) return false;
  return getComputedStyle(f).display !== 'none' && getComputedStyle(bar).display !== 'none';
}
function rdScreens() {
  const W = panelWrapIds(), out = [], seen = new Set(), tab = {};
  const add = (k, name) => { if (!seen.has(k)) { seen.add(k); out.push([k, name]); } };
  document.querySelectorAll('.page-tab[data-sel]').forEach(b => { const k = b.dataset.sel; if (!tab[k]) { const t = (b.textContent || '').trim(); if (t) tab[k] = t.slice(0, 16); } });
  if (acScrOk('pfd')) add('pfd', tab.pfd || 'PFD');
  if (_rdFcpOk()) add('fcp', 'FCP');
  if (acScrOk('cdu') && document.getElementById('cdu-wrap')) add('cdu', 'CDU');
  for (const k of Object.keys(tab)) if (k !== 'plan' && W[k] && acScrOk(k) && document.getElementById(W[k])) add(k, tab[k]);
  if (acScrOk('m3d') && document.getElementById('map3d-wrap')) add('m3d', tab.m3d || '3D');
  return out;
}
function _rdName(s) { const r = rdScreens().find(x => x[0] === s); return r ? r[1] : String(s || '').toUpperCase(); }
// 화면의 꼴 — board: 크기가 정해진 판(CDU 묶음) · wrap: 창 그릇 통째로 · flow: 기기 폭에 맞춰 다시 늘어놓는 조각(FCP)
function _rdDef(s, pg) {
  if (s === 'cdu' && pg === 'chart') return { kind: 'wrap', wk: 'cdu', root: 'pdfViewerOverlay' };   // 차트는 CDU 창을 통째로 덮는다(크기는 PC 의 CDU 창)
  if (s === 'cdu') { const k = pg === 'plan' ? 'plan' : 'cdu'; return { kind: 'board', wk: k, root: RD_CDU[k][1], w: 354, h: 567 }; }
  if (s === 'fcp') return { kind: 'flow', wk: 'pfd', root: 'fcp-simple' };
  const id = panelWrapIds()[s];
  return id ? { kind: 'wrap', wk: s, root: id } : null;
}
function _rdSt(s) {
  let st = rd.S.get(s);
  if (!st) {
    st = { s, pg: 'cdu', n: 0, html: '', meta: '', dirty: true, needFull: true, fullT: 0, sentT: 0, mo: null, root: null, onScroll: null,
      scrollers: new Set(), img: { t: 0, busy: false, sig: '', n: 0, sigT: 0 }, w: 0, h: 0 };
    rd.S.set(s, st);
    if (s === 'cdu') _rdCduFollow(st);
  }
  return st;
}

// ── 방 열기 · 끝내기 ──
function rdStart() {
  if (rd.bus) return rd;
  const S = lsJson('rdSess', null);
  if (S && S.room && S.key) { rd.room = S.room; rd.key = S.key; rd.ctl = S.ctl !== false; rd.pick = S.pick || ''; }
  else { rd.room = 'r' + rdId(); rd.key = rtcNewKey(); _rdSave(); }
  rd.bus = rdBus(rd.room, rd.key, 'h', _rdRx); rd.t0 = Date.now();
  frameOn('rdscr', _rdTick, 10);
  frameOn('rdhb', _rdBeat, 1);
  _rdUi();
  return rd;
}
function _rdSave() { lsSetJson('rdSess', { room: rd.room, key: rd.key, ctl: rd.ctl, pick: rd.pick }); }
function rdStop() {
  _rdPairStop();
  if (rd.bus) { const b = rd.bus; b.send({ t: 'end' }); setTimeout(() => b.close(), 400); }
  for (const v of rd.viewers.values()) _rdPcDrop(v);
  rd.bus = null; rd.room = rd.key = null; rd.viewers.clear(); rd.ptr.clear();
  frameOff('rdscr'); frameOff('rdhb');
  for (const st of rd.S.values()) _rdUnwatch(st);
  rd.S.clear(); rd.css = null; rd.dlg = null;
  _rdGlDrop();
  lsDel('rdSess');
  _rdParkSync();
  _rdUi();
}
// 🔑 새 열쇠 — 지금 붙은 기기를 모두 끊고 새 QR 을 만든다(QR 사진이 남에게 갔을 때)
function rdRekey() {
  const pick = rd.pick;
  rdStop();
  rdStart();
  rd.pick = pick; _rdSave(); _rdUi();
  uiToast('🔑 새 열쇠로 바꿨습니다 — 붙어 있던 기기는 끊겼습니다. 새 QR 을 찍으세요', 'ok', 3500);
}
function _rdPick() {
  const L = rdScreens();
  if (L.some(x => x[0] === rd.pick)) return rd.pick;
  return (L.find(x => x[0] === 'cdu') || L[0] || ['pfd'])[0];
}
// 이 PC 의 새 창(두 번째 모니터) — 기기 분리(중계로 복제)가 아니라 ⧉ POP UP 으로(단순화 6): 진짜 화면을 그 창으로 옮겨
//   중계 · 복제 없이 그림 · 누름이 그대로다. ⧉ 로 띄울 수 없는 화면(FCP · 기종 전용 창)은 창 위 ⧉ POP UP 을 알려 준다
function rdPcWin(k) {
  if (popoutHas('scr-' + k)) return popoutFocus('scr-' + k);   // 이미 떠 있으면 그 창을 앞으로(⧉ 는 한 번 더 누르면 되돌린다)
  if (popoutScreen(k)) return true;
  uiToast(`🖥 이 PC 의 새 창에는 그 화면이 든 창 위 ⧉ POP UP 을 누르세요 — ${_rdName(k)}`, 'warn', 4500);
  return false;
}
function rdUrl(s) {
  if (!rd.room) return '';
  const u = new URL('remote.html', location.href);
  u.search = ''; u.hash = `r=${rd.room}&k=${rd.key}&s=${s || _rdPick()}`;
  const rl = rtcRelayGet(); if (rl) u.hash += '&m=' + encodeURIComponent(rl);   // 예비 중계를 함께(28 — 기기도 같은 중계에 붙어야 서로 들린다)
  return u.href;
}

// ── 받기 ──
function _rdRx(m, via, dc) {
  if (!m || typeof m.v !== 'string' || m.v.length > 40) return;
  const now = Date.now();
  let v = rd.viewers.get(m.v);
  if (m.t === 'bye') { if (v) _rdDrop(v); return; }
  if (!v) {
    if (m.t !== 'hi') { if (m.t === 'e' || m.t === 'v') rd.bus.send({ t: 'who', to: m.v }); return; }   // 모르는 기기(PC 를 다시 열었다) — 인사부터 다시
    if (rd.viewers.size >= 8) return;   // 한 방에 여덟 대까지
    v = { id: m.v, name: '', s: '', t: now, bcT: 0, via, dc: null, pc: null, pcTry: 0, pcT: 0, pcBad: 0, joined: now, vw: 0, vh: 0, ch: '', cssT: 0 };
    rd.viewers.set(m.v, v);
    uiToast(`📱 ${String(m.n || '기기').slice(0, 24)} 이(가) ${_rdName(String(m.s || ''))} 화면을 봅니다`, 'ok', 2500);
  }
  v.t = now; v.via = via;
  if (via === 'bc') v.bcT = now;
  if (m.t === 'hi') {
    v.name = String(m.n || '기기').slice(0, 24);
    const s = /^[\w-]{1,16}$/.test(m.s || '') ? m.s : 'cdu';
    const vw = clamp(+m.vw || 0, 0, 8000) | 0, vh = clamp(+m.vh || 0, 0, 8000) | 0;
    const moved = s !== v.s || Math.abs(vw - v.vw) > 40 || Math.abs(vh - v.vh) > 40;
    if (s !== v.s) { v.s = s; _rdSt(s).needFull = true; _rdSendTo([v], _rdK()); }   // 새 기기 · 화면을 바꾼 기기에는 화면 목록부터
    v.vw = vw; v.vh = vh; v.ch = String(m.ch || '');
    if (m.gz === false) rd.bus.gz = false;   // 풀 줄 모르는 기기가 있으면 압축하지 않는다
    if (m.need) { _rdSt(s).needFull = true; _rdSt(s).img.sig = ''; }
    if (moved) _rdParkSync();
    _rdCssFor(v);
    // QR 두 번으로 이은 통로로 온 인사 — 그 통로를 이 기기 것으로(중계로 새 통로를 걸지 않는다)
    if (via === 'dc' && dc && rd.pair && rd.pair.dc === dc && !v.pc) { v.pc = rd.pair.P; v.dc = dc; rd.pair.v = v.id; rd.pair = null; _rdUi(); }
    _rdPcWant(v);
  } else if (m.t === 'need') { const st = v.s && _rdSt(v.s); if (st) { st.needFull = true; st.img.sig = ''; } }
  else if (m.t === 'e') { if (rd.ctl) _rdEvent(v, m); }
  else if (m.t === 'v') { if (rd.ctl) _rdValue(v, m); }
  else if (m.t === 'sc') { if (rd.ctl) _rdScrollTo(v, m); }
  else if (m.t === 'dlgb') { if (rd.ctl) _rdDlgAnswer(v, m); }
  else if (m.t === 'rtc') { if (v.pc) v.pc.take(m); }
  else if (m.t === 'err') _rdErr(v, m);
  _rdUiList();
}
// 기기 화면의 오류(remote.html — 휴대폰 · 태블릿 · 이 PC 새 창) — 🩺 진단 기록에 남기고 📱 창 '기기 오류'에 모아 보인다
function _rdErr(v, m) {
  const o = { t: Date.now(), dev: v.name || '기기', s: String(m.s || v.s || ''), msg: String(m.msg || '오류').slice(0, 300), at: String(m.at || '').slice(0, 80) };
  if (rd.errs.some(e => e.dev === o.dev && e.msg === o.msg && e.at === o.at)) return;
  rd.errs.push(o); if (rd.errs.length > 40) rd.errs.shift();
  diagErrAdd({ t: o.t, msg: `📱 ${o.dev}(${_rdName(o.s)}): ${o.msg}`, at: o.at ? 'remote ' + o.at : 'remote' }, 'dev');
  _rdUiErrs();
}
function _rdUiErrs() {
  const E = document.querySelector('#rd-wrap .rd-errs'); if (!E) return;
  const n = rd.errs.length;
  if (E.dataset.n === String(n)) return;
  E.dataset.n = String(n); E.hidden = !n;
  const t = d => new Date(d).toTimeString().slice(0, 8);
  E.innerHTML = n ? `<details><summary>⚠ 기기 오류 ${n}건 — 눌러 보기(🩺 진단 기록에도 남았다)</summary>${rd.errs.slice().reverse().map(e =>
    `<div class="rd-err">${t(e.t)} · 📱 ${escHtml(e.dev)} · ${escHtml(_rdName(e.s))} — ${escHtml(e.msg)}${e.at ? ' <i>' + escHtml(e.at) + '</i>' : ''}</div>`).join('')}</details>` : '';
}
function _rdDrop(v) {
  _rdPcDrop(v);
  rd.viewers.delete(v.id); rd.ptr.delete(v.id);
  _rdParkSync(); _rdUiList();
}

// ── 보내기 — 그 화면을 보는 기기에게만 · 모두 가까운 길(같은 PC · 직접)로 닿으면 인터넷 중계로는 보내지 않는다 ──
function _rdNear(v, now) { return (v.dc && v.dc.readyState === 'open') || now - v.bcT < 7000; }
function _rdWho(s) { const out = []; for (const v of rd.viewers.values()) if (!s || v.s === s) out.push(v); return out; }
function _rdSendTo(list, m, lossy) {
  if (!rd.bus || !list.length) return;
  const now = Date.now(), dcs = [];
  let mq = false;
  for (const v of list) { if (v.dc && v.dc.readyState === 'open') dcs.push(v.dc); if (!_rdNear(v, now)) mq = true; }
  rd.bus.send(m, { dcs, mq, lossy: !!lossy });
}
function _rdSendAll(m) { _rdSendTo(_rdWho(''), m); }
// 그 화면을 보는 기기들이 받는 가장 좁은 길 — 그림의 빠르기 · 크기를 정한다
function _rdRoute(list) {
  const now = Date.now();
  if (list.some(v => !_rdNear(v, now))) return 'mq';
  return list.some(v => now - v.bcT < 7000) ? 'bc' : 'dc';
}

// ── 화면 지켜보기 — 바뀌면 다음 박자에 보낸다 ──
function _rdWatch(st) {
  const def = _rdDef(st.s, st.pg), root = def && document.getElementById(def.root);
  if (st.root === root && (!root || root.isConnected)) return root;
  _rdUnwatch(st);
  if (!root) return null;
  st.root = root; st.dirty = true; st.needFull = true; st.img.sig = '';
  st.mo = new MutationObserver(() => { st.dirty = true; });
  st.mo.observe(root, { subtree: true, childList: true, attributes: true, characterData: true });
  st.onScroll = e => { if (e.target && e.target !== document) { st.scrollers.add(e.target); st.dirty = true; } };
  root.addEventListener('scroll', st.onScroll, true);
  return root;
}
function _rdUnwatch(st) {
  try { if (st.mo) st.mo.disconnect(); } catch (e) { _swallow(e); }
  try { if (st.root && st.onScroll) st.root.removeEventListener('scroll', st.onScroll, true); } catch (e) { _swallow(e); }
  st.mo = null; st.root = null; st.scrollers.clear();
}
function _rdPathOf(root, el) {
  const p = [];
  for (let n = el; n && n !== root; n = n.parentElement) { const up = n.parentElement; if (!up) return null; p.push(Array.prototype.indexOf.call(up.children, n)); }
  return p.reverse();
}
function _rdAt(root, p) {
  let t = root;
  if (!Array.isArray(p) || p.length > 80) return null;
  for (const i of p) { t = t.children[i | 0]; if (!t) return null; }
  return t;
}
// 기기가 누른 요소의 표(remote-view.js rvSig — 이름 · id · 뿌리 안의 가장 가까운 data-act · data-arg)
function _rdSig(root, el) {
  let a = null;
  for (let n = el; n && n !== root && !a; n = n.parentElement) if (n.dataset && n.dataset.act) a = n;
  return [el.tagName, el.id || '', a ? a.dataset.act : '', a ? a.dataset.arg || '' : ''];
}
// 기기가 누른 자리의 PC 요소 — 표가 같으면 그대로 · 다르면(기기 화면이 한 장 늦었다) 같은 표의 요소가 뿌리 안에 하나뿐일 때만 그것(자리만 옮겨 갔다)
//   그것도 없으면 null — 엉뚱한 단추를 누르지 않고 버린다. 표가 없는(옛) 기기는 자리대로
function _rdTarget(root, p, k) {
  const t = _rdAt(root, p);
  if (!Array.isArray(k) || k.length !== 4) return t;
  const same = e => _rdSig(root, e).every((x, i) => x === String(k[i]));
  if (t && same(t)) return t;
  let c = [];
  if (k[1]) { const e = root.id === String(k[1]) ? root : root.querySelector('#' + CSS.escape(String(k[1]))); if (e && same(e)) c = [e]; }
  else if (k[2]) c = [...root.querySelectorAll('[data-act]')].filter(e => e.dataset.act === String(k[2]) && (e.dataset.arg || '') === String(k[3]));
  return c.length === 1 ? c[0] : null;
}
function _rdScroll(st, root) {
  const out = [];
  for (const el of st.scrollers) {
    if (!root.contains(el)) { st.scrollers.delete(el); continue; }
    if (el.scrollTop || el.scrollLeft) { const p = _rdPathOf(root, el); if (p) out.push([p, Math.round(el.scrollTop), Math.round(el.scrollLeft)]); }
  }
  return out;
}
// 입력칸 · 고르기의 값(HTML 에는 처음 값만 있다) — 비밀번호 칸은 보내지 않는다
function _rdForms(root) {
  const out = [];
  const els = root.querySelectorAll('input, select, textarea');
  for (let i = 0; i < els.length && out.length < 200; i++) {
    const e = els[i], ty = (e.type || '').toLowerCase();
    if (ty === 'password' || ty === 'file' || ty === 'hidden') continue;
    const p = _rdPathOf(root, e); if (!p) continue;
    out.push([p, ty === 'checkbox' || ty === 'radio' ? '' : String(e.value).slice(0, 2000), !!e.checked]);
  }
  return out;
}
// 조상 그릇의 이름표(꾸밈 규칙이 '#app #left-panel .x' 처럼 조상을 보는 것) — 기기는 자리를 차지하지 않는 그릇(display: contents)으로 다시 세운다
function _rdAnc(root) {
  const out = [];
  for (let n = root.parentElement; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
    if (n.id === 'rd-park' || n.classList.contains('rd-slot')) continue;
    const vars = (n.getAttribute('style') || '').match(/--[\w-]+\s*:[^;]+/g);
    out.push([n.tagName.toLowerCase(), n.id || '', String(n.className && n.className.baseVal != null ? n.className.baseVal : n.className || '').replace(/\bpage-hidden\b/g, '').trim(), vars ? vars.join(';') : '']);
  }
  return out;
}
// 앞 장 a → 새 장 b: 같은 앞 · 뒤 길이와 가운데 조각(시계 한 칸이 바뀌면 몇 글자만 간다)
function rdDiff(a, b) {
  const n = Math.min(a.length, b.length);
  let i = 0; while (i < n && a.charCodeAt(i) === b.charCodeAt(i)) i++;
  let j = 0; while (j < n - i && a.charCodeAt(a.length - 1 - j) === b.charCodeAt(b.length - 1 - j)) j++;
  return { a: i, b: j, d: b.slice(i, b.length - j) };
}
function _rdHtml(root) {
  let h = root.innerHTML;
  if (h.indexOf('password') >= 0) h = h.replace(/<input\b[^>]*>/gi, tag => /type\s*=\s*["']?password/i.test(tag) ? tag.replace(/\svalue\s*=\s*("[^"]*"|'[^']*'|[^\s>]*)/i, '') : tag);
  return h;
}
function _rdFrame(st, list) {
  const root = _rdWatch(st); if (!root) return;
  const now = performance.now();
  const relay = list.some(v => !_rdNear(v, Date.now()));
  if (relay && now - st.sentT < 250 && !st.needFull) return;   // 인터넷 중계로 보는 기기가 있으면 초당 네 장까지
  const full = st.needFull || !st.html || now - st.fullT > 15000;   // 15초마다 한 장 통째로(잃은 조각을 메운다)
  const anc = _rdAnc(root), H = document.documentElement;
  const ak = JSON.stringify([anc, H.className, document.body.className]);   // 그릇을 옮기면(Cockpit Mode 의 CDU 칸 · 팝아웃) 뿌리 안은 그대로라 조상만 바뀐다 · 야간 조명 등 문서 꾸밈 이름도
  if (!full && !st.dirty && ak === st.ak) return;
  st.dirty = false; st.ak = ak;
  const def = _rdDef(st.s, st.pg);
  if (def.kind === 'board') { st.w = def.w; st.h = def.h; }
  else { const w = root.offsetWidth, h = root.offsetHeight; if (w > 0 && h > 0) { st.w = w; st.h = h; } }
  let rs = root.getAttribute('style') || '';
  if (def.kind === 'board') rs = rs.replace(/(^|;)\s*transform\s*:[^;]*/gi, '$1');
  const g = { kind: def.kind, pg: st.pg, tag: root.tagName.toLowerCase(), id: root.id, c: String(root.className || '').replace(/\bpage-hidden\b/g, '').trim(), rs, w: st.w || 360, h: st.h || 480, anc };
  const html = _rdHtml(root);
  const metaA = { cls: [H.className, H.getAttribute('style') || '', document.body.className], g, sc: _rdScroll(st, root), fv: _rdForms(root) };
  const meta = JSON.stringify(metaA);
  if (!full && html === st.html && meta === st.meta) return;
  const m = { t: 'f', s: st.s, pg: st.pg, n: ++st.n, ch: rd.css ? rd.css.h : '' };
  if (full) { m.full = 1; m.html = html; Object.assign(m, metaA); st.fullT = now; st.needFull = false; }
  else {
    const d = rdDiff(st.html, html); m.a = d.a; m.b = d.b; m.d = d.d;
    if (meta !== st.meta) Object.assign(m, metaA);
  }
  st.html = html; st.meta = meta; st.sentT = now;
  _rdSendTo(list, m);
}
function _rdTick() {
  if (!rd.bus || !rd.viewers.size) return;
  const by = new Map();
  for (const v of rd.viewers.values()) { if (!v.s) continue; if (!by.has(v.s)) by.set(v.s, []); by.get(v.s).push(v); }
  for (const [s, list] of by) {
    const st = _rdSt(s);
    if (s === 'cdu') _rdCduFollow(st);
    if (s === 'fcp') { try { fcpsSync(); } catch (e) { _swallow(e); } }   // FCP 값 칸(PFD 가 보이지 않아도 기기는 본다)
    _rdFrame(st, list);
    _rdImgTick(st, list);
  }
  _rdDlgScan(); _rdToastScan();
}
// 1초마다 — 조용한 기기 거두기 · 살아 있다는 글(화면 목록 · 번호) · 직접 통로 다시 걸기 · 꾸밈 다시 재기
function _rdBeat() {
  if (!rd.bus) return;
  const now = Date.now();
  for (const v of [...rd.viewers.values()]) if (now - v.t > 9000) _rdDrop(v);
  for (const v of rd.viewers.values()) _rdPcWant(v);
  if (rd.viewers.size && (!rd.css || now - rd.cssT > 5000)) _rdCssMake();
  const L = JSON.stringify(rdScreens());
  if (rd.viewers.size && (now - rd.kT > 2000 || L !== rd.L)) { rd.L = L; rd.kT = now; _rdSendAll(_rdK()); }   // 그림이 자주 가도 2초마다(목록 · 번호 · 조작 허용)
  for (const st of rd.S.values()) if (st.root && !st.root.isConnected) _rdUnwatch(st);
  for (const v of rd.viewers.values()) _rdCssFor(v);
  _rdUiList();
}

// 살아 있다는 글 — 화면마다 마지막 번호(기기가 놓친 장을 안다) · 조작 허용 · 화면 목록 · 꾸밈 표
function _rdK() {
  const ns = {}; for (const [s, st] of rd.S) ns[s] = st.n;
  return { t: 'k', ns, ctl: rd.ctl, L: rdScreens(), ch: rd.css ? rd.css.h : '' };
}
// ── 꾸밈(CSS) — 기종 전용 꾸밈(appStyleAdd) · 늦게 읽은 라이브러리 꾸밈(지도 등) · 다른 <style> ──
function _rdHash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + s.length.toString(36); }
function _rdCssMake() {
  rd.cssT = Date.now();
  let css = '';
  const st = document.getElementById('app-style');
  if (st) {
    const s = st.textContent; let i = -1;
    for (const tag of _appStyleAc) { const j = s.indexOf('\n/* ' + tag + ' */\n'); if (j >= 0 && (i < 0 || j < i)) i = j; }
    if (i >= 0) css = s.slice(i);
  }
  document.querySelectorAll('style').forEach(e => { if (e.id !== 'app-style' && !e.closest('#rd-park, [id$="-wrap"]')) css += '\n' + e.textContent; });
  const links = [...document.querySelectorAll('link[rel~="stylesheet"]')].map(l => l.href).filter(h => /^https?:/.test(h)).slice(0, 20);
  const h = _rdHash(css + links.join('|'));
  if (!rd.css || rd.css.h !== h) rd.css = { h, css, links };
}
function _rdCssFor(v) {
  if (!rd.css) _rdCssMake();
  if (v.ch === rd.css.h || Date.now() - v.cssT < 4000) return;
  v.cssT = Date.now();
  _rdSendTo([v], { t: 'css', to: v.id, h: rd.css.h, css: rd.css.css, links: rd.css.links });
}

// ── CDU 묶음 — PC 에 CDU · Flight Plan 중 하나만 보이면 기기도 그것 · 둘 다 보이지 않으면 기기가 고른 것 ──
//   CDU 위에 차트가 얹혀 있으면 CDU 대신 차트(PC 와 같은 모습 — 기기에서 누른 것이 PC 의 가려진 CDU 로 가지 않게)
//   Cockpit Mode 의 CDU 칸(#cdu-ov — 겹친 칸 · 하부 콘솔 칸 · 팝아웃)에 든 그릇은 숨김 표지(page-hidden)가 있어도 보인다(00-style.js)
function _rdShown(el) {
  if (!el || el.closest('#rd-park')) return false;
  // 분할 화면 3D 조종석의 작은 CDU 칸(.ck-con — 보기만 · 15b-ckpit.js)은 PC 가 보이는 CDU 로 치지 않는다 — 기기에서 누른 FPL 이
  //   PC 의 CDU 창을 찾아 엉뚱한 창(3D 조종석 · MAP)을 Flight Plan 으로 바꿨다. Cockpit Mode 의 칸(#cdu-ov)은 PC 도 같이 넘긴다
  if (el.parentElement && el.parentElement.classList.contains('ck-con')) return false;
  if (el.classList.contains('page-hidden') && !(el.parentElement && el.parentElement.id === 'cdu-ov')) return false;
  return el.getClientRects().length > 0;
}
function _rdChartOn() { const o = document.getElementById('pdfViewerOverlay'); return !!o && !!o.parentElement && o.parentElement.id === 'cdu-wrap'; }
function _rdCduFollow(st) {
  const c = _rdShown(document.getElementById('cdu-wrap')), p = _rdShown(document.getElementById('fp-wrap'));
  let pg = p && !c ? 'plan' : c && !p ? 'cdu' : st.pg;
  const ch = _rdChartOn();
  if (pg === 'cdu' && ch) pg = 'chart'; else if (pg === 'chart' && !ch) pg = 'cdu';
  if (pg !== st.pg) { st.pg = pg; _rdWatch(st); _rdParkSync(); }
}
// 기기에서 누른 FPL · PROC · BACK · HOME — 기기가 고른 판을 적어 두고, PC 에 CDU 묶음이 보이면 PC 도 바꾼다(기기는 PC 를 따른다)
//   PC 에 보이지 않으면 기기 쪽만 넘긴다(PC 창 배치는 그대로)
appHook('cduGo', (done, sel) => {
  if (done || !rd.inEv || rd.inEv.s !== 'cdu') return done;
  const pc = _rdShown(document.getElementById('cdu-wrap')) || _rdShown(document.getElementById('fp-wrap'));
  const st = _rdSt('cdu');
  st.pg = sel === 'plan' ? 'plan' : _rdChartOn() ? 'chart' : 'cdu';   // PC 에 둘 다 보이면(창 둘에 하나씩) 이것을 보인다
  if (pc) { setTimeout(_rdParkSync, 0); return false; }   // 보관 자리는 PC 가 바꾼 뒤에
  _rdParkSync(); _rdWatch(st);
  return true;
});

// ── 기기에서 온 누름 → PC 의 진짜 화면 같은 요소 · 같은 자리(기기 좌표는 누른 요소 안의 비율 fx · fy) ──
//   누른 요소를 기억해 두고 끌기 · 떼기는 그 요소로 보낸다(포인터 잡기 흉내 — 노브 · 슬라이더가 제 요소에서 받는다)
//   브라우저처럼 포인터 다음에 마우스 글(mousedown · mousemove · mouseup)도 보낸다 — 지도는 마우스 글로 끌린다(누름을 막으면 보내지 않는다)
function _rdRootOf(v, m) {
  if (!v.s || m.s !== v.s) return null;
  const st = _rdSt(v.s);
  if (m.pg && m.pg !== st.pg) { st.needFull = true; return null; }   // 기기가 다른 판을 보고 누른 것 — 새 판을 보낸다
  return _rdWatch(st);
}
function _rdXY(t, root, m) {
  let r = t.getBoundingClientRect();
  if (!(r.width > 0 && r.height > 0)) r = root.getBoundingClientRect();
  return [r.left + clamp(+m.fx || 0, -20, 20) * r.width, r.top + clamp(+m.fy || 0, -20, 20) * r.height];
}
function _rdRun(v, fn) {
  rd.inEv = v; rd.evV = v.id; rd.evT = Date.now();
  try { fn(); } catch (e) { _swallow(e); } finally { rd.inEv = null; }
  const st = rd.S.get(v.s); if (st) st.dirty = true;
}
function _rdEvent(v, m) {
  const ty = m.ty; if (!RD_EV.has(ty)) return;
  const root = _rdRootOf(v, m); if (!root) return;
  const P = rd.ptr.get(v.id) || {}; rd.ptr.set(v.id, P);
  let t;
  if (ty === 'pointerdown' || ty === 'wheel' || ty === 'dblclick' || ty === 'zoom') {
    t = _rdTarget(root, m.p, m.k);
    if (ty === 'pointerdown') P.skip = !t;   // 버린 누름의 끌기 · 떼기 · click 도 버린다(다음 누름까지)
    if (!t) { _rdSt(v.s).needFull = true; return; }   // 기기 화면이 늦었다 — 새로 한 장 통째로
  } else {
    if (P.skip) return;
    t = (P.t && P.t.isConnected) ? P.t : _rdAt(root, m.p);   // 누른 뒤 화면을 다시 그렸으면 같은 자리 요소
  }
  if (!t) return;
  if (ty === 'zoom') { _rdZoom(v, t, m); return; }
  if (ty === 'pointerdown') { P.t = t; P.noMouse = false; }
  const [x, y] = _rdXY(ty === 'pointerdown' || ty === 'wheel' || ty === 'dblclick' ? t : (P.t || t), root, m);
  const btn = ty === 'pointerdown' || ty === 'pointermove' ? 1 : 0;
  const base = { bubbles: true, cancelable: true, composed: true, view: window, clientX: x, clientY: y, screenX: x, screenY: y, button: 0, buttons: btn, detail: ty === 'click' ? 1 : ty === 'dblclick' ? 2 : 0 };
  _rdRun(v, () => {
    if (ty === 'wheel') { t.dispatchEvent(new WheelEvent('wheel', { ...base, deltaX: clamp(+m.dx || 0, -2000, 2000), deltaY: clamp(+m.dy || 0, -2000, 2000), deltaMode: 0 })); return; }
    if (ty === 'click' || ty === 'dblclick') { t.dispatchEvent(new MouseEvent(ty, base)); if (ty === 'click') P.t = null; return; }
    const pe = new PointerEvent(ty, { ...base, pointerId: 1, pointerType: 'mouse', isPrimary: true, pressure: btn ? 0.5 : 0 });
    t.dispatchEvent(pe);
    if (ty === 'pointerdown' && pe.defaultPrevented) P.noMouse = true;
    const mo = { pointerdown: 'mousedown', pointermove: 'mousemove', pointerup: 'mouseup' }[ty];
    if (mo && !P.noMouse) t.dispatchEvent(new MouseEvent(mo, base));
    if (ty === 'pointerup' || ty === 'pointercancel') {
      // 흉내 낸 누름이 잡아 둔 포인터를 놓는다(진짜 마우스가 그 요소에 묶이지 않게)
      for (let n = P.t; n; n = n.parentElement) { try { if (n.hasPointerCapture && n.hasPointerCapture(1)) n.releasePointerCapture(1); } catch (e) { _swallow(e); } }
      if (ty === 'pointercancel') P.t = null;
    }
  });
}
// 기기의 두 손가락 — 차트(11b-charts-pdf.js)를 그 자리에서 확대 · 옮긴다(PC 가 선명하게 다시 그린 그림이 기기로 간다)
//   z — 앞 글 뒤로 바뀐 배율 · fx fy — 두 손가락 가운데(차트 칸 안 비율) · dx dy — 함께 끈 만큼(칸 크기 비율)
function _rdZoom(v, t, m) {
  const area = t.closest && t.closest('#pdfViewArea'); if (!area) return;
  const r = area.getBoundingClientRect(); if (!r.width || !r.height) return;
  const z = clamp(+m.z || 1, 0.25, 4), fx = clamp(+m.fx || 0.5, 0, 1), fy = clamp(+m.fy || 0.5, 0, 1);
  _rdRun(v, () => {
    _pdfTx += clamp(+m.dx || 0, -2, 2) * r.width; _pdfTy += clamp(+m.dy || 0, -2, 2) * r.height;
    _pdfZoomAt(clamp(_pdfScale * z, _PDF_ZOOM_MIN, _PDF_ZOOM_MAX), fx * r.width, fy * r.height);
  });
}
// 입력칸 · 고르기 · 확인칸 — 기기에서 바꾼 값을 PC 의 같은 칸에 넣고 input · change(Enter 면 키까지)를 보낸다
function _rdValue(v, m) {
  const root = _rdRootOf(v, m); if (!root) return;
  const el = _rdAt(root, m.p); if (!el || !/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return;
  const ty = (el.type || '').toLowerCase(); if (ty === 'file' || ty === 'hidden') return;
  _rdRun(v, () => {
    if (ty === 'checkbox' || ty === 'radio') el.checked = !!m.c; else el.value = String(m.val == null ? '' : m.val).slice(0, 2000);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    if (m.ev === 'change' || m.ev === 'enter') el.dispatchEvent(new Event('change', { bubbles: true }));
    if (m.ev === 'enter') ['keydown', 'keyup'].forEach(k => el.dispatchEvent(new KeyboardEvent(k, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true })));
  });
}
function _rdScrollTo(v, m) {
  const root = _rdRootOf(v, m), el = root && _rdAt(root, m.p); if (!el) return;
  el.scrollTop = +m.y || 0; el.scrollLeft = +m.x || 0;
  const st = rd.S.get(v.s); if (st) { st.scrollers.add(el); st.dirty = true; }
}

// ── 대화창(묻기 · 확인 — 00-ui.js uiPrompt 등) · 알림 — 기기에서 누른 뒤 5초 안에 뜬 것은 그 기기에도 ──
function _rdDlgScan() {
  const d = document.querySelector('.ui-dlg-back .ui-dlg');
  if (rd.dlg && rd.dlg.el !== d) { const v = rd.viewers.get(rd.dlg.to); if (v) _rdSendTo([v], { t: 'dlg', id: 0, to: v.id }); rd.dlg = null; }
  if (!d) return;
  if (!rd.dlg) {
    const v = rd.viewers.get(rd.evV);
    if (!v || Date.now() - rd.evT > 5000) return;   // PC 에서 연 대화창은 PC 에서 답한다
    rd.dlg = { el: d, id: ++rd.dlgN, to: v.id, t: 0 };
  }
  if (Date.now() - rd.dlg.t < 3000) return;   // 3초마다 다시(잃어도 메운다)
  rd.dlg.t = Date.now();
  const v = rd.viewers.get(rd.dlg.to); if (!v) return;
  const inp = d.querySelector('input.ui-dlg-in'), pw = !!inp && inp.type === 'password';
  _rdSendTo([v], { t: 'dlg', to: v.id, id: rd.dlg.id, msg: ((d.querySelector('.ui-dlg-msg') || {}).textContent || '').slice(0, 1500),
    btns: [...d.querySelectorAll('.ui-dlg-btns > *')].map(b => (b.textContent || '').trim().slice(0, 30)),
    inp: inp ? { pw, num: inp.inputMode === 'decimal', v: pw ? '' : String(inp.value).slice(0, 500) } : null });
}
function _rdDlgAnswer(v, m) {
  const D = rd.dlg; if (!D || D.id !== m.id || D.to !== v.id || !D.el.isConnected) return;
  const inp = D.el.querySelector('input.ui-dlg-in');
  const b = D.el.querySelectorAll('.ui-dlg-btns > *')[m.i | 0]; if (!b) return;
  _rdRun(v, () => { if (inp && m.val != null) inp.value = String(m.val).slice(0, 500); b.click(); });
}
function _rdToastScan() {
  const list = document.querySelectorAll('.ui-toast-wrap > .ui-toast');
  for (const t of list) {
    if (rd.toastSeen.has(t)) continue;
    rd.toastSeen.add(t);
    const v = rd.viewers.get(rd.evV);
    if (v && Date.now() - rd.evT < 4000 && !/^📱/.test(t.textContent || '')) _rdSendTo([v], { t: 'toast', to: v.id, txt: (t.textContent || '').slice(0, 300), kind: /\b(ok|warn|err)\b/.exec(t.className) ? /\b(ok|warn|err)\b/.exec(t.className)[1] : '' });
  }
}

// ── 캔버스 그림 — 화면 안의 보이는 캔버스를 한 장(아틀라스)에 모아 webp 로 · WebGL(3D · 지도)은 화면 흐름(captureStream)에서 ──
const _rdGl = new WeakMap(), _rdGlList = new Set();
function _rdIsGl(c) { return c.classList.contains('maplibregl-canvas') || c.hasAttribute('data-engine') || _rdGl.has(c); }
function _rdGlSrc(c) {
  let g = _rdGl.get(c);
  if (g && g.c.isConnected) return g.v.readyState >= 2 ? g.v : null;
  try {
    const st = c.captureStream(15), v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.srcObject = st;
    v.play().catch(_swallow);
    g = { c, v, st }; _rdGl.set(c, g); _rdGlList.add(g);
  } catch (e) { _swallow(e); return null; }
  return null;
}
function _rdGlDrop() { for (const g of _rdGlList) { try { g.st.getTracks().forEach(t => t.stop()); g.v.srcObject = null; } catch (e) { _swallow(e); } _rdGl.delete(g.c); } _rdGlList.clear(); }
let _rdSigCv = null;
function _rdImgTick(st, list) {
  const I = st.img, root = st.root;
  if (!root || I.busy) return;
  const mode = _rdRoute(list), [fps, budget, cap] = RD_IMG[mode], now = performance.now();
  if (now - I.t < 1000 / fps - 25) return;
  I.t = now;
  const cvs = [...root.querySelectorAll('canvas')].filter(c => c.width > 1 && c.height > 1 && c.getClientRects().length).slice(0, 12);
  if (!cvs.length) return;
  const items = [];
  for (const c of cvs) { const p = _rdPathOf(root, c); const src = _rdIsGl(c) ? _rdGlSrc(c) : c; if (p && src) items.push({ c, p, src }); }
  if (!items.length) return;
  // 바뀌었는지 — 캔버스마다 12×12 로 줄여 본다(5초마다는 그대로라도 한 장)
  if (!_rdSigCv) { _rdSigCv = document.createElement('canvas'); _rdSigCv.width = 12 * 12; _rdSigCv.height = 12; }
  const sg = _rdSigCv.getContext('2d', { willReadFrequently: true });
  sg.clearRect(0, 0, 144, 12);
  items.forEach((it, i) => { try { sg.drawImage(it.src, i * 12, 0, 12, 12); } catch (e) { _swallow(e); } });
  let sig = items.map(it => it.p.join('.') + ':' + it.c.width + 'x' + it.c.height).join('|') + '#';
  try { const d = sg.getImageData(0, 0, 144, 12).data; let h = 0; for (let i = 0; i < d.length; i++) h = (Math.imul(h, 31) + (d[i] >> 2)) | 0; sig += h; } catch (e) { _swallow(e); sig += now; }
  if (sig === I.sig && now - I.sigT < 5000) return;
  I.sig = sig; I.sigT = now;
  // 한 장에 늘어놓기(선반 쌓기) — 넓이가 예산을 넘으면 함께 줄인다
  let area = 0; for (const it of items) area += it.c.width * it.c.height;
  const q = Math.min(1, Math.sqrt(budget / area));
  for (const it of items) { it.w = Math.max(1, Math.round(it.c.width * q)); it.h = Math.max(1, Math.round(it.c.height * q)); }
  const W = Math.max(...items.map(it => it.w), Math.ceil(Math.sqrt(area * q * q) * 1.15));
  let x = 0, y = 0, rowH = 0;
  for (const it of [...items].sort((a, b) => b.h - a.h)) {
    if (x + it.w > W) { x = 0; y += rowH; rowH = 0; }
    it.x = x; it.y = y; x += it.w; rowH = Math.max(rowH, it.h);
  }
  const A = document.createElement('canvas'); A.width = W; A.height = y + rowH;
  const g = A.getContext('2d');
  for (const it of items) { try { g.drawImage(it.src, it.x, it.y, it.w, it.h); } catch (e) { _swallow(e); } }
  I.busy = true;
  const n = ++I.n, regions = items.map(it => [it.p, it.x, it.y, it.w, it.h]);
  const enc = qual => new Promise(ok => A.toBlob(ok, 'image/webp', qual));
  (async () => {
    let b = await enc(mode === 'mq' ? 0.5 : 0.72);
    if (b && b.size > cap && b.type === 'image/webp') b = await enc(0.3);
    if (!b || b.size > cap * 1.5 || !rd.bus) return;
    const u8 = new Uint8Array(await b.arrayBuffer());
    let bin = ''; for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    _rdSendTo(_rdWho(st.s), { t: 'img', s: st.s, pg: st.pg, n, w: A.width, h: A.height, ty: b.type, r: regions, b: btoa(bin) }, true);
  })().catch(_swallow).finally(() => { I.busy = false; });
}

// ── 직접 통로(같은 Wi-Fi) — 같은 PC 창이 아닌 기기에 PC 가 건다 · 안 되면 30초 뒤 다시(세 번까지) · 그동안은 중계로 ──
function _rdPcWant(v) {
  const now = Date.now();
  if (v.pc) {
    const s = v.pc.state();
    if (s === 'connected') { v.pcBad = 0; v.pcTry = 0; return; }   // 이어졌던 통로는 끊겨도 다시 세 번 건다(기기가 잠들었다 깨는 등)
    if (!v.pcBad) v.pcBad = now;
    if (s === 'failed' || s === 'closed' || now - v.pcBad > 20000) _rdPcDrop(v);   // 20초 동안 못 이으면 거두고 그동안은 중계로
    return;
  }
  if (v.pcTry >= 3 || now - v.bcT < 7000 || now - v.pcT < 30000) return;
  v.pcTry++; v.pcT = now; v.pcBad = 0;
  v.pc = rdPc(sig => rd.bus && rd.bus.send({ t: 'rtc', to: v.id, ...sig }, { dc: false }), dc => {
    v.dc = dc; rd.bus.dcAdd(dc);
    const st = v.s && rd.S.get(v.s); if (st) { st.needFull = true; st.img.sig = ''; }
    _rdUiList();
  }, true);
}
function _rdPcDrop(v) {
  if (v.pc) { try { v.pc.close(); } catch (e) { _swallow(e); } }
  v.pc = null; v.dc = null;
}

// ── 인터넷 없이 잇기(QR 두 번) ──
//   같은 Wi-Fi 라도 처음 서로를 찾는 신호(offer · answer)는 인터넷 중계로 오간다 — 중계에 닿지 않으면 QR 만 찍어서는 붙지 않는다.
//   그때는 신호를 QR 로 나른다: ① PC 의 QR(주소 # 뒤 o= — 방 열쇠로 싼 offer)을 기기가 찍고 ② 기기가 보이는 답 QR(SSRD1.)을
//   PC 카메라가 찍는다 → 같은 망 안의 주소로 직접 통로(STUN 없이 — 인터넷이 없으니 기다리기만 한다)
//   기기는 인터넷이 될 때 한 번 이 화면을 열고 ☀ → 📥 저장 해 두어야 인터넷 없이도 열린다(remote-view.js rvSave)
function rdOffline() { return !!rd.bus && !rd.bus.relayReady() && (navigator.onLine === false || Date.now() - rd.t0 > 6000); }
async function rdPairStart() {
  if (!rd.bus) rdStart();
  _rdPairStop();
  const R = rd.pair = { id: rdId().slice(0, 8), P: null, dc: null, url: '', msg: '', cam: false, camBad: false, took: false, v: '' };   // took — 답을 받았다
  R.P = rdPc(() => {}, dc => {
    if (rd.pair !== R && !R.v) return;
    R.dc = dc; if (rd.bus) rd.bus.dcAdd(dc);
    if (R.cam) { R.cam = false; qrScanStop(); }
    R.msg = '이어졌습니다 — 기기 화면을 보내는 중…';
    uiToast('📶 기기와 직접 이었습니다 — 인터넷 없이(같은 Wi-Fi)', 'ok', 3000);
    _rdUi();
  }, true, []);
  if (!R.P) { R.msg = '이 브라우저는 직접 잇기(WebRTC)를 하지 못합니다 — 휴대폰 핫스팟으로 인터넷을 이으세요'; _rdUi(); return; }
  _rdUi();
  const sdp = await R.P.whole();
  if (rd.pair !== R || !rd.bus) return;
  R.url = rdUrl() + '&o=' + await rtcPack(rd.key, { k: 'offer', p: R.id, ...rdSdpThin(sdp) }, false);
  _rdUi();
  _rdPairCam(R);
}
function _rdPairCam(R) {
  const host = document.querySelector('#rd-wrap .rd-cam');
  if (!host || rd.pair !== R || R.dc || R.cam || R.took || R.camBad) return;
  R.cam = true;
  qrScan(host, /^SSRD1\./).then(t => rdPairTake(t)).catch(e => {
    _swallow(e);
    if (rd.pair !== R) return;
    R.cam = false; R.camBad = true; R.msg = '이 PC 의 카메라를 열 수 없습니다 — 카메라가 있는 PC(노트북)에서 쓰거나, 휴대폰 핫스팟으로 인터넷을 이으세요'; _rdUi();
  });
}
// 기기의 답 QR — 카메라가 읽은 글(SSRD1. + 방 열쇠로 싼 answer)
async function rdPairTake(text) {
  const R = rd.pair; if (!R || !R.P || !rd.key || R.dc) return false;
  let m = null; try { m = await rtcUnpack(rd.key, String(text || '').replace(/^SSRD1\./, '')); } catch (e) { m = null; }
  const sdp = m && m.k === 'answer' && m.p === R.id ? rdSdpFat(m) : '';
  if (!sdp) {
    uiToast('이 QR 은 지금 PC 의 것이 아닙니다 — 기기에서 PC 의 새 QR 을 다시 찍으세요', 'warn', 3500);
    R.cam = false; _rdPairCam(R); return false;
  }
  if (R.cam) { R.cam = false; qrScanStop(); }
  R.took = true; R.msg = '기기와 잇는 중…'; _rdUi();
  await R.P.take({ k: 'answer', sdp });
  setTimeout(() => {
    if (rd.pair !== R || R.dc) return;
    R.msg = '⚠ 이어지지 않습니다 — 두 기기가 같은 Wi-Fi 인지, 그 Wi-Fi 가 기기끼리 막아 두지(손님망 · 공용망) 않았는지 보세요. 안 되면 휴대폰 핫스팟으로 이으세요';
    _rdUi();
  }, 15000);
  return true;
}
function _rdPairStop() {
  const R = rd.pair; if (!R) return;
  rd.pair = null;
  if (R.cam) { R.cam = false; qrScanStop(); }
  if (R.P && !R.v) R.P.close();
}

// ── 보관 자리 — 보는 기기가 있는데 PC 어디에도 그 창이 없으면 화면 밖에 펼쳐 둔다 ──
//   CDU 묶음은 제 크기(354×567 · 배율 1) · 다른 창은 기기 화면 비율(긴 쪽 1400 · 짧은 쪽 360 안팎)로 — 계기 · 콘솔이 기기 모양에 맞춰 늘어선다
function _rdSlotSize(wk, v) {
  const chart = wk === 'cdu' && v && v.s === 'cdu' && _rdSt('cdu').pg === 'chart';   // 차트는 기기 화면 비율로 넓게(글씨가 작다)
  if ((wk === 'cdu' && !chart) || wk === 'plan') return [354, 567];
  let w = v && v.vw > 50 ? v.vw : 800, h = v && v.vh > 50 ? v.vh : 1000;
  if (v && v.s === 'fcp') { w = 800; h = 1000; }
  const up = Math.max(1, 360 / Math.min(w, h)), dn = Math.min(1, 1400 / Math.max(w, h)), f = up > 1 ? up : dn;
  return [Math.round(w * f), Math.round(h * f)];
}
function rdPark() {
  let p = document.getElementById('rd-park');
  if (!p) { p = document.createElement('div'); p.id = 'rd-park'; p.setAttribute('aria-hidden', 'true'); document.body.appendChild(p); }
  return p;
}
function _rdSlot(wk) {
  const p = rdPark();
  let s = p.querySelector(`:scope > .rd-slot[data-k="${wk}"]`);
  if (!s) { s = document.createElement('div'); s.className = 'rd-slot'; s.dataset.k = wk; p.appendChild(s); }
  const sz = rd.park.get(wk) || [354, 567];
  if (s.style.width !== sz[0] + 'px') s.style.width = sz[0] + 'px';
  if (s.style.height !== sz[1] + 'px') s.style.height = sz[1] + 'px';
  return s;
}
function _rdParkSync() {
  const want = new Map();
  for (const v of rd.viewers.values()) {
    if (!v.s) continue;
    const st = _rdSt(v.s), def = _rdDef(v.s, st.pg);
    if (!def || want.has(def.wk)) continue;
    want.set(def.wk, _rdSlotSize(def.wk, v));
  }
  const sig = JSON.stringify([...want]);
  if (sig === rd.parkSig) return;
  rd.parkSig = sig; rd.park = want;
  const p = document.getElementById('rd-park');
  if (p) p.querySelectorAll(':scope > .rd-slot').forEach(s => { if (want.has(s.dataset.k)) _rdSlot(s.dataset.k); });
  applyPanels();
  _rdUnpark(want);
  if (p) requestAnimationFrame(() => _rdUnpark(rd.park));
  requestAnimationFrame(() => { try { scaleCdu(); } catch (e) { _swallow(e); } });   // 보관 자리에서는 배율 1(판 354×567 그대로)
}
// 기기가 떠난 칸 — 창 배치(applyPanels)가 다른 자리를 못 준 창(지금 PC 어디에도 안 보이는 창)은 처음 자리(PFD 는 좌측 · 나머지는 우측 창)에 숨겨 둔다.
//   종전에는 칸째 화면 밖에 남아, 다음에 그 창을 제자리 표시(syncCduOverlay)나 조상 꾸밈에 기대어 옮기는 곳이 엉뚱한 자리를 잡았다
function _rdUnpark(want) {
  const p = document.getElementById('rd-park'); if (!p) return;
  p.querySelectorAll(':scope > .rd-slot').forEach(s => {
    if (want.has(s.dataset.k)) return;
    [...s.children].forEach(wrapToHome);
    if (!s.firstElementChild) s.remove();
  });
}
appHook('panelHost', (h, k) => h || (rd.park.has(k) ? _rdSlot(k) : null));

// ── 창(🪟 패널 → 📱 기기 분리 · 🧰 도구) ──
const _rdWin = appModal('rd-wrap', {
  attr: 'rd',
  async onClick(k, b) {
    if (k === 'copy') { try { await navigator.clipboard.writeText(rdUrl()); uiToast('주소를 복사했습니다 — 메신저로 기기에 보내도 됩니다', 'ok', 2500); } catch (er) { _swallow(er); } }
    else if (k === 'win') { if (rdPcWin(_rdPick())) _rdWin.close(); }
    else if (k === 'rekey') rdRekey();
    else if (k === 'stop') { rdStop(); _rdWin.close(); uiToast('📱 기기 분리를 끝냈습니다', 'ok', 2000); }
    else if (k === 'ctl') { rd.ctl = !rd.ctl; _rdSave(); rd.kT = 0; _rdBeat(); _rdUi(); }
    else if (k === 'scr') { rd.pick = b.dataset.s || ''; _rdSave(); if (rd.pair) _rdPairStop(); _rdUi(); }
    else if (k === 'pair') rdPairStart();
    else if (k === 'unpair') { _rdPairStop(); _rdUi(); }
  },
  onOpen() { rdStart(); _rdUi(); },
  onClose() { if (rd.pair && !rd.pair.dc) { _rdPairStop(); _rdUi(); } },   // 잇는 중이던 QR 짝짓기(카메라)를 그친다
});
function rdPanel() { _rdWin.toggle(); }
function _rdUi() {
  const btn = document.getElementById('rd-btn'); if (btn) btn.classList.toggle('on', !!rd.bus);
  const w = document.getElementById('rd-wrap'); if (!w || w.style.display !== 'flex') { _rdUiList(); return; }
  if (!rd.bus) { w.innerHTML = ''; return; }
  const pick = _rdPick(), url = rdUrl(pick), host = location.hostname, R = rd.pair;
  const camV = w.querySelector('.rd-cam video');   // 카메라 화면은 다시 그려도 그대로 옮겨 둔다(읽는 중)
  const near = location.protocol === 'file:' || host === 'localhost' || host === '127.0.0.1' || host === '';
  const chips = rdScreens().map(([k, n]) => `<button class="sim-btn rd-chip${k === pick ? ' on' : ''}" data-rd="scr" data-s="${escHtml(k)}">${escHtml(n)}</button>`).join('');
  w.innerHTML = `<div class="spat-box"><div class="set-bar"><b>📱 기기 분리 — 화면을 휴대폰 · 태블릿에</b>${rtcStHtml()}<button class="sim-btn" data-rd="x">✕</button></div>
    <div class="set-row"><span>띄울 화면</span><div class="rd-chips">${chips}</div></div>
    <div class="sqr-qr rd-qr">QR 만드는 중…</div>
    ${R ? `<div class="set-note rd-pair"><b>📷 인터넷 없이 잇기(QR 두 번)</b><br>
      ① 기기 카메라로 위 QR 을 찍으세요 — 기기에 <b>답 QR</b> 이 뜹니다<br>
      ② 그 답 QR 을 <b>이 PC 카메라</b>(아래)에 보이세요 — 이어지면 화면이 갑니다
      ${R.msg ? `<div class="rd-warn">${escHtml(R.msg)}</div>` : ''}<div class="rd-cam"></div>
      <button class="sim-btn" data-rd="unpair">그만(보통 QR 로)</button></div>` : ''}
    <div class="set-note rd-warn rd-off" style="display:none">⚠ <b>인터넷 중계에 닿지 않습니다.</b> 같은 Wi-Fi 라도 PC 와 기기가 서로를 처음 찾는 신호는 인터넷 중계로 주고받아서, 이대로는 QR 을 찍어도 붙지 않습니다.<br>
      · 가장 쉬운 길 — <b>휴대폰 핫스팟</b>(데이터)에 PC 와 기기를 함께 이으세요<br>
      · 인터넷이 아예 없으면 — <button class="sim-btn" data-rd="pair">📷 QR 두 번으로 잇기</button>
      (PC 에 카메라가 있어야 합니다 · 기기는 인터넷이 될 때 한 번 이 화면을 열고 ☀ → 📥 저장 해 두어야 인터넷 없이도 열립니다)</div>
    <div class="set-note">휴대 기기의 <b>카메라로 QR 을 찍으면</b> <b>${escHtml(_rdName(pick))}</b> 이(가) 열립니다 — 기기에서 누르면(버튼 · 노브 · 슬라이더 · 입력칸) PC 에 그대로 전합니다.
      기기 위 <b>▤</b> 로 다른 화면(지금 기종에 있는 창)으로 바꿀 수 있고, PC 에서 그 창을 닫아도 기기는 계속 봅니다.</div>
    ${near ? '<div class="set-note rd-warn">⚠ 이 주소(파일 · localhost)는 휴대 기기에서 열 수 없습니다 — 배포된 사이트에서 쓰세요. 이 PC 의 두 번째 모니터는 ⧉ 이 PC 새 창(⧉ POP UP)으로 띄우세요.</div>' : ''}
    <div class="set-row"><span>주소</span><div><input class="rd-url" readonly value="${escHtml(url)}"><button class="sim-btn" data-rd="copy">복사</button><button class="sim-btn" data-rd="win" title="이 PC 의 새 창(두 번째 모니터 등)에 고른 화면을 ⧉ POP UP 으로 옮겨 띄운다 — 중계 없이">⧉ 이 PC 새 창</button></div></div>
    <div class="set-row"><span>붙은 기기</span><div class="rd-list"></div></div>
    <div class="set-row rd-errs" hidden></div>
    <div class="set-row"><span></span><div>
      <button class="sim-btn${rd.ctl ? ' on' : ''}" data-rd="ctl" title="끄면 기기는 보기만 한다(누름을 받지 않는다)">${rd.ctl ? '✋ 기기 조작 허용' : '👁 보기만'}</button>
      <button class="sim-btn" data-rd="rekey" title="QR 이 남에게 갔을 때 — 붙은 기기를 모두 끊고 새 QR 을 만든다">🔑 새 열쇠</button>
      <button class="sim-btn" data-rd="stop">⏹ 끝내기</button></div></div>
    <div class="set-note">같은 Wi-Fi 면 기기와 PC 가 직접 잇고(인터넷 중계는 처음 잇는 데만), 아니면 인터넷 중계로 갑니다 — 모두 암호화.
      계기(PFD · 지도 · 3D)는 그림으로 보내 인터넷 중계에서는 드물게 바뀝니다 — 같은 Wi-Fi 에서 쓰세요.</div></div>`;
  const q = w.querySelector('.rd-qr'), qurl = R ? R.url : url;
  if (R && !qurl) q.textContent = '기기에 보일 QR 을 만드는 중…';
  else qrSvg(qurl).then(svg => { if (q.isConnected && (R ? rd.pair === R && R.url === qurl : rdUrl(pick) === url)) q.innerHTML = svg; }).catch(e => { _swallow(e); q.textContent = 'QR 을 만들지 못했습니다 — 주소를 복사해 기기로 보내세요'; });
  const cam = w.querySelector('.rd-cam');
  if (cam && camV && R && R.cam) { cam.appendChild(camV); camV.play().catch(_swallow); }
  else if (cam && R && R.url) _rdPairCam(R);
  _rdUiList(); _rdUiErrs();
}
function _rdUiList() {
  const btn = document.getElementById('rd-btn');
  if (btn) { const n = rd.viewers.size; domSet(btn, 'text', n ? `📱 기기 분리 · ${n}` : '📱 기기 분리'); }
  const L = document.querySelector('#rd-wrap .rd-list'); if (!L) return;
  const now = Date.now();
  const rows = [...rd.viewers.values()].map(v => {
    const via = v.dc && v.dc.readyState === 'open' ? 'dc' : now - v.bcT < 7000 ? 'bc' : 'mq';
    return `<span class="rd-dev rd-${via}">📱 ${escHtml(v.name || '기기')} · ${escHtml(_rdName(v.s))}${v.s === 'cdu' && rd.S.get('cdu') && RD_PG[rd.S.get('cdu').pg] ? '(' + RD_PG[rd.S.get('cdu').pg] + ')' : ''} · ${RD_VIA[via]}</span>`;
  });
  const relay = rd.bus && rd.bus.relayReady() ? '인터넷 중계 이어짐' : rdOffline() ? '인터넷 중계에 닿지 않습니다' : '인터넷 중계 잇는 중…(같은 PC 창은 없어도 된다)';
  const off = document.querySelector('#rd-wrap .rd-off');
  if (off) { const d = rdOffline() && !rd.pair ? '' : 'none'; if (off.style.display !== d) off.style.display = d; }
  const html = (rows.length ? rows.join('') : '<span class="set-sum">아직 없습니다 — QR 을 찍으세요</span>') + `<span class="set-sum">${relay}</span>`;
  if (L.innerHTML !== html) L.innerHTML = html;
}

// 망이 돌아오면(노트북 Wi-Fi 끊김 · 잠자기 뒤) 인터넷 중계를 곧바로 다시 잇는다(닫혔다는 알림 없이 멎은 줄을 붙잡고 있지 않게)
addEventListener('online', () => { if (rd.bus) rd.bus.kick(); });
appOnShow(() => { if (rd.bus && !rd.bus.relayReady()) rd.bus.kick(); });
// PC 를 다시 열었으면 같은 방으로 이어 간다(기기는 주소 그대로 다시 붙는다)
appReady(() => { if (lsJson('rdSess', null)) setTimeout(() => { try { rdStart(); } catch (e) { _swallow(e); } }, 1500); });
try { appRegister({ rdPanel }); } catch (e) { _swallow(e); }
