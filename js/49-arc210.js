'use strict';
// ══════════════════════════════════════════════════════
// AN/ARC-210 V/UHF 무전기(27.5Vdc · 심플렉스 AM/FM 음성 · 데이터) — AS565MB 팬더(하부 콘솔) · CN-235(V/U1 · V/U2) 가 같이 쓴다
//   대역 — VHF/FM 30.000~87.975 · VOR/LOC 108.000~117.975(수신만) · VHF/AM ICAO 118.000~135.975 · VHF/AM 군용 136.000~155.975 ·
//          VHF/FM 해상 156.000~173.975 · UHF 225.000~399.975(AM · FM) — ICAO 대역(118~136.975)은 8.33kHz 채널 간격도 된다
//   ① 작동 모드 셀렉터(아래 왼쪽): OFF · TEST(BIT — GO · PA · CU · FL · AT · AP · RT) · TR+G(+G 표시 · 가드 수신) · TR · ADF(쓰지 않음) ·
//      CHNG PRST(프리셋 고치기) · ZRO(PULL — 당겨야 돌아간다 · 프리셋 · 설정 지움)
//   ② 주파수 모드 셀렉터(아래 오른쪽): AJ/M(마스터 넷) · AJ(HAVE QUICK/SINCGARS — 앱이 없으면 NO APP) · MAR(해상 채널 1~28 · 60~88) ·
//      PRST(프리셋 1~30 · 26~30 반이중 · 22~25 SCAN) · MAN(수동) · 243(UHF 비상 AM) · 121(PULL — 당겨야 · VHF 비상 AM · GUARD 표시)
//   ③ VOL / SQ OFF(위 왼쪽): 돌려 음량 · 당기면(PULL) 스켈치 꺼짐 · 누르면(PUSH) 정상
//   ④ CHAN/FREQ CRS(위 오른쪽 동축): 누르면(PUSH) 커서가 다음 자리로 · 돌리면 커서 자리 숫자(PRST · MAR 이면 채널)
//      LOAD/OFST — CHNG PRST 에서 고친 값을 채널에 넣는다 · MAR 에서는 육상(SHORE)/함정(SHIP) 전환 · 커서(−) · 선택(▶) — 커서를 앞뒤로
// 몇 대 · 이름 · 송신은 기종 무전 등록(02b-radio.js arc · tx — 팬더 48c · CN-235 45)이 정한다 — PTT 를 놓으면 그 주파수의 관제가 답한다(32-callout.js)
// 상태는 이 기기(localStorage 'arc210')에 남는다. 위 창 탭 'ARC-210' 에서 다룬다(팬더는 하부 콘솔에도 있다).
// ══════════════════════════════════════════════════════
const ARC_ON = !!radioSet().arc;
const ARC_UNITS = ARC_ON ? Object.keys(radioSet().arc) : ['u1'];
const ARC_NAME = Object.assign({ u1: 'ARC-210', u2: 'V/U2' }, radioSet().arc);
// [아래, 위, 변조, 이름, 송신 가능]
const ARC_BANDS = [[30, 87.975, 'FM', 'VHF/FM', true], [108, 117.975, 'AM', 'VOR/LOC', false], [118, 135.975, 'AM', 'VHF/AM ICAO', true],
  [136, 155.975, 'AM', 'VHF/AM MIL', true], [156, 173.975, 'FM', 'VHF/FM MAR', true], [225, 399.975, 'AM', 'UHF', true]];
