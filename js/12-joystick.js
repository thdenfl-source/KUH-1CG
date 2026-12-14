// ─────────────────────────────────────────────────────────────
// 12-joystick.js — 조종 장치(조이스틱 · 게임패드) 연동
//
// 브라우저 Gamepad API 로 물리 버튼을 시뮬레이터 동작에 잇는다.
// 조이스틱마다 버튼 번호가 제각각이라 '기본 배치' 를 고집하지 않는다 —
// 설정 화면에서 동작을 고르고 원하는 버튼을 누르면 그 자리에서 잡힌다.
// (표준 배치[mapping='standard'] 로 올라오는 패드에 한해 첫 연결 때만
//  흔한 배치를 미리 넣어 준다. 사용자가 한 번이라도 바꾸면 그 값을 쓴다.)
//
// 햇(HAT) 스위치는 기종에 따라 버튼으로도, 축으로도 올라온다. 그래서
// 축도 ±방향을 따로 다뤄 버튼과 똑같이 배정할 수 있게 했다.
// 축 중립값은 기종마다 0 이 아닐 수 있어(정지 상태 -1 인 햇 등) 연결
// 시점의 값을 중립으로 잡고 거기서 벗어난 양으로 판정한다.
// ─────────────────────────────────────────────────────────────

// 눌림 판정 문턱 — 아날로그 트리거(버튼 value)와 축에 같이 쓴다
const JOY_ON = 0.6, JOY_OFF = 0.35;   // 히스테리시스(떨림 방지)
const JOY_REPEAT_DELAY = 350, JOY_REPEAT_INT = 80;   // 화면 버튼 홀드와 같은 값

