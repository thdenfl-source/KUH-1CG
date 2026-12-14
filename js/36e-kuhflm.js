'use strict';
// ══════════════════════════════════════════════════════
// 36e-kuhflm.js — 흰수리(KUH-1CG) 비행교범 도표 셈(사용자가 올린 교범 도표 정리 자료 — FLM 4.6 · 6.5 · 1.2 · 5.24)
//   ① W/B CALC — 종(STA in) · 횡(BL in) 무게중심 · 한계 도표 · PERF 총중량에 넣기(CDU PERF 'W/B' 탭)
//   ② EAFT(E-AUX 외부 보조연료탱크) — 장착은 CDU Fuel Configuration 의 E-AUX(18-system.js fuelCfg.eaux) 하나:
//        하드웨어 806 lb(탱크 458.6 + 지지대 · 페어링 347.4) · 연료(가용 압력식 1,120 · 중력식 1,158 lb · 팔 252.0 in) ·
//        VNE 130 · 무동력 110 KIAS(FLM 1.2.1 그림 1 · 14c-simrotor.js simVneLim) · 착빙 조건 비행 금지 알림
//      W/B 의 연료는 가용(지시) 연료 — 불가용 연료(기내 109 · EAFT 1기 16 lb)는 빼고 셈한다(교범 — 비행 계획 · W/B 는 가용 연료 기준)
//   ③ 7-18 속도 수정 — 교범 관례 'CAS = IAS + 수정'. SIM 의 속도(CAS)에서 수정을 빼 PFD 속도계에 보인다(03b drawSpeedTape)
//        상승(<1,700 · >1,700fpm) · 강하 · 급강하 · 자동회전(레버를 내려 토크가 거의 없을 때) — 승강률로 이어 붙인다
//   ④ ATF/ETF 토크 계수 — 엔진 노후로 가용 토크가 줄어든 비(TR). PERF MTA · SIM 가용 토크(01-state.js mtaNow)에 곱한다
//   ⑤ 블레이드 실속 시작 속도 — 경사 · 총중량 · 밀도고도로 줄어든다(PERF Cruise · MFD) · SIM 은 경사 10° 넘어 후퇴익 실속에 이어진다
//   ⑥ PERF 보완 — MTA 10 · 2.5분 표 · 바퀴 높이 · 최대 호버 높이 · 착빙 · 항력 ΔF · 순항 훑기(END · RANGE · Vh · OEI 속도) · VNE 동력/무동력 · 연료 흐름
//   숫자는 올린 자료의 근사식 그대로(교범 그림 한 예제에 맞춘 것 — ATF 곡선 · 실속식 · 기본중량 팔은 '예시'). 실제 운용은 교범 · 그 기체 W&B 로
// ══════════════════════════════════════════════════════
const KUH_WB = {
  minGw: 12240, maxInt: 19200, maxExt: 19700,
  fwd: [[12240, 189.0], [14881, 177.2]], aft: [[12240, 189.0], [13263, 195.3]],   // 종 한계(무게 → STA in) — 끝 밖은 끝 값
  latL: -3.15, latCau: 3.15, latR: 3.54,                                          // 횡 한계(BL in) — 오른쪽 +3.15 넘으면 주의(호이스트 경계)
  arm: { pilot: [76.9, 20.3], copilot: [76.9, -19.5], crewHoist: [160.0, 41.3],
         r2: [144.8, -18.0], r3: [197.4, 0], r4: [242.4, 0], r5: [271.5, 0], cD: [144.8, 0], cE: [197.4, 0], cF: [255.0, 0], hoist: [164.6, 56.4],   // 호이스트 인양 하중 팔 STA 164.6 · BL +56.4 in(FLM 5.23 6절 · 100~600 lb)
         fFwd: [133.6, 0], fMain: [180.1, 0], fAft: [220.4, 0], fF5: [241.2, 0], eaft: [252.0, 0] },
  // 칸(키 · 이름 · 한 번 누름) — 기본중량 · 팔은 그 기체 W&B 표 값으로 고쳐 쓴다
  rows: [['basic', 'BASIC', 10], ['basicArm', 'B.ARM', 0.1], ['pilot', 'PILOT', 10], ['copilot', 'COPLT', 10], ['crewHoist', 'CREW', 10],
         ['r2', 'ROW 2', 50], ['r3', 'ROW 3', 50], ['r4', 'ROW 4', 50], ['r5', 'ROW 5', 50],
         ['cD', 'CRG D', 50], ['cE', 'CRG E', 50], ['cF', 'CRG F', 50], ['hoist', 'HST LD', 50]],   // CRG — 화물 칸 D · E · F · HST — 호이스트
};
const KUH_WB_DEF = { basic: 12068, basicArm: 186.5, basicLat: 0, pilot: 200, copilot: 200, crewHoist: 0, r2: 0, r3: 200, r4: 200, r5: 0, cD: 0, cE: 0, cF: 0, hoist: 0, ext: false, fob: null };
// fob — W&B 에 넣은 연료(lb). null 이면 FQMS FOB 그대로(FOB SYNC). 넣은 값이 FQMS 와 50 lb 넘게 다르면 'FOB SYNC NEEDED'(CDU 메뉴 트리 PERF > W&B > Fuel)
const KUH_FOB_TOL = 50;
const kuhWb = Object.assign({}, KUH_WB_DEF);
const kuhFlm = { atf: 1.0, ias: true };   // ATF/ETF 토크 계수 · 7-18 속도 수정(PFD)
try { const v = lsJson('kuhWb', null); if (v && typeof v === 'object') Object.assign(kuhWb, v); } catch (e) { _swallow(e); }
try { const v = lsJson('kuhFlm', null); if (v && typeof v === 'object') Object.assign(kuhFlm, v); } catch (e) { _swallow(e); }

