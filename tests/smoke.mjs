// 스모크 검사 — 시작 화면(Cockpit Mode · 🔧 MAINTENANCE 둘뿐) · HUMS 재생 조종석 · MAINTENANCE · 🎬 그 순간 → 조종석 재생
//   node tests/smoke.mjs   (playwright 가 있어야 한다 — npm ci)
//   실제 HUMS 자료(정부 항공기 운항 기록)는 저장소에 넣지 않는다 — tests/hums-fake.js 가 같은 형식의 가짜 MFLIT.HSD 를 만든다.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FAKE = fs.readFileSync(path.join(ROOT, 'tests/hums-fake.js'), 'utf8');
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
      lsSetJson('mtTrend', [{ ...s, id: 'LEGACY1', t0: s.t0 - 1e12 }]);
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
} catch (e) { ok(false, e.message); }
await browser.close();
server.close();
console.log(fail ? `\n✗ ${fail}개 실패` : '\n✓ 모두 통과');
process.exit(fail ? 1 : 0);
