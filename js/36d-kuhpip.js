// 36d-kuhpip.js — 흰수리(KUH-1CG) 감지데이터 시현장치 PIP(Parameter Indicator Panel — 상태감시장치 HUMS 의 조종석 접속 장치)
//   계통설명교범 SDS 45-11-04 · 지원장비교범 SE-00-26 · 항공기정비교범 AMM 45-11-01-721/724 의 화면 · 버튼 조작을 따른다.
//   앞면(사진): 왼쪽 사각 키 11개(4줄 3열) — EVN BRT DIM / CLR (빈칸) ENT / PAGE UP ▲ PAGE DN / ◀ ▼ ▶ · 오른쪽 5줄 16글자 LED 화면 · 양옆 체결구.
//   색(사용자 요청): 판 · 키는 다른 계기처럼 어두운 회색 · 화면 글자는 밝은 레몬색 필라멘트.
//   화면: 전원(DC) → SBIT → HUMS SYSTEM VALID · > MAIN MENU → ENT → 주메뉴 6(USAGE · MAINT · MAN VIB │ ALERTS · STATUS · EPAC).
//   키: ▲▼◀▶ 커서(입력 중이면 ◀▶ 자릿수 · ▼ 0→9 · A→Z · ▲ 거꾸로) · ENT 고름 · 하위 메뉴 · 입력 확정 · CLR 위 메뉴 · 입력 취소 · 시험 끝 ·
//       PAGE UP/DN 앞뒤 쪽 · BRT/DIM 화면 밝기 · EVN 이벤트 저장(EVENT MARKED · 강평 기록).
//   메뉴 트리(교육 가이드 · SDS 45-11-01/02 · SE-00-26): USAGE(ENGINE 1-2~2-2 · AIRCRAFT 1-5~5-5) · MAINT(DOC DATA · DPD · DTD LOAD · OFP IDs · BIT) ·
//   MAN VIB(RTB · SHAFT · ENG1/2 · ACC — START ACQ → ON CONDITION · ACQUIRING DATA → 35초 → ACQ COMPLETE → DATA) · ALERTS(CAUTION · EXCEEDANCE) · STATUS · EPAC.
//   자료(DAPU)는 시뮬레이터가 이 비행에서 센 값 — 작동 시간 · 시동 · 이착륙 · 초과사항. 진동값은 지어낸 값이고 LIMIT 은 교범에 수치가 없어 '---'.
//   36c-kuhpanel.js 가 칸을 두고 그릴 때 _kpPip · 누를 때 kpPipHit → kpPipKey 를 부른다.
const PIP_W = 16, PIP_H = 5;
const KP_PIP_COL = '#fff36b';                                     // 글자 — 밝은 레몬(검사가 읽는다)
const KP_PIP_KEYS = [                                             // [키, 열, 줄, 글자]
  ['evn', 0, 0, 'EVN'], ['brt', 1, 0, 'BRT'], ['dim', 2, 0, 'DIM'],
  ['clr', 0, 1, 'CLR'], ['ent', 2, 1, 'ENT'],
  ['pgup', 0, 2, 'PAGE|UP'], ['up', 1, 2, '▲'], ['pgdn', 2, 2, 'PAGE|DN'],
  ['lt', 0, 3, '◀'], ['dn', 1, 3, '▼'], ['rt', 2, 3, '▶']];
const KP_PIP_KEY = { x0: 15, y0: 5, dx: 14.5, dy: 14.2, w: 13, h: 12.5 };
const KP_PIP_SCR = { x: 62, y: 5, w: 90, h: 56 };
const PIP_KEY_NAME = { evn: 'EVENT', brt: 'BRIGHT', dim: 'DIM', ent: 'ENTER', pgup: 'PAGE UP', pgdn: 'PAGE DN', up: 'UP', dn: 'DOWN', lt: 'LEFT', rt: 'RIGHT' };
const PIP_CH_TAIL = '_0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ', PIP_CH_NUM = '0123456789';   // ▼ 0→9 · A→Z(호기번호는 맨 앞 '_' 빈칸)
const pip = {
  on: false, sbitT: 0,                                            // 전원 · SBIT 시작 시각(ms)
  stack: [], cur: { id: 'home', sel: 0, pg: 0, arg: null },       // 화면 · 커서 · 쪽 · 화면 인자
  bri: 1, msg: null, msgT: 0,                                     // 밝기 · 잠깐 덮는 글(EVENT MARKED 등)
  edit: null,                                                     // DOC DATA 입력 { f, buf, pos }
  tail: '________', clkOff: 0,                                    // 호기번호(오른쪽 맞춤 · 왼쪽 빈칸 '_') · 날짜 · 시각 고친 만큼(ms)
  dtd: true, faults: [], sess: [false, false, false, false, false],   // DTD 카드 · 구성품 결함 · 받을 세션(최근 5)
  run: null,                                                      // 진행 중 — INIT IBIT · DTD 받기(실시간) · MAN VIB 획득(시뮬 시간 35초)
  pipT: null, pipKey: '',                                         // INIT PIP IBIT 시작 · 마지막에 누른 키
  acq: {},                                                        // MAN VIB 획득 결과 { 이름: { v: [값], t } }
  epac: { 1: null, 2: null },                                     // EPAC — CDU System Tests Engine n 이 끝난 결과 { etf, t }
  use: { op: [0, 0], st: [0, 0], oei: [0, 0], run: [false, false], to: 0, ldg: 0, gag: 0, flt: 0, fltOn: false,
    rotN: 0, rotS: 0, rotOn: false, rotT: 0, rbN: 0, rbArm: false, gndS: 0, sortS: 0, sortOn: false, hookS: 0,
    air: false, airT: 0, gndT: 0, airAt: null, gndAt: null, landed: false, lastTo: null, lastLdg: null },
  exc: [], cau: [], _x: {}, _xt: {}, _prev: null, _hdg: null, yawR: 0, _st: {},
};
const _pipNow = () => new Date(Date.now() + pip.clkOff);
const _p2 = n => String(n).padStart(2, '0');
const _pipHms = d => d ? `${_p2(d.getHours())}:${_p2(d.getMinutes())}:${_p2(d.getSeconds())}` : '--:--:--';
const _pipMdy = d => d ? `${_p2(d.getMonth() + 1)}/${_p2(d.getDate())}/${d.getFullYear()}` : '--/--/----';
const _pipHrs = s => (s / 3600).toFixed(2);                       // 누적 시간 — x.xx 십진수(1.0 = 60분 · 0.1 = 6분 · 0.01 = 36초)
const _pipLR = (a, b, w = PIP_W) => { a = String(a); b = String(b); return (a + ' '.repeat(Math.max(1, w - a.length - b.length)) + b).slice(0, w); };   // 메뉴 줄(커서 한 칸)은 w 15
const _pipC = t => { t = String(t).slice(0, PIP_W); return ' '.repeat(Math.floor((PIP_W - t.length) / 2)) + t; };
const _pipHead = (t, lbl) => !lbl ? t : _pipLR(t.length + 1 + lbl.length > PIP_W ? t.slice(0, PIP_W - 1 - lbl.length) : t, lbl);   // 제목 + 오른쪽 위 쪽 번호(1-2)
function _pipWrap(s) {                                            // 16글자 줄로 — 낱말을 자르지 않는다
  const out = ['']; String(s).split(' ').forEach(w => { const l = out[out.length - 1]; if (!l) out[out.length - 1] = w; else if (l.length + 1 + w.length <= PIP_W) out[out.length - 1] = l + ' ' + w; else out.push(w); });
  return out;
}
function _pipPowered() { try { return !!elecState().dc; } catch (e) { return true; } }
function _pipGnd() { try { if (typeof _simOnGnd !== 'undefined') return !!_simOnGnd; } catch (e) { _swallow(e); } return (S.spd || 0) < 3 && radarAltFt() < 5; }
function _pipEng() { try { return engParams(); } catch (e) { return { e1: { tq: 0, ng: 0, tgt: 0, np: 0 }, e2: { tq: 0, ng: 0, tgt: 0, np: 0 }, nr: 0 }; } }
function _pipEis() { try { return eisData(); } catch (e) { return null; } }
function _pipState() { return pip.faults.length ? pip.faults[0] + ' FAIL' : pip.dtd ? 'SYSTEM VALID' : 'DTD NOT PRESENT'; }
function _pipRb() { return kuhCasFltOn('RTR BRK ON'); }

