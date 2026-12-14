'use strict';
// ══════════════════════════════════════════════════════
// 33-train4.js — 훈련 보강 4
//   계기 고장(속도계 · 고도계 · 승강계 고착 · AHRS · 나침반 오차) · 브라운아웃/화이트아웃 · 교통(TCAS 연습) ·
//   METAR 로 환경 맞추기 · 설정 한곳(⚙) · 도구 메뉴(🧰) · 인터넷 중계 · QR(설정 옮기기 · 기기 분리)
// ══════════════════════════════════════════════════════

// ── ① 계기 고장(교관 · IOS) — 그리는 동안만 값을 바꿔 보인다(비행 모델은 그대로) ──
//   asi · alt · vsi — 고장 난 순간의 값에 굳는다(피토 · 정압 막힘) / ahrs — 자세가 그 자리에 굳고 ATT FAIL
//   hdg — 나침반(기수)이 n° 어긋난다
const instFail = { asi: null, alt: null, vsi: null, ahrs: null, hdg: 0 };
//   걸이 'instFailAny' · 'instView' — 흰수리 ADC · AHRS 센서 고장(36l-kuhsys5.js — 그리는 PFD 쪽 센서 값 · 어긋남)
function instFailAny() { return instFail.asi !== null || instFail.alt !== null || instFail.vsi !== null || !!instFail.ahrs || !!instFail.hdg || appHookPipe('instFailAny', false); }
// 계기에 보일 값(S 를 건드리지 않는다) — 새로 짜는 계기는 이것을 읽는다
function instView() {
  const v = { spd: S.spd, alt: S.alt, vs: S.vs, pit: S.pit, bnk: S.bnk, hdg: S.hdg };
  if (instFail.asi !== null) v.spd = instFail.asi;
  if (instFail.alt !== null) v.alt = instFail.alt;
  if (instFail.vsi !== null) v.vs = instFail.vsi;
  if (instFail.ahrs) { v.pit = instFail.ahrs.pit; v.bnk = instFail.ahrs.bnk; }
  if (instFail.hdg) v.hdg = normA(S.hdg + instFail.hdg);
  return appHookPipe('instView', v);
}
// 그리는 동안 S 를 바꿔 두고 되돌리는 함수를 돌려준다 — 옛 계기 그림(drawPFD · b206Draw …)이 S 를 직접 읽어서.
//   · 겹쳐 불려도(그림 안에서 다른 그림) 한 번만 바꾼다(나침반 오차가 두 번 더해지지 않게)
//   · 되돌릴 때는 바꾼 칸만 — 그림이 그 사이 칸을 고쳐 썼으면(있어서는 안 된다) 진짜 값으로 되돌리고 진단 기록에 남긴다
let _instDepth = 0;
function instFailApply() {
  if (_instDepth > 0 || !instFailAny()) { _instDepth++; return () => { _instDepth--; }; }
  const v = instView(), keep = {}, put = {};
  for (const k of Object.keys(v)) if (v[k] !== S[k]) { keep[k] = S[k]; put[k] = v[k]; S[k] = v[k]; }
  _instDepth = 1;
  return () => {
    _instDepth = 0;
    for (const k of Object.keys(keep)) {
      if (S[k] !== put[k]) _swallow(new Error(`계기 고장 표시 중 S.${k} 가 바뀜(되돌림)`));
      S[k] = keep[k];
    }
  };
}
(function wrapDraw() {
  const wrap = (name, after) => {
    const f = window[name]; if (typeof f !== 'function' || f._instWrapped) return;
    const g = function (...a) { const r = instFailApply(); try { return f.apply(this, a); } finally { r(); if (after) try { after.apply(this, a); } catch (e) { _swallow(e); } } };
    g._instWrapped = true; window[name] = g;
  };
  // PFD — AHRS 고장이면 ATT FAIL(빨강)
  wrap('drawPFD', () => {
    if (!instFail.ahrs || typeof ctx === 'undefined' || !cvs || acB206()) return;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.font = `bold ${Math.max(14, cvs.width * 0.04)}px Arial`; ctx.textAlign = 'center'; ctx.fillStyle = '#ff3030';
    ctx.fillText('ATT FAIL', cvs.width * 0.36, cvs.height * 0.18); ctx.restore();
  });
  wrap('b206Draw'); wrap('b206OverlayDraw');
})();

// ── 설정(⚙) — 이 기기 'appSet' ──
const appSet = { callsign: 'Coastguard zero one', atcVoice: true, readback: true, rate: 1.05, mission: 'patrol', voice: '', stickK: 1, stickDead: 0 };   // voice — 관제 목소리 이름('' 이면 자동)   // mission — Watchman 교신의 임무(patrol · medevac · sar)
try { Object.assign(appSet, lsJson('appSet', {})); } catch (e) { _swallow(e); }
function appSetSave() { lsSetJson('appSet', appSet); }

// ── ② 로터 하강풍 — 브라운아웃 · 화이트아웃 · 바다 물보라 · 요구조자를 밀어낸다 ──
//   하강풍 세기(0~1, 바로 아래 수면 · 지면) = 높이 × 출력 × 속도 × 기종:
//     높이 — 로터 지름(D)의 1배 아래면 가득 · 3배 위면 없다(흰수리 D 14.6m · 팬더 11.9 · Bell 206 10.2 · R22 7.7)
//     출력 — 토크 20% 아래면 없다 · 70% 면 가득 / 속도 — 10kt 아래 가득 · 30kt 넘으면 흩어진다(전이 양력)
//     기종 — 원판 하중(무게)만큼: 흰수리 1 · 팬더 0.9 · Bell 206 0.55 · R22 0.35 · 고정익(CN-235)은 없다
//   ENV 지면이 모래 · 눈이면 먼지 · 눈이 일어 시야를 가리고(브라운아웃 · 화이트아웃), 바다 위면 물보라(바다 상태가 높을수록 짙다)
//   요구조자(24-sar.js) — 하강풍이 바깥으로 흐르는 곳(기체에서 0.5D ~ 2D)의 익수자는 바깥으로 밀려난다(최대 0.8kt) — 바로 아래는 밀지 않는다
const DW_AC = { aw189: [14.6, 1], as565: [11.94, 0.9], ka32: [15.9, 1.25], s92: [17.17, 1.3], b206: [10.16, 0.55], r22: [7.67, 0.35], md500: [8.05, 0.4] };
function downwashAc() {
  if (acFixedWing()) return null;
  const k = typeof AC_TYPE !== 'undefined' ? AC_TYPE : 'aw189';
  return DW_AC[k] || (acIs('b206') ? DW_AC.b206 : DW_AC.aw189);
}
function downwashK() {
  const ac = downwashAc(); if (!ac) return 0;
  let agl = 1000; try { agl = radarAltFt(); } catch (e) { _swallow(e); }
  let tq = 0; try { tq = tqShown(); } catch (e) { _swallow(e); }
  let gnd = false; try { gnd = typeof sndOnGround === 'function' && sndOnGround(); } catch (e) { _swallow(e); }
  if (gnd && tq < 45) return 0;                                          // 땅에 앉아 출력을 줄였으면 없다
  const Dft = ac[0] * 3.281, cl = v => clamp(v, 0, 1);
  const hk = cl((3 * Dft - agl) / (2 * Dft)), tk = cl((tq - 20) / 50), sk = cl((30 - Math.abs(S.spd || 0)) / 20);
  return hk * tk * sk * ac[1];
}
// 바로 아래가 바다인가(29-env.js 지형 높이 · 모르면 앞의 값)
let _dwSea = false;
function downwashOverSea() { try { { const w = _envSeaAt(S.lat, S.lon); if (w !== null) _dwSea = w; } } catch (e) { _swallow(e); } return _dwSea; }
let envDustOp = 0, _dustWarn = false, envDustKind = 'sand';
function envDustStep() {
  const host = document.getElementById('map3d'); if (!host) return;
  let el = host.querySelector('.env-dust');
  if (!el) { el = document.createElement('div'); el.className = 'env-dust'; host.appendChild(el); }
  const sf = (typeof env !== 'undefined') ? env.surface : 'normal';
  const dw = downwashK();
  // 화면을 덮는 것은 조종석(1인칭) 시야에서만 — 밖에서 기체를 보는 시점(지도 · 외부 카메라)에서는 덮지 않는다
  const inside = typeof heli3dShown !== 'function' || !heli3dShown();
  let tgt = 0;
  // 17 바람이 세면 물보라 · 먼지를 바람 아래로 쓸어 간다 — 10kt 까지 그대로 · 35kt 면 0.35 배
  const wk = clamp((35 - ((typeof windSpd === 'number' && windSpd) || 0)) / 25, 0.35, 1);
  if (dw > 0 && inside) {
    if (downwashOverSea()) { envDustKind = 'spray'; const sea = (typeof env !== 'undefined' && +env.sea) || 0; tgt = Math.min(0.92, dw * (0.55 + 0.07 * sea)); }
    else if (sf === 'sand' || sf === 'snow') { envDustKind = sf; tgt = dw * (sf === 'snow' ? 0.95 : 0.9); }
  }
  tgt *= wk;
  envDustOp += (tgt - envDustOp) * 0.12;
  { const ck = 'env-dust ' + envDustKind; if (el.className !== ck) el.className = ck; }   // 같은 값은 다시 쓰지 않는다(바뀜 감시 · 📱 기기 분리)
  el.style.opacity = envDustOp.toFixed(2);
  if (envDustOp > 0.7 && !_dustWarn) { _dustWarn = true; try { fdrNote(envDustKind === 'snow' ? '화이트아웃' : envDustKind === 'spray' ? `물보라(하강풍) — 시야 저하(시정 약 ${envDustVisM()}m)` : '브라운아웃', 'warn'); } catch (e) { _swallow(e); } }
  if (envDustOp < 0.2) _dustWarn = false;
}
// 물보라 · 먼지 속 시정(m) — 덮개가 짙을수록 짧다(0.9 면 약 20m · 없으면 Infinity) · 비행 기록 · 검사가 본다
function envDustVisM() { return envDustOp < 0.05 ? Infinity : Math.max(15, Math.round(2000 * Math.pow(1 - envDustOp, 2))); }
// 요구조자를 밀어내는 속도(kt · 방향 = 기체에서 요구조자 쪽) — 24-sar.js 가 부른다
function downwashPushAt(lat, lon) {
  const ac = downwashAc(), dw = downwashK(); if (!ac || !(dw > 0)) return { kt: 0, dir: 0 };
  const n = (lat - S.lat) * M_PER_DEG, e = (lon - S.lon) * mPerDegLon(S.lat), r = Math.hypot(n, e), D = ac[0];
  if (r < 0.5 * D || r > 2 * D) return { kt: 0, dir: 0 };
  const rk = r < D ? (r - 0.5 * D) / (0.5 * D) : (2 * D - r) / D;        // 0.5D 에서 오르기 시작 · 1D 에서 가장 세고 · 2D 에서 사라진다
  return { kt: 0.8 * dw * rk, dir: (Math.atan2(e, n) * R2D + 360) % 360 };
}
setInterval(() => { try { envDustStep(); } catch (e) { _swallow(e); } }, 100);

