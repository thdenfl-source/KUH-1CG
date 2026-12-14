#!/usr/bin/env node
// 캐시 번호 올리기 — sw.js 의 CACHE(kuh-hums-vNNN)를 올리고 파일마다 내용 지문을 다시 적는다(관리 1 · tools/content-hash.mjs):
//   sw.js HASH · index.html · remote.html 스크립트 꼬리표 ?v=<그 파일 지문> · <meta name="app-ver" content="NNN">
//   node tools/bump-cache.mjs        → 하나 올림
//   node tools/bump-cache.mjs 700    → 그 번호로
// (번호는 그대로 두고 지문만 다시 적기는 node tools/gen-core.mjs · tests/check-swver.mjs 가 어긋나면 실패시킨다)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPlan, hashApply } from './content-hash.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const swF = path.join(ROOT, 'sw.js'), sw = fs.readFileSync(swF, 'utf8');
const cur = +((sw.match(/const CACHE\s*=\s*'kuh-hums-v(\d+)/) || [])[1]);
if (!cur) { console.error('sw.js 에서 CACHE 번호를 찾지 못했습니다'); process.exit(1); }
const next = process.argv[2] ? +process.argv[2] : cur + 1;
const plan = hashPlan(ROOT, String(next), sw.replace(/(const CACHE\s*=\s*')kuh-hums-v[^']+'/, `$1kuh-hums-v${next}'`));
hashApply(ROOT, plan, true);
console.log(`캐시 v${cur} → v${next} · 지문 ${Object.keys(plan.HASH).length}개 · 스크립트 꼬리표 ${plan.tags}개`);
