'use strict';
// ══════════════════════════════════════════════════════
// 03c-pfd-svs.js — ⑲ SVS(합성 시야) — 흰수리 PFD 자세계의 하늘 · 땅 위에 앞쪽 지형 윤곽을 그린다(03b-pfd-draw.js drawAI 'aiTerrain' 걸이)
//   기수 방향 ±48° 를 3° 마다 · 150m ~ 30km 를 24 걸음으로 짚어(05-gps.js terrainFtAt — 3D 지도와 같은 지형 자료) 그 방향의
//   가장 높이 보이는 각(지구 곡률 · 대기 굴절 0.87 포함)을 잇는다 — 자세계와 같은 눈금(1° = 같은 px)이라 산 꼭대기가 실제 그 각에 선다
//   색: 땅 초록 갈색 · 바다 남색 · 꼭대기가 내 고도 − 500ft 위면 주황 · 내 고도 위면 빨강(HTAWS 색과 같은 뜻)
//   0.5초마다 다시 짚는다(움직임 · 기수를 크게 돌리면 곧바로) · 지형 자료가 아직 없는 방향은 그리지 않는다(평평한 땅 · 하늘 그대로)
//   ⚙ 설정 → 화면 'PFD SVS 지형' 으로 켜고 끈다(흰수리만 · 처음 켬)
// ══════════════════════════════════════════════════════
const SVS_KEY = 'pfdSvs', SVS_AZ = 48, SVS_STEP = 3, SVS_N = 24, SVS_D0 = 150, SVS_D1 = 30000, SVS_REFR = 0.87, SVS_RE = 6371000;
const svs = { on: lsGet(SVS_KEY, '1') !== '0', prof: null, t: 0, lat: null, lon: null, hdg: null, alt: null };

function svsActive() { return svs.on && acExact('aw189'); }
// 한 방향(참방위 brg)의 가장 높이 보이는 각(°) · 그 방향 가장 높은 땅(ft) · 바다인가 · 자료가 있었나
function svsRay(lat, lon, altFt, brg) {
  const b = brg * D2R, cn = Math.cos(b), se = Math.sin(b), k = Math.pow(SVS_D1 / SVS_D0, 1 / (SVS_N - 1));
  let eMax = -90, tMax = -1e9, land = false, got = 0;
  for (let i = 0, d = SVS_D0; i < SVS_N; i++, d *= k) {
    const [la, lo] = llOffM(lat, lon, d * cn, d * se);
    let t = null; try { t = terrainFtAt(la, lo); } catch (e) { t = null; }
    if (t == null) continue;
    got++;
    if (t > 5) land = true;
    const drop = d * d / (2 * SVS_RE) * SVS_REFR;   // 지구 곡률(m)
    const e = Math.atan2((t - altFt) * FT2M - drop, d) * R2D;
    if (e > eMax) eMax = e;
    if (t > tMax) tMax = t;
  }
  return { e: eMax, t: tMax, land, ok: got >= SVS_N / 3 };
}
function svsProfile(force) {
  const now = performance.now();
  const moved = svs.lat == null || Math.hypot((S.lat - svs.lat) * M_PER_DEG, (S.lon - svs.lon) * mPerDegLon(S.lat)) > 120 ||
    Math.abs(((S.hdg - svs.hdg + 540) % 360) - 180) > 4 || Math.abs(S.alt - svs.alt) > 60;
  if (!force && svs.prof && now - svs.t < 500 && !moved) return svs.prof;
  const P = [];
  for (let a = -SVS_AZ; a <= SVS_AZ; a += SVS_STEP) P.push({ a, ...svsRay(S.lat, S.lon, S.alt || 0, (S.hdg || 0) + a) });
  svs.prof = P; svs.t = now; svs.lat = S.lat; svs.lon = S.lon; svs.hdg = S.hdg; svs.alt = S.alt;
  return P;
}
function svsCol(p, alt) { return !p.land ? '#1f3d66' : p.t > alt ? '#c0281e' : p.t > alt - 500 ? '#c98a12' : null; }
appHook('aiTerrain', (g, skyY, ppd, w, h) => {
  if (!svsActive()) return;
  const P = svsProfile(); if (!P.some(p => p.ok && p.land)) return;   // 둘레가 모두 바다거나 자료가 없으면 그대로(평평한 땅)
  const alt = S.alt || 0, bot = h * 2;
  // 한 칸씩 — 윤곽 아래를 채운다(땅 초록 갈색 → 아래로 어둡게 · 바다 남색)
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i]; if (!a.ok || !b.ok) continue;
    const x0 = a.a * ppd, x1 = b.a * ppd, y0 = skyY - a.e * ppd, y1 = skyY - b.e * ppd;
    const land = a.land || b.land, gr = g.createLinearGradient(0, Math.min(y0, y1), 0, Math.min(y0, y1) + h * 0.6);
    if (land) { gr.addColorStop(0, '#7a8a4a'); gr.addColorStop(0.35, '#5d5a32'); gr.addColorStop(1, '#4a3a22'); }
    else { gr.addColorStop(0, '#2a5a8a'); gr.addColorStop(1, '#173251'); }
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(x0, bot); g.lineTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x1, bot); g.closePath(); g.fill();
  }
  // 윤곽선 — 위험 색은 굵게
  g.lineWidth = 2;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i]; if (!a.ok || !b.ok) continue;
    const c = svsCol(a.t > b.t ? a : b, alt);
    g.strokeStyle = c || 'rgba(230,240,210,0.75)'; g.lineWidth = c && c !== '#1f3d66' ? 3 : 1.4;
    g.beginPath(); g.moveTo(a.a * ppd, skyY - a.e * ppd); g.lineTo(b.a * ppd, skyY - b.e * ppd); g.stroke();
  }
  // 지평선은 그 위에 다시(SVS 에서도 0° 선은 보인다)
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(-w * 2, skyY); g.lineTo(w * 2, skyY); g.stroke();
});
function svsToggle(v) { svs.on = v === undefined ? !svs.on : !!v; lsSet(SVS_KEY, svs.on ? '1' : '0'); svs.prof = null; return svs.on; }
appReady(() => setRowAdd({ id: 'svs', t: 'PFD SVS 지형(흰수리)', cat: 'view', tog: 1, get: () => svs.on, do: v => svsToggle(v),
  sub: '자세계 뒤에 앞쪽 지형 윤곽 — 내 고도 위 빨강 · 500ft 안 주황 · 바다 남색' }, 'rings'));   // 33-train4.js 가 뒤에 읽힌다
