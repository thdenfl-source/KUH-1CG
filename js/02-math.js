// ─────────────────────────────────────────────────────────────
// 02-math.js — 수학 유틸·표시 단위
// index.html 에서 분리한 조각. 클래식 스크립트라 전역 스코프를 공유하므로
// 로드 순서가 곧 실행 순서다. 순서를 바꾸면 동작이 달라진다.
// ─────────────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════
// MATH
// ══════════════════════════════════════════════════════
const D2R = Math.PI / 180;
// 단위 — 1 ft = 0.3048 m · 1 NM = 1852 m (최적화 18 · 앱 곳곳의 같은 숫자를 이 이름으로 · FT_PER_NM 은 01b-state-nav.js)
const FT2M = 0.3048, NM2M = 1852;
// 단순화 24 — 짧은 거리의 위경도 ↔ 북 · 동(m) 평면 근사는 이 한 벌만 쓴다(예전에는 파일마다 위도 1° 를 111320 · 110540 으로 섞어 썼다).
//   위도 1° = M_PER_DEG · 경도 1° = M_PER_DEG · cos(위도) — 3D 지도(메르카토르)와 같은 가로세로 비율이라 그린 것과 계산이 맞는다
const M_PER_DEG = 111320, R2D = 180 / Math.PI;
function mPerDegLon(lat) { return M_PER_DEG * Math.cos(lat * D2R); }
function llOffM(lat, lon, n, e) { return [lat + n / M_PER_DEG, lon + e / mPerDegLon(lat)]; }        // (lat, lon) 에서 북 n · 동 e (m) 만큼 간 곳
function llNEm(lat0, lon0, lat, lon) { return [(lat - lat0) * M_PER_DEG, (lon - lon0) * mPerDegLon(lat0)]; }   // (lat0, lon0) → (lat, lon) 의 북 · 동 (m)
// 한국 자기편차 — 현행 AIP AD 2 차트 기준 9°W (MAG = TRUE − VAR).
// 울진·청주·김해 차트에 'MAG VAR 8°W → 9°W' 개정 이력이 명시되어 있다.
// HOVER PAGE 판독(drawHsiHoverPage)에서도 참조하므로 여기서 선언해 TDZ를 피한다.
const RULER_VAR = -9;
// 표시는 자북(°M), 내부 계산·좌표는 진북(대권) 기준을 유지한다.
// 지도의 선·거리는 진북 기하로 그려야 정확하므로 상태값은 바꾸지 않고,
// 화면에 숫자로 보여줄 때와 사용자가 절대 방위를 입력할 때만 변환한다.
const toMag  = t => normA(t - RULER_VAR);   // 진북 → 자북
const toTrue = m => normA(m + RULER_VAR);   // 자북 → 진북
const R_NM = 3440.065;

// ══════════════════════════════════════════════════════
// 표시 단위 설정 (정보 표시용) — PFD 계기는 항공 표준대로 ft/kt/NM 고정
// ══════════════════════════════════════════════════════
let unitAlt = 'ft', unitDist = 'NM', unitSpd = 'kt', unitTemp = 'C';
try {
  unitAlt  = lsGet('unitAlt', null)  || 'ft';
  unitDist = lsGet('unitDist', null) || 'NM';
  unitSpd  = lsGet('unitSpd', null)  || 'kt';
  unitTemp = lsGet('unitTemp', null) || 'C';
} catch(e) { _swallow(e); }
// ── 계기(PFD)용 원시 변환·라벨 헬퍼 (숫자만 반환) ──
const A_CV = () => unitAlt  === 'm'   ? FT2M  : 1;        // ft → 표시
const S_CV = () => unitSpd  === 'kmh' ? 1.852   : 1;        // kt → 표시
const D_CV = () => unitDist === 'km'  ? 1.852   : 1;        // NM → 표시
const A_LBL = () => unitAlt  === 'm'   ? 'M'    : 'FT';
const S_LBL = () => unitSpd  === 'kmh' ? 'KM/H' : 'KT';
const D_LBL = () => unitDist === 'km'  ? 'km'   : 'NM';
const T_LBL = () => unitTemp === 'F'   ? '°F'   : '°C';
const tempCv = c => unitTemp === 'F' ? c * 9/5 + 32 : c;    // °C → 표시
function uTemp(c, dec) {
  if (c === null || c === undefined || isNaN(c)) return '---';
  return tempCv(c).toFixed(dec ?? 0) + T_LBL();
}
// 고도(ft 입력) → 설정 단위 문자열
function uAlt(ft, dec) {
  if (ft === null || ft === undefined || isNaN(ft)) return '---';
  return unitAlt === 'm' ? (ft * FT2M).toFixed(dec ?? 0) + ' m' : Math.round(ft) + ' ft';
}
// 거리(NM 입력) → 설정 단위 문자열
function uDist(nm, dec) {
  if (nm === null || nm === undefined || isNaN(nm)) return '---';
  return unitDist === 'km' ? (nm * 1.852).toFixed(dec ?? 1) + ' km' : nm.toFixed(dec ?? 1) + ' NM';
}
// 속도(kt 입력) → 설정 단위 문자열
function uSpd(kt, dec) {
  if (kt === null || kt === undefined || isNaN(kt)) return '---';
  return unitSpd === 'kmh' ? Math.round(kt * 1.852) + ' km/h' : Math.round(kt) + ' kt';
}
function setUnit(kind, val) {
  if (kind === 'alt')  { unitAlt  = val; lsSet('unitAlt', val); }
  if (kind === 'dist') { unitDist = val; lsSet('unitDist', val); }
  if (kind === 'spd')  { unitSpd  = val; lsSet('unitSpd', val); }
  if (kind === 'temp') { unitTemp = val; lsSet('unitTemp', val); }
  try { drawPFD(); } catch(e) { _swallow(e); }
  try { updateNav(); } catch(e) { _swallow(e); }
  try { updateTerrainCut(); } catch(e) { _swallow(e); }
  try { if (rangeRingsOn) _updateRangeRings(); } catch(e) { _swallow(e); }
}
function normA(a)  { return ((a % 360) + 360) % 360; }
// lo ~ hi 사이로 — Math.max(lo, Math.min(hi, v)) 와 똑같다(최적화 17 · 앱 곳곳에 400번 넘게 풀어 쓰던 것)
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
// 점 표 [[x, y], …](x 오름차순)에서 x 의 y — 사이는 곧게 · 끝 밖은 끝 값(교범 도표 한 줄을 읽을 때)
function tblLerp(T, x) {
  if (!(x > T[0][0])) return T[0][1];
  for (let i = 1; i < T.length; i++) if (x <= T[i][0]) return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0]);
  return T[T.length - 1][1];
}
function normAS(a) { a = normA(a); return a > 180 ? a - 360 : a; }
function fmtA(a)   { return normA(Math.round(a)).toString().padStart(3,'0'); }

