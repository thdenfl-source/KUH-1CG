// ── UPPER CONSOLE (상부 콘솔) ──
// 실기 상부 콘솔(오버헤드 패널)의 스위치를 창 하나에 그대로 옮긴 것. 탭의 'UPPER' 로 연다.
// 지금은 스위치 상태만 갖고 바뀔 때 알린다 — 시뮬레이터와의 연동은 ovhdOn() 으로 하나씩 붙인다.
//
//   ovhdGet(id)          지금 값(위치 이름 — 예 'OFF' · 'ON' · 'A/C LOW', 연속 노브는 0~10 의 수)
//   ovhdSet(id, v)       값을 바꾼다(그림·저장·알림까지)
//   ovhdOn(fn)           바뀔 때마다 fn(id, value, prev) — 연동은 여기에 건다
//   window 'ovhd' 이벤트  같은 내용(detail: { id, value, prev })
//
// 화면은 1000×1240 의 설계 크기로(아래 TQS 포함) 그리고 창에 맞춰 통째로 줄이고 키운다(사진의 비율 그대로).
// 조작: 토글은 레버 위쪽을 누르면 한 칸 위로, 아래쪽은 아래로 · 노브는 왼쪽 절반을 누르면
// 반시계, 오른쪽 절반은 시계 방향(마우스 휠도 된다) · 덮개 스위치는 덮개를 먼저 연다.

const OVHD_W = 1000, OVHD_H = 1240;
const OVHD_KEY = 'ovhdState';

// 연속 노브(밝기 · 온도) — 0~10, 양 끝만 글자
const DIM = { steps: 11, from: -135, to: 135 };

