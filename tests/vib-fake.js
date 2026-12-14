// 가짜 진동 요약(80d mtVibSum 모양) — 📉 진동 추세 검사용 · 실제 HUMS 자료가 아니다(둥근 값 + 작은 흔들림)
//   n 비행 · 마지막 rise 비행 동안 센서 12(TRDS 3) 기어 SO1 이 오른다
function vibFakeSums(base, n = 30, rise = 6) {
  const out = [], j = (i, k) => 1 + 0.04 * Math.sin(i * 1.7 + k * 2.3);
  for (let i = 0; i < n; i++) {
    const up = i >= n - rise ? 1 + 0.25 * (i - (n - rise) + 1) : 1, r6 = (a, k) => [a, a * 0.3, a * 0.2, a * 0.5, a * 0.1, a * 0.05].map((v, q) => +(v * j(i, k + q)).toFixed(3));
    const vib = { n: 12,
      mr: { 4: { c: 3, L: r6(0.12, 1), V: r6(0.15, 2), A: r6(0.10, 3), Lp: 40, tk: +(0.6 * j(i, 4)).toFixed(3), lg: +(0.3 * j(i, 5)).toFixed(3) }, 2: { c: 2, L: r6(0.18, 6), V: r6(0.2, 7), A: r6(0.14, 8) } },
      tr: { 4: { c: 2, R: r6(0.3, 9), X: r6(0.25, 10) } },
      cp: { a: { 100: [1, 3.1, +(0.8 * j(i, 11)).toFixed(3), 0.5, 3.2], 139: [12, 3.0, +(0.9 * j(i, 12) * up).toFixed(3), 0.6, 3.1], 300: [1, +(0.4 * j(i, 13)).toFixed(3), 0.2] },
            g: { 139: [12, 3.0, +(0.7 * j(i, 14)).toFixed(3), 0.5, 3.0] } },
      en: { a: { 1: [+(1.1 * j(i, 15)).toFixed(3), 0.3, 0.2, 0.4, 0.1, 0.2], 2: [+(1.0 * j(i, 16)).toFixed(3), 0.3, 0.2, 0.4, 0.1, 0.2] } } };
    out.push({ ...base, id: 'VIB' + (base.tail || '') + i, t0: base.t0 - (n - i) * 2 * 864e5, vib });
  }
  return out;
}
