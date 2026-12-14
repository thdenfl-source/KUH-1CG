#!/usr/bin/env node
// 관리 11 — 배포할 때 캐시 번호에 꼬리를 붙인다(손으로 올리지 않아도 배포마다 새 번호가 된다).
//   node tools/stamp-cache.mjs <폴더> <꼬리>     예) node tools/stamp-cache.mjs "$RUNNER_TEMP/site" 57
//   sw.js      const CACHE = 'kuh-hums-v859'  → 'kuh-hums-v859.57'
// 관리 1 — 파일마다 내용 지문(tools/content-hash.mjs)도 그 폴더의 파일로 다시 셈한다(배포본은 줄인 파일이라 저장소 지문과 다르다)
//   sw.js HASH · index.html · remote.html 스크립트 꼬리표 ?v=<그 파일 지문> · <meta name="app-ver" content="859.57">(🩺 진단 · 💡 건의사항이 읽는다)
// 저장소 파일은 그대로 두고 배포본(.github/workflows/deploy.yml — tools/build-dist.mjs 로 줄인 뒤) · Flightsimulator 복사본(sync-fs.yml)에만 쓴다.
// 꼬리 · 지문이 이미 붙어 있으면 바꾼다(같은 폴더에 두 번 돌려도 된다).
import fs from 'node:fs';
import path from 'node:path';
import { hashPlan, hashApply } from './content-hash.mjs';

const dir = process.argv[2], tail = String(process.argv[3] || '').trim();
if (!dir || !/^[0-9A-Za-z-]{1,40}$/.test(tail)) { console.error('쓰는 법: node tools/stamp-cache.mjs <폴더> <꼬리(숫자 · 영문 · -)>'); process.exit(2); }
const swF = path.join(dir, 'sw.js');
const sw = fs.readFileSync(swF, 'utf8');
const m = sw.match(/const CACHE\s*=\s*'kuh-hums-v(\d+)(?:\.[0-9A-Za-z-]+)?'/);
if (!m) { console.error('sw.js 에서 CACHE 를 찾지 못했습니다'); process.exit(1); }
const num = m[1], stamp = `${num}.${tail}`;
let plan;
try { plan = hashPlan(dir, stamp, sw.replace(m[0], `const CACHE = 'kuh-hums-v${stamp}'`)); }
catch (e) { console.error(e.message); process.exit(1); }
if (!plan.tags) { console.error('index.html 에서 ?v= 꼬리표를 찾지 못했습니다'); process.exit(1); }
hashApply(dir, plan, true);
console.log(`캐시 번호 ${num} → ${stamp} · 지문 ${Object.keys(plan.HASH).length}개 · 스크립트 꼬리표 ${plan.tags}개(파일마다 지문)`);