// kind — press: 누를 때 한 번 · hold: 누르는 동안 · repeat: 누른 뒤 연속
// 트림(4방향 트림·햇)은 SIM 모드에서 딸깍 한 번에 뱅크 1° · 피치 0.5°, 누르고
// 있으면 이어서 옮긴다. GSPD 가 걸려 있으면 기준속도를 옮긴다(01-state.js startTrimHold).
// 흰수리 컬렉티브 · 사이클릭 조작(35-kuhgrip.js 가 뒤에 읽혀도 누를 때 찾는다)
function _joyKg(k) { if (typeof kgPress === 'function') kgPress(k); }
function _joyKgOff() { if (typeof _kgHoldStop === 'function') _kgHoldStop(); }
const JOY_ACTIONS = [
  { id: 'sim',    grp: '운항',   label: 'FLY / PAUSE',   kind: 'press',
    run: () => toggleSim() },
  { id: 'ftr',    grp: '운항',   label: 'FORCE TRIM',    kind: 'hold',
    // 누르고 있는 동안 조종간으로 자세를 옮기고, 놓으면 그 자세가 새 트림이다(SIM)
    on: () => forceTrim(), off: () => forceTrimRelease() },
  { id: 'gspd',   grp: '운항',   label: 'G/S · GSPD (지상속도 · 호버)',    kind: 'press',
    run: () => toggleGspd() },
  { id: 'hovpos', grp: '운항',   label: 'HOVER POSITION', kind: 'press',
    run: () => toggleHoverPosition() },
  { id: 'hovpage', grp: '운항', label: 'HOVER PAGE (호버 화면)', kind: 'press',
    run: () => toggleHoverPage() },
  // SIM 1인칭에서 누르고 있는 동안 4방향 햇이 트림 대신 '시선' 이 된다
  { id: 'lookMod', grp: '운항', label: '시야 둘러보기 (누르는 동안 햇 = 시선)', kind: 'hold',
    on: () => simLookHold(true), off: () => simLookHold(false) },
  // 무전 송신 — 누르고 있는 동안(Bell: 오디오 패널 MIC · 흰수리: CDU AUDIO 의 MIC) · 32-callout.js radioPtt
  { id: 'ptt', grp: '운항', label: 'PTT (무전 송신 · 누르는 동안)', kind: 'hold',
    on: () => { if (typeof radioPtt === 'function') radioPtt(true); }, off: () => { if (typeof radioPtt === 'function') radioPtt(false); } },
  // 흰수리 컬렉티브 · 사이클릭(35-kuhgrip.js) — 손을 떼지 않고 조이스틱 단추로
  { id: 'kgCollUp', grp: '컬렉티브 · 사이클릭', label: 'COLL TRIM UP (누르는 동안)', kind: 'hold', on: () => _joyKg('collUp'), off: () => _joyKgOff() },
  { id: 'kgCollDn', grp: '컬렉티브 · 사이클릭', label: 'COLL TRIM DN (누르는 동안)', kind: 'hold', on: () => _joyKg('collDn'), off: () => _joyKgOff() },
  { id: 'kgSrchLt', grp: '컬렉티브 · 사이클릭', label: 'SRCH LT ON/OFF', kind: 'press', run: () => _joyKg('srchLt') },
  { id: 'kgSrchL', grp: '컬렉티브 · 사이클릭', label: 'SRCH CTR ◀ (서치라이트 왼쪽)', kind: 'hold', on: () => _joyKg('srchL'), off: () => _joyKgOff() },
  { id: 'kgSrchR', grp: '컬렉티브 · 사이클릭', label: 'SRCH CTR ▶ (서치라이트 오른쪽)', kind: 'hold', on: () => _joyKg('srchR'), off: () => _joyKgOff() },
  { id: 'kgSrchU', grp: '컬렉티브 · 사이클릭', label: 'SRCH CTR ▲ (서치라이트 위)', kind: 'hold', on: () => _joyKg('srchU'), off: () => _joyKgOff() },
  { id: 'kgSrchD', grp: '컬렉티브 · 사이클릭', label: 'SRCH CTR ▼ (서치라이트 아래)', kind: 'hold', on: () => _joyKg('srchD'), off: () => _joyKgOff() },
  { id: 'kgLdgLt', grp: '컬렉티브 · 사이클릭', label: 'LDG LT ON/OFF', kind: 'press', run: () => _joyKg('ldgOn') },
  { id: 'kgLdgExt', grp: '컬렉티브 · 사이클릭', label: 'LDG LT EXT (누르는 동안 펼침)', kind: 'hold', on: () => _joyKg('ldgExt'), off: () => _joyKgOff() },
  { id: 'kgLdgRet', grp: '컬렉티브 · 사이클릭', label: 'LDG LT RET (누르는 동안 접음)', kind: 'hold', on: () => _joyKg('ldgRet'), off: () => _joyKgOff() },
  // HOCAS(36-kuhsys.js) — MEP CTL(DOI) · DMS · 컬렉티브 CURSOR
  ...[['L', '◀'], ['R', '▶'], ['F', '▲(FWD)'], ['A', '▼(AFT)']].map(([d, t]) => ({ id: 'mep' + d, grp: 'HOCAS', label: `MEP CTL ${t} (DOI 화면 고르기)`, kind: 'press', run: () => { try { hocasMep(d); } catch (e) { _swallow(e); } } })),
  ...[['U', '▲'], ['D', '▼'], ['L', '◀'], ['R', '▶'], ['P', 'PUSH']].map(([d, t]) => ({ id: 'dms' + d, grp: 'HOCAS', label: `DMS ${t}`, kind: 'press', run: () => { try { hocasDms(d, false); } catch (e) { _swallow(e); } } })),
  { id: 'dmsPL', grp: 'HOCAS', label: 'DMS PUSH 길게(세부 메뉴 닫기)', kind: 'press', run: () => { try { hocasDms('P', true); } catch (e) { _swallow(e); } } },
  ...[['X+', 1, 0, '▶'], ['X-', -1, 0, '◀'], ['Y+', 0, -1, '▲'], ['Y-', 0, 1, '▼']].map(([k, dx, dy, t]) => ({ id: 'cur' + k, grp: 'HOCAS', label: `CURSOR ${t} (누르는 동안)`, kind: 'hold',
      on: () => { try { hocasSlewStart(dx, dy); } catch (e) { _swallow(e); } }, off: () => { try { hocasSlewStop(); } catch (e) { _swallow(e); } } })),
  { id: 'curP', grp: 'HOCAS', label: 'CURSOR PUSH (기체 자리로)', kind: 'press', run: () => { try { hocasCursor('push'); } catch (e) { _swallow(e); } } },
  { id: 'curEn', grp: 'HOCAS', label: 'CURSOR ENABLE', kind: 'press', run: () => { try { hocasCursor('en'); } catch (e) { _swallow(e); } } },
  { id: 'curFz', grp: 'HOCAS', label: 'CURSOR ▲ 길게(FREEZE)', kind: 'press', run: () => { try { hocasCursor('freeze'); } catch (e) { _swallow(e); } } },
  { id: 'mepRst', grp: '컬렉티브 · 사이클릭', label: 'MEP/RST (경고 · 주의 승인)', kind: 'press', run: () => { try { casAckAll('MEP'); } catch (e) { _swallow(e); } } },
  { id: 'kgApCut', grp: '컬렉티브 · 사이클릭', label: 'AP FAST CUT OFF', kind: 'press', run: () => _joyKg('apCut') },
  { id: 'kgOei', grp: '컬렉티브 · 사이클릭', label: 'OEI HI ↔ LOW', kind: 'press', run: () => _joyKg('oei') },
  // SIM 에서 1인칭 ↔ 외부 시점(뒤에서 내 헬기를 본다 · 15-heli3d.js)
  { id: 'extView', grp: '운항', label: '외부 시점 (SIM 1인칭 ↔ 3인칭)', kind: 'press',
    run: () => toggleExtView() },

  { id: 'trimF',  grp: '트림',   label: '트림 ▲ (전/증속)', kind: 'hold',
    on: () => startTrimHold('F'), off: () => stopTrimHold() },
  { id: 'trimA',  grp: '트림',   label: '트림 ▼ (후/감속)', kind: 'hold',
    on: () => startTrimHold('A'), off: () => stopTrimHold() },
  { id: 'trimL',  grp: '트림',   label: '트림 ◀ (좌)',     kind: 'hold',
    on: () => startTrimHold('L'), off: () => stopTrimHold() },
  { id: 'trimR',  grp: '트림',   label: '트림 ▶ (우)',     kind: 'hold',
    on: () => startTrimHold('R'), off: () => stopTrimHold() },
  { id: 'pedL',   grp: '트림',   label: '페달 ◀ (좌)',     kind: 'repeat',
    run: () => applyDelta('yaw', -1) },
  { id: 'pedR',   grp: '트림',   label: '페달 ▶ (우)',     kind: 'repeat',
    run: () => applyDelta('yaw', 1) },

  { id: 'hdgDn',  grp: 'FCP',    label: 'HDG −',  kind: 'repeat', run: () => applyDelta('hdg', -1) },
  { id: 'hdgUp',  grp: 'FCP',    label: 'HDG +',  kind: 'repeat', run: () => applyDelta('hdg', 1) },
  { id: 'spdDn',  grp: 'FCP',    label: 'IAS −',  kind: 'repeat', run: () => applyDelta('spd', -1) },
  { id: 'spdUp',  grp: 'FCP',    label: 'IAS +',  kind: 'repeat', run: () => applyDelta('spd', 1) },
  { id: 'altDn',  grp: 'FCP',    label: 'ALT −',  kind: 'repeat', run: () => applyDelta('alt', -100) },
  { id: 'altUp',  grp: 'FCP',    label: 'ALT +',  kind: 'repeat', run: () => applyDelta('alt', 100) },
  { id: 'crhtDn', grp: 'FCP',    label: 'CRHT −', kind: 'repeat', run: () => applyDelta('crht', -10) },
  { id: 'crhtUp', grp: 'FCP',    label: 'CRHT +', kind: 'repeat', run: () => applyDelta('crht', 10) },
  { id: 'vsDn',   grp: 'FCP',    label: 'VS −',   kind: 'repeat', run: () => applyDelta('vs', -100) },
  { id: 'vsUp',   grp: 'FCP',    label: 'VS +',   kind: 'repeat', run: () => applyDelta('vs', 100) },
  { id: 'crsDn',  grp: 'FCP',    label: 'CRS −',  kind: 'repeat', run: () => applyDelta('crs', -1) },
  { id: 'crsUp',  grp: 'FCP',    label: 'CRS +',  kind: 'repeat', run: () => applyDelta('crs', 1) },

  // 상위모드(NAV·HDG·ALT·CRHT·G/S 강하선·IAS·GSPD)를 한꺼번에 푼다 — B1 이 기본이다
  { id: 'apOff',   grp: 'AFCS',  label: '상위모드 모두 해제', kind: 'press', run: () => afcsReleaseAll() },
  { id: 'center',  grp: '운항',  label: '조종간 중립 맞추기 (손을 뗀 자리를 가운데로)', kind: 'press', run: () => joyRecenter() },
  { id: 'altHold', grp: 'AFCS',  label: 'ALT 유지',  kind: 'press', run: () => toggleAltHold() },
  { id: 'crht',    grp: 'AFCS',  label: 'CRHT 유지', kind: 'press', run: () => toggleCrht() },
  { id: 'navap',   grp: 'AFCS',  label: 'NAV (AP)',  kind: 'press', run: () => toggleNavAp() },
  { id: 'susp',    grp: 'AFCS',  label: 'SUSP',      kind: 'press', run: () => toggleSusp() },
  { id: 'obs',     grp: 'AFCS',  label: 'OBS',       kind: 'press', run: () => toggleObs() },

  { id: 'follow',  grp: '지도',  label: '지도 추종',   kind: 'press', run: () => toggleFollow() },
  { id: 'orient',  grp: '지도',  label: 'HDG↑ / N↑',  kind: 'press', run: () => toggleMapOrient() },
  { id: 'zoomIn',  grp: '지도',  label: '확대',       kind: 'repeat', run: () => joyZoom(1) },
  { id: 'zoomOut', grp: '지도',  label: '축소',       kind: 'repeat', run: () => joyZoom(-1) },

  // 지도 포인터 · 비행계획(KUH-1CG FLM 7.16 — HOTAS 커서 · CDU 왼쪽 노브와 같은 포인터 · 55b-fplx.js) — 기본 배정 없음(🎮 · ⌨ 에서 고른다)
  { id: 'ptr',     grp: '지도 포인터 · FPL', label: '포인터 켜기/끄기',           kind: 'press',  run: () => knobPtrToggle() },
  { id: 'ptrU',    grp: '지도 포인터 · FPL', label: '포인터 ▲',                 kind: 'repeat', run: () => fpxPtrSlew(0, -1) },
  { id: 'ptrD',    grp: '지도 포인터 · FPL', label: '포인터 ▼',                 kind: 'repeat', run: () => fpxPtrSlew(0, 1) },
  { id: 'ptrL',    grp: '지도 포인터 · FPL', label: '포인터 ◀',                 kind: 'repeat', run: () => fpxPtrSlew(-1, 0) },
  { id: 'ptrR',    grp: '지도 포인터 · FPL', label: '포인터 ▶',                 kind: 'repeat', run: () => fpxPtrSlew(1, 0) },
  { id: 'ptrMk',   grp: '지도 포인터 · FPL', label: '포인터 자리에 사용자 지점(Create WPT)', kind: 'press', run: () => fpxUsrCreate() },
  { id: 'ptrIns',  grp: '지도 포인터 · FPL', label: '포인터 지점을 비행계획에(Insert in FPL)', kind: 'press', run: () => fpxUsrInsert(false) },
  { id: 'ptrSar',  grp: '지도 포인터 · FPL', label: '포인터 지점을 SAR 기준점으로(Set SAR Ref)', kind: 'press', run: () => fpxUsrInsert(true) },
  { id: 'ptrDto',  grp: '지도 포인터 · FPL', label: '포인터 지점으로 D→',         kind: 'press',  run: () => fpxPtrDirect() },
  { id: 'vsd',     grp: '지도 포인터 · FPL', label: 'VSD 켜기/끄기',              kind: 'press',  run: () => toggleTcut() },
  { id: 'vsdMode', grp: '지도 포인터 · FPL', label: 'VSD 모드(AUTO · FPL · TRK)', kind: 'press',  run: () => vsdModeCycle() },
];
const JOY_ACT_BY_ID = {};
JOY_ACTIONS.forEach(a => { JOY_ACT_BY_ID[a.id] = a; });

