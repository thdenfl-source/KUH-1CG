'use strict';
// ══════════════════════════════════════════════════════
// AFCS 가용성 — 하부 콘솔 AFCAU(⑯) · RCU(⑰ AHRS 패널의 FCP · AHRS · ADC 노브) · 전원(상부 콘솔 전기 계통 18-system.js elecState)
//   AP1 · AP2 OFF(AFCAU 버튼을 눌러 OFF 글씨가 켜짐)  → 그 APM 꺼짐 · CAS '1 APM OFF' · '2 APM OFF'(황)
//   AP1 · AP2 는 주 · 예비 — 하나만 살아 있어도 상위모드 · 자세유지(ASE)를 모두 쓴다(DEGRADED 아님)
//   둘 다 OFF                                        → AP OFF — 상위모드 · 자세유지 · SAS 모두 없다(안정 증대 없음 · FMA 세 칸 황색 OFF)
//                                                       흰수리 · S-92 · 팬더는 자세가 제자리에 서지 않고 벗어나 커진다(14d-simaero.js aeroUnaugStep)
//   TRIM FEEL COL REL                                → 컬렉티브 축 SAS(ALT · CR.HT · VS · GA · G/S 풀림)
//   TRIM FEEL CYC REL                                → 롤/요 · 피치 축 SAS(HDG · NAV · IAS · GSPD 풀림)
//   AUTO TRIM YAW · ROLL · PITCH → HOVER FOLLOW 만 맡는다(14-simmode.js aseHoverFollow) — 꺼도 SAS · DEGRADED 가 아니다
//   RCU AHRS 1 · 2 → 'BOTH ON AHRS1 · 2'(황) · BACKUP(또는 AHRS 둘 다 CUT) → 세 축 SAS · 'AHRS BACKUP'
//   RCU ADC  1 · 2 → 'BOTH ON ADC1 · 2'(황)  · BACKUP → 대기 자료를 쓰는 ALT · IAS · VS · GA 풀림 · 'ADC BACKUP'
//   위 가운데 하나라도 걸리면(AP 하나는 살아 있고) 'AFCS DEGRADED'(황)
//   세 축이 모두 살아 있으면(SAS 가 아니면) ASE(안정화 — 14-simmode.js aseOn)가 돌고, HOVER FOLLOW 는 AUTO TRIM 도 켜져 있어야 한다
//   DC 전원 없음 → 'AFCS FAIL'(적) · FMA 세 칸 모두 꺼짐
// FMA(03-pfd.js drawFMA)는 afcsAxes() 로 SAS 칸을 그리고, 모드가 바뀌면 10초 동안 귀퉁이 상자를 깜빡인다.

