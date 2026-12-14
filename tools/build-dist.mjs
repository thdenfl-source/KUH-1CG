// 효율 4 — 배포본(dist/) 만들기: js/ 파일을 하나씩 줄인다(주석 · 빈칸 · 지역 이름 줄이기).
//   node tools/build-dist.mjs [출력 폴더=임시폴더/vfrsim-dist]   (저장소 밖에 만든다 — 안에 두면 커밋에 섞이기 쉽다)    (terser 가 있어야 줄인다 — 없으면 그대로 복사하고 알린다)
//   · 파일을 합치지 않는다 — 클래식 스크립트를 한 파일로 합치면 함수 끌어올리기 · 'use strict' · 한 파일의 오류가 뒤 파일까지
//     멈추는 범위가 달라져 동작이 바뀐다. 파일마다 줄이면 동작은 같고 받는 양만 준다(GitHub Pages 는 HTTP/2 라 파일 수는 덜 중요하다).
//   · 맨 위(전역) 이름은 그대로 둔다(파일끼리 전역으로 부른다) · 함수 이름도 그대로(진단 · 일꾼 글 만들기가 fn.name · toString 을 쓴다).
//   · index.html · sw.js · vendor · 그림 · 소리 · data 는 그대로 복사한다(캐시 번호 ?v= 는 뒤이어 tools/stamp-cache.mjs 가 파일마다 지문으로 바꾼다).
//   · 사이트에 쓰지 않는 저장소 파일(작업 지침 · npm · 운영 문서 · 라이브러리 목록 · 만드는 스크립트)은 빼고 복사한다(관리 4 — SKIP · DROP).
//   검사: APP_ROOT=<출력 폴더> node tests/run.mjs '스모크' — 줄인 배포본으로 검사를 돌린다(tests/lib/env.mjs).
//   지금 사이트는 저장소의 파일을 그대로 배포한다(이 배포본을 쓰려면 Pages 원본을 'GitHub Actions' 로 바꾸고
//   main 에 머지될 때 .github/workflows/deploy.yml 이 이 배포본을 만들어 내보낸다 — 그 전까지는 아무것도 바뀌지 않는다).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.resolve(ROOT, process.argv[2] || path.join(os.tmpdir(), 'vfrsim-dist'));
const SKIP = new Set(['.git', '.github', 'node_modules', 'tests', 'tools', 'dist', path.basename(OUT),
  // 관리 4 — 사이트에 쓰지 않는 저장소 문서 · 설정(작업 지침 · npm · 운영 문서 · 라이브러리 목록 · 아두이노 원본 — 앱은 13c-fcpfw.js 를 쓴다)
  'CLAUDE.md', 'package.json', 'package-lock.json']);
const DROP = ['docs/OPERATIONS.md', 'docs/manual-check.md', 'docs/fcp_panel', 'vendor/vendor.json', 'vendor/README.md'];
let terser = null;
try { terser = process.env.DIST_NOMIN ? null : await import('terser'); } catch (e) { terser = null; }   // DIST_NOMIN=1 — 줄이지 않고 복사만(검사 '관리 A')

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(ROOT)) {
  if (SKIP.has(f) || f.startsWith('.')) continue;
  fs.cpSync(path.join(ROOT, f), path.join(OUT, f), { recursive: true });
}
const dropped = DROP.filter(f => fs.existsSync(path.join(OUT, f)));
dropped.forEach(f => fs.rmSync(path.join(OUT, f), { recursive: true, force: true }));
// 만드는 스크립트(*.py)는 어디에 있든 뺀다
const pyWalk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? pyWalk(path.join(d, e.name)) : e.name.endsWith('.py') ? [path.join(d, e.name)] : []);
for (const f of pyWalk(OUT)) { fs.rmSync(f); dropped.push(path.relative(OUT, f)); }
let before = 0, after = 0, n = 0;
const jsDir = path.join(OUT, 'js');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
for (const f of walk(jsDir).filter(x => x.endsWith('.js'))) {
  const src = fs.readFileSync(f, 'utf8'); before += Buffer.byteLength(src);
  if (!terser) { after += Buffer.byteLength(src); continue; }
  const r = await terser.minify(src, {
    ecma: 2020, module: false, toplevel: false,
    compress: { passes: 1, keep_fnames: true, keep_classnames: true, toplevel: false, unused: false },
    mangle: { toplevel: false, keep_fnames: true, keep_classnames: true },
    format: { comments: false, ascii_only: false },
  });
  if (!r || typeof r.code !== 'string') throw new Error('줄이기 실패: ' + f);
  fs.writeFileSync(f, r.code); after += Buffer.byteLength(r.code); n++;
}
const kb = b => Math.round(b / 1024);
console.log(terser ? `배포본 ${path.relative(ROOT, OUT)}/ — js ${n}개 ${kb(before)}KB → ${kb(after)}KB (${Math.round(100 - after / before * 100)}% 줄임)`
                   : `terser 가 없어 줄이지 않고 복사만 했습니다(npm i -D terser) — ${path.relative(ROOT, OUT)}/`);
console.log(`사이트에 쓰지 않는 것 빼기 — ${[...SKIP].filter(f => !f.startsWith('.') && /\.\w+$/.test(f) && fs.existsSync(path.join(ROOT, f))).concat(dropped).join(' · ') || '없음'}`);
