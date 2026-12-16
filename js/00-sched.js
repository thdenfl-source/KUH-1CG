'use strict';
// ══════════════════════════════════════════════════════
// 타이머 하나로(스케줄러) — 앱 곳곳의 setInterval(60개 가까이)을 한 박자(50ms)로 모아 돌린다.
//   · 90ms 이상 주기를 모은다(관리 6 — 전에는 200ms 이상만: 100~160ms 로 도는 계산 · 표시 20여 개가 따로 돌았다).
//     그보다 빠른 것(50 · 80ms — 그리기 · 누르고 있는 단추 되풀이)은 그대로 두되 몇 개인지 센다(schedStats().native).
//   · 다음 차례는 '앞 차례 + 주기'로 잡아 밀리지 않는다(박자 탓에 늦어도 50ms 안).
//   · 한 작업이 예외를 내도 다른 작업은 돈다 — 예외는 진단 기록(_swallow)에 남는다.
//   · 창이 숨겨지면(다른 탭) 1초 이상 주기 작업은 쉰다 — 비행 계산(짧은 주기)은 그대로.
//   · clearInterval 은 그대로 쓴다(번호가 겹치지 않게 큰 수부터 매긴다).
// 이 파일은 <head> 맨 앞쪽(00-params.js 뒤)에 읽혀 다른 파일보다 먼저 setInterval 을 갈아 끼운다.
// schedStats() — 돌고 있는 작업 수 · 작업마다 부른 횟수 · 걸린 시간(진단 기록 화면)
// ══════════════════════════════════════════════════════
const SCHED_TICK = 50, SCHED_MIN = 90, SCHED_IDLE_MS = 1000;
const _sched = { tasks: new Map(), id: 9e8, timer: null, nativeSet: window.setInterval.bind(window), nativeClear: window.clearInterval.bind(window), runs: 0, native: new Set() };
function _schedName(fn) { return (fn && fn.name) || (String(fn).slice(0, 40).replace(/\s+/g, ' ')); }
function _schedTick() {
  const now = performance.now(), hidden = typeof document !== 'undefined' && document.hidden;
  _sched.runs++;
  for (const [id, t] of _sched.tasks) {
    if (now < t.next) continue;
    t.next += t.ms;
    if (t.next < now) t.next = now + t.ms;                 // 오래 멈췄으면(창 숨김 · 디버거) 따라잡지 않고 다시 잡는다
    if (hidden && t.ms >= SCHED_IDLE_MS) continue;
    const t0 = performance.now();
    try { t.fn.apply(window, t.args); }
    catch (e) { t.err++; try { if (typeof _swallow === 'function') _swallow(e); } catch (_) { /* 무시 */ } setTimeout(() => { throw e; }, 0); }   // 다른 작업은 계속 돌고, 예외는 그대로 드러낸다
    t.n++; t.cost += performance.now() - t0;
  }
  if (!_sched.tasks.size && _sched.timer != null) { _sched.nativeClear(_sched.timer); _sched.timer = null; }
}
window.setInterval = function (fn, ms, ...args) {
  ms = Number(ms) || 0;
  if (typeof fn !== 'function' || ms < SCHED_MIN) { const nid = _sched.nativeSet(fn, ms, ...args); _sched.native.add(nid); return nid; }
  const id = ++_sched.id;
  _sched.tasks.set(id, { fn, ms, args, next: performance.now() + ms, n: 0, cost: 0, err: 0, name: _schedName(fn) });
  if (_sched.timer == null) _sched.timer = _sched.nativeSet(_schedTick, SCHED_TICK);
  return id;
};
window.clearInterval = function (id) {
  if (_sched.tasks.delete(id)) return;
  _sched.native.delete(id);
  _sched.nativeClear(id);
};
function schedStats() {
  return { tasks: _sched.tasks.size, ticks: _sched.runs, native: _sched.native.size,
    list: [..._sched.tasks.values()].map(t => ({ name: t.name, ms: t.ms, n: t.n, avgMs: t.n ? +(t.cost / t.n).toFixed(2) : 0, err: t.err })),
    frame: frameStats() };
}

