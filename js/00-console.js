'use strict';
// ══════════════════════════════════════════════════════
// 콘솔 · 계기판 공통(단순화 15 · 17) — 판마다 따로 짜던 확대 · 두 손가락 · 경고등을 하나로
//   ① zoomView — 판 확대 엔진(흰수리 · Bell 206 콘솔 · 팬더 · KA-32 · S-92 · CONTROL · CN-235 판): 판을 누르면 창 가득 ·
//      옆 판은 그 판으로 · 판 밖 · '◀ 전체' · Esc(여기 한 곳)로 돌아온다. 움직임은 frameOn 한 고리(판마다 걸던 시간 재기를 없앴다)
//   ② zoomXf · zoomPinch — 두 손가락 벌리기 · 끌기 · 두 번 톡 · 마우스 끌기 · Ctrl+휠(PFD 계기판 · Vendor · 차트)
//   ③ lampDraw · lampAck · lampBlink — 경고등 그리기 · 승인(ACK) · 깜빡임(S-92 MWS 를 본보기로)
// ══════════════════════════════════════════════════════

// ── ① 판 확대 — 보이는 상자 vb([x, y, w, h] 그림 좌표)를 움직인다 ──
// zoomView(o): o.full 전체 상자(배열 · 함수) · o.draw(vb)(없으면 o.svg() 의 viewBox) · o.host() 표지(o.cls · zm-on)를 붙일 그릇 —
//   Esc 는 그릇이 보일 때만(o.escAll 이면 늘) · o.local(cx, cy) 화면 → 그림 좌표(없으면 SVG meet 로) · o.back() '◀ 전체' 단추
// Z.cur 확대한 판 · Z.on · Z.busy 움직이는 중 · Z.go(cur, box, ms) box 가 없으면 전체로 · Z.clear() 기억 · 표지만 버린다 · Z.local · Z.box(el)
const _zoomViews = new Set();
const _ZV = {
  full() { const f = this.o.full; return (typeof f === 'function' ? f() : f).slice(); },
  draw(v) {
    this.vb = v;
    if (this.o.draw) return this.o.draw(v);
    const s = this.o.svg && this.o.svg(); if (s) s.setAttribute('viewBox', v.map(n => +n.toFixed(2)).join(' '));
  },
  // 그리기 박자가 멈춘 창이면 읽는 쪽(busy · local)이 끝 자리로 맞춘다
  get busy() { this._settle(); return !!this.a; },
  _settle() { const a = this.a; if (a && performance.now() - a.t0 > a.ms + 150) { this.a = null; frameOff(this.id); this.draw(a.to); } },
  to(t, ms = 240) {
    this.a = null; frameOff(this.id);
    if (!(ms > 0) || document.hidden) return this.draw(t);
    const f = this.vb.slice(), a = this.a = { to: t, t0: performance.now(), ms };
    frameOn(this.id, () => {
      if (this.a !== a) return frameOff(this.id);
      const k = Math.min(1, (performance.now() - a.t0) / ms), e = 1 - Math.pow(1 - k, 3);
      this.draw(k >= 1 ? t.slice() : f.map((v, i) => v + (t[i] - v) * e));
      if (k >= 1) { this.a = null; frameOff(this.id); }
    });
  },
  mark(on) { const h = this.o.host && this.o.host(); if (h) { if (this.o.cls) h.classList.toggle(this.o.cls, on); h.classList.toggle('zm-on', on); } return h; },
  go(cur, box, ms) {
    this.cur = box ? cur : null; this.on = !!box;
    const h = this.mark(this.on), b = this.o.back && this.o.back();
    this.to(box || this.full(), ms);
    if (b && h) {   // 창이 통째로 줄어 보이면(07a 창 배율) 단추가 손가락보다 작아진다 — 줄어든 만큼 되키운다
      const k = h.getBoundingClientRect().width / (h.offsetWidth || 1);
      b.style.transform = k > 0 && k < 0.95 ? `scale(${Math.min(3, 1 / k).toFixed(3)})` : '';
    }
  },
  clear() { this.a = null; frameOff(this.id); this.cur = null; this.on = false; this.vb = this.full(); this.mark(false); },
  local(cx, cy) {
    this._settle();
    if (this.o.local) return this.o.local(cx, cy);
    const s = this.o.svg && this.o.svg(); if (!s) return null;
    const r = s.getBoundingClientRect(), [vx, vy, vw, vh] = this.vb, k = Math.min(r.width / vw, r.height / vh);
    return k > 0 ? [vx + (cx - r.left - (r.width - vw * k) / 2) / k, vy + (cy - r.top - (r.height - vh * k) / 2) / k] : null;
  },
  box(el) { const r = el.getBoundingClientRect(), a = this.local(r.left, r.top), b = this.local(r.right, r.bottom); return a && b ? [a[0], a[1], b[0] - a[0], b[1] - a[1]] : null; },
};
function zoomView(o) {
  const Z = Object.assign(Object.create(_ZV), { o, id: 'zoom' + (_zoomViews.size + 1), cur: null, on: false, a: null });
  Z.vb = Z.full(); _zoomViews.add(Z);
  return Z;
}
// zoomFit(Z, b, o) — 판 상자 b 를 키울 상자로: o.pad 둘레 · o.min [w, h] 작은 판은 둘레를 함께 ·
//   o.k 넓은 판은 누른 자리(o.px, o.py · o.mid 면 없을 때 가운데) 둘레를 k 배로 — o.view [W, H](창 px)면 '창 맞춤의 o.over 배가 안 되는 판'을 창의 1/k 로,
//   아니면 '전체의 1/k 보다 큰 판'을 그만큼(o.hk 높이를 너비의 이만큼까지) · o.ar 창 비율로 넓힌다 · o.inside 1 그림 안으로(넘치면 그대로) · 2 넘치면 가운데
function zoomFit(Z, b, o) {
  let [x, y, w, h] = b; const p = o.pad || 0, F = Z.full();
  x -= p; y -= p; w += 2 * p; h += 2 * p;
  if (o.min) { const [mw, mh] = o.min; if (w < mw) { x -= (mw - w) / 2; w = mw; } if (h < mh) { y -= (mh - h) / 2; h = mh; } }
  if (o.k && (Number.isFinite(o.px) || o.mid)) {
    let mw = F[2] / o.k, mh = F[3] / o.k, wide = w > mw * 1.05 || h > mh * 1.05;
    if (o.view) { const [W, H] = o.view, k0 = Math.min(W / F[2], H / F[3]); wide = W > 0 && H > 0 && Math.min(W / w, H / h) < k0 * o.over; mw = W / (k0 * o.k); mh = H / (k0 * o.k); }
    const c = wide && (Number.isFinite(o.px) ? Z.local(o.px, o.py) : [x + w / 2, y + h / 2]);
    if (c) {
      const nw = Math.min(w, mw), nh = Math.min(h, o.hk ? Math.max(mh * 0.5, nw * o.hk) : mh);
      x = clamp(c[0] - nw / 2, x, x + w - nw); y = clamp(c[1] - nh / 2, y, y + h - nh); w = nw; h = nh;
    }
  }
  if (o.ar) { if (w / h < o.ar) { const nw = h * o.ar; x -= (nw - w) / 2; w = nw; } else { const nh = w / o.ar; y -= (nh - h) / 2; h = nh; } }
  if (o.inside) {
    const inb = (v, n, a, A) => (n >= A ? (o.inside === 2 ? a + (A - n) / 2 : v) : clamp(v, a, a + A - n));
    x = inb(x, w, F[0], F[2]); y = inb(y, h, F[1], F[3]);
  }
  return [x, y, w, h];
}
// zoomTapGo(cur, pl, e, ctrl) — 누르기 앞에 확대를 가린다. 갈 판(null 이면 전체)을 · undefined 면 이 누름은 조작으로
//   확대 전: 판을 손가락으로(마우스는 조작하는 곳(ctrl — 값 · 함수)이 아니면) 누르면 그 판 · 확대 중: 같은 판은 조작 · 옆 판 · 판 밖(전체)
function zoomTapGo(cur, pl, e, ctrl) {
  if (!cur) return pl && ((!!e.pointerType && e.pointerType !== 'mouse') || !(typeof ctrl === 'function' ? ctrl() : ctrl)) ? pl : undefined;
  return pl === cur ? undefined : (pl || null);
}
appEscOn(() => _zoomViews.forEach(Z => {
  const h = Z.cur && Z.o.host && Z.o.host();
  if (h && (Z.o.escAll || h.getClientRects().length)) Z.go(null, null, Z.o.escMs);
}));

