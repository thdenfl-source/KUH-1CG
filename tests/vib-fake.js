// 가짜 진동 요약(80d mtVibSum 모양) — 📉 진동 추세 검사용 · 실제 HUMS 자료가 아니다(둥근 값 + 작은 흔들림)
//   n 비행 · 마지막 rise 비행 동안 센서 12(TRDS 3) 기어 SO1 이 오른다
function vibFakeSums(base, n = 30, rise = 6) {
  const out = [], j = (i, k) => 1 + 0.04 * Math.sin(i * 1.7 + k * 2.3);
  for (let i = 0; i < n; i++) {
    const up = i >= n - rise ? 1 + 0.25 * (i - (n - rise) + 1) : 1, r6 = (a, k) => [a, a * 0.3, a * 0.2, a * 0.5, a * 0.1, a * 0.05].map((v, q) => +(v * j(i, k + q)).toFixed(3));
    const vib = { n: 12,
      mr: { 4: { c: 3, L: r6(0.12, 1), V: r6(0.15, 2), A: r6(0.10, 3), Lp: 40, Vp: Math.round((110 + i * (i >= n - rise ? 9 : 1)) % 360), Ap: 200, tk: +(0.6 * j(i, 4)).toFixed(3), lg: +(0.3 * j(i, 5)).toFixed(3) }, 2: { c: 2, L: r6(0.18, 6), V: r6(0.2, 7), A: r6(0.14, 8) } },
      tr: { 4: { c: 2, R: r6(0.3, 9), X: r6(0.25, 10), Rp: 300, Xp: 20 } },
      cp: { a: { 100: [1, 3.1, +(0.8 * j(i, 11)).toFixed(3), 0.5, 3.2], 139: [12, 3.0, +(0.9 * j(i, 12) * up).toFixed(3), 0.6, 3.1], 300: [1, +(0.4 * j(i, 13)).toFixed(3), 0.2] },
            g: { 139: [12, 3.0, +(0.7 * j(i, 14)).toFixed(3), 0.5, 3.0] } },
      en: { a: { 1: [+(1.1 * j(i, 15)).toFixed(3), 0.3, 0.2, 0.4, 0.1, 0.2], 2: [+(1.0 * j(i, 16)).toFixed(3), 0.3, 0.2, 0.4, 0.1, 0.2] } } };
    out.push({ ...base, id: 'VIB' + (base.tail || '') + i, t0: base.t0 - (n - i) * 2 * 864e5, vib });
  }
  return out;
}
// 가짜 계통 요약(분석 강화 — 🏥 · 🔬 · 🌀 검사용) — 진동 요약 + 엔진 추세 + s.ana · 실제 HUMS 자료가 아니다
//   마지막 6비행 동안 1번 엔진 TOT(마진이 줄어듦)와 TOT 차가 오른다
function anaFakeSums(base, n = 30) {
  return vibFakeSums(base, n, 6).map((s, i) => {
    const j = k => 1 + 0.03 * Math.sin(i * 1.3 + k * 1.9), up = i >= n - 6 ? (i - n + 7) * 15 : 0, r = v => +v.toFixed(1);
    return { ...s, id: 'ANA' + (base.tail || '') + i,
      pm: { ref: 60, oat: r(12 + 8 * Math.sin(i / 5)), pa: 0, e: [[r(820 * j(1) + up), 92], [r(815 * j(2)), 91.8]] },
      ffr: [r(2 * j(3) - 2), r(j(4) - 1)], oil: [{ p: r(92 * j(5)), t: 80 }, { p: r(91 * j(6)), t: 81 }],
      ana: { v: 1, rd: [r(42 * j(7)), r(41 * j(8))], ac: [2, 2], acn: 3,
        oil: [{ hi: r(95 * j(9)), lo: 60, tr: r(40 * j(10)), mx: 95 }, { hi: 94, lo: 60, tr: 41, mx: 96 }],
        pair: { dt: r(5 * j(11) + up), dn: 0.2, df: 3, sp: 0.5 },
        us: { tq: [[60, 300, 900, 600, 100, 5, 0], [60, 300, 900, 600, 100, 5, 0]], tg: [[100, 200, 800, 700, 100, 10, 0, 0], [100, 200, 800, 700, 100, 10, 0, 0]], tw: [0.4, 0.38] },
        fq: { u: 600, f: 610, d: r(-1.6 * j(12)) }, sx: { t1: r(0.3 * j(13)), p0: 0.02, n1: 0.1, n2: 0.1, ra: 10, rs: 4, sp: 2 },
        pw: { hv: r(66 * j(14)), co: 55, ha: 20, ht: r(12 + 8 * Math.sin(i / 5)), hf: Math.round(1800 * j(15)), cr: r(52 * j(16)), ci: r(115 * j(17)), cp: 1.5, fq0: Math.round(2000 * j(18)) },
        nr: { sd: 0.2, m: 100.5 }, hl: { mx: Math.round(250 * j(19)), n: 0, c: 2 }, hf: { ne: 3, na: 0, e: { 'SENSOR 12 FAIL': 2, 'MAG CHIP': i % 2 } } } };
  });
}
