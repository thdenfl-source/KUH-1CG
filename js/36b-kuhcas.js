// ══════════ KUH-1CG CAS 목록 — 교범 '주의경고정보(CAS)' 시현 조건 1/9 ~ 9/9 · Visual 목록(3/4) · Aural 목록(4/4) ══════════
//   MFD 에 시현하는 메시지: 경고(적) 10 · 주의(황) 68 · 조언(녹) 16 = 94(SDS 31-50-04 · 한 번에 20줄 · 경고 → 주의 → 조언 차례).
//   예전 'HOOK OPEN' · 'HOOK ARMED'(화물 고리)는 SDS 94 목록에 없어 뺐다(교범 보완 Part A ⑧).
//   [글, 등급 W·C·A, 시현 조건, 넣는 곳]
//     넣는 곳 'flt' — 교관이 🎬 시나리오 → 🚨 비상절차 → ⚠ CAS 고장에서 넣고 뺀다(기체에 없는 계통 고장)
//     넣는 곳 'auto' — 스위치 · 계통 상태 · 다른 고장 창(화재 · 전기 · AFCS · 엔진)이 저절로 띄운다 — 03-pfd.js pfdMsgs
//   고장을 넣으면 그 메시지가 등급에 맞춰 뜬다(점멸 · MWP · 음성은 03-pfd.js CAS 가 맡는다).
//   일부는 계통에도 걸린다 — 1 · 2 HYD PUMP(그 유압 1,500psi) · APU FAIL(APU 멈춤) · BATT TEMP(배터리 75°C) · 1 · 2 GEN · TRU(전기 고장으로)
const KUH_CAS = [
  // ── 경고(적) 10 ──
  ['MGB TOT P', 'W', '메인기어박스 윤활장치 압력이 6 psi 이하 — LAND AS SOON AS POSSIBLE · 75 KIAS · EMER APU START', 'flt'],
  ['AFCS FAIL', 'W', 'APM1 · APM2 의 하드웨어/소프트웨어 및 기능 결함, 전원 공급 결함', 'auto'],
  ['1 ENGINE FIRE', 'W', '1번 엔진 화재 감지', 'auto'],
  ['2 ENGINE FIRE', 'W', '2번 엔진 화재 감지', 'auto'],
  ['APU FIRE', 'W', 'APU 화재 감지', 'auto'],
  ['MGB FIRE', 'W', '메인기어박스 격실에 화재 감지', 'flt'],
  ['LOW ALTITUDE', 'W', '레이더 고도계나 기압 고도계에 의한 저고도 탐지(DH 아래)', 'auto'],
  ['1 ENG OUT', 'W', '엔진 1 정지', 'auto'],
  ['2 ENG OUT', 'W', '엔진 2 정지', 'auto'],
  ['LOW ROTOR RPM', 'W', 'NR 회전수 76 ~ 97 %', 'auto'],
  // ── 주의(황) 68 ──
  ['1 GEN', 'C', 'GEN 1 S/W OFF, GEN 1 고장, GCU1 고장', 'flt'],
  ['2 GEN', 'C', 'GEN 2 S/W OFF, GEN 2 고장, GCU2 고장', 'flt'],
  ['1 TRU', 'C', '1TRU S/W OFF, 1TRU 고장, TRU 오동작에 따른 EMB1 보호 기능 동작', 'flt'],
  ['2 TRU', 'C', '2TRU S/W OFF, 2TRU 고장, TRU 오동작에 따른 EMB2 보호 기능 동작', 'flt'],
  ['BATT LOW', 'C', '배터리 전압이 22 V DC 미만', 'auto'],
  ['BATT TEMP', 'C', '배터리 온도가 71 °C 초과', 'flt'],
  ['1 RSVR LOW', 'C', 'No.1 유압 저장조 유량이 1.3 ~ 1.7 ℓ 미만', 'flt'],
  ['2 RSVR LOW', 'C', 'No.2 유압 저장조 유량이 1.3 ~ 1.7 ℓ 미만', 'flt'],
  ['HYD TEMP', 'C', '유압유 온도가 115 ~ 125 °C 초과', 'flt'],
  ['1 HYD PUMP', 'C', 'No.1 주 유압 펌프 압력이 2,200 psi 미만', 'flt'],
  ['2 HYD PUMP', 'C', 'No.2 주 유압 펌프 압력이 2,200 psi 미만', 'flt'],
  ['1 M/R ACT', 'C', 'No.1 메인로터 유압 압력이 1,800 ~ 2,200 psi 미만 또는 밸브 고장', 'flt'],
  ['2 M/R ACT', 'C', 'No.2 메인로터 유압 압력이 1,800 ~ 2,200 psi 미만 또는 밸브 고장', 'flt'],
  ['1 T/R ACT', 'C', 'No.1 테일로터 유압 압력이 1,800 ~ 2,200 psi 미만 또는 밸브 고장', 'flt'],
  ['2 T/R ACT', 'C', 'No.2 테일로터 유압 압력이 1,800 ~ 2,200 psi 미만 또는 밸브 고장', 'flt'],
  ['1 F/L FILT', 'C', 'No.1 연료 공급 라인 필터 막힘으로 연료 차등 압력이 2 ~ 3 psi 초과', 'flt'],
  ['2 F/L FILT', 'C', 'No.2 연료 공급 라인 필터 막힘으로 연료 차등 압력이 2 ~ 3 psi 초과', 'flt'],
  ['1 F/L PRES', 'C', 'No.1 엔진 연료 공급 라인 압력이 5 ± 0.5 psi 이하(승압 펌프 멈춤) — 경사 30° · 기압고도 5,000 ft 넘지 않는다 · X-FEED 뒤 PRACTICABLE(둘이면 POSSIBLE)', 'auto'],
  ['2 F/L PRES', 'C', 'No.2 엔진 연료 공급 라인 압력이 5 ± 0.5 psi 이하(승압 펌프 멈춤) — 경사 30° · 기압고도 5,000 ft 넘지 않는다 · X-FEED 뒤 PRACTICABLE(둘이면 POSSIBLE)', 'auto'],
  ['1 FUEL LOW', 'C', '좌측 연료탱크 연료량이 156 ± 10 lb 이하 시 점멸 — 급기동 금지 · 착륙 피치 10° 이내', 'auto'],
  ['2 FUEL LOW', 'C', '우측 연료탱크 연료량이 163 ± 10 lb 이하 시 점멸 — 급기동 금지 · 착륙 피치 10° 이내', 'auto'],
  ['MGB TEMP', 'C', 'MGB 오일온도가 128 °C 초과', 'flt'],
  ['IGB TEMP', 'C', 'IGB 오일 온도가 -15 °C 미만이거나 110 °C 초과', 'flt'],
  ['TGB TEMP', 'C', 'TGB 오일 온도가 -25 °C 미만이거나 94 °C 초과', 'flt'],
  ['CHIP DETECT MGB M', 'C', 'MGB 철분 탐지', 'flt'],
  ['CHIP DETECT MGB B', 'C', 'MGB 철분 탐지', 'flt'],
  ['CHIP DETECT TGB B', 'C', 'TGB 철분 탐지', 'flt'],
  ['CHIP DETECT IGB B', 'C', 'IGB 철분 탐지', 'flt'],
  ['RTR BRK ON', 'C', 'Rotor Brake 작동기 작동', 'flt'],
  ['MGB EM P', 'C', 'MGB 비상 펌프 오일 압력이 32 psi 이하(메인펌프 50 psi 이상일 때) 또는 14.5 psi 이하(메인펌프 50 psi 이하일 때) — 75 KIAS · LAND AS SOON AS PRACTICABLE (FLM 3.1 CAS Rev.006 · SDS 63-40-00 p.7)', 'flt'],
  ['MGB MAIN P', 'C', 'MGB 메인펌프 오일 압력이 50 psi 이하 — MGB T/P 확인 · 120 °C 넘으면 75 KIAS · PRACTICABLE · 자동회전(급강하) 중 잠깐 50 아래는 MGB T ≤ 120 °C · P ≥ 6 psi 로 일정하면 비행 계속(FLM 3.4 · CL p.66)', 'flt'],
  ['T/R CABLE', 'C', '4개의 테일로터 케이블 중 1개 이상 절단', 'flt'],
  ['COLL LINK', 'C', '컬렉티브 1, 2의 링크 결함', 'auto'],
  ['PITOT HEAT', 'C', '피토 히터 1, 2 중 1개 이상 고장(PITOT HEAT 스위치 OFF 도)', 'flt'],
  ['1 FADEC', 'C', 'FADEC1 고장, ENG1 FAIL FIX: PFL, ENG1 FIX-PWR FAIL: PFL, FADEC1 TEMP HIGH: PFL', 'auto'],
  ['1 ENG FAULT', 'C', 'ENG1 PWR LIMIT(TQ신호 상실): PFL, ENG1 TRAN LIMIT: PFL, ENG1 H-START S-DOWN: PFL, ENG1 OS S-DOWN: PFL', 'auto'],
  ['1 ENG OIL P', 'C', 'No.1 엔진 오일 압력이 20 psi 미만 또는 200 psi 초과, 오일 필터 바이패스 시', 'flt'],
  ['1 ENG CHIP', 'C', 'No.1 엔진 금속 조각 검출', 'flt'],
  ['1 ENG FUEL P', 'C', 'No.1 엔진 연료 저압력(9 psi 미만)', 'flt'],
  ['1 ENG OIL T', 'C', 'No.1 엔진 오일 고온 발생(150 °C 초과)', 'flt'],
  ['1 ENG F/FLT', 'C', 'No.1 엔진 연료 필터 바이패스', 'flt'],
  ['1 INLET A/I', 'C', 'No.1 엔진 흡입구 방빙 시스템 결함. 3개 중 1개 이상의 온도 감지기가 112 °C 이상 감지 시', 'flt'],
  ['2 FADEC', 'C', 'FADEC2 고장, ENG2 FAIL FIX: PFL, ENG2 FIX-PWR FAIL: PFL, FADEC2 TEMP HIGH: PFL', 'auto'],
  ['2 ENG FAULT', 'C', 'ENG2 PWR LIMIT(TQ신호 상실): PFL, ENG2 TRAN LIMIT: PFL, ENG2 H-START S-DOWN: PFL, ENG2 OS S-DOWN: PFL', 'auto'],
  ['2 ENG OIL P', 'C', 'No.2 엔진 오일 압력이 20 psi 미만 또는 200 psi 초과, 오일 필터 바이패스 시', 'flt'],
  ['2 ENG CHIP', 'C', 'No.2 엔진 금속 조각 검출', 'flt'],
  ['2 ENG FUEL P', 'C', 'No.2 엔진 연료 저압력(9 psi 미만)', 'flt'],
  ['2 ENG OIL T', 'C', 'No.2 엔진 오일 고온 발생(150 °C 초과)', 'flt'],
  ['2 ENG F/FLT', 'C', 'No.2 엔진 연료 필터 바이패스', 'flt'],
  ['2 INLET A/I', 'C', 'No.2 엔진 흡입구 방빙 시스템 결함. 3개 중 1개 이상의 온도 감지기가 112 °C 이상 감지 시', 'flt'],
  ['APU FAIL', 'C', 'APU 결함에 의한 APU 자동 정지 시', 'flt'],
  ['APU OIL TEMP', 'C', 'APU 오일온도가 163 °C 초과 시', 'flt'],
  ['ICE DETECD', 'C', 'BLADE DEICE POWER 스위치 OFF 상태에서 착빙이 감지됨', 'auto'],
  ['MR DIC FAIL', 'C', '메인로터 가열 매트 5개의 Zone 중 2개 이상 결함', 'flt'],
  ['MR DIC FAULT', 'C', '메인로터 가열 매트 5개의 Zone 중 1개 결함', 'flt'],
  ['TR DIC FAIL', 'C', '테일로터 가열 매트 결함', 'flt'],
  ['WINDSHIELD LH FAIL', 'C', '좌측 윈드실드 방빙장치 고장', 'flt'],
  ['WINDSHIELD RH FAIL', 'C', '우측 윈드실드 방빙장치 고장', 'flt'],
  ['COWLING UNLOCK', 'C', '카울링 잠금 해제', 'flt'],
  ['AUX-P', 'C', '보조 연료 탱크 이송펌프 고장', 'flt'],
  ['AUX-C', 'C', '주 연료(AUX 제외) 1,800 lb 이하인데 보조탱크에 100 lb 이상 남은 채 30초 넘음 — AUX1 · AUX2 XFER ON(18-system.js FUEL_AUXC)', 'auto'],
  ['STALL', 'C', '실속(STALL) — 음성 "STALL, STALL"', 'flt'],
  ['IAS', 'C', '속도 한계(VNE) 초과 — 음성 "AIRSPEED, AIRSPEED"', 'auto'],
  ['WIRE CUTTER', 'C', '와이어 커터 결함', 'flt'],
  ['CABIN DOOR OPEN LH', 'C', '좌측 객실 문 열림', 'flt'],
  ['CABIN DOOR OPEN RH', 'C', '우측 객실 문 열림', 'flt'],
  ['R-FUEL', 'C', '귀환 연료(BINGO) 도달 — 음성 "BINGO, BINGO"', 'auto'],
  ['BLADE', 'C', '블레이드 결함 — 음성 "BLADE, BLADE"', 'flt'],
  // ── 조언(녹) 16 ──
  ['APU GEN', 'A', 'APU 발전기 연결', 'auto'],
  ['APU ON', 'A', 'APU 작동', 'auto'],
  ['EXT PWR', 'A', '외부 전원(AC GPU) 연결', 'auto'],
  ['1 ENG STRT', 'A', '1번 엔진 시동 중', 'auto'],
  ['2 ENG STRT', 'A', '2번 엔진 시동 중', 'auto'],
  ['E-PUMP ON', 'A', '비상 유압 펌프(EMERG PUMP) 작동', 'auto'],
  ['PRK ON', 'A', '파킹 브레이크 걸림', 'auto'],
  ['NLG LOCK', 'A', '앞바퀴 잠금', 'auto'],
  ['SRCH LT ON', 'A', '서치라이트 켜짐', 'auto'],
  ['LDG LT ON', 'A', '착륙등 켜짐', 'auto'],
  ['FIRE EXTG M', 'A', 'MAIN 소화기 방출', 'auto'],
  ['FIRE EXTG R', 'A', 'RESERVE 소화기 방출', 'auto'],
  ['1 ENG A/I ON', 'A', '1번 엔진 흡입구 방빙 작동', 'auto'],
  ['2 ENG A/I ON', 'A', '2번 엔진 흡입구 방빙 작동', 'auto'],
  ['FUEL XFEED', 'A', '연료 교차 공급', 'auto'],
  ['EMER FLOATS ARMED', 'A', '비상 부주 ARMED', 'auto'],
];
const KUH_CAS_COL = { W: '#ff3030', C: '#ffb000', A: '#22e022' };
// 등급 표(03-pfd.js casLevel) — 목록의 경고 · 조언을 더한다(같은 이름은 Set 이 하나로)
KUH_CAS.forEach(([t, l]) => { if (l === 'W') CAS_W.add(t); else if (l === 'A') CAS_A.add(t); });
// 교관이 넣은 고장 — 글 → true
const kuhCasFlt = new Set();
// 전기 고장 창과 같은 것을 쓰는 이름(GEN · TRU — 36-kuhsys.js elecFault 로 넣으면 전기 화면 · 버스도 함께 바뀐다)
const _KC_ELEC = { '1 GEN': ['gen1', 'UV'], '2 GEN': ['gen2', 'UV'], '1 TRU': ['tru1', true], '2 TRU': ['tru2', true] };
function kuhCasFltSet(t, on) {
  const e = _KC_ELEC[t];
  if (e) { try { elecFaultSet(e[0], on ? e[1] : (e[0].startsWith('gen') ? null : false)); if (!on && e[0].startsWith('gen')) elecGcu.trip[+e[0].slice(3)] = false; } catch (er) { _swallow(er); } }
  if (on) kuhCasFlt.add(t); else kuhCasFlt.delete(t);
  try { fdrNote(`CAS 고장 ${on ? '넣음' : '뺌'} — ${t}`, on ? 'warn' : ''); } catch (er) { _swallow(er); }
  _kcRender();
}
function kuhCasFltOn(t) { return kuhCasFlt.has(t); }
function kuhCasFltClear() { [...kuhCasFlt].forEach(t => kuhCasFltSet(t, false)); }
// 넣은 고장이 띄우는 메시지(03-pfd.js pfdMsgs) — GEN · TRU 는 전기 고장으로 넣어 elecCas · pfdMsgs 가 띄운다
function kuhCasMsgs() {
  if (!acIs('aw189')) return [];
  const out = [];
  KUH_CAS.forEach(([t, l]) => { if (kuhCasFlt.has(t) && !_KC_ELEC[t] && t !== 'BATT TEMP') out.push({ t, c: KUH_CAS_COL[l] }); });
  return appHookPipe('kuhCasMsgs', out);   // MGB 오일 압력 모형(36g-kuhsys2.js)
}

