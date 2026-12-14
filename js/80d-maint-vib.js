'use strict';
// 🔧 정비 — 🌀 진동(HUMS 진동 자료: 주로터 · 꼬리로터 · 구동계 · 엔진 · 진동 센서 24개의 현황 · 추세 · 이상 진동)
//   흰수리 HUMS 폴더의 RTBACI.HSD(로터) · TRNACI.HSD(구동계) · ENGACI.HSD(엔진)(손으로 받은 …MCI.HSD 도) — 28b-hums.js humsGather 가 모은다.
//   기록 틀은 MFLIT 와 같다: [꼬리표 u32(아래 16비트 = 종류) · 세션 u32 · t u32(1/16 s) · 길이 u32] + 몸 + CRC 4 바이트.
//   설명서가 없어 실제 자료와 CONFIG.HSD 의 이름 · 차례로 맞춰 본 형식이다(아래):
//   0x3203 로터 — 머리 u32 ×7(1 · 체제 · · 시계 1/100 s · 줄 수 · · ) + 줄마다 [센서 · 번호 · 차수 · 0 (u32) · 진폭 · 위상° (f32)]
//          센서 20 MAIN LAT · 21 MAIN VERT · 22 MAIN AVERT(차수 1~6 = 1R~6R) · 23 TAIL RAD · 24 TAIL AXL(차수 7~12 = 1T~6T)
//          주로터 기록 뒤 = 블레이드 트래커: u32 ×8 · f32 ×4(· · 트랙 벌어짐 · 래그 벌어짐) + 블레이드마다 [0x456 · 0x456+번호 · 높이 · · 래그 · 0 · 0]
//   0x3302 구동계 — 머리 u32 ×8(1 · 체제 · 센서 · 부품 · · 시계 · · ) + u32 ×4 + 묶음마다 [출처 · 개수 (u32) · (지표 u32 · 값 f32) × 개수 · 상태 u32]
//          기어 지표 3 SIG_STD · 101 SO1 · 102 SO2 · 15 M6 · 16 M4(건전한 기어는 가우스 — 15 · 3 가까이) · 축 5 · 301 · 30(엔벌로프 — 이름 추정)
//   0x3102 엔진 — 머리 u32 ×6(1 · 체제 · 엔진 6|7 · · 시계 · 개수) + [센서 18|19 · 차수 · 0 (u32) · 값 f32] × 개수
//   단위는 ips 로 보인다(확인하지 못함). HUMS 경보 문턱(L1~L3)은 CONFIG.HSD 를 함께 열면 읽어 쓴다(80h-maint-report.js mtCfgLimOf) — 그와 함께
//   이 기체 자신의 저장 비행(평균 ± σ · 앞 최고값의 배수)과 같은 비행 안 꼬리 구동축 행어 1~6 끼리 견줘 이상 진동을 고른다
//   (⚙ 기준에 정비 교범 한계를 넣으면 그것도 본다 — 80-maint.js mtLimRows 'v…').
//   저장 요약(mtVibSum — 💾 기록 저장 · 📉 추세): 원자료 · 위치 없이 체제마다 평균 값만.