const ARC_OP = ['OFF', 'TEST', 'TR+G', 'TR', 'ADF', 'CHNG PRST', 'ZRO'];
const ARC_FRQ = ['AJ/M', 'AJ', 'MAR', 'PRST', 'MAN', '243', '121'];
const ARC_PULL = { op: 'ZRO', frq: '121' };                    // 노브를 당겨야(PULL) 들어가는 자리
const ARC_CUR = [100, 10, 1, 0.1, 0.025];                      // 커서 자리 — 100MHz · 10MHz · 1MHz · 100kHz · 25kHz
const ARC_CUR_NAME = ['100M', '10M', '1M', '100K', '25K'];
const ARC_BIT = ['GO', 'PA', 'CU', 'FL', 'AT', 'AP', 'RT'];
const ARC_BIT_TXT = { GO: '정상', PA: '전력 증폭기 결함', CU: '안테나 변환기 결함', FL: '필터 결함', AT: '안테나 결함', AP: '어플리케 결함', RT: '송수신기 결함' };
const ARC_KEY = 'arc210';
const ARC_NPRE = 30;
// 프리셋(해경 운용 예 — 마음대로 바꿔 쓴다) · 해상 채널
const ARC_PRE_DEF = [243.0, 121.5, 278.4, 156.8, 123.45, 251.0, 282.8, 156.3, 156.45, 156.65, 126.2, 124.6, 129.05, 255.4, 340.2,
  264.6, 300.2, 311.0, 317.7, 225.0, 230.0, 235.0, 240.0, 245.0, 250.0, 255.0, 260.0, 265.0, 270.0, 275.0];
// 해상 채널 — 함정(SHIP) · 육상(SHORE) 주파수(02b-radio.js marineCh · 없는 채널은 16)
function arcMarFreq(ch, shore) { const m = marineCh(ch) || marineCh(16); return shore ? m.coast : m.ship; }
const ARC_MAR_CH = [...Array.from({ length: 28 }, (_, i) => i + 1), ...Array.from({ length: 29 }, (_, i) => i + 60)];
function _arcMk() { return { op: 'TR+G', frq: 'PRST', man: 121.5, ch: 1, mar: 16, shore: false, pre: ARC_PRE_DEF.slice(), edit: null,
  vol: 70, sqOff: false, cur: 2, test: 0, bit: 'GO', pull: { op: false, frq: false }, s833: false, htx: Array(5).fill(null), hstep: null, scanI: 0, scanT: 0 }; }
const arc = {};
ARC_UNITS.forEach(u => { arc[u] = _arcMk(); });
try {
  const v = lsJson(ARC_KEY, null);
  if (v) ARC_UNITS.forEach(u => {
    if (!v[u]) return;
    Object.assign(arc[u], v[u], { edit: null, test: 0, pull: { op: false, frq: false }, hstep: null, scanI: 0, scanT: 0 });
    if (!Array.isArray(arc[u].htx) || arc[u].htx.length !== 5) arc[u].htx = Array(5).fill(null);
    if (!ARC_OP.includes(arc[u].op)) arc[u].op = 'TR+G'; if (!ARC_FRQ.includes(arc[u].frq)) arc[u].frq = 'PRST';
    if (!Array.isArray(arc[u].pre)) arc[u].pre = ARC_PRE_DEF.slice();
    while (arc[u].pre.length < ARC_NPRE) arc[u].pre.push(ARC_PRE_DEF[arc[u].pre.length]);
    arc[u].ch = clamp(+arc[u].ch || 1, 1, ARC_NPRE);
  });
} catch (e) { _swallow(e); }
function _arcSave() { consoleSave(ARC_KEY, () => JSON.stringify(arc, (k, val) => (k === 'test' || k === 'pull' || k === 'edit' || k === 'hstep' || k === 'scanI' || k === 'scanT') ? undefined : val)); }