// E-AUX(EAFT)를 달았나 — 흰수리만(다른 기종은 이 탱크가 없다)
function kuhEaftOn() { return !!KUH_HUMS && !!fuelCfg.eaux; }

// ── ① W/B ──
function kuhCgLim(gw) { return { fwd: tblLerp(KUH_WB.fwd, gw), aft: tblLerp(KUH_WB.aft, gw) }; }
// 지금 연료(탱크마다 — 18-system.js fuel)로 총중량 · 종횡 무게중심 · ZFW · 한계
function kuhWbCalc(o = kuhWb) {
  const A = KUH_WB.arm, eaft = kuhEaftOn(), F = fuel;
  const it = [[o.basic, o.basicArm, o.basicLat || 0]];
  ['pilot', 'copilot', 'crewHoist', 'r2', 'r3', 'r4', 'r5', 'cD', 'cE', 'cF', 'hoist'].forEach(k => it.push([+o[k] || 0, A[k][0], A[k][1]]));
  if (eaft) it.push([TUNE.kuhFlm.eaft.hw, A.eaft[0], A.eaft[1]]);
  appHookPipe('kuhWbItems', it, o);   // 걸이 'kuhWbItems' — 임무 장비 · 패스트로프 인원 · 탁자([무게, 종 팔, 횡 팔] — 36m-kuhsys6.js)
  const sum = L => L.reduce((s, [w, x, y]) => ({ w: s.w + w, x: s.x + w * x, y: s.y + w * y }), { w: 0, x: 0, y: 0 });
  const z = sum(it);
  const fu = [[F.fwd, A.fFwd[0], 0], [fuelInd('ft1') + fuelInd('ft2'), A.fMain[0], 0], [F.aft, A.fAft[0], 0], [F.f5, A.fF5[0], 0]];   // 가용(지시) 연료
  if (eaft) fu.push([fuelAux(), A.eaft[0], 0]);
  // FOB 를 손으로 넣었으면 — 셀마다 같은 비율로(셀 나눔은 FQMS 를 따른다)
  const fqms = fu.reduce((a, r) => a + r[0], 0);
  if (o.fob != null && fqms > 0) fu.forEach(r => { r[0] *= o.fob / fqms; });
  const t = sum(it.concat(fu)), gw = t.w, lim = kuhCgLim(gw);
  const long = t.x / Math.max(1, gw), lat = t.y / Math.max(1, gw);
  const maxGw = kuhGwMax(o);
  const wtOk = gw >= KUH_WB.minGw && gw <= maxGw, longOk = long >= lim.fwd - 1e-6 && long <= lim.aft + 1e-6;
  const latSt = lat < KUH_WB.latL || lat > KUH_WB.latR ? 'EXCEED' : lat > KUH_WB.latCau ? 'CAUTION' : 'SAFE';
  const fobNeed = o.fob != null && Math.abs(o.fob - fqms) > KUH_FOB_TOL;
  return { gw, long, lat, zfw: z.w, zfwLong: z.x / Math.max(1, z.w), zfwLat: z.y / Math.max(1, z.w), fuel: gw - z.w,
           fwd: lim.fwd, aft: lim.aft, maxGw, wtOk, longOk, latSt, ok: wtOk && longOk && latSt !== 'EXCEED', eaft, fqms, fobNeed };
}
function _kuhFlmSave() { lsSetJson('kuhWb', kuhWb); lsSetJson('kuhFlm', kuhFlm); }
function _kuhFlmRedraw() { try { cduRerender(); } catch (e) { _swallow(e); } try { sysDraw(); } catch (e) { _swallow(e); } }
function kuhWbSet(k, d) {
  if (!(k in KUH_WB_DEF) || k === 'ext') return;
  const lim = k === 'basic' ? [9000, 15000] : k === 'basicArm' ? [175, 200] : k === 'hoist' ? [0, 600] : [0, 2000];
  kuhWb[k] = clamp(Math.round(((+kuhWb[k] || 0) + Number(d || 0)) * 10) / 10, lim[0], lim[1]);
  _kuhFlmSave(); _kuhFlmRedraw();
}
function kuhWbExt() { kuhWb.ext = !kuhWb.ext; _kuhFlmSave(); _kuhFlmRedraw(); }
// W&B 연료 — ±(lb) 로 넣고(FQMS 와 다르면 FOB SYNC NEEDED) · FOB SYNC 로 FQMS 값에 맞춘다
function kuhWbFob(d) { const now = kuhWb.fob != null ? kuhWb.fob : kuhWbCalc().fqms; kuhWb.fob = clamp(Math.round(now + Number(d || 0)), 0, 6000); _kuhFlmSave(); _kuhFlmRedraw(); }
function kuhWbFobSync() { kuhWb.fob = null; _kuhFlmSave(); _kuhFlmRedraw(); }
function kuhWbReset() { Object.assign(kuhWb, KUH_WB_DEF); _kuhFlmSave(); _kuhFlmRedraw(); }
// W/B 총중량을 PERF 무게(이륙중량)로 — 그 뒤 탄 연료만큼 줄어든다(18-system.js kuhFuelBurnLb 가 새 기준을 잡는다)
function kuhWbApply() {
  CDU_PERF.perfData.weight = String(Math.round(kuhWbCalc().gw));
  _kuhFlmRedraw();
}
// 종 한계 도표(SVG) — 가로 STA 174~198 in · 세로 12,000~20,000 lb · ZFW → 지금(연료 몫) 선
function _kuhCgSvg(R) {
  const W = 360, H = 150, X = v => 30 + (v - 174) / 24 * (W - 38), Y = v => H - 16 - (v - 12000) / 8000 * (H - 26);
  const env = [[189.0, 12240], [177.2, 14881], [177.2, 19200], [195.3, 19200], [195.3, 13263]].map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join(' ');
  const c = R.ok ? (R.latSt === 'CAUTION' ? '#ffb000' : '#3ad13a') : '#ff3030';
  let s = `<svg viewBox="0 0 ${W} ${H}" style="display:block;width:100%;height:auto;background:#05090c;border:1px solid #1d252c;border-radius:3px">`;
  [176, 180, 184, 188, 192, 196].forEach(v => { s += `<line x1="${X(v)}" y1="${Y(12000)}" x2="${X(v)}" y2="${Y(20000)}" stroke="#14202a"/><text x="${X(v)}" y="${H - 5}" fill="#678" font-size="8" text-anchor="middle">${v}</text>`; });
  [13000, 15000, 17000, 19000].forEach(v => { s += `<line x1="${X(174)}" y1="${Y(v)}" x2="${X(198)}" y2="${Y(v)}" stroke="#14202a"/><text x="${X(174) - 2}" y="${Y(v) + 3}" fill="#678" font-size="8" text-anchor="end">${v / 1000}k</text>`; });
  s += `<polygon points="${env}" fill="rgba(47,224,224,0.08)" stroke="#2fe0e0" stroke-width="1.5"/>`;
  s += `<line x1="${X(177.2)}" y1="${Y(19700)}" x2="${X(195.3)}" y2="${Y(19700)}" stroke="#2fe0e0" stroke-dasharray="4,3"/><text x="${X(177.2) + 2}" y="${Y(19700) - 2}" fill="#2fe0e0" font-size="8">EXT 19,700</text>`;
  s += `<line x1="${X(R.zfwLong)}" y1="${Y(R.zfw)}" x2="${X(R.long)}" y2="${Y(R.gw)}" stroke="#9ab" stroke-dasharray="2,2"/>`;
  s += `<circle cx="${X(R.zfwLong)}" cy="${Y(R.zfw)}" r="3" fill="none" stroke="#9ab"/><circle id="kuhwb-pt" cx="${X(clamp(R.long, 174, 198))}" cy="${Y(clamp(R.gw, 12000, 20000))}" r="4.5" fill="${c}"/>`;
  return s + `<text x="${W - 4}" y="11" fill="#9ab" font-size="9" text-anchor="end">LONG CG (STA in) · ○ ZFW · ● GW</text></svg>`;
}
// 횡 무게중심 막대 — −4 ~ +4 in · 녹(−3.15 ~ +3.15) · 황(~ +3.54) · 적(밖)
function _kuhLatSvg(R) {
  const W = 360, X = v => 10 + (v + 4) / 8 * (W - 20), c = R.latSt === 'EXCEED' ? '#ff3030' : R.latSt === 'CAUTION' ? '#ffb000' : '#3ad13a';
  return `<svg viewBox="0 0 ${W} 34" style="display:block;width:100%;height:auto;margin-top:3px"><rect x="${X(-4)}" y="10" width="${X(4) - X(-4)}" height="10" fill="rgba(255,48,48,0.35)"/>` +
    `<rect x="${X(KUH_WB.latL)}" y="10" width="${X(KUH_WB.latCau) - X(KUH_WB.latL)}" height="10" fill="rgba(58,209,58,0.35)"/><rect x="${X(KUH_WB.latCau)}" y="10" width="${X(KUH_WB.latR) - X(KUH_WB.latCau)}" height="10" fill="rgba(255,176,0,0.45)"/>` +
    [-3.15, 0, 3.15, 3.54].map((v, i) => `<text x="${X(v) + (i === 2 ? -6 : i === 3 ? 6 : 0)}" y="31" fill="#678" font-size="8" text-anchor="middle">${v > 0 ? '+' : ''}${v}</text>`).join('') +
    `<polygon points="${X(clamp(R.lat, -4, 4)) - 5},1 ${X(clamp(R.lat, -4, 4)) + 5},1 ${X(clamp(R.lat, -4, 4))},10" fill="${c}"/><text x="4" y="8" fill="#9ab" font-size="8">LAT CG (BL in · + 오른쪽)</text></svg>`;
}
// CDU PERF 'W/B' 탭(09h-cdu-home-perf.js renderPerfScreen)
function kuhWbTab() {
  const R = kuhWbCalc(), P = CDU_PERF.perfGwNow(), n = v => Math.round(v).toLocaleString();
  const bs = 'flex:0 0 16px;height:17px;line-height:16px;text-align:center;background:#1a2530;border:1px solid #3a4a56;border-radius:3px;color:#fff;cursor:pointer;font-size:11px;user-select:none';
  const step = ([k, lbl, d]) => `<div style="display:flex;align-items:center;gap:2px;font-size:9px;padding:1px 0;white-space:nowrap"><span style="flex:1;min-width:0;color:#9ab;overflow:hidden">${lbl}</span>` +
    `<div data-act="kuhWbSet" data-arg='["${k}",${-d}]' style="${bs}">−</div>` +
    `<b style="flex:0 0 33px;text-align:center;color:#fff;font-size:10px">${k === 'basicArm' ? (+kuhWb[k]).toFixed(1) : n(kuhWb[k])}</b>` +
    `<div data-act="kuhWbSet" data-arg='["${k}",${d}]' style="${bs}">+</div></div>`;
  const third = Math.ceil(KUH_WB.rows.length / 3), col = a => `<div style="flex:1;min-width:0">${a.map(step).join('')}</div>`;
  const gc = R.wtOk ? '#fff' : '#ff3030', lc = R.longOk ? '#3ad13a' : '#ff3030', tc = R.latSt === 'EXCEED' ? '#ff3030' : R.latSt === 'CAUTION' ? '#ffb000' : '#3ad13a';
  return `<div style="flex-shrink:0"><div style="display:flex;gap:5px">${[0, 1, 2].map(i => col(KUH_WB.rows.slice(i * third, (i + 1) * third))).join('')}</div>` +
    `<div style="display:flex;align-items:center;gap:3px;font-size:9px;color:#9ab;margin:3px 0 1px;white-space:nowrap;overflow:hidden" data-wb-fob="${R.fobNeed ? 'need' : kuhWb.fob == null ? 'sync' : 'set'}">` +
      `<span style="flex:1;min-width:0;overflow:hidden">FUEL ${n(R.fuel)} lb(가용${R.eaft ? ' · EAFT 포함' : ''})${kuhWb.fob == null ? ' · FQMS' : ` · FQMS ${n(R.fqms)}`}${R.fobNeed ? ' <b style="color:#ffb000">FOB SYNC NEEDED</b>' : ''}</span>` +
      `<div data-act="kuhWbFob" data-arg='[-100]' style="${bs}">−</div><div data-act="kuhWbFob" data-arg='[100]' style="${bs}">+</div>` +
      `<div data-act="kuhWbFobSync" style="padding:0 5px;height:17px;line-height:16px;border:1px solid ${R.fobNeed ? '#ffb000' : '#3a4a56'};border-radius:3px;color:${R.fobNeed ? '#ffb000' : '#fff'};cursor:pointer">FOB SYNC</div></div>` +
    `<div style="display:flex;justify-content:space-between;gap:4px;font-size:10px;padding:2px 0;white-space:nowrap"><span>GWT <b id="kuhwb-gw" style="color:${gc}">${n(R.gw)}</b>/${n(R.maxGw)}</span>` +
    `<span>LONG <b style="color:${lc}">${R.long.toFixed(1)}</b> (${R.fwd.toFixed(1)}~${R.aft.toFixed(1)})</span><span>LAT <b style="color:${tc}">${R.lat >= 0 ? '+' : ''}${R.lat.toFixed(2)}</b> ${R.latSt}</span></div>` +
    _kuhCgSvg(R) + _kuhLatSvg(R) +
    `<div style="display:flex;gap:5px;margin-top:4px"><div class="item-btn ${kuhWb.ext ? 'on' : ''}" data-act="kuhWbExt" style="flex:1;height:26px;font-size:9px">EXT LOAD 19,700<div class="status-line"></div></div>` +
    `<div class="item-btn" data-act="kuhWbApply" style="flex:1.4;height:26px;font-size:9px">PERF GW ← ${n(R.gw)}<br><span style="color:#9ab">(지금 ${n(P)})</span></div>` +
    `<div class="item-btn" data-act="kuhWbReset" style="flex:0.7;height:26px;font-size:9px">RESET</div></div></div>`;
}