// ── 8방향 햇(HAT) 축 풀이 ──
// 축 하나에 여덟 방향이 실려 오는 기종(대개 축 9)의 표준 배열이다.
//   -1=▲ · -5/7=▲▶ · -3/7=▶ · -1/7=▼▶ · 1/7=▼ · 3/7=◀▼ · 5/7=◀ · 1=◀▲
// 즉 (v+1)×3.5 가 0…7 의 방향 번호가 된다. 쉬는 자리는 1 밖(3.2857 등)이다.
// 대각은 이웃한 두 방향을 함께 누른 것으로 다룬다 — 네 방향만 배정해 두면
// 대각에서 자연스럽게 두 동작이 함께 걸린다(실물 햇과 같은 느낌).
const JOY_HAT_DIRS = ['N', 'E', 'S', 'W'];
const JOY_HAT_LBL  = { N: '▲', E: '▶', S: '▼', W: '◀' };
const JOY_HAT_MAP  = [['N'], ['N', 'E'], ['E'], ['E', 'S'], ['S'], ['S', 'W'], ['W'], ['W', 'N']];
// ── 햇으로 볼지 말지 ──
// 8방향 햇은 '정해진 값만' 낸다(±1/7 · ±3/7 · ±5/7 · ±1, 쉬는 자리는 1 밖).
// 반면 아날로그 축은 그 사이를 연속으로 지나간다. 그래서 '격자값이 한 번
// 나왔다' 만으로는 갈라낼 수 없다 — 사이클릭을 천천히 움직이면 1/7 을 그냥
// 스쳐 지나가고, 그러면 조종간이 햇으로 잘못 잡혀 아예 듣지 않게 된다.
// 그래서 격자에서 벗어난 값이 한 번이라도 나오면 그 축은 영영 햇이 아니다.
const JOY_HAT_ODD = [1 / 7, 3 / 7, 5 / 7];
const JOY_LATTICE = [0, 1 / 7, 3 / 7, 5 / 7, 1];   // 0 은 '쉬는 자리' 로 허용
const JOY_LAT_TOL = 0.012;
function joyLatticeHit(v) {
  const a = Math.abs(v);
  let best = Infinity;
  JOY_LATTICE.forEach(k => { best = Math.min(best, Math.abs(a - k)); });
  return best;
}
function joyIsHatValue(v) {
  if (!Number.isFinite(v)) return false;
  return Math.abs(v) > 1.05;                       // 쉬는 자리가 범위 밖(3.2857 등)
}
function joyIsOddValue(v) {
  const a = Math.abs(v);
  return JOY_HAT_ODD.some(k => Math.abs(a - k) < JOY_LAT_TOL);
}
function joyHatDirs(v) {
  if (!Number.isFinite(v) || Math.abs(v) > 1.05) return [];
  const i = Math.round((v + 1) * 3.5);
  if (i < 0 || i > 7) return [];
  // 격자에서 많이 벗어난 값(아날로그 축)은 방향으로 보지 않는다
  if (Math.abs(v - (i / 3.5 - 1)) > 0.08) return [];
  return JOY_HAT_MAP[i];
}

function joyZoom(d) {
  try { if (typeof leafMap !== 'undefined' && leafMap) leafMap.setZoom(leafMap.getZoom() + d); }
  catch (e) { _swallow(e); }
}

// 표준 배치 패드용 첫 배정(사용자가 바꾸면 저장값이 이긴다)
const JOY_STD_BINDS = {
  b0: 'ftr',  b1: 'apOff', b2: 'altHold', b3: 'navap', b8: 'gspd',
  b4: 'crsDn', b5: 'crsUp', b6: 'spdDn', b7: 'spdUp',
  b9: 'sim',
  b12: 'trimF', b13: 'trimA', b14: 'trimL', b15: 'trimR',
};

let joyOn = true;
joyOn = lsGet('joyOn', null) !== '0';
let joyBinds = {};
try { joyBinds = lsJson('joyBinds', null) || {}; } catch (e) { joyBinds = {}; }
// 예전 'G/S'(ILS 강하선) 동작은 없앴다 — 강하선은 이제 스스로 잡는다.
// 조종사가 그 칸에 기대한 것은 지상속도(G/S = GSPD)이므로 그 배정을 GSPD 로 옮긴다.
try {
  let moved = false;
  for (const c in joyBinds) if (joyBinds[c] === 'gs') { joyBinds[c] = 'gspd'; moved = true; }
  if (moved) lsSetJson('joyBinds', joyBinds);
} catch (e) { _swallow(e); }
let joyBindsSaved = false;
joyBindsSaved = lsGet('joyBinds', null) !== null;
// '시야 둘러보기' 는 B0 이 기본이다. 한 번만 잡아 두고(그 뒤로 사용자가 바꾸면
// 그 값이 이긴다), 이미 배정해 쓰던 장치라면 지금 바로 B0 에 옮겨 둔다.
// 처음 쓰는 장치는 연결 후 첫 폴링에서 B0 이 비어 있을 때 잡는다(표준 패드의
// 기본 배치를 먼저 깔아야 하므로).
const _joyHadSaved = joyBindsSaved;   // 이번에 켜기 전부터 배정을 쓰던 장치인가
let joyLookDefaultDone = false;
joyLookDefaultDone = lsGet('joyLookB0', null) !== null;
function joyLookDefault(force) {
  if (joyLookDefaultDone) return;
  const has = Object.keys(joyBinds).some(c => joyBinds[c] === 'lookMod');
  if (!has && (force || !joyBinds.b0)) { joyBinds.b0 = 'lookMod'; joySave(); }
  joyLookDefaultDone = true;
  lsSet('joyLookB0', '1');
}

// '상위모드 모두 해제' 는 B1 이다. 한 번만 잡아 둔다(그 뒤로 사용자가 바꾸면 그 값이 이긴다).
// 이미 쓰던 배정에서 B1 에 있던 동작이 다른 버튼에 없으면 빈 버튼(B8·B10·B11)으로 옮겨
// 잃지 않게 한다(표준 패드의 B1 은 종전에 GSPD 였다).
let joyApOffDone = false;
joyApOffDone = lsGet('joyApOffB1', null) !== null;
function joyApOffDefault() {
  if (joyApOffDone) return;
  joyApOffDone = true;
  lsSet('joyApOffB1', '1');
  if (Object.keys(joyBinds).some(c => joyBinds[c] === 'apOff')) return;   // 이미 어딘가에 있다
  const old = joyBinds.b1;
  joyBinds.b1 = 'apOff';
  if (old && !Object.keys(joyBinds).some(c => joyBinds[c] === old)) {
    const free = ['b8', 'b10', 'b11'].find(c => !joyBinds[c]);
    if (free) joyBinds[free] = old;
  }
  joySave();
}

