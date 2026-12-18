# KUH-1CG — Claude 작업 지침

## 이 저장소는
- 흰수리(KUH-1CG) **정비 관리 · HUMS 분석 전용** 앱이다. shinesong(종합 시뮬레이터)에서 흰수리(내부 이름 `aw189`)만 떼어 왔다.
- 화면은 둘: **🔧 MAINTENANCE**(HUMS 분석 — `js/28b-hums.js` maintOpen → `js/80-maint*.js`) ·
  **Cockpit Mode — HUMS 재생**(HUMS 기록대로 조종석 계기가 움직인다 — `js/28-debrief.js` dbfReplay 를 조종석에서 · `js/90-kuh.js`).
- **조종(비행 시뮬레이터)은 쓰지 않는다** — 사용자 목적은 'HUMS 와 연동되어 움직이는 계기를 보는 것'. 새 기능도 이 방향으로.
- ATC 관제석 · 🎯 탑재장비(전탐석) 창 · 다른 기종은 두지 않는다.
- 이 저장소만의 손질은 되도록 `js/90-kuh.js` 한 곳에 둔다(shinesong 의 고친 점을 가져오기 쉽게).
  그 밖에 직접 고친 곳은 'KUH-1CG 저장소' 라는 주석으로 표시했다(`grep -rn "KUH-1CG 저장소" js`).

## 규칙
- 앱 파일(index.html · js)을 고치면 `node tools/gen-core.mjs`(sw.js 목록 · 지문) — 배포할 때 `node tools/bump-cache.mjs`(캐시 번호).
  새 js 파일은 index.html 에 넣고 `js/34-infra.js` DIAG_FILE_LABEL 에 이름을 붙인다(`gen-core --check` 가 알린다).
- **자료를 잃지 않게** — 정비 자료 localStorage 키는 `js/00-sched.js` LS_KUH(`kuh.` 붙임), IndexedDB 는 `kuhStore` · `kuhTrend` · `kuhRec` · `kuhSafe`.
  shinesong 의 키 · DB(`mtFleet` · `mtTrend` · `mtStore` · `mtRec` 등)는 읽기만 하고 지우거나 판 번호를 올리지 않는다.
  저장 모양을 바꾸면 옛 자료를 옮기는 코드를 더한다(지우지 않는다) — 정비 파일은 `kuhSafeWait()`(업데이트 전 자동 보관본) 뒤에 자료를 읽는다.
- 서비스 워커 캐시 이름은 `kuh-hums-` — 같은 github.io 주소의 shinesong 캐시(`vfr-flight-`)를 지우지 않는다.
- 검사: `npm test`(tests/smoke.mjs — 스모크) · `npm run check`. 실제 HUMS 자료는 저장소에 넣지 않는다(tests/hums-fake.js).
- 비밀번호는 SHA-256 해시로만 둔다(js/00-gate.js) — 평문은 어디에도 적지 않는다.
- **작업이 끝나면 PR 을 올리고 머지까지 한다 — 사용자가 맡겼다("항상 머지까지 다 해줘").** 이 세션에서 `npm test` · `npm run check` 가 통과하고
  PR 이 충돌 없이 머지될 수 있으면(`mergeable` true) `gh api -X PUT repos/thdenfl-source/KUH-1CG/pulls/<번호>/merge -f merge_method=merge -f sha=<head>` 로 머지한다.
  GitHub Actions '검사'(스모크 · sw.js 목록)가 돌면 그것도 통과해야 머지한다 — 저장소가 공개면 돈다(2026-12-18 일시 공개 · `workflow_dispatch` 로 손으로도 돌린다).
  비공개로 돌아가 결제 · 사용 한도 문제로 시작하지 못하면 로컬 검사 결과로 판단하고 그 사실을 사용자에게 알린다.
  머지 뒤 main 커밋의 'Workers Builds: kuh-1cg'(Cloudflare 배포 — kuh-1cg.mainternance.workers.dev)가 성공했는지 보고, 머지한 PR · 배포 결과를 알린다.
  shinesong 에도 같은 기능을 넣는 요청이면 그 저장소 CLAUDE.md 대로 PR · 머지까지 한다.
- 사용자에게는 친절하고 따뜻한 말투로, 한국어로 답한다.