function _afOv(id, d) { try { const v = ovhdGet(id); return v === undefined ? d : v; } catch (e) { return d; } }
function afcsAxes() {
  const dc = pwrDc();
  const off = id => _afOv(id, 'OUT') === 'IN';               // AFCAU 의 눌러 두는 버튼 — 들어가면 OFF · REL 글씨가 켜진다
  // 고장(36-kuhsys.js afcsFault · afcsPft) — APM 내부 결함 · P FLT TEST 5회 실패 잠김
  const F = typeof afcsFault !== 'undefined' ? afcsFault : null, lock = typeof afcsPft !== 'undefined' && afcsPft.lock;
  const ap1 = dc && !off('ap1') && !(F && F.apm1), ap2 = dc && !off('ap2') && !(F && F.apm2);
  const fail = !dc || lock || !!(F && F.apm1 && F.apm2), apOff = !ap1 && !ap2;
  const ahrsBk = _afOv('ahrsSel', 'N') === 'BACKUP' || (off('ahrs1Cut') && off('ahrs2Cut'));
  const adcBk = _afOv('adcSel', 'N') === 'BACKUP';
  const colRel = off('tfCol'), cycRel = off('tfCyc');
  const all = apOff || ahrsBk;
  // 한 축의 SEMA 둘 고장 → 그 축만 SAS · COLL LINK → 컬렉티브 축만 · SEMA2 하나 → 그 축 기능 저하(황)
  const sb = F ? F.semaBoth : {}, s2 = F ? F.sema2 : {};
  const sas = [all || colRel || !!sb.C || !!(F && F.collLink), all || cycRel || !!sb.YR, all || cycRel || !!sb.P];   // 컬렉티브 · 롤/요 · 피치
  const degraded = !fail && !apOff && (ahrsBk || adcBk || colRel || cycRel || !!(s2.C || s2.YR || s2.P || sb.C || sb.YR || sb.P));
  // 축 상실(교범 보완 ⑨ · FLM 3.8.5~3.8.9) — 한 축 SEMA 둘 · COLL LINK → PFD 그 칸 적색 10초 점멸 뒤 황색 · SEMA2 하나 → 황색
  const lost = [!!sb.C || !!(F && F.collLink), !!sb.YR, !!sb.P];
  // 130 KIAS 이내(1.2.2) — AFCS FAIL · 축 상실 · SEMA 고장
  const vne130 = fail || lost.some(Boolean) || !!(s2.C || s2.YR || s2.P);
  // 걸이 'afcsAxes' — 흰수리 ADC 자료 없음(adLost — ALT · IAS · VS · GA 풀림) · MC 1 · 2 고장(upLost — 상위모드 모두 풀림) · 36l-kuhsys5.js
  return appHookPipe('afcsAxes', { dc, fail, ap1, ap2, apOff, ahrsBk, adcBk, sas, degraded, lost, vne130 });
}
// AP OFF 무안정 기종인가(흰수리 · S-92 · 팬더 — TUNE.aeroAc unP) — AP1 · AP2 모두 OFF 면 FMA 가 SAS 가 아니라 OFF 를 띄운다
function afcsUnaugAc() { const A = TUNE.aeroAc[AC_TYPE]; return !acB206() && !!(A && A.unP > 0); }   // Bell 206 · R22 는 AFCS 가 없어 늘 무안정(14d) — AP OFF 기종이 아니다
// CAS 메시지(PFD 메시지 시현창 — 03-pfd.js pfdMsgs 가 맨 위에 넣는다)
function afcsCas() {
  const A = afcsAxes(), out = [], AMB = '#ffb000';
  if (A.fail) out.push({ t: 'AFCS FAIL', c: '#ff3030' });
  else {
    if (!A.ap1) out.push({ t: '1 APM OFF', c: AMB });
    if (!A.ap2) out.push({ t: '2 APM OFF', c: AMB });
    if (A.degraded) out.push({ t: 'AFCS DEGRADED', c: AMB });
  }
  const ah = _afOv('ahrsSel', 'N'), ad = _afOv('adcSel', 'N');
  if (ah === '1' || ah === '2') out.push({ t: `BOTH ON AHRS${ah}`, c: AMB });
  if (A.ahrsBk) out.push({ t: 'AHRS BACKUP', c: AMB });
  if (ad === '1' || ad === '2') out.push({ t: `BOTH ON ADC${ad}`, c: AMB });
  if (A.adcBk) out.push({ t: 'ADC BACKUP', c: AMB });
  if (typeof afcsFault !== 'undefined' && afcsFault.collLink) out.push({ t: 'COLL LINK', c: AMB });
  // 걸이 'afcsCas' — 기종이 제 AFCS 메시지로 바꾼다(S-92 63g-s92afcs.js)
  return appHookPipe('afcsCas', out);
}
// 쓸 수 없는 축의 상위모드를 푼다(누르자마자 걸려도 곧 풀린다 — 축이 SAS 인 동안은 걸리지 않는다)
function afcsGuard() {
  let A;
  try { A = afcsAxes(); } catch (e) { return; }
  const up = !!A.upLost, air = A.adcBk || !!A.adLost;
  const col = A.fail || A.sas[0] || up, mid = A.fail || A.sas[1] || up, pit = A.fail || A.sas[2] || up;
  let did = false;
  // 아직 없는 이름(다른 파일 순서)은 cond 안에서 던져 그냥 넘어간다
  const rel = (cond, fn) => { try { if (cond()) { fn(); did = true; } } catch (e) { _swallow(e); } };
  if (col || air) {
    rel(() => altHoldOn, toggleAltHold);
    rel(() => (gsOn || gsArmed), toggleGs);
    rel(() => (gaOn || vsModeOn), gaRelease);
  }
  if (col) {
    rel(() => crhtOn, toggleCrht);
    rel(() => tdOn, tdownRelease);
  }
  if (mid) {
    rel(() => navApOn, toggleNavAp);
    rel(() => hdgSelOn || rollApOn, hdgRelease);
  }
  if (pit || air) rel(() => simIasOn, simIasRelease);
  if (mid || pit) rel(() => gspdOn, toggleGspd);
  // ASE(안정화 — 14-simmode.js) — AFCAU 의 AP · TRIM FEEL 이 켜져 있으면 돈다(버튼은 없앴다) · HOVER FOLLOW 는 AUTO TRIM 도 본다
  try {
    // Bell 206 은 AFCS · ASE 가 없다 — 안정화도 HOVER FOLLOW 도 돌지 않는다
    // A.ase — 기종이 정한 자세 유지(S-92 ATT — 컬렉티브 트림만 꺼져도 자세는 지킨다 · 63g-s92afcs.js)
    const want = !acB206() && (A.ase != null ? !!A.ase : (!A.fail && !A.sas[0] && !A.sas[1] && !A.sas[2]));
    if (typeof aseOn !== 'undefined' && aseOn !== want) { aseOn = want; if (!want) aseFollowing = false; try { updateAseBtns(); } catch (e) { _swallow(e); } }
  } catch (e) { _swallow(e); }
  if (did) { try { updateHoverBtns(); updateApInhibit(); } catch (e) { _swallow(e); } }
}
setInterval(afcsGuard, 250);