// 배정 초기화 — 비우지 않고 기본 배치로 되돌린다. 표준 배치 패드면 흔한 배치를 깔고,
// 어떤 장치든 B0 = 시야 둘러보기 · B1 = 상위모드 모두 해제 를 다시 잡는다(초기화 뒤 둘러보기가
// 사라지던 문제 — 기본 B0 은 처음 한 번만 잡게 되어 있어 비운 뒤로는 돌아오지 않았다).
function joyDefaultBinds() {
  let std = false;
  try { std = joyPads().some(p => p && p.mapping === 'standard'); } catch (e) { _swallow(e); }
  const b = std ? Object.assign({}, JOY_STD_BINDS) : {};
  const put = (code, act) => {
    const old = b[code];
    for (const c in b) if (b[c] === act) delete b[c];
    b[code] = act;
    if (old && old !== act && !Object.keys(b).some(c => b[c] === old)) {
      const free = ['b8', 'b10', 'b11'].find(c => !b[c]);
      if (free) b[free] = old;
    }
  };
  put('b0', 'lookMod');
  put('b1', 'apOff');
  return b;
}
function joyResetToDefault() {
  joyReleaseAll();
  joyBinds = joyDefaultBinds();
  joySave();
  joyLookDefaultDone = true; joyApOffDone = true;
  lsSet('joyLookB0', '1'); lsSet('joyApOffB1', '1');
  try { if (typeof simLookHold === 'function') simLookHold(false); } catch (e) { _swallow(e); }
}

// ══ 여러 장치를 함께 ══
// 사이클릭 · 컬렉티브 · 페달처럼 다른 장치를 여럿 꽂아 함께 쓴다. 모든 장치를 한꺼번에 읽는다.
//   입력 이름(code)은 장치 이름표를 앞에 붙여 'J1a2b3:b4' 처럼 가른다. 배정은
//     · 장치가 하나일 때 잡은 것('b4')  — 어느 장치든 그 번호면 듣는다(종전과 같다)
//     · 둘 이상일 때 잡은 것('J…:b4')    — 그 장치에서만 듣는다
//   축 배정도 장치를 기억한다(joyAxes[역할].dev). 장치를 적지 않은 축은 지금 쓰는 장치(joyActiveIdx)를 본다.
//   장치마다 켜고 끌 수 있다(조종장치 › 버튼 · 축 배정 › 연결된 장치).
function _joyHash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36).slice(0, 6); }
let _joyPadList = [];
// 장치 이름표 — 이름이 같으면(같은 기종 두 대) 순서로 가른다
function joyDevKey(p) {
  if (!p) return '';
  const id = p.id || ('#' + p.index);
  const same = _joyPadList.filter(q => (q.id || ('#' + q.index)) === id).sort((a, b) => a.index - b.index);
  const n = same.findIndex(q => q.index === p.index);
  return 'J' + _joyHash(id) + (n > 0 ? '-' + (n + 1) : '');
}
function _joyCodeDev(code) { const i = code.indexOf(':'); return i > 0 ? code.slice(0, i) : ''; }
function _joyCodeRaw(code) { const i = code.indexOf(':'); return i > 0 ? code.slice(i + 1) : code; }
// 그 입력에 배정한 동작 — 그 장치 것이 먼저, 없으면 장치를 가리지 않는 배정
function _joyActOf(code) { return JOY_ACT_BY_ID[joyBinds[code] || joyBinds[_joyCodeRaw(code)]]; }
// 장치 이름 기억(설정 화면에 이름으로 보이게)
let joyDevNames = {};
try { joyDevNames = lsJson('joyDevNames', {}) || {}; } catch (e) { joyDevNames = {}; }
function _joyNoteDev(p) {
  const k = joyDevKey(p), n = p.id || ('#' + p.index);
  if (joyDevNames[k] !== n) { joyDevNames[k] = n; lsSetJson('joyDevNames', joyDevNames); }
}
function joyDevName(k) { return (joyDevNames[k] || k).replace(/\s*\(.*?Vendor.*?\)\s*/i, ' ').trim(); }
function joyDevShort(k) { const n = joyDevName(k); return n.length > 18 ? n.slice(0, 17) + '…' : n; }
// 장치 켜고 끄기
let joyDevOff = {};
try { joyDevOff = lsJson('joyDevOff', {}) || {}; } catch (e) { joyDevOff = {}; }
function joyDevIsOff(p) { return !!joyDevOff[joyDevKey(p)]; }
function joyDevToggle(k) {
  if (joyDevOff[k]) delete joyDevOff[k]; else joyDevOff[k] = true;
  lsSetJson('joyDevOff', joyDevOff);
  Object.keys(_joyDown).forEach(c => { if (_joyCodeDev(c) === k) _joyEdge(c, false, performance.now()); });
}
// 잡을 때 — 장치가 둘 이상이면 그 장치 것으로 적는다
function _joyCapCode(code) { return _joyPadList.filter(q => !joyDevIsOff(q)).length > 1 ? code : _joyCodeRaw(code); }
// 지금 연결된 장치(설정 화면)
function joyDevList() { return _joyPadList.map(q => ({ key: joyDevKey(q), id: q.id || ('#' + q.index), index: q.index, off: joyDevIsOff(q), act: joyPadActive(q), axes: (q.axes || []).length, btns: (q.buttons || []).length })); }

let joyPadName = '';          // 연결된 장치 이름(설정 화면 표시용)
let joyActiveIdx = -1;        // 지금 쓰고 있는 패드 번호(여러 대가 올라올 때)
let joyLastCode = '';         // 마지막으로 눌린 입력(설정 화면 표시용)
let joyCapture = null;        // 배정 대기 중인 동작 id
const _joyDown = {};          // code → { since, next }
const _joyNeutral = {};       // padIndex → 축 중립값 배열
const _joyHat = {};           // padIndex → { 축번호: true } 햇으로 판정된 축
const _joyNoHat = {};         // padIndex → { 축번호: true } 햇이 아님이 드러난 축
const _joyOdd = {};           // padIndex → { 축번호: {7배값: true} } 본 격자값들
// SIM 조종간으로 배정해 둔 축인가 — 그런 축은 햇으로 보지 않는다
function _joyAxUsed(i, p) {
  try {
    const k = p ? joyDevKey(p) : '';
    return Object.keys(joyAxes).some(r => { const a = joyAxes[r]; if (!a || a.i !== i) return false; if (!p) return true; if (a.dev) return a.dev === k; const q = _joyAxPad(a); return !!q && q.index === p.index; });
  } catch (e) { return false; }
}
let _joyOn = false;   // 읽기 박자가 돌고 있는가(joyStart)

