// ══ 흰수리(KUH) HUMS → 강평 · GPX/KML 변환 ══
// HUMS 자료(zip 통째 · MFLIT.HSD · INDEX.INX)를 올리면 브라우저 안에서 읽어 비행 항적으로 바꾼다 — 서버로 보내지 않는다.
//   강평에 바로 올리고(3D 다시 보기 · 그래프 · 사건) GPX(점마다 IAS · 승강률 · 자세 · 엔진 값) · KML 로 저장한다.
// 형식(ICD 없이 실제 자료에서 맞춘 것 — 2026-12 · KUH HUMS MFLIT):
//   기록 = [표지 u32(아래 16비트가 종류)][세션 u32][t u32 · 1/16 s][길이 u32] + 내용 + CRC 4바이트 · 0xff 로 채움
//     0x1fe1 = 세션 시작(내용 앞 8바이트: 시계 u32 · 1/100 s · DOS 날짜 u32) · 0x1122 = 비행 자료
//   0x1122 안 = 작은 틀의 줄 [종류 u8][시각 u24 · 1/32 s] + 자료 — 종류마다 길이가 정해져 있다(HUMS_FR) · 0xff 면 끝
//     시각은 가끔 128 씩 헛되이 뛴다(실제 시간은 흐르지 않음 — 그 자리에서 비행기는 한 걸음만 움직였다) → 빼고 쓴다
//   0x06(1 Hz) 위도 · 경도 · 고도 · 승강률 · 동/북 속도 · 오일 · 연료량 / 0x66(8 Hz) IAS · 피치 · 롤 · NR · 연료 흐름 · T1 · P0 / 0x46(4 Hz) 엔진 두 벌 · 컬렉티브 · 전파 고도
//   비트 자리는 HUMS_F — 비트 번호는 틀 자료(머리 4바이트 뒤) 맨 앞에서 센다(큰 자리부터) · IAS 는 16비트의 맨 윗 비트(표지)를 뺀 15비트
//   0x46 엔진 칸은 16비트 여덟 개가 엔진마다 한 벌(1번 260 · 2번 581 — 321비트 사이): NG · NP · TQ(%, ÷128) · TOT(°C, 부호 ÷32)
//     어느 쪽이 1번인지 — 시동 순서(먼저 도는 쪽)와 한 엔진씩 거는 지상 점검에서 맞췄다 · 연료 흐름(pph)은 0x66 의 두 칸(÷2)
//   0x46 388 은 엔진 토크가 아니라 컬렉티브 위치(%)다 — 땅에서 평피치 2.6 · IDLE 에서 레버만 올려도 9.7 로 뛰고 엔진 값은 그대로,
//     연료 흐름은 이 칸이 아니라 엔진 TQ 를 따른다(같은 연료로 순항 72 · 제자리 65) → coll 로 따로 둔다
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const HUMS_FR = { 0x06: 180, 0x26: 68, 0x46: 104, 0x66: 164, 0x86: 68, 0xa6: 68 };   // 머리 4바이트를 넣은 길이
  const HUMS_F = {   // [틀, 비트, 폭, 부호, 배율]
    lat: [0x06, 936, 32, 1, 2 ** -18], lon: [0x06, 968, 32, 1, 2 ** -18], alt: [0x06, 1000, 24, 1, 0.5], vs: [0x06, 1044, 16, 1, 1],
    vE: [0x06, 1060, 16, 1, 1 / 8], vN: [0x06, 1076, 16, 1, 1 / 8],
    ias: [0x66, 1033, 15, 0, 1 / 16], pit: [0x66, 1124, 16, 1, 180 / 2 ** 15], bnk: [0x66, 1140, 16, 1, 180 / 2 ** 15], nr: [0x66, 1080, 16, 0, 1 / 256],
    ng1: [0x46, 276, 16, 0, 1 / 128], np1: [0x46, 292, 16, 0, 1 / 128], tq1: [0x46, 340, 16, 0, 1 / 128], tgt1: [0x46, 372, 16, 1, 1 / 32],
    ng2: [0x46, 597, 16, 0, 1 / 128], np2: [0x46, 613, 16, 0, 1 / 128], tq2: [0x46, 661, 16, 0, 1 / 128], tgt2: [0x46, 693, 16, 1, 1 / 32],
    ff1: [0x66, 646, 16, 0, 1 / 2], ff2: [0x66, 1014, 16, 0, 1 / 2], coll: [0x46, 388, 16, 0, 1 / 256],
    // 2026-12 실제 자료에서 더 맞춘 칸 — 엔진 입구 공기 온도 T1(°C · 앞으로 날 때만 외기에 가깝다 · 땅에서는 엔진 열에 데워진다) ·
    //   정압 P0(psia — 해면 1013hPa 가까이 · 오르면 준다) · 전파 고도(ft · 땅에서 0 · 바다 위 GPS 고도와 몇 ft 안) ·
    //   엔진 오일 압력(psi) · 온도(°C) · 연료량(lb — 연료 흐름을 쌓은 값과 5% 안에서 함께 준다)
    t11: [0x66, 513, 16, 1, 1 / 128], t12: [0x66, 881, 16, 1, 1 / 128], p01: [0x66, 368, 16, 0, 1 / 1024], p02: [0x66, 736, 16, 0, 1 / 1024],
    ralt: [0x46, 726, 14, 0, 1], op1: [0x06, 401, 16, 1, 1 / 128], op2: [0x06, 610, 16, 1, 1 / 128], ot1: [0x06, 417, 16, 0, 1 / 64], ot2: [0x06, 626, 16, 0, 1 / 64],
    fq: [0x06, 847, 12, 0, 1],
  };
  const HUMS_ENG = ['ng1', 'np1', 'tq1', 'tgt1', 'ng2', 'np2', 'tq2', 'tgt2'];   // 0x46 에서 읽는 엔진 칸(ff 는 0x66)
  // 비트 읽기 — o: 바이트 자리(틀 자료 시작) · b: 비트 번호 · w: 폭(≤ 40)
  function _humsBits(u8, o, b, w, signed) {
    const s = o * 8 + b, i0 = s >> 3, i1 = (s + w - 1) >> 3; let v = 0;
    for (let i = i0; i <= i1; i++) v = v * 256 + u8[i];
    v = Math.floor(v / 2 ** ((i1 - i0 + 1) * 8 - (s & 7) - w)) % 2 ** w;
    return signed && v >= 2 ** (w - 1) ? v - 2 ** w : v;
  }
  // MFLIT.HSD → { session, clk, date, pts: [{ t(ms) · lat · lon · altM · x }], air[] } — 못 읽으면 null
  //   index(INDEX.INX — 있으면)는 시작 기록이 없을 때 시계 · 날짜를 거기서 · tz: HUMS 시계의 시간대(시 — 기본 한국 시간 +9)
  //   session: 한 MFLIT 에 비행(세션)이 여럿 들었을 때 그 세션만(humsSessions — 🔧 MAINTENANCE 80-maint.js) · null 이면 모두
  function humsParse(buf, { index = null, tz = 9, fileTime = Date.now(), session: want = null } = {}) {
    const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    const fr = { 0x06: [], 0x46: [], 0x66: [] }, all = [], recs = []; let start = null, session = null;
    for (let off = 0; off + 16 <= u8.length;) {
      const tag = dv.getUint32(off), ses = dv.getUint32(off + 4), t = dv.getUint32(off + 8), len = dv.getUint32(off + 12);
      if (tag === 0xffffffff || len > 100000 || off + 16 + len > u8.length) break;
      const kind = tag & 0xffff, p0 = off + 16;
      const mine = want === null || ses === want;
      if (kind === 0x1fe1 && !start && len >= 8 && mine) start = { clk: dv.getUint32(p0), date: dv.getUint32(p0 + 4), t };
      if (kind === 0x1122 && mine) {
        if (session === null) session = ses;
        let last = -1;
        for (let p = p0; p < p0 + len && u8[p] !== 0xff;) {
          const ty = u8[p], L = HUMS_FR[ty]; if (!L) break;
          const ts = (u8[p + 1] << 16) | (u8[p + 2] << 8) | u8[p + 3];
          all.push(ts); last = ts; if (fr[ty]) fr[ty].push([ts, p + 4]);
          p += L;
        }
        if (last >= 0) recs.push([t, last]);
      }
      off += 20 + len;
    }
    if (fr[0x06].length < 2) return null;
    // 헛 증가(틈 > 100 · 128 씩) 빼기
    const U = Array.from(new Set(all)).sort((a, b) => a - b), J = [];
    for (let i = 1; i < U.length; i++) if (U[i] - U[i - 1] > 100) J.push(U[i]);
    const tsc = ts => { let lo = 0, hi = J.length; while (lo < hi) { const m = (lo + hi) >> 1; if (J[m] <= ts) lo = m + 1; else hi = m; } return ts - 128 * lo; };
    // 기록 시각(1/16 s) = 틀 시각/2 + k — k 는 기록마다 마지막 틀로 맞춘 가운데값
    const ks = recs.map(([t, z]) => t - tsc(z) / 2).sort((a, b) => a - b), k = ks.length ? ks[ks.length >> 1] : 0;
    if (!start && index) start = _humsIndex(index, session);
    let day0;
    if (start) { const d = start.date; day0 = Date.UTC(1980 + (d >>> 9), ((d >>> 5) & 15) - 1, d & 31) - tz * 3600e3; }
    else { const d = new Date(fileTime); day0 = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - tz * 3600e3; }
    const clk = start ? start.clk / 100 : 0, t0 = start ? start.t : 0;
    const near = (ty, ts) => { const A = fr[ty]; if (!A.length) return -1; let lo = 0, hi = A.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (A[m][0] < ts) lo = m + 1; else hi = m; } return A[lo][1]; };
    const get = (o, f) => { const [, b, w, sg, sc] = f; return _humsBits(u8, o, b, w, sg) * sc; };
    const F = HUMS_F, pts = [];
    for (const [ts, o6] of fr[0x06]) {
      const c = tsc(ts), o66 = near(0x66, ts), o46 = near(0x46, ts);
      const lat = get(o6, F.lat), lon = get(o6, F.lon); if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180) || (lat === 0 && lon === 0)) continue;
      const vE = get(o6, F.vE), vN = get(o6, F.vN), x = { vs: get(o6, F.vs), gsMs: Math.hypot(vE, vN) * NM2M / 3600, crs: (Math.atan2(vE, vN) * 180 / Math.PI + 360) % 360 };
      if (o66 >= 0) { x.ias = get(o66, F.ias); x.pit = get(o66, F.pit); x.bnk = get(o66, F.bnk); x.nr = get(o66, F.nr); x.ff1 = get(o66, F.ff1); x.ff2 = get(o66, F.ff2);
        const p0 = (get(o66, F.p01) + get(o66, F.p02)) / 2;   // 정압이 없는(0) 틀은 T1 도 없다 — 둘 다 빼 둔다
        if (p0 > 5) { x.p0 = p0; x.p01 = get(o66, F.p01); x.p02 = get(o66, F.p02); x.t11 = get(o66, F.t11); x.t12 = get(o66, F.t12); } }   // P0 1 · 2 따로도(🔬 센서 교차 점검)
      // 토크(tq) — 두 엔진 가운데 높은 쪽(한계는 엔진마다 · 땅에서 한 엔진씩 거는 점검에서도 걸린 쪽이 보인다)
      if (o46 >= 0) { for (const k of HUMS_ENG) x[k] = get(o46, F[k]); x.coll = get(o46, F.coll); x.tq = Math.max(x.tq1, x.tq2); x.ralt = get(o46, F.ralt); }
      for (const k of ['op1', 'op2', 'ot1', 'ot2']) x[k] = get(o6, F[k]);
      const fq = get(o6, F.fq); if (fq > 0) x.fq = fq;
      pts.push({ t: day0 + (clk + (c / 2 + k - t0) / 16) * 1000, lat, lon, altM: get(o6, F.alt) * FT2M, x });
    }
    if (pts.length < 2) return null;
    return { session, date: start ? start.date : null, tz, hasClock: !!start, pts, ...humsPhases(pts) };
  }
  // 이 MFLIT 에 든 비행 세션 번호(비행 자료 기록 0x1122 의 차례대로)
  function humsSessions(buf) {
    const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), S = [];
    for (let off = 0; off + 16 <= u8.length;) {
      const tag = dv.getUint32(off), ses = dv.getUint32(off + 4), len = dv.getUint32(off + 12);
      if (tag === 0xffffffff || len > 100000 || off + 16 + len > u8.length) break;
      if ((tag & 0xffff) === 0x1122 && !S.includes(ses)) S.push(ses);
      off += 20 + len;
    }
    return S;
  }
  // INDEX.INX — 256바이트마다 [세션 · 번호 · DOS 날짜 · 시계(1/100 s) · t] — 세션이 같은 첫 줄
  function _humsIndex(buf, session) {
    const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    for (let o = 0; o + 20 <= u8.length; o += 256) {
      const s = dv.getUint32(o); if (s === 0xffffffff) break;
      if (session === null || s === session) return { date: dv.getUint32(o + 8), clk: dv.getUint32(o + 12), t: dv.getUint32(o + 16) };
    }
    return null;
  }
  // 공중 · 이륙 · 착륙 · 제자리 — 대지속도 20kt 넘거나 로터 토크(두 엔진 평균) 40% 넘으면 공중
  //   (땅에서는 평피치 15% · 한 엔진씩 거는 점검도 평균 25% 아래 · 제자리는 80% 안팎)
  //   GPS 고도는 땅에서도 수십 ft 씩 떠돌아(켠 뒤 몇 분) 고도로는 가리지 않는다 — 토크가 없는 자료만 처음 1분 아래 10% + 60ft 로
  //   5초보다 짧은 끊김 · 튐은 앞뒤에 맞춘다(토크는 4 Hz 표본이라 땅에서도 한 번씩 튄다)
  const _humsRotTq = x => Number.isFinite(x.tq1) && Number.isFinite(x.tq2) ? (x.tq1 + x.tq2) / 2 : x.tq;
  function humsPhases(pts) {
    const ft = p => p.altM / FT2M, kt = p => p.x.gsMs * 3600 / NM2M, hasTq = pts.some(p => Number.isFinite(_humsRotTq(p.x)));
    const g0 = pts.slice(0, 60).map(ft).sort((a, b) => a - b), gnd = g0[Math.floor(g0.length / 10)];
    const air = pts.map(p => kt(p) > 20 || (hasTq ? _humsRotTq(p.x) > 40 : ft(p) > gnd + 60));
    const fix = v => { for (let i = 0; i < air.length;) { if (air[i] !== v) { i++; continue; } let j = i; while (j < air.length && air[j] === v) j++; if (j - i < 5 && i > 0 && j < air.length) air.fill(!v, i, j); i = j; } };
    fix(false); fix(true);
    const to = air.indexOf(true), ld = air.lastIndexOf(true), hov = [], legs = [];   // legs: 공중 구간마다 [이륙, 착륙]
    for (let i = 0; i < air.length;) { if (!air[i]) { i++; continue; } let j = i; while (j + 1 < air.length && air[j + 1]) j++; legs.push([i, j]); i = j + 1; }
    for (let i = Math.max(0, to); to >= 0 && i < ld;) {
      if (air[i] && kt(pts[i]) < 10) { let j = i; while (j < ld && air[j] && kt(pts[j]) < 10) j++; if (j - i >= 30) hov.push([i, j]); i = j; } else i++;
    }
    return { air, to, ld, hov, legs, gnd };
  }
  // 엔진 사건 — 엔진마다 시동(NG 가 60% 를 넘을 때) · 정지(40% 아래로) · 가장 높은 TQ · TOT(한 번씩)
  function _humsEngEvents(P, e) {
    if (!P.some(p => Number.isFinite(p.x.ng1))) return;
    [1, 2].forEach(n => {
      let run = P[0].x[`ng${n}`] >= 60;
      P.forEach((p, i) => { const g = p.x[`ng${n}`]; if (!Number.isFinite(g)) return;
        if (!run && g >= 60) { run = true; e(i, `${n}번 엔진 시동 — NG ${g.toFixed(0)}% · TOT ${Math.round(p.x[`tgt${n}`])}°C`); }
        else if (run && g < 40) { run = false; e(i, `${n}번 엔진 정지`); } });
    });
    const top = k => P.reduce((b, p, i) => (p.x[k] > (P[b].x[k] ?? -1e9) ? i : b), 0);
    const ti = top('tq'), g1 = top('tgt1'), g2 = top('tgt2'), gi = P[g1].x.tgt1 >= P[g2].x.tgt2 ? g1 : g2, x = P[ti].x, y = P[gi].x;
    e(ti, `가장 높은 토크 — TQ1 ${x.tq1.toFixed(0)}% · TQ2 ${x.tq2.toFixed(0)}% · NG ${x.ng1.toFixed(1)}/${x.ng2.toFixed(1)}%`);
    e(gi, `가장 높은 TOT — ${Math.round(y.tgt1)}/${Math.round(y.tgt2)}°C`);
  }
  // 강평 사건 — 이륙 · 착륙(공중 구간마다) · 제자리(몇 초 · 고도 · 토크) · 가장 먼 곳 · 엔진(시동 · 정지 · 최대)
  function _humsEvents(H) {
    const P = H.pts, T = i => (P[i].t - P[0].t) / 1000, ev = [], ft = p => p.altM / FT2M;
    const e = (i, txt, kind = '') => ev.push({ t: T(i), i, txt, kind });
    e(0, `HUMS 세션 ${H.session ?? '?'} — ${P.length}점${H.hasClock ? '' : ' (시작 시각 없음 — 날짜는 파일 날짜)'}`);
    H.legs.forEach(([a, b], n) => { const k = H.legs.length > 1 ? ` ${n + 1}` : ''; e(a, '이륙' + k); if (b < P.length - 1) e(b, '착륙' + k); });
    H.hov.forEach(([a, b], n) => { const s = P.slice(a, b), m = k => s.reduce((v, p) => v + (p.x[k] || 0), 0) / s.length;
      e(a, `제자리 ${n + 1} — ${b - a}초 · ${Math.round(s.reduce((v, p) => v + ft(p), 0) / s.length)}ft · 토크 ${m('tq').toFixed(0)}%`); });
    let far = 0, fd = 0; P.forEach((p, i) => { const d = distance(P[0].lat, P[0].lon, p.lat, p.lon); if (d > fd) { fd = d; far = i; } });
    if (fd > 1) e(far, `가장 먼 곳 ${fd.toFixed(1)}NM`);
    _humsEngEvents(P, e);
    return ev.sort((a, b) => a.t - b.t);
  }
  // 강평에 올린다 — 1초 점이라 강평 줄과 하나씩 맞는다(지상 · 공중도 넣는다)
  function humsShow(H, name) {
    const rows = _fdrFromPts(H.pts); if (!rows) return false;
    if (rows.length === H.pts.length) rows.forEach((r, i) => { r.gnd = !H.air[i]; });
    _fdrShow(rows, _humsEvents(H), name, null, H.pts[0].t);
    if (!_dbf.open) dbfOpen(); else dbfRender();
    _dbfMap(true); return true;
  }
  // ── 🔧 HUMS 분석 🎬 — 그 순간을 강평에서(80g-maint-train.js mtDbfGo) ──
  //   비행을 강평 저장 목록(IndexedDB — 28-debrief.js · 엔진 칸까지 · 같은 이름은 바꾼다)에 넣고 가려는 시각(초)을 sessionStorage humsDbfAt 에 적는다.
  //   HUMS 분석은 시작 화면 위에서 돈다 — 화면을 고르면(기종을 바꿔 다시 불러와도 같은 탭이면) 앱이 뜬 뒤 그 비행을 강평에 올리고 그 시각으로 옮긴다
  const HUMS_DBF_KEY = 'humsDbfAt';
  async function humsDbfQueue(H, name, at, txt) {
    const rows = _fdrFromPts(H.pts); if (!rows) return false;
    if (rows.length === H.pts.length) rows.forEach((r, i) => { r.gnd = !H.air[i]; });
    await fdrStoreReady;
    const k = rows.findIndex(r => r.t >= at), ev = _humsEvents(H).concat({ t: at, i: k < 0 ? rows.length - 1 : k, txt: '🎬 ' + txt, kind: 'warn' }).sort((a, b) => a.t - b.t);
    const rec = _fdrPack(name, rows, { ac: 'aw189', t0: H.pts[0].t, ev, f: _FDR_F.concat(FDR_ENG.map(([q]) => q)) });
    _fdrStore = (_fdrStore || []).filter(r => r.name !== rec.name); _fdrStore.unshift(rec); _fdrStore.length = Math.min(_fdrStore.length, FDR_SAVE_MAX);
    if (!(await _fdrPersist())) return false;
    try { sessionStorage.setItem(HUMS_DBF_KEY, JSON.stringify({ name: rec.name, at, txt })); } catch (e) { _swallow(e); return false; }
    humsDbfWatch(); return true;
  }
  // 앱이 뜨면(잠금 풀림 · 고른 화면이 자리 잡음 — 14b-simgnd.js vfrStartDone) 한 번
  function humsDbfWatch() {
    frameOn('humsDbf', () => {
      let q = null; try { q = JSON.parse(sessionStorage.getItem(HUMS_DBF_KEY) || 'null'); } catch (e) { _swallow(e); }
      if (!q) { frameOff('humsDbf'); return; }
      if (window.gateLocked || !window.vfrStartDone) return;
      frameOff('humsDbf'); sessionStorage.removeItem(HUMS_DBF_KEY);
      fdrStoreReady.then(() => {
        const i = fdrSavedList().findIndex(r => r.name === q.name); if (i < 0 || !fdrLoadFlight(i)) { uiToast('🎬 강평에 올릴 비행을 찾지 못했습니다', 'err'); return; }
        const k = fdr.rows.findIndex(r => r.t >= q.at);
        if (!_dbf.open) dbfOpen();
        _dbfSeek(k < 0 ? fdr.rows.length - 1 : k); _dbfMap(true);
        uiToast(`🎬 ${q.txt} — ▶ 3D 다시 보기로 그 순간을 봅니다`);
      }).catch(_swallow);
    }, 4);
  }
  appReady(() => { try { if (sessionStorage.getItem(HUMS_DBF_KEY)) humsDbfWatch(); } catch (e) { _swallow(e); } });

  // ── 파일 받기 — zip(HUMS 폴더 통째) · MFLIT.HSD(+ INDEX.INX) ──
  const _hums = { H: null, name: '', src: null };
  // 파일 묶기 — zip 마다 한 묶음(그 안의 MFLIT · INDEX · IDENT) · 낱 파일은 폴더마다 한 묶음(📁 폴더 열기 · 폴더 끌어 놓기 — 하위 폴더까지 ·
  //   폴더 경로는 webkitRelativePath 또는 humsDir) · 경로가 없는 낱 파일은 모두 한 묶음
  //   → { groups: [{ name, mflit, index, ident, vib, logs, files, fileTime }], err } (MFLIT 이 없는 묶음은 뺀다 · 하나도 없으면 err · vib = 진동 파일들 또는 null)
  // HUMS 폴더에서 읽는 파일 — 비행 자료(MFLIT · INDEX · IDENT) + 진동(로터 RTB · 구동계 TRN · 엔진 ENG — 자동 ACI · 손 MCI · 🔧 정비 🌀 진동 80d-maint-vib.js)
  //   + HUMS 자체 기록(STATUS 이착륙 사건 · ERROR 오류 · ALERT 경보 · CONFIG 설정 — 🔧 정비 🩺 HUMS 상태 80h-maint-report.js)
  const HUMS_TAKE = /^(MFLIT\.HSD|INDEX\.INX|IDENT\.HSD|(RTB|TRN|ENG)[AM]CI\.HSD|(STATUS|ERROR|ALERT|CONFIG)\.HSD)$/;
  async function humsGather(files) {
    const G = [], L = new Map();
    const take = (P, n, data) => { const k = String(n).split(/[\\/]/).pop().toUpperCase(); if (HUMS_TAKE.test(k) && !P[k]) P[k] = data; };
    for (const f of Array.from(files || [])) {
      if (/\.zip$/i.test(f.name)) {
        try { await libNeed('zip'); } catch (e) { _swallow(e); return { groups: [], err: 'zip 을 여는 도구를 읽지 못했습니다(인터넷 연결을 확인하세요).' }; }
        const z = await JSZip.loadAsync(f), P = {}; let fileTime = f.lastModified || Date.now();
        for (const [n, ent] of Object.entries(z.files)) if (!ent.dir && HUMS_TAKE.test(n.split('/').pop().toUpperCase())) { take(P, n, await ent.async('uint8array')); if (ent.date) fileTime = +ent.date; }
        G.push({ name: f.name, P, fileTime });
      } else {
        const k = String(f.name).toUpperCase(); if (!HUMS_TAKE.test(k)) continue;   // HUMS 파일만 읽는다(폴더 안의 다른 파일은 열지 않는다)
        const dir = humsDirOf(f); let g = L.get(dir); if (!g) L.set(dir, g = { name: dir || f.name, P: {}, fileTime: f.lastModified || Date.now() });
        if (!g.P[k]) g.P[k] = new Uint8Array(await f.arrayBuffer());
      }
    }
    G.push(...L.values());
    const vib = P => { const o = {}; for (const [k, f] of [['rtb', 'RTBACI'], ['trn', 'TRNACI'], ['eng', 'ENGACI'], ['rtbM', 'RTBMCI'], ['trnM', 'TRNMCI'], ['engM', 'ENGMCI']]) if (P[f + '.HSD']) o[k] = P[f + '.HSD']; return Object.keys(o).length ? o : null; };
    const logs = P => { const o = {}; for (const k of ['STATUS', 'ERROR', 'ALERT', 'CONFIG']) if (P[k + '.HSD']) o[k.toLowerCase()] = P[k + '.HSD']; return Object.keys(o).length ? o : null; };
    const groups = G.filter(g => g.P['MFLIT.HSD']).map(g => ({ name: g.name, mflit: g.P['MFLIT.HSD'], index: g.P['INDEX.INX'] || null, ident: g.P['IDENT.HSD'] || null, vib: vib(g.P), logs: logs(g.P),
      files: Object.keys(g.P).sort(), fileTime: g.fileTime }));
    return { groups, err: groups.length ? '' : 'HUMS 비행 자료(MFLIT.HSD)를 찾지 못했습니다.\nHUMS 폴더를 묶은 zip 이나 MFLIT.HSD 를 고르세요.' };
  }
  // 파일이 든 폴더 경로(📁 폴더 열기 — webkitRelativePath · 끌어 놓은 폴더 — humsDir) · 없으면 ''
  function humsDirOf(f) { const p = String(f.humsDir || f.webkitRelativePath || ''); return p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : ''; }
  // 고른 · 끌어 놓은 파일을 HUMS 한 묶음(폴더 하나 · zip 하나)씩 나눈다 → [[파일 …] …](경로 차례) — 폴더를 통째로 읽을 때 몇 묶음씩 차례로(80b _mtLoadDir)
  function humsUnits(files) {
    const M = new Map();
    for (const f of Array.from(files || [])) {
      const zip = /\.zip$/i.test(f.name); if (!zip && !HUMS_TAKE.test(String(f.name).toUpperCase())) continue;
      const k = zip ? humsDirOf(f) + '/' + f.name + '\u0000' + M.size : humsDirOf(f);
      (M.get(k) || M.set(k, []).get(k)).push(f);
    }
    return [...M.entries()].sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0).map(e => e[1]);
  }
  // 끌어 놓은 것(폴더 포함)을 파일로 — 폴더면 하위 폴더까지 모두(webkitGetAsEntry) · 파일마다 humsDir 에 경로
  //   drop 이벤트 안에서 곧바로 불러야 한다(이벤트가 끝나면 항목이 비므로 entry 를 먼저 모은다) → Promise<[File …]> · 폴더가 없으면 null
  function humsDropFiles(dt) {
    const E = [...((dt && dt.items) || [])].map(it => it.kind === 'file' && it.webkitGetAsEntry ? it.webkitGetAsEntry() : null);
    if (!E.some(e => e && e.isDirectory)) return null;
    const out = [], file = (e, p) => new Promise(ok => e.file(f => { try { f.humsDir = p ? p + '/' + f.name : f.name; } catch (x) { _swallow(x); } out.push(f); ok(); }, () => ok()));
    const dir = async (e, p) => {
      const r = e.createReader(), all = [];
      for (;;) { const b = await new Promise(ok => r.readEntries(ok, () => ok([]))); if (!b.length) break; all.push(...b); }   // 한 번에 100개씩 — 빌 때까지
      for (const c of all) await walk(c, p);
    };
    const walk = (e, p) => !e ? null : e.isDirectory ? dir(e, p ? p + '/' + e.name : e.name) : file(e, p);
    return (async () => { for (const e of E) await walk(e, ''); return out; })();
  }
  // 기체 번호 — IDENT.HSD 글자에서(예: KUH 1001)
  function humsTail(ident) { return ident ? (String.fromCharCode(...ident.slice(0, 4096)).match(/KUH[_ -]?\d{3,}/) || [''])[0] : ''; }
  async function humsFromFiles(files) {
    files = Array.from(files || []); if (!files.length) return false;
    const { groups: [g], err } = await humsGather(files);
    if (!g) { uiAlert(err); return false; }
    _hums.src = { mflit: g.mflit, index: g.index, ident: g.ident, fileTime: g.fileTime };
    return humsConvert();
  }
  // 변환 → 강평 · 결과 창(GPX · KML 저장 · 시간대)
  function humsConvert(tz = _hums.tz ?? 9) {
    const s = _hums.src; if (!s) return false;
    _hums.tz = tz;
    const H = humsParse(s.mflit, { index: s.index, tz, fileTime: s.fileTime });
    if (!H) { uiAlert('HUMS 자료에서 위치를 읽지 못했습니다(흰수리 MFLIT 형식이 아닐 수 있습니다).'); return false; }
    const tail = humsTail(s.ident);
    const d = new Date(H.pts[0].t + tz * 3600e3), p2 = n => String(n).padStart(2, '0');
    _hums.H = H; _hums.name = `${tail || 'KUH'} HUMS ${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())} #${H.session ?? ''}`.trim();
    humsShow(H, _hums.name);
    _humsWin.open(); return true;
  }
  function humsSave(fmt) {
    const H = _hums.H; if (!H) return;
    const W = [];
    const at = (name, i) => W.push({ name, lat: H.pts[i].lat, lon: H.pts[i].lon }), k = n => H.legs.length > 1 ? ` ${n + 1}` : '';
    H.legs.forEach(([a, b], n) => { at('이륙' + k(n), a); if (b < H.pts.length - 1) at('착륙' + k(n), b); });
    H.hov.forEach(([a], n) => at(`제자리 ${n + 1}`, a));
    gpxKmlSave(_hums.name.replace(/[^\w가-힣 #-]/g, '').replace(/[ #]+/g, '_'), fmt, { name: _hums.name, wpts: W, track: H.pts });
  }
  // 요약 · 시간대 · 저장
  const _humsWin = appModal('hums-wrap', {
    attr: 'hm',
    onClick(k) { if (k === 'gpx' || k === 'kml') humsSave(k); else if (k.startsWith('tz:')) humsConvert(+k.slice(3)); else if (k === 'pick') humsPick(); },
    onOpen: w => _humsRender(w),
  });
  function _humsRender(w) {
    const H = _hums.H, P = H ? H.pts : [], ft = p => p.altM / FT2M, mx = (f, a = P) => a.reduce((v, p) => Math.max(v, f(p)), -1e9);
    const hms = t => new Date(t + _hums.tz * 3600e3).toISOString().slice(11, 19), A = H && H.to >= 0 ? P.slice(H.to, H.ld + 1) : P;
    const eng = P.some(p => Number.isFinite(p.x.ng1));
    const row = (a, b) => `<div class="set-row"><span>${a}</span><div>${b}</div></div>`;
    const tzb = (v, l) => `<button class="sim-btn ${_hums.tz === v ? 'on' : ''}" data-hm="tz:${v}">${l}</button>`;
    w.innerHTML = `<div class="set-box"><div class="set-bar"><b>🛩 HUMS 변환 — ${escHtml(_hums.name)}</b><button class="sim-btn" data-hm="x">✕</button></div>
    ${H ? row('기록', `${hms(P[0].t)} ~ ${hms(P[P.length - 1].t)} · ${P.length}점(1초)`) +
        (H.to >= 0 ? row('이륙 → 착륙', `${hms(P[H.to].t)} → ${hms(P[H.ld].t)} · ${Math.round((P[H.ld].t - P[H.to].t) / 60000)}분 · 이착륙 ${H.legs.length}번 · 제자리 ${H.hov.length}번`) : '') +
        row('최대', `고도 ${Math.round(mx(ft, A))}ft · IAS ${Math.round(mx(p => p.x.ias || 0, A))}kt · 토크 ${Math.round(mx(p => p.x.tq || 0, A))}% · 경사 ${Math.round(mx(p => Math.abs(p.x.bnk || 0), A))}°`) +
        (eng ? row('엔진 최대', [1, 2].map(n => `${n}번 TQ ${Math.round(mx(p => p.x[`tq${n}`] || 0))}% · NG ${mx(p => p.x[`ng${n}`] || 0).toFixed(1)}% · TOT ${Math.round(mx(p => p.x[`tgt${n}`] || 0))}°C`).join('<br>')) : '') +
        row('HUMS 시계', tzb(9, '한국 시간(KST)') + tzb(0, 'UTC')) +
        row('저장', '<button class="sim-btn" data-hm="gpx">GPX 저장</button><button class="sim-btn" data-hm="kml">KML 저장</button><button class="sim-btn" data-hm="pick">다른 HUMS 열기</button>') : ''}
    <div class="set-note">강평에 올렸습니다 — '3D 다시 보기'로 실제 자세(피치 · 롤) · IAS · 승강률과 엔진 값(엔진마다 TQ · NG · NP · TOT ·
      연료 흐름 · NR)이 계기에 그대로 나옵니다(PFD 엔진 칸 · SYSTEM · 로터 회전 · 소리).
      GPX 는 점마다 이 값들과 컬렉티브 위치를 담고(다시 열면 그대로), KML 은 자리 · 고도 · 시간만 담습니다.
      자료는 이 기기 안에서만 읽습니다(어디로도 보내지 않습니다). 기수(HDG)는 이 HUMS 의 기록 항목에서 찾지 못해(자세는 피치 · 롤만 기록됨) 진로로 대신합니다(제자리 비행 중에는 앞 값을 둡니다).</div></div>`;
  }
  // 파일 고르기 — zip · HSD · INX(여러 개 함께) · iOS 는 accept 가 낯선 확장자(.hsd)를 회색으로 막으므로 거르지 않는다(gpxKmlPick 과 같다)
  function humsPick() {
    dbfOpen();
    const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.style.display = 'none'; document.body.appendChild(inp);
    inp.onchange = () => { const f = Array.from(inp.files); inp.remove(); if (f.length) humsFromFiles(f).catch(e => { _swallow(e); uiAlert('HUMS 를 읽지 못했습니다 — ' + e.message); }); };
    inp.addEventListener('cancel', () => inp.remove());
    inp.click();
  }
  // 📂 열기 · 지도 FDR 단추 — GPX · KML 은 글로, HUMS(zip · HSD)는 위 변환으로
  function dbfPickAny() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.style.display = 'none'; document.body.appendChild(inp);
    inp.onchange = () => {
      const f = Array.from(inp.files); inp.remove(); if (!f.length) return;
      if (f.some(x => /\.(zip|hsd|inx)$/i.test(x.name))) { humsFromFiles(f).catch(e => { _swallow(e); uiAlert('HUMS 를 읽지 못했습니다 — ' + e.message); }); return; }
      const r = new FileReader(); r.onload = e => dbfImportText(e.target.result, f[0].name); r.readAsText(f[0]);
    };
    inp.addEventListener('cancel', () => inp.remove());
    inp.click();
  }
  try { appRegister({ humsPick }); } catch (e) { _swallow(e); }

  // ── 🔧 MAINTENANCE — 시작 화면(index.html #gate-maint · 기종 고르기 아래) → 정비 · HUMS 데이터 분석 프로그램 ──
  //   비행(시뮬)과 따로 돈다 — 화면 모드를 고르지 않고 시작 화면 위에 온 화면으로 뜨고, 닫으면 시작 화면으로 돌아온다.
  //   프로그램(80-maint.js 계산 · 80b-maint-ui.js 화면)은 index.html 에 type="text/plain" data-lazy="maint" 로 적혀 있어 처음 열 때 읽는다
  let _maintLoad = null;
  function maintOpen(ac) {
    // 정비 파일(80-maint ~ 80e)을 함께 받고(async=false — 적힌 차례대로 돈다) · 모두 끝난 뒤에 열거나 못 읽었다고 알린다.
    //   다시 누르면 못 읽은 파일만 다시 받는다(읽힌 파일을 또 돌리면 맨 위 const 가 겹친다)
    _maintLoad = _maintLoad || Promise.all([...document.querySelectorAll('script[data-lazy="maint"]:not([data-done])')].map(tag => new Promise(ok => {
      const s = document.createElement('script'); s.src = tag.getAttribute('src'); s.async = false;
      s.onload = () => { tag.dataset.done = '1'; ok(''); }; s.onerror = () => { s.remove(); ok(s.src); };
      document.head.appendChild(s);
    }))).then(bad => { bad = bad.filter(Boolean); if (bad.length) throw new Error('불러오지 못함: ' + bad.join(' · ')); });
    return _maintLoad.then(() => mtShow(ac), e => { _maintLoad = null; throw e; });
  }
  appReady(() => {
    const b = document.getElementById('gate-maint'); if (!b) return;
    const sp = b.querySelector('span'), sub = sp ? sp.textContent : '';
    b.addEventListener('click', () => {
      const on = document.querySelector('#gate-ac .gate-ac-btn.on');
      maintOpen(on ? on.dataset.ac : AC_TYPE).then(() => { if (sp) sp.textContent = sub; },
        e => { _swallow(e); if (sp) sp.textContent = '정비 프로그램을 읽지 못했습니다 — 인터넷 연결을 확인하고 다시 누르세요'; });
    });
  });
  Object.assign(self, { HUMS_F, _humsBits, humsParse, humsSessions, _humsRotTq, humsShow, humsDbfQueue, _hums, humsGather, humsDirOf, humsUnits, humsDropFiles, humsTail, humsFromFiles, humsPick, dbfPickAny, maintOpen });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