// 대역 · 칸 — 밖이면 움직인 쪽의 다음 대역 끝으로
function arcBand(f) { return f == null ? null : ARC_BANDS.find(([lo, hi]) => f >= lo - 1e-6 && f <= hi + 1e-6) || null; }
function arcSnap(f, dir = 1) {
  f = radioSnap(f, 0.025);
  if (arcBand(f)) return +f.toFixed(3);
  if (dir >= 0) { const b = ARC_BANDS.find(([lo]) => lo > f); return b ? b[0] : ARC_BANDS[0][0]; }
  const b = ARC_BANDS.slice().reverse().find(([, hi]) => hi < f); return b ? b[1] : ARC_BANDS[ARC_BANDS.length - 1][1];
}
// ── 8.33kHz 채널 간격(ICAO 118.000~136.975 · 수동 MAN 에서 LOAD/OFST 로 켠다) ──
//   실제 주파수 = 118 + k × 25/3 kHz · 채널 이름은 25kHz 칸마다 .005 · .010 · .015(예: 118.010 = 118.0083MHz) — 셈은 02b-radio.js com833Snap · com833Name
const ARC_833_LO = 118, ARC_833_HI = 136.975, ARC_833_KMAX = Math.round((ARC_833_HI + 0.02 - ARC_833_LO) / COM833_STEP);
function arcIn833(f) { return f != null && f >= ARC_833_LO - 1e-6 && f <= ARC_833_HI + 0.02; }
function arc833Snap(f) { return com833Snap(f, ARC_833_KMAX); }
// 지금 표시 · 셈에 쓰는 8.33 여부
function _arc833On(a) { return a.frq === 'MAN' && a.s833 && arcIn833(a.man); }
// ── 프리셋 22~25 = SCAN 목록 · 26~30 = 반이중(HDX — 수신 · 송신 주파수가 따로) ──
const ARC_SCAN = [22, 23, 24, 25], ARC_SCAN_DWELL = 1200;
function arcScanning(a) { return a.frq === 'PRST' && a.op !== 'CHNG PRST' && ARC_SCAN.includes(a.ch); }
// 훑는 중 지금 듣고 있는 채널 — 관제가 지켜보는 주파수에 닿으면 거기 멎는다(신호가 있다)
function arcScanCh(a) {
  if (!arcScanning(a)) return a.ch;
  const now = performance.now();
  const live = ch => { const f = a.pre[ch - 1]; try { return Number.isFinite(f) && atcIsWatchman(f); } catch (e) { return false; } };
  const cur = ARC_SCAN[a.scanI % ARC_SCAN.length];
  if (live(cur)) return cur;
  if (now - a.scanT > ARC_SCAN_DWELL) { a.scanI = (a.scanI + 1) % ARC_SCAN.length; a.scanT = now; }
  return ARC_SCAN[a.scanI % ARC_SCAN.length];
}
function arcHdx(a, ch = a.ch) { return a.frq === 'PRST' && ch >= 26 && ch <= 30; }
// 반이중 송신 주파수 — 따로 넣지 않았으면 해상 육상국 대역(160.6~162.0)은 −4.6MHz(함정 송신) · 그 밖은 수신과 같다
function arcHdxTx(a, ch = a.ch) {
  const t = a.htx[ch - 26]; if (Number.isFinite(t)) return t;
  const r = a.pre[ch - 1]; if (!Number.isFinite(r)) return null;
  return r >= 160.6 && r <= 162.05 ? +(r - 4.6).toFixed(3) : r;
}
function _arcTesting(a) { return a.op === 'TEST' && a.test > performance.now(); }
// 지금 쓰는 주파수(MHz) — 꺼졌거나 · 점검 · 지움 중이거나 AJ 면 null
function arcFreq(u = 'u1') {
  const a = arc[u]; if (!a || a.op === 'OFF' || a.op === 'TEST' || a.op === 'ZRO') return null;
  if (typeof panBrkOn === 'function' && !panBrkOn('ARC 210')) return null;          // 팬더 차단기(48c)
  if (a.frq === '243') return 243.0;
  if (a.frq === '121') return 121.5;
  if (a.frq === 'MAN') return a.man;
  if (a.frq === 'MAR') return arcMarFreq(a.mar, a.shore);
  if (a.frq === 'PRST') { const f = a.op === 'CHNG PRST' && a.edit !== null ? a.edit : a.pre[arcScanCh(a) - 1]; return Number.isFinite(f) ? f : null; }
  return null;                                                  // AJ · AJ/M — HAVE QUICK(도약 주파수)
}
// 듣는 장치(기종 무전의 rx) — 켜져 있고 ADF 가 아니면
function arcRxList(add) { ARC_UNITS.forEach(u => { const a = arc[u]; if (ARC_ON && a && a.op && a.op !== 'OFF' && a.op !== 'ADF') { const f = arcFreq(u); if (f) add(ARC_NAME[u], f); } }); }
function arcMod(f) { const b = arcBand(f); return b ? b[2] : '--'; }
// 장치 u('u1' · 'u2')의 송신 대상(기종 무전의 tx 가 부른다) · 없는 장치면 null
function arcTxTarget(u) {
  if (!ARC_ON || !ARC_UNITS.includes(u)) return null;
  const a = arc[u], name = ARC_NAME[u];
  let f = arcFreq(u);
  if (a && a.op !== 'CHNG PRST' && arcHdx(a)) f = arcHdxTx(a);     // 반이중 — 송신 주파수로
  else if (a && arcScanning(a)) { const c = arcScanCh(a); f = a.pre[c - 1]; }   // 훑다 멎은(또는 지금) 채널로 송신
  if (!a || a.op === 'OFF') return { name, ok: false, why: `${name} 전원이 꺼져 있습니다(작동 모드 OFF)` };
  if (typeof panBrkOn === 'function' && !panBrkOn('ARC 210')) return { name, ok: false, why: `${name} 차단기가 당겨져 있습니다` };
  if (a.op === 'TEST' || a.op === 'ZRO') return { name, ok: false, why: `${name} 가 ${a.op} 중입니다` };
  if (a.op === 'ADF') return { name, ok: false, why: `${name} ADF 자리는 쓰지 않습니다 — TR 또는 TR+G 로` };
  if (a.bit !== 'GO') return { name, ok: false, why: `${name} 자체 점검 결함(${a.bit} — ${ARC_BIT_TXT[a.bit]})` };
  if (a.frq === 'AJ') return { name, ok: false, why: 'AJ — NO APP(HAVE QUICK/SINCGARS 앱이 없습니다)' };
  if (f === null) return { name, ok: true, noAtc: true };       // AJ/M — 마스터 넷(관제 응답 없음)
  const b = arcBand(f);
  if (b && !b[4]) return { name, ok: false, why: `${f.toFixed(3)} 은 ${b[3]} 수신 전용 대역입니다` };
  let watch = false; try { watch = atcIsWatchman(f); } catch (e) { _swallow(e); }
  return { name, f, ok: true, noAtc: f >= 225 ? !watch : (f >= 156 && f < 174) || f < 88 };
}