function joySave() { if (lsSetJson('joyBinds', joyBinds)) joyBindsSaved = true; }
function joyBindOf(actId) {
  for (const c in joyBinds) if (joyBinds[c] === actId) return c;
  return '';
}
function joyCodeLabel(code) {
  if (!code) return '';
  const dev = _joyCodeDev(code);
  if (dev) return `${joyDevShort(dev)} · ${joyCodeLabel(_joyCodeRaw(code))}`;
  if (code[0] === 'b') return `버튼 ${code.slice(1)}`;
  if (code[0] === 'h') {
    const d = code.replace(/^h\d+/, '');
    return `햇 ${code.slice(1, code.length - d.length)} ${JOY_HAT_LBL[d] || d}`;
  }
  return `축 ${code.slice(1, -1)} ${code.slice(-1)}`;
}
// 한 동작에는 입력 하나 — 같은 입력이 두 동작을 겸하지 않게 정리한다
function joySetBind(code, actId) {
  const old = joyBindOf(actId);
  if (old) delete joyBinds[old];
  if (code) joyBinds[code] = actId;
  joySave();
}
function joyClearBind(actId) {
  const c = joyBindOf(actId);
  if (c) { delete joyBinds[c]; joySave(); }
}
// 버튼 값(0…1) — 리눅스 등 몇몇 브라우저 · 장치는 눌린 버튼을 pressed=true 로만 알리고 value 를 0 으로 둔다
//   (입력 진단에는 눌린 것으로 보이는데 배정 · 동작은 안 되던 까닭). 아날로그 버튼(트리거)은 value 그대로.
function joyBtnVal(b) {
  if (b == null) return 0;
  if (typeof b !== 'object') return +b || 0;
  const v = Number(b.value);
  if (b.pressed && !(v > 0)) return 1;
  return Number.isFinite(v) ? v : (b.pressed ? 1 : 0);
}
// 배정 대기 — 조종 장치 기능이 꺼져 있으면 켠다(배정하려는 것이 곧 쓰려는 것이다 · 꺼져 있으면 아무 입력도 안 듣는다)
function joyBeginCapture(actId) {
  joyCapture = actId; joyLastCode = '';
  for (const k in _joyCapPrev) delete _joyCapPrev[k];
  if (!joyOn) { toggleJoy(); uiToast('조종 장치 기능을 켰습니다', '', 2000); }
}
function joyCancelCapture() { joyCapture = null; }
// 배정 대기 중 — '꺼짐' 장치의 버튼도 본다. 새로 누른 버튼(뗀 것을 본 뒤 누름)이 있으면 그 장치를 켜고 그 버튼으로 잡는다
//   (같은 조이스틱이 두 대로 올라오는 리눅스 등에서 진짜 장치를 꺼 두면 입력 진단에는 보이는데 잡히지 않았다)
const _joyCapPrev = {};
function _joyCapOffScan(pads, now) {
  for (const p of pads) {
    if (!joyCapture) return;
    if (!joyDevIsOff(p)) continue;
    const k = joyDevKey(p), pre = k + ':';
    (p.buttons || []).forEach((b, i) => {
      if (!joyCapture) return;
      const code = pre + 'b' + i, was = _joyCapPrev[code], v = joyBtnVal(b);
      const on = was ? v > JOY_OFF : v >= JOY_ON;
      _joyCapPrev[code] = on;
      if (on && was === false) {
        joyDevToggle(k);
        _joyPadList = pads;
        uiToast(`${joyDevShort(k)} — 꺼져 있던 장치를 켰습니다`, '', 2500);
        _joyEdge(code, true, now);
      }
    });
  }
}
function toggleJoy() {
  joyOn = !joyOn;
  lsSet('joyOn', joyOn ? '1' : '0');
  if (!joyOn) joyReleaseAll();
}

// 연결이 끊기거나 기능을 끌 때 — 누르고 있던 동작을 반드시 놓는다
function joyReleaseAll() {
  Object.keys(_joyDown).forEach(code => {
    const a = _joyActOf(code);
    if (a && a.kind === 'hold' && a.off) { try { a.off(); } catch (e) { _swallow(e); } }
    delete _joyDown[code];
  });
}

function joyPads() {
  try {
    // 구형 사파리는 webkit 접두사만 있다
    const fn = navigator.getGamepads || navigator.webkitGetGamepads;
    if (!fn) return [];
    const g = fn.call(navigator);
    const list = Array.prototype.slice.call(g || []).filter(Boolean);
    // WebHID 로 직접 연 장치도 같은 패드로 취급한다(13-joyhid.js)
    // 패널을 새 창으로 띄워 그쪽에 포커스가 있으면 본 창에 패드가 안 올라오는 브라우저가 있다(00-popout.js)
    if (!list.length && typeof popoutGamepads === 'function') { try { list.push(...popoutGamepads()); } catch (e) { _swallow(e); } }
    try { const h = (typeof joyHidPad === 'function') ? joyHidPad() : null; if (h) list.push(h); }
    catch (e) { _swallow(e); }
    return list;
  } catch (e) { return []; }
}
function joyApiSupported() {
  return !!(navigator.getGamepads || navigator.webkitGetGamepads);
}
// 브라우저가 장치를 못 보여 주는 흔한 사정을 한 줄로 알려 준다.
// (연결은 됐는데 아무 반응이 없을 때 어디를 봐야 하는지가 늘 문제다)
function joyWhyNoPad() {
  if (!joyApiSupported()) return 'API_NONE';
  if (!window.isSecureContext) return 'INSECURE';
  if (!document.hasFocus()) return 'BLUR';
  return 'NO_INPUT';
}
// 그 패드에서 지금 무언가 움직이고 있는가(장치 고르기·진단에 쓴다)
function joyPadActive(p) {
  const neu = _joyNeutral[p.index] || [];
  const btn = (p.buttons || []).some(b => {
    const v = joyBtnVal(b);
    return v >= JOY_ON;
  });
  if (btn) return true;
  return (p.axes || []).some((v, i) => {
    if (!Number.isFinite(v)) return false;
    const hat = (_joyHat[p.index] || {})[i];
    if (hat) return joyHatDirs(v).length > 0;
    return Math.abs(v - (Number.isFinite(neu[i]) ? neu[i] : 0)) >= JOY_ON;
  });
}

// 한 입력의 눌림/뗌을 처리한다. 배정 대기 중이면 동작 대신 배정으로 간다.
function _joyEdge(code, pressed, now) {
  const wasDown = !!_joyDown[code];
  if (pressed && !wasDown) {
    joyLastCode = code;
    if (joyCapture) { joySetBind(_joyCapCode(code), joyCapture); joyCapture = null; _joyDown[code] = { since: now, next: Infinity }; return; }
    const a = _joyActOf(code);
    _joyDown[code] = { since: now, next: now + JOY_REPEAT_DELAY };
    if (!a) return;
    try {
      if (a.kind === 'hold') a.on();
      else a.run();
    } catch (e) { _swallow(e); }
  } else if (!pressed && wasDown) {
    delete _joyDown[code];
    const a = _joyActOf(code);
    if (a && a.kind === 'hold' && a.off) { try { a.off(); } catch (e) { _swallow(e); } }
  } else if (pressed && wasDown) {
    const a = _joyActOf(code);
    if (!a || a.kind !== 'repeat') return;
    const st = _joyDown[code];
    if (now >= st.next) { st.next = now + JOY_REPEAT_INT; try { a.run(); } catch (e) { _swallow(e); } }
  }
}

// ── 글쇠로 부르는 동작 — 글쇠 배정은 ⌨ 단축키(76-keys.js) 한 곳(단순화 7 · 안드로이드에서 키로 올라오는 버튼도) ──
// keyRemap 표의 '글쇠 → joy:<동작>' 을 00-ui.js 가 다른 처리보다 먼저 받아 여기로 보낸다(그 글쇠의 다른 처리는 받지 않는다).
//   hold — 누르는 동안 · repeat — JOY_REPEAT_DELAY 뒤 이어서(글쇠 자동 반복은 쓰지 않는다)
const _joyKeyHeld = {};   // 동작 id → 놓는 함수
keyRemap.act = (id, e) => {
  const a = JOY_ACT_BY_ID[id], h = _joyKeyHeld[id]; if (!a) return;
  try {
    if (e.type === 'keyup') { if (h) { delete _joyKeyHeld[id]; h(); } return; }
    if (h || e.repeat || window.gateLocked) return;
    if (!joyOn && !kbdShortcuts) return;   // 조종 장치 · 키보드 단축키를 모두 끄면 글쇠 동작도 쉰다(예전 조이스틱 화면 글쇠는 조종 장치를 켤 때만 들었다)
    if (a.kind === 'hold') { a.on(); _joyKeyHeld[id] = () => a.off(); return; }
    a.run();
    if (a.kind === 'repeat') { const go = repeatTimer(); go(() => { try { a.run(); } catch (er) { _swallow(er); } }, JOY_REPEAT_INT, JOY_REPEAT_DELAY - JOY_REPEAT_INT); _joyKeyHeld[id] = go.stop; }
  } catch (er) { _swallow(er); }
};
// 창을 떠나면 keyup 이 오지 않는다 — 누르고 있던 동작을 놓는다
window.addEventListener('blur', () => Object.keys(_joyKeyHeld).forEach(id => keyRemap.act(id, { type: 'keyup' })));
// 예전 조이스틱 화면의 글쇠 배정('k<글쇠>')을 ⌨ 표로 한 번 옮긴다(⌨ 에서 이미 바꾼 글쇠면 그쪽이 이긴다 — 예전에도 그랬다)
(function joyKeyMigrate() {
  const ks = Object.keys(joyBinds).filter(c => c[0] === 'k'); if (!ks.length) return;
  const M = Object.assign({}, keyRemap.map);
  ks.forEach(c => { const p = c.slice(1); if (!M[p] && JOY_ACT_BY_ID[joyBinds[c]]) M[p] = 'joy:' + joyBinds[c]; delete joyBinds[c]; });
  keyRemapSet(M); if (Object.keys(keyRemap.map).length) lsSetJson('keyRemap', keyRemap.map); joySave();
})();
// 배정 대기 중에 글쇠를 누르면 — 글쇠는 ⌨ 단축키에서 배정한다고 알린다
appKeyOn('down', e => { if (joyCapture && !e.repeat && !appKeyTyping(e)) uiToast('글쇠(키보드 · 키로 올라오는 버튼)는 ⌨ 단축키 바꾸기에서 배정합니다', '', 2500); });