// ── ⚠ CAS 고장 창(🎬 시나리오 → 🚨 비상절차) ──
const _kcWin = appModal('kcas-wrap', {
  cls: 'diag-like', attr: 'kc',
  onClick(v) {
    if (v === 'clear') kuhCasFltClear();
    else if (v.startsWith('t:')) { const t = v.slice(2); kuhCasFltSet(t, !kuhCasFlt.has(t)); }
    _kcRender();
  },
  onOpen: () => _kcRender(),
});
function toggleKuhCasPanel() { _kcWin.toggle(); }
function _kcRender() {
  const w = document.getElementById('kcas-wrap'); if (!w || w.style.display !== 'flex') return;
  const grp = (l, name) => {
    const rows = KUH_CAS.filter(x => x[1] === l && x[3] === 'flt');
    return `<div class="set-note" style="margin:8px 0 4px;color:${KUH_CAS_COL[l]}"><b>${name} — 고장 ${rows.length}</b></div><div style="display:flex;flex-wrap:wrap;gap:4px">` +
      rows.map(([t, , d]) => `<button class="sim-btn${kuhCasFlt.has(t) ? ' on' : ''}" data-kc="t:${escHtml(t)}" title="${escHtml(d)}" style="font-size:11px;padding:4px 6px">${escHtml(t)}</button>`).join('') + '</div>';
  };
  const n = kuhCasFlt.size;
  w.innerHTML = `<div class="set-box diag-box"><div class="set-bar"><b>⚠ CAS 고장(흰수리 · 교범 시현 조건)</b><button class="sim-btn" data-kc="x">✕</button></div>
    ${!acIs('aw189') ? '<div class="set-note">흰수리(KUH-1CG) 계통 메시지입니다 — 다른 기종에서는 띄우지 않습니다.</div>' : ''}
    ${grp('W', '경고(적)')}${grp('C', '주의(황)')}${grp('A', '조언(녹)')}
    <div class="set-row" style="margin-top:8px"><span>넣은 고장 ${n}</span><div><button class="sim-btn" data-kc="clear">모두 빼기</button></div></div>
    <div class="set-note">단추를 누르면 그 고장이 들어가 PFD CAS 창에 등급색으로 뜹니다(점멸 · MWP · 음성 — 승인은 MWP · 소프트키 12). 단추 위에 손을 올리면 교범 시현 조건.
    엔진 화재 · APU 화재는 🔥 화재 · 소화 · AFCS FAIL · COLL LINK 는 AFCS 고장 · ENG OUT 은 엔진 고장 · 나머지 '저절로' 메시지는 스위치와 계통 상태가 띄웁니다.</div></div>`;
}
try { appRegister({ toggleKuhCasPanel, kuhCasFltSet, kuhCasFltClear }); } catch (e) { _swallow(e); }
SCN_EMG.push(['⚠ CAS 고장(흰수리)', 'toggleKuhCasPanel', () => kuhCasFlt.size ? `${kuhCasFlt.size}건 ON` : '']);