// ══════════════════════════════════════════════════════
// 그림 박자 하나로(효율 6) — 화면마다 따로 돌던 requestAnimationFrame 고리(구름 · 비/눈 …)를 한 고리에 모은다.
//   frameOn(이름, fn, hz) — 매 프레임(hz 0) 또는 초당 hz 번. 같은 이름이면 바꿔 낀다 · frameOff(이름)
//   한 작업이 예외를 내도 다른 작업은 돈다. 창이 숨겨지면 브라우저가 rAF 를 멈추므로 함께 쉰다.
// ══════════════════════════════════════════════════════
const _frame = { list: new Map(), raf: 0, n: 0, at: 0 };
function _frameTick(now) {
  _frame.raf = 0; _frame.n++; _frame.at = now;
  for (const t of _frame.list.values()) {
    if (t.gap && now - t.last < t.gap - 2) continue;
    t.last = now;
    const t0 = performance.now();
    try { t.fn(now); } catch (e) { t.err++; try { if (typeof _swallow === 'function') _swallow(e); } catch (_) { /* 무시 */ } }
    t.n++; t.cost += performance.now() - t0;
  }
  if (_frame.list.size) _frame.raf = requestAnimationFrame(_frameTick);
}
function frameOn(name, fn, hz = 0) {
  _frame.list.set(name, { fn, gap: hz > 0 ? 1000 / hz : 0, last: 0, n: 0, cost: 0, err: 0 });
  if (!_frame.raf) _frame.raf = requestAnimationFrame(_frameTick);
}
function frameOff(name) { _frame.list.delete(name); }
// 본 창의 rAF 가 멈췄을 때 다른 창(00-popout 새 창)의 박자로 한 번 돌린다(단순화 23) — 새 창을 전체화면으로 키우면 그 아래 깔린
//   본 창의 그리기 주기를 브라우저가 세운다. 그때도 새 창에 옮긴 계기 · 콘솔이 frameOn 으로 그려지게. 걸어 둔 본 창 rAF 는 거둔다(쌓이지 않게)
function frameKick(now) {
  if (!_frame.list.size || now - _frame.at < 120) return false;
  if (_frame.raf) { cancelAnimationFrame(_frame.raf); _frame.raf = 0; }
  _frameTick(now); return true;
}
function frameStats() {
  return { frames: _frame.n, list: [..._frame.list.entries()].map(([k, t]) => ({ name: k, hz: t.gap ? Math.round(1000 / t.gap) : 0, n: t.n, avgMs: t.n ? +(t.cost / t.n).toFixed(3) : 0, err: t.err })) };
}

// ── 같은 값이면 쓰지 않는다(효율 13) — 프레임마다 도는 곳에서 DOM 을 건드리지 않게(스타일 다시 계산 · 다시 그림을 줄인다)
//   domSet(el, 'opacity', '0.5') · domSet(el, '--cl-deep', '0.2') · domSet(el, 'text', '...') · domSet(el, 'disabled', true)
function domSet(el, k, v) {
  if (!el) return false;
  const c = el._ds || (el._ds = {});
  if (c[k] === v) return false;
  c[k] = v;
  if (k === 'text') el.textContent = v;
  else if (k === 'html') el.innerHTML = v;
  else if (k === 'disabled') el.disabled = !!v;
  else if (k.startsWith('--')) el.style.setProperty(k, v);
  else el.style[k] = v;
  return true;
}

// ── 사용자가 만졌는가(효율 8) — 누르기 · 키 · 휠이 있은 뒤 잠깐은 화면을 바로바로 다시 그린다(멈춘 PFD 를 덜 그릴 때 기준)
let uiTouchT = 0;
['pointerdown', 'pointermove', 'keydown', 'wheel'].forEach(ev => {
  try { window.addEventListener(ev, e => { if (ev !== 'pointermove' || e.buttons) uiTouchT = performance.now(); }, { capture: true, passive: true }); } catch (e) { /* 그만 */ }
});

// ── 창이 숨겨지면 · 돌아오면(효율 11) — appOnHide(fn) · appOnShow(fn) 로 한곳에서 받는다(소리 멈춤 등)
const _vis = { hide: [], show: [], hiddenAt: 0 };
function appOnHide(fn) { _vis.hide.push(fn); }
function appOnShow(fn) { _vis.show.push(fn); }
try {
  document.addEventListener('visibilitychange', () => {
    const hid = document.hidden; if (hid) _vis.hiddenAt = Date.now();
    for (const f of (hid ? _vis.hide : _vis.show)) { try { f(hid ? 0 : Date.now() - _vis.hiddenAt); } catch (e) { try { if (typeof _swallow === 'function') _swallow(e); } catch (_) { /* 무시 */ } } }
  });
} catch (e) { /* 그만 */ }