// ══ 아날로그 축 배정(SIM 모드 조종간) ══
// 버튼과 달리 '얼마나 밀었는가' 가 그대로 쓰인다. 기종마다 축 번호가 달라
// 설정 화면에서 해당 축을 한 번 움직여 잡는다. 중립은 연결 시점 값을 쓴다.
const JOY_AX_ROLES = [
  { id: 'roll',  label: '사이클릭 좌우 (롤)' },
  { id: 'pitch', label: '사이클릭 전후 (피치)' },
  { id: 'yaw',   label: '페달 (요)' },
  { id: 'coll',  label: '컬렉티브 (상승·강하)' },
];
const JOY_AX_DEAD = 0.08;          // 중립 근처 떨림 무시
let joyAxes = {};
try { joyAxes = lsJson('joyAxes', null) || {}; } catch (e) { joyAxes = {}; }
let joyAxSaved = false;
joyAxSaved = lsGet('joyAxes', null) !== null;
// 흔한 조종간 배치 — 축 0 좌우(롤) · 1 전후(피치) · 2 스로틀(컬렉티브) · 5 비틀기(요).
// 아직 아무것도 배정하지 않은 장치에만 한 번 넣어 준다(바꾸면 그 값이 이긴다).
// 피치와 컬렉티브는 반전이 기본이다 — 조종간을 앞으로 밀면 축 값이 늘어나는
// 기종이 흔한데, 그건 '기수 내림' 이 아니라 반대로 읽힌다. 스로틀도 아래로
// 내릴수록 값이 커지는 배선이 많다.
const JOY_AX_DEFAULT = { roll: 0, pitch: 1, coll: 2, yaw: 5 };
const JOY_AX_DEF_INV = { pitch: true, coll: true };
function joyAxApplyDefault(p, neu, dev) {
  if (joyAxSaved || Object.keys(joyAxes).length) return;
  const n = (p.axes || []).length;
  if (n <= Math.max.apply(null, Object.values(JOY_AX_DEFAULT))) return;
  Object.keys(JOY_AX_DEFAULT).forEach(k => {
    const i = JOY_AX_DEFAULT[k];
    // 스로틀은 보통 아래에 세워 둔 채 꽂는다 — 그러면 '레버식' 으로 본다
    const rest = Number.isFinite(neu[i]) ? neu[i] : 0;
    joyAxes[k] = { i, inv: !!JOY_AX_DEF_INV[k],
                   abs: (k === 'coll') && Math.abs(rest) > 0.5 };
    if (dev) joyAxes[k].dev = dev;
  });
  joyAxSave();
}
let joyAxCapture = null;           // 축 배정 대기 중인 역할 id

