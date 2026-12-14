#!/usr/bin/env node
// 최적화 8 — 파일 목록을 index.html 하나에서 만든다.
//   파일을 나누거나 더하면 예전에는 index.html · sw.js CORE(오프라인 캐시) · 34-infra.js 진단 이름표 세 곳을 손으로 고쳤다.
//   이제 index.html 만 고치고 이것을 돌린다:
//     node tools/gen-core.mjs          → sw.js 의 CORE(index.html 차례대로) · LAZY · LATER 목록을 다시 쓴다
//     node tools/gen-core.mjs --check  → 다시 쓸 것이 있거나 진단 이름표(34-infra.js DIAG_FILE_LABEL)가 빠진 파일이 있으면 1 로 끝난다(npm run check · CI)
//   CORE 에 넣는 것 — index.html · manifest · 아이콘 · 문서(지금 목록의 것 그대로) · index.html 이 읽는 vendor 파일 ·
//     AIP 자료(js/data) · 앱 코드(js/ — 기종 전용 파일 포함 · 읽는 차례)
//   LAZY(관리 3) — 쓸 때 읽는 라이브러리(js/00-ui.js LIB_SRC · LIB_CSS · pdf.js 일꾼) — 설치 때 받지 않고 처음 쓸 때 담긴다
//   LATER — 소리(sounds/ — tools/sounds/encode.mjs 가 만든 MP3) · 앱 파일을 다 담은 뒤 둘씩
//   진단 이름표는 사람이 붙이는 이름이라 만들지 않는다 — 빠진 파일만 알린다.
//   지문(관리 1 · tools/content-hash.mjs) — 위 목록 파일마다 내용 지문을 sw.js HASH · 스크립트 꼬리표 ?v= 에 다시 적는다
//     (앱 파일을 고친 뒤 이것을 돌린다 — 번호까지 올리려면 node tools/bump-cache.mjs · --check 는 어긋나면 실패)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPlan, hashApply } from './content-hash.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const PAGES = ['index.html', 'remote.html'].filter(f => fs.existsSync(path.join(ROOT, f)));   // 앱 · 📱 기기 분리의 휴대 기기 화면
const html = PAGES.map(read).join('\n'), swPath = path.join(ROOT, 'sw.js'), sw = read('sw.js');

const refs = [];
for (const m of html.matchAll(/<(?:script[^>]*\ssrc|link[^>]*rel="stylesheet"[^>]*\shref)="(?!https?:)([^"?]+)/g)) if (!refs.includes(m[1])) refs.push(m[1]);
const ui = read('js/00-ui.js');
const lib = [];
for (const k of ['LIB_SRC', 'LIB_CSS']) {
  const body = (ui.match(new RegExp(`const ${k}\\s*=\\s*\\{([^}]*)\\}`)) || [, ''])[1];
  for (const m of body.matchAll(/'(vendor\/[^']+)'/g)) lib.push(m[1]);
}
{ const w = ui.match(/workerSrc\s*=\s*'(vendor\/[^']+)'/); if (w) lib.push(w[1]); }   // pdf.js 일꾼
const vendor = [...new Set(refs.filter(f => f.startsWith('vendor/')))];
const lazy = [...new Set(lib)].filter(f => !vendor.includes(f));
const sounds = fs.readdirSync(path.join(ROOT, 'sounds')).filter(f => /\.(mp3|wav)$/.test(f)).sort().map(f => 'sounds/' + f);
const data = refs.filter(f => f.startsWith('js/data/'));
const code = refs.filter(f => f.startsWith('js/') && !f.startsWith('js/data/'));
const m0 = sw.match(/const CORE\s*=\s*\[([\s\S]*?)\n\];/);
if (!m0) { console.error('✗ sw.js 에서 const CORE = [ … ]; 를 찾지 못했다'); process.exit(1); }
const head = [...m0[1].matchAll(/'\.\/([^']+)'/g)].map(m => m[1]).filter(f => !f.startsWith('vendor/') && !f.startsWith('js/'));
const docs = head.filter(f => f.startsWith('docs/')), top = head.filter(f => !f.startsWith('docs/'));
PAGES.forEach((f, i) => { if (!top.includes(f)) top.splice(Math.min(i, top.length), 0, f); });
const q = f => `  './${f}',`;
const body = [
  ...top.map(q),
  '  // 외부 라이브러리 사본 — CDN 이 안 받아지면 앱이 통째로 죽으므로 직접 들고 있다(쓸 때 읽는 것은 아래 LAZY)',
  ...vendor.map(q),
  ...docs.map(q),
  '  // AIP 데이터 — 코드보다 먼저 로드된다',
  ...data.map(q),
  '  // 앱 코드 — index.html 이 읽는 차례대로(기종 전용 파일 포함) · 이 목록은 tools/gen-core.mjs 가 만든다(손으로 고치지 않는다)',
  ...code.map(q),
].join('\n');
const listRe = k => new RegExp(`const ${k}\\s*=\\s*\\[[\\s\\S]*?\\n\\];`);
for (const k of ['LAZY', 'LATER']) if (!listRe(k).test(sw)) { console.error(`✗ sw.js 에서 const ${k} = [ … ]; 를 찾지 못했다`); process.exit(1); }
const next = sw.replace(m0[0], `const CORE  = [\n${body}\n];`)
  .replace(listRe('LAZY'), `const LAZY = [\n${lazy.map(q).join('\n')}\n];`)
  .replace(listRe('LATER'), `const LATER = [\n${sounds.map(q).join('\n')}\n];`);
