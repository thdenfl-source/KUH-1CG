// 스모크 검사 — 시작 화면(Cockpit Mode · 🔧 MAINTENANCE 둘뿐) · HUMS 재생 조종석 · MAINTENANCE · 🎬 그 순간 → 조종석 재생
//   node tests/smoke.mjs   (playwright 가 있어야 한다 — npm ci)
//   실제 HUMS 자료(정부 항공기 운항 기록)는 저장소에 넣지 않는다 — tests/hums-fake.js 가 같은 형식의 가짜 MFLIT.HSD 를 만든다.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FAKE = fs.readFileSync(path.join(ROOT, 'tests/hums-fake.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'tests/vib-fake.js'), 'utf8');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.gpx': 'application/gpx+xml' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const BASE = `http://127.0.0.1:${server.address().port}/index.html`;

let fail = 0;
const ok = (c, msg) => { console.log(`${c ? '✓' : '✗'} ${msg}`); if (!c) fail++; };
const browser = await chromium.launch();
async function open(init, url = BASE) {
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  page.errs = [];
  page.on('pageerror', e => page.errs.push(e.message));
  await page.route(u => !u.href.startsWith(BASE.replace(/index\.html$/, '')), r => r.abort());   // 지도 타일 등 바깥 주소는 막는다
  await page.addInitScript(init);
  await page.goto(url);
  return page;
}
const ready = p => p.waitForFunction(() => window.vfrStartDone && typeof _rp !== 'undefined', null, { timeout: 60000 });
const replaying = p => p.waitForFunction(() => typeof _rp !== 'undefined' && _rp.on, null, { timeout: 30000 });