// ── ② EAFT — 착빙 조건이면 한 번 알린다(풀리면 다시) ──
let _kuhEaftIceWarned = false;
function _kuhEaftIceTick() {
  const ice = kuhEaftOn() && !_simOnGnd && envIce.cond;
  if (ice && !_kuhEaftIceWarned) uiToast('EAFT ICING FLIGHT PROHIBITED — E-AUX 장착 시 착빙 조건 비행 금지(교범 운용 제한)', 'warn', 6000);
  _kuhEaftIceWarned = ice;
}
if (KUH_HUMS) frameOn('kuhEaftIce', _kuhEaftIceTick, 0.5);

// ── ③ 7-18 속도 수정(CAS − IAS, kt) — 그 계기 속도에서 ──
const KUH_IAS_CORR = {
  lo:   [[50, 3.5], [60, 2.0], [70, 1.4], [80, 1.0], [100, 0.5], [120, 0.2]],
  hi:   [[50, 15], [60, 9.5], [70, 6.0], [80, 3.5], [90, 2.0], [100, 1.2], [120, 0.5]],
  dn:   [[50, -3.8], [60, -2.8], [70, -2.0], [80, -1.4], [100, -0.6], [120, -0.3], [140, -0.5], [150, -0.8], [160, -1.2]],   // 강하 → 급강하(140kt 위)
  auto: [[55, -27], [60, -19], [70, -10.5], [80, -6.0], [90, -4.0], [100, -3.0], [120, -2.8]],
};
function kuhIasCorr(I, vs, tq) {
  if (!(I > 20)) return 0;
  const T = KUH_IAS_CORR, fade = clamp((I - 20) / 30, 0, 1);   // 50kt 아래는 도표 밖 — 20kt 까지 0 으로 줄인다
  let c;
  if (vs >= 0) { const k = clamp(vs / 1000, 0, 1), h = clamp((vs - 1700) / 500, 0, 1); c = k * ((1 - h) * tblLerp(T.lo, I) + h * tblLerp(T.hi, I)); }
  else { const d = clamp(-vs / 1000, 0, 1), a = clamp((15 - tq) / 10, 0, 1) * clamp((-vs - 1000) / 800, 0, 1); c = (1 - a) * d * tblLerp(T.dn, I) + a * tblLerp(T.auto, I); }
  return c * fade;
}
// SIM 속도(CAS) → 속도계가 읽는 값(IAS = CAS − 수정) — 흰수리 · SIM · 켜 두었을 때만
function kuhIasShown(V) {
  let I = V;
  if (KUH_HUMS && kuhFlm.ias && simModeOn) { for (let i = 0; i < 3; i++) I = V - kuhIasCorr(I, S.vs, S.tq); I = Math.max(0, I); }
  return appHookPipe('kuhIas', I);   // 강풍 A 영역 좌측 피토 오감지(36g-kuhsys2.js)
}