// ── 패널 구성 ── 판(plate) 여섯 장 · 좌표는 판 안에서(px, 설계 크기)
//   t: 'tg' 토글(pos 위→아래 · side 는 가운데 위치 글자를 옆에) · 'rot' 노브 · 'dim' 연속 노브
//      'guard' 덮개 토글 · 'pb' 누름 버튼 · 'th' T-핸들 · 'mom' 스프링 복귀 토글 · 'br' 묶음 머리글 · 'lbl' 글자
const OVHD_PLATES = [
  { x: 10, y: 10, w: 290, h: 300, items: [
    { t: 'rot', id: 'wiper', x: 140, y: 165, title: 'WINDSLD\nWIPER',
      pos: ['WASH', 'OFF', 'LOW', 'HI'], ang: [-55, 0, 45, 85], def: 'OFF' },
  ]},
  { x: 310, y: 10, w: 330, h: 300, items: [
    { t: 'br', x: 18, y: 42, w: 135, text: 'VAPOR VENT' },
    { t: 'tg', id: 'vapor1', x: 45, y: 112, title: 'NO1 ENG', pos: ['OFF', 'ON'], def: 'OFF', topLbl: '' },
    { t: 'tg', id: 'vapor2', x: 125, y: 112, title: 'NO2 ENG', pos: ['OFF', 'ON'], def: 'OFF', topLbl: '' },
    { t: 'lbl', x: 85, y: 88, text: 'OFF', small: true },
    { t: 'mom', id: 'chipTest', x: 85, y: 228, title: 'CHIP DETECTOR', pos: ['NORM', 'TEST'], def: 'NORM', red: true, topLbl: '' },
    { t: 'br', x: 172, y: 42, w: 145, text: 'TRAINING' },
    { t: 'guard', id: 'trng1', x: 208, y: 165, title: 'NO1 ENG', sub: 'TRNG', num: '1', pos: ['NORM', 'TRNG'], def: 'NORM' },
    { t: 'guard', id: 'trng2', x: 282, y: 165, title: 'NO2 ENG', sub: 'TRNG', num: '2', pos: ['NORM', 'TRNG'], def: 'NORM' },
  ]},
  { x: 650, y: 10, w: 340, h: 300, items: [
    { t: 'br', x: 20, y: 30, w: 300, text: 'ECS' },
    { t: 'rot', id: 'ecsMode', x: 110, y: 112, pos: ['A/C HI', 'A/C LOW', 'OFF', 'VENT', 'HEAT'],
      ang: [-95, -55, 0, 55, 95], def: 'OFF' },
    { t: 'dim', id: 'heatTemp', x: 265, y: 127, title: 'HEAT TEMP', lo: 'LOW', mid: 'MED', hi: 'HI', def: 5 },
    { t: 'br', x: 20, y: 192, w: 300, text: 'AIR FLOW' },
    { t: 'tg', id: 'acSel', x: 75, y: 265, title: 'A/C', pos: ['CKPT', 'ALL', 'CABIN'], side: true, def: 'ALL' },
    { t: 'tg', id: 'heatVent', x: 175, y: 265, title: 'HEAT/VENT', pos: ['CKPT', 'ALL'], def: 'ALL' },
    { t: 'tg', id: 'airSel', x: 275, y: 265, title: 'AIR SEL', pos: ['EXT AIR', 'CABIN AIR'], def: 'EXT AIR' },
  ]},
  { x: 10, y: 320, w: 320, h: 620, items: [
    { t: 'dim', id: 'instLtsCplt', x: 75, y: 112, title: 'INST LTS\nCPLT', lo: 'OFF', hi: 'BRT', def: 0 },
    { t: 'rot', id: 'formLts', x: 235, y: 112, title: 'FORMATION\nLTS', pos: ['OFF', '1', '2', '3', '4', '5'],
      ang: [-120, -80, -40, 0, 40, 80], def: 'OFF' },
    { t: 'tg', id: 'cabinLts', x: 170, y: 228, title: 'CABIN LTS', pos: ['OFF', 'ON'], def: 'OFF' },
    { t: 'tg', id: 'heels', x: 265, y: 228, title: 'HEELS', pos: ['OFF', 'ARM', 'ON'], side: true, def: 'OFF' },
    { t: 'mom', id: 'stowSel', x: 55, y: 332, title: 'STOW SEL', pos: ['LDG', 'CTR', 'SRCH'], def: 'CTR' },   // 3방향 · 스프링으로 가운데 — LDG/SRCH 로 젖히면 그 등 OFF · 원위치(35-kuhgrip.js kgStow)
    { t: 'tg', id: 'srchLt', x: 160, y: 332, title: 'SRCH LT', pos: ['NORM', 'IR'], def: 'NORM' },
    { t: 'tg', id: 'navLts', x: 265, y: 332, title: 'NAV LTS', pos: ['NORM', 'IR'], def: 'NORM' },
    { t: 'br', x: 105, y: 388, w: 175, text: 'POSITION LTS' },
    { t: 'tg', id: 'display', x: 50, y: 445, title: 'DISPLAY', pos: ['DAY', 'NIGHT', 'NVG'], side: true, def: 'DAY' },
    { t: 'rot', id: 'posLts', x: 160, y: 450, small: true, pos: ['1', '2', '3', '4', '5'],
      ang: [-80, -40, 0, 40, 80], def: '3' },
    { t: 'tg', id: 'posMode', x: 265, y: 445, pos: ['STEADY', 'OFF', 'FLASH'], side: true, red: true, def: 'STEADY' },
    { t: 'br', x: 20, y: 518, w: 280, text: 'ANTI COLLISION LTS' },
    { t: 'tg', id: 'acolSel', x: 65, y: 572, pos: ['UPPER', 'BOTH', 'LOWER'], side: true, red: true, def: 'BOTH' },
    { t: 'tg', id: 'acolMode', x: 165, y: 572, pos: ['DIM', 'OFF', 'BRT'], side: true, red: true, def: 'OFF' },
    { t: 'tg', id: 'acolNorm', x: 265, y: 572, pos: ['NORM', 'IR'], def: 'NORM' },
  ]},
  { x: 340, y: 320, w: 310, h: 620, items: [
    { t: 'br', x: 20, y: 22, w: 270, text: 'APU' },
    { t: 'tg', id: 'apuContr', x: 60, y: 100, title: 'CONTR', pos: ['OFF', 'ON'], def: 'OFF', big: true },
    { t: 'th', id: 'apuFire', x: 200, y: 128, title: 'FIRE EXTGH' },
    { t: 'tg', id: 'gen1', x: 60, y: 248, title: 'GEN1', pos: ['OFF', 'ON'], def: 'ON' },
    { t: 'tg', id: 'gen2', x: 155, y: 248, title: 'GEN2', pos: ['OFF', 'ON'], def: 'ON' },
    { t: 'tg', id: 'apuGen', x: 250, y: 248, title: 'APU/GPU', pos: ['GPU', 'OFF', 'APU GEN'], side: true, def: 'OFF' },
    { t: 'tg', id: 'tru1', x: 60, y: 350, title: 'TRU1', pos: ['OFF', 'ON'], def: 'ON' },
    { t: 'tg', id: 'tru2', x: 155, y: 350, title: 'TRU2', pos: ['OFF', 'ON'], def: 'ON' },
    { t: 'tg', id: 'batt', x: 250, y: 350, title: 'BATT', pos: ['OFF', 'ON'], def: 'ON' },
    { t: 'pb', id: 'embRst1', x: 60, y: 448, title: 'EMB RST1' },
    { t: 'pb', id: 'embRst2', x: 155, y: 448, title: 'EMB RST2' },
    { t: 'tg', id: 'airSour', x: 250, y: 445, title: 'AIR SOUR', pos: ['ENG', 'OFF', 'APU'], side: true, red: true, def: 'ENG' },
    // 소화(36-kuhsys.js fireSys) — 덮개를 열고 MAIN(1번 병) · RESERVE(2번 병)로 ARM 된 곳(TQS ENG FIRE · APU T 핸들)에 방출 · 닫으면 OFF
    { t: 'guard', id: 'fireExtRes', x: 72, y: 568, title: 'FIRE EXTGH', hazard: true, pos: ['MAIN', 'OFF', 'RESERVE'], def: 'OFF' },
    { t: 'rot', id: 'fireDet', x: 220, y: 572, small: true, title: 'FIRE DETECTOR',
      pos: ['OPER', 'ENG1', 'MGB', 'ENG2', 'APU'], ang: [-100, -50, 0, 50, 100], def: 'OPER' },
  ]},
  { x: 660, y: 320, w: 330, h: 620, items: [
    { t: 'br', x: 25, y: 20, w: 280, text: 'CONSOLE LTS' },
    { t: 'dim', id: 'consUpper', x: 95, y: 100, small: true, title: 'UPPER', lo: 'OFF', hi: 'BRT', def: 0 },
    { t: 'dim', id: 'consLower', x: 235, y: 100, small: true, title: 'LOWER', lo: 'OFF', hi: 'BRT', def: 0 },
    { t: 'br', x: 25, y: 152, w: 280, text: 'INST LTS' },
    { t: 'dim', id: 'instStby', x: 95, y: 234, small: true, title: 'STBY', lo: 'OFF', hi: 'BRT', def: 0 },
    { t: 'dim', id: 'instPlt', x: 235, y: 234, small: true, title: 'PLT', lo: 'OFF', hi: 'BRT', def: 0 },
    { t: 'br', x: 25, y: 288, w: 280, text: 'ENG ANTI ICE' },
    { t: 'tg', id: 'engAi1', x: 95, y: 348, title: 'NO1', pos: ['OFF', 'ON'], def: 'OFF' },
    { t: 'tg', id: 'engAi2', x: 235, y: 348, title: 'NO2', pos: ['OFF', 'ON'], def: 'OFF' },
    { t: 'br', x: 25, y: 398, w: 190, text: 'WINDSHIELD ANTI ICE' },
    { t: 'tg', id: 'wsCplt', x: 65, y: 464, title: 'CPLT', pos: ['OFF', 'ON'], def: 'OFF', paddle: true },
    { t: 'tg', id: 'wsPlt', x: 170, y: 464, title: 'PLT', pos: ['OFF', 'ON'], def: 'OFF', paddle: true },
    { t: 'tg', id: 'wireCutter', x: 275, y: 464, title: 'WIRE\nCUTTER', pos: ['OFF', 'ON'], def: 'OFF' },
    { t: 'tg', id: 'emergPump', x: 65, y: 580, title: 'EMERG\nPUMP', pos: ['OFF', 'AUTO', 'ON'], side: true, red: true, def: 'AUTO', tiny: true },
    { t: 'tg', id: 'pitotHeat', x: 170, y: 580, title: 'PITOT\nHEAT', pos: ['OFF', 'AUTO', 'ON'], side: true, paddle: true, def: 'AUTO', tiny: true },
    { t: 'tg', id: 'battHeat', x: 275, y: 580, title: 'BATT\nHEAT', pos: ['OFF', 'AUTO', 'ON'], side: true, red: true, def: 'AUTO', tiny: true },
  ]},
  // ── TQS(엔진 출력 조절장치 · 그림 7) ── PCD 레버 둘(OFF · IDLE · FLY), 모터링 버튼, 엔진마다 FUEL(OPEN · CLOSE)과 T HANDLE(UNARMED · ARM).
  // PCD 는 FLY 에서 내리면 IDLE 에서 한 번 멈춘다(누름쇠 — 한 번 더 눌러야 OFF).
  { x: 290, y: 950, w: 420, h: 285, items: [
    { t: 'br', x: 20, y: 18, w: 380, text: 'TQS' },
    { t: 'pb', id: 'mtr1', x: 150, y: 58, title: 'MTRING 1' },
    { t: 'pb', id: 'mtr2', x: 270, y: 58, title: 'MTRING 2' },
    { t: 'lbl', x: 210, y: 112, text: 'OFF' }, { t: 'lbl', x: 210, y: 167, text: 'IDLE' }, { t: 'lbl', x: 210, y: 222, text: 'FLY' },
    { t: 'lv', id: 'pcd1', x: 150, y: 112, ys: [0, 55, 110], pos: ['OFF', 'IDLE', 'FLY'], def: 'FLY' , latch: true },
    { t: 'lv', id: 'pcd2', x: 270, y: 112, ys: [0, 55, 110], pos: ['OFF', 'IDLE', 'FLY'], def: 'FLY' , latch: true },
    { t: 'lbl', x: 150, y: 266, text: 'No.1 PCD', small: true }, { t: 'lbl', x: 270, y: 266, text: 'No.2 PCD', small: true },
    { t: 'tg', id: 'fuel1', x: 55, y: 108, title: 'ENG1 FUEL', pos: ['OPEN', 'CLOSE'], def: 'OPEN' },
    { t: 'tg', id: 'fuel2', x: 365, y: 108, title: 'ENG2 FUEL', pos: ['OPEN', 'CLOSE'], def: 'OPEN' },
    { t: 'tg', id: 'fire1', x: 55, y: 242, title: 'ENG1\nT HANDLE', pos: ['UNARMED', 'ARM'], red: true, tiny: true, def: 'UNARMED' },
    { t: 'tg', id: 'fire2', x: 365, y: 242, title: 'ENG2\nT HANDLE', pos: ['UNARMED', 'ARM'], red: true, tiny: true, def: 'UNARMED' },
  ]},
];