try {
  // ① 시작 화면 — 흰수리 하나 · Cockpit Mode · 🔧 MAINTENANCE
  {
    const p = await open(() => { sessionStorage.setItem('kuhUnlocked', '1'); sessionStorage.setItem('vfrChooseAgain', '1'); });
    await p.waitForSelector('#gate-mode-cockpit', { state: 'visible' });
    const g = await p.evaluate(() => ({ ac: AC_TYPE, modes: [...document.querySelectorAll('.gate-mode-btn')].map(b => b.dataset.mode), maint: !!document.getElementById('gate-maint'),
      acBtns: document.querySelectorAll('#gate-ac .gate-ac-btn').length, atc: typeof openAtc, msn: typeof msnOpen }));
    ok(g.ac === 'aw189' && g.acBtns === 1, `기종은 흰수리(aw189) 하나 — ${g.ac}`);
    ok(g.modes.join() === 'cockpit' && g.maint, `시작 화면 — ${g.modes.join(' · ')} · MAINTENANCE`);
    ok(g.atc === 'undefined', 'ATC 관제석 · 🎯 탑재장비 파일이 없다');
    const bx = await p.evaluate(() => { const r = id => document.getElementById(id).getBoundingClientRect(); const m = r('gate-maint'), c = r('gate-mode-cockpit');
      return { side: m.right <= c.left + 1 && Math.abs(m.top - c.top) < 2, pick: [...document.querySelectorAll('#gate-mode .gate-sub')].filter(e => e.offsetParent).length }; });
    ok(bx.side && !bx.pick, `시작 화면 — 🔧 MAINTENANCE(왼쪽) · Cockpit Mode(오른쪽) 나란히 · 기종 고르기 문구 없음 ${JSON.stringify(bx)}`);
    await p.click('#gate-maint');
    await p.waitForFunction(() => document.getElementById('mt-wrap') && document.getElementById('mt-wrap').style.display === 'flex', null, { timeout: 30000 });
    ok(true, '🔧 MAINTENANCE(HUMS 분석)가 열린다');
    // 🎬 그 순간 — 강평 저장 목록에 넣고 Cockpit Mode 를 고르면 조종석에서 그 시각부터 재생한다
    await p.addScriptTag({ content: FAKE });
    const q = await p.evaluate(async () => { const f = humsFakeMake(); return humsDbfQueue(humsParse(f.u8), 'HUMS 검사', 100, '검사 100초'); });
    await p.evaluate(() => mtClose());
    await p.click('#gate-mode-cockpit');
    await replaying(p);
    const r = await p.evaluate(() => ({ t: fdr.rows[_dbf.cur].t, ck: !!window._cockpitOn }));
    ok(q && r.ck && r.t === 100, `🎬 → Cockpit Mode 가 그 순간(${r.t}초)부터 재생`);
    ok(!p.errs.length, `페이지 오류 없음 ${p.errs.join(' | ')}`);
    await p.close();
  }
  // ② HUMS 재생 조종석 — 열면 곧바로 재생 · 계기가 HUMS 값대로
  {
    const p = await open(() => { sessionStorage.setItem('kuhUnlocked', '1'); sessionStorage.setItem('vfrStartMode', 'cockpit'); });
    await ready(p);
    await p.waitForFunction(() => document.getElementById('kuh-hp')?.classList.contains('show'), null, { timeout: 10000 });
    const s0 = await p.evaluate(() => ({ ck: !!window._cockpitOn, run: S.running, help: document.getElementById('help-overlay').style.display,
      hidden: ['fly3d-btn', 'ck-god-btn', 'startpos3d-btn'].every(id => { const b = document.getElementById(id); return !b || !b.offsetParent; }) }));
    ok(s0.ck && !s0.run && s0.help === 'none', 'Cockpit Mode 로 뜨고 비행(시뮬)은 멈춰 있다 · 🛩 HUMS 재생 창');
    ok(s0.hidden, '조종 단추(PAUSE · GOD · 시작 위치)는 감춘다');
    await p.addScriptTag({ content: FAKE });
    await p.evaluate(async () => { const f = humsFakeMake(); await humsFromFiles([new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD')]); });
    await replaying(p);
    await p.waitForFunction(() => !document.getElementById('kuh-hp').classList.contains('show'), null, { timeout: 5000 }).catch(() => {});
    await p.evaluate(() => { _dbfPlay(false); _dbf.cur = 80; _dbf.frac = 0; _rpApply(); });
    const v = await p.evaluate(() => { const e = engParams(); return { ias: S.spd, pit: S.pit, tq: tqShown(), tq1: e.e1.tq, tgt1: e.e1.tgt, nr: e.nr, ck: !!window._cockpitOn,
      hp: document.getElementById('kuh-hp').classList.contains('show') }; });
    ok(v.ck && !v.hp, 'HUMS 를 열면 조종석에서 곧바로 재생(🛩 창은 숨는다)');
    ok(Math.abs(v.ias - 92) < 0.5 && Math.abs(v.pit - 2) < 0.05 && Math.abs(v.tq - 52) < 0.5 && Math.abs(v.tq1 - 52) < 0.5 && v.tgt1 === 508 && Math.abs(v.nr - 100) < 0.5,
      `계기 = HUMS 값 — IAS ${v.ias}kt · 피치 ${v.pit.toFixed(2)}° · TQ ${v.tq}% · TOT ${v.tgt1}°C · NR ${v.nr}%`);
    ok(!p.errs.length, `페이지 오류 없음 ${p.errs.join(' | ')}`);
    await p.close();
  }
  // ③ 누적 관리 — 📅 지난 날 '이 날 모두 열기' · 엔진 추세 상한 없음(다시 열어도 그대로) · ✏ 호기 이름 바꾸기
  {
    const p = await open(() => { sessionStorage.setItem('kuhUnlocked', '1'); sessionStorage.setItem('vfrChooseAgain', '1'); });
    const maint = async () => {
      await p.waitForSelector('#gate-maint', { state: 'visible' }); await p.click('#gate-maint');
      await p.waitForFunction(() => document.getElementById('mt-wrap') && document.getElementById('mt-wrap').style.display === 'flex' && typeof mtTrendInit === 'function', null, { timeout: 30000 });
      await p.evaluate(async () => { await mtTrendInit(); await mtStoreInit(); });
    };
    const idbN = (tail = '') => p.evaluate(tail => new Promise(ok => { const q = indexedDB.open('kuhTrend', 1); q.onsuccess = () => { const c = q.result.transaction('sum').objectStore('sum').getAll();
      c.onsuccess = () => { q.result.close(); ok(c.result.filter(s => !tail || s.tail === tail).length); }; }; q.onerror = () => ok(-1); }), tail);
    await maint();
    await p.addScriptTag({ content: FAKE });
    const n = await p.evaluate(async () => {
      const go = async (day, ses, hour) => { const f = humsFakeMake({ day, ses, hour }); await _mtLoad([new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD')]); };
      for (let k = 0; k < 3; k++) await go([2026, 11, 1], 1 + k, 8 + k);
      for (let k = 0; k < 12; k++) await go([2026, 11, 10], 10 + k, 6 + k);
      return { open: _mt.F.length, old: _mt.F.filter(F => F.day === '2026-11-01').length, saved: mtStoreList().length };
    });
    ok(n.open === 12 && n.old === 0 && n.saved === 15, `HUMS 15 비행 저장 · 열어 둔 것은 12(11-10 것만) — ${JSON.stringify(n)}`);
    const d = await p.evaluate(async () => { const ids = mtStoreList().filter(m => m.day === '2026-11-01').map(m => m.id); await mtStoreOpen(ids);
      const F = _mtF(); return { day: F && F.day, old: _mt.F.filter(F => F.day === '2026-11-01').length, drop: !!document.querySelector('#mt-wrap .mt-drop') && !F }; });
    ok(d.day === '2026-11-01' && d.old === 3 && !d.drop, `📅 지난 날 모두 열기 → 그날 비행 3개가 열리고 보인다 — ${JSON.stringify(d)}`);
    // 추세 500개 넘게(예전 상한 400) + 예전 localStorage 기록 하나 + 비행시간
    await p.evaluate(() => { const s = mtTrendAll()[0], L = [];
      for (let i = 0; i < 500; i++) L.push({ ...s, id: 'X' + i, t0: s.t0 - (i + 1) * 864e5 });
      mtTrendPutAll(L);
      lsSetJson('mtTrend', [{ ...s, id: 'LEGACY1', t0: s.t0 - 1e12 }]); localStorage.removeItem('kuh.trendMoved');   // 옛 기기처럼(아직 옮기지 않음)
      lsSetJson('mtHours', { 'KCG B521': { done: ['a'], u: 1 } }); });
    for (let k = 0; k < 50 && (await idbN()) < 515; k++) await p.waitForTimeout(100);
    await p.reload(); await maint();
    const t = await p.evaluate(() => ({ n: mtTrendAll().length, leg: mtTrendAll().some(s => s.id === 'LEGACY1') }));
    ok(t.n === 516 && t.leg, `엔진 추세 상한 없음 · 다시 열어도 그대로 · 예전 기록 옮김 — ${t.n}개`);
    // ✏ 호기 이름 바꾸기 — 두 번 눌러야
    const r = await p.evaluate(async () => {
      mtTlGo('KCG B521'); const a = await mtTlRen('kcg b599'), b = await mtTlRen('kcg b599');
      const T = mtTrendAll();
      return { a, b, list: mtFleet().list.includes('KCG B599') && !mtFleet().list.includes('KCG B521'), cur: mtTl(),
        tr: T.filter(s => s.tail === 'KCG B599').length, trOld: T.filter(s => s.tail === 'KCG B521').length,
        st: mtStoreList().filter(m => m.sum.tail === 'KCG B599').length, hr: Object.keys(lsJson('mtHours', {})).join() };
    });
    ok(!r.a && r.b && r.list && r.cur === 'KCG B599' && r.tr === 516 && !r.trOld && r.st === 15 && r.hr === 'KCG B599', `✏ 호기 이름 바꾸기 — 추세 · 보관함 · 비행시간이 새 이름으로 ${JSON.stringify(r)}`);
    for (let k = 0; k < 50 && (await idbN('KCG B521')) > 0; k++) await p.waitForTimeout(100);
    await p.reload(); await maint();
    const r2 = await p.evaluate(async () => { const ids = mtStoreList().filter(m => m.day === '2026-11-01').map(m => m.id); await mtStoreOpen(ids);
      return { tail: _mtF().tail, name: _mtF().name, old: mtTrendAll().filter(s => s.tail === 'KCG B521').length, ar: (mtArHtml() || '').includes('KCG B521') }; });
    ok(r2.tail === 'KCG B599' && r2.name.startsWith('KCG B599') && !r2.old, `다시 열어도 새 이름 — ${JSON.stringify(r2)}`);
    // 같은 비행을 다시 열면 덮어쓸지 묻는다 — 건너뛰기면 저장한 호기 그대로 · 덮어쓰기면 지금 고른 호기로(겹쳐 쌓이지 않는다)
    await p.addScriptTag({ content: FAKE });
    const w = await p.evaluate(async () => {
      self.mtPwAsk = async () => ({ s: 'test', h: 'test' });
      let asked = 0, ans = false; self.uiConfirm = async () => { asked++; return ans; };
      const f = humsFakeMake({ day: [2026, 11, 1], ses: 1, hour: 8 }), files = () => [new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD')];
      mtTlGo('KCG B522'); const n0 = mtTrendAll().length;
      await _mtLoad(files(), { ask: true });
      const a = { asked, tail: _mtF().tail, st: mtStoreList().filter(m => m.sum.tail === 'KCG B522').length };
      ans = true; await _mtLoad(files(), { ask: true });
      const id = _mtF().id;
      return { a, asked, tail: _mtF().tail, st: mtStoreList().find(m => m.id === id).sum.tail, tr: mtTrendAll().find(s => s.id === id).tail, same: mtTrendAll().length === n0 };
    });
    ok(w.a.asked === 1 && w.a.tail === 'KCG B599' && !w.a.st, `같은 비행 다시 열기 → 묻고, 건너뛰면 저장한 그대로(${w.a.tail})`);
    ok(w.asked === 2 && w.tail === 'KCG B522' && w.st === 'KCG B522' && w.tr === 'KCG B522' && w.same, `덮어쓰기 → 지금 호기로 다시 저장 · 추세 수는 그대로 ${JSON.stringify(w)}`);
    ok(!p.errs.length, `페이지 오류 없음 ${p.errs.join(' | ')}`);
    await p.close();
  }
  // ④ 업데이트로 자료를 잃지 않게 — shinesong 과 저장소 나누기 · 🛟 자동 보관본 · 비행 탭의 날짜
  {
    const p = await open(() => { sessionStorage.setItem('kuhUnlocked', '1'); sessionStorage.setItem('vfrChooseAgain', '1');
      if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('mtFleet', JSON.stringify({ aw189: { list: ['KCG B521', 'OLD9'], cur: 'KCG B521' } })); } });   // 예전에 shinesong 과 함께 쓰던 키
    const maint = async () => {
      await p.waitForSelector('#gate-maint', { state: 'visible' }); await p.click('#gate-maint');
      await p.waitForFunction(() => document.getElementById('mt-wrap') && document.getElementById('mt-wrap').style.display === 'flex' && typeof mtTrendInit === 'function', null, { timeout: 30000 });
      await p.evaluate(async () => { await mtTrendInit(); await mtStoreInit(); });
    };
    await maint();
    const a = await p.evaluate(() => { const had = mtFleet().list.includes('OLD9'); localStorage.setItem('mtFleet', '{}');   // shinesong 이 같은 키를 바꿔도
      return { had, still: mtFleet().list.includes('OLD9'), own: !!localStorage.getItem('kuh.mtFleet') }; });
    ok(a.had && a.still && a.own, `호기 목록을 shinesong 과 나눈다(kuh.mtFleet) — 옛 값 옮김 · shinesong 이 바꿔도 그대로 ${JSON.stringify(a)}`);
    // 예전 공용 보관함 mtStore 에만 있는 비행 → 처음 열 때 kuhStore 로 옮겨 온다
    await p.addScriptTag({ content: FAKE });
    const id = await p.evaluate(async () => {
      const f = humsFakeMake({ day: [2026, 10, 5], ses: 4, hour: 9 }); await _mtLoad([new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD')]);
      const F = _mtF(), rd = (db, st, fn) => new Promise(ok => { const q = indexedDB.open(db); q.onsuccess = () => { const r = fn(q.result.transaction(st).objectStore(st)); r.onsuccess = () => { q.result.close(); ok(r.result); }; }; });
      const meta = await rd('kuhStore', 'meta', S => S.get(F.id)), buf = await rd('kuhStore', 'data', S => S.get(F.id));
      await new Promise(ok => { const q = indexedDB.open('mtStore', 1); q.onupgradeneeded = () => { q.result.createObjectStore('meta', { keyPath: 'id' }); q.result.createObjectStore('data'); };
        q.onsuccess = () => { const t = q.result.transaction(['meta', 'data'], 'readwrite'); t.objectStore('meta').put(meta); t.objectStore('data').put(buf, F.id); t.oncomplete = () => { q.result.close(); ok(); }; }; });
      await mtStoreDel(F.id); localStorage.removeItem('kuh.storeMoved'); localStorage.setItem('kuh.safeVer', 'old');   // 옛 판에서 올라온 것처럼
      return F.id;
    });
    await p.reload(); await maint();
    const b = await p.evaluate(async id => { const L = await kuhSafeList(); return { moved: mtStoreList().some(m => m.id === id), safe: L[0] && L[0].why, n: L[0] && L[0].n }; }, id);
    ok(b.moved, '예전 공용 보관함(mtStore)의 비행을 kuhStore 로 옮겨 온다');
    ok(b.safe === 'update', `판이 바뀐 첫 실행에 🛟 자동 보관본 — ${JSON.stringify(b)}`);
    // 🛟 되살리기 — 추세 · 호기 목록을 지운 뒤 보관본으로
    const r = await p.evaluate(async () => {
      const L = await kuhSafeList(), at = L[0].at, n0 = mtTrendAll().length;
      mtTrendClear(); lsSetJson('mtFleet', {});
      self.uiConfirm = async () => true;
      await mtRpClick(null, 'sf:' + at);
      return { n0, n: mtTrendAll().length, fleet: mtFleet().list.includes('OLD9'), before: (await kuhSafeList())[0].why };
    });
    ok(r.n0 > 0 && r.n === r.n0 && r.fleet && r.before === 'restore', `🛟 되살리기 — 엔진 추세 ${r.n}/${r.n0} · 호기 목록 · 되살리기 전 상태도 담음 ${JSON.stringify(r)}`);
    // 비행마다 보는 탭에는 날짜 · 엔진 추세에는 없음
    const d = await p.evaluate(async id => { await mtStoreOpen([id]); const got = {};
      for (const t of ['ex', 'tr']) { _mt.tab = t; _mtRender(); const e = document.querySelector('#mt-body .mt-fday'); got[t] = e ? e.textContent : ''; }
      return got; }, id);
    ok(d.ex.includes('2026-10-05') && !d.tr, `고른 비행의 날짜 — 한계 · 초과 탭 '${d.ex.trim()}' · 엔진 추세 탭에는 없음`);
    // 📊 진동 추세 — 쌓인 진동 요약으로 센서 24개 · 오르는 센서(TRDS 3)를 고른다 · 항목을 누르면 굵게
    await p.addScriptTag({ content: FAKE });
    const v = await p.evaluate(async () => {
      mtTrendPutAll(vibFakeSums({ ...mtTrendAll()[0], tail: mtTl() }));
      _mt.tab = 'vt'; _mtRender(); await new Promise(r => requestAnimationFrame(r));
      const tiles = document.querySelectorAll('#mt-body .vt-s').length, hot = [...document.querySelectorAll('#mt-body .vt-s.cau, #mt-body .vt-s.exc')].map(e => e.querySelector('b').textContent);
      const day = !!document.querySelector('#mt-body .mt-fday'), cv = document.getElementById('vt-chart');
      document.querySelector('#mt-body #vt-sens tr[data-mt^="vt:i:"]').click();
      return { tiles, hot, day, chart: !!cv && cv.width > 0, sel: !!document.querySelector('#mt-body tr.vt-on') };
    });
    ok(v.tiles === 24 && v.hot.join() === '12 TRDS 3' && !v.day && v.chart && v.sel, `📊 진동 추세 — 센서 24개 · 오르는 센서 ${v.hot.join()} · 그림 · 항목 고르기 ${JSON.stringify(v)}`);
    // ⇆ 2분할 — 두 호기 나란히(진동 추세 · 엔진 추세) · 같은 세로 눈금 · 오른쪽은 고른 센서를 바꾸지 않는다
    const c = await p.evaluate(async () => {
      const t0 = mtTl(), t1 = t0 + ' X';
      mtTrendPutAll(vibFakeSums({ ...mtTrendAll()[0], tail: t1 }, 20, 0));
      document.querySelector('#mt-body [data-mt="cmp:on"]').click();
      const sel = document.querySelector('#mt-body select[data-mtcmp="b"]'); sel.value = t1; sel.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise(r => requestAnimationFrame(r));
      const panes = [...document.querySelectorAll('#mt-body .mt-cmp-p')], cv = ['a~vt-chart', 'b~vt-chart'].map(i => document.getElementById(i));
      const out = { panes: panes.length, heads: panes.map(e => e.querySelector('h3, .mt-cmp-h')?.textContent.trim() || ''), cv: cv.map(e => !!e && e.width > 0), tail: mtTl() === t0 };
      _mt.tab = 'tr'; _mtRender(); await new Promise(r => requestAnimationFrame(r));
      out.tr = document.querySelectorAll('#mt-body .mt-cmp-p').length;
      document.querySelector('#mt-body [data-mt="cmp:off"]').click();
      out.off = !document.querySelector('#mt-body .mt-cmp');
      return out;
    });
    ok(c.panes === 2 && c.cv.every(Boolean) && c.tail && c.tr === 2 && c.off, `⇆ 2분할 비교 — 두 쪽 · 그림 둘 · 엔진 추세도 · 끄기 ${JSON.stringify(c)}`);
    // 🏥 기체 건강 · 🔬 계통 분석 · 🌀 로터 · 구동계(분석 강화 20가지) — 쌓인 요약으로 카드 · 판정 · 그림 · 정비 기록 · 진단 길잡이
    const an = await p.evaluate(async () => {
      const t = mtTl() + ' A', raf = () => new Promise(r => requestAnimationFrame(r)), q = s => document.querySelectorAll('#mt-body ' + s);
      mtTrendPutAll(anaFakeSums({ ...mtTrendAll()[0], tail: t }));
      _mt.trTail = t; _mt.tab = 'hl'; _mtRender(); await raf();
      const out = { cards: q('.hl-c').length, e1: (document.querySelector('#mt-body [data-mt="hl:sys:e1"] em') || {}).textContent || '', cal: q('.hl-cal button').length, map: q('.hl-map td.hl-cell').length, an: q('#mt-hl-an').length };
      document.querySelector('#mt-body [data-mt="hl:sys:e1"]').click(); await raf();
      out.det = q('canvas[id^="mt-hl-m"]').length;
      // 🚁 입체 기체 — 고른 계통의 부위 · 센서(점을 누르면 판정 · 근거 · 끌어 돌리기 · 보기 단추)
      const c3 = document.getElementById('mt-3d-hl'); out.c3 = !!c3 && c3.width > 100; out.s3 = q('.m3-list button').length;
      document.querySelector('#mt-body .m3-list button').click(); await raf(); out.i3 = (document.getElementById('mt-3d-info-hl') || {}).textContent || '';
      document.querySelector('#mt-body [data-mt="hl:v3:top"]').click(); await raf(); out.v3 = !!document.getElementById('mt-3d-hl');
      mtHlPick('dt'); await raf(); out.dt3 = q('.m3-list button').length;
      mtHlPick('fu'); await raf(); out.fu3 = [...q('.m3-list span')].map(e => e.textContent).filter(t => /^(FWD|FT1|FT2|AFT|F5) 셀|EXT AUX/.test(t)).length;
      mtHlPick('oil'); await raf(); const ob = [...q('.m3-list button')]; out.oil3 = ob.length; (ob.find(b => /MAIN P/.test(b.textContent)) || {}).click?.(); await raf(); out.oilI = (document.getElementById('mt-3d-info-hl') || {}).textContent || ''; mtHlPick('e1'); await raf();
      out.hyB = !!q('[data-mt="hl:v3:sys-hy"]').length; mtHlPick('hy'); await raf(); const hb = [...q('.m3-list button')]; out.hy3 = hb.length; out.hyT = [...q('.mt-card h3')].some(h => /유압 부위/.test(h.textContent)); (hb.find(b => /1 HYD PUMP/.test(b.textContent)) || {}).click?.(); await raf(); out.hyI = (document.getElementById('mt-3d-info-hl') || {}).textContent || ''; mtHlPick('e1'); await raf();
      out.elB = !!q('[data-mt="hl:v3:sys-el"]').length; mtHlPick('el'); await raf(); const eb = [...q('.m3-list button')]; out.el3 = eb.length; out.elT = [...q('.mt-card h3')].some(h => /전기 부위/.test(h.textContent)); (eb.find(b => /1 GEN/.test(b.textContent)) || {}).click?.(); await raf(); out.elI = (document.getElementById('mt-3d-info-hl') || {}).textContent || ''; mtHlPick('e1'); await raf();
      mtHlPick('fu'); await raf(); out.fuL = [...q('.mt-note')].some(e => /교차공급\(X-FEED\)/.test(e.textContent)); ([...q('.m3-list button')].find(b => /1 F\/L PRES/.test(b.textContent)) || {}).click?.(); await raf(); out.fuI = (document.getElementById('mt-3d-info-hl') || {}).textContent || ''; mtHlPick('e1'); await raf();
      out.ecB = !!q('[data-mt="hl:v3:sys-ec"]').length; mtHlPick('ec'); await raf(); const cb = [...q('.m3-list button')]; out.ec3 = cb.length; out.ecT = [...q('.mt-card h3')].some(h => /공조 부위/.test(h.textContent)); (cb.find(b => /냉방 압축기/.test(b.textContent)) || {}).click?.(); await raf(); out.ecI = (document.getElementById('mt-3d-info-hl') || {}).textContent || ''; mtHlPick('e1'); await raf();
      out.aiB = !!q('[data-mt="hl:v3:sys-ai"]').length; mtHlPick('ai'); await raf(); const ib = [...q('.m3-list button')]; out.ai3 = ib.length; out.aiT = [...q('.mt-card h3')].some(h => /방빙 부위/.test(h.textContent)); (ib.find(b => /NO1/.test(b.textContent)) || {}).click?.(); await raf(); out.aiI = (document.getElementById('mt-3d-info-hl') || {}).textContent || ''; mtHlPick('e1'); await raf();
      const tt = mtTrendAll().filter(s => s.tail === t), at = tt[tt.length - 6].t0 - 3600e3, w = document.getElementById('mt-wrap');
      w.querySelector('[data-mtxin="t"]').value = new Date(at - new Date(at).getTimezoneOffset() * 60e3).toISOString().slice(0, 16);
      w.querySelector('[data-mtxin="sys"]').value = 'e1'; w.querySelector('[data-mtxin="txt"]').value = '1번 엔진 압축기 세척';
      w.querySelector('[data-mt="hl:mxadd"]').click(); await raf();
      out.mx = mxLog().filter(e => e.tail === t).length; out.ba = [...q('.mt-card')].find(e => /정비 기록 · 정비 앞뒤/.test(e.textContent))?.querySelector('table')?.textContent || '';
      out.ls = !!localStorage.getItem('kuh.mtMx');
      for (const s of ['eng', 'oil', 'use', 'sen', 'af']) { _mt.tab = 'an'; mtAnClick('sec:' + s); await raf(); out['an_' + s] = q('canvas[id^="mt-an-"]').length; }
      for (const s of ['pol', 'bl', 'map', 'gm', 'cd', 'dx']) { _mt.tab = 'ra'; mtRaClick('sec:' + s); await raf(); out['ra_' + s] = q('.mt-card').length; }
      out.dx = [...q('.ra-dx b')].map(e => e.textContent).join(' | ');
      mtRaClick('sec:map'); await raf(); out.loc = q('.ra-map g.lc').length;
      return out;
    });
    ok(an.cards === 10 && /주의|초과|관찰/.test(an.e1) && an.cal > 0 && an.map >= 10 && an.an === 1 && an.det >= 4, `🏥 기체 건강 — 계통 카드 10 · 1번 엔진 '${an.e1}' · 달력 · 호기 × 계통 · 이상 점수 · 자세히 그림 ${an.det}`);
    ok(an.c3 && an.s3 >= 5 && /1번/.test(an.i3) && an.v3 && an.dt3 >= 17 && an.fu3 === 7 && an.oil3 >= 10 && /50 psi/.test(an.oilI) && an.hyB && an.hyT && an.hy3 >= 8 && /2,200 psi/.test(an.hyI) && an.elB && an.elT && an.el3 >= 8 && /108 ~ 118 V/.test(an.elI) && an.fuL && /5 ± 0.5 psi/.test(an.fuI) && an.ecB && an.ecT && an.ec3 >= 7 && /2\.0 bar/.test(an.ecI) && an.aiB && an.aiT && an.ai3 >= 8 && /NG 87 %/.test(an.aiI), `🚁 입체 기체 — 1번 엔진 센서 ${an.s3} · 구동계 ${an.dt3} · 연료 셀 · 보조탱크 ${an.fu3} · 오일 ${an.oil3} '${an.oilI.slice(0, 50)}' · 유압 ${an.hy3} '${an.hyI.slice(0, 50)}' · 전기 ${an.el3} '${an.elI.slice(0, 40)}' · 연료 배관 '${an.fuI.slice(0, 40)}' · 공조 ${an.ec3} '${an.ecI.slice(0, 40)}' · 방빙 ${an.ai3} '${an.aiI.slice(0, 40)}' · 고른 센서 '${an.i3.slice(0, 60)}'`);
    ok(an.mx === 1 && an.ls && /세척/.test(an.ba) && /→/.test(an.ba), `🔧 정비 기록 — kuh.mtMx 에 저장 · 정비 앞뒤 견줌 ${an.ba.slice(0, 120)}`);
    ok(an.an_eng >= 10 && an.an_oil >= 6 && an.an_use >= 3 && an.an_sen === 5 && an.an_af === 6, `🔬 계통 분석 — 갈래마다 그림 ${JSON.stringify(Object.fromEntries(Object.entries(an).filter(([k]) => k.startsWith('an_'))))}`);
    ok(an.ra_pol >= 2 && an.ra_bl >= 1 && an.ra_gm >= 1 && an.ra_cd >= 3 && an.loc === 11 && /엔진 성능|행어/.test(an.dx), `🌀 로터 · 구동계 — 극좌표 · 블레이드 · 구동계 지도 ${an.loc}곳 · 행렬 · 조건 · 진단 '${an.dx}'`);
    // 📁 폴더 열기 — 하위 폴더까지(폴더마다 한 묶음 · HUMS 가 아닌 파일은 건너뜀)
    const fd = path.join(os.tmpdir(), 'kuh-hums-dir-' + process.pid), fl = await p.evaluate(() => {
      const out = [], b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s); };
      for (let k = 0; k < 9; k++) { const f = humsFakeMake({ day: [2025, 3, 1 + k], ses: 40 + k, hour: 9 }), d = `2025/03/${1 + k}${k === 8 ? '/a/b' : ''}`; out.push([d + '/MFLIT.HSD', b64(f.u8)], [d + '/IDENT.HSD', b64(f.ident)]); }
      return out; });
    for (const [rel, b] of fl) { const f = path.join(fd, 'HUMS', rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(b, 'base64')); }
    fs.writeFileSync(path.join(fd, 'HUMS', 'note.txt'), 'x');
    const n0 = await p.evaluate(() => { self.mtPwAsk = async () => ({ s: 'test', h: 'test' }); _mt.msg = ''; return mtStoreList().length; });
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('#mt-wrap .mt-top [data-mt="opendir"]')]); await fc.setFiles(path.join(fd, 'HUMS'));
    await p.waitForFunction(() => /📁 .*비행 9개를 읽었습니다/.test(_mt.msg), null, { timeout: 60000 }).catch(() => {});
    const dr = await p.evaluate(() => ({ msg: _mt.msg, n: mtStoreList().length }));
    fs.rmSync(fd, { recursive: true, force: true });
    ok(dr.n - n0 === 9 && /비행 9개/.test(dr.msg), `📁 폴더 열기 — 하위 폴더 9곳의 비행 9개 ${JSON.stringify({ ...dr, n0 })}`);
    ok(!p.errs.length, `페이지 오류 없음 ${p.errs.join(' | ')}`);
    await p.close();
  }
} catch (e) { ok(false, e.message); }
await browser.close();
server.close();
console.log(fail ? `\n✗ ${fail}개 실패` : '\n✓ 모두 통과');
process.exit(fail ? 1 : 0);