// ── 조작 ──
// 노브 당기기(PULL) — 작동 모드 ZRO · 주파수 모드 121 · VOL 노브는 SQ OFF
function arcPull(u, k) {
  const a = arc[u]; if (!a) return;
  if (k === 'sq') { a.sqOff = !a.sqOff; }
  else {
    a.pull[k] = !a.pull[k];
    // 당긴 채 돌리지 않고 놓으면 그 자리에서 물러난다(ZRO · 121 에 걸려 있었다면 한 칸 안쪽으로)
    if (!a.pull[k] && k === 'op' && a.op === 'ZRO') a.op = 'CHNG PRST';
    if (!a.pull[k] && k === 'frq' && a.frq === '121') a.frq = '243';
  }
  _arcSave(); arcRender();
}
function arcKnob(u, k, d) {
  const a = arc[u]; if (!a) return;
  if (k === 'op' || k === 'frq') {
    const L = k === 'op' ? ARC_OP : ARC_FRQ, cur = k === 'op' ? a.op : a.frq;
    let i = clamp(L.indexOf(cur) + d, 0, L.length - 1);
    if (L[i] === ARC_PULL[k] && !a.pull[k]) { uiToast(`${ARC_PULL[k]} — 노브를 당긴(PULL) 뒤 돌립니다`, 'warn', 1500); i = L.indexOf(cur); }
    if (k === 'op') {
      if (a.op === 'OFF' && L[i] !== 'OFF') a.pull.frq = false;
      const was = a.op; a.op = L[i];
      if (a.op === 'TEST' && was !== 'TEST') a.test = performance.now() + 3000;
      if (a.op === 'ZRO' && was !== 'ZRO') { a.pre = Array(ARC_NPRE).fill(null); a.man = 243.0; a.edit = null; uiToast(`${ARC_NAME[u]} ZRO — 프리셋 · 설정을 모두 지웠습니다`, 'warn', 2000); }
      if (a.op !== 'CHNG PRST') { a.edit = null; a.hstep = null; }
    } else if (a.op !== 'OFF') { a.frq = L[i]; a.edit = null; }
  } else if (k === 'vol') a.vol = clamp(a.vol + d * 5, 0, 100);
  else if (a.op === 'OFF' || _arcTesting(a)) return;
  else if (k === 'crs') {                                       // CHAN/FREQ CRS 돌리기
    if (a.frq === 'MAR') { const i = ARC_MAR_CH.indexOf(a.mar); a.mar = ARC_MAR_CH[((i < 0 ? 0 : i) + d + ARC_MAR_CH.length) % ARC_MAR_CH.length]; }
    else if (a.frq === 'PRST' && a.op !== 'CHNG PRST') { a.ch = ((a.ch - 1 + d + ARC_NPRE) % ARC_NPRE) + 1; a.edit = null; }
    else if (a.frq === 'PRST' && a.op === 'CHNG PRST') {
      if (a.cur < 0) { a.ch = ((a.ch - 1 + d + ARC_NPRE) % ARC_NPRE) + 1; a.edit = null; }          // 커서가 채널 칸
      else { const f0 = a.edit !== null ? a.edit : (a.pre[a.ch - 1] || 243.0); a.edit = arcSnap(f0 + ARC_CUR[a.cur] * d, d); }
    } else if (a.frq === 'MAN') {
      if (_arc833On(a) && a.cur === ARC_CUR.length - 1) a.man = arc833Snap(a.man + COM833_STEP * d);   // 마지막 자리 = 8.33 한 칸
      else { a.man = arcSnap(a.man + ARC_CUR[Math.max(0, a.cur)] * d, d); if (a.s833 && arcIn833(a.man)) a.man = arc833Snap(a.man); }
    }
  }
  _arcSave(); arcRender();
}
// CHAN/FREQ CRS 누르기 · 커서(−) · 선택(▶) — CHNG PRST 에서는 채널 칸(−1)도 커서 자리
function arcCursor(u, d = 1) {
  const a = arc[u]; if (!a) return;
  const lo = a.op === 'CHNG PRST' && a.frq === 'PRST' ? -1 : 0, n = ARC_CUR.length - lo;
  a.cur = ((a.cur - lo + d) % n + n) % n + lo;
  _arcSave(); arcRender();
}
function arcAct(u, act) {
  const a = arc[u]; if (!a) return;
  if (act === 'crs') return arcCursor(u, 1);
  if (act === 'curL') return arcCursor(u, -1);
  if (act === 'curR') return arcCursor(u, 1);
  if (act === 'load') {                                         // LOAD/OFST
    if (a.op === 'CHNG PRST' && a.frq === 'PRST' && arcHdx(a) && a.hstep === 'tx') {        // 반이중 — 두 번째 LOAD 는 송신 주파수
      const t = a.edit !== null ? a.edit : arcHdxTx(a); a.htx[a.ch - 26] = t; a.edit = null; a.hstep = null;
      uiToast(`${ARC_NAME[u]} PRESET ${a.ch} HDX TX ← ${Number.isFinite(t) ? t.toFixed(3) : '---'}`, 'ok', 1600);
    } else if (a.op === 'CHNG PRST' && a.frq === 'PRST' && a.edit !== null) {
      a.pre[a.ch - 1] = a.edit; a.edit = null;
      uiToast(`${ARC_NAME[u]} PRESET ${String(a.ch).padStart(2, '0')} ← ${a.pre[a.ch - 1].toFixed(3)}${arcHdx(a) ? ' (RX) — 송신 주파수를 고치고 LOAD' : ''}`, 'ok', 1600);
      if (arcHdx(a)) { a.hstep = 'tx'; a.edit = arcHdxTx(a); }
    } else if (a.frq === 'MAR') a.shore = !a.shore;
    else if (a.frq === 'MAN' && arcIn833(a.man)) {                                          // ICAO 대역 — 25kHz ⇄ 8.33kHz
      a.s833 = !a.s833; a.man = a.s833 ? arc833Snap(a.man) : arcSnap(a.man, 1);
      uiToast(`${ARC_NAME[u]} 채널 간격 ${a.s833 ? '8.33' : '25'} kHz`, 'ok', 1400);
    }
  }
  _arcSave(); arcRender();
}