function joyAxSave() { if (lsSetJson('joyAxes', joyAxes)) joyAxSaved = true; }
function joyAxBeginCapture(role) { joyAxCapture = role; }
function joyAxCancelCapture() { joyAxCapture = null; }
function joyAxClear(role) { delete joyAxes[role]; joyAxSave(); }
function joyAxInvert(role) {
  const a = joyAxes[role];
  if (!a) return;
  a.inv = !a.inv; joyAxSave();
}
function joyAxLabel(role) {
  const a = joyAxes[role];
  if (!a) return '없음';
  return `${a.dev ? joyDevShort(a.dev) + ' · ' : ''}축 ${a.i}${a.inv ? ' · 반전' : ''}${a.abs ? ' · 레버식' : ` · 데드존 ${Math.round(joyAxDz(a) * 100)}% · 곡선 ${joyAxEx(a).toFixed(1)}`}`;
}
// 그 축을 읽을 장치 — 적어 둔 장치(꺼져 있거나 빠졌으면 없음) · 적지 않았으면 지금 쓰는 장치
//   장치를 적지 않은 축(장치 하나로 쓰던 배정)은 그때 쓰던 장치(joyMainDev)를 계속 본다 —
//   페달 같은 다른 장치를 더 꽂아도 사이클릭 축이 그쪽으로 옮겨 가지 않게
let joyMainDev = '';
joyMainDev = lsGet('joyMainDev', null) || '';
function _joyAxPad(a, pads) {
  pads = pads || joyPads();
  if (!pads.length) return null;
  if (a && a.dev) { const p = pads.find(q => joyDevKey(q) === a.dev); return p && !joyDevIsOff(p) ? p : null; }
  if (joyMainDev && pads.length > 1) { const m = pads.find(q => joyDevKey(q) === joyMainDev && !joyDevIsOff(q)); if (m) return m; }
  return pads.find(q => q.index === joyActiveIdx) || pads[0];
}
// 지금 쓰고 있는 패드에서 그 역할의 값(-1…1)을 읽는다. 배정이 없으면 0.
function joyAxVal(role) {
  const a = joyAxes[role];
  if (!a || !joyOn) return 0;
  const p = _joyAxPad(a);
  if (!p) return 0;
  const v = (p.axes || [])[a.i];
  if (!Number.isFinite(v)) return 0;
  const neu = (_joyNeutral[p.index] || [])[a.i];
  let d = v - (Number.isFinite(neu) ? neu : 0);
  if (a.inv) d = -d;
  return joyAxCurve(a, d);
}
// ── 축마다 데드존 · 감도 곡선(설정 › 조종장치 › SIM 모드 조종간) ──
//   dz — 가운데 문턱(0 ~ 30%, 기본 8%) · 그 안은 0, 밖은 남은 구간을 -1…1 로 편다(문턱에서 값이 튀지 않게)
//   ex — 곡선(0 = 곧게 ~ 1 = 가운데 둔하게): 나감 = (1−ex)·k + ex·k³ — 가운데 근처를 무디게 해 호버를 곱게, 끝은 그대로 100%
const JOY_DZ_MAX = 0.3, JOY_DZ_STEP = 0.02, JOY_EX_STEP = 0.1;
function joyAxDz(a) { return a && Number.isFinite(a.dz) ? a.dz : JOY_AX_DEAD; }
function joyAxEx(a) { return a && Number.isFinite(a.ex) ? a.ex : 0; }
function joyAxCurve(a, d) {
  const dz = joyAxDz(a), ex = joyAxEx(a);
  if (!(Math.abs(d) > dz)) return 0;
  const k = Math.min(1, (Math.abs(d) - dz) / (1 - dz));
  return clamp(Math.sign(d) * ((1 - ex) * k + ex * k * k * k), -1, 1);
}
// 그 축의 들어온 값(가운데를 뺀 · 반전한 -1…1) — 설정 화면 곡선 그림의 점
function joyAxIn(role) {
  const a = joyAxes[role]; if (!a || !joyOn) return 0;
  const p = _joyAxPad(a); if (!p) return 0;
  const v = (p.axes || [])[a.i]; if (!Number.isFinite(v)) return 0;
  const neu = (_joyNeutral[p.index] || [])[a.i];
  const d = v - (Number.isFinite(neu) ? neu : 0);
  return clamp(a.inv ? -d : d, -1, 1);
}
// 한 칸 바꾸기 — k: 'dz' | 'ex' · dir: +1 / -1 (설정 화면 − + 단추)
function joyAxTune(role, k, dir) {
  const a = joyAxes[role]; if (!a) return;
  if (k === 'dz') a.dz = Math.round(clamp(joyAxDz(a) + dir * JOY_DZ_STEP, 0, JOY_DZ_MAX) * 100) / 100;
  else if (k === 'ex') a.ex = Math.round(clamp(joyAxEx(a) + dir * JOY_EX_STEP, 0, 1) * 10) / 10;
  joyAxSave();
}
function joyAxTuneReset(role) { const a = joyAxes[role]; if (!a) return; delete a.dz; delete a.ex; joyAxSave(); }
// 곡선 그림(SVG path · 64×40) — 가로 들어온 값 · 세로 나간 값
function joyAxCurvePath(role) {
  const a = joyAxes[role], pts = [];
  for (let i = 0; i <= 40; i++) { const x = -1 + i / 20, y = joyAxCurve(a, x); pts.push(`${(32 + x * 30).toFixed(1)},${(20 - y * 18).toFixed(1)}`); }
  return 'M' + pts.join('L');
}
// ── 조종간 중립 다시 잡기 ──
// 손을 뗀 지금 자리를 가운데로 삼는다(설정 화면 버튼 · 배정할 수 있는 동작 '조종간 중립 맞추기').
function joyRecenter() {
  const pads = joyPads();
  if (!pads.length) { uiToast('조종 장치가 없습니다', 'err', 2000); return false; }
  pads.forEach(p => { _joyNeutral[p.index] = Array.prototype.slice.call(p.axes || []); joyNeutralSave(p); });   // 연결된 장치 모두
  uiToast('조종간 중립을 지금 자리로 맞췄습니다(이 장치에 저장)', '', 2000);
  return true;
}
// ── 맞춘 가운데를 기기에 저장 ── 장치 이름마다 따로 둔다. 다음에 열어도(장치를 다시 꽂아도) 처음 읽은 값 대신 이것을 쓴다.
const JOY_NEU_KEY = 'joyNeutral';
function _joyNeuStore() { try { return lsJson(JOY_NEU_KEY, {}) || {}; } catch (e) { return {}; } }
function joyNeutralSave(p) {
  if (!p || !p.id) return;
  const st = _joyNeuStore();
  st[p.id] = Array.prototype.slice.call(_joyNeutral[p.index] || p.axes || []).map(v => +(+v).toFixed(4));
  lsSetJson(JOY_NEU_KEY, st);
}
// DEFAULT — 저장해 둔 가운데를 지우고, 장치가 처음 읽은(손을 뗀 지금) 자리를 가운데로 쓴다
function joyNeutralDefault() {
  const pads = joyPads();
  const p = pads[0];
  const st = _joyNeuStore();
  pads.forEach(q => { if (q.id) delete st[q.id]; _joyNeutral[q.index] = Array.prototype.slice.call(q.axes || []); });
  lsSetJson(JOY_NEU_KEY, st);
  uiToast(p ? '저장한 가운데를 지웠습니다(기본값 — 지금 자리를 가운데로)' : '조종 장치가 없습니다', p ? '' : 'err', 2000);
  return !!p;
}
// 저장해 둔 가운데(축 수가 같을 때만) — 없으면 null
function joyNeutralSaved(p) {
  if (!p || !p.id) return null;
  const v = _joyNeuStore()[p.id];
  return (Array.isArray(v) && v.length === (p.axes || []).length && v.every(Number.isFinite)) ? v.slice() : null;
}
// SIM 을 켤 때 — 사이클릭·페달(가운데로 돌아오는 축)의 가운데를 지금 자리로 다시 잡는다.
// 크롬은 조종 장치를 한 번 움직여야 보여 주므로, 처음 잡은 가운데가 그때 밀려 있던 자리일 수 있다
// (손을 떼도 조종간이 한쪽으로 밀린 것으로 읽힌다). SIM 버튼을 누르는 순간에는 대개 손이 떨어져 있다.
function joyRecenterCyclic() {
  const pads = joyPads();
  if (!pads.length) return;
  for (const role of ['roll', 'pitch', 'yaw']) {
    const a = joyAxes[role];
    if (!a || a.abs) continue;
    const p = _joyAxPad(a, pads);                // 그 축의 장치
    if (!p || joyNeutralSaved(p)) continue;      // 조종사가 CTR 로 맞춰 저장한 가운데가 있으면 그것을 믿는다
    const neu = _joyNeutral[p.index] || (_joyNeutral[p.index] = Array.prototype.slice.call(p.axes || []));
    const v = (p.axes || [])[a.i];
    if (Number.isFinite(v)) neu[a.i] = v;
  }
}
// (가운데를 저절로 맞추던 것은 뺐다 — 스프링이 없는 조종간은 일부러 민 자리에 그대로 서 있을 수 있어 조종 입력을
//  지워 버릴 위험이 있다. 작은 어긋남은 데드존(JOY_AX_DEAD)이 흡수하고, 큰 어긋남은 SIM 을 켤 때·CTR 로 맞춘다)
// 레버식(절대값) 축 — 중립을 빼지 않고 자리 그대로 -1…1 로 읽는다.
// 스로틀·컬렉티브처럼 민 자리에 서 있는 레버에 쓴다.
function joyAxRaw(role) {
  const a = joyAxes[role];
  if (!a || !joyOn) return -1;
  const p = _joyAxPad(a);
  if (!p) return -1;
  const v = (p.axes || [])[a.i];
  if (!Number.isFinite(v)) return -1;
  return clamp(a.inv ? -v : v, -1, 1);
}
function joyAxToggleAbs(role) {
  const a = joyAxes[role];
  if (!a) return;
  a.abs = !a.abs; joyAxSave();
}

// 폴링 중 축 배정 — 가장 크게 움직인 축을 그 역할로 잡는다
function _joyAxCaptureStep(pads) {
  let best = -1, bestD = 0.45, p = null, neu = null;      // 이만큼은 움직여야 '고른 것' 으로 본다
  pads.forEach(q => {
    const nq = _joyNeutral[q.index] || [];
    (q.axes || []).forEach((v, i) => {
      if (!Number.isFinite(v)) return;
      if ((_joyHat[q.index] || {})[i]) return;        // 햇은 조종간이 아니다
      const d = Math.abs(v - (Number.isFinite(nq[i]) ? nq[i] : 0));
      if (d > bestD) { bestD = d; best = i; p = q; neu = nq; }
    });
  });
  if (best < 0) return;
  const v = p.axes[best] - (Number.isFinite(neu[best]) ? neu[best] : 0);
  // 민 방향이 '+' 가 되도록 맞춰 둔다(밀었더니 반대로 가는 일이 없게)
  const inv = v < 0;
  // 쉬는 자리가 가운데가 아니면 '세워 두는 레버'(스로틀·컬렉티브)로 본다 —
  // 그런 축은 자리 자체가 값이므로 중립을 빼지 않고 그대로 쓴다.
  const rest = Number.isFinite(neu[best]) ? neu[best] : 0;
  const abs = (joyAxCapture === 'coll') && Math.abs(rest) > 0.5;
  joyAxes[joyAxCapture] = { i: best, inv, abs };
  if (pads.length > 1) joyAxes[joyAxCapture].dev = joyDevKey(p);   // 장치가 여럿이면 그 장치의 축으로
  joyAxSave();
  joyAxCapture = null;
}