// ── DOC DATA 고칠 칸 — 글자 수 · 글자 모음 · 읽기 · 저장(잘못 넣으면 INVALID ENTRY) ──
const _pipEdF = {
  tail: { n: 8, ch: PIP_CH_TAIL, get: () => pip.tail, put: b => { if (!/^_*[0-9A-Z]*$/.test(b)) return false; pip.tail = b; return true; } },   // 오른쪽 맞춤 — 빈칸은 왼쪽에만
  time: { n: 6, ch: PIP_CH_NUM, get: () => { const d = _pipNow(); return _p2(d.getHours()) + _p2(d.getMinutes()) + _p2(d.getSeconds()); },
    put: b => { const h = +b.slice(0, 2), m = +b.slice(2, 4), s = +b.slice(4); if (h > 23 || m > 59 || s > 59) return false; const d = _pipNow(); d.setHours(h, m, s); pip.clkOff = d - Date.now(); return true; } },
  month: { n: 2, ch: PIP_CH_NUM, get: () => _p2(_pipNow().getMonth() + 1), put: b => { const v = +b; if (v < 1 || v > 12) return false; const d = _pipNow(); d.setMonth(v - 1); pip.clkOff = d - Date.now(); return true; } },
  day: { n: 2, ch: PIP_CH_NUM, get: () => _p2(_pipNow().getDate()), put: b => { const v = +b; if (v < 1 || v > 31) return false; const d = _pipNow(); d.setDate(v); pip.clkOff = d - Date.now(); return true; } },
  year: { n: 4, ch: PIP_CH_NUM, get: () => String(_pipNow().getFullYear()), put: b => { const v = +b; if (v < 2000) return false; const d = _pipNow(); d.setFullYear(v); pip.clkOff = d - Date.now(); return true; } },
};
const _pipEdLbl = { tail: 'TAIL#', time: 'TIME', month: 'MONTH', day: 'DAY', year: 'YEAR' };
function _pipEdVal(f) { const e = pip.edit; return e && e.f === f ? e.buf : _pipEdF[f].get(); }
function _pipEdShow(f) { const v = _pipEdVal(f); return f === 'time' ? `${v.slice(0, 2)}:${v.slice(2, 4)}:${v.slice(4)}` : v; }

