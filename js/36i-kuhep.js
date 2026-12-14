'use strict';
// ══════════════════════════════════════════════════════
// 36i-kuhep.js — 흰수리(KUH-1CG) 훈련 · 평가 1 — 교범 보완 '20대 주제' 묶음 4(EP 채점 15 · 조건부 고장 16)
//   ⑮ 비상절차(EP) 연습 · 자동 채점 — 교관이 고장을 넣으면(🎬 시나리오 → 🚨) 그 절차(09c-cdu-checklist.js 비상 및 고장 조치)를 짝지어
//      조종사가 움직인 스위치(오버헤드 · 하부 콘솔 — 17-upper.js ovhdOn: 시각 · 스위치 · 새 위치)를 이벤트 줄에 적고 채점한다:
//      순서(맞게 한 순서의 가장 긴 오름차순 비율) · 빠뜨림(즉시 조치 −25 · 뒤 단계 −10) · 불필요한 조작(−5 · 최대 −20) ·
//      치명적 오조작(정상 엔진 PCD IDLE/OFF · 정상 엔진 FIRE 레버 · BP · 연료 차단 — 곧바로 불합격) · 반응 시간(첫 조작까지 · 즉시 조치 끝 · 모두 끝) ·
//      유지 항목(NR 운용 범위 · 한 엔진 속도 — 머문 시간 비율). 등급 우수 · 만족 · 보통 · 미흡 · 불합격 — 기록은 이 기기에(kuhEpHist)
//      즉시 조치 = Memory Items — 교범 3.1.2 · 점검표의 밑줄 항목(교범 보완 ⑤ — 예전 ''›' 앞 단계' 기준은 버렸다) ·
//      감점 · 시간 기준(K4)은 교관이 정하는 값이다(교범에 없음 — 기관 기준이 있으면 그 값으로 바꾼다)
//   교범 보완 ⑤~⑧ — 매크로(EMER ENG SHUTDOWN · EMER APU START) · 두 엔진 고장 · 꼬리로터(비행 · 제자리) · AFCS FAIL · 화재(전기 · APU · 지상) ·
//      BATT TEMP · FAIL FIX · 구동축 · 연기 · 불시착수 절차를 더했다
//   ⑯ 조건부 고장 — 매 박자 상태(AGL · IAS · TQ · 제자리 시간 · 외기 · 구름 속 · 지상 · 고도 · 승강률 · 이륙 뒤 시간)를 규칙(JSON)으로 보고
//      모든 조건(AND)이 맞으면 — 통과(edge: 한 번 아니었다가 맞을 때) · 지속(for 초) · 지연(delay 초) — 고장을 넣는다
//      (엔진 정지 · FAIL FIX · 꼬리로터 · 착빙 · CAS · 화재 · MGB · EP 연습). 규칙 넷은 기본(교범 보완 요약의 예) · 교관 규칙은 kuhTrig 에 저장 · 파일로 주고받기
// ══════════════════════════════════════════════════════
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const K4 = {
    epMax: 180,        // 채점 끝(초) — 이때까지 못 한 단계는 빠뜨림
    keepEnd: 60,       // 유지 항목만 있는 절차(한 엔진 고장)의 채점 시간(초)
    immT: 20, allT: 90,   // 즉시 조치 · 모든 단계를 끝내야 하는 시간(초)
    penImm: 25, penFol: 10, penSeq: 15, penWrong: 5, penWrongMax: 20, penTime: 15, penKeep: 15,
    keepMin: 80, keepGrace: 3,   // 유지 항목 — 이 비율(%) 아래면 감점 · 처음 몇 초는 보지 않는다(고장 직후 출렁임)
    iasBand: [50, 100],   // 한 엔진 속도(PERF OEI 속도 구간이 없을 때)
    spd75: 5, landVs: -300,
  };
  // 교범 보완 ⑤~⑦ — 자동회전 속도(최소 강하 75 · 최대 활공 100 KIAS — FLM 3.2.5.2) · 무동력으로 보는 토크 · 제자리 꼬리로터 '컬렉티브 감소'로 볼 토크 낙차(교관 값) · 착수 자세
  const K6E = { autoV: [75, 100], autoTq: (TUNE.kuhFlm && TUNE.kuhFlm.offTq) || 10, colDrop: 10, ditchPitch: 5 };
  const _epOv = (id, d) => { const v = ovhdGet(id); return v === undefined ? d : v; };
  const _epIas = () => afcsIasNow();
  const _gnd = () => { try { return !!_simOnGnd; } catch (e) { return false; } };
  const _nr = () => { try { return engParams().nr; } catch (e) { return 100; } };
  // 엔진 쪽 스위치 — 절차에 없는데 움직이면 '불필요한 조작'
  const _WATCH = ['pcd1', 'pcd2', 'fuel1', 'fuel2', 'fire1', 'fire2', 'trng1', 'trng2', 'bp1', 'bp2', 'xFeed', 'xferSel', 'aux1Xfer', 'aux2Xfer', 'f5Xfer',
    'fireExtRes', 'gen1', 'gen2', 'apuGen', 'apuContr', 'airSour', 'emergPump', 'batt', 'tru1', 'tru2', 'apuFire'];
  // 정상 엔진(o)을 건드리는 치명적 오조작
  const _fatalEng = o => [
    [ev => ev.id === 'pcd' + o && (ev.v === 'IDLE' || ev.v === 'OFF'), `정상 엔진(ENG${o}) PCD 를 IDLE/OFF`],
    [ev => ev.id === 'fire' + o && ev.v === 'ARM', `정상 엔진(ENG${o}) FIRE 레버를 당김`],
    [ev => ev.id === 'bp' + o && ev.v === 'OFF', `정상 엔진(ENG${o}) BP 를 OFF`],
    [ev => ev.id === 'fuel' + o && ev.v === 'CLOSE', `정상 엔진(ENG${o}) 연료를 차단`],
  ];
  const _fatalAir = () => [[ev => /^pcd[12]$/.test(ev.id) && (ev.v === 'IDLE' || ev.v === 'OFF') && !_gnd(), '공중에서 엔진 PCD 를 IDLE/OFF(이 고장에서 엔진을 내리지 않는다)']];
  // 단계: [id, 글, 종류(do · keep · info), 즉시 조치, 맞았나(ep), 스위치 id[] , 묶음(같은 줄 — 그 안에서는 순서를 따지지 않는다) , 먼저(id)]
  const _spdKeep = ep => ['spd', `한 엔진 속도 유지(${ep.band[0]}~${ep.band[1]} KIAS)`, 'keep', false, () => { const v = _epIas(); return v >= ep.band[0] && v <= ep.band[1]; }];
  const _nrKeep = () => ['nr', `컬렉티브 – 조절. NR 운용 범위 유지(${kuhLimV('nrOnLo')}~${kuhLimV('nrOnHi')}%)`, 'keep', false, () => { const v = _nr(); return v >= kuhLimV('nrOnLo') && v <= kuhLimV('nrOnHi'); }];
  const _sw = (id, v) => () => [].concat(v).includes(_epOv(id, null));
  const _nrOff = imm => ['nr', `AUTOROTATE — 컬렉티브 최하단 · NR 무동력 범위(${kuhLimV('nrOffLo')}~${kuhLimV('nrOffHi')}%)`, 'keep', imm, () => { const v = _nr(); return v >= kuhLimV('nrOffLo') && v <= kuhLimV('nrOffHi'); }];
  const _tq = () => { try { const P = engParams(); return Math.max(P.e1.tq, P.e2.tq); } catch (e) { return S.tq || 0; } };
  // 매크로(FLM 3.1.2) — EMER ENG SHUTDOWN = PCD OFF → ENG FUEL SYS CLOSE → FUEL BP OFF · EMER APU START = APU CONTR ON → APU/GPU APU GEN
  //   엔진 둘이면 같은 줄(묶음)로 — 그 안에서는 1 · 2 순서를 따지지 않는다
  const _shut = (ns, imm, g0) => {
    const two = ns.length > 1, out = [];
    [['pcd', 'PCD#', 'OFF'], ['fuel', 'ENG# FUEL SYS', 'CLOSE'], ['bp', 'BP#', 'OFF']].forEach(([k, lbl, v], i) => ns.forEach(m =>
      out.push([k + m, `${i ? '' : 'EMER ENG SHUTDOWN — '}${lbl.replace('#', m)} – ${v}`, 'do', imm, _sw(k + m, v), [k + m], two ? (g0 || 10) + i : 0, i ? ['pcd', 'fuel'][i - 1] + m : undefined])));
    return out;
  };
  const _apuStart = imm => [['apu', 'EMER APU START — APU CONTR – ON', 'do', imm, _sw('apuContr', 'ON'), ['apuContr']],
    ['apug', 'APU/GPU – APU GEN', 'do', imm, _sw('apuGen', 'APU GEN'), ['apuGen'], 0, 'apu']];
  const _trOn = m => { if (typeof simTrFailSet === 'function') simTrFailSet(m); else uiToast('꼬리로터 고장은 SIM 모드에서 들어간다', 'warn', 2500); };
  const _trOff = () => { if (typeof simTrFailSet === 'function') simTrFailSet(null); };
  const EP_DEFS = {
    oei: {
      name: '한 엔진 고장(ENG OUT)', eng: true, cas: n => `${n} ENG OUT`,
      inject: n => kuhEngFault(n, 'FLAMEOUT_PMA', true), clear: n => kuhEngFault(n, 'FLAMEOUT_PMA', false),
      steps: (n, ep) => [_nrKeep(), _spdKeep(ep), ['land', '› LAND AS SOON AS POSSIBLE / PRACTICABLE', 'info']],
      free: n => ['pcd' + n, 'apuContr', 'airSour'], fatal: (n, o) => _fatalEng(o),
    },
    relight: {
      name: '비행 중 엔진 재시동', eng: true, cas: n => `${n} ENG OUT(PMA 고장 — 자동 재점화 안 됨)`,
      inject: n => kuhEngFault(n, 'FLAMEOUT_PMA', true), clear: n => kuhEngFault(n, 'FLAMEOUT_PMA', false),
      steps: (n, ep) => [
        ..._apuStart(false),
        ['air', 'AIR SOUR – APU', 'do', false, _sw('airSour', 'APU'), ['airSour']],
        ['off', `PCD${n} – OFF`, 'do', false, _sw('pcd' + n, 'OFF'), ['pcd' + n]],
        ['fly', `PCD${n} – FLY`, 'do', false, _sw('pcd' + n, 'FLY'), ['pcd' + n], 0, 'off'],
        _nrKeep(), _spdKeep(ep)],
      fatal: (n, o) => _fatalEng(o),
    },
    fire: {
      name: '비행 중 엔진 화재', eng: true, cas: n => `${n} ENGINE FIRE`,
      inject: n => fireStart('e' + n, 1), clear: () => fireReset(),
      steps: (n, ep) => [_spdKeep(ep),
        ['pcd', `PCD${n} – OFF`, 'do', true, _sw('pcd' + n, 'OFF'), ['pcd' + n]],
        ['arm', `ENG${n} FIRE 레버 – 당김`, 'do', true, _sw('fire' + n, 'ARM'), ['fire' + n]],
        ['ext', 'FIRE EXTGH – MAIN 또는 RESERVE', 'do', true, ep2 => ep2.ev.some((e, i) => i >= ep2.ix.arm && e.id === 'fireExtRes' && (e.v === 'MAIN' || e.v === 'RESERVE')), ['fireExtRes'], 0, 'arm'],   // 레버를 당긴 뒤 방출해야 그 엔진에 들어간다(같은 박자여도 차례로 — 조작 줄의 자리)
        ['bp', `BP${n} – OFF`, 'do', true, _sw('bp' + n, 'OFF'), ['bp' + n]],
        ['land', '› LAND AS SOON AS POSSIBLE', 'info']],
      fatal: (n, o) => _fatalEng(o),
    },
    mgb: {
      name: 'MGB TOT P 경고', eng: false, cas: () => 'MGB TOT P',
      inject: () => kuhCasFltSet('MGB TOT P', true), clear: () => kuhCasFltSet('MGB TOT P', false),
      steps: () => [
        ['land', `LAND AS SOON AS POSSIBLE(강하 시작 ${K4.landVs} fpm 또는 착륙)`, 'do', true, () => _gnd() || (S.vs || 0) <= K4.landVs],
        ['spd', `속도 – 75 KIAS(±${K4.spd75})`, 'do', false, () => Math.abs(_epIas() - 75) <= K4.spd75 || _gnd()],
        ..._apuStart(false),
        ['g1', 'GEN1 – OFF', 'do', false, _sw('gen1', 'OFF'), ['gen1'], 1],
        ['g2', 'GEN2 – OFF', 'do', false, _sw('gen2', 'OFF'), ['gen2'], 1]],
      fatal: () => _fatalAir(),
    },
    hyd: {
      name: '1 HYD PUMP 주의', eng: false, cas: () => '1 HYD PUMP',
      inject: () => kuhCasFltSet('1 HYD PUMP', true), clear: () => kuhCasFltSet('1 HYD PUMP', false),
      steps: () => [['ep', 'EMERG PUMP – ON', 'do', false, _sw('emergPump', 'ON'), ['emergPump']], ['land', '› E-PUMP ON 확인 · LAND AS SOON AS PRACTICABLE(안 되면 POSSIBLE)', 'info']],
      fatal: () => _fatalAir(),
    },
    fuelp: {
      name: '#ENG FUEL P 주의(한 엔진 비행 가능)', eng: true, cas: n => `${n} ENG FUEL P`,
      inject: n => kuhCasFltSet(`${n} ENG FUEL P`, true), clear: n => kuhCasFltSet(`${n} ENG FUEL P`, false),
      steps: (n, ep) => [_spdKeep(ep), ['bp', `BP${n} – OFF`, 'do', false, _sw('bp' + n, 'OFF'), ['bp' + n]], ['land', '› LAND AS SOON AS PRACTICABLE(한 엔진 비행 불가면 POSSIBLE · 착륙 뒤 EMER ENG SHUTDOWN)', 'info']],
      fatal: (n, o) => _fatalEng(o),
    },
    fflt: {
      name: '#ENG F/FLT 주의', eng: true, cas: n => `${n} ENG F/FLT`,
      inject: n => kuhCasFltSet(`${n} ENG F/FLT`, true), clear: n => kuhCasFltSet(`${n} ENG F/FLT`, false),
      steps: n => [
        ['xf', `FUEL X-FEED – ENG${n}`, 'do', false, _sw('xFeed', 'ENG' + n), ['xFeed']],
        ['xs', 'FUEL XFER – OFF', 'do', false, _sw('xferSel', 'OFF'), ['xferSel'], 2],
        ['a1', 'AUX1 XFER – OFF', 'do', false, _sw('aux1Xfer', 'OFF'), ['aux1Xfer'], 2],
        ['a2', 'AUX2 XFER – OFF', 'do', false, _sw('aux2Xfer', 'OFF'), ['aux2Xfer'], 2],
        ['f5', 'F5 XFER – OFF', 'do', false, _sw('f5Xfer', 'OFF'), ['f5Xfer'], 2],
        ['land', '› LAND AS SOON AS PRACTICABLE', 'info']],
      fatal: (n, o) => _fatalEng(o),
    },
    // ── 교범 보완 ⑤~⑧ ──
    dual: {
      name: '두 엔진 고장(AUTOROTATE)', eng: false, cas: () => '1 ENG OUT · 2 ENG OUT',
      inject: () => { kuhEngFault(1, 'FLAMEOUT_PMA', true); kuhEngFault(2, 'FLAMEOUT_PMA', true); },
      clear: () => { kuhEngFault(1, 'FLAMEOUT_PMA', false); kuhEngFault(2, 'FLAMEOUT_PMA', false); },
      steps: () => [_nrOff(true), ['spd', `자동회전 속도 ${K6E.autoV[0]}~${K6E.autoV[1]} KIAS(최소 강하 · 최대 활공)`, 'keep', false, () => { const v = _epIas(); return v >= K6E.autoV[0] - K4.spd75 && v <= K6E.autoV[1] + K4.spd75; }],
        ['ep', 'EMERG PUMP – ON(시간이 있으면)', 'do', false, _sw('emergPump', 'ON'), ['emergPump']], ..._apuStart(false),
        ['land', '› 경고만으로 조치하지 않는다 — TGT · NR 확인 뒤 AUTOROTATE', 'info']],
      free: () => ['pcd1', 'pcd2', 'fuel1', 'fuel2', 'bp1', 'bp2', 'airSour'], fatal: () => [],
    },
    trDrive: {
      name: '비행 중 꼬리로터 추력 상실', eng: false, cas: () => 'T/R 추력 상실(좌편요)',
      inject: () => _trOn('drive'), clear: () => _trOff(),
      steps: () => [
        ['spd', '속도 – 75 KIAS 이상', 'do', true, () => _epIas() >= 75 - K4.spd75],
        ['auto', `AUTOROTATE(TQ ${K6E.autoTq}% 아래)`, 'do', true, () => _tq() < K6E.autoTq || _gnd(), [], 0, 'spd'],
        ..._shut([1, 2], false, 20).filter(s => /^pcd/.test(s[0])).map(s => (s[1] = s[1].replace('EMER ENG SHUTDOWN — ', '') + '(감속 · 접지 전)', s)),
        ['land', '› 활주 또는 자동회전 착륙', 'info']],
      free: () => ['fuel1', 'fuel2', 'bp1', 'bp2'], fatal: () => [],
    },
    trHover: {
      name: '제자리 · 저속 꼬리로터 추력 상실', eng: false, cas: () => 'T/R 추력 상실(급격한 좌회전)',
      inject: () => _trOn('drive'), clear: () => _trOff(),
      steps: (n, ep) => { ep.tq0 = _tq(); return [
        ['col', `컬렉티브 – 감소(TQ ${K6E.colDrop}% 이상)`, 'do', true, () => _tq() <= ep.tq0 - K6E.colDrop || _gnd()],
        ..._shut([1, 2], true, 20).filter(s => /^pcd/.test(s[0])).map(s => (s[1] = s[1].replace('EMER ENG SHUTDOWN — ', '') + `(접지 5~${kuhLimV('trHovPcd')} ft 전)`, s)),
        ['land', '› 기수가 돌아도 수평 자세로 접지', 'info']]; },
      free: () => ['fuel1', 'fuel2', 'bp1', 'bp2'], fatal: () => [],
    },
    afcs: {
      name: 'AFCS FAIL', eng: false, cas: () => 'AFCS FAIL',
      inject: () => { kuhAfcsFault('apm1', true); kuhAfcsFault('apm2', true); }, clear: () => { kuhAfcsFault('apm1', false); kuhAfcsFault('apm2', false); },
      steps: () => [['grip', '조종간 – 파지 · 130 KIAS 이내', 'keep', true, () => _epIas() <= 130],
        ['land', '› LAND AS SOON AS PRACTICABLE(계기비행 C구역 120 KIAS 넘지 않음)', 'info']],
      fatal: () => _fatalAir(),
    },
    elecFire: {
      name: '비행 중 전기 화재', eng: false, cas: () => '조종실 연기 · 탄 냄새(전기)',
      inject: () => { uiToast('🔥 전기 화재 — 조종실 연기 · 탄 냄새', 'err', 4000); try { fdrNote('전기 화재(EP 연습)', 'err'); } catch (e) { _swallow(e); } }, clear: () => {},
      steps: () => [
        ['g1', 'GEN1 – OFF', 'do', true, _sw('gen1', 'OFF'), ['gen1'], 1], ['g2', 'GEN2 – OFF', 'do', true, _sw('gen2', 'OFF'), ['gen2'], 1],
        ['batt', '› BATT – OFF(필요 시)', 'info'], ['land', '› LAND AS SOON AS POSSIBLE', 'info']],
      free: () => ['batt', 'tru1', 'tru2', 'apuGen'], fatal: () => _fatalAir(),
    },
    apuFire: {
      name: 'APU 화재', eng: false, cas: () => 'APU FIRE',
      inject: () => fireStart('apu', 1), clear: () => fireReset(),
      steps: () => [
        ['th', 'APU FIRE T-핸들 – 당김', 'do', true, _sw('apuFire', 'PULLED'), ['apuFire']],
        ['ext', 'FIRE EXTGH – MAIN 또는 RESERVE', 'do', true, ep2 => ep2.ev.some((e, i) => i >= ep2.ix.th && e.id === 'fireExtRes' && (e.v === 'MAIN' || e.v === 'RESERVE')), ['fireExtRes'], 0, 'th'],
        ['land', '› (공중) LAND AS SOON AS POSSIBLE · 주 · 보조 각 1회', 'info']],
      free: () => ['apuContr', 'apuGen'], fatal: () => _fatalAir(),
    },
    gndFire: {
      name: '지상 엔진 화재', eng: true, cas: n => `${n} ENGINE FIRE(지상)`,
      inject: n => fireStart('e' + n, 1), clear: () => fireReset(),
      steps: n => [
        ['p1', 'PCD1 – OFF', 'do', true, _sw('pcd1', 'OFF'), ['pcd1'], 1], ['p2', 'PCD2 – OFF', 'do', true, _sw('pcd2', 'OFF'), ['pcd2'], 1],
        ['arm', `ENG${n} FIRE 레버 – 당김`, 'do', true, _sw('fire' + n, 'ARM'), ['fire' + n]],
        ['ext', 'FIRE EXTGH – MAIN 또는 RESERVE', 'do', true, ep2 => ep2.ev.some((e, i) => i >= ep2.ix.arm && e.id === 'fireExtRes' && (e.v === 'MAIN' || e.v === 'RESERVE')), ['fireExtRes'], 0, 'arm'],
        ['b1', 'BP1 – OFF', 'do', false, _sw('bp1', 'OFF'), ['bp1'], 2], ['b2', 'BP2 – OFF', 'do', false, _sw('bp2', 'OFF'), ['bp2'], 2],
        ['apu', 'APU CONTR – OFF', 'do', false, _sw('apuContr', 'OFF'), ['apuContr']],
        ['out', '› 전원을 끄기 전에 MAYDAY · 탈출', 'info']],
      free: () => ['fuel1', 'fuel2', 'batt', 'gen1', 'gen2', 'apuGen', 'apuFire'], fatal: () => [],
    },
    battTemp: {
      name: 'BATT TEMP 경고', eng: false, cas: () => 'BATT TEMP',
      inject: () => kuhCasFltSet('BATT TEMP', true), clear: () => kuhCasFltSet('BATT TEMP', false),
      steps: () => [['batt', 'BATT – OFF', 'do', true, _sw('batt', 'OFF'), ['batt']], ['land', '› LAND AS SOON AS POSSIBLE(배터리 커버는 열지 않는다)', 'info']],
      fatal: () => _fatalAir(),
    },
    fixFail: {
      name: 'FADEC FAIL FIX', eng: true, cas: n => `${n} ENG FAIL FIX`,
      inject: n => kuhEngFault(n, 'FAIL_FIX', true), clear: n => kuhEngFault(n, 'FAIL_FIX', false),
      steps: () => [(s => (s[3] = true, s))(_nrKeep()), ['shut', '› 조절할 수 없으면 EMER ENG SHUTDOWN', 'info']],
      free: n => ['pcd' + n, 'fuel' + n, 'bp' + n], fatal: (n, o) => _fatalEng(o),
    },
    shaft: {
      name: '엔진 주 구동축 절단', eng: true, cas: n => `${n} ENG OUT · NP 과속`,
      inject: n => kuhEngFault(n, 'SHAFT', true), clear: n => kuhEngFault(n, 'SHAFT', false),
      steps: (n, ep) => [..._shut([n], true), _spdKeep(ep), ['land', '› LAND AS SOON AS POSSIBLE', 'info']],
      fatal: (n, o) => _fatalEng(o),
    },
    smoke: {
      name: '조종실 · 객실 연기', eng: false, cas: () => '연기 · 유독 가스',
      inject: () => { uiToast('💨 조종실 · 객실 연기', 'err', 4000); try { fdrNote('연기(EP 연습)', 'err'); } catch (e) { _swallow(e); } }, clear: () => {},
      steps: () => [
        ['vent', 'ECS – VENT', 'do', false, _sw('ecsMode', 'VENT'), ['ecsMode']],
        ['ext', 'ECS AIR SEL – EXT AIR', 'do', false, _sw('airSel', 'EXT AIR'), ['airSel'], 0, 'vent'],
        ['slow', '› (안 되면) 75 KIAS 이하 · 문 · 창 개방 · OUT OF TRIM', 'info'], ['land', '› LAND AS SOON AS PRACTICABLE', 'info']],
      fatal: () => _fatalAir(),
    },
    ditch: {
      name: '불시착수(무동력)', eng: false, cas: () => '1 ENG OUT · 2 ENG OUT(바다 위)',
      inject: () => { kuhEngFault(1, 'FLAMEOUT_PMA', true); kuhEngFault(2, 'FLAMEOUT_PMA', true); },
      clear: () => { kuhEngFault(1, 'FLAMEOUT_PMA', false); kuhEngFault(2, 'FLAMEOUT_PMA', false); },
      steps: () => [_nrOff(true),
        ['arm', 'FLOAT ARM – ARMED(EMER FLOATS ARMED)', 'do', false, _sw('floatArm', 'IN'), ['floatArm']],
        ['wiper', 'WIPER – HI', 'do', false, _sw('wiper', 'HI'), ['wiper']],
        ['att', `› 수평 ~ 기수 들림 ${K6E.ditchPitch}° 이내 착수 · 부주 팽창 확인(안 되면 FLOAT)`, 'info'],
        ..._shut([1, 2], true, 30),
        ['out', '› 로터 브레이크(필요) · 조명 · 전원 차단 · 이탈(구명정 5~10초)', 'info']],
      free: () => ['floatDeploy', 'batt', 'gen1', 'gen2', 'apuContr', 'apuGen', 'srchLt'], fatal: () => [],
    },
  };
  const kuhEp = { cur: null, last: null, hist: lsJson('kuhEpHist', []) || [], eng: 0 };
  if (!Array.isArray(kuhEp.hist)) kuhEp.hist = [];
  function _epBand() {
    try { const P = perfExt(); if (P && P.oeiMin > 0 && P.oeiMax > P.oeiMin) return [Math.round(P.oeiMin), Math.round(P.oeiMax)]; } catch (e) { _swallow(e); }
    return K4.iasBand.slice();
  }
  // 시작 — id: EP_DEFS 키 · n: 고장 엔진(1 · 2 · 0=무작위)
  function kuhEpStart(id, n) {
    const D = EP_DEFS[id]; if (!D) return null;
    if (!KUH_HUMS) { uiToast('EP 채점은 흰수리(KUH-1CG)에서 씁니다', 'warn', 2500); return null; }
    if (kuhEp.cur) kuhEpEnd('다음 절차로');
    n = D.eng ? (n === 1 || n === 2 ? n : (Math.random() < 0.5 ? 1 : 2)) : 0;
    const ep = { id, n, o: n ? 3 - n : 0, name: D.name, t: 0, at: Date.now(), ev: [], done: {}, ix: {}, order: [], keep: {}, wrong: [], fatal: null, band: _epBand() };
    ep.steps = D.steps(n, ep);
    ep.ids = new Set([].concat(...ep.steps.map(s => s[5] || []), D.free ? D.free(n) : []));
    ep.fat = D.fatal(n, ep.o);
    kuhEp.cur = ep;
    try { D.inject(n); } catch (e) { _swallow(e); }
    try { fdrNote(`EP 연습 시작 — ${D.name}${n ? ' · ENG' + n : ''}`, 'warn'); } catch (e) { _swallow(e); }
    _epCheck();
    _epRender();
    return ep;
  }
  // 스위치 이벤트(17-upper.js ovhdOn) — 이벤트 줄 · 치명 · 불필요한 조작 · 단계
  function _epEvent(id, v, prev) {
    const ep = kuhEp.cur; if (!ep || ep.fatal) return;
    const ev = { t: Math.round(ep.t * 10) / 10, id, v, prev };
    ep.ev.push(ev);
    const f = ep.fat.find(([p]) => p(ev));
    if (f) { ep.fatal = f[1]; kuhEpEnd('치명적 오조작'); return; }
    if (_WATCH.includes(id) && !ep.ids.has(id)) ep.wrong.push(`${id} → ${v}(${ev.t}초)`);
    _epCheck();
  }
  ovhdOn(_epEvent);
  function _epCheck() {
    const ep = kuhEp.cur; if (!ep) return;
    ep.steps.forEach(s => {
      if (s[2] !== 'do' || s[0] in ep.done) return;
      if (s[7] && !(s[7] in ep.done)) return;
      let ok = false; try { ok = !!s[4](ep); } catch (e) { _swallow(e); }
      if (ok) { ep.done[s[0]] = Math.round(ep.t * 10) / 10; ep.ix[s[0]] = ep.ev.length; ep.order.push(s[0]); }   // ix — 이때까지 적힌 조작 수(뒤 단계가 '그 뒤 조작'을 가린다)
    });
  }
  // 한 박자(dt 초) — 유지 항목을 재고 시간이 다 되면 채점
  function kuhEpStep(dt) {
    const ep = kuhEp.cur; if (!ep || !(dt > 0)) return;
    ep.t += dt;
    _epCheck();
    if (ep.t > K4.keepGrace) ep.steps.forEach(s => {
      if (s[2] !== 'keep') return;
      const k = ep.keep[s[0]] || (ep.keep[s[0]] = { in: 0, n: 0 });
      let ok = false; try { ok = !!s[4](ep); } catch (e) { _swallow(e); }
      k.n += dt; if (ok) k.in += dt;
    });
    const dos = ep.steps.filter(s => s[2] === 'do');
    if (dos.length ? dos.every(s => s[0] in ep.done) : ep.t >= K4.keepEnd) kuhEpEnd('모두 수행');
    else if (ep.t >= K4.epMax) kuhEpEnd('시간 끝');
  }
  // 가장 긴 비내림 부분열(같은 묶음은 같은 자리)
  function _lis(a) {
    const t = [];
    a.forEach(x => { let lo = 0, hi = t.length; while (lo < hi) { const m = (lo + hi) >> 1; if (t[m] <= x) lo = m + 1; else hi = m; } t[lo] = x; });
    return t.length;
  }
  function kuhEpScore(ep) {
    const dos = ep.steps.filter(s => s[2] === 'do');
    const rank = s => { const g = s[6]; const i = dos.indexOf(s); return g ? dos.findIndex(x => x[6] === g) : i; };
    const doneS = ep.order.map(id => dos.find(s => s[0] === id)).filter(Boolean);
    const omit = dos.filter(s => !(s[0] in ep.done));
    const seq = doneS.length ? _lis(doneS.map(rank)) / doneS.length : 1;
    const pen = { omit: omit.reduce((p, s) => p + (s[3] ? K4.penImm : K4.penFol), 0), seq: Math.round(K4.penSeq * (1 - seq)),
      wrong: Math.min(K4.penWrongMax, ep.wrong.length * K4.penWrong), time: 0, keep: 0 };
    const react = ep.ev.length ? ep.ev[0].t : null;
    const imm = dos.filter(s => s[3]), tImm = imm.length && imm.every(s => s[0] in ep.done) ? Math.max(...imm.map(s => ep.done[s[0]])) : null;
    const tAll = dos.length && !omit.length ? Math.max(...dos.map(s => ep.done[s[0]])) : null;
    const over = (tImm != null ? Math.max(0, tImm - K4.immT) : 0) + (tAll != null ? Math.max(0, tAll - K4.allT) : 0);
    pen.time = Math.min(K4.penTime, Math.round(over / 2));
    const keep = ep.steps.filter(s => s[2] === 'keep').map(s => { const k = ep.keep[s[0]]; const pct = k && k.n > 0 ? Math.round(100 * k.in / k.n) : null; return [s[1], pct]; });
    keep.forEach(([, p]) => { if (p != null && p < K4.keepMin) pen.keep += Math.round(K4.penKeep * (K4.keepMin - p) / K4.keepMin); });
    pen.keep = Math.min(K4.penKeep, pen.keep);
    let score = Math.max(0, Math.min(100, 100 - pen.omit - pen.seq - pen.wrong - pen.time - pen.keep));
    let grade = score >= 90 ? '우수' : score >= 75 ? '만족' : score >= 60 ? '보통' : '미흡';
    if (ep.fatal) { score = 0; grade = '불합격'; }
    return { id: ep.id, name: ep.name, n: ep.n, at: ep.at, dur: Math.round(ep.t), score, grade, fatal: ep.fatal, react, tImm, tAll, seq: Math.round(seq * 100), pen,
      omit: omit.map(s => s[1]), wrong: ep.wrong.slice(), keep, nEv: ep.ev.length,
      steps: ep.steps.filter(s => s[2] !== 'info').map(s => [s[1], s[2], !!s[3], s[0] in ep.done ? ep.done[s[0]] : null]) };
  }
  function kuhEpEnd(why) {
    const ep = kuhEp.cur; if (!ep) return null;
    kuhEp.cur = null;
    const R = kuhEpScore(ep); R.why = why || '';
    kuhEp.last = R;
    kuhEp.hist.unshift(R); kuhEp.hist.length = Math.min(kuhEp.hist.length, 30);
    lsSetJson('kuhEpHist', kuhEp.hist);
    const msg = `EP 채점 — ${R.name}${R.n ? ' · ENG' + R.n : ''}: ${R.score}점 ${R.grade}${R.fatal ? ' — ' + R.fatal : ''}`;
    try { fdrNote(msg, R.grade === '불합격' || R.grade === '미흡' ? 'err' : 'warn'); } catch (e) { _swallow(e); }
    uiToast('🎯 ' + msg, R.grade === '불합격' ? 'err' : 'warn', 6000);
    _epRender();
    return R;
  }
  function kuhEpClearFault() {
    const ep = kuhEp.cur || kuhEp.last; if (!ep) return;
    const D = EP_DEFS[ep.id]; try { if (D) D.clear(ep.n); } catch (e) { _swallow(e); }
  }

  // ── ⑯ 조건부 고장 ──
  const TRIG_VARS = { agl: ['AGL', 'ft'], ias: ['IAS', 'kt'], tq: ['TQ', '%'], hov: ['제자리비행 시간', '초'], oat: ['외기', '°C'], cloud: ['구름 속', '0/1'],
    gnd: ['지상', '0/1'], alt: ['고도', 'ft'], vs: ['승강률', 'fpm'], air: ['이륙 뒤 시간', '초'] };
  const TRIG_OPS = { '>': (a, b) => a > b, '>=': (a, b) => a >= b, '<': (a, b) => a < b, '<=': (a, b) => a <= b, '==': (a, b) => a === b, '!=': (a, b) => a !== b };
  const TRIG_ACTS = {
    eng_out: ['엔진 정지(PMA — 재점화 안 됨)', a => kuhEngFault(+a || 1, 'FLAMEOUT_PMA', true)],
    flameout: ['엔진 연소 정지(자동 재점화)', a => kuhEngFault(+a || 1, 'FLAMEOUT', true)],
    fail_fix: ['FADEC FAIL FIX', a => kuhEngFault(+a || 1, 'FAIL_FIX', true)],
    tr: ['꼬리로터 고장(drive · fixed · fixedL · fixedR · cable)', a => { if (typeof simTrFailSet === 'function') simTrFailSet(['fixed', 'fixedL', 'fixedR', 'cable'].includes(a) ? a : 'drive'); }],
    afcs: ['AFCS 고장(apm1 · apm2 · sema2:P · semaBoth:P · coll · collHard …)', a => kuhAfcsFault(a || 'apm1', true)],
    ice: ['착빙 세기(1~3) — LWC 상승', a => envSet({ iceSev: clamp(+a || 3, 1, 3) })],
    cas: ['CAS 고장(글)', a => kuhCasFltSet(a, true)],
    fire: ['화재(e1 · e2 · apu)', a => fireStart(a || 'e1', 1)],
    mgb: ['MGB 오일 상실', () => kuhMgbLoss(true)],
    ep: ['EP 연습 시작(id:엔진)', a => { const [id, n] = String(a).split(':'); kuhEpStart(id, +n || 0); }],
  };
  const TRIG_PRESET = [
    { id: 'p1', name: 'AGL 300 ft 통과 → 1번 엔진 정지', all: [['agl', '>=', 300], ['gnd', '==', 0]], edge: true, act: 'eng_out:1' },
    { id: 'p2', name: '제자리비행(IAS 10 kt · AGL 50 ft 아래) 180초 → 꼬리로터 추력 상실', all: [['ias', '<', 10], ['agl', '<', 50], ['gnd', '==', 0]], for: 180, act: 'tr:drive' },
    { id: 'p3', name: '외기 2°C 이하 · 구름 속 → 착빙(LWC 상승 · ICE DETECTED)', all: [['oat', '<=', 2], ['cloud', '==', 1]], act: 'ice:3' },
    { id: 'p4', name: '이륙 뒤 5초 → 1번 FADEC FAIL FIX', all: [['air', '>', 0]], edge: true, delay: 5, act: 'fail_fix:1' },
  ];
  const _trSaved = lsJson('kuhTrig', null) || {};
  const kuhTrig = { on: Object.assign({}, _trSaved.on || {}), user: Array.isArray(_trSaved.user) ? _trSaved.user : [], st: {}, v: {}, hov: 0, air: 0, log: [] };
  const _trSave = () => lsSetJson('kuhTrig', { on: kuhTrig.on, user: kuhTrig.user });
  const kuhTrigRules = () => TRIG_PRESET.concat(kuhTrig.user);
  // 규칙 검사 — 맞으면 '' · 아니면 까닭
  function kuhTrigValid(r) {
    if (!r || typeof r !== 'object') return '규칙이 아닙니다';
    if (!r.id || !r.name) return 'id · name 이 없습니다';
    if (!Array.isArray(r.all) || !r.all.length) return '조건(all)이 없습니다';
    for (const c of r.all) {
      if (!Array.isArray(c) || c.length !== 3) return '조건은 [변수, 비교, 값] 입니다';
      if (!TRIG_VARS[c[0]]) return `모르는 변수 ${c[0]}`;
      if (!TRIG_OPS[c[1]]) return `모르는 비교 ${c[1]}`;
      if (!Number.isFinite(+c[2])) return `값이 숫자가 아닙니다(${c[2]})`;
    }
    if (!TRIG_ACTS[String(r.act || '').split(':')[0]]) return `모르는 고장 ${r.act}`;
    for (const k of ['for', 'delay']) if (r[k] != null && !(+r[k] >= 0)) return `${k} 는 0 이상 초`;
    return '';
  }
  function kuhTrigAdd(r) {
    if (typeof r === 'string') { try { r = JSON.parse(r); } catch (e) { return '읽을 수 없는 JSON'; } }
    const L = Array.isArray(r) ? r : r && Array.isArray(r.rules) ? r.rules : [r];
    for (const x of L) { const why = kuhTrigValid(x); if (why) return why; }
    L.forEach(x => {
      const y = { id: String(x.id), name: String(x.name).slice(0, 80), all: x.all.map(c => [c[0], c[1], +c[2]]), act: String(x.act) };
      ['for', 'delay'].forEach(k => { if (+x[k] > 0) y[k] = +x[k]; }); if (x.edge) y.edge = true; if (x.once === false) y.once = false;
      if (TRIG_PRESET.some(p => p.id === y.id)) y.id = 'u' + y.id;
      kuhTrig.user = kuhTrig.user.filter(u => u.id !== y.id).concat([y]);
      if (x.on) kuhTrig.on[y.id] = true;
      delete kuhTrig.st[y.id];
    });
    _trSave(); _epRender();
    return '';
  }
  function kuhTrigDel(id) { kuhTrig.user = kuhTrig.user.filter(u => u.id !== id); delete kuhTrig.on[id]; delete kuhTrig.st[id]; _trSave(); _epRender(); }
  function kuhTrigArm(id, on) { kuhTrig.on[id] = !!on; delete kuhTrig.st[id]; _trSave(); _epRender(); }
  function kuhTrigExport() { appDownload('kuh-triggers.json', JSON.stringify({ rules: kuhTrigRules().map(r => Object.assign({}, r, { on: !!kuhTrig.on[r.id] })) }, null, 1), 'application/json'); }
  // 지금 상태 벡터 — over: 검사 · 교관이 몇 값을 덮어쓴다
  function kuhTrigVars(dt, over) {
    const V = {};
    try { V.agl = Math.round(radarAltFt()); } catch (e) { V.agl = Math.round(S.alt || 0); }
    V.ias = Math.round(_epIas()); V.alt = Math.round(S.alt || 0); V.vs = Math.round(S.vs || 0); V.gnd = _gnd() ? 1 : 0;
    try { const P = engParams(); V.tq = Math.round(Math.max(P.e1.tq, P.e2.tq)); } catch (e) { V.tq = 0; }
    try { V.oat = Math.round(oatNowC() * 10) / 10; } catch (e) { V.oat = 15; }
    const b = +env.ceil || 0; V.cloud = b > 0 && V.alt >= b && V.alt <= envCloudTop() ? 1 : 0;
    Object.assign(V, over || {});
    kuhTrig.hov = V.ias < 10 && !V.gnd ? kuhTrig.hov + (dt || 0) : 0;
    kuhTrig.air = V.gnd ? 0 : kuhTrig.air + (dt || 0);
    if (!over || over.hov === undefined) V.hov = Math.round(kuhTrig.hov * 10) / 10;
    if (!over || over.air === undefined) V.air = Math.round(kuhTrig.air * 10) / 10;
    return V;
  }
  function _trFire(r) {
    const [a, ...rest] = String(r.act).split(':');
    try { TRIG_ACTS[a][1](rest.join(':')); } catch (e) { _swallow(e); }
    const msg = `조건부 고장 발동 — ${r.name}`;
    kuhTrig.log.unshift(`${new Date().toLocaleTimeString()} ${r.name}`); kuhTrig.log.length = Math.min(kuhTrig.log.length, 12);
    try { fdrNote(msg, 'warn'); } catch (e) { _swallow(e); }
    if (_epWin.isOpen()) uiToast('⚙ ' + msg, 'warn', 3000);
  }
  // 한 박자 — 걸어 둔 규칙이 없으면 아무것도 하지 않는다
  function kuhTrigStep(dt, over) {
    const R = kuhTrigRules().filter(r => kuhTrig.on[r.id]);
    if (!R.length || !(dt > 0)) { kuhTrig.hov = 0; kuhTrig.air = 0; return; }
    const V = kuhTrig.v = kuhTrigVars(dt, over);
    R.forEach(r => {
      const s = kuhTrig.st[r.id] || (kuhTrig.st[r.id] = { st: 'arm', saw: false, hold: 0, wait: 0 });
      const c = r.all.every(([k, op, val]) => TRIG_OPS[op](V[k], +val));
      if (s.st === 'fired') { if (r.once === false && !c) Object.assign(s, { st: 'arm', saw: true, hold: 0, wait: 0 }); return; }
      if (s.st === 'wait') { s.wait += dt; if (s.wait >= (+r.delay || 0)) { s.st = 'fired'; _trFire(r); } return; }
      if (!c) { s.saw = true; s.hold = 0; s.st = 'arm'; return; }
      if (r.edge && !s.saw) return;
      s.hold += dt; s.st = 'hold';
      if (s.hold >= (+r.for || 0) - 1e-6) {
        s.st = 'wait'; s.wait = 0;
        if (!(+r.delay > 0)) { s.st = 'fired'; _trFire(r); }
      }
    });
  }
  function kuhTrigReset() { kuhTrig.st = {}; kuhTrig.hov = 0; kuhTrig.air = 0; _epRender(); }
  appHook('startStateApply', () => { kuhTrig.st = {}; kuhTrig.hov = 0; kuhTrig.air = 0; });

  let _k4T = 0;
  function kuhEpTick(now) {
    const dt = _k4T ? Math.min(1, (now - _k4T) / 1000) : 0; _k4T = now;
    if (!(dt > 0)) return;
    try { kuhEpStep(dt); } catch (e) { _swallow(e); }
    try { kuhTrigStep(dt); } catch (e) { _swallow(e); }
  }
  frameOn('kuhEp', kuhEpTick, 5);

  // ── 창 ──
  let _k4Tab = 'ep';
  const _epWin = appModal('kuhep-wrap', {
    cls: 'diag-like', attr: 'k4',
    onClick(v, b, e, w) {
      const [k, a, c] = v.split(':');
      if (k === 'x') _epWin.close();
      else if (k === 'tab') _k4Tab = a;
      else if (k === 'eng') kuhEp.eng = +a;
      else if (k === 'go') kuhEpStart(a, kuhEp.eng);
      else if (k === 'end') kuhEpEnd('교관이 끝냄');
      else if (k === 'clr') kuhEpClearFault();
      else if (k === 'arm') kuhTrigArm(a, !kuhTrig.on[a]);
      else if (k === 'del') kuhTrigDel(a);
      else if (k === 'reset') kuhTrigReset();
      else if (k === 'add') { const t = w.querySelector('[data-k4v="json"]'); const why = kuhTrigAdd(t ? t.value : ''); uiToast(why || '규칙을 더했습니다', why ? 'err' : '', 2500); if (!why && t) t.value = ''; }
      else if (k === 'exp') kuhTrigExport();
      else if (k === 'imp') { const f = w.querySelector('[data-k4v="file"]'); if (f) f.click(); }
      else if (k === 'hclr') { kuhEp.hist = []; lsSetJson('kuhEpHist', []); }
      void c;
      _epRender(true);
    },
    onOpen(w) {
      if (!w._k4f) {
        w._k4f = true;
        w.addEventListener('change', e => {
          const f = e.target && e.target.matches && e.target.matches('[data-k4v="file"]') ? e.target.files && e.target.files[0] : null; if (!f) return;
          f.text().then(t => { const why = kuhTrigAdd(t); uiToast(why || '규칙 파일을 들여왔습니다', why ? 'err' : '', 2500); });
          e.target.value = '';
        });
      }
      _epRender(true); frameOn('kuhEpWin', () => _epRender(), 2);
    },
    onClose: () => frameOff('kuhEpWin'),
  });
  function kuhEpOpen(tab) { if (tab) _k4Tab = tab; _epWin.open(); }
  const _epB = (act, txt, on, tip) => `<button class="sim-btn${on ? ' on' : ''}" data-k4="${escHtml(act)}"${tip ? ` title="${escHtml(tip)}"` : ''} style="font-size:11px;padding:4px 6px">${escHtml(txt)}</button>`;
  const _epGc = g => ({ 우수: '#3ad13a', 만족: '#9be39b', 보통: '#ffb000', 미흡: '#ff8a3a', 불합격: '#ff5555' })[g] || 'inherit';
  function _resHtml(R) {
    if (!R) return '';
    const p = R.pen, t = v => (v == null ? '—' : v + '초');
    return `<table class="kl-tbl"><tr><td>결과</td><td><b style="color:${_epGc(R.grade)}">${R.score}점 · ${escHtml(R.grade)}</b>${R.fatal ? ` — ${escHtml(R.fatal)}` : ''} <small>(${escHtml(R.why || '')})</small></td></tr>` +
      `<tr><td>반응 · 즉시 조치 · 모두</td><td>${t(R.react)} · ${t(R.tImm)} · ${t(R.tAll)}</td></tr>` +
      `<tr><td>순서</td><td>${R.seq}%</td></tr>` +
      `<tr><td>감점</td><td>빠뜨림 −${p.omit} · 순서 −${p.seq} · 불필요한 조작 −${p.wrong} · 시간 −${p.time} · 유지 −${p.keep}</td></tr>` +
      (R.omit.length ? `<tr><td>빠뜨림</td><td style="color:#ff8a3a">${R.omit.map(escHtml).join(' · ')}</td></tr>` : '') +
      (R.wrong.length ? `<tr><td>불필요한 조작</td><td>${R.wrong.map(escHtml).join(' · ')}</td></tr>` : '') +
      R.keep.map(([n, v]) => `<tr><td>${escHtml(n)}</td><td>${v == null ? '—' : v + '%'}</td></tr>`).join('') + '</table>';
  }
  function _epRender(force) {
    const w = document.getElementById('kuhep-wrap'); if (!w || w.style.display !== 'flex') return;
    const tabs = [['ep', '🎯 EP 연습 · 채점'], ['trig', '⚙ 조건부 고장'], ['hist', '📜 채점 기록']].map(([k, t]) => _epB('tab:' + k, t, _k4Tab === k)).join(' ');
    let body = '';
    if (_k4Tab === 'ep') {
      const ep = kuhEp.cur;
      body = `<div class="set-note">고장 엔진 ${[[1, '1번'], [2, '2번'], [0, '무작위']].map(([n, t]) => _epB('eng:' + n, t, kuhEp.eng === n)).join(' ')}</div>` +
        `<div style="display:flex;flex-wrap:wrap;gap:4px;margin:4px 0">${Object.entries(EP_DEFS).map(([id, D]) => _epB('go:' + id, '▶ ' + D.name, ep && ep.id === id)).join('')}</div>`;
      if (ep) {
        body += `<div class="set-note"><b>${escHtml(ep.name)}${ep.n ? ' · ENG' + ep.n : ''}</b> — ${ep.t.toFixed(0)}초 · 조작 ${ep.ev.length}</div><table class="kl-tbl">` +
          ep.steps.map(s => {
            const d = s[0] in ep.done, k = ep.keep[s[0]];
            const st = s[2] === 'info' ? '' : s[2] === 'keep' ? (k && k.n > 0 ? Math.round(100 * k.in / k.n) + '%' : '—') : d ? `✓ ${ep.done[s[0]]}초` : '';
            return `<tr><td>${s[3] ? '❗' : ''}${escHtml(s[1])}</td><td style="color:${d ? '#3ad13a' : 'inherit'}">${st}</td></tr>`;
          }).join('') + `</table><div style="margin-top:4px">${_epB('end', '끝내고 채점')}${_epB('clr', '고장 풀기')}</div>`;
      } else if (kuhEp.last) body += `<div class="set-note"><b>지난 채점 — ${escHtml(kuhEp.last.name)}${kuhEp.last.n ? ' · ENG' + kuhEp.last.n : ''}</b></div>${_resHtml(kuhEp.last)}<div style="margin-top:4px">${_epB('clr', '고장 풀기')}</div>`;
      body += `<div class="set-note">❗ 즉시 조치(Memory Items — 교범 3.1.2 · 점검표의 밑줄 항목) — 빠뜨리면 −${K4.penImm} · 뒤 단계 −${K4.penFol} · 순서가 어긋나면 최대 −${K4.penSeq} · 절차에 없는 엔진 쪽 스위치 −${K4.penWrong}(최대 −${K4.penWrongMax}) ·
      즉시 조치 ${K4.immT}초 · 모두 ${K4.allT}초를 넘기면 2초마다 −1(최대 −${K4.penTime}) · 유지 항목이 ${K4.keepMin}% 아래면 최대 −${K4.penKeep}. 정상 엔진 PCD IDLE/OFF · FIRE 레버 · BP · 연료 차단은 곧바로 불합격.
      ${K4.epMax}초에 끝난다. 이 나눔과 감점은 교관 기준(교범에 없음)이다.</div>`;
    } else if (_k4Tab === 'trig') {
      const V = kuhTrig.v || {};
      body = `<table class="kl-tbl">${kuhTrigRules().map(r => {
        const s = kuhTrig.st[r.id], on = !!kuhTrig.on[r.id];
        const st = !on ? '—' : !s ? '대기' : s.st === 'hold' ? `조건 맞음 ${s.hold.toFixed(0)}/${r.for || 0}초` : s.st === 'wait' ? `지연 ${s.wait.toFixed(0)}/${r.delay}초` : s.st === 'fired' ? '발동됨' : r.edge && !s.saw ? '통과 기다림' : '대기';
        const cond = r.all.map(([k, op, v]) => `${TRIG_VARS[k][0]} ${op} ${v}`).join(' · ') + (r.for ? ` · ${r.for}초 지속` : '') + (r.delay ? ` · ${r.delay}초 뒤` : '');
        return `<tr><td>${_epB('arm:' + r.id, on ? 'ARM' : 'OFF', on)} <b>${escHtml(r.name)}</b><br><small>${escHtml(cond)} → ${escHtml(r.act)}</small></td><td>${escHtml(st)}${/^p\d/.test(r.id) ? '' : ' ' + _epB('del:' + r.id, '✕')}</td></tr>`;
      }).join('')}</table>` +
        `<div class="set-note">지금: ${Object.keys(TRIG_VARS).map(k => `${TRIG_VARS[k][0]} ${V[k] == null ? '—' : V[k]}`).join(' · ')}</div>` +
        `<div style="display:flex;flex-wrap:wrap;gap:4px;margin:4px 0">${_epB('reset', '모두 다시 무장')}${_epB('exp', '파일로 내보내기')}${_epB('imp', '파일 들여오기')}<input type="file" accept=".json,application/json" data-k4v="file" hidden></div>` +
        `<textarea data-k4v="json" rows="3" style="width:100%;font-size:11px" placeholder='{"id":"r1","name":"AGL 500 ft 통과 → 2번 엔진 정지","all":[["agl",">=",500]],"edge":true,"act":"eng_out:2"}'></textarea>${_epB('add', '규칙 더하기')}` +
        `<div class="set-note">변수: ${Object.entries(TRIG_VARS).map(([k, [n, u]]) => `${k}(${n} ${u})`).join(' · ')}. 비교: ${Object.keys(TRIG_OPS).join(' ')}.
      고장(act): ${Object.entries(TRIG_ACTS).map(([k, [n]]) => `${k}(${n})`).join(' · ')}. edge — 한 번 아니었다가 맞을 때 · for — 그만큼 이어질 때 · delay — 맞은 뒤 그만큼 지나서 · once:false — 풀렸다 다시 맞으면 또.</div>` +
        (kuhTrig.log.length ? `<div class="set-note">발동: ${kuhTrig.log.map(escHtml).join(' · ')}</div>` : '');
    } else {
      body = kuhEp.hist.length ? `<table class="kl-tbl"><tr><td>시각 · 절차</td><td>점수 · 반응 · 걸린 시간</td></tr>${kuhEp.hist.map(R => `<tr><td>${new Date(R.at).toLocaleString()}<br>${escHtml(R.name)}${R.n ? ' · ENG' + R.n : ''}</td>` +
        `<td><b style="color:${_epGc(R.grade)}">${R.score} ${escHtml(R.grade)}</b> · ${R.react == null ? '—' : R.react + '초'} · ${R.dur}초${R.fatal ? '<br>' + escHtml(R.fatal) : ''}</td></tr>`).join('')}</table>${_epB('hclr', '기록 지우기')}`
        : '<div class="set-note">아직 채점한 절차가 없습니다.</div>';
    }
    const html = `<div class="set-box diag-box"><div class="set-bar"><b>🎯 흰수리 EP 연습 · 채점 / ⚙ 조건부 고장</b><button class="sim-btn" data-k4="x">✕</button></div>` +
      (KUH_HUMS ? '' : '<div class="set-note">흰수리(KUH-1CG)에서 씁니다.</div>') + `<div style="margin:6px 0;display:flex;flex-wrap:wrap;gap:4px">${tabs}</div><div data-k4v="body"></div></div>`;
    if (force || !w.querySelector('[data-k4v="body"]') || w._k4tab !== _k4Tab) { w.innerHTML = html; w._k4tab = _k4Tab; w._b = ''; }
    const bd = w.querySelector('[data-k4v="body"]');
    // 글을 쓰는 동안(규칙 JSON) 다시 그리지 않는다
    const ta = bd.querySelector('[data-k4v="json"]'); if (!force && ta && document.activeElement === ta) return;
    if (w._b !== body) { const keep = ta ? ta.value : ''; w._b = body; bd.innerHTML = body; const t2 = bd.querySelector('[data-k4v="json"]'); if (t2 && keep) t2.value = keep; }
  }
  const kuhEpCount = () => (kuhEp.cur ? 1 : 0) + kuhTrigRules().filter(r => kuhTrig.on[r.id]).length;
  appRegister({ kuhEpOpen });
  SCN_EMG.push(['🎯 흰수리 EP 연습 · 채점 / ⚙ 조건부 고장', 'kuhEpOpen', () => { const n = kuhEpCount(); return kuhEp.cur ? `${kuhEp.cur.name} 진행` : n ? `규칙 ${n} ON` : ''; }]);
  Object.assign(self, { kuhEp, kuhEpStart, kuhEpStep, kuhEpEnd, kuhEpClearFault, kuhTrig, kuhTrigRules, kuhTrigValid, kuhTrigAdd, kuhTrigDel, kuhTrigArm, kuhTrigVars, kuhTrigStep, kuhEpOpen });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
