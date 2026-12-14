'use strict';
// ══════════════════════════════════════════════════════
// 36m-kuhsys6.js — 흰수리(KUH-1CG) 계통 6 — 교범 보완 Part B(FLM 5장 탑재 장비 · 임무 · 생존)
//   ① 환자이송 · 객실(FLM 1.11 그림 4 · 6.5 · 7.2.4 · 5.23) — 화물 바닥 하중 200 lb/sq.ft · 접이식 탁자 6.3 lb(종 119.0 · 횡 −18.5 in) ·
//      구급낭 2개 · 호이스트 인양 하중 팔(STA 164.6 · BL +56.4 — 36e-kuhflm.js KUH_WB.arm.hoist)
//      ※ 들것 장착 위치 · 의료장비 전원 · 의료용 산소는 교범(FLM · SDS · AMM)에 없다 — 무게 · 바닥 면적만 넣어 하중을 본다
//   ② 급속 이탈장비 FAD(FLM 5.29 · SDS 25-72-01) — 좌 · 우 한 쌍 · 최대 운용 하중 557 lb(252 kg) · 한 줄에 2명 ·
//      장비 41.9 lb(L 167.2/−60.8 · R 162.9/+60.8 in) · 한쪽만 최대 하중이면 횡 CG 확인 · 비상 분리 ① 안전핀 제거 ② 손잡이 당김 ③ 분리 확인
//      (투입 호버 높이 · 속도는 교범에 없다 — 부대 SOP)
//   ③ 대지 방송장비 PA(FLM 5.26 · 19-lower.js Technisonic A790) — DC NON-ESS 28 V(CB PA AMP · PA CONT) · CONSOLE LTS LOWER 5 V ·
//      MIC RADIO(미사용) · PA(마이크 방송) · REC(PTT 누르는 동안 녹음) · SIREN · TRILL · PLAY(누르면 켜짐 · 다시 누르면 멈춤) ·
//      AUX-PA(AUX-IN 방송) · AUX-REC(한 번 → REC 점멸 · 4초 안에 다시 → 녹음) · VOL(전원 · 지상은 가운데 아래)
//      정상 운용: PCD FLY 뒤(또는 GPU) CDU CNS > Audio & Radios > Other > PA(녹색 바) · MIC PA · 사이클릭 PTT(32-callout.js 걸이 'kuhPaTx')
//   ④ 비상 탈출(FLM 3.1 · 5.2 · 5.3 · 5.4 · SDS 52) — 조종실 문 사출(부주 팽창이면 창문 사출 손잡이 → 창 위를 민다) ·
//      승객실 창 4(미닫이 문마다 2 — 투하 띠 → PUSH HERE) · 구명보트 2척(인가 10 · 최대 15) 5단계(S-ELT → 스트랩 · 가방 →
//      적색 고정줄 22.86 m HH 매듭 2회(긴급 생략) → 투척 · 당김 60 cm 이상 · 팽창 5~10초 → 탑승 · 고정줄 절단)
//   ⑤ AD-ELT(CPI · FLM 5.2) — 충격(G 센서) · 침수 3 ft 이상이면 저절로 분리 · 전개 · 수동 TRANSMIT · DEPLOY(19-lower.js CPI 패널) ·
//      406.025 MHz(24시간+) · 121.5 / 243.0 MHz · S-ELT/PLB(001~003 한 개 · 004~ 두 개 — 406.025 24시간+ · 121.5/243.0 48시간+ · PTT 음성)
//   ⑥ HEELS(FLM 5.3) — 등 12(조종실 · 승객실 문마다 3) · 침수 감지기 2 · 충격 감지기 1 · 전용 배터리 3 · ARM 이면 전원 상실 ·
//      침수(둘 가운데 하나) · 4G 이상에서 켜짐(10분 이상) · −15°C 아래면 난방 5분 뒤 켜짐(18b-sys-cdu.js 걸이 'heelsLit')
//   ⑦ FLM 5장 목차(5.1 ~ 5.33) · 기체 A(19-001 · 19-002 · 21-003) / B(24-001 · 24-002 · 25-001 · 26-001 · 26-002) 적용
//   🚪 흰수리 계통 6 창(🎬 시나리오 → 🚨 비상절차 · 🔍 찾기) — 착수 뒤 탈출 훈련(지난 착수 · 교관 시작) · 걸린 시간 기록
//   교범에 수치가 없는 것(충격 G 셈 · 침수 빠르기 · 감지 수심 · 전용 배터리 시간 · 사람 무게 · AD-ELT G 문턱)은 K9
// ══════════════════════════════════════════════════════