// ── DPD(DIR PARM) — 이름과 값이 한 줄에 들면 한 줄 · 아니면 두 줄(이름 / 오른쪽 값) · 4줄씩 쪽 ──
function _pipParm(list) {
  const pg = [[]];
  list.forEach(([n, v]) => { v = String(v); const ln = n.length + 1 + v.length <= PIP_W ? [_pipLR(n, v)] : [n, _pipLR('', v)];
    if (pg[pg.length - 1].length + ln.length > 4) pg.push([]); pg[pg.length - 1].push(...ln); });
  return pg;
}
const _pipF = (v, d = 0) => (Number(v) || 0).toFixed(d);
const _pipTF = b => b ? 'TRUE' : 'FALSE';
const _pipChip = b => b ? 'DETECTION' : 'NON DETECTION';           // 칩 — 28V 감지 · Open 없음
// 조종간 위치(%) — HOCAS(조이스틱 · 화면 STICK) 자리 그대로(03-pfd.js hocasAxes — CDU HOCAS 쪽 · PFD HOCAS 창과 같은 값)
//   컬렉티브 맨 아래 0 … 맨 위 100 · 사이클릭 좌우(오른쪽 +) · 전후(당김 +) · 페달(오른쪽 +)은 가운데 50
//   (예전에는 자세 · 회전익 특성 값으로 어림해 조이스틱을 움직여도 0 · 50 · 50 · 50 에 머물렀다)
function _pipSnsr() {
  let ax = null; try { ax = hocasAxes(); } catch (e) { _swallow(e); }
  const p = v => clamp(50 + (Number(v) || 0) * 50, 0, 100);
  const c = ax && ax.coll && Number.isFinite(ax.coll.frac) ? clamp(ax.coll.frac * 100, 0, 100) : 0;
  return [['COLL_STK_POS', _pipF(c)], ['CYC_LAT_POS', _pipF(p(ax && ax.roll))], ['CYC_LONG_POS', _pipF(p(-((ax && ax.pitch) || 0)))], ['PEDAL_POS', _pipF(p(ax && ax.yaw))]];
}
function _pipEngParm() {
  const P = _pipEng(), D = _pipEis(), u = pip.use; let oat = 15; try { oat = _sysOatC(); } catch (e) { _swallow(e); }
  let apuF = false; try { apuF = kuhCasFltOn('APU FAIL'); } catch (e) { _swallow(e); }
  const fire = z => { try { return !!fireSys.on[z]; } catch (e) { return false; } };
  const out = [['APU_FAIL', apuF ? 'ON' : 'OFF'], ['APU_FIRE_WRN', _pipTF(fire('apu'))]];
  [1, 2].forEach(n => {
    const E = P['e' + n], i = n - 1, k = `EG${n}_`, run = E.ng > 50;
    const lim = FADEC.tgtLim, eop = D ? D.eop[i] : 0, eot = D ? D.eot[i] : 30;
    out.push([k + 'FF_ABP', _pipTF(kuhCasFltOn(`${n} ENG F/FLT`))], [k + 'OF_ABP', 'FALSE'], [k + 'FIRE_WRN', _pipTF(fire('e' + n))],
      [k + 'HCH_OP', u.st[i]], [k + 'HCLCF_L1', u.st[i]], [k + 'HCLCF_L2', 0], [k + 'HCTTI', Math.round(u.op[i] / 60)],
      [k + 'NG_MUX', _pipF(E.ng, 1)], [k + 'NP', _pipF(E.np, 1)], [k + 'OP', _pipF(eop)], [k + 'OP_HIGH', _pipTF(eop > 200)], [k + 'OP_LOW', _pipTF(run && eop < 20)],
      [k + 'OT', _pipF(eot)], [k + 'OT_HIGH', _pipTF(eot > 150)], [k + 'T1_RSNSD', _pipF(oat)], [k + 'T45', _pipF(E.tgt)], [k + 'T45_MG', _pipF(run ? lim - E.tgt : 0)],
      [k + 'TQ', _pipF(E.tq, 1)], [k + 'WF', _pipF(D ? D.ff[i] : 0)], [k + 'PCHK_IN', _pipTF(!!(sysTst.run && sysTst.run['Engine ' + n]))]);
  });
  return out;
}
function _pipXmsn() {
  const P = _pipEng(), rot = P.nr > 40, D = _pipEis(), f = t => kuhCasFltOn(t);
  return [['IGB_CHIP', _pipChip(f('CHIP DETECT IGB B'))], ['IGB_OIL_TEMP', rot ? 68 : 30], ['TGB_CHIP', _pipChip(f('CHIP DETECT TGB B'))], ['TGB_OIL_TEMP', rot ? 72 : 30],
    ['MGB1_CHIP', _pipChip(f('CHIP DETECT MGB M'))], ['MGB2_CHIP', _pipChip(f('CHIP DETECT MGB B'))], ['MGB_OIL_TEMP', D ? D.mgb[0] : 30], ['MGB_OIL_PRES', D ? D.mgb[1] : 0],
    ['RTR_BRK_TEMP', _pipRb() ? 180 : 30], ['RTR_BRK', _pipRb() ? 'ON' : 'OFF']];
}
function _pipAcPrm() {
  let oat = 15, ra = 0, dc = true, apu = false; const D = _pipEis(), gnd = _pipGnd();
  try { oat = _sysOatC(); } catch (e) { _swallow(e); }
  try { ra = radarAltFt(); } catch (e) { _swallow(e); }
  try { dc = !!elecState().dc; } catch (e) { _swallow(e); }
  try { apu = apuRunning(); } catch (e) { _swallow(e); }
  const fp = D ? D.fp : [0, 0], h = D ? D.hyd : [0, 0], q = fuel, d = _pipNow(), wow = gnd ? 'ON-GROUND' : 'FLIGHT';
  return [['ALT_RATE', _pipF(S.vs)], ['BARO_ALT', _pipF(S.alt)], ['RADAR_ALTI', _pipF(ra)], ['RALT_HGH_LMT', _pipTF(ra > 2500)], ['RALT_LOW_LMT', _pipTF(ra < 50)],
    ['ROLL_ANGLE', _pipF(S.bnk, 1)], ['SEL_HDG_REF', _pipF(selHdg)], ['STAT_AIR_TMP', _pipF(oat)], ['WIND_SPD', _pipF(windSpd)], ['YAW_RATE', _pipF(pip.yawR, 1)],
    ['GND_SPD', _pipF((S.spd || 0) * 0.5144, 1)], ['DAPUPWR', dc ? '28.0' : '0.0'], ['APU_ON', apu ? 'ON' : 'OFF'], ['ENT_AC_WGT', '-----'],
    ['FUEL_PRES_LH', _pipF(fp[0])], ['FUEL_PRES_RH', _pipF(fp[1])], ['FUEL_PR_LOW1', _pipTF(kuhCasFltOn('1 ENG FUEL P'))], ['FUEL_PR_LOW2', _pipTF(kuhCasFltOn('2 ENG FUEL P'))],
    ['FUEL_QTY_AFT', _pipF(q.aft)], ['FUEL_QTY_FT1', _pipF(fuelInd('ft1'))], ['FUEL_QTY_FT2', _pipF(fuelInd('ft2'))], ['FUEL_QTY_FT5', _pipF(q.f5)], ['FUEL_QTY_FWD', _pipF(q.fwd)], ['FUEL_QTY_TOT', _pipF(fuelTotal())],
    ['HYD1_PRES', _pipF(h[0])], ['HYD2_PRES', _pipF(h[1])], ['GPS_LAT', _pipF(S.lat, 4)], ['GPS_LONG', _pipF(S.lon, 4)], ['UTC_HR_MIN', `${_p2(d.getUTCHours())}${_p2(d.getUTCMinutes())}`],
    ['HOOK_STATUS', 'OPEN'], ['HOOK_WEIGHT', 0], ['WOW_LH', wow], ['WOW_RH', wow]];
}

// ── MAN VIB — 획득 조건 · 결과(가속도계 이름은 교범에 있는 것만 붙인다) ──
const PIP_ACC_NAME = { 1: 'PORT INP', 2: 'STBD INP', 8: 'OIL PLUG', 9: 'OIL FAN', 16: 'IGB', 17: 'TRGB', 23: 'TAIL RAD', 24: 'TAIL AXL' };
const PIP_RTB = ['GROUND', 'HOVER', 'SLOW', 'NORMAL'];
const PIP_ACQ_HINT = { 'RTB HOVER': ['0-5KT', '30-80FT AGL'], 'RTB SLOW': ['IAS 90+/-10KT', 'ALT 1000-3000FT'], 'RTB NORMAL': ['IAS 130+/-10KT', 'ALT 1000-3000FT'], 'SHAFT SURVEY': ['NR 100%', ''] };
const PIP_ACQ_SEC = 35;                                           // 조건을 이만큼(시뮬 초) 지켜야 ACQ COMPLETE
function _pipAcqHint(name) { return PIP_ACQ_HINT[name] || ['ON GROUND', 'NR 100%']; }
function _pipAcqOk(name) {
  const P = _pipEng(), gnd = _pipGnd(), v = S.spd || 0, alt = Math.abs((S.alt || 0) - 2000) <= 1000;
  if (P.nr < 90) return false;
  let ra = 0; try { ra = radarAltFt(); } catch (e) { _swallow(e); }
  const m = /^ENG([12]) /.exec(name); if (m && !(P['e' + m[1]].ng > 50)) return false;
  return ({ 'RTB HOVER': !gnd && v <= 5 && ra >= 30 && ra <= 80, 'RTB SLOW': !gnd && Math.abs(v - 90) <= 10 && alt,
    'RTB NORMAL': !gnd && Math.abs(v - 130) <= 10 && alt, 'SHAFT SURVEY': true })[name] ?? gnd;
}
function _pipVib(name, n) {                                       // 시뮬레이터가 지어낸 진동값(이름마다 고른 기준 ± 10%)
  let h = 7; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  return appHookPipe('pipVib', Array.from({ length: n }, (_, i) => ((0.04 + ((h * (i + 3)) % 97) / 97 * 0.18) * (0.9 + Math.random() * 0.2)).toFixed(2)), name);   // 흰수리 M/R 진동 고장(36l-kuhsys5.js)
}
const _pipAccName = k => `ACCEL ${k}` + (PIP_ACC_NAME[k] ? ' ' + PIP_ACC_NAME[k] : '');
function _pipVibData(name) {                                      // DATA 쪽 — [제목, 쪽들]
  const a = pip.acq[name]; if (!a) return null; const v = a.v, L = (n, x) => _pipLR(n, x);
  if (name.startsWith('RTB ')) return [name.slice(4) + ' DATA', [[L('1R LAT', v[0]), L('LIMIT', '---'), L('1R VERT', v[1]), L('LIMIT', '---')],
    [L('1R AVERT', v[2]), L('LIMIT', '---'), L('TK SPD', v[3]), L('LIMIT', '---')], [L('1T RAD', v[4]), L('LIMIT', '---'), L('1T AXL', v[5]), L('LIMIT', '---')]]];
  if (name === 'SHAFT GROUND') return ['GROUND DATA', [[L('COOL FAN 1S', v[0]), L('LH INPUT', v[1]), L('BENDIX 1S', v[2])],
    [L('LH INPUT', v[3]), L('BENDIX 2S', v[4]), L('RH INPUT', v[5]), L('BENDIX 1S', v[6])], [L('RH INPUT', v[7]), L('BENDIX 2S', v[8])]]];
  if (name === 'SHAFT SURVEY') return ['SURVEY', Array.from({ length: 12 }, (_, p) => [_pipAccName(p * 2 + 1), _pipLR('', v[p * 2]), _pipAccName(p * 2 + 2), _pipLR('', v[p * 2 + 1])])];
  const e = /^ENG([12]) /.exec(name);
  if (e) return [`ENG${e[1]} DATA`, [[L('BROADBAND', v[0]), L('LIMIT', '---')], [L('1NP', v[1]), L('LIMIT', '---')]]];
  return null;
}
const PIP_ACQ_N = { 'SHAFT GROUND': 9, 'SHAFT SURVEY': 24 };
function _pipVibGrid(t, rows) {                                   // RTB · SHAFT · ENGn — 왼쪽 획득 조건 · 끝난 것은 오른쪽 DATA
  const it = [];
  rows.forEach(([lbl, name], i) => { it.push([lbl, () => _pipGo('acq', name), 0, i + 1]); if (pip.acq[name]) it.push(['DATA', () => _pipGo('vdata', name), 1, i + 1]); });
  return { grid: true, rows: [t, '', '', '', ''], it };
}