// ── 표시창 두 줄 — 'CHAN  FREQ/NET/TIME' 꼴 ──
function arcDisplay(u) {
  const a = arc[u], now = performance.now();
  if (!a || a.op === 'OFF' || (typeof panBrkOn === 'function' && !panBrkOn('ARC 210'))) return { l1: '', l2: '', off: true };
  if (a.op === 'TEST') return _arcTesting(a) ? { l1: 'TEST', l2: 'BIT IN PROGRESS' } : { l1: a.bit, l2: `TEST RESULT — ${ARC_BIT_TXT[a.bit]}` };
  if (a.op === 'ZRO') return { l1: 'ZERO', l2: 'PRESETS ERASED' };
  const f = arcFreq(u);
  const chTxt = a.frq === 'PRST' ? String(arcScanCh(a)).padStart(2, '0') : a.frq === 'MAR' ? 'M' + String(a.mar).padStart(2, '0') : '--';
  let l1;
  if (a.frq === 'AJ') l1 = 'NO APP';
  else if (a.frq === 'AJ/M') l1 = 'AJ/M NET 000.000';
  else if (f === null) l1 = '---.---';
  else l1 = _arc833On(a) ? com833Name(f).toFixed(3) : f.toFixed(3);
  const tags = [];
  if (a.frq === '121' || a.frq === '243') tags.push('GUARD');
  else tags.push(a.frq);
  if (a.frq === 'PRST') { if (a.ch >= 26) { const t = arcHdxTx(a); tags.push(a.hstep === 'tx' ? 'HDX TX▶LOAD' : `HDX TX ${Number.isFinite(t) ? t.toFixed(3) : '---'}`); } else if (a.ch >= 22) tags.push(a.op === 'CHNG PRST' ? 'SCAN LIST' : `SCAN ${ARC_SCAN.join('·')}`); }
  if (_arc833On(a)) tags.push('8.33');
  if (a.frq === 'MAR') tags.push(a.shore ? 'SHORE' : 'SHIP');
  if (f !== null) { const b = arcBand(f); tags.push(arcMod(f)); if (b && !b[4]) tags.push('RX ONLY'); }
  if (a.op === 'TR+G') tags.push('+G');
  if (a.op === 'ADF') tags.push('ADF N/U');
  if (a.op === 'CHNG PRST') tags.push(a.edit !== null ? 'CHNG ▶LOAD' : 'CHNG');
  tags.push(a.sqOff ? 'SQ OFF' : 'SQ ON');
  // 커서 자리(MAN · CHNG PRST) — 그 숫자 밑줄
  let curIdx = null;
  if ((a.frq === 'MAN' || (a.frq === 'PRST' && a.op === 'CHNG PRST')) && f !== null) curIdx = a.cur;
  return { ch: chTxt, l1, l2: tags.join(' '), curIdx, chCur: a.frq === 'PRST' && a.op === 'CHNG PRST' && a.cur < 0, edit: a.edit !== null, bitBad: a.bit !== 'GO', vol: a.vol, t: now };
}
// 주파수 글자에서 커서 자리(100M · 10M · 1M · 100K · 25K)의 글자 위치 — 'DDD.DDD'
function _arcCurSpan(txt, ci) {
  const s = txt.padStart(7, '0'), pos = [0, 1, 2, 4, 5][ci];
  if (pos == null) return txt;
  const w = ci === 4 ? 2 : 1;
  return `${s.slice(0, pos)}<u>${s.slice(pos, pos + w)}</u>${s.slice(pos + w)}`;
}

