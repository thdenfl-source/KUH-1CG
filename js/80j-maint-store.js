'use strict';
// ══ 🔧 MAINTENANCE — 비행 보관함(이 기기에 날짜별로 계속 저장) · 📅 기록 조회 ══
// HUMS 를 열면 비행마다 자료 전체(읽어 낸 비행 값 · 진동 · HUMS 자체 기록 — 다시 열면 모든 탭이 그대로)를 이 기기에 저절로 저장한다.
//   · 이 기기 보관함(브라우저 저장소 IndexedDB mtStore — 크롬 · 엣지 · 사파리 · 태블릿 모두) — 늘. 브라우저가 지우지 않게 '계속 보관'을 청한다.
//   · 기록 폴더(크롬 · 엣지 PC — 80c-maint-rec.js) — 골라 두었으면 그 폴더에도 호기/날짜/ 아래에 요약(.json)과 자료(.hums.gz)를 쓴다.
//     폴더에만 있는 비행(다른 브라우저 · 컴퓨터에서 저장)도 목록에 보이고 열 때 폴더에서 읽는다 · 보관함에만 있는 비행은 폴더가 열리면 폴더에 채운다.
// 🔧 MAINTENANCE 로 들어올 때(mtShow) 보관함과 기록 폴더를 다시 잇고, 📅 기록 조회에서 호기 · 달력(날짜)으로 찾아 다시 연다(다시 분석 — 지금 기준으로).
// 자료는 이 기기 안에만 둔다 — 어디로도 보내지 않는다. 화면 틀 · 누름은 80b-maint-ui.js(MT_PAGE ar · _mtClick ar:).
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  appStyleAdd('maint-store', String.raw`
#mt-wrap .mt-ar-top { display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: center; }
#mt-wrap .mt-ar-mon { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; margin-bottom: 8px; }
#mt-wrap .mt-ar-mon .mt-btn { padding: 2px 8px; font-size: 12px; }
#mt-wrap .mt-cal { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; max-width: 560px; }
#mt-wrap .mt-cal > span { text-align: center; font-size: 11px; color: #7f93a5; }
#mt-wrap .mt-cal > span:first-child { color: #ff8f8f; }
#mt-wrap .mt-cal-d { min-height: 42px; border: 1px solid #1d2a36; border-radius: 6px; background: #0a1118; color: #5c6f80; font: inherit; font-size: 12px;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; padding: 2px; }
#mt-wrap .mt-cal-d.has { color: #d7e3ee; border-color: #2f4a62; background: #10202e; cursor: pointer; }
#mt-wrap .mt-cal-d.has:hover { border-color: #4fc3f7; }
#mt-wrap .mt-cal-d.on { border-color: #ffb15a; background: rgba(255,177,90,0.16); color: #ffd9a8; }
#mt-wrap .mt-cal-d i { font-style: normal; font-size: 11px; color: #4fc3f7; }
#mt-wrap .mt-cal-d.on i { color: #ffd9a8; }
#mt-wrap .mt-ar-list td .mt-btn { padding: 2px 8px; font-size: 12px; }
#mt-wrap .mt-ar-drop { display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: center; margin-bottom: 12px; border-color: #2f4a62; }
`);

  const MS_DB = 'kuhStore', MS_KEYS = ['id', 'name', 'tail', 'ident', 'day', 'file', 'H', 'V', 'log', 'files'];
  const _ms = { db: null, ready: null, list: [], mon: '', day: '', persist: null, err: '' };

  // ── 이 기기 보관함(IndexedDB) — meta: 비행마다 요약 { id, ac, day, name, saved, size, sum } · data: id → 자료(압축) ──
  function _msOpen() {
    return _ms.db || (_ms.db = new Promise(ok => {
      let q; try { q = indexedDB.open(MS_DB, 1); } catch (e) { _swallow(e); ok(null); return; }
      q.onupgradeneeded = () => { const d = q.result; d.createObjectStore('meta', { keyPath: 'id' }); d.createObjectStore('data'); };
      q.onsuccess = () => { const d = q.result; d.onversionchange = () => { d.close(); _ms.db = null; }; ok(d); };
      q.onerror = () => { _ms.db = null; ok(null); }; q.onblocked = () => { _ms.db = null; ok(null); };
    }));
  }
  // 한 거래 — fn(tx) 가 돌려준 요청의 값(읽기) · 못 하면 던진다(자리 모자람 등)
  async function _msTx(stores, mode, fn) {
    const d = await _msOpen(); if (!d) throw new Error('이 브라우저의 저장소를 열지 못했습니다');
    return new Promise((ok, no) => {
      let tx, r; try { tx = d.transaction(stores, mode); r = fn(tx); } catch (e) { no(e); return; }
      tx.oncomplete = () => ok(r && typeof r === 'object' && 'readyState' in r ? r.result : r);
      tx.onerror = () => no(tx.error || new Error('저장소 오류')); tx.onabort = () => no(tx.error || new Error('저장을 끝내지 못했습니다'));
    });
  }
  // (KUH-1CG 저장소) 보관함을 shinesong 과 나눈다 — 예전에는 같은 주소의 shinesong 과 IndexedDB 'mtStore' 를 함께 써서
  //   shinesong 이 판 번호를 올리면(업데이트) 이 앱이 보관함을 열지 못할 수 있었다. 이제 'kuhStore' 에 따로 두고,
  //   처음 한 번 옛 'mtStore' 의 비행을 옮겨 온다(옛 것은 shinesong 몫 — 지우지 않는다 · 판 번호를 주지 않고 열어 어느 판이든 읽는다).
  async function _msMoveOld() {
    if (lsGet('kuh.storeMoved')) return 0;
    let none = false;
    const old = await new Promise(ok => {
      let q; try { q = indexedDB.open('mtStore'); } catch (e) { _swallow(e); ok(null); return; }
      q.onupgradeneeded = () => { none = true; try { q.transaction.abort(); } catch (e) { _swallow(e); } };   // 없던 것 — 만들지 않는다
      q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); q.onblocked = () => ok(null);
    });
    if (!old) { if (none) lsSet('kuh.storeMoved', '1'); return 0; }
    const rd = (st, fn) => new Promise((ok, no) => { try { const r = fn(old.transaction(st, 'readonly').objectStore(st)); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); } catch (e) { no(e); } });
    let n = 0;
    try {
      if (old.objectStoreNames.contains('meta') && old.objectStoreNames.contains('data')) {
        const metas = await rd('meta', S => S.getAll()), have = new Set(await _msTx(['meta'], 'readonly', tx => tx.objectStore('meta').getAllKeys()) || []);
        for (const m of metas || []) {
          if (!m || typeof m.id !== 'string' || !m.sum || have.has(m.id)) continue;
          const buf = await rd('data', S => S.get(m.id)); if (!buf) continue;
          await _msTx(['meta', 'data'], 'readwrite', tx => { tx.objectStore('data').put(buf, m.id); tx.objectStore('meta').put(m); }); n++;
        }
      }
      lsSet('kuh.storeMoved', '1');
    } catch (e) { _swallow(e); } finally { try { old.close(); } catch (e) { _swallow(e); } }
    return n;
  }
  // 처음 한 번 — 보관함 목록을 읽는다(🔧 MAINTENANCE 로 들어올 때 · 80c 가 폴더를 읽기 전에도 기다린다)
  function mtStoreInit() {
    return _ms.ready || (_ms.ready = (async () => {
      await kuhSafeWait();   // 업데이트 전 자동 보관본을 먼저(90-kuh.js)
      try { _ms.moved = await _msMoveOld(); } catch (e) { _swallow(e); }
      try { const L = await _msTx(['meta'], 'readonly', tx => tx.objectStore('meta').getAll()); _ms.list = Array.isArray(L) ? L.filter(m => m && m.sum) : []; }
      catch (e) { _swallow(e); _ms.err = e.message; _ms.list = []; }
      try { if (navigator.storage && navigator.storage.persisted) _ms.persist = await navigator.storage.persisted(); } catch (e) { _swallow(e); }
      await mtStoreRetail();   // (KUH-1CG 저장소 — 누적 관리) 바꾼 호기 이름을 보관함 요약에도
      try { await mtTrendFill(_ms.list.map(m => m.sum)); } catch (e) { _swallow(e); }   // 보관함에 있는데 추세에 없는 비행(예전 400 상한에 밀려난 것)을 다시 채운다
      if (_mtWin.isOpen() && (!_mtF() || _mt.tab === 'ar')) _mtRender();
      return _ms.list.length;
    })());
  }
  // (KUH-1CG 저장소) 호기 이름 바꾸기(80b mtTlRen) — 보관함 요약(meta)의 호기 · 이름을 새 이름으로 → 바꾼 수
  //   자료(data)의 F.tail 은 그대로 두고 열 때 고친다(mtStoreOpen) — 큰 자료를 다시 묶지 않는다
  function _msRenName(n, a, b) { return typeof n === 'string' && a && n.startsWith(a + ' ') ? b + n.slice(a.length) : n; }
  async function mtStoreRetail() {
    const fx = mtTailFixer(); if (!fx.any) return 0;
    const ch = [];
    _ms.list.forEach(m => { const a = m.sum.tail, b = fx(a); if (b && b !== a) { m.sum = { ...m.sum, tail: b }; m.name = _msRenName(m.name, a, b); ch.push(m); } });
    if (ch.length) try { await _msTx(['meta'], 'readwrite', tx => ch.forEach(m => tx.objectStore('meta').put(m))); } catch (e) { _swallow(e); }
    return ch.length;
  }
  // 브라우저가 자리 모자랄 때 지우지 않게 — 처음 저장할 때 한 번 청한다(크롬은 대개 묻지 않고 정한다)
  async function _msPersist() {
    if (_ms.persist || _ms.asked) return; _ms.asked = true;
    try { if (navigator.storage && navigator.storage.persist) _ms.persist = await navigator.storage.persist(); } catch (e) { _swallow(e); }
  }

  // ── 자료 묶기 · 풀기 — JSON(NaN · ±Infinity 도 그대로) → gzip(되는 곳) ──
  async function mtStorePack(F) {
    const o = { kind: 'mt-data', v: 1 }; MS_KEYS.forEach(k => { if (F[k] !== undefined) o[k] = F[k]; });
    const txt = JSON.stringify(o, (k, v) => typeof v === 'number' && !Number.isFinite(v) ? { $n: String(v) } : v);
    if (typeof CompressionStream !== 'function') return new Blob([txt], { type: 'application/json' });
    return new Response(new Blob([txt]).stream().pipeThrough(new CompressionStream('gzip'))).blob();
  }
  async function mtStoreUnpack(blob) {
    const h = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
    const txt = h[0] === 0x1f && h[1] === 0x8b ? await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).text() : await blob.text();
    const o = JSON.parse(txt, (k, v) => v !== null && typeof v === 'object' && typeof v.$n === 'string' && !Array.isArray(v) ? Number(v.$n) : v);
    return o && o.kind === 'mt-data' && o.H && Array.isArray(o.H.pts) && o.H.pts.length && typeof o.id === 'string' ? o : null;
  }

  // ── 저장 — 비행들(F · 분석까지 끝난)을 보관함에 · 기록 폴더(있으면)에 · 엔진 추세에 ──
  //   ask: 💾 누름(폴더 허용을 묻거나 고르게 한다) · 없으면 저절로(이미 허용된 폴더만) → { n, idb, dir(폴더 손잡이 · 고르지 않음 null · 못 씀 undefined), err }
  //   lock: 🔒 기록 비밀번호 잠금(80k — 지울 때 확인) · 안 주면 이 기기 비밀번호 · 이미 잠긴 비행은 그 잠금을 그대로 둔다(다시 저장으로 풀지 못하게)
  async function mtStoreSave(Fs, { ask = false, lock } = {}) {
    Fs = (Fs || []).filter(F => F && F.sum && F.H); const out = { n: Fs.length, idb: false, dir: undefined, err: '' };
    if (!Fs.length) return out;
    const B = new Map(), now = new Date().toISOString(), lk0 = lock === undefined ? mtPwLock() : lock;
    await _ms.ready;
    const lkOf = F => mtStoreLock(F.id) || ((_mtRec.data.get(F.id) || {}).lock) || lk0 || undefined;
    for (const F of Fs) { try { B.set(F.id, await mtStorePack(F)); } catch (e) { _swallow(e); } }
    try {
      const rows = [];
      for (const F of Fs) { const b = B.get(F.id); if (b) rows.push([F, await b.arrayBuffer()]); }
      await _msTx(['meta', 'data'], 'readwrite', tx => rows.forEach(([F, buf]) => {
        tx.objectStore('data').put(buf, F.id);
        tx.objectStore('meta').put(_msMeta(F, buf, now, lkOf(F)));
      }));
      rows.forEach(([F, buf]) => { const m = _msMeta(F, buf, now, lkOf(F)); _ms.list = _ms.list.filter(x => x.id !== F.id); _ms.list.push(m); });
      out.idb = rows.length > 0; _ms.err = '';
      _msPersist();
    } catch (e) { _swallow(e); out.err = e && e.name === 'QuotaExceededError' ? '이 기기 저장 공간이 모자랍니다' : e.message; _ms.err = out.err; }
    const dir = ask ? await mtRecDirAsk() : await mtRecDirNow();
    out.dir = dir;
    if (dir) {
      try { for (const F of Fs) await mtRecPut(dir, _msRec(_mt.ac, now, F.sum, lkOf(F)), B.get(F.id)); await mtBkSync(); }
      catch (e) { _swallow(e); out.dir = undefined; out.err = (out.err ? out.err + ' · ' : '') + '기록 폴더에 쓰지 못함(' + e.message + ')'; }
    }
    if (out.idb || out.dir) mtTrendPutAll(Fs.map(F => F.sum));
    return out;
  }
  function _msMeta(F, buf, now, lock) { const m = { id: F.id, ac: _mt.ac, day: F.day || mtRecDay(F.sum.t0), name: F.name, saved: now, size: buf.byteLength, sum: F.sum }; if (lock) m.lock = lock; return m; }
  function _msRec(ac, saved, sum, lock) { const r = { kind: 'mt-flight', v: 1, ac, saved, sum }; if (lock) r.lock = lock; return r; }
  // 🔒 이 비행의 잠금(보관함) · 비밀번호를 바꾸면 같은 잠금의 비행을 새 잠금으로(80k mtPwChange) → 바꾼 수
  const mtStoreLock = id => { const m = _ms.list.find(x => x.id === id); return m && m.lock || null; };
  async function mtStoreRelock(oldId, lock) {
    const L = _ms.list.filter(m => m.lock && m.lock.s + m.lock.h === oldId); if (!L.length) return 0;
    L.forEach(m => { m.lock = lock; });
    try { await _msTx(['meta'], 'readwrite', tx => L.forEach(m => tx.objectStore('meta').put(m))); } catch (e) { _swallow(e); return 0; }
    const d = await mtRecDirNow();
    if (d) for (const m of L) { try { const x = _mtRec.data.get(m.id); await mtRecPut(d, _msRec(m.ac, m.saved, m.sum, lock), null); if (x) x.lock = lock; } catch (e) { _swallow(e); break; } }
    return L.length;
  }
  // 저장한 곳 글(알림 줄)
  function mtStoreWhere(r) {
    const at = []; if (r.idb) at.push('이 기기 보관함'); if (r.dir) at.push(`기록 폴더 '${r.dir.name}'`);
    return at.join(' · ');
  }

  // ── 보관함 + 기록 폴더에만 있는 비행 → 목록(이 기종) ──
  function mtStoreList(ac = _mt.ac) {
    const m = new Map(), fx = mtTailFixer(), sumOf = x => { const t = fx(x.tail); return t === x.tail ? x : { ...x, tail: t }; };   // 바꾼 호기 이름(KUH-1CG 저장소)
    _ms.list.forEach(x => { if (x.ac === ac || !x.ac) m.set(x.id, { ...x, idb: true }); });
    for (const [id, x] of _mtRec.data) {
      if (m.has(id)) m.get(id).dir = true;
      else if ((x.ac || 'aw189') === ac) m.set(id, { id, ac, day: mtRecDay(x.sum.t0), name: '', saved: '', size: 0, sum: sumOf(x.sum), dir: true, lock: x.lock });
    }
    return [...m.values()].sort((a, b) => a.sum.t0 - b.sum.t0);
  }
  async function _msGet(id) {
    let buf = null; try { buf = await _msTx(['data'], 'readonly', tx => tx.objectStore('data').get(id)); } catch (e) { _swallow(e); }
    if (buf) return mtStoreUnpack(new Blob([buf]));
    const f = await mtRecDataFile(id); return f ? mtStoreUnpack(f) : null;   // 기록 폴더에만 있는 비행
  }
  // 저장한 비행 다시 열기 → 연 수 — 지금 기준으로 다시 분석해 열어 둔 비행에 넣는다(모든 탭)
  async function mtStoreOpen(ids) {
    _mtSay('📅 저장한 비행을 여는 중…');
    const Fs = [], bad = [], fx = mtTailFixer();
    for (const id of ids) {
      let F = null; try { F = await _msGet(id); } catch (e) { _swallow(e); }
      if (!F) { bad.push(id); continue; }
      const t = fx(F.tail); if (t && t !== F.tail) { F.name = _msRenName(F.name, F.tail, t); F.tail = t; }   // 바꾼 호기 이름으로(KUH-1CG 저장소)
      try { F.A = mtAnalyze(F.H); F.sum = mtSummary(F, F.A); Fs.push(F); } catch (e) { _swallow(e); bad.push(id); }
    }
    if (!Fs.length) { _mtSay('저장한 자료를 열지 못했습니다' + (_mtRec.dir && _mtRec.perm !== 'granted' ? ' — 기록 폴더 허용이 필요합니다(🔓 폴더 열기)' : '') + '.', true); return 0; }
    const tl = Fs[Fs.length - 1].tail; if (tl && tl !== mtTl() && mtFleet().list.includes(tl)) mtTlGo(tl);   // 그 호기로(열어 둔 비행 고르기는 호기마다)
    _mtAdd(Fs);
    _mtSay(`📅 저장한 비행 ${Fs.length}개를 열었습니다(${Fs.map(F => F.name).join(' · ')})${bad.length ? ` · 열지 못함 ${bad.length}` : ''}.`);
    return Fs.length;
  }
  // 🔄 저장한 비행 다시 분석(80m 🏥 · 분석 강화) — 원자료를 지금 판으로 다시 분석해 엔진 추세 요약을 고친다(새 분석 값 s.ana 등) → { ok, bad }
  async function mtStoreResum(ids, prog) {
    const fx = mtTailFixer(), out = []; let ok = 0, bad = 0;
    for (let k = 0; k < ids.length; k++) {
      let F = null; try { F = await _msGet(ids[k]); } catch (e) { _swallow(e); }
      if (F) { try { const t = fx(F.tail); if (t) F.tail = t; F.A = mtAnalyze(F.H); F.sum = mtSummary(F, F.A); out.push(F.sum); ok++; } catch (e) { _swallow(e); bad++; } } else bad++;
      if (out.length >= 20) mtTrendPutAll(out.splice(0));
      if (prog && (k % 5 === 4 || k === ids.length - 1)) { prog(k + 1, ids.length); await new Promise(r => setTimeout(r, 0)); }
    }
    if (out.length) mtTrendPutAll(out);
    return { ok, bad };
  }
  // 보관함에서 지우기(80c mtRecDel 이 부른다 — 엔진 추세 · 기록 폴더 파일과 함께)
  async function mtStoreDel(id) {
    const had = _ms.list.some(m => m.id === id); _ms.list = _ms.list.filter(m => m.id !== id);
    try { await _msTx(['meta', 'data'], 'readwrite', tx => { tx.objectStore('meta').delete(id); tx.objectStore('data').delete(id); }); } catch (e) { _swallow(e); return false; }
    return had;
  }
  // (KUH-1CG 저장소) 🛟 자동 보관본 되살리기(80i) — 보관함 목록에서 빠졌지만 자료가 남아 있는 비행을 다시 목록에 → 되살린 수
  async function mtStoreMetaBack(metas) {
    await mtStoreInit();
    const have = new Set(_ms.list.map(m => m.id)), add = [];
    for (const m of metas || []) {
      if (!m || typeof m.id !== 'string' || !m.sum || have.has(m.id)) continue;
      let k = null; try { k = await _msTx(['data'], 'readonly', tx => tx.objectStore('data').getKey(m.id)); } catch (e) { _swallow(e); }
      if (k != null) add.push(m);
    }
    if (add.length) try { await _msTx(['meta'], 'readwrite', tx => add.forEach(m => tx.objectStore('meta').put(m))); _ms.list.push(...add); } catch (e) { _swallow(e); return 0; }
    return add.length;
  }
  const mtStoreSum = id => { const m = _ms.list.find(x => x.id === id) || _mtRec.data.get(id); return m ? m.sum : null; };
  // 기록 폴더가 열리면(80c mtRecRead 끝) — 보관함에만 있는 비행을 폴더에도 쓴다 → 쓴 수
  async function mtStoreDirSync() {
    await mtStoreInit();
    const d = _mtRec.dir; if (!d || _mtRec.perm !== 'granted') return 0;
    let n = 0;
    for (const m of _ms.list.slice()) {
      if (_mtRec.data.has(m.id)) continue;
      let buf = null; try { buf = await _msTx(['data'], 'readonly', tx => tx.objectStore('data').get(m.id)); } catch (e) { _swallow(e); }
      if (!buf) continue;
      try { await mtRecPut(d, _msRec(m.ac, m.saved, m.sum, m.lock), new Blob([buf])); n++; } catch (e) { _swallow(e); break; }
    }
    return n;
  }

  // ── 📅 기록 조회 탭 ──
  const _msHm = t => new Date(t + 9 * 3600e3).toISOString().slice(11, 16);
  const _msMb = b => b >= 1048576 ? (b / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(b / 1024)) + 'KB';
  const _msName = m => m.name || `${m.sum.tail} ${m.day} ${_msHm(m.sum.t0)} #${m.sum.ses ?? ''}`;
  function _msMine() { const tl = mtTl(), L = mtStoreList(); return { tl, L, mine: tl ? L.filter(m => m.sum.tail === tl) : L }; }
  // 고른 달 · 날 — 없거나 그 호기에 없으면 마지막 비행의 날로
  function _msPick(mine) {
    const days = new Set(mine.map(m => m.day)), last = mine.length ? mine[mine.length - 1].day : new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    if (!days.has(_ms.day)) { _ms.day = mine.length ? last : ''; _ms.mon = last.slice(0, 7); }
    if (!_ms.mon) _ms.mon = last.slice(0, 7);
  }
  function _msCal(mine) {
    const [Y, M] = _ms.mon.split('-').map(Number), first = new Date(Date.UTC(Y, M - 1, 1)).getUTCDay(), nd = new Date(Date.UTC(Y, M, 0)).getUTCDate(), cnt = {};
    mine.forEach(m => { if (m.day.startsWith(_ms.mon)) cnt[m.day] = (cnt[m.day] || 0) + 1; });
    const cells = ['일', '월', '화', '수', '목', '금', '토'].map(d => `<span>${d}</span>`);
    for (let i = 0; i < first; i++) cells.push('<b></b>');
    for (let d = 1; d <= nd; d++) {
      const k = `${_ms.mon}-${String(d).padStart(2, '0')}`, n = cnt[k] || 0;
      cells.push(`<button type="button" class="mt-cal-d ${n ? 'has' : ''} ${k === _ms.day ? 'on' : ''}" ${n ? `data-mt="ar:d:${k}" title="${k} — 비행 ${n}"` : 'disabled'}><b>${d}</b>${n ? `<i>✈${n}</i>` : ''}</button>`);
    }
    return `<div class="mt-cal" role="grid" aria-label="${Y}년 ${M}월">${cells.join('')}</div>`;
  }
  function mtArHtml() {
    const { tl, L, mine } = _msMine(); _msPick(mine);
    const others = {}; L.forEach(m => { if (tl && m.sum.tail !== tl) others[m.sum.tail] = (others[m.sum.tail] || 0) + 1; });
    const nIdb = _ms.list.filter(m => m.ac === _mt.ac || !m.ac).length, sz = _ms.list.reduce((s, m) => s + (m.size || 0), 0);
    const st = `<div class="mt-card mt-ar-top"><span>📱 <b>이 기기 보관함</b> — 비행 ${nIdb}개${sz ? ` · ${_msMb(sz)}` : ''}${_ms.persist ? ' · 계속 보관 켬' : ''}</span>
      <span class="mt-dim">HUMS 를 열면 비행마다 저절로 저장되고, 다음에 들어와도 여기서 호기 · 날짜로 찾아 다시 엽니다(모든 탭 그대로 · 이 기기 밖으로 보내지 않음).</span>
      ${_ms.err ? `<span class="mt-exc">⚠ ${escHtml(_ms.err)}</span>` : ''}
      <span>${mtPwLock() ? '🔒 기록 비밀번호 걸림(지울 때 필요)' : '🔓 기록 비밀번호 없음 — HUMS 를 열 때 정합니다'}</span><button type="button" class="mt-btn" data-mt="ar:sel:pw">🔑 비밀번호 ${mtPwLock() ? '바꾸기' : '정하기'}</button></div>${mtHrWebHtml()}`;
    const oth = Object.keys(others).sort();
    const othHtml = oth.length ? `<div class="mt-note">다른 호기의 기록: ${oth.map(t => `<button type="button" class="mt-btn" data-mt="ar:tl:${escHtml(t)}">${escHtml(t)} <i>✈${others[t]}</i></button>`).join(' ')}</div>` : '';
    if (!mine.length) return `${st}${mtRecBar()}<div class="mt-card"><h3>📅 ${escHtml(tl || '모든 호기')} — 저장한 비행이 없습니다</h3>
      📂 HUMS 열기로 이 호기의 HUMS 를 열면 비행마다 이 기기에 날짜별로 저장됩니다.${othHtml}</div>`;
    const mons = [...new Set(mine.map(m => m.day.slice(0, 7)))].sort(), [Y, M] = _ms.mon.split('-').map(Number);
    const day = mine.filter(m => m.day === _ms.day), open = new Set(_mt.F.map(f => f.id));
    const rows = day.map(m => { const s = m.sum, on = open.has(m.id);
      return `<tr><td class="ck"><input type="checkbox" data-mtck="${escHtml(m.id)}" aria-label="${escHtml(_msName(m))} 고르기"></td><td>${_msHm(s.t0)}</td><td class="n">${_mtMs(s.dur || 0)}</td><td class="n">${s.legs ?? '—'}</td><td class="n">${s.exc ? `<span class="mt-exc">${s.exc}</span>` : 0} · ${s.cau ? `<span class="mt-cau">${s.cau}</span>` : 0}</td>
        <td class="n">${s.fuel != null ? Math.round(s.fuel) : '—'}</td><td>${escHtml(_msName(m))}</td><td>${m.idb ? '📱' : ''}${m.dir ? '📁' : ''}${m.lock || mtPwLock() ? '🔒' : ''}</td>
        <td><button type="button" class="mt-btn ${on ? 'mt-done' : 'mt-hot'}" data-mt="ar:o:${escHtml(m.id)}">${on ? '▶ 보기' : '📂 열기'}</button>
        <button type="button" class="mt-btn" data-mt="ar:x:${escHtml(m.id)}" title="이 비행 기록을 지웁니다(이 기기 보관함 · 기록 폴더 · 엔진 추세 — 🔒 기록 비밀번호를 알아야)">🗑</button></td></tr>`; }).join('');
    return `${st}${mtRecBar()}
    <div class="mt-grid">
      <div class="mt-card"><h3>📅 ${escHtml(tl || '모든 호기')} — ${Y}년 ${M}월 · 저장한 비행 ${mine.length}개</h3>
        <div class="mt-ar-mon"><button type="button" class="mt-btn" data-mt="ar:m:-1" aria-label="앞 달">◀</button><button type="button" class="mt-btn" data-mt="ar:m:1" aria-label="다음 달">▶</button>
          ${mons.map(k => `<button type="button" class="mt-btn ${k === _ms.mon ? 'on' : ''}" data-mt="ar:mon:${k}">${k} <i>✈${mine.filter(m => m.day.startsWith(k)).length}</i></button>`).join('')}</div>
        ${_msCal(mine)}${othHtml}</div>
      <div class="mt-card"><h3>${_ms.day ? `${_ms.day} — 비행 ${day.length}개` : '날짜를 고르세요'}</h3>
        ${day.length ? `<div class="mt-tools"><button type="button" class="mt-btn mt-hot" data-mt="ar:od:${_ms.day}">📂 이 날 모두 열기</button>
          <button type="button" class="mt-btn" data-mt="ar:sel:xs" title="☑ 고른 비행 기록을 한꺼번에 지웁니다(🔒 기록 비밀번호 한 번)">🗑 고른 것 지우기</button></div>
        <div class="mt-scroll mt-ar-list"><table><tr><th class="ck"><input type="checkbox" data-mt="ar:sel:all" aria-label="이 날 비행 모두 고르기" title="모두 고르기"></th><th>시작</th><th class="n">시간</th><th class="n">구간</th><th class="n">초과 · 주의</th><th class="n">연료 lb</th><th>비행</th><th>저장</th><th></th></tr>${rows}</table></div>
        <div class="mt-note">📱 이 기기 보관함 · 📁 기록 폴더 · 🔒 기록 비밀번호(지울 때 필요) — 연 비행은 위 비행 고르기에 들어가고 모든 탭에서 봅니다(지금 기준으로 다시 분석).</div>` : '<span class="mt-dim">달력에서 ✈ 표시가 있는 날을 누르세요.</span>'}</div>
    </div>`;
  }
  // 비행이 열려 있지 않을 때(첫 화면) — 저장한 비행이 있으면 바로 찾아 열게
  function mtArDropHtml() {
    const { tl, mine } = _msMine(); if (!mine.length) return '';
    const last = mine[mine.length - 1], lastDay = mine.filter(m => m.day === last.day);
    return `<div class="mt-card mt-ar-drop"><span>📅 이 기기에 저장된 <b>${escHtml(tl || '모든 호기')}</b> 비행 ${mine.length}개 — 마지막 ${last.day}(${lastDay.length}개)</span>
      <button type="button" class="mt-btn mt-hot" data-mt="ar:od:${last.day}">📂 ${last.day} 비행 열기</button><button type="button" class="mt-btn" data-mt="tab:ar">📅 기록 조회</button></div>`;
  }
  async function mtArClick(v, b) {
    const i = v.indexOf(':'), a = i < 0 ? v : v.slice(0, i), x = i < 0 ? '' : v.slice(i + 1);
    if (a === 'd') { _ms.day = x; _mtBody(); }
    else if (a === 'mon') { _ms.mon = x; _mtBody(); }
    else if (a === 'm') { const [Y, M] = (_ms.mon || new Date().toISOString().slice(0, 7)).split('-').map(Number), d = new Date(Date.UTC(Y, M - 1 + +x, 1)); _ms.mon = d.toISOString().slice(0, 7); _mtBody(); }
    else if (a === 'o') {
      const k = _mt.F.findIndex(f => f.id === x);
      if (k >= 0) { _mt.cur = k; _mt.win = null; _mt.ct = null; _mt.hv = 0; _mt.tab = 'ov'; _mtRender(); }
      else await mtStoreOpen([x]);
    }
    else if (a === 'od') { const { mine } = _msMine(); await mtStoreOpen(mine.filter(m => m.day === x).map(m => m.id).slice(-MT_FLIGHTS_MAX)); }
    else if (a === 'x') mtRecDelMany([x]);
    else if (a === 'sel') await mtArSel(x, b);
    else if (a === 'sy') await mtSyncClick(x);
    else if (a === 'tl') { if (!mtTlGo(x)) mtTlAdd(x); }
  }
  Object.assign(self, { mtStoreInit, mtStorePack, mtStoreUnpack, mtStoreSave, mtStoreWhere, mtStoreList, mtStoreOpen, mtStoreResum, mtStoreDel, mtStoreRetail, mtStoreMetaBack, mtStoreSum, mtStoreLock, mtStoreRelock, mtStoreDirSync, mtArHtml, mtArDropHtml, mtArClick });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