const missFile = [...vendor, ...lazy, ...data, ...code, ...top, ...docs].filter(f => !fs.existsSync(path.join(ROOT, f)));
// 진단 이름표(34-infra.js) — 앱 파일마다 이름이 있어야 진단 기록 화면이 기능 이름으로 보인다
const infra = read('js/34-infra.js');
const lab = (infra.match(/const DIAG_FILE_LABEL\s*=\s*\{([\s\S]*?)\n\};/) || [, ''])[1];
const labels = new Set([...lab.matchAll(/'([\w.-]+)'\s*:/g)].map(m => m[1]));
const noLabel = code.map(f => f.replace(/^js\//, '').replace(/\.js$/, '')).filter(k => !labels.has(k));
let bad = 0;
if (missFile.length) { bad++; console.error('✗ index.html · LIB_SRC 가 가리키는데 저장소에 없는 파일:\n  ' + missFile.join('\n  ')); }
if (noLabel.length) { bad++; console.error('✗ 진단 이름표(js/34-infra.js DIAG_FILE_LABEL)가 없는 앱 파일:\n  ' + noLabel.join('\n  ')); }
// 지문 — 목록을 고친 sw.js 로 셈한다(판 번호 = CACHE 의 kuh-hums-v 뒤 · 복사본은 꼬리까지)
const ver = (next.match(/const CACHE\s*=\s*'kuh-hums-v([^']+)'/) || [])[1];
if (!ver) { console.error('✗ sw.js 에서 CACHE 를 찾지 못했다'); process.exit(1); }
const plan = hashPlan(ROOT, ver, next);
const stale = hashApply(ROOT, { out: Object.fromEntries(Object.entries(plan.out).filter(([f]) => f !== 'sw.js')) }, false);
const swNext = plan.out['sw.js'];
const sum = `vendor ${vendor.length} · 자료 ${data.length} · 앱 코드 ${code.length} · LAZY ${lazy.length} · 소리 ${sounds.length} · 지문 ${Object.keys(plan.HASH).length}`;
if (swNext !== sw || stale.length) {
  if (CHECK) { bad++; console.error(`✗ sw.js CORE · 지문이 지금 파일과 다르다(${[...(swNext !== sw ? ['sw.js'] : []), ...stale].join(' · ')}) — node tools/gen-core.mjs 로 다시 만든다`); }
  else { hashApply(ROOT, plan, true); console.log(`sw.js CORE · 지문을 다시 썼다 — ${sum}`); }
} else console.log(`✓ sw.js CORE · 지문 — 지금 파일과 같다(${sum}) · 진단 이름표 ${noLabel.length ? '빠짐 ' + noLabel.length : '모두 있음'}`);
if (bad) process.exit(1);