(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  kuhLimAdd([
    ['floorLoad', '객실', '승객실 화물 바닥 하중', 200, 'lb/sq.ft', 'FLM 1.11 그림 4', '최대 이륙중량 19,200 lb 안에서 · 구역 D · E · F'],
    ['tableWt', '객실', '접이식 탁자', 6.3, 'lb', 'FLM 6.5', '종 119.0 · 횡 −18.5 in'],
    ['firstAid', '객실', '구급낭', 2, '개', 'FLM 7.2.4', '승객실 비행조종장치 격실 옆'],
    ['fadLoad', '임무 장비', '급속 이탈장비(FAD) 최대 운용 하중', 557, 'lb', 'FLM 5.29', '252 kg'],
    ['fadPers', '임무 장비', 'FAD 동시 운용 인원(한 줄)', 2, '명', 'FLM 5.29', '한쪽만 최대 하중이면 횡 CG 확인'],
    ['fadWt', '임무 장비', 'FAD 장비 무게(한쪽)', 41.9, 'lb', 'FLM 5.29 표 1', 'L 167.2 / −60.8 · R 162.9 / +60.8 in'],
    ['paWt', '임무 장비', 'PA 장비 무게', 33.5, 'lb', 'FLM 5.26', '종 42.8 · 횡 0 in'],
    ['paRecArm', '임무 장비', 'PA AUX-REC — 다시 누를 시간', 4, '초', 'FLM 5.26 표 1', '안에 다시 누르면 녹음 · REC 점멸'],
    ['raftCap', '생존', '구명보트 인가 인원', 10, '명', 'FLM 5.4', '한 척 · 2척'],
    ['raftMax', '생존', '구명보트 최대 인원', 15, '명', 'FLM 5.4', '한 척'],
    ['raftLine', '생존', '구명보트 고정줄', 22.86, 'm', 'FLM 5.4', '적색 · 화물고리에 HH 매듭 2회 이상(긴급 시 생략)'],
    ['raftPull', '생존', '구명보트 당김 고리줄', 60, 'cm', 'FLM 5.4', '이상 당김'],
    ['raftInflLo', '생존', '구명보트 팽창 시간(짧게)', 5, '초', 'FLM 5.4', ''],
    ['raftInfl', '생존', '구명보트 팽창 시간(길게)', 10, '초', 'FLM 5.4', ''],
    ['eltWater', '생존', 'AD-ELT 침수 자동 전개 수심', 3, 'ft', 'FLM 5.2', '이상'],
    ['eltHr', '생존', 'AD-ELT 406.025 MHz 발신', 24, '시간', 'FLM 5.2', '이상'],
    ['sEltHr', '생존', 'S-ELT/PLB 121.5 · 243.0 MHz 발신', 48, '시간', 'FLM 5.31', '이상 · 406.025 MHz 24시간 이상'],
    ['heelsG', '생존', 'HEELS 충격 감지', 4, 'G', 'FLM 5.3', '이상'],
    ['heelsMin', '생존', 'HEELS 점등 유지', 10, '분', 'FLM 5.3', '이상'],
    ['heelsCold', '생존', 'HEELS 난방 기온', -15, '°C', 'FLM 5.3', '미만이면 난방 뒤 점등'],
    ['heelsHeat', '생존', 'HEELS 난방 시간', 5, '분', 'FLM 5.3', ''],
  ]);

  // ── 교범에 수치가 없어 바꾸기 쉬운 값(시뮬레이터 가정) ──
  const K9 = {
    fpmPerG: 250,        // 착수 충격 G = 1 + 강하율(fpm) / 이 값 — 300 fpm ≈ 2.2 G · 750 fpm ≈ 4 G
    eltG: 5,             // AD-ELT 충격 센서 문턱(교범 'G 센서' — 값 없음)
    sinkFtS: 0.5,        // 전복 · 침수 뒤 가라앉는 빠르기(ft/s)
    immFt: 1,            // HEELS 침수 감지기가 젖는 수심(ft)
    heelsRunMin: 12,     // HEELS 전용 배터리 — 켜진 뒤 꺼질 때까지(교범 '10분 이상')
    pers: 250,           // 패스트로프 인원 한 명(장구 포함 · lb)
    pob: 6,              // 탈출 훈련 탑승 인원
    fadArm: { L: [167.2, -60.8], R: [162.9, 60.8] },   // FLM 5.29 표 1
    tableArm: [119.0, -18.5],                          // FLM 6.5
    kind: { float: ['착수 — 부주 전개(떠 있음)', 1.8, false], sink: ['전복 · 침수', 2.6, true], crash: ['세게 부딪힘 · 침수', 5.5, true] },
  };
  const _k9Lim = id => kuhLimV(id);
  const _k9Ov = (id, d) => { try { const v = ovhdGet(id); return v === undefined ? d : v; } catch (e) { return d; } };
  function _k9Say(msg, kind) { try { uiToast(msg, kind === undefined ? 'warn' : kind, 5000); } catch (e) { _swallow(e); } try { fdrNote(msg, kind === 'err' ? 'err' : kind === '' ? '' : 'warn'); } catch (e) { _swallow(e); } }
  const _k9Oat = () => { try { return oatNowC(); } catch (e) { return 15; } };
  function _k9Air() {
    try { if (simModeOn && typeof _simOnGnd !== 'undefined') return !_simOnGnd; } catch (e) { _swallow(e); }
    try { return radarAltFt() >= 5; } catch (e) { return false; }
  }

  // ══════════ ⑦ 기체 A / B — 5장 목차 ══════════
  const kuhFrame = { s: lsGet('kuhFrame') === 'B' ? 'B' : 'A' };
  function kuhFrameSet(s) { kuhFrame.s = s === 'B' ? 'B' : 'A'; lsSet('kuhFrame', kuhFrame.s); }
  // [절, 장비, 적용 A, 적용 B]
  const K5_TOC = [
    ['5.1', '비상부주장치 (EFS)', 1, 1], ['5.2', '자동 전개형 비상 신호 송신기 (AD-ELT)', 1, 1], ['5.3', '비상탈출구 조명장치 (HEELS)', 1, 1],
    ['5.4', '구명보트 (Life Raft)', 1, 1], ['5.5', '자동 위치 표시장치 (AIS)', 1, 0], ['5.6', '무선 내부 통화장치 (WICS)', 1, 1],
    ['5.7', 'VHF-FM 무전기', 1, 1], ['5.8', 'U/VHF-AM/FM (C5000)', 1, 1], ['5.9', 'HF 무전기', 1, 1], ['5.10', '위성 통신장치 (SATCOM)', 1, 1],
    ['5.11', '와이파이 (Wi-Fi)', 1, 1], ['5.12', 'SAR-DF (탐색구조 방향탐지기)', 1, 1], ['5.13', 'TCAS II (공중충돌방지장치)', 1, 1],
    ['5.14', '레이더 고도지시계 (RADALT)', 1, 1], ['5.15', 'EGPWS (지상접근경고장치)', 1, 1], ['5.16', 'HTAWS (헬기 지형인식경보장치)', 1, 1],
    ['5.17', 'EO/IR (전자광학/적외선 카메라)', 1, 1], ['5.18', 'DMM (이동식 전자지도)', 1, 1], ['5.19', 'DVR (디지털 영상기록장치)', 1, 1],
    ['5.20', '탐색 레이더 (Seaspray 5000E)', 1, 0], ['5.21', '기상 정보 (Weather Radar/Info)', 1, 1], ['5.22', '탐조등 (Searchlight)', 1, 1],
    ['5.23', '호이스트 (Hoist)', 1, 1], ['5.24', '외부 보조 연료탱크 (EAFT)', 1, 1], ['5.25', '감시 카메라 (Hoist Camera)', 1, 1],
    ['5.26', '대지 방송장비 (PA)', 1, 1], ['5.27', '냉방장치 (Air Conditioner)', 1, 1], ['5.28', 'VIP석', 1, 1], ['5.29', '급속 이탈장비 (FAD)', 1, 1],
    ['5.30', '조명탄 투하장치', 1, 1], ['5.31', '다목적 휴대용 위치 송신기 (PLB)', 1, 1], ['5.32', '탐색 레이더 (Osprey 30)', 0, 1], ['5.33', 'PS-LTE', 0, 1],
  ];
  const K5_FRAMES = { A: '19-001 · 19-002 · 21-003', B: '24-001 · 24-002 · 25-001 · 26-001 · 26-002' };
  // 이 기체에 있는 장비인가(절 번호) · S-ELT/PLB 개수(001~003 한 개 · 004~ 두 개)
  function kuhFrameHas(sec) { const r = K5_TOC.find(x => x[0] === sec); return !r || !!r[kuhFrame.s === 'B' ? 3 : 2]; }
  const kuhSEltN = () => (kuhFrame.s === 'B' ? 2 : 1);

  // ══════════ ① 환자이송 · 객실 하중 ══════════
  const kuhCab = { table: false, wt: 300, area: 2.0, zone: 'cE' };
  const _K9_ZONE = { cD: 'D', cE: 'E', cF: 'F' };
  function kuhCabCalc(o = kuhCab) {
    const psf = o.wt / Math.max(0.1, o.area), lim = _k9Lim('floorLoad');
    let gw = 0; try { gw = kuhWbCalc().gw; } catch (e) { _swallow(e); }
    const gwAfter = gw + o.wt, maxGw = KUH_WB.maxInt;
    return { psf, lim, ok: psf <= lim, needArea: o.wt / lim, gw, gwAfter, maxGw, gwOk: gwAfter <= maxGw };
  }
  function kuhCabSet(k, d) {
    if (k === 'table') kuhCab.table = !kuhCab.table;
    else if (k === 'zone') kuhCab.zone = _K9_ZONE[d] ? d : 'cE';
    else if (k === 'wt') kuhCab.wt = clamp(Math.round(kuhCab.wt + Number(d || 0)), 0, 2000);
    else if (k === 'area') kuhCab.area = clamp(Math.round((kuhCab.area + Number(d || 0)) * 10) / 10, 0.5, 40);
    try { cduRerender(); } catch (e) { _swallow(e); }
  }
  // 이 짐을 W&B 화물 칸(D · E · F)에 더한다 — 바닥 하중을 넘으면 넣지 않는다
  function kuhCabAdd() {
    const C = kuhCabCalc();
    if (!C.ok) { _k9Say(`바닥 하중 ${Math.round(C.psf)} lb/sq.ft — 한계 ${C.lim}(받침을 ${C.needArea.toFixed(1)} sq.ft 이상으로 넓힌다)`, 'err'); return false; }
    kuhWbSet(kuhCab.zone, kuhCab.wt);
    _k9Say(`W&B — 화물 ${_K9_ZONE[kuhCab.zone]} 에 ${kuhCab.wt} lb 더함(${Math.round(C.psf)} lb/sq.ft)`, '');
    return true;
  }

  // ══════════ ② 급속 이탈장비(FAD · 패스트로프) ══════════
  const _fadSide = () => ({ L: 0, R: 0 });
  const kuhFad = { inst: { L: false, R: false }, rope: { L: true, R: true }, n: _fadSide(), pw: K9.pers, rel: _fadSide() };
  function kuhFadLoad(s) { return kuhFad.n[s] * kuhFad.pw; }
  function kuhFadSet(s, k, d) {
    if (!kuhFad.inst[s] && k === 'n') return;
    if (k === 'inst') { kuhFad.inst[s] = !kuhFad.inst[s]; if (!kuhFad.inst[s]) { kuhFad.n[s] = 0; kuhFad.rel[s] = 0; kuhFad.rope[s] = true; } }
    else if (k === 'n') {
      if (!kuhFad.rope[s]) return;
      kuhFad.n[s] = clamp(kuhFad.n[s] + Number(d || 0), 0, 4);
      if (kuhFad.n[s] > _k9Lim('fadPers')) _k9Say(`FAD ${s} — 한 줄에 ${kuhFad.n[s]}명(동시 ${_k9Lim('fadPers')}명까지 · FLM 5.29)`, 'err');
      else if (kuhFadLoad(s) > _k9Lim('fadLoad')) _k9Say(`FAD ${s} — ${kuhFadLoad(s)} lb(최대 ${_k9Lim('fadLoad')} lb · FLM 5.29)`, 'err');
    } else if (k === 'pw') kuhFad.pw = clamp(kuhFad.pw + Number(d || 0), 120, 400);
    try { cduRerender(); } catch (e) { _swallow(e); }
  }
  // 비상 분리(FLM 5.29 4절) — ① 안전핀 제거 ② 손잡이 당김 ③ 분리 확인 — 차례가 틀리면 막는다
  const K9_REL = ['퀵릴리즈 손잡이 안전핀 — 제거', '퀵릴리즈 손잡이 — 당김', '패스트로프 분리 — 확인'];
  function kuhFadRel(s, step) {
    if (!kuhFad.inst[s]) return false;
    const cur = kuhFad.rel[s];
    if (step !== cur + 1) { _k9Say(`FAD ${s} 비상 분리 — 먼저 ${K9_REL[cur] || '끝'}`, 'err'); return false; }
    kuhFad.rel[s] = step;
    if (step === 2) { kuhFad.rope[s] = false; kuhFad.n[s] = 0; }
    _k9Say(`FAD ${s} 비상 분리 ${step}/3 — ${K9_REL[step - 1]}`, step === 3 ? '' : 'warn');
    if (step === 3) _k9Log(`FAD ${s} 분리`);
    return true;
  }
  function kuhFadStat() {
    let wb = null; try { wb = kuhWbCalc(); } catch (e) { _swallow(e); }
    const side = s => ({ load: kuhFadLoad(s), over: kuhFadLoad(s) > _k9Lim('fadLoad'), pers: kuhFad.n[s] > _k9Lim('fadPers') });
    const one = (kuhFad.n.L > 0) !== (kuhFad.n.R > 0);
    return { L: side('L'), R: side('R'), one, lat: wb ? wb.lat : 0, latSt: wb ? wb.latSt : 'SAFE' };
  }
  // W&B 걸이(36e-kuhflm.js kuhWbCalc) — FAD 장비 · 줄의 사람 · 탁자
  appHook('kuhWbItems', it => {
    if (!KUH_HUMS) return it;
    ['L', 'R'].forEach(s => {
      if (!kuhFad.inst[s]) return;
      const a = K9.fadArm[s];
      it.push([_k9Lim('fadWt'), a[0], a[1]]);
      if (kuhFad.n[s]) it.push([kuhFadLoad(s), a[0], a[1]]);
    });
    if (kuhCab.table) it.push([_k9Lim('tableWt'), K9.tableArm[0], K9.tableArm[1]]);
    return it;
  });

  // ══════════ ③ 대지 방송장비(PA · A790) ══════════
  const kuhPa = { cb: { AMP: true, CONT: true }, rec: '', armT: 0, msg: 0, tx: '', txT: 0, air: 0, aux: false, loudSaid: false, blk: 0 };
  // 전원 — DC NON-ESS(PCD FLY 뒤 · GPU) · 회로차단기 PA AMP · PA CONT · VOL(전원 스위치를 겸한다)
  function kuhPaPower() {
    if (!KUH_HUMS) return { ok: true, why: '' };
    if (!kuhEquipOn('PA')) return { ok: false, why: 'DC NON-ESS 버스 전원 없음 — PCD FLY 뒤 또는 GPU' };
    if (!kuhPa.cb.AMP || !kuhPa.cb.CONT) return { ok: false, why: `회로차단기 ${!kuhPa.cb.AMP ? 'PA AMP' : 'PA CONT'} 나옴` };
    if (!(_k9Ov('paVol', 0) > 0)) return { ok: false, why: 'PA VOL OFF(전원)' };
    return { ok: true, why: '' };
  }
  appHook('paBlock', (b, id) => {
    if (b || !KUH_HUMS) return b;
    const P = kuhPaPower();
    if (P.ok) return false;
    if (performance.now() - kuhPa.blk > 1500) { kuhPa.blk = performance.now(); _k9Say(`PA ${String(id || '').replace('pa', '').toUpperCase()} — ${P.why}`); }
    return true;
  });
  // 사이클릭 · CDU PTT — MIC 가 CDU 에서 PA(녹색 바)일 때(32-callout.js kuhTxTarget)
  appHook('kuhPaTx', t => {
    if (!KUH_HUMS) return t;
    const P = kuhPaPower();
    if (!P.ok) return { name: 'PA', ok: false, why: P.why };
    const m = _k9Ov('paMic', 'RADIO');
    if (m === 'RADIO') return { name: 'PA', ok: false, why: 'PA 제어기 MIC 가 RADIO(미사용) — PA(방송) 또는 REC(녹음)로' };
    return Object.assign({}, t, { mode: m });
  });
  appHook('radioTx', (on, t) => {
    if (!KUH_HUMS || !t || t.name !== 'PA') return;
    if (on) { kuhPa.tx = t.mode || 'PA'; kuhPa.txT = 0; return; }
    if (kuhPa.tx === 'REC') { kuhPa.msg = Math.max(1, Math.round(kuhPa.txT)); _k9Say(`PA — 메시지 녹음 ${kuhPa.msg}초(PLAY 로 재생)`, ''); }
    kuhPa.tx = '';
  });
  // AUX-REC(19-lower.js paRec) — 한 번 → 녹음 준비(REC 점멸) · 4초 안에 다시 → 녹음 · 녹음 중 누르면 멈춤 · AUX-PA(paPa) — AUX-IN 방송
  ovhdOn((id, v) => {
    if (!KUH_HUMS) return;
    if (id === 'paRec') {
      if (v === 'IN' && !kuhPa.rec) {
        if (!kuhPaPower().ok) { _k9Say(`PA AUX-REC — ${kuhPaPower().why}`); ovhdSet('paRec', 'OUT'); return; }
        kuhPa.rec = 'ARM'; kuhPa.armT = 0;
      } else if (v === 'OUT' && kuhPa.rec === 'ARM') { kuhPa.rec = 'REC'; kuhPa.txT = 0; ovhdSet('paRec', 'IN'); _k9Say('PA AUX-REC — 녹음 시작(AUX-IN)', ''); }
      else if (v === 'OUT' && kuhPa.rec === 'REC') { kuhPa.rec = ''; kuhPa.msg = Math.max(1, Math.round(kuhPa.txT)); _k9Say(`PA AUX-REC — 녹음 ${kuhPa.msg}초`, ''); }
      _k9RecPaint();
    } else if (id === 'paPa') {
      kuhPa.aux = v === 'IN';
      if (kuhPa.aux) { const P = kuhPaPower(); _k9Say(P.ok ? 'PA AUX-PA — AUX-IN 외부 음원 방송' : `PA AUX-PA — ${P.why}`, P.ok ? '' : 'warn'); }
    }
  });
  function _k9RecPaint(blinkOn) {
    const lit = kuhPa.rec === 'ARM' ? !!blinkOn : kuhPa.rec === 'REC' || _k9Ov('paRec', 'OUT') === 'IN';
    document.querySelectorAll('[data-ov="paRec"]').forEach(el => el.classList.toggle('in', lit));
  }
  function _k9PaStep(dt) {
    if (kuhPa.rec === 'ARM') {
      kuhPa.armT += dt;
      if (kuhPa.armT > _k9Lim('paRecArm')) { kuhPa.rec = ''; ovhdSet('paRec', 'OUT'); _k9RecPaint(); _k9Say(`PA AUX-REC — ${_k9Lim('paRecArm')}초 안에 다시 누르지 않아 녹음 준비 풀림`); }
    }
    if (kuhPa.tx || kuhPa.rec === 'REC') kuhPa.txT += dt;
    const tone = ['paSiren', 'paTrill', 'paPlay'].some(k => _k9Ov(k, 0)) || kuhPa.aux || kuhPa.tx === 'PA';
    if (tone && kuhPa.tx === 'PA') kuhPa.air += dt;
    // 지상 점검 — 청각 보호(볼륨 가운데 아래 · FLM 5.26)
    const loud = tone && !_k9Air() && _k9Ov('paVol', 0) > 5;
    if (loud && !kuhPa.loudSaid) { kuhPa.loudSaid = true; _k9Say('PA 지상 점검 — 청각 보호를 위해 VOL 가운데 아래로(FLM 5.26)'); }
    if (!tone) kuhPa.loudSaid = false;
  }
  // 정상 운용 차례(FLM 5.26 3절 · CL) — 지금 상태로 하나씩
  function kuhPaSteps() {
    let mic = ''; try { mic = cduMic(); } catch (e) { _swallow(e); }
    return [
      ['PCD FLY 뒤 또는 GPU — DC NON-ESS', kuhEquipOn('PA')],
      ['회로차단기 PA AMP · PA CONT — In', kuhPa.cb.AMP && kuhPa.cb.CONT],
      ['A790 VOL — ON(지상은 가운데 아래)', _k9Ov('paVol', 0) > 0],
      ['CDU CNS > Audio & Radios > Other > PA — 녹색 바', mic === 'PA'],
      ['A790 MIC — PA', _k9Ov('paMic', 'RADIO') === 'PA'],
      ['사이클릭 PTT — 누르는 동안 방송', kuhPa.tx === 'PA'],
    ];
  }

  // ══════════ ④ 비상 탈출 · 구명보트 ══════════
  const _raft0 = () => ({ step: 0, infl: 0, tied: null, board: 0 });
  const _eg0 = () => ({ on: false, kind: '', t: 0, g: 0, depth: 0, sink: false, door: { L: '', R: '' }, win: { L1: 0, L2: 0, R1: 0, R2: 0 }, raft: [_raft0(), _raft0()], pob: K9.pob, sElt: { taken: 0, on: false }, log: [] });
  const kuhEg = _eg0();
  function _k9Log(what) { if (kuhEg.on) kuhEg.log.push([what, Math.round(kuhEg.t)]); }
  // 착수 뒤 탈출 시작 — kind: float(부주 전개 · 떠 있음) · sink(전복 · 침수) · crash(세게 · 침수) · g 는 충격(없으면 kind 값)
  function kuhEgressStart(kind = 'float', g) {
    const K = K9.kind[kind] || K9.kind.float;
    Object.assign(kuhEg, _eg0(), { on: true, kind: K[0], g: Number.isFinite(g) ? g : K[1], sink: K[2], pob: clamp(kuhEg.pob, 1, 30) });
    _k9Say(`🚪 탈출 훈련 — ${K[0]} · 충격 ${kuhEg.g.toFixed(1)} G · 탑승 ${kuhEg.pob}명`, kuhEg.sink ? 'err' : 'warn');
    _k9HeelsTrig();
    return true;
  }
  function kuhEgressEnd() { Object.assign(kuhEg, _eg0(), { pob: kuhEg.pob }); }
  // 조종실 문 — 'door' 사출 레버 · 'win' 창문 사출 손잡이(1 손잡이 당김 · 시일 제거 → 2 창 위를 밀어 투하)
  function kuhEgDoor(s, how) {
    if (!kuhEg.on || kuhEg.door[s] === 'DOOR' || kuhEg.door[s] === 'WIN') return false;
    if (how === 'door') {
      let infl = false; try { infl = !!kuhEfs.infl; } catch (e) { _swallow(e); }
      if (infl) { _k9Say(`${s === 'L' ? '왼쪽' : '오른쪽'} 조종실 문 — 비상부주 팽창으로 사출이 어렵다 · 창문 사출 손잡이를 당기고 창 위를 민다`, 'err'); return false; }
      kuhEg.door[s] = 'DOOR'; _k9Log(`조종실 문 ${s} 사출`); return true;
    }
    kuhEg.door[s] = kuhEg.door[s] === 'WINH' ? 'WIN' : 'WINH';
    if (kuhEg.door[s] === 'WIN') _k9Log(`조종실 창 ${s} 투하`);
    return true;
  }
  // 승객실 창(미닫이 문마다 2) — 1 투하 띠(고무 시일 분리) → 2 PUSH HERE 밖으로
  function kuhEgWin(k) {
    if (!kuhEg.on || !(k in kuhEg.win) || kuhEg.win[k] >= 2) return false;
    kuhEg.win[k]++;
    if (kuhEg.win[k] === 2) _k9Log(`승객실 창 ${k} 투하`);
    return true;
  }
  const K9_RAFT = ['S-ELT 분리 · 휴대', '고정 스트랩 · 가방 분리', '적색 고정줄 — 화물고리에 HH 매듭 2회 이상', '밖으로 투척 · 고정줄(또는 백색 고리줄 60 cm 이상) 당겨 팽창', '탑승 · 내부 나이프로 고정줄 절단'];
  function kuhRaftStep(i, n, skip) {
    const r = kuhEg.raft[i]; if (!kuhEg.on || !r) return false;
    const exit = kuhEg.door.L === 'DOOR' || kuhEg.door.R === 'DOOR' || Object.values(kuhEg.win).some(v => v >= 2);
    if (n === 4 && !exit) { _k9Say('구명보트 — 먼저 나갈 곳(문 사출 · 창 투하)을 연다', 'err'); return false; }
    if (n === 4 && r.step === 2 && skip) { r.tied = false; r.step = 3; _k9Say(`구명보트 ${i + 1} — 긴급: 고정줄 결박 생략(보트가 떠내려갈 수 있다)`); }
    if (n !== r.step + 1) { _k9Say(`구명보트 ${i + 1} — 먼저 ${K9_RAFT[r.step] || '끝'}`, 'err'); return false; }
    if (n === 5 && r.infl > 0) { _k9Say(`구명보트 ${i + 1} — 아직 팽창 중(${Math.ceil(r.infl)}초)`, 'err'); return false; }
    r.step = n;
    if (n === 1) { kuhEg.sElt.taken = Math.max(kuhEg.sElt.taken, Math.min(kuhSEltN(), i + 1)); }
    if (n === 3) r.tied = true;
    if (n === 4) { r.infl = _k9Lim('raftInflLo') + Math.random() * (_k9Lim('raftInfl') - _k9Lim('raftInflLo')); _k9Log(`보트 ${i + 1} 투척`); }
    if (n === 5) {
      const left = kuhEg.pob - kuhEg.raft.reduce((a, x) => a + x.board, 0);
      r.board = Math.min(left, _k9Lim('raftMax'));
      if (r.board > _k9Lim('raftCap')) _k9Say(`구명보트 ${i + 1} — ${r.board}명(인가 ${_k9Lim('raftCap')} · 최대 ${_k9Lim('raftMax')})`);
      _k9Log(`보트 ${i + 1} 탑승 ${r.board}명`);
    }
    return true;
  }
  function kuhSEltOn() {
    if (!kuhEg.sElt.taken) { _k9Say('S-ELT — 먼저 구명보트 1단계(S-ELT 분리 · 휴대)', 'err'); return false; }
    kuhEg.sElt.on = !kuhEg.sElt.on;
    if (kuhEg.sElt.on) { _k9Say(`S-ELT/PLB ${kuhEg.sElt.taken}개 발신 — 406.025 MHz(${_k9Lim('eltHr')}시간+) · 121.5 / 243.0 MHz(${_k9Lim('sEltHr')}시간+) · PTT 음성`, ''); _k9Log('S-ELT 발신'); }
    return true;
  }
  function kuhEgStat() {
    const board = kuhEg.raft.reduce((a, x) => a + x.board, 0), ready = kuhEg.raft.filter(x => x.step >= 4 && x.infl <= 0).length;
    return { board, left: kuhEg.pob - board, ready, cap: ready * _k9Lim('raftCap'), max: ready * _k9Lim('raftMax'), done: kuhEg.on && board >= kuhEg.pob };
  }

  // ══════════ ⑤ AD-ELT(CPI) ══════════
  const kuhElt = { dep: false, tx: false, how: '', t: 0 };
  function kuhEltDeploy(how) {
    if (kuhElt.dep) return false;
    kuhElt.dep = true; kuhElt.tx = true; kuhElt.how = how;
    _k9Say(`AD-ELT 분리 · 전개(${how}) — 406.025 MHz(${_k9Lim('eltHr')}시간+) · 121.5 / 243.0 MHz 발신`, 'err');
    _k9Log(`AD-ELT 전개(${how})`);
    return true;
  }
  ovhdOn((id, v) => {
    if (!KUH_HUMS) return;
    if (id === 'cpiArmed' && v === 'ARM') kuhEltDeploy('수동 DEPLOY');
    else if (id === 'cpiTransmit') {
      if (v === 'XMIT' && !kuhElt.tx) { kuhElt.tx = true; kuhElt.how = kuhElt.how || '수동 TRANSMIT'; _k9Say('AD-ELT 수동 TRANSMIT — 기체에 붙은 채 406 · 121.5 · 243 발신', 'warn'); }
      else if (v === 'NORM' && !kuhElt.dep && kuhElt.how === '수동 TRANSMIT') { kuhElt.tx = false; kuhElt.how = ''; }
    } else if (id === 'cpiTxTest' && v === 1) _k9Say(kuhElt.dep ? 'CPI — 비컨 전개됨(발신 중)' : 'CPI 자체 점검 — 정상', '');
    else if (id === 'cpiReset' && v === 'IN' && !kuhElt.dep && kuhElt.tx) { kuhElt.tx = false; kuhElt.how = ''; _k9Say('CPI TEST/RESET — 발신 멈춤', ''); }
  });

  // ══════════ ⑥ HEELS ══════════
  const kuhHeels = { latch: '', pwr: false, imm: [false, false], immFail: false, t: 0, heat: 0, out: false };
  // 18b-sys-cdu.js heelsLit — ARM 일 때만 여기까지 온다(pwrLost: 배터리가 있는 채 발전기 둘 다 끊김 · NR 84% 아래)
  appHook('heelsLit', pwrLost => {
    if (!KUH_HUMS) return pwrLost;
    kuhHeels.pwr = !!pwrLost;
    if (!(pwrLost || kuhHeels.latch) || kuhHeels.out) return false;
    if (_k9Oat() < _k9Lim('heelsCold') && kuhHeels.heat < _k9Lim('heelsHeat') * 60) return false;   // 난방 중
    return true;
  });
  // 충격 · 침수 — ARM 이면 걸어 둔다(꺼질 때까지 · 전원이 돌아와도)
  function _k9HeelsTrig() {
    if (_k9Ov('heels', 'OFF') !== 'ARM' || kuhHeels.latch) return;
    if (kuhEg.g >= _k9Lim('heelsG')) kuhHeels.latch = 'G';
    else if (kuhHeels.imm.some(Boolean)) kuhHeels.latch = 'IMM';
    if (kuhHeels.latch) _k9Say(`HEELS — ${kuhHeels.latch === 'G' ? `충격 ${kuhEg.g.toFixed(1)} G` : '침수 감지'} · 비상탈출구 조명 12개`, 'warn');
  }
  function _k9HeelsStep(dt) {
    const d = kuhEg.on ? kuhEg.depth : 0;
    kuhHeels.imm = [d >= K9.immFt && !kuhHeels.immFail, d >= K9.immFt];   // 감지기 둘 가운데 하나만 젖어도
    _k9HeelsTrig();
    if (_k9Ov('heels', 'OFF') !== 'ARM') { if (_k9Ov('heels', 'OFF') === 'OFF') Object.assign(kuhHeels, { latch: '', t: 0, heat: 0, out: false }); return; }
    try { heelsLit(); } catch (e) { _swallow(e); }    // kuhHeels.pwr 을 새로 읽는다
    const trig = kuhHeels.pwr || !!kuhHeels.latch;
    if (!trig) { kuhHeels.t = 0; kuhHeels.heat = 0; kuhHeels.out = false; return; }
    if (_k9Oat() < _k9Lim('heelsCold') && kuhHeels.heat < _k9Lim('heelsHeat') * 60) { kuhHeels.heat += dt; return; }
    if (kuhHeels.out) return;
    kuhHeels.t += dt;
    if (kuhHeels.t >= K9.heelsRunMin * 60) { kuhHeels.out = true; _k9Say(`HEELS — 전용 배터리 다 씀(${K9.heelsRunMin}분 · 교범 ${_k9Lim('heelsMin')}분 이상)`); }
  }

  // ══════════ 착수 · 침수 · 박자 ══════════
  let _k9DitchSeen = null;
  function _k9DitchWatch() {
    let D = null; try { D = simDitchLast; } catch (e) { return; }
    if (!D || D === _k9DitchSeen || /대기/.test(D.grade || '')) return;
    _k9DitchSeen = D;
    const g = 1 + (D.vs || 0) / K9.fpmPerG, sink = !/성공/.test(D.grade || '');
    kuhEgressStart(sink ? (g >= K9.eltG ? 'crash' : 'sink') : 'float', g);
  }
  function _k9EgStep(dt) {
    if (!kuhEg.on) return;
    kuhEg.t += dt;
    if (kuhEg.sink) kuhEg.depth += K9.sinkFtS * dt;
    kuhEg.raft.forEach((r, i) => { if (r.infl > 0) { r.infl = Math.max(0, r.infl - dt); if (!r.infl) { _k9Log(`보트 ${i + 1} 팽창`); _k9Say(`구명보트 ${i + 1} 팽창 — 탑승 · 고정줄 절단`, ''); } } });
    if (!kuhElt.dep && (kuhEg.g >= K9.eltG || kuhEg.depth >= _k9Lim('eltWater'))) kuhEltDeploy(kuhEg.g >= K9.eltG ? `충격 ${kuhEg.g.toFixed(1)} G` : `침수 ${_k9Lim('eltWater')} ft`);
    if (kuhElt.tx) kuhElt.t += dt;
    const S9 = kuhEgStat();
    if (S9.done && !kuhEg.log.some(x => x[0] === '모두 탑승')) { _k9Log('모두 탑승'); _k9Say(`🚪 탈출 끝 — 모두 탑승 ${Math.round(kuhEg.t)}초`, ''); }
  }
  let _k9T = 0, _k9Blink = 0;
  function kuhSys6Step(dt) {
    if (!KUH_HUMS) return;
    try { _k9DitchWatch(); } catch (e) { _swallow(e); }
    try { _k9EgStep(dt); } catch (e) { _swallow(e); }
    try { _k9HeelsStep(dt); } catch (e) { _swallow(e); }
    try { _k9PaStep(dt); } catch (e) { _swallow(e); }
  }
  function kuhSys6Tick(now) {
    const dt = _k9T ? Math.min(1, (now - _k9T) / 1000) : 0; _k9T = now;
    if (dt > 0) kuhSys6Step(dt * (S.running !== false ? (Number(simRate()) || 1) : 1));   // 착수 뒤(비행 멈춤)에도 탈출 시간은 흐른다
    if (kuhPa.rec === 'ARM') _k9RecPaint((_k9Blink = (_k9Blink + 1) % 4) < 2);
  }
  if (KUH_HUMS) frameOn('kuhSys6', kuhSys6Tick, 5);
  function kuhSys6Clear() {
    kuhEgressEnd();
    Object.assign(kuhElt, { dep: false, tx: false, how: '', t: 0 });
    Object.assign(kuhHeels, { latch: '', imm: [false, false], immFail: false, t: 0, heat: 0, out: false });
    ['L', 'R'].forEach(s => { kuhFad.rel[s] = 0; kuhFad.rope[s] = true; kuhFad.n[s] = 0; });
    Object.assign(kuhPa, { rec: '', armT: 0, tx: '', txT: 0, aux: false, loudSaid: false });
    kuhPa.cb.AMP = kuhPa.cb.CONT = true;
    try { _k9DitchSeen = simDitchLast; } catch (e) { _swallow(e); }
  }
  function kuhSys6Count() {
    return (kuhEg.on ? 1 : 0) + (kuhElt.dep || kuhElt.tx ? 1 : 0) + (kuhHeels.latch ? 1 : 0) + (kuhHeels.immFail ? 1 : 0) +
      (!kuhPa.cb.AMP || !kuhPa.cb.CONT ? 1 : 0) + ['L', 'R'].filter(s => kuhFad.rel[s]).length;
  }
  appHook('startStateApply', () => { if (KUH_HUMS) kuhSys6Clear(); });

  // ══════════ 🚪 흰수리 계통 6 창 ══════════
  let _k9Tab = 'eg';
  const _k9Win = appModal('kuhsys6-wrap', {
    cls: 'diag-like', attr: 'k9',
    onClick(v) {
      const [a, b, c] = v.split(':');
      if (a === 'tab') _k9Tab = b;
      else if (a === 'clear') kuhSys6Clear();
      else if (a === 'frame') kuhFrameSet(b);
      else if (a === 'cab') kuhCabSet(b, b === 'zone' ? c : +c);
      else if (a === 'cabadd') kuhCabAdd();
      else if (a === 'fad') kuhFadSet(b, c.replace(/[-+\d.]+$/, ''), +(c.match(/[-+\d.]+$/) || [0])[0]);
      else if (a === 'fadrel') kuhFadRel(b, +c);
      else if (a === 'cb') kuhPa.cb[b] = !kuhPa.cb[b];
      else if (a === 'eg') kuhEgressStart(b);
      else if (a === 'egend') kuhEgressEnd();
      else if (a === 'pob') kuhEg.pob = clamp(kuhEg.pob + +b, 1, 30);
      else if (a === 'door') kuhEgDoor(b, c);
      else if (a === 'win') kuhEgWin(b);
      else if (a === 'raft') kuhRaftStep(+b, +c, false);
      else if (a === 'raftskip') kuhRaftStep(+b, 4, true);
      else if (a === 'selt') kuhSEltOn();
      else if (a === 'elt') kuhEltDeploy('수동 DEPLOY');
      else if (a === 'imm') kuhHeels.immFail = !kuhHeels.immFail;
      _k9Render();
    },
    onOpen: () => { _k9Render(); frameOn('kuhSys6Win', _k9Render, 2); },
    onClose: () => frameOff('kuhSys6Win'),
  });
  function kuhSys6Open(tab) { if (tab) _k9Tab = tab; _k9Win.open(); }
  const _k9B = (act, txt, on, tip) => `<button class="sim-btn${on ? ' on' : ''}" data-k9="${escHtml(act)}"${tip ? ` title="${escHtml(tip)}"` : ''} style="font-size:11px;padding:4px 6px">${escHtml(txt)}</button>`;
  const _k9R = (k, v, c) => `<tr><td>${escHtml(k)}</td><td style="color:${c || 'inherit'}"><b>${v}</b></td></tr>`;
  const _k9Row = h => `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">${h}</div>`;
  const _k9N = t => `<div class="set-note">${t}</div>`;
  const _k9Ck = (t, ok, c) => `<tr><td style="color:${ok ? '#3ad13a' : c || '#888'}">${ok ? '✓' : '○'}</td><td>${escHtml(t)}</td></tr>`;
  function _k9Render() {
    const w = document.getElementById('kuhsys6-wrap'); if (!w || w.style.display !== 'flex') return;
    const tabs = [['eg', '🚪 탈출 · 구명보트'], ['elt', '📡 ELT · HEELS'], ['fad', '🪢 패스트로프(FAD)'], ['pa', '📢 PA 방송'], ['cab', '🚑 환자 · 바닥 하중'], ['toc', '📖 5장 목차']]
      .map(([k, t]) => `<button class="sim-btn${_k9Tab === k ? ' on' : ''}" data-k9="tab:${k}">${t}</button>`).join(' ');
    const G = '#3ad13a', A = '#ffb000', R = '#ff5555';
    let body = '';
    if (_k9Tab === 'eg') {
      const E = kuhEg, S9 = kuhEgStat();
      let infl = false; try { infl = !!kuhEfs.infl; } catch (e) { _swallow(e); }
      const dn = { '': '닫힘', DOOR: '사출됨', WINH: '창 손잡이 당김(시일 제거)', WIN: '창 투하됨' };
      body = `<table class="kl-tbl">${_k9R('상태', E.on ? `${escHtml(E.kind)} · ${Math.round(E.t)}초 · 충격 ${E.g.toFixed(1)} G${E.sink ? ` · 수심 ${E.depth.toFixed(1)} ft` : ''}` : '탈출 훈련 아님(착수하면 저절로 · 아래에서 시작)', E.on ? (E.sink ? R : A) : '')}` +
        _k9R('비상부주', infl ? '팽창 — 조종실 문 사출이 어렵다(창문 사출)' : '안 폄', infl ? A : '') +
        _k9R('조종실 문 L · R', `${dn[E.door.L]} · ${dn[E.door.R]}`) +
        _k9R('승객실 창 L1 · L2 · R1 · R2', Object.entries(E.win).map(([k, v]) => `${k} ${['닫힘', '띠 당김', '투하'][v]}`).join(' · ')) +
        _k9R('구명보트', E.raft.map((r, i) => `${i + 1}: ${r.step}/5${r.infl > 0 ? ` 팽창 ${Math.ceil(r.infl)}초` : ''}${r.tied === false ? ' · 결박 생략' : ''}${r.board ? ` · ${r.board}명` : ''}`).join(' │ ')) +
        _k9R('탑승', `${S9.board} / ${E.pob}명 · 보트 수용 인가 ${S9.cap} · 최대 ${S9.max}`, S9.done ? G : S9.board > S9.cap ? A : '') +
        _k9R('S-ELT/PLB', `${E.sElt.taken ? `${E.sElt.taken}개 휴대` : '보트 가방'}${E.sElt.on ? ' · 발신' : ''} (이 기체 ${kuhSEltN()}개 — ${kuhFrame.s === 'B' ? '004~' : '001~003'})`, E.sElt.on ? G : '') + `</table>` +
        _k9Row(_k9B('eg:float', '착수 — 부주 전개', false) + _k9B('eg:sink', '전복 · 침수', false) + _k9B('eg:crash', '세게 부딪힘(5G+)', false) + _k9B('egend', '탈출 훈련 끝', false) +
          _k9B('pob:-1', '탑승 −1', false) + _k9B('pob:1', '탑승 +1', false)) +
        (E.on ? `<div class="set-note" style="margin-top:6px"><b>나갈 곳</b></div>` +
          _k9Row(['L', 'R'].map(s => _k9B(`door:${s}:door`, `조종실 문 ${s} 사출 레버`, E.door[s] === 'DOOR') + _k9B(`door:${s}:win`, `조종실 창 ${s} ${E.door[s] === 'WINH' ? '위를 민다' : '사출 손잡이'}`, E.door[s] === 'WIN')).join('') +
            Object.keys(E.win).map(k => _k9B(`win:${k}`, `승객실 창 ${k} ${E.win[k] ? 'PUSH HERE' : '투하 띠'}`, E.win[k] >= 2)).join('')) +
          E.raft.map((r, i) => `<div class="set-note" style="margin-top:6px"><b>구명보트 ${i + 1}</b></div>` +
            _k9Row(K9_RAFT.map((t, j) => _k9B(`raft:${i}:${j + 1}`, `${j + 1} ${t}`, r.step > j)).join('') + (r.step === 2 ? _k9B(`raftskip:${i}`, '긴급 — 결박 생략하고 투척', false) : ''))).join('') +
          _k9Row(_k9B('selt', `S-ELT/PLB ${E.sElt.on ? '끄기' : 'ON'}`, E.sElt.on)) : '') +
        (E.log.length ? `<div class="set-note" style="margin-top:6px"><b>걸린 시간</b> ${E.log.map(([t, s]) => `${escHtml(t)} ${s}초`).join(' · ')}</div>` : '') +
        _k9N(`FLM 3.1 · 5.4 — 조종실 문은 사출 레버(힌지 나사가 풀려 문이 떨어진다) · 비상부주가 팽창해 어려우면 창문 사출 손잡이로 시일을 떼고 창 위를 민다. 승객실 창은 투하 띠를 당겨 시일을 떼고 PUSH HERE(적색)를 밖으로.
          구명보트 2척(비행조종장치 격실 뒤 · 인가 ${_k9Lim('raftCap')} · 최대 ${_k9Lim('raftMax')}명): ① S-ELT 분리 · 휴대 ② 고정 스트랩 · 가방 분리 ③ 적색 고정줄(${_k9Lim('raftLine')} m)을 화물고리에 HH 매듭 2회 이상(긴급 시 생략) ④ 투척 뒤 고정줄 또는 백색 고리줄을 ${_k9Lim('raftPull')} cm 이상 당김 — ${_k9Lim('raftInflLo')}~${_k9Lim('raftInfl')}초 팽창 ⑤ 탑승 · 내부 나이프로 고정줄 절단.`);
    } else if (_k9Tab === 'elt') {
      const H = kuhHeels, oat = _k9Oat();
      let lit = false; try { lit = heelsLit(); } catch (e) { _swallow(e); }
      const sw = _k9Ov('heels', 'OFF');
      const heating = H.latch || H.pwr ? (oat < _k9Lim('heelsCold') && H.heat < _k9Lim('heelsHeat') * 60) : false;
      body = `<table class="kl-tbl">${_k9R('AD-ELT', kuhElt.dep ? `분리 · 전개(${escHtml(kuhElt.how)}) — 발신 ${Math.round(kuhElt.t)}초` : kuhElt.tx ? `기체에 붙어 발신(${escHtml(kuhElt.how)})` : '대기', kuhElt.dep ? R : kuhElt.tx ? A : G)}` +
        _k9R('CPI 패널', `TRANSMIT ${escHtml(String(_k9Ov('cpiTransmit', 'NORM')))} · ARMED ${escHtml(String(_k9Ov('cpiArmed', 'NORM')))}`) +
        _k9R('HEELS 스위치', escHtml(sw)) +
        _k9R('HEELS 감지', `전원 상실 ${H.pwr ? 'O' : '—'} · 침수 ${H.imm.map((x, i) => `#${i + 1} ${x ? '젖음' : '—'}`).join(' ')}${H.immFail ? '(#1 고장)' : ''} · 충격 ${kuhEg.on ? kuhEg.g.toFixed(1) + ' G' : '—'}`) +
        _k9R('HEELS 등 12개', lit ? `켜짐 ${Math.floor(H.t / 60)}분 ${Math.round(H.t % 60)}초` : heating ? `난방 중 ${Math.ceil(_k9Lim('heelsHeat') * 60 - H.heat)}초(${oat.toFixed(0)}°C)` : H.out ? '꺼짐 — 배터리 다 씀' : '꺼짐', lit ? G : heating ? A : '') + `</table>` +
        _k9Row(_k9B('elt', 'AD-ELT 수동 DEPLOY', kuhElt.dep) + _k9B('imm', '침수 감지기 #1 고장', H.immFail) + _k9B('eg:sink', '전복 · 침수 시작', false) + _k9B('eg:crash', '충격 5G+ 시작', false)) +
        _k9N(`FLM 5.2 AD-ELT(테일붐 비컨 + 중앙콘솔 CPI) — 충격(G 센서) 또는 수심 ${_k9Lim('eltWater')} ft 이상이면 저절로 분리 · 전개 · 수동 TRANSMIT(기체에 붙은 채) · DEPLOY(덮개 ARMED) · 406.025 MHz ${_k9Lim('eltHr')}시간 이상 · 121.5 / 243.0 MHz.
          5.31 S-ELT/PLB — 구명보트 가방 · 승객실(기체 001~003 한 개 · 004~ 두 개) · 당김줄 또는 ON/OFF/TEST · 406.025 ${_k9Lim('eltHr')}시간+ · 121.5/243.0 ${_k9Lim('sEltHr')}시간+ · PTT 음성.
          5.3 HEELS — 등 12(조종실 · 승객실 문마다 3) · 침수 감지기 2 · 충격 감지기 1 · 전용 배터리 3 · ARM 이면 전원 상실 · 침수(둘 가운데 하나) · ${_k9Lim('heelsG')} G 이상에서 켜짐(${_k9Lim('heelsMin')}분 이상) · ${_k9Lim('heelsCold')}°C 아래면 난방 ${_k9Lim('heelsHeat')}분 뒤.`);
    } else if (_k9Tab === 'fad') {
      const F = kuhFadStat();
      const st = s => kuhFad.inst[s] ? `${kuhFad.rope[s] ? `${kuhFad.n[s]}명 · ${F[s].load} lb` : '줄 분리됨'}${kuhFad.rel[s] ? ` · 분리 ${kuhFad.rel[s]}/3` : ''}` : '안 달림';
      body = `<table class="kl-tbl">${['L', 'R'].map(s => _k9R(`FAD ${s}(${K9.fadArm[s][0]} / ${K9.fadArm[s][1] > 0 ? '+' : ''}${K9.fadArm[s][1]} in)`, st(s), F[s].over || F[s].pers ? R : kuhFad.inst[s] ? G : '')).join('')}` +
        _k9R('한 사람(장구 포함)', `${kuhFad.pw} lb`) +
        _k9R('횡 CG', `${F.lat.toFixed(2)} in · ${F.latSt}${F.one ? ' — 한쪽만 운용: 횡 CG 확인(FLM 5.29)' : ''}`, F.latSt === 'EXCEED' ? R : F.latSt === 'CAUTION' || F.one ? A : G) + `</table>` +
        ['L', 'R'].map(s => `<div class="set-note" style="margin-top:6px"><b>FAD ${s}</b></div>` +
          _k9Row(_k9B(`fad:${s}:inst`, kuhFad.inst[s] ? '장착됨(41.9 lb)' : '장착', kuhFad.inst[s]) + _k9B(`fad:${s}:n-1`, '−1명', false) + _k9B(`fad:${s}:n1`, '+1명', false) +
            K9_REL.map((t, i) => _k9B(`fadrel:${s}:${i + 1}`, `분리 ${i + 1} ${t}`, kuhFad.rel[s] > i)).join(''))).join('') +
        _k9Row(_k9B('fad:L:pw-10', '사람 −10 lb', false) + _k9B('fad:L:pw10', '사람 +10 lb', false)) +
        _k9N(`FLM 5.29 · SDS 25-72-01 — 승객실 천정 좌 · 우 한 쌍 · 쓸 때 바를 밖으로 밀어 거치 · 최대 운용 하중 ${_k9Lim('fadLoad')} lb(252 kg) · 한 줄에 ${_k9Lim('fadPers')}명 · 한쪽만 최대 하중이면 임무 전 횡 CG 확인(W&B 에 FAD 장비 · 줄의 사람이 들어간다).
          비상 분리 — ① 퀵릴리즈 손잡이 안전핀 제거 ② 손잡이 당김 ③ 패스트로프 분리 확인. 투입 호버 높이 · 속도는 교범에 없다(부대 SOP).`);
    } else if (_k9Tab === 'pa') {
      const P = kuhPaPower();
      body = `<table class="kl-tbl">${_k9R('전원', P.ok ? 'ON' : escHtml(P.why), P.ok ? G : R)}` +
        _k9R('A790', `MIC ${escHtml(String(_k9Ov('paMic', 'RADIO')))} · VOL ${_k9Ov('paVol', 0)} · ${['paSiren', 'paTrill', 'paPlay'].filter(k => _k9Ov(k, 0)).map(k => k.slice(2).toUpperCase()).join(' ') || '톤 없음'}${kuhPa.aux ? ' · AUX-PA' : ''}`) +
        _k9R('AUX-REC', kuhPa.rec === 'ARM' ? `녹음 준비 — ${Math.max(0, _k9Lim('paRecArm') - kuhPa.armT).toFixed(1)}초 안에 다시` : kuhPa.rec === 'REC' ? `녹음 중 ${Math.round(kuhPa.txT)}초` : '—', kuhPa.rec ? A : '') +
        _k9R('녹음한 메시지', kuhPa.msg ? `${kuhPa.msg}초 — PLAY 로 재생` : '없음') +
        _k9R('방송한 시간', `${Math.round(kuhPa.air)}초`) + `</table>` +
        `<table class="kl-tbl" style="margin-top:6px">${kuhPaSteps().map(([t, ok]) => _k9Ck(t, ok)).join('')}</table>` +
        _k9Row(_k9B('cb:AMP', `CB PA AMP ${kuhPa.cb.AMP ? 'In' : 'Out'}`, !kuhPa.cb.AMP) + _k9B('cb:CONT', `CB PA CONT ${kuhPa.cb.CONT ? 'In' : 'Out'}`, !kuhPa.cb.CONT)) +
        _k9N(`FLM 5.26 — 조종석 중앙콘솔 하단(12번) PA 제어기 · 음성증폭기 · 외부 확성기 · AUX-IN · DC NON-ESS 28 V(CB PA AMP · PA CONT) · CONSOLE LTS LOWER 5 V · ${_k9Lim('paWt')} lb(종 42.8 · 횡 0).
          MIC RADIO(미사용) · PA(마이크 방송) · REC(PTT 누르는 동안 녹음) · SIREN · TRILL · PLAY(누르면 켜짐 · 다시 누르면 멈춤) · AUX-PA(AUX-IN 방송) · AUX-REC(한 번 → REC 점멸 · ${_k9Lim('paRecArm')}초 안에 다시 → 녹음) · VOL(전원 · 지상 점검은 가운데 아래).`);
    } else if (_k9Tab === 'cab') {
      const C = kuhCabCalc();
      body = `<table class="kl-tbl">${_k9R('짐(의료장비 · 환자 등)', `${kuhCab.wt} lb · 받침 ${kuhCab.area.toFixed(1)} sq.ft · 화물 ${_K9_ZONE[kuhCab.zone]}`)}` +
        _k9R('바닥 하중', `${Math.round(C.psf)} / ${C.lim} lb/sq.ft${C.ok ? '' : ` — 받침 ${C.needArea.toFixed(1)} sq.ft 이상`}`, C.ok ? G : R) +
        _k9R('총중량(지금 → 더하면)', `${Math.round(C.gw).toLocaleString()} → ${Math.round(C.gwAfter).toLocaleString()} lb(최대 ${C.maxGw.toLocaleString()})`, C.gwOk ? G : R) +
        _k9R('접이식 탁자', kuhCab.table ? `W&B 에 넣음 ${_k9Lim('tableWt')} lb(${K9.tableArm[0]} / ${K9.tableArm[1]})` : '기본중량에 들어 있음', '') +
        _k9R('구급낭', `${_k9Lim('firstAid')}개 — 승객실 비행조종장치 격실 옆(FLM 7.2.4)`) +
        _k9R('호이스트 인양', `100 ~ 600 lb · STA ${KUH_WB.arm.hoist[0]} · BL +${KUH_WB.arm.hoist[1]} in(FLM 5.23)`) + `</table>` +
        _k9Row(_k9B('cab:wt:-50', '−50 lb', false) + _k9B('cab:wt:50', '+50 lb', false) + _k9B('cab:area:-0.5', '받침 −0.5', false) + _k9B('cab:area:0.5', '받침 +0.5', false) +
          Object.keys(_K9_ZONE).map(z => _k9B(`cab:zone:${z}`, `화물 ${_K9_ZONE[z]}`, kuhCab.zone === z)).join('') + _k9B('cabadd', 'W&B 에 더하기', false) + _k9B('cab:table:0', '탁자 W&B', kuhCab.table)) +
        _k9N(`FLM 1.11 그림 4 — 승객실 화물 바닥 하중 최대 ${_k9Lim('floorLoad')} lb/sq.ft(최대 이륙중량 19,200 lb 안) · 구역 D · E · F. 6.5 — 접이식 탁자 ${_k9Lim('tableWt')} lb(종 119.0 · 횡 −18.5 in).
          ※ 교범(FLM · SDS · AMM)에는 들것 장착 위치 · 개수 · 의료장비 전원 · 의료용 산소 자료가 없다 — 짐 무게 · 받침 면적으로 바닥 하중만 본다.`);
    } else {
      const f = kuhFrame.s, miss = K5_TOC.filter(r => !kuhFrameHas(r[0]));
      body = _k9Row(['A', 'B'].map(s => _k9B(`frame:${s}`, `기체 ${s} (${K5_FRAMES[s]})`, f === s)).join('')) +
        _k9N(`이 기체(${f})에 없는 장비: ${miss.map(r => `${r[0]} ${escHtml(r[1])}`).join(' · ')} · S-ELT/PLB ${kuhSEltN()}개`) +
        `<div style="max-height:46vh;overflow:auto;margin-top:6px"><table class="kl-tbl"><tr><td>절</td><td>장비</td><td>A</td><td>B</td></tr>${K5_TOC.map(([s, n, a, b]) => `<tr${(f === 'B' ? b : a) ? '' : ' style="opacity:.5"'}><td>${s}</td><td>${escHtml(n)}</td><td>${a ? 'O' : 'X'}</td><td>${b ? 'O' : 'X'}</td></tr>`).join('')}</table></div>` +
        _k9N('FLM 5.0 Page 3 — 기체 일련번호에 따른 탑재 장비 적용 · 5.1 ~ 5.33.');
    }
    const html = `<div class="set-box diag-box"><div class="set-bar"><b>🚪 흰수리 계통 6 — 탈출 · 구명보트 · ELT · HEELS · 패스트로프 · PA · 객실 하중 · 5장</b><button class="sim-btn" data-k9="x">✕</button></div>` +
      (KUH_HUMS ? '' : '<div class="set-note">흰수리(KUH-1CG)에서 씁니다.</div>') + `<div style="margin:6px 0;display:flex;flex-wrap:wrap;gap:4px">${tabs}</div>${body}` +
      `<div class="set-row" style="margin-top:8px"><span>넣은 상황 ${kuhSys6Count()}</span><div>${_k9B('clear', '모두 풀기', false)}</div></div></div>`;
    if (w._h !== html) { w._h = html; w.innerHTML = html; }
  }
  appRegister({ kuhSys6Open });
  SCN_EMG.push(['🚪 흰수리 착수 뒤 탈출 · 구명보트 · ELT · HEELS', 'kuhSys6Open', () => (kuhEg.on ? `탈출 ${Math.round(kuhEg.t)}초` : '')]);
  Object.assign(self, { kuhFrame, kuhFrameSet, K5_TOC, kuhFrameHas, kuhSEltN, kuhCab, kuhCabCalc, kuhCabSet, kuhCabAdd, kuhFad, kuhFadLoad, kuhFadSet, kuhFadRel, kuhFadStat, kuhPa, kuhPaPower, kuhPaSteps, kuhEg, kuhEgressStart, kuhEgressEnd, kuhEgDoor, kuhEgWin, kuhRaftStep, kuhSEltOn, kuhEgStat, kuhElt, kuhHeels, kuhSys6Step, kuhSys6Clear, kuhSys6Count, kuhSys6Open });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
