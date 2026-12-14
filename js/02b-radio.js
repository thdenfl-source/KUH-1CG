'use strict';
// 02b-radio.js — 무전 공용(단순화 12 · 20): 주파수 노브 · 8.33 kHz · 해상 VHF 채널표 · 기종 무전 등록
//   무전기마다 따로 짜던 노브 셈 · 해상 채널표를 한 벌로 둔다. 늘 읽히는 앞 파일 — 뒤 파일은 바로 부른다.

// ── ① 주파수 노브 — 대역 { lo, hi(맨 끝 채널), step } (MHz) ──
const RADIO_COM = { lo: 118, hi: 136.975, step: 0.025 };   // VHF COM 25 kHz
const RADIO_NAV = { lo: 108, hi: 117.95, step: 0.05 };     // VOR · LOC 50 kHz
function radioSnap(f, step) { return +(Math.round(f / step) * step).toFixed(5); }
// 8.33 kHz 채널 이름(kHz 끝자리) — 25 kHz 칸마다 .005 · .010 · .015
const _COM833 = []; for (let h = 0; h < 1000; h += 25) [5, 10, 15].forEach(o => _COM833.push(h + o));
// 겹노브 한 칸(GNS · KX · CDU) — 바깥: MHz 만 대역 안에서 돈다 · 안: 눈금 한 칸, 그 MHz 안에서 돈다(눈금 밖이면 가까운 눈금에서)
//   s833 — 안 노브가 8.33 kHz 채널 이름을 한 칸씩(채널 사이면 그쪽 첫 채널)
function radioKnob(f, outer, d, b, s833) {
  let mhz = Math.floor(f + 1e-6), khz = Math.round((f - mhz) * 1000);
  if (outer) { const lo = Math.floor(b.lo + 1e-6), n = Math.floor(b.hi + 1e-6) - lo + 1; mhz = lo + ((mhz - lo + d) % n + n) % n; }
  else if (s833) {
    const C = _COM833, n = C.length, at = C.indexOf(khz);
    let i;
    if (at >= 0) i = at + d;
    else if (d > 0) { i = C.findIndex(c => c > khz); if (i < 0) i = n; }
    else { i = -1; C.forEach((c, j) => { if (c < khz) i = j; }); }
    khz = C[(i % n + n) % n];
  } else { const st = Math.round(b.step * 1000), n = Math.round(1000 / st); khz = ((Math.round(khz / st) + d) % n + n) % n * st; }
  return +(mhz + khz / 1000).toFixed(3);
}
// 한 줄 노브(RTU · KA-32 · S-92) — 눈금 d 칸(by 를 주면 d × by MHz)을 MHz 를 넘어 세고 대역 끝에서 반대 끝으로 · d = 0 은 맞추기만
function radioLine(f, d, b, by = b.step) {
  const n = Math.round((b.hi - b.lo) / b.step) + 1, k = Math.round((f - b.lo) / b.step) + Math.round(d * by / b.step);
  return +(b.lo + ((k % n + n) % n) * b.step).toFixed(3);
}
// 8.33 kHz 실제 주파수(118 + k × 25/3 kHz) ↔ 채널 이름(118.005 · 118.010 · 118.015 · 118.030 …)
const COM833_STEP = 0.025 / 3;
function com833Name(f) { const k = Math.round((f - 118) / COM833_STEP), b = Math.floor(k / 3); return +(118 + b * 0.025 + (k - b * 3 + 1) * 0.005).toFixed(3); }
function com833Snap(f, kMax) { const k = clamp(Math.round((f - 118) / COM833_STEP), 0, kMax); return +(118 + k * COM833_STEP).toFixed(5); }

// ── ② 해상 VHF 채널(ITU 전파규칙 부록 18 · ITU-R M.1084) — NPX138 · ARC-210 ──
//   선박 = 156.000 + 0.05n(01~28) · 156.025 + 0.05(n − 60)(60~88) · 쌍신은 해안국 = 선박 + 4.6 MHz · 단신은 둘 다 선박 주파수
//   단신: 06(선박 간) · 08~17 · 67~77(70 = DSC) · 87 · 88 · 끝에 A(22A) — 나머지(01~05 · 07 · 18~28 · 60~66 · 78~86)는 쌍신
const MARINE_SIMPLEX = [6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 87, 88];
function marineCh(ch) {
  const s = String(ch).toUpperCase().replace(/^M/, ''), n = parseInt(s, 10);
  if (!(n >= 1 && n <= 28) && !(n >= 60 && n <= 88)) return null;
  const ship = +(n <= 28 ? 156 + 0.05 * n : 156.025 + 0.05 * (n - 60)).toFixed(3), simplex = /A$/.test(s) || MARINE_SIMPLEX.includes(n);
  return { n, ship, coast: simplex ? ship : +(ship + 4.6).toFixed(3), simplex, dsc: n === 70 };
}

// ── ③ 기종 무전 등록(단순화 20) — 기종 파일이 등록하고 송수신 공용 코드(PTT · 72-radio 무전 음성)는 이것만 묻는다 ──
//   radioRegister(기종, { tx() → { name, f, ok, why, noAtc } · ptt(on) · rx(add(이름, MHz)) · arc: { u1: '이름', … }(49-arc210) ·
//     ownPttKey(V 키 PTT 를 제 파일이 받는다) }) — 없는 칸은 갈래(family) · 흰수리(aw189 · 32-callout)의 것. 새 기종은 다른 칸만 등록한다.
const RADIO_SETS = {};
function radioRegister(ac, set) { RADIO_SETS[ac] = Object.assign(RADIO_SETS[ac] || {}, set); }
function radioSet(ac = AC_TYPE) { const fam = (AC_TYPES[ac] || {}).family; return Object.assign({}, RADIO_SETS.aw189, fam && RADIO_SETS[fam], RADIO_SETS[ac]); }
function radioTxTarget() { return radioSet().tx(); }
