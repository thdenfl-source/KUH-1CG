// 14-simmode.js 에서 나눴다 — 시야 둘러보기 · 화면 조종간 · GYRO(기울여 조종)
// ── 시야 둘러보기(눈 돌리기) ──
// 정해 둔 버튼(기본 B0)을 누르고 있는 동안에는 4방향 햇이 트림 대신 '시선' 이
// 된다 — 좌우·위아래로 고개를 돌려 바깥을 훑어볼 수 있다. 버튼을 놓으면 시선이
// 정면으로 부드럽게 돌아온다. 시선은 기체 자세 위에 얹힌다(오른쪽 뱅크에서
// 오른쪽을 보면 땅 쪽을 보게 된다 — 05-gps.js 의 카메라가 그렇게 합친다).
const LOOK_YAW_RATE   = 90;     // 햇을 누르고 있을 때 좌우로 도는 빠르기(°/s)
const LOOK_PIT_RATE   = 60;     // 위아래로 도는 빠르기(°/s)
const LOOK_YAW_MAX    = 150;    // 어깨 너머까지(°)
const LOOK_PIT_UP     = 60;     // 올려다볼 수 있는 한계(°)
const LOOK_PIT_DN     = 70;     // 내려다볼 수 있는 한계(°)
const LOOK_RETURN_TAU = 0.35;   // 놓았을 때 정면으로 돌아오는 시간(s)
let simLook = { yaw: 0, pitch: 0 };   // yaw: 오른쪽 + · pitch: 위 +
let simLookHeld = false;              // 둘러보기 버튼을 누르고 있는가
let simLookDir = null;                // 지금 누르고 있는 햇 방향(F·A·L·R)
let _simLookT = 0;
function simLookReset() { simLook = { yaw: 0, pitch: 0 }; simLookDir = null; _simLookT = 0; }
function simLookHold(on) {
  simLookHeld = !!on;
  if (!simLookHeld) simLookDir = null;
}
// 카메라를 놓을 때마다 부른다(실시간 dt — 일시정지 중에도 둘러볼 수 있게).
// dt 를 주면 그만큼만 진행한다(검사에서 시간을 정확히 밀어 볼 때).
function simLookStep(dtGiven) {
  const now = performance.now();
  const dt = (dtGiven != null) ? dtGiven
           : (_simLookT ? Math.min(0.25, (now - _simLookT) / 1000) : 0);
  _simLookT = now;
  if (!(dt > 0)) return simLook;
  if (simLookHeld) {
    if (simLookDir === 'R') simLook.yaw += LOOK_YAW_RATE * dt;
    else if (simLookDir === 'L') simLook.yaw -= LOOK_YAW_RATE * dt;
    else if (simLookDir === 'F') simLook.pitch += LOOK_PIT_RATE * dt;   // 햇 ▲ = 올려다본다
    else if (simLookDir === 'A') simLook.pitch -= LOOK_PIT_RATE * dt;
    else if (simLookDir === 'B') simLook.yaw += (simLook.yaw < 0 ? -1 : 1) * LOOK_YAW_RATE * 1.5 * dt;   // 뒤 — 돌던 쪽 어깨 너머로(화면 시야 버튼)
    simLook.yaw = clamp(simLook.yaw, -LOOK_YAW_MAX, LOOK_YAW_MAX);
    simLook.pitch = clamp(simLook.pitch, -LOOK_PIT_DN, LOOK_PIT_UP);
  } else {
    const k = Math.min(1, dt / LOOK_RETURN_TAU);
    simLook.yaw -= simLook.yaw * k;
    simLook.pitch -= simLook.pitch * k;
    if (Math.abs(simLook.yaw) < 0.05) simLook.yaw = 0;
    if (Math.abs(simLook.pitch) < 0.05) simLook.pitch = 0;
  }
  return simLook;
}

