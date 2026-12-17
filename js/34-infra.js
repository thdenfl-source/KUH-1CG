'use strict';
// ══════════════════════════════════════════════════════
// 34-infra.js — 앱 살림
//   ① 지도 아래 단추줄 — 좁으면 덜 쓰는 단추(CLR · T-CUT · HOLD · INHIB · N↑ · 🔒)를 ⋯ 뒤로 접는다
//   ② 진단 기록(🩺) — 삼킨 예외 · 화면 오류 · 타이머 · 저장 공간 · 바꾼 조정값을 한 화면에 · 복사
//   ③ 저장 공간 — 이 기기에서 쓰는 양(브라우저 할당 대비) · localStorage 항목별 크기
//   ④ 새 버전 알림 — 서비스 워커가 새 판을 받으면 '새 버전 — 새로고침' 띠를 띄운다
//   ⑥ 기능 사용 횟수(관리 18) — 이 기기에서만 센다(보내지 않는다) · 🩺 '자주 쓰는 기능' · ⑦ 💡 오류 보내기(관리 19) — 진단 요약을 건의사항 칸에 채운다
// ══════════════════════════════════════════════════════

// ── ① 지도 단추줄 ──
const MSB_SECOND = ['map-clr-btn', 'map-tcut-btn', 'map-hold-btn', 'inhib-btn', 'orient-btn', 'lock-btn'];
const MSB_MIN_W = 58;                        // 단추 하나가 이보다 좁아지면 접는다(px)
function _msbSecondary(bar) {
  return MSB_SECOND.map(id => document.getElementById(id)).filter(b => b && bar.contains(b));
}
function mapBarFit() {
  const bar = document.getElementById('map-sim-bar'); if (!bar) return;
  let more = document.getElementById('msb-more');
  if (!more) {
    more = document.createElement('button'); more.id = 'msb-more'; more.className = 'sim-btn'; more.textContent = '⋯';
    more.title = '나머지 단추(CLR · T-CUT · HOLD · INHIB · 방위 · 잠금)'; more.dataset.act = 'toggleMapBarMore';
    bar.appendChild(more);
    const br = document.createElement('span'); br.className = 'msb-br'; bar.appendChild(br);   // 펼치면 여기서 줄을 바꾼다
    _msbSecondary(bar).forEach(b => b.classList.add('msb-2'));
  }
  const w = bar.clientWidth; if (!w) return;
  bar.classList.remove('compact');
  const shown = [...bar.querySelectorAll('.sim-btn')].filter(b => b.id !== 'msb-more' && getComputedStyle(b).display !== 'none').length;
  const compact = shown > 0 && w / shown < MSB_MIN_W;
  bar.classList.toggle('compact', compact);
  if (!compact) bar.classList.remove('more');
}
function toggleMapBarMore() {
  const bar = document.getElementById('map-sim-bar'); if (!bar) return;
  bar.classList.toggle('more');
  const m = document.getElementById('msb-more'); if (m) m.classList.toggle('on', bar.classList.contains('more'));
}
(function mapBarWatch() {
  const go = () => { try { mapBarFit(); } catch (e) { _swallow(e); } };
  const bar = document.getElementById('map-sim-bar');
  if (bar && typeof ResizeObserver === 'function') new ResizeObserver(go).observe(bar);
  window.addEventListener('resize', go);
  setTimeout(go, 0);
})();