// ── ④ ATF/ETF 토크 계수 → 가용 토크 비(TR) — 35°C 위는 계수 그대로 · 더 차가우면 손실이 덜 나타난다(−5°C 아래는 같다) ──
function kuhTqRatio(oat, f = kuhFlm.atf) {
  f = clamp(f, 0.80, 1.01);
  if (f >= 1) return Math.min(1.01, f);
  if (oat >= 35) return f;
  const t0 = Math.max(-5, oat), loss = 1 - f;
  const tr = t0 >= 10 ? f + loss * 0.45 * Math.pow((35 - t0) / 25, 1.7) : f + loss * (0.45 + 0.15 * (10 - t0) / 15);
  return Math.min(1.01, tr);
}
function kuhTqRatioNow() { return KUH_HUMS ? kuhTqRatio(oatNowC()) : 1; }
function kuhAtfStep(d) { kuhFlm.atf = clamp(Math.round((kuhFlm.atf + Number(d || 0)) * 100) / 100, 0.80, 1.01); _kuhFlmSave(); _kuhFlmRedraw(); }
function kuhIasToggle() { kuhFlm.ias = !kuhFlm.ias; _kuhFlmSave(); _kuhFlmRedraw(); }

// ── ⑤ 블레이드 실속 시작 속도(KIAS) — 152 − (경사/60) × (35 + 무게 + 밀도고도 몫) · 60 ~ VNE ──
function kuhStallIas(bank, gw, da, vne) {
  const b = Math.min(60, Math.abs(bank || 0));
  const red = b / 60 * (35 + (gw - 13000) / 1000 * 3 + Math.max(0, da) / 1000 * 1.5);
  return Math.max(60, Math.min(vne, 152 - red));
}