// ── ③ 교통(TCAS 연습) — ENV 교통량(0 · 1 · 3 · 5) 만큼 둘레에 다른 항공기를 띄운다 ──
//   셋에 하나는 내 기체 쪽으로 다가온다. TA(6NM · ±1,200ft 안에서 다가오면) "Traffic, traffic" ·
//   RA(흰수리 · 3NM · ±600ft · 25초 안) "Climb, climb" / "Descend, descend" · 풀리면 "Clear of conflict"
//   PFD 오른쪽 아래 TCAS 창 · 지도 · 3D 화면(밤에는 불빛)에 보인다
const traffic = [];
let _tfcT = 0, _tfcSeq = 0;
const _tNE = (la1, lo1, la2, lo2) => ({ n: (la2 - la1) * 60, e: (lo2 - lo1) * 60 * Math.cos(la1 * D2R) });   // NM
//   기종 — 흰수리 · Bell 206 을 번갈아(3D 화면에는 실제 모형 — 15-heli3d.js TFC3D_LAYER)
//   비행 — 셋에 하나(1 · 4 …번째)는 가까운 공항(15NM 안)에서 장주비행(왼쪽 장주 · 1,000ft AGL · 접지 후 이륙),
//          나머지는 항로비행(곧게 · 교통 연습용으로 셋에 하나는 내 쪽으로)
const TFC_SPD = { kuh: [125, 140], b206: [100, 110] }, TFC_PAT_SPD = { kuh: 90, b206: 80 };
const _TT = TUNE.tfc;   // 00-params.js — 장주 옆 · 연장 · 이륙 뒤(NM) · 고도(ft AGL) · 선회율(°/s) · 승강 한계(fpm)
const TFC_PAT = { off: _TT.patOff, ext: _TT.patExt, up: _TT.patUp, alt: _TT.patAlt, turn: _TT.patTurn, vsMax: _TT.patVs };
const TFC_LEG = ['upwind', 'crosswind', 'downwind', 'base', 'final', 'touch and go'];
function _tfcBrg(la1, lo1, la2, lo2) { const v = _tNE(la1, lo1, la2, lo2); return (Math.atan2(v.e, v.n) * R2D + 360) % 360; }
// 가까운 활주로(15NM 안) — { ap, r }
function _tfcNearRwy() {
  let best = null, bd = 15;
  try {
    for (const ap of (typeof RUNWAYS !== 'undefined' ? RUNWAYS : [])) for (const r of (ap.rwys || [])) {
      const v = _tNE(S.lat, S.lon, r.a[0], r.a[1]), d = Math.hypot(v.n, v.e);
      if (d < bd) { bd = d; best = { ap, r }; }
    }
  } catch (e) { _swallow(e); }
  return best;
}
// 장주 꼭짓점 — a → b 로 이륙, 왼쪽으로 돌아 a 로 내려와 활주로 가운데에서 접지 후 다시 이륙
function _tfcPatWps(ap, r) {
  const el = ap.elev || 0, v = _tNE(r.a[0], r.a[1], r.b[0], r.b[1]), L = Math.hypot(v.n, v.e) || 0.5;
  const u = { n: v.n / L, e: v.e / L }, lf = { n: u.e, e: -u.n };          // 활주로 방향 · 왼쪽
  const P = (base, au, al, agl) => {
    const n = au * u.n + al * lf.n, e = au * u.e + al * lf.e;
    return { lat: base[0] + n / 60, lon: base[1] + e / 60 / Math.cos(base[0] * D2R), alt: el + agl };
  };
  const C = TFC_PAT;
  return [P(r.b, C.up, 0, 600), P(r.b, C.up, C.off, C.alt), P(r.a, -C.ext, C.off, C.alt), P(r.a, -C.ext, 0, 600),
          P(r.a, 0, 0, 50), P(r.a, L / 2, 0, 15)];
}
// ENV 교통 기종(env.tfcType: mix · kuh · b206) · 장주 몫(env.tfcPat: 0 없음 · 1 셋에 하나 · 2 반 · 3 모두)
function _tfcAc(seq) { const t = (typeof env !== 'undefined' && env.tfcType) || 'mix'; return t === 'kuh' || t === 'b206' ? t : (seq % 2 === 0 ? 'kuh' : 'b206'); }
function _tfcWantPat(i) { const p = (typeof env !== 'undefined' && Number.isFinite(env.tfcPat)) ? env.tfcPat : 1; return p === 3 ? true : p === 2 ? i % 2 === 1 : p === 1 ? i % 3 === 1 : false; }
function _tfcPatOne(nr, ac, id, wi0) {
  const wp = _tfcPatWps(nr.ap, nr.r), wi = wi0 === undefined ? Math.floor(Math.random() * wp.length) : wi0, pv = wp[(wi + wp.length - 1) % wp.length];
  return { id, ac, mode: 'pat', apt: nr.ap.apt, rwy: String(nr.r.id || '').split('/')[0], wp, wi, lat: pv.lat, lon: pv.lon, alt: pv.alt,
           hdg: _tfcBrg(pv.lat, pv.lon, wp[wi].lat, wp[wi].lon), spd: TFC_PAT_SPD[ac], vs: 0, bnk: 0, pit: 0, st: 'OT' };
}
// 장주 위치 보고(무전) — 다른 다리로 들어설 때, 내 기체에서 reportNm 안이면 · 6초에 하나
let _tfcSayT = 0;
function _tfcReport(t) {
  const now = Date.now(); if (now - _tfcSayT < 6000) return;
  const v = _tNE(S.lat, S.lon, t.lat, t.lon); if (Math.hypot(v.n, v.e) > TUNE.tfc.reportNm) return;
  _tfcSayT = now;
  const cs = t.ac === 'b206' ? `Bell ${String(200 + t.id).split('').join(' ')}` : `Coast guard ${String(500 + t.id).split('').join(' ')}`;
  const leg = TFC_LEG[t.wi] || '', rw = t.rwy ? `, runway ${t.rwy.replace(/^0/, '').split('').join(' ').replace('L', 'left').replace('R', 'right').replace('C', 'center')}` : '';
  const txt = `${t.apt || ''} traffic, ${cs}, ${leg}${rw}`;
  try { speak(txt); } catch (e) { _swallow(e); }
  try { fdrNote(`교통 위치 보고 — ${cs} ${leg}`); } catch (e) { _swallow(e); }
  tfcLastReport = { t: now, txt };
}
let tfcLastReport = null;
function _tfcSpawn(toward, i) {
  const ac = _tfcAc(_tfcSeq);
  const id = ++_tfcSeq;
  if ((!toward || (typeof env !== 'undefined' && env.tfcPat === 3)) && _tfcWantPat(i)) {   // 장주비행
    const nr = _tfcNearRwy();
    if (nr) return _tfcPatOne(nr, ac, id);
  }
  const b = Math.random() * 2 * Math.PI, r = 6 + Math.random() * 6;
  const la = S.lat + r * Math.cos(b) / 60, lo = S.lon + r * Math.sin(b) / 60 / Math.cos(S.lat * D2R);
  const hd = toward ? ((b * R2D + 180) % 360 + (Math.random() - 0.5) * 20) : Math.random() * 360;
  const sp = TFC_SPD[ac];
  return { id, ac, mode: 'rte', lat: la, lon: lo, alt: Math.max(500, S.alt + (toward ? (Math.random() - 0.5) * 600 : (Math.random() - 0.5) * 3000)),
           hdg: (hd + 360) % 360, spd: sp[0] + Math.random() * (sp[1] - sp[0]), vs: 0, bnk: 0, pit: -3, st: 'OT' };
}
// 장주 한 걸음 — 다음 꼭짓점 쪽으로 초당 6° 까지 돌고(그만큼 기울고) 높이를 맞춘다
function _tfcPatStep(t, dt) {
  const w = t.wp[t.wi], want = _tfcBrg(t.lat, t.lon, w.lat, w.lon);
  let dh = ((want - t.hdg + 540) % 360) - 180;
  const turn = clamp(dh, -TFC_PAT.turn * dt, TFC_PAT.turn * dt);
  t.hdg = (t.hdg + turn + 360) % 360;
  const rate = dt > 0 ? turn / dt : 0;                                   // °/s
  t.bnk = Math.atan(t.spd * 0.5144 * rate * D2R / 9.81) * R2D;
  const v = _tNE(t.lat, t.lon, w.lat, w.lon), dist = Math.hypot(v.n, v.e);
  const tLeft = dist / Math.max(1, t.spd) * 60;                          // 분
  t.vs = clamp((w.alt - t.alt) / Math.max(0.2, tLeft), -TFC_PAT.vsMax, TFC_PAT.vsMax);
  t.pit = t.vs > 200 ? 4 : t.vs < -200 ? -2 : 0;
  if (dist < Math.max(0.12, t.spd * dt / 3600 * 1.5)) { t.wi = (t.wi + 1) % t.wp.length; try { _tfcReport(t); } catch (e) { _swallow(e); } }
}
function trafficStep(dtSim) {
  const want = (typeof env !== 'undefined') ? (env.traffic || 0) : 0;
  // 함께 나는 다른 기기의 기체(70-team.js TEAM WORK · 같은 하늘 · t.remote)는 교통량에 세지 않고 지우지도 않는다 — 받은 자리에서 침로 · 속도로 이어 간다
  //   공항 이착륙 교통(33c-tfcapt.js t.apt2)도 따로 센다 — 그 파일이 띄우고 지운다
  const own = () => traffic.reduce((n, t) => n + (t.remote || t.apt2 ? 0 : 1), 0);
  while (own() > want) { let i = traffic.length - 1; while (i >= 0 && (traffic[i].remote || traffic[i].apt2)) i--; if (i < 0) break; traffic.splice(i, 1); }
  while (own() < want) traffic.push(_tfcSpawn(own() % 3 === 0, own()));
  traffic.forEach((t, i) => {
    if (t.mode === 'pat' && dtSim > 0) _tfcPatStep(t, dtSim);
    else if (t.apt2 && dtSim > 0) appHookRun('tfcStep', t, dtSim);   // 공항 도착 · 출발(33c-tfcapt.js)
    const d = t.spd * dtSim / 3600, h = t.hdg * D2R;
    t.lat += d * Math.cos(h) / 60; t.lon += d * Math.sin(h) / 60 / Math.cos(t.lat * D2R); t.alt += t.vs * dtSim / 60;
    if (t.remote || t.apt2) return;
    const v = _tNE(S.lat, S.lon, t.lat, t.lon); if (Math.hypot(v.n, v.e) > 16) { const id = t.id; for (const k in t) delete t[k]; Object.assign(t, _tfcSpawn(Math.random() < 0.4, i), { id }); }
  });
  appHookRun('tfcTick', dtSim);   // 공항 이착륙 교통을 띄우고 지운다(33c-tfcapt.js)
  tcasEval();
}
// ── TCAS II 설정(KUH-1CG FLM · CDU Home > TCAS — Traffic Settings · Transponder) ──
//   XPDR/TCAS 모드: Auto(지상 · AGL 1,000ft 아래 TA Only · 그 위 TA/RA) · TA Only · Altitude Reporting · On · Standby(뒤 셋은 TCAS 대기 —
//     교통정보를 시현하지 않고 TA · RA 를 내지 않는다)
//   고도 표시: Relative(자기 기준 ±백 ft) · Absolute(침입기 고도 백 ft)
//   고도 범위: Normal ±2,700 · Above +9,000/−2,700 · Below +2,700/−9,000 · Unrestricted ±9,900(비위협 · 근접 교통만 거른다 —
//     범위 밖이어도 TA · RA 는 계속 시현)
//   ADS-B: Traffic Display(끄면 비위협 교통을 숨긴다) · Motion Vector(켜면 VECT Duration 동안 갈 자리까지 선) · VECT Duration 30초 · 1 · 2 · 5분
//   System Test: 8초 동안 시험 그림(+10 비위협 · +02 RA · −02 TA · 근접) 뒤 "TCAS two system test passed"
const tcasCfg = { mode: 'Auto', alt: 'Relative', range: 'Normal', adsb: true, motion: false, vect: 60 };
try { Object.assign(tcasCfg, lsJson('tcasCfg', {})); } catch (e) { _swallow(e); }
function tcasCfgSave() { lsSetJson('tcasCfg', tcasCfg); }
const TCAS_RANGE = { Normal: [2700, 2700], Above: [9000, 2700], Below: [2700, 9000], Unrestricted: [9900, 9900] };
const TCAS_RANGES = ['Normal', 'Above', 'Below', 'Unrestricted'], TCAS_VECTS = [30, 60, 120, 300];
const TCAS_STBY_MODES = ['Standby', 'On', 'Altitude Reporting'];
// 지금 TCAS 가 실제로 하는 일 — 'STBY'(대기) · 'TA'(TA Only) · 'TA/RA'
function tcasActMode() {
  const m = tcasCfg.mode;
  if (TCAS_STBY_MODES.includes(m)) return 'STBY';
  const b2 = acB206();
  if (m === 'TA Only' || b2) return 'TA';                          // Bell 은 RA 가 없다
  let agl = 5000; try { agl = radarAltFt(); } catch (e) { _swallow(e); }
  return agl < 1000 ? 'TA' : 'TA/RA';                              // Auto — 지상 · AGL 1,000ft 아래는 TA Only
}
// 이 교통을 그리나 — 대기면 아무것도 · TA · RA 는 늘 · 나머지는 ADS-B Traffic Display · 고도 범위로 거른다
function tcasShow(t) {
  if (tcasActMode() === 'STBY') return false;
  if (t.st === 'TA' || t.st === 'RA') return true;
  if (!tcasCfg.adsb && t.st === 'OT') return false;
  const rel = (t.alt || 0) - S.alt, R = TCAS_RANGE[tcasCfg.range] || TCAS_RANGE.Normal;
  return rel <= R[0] && rel >= -R[1];
}
// 고도 꼬리표 — Relative: +02 · −05(백 ft) · Absolute: 045(그 교통의 고도 백 ft)
function tcasAltTag(t) {
  if (tcasCfg.alt === 'Absolute') return String(Math.max(0, Math.round((t.alt || 0) / 100))).padStart(3, '0');
  const rel = Math.round(((t.alt || 0) - S.alt) / 100);
  return (rel >= 0 ? '+' : '−') + String(Math.abs(rel)).padStart(2, '0');
}
function tcasSetMode(m) { tcasCfg.mode = m; tcasCfgSave(); try { tcasEval(); } catch (e) { _swallow(e); } try { fdrNote(`XPDR/TCAS ${m}`); } catch (e) { _swallow(e); } }
function tcasSet(k, v) { tcasCfg[k] = v; tcasCfgSave(); }
function tcasCycle(k) { const L = k === 'range' ? TCAS_RANGES : TCAS_VECTS, i = L.indexOf(tcasCfg[k]); tcasCfg[k] = L[(i + 1) % L.length]; tcasCfgSave(); }
// TCAS II System Test — 8초 시험 그림 · 끝나면 음성(통과). 대기 모드여도 시험은 한다
let tcasTest = null;
function tcasTestStart() {
  if (tcasTest && performance.now() - tcasTest.t0 < 8000) return false;
  tcasTest = { t0: performance.now(), ok: null };
  try { fdrNote('TCAS II 시스템 시험'); } catch (e) { _swallow(e); }
  setTimeout(() => { if (!tcasTest) return; tcasTest.ok = true; try { speak('TCAS two system test passed'); } catch (e) { _swallow(e); } }, 8000);
  try { if (typeof skState !== 'undefined' && !skState.tfcMap) { skState.tfcMap = true; _skSave(); } } catch (e) { _swallow(e); }   // PFD 교통 지도로
  return true;
}
function tcasTesting() { return !!tcasTest && performance.now() - tcasTest.t0 < 8000; }
// ── TCAS II(GTS 8000) 판정 — KUH-1CG FLM ──
//   감도 단계(SL) — 전파고도로 고른다. SL 2(1,000ft 아래 · RA 없음) · SL 3(1,000~2,350ft) · SL 4(그 위)
//   (교범에 SL 별 표가 없어 GTS 8000 의 흔한 값을 바꿀 수 있게 따로 둔다 — TCAS_SL)
//   하나하나: 수평 tau = 거리 ÷ 다가오는 빠르기 · 수직 tau = 고도 차 ÷ 고도 차가 줄어드는 빠르기
//     RA — (수평 tau ≤ RA tau 또는 거리 ≤ DMOD) 이고 (수직 tau ≤ RA tau 또는 고도 차 ≤ ZTHR)
//     TA — 같은 식을 TA 값으로 · PT(가까운 교통) — 6NM · ±1,200ft 안 · 나머지 OT
//   RA 종류 — 예방(Monitor Vertical Speed: 고도 차 450ft 넘고 내 승강 200fpm 안) · 상승 · 강하(1,000ft AGL 아래는 강하 RA 없음)
//     음성: Climb, climb · Descend, descend · 건너면 Crossing · 이미 빠르면 Increase · 뒤집히면 … NOW · 풀리면 Clear of conflict
//   PFD — TRAFFIC 알림(TA 황 · RA 적 · 처음 5초 점멸) · 자세계 피치 띠(붉은 금지 · 초록 목표) · 승강계 띠
const TCAS_SL = [
  { sl: 2, lo: 0,    hi: 1000,     ra: false, taTau: 25, raTau: null, taDmod: 0.30, raDmod: null, taZ: 850, raZ: null },
  { sl: 3, lo: 1000, hi: 2350,     ra: true,  taTau: 25, raTau: 18,   taDmod: 0.33, raDmod: 0.20, taZ: 850, raZ: 600 },
  { sl: 4, lo: 2350, hi: Infinity, ra: true,  taTau: 35, raTau: 25,   taDmod: 0.48, raDmod: 0.35, taZ: 850, raZ: 600 },
];
function tcasSl() { let agl = 5000; try { agl = radarAltFt(); } catch (e) { _swallow(e); } return TCAS_SL.find(s => agl >= s.lo && agl < s.hi) || TCAS_SL[TCAS_SL.length - 1]; }
let tcasState = 'CLEAR', _tcasPrev = 'CLEAR', tcasRaSense = 0, tcasRaType = null, tcasRaVoice = '', tcasRaCue = null, tcasAnnT = 0;
function _tcasRaCmd(t, ownVs, agl) {
  const rel = t.rel, crossing = rel * ownVs > 0 && Math.abs(rel) < 300, prev = tcasRaType;
  if (Math.abs(rel) >= 450 && Math.abs(ownVs) < 200)
    return { type: 'MONITOR', sense: 0, voice: 'Monitor vertical speed', vsNo: rel < 0 ? [[-3000, -300]] : [[300, 3000]], vsGo: null, pNo: null, pGo: null };
  if (rel <= 0 || agl < 1000)
    return { type: 'CLIMB', sense: 1, voice: prev === 'DESCEND' ? 'Climb, climb NOW' : crossing ? 'Climb, crossing climb' : ownVs > 1500 ? 'Increase climb' : 'Climb, climb',
             vsNo: [[-3000, 1400]], vsGo: [1500, 2200], pNo: [-20, 4], pGo: [5, 12] };
  return { type: 'DESCEND', sense: -1, voice: prev === 'CLIMB' ? 'Descend, descend NOW' : crossing ? 'Descend, crossing descend' : ownVs < -1500 ? 'Increase descent' : 'Descend, descend',
           vsNo: [[-1400, 3000]], vsGo: [-2200, -1500], pNo: [-4, 20], pGo: [-12, -5] };
}
function tcasEval() {
  const sl = tcasSl(), am = tcasActMode(), ownVs = +S.vs || 0;
  let agl = 5000; try { agl = radarAltFt(); } catch (e) { _swallow(e); }
  const raOk = am === 'TA/RA' && sl.ra;
  let worst = 'CLEAR', ras = [];
  for (const t of traffic) {
    const v = _tNE(S.lat, S.lon, t.lat, t.lon), r = Math.hypot(v.n, v.e), rel = t.alt - S.alt;
    const h = t.hdg * D2R, oh = S.hdg * D2R;
    const rv = { n: t.spd * Math.cos(h) - (S.spd || 0) * Math.cos(oh), e: t.spd * Math.sin(h) - (S.spd || 0) * Math.sin(oh) };
    const close = -(v.n * rv.n + v.e * rv.e) / Math.max(0.01, r);     // kt(+ 면 다가온다)
    const tau = close > 1 ? r / close * 3600 : Infinity;
    const rvs = (t.vs || 0) - ownVs, tauV = rel * rvs < 0 ? Math.abs(rel) / Math.max(1, Math.abs(rvs)) * 60 : Infinity;
    Object.assign(t, { r, rel, close, tau, tauV });
    const hit = (T, D, Z) => (tau <= T || r <= D) && (tauV <= T || Math.abs(rel) <= Z);
    t.st = raOk && hit(sl.raTau, sl.raDmod, sl.raZ) ? 'RA' : hit(sl.taTau, sl.taDmod, sl.taZ) ? 'TA' : (r <= 6 && Math.abs(rel) <= 1200) ? 'PT' : 'OT';
    if (t.st === 'RA') { worst = 'RA'; ras.push(t); } else if (t.st === 'TA' && worst !== 'RA') worst = 'TA';
  }
  if (am === 'STBY') { worst = 'CLEAR'; ras = []; traffic.forEach(t => { if (t.st === 'RA' || t.st === 'TA') t.st = 'OT'; }); }
  const say = speak;
  let cmd = null;
  if (worst === 'RA') cmd = _tcasRaCmd(ras.reduce((a, b) => (a.r <= b.r ? a : b)), ownVs, agl);
  const prevVoice = tcasRaVoice;
  tcasState = worst;
  tcasRaSense = cmd ? cmd.sense : 0;
  tcasRaCue = cmd;
  if (worst !== _tcasPrev && worst !== 'CLEAR') tcasAnnT = performance.now();      // TRAFFIC 알림 — 처음 5초 점멸
  if (cmd) {
    if (cmd.voice !== prevVoice) say(cmd.voice);
    tcasRaType = cmd.type; tcasRaVoice = cmd.voice;
  } else {
    if (_tcasPrev === 'RA') say('Clear of conflict');            // RA 가 풀리면(TA 로 내려와도)
    else if (worst === 'TA' && _tcasPrev === 'CLEAR') say('Traffic, traffic');
    tcasRaType = null; tcasRaVoice = '';
  }
  if (worst !== _tcasPrev) {
    try { if (worst !== 'CLEAR') fdrNote(`TCAS ${worst}${cmd ? ' ' + cmd.type : ''}`, worst === 'RA' ? 'err' : 'warn'); } catch (e) { _swallow(e); }
    _tcasPrev = worst;
  }
}
// PFD TRAFFIC 알림 — { txt, col, blink } (RA 와 TA 가 함께면 RA 만)
function tcasAnn() {
  if (tcasState === 'CLEAR') return null;
  return { txt: 'TRAFFIC', col: tcasState === 'RA' ? '#ff3030' : '#ffb000', blink: performance.now() - tcasAnnT < 5000 };
}
function tcasTargets() { return traffic; }
// PFD TCAS 창에 그린다(03-pfd.js drawPfdInset) — 기수 위 · 6NM 고리
function tcasDrawInset(g, cx, cy, r) {
  const hd = (S.hdg || 0) * D2R;
  if (tcasTesting()) { tcasDrawTest(g, cx, cy, r); return; }
  for (const t of traffic) {
    if (t.r > 6.5 || !tcasShow(t)) continue;
    const v = _tNE(S.lat, S.lon, t.lat, t.lon), x = v.e * Math.cos(hd) - v.n * Math.sin(hd), y = v.e * Math.sin(hd) + v.n * Math.cos(hd);
    const px = cx + x / 6 * r, py = cy - y / 6 * r, s = 6;
    // Motion Vector — VECT Duration 동안 갈 자리까지(땅에 대한 움직임 · 기수 위)
    if (tcasCfg.motion) {
      const d = (t.spd || 0) * tcasCfg.vect / 3600, th = (t.hdg || 0) * D2R;
      const vx = d * Math.sin(th), vy = d * Math.cos(th), mx = vx * Math.cos(hd) - vy * Math.sin(hd), my = vx * Math.sin(hd) + vy * Math.cos(hd);
      g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.beginPath(); g.moveTo(px, py); g.lineTo(px + mx / 6 * r, py - my / 6 * r); g.stroke();
    }
    const col = t.st === 'RA' ? '#ff3030' : t.st === 'TA' ? '#ffb000' : '#ffffff';
    g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 1.5; g.beginPath();
    if (t.st === 'RA') g.rect(px - s, py - s, s * 2, s * 2);
    else if (t.st === 'TA') g.arc(px, py, s, 0, 7);
    else { g.moveTo(px, py - s); g.lineTo(px + s, py); g.lineTo(px, py + s); g.lineTo(px - s, py); g.closePath(); }
    if (t.st === 'OT') g.stroke(); else g.fill();
    const rel = Math.round(t.rel / 100);
    g.font = 'bold 10px Arial'; g.textAlign = 'center'; g.fillText(tcasAltTag(t), px, rel >= 0 ? py - s - 3 : py + s + 10);
  }
}
// System Test 그림(KUH-1CG FLM 그림 8) — 오른쪽 위 +10 비위협(빈 마름모) · 오른쪽 +02 RA(빨강 네모) · 왼쪽 −02 TA(노랑 동그라미) · 근접(찬 마름모)
function tcasDrawTest(g, cx, cy, r) {
  const at = (bx, by) => [cx + bx * r, cy - by * r];
  const sym = (k, [px, py], tag, up) => {
    const s = 7, col = k === 'RA' ? '#ff3030' : k === 'TA' ? '#ffd23a' : '#ffffff';
    g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 1.5; g.beginPath();
    if (k === 'RA') g.rect(px - s, py - s, s * 2, s * 2); else if (k === 'TA') g.arc(px, py, s, 0, 7);
    else { g.moveTo(px, py - s); g.lineTo(px + s, py); g.lineTo(px, py + s); g.lineTo(px - s, py); g.closePath(); }
    if (k === 'OT') g.stroke(); else g.fill();
    g.font = 'bold 11px Arial'; g.textAlign = 'center'; g.fillText(tag, px, up ? py - s - 3 : py + s + 11);
  };
  sym('OT', at(0.42, 0.55), '+10', true); sym('RA', at(0.42, -0.05), '+02', true); sym('TA', at(-0.42, -0.05), '−02', false); sym('PT', at(0.18, 0.34), '+05', true);
  g.fillStyle = '#ffffff'; g.font = 'bold 11px Arial'; g.textAlign = 'center'; g.fillText('TCAS TEST', cx, cy + r * 0.55);
}
// 지도 표식
const _tfcMk = new Map();
function trafficMapSync() {
  if (typeof L === 'undefined' || typeof leafMap === 'undefined') return;
  // XPDR/TCAS 모드 · 고도 범위(CDU TCAS)를 따른다 — 사람이 나는 다른 기기의 기체(TEAM WORK 방 · 🌐 같은 하늘)는 늘
  // CDU Map Settings 의 Traffic 을 끄면 지도에서 뺀다(TCAS 계산 · PFD · MFD TCAS 쪽은 그대로)
  const shown = appHookPipe('mapTfc', true) ? traffic.filter(t => t.mode === 'sky' || t.mode === 'team' || tcasShow(t)) : [];
  const live = new Set(shown.map(t => t.id));
  for (const [id, m] of _tfcMk) if (!live.has(id)) { leafMap.removeLayer(m); if (m._rt) leafMap.removeLayer(m._rt); _tfcMk.delete(id); }
  for (const t of shown) {
    const col = t.st === 'RA' ? '#ff3030' : t.st === 'TA' ? '#ffb000' : '#ffffff';
    const cs = t.remote && t.cs ? escHtml(String(t.cs).slice(0, 24)) + ' ' : '';   // 함께 나는 다른 기기의 기체(TEAM WORK · 같은 하늘)는 콜사인도
    const html = `<div style="color:${col};font:bold 11px Arial;transform:translate(-50%,-50%);white-space:nowrap;text-shadow:0 0 2px #000">◆ ${cs}${tcasAltTag(t)}</div>`;
    let m = _tfcMk.get(t.id);
    if (!m) { m = L.marker([t.lat, t.lon], { icon: L.divIcon({ className: 'tfc-mk', html, iconSize: [0, 0] }), interactive: false }).addTo(leafMap); _tfcMk.set(t.id, m); m._h = html; }
    else { m.setLatLng([t.lat, t.lon]); if (m._h !== html) { m.setIcon(L.divIcon({ className: 'tfc-mk', html, iconSize: [0, 0] })); m._h = html; } }
    const w = t.wps && t.wps.length > 1 ? t.wps : null;   // 그 기체의 수색 항로(같은 하늘이 10초마다 · 받을 때만 새 배열) — 점선
    if (m._rtW !== w) { if (m._rt) leafMap.removeLayer(m._rt); m._rt = w ? L.polyline(w, { color: t.col || '#ff9f43', weight: 2, dashArray: '6 5', opacity: 0.85, interactive: false }).addTo(leafMap) : null; m._rtW = w; }
  }
}
setInterval(() => {
  const now = performance.now(), dt = _tfcT ? Math.min(2, (now - _tfcT) / 1000) : 0; _tfcT = now;
  const k = simRate();
  try { trafficStep(dt * k); trafficMapSync(); } catch (e) { _swallow(e); }
}, 250);