// ══════════════════════════════════════════════════════
// 저장(localStorage) 도우미(최적화 19) — 사생활 모드 · 저장 공간 가득 · 저장 막힘에서도 앱이 멈추지 않게 한 곳에서 감싼다.
//   lsSet(k, v) — 글로 저장(실패하면 false) · lsSetJson(k, v) — JSON 으로 저장 · lsDel(k) — 지움 · lsGet(k, d) — 없거나 못 읽으면 d ·
//   lsJson(k, d) — JSON 으로 읽음(없음 · 빈 글 · 깨진 JSON · 못 읽음이면 d — d 는 부를 때마다 새로 만든 값을 넘긴다).
//   어떤 키를 쓰는지는 tests/ls-keys.json(npm run check 가 코드와 맞춰 본다 — tests/check-lskeys.mjs).
// ══════════════════════════════════════════════════════
function _lsErr(e) {
  try { if (typeof _swallow === 'function') _swallow(e); } catch (_) { /* 무시 */ }
  if (_lsFull(e) && !_lsFullSaid) { _lsFullSaid = true; setTimeout(_lsFullSay, 0); }   // 관리 8 — 저장 공간이 차면 한 번 알린다(진단 기록에만 남던 것)
}
// 저장 공간 가득 — 브라우저마다 이름 · 번호가 다르다(크롬 QuotaExceededError 22 · 파이어폭스 NS_ERROR_DOM_QUOTA_REACHED 1014)
let _lsFullSaid = false;
const _lsFull = e => !!e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014);
function _lsFullSay() {
  try { uiToast('저장 공간이 모자라 방금 것을 저장하지 못했습니다 — ⚙ 설정 → 전체 백업 내보내기로 먼저 백업한 뒤, 🩺 진단 기록에서 저장 공간을 확인하세요', 'err', 9000); } catch (e) { /* 알림을 못 띄워도 그만 */ }
}
// ── (KUH-1CG 저장소) 정비 · HUMS 자료 키를 shinesong 과 나눈다 — 같은 github.io 주소라 localStorage 를 함께 쓰므로,
//   shinesong 이 업데이트되며 같은 키를 고치거나 지워도(호기 목록의 바꾼 이름 · 비행시간 200 상한 등) 이 앱 자료는 그대로 남게
//   'kuh.' 를 붙인 키에 따로 둔다. 처음 한 번 옛 키 값을 복사한다(옛 키는 shinesong 몫 — 지우지 않는다).
const LS_KUH = new Set(['mtMx', 'mtCfg', 'mtEval', 'mtFleet', 'mtHours', 'mtPw', 'mtRtb', 'mtSync', 'mtFont', 'backupLastAt', 'backupCnt', 'backupNag']);
const _lsK = k => LS_KUH.has(k) ? 'kuh.' + k : k;
(() => { try { if (localStorage.getItem('kuh.lsSplit')) return;
  LS_KUH.forEach(k => { const v = localStorage.getItem(k); if (v !== null && localStorage.getItem('kuh.' + k) === null) localStorage.setItem('kuh.' + k, v); });
  localStorage.setItem('kuh.lsSplit', '1'); } catch (e) { /* 저장소를 못 쓰면 다음에 다시 */ } })();
