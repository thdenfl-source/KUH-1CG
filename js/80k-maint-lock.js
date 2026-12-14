'use strict';
// ══ 🔧 MAINTENANCE — 🔒 기록 비밀번호(HUMS 를 불러와 저장할 때 넣고 · 지울 때 그 비밀번호를 알아야 지운다) · 🗑 여럿 골라 지우기
//                    · 🌐 비행시간 웹에 남기기(호기별 OH · FH · Landing · 점검 잔여를 공유 비밀번호로 암호화해 인터넷 중계에 남긴다 — 어느 기기에서든 본다) ══
// 비밀번호는 글 그대로 두지 않는다 — PBKDF2 지문(소금 · 횟수 · 값)만 이 기기(localStorage mtPw)와 기록(보관함 meta · 기록 폴더 요약 .json 의 lock)에 둔다.
// 웹에 남기는 것은 비행시간 표(mtHours)뿐 — HUMS 자료 · 위치 · 비행 기록은 보내지 않는다. 공유 비밀번호에서 만든 열쇠로 AES-GCM 암호화(00-link rtcPack)하고,
//   주제(topic)도 비밀번호에서 만든다(비밀번호를 모르면 찾지도 읽지도 못한다). 이 기기에는 비밀번호가 아니라 만든 열쇠만 둔다(localStorage mtSync).
//   공용 중계(MQTT · 00-link mqLink)가 남겨 두는 글이므로 늘 남는다고 장담하지 못한다 — 기기마다 받으면 이 기기에도 남고, 이 기기가 더 새 값이면 다시 올린다.
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  appStyleAdd('maint-lock', String.raw`
#mt-wrap[style*="flex"] ~ .ui-dlg-back { z-index: 2147483300; }
#mt-wrap .mt-ar-list td.ck, #mt-wrap .mt-ar-list th.ck { width: 26px; text-align: center; }
#mt-wrap .mt-ar-list input[type=checkbox] { width: 16px; height: 16px; accent-color: #ffb15a; }
#mt-wrap .mt-hrw table td, #mt-wrap .mt-hrw table th { white-space: nowrap; }
#mt-wrap .mt-hrw .mt-tools { margin-top: 8px; }
`);
  const PW_KEY = 'mtPw', SY_KEY = 'mtSync', PW_N = 100000, SY_N = 150000, PW_MIN = 4;
  const SY_SALT_K = 'shinesong-mt-hours-v1', SY_SALT_T = 'shinesong-mt-topic-v1', SY_TOP = 'shinesong/mthr/v1/';
  const _hex = u => [...u].map(b => b.toString(16).padStart(2, '0')).join('');
  const _enc = s => new TextEncoder().encode(s);

  // ── 🔒 기록 비밀번호 — 잠금 { s: 소금(b64) · n: 횟수 · h: 지문(hex) } ──
  async function _pwMake(pw) { const s = crypto.getRandomValues(new Uint8Array(16)); return { s: _u8b64(s), n: PW_N, h: _hex(await pbkdf2Bits(pw, s, PW_N)) }; }
  async function _pwOk(pw, L) { try { return !!L && _hex(await pbkdf2Bits(pw, _b64u8(L.s), L.n || PW_N)) === L.h; } catch (e) { _swallow(e); return false; } }
  const _lockOk = L => !!(L && typeof L.s === 'string' && typeof L.h === 'string');
  const mtPwLock = () => { const L = lsJson(PW_KEY, null); return _lockOk(L) ? L : null; };
  const _lkId = L => L.s + L.h;
  // 불러올 때 — 비밀번호가 없으면 새로 정하고(두 번) · 있으면 맞는지 본다(세 번까지) → 잠금 · 그만두면 null
  async function mtPwAsk(why = '저장') {
    const L = mtPwLock();
    if (!L) {
      for (;;) {
        const a = await uiPrompt(`🔒 기록 비밀번호를 정하세요(${PW_MIN}자 이상) — ${why}하는 비행 기록에 걸리고, 지울 때 이 비밀번호를 알아야 지웁니다.\n잊으면 지울 수 없습니다(보기 · 열기는 그대로).`, '', { password: true, okText: '다음' });
        if (a == null) return null;
        if (a.length < PW_MIN) { await uiAlert(`비밀번호는 ${PW_MIN}자 이상이어야 합니다.`); continue; }
        const b = await uiPrompt('🔒 한 번 더 넣으세요(확인).', '', { password: true });
        if (b == null) return null;
        if (a !== b) { await uiAlert('두 번 넣은 비밀번호가 다릅니다 — 다시 정하세요.'); continue; }
        const N = await _pwMake(a); lsSetJson(PW_KEY, N); return N;
      }
    }
    for (let i = 0; i < 3; i++) {
      const p = await uiPrompt(`🔒 기록 비밀번호를 넣으세요 — ${why}하는 비행 기록에 걸립니다(지울 때 필요).${i ? `\n⚠ 맞지 않습니다(${i}/3).` : ''}`, '', { password: true });
      if (p == null) return null;
      if (await _pwOk(p, L)) return L;
    }
    await uiAlert('비밀번호가 세 번 맞지 않았습니다.');
    return null;
  }
  // 🔑 비밀번호 바꾸기 — 지금 것을 알아야 · 이 기기 보관함의 같은 잠금 기록도 새 잠금으로
  async function mtPwChange() {
    const L = mtPwLock();
    if (L) {
      const p = await uiPrompt('🔑 지금 기록 비밀번호를 넣으세요.', '', { password: true });
      if (p == null) return false;
      if (!await _pwOk(p, L)) { _mtSay('비밀번호가 맞지 않아 바꾸지 않았습니다.', true); return false; }
      lsDel(PW_KEY);
    }
    const N = await mtPwAsk('저장');
    if (!N) { if (L) lsSetJson(PW_KEY, L); _mtSay('비밀번호를 바꾸지 않았습니다.'); return false; }
    const n = L ? await mtStoreRelock(_lkId(L), N) : 0;
    _mtSay(`🔑 기록 비밀번호를 ${L ? '바꿨습니다' : '정했습니다'}${n ? ` — 이 기기 보관함의 비행 ${n}개도 새 비밀번호로` : ''}.`);
    _mtBody();
    return true;
  }
  // 이 비행의 잠금 — 보관함 → 기록 폴더 → 이 기기 비밀번호(예전 기록 · 엔진 추세에만 있는 것)
  const _lockOf = id => mtStoreLock(id) || ((_mtRec.data.get(id) || {}).lock) || mtPwLock();

  // ── 🗑 지우기 — 하나든 여럿이든 비밀번호 한 번(잠긴 것이 있으면) · 없으면 한 번 묻는다 → 지운 수 ──
  async function mtRecDelMany(ids) {
    ids = [...new Set(ids || [])].filter(Boolean); if (!ids.length) { _mtSay('지울 비행을 고르세요(☑).'); return 0; }
    const lk = new Map(ids.map(id => [id, _lockOf(id)])), locks = new Map();
    lk.forEach(L => { if (_lockOk(L)) locks.set(_lkId(L), L); });
    const where = '엔진 추세 · 이 기기 보관함' + (_mtRec.dir && _mtRec.perm === 'granted' ? ' · 기록 폴더의 파일' : '');
    let ok = ids;
    if (locks.size) {
      const p = await uiPrompt(`🔒 비행 기록 ${ids.length}개를 지웁니다(${where}) — 저장할 때 넣은 기록 비밀번호를 넣으세요.`, '', { password: true, okText: '🗑 지우기' });
      if (p == null) { _mtSay('지우지 않았습니다.'); return 0; }
      const good = new Set(); for (const [k, L] of locks) if (await _pwOk(p, L)) good.add(k);
      ok = ids.filter(id => { const L = lk.get(id); return !_lockOk(L) || good.has(_lkId(L)); });
      if (!ok.length) { _mtSay('🔒 비밀번호가 맞지 않아 지우지 않았습니다.', true); return 0; }
    } else if (!await uiConfirm(`비행 기록 ${ids.length}개를 지울까요?(${where})`, { okText: '🗑 지우기', cancelText: '그만두기' })) { _mtSay('지우지 않았습니다.'); return 0; }
    let box = 0, file = 0;
    for (const id of ok) {
      const s = mtTrendAll().find(x => x.id === id) || mtStoreSum(id); mtTrendDel(id);
      if (s && await mtRecRm(s)) file++;
      if (await mtStoreDel(id)) box++;
    }
    const kept = ids.length - ok.length;
    _mtSay(`🗑 비행 기록 ${ok.length}개를 지웠습니다(엔진 추세${box ? ` · 이 기기 보관함 ${box}` : ''}${file ? ` · 기록 폴더 파일 ${file}` : ''})${kept ? ` · 비밀번호가 다른 기록 ${kept}개는 남겼습니다` : ''}.`, kept > 0);
    _mtRender();
    return ok.length;
  }
  // 📅 기록 조회 — 고른 비행(☑) · 모두 고르기
  const _arCks = () => [..._mtWin.el().querySelectorAll('.mt-ar-list input[data-mtck]')];
  function mtArSel(v, b) {
    if (v === 'all') { _arCks().forEach(c => { c.checked = !!b.checked; }); return; }
    if (v === 'xs') return mtRecDelMany(_arCks().filter(c => c.checked).map(c => c.dataset.mtck));
    if (v === 'pw') return mtPwChange();
  }

  // ── 🌐 비행시간 웹에 남기기 ──
  const _sy = { links: null, tp: '', k: '', rx: 0, tx: 0, got: false, T: 0, err: '' };
  const mtSyncOn = () => { const c = lsJson(SY_KEY, null); return c && typeof c.k === 'string' && typeof c.tp === 'string' ? c : null; };
  function _syOpen() {
    const c = mtSyncOn(); if (!c) return null;
    if (_sy.links && _sy.tp === c.tp) return _sy.links;
    _syClose(); _sy.tp = c.tp; _sy.k = c.k; _sy.got = false;
    const on = (t, x) => { if (t === _sy.tp && x) _syRx(x); };
    _sy.links = typeof window._teamLinkFactory === 'function' ? [window._teamLinkFactory(on)] : rtcMqttUrls().map(url => mqLink({ kind: 'mthr', cid: 'ssh', url, backMs: 3000, onMsg: on }));   // 검사는 가짜 중계
    _sy.links.forEach(L => L.sub(_sy.tp));
    return _sy.links;
  }
  function _syClose() { if (_sy.links) _sy.links.forEach(L => { try { L.close(); } catch (e) { _swallow(e); } }); _sy.links = null; _sy.tp = ''; }
  // 받은 표 — 호기마다 더 새것(u)으로 · 이 기기가 더 새것이면 다시 올린다
  async function _syRx(x) {
    let o; try { o = await rtcUnpack(_sy.k, x); } catch (e) { _swallow(e); _sy.err = '받은 글을 풀지 못했습니다(비밀번호가 다른 기기)'; return; }
    if (!o || o.v !== 1 || !o.hours || typeof o.hours !== 'object') return;
    _sy.rx = Date.now(); _sy.got = true; _sy.err = '';
    const all = lsJson(MT_HR_KEY, {}) || {}; let got = 0, mine = 0;
    const fx = mtTailFixer();   // 다른 기기가 옛 호기 이름으로 올린 것은 새 이름으로(KUH-1CG 저장소)
    for (const [t0, E] of Object.entries(o.hours)) { const t = fx(t0); if (E && typeof E === 'object' && (+E.u || 0) > (+(all[t] || {}).u || 0)) { all[t] = E; got++; } }
    for (const [t, E] of Object.entries(all)) if (E && (+E.u || 0) > (+((o.hours[t] || {}).u) || 0)) mine++;
    if (got) { lsSetJson(MT_HR_KEY, all); if (_mtWin.isOpen()) _mtBody(); }
    if (mine) _sySoon(0);
    else if (_mtWin.isOpen() && _mt.tab === 'ar') _mtBody();
  }
  async function mtSyncPush() {
    if (!_syOpen()) return false;
    const all = lsJson(MT_HR_KEY, {}) || {};
    let txt; try { txt = await rtcPack(_sy.k, { v: 1, t: Date.now(), hours: all }, true); } catch (e) { _swallow(e); return false; }
    _sy.links.forEach(L => L.pub(_sy.tp, txt, true, true));
    _sy.tx = Date.now();
    return true;
  }
  function _sySoon(ms = 1500) { if (!mtSyncOn()) return; clearTimeout(_sy.T); _sy.T = setTimeout(mtSyncPush, ms); }
  appHook('mtHours', () => _sySoon());   // 80e 비행시간 저장 — 고치면 올린다
  // 🔧 MAINTENANCE 로 들어올 때(80b mtShow) — 켜 두었으면 받는다
  function mtSyncStart() { if (_syOpen() && _mtWin.isOpen() && _mt.tab === 'ar') _mtBody(); }
  async function mtSyncSet() {
    const p = await uiPrompt('🌐 비행시간 공유 비밀번호 — 다른 기기 · 컴퓨터에서도 같은 비밀번호를 넣으면 호기별 비행시간 · 잔여를 봅니다.\n(6자 이상 · 비행시간 표만 이 비밀번호로 암호화해 인터넷 중계에 남깁니다 — HUMS 자료 · 위치는 보내지 않습니다)', '', { password: true, okText: '🌐 켜기' });
    if (p == null) return false;
    if (p.length < 6) { _mtSay('공유 비밀번호는 6자 이상이어야 합니다.', true); return false; }
    _mtSay('🌐 열쇠를 만드는 중…');
    const [k, t] = await Promise.all([pbkdf2Bits(p, _enc(SY_SALT_K), SY_N, 256), pbkdf2Bits(p, _enc(SY_SALT_T), SY_N, 128)]);
    lsSetJson(SY_KEY, { k: _u8b64(k), tp: SY_TOP + _hex(t) });
    _syOpen(); _sySoon(4000);   // 남아 있는 표를 먼저 받고(더 새것만 고친다) 이 기기 표를 올린다
    _mtSay('🌐 비행시간 웹 남기기를 켰습니다 — 같은 비밀번호를 넣은 기기끼리 호기별 비행시간 · 잔여를 나눕니다.');
    _mtBody();
    return true;
  }
  function mtSyncClick(v) {
    if (v === 'on') return mtSyncSet();
    if (v === 'get') { _syClose(); _syOpen(); _sySoon(4000); _mtSay('🌐 웹에 남은 비행시간을 다시 받는 중…'); return; }
    if (v === 'off') { _syClose(); lsDel(SY_KEY); _mtSay('🌐 비행시간 웹 남기기를 껐습니다(이 기기의 비행시간은 그대로 · 웹에 남은 글은 공용 중계가 둡니다).'); _mtBody(); }
  }

  // ── ⏱ 호기별 비행시간 · 잔여(📅 기록 조회 맨 위 — 비행을 열지 않아도) ──
  const _Z = { min: { oh: 0, fh: 0, ldg: 0 }, cyc: [0, 1].map(() => ({ st: 0, fc: 0, pc: 0, run: 0 })) };
  const _ago = t => { const s = Math.round((Date.now() - t) / 1000); return s < 60 ? '방금' : s < 3600 ? `${Math.round(s / 60)}분 전` : new Date(t + 9 * 3600e3).toISOString().slice(5, 16).replace('T', ' '); };
  function mtHrWebHtml() {
    const all = lsJson(MT_HR_KEY, {}) || {}, tails = Object.keys(all).filter(t => t !== '?').sort();
    const rows = tails.map(t => {
      const E = _mtHrE(t, all), T = _mtHrTot(E, _Z, true), x = T.top;
      return `<tr><td><b>${escHtml(t)}</b></td><td class="n">${mtHm(T.oh)}</td><td class="n">${mtHm(T.fh)}</td><td class="n">${T.ldg ?? '—'}</td>
        <td>${x ? `${escHtml(x.what || '다음 점검')} <b class="${x.lv === 'exc' ? 'mt-exc' : x.lv === 'cau' ? 'mt-cau' : ''}">${mtInsFmt(x.u, x.rem)}</b>` : '<span class="mt-dim">점검 시기 없음</span>'}</td>
        <td class="mt-dim">${all[t] && all[t].u ? _ago(all[t].u) : ''}</td></tr>`; }).join('');
    const c = mtSyncOn(), b = (k, l, cl = '') => `<button type="button" class="mt-btn ${cl}" data-mt="ar:sy:${k}">${l}</button>`;
    const st = !c ? `<span class="mt-dim">🌐 웹 남기기 꺼짐 — 켜면 공유 비밀번호로 암호화해 남기고, 어느 기기에서든 같은 비밀번호로 봅니다.</span>${b('on', '🌐 웹에 남기기 켜기', 'mt-hot')}`
      : `<span>🌐 웹 남기기 켬 — ${_sy.got ? `받음 ${_ago(_sy.rx)}` : '받는 중(남은 글이 없으면 이 기기 표를 올립니다)'}${_sy.tx ? ` · 올림 ${_ago(_sy.tx)}` : ''}${_sy.err ? ` · <span class="mt-exc">⚠ ${escHtml(_sy.err)}</span>` : ''}</span>${b('get', '🔄 다시 받기')}${b('off', '끄기')}`;
    return `<div class="mt-card mt-hrw"><h3>⏱ 호기별 비행시간 · 잔여</h3>
      ${tails.length ? `<div class="mt-scroll"><table><tr><th>호기</th><th class="n">OH</th><th class="n">FH</th><th class="n">Landing</th><th>가장 급한 점검 · 잔여</th><th>고친 때</th></tr>${rows}</table></div>`
        : '<span class="mt-dim">아직 적은 비행시간이 없습니다 — 비행을 열고 ⏱ 비행시간 관리에서 이전 누계 · 점검 시기를 적으세요.</span>'}
      <div class="mt-tools">${st}</div>
      <div class="mt-note">공용 인터넷 중계에 남기는 것이라 늘 남는다고 장담하지 못합니다 — 기기마다 받은 값은 그 기기에도 남고, 더 새 값을 가진 기기가 다시 올립니다.</div></div>`;
  }
  Object.assign(self, { mtPwLock, mtPwAsk, mtPwChange, mtRecDelMany, mtArSel, mtSyncOn, mtSyncPush, mtSyncStart, mtSyncClick, mtHrWebHtml });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