// ── 상태 ── 콘솔(UPPER · LOWER)이 여럿이어도 스위치 id 는 서로 달라 한 저장소를 함께 쓴다
const _ovhdDefs = {};
const ovhdState = {};     // id → 값
const _ovhdGuard = {};    // 덮개 열림(id → true)
const _ovhdFns = [];
const _ovhdLamps = [];    // 표시등(lamp) — 스위치가 바뀔 때마다 다시 칠한다(lit 함수)
// 손을 떼면 돌아오는 것(누름 버튼 · 스프링 스위치 · 키) — 저장하지 않는다
const _ovhdMomentary = t => t === 'pb' || t === 'mom' || t === 'key';
function _ovhdDefault(d) { return (d.t === 'pb' || d.t === 'key') ? 0 : d.t === 'th' ? 'IN' : d.def; }
function _ovhdAddPlates(plates) {
  let saved = {};
  try { saved = lsJson(OVHD_KEY, {}) || {}; } catch (e) { _swallow(e); }
  plates.forEach(p => p.items.forEach(it => {
    if (it.t === 'lamp') { it._lamp = _ovhdLamps.length; _ovhdLamps.push(it); return; }
    if (!it.id) return;
    if (it.t === 'lpb') { it.pos = ['OUT', 'IN']; if (!it.def) it.def = 'OUT'; }   // 눌러 두는 버튼 — 들어가 있으면 IN
    _ovhdDefs[it.id] = it;
    ovhdState[it.id] = _ovhdDefault(it);
    const v = saved[it.id];
    if (v !== undefined && !_ovhdMomentary(it.t) &&
        (it.t === 'dim' ? (Number.isFinite(v) && v >= 0 && v <= 10)
                        : it.t === 'th' ? ['IN', 'PULLED'].includes(v) : (it.pos || []).includes(v))) ovhdState[it.id] = v;
    // 덮개 스위치가 올라간 채 저장돼 있으면 덮개는 열려 있다(닫힌 덮개는 스위치를 내려 둔다)
    if (it.t === 'guard' && ovhdState[it.id] !== (it.def !== undefined ? it.def : it.pos[0])) _ovhdGuard[it.id] = true;
  }));
}
_ovhdAddPlates(OVHD_PLATES);
function _ovhdSave() {   // 모아서 저장(00-sched.js consoleSave)
  consoleSave(OVHD_KEY, () => { const o = {}; Object.keys(ovhdState).forEach(k => { if (!_ovhdMomentary(_ovhdDefs[k].t)) o[k] = ovhdState[k]; }); return o; });
}
function ovhdGet(id) { return ovhdState[id]; }
function ovhdOn(fn) { if (typeof fn === 'function') _ovhdFns.push(fn); }
function ovhdSet(id, v) {
  const d = _ovhdDefs[id];
  if (!d) return;
  const prev = ovhdState[id];
  if (prev === v) return;
  ovhdState[id] = v;
  _ovhdSave();
  _ovhdPaint(id);
  _ovhdFns.forEach(fn => { try { fn(id, v, prev); } catch (e) { _swallow(e); } });
  _ovhdLampsPaint();
  try { window.dispatchEvent(new CustomEvent('ovhd', { detail: { id, value: v, prev } })); } catch (e) { _swallow(e); }
}
// 덮개 열고 닫기 — 닫으면 스위치를 제자리로 밀어 넣는다
function ovhdGuardSet(id, open) {
  const d = _ovhdDefs[id]; if (!d || d.t !== 'guard') return;
  open = !!open;
  if (!!_ovhdGuard[id] === open) return;
  _ovhdGuard[id] = open;
  if (!open) ovhdSet(id, d.def !== undefined ? d.def : d.pos[0]);   // 제자리(3단 덮개 스위치는 가운데 OFF)
  _ovhdPaint(id);
}
// 모두 처음 값으로(덮개도 닫는다) — 콘솔 이름을 주면 그 콘솔의 스위치만
function ovhdReset(key) {
  const ids = key && OVHD_CONSOLES[key]
    ? OVHD_CONSOLES[key].plates.flatMap(p => p.items.filter(it => it.id && _ovhdDefs[it.id]).map(it => it.id))
    : Object.keys(_ovhdDefs);
  ids.forEach(id => { if (_ovhdGuard[id]) ovhdGuardSet(id, false); delete _ovhdGuard[id]; const d = _ovhdDefs[id]; ovhdSet(id, _ovhdDefault(d)); _ovhdPaint(id); });
}
// 표시등 — 칸마다 lit() 이 참이면 켠다
function _ovhdLampsPaint() {
  _ovhdLamps.forEach(l => {
    const el = document.querySelector(`[data-lamp="${l._lamp}"]`);
    if (!el) return;
    let on = false;
    try { on = typeof l.lit === 'function' ? !!l.lit() : false; } catch (e) { _swallow(e); }
    el.classList.toggle('on', on);
  });
}

