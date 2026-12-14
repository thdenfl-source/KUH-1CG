// ═══ 65-find.js — 🔍 기능 찾기(27) ═══
// 단추 · 창이 많아 어디 있는지 찾기 어렵다 — 이름 · 뜻 · 초성으로 찾아 곧바로 연다.
//   여는 법: 🧰 도구 → 🔍 기능 찾기 · 단축키 Ctrl+K(맥 ⌘K) · 글 입력 칸이 아닐 때 '/'
//   찾는 곳: ① 아래 FIND_ITEMS(뜻 · 다른 이름을 붙여 둔 목록) ② 🧰 도구 메뉴(33-train4.js TOOLS)
//            ③ 지금 화면에 있는 단추(data-act — 이름 · 제목) — 같은 일은 한 번만
//   ↑ ↓ 로 고르고 Enter 로 연다 · Esc 로 닫는다. 초성만 쳐도 된다(ㅅㅎ → 소화).
const FIND_ITEMS = [
  ['🌙 환경(날씨 · 시정 · 바다 상태 · 뇌우 · 해무 · 착빙 · 돌풍)', 'toggleEnvPanel', '날씨 기상 비 눈 안개 구름 실링 시정 야간 NVG 바다 파도 해상상태 뇌우 번개 천둥 난기류 돌풍 해무 착빙 결빙 외기온도'],
  ['🔥 화재 · 소화(엔진 · APU 화재 넣기 · 병 채우기 — 🎬 시나리오 · 🚨 비상절차)', 'scnEmgOpen', '불 화재 소화기 FIRE EXTG T핸들 엔진화재 APU 비상절차 교관', ['toggleFirePanel']],
  ['⚠ CAS 고장(흰수리 — 교범 시현 조건 · 경고 · 주의 · 조언 넣기 — 🎬 시나리오 · 🚨 비상절차)', 'scnEmgOpen', 'CAS 주의 경고 조언 고장 MGB CHIP HYD 유압 엔진오일 카울링 도어 교관 비상절차', ['toggleKuhCasPanel']],
  ['📻 NPX 채널표(해상 VHF · 해경 채널)', 'toggleNpxTable', 'NPX 채널 해상 VHF 마린 16 06 주파수 채널표 무전기 FM'],
  ['⛽ 연료 계획 · BINGO', 'toggleBingo', '연료 BINGO 빙고 체공 잔량 귀환'],
  ['📖 교범 한계 · 초과 기록(흰수리 — 계기 띠 · 시간 한계 · 속도 · 운용 한계 · 출처 · 쪽 · 개정)', 'kuhLimOpen', '교범 한계 리밋 limit 초과 넘음 exceedance 토크 TGT NG NP NR 오버토크 시간 한계 VNE 속도 출처 FLM HUMS 무동력 power off 개정 revision 쪽 page F/L PRES FUEL LOW AUX-C MGB EM P'],
  ['🛠 흰수리 계통 고장(연소 정지 · 재점화 · 과속 · 구동축 · 유압 E-PUMP · MGB 오일 · 꼬리로터 · AFCS · 전기 버스 · 강풍 A 영역)', 'kuhSys2Open', '흰수리 계통 고장 엔진 연소 정지 flameout 재점화 relight 과속 overspeed 구동축 FADEC PMA 유압 E-PUMP 비상 펌프 저장조 RSVR MGB 오일 압력 꼬리로터 페달 고정 좌 페달 우 페달 낮은 피치 높은 피치 T/R CABLE 케이블 AFCS APM SEMA COLL LINK AFCS FAIL 전기 버스 bus DC-ESS DC-SEC DC-DIRECT NON ESS 부하 차단 load shed 배터리 바람 강풍 A 영역 zone ADC 피토 로터 시동 정지 바람 한계'],
  ['🛟 흰수리 계통 3(방빙 6계통 · FADEC 자동 차단 · 자동회전 강평 · 착수 · 비상부주 입수 감지기 · AFCS 지면충돌방지 · FLY-UP · 호이스트 속도 · OEI 상한 고도 · 지상 연료)', 'kuhSys3Open', '흰수리 방빙 anti ice 제빙 deice 착빙 강도 LWC 어는 비 SLD 피토 히터 윈드실드 전선 절단기 FADEC 자동 차단 T1 자동회전 오토로테이션 autorotation 활공 플레어 착수 ditching 비상부주 플로트 float 입수 감지기 실린더 압력 우발 팽창 AFCS level-off 지면충돌방지 GS 80 FLY-UP CR.HT G/A 해제 호이스트 hoist PILOT OVERRIDE 펜던트 감속 구역 CBL/TEMP 케이블 고착 OEI 상한 고도 ceiling 지상 연료 MAX END'],
  ['🧭 흰수리 계통 4(OEI 상승률 · 이착륙 프로파일 · 시동 한계 · APU 시동 · HIT · EPAC · EGPWS 모드 1/3/5/6 · TAWS INHIBIT · MINS · NVG · WICS · 객실 문 · 호이스트 CG)', 'kuhSys4Open', '흰수리 OEI 상승률 ROC 한 엔진 ΔTQ Category A TDP LDP H-V 이륙 거리 370 착륙 거리 440 프로파일 시동 모터링 연속 시동 30분 냉각 무점화 NOLIGHT VAPOR VENT APU ESU 배터리 전압 24V 25V EGT 987 오일 압력 오일 온도 APU FAIL HIT T45 Margin 기준선 밸브 점검 블리드 EPAC 엔진 동력 점검 최대 동력 ETF TRNG EGPWS GPWS 모드 1 SINK RATE PULL UP 모드 3 DON\'T SINK 모드 5 GLIDE SLOPE 모드 6 고도 호창 TACTICAL OBST ONLY LOW-SENS TAWS INHIBIT MUTE MINS BARO TEMP COMP Minimums NVG 야간 WICS LED 콘솔 조명 탐조등 IR 객실 문 cabin door CABIN DOOR OPEN 60 KIAS 140 KIAS 호이스트 횡 CG 56.4 AUX-P'],
  ['🛠 흰수리 계통 5(ADC · AHRS 비교 경고 · MFD 3개 · CDU 2개 · MC 1·2 고장 · 압축기 실속 · 엔진 소음 · 메인로터 진동 · 조종계통 고장 · 윈드실드 파손 · 낙뢰 · 냉방 · CAS 94)', 'kuhSys5Open', '흰수리 ADC AHRS BACKUP ADC on BU BOTH ON ADC 비교 경고 miscompare 황색 상자 흰색 상자 적색 X ISI 대기 나침반 130 KIAS 경사 30 MFD CDU MC 임무 컴퓨터 회로차단기 REV FMS 비행계획 PERF 압축기 실속 compressor stall PCD IDLE EMER ENG SHUTDOWN 엔진 소음 FOD 메인로터 진동 RTB 1/R ips 수준 3 PIP L3 조종계통 고장 되먹임 걸림 윈드실드 파손 75 KIAS 낙뢰 lightning AWL 점검 냉방 에어컨 A/C 증발기 냉매 2.0 bar 4도 8도 ECS VENT OFF CAS 94 SDS 31-50-04 음성'],
  ['🚪 흰수리 계통 6(착수 뒤 탈출 · 조종실 문/창 사출 · 구명보트 · AD-ELT · S-ELT/PLB · HEELS · 패스트로프 FAD · PA 방송 · 객실 바닥 하중 · 5장 목차)', 'kuhSys6Open', '흰수리 탈출 egress 착수 ditching 조종실 문 사출 jettison 창문 승객실 창 PUSH HERE 구명보트 life raft 10명 15명 고정줄 HH 매듭 팽창 AD-ELT CPI 406 121.5 243 S-ELT PLB HEELS 비상탈출구 조명 침수 감지 4G 난방 패스트로프 fastrope FAD 급속 이탈 557 lb 252 kg 퀵릴리즈 안전핀 PA 대지 방송 확성기 A790 SIREN TRILL PLAY AUX-REC 환자이송 들것 바닥 하중 200 lb/sq.ft 탁자 구급낭 5장 목차 기체 A B'],
  ['🛫 흰수리 계통 7(시운전 기대값 · TRAINING · AFCS PBIT · 제자리비행 · 최대 동력 점검 · 저속 속도계 · ISI 20/18 · 4장 목차 · 저온/고온/해상 · 압축기 세척 · 건조 · 로터 브레이크 · 후진 활주 · 전륜 잠금 · 결박고리)', 'kuhSys7Open', '흰수리 시운전 runup 아이들 idle NG 68 EOP MGB P HYD EMERG PUMP PCD FLY NR NP LOW ROTOR RPM 1 GEN 2 GEN NLG LOCK TRAINING TRNG NP 95 ENG TRAIN HI NORM 15초 AFCS PBIT WOW 제자리비행 hover check 호버 토크 최대 동력 점검 max power EPAC 29.92 저속 속도계 airspeed 40 KIAS 50 KIAS 20 KIAS 미시현 하향풍 APM LOCAL FAIL AHRS ISI 18 kt 4장 성능 목차 소음 저온 cold weather 배터리 AWL 23 V 24 V VAPOR VENT 증기 배출 EOP 201 psi SATCOM 예열 HEELS 난방 고온 hot 환기구 커버 vent cover NGR 87 해상 구명조끼 구명보트 압축기 세척 compressor wash 헹굼 rinse 건조 dry run AISBV ATS 로터 브레이크 rotor brake 2176 2465 psi 150 bar 긴급 제동 비행 불가 주기 24시간 후진 지상 활주 taxi 착륙등 탐색등 31 cm 전륜 nose wheel lock 결박고리 tie-down 3500 1333 2000 2666 함상 고박'],
  ['🎯 흰수리 EP 연습 · 자동 채점(Memory Items · 엔진 고장 · 두 엔진 · 재점화 · 화재 · 연기 · 꼬리로터 · AFCS · MGB · 유압 · 연료 · 불시착수) / ⚙ 조건부 고장(AGL · 속도 · 외기 · 구름 · 제자리 시간 규칙)', 'kuhEpOpen', '흰수리 EP 비상절차 연습 채점 점수 즉시 조치 memory item memory items 밑줄 MEM 매크로 EMER ENG SHUTDOWN EMER APU START 두 엔진 고장 autorotate 자동회전 불시착수 ditching 전기 화재 APU 화재 지상 화재 연기 smoke BATT TEMP 구동축 FAIL FIX 꼬리로터 추력 상실 순서 빠뜨림 불필요한 조작 치명적 오조작 반응 시간 OEI 한 엔진 재점화 relight 엔진 화재 소화 MGB 유압 연료 압력 F/FLT X-FEED 조건부 고장 트리거 trigger 규칙 AGL 통과 엔진 정지 꼬리로터 착빙 자동 고장 교관'],
  ['📏 흰수리 표준화 평가(호버 · 순항 · ILS · 자동회전 — 허용 범위 안 시간 비율 · S/A/B/Re-check · 강평 구간)', 'kuhEvalOpen', '흰수리 표준화 평가 stan eval check ride 평가관 허용 범위 tolerance 호버 순항 ILS LOC GS 자동회전 S A B Re-check 재평가 강평 구간 FDR 등급'],
  ['🗒 흰수리 비행 전 브리핑(기상 · 정풍/측풍 · W/B · 성능 · 연료 BINGO 한 장 · 인쇄 · 저장)', 'kuhBriefOpen', '흰수리 브리핑 briefing 비행 전 기상 바람 정풍 측풍 밀도고도 무게 균형 W/B CG 무연료 ZFW 성능 MTA IGE OGE VNE Vy 상승률 연료 BINGO 체공 항속 예비 인쇄 저장'],
  ['🏠 CDU 실기 홈(흰수리 CDU 홈 15 + 앱 도구 · 확장 홈과 바꾸기)', 'gtFind', 'CDU 홈 실기 확장 메뉴 배열 레이아웃 홈화면 GTC', ['HOME']],
  ['🧭 CDU Direct To(D→ — 식별부호 · Flight Plan · Nearest · Recent · VNAV · 코스 · 홀딩)', 'gtFind', 'Direct To 다이렉트 DTO D→ 직행 바로 가기 웨이포인트', ['DTO']],
  ['📍 CDU Nearest(가까운 비행장 · VOR · NDB · 교차점 · 공역 · 접근 관제 · METAR)', 'gtFind', 'Nearest 니어리스트 가까운 비행장 공항 VOR NDB 공역 ARTCC 관제 주파수 METAR 기상', ['NRST']],
  ['⛈ CDU Connext 기상(MFD — 레이더 · 낙뢰 · METAR · 상층풍 · 요청)', 'gtFind', 'Connext 커넥스트 기상 위성 이리듐 레이더 낙뢰 METAR 바람 Weather 상층풍', ['CX']],
  ['⛰ CDU Terrain Proximity(MFD 지형 근접 · 범위)', 'gtFind', 'Terrain Proximity 지형 근접 TAWS EGPWS 산 고도 지형도', ['TP']],
  ['☎ CDU Services(위성 전화 · 연락처 · 문자 — 흉내)', 'gtFind', 'Services 서비스 전화 위성전화 SATCOM 이리듐 연락처 문자 SMS TEL', ['SVC']],
  ['🗺 CDU Map Selection(VFR · IFR Low · 위성/거리 지도 · Map Settings)', 'gtFind', 'Map Selection 지도 선택 VFR IFR Low High 차트 위성 거리 바탕 지도', ['MAPSEL']],
  ['🗺 CDU Map Settings(방향 TRK↑ · 지도 상세 · 동기 · 속도 벡터 · 연료 범위 · 바람 · 지형 · 교통 · 뇌우)', 'gtFind', 'Map Settings 지도 설정 Orientation 북쪽 위 진로 위 TRK HDG 상세 Declutter 벡터 Track Vector 연료 범위 Fuel Range 바람 지형 Terrain 교통 Traffic 낙뢰 Lightning 동기 Sync', ['MAPSET']],
  ['📑 CDU Flight Plan 옵션(이름 · 저장 · 목록 · Closest Point · TEMP COMP · Standby)', 'gtFind', 'Flight Plan Options 비행계획 옵션 이름 Store 저장 Catalog 목록 Closest Point 가장 가까운 점 Standby 예비 FPL 내보내기 Garmin', ['FPLOPT']],
  ['🗂 CDU Flight Plan Catalog(저장한 비행계획 — 활성 · 예비 · .fpl 내보내기 · 지우기)', 'gtFind', 'Flight Plan Catalog 카탈로그 저장 비행계획 목록 불러오기 Activate Standby fpl', ['FCAT']],
  ['🛫 출발 절차(SID — AIP 차트 · RNAV/RNP 코딩 표 · 재래식은 VOR/DME 점)', 'gtFind', '출발 절차 SID DEPARTURE 계기 출발 RNAV RNP VOR DME AIP 차트 포항 경주 울산 대구 광주 여수 군산 원주 양양 제주 정석 김해 김포 인천 청주 울진 서울', ['SID']],
  ['🛬 접근 절차(AIP 차트 — ILS · LOC · VOR · TACAN · RNP · IAF 부터 시단까지 · 고도 제약)', 'gtFind', '접근 절차 APPROACH ILS LOC VOR TACAN RNP 계기 접근 IAF FAF MAPt AIP 차트 포항 경주 울산 대구 광주 무안 여수 군산 사천 제주 김포 인천 청주 울진 원주 서울', ['APPR']],
  ['🌡 CDU TEMP COMP(저온 고도 보정 — 접근 고도 · ICAO Doc 8168)', 'gtFind', 'TEMP COMP 온도 보정 저온 고도 보정 Cold Temperature Correction 추운 날 접근 고도 MDA DA', ['TCOMP']],
  ['📌 CDU User Waypoint(LAT/LON · RAD/DIS · RAD/RAD · P.POS — 만들기 · D→ · FPL)', 'gtFind', 'User Waypoint 사용자 웨이포인트 지점 만들기 좌표 방위 거리 RAD DIS 교차 USR', ['USRWPT']],
  ['✅ CDU Checklist(탭 CAS · EMER · NORMAL · SPECIAL · 오른쪽 노브로 항목 이동 · 누름 체크 · Go to Next Checklist)', 'gtFind', 'Checklist 체크리스트 점검표 정상 비상 EMER NORMAL 노브 다음 점검표', ['CL']],
  ['☰ CDU Checklist Options(Go to Next Checklist? 켜고 끄기 · 모든 점검표 체크 지우기)', 'gtFind', 'Checklist Options 체크리스트 옵션 다음 점검표 Reset All 초기화 지우기', ['CLOPT']],
  ['🧰 CDU Utilities(실기 14 — Trip · Timer · Minimums · Scheduled Messages · Crew Profile · GPS · Backlight · Screen Cleaning)', 'gtFind', 'Utilities 유틸리티 도구 Trip Statistics 오도미터 Trip Planning Scheduled Messages 예정 메시지 Crew Profile 승무원 Backlight 조명 Screen Cleaning 화면 청소', ['UTIL']],
  ['🧮 CDU Trip Planning(ETE · ETA · 필요/남는 연료 · 체공 · 항속 · 밀도 고도)', 'gtFind', 'Trip Planning 여정 계획 ETE ETA 연료 체공 항속 밀도 고도 Density Altitude 거리', ['TRIP']],
  ['⏲ CDU Timer(올리기 · 내리기 · TIMER EXPIRED)', 'gtFind', 'Timer 타이머 스톱워치 카운트다운 시간 재기 경과 시간', ['TIMER']],
  ['⬇ CDU Minimums(BARO · RA · OFF · 목적지 온도 · 저온 보정)', 'gtFind', 'Minimums 최저 고도 미니멈 DA MDA BARO RA 기압 레이더 고도 저온', ['MINS']],
  ['🛰 CDU GPS Status(위성 하늘 그림 · 신호 세기 · RAIM)', 'gtFind', 'GPS Status 위성 상태 신호 세기 RAIM SBAS 하늘 그림 GNSS', ['GPS']],
  ['📍 CDU FMS Sensors(EPE · RNP · DR · VOR/DME · 웨이포인트 · LAT/LON 위치 갱신)', 'gtFind', 'FMS Sensors 센서 EPE RNP 추측 항법 DR 위치 갱신 Position Update VOR DME UNABLE RNP', ['FMSS']],
  ['⚙ CDU Avionics Settings(System 시각 · Units · Alerts · MFD Fields · Audio)', 'gtFind', 'Avionics Settings 항전 설정 시각 UTC 12시 24시 시차 단위 경고 MFD 데이터 막대 오디오 COM 간격 도착 알림', ['AVSET']],
  ['📋 CDU Avionics Status(LRU · Airframe · Database AIRAC · Data Link)', 'gtFind', 'Avionics Status 항전 상태 LRU 일련번호 판 Airframe Database AIRAC Sync Data Link', ['AVSTAT']],
  ['🎧 CDU Audio(COM · U/VHF · ICS 기내 통화 감청 · 음량 · PTT)', 'gtFind', 'Audio 오디오 ICS 인터콤 기내 통화 감청 모니터 음량 볼륨 COM', ['AUDIO']],
  ['🎙 CDU Intercom(ACP1 기장 · ACP2 부기장 · ACP3 승무원 · ISOLATE · VOX · Loop)', 'gtFind', 'Intercom 인터콤 ACP 음향 제어반 기장 부기장 승무원 Isolate VOX Loop 기내', ['INTERCOM']],
  ['🛢 CDU Aircraft Status(연료 셀 · SOV · 부스트 펌프 · 이송 · 피토 히터 · 엔진 방빙)', 'gtFind', 'Aircraft Status 계통 상태 연료 셀 SOV 차단 밸브 부스트 펌프 이송 피토 ADS 히터 방빙 Anti-Ice', ['ACSTAT']],
  ['⚙ CDU Engines(엔진 State · PCD · FADEC · TQ · NG · TGT · NP · ETF 토크 계수)', 'gtFind', 'Engines 엔진 FADEC TQ NG TGT NP ETF ATF 토크 계수 엔진 기록부', ['ENG']],
  ['⚖ CDU W&B — FOB(연료 넣기 ± · FOB SYNC · FOB SYNC NEEDED)', 'gtFind', 'W&B W/B 무게 중심 연료 FOB SYNC 동기 FQMS 탑재 연료', ['WB']],
  ['📋 강평(비행 기록 · 재생)', 'toggleDebrief', '강평 디브리핑 기록 재생 FDR REC 항적 GPX KML 로그북'],
  ['🛩 HUMS 변환(흰수리 HUMS → 강평 · GPX · KML)', 'humsPick', 'HUMS 험스 흰수리 KUH MFLIT 변환 GPX KML 비행자료 항적'],
  ['🎬 시나리오', 'toggleScenario', '시나리오 고장 비상 훈련 문제'],
  ['⚙ 설정(조이스틱 · 단위 · 내보내기)', 'toggleSettings', '설정 옵션 조이스틱 단위 백업 내보내기 들여오기 키'],
  ['📻 교신 연습', 'toggleRadioPractice', '교신 무선 ATC 관제 MAYDAY 무전'],
  ['👨‍✈️ 부조종사(PM) — 콜아웃 · 체크리스트', 'toggleCrewPm', '부조종사 PM 콜아웃 체크리스트 승무원'],
  ['✈ 협동 비행 → 👥 TEAM WORK 🌐 같은 하늘', 'teamSkyOpen', '편대 협동비행 두대 윙맨 같은하늘 함께 날기 다른 기기 기체'],
  ['📱 기기 분리 — CDU 를 휴대폰 · 태블릿 · 새 창에', 'rdPanel', '기기 분리 휴대폰 태블릿 아이패드 스마트폰 폰 카메라 QR 외부 장치 두번째 모니터 보조 화면 시현창 CDU 원격 리모트 분리'],
  ['💡 건의사항(개선 의견 보내기 · 관리자 보기)', 'toggleFeedback', '건의 의견 제안 개선 불편 오류 고장 신고 피드백 관리자'],
  ['⌨ 단축키 바꾸기(기능마다 내 글쇠)', 'keysOpen', '단축키 키보드 글쇠 키 바꾸기 배정 PTT V 무전 트림 keyboard shortcut remap hotkey'],
  ['🛰 인터넷 중계(상태 · 중계 점검 · 예비 중계)', 'relayOpen', '중계 인터넷 MQTT 브로커 relay 서버 끊김 지연 느림 연결 예비 TEAM 기기 분리 무전'],
  ['👥 TEAM WORK(조종사 · 전탐사 · 관제사 · 모니터)', 'toggleTeam', '팀워크 팀 방 그룹 함께 공유 위치 화면 인터콤 음성 통화 마이크 헤드셋 전탐사 관제사 모니터 좌표 전송 VENDOR'],
  ['🩺 진단 기록', 'toggleDiag', '진단 오류 로그 성능 FPS 3D 지도 기록 저장 보내기 파일'],
  ['📲 설정 QR 옮기기', 'sqrShow', '설정 옮기기 다른 기기 휴대폰 PC QR 채널 콘솔 내보내기'],
  ['🆘 SAR(요구조자)', 'toggleSarPanel', 'SAR 수색 구조 요구조자 익수자 호이스트 생존자'],
  ['🧭 수색 패턴', 'toggleSarPattern', '수색 패턴 확장 사각 섹터 크리핑 라인'],
  ['🔊 소리 켜기 · 끄기', 'toggleSound', '소리 사운드 음량 엔진소리 로터소리'],
  ['🕹 SIM 모드(조이스틱 직접 조종)', 'toggleSimMode', 'SIM 시뮬 조이스틱 직접조종 수동 비행모델'],
  ['🛩 조종석 보기(Cockpit)', 'toggleCockpitView', '조종석 칵핏 1인칭 계기판 앞유리'],
  ['👁 밖에서 보기(외부화면)', 'toggleExtView', '외부화면 외부 시점 EXT 3인칭 밖'],
  ['🌀 회전익 특성(LTE · 꼬리로터 고장)', 'toggleRotorChar', '회전익 특성 LTE 꼬리로터 토크 드리프트 전이양력'],
  ['❓ 도움말 — 단추와 기능', 'toggleHelp', '도움말 사용법 안내 단추 기능 설명'],
  ['📖 사용 안내(화면 구성 · 기본 비행 · 키보드 · 조이스틱)', 'helpOpen', '사용 안내 시작 안내 사용법 설명서 매뉴얼 화면 구성 키보드 단축키 조이스틱 게임패드 처음', ['guide']],
  ['🧭 처음 안내(이 기종 소개)', 'tourStart', '처음 안내 투어 기종 소개 tour 시작'],
  ['🆕 새 기능 안내(수색 패턴 · 투하 · 호이스트 · LSO …)', 'helpOpen', '새 기능 카드 수색 패턴 투하 CARP 호이스트 LSO 착함 팬더 계통 휴대폰 창 배치', ['new']],
  ['🗺 지도 미리 받기(오프라인)', 'toggleTilePrep', '오프라인 지도 타일 미리받기 저장'],
  ['🖼 3D 화질 바꾸기', 'cycleMap3dQuality', '화질 3D 그래픽 해상도 느림 끊김 FPS'],
  ['🔄 새 판 확인(업데이트)', 'swCheckNow', '업데이트 새판 새버전 버전 최신 반영 캐시 새로고침'],
];
// 기종 전용 파일(68-wb · 62-ka32 …)이 먼저 넣어 둔 줄(00-ui.js findItemAdd)을 합치고, 그 뒤로는 바로 여기에 넣는다
FIND_ITEMS.push(..._findSink); _findSink = FIND_ITEMS;
const _FIND_CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
// 한글을 초성으로(그 밖의 글자는 그대로 · 소문자)
function findCho(s) {
  let o = '';
  for (const ch of String(s).toLowerCase()) { const c = ch.charCodeAt(0) - 0xAC00; o += c >= 0 && c < 11172 ? _FIND_CHO[Math.floor(c / 588)] : ch; }
  return o;
}
const _findNorm = s => String(s).toLowerCase().replace(/\s+/g, '');
function _findFn(name) {
  try { if (typeof APP_ACT !== 'undefined' && typeof APP_ACT[name] === 'function') return APP_ACT[name]; } catch (e) { _swallow(e); }
  return typeof window[name] === 'function' ? window[name] : null;
}
// 찾을 거리 모으기 — { label, keys, run(), src }
function findIndex() {
  const out = [], seen = new Set();
  const push = (label, keys, act, args, src) => {
    const k = act + '|' + JSON.stringify(args || []);
    if (seen.has(k) || !_findFn(act)) return;
    seen.add(k); out.push({ label, keys: keys || '', act, args: args || [], src });
  };
  FIND_ITEMS.forEach(([l, f, k, a]) => push(l, k, f, a, 'list'));   // 넷째 칸 — 함수에 넘길 것(있으면 · 예: 도움말 탭)
  try { if (typeof TOOLS !== 'undefined') TOOLS.forEach(([l, f]) => push(l, '', f, [], 'tools')); } catch (e) { _swallow(e); }
  // 지금 화면에 있는 단추 — 조종석 · CDU · 콘솔 그림 안 단추는 빼고(이름이 짧은 스위치가 너무 많다) · ❓ 도움말 창의 탭은 위 목록에 있다
  document.querySelectorAll('button[data-act], .sim-btn[data-act], [data-act][title]').forEach(b => {
    if (b.closest('#find-wrap, #cdu-wrap, #sim-ckpit, #ck-pop, svg, #help-overlay')) return;
    let args = [];
    if (b.dataset.arg) { try { args = JSON.parse(b.dataset.arg); } catch (e) { return; } }
    if (args.some(a => a === '$event' || a === '$el')) return;
    const t = (b.getAttribute('title') || '').trim(), x = (b.textContent || '').replace(/\s+/g, ' ').trim();
    const label = x && x.length <= 40 ? (t && t !== x ? `${x} — ${t.slice(0, 50)}` : x) : t.slice(0, 60);
    if (!label || label.length < 2) return;
    push(label, '', b.dataset.act, args, 'dom');
  });
  return out;
}
// 점수 — 이름 앞 · 이름 안 · 다른 이름 · 초성
function findScore(it, q) {
  const n = _findNorm(q); if (!n) return 0;
  const L = _findNorm(it.label), K = _findNorm(it.keys), all = L + ' ' + K;
  let s = 0;
  if (L.replace(/^[^\w가-힣]+/, '').startsWith(n)) s = 100;
  else if (L.includes(n)) s = 80;
  else if (K.includes(n)) s = 60;
  else if (/^[ㄱ-ㅎ]+$/.test(n) && findCho(all).includes(n)) s = 40;
  else {
    // 낱말 여러 개 — 모두 들어 있으면
    const ws = String(q).toLowerCase().split(/\s+/).filter(Boolean);
    if (ws.length > 1 && ws.every(w => all.includes(w))) s = 50;
  }
  if (s && it.src === 'list') s += 5;            // 뜻을 붙여 둔 목록을 먼저
  return s;
}
function findSearch(q, max = 12) {
  return findIndex().map(it => ({ it, s: findScore(it, q) })).filter(o => o.s > 0).sort((a, b) => b.s - a.s).slice(0, max).map(o => o.it);
}
function findRun(it) {
  const fn = it && _findFn(it.act);
  if (!fn) return false;
  toggleFind(false);
  try { fn(...it.args); } catch (e) { _swallow(e); }
  return true;
}
let _findSel = 0, _findRes = [];
const _findWin = appModal('find-wrap', {
  cls: 'diag-like', attr: 'fx',
  init(w) {
    w.innerHTML = `<div class="set-box find-box"><div class="set-bar"><b>🔍 기능 찾기</b><button class="sim-btn" data-fx="x">✕</button></div>
      <input id="find-q" type="search" autocomplete="off" placeholder="무엇을 찾을까요? (예: 뇌우 · 소화 · 화질 · ㅇㄹ)" style="width:100%;box-sizing:border-box;font-size:16px;padding:10px;margin:6px 0">
      <div id="find-list"></div><div class="set-note">↑ ↓ 고르기 · Enter 열기 · Esc 닫기 · 단축키 Ctrl+K · /</div></div>`;
    const q = w.querySelector('#find-q');
    q.addEventListener('input', () => { _findSel = 0; findRender(); });
    q.addEventListener('keydown', e => {   // Esc 는 모달 틀(00-ui appModal)이 닫는다
      if (e.key === 'ArrowDown') { _findSel = Math.min(_findRes.length - 1, _findSel + 1); findRender(true); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { _findSel = Math.max(0, _findSel - 1); findRender(true); e.preventDefault(); }
      else if (e.key === 'Enter') { findRun(_findRes[_findSel]); e.preventDefault(); }
    });
    w.addEventListener('click', e => { const r = e.target.closest('[data-fi]'); if (r) findRun(_findRes[+r.dataset.fi]); });
  },
  onOpen(w) {
    const q = w.querySelector('#find-q'); q.value = ''; _findSel = 0; findRender();
    setTimeout(() => { try { q.focus(); } catch (e) { _swallow(e); } }, 0);
  },
});
function toggleFind(on) { _findWin.toggle(on); }
function findRender(keepRes) {
  const w = document.getElementById('find-wrap'); if (!w) return;
  const q = w.querySelector('#find-q').value;
  if (!keepRes) _findRes = q.trim() ? findSearch(q) : FIND_ITEMS.filter(([, f]) => _findFn(f)).slice(0, 8).map(([l, f, k, a]) => ({ label: l, keys: k, act: f, args: a || [], src: 'list' }));
  w.querySelector('#find-list').innerHTML = _findRes.length
    ? _findRes.map((it, i) => `<button class="sim-btn find-row${i === _findSel ? ' on' : ''}" data-fi="${i}" style="display:block;width:100%;text-align:left;margin:2px 0">${escHtml(it.label)}</button>`).join('')
    : '<div class="set-note">찾은 것이 없습니다 — 다른 말로 찾아 보십시오</div>';
}
// 단축키 — Ctrl+K · ⌘K · (글 입력 칸이 아닐 때) '/'
appKeyOn('down', e => {
  const typing = e.target && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
  if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); toggleFind(); return; }
  if (!typing && e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); toggleFind(true); }
});
try { appRegister({ toggleFind }); } catch (e) { _swallow(e); }