// ── ② 두 손가락 ──
// zoomXf(o) — 옮김 · 키움 하나(원점 왼쪽 위) · 틀 밖 빈 곳이 보이지 않게 가둔다
//   o.el() · o.size(el) [W, H] · o.local(cx, cy) 화면 → 틀 안 px(옮김 · 키움 전) · o.scale() 바깥 창이 줄여 보이는 만큼 · o.max · o.snap(이 아래면 1) · o.dp · o.after(X, el)
//   X.k · X.x · X.y · X.at(k, cx, cy) 화면 자리(없으면 가운데)를 붙박고 k 배로 · X.put(k, x, y) · X.reset()
function zoomXf(o) {
  const X = { k: 1, x: 0, y: 0, min: 1, max: o.max || 4, local: o.local, s: () => (o.scale ? o.scale() : 1) };
  X.apply = () => {
    const el = o.el(); if (!el) return;
    const [W, H] = o.size(el);
    X.k = clamp(X.k || 1, 1, X.max);
    if (X.k < (o.snap || 1.001)) { X.k = 1; X.x = 0; X.y = 0; }
    X.x = clamp(X.x, Math.min(0, W - W * X.k), 0); X.y = clamp(X.y, Math.min(0, H - H * X.k), 0);
    const t = X.k > 1 ? `translate(${X.x.toFixed(1)}px, ${X.y.toFixed(1)}px) scale(${X.k.toFixed(o.dp || 3)})` : '';
    if (el.style.transform !== t) { el.style.transformOrigin = '0 0'; el.style.transform = t; }
    if (o.after) o.after(X, el);
  };
  X.put = (k, x, y) => { X.k = k; X.x = x; X.y = y; X.apply(); return X.k; };
  X.at = (k, cx, cy) => {
    const el = o.el(); if (!el) return X.k;
    const [W, H] = o.size(el), p = Number.isFinite(cx) ? o.local(cx, cy) : [W / 2, H / 2], nk = clamp(k, 1, X.max);
    return X.put(nk, p[0] - (p[0] - X.x) * nk / X.k, p[1] - (p[1] - X.y) * nk / X.k);
  };
  X.reset = () => X.put(1, 0, 0);
  return X;
}
// zoomPinch(R, o) — R 위의 손놀림(누름 신호 · 붙잡기 단계). o.X — zoomXf(또는 같은 꼴 { k, x, y, min, max, local, put, s, reset })
//   o.on(t) 이 자리에서 시작한 손만 · o.two false 면 두 손가락을 끌어도 옮기지 않는다(처음 가운데를 붙박고) ·
//   o.one 한 손가락 끌기 'zoomed'(확대했을 때만) · true(늘) · o.slop 끌기로 보는 거리(8px) · o.dbl 두 번 톡이면 처음 크기 · o.pen false 면 펜은 받지 않는다
//   o.drag(t) 확대한 채 마우스 왼쪽 단추로 끌어 옮길 빈 바닥인가(가운데 단추는 어디서나) · o.panCls 끄는 동안 R 의 이름표 · o.wheel Ctrl(⌘)+휠 ·
//   o.cancel 둘째 손가락이 닿으면 첫 손가락이 누르던 것을 놓게(pointercancel) · o.pass 누름 신호를 막지 않는다(손놀림 뒤의 click 만 버린다) ·
//   o.block 손가락 기본 동작(화면 밀기 · 키우기)을 1 늘 · 아니면 두 손가락 · 끄는 중만 막는다 · o.end() 손을 다 떼면 ·
//   o.root 누름 신호를 받을 곳(window — 계기판 누르기(document 붙잡기)가 둘째 손가락을 먹어도 손놀림은 본다 · 없으면 R)
function zoomPinch(R, o) {
  const X = o.X, T = new Map(), slop = o.slop == null ? 8 : o.slop, H = o.root || R;
  let G = null, drag = null, quietT = 0, syn = false, tapT = 0;
  const on = t => !!(t && t.closest) && (H === R || R.contains(t)) && (!o.on || o.on(t));
  const stop = (e, all) => { if (o.pass && !all) return; if (e.cancelable) e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); };
  const two = () => { const [a, b] = [...T.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; };
  const panFrom = (id, v) => { G = (o.one === true || (o.one && X.k > 1.001)) ? { id, x0: v.x, y0: v.y, X0: X.x, Y0: X.y, s: X.s() } : null; };
  H.addEventListener('pointerdown', e => {
    if (syn || !on(e.target)) return;
    if (e.pointerType === 'mouse') {   // 마우스 — 확대한 채 가운데 단추(어디서나) · 왼쪽 단추(빈 바닥)로 끌어 옮긴다
      if (o.drag && X.k > 1 && (e.button === 1 || (e.button === 0 && o.drag(e.target)))) {
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, X0: X.x, Y0: X.y, s: X.s(), on: e.button === 1 };
        if (drag.on) { stop(e); if (o.panCls) R.classList.add(o.panCls); }
      }
      return;
    }
    if (e.pointerType === 'pen' && o.pen === false) return;
    const v = { x: e.clientX, y: e.clientY, t: e.target, live: T.size === 0 };
    T.set(e.pointerId, v);
    if (T.size >= 2) {   // 둘째 손가락은 아무것도 누르지 않는다 · 먼저 놓인 손가락이 누르던 것은 놓는다(벌리는 동안 움직이지 않게)
      stop(e); tapT = 0;
      if (G && G.pin) return;
      T.forEach((w, id) => {
        if (!w.live) return; w.live = false;
        if (o.cancel) { syn = true; try { w.t.dispatchEvent(new PointerEvent('pointercancel', { pointerId: id, pointerType: 'touch', bubbles: true })); } catch (er) { _swallow(er); } syn = false; }
      });
      const m = two(), p = X.local(m.x, m.y);
      G = { pin: true, d0: m.d, k0: X.k, c: [(p[0] - X.x) / X.k, (p[1] - X.y) / X.k], mx: m.x, my: m.y };
      return;
    }
    if (o.dbl) {   // 두 번 톡 — 처음 크기로
      const now = performance.now();
      if (now - tapT < 300 && X.k > 1.001) { X.reset(); stop(e); tapT = 0; v.live = false; G = null; return; }
      tapT = now;
    }
    panFrom(e.pointerId, v);
  }, true);
  H.addEventListener('pointermove', e => {
    if (syn) return;
    const v = T.get(e.pointerId);
    if (v) {
      v.x = e.clientX; v.y = e.clientY;
      if (G && G.pin && T.size >= 2) {
        const m = two(), k = clamp(G.k0 * m.d / G.d0, X.min, X.max), p = o.two === false ? X.local(G.mx, G.my) : X.local(m.x, m.y);
        X.put(k, p[0] - G.c[0] * k, p[1] - G.c[1] * k);
      } else if (G && !G.pin && G.id === e.pointerId) {
        const dx = e.clientX - G.x0, dy = e.clientY - G.y0;
        if (!G.moved && Math.hypot(dx, dy) > slop) { G.moved = true; v.live = false; }   // 끌어 옮긴 손은 누르기가 아니다
        if (G.moved) X.put(X.k, G.X0 + dx / G.s, G.Y0 + dy / G.s);
      }
      if (!v.live) stop(e);
      return;
    }
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on && Math.hypot(dx, dy) > 5) { drag.on = true; if (o.panCls) R.classList.add(o.panCls); }
    if (drag.on) { X.put(X.k, drag.X0 + dx / drag.s, drag.Y0 + dy / drag.s); stop(e); }
  }, true);
  const end = e => {
    if (syn) return;
    const v = T.get(e.pointerId);
    if (v) {
      T.delete(e.pointerId);
      if (!v.live) { stop(e); quietT = performance.now(); }
      if (G && G.pin && T.size < 2) { const [id, w] = [...T.entries()][0] || []; if (id != null) panFrom(id, w); else G = null; }   // 남은 손가락으로 이어 끈다
      else if (G && G.id === e.pointerId) G = null;
      if (!T.size && o.end) o.end();
    } else if (drag && e.pointerId === drag.id) { if (drag.on) { stop(e); quietT = performance.now(); } drag = null; if (o.panCls) R.classList.remove(o.panCls); }
  };
  H.addEventListener('pointerup', end, true); H.addEventListener('pointercancel', end, true);
  // 벌리기 · 끌어 옮기기에 쓴 손 뒤의 click 은 버린다(밑의 단추가 눌리지 않게)
  H.addEventListener('click', e => { if (performance.now() - quietT < 350 && on(e.target)) stop(e, true); }, true);
  if (o.drag) H.addEventListener('auxclick', e => { if (e.button === 1 && on(e.target)) e.preventDefault(); }, true);
  const tg = e => { if (e.cancelable && on(e.target) && (o.block === 1 || (e.touches && e.touches.length >= 2) || (G && (G.pin || G.moved)))) e.preventDefault(); };
  R.addEventListener('touchstart', tg, { passive: false }); R.addEventListener('touchmove', tg, { passive: false });
  R.addEventListener('gesturestart', e => { if (on(e.target)) e.preventDefault(); });   // iPhone · iPad Safari
  if (o.wheel) R.addEventListener('wheel', e => {   // Ctrl(⌘)+휠 · 트랙패드 벌리기 — 가리킨 자리를 중심으로(휠만 돌리면 밑의 것이 받는다)
    if (!(e.ctrlKey || e.metaKey) || !on(e.target)) return;
    stop(e);
    X.at(X.k * Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1), -60, 60) * 0.004), e.clientX, e.clientY);
  }, { capture: true, passive: false });
}