// ── 화면 — 넷 가운데 하나: fix(5줄 그대로) · grid(정해진 줄 + 두 열 항목) · it(목록 4줄씩) · pg(자료 쪽 · 오른쪽 위 x-y) ──
const _pipRunGo = (kind, name) => () => { pip.run = { kind, t0: performance.now(), name, acc: 0, done: false }; pip.cur = { id: 'run', sel: 0, pg: 0, arg: null }; };   // 진행 화면은 그 자리를 바꾼다(CLR 이면 위 메뉴)
const PIP_SCR = {
  home: () => ({ grid: true, rows: ['', _pipC('HUMS'), _pipC(_pipState()), '', ''], it: [['MAIN MENU', 'main', 0, 4]] }),
  status: () => ({ grid: true, rows: ['', _pipC('HUMS'), _pipC(_pipState()), '', ''], it: [['MAIN MENU', () => _pipBack(), 0, 4]] }),
  main: () => ({ grid: true, rows: ['', '', '', '', ''],
    it: [['USAGE', 'usage', 0, 0], ['MAINT', 'maint', 0, 1], ['MAN VIB', 'vib', 0, 2], ['ALERTS', 'alerts', 1, 0], ['STATUS', 'status', 1, 1], ['EPAC', 'epac', 1, 2]] }),
  // 1 USAGE — 마지막 비행(엔진 · 항공기)
  usage: () => ({ t: 'USAGE DATA', it: [['ENGINE', 'useEng'], ['AIRCRAFT', 'useAc']] }),
  useEng: () => { const u = pip.use, L = _pipLR;
    return { t: 'ENGINE', pg: [[L('#1 OP HRS', _pipHrs(u.op[0])), L('#2 OP HRS', _pipHrs(u.op[1])), L('#1 STARTS', u.st[0]), L('#2 STARTS', u.st[1])],
      [L('#1 OEI HRS', _pipHrs(u.oei[0])), L('#2 OEI HRS', _pipHrs(u.oei[1]))]] }; },
  useAc: () => { const u = pip.use, L = _pipLR, pg = [[L('TAKEOFFS', u.to), L('LANDINGS', u.ldg), L('GAG CYCLES', u.gag), L('FLT HRS', _pipHrs(u.flt))],
    [L('RTR STARTS', u.rotN), L('RTR HRS', _pipHrs(u.rotS)), L('RTR BRAKES', u.rbN)], [L('GND R HRS', _pipHrs(u.gndS)), L('LST SORTIE', _pipHrs(u.sortS)), L('HOOK LOAD', _pipHrs(u.hookS))]];
    if (u.lastTo) pg.push(['LAST TAKEOFF', L('', _pipHms(u.lastTo)), L('', _pipMdy(u.lastTo))]);     // 비행 뒤 4 · 5쪽
    if (u.lastTo && u.lastLdg) pg.push(['LAST LANDING', L('', _pipHms(u.lastLdg)), L('', _pipMdy(u.lastLdg))]);
    return { t: 'AIRCRAFT', pg }; },
  // 2 MAINT
  maint: () => ({ t: 'MAINT', it: [['DOC DATA', 'doc'], ['DPD', 'dpd'], ['DTD LOAD', 'dtd'], ['OFP IDs', 'ofp'], ['BIT', 'bit']] }),
  doc: () => ({ t: 'DOC DATA', ed: Object.keys(_pipEdF), it: Object.keys(_pipEdF).map(f => [_pipLR(_pipEdLbl[f], _pipEdShow(f), PIP_W - 1), () => _pipEdOpen(f)]) }),
  dpd: () => ({ t: 'DIR PARM', it: [['ACFT SNSRS', 'dpdSn'], ['ENG PARM', 'dpdEng'], ['XMSN PARM', 'dpdX'], ['ACFT PARM', 'dpdAc']] }),
  dpdSn: () => ({ t: 'ACFT SNSRS', pg: _pipParm(_pipSnsr()) }),
  dpdEng: () => ({ t: 'ENG PARM', pg: _pipParm(_pipEngParm()) }),
  dpdX: () => ({ t: 'XMSN PARM', pg: _pipParm(_pipXmsn()) }),
  dpdAc: () => ({ t: 'ACFT PARM', pg: _pipParm(_pipAcPrm()) }),
  dtd: () => { if (!pip.dtd) return { fix: ['DTD LOAD', '', _pipC('DTD NOT PRESENT'), '', ''] };
    const d = _pipNow();
    return { t: 'DTD LOAD', it: [...pip.sess.map((y, i) => [_pipLR(_pipMdy(new Date(d - i * 86400000)), y ? 'YES*' : 'NO*', PIP_W - 1), () => { pip.sess[i] = !pip.sess[i]; }]),
      ['INIT DOWNLOAD', () => { if (!pip.sess.some(Boolean)) { _pipMsg(['NO SESSION', 'SELECTED']); return; } _pipGo('run'); _pipRunGo('dl', 'DOWNLOAD')(); }]] }; },
  ofp: () => ({ t: 'OFP IDs', pg: [[_pipLR('EDPU', 'HF01G'), _pipLR('APU', '553566XXXX'), _pipLR('VAU', '552356XXXX'), _pipLR('ARINC', '552232XXXX')]] }),
  bit: () => ({ t: 'BUILT IN TEST', it: [['SYS BIT RESULTS', 'bitRes'], ['CLEAR SYS BIT', () => { pip.faults = []; _pipMsg(['CLEAR BIT', 'COMPLETE']); }],
    ['INIT IBIT', () => { _pipGo('run'); _pipRunGo('ibit', 'IBIT')(); }], ['INIT PIP IBIT', () => { pip.pipT = performance.now(); pip.pipKey = ''; _pipGo('pipbit'); }]] }),
  bitRes: () => { const f = [...pip.faults.map(x => x + ' FAIL'), ...(pip.dtd ? [] : ['DTD NOT PRESENT'])];
    return { t: 'SYS BIT', pg: f.length ? f.map(x => ['', ..._pipWrap(x)]) : [['', _pipC('SYSTEM VALID')]] }; },
  // 3 MAN VIB
  vib: () => ({ t: 'MAN ACQUISITION', ts: 'MAN ACQ', it: [['RTB', 'rtb'], ['SHAFT', 'shaft'], ['ENG1', () => _pipGo('eng', 1)], ['ENG2', () => _pipGo('eng', 2)],
    ['ACC1-8', () => _pipGo('acc', 1)], ['ACC9-16', () => _pipGo('acc', 9)], ['ACC17-24', () => _pipGo('acc', 17)]] }),
  rtb: () => _pipVibGrid('RTB', PIP_RTB.map(r => [r, 'RTB ' + r])),
  shaft: () => _pipVibGrid('SHAFT', [['GROUND', 'SHAFT GROUND'], ['SURVEY', 'SHAFT SURVEY']]),
  eng: n => _pipVibGrid(`ENG${n}`, [['GROUND', `ENG${n} GROUND`]]),
  acc: a => ({ t: 'COND', it: Array.from({ length: 8 }, (_, i) => { const k = a + i, nm = 'ACCEL' + k, r = pip.acq[nm];
    return [r ? _pipLR(nm, r.v[0], PIP_W - 1) : nm, () => _pipGo('acq', nm)]; }) }),
  acq: name => { const h = _pipAcqHint(name); return { t: name, it: [['START ACQ', _pipRunGo('acq', name)]], rows: ['', _pipC(h[0]), _pipC(h[1])] }; },
  vdata: name => { const d = _pipVibData(name); return d ? { t: d[0], pg: d[1] } : { fix: [name, '', _pipC('NO DATA'), '', ''] }; },
  // 4 ALERTS
  alerts: () => ({ t: 'ALERTS', it: [[_pipLR('CAUTION', _p2(pip.cau.length), PIP_W - 1), 'cau'], [_pipLR('EXCEEDANCE', _p2(pip.exc.length), PIP_W - 1), 'exc']] }),
  cau: () => _pipEvList('CAUTION', pip.cau),
  exc: () => _pipEvList('EXCEEDANCE', pip.exc),
  // 6 EPAC
  epac: () => ({ t: 'EPAC STATUS', it: [['ENG1 EPAC', () => _pipGo('epacN', 1)], ['ENG2 EPAC', () => _pipGo('epacN', 2)]] }),
  epacN: n => { const r = pip.epac[n];
    return { fix: [`ENG${n} EPAC`, 'ETF = ' + (r ? r.etf.toFixed(1) : '---.-'), _pipLR('DATE', _pipMdy(r && r.t)), _pipLR('TIME', _pipHms(r && r.t)), ''] }; },
  run: () => _pipRunScr(),
  pipbit: () => _pipBitScr(),
};
function _pipEvList(t, list) {                                    // 쪽마다 한 건 — 오른쪽 위 x-XX · 이름(두 줄까지) · 발생 시각
  if (!list.length) return { fix: [t, '', _pipC('NO ' + t + 'S'), '', ''] };
  return { t, lbl: i => `${i + 1}-${_p2(list.length)}`, pg: list.map(e => [..._pipWrap(e.n), _pipLR('TIME', _pipHms(e.t))]) };
}
// 진행 화면 — INIT IBIT · DTD 받기(4초) · MAN VIB 획득(조건 35초)
function _pipRunScr() {
  const r = pip.run; if (!r) return { fix: ['', '', '', '', ''] };
  const s = (performance.now() - r.t0) / 1000;
  if (r.kind === 'ibit') return { fix: s < 4 ? ['', _pipC('IBIT'), _pipC('SYSTEM VALID'), _pipC('BIT IN PROGRESS'), ''] : ['', _pipC('IBIT'), _pipC(_pipState()), '', ''] };
  if (r.kind === 'dl') return { fix: ['DTD LOAD', '', _pipC('DOWNLOAD'), _pipC(s < 4 ? 'IN PROGRESS' : 'COMPLETE'), ''] };
  if (r.done) return { fix: [r.name, '', _pipC('ACQ COMPLETE'), '', ''] };
  if (_pipAcqOk(r.name)) return { fix: [r.name, '', _pipC('ON CONDITION'), _pipC('ACQUIRING DATA'), ''] };
  const h = _pipAcqHint(r.name);
  return { fix: [r.name, '', _pipC('OFF CONDITION'), _pipC(h[0]), _pipC(h[1])] };
}
// INIT PIP IBIT — 80칸 모두 * 를 줄마다 차례로 깜빡인 뒤 BIT TEST · PUSH ANY KEY · CLR ENDS TEST · 누른 키 이름
function _pipBitScr() {
  const s = (performance.now() - (pip.pipT || 0)) / 1000;
  if (s < 3) { const row = Math.floor(s / 0.6), blink = Math.floor(s / 0.15) % 2 === 0;
    return { fix: Array.from({ length: PIP_H }, (_, i) => i < row || (i === row && blink) ? '*'.repeat(PIP_W) : '') }; }
  return { fix: [_pipC('BIT TEST'), _pipC('PUSH ANY KEY'), _pipC('CLR ENDS TEST'), pip.pipKey ? _pipC(pip.pipKey + ' KEY') : '', pip.pipKey ? _pipC('PRESSED') : ''] };
}

