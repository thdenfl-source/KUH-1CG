'use strict';
// ══════════════════════════════════════════════════════
// 조정값 한곳(TUNE) — 성능 · 무게중심 · 위험 판정 기준을 여기 모은다.
//   교관이 값을 바꿔 보려면 이 파일만 고치면 된다(다른 파일은 TUNE.… 을 읽는다).
//   한 기기에서만 잠시 바꾸려면 localStorage 'shineTune' 에 JSON 으로 덮어쓸 값만 넣는다
//     예) localStorage.shineTune = '{"lte":{"yaw":30}}'  → 다시 불러오면 적용 · tuneReset() 로 지운다
// 이 파일은 00-aircraft.js 바로 뒤(index.html <head>)에 읽힌다 — 01-state.js 보다 먼저.
// ══════════════════════════════════════════════════════
const TUNE_DEFAULT = {
  // Bell 206B-3 성능(01-state.js B206P · 09-cdu.js PERF) — 최대 3,200lb · 표준 무게 3,000lb
  b206Perf: { wt: 3000, hovIge: 72, hovOge: 82, vy: 52, vi0: 14, par: 3.51e-5, fpmUp: 24, fpmDn: 38,
              vne: 130, vneAlt: 3000, vnePerKft: 3.5, mtaMax: 100, mtaFlatDa: 6000, mtaPerKft: 3.5, tqCont: 85 },
  // R22(단발 터빈 · 사진 속 훈련기) 성능 — 최대 2,550lb(계기판 위 VNE 표 'TAKE OFF GROSS WEIGHT UP TO 2550 LBS') · 표준 2,250lb
  //   VNE 100 KIAS(해면) · 3,000ft 위로 1,000ft 마다 3kt 줄어든다 · 토크 연속 100% · 5분 105%(연습용 근사 — 실기 RFM 값으로 바꿔 쓴다)
  r22Perf: { wt: 2250, hovIge: 70, hovOge: 80, vy: 50, vi0: 13, par: 4.2e-5, fpmUp: 22, fpmDn: 36,
             vne: 100, vneAlt: 3000, vnePerKft: 3, mtaMax: 100, mtaFlatDa: 5000, mtaPerKft: 3.5, tqCont: 85 },
  // 500MD 디펜더(육군 · Allison 250-C20B 420shp · 5날개) — 공개 제원으로 맞춘 연습용 근사(실기 교범 값을 받으면 바꾼다)
  //   최대 총중량 3,000lb · 표준 2,300lb(조종사 둘 · 연료 54gal) · VNE 152kt(해면 · 3,000ft 위로 1,000ft 마다 3kt) · Vy 60kt ·
  //   토크 연속 85% · 한계 100%(Bell 206 과 같은 눈금) · 가볍고 힘이 남아 호버 토크가 낮고 잘 오른다 · 동체가 매끈해 유해 항력이 작다
  md500Perf: { wt: 2300, hovIge: 64, hovOge: 75, vy: 60, vi0: 14, par: 2.6e-5, fpmUp: 30, fpmDn: 40,
               vne: 152, vneAlt: 3000, vnePerKft: 3, mtaMax: 100, mtaFlatDa: 7000, mtaPerKft: 3.5, tqCont: 85 },
  // AS565MB 팬더(AS365 N3 비행교범) — VNE 동력 비행 175kt · 무동력(토크 20% 미만) 135kt · 둘 다 해면에서 1,000ft 마다 3kt 줄어든다 ·
  //   비상 플로트 ARMED 90kt · Vy 75kt · NR 정상 345~360rpm · 최소 320 · 무동력 최대 395 · 100% = 350rpm · MTOW 4,300kg
  //   해경 B514 계기판 표지 'VNE LIMITED TO 150 kt I.A.S.' — 그 값이 먼저(vnePlacard) · NR 365 모드 135kt
  // Ka-32C(동축 반전 · 쌍발 TV3-117) — VNE 260km/h(140kt) · 해면에서 1,000ft 마다 3kt · Vy 120km/h(65kt) · 주로터 272rpm(4.5회/초) ·
  //   지름 15.9m · MTOW 11,000kg(외부 하중 12,700kg) — 연습용 근사(실기 비행교범 값으로 바꿔 쓴다)
  // S-92A — VNE 165kt(해면 · 고도 1,000ft 마다 3kt) · Vy 80kt · NR 258rpm(100%) · MTOW 12,020kg(26,500lb) · 연료 약 2,300kg
  // 흰수리(KUH-1CG) — 실제 HUMS 비행 기록(2026-12 · 한 비행 · 이륙 18,300lb · 외기 약 10°C)에서 거꾸로 맞춘 비행 모델(01-state.js KUH_HUMS)
  //   (처음에는 총중량을 PERF 호버표로 약 16,600lb 로 어림했다 — 실기는 교범 호버표보다 덜 들어 가볍게 나왔다 · 아래 hovOge)
  //   토크는 엔진 토크 TQ1 · TQ2 의 평균이다(28b-hums.js — 예전에 토크로 읽은 0x46 388 번 비트는 컬렉티브 위치였다)
  //   수평 비행 토크: 호버 OGE 80.4% · 60~80kt 바닥 47% · 92kt 50% · 100kt 57% · 112kt 68% · 125kt 80%(호버의 0.58 · 0.62 · 0.71 · 0.85 · 1.00)
  //     → 필요 동력 식(유도 몫 ind · 호버 유도속도 vi0(kt · 호버 77% 기준) · 유해 par %/kt³)을 이 표에 맞췄다(차이 rms 0.7% · 많아야 2.4%)
  //   상승: 남는 토크 1% 당 약 41.5fpm(가감속 몫을 뺀 회귀 · 그 구간 평균 무게 약 17,600lb — 처음에는 16,600lb 로 어림해 43 이었다) →
  //     16,000lb 기준 fpmUp 45(무게비로는 45.6 · HUMS 재생 오차가 가장 작은 44.5 ~ 45) — 교범 PERF 상승표(16,000lb 1% 당 41fpm)보다 10% 남짓 잘 오른다
  //     (호버 토크가 교범표보다 덜 드는 것과 같은 쪽 · 강하 fpmDn 도 같은 무게로 바로잡아 44)
  //   강하: 모자란 토크 1% 당 41~46fpm(HUMS 정상 강하 · 1,000fpm 남짓까지) — fpmDn 44 를 dnKnee 25% 까지,
  //     그보다 더 모자라면 레버를 다 내렸을 때 교범 3.2 자동회전 강하율(아래 kuhFlm.auto)이 나오는 기울기로(14-simmode.js simDnAutoSlope ·
  //     fpmDnAuto 67.5 는 그 표에 곧은 기울기 하나로 맞춘 값 — 수평 토크가 dnKnee 에 가까울 때만 쓴다).
  //     (HUMS 의 오토 RPM 점검 — 65~75kt · 레버 최하단 · 약 18,000lb — 5초 남짓 2,670 ~ 3,070fpm 은 강하가 자리 잡기 전 값으로 보고 교범을 따른다)
  //   자세 ↔ 속도(가감속 · 오르내림을 뺀 안정 자세): 호버 5.1° · 72kt 3.55° · 82kt 2.9° · 92kt 1.8° · 102kt 0.9° · 112kt 0° · 120kt −0.45°
  //     (HUMS 가 잰 127kt 위는 종전 표처럼 숙임 1° 당 약 2kt — 기수 −10° 140kt) — 토크와 무관해 그대로
  //   선회: 경사 = atan(V·선회율/g) 가 그대로 맞았다(기울기 1.00 · r 0.99) — 고치지 않는다
  //   가감속 · 승강 응답(dyn — 14c-simrotor.js simKuhDynW): HUMS 의 1분 구간 170개에 같은 토크 · 자세 · 경사를 넣어 되풀어 보고(재생 오차가 가장 작게) 맞췄다
  //     가감속(kt/s) = 자세 몫 + kq × 남는 토크(%) − kg × 상승률(1,000fpm) — tauA 초 늦게 붙는다
  //       자세 몫: 그 속도의 수평 자세보다 숙인(든) 각 dθ 에 kDn(kUp) — d0° 를 넘는 몫에는 kDn2(kUp2) 를 더 얹는다
  //       (실측은 1° 안팎의 작은 자세 차에 둔하고 크게 숙이거나 들면 세다 — 숙임 4° 초당 약 0.9kt · 듦 6° 약 1.3kt · 듦 15° 약 3.9kt)
  //       (종전 시뮬은 3초 만에 새 속도였다 — 실측은 1° 숙임에 40초 뒤 약 +5kt)
  //     상승률 = 남는 토크 몫(위 fpmUp · fpmDn) 을 tauV 초 늦게 + 운동에너지 몫(eta 1 — 줄인 ½V² 이 모두 고도 · 실측 1.03)
  //     재생 오차(1분 구간 58개 · 앱에서 되풀이 · 종전 → 지금): 10초 뒤 속도 11.1 → 1.8kt · 고도 34 → 12ft · 60초 뒤 9.9 → 2.8kt · 192 → 66ft
  //     HUMS 가 잰 범위(대기속도 v1 kt 위 · 엔진 출력 비행)에서 다 쓰고 v0 kt 아래 · 땅 위 · GSPD · 엔진 고장 자동회전은 종전 식(HUMS 에 없다)
  //     iasTau · iasAcc — IAS 모드가 그 가감속을 내도록 자세를 잡는다(남은 속도차 iasTau 초 · 많아야 초당 iasAcc kt)
  //   연료 흐름(ff — 18-system.js fuelFlow): 엔진마다 FF1 · FF2(pph)를 같은 엔진 토크에 맞춘 직선(안정 구간 약 6,800 표본 · RMS 9pph)
  //     ff = a + b × 토크(%) — 토크 17 ~ 93% 에서 ±10pph 안 · 지상 IDLE(NG 67 ~ 68%) idle pph · 시동 중에는 NG 를 따라 그만큼까지
  //     (토크 75% 순항이면 두 엔진 약 1,100pph — 1.56시간에 1,408lb 를 썼다)
  //   호버(hovOge · hovIge — 01-state.js hovOgeReal · hoverTqPair): 실기의 호버 토크 = 교범 PERF 호버표(09a oge16000 · oge19200 · igeOgeMap) × 비
  //     OGE — 바다 위 400 ~ 1,070ft 호버 여섯 번(4.7분): 실측 TQ 평균 80.3% · 그때 무게 17,440 ~ 17,750lb(이륙 18,300 − 탄 연료) ·
  //       같은 고도 · 10°C · 그 무게의 PERF OGE 86.9% → 0.923(호버마다 0.915 ~ 0.937 · 기온 ±5°C 에 ±0.005)
  //       바람: 대기속도 크기와 대지속도 벡터로 맞춘 바람 삼각형(기수 없이 · 오차 rms 1.7kt) — 그 앞뒤 12분 동안 5 ~ 6kt(북북서)로 가벼웠다.
  //       그 정풍이 덜어 준 몫은 운동량 이론으로 1% 남짓(조종사 어림 '많아야 3%' 안)인데, SIM 은 12kt 아래 바람에는 호버 토크를 덜어 주지 않으므로
  //       (전이양력 12 ~ 24kt · 01-state.js tqRequiredAt) 같은 바람에서 실기와 같은 토크가 나오게 실측을 그대로 무풍 호버로 쓴다
  //       (HUMS 1분 구간 170개 재생 오차 — 실측 그대로 2.46 · +1% 2.66 · +3% 3.59 · 종전 16,600lb 어림 2.48)
  //     IGE — 이륙: 땅에서 뜨는 토크 약 70% · 바퀴 8ft 남짓 호버 76 ~ 78%(18,300lb) → PERF IGE(바퀴 10ft) 81.8% 의 0.96
  //       (기압 고도가 땅 가까이서 내리바람에 흔들려 높이가 ±3ft 어림이다 — OGE 만큼 굳은 값은 아니다)
  //     PERF 화면의 IGE · OGE · MAX GW 는 교범값 그대로 두고, SIM 의 호버 토크 · 수평 비행 토크와 PERF 체공 · 항속 연료(09h)만 이것을 쓴다
  kuhHums: { ind: 0.85, vi0: 25.5, par: 2.701e-5, fpmUp: 45, fpmDn: 44, dnKnee: 25, fpmDnAuto: 67.5, hovOge: 0.923, hovIge: 0.96,
             ff: { a: 192, b: 4.76, idle: 135 },
             pitch: [[-10, 140], [-0.45, 120], [0, 112], [0.9, 102], [1.8, 92], [2.9, 82], [3.55, 72], [5.1, 0], [6.7, -40]],
             pitchDesc: [[-10, 140], [-0.45, 120], [0, 112], [0.9, 102], [1.8, 92], [2.9, 82], [3.55, 72], [4, 51], [6.6, 35], [8.1, 0]],
             dyn: { kDn: 0.12, kUp: 0.05, d0: 1.5, kDn2: 0.15, kUp2: 0.23, kq: 0.045, kg: 0.83, eta: 1, tauA: 2.2, tauV: 2.0, v0: 30, v1: 45, iasTau: 5, iasAcc: 1.5 } },
  // 흰수리(KUH-1CG) 비행교범 도표 값(사용자가 올린 교범 도표 정리 자료 — FLM 1.3 · 1.5 · 3.2 · 4.2 · 4.6)
  //   auto — 3.2 자동회전 강하율(IAS kt → fpm · 75kt 가 가장 덜 내려간다) · glide — 활공거리(NM / 1,000ft · 100kt 가 가장 멀다)
  //     표는 autoWt lb · 해면 · 15°C 의 값으로 보고, 다른 무게 · 밀도고도 · 경사는 '수평 비행 토크 ÷ 무게' 의 비로 옮긴다(01-state.js kuhAutoRod)
  //     (예전에는 HUMS 오토 RPM 점검 5초 남짓 2,670 ~ 3,070fpm 에 맞춰 70kt 약 2,750fpm 이었다 — 사용자가 교범 표를 골랐다 · 2026-12)
  //   mgb — 주 기어박스 토크 한계(%): 두 엔진 5분(70kt 아래 · 호버) 114 · 연속 100 · 한 엔진 연속 144 · 2.5분 165
  //     PERF 의 가용 토크(MTA)는 엔진 표 값과 이 한계 가운데 작은 것(교범 4.9 MFD 예 — 535ft · 25°C 에서 엔진 117% 이지만 MTA 114%)
  //   eaft — E-AUX 외부 보조연료탱크(FLM 1.2 · 5.24): 탱크 458.6 lb(115,553 in·lb) + 지지대 · 페어링 347.4 lb(87,534 in·lb) = 806 lb @ STA 252.0 ·
  //     달면 VNE 130 · 무동력(자동회전) VNE 110 KIAS(FLM 1.2.1 그림 1 적색 파선 LIMIT FOR EAFT — 5.24 의 120 과 어긋나 1.2.1 을 따른다) · 착빙 조건 비행 금지(36e-kuhflm.js) · 연료 체적 · 불가용은 18-system.js FUEL_AUX_CAP(압력식 576 · 중력식 595 · 1기 불가용 16)
  //   offTq — 이 토크(%) 아래면 무동력(자동회전)으로 보고 무동력 VNE 를 쓴다(SIM 속도 초과 — 14c-simrotor.js simVneLim)
  //   off — 무동력 VNE(FLM 1.2.1 그림 1 POWER OFF — 기압고도 · 외기 · 총중량 축 없음 · 36e kuhVneOff): 밀도고도의 직선을 cap 에서 자른다
  //     v0 · da0 · perKft 는 교범 예 두 점(10,000ft · −10°C → 약 117.5 · 14,000ft · 10°C → 약 107 KIAS)을 이 앱의 밀도고도(01-state.js densityAltFt —
  //     9,400 · 16,760ft)로 이은 것 — 도표 원본의 다른 점으로 다시 맞출 수 있다(교관 조정값) · cap 120(기본) · EAFT 는 eaft.vneOff 110 · min 90(도표 축 끝)
  kuhFlm: { autoWt: 18300,
            auto: [[30, 3450], [45, 2800], [60, 2400], [75, 2250], [90, 2600], [100, 2980], [105, 3228], [120, 3950]],
            glide: [[30, 0.15], [45, 0.27], [60, 0.42], [75, 0.56], [90, 0.62], [100, 0.64], [105, 0.63], [120, 0.52]],
            mgb: { aeo5: 114, aeoCont: 100, oeiCont: 144, oei25: 165 },
            eaft: { hw: 806, tank: 458.6, mount: 347.4, vne: 130, vneOff: 110 }, offTq: 10,
            off: { cap: 120, v0: 117.5, da0: 9400, perKft: 1.43, min: 90 },
            // oeiRoc — OEI 상승률(FLM 4.4.3 그림 1 · 4.4 그림 2): 100% NR · 40 KIAS 위에서 한 엔진 가용 ΔTQ(%) 가 dTq 늘 때마다 fpm 오른다(gw lb 기준 —
            //   무게에 거꾸로 비례 · 도표 위 끝 max fpm) · 36k-kuhsys4.js kuhOeiRoc · 09h perfExt rocOei
            oeiRoc: { dTq: 28, fpm: 1000, gw: 18000, max: 1500 } },
  s92Perf: { vne: 165, vneAlt: 0, vnePerKft: 3, vy: 80, nrRpm: 258, mtowKg: 12020, fuelKg: 2300 },
  ka32Perf: { vne: 140, vneAlt: 0, vnePerKft: 3, vy: 65, nrRpm: 272, mtowKg: 11000, fuelKg: 2500 },
  as565Perf: { vne: 175, vnePlacard: 150, vneNr365: 135, vneOff: 135, vneFloat: 90, vneAlt: 0, vnePerKft: 3, offTq: 20, vy: 75, nr100: 350, nrLo: 345, nrHi: 360, nrMin: 320, nrMax: 395, mtowKg: 4300 },
  // 500MD 무게 · 균형(근사 · in) — 앞좌석 78 · 뒤 칸 108 · 연료(객실 바닥 아래 · 뒤) 104 · 허용 앞 99 · 뒤 106
  md500Arm: { empty: 103.0, pilot: 78, copilot: 78, rear: 108, cargo: 112, fuel: 104.0 },
  md500Cg:  { fwd: 99.0, aft: 106.0 },
  r22Arm: { empty: 101.0, pilot: 79, copilot: 79, rear: 79, cargo: 120, fuel: 105.0 },
  r22Cg:  { fwd: 93.0, aft: 106.0 },
  // Bell 무게 · 균형(25-b206panel.js) — 팔 길이(in) · 무게중심 한계(in)
  b206Arm: { empty: 116.5, pilot: 65, copilot: 65, rear: 104, cargo: 148, fuel: 110.3 },
  b206Cg:  { fwd: 106.0, aft: 114.2 },
  // 무게중심 → 기수 자세(14-simmode.js simCgPitch) — 기준(in)보다 1in 뒤마다 k° 들림 · 최대 max°
  cgPitch: { ref: 110, k: 0.6, max: 4 },
  // 유압 상실(HYD BOOST OFF) 때 조종 반응 배율
  hydOffK: 0.35,
  // LTE — 오른쪽으로 저절로 도는 최대 빠르기(°/s)
  lte: { yaw: 35 },
  // 꼬리로터 고장 — 꼬리날개가 vaneKt 부터 vaneKt+vaneSpan kt 사이에서 잡는다
  trFail: { vaneKt: 25, vaneSpan: 25, driveRate: 45, driveVane: 0.85, fixedK: 0.6, fixedVane: 0.6, coaxK: 0.8, coaxVane: 0.75,   // coax — KA-32 방향 조종 고장(14-simmode.js)
    // 좌 · 우 페달 고정(낮은 · 높은 피치)이 맞서는 출력(%) · T/R CABLE 속도 경계(FLM 3.3 · CL p.63 — 25 · 110 · 125 KIAS)와 세기(°/s — 교범에 숫자 없음)
    fixLoTq: 35, fixHiTq: 85, cableLo: 25, cableBlend: 10, cableHi: 110, cableHi2: 125, cableYaw: 4, cableVane: 0.5, cableTqK: 0.5 },
  // 오토로테이션 착지 평가 — 좋음(강하 · 속도 · NR) · 거침(강하 · 속도) · 나머지는 손상
  autoTd: { goodFpm: 300, goodKt: 15, goodNr: 90, roughFpm: 600, roughKt: 25 },
  // 착수(물 위) — 플로트 ARMED 로 성공하는 강하 · 속도, 공항 몇 NM 안은 물로 보지 않는다
  eyeM: { s92: 3.4, ka32: 3.3 },   // 조종석 눈높이(m · 바퀴 밑에서) — 없는 기종은 05-gps.js SIM_EYE_MIN_M(3) · 큰 기체일수록 높다(14-simmode.js simEyeM)
  ditch: { fpm: 300, kt: 20, aptNm: 2, seaMax: 4 },   // seaMax — 플로트가 견디는 해상 상태(넘으면 전복 · 29b-storm.js)
  // 함정 HAPI — 접근각(°) 경계: 높음 > high · 정상 ≥ ok · 조금 낮음 ≥ slight · 그 아래 낮음
  hapi: { high: 4.5, ok: 2.5, slight: 1.5 },
  // TCAS — RA(거리 NM · 상대고도 ft · 남은 시간 s) · TA
  tcas: { raNm: 3, raFt: 600, raTau: 25, taNm: 6, taFt: 1200, taTau: 40, taNear: 2 },
  // AFCS(14-simmode.js) — ALT 피치 축: 1fpm 차이마다 k° · 최대 max° · Vy 아래 hys kt 에서 컬렉티브로 ·
  //   Vy+guard kt 안으로 들어오면 기수 들기를 줄인다(속도를 지나치게 잃지 않게) · CRHT 지면 거르기(s)
  //   상위모드 걸기 속도(흰수리 운용 절차 — 01-state.js afcsEngageWhy): IAS iasMin kt 이상 · HDG hdgMin kt 이상(ALT 는 0kt ~ VNE)
  // 기종별 AFCS 이득(14-simmode.js simAfcsK) — 없으면 공통값(IAS 는 자세만 · ALT 1ft 에 10fpm · 2초 앞보기 · 멈춤쇠 없음)
  //   S-92 — IAS 속도 되먹임(오차 iasKp °/kt · 가감속 iasKd °/(kt/s) — iasAccTau 초로 거른다 · iasDb kt · iasAccDb kt/s 안은 두고 본다 · 쌓임 iasKi °/(kt·s) 많아야 iasIMax °) ·
  //     ALT 는 토크가 느린 만큼(tqTau 1.6) 덜 세게(altK fpm/ft) 더 멀리(altLead 초) 본다 ·
  //     사이클릭 멈춤쇠(breakout — AFCS 가 피치를 쥐고 있으면 조종간 이만큼까지는 손 떨림으로 보고 자세를 놓지 않는다)
  afcsAc: { s92: { iasKp: 0.08, iasKd: 0.25, iasKi: 0.01, iasIMax: 2, iasAccTau: 0.5, iasDb: 0.2, iasAccDb: 0.2, altK: 8, altLead: 2.5, breakout: 0.1 } },
  afcs: { altPitchK: 0.0025, altPitchMax: 4, altPitchHys: 5, altPitchGuard: 15, crhtGndTau: 2, iasMin: 40, hdgMin: 45 },
  // 기종별 자세 ↔ 속도 표(01b-state-nav.js PITCH_SPD — [자세°, kt]) — 흰수리는 HUMS 실측(kuhHums.pitch), 여기 없는 기종은 공통 표(수평 120kt).
  //   교범 자료가 없어 순항 속도 비율로 공통 표를 늘이고 줄였다(수평 자세의 속도 ≈ 고속 순항 · 호버 6° 는 그대로) — 실측 · 교범 값을 받으면 바꾼다
  //   S-92 는 공통 표 그대로 — 4축 AFCS(IAS 되먹임 · 출렁임 · afcsAc.s92)를 그 표에 맞춰 두었다(표를 바꾸면 그 이득도 다시 맞춘다)
  pitchAc: { as565: [[-10, 155], [0, 132], [2, 110], [6, 0]],
             b206: [[-10, 135], [0, 112], [2, 94], [6, 0]], r22: [[-10, 112], [0, 95], [2, 80], [6, 0]],
             md500: [[-10, 160], [0, 132], [2, 110], [6, 0]] },
  // 항공역학 보완(14d-simaero.js) — 기종 공통값 위에 기종 값을 덮는다
  //   cgDeg — 무게중심이 한계에 있을 때 자세가 옮겨 가는 몫(°, 뒤 + 기수 듦 · 한계 폭의 가운데 60% 안은 0) ·
  //   wtRef — 자세 표의 기준 무게(PERF 무게 lb — 흰수리는 HUMS 실측 무게 16,000~18,300 의 가운데 · 다른 기종은 기본 탑재) · wtDb — 무게 비가 이만큼 안이면 표 그대로
  //   cycKt — 가운데 무게중심에서 전방 사이클릭이 끝나는 속도(VNE + kt) · cycCgKt — 뒤 한계에서 그만큼 일찍 끝난다 · backKt · backCgKt — 후진(배풍) 쪽(앞 한계)
  //   ph* — AFCS 없이(SAS · AP 꺼짐 · Bell · R22) 나는 장주기 피치 진동: phK °/kt(빠르면 기수를 든다) · 주기 phT 초 · 감쇠 phZ(고속 phZHi) ·
  //     고속(VNE 의 phHi 넘어) 기수 들림 phHiK °/kt
  //   rbsK — 하중배수 1g 늘 때 후퇴익 실속 속도가 줄어드는 비율 · slip* — 옆미끄럼(β°): slipK 페달 요율 1°/s 당 β° · slipDrag 항력(속도 몫 × sin²β) ·
  //     slipTq 토크 %(× sin²β × (V/100)²) · slipRoll 상반각 효과(β 1° 당 경사°)(볼은 SIM 이 요율과 선회율의 차로 이미 그린다)
  //   inertia — 로터 관성(흰수리 1 — 쌍발 정지 뒤 NR 처짐 시간 · 처지는 NR 이 내주는 에너지에 곱한다) · nrRec — 회복할 수 있는 가장 낮은 NR(%) · react — 반응 기준 시간(s)
  //   trNr — 꼬리로터가 약해지기 시작하는 NR(%) · trYaw — 그 아래로 처지면 토크 반작용으로 도는 요율(°/s · 토크 100% · (NR/trNr)² 모자란 몫 1 당) · nrLoad — 자동회전 중 하중 1g 늘 때 오르는 NR(%)
  //   lee* — 지형풍: leeFpm 풍하측 하강기류(fpm/kt · 능선 1,000ft 기준) · upFpm 풍상측 상승기류 · leeTurb 기계적 난류(돌풍 kt / 바람 kt)
  aero: { cgDeg: 2.5, wtRef: 16000, wtDb: 0.07, cycKt: 20, cycCgKt: 50, backKt: -45, backCgKt: 30, phK: 0.07, phT: 20, phZ: 0.3, phZHi: 0.08, phHi: 0.75, phHiK: 0.03,
          rbsK: 0.35, slipK: 1.2, slipDrag: 1.5, slipTq: 25, slipRoll: 0.3, inertia: 1, nrRec: 80, react: 2, trNr: 90, trYaw: 30, nrLoad: 15,
          leeFpm: 30, upFpm: 15, leeTurb: 0.6,
          // AP OFF 무안정(14d aeroUnaugStep) — 0 이면 없음 · 흰수리 · S-92 · 팬더만 켠다(aeroAc): unP · unR 자세가 벗어나는 빠르기(/s) · unTau 기준 자세가 따라오는 시간(s) · unNz 흔들림(°/s) · 2026-12 사용자 요청으로 unP · unR · unNz 를 처음(0.32 · 0.35 · 0.4 등)의 4배로 올렸다가 그 50%(처음의 2배)로 줄였다 · unYaw 기수 흔들림(°/s)
          unP: 0, unR: 0, unTau: 4, unNz: 0.8, unYaw: 1 },
  aeroAc: { // 흰수리 · S-92 · 팬더 — AP1 · AP2(팬더 LANE 1 · 2)가 모두 꺼지면 AP OFF 무안정(unP · unR — 무거울수록 조금 더디게 벗어난다)
            aw189: { wtRef: 17100, unP: 0.64, unR: 0.7 }, s92: { wtRef: 14400, inertia: 1.05, unP: 0.58, unR: 0.64 }, ka32: { wtRef: 15100, inertia: 1.25, trYaw: 0 },
            as565: { wtRef: 16100, inertia: 0.8, unP: 0.68, unR: 0.74 },
            // Bell 206 · R22 — 자세에 따른 속도 출렁임(장주기 피치 진동 phK · phHiK)을 빼 팬더와 같은 조종감으로(자세를 놓으면 그 속도로 곧게 돌아온다 — 2026-12)
            // Bell 206 · R22 — AFCS · SAS 가 없어 늘 무안정(14d aeroUnaugOn) · 흰수리 AP OFF 의 20% — 벗어나는 빠르기(unP − 1/unTau: 흰수리 0.39 · 0.45 /s)의 20% + 흔들림 unNz · unYaw 20%(unP 를 그대로 20% 하면 1/unTau 0.25 아래라 벗어나지 않는다)
            b206: { wtRef: 14900, inertia: 1.15, react: 1.5, phK: 0, phHiK: 0, unP: 0.328, unR: 0.34, unNz: 0.16, unYaw: 0.2 }, r22: { wtRef: 10450, inertia: 0.55, react: 1, phK: 0, phHiK: 0, unP: 0.328, unR: 0.34, unNz: 0.16, unYaw: 0.2 },
            // 500MD — Bell · R22 와 같이 SAS 가 없어 늘 무안정(흰수리 AP OFF 의 20%) · 5날개 가벼운 로터(관성 작다 · 반응 빠르다)
            md500: { wtRef: 12270, inertia: 0.7, react: 1.2, phK: 0, phHiK: 0, unP: 0.328, unR: 0.34, unNz: 0.16, unYaw: 0.2 } },
  // 엔진 과도 응답 · 연료 좌우 무게중심(14e-simeng.js) — tqUp · tqDn FADEC 가속 · 감속 한계(토크 %/s) · ngTau NG 가속 지연(s) · ngLagMax(%)
  //   tgtOvK TGT 오버슈트(°C / 토크 %/s) · tgtOvMax(°C) · tgtTau 가라앉는 시간(s) · fuelY 좌우 탱크 팔(in · 0 = 좌우로 나뉘지 않음)
  //   latDegIn 옆 무게중심 1in 당 자세(°) · latNoteIn 알림 · PFD LAT CG(in)
  eng: { tqUp: 100, tqDn: 150, ngTau: 0.6, ngLagMax: 6, tgtOvK: 0.5, tgtOvMax: 35, tgtTau: 1.0, fuelY: 0, latDegIn: 1.5, latNoteIn: 0.8 },
  engAc: { s92: { tqUp: 75, fuelY: 50 }, ka32: { tqUp: 75, fuelY: 10 }, as565: { fuelY: 12 }, r22: { tgtOvK: 0 } },
  // 임무 환경(14f-simenv.js) — mbFpm · mbKt 마이크로버스트 가운데 하강기류(fpm) · 퍼지는 바람(kt) · wsKtS · wsFpm WINDSHEAR 알림(맞바람이 1초에 잃는 kt · 하강기류 fpm)
  //   wk* 후류 — SinkFpm 가라앉는 빠르기 · Life 남는 초 · M 옆 거리(m) · RollDeg 가장 셀 때 구르는 각 · hifrHook 호스 잇는 초 · hifrPpm 급유(lb/분)
  wx: { mbFpm: 2400, mbKt: 30, wsKtS: 2, wsFpm: 1000, wkSinkFpm: 400, wkLife: 90, wkM: 60, wkRollDeg: 14, hifrHook: 25, hifrPpm: 400 },
  // 교통(33-train4.js) — 장주 옆 거리 · 연장 · 이륙 뒤 · 고도(ft AGL) · 선회율(°/s) · 승강 한계(fpm) · 위치 보고 거리(NM)
  tfc: { patOff: 1.0, patExt: 0.8, patUp: 0.6, patAlt: 1000, patTurn: 6, patVs: 800, reportNm: 5 },
  // 기종별 조종 특성(14-simmode.js simHand) — 흰수리 기준 1 · 큰 값일수록(시간) 굼뜨고 · 작은 값일수록(빠르기) 굼뜨다
  //   acc 조종간 가감속 · roll/pitch 자세가 따라가는 빠르기 · yawTau 페달 요율이 붙는 시간 · tqTau 토크가 레버를 따라가는 시간
  //   S-92(12t · 관성이 크다) — 가감속 · 자세 · 요 · 토크가 모두 느리다
  //   KA-32(동축 반전) — 꼬리로터가 없어 요는 위아래 로터의 피치 차이로 낸다: 페달이 빨리 듣고(yawTau) 토크 반작용 요 · LTE ·
  //     전이성향 · 횡류 구름이 없다(coax). 출력을 뺀 오토로테이션 저속에서는 페달이 약해지다 거꾸로 듣고(coaxRev),
  //     속도가 붙으면 쌍꼬리날개 방향타가 페달을 돕는다(coaxRudKt 에서 다)
  hand: {
    s92: { acc: 0.7, roll: 0.7, pitch: 0.75, yawTau: 1.35, tqTau: 1.6 },
    ka32: { acc: 0.85, roll: 0.85, pitch: 0.85, yawTau: 0.6, tqTau: 1.3, coax: 1, coaxTq0: 15, coaxTq1: 40, coaxRev: 0.35, coaxRudKt: 80, coaxRud: 0.7 },
  },
  // 화면 조종간(STICK) — 사이클릭 감도(배) · 데드존(0~1)
  vstick: { pitchK: 1, rollK: 1, dead: 0 },
};
function _tuneMerge(a, b) {
  for (const k of Object.keys(b || {})) {
    if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') _tuneMerge(a[k], b[k]);
    else if (k in a && typeof b[k] === typeof a[k]) a[k] = b[k];         // 아는 이름 · 같은 꼴만
  }
  return a;
}
const TUNE = (() => {
  const t = JSON.parse(JSON.stringify(TUNE_DEFAULT));
  try { const o = localStorage.getItem('shineTune'); if (o) _tuneMerge(t, JSON.parse(o)); } catch (e) { /* 저장소 · JSON 이 잘못되면 기본값 */ }
  return t;
})();
// 바뀐 값만(기본과 다른 것) — 진단 기록 · 설정 화면에서 보인다
function tuneDiff() {
  const out = {};
  const walk = (a, b, p) => { for (const k of Object.keys(a)) { if (a[k] && typeof a[k] === 'object') walk(a[k], b[k], p + k + '.'); else if (a[k] !== b[k]) out[p + k] = a[k]; } };
  walk(TUNE, TUNE_DEFAULT, '');
  return out;
}
function tuneReset() { try { localStorage.removeItem('shineTune'); } catch (e) { /* 무시 */ } }