// ── ③ 경고등 ──
// lampBlink(ms, duty) — 깜빡임의 켜진 쪽인가(ms 주기의 앞 duty 몫)
function lampBlink(ms = 800, duty = 0.5) { return performance.now() % ms < ms * duty; }
// lampAck() — 승인 기억: 켜진 것을 알았다고 치면 더 깜빡이지 않는다 · 꺼진 것은 잊는다(다시 켜지면 새 것)
//   A.pending(lit, some = lit) some 가운데 승인하지 않은 것이 있나 · A.ack(keys) · A.clear()
function lampAck() {
  const S = new Set();
  return {
    pending(lit, some = lit) { for (const k of S) if (!lit.includes(k)) S.delete(k); return some.some(k => !S.has(k)); },
    ack(keys) { keys.forEach(k => S.add(k)); },
    clear() { S.clear(); },
  };
}
// lampDraw(g, x, y, w, h, txt, on, col, st, fs) — 경고등 하나('\n' 로 여러 줄). st 는 기종마다 한 번 정한 꼴:
//   off 꺼진 바탕(글 · 함수(col)) · bez [색, 두께] 둘레 · line [색, 두께, 안쪽] 테 · glow 빛 번짐 · dim 켜졌을 때 투명도(수 · 함수 — dimAll 이면 글자도)
//   fs 글자 크기(수 · 함수(h, 줄 수) — 부를 때 fs 로 바꾼다) · fit 넓이에 맞춰 이 크기까지 줄인다 · ty · dy 글자 자리 · ink [켜짐, 꺼짐](함수(col) 도) · font ·
//   sub [글, 크기, 자리, [켜짐, 꺼짐]] 둘째 글(PRESS TO RESET)
function lampDraw(g, x, y, w, h, txt, on, col, st, fs) {
  const C = v => (typeof v === 'function' ? v(col) : v);
  g.save();
  if (st.bez) { const d = st.bez[1]; g.fillStyle = st.bez[0]; g.fillRect(x - d, y - d, w + 2 * d, h + 2 * d); }
  g.globalAlpha = on && st.dim ? C(st.dim) : 1;
  if (on && st.glow) { g.shadowColor = col; g.shadowBlur = st.glow; }
  g.fillStyle = on ? col : C(st.off); g.fillRect(x, y, w, h);
  g.shadowBlur = 0; if (!st.dimAll) g.globalAlpha = 1;
  if (st.line) { const [c, lw, i = 0] = st.line; g.strokeStyle = c; g.lineWidth = lw; g.strokeRect(x + i, y + i, w - 2 * i, h - 2 * i); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (txt) {
    const L = String(txt).split('\n'), font = st.font || B206_FONT, F = f => { g.font = `bold ${f}px ${font}`; };
    let f = fs || (typeof st.fs === 'function' ? st.fs(h, L.length) : st.fs); F(f);
    if (st.fit) while (f > st.fit && g.measureText(txt).width > w - 4) F(f -= 0.5);
    g.fillStyle = C(st.ink[on ? 0 : 1]);
    const cy = y + h * (st.ty == null ? 0.5 : st.ty) + (st.dy == null ? 1 : st.dy);
    L.forEach((t, i) => g.fillText(t, x + w / 2, cy + (i - (L.length - 1) / 2) * f * 1.05));
  }
  if (st.sub) { const [t, s, ty, ink] = st.sub; g.font = `${s}px Arial`; g.fillStyle = ink[on ? 0 : 1]; g.fillText(t, x + w / 2, y + h * ty); }
  g.restore();
}
