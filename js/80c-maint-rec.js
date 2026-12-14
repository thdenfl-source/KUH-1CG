'use strict';
// ══ 🔧 MAINTENANCE — 기록 저장(이 컴퓨터) · 탭 그림 내보내기 ══
// 기록 — HUMS 를 열면 비행마다 저절로(80j-maint-store.js mtStoreSave) 이 기기 보관함 · 기록 폴더에 저장하고 요약(날짜 · 기체 번호 · 엔진 값 · 사건 수 · 점수)을
//   📉 엔진 추세에 넣는다(80-maint.js mtSummary · mtTrendPutAll). 💾 기록 저장은 다시 저장 · 폴더 고르기 · 허용 다시 주기 · 요약 파일 내려받기.
//   · 크롬 · 엣지(PC) — 처음 한 번 '기록 폴더'를 고르면 비행마다 HUMS_기체_날짜_시각.json(요약 — 위치 · 원자료 없음)을 그 폴더에 쓴다(같은 비행은 같은 파일에 덮어쓴다).
//     폴더 안은 호기/날짜/ 로 나눈다 — 요약(.json) 옆에 비행 자료 전체(.hums.gz — 80j-maint-store.js 보관함 · 📅 기록 조회로 다시 연다).
//     폴더 손잡이는 이 브라우저 IndexedDB(mtRec)에 두고, 다음에 열면 폴더의 기록 파일을 모두 읽어 추세를 다시 맞춘다
//     (브라우저가 허용을 잊었으면 📉 엔진 추세의 🔓 폴더 열기를 한 번 누른다 — 누름 없이는 허용을 물을 수 없다).
//   · 폴더에 직접 쓰지 못하는 브라우저(사파리 · 파이어폭스 · 휴대 기기) — 기록 파일(.json)을 내려받는다. 모아 둔 파일은 📂 기록 파일 불러오기로 다시 읽는다.
// 그림 — 🖼 그림 저장: 지금 탭을 PNG 로(맨 위에 탭 이름 · 비행 · 만든 때). html2canvas(vendor · 쓸 때 읽는다 — 00-ui.js libNeed('snap')).
//   휴대 기기처럼 파일 공유를 하는 곳이면 알림 줄에 📤 공유(카카오톡 · 메일 등)가 붙는다.
// 화면 틀 · 누름은 80b-maint-ui.js(_mtRender · _mtClick) — 여기는 그 뒤에 읽히고, 80b 는 누를 때 · 열 때 여기 함수를 부른다.
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  appStyleAdd('maint-rec', String.raw`
#mt-wrap .mt-btn.mt-hot { border-color: #ffb15a; color: #ffd9a8; background: rgba(255,177,90,0.14); }
#mt-wrap .mt-btn.mt-done { border-color: #2f6a45; color: #b5ffc8; }
#mt-wrap .mt-rec { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; margin-bottom: 10px; }
#mt-wrap .mt-rec .mt-btn { padding: 4px 9px; font-size: 12px; }
#mt-wrap .mt-msg .mt-btn { margin-left: 8px; padding: 1px 8px; font-size: 12px; }
`);

  const MT_BK_FILE = 'HUMS_설정.json';   // 기록 폴더의 설정 백업(⏱ 누계 · ⚙ 기준 · 🎓 평가 · 🎯 RTB) — 80i-maint-data.js mtBkSync · mtBkRead
  const _mtRec = { dir: null, perm: '', names: new Set(), data: new Map(), tried: false, busy: false, last: null };   // names: 요약 파일(폴더 안 자리) · data: 비행 id → 자료 파일 { fh, path, sum, ac, lock }
  const mtRecCanDir = () => typeof window.showDirectoryPicker === 'function';
  // 한국 시각(HUMS 기본 시간대 · 엔진 추세 표와 같게) 날짜_시각
  const _mtRecStamp = t => { const d = new Date(t + 9 * 3600e3).toISOString(); return d.slice(0, 10).replace(/-/g, '') + '_' + d.slice(11, 19).replace(/:/g, ''); };
  const _mtRecSafe = s => String(s || '').replace(/[^\w가-힣-]+/g, '-').replace(/^-+|-+$/g, '');
  function mtRecName(s) { return `HUMS_${_mtRecSafe(s.tail) || '기체'}_${_mtRecStamp(s.t0)}.json`; }
  const mtRecDay = t => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);   // 한국 날짜 YYYY-MM-DD
  // 기록 폴더 안 자리 — 호기/날짜/HUMS_호기_날짜_시각.json(요약) · 같은 이름 .hums.gz(비행 자료 전체)
  function mtRecPath(s) { const name = mtRecName(s); return { sub: [_mtRecSafe(s.tail) || '기체', mtRecDay(s.t0)], name, data: name.replace(/\.json$/, '.hums.gz') }; }
  async function _mtRecSub(dir, sub, create) { let d = dir; for (const n of sub) d = await d.getDirectoryHandle(n, { create }); return d; }

  // ── 폴더 손잡이(IndexedDB) — v 를 주지 않으면 읽기 · null 이면 지우기 ──
  //   (KUH-1CG 저장소) 'kuhRec' — shinesong 과 나눈다 · 처음 한 번 옛 'mtRec' 의 폴더 손잡이를 옮긴다(mtRecInit)
  function _mtRecKv(k, v, db = 'kuhRec') {
    return new Promise(ok => {
      let q; try { q = indexedDB.open(db, 1); } catch (e) { _swallow(e); ok(null); return; }
      q.onupgradeneeded = () => q.result.createObjectStore('kv');
      q.onerror = () => ok(null); q.onblocked = () => ok(null);
      q.onsuccess = () => {
        const db = q.result;
        try {
          const tx = db.transaction('kv', v === undefined ? 'readonly' : 'readwrite'), st = tx.objectStore('kv');
          const r = v === undefined ? st.get(k) : v === null ? st.delete(k) : st.put(v, k);
          r.onsuccess = () => ok(v === undefined ? r.result : true); r.onerror = () => ok(null);
          tx.oncomplete = () => db.close();
        } catch (e) { _swallow(e); db.close(); ok(null); }   // 손잡이를 담지 못하는 곳(검사의 가짜 폴더 등) — 이번만 기억한다
      };
    });
  }
  async function _mtRecPerm(h, ask) {
    try { const o = { mode: 'readwrite' }; let p = await h.queryPermission(o); if (p !== 'granted' && ask) p = await h.requestPermission(o); return p; }
    catch (e) { _swallow(e); return 'denied'; }
  }
  // 열 때 한 번(🔧 MAINTENANCE 로 들어올 때) — 지난번 기록 폴더를 다시 잇는다: 허용이 살아 있거나, 방금 누른 손짓이 남아 있으면 허용을 물어 읽는다
  //   (못 물으면 📅 기록 조회 · 📉 엔진 추세에 🔓 폴더 열기 — 이 기기 보관함은 허용 없이 늘 읽힌다)
  async function mtRecInit() {
    if (_mtRec.tried || !mtRecCanDir()) return; _mtRec.tried = true;
    let h = await _mtRecKv('dir');
    if (!h && !lsGet('kuh.recMoved')) { h = await _mtRecKv('dir', undefined, 'mtRec'); if (h) await _mtRecKv('dir', h); lsSet('kuh.recMoved', '1'); }
    if (!h || h.kind !== 'directory' || _mtRec.dir) return;
    const act = !!(navigator.userActivation && navigator.userActivation.isActive);
    _mtRec.dir = h; _mtRec.perm = await _mtRecPerm(h, act);
    if (_mtRec.perm === 'granted') await mtRecRead(); else if (_mtWin.isOpen() && (_mt.tab === 'tr' || _mt.tab === 'ar')) _mtBody();
  }
  // 기록 폴더 고르기 — 고르면 그 폴더의 기록을 읽는다 · 그만두면 null · 폴더를 못 쓰는 곳이면 undefined(→ 내려받기)
  async function mtRecPick() {
    let h; try { h = await window.showDirectoryPicker({ id: 'hums-rec', mode: 'readwrite' }); }
    catch (e) { if (e && e.name === 'AbortError') return null; _swallow(e); return undefined; }
    _mtRec.dir = h; _mtRec.perm = 'granted'; _mtRec.names.clear(); _mtRec.data.clear(); _mtRecKv('dir', h);
    await mtRecRead();
    return h;
  }
  // 쓸 폴더 — 고른 폴더(허용을 다시 묻는다) · 없으면 고르게 한다
  async function _mtRecDirGet() {
    if (!mtRecCanDir()) return undefined;
    if (_mtRec.dir) { _mtRec.perm = await _mtRecPerm(_mtRec.dir, true); if (_mtRec.perm === 'granted') return _mtRec.dir; }
    return mtRecPick();
  }
  // 폴더의 기록 파일(.json — 맨 위의 예전 파일 · 호기/날짜/ 아래)을 모두 읽어 엔진 추세에 맞추고, 비행 자료(.hums.gz)는 자리만 기억한다(열 때 읽는다)
  //   → 읽은 비행 수(못 읽으면 −1) · 끝에 이 기기 보관함에만 있는 비행을 폴더에도 쓴다(80j mtStoreDirSync)
  async function _mtRecWalk(d, rel, L, names, data, depth) {
    const js = new Map(), gz = [];
    for await (const h of d.values()) {
      if (h.kind === 'directory') { if (depth < 2) await _mtRecWalk(h, rel + h.name + '/', L, names, data, depth + 1); continue; }
      if (/\.hums\.gz$/i.test(h.name)) { gz.push(h); continue; }
      if (!/\.json$/i.test(h.name)) continue;
      if (!depth && h.name === MT_BK_FILE) { try { mtBkRead(await (await h.getFile()).text()); } catch (e) { _swallow(e); } continue; }   // 설정 — 이 기기에 없는 것만 채운다
      let txt = '', r = null; try { txt = await (await h.getFile()).text(); r = mtRecParse(txt); } catch (e) { _swallow(e); }
      if (!r || !r.length) continue;
      names.add(rel + h.name); L.push(...r);
      if (r.length === 1) { let o = {}; try { o = JSON.parse(txt) || {}; } catch (e) { _swallow(e); } js.set(h.name.replace(/\.json$/i, ''), { sum: r[0], ac: o.ac || '', lock: o.lock && typeof o.lock === 'object' ? o.lock : null }); }   // 🔒 잠금(80k)
    }
    for (const h of gz) { const j = js.get(h.name.replace(/\.hums\.gz$/i, '')); if (j) data.set(j.sum.id, { fh: h, path: rel + h.name, sum: j.sum, ac: j.ac, lock: j.lock }); }
  }
  async function mtRecRead() {
    const d = _mtRec.dir; if (!d || _mtRec.perm !== 'granted') return -1;
    const L = [], names = new Set(), data = new Map();
    try { await _mtRecWalk(d, '', L, names, data, 0); }
    catch (e) { _swallow(e); _mtSay('기록 폴더를 읽지 못했습니다 — ' + e.message, true); return -1; }
    _mtRec.names = names; _mtRec.data = data;
    try { await mtRecRetail(); } catch (e) { _swallow(e); }   // 바꾼 호기 이름의 폴더로 옮긴다(KUH-1CG 저장소)
    if (L.length) mtTrendPutAll(L);
    try { await mtStoreDirSync(); } catch (e) { _swallow(e); }
    if (_mtWin.isOpen()) _mtRender();
    return L.length;
  }
  async function _mtRecWrite(dir, name, data) {
    const fh = await dir.getFileHandle(name, { create: true }), ws = await fh.createWritable();
    await ws.write(data); await ws.close(); return fh;
  }
  // 비행 하나를 기록 폴더의 호기/날짜/ 에 — 요약(rec · .json) + 자료(blob · .hums.gz · 있으면)
  async function mtRecPut(dir, rec, blob) {
    const P = mtRecPath(rec.sum), d = await _mtRecSub(dir, P.sub, true), rel = P.sub.join('/') + '/';
    await _mtRecWrite(d, P.name, JSON.stringify(rec, null, 1)); _mtRec.names.add(rel + P.name);
    if (blob) _mtRec.data.set(rec.sum.id, { fh: await _mtRecWrite(d, P.data, blob), path: rel + P.data, sum: rec.sum, ac: rec.ac, lock: rec.lock || null });
  }
  // 기록 폴더에서 비행 하나 지우기(요약 · 자료 · 맨 위의 예전 파일 · 비면 날짜 · 호기 폴더도) → 지웠나
  async function mtRecRm(s) {
    const d = _mtRec.dir; if (!d || _mtRec.perm !== 'granted') return false;
    const P = mtRecPath(s), rm = async (h, n) => { try { await h.removeEntry(n); return true; } catch (e) { if (!e || (e.name !== 'NotFoundError' && e.name !== 'InvalidModificationError')) _swallow(e); return false; } };
    let ok = false;
    try {
      const t = await _mtRecSub(d, P.sub.slice(0, 1), false), sd = await t.getDirectoryHandle(P.sub[1]);
      ok = await rm(sd, P.name); if (await rm(sd, P.data)) ok = true;
      if (await rm(t, P.sub[1])) await rm(d, P.sub[0]);   // 빈 폴더만 지워진다(안에 다른 비행이 있으면 그대로)
    } catch (e) { if (!e || e.name !== 'NotFoundError') _swallow(e); }
    if (await rm(d, P.name)) ok = true;
    _mtRec.names.delete(P.sub.join('/') + '/' + P.name); _mtRec.names.delete(P.name); _mtRec.data.delete(s.id);
    return ok;
  }
  // (KUH-1CG 저장소) 호기 이름 바꾸기(80b mtTlRen) — 기록 폴더의 옛 호기/날짜/ 파일을 새 호기 이름으로 옮긴다(허용된 폴더만) → 옮긴 수
  //   허용이 없으면 그대로 두고, 읽을 때 새 이름으로 받는다(80-maint mtTailFixer) — 다음에 폴더를 열면 옮긴다
  async function mtRecRetail() {
    const d = _mtRec.dir; if (!d || _mtRec.perm !== 'granted') return 0;
    const fx = mtTailFixer(); if (!fx.any) return 0;
    let n = 0;
    for (const [id, x] of [..._mtRec.data]) {
      const t = fx(x.sum.tail); if (!t || t === x.sum.tail) continue;
      try {
        const blob = await x.fh.getFile(), sum = { ...x.sum, tail: t }, A = mtRecPath(x.sum), B = mtRecPath(sum);
        const rec = { kind: 'mt-flight', v: 1, ac: x.ac || 'aw189', saved: new Date().toISOString(), sum }; if (x.lock) rec.lock = x.lock;
        await mtRecPut(d, rec, blob); const nx = _mtRec.data.get(id);   // 새 자리에 먼저 쓰고
        if (A.sub.join('/') + '/' + A.name !== B.sub.join('/') + '/' + B.name) { await mtRecRm(x.sum); _mtRec.data.set(id, nx); _mtRec.names.add(B.sub.join('/') + '/' + B.name); }   // 옛 자리를 지운다
        n++;
      } catch (e) { _swallow(e); break; }
    }
    return n;
  }
  // 이미 허용된 기록 폴더(저절로 저장 — 묻지 않는다) · 💾 누름이면 묻거나 고르게 한다
  async function mtRecDirNow() {
    if (!_mtRec.dir) return undefined;
    if (_mtRec.perm !== 'granted') _mtRec.perm = await _mtRecPerm(_mtRec.dir, false);
    return _mtRec.perm === 'granted' ? _mtRec.dir : undefined;
  }
  const mtRecDirAsk = () => _mtRecDirGet();
  // 기록 폴더에만 있는 비행 자료 파일(열 때 — 허용이 없으면 묻는다)
  async function mtRecDataFile(id) {
    const x = _mtRec.data.get(id); if (!x || !_mtRec.dir) return null;
    if (_mtRec.perm !== 'granted') _mtRec.perm = await _mtRecPerm(_mtRec.dir, true);
    return _mtRec.perm === 'granted' ? x.fh.getFile() : null;
  }

  // ── 💾 기록 저장 — 비행들(F)을 다시 저장(덮어쓰기)한다: 이 기기 보관함 · 기록 폴더(처음이면 고르게 한다) · 엔진 추세 → 저장한 수 ──
  //   HUMS 를 열면 저절로 저장된다(80b _mtLoad → 80j mtStoreSave) — 이 단추는 폴더를 고르거나 · 허용을 다시 주거나 · 요약 파일을 내려받을 때
  async function mtRecSave(Fs) {
    Fs = (Fs || []).filter(F => F && F.sum); if (!Fs.length || _mtRec.busy) return 0;
    _mtRec.busy = true;
    try {
      const r = await mtStoreSave(Fs, { ask: true });
      let where = mtStoreWhere(r);
      if (r.dir === undefined) {   // 폴더를 못 쓰는 브라우저 · 폴더에 쓰지 못함 — 요약 파일을 내려받는다(다른 기기로 옮길 때)
        const now = new Date().toISOString(), recs = Fs.map(F => ({ kind: 'mt-flight', v: 1, ac: _mt.ac, saved: now, sum: F.sum })), one = recs.length === 1;
        appDownload(one ? mtRecName(recs[0].sum) : `HUMS_기록_${recs.length}비행_${_mtRecStamp(Date.now())}.json`,
          JSON.stringify(one ? recs[0] : { kind: 'mt-flights', v: 1, list: recs }, null, 1), 'application/json');
        if (!r.idb) mtTrendPutAll(recs.map(x => x.sum));
        where = (where ? where + ' · ' : '') + '이 컴퓨터의 내려받기 폴더(요약 파일)';
      }
      _mtRender();
      if (r.dir === null && !r.idb) { _mtSay('기록 폴더를 고르지 않아 저장하지 않았습니다 — 다시 💾 기록 저장을 누르세요.', true); return 0; }
      _mtSay(`💾 비행 ${Fs.length}개 기록을 ${where}에 저장했습니다 — 📉 엔진 추세 · 📅 기록 조회에 들어갔습니다${r.dir === null ? '(기록 폴더는 고르지 않음)' : ''}${r.err ? ' · ⚠ ' + r.err : ''}.`, !!r.err && !r.idb);
      return Fs.length;
    } finally { _mtRec.busy = false; }
  }
  // 📂 기록 파일 불러오기(여럿) — 내려받아 모아 둔 기록 · 다른 기기에서 저장한 기록 · 예전 내보내기
  async function mtRecFiles(files) {
    let n = 0, bad = 0; const bk = { hours: 0, cfg: 0, eval: 0, rtb: 0, fleet: 0 }; let anyBk = false;
    for (const f of files) {
      let k = -1, b = null;
      try { const txt = await f.text(); k = mtTrendImport(txt); b = mtBkApplyTxt(txt, true); } catch (e) { _swallow(e); }   // 💾 백업 하나로(설정까지) — 80i-maint-data.js
      if (b) { anyBk = true; for (const x in bk) bk[x] += b[x]; }
      if (k < 0 && !b) bad++; else n += Math.max(0, k);
    }
    const bkT = anyBk ? ` · 설정도 되살렸습니다(비행시간 기체 ${bk.hours} · 기준 ${bk.cfg} · 평가 ${bk.eval}${bk.rtb ? ' · RTB' : ''}${bk.fleet ? ' · 호기 목록' : ''})` : '';
    if (!n && bad && !anyBk) _mtSay('기록 파일이 아닙니다 — 💾 기록 저장 · 💾 백업 · ⬇ 내보내기로 만든 .json 을 고르세요.', true);
    else _mtSay(`📂 기록 파일 ${files.length - bad}개에서 비행 ${n}개를 엔진 추세에 넣었습니다${bkT}${bad ? ` · 기록이 아닌 파일 ${bad}개는 건넜습니다` : ''}.`);
    _mtBody();
    return n;
  }
  // 비행 하나 지우기 — 🔒 기록 비밀번호를 알아야(80k mtRecDelMany — 여럿도 같은 길)
  const mtRecDel = id => mtRecDelMany([id]);
  // 📉 엔진 추세 맨 위 — 기록이 어디에 남는지 · 폴더 고르기 · 다시 읽기 · 허용
  function mtRecBar() {
    const d = _mtRec.dir, b = (k, l, c = '') => `<button type="button" class="mt-btn ${c}" data-mt="rec:${k}">${l}</button>`;
    let s;
    if (d && _mtRec.perm === 'granted') s = `<span>📁 기록 폴더 <b>${escHtml(d.name)}</b> — 기록 파일 ${_mtRec.names.size}개 · 비행 자료 ${_mtRec.data.size}개(호기/날짜별)</span>${b('read', '🔄 다시 읽기')}${b('pick', '📁 폴더 바꾸기')}`;
    else if (d) s = `<span>📁 기록 폴더 <b>${escHtml(d.name)}</b> — 브라우저를 다시 열어 읽기 허용이 필요합니다(그동안 저장한 비행은 이 기기 보관함에 있고, 열면 폴더에도 채웁니다)</span>${b('open', '🔓 폴더 열기', 'mt-hot')}`;
    else if (mtRecCanDir()) s = `<span>📁 기록 폴더를 아직 고르지 않았습니다 — 고르면 이 기기 보관함과 함께 그 폴더에도 호기/날짜별로 파일이 남습니다(백업 · 다른 브라우저에서 읽기)</span>${b('pick', '📁 기록 폴더 고르기', 'mt-hot')}`;
    else s = '<span>📁 이 브라우저는 폴더에 직접 쓰지 못합니다 — 비행은 이 기기 보관함(📅 기록 조회)에 저장되고, 💾 기록 저장을 누르면 요약 파일(.json)을 내려받습니다 — 모아 둔 파일은 📂 기록 파일 불러오기로 다시 읽습니다</span>';
    return `<div class="mt-card mt-rec">${s}${b('file', '📂 기록 파일 불러오기')}</div>`;
  }
  async function mtRecClick(v) {
    if (v === 'pick') { const h = await mtRecPick(); if (h) _mtSay(`기록 폴더 '${h.name}' — 기록 파일 ${_mtRec.names.size}개를 읽었습니다.`); else if (h === undefined) _mtSay('이 브라우저는 폴더를 고르지 못합니다 — 기록은 파일로 내려받습니다.', true); }
    else if (v === 'open' && _mtRec.dir) { _mtRec.perm = await _mtRecPerm(_mtRec.dir, true); if (_mtRec.perm === 'granted') { const n = await mtRecRead(); _mtSay(`기록 폴더 '${_mtRec.dir.name}' 에서 비행 ${n}개를 읽었습니다.`); } else _mtSay('기록 폴더를 열지 못했습니다(허용하지 않음).', true); }
    else if (v === 'read') { const n = await mtRecRead(); if (n >= 0) _mtSay(`기록 폴더에서 비행 ${n}개를 다시 읽었습니다.`); }
    else if (v === 'file') _mtPick('trend');
  }

  // ── 🖼 그림 저장 — 지금 탭을 PNG 로 → { name, w, h } · 못 만들면 null ──
  async function mtSnap() {
    const body = document.getElementById('mt-body'), w = _mtWin.el(); if (!body || !w || _mtRec.busy) return null;
    _mtRec.busy = true; _mtSay('🖼 그림을 만드는 중…');
    try {
      await libNeed('snap');
      const F = _mtF(), tab = MT_TABS.find(t => t[0] === _mt.tab) || ['', ''], perFlight = _mt.tab !== 'tr' && _mt.tab !== 'cf';
      const ac = (document.querySelector(`#gate-ac .gate-ac-btn[data-ac="${_mt.ac}"] b`) || {}).textContent || _mt.ac;
      const who = perFlight && F ? F.name : _mt.tab === 'tr' && _mt.trTail ? '기체 ' + _mt.trTail + ' · 저장한 비행' : ac;
      const made = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
      // 글씨 크기(mtFont)는 html2canvas 가 zoom 을 모르므로 — 복사본은 100% 로 펼치고(가로 W = 보이는 너비 ÷ 배율) 그만큼 크게 찍는다(보이는 그대로)
      const z = _mt.fz || 1, W = Math.max(360, Math.round(body.getBoundingClientRect().width / z));
      const cv = await html2canvas(body, {
        backgroundColor: '#070b10', scale: Math.min(2, Math.max(1, window.devicePixelRatio || 1)) * z, logging: false,
        scrollX: 0, scrollY: 0, windowWidth: innerWidth, windowHeight: Math.max(innerHeight, body.scrollHeight + 200),
        ignoreElements: el => !(el.contains(w) || w.contains(el) || (el.closest && el.closest('head'))),   // 정비 창 밖(앱 전체)은 복제하지 않는다
        onclone: (doc, el) => {
          const cw = doc.getElementById('mt-wrap');
          if (cw) { Object.assign(cw.style, { position: 'absolute', left: '0', top: '0', right: 'auto', bottom: 'auto', width: W + 'px', height: 'auto' }); cw.style.setProperty('--mt-z', '1'); }
          Object.assign(el.style, { overflow: 'visible', flex: 'none', height: 'auto', padding: '14px 16px' });
          // 누르는 단추(내보내기 · 지우기 · 확대 · 기록 폴더 줄)는 그림에서 뺀다
          el.querySelectorAll('[data-mt^="tr:"], [data-mt^="trdel:"], [data-mt^="z:"], [data-mt="csv"], [data-mt^="cf:"], [data-mt^="rec:"], [data-mt^="hr:"], [data-mt^="rp:"], .mt-rec').forEach(x => { x.style.display = 'none'; });
          const hd = doc.createElement('div'), h1 = doc.createElement('b'), h2 = doc.createElement('span');
          hd.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:4px 14px;padding:0 0 10px;margin:0 0 12px;border-bottom:1px solid #263646';
          h1.style.cssText = 'color:#ffb15a;font-size:16px'; h1.textContent = '🔧 HUMS 정비 분석 — ' + tab[1];
          h2.style.cssText = 'color:#9fb3c4;font-size:12px'; h2.textContent = `${who} · 만든 때 ${made}`;
          hd.append(h1, h2); el.insertBefore(hd, el.firstChild);
        },
      });
      const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
      if (!blob) throw new Error('그림을 만들지 못했습니다');
      const name = `HUMS_${_mtRecSafe(perFlight && F ? F.name : who)}_${_mtRecSafe(tab[1].replace(/^\S+\s/, ''))}.png`;
      appDownload(name, blob);
      _mtRec.last = new File([blob], name, { type: 'image/png' });
      _mtSay(`🖼 그림을 저장했습니다 — ${name} (${cv.width}×${cv.height})`);
      let share = false; try { share = !!(navigator.canShare && navigator.canShare({ files: [_mtRec.last] })); } catch (e) { _swallow(e); }
      const m = document.getElementById('mt-msg');
      if (share && m) { const s = document.createElement('button'); s.type = 'button'; s.className = 'mt-btn'; s.dataset.mt = 'share'; s.textContent = '📤 공유'; m.appendChild(s); }
      return { name, w: cv.width, h: cv.height, share };
    } catch (e) { _swallow(e); _mtSay('그림을 만들지 못했습니다 — ' + e.message, true); return null; }
    finally { _mtRec.busy = false; }
  }
  async function mtSnapShare() {
    const f = _mtRec.last; if (!f) return;
    try { await navigator.share({ title: f.name, files: [f] }); }
    catch (e) { if (!e || e.name !== 'AbortError') { _swallow(e); _mtSay('공유하지 못했습니다 — 저장한 그림 파일을 직접 보내세요.', true); } }
  }
  Object.assign(self, { MT_BK_FILE, _mtRec, _mtRecStamp, _mtRecSafe, mtRecDay, mtRecPath, mtRecPut, mtRecRm, mtRecRetail, mtRecDirNow, mtRecDirAsk, mtRecDataFile, mtRecInit, mtRecRead, mtRecSave, mtRecFiles, mtRecDel, mtRecBar, mtRecClick, mtSnap, mtSnapShare });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
