'use strict';
// ══════════════════════════════════════════════════════
// 33c-tfcapt.js — ⑳ 공항 이착륙 교통(33-train4.js traffic 에 함께 — TCAS TA · RA · 지도 · 3D 모형이 그대로 본다)
//   가까운 공항(25NM 안 · 활주로 1,200m 넘는 곳)에 고정익(CN-235 모형) 도착 · 출발을 띄운다 — ENV 교통량과 따로 센다(t.apt2)
//     도착: 활주로 연장선 10NM · 3° 강하각(NM 당 318ft)에서 140kt → 3NM 부터 120kt · 접지 뒤 감속해 사라진다
//     출발: 활주로 끝에서 가속 · 100kt 에 이륙 · 1,500fpm 상승 · 3,000ft AGL 에서 ±40° 돌아 15NM 밖에서 사라진다
//   도착은 2분 · 출발은 2분 30초마다(동시에 도착 둘 · 출발 하나까지) · 바람이 있으면 맞바람 쪽 활주로로
//   위치 보고(무전) — 내 기체 8NM 안이면 'final' · 'departing' 한 번(33-train4.js 장주 보고와 같은 말투)
//   켜기: 🎬 시나리오 → 🚨 비상절차(교관) '🛬 공항 이착륙 교통' · ⚙ 설정 → 화면(처음 꺼짐)
// ══════════════════════════════════════════════════════
const TFA_KEY = 'tfcApt', TFA_NM = 25, TFA_RWY_M = 1200, TFA_GS_FT_NM = 318, TFA_ARR_S = 120, TFA_DEP_S = 150;
const tfa = { on: lsGet(TFA_KEY, '0') === '1', arrT: 0, depT: 0, seq: 9000, apt: null, sayT: 0 };