// ── 그리기(HTML) — data-arc="u1" 인 자리마다 같은 모양을 넣는다 ──
function arcUnitHtml(u) {
  const knob = (k, cls, t, pull) => `<div class="arc-kc"><div class="arc-knob ${cls}" data-arck="${u}:${k}" title="${t} — 왼쪽 − · 오른쪽 + · 휠"><i></i></div>` +
    (pull ? `<button class="arc-pull" data-arcb="${u}:pull:${pull}" title="노브 당기기(PULL) · 누르기(PUSH)">PULL</button>` : '') + '</div>';
  return `<div class="arc-u" data-arc="${u}"><div class="arc-name">AN/ARC-210 <small>${ARC_NAME[u]}</small></div>` +
    `<div class="arc-row arc-top">` +
      `<div class="arc-kw">${knob('vol', 'mid', 'VOL — 음량', 'sq')}<span>VOL / SQ OFF</span><b data-arcl="${u}:vol"></b></div>` +
      `<div class="arc-disp" data-arcd="${u}"></div>` +
      `<div class="arc-kw">${knob('crs', 'mid', 'CHAN/FREQ CRS — 돌리면 커서 자리 숫자 · PRST/MAR 은 채널')}<button class="arc-pull" data-arcb="${u}:crs" title="누르면(PUSH) 커서가 다음 자리로">PUSH</button><span>CHAN/FREQ CRS</span></div>` +
    `</div>` +
    `<div class="arc-row arc-bt"><button data-arcb="${u}:load" title="LOAD — CHNG PRST 값을 채널에 · MAR 에서는 SHORE/SHIP">LOAD/OFST</button>` +
      `<button data-arcb="${u}:curL" title="커서 −">−</button><button data-arcb="${u}:curR" title="선택 ▶">▶</button></div>` +
    `<div class="arc-row">` +
      `<div class="arc-kw">${knob('op', 'big', '작동 모드(OFF · TEST · TR+G · TR · ADF · CHNG PRST · ZRO)', 'op')}<span>MODE</span><b data-arcl="${u}:op"></b></div>` +
      `<div class="arc-kw">${knob('frq', 'big', '주파수 모드(AJ/M · AJ · MAR · PRST · MAN · 243 · 121)', 'frq')}<span>FREQ MODE</span><b data-arcl="${u}:frq"></b></div>` +
    `</div></div>`;
}
function arcRender() {
  if (!ARC_ON) return;
  ARC_UNITS.forEach(u => {
    const a = arc[u], D = arcDisplay(u);
    let html = '';
    if (!D.off) {
      const l1 = D.curIdx != null ? _arcCurSpan(D.l1, D.curIdx) : D.l1;
      html = `<em>CHAN <i class="${D.chCur ? 'cur' : ''}">${D.ch || '--'}</i> FREQ/NET/TIME</em><b>${l1}</b><span>${D.l2}</span>`;
    }
    document.querySelectorAll(`[data-arcd="${u}"]`).forEach(e => {
      if (e.innerHTML !== html) e.innerHTML = html;
      e.classList.toggle('off', !!D.off); e.classList.toggle('edit', !!D.edit); e.classList.toggle('bad', !!D.bitBad && a.op === 'TEST');
    });
    const set = (k, t) => document.querySelectorAll(`[data-arcl="${u}:${k}"]`).forEach(e => { if (e.textContent !== t) e.textContent = t; });
    set('frq', a.frq); set('op', a.op); set('vol', `${a.vol}%${a.sqOff ? ' · SQ OFF' : ''}`);
    const rot = (k, i, n) => document.querySelectorAll(`[data-arck="${u}:${k}"] i`).forEach(e => e.style.setProperty('--a', `${(i / Math.max(1, n - 1) - 0.5) * 240}deg`));
    rot('frq', ARC_FRQ.indexOf(a.frq), ARC_FRQ.length); rot('op', ARC_OP.indexOf(a.op), ARC_OP.length); rot('vol', a.vol, 101);
    document.querySelectorAll(`[data-arcb="${u}:pull:sq"]`).forEach(e => e.classList.toggle('on', a.sqOff));
    document.querySelectorAll(`[data-arcb="${u}:pull:op"]`).forEach(e => e.classList.toggle('on', a.pull.op));
    document.querySelectorAll(`[data-arcb="${u}:pull:frq"]`).forEach(e => e.classList.toggle('on', a.pull.frq));
  });
}
// 자리 안을 채우고 누름 · 노브를 단다(같은 자리는 한 번만)
function arcMount(host) {
  if (!host || host.dataset.arcMounted) return;
  host.dataset.arcMounted = '1';
  const units = (host.dataset.arcUnits || ARC_UNITS.join(',')).split(',');
  host.innerHTML = units.map(arcUnitHtml).join('');
  host.addEventListener('click', e => {
    const b = e.target.closest('[data-arcb]'); if (!b) return;
    e.stopPropagation(); const [u, act, k] = b.dataset.arcb.split(':');
    if (act === 'pull') arcPull(u, k); else arcAct(u, act);
  });
  host.querySelectorAll('[data-arck]').forEach(kn => {
    const repeat = holdRepeat(kn);
    const [u, k] = kn.dataset.arck.split(':');
    const dir = e => { const r = kn.getBoundingClientRect(); return e.clientX < r.left + r.width / 2 ? -1 : 1; };
    kn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const d = dir(e); arcKnob(u, k, d); repeat(() => arcKnob(u, k, d), 130, 420); });
    kn.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); arcKnob(u, k, e.deltaY > 0 ? -1 : 1); }, { passive: false });
  });
  arcRender();
}
// 위 창 탭 'ARC-210'(왼쪽 · 가운데 · 오른쪽 · 아래 창 어디에나)
if (ARC_ON) {
  // 창(탭)은 CN-235 만 — 팬더는 하부 콘솔(48d)의 ARC-210 을 눌러 크게 본다
  const arcTab = acScrOk('arc');
  if (arcTab) window.EXTRA_WRAPS = Object.assign(window.EXTRA_WRAPS || {}, { arc: 'arc-wrap' });
  const R = document.getElementById('right-panel');
  if (arcTab && R && !document.getElementById('arc-wrap')) {
    const d = document.createElement('div'); d.id = 'arc-wrap'; d.className = 'page-content page-hidden arc-wrap';
    d.innerHTML = '<div class="arc-host"></div>'; R.appendChild(d); arcMount(d.querySelector('.arc-host'));
  }
  if (arcTab) [['left-tabs', 'left'], ['mid-tabs', 'mid'], ['page-tabs', 'right'], ['bot-tabs', 'bot']].forEach(([id, side]) => {
    const row = document.getElementById(id); if (!row || row.querySelector('.page-tab[data-sel="arc"]')) return;
    const b = document.createElement('button'); b.className = 'page-tab'; b.dataset.sel = 'arc'; b.dataset.short = 'ARC';
    b.dataset.act = 'selectPanel'; b.dataset.arg = JSON.stringify([side, 'arc']); b.textContent = 'ARC-210'; b.title = 'AN/ARC-210 V/UHF 무전기';
    row.insertBefore(b, row.querySelector('.tab-act') || null);
  });
  try { if (arcTab && typeof SIMPLE_SCREENS !== 'undefined' && !SIMPLE_SCREENS.some(x => x[0] === 'arc')) SIMPLE_SCREENS.push(['arc', 'ARC-210']); } catch (e) { _swallow(e); }
  try { applyPanels(); } catch (e) { _swallow(e); }
  // CN-235 — CONSOLE 의 V/UHF 칸을 누르면 ARC-210 둘(V/U1 · V/U2)을 띄움 창으로(따로 창 · 탭은 두지 않는다)
  // 팬더 하부 콘솔 — 다른 파일이 만든 자리(data-arc-host)도 채운다 · TEST 가 끝나면 결과로 바뀌게 되그린다
  document.querySelectorAll('[data-arc-host]').forEach(arcMount);
  setInterval(() => { try { document.querySelectorAll('[data-arc-host]').forEach(arcMount); arcRender(); } catch (e) { _swallow(e); } }, 500);
}
// 띄움 창 — ARC-210(CN-235 V/U1 · V/U2) · 바깥을 누르거나 ✕ · Esc 로 닫는다
function arcPop(open = true) {
  let d = document.getElementById('arc-pop');
  if (!open) { if (d) d.remove(); return; }
  if (d) return;
  d = document.createElement('div'); d.id = 'arc-pop';
  d.innerHTML = '<div class="arc-pop-box"><div class="arc-pop-t">AN/ARC-210 V/UHF<button type="button" class="arc-pop-x" title="닫기(Esc)">✕</button></div><div class="arc-host" data-arc-host></div></div>';
  d.addEventListener('pointerdown', e => { if (e.target === d || e.target.closest('.arc-pop-x')) { e.preventDefault(); arcPop(false); } });
  document.body.appendChild(d);
  try { arcMount(d.querySelector('[data-arc-host]')); arcRender(); } catch (e) { _swallow(e); }
}
appEscOn(() => { if (document.getElementById('arc-pop')) arcPop(false); });
try { appRegister({ arcPop }); } catch (e) { _swallow(e); }