// ── ⑥ PERF 보완 — 올린 자료(교범 4.9 · 7장 성능 도표 정리)의 셈. CDU PERF(09h perfExt) · MFD · SIM(VNE · OEI 정격)이 쓴다 ──
//   MTA 10분 · 2.5분 — 자료 표의 '30분 대비 비'를 앱 MTA(30)(교범 PERF 표 — 자료 30분 표와 거의 같다)에 곱한다
//     S10M · S2.5M 은 한 엔진 정격(남은 엔진 하나의 토크 %) — 호버 요구 토크는 두 엔진 몫의 2배와 견준다
//   호버 — 바퀴 높이 2 ~ 60ft 의 IGE 비(10ft 0.918 기준) · 최대 호버 높이 · 착빙 뒤 +4% · 외부 하중이면 MAX GW 19,700
//   순항 — 20kt ~ VNE 를 1kt 씩 훑어 MAX END(최소 토크) · MAX RANGE(연료 ÷ 지상속도 최소 · 맞바람) · Vh(두 엔진 연속 100% 안) · OEI 수평 비행 속도 구간
//     요구 토크 = SIM 수평 비행 토크(HUMS 로 맞춘 곡선 — 01-state.js tqRequiredAt) + 외부 장착물 항력 ΔF(sq ft) 몫 · 착빙 ×1.16
//   VNE(동력 · 무동력) — 밀도고도 3,000ft 위 1,000ft 마다 2.2kt · 15,000lb 위 1,000lb 마다 1.5kt · 무동력은 FLM 1.2.1 그림 1(kuhVneOff — 기본 120 · EAFT 110) · EAFT 동력 130(교범 5.24)
//   연료 흐름 — HUMS 식(18-system.js fuelFlowAtTq)에 자료 표의 기압고도 비 · 외기 보정 · 블리드(방빙 +100 · 히터 +12 pph)
const KUH_PF = {
  pa: [0, 4000, 8000, 12000, 16000, 20000], oat: [-40, -20, 0, 15, 30, 40, 50],
  m30: [[128, 133, 137, 127, 113, 102, 91], [113, 117, 120, 111, 98, 89, 79], [98, 102, 105, 97, 85, 76, 68], [84, 87, 90, 83, 72, 64, 57], [71, 74, 76, 70, 60, 53, 47], [58, 60, 62, 57, 49, 43, 38]],
  m10: [[129, 134, 138, 132, 117, 106, 95], [114, 118, 122, 115, 102, 92, 83], [99, 103, 107, 101, 88, 79, 71], [85, 88, 92, 86, 75, 67, 60], [72, 75, 78, 73, 63, 56, 50], [60, 62, 64, 60, 52, 46, 41]],
  m25: [[130, 135, 139, 137, 127, 114, 101], [115, 119, 123, 120, 111, 99, 88], [100, 104, 108, 105, 96, 85, 75], [86, 90, 93, 90, 81, 72, 63], [73, 76, 79, 76, 68, 60, 52], [61, 63, 65, 63, 56, 49, 42]],
  ffTq: [10, 20, 40, 60, 80, 100, 120, 135],   // 한 엔진 연료 흐름(pph) — 기압고도 × 토크
  ff: [[255, 295, 385, 480, 580, 685, 795, 880], [235, 275, 365, 465, 570, 675, 788, 875], [215, 255, 348, 450, 560, 668, 782, 870],
       [195, 238, 332, 438, 550, 660, 776, 865], [178, 222, 318, 426, 542, 654, 770, 860], [162, 208, 305, 415, 535, 648, 765, 855]],
  ige: [[2, 0.855], [5, 0.880], [10, 0.918], [60, 1]],   // 바퀴 높이(ft) → IGE ÷ OGE
  dF: { eaux: 4.2, srch: 1.79, hoist: 3.01, efsX: -0.95, flirX: -0.5, cmdsX: -1.1 },   // 외부 장착물 항력(sq ft) — X 는 떼어 낸 것
  iceHov: 4, iceCrz: 1.16, etfOei: 0.85, ffOat0: 10,   // 착빙 뒤 호버 +4% · 착빙 순항 ×1.16 · OEI 순항은 ETF 0.85 엔진 · HUMS 연료식은 약 10°C 실측
};
function _kuhIx(g, v) { v = clamp(v, g[0], g[g.length - 1]); let i = 0; while (i < g.length - 2 && v > g[i + 1]) i++; return [i, (v - g[i]) / (g[i + 1] - g[i])]; }
function _kuhBil(xg, yg, T, x, y) {
  const [i, a] = _kuhIx(xg, x), [j, b] = _kuhIx(yg, y), L = r => T[r][j] + (T[r][j + 1] - T[r][j]) * b;
  return L(i) + (L(i + 1) - L(i)) * a;
}
// MTA(10) · MTA(2.5) ÷ MTA(30) — 09a calculatePerformance(걸이 perfMtaK) · SIM OEI 정격(14-simmode.js simOeiTqLim)
function kuhMtaK(pa, oat) {
  const P = KUH_PF, b = T => _kuhBil(P.pa, P.oat, T, pa, oat), m = b(P.m30);
  return { k10: b(P.m10) / m, k25: b(P.m25) / m };
}
function kuhMtaKNow() { return kuhMtaK(S.alt || 0, oatNowC()); }
if (KUH_HUMS) appHook('perfMtaK', (v, pa, oat) => kuhMtaK(pa, oat));
// 공기 밀도비 σ · 진대기속도(kt)
function kuhSigma(pa, oat) { return Math.max(0.1, Math.pow(Math.max(0.1, 1 - 6.8755856e-6 * pa), 5.2558797) * 288.15 / Math.max(150, oat + 273.15)); }
function kuhTas(ias, pa, oat) { return ias / Math.sqrt(kuhSigma(pa, oat)); }
// 무동력 VNE(KIAS) — FLM 1.2.1 그림 1 POWER OFF: 기압고도 · 외기만(총중량 축 없음) — 둘을 밀도고도 하나로 읽는다
//   저고도 · 저온은 상한(기본 120 · EAFT 110 — 적색 파선 LIMIT FOR EAFT)에 붙고, 밀도고도가 높을수록 준다(예전 '동력 − 18' 근사는 버렸다)
//   직선의 기울기 · 기준점은 교범 예 두 점에서 — TUNE.kuhFlm.off(00-params.js)
function kuhVneOff(da, eaft = kuhEaftOn()) {
  const P = TUNE.kuhFlm.off;
  return clamp(P.v0 - P.perKft * (da - P.da0) / 1000, P.min, eaft ? TUNE.kuhFlm.eaft.vneOff : P.cap);
}
// 지금 자리 · 외기의 무동력 VNE — SIM 속도 초과(14c-simrotor.js simVneLim)
function kuhVneOffNow(eaft = kuhEaftOn()) { return kuhVneOff(densityAltFt(S.alt || 0, oatNowC()), eaft); }
// VNE(KIAS) — on 동력(밀도고도 · 총중량 · eaft 면 130 — 교범 5.24) · off 무동력(kuhVneOff — 동력 VNE 를 넘지 않는다)
function kuhVne(da, gw, eaft = kuhEaftOn()) {
  let on = clamp(156 - 2.2 * Math.max(0, (da - 3000) / 1000) - 1.5 * Math.max(0, (gw - 15000) / 1000), 90, 161);
  if (eaft) on = Math.min(on, TUNE.kuhFlm.eaft.vne);
  return { on, off: Math.min(on, kuhVneOff(da, eaft)) };
}
// 외부 장착물 항력 ΔF(sq ft) — PERF Config 의 단추(perfCfg) · 그만큼 드는 토크(10 sq ft 면 132kt TAS 에서 8.2%)
function kuhDragDf(c = perfCfg) { let s = 0; for (const k in KUH_PF.dF) if (c[k]) s += KUH_PF.dF[k]; return Math.round(s * 100) / 100; }
function kuhDragTq(tas, df) { return Math.abs(df) < 1e-5 ? 0 : 8.2 * Math.pow(Math.max(0, tas) / 132, 3) * df / 10; }
// 두 엔진 연료 흐름(pph) — 한 엔진 토크 tq(%) · 기압고도 · 외기 · 블리드
function kuhFfPph(tq, pa, oat, ai, ecs) {
  const P = KUH_PF, one = fuelFlowAtTq(tq);
  if (one == null) return null;
  const k = _kuhBil(P.pa, P.ffTq, P.ff, pa, tq) / _kuhBil(P.pa, P.ffTq, P.ff, 0, tq);   // 기압고도 비(자료 표)
  return 2 * one * k * (1 + oat / 1000) / (1 + P.ffOat0 / 1000) + (ai ? 100 : 0) + (ecs ? 12 : 0);   // 외기 20°C 마다 2%
}
// 호버 — ige10 · oge: 교범 PERF 표(바퀴 10ft IGE · OGE) → 착빙 뒤 +4% · 그 바퀴 높이의 IGE
//   10ft 아래는 자료 비로 줄이고, 위는 OGE 까지 자료 비로 잇는다(60ft 면 OGE)
function kuhIgeAt(ige10, oge, h) {
  const r = h >= 60 ? 1 : tblLerp(KUH_PF.ige, Math.max(2, h)), r10 = KUH_PF.ige[2][1];
  return r <= r10 ? ige10 * r / r10 : ige10 + (oge - ige10) * (r - r10) / (1 - r10);
}
function kuhHovAdj(ige10, oge, wh = perfCfg.wh, ice = perfCfg.ice) {
  if (ice) { ige10 *= (oge + KUH_PF.iceHov) / Math.max(1, oge); oge += KUH_PF.iceHov; }
  return { ige10, oge, ige: kuhIgeAt(ige10, oge, wh) };
}
// 최대 호버 높이(ft) — 가용 토크로 설 수 있는 가장 높은 바퀴 높이 · 999 = OGE · 0 = 2ft 에도 못 선다
function kuhMaxHovHt(avail, ige10, oge) {
  if (oge <= avail) return 999;
  if (kuhIgeAt(ige10, oge, 2) > avail) return 0;
  let lo = 2, hi = 60;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (kuhIgeAt(ige10, oge, m) <= avail) lo = m; else hi = m; }
  return Math.round(lo * 10) / 10;
}
function kuhGwMax(o = kuhWb) { return (o.ext || o.hoist > 0) ? KUH_WB.maxExt : KUH_WB.maxInt; }
// 순항 훑기 — o: { pa, oat, H(실기 OGE 호버 토크 — tqRequiredAt 기준), df, ice, hw(맞바람 kt), ai, ecs, vne, mcp(두 엔진 연속 가용), oei1(한 엔진 2.5분) }
//   rq(v) — 그 속도의 수평 비행 토크(한 엔진 %) · curve — [IAS, TQ] · end · rng — { v, tq, ff(, gs) } · vh · oeiMin/Max(없으면 null)
function kuhCruise(o) {
  const rq = v => (tqRequiredAt(v, 0, o.H) + kuhDragTq(kuhTas(v, o.pa, o.oat), o.df)) * (o.ice ? KUH_PF.iceCrz : 1);
  const R = { rq, curve: [], end: null, rng: null, vh: 0, oeiMin: null, oeiMax: null };
  let minTq = Infinity, minFr = Infinity;
  for (let v = 20; v <= Math.floor(o.vne); v++) {
    const tq = rq(v), ff = kuhFfPph(tq, o.pa, o.oat, o.ai, o.ecs);
    R.curve.push([v, tq]);
    if (tq < minTq) { minTq = tq; R.end = { v, tq, ff }; }
    if (tq <= o.mcp) {
      R.vh = v;
      if (v >= 60) { const gs = Math.max(10, kuhTas(v, o.pa, o.oat) - o.hw), fr = ff / gs; if (fr < minFr) { minFr = fr; R.rng = { v, tq, ff, gs }; } }
    }
    if (2 * tq <= o.oei1) { if (R.oeiMin == null) R.oeiMin = v; R.oeiMax = v; }
  }
  if (R.oeiMin === 20 && 2 * rq(0) <= o.oei1) R.oeiMin = 0;   // 한 엔진으로 제자리 호버도 된다
  return R;
}
// 도표 틀(SVG) — 가로 xr · 세로 yr(밖은 끝에 붙인다) · 눈금 xt · yt · 가로 눈금 글 xl
function _kuhChart(W, H, xr, yr, xt, yt, xl, body, title) {
  const X = v => (30 + (clamp(v, xr[0], xr[1]) - xr[0]) / (xr[1] - xr[0]) * (W - 36)).toFixed(1);
  const Y = v => (H - 16 - (clamp(v, yr[0], yr[1]) - yr[0]) / (yr[1] - yr[0]) * (H - 30)).toFixed(1);
  let s = `<svg viewBox="0 0 ${W} ${H}" style="display:block;width:100%;height:auto;background:#05090c;border:1px solid #1d252c;border-radius:3px;margin:4px 0 2px">`;
  xt.forEach(v => { s += `<line x1="${X(v)}" y1="${Y(yr[0])}" x2="${X(v)}" y2="${Y(yr[1])}" stroke="#14202a"/><text x="${X(v)}" y="${H - 5}" fill="#678" font-size="8" text-anchor="middle">${xl(v)}</text>`; });
  yt.forEach(v => { s += `<line x1="${X(xr[0])}" y1="${Y(v)}" x2="${X(xr[1])}" y2="${Y(v)}" stroke="#14202a"/><text x="${+X(xr[0]) - 2}" y="${+Y(v) + 3}" fill="#678" font-size="8" text-anchor="end">${v}</text>`; });
  return s + body(X, Y) + `<text x="${W - 4}" y="10" fill="#9ab" font-size="8.5" text-anchor="end">${title}</text></svg>`;
}
const _kuhPl = (pts, X, Y) => pts.map(([a, b]) => `${X(a)},${Y(b)}`).join(' ');
function _kuhTk(lo, hi, st) { const a = []; for (let v = Math.ceil(lo / st) * st; v <= hi; v += st) a.push(v); return a; }
// 순항 토크 도표 — 가로 IAS · 세로 한 엔진 토크(%): 지금 꾸밈(청록) · BASIC(항력 · 착빙 없음 — 회색 점선) · MCP · OEI ÷ 2 · END · RNG · Vh · VNE
function kuhCrzSvg(P) {
  const cur = P.curve, bas = cur.map(([v]) => [v, tqRequiredAt(v, 0, P.H)]), at = v => (cur.find(c => c[0] === v) || cur[0])[1];
  const diff = cur.some(([, t], i) => Math.abs(t - bas[i][1]) > 0.3);
  const lo = Math.max(0, Math.floor((Math.min(...cur.map(c => c[1])) - 8) / 10) * 10), hi = Math.ceil((Math.max(P.mcp, P.oei1 / 2) + 12) / 10) * 10;
  const xr = [20, Math.max(130, Math.ceil(P.vne / 10) * 10)];
  return _kuhChart(360, 150, xr, [lo, hi], _kuhTk(20, xr[1], 20), _kuhTk(lo, hi, 20), v => v, (X, Y) => {
    const hl = (y, c, t) => `<line x1="${X(xr[0])}" y1="${Y(y)}" x2="${X(xr[1])}" y2="${Y(y)}" stroke="${c}" stroke-dasharray="4,3"/><text x="${+X(xr[0]) + 2}" y="${+Y(y) - 2}" fill="${c}" font-size="8">${t}</text>`;
    const vl = (v, c, t, k) => { const x = +X(v), e = x > 320;   // 오른쪽 끝 글은 왼쪽으로 붙인다
      return `<line x1="${x}" y1="${Y(lo)}" x2="${x}" y2="${Y(hi)}" stroke="${c}" stroke-dasharray="2,2"/><text x="${e ? x - 3 : x}" y="${22 + k * 9}" fill="${c}" font-size="8" text-anchor="${e ? 'end' : 'middle'}">${t}</text>`; };
    const vhV = P.vh >= Math.floor(P.vne) - 2;   // Vh 가 VNE 에 막혔다
    const pt = (v, c) => `<circle cx="${X(v)}" cy="${Y(at(v))}" r="3.5" fill="${c}"/>`;
    return hl(P.mcp, '#ffd23f', `MCP ${P.mcp.toFixed(0)}`) + hl(P.oei1 / 2, '#ff6060', `OEI ${P.oei1.toFixed(0)}÷2`) +
      (diff ? `<polyline points="${_kuhPl(bas, X, Y)}" fill="none" stroke="#7a8a96" stroke-dasharray="3,2"/>` : '') +
      `<polyline id="kuhcrz-cur" points="${_kuhPl(cur, X, Y)}" fill="none" stroke="#2fe0e0" stroke-width="1.8"/>` +
      (P.vh && !vhV ? vl(P.vh, '#ffd23f', `Vh ${P.vh}`, 1) : '') + vl(P.vne, '#ff3030', `VNE ${Math.round(P.vne)}${vhV ? ' = Vh' : ''}`, 0) +
      pt(P.endSpd, '#3ad13a') + pt(P.rngSpd, '#ff50dc') +
      `<text x="${+X(P.endSpd)}" y="${+Y(at(P.endSpd)) + 12}" fill="#3ad13a" font-size="8" text-anchor="middle">END ${P.endSpd}</text>` +
      `<text x="${+X(P.rngSpd)}" y="${+Y(at(P.rngSpd)) - 6}" fill="#ff50dc" font-size="8" text-anchor="middle">RNG ${P.rngSpd}</text>`;
  }, `CRUISE TQ % · IAS kt${diff ? ' · ┅ BASIC' : ''}`);
}
// 호버 — 최대 호버 높이 줄 · 토크 ↔ 총중량 도표(IGE 그 바퀴 높이 · OGE · MTA · 최대 총중량 · 지금 무게) · S10M · S2.5M 이면 요구 ×2
function kuhHovPanel(P) {
  const k = P.oeiX, pts = [];
  for (let w = 12000; w <= 20000; w += 500) { const h = _perfHoverAt(w); pts.push([w, h.ige * k, h.oge * k]); }
  const lo = Math.floor((pts[0][1] - 6) / 10) * 10, hi = Math.ceil((Math.max(pts[pts.length - 1][2], P.mta) + 6) / 10) * 10;
  const ht = P.maxHovHt, htS = ht >= 999 ? 'OGE' : ht > 0 ? `${ht} ft` : 'NO HOVER (<2 ft)', htC = ht >= 999 ? '#3ad13a' : ht > 0 ? '#ffb000' : '#ff3030';
  const svg = _kuhChart(360, 140, [12000, 20000], [lo, hi], [13000, 15000, 17000, 19000], _kuhTk(lo, hi, k > 1 ? 40 : 20), v => `${v / 1000}k`, (X, Y) =>
    `<line x1="${X(12000)}" y1="${Y(P.mta)}" x2="${X(20000)}" y2="${Y(P.mta)}" stroke="#ffd23f" stroke-dasharray="4,3"/><text x="${+X(12000) + 2}" y="${+Y(P.mta) - 2}" fill="#ffd23f" font-size="8">MTA ${P.mta.toFixed(1)}</text>` +
    `<line x1="${X(P.gwCap)}" y1="${Y(lo)}" x2="${X(P.gwCap)}" y2="${Y(hi)}" stroke="#2fe0e0" stroke-dasharray="2,2"/>` +
    `<polyline points="${_kuhPl(pts.map(p => [p[0], p[2]]), X, Y)}" fill="none" stroke="#2fe0e0" stroke-width="1.6"/><polyline points="${_kuhPl(pts.map(p => [p[0], p[1]]), X, Y)}" fill="none" stroke="#3ad13a" stroke-width="1.6"/>` +
    `<line x1="${X(P.wt)}" y1="${Y(lo)}" x2="${X(P.wt)}" y2="${Y(hi)}" stroke="#fff" stroke-width="0.8"/>` +
    `<circle cx="${X(P.wt)}" cy="${Y(P.oge)}" r="3.5" fill="${P.ogeRed ? '#ff3030' : '#2fe0e0'}"/><circle cx="${X(P.wt)}" cy="${Y(P.ige)}" r="3.5" fill="${P.igeRed ? '#ff3030' : '#3ad13a'}"/>`,
    `HOVER TQ${k > 1 ? ' ×2 (OEI)' : ''} · <tspan fill="#3ad13a">IGE ${P.cfg.wh}FT</tspan> · <tspan fill="#2fe0e0">OGE</tspan> · GW lb`);
  return `<div style="flex-shrink:0;margin-top:8px"><div style="display:flex;justify-content:space-between;gap:6px;font-size:10px;padding:0 4px;color:#9ab;white-space:nowrap">` +
    `<span>DA ${Math.round(P.da).toLocaleString()} ft${P.cfg.ice ? ' · <b style="color:#ffb000">ICING +4%</b>' : ''}</span><span>MAX HOVER HT <b id="perf-maxht" style="color:${htC}">${htS}</b></span><span>GW CAP ${P.gwCap.toLocaleString()}</span></div>${svg}</div>`;
}
// PERF Config — 바퀴 높이 · 맞바람
function perfStep(k, d) {
  const L = { wh: [2, 60], hw: [-40, 60] }[k];
  if (!L) return;
  perfCfg[k] = clamp((+perfCfg[k] || 0) + Number(d || 0), L[0], L[1]);
  _kuhFlmRedraw();
}

try {
  cduRegister({ kuhWbSet, kuhWbExt, kuhWbReset, kuhWbApply, kuhAtfStep, kuhIasToggle, perfStep, kuhWbFob, kuhWbFobSync });
} catch (e) { _swallow(e); }