(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const MV_ACC = ['PORT INP', 'STBD INP', 'PORT OP', 'STBD OP', 'PORT ANCIL', 'EPI UPPER', 'EPI LOWER', 'OIL PLUG', 'OIL FAN',
    'TRDS 1', 'TRDS 2', 'TRDS 3', 'TRDS 4', 'TRDS 5', 'TRDS 6', 'IGB', 'TRGB', 'ENGINE 1', 'ENGINE 2', 'MAIN LAT', 'MAIN VERT', 'MAIN AVERT', 'TAIL RAD', 'TAIL AXL'];
  const MV_ACC_KO = ['MGB 왼쪽 입력', 'MGB 오른쪽 입력', 'MGB 왼쪽 출력', 'MGB 오른쪽 출력', '왼쪽 보조 기어', '유성기어 위', '유성기어 아래', '오일 플러그', '오일 냉각 팬',
    '꼬리 구동축 행어 1', '꼬리 구동축 행어 2', '꼬리 구동축 행어 3', '꼬리 구동축 행어 4', '꼬리 구동축 행어 5', '꼬리 구동축 행어 6',
    '중간 기어박스', '꼬리 기어박스', '1번 엔진', '2번 엔진', '주로터 좌우', '주로터 상하', '주로터 상하 2', '꼬리로터 반경', '꼬리로터 축'];
  // 부품 번호 → 이름(CONFIG 차례 · 자료의 센서와 맞춤) — 100~147 기어 · 300~335 축
  const MV_COMP = (() => {
    const T = {};
    ('L INPUT GEAR|R INPUT GEAR|L INT PIN GEAR|R INT PIN GEAR|L INTER OUTPUT PIN GEAR|R INTER OUTPUT PIN GEAR|COMBINER GEAR|COMB PINION GEAR|BEVEL PIN GEAR|BEVEL PIN GEAR|' +
      'LOWER SUN GEAR|LOWER SUN GEAR|LOWER RING GEAR|LOWER RING GEAR|UPPER SUN GEAR|UPPER RING GEAR|L ANCIL INP GEAR|L ANCIL INP GEAR|L ANCIL ALT RING GEAR|L ANCIL ALT GEAR|L ANCIL ALT GEAR|' +
      'L ANCIL INT GEAR|L ANCIL INT GEAR|L ANCIL HYD SML GEAR|L ANCIL HYD SML GEAR|L ANCIL HYD LRG GEAR|L ANCIL HYD LRG GEAR|L ANCIL FAN GEAR|L ANCIL FAN GEAR|' +
      'R ANCIL INP GEAR|R ANCIL ALT GEAR|R ANCIL INT GEAR|R ANCIL HYD PUMP GEAR|IGB INPUT GEAR|IGB OUTPUT GEAR|TGB INPUT GEAR|TGB OUTPUT GEAR|' +
      'TRDS 1|TRDS 2|TRDS 3|TRDS 4|TRDS 5|TRDS 6|LUB PUMP GEARS|LUB PUMP DRV GEAR|LWR PLANET GEARS|LWR PLANET GEARS|UPR PLANET GEARS').split('|').forEach((n, i) => { T[100 + i] = n; });
    ('L ENG INP SHAFT|R ENG INP SHAFT|L INTR INP SHAFT|R INTR INP SHAFT|L INTR OUT SHAFT|R INTR OUT SHAFT|COMBINER SHAFT|UPR PLANET SHAFT|LWR PLANET SHAFT|' +
      'L ANCIL ALT SHAFT|L ANCIL ALT SHAFT|L ANCIL INT SHAFT|L ANCIL INT SHAFT|L ANCIL HYD PUMP SHAFT|L ANCIL HYD PUMP SHAFT|L ANCIL FAN SHAFT|L ANCIL FAN SHAFT|' +
      'R ANCIL ALT SHAFT|R ANCIL INT SHAFT|R ANCIL HYD PUMP SHAFT|IGB INPUT SHAFT|IGB OUTPUT SHAFT|TGB INPUT SHAFT|TGB OUTPUT SHAFT|' +
      'TRDS 1 SHAFT|TRDS 2 SHAFT|TRDS 3 SHAFT|TRDS 4 SHAFT|TRDS 5 SHAFT|TRDS 6 SHAFT|MAIN ROTOR SHAFT|BEVEL PIN SHAFT|BEVEL PIN SHAFT|OIL COOLER FAN|L ANCIL INP SHAFT|L ANCIL INP SHAFT')
      .split('|').forEach((n, i) => { T[300 + i] = n; });
    return T;
  })();
  const MV_TAILC = new Set([133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 320, 321, 322, 323, 324, 325, 326, 327, 328, 329]);   // 꼬리 쪽 부품(TRDS · IGB · TGB)
  // 지표 — 기어 [코드, 이름] · 축(엔벌로프 — 이름 추정)
  const MV_IND = { g: [[3, 'SIG'], [101, 'SO1'], [102, 'SO2'], [15, 'M6']], s: [[5, 'M6e'], [301, 'EB']] };
  const _mvKind = c => (+c >= 300 ? 's' : 'g');
  const MV_RCH = { 20: 'L', 21: 'V', 22: 'A', 23: 'R', 24: 'X' }, MV_RCN = { L: 'LAT', V: 'VERT', A: 'AVERT', R: 'RAD', X: 'AXL' };
  const MV_REG = { 1: 'GND 지상', 2: 'HOV 제자리', 3: 'SLOW 저속', 4: 'NORM 순항', 5: 'VH 고속' };
  const MV_ENGK = { 1: [1, 2, 3, 4, 5, 10], 2: [1, 6, 7, 8, 9, 10] }, MV_ENGN = ['BB', '1Ng', '2Ng', '1Np', '2Np', 'NB'];   // 엔진 항목 이름 — CONFIG 0x3100 의 차수 · 경보 이름으로 확인
  const _mvF = v => (Number.isFinite(v) ? (Math.abs(v) >= 100 ? v.toFixed(0) : String(+v.toPrecision(3))) : '—');
  const _mv3 = v => (Number.isFinite(v) ? +v.toPrecision(3) : null);

  // ── 읽기 — 진동 파일들 → 이 세션의 받기(로터 · 구동계 · 엔진) ──
  function mtVibParse(vib, ses) {
    const V = { mr: [], tr: [], trn: [], eng: [], n: 0 };
    if (!vib) return V;
    const each = (u8, kind, fn) => {
      if (!u8 || !u8.length) return;
      const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
      for (let off = 0; off + 16 <= u8.length;) {
        const tag = dv.getUint32(off), s = dv.getUint32(off + 4), len = dv.getUint32(off + 12);
        if (tag === 0xffffffff || len > 100000 || off + 16 + len > u8.length) break;
        if ((tag & 0xffff) === kind && (ses == null || s === ses) && len >= 24) { try { fn(dv, off + 16, len); } catch (e) { _swallow(e); } }
        off += 20 + len;
      }
    };
    for (const m of ['', 'M']) {
      each(vib['rtb' + m], 0x3203, (dv, p, len) => { const A = _mvRtb(dv, p, len); if (A) { A.man = !!m; V[A.kind].push(A); } });
      each(vib['trn' + m], 0x3302, (dv, p, len) => { const A = _mvTrn(dv, p, len); if (A) { A.man = !!m; V.trn.push(A); } });
      each(vib['eng' + m], 0x3102, (dv, p, len) => { const A = _mvEng(dv, p, len); if (A) { A.man = !!m; V.eng.push(A); } });
    }
    V.n = V.mr.length + V.tr.length + V.trn.length + V.eng.length;
    return V;
  }
  function _mvRtb(dv, p, len) {
    const reg = dv.getUint32(p + 4), clk = dv.getUint32(p + 12), n = dv.getUint32(p + 16);
    if (n < 1 || n > 64 || 28 + n * 24 > len) return null;
    const h = {}; let q = p + 28, mr = 0, tr = 0;
    for (let i = 0; i < n; i++, q += 24) {
      const ch = dv.getUint32(q), k = dv.getUint32(q + 8), a = dv.getFloat32(q + 16), ph = dv.getFloat32(q + 20), c = MV_RCH[ch];
      if (!c || !Number.isFinite(a)) continue;
      const o = ch <= 22 ? k : k - 6; if (o < 1 || o > 6) continue;
      if (ch <= 22) mr++; else tr++;
      (h[c] || (h[c] = []))[o - 1] = [a, Number.isFinite(ph) ? ph : 0];
    }
    if (!mr && !tr) return null;
    const A = { kind: mr >= tr ? 'mr' : 'tr', reg, clk, h }, e = p + len;
    if (A.kind === 'mr' && e - q >= 48 && dv.getUint32(q + 4) === 0x456) {
      const B = [];
      for (let o = q + 48; o + 28 <= e && dv.getUint32(o) === 0x456 && B.length < 8; o += 28) B.push({ id: dv.getUint32(o + 4) - 0x456, h: dv.getFloat32(o + 8), lag: dv.getFloat32(o + 16) });
      B.sort((x, y) => x.id - y.id);
      const tk = dv.getFloat32(q + 40), lg = dv.getFloat32(q + 44);
      if (Number.isFinite(tk) && Number.isFinite(lg)) A.trk = { tk, lg, B };
    }
    return A;
  }
  function _mvTrn(dv, p, len) {
    if (len < 56) return null;
    const reg = dv.getUint32(p + 4), acc = dv.getUint32(p + 8), comp = dv.getUint32(p + 12), clk = dv.getUint32(p + 20), e = p + len, v = {};
    for (let q = p + 48; q + 8 <= e;) {
      const n = dv.getUint32(q + 4); if (n > 64 || q + 8 + n * 8 > e) break;
      q += 8;
      for (let i = 0; i < n; i++, q += 8) { const c = dv.getUint32(q), f = dv.getFloat32(q + 4); if (Number.isFinite(f)) v[c] = c in v ? Math.max(v[c], f) : f; }   // 같은 지표가 여러 베어링에서 오면 큰 값
      q += 4;
    }
    return acc >= 1 && acc <= 24 && comp >= 100 && comp < 400 ? { reg, acc, comp, clk, v } : null;
  }
  function _mvEng(dv, p, len) {
    const reg = dv.getUint32(p + 4), id = dv.getUint32(p + 8), clk = dv.getUint32(p + 16), n = dv.getUint32(p + 20);
    if (n < 1 || n > 32 || 24 + n * 16 > len) return null;
    const v = {}; let acc = 0;
    for (let i = 0, q = p + 24; i < n; i++, q += 16) { acc = dv.getUint32(q); const f = dv.getFloat32(q + 12); if (Number.isFinite(f)) v[dv.getUint32(q + 4)] = f; }
    const en = acc === 18 || id === 6 ? 1 : acc === 19 || id === 7 ? 2 : 0;
    return en ? { reg, en, clk, v } : null;
  }

  // ── 비행 요약(저장 · 추세) — 체제마다 평균 · 1R · 1T 위상은 벡터 평균 ──
  function mtVibSum(F) {
    const V = F && F.V; if (!V || !V.n) return null;
    const S = { n: V.n };
    const rot = (L, chs) => {
      const by = {}, out = {};
      L.forEach(A => (by[A.reg] || (by[A.reg] = [])).push(A));
      for (const [r, As] of Object.entries(by)) {
        const o = { c: As.length };
        chs.forEach(c => {
          const amp = [];
          for (let k = 0; k < 6; k++) { const a = As.map(A => A.h[c] && A.h[c][k]).filter(Boolean); amp.push(a.length ? _mv3(_mtMean(a.map(z => z[0]))) : null); }
          const z1 = As.map(A => A.h[c] && A.h[c][0]).filter(Boolean);
          if (z1.length) { let x = 0, y = 0; z1.forEach(([a, ph]) => { x += a * Math.cos(ph * Math.PI / 180); y += a * Math.sin(ph * Math.PI / 180); }); o[c] = amp; o[c + 'p'] = Math.round((Math.atan2(y, x) * 180 / Math.PI + 360) % 360); }
        });
        const T = As.filter(A => A.trk);
        if (T.length) { o.tk = _mv3(_mtMean(T.map(A => A.trk.tk))); o.lg = _mv3(_mtMean(T.map(A => A.trk.lg))); const B = T[T.length - 1].trk.B; o.bh = B.map(b => _mv3(b.h)); o.bl = B.map(b => _mv3(b.lag)); }
        out[r] = o;
      }
      return out;
    };
    if (V.mr.length) S.mr = rot(V.mr, ['L', 'V', 'A']);
    if (V.tr.length) S.tr = rot(V.tr, ['R', 'X']);
    if (V.trn.length) {
      const G = {};
      V.trn.forEach(A => { const w = A.reg === 1 ? 'g' : 'a', o = G[w + A.comp] || (G[w + A.comp] = { w, c: A.comp, acc: A.acc, v: {} }); for (const [c, f] of Object.entries(A.v)) (o.v[c] || (o.v[c] = [])).push(f); });
      S.cp = {};
      Object.values(G).forEach(o => { (S.cp[o.w] || (S.cp[o.w] = {}))[o.c] = [o.acc, ...MV_IND[_mvKind(o.c)].map(([c]) => (o.v[c] ? _mv3(_mtMean(o.v[c])) : null))]; });
    }
    if (V.eng.length) {
      const G = {};
      V.eng.forEach(A => { const w = A.reg === 1 ? 'g' : 'a', o = G[w + A.en] || (G[w + A.en] = { w, en: A.en, v: MV_ENGK[A.en].map(() => []) }); MV_ENGK[A.en].forEach((k, j) => { if (Number.isFinite(A.v[k])) o.v[j].push(A.v[k]); }); });
      S.en = {};
      Object.values(G).forEach(o => { (S.en[o.w] || (S.en[o.w] = {}))[o.en] = o.v.map(a => (a.length ? _mv3(_mtMean(a)) : null)); });
    }
    return S;
  }
  // 항목 열쇠 — mr|체제|L·V·A|차수 · mr|체제|tk·lg · tr|체제|R·X|차수 · cp|a·g|부품|지표 · en|a·g|엔진|지표
  function _mvGet(S, k) {
    if (!S) return undefined;
    const p = k.split('|');
    if (p[0] === 'mr') { const o = S.mr && S.mr[p[1]]; return !o ? undefined : p[2] === 'tk' ? o.tk : p[2] === 'lg' ? o.lg : o[p[2]] && o[p[2]][p[3] - 1]; }
    if (p[0] === 'tr') { const o = S.tr && S.tr[p[1]]; return o && o[p[2]] && o[p[2]][p[3] - 1]; }
    if (p[0] === 'cp') { const a = S.cp && S.cp[p[1]] && S.cp[p[1]][p[2]]; return a && a[+p[3] + 1]; }
    if (p[0] === 'en') { const a = S.en && S.en[p[1]] && S.en[p[1]][p[2]]; return a && a[+p[3]]; }
    return undefined;
  }
  function _mvMet(S) {
    const M = {}, put = (k, v) => { if (Number.isFinite(v)) M[k] = v; };
    for (const [r, o] of Object.entries(S.mr || {})) { ['L', 'V', 'A'].forEach(c => (o[c] || []).forEach((v, k) => put(`mr|${r}|${c}|${k + 1}`, v))); put(`mr|${r}|tk`, o.tk); put(`mr|${r}|lg`, o.lg); }
    for (const [r, o] of Object.entries(S.tr || {})) ['R', 'X'].forEach(c => (o[c] || []).forEach((v, k) => put(`tr|${r}|${c}|${k + 1}`, v)));
    for (const w of ['a', 'g']) {
      for (const [c, a] of Object.entries((S.cp && S.cp[w]) || {})) a.slice(1).forEach((v, j) => put(`cp|${w}|${c}|${j}`, v));
      for (const [n, a] of Object.entries((S.en && S.en[w]) || {})) a.forEach((v, j) => put(`en|${w}|${n}|${j}`, v));
    }
    return M;
  }
  const _mvWn = w => (w === 'g' ? '지상' : '비행');
  function _mvName(k) {
    const p = k.split('|');
    if (p[0] === 'mr') return p[2] === 'tk' ? `주로터 트랙 벌어짐 · ${MV_REG[p[1]] || p[1]}` : p[2] === 'lg' ? `주로터 래그 벌어짐 · ${MV_REG[p[1]] || p[1]}` : `주로터 ${p[3]}R ${MV_RCN[p[2]]} · ${MV_REG[p[1]] || p[1]}`;
    if (p[0] === 'tr') return `꼬리로터 ${p[3]}T ${MV_RCN[p[2]]} · ${MV_REG[p[1]] || p[1]}`;
    if (p[0] === 'cp') { const I = MV_IND[_mvKind(p[2])][+p[3]]; return `${MV_COMP[p[2]] || '부품 ' + p[2]} ${I ? I[1] : p[3]} · ${_mvWn(p[1])}`; }
    return `${p[2]}번 엔진 ${MV_ENGN[+p[3]] || p[3]} · ${_mvWn(p[1])}`;
  }
  function _mvGrp(k) { const p = k.split('|'); return p[0] === 'tr' || (p[0] === 'cp' && MV_TAILC.has(+p[2])) ? 'tail' : p[0] === 'cp' ? 'mgb' : p[0]; }
  function _mvAcc(S, k) {
    const p = k.split('|');
    if (p[0] === 'mr') return { L: 20, V: 21, A: 22 }[p[2]] || 0;
    if (p[0] === 'tr') return p[2] === 'R' ? 23 : 24;
    if (p[0] === 'cp') { const a = S.cp && S.cp[p[1]] && S.cp[p[1]][p[2]]; return a ? a[0] : 0; }
    return 17 + +p[2];
  }
  // 추세로 판정하는 항목(1R · 4R · 트랙 · 1T · 4T · 기어 SIG · SO1 · SO2 · M6 · 축 M6e · 엔진 BB) — 나머지는 보여 주기만
  function _mvJudge(k) {
    const p = k.split('|');
    if (p[0] === 'mr') return p[2] === 'tk' || p[2] === 'lg' || p[3] === '1' || p[3] === '4';
    if (p[0] === 'tr') return p[3] === '1' || p[3] === '4';
    if (p[0] === 'cp') return _mvKind(p[2]) === 'g' || p[3] === '0';
    return p[3] === '0';
  }
  function _mvLimOf(k, L) {
    const p = k.split('|');
    if (p[0] === 'mr') return p[2] === 'tk' ? L.vTrk : p[3] === '1' ? L.vMr1 : p[3] === '4' ? L.vMr4 : 0;
    if (p[0] === 'tr') return p[3] === '1' ? L.vTr1 : 0;
    if (p[0] === 'cp') return +p[2] >= 137 && +p[2] <= 142 && p[3] === '1' ? L.vSo1 : 0;
    return p[3] === '0' ? L.vEng : 0;
  }
  // 판정 — 한계(⚙ 기준) · 이 기체의 앞 저장 비행 · 꼬리 구동축 행어끼리
  function _mvEval(F) {
    const S = F.sum && F.sum.vib; if (!S) return null;
    const L = mtLim(), M = _mvMet(S), t0 = F.sum.t0, fl = {};
    const hist = mtTrendAll().filter(s => s.tail === F.tail && s.vib && s.id !== F.id && s.t0 < t0).sort((a, b) => a.t0 - b.t0);
    const flag = (k, lv, why) => { const o = fl[k] || (fl[k] = { k, lv, why: [] }); if (lv === 'exc') o.lv = 'exc'; o.why.push(why); };
    for (const [k, v] of Object.entries(M)) {
      const lim = _mvLimOf(k, L); if (lim > 0 && v > lim) flag(k, 'exc', `한계 ${lim} 넘음`);
      const cl = mtCfgLimOf(F, k);   // HUMS 설정(CONFIG.HSD) 체제별 문턱 — 80h-maint-report.js
      if (cl && cl.x != null && v > cl.x) flag(k, 'exc', `HUMS 설정 L3 ${_mvF(cl.x)} 넘음`);
      else if (cl && cl.c != null && v > cl.c) flag(k, 'cau', `HUMS 설정 ${k.startsWith('cp') ? '경보' : 'L2'} ${_mvF(cl.c)} 넘음`);
      if (!_mvJudge(k)) continue;
      const prev = hist.map(s => _mvGet(s.vib, k)).filter(Number.isFinite);
      if (prev.length >= 4) {
        const m = _mtMean(prev), sd = _mtSd(prev), mx = Math.max(...prev), z = sd > 0 ? (v - m) / sd : v > m ? Infinity : 0;   // 앞 비행이 모두 같으면(σ 0) 넘기만 해도
        if (v > mx && v >= 1.3 * m && z >= 3) flag(k, z >= 5 && v >= 1.6 * m ? 'exc' : 'cau', `평소 ${_mvF(m)} ± ${_mvF(sd)}(${prev.length}번)보다 ${Number.isFinite(z) ? z.toFixed(1) + 'σ' : (v / m).toFixed(1) + '배'} 높음`);
      } else if (prev.length >= 2) {
        const mx = Math.max(...prev);
        if (mx > 0 && v >= 2 * mx) flag(k, v >= 3 * mx ? 'exc' : 'cau', `앞 비행 최고 ${_mvF(mx)}의 ${(v / mx).toFixed(1)}배`);
      }
    }
    for (const w of ['a', 'g']) for (const [c0, js] of [[137, [0, 1, 2]], [324, [0]]]) for (const j of js) {
      const H = []; for (let i = 0; i < 6; i++) { const v = M[`cp|${w}|${c0 + i}|${j}`]; if (Number.isFinite(v)) H.push([i, v]); }
      if (H.length < 4) continue;
      H.forEach(([i, v]) => { const o = H.filter(x => x[0] !== i).map(x => x[1]), m = _mtMed(o); if (m > 0 && v >= 2.5 * m && v >= Math.max(...o)) flag(`cp|${w}|${c0 + i}|${j}`, 'cau', `다른 행어(가운데 ${_mvF(m)})의 ${(v / m).toFixed(1)}배`); });
    }
    const flags = Object.values(fl).map(o => ({ k: o.k, lv: o.lv, v: M[o.k], why: o.why.join(' · ') }));
    flags.sort((a, b) => (a.lv === b.lv ? 0 : a.lv === 'exc' ? -1 : 1) || (_mvGrp(b.k) === 'tail') - (_mvGrp(a.k) === 'tail'));
    return { S, M, L, hist, flags, lv: Object.fromEntries(flags.map(f => [f.k, f.lv])) };
  }
  // 받은 시각의 비행 상태(MFLIT 에서) — 진동 시계는 그날 0시부터 1/100 초
  function _mvAt(F, clk) {
    const P = F.H.pts, z = (F.H.tz ?? 9) * 3600e3, d0 = Math.floor((P[0].t + z) / 864e5) * 864e5 - z;
    let t = d0 + clk * 10; if (t < P[0].t - 12 * 3600e3) t += 864e5;
    const i = Math.min(_mtIdx(P, t), P.length - 1), p = P[i], near = Math.abs(p.t - t) < 60e3;
    return { t, ias: near ? p.x.ias : NaN };
  }
  function _mvCtx(F, As) {
    if (!F.V) return '';
    return As.slice(0, 4).map(A => { const c = _mvAt(F, A.clk); return `${_mtHms(F, c.t).slice(0, 5)}${Number.isFinite(c.ias) ? ' ' + Math.round(c.ias) + 'kt' : ''}`; }).join(' · ') + (As.length > 4 ? ' …' : '');
  }

  // ── 화면 ──
  appStyleAdd('maint-vib', String.raw`
#mt-wrap .mv-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(128px, 1fr)); gap: 6px; }
#mt-wrap .mv-s { border: 1px solid #22313f; border-left: 4px solid #4a5a68; border-radius: 6px; padding: 5px 7px; background: #0a1118; color: inherit; font: inherit; text-align: left; cursor: pointer; }
#mt-wrap .mv-s:disabled { opacity: .5; cursor: default; }
#mt-wrap .mv-s.ok { border-left-color: #3ecf6e; }
#mt-wrap .mv-s.cau { border-left-color: #ffb000; background: #221a08; }
#mt-wrap .mv-s.exc { border-left-color: #ff3a2a; background: #2a0d0b; }
#mt-wrap .mv-s b { display: block; font-size: 12px; white-space: nowrap; }
#mt-wrap .mv-s i { display: block; font-style: normal; font-size: 11px; color: #8fa6b6; }
#mt-wrap .mv-s span { font-size: 12px; }
#mt-wrap .mv-bar { display: inline-block; height: 8px; background: #4fc3f7; border-radius: 2px; vertical-align: middle; margin-right: 4px; }
#mt-wrap td.mv-hot { background: rgba(255, 58, 42, .22); }
#mt-wrap td.mv-warm { background: rgba(255, 176, 0, .18); }
#mt-wrap td[data-mt], #mt-wrap tr[data-mt] { cursor: pointer; }
#mt-wrap .mv-tag { font-size: 10px; padding: 0 4px; border-radius: 3px; background: #3a2a10; color: #ffd9a8; }
#mt-wrap .mv-sub { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 10px; }
#mt-wrap .mv-sub > div { min-width: 0; }
#mt-wrap .mv-sub h4 { margin: 2px 0 4px; font-size: 12px; color: #c8d6e0; font-weight: 600; }
`);
  const _mvTd = (E, k, extra = '') => {
    const v = E.M[k], lv = E.lv[k];
    return `<td class="n ${lv === 'exc' ? 'mv-hot' : lv === 'cau' ? 'mv-warm' : ''}"${Number.isFinite(v) ? ` data-mt="vb:${k}" title="${escHtml(_mvName(k))} — 누르면 추세"` : ''}>${_mvF(v)}${extra}</td>`;
  };
  const _mvW = (S, c) => (S.cp && S.cp.a && S.cp.a[c] ? 'a' : 'g');
  function mtVibHtml(F) {
    const E = _mvEval(F);
    if (!E) return _mvNoneHtml();
    if (!(_mt.vbM in E.M)) _mt.vbM = (E.flags[0] && E.flags[0].k) || Object.keys(E.M).find(k => _mvGrp(k) === 'tail') || Object.keys(E.M)[0] || '';
    return `<div class="mt-grid">${_mvFlagHtml(F, E)}${_mvTailHtml(F, E)}${_mvSensHtml(E)}${_mvTrendHtml(F, E)}${_mvMrHtml(F, E)}${_mvRtbHtml(F, E)}${_mvTrHtml(F, E)}${_mvEngHtml(E)}${_mvCpHtml(E)}</div>
    <div class="mt-note">🌀 진동 — HUMS 진동 파일(RTBACI 로터 · TRNACI 구동계 · ENGACI 엔진 · 손으로 받은 …MCI 도)을 읽습니다. 체제: GND 지상 · HOV 제자리 · SLOW 저속 · NORM 순항 · VH 고속(HUMS 가 고른 로터 체제) · 구동계 · 엔진은 지상 / 비행.
      지표: SIG = 기어 신호 세기 · SO1 = 축 1차(불균형) · SO2 = 축 2차(정렬 불량) · M6 = 국부 손상(이빨 깨짐 · 건전하면 15 가까이) · 축 M6e · EB = 베어링 엔벌로프 지표(이름 추정).
      형식은 설명서 없이 실제 자료로 맞춘 것이라 단위는 ips 로 보이나 확인하지 못했고, HUMS 경보 문턱(L1~L3) 수치는 파일에서 읽지 못해 이상 판정은 이 기체의 저장 비행과 견줘 합니다(⚙ 기준에 정비 교범 한계를 넣으면 그것도 봅니다).
      진동 파일에는 마지막 비행만 들어 있어, 비행마다 💾 기록 저장을 눌러야 추세가 쌓입니다. 이 화면은 정비 참고용입니다 — 판정은 정비 교범과 HUMS 지상국 기준을 따르세요.</div>`;
  }
  function _mvNoneHtml() {
    return `<div class="mt-card"><h3>🌀 이 비행에는 진동 자료가 없습니다</h3>HUMS 진동 파일(RTBACI.HSD · TRNACI.HSD · ENGACI.HSD)이 함께 들어오지 않았습니다.
      HUMS 폴더를 통째로 묶은 zip 을 여세요 — MFLIT.HSD 만 고르면 비행 자료만 읽힙니다.
      <div class="mt-note">진동 파일에는 HUMS 를 내려받기 전 마지막 비행(세션)만 들어 있어, 한 zip 에 비행이 여럿이면 마지막 비행에만 진동 자료가 붙습니다.
      비행마다 HUMS 를 열면(저절로 저장) 주로터 · 꼬리로터 · 구동계 · 엔진 진동이 비행마다 쌓여 추세와 이상 진동을 봅니다.</div></div>`;
  }
  function _mvFlagHtml(F, E) {
    const nx = E.flags.filter(f => f.lv === 'exc').length, nc = E.flags.length - nx, h = E.hist.length;
    const rows = E.flags.slice(0, 40).map(f => `<tr data-mt="vb:${f.k}"><td>${_mtLvHtml(f.lv)}</td><td>${escHtml(_mvName(f.k))}${_mvGrp(f.k) === 'tail' ? ' <span class="mv-tag">꼬리</span>' : ''}</td>
      <td>${escHtml(_mvSensName(_mvAcc(E.S, f.k)))}</td><td class="n"><b>${_mvF(f.v)}</b></td><td>${escHtml(f.why)}</td></tr>`).join('');
    return `<div class="mt-card wide"><h3>⚠ 이상 진동 — ${E.flags.length ? `<span class="mt-exc">초과 ${nx}</span> · <span class="mt-cau">주의 ${nc}</span>` : '<span class="mt-ok">찾지 못함</span>'}</h3>
    ${rows ? `<div class="mt-scroll"><table><tr><th>수준</th><th>항목</th><th>센서</th><th class="n">이 비행</th><th>까닭</th></tr>${rows}</table></div>${E.flags.length > 40 ? `<div class="mt-dim">… 외 ${E.flags.length - 40}건</div>` : ''}` : ''}
    <div class="mt-note">견준 기록: 같은 기체(${escHtml(F.tail)})의 이 비행 앞 저장 비행 <b>${h}개</b>${h < 4 ? ' — 평균 ± σ 판정은 4개부터입니다(그 전에는 앞 비행 최고값의 2배 · 꼬리 구동축 행어 1~6 끼리 견줌)' : ''}.
      주의 = 평소보다 3σ 넘게 · 30% 넘게 높고 앞 비행 어느 것보다 큼(또는 다른 행어의 2.5배) · 초과 = 5σ · 60% 넘음 또는 ⚙ 기준의 진동 한계 넘음. 줄을 누르면 아래 추세 그래프에 그 항목이 뜹니다.</div></div>`;
  }
  const _mvSensName = a => (a ? `${a} ${MV_ACC[a - 1]}` : '블레이드 트래커');
  // 센서마다 대표값 — MGB · 꼬리 기어 센서는 기어 SIG 최고(없으면 축) · 엔진 BB · 로터 센서는 가장 빠른 체제의 1R · 4R(꼬리 1T · 4T)
  function _mvRep(S, a) {
    if (a <= 17) {
      for (const w of ['a', 'g']) {
        const C = Object.entries((S.cp && S.cp[w]) || {}).filter(([, arr]) => arr[0] === a && Number.isFinite(arr[1]));
        const pool = C.some(([c]) => +c < 300) ? C.filter(([c]) => +c < 300) : C;
        if (!pool.length) continue;
        const [c, arr] = pool.reduce((b, x) => (x[1][1] > b[1][1] ? x : b));
        return { k: `cp|${w}|${c}|0`, txt: `${MV_IND[_mvKind(c)][0][1]} ${_mvF(arr[1])}${w === 'g' ? ' <i>지상</i>' : ''}` };
      }
      return { k: '', txt: '—' };
    }
    if (a <= 19) {
      for (const w of ['a', 'g']) { const v = S.en && S.en[w] && S.en[w][a - 17] && S.en[w][a - 17][0]; if (Number.isFinite(v)) return { k: `en|${w}|${a - 17}|0`, txt: `BB ${_mvF(v)}${w === 'g' ? ' <i>지상</i>' : ''}` }; }
      return { k: '', txt: '—' };
    }
    const c = MV_RCH[a], o = (a <= 22 ? S.mr : S.tr) || {}, r = Object.keys(o).filter(x => o[x][c]).map(Number).sort((x, y) => y - x)[0];
    if (r == null) return { k: '', txt: '—' };
    const fam = a <= 22 ? 'mr' : 'tr', u = a <= 22 ? 'R' : 'T', A = o[r][c];
    return { k: `${fam}|${r}|${c}|1`, txt: `1${u} ${_mvF(A[0])} · 4${u} ${_mvF(A[3])} <i>${MV_REG[r] || r}</i>` };
  }
  function _mvSensHtml(E) {
    const S = E.S, keys = Object.keys(E.M), tiles = [];
    for (let a = 1; a <= 24; a++) {
      const { k, txt } = _mvRep(S, a), K = keys.filter(x => _mvAcc(S, x) === a);
      const lv = K.some(x => E.lv[x] === 'exc') ? 'exc' : K.some(x => E.lv[x] === 'cau') ? 'cau' : K.length ? 'ok' : 'nd';
      tiles.push(`<button type="button" class="mv-s ${lv}" ${k ? `data-mt="vb:${k}"` : 'disabled'} title="${escHtml(MV_ACC_KO[a - 1])} — ${K.length}개 항목${k ? ' · 누르면 추세' : ''}"><b>${a} ${MV_ACC[a - 1]}</b><i>${MV_ACC_KO[a - 1]}</i><span>${txt}</span></button>`);
    }
    return `<div class="mt-card wide"><h3>진동 센서 24개 — 이 비행</h3><div class="mv-grid">${tiles.join('')}</div>
    <div class="mt-note">초록 = 이 기체의 저장 비행과 견줘 이상 없음 · 주황 · 빨강 = 위 이상 진동에 든 항목이 있음 · 흐림 = 이 비행에 받은 자료 없음.
      대표값: MGB · 꼬리 기어 센서는 그 센서로 본 기어 SIG(신호 세기) 가운데 가장 큰 것, 엔진은 BB(광대역), 로터 센서는 가장 빠른 체제의 1R · 4R(꼬리로터 1T · 4T).</div></div>`;
  }
  function _mvTailHtml(F, E) {
    const S = E.S, th = l => l.map(x => `<th class="n">${x}</th>`).join('');
    const wT = [137, 138, 139, 140, 141, 142].some(c => S.cp && S.cp.a && S.cp.a[c]) ? 'a' : 'g';
    const hang = `<div class="mt-scroll"><table class="mt-nw"><tr><th>행어</th>${th(['SIG', 'SO1', 'SO2', '축 M6e'])}</tr>${[0, 1, 2, 3, 4, 5].map(i => `<tr><td>${i + 1}</td>${[0, 1, 2].map(j => _mvTd(E, `cp|${wT}|${137 + i}|${j}`)).join('')}${_mvTd(E, `cp|${wT}|${324 + i}|0`)}</tr>`).join('')}</table></div>`;
    const box = `<div class="mt-scroll"><table class="mt-nw"><tr><th></th>${th(['SIG', 'SO1', 'SO2', 'M6', '축 M6e'])}</tr>${[[133, 'IGB 입력'], [134, 'IGB 출력'], [135, 'TGB 입력'], [136, 'TGB 출력']].map(([c, n]) =>
      `<tr><td>${n}</td>${[0, 1, 2, 3].map(j => _mvTd(E, `cp|${_mvW(S, c)}|${c}|${j}`)).join('')}${_mvTd(E, `cp|${_mvW(S, c + 187)}|${c + 187}|0`)}</tr>`).join('')}</table></div>`;
    const regs = [...new Set([...Object.keys(S.tr || {}), ...Object.keys(S.mr || {})])].map(Number).sort((a, b) => a - b);
    const rot = `<div class="mt-scroll"><table class="mt-nw"><tr><th>체제</th>${th(['1T RAD', '1T AXL', '4T RAD', '4T AXL', '주 4R VERT', '주 4R LAT'])}</tr>${regs.map(r => `<tr><td>${MV_REG[r] || r}</td>${
      [`tr|${r}|R|1`, `tr|${r}|X|1`, `tr|${r}|R|4`, `tr|${r}|X|4`, `mr|${r}|V|4`, `mr|${r}|L|4`].map(k => _mvTd(E, k)).join('')}</tr>`).join('')}</table></div>`;
    const n = E.flags.filter(f => _mvGrp(f.k) === 'tail').length;
    return `<div class="mt-card wide"><h3>꼬리 쪽 — 수평 안정판 관련 ${n ? `<span class="mt-cau">이상 ${n}건</span>` : ''}</h3><div class="mv-sub">
      <div><h4>꼬리 구동축 행어 1~6(TRDS · ${_mvWn(wT)})</h4>${hang}</div>
      <div><h4>중간 · 꼬리 기어박스(IGB · TGB)</h4>${box}</div>
      <div><h4>꼬리로터 · 주로터 블레이드 통과(4R)</h4>${regs.length ? rot : '<span class="mt-dim">로터 자료 없음</span>'}</div></div>
    <div class="mt-note">수평 안정판은 꼬리 파일런에 붙어 주로터 하강류의 블레이드 통과 진동(4R), 꼬리로터 진동(1T 불균형 · 4T), 꼬리 구동축(행어 베어링 SIG · 축 불균형 SO1 · 정렬 SO2)과
      IGB · TGB 진동을 함께 받습니다. 이 값이 이 기체의 평소보다 오르거나 행어 하나만 튀면 안정판 장착 볼트 · 브래킷 · 결합부의 풀림과 균열을 먼저 살펴보세요
      (일반적으로 4R 같은 반복 진동이 구조물의 고유 진동수에 가까우면 공진으로 피로가 빨라집니다). 칸을 누르면 그 항목의 추세가 아래 그래프에 뜹니다.</div></div>`;
  }
  function _mvTrendHtml(F, E) {
    const k = _mt.vbM, G = { tail: '꼬리 쪽', mr: '주로터', mgb: '구동계(MGB · 보조 기어)', en: '엔진' }, by = {};
    Object.keys(E.M).forEach(x => { (by[_mvGrp(x)] || (by[_mvGrp(x)] = [])).push(x); });
    const opts = Object.keys(G).filter(g => by[g]).map(g => `<optgroup label="${G[g]}">${by[g].map(x => [x, _mvName(x)]).sort((a, b) => a[1].localeCompare(b[1], 'ko')).map(([x, n]) =>
      `<option value="${x}" ${x === k ? 'selected' : ''}>${E.lv[x] ? (E.lv[x] === 'exc' ? '⛔ ' : '⚠ ') : ''}${escHtml(n)}</option>`).join('')}</optgroup>`).join('');
    const prev = E.hist.map(s => _mvGet(s.vib, k)).filter(Number.isFinite), v = E.M[k], lim = _mvLimOf(k, E.L);
    const st = prev.length >= 2 ? `이 비행 앞 ${prev.length}번 평균 ${_mvF(_mtMean(prev))} ± ${_mvF(_mtSd(prev))} · 이 비행 <b>${_mvF(v)}</b>` : `이 비행 <b>${_mvF(v)}</b> — 같은 기체의 저장 비행이 쌓이면 추세가 보입니다`;
    const cl = mtCfgLimOf(F, k), pl = lim > 0 ? lim : cl && cl.c != null ? cl.c : null;   // 📈 예측 한계 — ⚙ 한계, 없으면 HUMS 설정 L2(경보)
    const pred = pl != null ? mtPredTxt(E.hist.map(s => _mvGet(s.vib, k)).concat([v]), E.hist.map(s => s.t0).concat([F.sum.t0]), pl, 1, '') : '';
    return `<div class="mt-card wide" id="mv-trend"><h3>📈 추세 — <select data-mtsel="vb" aria-label="추세 항목">${opts}</select></h3>
    <canvas id="mt-vb-tr" style="height:200px"></canvas>
    <div class="mt-note">${st}${lim > 0 ? ` · 한계 ${lim}(⚙ 기준)` : ''}${E.lv[k] ? ` · ${_mtLvHtml(E.lv[k])}` : ''}${pred} — 회색 띠 = 이 비행 앞 저장 비행의 평균 ± 2σ · 큰 점 = 지금 고른 비행 · 같은 기체(${escHtml(F.tail)})의 💾 저장 비행만 이어집니다.</div></div>`;
  }
  function _mvMrHtml(F, E) {
    const S = E.S, regs = Object.keys(S.mr || {}).map(Number).sort((a, b) => a - b);
    if (!regs.length) return '<div class="mt-card"><h3>주로터</h3><span class="mt-dim">이 비행에 주로터 자료가 없습니다</span></div>';
    const ph = (r, c) => { const p = S.mr[r][c + 'p']; return p == null ? '' : ` <span class="mt-dim">∠${p}°</span>`; };
    const rows = regs.map(r => `<tr><td>${MV_REG[r] || r}</td><td class="mt-dim">${_mvCtx(F, F.V ? F.V.mr.filter(A => A.reg === r) : [])}</td>
    ${['L', 'V', 'A'].map(c => _mvTd(E, `mr|${r}|${c}|1`, ph(r, c))).join('')}${['L', 'V', 'A'].map(c => _mvTd(E, `mr|${r}|${c}|4`)).join('')}${_mvTd(E, `mr|${r}|tk`)}${_mvTd(E, `mr|${r}|lg`)}</tr>`).join('');
    const top = regs[regs.length - 1], o = S.mr[top], mx = Math.max(1e-9, ...['L', 'V', 'A'].flatMap(c => (o[c] || []).filter(Number.isFinite)));
    const spec = `<div class="mt-scroll"><table class="mt-nw"><tr><th>${MV_REG[top] || top}</th>${['LAT', 'VERT', 'AVERT'].map(x => `<th>${x}</th>`).join('')}</tr>${[0, 1, 2, 3, 4, 5].map(i => `<tr><td>${i + 1}R</td>${['L', 'V', 'A'].map(c => {
      const v = o[c] && o[c][i]; return `<td>${Number.isFinite(v) ? `<span class="mv-bar" style="width:${Math.max(1, Math.round(v / mx * 70))}px"></span>${_mvF(v)}` : '—'}</td>`; }).join('')}</tr>`).join('')}</table></div>`;
    const tk = regs.filter(r => S.mr[r].bh).pop(), B = tk != null ? S.mr[tk] : null;
    const blades = B ? `<div class="mt-scroll"><table class="mt-nw"><tr><th>블레이드</th>${B.bh.map((_, i) => `<th class="n">${i + 1}</th>`).join('')}</tr><tr><td>트랙 높이</td>${B.bh.map(v => `<td class="n">${_mvF(v)}</td>`).join('')}</tr>
    <tr><td>래그</td>${B.bl.map(v => `<td class="n">${_mvF(v)}</td>`).join('')}</tr></table></div><div class="mt-dim">${MV_REG[tk] || tk} · 마지막 받기 — 벌어짐 = 가장 높은 블레이드 − 가장 낮은 블레이드(단위 확인 필요)</div>` : '';
    return `<div class="mt-card wide"><h3>주로터 — 1R(트랙 · 밸런스) · 4R(블레이드 통과)</h3><div class="mt-scroll"><table>
      <tr><th>체제</th><th>받은 때</th><th class="n">1R LAT</th><th class="n">1R VERT</th><th class="n">1R AVERT</th><th class="n">4R LAT</th><th class="n">4R VERT</th><th class="n">4R AVERT</th><th class="n">트랙 벌어짐</th><th class="n">래그 벌어짐</th></tr>${rows}</table></div>
    <div class="mv-sub" style="margin-top:8px"><div><h4>차수별(가장 빠른 체제)</h4>${spec}</div>${blades ? `<div><h4>블레이드 트래커</h4>${blades}</div>` : ''}</div>
    <div class="mt-note">1R 이 크면 트랙 · 밸런스(블레이드 무게 · 피치 링크 · 탭), 4R 은 블레이드 통과 진동으로 기체 · 꼬리 구조물에 늘 걸리는 진동입니다. ∠ = 1R 위상(체제 안 벡터 평균).</div></div>`;
  }
  function _mvTrHtml(F, E) {
    const S = E.S, regs = Object.keys(S.tr || {}).map(Number).sort((a, b) => a - b);
    if (!regs.length) return '<div class="mt-card"><h3>꼬리로터</h3><span class="mt-dim">이 비행에 꼬리로터 자료가 없습니다</span></div>';
    const rows = regs.flatMap(r => ['R', 'X'].map((c, i) => `<tr><td>${i ? '' : MV_REG[r] || r}</td><td>${MV_RCN[c]}</td>${[1, 2, 3, 4, 5, 6].map(k => _mvTd(E, `tr|${r}|${c}|${k}`, k === 1 && S.tr[r][c + 'p'] != null ? ` <span class="mt-dim">∠${S.tr[r][c + 'p']}°</span>` : '')).join('')}</tr>`)).join('');
    return `<div class="mt-card"><h3>꼬리로터 — 1T ~ 6T</h3><div class="mt-scroll"><table class="mt-nw"><tr><th>체제</th><th>센서</th>${[1, 2, 3, 4, 5, 6].map(k => `<th class="n">${k}T</th>`).join('')}</tr>${rows}</table></div>
    <div class="mt-note">받은 때: ${regs.map(r => `${MV_REG[r] || r} ${_mvCtx(F, F.V ? F.V.tr.filter(A => A.reg === r) : [])}`).join(' / ')}. 1T = 꼬리로터 불균형 · RAD 는 반경(좌우) · AXL 은 축(앞뒤) 방향.</div></div>`;
  }
  function _mvEngHtml(E) {
    const S = E.S, rows = [];
    for (const n of [1, 2]) for (const w of ['g', 'a']) if (S.en && S.en[w] && S.en[w][n]) rows.push(`<tr><td>${n}번 · ${_mvWn(w)}</td>${MV_ENGN.map((_, j) => _mvTd(E, `en|${w}|${n}|${j}`)).join('')}</tr>`);
    return `<div class="mt-card"><h3>엔진 진동</h3>${rows.length ? `<div class="mt-scroll"><table class="mt-nw"><tr><th></th>${MV_ENGN.map(x => `<th class="n">${x}</th>`).join('')}</tr>${rows.join('')}</table></div>
    <div class="mt-note">BB = 광대역 진동. 나머지 항목 이름(? 표)은 CONFIG 경보 이름 차례로 추정했습니다.</div>` : '<span class="mt-dim">이 비행에 엔진 진동 자료가 없습니다</span>'}</div>`;
  }
  function _mvCpHtml(E) {
    const S = E.S, R = [];
    for (const w of ['a', 'g']) for (const [c, arr] of Object.entries((S.cp && S.cp[w]) || {})) R.push([arr[0], +c, w]);
    if (!R.length) return '';
    R.sort((a, b) => a[0] - b[0] || a[1] - b[1] || (a[2] === 'a' ? -1 : 1));
    const nf = E.flags.filter(f => f.k.startsWith('cp|')).length;
    return `<div class="mt-card wide"><details ${nf ? 'open' : ''}><summary><b>구동계 부품 ${new Set(R.map(r => r[1])).size}개 — 지표 전체</b>${nf ? ` <span class="mt-cau">이상 ${nf}건</span>` : ''}</summary>
    <div class="mt-scroll"><table><tr><th>센서</th><th>부품</th><th>체제</th><th class="n">SIG · M6e</th><th class="n">SO1 · EB</th><th class="n">SO2</th><th class="n">M6</th></tr>
    ${R.map(([a, c, w]) => `<tr><td class="mt-dim">${a} ${MV_ACC[a - 1] || ''}</td><td>${escHtml(MV_COMP[c] || '부품 ' + c)}</td><td>${_mvWn(w)}</td>${[0, 1, 2, 3].map(j => _mvTd(E, `cp|${w}|${c}|${j}`)).join('')}</tr>`).join('')}
    </table></div></details></div>`;
  }
  function mtVibPick(k) {
    _mt.vbM = k; _mtBody();
    const el = document.getElementById('mv-trend'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
  }
  // 추세 그림 — 같은 기체의 저장 비행 + 이 비행 · 앞 비행 평균 ± 2σ 띠 · 한계 선
  function mtVibDraw(F) {
    if (F && F.sum && F.sum.vib) _mvRtbDraw(F);
    const c = document.getElementById('mt-vb-tr'); if (!c || !F || !F.sum || !F.sum.vib) return;
    const fit = canvasFit(c, { k: _mt.fz }); if (!fit) return;
    const { W, H, d } = fit, g = c.getContext('2d'), k = _mt.vbM, E = _mvEval(F);
    const rows = mtTrendAll().filter(s => s.tail === F.tail && s.vib && s.id !== F.id).concat([F.sum]).sort((a, b) => a.t0 - b.t0)
      .map(s => ({ t0: s.t0, cur: s.id === F.id, v: _mvGet(s.vib, k) })).filter(r => Number.isFinite(r.v));
    g.fillStyle = '#0a1016'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#8fa6b6'; g.font = `${10 * d}px sans-serif`;
    if (!rows.length) { g.fillText('이 항목의 값이 없습니다', 40 * d, H / 2); return; }
    const prev = rows.filter(r => !r.cur && r.t0 < F.sum.t0).map(r => r.v), m = _mtMean(prev), sd = _mtSd(prev), lim = _mvLimOf(k, E.L);
    let mn = Math.min(0, ...rows.map(r => r.v)), mx = Math.max(...rows.map(r => r.v), prev.length >= 2 ? m + 2 * sd : 0, lim > 0 ? lim : 0);
    if (mx - mn < 1e-6) mx = mn + 1;
    mx += (mx - mn) * 0.1;
    const pl = 44 * d, pr = W - 10 * d, pt = 8 * d, pb = H - 16 * d;
    const X = i => (rows.length < 2 ? (pl + pr) / 2 : pl + i / (rows.length - 1) * (pr - pl)), Y = v => pb - (v - mn) / (mx - mn) * (pb - pt);
    if (prev.length >= 2) { g.fillStyle = 'rgba(143,166,182,.16)'; g.fillRect(pl, Y(m + 2 * sd), pr - pl, Math.max(1, Y(Math.max(mn, m - 2 * sd)) - Y(m + 2 * sd))); g.strokeStyle = 'rgba(143,166,182,.5)'; g.lineWidth = d; g.beginPath(); g.moveTo(pl, Y(m)); g.lineTo(pr, Y(m)); g.stroke(); }
    if (lim > 0) { g.strokeStyle = '#ff3a2a'; g.setLineDash([6 * d, 4 * d]); g.lineWidth = 1.5 * d; g.beginPath(); g.moveTo(pl, Y(lim)); g.lineTo(pr, Y(lim)); g.stroke(); g.setLineDash([]); }
    g.fillStyle = '#8fa6b6'; g.textAlign = 'right'; g.textBaseline = 'middle';
    g.fillText(_mvF(mx), pl - 4 * d, Y(mx)); g.fillText(_mvF(mn), pl - 4 * d, Y(mn)); if (prev.length >= 2) g.fillText(_mvF(m), pl - 4 * d, Y(m));
    g.textAlign = 'center'; g.textBaseline = 'top';
    const every = Math.max(1, Math.ceil(rows.length / 7));
    rows.forEach((r, i) => { if (i % every === 0 || r.cur || i === rows.length - 1) g.fillText(new Date(r.t0 + 9 * 3600e3).toISOString().slice(5, 10), X(i), pb + 3 * d); });
    g.strokeStyle = '#4fc3f7'; g.lineWidth = 1.5 * d; g.beginPath(); rows.forEach((r, i) => (i ? g.lineTo(X(i), Y(r.v)) : g.moveTo(X(i), Y(r.v)))); g.stroke();
    rows.forEach((r, i) => {
      g.fillStyle = r.cur ? { exc: '#ff3a2a', cau: '#ffb000' }[E.lv[k]] || '#3ecf6e' : '#4fc3f7';
      g.beginPath(); g.arc(X(i), Y(r.v), (r.cur ? 5 : 2.5) * d, 0, 7); g.fill();
      if (r.cur) { g.strokeStyle = '#ffffff'; g.lineWidth = 1.5 * d; g.stroke(); }
    });
  }

  // ── 🎯 트랙 · 밸런스 조정 도우미 ──
  //   HUMS 주로터 1R 벡터(체제마다 벡터 평균 — mtVibSum)와 사용자가 넣은 영향 계수(조정 1 단위를 1번 블레이드에 했을 때 1R 벡터가 옮겨 가는
  //   진폭 · 위상 — 정비 교범 · HUMS 지상국 값)로, 체제들의 1R 을 함께 가장 작게 하는 조정을 복소수 최소제곱으로 푼다.
  //   블레이드 k 의 조정은 위상을 dir · (k − 1) · 360 / 블레이드 수 만큼 돌린다 — 푼 벡터를 이웃한 두 블레이드의 양(+)으로 나눠 적는다.
  //   계산 도우미일 뿐 — 실제 조정은 정비 교범의 RTB 절차대로 하고 다시 재어 확인한다. 계수 · 설정은 이 기기 localStorage mtRtb 에.
  const MV_RTB_KEY = 'mtRtb', MV_RTB_ADJ = [['w', '무게', 'g', 5], ['pl', '피치 링크', '플랫', 1], ['tab', '탭', '°', 0.5]];   // [열쇠, 이름, 단위, 반올림 기본]
  function _mvRtbCfg() {
    const o = lsJson(MV_RTB_KEY, {}) || {};
    return { s: ['L', 'V', 'A'].includes(o.s) ? o.s : 'V', nb: clamp(Math.round(+o.nb || 4), 3, 8), dir: o.dir === -1 ? -1 : 1,
      c: o.c && typeof o.c === 'object' ? o.c : {}, st: o.st && typeof o.st === 'object' ? o.st : {} };
  }
  function mtRtbSet(k, v) {
    const o = _mvRtbCfg(), p = k.split('|'), t = String(v).trim(), num = t === '' ? null : +t;
    if (num !== null && !Number.isFinite(num)) { _mtSay('숫자를 적습니다.', true); return; }
    if (p[0] === 's') o.s = t;
    else if (p[0] === 'nb') o.nb = num;
    else if (p[0] === 'dir') o.dir = +t;
    else if (p[0] === 'st') { if (num > 0) o.st[p[1]] = num; else delete o.st[p[1]]; }
    else if (p[0] === 'ic') {   // ic|조정|체제|a(진폭) · p(위상)
      const key = `${p[1]}|${p[2]}`, cur = o.c[key] || [null, null]; cur[p[3] === 'a' ? 0 : 1] = num;
      if (cur[0] == null && cur[1] == null) delete o.c[key]; else o.c[key] = cur;
    }
    lsSetJson(MV_RTB_KEY, o); _mtBody();
  }
  // 복소수 [실, 허]
  const _cx = (a, ph) => [a * Math.cos(ph * Math.PI / 180), a * Math.sin(ph * Math.PI / 180)];
  const _cAdd = (x, y) => [x[0] + y[0], x[1] + y[1]], _cMul = (x, y) => [x[0] * y[0] - x[1] * y[1], x[0] * y[1] + x[1] * y[0]];
  const _cConj = x => [x[0], -x[1]], _cAbs = x => Math.hypot(x[0], x[1]), _cAng = x => (Math.atan2(x[1], x[0]) * 180 / Math.PI + 360) % 360;
  const _cDiv = (x, y) => { const q = y[0] * y[0] + y[1] * y[1]; return [(x[0] * y[0] + x[1] * y[1]) / q, (x[1] * y[0] - x[0] * y[1]) / q]; };
  // min Σ_r |V_r + Σ_j C_rj · w_j|² → (CᴴC + λI) w = −CᴴV · λ 는 아주 작게(체제가 조정 수보다 적을 때 가장 작은 조정 쪽으로)
  function _mvLsq(C, V) {
    const R = C.length, J = C[0].length, A = [], b = [];
    for (let i = 0; i < J; i++) {
      let s = [0, 0]; for (let r = 0; r < R; r++) s = _cAdd(s, _cMul(_cConj(C[r][i]), V[r]));
      b.push([-s[0], -s[1]]); A.push([]);
      for (let j = 0; j < J; j++) { let t = [0, 0]; for (let r = 0; r < R; r++) t = _cAdd(t, _cMul(_cConj(C[r][i]), C[r][j])); A[i].push(t); }
    }
    const lam = 1e-6 * A.reduce((s, row, i) => s + row[i][0], 0);
    for (let i = 0; i < J; i++) A[i][i] = [A[i][i][0] + lam, A[i][i][1]];
    for (let i = 0; i < J; i++) {
      let pv = i; for (let r = i + 1; r < J; r++) if (_cAbs(A[r][i]) > _cAbs(A[pv][i])) pv = r;
      [A[i], A[pv]] = [A[pv], A[i]]; [b[i], b[pv]] = [b[pv], b[i]];
      if (_cAbs(A[i][i]) < 1e-15) return null;
      for (let r = i + 1; r < J; r++) { const f = _cDiv(A[r][i], A[i][i]), nf = [-f[0], -f[1]]; for (let c = i; c < J; c++) A[r][c] = _cAdd(A[r][c], _cMul(nf, A[i][c])); b[r] = _cAdd(b[r], _cMul(nf, b[i])); }
    }
    const w = new Array(J);
    for (let i = J - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < J; c++) s = _cAdd(s, _cMul([-1, 0], _cMul(A[i][c], w[c]))); w[i] = _cDiv(s, A[i][i]); }
    return w;
  }
  const _mvBladeAng = (k, nb, dir) => dir * (k - 1) * 360 / nb;
  // 푼 벡터(1번 블레이드 기준)를 이웃한 두 블레이드의 양(+)으로 — [{ k, u }]
  function _mvSplit(w, nb, dir) {
    if (_cAbs(w) < 1e-12) return [];
    const A = _cAng(w), B = Array.from({ length: nb }, (_, i) => ({ k: i + 1, a: ((_mvBladeAng(i + 1, nb, dir) % 360) + 360) % 360 })).sort((x, y) => x.a - y.a);
    for (let i = 0; i < nb; i++) {
      const p = B[i], q = B[(i + 1) % nb], qa = q.a <= p.a ? q.a + 360 : q.a, x = A < p.a ? A + 360 : A;
      if (x < p.a || x > qa) continue;
      const t1 = p.a * Math.PI / 180, t2 = qa * Math.PI / 180, det = Math.sin(t2 - t1);
      const a = (w[0] * Math.sin(t2) - w[1] * Math.cos(t2)) / det, b = (w[1] * Math.cos(t1) - w[0] * Math.sin(t1)) / det;
      return [{ k: p.k, u: a }, { k: q.k, u: b }].filter(o => o.u > 1e-9);
    }
    return [];
  }
  // 풀이 — { regs, V(체제별 1R), adj(쓴 조정), sol[{ j, n, u, st, w, parts[{ k, u(반올림) }], eff }], after(반올림한 조정 뒤 1R), afterRaw }
  function mvRtbSolve(S, cfg) {
    const s = cfg.s, regs = Object.keys(S.mr || {}).map(Number).sort((a, b) => a - b).filter(r => { const o = S.mr[r]; return o[s] && Number.isFinite(o[s][0]) && o[s + 'p'] != null; });
    const V = regs.map(r => _cx(S.mr[r][s][0], S.mr[r][s + 'p'])), ok = c => c && c[0] > 0 && Number.isFinite(c[1]);
    const adj = MV_RTB_ADJ.filter(([j]) => regs.some(r => ok(cfg.c[`${j}|${r}`]))), out = { regs, V, adj, sol: null };
    if (!regs.length || !adj.length) return out;
    const C = regs.map(r => adj.map(([j]) => { const c = cfg.c[`${j}|${r}`]; return ok(c) ? _cx(c[0], c[1]) : [0, 0]; }));
    const w = _mvLsq(C, V); if (!w) return out;
    out.sol = adj.map(([j, n, u, st0], i) => {
      const st = cfg.st[j] > 0 ? cfg.st[j] : st0, parts = _mvSplit(w[i], cfg.nb, cfg.dir).map(o => ({ k: o.k, u: Math.round(o.u / st) * st })).filter(o => o.u > 0);
      return { j, n, u, st, w: w[i], parts, eff: parts.reduce((z, o) => _cAdd(z, _cx(o.u, _mvBladeAng(o.k, cfg.nb, cfg.dir))), [0, 0]) };
    });
    out.after = regs.map((r, ri) => out.sol.reduce((z, o, i) => _cAdd(z, _cMul(C[ri][i], o.eff)), V[ri]));
    out.afterRaw = regs.map((r, ri) => w.reduce((z, wi, i) => _cAdd(z, _cMul(C[ri][i], wi)), V[ri]));
    return out;
  }
  const _mvRegS = r => (MV_REG[r] || String(r)).split(' ')[0];
  function _mvRtbHtml(F, E) {
    const S = E.S; if (!S.mr || !Object.keys(S.mr).length) return '';
    const cfg = _mvRtbCfg(), R = mvRtbSolve(S, cfg), regs = Object.keys(S.mr).map(Number).sort((a, b) => a - b);
    const inp = (k, v, w, ph) => `<input type="number" step="any" data-mtrtb="${k}" value="${v ?? ''}" placeholder="${ph}" style="width:${w}px" aria-label="${escHtml(k)}">`;
    const vec = z => `${_mvF(_cAbs(z))} ∠${Math.round(_cAng(z))}°`;
    const ic = `<table class="mt-nw"><tr><th>조정</th><th>반올림</th>${regs.map(r => `<th colspan="2">${_mvRegS(r)} 진폭/단위 · ∠°</th>`).join('')}</tr>
    ${MV_RTB_ADJ.map(([j, n, u, st]) => `<tr><td>${n}(${u})</td><td>${inp('st|' + j, cfg.st[j], 52, st)}</td>${regs.map(r => { const c = cfg.c[`${j}|${r}`] || [];
        return `<td>${inp(`ic|${j}|${r}|a`, c[0], 64, '진폭')}</td><td>${inp(`ic|${j}|${r}|p`, c[1], 52, '∠')}</td>`; }).join('')}</tr>`).join('')}</table>`;
    const res = !R.regs.length ? '<div class="mt-dim">고른 센서의 1R 위상이 없습니다 — 다른 센서를 골라 보세요.</div>'
      : !R.sol ? '<div class="mt-dim">영향 계수를 넣으면 조정량을 셈합니다 — 조정 1 단위를 1번 블레이드에 했을 때 1R 이 옮겨 가는 진폭(ips/단위)과 위상(°)을 체제마다 적습니다(정비 교범 · HUMS 지상국 값 · 빈칸 = 그 체제에 영향 없음).</div>'
      : `<table class="mt-nw"><tr><th>조정</th><th>블레이드별 양(반올림)</th><th>셈한 벡터(1번 기준)</th></tr>
      ${R.sol.map(o => `<tr><td>${o.n}</td><td><b>${o.parts.length ? o.parts.map(q => `${q.k}번 +${+q.u.toFixed(3)} ${o.u}`).join(' · ') : '조정 없음(반올림하면 0)'}</b></td><td class="mt-dim">${vec(o.w)}</td></tr>`).join('')}</table>
      <table class="mt-nw" style="margin-top:6px"><tr><th>체제</th><th>지금 1R</th><th>조정 뒤(예상)</th><th>반올림 전</th></tr>
      ${R.regs.map((r, i) => `<tr><td>${MV_REG[r] || r}</td><td>${vec(R.V[i])}</td><td><b>${vec(R.after[i])}</b></td><td class="mt-dim">${_mvF(_cAbs(R.afterRaw[i]))}</td></tr>`).join('')}</table>`;
    return `<div class="mt-card wide" id="mv-rtb"><h3>🎯 트랙 · 밸런스 조정 도우미 — 주로터 1R 벡터</h3>
    <div class="mt-tools"><label>센서 <select data-mtrtb="s">${['L', 'V', 'A'].map(c => `<option value="${c}" ${c === cfg.s ? 'selected' : ''}>${MV_RCN[c]}</option>`).join('')}</select></label>
      <label>블레이드 수 ${inp('nb', cfg.nb, 48, 4)}</label>
      <label>블레이드 차례 <select data-mtrtb="dir"><option value="1" ${cfg.dir === 1 ? 'selected' : ''}>위상이 느는 쪽(+)</option><option value="-1" ${cfg.dir === -1 ? 'selected' : ''}>위상이 주는 쪽(−)</option></select></label></div>
    <div class="mv-sub"><div><canvas id="mt-rtb" style="height:260px" aria-label="주로터 1R 극좌표"></canvas>
      <div class="mt-dim">● 이 비행(체제별) · ○ 조정 뒤 예상 · 흐린 점 = 같은 기체 앞 저장 비행 · 0° 위 · 시계 방향</div></div>
      <div><h4>영향 계수 <span class="mt-dim" style="font-weight:400">— 이 기기에 저장</span></h4><div class="mt-scroll">${ic}</div><h4 style="margin-top:8px">셈한 조정</h4>${res}</div></div>
    <div class="mt-note">체제들의 1R 을 함께 가장 작게 하는 조정을 최소제곱으로 풀고, 푼 벡터를 이웃한 두 블레이드에 나눠 적습니다(블레이드 k 의 조정은 위상이 (k − 1) × 360 / 블레이드 수 만큼 돈다 —
      도는 쪽은 '블레이드 차례'). 계수 · 차례 · 위상 기준 · 부호는 정비 교범 · HUMS 지상국을 따르세요.
      <b>계산 도우미일 뿐입니다 — 실제 조정은 정비 교범의 RTB 절차대로 하고 다시 재어 확인합니다.</b></div></div>`;
  }
  function _mvRtbDraw(F) {
    const c = document.getElementById('mt-rtb'), E = c && _mvEval(F); if (!c || !E) return;
    const fit = canvasFit(c, { k: _mt.fz }); if (!fit) return;
    const { W, H, d } = fit, g = c.getContext('2d'), cfg = _mvRtbCfg(), R = mvRtbSolve(E.S, cfg), s = cfg.s;
    const past = E.hist.flatMap(h => Object.entries((h.vib && h.vib.mr) || {}).filter(([, o]) => o[s] && Number.isFinite(o[s][0]) && o[s + 'p'] != null).map(([r, o]) => ({ r: +r, z: _cx(o[s][0], o[s + 'p']) })));
    const mx = Math.max(1e-6, ...R.V.concat(R.after || [], past.map(q => q.z)).map(_cAbs)) * 1.15;
    const cx = W / 2, cy = H / 2, rad = Math.min(W, H) / 2 - 18 * d, P = z => { const a = _cAng(z) * Math.PI / 180, m = _cAbs(z) / mx * rad; return [cx + m * Math.sin(a), cy - m * Math.cos(a)]; };
    const col = r => ({ 1: '#9fb0bf', 2: '#ffb000', 3: '#4fc3f7', 4: '#3cff6a', 5: '#ff7a59' })[r] || '#e6e6e6';
    g.fillStyle = '#0a1016'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#2a3a48'; g.lineWidth = d;
    for (let k = 1; k <= 4; k++) { g.beginPath(); g.arc(cx, cy, rad * k / 4, 0, 7); g.stroke(); }
    for (let a = 0; a < 360; a += 30) { const t = a * Math.PI / 180; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + rad * Math.sin(t), cy - rad * Math.cos(t)); g.stroke(); }
    g.fillStyle = '#8fa6b6'; g.font = `${10 * d}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    [0, 90, 180, 270].forEach(a => { const t = a * Math.PI / 180; g.fillText(`${a}°`, cx + (rad + 10 * d) * Math.sin(t), cy - (rad + 10 * d) * Math.cos(t)); });
    g.textAlign = 'left'; g.fillText(_mvF(mx), cx + 3 * d, cy - rad + 7 * d);
    g.globalAlpha = 0.3; past.forEach(q => { const [x, y] = P(q.z); g.fillStyle = col(q.r); g.beginPath(); g.arc(x, y, 2.5 * d, 0, 7); g.fill(); }); g.globalAlpha = 1;
    R.regs.forEach((r, i) => {
      const [x, y] = P(R.V[i]); g.fillStyle = col(r); g.beginPath(); g.arc(x, y, 5 * d, 0, 7); g.fill(); g.fillText(_mvRegS(r), x + 7 * d, y);
      if (!R.after) return;
      const [x2, y2] = P(R.after[i]); g.strokeStyle = col(r); g.setLineDash([3 * d, 3 * d]); g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]);
      g.lineWidth = 1.5 * d; g.beginPath(); g.arc(x2, y2, 5 * d, 0, 7); g.stroke(); g.lineWidth = d;
    });
  }
  // (KUH-1CG 저장소) MV_ACC ~ _mvLimOf — 📊 진동 추세 탭(80l-maint-vtr.js)이 쓴다
  Object.assign(self, { MV_ACC, MV_ACC_KO, MV_REG, _mvMet, _mvName, _mvAcc, _mvJudge, _mvLimOf, MV_IND, _mvKind, MV_ENGK, MV_ENGN, _mvF, mtVibParse, mtVibSum, _mvEval, mtVibHtml, mtVibPick, mtVibDraw, MV_RTB_KEY, _mvRtbCfg, mtRtbSet, mvRtbSolve });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
