// ── SYSTEM 창(MFD 계통 화면) ──
// 탭의 'SYSTEM' 으로 연다. CDU 의 Aircraft Systems 아홉 버튼이 이 창의 화면을 고른다(sysPageSet).
// 왼쪽은 엔진·계통 띠(TGT · NG · EOT · EOP · MGB · Fuel F · Fuel P · HYD P · Fuel QTY · Battery · ACCP),
// 위는 정보 줄(FOD · END · VSR · FLT · DNALT · CCG · TOD · MSA), 가운데 큰 칸이 고른 계통 화면이다.
// SYS_PAGES 의 화면은 모두 제 그림이 있다(없으면 이름만 그리고 sysFallbackPages 에 남긴다).
//
// 그림은 1000×630 의 설계 크기로 그려 창에 맞춰 줄이고 키운다(실기 MFD 사진의 비율).

const SYS_W = 1000, SYS_H = 630;
const SYS_PAGES = {
  asys_afcs: 'AFCS', asys_status: 'Aircraft Status', asys_elec: 'Electrical', asys_eng: 'Engines',
  asys_fuel: 'Fuel', map: 'Map', asys_ratest: 'RA Self Test', asys_hocas: 'HOCAS', asys_tests: 'System Tests', asys_light: 'Lighting Config', asys_video: 'Video', asys_maint: 'Maintenance',
  tcas: 'TCAS', perf: 'Helicopter Performance',
  terrain: 'Terrain Proximity', connext: 'Connext Weather',   // 09k-cdu-gtc2.js 가 그린다(걸이 'sysDraw')
};
let sysPage = 'asys_fuel';
const _sysFallback = new Set();   // 제 그림 없이 이름만 그린 화면(있으면 안 된다)
function sysFallbackPages() { return [..._sysFallback]; }
// ── 큰 칸 나누기 — FULL(한 화면) · HALF(왼쪽 · 오른쪽 반쪽 둘). CDU Aircraft Systems 아래 FULL/HALF 단추로 바꾼다 ──
//   HALF 에서는 CDU 아래 가운데 노브로 고른 쪽(sysSel — 청록 테두리)에 다음에 고른 계통 화면이 들어간다.
//   HOCAS 는 반쪽 크기 화면이라 HALF 에서 다른 쪽이 비거나 같은 HOCAS 면 TCAS(교통)를 띄운다.
let sysLayout = 'HALF',   // 지상 전원 인가 시 MFD3 · 4 는 HALF 로 시작(FLM 7.15.1.3) — 저장한 설정이 있으면 그것
    sysHalf = { L: 'asys_hocas', R: 'tcas' }, sysSel = 'L';