function bearing(la1,lo1,la2,lo2) {
  const f1=la1*D2R, f2=la2*D2R, dl=(lo2-lo1)*D2R;
  return normA(Math.atan2(Math.sin(dl)*Math.cos(f2),
    Math.cos(f1)*Math.sin(f2)-Math.sin(f1)*Math.cos(f2)*Math.cos(dl))*(180/Math.PI));
}
function distance(la1,lo1,la2,lo2) {
  const f1=la1*D2R,f2=la2*D2R,df=(la2-la1)*D2R,dl=(lo2-lo1)*D2R;
  const a=Math.sin(df/2)**2+Math.cos(f1)*Math.cos(f2)*Math.sin(dl/2)**2;
  return R_NM*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
}
function destPoint(lat, lon, brg, distNM) {
  const d = distNM / R_NM;
  const b = brg * D2R;
  const φ1 = lat * D2R, λ1 = lon * D2R;
  const φ2 = Math.asin(Math.sin(φ1)*Math.cos(d) + Math.cos(φ1)*Math.sin(d)*Math.cos(b));
  const λ2 = λ1 + Math.atan2(Math.sin(b)*Math.sin(d)*Math.cos(φ1), Math.cos(d)-Math.sin(φ1)*Math.sin(φ2));
  return [φ2/D2R, λ2/D2R];
}
// ── 해 · 달 자리(낮은 정밀도 — 1° 안팎) — 29c-sky.js 하늘 · 눈부심 · 바다 반짝임 · 달빛(NVG) ──
// astroSun(date, lat, lon) → { az(° · 북 0 · 시계 방향), el(°) }
function _astroJd(d) { return d.getTime() / 864e5 + 2440587.5; }
function _astroAzEl(ra, dec, d, lat, lon) {
  const T = _astroJd(d) - 2451545.0, gmst = (280.46061837 + 360.98564736629 * T) % 360, ha = (gmst + lon - ra) * D2R;
  const la = lat * D2R, de = dec * D2R;
  const el = Math.asin(Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(de) * Math.cos(la) - Math.sin(la) * Math.cos(ha));
  return { az: (az * R2D + 360) % 360, el: el * R2D };
}
function _astroRaDec(lamDeg, betaDeg = 0) {
  const e = 23.439 * D2R, l = lamDeg * D2R, b = betaDeg * D2R;
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
  return { ra: (ra * R2D + 360) % 360, dec: Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l)) * R2D };
}
function _astroSunLam(d) { const n = _astroJd(d) - 2451545.0, L = 280.46 + 0.9856474 * n, g = (357.528 + 0.9856003 * n) * D2R; return L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g); }
function astroSun(d, lat, lon) { const q = _astroRaDec(_astroSunLam(d)); return _astroAzEl(q.ra, q.dec, d, lat, lon); }
// astroMoon(date, lat, lon) → { az, el, illum(0 그믐 ~ 1 보름), age(일) }
function astroMoon(d, lat, lon) {
  const n = _astroJd(d) - 2451545.0;
  const L = 218.316 + 13.176396 * n, M = (134.963 + 13.064993 * n) * D2R, F = (93.272 + 13.22935 * n) * D2R;
  const q = _astroRaDec(L + 6.289 * Math.sin(M), 5.128 * Math.sin(F));
  const age = ((_astroJd(d) - 2451550.1) % 29.530588 + 29.530588) % 29.530588;
  return Object.assign(_astroAzEl(q.ra, q.dec, d, lat, lon), { illum: (1 - Math.cos(age / 29.530588 * 2 * Math.PI)) / 2, age });
}
// ── 일출·일몰·시민박명 (NOAA sunrise equation) ──
// lat/lon(십진도), date(대상 날짜) → {rise,set,dawn,dusk} Date | null(백야·극야)
function _sunTimes(lat, lon, date) {
  const dayMs = 86400000;
  const jdate = Math.floor(date.getTime() / dayMs) + 2440587.5;   // 해당 날짜 00:00 UTC
  const n = Math.ceil(jdate - 2451545.0 + 0.0008);
  const Jstar = n + (-lon) / 360;                                  // lw = -lon(서경 +)
  const M = (357.5291 + 0.98560028 * Jstar) % 360;
  const C = 1.9148*Math.sin(M*D2R) + 0.0200*Math.sin(2*M*D2R) + 0.0003*Math.sin(3*M*D2R);
  const lam = (M + C + 180 + 102.9372) % 360;
  const Jt = 2451545.0 + Jstar + 0.0053*Math.sin(M*D2R) - 0.0069*Math.sin(2*lam*D2R);
  const sinDec = Math.sin(lam*D2R) * Math.sin(23.44*D2R);
  const dec = Math.asin(sinDec);
  const ev = altDeg => {
    const cosW = (Math.sin(altDeg*D2R) - Math.sin(lat*D2R)*sinDec) / (Math.cos(lat*D2R)*Math.cos(dec));
    if (cosW > 1 || cosW < -1) return null;
    const w = Math.acos(cosW) * R2D;
    return { rise: Jt - w/360, set: Jt + w/360 };
  };
  const toDate = J => new Date((J - 2440587.5) * dayMs);
  const sun = ev(-0.833), civ = ev(-6);
  return {
    rise: sun ? toDate(sun.rise) : null,
    set:  sun ? toDate(sun.set)  : null,
    dawn: civ ? toDate(civ.rise) : null,
    dusk: civ ? toDate(civ.set)  : null,
  };
}
function arcPoints(fromLat, fromLon, toLat, toLon, clat, clon, dir, n) {
  n = n || 32;
  const bFrom = bearing(clat, clon, fromLat, fromLon);
  const bTo   = bearing(clat, clon, toLat,   toLon);
  const r     = (distance(clat, clon, fromLat, fromLon) + distance(clat, clon, toLat, toLon)) / 2;
  if (r < 0.1) return [[toLat, toLon]];
  let sweep = bTo - bFrom;
  if (dir === 'R') { if (sweep <= 0) sweep += 360; }
  else             { if (sweep >= 0) sweep -= 360; }
  const pts = [];
  for (let i = 0; i <= n; i++) {
    pts.push(destPoint(clat, clon, normA(bFrom + sweep * (i / n)), r));
  }
  return pts;
}
// 비행계획을 그릴 점(위경도) — 아크 다리(wps[i].arc · DME 아크 · RF)는 원호 그대로(MAP 의 항로선 · arcPoints 와 같은 길).
//   MFD · GNS 430 · CN-235 · S-92 · 임무 지도처럼 캔버스에 항로를 그리는 곳은 두 점을 직선으로 잇지 말고 이것을 쓴다.
// fplLegPts(wps, i) — i-1 → i 한 다리 · fplPathPts(wps, i0) — i0 번째부터 끝까지 한 줄(좌표 없는 점은 건너뛴다)
function fplLegPts(wps, i, n = 24) {
  const a = wps[i - 1], b = wps[i];
  if (!a || !b) return [];
  return b.arc ? arcPoints(a.lat, a.lon, b.lat, b.lon, b.arc.clat, b.arc.clon, b.arc.dir, n) : [[a.lat, a.lon], [b.lat, b.lon]];
}
function fplPathPts(wps, i0 = 0, n = 24) {
  const out = [];
  for (let i = Math.max(0, i0); i < wps.length; i++) {
    const w = wps[i], p = wps[i - 1];
    if (!w || !Number.isFinite(w.lat) || !Number.isFinite(w.lon)) continue;
    const arc = i > i0 && w.arc && p && Number.isFinite(p.lat) ? fplLegPts(wps, i, n) : null;
    if (arc && arc.length > 1) out.push(...arc.slice(1)); else out.push([w.lat, w.lon]);
  }
  return out;
}
function crossTrack(la1,lo1,la2,lo2,laA,loA) {
  const d13=distance(la1,lo1,laA,loA);
  const t12=bearing(la1,lo1,la2,lo2)*D2R;
  const t13=bearing(la1,lo1,laA,loA)*D2R;
  return Math.asin(Math.sin(d13/R_NM)*Math.sin(t13-t12))*R_NM;
}