function simModeAxes() {
  const ax = r => { try { return joyAxVal(r); } catch (e) { return 0; } };
  const o = { roll: ax('roll'), pitch: ax('pitch'), yaw: ax('yaw'), coll: ax('coll') };
  // 화면 조종간(3D 단독) — 쥐고 있는 동안은 그 값을 쓴다(실물 조종간과 함께 쓸 수 있다)
  const vsa = vStickActive(), ga = gyroActive();
  if (vsa && vStick.yaw) o.yaw = vStick.yaw;
  if ((vsa || ga) && (vStick.roll || vStick.pitch)) { const c = vStickCyclic(); o.roll = c.roll; o.pitch = c.pitch; }
  // 절차 훈련판(Flightsimulator · 00-edition.js CYCLIC_LOCK) — 사이클릭의 피치 · 롤은 듣지 않는다(조이스틱 · 화면 STICK · GYRO 모두).
  // 자세는 비퍼 트림(4방향 햇)과 AFCS 로 — 트림 · 컬렉티브 · 페달은 종합판과 같다
  if (typeof CYCLIC_LOCK !== 'undefined' && CYCLIC_LOCK) { o.roll = 0; o.pitch = 0; }
  return o;
}

// ── 화면 조종간(3D 단독 · SIM) ──
// 조이스틱이 없어도 3D 단독 화면 오른쪽 아래(R CHIN 창 자리)에서 손으로 몬다.
//   왼쪽  : 위아래 — 컬렉티브(놓아도 그 자리 · 아래 0% … 위 140%)
//   가운데: 좌우 — 페달(놓으면 가운데로)
//   오른쪽: 원형 — 사이클릭, 16방향(22.5° 칸)으로 맞춰 민 거리만큼(놓으면 가운데로 — 트림이 자세를 지킨다)
// 'STICK' 버튼으로 켜고 끈다. 켜면 R CHIN 창은 닫힌다.
// 화면 사이클릭의 가동범위 — 끝까지 밀면 피치 ±10° · 롤 ±20°(트림 자세 위에 더해진다).
// 피치는 가운데 감도를 반으로(끝으로 갈수록 붙어 끝에서 10°) — 손가락으로 자세를 잘게 맞추게.
const VSTICK_PITCH_DEG = 10, VSTICK_ROLL_DEG = 20, VSTICK_PITCH_CENTER = 0.5;
// 감도 · 데드존 — ⚙ 설정의 STICK 감도(appSet.stickK) · 데드존(appSet.stickDead), 없으면 TUNE.vstick(00-params.js)
function vStickTune() {
  const a = (typeof appSet !== 'undefined') ? appSet : {}, T = TUNE.vstick;
  return { k: Number.isFinite(a.stickK) ? a.stickK : T.pitchK, rk: Number.isFinite(a.stickK) ? a.stickK : T.rollK, dead: Number.isFinite(a.stickDead) ? a.stickDead : T.dead };
}
function vStickCyclic() {
  const V = vStickTune(), dz = x => Math.abs(x) <= V.dead ? 0 : Math.sign(x) * (Math.abs(x) - V.dead) / (1 - V.dead);
  const p = dz(vStick.pitch), ap = Math.abs(p), r = dz(vStick.roll);
  const pc = Math.sign(p) * ap * (VSTICK_PITCH_CENTER + (1 - VSTICK_PITCH_CENTER) * ap);   // 기울기: 가운데 0.5 → 끝 1.5(끝값 1)
  const cl = x => clamp(x, -1, 1);
  return { roll: cl(r * V.rk * VSTICK_ROLL_DEG / SIM_BANK_MAX), pitch: cl(pc * V.k * VSTICK_PITCH_DEG / SIM_PITCH_MAX) };
}
let vStickOn = false;
const vStick = { coll: 0, yaw: 0, roll: 0, pitch: 0 };
// SIM 3D 단독(Cockpit Mode)에서 쓴다
function vStickAvail() { return simModeOn && cockpitModeOn(); }   // 조종 — Cockpit Mode 에서만(기종 FCP 와 상관없이 — 팬더도)
function vStickActive() { return vStickOn && vStickAvail(); }
// 고정익(CN-235) — 조종간 이름을 YOKE · RUDDER · THROTTLE 로
const _vsFw = () => acFixedWing();
function _vStickBox() {
  const d3 = document.getElementById('map3d');
  if (!d3) return null;
  let box = document.getElementById('vstick');
  if (box) return box;
  box = document.createElement('div'); box.id = 'vstick';
  box.innerHTML =
    '<div class="vs-left"><div class="vs-track vs-ped" data-k="yaw"><div class="vs-knob"></div><span class="vs-lbl">' + (_vsFw() ? 'RUDDER' : 'PEDAL') + '</span></div>' +
    // 시야 조이스틱 — 사이클릭처럼 둥근 판: 끌어 간 쪽으로 고개를 돌린다(가장자리 좌우 = 어깨 너머 150° · 위아래 = 올려다보기/내려다보기).
    // 놓으면 정면으로 돌아온다 · 가운데를 톡 누르면 바로 정면
    '<div class="vs-look" data-look="1"><div class="vs-ring"></div><div class="vs-knob"></div><span class="vs-lbl">VIEW</span></div></div>' +
    '<div class="vs-cyc" data-k="cyc"><div class="vs-ring"></div><div class="vs-knob"></div><span class="vs-lbl">' + (_vsFw() ? 'YOKE' : 'CYCLIC') + '</span></div>';
  d3.appendChild(box);
  // 컬렉티브는 왼손 — 화면 왼쪽 아래 끝(L CHIN 창의 왼쪽 가장자리)에 따로 둔다
  const cb = document.createElement('div'); cb.id = 'vstick-coll'; cb.className = 'vstick-pane';
  // 고정익(CN-235)은 컬렉티브 대신 스로틀(파워 레버 · 42-cn235.js 가 vStick.coll 을 cn.pl 로)
  const _fw = acFixedWing();
  cb.innerHTML = `<div class="vs-track vs-coll" data-k="coll" title="${_fw ? 'THROTTLE(파워 레버)' : 'COLLECTIVE'}"><div class="vs-knob"></div><span class="vs-lbl">${_fw ? 'THROTTLE' : 'COLL'}</span></div>`;
  // (CHIN 창 줄은 #map3d 바깥 형제라, 그 위에 보이도록 #map3d 의 부모에 붙인다)
  (d3.parentElement || d3).appendChild(cb);
  [...box.querySelectorAll('[data-k]'), ...cb.querySelectorAll('[data-k]')].forEach(el => {
    const k = el.dataset.k;
    const set = ev => {
      const r = el.getBoundingClientRect();
      if (k === 'coll') vStick.coll = clamp((r.bottom - ev.clientY) / r.height, 0, 1);
      else if (k === 'yaw') vStick.yaw = clamp(((ev.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      else {
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = Math.min(r.width, r.height) / 2;
        const dx = ev.clientX - cx, dy = ev.clientY - cy;
        const m = Math.min(1, Math.hypot(dx, dy) / R);
        const step = Math.PI / 8;                                       // 16방향
        const ang = Math.round(Math.atan2(-dy, dx) / step) * step;      // 위 = 앞으로 밀기
        vStick.roll = m < 0.05 ? 0 : +(m * Math.cos(ang)).toFixed(4);
        vStick.pitch = m < 0.05 ? 0 : +(m * Math.sin(ang)).toFixed(4);
      }
      vStickRender();
    };
    el.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); try { el.setPointerCapture(ev.pointerId); } catch (e) { _swallow(e); } el.classList.add('held'); set(ev); });
    el.addEventListener('pointermove', ev => { if (el.classList.contains('held')) { ev.preventDefault(); set(ev); } });
    const end = () => {
      el.classList.remove('held');
      if (k === 'yaw') vStick.yaw = 0;                                  // 페달·사이클릭은 놓으면 가운데로
      if (k === 'cyc') { vStick.roll = 0; vStick.pitch = 0; }
      vStickRender();
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  });
  // 시야 판 — 햇 둘러보기(simLook)와 같은 시선을 손가락 자리로 바로 잡는다
  const lk = box.querySelector('.vs-look');
  if (lk) {
    const knob = lk.querySelector('.vs-knob');
    const place = (fx, fy) => { if (knob) { knob.style.left = `calc(${(50 + fx * 50).toFixed(1)}% - 11px)`; knob.style.top = `calc(${(50 - fy * 50).toFixed(1)}% - 11px)`; } };
    const set = ev => {
      const r = lk.getBoundingClientRect(), R = Math.min(r.width, r.height) / 2;
      let fx = (ev.clientX - (r.left + r.width / 2)) / R, fy = -(ev.clientY - (r.top + r.height / 2)) / R;
      const m = Math.hypot(fx, fy); if (m > 1) { fx /= m; fy /= m; }
      simLookHold(true); simLookDir = null;
      simLook.yaw = Math.abs(fx) < 0.06 ? 0 : fx * LOOK_YAW_MAX;
      simLook.pitch = Math.abs(fy) < 0.06 ? 0 : (fy > 0 ? fy * LOOK_PIT_UP : fy * LOOK_PIT_DN);
      place(fx, fy);
    };
    lk.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); try { lk.setPointerCapture(ev.pointerId); } catch (e) { _swallow(e); } lk.classList.add('held'); set(ev); });
    lk.addEventListener('pointermove', ev => { if (lk.classList.contains('held')) { ev.preventDefault(); set(ev); } });
    const up = () => { if (!lk.classList.contains('held')) return; lk.classList.remove('held'); simLookHold(false); place(0, 0); };
    lk.addEventListener('pointerup', up); lk.addEventListener('pointercancel', up);
    place(0, 0);
  }
  return box;
}
function vStickRender() {
  const box = document.getElementById('vstick'); if (!box) return;
  const q = s => document.querySelector('#vstick ' + s + ', #vstick-coll ' + s);
  const kc = q('.vs-coll .vs-knob'), kp = q('.vs-ped .vs-knob'), ky = q('.vs-cyc .vs-knob');
  if (kc) kc.style.bottom = `calc(${(vStick.coll * 100).toFixed(1)}% - 9px)`;
  if (kp) kp.style.left = `calc(${((vStick.yaw + 1) * 50).toFixed(1)}% - 9px)`;
  if (ky) { ky.style.left = `calc(${(50 + vStick.roll * 50).toFixed(1)}% - 14px)`; ky.style.top = `calc(${(50 - vStick.pitch * 50).toFixed(1)}% - 14px)`; }
  const l = q('.vs-coll .vs-lbl'); if (l) l.textContent = acFixedWing() ? `THR ${Math.round(vStick.coll * 100)}%` : `COLL ${Math.round(vStick.coll * SIM_LEVER_TOP)}%`;
}
function syncVStick() {
  const avail = vStickAvail(), want = vStickOn && avail;
  try { syncGyro(); } catch (e) { _swallow(e); }
  const b = document.getElementById('vstick-btn');
  if (b) { b.textContent = vStickOn ? 'Control ON' : 'Control OFF'; b.classList.toggle('on', want); b.classList.toggle('dim', !avail); }   // (종전 STICK)
  const box = want ? _vStickBox() : document.getElementById('vstick');
  if (box) box.classList.toggle('show', want);
  { const cb = document.getElementById('vstick-coll'), d3 = document.getElementById('map3d');
    if (cb && d3 && d3.parentElement && cb.parentElement !== d3.parentElement) d3.parentElement.appendChild(cb);   // 3D 창이 옮겨 가면 따라간다
    if (cb) cb.classList.toggle('show', want); }
  { const d3 = document.getElementById('map3d'); if (d3) d3.classList.toggle('vstick-on', want); }   // 3D 버튼 줄이 조종간 위에서 끝나게
  if (want) {
    vStickRender();
  }
}
// ── GYRO — 태블릿·휴대폰을 기울여 16방향 사이클릭을 몬다(3D 단독 · SIM) ──
// GYRO ON 으로 센서를 켜고(아이폰·아이패드는 이때 허락을 묻는다), GYRO ALIGN 을 누른 그때의 기울기를 가운데로
// 잡아 그때부터 몬다. 기기를 GYRO_FULL_DEG 기울이면 끝(화면 사이클릭과 같은 피치 ±10° · 롤 ±20°, 16방향 맞춤).
// 화면 사이클릭을 손으로 쥐고 있는 동안은 손이 앞선다. 화면 방향(가로·세로)이 바뀌면 다시 ALIGN 해야 한다.
const GYRO_FULL_DEG = 25, GYRO_DEAD_DEG = 1.5;
let gyroOn = false, gyroAligned = false, _gyroZero = null, _gyroLast = null, _gyroBound = false;
function gyroActive() { return gyroOn && gyroAligned && vStickAvail(); }
// 화면이 기기 본래 방향에서 돌아간 각(0 · 90 · 180 · 270). 아이패드·아이폰은 screen.orientation.angle 이 가로에서도
// 0 으로 나올 때가 있어(가로로 쥐고 숙이면 롤로, 기울이면 피치로 엇갈렸다) iOS 의 window.orientation 을 먼저 본다.
// (가로가 본래 방향인 안드로이드 태블릿·PC 는 가로에서 0 이 맞다 — 센서 축도 그 방향을 따른다)
function _gyroAngle() {
  try { if (typeof window.orientation === 'number' && Number.isFinite(window.orientation)) return (window.orientation + 360) % 360; } catch (e) { _swallow(e); }
  try { if (screen.orientation && Number.isFinite(screen.orientation.angle)) return screen.orientation.angle; } catch (e) { _swallow(e); }
  return 0;
}
// 기기 기울기 → 화면 기준(앞으로 숙임 + · 오른쪽 내림 +)
function _gyroTilt(ev, ang) {
  const b = ev.beta || 0, g = ev.gamma || 0;
  if (ang === 90) return { fwd: g, right: b };
  if (ang === 270) return { fwd: -g, right: -b };
  if (ang === 180) return { fwd: b, right: -g };
  return { fwd: -b, right: g };                       // 세로(0°): 위쪽을 앞으로 숙이면 beta 가 준다
}
function gyroFeed(ev) {
  if (!ev || ev.beta == null) return;
  const ang = _gyroAngle();
  _gyroLast = { tilt: _gyroTilt(ev, ang), ang };
  if (!gyroActive() || !_gyroZero) return;
  if (_gyroZero.ang !== ang) {                         // 화면을 돌렸다 — 가운데가 어긋난다
    gyroAligned = false; syncGyro();
    uiToast('화면 방향이 바뀌었습니다 — GYRO ALIGN 을 다시 누르십시오', 'err', 2500);
    return;
  }
  const cyc = document.querySelector('#vstick .vs-cyc');
  if (cyc && cyc.classList.contains('held')) return;   // 손이 쥐고 있으면 손이 앞선다
  const d = v => Math.abs(v) < GYRO_DEAD_DEG ? 0 : (v - Math.sign(v) * GYRO_DEAD_DEG) / (GYRO_FULL_DEG - GYRO_DEAD_DEG);
  const x = d(_gyroLast.tilt.right - _gyroZero.tilt.right), y = d(_gyroLast.tilt.fwd - _gyroZero.tilt.fwd);
  const m = Math.min(1, Math.hypot(x, y));
  if (m < 0.02) { vStick.roll = 0; vStick.pitch = 0; }
  else {
    const step = Math.PI / 8, a = Math.round(Math.atan2(y, x) / step) * step;   // 16방향
    vStick.roll = +(m * Math.cos(a)).toFixed(4); vStick.pitch = +(m * Math.sin(a)).toFixed(4);
  }
  vStickRender();
}
function syncGyro() {
  const avail = vStickAvail();
  const b = document.getElementById('gyro-btn'), al = document.getElementById('gyro-align-btn');
  if (b) { b.textContent = gyroOn ? 'GYRO ON' : 'GYRO OFF'; b.classList.toggle('on', gyroOn && avail); b.classList.toggle('dim', !avail); }
  if (al) { al.style.display = gyroOn ? '' : 'none'; al.classList.toggle('on', gyroActive()); al.textContent = gyroAligned ? 'GYRO ALIGN ✓' : 'GYRO ALIGN'; }
}
async function toggleGyro() {
  if (!vStickAvail()) {
    uiToast('GYRO 는 SIM 모드의 Cockpit Mode 화면에서 씁니다', '', 2500);
    return;
  }
  if (gyroOn) { gyroOn = false; gyroAligned = false; _gyroZero = null; vStick.roll = vStick.pitch = 0; vStickRender(); syncGyro(); return; }
  if (typeof DeviceOrientationEvent === 'undefined') {
    uiToast('이 기기에는 기울기(GYRO) 센서가 없습니다', 'err', 2500);
    return;
  }
  // 아이폰·아이패드(Safari·Chrome)는 누른 그 순간에 허락을 받아야 한다
  try {
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      const r = await DeviceOrientationEvent.requestPermission();
      // ('prompt' 는 거절이 아니다 — 크롬은 묻지 않고 그대로 준다. 'denied' 만 막는다)
      if (r === 'denied') { uiToast('기울기 센서 사용을 허락하지 않았습니다 — 브라우저 설정에서 동작·방향 접근을 허용하십시오', 'err', 3000); return; }
    }
  } catch (e) { _swallow(e); }
  if (!_gyroBound) { window.addEventListener('deviceorientation', gyroFeed); _gyroBound = true; }
  gyroOn = true; gyroAligned = false; _gyroZero = null;
  syncGyro();
  uiToast('기기를 편하게 잡은 자세에서 GYRO ALIGN 을 누르면 그때부터 기울기로 조종합니다', '', 3000);
}
function gyroAlign() {
  if (!gyroOn) return;
  if (!_gyroLast) { uiToast('기울기 센서 값이 아직 없습니다 — 기기를 조금 움직인 뒤 다시 누르십시오', 'err', 2500); return; }
  _gyroZero = { tilt: { ..._gyroLast.tilt }, ang: _gyroLast.ang };
  gyroAligned = true; vStick.roll = vStick.pitch = 0; vStickRender();
  syncGyro();
}
function toggleVStick() {
  if (!vStickAvail()) {
    uiToast('화면 조종간은 Cockpit Mode 화면에서 씁니다', '', 2500);
    return;
  }
  vStickOn = !vStickOn;
  // 켤 때 컬렉티브는 지금 토크 자리에서 시작한다(튀지 않게)
  if (vStickOn) { vStick.coll = clamp((S.tq || 0) / SIM_LEVER_TOP, 0, 1); vStick.yaw = vStick.roll = vStick.pitch = 0; }
  syncVStick();
}

