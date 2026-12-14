// ─────────────────────────────────────────────────────────────
// data/aip-meta.js — 항공 자료 출처 · 개정판 · 확인일 (관리 7 · 8)
// js/data 의 자료 파일마다 한 줄씩 둔다 — 자료 파일을 고치면 여기 amdt · checked 도 함께 고친다.
//   src     : 어디서 옮겼나(AIP 장 · 공개 자료 이름)
//   amdt    : 옮긴 개정판(AIP AMDT 번호 · 알 수 있는 만큼) — 모르면 ''
//   checked : AIP 와 마지막으로 맞춰 본 날(YYYY-MM-DD) — 모르면 '' (⚙ 설정 → 항공 자료 에서 '기록 없음'으로 보인다)
// tests/cases/admin.mjs 가 js/data 의 파일마다 이 표에 줄이 있는지 본다(새 자료 파일을 넣으면 줄도 넣는다).
// ─────────────────────────────────────────────────────────────
const AIP_META = [
  { file: 'airfield-info.js',  name: '비행장 주파수 · VOR · ILS · 활주로 · 표고', src: 'AIP AD 2 (각 비행장)',                       amdt: '',                          checked: '' },
  { file: 'airspace.js',       name: '공역(TMA · 관제권 · 제한/금지/위험 · FIR · KADIZ)', src: 'AIP ENR 2.1 · ENR 5.1~5.2',       amdt: '',                          checked: '' },
  { file: 'enr-routes.js',     name: '항로(경유점 이름만 — 좌표는 ifr-fixes.js · enr-vors.js)', src: 'AIP ENR 3.1 · 3.2',           amdt: '',                          checked: '' },
  { file: 'enr-vors.js',       name: '무선표지(VOR · VORTAC · TACAN)',              src: 'AIP ENR 4.1 · AD 2.24 차트',                  amdt: '공항 VOR 7개는 AIRAC 2026-11-25 차트 · 나머지는 옛 자료', checked: '2026-12-12' },
  { file: 'ifr-fixes.js',      name: 'IFR 픽스(항로 픽스 ENR_FIX_RAW — 한 곳 · 절차 전용 픽스)', src: 'AIP ENR 4.4 · AD 2 코딩 테이블', amdt: '김해 접근 픽스 · 군산 PORIX 는 AIRAC 2026-11-25 차트 · 나머지는 옛 자료', checked: '2026-12-12' },
  { file: 'helipads.js',       name: '병원 헬기장(권역외상센터 · 거점 병원 — 연습용 대략 자리)', src: '공개 지도(병원 건물 가운데 · 대략 값 · 확인 필요)', amdt: '',              checked: '' },
  { file: 'ifr-approaches.js', name: '계기 접근 절차(AIP 차트 · 표 없는 것은 DME 로 셈)',  src: 'AIP AD 2.24 INSTR APCH CHART(코딩 표 · Fix/Point 표)', amdt: 'AIRAC 2026-11-25 발효', checked: '2026-12-12' },
  { file: 'ifr-procedures.js', name: 'SID · STAR · 접근절차',                        src: 'AIP AD 2 코딩 테이블 · 차트',                amdt: 'SID 는 AIRAC 2026-11-25 차트(AD 2.22 · 2.24) · STAR 는 2025~2026 AMDT(공항마다 다름 · 광주는 AIRAC 2026-11-25 코딩 표)', checked: '2026-12-12' },
  { file: 'loc-stations.js',   name: '로컬라이저(ILS LOC) 표지소',                    src: 'AIP AD 2.19',                               amdt: 'AMDT 6/22 ~ 3/26(공항마다 — 파일 안 주석)', checked: '' },
  { file: 'obstacles.js',      name: '바다 · 해안 장애물(풍력 단지 · 다리 주탑 · 항만 크레인 — 연습용 대략 값)', src: '공개 자료(언론 · 지도 — 대략 자리 · 높이 · 확인 필요 · ENR 5.4 아님)', amdt: '', checked: '' },
  { file: 'runways.js',        name: '활주로 양끝 · 폭 · 공항표고',                     src: 'OurAirports runways.csv(공개 자료)',         amdt: '',                          checked: '' },
  { file: 'terminal-fixes.js', name: 'SID 터미널 픽스',                              src: 'AIP AD 2 코딩 테이블',                        amdt: '울산 PU8xx · 울진 TLxxx · 인천 EKITO 는 AIRAC 2026-11-25 · 나머지는 옛 자료', checked: '2026-12-12' },
];
