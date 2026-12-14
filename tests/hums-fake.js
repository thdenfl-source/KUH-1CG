function humsFakeMake(o = {}) {
  const put = (u8, of, b, w, v) => {   // 큰 자리부터 비트 쓰기(_humsBits 의 반대)
    v = ((v % 2 ** w) + 2 ** w) % 2 ** w;
    for (let k = 0; k < w; k++) { const bit = Math.floor(v / 2 ** (w - 1 - k)) % 2, s = of * 8 + b + k; if (bit) u8[s >> 3] |= 0x80 >> (s & 7); else u8[s >> 3] &= ~(0x80 >> (s & 7)); }
  };
  const N = 200, T0 = 0x0ba6, SES = o.ses ?? 7, chunks = [], [Y, M, D] = o.day || [2026, 12, 2], off = o.tgtOff || [0, 0];
  const rec = (kind, t, payload) => { const h = new Uint8Array(16 + payload.length + 4), dv = new DataView(h.buffer);
    dv.setUint32(0, 0x00010000 | kind); dv.setUint32(4, SES); dv.setUint32(8, t); dv.setUint32(12, payload.length); h.set(payload, 16); chunks.push(h); };
  // 세션 시작 — 시계(1/100 s) · DOS 날짜
  const st = new Uint8Array(8), sv = new DataView(st.buffer); sv.setUint32(0, Math.round((o.hour ?? 9.5) * 3600 * 100)); sv.setUint32(4, ((Y - 1980) << 9) | (M << 5) | D);
  rec(0x1fe1, T0, st);
  let lat = 34.2, lon = 128.6, alt = 0, fuel = o.fq0 ?? 2000;   // 땅에서 GPS 고도가 떠돈다(0 → 95ft) · 지상 활주 토크 25% — 그래도 땅
  const prof = [];
  for (let i = 0; i < N; i++) {
    let gs = 0, ias = 0, vs = 0, pit = 0, bnk = 0, tq = 15, nr = 100;
    if (i < 20) alt = i * 5;
    if (i >= 20 && i < 60) { alt = 100; ias = 4; pit = 5; tq = 66; }
    else if (i >= 60 && i < 160) { gs = 90; ias = 92; pit = 2; tq = 52; alt = 100 + Math.min(400, (i - 60) * 10); vs = i < 100 ? 600 : 0; bnk = i >= 120 && i < 130 ? 20 : 0; }
    else if (i >= 160 && i < 180) { gs = 30; ias = 30; pit = 6; tq = 40; alt = Math.max(0, 500 - (i - 160) * 25); vs = -1500; }
    else if (i >= 180) { alt = 0; tq = 15; }
    const run = n => (n === 1 ? i >= 2 : i >= 8) && i < 190, chk = i >= 5 && i < 15;
    const tqn = n => !run(n) ? 0 : chk ? (n === 1 ? 48 : 1) : tq;
    const E = [1, 2].map(n => ({ tq: tqn(n), ng: run(n) ? 68 + 0.35 * tqn(n) : i >= 190 ? 30 : n === 1 ? 30 : 0,
      np: run(n) ? 100 : 0, tgt: run(n) ? 300 + 4 * tqn(n) + off[n - 1] : n === 1 || i >= 190 ? 150 : 17, ff: run(n) ? 130 + 7 * tqn(n) : 0,
      op: run(n) ? 60 : 0, ot: run(n) ? 40 + Math.min(30, i * 0.2) : 20 }));
    // 외기(T1) 15°C − 2°C/1000ft · 정압은 표준 대기 · 전파 고도 = 고도 · 연료량 = 2000lb 에서 연료 흐름만큼 준다(모두 지어낸 둥근 값)
    const p = { lat, lon, alt, gs, ias, vs, pit, bnk, nr, coll: i >= 20 && i < 180 ? tq * 0.8 : chk ? 28 : 2.6, oat: (o.oat ?? 15) - 2 * alt / 1000, ralt: alt, fq: fuel };
    if (o.mod) o.mod(i, E, p);
    fuel -= (E[0].ff + E[1].ff) / 3600;
    prof.push({ lat: p.lat, lon: p.lon, alt: p.alt, gs: p.gs, ias: p.ias, vs: p.vs, pit: p.pit, bnk: p.bnk, tq: Math.max(E[0].tq, E[1].tq), E, coll: p.coll, oat: p.oat, ralt: p.ralt, fq: p.fq });
    const ts = 32 * i + (i >= 100 ? 128 : 0);   // i = 100 에서 헛 증가(+128) — 실제 시간은 1초만 흐른다
    const f06 = new Uint8Array(180), f66 = new Uint8Array(164), f46 = new Uint8Array(104);
    [[f06, 0x06], [f66, 0x66], [f46, 0x46]].forEach(([f, ty]) => { f[0] = ty; f[1] = ts >> 16; f[2] = (ts >> 8) & 255; f[3] = ts & 255; });
    put(f06, 4, 936, 32, Math.round(p.lat * 2 ** 18)); put(f06, 4, 968, 32, Math.round(p.lon * 2 ** 18));
    put(f06, 4, 1000, 24, Math.round(p.alt * 2)); put(f06, 4, 1044, 16, p.vs);
    put(f06, 4, 1060, 16, Math.round((p.vE ?? 0) * 8)); put(f06, 4, 1076, 16, Math.round((p.vN ?? p.gs) * 8));   // 대지속도 동 · 북(kt) — mod 가 p.vE · p.vN 을 주면(선회 · 바람) 그대로
    put(f66, 4, 1032, 16, (i % 2 ? 0x8000 : 0) | Math.round(p.ias * 16));   // 맨 윗 비트는 표지(깜빡임) — 빼고 읽어야 한다
    put(f66, 4, 1124, 16, Math.round(p.pit * 2 ** 15 / 180)); put(f66, 4, 1140, 16, Math.round(p.bnk * 2 ** 15 / 180));
    put(f66, 4, 1080, 16, Math.round(p.nr * 256)); put(f46, 4, 388, 16, Math.round(p.coll * 256));
    const p0 = 14.696 * (1 - 6.8756e-6 * p.alt) ** 5.2559;
    [513, 881].forEach(b => put(f66, 4, b, 16, Math.round(p.oat * 128))); [368, 736].forEach(b => put(f66, 4, b, 16, Math.round(p0 * 1024)));
    put(f46, 4, 726, 14, Math.max(0, Math.round(p.ralt))); put(f06, 4, 847, 12, Math.max(0, Math.round(p.fq)));
    E.forEach((e, k) => { const b = 260 + 321 * k;   // 엔진 한 벌 — 16비트 여덟 칸(1번 260 · 2번 581)
      put(f46, 4, b + 16, 16, Math.round(e.ng * 128)); put(f46, 4, b + 32, 16, Math.round(e.np * 128));
      put(f46, 4, b + 80, 16, Math.round(e.tq * 128)); put(f46, 4, b + 112, 16, Math.round(e.tgt * 32));
      put(f66, 4, 646 + 368 * k, 16, Math.round(e.ff * 2));
      put(f06, 4, [401, 610][k], 16, Math.round(e.op * 128)); put(f06, 4, [417, 626][k], 16, Math.round(e.ot * 64)); });
    const pl = new Uint8Array(180 + 164 + 104 + 1); pl.set(f06, 0); pl.set(f66, 180); pl.set(f46, 344); pl[448] = 0xff;
    if (!(o.skip && o.skip(i))) rec(0x1122, T0 + 16 * i, pl);   // 기록 시각(1/16 s) = 틀 시각/2 + k · o.skip(i) — 그 초의 기록을 빼서 끊긴 곳을 만든다
    lat += (p.vN ?? gs) / 3600 / 60; lon += (p.vE ?? 0) / 3600 / 60 / Math.cos(lat * Math.PI / 180);
  }
  if (o.end !== false) chunks.push(new Uint8Array(16).fill(0xff));
  const tot = chunks.reduce((s, c) => s + c.length, 0), u8 = new Uint8Array(tot); let at = 0; chunks.forEach(c => { u8.set(c, at); at += c.length; });
  return { u8, prof, ident: new TextEncoder().encode(`ACFT KUH-1CG\nTAIL ${o.tail || 'KUH 1001'}\n`) };
}