function updateSimModeBtn() {
  const b = document.getElementById('sim-mode-btn');   // FCP 버튼은 없앴다(PFD 소프트키 SIM) — 있으면만
  if (b) b.classList.toggle('on', simModeOn);
  try { pfdSkRender(); } catch (e) { _swallow(e); }
  // 3D 창·지도 창 오른쪽 버튼 묶음 맨 아래의 SIM 버튼도 함께
  document.querySelectorAll('.sim-side-btn').forEach(x => {
    x.classList.toggle('on', simModeOn); x.textContent = simModeOn ? 'SIM ON' : 'SIM OFF';
  });
}

// SIM 버튼 — 묻지 않고 바로 켜고 끈다. 땅에서 시작할지 공중에서 이어 갈지는 지금 자리로
// 정한다(simNearGround): 지면 가까이(AGL 50ft 아래)면 땅에서, 아니면 날던 그대로.
// (비행계획의 출발지로 옮기면 지면에 세워 두므로 거기서 켜면 땅에서 시작한다)
const SIM_GND_START_FT = 50;
function simNearGround() { simTerrainFt(); return S.alt - simFloorFt() < SIM_GND_START_FT; }
// Cockpit Mode 에서는 SIM 이 늘 켜져 있다 — 들어갈 때 저절로 켜고(07a-panels cockpitStart) 단추로 끄지 않는다(사용자 요청)
function simModeBtnPress() {
  if (window._cockpitOn && simModeOn) { try { uiToast('Cockpit Mode — SIM 은 늘 켜져 있습니다(끄려면 ✥ 분할로 나온 뒤)', '', 2500); } catch (e) { _swallow(e); } return; }
  toggleSimMode(!simModeOn);
}