// ── ④ METAR 로 환경 맞추기 — 바람 · 돌풍 · 시정 · 구름 밑면(가장 낮은 BKN/OVC/VV) · 비 · 눈 · 해(시간대) ──
//   읽기는 CDU METAR 화면과 같은 metarParse(09-cdu.js · 단순화 8) — 여기서는 그 값을 ENV 단계로 고른다
function envFromMetar(raw, fieldElevFt = 0, when = new Date(), lat = S.lat, lon = S.lon) {
  const o = {}, w = {}, p = metarParse(raw), W = p.wind;
  if (W) { const k = W.unit === 'MPS' ? 1.944 : 1; w.dir = W.dir; w.spd = Math.round(W.spd * k); o.gust = W.gust != null ? Math.min(20, Math.round((W.gust - W.spd) * k / 5) * 5) : 0; }
  if (p.cavok) { o.vis = 0; o.ceil = 0; o.ctop = 0; o.rain = 0; o.snow = 0; o.layers = []; o.layersCeil = 0; }
  else {
    const km = p.visKm ?? 99, steps = [10, 5, 3, 1.5, 0.8, 0.4];
    o.vis = km >= 10 ? 0 : steps.reduce((b, s) => Math.abs(s - km) < Math.abs(b - km) ? s : b, 10);
    const ceil = p.ceil != null ? p.ceil + fieldElevFt : 0;
    o.ceil = ceil ? [500, 1000, 1500, 2500, 4000].reduce((b, s) => Math.abs(s - ceil) < Math.abs(b - ceil) ? s : b, 500) : 0;
    o.rain = p.rain; o.snow = p.snow;   // 비 · 눈(SN · SG) — 1 · 2(+ 강함)
    o.ctop = 0;   // METAR 는 밑면만 준다 — 윗면은 자동(+1,500ft)
    // 구름층 모두(FEW · SCT · BKN · OVC · VV) — 3D 화면에 층마다 덩이로 그린다(29c-sky.js) · 두께는 덮인 정도로(CB 는 높이 솟는다)
    o.layers = (p.sky || []).map(s => ({ cov: s.cov === 'VV' ? 'OVC' : s.cov, base: s.ft + fieldElevFt, top: s.ft + fieldElevFt + (s.cb ? 15000 : ({ FEW: 800, SCT: 1200, BKN: 1500, OVC: 2000, VV: 1500 })[s.cov] || 1200), cb: !!s.cb }));
    o.layersCeil = o.ceil;
  }
  // 해의 높이(°)로 시간대 — 6° 위 주간 · −6 ~ 6° 황혼 · 그 밑 야간
  const el = sunElevation(when, lat, lon);
  o.tod = el > 6 ? 'DAY' : el > -6 ? 'DUSK' : 'NIGHT';
  return { env: o, wind: w, sunEl: el };
}
function sunElevation(d, lat, lon) {
  const rad = D2R, day = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5;
  const decl = -23.44 * Math.cos(rad * 360 / 365 * (day + 10));
  const utcH = d.getUTCHours() + d.getUTCMinutes() / 60, ha = (utcH + lon / 15 - 12) * 15;
  return Math.asin(Math.sin(lat * rad) * Math.sin(decl * rad) + Math.cos(lat * rad) * Math.cos(decl * rad) * Math.cos(ha * rad)) / rad;
}
function envApplyMetar(raw, icao, elevFt) {
  const r = envFromMetar(raw, elevFt || 0);
  envSet(r.env);
  if (r.wind.spd != null) { try { if (r.wind.dir != null) windDir = r.wind.dir; windSpd = r.wind.spd; } catch (e) { _swallow(e); } }
  uiToast(`METAR ${icao || ''} — 바람 ${r.wind.dir ?? 'VRB'}°/${r.wind.spd ?? 0}kt${r.env.gust ? ' G+' + r.env.gust : ''} · 시정 ${r.env.vis ? r.env.vis + 'km' : '10km+'} · 구름 ${(r.env.layers && r.env.layers.length) ? r.env.layers.map(l => l.cov + Math.round(l.base / 100)).join(' ') : r.env.ceil ? r.env.ceil + 'ft' : '없음'} · ${({ DAY: '주간', DUSK: '황혼', NIGHT: '야간' })[r.env.tod]}`);
  return r;
}
async function envMetarNearest() {
  const q = metarNearest(Infinity, 7000);   // 09-cdu.js — 자동 METAR 와 같은 받기(IVAO → VATSIM)
  if (!q) { uiToast('가까운 공항이 없습니다'); return null; }
  const m = await q;
  if (!m.raw) { uiToast(`${m.icao} METAR 를 받지 못했습니다(인터넷 연결 확인)`, 'warn'); return null; }
  const rw = (typeof RUNWAYS !== 'undefined') ? RUNWAYS.find(x => x.apt === m.icao) : null;
  return envApplyMetar(m.raw, m.icao, rw ? rw.elev : 0);
}