// 이 앱 자료 키 모두(kuh.*) — 업데이트 전 자동 보관본(90-kuh.js kuhSafe)이 아래 lsMigrate 가 고치기 전 값을 담는다
function kuhLsCapture() { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('kuh.')) o[k] = localStorage.getItem(k); } } catch (e) { /* 그만 */ } return o; }
const KUH_LS_START = kuhLsCapture();
const CONSOLE_SAVE_MS = 800;
const _cs = { q: new Map(), t: 0, n: 0 };   // 미룬 콘솔 저장(아래 consoleSave) — 바로 쓰거나 지우면 미룬 것은 버린다(나중 것이 이긴다)
function lsSet(k, v) { _cs.q.delete(k); try { localStorage.setItem(_lsK(k), v); return true; } catch (e) { _lsErr(e); return false; } }
function lsSetJson(k, v) { _cs.q.delete(k); try { localStorage.setItem(_lsK(k), JSON.stringify(v)); return true; } catch (e) { _lsErr(e); return false; } }   // 글로 바꾸다 나는 예외(순환 참조)도 잡는다
function lsDel(k) { _cs.q.delete(k); try { localStorage.removeItem(_lsK(k)); } catch (e) { _lsErr(e); } }
function lsGet(k, d) { if (_cs.q.has(k)) consoleSaveFlush(); try { const v = localStorage.getItem(_lsK(k)); return v === null ? d : v; } catch (e) { _lsErr(e); return d; } }
function lsJson(k, d) { if (_cs.q.has(k)) consoleSaveFlush(); try { const v = localStorage.getItem(_lsK(k)); return v ? JSON.parse(v) : d; } catch (e) { _lsErr(e); return d; } }
// ── 콘솔 스위치 저장(단순화 16) — 누를 때마다 쓰지 않고 모아서 쓴다(콘솔 · 무전기 · 계기 화면 열다섯 곳이 따로 바로 쓰던 것)
//   consoleSave(키, 값을 내는 함수) — 조용해진 뒤(CONSOLE_SAVE_MS) 키마다 한 번 · 창을 숨기거나 닫을 때(pagehide)는 곧바로.
//   함수는 쓸 때 부른다(그때의 값 — 글이면 그대로 · 아니면 JSON). 같은 키를 읽으면(lsGet · lsJson) 먼저 쓰고, 바로 쓰거나 지우면(lsSet · lsSetJson · lsDel — 설정 들여오기 등) 미룬 것은 버린다.
//   consoleSaveFlush() — 미룬 것을 모두 지금(설정 내보내기 앞 등) · _cs.n — 쓴 횟수(검사)
function consoleSave(k, get) {
  _cs.q.set(k, get);
  clearTimeout(_cs.t); _cs.t = setTimeout(consoleSaveFlush, CONSOLE_SAVE_MS);
}
function consoleSaveFlush() {
  clearTimeout(_cs.t); _cs.t = 0;
  for (const [k, get] of _cs.q) {
    _cs.q.delete(k);
    let v; try { v = get(); } catch (e) { _lsErr(e); continue; }
    if (typeof v === 'string' ? lsSet(k, v) : lsSetJson(k, v)) _cs.n++;
  }
}
appOnHide(consoleSaveFlush);
try { window.addEventListener('pagehide', consoleSaveFlush); } catch (e) { /* 그만 */ }

// ── 저장 형식 번호(관리 7) — 키 이름 · 값 모양을 바꿀 때 옛 기기 · 옛 백업이 조용히 깨지지 않게 한 곳에서 옮긴다.
//   바꿀 때: LS_SCHEMA 를 하나 올리고 LS_MIGRATE[새 번호] = () => { 옛 키를 읽어 새 모양으로 쓴다 } 를 더한다(이 파일 — 맨 먼저 읽힌다).
//   lsMigrate() — 시작할 때 한 번 · 기기에 적힌 번호(appSchema)부터 LS_SCHEMA 까지 차례로(한 단계가 실패하면 거기서 멈추고 다음에 다시).
//   설정 들여오기(33-train4 settingsImport)는 백업에 적힌 번호로 되돌린 뒤 다시 부른다 — 옛 백업도 지금 모양으로 옮겨진다.
//   기기 번호가 더 새것이면(새 판에서 쓰다 옛 배포로 되돌림) 건드리지 않는다.
const LS_SCHEMA = 1, LS_SCHEMA_KEY = 'appSchema';
const LS_MIGRATE = {
  1: () => { /* 처음 — 지금 모양 그대로(번호만 적는다) */ },
};
function lsMigrate(table = LS_MIGRATE, to = LS_SCHEMA) {
  const cur = +lsGet(LS_SCHEMA_KEY, '0') || 0, done = [];
  if (cur > to) return { cur, to, done, newer: true };
  for (let v = cur + 1; v <= to; v++) {
    try { if (table[v]) table[v](); } catch (e) { _lsErr(e); break; }
    lsSet(LS_SCHEMA_KEY, String(v)); done.push(v);
  }
  return { cur, to, done, newer: false };
}
lsMigrate();