// ── 그리기 ──
const _nl = s => escHtml(s).replace(/\n/g, '<br>');
function _ovhdItemHtml(it) {
  const at = `left:${it.x}px;top:${it.y}px`;
  const title = it.title ? `<div class="ov-title">${_nl(it.title)}${it.sub ? `<div class="ov-sub">${escHtml(it.sub)}</div>` : ''}</div>` : '';
  switch (it.t) {
    case 'br':
      return `<div class="ov-br" style="left:${it.x}px;top:${it.y}px;width:${it.w}px"><span>${escHtml(it.text)}</span></div>`;
    case 'lbl':
      return `<div class="ov-lbl${it.small ? ' sm' : ''}" style="${at}">${escHtml(it.text)}</div>`;
    case 'tg': case 'mom': {
      const n = it.pos.length;
      const top = it.topLbl !== undefined ? it.topLbl : it.pos[0];
      const cls = ['ov-tg', it.red ? 'red' : '', it.big ? 'big' : '', it.paddle ? 'paddle' : '', it.tiny ? 'tiny' : ''].join(' ');
      return `<div class="${cls}" data-ov="${it.id}" style="${at}">${title}` +
        `<div class="ov-pl top">${escHtml(top)}</div>` +
        `<div class="ov-bez"><div class="ov-lever"></div></div>` +
        (n === 3 && it.side ? `<div class="ov-pl side">${escHtml(it.pos[1])}</div>` : '') +
        `<div class="ov-pl bot">${escHtml(it.pos[n - 1])}</div>${_ovhdZones(it)}</div>`;
    }
    case 'guard': {
      return `<div class="ov-guard${it.hazard ? ' hazard' : ''}" data-ov="${it.id}" style="${at}">${title}` +
        `<div class="ov-gbody"><div class="ov-pl top">${escHtml(it.pos[0])}</div>` +
        `<div class="ov-bez"><div class="ov-lever"></div></div>` + (it.pos.length === 3 ? `<div class="ov-pl side">${escHtml(it.pos[1])}</div>` : '') +
        `<div class="ov-pl bot">${escHtml(it.pos[it.pos.length - 1])}</div>${_ovhdZones(it)}` +
        `<div class="ov-cover" data-ov-cover="${it.id}">${it.num ? `<b>${escHtml(it.num)}</b>` : ''}</div></div></div>`;
    }
    case 'rot': case 'dim': {
      const lbls = it.t === 'rot'
        ? it.pos.map((p, i) => _ovhdRotLbl(p, it.ang[i], it.small ? 44 : 58, p)).join('')
        : [[it.lo, DIM.from, 0], [it.mid, 0, (DIM.steps - 1) / 2], [it.hi, DIM.to, DIM.steps - 1]].filter(a => a[0])
            .map(a => _ovhdRotLbl(a[0], a[1], it.small ? 38 : 50, a[2])).join('');
      return `<div class="ov-rot${it.small ? ' sm' : ''}${it.t === 'dim' ? ' dim' : ''}" data-ov="${it.id}" style="${at}">${title}` +
        `<div class="ov-knob"><div class="ov-ptr"></div></div>${lbls}</div>`;
    }
    case 'lv': {                                       // 미끄럼 레버(TQS PCD) — 위치마다 터치 칸
      const h = it.ys[it.ys.length - 1];
      return `<div class="ov-lv" data-ov="${it.id}" style="${at}">` +
        `<div class="ov-slot" style="height:${h + 30}px"></div><div class="ov-lvh"><i></i></div>` +
        it.ys.map((y, i) => `<div class="ov-hit" data-hz="p${i}" style="left:-34px;top:${y - 27}px;width:68px;height:54px"></div>`).join('') +
        `</div>`;
    }
    case 'lpb': case 'key': {                          // 눌러 두는 사각 버튼(글씨가 켜진다) · 누르는 동안만 들어가는 키
      const w = it.w || 52, h = it.h || 34;
      return `<div class="ov-${it.t}${it.grn ? ' grn' : ''}" data-ov="${it.id}" style="${at}">${title ? title.replace('class="ov-title"', `class="ov-title" style="bottom:${h / 2 + 4}px"`) : ''}` +
        `<div class="ov-sq" style="left:${-w / 2}px;top:${-h / 2}px;width:${w}px;height:${h}px">${_nl(it.legend || it.label || '')}</div>` +
        `<div class="ov-hit" style="left:${-w / 2 - 4}px;top:${-h / 2 - 4}px;width:${w + 8}px;height:${h + 8}px"></div></div>`;
    }
    case 'lamp': {                                     // 표시등(누르지 않는다)
      const w = it.w || 26, h = it.h || 20;
      return `<div class="ov-lamp${it.amb ? ' amb' : ''}" data-lamp="${it._lamp}" style="${at}"><div class="ov-sq" style="left:${-w / 2}px;top:${-h / 2}px;width:${w}px;height:${h}px">${_nl(it.label || '')}</div></div>`;
    }
    case 'html':                                       // 맞춤 장치 자리 — 다른 파일이 그 안을 꾸민다(예: 21-c5000.js 무전기 제어기) · inner 는 처음부터 넣는 그림
      return `<div class="ov-html${it.cls ? ' ' + it.cls : ''}"${it.hid ? ` id="${it.hid}"` : ''} style="left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px">${it.inner || ''}</div>`;
    case 'disp':                                       // 표시창(글자만)
      return `<div class="ov-disp" style="left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px">${_nl(it.text || '')}</div>`;
    case 'pb':
      return `<div class="ov-pb" data-ov="${it.id}" style="${at}">${title}<div class="ov-btn"></div>` +
        `<div class="ov-hit" style="left:-36px;top:-40px;width:72px;height:62px"></div></div>`;
    case 'th':
      return `<div class="ov-th" data-ov="${it.id}" style="${at}">${title}` +
        `<div class="ov-thbar"><i></i><span>APU</span><i></i></div></div>`;
  }
  return '';
}
// 노브의 위치 글자 — 누르면 그 위치로 바로 돈다(data-ov-pos)
function _ovhdRotLbl(txt, ang, r, val) {
  const a = ang * D2R;
  return `<div class="ov-rl" data-ov-pos="${escHtml(val)}" style="left:${(Math.sin(a) * r).toFixed(1)}px;top:${(-Math.cos(a) * r).toFixed(1)}px">${escHtml(txt)}</div>`;
}
// ── 터치 영역 ── 토글은 글자 쪽을 누르면 그 위치로 간다:
//   위 칸(윗글자 + 레버 위쪽) → 맨 위 위치 · 아래 칸(레버 아래쪽 + 아랫글자) → 맨 아래 위치
//   가운데 띠(3단은 옆 글자까지) → 가운데 위치 — 2단에서는 누를 때마다 바꾼다
function _ovhdZones(it) {
  const mid3 = it.pos.length === 3;
  const side = mid3 && it.side;
  return `<div class="ov-hit" data-hz="top" style="left:-30px;top:-50px;width:60px;height:43px"></div>` +
         `<div class="ov-hit" data-hz="mid" style="left:${side ? -64 : -30}px;top:-7px;width:${side ? 94 : 60}px;height:14px"></div>` +
         `<div class="ov-hit" data-hz="bot" style="left:-30px;top:7px;width:60px;height:36px"></div>`;
}
// ── 콘솔 창 ── 같은 엔진으로 여러 창(UPPER · LOWER)을 그린다. 설계 크기를 창에 맞춰 통째로 줄이고 키운다.
const OVHD_CONSOLES = { ovhd: { wrap: 'ovhd-wrap', plates: OVHD_PLATES, W: OVHD_W, H: OVHD_H, zoom: true } };   // 판을 누르면 확대(consoleZoom)
// S-92A — 오버헤드는 eIPP 그림대로 SVG 한 장(63b-s92con.js 'S92OV') · 스위치 값은 위 흰수리 판(OVHD_PLATES — _ovhdAddPlates 로 이미 만들었다)을 함께 쓴다
if (acIs('s92')) OVHD_CONSOLES.ovhd = { wrap: 'ovhd-wrap', plates: [{ x: 10, y: 10, w: 1704, h: 1310, items: [{ t: 'html', hid: 'S92OV', x: 0, y: 0, w: 1704, h: 1310 }] }], W: 1724, H: 1330, fill: true };
function consoleRegister(key, cfg) { OVHD_CONSOLES[key] = cfg; _ovhdAddPlates(cfg.plates); }
function consoleBuild(key) {
  const C = OVHD_CONSOLES[key];
  const wrap = C && document.getElementById(C.wrap);
  if (!wrap || wrap.dataset.built) return;
  wrap.dataset.built = '1';
  wrap.innerHTML = `<div id="${key}-stage" class="ov-stage" style="width:${C.W}px;height:${C.H}px">` +
    C.plates.map((p, i) => `<div class="ov-plate${p.cls ? ' ' + p.cls : ''}" data-pl="${i}" style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px">` +
      '<i class="ov-screw a"></i><i class="ov-screw b"></i><i class="ov-screw c"></i><i class="ov-screw d"></i>' +
      p.items.map(_ovhdItemHtml).join('') + '</div>').join('') +
    `</div><button id="${key}-reset" class="ov-reset-btn" type="button" title="이 콘솔의 스위치를 처음 위치로">RESET</button>` +
    `<button id="${key}-zones" class="ov-zones-btn" type="button" title="터치 영역을 테두리로 보이기/감추기">ZONES</button>` +
    (C.zoom ? `<button id="${key}-back" class="ov-back" type="button" title="전체 콘솔로 돌아가기(Esc)">◀ 전체 콘솔</button>` : '');
  if (C.Z) C.Z.clear();
  C.plates.forEach(p => p.items.forEach(it => { if (it.id) _ovhdPaint(it.id); }));
  _ovhdLampsPaint();
  wrap.querySelector('.ov-reset-btn').addEventListener('click', () => ovhdReset(key));
  wrap.querySelector('.ov-zones-btn').addEventListener('click', () => {
    const on = wrap.classList.toggle('ov-zones');
    wrap.querySelector('.ov-zones-btn').classList.toggle('on', on);
  });
  const bk = wrap.querySelector('.ov-back');
  if (bk) { bk.addEventListener('pointerdown', e => e.stopPropagation()); bk.addEventListener('click', e => { e.stopPropagation(); consoleZoom(key, null); }); }
  const fit = () => consoleFit(key);
  // 창 자체의 손 입력 · 크기 관찰은 한 번만 건다(자가 맞춤이 다시 만들 때 두 번 걸리면 한 번 눌러 두 번 바뀐다)
  if (wrap._ovWired) { fit(); return; }
  wrap._ovWired = true;
  if (C.zoom) {                                        // 판 확대 — 컨트롤보다 먼저(붙잡기 단계) 본다
    wrap.addEventListener('pointerdown', e => _consoleZoomTap(key, e), true);
    // 확대에 쓴 누름 뒤에 따라오는 click 한 번은 버린다(장치 안의 단추가 눌리지 않게) — 돌아가기 단추는 빼고
    wrap.addEventListener('click', e => { if (!e.target.closest('.ov-back') && performance.now() - (wrap._ovZmT || 0) < 700) { wrap._ovZmT = 0; e.preventDefault(); e.stopPropagation(); } }, true);
  }
  wrap.addEventListener('pointerdown', _ovhdDown);
  wrap.addEventListener('pointerup', _ovhdUp);
  wrap.addEventListener('pointercancel', _ovhdUp);
  wrap.addEventListener('pointerleave', _ovhdUp);
  wrap.addEventListener('wheel', _ovhdWheel, { passive: false });
  try { new ResizeObserver(fit).observe(wrap); } catch (e) { window.addEventListener('resize', fit); }
  fit();
}
function consoleFit(key) {
  const C = OVHD_CONSOLES[key];
  const wrap = C && document.getElementById(C.wrap), st = document.getElementById(`${key}-stage`);
  if (!wrap || !st) return;
  const W = wrap.clientWidth, H = wrap.clientHeight;
  if (!(W > 0 && H > 0)) return;
  // 그림 한 장짜리 콘솔(C.fill — S-92 · 63b-s92con.js) — 판을 창 크기 그대로(배율 1) 둔다.
  //   그림(SVG)이 제 비율로 맞추고 확대도 창 비율로 한다 — 휴대폰 세로 화면에서 작은 가로 칸에 갇혀 확대가 잘리던 일
  if (C.fill) {
    const px = v => v + 'px', fit = el => { if (el) Object.assign(el.style, { left: '0px', top: '0px', width: px(W), height: px(H) }); };
    st.style.width = px(W); st.style.height = px(H); st.style.transform = 'none';
    fit(st.querySelector('.ov-plate'));
    C.plates[0].items.forEach(it => fit(it.hid && document.getElementById(it.hid)));
    return;
  }
  const [bx, by, bw, bh] = C.Z ? C.Z.vb : [0, 0, C.W, C.H];
  const k = Math.min(W / bw, H / bh);
  st.style.transform = `translate(${(W / 2 - (bx + bw / 2) * k).toFixed(1)}px, ${(H / 2 - (by + bh / 2) * k).toFixed(1)}px) scale(${k.toFixed(4)})`;
}
// ── 판 확대(팬더 콘솔처럼) — 판을 누르면 그 판이 창에 꽉 차게 · '◀ 전체 콘솔' · Esc · 판 밖 누르기로 돌아온다 ──
//   손가락: 처음 누름은 확대에만 쓴다(작은 스위치를 잘못 누르지 않게) · 마우스: 판의 빈 곳(글씨 · 나사)을 누르면 확대
//   확대된 채로 다른 판을 누르면 그 판으로 옮겨 간다. 콘솔을 등록할 때 zoom: true 로 켠다(하부 콘솔).
//   움직임 · Esc · 돌아가기 단추는 확대 엔진 하나(00-console.js zoomView) — 콘솔마다 C.Z
function _conZ(key) {
  const C = OVHD_CONSOLES[key];
  return C.Z || (C.Z = zoomView({
    full: [0, 0, C.W, C.H], cls: 'ov-zoomed', host: () => document.getElementById(C.wrap), back: () => document.getElementById(`${key}-back`),
    draw: () => consoleFit(key),
    local: (cx, cy) => { const s = document.getElementById(`${key}-stage`); if (!s) return null; const r = s.getBoundingClientRect(), k = r.width / C.W || 1; return [(cx - r.left) / k, (cy - r.top) / k]; },
  }));
}
function consoleZoom(key, pl, ms = 240, px, py) {
  const C = OVHD_CONSOLES[key], wrap = C && document.getElementById(C.wrap);
  if (!wrap || !document.getElementById(`${key}-stage`)) return;
  if (typeof pl === 'number') pl = C.plates[pl];
  else if (typeof pl === 'string') pl = C.plates.find(p => p.items.some(it => it.id === pl || it.hid === pl)) || null;   // 컨트롤 · 장치 이름으로도(검사 · 교관)
  else if (pl && pl.nodeType === 1 && pl.classList.contains('ov-plate')) pl = C.plates[+pl.dataset.pl] || null;
  const Z = _conZ(key), b = pl && (pl.nodeType === 1 ? Z.box(pl) : [pl.x, pl.y, pl.w, pl.h]);   // 판 안의 기기 하나(zoomUnits — Bell 206 무전 · 항법 스택의 한 대)
  // 아주 작은 판은 둘레를 조금 함께 · 넓은 판(창 가득 커져도 1.6 배가 안 되는 판)은 누른 자리 둘레를 2.4 배로 — 그 판 안에서
  Z.go(pl, b && zoomFit(Z, b, { pad: 14, min: [300, 200], k: 2.4, over: 1.6, view: [wrap.clientWidth, wrap.clientHeight], px, py }), ms);
}
// 누른 자리가 조작하는 것인가 — 스위치 · 노브 · 단추(손 모양 커서가 뜨는 곳)
function ovIsCtrl(t) {
  if (!t || t.nodeType !== 1) return false;
  if (t.closest('[data-ov], [data-ov-cover], [data-ov-pos], button, input, select, textarea, a[href]')) return true;
  try { const c = getComputedStyle(t).cursor; return c === 'pointer' || c === 'grab' || c === 'ns-resize' || c === 'ew-resize'; } catch (e) { return false; }
}
// 누르기 앞 — 확대를 먼저 가린다(이 누름을 확대에 썼으면 컨트롤로 보내지 않는다)
function _consoleZoomTap(key, e) {
  const C = OVHD_CONSOLES[key];
  if (!C || !C.zoom || e.button) return;
  if (e.target.closest('.ov-back, .ov-reset-btn, .ov-zones-btn')) return;
  const plEl = e.target.closest('.ov-plate');
  const pl = C.zoomUnits ? e.target.closest(C.zoomUnits) : plEl ? C.plates[+plEl.dataset.pl] : null;
  const go = zoomTapGo(C.Z && C.Z.cur, pl, e, () => !e.target.closest('.ov-deco') && ovIsCtrl(e.target));
  if (go === undefined) return;
  e.preventDefault(); e.stopPropagation();
  document.getElementById(C.wrap)._ovZmT = performance.now();
  consoleZoom(key, go, undefined, e.clientX, e.clientY);
}
// 자가 맞춤 — 콘솔 창이 보이는데 아직 안 만들어졌거나(검게 비어 누를 수 없음) 크기가 창과 어긋나 있으면 다시 맞춘다.
// (창을 옮기는 사이 크기 관찰(ResizeObserver)이 놓치는 때가 있다 — 1초마다 가볍게 본다)
frameOn('consoleFit', () => {
  Object.keys(OVHD_CONSOLES).forEach(key => {
    try {
      const C = OVHD_CONSOLES[key], wrap = document.getElementById(C.wrap);
      if (!wrap || !(wrap.clientWidth > 40) || !(wrap.clientHeight > 40)) return;
      if (!document.getElementById(`${key}-stage`)) { delete wrap.dataset.built; consoleBuild(key); }
      const st = document.getElementById(`${key}-stage`);
      if (!st) return;
      if (C.Z && C.Z.busy) return;   // 확대 · 축소가 움직이는 중
      const r = st.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
      const bx = C.Z ? C.Z.vb : [0, 0, C.W, C.H], k = Math.min(wr.width / bx[2], wr.height / bx[3]);
      if (!(r.width > 0) || Math.abs(r.width - C.W * k) > 2 || Math.abs(r.height - C.H * k) > 2) consoleFit(key);
    } catch (e) { _swallow(e); }
  });
}, 1); // 그림만(단순화 23 — 한 그림 박자 · 창이 숨으면 쉰다)
function ovhdBuild() { consoleBuild('ovhd'); }
function ovhdFit() { consoleFit('ovhd'); }
function _ovhdEl(id) { return document.querySelector(`.ov-stage [data-ov="${id}"]`); }
function _ovhdPaint(id) {
  const el = _ovhdEl(id), d = _ovhdDefs[id];
  if (!el || !d) return;
  const v = ovhdState[id];
  if (d.t === 'tg' || d.t === 'mom' || d.t === 'guard') {
    const n = d.pos.length, i = d.pos.indexOf(v);
    el.dataset.p = n === 2 ? (i === 0 ? 'up' : 'dn') : (i === 0 ? 'up' : i === 1 ? 'mid' : 'dn');
    if (d.t === 'guard') el.classList.toggle('open', !!_ovhdGuard[id]);
  } else if (d.t === 'rot') {
    el.querySelector('.ov-knob').style.transform = `rotate(${d.ang[Math.max(0, d.pos.indexOf(v))]}deg)`;
  } else if (d.t === 'dim') {
    el.querySelector('.ov-knob').style.transform = `rotate(${DIM.from + (DIM.to - DIM.from) * v / (DIM.steps - 1)}deg)`;
  } else if (d.t === 'lv') {
    el.querySelector('.ov-lvh').style.top = `${d.ys[Math.max(0, d.pos.indexOf(v))] - 18}px`;
    el.dataset.p = v;
  } else if (d.t === 'lpb') {
    el.classList.toggle('in', v === 'IN');
  } else if (d.t === 'pb' || d.t === 'key') {
    el.classList.toggle('pressed', !!v);
  } else if (d.t === 'th') {
    el.classList.toggle('pulled', v === 'PULLED');
  }
}