try { const v = lsJson('sysLayout', null); if (v) { if (v.layout === 'FULL' || v.layout === 'HALF') sysLayout = v.layout; if (v.half && SYS_PAGES[v.half.L] && SYS_PAGES[v.half.R]) sysHalf = v.half; if (v.sel === 'R') sysSel = 'R'; } } catch (e) { _swallow(e); }
if (sysLayout === 'HALF') sysPage = sysHalf[sysSel];
function _sysLayoutSave() {
  if (sysSide === 'L') { lsSetJson('mfdL', sysStateGet()); return; }   // 왼쪽 MFD(부조종사 CDU) 것은 따로
  lsSetJson('sysLayout', { layout: sysLayout, half: sysHalf, sel: sysSel });
}
// ── 좌 · 우 MFD — 조종석(15b-ckpit.js) 하부 콘솔 좌 · 우 CDU 가 저마다 제 MFD(MFD1 · MFD2) 화면을 고른다 ──
//   위 상태(sysPage · sysLayout · sysHalf · sysSel)는 '지금 CDU 를 쓰는 쪽'(sysSide) 것이다. 창 모드(PC)는 늘 오른쪽
//   (기장석 · MFD2) — SYSTEM 창 · CDU 가 그쪽을 보인다. 다른 쪽 것은 sysSideSt 에 두었다가 바꿀 때 맞바꾼다.
//   왼쪽(MFD1)은 처음에 Map(FULL) — 예전 조종석의 '계통 하나 · 지도 하나' 모습 · 'mfdL' 에 적어 둔다
let sysSide = 'R';
function _sysStOk(v) {
  if (!v || !SYS_PAGES[v.page] || (v.layout !== 'FULL' && v.layout !== 'HALF')) return null;
  const half = v.half && SYS_PAGES[v.half.L] && SYS_PAGES[v.half.R] ? { L: v.half.L, R: v.half.R } : { L: 'asys_hocas', R: 'tcas' };
  return { page: v.page, layout: v.layout, half, sel: v.sel === 'R' ? 'R' : 'L' };
}
const sysSideSt = { L: _sysStOk(lsJson('mfdL', null)) || { page: 'map', layout: 'FULL', half: { L: 'asys_hocas', R: 'tcas' }, sel: 'L' }, R: null };
function sysStateGet() { return { page: sysPage, layout: sysLayout, half: { ...sysHalf }, sel: sysSel }; }
function _sysStPut(s) { sysPage = s.page; sysLayout = s.layout; sysHalf = { ...s.half }; sysSel = s.sel; }
// 쓰는 쪽을 바꾼다 — 그쪽 MFD 상태를 SYSTEM 창 · CDU(Aircraft Systems) · 노브가 쓰게
function sysSideSet(side) {
  side = side === 'L' ? 'L' : 'R';
  if (side === sysSide) return;
  const mapOn = () => sysPage === 'map' && sysLayout !== 'HALF', m0 = mapOn();
  sysSideSt[sysSide] = sysStateGet();
  sysSide = side;
  _sysStPut(sysSideSt[side]); sysSideSt[side] = null;
  if (m0 !== mapOn()) { try { applyPanels(); } catch (e) { _swallow(e); } }   // Map 화면 — 2D 지도를 SYSTEM 창에 들이고 내보낸다
  try { sysDraw(); } catch (e) { _swallow(e); }
  try { cduKnobSync(); } catch (e) { _swallow(e); }
}
// 한쪽 MFD 상태로 잠깐 바꿔 fn(조종석 MFD 그리기) — 지금 쓰는 쪽이면 그대로
function sysSideUse(side, fn) {
  const p0 = _sysPaintSide; _sysPaintSide = side === 'L' ? 'L' : 'R';
  try {
    if (side === sysSide || !sysSideSt[side]) return fn();
    const s0 = sysStateGet();
    _sysStPut(sysSideSt[side]);
    try { return fn(); } finally { _sysStPut(s0); }
  } finally { _sysPaintSide = p0; }
}
// MFD2(오른쪽 · 기장석 — 창 모드의 SYSTEM 창도)는 엔진 띠를 오른쪽에 둔다 — 위 띠 · 큰 칸은 왼쪽으로 220 옮긴다.
// MFD1(왼쪽 CDU)은 예전처럼 엔진 띠가 왼쪽
let _sysPaintSide = null;   // sysSideUse 로 그리는 동안 그 쪽
const SYS_MIR_DX = -220;
function sysMirrored() { return (_sysPaintSide || sysSide) === 'R'; }
function sysBigX(x) { return x + (sysMirrored() ? SYS_MIR_DX : 0); }
function sysLayoutToggle() {
  // REV 통합모드(36-kuhsys.js) — MFD 가 PFD + EIS 한 화면이라 HALF 가 없다(정상으로 돌아오면 원래 배치)
  if (typeof mfdRevManual === 'function' && mfdRevManual(sysSide)) { uiToast('REV 통합모드 — HALF 없음(REV 를 다시 눌러 정상으로)', 'warn', 2500); return; }
  sysLayout = sysLayout === 'FULL' ? 'HALF' : 'FULL';
  if (sysLayout === 'HALF' && sysHalf[sysSel] !== sysPage) sysHalf[sysSel] = sysPage;
  if (sysLayout === 'HALF' && sysHalf.L === sysHalf.R) sysHalf[sysSel === 'L' ? 'R' : 'L'] = sysHalf[sysSel] === 'tcas' ? 'asys_hocas' : 'tcas';
  _sysLayoutSave();
  try { applyPanels(); } catch (e) { _swallow(e); }
  try { sysDraw(); } catch (e) { _swallow(e); }
  try { if (typeof cduRerender === 'function') cduRerender(); } catch (e) { _swallow(e); }
  cduKnobSync();
}
// ── CDU 아래 노브 셋(KUH-1CG FLM 7.15 · 7.16 · SDS 31-42-00) — 라벨 바가 노브마다 지금 맡은 일을 보인다 ──
//   왼쪽 조이스틱(회전 · 누름 · 8방향): 돌리면 지도 범위(− Range +), 누르면 지도 포인터 켜기/끄기(끄면 지도가 기체로 돌아온다),
//     포인터가 켜져 있으면 8방향으로 포인터를 옮기고(가장자리면 지도를 민다) · 공항 · VOR · 픽스 위면 그 ID 를 보인다.
//     포인터가 꺼져 있으면 좌 · 우로 기울여 SYSTEM HALF 의 왼쪽 · 오른쪽 판(←☐→ Pane)을 고른다
//   가운데 노브(회전 · 누름): 고른 무전기 볼륨 · 누르면 COM 스켈치(NAV 탭이면 NAV ID) — 09b-cdu-screens.js cduKnobRadio
//   오른쪽 이중 노브(큰 · 작은 회전 · 작은 노브 누름/1.5 초 길게): COM 대기 주파수 1 MHz · 25 kHz · Push:1-2 · Hold:↕ / 데이터 입력
//   누른 채 10 초가 넘으면 키 고착(KEY STUCK) — PFD 메시지에 보인다(SDS 31-42-01)
//   화면 조작: 바깥 고리 = 돌리기(끌기 · 휠 · 왼쪽/오른쪽 반을 톡), 가운데 = 누름(1.5 초 누르고 있으면 길게) · 조이스틱 가운데를 끌면 8방향
let cduKeyStuck = false;
const knobPtr = { on: false, x: 0, y: 0, follow: false, ll: null };   // ll — 지도가 숨어 있을 때(칵핏 MFD 지도) 포인터 자리
function cduKnobOp(k, op, a) {
  // 레이더 제어(Push:Radar) · 정비 Config Mode 는 36-kuhsys.js 가 먼저 받는다
  try { if (typeof kuhKnob === 'function' && kuhKnob(k, op, a)) { cduKnobSync(); return; } } catch (e) { _swallow(e); }
  if (appHookPipe('cduKnob', false, k, op, a)) { cduKnobSync(); return; }   // Terrain Proximity 범위(09k-cdu-gtc2.js)
  const R = typeof cduKnobRadio === 'object' ? cduKnobRadio : null;
  if (k === 'L') {
    if (op === 'rot') { try { if (a > 0) leafMap.zoomIn(1, { animate: false }); else leafMap.zoomOut(1, { animate: false }); } catch (e) { _swallow(e); } }
    else if (op === 'push') knobPtrToggle();
    else if (op === 'tilt') {
      if (knobPtr.on) knobPtrMove(a.x, a.y);
      else if (a.x && sysLayout === 'HALF') { sysSel = a.x < 0 ? 'L' : 'R'; sysPage = sysHalf[sysSel]; _sysLayoutSave(); try { sysDraw(); } catch (e) { _swallow(e); } }
    }
  } else if (k === 'C' && R) {
    if (op === 'rot') R.vol(a); else if (op === 'push') R.midPush();
  } else if (k === 'R' && R) {
    if (op === 'rot') R.tune(true, a); else if (op === 'rotIn') R.tune(false, a);
    else if (op === 'push') R.push(); else if (op === 'hold') R.hold();
  }
  cduKnobSync();
}
// 지도 포인터 — 지도 창 가운데에서 시작, 8방향 한 번에 12px · 가장자리 30px 안이면 지도를 민다
//   지도가 숨어 있으면(칵핏 — MFD 지도는 15b-ckpit.js 가 그린다) 기체 자리에서 시작해 MFD 지도 축척으로 움직인다(화면 위 = 기수)
function _knobMapWrap() { return document.getElementById('map-wrap'); }
// 지도(#map)의 보이는 칸 — 가운데가 포인터 기준이다. T-CUT(VSD)이 켜지면 지도가 위 80% 라 감싸개 가운데보다 위에 있고(예전에는 감싸개
//   가운데에 그려 포인터 그림과 가리키는 자리가 어긋났다), HDG↑ 면 돌린 큰 정사각형 대신 보이는 칸(_hdgBox)이다
function _knobMapBox() {
  const m = document.getElementById('map');
  if (!m || !m.clientWidth || !m.clientHeight) return null;
  return mapHdgUp && _hdgBox ? _hdgBox : { w: m.clientWidth, h: m.clientHeight };
}
function knobPtrToggle() {
  knobPtr.on = !knobPtr.on;
  if (knobPtr.on) {
    knobPtr.x = 0; knobPtr.y = 0;
    knobPtr.ll = _knobMapBox() ? null : { lat: S.lat, lon: S.lon };
    knobPtr.follow = typeof followMode !== 'undefined' && followMode;
    if (knobPtr.follow) followMode = false;          // 포인터를 쓰는 동안은 지도가 기체를 따라가지 않는다
  } else {
    if (knobPtr.follow) followMode = true;
    try { leafMap.panTo([S.lat, S.lon]); _applyFollow(); } catch (e) { _swallow(e); }
  }
  knobPtrDraw();
}
function _knobPtrLatLng() {
  if (knobPtr.ll) return L.latLng(knobPtr.ll.lat, knobPtr.ll.lon);
  const z = leafMap.getZoom(), c = leafMap.project(leafMap.getCenter(), z);
  let dx = knobPtr.x, dy = knobPtr.y;
  if (typeof mapHdgUp !== 'undefined' && mapHdgUp) {       // HDG↑ — 화면 위가 기수 방향
    const h = (S.hdg || 0) * D2R;
    [dx, dy] = [dx * Math.cos(h) - dy * Math.sin(h), dx * Math.sin(h) + dy * Math.cos(h)];
  }
  return leafMap.unproject(c.add([dx, dy]), z);
}
// 포인터를 한 자리로(지도 누름 · CDU 사용자 지점) — 보이는 칸 밖이면 지도를 그 자리로 옮긴다
function knobPtrSetLL(lat, lon) {
  const b = _knobMapBox();
  if (!b) { knobPtr.ll = { lat, lon }; knobPtrDraw(); return; }
  knobPtr.ll = null;
  const z = leafMap.getZoom(), c = leafMap.project(leafMap.getCenter(), z), p = leafMap.project([lat, lon], z);
  let dx = p.x - c.x, dy = p.y - c.y;
  if (mapHdgUp) { const h = (S.hdg || 0) * D2R; [dx, dy] = [dx * Math.cos(h) + dy * Math.sin(h), -dx * Math.sin(h) + dy * Math.cos(h)]; }   // _knobPtrLatLng 의 거꾸로
  if (Math.abs(dx) > b.w / 2 - 30 || Math.abs(dy) > b.h / 2 - 30) { try { leafMap.setView([lat, lon], z, { animate: false }); } catch (e) { _swallow(e); } dx = dy = 0; }
  knobPtr.x = dx; knobPtr.y = dy; knobPtrDraw();
}
function knobPtrMove(sx, sy) {
  const b = _knobMapBox();
  if (!b) {   // 지도가 숨어 있다 — 칵핏 MFD 지도 축척(15b-ckpit.js ckMapDraw 와 같은 단계)으로 한 번에 12px
    const p = _knobPtrLatLng(), z = clamp(Math.round(leafMap.getZoom()) - 1, 7, 14), h = (S.hdg || 0) * D2R;
    const m = 12 * 156543.03 * Math.cos(p.lat * D2R) / Math.pow(2, z);
    const [la, lo] = llOffM(p.lat, p.lng, (-sx * Math.sin(h) - sy * Math.cos(h)) * m, (sx * Math.cos(h) - sy * Math.sin(h)) * m);
    knobPtr.ll = { lat: la, lon: lo }; knobPtrDraw(); return;
  }
  if (knobPtr.ll) { const q = knobPtr.ll; knobPtrSetLL(q.lat, q.lon); }   // 칵핏에서 옮긴 자리를 지도 화면으로
  const W = b.w / 2 - 30, H = b.h / 2 - 30, st = 12;
  let nx = knobPtr.x + sx * st, ny = knobPtr.y + sy * st, px = 0, py = 0;
  if (Math.abs(nx) > W) { px = nx - Math.sign(nx) * W; nx = Math.sign(nx) * W; }
  if (Math.abs(ny) > H) { py = ny - Math.sign(ny) * H; ny = Math.sign(ny) * H; }
  knobPtr.x = nx; knobPtr.y = ny;
  if (px || py) {
    try {
      if (typeof mapHdgUp !== 'undefined' && mapHdgUp) { const h = (S.hdg || 0) * D2R; [px, py] = [px * Math.cos(h) - py * Math.sin(h), px * Math.sin(h) + py * Math.cos(h)]; }
      leafMap.panBy([px, py], { animate: false });
    } catch (e) { _swallow(e); }
  }
  knobPtrDraw();
}
// 포인터 아래 지점 — 공항 · VOR · 픽스가 30px 안이면 그 ID, 기체에서 방위 · 거리 · 위경도
function knobPtrInfo() {
  if (!knobPtr.on) return null;
  const ll = _knobPtrLatLng(), z = leafMap.getZoom(), p = leafMap.project(ll, z);
  let best = null, bd = 30;
  try {
    fpRefCandidates().forEach(c => {
      const d = leafMap.project([c.lat, c.lon], z).distanceTo(p);
      if (d < bd) { bd = d; best = c; }
    });
  } catch (e) { _swallow(e); }
  const brg = Math.round((bearing(S.lat, S.lon, ll.lat, ll.lng) + 360) % 360), dis = distance(S.lat, S.lon, ll.lat, ll.lng);
  return { lat: ll.lat, lon: ll.lng, brg, dis, id: best ? best.ident : '', cat: best ? best.cat : '' };
}
function knobPtrDraw() {
  const w = _knobMapWrap(); if (!w) return;
  let el = document.getElementById('knob-ptr');
  if (!knobPtr.on) { if (el) el.style.display = 'none'; return; }
  if (!el) {
    el = document.createElement('div'); el.id = 'knob-ptr';
    el.innerHTML = '<div class="kp-x"></div><div class="kp-info"></div>';
    w.appendChild(el);
  }
  const b = _knobMapBox();
  if (!b) { el.style.display = 'none'; return; }   // 지도가 숨어 있다 — 칵핏 MFD 지도가 그린다
  if (knobPtr.ll) { const q = knobPtr.ll; knobPtrSetLL(q.lat, q.lon); return; }
  el.style.display = 'block';
  el.style.left = (b.w / 2 + knobPtr.x) + 'px'; el.style.top = (b.h / 2 + knobPtr.y) + 'px';
  const i = knobPtrInfo(), dms = (v, p, n) => `${v >= 0 ? p : n}${Math.abs(v).toFixed(4)}°`;
  const dist = i ? (i.dis < 10 ? i.dis.toFixed(1) : Math.round(i.dis)) : '';
  el.querySelector('.kp-info').innerHTML = i ? `${i.id ? `<b>${i.id}</b> <span>${i.cat}</span><br>` : ''}${String(i.brg).padStart(3, '0')}° ${dist}NM<br>${dms(i.lat, 'N', 'S')} ${dms(i.lon, 'E', 'W')}` : '';
}
// 라벨 바 — 노브마다 지금 맡은 일
function cduKnobSync() {
  const set = (id, h) => { const e = document.getElementById(id); if (e && e.innerHTML !== h) e.innerHTML = h; };
  const pane = sysLayout === 'HALF' ? `←☐→ Pane <b>${sysSel === 'L' ? '◀L' : 'R▶'}</b>` : '←☐→ Pane <span style="color:#666">FULL</span>';
  let O = {}; try { O = typeof kuhKnobLabels === 'function' ? kuhKnobLabels() : {}; } catch (e) { _swallow(e); }
  set('cdu-lbl-L', O.L ? O.L.map(t => `<div>${t}</div>`).join('') + `<div>${pane}</div>` : `<div>− Range +</div><div>Push:Pan ${knobPtr.on ? '<b>ON</b>' : ''}</div><div>${pane}</div>`);
  let L = null; try { L = typeof cduKnobRadio === 'object' ? cduKnobRadio.labels() : null; } catch (e) { _swallow(e); }
  if (L) {
    set('cdu-lbl-C', L.mid.map(t => `<div>${t}</div>`).join(''));
    set('cdu-lbl-R', (O.R || L.right).map(t => `<div>${t}</div>`).join(''));
  }
  if (knobPtr.on) knobPtrDraw();
}
setTimeout(() => { try { cduKnobSync(); cduKnobWire(); } catch (e) { _swallow(e); } }, 0);
// 손가락 · 마우스 → 노브 조작
function cduKnobWire() {
  document.querySelectorAll('#cdu-knobs .cdu-knob').forEach(el => {
    if (el._wired) return; el._wired = true;
    const k = el.dataset.k;
    const zone = (cx, cy) => {      // 'in' 가운데(작은 노브 · 조이스틱 머리) · 'out' 바깥 고리
      const r = el.getBoundingClientRect(), dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
      return { inner: Math.hypot(dx, dy) < r.width * 0.3, side: dx < 0 ? -1 : 1 };
    };
    let st = null;
    el.addEventListener('pointerdown', e => {
      e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (er) { _swallow(er); }
      const z = zone(e.clientX, e.clientY);
      st = { x: e.clientX, y: e.clientY, acc: 0, moved: false, held: false, z, tilt: null };
      el.classList.add('pressed');
      if (k === 'R' && z.inner) st.hT = setTimeout(() => { st.held = true; cduKnobOp('R', 'hold'); }, 1500);
      st.sT = setTimeout(() => { cduKeyStuck = true; try { drawPFD(); } catch (er) { _swallow(er); } }, 10000);
    });
    el.addEventListener('pointermove', e => {
      if (!st) return;
      const dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (k === 'L' && st.z.inner) {             // 조이스틱 머리 — 8방향
        if (Math.hypot(dx, dy) < 10) return;
        const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
        const dir = { x: Math.round(Math.cos(a * Math.PI / 4)), y: Math.round(Math.sin(a * Math.PI / 4)) };
        if (!st.tilt) { st.moved = true; clearTimeout(st.hT); cduKnobOp('L', 'tilt', dir); st.rep = setInterval(() => cduKnobOp('L', 'tilt', st.tilt), 140); }
        st.tilt = dir; return;
      }
      const v = dx - dy;                          // 오른쪽 · 위로 끌면 시계 방향
      const steps = Math.trunc((v - st.acc) / 14);
      if (steps) {
        st.moved = true; clearTimeout(st.hT); st.acc += steps * 14;
        for (let i = 0; i < Math.abs(steps); i++) cduKnobOp(k, k === 'R' && st.z.inner ? 'rotIn' : 'rot', Math.sign(steps));
      }
    });
    const end = () => {
      if (!st) return;
      clearTimeout(st.hT); clearTimeout(st.sT); clearInterval(st.rep);
      el.classList.remove('pressed');
      if (cduKeyStuck) { cduKeyStuck = false; try { drawPFD(); } catch (er) { _swallow(er); } }
      if (!st.moved && !st.held) {
        if (st.z.inner) cduKnobOp(k, 'push');
        else cduKnobOp(k, k === 'R' && st.z.inner ? 'rotIn' : 'rot', st.z.side);   // 바깥 고리를 톡 — 그쪽으로 한 칸
      }
      st = null;
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('wheel', e => {
      e.preventDefault();
      const z = zone(e.clientX, e.clientY), d = e.deltaY < 0 ? 1 : -1;
      cduKnobOp(k, k === 'R' && z.inner ? 'rotIn' : 'rot', d);
    }, { passive: false });
  });
}
function sysPageSet(id) {
  if (!SYS_PAGES[id]) return;
  if (sysLayout === 'HALF') {
    sysHalf[sysSel] = id;
    const o = sysSel === 'L' ? 'R' : 'L';
    if (sysHalf[o] === id) sysHalf[o] = id === 'tcas' ? 'asys_hocas' : 'tcas';   // 같은 화면 둘은 두지 않는다 — HOCAS 옆은 TCAS
    _sysLayoutSave();
  }
  const wasMap = sysPage === 'map';
  sysPage = id;
  if (sysSide === 'L') _sysLayoutSave();   // 왼쪽 MFD 는 FULL 의 화면도 적어 둔다
  // Map 화면 — 큰 칸에 2D 지도(#map-wrap)를 옮겨 넣는다(07-sim.js applyPanels 가 #sysp-map 을 그릇으로 쓴다)
  if (wasMap !== (id === 'map')) { try { applyPanels(); } catch (e) { _swallow(e); } }
  try { sysDraw(); } catch (e) { _swallow(e); }
}
// SYSTEM 창의 Map 화면이 지도를 담고 있나 — 지도가 다른 창에 보이지 않을 때만(07-sim.js applyPanels)
function sysMapSlot() {
  if (sysPage !== 'map' || sysLayout === 'HALF') return null;      // 반쪽에는 지도를 담지 않는다(지도는 제 창에)
  const w = document.getElementById('sysp-wrap');
  if (!w) return null;
  let slot = document.getElementById('sysp-map');
  if (!slot) { slot = document.createElement('div'); slot.id = 'sysp-map'; w.appendChild(slot); }
  return slot;
}

// 상부 콘솔 스위치 읽기(_ov)와 전원 버스(pwrDc · pwrDcNess) — 18b-sys-cdu.js 도 쓰지만 여기(앞 파일)에 둔다:
//   연료 라인(fuelLine)이 이것을 쓰고, PFD EIS 그리기 · fuelCas 가 18b 를 받기 전에 fuelLine 을 부른다(관리 15)
const _ov = (id, dflt) => { try { const v = ovhdGet(id); return v === undefined ? dflt : v; } catch (e) { return dflt; } };
// 전원 — 하부 콘솔 장치 · 연료 펌프 · AFCS 가 쓰는 버스(상부 콘솔 스위치를 따른 elecState)
//   DC(필수) : 무전기(C-5000 · NPX138) · 승압 펌프 BP1/BP2 · AFCS(AP1 · AP2) · 하부 콘솔 표시등·버튼 글씨
//   DC N-ESS : 이송 펌프(XFER · F5 · AUX1/2 XFER) — APU 발전기로만 버틸 때는 끊긴다
function pwrDc() { try { return elecState().dc; } catch (e) { return true; } }
function pwrDcNess() { try { return elecState().dcNess; } catch (e) { return true; } }

// ── 연료(lbs) ──
// 왼쪽 무리 = FT1(집합) + AFT + F5 · 오른쪽 무리 = FT2(집합) + FWD   (Aircraft Status 의 'AFT (LH) · FWD (RH) Fuel High')
// 엔진은 제 쪽 집합 탱크에서 먹고(교차공급이면 건너편에서), 집합 탱크는 제 쪽 주 탱크(FT1 ← AFT · FT2 ← FWD)에서 저절로 채워진다.
// 하부 콘솔 FUEL 패널(19-lower.js)과 TQS 연료차단 레버(17-upper.js fuel1 · fuel2 = MSOV):
//   BP1 · BP2   — 집합 탱크 승압 펌프. 켜면 그 쪽 엔진 연료 라인 17 · 18 psi, 끄면 엔진이 빨아들이는 4 psi — 5 psi 아래 → 'n F/L PRES'(황 · 교범)
//   X-FEED      — ENG1: 오른쪽 펌프(BP2) 압력을 1번 라인에 · ENG2: 왼쪽 펌프(BP1)를 2번 라인에(약 5초 뒤 압력이 선다)
//                 Fuel 화면에 교차공급 점선(---) · 'FUEL XFEED'(녹)
//   XFER        — 주 탱크 사이 이송 펌프 1000 lbs/h. LH: FWD → AFT(AFT 98% 에서 멈춤, TP ◀) · RH: AFT → FWD(FWD 98%, TP ▶)
//                 AUTO: 비행 중(바퀴가 떠 있고) 기내 400~2000 lbs 일 때 좌우 차 100 lbs 넘으면 돌고 ±11 안이면 멈춘다
//   F5 XFER     — F5 → AFT 840 lbs/h(14 lb/min). ON: 늘(AFT 98% 까지) · AUTO: 비행 중 AFT 가 90%(378 lbs) 아래로 내려가면
//                 시작해 98% 에서 멈춘다 — AFT 를 가득 채워 두며 F5 를 먼저 쓴다(종전 170 lbs 기준은 30분 넘게 F5 가 줄지 않았다)
//   AUX1/2 XFER — EXT AUX 탱크 → 그쪽 주 탱크(아래)
//   MSOV CLOSE  — 그 라인 압력 0 · Fuel 화면 'MFSOV n CLOSE' 호박색
// FUEL IMBALANCE(황) — 좌우 차 300 lbs(기내 1800 아래면 150) 넘게 30초, 또는 AUTO 이송이 15분 돌아도 맞추지 못할 때
// FUEL n LOW(황) — 집합 탱크 지시값이 156(왼쪽) · 163(오른쪽) lbs 아래
// 셀별 급유 가능량(lbs) — KUH-1CG 비행교범 Part 1 7.4.1.1 · 1.5.4.3 · 5.24(사용자가 올린 연료계통 1페이지 요약서)
//   오른쪽 무리 FWD 864 + FT2 413 = 1,277 · 왼쪽 무리 FT1 400 + AFT 547 + F5 347 = 1,294 · 합 2,571
//   불가용 연료(구조상 엔진으로 보낼 수 없는 연료) — 오른쪽 48 · 왼쪽 61 · 합 109 → 가용 R 1,229 · L 1,233 · 합 2,462
//   교범은 무리마다 합만 준다 — 앱은 그 무리의 불가용 연료를 엔진이 먹는 집합 탱크(FT1 · FT2) 바닥에 둔다.
//   연료량 지시(MFD · SYSTEM · CDU · EIS · PIP)는 모두 가용 연료(fuelInd) — 0 이면 불가용 연료만 남은 것(교범 5.24 그림 3: L 1,233 · R 1,229 · 2,462)
//   (참고 — MUH-1 자료의 내장 2,528 / 가용 2,419 lb 는 ISA+20°C · JP-8 6.59 lb/gal 환산 값이라 쓰지 않는다)
const FUEL_FT_FULL = { 1: 400, 2: 413 };          // 집합 탱크(FT1 왼쪽 주 · FT2 오른쪽 주) 가득
const FUEL_CAP = { fwd: 864, aft: 547, f5: 347 };  // 주 탱크 가득
const FUEL_UNUSABLE = { 1: 61, 2: 48 };            // 불가용 연료 — 왼쪽 무리(FT1 바닥) · 오른쪽 무리(FT2 바닥)
const FUEL_USABLE_CAP = { L: FUEL_FT_FULL[1] - FUEL_UNUSABLE[1] + FUEL_CAP.aft + FUEL_CAP.f5, R: FUEL_FT_FULL[2] - FUEL_UNUSABLE[2] + FUEL_CAP.fwd };   // 1,233 · 1,229
const FUEL_MAX = FUEL_USABLE_CAP.L + FUEL_USABLE_CAP.R;   // 기내 가용 연료 끝(2,462 lbs) — 시뮬 연료 정하기 · 다른 기종 연료 비율의 기준
const FUEL_FEED_PPH = 1000;                         // 주 탱크 → 집합 탱크(저절로)
const FUEL_XFER_PPH = 1000, FUEL_F5_PPH = 840, FUEL_HI = 0.98;   // 이송 펌프 · F5 이송 · 고수준 감지(가득의 98%)
const FUEL_F5_AUTO = 0.90;                                         // F5 AUTO 이송을 시작하는 AFT 수위(가득의 90%)
const FUEL_LOW_LBS = { 1: 156, 2: 163 };            // n FUEL LOW — 교범: 좌측(1) 156 ± 10 lb · 우측(2) 163 ± 10 lb 미만
// AUX-C — EAFT 를 달고 주 연료(AUX 제외)가 main lbs 이하인데 보조탱크(두 기 지시값)에 aux lbs 이상 남은 채 sec 초 — AUX1 · AUX2 XFER ON(FLM 3.1 CAS)
const FUEL_AUXC = { main: 1800, aux: 100, sec: 30 };
const FUEL_BP_PSI = { 1: 19, 2: 19 }, FUEL_PRES_LOW = 5,   // n F/L PRES — 교범: 연료 공급 라인 압력 5 ± 0.5 psi 미만
      FUEL_XFEED_SEC = 5, FUEL_SUCTION_PSI = 4;
// AUX 탱크(EAFT 외부 보조연료탱크 — EXT AUX1 왼쪽 · EXT AUX2 오른쪽 · 교범 5.24 표 2 · 3). 하부 콘솔 AUX1/AUX2 XFER 로 주 탱크에 보낸다:
//   1기 체적 — 압력식 급유(동체 후방 급유구) 576 lbs · 중력식 급유(상부 점검창) 595 lbs (CDU Fuel Configuration 'E-AUX Refuel')
//   1기 불가용 16 lbs(급유 방식과 무관 — 이송 펌프가 보내지 못한다) → 1기 가용 560 · 579 · 2기 1,120 · 1,158
//   AUTO — 그쪽 주 탱크가 100 lbs 넘게 비면 이송 펌프가 저절로 돌고 거의 차면 멈춘다
//   ON   — AUX 에 연료가 있는 한 주 탱크가 찰 때까지 늘 보낸다   · OFF — 보내지 않는다
const FUEL_AUX_CAP = { PRESS: 576, GRAV: 595 }, FUEL_AUX_UNUSABLE = 16, FUEL_AUX_PPH = 600;
const FUEL_AUX_FILLS = ['PRESS', 'GRAV'];
const FUEL_MAIN_CAP = { L: FUEL_CAP.aft + FUEL_CAP.f5, R: FUEL_CAP.fwd };   // 주 탱크(제 쪽 몫)가 찬 양 — L = AFT + F5 · R = FWD
// 연료 상자 — mainL(AFT + F5) · mainR(FWD) 은 합으로 읽고 쓴다(늘리면 AFT 부터 채우고, 줄이면 AFT 부터 덜어 낸다)
function _fuelMk(o) {
  const f = { ft1: o.ft1, ft2: o.ft2, fwd: o.fwd, aft: o.aft, f5: o.f5, auxL: o.auxL, auxR: o.auxR };
  Object.defineProperty(f, 'mainL', { get() { return this.aft + this.f5; }, set(v) {
    let d = Math.max(0, v) - (this.aft + this.f5);
    if (d >= 0) { const a = Math.min(d, Math.max(0, FUEL_CAP.aft - this.aft)); this.aft += a; this.f5 += d - a; }
    else { d = -d; const a = Math.min(d, this.aft); this.aft -= a; this.f5 = Math.max(0, this.f5 - (d - a)); }
  } });
  Object.defineProperty(f, 'mainR', { get() { return this.fwd; }, set(v) { this.fwd = Math.max(0, v); } });
  return f;
}
const FUEL_FULL = { ft1: FUEL_FT_FULL[1], ft2: FUEL_FT_FULL[2], fwd: FUEL_CAP.fwd, aft: FUEL_CAP.aft, f5: FUEL_CAP.f5 };   // 셀 급유량(AUX 는 급유 방식대로 — _auxFull)
// CDU Fuel Configuration(실기 GTC 화면) — 연료 종류 · E-AUX 탱크 장착 · E-AUX 급유 방식(PRESS 압력식 · GRAV 중력식) · 귀환 연료(Return Fuel) — 이 기기에 남긴다
const FUEL_TYPES = ['JET A-1', 'JET A', 'JP-8', 'JP-5'];
let fuelCfg = { type: 'JET A-1', eaux: true, eauxFill: 'PRESS', ret: 0 };
try { const v = lsJson('fuelCfg', null); if (v) fuelCfg = Object.assign(fuelCfg, v); } catch (e) { _swallow(e); }
if (!FUEL_AUX_FILLS.includes(fuelCfg.eauxFill)) fuelCfg.eauxFill = 'PRESS';
function _fuelCfgSave() { lsSetJson('fuelCfg', fuelCfg); }
// EAFT 1기 체적(급유 방식대로) · 1기 가용
function fuelAuxFill() { return FUEL_AUX_FILLS.includes(fuelCfg.eauxFill) ? fuelCfg.eauxFill : 'PRESS'; }
function fuelAuxCap() { return FUEL_AUX_CAP[fuelAuxFill()]; }
function fuelAuxUsableCap() { return fuelAuxCap() - FUEL_AUX_UNUSABLE; }
const _auxFull = () => (fuelCfg.eaux ? fuelAuxCap() : 0);
let fuel = _fuelMk(Object.assign({}, FUEL_FULL, { auxL: _auxFull(), auxR: _auxFull() }));   // 지시 L 1,233 · R 1,229 · AUX 1,120(압력식) / 1,158(중력식)
let _gwRef = null;   // 흰수리 총중량의 기준 — { w: PERF 무게(글자), fuel: 그때 연료(lb) } (kuhFuelBurnLb)
const auxPump = { 1: false, 2: false };             // 이송 펌프가 돌고 있나(Fuel 화면의 TP 심벌)
// 연료 계통 상태 — 라인 압력(psi) · 교차공급이 선 시간 · 이송 방향(−1 왼쪽으로 · +1 오른쪽으로) · F5 이송 · 불균형 시간
const fuelSys = { p: { 1: 0, 2: 0 }, xfT: { 1: 0, 2: 0 }, xsT: { 1: 0, 2: 0 }, xfer: 0, f5: false, imbT: 0, autoT: 0, imb: false, auxCT: 0, init: false };
let fuelDrawn = { tp: 0, tpTxt: '', tpOn: true, f5: false, f5Show: false, aux: [false, false] };             // Fuel 화면이 마지막으로 그린 이송 화살표(검사용)
let sysFltSec = 0;                                  // FLT — 비행 시간(시뮬 시간)
// 탱크 k 의 지시 연료(가용) — 실제 연료에서 그 자리의 불가용 연료를 뺀다(FT1 61 · FT2 48 · EXT AUX 16 · 주 탱크는 그대로)
function fuelUnusable(k) { return k === 'ft1' ? FUEL_UNUSABLE[1] : k === 'ft2' ? FUEL_UNUSABLE[2] : k === 'auxL' || k === 'auxR' ? FUEL_AUX_UNUSABLE : 0; }
function fuelInd(k) { return Math.max(0, (fuel[k] || 0) - fuelUnusable(k)); }
function fuelLeft()  { return fuelInd('ft1') + fuel.aft + fuel.f5; }
function fuelRight() { return fuelInd('ft2') + fuel.fwd; }
function fuelAux()   { return fuelInd('auxL') + fuelInd('auxR'); }
function fuelTotal() { return fuelLeft() + fuelRight() + fuelAux(); }
// 기내 가용 연료(L + R 지시값)의 합을 정해 양쪽에 반씩 채운다(한쪽이 차면 남는 것은 건너편) —
//   집합 탱크(불가용 연료 + 가용)를 먼저, 왼쪽은 AFT 다음 F5, 오른쪽은 FWD(AUX 는 그대로) · 0 이면 불가용 연료만 남는다
function fuelSetTotal(lbs) {
  const tot = clamp(Number(lbs) || 0, 0, FUEL_MAX), U = FUEL_UNUSABLE, C = FUEL_USABLE_CAP;
  let l = Math.min(C.L, tot / 2); const r = Math.min(C.R, tot - l); l = Math.min(C.L, tot - r);
  const ft1 = Math.min(FUEL_FT_FULL[1], U[1] + l), ft2 = Math.min(FUEL_FT_FULL[2], U[2] + r);
  const restL = U[1] + l - ft1, aft = Math.min(FUEL_CAP.aft, restL);
  fuel = _fuelMk({ ft1, ft2, aft, f5: restL - aft, fwd: U[2] + r - ft2, auxL: fuel.auxL, auxR: fuel.auxR });
  _fuelCduRefresh();
  appHookRun('fuelSetTotal', lbs);   // 48c 팬더 — 탱크도 같은 비율로
}
function fuelAdjust(d) { fuelSetTotal(fuelLeft() + fuelRight() + Number(d || 0)); }
function fuelReset() {
  fuel = _fuelMk(Object.assign({}, FUEL_FULL, { auxL: _auxFull(), auxR: _auxFull() }));
  auxPump[1] = auxPump[2] = false; sysFltSec = 0; _gwRef = null;   // 다시 채우면 총중량도 PERF 무게(이륙중량)로
  Object.assign(fuelSys, { xsT: { 1: 0, 2: 0 }, xfer: 0, f5: false, imbT: 0, autoT: 0, imb: false, auxCT: 0, init: false });
  _fuelCduRefresh();
}
// AUX 이송 펌프 — 스위치(하부 콘솔)와 주 탱크 양으로 돌지 정한다
function fuelAuxPumps() {
  [[1, 'auxL', 'mainL', 'L'], [2, 'auxR', 'mainR', 'R']].forEach(([n, ak, mk, side]) => {
    const mode = _ov(n === 1 ? 'aux1Xfer' : 'aux2Xfer', 'AUTO'), cap = FUEL_MAIN_CAP[side];
    let on;
    if (fuelInd(ak) <= 0 || mode === 'OFF' || !pwrDcNess()) on = false;   // 이송 펌프는 DC N-ESS · 불가용 16 lbs 는 못 보낸다
    else if (mode === 'ON') on = fuel[mk] < cap - 0.5;
    else on = auxPump[n] ? fuel[mk] < cap - 10 : fuel[mk] < cap - 100;   // AUTO — 100 비면 돌고 거의 차면 멈춘다
    auxPump[n] = on;
  });
}
// 주 탱크 셋
function fuelMainSplit() { return { fwd: fuel.fwd, aft: fuel.aft, f5: fuel.f5 }; }
// 바퀴가 땅에 닿아 있나(WOW)
function fuelWow() {
  try { return radarAltFt() < 5; } catch (e) { return true; }
}
// 연료 라인 n 의 압력원 — MSOV(TQS 연료차단 레버) · 제 펌프(BPn) · 교차공급(X-FEED ENGn 이고 건너편 펌프가 돈다)
function fuelLine(n) {
  const o = n === 1 ? 2 : 1;
  const msov = _ov('fuel' + n, 'OPEN') === 'OPEN';
  const dc = pwrDc();                                   // 승압 펌프는 DC 버스 — 전원이 없으면 돌지 않는다
  const own = dc && _ov('bp' + n, 'BP' + n) !== 'OFF' && fuelInd('ft' + n) > 0;            // 집합 탱크에 불가용 연료만 남으면 펌프가 빨아올리지 못한다
  const xf = dc && _ov('xFeed', 'OFF') === 'ENG' + n && _ov('bp' + o, 'BP' + o) !== 'OFF' && fuelInd('ft' + o) > 0;
  return { msov, own, xf, xfOn: xf && fuelSys.xfT[n] >= FUEL_XFEED_SEC };
}
// 라인 압력이 가려는 값 — 차단밸브 닫힘 0 · 교차공급이 서면(5초 뒤) 건너편 펌프 · 제 승압 펌프 · 펌프 없이 엔진이 빨아들이면 4 psi
function _fuelLineTgt(n, P, L = fuelLine(n)) {
  const run = P ? (n === 1 ? P.e1 : P.e2).ng > 0 : false;
  const xfOn = L.xf && fuelSys.xfT[n] >= FUEL_XFEED_SEC;
  return !L.msov ? 0 : xfOn ? FUEL_BP_PSI[n === 1 ? 2 : 1] : L.own ? FUEL_BP_PSI[n] : run ? FUEL_SUCTION_PSI : 0;
}
// 지금 라인 압력 — 첫 박자(sysTick · 250ms) 전에는 가려는 값으로 본다
//   (앱을 연 첫 순간 압력 0 으로 '1 · 2 F/L PRES' 주의가 깜빡 떠 소프트키 12 가 SIM 대신 CAUT ACK 가 되던 일)
function _fuelP(n) {
  if (fuelSys.init) return fuelSys.p[n];
  let P = null; try { P = engParams(); } catch (e) { P = null; }
  return _fuelLineTgt(n, P);
}
function fuelPress(n) { return Math.round(_fuelP(n)); }
function fuelPresLow(n) { return _fuelP(n) < FUEL_PRES_LOW; }
function fuelXfeedOn() { return _ov('xFeed', 'OFF') !== 'OFF'; }
// 엔진 n 이 먹는 집합 탱크 — 제 펌프가 쉬고 교차공급이 서 있으면 건너편
function fuelSrc(n) { const L = fuelLine(n); return L.xfOn ? (n === 1 ? 2 : 1) : n; }
// 승압 펌프 n 출구 압력이 낮은가(Fuel 화면 'PRESS n LOW' — 실기 사진) — 펌프가 꺼졌거나,
// X-FEED 를 ENG n 으로 돌린 지 5초가 지나 그 펌프가 끊기고 건너편 펌프가 ENG n 을 먹일 때
function fuelPumpLow(n) { return !fuelLine(n).own || fuelSys.xsT[n] >= FUEL_XFEED_SEC; }
// 엔진마다 연료 흐름(pph) — 토크를 따라 오른다. IDLE 은 130 · 멎은 엔진 · 먹는 쪽 연료가 다 떨어지면 0
//   흰수리(KUH-1CG)는 실기 HUMS 의 FF1 · FF2 에 맞춘 직선(00-params.js TUNE.kuhHums.ff) — FLY 는 192 + 4.76 × 토크,
//   IDLE 은 135(시동 중에는 NG 가 IDLE 에 닿을 때까지 그만큼까지). S-92 · 다른 기종은 종전 식
const FUEL_IDLE_NG = 62;                            // 03-pfd.js engParams 의 IDLE NG
const KUH_FF = acExact('aw189') ? TUNE.kuhHums.ff : null;
// 흰수리 한 엔진이 FLY 로 그 토크(%)를 낼 때의 연료 흐름(pph) — PERF 의 체공 · 항속(09h perfExt) · 다른 기종은 null
function fuelFlowAtTq(tq) { return KUH_FF ? KUH_FF.a + KUH_FF.b * Math.max(0, tq) : null; }
function _fuelFlowKuh(e, n) {
  let fly = e.tq > 0;
  try { if (!fly && typeof simEngSt !== 'undefined') fly = simEngSt[n] === 'FLY' && e.ng >= FUEL_IDLE_NG; } catch (er) { _swallow(er); }
  return fly ? KUH_FF.a + KUH_FF.b * e.tq : KUH_FF.idle * Math.min(1, e.ng / FUEL_IDLE_NG);
}
function fuelFlow() {
  let P = null;
  try { P = engParams(); } catch (e) { P = null; }
  const one = (e, n) => {
    if (e && Number.isFinite(e.ff)) return e.ff;   // 기록한 연료 흐름(강평 다시 보기 — HUMS)
    if (!e || !(e.ng > 0)) return 0;
    if ((fuelSrc(n) === 1 ? fuelLeft() : fuelRight()) <= 0) return 0;
    if (KUH_FF) return _fuelFlowKuh(e, n);
    return e.tq > 0 ? 180 + 4.5 * e.tq : 130;
  };
  return P ? { f1: one(P.e1, 1), f2: one(P.e2, 2), P } : { f1: 0, f2: 0, P: null };
}
// 흰수리 총중량 — CDU PERF 에 넣은 무게(기본 이륙중량 18,300lb)는 넣은 그때(앱을 연 때 · 연료 RESET)의 연료를 실은 무게다.
//   그 뒤 탄 연료만큼 가벼워진다(넣으면 무거워진다) — 09a-cdu-perf.js 가 걸이 'perfGw' 로 묻는다(호버 토크 · 상승률 · Vy · 자동회전)
function kuhFuelBurnLb() {
  const w = CDU_PERF.perfData.weight, f = fuelTotal();
  if (!_gwRef || _gwRef.w !== w) _gwRef = { w, fuel: f };
  return _gwRef.fuel - f;
}
if (KUH_FF) appHook('perfGw', w => w - kuhFuelBurnLb());
// 라인 압력 · 이송 펌프 · F5 이송 · 불균형 — dtReal(실제 초, 압력이 서는 데) · dt(시뮬 초, 연료가 옮겨 가는 데)
function fuelSysTick(dtReal, dt) {
  let P = null;
  try { P = engParams(); } catch (e) { P = null; }
  [1, 2].forEach(n => {
    const L = fuelLine(n);
    fuelSys.xfT[n] = L.xf ? fuelSys.xfT[n] + dtReal : 0;
    fuelSys.xsT[n] = _ov('xFeed', 'OFF') === 'ENG' + n ? fuelSys.xsT[n] + dtReal : 0;   // X-FEED 를 ENG n 으로 돌린 뒤 지난 시간
    // 교차공급이 서면(5초 뒤) 건너편 펌프가 이 라인을 먹인다 — 라인 압력은 그대로(19 psi)
    const tgt = _fuelLineTgt(n, P, L);
    fuelSys.p[n] = fuelSys.init ? fuelSys.p[n] + (tgt - fuelSys.p[n]) * Math.min(1, dtReal / 0.5) : tgt;
  });
  fuelSys.init = true;
  const wow = fuelWow(), Lq = fuelLeft(), Rq = fuelRight(), inner = Lq + Rq;
  // 이송 펌프(XFER)
  const sel = _ov('xferSel', 'AUTO');
  const hiAft = fuel.aft >= FUEL_CAP.aft * FUEL_HI, hiFwd = fuel.fwd >= FUEL_CAP.fwd * FUEL_HI;
  let dir = 0;
  if (sel === 'LH') dir = -1;
  else if (sel === 'RH') dir = 1;
  else if (sel === 'AUTO' && !wow && inner >= 400 && inner <= 2000) {
    const d = Lq - Rq;
    dir = fuelSys.xfer === 0 ? (Math.abs(d) >= 100 ? (d > 0 ? 1 : -1) : 0) : (Math.abs(d) <= 11 ? 0 : fuelSys.xfer);
  }
  if (!pwrDcNess()) dir = 0;                                     // 이송 펌프는 DC N-ESS
  if (dir === -1 && (hiAft || fuel.fwd <= 0)) dir = 0;          // 받는 쪽이 98% 면(넘침 방지) · 보낼 연료가 없으면 멈춘다
  if (dir === 1 && (hiFwd || fuel.aft <= 0)) dir = 0;
  fuelSys.xfer = dir;
  // F5 이송 — F5 → AFT
  const f5s = _ov('f5Xfer', 'AUTO');
  let f5 = false;
  if (fuel.f5 > 0 && fuel.aft < FUEL_CAP.aft * FUEL_HI && pwrDcNess()) {
    if (f5s === 'ON') f5 = true;
    else if (f5s === 'AUTO') f5 = !wow && (fuelSys.f5 || fuel.aft <= FUEL_CAP.aft * FUEL_F5_AUTO);
  }
  fuelSys.f5 = f5;
  if (dt > 0) {
    if (dir) {
      const from = dir < 0 ? 'fwd' : 'aft', to = dir < 0 ? 'aft' : 'fwd';
      const x = Math.min(fuel[from], FUEL_XFER_PPH * dt / 3600); fuel[from] -= x; fuel[to] += x;
    }
    if (f5) { const x = Math.min(fuel.f5, FUEL_F5_PPH * dt / 3600); fuel.f5 -= x; fuel.aft += x; }
    // FUEL IMBALANCE — 좌우 차가 오래 크거나, AUTO 이송이 15분 지나도 맞추지 못함
    const lim = inner < 1800 ? 150 : 300;
    fuelSys.imbT = Math.abs(Lq - Rq) > lim ? fuelSys.imbT + dt : 0;
    fuelSys.autoT = sel === 'AUTO' && dir ? fuelSys.autoT + dt : 0;
    // AUX-C — 보조탱크 연료가 주 탱크로 넘어오지 않은 채 주 연료가 줄었다(AUX XFER OFF · 이송 펌프 고장 · 전원)
    fuelSys.auxCT = fuelCfg.eaux && inner <= FUEL_AUXC.main && fuelAux() >= FUEL_AUXC.aux ? fuelSys.auxCT + dt : 0;
  }
  fuelSys.imb = fuelSys.imbT >= 30 || fuelSys.autoT >= 900;
}
// n FUEL LOW — 집합 탱크 지시값(가용 — 조종사가 보는 수)이 156 · 163 lbs 아래
function fuelLow(n) { return fuelInd('ft' + n) < FUEL_LOW_LBS[n]; }
// CAS(주의 · 조언) 연료 메시지 — PFD 메시지 시현창(03-pfd.js pfdMsgs)이 쓴다
function fuelCas() {
  const out = [];
  [1, 2].forEach(n => { if (fuelPresLow(n)) out.push({ t: `${n} F/L PRES`, amber: true }); });
  if (fuelSys.imb) out.push({ t: 'FUEL IMBALANCE', amber: true });
  [1, 2].forEach(n => { if (fuelLow(n)) out.push({ t: `${n} FUEL LOW`, amber: true }); });
  if (fuelSys.auxCT >= FUEL_AUXC.sec) out.push({ t: 'AUX-C', amber: true });
  if (fuelXfeedOn()) out.push({ t: 'FUEL XFEED', amber: false });
  return out;
}
let _sysT = 0;
function sysTick() {
  const now = performance.now();
  const dtReal = _sysT ? Math.min(2, (now - _sysT) / 1000) : 0;
  _sysT = now;
  let k = 0;
  try { k = S.running ? (Number(simSpeed) || 1) : 0; } catch (e) { k = 0; }
  const dt = dtReal * k;                             // 시뮬 시간(배속 포함)
  if (dt > 0) {
    sysFltSec += dt;
    const { f1, f2 } = fuelFlow();
    const s1 = fuelSrc(1), s2 = fuelSrc(2);
    // 엔진은 집합 탱크에서 먹는다 — 불가용 연료(FT1 61 · FT2 48)는 남는다
    const burn = (n, pph) => { const k = 'ft' + n, v = fuel[k]; fuel[k] = Math.max(Math.min(v, FUEL_UNUSABLE[n]), v - pph * dt / 3600); };
    burn(s1, f1); burn(s2, f2);
    // 주 탱크 → 집합 탱크(FT1 ← AFT · FT2 ← FWD)
    [['ft1', 'aft', 1], ['ft2', 'fwd', 2]].forEach(([ft, mk, n]) => {
      const x = Math.min(FUEL_FT_FULL[n] - fuel[ft], fuel[mk], FUEL_FEED_PPH * dt / 3600);
      if (x > 0) { fuel[ft] += x; fuel[mk] -= x; }
    });
    // AUX → 주 탱크
    [[1, 'auxL', 'mainL', 'L'], [2, 'auxR', 'mainR', 'R']].forEach(([n, ak, mk, side]) => {
      if (!auxPump[n]) return;
      const x = Math.min(fuelInd(ak), FUEL_MAIN_CAP[side] - fuel[mk], FUEL_AUX_PPH * dt / 3600);   // 불가용 16 lbs 는 EAFT 에 남는다
      if (x > 0) { fuel[ak] -= x; fuel[mk] += x; }
    });
  }
  fuelSysTick(dtReal, dt);
  fuelAuxPumps();
  const w = document.getElementById('sysp-wrap');
  if (w && !w.classList.contains('page-hidden')) sysDraw();
  _fuelCduRefresh();
  _elecCduRefresh();
  _engCduRefresh();
  _statCduRefresh();
  _hocasCduRefresh();
  const ac = document.getElementById('afcsc');
  if (ac) {
    const P = afcsPhase();
    const v = P ? (P.ap1 ? 'AP1 TEST OK · AP2 TEST OK' : P.ap2 ? 'AP1 TEST RUNNING · AP2 TEST OK' : 'AP1 · AP2 TEST RUNNING') : (afcsLast || '');
    if (ac.textContent !== v) ac.textContent = v;
    ac.style.color = P && !P.ap1 ? '#fff' : '#22e022';
  }
}
// 박자는 파일을 다 읽은 뒤에 건다 — sysTick 이 18b-sys-cdu.js 의 _ov · afcsPhase · _statCduRefresh … 를 부르므로,
//   18b 를 받는 사이(느린 망 · CI)에 250ms 가 먼저 지나면 '_ov is not defined' 가 났다
appReady(() => setInterval(sysTick, 250));

// ── 그리기 ──
const SYS_GREEN = '#3ad13a', SYS_LINE = '#22c822', SYS_CYAN = '#2fe0e0', SYS_AMBER = '#ffb000';
function sysEnsure() {
  const wrap = document.getElementById('sysp-wrap');
  if (!wrap) return null;
  let c = wrap.querySelector('canvas');
  if (!c) { c = document.createElement('canvas'); c.id = 'sysp-cvs'; wrap.appendChild(c); }
  const W = wrap.clientWidth, H = wrap.clientHeight, f = canvasFit(c, { w: W, h: H }); if (!f) return null;
  const dpr = f.d; if (c.style.width !== W + 'px' || c.style.height !== H + 'px') { c.style.width = W + 'px'; c.style.height = H + 'px'; }
  return { c, g: c.getContext('2d'), W, H, dpr };
}
function sysDraw() {
  const E = sysEnsure();
  if (!E) return;
  // S-92 — DU 베젤째(EICAS · NAV … · 63d-s92du.js)
  try { if (typeof s92SysDraw === 'function' && s92SysDraw(E)) return; } catch (e) { _swallow(e); }
  // MFD 꺼짐(고장 · 배터리 단독) · PFD 백업(REV) — 36-kuhsys.js
  try { if (typeof mfdSysOverride === 'function' && mfdSysOverride(E)) return; } catch (e) { _swallow(e); }
  _sysPaint(E.g, E.c, E.W, E.H, E.dpr, true);
}
// 같은 계통 화면을 다른 캔버스에 그린다 — SIM 3D 조종석 패널의 MFD(15-heli3d.js) · 고른 화면(page)으로 잠깐 바꿔 그린다
function sysDrawTo(c, page) {
  const p0 = sysPage;
  if (page && SYS_PAGES[page]) sysPage = page;   // Map 은 큰 칸 테두리까지만 그린다(지도는 부른 쪽이 얹는다)
  try { _sysPaint(c.getContext('2d'), c, c.width, c.height, 1, false, true); } finally { sysPage = p0; }   // FULL/HALF 도 SYSTEM 창과 같게
}
function _sysPaint(g, c, W, H, dpr, own, half) {
  const E = { c };
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#000'; g.fillRect(0, 0, E.c.width, E.c.height);
  const k = Math.min(W / SYS_W, H / SYS_H);
  g.setTransform(k * dpr, 0, 0, k * dpr, (W - SYS_W * k) / 2 * dpr, (H - SYS_H * k) / 2 * dpr);
  const F = fuelFlow();
  const mir = sysMirrored();
  if (mir) { g.save(); g.translate(SYS_W - 224, 0); }   // 엔진 띠(0~222)를 오른쪽 끝으로
  _sysLeftStrip(g, F);
  if (mir) { g.restore(); g.translate(SYS_MIR_DX, 0); }   // 위 띠 · 큰 칸(224~996)은 왼쪽으로
  _sysTopBar(g, F);
  if ((own || half) && sysLayout === 'HALF') { _sysPaintHalf(g, F, own); return; }   // 조종석 MFD(sysDrawTo)도 반쪽 둘
  // 큰 칸 — 청록 테두리와 위 가운데 화면 이름
  const name = SYS_PAGES[sysPage] || '';
  g.strokeStyle = SYS_CYAN; g.lineWidth = 4;
  g.strokeRect(224, 32, 772, 594);
  g.font = 'bold 11px Helvetica Neue, Arial, sans-serif';
  const tw = g.measureText(name).width + 12;
  g.fillStyle = '#000'; g.fillRect(605 - tw / 2, 33, tw, 14);
  g.strokeStyle = '#ccc'; g.lineWidth = 1; g.strokeRect(605 - tw / 2 + 0.5, 33.5, tw - 1, 13);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(name, 605, 44);
  // Map 화면 — 큰 칸(청록 테두리 안)에 2D 지도를 얹는다
  const slot = own ? document.getElementById('sysp-map') : null;
  if (slot) {
    const on = sysPage === 'map';
    slot.style.display = on ? 'block' : 'none';
    if (on) {
      const ox = (W - SYS_W * k) / 2, oy = (H - SYS_H * k) / 2;
      const st = { left: ox + sysBigX(227) * k, top: oy + 49 * k, width: 766 * k, height: 574 * k };
      const css = Object.entries(st).map(([a, v]) => `${a}:${v.toFixed(1)}px`).join(';');
      if (slot.dataset.css !== css) {
        slot.dataset.css = css; Object.entries(st).forEach(([a, v]) => { slot.style[a] = v.toFixed(1) + 'px'; });
        try { if (typeof leafMap !== 'undefined') setTimeout(() => leafMap.invalidateSize(), 30); } catch (e) { _swallow(e); }
      }
    }
  }
  // HOIST CAM(24-sar.js) — Video 화면에서 Channel HOIST 면 큰 칸에 호이스트 붐에서 바로 아래를 보는 3D 지도를 얹는다
  if (own) {
    const camOn = sysPage === 'asys_video' && videoCfg.ch === 'HOIST';
    const ox = (W - SYS_W * k) / 2, oy = (H - SYS_H * k) / 2;
    try { if (typeof sarHoistCamSlot === 'function') sarHoistCamSlot(camOn, { left: ox + sysBigX(227) * k, top: oy + 49 * k, width: 766 * k, height: 574 * k }); } catch (e) { _swallow(e); }
  }
  if (sysPage === 'map') {
    // 지도는 #sysp-map(2D 지도)이 그린다 — 2D 지도가 들어와 있지 않으면(조종석: 지도가 제 창에 남는다) 움직이는 지도를 캔버스에(15b-ckpit.js)
    const mw = document.getElementById('map-wrap');
    if (own && !(slot && mw && slot.contains(mw) && slot.style.display !== 'none')) ckMapDraw(g, 227, 49, 766, 574);
  }
  else if (sysPage === 'asys_hocas') _sysHocasPage(g, 404, 32, 412, 594);   // 반쪽 크기 화면 — FULL 에서는 가운데에
  else if (sysPage === 'tcas') _sysTcasPage(g, 224, 32, 772, 594);
  else if (sysPage === 'asys_fuel') _sysFuelPage(g, F);
  else if (sysPage === 'asys_elec') _sysElecPage(g, F);
  else if (sysPage === 'asys_afcs') _sysAfcsPage(g);
  else if (sysPage === 'asys_eng') _sysEnginePage(g, F);
  else if (sysPage === 'asys_status') _sysStatusPage(g, F);
  else if (sysPage === 'asys_video' && videoCfg.ch === 'HOIST') {
    // HOIST CAM — 큰 칸은 24-sar.js 의 지도가 덮는다(다른 캔버스에 그릴 때는 이름만)
    g.fillStyle = '#4a6a7a'; g.textAlign = 'center'; g.font = 'bold 26px Helvetica Neue, Arial, sans-serif';
    g.fillText('HOIST CAM', 610, 300);
    g.font = '14px Helvetica Neue, Arial, sans-serif'; g.fillStyle = '#789';
    g.fillText('호이스트 붐에서 바로 아래를 봅니다 — SYSTEM 창에 영상이 보입니다', 610, 330);
  }
  else if (sysPage === 'asys_video' && videoCfg.ch === 'EO/IR' && typeof eoirVideoDrawTo === 'function' && typeof EO_ON !== 'undefined' && EO_ON) {
    // EO/IR — 전탐석(37-mission.js)이 움직이는 터릿 영상 + 오버레이(실기 Video 화면 배치)
    eoirVideoDrawTo(g, 227, 49, 766, 574);
  }
  else if (sysPage === 'asys_video' && videoCfg.ch === 'RADAR' && typeof rdrDrawTo === 'function' && typeof EO_ON !== 'undefined' && EO_ON) {
    // 탐색레이더(Seaspray 5000E) — 전탐석과 같은 화면 · 같은 상태(37-mission.js) · CDU 노브 · 하부 콘솔 VCCP 로 다룬다
    rdrDrawTo(g, 227, 49, 766, 574);
    try { if (typeof radarDraw === 'function') radarDraw(g, 224, 262, 772, 300); } catch (e) { _swallow(e); }   // CDU 조이스틱 누름(Push:Radar) — 레이더 제어 차림
  }
  else if (sysPage === 'asys_video') {
    g.fillStyle = '#4a6a7a'; g.textAlign = 'center'; g.font = 'bold 26px Helvetica Neue, Arial, sans-serif';
    g.fillText(`VIDEO — ${videoCfg.ch}`, 610, 300);
    g.font = '14px Helvetica Neue, Arial, sans-serif'; g.fillStyle = '#789';
    g.fillText(`${videoCfg.src} · Brightness ${videoCfg.bri}% · Contrast ${videoCfg.con}% · Saturation ${videoCfg.sat}%`, 610, 330);
    g.fillText('영상 입력 없음 — 채널 · 설정은 CDU Aircraft Systems → Video', 610, 354);
    if (videoCfg.ch === 'RADAR') { g.fillText('레이더 제어 — CDU 조이스틱을 누른다(Push:Radar)', 610, 378); try { if (typeof radarDraw === 'function') radarDraw(g, 224, 32, 772, 594); } catch (e) { _swallow(e); } }
  }
  else if (typeof kuhSysDraw === 'function' && kuhSysDraw(g, sysPage, 224, 32, 772, 594)) { /* 36-kuhsys.js */ }
  else if (appHookPipe('sysDraw', false, g, sysPage, 224, 32, 772, 594)) { /* Terrain Proximity · Connext — 09k-cdu-gtc2.js */ }
  else {
    // 그릴 것이 없는 화면 — 지금은 없다(SYS_PAGES 모두 제 그림이 있다 · 검사 '진단 · 코드 묶음'이 sysFallbackPages 로 본다)
    _sysFallback.add(sysPage);
    g.fillStyle = '#4a6a7a'; g.font = 'bold 26px Helvetica Neue, Arial, sans-serif';
    g.fillText(name.toUpperCase(), 610, 310);
    g.font = '14px Helvetica Neue, Arial, sans-serif'; g.fillStyle = '#567';
    g.fillText('이 기종에서는 이 계통 화면이 없습니다', 610, 340);
  }
}
// 칸 테두리 · 위 가운데 이름표
function _sysBoxTag(g, x, y, w, h, name, sel) {
  g.strokeStyle = sel ? SYS_CYAN : '#3a4a56'; g.lineWidth = sel ? 4 : 2;
  g.strokeRect(x, y, w, h);
  g.font = 'bold 11px Helvetica Neue, Arial, sans-serif';
  const tw = g.measureText(name).width + 12, cx = x + w / 2;
  g.fillStyle = '#000'; g.fillRect(cx - tw / 2, y + 1, tw, 14);
  g.strokeStyle = '#ccc'; g.lineWidth = 1; g.strokeRect(cx - tw / 2 + 0.5, y + 1.5, tw - 1, 13);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(name, cx, y + 12);
}
// HALF — 큰 칸을 왼쪽 · 오른쪽 반쪽으로(고른 쪽은 청록 테두리). HOCAS · TCAS 는 반쪽에 맞춰 그리고, 나머지는 큰 칸 그림을 반으로 줄여 넣는다
function _sysPaintHalf(g, F, own = true) {
  if (own) {   // SYSTEM 창 제 캔버스일 때만 — 큰 칸의 지도 · HOIST CAM 자리를 감춘다
    const slot = document.getElementById('sysp-map'); if (slot) slot.style.display = 'none';
    try { if (typeof sarHoistCamSlot === 'function') sarHoistCamSlot(false, null); } catch (e) { _swallow(e); }
  }
  [['L', 224], ['R', 612]].forEach(([sd, x]) => {
    const id = sysHalf[sd], y = 32, w = 384, h = 594;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (id === 'asys_hocas') _sysHocasPage(g, x, y, w, h);
    else if (id === 'tcas') _sysTcasPage(g, x, y, w, h);
    else if (id === 'asys_video' && videoCfg.ch === 'EO/IR' && typeof eoirVideoDrawTo === 'function' && typeof EO_ON !== 'undefined' && EO_ON) eoirVideoDrawTo(g, x + 2, y + 17, w - 4, h - 19);   // EO/IR 영상은 반쪽에도
    else if (id === 'asys_video' && videoCfg.ch === 'RADAR' && typeof rdrDrawTo === 'function' && typeof EO_ON !== 'undefined' && EO_ON) rdrDrawTo(g, x + 2, y + 17, w - 4, h - 19);   // 탐색레이더도 반쪽에
    else if (id === 'map') ckMapDraw(g, x + 2, y + 17, w - 4, h - 19);   // 반쪽에도 움직이는 지도(기수 위 · 15b-ckpit.js — 2D 지도는 FULL 큰 칸에만)
    else if (id === 'asys_video') {
      g.fillStyle = '#4a6a7a'; g.textAlign = 'center'; g.font = 'bold 20px Helvetica Neue, Arial, sans-serif';
      g.fillText((SYS_PAGES[id] || '').toUpperCase(), x + w / 2, y + h / 2 - 8);
      g.font = '12px Helvetica Neue, Arial, sans-serif'; g.fillStyle = '#789'; g.fillText('FULL 에서 보입니다', x + w / 2, y + h / 2 + 16);
    } else {
      const sc = w / 772, oy = y + (h - 594 * sc) / 2, p0 = sysPage;
      g.translate(x - 224 * sc, oy - 32 * sc); g.scale(sc, sc);
      sysPage = id;
      try {
        if (id === 'asys_fuel') _sysFuelPage(g, F); else if (id === 'asys_elec') _sysElecPage(g, F); else if (id === 'asys_afcs') _sysAfcsPage(g);
        else if (id === 'asys_eng') _sysEnginePage(g, F); else if (id === 'asys_status') _sysStatusPage(g, F);
        else if (typeof kuhSysDraw === 'function' && kuhSysDraw(g, id, 224, 32, 772, 594)) { /* 36-kuhsys.js */ }
        else if (appHookPipe('sysDraw', false, g, id, 224, 32, 772, 594)) { /* 09k-cdu-gtc2.js */ }
        else { _sysFallback.add(id); g.fillStyle = '#4a6a7a'; g.textAlign = 'center'; g.font = 'bold 26px Helvetica Neue, Arial, sans-serif'; g.fillText((SYS_PAGES[id] || '').toUpperCase(), 610, 310); }
      } finally { sysPage = p0; }
    }
    g.restore();
    _sysBoxTag(g, x, y, w, h, SYS_PAGES[id] || '', sysSel === sd);
  });
}
// ── HOCAS 화면(KUH-1CG MFD 사진) — 위: Cyclic Stick Position(원 · FWD/Left/Right/Aft · 십자 · 초록 점 = 지금 사이클릭 · 흰 고리 = 트림)
//    그 옆 · 아래: 컬렉티브 막대(레버가 요구하는 토크 · 흰 눈금 호버) · 페달 막대 · 수치(CYC · PED · COL)
//    아래: Co-Pilot · Pilot 표 — Cyclic(MEPCTL · DMS · Warn Reset) · Collective(Cursor X · Y · Enable) · Push to talk(PTT-ICS · PTT-SEL)
function _sysHocasPage(g, x, y, w, h) {
  let ax = { roll: 0, pitch: 0, yaw: 0, trim: null, coll: null };
  try { ax = hocasAxes(); } catch (e) { _swallow(e); }
  const cl = v => clamp(v || 0, -1, 1), dead = typeof HOCAS_DEAD === 'number' ? HOCAS_DEAD : 0.05;
  const colr = v => Math.abs(v) <= dead ? '#00ff88' : '#ffb74d';
  const pct = (v, p, n) => Math.abs(v) <= dead ? '0' : (v > 0 ? p : n) + Math.round(Math.abs(v) * 100);
  const cx = x + w / 2, r = Math.min(w * 0.30, h * 0.20), cy = y + 46 + r;
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '13px Helvetica Neue, Arial, sans-serif';
  g.fillText('Cyclic Stick Position', cx, y + 30);
  g.font = 'bold 11px Helvetica Neue, Arial, sans-serif'; g.fillText('FWD', cx, cy - r - 4); g.fillText('Aft', cx, cy + r + 13);
  g.textAlign = 'right'; g.fillText('Left', cx - r - 6, cy + 4); g.textAlign = 'left'; g.fillText('Right', cx + r + 6, cy + 4);
  g.strokeStyle = '#e8e8e8'; g.lineWidth = 1.5;
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(cx - r, cy); g.lineTo(cx + r, cy); g.moveTo(cx, cy - r); g.lineTo(cx, cy + r); g.stroke();
  [0.2, 0.4].forEach(f => { const d = r * f, l = 7; g.beginPath(); g.moveTo(cx - d, cy - l); g.lineTo(cx - d, cy + l); g.moveTo(cx + d, cy - l); g.lineTo(cx + d, cy + l);
    g.moveTo(cx - l, cy - d); g.lineTo(cx + l, cy - d); g.moveTo(cx - l, cy + d); g.lineTo(cx + l, cy + d); g.stroke(); });
  if (ax.trim) { g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx + cl(ax.trim.roll) * (r - 8), cy - cl(ax.trim.pitch) * (r - 8), 9, 0, Math.PI * 2); g.stroke(); }
  const dev = Math.max(Math.abs(ax.roll), Math.abs(ax.pitch)), px = cx + cl(ax.roll) * (r - 8), py = cy - cl(ax.pitch) * (r - 8);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(px, py, 8, 0, Math.PI * 2); g.fill();
  g.fillStyle = colr(dev); g.beginPath(); g.arc(px, py, 6, 0, Math.PI * 2); g.fill();
  g.font = '12px Helvetica Neue, Arial, sans-serif'; g.textAlign = 'center'; g.fillStyle = colr(dev);
  g.fillText(`CYC ${pct(ax.pitch, 'F', 'A')} · ${pct(ax.roll, 'R', 'L')}`, cx, cy + r + 30);
  // 페달 — 원 아래 가로 막대
  const pw = r * 1.6, pyb = cy + r + 40;
  g.strokeStyle = '#777'; g.lineWidth = 1; g.strokeRect(cx - pw / 2, pyb, pw, 10);
  g.beginPath(); g.moveTo(cx, pyb - 3); g.lineTo(cx, pyb + 13); g.stroke();
  g.fillStyle = colr(ax.yaw); g.fillRect(cx + cl(ax.yaw) * (pw / 2 - 4) - 4, pyb - 2, 8, 14);
  g.fillText(`PED ${pct(ax.yaw, 'R', 'L')}`, cx, pyb + 28);
  // 컬렉티브 — 원 왼쪽 세로 막대(아래 0 · 위 140%)
  if (ax.coll) {
    const kx = x + 18, kh = r * 2, ky = cy - r, f = clamp(ax.coll.frac, 0, 1);
    g.strokeStyle = '#777'; g.strokeRect(kx, ky, 12, kh);
    g.fillStyle = '#8ac6ff'; g.fillRect(kx + 1, ky + kh - 1 - f * (kh - 2), 10, f * (kh - 2));
    if (ax.coll.hov != null) { const hy = ky + kh - clamp(ax.coll.hov, 0, 1) * kh; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(kx - 3, hy); g.lineTo(kx + 15, hy); g.stroke(); }
    g.fillStyle = '#8ac6ff'; g.textAlign = 'left'; g.font = '11px Helvetica Neue, Arial, sans-serif';
    g.fillText(`COL ${Math.round(ax.coll.tq != null ? ax.coll.tq : f * 100)}%`, kx - 4, ky + kh + 16);
  }
  // 아래 표 — Co-Pilot · Pilot
  let ty = pyb + 52;
  g.strokeStyle = '#ddd'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 10, ty); g.lineTo(x + w - 10, ty); g.stroke();
  const colL = x + w * 0.06, colLv = x + w * 0.45, colR = x + w * 0.56, colRv = x + w * 0.95, mid = x + w / 2;
  g.font = 'bold 12px Helvetica Neue, Arial, sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center';
  g.fillText('Co-Pilot', x + w * 0.27, ty - 8); g.fillText('Pilot', x + w * 0.75, ty - 8);
  let ptt = false; try { ptt = typeof kuhTxOn === 'function' && kuhTxOn(); } catch (e) { _swallow(e); }
  const sec = (head, rows) => {
    ty += 20; g.font = '12px Helvetica Neue, Arial, sans-serif'; g.fillStyle = '#ddd'; g.textAlign = 'center'; g.fillText(head, mid, ty);
    const y0 = ty + 4;
    rows.forEach(([nm, cp, pl], i) => {
      ty += 15; g.font = (i === 0 ? 'bold ' : '') + '11px Helvetica Neue, Arial, sans-serif';
      g.textAlign = 'left'; g.fillStyle = '#fff'; g.fillText(nm, colL, ty); g.fillText(nm, colR, ty);
      g.textAlign = 'right'; g.fillStyle = '#3ad13a'; g.fillText(cp, colLv, ty); g.fillText(pl, colRv, ty);
    });
    g.strokeStyle = '#bbb'; g.beginPath(); g.moveTo(mid, y0); g.lineTo(mid, ty + 4); g.stroke();
  };
  const wr = typeof casMepT !== 'undefined' && casMepT && performance.now() - casMepT < 1500;   // 사이클릭 MEP/RST 를 막 눌렀다
  const H = typeof hocasSw !== 'undefined' ? hocasSw : null;   // 36-kuhsys.js — MEP CTL(DOI) · DMS · CURSOR
  const doiNm = H && H.doi ? HOCAS_DOI_NM[H.doi].split(' ')[0] : 'Off', dmsNm = H && H.doi === 'map' ? `${H.dms}${H.exp ? '▸' : ''} ${H.view}` : (H && H.doi ? 'On' : 'Off');
  const cur = H && typeof knobPtr !== 'undefined' && knobPtr.on;
  sec('Cyclic', [['MEPCTL', 'Off', doiNm], ['DMS', 'Off', dmsNm], ['Warn Reset', 'Off', wr ? 'On' : 'Off']]);
  sec('Collective', [['Cursor X', 'Off', cur ? H.cx.toFixed(2) : 'Off'], ['Cursor Y', 'Off', cur ? H.cy.toFixed(2) : 'Off'], ['Cursor Enable', 'Off', cur ? 'On' : 'Off']]);
  sec('Push to talk', [['PTT- ICS(1st)', 'Off', ptt ? 'On' : 'Off'], ['PTT- SEL(2nd)', 'Off', 'Off']]);
}
// ── TCAS 화면 — 기수 위 교통 지도(6NM 고리 · 2NM 점 고리) · 머리글 TCAS : TA/RA · ADS-B · 교통(33-train4.js tcasDrawInset — 모드 · 고도 범위 · 시험 그림 그대로)
function _sysTcasPage(g, x, y, w, h) {
  const cx = x + w / 2, cy = y + h * 0.48, r = Math.min(w, h) * 0.40;
  g.strokeStyle = '#d8dde2'; g.lineWidth = 1.4; g.setLineDash([6, 6]); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillStyle = '#d8dde2'; g.beginPath(); g.arc(cx + Math.cos(a) * r / 3, cy + Math.sin(a) * r / 3, 2, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx, cy - 12); g.lineTo(cx + 9, cy + 9); g.lineTo(cx, cy + 4); g.lineTo(cx - 9, cy + 9); g.closePath(); g.fill();
  const am = typeof tcasActMode === 'function' ? tcasActMode() : 'TA', test = typeof tcasTesting === 'function' && tcasTesting();
  g.font = 'bold 13px Helvetica Neue, Arial, sans-serif'; g.textAlign = 'right'; g.fillStyle = '#fff';
  g.fillText(`TCAS : ${test ? 'TEST' : am === 'STBY' ? 'STBY' : am === 'TA' ? 'TA ONLY' : 'TA/RA'}`, x + w - 10, y + 32);
  if (typeof tcasCfg !== 'undefined' && tcasCfg.adsb) g.fillText('ADS-B : AIRB', x + w - 10, y + 50);
  g.textAlign = 'left'; g.fillStyle = '#00e5ff'; g.fillText('6NM', cx - r * 0.75, cy + r * 0.8);
  if (typeof tcasCfg !== 'undefined') { g.textAlign = 'right'; g.fillStyle = tcasCfg.motion ? '#00e5ff' : '#9aa5b0'; g.fillText(`Motion: ${tcasCfg.motion ? Math.round(tcasCfg.vect / 60 * 10) / 10 + 'MIN' : 'Off'}`, x + w - 10, y + h - 12); }
  const tg = (typeof tcasTargets === 'function') ? tcasTargets().filter(t => t.r <= 6.5 && (typeof tcasShow !== 'function' || tcasShow(t))) : [];
  if (tg.length || test) { try { g.save(); tcasDrawInset(g, cx, cy, r); g.restore(); } catch (e) { _swallow(e); } }
  else { g.textAlign = 'left'; g.fillStyle = '#9aa5b0'; g.font = 'bold 13px Helvetica Neue, Arial, sans-serif'; g.fillText(am === 'STBY' ? 'TCAS STBY' : 'NO TRAFFIC', x + 10, y + h - 12); }
}
const _f = (sz, b = true) => `${b ? 'bold ' : ''}${sz}px Helvetica Neue, Arial, sans-serif`;
// 둥근 테두리 칸 + 위 가운데 제목(테두리를 비우고)
function _sysBox(g, x, y, w, h, title, unit) {
  g.strokeStyle = '#5a6672'; g.lineWidth = 1.2;
  const r = 6;
  g.font = _f(12);
  const t = title + (unit ? ' ' : '');
  const tw = g.measureText(t).width + (unit ? (g.font = _f(8), g.measureText(unit).width) : 0) + 8;
  g.beginPath();
  g.moveTo(x + w / 2 + tw / 2, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.lineTo(x + w / 2 - tw / 2, y);
  g.stroke();
  g.fillStyle = '#e8edf2'; g.textAlign = 'left';
  g.font = _f(12); const t1 = g.measureText(t).width;
  const sx = x + w / 2 - (tw - 8) / 2;
  g.fillText(t, sx, y + 4);
  if (unit) { g.font = _f(8); g.fillText(unit, sx + t1, y + 4); }
}
// 막대 둘(위에 이름·값) — lo/hi 범위, 빨강·노랑 선(비율), 녹색 채움
// cols — 막대마다 띠('g' · 'y' · 'r' — 흰수리 교범 띠 · 36f-kuhlim.js) · 없으면 녹색. 노랑 · 빨강이면 숫자도 그 색
const SYS_BAND_COL = { g: SYS_GREEN, y: SYS_AMBER, r: '#ff3030' };
function _sysBars(g, x, y, w, h, lbls, vals, frac, lines, cols) {
  const n = vals.length, colW = w / n;
  vals.forEach((v, i) => {
    const cx = x + colW * (i + 0.5), b = (cols && cols[i]) || 'g';
    g.fillStyle = '#fff'; g.textAlign = 'center';
    g.font = _f(8); g.fillText(lbls[i], cx, y + 10);
    let fs = 15; g.font = _f(fs);
    while (fs > 9 && g.measureText(v).width > colW - 3) { fs -= 1; g.font = _f(fs); }   // 네 자리(HYD P)는 칸에 맞춰 줄인다
    g.fillStyle = b === 'g' ? '#fff' : SYS_BAND_COL[b];
    g.fillText(v, cx, y + 26);
    const bw = Math.min(14, colW * 0.42), by = y + 34, bh = h - 40, bx = cx - bw / 2;
    glassBar(g, bx, by, bw, bh, clamp(frac[i], 0, 1), { edge: ['#ddd', 1.2], col: SYS_BAND_COL[b], pad: 1.5, lw: 2, lines, empty: true });   // 02b-gauges.js
  });
}
// 흰수리 교범 눈금 · 선 · 띠(36f-kuhlim.js kuhEisScale · kuhEisBand) — on[i] 가 거짓(엔진 · 로터가 서 있음)이면 색을 넣지 않는다
function _sysKuh(p, vals, P, on) {
  if (!KUH_HUMS || typeof kuhEisScale !== 'function') return null;
  const sc = kuhEisScale(p, P); if (!sc) return null;
  return { frac: vals.map(v => v / sc.max), lines: sc.lines.map(([v, c]) => [v / sc.max, c]), cols: vals.map((v, i) => (on[i] ? kuhEisBand(p, v, P) : 'g')) };
}
// SYSTEM 창(SYSTEM 탭 · Cockpit Mode 의 SYSTEM MFD)이 지금 화면에 있나 — 없으면 PFD 가 대체 모드 EIS 로 그린다(03-pfd.js)
let _sysShownT = 0, _sysShownV = true;
function sysScreenShown() {
  const now = performance.now();
  if (now - _sysShownT < 250) return _sysShownV;
  _sysShownT = now;
  let v = false;
  try { const w = document.getElementById('sysp-wrap'); v = !!(w && w.isConnected && w.clientWidth > 40 && w.clientHeight > 40 && w.getClientRects().length); } catch (e) { _swallow(e); }
  try { if (!v && typeof ckpitWanted === 'function' && ckpitWanted()) v = true; } catch (e) { _swallow(e); }
  return (_sysShownV = v);
}
function _sysLeftStrip(g, F) {
  const D = eisData(F), P = D.P, rot = D.rot;
  const r0 = v => String(Math.round(v));
  // TGT · NG
  _sysBox(g, 5, 20, 103, 152, 'TGT', '°C');
  // 흰수리는 교범 눈금 · 선 · 띠(_sysKuh) — 그 밖의 기종은 종전 그림
  const on = [P.e1.ng > 50, P.e2.ng > 50], rotOn = [rot, rot];
  const kb = (p, vals, onA, frac, lines) => _sysKuh(p, vals, P, onA) || { frac, lines, cols: null };
  const kT = kb('tgt', [P.e1.tgt, P.e2.tgt], on, [P.e1.tgt / 1000, P.e2.tgt / 1000], [[0.78, '#ff3030'], [0.66, '#ffcc00']]);
  _sysBars(g, 9, 24, 95, 145, ['TGT1', 'TGT2'], [r0(P.e1.tgt), r0(P.e2.tgt)], kT.frac, kT.lines, kT.cols);
  _sysBox(g, 114, 20, 104, 152, 'NG', '%');
  const kN = kb('ng', [P.e1.ng, P.e2.ng], on, [P.e1.ng / 110, P.e2.ng / 110], [[0.70, '#ff3030'], [0.66, '#ffcc00']]);
  _sysBars(g, 118, 24, 96, 145, ['NG1', 'NG2'], [P.e1.ng.toFixed(1), P.e2.ng.toFixed(1)], kN.frac, kN.lines, kN.cols);
  // 시동 중 — NG 막대 바깥쪽에 세로로 START(1번 왼쪽 · 2번 오른쪽)
  try { if (engStarting(1)) drawStartVert(g, 125, 70, 16, 13); if (engStarting(2)) drawStartVert(g, 207, 70, 16, 13); } catch (e) { _swallow(e); }
  // OEI — 살아 있는 엔진의 NG 막대 바깥쪽에 정격 남은 시간(그 범위의 출력을 쓸 때만 줄어든다)
  try { if (typeof simOeiInfo === 'function') { const o = simOeiInfo(); if (o) drawOeiVert(g, o.live === 1 ? 125 : 207, 60, 18, 11); } } catch (e) { _swallow(e); }
  // EOT · EOP · MGB
  const eot = D.eot, eop = D.eop;
  _sysBox(g, 5, 188, 68, 152, 'EOT', '°C');
  const kEt = kb('eot', eot, on, eot.map(v => v / 160), [[0.66, '#ff3030'], [0.56, '#ffcc00'], [0.12, '#ff3030']]);
  _sysBars(g, 7, 192, 64, 145, ['T1', 'T2'], eot.map(r0), kEt.frac, kEt.lines, kEt.cols);
  _sysBox(g, 78, 188, 68, 152, 'EOP', 'PSID');
  const kEp = kb('eop', eop, on, eop.map(v => v / 140), [[0.82, '#ff3030'], [0.60, '#ffcc00'], [0.22, '#ffcc00'], [0.10, '#ff3030']]);
  _sysBars(g, 80, 192, 64, 145, ['P1', 'P2'], eop.map(r0), kEp.frac, kEp.lines, kEp.cols);
  const mgb = D.mgb;
  _sysBox(g, 151, 188, 67, 152, 'MGB', '');
  // MGB — 온도 · 압력은 눈금이 달라 막대마다 따로(흰수리: T 빨강 >128 · P 빨강 <6)
  const kMt = _sysKuh('mgbT', [mgb[0]], P, [rot]), kMp = _sysKuh('mgbP', [mgb[1]], P, [rot]);
  if (kMt && kMp) {
    _sysBars(g, 153, 192, 31.5, 145, ['T'], [r0(mgb[0])], kMt.frac, kMt.lines, kMt.cols);
    _sysBars(g, 184.5, 192, 31.5, 145, ['P'], [r0(mgb[1])], kMp.frac, kMp.lines, kMp.cols);
  } else _sysBars(g, 153, 192, 63, 145, ['T', 'P'], mgb.map(r0), [mgb[0] / 140, mgb[1] / 80], [[0.80, '#ff3030'], [0.24, '#ffcc00']]);
  // Fuel F · Fuel P · HYD P
  const ff = D.ff, fp = D.fp, hyd = D.hyd;
  _sysBox(g, 5, 356, 72, 152, 'Fuel F', 'PPH');
  _sysBars(g, 7, 360, 68, 145, ['F1', 'F2'], ff.map(r0), ff.map(v => v / 800), []);
  _sysBox(g, 81, 356, 70, 152, 'Fuel P', 'PSI');
  _sysBars(g, 83, 360, 66, 145, ['P1', 'P2'], fp.map(r0), fp.map(v => v / 40), [[0.86, '#ff3030'], [0.58, '#ffcc00'], [0.10, '#ff3030']]);
  _sysBox(g, 155, 356, 63, 152, 'HYD P', 'PSI');
  const kH = kb('hyd', hyd, rotOn, hyd.map(v => v / 4000), [[0.82, '#ff3030'], [0.73, '#ffcc00'], [0.25, '#ffcc00'], [0.12, '#ff3030']]);
  _sysBars(g, 156, 360, 61, 145, ['P1', 'P2'], hyd.map(r0), kH.frac, kH.lines, kH.cols);
  // Fuel QTY
  _sysBox(g, 8, 524, 102, 98, 'Fuel QTY', 'LBS');
  g.fillStyle = '#fff'; g.textAlign = 'center';
  g.font = _f(9); g.fillText('L', 33, 548); g.fillText('R', 90, 548);
  g.font = _f(14); g.fillText(r0(fuelLeft()), 33, 564); g.fillText(r0(fuelRight()), 90, 564);
  g.textAlign = 'left'; g.font = _f(11); g.fillText('Aux', 28, 594); g.fillText('Total', 28, 613);
  g.textAlign = 'right'; g.font = _f(13); g.fillText(r0(fuelAux()), 96, 594); g.fillText(r0(fuelTotal()), 96, 613);
  // Battery · ACCP
  // 배터리 — 전기 계통(elecState)과 같은 값(충전 + · 방전 −)
  const bat = D.bat;
  _sysBox(g, 118, 524, 100, 50, 'Battery', '');
  g.textAlign = 'left'; g.font = _f(11); g.fillStyle = '#fff'; g.fillText('Amps', 126, 545); g.fillText('Volts', 126, 563);
  g.textAlign = 'right'; g.font = _f(13); g.fillText(String(bat.a), 210, 545); g.fillText(String(bat.v), 210, 563);
  _sysBox(g, 118, 588, 100, 34, 'ACCP', '');
  g.textAlign = 'left'; g.font = _f(11); g.fillText('PSI', 126, 612);
  g.textAlign = 'right'; g.font = _f(13); g.fillText(String(D.accp), 210, 612);
}
function _sysTopBar(g, F) {
  const ff = F.f1 + F.f2;
  const hm = h => `${Math.floor(h)}+${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
  const end = ff > 0 ? hm(Math.max(0, fuelTotal() - (fuelCfg.ret || 0)) / ff) : '_+__';   // 귀환 연료(Return Fuel)는 빼고
  const s = Math.floor(sysFltSec), flt = `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  let dn = S.alt;
  try { if (typeof simDensityAltFt === 'function') dn = simDensityAltFt(); } catch (e) { _swallow(e); }
  const item = (x, lbl, val, unit, col) => {
    g.textAlign = 'left'; g.font = _f(12); g.fillStyle = '#fff'; g.fillText(lbl, x, 22);
    let cx = x + g.measureText(lbl).width + 2;
    g.font = _f(15); g.fillStyle = col || '#fff'; g.fillText(val, cx, 22);
    cx += g.measureText(val).width + 1;
    if (unit) { g.font = _f(9); g.fillText(unit, cx, 22); }
  };
  item(226, 'FOD', '_+__', '', '#ff40ff');
  item(318, 'END', end, '');
  item(410, 'VSR', '____', 'FPM', '#ff40ff');
  item(505, 'FLT', flt, '');
  item(605, 'DNALT', String(Math.round(dn)), 'FT');
  item(715, 'CCG', '____', 'FT/NM', '#ff40ff');
  { const t = vnavTodSec(); item(818, 'TOD', vnavTodTxt(t), '', t == null ? '#ff40ff' : '#fff'); }   // VNAV Time to TOD — 모르면 자홍 빈칸
  item(892, 'MSA', '____', 'FT', '#ff40ff');
}
// 경고 칸 — 평소 흰 테두리, 걸리면 호박색으로 채운다
// (켜지면 실기 사진의 주의 노랑)
const SYS_CAUT = '#f2e64b';
function _sysAnn(g, x, y, w, h, l1, l2, on) {
  g.fillStyle = on ? SYS_CAUT : '#000'; g.fillRect(x, y, w, h);
  g.strokeStyle = on ? SYS_CAUT : '#cfcfcf'; g.lineWidth = 2; g.strokeRect(x, y, w, h);
  g.fillStyle = on ? '#000' : '#e8e8e8'; g.textAlign = 'center';
  g.font = _f(11);
  if (l2) { g.fillText(l1, x + w / 2, y + h / 2 - 2); g.fillText(l2, x + w / 2, y + h / 2 + 12); }
  else g.fillText(l1, x + w / 2, y + h / 2 + 4);
}
function _sysTank(g, x, y, w, h, frac) {
  g.fillStyle = '#000'; g.fillRect(x, y, w, h);
  const f = clamp(frac, 0, 1);
  g.fillStyle = SYS_GREEN; g.fillRect(x + 2, y + h - (h - 4) * f - 2, w - 4, (h - 4) * f);
  g.strokeStyle = '#e8e8e8'; g.lineWidth = 2.5; g.strokeRect(x, y, w, h);
}
function _sysEngine(g, cx, cy, n, pph) {
  // 엔진 그림(위가 좁은 통 + 배기) — 사진의 회색 외곽
  g.save(); g.translate(cx, cy);
  g.fillStyle = '#2a2d30'; g.strokeStyle = '#d8d8d8'; g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-6, -64); g.lineTo(6, -64); g.lineTo(10, -52); g.lineTo(26, -42); g.lineTo(28, -10); g.lineTo(22, 6);
  g.lineTo(26, 30); g.lineTo(18, 50); g.lineTo(22, 64); g.lineTo(-22, 64); g.lineTo(-18, 50); g.lineTo(-26, 30);
  g.lineTo(-22, 6); g.lineTo(-28, -10); g.lineTo(-26, -42); g.lineTo(-10, -52); g.closePath();
  g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.textAlign = 'center';
  g.font = _f(12); g.fillText(`ENG ${n}`, 0, -30);
  g.font = _f(14); g.fillText(String(Math.round(pph)), 0, -10);
  g.font = _f(11); g.fillText('PPH', 0, 6);
  g.restore();
}
function _sysFuelPage(g, F) {
  const L = fuelLeft(), R = fuelRight(), T = fuelTotal(), M = fuelMainSplit();
  const r0 = v => String(Math.round(v));
  const ln = (pts, on = true, w = 3) => {
    g.strokeStyle = on ? SYS_LINE : '#555'; g.lineWidth = w; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => g.lineTo(p[0], p[1])); g.stroke();
  };
  const big = (x, y, l1, l2) => {
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = _f(19); g.fillText(l1, x, y); g.fillText(l2, x, y + 22);
  };
  big(488, 92, 'Left', `${r0(L)} LBS`); big(592, 92, 'Total', `${r0(T)} LBS`);
  big(698, 92, 'Right', `${r0(R)} LBS`); big(815, 90, 'AUX', `${r0(fuelAux())} LBS`);
  const tankLbl = (x, y, a, b) => {
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = _f(13); g.fillText(a, x, y);
    g.font = _f(14); const w1 = g.measureText(b).width; g.fillText(b, x - 8, y + 20);
    g.font = _f(9); g.textAlign = 'left'; g.fillText('LBS', x - 8 + w1 / 2 + 1, y + 20);
  };
  const run1 = !fuelPresLow(1), run2 = !fuelPresLow(2);   // 라인에 압력이 서 있으면 녹색
  // 배관 — 엔진 1 · 2 와 APU
  ln([[312, 200], [312, 297], [361, 297]], run1); ln([[417, 297], [435, 297]], run1); ln([[491, 297], [528, 297]], run1);
  ln([[892, 200], [892, 297], [845, 297]], run2); ln([[787, 297], [770, 297]], run2); ln([[713, 297], [677, 297]], run2);
  ln([[870, 297], [870, 312], [905, 312], [905, 516]], run2);
  // AUX 이송 배관 — 실기 사진처럼 TP1 · TP2 두 펌프가 갈래로 모여 나간다(AUX1 → AFT · AUX2 → F5).
  // TP1 · TP2 는 이송할 때만 보인다 — AUTO 에서 주 탱크가 차 있으면 펌프가 쉬어 심벌도 없다.
  // (AUTO 가 이송을 시작했거나 스위치 ON 이면 녹색 펌프 · 녹색 배관)
  const auxAv = n => auxPump[n] || (_ov(n === 1 ? 'aux1Xfer' : 'aux2Xfer', 'AUTO') === 'ON' && pwrDcNess());
  if (fuelCfg.eaux) {                                                      // E-AUX 탱크를 달았을 때만(CDU Fuel Configuration)
    ln([[424, 356], [424, 343], [466, 343], [466, 356]], auxAv(1)); ln([[445, 343], [445, 322], [496, 322], [496, 415], [507, 415]], auxAv(1));
    ln([[739, 356], [739, 343], [782, 343], [782, 356]], auxAv(2)); ln([[760, 343], [760, 322], [705, 322], [705, 465], [648, 465]], auxAv(2));
  }
  ln([[466, 498], [556, 498]]);                                             // 급유구 → F5
  g.strokeStyle = SYS_LINE; g.lineWidth = 3;
  g.beginPath(); g.moveTo(312, 215); g.lineTo(320, 215); g.stroke();     // 압력 탭
  g.beginPath(); g.moveTo(892, 215); g.lineTo(884, 215); g.stroke();
  g.fillStyle = '#fff'; g.font = _f(14); g.textAlign = 'left';
  g.fillText(`${fuelPress(1)}`, 336, 222); g.font = _f(9); g.fillText('PSI', 354, 222);
  g.font = _f(14); g.fillText(`${fuelPress(2)}`, 915, 220); g.font = _f(9); g.fillText('PSI', 933, 220);
  // 탱크
  _sysTank(g, 507, 146, 191, 64, M.fwd / FUEL_CAP.fwd);
  _sysTank(g, 507, 218, 67, 162, fuelInd('ft1') / (FUEL_FT_FULL[1] - FUEL_UNUSABLE[1]));   // 집합 탱크 — 지시(가용)대로 · 0 이면 빈 그림
  _sysTank(g, 628, 212, 68, 163, fuelInd('ft2') / (FUEL_FT_FULL[2] - FUEL_UNUSABLE[2]));
  _sysTank(g, 507, 383, 191, 65, M.aft / FUEL_CAP.aft);
  _sysTank(g, 556, 450, 92, 62, M.f5 / FUEL_CAP.f5);
  tankLbl(466, 172, 'FWD', r0(M.fwd)); tankLbl(462, 236, 'FT 1', r0(fuelInd('ft1')));
  tankLbl(745, 236, 'FT 2', r0(fuelInd('ft2'))); tankLbl(464, 416, 'AFT', r0(M.aft)); tankLbl(520, 468, 'F5', r0(M.f5));
  // 펌프·밸브
  const pump = (x, y, r, txt, txt2, on) => {
    g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = on ? SYS_LINE : '#888'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = _f(txt2 ? 10 : 11);
    if (txt2) { g.fillText(txt, x, y - 1); g.fillText(txt2, x, y + 11); } else g.fillText(txt, x, y + 4);
  };
  // 하부 콘솔 FUEL 패널(19-lower.js)
  // X-FEED — 두 승압 펌프 출구를 잇는 교차공급 점선(---)
  // (실기 사진 — ENG 1 연료 라인부터 ENG 2 라인까지, PRESS · FLTR 칸 바로 위를 가로지르는 흰 점선)
  if (fuelXfeedOn()) {
    g.save(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.setLineDash([9, 6]);
    g.beginPath(); g.moveTo(312, 272); g.lineTo(892, 272); g.stroke(); g.restore();
  }
  // BP1 · BP2 — 돌면 'BP'(녹 테), 서 있으면 'LOW'(호박색)
  const bp = (x, n) => {
    const on = fuelLine(n).own;
    g.fillStyle = '#000'; g.beginPath(); g.arc(x, 297, 14, 0, Math.PI * 2); g.fill();
    g.strokeStyle = on ? SYS_LINE : SYS_AMBER; g.lineWidth = 3; g.stroke();
    g.fillStyle = on ? '#fff' : SYS_AMBER; g.textAlign = 'center'; g.font = _f(on ? 11 : 9); g.fillText(on ? 'BP' : 'LOW', x, 301);
  };
  bp(542, 1); bp(663, 2);
  // 흰 테 화살표(속이 빈) — 실기 사진의 이송 방향 표시
  const arrow = pts => {
    g.save(); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.lineJoin = 'miter';
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => g.lineTo(p[0], p[1])); g.closePath(); g.stroke(); g.restore();
  };
  // TP — 주 탱크 이송 펌프(XFER LH · RH · AUTO). 실기처럼 늘 녹 테 —
  // 이송 중이면 받는 쪽 BP 를 가리키는 화살표(BP1 ◁ TP · TP ▷ BP2), 쉬고 있으면 아래에 스위치 자리(AUTO · LH · RH).
  // XFER OFF · DC N-ESS 없음이면 회색 테 · OFF
  const dir = fuelSys.xfer, xsel = _ov('xferSel', 'AUTO'), tpOn = xsel !== 'OFF' && pwrDcNess();
  const tpTxt = dir ? '' : (tpOn ? xsel : 'OFF');
  pump(602, 300, 21, 'TP', tpTxt, tpOn);
  if (dir < 0) arrow([[558, 299], [571, 290], [571, 295], [581, 295], [581, 303], [571, 303], [571, 308]]);
  if (dir > 0) arrow([[646, 299], [633, 290], [633, 295], [623, 295], [623, 303], [633, 303], [633, 308]]);
  // F5 → AFT 이송 펌프 — F5 오른쪽 아래. 이송할 때만 보인다(AUTO 에서 AFT 가 차 있으면 없다 · ON 이면 녹 테)
  // 돌면 AFT 로 올라가는 화살표
  const f5Show = fuelSys.f5 || (_ov('f5Xfer', 'AUTO') === 'ON' && pwrDcNess());
  ln([[648, 497], [662, 497]], fuelSys.f5);
  if (f5Show) pump(676, 497, 14, 'TP', '', true);
  if (fuelSys.f5) arrow([[676, 436], [667, 448], [673, 448], [673, 483], [679, 483], [679, 448], [685, 448]]);
  fuelDrawn = { tp: dir, tpTxt, tpOn, f5: fuelSys.f5, f5Show, aux: [auxAv(1), auxAv(2)] };
  // EXT AUX1 · AUX2 — 채움 + 탱크마다 TP1 · TP2(실기 사진)
  if (fuelCfg.eaux) {
    _sysTank(g, 400, 330, 90, 63, fuelInd('auxL') / fuelAuxUsableCap());
    _sysTank(g, 714, 330, 92, 63, fuelInd('auxR') / fuelAuxUsableCap());
    if (auxAv(1)) { pump(424, 371, 15, 'TP1', '', true); pump(466, 371, 15, 'TP2', '', true); }
    if (auxAv(2)) { pump(739, 371, 15, 'TP1', '', true); pump(782, 371, 15, 'TP2', '', true); }
    tankLbl(355, 352, 'EXT AUX1', r0(fuelInd('auxL'))); tankLbl(856, 352, 'EXT AUX2', r0(fuelInd('auxR')));
  }
  // 경고 칸
  _sysAnn(g, 284, 231, 60, 37, 'MFSOV 1', 'CLOSE', !fuelLine(1).msov);     // TQS 연료차단 레버 CLOSE
  _sysAnn(g, 863, 230, 60, 37, 'MFSOV 2', 'CLOSE', !fuelLine(2).msov);
  _sysAnn(g, 361, 278, 56, 38, 'PRESS 1', 'LOW', fuelPumpLow(1));   // 승압 펌프 1 출구 압력(교차공급 ENG1 5초 뒤에도)
  _sysAnn(g, 435, 278, 56, 38, 'FLTR 1', 'CLOG', false);
  _sysAnn(g, 713, 277, 57, 38, 'FLTR 2', 'CLOG', false);
  _sysAnn(g, 787, 277, 58, 38, 'PRESS 2', 'LOW', fuelPumpLow(2));
  _sysAnn(g, 517, 330, 52, 33, 'FUEL 1', 'LOW', fuelLow(1));
  _sysAnn(g, 637, 330, 52, 33, 'FUEL 2', 'LOW', fuelLow(2));
  _sysAnn(g, 263, 562, 116, 19, 'FUEL IMBALANCE', '', fuelSys.imb);
  // 엔진 · APU · 급유구
  _sysEngine(g, 312, 132, 1, F.f1);
  _sysEngine(g, 892, 130, 2, F.f2);
  g.save(); g.translate(910, 536);
  g.fillStyle = '#2a2d30'; g.strokeStyle = '#d8d8d8'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(-28, -20); g.lineTo(28, -20); g.lineTo(24, 4); g.lineTo(12, 14); g.lineTo(12, 34); g.lineTo(-12, 34);
  g.lineTo(-12, 14); g.lineTo(-24, 4); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = _f(13); g.fillText('APU', 0, 2); g.restore();
  g.fillStyle = '#000'; g.beginPath(); g.arc(451, 498, 15, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#e8e8e8'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#fff'; g.textAlign = 'right'; g.font = _f(12); g.fillText('Refuel Port', 428, 503);
}