// ── 화면 만들기 — 쪽 · 커서 · 입력 깜빡임까지 넣은 5줄 ──
function _pipScr() { const f = PIP_SCR[pip.cur.id]; return f ? f(pip.cur.arg) : PIP_SCR.home(); }
const _pipIsList = sc => !!(sc.it && !sc.grid);
function pipLines() {
  if (!pip.on) return null;
  const now = performance.now();
  if (now - pip.sbitT < 3000) return ['', _pipC('HUMS'), _pipC('SYSTEM VALID'), '', _pipC('BIT IN PROGRESS')];   // SBIT(AMM 45-11-01-721)
  if (pip.msg && now < pip.msgT) return ['', _pipC(pip.msg[0]), _pipC(pip.msg[1] || ''), '', ''];
  const sc = _pipScr(), c = pip.cur, L = ['', '', '', '', ''];
  if (sc.fix) sc.fix.forEach((t, i) => { L[i] = t; });
  else if (sc.grid) {                                             // 정해진 줄 + 두 열 항목(주메뉴 · 홈 · RTB) — 왼쪽 '>글' · 오른쪽 '글<'
    sc.rows.forEach((t, i) => { L[i] = t; });
    c.sel = clamp(c.sel, 0, sc.it.length - 1);
    sc.it.forEach(([t, , col, row], i) => {
      const on = c.sel === i;
      if (col === 1) { const s = t + (on ? '<' : ' '); L[row] = L[row].padEnd(PIP_W).slice(0, PIP_W - s.length) + s; }
      else L[row] = ((on ? '>' : ' ') + t + L[row].slice(t.length + 1)).slice(0, PIP_W);
    });
  } else if (sc.it) {                                             // 목록 — 제목 아래 4줄씩 · 커서 따라 쪽이 넘어간다
    const it = sc.it; c.sel = clamp(c.sel, 0, it.length - 1);
    const pg = Math.floor(c.sel / 4), n = Math.ceil(it.length / 4);
    L[0] = _pipHead(n > 1 ? sc.ts || sc.t : sc.t, n > 1 ? `${pg + 1}-${n}` : '');
    it.slice(pg * 4, pg * 4 + 4).forEach(([t], i) => { const k = pg * 4 + i; L[i + 1] = (c.sel === k ? '>' : ' ') + t; });
    if (n === 1 && sc.rows) sc.rows.forEach((t, i) => { if (it.length + 1 + i < PIP_H) L[it.length + 1 + i] = t; });
    const e = pip.edit;                                           // 입력 중 — 그 자릿수를 깜빡인다
    if (e && sc.ed && Math.floor(now / 300) % 2 === 0) {
      const row = sc.ed.indexOf(e.f) - pg * 4 + 1;
      if (row >= 1 && row <= 4) {
        const show = _pipEdShow(e.f), at = PIP_W - show.length + (e.f === 'time' ? e.pos + Math.floor(e.pos / 2) : e.pos), ln = L[row].padEnd(PIP_W);
        L[row] = ln.slice(0, at) + ' ' + ln.slice(at + 1);
      }
    }
  } else {                                                        // 자료 쪽 — 제목 오른쪽 위 x-y(한 쪽이어도 1-1)
    const pgs = sc.pg && sc.pg.length ? sc.pg : [[]];
    c.pg = clamp(c.pg, 0, pgs.length - 1);
    L[0] = _pipHead(sc.t, sc.lbl ? sc.lbl(c.pg) : `${c.pg + 1}-${pgs.length}`);
    pgs[c.pg].slice(0, 4).forEach((t, i) => { L[i + 1] = t; });
  }
  return L.map(x => String(x).slice(0, PIP_W));
}

