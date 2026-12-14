'use strict';
// ══════════════════════════════════════════════════════
// 76-keys.js — ⌨ 단축키 바꾸기 — 글쇠 배정은 여기 한 곳(단순화 7)
//   · 기능마다 내가 쓸 글쇠를 고른다(예: 무전 PTT V → F · 조이스틱 옆 글쇠로)
//   · 조종 장치 동작(12-joystick.js JOY_ACTIONS — GSPD · HOVER · AFCS · 지도 …)에도 글쇠를 준다(처음에는 없음) — 안드로이드에서
//     키로 올라오는 조종 장치 버튼도 여기서(예전에는 조이스틱 배정 화면에서도 글쇠를 받아 두 곳이 같은 글쇠를 다퉜다)
//   · ⚙ 설정 🎮 조종 탭 · CDU 조종장치 · 조이스틱 배정 화면 · 도구 메뉴 · 기능 찾기에서 연다(keysOpen)
//   · 줄마다 기능 · 지금 글쇠 · [바꾸기](다음에 누르는 글쇠가 그 기능의 글쇠 — Esc 취소) · [되돌리기] / [지우기]
//   · 실제로 바꾸는 일은 00-ui.js keyRemap(모든 처리 앞에서 원래 글쇠로 다시 쏘거나 동작을 부른다) — 여기서는 표만 고친다
//   · 한 글쇠에 한 기능 — 이미 다른 기능의 글쇠를 고르면 그 기능은 글쇠가 없어진다(알려 주고 되돌리기로 살린다)
//   · 바꾼 표는 localStorage 'keyRemap'(⚙ 모든 설정 내보내기 · 들여오기의 '조종 장치'에 함께)
// ══════════════════════════════════════════════════════
const KEYS_LS = 'keyRemap';
// [앱 글쇠(e.code) · 기능 · 기종(없으면 모두)]
const KEY_ACTS = [
  ['KeyV', '📻 무전 PTT — 누르는 동안 송신'],
  ['Slash', '🔍 기능 찾기'],
  ['Space', '⏯ 일시정지 · SIM 휠 브레이크(두 번 — 파킹)'],
  ['Enter', '✋ FORCE TRIM(누르는 동안)'],
  ['ArrowUp', '⬆ 트림 — 앞'], ['ArrowDown', '⬇ 트림 — 뒤'], ['ArrowLeft', '⬅ 트림 — 왼쪽'], ['ArrowRight', '➡ 트림 — 오른쪽'],
  ['Digit1', 'IAS −1 kt'], ['Digit2', 'IAS +1 kt'], ['Digit3', 'HDG 왼쪽 1°'], ['Digit4', 'HDG 오른쪽 1°'],
  ['Digit5', 'CRS −1°'], ['Digit6', 'CRS +1°'], ['Digit7', 'VS −10 fpm'], ['Digit8', 'VS +10 fpm'],
  ['Digit9', 'ALT −10 ft'], ['Digit0', 'ALT +10 ft'], ['Minus', 'CRHT −10 ft'], ['Equal', 'CRHT +10 ft'],
  ['KeyG', 'CN-235 착륙장치', 'cn235'], ['KeyF', 'CN-235 플랩(Shift — 올림)', 'cn235'], ['PageUp', 'CN-235 파워 레버 +', 'cn235'], ['PageDown', 'CN-235 파워 레버 −', 'cn235'],
  ['KeyP', 'CN-235 페데스탈', 'cn235'], ['KeyZ', 'CN-235 AP 끊기', 'cn235'], ['KeyX', 'CN-235 GA', 'cn235'], ['KeyC', 'CN-235 FORCE TRIM', 'cn235'],
  ['Comma', 'CN-235 러더 트림 왼쪽', 'cn235'], ['Period', 'CN-235 러더 트림 오른쪽', 'cn235'],
];
const KEYS_NO = /^(Shift|Control|Alt|Meta|OS|CapsLock|NumLock|ScrollLock|ContextMenu|F5|F11|F12|Escape)/;
const keysUi = { wait: null, msg: '' };
// 줄 — [앱 글쇠 또는 'joy:<동작>', 이름, 기종, 묶음(조종 장치 동작)]
function _keysActs() { return KEY_ACTS.filter(a => !a[2] || acIs(a[2])).concat(JOY_ACTIONS.map(a => ['joy:' + a.id, a.label, '', a.grp])); }
const _keysJoy = D => D.startsWith('joy:');
const _KEYS_ARW = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
function _keysLbl(code) { if (!code) return '—'; if (/^\d+$/.test(code)) return '키 ' + code; if (code === 'Space' || _KEYS_ARW[code]) return _KEYS_ARW[code] || 'Space'; return keyCodeKey(code, true); }
function _keysName(code) { const a = _keysActs().find(x => x[0] === code); return a ? a[1] : _keysLbl(code); }
// 그 기능(앱 글쇠 D 또는 동작)을 지금 누를 물리 글쇠 — 옮겼으면 옮긴 글쇠 · 다른 기능에 내줬으면(동작은 주지 않았으면) 없음
function keysFor(D) { const M = keyRemap.map, p = Object.keys(M).find(k => M[k] === D); return p || (M[D] || _keysJoy(D) ? null : D); }
function keysAssign(D, P) {
  const M = Object.assign({}, keyRemap.map), lost = [];
  Object.keys(M).forEach(k => { if (M[k] === D) delete M[k]; });     // 이 기능의 옛 글쇠
  if (P && P !== D) {
    if (M[P] && M[P] !== D) lost.push(M[P]);                          // P 가 맡던 다른 기능
    else if (!M[P] && keysFor(P) === P && KEY_ACTS.some(a => a[0] === P)) lost.push(P);   // P 가 원래 다른 기능의 글쇠
    M[P] = D;
  } else if (M[D]) { lost.push(M[D]); delete M[D]; }                  // 되돌리기 — D 를 다른 기능에 쓰고 있었으면 그 기능은 글쇠를 잃는다
  keyRemapSet(M); _keysSave();
  return lost.filter(c => _keysActs().some(a => a[0] === c));
}
function keysReset() { keyRemapSet({}); _keysSave(); }
function _keysSave() { if (Object.keys(keyRemap.map).length) lsSetJson(KEYS_LS, keyRemap.map); else lsDel(KEYS_LS); }