// 가까운 공항의 활주로 하나(맞바람 쪽 끝을 a 로) — { ap, a:[lat,lon], b:[lat,lon], hdg, len(m), id }
function tfaRunway(lat = S.lat, lon = S.lon) {
  let best = null, bd = TFA_NM;
  for (const ap of (typeof RUNWAYS !== 'undefined' ? RUNWAYS : [])) for (const r of (ap.rwys || [])) {
    const [n, e] = llNEm(r.a[0], r.a[1], r.b[0], r.b[1]), len = Math.hypot(n, e); if (len < TFA_RWY_M) continue;
    const mid = [(r.a[0] + r.b[0]) / 2, (r.a[1] + r.b[1]) / 2], [dn, de] = llNEm(lat, lon, mid[0], mid[1]), d = Math.hypot(dn, de) / NM2M;
    if (d < bd) { bd = d; best = { ap, r, n, e, len }; }
  }
  if (!best) return null;
  let a = best.r.a, b = best.r.b, hdg = (Math.atan2(best.e, best.n) * R2D + 360) % 360;
  const ids = String(best.r.id || '').split('/');
  let id = ids[0] || '';
  const wd = typeof windDir === 'number' ? windDir : null, ws = typeof windSpd === 'number' ? windSpd : 0;
  if (wd != null && ws > 3 && Math.cos((wd - hdg) * D2R) < 0) { [a, b] = [b, a]; hdg = (hdg + 180) % 360; id = ids[1] || id; }   // 뒷바람이면 반대쪽
  return { ap: best.ap, a, b, hdg, len: best.len, id, el: best.ap.elev || 0 };
}
function _tfaCs(t) { return `Korean air ${String(t.id % 1000).split('').join(' ')}`; }
function _tfaSay(t, what) {
  const now = Date.now(); if (now - tfa.sayT < 8000) return;
  const [n, e] = llNEm(S.lat, S.lon, t.lat, t.lon); if (Math.hypot(n, e) / NM2M > 8) return;
  tfa.sayT = now;
  const rw = t.rwy ? `runway ${t.rwy.replace(/^0/, '').split('').join(' ').replace('L', 'left').replace('R', 'right').replace('C', 'center')}` : '';
  const txt = `${t.apt} traffic, ${_tfaCs(t)}, ${what} ${rw}`;
  try { speak(txt); } catch (er) { _swallow(er); }
  try { fdrNote(`교통 위치 보고 — ${_tfaCs(t)} ${what}`); } catch (er) { _swallow(er); }
}
function tfaSpawn(kind, R = tfaRunway()) {
  if (!R) return null;
  const base = { id: ++tfa.seq, ac: 'cn235', apt2: kind, apt: R.ap.apt, rwy: R.id, R, mode: kind, bnk: 0, pit: 0, st: 'OT', said: false };
  let t;
  if (kind === 'arr') {
    const d = 10 * NM2M, back = (R.hdg + 180) * D2R, [la, lo] = llOffM(R.a[0], R.a[1], d * Math.cos(back), d * Math.sin(back));
    t = Object.assign(base, { lat: la, lon: lo, alt: R.el + 50 + 10 * TFA_GS_FT_NM, hdg: R.hdg, spd: 140, vs: -700 });
  } else t = Object.assign(base, { lat: R.a[0], lon: R.a[1], alt: R.el, hdg: R.hdg, spd: 0, vs: 0, turn: (Math.random() < 0.5 ? -1 : 1) * (20 + Math.random() * 20), gone: false });
  traffic.push(t);
  return t;
}
// 한 걸음(33-train4.js trafficStep 이 자리 · 고도를 옮기기 전에)
appHook('tfcStep', (t, dt) => {
  const R = t.R;
  if (t.mode === 'arr') {
    const [n, e] = llNEm(t.lat, t.lon, R.a[0], R.a[1]), dist = Math.hypot(n, e) / NM2M, along = (n * Math.cos(R.hdg * D2R) + e * Math.sin(R.hdg * D2R)) / NM2M;
    if (along > 0.05 && !t.land) {
      // 연장선으로 끌어당기며(옆으로 어긋난 만큼 · 30° 까지) 3° 길로 내려간다
      const xt = (-n * Math.sin(R.hdg * D2R) + e * Math.cos(R.hdg * D2R)) / NM2M;   // 연장선에서 오른쪽(+) NM
      t.hdg = (R.hdg + clamp(xt * 60, -30, 30) + 360) % 360;
      t.spd = dist > 3 ? 140 : Math.max(120, t.spd - 3 * dt);
      const want = R.el + 50 + dist * TFA_GS_FT_NM;
      t.vs = clamp(-t.spd * 101.27 * Math.tan(3 * D2R) + (want - t.alt) * 0.5, -1500, 300);
      t.pit = -2;
      if (dist < 5 && !t.said) { t.said = true; _tfaSay(t, 'final'); }
    } else {
      t.land = true; t.hdg = R.hdg; t.pit = 0;
      if (t.alt > R.el + 1) t.vs = -300; else { t.alt = R.el; t.vs = 0; t.spd = Math.max(0, t.spd - 6 * dt); }
      if (t.spd < 25) t.gone = true;
    }
  } else {
    if (t.spd < 130) t.spd = Math.min(130, t.spd + 4 * dt);
    const agl = t.alt - R.el;
    t.vs = t.spd < 100 ? 0 : agl < 3000 ? 1500 : 0;
    t.pit = t.vs > 0 ? 7 : 0;
    if (agl > 400 && !t.said) { t.said = true; _tfaSay(t, 'departing'); }
    if (agl >= 2900 && !t.turned) { t.turned = true; t.hdg = (R.hdg + t.turn + 360) % 360; }
    const [n, e] = llNEm(R.a[0], R.a[1], t.lat, t.lon); if (Math.hypot(n, e) / NM2M > 15) t.gone = true;
  }
});
// 띄우고 지운다(trafficStep 끝에서 · 시뮬 시간)
appHook('tfcTick', dt => {
  for (let i = traffic.length - 1; i >= 0; i--) if (traffic[i].apt2 && (traffic[i].gone || !tfa.on)) traffic.splice(i, 1);
  if (!tfa.on || !(dt > 0)) return;
  tfa.arrT -= dt; tfa.depT -= dt;
  const R = tfaRunway(); tfa.apt = R ? R.ap.apt : null; if (!R) return;
  const n = k => traffic.filter(t => t.apt2 === k).length;
  if (tfa.arrT <= 0) { tfa.arrT = TFA_ARR_S; if (n('arr') < 2) tfaSpawn('arr', R); }
  if (tfa.depT <= 0) { tfa.depT = TFA_DEP_S; if (n('dep') < 1) tfaSpawn('dep', R); }
});
function tfaToggle(v) {
  tfa.on = v === undefined ? !tfa.on : !!v; lsSet(TFA_KEY, tfa.on ? '1' : '0');
  tfa.arrT = 0; tfa.depT = 20;   // 켜면 도착 하나를 바로 · 출발은 20초 뒤
  const R = tfaRunway();
  uiToast(tfa.on ? `🛬 공항 이착륙 교통 — 켬${R ? ` (${R.ap.apt} RWY ${R.id})` : ' · 25NM 안에 공항이 없습니다'}` : '🛬 공항 이착륙 교통 — 끔', tfa.on ? 'ok' : '');
  return tfa.on;
}
try { appRegister({ tfaToggle }); } catch (e) { _swallow(e); }
SCN_EMG.push(['🛬 공항 이착륙 교통(도착 · 출발 — TCAS)', 'tfaToggle', () => tfa.on ? `ON${tfa.apt ? ' ' + tfa.apt : ''}` : 'OFF']);
setRowAdd({ id: 'tfcApt', t: '공항 이착륙 교통', cat: 'view', tog: 1, get: () => tfa.on, do: v => tfaToggle(v),
  sub: '가까운 공항(25NM)에 고정익 도착 · 출발 — TCAS TA · RA 연습(ENV 교통량과 따로)' }, 'rings');