// ── 키 ──
function _pipGo(id, arg = null) { pip.stack.push({ ...pip.cur }); pip.cur = { id, sel: 0, pg: 0, arg }; }
function _pipBack() { pip.edit = null; pip.cur = pip.stack.length ? pip.stack.pop() : { id: 'home', sel: 0, pg: 0, arg: null }; if (pip.cur.id === 'run' || pip.cur.id === 'pipbit') _pipBack(); }
function _pipMsg(m, ms = 1800) { pip.msg = m; pip.msgT = performance.now() + ms; }
function _pipEdOpen(f) { pip.edit = { f, buf: _pipEdF[f].get(), pos: 0 }; }
function _pipEdKey(k) {
  const e = pip.edit, F = _pipEdF[e.f];
  if (k === 'lt') e.pos = Math.max(0, e.pos - 1);
  else if (k === 'rt') e.pos = Math.min(F.n - 1, e.pos + 1);
  else if (k === 'up' || k === 'dn') {                            // ▼ 0→9 · A→Z · ▲ Z→A · 9→0
    const i = F.ch.indexOf(e.buf[e.pos]), j = (Math.max(0, i) + (k === 'dn' ? 1 : -1) + F.ch.length) % F.ch.length;
    e.buf = e.buf.slice(0, e.pos) + F.ch[j] + e.buf.slice(e.pos + 1);
  } else if (k === 'ent') { if (F.put(e.buf)) pip.edit = null; else _pipMsg(['INVALID', 'ENTRY']); }
  else if (k === 'clr') pip.edit = null;
}
function kpPipKey(k) {
  if (!pip.on || performance.now() - pip.sbitT < 3000) return;    // 전원 · SBIT 중에는 듣지 않는다
  if (k === 'brt') pip.bri = Math.min(1, +(pip.bri + 0.15).toFixed(2));
  if (k === 'dim') pip.bri = Math.max(0.25, +(pip.bri - 0.15).toFixed(2));
  if (pip.cur.id === 'pipbit') {                                  // PIP IBIT — BRT · DIM · CLR 말고는 이름만 띄운다
    if (k === 'clr') { pip.pipT = null; _pipBack(); return; }
    if (performance.now() - pip.pipT >= 3000 && PIP_KEY_NAME[k]) pip.pipKey = PIP_KEY_NAME[k];
    return;
  }
  if (k === 'brt' || k === 'dim') return;
  if (k === 'evn') {                                              // 누른 때 앞뒤 10초 자료를 따로 표시해 남긴다
    try { fdrNote('PIP EVN — EVENT MARKED(앞뒤 10초 자료 표시)'); } catch (e) { _swallow(e); }
    _pipMsg(['EVENT', 'MARKED'], 2000); return;
  }
  pip.msg = null;
  if (pip.edit) { _pipEdKey(k); return; }
  const c = pip.cur;
  if (k === 'clr') { if (c.id === 'run') pip.run = null; if (c.id !== 'home') _pipBack(); return; }
  const sc = _pipScr();
  if (!sc.it) {                                                   // 자료 쪽 — PAGE UP/DN(▲▼ 도)
    const d = k === 'pgdn' || k === 'dn' ? 1 : k === 'pgup' || k === 'up' ? -1 : 0;
    if (d && sc.pg) c.pg = clamp(c.pg + d, 0, sc.pg.length - 1);
    return;
  }
  const it = sc.it;
  if (k === 'pgup' || k === 'pgdn') { if (_pipIsList(sc)) c.sel = clamp((Math.floor(c.sel / 4) + (k === 'pgdn' ? 1 : -1)) * 4, 0, it.length - 1); return; }
  if (k === 'ent') { const go = it[c.sel] && it[c.sel][1]; if (typeof go === 'function') go(); else if (go) _pipGo(go); return; }
  if (sc.grid) {                                                  // 줄은 ▲▼ · 열은 ◀▶
    const [, , col, row] = it[c.sel], find = (cc, rr) => it.findIndex(x => x[2] === cc && x[3] === rr);
    let j = -1;
    if (k === 'up') { for (let r = row - 1; r >= 0 && j < 0; r--) j = find(col, r); }
    else if (k === 'dn') { for (let r = row + 1; r < PIP_H && j < 0; r++) j = find(col, r); }
    else if (k === 'lt') j = find(0, row); else if (k === 'rt') j = find(1, row);
    if (j >= 0) c.sel = j;
  } else if (k === 'up') c.sel = Math.max(0, c.sel - 1);
  else if (k === 'dn') c.sel = Math.min(it.length - 1, c.sel + 1);
}

