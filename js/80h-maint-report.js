// 🔧 HUMS 분석 — 🩺 HUMS 상태: HUMS 가 스스로 적은 기록(STATUS 이착륙 사건 · ERROR 오류 · ALERT 경보)과 설정(CONFIG 경보 문턱).
//   파일 형식(모든 .HSD 같음): [tag u32(아래 16비트 = 종류) · 세션 u32 · t u32(1/16 s) · 길이 u32] + 내용 + CRC 4 · 0xffffffff 이면 끝.
//   STATUS · ERROR 의 0x1101 = [시계 u32(1/100 s) · DOS 날짜 u32 · 글 32자] — 'Takeoff event' · 'Landing event' · 'MCR_Driver.Write Error, Try=1' …
//   ALERT 는 형식을 모른다(지금까지 받은 카드에는 세션 시작 기록뿐) — 시계 · 날짜로 보이면 시각, 글자는 글로, 아니면 '해독 못함'.
//   CONFIG(세션 0 · 비행과 상관없는 설정):
//     0x1026 경보 이름 [id · 종류 · 이름 32자] · 0x1023 한계 초과 [id · 문턱 IEEE f32 · 1 씀/4 안 씀 · 이름 32자]
//     진동 문턱은 TI TMS320C3x 부동소수(IEEE 아님 — _mtTiF) · 1.0e6 = 꺼짐
//     0x3200 로터 [줄 · 체제 · 뱅크 · A · B · C · idL3 · idL2 · idL1 · 0](A = L3 · B = L2 · C = L1) · 트랙 벌어짐은 값 앞에 1 이 하나 더
//     0x3100 엔진 [1 · 묶음 수 · 8 · 1 · 2] + 묶음 [센서 18/19 · 체제 · 1 · 항목 수] + 항목 [차수 · f1 · f2 · 단계 수] + 단계마다 [문턱 · 0 · 경보 id](L1 · L2 · L3)
//     0x3303 구동계 — 부품마다 체제별(1 지상 · 5 순항) 문턱 표 · 경보 지도(아래 _mtCfgDrive)
//   진동 판정(🌀 진동 80d-maint-vib.js _mvEval)은 mtCfgLimOf 로 체제마다 L2(주의) · L3(초과) 문턱을 쓴다 — 파일이 없으면 ⚙ 기준 값만.
//   자료는 이 기기 안에서만 읽는다(저장하지 않음 — 기록 저장 요약에는 개수만).