// ── 조작 ──
let _ovhdMom = null;      // 누르고 있는 스프링 스위치·누름 버튼
function _ovhdDown(e) {
  const cover = e.target.closest('[data-ov-cover]');
  if (cover) {                                        // 덮개 — 열고 닫는다(닫으면 스위치를 제자리로 밀어 넣는다)
    const id = cover.dataset.ovCover;
    ovhdGuardSet(id, !_ovhdGuard[id]);
    e.preventDefault(); return;
  }
  const el = e.target.closest('[data-ov]');
  if (!el) return;
  const id = el.dataset.ov, d = _ovhdDefs[id];
  if (!d) return;
  e.preventDefault();
  const v = ovhdState[id];
  if (d.t === 'tg' || d.t === 'mom' || d.t === 'guard') {
    if (d.t === 'guard' && !_ovhdGuard[id]) return;   // 덮개가 닫혀 있으면 스위치에 손이 닿지 않는다
    const n = d.pos.length, i = d.pos.indexOf(v);
    const hz = e.target.dataset && e.target.dataset.hz;
    let j;
    if (hz === 'top') j = 0;                            // 윗글자 쪽 → 맨 위 위치
    else if (hz === 'bot') j = n - 1;                   // 아랫글자 쪽 → 맨 아래 위치
    else if (hz === 'mid') j = n === 3 ? 1 : (i === 0 ? 1 : 0);   // 가운데(옆 글자) → 가운데 · 2단은 바꾼다
    else {                                              // 레버 그 자체 — 누른 쪽으로 한 칸
      const bez = el.querySelector('.ov-bez').getBoundingClientRect();
      const up = e.clientY < bez.top + bez.height / 2;
      j = clamp(i + (up ? -1 : 1), 0, n - 1);
    }
    if (d.t === 'mom' && d.pos[j] === d.def) return;    // 스프링 스위치는 제자리가 아닌 쪽(TEST · LDG · SRCH)으로만 누른다
    ovhdSet(id, d.pos[j]);
    if (d.t === 'mom') _ovhdMom = id;
  } else if (d.t === 'lv') {
    const m = /^p(\d)$/.exec((e.target.dataset && e.target.dataset.hz) || '');
    if (!m) return;
    let j = Number(m[1]);
    const i = d.pos.indexOf(v);
    if (d.latch && i === d.pos.length - 1 && j === 0) j = 1;   // 누름쇠(PCD) — FLY 에서 한 번에 OFF 로 가지 않고 IDLE 에서 멈춘다
    ovhdSet(id, d.pos[j]);
  } else if ((d.t === 'rot' || d.t === 'dim') && e.target.closest('[data-ov-pos]')) {
    const pv = e.target.closest('[data-ov-pos]').dataset.ovPos;   // 위치 글자를 누르면 그 위치로 바로
    ovhdSet(id, d.t === 'dim' ? Number(pv) : pv);
  } else if (d.t === 'rot' || d.t === 'dim') {
    const kb = el.querySelector('.ov-knob').getBoundingClientRect();
    _ovhdTurn(id, e.clientX < kb.left + kb.width / 2 ? -1 : 1);
  } else if (d.t === 'lpb') {
    ovhdSet(id, v === 'IN' ? 'OUT' : 'IN');
  } else if (d.t === 'pb' || d.t === 'key') {
    if (d.latch) ovhdSet(id, v ? 0 : 1);               // latch — 한 번 누르면 켜지고 다시 누르면 꺼진다(PA SIREN · TRILL · PLAY)
    else { ovhdSet(id, 1); _ovhdMom = id; }
  } else if (d.t === 'th') {
    ovhdSet(id, v === 'PULLED' ? 'IN' : 'PULLED');
  }
}
function _ovhdUp() {
  if (!_ovhdMom) return;
  const id = _ovhdMom, d = _ovhdDefs[id];
  _ovhdMom = null;
  ovhdSet(id, (d.t === 'pb' || d.t === 'key') ? 0 : d.def);   // 손을 떼면 스프링으로 돌아온다
}
function _ovhdTurn(id, dir) {
  const d = _ovhdDefs[id], v = ovhdState[id];
  if (d.t === 'dim') ovhdSet(id, clamp(v + dir, 0, DIM.steps - 1));
  else {
    const i = d.pos.indexOf(v);
    ovhdSet(id, d.pos[clamp(i + dir, 0, d.pos.length - 1)]);
  }
}
function _ovhdWheel(e) {
  const el = e.target.closest('.ov-rot');
  if (!el) return;
  e.preventDefault();
  _ovhdTurn(el.dataset.ov, e.deltaY > 0 ? -1 : 1);
}

// 창이 처음 보일 때 만든다(applyPanels 가 부른다)
function ovhdShow() { ovhdBuild(); ovhdFit(); }
// 저장된 배치로 이미 떠 있으면(이 파일이 applyPanels 보다 늦게 읽힌다) 곧바로 만든다
try {
  const w = document.getElementById('ovhd-wrap');
  if (w && !w.classList.contains('page-hidden')) ovhdShow();
} catch (e) { _swallow(e); }

// ── 시뮬레이터 연동 ──
// TRAINING NO1/NO2 ENG TRNG → SIM 의 OEI 훈련
// TQS PCD · 연료차단 · 화재소화 레버 → 엔진마다의 상태(14-simmode.js simEngApply)
const OVHD_ENG_IDS = ['trng1', 'trng2', 'pcd1', 'pcd2', 'fuel1', 'fuel2', 'fire1', 'fire2'];
ovhdOn(id => {
  if (OVHD_ENG_IDS.includes(id) && typeof simEngApply === 'function') simEngApply();
});
try { if (typeof simEngApply === 'function') simEngApply(true); } catch (e) { _swallow(e); }   // 저장된 위치대로 처음 상태