// ── DAPU 몫 — 이 비행에서 센다(전원이 있으면 · 시뮬 시간) ──
// 초과사항(교범 ALERTS > EXCEEDANCES 이름) — [이름, 넘었나, 지켜야 하는 초]. NG · NP · TQ LIMIT 1/2 문턱은 교범에 수치가 없어 시뮬레이터 값.
//   문턱은 PIP_EXC 한 곳 — 🔧 MAINTENANCE HUMS 분석(80-maint.js)도 이 값을 쓴다
const PIP_EXC = { nr: 110, tqA: 80, tqB: 85, ng1: 103, ng2: 105, np1: 106, np2: 110, tq1: 100, tq2: 110, sumKt: 70, sum1: 206, sum2: 227.26 };
function _pipExcTab(P, gnd) {
  const D = _pipEis(), h = D ? D.hyd : [3000, 3000], f = t => kuhCasFltOn(t), anyNg60 = P.e1.ng > 60 || P.e2.ng > 60;
  const fire = z => { try { return !!fireSys.on[z]; } catch (e) { return false; } };
  const X = [['NR >110%', P.nr > PIP_EXC.nr, 1]];
  [1, 2].forEach(n => { const E = P['e' + n], eop = D ? D.eop[n - 1] : 99;
    X.push([`ENGINE ${n} TQ >80%`, E.tq > PIP_EXC.tqA, 0], [`ENGINE ${n} TQ >85%`, E.tq > PIP_EXC.tqB, 0],
      [`ENGINE ${n} NG LIMIT 1`, E.ng > PIP_EXC.ng1, 0], [`ENGINE ${n} NG LIMIT 2`, E.ng > PIP_EXC.ng2, 0], [`ENGINE ${n} NP LIMIT 1`, E.np > PIP_EXC.np1, 0], [`ENGINE ${n} NP LIMIT 2`, E.np > PIP_EXC.np2, 0],
      [`ENGINE ${n} T45 LIMIT 1`, E.tgt > FADEC.tgtLim, 0], [`ENGINE ${n} T45 LIMIT 2`, E.tgt > FADEC.tgtLimOei, 0],
      [`ENGINE ${n} OIL PRESSURE LOW`, E.ng > 67 && (eop < 20 || f(`${n} ENG OIL P`)), 0], [`N${n} HYD CIRCUIT PRESSURE<2700PSI`, anyNg60 && h[n - 1] < 2700, 3],
      [`ENGINE ${n} OIL CHIP DETECTED`, f(`${n} ENG CHIP`), 0], [`ENGINE ${n} TQ LIMIT 1`, E.tq > PIP_EXC.tq1, 0], [`ENGINE ${n} TQ LIMIT 2`, E.tq > PIP_EXC.tq2, 0], [`ENGINE ${n} FIRE WARNING`, fire('e' + n), 0]); });
  const tq = (P.e1.tq || 0) + (P.e2.tq || 0);
  X.push(['MAIN GEARBOX OIL TEMP >128C', f('MGB TEMP'), 0], ['MAIN GEARBOX OIL PRESSURE LOW', f('MGB MAIN P'), 0], ['INT GEARBOX OIL TEMP >110C', f('IGB TEMP'), 0],
    ['TAIL GEARBOX OIL TEMP >94C', f('TGB TEMP'), 0], ['N1 HYDRAULIC TEMP >107C', f('HYD TEMP'), 3], ['MAIN GEARBOX 1 CHIP DETECTED', f('CHIP DETECT MGB M'), 0],
    ['MAIN GEARBOX 2 CHIP DETECTED', f('CHIP DETECT MGB B'), 0], ['INT GEARBOX CHIP DETECTED', f('CHIP DETECT IGB B'), 0], ['TAIL GEARBOX CHIP DETECTED', f('CHIP DETECT TGB B'), 0],
    ['ROTOR BRAKE ON', _pipRb() && P.nr > 50, 0], ['COMBINED GEARBOX TQ >206%', !gnd && (S.spd || 0) >= PIP_EXC.sumKt && tq > PIP_EXC.sum1, 1], ['COMBINED GEARBOX TQ >227.26%', tq > PIP_EXC.sum2, 0]);
  return appHookPipe('pipExc', X, P, gnd);   // 흰수리 M/R 진동 수준 3(36l-kuhsys5.js)
}
let _pipT0 = 0;
function pipTick() {
  if (!acExact('aw189')) return;
  const pw = _pipPowered(), now = performance.now();
  if (pw && !pip.on) { pip.on = true; pip.sbitT = now; pip.stack = []; pip.cur = { id: 'home', sel: 0, pg: 0, arg: null }; pip.edit = null; pip.run = null; }
  if (!pw) pip.on = false;
  const dtR = _pipT0 ? Math.min(2, (now - _pipT0) / 1000) : 0; _pipT0 = now;
  let k = 0; try { k = S.running ? (Number(simSpeed) || 1) : 0; } catch (e) { k = 0; }
  const dt = dtR * k; if (!pip.on) return;
  const P = _pipEng(), u = pip.use, gnd = _pipGnd();
  if (!pip._prev) { pip._prev = true; u.air = !gnd; u.fltOn = u.sortOn = !gnd; }          // 공중에서 시작하면 이륙을 세지 않는다
  // 엔진 — NG 15% 넘으면 작동(시동 1회) · 12% 아래면 정지
  [0, 1].forEach(i => { const ng = P['e' + (i + 1)].ng || 0;
    if (!u.run[i] && ng > 15) { u.run[i] = true; u.st[i]++; } else if (u.run[i] && ng < 12) u.run[i] = false;
    if (u.run[i]) u.op[i] += dt; });
  const anyRun = u.run[0] || u.run[1];
  if (!gnd && u.run[0] !== u.run[1]) u.oei[u.run[0] ? 0 : 1] += dt;                     // 비행 중 한 엔진만 — 도는 엔진의 OEI 시간
  if (gnd && anyRun) u.gndS += dt;
  if (u.fltOn) { u.flt += dt; if (!anyRun) u.fltOn = false; }                              // FLT HRS — 이륙부터 엔진 정지까지
  // 로터 — NR 25% 이상 3초면 작동 1회
  if (P.nr >= 25) { u.rotT += dt; if (!u.rotOn && u.rotT >= 3) { u.rotOn = true; u.rotN++; } }
  else { u.rotT = 0; if (u.rotOn) { u.rotOn = false; u.sortOn = false; u.landed = false; } }
  if (u.rotOn) u.rotS += dt;
  if (u.sortOn) u.sortS += dt;
  const rb = _pipRb();                                            // RTR BRAKES — 브레이크로 NR 50% → 5% 감속
  if (rb && P.nr <= 50 && P.nr > 5) u.rbArm = true;
  if (u.rbArm && P.nr <= 5) { u.rbN++; u.rbArm = false; } if (!rb) u.rbArm = false;
  // 이 · 착륙 — 로터가 돌 때 그 상태를 3초 지키면
  if (u.rotOn) {
    if (!gnd) { if (!u.airT) u.airAt = _pipNow(); u.airT += dt; u.gndT = 0;
      if (!u.air && u.airT >= 3) { u.air = true; u.to++; u.lastTo = u.airAt; if (u.landed) u.gag++; u.fltOn = true; if (!u.sortOn) { u.sortOn = true; u.sortS = u.airT; } } }
    else { if (!u.gndT) u.gndAt = _pipNow(); u.gndT += dt; u.airT = 0;
      if (u.air && u.gndT >= 3) { u.air = false; u.ldg++; u.lastLdg = u.gndAt; u.landed = true; } }
  }
  // 요율(ACFT PARM YAW_RATE)
  if (pip._hdg !== null && dt > 0) { let d = (S.hdg || 0) - pip._hdg; d = ((d + 540) % 360) - 180; pip.yawR = d / dt; }
  pip._hdg = S.hdg || 0;
  // 초과사항 — 넘어서 정한 초를 지킨 순간 한 번(내려와야 다음을 센다)
  _pipExcTab(P, gnd).forEach(([n, on, need]) => {
    pip._xt[n] = on ? (pip._xt[n] || 0) + dt : 0;
    const hit = on && pip._xt[n] >= need;
    if (hit && !pip._x[n]) pip.exc.push({ n, t: _pipNow() }); pip._x[n] = hit;
  });
  if (pip.exc.length > 60) pip.exc.splice(0, pip.exc.length - 60);
  // 진행 — DTD 받기 끝 · MAN VIB 획득(조건을 35초 지키면 완료 · 벗어나면 처음부터)
  const r = pip.run;
  if (r && r.kind === 'dl' && !r.done && now - r.t0 >= 4000) { r.done = true; pip.sess = pip.sess.map(() => false); }
  if (r && r.kind === 'acq' && !r.done) {
    r.acc = _pipAcqOk(r.name) ? r.acc + dt : 0;
    if (r.acc >= PIP_ACQ_SEC) { r.done = true; pip.acq[r.name] = { v: _pipVib(r.name, PIP_ACQ_N[r.name] || 6), t: _pipNow() }; }
  }
  // EPAC — CDU System Tests 의 Engine n(FADEC 최대동력점검)이 끝나면 ETF · 일시를 받는다
  [1, 2].forEach(n => { const st = sysTst.st['Engine ' + n], was = pip._st[n]; pip._st[n] = st;
    if (was !== undefined && st !== was && (st === 'Done' || st === 'Completed')) {
      const E = P['e' + n]; pip.epac[n] = { etf: clamp(100 + (FADEC.tgtLim - (E.tgt || 0)) * 0.02, 95, 110), t: _pipNow() }; } });
}
frameOn('kuhPip', pipTick, 2);

