'use strict';
// ══ 🔧 MAINTENANCE — 🗂 보고 · 자료(HUMS 분석 묶음 D) ══
// 🖨 한 장 보고서 — 이 비행을 A4 한 장으로(새 창 · 🖨 인쇄 / PDF 저장): 기록 · 비행시간(이번 · 누계 · 가장 급한 점검) · 판정 · 엔진 1·2번 ·
//   주요 사건 · 훈련 · 진동 · HUMS 자체 기록 · 자료 상태 · 평가 결과 · 정비사 의견 · 서명 칸. 위치는 넣지 않는다.
// ⬇ CSV — 이 비행의 시계열(1초 · 위치 없음) · 저장한 비행별 요약 · 기간 요약(엑셀이 한글을 읽게 BOM · 쉼표)
// 📅 기간 요약 — 저장한 비행(💾 기록 저장 · 📉 엔진 추세와 같은 요약)을 달 · 분기마다 묶는다(기체 골라 보기)
// 🧪 자료 상태 점검 — 이 비행 자료를 믿어도 되나: 시작 시각 · 기록 간격 · 끊긴 곳 · 시각 거꾸로 · 기록 시작/끝이 공중 · 엔진 값 ·
//   항목마다 값 있음 · 범위 밖 · 튐(1초 사이 기체가 낼 수 없는 변화) · 멈춤(엔진 값이 공중에서 2분 넘게 똑같음)
// 💾 백업 하나로 — 저장한 비행 + ⏱ 비행시간 누계 · 점검 + ⚙ 기준 + 🎓 평가 + 🎯 RTB 설정을 파일 하나로. 📂 기록 파일 불러오기가 되살린다.
//   기록 폴더를 쓰면 설정(누계 · 기준 · 평가 · RTB)이 바뀔 때마다 그 폴더의 HUMS_설정.json(80c MT_BK_FILE)에도 남아 폴더 하나가 곧 백업이 된다
//   (다른 컴퓨터 · 브라우저에서 그 폴더를 고르면 이 기기에 없는 것만 채운다 — 이 기기 값이 먼저).
// 화면 틀 · 누름은 80b-maint-ui.js(MT_PAGE rp · _mtClick rp: · data-mtrp) · 기록 폴더는 80c-maint-rec.js.
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  appStyleAdd('maint-rp', String.raw`
#mt-wrap .rp-acts { display: flex; flex-wrap: wrap; gap: 6px 8px; margin: 6px 0; }
#mt-wrap .rp-acts .mt-btn { padding: 4px 10px; font-size: 12px; }
#mt-wrap tr.rp-tot td { border-top: 2px solid #3a4a5a; font-weight: 700; }
`);

  const _mi = { per: 'm', tail: '' };
  const MI_LV = { ok: 0, cau: 1, bad: 2 }, MI_LVN = { ok: ['mt-ok', '✓ 좋음'], cau: ['mt-cau', '⚠ 살펴볼 것'], bad: ['mt-exc', '✕ 문제'] };
  const _miLv = (lv, t) => `<span class="${MI_LVN[lv][0]}">${t || MI_LVN[lv][1]}</span>`;
  const _miWorst = L => L.reduce((w, lv) => (MI_LV[lv] > MI_LV[w] ? lv : w), 'ok');
  const _miObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const _miBtn = (k, l, c = '') => `<button type="button" class="mt-btn ${c}" data-mt="rp:${k}">${l}</button>`;
  const MI_STUCK = 120;   // 공중에서 엔진 값이 이만큼(초) 똑같으면 멈춤

  // ── 🧪 자료 상태 점검 ──
  // [열쇠, 이름, 단위, 값, 최소, 최대, 1초 튐(넘으면), 핵심(대부분 비면 문제), 멈춤 검사]
  const MI_CH = [
    ['alt', '기압 고도', 'ft', p => _mtFt(p), -2000, 25000, 500, 1, 0],
    ['ralt', '전파 고도', 'ft', p => p.x.ralt, null, null, null, 0, 0],
    ['ias', 'IAS', 'kt', p => p.x.ias, 0, 250, 40, 1, 0],
    ['gs', '대지 속도', 'kt', _mtKt, 0, 300, 50, 0, 0],
    ['pit', '피치', '°', p => p.x.pit, -60, 60, 30, 0, 0],
    ['bnk', '경사', '°', p => p.x.bnk, -90, 90, 45, 0, 0],
    ['nr', 'NR', '%', p => p.x.nr, 0, 130, 20, 1, 0],
    ...[1, 2].flatMap(n => [
      ['tq' + n, `TQ ${n}번`, '%', p => p.x['tq' + n], 0, 200, 50, 1, 1],
      ['tgt' + n, `TOT ${n}번`, '°C', p => p.x['tgt' + n], -60, 1200, 300, 1, 1],
      ['ng' + n, `NG ${n}번`, '%', p => p.x['ng' + n], 0, 120, 30, 1, 1],
      ['ff' + n, `연료 흐름 ${n}번`, 'pph', p => p.x['ff' + n], 0, 1000, null, 0, 0]]),
    ['t1', '외기 T1', '°C', p => p.x.t11, -60, 60, 10, 0, 0],
    ['fq', '연료량', 'lb', p => p.x.fq, 0, 6000, null, 0, 0],
  ];
  function mtQual(F) {
    if (F._q) return F._q;
    const H = F.H, P = H.pts, N = P.length, dt = [];
    for (let i = 1; i < N; i++) dt.push((P[i].t - P[i - 1].t) / 1000);
    const dMed = _mtMed(dt.filter(d => d > 0)) || 1, gapAt = Math.max(3, 3 * dMed);
    const gaps = dt.filter(d => d > gapAt), back = dt.filter(d => d <= 0).length, gMax = gaps.length ? Math.max(...gaps) : 0;
    const ch = MI_CH.map(([k, name, unit, f, lo, hi, spk, core, stk]) => {
      let have = 0, oor = 0, sp = 0, run = 0, stMax = 0, pv = null;
      for (let i = 0; i < N; i++) {
        const v = f(P[i]);
        if (!Number.isFinite(v)) { pv = null; run = 0; continue; }
        have++;
        if (lo != null && (v < lo || v > hi)) oor++;
        if (pv != null) {
          const d = (P[i].t - P[i - 1].t) / 1000;
          if (spk && d > 0 && d <= 2 && Math.abs(v - pv) / Math.max(d, 0.5) > spk) sp++;
          if (stk && d > 0 && d <= 2 && H.air[i] && H.air[i - 1] && v === pv) { run += d; stMax = Math.max(stMax, run); } else run = 0;   // 끊긴 곳을 건너 이어 세지 않는다
        }
        pv = v;
      }
      const miss = 1 - have / N;
      const lv = _miWorst([miss >= 0.5 ? (core ? 'bad' : 'cau') : miss >= 0.05 ? 'cau' : 'ok', oor > 0.05 * N ? 'bad' : oor ? 'cau' : 'ok', sp ? 'cau' : 'ok', stMax >= MI_STUCK ? 'cau' : 'ok']);
      return { k, name, unit, have: have / N, oor, sp, st: Math.round(stMax), stk: !!stk, spk: spk != null, rng: lo != null, lv };
    });
    const L = H.legs, a0 = !!L.length && L[0][0] === 0, b1 = !!L.length && L[L.length - 1][1] === N - 1, eng = !!(F.A && F.A.eng), chLv = _miWorst(ch.map(c => c.lv));
    const rows = [
      { k: 'clk', name: '시작 시각', val: H.hasClock ? 'HUMS 세션 시작 기록으로 맞춤' : '시작 기록 없음 — 날짜는 파일 날짜', lv: H.hasClock ? 'ok' : 'cau', why: '시각이 틀리면 비행 날짜 · 기간 요약 · 추세 순서가 어긋납니다' },
      { k: 'rate', name: '기록 간격', val: `가운데 ${_mtR(dMed, 2)}초 · ${N}점 · ${_mtMs((P[N - 1].t - P[0].t) / 1000)}`, lv: dMed <= 2 ? 'ok' : 'cau', why: '간격이 길면 짧은 초과(몇 초)를 놓칠 수 있습니다' },
      { k: 'gap', name: '끊긴 곳', val: gaps.length ? `${gaps.length}곳 · 가장 긴 ${Math.round(gMax)}초` : '없음', lv: !gaps.length ? 'ok' : gMax > 60 ? 'bad' : 'cau', why: `${_mtR(gapAt, 1)}초 넘게 비면 끊김 — 그동안의 초과 · 사건은 보이지 않습니다` },
      { k: 'back', name: '시각이 거꾸로', val: back ? `${back}곳` : '없음', lv: back ? 'bad' : 'ok', why: '시각이 되돌아가면 시간 · 사이클 셈이 틀어집니다(파일이 깨졌는지 보세요)' },
      { k: 'edge', name: '기록 시작 · 끝', val: a0 || b1 ? [a0 ? '공중에서 시작' : '', b1 ? '공중에서 끝남' : ''].filter(Boolean).join(' · ') : '땅에서 시작해 땅에서 끝남', lv: a0 || b1 ? 'cau' : 'ok', why: '공중에서 시작하거나 끝나면 이륙 · 착륙이 빠져 FH · Landing · 사이클이 덜 셉니다' },
      { k: 'eng', name: '엔진 값', val: eng ? '있음(TQ · TOT · NG · NP · 연료 흐름)' : '없음', lv: eng ? 'ok' : 'bad', why: '엔진 값이 없으면 한계 초과 · 엔진 추세 · 사이클을 셀 수 없습니다' },
      { k: 'ch', name: '항목', val: `${ch.filter(c => c.lv === 'ok').length}/${ch.length} 좋음`, lv: chLv, why: '아래 항목별 표 — 값 있음 · 범위 밖 · 튐 · 멈춤' },
      { k: 'more', name: '함께 연 파일', val: `진동 ${F.V ? '있음' : '없음'} · HUMS 자체 기록 ${F.log ? '있음' : '없음'}`, lv: 'ok', why: '없어도 비행 분석은 됩니다(🌀 진동 · 🩺 HUMS 상태 탭만 빔)' },
    ];
    return (F._q = { lv: _miWorst(rows.map(r => r.lv)), rows, ch, N, dMed, gaps: gaps.length, gMax, back });
  }
  // 📋 개요의 '자료' 줄
  function mtQualBadge(F) { const q = mtQual(F); return `${_miLv(q.lv)} <button type="button" class="mt-btn mt-mini" data-mt="tab:rp" title="🗂 보고 · 자료 — 자료 상태 점검">🧪 점검 보기</button>`; }
  function _miQHtml(F, q) {
    const pc = v => `${Math.round(v * 1000) / 10}%`;
    return `<div class="mt-card wide"><h3>🧪 자료 상태 점검 — ${_miLv(q.lv, { ok: '✓ 믿을 만함', cau: '⚠ 살펴볼 것', bad: '✕ 문제 있음' }[q.lv])}</h3>
    <div class="mt-scroll"><table><tr><th>점검</th><th>결과</th><th>판정</th><th>뜻</th></tr>
      ${q.rows.map(r => `<tr data-q="${r.k}"><td>${r.name}</td><td>${r.val}</td><td>${_miLv(r.lv)}</td><td class="mt-dim">${r.why}</td></tr>`).join('')}</table></div>
    <details class="hs-more" ${q.ch.some(c => c.lv !== 'ok') ? 'open' : ''}><summary>항목별 — 값 있음 · 범위 밖 · 튐 · 멈춤</summary><div class="mt-scroll"><table class="mt-nw">
      <tr><th>항목</th><th class="n">값 있음</th><th class="n">범위 밖</th><th class="n">튐</th><th class="n">멈춤</th><th>판정</th></tr>
      ${q.ch.map(c => `<tr data-ch="${c.k}"><td>${c.name} <span class="mt-dim">${c.unit}</span></td><td class="n">${pc(c.have)}</td><td class="n">${c.rng ? c.oor : '—'}</td><td class="n">${c.spk ? c.sp : '—'}</td>
        <td class="n">${c.stk ? (c.st >= MI_STUCK ? c.st + '초' : '없음') : '—'}</td><td>${_miLv(c.lv)}</td></tr>`).join('')}</table></div></details>
    <div class="mt-note">범위 밖 = 그 항목이 가질 수 없는 값 · 튐 = 1초 사이에 기체가 실제로 낼 수 없는 만큼 바뀐 값(센서 · 전송 잡음) · 멈춤 = 공중에서 엔진 값이 ${MI_STUCK / 60}분 넘게 똑같음(센서 · 기록 멈춤).
      ⚠ · ✕ 가 있으면 그 구간의 판정(초과 · 점수 · 사이클)을 조심해서 보고, HUMS 장비 · 카드 상태를 정비에 알립니다.</div></div>`;
  }

  // ── ⬇ CSV ──
  function mtCsvDl(name, rows) {
    const q = v => { if (v == null) return ''; let s = String(v); if (typeof v === 'string' && /^[=+@\t\r]/.test(s)) s = "'" + s; return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    appDownload(name, '﻿' + rows.map(r => r.map(q).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
    return rows.length - 1;
  }
  const _miN = (v, d = 0) => (Number.isFinite(v) ? +v.toFixed(d) : '');
  // 이 비행의 시계열 — 1초에 한 줄 · 위치(위도 · 경도) 없음
  function mtCsvTs(F) {
    const P = F.H.pts, A = F.H.air, r = _miN;
    const rows = [['시각(한국)', '경과(초)', '공중', '고도(ft)', '전파 고도(ft)', 'IAS(kt)', '대지 속도(kt)', '승강률(fpm)', '피치(°)', '경사(°)', 'NR(%)',
      'TQ1(%)', 'TQ2(%)', 'TOT1(°C)', 'TOT2(°C)', 'NG1(%)', 'NG2(%)', 'NP1(%)', 'NP2(%)', '연료 흐름1(pph)', '연료 흐름2(pph)', '컬렉티브',
      '외기 T1(°C)', '정압 P0(psi)', '연료량(lb)', '오일 압력1(psi)', '오일 압력2(psi)', '오일 온도1(°C)', '오일 온도2(°C)']];
    let last = -Infinity;
    P.forEach((p, i) => {
      if (p.t - last < 950) return; last = p.t; const x = p.x;
      rows.push([_mtHms(F, p.t), Math.round((p.t - P[0].t) / 1000), A[i] ? 1 : 0, r(_mtFt(p)), r(x.ralt), r(x.ias), r(_mtKt(p)), r(x.vs), r(x.pit, 1), r(x.bnk, 1), r(x.nr, 1),
        r(x.tq1, 1), r(x.tq2, 1), r(x.tgt1), r(x.tgt2), r(x.ng1, 1), r(x.ng2, 1), r(x.np1, 1), r(x.np2, 1), r(x.ff1), r(x.ff2), r(x.coll, 1),
        r(x.t11, 1), r(x.p0, 2), r(x.fq), r(x.op1, 1), r(x.op2, 1), r(x.ot1, 1), r(x.ot2, 1)]);
    });
    const n = mtCsvDl(`${_mtRecSafe(F.name)}_시계열.csv`, rows);
    _mtSay(`⬇ 시계열 ${n}줄(1초마다 · 위치 없음)을 CSV 로 내보냈습니다.`);
    return rows;
  }
  const _miFh = s => (s.hr ? s.hr.fh : Math.round((s.airS || 0) / 60));
  const _miOh = s => (s.hr ? s.hr.oh : Math.round((s.dur || 0) / 60));
  const _miLdg = s => (s.hr ? s.hr.ldg : s.legs || 0);
  const _miDay = t => new Date(t + 9 * 3600e3).toISOString();
  // 저장한 비행마다 한 줄
  function mtCsvFlights(list) {
    const EV = mtEvalAll(), e = (s, j) => (s.eng && s.eng[j]) || {}, c = (s, j) => e(s, j).cyc || {};
    const rows = [['날짜', '시작(한국)', '기체', '세션', '기록(분)', '공중(분)', 'FH(분)', 'OH(분)', 'Landing', '초과', '주의', '연료(lb)',
      ...[1, 2].flatMap(n => [`${n}번 최대 TQ(%)`, `${n}번 최대 TOT(°C)`, `${n}번 최대 NG(%)`, `${n}번 시동`, `${n}번 완전 사이클`, `${n}번 부분 사이클`]),
      'TQ 분할 평균(%)', '접근 점수', '제자리 점수', '자동회전 점수', 'OEI 점수', '평가']];
    list.slice().sort((a, b) => a.t0 - b.t0).forEach(s => {
      const d = _miDay(s.t0), ev = EV[s.id];
      rows.push([d.slice(0, 10), d.slice(11, 16), s.tail, s.ses ?? '', Math.round((s.dur || 0) / 60), Math.round((s.airS || 0) / 60), _miFh(s), _miOh(s), _miLdg(s), s.exc ?? '', s.cau ?? '', _miN(s.fuel),
        ...[0, 1].flatMap(j => [_miN(e(s, j).mxTq, 1), _miN(e(s, j).mxTgt), _miN(e(s, j).mxNg, 1), c(s, j).st ?? '', c(s, j).fc ?? '', c(s, j).pc ?? '']),
        s.split ? _miN(s.split.m, 1) : '', s.appr ?? '', s.hov ?? '', s.tr ? s.tr.au ?? '' : '', s.tr ? s.tr.oe ?? '' : '', ev && ev.res ? ({ S: 'S', U: 'U' }[ev.res] || '') : '']);
    });
    const n = mtCsvDl(`HUMS_비행별_${_mtRecStamp(Date.now()).slice(0, 8)}.csv`, rows);
    _mtSay(`⬇ 저장한 비행 ${n}개를 한 줄씩 CSV 로 내보냈습니다(위치 없음).`);
    return rows;
  }

  // ── 📅 기간 요약 — 저장한 비행을 달('m') · 분기('q') · 모두('all')로 묶는다(날짜는 한국 시각) ──
  function mtPeriod(list, per) {
    const key = t => { const d = new Date(t + 9 * 3600e3), y = d.getUTCFullYear(), m = d.getUTCMonth(); return per === 'all' ? '합계' : per === 'q' ? `${y} ${Math.floor(m / 3) + 1}분기` : `${y}-${String(m + 1).padStart(2, '0')}`; };
    const G = new Map(), EV = mtEvalAll(), mx = (a, v) => (Number.isFinite(v) ? Math.max(a ?? -Infinity, v) : a);
    for (const s of list) {
      const k = key(s.t0); let g = G.get(k);
      if (!g) G.set(k, (g = { k, n: 0, fh: 0, oh: 0, ldg: 0, exc: 0, cau: 0, fuel: 0, fc: [0, 0], pc: [0, 0], tq: [null, null], tot: [null, null], ap: [], hv: [], au: 0, oe: 0, S: 0, U: 0 }));
      g.n++; g.fh += _miFh(s); g.oh += _miOh(s); g.ldg += _miLdg(s); g.exc += s.exc || 0; g.cau += s.cau || 0; g.fuel += s.fuel || 0;
      (s.eng || []).slice(0, 2).forEach((e, j) => { if (!e) return; const c = e.cyc || {}; g.fc[j] += c.fc || 0; g.pc[j] += c.pc || 0; g.tq[j] = mx(g.tq[j], e.mxTq); g.tot[j] = mx(g.tot[j], e.mxTgt); });
      if (s.appr != null) g.ap.push(s.appr); if (s.hov != null) g.hv.push(s.hov);
      if (s.tr) { g.au += s.tr.nAu || 0; g.oe += s.tr.nOe || 0; }
      const r = EV[s.id]; if (r && r.res === 'S') g.S++; else if (r && r.res === 'U') g.U++;
    }
    return [...G.values()].sort((a, b) => (a.k < b.k ? -1 : 1)).map(g => ({ ...g, fuel: Math.round(g.fuel),
      ap: g.ap.length ? Math.round(_mtMean(g.ap)) : null, hv: g.hv.length ? Math.round(_mtMean(g.hv)) : null }));
  }
  function _miList() {
    const all = mtTrendAll(), tails = [...new Set(all.map(s => s.tail))].sort(), tail = tails.includes(_mi.tail) ? _mi.tail : '';
    return { all, tails, tail, list: tail ? all.filter(s => s.tail === tail) : all };
  }
  function mtCsvPeriod(list) {
    const R = mtPeriod(list, _mi.per).concat(mtPeriod(list, 'all')), two = a => a.map(v => _miN(v));
    const rows = [['기간', '비행', 'FH(분)', 'FH(시+분)', 'OH(분)', 'OH(시+분)', 'Landing', '1번 완전 사이클', '1번 부분 사이클', '2번 완전 사이클', '2번 부분 사이클',
      '초과', '주의', '연료(lb)', '1번 최대 TQ(%)', '2번 최대 TQ(%)', '1번 최대 TOT(°C)', '2번 최대 TOT(°C)', '접근 점수', '제자리 점수', '자동회전 훈련', 'OEI 훈련', '평가 S', '평가 U']]
      .concat(R.map(g => [g.k, g.n, g.fh, mtHm(g.fh), g.oh, mtHm(g.oh), g.ldg, g.fc[0], g.pc[0], g.fc[1], g.pc[1], g.exc, g.cau, g.fuel, ...two(g.tq), ...two(g.tot), g.ap ?? '', g.hv ?? '', g.au, g.oe, g.S, g.U]));
    const n = mtCsvDl(`HUMS_기간요약_${_mi.per === 'q' ? '분기' : '월'}_${_mtRecStamp(Date.now()).slice(0, 8)}.csv`, rows);
    _mtSay(`⬇ 기간 요약 ${n - 1}개 ${_mi.per === 'q' ? '분기' : '달'}(+ 합계)를 CSV 로 내보냈습니다.`);
    return rows;
  }
  function _miPdHtml() {
    const { tails, tail, list } = _miList();
    const seg = [['m', '월'], ['q', '분기']].map(([k, l]) => `<button type="button" class="mt-btn ${_mi.per === k ? 'on' : ''}" data-mt="rp:per:${k}">${l}</button>`).join('');
    const sel = tails.length > 1 ? `<select data-mtrp="tail" aria-label="기체 고르기"><option value="">모든 기체(${tails.length}대)</option>${tails.map(t => `<option value="${escHtml(t)}" ${t === tail ? 'selected' : ''}>${escHtml(t)}</option>`).join('')}</select>` : '';
    const head = `<h3>📅 기간 요약 <span class="mt-dim" style="font-weight:400">— 저장한 비행 ${list.length}개${tail ? ` · ${escHtml(tail)}` : tails.length === 1 ? ` · ${escHtml(tails[0])}` : ''}</span></h3>`;
    if (!list.length) return `<div class="mt-card wide">${head}<div class="mt-dim">저장한 비행이 없습니다 — HUMS 를 열면 저절로 저장됩니다 — 📂 기록 파일 불러오기로 모아 둔 기록을 읽으면 달 · 분기마다 묶어 봅니다.</div></div>`;
    const R = mtPeriod(list, _mi.per), T = mtPeriod(list, 'all')[0], two = a => `${_mtR(a[0])} · ${_mtR(a[1])}`;
    const row = (g, tot) => `<tr${tot ? ' class="rp-tot"' : ''} data-pd="${g.k}"><td>${g.k}</td><td class="n">${g.n}</td><td class="n">${mtHm(g.fh)}</td><td class="n">${mtHm(g.oh)}</td><td class="n">${g.ldg}</td>
    <td class="n">${g.fc[0]}/${g.pc[0]} · ${g.fc[1]}/${g.pc[1]}</td><td class="n ${g.exc ? 'mt-exc' : ''}">${g.exc}</td><td class="n ${g.cau ? 'mt-cau' : ''}">${g.cau}</td><td class="n">${g.fuel}</td>
    <td class="n">${two(g.tq)}</td><td class="n">${two(g.tot)}</td><td class="n">${_mtScHtml(g.ap)} · ${_mtScHtml(g.hv)}</td><td class="n">${g.au} · ${g.oe}</td>
    <td class="n">${g.S || g.U ? `${g.S} · <span class="${g.U ? 'mt-exc' : ''}">${g.U}</span>` : '—'}</td></tr>`;
    return `<div class="mt-card wide">${head}
    <div class="rp-acts">${seg}${sel}${_miBtn('pcsv', '⬇ 기간 요약 CSV')}${_miBtn('fcsv', '⬇ 비행별 CSV')}</div>
    <div class="mt-scroll"><table class="mt-nw"><tr><th>기간</th><th class="n">비행</th><th class="n">FH</th><th class="n">OH</th><th class="n">Landing</th><th class="n">사이클 1번 · 2번<br><span class="mt-dim">완전/부분</span></th>
      <th class="n">초과</th><th class="n">주의</th><th class="n">연료 lb</th><th class="n">최대 TQ %<br><span class="mt-dim">1 · 2</span></th><th class="n">최대 TOT °C<br><span class="mt-dim">1 · 2</span></th>
      <th class="n">점수<br><span class="mt-dim">접근 · 제자리</span></th><th class="n">훈련<br><span class="mt-dim">자동회전 · OEI</span></th><th class="n">평가<br><span class="mt-dim">S · U</span></th></tr>
      ${R.map(g => row(g)).join('')}${R.length > 1 ? row(T, true) : ''}</table></div>
    <canvas id="mt-pd" style="height:170px;margin-top:8px" aria-label="기간별 FH"></canvas>
    <div class="mt-note">막대 = ${_mi.per === 'q' ? '분기' : '달'}마다 FH(시+분) · 빨간 점 = 그 기간의 한계 초과 수. FH · OH · Landing · 사이클은 비행마다 HUMS 에서 센 값의 합입니다(⏱ 비행시간 관리의 누계와 달리 이전 값 없음 — 공중에서 시작 · 끝난 기록은 덜 셉니다).
      예전 기록(⏱ 이전)은 공중 시간 · 이착륙 구간 수로 채웁니다. 평가는 🎓 평가 채점표를 적은 비행만 셉니다.</div></div>`;
  }
  function _miPdDraw() {
    const c = document.getElementById('mt-pd'); if (!c) return;
    const fit = canvasFit(c, { k: _mt.fz }); if (!fit) return;
    const R = mtPeriod(_miList().list, _mi.per), { W, H, d } = fit, g = c.getContext('2d'), pl = 40 * d, pr = W - 10 * d, pt = 18 * d, pb = H - 18 * d;
    g.fillStyle = '#0a1016'; g.fillRect(0, 0, W, H);
    if (!R.length) return;
    const top = Math.max(60, ...R.map(x => x.fh)), Y = v => pb - v / top * (pb - pt), bw = (pr - pl) / R.length;
    g.strokeStyle = '#2a3a4a'; g.lineWidth = d; g.beginPath(); g.moveTo(pl, pb); g.lineTo(pr, pb); g.stroke();
    g.fillStyle = '#8fa6b6'; g.font = `${10 * d}px sans-serif`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(mtHm(top), pl - 4 * d, Y(top)); g.fillText('0', pl - 4 * d, pb);
    const every = Math.max(1, Math.ceil(R.length / 12));
    R.forEach((x, i) => {
      const x0 = pl + i * bw + bw * 0.15, w = bw * 0.7, y = Y(x.fh);
      g.fillStyle = MT_C1; g.fillRect(x0, y, w, pb - y);
      g.fillStyle = '#e6e6e6'; g.textAlign = 'center'; g.textBaseline = 'bottom'; if (bw > 34 * d) g.fillText(mtHm(x.fh), x0 + w / 2, y - 2 * d);
      if (i % every === 0 || i === R.length - 1) { g.fillStyle = '#8fa6b6'; g.textBaseline = 'top'; g.fillText(_mi.per === 'q' ? x.k.replace(/^\d\d/, '') : x.k.slice(2), x0 + w / 2, pb + 3 * d); }
      if (x.exc) { g.fillStyle = '#ff3a2a'; g.beginPath(); g.arc(x0 + w - 3 * d, y - (bw > 34 * d ? 16 : 6) * d, 4 * d, 0, 7); g.fill(); }
    });
  }

  // ── 🖨 한 장 보고서 ──
  function mtPrintOpen(html) {
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    uiOpenExternal(url); setTimeout(() => URL.revokeObjectURL(url), 60000);
    return html;
  }
  function mtReportHtml(F) {
    const H = F.H, P = H.pts, N = P.length, A = F.A, M = A.mx, L = A.L, esc = escHtml, R = (v, k = 0) => _mtR(v, k);
    const r = mtHrOf(F), E = _mtHrE(F.tail), T = _mtHrTot(E, r, E.done.includes(F.id)), q = mtQual(F), tn = mtTnOf(F), G = F.log;
    const nx = A.ev.filter(e => e.lv === 'exc').length, nc = A.ev.length - nx, lvT = { exc: '초과', cau: '주의' };
    const top = A.ev.slice().sort((a, b) => (a.lv === b.lv ? a.t - b.t : a.lv === 'exc' ? -1 : 1)).slice(0, 8);
    const mxA = f => P.reduce((m, p, i) => (H.air[i] ? Math.max(m, f(p)) : m), 0);
    const avg = a => (a.length ? Math.round(_mtMean(a)) : null), ap = avg(A.appr.map(a => a.score)), hv = avg(A.hov.map(h => h.score));
    const sc = v => (v == null ? '—' : `<b class="${v >= 85 ? 'ok' : v >= 70 ? 'cau' : 'exc'}">${v}</b>`);
    const vb = _mvEval(F), evr = mtEvalAll()[F.id], ER = evr ? mtEvalRes(F, evr) : null;
    const kv = rows => `<table>${rows.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}</table>`;
    const tot = (k, u) => (T[k] == null ? '<span class="dim">이전 누계 없음</span>' : u === 'h' ? mtHm(T[k]) : `${T[k]}회`);
    const st = n => { const s = A.starts.find(x => x.n === n && x.ok); return s ? `${R(s.pk)}°C` : '—'; };
    const eRow = (l, f) => `<tr><th>${l}</th>${[1, 2].map(n => `<td class="n">${f(n)}</td>`).join('')}</tr>`;
    const ins = T.top ? `${esc(T.top.what || '점검')} — 잔여 <b class="${T.top.lv || 'ok'}">${mtInsFmt(T.top.u, T.top.rem)}</b>` : '<span class="dim">적어 둔 점검 없음(⏱ 비행시간 관리)</span>';
    const vbN = vb ? { exc: vb.flags.filter(f => f.lv === 'exc').length, cau: vb.flags.filter(f => f.lv !== 'exc').length } : null;
    return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>HUMS 비행 보고서 — ${esc(F.name)}</title><style>
    @page { size: A4; margin: 10mm }
    body { font: 11px/1.35 -apple-system, 'Segoe UI', 'Malgun Gothic', Arial, sans-serif; color: #111; margin: 0 auto; max-width: 190mm; padding: 8px }
    h1 { font-size: 17px; margin: 0 } .sub { color: #555; margin: 2px 0 8px } .dim { color: #777 }
    .g { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 8px; margin-bottom: 6px } .g3 { grid-template-columns: 1fr 1fr 1fr }
    section { border: 1px solid #bbb; border-radius: 4px; padding: 4px 7px; break-inside: avoid; margin-bottom: 6px } .g section { margin: 0 }
    h2 { font-size: 12px; margin: 0 0 3px; color: #234 }
    table { border-collapse: collapse; width: 100% } th, td { border-bottom: 1px solid #e2e2e2; padding: 1px 4px; text-align: left; vertical-align: top } th { font-weight: 600; color: #333; width: 38% }
    td.n { text-align: right } .ev th, .ev td { width: auto }
    .exc { color: #c00; font-weight: 700 } .cau { color: #a60; font-weight: 700 } .ok { color: #080 } .bad { color: #c00; font-weight: 700 }
    .box { border: 1px solid #bbb; min-height: 4.2em; padding: 4px; border-radius: 4px } .sign { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 8px }
    .foot { color: #777; font-size: 10px; margin-top: 6px }
    @media print { .noprint { display: none } }</style></head><body>
    <div class="noprint" style="text-align:right"><button onclick="print()">🖨 인쇄 / PDF 저장</button></div>
    <h1>HUMS 비행 보고서 — KUH-1CG ${esc(F.tail)}</h1>
    <div class="sub">${esc(F.name)} · 세션 #${esc(String(H.session ?? ''))} · 만든 때 ${_miDay(Date.now()).slice(0, 16).replace('T', ' ')} (한국 시각)</div>
    <div class="g">
      <section><h2>기록</h2>${kv([['날짜', esc(F.day)], ['기록', `${_mtHms(F, P[0].t)} ~ ${_mtHms(F, P[N - 1].t)} (${_mtMs((P[N - 1].t - P[0].t) / 1000)})`],
          ['공중', `${_mtMs(H.air.filter(Boolean).length)} · 이착륙 ${H.legs.length}번 · 제자리 ${H.hov.length}번`],
          ['최대', `고도 ${Math.round(mxA(_mtFt))}ft · IAS ${Math.round(mxA(p => p.x.ias || 0))}kt · 경사 ${Math.round(mxA(p => Math.abs(p.x.bnk || 0)))}°`],
          ['자료 상태', `<span class="${q.lv}">${{ ok: '✓ 믿을 만함', cau: '⚠ 살펴볼 것', bad: '✕ 문제 있음' }[q.lv]}</span>${q.lv === 'ok' ? '' : ` <span class="dim">— ${q.rows.filter(x => x.lv !== 'ok').map(x => x.name).join(' · ')}</span>`}`]])}</section>
      <section><h2>비행시간</h2><table><tr><th></th><th class="n" style="width:auto">이번 비행</th><th class="n" style="width:auto">누계(이번 포함)</th></tr>
        <tr><th>FH</th><td class="n">${mtHm(r.min.fh)}</td><td class="n">${tot('fh', 'h')}</td></tr><tr><th>OH</th><td class="n">${mtHm(r.min.oh)}</td><td class="n">${tot('oh', 'h')}</td></tr>
        <tr><th>Landing</th><td class="n">${r.min.ldg}회</td><td class="n">${tot('ldg', 'n')}</td></tr>
        <tr><th>사이클 1번 · 2번</th><td class="n" colspan="2">완전 ${r.cyc[0].fc} · ${r.cyc[1].fc} / 부분 ${r.cyc[0].pc} · ${r.cyc[1].pc} / 시동 ${r.cyc[0].st} · ${r.cyc[1].st}</td></tr></table>
        <div style="margin-top:3px">가장 급한 점검: ${ins}</div></section>
      <section><h2>판정</h2>${kv([['한계 초과', `<span class="${nx ? 'exc' : 'ok'}">${nx}건</span>`], ['주의', `<span class="${nc ? 'cau' : 'ok'}">${nc}건</span>`],
          ['연료', `${R(A.fuel.tot.f1 + A.fuel.tot.f2)} lb <span class="dim">(1번 ${R(A.fuel.tot.f1)} · 2번 ${R(A.fuel.tot.f2)})</span>`],
          ['접근 점수', `${sc(ap)} <span class="dim">평균 · ${A.appr.length}번</span>`], ['제자리 점수', `${sc(hv)} <span class="dim">평균 · ${A.hov.length}번</span>`]])}</section>
      <section><h2>엔진</h2>${A.eng ? `<table><tr><th></th><th class="n" style="width:auto">1번</th><th class="n" style="width:auto">2번</th></tr>
        ${eRow('최대 TQ', n => `<span class="${M[n].tq > L.tqCont ? 'exc' : ''}">${R(M[n].tq)}%</span>`)}${eRow('최대 TOT', n => `<span class="${M[n].tgt > L.tgt1 ? 'exc' : ''}">${R(M[n].tgt)}°C</span>`)}
        ${eRow('최대 NG · NP', n => `${R(M[n].ng, 1)} · ${R(M[n].np)}%`)}${eRow('시동 최고 TOT', st)}${eRow(`TQ ${L.use1}% · ${L.use2}% 넘은 시간`, n => `${_mtMs(A.use[n].s1)} · ${_mtMs(A.use[n].s2)}`)}
        ${eRow('운전(NG 60% 이상)', n => _mtMs(A.use[n].run))}</table>` : '<span class="bad">엔진 값 없음</span>'}</section>
    </div>
    <section><h2>주요 사건 ${A.ev.length > 8 ? `<span class="dim" style="font-weight:400">— ${A.ev.length}건 가운데 8건(초과 먼저)</span>` : ''}</h2>${top.length ? `<table class="ev"><tr><th>수준</th><th>시각</th><th>내용</th><th class="n">지속</th><th class="n">최고</th></tr>
      ${top.map(e => `<tr><td class="${e.lv}">${lvT[e.lv] || e.lv}</td><td>${_mtHms(F, P[e.a].t)}</td><td>${esc(e.name)}${e.n ? ` <span class="dim">${e.n}번</span>` : ''}</td><td class="n">${_mtMs(e.dur)}</td><td class="n">${R(e.pk, e.unit === '°C' ? 0 : 1)}${e.unit}</td></tr>`).join('')}</table>`
        : '<span class="ok">한계를 넘은 구간이 없습니다.</span>'}</section>
    <div class="g g3">
      <section><h2>훈련 · 해상</h2>${kv([['자동회전', tn.au.length ? `${tn.au.length}번 · 점수 ${sc(Math.round(_mtMean(tn.au.map(x => x.score))))}` : '—'],
          ['한 엔진(OEI)', tn.oe.length ? `${tn.oe.length}번 · 점수 ${sc(Math.round(_mtMean(tn.oe.map(x => x.score))))}` : '—'], ['해상 제자리', `${tn.sea.filter(x => x.sea).length}번 · 호이스트 ${tn.sea.filter(x => x.hoist).length}번`]])}</section>
      <section><h2>진동</h2>${vb ? kv([['기록', `${vb.S.n}건`], ['초과', `<span class="${vbN.exc ? 'exc' : 'ok'}">${vbN.exc}</span>`], ['주의', `<span class="${vbN.cau ? 'cau' : 'ok'}">${vbN.cau}</span>`]]) : '<span class="dim">진동 파일 없음</span>'}</section>
      <section><h2>HUMS 자체 기록</h2>${G ? kv([['오류(ERROR)', G.has.error ? `<span class="${G.n.error ? 'cau' : 'ok'}">${G.n.error}개</span>` : '<span class="dim">파일 없음</span>'],
          ['경보(ALERT)', G.has.alert ? `<span class="${G.n.alert ? 'cau' : 'ok'}">${G.n.alert}개</span>` : '<span class="dim">파일 없음</span>'], ['이착륙(STATUS)', G.has.status ? `${G.n.status}개` : '<span class="dim">파일 없음</span>']])
        : '<span class="dim">STATUS · ERROR · ALERT 없음</span>'}</section>
    </div>
    ${ER ? `<section><h2>평가 — ${esc(evr.kind || MG_KIND[0])}</h2>${kv([['기장 · 부기장', `${esc(evr.pic || '—')} · ${esc(evr.sic || '—')}`], ['평가관 · 교관', esc(evr.ev || '—')],
        ['종합', `<span class="${ER.res === 'U' ? 'exc' : ER.res === 'S' ? 'ok' : ''}">${MG_G[ER.res]}</span> — 만족 ${ER.nS} · 불만족 ${ER.nU}`]])}</section>` : ''}
    <div class="sign"><div><b>정비사 의견</b><div class="box"></div></div><div><b>정비사</b><div class="box"></div></div><div><b>확인(검사관)</b><div class="box"></div></div></div>
    <div class="foot">HUMS 기록에서 자동으로 만든 요약입니다 — 판정은 앱의 ⚙ 기준(교범 값 · 기본값)과 견준 것이며, 정비 판단은 교범과 정비 절차를 따릅니다. 위치 정보는 넣지 않았습니다.</div>
    </body></html>`;
  }
  function mtReportPrint(F) {
    const html = mtPrintOpen(mtReportHtml(F));
    _mtSay('🖨 한 장 보고서를 새 창에 열었습니다 — 🖨 인쇄 / PDF 저장을 누르세요.');
    return html;
  }

  // ── 💾 백업 하나로 ──
  // all — 저장한 비행까지(내려받는 백업) · 아니면 설정만(기록 폴더의 HUMS_설정.json)
  const MI_BK_V = 1;   // 관리 7 — 백업 형식 번호(모양을 바꾸면 올리고 mtBkApply 에서 옛 모양을 옮긴다)
  function mtBkMake(all) {
    const o = { kind: all ? 'mt-backup' : 'mt-cfg', v: MI_BK_V, made: new Date().toISOString(), hours: lsJson(MT_HR_KEY, {}) || {}, cfg: mtCfg(), eval: mtEvalAll(), rtb: lsJson(MV_RTB_KEY, null), fleet: lsJson(MT_FLEET_KEY, null) };
    if (all) o.trend = mtTrendAll();
    return o;
  }
  const _miBkKey = o => JSON.stringify([o.hours || {}, o.cfg || {}, o.eval || {}, _miObj(o.rtb) ? o.rtb : null, _miObj(o.fleet) ? o.fleet : null]);
  const _miBkEmpty = o => !Object.keys(o.hours).length && !Object.keys(o.cfg).length && !Object.keys(o.eval).length && !_miObj(o.rtb) && !_miObj(o.fleet);
  // 백업 · 설정을 이 기기에 — win: 파일 값이 먼저(직접 고른 백업) · 아니면 이 기기에 없는 것만 채운다(기록 폴더를 열 때)
  //   → 들인 수 { hours, cfg, eval, rtb } · 백업이 아니면 null(저장한 비행은 mtTrendImport 가 읽는다)
  function mtBkApply(o, win) {
    if (!_miObj(o) || (o.kind !== 'mt-backup' && o.kind !== 'mt-cfg')) return null;
    if ((+o.v || 1) > MI_BK_V) { uiToast('새 판에서 만든 HUMS 백업이라 설정은 들이지 않았습니다 — 페이지를 새로 고친 뒤 다시 불러오세요', 'warn', 7000); return null; }
    const n = { hours: 0, cfg: 0, eval: 0, rtb: 0, fleet: 0 };
    if (_miObj(o.hours)) {
      const cur = lsJson(MT_HR_KEY, {}) || {};
      for (const [t, E] of Object.entries(o.hours)) if (_miObj(E) && (win || !_miObj(cur[t]))) { cur[t] = E; n.hours++; }
      if (n.hours) lsSetJson(MT_HR_KEY, cur);
    }
    if (_miObj(o.cfg)) {
      const c = Object.fromEntries(Object.entries(o.cfg).filter(([, v]) => Number.isFinite(v)));
      if (Object.keys(c).length && (win || !Object.keys(mtCfg()).length)) { lsSetJson(MT_KEY_CFG, c); n.cfg = Object.keys(c).length; }
    }
    if (_miObj(o.eval)) {
      const cur = mtEvalAll();
      for (const [id, r] of Object.entries(o.eval)) if (_miObj(r) && (win || !cur[id])) { cur[id] = r; n.eval++; }
      if (n.eval) lsSetJson(MG_EVAL_KEY, cur);
    }
    if (_miObj(o.rtb) && (win || !_miObj(lsJson(MV_RTB_KEY, null)))) { lsSetJson(MV_RTB_KEY, o.rtb); n.rtb = 1; }
    if (_miObj(o.fleet)) {   // 호기 목록(80b mtFleet) — 기종마다
      const cur = lsJson(MT_FLEET_KEY, {}) || {};
      for (const [ac, E] of Object.entries(o.fleet)) if (_miObj(E) && Array.isArray(E.list) && (win || !_miObj(cur[ac]))) { cur[ac] = { list: E.list.filter(t => typeof t === 'string' && t.trim()), cur: typeof E.cur === 'string' ? E.cur : '' }; if (_miObj(E.ren)) cur[ac].ren = E.ren; n.fleet++; }   // ren — 바꾼 호기 이름(KUH-1CG 저장소)
      if (n.fleet) lsSetJson(MT_FLEET_KEY, cur);
    }
    if (n.cfg) _mtReanalyze();
    return n;
  }
  function mtBkApplyTxt(txt, win) { let o; try { o = JSON.parse(txt); } catch (e) { return null; } return mtBkApply(o, win); }
  // 기록 폴더의 HUMS_설정.json 읽기(80c mtRecRead) — 이 기기에 없는 것만 채우고, 파일 내용을 '마지막으로 쓴 것'으로 기억한다
  let _miBkLast = '', _miBkT = 0;
  function mtBkRead(txt) {
    let o; try { o = JSON.parse(txt); } catch (e) { return null; }
    const n = mtBkApply(o, false); if (n) _miBkLast = _miBkKey(o);
    return n;
  }
  // 설정이 바뀌었을 수 있다(누름 · 고침마다 — 80b) → 1.5초 뒤 한 번 기록 폴더에 쓴다
  function mtBkSoon() { if (!_mtRec.dir || _mtRec.perm !== 'granted') return; clearTimeout(_miBkT); _miBkT = setTimeout(mtBkSync, 1500); }
  async function mtBkSync() {
    const d = _mtRec.dir; if (!d || _mtRec.perm !== 'granted') return false;
    const o = mtBkMake(false), key = _miBkKey(o);
    if (key === _miBkLast || (!_miBkLast && _miBkEmpty(o))) return false;   // 바뀐 게 없다 · 적을 설정이 아직 없다
    try {
      const fh = await d.getFileHandle(MT_BK_FILE, { create: true }), ws = await fh.createWritable();
      await ws.write(JSON.stringify(o, null, 1)); await ws.close(); _miBkLast = key; return true;
    } catch (e) { _swallow(e); return false; }
  }
  function mtBkSave() {
    const o = mtBkMake(true), name = `HUMS_백업_${_mtRecStamp(Date.now())}.json`;
    appDownload(name, JSON.stringify(o, null, 1), 'application/json');
    mtBkSync();
    _mtSay(`💾 백업 하나로 저장했습니다 — ${name}: 비행 ${o.trend.length} · 비행시간 기체 ${Object.keys(o.hours).length} · 바꾼 기준 ${Object.keys(o.cfg).length} · 평가 ${Object.keys(o.eval).length}${_miObj(o.rtb) ? ' · RTB 설정' : ''}(위치 · 원자료 없음). 📂 백업 · 기록 불러오기로 되살립니다.`);
    return o;
  }
  function _miBkHtml() {
    const o = mtBkMake(true), d = _mtRec.dir, on = !!d && _mtRec.perm === 'granted';
    return `<div class="mt-card"><h3>💾 백업 하나로</h3><div class="mt-kv">
      <span>저장한 비행</span><div>${o.trend.length}개</div><span>⏱ 비행시간</span><div>기체 ${Object.keys(o.hours).length}대(누계 · 점검)</div>
      <span>⚙ 기준</span><div>바꾼 값 ${Object.keys(o.cfg).length}개</div><span>🎓 평가</span><div>${Object.keys(o.eval).length}개</div><span>🎯 RTB</span><div>${_miObj(o.rtb) ? '설정 있음' : '—'}</div><span>🛩 호기</span><div>${_miObj(o.fleet) ? Object.values(o.fleet).reduce((n, E) => n + ((E && E.list) || []).length, 0) + '대' : '처음 목록'}</div></div>
    <div class="rp-acts">${_miBtn('bk', '💾 백업 파일 저장', 'mt-hot')}${_miBtn('load', '📂 백업 · 기록 불러오기')}</div>
    <div class="mt-note">${on ? `기록 폴더 <b>${escHtml(d.name)}</b> 에 ${MT_BK_FILE} 이 함께 남습니다(설정을 바꿀 때마다) — 다른 컴퓨터에서 이 폴더를 고르면 비행 기록과 설정이 모두 돌아옵니다.`
        : '📉 엔진 추세에서 기록 폴더를 고르면 설정도 그 폴더(HUMS_설정.json)에 함께 남아 폴더 하나가 곧 백업이 됩니다.'}
      백업을 불러오면 파일의 값으로 되살리고(비행은 합침) 이 기기에만 있던 것은 그대로 둡니다. 위치 · 원자료는 없습니다.</div></div>`;
  }

  // ── 🛟 자동 보관본(KUH-1CG 저장소 — 90-kuh.js kuhSafe) — 앱 업데이트 전 · 하루 한 번 이 기기에 저절로 담은 것 · 되살리기 ──
  const MI_SAFE_WHY = { update: '⬆ 업데이트 전', first: '처음', daily: '📅 하루 한 번', restore: '↩ 되살리기 전', hand: '✋ 직접' };
  const _miWhen = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };
  function _miSafeHtml() {
    if (!_mi.safeT || Date.now() - _mi.safeT > 5000) {
      _mi.safeT = Date.now();
      Promise.all([kuhSafeList(), navigator.storage && navigator.storage.persisted ? navigator.storage.persisted().catch(() => null) : null])
        .then(([L, p]) => { _mi.safe = L; _mi.persist = p; if (_mtWin.isOpen() && _mt.tab === 'rp') _mtBody(); }).catch(_swallow);
    }
    const L = _mi.safe || [];
    return `<div class="mt-card"><h3>🛟 자동 보관본 — 업데이트로 자료를 잃지 않게</h3>
      ${L.length ? `<div class="mt-scroll" style="white-space:nowrap"><table><tr><th>때</th><th>까닭</th><th>판</th><th class="n">추세</th><th class="n">보관함</th><th></th></tr>${L.map(x => `<tr><td>${_miWhen(x.at)}</td><td>${MI_SAFE_WHY[x.why] || escHtml(x.why)}</td><td>v${escHtml(x.ver)}</td>
        <td class="n">${x.n.trend}</td><td class="n">${x.n.meta}</td><td>${_miBtn('sf:' + x.at, '🛟 되살리기')}</td></tr>`).join('')}</table></div>`
        : `<div class="mt-dim">${_mi.safe ? '아직 보관본이 없습니다 — HUMS 를 열어 저장하면 다음 업데이트 · 다음 날부터 저절로 담깁니다.' : '읽는 중…'}</div>`}
      <div class="rp-acts">${_miBtn('sfnow', '✋ 지금 보관본 만들기')}</div>
      <div class="mt-note">앱이 업데이트되면 새 판이 자료를 읽기 전에, 그리고 하루 한 번(바뀐 것이 있을 때) 엔진 추세 · 보관함 목록 · 호기 · 비행시간 · 평가 · 기준을 이 기기에 담아 둡니다(최근 10개 + 업데이트 전 5개).
        되살리면 그때 값으로 되돌리고 그 뒤에 더한 비행은 그대로 둡니다(되살리기 전 상태도 보관본으로 남습니다).
        저장 공간 보호: ${_mi.persist === true ? '<b class="mt-ok">켜짐</b> — 브라우저가 자리 모자랄 때도 지우지 않습니다' : _mi.persist === false ? '<b class="mt-warn">꺼짐</b> — 홈 화면에 앱으로 설치하면 켜지기 쉽습니다' : '—'}.
        이 기기 밖에도 남기려면 📉 엔진 추세에서 기록 폴더를 고르거나 💾 백업 파일 저장을 쓰세요.</div></div>`;
  }
  async function _miSafeRestore(at) {
    const x = (_mi.safe || []).find(s => s.at === at) || (await kuhSafeList()).find(s => s.at === at); if (!x) { _mtSay('그 보관본을 찾지 못했습니다.', true); return 0; }
    if (!await uiConfirm(`🛟 ${_miWhen(at)} 보관본(${MI_SAFE_WHY[x.why] || x.why} · v${x.ver})으로 되살릴까요?\n\n엔진 추세 ${x.n.trend}개 · 보관함 목록 ${x.n.meta}개 · 호기 · 비행시간 · 평가 · 기준을 그때 값으로 되돌립니다.\n그 뒤에 더한 비행은 그대로 두고, 되살리기 전 지금 상태도 보관본으로 남깁니다.`, { okText: '되살리기', cancelText: '그만두기' })) return 0;
    const b = await kuhSafeGet(at); if (!b) { _mtSay('보관본을 읽지 못했습니다.', true); return 0; }
    await kuhSafeTake('restore');
    let nL = 0; Object.entries(b.ls || {}).forEach(([k, v]) => { const n = k.slice(4); if (k.startsWith('kuh.') && LS_KUH.has(n) && typeof v === 'string' && lsSet(n, v)) nL++; });
    const nT = Array.isArray(b.trend) && b.trend.length ? (mtTrendPutAll(b.trend), b.trend.length) : 0;
    const nM = await mtStoreMetaBack(b.meta);
    _mi.safeT = 0; _mtReanalyze(); _mtRender();
    _mtSay(`🛟 ${_miWhen(at)} 보관본으로 되살렸습니다 — 엔진 추세 ${nT} · 설정 ${nL}가지${nM ? ` · 보관함 목록 ${nM}` : ''}.`);
    return nT + nL + nM;
  }

  // ── 🗂 탭 ──
  function mtRpHtml(F) {
    return `<div class="mt-grid">
    <div class="mt-card"><h3>🖨 이 비행 — 보고서 · 내보내기</h3>${F ? `<div class="mt-dim">${escHtml(F.name)}</div>
      <div class="rp-acts">${_miBtn('print', '🖨 한 장 보고서', 'mt-hot')}${_miBtn('tscsv', '⬇ 시계열 CSV(1초)')}<button type="button" class="mt-btn" data-mt="csv:1">⬇ 사건 CSV</button></div>
      <div class="mt-note">한 장 보고서는 새 창에 A4 한 장으로 엽니다(🖨 인쇄 / PDF 저장) — 기록 · 비행시간 누계 · 판정 · 엔진 · 주요 사건 · 훈련 · 진동 · HUMS 기록 · 자료 상태 · 평가에 정비사 의견 · 서명 칸.
        CSV 는 엑셀에서 바로 열립니다(위치 없음 — 항적은 HUMS 변환의 GPX · KML).</div>`
        : '<div class="mt-dim">비행을 열면(📂 HUMS 열기) 이 비행의 한 장 보고서 · 시계열 CSV · 자료 상태 점검이 여기에 보입니다.</div>'}</div>
    ${_miBkHtml()}
    ${_miSafeHtml()}
    ${F ? _miQHtml(F, mtQual(F)) : ''}
    ${_miPdHtml()}
  </div>`;
  }
  function mtRpDraw() { _miPdDraw(); }
  function mtRpSet(k, v) { if (k === 'tail') { _mi.tail = v; _mtBody(); } }
  function mtRpClick(F, v) {
    if (v === 'print' && F) return mtReportPrint(F);
    if (v === 'tscsv' && F) return mtCsvTs(F);
    if (v === 'fcsv' || v === 'pcsv') {
      const { list } = _miList(); if (!list.length) { _mtSay('내보낼 저장한 비행이 없습니다 — 💾 기록 저장 · 📂 기록 파일 불러오기.', true); return null; }
      return v === 'fcsv' ? mtCsvFlights(list) : mtCsvPeriod(list);
    }
    if (v.startsWith('per:')) { _mi.per = v.slice(4) === 'q' ? 'q' : 'm'; _mtBody(); return null; }
    if (v === 'bk') return mtBkSave();
    if (v.startsWith('sf:')) return _miSafeRestore(+v.slice(3));
    if (v === 'sfnow') return kuhSafeTake('hand').then(x => { _mi.safeT = 0; _mtSay(x ? '✋ 지금 상태를 보관본으로 담았습니다.' : '담을 자료가 아직 없습니다.', !x); _mtBody(); return x; });
    if (v === 'load') _mtPick('trend');
    return null;
  }
  Object.assign(self, { MI_CH, mtQual, mtQualBadge, mtCsvDl, mtPeriod, mtPrintOpen, mtReportHtml, MI_BK_V, mtBkMake, mtBkApply, mtBkApplyTxt, mtBkRead, mtBkSoon, mtBkSync, mtRpHtml, mtRpDraw, mtRpSet, mtRpClick });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