// ── ⑤ 설정 창(⚙) — 흩어진 설정을 한곳에 · 모든 설정 내보내기/들여오기/초기화 ──
// 설정 한 줄 표(단순화 2) — 설정 하나를 여기 한 번만 적고 ⚙ 설정 · CDU Settings · CDU 조종장치(09g-cdu-cl-ctl.js setRowsCdu)가 함께 그린다
//   (예전에는 ⚙ 창을 여섯 파일이 DOM 에 줄을 끼워 만들고 CDU Settings 는 따로 짰다 — 같은 설정이 두 벌 · ⚙ 의 🎮/⌨ 는 켜짐을 뒤집었다)
//   id · t 이름 · cat ⚙ 탭(SET_CATS) · set: false — ⚙ 에는 없다 · cdu / ctl — CDU Settings / 조종장치에 둘 때 그 묶음 제목(표 차례대로)
//   sub 설명(글 또는 함수 — CDU 는 이름 아래 · ⚙ 는 단추 뒤) · get() 지금 값(같은 값 단추가 켜짐) · do(값) 누르면
//   단추: tog — [켬][끔](do 에 참 · 거짓) · b [[값, 이름], …] · go 이름(단추 하나 — CDU 는 › 줄) · close — ⚙ 를 닫고 부른다(다른 창을 여는 단추)
//   html() — ⚙ 에만 그리는 줄 안쪽(입력 칸 · 목록) · note — t 가 안내 글
//   뒤에 읽히는 파일(54 · 58 · 61 · 76 · 77)은 setRowAdd(줄, 앞에 둘 id) 로 더한다
const SET_CATS = [['sound', '🔊 소리 · 음성'], ['ctl', '🎮 조종'], ['view', '🖥 화면'], ['unit', '📏 단위'], ['data', '🔗 연결 · 자료']];
const _setAs = k => ({ get: () => appSet[k], do: v => { appSet[k] = v; appSetSave(); } });          // appSet 의 값 하나
const _setFlip = (get, f) => ({ tog: 1, get, do: v => { if (!!v !== !!get()) f(); } });            // 뒤집는 함수 하나뿐인 켬 · 끔
const _setUnit = (k, t, b, get) => ({ id: 'unit-' + k, t, cat: 'unit', cdu: '단위 (정보 표시)', b, get, do: v => setUnit(k, v) });
const _SET_CDU2 = '표시 / 경보', _SET_CDU3 = '앱 / 오프라인';
const SET_ROWS = [
  { id: 'sound', t: '로터 소리', cat: 'sound', ..._setFlip(() => typeof sndOn !== 'undefined' && sndOn, () => typeof toggleSound === 'function' && toggleSound()) },
  { id: 'vol', t: '소리 크기', cat: 'sound', b: [[-10, '−'], [10, '+']], sub: () => `${typeof sndVol !== 'undefined' ? sndVol : 100}%`, do: d => typeof sndVolStep === 'function' && sndVolStep(d) },
  { id: 'raCall', t: 'RA 콜아웃(흰수리)', cat: 'sound', tog: 1, get: () => env.raCall, do: v => envSet({ raCall: v }) },
  { id: 'atcVoice', t: '관제 음성', cat: 'sound', tog: 1, ..._setAs('atcVoice') },
  { id: 'readback', t: '리드백 확인(음성 인식)', cat: 'sound', tog: 1, ..._setAs('readback') },
  { id: 'rate', t: '말 빠르기', cat: 'sound', b: [[0.85, '느리게'], [1.05, '보통'], [1.3, '빠르게']], ..._setAs('rate') },
  { id: 'voice', t: '관제 목소리', cat: 'sound', html: _setVoiceSel, go: '▶ 들어 보기', do: () => speak(`${appSet.callsign}, radar contact, maintain VFR.`) },
  { id: 'mission', t: '임무(Watchman 교신)', cat: 'sound', b: [['patrol', 'Sea patrol'], ['medevac', 'MEDEVAC'], ['sar', 'Search and Rescue']], ..._setAs('mission') },
  { id: 'callsign', t: '콜사인(관제)', cat: 'sound', html: () => `<input type="text" data-setv="callsign" value="${escHtml(appSet.callsign)}">` },
  // 조종 장치 — 🎮 · ⌨ 는 배정 화면을 연다(켜고 끄기는 [켬][끔] 줄 · CDU 조종장치와 같은 줄)
  { id: 'joy', t: '조종 장치 사용', cat: 'ctl', ctl: '조이스틱 · 게임패드', ..._setFlip(() => joyOn, () => toggleJoy()),
    sub: () => joyOn ? (joyPadName ? `연결됨 — ${escHtml(joyPadName)}` : '켜짐 — 장치를 꽂고 아무 버튼이나 한 번 누르십시오') : '해제됨' },
  { id: 'joyMap', t: '버튼 · 축 배정', cat: 'ctl', ctl: '조이스틱 · 게임패드', go: '🎮 조이스틱 축 · 버튼', close: 1, do: () => joyScreenOpen(),
    sub: () => `축 ${Object.keys(joyAxes).length} · 버튼 ${Object.keys(joyBinds).length}개 배정 — 버튼별 동작 · SIM 조종간 축 · 입력 진단` },
  { id: 'kbd', t: '키보드 단축키', cat: 'ctl', ctl: '키보드', ..._setFlip(() => kbdShortcuts, () => toggleKbdShortcuts()),
    sub: () => kbdShortcuts ? '숫자 · 방향키로 계기 조작' : '해제됨(DeX 등 물리 키보드 오작동 방지)' },
  // 화면 조종간(STICK) 감도 · 데드존(14-simmode.js vStickCyclic)
  { id: 'stickK', t: 'STICK 감도', cat: 'ctl', b: [0.5, 0.75, 1, 1.5].map(v => [v, '×' + v]), ..._setAs('stickK') },
  { id: 'stickDead', t: 'STICK 데드존', cat: 'ctl', b: [[0, '없음'], [0.05, '5%'], [0.1, '10%']], ..._setAs('stickDead') },
  // 여기부터 CDU Settings 차례 — 단위 · 자리 · COM 간격 / 표시 · 경보 / 앱 · 오프라인
  _setUnit('alt', '고도', [['ft', 'ft'], ['m', 'm']], () => unitAlt), _setUnit('dist', '거리', [['NM', 'NM'], ['km', 'km']], () => unitDist),
  _setUnit('spd', '속도', [['kt', 'kt'], ['kmh', 'km/h']], () => unitSpd), _setUnit('temp', '온도', [['C', '°C'], ['F', '°F']], () => unitTemp),
  { id: 'seat', t: '자리(CDU · MFD)', cat: 'view', cdu: '단위 (정보 표시)', b: [['PLT', '기장 CDU2 · MFD2/4'], ['CPLT', '부기장 CDU1 · MFD1/3']], get: () => mfdSys.seat, do: v => mfdSeatSet(v) },
  { id: 'com', t: 'COM Channel Spacing', cat: 'sound', cdu: '단위 (정보 표시)', b: [['25', '25 kHz'], ['8.33', '8.33 kHz']], get: () => cduComSpacing(), do: v => cduComSpacing(v) },
  { id: 'unitNote', note: 1, cat: 'unit', cdu: '단위 (정보 표시)', t: 'PFD 계기(속도·고도·CRHT·VSI·BRG)와 지도·T-CUT·VNAV·INFO·경보에 모두 적용됩니다.<br>고도를 m로 두면 수직속도(VSI)는 m/s로 표시됩니다.' },
  { id: 'night', t: '야간 모드(모든 화면)', cat: 'view', cdu: _SET_CDU2, sub: '지도·화면 저휘도 + 붉은 딤', ..._setFlip(() => nightMode, () => toggleNightMode()) },
  { id: 'rings', t: '레인지 링', cat: 'view', cdu: _SET_CDU2, sub: () => `항공기 중심 ${ringRadii.join('/')} NM 거리·방위 링`, ..._setFlip(() => rangeRingsOn, () => toggleRangeRings()) },
  { id: 'metar', t: '자동 METAR', cat: 'data', cdu: _SET_CDU2, sub: '근처 공항 METAR로 OAT 자동 반영', tog: 1, get: () => autoMetarOn, do: v => { autoMetarOn = v; lsSet('autoMetarOn', v ? '1' : '0'); } },
  { id: 'aspc', t: '공역 경보', cat: 'view', cdu: _SET_CDU2, sub: () => inhibAspc ? 'INHIBIT(억제됨)' : '접근/진입 경보 사용', ..._setFlip(() => !inhibAspc, () => toggleInhib('aspc')) },
  { id: 'taws', t: 'HTAWS 지형경보', cat: 'view', cdu: _SET_CDU2, sub: () => inhibTaws ? 'INHIBIT(억제됨)' : '전방 지형 경보 사용', ..._setFlip(() => !inhibTaws, () => toggleInhib('taws')) },
  { id: 'ctlGo', t: '조종 장치', set: false, cdu: _SET_CDU2, sub: '조이스틱 · 게임패드 · 버튼 배정 · 키보드 단축키 — CDU 홈의 조종장치', go: '›', do: () => switchMode('CONTROLS') },
  { id: 'pwa', t: '홈 화면에 추가', cat: 'data', cdu: _SET_CDU3, sub: 'PWA 설치(앱처럼 실행)', go: '📲 추가', do: () => pwaInstall() },
  { id: 'tiles', t: '🗺 지도 미리 받기', cat: 'data', cdu: _SET_CDU3, sub: '오프라인 지도 — 지역 · 항로 따라 받기', go: '열기', close: 1, do: () => toggleTilePrep() },
  { id: 'help', t: '사용 안내 다시 보기', cat: 'view', cdu: _SET_CDU3, sub: '❓ 도움말 창의 사용 안내', go: '보기', close: 1, do: () => helpOpen('guide') },
  { id: 'q3d', t: '3D 화질', cat: 'view', go: () => { const q = document.getElementById('q3d-btn'); return q ? q.textContent : '화질'; }, sub: '누를 때마다 상 → 중 → 하 → 자동', do: () => cycleMap3dQuality() },
  { id: 'tour', t: '처음 안내', cat: 'view', go: '🧭 다시 보기', do: () => tourStart() },
  { id: 'backup', t: '전체 백업', cat: 'data', html: () => '<label class="sim-btn">들여오기<input type="file" accept=".json" data-setv="file" hidden></label>', b: [['export', '내보내기'], ['reset', '초기화']],
    do: k => k === 'export' ? settingsExport() : Promise.resolve(uiConfirm('모든 설정(조이스틱 · 단위 · 창 배치 · 환경) · 시나리오 · 저장 비행을 지우고 처음으로 돌릴까요? 비행계획 · 차트는 남깁니다.')).then(ok => { if (ok) settingsReset(); }) },
  { id: 'dataNote', note: 1, cat: 'data', t: '내보내기 파일에는 조이스틱 축 · 버튼 배정 · 키보드 단축키 · 단위 · 창 배치 · 환경 · 시나리오 · 저장 비행 · 비행계획이 모두 들어갑니다.<br>환경(시간대 · 시정 · 바다 · 돌풍 · 구름 · 지면 · 교통량)은 🌙 ENV 에서 고릅니다.' },
];
function setRowAdd(r, before) { const i = SET_ROWS.findIndex(x => x.id === before); SET_ROWS.splice(i < 0 ? SET_ROWS.length : i, 0, r); }
function setRowVal(r, k) { return typeof r[k] === 'function' ? r[k]() : r[k]; }
function setRowBtns(r) { return r.tog ? [[true, '켬'], [false, '끔']] : r.go ? [[0, setRowVal(r, 'go')]] : r.b || []; }   // [[값, 이름], …]
function setRowDo(id, v) {
  const r = SET_ROWS.find(x => x.id === id); if (!r || !r.do) return;
  if (r.close) _setWin.close();
  try { r.do(v); } catch (e) { _swallow(e); }
  setRowsRefresh();
}
// 열린 설정 화면(⚙ · CDU Settings · 조종장치)을 다시 그린다 — 다른 곳에서 바꾼 것도(settingsChanged 걸이 — 야간 · 3D 화질 · 소리 크기)
function setRowsRefresh() {
  if (_setWin.isOpen()) _setRender();
  if (currentMode === 'SETTINGS' || currentMode === 'CONTROLS') cduRerender();
}
appHook('settingsChanged', () => setTimeout(setRowsRefresh, 30));
const _setWin = appModal('set-wrap', {
  attr: 'set',
  init(w) {
    w.addEventListener('change', e => {
      if (e.target.dataset.setv === 'voice') { appSet.voice = e.target.value; appSetSave(); speak(`${appSet.callsign}, wind two seven zero at eight, cleared to land.`); }
      if (e.target.dataset.setv === 'callsign') { appSet.callsign = e.target.value.trim() || 'Coastguard zero one'; appSetSave(); }
      if (e.target.dataset.setv === 'file') { const f = e.target.files && e.target.files[0]; if (f) f.text().then(settingsImport); e.target.value = ''; }
    });
  },
  onOpen: () => _setRender(),
});
function toggleSettings(f) { return _setWin.toggle(f); }
// 고른 탭(localStorage 'dzSetCat' — 예전 54-design-c 탭의 이름 그대로) · 다른 탭의 줄은 숨겨 둔다(기능 찾기가 단추를 찾는다)
let setCat = 'sound';
{ const v = lsGet('dzSetCat', null); if (SET_CATS.some(c => c[0] === v)) setCat = v; }
function setRowTab(k) { setCat = k; lsSet('dzSetCat', k); _setRender(); const b = document.querySelector('#set-wrap .set-box'); if (b) b.scrollTop = 0; }
function _setVoiceSel() {
  const vs = speakVoices(), cur = speakVoice();
  return `<select data-setv="voice"><option value="" ${!appSet.voice ? 'selected' : ''}>자동(자연스러운 여성 영어${cur && !appSet.voice ? ' — ' + escHtml(cur.name) : ''})</option>` +
    vs.map(v => `<option value="${escHtml(v.name)}" ${appSet.voice === v.name ? 'selected' : ''}>${escHtml(v.name)} · ${escHtml(v.lang)}</option>`).join('') + '</select>';
}
function _setRender() {
  const w = document.getElementById('set-wrap'); if (!w) return;
  const st = (w.querySelector('.set-box') || {}).scrollTop || 0;
  const rows = SET_ROWS.filter(r => r.set !== false).map(r => {
    try {
      const a = ` data-sid="${r.id}" data-cat="${r.cat}"${r.cat === setCat ? '' : ' style="display:none"'}`;
      if (r.note) return `<div class="set-note"${a}>${setRowVal(r, 't')}</div>`;
      const cur = r.get && r.get(), sub = setRowVal(r, 'sub');
      return `<div class="set-row"${a}><span>${r.t}</span><div>${r.html ? r.html() : ''}` +
        setRowBtns(r).map(([v, l]) => `<button type="button" class="sim-btn${r.get && (r.tog ? !!cur === v : cur === v) ? ' on' : ''}" ${act('setRowDo', r.id, v)}>${l}</button>`).join('') +
        (sub ? `<span class="set-sum">${sub}</span>` : '') + '</div></div>';
    } catch (e) { _swallow(e); return ''; }
  }).join('');
  w.innerHTML = `<div class="set-box"><div class="set-bar"><b>⚙ 설정</b><button class="sim-btn" data-set="x">✕</button></div><div class="dz-set-tabs" role="tablist">` +
    SET_CATS.map(([k, t]) => `<button type="button" class="sim-btn${k === setCat ? ' on' : ''}" role="tab" aria-selected="${k === setCat}" ${act('setRowTab', k)} data-cat="${k}">${t}</button>`).join('') + `</div>${rows}</div>`;
  w.querySelector('.set-box').scrollTop = st;
}
// 모든 설정 — 이 기기 localStorage 의 앱 항목을 묶음별로 내보내고 들여온다(조이스틱 · 단위 · 창 배치까지).
//   빼는 것: 한 번 본 안내 표시 · 지도 타일 같은 캐시(Cache Storage — 지도 미리 받기가 따로 맡는다)
//   시나리오 · 저장 비행은 IndexedDB 에 있어 메모리 목록에서 꺼내 넣는다.
const SET_KEYS = ['appSet', 'envSet', 'scnList', 'fdrSaved', 'b206rad', 'shipMotion', 'simSound', 'autoMetarOn'];   // 예전 파일과 맞춤(늘 넣는다)
const SET_SKIP = /^(helpDismissed|vfrUnlocked|vfrStartApt$|_|debug|diagErrLog)/;   // 진단 기록은 기기마다(옮기지 않는다)
const SET_GROUPS = [
  ['조종 장치', /^(joy|kbd|vStick|stick|keyRemap)/i],
  ['단위', /^unit/],
  ['창 배치 · 화면', /(Split|Layout|Mode2|split|pfdSk|nightMode|extCam|sysLayout|Ratio|kuhSeat|fixLayer|rangeRings|trkColor|raStMode|lit)/],
  ['비행계획 · 차트', /^(fpl|savedCharts|chartCalib|navStby|vfrStartAptLast)/],
  ['시나리오 · 저장 비행', /^(scnList|fdrSaved)$/],
];
function _setGroup(k) { for (const [g, re] of SET_GROUPS) if (re.test(k)) return g; return '환경 · 임무 · 기타'; }
function settingsCollect() {
  const o = {};
  consoleSaveFlush();   // 미뤄 둔 콘솔 스위치 저장까지(00-sched.js)
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i); if (!k || SET_SKIP.test(k)) continue;
      const v = lsGet(k, null); if (v !== null && v.length < 2e6) o[k] = v;
    }
  } catch (e) { _swallow(e); }
  try { { const a = scnList(); if (a.length) o.scnList = JSON.stringify(a); } } catch (e) { _swallow(e); }        // 시나리오는 IndexedDB
  try { if (fdrSavedList().length) o.fdrSaved = JSON.stringify(fdrSavedList()); } catch (e) { _swallow(e); }   // 저장 비행은 IndexedDB
  return o;
}
function settingsSummary(o) {
  const c = {}; Object.keys(o).forEach(k => { const g = _setGroup(k); c[g] = (c[g] || 0) + 1; });
  return Object.keys(c).map(g => `${g} ${c[g]}`).join(' · ');
}
function settingsExport() {
  const o = settingsCollect();
  o._meta = JSON.stringify({ app: 'shinesong', ed: typeof APP_EDITION !== 'undefined' ? APP_EDITION : '', at: new Date().toISOString(), schema: LS_SCHEMA });   // 관리 7 — 형식 번호(appSchema 키로도 들어간다)
  appDownload('shinesong-settings.json', JSON.stringify(o), 'application/json');
  uiToast(`설정을 내보냈습니다 — ${settingsSummary(settingsCollect())}`, '', 4000);
  appHookRun('settingsExport', o);   // 61-admin — 백업 시각
  return o;
}
function settingsImport(text) {
  let n = 0;
  try {
    const o = JSON.parse(text);
    // 관리 7 — 형식 번호: 옛 백업(번호 없음 = 1)은 들인 뒤 지금 모양으로 옮기고, 더 새 판에서 만든 백업은 들이지 않는다(옛 앱이 모르는 모양)
    const sch = +o[LS_SCHEMA_KEY] || 1;
    if (sch > LS_SCHEMA) { uiToast('새 판에서 만든 백업이라 들여오지 않았습니다 — 페이지를 새로 고쳐 앱을 최신으로 한 뒤 다시 들여오세요', 'warn', 7000); return 0; }
    for (const k of Object.keys(o)) {
      if (k === '_meta' || SET_SKIP.test(k) || typeof o[k] !== 'string') continue;
      if (k === 'fdrSaved') fdrSavedReplace(JSON.parse(o[k]));
      else if (k === 'scnList') _scnSaveList(JSON.parse(o[k]));
      else lsSet(k, o[k]);
      n++;
    }
    if (n) { lsSet(LS_SCHEMA_KEY, String(sch)); lsMigrate(); }
    if (n) uiToast(`설정 ${n}가지를 들여왔습니다(${settingsSummary(o)}) — 다시 열면 모두 반영됩니다`, '', 5000);
  } catch (e) { _swallow(e); }
  if (!n) uiToast('설정 파일을 읽지 못했습니다', 'err');
  return n;
}
function settingsReset() {
  const ks = Object.keys(settingsCollect()).filter(k => _setGroup(k) !== '비행계획 · 차트').concat(SET_KEYS);   // 비행계획 · 차트(사용자 자료)는 남긴다
  ks.forEach(k => { lsDel(k); });
  try { fdrSavedReplace([]); } catch (e) { _swallow(e); }
  try { _scnSaveList([]); } catch (e) { _swallow(e); }
  uiToast('설정을 지웠습니다 — 다시 열면 처음 상태입니다');
}