// ── ② 진단 기록 ──
const _DIAG_ERR = [];                        // 잡히지 않은 오류(화면 오류 · 약속 거절)
// 오류 자동 기록(묶음 6 · 29) — 잡히지 않은 오류 · 반복 고장 · 계기 보호를 이 기기(localStorage 'diagErrLog')에도 남겨
//   앱을 다시 열어도 '지난 실행 오류'로 본다(최근 DIAG_LOG_MAX 건 · 판 · 기종과 함께). 🩺 진단 기록 → 💾 파일로 저장 · 📤 보내기
const DIAG_LOG_KEY = 'diagErrLog', DIAG_LOG_MAX = 60, DIAG_TOAST_GAP = 60000;
const _diagT0 = Date.now();
const _diagPrev = (() => { try { const a = lsJson(DIAG_LOG_KEY, []); return Array.isArray(a) ? a.filter(e => e && e.t < _diagT0).slice(-DIAG_LOG_MAX) : []; } catch (e) { return []; } })();
let _diagSaveT = 0, _diagToastAt = 0;
// 지금 판 — <meta name="app-ver">(tools/content-hash.mjs · 스크립트 꼬리표는 파일마다 내용 지문이라 판 번호가 아니다) · 옛 판은 ?v= 번호
function _diagVer() {
  const m = document.querySelector('meta[name="app-ver"]'); if (m && m.content) return 'v' + m.content;
  const s = [...document.scripts].map(x => x.src).find(u => /\?v=\d+/.test(u)); return s ? 'v' + s.match(/\?v=(\d+)/)[1] : '?';
}
function diagLogSave() {
  _diagSaveT = 0;
  try {
    const ver = _diagVer(), ac = typeof AC_TYPE !== 'undefined' ? AC_TYPE : '';
    const now = _DIAG_ERR.map(e => ({ t: e.t, msg: String(e.msg).slice(0, 300), at: e.at || '', v: e.v || ver, ac: e.ac || ac }));
    lsSetJson(DIAG_LOG_KEY, _diagPrev.concat(now).slice(-DIAG_LOG_MAX));
  } catch (e) { /* 저장 공간이 없어도 앱은 돈다 */ }
}
// kind 'err' = 잡히지 않은 화면 오류(알림 띠를 한 번 띄운다 · 1분에 한 번 · 자동 검사에서는 띄우지 않는다)
function diagErrAdd(o, kind) {
  _DIAG_ERR.push(o); if (_DIAG_ERR.length > 100) _DIAG_ERR.shift();
  if (!_diagSaveT) _diagSaveT = setTimeout(diagLogSave, 1000);
  if (kind === 'err' && !navigator.webdriver && Date.now() - _diagToastAt > DIAG_TOAST_GAP) {
    _diagToastAt = Date.now();
    uiToast('오류를 기록했습니다 — 🧰 → 🩺 진단 기록 → 💡 오류 보내기로 알려 주십시오', 'warn', 3500);
  }
  return o;
}
function diagLogClear() { _diagPrev.length = 0; _DIAG_ERR.length = 0; lsDel(DIAG_LOG_KEY); }
window.addEventListener('error', e => { diagErrAdd({ t: Date.now(), msg: (e && e.message) || String(e), at: e && e.filename ? `${e.filename.split('/').pop()}:${e.lineno}` : '' }, 'err'); });
window.addEventListener('unhandledrejection', e => { const r = e && e.reason; diagErrAdd({ t: Date.now(), msg: '약속 거절: ' + ((r && r.message) || String(r)), at: '' }, 'err'); });
window.addEventListener('pagehide', () => { if (_diagSaveT) { clearTimeout(_diagSaveT); diagLogSave(); } });
// 파일 → 기능 이름(진단 기록에서 '어느 기능에서 몇 번' 으로 읽히게)
const DIAG_FILE_LABEL = {
  '00-aircraft': '기종', '00-edition': '판', '00-gate': '시작 잠금', '00-gate-art': '시작 화면 기종 그림','00-params': '조정값', '00-popout': '창 띄우기', '00-sched': '타이머', '00-ui': '대화상자', '00-console': '콘솔 확대 · 경고등', '00-link': '기기 통로',
  '01-state': '상태 · 저장', '02-math': '계산', '02b-gauges': '계기 그리기 키트', '02b-radio': '무전 공용(주파수 · 해상 채널 · 기종 무전)', '03-pfd': 'PFD', '04-map': '지도', '04b-map-ui': '지도 · 3D 화면 도구', '05-gps': 'GPS · 3D 카메라', '06-nav': '항법', '07-sim': '화면 배치',
  '08-ifrdb': '계기 절차 자료', '09-cdu': 'CDU', '09f-ship3d': '함정 3D', '09a-start': '출발 공항', '09b-cdu-screens': 'CDU 화면', '10-tools': '도구', '10b-notam': 'NOTAM · 파일 재생', '11-charts': '차트',
  '12-joystick': '조이스틱', '13-joyhid': '조이스틱(HID)', '13b-fcpser': 'FCP 패널(USB)', '13c-fcpfw': 'FCP 패널 코드', '14-simmode': 'SIM 비행 모델', '15-heli3d': '3D 모형 · 조종석', '16b-sndfx': '소리 효과(블레이드 슬랩 · 다른 항공기 소리 · 도플러) · 게임패드 진동', '16-sound': '소리',
  '17-upper': '상부 콘솔', '18-system': 'SYSTEM · 전기', '19-lower': '하부 콘솔', '20-navaids': '항행시설', '21-c5000': 'C-5000 무전', '22-npx138': 'NPX138',
  '23-afcs': 'AFCS', '24-sar': 'SAR', '25-b206panel': 'Bell 계기판', '26-b206radio': 'Bell 무전', '27-b206coll': 'Bell 컬렉티브', '28-debrief': '강평 · FDR', '28b-hums': 'HUMS 변환', '80-maint': '🔧 정비 — HUMS 분석', '80b-maint-ui': '🔧 정비 — HUMS 분석 화면', '80c-maint-rec': '🔧 정비 — 기록 저장 · 그림', '80d-maint-vib': '🔧 정비 — 진동', '80e-maint-hours': '🔧 정비 — 비행시간 관리', '80f-maint-eng': '🔧 정비 — 엔진 성능', '80g-maint-train': '🔧 정비 — 훈련 · 평가 · 강평 연결', '80h-maint-report': '🔧 정비 — HUMS 상태 · 보고', '80i-maint-data': '🔧 정비 — 보고서 · CSV · 기간 요약 · 자료 점검 · 백업', '80j-maint-store': '🔧 정비 — 비행 보관함 · 기록 조회', '80k-maint-lock': '🔧 정비 — 기록 비밀번호 · 비행시간 웹 남기기', '80l-maint-vtr': '🔧 정비 — 진동 추세', '80m-maint-health': '🔧 정비 — 기체 건강', '80n-maint-ana': '🔧 정비 — 계통 분석', '80o-maint-rotor': '🔧 정비 — 로터 · 구동계', '80p-maint-3d': '🔧 정비 — 입체 기체',
  '29-env': '환경 · 불빛', '30-scenario': '시나리오', '31-help': '도움말', '31b-help-guide': '도움말 — 사용 안내 글(앞)', '31c-help-guide2': '도움말 — 사용 안내 글(뒤)', '32-callout': '음성 호출', '33-train4': '교통 · 훈련', '33c-tfcapt': '공항 이착륙 교통(도착 · 출발 · TCAS)', '34-infra': '진단 · 저장',
  '35-kuhgrip': '컬렉티브 · 사이클릭 그림', '36-kuhsys': 'KUH 계통', '37-mission': '전탐석 · 레이더', '37c-msn-light': '전탐석 탐조등 · 화면', '37a-dvr': '전탐석 녹화기', '37b-msnview': '전탐석 조작기 · EO/IR', '37d-msnwin': '전탐석 해도 · Vendor 창',
  '38-mirror': '교관 미러', '39-train5': 'IIMC · BINGO · 교신', '40-crew': '가상 부조종사(PM)', '41-atc': 'ATC 관제석',
  // 나눈 조각 · 42 번 뒤 파일(관리 2 — 이름표가 없으면 오류 기록에 파일 이름이 그대로 찍혔다 · 검사 '진단 · 코드 묶음'이 빠진 것을 찾는다)
  '00-acload': '기종 파일 읽기', '00-style': '화면 꾸밈', '00-style-a': '화면 꾸밈 1b', '00-style-b': '화면 꾸밈 2', '00-style-c': '화면 꾸밈 3', '00-sched': '타이머 · 그림 박자',
  '01b-state-nav': '함정 TACAN · 홀딩 · NAV 무선', '03b-pfd-draw': 'PFD 그리기', '03c-pfd-svs': 'PFD SVS 합성 지형(흰수리)', '07a-panels': '창 배치 · 화면 모드', '07b-fcp': 'FCP · PFD 소프트키',
  '09a-cdu-perf': 'CDU 성능 자료', '09c-cdu-checklist': 'CDU 점검표', '09d-cdu-track': 'CDU TRACK & POINT', '09g-cdu-cl-ctl': 'CDU 점검표 · 조종장치 화면', '09i-cdu-afld': 'CDU 비행장 정보', '09j-cdu-gtc': 'CDU 실기 홈 · Services · INIT · TEL', '09k-cdu-gtc2': 'CDU Direct To · Nearest · Connext · Terrain', '09l-cdu-map': 'CDU Map Selection · Map Settings', '09m-cdu-fpl': 'CDU FPL 옵션 · PROC · Airport 탭 · User WPT', '09n-cdu-util2': 'CDU Utilities 14 · Avionics Settings · FMS Sensors', '09h-cdu-home-perf': 'CDU 홈 · 계통 · PERF 화면', '09e-cdu-util': 'CDU Utilities(단위 환산기)',
  '11b-charts-pdf': 'PDF 차트', '11c-charts-relay': '차트 갱신', '11d-chartgeo': '차트 자동 위치 맞춤', '14a-simview': 'SIM 시야 · 화면 조종간', '14b-simgnd': 'SIM 지면 · 함정 갑판', '14c-simrotor': 'SIM 로터 · 에너지', '14d-simaero': 'SIM 항공역학 보완', '14e-simeng': 'SIM 엔진 과도 · 연료 좌우', '14f-simenv': 'SIM 윈드시어 · 후류 · HIFR',
  '15a-heli3d-draw': '3D 그리기 · 교통', '15b-ckpit': '3D 조종석 패널', '15d-outview': '바깥 창(왼쪽 · 오른쪽 · 발밑 — 다중 모니터)', '15c-heli3d-s92': 'S-92 3D 모형', '15e-heli3d-md500': '500MD 3D 모형', '18b-sys-cdu': 'CDU 계통 화면',
  '29b-storm': '뇌우 · 해상 상태', '29c-sky': '하늘 · 구름층 · 해 · 달 · 별 · 도시 불빛', '36a-fire': '엔진 화재 · 소화', '36b-kuhcas': '흰수리 CAS 목록 · 고장', '36c-kuhpanel': '흰수리 조종석 계기판(MWP · ISI · EGPWS · FCP · 시계 · 점화)', '36d-kuhpip': '흰수리 PIP(감지데이터 시현장치 · HUMS 메뉴)', '36e-kuhflm': '흰수리 교범 도표(W/B · EAFT · 속도 수정 · 토크 계수 · 실속)', '36f-kuhlim': '흰수리 교범 한계(계기 띠 · 시간 한계 · 초과 기록 · 출처)', '36g-kuhsys2': '흰수리 계통 2(바람 · 유압 · 전기 버스 · FADEC 재점화/과속 · MGB 오일)', '36h-kuhsys3': '흰수리 계통 3(방빙 · 자동회전/착수 · 비상부주 · AFCS 보호 · 호이스트 · 성능)', '36i-kuhep': '흰수리 EP 연습 · 채점 · 조건부 고장', '36j-kuheval': '흰수리 표준화 평가 · 비행 전 브리핑', '36k-kuhsys4': '흰수리 계통 4(OEI 상승률 · 시동 한계 · APU · HIT/EPAC · EGPWS 모드 · NVG · 객실 문)', '36l-kuhsys5': '흰수리 계통 5(ADC · AHRS 비교 · MFD/CDU/MC · 압축기 실속 · 진동 · 윈드실드 · 낙뢰 · 냉방 · CAS 94)', '36m-kuhsys6': '흰수리 계통 6(착수 뒤 탈출 · 구명보트 · AD-ELT · HEELS · 패스트로프 FAD · PA · 객실 하중 · 5장 목차)', '36n-kuhsys7': '흰수리 계통 7(시운전 기대값 · 저속 속도계 · 4장 목차 · 저온/고온/해상 · 세척 · 로터 브레이크 · 지상 운용)', '42-cn235': 'CN-235', '43-cn235panel': 'CN-235 계기판', '43b-cn235ped': 'CN-235 페데스탈 · 요크', '44-cn235sys': 'CN-235 계통',
  '45-cn235fms': 'CN-235 FMS', '47-gns430': 'GNS 430', '48-panther': '팬더 계기판', '48a-panther-con': '팬더 하부 콘솔', '48b-panther-ovhd': '팬더 오버헤드',
  '48c-panther-sys': '팬더 계통', '48d-panther-lowcon': '팬더 하부 콘솔(실기 배치)', '48e-panther-ovsvg': '팬더 오버헤드 그림', '48f-panther-lowcon-op': '팬더 하부 콘솔 조작',
  '49-arc210': 'ARC-210', '50-acui': '기종별 화면', '51-touch': '휴대폰 · 태블릿', '52-design': '디자인 A', '53-design-b': '디자인 B', '54-design-c': '디자인 C',
  '55-sar-pattern': '수색 패턴', '55b-fplx': 'FPL 포인터 · SAR 패턴', '55c-vsd': 'VSD 수직 단면', '56-mission': '호이스트 · LSO', '57-cn-drop': 'CN-235 투하', '58-help-qr': '도움말 · 설정 QR', '59-tapzoom': '판 확대',
  '61-admin': '관리', '62-ka32': 'KA-32 계기', '62b-ka32con': 'KA-32 콘솔', '63-s92': 'S-92 계통', '63b-s92con': 'S-92 콘솔',
  '63c-s92pfd': 'S-92 PFD', '63d-s92du': 'S-92 DU', '63e-s92mfd': 'S-92 MFD', '63f-s92con-ped': 'S-92 페디스털', '63g-s92afcs': 'S-92 AFCS · MSP', '63h-s92sar': 'S-92 SAR AFCS', '64-gl3d': '3D 지도 관리', '65-find': '기능 찾기',
  '66-gnss': 'GPS 끊김 · RAIM', '67-offline': '오프라인 안내', '68-wb': '무게 · 무게중심', '69-wire': '송전선 · 케이블', '69b-obst': '장애물(풍력 · 다리 · 크레인) · 병원 헬기장', '70-team': 'TEAM WORK', '71-devscr': '기기 분리(휴대 기기 화면)', '72-radio': '무전 음성(TEAM WORK)', '73-feedback': '건의사항', '74-relay': '인터넷 중계 상태', '76-keys': '단축키 바꾸기', '90-kuh': 'KUH-1CG 저장소 손질', 'remote-view': '휴대 기기 화면 보기',
  '75-md500': '500MD 기종',
};
// 진단 기록 화면에 보일 파일 이름표(표에 없으면 파일 이름 그대로)
function diagFileLabel(f) { const k = String(f).replace(/^js\//, '').replace(/\.js$/, ''); return DIAG_FILE_LABEL[k] || k; }
// 반복 고장 의심 — 10초 동안 한 파일에서 100번 넘게 삼키면(매 프레임 터지는 숨은 고장) 화면 오류 목록에 한 번 남긴다(5분에 한 번)
const DIAG_SPIKE_N = 100, DIAG_SPIKE_MS = 10000, DIAG_SPIKE_QUIET = 300000;
const _diagSpikePrev = {}, _diagSpikeAt = {};
function diagSpikeCheck(now = Date.now()) {
  const hit = [];
  for (const r of _swallowByFile()) {
    const d = r.n - (_diagSpikePrev[r.file] || 0); _diagSpikePrev[r.file] = r.n;
    if (d > DIAG_SPIKE_N && !(now - (_diagSpikeAt[r.file] || -Infinity) < DIAG_SPIKE_QUIET)) {
      _diagSpikeAt[r.file] = now; hit.push(r.file);
      const top = r.top[0];
      diagErrAdd({ t: now, msg: `반복 고장 의심 — ${diagFileLabel(r.file)}: 10초에 ${d}번${top ? ` (${top.msg})` : ''}`, at: top ? `${r.file.replace(/^js\//, '')}:${top.line}` : r.file });
    }
  }
  return hit;
}
setInterval(() => { try { diagSpikeCheck(); } catch (e) { /* 진단이 진단을 부르지 않게 */ } }, DIAG_SPIKE_MS);
// 지금 살아 있는 3D 지도(WebGL 문맥) — 이름 · 화면에 보이는가. 기기마다 문맥 수에 한계(보통 8~16)가 있어 넘으면 오래된 것부터 끊긴다
function maps3dLive() {
  const L = [];
  const add = (name, f, shown) => { try { const m = f(); if (m && m.getCanvas) { const c = m.getCanvas(); L.push({ name, shown: !!shown(m), w: c.width, h: c.height }); } } catch (e) { /* 없다 */ } };
  const vis = m => { const el = m.getContainer(); return !!el && el.offsetParent !== null && el.clientWidth > 20 && el.getBoundingClientRect().left > -500; };
  add('메인 3D', () => _ml3d, m => _map3dShown());
  add('EO/IR', () => _eoMap, vis);
  add('전탐석 항법지도', () => _nvMap, vis);
  add('호이스트 카메라', () => _sarCam.map, () => typeof _sarCam !== 'undefined' && _sarCam.mode === 'on');
  return L;
}
function diagReport() {
  const ver = _diagVer();
  return {
    ver, ac: typeof AC_TYPE !== 'undefined' ? AC_TYPE : '', edition: typeof EDITION !== 'undefined' ? EDITION : '',
    ua: navigator.userAgent, at: new Date().toISOString(),
    swallowed: _swallowSummary().slice(0, 30),
    byFile: _swallowByFile(), swallowN: typeof _SWALLOW_N !== 'undefined' ? _SWALLOW_N : 0,
    recent: _swallowed().slice(-20),
    errors: _DIAG_ERR.slice(-20), prev: _diagPrev.slice(-30),
    timers: schedStats(),
    tune: tuneDiff(),
    storage: storageLocalSizes(),
    maps: maps3dLive(),
  };
}
function diagText(r) {
  r = r || diagReport();
  const L = [`shinesong 진단 기록 · ${r.at} · ${r.ver} · ${r.ac} · ${r.edition}`, r.ua, ''];
  L.push(`[화면 오류 ${r.errors.length}]`); r.errors.forEach(e => L.push(`  ${new Date(e.t).toLocaleTimeString()} ${e.msg} ${e.at}`));
  const pv = r.prev || []; L.push(`[지난 실행 오류 ${pv.length}]`); pv.forEach(e => L.push(`  ${new Date(e.t).toLocaleString()} ${e.v || ''} ${e.ac || ''} ${e.msg} ${e.at || ''}`));
  L.push(`[삼킨 예외 — 기능별 누적 ${r.swallowN}회]`); r.byFile.forEach(f => L.push(`  ${f.n}× ${diagFileLabel(f.file)}(${f.file}) — ${f.top.map(x => `${x.line}줄 ${x.n}× ${x.msg}`).join(' · ')}`));
  L.push(`[삼킨 예외 — 종류별 ${r.swallowed.length}]`); r.swallowed.forEach(([m, n]) => L.push(`  ${n}× ${m}`));
  L.push(`[최근 삼킨 예외 ${r.recent.length}]`); r.recent.forEach(e => L.push(`  ${new Date(e.t).toLocaleTimeString()} ${e.msg} ${e.at}`));
  if (r.timers) { L.push(`[타이머 ${r.timers.tasks}개 · 박자 ${r.timers.ticks}]`); r.timers.list.forEach(t => L.push(`  ${t.ms}ms ${t.name} · ${t.n}회 · 평균 ${t.avgMs}ms${t.err ? ' · 오류 ' + t.err : ''}`)); }
  L.push(`[3D 지도 ${r.maps.length}]`); r.maps.forEach(m => L.push(`  ${m.name} ${m.shown ? '보임' : '숨김'} ${m.w}×${m.h}`));
  const td = Object.entries(r.tune); L.push(`[바꾼 조정값 ${td.length}]`); td.forEach(([k, v]) => L.push(`  ${k} = ${v}`));
  const ut = useTop(15); L.push(`[자주 쓰는 기능 ${ut.length} — ${new Date(useCounts().since).toLocaleDateString()} 부터 · 이 기기]`); ut.forEach(([k, n]) => L.push(`  ${n}× ${k}`));
  L.push('[localStorage]'); r.storage.forEach(([k, n]) => L.push(`  ${k} ${_kb(n)}`));
  return L.join('\n');
}
function _kb(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + 'MB' : (n / 1024).toFixed(1) + 'KB'; }
const _diagWin = appModal('diag-wrap', {
  attr: 'diag',
  onClick(k, b, e, w) {
    if (k === 'copy') { const t = diagText(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => uiToast('진단 기록을 복사했습니다 — 개발자에게 붙여 보내십시오'), () => { const ta = w.querySelector('textarea'); if (ta) { ta.style.display = 'block'; ta.value = t; ta.select(); } }); }
    else if (k === 'clear') { if (typeof _SWALLOW_LOG !== 'undefined') _SWALLOW_LOG.length = 0; if (typeof _SWALLOW_BY !== 'undefined') { Object.keys(_SWALLOW_BY).forEach(k2 => delete _SWALLOW_BY[k2]); _SWALLOW_N = 0; Object.keys(_diagSpikePrev).forEach(k2 => delete _diagSpikePrev[k2]); } diagLogClear(); _diagRender(); }
    else if (k === 'save') diagSaveFile();
    else if (k === 'share') diagShare();
    else if (k === 'tune') { tuneReset(); uiToast('조정값을 기본으로 돌렸습니다 — 다시 열면 반영됩니다'); }
    else if (k === 'refresh') _diagRender();
    else if (k === 'report') { _diagWin.close(); diagReportSend(); }
    else if (k === 'useclr') { useClear(); _diagRender(); }
    else if (k === 'upd') swCheckNow();
    else if (k === 'offline') { b.disabled = true; b.textContent = '받는 중…'; offlinePrepare().then(r => { uiToast(r.missing.length ? `${r.missing.length}개를 받지 못했습니다(인터넷 확인)` : '오프라인 준비 완료 — 인터넷 없이도 앱이 열립니다'); _diagRender(); }); }
  },
  onOpen: () => _diagRender(),
});
function toggleDiag() { _diagWin.toggle(); }
function _diagRender() {
  const w = document.getElementById('diag-wrap'); if (!w) return;
  const r = diagReport(), td = Object.entries(r.tune);
  const row = (a, b) => `<div class="set-row"><span>${a}</span><div>${b}</div></div>`;
  w.innerHTML = `<div class="set-box diag-box"><div class="set-bar"><b>🩺 진단 기록</b><button class="sim-btn" data-diag="x">✕</button></div>
    ${row('판 · 기종', `${escHtml(r.ver)} · ${escHtml(r.ac)} · ${escHtml(r.edition)} <button class="sim-btn" data-diag="upd">새 판 확인</button>`)}
    ${row('저장 공간', '<span id="diag-quota">재는 중…</span>')}
    ${row('오프라인 준비', '<span id="diag-offline">확인 중…</span> <button class="sim-btn" data-diag="offline">지금 모두 받아 두기</button>' + (typeof toggleOfflineNote === 'function' ? ' <button class="sim-btn" data-act="toggleOfflineNote">📴 안내</button>' : ''))}
    ${row('저장 비행', `${fdrSavedList().length}개 · ${typeof _fdrIdb !== 'undefined' && _fdrIdb ? 'IndexedDB' : 'localStorage'}`)}
    ${row('3D 지도(WebGL)', r.maps.length ? r.maps.map(m => `${m.name} <i>${m.shown ? '보임' : '숨김'} · ${m.w}×${m.h}</i>`).join(' · ') + ' — 숨은 EO/IR · 전탐석 지도 · 호이스트 카메라는 몇 초 뒤 저절로 거둡니다' : '없음')}${typeof gl3dStatus === 'function' ? ' · <b>' + escHtml(gl3dStatus()) + '</b>' : ''}
    ${row('타이머', r.timers ? `${r.timers.tasks}개를 한 박자로 · 오류 ${r.timers.list.reduce((a, t) => a + t.err, 0)}` : '—')}
    ${row('자주 쓰는 기능', (() => { const ut = useTop(8); return ut.length ? ut.map(([k, n]) => `${escHtml(k)} <i>${n}</i>`).join(' · ') + ` <small>(${new Date(useCounts().since).toLocaleDateString()} 부터 · 이 기기에만 — 저절로 보내지 않음)</small> <button class="sim-btn" data-diag="useclr">지우기</button>` : '아직 없음'; })())}
    ${row('바꾼 조정값', td.length ? td.map(([k, v]) => `${escHtml(k)}=${escHtml(v)}`).join(' · ') + ' <button class="sim-btn" data-diag="tune">기본으로</button>' : '없음(00-params.js 기본)')}
    <div class="diag-h">화면 오류 ${r.errors.length}</div>
    <div class="diag-list">${r.errors.slice().reverse().map(e => `<div>${new Date(e.t).toLocaleTimeString()} · ${escHtml(e.msg)} <i>${escHtml(e.at)}</i></div>`).join('') || '<div class="diag-ok">없음</div>'}</div>
    <div class="diag-h">지난 실행에서 남은 오류 ${r.prev.length}(이 기기에 최근 ${DIAG_LOG_MAX}건까지)</div>
    <div class="diag-list">${r.prev.slice().reverse().slice(0, 15).map(e => `<div>${new Date(e.t).toLocaleString()} · ${escHtml(e.msg)} <i>${escHtml(e.at || '')} ${escHtml(e.v || '')} ${escHtml(e.ac || '')}</i></div>`).join('') || '<div class="diag-ok">없음</div>'}</div>
    <div class="diag-h">삼킨 예외 — 기능별 누적 ${r.swallowN}회(많은 것이 숨은 고장)</div>
    <div class="diag-list">${r.byFile.slice(0, 15).map(f => `<div><b>${f.n}×</b> ${escHtml(diagFileLabel(f.file))} <i>${escHtml(f.file.replace(/^js\//, ''))}</i>${f.top.length ? ` — ${f.top.map(x => `${escHtml(x.line)}줄 ${x.n}× ${escHtml(x.msg)}`).join(' · ')}` : ''}</div>`).join('') || '<div class="diag-ok">없음</div>'}</div>
    <div class="diag-h">삼킨 예외(앱은 계속 돈다) — 종류별(최근 200건)</div>
    <div class="diag-list">${r.swallowed.map(([m, n]) => `<div><b>${n}×</b> ${escHtml(m)}</div>`).join('') || '<div class="diag-ok">없음</div>'}</div>
    <div class="set-row"><span></span><div><button class="sim-btn on" data-diag="report" title="판 · 기종 · 최근 오류를 💡 건의사항 칸에 채웁니다 — 보내기 전에 고칠 수 있습니다">💡 오류 보내기</button><button class="sim-btn" data-diag="refresh">새로</button><button class="sim-btn" data-diag="copy">📋 복사</button><button class="sim-btn" data-diag="save">💾 파일로 저장</button>${navigator.share ? '<button class="sim-btn" data-diag="share">📤 보내기</button>' : ''}<button class="sim-btn" data-diag="clear">지우기</button></div></div>
    <textarea readonly style="display:none"></textarea></div>`;
  storageEstimate().then(q => { const el = document.getElementById('diag-quota'); if (el) el.textContent = storageText(q); });
  offlineCheck().then(r => { const el = document.getElementById('diag-offline'); if (el) el.textContent = r.cache ? (r.missing.length ? `${r.total - r.missing.length}/${r.total} — ${r.missing.length}개 아직 없음${r.lazy.length ? `(쓸 때 받는 라이브러리 ${r.lazy.length} — PDF 차트 · QR 등)` : ''}` : `준비됨(${r.total}개)`) : '서비스 워커 캐시 없음(처음 열었거나 지원 안 함)'; });
}

// 진단 기록을 파일로 — 'shinesong-diag-날짜-시각.txt'(지난 실행 오류까지) · 보내기는 기기의 공유(메일 · 메신저)
function diagFileName(d = new Date()) { const p = n => String(n).padStart(2, '0'); return `shinesong-diag-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.txt`; }
function diagSaveFile() {
  const txt = diagText(), name = diagFileName();
  try {
    appDownload(name, txt, 'text/plain;charset=utf-8');
    uiToast(`진단 기록을 저장했습니다 — ${name}`, '', 3000);
  } catch (e) { _swallow(e); }
  return { name, bytes: txt.length };
}
async function diagShare() {
  const txt = diagText(), name = diagFileName();
  try {
    const f = typeof File === 'function' ? new File([txt], name, { type: 'text/plain' }) : null;
    if (f && navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ title: 'shinesong 진단 기록', files: [f] });
    else await navigator.share({ title: 'shinesong 진단 기록', text: txt.slice(0, 20000) });
    return true;
  } catch (e) { if (!e || e.name !== 'AbortError') diagSaveFile(); return false; }
}
// ── 계기 보호 — 비행 값(S.*)이 계산 오류로 숫자가 아니게(NaN · 무한) 되면 계기 · 3D 가 통째로 멎는다.
//   0.1초마다 보고 깨진 값은 마지막 정상 값으로 되돌리고 진단 기록에 남긴다(한 번만 알림) ──
const INST_GUARD_KEYS = ['lat', 'lon', 'alt', 'spd', 'hdg', 'vs', 'pit', 'bnk', 'tq'];
let _instGood = null, instGuardHits = 0, _instGuardToast = 0;
function instGuardCheck() {
  if (typeof S === 'undefined') return 0;
  const bad = INST_GUARD_KEYS.filter(k => k in S && !Number.isFinite(S[k]));
  if (!bad.length) { _instGood = {}; INST_GUARD_KEYS.forEach(k => { if (k in S) _instGood[k] = S[k]; }); return 0; }
  bad.forEach(k => { S[k] = _instGood && Number.isFinite(_instGood[k]) ? _instGood[k] : 0; });
  instGuardHits++;
  diagErrAdd({ t: Date.now(), msg: `계기 보호 — 숫자가 아닌 값을 되돌림(${bad.join(' · ')})`, at: 'instGuard' });
  if (Date.now() - _instGuardToast > 30000) { _instGuardToast = Date.now(); uiToast(`계기 보호 — 잘못된 비행 값(${bad.join(' · ')})을 직전 값으로 되돌렸습니다(🩺 진단 기록)`, 'warn', 4000); }
  return bad.length;
}
setInterval(() => { try { instGuardCheck(); } catch (e) { _swallow(e); } }, 100);

// ── ⑥ 기능 사용 횟수(관리 18) — 이 기기에서만 센다 · 어디에도 보내지 않는다(💡 오류 보내기에도 넣지 않는다) ──
//   앱 단추(data-act — 09-cdu.js 위임이 'act' 걸이를 부른다) · 창 열기(appModal — 'modal' 걸이) · 시작 화면 · 기종을 센다.
//   🩺 진단 '자주 쓰는 기능'에서 본다 — 어떤 기능을 먼저 다듬을지 고를 때(USE_MAX 개까지 · 적게 쓴 것부터 버린다 · 모아 쓰기 consoleSave)
const USE_KEY = 'vfrUse', USE_MAX = 300;
const _use = { c: null };
function useCounts() {
  if (!_use.c) { const o = lsJson(USE_KEY, null); _use.c = o && typeof o === 'object' && o.c && typeof o.c === 'object' ? o : { since: Date.now(), c: {} }; }
  return _use.c;
}
function useCount(k) {
  if (!k || typeof k !== 'string') return 0;
  const u = useCounts(), n = u.c[k] = (u.c[k] || 0) + 1, keys = Object.keys(u.c);
  if (keys.length > USE_MAX) keys.sort((a, b) => u.c[a] - u.c[b]).slice(0, keys.length - USE_MAX).forEach(x => { if (x !== k) delete u.c[x]; });
  consoleSave(USE_KEY, () => _use.c);
  return n;
}
function useTop(n = 15) { return Object.entries(useCounts().c).sort((a, b) => b[1] - a[1]).slice(0, n); }
function useClear() { _use.c = { since: Date.now(), c: {} }; lsDel(USE_KEY); }
appHook('act', useCount);
appHook('modal', id => useCount('창 ' + id));
try { useCount('기종 ' + AC_TYPE); useCount('화면 ' + (sessionStorage.getItem('vfrStartMode') || 'pc')); } catch (e) { _swallow(e); }

// ── ⑦ 💡 오류 보내기(관리 19) — 판 · 기종 · 기기 · 최근 오류만 짧게(위치 · 이름 · 사용 횟수는 넣지 않는다) → 💡 건의사항 '오류 · 고장' 칸에 채운다 ──
//   보내는 것은 사용자가 💡 창에서 '보내기'를 누를 때뿐이다(그 전에 고치거나 지울 수 있다)
function diagBrief() {
  const r = diagReport(), one = e => String(e.msg).replace(/\s+/g, ' ').slice(0, 160) + (e.at ? ` @${String(e.at).replace(/^.*\/(js\/)/, '$1').slice(0, 60)}` : '');
  const L = [`[오류 보고] ${r.ver} · ${r.ac} · ${r.edition}`, navigator.userAgent.slice(0, 140)];
  r.errors.slice(-5).forEach(e => L.push(`- ${new Date(e.t).toLocaleTimeString()} ${one(e)}`));
  if (!r.errors.length) r.prev.slice(-3).forEach(e => L.push(`- (지난 실행 ${e.v || ''}) ${one(e)}`));
  r.byFile.slice(0, 3).forEach(f => L.push(`- 삼킨 예외 ${f.n}× ${diagFileLabel(f.file)}${f.top[0] ? ` — ${String(f.top[0].msg).slice(0, 80)}` : ''}`));
  L.push('', '무엇을 하다가 났는지 적어 주십시오: ');
  return L.join('\n');
}
function diagReportSend() { return fbOpenWith('오류 · 고장', diagBrief()); }

// ── ③ 저장 공간 ──
function storageLocalSizes() {
  const out = [];
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); out.push([k, (k.length + (lsGet(k, null) || '').length) * 2]); } } catch (e) { _swallow(e); }
  return out.sort((a, b) => b[1] - a[1]);
}
async function storageEstimate() {
  const ls = storageLocalSizes().reduce((a, [, n]) => a + n, 0);
  let usage = null, quota = null;
  try { if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); usage = e.usage; quota = e.quota; } } catch (e) { _swallow(e); }
  return { ls, usage, quota };
}
function storageText(q) {
  const a = [`설정 등(localStorage) ${_kb(q.ls)} / 약 5MB`];
  if (q.usage != null && q.quota) a.push(`전체 ${_kb(q.usage)} / ${_kb(q.quota)} (${(q.usage / q.quota * 100).toFixed(1)}%)`);
  return a.join(' · ');
}

// ── 오프라인 준비 — 서비스 워커의 파일 목록(sw.js CORE · LAZY · LATER)이 모두 캐시에 있는지 · 없는 것만 지금 받아 둔다 ──
//   (관리 3 — 쓸 때 읽는 라이브러리(LAZY: PDF 차트 · QR · 압축 · 바람 흐름 · 화면 찍기)는 설치 때 받지 않는다 — 비행 전에 여기서 받아 둔다.
//    관제 음성은 기기에 깔린 목소리라 인터넷이 없어도 된다)
async function _swCore() {
  const t = await (await fetch('sw.js', { cache: 'no-store' })).text();
  const name = (t.match(/const CACHE\s*=\s*'([^']+)'/) || [])[1];
  const list = k => ((t.match(new RegExp(`const ${k}\\s*=\\s*\\[([\\s\\S]*?)\\]`)) || [, ''])[1].match(/'\.\/[^']*'/g) || []).map(x => x.slice(1, -1));
  const lazy = list('LAZY');
  return { name, core: [...new Set([...list('CORE'), ...lazy, ...list('LATER')])], lazy };
}
async function offlineCheck() {
  try {
    if (!('caches' in window)) return { cache: false, total: 0, missing: [], lazy: [] };
    const { name, core, lazy } = await _swCore();
    if (!name || !(await caches.has(name))) return { cache: false, total: core.length, missing: core, lazy: [] };
    const c = await caches.open(name), missing = [];
    for (const u of core) if (!(await c.match(u))) missing.push(u);
    return { cache: true, name, total: core.length, missing, lazy: missing.filter(u => lazy.includes(u)) };
  } catch (e) { _swallow(e); return { cache: false, total: 0, missing: [], lazy: [] }; }
}
async function offlinePrepare() {
  try {
    const { name, core } = await _swCore(); const c = await caches.open(name), missing = [];
    for (const u of core) {
      if (await c.match(u)) continue;                     // 있는 것은 다시 받지 않는다
      // 서비스 워커를 거쳐 받는다(지문을 맞춰 보고 담는다 — sw.js) · 그래도 안 담겼으면 여기서 담는다
      try { const r = await fetch(u); if (!r || !r.ok) { missing.push(u); continue; } if (!(await c.match(u))) await c.put(u, r); } catch (e) { missing.push(u); }
    }
    return { missing };
  } catch (e) { _swallow(e); return { missing: ['(캐시를 쓸 수 없음)'] }; }
}
// ── ④ 새 버전 알림 ──
function swUpdateBanner() {
  if (document.getElementById('sw-update')) return;
  const b = document.createElement('div'); b.id = 'sw-update';
  b.innerHTML = '새 버전이 있습니다 <button class="sim-btn" data-sw="reload">새로고침</button><button class="sim-btn" data-sw="x">나중에</button>';
  b.addEventListener('click', e => {
    const k = e.target.closest('[data-sw]'); if (!k) return;
    if (k.dataset.sw === 'reload') location.reload(); else b.remove();
  });
  document.body.appendChild(b);
}
// 지금 새 판을 묻는다(🩺 진단 기록 '새 판 확인') — 받으면 '새 버전' 띠 · 없으면 지금 판 번호를 알린다
function swCheckNow() {
  const ver = _diagVer();
  if (!('serviceWorker' in navigator)) { uiToast(`이 브라우저는 오프라인 판을 쓰지 않습니다 — 새로고침하면 새 판입니다 ${ver}`); return Promise.resolve(false); }
  return navigator.serviceWorker.getRegistration().then(r => r ? r.update().then(() => r) : null).then(r => {
    const neu = !!(r && (r.installing || r.waiting));
    if (neu) swUpdateBanner(); else uiToast(`지금이 최신 판입니다 (${ver})`, '', 2500);
    return neu;
  }).catch(() => { uiToast('새 판을 묻지 못했습니다 — 인터넷을 확인하십시오', 'warn'); return false; });
}
(function swWatch() {
  if (!('serviceWorker' in navigator)) return;
  const had = !!navigator.serviceWorker.controller;           // 처음 여는 것이면(조종하는 워커가 없으면) 알리지 않는다
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) swUpdateBanner(); });
  // 오래 켜 두는 기기 — 30분마다 새 판이 있는지 물어본다
  const ask = () => { try { navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {}); } catch (e) { _swallow(e); } };
  setInterval(ask, 30 * 60 * 1000);
  // 다시 이 앱으로 돌아올 때(태블릿을 다시 켜거나 탭을 고를 때)도 물어본다 — 10분에 한 번까지
  let lastAsk = 0;
  appOnShow(() => { if (Date.now() - lastAsk > 10 * 60 * 1000) { lastAsk = Date.now(); ask(); } });
  // 이미 받아 둔 새 판이 기다리고 있으면(다른 탭이 잡고 있어 아직 바뀌지 않음) 곧바로 알린다
  try { navigator.serviceWorker.getRegistration().then(r => { if (r && r.waiting && had) swUpdateBanner(); }).catch(() => {}); } catch (e) { _swallow(e); }
})();

try { appRegister({ toggleMapBarMore, toggleDiag, swCheckNow, diagSaveFile, diagReportSend }); } catch (e) { _swallow(e); }

// ── 작전 구역 지도 미리 받기(오프라인) ──
//   지금 자리(또는 고른 곳) 둘레 반경 R NM 의 위성 사진(8~14 단계)과 3D 지형(8~12 단계)을 받아 서비스 워커의
//   타일 캐시에 넣는다 — 바다 위 · 섬 · 산간처럼 인터넷이 끊겨도 2D · 3D 지도와 조종석 MFD 지도가 뜬다.
//   더 자세한 단계(15~19)는 받지 않는다 — 없으면 3D 가 위 단계 사진을 늘려 메운다(04-map.js).
//   타일 서버 부담을 생각해 한 번에 TILE_PREP_MAX 장까지 · 6장씩 나눠 받는다. OSM(지도) 타일은 그 쪽 이용 정책상 받지 않는다.
const TILE_PREP_MAX = 4000, TILE_PREP_CONC = 6, TILE_PREP_KB = 22;   // 한 장 평균 크기(어림 · 진행 표시용)
const TILE_SAT_CACHE = 'vfr-sat-tiles', TILE_DEM_CACHE = 'vfr-dem-tiles';
const TILE_SAT_BASE = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile';
const TILE_DEM_BASE = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';
function _tpXY(lat, lon, z) {
  const n = 2 ** z, la = clamp(lat, -85.05, 85.05) * D2R;
  return { x: Math.floor((lon + 180) / 360 * n), y: Math.floor((1 - Math.log(Math.tan(la) + 1 / Math.cos(la)) / Math.PI) / 2 * n) };
}
// 받을 목록 — 가까운 것부터(넓은 단계 먼저)
function tilesAreaList(lat, lon, nm, { satMin = 8, satMax = 14, demMin = 8, demMax = 12 } = {}) {
  const dLat = nm / 60, dLon = nm / 60 / Math.max(0.2, Math.cos(lat * D2R));
  const out = [];
  const add = (kind, z0, z1) => {
    for (let z = z0; z <= z1; z++) {
      const a = _tpXY(lat + dLat, lon - dLon, z), b = _tpXY(lat - dLat, lon + dLon, z), c = _tpXY(lat, lon, z);
      for (let x = a.x; x <= b.x; x++) for (let y = a.y; y <= b.y; y++) {
        const d = Math.hypot(x - c.x, y - c.y);
        if (kind === 'sat') out.push({ kind, z, x, y, d, url: `${TILE_SAT_BASE}/${z}/${y}/${x}?blankTile=false`, alt: `${TILE_SAT_BASE}/${z}/${y}/${x}` });
        else out.push({ kind, z, x, y, d, url: `${TILE_DEM_BASE}/${z}/${x}/${y}.png` });
      }
    }
  };
  add('sat', satMin, satMax); add('dem', demMin, demMax);
  return out.sort((p, q) => p.z - q.z || p.d - q.d);
}
// 항로 따라 — 비행계획 지점을 잇는 선 둘레(반경 nm) 타일. 선 위로 nm 마다 둥근 구역을 겹쳐 놓고 겹치는 타일은 한 번만
function tilesRouteList(pts, nm, opt) {
  const seen = new Set(), out = [];
  const push = L => L.forEach(t => { const k = t.kind + t.z + '/' + t.x + '/' + t.y; if (!seen.has(k)) { seen.add(k); out.push(t); } });
  const P = (pts || []).filter(p => p && Number.isFinite(p.lat) && Number.isFinite(p.lon));
  if (P.length === 1) push(tilesAreaList(P[0].lat, P[0].lon, nm, opt));
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], b = P[i + 1];
    const d = Math.hypot((b.lat - a.lat) * 60, (b.lon - a.lon) * 60 * Math.cos(a.lat * D2R));
    const n = Math.max(1, Math.ceil(d / Math.max(1, nm)));
    for (let j = 0; j <= n; j++) { const f = j / n; push(tilesAreaList(a.lat + (b.lat - a.lat) * f, a.lon + (b.lon - a.lon) * f, nm, opt)); }
  }
  return out.sort((p, q) => p.z - q.z || p.d - q.d);
}
// 자주 쓰는 지역 — 이름 · 가운데 · 반경을 이 기기(localStorage 'tileAreas')에 남겨 두고 다시 받는다(받은 날도 적는다)
function tileAreas() { try { const a = lsJson('tileAreas', []); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function tileAreasSave(a) { lsSetJson('tileAreas', a.slice(0, 20)); }
function tileAreaAdd(name, lat, lon, nm) {
  const a = tileAreas().filter(x => x.name !== name);
  a.unshift({ name: String(name).slice(0, 30), lat: +lat.toFixed(4), lon: +lon.toFixed(4), nm, at: null });
  tileAreasSave(a); return a;
}
function _fplPts() { try { return (S.wps || []).map(w => ({ lat: +w.lat, lon: +w.lon })).filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lon)); } catch (e) { return []; } }
// (인터넷이 끊기고 이어질 때의 알림은 67-offline.js 한 곳 — 단순화 5: 여기 · 53 · 67 이 저마다 띄워 한 번에 셋이 떴다)
// 받기 — 이미 캐시에 있으면 건너뛴다. 위성 사진은 3D(?blankTile=false)와 2D · MFD(꼬리표 없음) 두 이름으로 넣는다
const tilePrep = { busy: false, stop: false, done: 0, have: 0, fail: 0, total: 0 };
async function tilesPrefetch(list, onProgress) {
  if (!('caches' in window)) return { ok: false, why: '이 브라우저는 캐시를 쓸 수 없습니다' };
  if (list.length > TILE_PREP_MAX) return { ok: false, why: `${list.length}장 — 한 번에 ${TILE_PREP_MAX}장까지입니다(반경을 줄이십시오)` };
  const P = tilePrep; Object.assign(P, { busy: true, stop: false, done: 0, have: 0, fail: 0, total: list.length });
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) { _swallow(e); }   // 저장 공간이 모자라도 지워지지 않게 청한다
  const sat = await caches.open(TILE_SAT_CACHE), dem = await caches.open(TILE_DEM_CACHE);
  let i = 0;
  const one = async t => {
    const c = t.kind === 'sat' ? sat : dem;
    try {
      if (await c.match(t.url)) { P.have++; if (t.alt && !(await c.match(t.alt))) { const r0 = await c.match(t.url); if (r0) await c.put(t.alt, r0); } return; }
      const r = await fetch(t.url, { mode: 'cors' });
      if (r.ok) { if (t.alt) await c.put(t.alt, r.clone()); await c.put(t.url, r); }
      else if (r.status !== 404) P.fail++;          // 404 = 그 단계에 사진이 없다(바다 등) — 실패가 아니다
    } catch (e) { P.fail++; }
  };
  await Promise.all(Array.from({ length: TILE_PREP_CONC }, async () => {
    while (i < list.length && !P.stop) { await one(list[i++]); P.done++; if (onProgress) try { onProgress(P); } catch (e) { _swallow(e); } }
  }));
  P.busy = false;
  return { ok: !P.stop, stopped: P.stop, done: P.done, have: P.have, fail: P.fail, total: P.total };
}
async function tileCacheStats() {
  const o = { sat: 0, dem: 0, osm: 0 };
  try {
    if (!('caches' in window)) return o;
    for (const [k, n] of [['sat', TILE_SAT_CACHE], ['dem', TILE_DEM_CACHE], ['osm', 'vfr-tiles']]) if (await caches.has(n)) o[k] = (await (await caches.open(n)).keys()).length;
  } catch (e) { _swallow(e); }
  return o;
}
// 캐시째 지우면(caches.delete) 서비스 워커가 그 캐시를 쓰는 동안(3D 지도가 타일을 받는 중) 끝나지 않고 기다릴 수 있다 —
// 그래서 안의 것을 하나씩 지운다
async function tileCacheClear() {
  try {
    for (const n of [TILE_SAT_CACHE, TILE_DEM_CACHE, 'vfr-tiles']) {
      if (!(await caches.has(n))) continue;
      const c = await caches.open(n), keys = await c.keys();
      for (let i = 0; i < keys.length; i += 50) await Promise.all(keys.slice(i, i + 50).map(k => c.delete(k)));
    }
  } catch (e) { _swallow(e); }
}
// ── 오프라인 지도 정리(효율 15) — 저장한 지역(📍)과 지금 자리 둘레 20NM 밖의 타일만 지운다(지나가며 쌓인 것)
//   타일이 TILE_AUTO_CAP 장을 넘으면 켜고 1분 뒤 저절로 한 번 정리한다(하루 한 번까지 · localStorage 'tileTrimAt').
//   위성 · 지형 · OSM 주소에서 단계/x/y 를 읽어 남길 목록(tilesAreaList)과 맞춘다. 남길 목록의 단계(8~14 · 8~12)보다
//   자세한 타일(15 단계 이상)은 저장 지역 안이어도 지운다 — 미리 받기도 그 단계는 받지 않는다.
const TILE_AUTO_CAP = 15000, TILE_KEEP_HERE_NM = 20;
function _tileKeyOf(url) {
  let m = url.match(/World_Imagery\/MapServer\/tile\/(\d+)\/(\d+)\/(\d+)/); if (m) return `sat${m[1]}/${m[3]}/${m[2]}`;   // 위성은 z/y/x
  m = url.match(/terrarium\/(\d+)\/(\d+)\/(\d+)\.png/); if (m) return `dem${m[1]}/${m[2]}/${m[3]}`;
  m = url.match(/tile\.openstreetmap\.org\/(\d+)\/(\d+)\/(\d+)\.png/); if (m) return `osm${m[1]}/${m[2]}/${m[3]}`;
  return null;
}
function tileKeepSet() {
  const keep = new Set(), add = L => L.forEach(t => { keep.add(t.kind + t.z + '/' + t.x + '/' + t.y); if (t.kind === 'sat') keep.add('osm' + t.z + '/' + t.x + '/' + t.y); });
  for (const a of tileAreas()) add(tilesAreaList(a.lat, a.lon, a.nm));
  try { add(tilesAreaList(S.lat, S.lon, TILE_KEEP_HERE_NM)); } catch (e) { _swallow(e); }
  return keep;
}
async function tileCacheTrim() {
  const o = { removed: 0, kept: 0 };
  if (!('caches' in window)) return o;
  const keep = tileKeepSet();
  for (const n of [TILE_SAT_CACHE, TILE_DEM_CACHE, 'vfr-tiles']) {
    if (!(await caches.has(n))) continue;
    const c = await caches.open(n), keys = await c.keys(), del = [];
    for (const r of keys) { const k = _tileKeyOf(r.url); if (k && !keep.has(k)) del.push(r); else o.kept++; }
    for (let i = 0; i < del.length; i += 50) await Promise.all(del.slice(i, i + 50).map(r => c.delete(r)));
    o.removed += del.length;
  }
  return o;
}
async function tileStorageInfo() {
  const o = await tileCacheStats();
  try { if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); o.usageMB = Math.round((e.usage || 0) / 1048576); o.quotaMB = Math.round((e.quota || 0) / 1048576); } } catch (e) { _swallow(e); }
  return o;
}
setTimeout(async () => {
  try {
    if (!('caches' in window)) return;
    const last = +(lsGet('tileTrimAt', null) || 0); if (Date.now() - last < 86400000) return;
    const o = await tileCacheStats(); if (o.sat + o.dem + o.osm <= TILE_AUTO_CAP) return;
    lsSet('tileTrimAt', String(Date.now()));
    const r = await tileCacheTrim();
    if (r.removed) uiToast(`오프라인 지도 정리 — 저장 지역 밖 타일 ${r.removed}장을 지웠습니다(남김 ${r.kept}장)`);
  } catch (e) { _swallow(e); }
}, 60000);
let _tpSrc = 'here';   // here · fpl · area:<i>
function _tpEst(nm) {
  let L;
  if (_tpSrc === 'fpl') L = tilesRouteList(_fplPts(), Math.min(nm, 10));        // 항로는 양옆 10NM 까지
  else if (_tpSrc.startsWith('area:')) { const A = tileAreas()[+_tpSrc.slice(5)]; L = A ? tilesAreaList(A.lat, A.lon, A.nm) : []; }
  else L = tilesAreaList(S.lat, S.lon, nm);
  return { n: L.length, mb: L.length * TILE_PREP_KB / 1024, list: L };
}
const _tpWin = appModal('tileprep-wrap', {
  cls: 'diag-like', attr: 'tp',
  keep: () => tilePrep.busy,   // 받는 동안은 닫지 않는다(✕ · 배경 · Esc — 멈춤으로 그친다)
  async onClick(k) {
    if (k === 'stop') tilePrep.stop = true;
    else if (k === 'trim') { if (await uiConfirm(`저장한 지역(📍)과 지금 자리 둘레 ${TILE_KEEP_HERE_NM}NM 밖의 지도 타일을 지울까요?`)) { const r = await tileCacheTrim(); uiToast(`정리 — ${r.removed}장 지움 · ${r.kept}장 남김`); _tpRender(); } }
    else if (k === 'clear') { if (await uiConfirm('받아 둔 지도 타일(위성 · 지형 · 지도)을 모두 지울까요?')) { await tileCacheClear(); _tpRender(); } }
    else if (k.startsWith('nm')) { _tpNm = +k.slice(2); _tpRender(); }
    else if (k.startsWith('src:')) { _tpSrc = k.slice(4); _tpRender(); }
    else if (k === 'save') {
      const nm = await uiPrompt('이 지역 이름(예: 제주 기지 · 서귀포 해역)', '');
      if (nm && nm.trim()) { tileAreaAdd(nm.trim(), S.lat, S.lon, _tpNm); _tpSrc = 'area:0'; _tpRender(); }
    }
    else if (k.startsWith('adel:')) { const a = tileAreas(); a.splice(+k.slice(5), 1); tileAreasSave(a); _tpSrc = 'here'; _tpRender(); }
    else if (k === 'go') {
      const est = _tpEst(_tpNm);
      if (est.n > TILE_PREP_MAX) { uiAlert(`${est.n}장 — 한 번에 ${TILE_PREP_MAX}장까지입니다. 반경을 줄이십시오.`); return; }
      _tpRender();
      const r = await tilesPrefetch(est.list, () => _tpProg());
      uiToast(r.stopped ? `멈춤 — ${r.done}/${r.total}장` : r.ok ? `작전 구역 지도 준비 — ${r.total}장(이미 있던 ${r.have} · 못 받은 ${r.fail})` : r.why, r.fail ? 'warn' : '', 4000);
      if (r.ok && _tpSrc.startsWith('area:')) { const a = tileAreas(), A = a[+_tpSrc.slice(5)]; if (A) { A.at = new Date().toISOString().slice(0, 10); tileAreasSave(a); } }
      _tpRender();
    }
  },
  onOpen: () => _tpRender(),
});
function toggleTilePrep() { _tpWin.toggle(); }
let _tpNm = 20;
function _tpProg() {
  const el = document.getElementById('tp-prog'), P = tilePrep; if (!el) return;
  const f = P.total ? P.done / P.total : 0;
  el.innerHTML = `<div class="tp-bar"><i style="width:${(f * 100).toFixed(1)}%"></i></div>${P.done} / ${P.total}장 · 이미 있음 ${P.have} · 실패 ${P.fail}`;
}
function _tpRender() {
  const w = document.getElementById('tileprep-wrap'); if (!w) return;
  const est = _tpEst(_tpNm), P = tilePrep;
  const row = (a, b) => `<div class="set-row"><span>${a}</span><div>${b}</div></div>`;
  const nmBtn = n => `<button class="sim-btn${_tpNm === n ? ' on' : ''}" data-tp="nm${n}" ${P.busy ? 'disabled' : ''}>${n}NM</button>`;
  w.innerHTML = `<div class="set-box diag-box"><div class="set-bar"><b>🗺 작전 구역 지도 미리 받기</b><button class="sim-btn" data-tp="x">✕</button></div>
    ${row('어디를', (() => {
      const dis = P.busy ? 'disabled' : '', b = (v, l) => `<button class="sim-btn${_tpSrc === v ? ' on' : ''}" data-tp="src:${v}" ${dis}>${l}</button>`;
      const fp = _fplPts().length;
      return b('here', `지금 자리 ${S.lat.toFixed(2)}°N ${S.lon.toFixed(2)}°E`) + (fp >= 2 ? b('fpl', `비행계획 항로(${fp}지점 · 양옆 ${Math.min(_tpNm, 10)}NM)`) : '');
    })())}
    ${row('저장한 지역', (() => {
      const A = tileAreas(), dis = P.busy ? 'disabled' : '';
      return (A.length ? A.map((a, i) => `<span class="tp-area"><button class="sim-btn${_tpSrc === 'area:' + i ? ' on' : ''}" data-tp="src:area:${i}" ${dis}>📍 ${escHtml(a.name)} · ${a.nm}NM${a.at ? ' · ' + a.at : ' · 아직 안 받음'}</button><button class="sim-btn" data-tp="adel:${i}" title="목록에서 지우기" ${dis}>✕</button></span>`).join('') : '<span class="tp-none">없음</span>') +
        `<button class="sim-btn" data-tp="save" ${dis}>＋ 지금 자리 · 반경을 저장</button>`;
    })())}
    ${row('반경', [10, 20, 30, 40].map(nmBtn).join(''))}
    ${row('받을 것', `위성 사진 8~14 단계 · 3D 지형 8~12 단계 — ${est.n}장 · 약 ${est.mb.toFixed(0)}MB${est.n > TILE_PREP_MAX ? ` <b style="color:#ff6b6b">(한 번에 ${TILE_PREP_MAX}장까지)</b>` : ''}`)}
    ${row('받아 둔 타일', '<span id="tp-have">세는 중…</span>')}
    <div class="set-row"><span></span><div id="tp-prog">${P.busy ? '' : '인터넷이 될 때(와이파이) 받아 두면, 끊겨도 2D · 3D · MFD 지도가 뜹니다.' + (navigator.onLine === false ? ' <b style="color:#ffb74d">지금 오프라인</b>' : '')}</div></div>
    <div class="set-row"><span></span><div>${P.busy ? '<button class="sim-btn" data-tp="stop">멈춤</button>' : `<button class="sim-btn" data-tp="go" ${est.n > TILE_PREP_MAX ? 'disabled' : ''}>⬇ 받기</button><button class="sim-btn" data-tp="trim" title="저장한 지역 · 지금 자리 둘레 ${TILE_KEEP_HERE_NM}NM 밖의 타일만 지웁니다">정리</button><button class="sim-btn" data-tp="clear">지우기</button>`}</div></div></div>`;
  if (P.busy) _tpProg();
  tileStorageInfo().then(o => { const el = document.getElementById('tp-have'); if (el) el.textContent = `위성 ${o.sat} · 지형 ${o.dem} · 지도(OSM) ${o.osm}장 — 판이 바뀌어도 남습니다${o.quotaMB ? ` · 이 기기 저장 공간 ${o.usageMB}MB 씀(${o.quotaMB}MB 중)` : ''}`; });
}