// 한 프레임분 폴링. 테스트에서 직접 부를 수 있게 시각을 인자로 받는다.
function joyPoll(now) {
  // 시작 잠금(00-lock.js)이 걸려 있는 동안에는 조이스틱이 앱을 움직이지 않는다
  if (window.gateLocked) return;
  const pads = joyPads();
  _joyPadList = pads;
  if (!pads.length) { joyPadName = ''; joyActiveIdx = -1; joyReleaseAll(); return; }
  // 축 중립은 패드마다 따로
  pads.forEach(q => {
    if (!_joyNeutral[q.index]) _joyNeutral[q.index] = joyNeutralSaved(q) || Array.prototype.slice.call(q.axes || []);   // CTR 로 맞춰 저장해 둔 가운데가 있으면 그것
    _joyNoteDev(q);
  });
  const use = pads.filter(q => !joyDevIsOff(q));
  // ── '지금 쓰는 장치' — 장치를 적지 않은 축(종전 배정)과 이름 표시에 쓴다 ──
  // 조종 장치 하나가 여러 대로 올라오는 기종(껍데기 장치)이 있어 '지금 움직이는' 쪽으로 옮겨 붙는다.
  const pool = use.length ? use : pads;
  let sel = pool.find(q => q.index === joyActiveIdx) || null;
  const live = pool.find(q => joyPadActive(q));
  if (live && (!sel || (live.index !== sel.index && !joyPadActive(sel)))) sel = live;
  if (!sel) sel = pool[0];
  joyActiveIdx = sel.index;
  joyPadName = sel.id || '조종 장치';
  if (use.length === 1) { const k = joyDevKey(use[0]); if (k !== joyMainDev) { joyMainDev = k; lsSet('joyMainDev', k); } }
  // 빠졌거나 끈 장치에서 눌려 있던 입력은 놓는다
  const keys = new Set(use.map(q => joyDevKey(q)));
  Object.keys(_joyDown).forEach(c => { const k = _joyCodeDev(c); if (k && !keys.has(k)) _joyEdge(c, false, now); });
  if (!joyOn) return;
  if (joyAxCapture) _joyAxCaptureStep(use);
  use.forEach(p => _joyPollPad(p, now));
  if (joyCapture && use.length < pads.length) _joyCapOffScan(pads, now);
  const pd = use.find(q => (q.axes || []).length > 5) || use[0];
  if (pd) joyAxApplyDefault(pd, _joyNeutral[pd.index], use.length > 1 ? joyDevKey(pd) : '');
  if (!joyLookDefaultDone) joyLookDefault(_joyHadSaved);
  if (!joyApOffDone) joyApOffDefault();
}
// 장치 하나의 버튼 · 축 · 햇
function _joyPollPad(p, now) {
  const neu = _joyNeutral[p.index], pre = joyDevKey(p) + ':';
  (p.buttons || []).forEach((b, i) => {
    const v = joyBtnVal(b);
    const code = pre + 'b' + i;
    const on = _joyDown[code] ? (v > JOY_OFF) : (v >= JOY_ON);
    _joyEdge(code, on, now);
  });
  const hat = _joyHat[p.index] || (_joyHat[p.index] = {});
  const no  = _joyNoHat[p.index] || (_joyNoHat[p.index] = {});
  const odd = _joyOdd[p.index] || (_joyOdd[p.index] = {});
  (p.axes || []).forEach((v, i) => {
    if (!Number.isFinite(v)) return;
    // ── 8방향 햇이 축 하나로 올라오는 기종 ──
    //   ① 1 밖의 값이 오면 그 자리에서 햇이다(그런 값은 햇만 낸다).
    //   ② 격자(0·±1/7·±3/7·±5/7·±1) 밖의 값이 한 번이라도 오면 영영 아니다.
    //   ③ 격자만 지키면서 ±1/7·±3/7·±5/7 이 나오면 햇이다.
    // SIM 조종간으로 배정한 축은 아예 보지 않는다.
    const wasHat = hat[i];
    if (_joyAxUsed(i, p)) { no[i] = true; }
    else if (!hat[i] && !no[i]) {
      if (joyIsHatValue(v)) hat[i] = true;                   // ① 1 밖 — 확정
      else if (joyLatticeHit(v) > JOY_LAT_TOL) no[i] = true; // ② 격자 밖 — 영영 아님
      else if (joyIsOddValue(v)) {                           // ③ 햇에서만 나오는 값
        (odd[i] || (odd[i] = {}))[Math.round(Math.abs(v) * 7)] = true;
        hat[i] = true;
      }
    }
    if (hat[i] && !wasHat) {
      _joyEdge(pre + 'a' + i + '+', false, now);
      _joyEdge(pre + 'a' + i + '-', false, now);
    }
    if (hat[i]) {
      const dirs = joyHatDirs(v);
      JOY_HAT_DIRS.forEach(d => _joyEdge(pre + 'h' + i + d, dirs.indexOf(d) >= 0, now));
      return;
    }
    const d = v - (Number.isFinite(neu[i]) ? neu[i] : 0);
    ['+', '-'].forEach(sgn => {
      const code = pre + 'a' + i + sgn;
      const m = sgn === '+' ? d : -d;
      const on = _joyDown[code] ? (m > JOY_OFF) : (m >= JOY_ON);
      _joyEdge(code, on, now);
    });
  });
}

// ── 입력 진단 ──
// "왜 이 버튼이 안 잡히지" 를 눈으로 확인하려고 둔다. 지금 연결된 장치의
// 버튼/축 원값을 그대로 보여 주므로, 배정이 안 되는 입력이 무엇으로
// 올라오는지(어느 축에 어떤 값으로) 바로 알 수 있다.
function joyMonitor() {
  const pads = joyPads();
  if (!pads.length) {
    return { none: true, why: joyWhyNoPad(),
             api: joyApiSupported(), secure: !!window.isSecureContext, focus: document.hasFocus() };
  }
  const p = pads.find(q => q.index === joyActiveIdx) || pads[0];
  const hat = _joyHat[p.index] || {};
  const btns = [];
  (p.buttons || []).forEach((b, i) => {
    const v = joyBtnVal(b);
    if (v > 0.2) btns.push({ i, v });
  });
  const axes = (p.axes || []).map((v, i) => ({ i, v, hat: !!hat[i] }));
  const one = q => { const h = _joyHat[q.index] || {}, bs = [];
    (q.buttons || []).forEach((b, i) => { const v = joyBtnVal(b); if (v > 0.2) bs.push({ i, v }); });
    return { index: q.index, id: q.id || '', key: joyDevKey(q), off: joyDevIsOff(q), act: joyPadActive(q), btns: bs, axes: (q.axes || []).map((v, i) => ({ i, v, hat: !!h[i] })) }; };
  return { id: p.id || '', mapping: p.mapping || '', btns, axes, index: p.index,
           pads: pads.map(one) };
}

// 한 그림 박자로 읽는다(00-sched frameOn · 단순화 23) — 본 창이 새 창에 가려져도 새 창 박자로 돈다(00-popout frameKick)
function joyStart() { if (_joyOn) return; _joyOn = true; frameOn('joy', () => joyPoll(performance.now())); }

window.addEventListener('gamepadconnected', e => {
  try {
    const p = e.gamepad;
    delete _joyNeutral[p.index];
    delete _joyHat[p.index];
    delete _joyNoHat[p.index];
    delete _joyOdd[p.index];
    // 표준 배치 패드이고 사용자가 아직 손대지 않았으면 흔한 배치를 넣어 준다
    if (!joyBindsSaved && p.mapping === 'standard') { joyBinds = Object.assign({}, JOY_STD_BINDS); joySave(); }
  } catch (err) { _swallow(err); }
  joyStart();
});
window.addEventListener('gamepaddisconnected', () => { joyReleaseAll(); });
// 이미 붙어 있는 장치도 있으므로(연결 이벤트는 첫 입력 뒤에 오는 브라우저가 있다)
// 처음부터 폴링을 돌린다 — 장치가 없으면 아무 일도 하지 않는다.
joyStart();
window.addEventListener('blur', joyReleaseAll);