// ── 창 ──
const _keysWin = appModal('keys-wrap', {
  cls: 'diag-like crew-wrap', attr: 'ky',
  onClick(v) {
    const i = v.indexOf(':'), k = i < 0 ? v : v.slice(0, i), c = v.slice(i + 1);   // 'set:joy:gspd' — 동작 줄 · 'reset'
    if (k === 'set') { _keysWait(keysUi.wait === c ? null : c); }
    else if (k === 'undo') { const lost = keysAssign(c, c); keysUi.msg = `${_keysName(c)} — ${_keysJoy(c) ? '글쇠를 지웠습니다' : _keysLbl(c) + ' 로 되돌렸습니다'}${lost.length ? ` · '${lost.map(_keysName).join(' · ')}' 는 글쇠가 없어졌습니다` : ''}`; }
    else if (k === 'reset') { keysReset(); keysUi.msg = '모든 단축키를 처음대로 되돌렸습니다'; _keysWait(null); }
    _keysRender();
  },
  onOpen() { keysUi.msg = ''; _keysRender(); },
  onClose: () => _keysWait(null),   // 새 글쇠 기다리기를 그친다(✕ · 배경 · Esc · 단추)
});
function keysOpen(force) { return _keysWin.toggle(force); }
function _keysWait(c) {
  keysUi.wait = c;
  keyRemap.cap = c ? e => {
    if (e.code === 'Escape') { keysUi.msg = '바꾸지 않았습니다'; _keysWait(null); _keysRender(); return; }
    if (KEYS_NO.test(e.code) || KEYS_NO.test(e.key || '')) { keysUi.msg = `${_keysLbl(e.code)} 는 쓸 수 없습니다(Shift · Ctrl · Alt · F5 · F11 · F12 · Esc) — 다른 글쇠를 누르십시오`; _keysRender(); return; }
    const D = keysUi.wait, P = keyId(e), lost = keysAssign(D, P);
    keysUi.msg = `${_keysName(D)} — 이제 ${_keysLbl(P)}${lost.length ? ` · '${lost.map(_keysName).join(' · ')}' 는 글쇠가 없어졌습니다(되돌리기로 살림)` : ''}`;
    _keysWait(null); _keysRender();
  } : null;
}
function _keysRender() {
  const w = document.getElementById('keys-wrap'); if (!w || w.style.display !== 'flex') return;
  const st = (w.querySelector('.set-box') || {}).scrollTop || 0;   // 줄이 길다 — 다시 그려도 보던 자리 그대로
  let grp = '';
  const rows = _keysActs().map(([D, lbl, , g]) => {
    const p = keysFor(D), joy = _keysJoy(D), moved = joy ? !!p : p !== D, wait = keysUi.wait === D;
    const head = g && g !== grp ? `<div class="ky-grp">🎮 ${escHtml(grp = g)}</div>` : '';
    return head + `<div class="ky-row${moved ? ' moved' : ''}${wait ? ' wait' : ''}"><span>${escHtml(lbl)}</span><kbd>${wait ? '… 누르십시오' : escHtml(_keysLbl(p))}</kbd>` +
      `<button type="button" class="sim-btn${wait ? ' on' : ''}" data-ky="set:${D}">${wait ? '취소' : '바꾸기'}</button>` +
      (moved ? `<button type="button" class="sim-btn" data-ky="undo:${D}">${joy ? '지우기' : `되돌리기(${escHtml(_keysLbl(D))})`}</button>` : '') + '</div>';
  }).join('');
  w.innerHTML = `<div class="set-box"><div class="set-bar"><b>⌨ 단축키 바꾸기</b><button type="button" class="sim-btn" data-ky="x">✕</button></div>
    <div class="tp-none">[바꾸기]를 누르고 새 글쇠를 누르면 그 기능이 그 글쇠로 옮겨 갑니다(Esc 취소). 원래 글쇠는 쉽니다 — 한 글쇠에 한 기능.
      🎮 조종 장치 동작에도 글쇠를 줄 수 있습니다(안드로이드에서 키로 올라오는 조종 장치 버튼도 여기서). 조이스틱 버튼 · 축 배정은 🎮 조종 장치 설정에서 합니다.${kbdShortcuts ? '' : '<br><b>⚠ 키보드 단축키가 꺼져 있습니다</b> — 기본 글쇠 · 옮긴 글쇠는 ⚙ 설정 · 조종 장치에서 켜야 듣습니다(동작에 준 글쇠는 듣습니다).'}</div>
    <div class="ky-msg" data-kyv="msg">${escHtml(keysUi.msg)}</div>
    <div class="ky-list">${rows}</div>
    <div class="ky-btns"><button type="button" class="sim-btn" data-ky="reset">모두 처음대로</button></div></div>`;
  w.querySelector('.set-box').scrollTop = st;
}
// ⚙ 설정 🎮 조종 탭 · CDU 조종장치의 한 줄(33-train4.js SET_ROWS)
setRowAdd({ id: 'keys', t: '단축키 바꾸기', cat: 'ctl', ctl: '키보드', go: '⌨ 단축키 바꾸기', close: 1, do: () => keysOpen(true),
  sub: () => { const n = Object.keys(keyRemap.map).length; return `${n ? `바꾼 글쇠 ${n}개 · ` : ''}기능 · 조종 장치 동작마다 내 글쇠`; } }, 'stickK');
appRegister({ keysOpen });
