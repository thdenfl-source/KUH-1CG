# KUH-1CG HUMS — 흰수리 정비 관리

흰수리(KUH-1CG) 정비 관리를 위한 **HUMS 분석 전용** 웹 앱입니다.
[shinesong](https://github.com/thdenfl-source/shinesong)(종합 시뮬레이터)에서 흰수리만 떼어 왔습니다.

## 화면 두 가지

| 시작 화면 | 하는 일 |
|---|---|
| **🔧 MAINTENANCE** | HUMS 자료 분석 — 한계 초과 · TQ 분할 · 비행 품질 · 연료 · 진동 · 비행시간 관리 · 엔진 추세 · HUMS 상태 · 보고 |
| **Cockpit Mode — HUMS 재생** | HUMS 기록을 열면 그 비행의 자세 · 속도 · 고도 · 엔진 값(TQ · NG · NP · TOT · 연료 흐름 · NR)대로 3D 조종석의 PFD · MFD · 엔진 계기가 움직입니다. **조종(비행 시뮬레이터)은 하지 않습니다.** |

- 조종석에서: 🛩 HUMS 재생 창 → **📂 HUMS 열기**(HUMS 폴더 zip · MFLIT.HSD + INDEX.INX · IDENT.HSD) → 바로 재생.
  아래 재생 막대로 ▶ ❚❚ · ⏪ ⏩(10초) · ⏮ ⏭(사건) · 배속 · A~B 구간 반복 · 외부화면.
- MAINTENANCE 에서 **🎬** 를 누르면 그 순간을 저장해 두고 시작 화면으로 돌아갑니다 → **Cockpit Mode** 를 누르면 그 시각부터 조종석에서 재생합니다.
- 자료는 이 기기(브라우저) 안에서만 읽습니다 — 서버로 보내지 않습니다.

## shinesong 에서 뺀 것

- 다른 기종(Bell 206 · R22 · 500MD · 팬더 · S-92 · KA-32 · CN-235)의 파일과 소리
- 📡 ATC 관제석 · 🎯 탑재장비(전탐석 EO/IR · 레이더 · 탐조등) 창
- 시작 화면의 PC · Simple · SIM 화면, 시작 공항 고르기, 처음 켤 때의 시뮬레이터 사용 안내
- 조종석의 조종 단추(PAUSE · SHIP · SAR · 화면 조종간 · GYRO · 회전익 특성 · 시작 위치 · GOD · 분할화면) — `js/90-kuh.js` 가 감춘다

비행 모델 · 조종 파일(js/07 · 14 · 12 등)은 아직 남아 있습니다 — 조종석 그림과 계기가 그 상태를 읽기 때문입니다.
HUMS 전용으로 더 다듬으면서 덜어 낼 예정입니다.

## 개발

```sh
npm install                      # playwright(검사용)
npm test                         # 스모크 — 시작 화면 · HUMS 재생 조종석 · MAINTENANCE · 🎬 연결
node tools/gen-core.mjs          # index.html 을 고친 뒤 sw.js(오프라인 캐시 목록 · 지문)를 다시 쓴다
node tools/bump-cache.mjs        # 앱 파일을 고쳐 배포할 때 캐시 번호를 올린다
```

빌드는 없습니다 — GitHub Pages 에 저장소 파일 그대로 올리면 됩니다.
실제 HUMS 자료(정부 항공기 운항 기록)는 저장소에 넣지 않습니다(검사는 `tests/hums-fake.js` 의 가짜 자료를 씁니다).