// ── 그리기(36c kuhPanelDraw 가 그 칸에) — 판 · 체결구 · 키 · 화면(5줄 16글자 레몬 필라멘트) ──
const _kpPipKeyAt = (c, rw) => ({ x: KP_PIP_KEY.x0 + c * KP_PIP_KEY.dx, y: KP_PIP_KEY.y0 + rw * KP_PIP_KEY.dy });
function kpPipHit(x, y) {
  const K = KP_PIP_KEY;
  for (const [key, c, rw] of KP_PIP_KEYS) { const q = _kpPipKeyAt(c, rw); if (x >= q.x - 0.7 && x <= q.x + K.w + 0.7 && y >= q.y - 0.7 && y <= q.y + K.h + 0.7) return key; }
  return null;
}
function _kpPip(g, r) {
  g.fillStyle = '#2a2d30'; _kpRR(g, 0, 0, r.w, r.h, 4); g.fill(); g.strokeStyle = '#46494d'; g.lineWidth = 1; g.stroke();
  [[6, 18], [6, r.h - 18], [r.w - 6, 18], [r.w - 6, r.h - 18]].forEach(([x, y]) => {   // 양옆 체결구(홈 파인 둥근 머리)
    g.fillStyle = '#3a3d41'; g.beginPath(); g.arc(x, y, 4.2, 0, 7); g.fill(); g.strokeStyle = '#141516'; g.lineWidth = 0.7; g.stroke();
    g.strokeStyle = '#1b1d1f'; g.lineWidth = 0.5; [-1.6, 0, 1.6].forEach(d => { g.beginPath(); g.moveTo(x + d, y - 3.2); g.lineTo(x + d, y + 3.2); g.stroke(); });
  });
  g.fillStyle = '#1e2023'; _kpRR(g, 13, 3, 46.5, r.h - 6, 2.5); g.fill();                  // 키 자리(한 단 들어간 판)
  const K = KP_PIP_KEY;
  KP_PIP_KEYS.forEach(([, c, rw, t]) => {
    const { x, y } = _kpPipKeyAt(c, rw);
    g.fillStyle = '#3c4044'; _kpRR(g, x, y, K.w, K.h, 1.6); g.fill(); g.strokeStyle = '#141516'; g.lineWidth = 0.6; g.stroke();
    const cx = x + K.w / 2, cy = y + K.h / 2, arr = { '▲': [0, -1], '▼': [0, 1], '◀': [-1, 0], '▶': [1, 0] }[t];
    if (arr) {                                                                              // 화살표 — 흰 세모
      const s = 3.4; g.fillStyle = '#eef0f2'; g.beginPath();
      if (arr[1]) { g.moveTo(cx, cy + arr[1] * s); g.lineTo(cx - s, cy - arr[1] * s * 0.8); g.lineTo(cx + s, cy - arr[1] * s * 0.8); }
      else { g.moveTo(cx + arr[0] * s, cy); g.lineTo(cx - arr[0] * s * 0.8, cy - s); g.lineTo(cx - arr[0] * s * 0.8, cy + s); }
      g.closePath(); g.fill();
    } else if (t.includes('|')) { const [l1, l2] = t.split('|'); _kpT(g, l1, cx, cy - 2.2, 3.4, '#e4e7ea', 'center', 'normal'); _kpT(g, l2, cx, cy + 2.4, 3.4, '#e4e7ea', 'center', 'normal'); }
    else _kpT(g, t, cx, cy + 0.2, 4.6, '#e4e7ea', 'center', 'normal');
  });
  const Sc = KP_PIP_SCR;
  g.fillStyle = '#050606'; _kpRR(g, Sc.x, Sc.y, Sc.w, Sc.h, 4); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 0.8; g.stroke();
  const L = pipLines(); if (!L) return;                                                   // 전원이 없으면 꺼진 화면
  const cw = (Sc.w - 6) / PIP_W, rh = (Sc.h - 6) / PIP_H, px = g.getTransform().a || 1;
  g.save(); g.font = `bold ${(rh * 0.78).toFixed(2)}px "DejaVu Sans Mono", Consolas, "Courier New", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const each = (fn) => L.forEach((ln, r0) => { for (let i = 0; i < ln.length; i++) { const ch = ln[i]; if (ch !== ' ') fn(ch, Sc.x + 3 + (i + 0.5) * cw, Sc.y + 3 + (r0 + 0.5) * rh); } });
  g.globalAlpha = pip.bri; g.fillStyle = KP_PIP_COL;                                      // 필라멘트 — 레몬 빛 번짐 → 레몬 → 엷은 흰 심지
  g.shadowColor = 'rgba(255,236,80,0.9)'; g.shadowBlur = 2.2 * px; each((ch, x, y) => g.fillText(ch, x, y));
  g.shadowBlur = 0; each((ch, x, y) => g.fillText(ch, x, y));
  g.globalAlpha = 0.35 * pip.bri; g.fillStyle = '#fffde8'; each((ch, x, y) => g.fillText(ch, x, y));
  g.restore();
}
// 다시 그릴지 — 화면 글 · 밝기가 그대로면 그대로 둔다(36c 가 1초에 열 번 부른다)
function kpPipSig() { const L = pipLines(); return (L ? L.join('|') : 'off') + '#' + pip.bri; }