// ── ⑥ 도구 메뉴(🧰) — 작은 화면(폭 900 · 높이 700 아래)에서는 낱 단추 대신 이 메뉴 하나로 ──
const TOOLS = [['🔍 기능 찾기', 'toggleFind'], ['📱 기기 분리(휴대폰 · 태블릿)', 'rdPanel'], ['🛰 인터넷 중계(상태 · 점검 · 예비)', 'relayOpen'], ['⌨ 단축키 바꾸기', 'keysOpen'], ['🎬 시나리오', 'toggleScenario'], ['🌙 환경', 'toggleEnvPanel'], ['📋 강평', 'toggleDebrief'], ['📖 교범 한계 · 초과 기록', 'kuhLimOpen'], ['⚙ 설정', 'toggleSettings'], ['📲 설정 QR 옮기기', 'sqrShow'], ['🗺 지도 미리 받기', 'toggleTilePrep'], ['⛽ 연료 · BINGO', 'toggleBingo'], ['📻 교신 연습', 'toggleRadioPractice'], ['📻 NPX 채널표', 'toggleNpxTable'], ['👨‍✈️ 부조종사(PM)', 'toggleCrewPm'], ['✈ 협동 비행(🌐 같은 하늘)', 'teamSkyOpen'], ['👥 TEAM WORK', 'toggleTeam'], ['🩺 진단 기록', 'toggleDiag'], ['💡 건의사항', 'toggleFeedback'], ['❓ 도움말', 'toggleHelp']];
// 맨 위 줄 — 3D 화질(종전 3D 버튼 줄의 단추) · 누르면 바뀌고 메뉴는 열린 채(지금 값을 보인다)
const TOOLS_LIVE = [
  ['cycleMap3dQuality', () => { try { const b = document.getElementById('q3d-btn'); return '🖼 ' + (b ? b.textContent : '화질'); } catch (e) { return '🖼 화질'; } }],
];
function _toolsLiveSync(m) {
  TOOLS_LIVE.forEach(([f, lab]) => { const b = m.querySelector(`[data-tool="${f}"]`); if (b) { const t = lab(); if (b.textContent !== t) b.textContent = t; } });
}
function toggleTools(ev) {
  let m = document.getElementById('tools-menu');
  if (m && m.style.display === 'block') { m.style.display = 'none'; return; }
  if (!m) {
    m = document.createElement('div'); m.id = 'tools-menu';
    m.innerHTML = TOOLS_LIVE.map(([f]) => `<button class="sim-btn tools-live" data-tool="${f}" data-live="1"></button>`).join('') +
      TOOLS.map(([t, f]) => `<button class="sim-btn" data-tool="${f}">${t}</button>`).join('');
    document.body.appendChild(m);
    m.addEventListener('click', e => {
      const b = e.target.closest('[data-tool]'); if (!b) return;
      if (!b.dataset.live) m.style.display = 'none';
      try { const fn = window[b.dataset.tool]; if (typeof fn === 'function') fn(); } catch (er) { _swallow(er); }
      if (b.dataset.live) _toolsLiveSync(m);
    });
    document.addEventListener('pointerdown', e => { if (m.style.display === 'block' && !m.contains(e.target) && !e.target.closest('[data-act="toggleTools"]')) m.style.display = 'none'; }, true);
  }
  // 누른 단추 곁에 연다 — 이벤트가 없으면(단추 위임) 지금 보이는 🧰 단추를 찾는다
  const evT = (ev && ev.target) || (window.event && window.event.target);
  const src = (evT && evT.closest && evT.closest('[data-act="toggleTools"]')) || [...document.querySelectorAll('[data-act="toggleTools"]')].find(b => b.offsetParent);
  const r = src ? src.getBoundingClientRect() : { left: 20, top: 60, bottom: 60, right: 200 };
  // 누른 단추가 새 창(SIM Mode 의 3D 창 등 · 00-popout.js)에 있으면 메뉴도 그 창에 연다 — 크기도 그 창 기준
  const view = (src && src.ownerDocument && src.ownerDocument.defaultView) || window;
  if (src && typeof popoutFloatHere === 'function') popoutFloatHere(m, src.ownerDocument);
  _toolsLiveSync(m);
  m.style.maxHeight = ''; m.style.display = 'block'; m.scrollTop = 0;
  const vh = view.innerHeight, mw = m.offsetWidth || 180, mh = m.offsetHeight || 260;
  m.style.left = clamp(r.right - mw, 6, view.innerWidth - mw - 6) + 'px';
  // 아래 자리가 모자라면(지도 창 아래 단추 줄) 단추 위로 연다 — 위아래 모두 모자라면(작은 화면 · 칵핏 모드)
  //   넓은 쪽에 열고 메뉴 안에서 굴린다(스크롤) · 그 자리도 좁으면(240px 아래) 화면 높이 그대로 쓴다
  const below = r.bottom + 4, spB = vh - 6 - below, spA = r.top - 4 - 6;
  if (mh <= spB) m.style.top = below + 'px';
  else if (mh <= spA) m.style.top = (r.top - 4 - mh) + 'px';
  else if (Math.max(spA, spB) >= 240) {
    if (spB >= spA) { m.style.top = below + 'px'; m.style.maxHeight = spB + 'px'; }
    else { m.style.top = '6px'; m.style.maxHeight = spA + 'px'; }
  } else { m.style.top = '6px'; m.style.maxHeight = Math.max(120, vh - 12) + 'px'; }
}