(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  appStyleAdd('maint-hs', String.raw`
#mt-wrap .hs-files { display: flex; flex-wrap: wrap; gap: 6px; }
#mt-wrap .hs-files span { padding: 2px 8px; border-radius: 10px; border: 1px solid #34495c; font-size: 12px; }
#mt-wrap .hs-files span.on { border-color: #2f7d4f; color: #8fe0a8; } #mt-wrap .hs-files span.off { color: #6c7f8e; }
#mt-wrap .hs-mx td, #mt-wrap .hs-mx th { text-align: center; }
#mt-wrap details.hs-more > summary { cursor: pointer; color: #8fb8d8; margin-top: 6px; }
`);

  const MT_LOG_HINT = [
    [/^Takeoff event/i, '이륙', ''], [/^Landing event/i, '착륙', ''],
    [/MCR_Driver\.Write Error/i, '메모리 카드 쓰기 재시도', '한두 번은 흔합니다 — 비행마다 늘면 메모리 카드 · 슬롯을 점검하세요'],
    [/MCR_Driver\.Read Error/i, '메모리 카드 읽기 재시도', '한두 번은 흔합니다 — 비행마다 늘면 메모리 카드 · 슬롯을 점검하세요'],
    [/Invalid FDR Buffer/i, 'FDR 기록 버퍼 쓰기 요청 오류', '그 무렵 비행 기록이 빠졌을 수 있습니다(📈 시계열에서 그 시각 앞뒤를 보세요)'],
  ];

  // ── 기록 틀 읽기 — [{ k(종류), s(세션), t(1/16 s), p(내용 시작), n(길이) }] ──
  function _mtRecs(u8) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), out = [];
    for (let off = 0; off + 16 <= u8.length;) {
      const tag = dv.getUint32(off), len = dv.getUint32(off + 12);
      if (tag === 0xffffffff || len > 2e6 || off + 16 + len > u8.length) break;
      out.push({ k: tag & 0xffff, s: dv.getUint32(off + 4), t: dv.getUint32(off + 8), p: off + 16, n: len });
      off += 20 + len;
    }
    return { dv, out };
  }
  const _mtAsc = (u8, a, n) => { let s = ''; for (let i = a; i < a + n && i < u8.length; i++) { const c = u8[i]; if (!c) break; s += c >= 32 && c < 127 ? String.fromCharCode(c) : ' '; } return s.replace(/\s+/g, ' ').trim(); };
  // 시계(1/100 s) · DOS 날짜 → ms(UTC) — 날짜가 말이 안 되면 null
  function _mtClk(clk, d, tz) {
    const y = 1980 + (d >>> 9), m = (d >>> 5) & 15, dd = d & 31;
    return y >= 2000 && y <= 2100 && m >= 1 && m <= 12 && dd >= 1 && clk < 8640000 ? Date.UTC(y, m - 1, dd) - tz * 3600e3 + clk * 10 : null;
  }

  // ── 묶음의 STATUS · ERROR · ALERT · CONFIG → { ev[{ src, k, t, txt, ko, hint }], n{ 파일: 기록 수 }, has{}, cfg } · 파일이 없으면 null ──
  function mtLogParse(L, ses, tz = 9) {
    if (!L) return null;
    const ev = [], n = {}, has = {};
    for (const src of ['status', 'error', 'alert']) {
      const u8 = L[src]; if (!u8) continue;
      has[src] = true; n[src] = 0;
      const { dv, out } = _mtRecs(u8);
      for (const r of out) {
        if (r.k === 0x1fe1 || (ses != null && r.s !== ses)) continue;
        n[src]++;
        if (src !== 'alert' && r.k !== 0x1101) continue;   // STATUS 0x1102(부품 번호) · 0x1104~0x1106(표지)은 세기만
        const t = r.n >= 8 ? _mtClk(dv.getUint32(r.p), dv.getUint32(r.p + 4), tz) : null;
        let txt = r.k === 0x1101 && r.n >= 9 ? _mtAsc(u8, r.p + 8, 32) : '';
        if (!txt) {   // 모르는 형식 — 네 글자 넘는 글자 줄을 모으고 없으면 앞 16바이트
          const runs = []; let cur = '';
          for (let i = r.p; i < r.p + r.n; i++) { const c = u8[i]; if (c >= 32 && c < 127) cur += String.fromCharCode(c); else { if (cur.trim().length >= 4) runs.push(cur.trim()); cur = ''; } }
          if (cur.trim().length >= 4) runs.push(cur.trim());
          txt = runs.length ? runs.join(' · ').slice(0, 120) : `(해독 못함 — ${Array.from(u8.slice(r.p, r.p + Math.min(16, r.n)), b => b.toString(16).padStart(2, '0')).join(' ')})`;
        }
        const h = MT_LOG_HINT.find(([re]) => re.test(txt));
        ev.push({ src, k: r.k, t, txt, ko: h ? h[1] : '', hint: h ? h[2] : '' });
      }
    }
    let cfg = null;
    if (L.config) { has.config = true; try { cfg = _mtCfgParse(L.config); } catch (e) { _swallow(e); } }
    ev.sort((a, b) => (a.t ?? Infinity) - (b.t ?? Infinity));
    return { ev, n, has, cfg };
  }
  // HUMS 가 적은 이착륙 수(STATUS) — ⏱ 비행시간 관리와 견줌 · STATUS 가 없으면 null
  function mtLogLegs(F) {
    const G = F && F.log; if (!G || !G.has.status) return null;
    const s = G.ev.filter(e => e.src === 'status');
    return { to: s.filter(e => e.ko === '이륙').length, ld: s.filter(e => e.ko === '착륙').length };
  }

  // ── CONFIG.HSD — 경보 문턱 ──
  // TI TMS320C3x 부동소수(맨 위 8비트 지수 · 부호 · 23비트 가수) → 수 · 1e5 넘으면(1e6 = 꺼짐) null
  function _mtTiF(x) {
    let e = x >>> 24; if (e >= 128) e -= 256; if (e === -128) return 0;
    const m = (x & 0x7fffff) / 2 ** 23, v = ((x >>> 23) & 1 ? -2 + m : 1 + m) * 2 ** e;
    return v >= 1e5 ? null : +v.toPrecision(4);
  }
  function _mtCfgParse(u8) {
    const { dv, out } = _mtRecs(u8), R = {};
    out.forEach(r => { R[r.k] = r; });
    const W = r => { const a = []; for (let j = 0; j + 4 <= r.n; j += 4) a.push(dv.getUint32(r.p + j)); return a; };
    const N = {};   // 경보 id → 이름
    if (R[0x1026]) for (let i = 0; i + 40 <= R[0x1026].n; i += 40) N[dv.getUint32(R[0x1026].p + i)] = _mtAsc(u8, R[0x1026].p + i + 8, 32);
    const C = { exc: [], rot: {}, eng: {}, gear: {}, nGear: 0 };
    if (R[0x1023]) for (let i = 0; i + 44 <= R[0x1023].n; i += 44) {
      const p = R[0x1023].p + i;
      C.exc.push({ id: dv.getUint32(p), thr: +dv.getFloat32(p + 4).toPrecision(5), used: dv.getUint32(p + 8) === 1, name: _mtAsc(u8, p + 12, 32) });
    }
    // 로터 — 이름 끝의 체제 낱말을 떼어 'LAT 1R|체제' 열쇠로(같은 값이 두 뱅크에 거듭 든다 — 처음 것)
    if (R[0x3200]) {
      const w = W(R[0x3200]), trip = a => a.every(x => x in N) && a[0] - a[1] === 1 && a[1] - a[2] === 1;
      for (let i = 0; i + 11 <= w.length;) {
        let v, ids, step;
        if (w[i + 10] === 0 && w[i + 3] === 1 && w[i] < 200 && trip(w.slice(i + 7, i + 10))) { v = w.slice(i + 4, i + 7); ids = w.slice(i + 7, i + 10); step = 11; }
        else if (w[i + 9] === 0 && w[i] < 200 && trip(w.slice(i + 6, i + 9))) { v = w.slice(i + 3, i + 6); ids = w.slice(i + 6, i + 9); step = 10; }
        else { i++; continue; }
        const base = N[ids[2]].replace(/\s*L[123]$/, '').split(' ').slice(0, -1).join(' '), key = `${base}|${w[i + 1]}`;
        if (!C.rot[key]) C.rot[key] = { L1: _mtTiF(v[2]), L2: _mtTiF(v[1]), L3: _mtTiF(v[0]) };
        i += step;
      }
    }
    // 엔진 — 엔진(센서 18 → 1번) · 체제 · 차수(80d MV_ENGK)
    if (R[0x3100]) {
      const w = W(R[0x3100]); let i = 5;
      for (let g = 0; g < w[1] && i + 4 <= w.length; g++) {
        const [sen, reg, , ni] = w.slice(i, i + 4); i += 4;
        for (let it = 0; it < ni && i + 4 <= w.length; it++) {
          const ord = w[i], nl = w[i + 3]; i += 4;
          const lv = []; for (let l = 0; l < nl; l++) { lv.push(_mtTiF(w[i])); i += 3; }
          C.eng[`${sen - 17}|${reg}|${ord}`] = { L1: lv[0] ?? null, L2: lv[1] ?? null, L3: lv[2] ?? null };
        }
      }
    }
    if (R[0x3303]) _mtCfgDrive(W(R[0x3303]), N, C);
    return C;
  }
  // 구동계 — [부품 수 n · 부품 id × n · 블록 자리 × n] · 블록: [1 · 부품 · 받기 id · 41 · 받기 수 · 잇기 수 · 지표 수 · 자리 수 · 파생 쌍 수 · −0.5]
  //   + 체제 id 40 + 받기 id + 잇기 쌍 + 파생 쌍(파생 · 자리) + 자리 표[자리 · 지표 코드 · 1 · 0] + 지표 쌍 + 칸 표(42 × 받기 수: 경보 지도 자리 · 체제마다 문턱 표 자리)
  //   경보 지도 [n] + n × [파생 · 1 · 경보 id · 1] · 문턱 표 [n] + n × [자리 · 문턱 TI] — 경보마다 (자리 1 = 함께 보는 값 · 자리 k = 지표) 중 지표의 문턱을 쓴다
  function _mtCfgDrive(w, N, C) {
    const n = w[0], ids = w.slice(1, 1 + n), offs = w.slice(1 + n, 1 + 2 * n);
    ids.forEach((comp, k) => {
      const B = w.slice(offs[k], k + 1 < n ? offs[k + 1] : w.length);
      const [, , , nsl, nacq, nlink, nind, nloc, nder] = B; let i = 10;
      const regl = B.slice(i, i + nsl - 1); i += nsl - 1 + nacq + 2 * nlink;
      const der = {}; for (let j = 0; j < nder; j++) (der[B[i + 2 * j]] || (der[B[i + 2 * j]] = [])).push(B[i + 2 * j + 1]); i += 2 * nder;
      const loc = {}; for (let j = 0; j < nloc; j++) loc[B[i + 4 * j]] = B[i + 4 * j + 1]; i += 4 * nloc + 2 * nind;
      const slots = B.slice(i, i + 42 * nacq);
      for (let a = 0; a < nacq; a++) {
        const mo = slots[a]; if (!mo || mo >= B.length) continue;
        const thr = {};
        for (let si = 1; si < 41; si++) {
          const to = slots[nacq + 41 * a + si]; if (!to || to >= B.length) continue;
          const tb = {}; for (let j = 0; j < B[to]; j++) tb[B[to + 1 + 2 * j]] = _mtTiF(B[to + 2 + 2 * j]);
          thr[regl[si - 1]] = tb;
        }
        for (let j = 0; j < B[mo]; j++) {
          const idx = B[mo + 1 + 4 * j], aid = B[mo + 3 + 4 * j], src = der[idx] || [idx], ind = src[src.length - 1], code = loc[ind];
          if (code == null) continue;
          C.gear[`${comp}|${code}`] = { name: N[aid] || '', r1: thr[1] ? thr[1][ind] ?? null : null, r5: thr[5] ? thr[5][ind] ?? null : null };
          C.nGear++;
        }
      }
    });
  }
  // 진동 항목 열쇠(80d — mr|체제|L·V·A|차수 · mr|체제|tk · tr|체제|R·X|차수 · cp|g·a|부품|지표 · en|g·a|엔진|지표)의 CONFIG 문턱 { c(L2 주의), x(L3 초과) } · 없으면 null
  function mtCfgLimOf(F, k) {
    const C = F && F.log && F.log.cfg; if (!C) return null;
    const p = k.split('|'), ok = o => o && (o.L2 != null || o.L3 != null) ? { c: o.L2, x: o.L3 } : null;
    if (p[0] === 'mr' || p[0] === 'tr') {
      const base = p[2] === 'tk' ? 'TK SPD' : p[3] === '1' ? `${p[0] === 'mr' ? '1R' : '1T'} ${{ L: 'LAT', V: 'VERT', A: 'AV', R: 'RAD', X: 'AXL' }[p[2]]}` : '';
      return base ? ok(C.rot[`${base}|${p[1]}`]) : null;
    }
    if (p[0] === 'en') { const ord = MV_ENGK[p[2]] && MV_ENGK[p[2]][+p[3]]; return ok(C.eng[`${p[2]}|${p[1] === 'g' ? 1 : 5}|${ord}`]); }
    if (p[0] === 'cp' && _mvKind(p[2]) === 'g') {
      const I = MV_IND.g[+p[3]], o = I && C.gear[`${p[2]}|${I[0]}`], v = o && o[p[1] === 'g' ? 'r1' : 'r5'];
      return v != null ? { c: v, x: null } : null;
    }
    return null;
  }

  // ── 🩺 HUMS 상태 탭 ──
  function mtHsHtml(F) {
    const G = F.log, hm = t => t == null ? '—' : _mtHms(F, t);
    const files = ['MFLIT.HSD', 'INDEX.INX', 'IDENT.HSD', 'STATUS.HSD', 'ERROR.HSD', 'ALERT.HSD', 'CONFIG.HSD', 'RTBACI.HSD', 'TRNACI.HSD', 'ENGACI.HSD'];
    const fl = `<div class="hs-files">${files.map(f => `<span class="${(F.files || []).includes(f) ? 'on' : 'off'}">${(F.files || []).includes(f) ? '✓' : '—'} ${f}</span>`).join('')}</div>`;
    if (!G) return `<div class="mt-grid"><div class="mt-card wide"><h3>🩺 HUMS 자체 기록</h3>${fl}
    <div class="mt-note">STATUS · ERROR · ALERT · CONFIG 파일이 없습니다 — HUMS 카드의 폴더 전체를 zip 으로 묶어 열면 HUMS 가 스스로 적은 이착륙 · 오류 · 경보와 설정 문턱을 봅니다.</div></div></div>`;
    const P = F.H.pts;
    const go = (e, i) => e.t == null ? '' : `<button type="button" class="mt-btn" data-mt="hsgo:${i}" title="📈 시계열에서 그 시각 앞뒤를 봅니다" style="padding:1px 6px">📈</button>`;
    const st = G.ev.map((e, i) => ({ e, i })).filter(x => x.e.src === 'status');
    // 이착륙 사건 — 분석이 찾은 이륙 · 착륙(H.legs)과 시각 차
    const legT = []; F.H.legs.forEach(([a, b]) => { if (a > 0) legT.push(['이륙', P[a].t]); if (b < P.length - 1) legT.push(['착륙', P[b].t]); });
    const dif = e => { const c = legT.filter(([k]) => k === e.ko).map(([, t]) => Math.abs(t - e.t) / 1000); return c.length && e.t != null ? Math.min(...c) : null; };
    const stRows = st.map(({ e, i }) => { const d = dif(e);
      return `<tr><td class="n">${hm(e.t)}</td><td>${escHtml(e.ko || e.txt)}</td><td class="n ${d != null && d > 60 ? 'mt-cau' : ''}">${d == null ? '—' : d < 1 ? '같음' : Math.round(d) + '초'}</td><td>${go(e, i)}</td></tr>`; }).join('');
    const lg = mtLogLegs(F), a = { to: legT.filter(([k]) => k === '이륙').length, ld: legT.filter(([k]) => k === '착륙').length };
    // 오류 — 같은 글끼리 묶어 횟수 · 처음 · 마지막
    const er = {}; G.ev.forEach((e, i) => { if (e.src !== 'error') return; const o = er[e.txt] || (er[e.txt] = { e, n: 0, t0: e.t, t1: e.t, i }); o.n++; o.t1 = e.t; });
    const erRows = Object.values(er).sort((x, y) => y.n - x.n).map(o => `<tr><td>${escHtml(o.e.txt)}${o.e.ko ? `<div class="mt-dim">${o.e.ko}</div>` : ''}</td><td class="n">${o.n}</td><td class="n">${hm(o.t0)}${o.n > 1 ? ' ~ ' + hm(o.t1) : ''}</td><td class="mt-dim">${o.e.hint || '—'}</td><td>${go(o.e, o.i)}</td></tr>`).join('');
    const al = G.ev.map((e, i) => ({ e, i })).filter(x => x.e.src === 'alert');
    const alRows = al.map(({ e, i }) => `<tr><td class="n">${hm(e.t)}</td><td>0x${e.k.toString(16)}</td><td>${escHtml(e.txt)}</td><td>${go(e, i)}</td></tr>`).join('');
    const cnt = s => G.has[s] ? `${G.n[s]}개` : '파일 없음';
    return `<div class="mt-grid">
    <div class="mt-card wide"><h3>🩺 HUMS 자체 기록 — 세션 #${F.H.session ?? ''}</h3>${fl}
      <div class="mt-note">이 비행(세션)의 기록 — STATUS ${cnt('status')} · ERROR ${cnt('error')} · ALERT ${cnt('alert')}${G.has.config ? ' · CONFIG 경보 문턱 읽음' : ''}. 📈 단추는 그 시각의 시계열로 갑니다.</div></div>
    <div class="mt-card"><h3>이착륙 사건(STATUS)</h3>${!G.has.status ? '<div class="mt-dim">STATUS.HSD 가 없습니다.</div>' : st.length ? `<div class="mt-scroll"><table class="mt-nw">
      <tr><th>시각</th><th>사건</th><th class="n">분석과 차</th><th></th></tr>${stRows}</table></div>
      <div class="mt-note">HUMS 이륙 ${lg.to} · 착륙 ${lg.ld}회 — 분석(공중 구간) 이륙 ${a.to} · 착륙 ${a.ld}회 ${lg.to === a.to && lg.ld === a.ld ? '<span class="mt-ok">✓ 같음</span>' : '<span class="mt-cau">다름 — 기록 시작 · 끝이 공중이었거나 짧은 뜸이 있었는지 보세요</span>'}</div>`
        : '<div class="mt-dim">이 세션에는 이착륙 사건이 없습니다.</div>'}</div>
    <div class="mt-card"><h3>오류(ERROR)</h3>${!G.has.error ? '<div class="mt-dim">ERROR.HSD 가 없습니다.</div>' : erRows ? `<div class="mt-scroll"><table>
      <tr><th>내용</th><th class="n">횟수</th><th class="n">시각</th><th>뜻 · 할 일</th><th></th></tr>${erRows}</table></div>` : '<div class="mt-ok">이 세션에는 오류 기록이 없습니다.</div>'}</div>
    <div class="mt-card"><h3>경보(ALERT)</h3>${!G.has.alert ? '<div class="mt-dim">ALERT.HSD 가 없습니다.</div>' : alRows ? `<div class="mt-scroll"><table>
      <tr><th>시각</th><th>종류</th><th>내용</th><th></th></tr>${alRows}</table></div><div class="mt-note">ALERT 형식은 아직 확인 전입니다 — 글자로 보이는 것만 옮겼습니다. HUMS 지상국 화면과 견주세요.</div>`
        : '<div class="mt-ok">이 세션에는 HUMS 경보가 없습니다.</div>'}</div>
    ${mtCfgHtml(G.cfg)}
  </div>`;
  }
  // CONFIG 경보 문턱 — 로터(체제마다 L2 / L3) · 엔진(지상 · 순항 L2) · 구동계(개수 · 펼쳐 보기) · 한계 초과 표
  function mtCfgHtml(C) {
    if (!C) return '<div class="mt-card wide"><h3>HUMS 설정 — 경보 문턱(CONFIG)</h3><div class="mt-dim">CONFIG.HSD 가 없습니다 — 🌀 진동은 ⚙ 기준의 값과 이 기체의 앞 비행으로만 판정합니다.</div></div>';
    const f = v => v == null ? '—' : _mvF(v), RG = [[1, 'GND'], [2, 'HOV'], [3, 'SLOW'], [4, 'NORM']];
    const rot = ['1R LAT', '1R VERT', '1R AV', '1T RAD', '1T AXL', 'TK SPD'].filter(b => RG.some(([r]) => C.rot[`${b}|${r}`]));
    const rotT = rot.length ? `<table class="mt-nw hs-mx"><tr><th></th>${RG.map(([, n]) => `<th>${n}</th>`).join('')}</tr>${rot.map(b => `<tr><td>${b}</td>${RG.map(([r]) => { const o = C.rot[`${b}|${r}`]; return `<td>${o ? `${f(o.L2)} / ${f(o.L3)}` : '—'}</td>`; }).join('')}</tr>`).join('')}</table>` : '<div class="mt-dim">로터 문턱 없음</div>';
    const engT = `<table class="mt-nw hs-mx"><tr><th></th>${MV_ENGN.map(x => `<th>${x}</th>`).join('')}</tr>${[1, 2].flatMap(n => [[1, '지상'], [5, '순항']].map(([r, rn]) =>
      `<tr><td>${n}번 · ${rn}</td>${MV_ENGK[n].map(o => { const e = C.eng[`${n}|${r}|${o}`]; return `<td>${e ? f(e.L2 ?? e.L3) : '—'}</td>`; }).join('')}</tr>`)).join('')}</table>`;
    const gear = Object.entries(C.gear).filter(([, o]) => o.r1 != null || o.r5 != null);
    return `<div class="mt-card wide"><h3>HUMS 설정 — 경보 문턱(CONFIG)</h3>
    <div class="mt-note">🌀 진동 판정에 씁니다 — 체제마다 L2 를 넘으면 주의, L3 를 넘으면 초과(— = 꺼짐). 단위는 HUMS 값 그대로(진폭 ips · 트랙 벌어짐 mm 로 보임).</div>
    <div class="mt-grid"><div><b>로터 1R · 1T · 트랙(L2 / L3)</b><div class="mt-scroll">${rotT}</div></div><div><b>엔진(L2)</b><div class="mt-scroll">${engT}</div></div></div>
    <details class="hs-more"><summary>구동계 문턱 ${gear.length}개(지상 · 순항)</summary><div class="mt-scroll"><table class="mt-nw"><tr><th>경보</th><th class="n">지상</th><th class="n">순항</th></tr>
      ${gear.map(([, o]) => `<tr><td>${escHtml(o.name)}</td><td class="n">${f(o.r1)}</td><td class="n">${f(o.r5)}</td></tr>`).join('')}</table></div>
      <div class="mt-note">구동계는 기어 지표(SIG · SO1 · SO2 · M6)만 판정에 씁니다. 각 경보에 함께 걸린 값(문턱 표 첫 자리)의 쓰임은 아직 확인 전입니다.</div></details>
    <details class="hs-more"><summary>한계 초과 문턱 ${C.exc.length}개(HUMS 가 비행 중 세는 것)</summary><div class="mt-scroll"><table class="mt-nw"><tr><th>이름</th><th class="n">문턱</th><th></th></tr>
      ${C.exc.map(x => `<tr class="${x.used ? '' : 'mt-dim'}"><td>${escHtml(x.name)}</td><td class="n">${_mtR(x.thr, 1)}</td><td>${x.used ? '' : '안 씀'}</td></tr>`).join('')}</table></div>
      <div class="mt-note">문턱이 1 인 NG · NP · T45 · TQ LIMIT 줄은 FADEC 이 주는 켜짐/꺼짐 신호입니다(수치 한계는 ⚙ 기준).</div></details></div>`;
  }
  // 📈 — 기록 사건 시각의 시계열로
  function mtHsGo(F, i) {
    const e = F.log && F.log.ev[i]; if (!e || e.t == null) return;
    const P = F.H.pts; let b = 0, d = Infinity; P.forEach((p, j) => { const x = Math.abs(p.t - e.t); if (x < d) { d = x; b = j; } });
    _mtGo(F, b, b, b);
  }
  Object.assign(self, { mtLogParse, mtLogLegs, _mtTiF, mtCfgLimOf, mtHsHtml, mtHsGo });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
