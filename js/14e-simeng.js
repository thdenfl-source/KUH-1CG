// ─────────────────────────────────────────────────────────────
// 14e-simeng.js — SIM 모드 엔진 과도 응답 · 연료 좌우 무게중심(14d-simaero.js 다음 조각)
//
// 14b-simgnd.js simFly 가 한 걸음마다 부른다(engStep). 값은 00-params.js TUNE.eng(공통) · TUNE.engAc(기종)에 있다.
//   ① 엔진 과도 응답 — FADEC 가속 한계(토크가 1초에 오를 수 있는 몫 · 내리는 몫) · 레버를 빨리 당기면
//      NG 가 늦게 따라오고(가속 지연) TGT 가 잠깐 넘쳤다 가라앉는다(오버슈트) — 03-pfd.js engParams 걸이로 계기에 보인다
//   ② 연료 좌우 불균형 — 연료가 좌우 탱크에 나뉜 기종(S-92 스폰슨 · KA-32 · 팬더)은 좌우 차가 옆 무게중심을 옮겨
//      조종간을 가운데 두면 무거운 쪽으로 기운다(자세 유지(AP)가 대부분 메운다) · 크면 PFD 에 LAT CG
//      (흰수리 AW189 는 좌우 무리가 실은 앞뒤 탱크라(36e kuhWbCalc 연료 팔 y = 0) 옆으로는 옮기지 않는다 — 앞뒤는 14d ⑧)
// 맨 위에는 const · let · function 만 둔다(읽히는 동안 다른 조각을 부르지 않는다).
// ─────────────────────────────────────────────────────────────

function engP(k) { const A = TUNE.engAc && TUNE.engAc[AC_TYPE]; return A && Number.isFinite(A[k]) ? A[k] : TUNE.eng[k]; }
const engXt = { tq0: null, rate: 0, ngLag: 0, tgtOv: 0, latIn: 0, latDeg: 0, latNote: -1e9, t: 0 };

// ── ① FADEC 가속 한계 — 이번 걸음에 토크가 움직일 수 있는 몫(%) ──
function engTqStep(dT, dt) { return Math.sign(dT) * Math.min(Math.abs(dT), (dT > 0 ? engP('tqUp') : engP('tqDn')) * dt); }

// ── ① 가속 지연 · 오버슈트 — 토크가 오르는 빠르기(%/s)를 걸러 NG 는 늦추고 TGT 는 넘치게 ──
function _engXStep(dt, onGnd) {
  const tq = S.tq || 0;
  if (engXt.tq0 == null || !(dt > 0)) { engXt.tq0 = tq; return; }
  const r = (tq - engXt.tq0) / dt; engXt.tq0 = tq;
  engXt.rate += (r - engXt.rate) * Math.min(1, dt / 0.15);
  const up = Math.max(0, engXt.rate);
  // NG — 오르는 동안 목표보다 낮다(가속 지연 τ ngTau) · 내리면 곧 따라간다
  const ngTgt = -Math.min(engP('ngLagMax'), 0.33 * up * engP('ngTau'));
  engXt.ngLag += (ngTgt - engXt.ngLag) * Math.min(1, dt / (ngTgt < engXt.ngLag ? 0.1 : engP('ngTau')));
  // TGT — 연료를 먼저 밀어 넣어 잠깐 넘친다(오르는 빠르기에 비례 · tgtTau 로 가라앉는다)
  const ovTgt = Math.min(engP('tgtOvMax'), engP('tgtOvK') * up);
  engXt.tgtOv += (ovTgt - engXt.tgtOv) * Math.min(1, dt / (ovTgt > engXt.tgtOv ? 0.2 : engP('tgtTau')));
  if (onGnd && tq < 5) { engXt.ngLag = 0; engXt.tgtOv = 0; }
}
// 계기에 얹는다 — 도는 엔진(토크 > 0)만 · 강평 다시 보기는 28-debrief 걸이가 뒤에서 기록값으로 바꾼다
function engXient(P) {
  if (!simModeOn || !P || (!engXt.ngLag && !engXt.tgtOv)) return P;
  const one = e => (e && e.tq > 0 ? Object.assign({}, e, { ng: Math.max(0, e.ng + engXt.ngLag), tgt: Math.round(e.tgt + engXt.tgtOv) }) : e);
  return Object.assign({}, P, { e1: one(P.e1), e2: one(P.e2) });
}

// ── ② 연료 좌우 불균형 → 옆 무게중심(in · 오른쪽 +) → 자세(° · 무거운 쪽으로) ──
function engFuelLatIn() {
  const y = engP('fuelY'); if (!y) return 0;
  let L = 0, R = 0, W = 0;
  try { L = fuelLeft(); R = fuelRight(); } catch (e) { _swallow(e); return 0; }
  try { W = perfWeightLb(); } catch (e) { W = aeroP('wtRef'); }
  return y * (R - L) / Math.max(1000, W);
}
function _engLatStep(dt, onGnd) {
  engXt.t += dt;
  engXt.latIn = engFuelLatIn();
  // 자세 유지(AP · aug 1)는 거의 메우고 · SAS 만이면 반 · 없으면 그대로 — 조종사가 옆으로 사이클릭을 대어 잡는다
  const aug = (typeof aero !== 'undefined') ? aero.aug : 1;
  const tgt = onGnd ? 0 : engP('latDegIn') * engXt.latIn * (1 - 0.85 * aug);
  engXt.latDeg += (tgt - engXt.latDeg) * Math.min(1, dt / 2);
  if (!onGnd && Math.abs(engXt.latIn) >= engP('latNoteIn') && engXt.t - engXt.latNote > 120) {
    engXt.latNote = engXt.t;
    uiToast(`연료 좌우 불균형 — 옆 무게중심 ${engXt.latIn > 0 ? '오른쪽' : '왼쪽'} ${Math.abs(engXt.latIn).toFixed(1)}in · 무거운 쪽으로 기운다(X-FEED · 이송으로 맞추기)`, 'warn', 4500);
  }
}
function engFuelRoll() { return engXt.latDeg; }

// ── 한 걸음 ──
function engStep(dt, onGnd) { _engXStep(dt, onGnd); _engLatStep(dt, onGnd); }
function engReset() { Object.assign(engXt, { tq0: null, rate: 0, ngLag: 0, tgtOv: 0, latDeg: 0 }); }
// PFD 위쪽 가운데 알림(14d aeroWarns 가 잇는다)
function engWarns() {
  const out = [];
  if (Math.abs(engXt.latIn) >= engP('latNoteIn')) out.push([`LAT CG ${engXt.latIn > 0 ? 'R' : 'L'} ${Math.abs(engXt.latIn).toFixed(1)}`, '#ffb000']);
  return out;
}
appHook('engParams', engXient);