// (인터넷 중계 · 암호 · 직접 통로 — rtcEnc · rtcDec · rtcLinkOpen · rdBus — 는 js/00-link.js 로 옮겼다 · 앱과 휴대 기기 화면 remote.html 이 함께 쓴다)
// ── QR — 만들기(vendor/qrcode.js) · 읽기(BarcodeDetector 가 있으면 그것, 없으면 vendor/jsQR.min.js) — 필요할 때만 읽어 온다 ──
async function qrSvg(text) {
  if (typeof qrcode !== 'function') await libNeed('qr');
  const q = qrcode(0, 'L'); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 4, margin: 3 });
}
async function qrDecode(imgData) {
  if (typeof jsQR !== 'function') await libNeed('qrread');
  const r = jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: 'dontInvert' });
  return r ? r.data : null;
}
let _qrScan = null;
// 카메라로 want 에 맞는 QR 을 찾을 때까지 본다 — host 안에 화면을 띄운다
async function qrScan(host, want = /^SS/) {   // want — 받을 QR 글머리(설정 옮기기 SSET)
  qrScanStop();
  const v = document.createElement('video'); v.setAttribute('playsinline', ''); v.muted = true; v.className = 'rtc-cam';
  host.innerHTML = ''; host.appendChild(v);
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
  v.srcObject = stream; await v.play();
  const st = { stream, stop: false }; _qrScan = st;
  const det = ('BarcodeDetector' in window) ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null;
  const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
  return new Promise((ok, no) => {
    st.reject = no;
    const tick = async () => {
      if (st.stop) return;
      try {
        let txt = null;
        if (det) { const r = await det.detect(v); txt = r && r[0] ? r[0].rawValue : null; }
        else if (v.videoWidth) { cv.width = v.videoWidth; cv.height = v.videoHeight; g.drawImage(v, 0, 0); txt = await qrDecode(g.getImageData(0, 0, cv.width, cv.height)); }
        if (txt && want.test(txt)) { qrScanStop(); host.innerHTML = ''; ok(txt); return; }
      } catch (e) { _swallow(e); }
      setTimeout(tick, 200);
    };
    tick();
  });
}
function qrScanStop() { const st = _qrScan; _qrScan = null; if (!st) return; st.stop = true; try { st.stream.getTracks().forEach(t => t.stop()); } catch (e) { _swallow(e); } }

try { appRegister({ toggleSettings, toggleTools, envMetarNearest, setRowDo, setRowTab }); } catch (e) { _swallow(e); }

// 예전 교관 연결 · 보조 계기판 · ✈ 협동 비행 방(wingRoom — TEAM WORK 같은 하늘로 모음)이 남긴 것을 지운다
try { ['rtcPair', 'iosPanelPage', 'wingRoom'].forEach(k => lsDel(k)); } catch (e) { _swallow(e); }
