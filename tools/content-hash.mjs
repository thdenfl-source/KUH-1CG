// 관리 1 — 바뀐 파일만 받기: 파일마다 내용 지문(SHA-256 16진 앞 12자) 한 곳
//   sw.js     const HASH = { "./js/00-ui.js": "3fa9c2…", … };   (CORE · LAZY · LATER — 고쳐 쓰는 페이지 index.html · remote.html 은 빼고)
//   index.html · remote.html   js/…js?v=<그 파일 지문>"  ·  <meta name="app-ver" content="<판>">
//   서비스 워커(sw.js)는 지문이 같은 파일을 옛 캐시에서 옮기고 바뀐 것만 받는다 · 받은 것은 지문을 맞춰 본 뒤 캐시에서 바로 낸다.
//   브라우저도 바뀐 파일만 주소(?v=)가 바뀌므로 나머지는 제 캐시를 그대로 쓴다.
//   저장소: node tools/bump-cache.mjs(번호 + 지문) · node tools/gen-core.mjs(지문만) · gen-core --check 가 맞는지 본다
//   배포본: tools/stamp-cache.mjs 가 줄인 파일로 다시 셈한다(판 번호에 배포 꼬리)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const PAGES = ['index.html', 'remote.html'];
const STAMPED = new Set(PAGES.map(p => './' + p));
export const HASH_RE = /const HASH = (?:null|\{[\s\S]*?\n\});/;
export const swList = (sw, name) => [...((sw.match(new RegExp(`const ${name}\\s*=\\s*\\[([\\s\\S]*?)\\n\\];`)) || [, ''])[1]).matchAll(/'(\.\/[^']+)'/g)].map(m => m[1]);
export const hex12 = buf => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12);
export function readHash(sw) { const m = sw.match(/const HASH = (\{[\s\S]*?\n\});/); try { return m ? JSON.parse(m[1]) : null; } catch (e) { return null; } }

// 폴더의 sw.js · 페이지를 지문대로 고친 글을 돌려준다(쓰지 않는다) — ver: <meta name="app-ver"> 에 적을 판
export function hashPlan(dir, ver, sw = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8')) {
  if (!HASH_RE.test(sw)) throw new Error('sw.js 에서 const HASH = …; 를 찾지 못했다');
  const HASH = {};
  for (const u of [...new Set([...swList(sw, 'CORE'), ...swList(sw, 'LAZY'), ...swList(sw, 'LATER')])]) {
    const f = path.join(dir, u.slice(2));
    if (!STAMPED.has(u) && fs.existsSync(f)) HASH[u] = hex12(fs.readFileSync(f));
  }
  const out = { 'sw.js': sw.replace(HASH_RE, `const HASH = ${JSON.stringify(HASH, null, 2)};`) };
  let tags = 0;
  for (const p of PAGES) {
    const f = path.join(dir, p);
    if (!fs.existsSync(f)) continue;
    const meta = `<meta name="app-ver" content="${ver}">`;
    let t = fs.readFileSync(f, 'utf8').replace(/(<script src="(js\/[^"?]+\.js))(?:\?v=[0-9A-Za-z.-]+)?"/g, (s, a, src) => { tags++; return `${a}?v=${HASH['./' + src] || ver}"`; });
    t = /<meta name="app-ver" content="[^"]*">/.test(t) ? t.replace(/<meta name="app-ver" content="[^"]*">/, meta) : t.replace(/<head>\n?/, `<head>\n${meta}\n`);
    out[p] = t;
  }
  return { HASH, out, tags };
}
// 고친 글 가운데 지금과 다른 파일 이름들 — write 면 쓴다
export function hashApply(dir, plan, write) {
  const diff = Object.entries(plan.out).filter(([f, t]) => fs.readFileSync(path.join(dir, f), 'utf8') !== t).map(([f]) => f);
  if (write) for (const f of diff) fs.writeFileSync(path.join(dir, f), plan.out[f]);
  return diff;
}
